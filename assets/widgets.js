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
  function checkAngle(round, deg) {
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
  if (typeof module === 'object') {
    module.exports = { circleValues, waveFacts, inverseValues, angleAt, traceText, mirrorValues, ROUNDS, checkAngle };
    return;
  }
  const { keepKeys, draggable } = window.interact;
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
      if (k && Math.abs(k) < 4) text += `<text x="${X(k)}" y="${Y(0) + 20}">${k < 0 ? '−' : ''}${piFrac(Math.abs(k), 2)}</text>`;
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
    + `<g font-size="14" fill="${NAVY}"><text x="156" y="16">1</text><text x="6" y="-156">1</text></g>`;
  // The draggable point: a halo marks it as something to grab.
  const knob = (x, y, color = NAVY) => `<circle cx="${x}" cy="${y}" r="18" fill="${color}" opacity=".2"/>`
    + `<circle cx="${x}" cy="${y}" r="8" fill="${color}"/>`;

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
      el.querySelector('output').textContent = angle;
      slider.setAttribute('aria-valuetext', angle);
      el.querySelector('.readout').innerHTML = `<span style="color:${ORANGE}">sin θ = ${v.sin}</span> &emsp; `
        + `<span style="color:${BLUE}">cos θ = ${v.cos}</span> &emsp; tan θ = ${v.tan}`;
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
      el.querySelectorAll('output').forEach((o, i) => { o.textContent = shown[i]; });
      sliders.forEach((s, i) => s.setAttribute('aria-valuetext', shown[i]));
      el.querySelector('.figure').innerHTML = plot(6, 800, 340, `Graph with a = ${a}, b = ${b}, c = ${shown[2]}, d = ${d}`,
        full => line(wavePath(1, 1, 0, 0, 800, full), MUTED, 2, 'stroke-dasharray="6 5"')
          + line(wavePath(a, b, c, d, 800, full), BLUE, 3));
      el.querySelector('.readout').textContent = (a ? `Amplitude ${f.amplitude} · period ${f.period} · shift ${f.shift}` : 'a = 0: a flat line')
        + ` · range ${f.range}`;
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
        labels += `<text x="${X(90 * k)}" y="275">${piFrac(k, 2)}</text>`;
      }
      for (let d = 2; d < deg; d += 2) curve += `L${X(d)},${Y(d)}`;
      el.querySelector('.figure').innerHTML = svg('0 0 800 280', 800, 280,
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
    const shownDeg = () => deg > 180 || (!signed && round.deg < 0 && deg === 180) ? deg - 360 : deg;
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
      el.querySelector('.prompt').textContent = round.prompt;
      result.textContent = '';
      draw();
    };
    check.addEventListener('click', () => {
      const r = checkAngle(round, shownDeg());
      if (r.ok && !solved) { score++; solved = true; }
      el.querySelector('.score').textContent = `Solved: ${score}`;
      result.textContent = r.message;
    });
    next.addEventListener('click', start);
    start();
  }
})();
