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
  // choices are [text, value] or [text, value, hint for this mistake]; the first one is correct.
  function pack(rand, choices, rest) {
    const mixed = shuffle(rand, choices);
    return Object.assign(rest, {
      options: mixed.map(c => c[0]), value: mixed.map(c => c[1]), answer: mixed.indexOf(choices[0]),
    }, choices[1][2] && { hints: mixed.map(c => c[2]) });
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
  // The part of the bracket after x: + or − c·π/q.
  const phase = (c, q) => c ? (c < 0 ? ' − ' : ' + ') + piFrac(Math.abs(c), q) : '';
  function formula(fn, a, b, d, inside = '') {
    const k = Math.abs(a) === 1 ? '' : Math.abs(a) === 0.5 ? '(1/2) ' : Math.abs(a) + ' ';
    const x = (b < 0 ? '−' : '') + (Math.abs(b) === 0.5 ? 'x/2' : (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'x');
    const shift = d ? (d < 0 ? ' − ' : ' + ') + Math.abs(d) : '';
    return `y = ${a < 0 ? '−' : ''}${k}${fn}(${x}${inside})${shift}`;
  }

  // Exact values that occur at multiples of 30° and 45°: one spelling per number.
  const EXACT = [['0', 0], ['1/2', 0.5], ['√2/2', Math.SQRT1_2], ['√3/2', Math.sqrt(3) / 2],
    ['1', 1], ['√3/3', Math.sqrt(3) / 3], ['√3', Math.sqrt(3)]];
  for (const [text, v] of EXACT.slice(1)) EXACT.push(['−' + text, -v]);
  const ANGLES = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
  const exactOf = v => EXACT.find(e => Math.abs(e[1] - v) < 1e-9);

  // The unit circle with the point at deg, its height in orange and its side in blue.
  function circleFigure(deg) {
    const t = deg * Math.PI / 180, x = Math.round(80 * Math.cos(t)), y = -Math.round(80 * Math.sin(t));
    const stroke = (d, color, width) => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`;
    return `<svg viewBox="-110 -110 220 220" width="220" height="220" role="img" aria-label="Unit circle with a point at ${String(deg).replace('-', '−')} degrees">`
      + stroke('M-105,0H105M0,-105V105', '#52606d', 1.5) + '<circle r="80" fill="none" stroke="#1b3a5c" stroke-width="2"/>'
      + stroke(`M0,0L${x},${y}`, '#1b3a5c', 2) + stroke(`M0,0H${x}`, '#2b6cb0', 5) + stroke(`M${x},0V${y}`, '#dd6b20', 5)
      + `<circle cx="${x}" cy="${y}" r="6" fill="#1b3a5c"/>`
      + '<g font-size="16" fill="#1b3a5c"><text x="86" y="17">1</text><text x="7" y="-87">1</text></g></svg>';
  }

  const RULE = { sin: 'sin is the height y', cos: 'cos is the side x', tan: 'tan is y divided by x' };
  // What to check after picking the value v for fn at deg.
  function exactHint(fn, deg, v) {
    const t = deg * Math.PI / 180, right = Math[fn](t), size = f => Math.abs(Math.abs(v) - Math.abs(f(t))) < 1e-9;
    if (fn !== 'tan' && Math.abs(v) > 1) return `${fn} is never above 1 or below −1: the circle has radius 1.`;
    if (Math.abs(v + right) < 1e-9) return `The size is right. Check the sign: where on the circle is the point, and what does that say about ${fn}?`;
    if (fn === 'sin' && size(Math.cos)) return 'This looks like cos. Which one is the height of the point, and which one is the side?';
    if (fn === 'cos' && size(Math.sin)) return 'This looks like sin. Which one is the height of the point, and which one is the side?';
    if (fn === 'tan' && right && Math.abs(Math.abs(v * right) - 1) < 1e-9) return 'The fraction is upside down: tan is y/x, not x/y.';
    if (fn === 'tan' && (size(Math.sin) || size(Math.cos))) return 'This is sin or cos alone. For tan, divide y by x.';
    if (deg % 90 === 0) return `The point lands on an axis. Read its two coordinates: ${RULE[fn]}.`;
    if (v === 0) return `${fn} is 0 only when the point is on ${fn === 'cos' ? 'the y-axis' : 'the x-axis'}. Is it there?`;
    if (fn !== 'tan' && Math.abs(v) === 1) return `${fn} is 1 or −1 only at the ${fn === 'sin' ? 'top or the bottom' : 'far right or the far left'} of the circle.`;
    return 'Find the reference angle first: how many degrees is it from the point to the x-axis?';
  }

  // basic: first quadrant, in degrees. medium: one turn, in radians. hard: negative or more than one turn.
  function exact(rand, level = 'medium') {
    const fn = pick(rand, ['sin', 'cos', 'tan']);
    const at = pick(rand, ANGLES.filter(t => (fn !== 'tan' || t % 180 !== 90) && (level !== 'basic' || t <= 90) && (level !== 'hard' || t % 90)));
    const deg = level === 'hard' ? at + pick(rand, [-360, 360, 720]) : at;
    const plain = `${deg < 0 ? '−' : ''}${Math.abs(deg)}°`;
    const angle = level === 'basic' ? plain : (deg < 0 ? '−' : '') + piFrac(Math.abs(deg), 180);
    const value = (f, d) => exactOf(Math[f](d * Math.PI / 180));
    const right = value(fn, at);
    const other = fn === 'tan' ? value('sin', at) : value(fn === 'sin' ? 'cos' : 'sin', at);
    // The sign slip and the sin-cos mix-up are the common mistakes, so offer them first.
    const choices = four([right, exactOf(-right[1]), other, ...shuffle(rand, EXACT)])
      .map(([text, v], i) => i ? [text, v, exactHint(fn, at, v)] : [text, v]);
    const solution = level === 'basic' ? [] : [`${angle} = ${plain}.`];
    if (level === 'hard') {
      solution.push(`A full turn changes nothing: ${plain} ${deg < 0 ? '+ 360°' : deg > 720 ? '− 720°' : '− 360°'} = ${at}°.`);
    }
    if (level === 'basic' || at % 90 === 0) {
      solution.push(`On the unit circle ${at}° is the point (${value('cos', at)[0]}, ${value('sin', at)[0]}).`,
        `${RULE[fn]}, so ${fn}(${angle}) = ${right[0]}.`);
    } else {
      const ref = Math.min(at % 180, 180 - at % 180);
      const quadrant = ['I', 'II', 'III', 'IV'][Math.floor(at / 90)];
      solution.push(`${at}° is in quadrant ${quadrant}, where ${fn} is ${right[1] > 0 ? 'positive' : 'negative'}.`,
        `The reference angle is ${ref}°, and ${fn} ${ref}° = ${value(fn, ref)[0]}.`, `So ${fn}(${angle}) = ${right[0]}.`);
    }
    return pack(rand, choices, {
      fn, deg, prompt: `Find the exact value of ${fn}(${angle}).`, solution,
      [level === 'basic' ? 'figure' : 'solutionFigure']: circleFigure(at),
    });
  }

  // [text, number] for (p/q)·π and for a plain number.
  const turns = (p, q, hint) => [piFrac(p, q), p * Math.PI / q, hint];
  const plain = (n, hint) => [signed(n), n, hint];

  // basic: whole positive a and b. medium: signs, halves and a middle line. hard: range and sideways shift.
  function period(rand, level = 'medium') {
    if (level === 'hard') return pick(rand, [range, shiftOf])(rand);
    const basic = level === 'basic', sizes = basic ? [2, 3, 4, 5] : [0.5, 2, 3, 4, 5], signs = basic ? [1] : [-1, 1];
    const ask = pick(rand, ['period', 'amplitude']);
    const fn = pick(rand, ['sin', 'cos']);
    const a = pick(rand, signs) * pick(rand, sizes);
    const b = pick(rand, signs) * pick(rand, sizes);
    const d = basic ? 0 : pick(rand, [-4, -3, -2, -1, 1, 2, 3, 4]);
    const A = Math.abs(a), B = Math.abs(b);
    const divide = `Divide the full turn by the number in front of x, without its sign.`;
    // 2π/B with whole numbers on top and bottom (B may be 1/2).
    const right = B === 0.5 ? turns(4, 1) : turns(2, B);
    const [choices, solution] = ask === 'period'
      ? [[right,
        turns(B === 0.5 ? 1 : 2 * B, 1, 'You multiplied. A bigger number in front of x squeezes the wave, so its period gets shorter.'),
        turns(B === 0.5 ? 2 : 1, B === 0.5 ? 1 : B, 'This is half of the period. A full turn is 2π, not π.'),
        plain(B, 'This counts how many waves fit in 2π. The question asks how long one wave is.'),
        turns(2, 1, `This is the period of ${fn} x alone. How does the number in front of x change it?`),
        turns(4, 1, divide)],
      [`For y = a ${fn}(bx) + d the period is 2π/|b|.`, `Here |b| = ${signed(B)}.`]]
      : [[plain(A), plain(-A, 'Amplitude is a distance, so it is never negative.'),
        plain(2 * A, 'This is the distance from the lowest point to the highest. Amplitude is measured from the middle line.'),
        plain(B, 'This number stands in front of x: it squeezes the wave sideways.'),
        ...(basic ? [] : [plain(Math.abs(d), 'This number moves the whole wave up or down. It does not stretch it.'),
          plain(A + Math.abs(d), 'You added the shift up or down. Amplitude is measured from the middle line, not from the x-axis.')]),
        plain(3 * A, `Look only at the number in front of ${fn}.`)],
      [`For y = a ${fn}(bx) + d the amplitude is |a|.`, `Here a = ${signed(a)}.` + (basic ? '' : ' d only moves the graph up or down.')]];
    solution.push(`So the ${ask} is ${choices[0][0]}.`);
    return pack(rand, four(choices), {
      ask, a, b, prompt: `What is the ${ask} of ${formula(fn, a, b, d)}?`, solution,
    });
  }

  function range(rand) {
    const fn = pick(rand, ['sin', 'cos']), a = pick(rand, [-5, -4, -3, -2, 2, 3, 4, 5]), b = pick(rand, [2, 3, 4]);
    const d = pick(rand, [-4, -3, -2, -1, 1, 2, 3, 4]), [c, q] = pick(rand, [[1, 3], [-1, 3], [1, 4], [-1, 4], [1, 6]]), A = Math.abs(a);
    const span = (lo, hi, hint) => [`[${signed(lo)}, ${signed(hi)}]`, 100 * lo + hi, hint];
    const choices = [span(d - A, d + A),
      span(-A, A, 'You found the stretch, but the last number also moves the whole wave up or down.'),
      span(-d - A, -d + A, 'Check the direction: does the last number move the wave up or down?'),
      span(d - 1, d + 1, `You used the middle line, but the wave goes further than 1 from it. Look at the number in front of ${fn}.`)];
    const top = `${signed(d + A)}`, low = `${signed(d - A)}`;
    return pack(rand, choices, { ask: 'range', a, b, prompt: `What is the range of ${formula(fn, a, b, d, phase(c, q))}?`,
      solution: [`${fn} of anything is from −1 to 1. The part inside the brackets does not change the range.`,
        `Times ${signed(a)}: from ${signed(-A)} to ${A}.`,
        `Then ${d < 0 ? 'subtract' : 'add'} ${Math.abs(d)}: from ${low} to ${top}.`, `So the range is ${choices[0][0]}.`] });
  }

  function shiftOf(rand) {
    const fn = pick(rand, ['sin', 'cos']), a = pick(rand, [2, 3, 4, 5]), b = pick(rand, [2, 3, 4]);
    const [n, q] = pick(rand, [[1, 2], [1, 3], [1, 4], [1, 6], [2, 3]]), c = pick(rand, [-1, 1]) * n;
    const move = (p, r, left, hint) => [`${piFrac(p, r)} ${left ? 'left' : 'right'}`, (left ? 1 : -1) * p * Math.PI / r, hint];
    const right = move(n, q * b, c > 0), wave = 2 * Math.PI / b;
    // Moving by a whole number of periods looks the same, so such an option would also be true.
    const same = v => Math.abs((v - right[1]) / wave - Math.round((v - right[1]) / wave)) < 1e-9;
    const bracket = 'Take the number in front of x out of the bracket first, then read the shift.';
    const choices = four([right, ...[
      move(n, q * b, c < 0, 'The distance is right. Check the direction: x + 1 reaches every value one step earlier, so the graph goes left.'),
      move(n, q, c > 0, bracket), move(n, q, c < 0, bracket),
      move(n, 2 * q * b, c > 0, bracket), move(n, 2 * q * b, c < 0, bracket),
    ].filter(o => !same(o[1]))]);
    const x = formula(fn, a, b, 0, phase(c, q)).match(/\((.*)\)/)[1];
    return pack(rand, choices, { ask: 'shift', a, b,
      prompt: `How do you move the graph of ${formula(fn, a, b, 0)} to get ${formula(fn, a, b, 0, phase(c, q))}?`,
      solution: [`Take ${b} out: ${x} = ${b}(x ${c < 0 ? '−' : '+'} ${piFrac(n, q * b)}).`,
        `A ${c < 0 ? 'minus moves the graph right, a plus moves it left' : 'plus moves the graph left, a minus moves it right'}.`,
        `So move it ${right[0]}.`] });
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

  // Stacked fractions when frac.js is on the page.
  const label = (text, x, y, size) => typeof window === 'object' && window.mathSvg ? window.mathSvg(text, x, y, size)
    : `<text x="${x}" y="${y}">${text}</text>`;

  function graph({ a, b, c, d }) {
    let grid = '', labels = '';
    for (let k = -4; k <= 4; k++) {
      const x = W * (k + 4) / 8;
      grid += `M${x},0V${H}`;
      if (k && Math.abs(k) < 4) {
        labels += label((k < 0 ? '−' : '') + piFrac(Math.abs(k), 2), x, H / 2 + 18, 16);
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

  const shape = p => ({ a: p.a, b: p.b, c: (p.fn === 'cos' ? Math.PI / 2 : 0) + (p.c || 0) * Math.PI / 2, d: p.d });
  function gap(p, q) {
    const f = shape(p), g = shape(q);
    let max = 0;
    for (let i = 0; i <= 720; i++) {
      const x = -2 * Math.PI + i * Math.PI / 180;
      max = Math.max(max, Math.abs(f.a * Math.sin(f.b * x + f.c) + f.d - g.a * Math.sin(g.b * x + g.c) - g.d));
    }
    return max;
  }

  // basic: stretch and squeeze only. medium: flips and a middle line. hard: a sideways shift c·π/2 as well.
  function match(rand, level = 'medium') {
    const basic = level === 'basic', hard = level === 'hard';
    const right = {
      fn: hard ? 'sin' : pick(rand, ['sin', 'cos']), a: pick(rand, basic ? [1, 2, 3] : [-3, -2, -1, 1, 2, 3]),
      b: pick(rand, basic || hard ? [1, 2] : [0.5, 1, 2, 3]), c: hard ? pick(rand, [-1, 1]) : 0, d: basic ? 0 : pick(rand, [-2, -1, 0, 1, 2]),
    };
    const change = (o, hint) => [Object.assign({}, right, o), hint];
    const START = 'Look at x = 0. Where does the curve start there, and does it go up or down?';
    const near = [
      change({ a: -right.a }, START),
      ...(hard ? [change({ c: -right.c }, START), change({ c: 0 }, START)] : [change({ fn: right.fn === 'sin' ? 'cos' : 'sin' }, START)]),
      ...[0.5, 1, 2, 3].map(b => change({ b }, 'Check the period: how far along the x-axis is it from one top to the next?')),
      ...(basic ? [] : [-2, -1, 0, 1, 2]).map(d => change({ d }, 'Check the middle line: it is halfway between the lowest and the highest points.')),
      ...[1, 2, 3].map(a => change({ a: a * Math.sign(right.a) }, 'Check the height: how far does the curve go from its middle line?')),
    ];
    const option = ([p, hint]) => [formula(p.fn, p.a, p.b, p.d, phase(p.c, 2)), gap(p, right), hint];
    // value is the gap to the right curve; four() keeps gaps distinct.
    const choices = four([[option([right])[0], 0], ...shuffle(rand, near).map(option).filter(o => o[1] > 0.5)]);
    const drawn = shape(right), start = right.a * Math.sin(drawn.c), slope = right.a * right.b * Math.cos(drawn.c);
    const solution = [
      `The middle line is y = ${signed(right.d)}, so d = ${signed(right.d)}.`,
      `The curve goes ${Math.abs(right.a)} above and below it, so |a| = ${Math.abs(right.a)}.`,
      `One period is ${piFrac(right.b === 0.5 ? 4 : 2, right.b === 0.5 ? 1 : right.b)} long, so b = ${signed(right.b)}.`,
      `At x = 0 the curve is ${Math.abs(start) < 1e-9 ? `on the middle line and goes ${slope > 0 ? 'up' : 'down'}` : `at its ${start > 0 ? 'highest' : 'lowest'} point`}. This gives ${choices[0][0]}.`,
    ];
    return pack(rand, choices, { curve: drawn, figure: graph(drawn), prompt: 'Which formula matches this graph?', solution });
  }

  const generators = { exact, period, match };
  for (const make of Object.values(generators)) make.levels = ['basic', 'medium', 'hard'];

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
  const QUIZ = { a: r => exact(r, 'basic'), b: exact, c: period, d: r => period(r, 'hard'), e: match };
  const makeQuiz = rand => quizOf(rand, QUIZ, Object.keys(QUIZ));

  // tools: what the other topics' generators share.
  const api = { rng, generators, makeQuiz, wavePath, piFrac, tools: { pick, shuffle, pack, four, quizOf, EXACT, ANGLES } };
  if (typeof module === 'object') module.exports = api;
  else Object.assign(window, api);
})();
