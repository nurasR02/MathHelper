// Question generators for the axioms deck, plus vector helpers the later geometry topics reuse.
// Load after trig.js and parallel.js; also require()-able.
(function () {
  const node = typeof module === 'object';
  const { tools } = node ? require('./trig.js') : window;
  const { CUBE, FACES, names } = node ? require('./parallel.js') : window.parallelSet;
  const { pick, shuffle, pack, quizOf } = tools;

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.sqrt(dot(a, a));
  const zero = a => len(a) < 1e-9;
  // 'line' when the points are collinear, 'plane' when they fix one plane, 'none' when no plane holds them.
  function flatness(ps) {
    const v = ps.slice(1).map(p => sub(p, ps[0])), u = v.find(x => !zero(x));
    if (!u) return 'point';
    const w = v.find(x => !zero(cross(u, x)));
    if (!w) return 'line';
    const n = cross(u, w);
    return v.every(x => Math.abs(dot(n, x)) < 1e-9) ? 'plane' : 'none';
  }
  // Four different text options, the first one correct.
  const choose = (rand, right, wrong) =>
    [right, ...shuffle(rand, [...new Set(wrong)].filter(t => t !== right)).slice(0, 3)].map(t => [t, t]);
  const CUBE_TEXT = 'In the cube ABCDA₁B₁C₁D₁';
  // practice.js asks again until prompt or figure changes, so fixed wordings carry an unseen mark.
  const mark = text => `<i hidden data-answer="${text}"></i>`;

  const PLANES = [...FACES, 'ABC₁D₁', 'CDA₁B₁', 'ADC₁B₁', 'BCD₁A₁', 'ACC₁A₁', 'BDD₁B₁'];
  const LINES = ('AB BC CD AD A₁B₁ B₁C₁ C₁D₁ A₁D₁ AA₁ BB₁ CC₁ DD₁ AC BD A₁C₁ B₁D₁ AB₁ A₁B BC₁ B₁C CD₁ C₁D AD₁ A₁D '
    + 'AC₁ BD₁ CA₁ DB₁').split(' ');
  const VERTICES = Object.keys(CUBE);
  // Every set of `size` items, in order.
  const sets = (list, size) => size ? list.flatMap((x, i) => sets(list.slice(i + 1), size - 1).map(s => [x, ...s])) : [[]];
  const POINTS = { ...CUBE, O: [1, 1, 1], M: [1, 1, 0], N: [1, 1, 2] };
  const at = list => list.map(n => POINTS[n]);
  const TRIPLES = sets(Object.keys(POINTS), 3), FOURS = sets(VERTICES, 4);

  function flat(rand) {
    const line = rand() < 0.5;
    const pool = line ? TRIPLES : FOURS, want = line ? 'line' : 'plane';
    const text = s => s.join(', ');
    const right = text(pick(rand, pool.filter(s => flatness(at(s)) === want)));
    const wrong = pool.filter(s => flatness(at(s)) !== want).map(text);
    const where = line ? '. O is the centre of the cube, M and N are the centres of faces ABCD and A₁B₁C₁D₁' : '';
    return pack(rand, choose(rand, right, wrong), {
      type: 'flat', figure: mark(right),
      prompt: `${CUBE_TEXT}${where}. Which ${line ? 'three points lie on one line' : 'four points lie in one plane'}?`,
      solution: line
        ? ['Three points are collinear when the third lies on the line through the other two.',
          'O halves the space diagonals and MN; M halves AC and BD; N halves A₁C₁ and B₁D₁.',
          `So the collinear points are ${right}.`]
        : ['Three of the points fix a plane (axiom). Check whether the fourth lies in it.',
          'Four vertices of the cube share a plane only on a face or on a diagonal section.',
          `So the coplanar points are ${right}.`],
    });
  }

  const pair = (a, b) => `the lines ${a} and ${b}`;
  const EDGE_LIST = LINES.slice(0, 12);
  const meets = (a, b) => flatness(at([...names(a), ...names(b)]));
  const ONE = [
    { why: 'A line and a point not on it determine exactly one plane.',
      list: EDGE_LIST.flatMap(l => VERTICES.filter(p => !names(l).includes(p)).map(p => `the line ${l} and the point ${p}`)) },
    { why: 'Two intersecting lines determine exactly one plane.',
      list: sets(LINES, 2).filter(([a, b]) => meets(a, b) === 'plane' && names(a).some(p => names(b).includes(p))).map(s => pair(...s)) },
    { why: 'Two parallel lines determine exactly one plane.',
      list: sets(EDGE_LIST, 2).filter(([a, b]) => meets(a, b) === 'plane' && !names(a).some(p => names(b).includes(p))).map(s => pair(...s)) },
  ];
  const NOT_ONE = [
    sets(EDGE_LIST, 2).filter(([a, b]) => meets(a, b) === 'none').map(s => pair(...s)),
    EDGE_LIST.flatMap(l => names(l).map(p => `the line ${l} and the point ${p}`)),
    TRIPLES.filter(s => flatness(at(s)) === 'line' && s.every(p => p !== 'M' && p !== 'N')).map(s => `the points ${s.join(', ')}`),
  ];
  function unique(rand) {
    const kind = pick(rand, ONE), right = pick(rand, kind.list);
    // One wrong option of each kind: skew, point on the line, collinear points.
    const choices = [right, ...NOT_ONE.map(list => pick(rand, list))].map(t => [t, t]);
    return pack(rand, choices, {
      type: 'unique', figure: mark(right),
      prompt: `${CUBE_TEXT} (O is its centre), which of these lies in exactly one plane?`,
      solution: [kind.why, 'Skew lines lie in no common plane; points of one line lie in infinitely many planes.',
        `So exactly one plane contains ${right}.`],
    });
  }

  const MEETS = sets(PLANES, 2).map(([p, q]) => ({ p, q, both: names(p).filter(x => names(q).includes(x)) }))
    .filter(m => m.both.length === 2);
  function meet(rand) {
    const { p, q, both } = pick(rand, MEETS);
    const key = l => names(l).sort().join();
    const right = LINES.find(l => key(l) === [...both].sort().join());
    return pack(rand, choose(rand, right, LINES.filter(l => key(l) !== key(right))), {
      type: 'meet',
      prompt: `${CUBE_TEXT}, along which line do the planes (${p}) and (${q}) intersect?`,
      solution: [`The point ${both[0]} lies in both planes, and so does ${both[1]}.`,
        'Different planes with common points meet in a straight line, which here passes through both points.',
        `So the line of intersection is ${right}.`],
    });
  }

  const generators = { flat, unique, meet };
  const makeQuiz = rand => quizOf(rand, generators, ['flat', 'flat', 'unique', 'meet', 'meet']);

  const api = { generators, makeQuiz, sub, dot, cross, len, flatness, choose, mark, sets, PLANES, LINES, CUBE_TEXT };
  if (node) module.exports = api;
  else window.axiomSet = api;
})();
