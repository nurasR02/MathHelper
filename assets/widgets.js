// Graphs and sliders for the lesson decks. Needs trig.js first; also require()-able for tests.
(function () {
  const { wavePath, piFrac } = typeof module === 'object' ? require('./trig.js') : window;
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
  if (typeof module === 'object') { module.exports = { circleValues, waveFacts, inverseValues }; return; }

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

  for (const el of document.querySelectorAll('.circle-widget')) {
    const slider = el.querySelector('input');
    const draw = () => {
      const deg = +slider.value, t = deg * Math.PI / 180, R = 150;
      const x = R * Math.cos(t), y = -R * Math.sin(t), v = circleValues(deg);
      el.querySelector('.figure').innerHTML = svg('-190 -180 380 360', 400, 370, `Unit circle, point at ${deg} degrees`,
        line('M-150,-170V170M-75,-170V170M75,-170V170M150,-170V170M-170,-150H170M-170,-75H170M-170,75H170M-170,150H170', GRID)
        + line('M-175,0H175M0,-175V175', MUTED, 2) + `<circle r="${R}" fill="none" stroke="${NAVY}" stroke-width="2"/>`
        + line(`M0,0L${x},${y}`, NAVY, 2) + line(`M0,0H${x}`, BLUE, 6) + line(`M${x},0V${y}`, ORANGE, 6)
        + `<circle cx="${x}" cy="${y}" r="7" fill="${NAVY}"/>`
        + `<g font-size="14" fill="${NAVY}"><text x="156" y="16">1</text><text x="6" y="-156">1</text></g>`);
      const angle = `${deg}° = ${piFrac(deg, 180)}`;
      el.querySelector('output').textContent = angle;
      slider.setAttribute('aria-valuetext', angle);
      el.querySelector('.readout').innerHTML = `<span style="color:${ORANGE}">sin θ = ${v.sin}</span> &emsp; `
        + `<span style="color:${BLUE}">cos θ = ${v.cos}</span> &emsp; tan θ = ${v.tan}`;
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
})();
