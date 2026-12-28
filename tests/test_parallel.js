const assert = require('node:assert');
const fs = require('node:fs');
const { rng } = require('../assets/trig.js');
const { generators, makeQuiz } = require('../assets/parallel.js');

// Coordinates and vector tests of our own; everything is read from the text a student sees.
const at = name => {
  const [x, y] = { A: [0, 0], B: [1, 0], C: [1, 1], D: [0, 1] }[name[0]];
  return [x, y, name.length > 1 ? 1 : 0];
};
const points = text => text.match(/[A-D]₁?/g).map(at);
const minus = (a, b) => a.map((v, i) => v - b[i]);
// Rank of a set of vectors, by Gaussian elimination.
function rank(vectors) {
  const m = vectors.map(v => [...v]);
  let r = 0;
  for (let c = 0; c < 3; c++) {
    const p = m.findIndex((row, i) => i >= r && Math.abs(row[c]) > 1e-9);
    if (p < 0) continue;
    [m[r], m[p]] = [m[p], m[r]];
    for (let i = r + 1; i < m.length; i++) {
      const f = m[i][c] / m[r][c];
      m[i] = m[i].map((v, k) => v - f * m[r][k]);
    }
    r++;
  }
  return r;
}
const span = ps => rank(ps.slice(1).map(p => minus(p, ps[0])));
function lines(a, b) {
  const [p, q] = points(a), [r, s] = points(b);
  if (rank([minus(q, p), minus(s, r)]) < 2) return span([p, q, r]) < 2 ? 'same' : 'parallel';
  return span([p, q, r, s]) === 3 ? 'skew' : 'intersecting';
}
function lineToPlane(line, plane) {
  const [p, q] = points(line), base = points(plane);
  assert.strictEqual(span(base), 2, 'not a plane ' + plane);
  const dir = rank([minus(base[1], base[0]), minus(base[2], base[0]), minus(q, p)]);
  if (dir === 3) return 'crosses';
  return span([...base, p]) === 2 ? 'in' : 'parallel';
}
function planes(a, b) {
  const p = points(a), q = points(b);
  if (rank([...p.slice(1).map(x => minus(x, p[0])), ...q.slice(1).map(x => minus(x, q[0]))]) === 3) return 'crosses';
  return span([...p, q[0]]) === 2 ? 'same' : 'parallel';
}
// Corner count of the cut: the extreme points of everything the plane meets on the twelve edges.
const corner = 'A B C D A₁ B₁ C₁ D₁'.split(' ').map(at);
function corners(three) {
  const [p, q, r] = three, u = minus(q, p), v = minus(r, p);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  assert(rank([u, v]) === 2, 'collinear points');
  const side = x => minus(x, p).reduce((s, c, i) => s + c * n[i], 0);
  const found = new Set();
  for (const a of corner) {
    for (const b of corner) {
      if (minus(a, b).filter(Boolean).length !== 1) continue;
      const s = side(a), t = side(b);
      if (Math.abs(s) < 1e-9) found.add(String(a));
      else if (s * t < -1e-9) found.add(String(a.map((c, i) => +(c + (b[i] - c) * s / (s - t)).toFixed(6))));
    }
  }
  return found;
}
const COUNT = { triangle: 3, quadrilateral: 4, pentagon: 5, hexagon: 6 };

// Exactly the keyed option is right.
const keyed = (q, right, label) => assert.deepStrictEqual(right.map((r, i) => r ? i : -1).filter(i => i >= 0), [q.answer],
  `${label} ${q.prompt} ${q.options}`);
const seen = new Set();
const checks = {
  lines(q, label) {
    const [, verb, base] = q.prompt.match(/which line (is skew to|is parallel to|intersects) the line (.+)\?$/);
    const want = { 'is skew to': 'skew', 'is parallel to': 'parallel', intersects: 'intersecting' }[verb];
    keyed(q, q.options.map(o => lines(base, o) === want), label);
    assert(q.options.every(o => lines(base, o) !== 'same'), label);
    seen.add(want);
  },
  planes(q, label) {
    const [, what, plane] = q.prompt.match(/which (line|plane) is parallel to the plane \((.+)\)\?$/);
    if (what === 'line') keyed(q, q.options.map(o => lineToPlane(o, plane) === 'parallel'), label);
    else {
      keyed(q, q.options.map(o => planes(plane, o) === 'parallel'), label);
      q.options.forEach((a, i) => q.options.forEach((b, j) => i < j && assert(planes(a, b) !== 'same', `${label} same plane ${a} ${b}`)));
      // The reason must really be parallel pairs.
      const pairs = [...q.solution[0].matchAll(/(\S+) ∥ ([A-D₁]+)/g)];
      assert(pairs.length === 2 && pairs.every(([, a, b]) => lines(a, b) === 'parallel'), `${label} ${q.solution[0]}`);
      assert.strictEqual(lines(pairs[0][1], pairs[1][1]), 'intersecting', label);
    }
    seen.add(what);
  },
  section(q, label) {
    const [, list] = q.prompt.match(/passes through (.+)\. What shape/);
    const three = list.split(/, | and /).map(t => {
      const ps = points(t);
      return t.startsWith('the vertex') ? ps[0] : ps[0].map((c, i) => (c + ps[1][i]) / 2);
    });
    keyed(q, q.options.map(o => COUNT[o] === corners(three).size), label);
    // The points named in the solution are exactly where the plane meets the edges.
    const named = q.solution[1].split(': ')[1].replace(/\.$/, '').split('; ').map(t => {
      const ps = points(t);
      if (ps.length === 1) return ps[0];
      const part = t.match(/, (\d+)\/(\d+) of the way from/);
      const k = part ? part[1] / part[2] : 0.5;
      assert(part || t.startsWith('the midpoint of'), `${label} ${t}`);
      return ps[0].map((c, i) => +(c + (ps[1][i] - c) * k).toFixed(6));
    });
    assert.deepStrictEqual(named.map(String).sort(), [...corners(three)].sort(), `${label} ${q.solution[1]}`);
    seen.add(q.options[q.answer]);
  },
};
const kind = q => q.prompt.includes('cross-section') ? 'section' : q.prompt.includes('to the plane') ? 'planes' : 'lines';
function check(q, label) {
  assert.strictEqual(q.options.length, 4, label);
  assert.strictEqual(new Set(q.options).size, 4, label + ' ' + q.options);
  // The same line or plane under two names would be two right answers.
  assert.strictEqual(new Set(q.options.map(o => (o.match(/[A-D]₁?/g) || [o]).sort().join())).size, 4, label + ' ' + q.options);
  const text = [q.prompt, ...q.options, ...q.solution].join(' ');
  assert(!/NaN|undefined|null/.test(text), `${label} ${text}`);
  const answer = q.options[q.answer];
  assert(q.solution.at(-1).endsWith(` ${answer}.`), `${label} ${q.solution.at(-1)}`);
  checks[kind(q)](q, label);
}

assert.deepStrictEqual(Object.keys(generators), ['lines', 'planes', 'section']);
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
for (const k of ['skew', 'parallel', 'intersecting', 'line', 'plane', ...Object.keys(COUNT)]) assert(seen.has(k), 'never asked ' + k);
const page = {};
page.window = page;
const vm = require('node:vm');
vm.createContext(page);
for (const f of ['trig.js', 'parallel.js']) vm.runInContext(fs.readFileSync(`${__dirname}/../assets/${f}`, 'utf8'), page);
assert(page.parallelSet.generators.section && page.parallelSet.makeQuiz);
console.log('parallel: all checks passed');

// Lesson widgets.
const { SOLIDS, PLACES, project, edgeHidden, shapeName, cutCube } = require('../assets/solids.js');
const { relate, EDGES } = require('../assets/parallel.js');
for (const a of EDGES) for (const b of EDGES) if (a !== b) assert.strictEqual(relate(a, b).kind, lines(a, b), `${a} ${b} ${relate(a, b).why}`);
// Seen from the front, right and above, exactly the three edges at D are hidden.
assert.deepStrictEqual(EDGES.filter(e => edgeHidden(SOLIDS.cube, e, -0.45, 0.4)).sort(), ['AD', 'CD', 'DD₁'].sort());
for (const solid of Object.values(SOLIDS)) {
  for (let yaw = 0; yaw < 6.3; yaw += 0.37) for (const pitch of [-1.4, -0.3, 0.4, 1.4]) {
    assert(solid.edges.filter(e => edgeHidden(solid, e, yaw, pitch)).length < solid.edges.length / 2 + 1);
    // Every turn keeps the drawing inside the 320 by 310 picture, labels included.
    for (const p of Object.values(solid.vertices)) {
      const q = project(p, yaw, pitch);
      assert(Math.abs(q.x) < 145 && Math.abs(q.y) < 140, `outside ${q.x} ${q.y}`);
    }
  }
}
const names = new Set();
PLACES.forEach((_, place) => {
  for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) for (let k = 1; k < 10; k++) {
    const { three, corners: found } = cutCube(place, [i / 10, j / 10, k / 10]);
    // The same count from our own cut, in unit-cube coordinates.
    assert.strictEqual(found.length, corners(three.map(p => p.map(v => (v + 1) / 2))).size, `place ${place} ${i} ${j} ${k}`);
    const { name } = shapeName(found);
    assert(name, `no name for ${found.length} corners`);
    names.add(`${place} ${name}`);
  }
});
assert(['0 triangle', '1 parallelogram', '2 pentagon', '3 hexagon'].every(n => names.has(n)), [...names].join());
console.log('parallel widgets ok');
