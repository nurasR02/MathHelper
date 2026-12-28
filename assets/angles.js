// Question generators for angles and distances. Load after trig.js, parallel.js, axioms.js and perpendicular.js.
(function () {
  const node = typeof module === 'object';
  const { tools } = node ? require('./trig.js') : window;
  const { CUBE, names } = node ? require('./parallel.js') : window.parallelSet;
  const { sub, dot, cross, len, choose, mark, sets, PLANES, LINES, CUBE_TEXT } = node ? require('./axioms.js') : window.axiomSet;
  const { root } = node ? require('./perpendicular.js') : window.perpendicularSet;
  const { pick, shuffle, pack, four, quizOf } = tools;

  const int = (rand, from, to) => from + Math.floor(rand() * (to - from + 1));
  const DEGREES = ['30°', '45°', '60°', '90°'];
  const vector = v => `(${v.map(x => String(x).replace('-', '−')).join(', ')})`;
  // Direction in a cube of edge 1.
  const direction = l => sub(...names(l).map(n => CUBE[n]).reverse()).map(x => x / 2);
  const normalOf = plane => {
    const [a, b, c] = names(plane).map(n => CUBE[n]);
    return cross(sub(b, a), sub(c, a)).map(x => x / 4);
  };
  const cosine = (u, v) => Math.abs(dot(u, v)) / len(u) / len(v);
  const whole = x => Math.round(Math.acos(Math.min(1, x)) * 180 / Math.PI * 1e6) / 1e6;
  const NICE = [30, 45, 60, 90];
  const PAIRS = sets(LINES, 2).map(([a, b]) => ({ a, b, deg: whole(cosine(direction(a), direction(b))) }))
    .filter(x => NICE.includes(x.deg));
  const LEANS = PLANES.flatMap(p => LINES.map(l => ({ l, p, deg: 90 - whole(cosine(direction(l), normalOf(p))) })))
    .filter(x => NICE.includes(x.deg));
  // |u·v| and the squared lengths, written out.
  const fraction = (u, v) => `${Math.abs(dot(u, v))}/(${root(dot(u, u))} · ${root(dot(v, v))})`;

  const degrees = (rand, deg, prompt, steps, what) => pack(rand, choose(rand, `${deg}°`, DEGREES), {
    type: 'angle', figure: mark(prompt + deg), prompt, solution: [...steps, `So the ${what} is ${deg}°.`],
  });
  // Regular square pyramid, base side 2k: height over the half-diagonal (edge) or half-side (face).
  const HEIGHT = {
    'edge SA': { 30: k => root(6 * k * k, 9), 45: k => root(2 * k * k), 60: k => root(6 * k * k) },
    'face SBC': { 30: k => root(k * k, 3), 45: k => String(k), 60: k => root(3 * k * k) },
  };
  function angle(rand) {
    const variant = pick(rand, ['lines', 'plane', 'pyramid']);
    if (variant === 'lines') {
      // Each angle equally often.
      const want = +pick(rand, [45, 60, 90]), { a, b, deg } = pick(rand, PAIRS.filter(x => x.deg === want));
      const u = direction(a), v = direction(b);
      return degrees(rand, deg, `${CUBE_TEXT}, find the angle between the lines ${a} and ${b}.`,
        [`Take the edge as 1: ${a} has direction ${vector(u)}, ${b} has ${vector(v)}.`,
          `cos φ = |u·v| / (|u| |v|) = ${fraction(u, v)}.`], 'angle');
    }
    if (variant === 'plane') {
      const want = +pick(rand, [30, 45, 90]), { l, p, deg } = pick(rand, LEANS.filter(x => x.deg === want));
      const u = direction(l), n = normalOf(p);
      return degrees(rand, deg, `${CUBE_TEXT}, find the angle between the line ${l} and the plane (${p}).`,
        [`Take the edge as 1: ${l} has direction ${vector(u)}, and ${vector(n)} is perpendicular to (${p}).`,
          `The angle with the plane is the complement of the angle with its perpendicular: sin φ = |u·n| / (|u| |n|) = ${fraction(u, n)}.`], 'angle');
    }
    const part = pick(rand, Object.keys(HEIGHT)), deg = +pick(rand, ['30', '45', '60']), k = int(rand, 1, 6);
    const h = HEIGHT[part][deg](k), foot = part === 'edge SA' ? root(2 * k * k) : String(k);
    return degrees(rand, deg,
      `In the regular square pyramid SABCD the base side is ${2 * k} and the height is ${h}. Find the angle between the ${part} and the base.`,
      [part === 'edge SA' ? `The projection of SA is OA, half the diagonal: OA = ${foot}.`
        : `Let M be the middle of BC: OM ⟂ BC and SM ⟂ BC, so ∠SMO is the linear angle, with OM = ${foot}.`,
      `tan φ = SO / ${part === 'edge SA' ? 'OA' : 'OM'} = (${h}) : (${foot}).`], 'angle');
  }

  // Options for a length or cosine given by its square p/q; slips are other squares.
  function lengths(rand, p, q, slips, rest) {
    const one = ([a, b]) => [root(a, b), Math.sqrt(a / b)];
    return pack(rand, four([[p, q], ...slips, [p + q, q], [4 * p, q], [p, 4 * q], [p + 2 * q, q]].map(one)), rest);
  }
  function distance(rand) {
    if (rand() < 0.2) {
      const k = int(rand, 1, 6), h = int(rand, 1, 8), p = h * h * k * k, q = h * h + k * k;
      return lengths(rand, p, q, [[q, 1], [h * h, 1], [p, h * h + 2 * k * k]], {
        type: 'distance',
        prompt: `In the regular square pyramid SABCD the base side is ${2 * k} and the height is ${h}. `
          + 'Find the distance from the centre of the base to the face SBC.',
        solution: [`M is the middle of BC: OM = ${k}, SO = ${h}, SM = ${root(q)}.`,
          'The distance is the height OK of the right triangle SOM dropped to SM: OK ⟂ BC too, so OK ⟂ (SBC).',
          `OK = SO·OM / SM, so the distance is ${root(p, q)}.`],
      });
    }
    const a = int(rand, 1, 6), b = int(rand, 1, 6), c = int(rand, 1, 6);
    const text = `In the rectangular box ABCDA₁B₁C₁D₁, AB = ${a}, AD = ${b}, AA₁ = ${c}. Find the distance `;
    const p = a * a * b * b, q = a * a + b * b, abc = a * a * b * b * c * c, faces = p + b * b * c * c + a * a * c * c;
    const [what, top, under, steps] = pick(rand, [
      ['from the point A to the line BD', p, q, ['In the right triangle ABD the distance is the height to the hypotenuse: AB·AD / BD.',
        `BD = ${root(q)}.`]],
      ['from the point A₁ to the line BD', c * c * q + p, q, ['Drop AH ⟂ BD. By the theorem of three perpendiculars A₁H ⟂ BD.',
        `AH = AB·AD / BD = ${root(p, q)}, and A₁H² = AA₁² + AH².`]],
      ['from the point A to the plane (A₁BD)', abc, faces, ['The three edges at A are mutually perpendicular.',
        `So 1/d² = 1/AB² + 1/AD² + 1/AA₁² = 1/${a * a} + 1/${b * b} + 1/${c * c}.`]],
      ['between the planes (ABC) and (A₁B₁C₁)', c * c, 1, ['The planes are parallel, and AA₁ is perpendicular to both.']],
      ['between the lines AA₁ and BC', a * a, 1, ['The lines are skew. AB meets both and is perpendicular to both.']],
      ['between the lines AA₁ and B₁D₁', p, q, ['AA₁ is parallel to the plane (BB₁D₁), which contains B₁D₁.',
        `So the distance is that from A₁ to B₁D₁: A₁B₁·A₁D₁ / B₁D₁, with B₁D₁ = ${root(q)}.`]],
    ]);
    const slips = [[q, 1], [a * a, 1], [b * b, 1], [c * c, 1], [a * a + b * b + c * c, 1], [p, 1], [(a + b) * (a + b), 1]];
    return lengths(rand, top, under, shuffle(rand, slips), {
      type: 'distance', prompt: `${text}${what}.`, solution: [...steps, `So the distance is ${root(top, under)}.`],
    });
  }

  function coord(rand) {
    const triple = () => [int(rand, -4, 4), int(rand, -4, 4), int(rand, -4, 4)];
    let a, b;
    do { a = triple(); b = triple(); } while (!len(a) || !len(b) || !len(sub(a, b)));
    if (rand() < 0.5) {
      const d = sub(b, a), square = dot(d, d);
      return lengths(rand, square, 1, [[dot(a, a) + dot(b, b), 1], [d.reduce((s, x) => s + Math.abs(x), 0) ** 2, 1]], {
        type: 'coord', prompt: `A = ${vector(a)} and B = ${vector(b)}. Find the distance AB.`,
        solution: [`B − A = ${vector(d)}.`, `AB² = sum of the squares of these = ${square}.`, `So AB = ${root(square)}.`],
      });
    }
    const top = dot(a, b) ** 2, under = dot(a, a) * dot(b, b);
    return pack(rand, four([[top, under], [under - top, under], [top, under * under], [1, 4], [1, 2], [3, 4], [1, 1], [0, 1]]
      .map(([p, q]) => [root(p, q), Math.sqrt(p / q)])), {
      type: 'coord',
      prompt: `u = ${vector(a)} and v = ${vector(b)} are direction vectors of two lines. Find the cosine of the angle between the lines.`,
      solution: [`u·v = ${String(dot(a, b)).replace('-', '−')}, |u| = ${root(dot(a, a))}, |v| = ${root(dot(b, b))}.`,
        'The angle between lines is at most 90°, so take cos φ = |u·v| / (|u| |v|).', `So cos φ = ${root(top, under)}.`],
    });
  }

  const generators = { angle, distance, coord };
  const makeQuiz = rand => quizOf(rand, generators, ['angle', 'angle', 'distance', 'distance', 'coord']);

  const api = { generators, makeQuiz };
  if (node) module.exports = api;
  else window.angleSet = api;
})();
