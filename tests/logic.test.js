// Запуск: node --test tests/logic.test.js
const test = require('node:test');
const assert = require('node:assert');
const Module = require('module');
const path = require('path');

const original = Module._load;
Module._load = function (request, ...rest) {
  if (request === 'obsidian') {
    return { Plugin: class {}, PluginSettingTab: class {}, Setting: class {}, TextFileView: class {}, ItemView: class {}, TFolder: class {}, Notice: class {}, Menu: class {}, Modal: class {}, Platform: {}, normalizePath: p => p, setIcon() {} };
  }
  return original.call(this, request, ...rest);
};
const P = require(path.join(__dirname, '..', 'main.js'));
// Старые проверки написаны для русского интерфейса; английский проверяется отдельно в конце файла.
P.setLanguage('ru');

const NODE_W = P.NODE_W;
const makeDoc = (nodes, edges) => ({
  version: 2,
  nextId: nodes.length + 1,
  nodes: nodes.map(n => (typeof n === 'string' ? { id: n, text: n, q: '' } : n)),
  edges: edges.map(e => e.slice()),
});
const ids = doc => doc.nodes.map(n => n.id);
const node = (doc, id) => doc.nodes.find(n => n.id === id);
const sorted = set => [...set].sort();

// Файлы

test('файл первой версии открывается без потерь', () => {
  const v1 = JSON.stringify({ version: 1, nextId: 3, nodes: [{ id: 'n1', text: 'Тезис', q: '' }, { id: 'n2', text: 'Да', q: 'Что именно?' }], edges: [['n1', 'n2']] });
  const doc = P.parseDoc(v1);
  assert.strictEqual(doc.version, 2);
  assert.deepStrictEqual(doc.nodes, [{ id: 'n1', text: 'Тезис', q: '' }, { id: 'n2', text: 'Да', q: 'Что именно?' }]);
  assert.deepStrictEqual(doc.edges, [['n1', 'n2']]);
  assert.strictEqual(doc.nextId, 3);
});

test('сторона и свёрнутость сохраняются, мусор отбрасывается', () => {
  const doc = P.parseDoc(JSON.stringify({ nodes: [{ id: 'n1', text: 'a', side: 'o', collapsed: true }, { id: 'n2', text: 'b', side: 'zzz', collapsed: 'yes' }], edges: [] }));
  assert.strictEqual(node(doc, 'n1').side, 'o');
  assert.strictEqual(node(doc, 'n1').collapsed, true);
  assert.strictEqual('side' in node(doc, 'n2'), false);
  assert.strictEqual('collapsed' in node(doc, 'n2'), false);
});

test('петли и неизвестные блоки отбрасываются, номера не повторяются', () => {
  const doc = P.parseDoc(JSON.stringify({ nodes: [{ id: 'n1' }, { id: 'n2' }], edges: [['n1', 'n2'], ['n2', 'n1'], ['n1', 'zz']], nextId: 1 }));
  assert.deepStrictEqual(doc.edges, [['n1', 'n2']]);
  assert.strictEqual(doc.nextId, 3);
});

test('пустой файл даёт пустое дерево, битый вызывает ошибку', () => {
  assert.deepStrictEqual(P.parseDoc('').nodes, []);
  assert.throws(() => P.parseDoc('{oops'));
  assert.throws(() => P.parseDoc('{"a":1}'));
});

// Сворачивание

test('свёрнутый блок прячет свою ветку', () => {
  const doc = makeDoc([{ id: 'a', text: 'a', q: '', collapsed: true }, 'b', 'c'], [['a', 'b'], ['b', 'c']]);
  assert.deepStrictEqual(sorted(P.visibleIds(doc)), ['a']);
});

test('блок с открытым вторым родителем остаётся виден', () => {
  const doc = makeDoc(['r', { id: 'a', text: 'a', q: '', collapsed: true }, 'b', 'm'], [['r', 'a'], ['r', 'b'], ['a', 'm'], ['b', 'm']]);
  assert.deepStrictEqual(sorted(P.visibleIds(doc)), ['a', 'b', 'm', 'r']);
});

test('счётчик показывает только реально скрытые блоки', () => {
  const doc = makeDoc([{ id: 'a', text: 'a', q: '', collapsed: true }, 'b', 'c', 'd'], [['a', 'b'], ['b', 'c'], ['a', 'd']]);
  assert.strictEqual(P.hiddenCount(doc, 'a', P.visibleIds(doc)), 3);
});

// Фокус

test('фокус включает путь к блоку и всё под ним, но не соседние ветки', () => {
  const doc = makeDoc(['r', 'a', 'b', 'a1', 'b1'], [['r', 'a'], ['r', 'b'], ['a', 'a1'], ['b', 'b1']]);
  assert.deepStrictEqual(sorted(P.focusIds(doc, ['a'])), ['a', 'a1', 'r']);
});

// Добавление

test('новый блок получает стрелки от родителей', () => {
  const doc = makeDoc(['a', 'b'], []);
  doc.nextId = 7;
  const id = P.addBlock(doc, { parents: ['a', 'b'], text: 'итог', q: 'К чему?' });
  assert.strictEqual(id, 'n7');
  assert.strictEqual(doc.nextId, 8);
  assert.deepStrictEqual(doc.edges, [['a', 'n7'], ['b', 'n7']]);
  assert.deepStrictEqual(node(doc, id), { id: 'n7', text: 'итог', q: 'К чему?' });
});

test('блок «рядом» встаёт сразу за соседом', () => {
  const doc = makeDoc(['r', 'a', 'b'], [['r', 'a'], ['r', 'b']]);
  doc.nextId = 4;
  const id = P.addBlock(doc, { parents: ['r'], text: 'x', q: '', after: 'a' });
  assert.deepStrictEqual(doc.edges, [['r', 'a'], ['r', id], ['r', 'b']]);
});

test('новый тезис рядом с тезисом встаёт сразу за ним', () => {
  const doc = makeDoc(['a', 'b'], []);
  doc.nextId = 3;
  const id = P.addBlock(doc, { parents: [], text: 'x', q: 'лишний', after: 'a' });
  assert.deepStrictEqual(ids(doc), ['a', id, 'b']);
  assert.strictEqual(node(doc, id).q, '', 'у верхнего блока нет вопроса');
});

test('блок слева встаёт прямо перед соседом у каждого родителя', () => {
  const doc = makeDoc(['r', 'p', 'a', 'b'], [['r', 'a'], ['r', 'b'], ['p', 'b']]);
  const id = P.addBlock(doc, { parents: ['r', 'p'], text: 'x', q: 'q', before: 'b' });
  assert.deepStrictEqual(doc.edges, [['r', 'a'], ['r', id], ['r', 'b'], ['p', id], ['p', 'b']]);
});

test('новый тезис слева от тезиса встаёт прямо перед ним', () => {
  const doc = makeDoc(['a', 'b'], []);
  const id = P.addBlock(doc, { parents: [], text: 'x', q: '', before: 'b' });
  assert.deepStrictEqual(ids(doc), ['a', id, 'b']);
});

test('вставка сверху: новый блок на стрелке, соседи и ветка ниже на месте', () => {
  const doc = makeDoc(['r', 'a', 'b', 'c', 'd'], [['r', 'a'], ['r', 'b'], ['r', 'c'], ['b', 'd']]);
  const id = P.addBlock(doc, { parents: ['r'], text: 'x', q: 'Почему это правда?', over: 'b', overQ: 'Почему это правда?' });
  assert.deepStrictEqual(doc.edges, [['r', 'a'], ['r', id], ['r', 'c'], ['b', 'd'], [id, 'b']]);
  assert.strictEqual(node(doc, id).q, 'Почему это правда?');
  assert.strictEqual(node(doc, 'b').q, 'Почему это правда?');
});

test('вставка над сведённым блоком забирает все стрелки к нему', () => {
  const doc = makeDoc(['a', 'b', 'c'], [['a', 'c'], ['b', 'c']]);
  const id = P.addBlock(doc, { parents: ['a', 'b'], text: 'x', q: 'q', over: 'c', overQ: 'q' });
  assert.deepStrictEqual(doc.edges, [['a', id], ['b', id], [id, 'c']]);
});

test('вставка над тезисом: новый блок становится верхним и стоит на том же месте', () => {
  const doc = makeDoc(['a', 'b', 'c'], []);
  const [q, overQ] = P.splitQuestion(node(doc, 'b'), false);
  const id = P.addBlock(doc, { parents: [], text: 'x', q, over: 'b', overQ });
  assert.deepStrictEqual(ids(doc), ['a', id, 'b', 'c']);
  assert.deepStrictEqual(doc.edges, [[id, 'b']]);
  assert.strictEqual(node(doc, id).q, '');
  assert.strictEqual(node(doc, 'b').q, '', 'новая стрелка без вопроса');
});

test('вопросы при вставке: прежний остаётся на верхней стрелке, новая стрелка пустая', () => {
  assert.deepStrictEqual(P.splitQuestion({ q: 'К чему это приведёт?' }, true), ['К чему это приведёт?', '']);
  assert.deepStrictEqual(P.splitQuestion({ q: '' }, true), ['', '']);
  assert.deepStrictEqual(P.splitQuestion({ q: 'Чем ответить?' }, true), ['Чем ответить?', '']);
  assert.deepStrictEqual(P.splitQuestion({ q: 'Что ответит соперник?', side: 'o' }, true), ['Что ответит соперник?', '']);
  // У жёлтого блока только этот вопрос говорит, что слова чужие, поэтому он остаётся на обеих стрелках.
  assert.deepStrictEqual(P.splitQuestion({ q: 'Что ответит соперник?' }, true), ['Что ответит соперник?', 'Что ответит соперник?']);
});

test('вставка не переносит слова между сторонами в плане речи', () => {
  const build = q => makeDoc([{ id: 'r', text: 'Тезис', q: '' }, { id: 'a', text: 'Довод', q: 'Почему это правда?' }, { id: 'o', text: 'Возражение', q: 'Что ответит соперник?', ...q }, { id: 'm', text: 'Ответ', q: 'Чем ответить?' }], [['r', 'a'], ['a', 'o'], ['o', 'm']]);
  for (const side of [{}, { side: 'o' }]) {
    for (const over of ['a', 'o', 'm']) {
      const doc = build(side);
      const n = node(doc, over);
      const parents = doc.edges.filter(e => e[1] === over).map(e => e[0]);
      const [q, overQ] = P.splitQuestion(n, true);
      P.addBlock(doc, { parents, text: 'Вставка', q, side: n.side, over, overQ });
      const plan = P.speechPlan(doc, 'Т');
      const [own, rebuttal] = plan.split('## Отбивка');
      assert.ok(own.includes('Довод') && rebuttal.includes('Возражение') && rebuttal.includes('Ответ'), plan);
      assert.strictEqual((over === 'a' ? own : rebuttal).split('Вставка').length, 2, plan);
    }
  }
});

test('сторона блока записывается только для оппонента', () => {
  const doc = makeDoc(['a'], []);
  const own = P.addBlock(doc, { parents: ['a'], text: 'x', q: '', side: '' });
  const opp = P.addBlock(doc, { parents: ['a'], text: 'y', q: '', side: 'o' });
  assert.strictEqual('side' in node(doc, own), false);
  assert.strictEqual(node(doc, opp).side, 'o');
});

// Удаление

test('удаление блока соединяет родителя с детьми', () => {
  const doc = makeDoc(['a', 'b', 'c'], [['a', 'b'], ['b', 'c']]);
  assert.strictEqual(P.removeBlock(doc, 'b'), 'a');
  assert.deepStrictEqual(ids(doc), ['a', 'c']);
  assert.deepStrictEqual(doc.edges, [['a', 'c']]);
});

test('удаление верхнего блока переводит выбор на ребёнка', () => {
  const doc = makeDoc(['a', 'b'], [['a', 'b']]);
  assert.strictEqual(P.removeBlock(doc, 'a'), 'b');
});

test('удаление ветки убирает блок и всё под ним', () => {
  const doc = makeDoc(['r', 'a', 'a1', 'a2'], [['r', 'a'], ['a', 'a1'], ['a1', 'a2']]);
  assert.deepStrictEqual(P.removeBranch(doc, 'a'), { next: 'r', removed: 3 });
  assert.deepStrictEqual(ids(doc), ['r']);
  assert.deepStrictEqual(doc.edges, []);
});

test('удаление ветки не трогает блок, к которому ведёт другая ветка', () => {
  const doc = makeDoc(['r', 'a', 'b', 'm'], [['r', 'a'], ['r', 'b'], ['a', 'm'], ['b', 'm']]);
  assert.deepStrictEqual(P.removeBranch(doc, 'a'), { next: 'r', removed: 1 });
  assert.deepStrictEqual(ids(doc), ['r', 'b', 'm']);
  assert.deepStrictEqual(doc.edges, [['r', 'b'], ['b', 'm']]);
});

// Перенос

test('перенос под другой блок забирает всю ветку', () => {
  const doc = makeDoc(['r', 'a', 'b', 'a1'], [['r', 'a'], ['r', 'b'], ['a', 'a1']]);
  assert.strictEqual(P.moveBlock(doc, 'a', 'b', 'child'), true);
  assert.deepStrictEqual(doc.edges, [['r', 'b'], ['a', 'a1'], ['b', 'a']]);
});

test('перенос рядом ставит блок перед соседом и берёт его вопрос', () => {
  const doc = makeDoc(['r', { id: 'a', text: 'a', q: 'Q1' }, { id: 'b', text: 'b', q: 'Q2' }, { id: 'c', text: 'c', q: 'Q3' }], [['r', 'a'], ['r', 'b'], ['r', 'c']]);
  assert.strictEqual(P.moveBlock(doc, 'c', 'a', 'before'), true);
  assert.deepStrictEqual(doc.edges, [['r', 'c'], ['r', 'a'], ['r', 'b']]);
  assert.strictEqual(node(doc, 'c').q, 'Q1');
});

test('перенос рядом ставит блок после соседа', () => {
  const doc = makeDoc(['r', 'a', 'b', 'c'], [['r', 'a'], ['r', 'b'], ['r', 'c']]);
  assert.strictEqual(P.moveBlock(doc, 'a', 'b', 'after'), true);
  assert.deepStrictEqual(doc.edges, [['r', 'b'], ['r', 'a'], ['r', 'c']]);
});

test('перенос рядом с верхним блоком меняет порядок тезисов', () => {
  const doc = makeDoc(['a', 'b', 'c'], []);
  assert.strictEqual(P.moveBlock(doc, 'c', 'a', 'before'), true);
  assert.deepStrictEqual(ids(doc), ['c', 'a', 'b']);
});

test('нельзя перенести блок в собственную ветку', () => {
  const doc = makeDoc(['a', 'b', 'c'], [['a', 'b'], ['b', 'c']]);
  const before = JSON.stringify(doc);
  assert.strictEqual(P.moveBlock(doc, 'a', 'c', 'child'), false);
  assert.strictEqual(P.moveBlock(doc, 'a', 'c', 'after'), false);
  assert.strictEqual(P.moveBlock(doc, 'a', 'b', 'before'), false);
  assert.strictEqual(P.moveBlock(doc, 'a', 'a', 'child'), false);
  assert.strictEqual(JSON.stringify(doc), before, 'отказ ничего не меняет');
});

test('canMove отвечает так же, как moveBlock', () => {
  const doc = makeDoc(['a', 'b', 'c'], [['a', 'b']]);
  assert.strictEqual(P.canMove(doc, 'a', 'b', 'child'), false);
  assert.strictEqual(P.canMove(doc, 'c', 'b', 'child'), true);
});

// Стороны

test('смена стороны применяется ко всей ветке', () => {
  const doc = makeDoc(['r', 'a', 'a1', 'b'], [['r', 'a'], ['a', 'a1'], ['r', 'b']]);
  P.setSide(doc, 'a', 'o');
  assert.strictEqual(node(doc, 'a').side, 'o');
  assert.strictEqual(node(doc, 'a1').side, 'o');
  assert.strictEqual('side' in node(doc, 'b'), false);
  assert.strictEqual('side' in node(doc, 'r'), false);
  P.setSide(doc, 'a', '');
  assert.strictEqual('side' in node(doc, 'a'), false);
  assert.strictEqual('side' in node(doc, 'a1'), false);
});

// Раскладка

const q = (id, text = '') => ({ id, text: id, q: text });

function checkLayout(name, nodes, edges) {
  const heights = Object.fromEntries(nodes.map(n => [n.id, n.h || 44]));
  const g = P.layout(nodes, edges, heights);
  const rects = nodes.map(n => ({ id: n.id, x: g.pos[n.id].x, y: g.pos[n.id].y, w: NODE_W, h: heights[n.id] }));
  for (const a of rects) {
    assert.ok(Number.isFinite(a.x) && Number.isFinite(a.y), `${name}: координаты`);
    assert.ok(a.x >= 0 && a.x + a.w <= g.width + 0.5, `${name}: ${a.id} вне ширины`);
    assert.ok(a.y >= 0 && a.y + a.h <= g.height + 0.5, `${name}: ${a.id} вне высоты`);
  }
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      assert.ok(!(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h), `${name}: ${a.id} и ${b.id} наезжают`);
    }
  }
  edges.forEach(([a, b]) => assert.ok(g.pos[a].y < g.pos[b].y, `${name}: стрелка ${a}->${b} не вниз`));
  for (const p of g.paths) {
    assert.ok(g.pos[p.from] && g.pos[p.to], `${name}: у линии должны быть блоки`);
    for (let i = 1; i < p.pts.length; i++) {
      const [x1, y1] = p.pts[i - 1];
      const [x2, y2] = p.pts[i];
      assert.ok(x1 === x2 || y1 === y2, `${name}: косая линия`);
      const lx = Math.min(x1, x2);
      const hx = Math.max(x1, x2);
      const ly = Math.min(y1, y2);
      const hy = Math.max(y1, y2);
      for (const r of rects) {
        assert.ok(!(lx < r.x + r.w - 0.5 && hx > r.x + 0.5 && ly < r.y + r.h - 0.5 && hy > r.y + 0.5), `${name}: линия сквозь ${r.id}`);
      }
    }
  }
  assert.strictEqual(g.arrows.length, new Set(edges.map(e => e[1])).size, `${name}: наконечники`);
  return g;
}

test('схема с первого скрина: цепочка прямая, вопрос один на всю развилку', () => {
  const nodes = [q('a'), q('b', 'Что происходит?'), q('d', 'Почему?'), q('e', 'Что это значит?'), q('f', 'Что это значит?'), q('g', 'Что это значит?'), q('h', 'К чему?')];
  const edges = [['a', 'b'], ['b', 'd'], ['d', 'e'], ['d', 'f'], ['d', 'g'], ['e', 'h'], ['f', 'h'], ['g', 'h']];
  const g = checkLayout('скрин 1', nodes, edges);
  const fan = g.labels.filter(l => l.text === 'Что это значит?');
  assert.strictEqual(fan.length, 1);
  assert.deepStrictEqual(fan[0].ids.slice().sort(), ['e', 'f', 'g']);
  assert.deepStrictEqual(g.labels.find(l => l.text === 'К чему?').ids, ['h']);
  assert.strictEqual(g.pos.a.x, g.pos.d.x);
  assert.strictEqual(g.pos.f.x, g.pos.d.x);
  assert.strictEqual(g.pos.h.x, g.pos.d.x);
});

test('длинная стрелка размечена настоящими концами', () => {
  const nodes = [q('a'), q('b'), q('c'), q('d')];
  const edges = [['a', 'b'], ['b', 'c'], ['a', 'c'], ['c', 'd']];
  const g = checkLayout('длинная', nodes, edges);
  const long = g.paths.filter(p => p.from === 'a' && p.to === 'c');
  assert.ok(long.length >= 2, 'длинная стрелка состоит из нескольких участков');
});

test('случайные схемы без наездов и косых линий', () => {
  let seed = 54321;
  const rnd = m => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % m; };
  for (let t = 0; t < 300; t++) {
    const size = 1 + rnd(28);
    const nodes = Array.from({ length: size }, (_, i) => ({ id: `n${i}`, text: 'x', q: rnd(3) ? `q${rnd(3)}` : '', h: 44 + rnd(4) * 16 }));
    const edges = [];
    for (let i = 1; i < size; i++) {
      if (rnd(12) === 0) continue;
      const parents = new Set();
      for (let k = 0, n = 1 + rnd(3) * rnd(2); k < n; k++) parents.add(rnd(i));
      parents.forEach(p => edges.push([`n${p}`, `n${i}`]));
    }
    checkLayout(`случайная ${t}`, nodes, edges);
  }
});

test('стрелка без вопроса нажимается, стрелка с вопросом нажимается по подписи', () => {
  const doc = makeDoc(['t', 'a', { id: 'b', text: 'b', q: 'Почему это правда?' }, 'c'], [['t', 'a'], ['t', 'b'], ['a', 'c']]);
  const g = P.layout(doc.nodes, doc.edges, { t: 44, a: 60, b: 44, c: 44 });
  assert.deepStrictEqual(g.bare.map(b => b.id).sort(), ['a', 'c']);
  assert.deepStrictEqual(g.labels.flatMap(l => l.ids), ['b']);
  g.bare.forEach(b => {
    const p = g.pos[b.id];
    assert.ok(Math.abs(b.x - (p.x + p.w / 2)) < 2, 'полоса над своим блоком');
    assert.strictEqual(b.y + b.h, p.y, 'полоса доходит до блока и не заходит на него');
    assert.ok(b.h >= 52, `по ней можно попасть пальцем: ${b.h}`);
    doc.nodes.forEach(n => {
      const o = g.pos[n.id];
      assert.ok(b.y + b.h <= o.y || b.y >= o.y + o.h || b.x + 24 <= o.x || b.x - 24 >= o.x + o.w, 'полоса не закрывает блоки');
    });
  });
});

test('пустая схема', () => {
  const g = P.layout([], [], {});
  assert.strictEqual(g.width, 0);
  assert.deepStrictEqual(g.paths, []);
});

test('у подписей отдельных веток есть пометка, чтобы сделать их уже', () => {
  const g = P.layout([q('r'), q('a', 'Один?'), q('b', 'Другой?')], [['r', 'a'], ['r', 'b']], {});
  assert.deepStrictEqual(g.labels.map(l => l.place), ['child', 'child']);
});
// Вопросы дерева

const QUICK = [
  'Почему это правда?',
  'К чему это приведёт?',
  'Почему это важно?',
  'Почему нельзя решить это другим способом?',
  'Почему это важнее, чем аргументы соперников?',
  'Какой пример?',
  'Что ответит соперник?',
];

test('быстрых вопросов семь, в заданном порядке, у каждого есть короткое слово', () => {
  assert.deepStrictEqual(P.QUESTIONS, QUICK);
  assert.deepStrictEqual(P.QUESTION_WORDS, ['Правда', 'Приведёт', 'Важно', 'Иначе', 'Важнее', 'Пример', 'Соперник']);
  assert.deepStrictEqual(P.questionList(P.parseDoc('')), QUICK);
});

test('свой вопрос идёт после быстрых', () => {
  const doc = P.parseDoc('');
  assert.strictEqual(P.addQuestion(doc, '  Кто за это заплатит? '), 'Кто за это заплатит?');
  assert.deepStrictEqual(P.questionList(doc), [...QUICK, 'Кто за это заплатит?']);
});

test('свои вопросы одного дерева не попадают в другое', () => {
  const first = P.parseDoc('');
  P.addQuestion(first, 'Кто за это заплатит?');
  assert.deepStrictEqual(P.parseDoc('').questions, []);
  assert.deepStrictEqual(P.parseDoc(JSON.stringify(first)).questions, ['Кто за это заплатит?']);
});

test('повтор, быстрый вопрос и пустая строка своими не становятся', () => {
  const doc = P.parseDoc('');
  P.addQuestion(doc, 'Кто платит?');
  assert.strictEqual(P.addQuestion(doc, 'кто платит?'), 'Кто платит?');
  assert.strictEqual(P.addQuestion(doc, 'почему это важно?'), 'Почему это важно?');
  assert.strictEqual(P.addQuestion(doc, 'Why does it matter?'), 'Почему это важно?');
  assert.strictEqual(P.addQuestion(doc, '  '), '');
  assert.deepStrictEqual(doc.questions, ['Кто платит?']);
});

test('старый файл: свои вопросы берутся со стрелок, вопросы прежних версий нет', () => {
  const nodes = [['a', ''], ['b', 'Что происходит?'], ['c', 'Кто платит?'], ['d', 'What does it mean?'], ['e', 'Почему это правда?'], ['f', 'Кто платит?']]
    .map(([id, q]) => ({ id, text: id, q }));
  nodes.push({ id: 'h', text: 'Раздел', q: 'Особый раздел?', h: true });
  const doc = P.parseDoc(JSON.stringify({ version: 2, nodes, edges: [] }));
  assert.deepStrictEqual(doc.questions, ['Кто платит?']);
  assert.strictEqual(node(doc, 'b').q, 'Что происходит?', 'подпись на стрелке не меняется');
});

test('дерево прежней версии: вопросы на стрелках и порядок блоков после записи те же', () => {
  const qs = ['', 'Почему это правда?', 'Почему это важно?', 'К чему это приведёт?', 'Например?', 'What does it mean?', 'Какой пример?', 'Кто платит?'];
  const nodes = qs.map((q, i) => ({ id: `n${i}`, text: `t${i}`, q }));
  const raw = { version: 2, nextId: 9, nodes, edges: nodes.slice(1).map((n, i) => [`n${i}`, n.id]), questions: ['Какой пример?', 'Кто платит?'] };
  const saved = JSON.parse(P.fileText(P.parseFile(JSON.stringify(raw))));
  assert.deepStrictEqual(saved.nodes, raw.nodes);
  assert.deepStrictEqual(saved.edges, raw.edges);
  // Свой вопрос, который теперь стал быстрым, в списке не повторяется, а на стрелке остаётся.
  assert.deepStrictEqual(saved.questions, ['Кто платит?']);
});

test('новые быстрые вопросы есть на английском', () => {
  assert.deepStrictEqual(inLang('en', () => P.QUESTIONS.slice(5)), ['What is an example?', 'What will the opponent say?']);
  assert.deepStrictEqual(inLang('en', () => P.QUESTION_WORDS), ['True', 'Leads to', 'Matters', 'Other way', 'Outweighs', 'Example', 'Opponent']);
});

test('убранный свой вопрос не возвращается со стрелки', () => {
  const doc = P.parseDoc(JSON.stringify({ version: 2, nodes: [{ id: 'a', text: 'a', q: '' }, { id: 'b', text: 'b', q: 'Кто платит?' }], edges: [['a', 'b']], questions: [] }));
  assert.deepStrictEqual(doc.questions, []);
});

test('мусор в списке вопросов отбрасывается', () => {
  const doc = P.parseDoc(JSON.stringify({ version: 2, nodes: [], edges: [], questions: [1, null, ' Кто? ', 'Кто?', '', 'Почему это важно?'] }));
  assert.deepStrictEqual(doc.questions, ['Кто?']);
});

test('данные «Разбора» прежних версий и заголовки разделов остаются в файле', () => {
  const raw = { version: 2, nodes: [{ id: 'a', text: 'ЭП', q: '' }, { id: 'b', text: 'Бремя', q: 'Что доказать?', h: true }], edges: [['a', 'b']], analysis: { type: 'policy', root: 'a', sections: { burden: 'b' } } };
  const doc = P.parseDoc(JSON.stringify(raw));
  assert.deepStrictEqual(doc.analysis, raw.analysis);
  assert.strictEqual(node(doc, 'b').h, true);
});

// Блоки «id: вопрос» в порядке дерева: [id, вопрос, родители, сторона].
const planDoc = rows => makeDoc(rows.map(([id, q, , side]) => ({ id, text: `текст ${id}`, q, ...(side ? { side } : {}) })), rows.flatMap(([id, , parents]) => (parents || []).map(p => [p, id])));
const planBody = doc => P.speechPlan(doc, 'x').split('\n').slice(6).join('\n').trim();
const [WHY, LEAD, MATTER, ALT, WEIGH, EXAMPLE, THEIRS] = QUICK;

test('план речи: цепочка встаёт в порядок речи, сравнение после аргумента', () => {
  const doc = planDoc([['t', ''], ['a', WHY, ['t']], ['b', LEAD, ['a']], ['c', MATTER, ['b']], ['d', ALT, ['c']], ['e', WEIGH, ['d']], ['f', EXAMPLE, ['e']]]);
  assert.strictEqual(planBody(doc), [
    '## текст t', '',
    `- **${WHY}** текст a`, `- **${EXAMPLE}** текст f`, `- **${LEAD}** текст b`, `- **${MATTER}** текст c`, '',
    `### ${ALT}`, '', '- текст d', '',
    `### ${WEIGH}`, '', '- текст e',
  ].join('\n'));
});

test('план речи: несколько аргументов по номерам, сравнения подписаны и стоят в конце', () => {
  const doc = planDoc([
    ['t', ''],
    ['a', WHY, ['t']], ['a2', LEAD, ['a']], ['a3', ALT, ['a2']],
    ['b', WHY, ['t']], ['b1', WHY, ['b']], ['b2', 'Кто платит?', ['b1']], ['b3', WEIGH, ['b']],
    ['m', MATTER, ['t']], ['w', WEIGH, ['t']],
  ]);
  assert.strictEqual(planBody(doc), [
    '## текст t', '',
    '### Аргумент 1', '', `- **${WHY}** текст a`, `- **${LEAD}** текст a2`, '',
    '### Аргумент 2', '', `- **${WHY}**`, '\t- текст b', '\t- текст b1', '\t\t- **Кто платит?** текст b2', `- **${MATTER}** текст m`, '',
    `### ${ALT}`, '', '- **Аргумент 1:** текст a3', '',
    `### ${WEIGH}`, '', '- **Аргумент 2:** текст b3', '- текст w',
  ].join('\n'));
});

test('план речи: соперник и ответы ему собраны в «Отбивке»', () => {
  const doc = planDoc([
    ['t', ''],
    ['a', WHY, ['t']],
    ['o', 'Что скажут родители?', ['a'], 'o'], ['r', 'Чем ответить?', ['o']], ['r2', WHY, ['r']],
    ['q', THEIRS, ['a']], ['q2', '', ['q']],
    ['b', LEAD, ['a']], ['s', '', ['b', 'o']],
    ['x', '', null, 'o'],
  ]);
  assert.strictEqual(planBody(doc), [
    '## текст t', '',
    `- **${WHY}** текст a`, `- **${LEAD}** текст b`, '\t- текст s', '',
    '## Отбивка', '',
    '- **Соперник. Что скажут родители?** текст o', '\t- **Ответ:** текст r', `\t\t- **${WHY}** текст r2`,
    '- **Соперник:** текст q', '\t- **Ответ:** текст q2',
    '- **Соперник:** текст x',
  ].join('\n'));
});

test('план речи: вопросы прежних версий и английские вопросы попадают на свои места', () => {
  const doc = planDoc([['t', ''], ['a', 'К чему это приводит?', ['t']], ['b', 'For example?', ['a']], ['c', 'Why is this true?', ['b']]]);
  assert.strictEqual(planBody(doc), ['## текст t', '', '- **Why is this true?** текст c', '- **For example?** текст b', '- **К чему это приводит?** текст a'].join('\n'));
});

test('план речи: каждый блок попадает в план ровно один раз', () => {
  let seed = 7;
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  const qs = ['', 'Чем ответить?', 'Кто платит?', ...QUICK];
  for (let run = 0; run < 400; run++) {
    const rows = [];
    for (let i = 0; i < 2 + rnd(14); i++) {
      const parents = i && rnd(8) ? [...new Set([rnd(i), ...(rnd(4) ? [] : [rnd(i)])])].map(x => `b${x}b`) : [];
      rows.push([`b${i}b`, parents.length ? qs[rnd(qs.length)] : '', parents, rnd(4) ? '' : 'o']);
    }
    const text = planBody(planDoc(rows));
    rows.forEach(([id]) => assert.strictEqual(text.split(`текст ${id}`).length, 2, `${id}\n${JSON.stringify(rows)}\n${text}`));
  }
});

test('время речи: 130 слов в минуту, больше семи минут помечено', () => {
  const words = n => Array(n).fill('слово').join(' ');
  assert.strictEqual(P.speechTime(words(867)), '**≈ 6:40 из 7:00** (слов: 867, темп 130 в минуту)');
  assert.ok(P.speechTime(words(910)).startsWith('**≈ 7:00 из 7:00**'));
  assert.strictEqual(P.speechTime(words(975)), '⚠️ **≈ 7:30 из 7:00, не укладывается: лишние 0:30** (слов: 975, темп 130 в минуту)');
  assert.ok(P.speechTime('- **Почему-то** 100 слов, да?').includes('слов: 4'));
});

test('план речи: время стоит сразу под пометкой о сборке', () => {
  const text = P.speechPlan(planDoc([['t', ''], ['a', WHY, ['t']]]), 'Дерево 1');
  assert.ok(text.startsWith('---\ncssclasses: lt-speech\n---\n> Собрано из дерева «Дерево 1».'));
  assert.match(text, /\n\n\*\*≈ 0:03 из 7:00\*\* \(слов: 7, темп 130 в минуту\)\n\n## текст t\n/);
});

test('план всех вкладок: по порядку, у каждой заголовок и своё время', () => {
  const boards = [{ name: 'ОП', doc: planDoc([['t', '']]) }, { name: 'ОО', doc: P.parseDoc('') }, { name: 'ЗП', doc: planDoc([['z', ''], ['y', WHY, ['z']]]) }];
  const text = P.allSpeechPlans(boards, 'Тема');
  assert.deepStrictEqual(text.match(/^#{1,2} .*/gm), ['# ОП', '## текст t', '# ОО', '# ЗП', '## текст z']);
  assert.strictEqual(text.match(/из 7:00/g).length, 2);
  assert.ok(text.includes('# ОО\n\n_Здесь пока пусто_\n'));
  assert.strictEqual(text.split('cssclasses').length, 2);
  assert.ok(P.allSpeechPlans([{ name: '', doc: planDoc([['t', '']]) }], 'Тема').includes('\n# Тема\n'));
  assert.strictEqual(P.allPlansPathFor('a/Тема.tree'), 'a/Тема — план речи всех вкладок.md');
});

test('английский план речи без кириллицы', () => {
  const rows = [['t', ''], ['a', 'Why is this true?', ['t']], ['b', 'Why is this true?', ['t']], ['c', "Why can't it be solved another way?", ['b']], ['o', '', ['a'], 'o'], ['r', '', ['o']]];
  const doc = planDoc(rows);
  doc.nodes.forEach(n => { n.text = `text ${n.id}`; });
  const text = inLang('en', () => P.allSpeechPlans([{ name: 'For', doc }, { name: 'Against', doc: P.parseDoc('') }], 'Topic'));
  assert.deepStrictEqual(cyrillicIn(text), []);
  assert.match(text, /### Argument 2\n/);
  assert.match(text, /## Rebuttal\n\n- \*\*Opponent:\*\* text o\n\t- \*\*Answer:\*\* text r/);
});

// Текст в блоке

const fake = (word, size) => word.length * size * 0.7;

test('короткое слово пишется крупно', () => {
  assert.strictEqual(P.pickSize('Безопасность', 139, fake), 16);
});

test('длинное слово не рвётся: шрифт становится меньше', () => {
  assert.strictEqual(P.pickSize('Правительство', 139, fake), 13);
  assert.strictEqual(P.pickSize('Функционирование институтов', 139, fake), 11);
});

test('длинный текст из коротких слов остаётся обычным', () => {
  assert.strictEqual(P.pickSize('Даёт безопасность для правительства', 139, fake), 13);
});

test('слово, которое не влезает никаким шрифтом, пишется самым мелким', () => {
  assert.strictEqual(P.pickSize('а'.repeat(40), 139, fake), 11);
});

test('длинная резолюция получает широкий блок, остальные блоки обычные', () => {
  const long = 'ЭП предпочитает жёсткую демократизацию мягкой в отношении государств, неспособных обеспечить безопасность';
  assert.strictEqual(P.blockWidth(long, true), NODE_W * 2);
  assert.strictEqual(P.blockWidth(long, false), NODE_W);
  assert.strictEqual(P.blockWidth('ЭП запретит рекламу', true), NODE_W);
});

test('раскладка учитывает ширину блока', () => {
  const nodes = [q('a'), q('b'), q('c'), q('z')];
  const g = P.layout(nodes, [['a', 'b'], ['a', 'c']], { a: 40, b: 40, c: 40, z: 40 }, { a: NODE_W * 2 });
  assert.strictEqual(g.pos.a.w, NODE_W * 2);
  assert.strictEqual(g.pos.b.w, NODE_W);
  assert.ok(g.pos.a.x >= 0 && g.pos.b.x >= 0);
  assert.ok(g.pos.z.x >= g.pos.a.x + g.pos.a.w + 10, 'соседний тезис не наезжает на широкий блок');
  assert.ok(g.width >= g.pos.z.x + g.pos.z.w);
  const mid = p => p.x + p.w / 2;
  assert.ok(Math.abs(mid(g.pos.a) - (mid(g.pos.b) + mid(g.pos.c)) / 2) <= 1, 'широкий блок стоит по центру над своими ветками');
});

test('без заданной ширины раскладка прежняя', () => {
  const g = P.layout([q('a'), q('b')], [['a', 'b']], { a: 40, b: 40 });
  assert.strictEqual(g.pos.a.w, NODE_W);
  assert.strictEqual(g.pos.a.x, g.pos.b.x);
});

// Экспорт в PDF

const width10 = s => s.length * 10;

test('текст переносится по словам', () => {
  assert.deepStrictEqual(P.wrapText('аа бб вв', 50, width10), ['аа бб', 'вв']);
  assert.deepStrictEqual(P.wrapText('  аа   бб  ', 100, width10), ['аа бб']);
});

test('слово длиннее строки режется по буквам', () => {
  assert.deepStrictEqual(P.wrapText('абвгдежз ик', 30, width10), ['абв', 'где', 'жз', 'ик']);
});

test('пустой текст даёт одну пустую строку', () => {
  assert.deepStrictEqual(P.wrapText('', 50, width10), ['']);
});

test('масштаб картинки не больше трёх и не выходит за пределы памяти', () => {
  assert.strictEqual(P.exportScale(400, 600, 8e6), 3);
  const s = P.exportScale(2000, 4000, 8e6);
  assert.ok(s < 3 && 2000 * s * 4000 * s <= 8e6 + 1);
  assert.ok(20000 * P.exportScale(20000, 100, 8e6) <= 8000 + 1, 'сторона не длиннее 8000 точек');
});

test('PDF кладётся рядом со схемой под тем же именем', () => {
  assert.strictEqual(P.pdfPathFor('Дебаты/Дерево 1.tree'), 'Дебаты/Дерево 1.pdf');
  assert.strictEqual(P.pdfPathFor('v1.2 схема.tree'), 'v1.2 схема.pdf');
});

test('PDF собран правильно: одна страница с картинкой и точные смещения объектов', () => {
  const jpeg = Uint8Array.from([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const pdf = P.buildPdf({ jpeg, imgW: 300, imgH: 600, pageW: 75, pageH: 150.5, title: 'Дерево 1' });
  assert.ok(pdf instanceof Uint8Array);
  const text = Buffer.from(pdf).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.endsWith('%%EOF\n'));
  assert.ok(text.includes('/MediaBox [0 0 75 150.5]'));
  assert.ok(text.includes('/Width 300 /Height 600'));
  assert.ok(text.includes('/Filter /DCTDecode'));
  assert.ok(text.includes(`/Length ${jpeg.length} >>\nstream\n`));
  assert.ok(text.includes('/Count 1'));
  assert.ok(text.includes('/Title <FEFF0414'), 'название записано в UTF-16');
  const at = text.indexOf(`/Length ${jpeg.length} >>\nstream\n`) + `/Length ${jpeg.length} >>\nstream\n`.length;
  assert.deepStrictEqual([...pdf.slice(at, at + jpeg.length)], [...jpeg], 'байты картинки не изменены');

  const xrefAt = Number(text.match(/startxref\n(\d+)\n%%EOF\n$/)[1]);
  assert.ok(text.startsWith('xref\n0 7\n', xrefAt));
  const rows = text.slice(xrefAt).split('\n').slice(2, 9);
  assert.strictEqual(rows[0], '0000000000 65535 f ');
  rows.slice(1).forEach((row, i) => {
    assert.match(row, /^\d{10} 00000 n $/);
    assert.ok(text.startsWith(`${i + 1} 0 obj\n`, Number(row.slice(0, 10))), `объект ${i + 1}`);
  });
  assert.ok(text.includes('/Size 7 /Root 1 0 R /Info 6 0 R'));
});
const MIN = 60000;

test('план речи пишется рядом с деревом', () => {
  assert.strictEqual(P.planPathFor('Дебаты/Реклама.tree'), 'Дебаты/Реклама — план речи.md');
});

// ---------- 2.5: тренажёр ----------


test('встроенные резолюции: много, без повторов, в формате «ЭП …»', () => {
  assert.ok(P.TRAIN_MOTIONS.length >= 30, `всего ${P.TRAIN_MOTIONS.length}`);
  assert.strictEqual(new Set(P.TRAIN_MOTIONS).size, P.TRAIN_MOTIONS.length);
  P.TRAIN_MOTIONS.forEach(m => assert.match(m, /^ЭП[ ,]/, m));
});

test('свой список резолюций: строки списка, без заголовков, свойств и коротких строк', () => {
  const text = '---\ntags: дебаты\n---\n# Мои резолюции\n- ЭП запретила бы рекламу фастфуда\n1. ЭП сожалеет о соцсетях\n\n* ЭП ввела бы налог на роскошь\nкоротко\n  ЭП поддерживает четырёхдневку  ';
  assert.deepStrictEqual(P.motionBank(text), [
    'ЭП запретила бы рекламу фастфуда',
    'ЭП сожалеет о соцсетях',
    'ЭП ввела бы налог на роскошь',
    'ЭП поддерживает четырёхдневку',
  ]);
});

test('случайная резолюция не повторяет недавние, а если все недавние, берёт любую', () => {
  const list = ['a1 aaaaaaaaaa', 'b2 bbbbbbbbbb', 'c3 cccccccccc'];
  assert.strictEqual(P.pickMotion(list, ['a1 aaaaaaaaaa', 'b2 bbbbbbbbbb'], () => 0.99), 'c3 cccccccccc');
  assert.strictEqual(P.pickMotion(list, list, () => 0), 'a1 aaaaaaaaaa');
  assert.strictEqual(P.pickMotion([], [], () => 0), '');
});

test('часы тренажёра', () => {
  assert.strictEqual(P.clock(0), '0:00');
  assert.strictEqual(P.clock(65), '1:05');
  assert.strictEqual(P.clock(600), '10:00');
});

test('время таймера пишется минутами: 7:30, 7,5 или 7', () => {
  const cases = { '7:30': 450, '7,5': 450, '7.5': 450, ' 6,5 ': 390, 7: 420, '0:45': 45, '6,25': 375, '12': 720 };
  Object.entries(cases).forEach(([text, sec]) => assert.strictEqual(P.parseTimer(text), sec, text));
  ['', '0', '0:00', 'семь', '7:3', '7:75', '-5', '1234', '7:30:10'].forEach(text => assert.strictEqual(P.parseTimer(text), null, text));
});

test('таймер: пуск, пауза, продолжение и сброс', () => {
  const c = new P.Countdown(450);
  assert.ok(c.fresh && !c.running);
  c.toggle(1000);
  assert.ok(c.running && !c.fresh);
  assert.strictEqual(P.timerText(c.leftMs(1000)), '7:30');
  assert.strictEqual(P.timerText(c.leftMs(11500)), '7:20');
  c.toggle(11000);
  assert.strictEqual(P.timerText(c.leftMs(999999)), '7:20', 'на паузе время стоит');
  assert.ok(!c.running && !c.fresh);
  c.toggle(500000);
  assert.strictEqual(P.timerText(c.leftMs(560000)), '6:20');
  c.reset();
  assert.ok(c.fresh);
  assert.strictEqual(P.timerText(c.leftMs()), '7:30');
});

test('таймер: сигнал один раз, после нуля время идёт с плюсом', () => {
  const c = new P.Countdown(60);
  c.toggle(0);
  assert.strictEqual(c.ring(59999), false);
  assert.strictEqual(P.timerText(c.leftMs(59500)), '0:01');
  assert.strictEqual(c.ring(60000), true);
  assert.strictEqual(P.timerText(c.leftMs(60000)), '+0:00');
  assert.strictEqual(c.ring(60250), false);
  assert.strictEqual(P.timerText(c.leftMs(72000)), '+0:12');
  c.toggle(72000);
  c.toggle(80000);
  assert.strictEqual(c.ring(80250), false, 'после паузы за нулём сигнал не повторяется');
  c.set(30);
  c.toggle(0);
  assert.strictEqual(c.ring(30000), true, 'новое время сигналит снова');
});

test('темп подготовки: этапы 0–3, 3–9, 9–15 минут, как на бумажном шаблоне', () => {
  assert.deepStrictEqual(P.trainPace(0, 1 * MIN), { left: 14 * 60, over: false, late: false, due: 0, text: '' });
  const late = P.trainPace(0, 4 * MIN);
  assert.ok(late.late);
  assert.strictEqual(late.due, 1);
  assert.match(late.text, /идеи/);
  assert.ok(P.trainPace(1, 10 * MIN).late);
  assert.match(P.trainPace(1, 10 * MIN).text, /лист речи/i);
  assert.ok(!P.trainPace(2, 10 * MIN).late);
  const over = P.trainPace(2, 15.5 * MIN);
  assert.ok(over.over);
  assert.strictEqual(over.left, 0);
  assert.match(over.text, /вышло/);
  assert.strictEqual(P.trainPace(0, -5), null);
});

test('часть речи по времени: 0:00, 0:30, 1:30, 4:00, 6:30', () => {
  const at = s => P.speakPart(s * 1000);
  assert.deepStrictEqual([at(0), at(29), at(30), at(89), at(90), at(239), at(240), at(389), at(390), at(419)], [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.strictEqual(at(500), 4);
});

test('лист речи: у ОП вместо ответа определения, у закрывающих расширение', () => {
  const og = P.sheetParts('og');
  assert.deepStrictEqual(og.map(p => p.key), ['intro', 'answer', 'a1', 'a2', 'end']);
  assert.deepStrictEqual(og.map(p => P.clock(p.at)), ['0:00', '0:30', '1:30', '4:00', '6:30']);
  assert.strictEqual(og[1].title, 'Определения');
  assert.strictEqual(P.sheetParts('oo')[1].title, 'Ответ соперникам');
  assert.match(P.sheetParts('co')[2].hint, /Расширение/);
  assert.doesNotMatch(P.sheetParts('og')[2].hint, /Расширение/);
});

test('идеи становятся кнопками: по строкам, без маркеров и повторов', () => {
  assert.deepStrictEqual(P.ideaLines('- рабочие места\n\n2) налоги\nрабочие места\n  меньше пробок '), ['рабочие места', 'налоги', 'меньше пробок']);
  assert.deepStrictEqual(P.ideaLines(undefined), []);
});

const trainDoc = () => ({
  motion: 'ЭП запретила бы автомобили в центре города',
  pos: 'co',
  t0: 1000,
  p1: 1000 + 14 * MIN + 12000,
  s0: 2000000,
  s1: 2000000 + 6 * MIN + 48000,
  f: {
    words: 'центр — внутри кольца',
    prove: 'что выгода больше вреда',
    ours: 'воздух\nпробки',
    intro: 'Город для людей, а не для машин.',
    answer: 'ЗП: экономика → торговля растёт\nОП: воздух',
    'a1.thesis': 'Пострадают бедные районы',
    'a1.why': 'дальние районы → нет метро → машина единственный путь',
    'a1.impact': 'люди теряют работу в центре',
    'a1.weigh': 'Масштаб: тысячи семей',
    end: 'Мы защищаем тех, кого не слышно.',
  },
  path: 'Тренировки/Тренировка 2026-11-12 23-40.md',
});

test('заметка тренировки: лист речи сверху, подготовка ниже, пустое отмечено', () => {
  const md = P.trainingNote(trainDoc());
  assert.ok(md.startsWith('---\ncssclasses: lt-speech\n---\n'));
  assert.match(md, /\*\*Резолюция:\*\* ЭП запретила бы автомобили в центре города/);
  assert.match(md, /\*\*Позиция:\*\* ЗО, Закрывающая Оппозиция/);
  assert.match(md, /подготовка 14:12 из 15:00, речь 6:48 из 7:00/);
  const sheet = md.indexOf('## Лист речи');
  const prep = md.indexOf('## Подготовка');
  assert.ok(sheet > 0 && prep > sheet);
  assert.match(md, /### 1:30 Аргумент 1: Пострадают бедные районы/);
  assert.match(md, /- \*\*Почему правда:\*\* дальние районы → нет метро → машина единственный путь/);
  assert.match(md, /### 4:00 Аргумент 2: _не заполнено_/);
  assert.match(md, /\*\*0:30 Ответ соперникам\*\*\n- ЗП: экономика → торговля растёт\n- ОП: воздух/);
  assert.ok(!/Пример:/.test(md.slice(sheet, md.indexOf('### 4:00'))), 'пустой пример не мешает');
  assert.match(md.slice(prep), /\*\*За нашу сторону\*\*\n- воздух\n- пробки/);
  assert.ok(!/Кто теряет/.test(md.slice(prep)), 'пустые поля подготовки не пишутся');
});

test('заметка во время подготовки: время ещё идёт', () => {
  const t = { ...trainDoc(), p1: null, s0: null, s1: null };
  assert.match(P.trainingNote(t), /\*\*Время:\*\* подготовка идёт/);
});

test('что не заполнено в листе речи', () => {
  assert.deepStrictEqual(P.missingFields(trainDoc()), [
    'Аргумент 2: тезис', 'Аргумент 2: почему правда', 'Аргумент 2: к чему ведёт', 'Аргумент 2: почему важнее',
  ]);
  const full = trainDoc();
  ['thesis', 'why', 'impact', 'weigh'].forEach(k => { full.f[`a2.${k}`] = 'x'; });
  assert.deepStrictEqual(P.missingFields(full), []);
  assert.ok(P.missingFields({ ...full, f: {} }).includes('Вступление'));
});

test('тренировка из data.json: проверка полей', () => {
  const ok = P.parseTraining(JSON.parse(JSON.stringify(trainDoc())));
  assert.deepStrictEqual(ok, trainDoc());
  assert.strictEqual(P.parseTraining(null), null);
  assert.strictEqual(P.parseTraining({ motion: '', t0: 1 }), null);
  assert.strictEqual(P.parseTraining({ motion: 'ЭП x', t0: 'вчера' }), null);
  const odd = P.parseTraining({ motion: 'ЭП x', t0: 5, pos: 'zz', f: { intro: 'a', bad: 7, words: ['x'] }, s0: 'x', path: 3 });
  assert.deepStrictEqual(odd, { motion: 'ЭП x', pos: '', t0: 5, p1: null, s0: null, s1: null, f: { intro: 'a' }, path: null });
});

test('имя заметки тренировки по дате, без затирания старой', () => {
  const d = new Date(2026, 10, 2, 9, 5);
  assert.strictEqual(P.trainingPath(d, () => false), 'Тренировки/Тренировка 2026-11-02 09-05.md');
  const taken = new Set(['Тренировки/Тренировка 2026-11-02 09-05.md']);
  assert.strictEqual(P.trainingPath(d, p => taken.has(p)), 'Тренировки/Тренировка 2026-11-02 09-05 (2).md');
});

// ---------- 3.0: английский и русский ----------

const inLang = (lang, fn) => {
  P.setLanguage(lang);
  try {
    return fn();
  } finally {
    P.setLanguage('ru');
  }
};
const CYR = /[А-Яа-яЁё]/;
const cyrillicIn = (value, at = '') => {
  if (typeof value === 'string') return CYR.test(value) ? [`${at}: ${value}`] : [];
  if (Array.isArray(value)) return value.flatMap((v, i) => cyrillicIn(v, `${at}[${i}]`));
  if (value && typeof value === 'object') return Object.keys(value).flatMap(k => cyrillicIn(value[k], `${at}.${k}`));
  return [];
};

test('tr: английский перевод, русский как есть', () => {
  assert.strictEqual(inLang('en', () => P.tr('Да')), 'Yes');
  assert.strictEqual(P.tr('Да'), 'Да');
});

test('tr подставляет значения на обоих языках', () => {
  assert.strictEqual(inLang('en', () => P.tr('Тренировка {stamp}', { stamp: '1' })), 'Practice 1');
  assert.strictEqual(P.tr('Тренировка {stamp}', { stamp: '1' }), 'Тренировка 1');
});

test('неизвестная строка остаётся как есть', () => {
  assert.strictEqual(inLang('en', () => P.tr('Свой текст')), 'Свой текст');
});

test('вопросы на стрелках совпадают по смыслу на обоих языках', () => {
  assert.ok(P.sameQ('Why is it true?', 'Почему правда?'));
  assert.ok(P.sameQ('Почему правда?', 'Почему правда?'));
  assert.ok(!P.sameQ('Why is it true?', 'Например?'));
  assert.ok(P.sameQ('', ''));
  assert.strictEqual(P.canonQ('Why is it true?'), 'Почему правда?');
  assert.strictEqual(P.canonQ('Свой вопрос'), 'Свой вопрос');
});

test('язык: «авто» берёт язык Obsidian, по умолчанию английский', () => {
  assert.strictEqual(P.languageFor('auto', 'ru'), 'ru');
  assert.strictEqual(P.languageFor('auto', 'ru-RU'), 'ru');
  assert.strictEqual(P.languageFor('auto', 'de'), 'en');
  assert.strictEqual(P.languageFor('auto', ''), 'en');
  assert.strictEqual(P.languageFor(undefined, 'ru'), 'ru');
  assert.strictEqual(P.languageFor('en', 'ru'), 'en');
  assert.strictEqual(P.languageFor('ru', 'en'), 'ru');
});

test('английский интерфейс: в таблицах нет кириллицы', () => {
  assert.deepStrictEqual(inLang('en', () => cyrillicIn(P.localizedTables())), []);
});

test('русский интерфейс: таблицы не тронуты', () => {
  const ru = P.localizedTables();
  assert.strictEqual(ru.QUESTIONS[0], 'Почему это правда?');
  assert.strictEqual(ru.POSITIONS[0][1], 'ОП');
});

test('у каждой строки tr() в коде есть английский перевод', () => {
  const src = require('fs').readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const missing = [];
  for (const m of src.matchAll(/\btr\('((?:[^'\\]|\\.)*)'/g)) {
    const key = m[1].replace(/\\'/g, "'");
    if (CYR.test(key) && !Object.prototype.hasOwnProperty.call(P.EN, key)) missing.push(key);
  }
  assert.deepStrictEqual(missing, []);
});

test('в английском словаре нет кириллицы и пустых переводов', () => {
  const bad = Object.entries(P.EN).filter(([, en]) => !en || CYR.test(en)).map(([ru]) => ru);
  assert.deepStrictEqual(bad, []);
});

test('английский тренажёр: свои резолюции, папка и заметка', () => {
  inLang('en', () => {
    assert.ok(P.TRAIN_MOTIONS.length >= 30);
    P.TRAIN_MOTIONS.forEach(m => assert.match(m, /^This House\b/, m));
    assert.strictEqual(P.trainingPath(new Date(2026, 10, 2, 9, 5), () => false), 'Speaking practice/Practice 2026-11-02 09-05.md');
    const t = { ...trainDoc(), motion: 'This House would ban cars from city centres', f: { 'a1.thesis': 'Poorer districts lose out' } };
    const md = P.trainingNote(t);
    assert.deepStrictEqual(cyrillicIn(md), []);
    assert.match(md, /\*\*Position:\*\* CO, Closing Opposition/);
    assert.match(md, /### 1:30 Argument 1: Poorer districts lose out/);
    assert.match(md, /prep 14:12 of 15:00, speech 6:48 of 7:00/);
    assert.deepStrictEqual(P.missingFields(t).slice(0, 2), ['Opening', 'Argument 1: why it is true']);
  });
});

test('английские вопросы на стрелках не повторяются', () => {
  const qs = Object.entries(P.EN).filter(([ru]) => ru.endsWith('?')).map(([, en]) => en);
  assert.deepStrictEqual(qs.filter((q, i) => qs.indexOf(q) !== i), []);
});

test('«Да» и «Нет» на стрелках узнаются на обоих языках', () => {
  assert.ok(P.sameQ('Yes', 'Да'));
  assert.ok(P.sameQ('No', 'Нет'));
  assert.strictEqual(P.canonQ('Yes'), 'Да');
});

// Несколько деревьев в одном файле

const tree = text => JSON.stringify({ version: 2, nextId: 2, nodes: [{ id: 'n1', text, q: '' }], edges: [], questions: ['Кто платит?'] });

test('файл с одним деревом записывается как раньше', () => {
  P.setLanguage('ru');
  const boards = P.parseFile(tree('Тезис'));
  assert.deepStrictEqual(JSON.parse(P.fileText(boards)), JSON.parse(tree('Тезис')));
  assert.deepStrictEqual(P.parseFile('').map(b => [b.name, b.doc.nodes]), [['', []]]);
});

test('второе дерево: «За» и «Против», дальше по номеру', () => {
  const boards = P.parseFile(tree('Тезис'));
  P.addBoard(boards);
  P.addBoard(boards);
  assert.deepStrictEqual(boards.map(b => b.name), ['За', 'Против', 'Дерево 3']);
  boards.splice(0, 1);
  P.addBoard(boards);
  assert.deepStrictEqual(boards.map(b => b.name), ['Против', 'Дерево 3', 'За']);
});

test('деревья файла переживают запись, блоки не смешиваются, свои вопросы общие', () => {
  const boards = P.parseFile(tree('Правительство'));
  P.addBoard(boards);
  P.addBlock(boards[1].doc, { parents: [], text: 'Оппозиция', q: '' });
  P.addQuestion(boards[1].doc, 'Кто против?');
  const again = P.parseFile(P.fileText(boards));
  assert.deepStrictEqual(again.map(b => [b.name, b.doc.nodes.map(n => n.text)]), [['За', ['Правительство']], ['Против', ['Оппозиция']]]);
  assert.deepStrictEqual(again[0].doc.questions, ['Кто платит?', 'Кто против?']);
  assert.strictEqual(again[0].doc.questions, again[1].doc.questions);
});

test('прежние версии не читают файл с несколькими деревьями, поэтому не затирают его', () => {
  const boards = P.parseFile(tree('Тезис'));
  P.addBoard(boards);
  assert.throws(() => P.parseDoc(P.fileText(boards)));
});

test('испорченное дерево в файле не теряется молча', () => {
  assert.throws(() => P.parseFile('{"version":3,"boards":[]}'));
  assert.throws(() => P.parseFile('{"version":3,"boards":[{"name":"a","nodes":[],"edges":[]},null]}'));
  assert.throws(() => P.parseFile('{"version":3,"boards":[{"name":"a","nodes":[],"edges":[]},{"name":"b"}]}'));
});

test('имена деревьев не повторяются и годятся для файлов', () => {
  const boards = [{ name: 'ОП' }, { name: 'ОО' }];
  assert.strictEqual(P.boardName(boards, ' оп ', boards[1]), 'оп 2');
  assert.strictEqual(P.boardName(boards, 'ОО', boards[1]), 'ОО');
  assert.strictEqual(P.boardName(boards, '   ', boards[1]), '');
  assert.strictEqual(P.pdfPathFor('a/Тема.tree', 'За/против?'), 'a/Тема — За против.pdf');
  assert.strictEqual(P.planPathFor('a/Тема.tree', 'ОП'), 'a/Тема — ОП — план речи.md');
  assert.strictEqual(P.pdfPathFor('a/Тема.tree', ''), 'a/Тема.pdf');
});
