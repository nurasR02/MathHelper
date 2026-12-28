// Cube geometry and question generators for parallel lines and planes. Load after trig.js; also require()-able.
(function () {
  const { tools } = typeof module === 'object' ? require('./trig.js') : window;
  const { pick, shuffle, pack, quizOf } = tools;

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const along = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const zero = v => v.every(x => Math.abs(x) < 1e-9);

  // ABCDA₁B₁C₁D₁ with edge 2, so that midpoints have whole coordinates.
  const CUBE = { A: [0, 0, 0], B: [2, 0, 0], C: [2, 2, 0], D: [0, 2, 0], 'A₁': [0, 0, 2], 'B₁': [2, 0, 2], 'C₁': [2, 2, 2], 'D₁': [0, 2, 2] };
  const names = text => text.match(/[A-D]₁?/g);
  const EDGES = 'AB BC CD AD A₁B₁ B₁C₁ C₁D₁ A₁D₁ AA₁ BB₁ CC₁ DD₁'.split(' ');
  const DIAGONALS = 'AC BD A₁C₁ B₁D₁ AB₁ A₁B BC₁ B₁C CD₁ C₁D AD₁ A₁D'.split(' ');
  const FACES = 'ABCD A₁B₁C₁D₁ ABB₁A₁ BCC₁B₁ CDD₁C₁ DAA₁D₁'.split(' ');
  const TRIANGLES = 'A₁BD CB₁D₁ AB₁C A₁C₁D BA₁C₁ ACD₁ B₁AD₁ C₁BD'.split(' ');
  const DIAGONAL_PLANES = 'ABC₁D₁ CDA₁B₁ ADC₁B₁ BCD₁A₁ ACC₁A₁ BDD₁B₁'.split(' ');

  const normal = plane => {
    const [a, b, c] = names(plane).map(n => CUBE[n]);
    return cross(sub(b, a), sub(c, a));
  };
  const onPlane = (point, plane) => dot(normal(plane), sub(point, CUBE[names(plane)[0]])) === 0;
  const ends = line => names(line).map(n => CUBE[n]);

  // How two lines, each through two vertices of the cube, lie in space, and why.
  function relate(first, second) {
    const [a, b] = ends(first), [c, d] = ends(second);
    const u = sub(b, a), v = sub(d, c), n = cross(u, v);
    const shared = names(first).find(p => names(second).includes(p));
    const face = FACES.find(f => [...names(first), ...names(second)].every(p => names(f).includes(p)));
    if (zero(n)) {
      return { kind: 'parallel', why: face ? `They lie in one face, ${face}, and never meet.`
        : `They lie in one plane, ${DIAGONAL_PLANES.find(f => [a, b, c, d].every(p => onPlane(p, f)))}, and never meet.` };
    }
    if (dot(n, sub(c, a)) === 0) {
      return { kind: 'intersecting', why: shared ? `They share the point ${shared}.`
        : 'They lie in one plane and are not parallel, so they meet.' };
    }
    // One line lies in a face; the other crosses that plane at a vertex off the first line.
    for (const [p, q] of [[first, second], [second, first]]) {
      for (const f of FACES) {
        if (!ends(p).every(x => onPlane(x, f))) continue;
        const inside = names(q).filter(x => onPlane(CUBE[x], f));
        const [s, t] = ends(p);
        if (inside.length === 1 && !zero(cross(sub(t, s), sub(CUBE[inside[0]], s)))) {
          return { kind: 'skew', why: `${p} lies in the plane of face ${f}. ${q} meets that plane only at ${inside[0]}, which is not on ${p}.` };
        }
      }
    }
    return { kind: 'skew', why: `No plane contains all of ${[...names(first), ...names(second)].join(', ')}.` };
  }

  // 'parallel', 'in' the plane, or 'crosses' it.
  function lineToPlane(line, plane) {
    const [a, b] = ends(line);
    if (dot(normal(plane), sub(b, a)) !== 0) return 'crosses';
    return onPlane(a, plane) ? 'in' : 'parallel';
  }
  // 'parallel', the 'same' plane, or 'crosses'.
  function planeToPlane(p, q) {
    if (!zero(cross(normal(p), normal(q)))) return 'crosses';
    return onPlane(CUBE[names(q)[0]], p) ? 'same' : 'parallel';
  }

  // Corners, in order, of the cut of a convex solid by the plane through three points.
  function section(vertices, edges, [p, q, r]) {
    const n = cross(sub(q, p), sub(r, p));
    if (zero(n)) return [];
    const found = [];
    for (const [i, j] of edges) {
      const a = vertices[i], b = vertices[j], s = dot(n, sub(a, p)), t = dot(n, sub(b, p));
      const hits = [];
      if (Math.abs(s) < 1e-9) hits.push(a);
      if (Math.abs(t) < 1e-9) hits.push(b);
      if (s * t < 0 && !hits.length) hits.push(along(a, b, s / (s - t)));
      for (const h of hits) if (!found.some(f => zero(sub(f, h)))) found.push(h);
    }
    if (found.length < 3) return found;
    const mid = [0, 1, 2].map(k => found.reduce((sum, f) => sum + f[k], 0) / found.length);
    const u = sub(found[0], mid), w = cross(n, u), scale = Math.sqrt(dot(n, n));
    const angle = f => Math.atan2(dot(sub(f, mid), w) / scale, dot(sub(f, mid), u));
    return found.sort((a, b) => angle(a) - angle(b));
  }
  const VERTEX_LIST = Object.values(CUBE);
  const EDGE_PAIRS = EDGES.map(e => names(e).map(n => Object.keys(CUBE).indexOf(n)));
  const SHAPES = { 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon' };

  const POINTS = [...Object.keys(CUBE).map(n => ({ text: `the vertex ${n}`, at: CUBE[n] })),
    ...EDGES.map(e => ({ text: `the midpoint of ${e}`, at: along(...ends(e), 0.5) }))];
  // Every plane through three of these points that cuts through the inside, grouped by the corner count.
  let cuts;
  function allCuts() {
    if (cuts) return cuts;
    cuts = { 3: [], 4: [], 5: [], 6: [] };
    for (let i = 0; i < POINTS.length; i++) {
      for (let j = i + 1; j < POINTS.length; j++) {
        for (let k = j + 1; k < POINTS.length; k++) {
          const three = [POINTS[i], POINTS[j], POINTS[k]];
          const corners = section(VERTEX_LIST, EDGE_PAIRS, three.map(p => p.at));
          // A face of the cube is not a cut.
          const flat = corners.length && [0, 1, 2].some(c => corners.every(p => p[c] === corners[0][c] && p[c] % 2 === 0));
          if (corners.length >= 3 && !flat) cuts[corners.length].push({ three, corners });
        }
      }
    }
    return cuts;
  }

  const CUBE_TEXT = 'In the cube ABCDA₁B₁C₁D₁';
  // Four options: the first is correct. The usual slips come from each wrong group first.
  function options(rand, right, groups) {
    const wrong = groups.map(g => shuffle(rand, g));
    const out = [right];
    for (let i = 0; out.length < 4; i++) {
      const next = wrong[i % wrong.length].pop();
      if (next) out.push(next);
    }
    return out.map(t => [t, t]);
  }

  const RELATION = { skew: 'is skew to', parallel: 'is parallel to', intersecting: 'intersects' };
  function lines(rand) {
    const kind = pick(rand, Object.keys(RELATION)), base = pick(rand, EDGES);
    const others = [...EDGES, ...DIAGONALS].filter(l => l !== base);
    const of = k => others.filter(l => relate(base, l).kind === k);
    const right = pick(rand, of(kind));
    const choices = options(rand, right, Object.keys(RELATION).filter(k => k !== kind).map(of));
    return pack(rand, choices, {
      prompt: `${CUBE_TEXT}, which line ${RELATION[kind]} the line ${base}?`,
      solution: [relate(base, right).why, `So the line that ${RELATION[kind]} ${base} is ${right}.`],
    });
  }

  function planes(rand) {
    const wrap = list => list.map(p => `(${p})`);
    if (rand() < 0.6) {
      const plane = pick(rand, [...FACES.map(f => names(f).slice(0, 3).join('')), ...TRIANGLES, ...DIAGONAL_PLANES]);
      const all = [...EDGES, ...DIAGONALS], of = k => all.filter(l => lineToPlane(l, plane) === k);
      const right = pick(rand, of('parallel'));
      const [a, b] = ends(right);
      const twin = all.find(l => lineToPlane(l, plane) === 'in' && zero(cross(sub(b, a), sub(ends(l)[1], ends(l)[0]))));
      return pack(rand, options(rand, right, [of('in'), of('crosses')]), {
        prompt: `${CUBE_TEXT}, which line is parallel to the plane (${plane})?`,
        solution: [twin ? `${right} is not in the plane and is parallel to ${twin}, which lies in it.`
          : `${right} has no common point with the plane.`,
        'A line lying in the plane does not count as parallel to it.', `So the line parallel to (${plane}) is ${right}.`],
      });
    }
    const all = [...FACES.map(f => names(f).slice(0, 3).join('')), ...TRIANGLES];
    const plane = pick(rand, all);
    const right = `(${all.find(p => planeToPlane(plane, p) === 'parallel')})`;
    const wrong = [...all, ...DIAGONAL_PLANES].filter(p => planeToPlane(plane, p) === 'crosses');
    // Two intersecting lines of one plane, each parallel to a line of the other.
    const sides = p => [0, 1, 2].map(i => [names(p)[i], names(p)[(i + 1) % 3]]);
    const direction = s => sub(CUBE[s[1]], CUBE[s[0]]);
    const pairs = sides(plane).flatMap(s => sides(right).filter(t => zero(cross(direction(s), direction(t))))
      .slice(0, 1).map(t => `${s.join('')} ∥ ${t.join('')}`)).slice(0, 2);
    return pack(rand, options(rand, right, [wrap(wrong)]), {
      prompt: `${CUBE_TEXT}, which plane is parallel to the plane (${plane})?`,
      solution: [`${pairs.join(' and ')}: two intersecting lines of one plane are parallel to two lines of the other.`,
        `So the plane parallel to (${plane}) is ${right}.`],
    });
  }

  // Where a point on an edge of the cube is, in words.
  function placeOf(point) {
    const same = (a, b) => zero(sub(a, b));
    const vertex = Object.keys(CUBE).find(n => same(CUBE[n], point));
    if (vertex) return `the vertex ${vertex}`;
    for (const edge of EDGES) {
      const [a, b] = ends(edge), t = dot(sub(point, a), sub(b, a)) / dot(sub(b, a), sub(b, a));
      if (t < 0 || t > 1 || !same(along(a, b, t), point)) continue;
      if (Math.abs(t - 0.5) < 1e-9) return `the midpoint of ${edge}`;
      let d = 2;
      while (Math.abs(t * d - Math.round(t * d)) > 1e-9) d++;
      return `the point of ${edge}, ${Math.round(t * d)}/${d} of the way from ${names(edge)[0]}`;
    }
  }

  function cut(rand) {
    const count = +pick(rand, Object.keys(SHAPES));
    const { three } = pick(rand, allCuts()[count]);
    const right = SHAPES[count];
    const [p, q, r] = three.map(x => x.text);
    const { corners } = allCuts()[count].find(c => c.three === three);
    return pack(rand, options(rand, right, [Object.values(SHAPES).filter(s => s !== right)]), {
      prompt: `${CUBE_TEXT} a plane passes through ${p}, ${q} and ${r}. What shape is the cross-section?`,
      solution: ['Join points that lie in one face; opposite faces are cut along parallel segments.',
        `The plane meets the edges of the cube at ${count} points: ${corners.map(placeOf).join('; ')}.`, `So the cross-section is a ${right}.`],
    });
  }

  const generators = { lines, planes, section: cut };
  const makeQuiz = rand => quizOf(rand, generators, ['lines', 'lines', 'planes', 'planes', 'section']);

  const api = { generators, makeQuiz, CUBE, EDGES, FACES, names, relate, section, SHAPES };
  if (typeof module === 'object') module.exports = api;
  else window.parallelSet = api;
})();
