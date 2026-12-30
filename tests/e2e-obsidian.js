// Запуск: node tests/e2e-obsidian.js
// Настоящий Obsidian во временном профиле и временном хранилище: твои заметки и открытый Obsidian не затрагиваются.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execSync } = require('child_process');
const assert = require('assert');

const SRC = path.join(__dirname, '..');
const BASE = path.join(os.tmpdir(), 'logic-tree-e2e');
const DATA = path.join(BASE, 'profile');
const VAULT = path.join(BASE, 'vault');
const SHOTS = path.join(BASE, 'shots');
const PORT = 9333;
const EXE = path.join(process.env.LOCALAPPDATA, 'Programs', 'Obsidian', 'Obsidian.exe');
const sleep = ms => new Promise(r => setTimeout(r, ms));

fs.rmSync(BASE, { recursive: true, force: true });
const pluginDir = path.join(VAULT, '.obsidian', 'plugins', 'logic-tree');
fs.mkdirSync(pluginDir, { recursive: true });
fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(SHOTS, { recursive: true });
for (const f of ['manifest.json', 'main.js', 'styles.css']) fs.copyFileSync(path.join(SRC, f), path.join(pluginDir, f));
fs.writeFileSync(path.join(VAULT, '.obsidian', 'community-plugins.json'), '["logic-tree"]');
fs.writeFileSync(path.join(pluginDir, 'data.json'), JSON.stringify({ language: 'ru' }));
fs.writeFileSync(path.join(DATA, 'obsidian.json'), JSON.stringify({ vaults: { aaaabbbbccccdddd: { path: VAULT, ts: Date.now(), open: true } } }));
const roaming = path.join(process.env.APPDATA, 'obsidian');
const newest = fs.readdirSync(roaming).filter(f => /^obsidian-.*\.asar$/.test(f)).sort().pop();
if (newest) fs.copyFileSync(path.join(roaming, newest), path.join(DATA, newest));

// Погасший экран или перекрытое окно останавливает отрисовку, и прогон зависал бы на первом же касании.
const AWAKE = ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion'];
const proc = spawn(EXE, [`--user-data-dir=${DATA}`, `--remote-debugging-port=${PORT}`, ...AWAKE], { stdio: 'ignore', detached: false });
const stop = () => { try { execSync(`taskkill /PID ${proc.pid} /T /F`, { stdio: 'ignore' }); } catch (e) { /* уже закрыт */ } };

let ws;
let nextId = 1;
const waiting = new Map();
const pageErrors = [];
const closeDialogs = () => ev(`document.querySelectorAll('.modal-close-button').forEach(b => b.click())`);
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++;
  const late = setTimeout(() => { waiting.delete(id); reject(new Error(`${method}: Obsidian не ответил за 60 секунд`)); }, 60000);
  const done = fn => value => { clearTimeout(late); fn(value); };
  waiting.set(id, { resolve: done(resolve), reject: done(reject), method });
  ws.send(JSON.stringify({ id, method, params }));
});
const PAGE_HELPERS = `
window.ltRoot = () => document.querySelector('.workspace-leaf.mod-active .lt-root');
window.ltFind = (sel, text) => [...ltRoot().querySelectorAll(sel)].find(e => text === undefined || e.textContent === text || e.getAttribute('aria-label') === text);
window.ltBlock = text => [...ltRoot().querySelectorAll('.lt-node')].find(b => b.querySelector('.lt-text').textContent === text);
window.ltCenter = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
window.ltView = () => app.workspace.activeLeaf.view;
`;
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`${expr.slice(0, 160)} => ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
  return r.result.value;
}
async function connect() {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find(t => t.type === 'page' && t.url.includes('index.html'));
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise(r => { ws.onopen = r; });
        ws.onmessage = m => {
          const d = JSON.parse(m.data);
          if (d.method === 'Runtime.exceptionThrown') {
            const x = d.params.exceptionDetails;
            pageErrors.push(x.exception?.description || x.text);
          }
          if (d.id && waiting.has(d.id)) {
            const w = waiting.get(d.id);
            waiting.delete(d.id);
            if (d.error) w.reject(new Error(`${w.method}: ${d.error.message}`));
            else w.resolve(d.result);
          }
        };
        await send('Runtime.enable');
        await send('Page.enable');
        return;
      }
    } catch (e) { /* ещё запускается */ }
    await sleep(500);
  }
  throw new Error('Obsidian не открыл страницу для отладки');
}
async function ready() {
  for (let i = 0; i < 80; i++) {
    try {
      if (await ev('!!(window.app && app.workspace && app.workspace.layoutReady)')) {
        await ev(PAGE_HELPERS);
        return;
      }
    } catch (e) { /* ещё грузится */ }
    await sleep(500);
  }
  throw new Error('Obsidian не загрузился');
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(r.data, 'base64'));
}
async function step(name, fn) {
  await fn();
  console.log(`ok  ${name}`);
}

async function key(k, modifiers = 0) {
  const codes = { Enter: [13, 'Enter', '\r'], Tab: [9, 'Tab'], Escape: [27, 'Escape'], z: [90, 'KeyZ'], Delete: [46, 'Delete'], 1: [49, 'Digit1', '1'], 2: [50, 'Digit2', '2'], 7: [55, 'Digit7', '7'], 8: [56, 'Digit8', '8'], 3: [51, 'Digit3', '3'] };
  const [vk, code, char] = codes[k];
  const text = modifiers ? undefined : char;
  await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers, ...(text ? { text, unmodifiedText: text } : {}) });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers });
  await sleep(120);
}
const type = async text => {
  await send('Input.insertText', { text });
  await sleep(70);
};
async function tap(x, y) {
  // Палец отпускается через 40 мс, не дожидаясь ответа: иначе на медленном экране касание стало бы удержанием.
  const down = send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await sleep(40);
  await Promise.all([down, send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })]);
  await sleep(220);
}
async function touchPath(from, to, holdMs = 0) {
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  if (holdMs) await sleep(holdMs);
  for (let i = 1; i <= 10; i++) {
    await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (to.x - from.x) * i / 10, y: from.y + (to.y - from.y) * i / 10 }] });
    await sleep(16);
  }
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(240);
}
async function pinch(cx, cy, from, to) {
  const pts = d => [{ x: cx - d, y: cy, id: 0 }, { x: cx + d, y: cy, id: 1 }];
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(from) });
  for (let i = 1; i <= 8; i++) {
    await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(from + (to - from) * i / 8) });
    await sleep(16);
  }
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(200);
}
async function tapIn(sel, text, label = `${sel} ${text}`) {
  const scroll = sel === '.lt-chip' ? `e.scrollIntoView({ inline: 'center', block: 'nearest' });` : '';
  const c = await ev(`(() => { const e = ltFind(${JSON.stringify(sel)}, ${JSON.stringify(text)}); if (!e) return null; ${scroll} return ltCenter(e); })()`);
  assert.ok(c, `не найдено: ${label}`);
  await tap(c.x, c.y);
}
const chip = t => tapIn('.lt-chip', t, `вопрос ${t}`);
// Нажимает вопрос, только если он ещё не подставлен: повторное нажатие снимает его.
const pick = async t => {
  const s = await state();
  if (!s.edit || s.edit.q !== t) await chip(t);
};
const beside = () => tapIn('.lt-strip-beside', undefined, 'Рядом');
const dock = t => tapIn('.lt-dock button', t, `кнопка ${t}`);
const qbtn = t => tapIn('.lt-qbtn', t, `вопрос в панели ${t}`);
async function click(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(220);
}
const panel = () => ev(`(() => {
  const p = ltFind('.lt-qpanel');
  const r = p.getBoundingClientRect();
  const root = ltRoot().getBoundingClientRect();
  const btns = [...p.querySelectorAll('.lt-qbtn')];
  return {
    mode: ltView().mode,
    shown: getComputedStyle(p).display !== 'none',
    count: btns.length,
    inside: btns.every(b => { const x = b.getBoundingClientRect(); return x.height >= 40 && x.left >= r.left && x.right <= r.right + 1 && x.top >= r.top && x.bottom <= r.bottom + 1; }),
    onScreen: r.top >= root.top && r.bottom <= root.bottom + 1 && r.left >= 0 && r.right <= innerWidth + 1,
    noScroll: p.scrollHeight <= p.clientHeight + 1 && p.scrollWidth <= p.clientWidth + 1,
    badge: btns.length ? getComputedStyle(btns[0], '::before').content : '',
    list: btns.map(b => b.dataset.q),
    on: btns.filter(b => b.classList.contains('is-on')).map(b => b.dataset.q),
  };
})()`);
const QUICK = [
  'Почему это правда?',
  'К чему это приведёт?',
  'Почему это важно?',
  'Почему нельзя решить это другим способом?',
  'Почему это важнее, чем аргументы соперников?',
  'Какой пример?',
  'Что ответит соперник?',
];
const WORDS = ['Правда', 'Приведёт', 'Важно', 'Иначе', 'Важнее', 'Пример', 'Соперник'];
// Кнопки вопросов в полосе: что написано, сколько строк, не вылезает ли что-нибудь.
const strip = () => ev(`(() => {
  const s = ltFind('.lt-strip');
  const r = s.getBoundingClientRect();
  const shown = [...s.querySelectorAll('button')].filter(b => b.offsetParent);
  const chips = shown.filter(b => b.classList.contains('lt-chip'));
  const rows = list => new Set(list.map(b => Math.round(b.getBoundingClientRect().top))).size;
  return {
    words: chips.map(b => b.textContent),
    numbers: chips.slice(0, 7).map(b => getComputedStyle(b, '::before').content.replace(/"/g, '')),
    labels: chips.slice(0, 7).map(b => b.getAttribute('aria-label')),
    quickRows: rows(chips.slice(0, 7)),
    rows: rows(shown),
    inside: shown.every(b => { const x = b.getBoundingClientRect(); return x.left >= r.left && x.right <= r.right + 0.5 && x.top >= r.top && x.bottom <= r.bottom + 0.5; }),
    cut: chips.slice(0, 7).filter(b => b.firstChild.scrollWidth > b.firstChild.clientWidth + 1).map(b => b.textContent),
    noScroll: s.scrollWidth <= s.clientWidth + 1 && s.scrollHeight <= s.clientHeight + 1,
    height: r.height,
  };
})()`);
// Печатает свой вопрос в открытой панели и добавляет его плюсом.
const ownQuestion = async t => {
  await tapIn('.lt-qcustom', undefined, 'поле своего вопроса');
  await type(t);
  await tapIn('.lt-qadd', undefined, 'добавить вопрос');
};
// Слова блока, которые перенеслись посреди: у целого слова все буквы стоят в одной строке.
const brokenWords = text => ev(`(() => {
  const data = ltBlock(${JSON.stringify(text)}).querySelector('.lt-text').firstChild;
  const broken = [];
  const re = /\\S+/g;
  for (let m = re.exec(data.data); m; m = re.exec(data.data)) {
    const r = document.createRange();
    r.setStart(data, m.index);
    r.setEnd(data, m.index + m[0].length);
    if (new Set([...r.getClientRects()].map(x => Math.round(x.top))).size > 1) broken.push(m[0]);
  }
  return broken;
})()`);
// Проверяет файл с диска, разбирает его движком PDF самого Obsidian и смотрит на пиксели картинки.
async function checkPdf(name, rel) {
  const buf = fs.readFileSync(path.join(VAULT, rel));
  const text = buf.toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'), 'файл начинается как PDF');
  const m = text.match(/\/Width (\d+) \/Height (\d+)[^>]*\/Length (\d+) >>\nstream\n/);
  assert.ok(m, 'в PDF есть картинка');
  const start = m.index + m[0].length;
  const length = Number(m[3]);
  const jpeg = buf.subarray(start, start + length);
  assert.deepStrictEqual([jpeg[0], jpeg[1], jpeg[length - 2], jpeg[length - 1]], [0xff, 0xd8, 0xff, 0xd9], 'картинка целая');
  fs.writeFileSync(path.join(SHOTS, `pdf-${name}.jpg`), jpeg);
  const info = await ev(`(async () => {
    const data = new Uint8Array(await app.vault.adapter.readBinary(${JSON.stringify(rel)}));
    const out = { size: data.length };
    const bitmap = await createImageBitmap(new Blob([data.subarray(${start}, ${start + length})], { type: 'image/jpeg' }));
    const c = document.createElement('canvas');
    c.width = bitmap.width;
    c.height = bitmap.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    out.img = [c.width, c.height];
    out.corner = [px[0], px[1], px[2]];
    out.yellow = 0;
    out.blue = 0;
    out.dark = 0;
    for (let i = 0; i < px.length; i += 4 * 97) {
      const r = px[i], g = px[i + 1], b = px[i + 2];
      if (r > 235 && g > 200 && b < 130) out.yellow++;
      else if (r < 190 && g > 190 && b > 235) out.blue++;
      else if (r < 60 && g < 60 && b < 60) out.dark++;
    }
    if (typeof pdfjsLib === 'undefined') return out;
    const doc = await pdfjsLib.getDocument({ data }).promise;
    const page = await doc.getPage(1);
    const v = page.getViewport({ scale: 1 });
    const ops = await page.getOperatorList();
    out.pdf = { pages: doc.numPages, w: v.width, h: v.height, title: (await doc.getMetadata()).info.Title, images: ops.fnArray.filter(f => f === pdfjsLib.OPS.paintImageXObject).length };
    return out;
  })()`);
  assert.deepStrictEqual(info.img, [Number(m[1]), Number(m[2])], 'размер картинки записан верно');
  assert.ok(info.corner.every(v => v > 245), `фон белый: ${info.corner}`);
  assert.ok(info.yellow > 20, `жёлтые блоки нарисованы: ${info.yellow}`);
  assert.ok(info.dark > 5, `текст нарисован: ${info.dark}`);
  assert.ok(info.pdf, 'движок PDF в Obsidian доступен');
  assert.strictEqual(info.pdf.pages, 1);
  assert.strictEqual(info.pdf.images, 1);
  assert.ok(Math.abs(info.pdf.w / info.pdf.h - info.img[0] / info.img[1]) < 0.01, 'страница по форме совпадает с картинкой');
  return info;
}
const pill = t => tapIn('.lt-pill button', t, `кнопка ${t}`);
const handle = a => tapIn(`.lt-handle[data-action="${a}"]`, undefined, `плюс ${a}`);
async function blockPoint(text) {
  const c = await ev(`(() => { const b = ltBlock(${JSON.stringify(text)}); if (!b) return null; const r = b.getBoundingClientRect(); const v = ltRoot().querySelector('.lt-viewport').getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, x: r.left + r.width / 2, y: r.top + r.height / 2, ok: r.top + r.height / 2 > v.top && r.top + r.height / 2 < v.bottom && r.left + r.width / 2 > v.left && r.left + r.width / 2 < v.right }; })()`);
  assert.ok(c, `нет блока: ${text}`);
  assert.ok(c.ok, `блок за экраном: ${text}`);
  return c;
}
async function tapBlock(text) {
  const c = await blockPoint(text);
  await tap(c.x, c.y);
}
async function tapBackground() {
  const c = await ev(`(() => {
    const v = ltRoot().querySelector('.lt-viewport');
    const r = v.getBoundingClientRect();
    for (let y = r.top + 64; y < r.bottom - 150; y += 12) { // ниже верхнего ряда: у края кнопки палец попадает в неё
      for (let x = r.left + 14; x < r.right - 14; x += 12) {
        const e = document.elementFromPoint(x, y);
        // Рядом с блоком палец попадает в блок, поэтому пустым считается место, где он не близко.
        const near = [...ltRoot().querySelectorAll('.lt-node, .lt-label, .lt-bare, .lt-handle, .lt-editor')].some(b => { const q = b.getBoundingClientRect(); return q.width && x > q.left - 26 && x < q.right + 26 && y > q.top - 26 && y < q.bottom + 26; });
        if (!near && e && (e === v || e.classList.contains('lt-stage') || e.classList.contains('lt-layer'))) return { x, y };
      }
    }
    return null;
  })()`);
  assert.ok(c, 'нет пустого места на экране');
  await tap(c.x, c.y);
}
async function fitAll(label = 'Вся схема') {
  for (let i = 0; i < 3; i++) {
    const s = await state();
    if (!s.edit && !s.sel && !s.mode) break;
    await tapBackground();
  }
  await pill(label);
  await sleep(320);
}
async function menu(item) {
  await dock('Ещё');
  await sleep(250);
  // На медленной машине меню ещё выезжает снизу: ждём, пока оно встанет на место.
  for (let i = 0, prev = null; i < 20; i++) {
    const top = await ev(`(() => { const m = document.querySelector('.menu'); return m ? Math.round(m.getBoundingClientRect().top) : null; })()`);
    if (top !== null && top === prev) break;
    prev = top;
    await sleep(100);
  }
  const c = await ev(`(() => { const e = [...document.querySelectorAll('.menu .menu-item')].find(m => m.querySelector('.menu-item-title').textContent === ${JSON.stringify(item)}); return e ? ltCenter(e) : null; })()`);
  assert.ok(c, `нет пункта меню: ${item}`);
  const last = await ev(`(() => { const all = [...document.querySelectorAll('.menu .menu-item')]; return all[all.length - 1].getBoundingClientRect().bottom <= innerHeight; })()`);
  assert.ok(last, 'последний пункт меню виден без прокрутки');
  assert.strictEqual(await ev(`[...document.querySelectorAll('.menu .menu-item')].filter(m => !m.querySelector('.menu-item-icon svg')).length`), 0, 'у пунктов меню должны быть значки');
  await shot('menu');
  await tap(c.x, c.y);
  await sleep(200);
}
// Меню с тремя точками в правом верхнем углу вкладки: возвращает место пункта на экране.
async function paneMenu(item, below = false) {
  // Всплывающее уведомление Obsidian ложится поверх кнопки и забирает первое нажатие.
  await ev(`document.querySelectorAll('.notice').forEach(n => n.remove())`);
  const more = await ev(`(() => { const all = [...document.querySelectorAll('.workspace-leaf.mod-active .view-actions .clickable-icon, .workspace-leaf.mod-active .view-header .view-action')].filter(x => x.getBoundingClientRect().width > 0); const e = all[all.length - 1]; return e ? ltCenter(e) : null; })()`);
  assert.ok(more, 'нет кнопки с тремя точками');
  await tap(more.x, more.y);
  await sleep(400);
  const c = await ev(`(() => { const e = [...document.querySelectorAll('.menu .menu-item')].find(m => m.querySelector('.menu-item-title') && m.querySelector('.menu-item-title').textContent === ${JSON.stringify(item)}); if (e && ${below}) e.scrollIntoView({ block: 'center' }); return e ? ltCenter(e) : null; })()`);
  assert.ok(c, `в меню с тремя точками нет пункта: ${item}`);
  assert.ok(c.y < await ev(`innerHeight`) - 20, `пункт виден без прокрутки: y=${c.y}`);
  return c;
}
const state = () => ev(`(() => {
  const v = ltView();
  return {
    type: v.getViewType(),
    nodes: v.doc.nodes.map(n => n.text),
    edges: v.doc.edges.length,
    sel: v.sel && v.node(v.sel) ? v.node(v.sel).text : null,
    mode: v.mode,
    edit: v.edit ? { kind: v.edit.kind, parents: (v.edit.parents || []).map(p => v.node(p).text), q: v.edit.q, value: v.editor.value } : null,
    k: v.view.k,
    x: v.view.x,
    y: v.view.y,
    focused: document.activeElement === v.editor,
  };
})()`);
const blockData = text => ev(`(() => { const v = ltView(); const n = v.doc.nodes.find(b => b.text === ${JSON.stringify(text)}); return n ? { q: n.q, side: n.side || '', collapsed: !!n.collapsed, parents: v.doc.edges.filter(e => e[1] === n.id).map(e => v.node(e[0]).text) } : null; })()`);
const childrenText = text => ev(`(() => { const v = ltView(); const n = v.doc.nodes.find(b => b.text === ${JSON.stringify(text)}); return v.doc.edges.filter(e => e[0] === n.id).map(e => v.node(e[1]).text); })()`);
const hasClass = (text, cls) => ev(`ltBlock(${JSON.stringify(text)}).classList.contains(${JSON.stringify(cls)})`);
const newTree = async () => {
  await ev(`app.commands.executeCommandById('logic-tree:new-tree')`);
  await sleep(900);
};
const keyboard = async open => {
  await ev(`(() => { document.body.style.setProperty('--keyboard-height', '${open ? 290 : 0}px'); window.dispatchEvent(new Event('${open ? 'keyboardWillShow' : 'keyboardWillHide'}')); })()`);
  await sleep(520);
};

(async () => {
  await connect();
  await ready();
  console.log(`Obsidian ${await ev('electron.ipcRenderer.sendSync("version")')}`);
  assert.strictEqual(path.resolve(await ev('app.vault.adapter.basePath')).toLowerCase(), path.resolve(VAULT).toLowerCase(), 'открылось не то хранилище');
  // Временное хранилище открывается впервые, поэтому Obsidian спрашивает, доверять ли ему.
  for (let i = 0; i < 40; i++) {
    const answered = await ev(`(() => {
      const modal = document.querySelector('.modal-container .modal');
      const trust = modal && [...modal.querySelectorAll('button')].find(b => !b.classList.contains('mod-cancel') && !b.classList.contains('modal-close-button'));
      if (!trust) return false;
      trust.click();
      return true;
    })()`);
    if (answered) break;
    await sleep(250);
  }
  await sleep(1500);
  await ev(`app.setting && app.setting.close()`);
  await closeDialogs();
  await sleep(300);
  assert.ok(await ev(`!!app.plugins.plugins['logic-tree']`), 'плагин не загрузился');
  assert.deepStrictEqual(await ev(`Object.keys(app.plugins.plugins)`), ['logic-tree']);

  await newTree();
  await step('ПК: новое дерево сразу ждёт тезис', async () => {
    const s = await state();
    assert.strictEqual(s.type, 'logic-tree-view');
    assert.deepStrictEqual(s.nodes, []);
    assert.strictEqual(s.edit.kind, 'draft');
    assert.ok(s.focused, await ev(`[document.activeElement.tagName, document.activeElement.className, 'hasFocus=' + document.hasFocus(), 'editor=' + ltView().editor.style.display, 'connected=' + ltView().editor.isConnected, 'w=' + ltView().viewport.clientWidth, 'active=' + (app.workspace.activeLeaf === ltView().leaf)].join(' | ')`));
  });
  await type('Тезис на ПК');
  await key('Enter');
  await step('ПК: Enter сохраняет блок и начинает следующий', async () => {
    const s = await state();
    assert.deepStrictEqual(s.nodes, ['Тезис на ПК']);
    assert.deepStrictEqual(s.edit.parents, ['Тезис на ПК']);
    assert.strictEqual(s.edit.value, '');
    assert.ok(s.focused);
  });
  await type('Первая ветка');
  await key('Tab');
  await step('ПК: Tab добавляет блок рядом', async () => {
    const s = await state();
    assert.deepStrictEqual(s.nodes, ['Тезис на ПК', 'Первая ветка']);
    assert.deepStrictEqual(s.edit.parents, ['Тезис на ПК']);
  });
  await key('Escape');
  await step('ПК: Esc закрывает пустой блок', async () => {
    const s = await state();
    assert.strictEqual(s.edit, null);
    assert.strictEqual(s.sel, 'Первая ветка');
  });
  await key('z', 2);
  await step('ПК: Ctrl+Z отменяет', async () => {
    assert.deepStrictEqual((await state()).nodes, ['Тезис на ПК']);
  });
  await key('Enter');
  await type('Блок на ПК');
  await key('Enter');
  await key('Escape');
  const labelAt = () => ev(`ltCenter(ltFind('.lt-label'))`);
  await step('ПК: новая стрелка без вопроса и без подписи', async () => {
    assert.strictEqual((await blockData('Блок на ПК')).q, '');
    assert.strictEqual(await ev(`ltRoot().querySelectorAll('.lt-label').length`), 0);
  });
  let at = await ev(`ltCenter(ltFind('.lt-bare'))`);
  await click(at.x, at.y);
  let third;
  await step('ПК: нажатие на стрелку показывает все вопросы сразу, без прокрутки', async () => {
    const p = await panel();
    assert.strictEqual(p.mode, 'question');
    assert.ok(p.shown && p.inside && p.onScreen && p.noScroll, JSON.stringify(p));
    assert.deepStrictEqual(p.list, QUICK);
    assert.strictEqual(p.badge, '"1"', 'на ПК у вопросов есть цифры');
    assert.deepStrictEqual(p.on, []);
    [, , third] = p.list;
    await shot('01b-desktop-questions');
  });
  await key('3');
  await step('ПК: цифра выбирает вопрос', async () => {
    assert.strictEqual((await blockData('Блок на ПК')).q, third);
    assert.strictEqual((await state()).mode, null);
  });
  at = await labelAt();
  await click(at.x, at.y);
  await key('Escape');
  await step('ПК: Esc закрывает панель и ничего не меняет', async () => {
    assert.strictEqual((await state()).mode, null);
    assert.strictEqual((await blockData('Блок на ПК')).q, third);
    assert.strictEqual(await ev(`getComputedStyle(ltFind('.lt-qpanel')).display`), 'none');
  });
  await key('Enter');
  await step('ПК: вопросы над полем ввода видны все, строка переносится', async () => {
    const g = await ev(`(() => { const c = ltFind('.lt-strip-chips'); const r = ltRoot().getBoundingClientRect(); return { fits: c.scrollWidth <= c.clientWidth + 1, inside: [...c.children].every(b => b.getBoundingClientRect().right <= r.right + 1) }; })()`);
    assert.ok(g.fits && g.inside, JSON.stringify(g));
    const s = await strip();
    assert.deepStrictEqual(s.words, [...WORDS, 'Свой…']);
    assert.deepStrictEqual(s.numbers, ['1', '2', '3', '4', '5', '6', '7']);
    assert.deepStrictEqual(s.labels, QUICK.map((q, i) => `${q} (Alt+${i + 1})`));
    assert.ok(s.rows <= 2 && s.inside && !s.cut.length, JSON.stringify(s));
  });
  const second = await ev(`ltView().stripList[1]`);
  await key('2', 1);
  await step('ПК: Alt с цифрой меняет вопрос во время ввода', async () => {
    const s = await state();
    assert.strictEqual(s.edit.q, second);
    assert.ok(s.focused);
  });
  await key('2');
  await step('ПК: цифра во время ввода остаётся текстом', async () => {
    const s = await state();
    assert.strictEqual(s.edit.value, '2');
    assert.strictEqual(s.edit.q, second);
  });
  await key('Escape');
  await key('8');
  await step('ПК: цифра 8 у выбранного блока ничего не делает', async () => {
    const s = await state();
    assert.strictEqual(s.edit, null);
    assert.strictEqual(s.sel, 'Блок на ПК');
  });
  await key('7');
  await step('ПК: цифра у выбранного блока начинает под ним блок с этим вопросом', async () => {
    const s = await state();
    assert.deepStrictEqual(s.edit.parents, ['Блок на ПК']);
    assert.strictEqual(s.edit.q, QUICK[6]);
    assert.strictEqual(s.edit.value, '', 'сама цифра в текст не попадает');
    assert.ok(s.focused);
    await shot('01d-desktop-digit');
  });
  await type('Скажет, что это дорого');
  await key('Enter');
  await key('Escape');
  await step('ПК: блок по цифре сохранён с полным вопросом на стрелке', async () => {
    const b = await blockData('Скажет, что это дорого');
    assert.strictEqual(b.q, QUICK[6]);
    assert.deepStrictEqual(b.parents, ['Блок на ПК']);
    assert.ok(await ev(`!!ltFind('.lt-label', ${JSON.stringify(QUICK[6])})`));
  });
  await shot('01-desktop');
  await ev(`app.commands.executeCommandById('logic-tree:export-pdf')`);
  await sleep(3000);
  await step('ПК: экспорт сохраняет PDF рядом со схемой и открывает его', async () => {
    const info = await checkPdf('desktop', 'Дерево 1.pdf');
    assert.strictEqual(info.pdf.title, 'Дерево 1');
    assert.ok(info.img[0] >= 600, `картинка чёткая: ${info.img}`);
    assert.strictEqual(await ev(`app.workspace.activeLeaf.view.getViewType()`), 'pdf');
    await shot('01c-desktop-pdf');
  });

  await ev(`app.emulateMobile(true)`).catch(() => {});
  await sleep(2500);
  await connect();
  await ready();
  await send('Emulation.setDeviceMetricsOverride', { width: 393, height: 780, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  await sleep(900);
  assert.ok(await ev(`app.isMobile && document.body.classList.contains('is-mobile')`), 'нет режима телефона');
  await ev(`document.querySelectorAll('.modal-close-button').forEach(b => b.click())`);
  await ev(`(() => { const p = app.plugins.plugins['logic-tree']; p.data.focus = true; p.data.tips = {}; })()`);

  await newTree();
  await step('Телефон: верхних панелей нет, почти весь экран под схему', async () => {
    const g = await ev(`(() => { const r = ltRoot().querySelector('.lt-viewport').getBoundingClientRect(); return { top: r.top, height: r.height, composer: !!ltRoot().querySelector('.lt-composer') }; })()`);
    assert.strictEqual(g.composer, false);
    assert.ok(g.height >= 620, `высота области схемы ${g.height}`);
  });
  await step('Телефон: первая подсказка видна', async () => {
    assert.notStrictEqual(await ev(`getComputedStyle(ltFind('.lt-tip')).display`), 'none');
    await shot('02-mobile-start');
  });

  await type('ЭП ограничит количество туристов в туристических городах');
  await key('Enter');
  await step('Новый блок начинается с простой стрелки, вопросы ждут под полем', async () => {
    const s = await state();
    assert.strictEqual(s.edit.q, '');
    assert.ok(s.focused, 'клавиатура не должна закрываться');
    assert.strictEqual(await ev(`ltRoot().querySelectorAll('.lt-label, .lt-chip.is-on').length`), 0);
    await shot('44-1-plain-arrow');
  });
  await chip(QUICK[0]);
  await type('Становится слишком много людей в городе');
  await key('Enter');
  await step('Выбранный вопрос остаётся у своего блока, следующая стрелка снова простая', async () => {
    assert.strictEqual((await state()).edit.q, '');
    assert.strictEqual((await blockData('Становится слишком много людей в городе')).q, QUICK[0]);
  });
  await chip(QUICK[1]);
  await type('Некоторые города привлекают больше людей');
  await key('Enter');
  await chip(QUICK[2]);
  await step('Выбранный вопрос виден в строке', async () => {
    assert.strictEqual((await state()).edit.q, QUICK[2]);
    assert.strictEqual(await ev(`ltFind('.lt-chip.is-on').textContent`), WORDS[2]);
  });
  await step('Телефон: все вопросы с номерами в двух строках, без прокрутки', async () => {
    for (const width of [393, 360]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 780, deviceScaleFactor: 2, mobile: true });
      await sleep(400);
      const s = await strip();
      await shot(`03b-strip-${width}`);
      // На узком экране «Свой…» спрятан: свой вопрос пишется в панели «Все вопросы».
      assert.deepStrictEqual(s.words, width > 385 ? [...WORDS, 'Свой…'] : WORDS);
      assert.deepStrictEqual(s.numbers, ['1', '2', '3', '4', '5', '6', '7']);
      assert.deepStrictEqual(s.labels, QUICK);
      assert.ok(s.rows === 2 && s.inside && s.noScroll && !s.cut.length, `${width}: ${JSON.stringify(s)}`);
    }
    await send('Emulation.setDeviceMetricsOverride', { width: 393, height: 780, deviceScaleFactor: 2, mobile: true });
    await sleep(400);
  });
  await chip(QUICK[1]);
  await step('Вопрос меняется одним нажатием, клавиатура остаётся', async () => {
    const s = await state();
    assert.strictEqual(s.edit.q, QUICK[1]);
    assert.ok(s.focused);
  });
  await type('Отдых лучше\n');
  await step('Перенос строки сохраняет блок', async () => {
    const s = await state();
    assert.ok(s.nodes.includes('Отдых лучше'));
    assert.strictEqual(s.edit.value, '');
    assert.strictEqual((await blockData('Отдых лучше')).q, QUICK[1]);
  });
  await tapIn('.lt-strip-all', undefined, 'Все вопросы');
  await step('Во время ввода панель вопросов открывается, клавиатура остаётся', async () => {
    const p = await panel();
    assert.ok(p.shown && p.inside && p.onScreen, JSON.stringify(p));
    assert.strictEqual(p.count, QUICK.length);
    assert.strictEqual(p.badge, '"1"', 'номера есть и на телефоне');
    assert.ok((await state()).focused);
    await shot('02b-mobile-questions');
  });
  await qbtn(QUICK[3]);
  await step('Выбор в панели ставит вопрос и возвращает к вводу', async () => {
    const s = await state();
    assert.strictEqual(s.edit.q, QUICK[3]);
    assert.ok(s.focused);
    assert.strictEqual(await ev(`getComputedStyle(ltFind('.lt-qpanel')).display`), 'none');
  });
  await type('Курорт');
  await beside();
  await step('«Рядом» с текстом добавляет соседний блок, его стрелка тоже простая', async () => {
    const s = await state();
    assert.ok(s.nodes.includes('Курорт'));
    assert.deepStrictEqual(s.edit.parents, ['Отдых лучше']);
    assert.strictEqual(s.edit.q, '');
    assert.ok(s.focused);
  });
  await pick(QUICK[3]);
  await type('Исторические объекты');
  await beside();
  await pick(QUICK[3]);
  await type('Культурные объекты');
  await key('Enter');
  await step('После «Готово» начат блок ниже', async () => {
    assert.deepStrictEqual((await state()).edit.parents, ['Культурные объекты']);
  });
  await beside();
  await step('«Рядом» на пустом блоке переставляет его к соседям', async () => {
    const s = await state();
    assert.deepStrictEqual(s.edit.parents, ['Отдых лучше']);
    assert.strictEqual(s.edit.q, '');
  });
  await keyboard(true);
  await step('С клавиатурой: полоска над клавиатурой, блок виден, места хватает', async () => {
    const g = await ev(`(() => {
      const root = ltRoot();
      const strip = root.querySelector('.lt-strip').getBoundingClientRect();
      const ed = root.querySelector('.lt-editor').getBoundingClientRect();
      const vp = root.querySelector('.lt-viewport').getBoundingClientRect();
      return { stripBottom: strip.bottom, stripTop: strip.top, edTop: ed.top, edBottom: ed.bottom, vpTop: vp.top, h: innerHeight };
    })()`);
    assert.ok(g.stripBottom <= g.h - 290 + 1, `полоска под клавиатурой: ${JSON.stringify(g)}`);
    assert.ok(g.edBottom <= g.stripTop, `блок закрыт полоской: ${JSON.stringify(g)}`);
    assert.ok(g.edTop >= g.vpTop, `блок выше области: ${JSON.stringify(g)}`);
    assert.ok(g.stripTop - g.vpTop >= 280, `мало места: ${g.stripTop - g.vpTop}`);
    await shot('03-mobile-keyboard');
  });
  await keyboard(false);
  await step('Клавиатура закрыта: пустой блок исчезает', async () => {
    const s = await state();
    assert.strictEqual(s.edit, null);
    assert.strictEqual(s.sel, 'Культурные объекты');
  });

  await tapBackground();
  await step('Нажатие мимо снимает выбор и не создаёт оторванных блоков', async () => {
    const s = await state();
    assert.strictEqual(s.sel, null);
    assert.strictEqual(await ev(`!!ltFind('.lt-pill button', 'Новый тезис')`), true);
  });
  await step('Без выбора панель стоит над панелью Obsidian', async () => {
    const g = await ev(`(() => { const nav = document.querySelector('.mobile-navbar').getBoundingClientRect(); const pill = ltFind('.lt-pill').getBoundingClientRect(); return { navTop: nav.top, pillBottom: pill.bottom }; })()`);
    assert.ok(g.pillBottom <= g.navTop, JSON.stringify(g));
    await sleep(350);
    assert.strictEqual(await ev(`getComputedStyle(document.querySelector('.mobile-navbar')).opacity`), '1', 'панель Obsidian должна вернуться');
    assert.strictEqual(await ev(`document.body.classList.contains('lt-nav-hidden')`), false);
  });
  await step('У вкладки дерева нет внутренних отступов', async () => {
    assert.strictEqual(await ev(`getComputedStyle(ltRoot()).padding`), '0px');
  });
  await pill('Вся схема');
  await sleep(320);

  await tapBlock('Курорт');
  await step('Выбранный блок: плюсы рядом с ним, панель Obsidian спрятана', async () => {
    const g = await ev(`(() => {
      const b = ltFind('.lt-node.is-selected').getBoundingClientRect();
      const below = ltFind('.lt-handle[data-action="below"]').getBoundingClientRect();
      const beside = ltFind('.lt-handle[data-action="beside"]').getBoundingClientRect();
      const dock = ltFind('.lt-dock');
      const nav = document.querySelector('.mobile-navbar');
      return { b: { left: b.left, right: b.right, top: b.top, bottom: b.bottom }, below: { w: below.width, top: below.top, cx: below.left + below.width / 2 }, beside: { w: beside.width, left: beside.left, cy: beside.top + beside.height / 2 }, dockFits: dock.scrollWidth <= dock.clientWidth, dockBottom: dock.getBoundingClientRect().bottom, h: innerHeight, navOpacity: getComputedStyle(nav).opacity };
    })()`);
    assert.ok(g.below.w >= 36, 'плюс снизу слишком мал');
    assert.ok(g.below.top >= g.b.bottom, 'плюс снизу должен быть под блоком');
    assert.ok(Math.abs(g.below.cx - (g.b.left + g.b.right) / 2) < 2, 'плюс снизу по центру');
    assert.ok(g.beside.left + g.beside.w / 2 >= g.b.right, 'плюс сбоку должен быть справа');
    assert.ok(g.dockFits, 'кнопки не помещаются');
    assert.ok(g.dockBottom <= g.h + 1, `кнопки за экраном: низ ${g.dockBottom}, экран ${g.h}`);
    await sleep(350);
    assert.strictEqual(await ev(`getComputedStyle(document.querySelector('.mobile-navbar')).opacity`), '0', 'панель Obsidian должна быть спрятана');
    assert.strictEqual(await ev(`document.body.classList.contains('lt-nav-hidden')`), true);
    await shot('04-mobile-selected');
  });
  await step('Фокус: своя ветка яркая, соседние бледные', async () => {
    assert.strictEqual(await hasClass('Курорт', 'is-dim'), false);
    assert.strictEqual(await hasClass('Отдых лучше', 'is-dim'), false);
    assert.strictEqual(await hasClass('Исторические объекты', 'is-dim'), true);
    assert.ok(await ev(`[...ltRoot().querySelectorAll('.lt-svg path.is-dim')].some(p => p.getAttribute('d'))`), 'бледные линии');
  });
  await menu('Фокус на ветке');
  await step('Фокус можно выключить', async () => {
    assert.strictEqual(await hasClass('Исторические объекты', 'is-dim'), false);
  });
  await menu('Фокус на ветке');

  await dock('Свести');
  await tapBlock('Исторические объекты');
  await tapBlock('Культурные объекты');
  await step('Сведение: блоки отмечены, на экране подсказка', async () => {
    assert.strictEqual(await hasClass('Исторические объекты', 'is-marked'), true);
    assert.ok(await ev(`!!ltFind('.lt-dock button', 'Свести (3)')`));
    await shot('05-mobile-merge');
  });
  await dock('Свести (3)');
  await step('После сведения общий блок пишется сразу', async () => {
    const s = await state();
    assert.deepStrictEqual(s.edit.parents.slice().sort(), ['Исторические объекты', 'Культурные объекты', 'Курорт'].sort());
    assert.strictEqual(s.edit.q, '');
    assert.ok(s.focused);
  });
  await type('Туристическая нагрузка возрастает');
  await key('Enter');
  await pick(QUICK[1]);
  await type('Инфраструктура страдает');
  await key('Enter');
  await chip('Свой…');
  await type('Что с ней происходит?');
  await key('Enter');
  await step('Свой вопрос принят, курсор вернулся в блок', async () => {
    const s = await state();
    assert.strictEqual(s.edit.q, 'Что с ней происходит?');
    assert.ok(s.focused);
  });
  await type('Исчезает');
  await beside();
  await type('Уменьшается пропускная способность');
  await beside();
  await type('Дорожает');
  await tapBackground();
  await step('Нажатие мимо во время ввода сохраняет написанное и не теряет связь', async () => {
    const s = await state();
    assert.strictEqual(s.edit, null);
    assert.strictEqual(s.sel, 'Дорожает');
    assert.deepStrictEqual((await blockData('Дорожает')).parents, ['Инфраструктура страдает']);
  });
  assert.ok(await ev(`!ltFind('.lt-strip') || getComputedStyle(ltFind('.lt-strip')).display === 'none'`), 'полоска должна скрыться');

  await fitAll();
  await tapBlock('Исчезает');
  await handle('below');
  await step('Плюс снизу начинает блок ниже', async () => {
    const s = await state();
    assert.deepStrictEqual(s.edit.parents, ['Исчезает']);
    assert.ok(s.focused);
    assert.ok(s.k >= 0.9, `при вводе текст должен быть читаем, масштаб ${s.k}`);
  });
  await pick(QUICK[4]);
  await type('Туристические объекты вместо повседневных');
  await tapBackground();

  await fitAll();
  await tapBlock('Уменьшается пропускная способность');
  await handle('below');
  await pick(QUICK[4]);
  await type('Пробки');
  await beside();
  await type('Очереди');
  await tapBackground();

  await fitAll();
  await tapBlock('Дорожает');
  await handle('below');
  await step('Плюс снизу тоже начинает простую стрелку', async () => {
    assert.strictEqual((await state()).edit.q, '');
  });
  await type('Аренда жилья');
  await beside();
  await type('Транспорт');
  await tapBackground();
  await handle('beside');
  await step('Плюс справа начинает блок рядом', async () => {
    const s = await state();
    assert.deepStrictEqual(s.edit.parents, ['Дорожает']);
    assert.strictEqual(s.edit.q, '');
  });
  await type('Товары и услуги');
  await tapBackground();

  await fitAll();
  await tapBlock('Туристические объекты вместо повседневных');
  await dock('Свести');
  for (const t of ['Пробки', 'Очереди', 'Аренда жилья', 'Транспорт', 'Товары и услуги']) await tapBlock(t);
  await dock('Свести (6)');
  await type('Что с этим делать?');
  await tapBackground();
  await step('Оба скрина собраны, 19 блоков', async () => {
    assert.strictEqual((await state()).nodes.length, 19);
  });
  await step('Свой вопрос появился в списке', async () => {
    await fitAll();
    await tapBlock('Отдых лучше');
    await handle('below');
    assert.ok(await ev(`!!ltFind('.lt-chip', 'Что с ней происходит?')`));
    await key('Escape');
  });
  await fitAll();
  await shot('06-mobile-full');

  await step('Жесты: перетаскивание двигает схему, панели не выезжают', async () => {
    const vp = await ev(`(() => { const r = ltRoot().querySelector('.lt-viewport').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; })()`);
    const before = await state();
    await touchPath({ x: vp.l + 6, y: vp.t + 80 }, { x: vp.l + 300, y: vp.t + 80 });
    await sleep(400);
    const after = await state();
    assert.ok(Math.abs(after.x - before.x - 294) < 40, `сдвиг ${after.x - before.x}`);
    assert.ok(await ev(`app.workspace.leftSplit.collapsed`), 'левая панель открылась');
    await pinch(vp.l + vp.w / 2, vp.t + vp.h / 2, 40, 120);
    assert.ok((await state()).k > after.k * 2, 'масштаб');
  });
  await fitAll();

  await tapBlock('Дорожает');
  await dock('Оппонент');
  await step('Цвет стороны применяется к ветке одним нажатием', async () => {
    assert.strictEqual((await blockData('Дорожает')).side, 'o');
    assert.strictEqual((await blockData('Транспорт')).side, 'o');
    assert.strictEqual(await hasClass('Транспорт', 'lt-opp'), true);
    assert.strictEqual(await hasClass('Пробки', 'lt-opp'), false);
    assert.ok(await ev(`!!ltFind('.lt-dock button', 'Моя сторона')`));
    await shot('07-mobile-sides');
  });

  const nodesBefore = await ev(`ltRoot().querySelectorAll('.lt-node').length`);
  await handle('fold');
  await step('Ветка сворачивается, виден счётчик', async () => {
    assert.strictEqual(await ev(`ltRoot().querySelectorAll('.lt-node').length`), nodesBefore - 3);
    assert.strictEqual(await ev(`ltBlock('Дорожает').querySelector('.lt-count').textContent`), '+3');
    await shot('08-mobile-folded');
  });
  await step('Плюс не перекрывает счётчик свёрнутой ветки', async () => {
    const g = await ev(`(() => { const c = ltFind('.lt-node .lt-count', '+3').getBoundingClientRect(); const h = ltFind('.lt-handle[data-action="below"]').getBoundingClientRect(); return { countBottom: c.bottom, handleTop: h.top }; })()`);
    assert.ok(g.handleTop - g.countBottom >= 6, JSON.stringify(g));
  });
  await tapIn('.lt-node .lt-count', '+3', 'счётчик');
  await step('Нажатие на счётчик разворачивает', async () => {
    assert.strictEqual(await ev(`ltRoot().querySelectorAll('.lt-node').length`), nodesBefore);
  });
  await fitAll();

  await step('Удержание и перенос под другой блок', async () => {
    const from = await blockPoint('Транспорт');
    const to = await blockPoint('Очереди');
    await touchPath({ x: from.x, y: from.y }, { x: to.x, y: to.y }, 560);
    assert.deepStrictEqual((await blockData('Транспорт')).parents, ['Очереди']);
  });
  await step('Перенос отменяется', async () => {
    await dock('Назад');
    assert.deepStrictEqual((await blockData('Транспорт')).parents, ['Дорожает']);
  });
  await fitAll();
  await step('Удержание и перенос к соседу меняет порядок', async () => {
    const from = await blockPoint('Товары и услуги');
    const to = await blockPoint('Аренда жилья');
    await touchPath({ x: from.x, y: from.y }, { x: to.left + to.width * 0.12, y: to.y }, 560);
    assert.deepStrictEqual(await childrenText('Дорожает'), ['Товары и услуги', 'Аренда жилья', 'Транспорт']);
  });
  await step('Нельзя перенести блок в собственную ветку', async () => {
    await dock('Назад');
    await fitAll();
    const from = await blockPoint('Дорожает');
    const to = await blockPoint('Транспорт');
    await touchPath({ x: from.x, y: from.y }, { x: to.x, y: to.y }, 560);
    assert.deepStrictEqual((await blockData('Дорожает')).parents, ['Инфраструктура страдает']);
  });
  await fitAll();

  await tapIn('.lt-label', QUICK[3], 'подпись');
  await step('Нажатие на подпись открывает выбор вопроса', async () => {
    const p = await panel();
    assert.strictEqual(p.mode, 'question');
    assert.ok(p.shown && p.inside && p.onScreen && p.noScroll, JSON.stringify(p));
    assert.deepStrictEqual(p.on, [QUICK[3]]);
    await shot('09-mobile-question');
  });
  await qbtn(QUICK[4]);
  await step('Вопрос меняется сразу у всей развилки', async () => {
    assert.strictEqual((await blockData('Курорт')).q, QUICK[4]);
    assert.strictEqual((await blockData('Культурные объекты')).q, QUICK[4]);
    assert.strictEqual((await state()).mode, null);
  });

  await fitAll();
  await tapBlock('Отдых лучше');
  await tapBlock('Отдых лучше');
  await step('Повторное нажатие открывает правку прямо в блоке', async () => {
    const s = await state();
    assert.strictEqual(s.edit.kind, 'node');
    assert.strictEqual(s.edit.value, 'Отдых лучше');
    assert.ok(s.focused);
  });
  await type(' там');
  await key('Enter');
  await step('Правка сохраняется, цепочка не продолжается', async () => {
    const s = await state();
    assert.strictEqual(s.edit, null);
    assert.ok(s.nodes.includes('Отдых лучше там'), JSON.stringify(s.nodes.filter(t => t.includes('Отдых') || t.includes('там'))));
  });

  await fitAll();
  await tapBlock('Курорт');
  await dock('Связать');
  await tapBlock('Пробки');
  const withLink = (await state()).edges;
  await step('Связать добавляет стрелку', async () => {
    assert.deepStrictEqual((await blockData('Пробки')).parents.slice().sort(), ['Курорт', 'Уменьшается пропускная способность'].sort());
  });
  await dock('Связать');
  await tapBlock('Пробки');
  await step('Повторное «Связать» убирает стрелку', async () => {
    assert.strictEqual((await state()).edges, withLink - 1);
  });
  await dock('Связать');
  await tapBlock('Отдых лучше там');
  await step('Петлю создать нельзя', async () => {
    assert.strictEqual((await state()).edges, withLink - 1);
  });

  await fitAll();
  await tapBlock('Очереди');
  await menu('Удалить блок');
  await step('Удаление блока переводит выбор на родителя', async () => {
    const s = await state();
    assert.ok(!s.nodes.includes('Очереди'));
    assert.strictEqual(s.sel, 'Уменьшается пропускная способность');
  });
  await dock('Назад');
  await step('Назад возвращает блок', async () => {
    assert.ok((await state()).nodes.includes('Очереди'));
  });
  await fitAll();
  await tapBlock('Уменьшается пропускная способность');
  await menu('Удалить ветку');
  await step('Удаление ветки убирает блок и его продолжения', async () => {
    const s = await state();
    assert.ok(!s.nodes.includes('Уменьшается пропускная способность'));
    assert.ok(!s.nodes.includes('Пробки'));
    assert.ok(s.nodes.includes('Что с этим делать?'), 'блок с другими родителями остаётся');
  });
  await dock('Назад');

  await fitAll();
  await tapBlock('Отдых лучше там');
  const helpItem = await paneMenu('Как пользоваться');
  await tap(helpItem.x, helpItem.y);
  await sleep(250);
  await step('Справка открывается внутри экрана и закрывается', async () => {
    assert.ok(await ev(`!!ltFind('.lt-help')`));
    await shot('10-mobile-help');
    await tapIn('.lt-help-close', undefined, 'закрыть справку');
    assert.ok(await ev(`getComputedStyle(ltFind('.lt-help')).display === 'none'`));
  });

  await sleep(700);
  const file = await ev(`ltView().file.path`);
  await step('Блоки попадают на диск почти сразу', async () => {
    const before = fs.readFileSync(path.join(VAULT, file), 'utf8');
    await fitAll();
    await tapBlock('Отдых лучше там');
    await handle('below');
    await type('Быстрый блок');
    await key('Enter');
    await sleep(700);
    const disk = JSON.parse(fs.readFileSync(path.join(VAULT, file), 'utf8'));
    assert.notStrictEqual(JSON.stringify(disk), before);
    assert.ok(disk.nodes.some(n => n.text === 'Быстрый блок'));
  });
  await step('При сворачивании приложения написанное не теряется', async () => {
    await type('Несохранённый текст');
    await ev(`(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.visibilityState; })()`);
    await sleep(700);
    const disk = JSON.parse(fs.readFileSync(path.join(VAULT, file), 'utf8'));
    assert.ok(disk.nodes.some(n => n.text === 'Несохранённый текст'));
  });

  await fitAll();
  await tapBlock('Дорожает');
  await handle('fold');
  await sleep(700);
  const saved = JSON.parse(fs.readFileSync(path.join(VAULT, file), 'utf8'));
  await ev(`(async () => { await app.workspace.activeLeaf.detach(); })()`);
  await sleep(500);
  await ev(`app.workspace.getLeaf(true).openFile(app.vault.getAbstractFileByPath(${JSON.stringify(file)}))`);
  await sleep(1100);
  await step('После повторного открытия всё на месте', async () => {
    const s = await state();
    assert.strictEqual(s.nodes.length, saved.nodes.length);
    assert.strictEqual(s.edges, saved.edges.length);
    assert.strictEqual((await blockData('Дорожает')).collapsed, true);
    assert.strictEqual((await blockData('Дорожает')).side, 'o');
    assert.ok(await ev(`!!ltBlock('Дорожает').querySelector('.lt-count')`));
  });

  fs.writeFileSync(path.join(VAULT, 'old.tree'), JSON.stringify({ version: 1, nextId: 3, nodes: [{ id: 'n1', text: 'Старый тезис', q: '' }, { id: 'n2', text: 'Старый блок', q: 'Что именно?' }], edges: [['n1', 'n2']] }));
  fs.writeFileSync(path.join(VAULT, 'broken.tree'), '{oops');
  await sleep(1300);
  await ev(`app.workspace.getLeaf(true).openFile(app.vault.getAbstractFileByPath('old.tree'))`);
  await sleep(900);
  await step('Файл первой версии открывается', async () => {
    assert.deepStrictEqual((await state()).nodes, ['Старый тезис', 'Старый блок']);
    assert.ok(await ev(`!!ltBlock('Старый блок')`));
    assert.ok(await ev(`!!ltFind('.lt-label', 'Что именно?')`));
  });
  await tapBlock('Старый блок');
  await handle('below');
  await step('В старом дереве подпись прежняя, а новые вопросы из быстрых', async () => {
    assert.strictEqual((await state()).edit.q, '');
    assert.deepStrictEqual(await ev(`ltView().stripList`), QUICK);
  });
  await key('Escape');
  await ev(`app.workspace.getLeaf(true).openFile(app.vault.getAbstractFileByPath('broken.tree'))`);
  await sleep(900);
  await step('Нечитаемый файл не трогается и объясняет, что делать', async () => {
    assert.strictEqual(await ev(`ltView().getViewData()`), '{oops');
    assert.ok(await ev(`ltRoot().classList.contains('lt-is-broken')`));
    await ev(`ltView().save()`);
    await sleep(300);
    assert.strictEqual(fs.readFileSync(path.join(VAULT, 'broken.tree'), 'utf8'), '{oops');
    await shot('11-mobile-broken');
  });

  // Свои вопросы живут только в своём дереве
  await newTree();
  await step('«Разбора» нигде нет', async () => {
    assert.strictEqual(await ev(`!!ltFind('button', 'Разбор') || !!ltRoot().querySelector('.lt-wizard')`), false);
  });
  await tapIn('.lt-strip-all', undefined, 'Все вопросы');
  await step('Ещё до тезиса видны вопросы дерева: семь быстрых', async () => {
    const p = await panel();
    assert.ok(p.shown && p.onScreen && p.noScroll, JSON.stringify(p));
    assert.deepStrictEqual(p.list, QUICK);
    assert.strictEqual(await ev(`ltFind('.lt-qtitle').textContent`), 'Вопросы этого дерева');
  });
  await ownQuestion('Кто за это заплатит?');
  await ownQuestion('Что скажут родители?');
  await ownQuestion('Лишний вопрос');
  await step('Свои вопросы добавляются подряд, панель не закрывается', async () => {
    const p = await panel();
    assert.ok(p.shown && p.onScreen, JSON.stringify(p));
    assert.deepStrictEqual(p.list, [...QUICK, 'Кто за это заплатит?', 'Что скажут родители?', 'Лишний вопрос']);
    assert.ok(await ev(`(() => { const b = [...ltRoot().querySelectorAll('.lt-qbtn')].pop().getBoundingClientRect(); const g = ltFind('.lt-qgrid').getBoundingClientRect(); return b.top >= g.top - 1 && b.bottom <= g.bottom + 1; })()`), 'только что добавленный вопрос виден');
    await shot('12a-own-questions');
  });
  await tapIn('.lt-qdel', 'Убрать вопрос «Лишний вопрос»', 'крестик');
  await step('Крестик убирает свой вопрос, у быстрых крестика нет', async () => {
    assert.deepStrictEqual((await panel()).list, [...QUICK, 'Кто за это заплатит?', 'Что скажут родители?']);
    assert.strictEqual(await ev(`ltRoot().querySelectorAll('.lt-qdel').length`), 2);
  });
  await keyboard(true);
  await step('С клавиатурой панель вопросов видна, поле ввода не закрыто', async () => {
    const g = await ev(`(() => { const r = ltFind('.lt-qcustom').getBoundingClientRect(); const p = ltFind('.lt-qpanel').getBoundingClientRect(); return { bottom: r.bottom, top: p.top, root: ltRoot().getBoundingClientRect().top, h: innerHeight }; })()`);
    await shot('12b-own-questions-keyboard');
    assert.ok(g.bottom <= g.h - 290 + 1 && g.top >= g.root, JSON.stringify(g));
  });
  await ev(`document.body.style.setProperty('--keyboard-height', '0px')`);
  await sleep(400);
  await tapIn('.lt-qclose', undefined, 'закрыть панель');
  await step('После панели курсор снова в тезисе', async () => {
    const s = await state();
    assert.strictEqual(s.edit.kind, 'draft');
    assert.ok(s.focused);
  });
  await type('Реклама вредит детям');
  await key('Enter');
  for (let i = 0; i < QUICK.length; i++) {
    await chip(QUICK[i]);
    await type(`Ответ ${i + 1}`);
    await key('Enter');
  }
  await step('Свои вопросы стоят на кнопках после быстрых', async () => {
    assert.strictEqual((await state()).edit.q, '');
    assert.deepStrictEqual(await ev(`ltView().stripList`), [...QUICK, 'Кто за это заплатит?', 'Что скажут родители?']);
  });
  await chip('Кто за это заплатит?');
  await type('Магазины');
  await key('Enter');
  await chip('Что скажут родители?');
  await type('Поддержат');
  await key('Enter');
  await key('Escape');
  await fitAll();
  await shot('12c-all-answered');
  await step('Подписи стрелок не налезают на блоки', async () => {
    const bad = await ev(`(() => {
      const boxes = [...ltRoot().querySelectorAll('.lt-node')].map(b => b.getBoundingClientRect());
      return [...ltRoot().querySelectorAll('.lt-label')].filter(l => { const r = l.getBoundingClientRect(); return boxes.some(b => r.left < b.right - 1 && r.right > b.left + 1 && r.top < b.bottom - 1 && r.bottom > b.top + 1); }).map(l => l.textContent);
    })()`);
    assert.deepStrictEqual(bad, []);
  });
  await sleep(700);
  const ownFile = await ev(`ltView().file.path`);
  await newTree();
  await type('Другая тема');
  await key('Enter');
  await step('В новом дереве своих вопросов прошлого дерева нет', async () => {
    assert.deepStrictEqual(await ev(`ltView().stripList`), QUICK);
  });
  await key('Escape');
  await tapBackground();
  await pill('Вопросы этого дерева');
  await step('Кнопка внизу открывает вопросы дерева, курсор в поле', async () => {
    const p = await panel();
    assert.strictEqual(p.mode, 'questions');
    assert.ok(p.shown && p.onScreen, JSON.stringify(p));
    assert.ok(await ev(`document.activeElement === ltFind('.lt-qcustom')`));
  });
  await ownQuestion('Кто против?');
  await tapIn('.lt-qclose', undefined, 'закрыть панель');
  await pill('Назад');
  await step('«Назад» отменяет блок, но не свой вопрос', async () => {
    assert.deepStrictEqual((await state()).nodes, []);
    assert.deepStrictEqual(await ev(`ltView().doc.questions`), ['Кто против?']);
  });
  await ev(`app.workspace.getLeaf(true).openFile(app.vault.getAbstractFileByPath(${JSON.stringify(ownFile)}))`);
  await sleep(900);
  await step('В прежнем дереве свои вопросы на месте', async () => {
    assert.deepStrictEqual(await ev(`ltView().doc.questions`), ['Кто за это заплатит?', 'Что скажут родители?']);
    const disk = JSON.parse(fs.readFileSync(path.join(VAULT, ownFile), 'utf8'));
    assert.deepStrictEqual(disk.questions, ['Кто за это заплатит?', 'Что скажут родители?']);
    assert.strictEqual(fs.readFileSync(path.join(pluginDir, 'data.json'), 'utf8').includes('Кто за это'), false, 'в общих настройках вопросов нет');
  });

  // Ответ сопернику
  await fitAll();
  await tapBlock('Поддержат');
  await dock('Оппонент');
  await step('У блока соперника есть кнопка «Ответить», и панель помещается', async () => {
    const d = await ev(`(() => { const r = ltFind('.lt-dock').getBoundingClientRect(); const bs = [...ltRoot().querySelectorAll('.lt-dock button')]; return { labels: bs.map(b => b.textContent || b.getAttribute('aria-label')), fits: bs.every(b => { const x = b.getBoundingClientRect(); return x.left >= r.left - 1 && x.right <= r.right + 1 && x.height >= 40; }) }; })()`);
    assert.ok(d.labels.includes('Ответить'), d.labels.join());
    assert.strictEqual(d.labels.includes('Связать'), false);
    assert.ok(d.fits, 'кнопки панели помещаются');
    await shot('21-dock-reply');
  });
  await dock('Ответить');
  await step('«Ответить» начинает блок под аргументом соперника своим цветом', async () => {
    const e = await ev(`(() => { const { edit } = ltView(); return edit && { kind: edit.kind, q: edit.q, side: edit.side }; })()`);
    assert.deepStrictEqual(e, { kind: 'draft', q: 'Чем ответить?', side: '' });
  });
  await type('Это не доказано');
  await key('Enter');
  await step('Под ответом снова простая стрелка', async () => {
    const b = await blockData('Это не доказано');
    assert.deepStrictEqual(b.parents, ['Поддержат']);
    assert.strictEqual(b.side, '');
    assert.strictEqual((await state()).edit.q, '');
  });
  await key('Escape');
  await fitAll();
  await tapBlock('Ответ 1');
  await step('У своего блока в панели остаётся «Связать», ответ есть в меню', async () => {
    const labels = await ev(`[...ltRoot().querySelectorAll('.lt-dock button')].map(b => b.textContent || b.getAttribute('aria-label'))`);
    assert.ok(labels.includes('Связать') && !labels.includes('Ответить'), labels.join());
  });
  await menu('Ответить на блок');
  await step('Ответ на свой блок получает цвет соперника', async () => {
    assert.strictEqual(await ev(`ltView().edit.side`), 'o');
  });
  await key('Escape');

  // План речи
  const planItem = await paneMenu('План речи');
  await tap(planItem.x, planItem.y);
  await sleep(900);
  await step('План речи: вопросы и ответы списком рядом с деревом', async () => {
    const planPath = ownFile.replace(/\.tree$/, ' — план речи.md');
    assert.strictEqual(await ev(`app.workspace.getActiveFile().path`), planPath);
    const text = fs.readFileSync(path.join(VAULT, planPath), 'utf8');
    assert.ok(text.includes('## Реклама вредит детям\n\n- **Почему это правда?** Ответ 1\n- **Какой пример?** Ответ 6\n- **К чему это приведёт?** Ответ 2'), text.slice(0, 400));
    assert.ok(text.includes('## Отбивка\n\n- **Соперник:** Ответ 7\n\t- **Ответ. Кто за это заплатит?** Магазины\n\t\t- **Соперник. Что скажут родители?** Поддержат\n\t\t\t- **Ответ:** Это не доказано'), text);
    assert.match(text, /\n\*\*≈ 0:\d\d из 7:00\*\* \(слов: \d+, темп 130 в минуту\)\n/);
    assert.ok(await ev(`!!document.querySelector('.workspace-leaf.mod-active .markdown-preview-view.lt-speech')`), 'режим чтения с крупным шрифтом');
    assert.ok(await ev(`[...document.querySelectorAll('.workspace-leaf.mod-active .lt-speech .metadata-container')].every(m => !m.offsetParent)`), 'служебные свойства спрятаны');
    await shot('23-speech-plan');
  });

  // Длинная резолюция и длинные слова
  const LONG = 'ЭП предпочитает жёсткую демократизацию мягкой в отношении государств, неспособных самостоятельно обеспечить безопасность населения';
  await newTree();
  await type(LONG);
  await step('Длинный верхний блок становится широким уже при вводе', async () => {
    assert.strictEqual(await ev(`ltFind('.lt-editor').offsetWidth`), 320);
  });
  await key('Enter');
  await key('Escape');
  await step('Длинная резолюция стоит широким невысоким блоком', async () => {
    const b = await ev(`(() => { const b = ltBlock(${JSON.stringify(LONG)}); return { w: b.offsetWidth, h: b.offsetHeight, wide: b.classList.contains('lt-wide') }; })()`);
    assert.strictEqual(b.w, 320);
    assert.ok(b.wide);
    assert.ok(b.h < 130, `высота ${b.h}`);
    assert.deepStrictEqual(await brokenWords(LONG), []);
  });
  await handle('below');
  await type('Справедливость');
  await beside();
  await type('Функционирование государственных институтов');
  await beside();
  await type('Правительство');
  await tapBackground();
  await step('Длинные слова пишутся целиком', async () => {
    assert.deepStrictEqual(await brokenWords('Справедливость'), []);
    assert.deepStrictEqual(await brokenWords('Функционирование государственных институтов'), []);
    assert.deepStrictEqual(await brokenWords('Правительство'), []);
  });
  await fitAll();
  await shot('24-wide-root');
  await tapBlock(LONG);
  await tapBlock(LONG);
  await step('При правке широкого блока поле ввода той же ширины', async () => {
    assert.strictEqual(await ev(`ltFind('.lt-editor').offsetWidth`), 320);
  });
  await key('Escape');
  const widePdf = (await ev(`ltView().file.path`)).replace(/\.tree$/, '.pdf');
  await fitAll();
  await tapBlock('Справедливость');
  await menu('Экспорт в PDF');
  await sleep(3500);
  await step('В PDF резолюция тоже широкая, а слова целые', async () => {
    const info = await checkPdf('wide', widePdf);
    assert.ok(info.pdf.h < 420, `страница невысокая: ${info.pdf.h}`);
  });

  await ev(`app.workspace.getLeaf(true).openFile(app.vault.getAbstractFileByPath(${JSON.stringify(file)}))`);
  await sleep(1000);
  await ev(`document.body.classList.replace('theme-light', 'theme-dark')`);
  await fitAll();
  await tapBlock('Отдых лучше там');
  await sleep(400);
  await shot('12-mobile-dark');

  const pdfFile = file.replace(/\.tree$/, '.pdf');
  await menu('Экспорт в PDF');
  await sleep(3500);
  await step('Телефон: PDF со всем деревом, на белом фоне даже в тёмной теме', async () => {
    const info = await checkPdf('mobile', pdfFile);
    assert.ok(info.blue > 5, `синие блоки оппонента нарисованы: ${info.blue}`);
    assert.ok(info.img[0] * info.img[1] <= 8e6 + 1e5, `картинка умещается в память телефона: ${info.img}`);
    assert.strictEqual(await ev(`app.workspace.activeLeaf.view.getViewType()`), 'pdf');
    await shot('17-mobile-pdf');
  });
  await ev(`app.workspace.getLeaf(true).openFile(app.vault.getAbstractFileByPath(${JSON.stringify(file)}))`);
  await sleep(1000);
  const sizeBefore = fs.statSync(path.join(VAULT, pdfFile)).mtimeMs;
  await step('Экспорт есть в меню с тремя точками', async () => {
    const c = await paneMenu('Экспорт в PDF');
    await shot('18-mobile-pane-menu');
    await tap(c.x, c.y);
    await sleep(3500);
  });
  await step('Повторный экспорт заменяет прежний файл', async () => {
    assert.ok(fs.statSync(path.join(VAULT, pdfFile)).mtimeMs > sizeBefore);
    await checkPdf('mobile-again', pdfFile);
    assert.strictEqual(fs.readdirSync(VAULT).filter(f => f.endsWith('.pdf')).length, 3);
  });

  // ---------- 2.5: тренажёр (телефон) ----------
  const OWN_MOTION = 'ЭП обязала бы врачей учить пациентов первой помощи';
  const CAR_MOTION = 'ЭП запретила бы автомобили в центре крупных городов';
  fs.writeFileSync(path.join(VAULT, 'Резолюции.md'), `# Мои резолюции\n- ${OWN_MOTION}\n`);
  await sleep(800);
  // Все встроенные резолюции уже были недавно: свежей остаётся только своя.
  await ev(`(() => { const p = app.plugins.plugins['logic-tree']; p.data.recentMotions = p.constructor.TRAIN_MOTIONS.slice(); p.data.training = null; })()`);
  const tr = () => ev(`(() => {
    const v = ltView();
    const root = ltRoot();
    const q = s => [...root.querySelectorAll(s)];
    const text = s => { const e = root.querySelector(s); return e ? e.textContent : null; };
    return {
      type: v.getViewType(),
      stage: root.dataset.stage,
      clock: text('.lt-tr-clock'),
      clockLate: !!root.querySelector('.lt-tr-clock.is-late'),
      pace: (() => { const p = root.querySelector('.lt-tr-pace'); return p && p.style.display !== 'none' ? p.textContent : ''; })(),
      tabs: q('.lt-tr-tab').map(b => b.querySelector('.lt-tr-tabname').textContent),
      tabOn: text('.lt-tr-tab.is-on .lt-tr-tabname'),
      tabDue: text('.lt-tr-tab.is-due .lt-tr-tabname'),
      fields: q('textarea.lt-tr-field').map(a => a.dataset.key || 'motion'),
      values: Object.fromEntries(q('textarea.lt-tr-field').map(a => [a.dataset.key || 'motion', a.value])),
      pos: q('.lt-tr-posbtn.is-on').map(b => b.dataset.pos),
      marks: q('.lt-tr-mark').map(m => m.textContent),
      chips: q('.lt-tr-chip').map(c => c.textContent),
      now: text('.lt-tr-now'),
      nowPart: text('.lt-tr-saypart.is-now .lt-tr-parttitle'),
      thesis: q('.lt-tr-thesis').map(e => e.textContent),
      missing: q('.lt-tr-missing li').map(e => e.textContent),
      late: q('.lt-tr-statvalue.is-late').length,
      wide: root.scrollWidth > root.clientWidth + 1 || q('.lt-tr-scroll').some(s => s.scrollWidth > s.clientWidth + 1),
      small: q('button').filter(b => b.offsetParent && b.getBoundingClientRect().height < 34).map(b => b.textContent),
    };
  })()`);
  const trTap = async (sel, text) => {
    const c = await ev(`(() => { const e = [...ltRoot().querySelectorAll(${JSON.stringify(sel)})].find(x => ${JSON.stringify(text)} === null || x.textContent === ${JSON.stringify(text)} || x.dataset.key === ${JSON.stringify(text)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const c = ltCenter(e); const top = document.elementFromPoint(c.x, c.y); c.free = !!top && (top === e || e.contains(top) || top.contains(e) && top.tagName === 'LABEL'); return c; })()`);
    assert.ok(c, `нет в тренажёре: ${sel} ${text}`);
    assert.ok(c.free, `кнопку закрывает что-то другое: ${sel} ${text}`);
    await tap(c.x, c.y);
  };
  const trData = () => ev(`JSON.parse(JSON.stringify(app.plugins.plugins['logic-tree'].data.training))`);
  const trNote = async () => {
    const t = await trData();
    return t && t.path && fs.existsSync(path.join(VAULT, t.path)) ? fs.readFileSync(path.join(VAULT, t.path), 'utf8') : '';
  };

  await step('Тренировка открывается значком таймера', async () => {
    // На телефоне значки левой панели собраны в меню действий Obsidian: здесь нажимается сам значок.
    const found = await ev(`(() => {
      const item = (app.workspace.leftRibbon.items || []).find(i => i.title === 'Тренировка речи');
      if (!item) return false;
      item.callback();
      return true;
    })()`);
    assert.ok(found, 'есть значок таймера «Тренировка речи»');
    await sleep(900);
    await ev(PAGE_HELPERS);
    const s = await tr();
    assert.strictEqual(s.type, 'logic-tree-trainer');
    assert.strictEqual(s.stage, 'start');
  });
  await step('Старт: своя резолюция из заметки «Резолюции», случайная позиция', async () => {
    const s = await tr();
    assert.strictEqual(s.values.motion, OWN_MOTION);
    assert.strictEqual(s.pos.length, 1);
    assert.ok(!s.wide, 'нет прокрутки вбок');
    assert.deepStrictEqual(s.small, []);
    await shot('30-trainer-start');
  });
  await step('«Другая резолюция» меняет текст, позицию можно выбрать', async () => {
    await trTap('.lt-tr-again', null);
    assert.notStrictEqual((await tr()).values.motion, OWN_MOTION);
    await trTap('.lt-tr-posbtn', 'ЗОЗакрывающая Оппозиция');
    assert.deepStrictEqual((await tr()).pos, ['co']);
  });
  await trTap('textarea.lt-tr-motion', null);
  await ev(`(() => { const a = ltRoot().querySelector('textarea.lt-tr-motion'); a.select(); })()`);
  await type(CAR_MOTION);
  await trTap('.lt-tr-go', null);
  await sleep(1500);
  await step('Подготовка: таймер 15 минут, три вкладки, заметка создана', async () => {
    const s = await tr();
    assert.strictEqual(s.stage, 'prep');
    assert.ok(['15:00', '14:59', '14:58'].includes(s.clock), s.clock);
    assert.deepStrictEqual(s.tabs, ['О чём спор', 'Все идеи', 'Лист речи']);
    assert.strictEqual(s.tabOn, 'О чём спор');
    assert.deepStrictEqual(s.fields, ['words', 'prove', 'win', 'lose']);
    assert.strictEqual(s.pace, '');
    const t = await trData();
    assert.strictEqual(t.motion, CAR_MOTION);
    assert.strictEqual(t.pos, 'co');
    assert.match(t.path, /^Тренировки\/Тренировка \d{4}-\d\d-\d\d \d\d-\d\d\.md$/);
    assert.match(await trNote(), /\*\*Позиция:\*\* ЗО, Закрывающая Оппозиция/);
    assert.ok(!s.wide);
    assert.deepStrictEqual(s.small, []);
  });
  await trTap('textarea.lt-tr-field', 'words');
  await type('центр — внутри кольца');
  await sleep(700);
  await step('Текст поля сразу запоминается', async () => {
    assert.strictEqual((await trData()).f.words, 'центр — внутри кольца');
  });
  await ev(`(() => { const v = ltView(); v.t.t0 -= 4 * 60000; v.tick(); })()`);
  await step('Отстаёшь от времени: подсказка «пора к идеям» и метка на вкладке', async () => {
    const s = await tr();
    assert.match(s.pace, /идеи/);
    assert.ok(s.clockLate);
    assert.strictEqual(s.tabDue, 'Все идеи');
    await shot('31-trainer-late');
  });
  await trTap('.lt-tr-pace', null);
  await step('Нажатие на подсказку открывает нужную вкладку', async () => {
    const s = await tr();
    assert.strictEqual(s.tabOn, 'Все идеи');
    assert.deepStrictEqual(s.fields, ['ours', 'theirs']);
    assert.strictEqual(s.pace, '');
  });
  await trTap('textarea.lt-tr-field', 'ours');
  await type('воздух\nпробки\nбедные районы');
  await trTap('.lt-tr-next', null);
  await step('Лист речи: отметки времени как на бумаге, у ЗО расширение', async () => {
    const s = await tr();
    assert.strictEqual(s.tabOn, 'Лист речи');
    assert.deepStrictEqual(s.marks, ['0:00', '0:30', '1:30', '4:00', '6:30']);
    assert.ok(await ev(`ltRoot().querySelector('[data-part="a1"] .lt-tr-hint').textContent.includes('Расширение')`));
    assert.deepStrictEqual(s.chips.slice(0, 3), ['воздух', 'пробки', 'бедные районы']);
    assert.ok(s.chips.includes('Масштаб'));
    assert.ok(!s.wide);
    assert.deepStrictEqual(s.small, []);
  });
  await trTap('[data-for="a1.thesis"] .lt-tr-chip', 'бедные районы');
  await type(' теряют доступ к работе');
  await trTap('[data-for="a1.weigh"] .lt-tr-chip', 'Масштаб');
  await type('тысячи семей');
  await trTap('textarea.lt-tr-field', 'a1.why');
  await type('дальние районы → нет метро → машина');
  await trTap('textarea.lt-tr-field', 'intro');
  await type('Город для людей, а не для машин.');
  await sleep(300);
  await step('Идея становится тезисом, критерий подставляется в «Почему важнее»', async () => {
    const f = (await trData()).f;
    assert.strictEqual(f['a1.thesis'], 'бедные районы теряют доступ к работе');
    assert.strictEqual(f['a1.weigh'], 'Масштаб: тысячи семей');
    await ev(`ltRoot().querySelector('[data-part="a1"]').scrollIntoView()`);
    await shot('32-trainer-sheet');
  });
  await step('Тренировка переживает закрытие вкладки', async () => {
    await ev(`ltView().leaf.detach()`);
    await sleep(600);
    assert.match(await trNote(), /### 1:30 Аргумент 1: бедные районы теряют доступ к работе/);
    await ev(`app.commands.executeCommandById('logic-tree:trainer')`);
    await sleep(900);
    await ev(PAGE_HELPERS);
    const s = await tr();
    assert.strictEqual(s.stage, 'prep');
    assert.strictEqual(s.tabOn, 'Все идеи', 'открывается вкладка по времени');
    assert.strictEqual(s.values.ours, 'воздух\nпробки\nбедные районы');
  });
  await ev(`(() => { const v = ltView(); v.goTab(2); })()`);
  await trTap('.lt-tr-next', null);
  await step('Речь: лист крупно, таймер 7 минут ждёт кнопку', async () => {
    const s = await tr();
    assert.strictEqual(s.stage, 'speak');
    assert.strictEqual(s.clock, '7:00');
    assert.deepStrictEqual(s.thesis, ['бедные районы теряют доступ к работе', 'Тезис не записан']);
    assert.ok((await trData()).p1 > 0);
    assert.ok(!s.wide);
  });
  await trTap('.lt-tr-start', null);
  await ev(`(() => { const v = ltView(); v.t.s0 -= 95000; v.tick(); })()`);
  await sleep(700);
  await step('Через 1:35 подсвечен аргумент 1', async () => {
    const s = await tr();
    assert.match(s.clock, /^1:3[5-8]$/);
    assert.strictEqual(s.nowPart, 'Аргумент 1');
    assert.strictEqual(s.now, 'Сейчас: Аргумент 1');
    await shot('33-trainer-speak');
  });
  await ev(`(() => { const v = ltView(); v.t.s0 -= 340000; v.tick(); })()`);
  await step('После 7 минут: время вышло', async () => {
    const s = await tr();
    assert.match(s.now, /Время вышло/);
    assert.ok(s.clockLate);
    assert.strictEqual(s.nowPart, 'Вывод');
  });
  await trTap('.lt-tr-stop', null);
  await sleep(1500);
  await step('Итог: время и что осталось пустым', async () => {
    const s = await tr();
    assert.strictEqual(s.stage, 'done');
    assert.strictEqual(s.late, 1, 'речь дольше 7 минут');
    assert.ok(s.missing.includes('Аргумент 2: тезис'));
    assert.ok(s.missing.includes('Вывод'));
    assert.ok(!s.missing.includes('Вступление'));
    await shot('34-trainer-done');
    const note = await trNote();
    assert.match(note, /\*\*Время:\*\* подготовка \d+:\d\d из 15:00, речь 7:1\d из 7:00/);
    assert.match(note, /- \*\*Почему важнее:\*\* Масштаб: тысячи семей/);
    assert.match(note, /\*\*За нашу сторону\*\*\n- воздух\n- пробки\n- бедные районы/);
  });
  await trTap('.lt-tr-open', null);
  await sleep(1200);
  await step('Заметка тренировки открывается в режиме чтения', async () => {
    const v = await ev(`(() => { const v = app.workspace.activeLeaf.view; return { type: v.getViewType(), mode: v.getMode && v.getMode(), cls: !!document.querySelector('.workspace-leaf.mod-active .markdown-preview-view.lt-speech') }; })()`);
    assert.deepStrictEqual(v, { type: 'markdown', mode: 'preview', cls: true });
    await shot('35-trainer-note');
  });
  await ev(`app.commands.executeCommandById('logic-tree:trainer')`);
  await sleep(700);
  await ev(PAGE_HELPERS);
  await trTap('.lt-tr-new', null);
  await sleep(600);
  await step('«Новая тренировка» начинает заново, старая заметка остаётся', async () => {
    const s = await tr();
    assert.strictEqual(s.stage, 'start');
    assert.strictEqual(await trData(), null);
    assert.strictEqual(fs.readdirSync(path.join(VAULT, 'Тренировки')).length, 1);
  });

  // ---------- Несколько деревьев в одном файле ----------
  await newTree();
  const bothFile = await ev(`ltView().file.path`);
  const tab = t => tapIn('.lt-tab', t, `вкладка ${t}`);
  const tabs = () => ev(`[...ltRoot().querySelectorAll('.lt-tab:not(.lt-tab-add)')].map(t => t.textContent + (t.classList.contains('is-on') ? '*' : ''))`);
  const onDisk = () => JSON.parse(fs.readFileSync(path.join(VAULT, bothFile), 'utf8'));
  const tabMenu = async (name, item) => {
    await tab(name);
    await sleep(700);
    const c = await ev(`(() => { const e = [...document.querySelectorAll('.menu .menu-item')].find(m => m.querySelector('.menu-item-title').textContent === ${JSON.stringify(item)}); return e ? ltCenter(e) : null; })()`);
    assert.ok(c, `в меню вкладки нет пункта: ${item}`);
    await tap(c.x, c.y);
    await sleep(300);
  };
  // Пункт меню, которое открывает кнопка на схеме.
  const pickMenu = async (item, picture) => {
    await sleep(700);
    if (picture) await shot(picture);
    const c = await ev(`(() => { const e = [...document.querySelectorAll('.menu .menu-item')].find(m => m.querySelector('.menu-item-title').textContent === ${JSON.stringify(item)}); return e ? ltCenter(e) : null; })()`);
    assert.ok(c, `в меню нет пункта: ${item}`);
    await tap(c.x, c.y);
    await sleep(300);
  };
  const addTree = async (item, picture) => {
    await tapIn('.lt-tab-add', undefined, 'плюс для нового дерева');
    await pickMenu(item, picture);
  };
  await type('Надо запретить машины в центре');
  await key('Enter');
  await type('Станет чище воздух');
  await tapBackground();
  await fitAll();
  await step('Пока дерево одно, вместо вкладок кнопка «Дерево» с плюсом', async () => {
    assert.deepStrictEqual(await tabs(), []);
    assert.strictEqual(onDisk().boards, undefined);
    assert.strictEqual(await ev(`ltFind('.lt-tab-add').textContent`), 'Дерево');
    assert.ok(await ev(`(() => { const r = ltRoot().querySelector('.lt-pill').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })()`));
  });
  await addTree('Ещё дерево в этом файле', '44-2-add-menu');
  await step('Второе дерево открывается пустым и сразу ждёт тезис', async () => {
    assert.deepStrictEqual(await tabs(), ['За', 'Против*']);
    const s = await state();
    assert.deepStrictEqual(s.nodes, []);
    assert.ok(s.edit && s.focused, JSON.stringify(s));
    await shot('tabs-1-new');
  });
  await type('Запрет навредит магазинам');
  await key('Enter');
  await type('Покупатели уедут в торговые центры');
  await step('Переключение во время ввода сохраняет написанное', async () => {
    await tab('За');
    assert.deepStrictEqual(await tabs(), ['За*', 'Против']);
    assert.deepStrictEqual((await state()).nodes, ['Надо запретить машины в центре', 'Станет чище воздух']);
    assert.ok(await ev(`!!ltBlock('Станет чище воздух') && !ltBlock('Запрет навредит магазинам')`));
    await sleep(500);
    assert.deepStrictEqual(onDisk().boards.map(b => b.nodes.map(n => n.text)), [['Надо запретить машины в центре', 'Станет чище воздух'], ['Запрет навредит магазинам', 'Покупатели уедут в торговые центры']]);
    await shot('tabs-2-for');
  });
  await step('Схема не прячется под вкладками', async () => {
    await fitAll();
    assert.ok(await ev(`ltRoot().querySelector('.lt-node').getBoundingClientRect().top >= ltRoot().querySelector('.lt-tabs').getBoundingClientRect().bottom`));
    assert.ok(await ev(`(() => { const r = ltRoot().querySelector('.lt-tabs').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })()`));
  });
  await step('Вкладка запоминает, где её оставили', async () => {
    await touchPath({ x: 200, y: 560 }, { x: 170, y: 500 });
    const before = await state();
    await tab('Против');
    await tab('За');
    const after = await state();
    assert.deepStrictEqual([after.x, after.y, after.k], [before.x, before.y, before.k]);
  });
  await step('Вкладка переименовывается, имя сохраняется нажатием мимо', async () => {
    await tabMenu('За', 'Переименовать');
    assert.ok(await ev(`document.activeElement === ltFind('.lt-tab-name')`));
    await shot('tabs-3-rename');
    await type('Правительство');
    await tapBackground();
    assert.deepStrictEqual(await tabs(), ['Правительство*', 'Против']);
    await tab('Против');
    await tabMenu('Против', 'Переименовать');
    await type('Оппозиция');
    await key('Enter');
    assert.deepStrictEqual(await tabs(), ['Правительство', 'Оппозиция*']);
    await sleep(500);
    assert.deepStrictEqual(onDisk().boards.map(b => b.name), ['Правительство', 'Оппозиция']);
  });
  await step('Удалённое дерево возвращается кнопкой «Назад»', async () => {
    await tabMenu('Оппозиция', 'Удалить это дерево');
    assert.deepStrictEqual(await tabs(), []);
    assert.deepStrictEqual((await state()).nodes, ['Надо запретить машины в центре', 'Станет чище воздух']);
    await sleep(500);
    assert.strictEqual(onDisk().boards, undefined);
    await ev(`document.querySelectorAll('.notice').forEach(n => n.remove())`);
    await pill('Назад');
    assert.deepStrictEqual(await tabs(), ['Правительство', 'Оппозиция*']);
    assert.deepStrictEqual((await state()).nodes, ['Запрет навредит магазинам', 'Покупатели уедут в торговые центры']);
  });
  await step('Плюс для нового дерева виден и при длинных названиях вкладок', async () => {
    for (const name of ['Правительство', 'Оппозиция']) {
      if (!(await tabs()).includes(`${name}*`)) await tab(name);
      await sleep(300);
      const g = await ev(`(() => { const p = ltFind('.lt-tab-add').getBoundingClientRect(); const on = ltFind('.lt-tab.is-on').getBoundingClientRect(); const x = p.left + p.width / 2; const hit = document.elementFromPoint(x, p.top + p.height / 2); return { plus: [p.left, p.right], on: [on.left, on.right], timer: ltFind('.lt-timer').getBoundingClientRect().left, hit: !!hit && !!hit.closest('.lt-tab-add') }; })()`);
      assert.ok(g.hit && g.plus[1] <= g.timer && g.on[0] >= 0 && g.on[1] <= g.plus[0] + 1, `${name}: ${JSON.stringify(g)}`);
      await shot(`tabs-5-${name === 'Оппозиция' ? 'second' : 'first'}`);
    }
  });
  await step('План речи собирается по открытой вкладке', async () => {
    const c = await paneMenu('План речи');
    await tap(c.x, c.y);
    await sleep(1500);
    const note = fs.readFileSync(path.join(VAULT, bothFile.replace(/\.tree$/, ' — Оппозиция — план речи.md')), 'utf8');
    assert.ok(note.includes('Запрет навредит магазинам') && !note.includes('Станет чище воздух'), note);
  });
  await ev(`app.workspace.getLeaf(true).openFile(app.vault.getAbstractFileByPath(${JSON.stringify(bothFile)}))`);
  await sleep(900);
  await ev(PAGE_HELPERS);
  await step('План всех вкладок: одна заметка, по заголовку на вкладку', async () => {
    const c = await paneMenu('План речи всех вкладок');
    await tap(c.x, c.y);
    await sleep(1500);
    const rel = bothFile.replace(/\.tree$/, ' — план речи всех вкладок.md');
    assert.strictEqual(await ev(`app.workspace.getActiveFile().path`), rel);
    const note = fs.readFileSync(path.join(VAULT, rel), 'utf8');
    assert.deepStrictEqual(note.match(/^#{1,2} .*/gm), ['# Правительство', '## Надо запретить машины в центре', '# Оппозиция', '## Запрет навредит магазинам']);
    await shot('tabs-4-all-plans');
  });
  await ev(`app.workspace.getLeaf(true).openFile(app.vault.getAbstractFileByPath(${JSON.stringify(bothFile)}))`);
  await sleep(900);
  await ev(PAGE_HELPERS);
  await step('Команда «План речи всех вкладок» собирает ту же заметку заново', async () => {
    const rel = bothFile.replace(/\.tree$/, ' — план речи всех вкладок.md');
    const before = fs.readFileSync(path.join(VAULT, rel), 'utf8');
    fs.writeFileSync(path.join(VAULT, rel), 'старое');
    await sleep(600);
    await ev(`app.commands.executeCommandById('logic-tree:speech-plan-all')`);
    await sleep(1500);
    assert.strictEqual(fs.readFileSync(path.join(VAULT, rel), 'utf8'), before);
  });
  await ev(`app.workspace.getLeaf(true).openFile(app.vault.getAbstractFileByPath(${JSON.stringify(bothFile)}))`);
  await sleep(900);
  await ev(PAGE_HELPERS);
  await step('При новом открытии файла видна последняя вкладка', async () => {
    assert.deepStrictEqual(await tabs(), ['Правительство', 'Оппозиция*']);
    assert.deepStrictEqual((await state()).nodes, ['Запрет навредит магазинам', 'Покупатели уедут в торговые центры']);
  });

  // ---------- 4.3: плюсы с четырёх сторон ----------
  await newTree();
  await ev(PAGE_HELPERS);
  await type('Форма нужна');
  await key('Enter');
  await chip(QUICK[0]);
  await type('Меньше травли');
  await key('Enter');
  await chip(QUICK[1]);
  await type('Дети лучше учатся');
  await tapBackground();
  const HANDLES = ['above', 'before', 'beside', 'below', 'fold'];
  const handleBoxes = () => ev(`(() => {
    const out = {};
    const put = (name, e) => { const r = e.getBoundingClientRect(); out[name] = { l: r.left, t: r.top, r: r.right, b: r.bottom, shown: r.width > 0 }; };
    ${JSON.stringify(HANDLES)}.forEach(a => put(a, ltFind('.lt-handle[data-action="' + a + '"]')));
    put('block', ltRoot().querySelector('.lt-node.is-selected'));
    put('view', ltRoot().querySelector('.lt-viewport'));
    return out;
  })()`);
  await tapBlock('Меньше травли');
  await step('Плюсы с четырёх сторон: все на экране и не налезают друг на друга', async () => {
    await sleep(300);
    const g = await handleBoxes();
    for (const a of HANDLES) {
      const h = g[a];
      assert.ok(h.shown && h.l >= g.view.l && h.r <= g.view.r && h.t >= g.view.t && h.b <= g.view.b, `${a}: ${JSON.stringify(g)}`);
      for (const b of HANDLES) if (a < b) assert.ok(h.r <= g[b].l || g[b].r <= h.l || h.b <= g[b].t || g[b].b <= h.t, `${a} и ${b}: ${JSON.stringify(g)}`);
    }
    await shot('43-1-handles');
  });
  await step('Подпись стрелки над выбранным блоком по-прежнему нажимается', async () => {
    const c = await ev(`ltCenter(ltRoot().querySelector('.lt-label'))`);
    await tap(c.x, c.y);
    assert.strictEqual((await state()).mode, 'question');
    await tapIn('.lt-qclose', undefined, 'Закрыть');
  });
  await handle('above');
  await step('Плюс сверху: поле стоит на стрелке, ветка ниже на месте', async () => {
    const s = await state();
    assert.deepStrictEqual(s.edit.parents, ['Форма нужна']);
    assert.strictEqual(s.edit.q, QUICK[0]);
    assert.ok(s.focused);
    const g = await ev(`(() => { const y = e => e.getBoundingClientRect(); return { top: y(ltBlock('Форма нужна')).bottom, edTop: y(ltView().editor).top, edBottom: y(ltView().editor).bottom, next: y(ltBlock('Меньше травли')).top, labels: [...ltRoot().querySelectorAll('.lt-label')].map(l => l.textContent) }; })()`);
    assert.ok(g.top < g.edTop && g.edBottom < g.next, JSON.stringify(g));
    assert.deepStrictEqual(g.labels, [QUICK[0], QUICK[1]], 'новая стрелка без вопроса');
    assert.strictEqual(await ev(`getComputedStyle(ltFind('.lt-strip-beside')).display`), 'none');
    await shot('43-2-insert');
  });
  await key('Escape');
  await step('Пустая вставка ничего не меняет', async () => {
    assert.deepStrictEqual((await blockData('Меньше травли')).parents, ['Форма нужна']);
    assert.strictEqual((await state()).sel, 'Меньше травли');
  });
  await handle('above');
  await type('Не видно, кто беднее');
  await key('Enter');
  await step('Вставленный блок сохранён между двумя, новый ввод сам не начинается', async () => {
    const s = await state();
    assert.strictEqual(s.edit, null);
    assert.strictEqual(s.sel, 'Не видно, кто беднее');
    assert.deepStrictEqual((await blockData('Не видно, кто беднее')).parents, ['Форма нужна']);
    assert.strictEqual((await blockData('Не видно, кто беднее')).q, QUICK[0]);
    assert.deepStrictEqual((await blockData('Меньше травли')).parents, ['Не видно, кто беднее']);
    assert.strictEqual((await blockData('Меньше травли')).q, '');
    assert.deepStrictEqual((await blockData('Дети лучше учатся')).parents, ['Меньше травли']);
    await shot('43-3-inserted');
  });
  await dock('Назад');
  await step('«Назад» убирает вставку целиком', async () => {
    assert.deepStrictEqual((await state()).nodes, ['Форма нужна', 'Меньше травли', 'Дети лучше учатся']);
    assert.deepStrictEqual((await blockData('Меньше травли')).parents, ['Форма нужна']);
  });
  await handle('before');
  await type('Дешевле родителям');
  await step('Плюс слева: блок встаёт слева, стрелка простая', async () => {
    assert.strictEqual((await state()).edit.q, '');
    await tapBackground();
    assert.deepStrictEqual(await childrenText('Форма нужна'), ['Дешевле родителям', 'Меньше травли']);
    assert.ok((await blockPoint('Дешевле родителям')).x < await ev(`ltCenter(ltBlock('Меньше травли')).x`));
  });
  await fitAll();
  await tapBlock('Форма нужна');
  await handle('above');
  await type('Школа должна быть равной');
  await tapBackground();
  await step('Плюс сверху у тезиса ставит новый верхний блок', async () => {
    assert.deepStrictEqual((await blockData('Школа должна быть равной')).parents, []);
    const was = await blockData('Форма нужна');
    assert.deepStrictEqual([was.parents, was.q], [['Школа должна быть равной'], '']);
  });
  await fitAll();
  await shot('43-4-tree');
  await tapBlock('Школа должна быть равной');
  await step('У верхнего блока плюсы тоже на экране', async () => {
    await sleep(300);
    const g = await handleBoxes();
    assert.ok(g.above.t >= g.view.t, JSON.stringify(g));
  });
  await tapBackground();

  // ---------- 4.4: простая стрелка, новое дерево под рукой, таймер ----------
  await tapBlock('Форма нужна');
  await step('Простая стрелка над выбранным блоком нажимается и открывает вопросы', async () => {
    await sleep(300);
    const c = await ev(`(() => { const id = ltBlock('Форма нужна').dataset.id; const b = [...ltRoot().querySelectorAll('.lt-bare')].find(e => e.dataset.ids === id).getBoundingClientRect(); const h = ltFind('.lt-handle[data-action="above"]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: (b.top + h.top) / 2, free: h.top - b.top }; })()`);
    assert.ok(c.free >= 24, `над плюсом есть место для пальца: ${c.free}`);
    await tap(c.x, c.y);
    assert.strictEqual((await panel()).mode, 'question');
    await qbtn(QUICK[2]);
    assert.strictEqual((await blockData('Форма нужна')).q, QUICK[2]);
    assert.ok(await ev(`!!ltFind('.lt-label', ${JSON.stringify(QUICK[2])})`));
  });
  await tapBackground();

  const clockText = () => ev(`ltFind('.lt-timer-time').textContent`);
  const timerLook = () => ev(`(() => { const t = ltFind('.lt-timer'); return { look: t.dataset.look, late: t.classList.contains('is-late'), more: getComputedStyle(ltFind('.lt-timer-more')).display !== 'none' }; })()`);
  await step('Верхний ряд: дерево слева, таймер справа, оба на экране', async () => {
    const g = await ev(`(() => { const b = s => { const r = ltFind(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }; return { tabs: b('.lt-tabs'), timer: b('.lt-timer'), w: innerWidth }; })()`);
    assert.ok(g.tabs.l >= 0 && g.tabs.r <= g.timer.l && g.timer.r <= g.w && g.timer.b - g.timer.t >= 40, JSON.stringify(g));
    assert.strictEqual(await clockText(), '7:30');
  });
  await tapIn('.lt-timer-go', undefined, 'время');
  await step('Таймер идёт, случайно сбросить его нечем', async () => {
    await sleep(2200);
    assert.match(await clockText(), /^7:2[678]$/);
    assert.deepStrictEqual(await timerLook(), { look: 'run', late: false, more: false });
    await shot('44-3-timer-run');
  });
  const timerTree = await ev(`ltView().file.path`);
  await addTree('Новый файл с деревом');
  await sleep(900);
  await ev(PAGE_HELPERS);
  await step('Новый файл открывается пустым деревом, таймер идёт дальше', async () => {
    assert.notStrictEqual(await ev(`ltView().file.path`), timerTree);
    const s = await state();
    assert.deepStrictEqual(s.nodes, []);
    assert.ok(s.edit && s.focused, JSON.stringify(s));
    assert.match(await clockText(), /^7:[12]\d$/);
    assert.strictEqual((await timerLook()).look, 'run');
  });
  await tapIn('.lt-timer-go', undefined, 'время');
  await step('Второе нажатие останавливает таймер, ввод не закрывается', async () => {
    const was = await clockText();
    await sleep(1300);
    assert.strictEqual(await clockText(), was);
    assert.deepStrictEqual(await timerLook(), { look: 'pause', late: false, more: true });
    const s = await state();
    assert.ok(s.edit && s.focused, 'клавиатура осталась');
  });
  await tapIn('.lt-timer-more', undefined, 'сначала');
  await step('Кнопка «сначала» возвращает полное время', async () => {
    assert.strictEqual(await clockText(), '7:30');
    assert.strictEqual((await timerLook()).look, 'fresh');
  });
  await tapIn('.lt-timer-more', undefined, 'минуты');
  await pickMenu('6:30', '44-4-timer-menu');
  await step('Минуты выбираются из списка и запоминаются', async () => {
    assert.strictEqual(await clockText(), '6:30');
    await sleep(900);
    assert.strictEqual(JSON.parse(fs.readFileSync(path.join(pluginDir, 'data.json'), 'utf8')).timer, 390);
  });
  await tapIn('.lt-timer-more', undefined, 'минуты');
  await pickMenu('Своё время…');
  await step('Своё время пишется как 2,5', async () => {
    await sleep(500);
    const c = await ev(`ltCenter(document.querySelector('.modal input'))`);
    await tap(c.x, c.y);
    await type('2,5');
    await shot('44-5-timer-custom');
    await key('Enter');
    await sleep(500);
    assert.strictEqual(await ev(`!!document.querySelector('.modal input')`), false, 'окно закрылось');
    assert.strictEqual(await clockText(), '2:30');
  });
  await step('После нуля таймер краснеет и показывает, на сколько дольше', async () => {
    await ev(`(() => { const p = app.plugins.plugins['logic-tree']; p.setTimer(1); p.toggleTimer(); })()`);
    await sleep(2400);
    assert.match(await clockText(), /^\+0:0[12]$/);
    assert.deepStrictEqual(await timerLook(), { look: 'run', late: true, more: false });
    await shot('44-6-timer-over');
    await ev(`(() => { const p = app.plugins.plugins['logic-tree']; p.toggleTimer(); p.setTimer(450); })()`);
    assert.strictEqual(await clockText(), '7:30');
  });
  await step('Новое дерево первым пунктом в меню с тремя точками', async () => {
    const was = await ev(`ltView().file.path`);
    const c = await paneMenu('Новое дерево');
    await shot('44-7-pane-menu');
    await tap(c.x, c.y);
    await sleep(1100);
    await ev(PAGE_HELPERS);
    assert.notStrictEqual(await ev(`ltView().file.path`), was);
    assert.deepStrictEqual((await state()).nodes, []);
  });
  await step('Меню папки создаёт дерево прямо в ней', async () => {
    await ev(`app.vault.createFolder('Клуб').then(() => true)`);
    const titles = await ev(`(() => {
      const items = [];
      const menu = new Proxy({}, { get: (m, name) => name === 'addItem' ? fn => {
        const item = {};
        const face = new Proxy(item, { get: (x, k) => v => { x[k] = v; return face; } });
        fn(face);
        items.push(item);
        return menu;
      } : () => menu });
      app.workspace.trigger('file-menu', menu, app.vault.getAbstractFileByPath('Клуб'), 'file-explorer-context-menu');
      const mine = items.filter(i => i.setTitle === 'Новое дерево');
      if (mine.length) mine[0].onClick();
      return mine.length;
    })()`);
    assert.strictEqual(titles, 1);
    await sleep(1100);
    await ev(PAGE_HELPERS);
    assert.strictEqual(await ev(`ltView().file.path`), 'Клуб/Дерево 1.tree');
  });
  await step('Тренировка открывается из меню с тремя точками', async () => {
    const c = await paneMenu('Тренировка речи', true);
    await tap(c.x, c.y);
    await sleep(900);
    assert.strictEqual(await ev(`app.workspace.activeLeaf.view.getViewType()`), 'logic-tree-trainer');
  });

  // ---------- Новый интерфейс Obsidian 1.16 ----------
  // Сам он есть только на Android, поэтому здесь проверяется, что плагин зовёт нужные методы и считает отступы.
  await newTree();
  await ev(PAGE_HELPERS);
  await type('Форма нужна');
  // Первое нажатие мимо сохраняет текст, второе снимает выбор.
  await tapBackground();
  await tapBackground();
  await ev(`(() => {
    window.ltNav = [];
    window.ltRealNav = app.mobileNavbar;
    app.mobileNavbar = { hide: () => ltNav.push('hide'), show: () => ltNav.push('show') };
    document.body.classList.add('has-native-chrome');
  })()`);
  await step('Obsidian 1.16: панель снизу прячется, пока блок выбран, и возвращается', async () => {
    await tapBlock('Форма нужна');
    assert.strictEqual(await ev(`ltNav[ltNav.length - 1]`), 'hide');
    await ev(`ltNav.length = 0; window.dispatchEvent(new Event('keyboardWillHide'))`);
    assert.deepStrictEqual([...new Set(await ev(`ltNav`))], ['hide'], 'после клавиатуры панель не возвращается поверх кнопок');
    await tapBackground();
    assert.strictEqual(await ev(`ltNav[ltNav.length - 1]`), 'show');
  });
  await ev(`(() => { app.mobileNavbar = ltRealNav; document.body.classList.remove('has-native-chrome'); })()`);
  await step('Obsidian 1.16: высота клавиатуры не прибавляется к отступам второй раз', async () => {
    const pads = () => ev(`(() => { const s = q => getComputedStyle(ltFind(q)); return [s('.lt-qpanel').paddingBottom, s('.lt-strip').paddingBottom]; })()`);
    await ev(`(() => { const s = document.body.style; s.setProperty('--safe-area-inset-bottom', '24px'); s.setProperty('--keyboard-height', '0px'); })()`);
    assert.deepStrictEqual(await pads(), ['34px', '30px']);
    await ev(`(() => { const s = document.body.style; s.setProperty('--safe-area-inset-bottom', '336px'); s.setProperty('--keyboard-height', '336px'); })()`);
    assert.deepStrictEqual(await pads(), ['10px', '6px']);
    await ev(`(() => { const s = document.body.style; s.removeProperty('--safe-area-inset-bottom'); s.setProperty('--keyboard-height', '0px'); })()`);
  });
  await step('У команд есть значки для кнопок на панели Obsidian', async () => {
    assert.deepStrictEqual(await ev(`Object.values(app.commands.commands).filter(c => c.id.startsWith('logic-tree:') && !c.icon).map(c => c.id)`), []);
  });

  // ---------- 4.3.1: копирование и вставка долгим нажатием ----------
  await newTree();
  await ev(PAGE_HELPERS);
  await type('Форма нужна');
  await key('Enter');
  await type('Дети лучше учатся');
  await tapBackground();
  // Отменённое событие contextmenu на Android означает, что меню «Вырезать, Копировать, Вставить» не появится.
  // Касания из отладчика его не порождают, поэтому оно отправляется напрямую.
  const menuAllowed = sel => ev(`${sel}.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))`);
  const editText = async text => {
    // Первое нажатие выбирает блок, нажатие по выбранному открывает текст.
    await tapBlock(text);
    if (!(await state()).edit) await tapBlock(text);
    await sleep(500);
    assert.strictEqual((await state()).edit.value, text);
  };
  await editText('Дети лучше учатся');
  await step('Долгое нажатие в тексте блока не отменяет меню копирования', async () => {
    assert.strictEqual(await menuAllowed('ltView().editor'), true, 'меню отменено');
    const s = await state();
    assert.strictEqual(s.edit.value, 'Дети лучше учатся', 'ввод не закрылся');
    assert.ok(s.focused);
  });
  await closeDialogs();
  await step('Вставка текста с переводом строки в конце не уводит из блока', async () => {
    await ev(`(() => { const ed = ltView().editor; ed.value += ' и\\nспокойнее\\n'; ed.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true })); })()`);
    const s = await state();
    assert.ok(s.edit, 'ввод закрылся');
    assert.strictEqual(s.edit.value, 'Дети лучше учатся и спокойнее');
  });
  await tapBackground();
  await step('Долгое нажатие на сам блок по-прежнему занято переносом', async () => {
    assert.strictEqual(await menuAllowed(`ltBlock('Форма нужна')`), false);
    assert.deepStrictEqual((await state()).nodes, ['Форма нужна', 'Дети лучше учатся и спокойнее']);
  });
  await tapBackground();

  // ---------- 3.0: английский интерфейс ----------
  // Весь текст плагина на экране: видимые надписи, подсказки в полях и подписи для экранного доступа.
  const cyrillicOnScreen = () => ev(`(() => {
    const root = ltRoot();
    const bad = [];
    const add = (s, where) => { if (s && /[А-Яа-яЁё]/.test(s)) bad.push(where + ': ' + s.slice(0, 90)); };
    [root, ...root.querySelectorAll('*')].forEach(e => {
      if (e !== root && !e.offsetParent && getComputedStyle(e).position !== 'fixed') return;
      for (const n of e.childNodes) if (n.nodeType === 3) add(n.data, e.className || e.tagName);
      ['aria-label', 'title', 'placeholder'].forEach(a => add(e.getAttribute(a), a));
    });
    return bad;
  })()`);
  await ev(`(() => {
    const p = app.plugins.plugins['logic-tree'];
    p.data.language = 'en';
    p.applyLanguage();
    app.workspace.getLeavesOfType('logic-tree-trainer').forEach(l => l.detach());
    document.body.classList.replace('theme-dark', 'theme-light');
  })()`);
  await newTree();
  await ev(PAGE_HELPERS);
  await step('English: new tree is named in English and its UI has no Cyrillic', async () => {
    assert.match(await ev(`ltView().file.basename`), /^Tree \d+$/);
    assert.deepStrictEqual(await cyrillicOnScreen(), []);
  });
  await type('Cities should ban private cars downtown');
  await key('Enter');
  const EN_QUICK = await ev(`ltView().stripList`);
  await step('English: seven quick questions, two rows of buttons', async () => {
    assert.deepStrictEqual(EN_QUICK, ['Why is this true?', 'What will it lead to?', 'Why does it matter?', "Why can't it be solved another way?", "Why does it outweigh the other side's arguments?", 'What is an example?', 'What will the opponent say?']);
    assert.deepStrictEqual(await cyrillicOnScreen(), []);
    const bar = await strip();
    assert.deepStrictEqual(bar.words, ['True', 'Leads to', 'Matters', 'Other way', 'Outweighs', 'Example', 'Opponent', 'Own…']);
    assert.ok(bar.rows === 2 && bar.inside && !bar.cut.length, JSON.stringify(bar));
  });
  await type('Most trips downtown are short');
  await beside();
  await type('Buses move more people per lane');
  await key('Enter');
  await type('Clean air protects children');
  await key('Enter');
  await type('Fewer accidents, quieter streets');
  await tapBackground();
  await fitAll('Whole tree');
  await pill("This tree's questions");
  await ownQuestion('Who pays for it?');
  await step('English: own question, panel without Cyrillic', async () => {
    assert.deepStrictEqual((await panel()).list, [...EN_QUICK, 'Who pays for it?']);
    assert.deepStrictEqual(await cyrillicOnScreen(), []);
    await shot('en-1-questions');
  });
  await tapIn('.lt-qclose', undefined, 'Close');
  await fitAll('Whole tree');
  await shot('en-2-tree');
  await step('English: the tree exports to PDF', async () => {
    const tree = await ev(`ltView().file.path`);
    const pdf = tree.replace(/\.tree$/, '.pdf');
    const c = await paneMenu('Export to PDF');
    await tap(c.x, c.y);
    await sleep(3500);
    await checkPdf('en-decision', pdf);
    // Экспорт открывает PDF: возвращаемся к дереву.
    await ev(`app.workspace.getLeaf(true).openFile(app.vault.getAbstractFileByPath(${JSON.stringify(tree)}))`);
    await sleep(900);
    await ev(PAGE_HELPERS);
  });
  await step('English: help is in English', async () => {
    const c = await paneMenu('How to use');
    await tap(c.x, c.y);
    await sleep(300);
    assert.ok(await ev(`ltFind('.lt-help').textContent.includes('seven quick questions')`));
    assert.deepStrictEqual(await cyrillicOnScreen(), []);
    await tapIn('.lt-help-close', undefined, 'Close help');
  });
  await ev(`app.commands.executeCommandById('logic-tree:trainer')`);
  await sleep(900);
  await ev(PAGE_HELPERS);
  await step('English: speaking practice uses English motions and labels', async () => {
    const s = await tr();
    assert.strictEqual(s.stage, 'start');
    assert.match(s.values.motion, /^This House\b/);
    assert.deepStrictEqual(await cyrillicOnScreen(), []);
    await shot('en-4-practice');
  });
  await step('English: settings tab has a language choice', async () => {
    await ev(`(() => { app.setting.open(); app.setting.openTabById('logic-tree'); })()`);
    await sleep(500);
    const text = await ev(`document.querySelector('.modal.mod-settings .vertical-tab-content').innerText`);
    assert.match(text, /Language/);
    assert.match(text, /Same as Obsidian|English/);
    await ev(`app.setting.close()`);
  });

  await step('На странице нет ошибок плагина', async () => {
    const own = pageErrors.filter(e => /logic-tree|LogicTree/.test(e));
    assert.deepStrictEqual(own, []);
  });

  console.log(`\nВСЕ ПРОВЕРКИ ПРОЙДЕНЫ\nСнимки: ${SHOTS}`);
})().catch(async e => {
  console.error(`\nНЕ ПРОШЛО: ${e.stack || e}`);
  try { await shot('zz-failure'); } catch (x) { /* окно уже закрыто */ }
  console.error(`Снимки: ${SHOTS}`);
  process.exitCode = 1;
}).finally(() => {
  stop();
  setTimeout(() => process.exit(), 300);
});
