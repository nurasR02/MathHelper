const assert = require('node:assert');
const { rng } = require('../assets/trig.js');
const { generators, makeQuiz } = require('../assets/inverse_trig.js');

const near = (x, y) => Math.abs(x - y) < 1e-9;
// Reads the text a student sees ("−√3/2", "5π/6") back into a number.
const num = s => Function('return ' + s.replace(/−/g, '-').replace(/(\d)([π√])/g, '$1*$2')
  .replace(/√(\d)/g, 'Math.sqrt($1)').replace(/π/g, 'Math.PI'))();
const ARC = { arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan };

// The inverse value is the one angle in the principal range with the given sin, cos or tan.
function principal(arc, angle, x, label) {
  const [lo, hi] = arc === 'arccos' ? [0, Math.PI] : [-Math.PI / 2, Math.PI / 2];
  assert(angle >= lo - 1e-9 && angle <= hi + 1e-9, label + ' outside the range of ' + arc);
  if (arc === 'arctan') assert(Math.abs(Math.abs(angle) - Math.PI / 2) > 0.1, label);
  const f = { arcsin: Math.sin, arccos: Math.cos, arctan: Math.tan }[arc];
  assert(near(f(angle), x), label + ' wrong key');
}

const seen = new Set();
const checks = {
  exact(q, label) {
    const [, arc, x] = q.prompt.match(/^Find (arcsin|arccos|arctan)\((.+)\)\.$/);
    principal(arc, q.value[q.answer], num(x), label);
    seen.add('exact ' + arc);
  },
  compose(q, label) {
    const [, arc, fn, theta] = q.prompt.match(/^Find (arcsin|arccos|arctan)\((sin|cos|tan)\((.+)\)\)\.$/);
    assert.strictEqual('arc' + fn, arc, label);
    const t = num(theta);
    if (fn === 'tan') assert(Math.abs(Math.cos(t)) > 0.1, label + ' tan is not defined there');
    principal(arc, q.value[q.answer], Math[fn](t), label);
    seen.add('compose ' + arc);
    if (!near(t, q.value[q.answer])) seen.add('outside ' + arc);
  },
  triangle(q, label) {
    const [, fn, arc, x] = q.prompt.match(/^Find (sin|cos|tan)\((arcsin|arccos|arctan)\((.+)\)\)\.$/);
    assert.notStrictEqual('arc' + fn, arc, label + ' trivial question');
    assert(near(q.value[q.answer], Math[fn](ARC[arc](num(x)))), label + ' wrong key');
    // The sign claim names an interval that really holds θ and fixes the sign of fn there.
    const step = q.solution.find(l => l.includes('so θ is in'));
    assert(step, label + ' no sign step');
    const [, lo, hi, f, sign] = step.match(/so θ is in \((.+), (.+)\), where (sin|cos|tan) is (positive|negative)\.$/);
    const theta = ARC[arc](num(x)), a = num(lo), b = num(hi);
    assert(theta > a && theta < b, label + ' θ outside ' + step);
    assert.strictEqual(f, fn, label);
    for (let i = 1; i < 20; i++) {
      assert.strictEqual(Math[fn](a + (b - a) * i / 20) > 0 ? 'positive' : 'negative', sign, label + ' ' + step);
    }
    // Sides of the reference triangle, named for the acute angle.
    const [opp, adj, hyp] = q.solution.join(' ').match(/opposite (\d+), adjacent (\d+), hypotenuse (\d+)/).slice(1).map(Number);
    assert(near(opp * opp + adj * adj, hyp * hyp), label);
    const ratio = { arcsin: opp / hyp, arccos: adj / hyp, arctan: opp / adj }[arc];
    assert(near(ratio, Math.abs(num(x))), label + ' sides do not match x');
    seen.add(`${fn} ${arc}`);
  },
};

function common(q, label) {
  assert.strictEqual(q.options.length, 4, label);
  assert.strictEqual(q.value.length, 4, label);
  assert.strictEqual(new Set(q.options).size, 4, label + ' repeated option ' + q.options);
  q.options.forEach((o, i) => assert(near(num(o), q.value[i]), label + ' option text ' + o));
  q.value.forEach((v, i) => q.value.slice(i + 1).forEach(w => assert(!near(v, w), label + ' equal values ' + q.options)));
  assert([0, 1, 2, 3].includes(q.answer), label);
  const text = [q.prompt, ...q.options, ...q.solution].join(' ');
  assert(!/NaN|Infinity|undefined|null/.test(text), label + ' ' + text);
  assert(q.solution.at(-1).endsWith(` = ${q.options[q.answer]}.`), label + ' solution ' + q.solution.at(-1));
}

assert.deepStrictEqual(Object.keys(generators), ['exact', 'compose', 'triangle']);
for (let seed = 1; seed <= 500; seed++) {
  for (const [name, make] of Object.entries(generators)) {
    const q = make(rng(seed)), label = `${name} seed ${seed}`;
    common(q, label);
    checks[name](q, label);
  }
  const quiz = makeQuiz(rng(seed));
  assert.strictEqual(quiz.length, 5);
  quiz.forEach((q, i) => {
    const label = `quiz seed ${seed} #${i}`;
    common(q, label);
    const name = /\((sin|cos|tan)\(/.test(q.prompt) ? 'compose' : /^Find arc/.test(q.prompt) ? 'exact' : 'triangle';
    checks[name](q, label);
  });
  assert.strictEqual(new Set(quiz.map(q => q.prompt)).size, 5, 'repeated quiz question ' + seed);
}
for (const arc of Object.keys(ARC)) {
  for (const k of ['exact', 'compose', 'outside']) assert(seen.has(`${k} ${arc}`), `never asked ${k} ${arc}`);
}
assert.strictEqual([...seen].filter(k => /^(sin|cos|tan) /.test(k)).length, 6, 'missing triangle case');

// Plain <script> in a browser, after trig.js.
const page = {};
page.window = page;
const vm = require('node:vm');
vm.createContext(page);
for (const f of ['trig.js', 'inverse_trig.js']) vm.runInContext(require('node:fs').readFileSync(`${__dirname}/../assets/${f}`, 'utf8'), page);
assert(page.inverseTrig.generators.exact && page.inverseTrig.makeQuiz);

console.log('inverse trig: all checks passed');

// Lesson widget readout.
const { inverseValues } = require('../assets/widgets.js');
assert.deepStrictEqual(inverseValues(0.5), { asin: '0.524 rad (30.0°)', acos: '1.047 rad (60.0°)' });
assert.deepStrictEqual(inverseValues(-1), { asin: '−1.571 rad (−90.0°)', acos: '3.142 rad (180.0°)' });
assert.deepStrictEqual(inverseValues(0), { asin: '0.000 rad (0.0°)', acos: '1.571 rad (90.0°)' });
console.log('inverse widget readouts ok');

// Mirror readout and angle game.
const { mirrorValues, ROUNDS, checkAngle } = require('../assets/widgets.js');
assert.deepStrictEqual(mirrorValues(90), { sin: '(1.571, 1.000)', arcsin: '(1.000, 1.571)' });
assert.deepStrictEqual(mirrorValues(-30), { sin: '(−0.524, −0.500)', arcsin: '(−0.500, −0.524)' });
for (const r of ROUNDS.inverse) {
  const [, arc, x] = r.prompt.match(/θ = (arcsin|arccos|arctan)\((.+)\)\.$/);
  principal(arc, r.deg * Math.PI / 180, num(x), r.prompt);
  // Exactly one point on the circle is accepted.
  const right = [];
  for (let deg = -165; deg <= 180; deg += 15) if (checkAngle(r, deg).ok) right.push(deg);
  assert.deepStrictEqual(right, [r.deg], r.prompt);
}
const half = ROUNDS.inverse.find(r => r.prompt.includes('arcsin(1/2)'));
assert.match(checkAngle(half, 150).message, /right sin, but arcsin must be in/);
assert.match(checkAngle(half, 45).message, /sin θ is 0\.707/);
assert.match(checkAngle(ROUNDS.inverse.find(r => r.arc === 'arctan'), 90).message, /tan θ is undefined/);
console.log('mirror and angle game ok');
