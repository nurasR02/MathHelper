const assert = require('node:assert');
const { rng } = require('../assets/trig.js');
const { generators, makeQuiz } = require('../assets/limits.js');

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const value = s => {
  if (s === '∞') return Infinity;
  if (s === '−∞') return -Infinity;
  const m = s.match(/^(−?)(\d+)(?:\/(\d+))?$/);
  assert(m, 'not a value ' + s);
  return (m[1] ? -1 : 1) * m[2] / (m[3] || 1);
};
const reduced = s => {
  const m = s.match(/(\d+)\/(\d+)/);
  if (m) for (let d = 2; d <= +m[2]; d++) assert(+m[1] % d || +m[2] % d, 'not reduced ' + s);
};
// Reads "x² − 3x + 2" or "sin 3x". Independent of the generator.
function side(text) {
  const trig = text.match(/^(sin|tan) (\d*)x$/);
  if (trig) return x => Math[trig[1]](+(trig[2] || 1) * x);
  const terms = text.replace(/ − /g, ' + −').split(' + ').map(t => {
    const m = t.match(/^(−?)(\d*)(x([⁰¹²³⁴⁵⁶⁷⁸⁹]?))?$/);
    assert(m && (m[2] || m[3]), 'bad term ' + t + ' in ' + text);
    return [(m[1] ? -1 : 1) * +(m[2] || 1), !m[3] ? 0 : m[4] ? SUP.indexOf(m[4]) : 1];
  });
  return x => terms.reduce((s, [a, n]) => s + a * x ** n, 0);
}
const seen = new Set();
function check(q, label) {
  assert.strictEqual(q.options.length, 4, label);
  assert.strictEqual(new Set(q.options).size, 4, label);
  const values = q.options.map(value);
  assert.strictEqual(new Set(values).size, 4, `${label} equal options ${q.options}`);
  q.options.forEach(reduced);
  const text = [q.prompt, ...q.options, ...q.solution].join(' ');
  assert(!/NaN|Infinity|undefined|null|\+ −|− −|±−|(^|[^\d])1x|(^|\s|\()0x/.test(text), `${label} ${text}`);
  assert(q.solution.length > 1 && q.solution.at(-1).endsWith(` ${q.options[q.answer]}.`), `${label} ${q.solution.at(-1)}`);
  const m = q.prompt.match(/^Find lim \((.+)\)\/\((.+)\) as x → (.+)\.$/);
  assert(m, q.prompt);
  const top = side(m[1]), bottom = side(m[2]), f = x => top(x) / bottom(x), right = values[q.answer];
  if (m[3] === '∞') {
    const far = f(1e7), farther = f(1e8);
    if (right === Infinity) assert(far > 1e5 && farther > far, label);
    else if (right === -Infinity) assert(far < -1e5 && farther < far, label);
    else assert(Math.abs(farther - right) < 1e-5, `${label} ${q.prompt} ${farther} ${right}`);
    seen.add(right === 0 ? 'zero' : Number.isFinite(right) ? 'ratio' : 'infinite');
  } else {
    const a = value(m[3]);
    assert(Math.abs(top(a)) < 1e-9 && Math.abs(bottom(a)) < 1e-9, label + ' not 0/0');
    for (const h of [1e-5, -1e-5]) assert(Math.abs(f(a + h) - right) < 1e-3, `${label} ${q.prompt} ${f(a + h)} ${right}`);
    seen.add(/sin|tan/.test(q.prompt) ? 'remarkable' : 'factor');
  }
}
assert.deepStrictEqual(Object.keys(generators), ['factor', 'infinity', 'remarkable']);
for (let seed = 1; seed <= 500; seed++) {
  for (const [name, make] of Object.entries(generators)) check(make(rng(seed)), `${name} seed ${seed}`);
  const quiz = makeQuiz(rng(seed));
  assert.strictEqual(quiz.length, 5);
  quiz.forEach((q, i) => check(q, `quiz ${seed} #${i}`));
  assert.strictEqual(new Set(quiz.map(q => q.prompt)).size, 5);
}
for (const k of ['zero', 'ratio', 'infinite', 'remarkable', 'factor']) assert(seen.has(k), 'never asked ' + k);
console.log('limits: all checks passed');

// Lesson widgets.
const w = require('../assets/limits_widgets.js');
for (const c of w.WALKS) {
  const near = (h, want) => Number.isFinite(want) ? Math.abs(c.f(c.a + h) - want) < 1e-3 : Math.sign(c.f(c.a + h)) === Math.sign(want) && Math.abs(c.f(c.a + h)) > 1e4;
  assert(near(-1e-5, c.left) && near(1e-5, c.right), c.name);
}
for (const r of w.CLOSE) {
  const inside = d => {
    for (let i = -1000; i <= 1000; i++) {
      const x = r.a + d * i / 1000;
      if (x !== r.a && Math.abs(r.f(x) - r.L) > r.tol + 1e-9) return false;
    }
    return true;
  };
  const best = w.bestDelta(r);
  assert(inside(best) && !inside(best + 0.05), `${r.name}: ${best}`);
  assert(best >= 0.05 && best <= 2);
}
for (let k = 1; k <= 30; k++) {
  const x = k / 20, s = w.squeeze(x);
  assert(s.sin <= s.x && s.x <= s.tan && s.ratio < 1 && s.ratio > Math.cos(x));
}
for (const r of w.KINDS) {
  const e = 1e-7, l = r.f(r.a - e), rr = r.f(r.a + e), v = r.f(r.a);
  const big = y => Math.abs(y) > 1e4;
  const kind = big(l) || big(rr) ? 'infinite' : Math.abs(l - rr) > 0.1 ? 'jump' : Math.abs(v - l) < 1e-3 ? 'continuous' : 'removable';
  assert.strictEqual(r.kind, kind, r.name);
}
assert.strictEqual(new Set(w.KINDS.map(r => r.kind)).size, 4);
for (const a of w.ASYMPTOTES) {
  for (const x of [1e6, -1e6]) assert(Math.abs(a.f(x) - (a.k * x + a.b)) < 1e-4, a.name);
  assert(Math.abs(a.f(a.pole + 1e-7)) > 1e5, a.name);
}
console.log('limits widgets ok');
