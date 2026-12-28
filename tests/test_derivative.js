const assert = require('node:assert');
const fs = require('node:fs');
const { rng } = require('../assets/trig.js');
const { generators, makeQuiz } = require('../assets/derivative.js');

// Reads the formula a student sees into a function of x. Independent of the generator.
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function parse(text) {
  const tokens = text.match(/sin|cos|tan|\d+|[⁰¹²³⁴⁵⁶⁷⁸⁹]+|\S/g);
  let i = 0;
  const eat = t => tokens[i] === t && ++i;
  const need = t => assert(eat(t), `expected ${t} in ${text}`);
  const power = () => /^[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(tokens[i] || '') ? +[...tokens[i++]].map(c => SUP.indexOf(c)).join('') : 1;
  function expr() {
    let f = term();
    for (;;) {
      const sign = eat('+') ? 1 : eat('−') ? -1 : 0;
      if (!sign) return f;
      const a = f, b = term();
      f = x => a(x) + sign * b(x);
    }
  }
  function term() {
    if (eat('−')) { const f = term(); return x => -f(x); }
    let f = factor();
    for (;;) {
      const a = f;
      if (eat('/')) { const b = factor(); f = x => a(x) / b(x); continue; }
      if (!eat('·') && !/^(sin|cos|tan|\d+|x|\()$/.test(tokens[i] || '')) return f;
      const b = factor();
      f = x => a(x) * b(x);
    }
  }
  function factor() {
    const t = tokens[i++];
    let f;
    if (/^(sin|cos|tan)$/.test(t)) {
      const n = power();
      // "sin 3x" is the sine of 3x.
      let arg;
      if (tokens[i + 1] === 'x' && /^\d+$/.test(tokens[i])) { const k = +tokens[i]; i += 2; arg = x => k * x; } else arg = factor();
      return x => Math[t](arg(x)) ** n;
    }
    if (t === '(') { f = expr(); need(')'); } else if (t === 'x') f = x => x;
    else { assert(/^\d+$/.test(t), `bad token ${t} in ${text}`); f = () => +t; }
    const n = power();
    return x => f(x) ** n;
  }
  const f = expr();
  assert.strictEqual(i, tokens.length, 'unread ' + text);
  return f;
}
const slope = (f, x) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5;
const near = (a, b) => Math.abs(a - b) < 1e-4 * Math.max(1, Math.abs(a), Math.abs(b));
const XS = [-1.37, -0.71, -0.23, 0.19, 0.53, 0.94, 1.29];
const same = (f, g) => XS.every(x => near(f(x), g(x)));
const number = s => { assert(/^−?\d+$/.test(s), 'not a number ' + s); return +s.replace('−', '-'); };

// Exactly one option matches, and no two options are equivalent.
function keyed(q, matches, equal, label) {
  assert.deepStrictEqual(matches.map((m, i) => m ? i : -1).filter(i => i >= 0), [q.answer], `${label} ${q.prompt} ${q.options}`);
  q.options.forEach((_, i) => q.options.forEach((_, j) => {
    if (i < j) assert(!equal(i, j), `${label} equivalent options ${q.options}`);
  }));
}
const seen = new Set();
const checks = {
  differentiate(q, label) {
    const [, body] = q.prompt.match(/^Differentiate f\(x\) = (.+)\.$/);
    const f = parse(body), fs = q.options.map(parse);
    keyed(q, fs.map(g => XS.every(x => near(g(x), slope(f, x)))), (i, j) => same(fs[i], fs[j]), label);
    seen.add(/\)\/\(/.test(body) ? 'quotient' : /x\)?[⁰-⁹²³]* (sin|cos) x/.test(body) ? 'product'
      : /sin|cos|tan/.test(body) ? body.match(/sin|cos|tan/)[0] : /\)[⁰-⁹²³]/.test(body) ? 'chain' : 'power');
  },
  tangent(q, label) {
    const [, body, at] = q.prompt.match(/^Find the tangent line to y = (.+) at x = (.+)\.$/);
    const f = parse(body), a = number(at);
    const fs = q.options.map(o => { assert(o.startsWith('y = '), o); return parse(o.slice(4)); });
    const m = slope(f, a), want = x => f(a) + m * (x - a);
    keyed(q, fs.map(g => same(g, want)), (i, j) => same(fs[i], fs[j]), label);
  },
  extreme(q, label) {
    const [, which, body, lo, hi] = q.prompt.match(/^Find the (greatest|least) value of f\(x\) = (.+) on \[(.+), (.+)\]\.$/);
    const f = parse(body), a = number(lo), b = number(hi);
    // Dense sampling: thousandths hit every whole-number critical point exactly.
    const ys = Array.from({ length: (b - a) * 1000 + 1 }, (_, i) => f(a + i / 1000));
    const want = which === 'greatest' ? Math.max(...ys) : Math.min(...ys);
    const values = q.options.map(number);
    keyed(q, values.map(v => near(v, want)), (i, j) => values[i] === values[j], label);
    seen.add(which);
    seen.add(near(want, f(a)) || near(want, f(b)) ? 'end' : 'inside');
  },
};
const kind = q => q.prompt.startsWith('Differentiate') ? 'differentiate' : q.prompt.includes('tangent') ? 'tangent' : 'extreme';
function check(q, label) {
  assert.strictEqual(q.options.length, 4, label);
  assert.strictEqual(new Set(q.options).size, 4, label);
  const text = [q.prompt, ...q.options, ...q.solution].join(' ');
  for (const o of q.options) assert(o.split(/ [+−] /).filter(t => /^−?\d+$/.test(t)).length <= 1, `${label} two constants ${o}`);
  assert(!/NaN|Infinity|undefined|null|\+ −|− −|\+ \+|(^|\D)1x|(^|\s)0x/.test(text), `${label} ${text}`);
  assert(q.solution.at(-1).endsWith(` ${q.options[q.answer]}.`), `${label} ${q.solution.at(-1)}`);
  checks[kind(q)](q, label);
}

assert.deepStrictEqual(Object.keys(generators), ['differentiate', 'tangent', 'extreme']);
for (let seed = 1; seed <= 500; seed++) {
  for (const [name, make] of Object.entries(generators)) {
    const q = make(rng(seed));
    assert.strictEqual(kind(q), name);
    check(q, `${name} seed ${seed}`);
  }
  const quiz = makeQuiz(rng(seed));
  assert.strictEqual(quiz.length, 5);
  quiz.forEach((q, i) => check(q, `quiz ${seed} #${i}`));
  assert.strictEqual(new Set(quiz.map(q => q.prompt)).size, 5, 'repeated quiz question ' + seed);
}
for (const k of ['power', 'chain', 'sin', 'cos', 'tan', 'product', 'quotient', 'greatest', 'least', 'end', 'inside']) {
  assert(seen.has(k), 'never asked ' + k);
}
const page = {};
page.window = page;
const vm = require('node:vm');
vm.createContext(page);
for (const f of ['trig.js', 'derivative.js']) vm.runInContext(fs.readFileSync(`${__dirname}/../assets/${f}`, 'utf8'), page);
assert(page.derivativeSet.generators.tangent && page.derivativeSet.makeQuiz);
console.log('derivative: all checks passed');

// Lesson widgets.
const { secant, cubic, boxVolume, SLOPE_ROUNDS, slopeThrough } = require('../assets/widgets.js');
for (let h = -3; h <= 3; h += 0.25) {
  const want = h ? ((1 + h) ** 2 / 2 - 0.5) / h : slope(x => x * x / 2, 1);
  assert(near(secant(h), want), 'secant ' + h);
}
for (let x = -2.5; x <= 2.5; x += 0.25) assert(near(cubic.df(x), slope(cubic.f, x)), 'cubic ' + x);
for (let x = 0; x <= 6; x += 0.25) assert(near(boxVolume(x), x * (12 - 2 * x) ** 2) && boxVolume(x) <= 128);
assert.strictEqual(boxVolume(2), 128);
assert(SLOPE_ROUNDS.length >= 8);
for (const r of SLOPE_ROUNDS) {
  assert(near(r.m, slope(r.f, r.x)), r.name + ' at ' + r.x);
  assert(Number.isInteger(r.m * 2) && Math.abs(r.m) <= 4, 'unreachable slope ' + r.m);
}
assert.strictEqual(slopeThrough(2, 4), 2);
assert.strictEqual(slopeThrough(-2, -1), 0.5);
assert.strictEqual(slopeThrough(0, 1), 4);
assert.strictEqual(slopeThrough(0, -1), -4);
console.log('derivative widgets ok');
