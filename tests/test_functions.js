const assert = require('node:assert');
const { rng } = require('../assets/trig.js');
const { generators, makeQuiz } = require('../assets/functions.js');

// Reads the formula a student sees ("−3x + 4", "1/√(x − 2)") as a JS function of x.
const fun = s => Function('x', 'return ' + s.replace(/−/g, '-').replace(/x²/g, 'x**2')
  .replace(/(\d)x/g, '$1*x').replace(/√/g, 'Math.sqrt'));
const num = s => Number(s.replace('−', '-'));
// Half-integers cover every endpoint and excluded point the generators can use.
const XS = Array.from({ length: 401 }, (_, i) => (i - 200) / 2);

// An answer such as "[2, ∞)" or "x ≠ ±3" as a set of sample points.
function set(text) {
  let m;
  if (text === 'all real x') return () => true;
  if ((m = text.match(/^x ≠ (±?)(.+)$/))) return x => x !== num(m[2]) && !(m[1] && x === -num(m[2]));
  m = text.match(/^([[(])(−∞|−?\d+), (∞|−?\d+)([\])])$/);
  assert(m, 'unreadable set ' + text);
  const lo = m[2] === '−∞' ? -Infinity : num(m[2]), hi = m[3] === '∞' ? Infinity : num(m[3]);
  return x => (m[1] === '[' ? x >= lo : x > lo) && (m[4] === ']' ? x <= hi : x < hi);
}
const members = text => XS.map(x => +set(text)(x)).join('');

const seen = new Set();
const checks = {
  domain(q, label) {
    const [, formula] = q.prompt.match(/^Find the domain of f\(x\) = (.+)\.$/);
    const f = fun(formula);
    const want = XS.map(x => +Number.isFinite(f(x))).join('');
    const hits = q.options.map(o => members(o) === want);
    assert.deepStrictEqual(hits.map((h, i) => h && i).filter(i => i !== false), [q.answer], label + ' ' + formula + ' ' + q.options);
    assert.strictEqual(new Set(q.options.map(members)).size, 4, label + ' equal sets ' + q.options);
    seen.add(formula.replace(/\d+/g, 'n').replace(/[+−]/g, '±'));
  },
  compose(q, label) {
    const [, f, g, outer, inner, c] = q.prompt.match(/^Let f\(x\) = (.+) and g\(x\) = (.+)\. Find ([fg])\(([fg])\((.+)\)\)\.$/);
    assert.notStrictEqual(outer, inner, label);
    const fs = { f: fun(f), g: fun(g) };
    assert.strictEqual(num(q.options[q.answer]), fs[outer](fs[inner](num(c))), label + ' wrong key');
    assert.strictEqual(new Set(q.options.map(num)).size, 4, label);
    seen.add(outer + inner);
  },
  inverse(q, label) {
    const [, formula] = q.prompt.match(/^Find the inverse of f\(x\) = (.+)\.$/);
    const f = fun(formula);
    const undoes = q.options.map(o => { const h = fun(o); return [-7, -1.5, 0.25, 2, 9].every(x => Math.abs(f(h(x)) - x) < 1e-9); });
    assert.deepStrictEqual(undoes.map((u, i) => u && i).filter(i => i !== false), [q.answer], label + ' ' + formula + ' ' + q.options);
    const values = q.options.map(o => [-7, 0.25, 9].map(fun(o)).join());
    assert.strictEqual(new Set(values).size, 4, label + ' equal options ' + q.options);
    seen.add(formula.startsWith('−') ? 'negative slope' : 'positive slope');
  },
};

function common(q, label) {
  assert.strictEqual(q.options.length, 4, label);
  assert.strictEqual(new Set(q.options).size, 4, label + ' repeated option ' + q.options);
  assert([0, 1, 2, 3].includes(q.answer), label);
  const text = [q.prompt, ...q.options, ...q.solution].join(' ');
  assert(!/NaN|Infinity|undefined|null|\+ −|− −/.test(text), label + ' ' + text);
  assert(q.solution.at(-1).endsWith(` ${q.options[q.answer]}.`), label + ' solution ' + q.solution.at(-1));
}
const kind = q => q.prompt.startsWith('Let') ? 'compose' : q.prompt.startsWith('Find the domain') ? 'domain' : 'inverse';

assert.deepStrictEqual(Object.keys(generators), ['domain', 'compose', 'inverse']);
for (let seed = 1; seed <= 500; seed++) {
  for (const [name, make] of Object.entries(generators)) {
    const q = make(rng(seed)), label = `${name} seed ${seed}`;
    common(q, label);
    checks[name](q, label);
  }
  const quiz = makeQuiz(rng(seed));
  assert.strictEqual(quiz.length, 5);
  quiz.forEach((q, i) => { common(q, `quiz ${seed} #${i}`); checks[kind(q)](q, `quiz ${seed} #${i}`); });
  assert.strictEqual(new Set(quiz.map(q => q.prompt)).size, 5, 'repeated quiz question ' + seed);
}
assert.strictEqual([...seen].filter(k => /x/.test(k)).length >= 5, true, 'missing domain form ' + [...seen]);
for (const k of ['fg', 'gf', 'negative slope', 'positive slope']) assert(seen.has(k), 'never asked ' + k);

// Plain <script> in a browser, after trig.js.
const page = {};
page.window = page;
const vm = require('node:vm');
vm.createContext(page);
for (const f of ['trig.js', 'functions.js']) vm.runInContext(require('node:fs').readFileSync(`${__dirname}/../assets/${f}`, 'utf8'), page);
assert(page.functionSet.generators.domain && page.functionSet.makeQuiz);
console.log('functions: all checks passed');

// Lesson widgets.
const { zigzag, zigzagInfo, transformFacts, PARITY, machineSteps } = require('../assets/widgets.js');
const XZ = Array.from({ length: 81 }, (_, i) => (i - 40) / 10);
assert.strictEqual(Math.min(...XZ.map(zigzag)), -2);
assert.strictEqual(Math.max(...XZ.map(zigzag)), 4);
assert.deepStrictEqual(XZ.filter(x => Math.abs(zigzag(x)) < 1e-9), [-3, 1, 3]);
for (let x = -4; x <= 4; x += 0.5) {
  const info = zigzagInfo(x), before = x > -4 ? zigzag(x) - zigzag(x - 0.01) : null, after = x < 4 ? zigzag(x + 0.01) - zigzag(x) : null;
  // The left end is where f takes its minimum value, as the lesson says.
  const want = x === -4 ? 'minimum' : before > 0 && after < 0 ? 'maximum' : before < 0 && after > 0 ? 'minimum' : (after ?? before) > 0 ? 'increasing' : 'decreasing';
  assert.strictEqual(info.trend, want, 'trend at ' + x);
  assert.strictEqual(info.zero, Math.abs(zigzag(x)) < 1e-9, 'zero at ' + x);
}
assert.deepStrictEqual(transformFacts('square', 2, 1, -3), { formula: 'y = 2(x − 1)² − 3', domain: 'all real x', range: '[−3, ∞)' });
assert.deepStrictEqual(transformFacts('abs', -1, -2, 0), { formula: 'y = −|x + 2|', domain: 'all real x', range: '(−∞, 0]' });
assert.deepStrictEqual(transformFacts('sqrt', 1, 3, 1), { formula: 'y = √(x − 3) + 1', domain: '[3, ∞)', range: '[1, ∞)' });
assert.deepStrictEqual(transformFacts('square', 0, 0, 2), { formula: 'y = 0·x² + 2', domain: 'all real x', range: '{2}' });
for (const r of PARITY) {
  const at = [0.3, 0.7, 1, 1.9, 2.5];
  const holds = sign => at.every(x => Number.isFinite(r.fn(x)) && Math.abs(r.fn(-x) - sign * r.fn(x)) < 1e-9);
  assert.strictEqual(r.kind, holds(1) ? 'even' : holds(-1) ? 'odd' : 'neither', r.text);
  const shown = r.text.replace(/^y = /, '').replace(/√x/, '√(x)').replace(/\|(.+?)\|/g, 'Math.abs($1)').replace(/x⁴/g, 'x**4').replace(/x³/g, 'x**3')
    .replace(/\(x − (\d)\)²/g, '((x-$1)**2)');
  for (const x of at) assert(Math.abs(fun(shown)(x) - r.fn(x)) < 1e-9, 'label does not match ' + r.text);
}
for (const k of ['even', 'odd', 'neither']) assert(PARITY.filter(r => r.kind === k).length >= 3, k);
assert.deepStrictEqual(machineSteps('fg', 3), { first: 'g', second: 'f', middle: 9, out: 17 });
assert.deepStrictEqual(machineSteps('gf', 3), { first: 'f', second: 'g', middle: 5, out: 25 });
console.log('function widgets ok');
