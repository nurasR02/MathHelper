// Own coordinates and vector checks for the geometry tests (not the code under test).
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');

// Unit cube; O is its centre, M and N the centres of the bottom and top faces.
const at = name => {
  const extra = { K: [0.5, 0, 0], O: [0.5, 0.5, 0.5], M: [0.5, 0.5, 0], N: [0.5, 0.5, 1] };
  if (extra[name]) return extra[name];
  const [x, y] = { A: [0, 0], B: [1, 0], C: [1, 1], D: [0, 1] }[name[0]];
  return [x, y, name.length > 1 ? 1 : 0];
};
const points = text => text.match(/[A-DKMNO]₁?/g).map(at);
const minus = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
// Dimension spanned by vectors, by Gram-Schmidt.
function rank(vectors) {
  const base = [];
  for (let v of vectors) {
    for (const b of base) v = minus(v, b.map(x => x * dot(v, b) / dot(b, b)));
    if (dot(v, v) > 1e-9) base.push(v);
  }
  return base.length;
}
const span = ps => rank(ps.slice(1).map(p => minus(p, ps[0])));

// Value of "12", "3/4", "5√2/2", "√3", "45°".
function value(text) {
  const m = text.match(/^(−?)(\d*)(?:√(\d+))?(?:\/(\d+))?°?$/);
  assert(m && (m[2] || m[3]), 'not a number: ' + text);
  return (m[1] ? -1 : 1) * (m[2] || 1) * Math.sqrt(m[3] || 1) / (m[4] || 1);
}

// Shape of every question, 500 seeds; check(q, name, label) does the topic's own maths.
function run(set, names, check) {
  const { rng } = require('../assets/trig.js');
  const all = (q, name, label) => {
    assert.strictEqual(q.options.length, 4, label);
    assert.strictEqual(new Set(q.options).size, 4, `${label} ${q.options}`);
    const text = [q.prompt, ...q.options, ...q.solution].join(' ');
    assert(!/NaN|undefined|null|Infinity/.test(text), `${label} ${text}`);
    for (const [, n] of text.matchAll(/√(\d+)/g)) assert(!Number.isInteger(Math.sqrt(n)), `${label} unreduced root ${text}`);
    assert(q.solution.length >= 2 && q.solution.at(-1).endsWith(` ${q.options[q.answer]}.`), `${label} ${q.solution.at(-1)}`);
    check(q, name, label);
  };
  assert.deepStrictEqual(Object.keys(set.generators), names);
  // "New variant" loops until the question changes.
  for (const make of Object.values(set.generators)) {
    assert(new Set(Array.from({ length: 20 }, (_, i) => make(rng(i))).map(q => q.prompt + q.figure)).size > 2, 'no variety');
  }
  for (let seed = 1; seed <= 500; seed++) {
    for (const [name, make] of Object.entries(set.generators)) all(make(rng(seed)), name, `${name} seed ${seed}`);
    const quiz = set.makeQuiz(rng(seed));
    assert.strictEqual(quiz.length, 5);
    quiz.forEach(q => all(q, q.type, `quiz ${seed}`));
    assert.strictEqual(new Set(quiz.map(q => q.prompt + q.figure)).size, 5, 'repeated quiz question ' + seed);
  }
}
// The scripts must also load as plain <script> tags, in deck order.
function browser(files) {
  const page = {};
  page.window = page;
  vm.createContext(page);
  for (const f of files) vm.runInContext(fs.readFileSync(`${__dirname}/../assets/${f}`, 'utf8'), page);
  return page;
}
// Exactly the keyed option is right.
const keyed = (q, right, label) => assert.deepStrictEqual(right.map((r, i) => r ? i : -1).filter(i => i >= 0), [q.answer],
  `${label} ${q.prompt} ${q.options}`);

module.exports = { at, points, minus, dot, rank, span, value, run, browser, keyed };
