// Запуск: node tests/e2e-parallel.js, одна часть: node tests/e2e-parallel.js 3
// Те же шаги, что в e2e-obsidian.js, но тремя независимыми частями сразу: у каждой свой Obsidian, профиль и хранилище.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const whole = fs.readFileSync(path.join(__dirname, 'e2e-obsidian.js'), 'utf8').replace(/\r\n/g, '\n');
const at = mark => {
  const i = whole.indexOf(mark);
  if (i < 0 || whole.indexOf(mark, i + 1) >= 0) throw new Error(`метка должна встречаться один раз: ${mark}`);
  return i;
};
const START = at("  await newTree();\n  await step('ПК: новое дерево");
const PHONE = at('  await ev(`app.emulateMobile(true)`)');
const PHONE_END = at("  await newTree();\n  await step('Телефон: верхних");
const TRAINER = at('  // ---------- 2.5: тренажёр (телефон) ----------');
const TRAINER_STEPS = at("  const trTap = async (sel, text) => {");
const TABS = at('  // ---------- Несколько деревьев в одном файле ----------');
const END = at("  await step('На странице нет ошибок плагина'");
const cut = (from, to) => whole.slice(from, to);
// Подсказки для новичка проверяет первая часть. В остальных они закрыли бы блоки, поэтому сразу отмечены прочитанными.
const TIPS_READ = "  await ev(`(() => { app.plugins.plugins['logic-tree'].data.tips = { start: true, select: true }; })()`);\n";
const phone = cut(PHONE, PHONE_END) + TIPS_READ;
const parts = [
  cut(START, TRAINER),
  phone + cut(TRAINER, TABS),
  phone + cut(TRAINER, TRAINER_STEPS) + cut(TABS, END),
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'logic-tree-parts-'));
const run = (body, i) => new Promise(done => {
  const code = (cut(0, START) + body + cut(END))
    .replace("path.join(__dirname, '..')", JSON.stringify(path.join(__dirname, '..')))
    .replace("'logic-tree-e2e'", `'logic-tree-e2e-${i + 1}'`)
    .replace('const PORT = 9333;', `const PORT = ${9341 + i};`);
  const file = path.join(dir, `part${i + 1}.js`);
  fs.writeFileSync(file, code);
  let out = '';
  const began = Date.now();
  const child = spawn(process.execPath, [file]);
  [child.stdout, child.stderr].forEach(s => s.on('data', d => { out += d; }));
  child.on('close', status => {
    const passed = (out.match(/^ok /gm) || []).length;
    console.log(`Часть ${i + 1}: ${status ? 'НЕ ПРОШЛА' : 'прошла'}, шагов ${passed}, ${Math.round((Date.now() - began) / 1000)} с`);
    if (status) console.log(out.slice(-2500));
    done({ status, passed });
  });
});

const only = Number(process.argv[2]);
Promise.all(parts.map((body, i) => (!only || only === i + 1 ? run(body, i) : { status: 0, passed: 0 }))).then(all => {
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`Всего шагов: ${all.reduce((n, x) => n + x.passed, 0)}`);
  process.exitCode = all.some(x => x.status) ? 1 : 0;
});
