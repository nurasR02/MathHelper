// Question generators for the perpendicularity deck. Load after trig.js, parallel.js and axioms.js; also require()-able.
(function () {
  const node = typeof module === 'object';
  const { tools } = node ? require('./trig.js') : window;
  const { CUBE, names } = node ? require('./parallel.js') : window.parallelSet;
  const { sub, dot, cross, len, flatness, choose, mark, sets, PLANES, LINES, CUBE_TEXT } = node ? require('./axioms.js') : window.axiomSet;
  const { pick, pack, four, quizOf } = tools;

  // √(p/q) in lowest terms, such as 5√2, √3/2 or 12/5.
  function root(p, q = 1) {
    if (!p) return '0';
    let inside = p * q, out = 1, under = q;
    for (let k = 2; k * k <= inside; k++) while (inside % (k * k) === 0) { inside /= k * k; out *= k; }
    for (let k = 2; k <= Math.min(out, under); k++) while (out % k === 0 && under % k === 0) { out /= k; under /= k; }
    const top = inside === 1 ? String(out) : (out === 1 ? '' : out) + '√' + inside;
    return under === 1 ? top : `${top}/${under}`;
  }

  const direction = l => sub(...names(l).map(n => CUBE[n]).reverse());
  const normalOf = plane => {
    const [a, b, c] = names(plane).map(n => CUBE[n]);
    return cross(sub(b, a), sub(c, a));
  };
  const isNormal = (line, plane) => len(cross(direction(line), normalOf(plane))) === 0;
  const inPlane = (line, plane) => flatness([...names(plane), ...names(line)].map(n => CUBE[n])) === 'plane';
  const TARGETS = [...PLANES, 'A₁BD', 'CB₁D₁', 'AB₁C', 'A₁C₁D', 'BA₁C₁', 'ACD₁', 'B₁AD₁', 'C₁BD']
    .filter(p => LINES.some(l => isNormal(l, p)));

  function plane(rand) {
    const p = pick(rand, TARGETS), right = pick(rand, LINES.filter(l => isNormal(l, p)));
    const [s, t] = pick(rand, sets(LINES.filter(l => inPlane(l, p)), 2)
      .filter(([a, b]) => names(a).some(x => names(b).includes(x))));
    return pack(rand, choose(rand, right, LINES.filter(l => !isNormal(l, p))), {
      type: 'plane',
      prompt: `${CUBE_TEXT}, which line is perpendicular to the plane (${p})?`,
      solution: [`${right} ⟂ ${s} and ${right} ⟂ ${t}, and these two lines of (${p}) intersect.`,
        'A line perpendicular to two intersecting lines of a plane is perpendicular to the plane.',
        `So the line perpendicular to (${p}) is ${right}.`],
    });
  }

  // PH ⟂ plane, PA is an oblique, HA its projection.
  function oblique(rand) {
    const ask = pick(rand, ['PA', 'PH', 'HA']);
    let x = 1 + Math.floor(rand() * 12), y = 1 + Math.floor(rand() * 12);
    let given, square;
    if (ask === 'PA') {
      given = `PH = ${x} and HA = ${y}`;
      square = x * x + y * y;
    } else {
      // The oblique is longer than either leg.
      y = x + 1 + Math.floor(rand() * 8);
      given = `PA = ${y} and ${ask === 'PH' ? 'HA' : 'PH'} = ${x}`;
      square = y * y - x * x;
    }
    const number = n => [root(n), Math.sqrt(n)];
    const slips = [ask === 'PA' ? Math.abs(y * y - x * x) : y * y + x * x, (x + y) ** 2, (x - y) ** 2, 4 * square, square + 1, x * x]
      .filter(n => n > 0).map(number);
    const sum = ask === 'PA' ? `PA² = PH² + HA² = ${x * x} + ${y * y} = ${square}.`
      : `${ask}² = PA² − ${ask === 'PH' ? 'HA' : 'PH'}² = ${y * y} − ${x * x} = ${square}.`;
    return pack(rand, four([number(square), ...slips]), {
      type: 'oblique',
      prompt: `PH is perpendicular to a plane, H and A lie in the plane, ${given}. Find ${ask}.`,
      solution: ['PH is perpendicular to every line of the plane, so triangle PHA has a right angle at H.', sum,
        `So ${ask} = ${root(square)}.`],
    });
  }

  // h = d·sin φ for φ = 30°, 45°, 60°, 90° with d = 2k.
  const ANGLES = { 30: k => String(k), 45: k => root(2 * k * k), 60: k => root(3 * k * k), 90: k => String(2 * k) };
  function dihedral(rand) {
    const deg = +pick(rand, Object.keys(ANGLES)), k = 1 + Math.floor(rand() * 9);
    const h = ANGLES[deg](k), right = `${deg}°`;
    return pack(rand, choose(rand, right, Object.keys(ANGLES).map(a => `${a}°`)), {
      type: 'dihedral', figure: mark(`${k} ${deg}`),
      prompt: 'A point P lies on one face of a dihedral angle that is not obtuse. '
        + `Its distance to the plane of the other face is ${h}, and its distance from the edge is ${2 * k}. Find the dihedral angle.`,
      solution: ['Drop PH to the other face and PM to the edge. By the theorem of three perpendiculars HM ⟂ edge.',
        deg === 90 ? `PH = PM = ${h}, so M and H coincide: the face through P is perpendicular to the other one.`
          : `∠PMH is the linear angle, and sin ∠PMH = PH/PM = ${h}/${2 * k}.`,
        `So the dihedral angle is ${right}.`],
    });
  }

  const generators = { plane, oblique, dihedral };
  const makeQuiz = rand => quizOf(rand, generators, ['plane', 'plane', 'oblique', 'oblique', 'dihedral']);

  const api = { generators, makeQuiz, root };
  if (node) module.exports = api;
  else window.perpendicularSet = api;
})();
