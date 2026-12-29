const assert = require('node:assert');
const { rng, generators, makeQuiz, wavePath } = require('../assets/trig.js');

const near = (x, y) => Math.abs(x - y) < 1e-9;
// Reads the text a student sees ("−√3/2", "2π/3") back into a number.
const num = s => Function('return ' + s.replace(/−/g, '-').replace(/(\d)([π√])/g, '$1*$2')
  .replace(/√(\d)/g, 'Math.sqrt($1)').replace(/π/g, 'Math.PI'))();
// Reads "y = −2 cos(x/2) + 1" back into its parameters.
function formula(s) {
  const m = s.match(/y = (−?)(\(1\/2\)|\d*) ?(sin|cos)\((−?)(\d*)x(\/2)?(?: ([+−]) ([\dπ/]+))?\)(?: ([+−]) (\d+))?/);
  assert(m, 'unreadable formula: ' + s);
  return {
    a: (m[1] ? -1 : 1) * (m[2] === '(1/2)' ? 0.5 : Number(m[2] || 1)), fn: m[3],
    b: (m[4] ? -1 : 1) * Number(m[5] || 1) / (m[6] ? 2 : 1),
    c: (m[7] === '−' ? -1 : 1) * (m[8] ? num(m[8]) : 0), d: (m[9] === '−' ? -1 : 1) * Number(m[10] || 0),
  };
}
const curve = ({ fn, a, b, c, d }) => x => a * Math[fn](b * x + c) + d;
const distance = (f, g) => {
  let max = 0;
  for (let i = 0; i <= 720; i++) {
    const x = -2 * Math.PI + i * Math.PI / 180;
    max = Math.max(max, Math.abs(f(x) - g(x)));
  }
  return max;
};

function common(q, label) {
  assert.strictEqual(q.options.length, 4, label);
  assert.strictEqual(q.value.length, 4, label);
  assert.strictEqual(new Set(q.options).size, 4, label + ' repeated option ' + q.options);
  q.value.forEach((v, i) => {
    assert(Number.isFinite(v), label);
    q.value.slice(i + 1).forEach(w => assert(!near(v, w), label + ' equal values ' + q.options));
  });
  assert([0, 1, 2, 3].includes(q.answer), label);
  assert(q.solution.length > 0, label);
  const text = [q.prompt, q.figure || '', ...q.options, ...q.solution].join(' ');
  assert(!/NaN|Infinity|undefined|null/.test(text), label + ' ' + text);
}

const checks = {
  exact(q, label) {
    assert(['sin', 'cos', 'tan'].includes(q.fn), label);
    assert(!(q.fn === 'tan' && q.deg % 180 === 90), label + ' tan is not defined there');
    const [, fn, angle] = q.prompt.match(/(sin|cos|tan)\((.+?)\)/);
    assert.strictEqual(fn, q.fn, label);
    assert(near(angle.endsWith('°') ? num(angle.slice(0, -1)) * Math.PI / 180 : num(angle), q.deg * Math.PI / 180), label + ' ' + q.prompt);
    assert(q.solution.at(-1).endsWith(`= ${q.options[q.answer]}.`), label);
    assert((q.figure || q.solutionFigure).startsWith('<svg'), label);
    // What each hint claims must be true of the option it answers.
    q.hints.forEach((h, i) => {
      if (i === q.answer) return;
      const v = q.value[i], t = q.deg * Math.PI / 180, right = Math[q.fn](t), size = f => near(Math.abs(v), Math.abs(f(t)));
      if (/sign/.test(h)) assert(near(v, -right), label + h);
      if (/looks like cos/.test(h)) assert(q.fn === 'sin' && size(Math.cos), label + h);
      if (/looks like sin/.test(h)) assert(q.fn === 'cos' && size(Math.sin), label + h);
      if (/alone/.test(h)) assert(q.fn === 'tan' && (size(Math.sin) || size(Math.cos)), label + h);
      if (/upside down/.test(h)) assert(q.fn === 'tan' && near(Math.abs(v * right), 1), label + h);
      if (/never/.test(h)) assert(q.fn !== 'tan' && Math.abs(v) > 1, label + h);
      if (/is 0 only/.test(h)) assert(v === 0, label + h);
      if (/only at the/.test(h)) assert(q.fn !== 'tan' && Math.abs(v) === 1, label + h);
      if (/lands on an axis/.test(h)) assert(q.deg % 90 === 0, label + h);
    });
    assert(near(q.value[q.answer], Math[q.fn](q.deg * Math.PI / 180)), label + ' wrong key');
    q.options.forEach((o, i) => assert(near(num(o), q.value[i]), label + ' option text ' + o));
  },
  period(q, label) {
    const f = formula(q.prompt);
    assert.strictEqual(f.a, q.a, label);
    assert.strictEqual(f.b, q.b, label);
    const key = q.options[q.answer];
    assert(q.solution.at(-1).includes(key), label);
    if (q.ask === 'range') {
      const ends = o => o.match(/^\[(.+), (.+)\]$/).slice(1).map(num), ys = Array.from({ length: 7201 }, (_, i) => curve(f)(i * Math.PI / 1800));
      const [lo, hi] = ends(key);
      assert(Math.abs(Math.min(...ys) - lo) < 1e-3 && Math.abs(Math.max(...ys) - hi) < 1e-3, label + ' wrong range');
      q.options.forEach((o, i) => { const [p, r] = ends(o); assert(p < r, label + o); if (i !== q.answer) assert(p !== lo || r !== hi, label); });
      return;
    }
    if (q.ask === 'shift') {
      // Moving the plain graph by the keyed amount gives the new graph; by any other option it does not.
      const [from, to] = q.prompt.match(/y = [^?]*?\)/g).map(formula);
      q.options.forEach((o, i) => {
        const s = num(o.split(' ')[0]) * (o.endsWith('left') ? 1 : -1);
        assert.strictEqual(distance(x => curve(from)(x + s), curve(to)) < 1e-9, i === q.answer, label + ' ' + o);
      });
      return;
    }
    assert(['period', 'amplitude'].includes(q.ask), label);
    assert(q.prompt.includes(q.ask), label);
    const want = q.ask === 'period' ? 2 * Math.PI / Math.abs(q.b) : Math.abs(q.a);
    assert(near(q.value[q.answer], want), label + ' wrong key');
    q.options.forEach((o, i) => assert(near(num(o), q.value[i]), label + ' option text ' + o));
  },
  match(q, label) {
    assert.strictEqual(q.value[q.answer], 0, label);
    q.value.forEach((v, i) => { if (i !== q.answer) assert(v > 0.5, label); });
    const right = curve(formula(q.options[q.answer]));
    q.options.forEach((o, i) =>
      assert(near(distance(curve(formula(o)), right), q.value[i]), label + ' option text ' + o));
    const { a, b, c, d } = q.curve;
    assert(distance(x => a * Math.sin(b * x + c) + d, right) < 1e-9, label + ' drawn curve');
    assert(q.figure.startsWith('<svg'), label);
    // The curve on screen: map its pixels back to x, y and compare with the keyed formula.
    const points = [...q.figure.match(/d="(M[^"]*)" stroke="#2b6cb0"/)[1].matchAll(/([\d.-]+),([\d.-]+)/g)];
    assert(points.length > 200, label);
    assert.strictEqual(Number(points[0][1]), 0, label);
    assert.strictEqual(Number(points[points.length - 1][1]), 400, label);
    for (const [, px, py] of points) {
      const x = -2 * Math.PI + 4 * Math.PI * px / 400, y = 6 - 12 * py / 240;
      assert(Math.abs(y - right(x)) < 0.01, label + ' plotted graph differs from the key');
    }
  },
};

assert.deepStrictEqual(Object.keys(generators), ['exact', 'period', 'match']);
for (const make of Object.values(generators)) assert.deepStrictEqual(make.levels, ['basic', 'medium', 'hard']);
const seen = new Set();
for (let seed = 1; seed <= 500; seed++) {
  for (const [name, make] of Object.entries(generators)) for (const level of make.levels) {
    const q = make(rng(seed), level), label = `${name} ${level} seed ${seed} `;
    common(q, label);
    // A hint for every wrong option, none for the right one, and no hint gives the answer away.
    q.hints.forEach((h, i) => assert.strictEqual(!!h, i !== q.answer, label + 'hint ' + i));
    q.hints.forEach(h => h && assert(!h.includes(q.options[q.answer]) || q.options[q.answer].length < 3, label + h));
    if (name === 'exact') assert(level === 'basic' ? q.deg >= 0 && q.deg <= 90 : level === 'medium' ? q.deg >= 0 && q.deg < 360 : q.deg < 0 || q.deg > 360, label);
    if (level === 'basic' && name !== 'exact') assert(formula(name === 'period' ? q.prompt : q.options[q.answer]).d === 0, label);
    checks[name](q, label);
    seen.add(q.fn).add(q.ask);
  }
  const quiz = makeQuiz(rng(seed));
  assert.strictEqual(quiz.length, 5);
  quiz.forEach((q, i) => common(q, `quiz seed ${seed} #${i}`));
  assert.strictEqual(new Set(quiz.map(q => q.prompt + q.figure)).size, 5, 'repeated quiz question ' + seed);
}
for (const k of ['sin', 'cos', 'tan', 'period', 'amplitude', 'range', 'shift']) assert(seen.has(k), 'never asked ' + k);

const r = rng(7), first = [r(), r(), r()], again = rng(7);
assert.deepStrictEqual([again(), again(), again()], first);
assert(first.every(x => x >= 0 && x < 1));

// y = 0 runs along the middle; x spans the full width; 6 is the top edge.
assert.match(wavePath(0, 1, 0, 0, 400, 240), /^M0,120 L.* L400,120$/);
assert.match(wavePath(0, 1, 0, 6, 400, 240), /^M0,0 /);

// Plain <script> in a browser: no `module`, names land on the page.
const page = {};
page.window = page;
require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname + '/../assets/trig.js', 'utf8'), page);
for (const k of ['rng', 'generators', 'makeQuiz', 'wavePath']) assert(page[k], 'browser global ' + k);

console.log('trig: all checks passed');

// Lesson widget readouts.
const { circleValues, waveFacts } = require('../assets/widgets.js');
assert.strictEqual(circleValues(90).tan, 'undefined');
assert.strictEqual(circleValues(270).tan, 'undefined');
assert.deepStrictEqual(circleValues(180), { sin: '0.000', cos: '−1.000', tan: '0.000' });
assert.deepStrictEqual(waveFacts(-2, 0.5, 2, 1), { amplitude: '2', period: '4π', shift: '2π/3 left', range: '[−1, 3]' });
assert.deepStrictEqual(waveFacts(3, 2, -2, -1), { amplitude: '3', period: 'π', shift: 'π/6 right', range: '[−4, 2]' });
console.log('widget readouts ok');

// Lesson widget interactions.
const { angleAt, traceText, ROUNDS, checkAngle } = require('../assets/widgets.js');
const { toView } = require('../assets/interact.js');
for (let deg = 0; deg < 360; deg += 5) {
  const t = deg * Math.PI / 180;
  assert(Math.abs(angleAt(Math.cos(t), -Math.sin(t)) - deg) < 1e-9, 'angleAt ' + deg);
}
assert.strictEqual(traceText(30), 'θ = 30° (0.524 rad) · sin θ = 0.500');
assert.strictEqual(traceText(360), 'θ = 360° (6.283 rad) · sin θ = 0.000');
for (const r of ROUNDS.radians) {
  assert(near(num(r.prompt.match(/θ = (.+)\.$/)[1]) * 180 / Math.PI, r.deg), r.prompt);
  // The point only reports 0..359 or its negative; both name the same place.
  assert(checkAngle(r, (r.deg + 360) % 360).ok && checkAngle(r, r.deg).ok, r.prompt);
  assert(!checkAngle(r, r.deg + 15).ok, r.prompt);
}
// A 400×200 viewBox drawn in an 800×800 box is centred with bars above and below.
assert.deepStrictEqual(toView({ left: 10, top: 20, width: 800, height: 800 }, { x: -200, y: -100, width: 400, height: 200 }, 410, 420), [0, 0]);
// A positive target keeps the positive name of the point.
assert.match(checkAngle(ROUNDS.radians.find(r => r.deg === 30), 225).message, /225° = 5π\/4/);
assert.match(checkAngle(ROUNDS.radians.find(r => r.deg === -30), 225).message, /−135° = −3π\/4/);
console.log('trig widget interactions ok');
assert.strictEqual(checkAngle(ROUNDS.radians.find(r => r.deg === -30), -30).message, '✓ Correct: −π/6 = −30°.');

// Lesson discovery widgets.
const { arcText, shiftFits, shiftText, lineText, wallText, verdict } = require('../assets/trig_widgets.js');
assert.match(arcText(180), /3\.14/);
assert.match(arcText(57), /about 1 radius/);
assert(!/about 1 radius/.test(arcText(60)));
// k counts steps of π/6. Compare with a direct look at the graphs.
for (const [fn, target, dir] of [['sin', 'cos', 'left'], ['sin', 'sin', 'right'], ['tan', 'tan', 'right']]) {
  for (let k = 0; k <= 12; k++) {
    const s = (dir === 'left' ? 1 : -1) * k * Math.PI / 6;
    const same = [0.1, 0.5, 1.1, 2.3, 4].every(x => near(Math[fn](x + s), Math[target](x)));
    assert.strictEqual(shiftFits(fn, target, dir, k), same, [fn, target, k].join(' '));
  }
}
assert.match(shiftText('sin', 'cos', 'left', 3), /^Slid π\/2 to the left\. ✓/);
assert.match(lineText(1.2), /misses/);
assert.match(lineText(-1), /touches/);
assert.match(lineText(0.3), /crosses/);
assert.match(wallText(45), /1\.000/);
assert.strictEqual(verdict('', 'π/2'), 'Answer: π/2.');
assert.strictEqual(verdict('π', 'π/2'), 'You guessed: π. Answer: π/2.');
assert.strictEqual(verdict('π/2', 'π/2'), '✓ Your guess was right: π/2.');
console.log('discovery widgets ok');
