const assert = require('node:assert');
const { at, points, minus, dot, span, value, run, browser, keyed } = require('./geo.js');
const set = require('../assets/angles.js');

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const size = a => Math.sqrt(dot(a, a));
const deg = x => x * 180 / Math.PI;
const normal = ([a, b, c]) => cross(minus(b, a), minus(c, a));
const toLine = (p, [a, b]) => size(cross(minus(p, a), minus(b, a))) / size(minus(b, a));
const toPlane = (p, plane) => Math.abs(dot(minus(p, plane[0]), normal(plane))) / size(normal(plane));
const lineAngle = (u, v) => deg(Math.acos(Math.min(1, Math.abs(dot(u, v)) / size(u) / size(v))));
const planeAngle = (u, n) => 90 - lineAngle(u, n);

// Regular square pyramid with base side s and height h.
const pyramid = (s, h) => ({ A: [0, 0, 0], B: [s, 0, 0], C: [s, s, 0], D: [0, s, 0], S: [s / 2, s / 2, h], O: [s / 2, s / 2, 0] });
const seen = new Set();
const same = (q, want, label) => {
  keyed(q, q.options.map(o => Math.abs(value(o) - want) < 1e-6), label);
  assert.strictEqual(new Set(q.options.map(o => value(o).toFixed(6))).size, 4, `${label} ${q.options}`);
};
run(set, ['angle', 'distance', 'coord'], (q, name, label) => {
  const p = q.prompt;
  let m;
  if (p.includes('pyramid')) {
    const [, s, h] = p.match(/side is (\S+) and the height is (\S+?)\./);
    const v = pyramid(value(s), value(h));
    const face = [v.S, v.B, v.C];
    if (p.includes('edge SA and the base')) same(q, planeAngle(minus(v.A, v.S), [0, 0, 1]), label);
    else if (p.includes('face SBC and the base')) same(q, lineAngle(normal(face), [0, 0, 1]), label);
    else { assert(p.includes('from the centre of the base to the face SBC'), p); same(q, toPlane(v.O, face), label); }
    seen.add('pyramid ' + name);
  } else if (p.includes('rectangular box')) {
    const [, a, b, c] = p.match(/AB = (\d+), AD = (\d+), AA₁ = (\d+)\./).map(Number);
    const pts = text => points(text).map(x => x.map((t, i) => t * [a, b, c][i]));
    let want;
    if ((m = p.match(/point (\S+) to the line (\S+)\.$/))) want = toLine(pts(m[1])[0], pts(m[2]));
    else if ((m = p.match(/point (\S+) to the plane \((.+)\)\.$/))) want = toPlane(pts(m[1])[0], pts(m[2]));
    else if ((m = p.match(/between the planes \((.+)\) and \((.+)\)\.$/))) {
      assert.strictEqual(size(cross(normal(pts(m[1])), normal(pts(m[2])))), 0, label);
      want = toPlane(pts(m[2])[0], pts(m[1]));
    } else {
      m = p.match(/between the lines (\S+) and (\S+)\.$/);
      const [x, y] = [pts(m[1]), pts(m[2])], n = cross(minus(x[1], x[0]), minus(y[1], y[0]));
      want = Math.abs(dot(minus(y[0], x[0]), n)) / size(n);
      assert(want > 0, label + ' not skew');
    }
    same(q, want, label);
    seen.add(m[0].replace(/[A-D]₁?/g, ''));
  } else if (p.includes('cube')) {
    if ((m = p.match(/between the lines (\S+) and (\S+)\.$/))) {
      same(q, lineAngle(minus(...points(m[1])), minus(...points(m[2]))), label);
      seen.add('cube lines');
    } else {
      m = p.match(/between the line (\S+) and the plane \((.+)\)\.$/);
      assert.strictEqual(span(points(m[2])), 2, label);
      same(q, planeAngle(minus(...points(m[1])), normal(points(m[2]))), label);
      seen.add('cube plane');
    }
  } else {
    const list = [...p.matchAll(/\(([^)]+)\)/g)].map(x => x[1].split(', ').map(t => Number(t.replace('−', '-'))));
    if (p.includes('distance AB')) { same(q, size(minus(...list)), label); seen.add('coord distance'); }
    else { same(q, Math.abs(dot(...list)) / size(list[0]) / size(list[1]), label); seen.add('coord cosine'); }
  }
});
assert(seen.size >= 10, [...seen].join(' | '));
assert(browser(['trig.js', 'parallel.js', 'axioms.js', 'perpendicular.js', 'angles.js']).angleSet.makeQuiz);

// Widget maths.
const w = require('../assets/angles_widgets.js');
const { LINES } = require('../assets/axioms.js');
for (const a of LINES) for (const b of LINES) {
  assert.strictEqual(w.between(a, b), Math.round(lineAngle(minus(...points(a)), minus(...points(b)))), a + b);
}
for (let x = -6; x <= 6; x += 0.5) {
  const r = w.foot(x), P = [...w.P, 0], X = [x, 0, 0];
  assert(Math.abs(r.length - size(minus(P, X))) < 1e-9);
  assert.strictEqual(r.angle, Math.round(lineAngle(minus(P, X), [1, 0, 0])));
  assert(x === w.P[0] ? r.angle === 90 : r.length > w.foot(w.P[0]).length);
}
let best = [9];
for (let t = 0; t <= 12; t++) for (let s = 0; s <= 12; s++) {
  const r = w.skew(t / 12, s / 12);
  const X = at('A₁').map((v, i) => v + (at('B')[i] - v) * t / 12), Y = at('B₁').map((v, i) => v + (at('C')[i] - v) * s / 12);
  assert(Math.abs(r.length - size(minus(X, Y))) < 1e-9);
  assert.strictEqual(r.common, t === 8 && s === 4);
  if (r.length < best[0]) best = [r.length, t, s];
}
assert.deepStrictEqual([best[1], best[2]], [8, 4]);
console.log('angles: all checks passed');
