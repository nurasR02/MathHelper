const assert = require('node:assert');
const { rng } = require('../assets/trig.js');
const { generators, makeQuiz } = require('../assets/probability.js');

// Brute force, independent of the generators' formulas.
const tuples = (items, k) => k ? tuples(items, k - 1).flatMap(t => items.map(x => [...t, x])) : [[]];
const range = n => Array.from({ length: n }, (_, i) => i);
const distinctTuples = (n, k) => tuples(range(n), k).filter(t => new Set(t).size === k);
const share = (space, hit) => space.filter(hit).length / space.length;
const value = s => {
  const m = s.match(/^(\d+)(?:\/(\d+))?$/);
  assert(m, 'not a value ' + s);
  if (m[2]) for (let d = 2; d <= +m[2]; d++) assert(+m[1] % d || +m[2] % d, 'not reduced ' + s);
  return m[1] / (m[2] || 1);
};
const DIE = range(6).map(i => i + 1);
const seen = new Set();
// [pattern, answer computed from the matched question]
const FORMS = [
  [/^How many different strings can be made using all the letters of ([A-Z]+)\?$/, ([, w]) => {
    let set = new Set(['']);
    const build = (left, made) => left.length ? [...left].forEach((c, i) => build(left.slice(0, i) + left.slice(i + 1), made + c)) : set.add(made);
    set = new Set();
    build(w, '');
    return set.size;
  }],
  [/^In how many ways can a team of (\d+) be chosen from (\d+) students\?$/, ([, k, n]) =>
    tuples(range(+n), +k).filter(t => t.every((x, i) => !i || x > t[i - 1])).length],
  [/^A class of (\d+) students elects (\d+) different officers: (.+)\. In how many ways\?$/, ([, n, k, roles]) => {
    assert.strictEqual(roles.split(', ').length, +k);
    return distinctTuples(+n, +k).length;
  }],
  [/^A code has (\d+) digits, each from 1 to (\d+); digits may repeat\. How many codes are there\?$/, ([, k, n]) => tuples(range(+n), +k).length],
  [/^Two fair dice are rolled\. Find the probability that the sum is (\d+)\.$/, ([, s]) => share(tuples(DIE, 2), ([a, b]) => a + b === +s)],
  [/^A bag holds (\d+) red and (\d+) blue balls\. Two are taken at once\. Find the probability that (both are red|the colours differ)\.$/, ([, r, b, what]) => {
    const balls = [...'R'.repeat(+r), ...'B'.repeat(+b)];
    return share(distinctTuples(balls.length, 2), ([i, j]) => what === 'both are red' ? balls[i] === 'R' && balls[j] === 'R' : balls[i] !== balls[j]);
  }],
  [/^A fair (coin|die) is (?:tossed|rolled) (\d+) times\. Find the probability of exactly (\d+) (heads|sixes)\.$/, ([, thing, n, k]) =>
    share(tuples(range(thing === 'coin' ? 2 : 6), +n), t => t.filter(x => x === 0).length === +k)],
  [/^Ann hits a target with probability (\S+), Bek with probability (\S+), independently\. Each shoots once\. Find the probability that (at least one hits|exactly one hits|both hit)\.$/, ([, p, q, what]) => {
    const a = value(p), b = value(q);
    return what === 'both hit' ? a * b : what === 'exactly one hits' ? a * (1 - b) + b * (1 - a) : 1 - (1 - a) * (1 - b);
  }],
  [/^A fair die is rolled once\. Given that the result is (even|odd|greater than \d), find the probability that it is (even|odd|greater than \d)\.$/, ([, given, want]) => {
    const test = s => s === 'even' ? x => x % 2 === 0 : s === 'odd' ? x => x % 2 === 1 : x => x > +s.at(-1);
    return share(DIE.filter(test(given)), test(want));
  }],
];
function check(q, name, label) {
  assert.strictEqual(q.options.length, 4, label);
  const values = q.options.map(value);
  assert.strictEqual(new Set(values).size, 4, `${label} equal options ${q.options}`);
  const form = FORMS.findIndex(([re]) => re.test(q.prompt));
  assert(form >= 0, label + ' ' + q.prompt);
  seen.add(form);
  const want = FORMS[form][1](q.prompt.match(FORMS[form][0]));
  assert.deepStrictEqual(values.map(v => Math.abs(v - want) < 1e-9), values.map((_, i) => i === q.answer), `${label} ${q.prompt} ${q.options} want ${want}`);
  if (name === 'count') assert(values.every(v => Number.isInteger(v) && v > 0), label);
  else assert(values.every(v => v >= 0 && v <= 1), `${label} ${q.options}`);
  assert(q.solution.length > 1 && q.solution.at(-1).endsWith(` ${q.options[q.answer]}.`), `${label} ${q.solution.at(-1)}`);
  assert(!/NaN|Infinity|undefined|null|\+ −/.test([q.prompt, ...q.options, ...q.solution].join(' ')), label);
}
assert.deepStrictEqual(Object.keys(generators), ['count', 'classical', 'compound']);
for (let seed = 1; seed <= 500; seed++) {
  for (const [name, make] of Object.entries(generators)) check(make(rng(seed)), name, `${name} seed ${seed}`);
  const quiz = makeQuiz(rng(seed));
  assert.strictEqual(quiz.length, 5);
  quiz.forEach((q, i) => check(q, /^(How|In|A class|A code)/.test(q.prompt) ? 'count' : 'p', `quiz ${seed} #${i}`));
  assert.strictEqual(new Set(quiz.map(q => q.prompt)).size, 5);
}
assert.strictEqual(seen.size, FORMS.length, 'some form never asked');
console.log('probability: all checks passed');

// Lesson widgets.
const w = require('../assets/probability_widgets.js');
for (let n = 0; n <= 8; n++) for (let k = 0; k <= n; k++) {
  assert.strictEqual(w.choose(n, k), [...Array(2 ** n).keys()].filter(m => m.toString(2).split('1').length - 1 === k).length);
}
for (const word of w.WORDS) assert.strictEqual(w.arrangements(word), FORMS[0][1]([0, word]), word);
for (let r = 1; r <= 4; r++) for (let b = 1; b <= 4; b++) for (const back of [true, false]) {
  const balls = [...'R'.repeat(r), ...'B'.repeat(b)];
  const space = back ? tuples(range(r + b), 2) : distinctTuples(r + b, 2);
  const leaves = w.tree(r, b, back);
  assert.deepStrictEqual(leaves.map(l => l.path), ['RR', 'RB', 'BR', 'BB']);
  for (const leaf of leaves) {
    const [n, d] = leaf.p;
    assert(Math.abs(n / d - share(space, t => t.map(i => balls[i]).join('') === leaf.path)) < 1e-12, `${r}${b}${back} ${leaf.path}`);
  }
}
for (const e of w.EXPERIMENTS) {
  const rand = rng(7), n = 40000;
  let hits = 0;
  for (let i = 0; i < n; i++) hits += e.trial(rand) ? 1 : 0;
  assert(Math.abs(hits / n - e.p[0] / e.p[1]) < 0.015, `${e.name} ${hits / n}`);
}
console.log('probability widgets ok');
