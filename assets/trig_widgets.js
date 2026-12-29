// "Guess, play, then read the rule" widgets of the trigonometry lesson. Needs widgets.js; the texts are require()-able.
(function () {
  const { wavePath, piFrac } = typeof module === 'object' ? require('./trig.js') : window;
  const rad = deg => deg * Math.PI / 180;
  const num = (v, places) => (Math.abs(v) < 0.5 * 10 ** -places ? 0 : v).toFixed(places).replace('-', '−');

  const arcText = deg => `Angle ${deg}°. The arc is ${deg === 57 ? 'about 1 radius' : `${num(rad(deg), 2)} radii`} long.`;
  // Moves by k·π/6. All graphs here repeat after 12 steps, tangent after 6; cosine is sine 3 steps to the left.
  function shiftFits(fn, target, dir, k) {
    const wave = fn === 'tan' ? 6 : 12, need = fn === target ? 0 : 3;
    return ((dir === 'left' ? k : -k) - need) % wave === 0;
  }
  function shiftText(fn, target, dir, k) {
    if (!k) return `Not moved yet. Drag the slider.`;
    return `Slid ${piFrac(k, 6)} to the ${dir}. ` + (shiftFits(fn, target, dir, k) ? '✓ It lies exactly on the dashed graph.' : 'It does not match the dashed graph.');
  }
  function lineText(y) {
    const size = Math.abs(y);
    return `y = ${num(y, 1)}: the line ${size > 1 + 1e-9 ? 'misses the wave' : size > 1 - 1e-9 ? 'only touches the wave' : 'crosses the wave'}.`;
  }
  const wallText = deg => `θ = ${deg}°: the ray hits the wall at height ${num(Math.tan(rad(deg)), 3)}.`;
  const verdict = (guess, answer) => !guess ? `Answer: ${answer}.`
    : guess === answer ? `✓ Your guess was right: ${answer}.` : `You guessed: ${guess}. Answer: ${answer}.`;

  if (typeof module === 'object') {
    module.exports = { arcText, shiftFits, shiftText, lineText, wallText, verdict };
    return;
  }
  const { draggable } = window.interact, { svg, line, plot, tanCurves, unitCircle, knob, put, R } = window.widgetKit;
  const NAVY = '#1b3a5c', BLUE = '#2b6cb0', ORANGE = '#dd6b20', MUTED = '#52606d';
  const each = (name, make) => document.querySelectorAll(name).forEach(el => make(el, el.querySelector('.figure'), el.querySelector('.readout')));

  // A guess is only remembered here. The rule slide with data-for shows it next to the answer.
  each('.guess', el => {
    const { guess, answer } = el.dataset, buttons = [...el.querySelectorAll('button')];
    const said = document.querySelector(`.verdict[data-for="${guess}"]`), note = el.querySelector('.note');
    const show = text => put(said, verdict(text, answer));
    buttons.forEach(b => {
      const text = b.textContent;
      put(b, text);
      b.setAttribute('aria-label', text);
      b.setAttribute('aria-pressed', false);
      b.addEventListener('click', () => {
        buttons.forEach(o => { o.classList.toggle('sel', o === b); o.setAttribute('aria-pressed', o === b); });
        note.textContent = 'Now test it below.';
        show(text);
      });
    });
    show('');
  });

  // How long is the arc, measured in radii?
  each('.arc-widget', (el, figure, readout) => {
    let deg = 30;
    const sync = draggable(figure, {
      label: 'Point on the circle', min: 0, max: 360, step: 1, wrap: true, get: () => deg, text: arcText,
      at: (x, y) => (Math.atan2(-y, x) * 180 / Math.PI + 360) % 360, set: v => { deg = v; draw(); },
    });
    const at = t => `${R * Math.cos(t)},${-R * Math.sin(t)}`;
    const draw = () => {
      const t = rad(deg);
      let marks = '';
      for (let n = 1; n <= t; n++) {
        marks += `<circle cx="${R * Math.cos(n)}" cy="${-R * Math.sin(n)}" r="5" fill="#fff" stroke="${ORANGE}" stroke-width="3"/>`
          + `<text x="${1.2 * R * Math.cos(n)}" y="${-1.2 * R * Math.sin(n) + 6}">${n}</text>`;
      }
      figure.innerHTML = svg('-200 -200 400 400', 400, 400, `Circle with an arc of ${deg} degrees`,
        `<circle r="${R}" fill="none" stroke="${NAVY}" stroke-width="2"/>` + line(`M0,0L${at(t)}`, NAVY, 2) + line(`M0,0H${R}`, BLUE, 7)
        + line(`M${R},0A${R},${R} 0 ${deg > 180 ? 1 : 0} 0 ${at(t)}`, ORANGE, 7)
        + `<g font-size="18" fill="${NAVY}" text-anchor="middle">${marks}<text x="${R / 2}" y="24">radius</text></g>`
        + knob(R * Math.cos(t), -R * Math.sin(t)));
      readout.textContent = arcText(deg);
      sync();
    };
    draw();
  });

  // The points at θ and at −θ.
  each('.pair-widget', (el, figure, readout) => {
    // At 0 both points are the same, so nothing is given away yet.
    let deg = 0;
    const sync = draggable(figure, {
      label: 'Angle θ', min: 0, max: 360, step: 5, wrap: true, get: () => deg, text: v => `${v} degrees`,
      at: (x, y) => (Math.atan2(-y, x) * 180 / Math.PI + 360) % 360, set: v => { deg = v; draw(); },
    });
    const draw = () => {
      const x = R * Math.cos(rad(deg)), y = -R * Math.sin(rad(deg));
      const point = (py, color, dash, name) => line(`M0,0L${x},${py}`, NAVY, 2, dash) + line(`M${x},0V${py}`, color, 6, dash)
        + knob(x, py, color) + (deg % 180 ? `<text x="${x * 1.17}" y="${py * 1.17 + 6}">${name}</text>` : '');
      figure.innerHTML = svg('-200 -190 400 380', 400, 380, `Points at ${deg} and minus ${deg} degrees`, unitCircle()
        + line(`M0,0H${x}`, BLUE, 6) + `<g font-size="20" fill="${NAVY}" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="4">`
        + point(-y, MUTED, 'stroke-dasharray="7 5"', '−θ') + point(y, ORANGE, '', 'θ') + '</g>');
      const s = num(Math.sin(rad(deg)), 3), c = num(Math.cos(rad(deg)), 3), t = num(-Math.sin(rad(deg)), 3);
      readout.innerHTML = `<span class="run">θ = ${deg}°: height ${s}, side ${c}</span> &emsp; <span class="run">−θ: height ${t}, side ${c}</span>`;
      sync();
    };
    draw();
  });

  // Slide a graph until it covers the dashed one.
  each('.shift-widget', (el, figure, readout) => {
    const { fn, target, dir } = el.dataset, slider = el.querySelector('input'), W = 800;
    const draw = () => {
      const k = +slider.value, sign = dir === 'left' ? 1 : -1, move = -sign * k * W / 24;
      // The drawing spans 4π, a whole number of periods, so a second copy fills the gap a slide leaves.
      const slid = body => [0, -Math.sign(move) * W].map(x => `<g transform="translate(${move + x},0)">${body}</g>`).join('');
      const text = shiftText(fn, target, dir, k);
      figure.innerHTML = fn === 'tan'
        ? plot(3, W, 320, text, (full, X, Y) => `<g opacity=".45" stroke-dasharray="7 6">${tanCurves(W)(full, X, Y).replaceAll(BLUE, NAVY)}</g>`
          + slid(tanCurves(W)(full, X, Y).split('/>')[1] + '/>'))
        : plot(1.5, W, 260, text, full => line(wavePath(1, 1, target === 'cos' ? Math.PI / 2 : 0, 0, W, full), NAVY, 3, 'stroke-dasharray="7 6"')
          + slid(line(wavePath(1, 1, 0, 0, W, full), BLUE, 4)));
      put(readout, text);
      slider.setAttribute('aria-valuetext', text);
    };
    slider.addEventListener('input', draw);
    draw();
  });

  // Where does the ray at θ hit the wall x = 1?
  each('.wall-widget', (el, figure, readout) => {
    let deg = 30;
    const S = 100, TOP = 3.3;
    const sync = draggable(figure, {
      label: 'Angle of the ray', min: 0, max: 89, step: 1, get: () => deg, text: wallText, set: v => { deg = v; draw(); },
      at: (x, y) => x <= 0 ? 89 : Math.atan2(-y, x) * 180 / Math.PI,
    });
    const draw = () => {
      const t = rad(deg), h = Math.tan(t), end = Math.min(h, TOP), x = S * Math.cos(t), y = -S * Math.sin(t);
      figure.innerHTML = svg('-130 -335 330 375', 330, 375, `Ray at ${deg} degrees and the wall at x = 1`,
        line('M-115,0H190M0,30V-325', MUTED, 2) + `<path d="M${-S},0A${S},${S} 0 0 1 ${S},0" fill="none" stroke="${NAVY}" stroke-width="2"/>`
        + line(`M${S},30V-335`, NAVY, 3) + line(`M0,0L${S * end / (h || 1)},${-S * end}`, NAVY, 2, 'stroke-dasharray="7 5"')
        + (h ? line(`M${S},0V${-S * end}`, ORANGE, 7) : '') + knob(x, y)
        + `<g font-size="17" fill="${NAVY}" paint-order="stroke" stroke="#fff" stroke-width="4">`
        + [1, 2, 3].map(n => `<text x="${S + 12}" y="${-S * n + 6}">${n}</text>`).join('') + `<text x="${S + 8}" y="24">wall</text>`
        + (h > TOP ? `<text x="${S + 30}" y="-312">↑ higher</text>` : '') + '</g>');
      if (h === 0) figure.querySelector('path[stroke-dasharray]').setAttribute('d', `M0,0H${S}`);
      readout.textContent = wallText(deg);
      sync();
    };
    draw();
  });

  // Which heights does y = sin x reach?
  each('.line-widget', (el, figure, readout) => {
    let y = 0.5;
    const W = 800, H = 260, r = 1.5;
    const sync = draggable(figure, {
      label: 'Height of the line', min: -1.4, max: 1.4, step: 0.1, get: () => y, text: lineText,
      // plot() crops its viewBox, so measure from the middle of the picture.
      at: (_, py) => r - (py - figure.querySelector('svg').viewBox.baseVal.y) * 2 * r / H, set: v => { y = Math.round(v * 10) / 10; draw(); },
    });
    const draw = () => {
      figure.innerHTML = plot(r, W, H, lineText(y), (full, X, Y) => line(wavePath(1, 1, 0, 0, W, full), BLUE, 4) + line(`M0,${Y(y)}H${W}`, ORANGE, 5));
      readout.textContent = lineText(y);
      sync();
    };
    draw();
  });
})();
