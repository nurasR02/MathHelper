// Question generators for the inverse trigonometry practice deck. Load after trig.js; also require()-able.
(function () {
  const { piFrac, tools } = typeof module === 'object' ? require('./trig.js') : window;
  const { pick, shuffle, pack, four, quizOf, EXACT } = tools;
  const ARCS = { arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan };
  const toDeg = t => Math.round(t * 180 / Math.PI);
  // [text, radians] for an angle given in degrees.
  const angle = deg => [(deg < 0 ? '−' : '') + piFrac(Math.abs(deg), 180), deg * Math.PI / 180];
  const RANGE = { arcsin: '[−π/2, π/2]', arccos: '[0, π]', arctan: '(−π/2, π/2)' };
  const FN = { arcsin: 'sin', arccos: 'cos', arctan: 'tan' };
  const TURNS = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
  const POOL = [...TURNS, ...TURNS.slice(1, 8).map(t => -t)];

  // The right angle first, then the usual slips: sign, supplement, sine/cosine mix-up.
  const angleChoices = (rand, deg, extra = []) =>
    four([deg, ...extra, -deg, 180 - deg, 90 - deg, ...shuffle(rand, POOL)].map(angle));

  function exact(rand) {
    const arc = pick(rand, Object.keys(ARCS));
    const allowed = EXACT.filter(([, v]) => arc === 'arctan'
      ? [0, 1 / 3, 1, 3].some(s => Math.abs(v * v - s) < 1e-9)
      : Math.abs(v) <= 1 && Math.abs(v * v - 1 / 3) > 1e-9);
    const [x, v] = pick(rand, allowed);
    const choices = angleChoices(rand, toDeg(ARCS[arc](v)));
    const right = choices[0][0];
    return pack(rand, choices, {
      prompt: `Find ${arc}(${x}).`,
      solution: [`Look for the angle in ${RANGE[arc]} whose ${FN[arc]} is ${x}.`,
        `${FN[arc]}(${right}) = ${x}, and ${right} is in that range.`, `So ${arc}(${x}) = ${right}.`],
    });
  }

  function compose(rand) {
    const arc = pick(rand, Object.keys(ARCS)), fn = FN[arc];
    const deg = pick(rand, POOL.filter(t => fn !== 'tan' || Math.abs(t) % 180 !== 90));
    const theta = angle(deg)[0];
    const result = toDeg(ARCS[arc](Math[fn](deg * Math.PI / 180)));
    // Answering θ itself is the classic mistake, so offer it first.
    const choices = angleChoices(rand, result, [deg]);
    const right = choices[0][0];
    return pack(rand, choices, {
      prompt: `Find ${arc}(${fn}(${theta})).`,
      solution: [`The answer must lie in ${RANGE[arc]}.`,
        result === deg ? `${theta} is already in that range.`
          : `${theta} is not in that range, but ${fn}(${right}) = ${fn}(${theta}).`,
        `So ${arc}(${fn}(${theta})) = ${right}.`],
    });
  }

  const frac = (p, q) => [(p < 0 ? '−' : '') + Math.abs(p) + '/' + q, p / q];
  function triangle(rand) {
    const arc = pick(rand, Object.keys(ARCS));
    const fn = pick(rand, ['sin', 'cos', 'tan'].filter(f => f !== FN[arc]));
    const triple = pick(rand, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]);
    const [p, q] = shuffle(rand, triple.slice(0, 2)), h = triple[2];
    const s = pick(rand, [-1, 1]);
    // x is inside the inverse function; sin, cos, tan are [top, bottom] for the angle θ = arc(x).
    const t = {
      arcsin: { x: frac(s * p, h), sin: [s * p, h], cos: [q, h], tan: [s * p, q] },
      arccos: { x: frac(s * p, h), sin: [q, h], cos: [s * p, h], tan: [s * q, p] },
      arctan: { x: frac(s * p, q), sin: [s * p, h], cos: [q, h], tan: [s * p, q] },
    }[arc];
    const [top, bottom] = t[fn];
    const others = shuffle(rand, [[p, h], [q, h], [p, q], [q, p]]).flatMap(([a, b]) => [frac(a, b), frac(-a, b)]);
    const choices = four([frac(top, bottom), frac(-top, bottom), ...others]);
    const x = t.x[0], right = choices[0][0];
    // The sign of x narrows the principal range to one quadrant.
    const quadrant = s > 0 ? '(0, π/2)' : arc === 'arccos' ? '(π/2, π)' : '(−π/2, 0)';
    const [opp, adj] = arc === 'arccos' ? [q, p] : [p, q];
    return pack(rand, choices, {
      prompt: `Find ${fn}(${arc}(${x})).`,
      solution: [`Let θ = ${arc}(${x}). Then ${FN[arc]} θ = ${x} and θ is in ${RANGE[arc]}.`,
        `Reference triangle: opposite ${opp}, adjacent ${adj}, hypotenuse ${h}.`,
        `${x} is ${s > 0 ? 'positive' : 'negative'}, so θ is in ${quadrant}, where ${fn} is ${top < 0 ? 'negative' : 'positive'}.`,
        `So ${fn}(${arc}(${x})) = ${right}.`],
    });
  }

  const generators = { exact, compose, triangle };
  const makeQuiz = rand => quizOf(rand, generators, ['exact', 'exact', 'compose', 'compose', 'triangle']);

  const api = { generators, makeQuiz };
  if (typeof module === 'object') module.exports = api;
  else window.inverseTrig = api;
})();
