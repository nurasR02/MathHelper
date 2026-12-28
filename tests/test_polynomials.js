const assert = require('node:assert');
const { rng } = require('../assets/trig.js');
const { generators, makeQuiz } = require('../assets/polynomials.js');

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const int = s => { assert(/^−?\d+$/.test(s), 'not a number ' + s); return +s.replace('−', '-'); };
// "2x³ − x + 5" -> coefficients, lowest power first. Independent of the generator.
function coefs(text) {
  const out = [];
  for (const t of text.replace(/ − /g, ' + −').split(' + ')) {
    const m = t.match(/^(−?)(\d*)(x([⁰¹²³⁴⁵⁶⁷⁸⁹]?))?$/);
    assert(m && (m[2] || m[3]), 'bad term ' + t + ' in ' + text);
    const n = !m[3] ? 0 : m[4] ? SUP.indexOf(m[4]) : 1;
    assert.strictEqual(out[n], undefined, 'repeated power ' + text);
    out[n] = (m[1] ? -1 : 1) * +(m[2] || 1);
  }
  return Array.from(out, c => c || 0);
}
const at = (p, x) => p.reduceRight((s, c) => s * x + c, 0);
// "(−2, 1) ∪ (3, ∞)" -> membership test
function set(text) {
  const parts = text.split(' ∪ ').map(s => {
    const m = s.match(/^\((−∞|−?\d+), (∞|−?\d+)\)$/);
    assert(m, 'bad interval ' + s);
    return [m[1] === '−∞' ? -Infinity : int(m[1]), m[2] === '∞' ? Infinity : int(m[2])];
  });
  return x => parts.some(([a, b]) => x > a && x < b);
}
const XS = Array.from({ length: 81 }, (_, i) => -10.13 + i / 4);
function only(q, good, label) {
  assert.deepStrictEqual(good.map((g, i) => g ? i : -1).filter(i => i >= 0), [q.answer], `${label} ${q.prompt} ${q.options}`);
}
const seen = new Set();
const checks = {
  divide(q, label) {
    const [, body, d] = q.prompt.match(/^Divide P\(x\) = (.+) by (x [+−] \d+)\. Which are the quotient and the remainder\?$/);
    const p = coefs(body), c = -coefs(d)[0];
    const opts = q.options.map(o => {
      const m = o.match(/^quotient (.+), remainder (−?\d+)$/);
      return [coefs(m[1]), int(m[2])];
    });
    only(q, opts.map(([qt, r]) => XS.every(x => Math.abs(at(p, x) - (x - c) * at(qt, x) - r) < 1e-6)), label);
    assert.strictEqual(new Set(opts.map(JSON.stringify)).size, 4, label);
    seen.add(opts[q.answer][1] === 0 ? 'exact' : 'remainder');
  },
  roots(q, label) {
    const [, body] = q.prompt.match(/^Find all the roots of P\(x\) = (.+)\.$/);
    const p = coefs(body);
    const true_ = [];
    for (let x = -30; x <= 30; x++) if (at(p, x) === 0) true_.push(x);
    assert.strictEqual(true_.length, 3, label);
    const sets = q.options.map(o => o.split(', ').map(int).sort((a, b) => a - b).join());
    only(q, sets.map(s => s === true_.join()), label);
    assert.strictEqual(new Set(sets).size, 4, label);
    for (const o of q.options) assert.strictEqual(new Set(o.split(', ')).size, 3, label + ' repeated root ' + o);
  },
  inequality(q, label) {
    const [, body, sign] = q.prompt.match(/^Solve (.+) ([<>]) 0\.$/);
    const factors = [...body.matchAll(/\(x ([+−]) (\d+)\)(²?)|(x)(²?)/g)];
    assert.strictEqual(factors.map(m => m[0]).join(''), body, label);
    const f = x => factors.reduce((v, m) => v * (m[4] ? x ** (m[5] ? 2 : 1) : (x + (m[1] === '+' ? 1 : -1) * +m[2]) ** (m[3] ? 2 : 1)), 1);
    // Sample between and beyond every whole number.
    const pts = Array.from({ length: 121 }, (_, i) => -15 + i / 4);
    const sets = q.options.map(set);
    only(q, sets.map(s => pts.every(x => s(x) === (sign === '>' ? f(x) > 0 : f(x) < 0))), label);
    assert.strictEqual(new Set(sets.map(s => pts.map(x => +s(x)).join(''))).size, 4, label);
    seen.add(sign);
    if (body.includes('²')) seen.add('double');
  },
};
const kind = q => q.prompt.startsWith('Divide') ? 'divide' : q.prompt.startsWith('Find') ? 'roots' : 'inequality';
function check(q, label) {
  assert.strictEqual(q.options.length, 4, label);
  assert.strictEqual(new Set(q.options).size, 4, label);
  const text = [q.prompt, ...q.options, ...q.solution].join(' ');
  assert(!/NaN|undefined|null|\+ −|− −|\+ \+|(^|[^\d])1x|(^|\s|\()0x/.test(text), `${label} ${text}`);
  assert(q.solution.length > 1 && q.solution.at(-1).endsWith(` ${q.options[q.answer]}.`), `${label} ${q.solution.at(-1)}`);
  checks[kind(q)](q, label);
}
assert.deepStrictEqual(Object.keys(generators), ['divide', 'roots', 'inequality']);
for (let seed = 1; seed <= 500; seed++) {
  for (const [name, make] of Object.entries(generators)) {
    const q = make(rng(seed));
    assert.strictEqual(kind(q), name);
    check(q, `${name} seed ${seed}`);
  }
  const quiz = makeQuiz(rng(seed));
  assert.strictEqual(quiz.length, 5);
  quiz.forEach((q, i) => check(q, `quiz ${seed} #${i}`));
  assert.strictEqual(new Set(quiz.map(q => q.prompt)).size, 5);
}
for (const k of ['exact', 'remainder', '<', '>', 'double']) assert(seen.has(k), 'never asked ' + k);
console.log('polynomials: all checks passed');

// Lesson widgets.
const w = require('../assets/polynomials_widgets.js');
for (const { p, c } of w.HORNER) {
  const { bottom, products } = w.horner(p, c);
  assert.strictEqual(bottom.length, p.length);
  assert.strictEqual(products.length, p.length - 1);
  const low = p.slice().reverse(), quo = bottom.slice(0, -1).reverse(), r = bottom.at(-1);
  for (const x of XS) assert(Math.abs(at(low, x) - (x - c) * at(quo, x) - r) < 1e-6);
  products.forEach((v, i) => assert(v === c * bottom[i] && bottom[i + 1] === p[i + 1] + v));
}
for (const p of w.SEARCH) {
  const list = w.candidates(p);
  const values = list.map(([a, b]) => a / b);
  assert.strictEqual(new Set(values).size, list.length, 'repeated candidate');
  const a0 = Math.abs(p.at(-1)), an = Math.abs(p[0]);
  for (let a = 1; a <= a0; a++) for (let b = 1; b <= an; b++) {
    if (a0 % a === 0 && an % b === 0) assert(values.includes(a / b) && values.includes(-a / b));
  }
  const roots = list.filter(([a, b]) => w.valueAt(p, a, b)[0] === 0);
  assert.strictEqual(roots.length, p.length - 1, 'all roots are rational and simple ' + p);
  for (const [a, b] of list) {
    const [n, d] = w.valueAt(p, a, b);
    assert(d > 0 && Math.abs(n / d - at(p.slice().reverse(), a / b)) < 1e-9);
  }
}
assert.deepStrictEqual(w.signIntervals([-2, 1, 3], 1).map(i => i.sign), [-1, 1, -1, 1]);
assert.deepStrictEqual(w.signIntervals([1, -2, 1], 1).map(i => i.sign), [-1, 1, 1]);
assert.deepStrictEqual(w.signIntervals([2, 2, 2], -1).map(i => i.sign), [1, -1]);
for (let a = -4; a <= 4; a += 1.5) for (let b = -4; b <= 4; b += 0.5) {
  for (const i of w.signIntervals([a, b, 0], -1)) {
    const x = i.from === -Infinity ? i.to - 1 : i.to === Infinity ? i.from + 1 : (i.from + i.to) / 2;
    assert.strictEqual(Math.sign(-(x - a) * (x - b) * x), i.sign);
  }
}
console.log('polynomials widgets ok');
