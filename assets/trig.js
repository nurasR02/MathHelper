// Question generators for the trigonometry practice deck. Plain <script> or require().
(function () {
  // mulberry32
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (rand, list) => list[Math.floor(rand() * list.length)];
  function shuffle(rand, list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  // choices are [text, value]; the first one is correct.
  function pack(rand, choices, rest) {
    const mixed = shuffle(rand, choices);
    return Object.assign(rest, {
      options: mixed.map(c => c[0]), value: mixed.map(c => c[1]), answer: mixed.indexOf(choices[0]),
    });
  }
  // Keeps the first four choices with different values.
  function four(choices) {
    const out = [];
    for (const c of choices) {
      if (out.length < 4 && out.every(o => Math.abs(o[1] - c[1]) > 1e-9)) out.push(c);
    }
    return out;
  }

  const signed = n => (n < 0 ? '−' : '') + (Math.abs(n) === 0.5 ? '1/2' : Math.abs(n));
  function piFrac(p, q) {
    let x = p, y = q;
    while (y) [x, y] = [y, x % y];
    p /= x;
    q /= x;
    return p === 0 ? '0' : (p === 1 ? '' : p) + 'π' + (q === 1 ? '' : '/' + q);
  }
  function formula(fn, a, b, d) {
    const k = Math.abs(a) === 1 ? '' : Math.abs(a) === 0.5 ? '(1/2) ' : Math.abs(a) + ' ';
    const x = (b < 0 ? '−' : '') + (Math.abs(b) === 0.5 ? 'x/2' : (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'x');
    const shift = d ? (d < 0 ? ' − ' : ' + ') + Math.abs(d) : '';
    return `y = ${a < 0 ? '−' : ''}${k}${fn}(${x})${shift}`;
  }

  // Exact values that occur at multiples of 30° and 45°: one spelling per number.
  const EXACT = [['0', 0], ['1/2', 0.5], ['√2/2', Math.SQRT1_2], ['√3/2', Math.sqrt(3) / 2],
    ['1', 1], ['√3/3', Math.sqrt(3) / 3], ['√3', Math.sqrt(3)]];
  for (const [text, v] of EXACT.slice(1)) EXACT.push(['−' + text, -v]);
  const ANGLES = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
  const exactOf = v => EXACT.find(e => Math.abs(e[1] - v) < 1e-9);

  function exact(rand) {
    const fn = pick(rand, ['sin', 'cos', 'tan']);
    const deg = pick(rand, ANGLES.filter(t => fn !== 'tan' || t % 180 !== 90));
    const angle = piFrac(deg, 180);
    const right = exactOf(Math[fn](deg * Math.PI / 180));
    const opposite = exactOf(-right[1]);
    // The sign slip is the common mistake, so offer it first.
    const choices = four([right, opposite, ...shuffle(rand, EXACT)]);
    const head = `${angle} = ${deg}°.`;
    let solution;
    if (deg % 90 === 0) {
      const point = ['(1, 0)', '(0, 1)', '(−1, 0)', '(0, −1)'][deg / 90];
      const rule = { sin: 'sin is the y-coordinate', cos: 'cos is the x-coordinate', tan: 'tan is y divided by x' }[fn];
      solution = [head, `On the unit circle this angle is the point ${point}.`, `${rule}, so ${fn}(${angle}) = ${right[0]}.`];
    } else {
      const ref = Math.min(deg % 180, 180 - deg % 180);
      const quadrant = ['I', 'II', 'III', 'IV'][Math.floor(deg / 90)];
      const base = exactOf(Math[fn](ref * Math.PI / 180));
      solution = [head, `It is in quadrant ${quadrant}, where ${fn} is ${right[1] > 0 ? 'positive' : 'negative'}.`,
        `The reference angle is ${ref}°, and ${fn} ${ref}° = ${base[0]}.`, `So ${fn}(${angle}) = ${right[0]}.`];
    }
    return pack(rand, choices, { fn, deg, prompt: `Find the exact value of ${fn}(${angle}).`, solution });
  }

  function period(rand) {
    const ask = pick(rand, ['period', 'amplitude']);
    const fn = pick(rand, ['sin', 'cos']);
    const a = pick(rand, [-1, 1]) * pick(rand, [0.5, 2, 3, 4, 5]);
    const b = pick(rand, [-1, 1]) * pick(rand, [0.5, 2, 3, 4, 5]);
    const d = pick(rand, [-4, -3, -2, -1, 1, 2, 3, 4]);
    const A = Math.abs(a), B = Math.abs(b);
    // [text, number] for (p/q)·π and for a plain number.
    const turns = (p, q) => [piFrac(p, q), p * Math.PI / q];
    const plain = n => [signed(n), n];
    // 2π/B with whole numbers on top and bottom (B may be 1/2).
    const right = B === 0.5 ? turns(4, 1) : turns(2, B);
    const [choices, solution] = ask === 'period'
      ? [[right, turns(B === 0.5 ? 1 : 2 * B, 1), turns(B === 0.5 ? 2 : 1, B === 0.5 ? 1 : B), plain(B), turns(2, 1), turns(4, 1)],
        [`For y = a·${fn}(bx) + d the period is 2π/|b|.`, `Here |b| = ${signed(B)}.`]]
      : [[plain(A), plain(-A), plain(2 * A), plain(B), plain(Math.abs(d)), plain(A + Math.abs(d)), plain(3 * A)],
        [`For y = a·${fn}(bx) + d the amplitude is |a|.`, `Here a = ${signed(a)}. d only moves the graph up or down.`]];
    solution.push(`So the ${ask} is ${choices[0][0]}.`);
    return pack(rand, four(choices), {
      ask, a, b, prompt: `What is the ${ask} of ${formula(fn, a, b, d)}?`, solution,
    });
  }

  const W = 400, H = 240;
  // a·sin(bx + c) + d for x in [−2π, 2π], y in [−6, 6].
  function wavePath(a, b, c, d, w, h) {
    const n = 240, round = v => Math.round(v * 100) / 100;
    const points = [];
    for (let i = 0; i <= n; i++) {
      const x = -2 * Math.PI + 4 * Math.PI * i / n;
      const y = a * Math.sin(b * x + c) + d;
      points.push(`${round(w * i / n)},${round(h * (6 - y) / 12)}`);
    }
    return 'M' + points.join(' L');
  }

  function graph({ a, b, c, d }) {
    let grid = '', labels = '';
    for (let k = -4; k <= 4; k++) {
      const x = W * (k + 4) / 8;
      grid += `M${x},0V${H}`;
      if (k && Math.abs(k) < 4) {
        labels += `<text x="${x}" y="${H / 2 + 18}">${k < 0 ? '−' : ''}${piFrac(Math.abs(k), 2)}</text>`;
      }
    }
    for (let y = -5; y <= 5; y++) {
      grid += `M0,${H * (6 - y) / 12}H${W}`;
      if (y) labels += `<text x="${W / 2 - 12}" y="${H * (6 - y) / 12 + 5}">${signed(y)}</text>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Graph of a wave from −2π to 2π">`
      + `<path d="${grid}" stroke="#cbd5e0" fill="none"/>`
      + `<path d="M0,${H / 2}H${W}M${W / 2},0V${H}" stroke="#52606d" fill="none"/>`
      + `<path d="${wavePath(a, b, c, d, W, H)}" stroke="#2b6cb0" stroke-width="3" fill="none"/>`
      // Labels last, with a white outline, so the curve never hides them.
      + `<g font-size="16" fill="#1b3a5c" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="4">${labels}</g></svg>`;
  }

  const shape = p => ({ a: p.a, b: p.b, c: p.fn === 'cos' ? Math.PI / 2 : 0, d: p.d });
  function gap(p, q) {
    const f = shape(p), g = shape(q);
    let max = 0;
    for (let i = 0; i <= 720; i++) {
      const x = -2 * Math.PI + i * Math.PI / 180;
      max = Math.max(max, Math.abs(f.a * Math.sin(f.b * x + f.c) + f.d - g.a * Math.sin(g.b * x + g.c) - g.d));
    }
    return max;
  }

  function match(rand) {
    const right = {
      fn: pick(rand, ['sin', 'cos']), a: pick(rand, [-3, -2, -1, 1, 2, 3]),
      b: pick(rand, [0.5, 1, 2, 3]), d: pick(rand, [-2, -1, 0, 1, 2]),
    };
    const change = o => Object.assign({}, right, o);
    const near = [
      change({ a: -right.a }), change({ fn: right.fn === 'sin' ? 'cos' : 'sin' }),
      ...[0.5, 1, 2, 3].map(b => change({ b })),
      ...[-2, -1, 0, 1, 2].map(d => change({ d })),
      ...[1, 2, 3].map(a => change({ a: a * Math.sign(right.a) })),
    ];
    const option = p => [formula(p.fn, p.a, p.b, p.d), p === right ? 0 : gap(p, right)];
    // value is the gap to the right curve; four() keeps gaps distinct.
    const choices = four([option(right), ...shuffle(rand, near).map(option).filter(o => o[1] > 0.5)]);
    const drawn = shape(right);
    const solution = [
      `The middle line is y = ${signed(right.d)}, so d = ${signed(right.d)}.`,
      `The curve goes ${Math.abs(right.a)} above and below it, so |a| = ${Math.abs(right.a)}.`,
      `One period is ${piFrac(right.b === 0.5 ? 4 : 2, right.b === 0.5 ? 1 : right.b)} long, so b = ${signed(right.b)}.`,
      `The value and direction at x = 0 give ${choices[0][0]}.`,
    ];
    return pack(rand, choices, { curve: drawn, figure: graph(drawn), prompt: 'Which formula matches this graph?', solution });
  }

  const generators = { exact, period, match };

  // One question per name, in mixed order, no two alike.
  function quizOf(rand, set, names) {
    const quiz = [];
    for (const name of shuffle(rand, names)) {
      let q;
      do q = set[name](rand);
      while (quiz.some(o => o.prompt === q.prompt && o.figure === q.figure));
      quiz.push(q);
    }
    return quiz;
  }
  const makeQuiz = rand => quizOf(rand, generators, ['exact', 'exact', 'period', 'period', 'match']);

  // tools: what the other topics' generators share.
  const api = { rng, generators, makeQuiz, wavePath, piFrac, tools: { pick, shuffle, pack, four, quizOf, EXACT, ANGLES } };
  if (typeof module === 'object') module.exports = api;
  else Object.assign(window, api);
})();
