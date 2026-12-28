const assert = require('node:assert');
const { rng } = require('../assets/trig.js');
const { generators, makeQuiz } = require('../assets/equations.js');

// Everything here is read back from the text a student sees and checked numerically.
const PI = Math.PI;
const value = s => Function('return ' + s.replace(/−/g, '-').replace(/√(\d)/g, 'Math.sqrt($1)')
  .replace(/(\d)π/g, '$1*π').replace(/π/g, 'Math.PI'))();
const close = (a, b) => Math.abs(a - b) < 1e-9;
// Multiples of π/24: every endpoint the decks use, and a point between any two of them.
const XS = Array.from({ length: 193 }, (_, i) => (i - 96) * PI / 24);
const bits = holds => XS.map(x => +holds(x)).join('');
// True if x = base + period·k for a whole k.
const repeats = (x, base, period) => close((x - base) / period, Math.round((x - base) / period));
const FN = { sin: Math.sin, cos: Math.cos, tan: x => Math.abs(Math.cos(x)) < 1e-9 ? NaN : Math.tan(x) };
const OPS = { '>': (p, a) => p > a + 1e-9, '<': (p, a) => p < a - 1e-9, '≥': (p, a) => p > a - 1e-9, '≤': (p, a) => p < a + 1e-9 };

// "x = (−1)ᵏ·(−π/6) + πk", "x = ±π/3 + 2πk", "x = 2πk", "no solution"
function general(text) {
  if (text === 'no solution') return () => false;
  const m = text.match(/^x = (?:(\(−1\)ᵏ·|±)\(?([^ ()]+)\)? \+ |([^ ()]+) \+ )?(2?)πk$/);
  assert(m, 'unreadable ' + text);
  const [, sign, signedBase, plainBase, two] = m, period = two ? 2 * PI : PI;
  const b = m[2] || m[3] ? value(signedBase || plainBase) : 0;
  if (sign === '±') return x => repeats(x, b, period) || repeats(x, -b, period);
  if (sign) return x => repeats(x, b, 2 * PI) || repeats(x, PI - b, 2 * PI);
  return x => repeats(x, b, period);
}
// "x = −π/6, 7π/6" or "no solution"
const list = text => text === 'no solution' ? [] : text.replace(/^x = /, '').split(', ').map(value);
// "π/6 + 2πk < x ≤ 5π/6 + 2πk"
function range(text) {
  const m = text.match(/^(.+) (<|≤) x (<|≤) (.+)$/);
  assert(m, 'unreadable ' + text);
  const end = s => {
    const e = s.match(/^(?:(.+) \+ )?(2?)πk$/);
    assert(e, 'unreadable end ' + s);
    return [e[1] ? value(e[1]) : 0, e[2] ? 2 * PI : PI];
  };
  const [lo, period] = end(m[1]), [hi, same] = end(m[4]);
  assert.strictEqual(period, same, text);
  assert(hi > lo, 'empty range ' + text);
  return x => {
    for (let k = -8; k <= 8; k++) {
      const a = lo + k * period, b = hi + k * period;
      if ((m[2] === '≤' ? x > a - 1e-9 : x > a + 1e-9) && (m[3] === '≤' ? x < b + 1e-9 : x < b - 1e-9)) return true;
    }
    return false;
  };
}

// One key only is right, and no two options describe the same set.
function keyed(q, sets, want, label) {
  assert.deepStrictEqual(sets.map((s, i) => s === want ? i : -1).filter(i => i >= 0), [q.answer], label + ' ' + q.prompt + ' ' + q.options);
  assert.strictEqual(new Set(sets).size, 4, label + ' equivalent options ' + q.options);
}
const seen = new Set();
const checks = {
  general(q, label) {
    const [, fn, a] = q.prompt.match(/^Solve (sin|cos|tan) x = (.+)\.$/);
    keyed(q, q.options.map(o => bits(general(o))), bits(x => close(FN[fn](x), value(a))), label);
    const v = Math.abs(value(a));
    seen.add(fn !== 'tan' && v > 1 ? 'none' : v === 0 ? fn + ' 0' : v === 1 && fn !== 'tan' ? fn + ' 1' : fn);
  },
  interval(q, label) {
    const [, fn, a, lo, hi] = q.prompt.match(/^Solve (sin|cos|tan) x = (.+) on \[(.+), (.+)\]\.$/);
    const L = value(lo), H = value(hi);
    const want = XS.filter(x => x > L - 1e-9 && x < H + 1e-9 && close(FN[fn](x), value(a)));
    // Sets as whole numbers of π/24.
    const key = xs => xs.map(x => Math.round(x * 24 / PI)).join();
    q.options.forEach(o => assert.deepStrictEqual(list(o), [...list(o)].sort((x, y) => x - y), label + ' unsorted ' + o));
    q.options.forEach(o => assert.strictEqual(new Set(list(o)).size, list(o).length, label + ' repeated entry ' + o));
    keyed(q, q.options.map(o => key(list(o))), key(want), label);
    seen.add(`[${lo}, ${hi}]`);
  },
  inequality(q, label) {
    const [, fn, op, a] = q.prompt.match(/^Solve (sin|cos|tan) x (.) (.+)\.$/);
    keyed(q, q.options.map(o => bits(range(o))), bits(x => OPS[op](FN[fn](x), value(a))), label);
    seen.add(fn + op);
  },
};

function common(q, label) {
  assert.strictEqual(q.options.length, 4, label);
  assert.strictEqual(new Set(q.options).size, 4, label + ' repeated option ' + q.options);
  assert([0, 1, 2, 3].includes(q.answer), label);
  const text = [q.prompt, ...q.options, ...q.solution].join(' ');
  assert(!/±−|(^|[^0-9π])0 \+ (2?)πk/.test(text), label + ' ' + text);
  assert(!/NaN|Infinity|undefined|null|\+ −|− −/.test(text), label + ' ' + text);
  assert(q.solution.at(-1).endsWith(` ${q.options[q.answer]}.`), label + ' solution ' + q.solution.at(-1));
}
const kind = q => / on \[/.test(q.prompt) ? 'interval' : / x = /.test(q.prompt) ? 'general' : 'inequality';

assert.deepStrictEqual(Object.keys(generators), ['general', 'interval', 'inequality']);
for (let seed = 1; seed <= 500; seed++) {
  for (const [name, make] of Object.entries(generators)) {
    const q = make(rng(seed)), label = `${name} seed ${seed}`;
    common(q, label);
    assert.strictEqual(kind(q), name, label);
    checks[name](q, label);
  }
  const quiz = makeQuiz(rng(seed));
  assert.strictEqual(quiz.length, 5);
  quiz.forEach((q, i) => { common(q, `quiz ${seed} #${i}`); checks[kind(q)](q, `quiz ${seed} #${i}`); });
  assert.strictEqual(new Set(quiz.map(q => q.prompt)).size, 5, 'repeated quiz question ' + seed);
}
for (const k of ['sin', 'cos', 'tan', 'none', 'sin 0', 'cos 0', 'tan 0', 'sin 1', 'cos 1']) assert(seen.has(k), 'never asked ' + k);
for (const f of ['sin', 'cos', 'tan']) for (const o of Object.keys(OPS)) assert(seen.has(f + o), 'never asked ' + f + o);

// Plain <script> in a browser, after trig.js.
const page = {};
page.window = page;
const vm = require('node:vm');
vm.createContext(page);
for (const f of ['trig.js', 'equations.js']) vm.runInContext(require('node:fs').readFileSync(`${__dirname}/../assets/${f}`, 'utf8'), page);
assert(page.equationSet.generators.general && page.equationSet.makeQuiz);
console.log('equations: all checks passed');

// Lesson widgets.
const { STOPS, levelText, satisfies, ROUND_SPECS, checkPicks } = require('../assets/widgets.js');
for (const fn of ['sin', 'cos', 'tan']) {
  STOPS[fn].forEach(([text, a], i) => {
    assert(close(value(text), a), text);
    if (i) assert(a > STOPS[fn][i - 1][1], 'stops out of order');
    assert.strictEqual(bits(general(levelText(fn, i))), bits(x => close(FN[fn](x), a)), `level ${fn} ${text}: ${levelText(fn, i)}`);
    for (const op of Object.keys(OPS)) {
      const shown = levelText(fn, i, op), want = bits(x => OPS[op](FN[fn](x), a));
      const got = shown === 'no solution' ? bits(() => false) : shown === 'every x' ? bits(() => true)
        : shown.startsWith('every x except ') ? bits(x => !general(shown.slice(15))(x))
        : / x /.test(shown) ? bits(range(shown)) : bits(general(shown));
      assert.strictEqual(got, want, `level ${fn} ${op} ${text}: ${shown}`);
    }
  });
}
// Shading follows the inequality right up to an asymptote, even where the graph is off the picture.
assert(satisfies('tan', PI / 2 - 0.01, '>', Math.sqrt(3)) && !satisfies('tan', PI / 2, '>', 0) && !satisfies('tan', -PI / 2, '<', 0));
assert(satisfies('sin', PI / 2, '>', 0.5) && !satisfies('cos', PI / 2, '>', 0.5));
assert(ROUND_SPECS.length >= 8);
for (const r of ROUND_SPECS) {
  // Picks are degrees on the circle, 0 to 359.
  const want = Array.from({ length: 360 }, (_, d) => d).filter(d => close(FN[r.fn](d * PI / 180), r.a));
  assert(want.length, r.prompt);
  const [, fn, a] = r.prompt.match(/(sin|cos|tan) x = (.+?)\.$/);
  assert.deepStrictEqual([fn, close(value(a), r.a)], [r.fn, true], r.prompt);
  assert(checkPicks(r, want).ok, r.prompt);
  assert(!checkPicks(r, want.slice(1)).ok && !checkPicks(r, []).ok, r.prompt);
  assert(!checkPicks(r, [...want, [0, 30, 60].find(d => !want.includes(d))]).ok, r.prompt);
}
console.log('equation widgets ok');
