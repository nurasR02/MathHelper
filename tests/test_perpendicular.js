const assert = require('node:assert');
const { points, minus, dot, rank, span, value, run, browser, keyed } = require('./geo.js');
const set = require('../assets/perpendicular.js');

const seen = new Set();
run(set, ['plane', 'oblique', 'dihedral'], (q, name, label) => {
  if (name === 'plane') {
    const [, plane] = q.prompt.match(/plane \((.+?)\)/);
    const base = points(plane);
    assert.strictEqual(span(base), 2, label);
    const normal = line => {
      const [a, b] = points(line);
      return base.every(x => Math.abs(dot(minus(b, a), minus(x, base[0]))) < 1e-9);
    };
    keyed(q, q.options.map(normal), label);
    // The two lines named in the reason: inside the plane, intersecting, each at right angles.
    const [, r, s, t] = q.solution[0].match(/(\S+) ⟂ (\S+) and \S+ ⟂ (\S+),/);
    for (const l of [s, t]) {
      assert(points(l).every(x => span([...base, x]) === 2), `${label} ${l} not in plane`);
      const [a, b] = points(l), [c, d] = points(r);
      assert(Math.abs(dot(minus(b, a), minus(d, c))) < 1e-9, label);
    }
    assert.strictEqual(rank([s, t].map(l => minus(...points(l)))), 2, label);
    assert.strictEqual(span([...points(s), ...points(t)]), 2, label + ' skew');
  } else if (name === 'oblique') {
    const given = Object.fromEntries([...q.prompt.matchAll(/(PH|PA|HA) = (\d+)/g)].map(m => [m[1], +m[2]]));
    const [, ask] = q.prompt.match(/Find (PH|PA|HA)\./);
    const want = ask === 'PA' ? Math.hypot(given.PH, given.HA) : Math.sqrt(given.PA ** 2 - given[ask === 'PH' ? 'HA' : 'PH'] ** 2);
    keyed(q, q.options.map(o => Math.abs(value(o) - want) < 1e-9), label);
    assert.strictEqual(new Set(q.options.map(o => value(o).toFixed(9))).size, 4, label);
    seen.add(ask);
  } else {
    const [, h] = q.prompt.match(/plane of the other face is (\S+?),/), [, d] = q.prompt.match(/from the edge is (\S+?)\./);
    const want = Math.asin(Math.min(1, value(h) / value(d))) * 180 / Math.PI;
    keyed(q, q.options.map(o => Math.abs(value(o) - want) < 1e-6), label);
    seen.add(q.options[q.answer]);
  }
});
for (const k of ['PH', 'PA', 'HA', '30°', '45°', '60°', '90°']) assert(seen.has(k), 'never ' + k);
assert(browser(['trig.js', 'parallel.js', 'axioms.js', 'perpendicular.js']).perpendicularSet.makeQuiz);
assert.strictEqual(set.root(50), '5√2');
assert.strictEqual(set.root(0, 90), '0');
assert.strictEqual(set.root(3, 4), '√3/2');
assert.strictEqual(set.root(144, 25), '12/5');

// Widget maths.
const w = require('../assets/perpendicular_widgets.js');
const unit = v => v.map(x => x / Math.hypot(...v));
const angle = (a, b) => Math.acos(Math.min(1, Math.abs(dot(unit(a), unit(b))))) * 180 / Math.PI;
const tan = d => Math.tan(d * Math.PI / 180);
for (let a = -60; a <= 60; a += 5) for (let b = -60; b <= 60; b += 5) {
  const r = w.tilt(a, b), d = [tan(a), tan(b), 1];
  assert.strictEqual(r.a, Math.round(angle(d, [1, 0, 0])));
  assert.strictEqual(r.b, Math.round(angle(d, [0, 1, 0])));
  assert.strictEqual(r.perpendicular, a === 0 && b === 0);
}
for (let t = 0; t <= 180; t += 5) {
  const r = w.three(t), line = [Math.cos(t * Math.PI / 180), Math.sin(t * Math.PI / 180), 0];
  const [p, h, a] = w.PHA;
  assert(dot(minus(p, h), minus(a, h)) === 0 && p[0] === h[0] && p[1] === h[1]);
  assert.strictEqual(r.projection, Math.round(angle(line, minus(a, h))));
  assert.strictEqual(r.oblique, Math.round(angle(line, minus(a, p))));
  assert.strictEqual(r.projection === 90, r.oblique === 90);
}
console.log('perpendicular: all checks passed');
