// Graphs and sliders for the lesson decks. Needs trig.js first; also require()-able for tests.
(function () {
  const { wavePath, piFrac, tools } = typeof module === 'object' ? require('./trig.js') : window;
  const NAVY = '#1b3a5c', BLUE = '#2b6cb0', ORANGE = '#dd6b20', MUTED = '#52606d', GRID = '#b8c4d4';
  const num = (v, places = 3) => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(places).replace('-', '−');
  const plain = v => String(v).replace('-', '−');

  function circleValues(deg) {
    const t = deg * Math.PI / 180;
    return { sin: num(Math.sin(t)), cos: num(Math.cos(t)), tan: deg % 180 === 90 ? 'undefined' : num(Math.tan(t)) };
  }
  // y = a·sin(bx + c) + d with c = k·π/6 and b > 0.
  function waveFacts(a, b, k, d) {
    const shift = piFrac(Math.abs(k), 6 * b);
    return {
      amplitude: plain(Math.abs(a)),
      period: piFrac(4, 2 * b),
      shift: k ? `${shift} ${k > 0 ? 'left' : 'right'}` : 'none',
      range: `[${plain(d - Math.abs(a))}, ${plain(d + Math.abs(a))}]`,
    };
  }
  // arcsin a and arccos a in radians (and degrees), for the inverse-functions widget.
  function inverseValues(a) {
    const angle = t => `${num(t)} rad (${num(t * 180 / Math.PI, 1)}°)`;
    return { asin: angle(Math.asin(a)), acos: angle(Math.acos(a)) };
  }
  const signedFrac = deg => (deg < 0 ? '−' : '') + piFrac(Math.abs(deg), 180);
  // Angle in degrees, 0 to 359, of a point given in SVG coordinates (y down) around the origin.
  const angleAt = (x, y) => (Math.atan2(-y, x) * 180 / Math.PI + 360) % 360;
  // Readout for the circle-to-wave trace.
  function traceText(deg) {
    return `θ = ${Math.round(deg)}° (${num(deg * Math.PI / 180)} rad) · sin θ = ${num(Math.sin(deg * Math.PI / 180))}`;
  }
  // The point of y = sin x at angle deg, and its mirror image on y = arcsin x.
  function mirrorValues(deg) {
    const t = deg * Math.PI / 180, x = num(t), y = num(Math.sin(t));
    return { sin: `(${x}, ${y})`, arcsin: `(${y}, ${x})` };
  }

  // Angle game. A round asks for one angle; deg is in (−180, 180].
  const ARCS = { arcsin: [Math.asin, 'sin', '[−π/2, π/2]'], arccos: [Math.acos, 'cos', '[0, π]'],
    arctan: [Math.atan, 'tan', '(−π/2, π/2)'] };
  const ROUNDS = {
    radians: [30, 45, 60, 90, 120, 135, 150, 180, -30, -45, -60, -90, -120, -135, -150]
      .map(deg => ({ prompt: `Put the point at θ = ${signedFrac(deg)}.`, deg })),
    // Answers of 0 are left out: the point starts there.
    inverse: Object.entries(ARCS).flatMap(([arc, [f]]) => tools.EXACT
      .filter(([, v]) => arc === 'arctan' ? [1 / 3, 1, 3].some(q => Math.abs(v * v - q) < 1e-9)
        : Math.abs(v) <= 1 && Math.abs(v * v - 1 / 3) > 1e-9)
      .map(([text, v]) => ({ prompt: `Put the point at θ = ${arc}(${text}).`, deg: Math.round(f(v) * 180 / Math.PI), arc }))
      .filter(r => r.deg)),
  };
  function checkAngle(round, point) {
    // Name the point with a negative angle only when the round does: inverse answers, or a negative target.
    const d = (point % 360 + 360) % 360;
    const deg = (round.arc ? d > 180 : round.deg < 0 && d >= 180) ? d - 360 : d;
    const diff = ((deg - round.deg) % 360 + 360) % 360;
    const here = `${plain(deg)}° = ${signedFrac(deg)}`;
    if (!round.arc) {
      // A negative target is the same point on the circle as target + 360°.
      return { ok: !diff, message: diff ? `✗ Not yet: your point is at ${here}.`
        : `✓ Correct: ${signedFrac(round.deg)} = ${plain(round.deg)}°.` };
    }
    if (!diff) return { ok: true, message: `✓ Correct: θ = ${signedFrac(round.deg)}.` };
    const [, fn, range] = ARCS[round.arc], value = d => Math[fn](d * Math.PI / 180);
    return { ok: false, message: Math.abs(value(deg) - value(round.deg)) < 1e-9
      ? `✗ This angle has the right ${fn}, but ${round.arc} must be in ${range}.`
      : `✗ Not yet: at ${here}, ${fn} θ is ${fn === 'tan' && Math.abs(deg) === 90 ? 'undefined' : num(value(deg))}.` };
  }
  // The explorer graph: straight pieces through these points, so zeros and turning points are whole numbers.
  const ZIGZAG = [[-4, -2], [-1, 4], [2, -2], [4, 2]];
  function zigzag(x) {
    const i = ZIGZAG.findIndex((p, k) => k && x <= p[0]);
    const [[x0, y0], [x1, y1]] = [ZIGZAG[i - 1], ZIGZAG[i]];
    return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  function zigzagInfo(x) {
    const trend = x === -1 ? 'maximum' : x === 2 || x === -4 ? 'minimum' : x > -1 && x < 2 ? 'decreasing' : 'increasing';
    return { y: zigzag(x), trend, zero: Math.abs(zigzag(x)) < 1e-9 };
  }
  // y = a·f(x − h) + k for f(x) = x², |x| or √x.
  function transformFacts(base, a, h, k) {
    const inside = h ? `x ${h > 0 ? '−' : '+'} ${Math.abs(h)}` : 'x';
    const core = base === 'square' ? (h ? `(${inside})²` : 'x²') : base === 'abs' ? `|${inside}|` : h ? `√(${inside})` : '√x';
    const lead = a === 1 ? '' : a === -1 ? '−' : a === 0 ? '0·' : plain(a) + (base === 'square' && !h ? '·' : '');
    return {
      formula: `y = ${lead}${core}${k ? (k > 0 ? ' + ' : ' − ') + Math.abs(k) : ''}`,
      domain: base === 'sqrt' ? `[${plain(h)}, ∞)` : 'all real x',
      range: a > 0 ? `[${plain(k)}, ∞)` : a < 0 ? `(−∞, ${plain(k)}]` : `{${plain(k)}}`,
    };
  }
  // Rounds of the even / odd / neither game.
  const PARITY = [
    ['even', 'y = x² − 2', x => x * x - 2], ['even', 'y = |x| − 1', x => Math.abs(x) - 1],
    ['even', 'y = x⁴/8 − x²', x => x ** 4 / 8 - x * x], ['even', 'y = 3 − |x|', x => 3 - Math.abs(x)],
    ['odd', 'y = x³/4', x => x ** 3 / 4], ['odd', 'y = x³/4 − x', x => x ** 3 / 4 - x],
    ['odd', 'y = 1/x', x => 1 / x], ['odd', 'y = −2x', x => -2 * x],
    ['neither', 'y = x + 1', x => x + 1], ['neither', 'y = (x − 1)²', x => (x - 1) ** 2],
    ['neither', 'y = √x', x => Math.sqrt(x), 'The domain [0, ∞) is not symmetric about 0, so f is neither even nor odd.'],
    ['neither', 'y = |x − 2|', x => Math.abs(x - 2)],
  ].map(([kind, text, fn, why]) => ({ kind, text, fn, why }));
  // The function machine: f(x) = 2x − 1 and g(x) = x², applied inner first.
  const MACHINE = { f: x => 2 * x - 1, g: x => x * x };
  function machineSteps(order, x) {
    const [second, first] = order, middle = MACHINE[first](x);
    return { first, second, middle, out: MACHINE[second](middle) };
  }

  // Trigonometric equations: the heights the dragged line stops at.
  const HEIGHTS = [['0', 0], ['1/2', 0.5], ['√2/2', Math.SQRT1_2], ['√3/2', Math.sqrt(3) / 2], ['1', 1], ['3/2', 1.5]];
  const mirrored = list => [...list.slice(1).reverse().map(([t, v]) => ['−' + t, -v]), ...list];
  const STOPS = { sin: mirrored(HEIGHTS), cos: mirrored(HEIGHTS),
    tan: mirrored([['0', 0], ['√3/3', Math.sqrt(3) / 3], ['1', 1], ['√3', Math.sqrt(3)]]) };
  // Only that deck loads equations.js, so look it up when needed.
  const equations = () => typeof module === 'object' ? require('./equations.js') : window.equationSet;
  // The solution of fn x = a, or of fn x op a, for stop number i.
  function levelText(fn, i, op) {
    const { solve, solutionText, range, rangeText } = equations(), a = STOPS[fn][i][1];
    if (!op) return solutionText(solve(fn, a));
    if (fn === 'tan' || Math.abs(a) < 1) return rangeText(range(fn, op, a));
    const above = op === '>' || op === '≥', loose = op === '≥' || op === '≤';
    // At a = ±1 and beyond, the line no longer splits the circle into two arcs.
    if (Math.abs(a) > 1) return above === a < 0 ? 'every x' : 'no solution';
    if (above === a < 0) return loose ? 'every x' : `every x except ${solutionText(solve(fn, a))}`;
    return loose ? solutionText(solve(fn, a)) : 'no solution';
  }
  const OP = { '>': (p, a) => p > a + 1e-9, '<': (p, a) => p < a - 1e-9, '≥': (p, a) => p > a - 1e-9, '≤': (p, a) => p < a + 1e-9 };
  const satisfies = (fn, x, op, a) => !(fn === 'tan' && Math.abs(Math.cos(x)) < 1e-9) && OP[op](Math[fn](x), a);
  // Rounds of the click-the-solutions game.
  const ROUND_SPECS = [['sin', '1/2'], ['sin', '−√2/2'], ['sin', '√3/2'], ['sin', '1'], ['sin', '0'], ['cos', '1/2'],
    ['cos', '−√3/2'], ['cos', '−1'], ['cos', '0'], ['tan', '1'], ['tan', '−√3'], ['tan', '√3/3']].map(([fn, text]) => ({
    fn, a: STOPS[fn].find(s => s[0] === text)[1], prompt: `Click every x in [0, 2π) with ${fn} x = ${text}.`,
  }));
  const solves = (round, deg) => Math.abs(Math[round.fn](deg * Math.PI / 180) - round.a) < 1e-9;
  function checkPicks(round, picks) {
    const wrong = picks.filter(d => !solves(round, d)).length;
    const missing = tools.ANGLES.filter(d => solves(round, d) && !picks.includes(d)).length;
    if (!wrong && !missing) return { ok: true, message: '✓ Correct: you found every solution.' };
    const parts = [wrong && `${wrong} chosen ${wrong > 1 ? 'points are' : 'point is'} not a solution`,
      missing && `${missing} ${missing > 1 ? 'solutions are' : 'solution is'} still missing`];
    return { ok: false, message: `✗ ${parts.filter(Boolean).join('; ')}.` };
  }

  // Derivative: the secant of y = x²/2 through x = 1 and x = 1 + h (the tangent when h = 0).
  const secant = h => 1 + h / 2;
  const cubic = { f: x => x * x * x / 3 - x, df: x => x * x - 1 };
  // Volume of the open box cut from a 12 by 12 sheet with corner squares of side x.
  const boxVolume = x => x * (12 - 2 * x) ** 2;
  const CURVES = {
    cup: ['y = x²/4', x => x * x / 4, x => x / 2, [-3, -1, 1, 2, 3]],
    cap: ['y = 3 − x²/2', x => 3 - x * x / 2, x => -x, [-1.5, -1, 0, 1, 2]],
    cubic: ['y = x³/4 − x', x => x * x * x / 4 - x, x => 3 * x * x / 4 - 1, [-2, 0, 2]],
  };
  const SLOPE_ROUNDS = Object.values(CURVES).flatMap(([name, f, df, xs]) => xs.map(x => ({ name, f, x, m: df(x) })));
  // Slope, to the nearest half and at most 4 either way, of the line to a point (dx, dy) away, y up.
  const slopeThrough = (dx, dy) => Math.max(-4, Math.min(4, Math.round(2 * (dx ? dy / dx : Math.sign(dy) * 4)) / 2));

  if (typeof module === 'object') {
    module.exports = { secant, cubic, boxVolume, SLOPE_ROUNDS, slopeThrough, STOPS, levelText, satisfies, ROUND_SPECS, checkPicks, circleValues, waveFacts, inverseValues, angleAt, traceText, mirrorValues, ROUNDS, checkAngle,
      zigzag, zigzagInfo, transformFacts, PARITY, machineSteps };
    return;
  }
  const { keepKeys, draggable } = window.interact;
  // Real fractions when frac.js is on the page.
  const put = (node, text) => { if (window.mathHtml) node.innerHTML = window.mathHtml(text); else node.textContent = text; };
  const piLabel = (text, x, y, size) => window.mathSvg ? window.mathSvg(text, x, y, size) : `<text x="${x}" y="${y}">${text}</text>`;
  document.querySelectorAll('.widget').forEach(keepKeys);

  const svg = (box, w, h, label, body) =>
    `<svg viewBox="${box}" width="${w}" height="${h}" role="img" aria-label="${label}">${body}</svg>`;
  const line = (d, color, width = 1, extra = '') =>
    `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" ${extra}/>`;

  // Axes for x in [−2π, 2π], y in [−r, r]. Same pixel mapping as wavePath, cropped by the viewBox.
  function plot(r, w, h, label, curves) {
    const full = h * 6 / r, top = (full - h) / 2, X = k => w * (k + 4) / 8, Y = y => full * (6 - y) / 12;
    let grid = '', text = '';
    for (let k = -4; k <= 4; k++) {
      grid += `M${X(k)},${top}v${h}`;
      if (k && Math.abs(k) < 4) text += piLabel((k < 0 ? '−' : '') + piFrac(Math.abs(k), 2), X(k), Y(0) + 20, 18);
    }
    for (let y = -Math.floor(r); y <= r; y++) {
      grid += `M0,${Y(y)}h${w}`;
      if (y && Math.abs(y) < r) text += `<text x="${w / 2 - 12}" y="${Y(y) + 5}">${plain(y)}</text>`;
    }
    return svg(`0 ${top} ${w} ${h}`, w, h, label, line(grid, GRID)
      + line(`M0,${Y(0)}H${w}M${w / 2},${top}v${h}`, MUTED, 2) + curves(full, X, Y)
      + `<g font-size="18" fill="${NAVY}" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="4">${text}</g>`);
  }

  function tanCurves(w) {
    return (full, X, Y) => {
      let curve = '', poles = '';
      // Branch k is centred on x = kπ; X counts in quarter-turns of π/2.
      for (let k = -2; k <= 2; k++) {
        const points = [];
        for (let i = -60; i <= 60; i++) {
          const u = i / 60 * 1.45, x = k * Math.PI + u;
          points.push(`${w * (x + 2 * Math.PI) / (4 * Math.PI)},${Y(Math.tan(u))}`);
        }
        curve += 'M' + points.join(' L');
      }
      for (const k of [-3, -1, 1, 3]) poles += `M${X(k)},${Y(6)}V${Y(-6)}`;
      return line(poles, ORANGE, 2, 'stroke-dasharray="7 6"') + line(curve, BLUE, 3);
    };
  }

  for (const el of document.querySelectorAll('.plot')) {
    const fn = el.dataset.fn;
    el.innerHTML = fn === 'tan'
      ? plot(4, 800, 340, 'Graph of y = tan x with dashed asymptotes', tanCurves(800))
      : plot(1.5, 800, 240, `Graph of y = ${fn} x from −2π to 2π`,
        full => line(wavePath(1, 1, fn === 'cos' ? Math.PI / 2 : 0, 0, 800, full), BLUE, 3));
  }

  const R = 150;
  const unitCircle = () => line('M-150,-170V170M-75,-170V170M75,-170V170M150,-170V170M-170,-150H170M-170,-75H170M-170,75H170M-170,150H170', GRID)
    + line('M-175,0H175M0,-175V175', MUTED, 2) + `<circle r="${R}" fill="none" stroke="${NAVY}" stroke-width="2"/>`
    + `<g font-size="14" fill="${NAVY}"><text x="164" y="18">1</text><text x="18" y="-156">1</text></g>`;
  // The draggable point: a halo marks it as something to grab.
  const knob = (x, y, color = NAVY) => `<circle cx="${x}" cy="${y}" r="18" fill="${color}" opacity=".2"/>`
    + `<circle cx="${x}" cy="${y}" r="8" fill="${color}"/>`;

  // For trig_widgets.js.
  window.widgetKit = { svg, line, plot, tanCurves, unitCircle, knob, put, R };

  for (const el of document.querySelectorAll('.circle-widget')) {
    const slider = el.querySelector('input');
    const sync = draggable(el.querySelector('.figure'), {
      label: 'Point on the unit circle', min: 0, max: 360, step: 5, wrap: true, at: angleAt,
      get: () => +slider.value, set: v => { slider.value = v; draw(); }, text: v => `${v} degrees`,
    });
    const draw = () => {
      const deg = +slider.value, t = deg * Math.PI / 180;
      const x = R * Math.cos(t), y = -R * Math.sin(t), v = circleValues(deg);
      el.querySelector('.figure').innerHTML = svg('-190 -180 380 360', 400, 370, `Unit circle, point at ${deg} degrees`,
        unitCircle() + line(`M0,0L${x},${y}`, NAVY, 2) + line(`M0,0H${x}`, BLUE, 6) + line(`M${x},0V${y}`, ORANGE, 6)
        + knob(x, y));
      const angle = `${deg}° = ${piFrac(deg, 180)}`;
      put(el.querySelector('output'), angle);
      slider.setAttribute('aria-valuetext', angle);
      // Before the definition the two lengths are only "height" and "side".
      const early = el.dataset.names === 'plain';
      el.querySelector('.readout').innerHTML = `<span style="color:${ORANGE}">${early ? 'height' : 'sin θ'} = ${v.sin}</span> &emsp; `
        + `<span style="color:${BLUE}">${early ? 'side' : 'cos θ'} = ${v.cos}</span>` + (early ? '' : ` &emsp; tan θ = ${v.tan}`);
      sync();
    };
    slider.addEventListener('input', draw);
    draw();
  }

  for (const el of document.querySelectorAll('.wave-widget')) {
    const sliders = [...el.querySelectorAll('input')];
    const draw = () => {
      const [a, b, k, d] = sliders.map(s => +s.value), c = k * Math.PI / 6, f = waveFacts(a, b, k, d);
      const shown = [plain(a), plain(b), (k < 0 ? '−' : '') + piFrac(Math.abs(k), 6), plain(d)];
      el.querySelectorAll('output').forEach((o, i) => { put(o, shown[i]); });
      sliders.forEach((s, i) => s.setAttribute('aria-valuetext', shown[i]));
      el.querySelector('.figure').innerHTML = plot(6, 800, 340, `Graph with a = ${a}, b = ${b}, c = ${shown[2]}, d = ${d}`,
        full => line(wavePath(1, 1, 0, 0, 800, full), MUTED, 2, 'stroke-dasharray="6 5"')
          + line(wavePath(a, b, c, d, 800, full), BLUE, 3));
      put(el.querySelector('.readout'), (a ? `Amplitude ${f.amplitude} · period ${f.period} · shift ${f.shift}` : 'a = 0: a flat line')
        + ` · range ${f.range}`);
    };
    sliders.forEach(s => s.addEventListener('input', draw));
    draw();
  }

  // y = arcsin x, arccos x or arctan x; y ticks every π/2.
  const INVERSE = {
    asin: { fn: Math.asin, x: 1.5, lo: -2, hi: 2, ticks: [-1, 1], ends: [-1, 1] },
    acos: { fn: Math.acos, x: 1.5, lo: -0.5, hi: 3.6, ticks: [-1, 1], ends: [-1, 1] },
    atan: { fn: Math.atan, x: 8, lo: -2.2, hi: 2.2, ticks: [-6, -4, -2, 2, 4, 6], ends: [] },
  };
  for (const el of document.querySelectorAll('.inverse-plot')) {
    const name = el.dataset.fn, { fn, x: r, lo, hi, ticks, ends } = INVERSE[name], w = 800, h = 280;
    const X = x => w * (x + r) / (2 * r), Y = y => h * (hi - y) / (hi - lo);
    let grid = '', text = '', poles = '';
    for (const x of ticks) {
      grid += `M${X(x)},0v${h}`;
      text += `<text x="${X(x)}" y="${Y(0) + 20}">${plain(x)}</text>`;
    }
    for (const k of [-1, 1, 2]) {
      const y = k * Math.PI / 2;
      if (y < lo || y > hi) continue;
      grid += `M0,${Y(y)}h${w}`;
      // arccos crosses the y-axis at π/2 falling, so its labels go on the right.
      text += `<text x="${w / 2 + (name === 'acos' ? 24 : -24)}" y="${Y(y) - 5}">${k < 0 ? '−' : ''}${piFrac(Math.abs(k), 2)}</text>`;
      if (name === 'atan') poles += `M0,${Y(y)}h${w}`;
    }
    const from = ends.length ? ends[0] : -r, to = ends.length ? ends[1] : r;
    const points = [];
    for (let i = 0; i <= 400; i++) {
      // Cosine spacing puts more points near the ends, where arcsin and arccos are steep.
      const x = (from + to) / 2 - (to - from) / 2 * Math.cos(Math.PI * i / 400);
      points.push(`${X(x)},${Y(fn(x))}`);
    }
    el.innerHTML = svg(`0 0 ${w} ${h}`, w, h, `Graph of y = arc${name.slice(1)} x`, line(grid, GRID)
      + line(`M0,${Y(0)}H${w}M${w / 2},0V${h}`, MUTED, 2) + line(poles, ORANGE, 2, 'stroke-dasharray="7 6"')
      + line('M' + points.join(' L'), BLUE, 3)
      + ends.map(x => `<circle cx="${X(x)}" cy="${Y(fn(x))}" r="6" fill="${BLUE}"/>`).join('')
      + `<g font-size="18" fill="${NAVY}" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="4">${text}</g>`);
  }

  for (const el of document.querySelectorAll('.inverse-widget')) {
    const slider = el.querySelector('input');
    const draw = () => {
      const a = +slider.value, b = Math.sqrt(1 - a * a), R = 150, v = inverseValues(a);
      // Angle arc from 0 to t at radius r; SVG y points down.
      const arc = (t, r, color) => line(`M${r},0A${r},${r} 0 0 ${t > 0 ? 0 : 1} ${r * Math.cos(t)},${-r * Math.sin(t)}`, color, 5);
      const dot = (x, y, color) => line(`M0,0L${x},${y}`, color, 3) + `<circle cx="${x}" cy="${y}" r="8" fill="${color}"/>`;
      el.querySelector('.figure').innerHTML = svg('-190 -180 380 360', 400, 370, `Unit circle: arcsin and arccos of ${num(a, 2)}`,
        line('M-175,0H175M0,-175V175', MUTED, 2) + `<circle r="${R}" fill="none" stroke="${NAVY}" stroke-width="2"/>`
        + line(`M-175,${-a * R}H175`, ORANGE, 2, 'stroke-dasharray="7 6"') + line(`M${a * R},-175V175`, BLUE, 2, 'stroke-dasharray="7 6"')
        + arc(Math.asin(a), 45, ORANGE) + arc(Math.acos(a), 62, BLUE)
        + dot(b * R, -a * R, ORANGE) + dot(a * R, -b * R, BLUE)
        + `<g font-size="14" fill="${NAVY}"><text x="156" y="16">1</text><text x="6" y="-156">1</text></g>`);
      el.querySelector('output').textContent = num(a, 2);
      slider.setAttribute('aria-valuetext', `a = ${num(a, 2)}`);
      el.querySelector('.readout').innerHTML = `<span style="color:${ORANGE};white-space:nowrap">arcsin a = ${v.asin}</span> &emsp; `
        + `<span style="color:${BLUE};white-space:nowrap">arccos a = ${v.acos}</span> &emsp; sum = π/2`;
    };
    slider.addEventListener('input', draw);
    draw();
  }

  // Press play: the height of the turning point draws y = sin x.
  for (const el of document.querySelectorAll('.trace-widget')) {
    const [play, reset] = el.querySelectorAll('button'), readout = el.querySelector('.readout');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let deg = 0, frame = 0, last;
    const X = d => 300 + 480 * d / 360, Y = d => 140 - 110 * Math.sin(d * Math.PI / 180);
    const draw = () => {
      const x = 140 + 110 * Math.cos(deg * Math.PI / 180), y = Y(deg);
      let ticks = '', labels = '', curve = `M${X(0)},${Y(0)}`;
      for (let k = 1; k <= 4; k++) {
        ticks += `M${X(90 * k)},20v240`;
        labels += piLabel(piFrac(k, 2), X(90 * k), 270, 20);
      }
      for (let d = 2; d < deg; d += 2) curve += `L${X(d)},${Y(d)}`;
      el.querySelector('.figure').innerHTML = svg('0 0 800 300', 800, 300,
        `A point turning on the unit circle draws y = sin x, now at ${Math.round(deg)} degrees`,
        line(ticks + 'M300,30H780M300,250H780', GRID) + line('M15,140H790M140,15V265M300,15V265', MUTED, 2)
        + `<circle cx="140" cy="140" r="110" fill="none" stroke="${NAVY}" stroke-width="2"/>`
        + line(`M${x},${y}H${X(deg)}`, MUTED, 2, 'stroke-dasharray="6 5"') + line(`M140,140L${x},${y}`, NAVY, 2)
        + line(`M${x},140V${y}`, ORANGE, 6) + line(curve + `L${X(deg)},${y}`, BLUE, 4)
        + `<circle cx="${x}" cy="${y}" r="8" fill="${NAVY}"/><circle cx="${X(deg)}" cy="${y}" r="8" fill="${BLUE}"/>`
        + `<g font-size="20" fill="${NAVY}" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="4">`
        + `${labels}<text x="285" y="36">1</text><text x="282" y="256">−1</text></g>`);
      // Announced only when still, not on every animation frame.
      readout.setAttribute('aria-live', frame ? 'off' : 'polite');
      readout.textContent = traceText(deg);
    };
    const label = () => { play.textContent = still.matches ? 'Step 30°' : frame ? 'Pause' : 'Play'; };
    const stop = () => { cancelAnimationFrame(frame); frame = 0; label(); draw(); };
    const tick = now => {
      // One turn in 8 s; leaving the slide pauses.
      deg = Math.min(360, deg + (last ? (now - last) * 0.045 : 0));
      last = now;
      if (deg === 360 || !el.closest('section').classList.contains('present')) return stop();
      frame = requestAnimationFrame(tick);
      draw();
    };
    play.addEventListener('click', () => {
      if (frame) return stop();
      if (deg >= 360) deg = 0;
      if (still.matches) { deg = Math.min(360, 30 * (Math.floor(deg / 30) + 1)); return draw(); }
      last = 0;
      frame = requestAnimationFrame(tick);
      label();
    });
    reset.addEventListener('click', () => { deg = 0; stop(); });
    still.addEventListener('change', stop);
    stop();
  }

  // Drag along y = sin x; the button reveals the mirror line and y = arcsin x.
  for (const el of document.querySelectorAll('.mirror-widget')) {
    const button = el.querySelector('button'), S = 120, rad = d => d * Math.PI / 180;
    let deg = 45, shown = false;
    const clamp = d => Math.min(90, Math.max(-90, d));
    const sync = draggable(el.querySelector('.figure'), {
      label: 'Point on y = sin x', min: -90, max: 90, step: 5, snap: 1,
      get: () => deg, set: v => { deg = v; draw(); },
      text: v => `sine point ${mirrorValues(v).sin}` + (shown ? `, arcsine point ${mirrorValues(v).arcsin}` : ''),
      at: (px, py) => {
        const x = px / S, y = -py / S, a = clamp(x * 180 / Math.PI), b = clamp(y * 180 / Math.PI);
        // Once the mirror is shown, either of the two points can be dragged.
        return shown && Math.hypot(x - Math.sin(rad(b)), y - rad(b)) < Math.hypot(x - rad(a), y - Math.sin(rad(a))) ? b : a;
      },
    });
    const curve = swap => {
      const points = [];
      for (let d = -90; d <= 90; d += 3) {
        const p = [rad(d), Math.sin(rad(d))], [x, y] = swap ? [p[1], p[0]] : p;
        points.push(`${S * x},${-S * y}`);
      }
      return 'M' + points.join(' L');
    };
    const draw = () => {
      const t = rad(deg), x = S * t, y = -S * Math.sin(t), v = mirrorValues(deg), E = 1.75 * S;
      const name = (px, py, text) => `<text x="${px}" y="${py}">${text}</text>`;
      el.querySelector('.figure').innerHTML = svg(`${-E} ${-E} ${2 * E} ${2 * E}`, 420, 420,
        shown ? 'y = sin x and its mirror image y = arcsin x in the line y = x' : 'y = sin x from −π/2 to π/2',
        line([-1, 1].map(k => `M${k * S},${-E}V${E}M${-E},${k * S}H${E}`).join(''), GRID)
        + line(`M${-E},0H${E}M0,${-E}V${E}`, MUTED, 2)
        + (shown ? line(`M${-E},${E}L${E},${-E}`, MUTED, 2, 'stroke-dasharray="3 6"')
          + line(curve(true), ORANGE, 4, 'stroke-dasharray="12 5"') + line(`M${x},${y}L${-y},${-x}`, NAVY, 2, 'stroke-dasharray="5 4"')
          + knob(-y, -x, ORANGE) : '')
        + line(curve(false), BLUE, 4) + knob(x, y, BLUE)
        + `<g font-size="18" fill="${NAVY}" paint-order="stroke" stroke="#fff" stroke-width="4">`
        + name(S + 4, 20, '1') + name(5, -S - 5, '1') + name(132, -80, 'y = sin x')
        + (shown ? name(5, -185, 'y = arcsin x') + name(160, -188, 'y = x') : '') + '</g>');
      el.querySelector('.readout').innerHTML = `<span style="color:${BLUE};white-space:nowrap">on sin: ${v.sin}</span>`
        + (shown ? ` &emsp; <span style="color:${ORANGE};white-space:nowrap">on arcsin: ${v.arcsin}</span> &emsp; x and y swap` : '');
      sync();
    };
    button.addEventListener('click', () => {
      shown = !shown;
      button.setAttribute('aria-pressed', shown);
      button.classList.toggle('act', shown);
      draw();
    });
    draw();
  }

  // Game: drag the point to the asked angle, then check.
  for (const el of document.querySelectorAll('.angle-game')) {
    const rounds = ROUNDS[el.dataset.game], signed = el.dataset.game === 'inverse';
    const [check, next] = el.querySelectorAll('button'), result = el.querySelector('.readout');
    let round, deg, score = 0, solved;
    const sync = draggable(el.querySelector('.figure'), {
      label: 'Your point on the unit circle', min: 0, max: 360, step: 15, wrap: true, at: angleAt,
      get: () => deg, set: v => { deg = v % 360; result.textContent = ''; draw(); },
      text: v => `${signed && v > 180 ? v - 360 : v} degrees`,
    });
    const draw = () => {
      const x = R * Math.cos(deg * Math.PI / 180), y = -R * Math.sin(deg * Math.PI / 180);
      el.querySelector('.figure').innerHTML = svg('-190 -180 380 360', 360, 340, 'Unit circle with your point',
        unitCircle() + line(`M0,0L${x},${y}`, NAVY, 3) + knob(x, y));
      sync();
    };
    const start = () => {
      let pick;
      do pick = tools.pick(Math.random, rounds); while (pick === round);
      round = pick;
      deg = 0;
      solved = false;
      put(el.querySelector('.prompt'), round.prompt);
      result.textContent = '';
      draw();
    };
    check.addEventListener('click', () => {
      const r = checkAngle(round, deg);
      if (r.ok && !solved) { score++; solved = true; }
      el.querySelector('.score').textContent = `Solved: ${score}`;
      put(result, r.message);
    });
    next.addEventListener('click', start);
    start();
  }

  // Square grid from −r to r, s pixels per unit, origin in the middle, y up.
  const PINK = '#c53030', GREEN = '#2f855a';
  function axes(r, s, step = 1) {
    let grid = '', text = '';
    for (let k = -r; k <= r; k++) {
      grid += `M${k * s},${-r * s}V${r * s}M${-r * s},${k * s}H${r * s}`;
      if (k && Math.abs(k) < r && k % step === 0) {
        text += `<text x="${k * s}" y="17" text-anchor="middle">${plain(k)}</text><text x="-7" y="${-k * s + 5}" text-anchor="end">${plain(k)}</text>`;
      }
    }
    return line(grid, GRID) + line(`M${-r * s},0H${r * s}M0,${-r * s}V${r * s}`, MUTED, 2)
      + `<g font-size="15" fill="${NAVY}" paint-order="stroke" stroke="#fff" stroke-width="3">${text}</g>`;
  }
  // Path of y = fn(x) on [−r, r]; breaks where fn is undefined or leaves the picture.
  function curve(fn, r, s) {
    let d = '', pen = 'M';
    for (let i = -20 * r; i <= 20 * r; i++) {
      const x = i / 20, y = fn(x);
      if (!Number.isFinite(y) || Math.abs(y) > r + 1) { pen = 'M'; continue; }
      d += `${pen}${x * s},${-y * s}`;
      pen = 'L';
    }
    return d;
  }
  // Curves run a unit past the grid; the svg box can be wider than the viewBox, so clip them.
  let clips = 0;
  const clipBox = (x, y, w, h, body) => `<clipPath id="clip${++clips}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`
    + `<g clip-path="url(#clip${clips})">${body}</g>`;
  const clipped = (r, s, body) => clipBox(-r * s, -r * s, 2 * r * s, 2 * r * s, body);
  const frame = (r, s, label, body) => svg(`${-r * s} ${-r * s} ${2 * r * s} ${2 * r * s}`, 2 * r * s, 2 * r * s, label,
    axes(r, s) + clipped(r, s, body));
  const press = (buttons, on) => buttons.forEach(b => {
    b.setAttribute('aria-pressed', b === on);
    b.classList.toggle('act', b === on);
  });

  // Drag along the zigzag: the value, the trend and the zeros.
  for (const el of document.querySelectorAll('.explore-widget')) {
    const S = 40;
    let x = 0;
    const COLOR = { increasing: GREEN, decreasing: PINK, maximum: ORANGE, minimum: ORANGE };
    const sync = draggable(el.querySelector('.figure'), {
      label: 'Point on the graph of f', min: -4, max: 4, step: 0.5,
      get: () => x, set: v => { x = v; draw(); }, at: px => px / S,
      text: v => `x ${v}, f of x ${zigzagInfo(v).y}, ${zigzagInfo(v).trend}`,
    });
    const draw = () => {
      const i = zigzagInfo(x), px = x * S, py = -i.y * S;
      const piece = (a, b) => `M${a * S},${-zigzag(a) * S}L${b * S},${-zigzag(b) * S}`;
      el.querySelector('.figure').innerHTML = svg(`${-5 * S} ${-5 * S} ${10 * S} ${8.5 * S}`, 470, 400,
        'Graph of f made of three straight pieces, x from −4 to 4',
        axes(5, S) + line(piece(-4, -1) + piece(2, 4), GREEN, 4) + line(piece(-1, 2), PINK, 4, 'stroke-dasharray="11 5"')
        + [-3, 1, 3].map(z => `<circle cx="${z * S}" cy="0" r="5" fill="${NAVY}"/>`).join('')
        + [-4, 4].map(e => `<circle cx="${e * S}" cy="${-zigzag(e) * S}" r="6" fill="${NAVY}"/>`).join('')
        + line(`M${px},0V${py}H0`, COLOR[i.trend], 2, 'stroke-dasharray="4 4"') + knob(px, py, COLOR[i.trend]));
      el.querySelector('.readout').innerHTML = `x = ${plain(x)} &emsp; f(x) = ${plain(i.y)} &emsp; `
        + `<b style="color:${COLOR[i.trend]}">${i.trend}</b>${i.zero ? ' &emsp; <b>a zero of f</b>' : ''}`;
      sync();
    };
    draw();
  }

  // Sliders shift, stretch and flip a parent graph.
  const BASES = { square: x => x * x, abs: Math.abs, sqrt: Math.sqrt };
  for (const el of document.querySelectorAll('.transform-widget')) {
    const sliders = [...el.querySelectorAll('input')], buttons = [...el.querySelectorAll('button')];
    let base = 'square';
    const draw = () => {
      const [a, h, k] = sliders.map(s => +s.value), f = BASES[base], facts = transformFacts(base, a, h, k);
      el.querySelectorAll('output').forEach((o, i) => { o.textContent = plain([a, h, k][i]); });
      sliders.forEach((s, i) => s.setAttribute('aria-valuetext', plain([a, h, k][i])));
      const moved = x => a * f(x - h) + k;
      el.querySelector('.figure').innerHTML = frame(6, 28, `Graph of ${facts.formula}`,
        line(curve(f, 6, 28), MUTED, 2, 'stroke-dasharray="6 5"') + line(curve(moved, 6, 28), BLUE, 4)
        + (Math.abs(k) <= 6 ? `<circle cx="${h * 28}" cy="${-k * 28}" r="6" fill="${ORANGE}"/>` : ''));
      el.querySelector('.readout').innerHTML = `<b style="color:${BLUE}">${facts.formula}</b> &emsp; `
        + `<span style="white-space:nowrap">domain ${facts.domain}</span> &emsp; <span style="white-space:nowrap">range ${facts.range}</span>`;
    };
    sliders.forEach(s => s.addEventListener('input', draw));
    buttons.forEach(b => b.addEventListener('click', () => { base = b.dataset.base; press(buttons, b); draw(); }));
    press(buttons, buttons[0]);
    draw();
  }

  // Game: is the graph even, odd or neither? Answering shows f(−x).
  const WHY = {
    even: 'f(−x) = f(x): the y-axis mirrors the graph onto itself.',
    odd: 'f(−x) = −f(x): a half-turn about the origin keeps the graph.',
    neither: 'Neither f(−x) = f(x) nor f(−x) = −f(x) holds for all x of a symmetric domain.',
  };
  for (const el of document.querySelectorAll('.parity-game')) {
    const buttons = [...el.querySelectorAll('[data-kind]')], next = el.querySelector('.next');
    const result = el.querySelector('.readout');
    let round, score = 0, tried;
    const draw = reveal => {
      el.querySelector('.figure').innerHTML = frame(4, 40, `Graph of ${round.text}`
        + (reveal ? ', with its mirror image in the y-axis dashed' : ''),
        line(curve(round.fn, 4, 40), BLUE, 4)
        + (reveal ? line(curve(x => round.fn(-x), 4, 40), ORANGE, 3, 'stroke-dasharray="10 7"') : ''));
    };
    const start = () => {
      let pick;
      do pick = tools.pick(Math.random, PARITY); while (pick === round);
      round = pick;
      tried = false;
      el.querySelector('.prompt').textContent = `${round.text}: even, odd or neither?`;
      buttons.forEach(b => b.classList.remove('right', 'wrong'));
      result.textContent = '';
      draw(false);
    };
    buttons.forEach(b => b.addEventListener('click', () => {
      const ok = b.dataset.kind === round.kind;
      if (ok && !tried) score++;
      tried = true;
      b.classList.add(ok ? 'right' : 'wrong');
      el.querySelector('.score').textContent = `Score: ${score}`;
      result.textContent = ok ? `✓ ${round.kind}. ${round.why || WHY[round.kind]} Dashed: y = f(−x).` : '✗ Not that one. Try again.';
      if (ok) draw(true);
    }));
    next.addEventListener('click', start);
    start();
  }

  // Animation: a number travels through two function machines.
  for (const el of document.querySelectorAll('.machine-widget')) {
    const slider = el.querySelector('input'), [swap, play] = el.querySelectorAll('button');
    const readout = el.querySelector('.readout'), still = matchMedia('(prefers-reduced-motion: reduce)');
    const RULE = { f: '2x − 1', g: 'x²' }, TINT = { f: BLUE, g: ORANGE };
    let order = 'fg', t = 0, running = 0, last;
    const draw = () => {
      const x = +slider.value, m = machineSteps(order, x);
      // t runs 0..1; the ball changes its number inside each box.
      const value = t < 0.3 ? x : t < 0.7 ? m.middle : m.out, cx = 50 + 700 * t;
      const box = (at, name) => `<rect x="${at - 75}" y="30" width="150" height="120" rx="16" fill="#fff" stroke="${TINT[name]}" stroke-width="4"/>`
        + `<text x="${at}" y="60" font-size="22" text-anchor="middle" fill="${TINT[name]}">${name}(x) = ${RULE[name]}</text>`;
      el.querySelector('.figure').innerHTML = svg('0 0 800 180', 800, 180, `x = ${x} goes through ${m.first} and then ${m.second}`,
        line('M20,110H780', GRID, 6) + box(260, m.first) + box(540, m.second)
        + `<circle cx="${cx}" cy="110" r="30" fill="${NAVY}"/><text x="${cx}" y="118" font-size="24" fill="#fff" text-anchor="middle">${plain(value)}</text>`);
      el.querySelector('output').textContent = plain(x);
      slider.setAttribute('aria-valuetext', plain(x));
      swap.textContent = `Order: ${order[0]}(${order[1]}(x))`;
      readout.setAttribute('aria-live', running ? 'off' : 'polite');
      readout.textContent = t < 1 ? `Press Play to find ${order[0]}(${order[1]}(${plain(x)})).`
        : `${m.first}(${plain(x)}) = ${plain(m.middle)}, then ${m.second}(${plain(m.middle)}) = ${plain(m.out)}. `
          + `So ${order[0]}(${order[1]}(${plain(x)})) = ${plain(m.out)}.`;
    };
    const stop = () => { cancelAnimationFrame(running); running = 0; play.textContent = 'Play'; draw(); };
    const tick = now => {
      // Three seconds end to end; leaving the slide stops.
      t = Math.min(1, t + (last ? (now - last) / 3000 : 0));
      last = now;
      if (t === 1 || !el.closest('section').classList.contains('present')) return stop();
      running = requestAnimationFrame(tick);
      draw();
    };
    play.addEventListener('click', () => {
      if (running) return stop();
      if (still.matches) { t = 1; return draw(); }
      if (t === 1) t = 0;
      last = 0;
      play.textContent = 'Pause';
      running = requestAnimationFrame(tick);
    });
    const reset = () => { t = 0; stop(); };
    swap.addEventListener('click', () => { order = order === 'fg' ? 'gf' : 'fg'; reset(); });
    slider.addEventListener('input', reset);
    draw();
  }

  // y = 2x + 1 and its inverse, mirrored in y = x.
  for (const el of document.querySelectorAll('.inverse-pair')) {
    el.innerHTML = frame(5, 30, 'y = 2x + 1 and its inverse y = (x − 1)/2, mirror images in the line y = x',
      line(curve(x => x, 5, 30), MUTED, 2, 'stroke-dasharray="3 6"') + line(curve(x => 2 * x + 1, 5, 30), BLUE, 4)
      + line(curve(x => (x - 1) / 2, 5, 30), ORANGE, 4, 'stroke-dasharray="12 5"'));
  }

  // Drag the line y = a (x = a for cosine) over the circle and the graph. With signs, it solves an inequality.
  const tall = matchMedia('(max-width: 600px) and (orientation: portrait)');
  for (const el of document.querySelectorAll('.level-widget')) {
    const fns = [...el.querySelectorAll('[data-fn]')], signs = [...el.querySelectorAll('[data-op]')];
    const figure = el.querySelector('.figure'), readout = el.querySelector('.readout');
    const R = 90;
    let fn = 'sin', op = signs.length ? '>' : '', i = 6, a;
    // Graph panel: beside the circle, or under it on a portrait phone. (gx, gy) is its origin.
    const layout = () => tall.matches ? { gx: 0, gy: 390, half: 170, box: '-180 -200 360 790', w: 360, h: 790 }
      : { gx: 400, gy: 0, half: 240, box: '-130 -190 780 380', w: 780, h: 380 };
    const sync = draggable(figure, {
      label: 'Height of the line', min: 0, max: 10, step: 1,
      get: () => i, set: v => { i = Math.min(v, STOPS[fn].length - 1); draw(); },
      at: (x, y) => {
        const { gx, gy, half } = layout();
        const onCircle = tall.matches ? y < 200 : x < gx - half - 10;
        const v = fn === 'cos' && onCircle ? x / R : ((onCircle ? 0 : gy) - y) / R;
        return STOPS[fn].reduce((best, s, k) => Math.abs(s[1] - v) < Math.abs(STOPS[fn][best][1] - v) ? k : best, 0);
      },
      text: () => `a = ${STOPS[fn][i][0]}: ${levelText(fn, i, op)}`,
    });
    const draw = () => {
      const [name, value] = STOPS[fn][i], f = Math[fn], { gx, gy, half, box, w, h } = layout();
      a = value;
      const X = x => gx + half * x / (2 * Math.PI), Y = y => gy - R * y;
      // Path through the points where keep() holds, lifting the pen elsewhere.
      const path = (from, to, n, keep, at) => {
        let d = '', pen = 'M';
        for (let k = 0; k <= n; k++) {
          const x = from + (to - from) * k / n;
          if (!keep(x)) { pen = 'M'; continue; }
          d += `${pen}${at(x)}`;
          pen = 'L';
        }
        return d;
      };
      const shown = x => fn !== 'tan' || Math.abs(Math.tan(x)) < 1.95;
      const good = x => op && satisfies(fn, x, op, a);
      const graphAt = x => `${X(x)},${Y(f(x))}`, circleAt = x => `${R * Math.cos(x)},${-R * Math.sin(x)}`;
      const loose = !op || op === '≥' || op === '≤';
      const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="${loose ? ORANGE : '#fff'}" stroke="${ORANGE}" stroke-width="3"/>`;
      const at = k => k * Math.PI / 12;
      const cuts = Array.from({ length: 49 }, (_, k) => at(k - 24)).filter(x => Math.abs(f(x) - a) < 1e-9);
      let grid = '', text = '', poles = '';
      for (let k = -4; k <= 4; k++) {
        const x = X(k * Math.PI / 2);
        grid += `M${x},${gy - 180}v360`;
        if (k && k % 2 === 0) text += `<text x="${x}" y="${gy + 22}" text-anchor="middle">${k < 0 ? '−' : ''}${piFrac(Math.abs(k), 2)}</text>`;
        if (fn === 'tan' && k % 2) poles += `M${x},${gy - 180}v360`;
      }
      for (const y of [-1, 1]) {
        grid += `M${gx - half},${Y(y)}h${2 * half}`;
        text += `<text x="${gx + 6}" y="${Y(y) - 5}">${plain(y)}</text>`;
      }
      const level = fn === 'cos' ? `M${a * R},-160V160M${gx - half},${Y(a)}h${2 * half}`
        : fn === 'sin' ? `M-125,${-a * R}H125M${gx - half},${Y(a)}h${2 * half}` : `M${gx - half},${Y(a)}h${2 * half}`;
      // Tangent is read on the line x = 1: join its point at height a to the origin and beyond.
      const tangent = fn === 'tan' ? line(`M${R},-175V175`, MUTED, 2) + line(`M${R},${-a * R}L${-R},${a * R}`, NAVY, 2, 'stroke-dasharray="6 5"')
        + `<circle cx="${R}" cy="${-a * R}" r="5" fill="${NAVY}"/>` : '';
      figure.innerHTML = svg(box, w, h, `Unit circle and graph of y = ${fn} x with the line at a = ${name}`,
        line(grid, GRID) + line(`M-125,0H125M0,-125V125M${gx - half},${gy}h${2 * half}M${gx},${gy - 180}v360`, MUTED, 2)
        + `<circle r="${R}" fill="none" stroke="${NAVY}" stroke-width="2"/>` + line(poles, MUTED, 1, 'stroke-dasharray="7 6"')
        + tangent + line(path(-2 * Math.PI, 2 * Math.PI, 720, shown, graphAt), BLUE, 3)
        + line(path(0, 2 * Math.PI, 360, good, circleAt), ORANGE, 9)
        + line(path(-2 * Math.PI, 2 * Math.PI, 720, x => shown(x) && good(x), graphAt), ORANGE, 7)
        + line(path(-2 * Math.PI, 2 * Math.PI, 720, good, x => `${X(x)},${gy}`), ORANGE, 6)
        + line(level, PINK, 3)
        + cuts.map(x => dot(X(x), Y(a))).join('')
        + cuts.filter(x => x >= 0 && x < 2 * Math.PI - 1e-9).map(x => dot(R * Math.cos(x), -R * Math.sin(x))).join('')
        + `<g font-size="18" fill="${NAVY}" paint-order="stroke" stroke="#fff" stroke-width="4">${text}</g>`);
      readout.innerHTML = `<span style="color:${PINK}">a = ${name}</span> &emsp; `
        + `<span style="white-space:nowrap">${fn} x ${op || '='} a:</span> <b style="white-space:nowrap">${levelText(fn, i, op)}</b>`;
      sync();
      figure.setAttribute('aria-valuemax', STOPS[fn].length - 1);
    };
    fns.forEach(b => b.addEventListener('click', () => {
      // Keep the same height where the new function has it.
      fn = b.dataset.fn;
      i = STOPS[fn].reduce((best, s, k) => Math.abs(s[1] - a) < Math.abs(STOPS[fn][best][1] - a) ? k : best, 0);
      press(fns, b);
      draw();
    }));
    signs.forEach(b => b.addEventListener('click', () => { op = b.dataset.op; press(signs, b); draw(); }));
    tall.addEventListener('change', draw);
    press(fns, fns[0]);
    if (signs.length) press(signs, signs[0]);
    draw();
  }

  // Game: click every point of the unit circle that solves the equation.
  for (const el of document.querySelectorAll('.solve-game')) {
    const [check, next] = el.querySelectorAll('button'), result = el.querySelector('.readout');
    const figure = el.querySelector('.figure'), picks = new Set();
    let round, score = 0, solved;
    figure.innerHTML = svg('-190 -190 380 380', 400, 380, 'Unit circle: choose the solutions', unitCircle()
      + tools.ANGLES.map(d => {
        const x = R * Math.cos(d * Math.PI / 180), y = -R * Math.sin(d * Math.PI / 180);
        return `<g class="spot" role="button" tabindex="0" data-deg="${d}" aria-label="${piFrac(d, 180)}">`
          + `<circle cx="${x}" cy="${y}" r="19.5" fill="transparent"/><circle class="mark" cx="${x}" cy="${y}" r="12"/>`
          + `<text x="${d % 180 === 90 ? 30 : x * 1.22}" y="${y * 1.18 + 5}" font-size="13" text-anchor="middle">${piFrac(d, 180)}</text></g>`;
      }).join(''));
    const spots = [...figure.querySelectorAll('.spot')];
    const show = () => spots.forEach(s => s.setAttribute('aria-pressed', picks.has(+s.dataset.deg)));
    const toggle = spot => {
      const d = +spot.dataset.deg;
      if (!picks.delete(d)) picks.add(d);
      result.textContent = '';
      show();
    };
    for (const spot of spots) {
      spot.addEventListener('click', () => toggle(spot));
      spot.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) toggle(spot);
      });
    }
    const start = () => {
      let pick;
      do pick = tools.pick(Math.random, ROUND_SPECS); while (pick === round);
      round = pick;
      solved = false;
      picks.clear();
      show();
      el.querySelector('.prompt').textContent = round.prompt;
      result.textContent = '';
    };
    check.addEventListener('click', () => {
      const r = checkPicks(round, [...picks]);
      if (r.ok && !solved) { score++; solved = true; }
      el.querySelector('.score').textContent = `Solved: ${score}`;
      result.textContent = r.message;
    });
    next.addEventListener('click', start);
    start();
  }
  // Derivative widgets. Coordinates are SVG units, y down.
  const path = (from, to, at) => {
    const n = 120;
    return to > from ? 'M' + Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n)).join('L') : '';
  };
  const labels = text => `<g font-size="16" fill="${NAVY}" paint-order="stroke" stroke="#fff" stroke-width="4">${text}</g>`;
  const through = (x, y, m, half, color, dash = '') =>
    line(`M${x - half},${y + m * half}L${x + half},${y - m * half}`, color, 3, dash);

  // Drag the second point Q towards P: the secant turns into the tangent.
  for (const el of document.querySelectorAll('.secant-widget')) {
    const S = 50, X = x => x * S, Y = y => -y * S, f = x => x * x / 2;
    let h = 2.5;
    const sync = draggable(el.querySelector('.figure'), {
      label: 'Distance h from P to the second point Q', min: -3, max: 3, step: 0.25,
      get: () => h, set: v => { h = v; draw(); }, at: px => px / S - 1,
      text: v => `h ${v}, slope ${secant(v)}`,
    });
    const draw = () => {
      let grid = '';
      for (let k = -3; k <= 5; k++) grid += `M${X(k)},${Y(8.5)}V${Y(-1)}`;
      for (let k = -1; k <= 8; k++) grid += `M${X(-3)},${Y(k)}H${X(5)}`;
      el.querySelector('.figure').innerHTML = svg(`${X(-3)} ${Y(8.5)} ${8 * S} ${9.5 * S}`, 400, 475,
        `Graph of y = x²/2 with the ${h ? 'secant PQ' : 'tangent at P'}`,
        line(grid, GRID) + line(`M${X(-3)},0H${X(5)}M0,${Y(8.5)}V${Y(-1)}`, MUTED, 2)
        + line(path(-3, 4.1, x => `${X(x)},${Y(f(x))}`), BLUE, 4)
        // Long enough to reach Q however far it is dragged.
        + clipBox(X(-3), Y(8.5), 8 * S, 9.5 * S, through(X(1), Y(0.5), secant(h),
          Math.max(3 * S / Math.hypot(1, secant(h)), Math.abs(h) * S + 30), h ? ORANGE : GREEN))
        + `<circle cx="${X(1)}" cy="${Y(0.5)}" r="7" fill="${NAVY}"/>`
        + knob(X(1 + h), Y(f(1 + h)), h ? ORANGE : GREEN)
        + labels([-2, -1, 1, 2, 3, 4].map(k => `<text x="${X(k)}" y="18" text-anchor="middle">${plain(k)}</text>`).join('')
          + [1, 2, 3, 4, 5, 6, 7].map(k => `<text x="-7" y="${Y(k) + 5}" text-anchor="end">${k}</text>`).join('')
          + `<text x="${X(1) + 8}" y="${Y(0.5) + 22}">P</text>` + (h ? `<text x="${X(1 + h) - 26}" y="${Y(f(1 + h)) - 10}">Q</text>` : '')));
      el.querySelector('.readout').innerHTML = `h = ${plain(h)} &emsp; `
        + (h ? `secant slope = (f(1 + h) − f(1))/h = <b style="color:${ORANGE}">${plain(secant(h))}</b>`
          : `<b style="color:${GREEN}">tangent: f′(1) = 1</b>`);
      sync();
    };
    draw();
  }

  // Drag along the graph: the tangent slope is plotted underneath, drawing f′.
  for (const el of document.querySelectorAll('.trace-derivative')) {
    const S = 80, X = x => x * S, Y = y => -y * 40, D = y => 300 - y * 30, { f, df } = cubic;
    let x = -1.75;
    const sync = draggable(el.querySelector('.figure'), {
      label: 'Point x on the graph of f', min: -2.5, max: 2.5, step: 0.25,
      get: () => x, set: v => { x = v; draw(); }, at: px => px / S,
      text: v => `x ${v}, slope ${df(v)}`,
    });
    const draw = () => {
      const m = df(x), color = m > 0 ? GREEN : m < 0 ? PINK : ORANGE;
      const axis = (y0, top, bottom) => line(`M${X(-2.7)},${y0}H${X(2.7)}M0,${top}V${bottom}`, MUTED, 2)
        + line([-2, -1, 1, 2].map(k => `M${X(k)},${top}V${bottom}`).join(''), GRID);
      el.querySelector('.figure').innerHTML = svg(`${X(-2.7)} -130 ${X(5.4)} 480`, 432, 480, 'Graph of f above the graph of its derivative',
        axis(0, -125, 115) + axis(D(0), D(5.5), D(-1.4))
        + line(path(-2.5, 2.5, t => `${X(t)},${Y(f(t))}`), BLUE, 4)
        + through(X(x), Y(f(x)), m * 40 / S, 70 / Math.hypot(1, m * 40 / S), color)
        + line(path(-2.5, x, t => `${X(t)},${D(df(t))}`), NAVY, 4)
        + line(`M${X(x)},${Y(f(x))}V${D(m)}`, color, 2, 'stroke-dasharray="5 5"')
        + `<circle cx="${X(x)}" cy="${D(m)}" r="7" fill="${color}"/>` + knob(X(x), Y(f(x)), color)
        + labels(`<text x="${X(-2.65)}" y="-108">f(x) = x³/3 − x</text><text x="${X(-2.65)}" y="${D(4.8)}">f′(x)</text>`
          + [-2, -1, 1, 2].map(k => `<text x="${X(k)}" y="${D(0) + 20}" text-anchor="middle">${plain(k)}</text>`).join('')
          + [-1, 1, 2, 3, 4, 5].map(k => `<text x="-7" y="${D(k) + (k < 0 ? 18 : 5)}" text-anchor="end">${plain(k)}</text>`).join('')));
      el.querySelector('.readout').innerHTML = `x = ${plain(x)} &emsp; slope f′(x) = <b style="color:${color}">${num(m, 2)}</b> &emsp; `
        + (m > 0 ? 'f is increasing' : m < 0 ? 'f is decreasing' : x < 0 ? 'local maximum' : 'local minimum');
      sync();
    };
    draw();
  }

  // Cut squares from a sheet, fold up a box, watch the volume.
  for (const el of document.querySelectorAll('.box-widget')) {
    const U = 22, figure = el.querySelector('.figure');
    // Graph origin and size: beside the sheet, or under it on a portrait phone.
    const layout = () => tall.matches ? { gx: 20, gy: 530, box: '-10 -10 310 570', w: 310, h: 570 }
      : { gx: 340, gy: 250, box: '-10 -10 640 290', w: 640, h: 290 };
    let x = 1;
    const sync = draggable(figure, {
      label: 'Side x of the cut squares', min: 0, max: 6, step: 0.25,
      get: () => x, set: v => { x = v; draw(); },
      at: (px, py) => {
        const { gx } = layout();
        const onGraph = tall.matches ? py > 12 * U + 5 : px > gx - 30;
        return onGraph ? (px - gx) / 45 : Math.min(px, py) / U;
      },
      text: v => `x ${v}, volume ${boxVolume(v)}`,
    });
    const draw = () => {
      const { gx, gy, box, w, h } = layout(), c = x * U, side = 12 * U, X = t => gx + 45 * t, Y = v => gy - 1.6 * v;
      const corners = [[0, 0], [side - c, 0], [0, side - c], [side - c, side - c]]
        .map(([a, b]) => `<rect x="${a}" y="${b}" width="${c}" height="${c}" fill="#fff" stroke="${PINK}" stroke-width="2" stroke-dasharray="5 4"/>`).join('');
      figure.innerHTML = svg(box, w, h, 'A square sheet with cut corners, and the graph of the box volume',
        `<rect width="${side}" height="${side}" fill="#eef4fb" stroke="${NAVY}" stroke-width="2"/>` + corners
        + line(`M${c},${c}H${side - c}V${side - c}H${c}Z`, BLUE, 2, 'stroke-dasharray="7 5"') + knob(c, c)
        + line(`M${X(0)},${Y(145)}V${gy}H${X(6.1)}`, MUTED, 2) + line(path(0, 6, t => `${X(t)},${Y(boxVolume(t))}`), BLUE, 4)
        + line(`M${X(x)},${gy}V${Y(boxVolume(x))}H${X(0)}`, ORANGE, 2, 'stroke-dasharray="4 4"')
        + knob(X(x), Y(boxVolume(x)), x === 2 ? GREEN : ORANGE)
        + labels(`<text x="${side / 2}" y="${side / 2}" text-anchor="middle">12 − 2x = ${plain(12 - 2 * x)}</text>`
          + `<text x="${X(0) + 8}" y="${Y(140)}">V(x)</text>`
          + [2, 4, 6].map(k => `<text x="${X(k)}" y="${gy + 20}" text-anchor="middle">${k}</text>`).join('')));
      el.querySelector('.readout').innerHTML = `x = ${plain(x)} &emsp; V = x(12 − 2x)² = <b>${plain(+boxVolume(x).toFixed(2))}</b>`
        + (x === 2 ? ` &emsp; <b style="color:${GREEN}">the largest box</b>` : '');
      sync();
    };
    tall.addEventListener('change', draw);
    draw();
  }

  // Game: turn a line until it looks tangent, then check.
  for (const el of document.querySelectorAll('.slope-game')) {
    const [check, next] = el.querySelectorAll('button'), result = el.querySelector('.readout');
    const S = 50;
    let round, m, score = 0, solved, shown;
    const sync = draggable(el.querySelector('.figure'), {
      label: 'Slope of your line', min: -4, max: 4, step: 0.5, snap: 0.5,
      get: () => m, set: v => { m = v; shown = false; result.textContent = ''; draw(); },
      at: (px, py) => slopeThrough(px - round.x * S, -round.f(round.x) * S - py),
      text: v => `slope ${v}`,
    });
    const draw = () => {
      const px = round.x * S, py = -round.f(round.x) * S;
      el.querySelector('.figure').innerHTML = svg('-200 -200 400 400', 400, 400, `Graph of ${round.name} with your line`,
        axes(4, S) + clipped(4, S, line(curve(round.f, 4, S), BLUE, 4)) + (shown ? through(px, py, round.m, 150 / Math.hypot(1, round.m), GREEN) : '')
        + through(px, py, m, 110 / Math.hypot(1, m), ORANGE, 'stroke-dasharray="10 6"') + knob(px, py));
      el.querySelector('.prompt').textContent = `${round.name}: turn the line to match the tangent at x = ${plain(round.x)}. Your slope: ${plain(m)}`;
      sync();
    };
    const start = () => {
      let pick;
      do pick = tools.pick(Math.random, SLOPE_ROUNDS); while (pick === round);
      round = pick;
      m = round.m === 0 ? 2 : 0;
      solved = shown = false;
      result.textContent = '';
      draw();
    };
    check.addEventListener('click', () => {
      const ok = m === round.m;
      if (ok && !solved) { score++; solved = true; }
      shown = ok;
      el.querySelector('.score').textContent = `Solved: ${score}`;
      draw();
      result.textContent = ok ? `✓ Correct: f′(${plain(round.x)}) = ${plain(round.m)}.`
        : `✗ Your line is too ${m < round.m ? 'low' : 'high'} in slope. Try again.`;
    });
    next.addEventListener('click', start);
    start();
  }
})();
