// Lesson widgets for limits. Load after interact.js; the maths is also require()-able.
(function () {
  const WALKS = [
    { name: '(x² − 4)/(x − 2)', a: 2, f: x => x === 2 ? NaN : (x * x - 4) / (x - 2), left: 4, right: 4, say: 'A hole: both sides approach 4, but f(2) does not exist.' },
    { name: 'sin x / x', a: 0, f: x => x ? Math.sin(x) / x : NaN, left: 1, right: 1, say: 'Both sides approach 1.' },
    { name: 'x + 1 for x < 1, x − 1 for x ≥ 1', a: 1, f: x => x < 1 ? x + 1 : x - 1, left: 2, right: 0, say: 'The sides disagree (2 and 0): no limit.' },
    { name: '1/(x − 1)', a: 1, f: x => x === 1 ? NaN : 1 / (x - 1), left: -Infinity, right: Infinity, say: 'The values grow without bound in absolute value: no finite limit.' },
  ];
  const STEPS = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.001];
  const CLOSE = [
    { name: '2x − 1', a: 2, L: 3, tol: 1, f: x => 2 * x - 1 },
    { name: 'x/2 + 1', a: 2, L: 2, tol: 0.5, f: x => x / 2 + 1 },
    { name: 'x²', a: 2, L: 4, tol: 1, f: x => x * x },
    { name: '3x', a: 1, L: 3, tol: 0.6, f: x => 3 * x },
    { name: '4 − x', a: 1, L: 3, tol: 0.75, f: x => 4 - x },
  ];
  // Largest multiple of 0.05 that keeps f(x) within tol of L. Every f above is monotonic near a.
  function bestDelta(r) {
    let k = 0;
    while (k < 40 && [-1, 1].every(s => Math.abs(r.f(r.a + s * (k + 1) / 20) - r.L) <= r.tol + 1e-9)) k++;
    return k / 20;
  }
  const squeeze = x => ({ x, sin: Math.sin(x), tan: Math.tan(x), ratio: Math.sin(x) / x });
  const KINDS = [
    { name: 'a', a: 1, kind: 'continuous', f: x => (x - 1) ** 2 / 2 - 1 },
    { name: 'b', a: 1, kind: 'removable', f: x => x === 1 ? 2 : x / 2 - 1 },
    { name: 'c', a: -1, kind: 'jump', f: x => x < -1 ? x / 2 : x / 2 + 2 },
    { name: 'd', a: 0, kind: 'infinite', f: x => x ? 1 / x : 0 },
    { name: 'e', a: 2, kind: 'removable', f: x => x === 2 ? NaN : -x / 2 + 1 },
    { name: 'f', a: 0, kind: 'jump', f: x => x <= 0 ? -1 : 2 - x / 2 },
    { name: 'g', a: -1, kind: 'continuous', f: x => Math.abs(x + 1) - 2 },
    { name: 'h', a: 1, kind: 'infinite', f: x => x === 1 ? 0 : 1 / (x - 1) ** 2 },
  ];
  // y = f(x) with the line y = kx + b and the vertical line x = pole.
  const ASYMPTOTES = [
    { name: '1/(x − 2)', pole: 2, k: 0, b: 0, f: x => 1 / (x - 2), line: 'y = 0 (horizontal, dotted)' },
    { name: '(2x + 1)/(x − 1)', pole: 1, k: 0, b: 2, f: x => (2 * x + 1) / (x - 1), line: 'y = 2 (horizontal, dotted)' },
    { name: '(x² + 1)/x', pole: 0, k: 1, b: 0, f: x => (x * x + 1) / x, line: 'y = x (oblique, dotted)' },
  ];

  if (typeof module === 'object') { module.exports = { WALKS, CLOSE, bestDelta, squeeze, KINDS, ASYMPTOTES }; return; }
  const { keepKeys, draggable } = window.interact;
  document.querySelectorAll('.widget').forEach(keepKeys);

  const num = (v, d = 4) => (v < 0 ? '−' : '') + (Number.isFinite(v) ? +Math.abs(v).toFixed(d) : '∞');
  const line = (d, color, width = 1, extra = '') =>
    `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" ${extra}/>`;
  const dot = (x, y, color, open) => `<circle cx="${x}" cy="${y}" r="7" fill="${open ? '#fff' : color}" stroke="${color}" stroke-width="3"/>`;

  // A 500×300 picture of the window [x0, x1] × [y0, y1] with numbered grid lines xs and ys.
  let clips = 0;
  function graph([x0, x1, y0, y1], xs, ys, label, body) {
    const X = x => 50 + 440 * (x - x0) / (x1 - x0), Y = y => 270 - 260 * (y - y0) / (y1 - y0);
    const clip = `lim${++clips}`;
    const grid = xs.map(x => `M${X(x)},10V270`).join('') + ys.map(y => `M50,${Y(y)}H490`).join('');
    const axes = (y0 < 0 && y1 > 0 ? `M50,${Y(0)}H490` : '') + (x0 < 0 && x1 > 0 ? `M${X(0)},10V270` : '');
    const text = xs.map(x => `<text x="${X(x)}" y="290" text-anchor="middle">${num(x)}</text>`).join('')
      + ys.map(y => `<text x="43" y="${Y(y) + 5}" text-anchor="end">${num(y, 7)}</text>`).join('');
    // Path of fn between two ends; the pen lifts at breaks.
    const path = (fn, from = x0, to = x1, gap, n = 400) => {
      let d = '', pen = 'M', last;
      for (let i = 0; i <= n; i++) {
        const x = from + (to - from) * i / n, y = fn(x);
        // No segment may cross or touch the break.
        const atGap = gap !== undefined && Math.abs(x - gap) < 1e-9, broke = gap !== undefined && last < gap && x > gap;
        last = x;
        if (atGap) { pen = 'M'; continue; }
        if (!Number.isFinite(y) || Math.abs(y - (y0 + y1) / 2) > 3 * (y1 - y0)) { pen = 'M'; continue; }
        if (broke) pen = 'M';
        d += `${pen}${X(x)},${Y(y)}`;
        pen = 'L';
      }
      return d;
    };
    return `<svg viewBox="-35 0 535 300" width="535" height="300" role="img" aria-label="${label}"><clipPath id="${clip}"><rect x="50" y="10" width="440" height="260"/></clipPath>`
      + line(grid, '#dbe2ea') + line(axes, '#52606d', 2) + `<rect x="50" y="10" width="440" height="260" fill="none" stroke="#a0aec0"/>`
      + `<g clip-path="url(#${clip})">${body({ X, Y, path })}</g>`
      + `<g font-size="16" fill="#1b3a5c">${text}</g></svg>`;
  }
  const press = (buttons, on) => buttons.forEach(b => {
    b.setAttribute('aria-pressed', b === on);
    b.classList.toggle('act', b === on);
  });
  const ints = (a, b, step = 1) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);

  // Walk toward a from both sides; the window shrinks with the distance.
  for (const el of document.querySelectorAll('.walk-widget')) {
    const picks = [...el.querySelectorAll('[data-walk]')];
    const closer = el.querySelector('.closer'), farther = el.querySelector('.farther');
    let i = 0, k = 0;
    const draw = () => {
      const c = WALKS[i], h = STEPS[k], l = c.f(c.a - h), r = c.f(c.a + h);
      const view = i === 0 ? [4 - 2.5 * h, 4 + 2.5 * h] : i === 1 ? [1 - 0.3 * h, 1 + 0.1 * h] : i === 2 ? [-1, 3] : [-1.5 / h, 1.5 / h];
      // Narrow window for sin x/x: its values differ from 1 by about h²/6.
      if (i === 1) view.splice(0, 2, 1 - 0.3 * h * h, 1 + 0.1 * h * h);
      const ys = i === 0 ? [4 - h, 4, 4 + h] : i === 1 ? [1 - 0.2 * h * h, 1] : i === 2 ? [0, 1, 2] : [-1 / h, 0, 1 / h];
      el.querySelector('.figure').innerHTML = graph([c.a - 1.25 * h, c.a + 1.25 * h, ...view], [c.a - h, c.a, c.a + h], ys,
        `Graph of y = ${c.name} near x = ${c.a}`, ({ X, Y, path }) => line(path(c.f, undefined, undefined, c.a), '#2b6cb0', 4)
          + line(`M${X(c.a)},10V270`, '#52606d', 1, 'stroke-dasharray="5 5"')
          + (i < 2 ? dot(X(c.a), Y(c.left), '#2b6cb0', true) : i === 2 ? dot(X(1), Y(2), '#2b6cb0', true) + dot(X(1), Y(0), '#2b6cb0') : '')
          + `<rect x="${X(c.a - h) - 7}" y="${Y(l) - 7}" width="14" height="14" fill="#dd6b20"/>` + dot(X(c.a + h), Y(r), '#2f855a'));
      el.querySelector('.prompt').textContent = `y = ${c.name}, near x = ${c.a}`;
      el.querySelector('.readout').innerHTML = `■ left: f(${num(c.a - h)}) = <b>${num(l, 7)}</b> &emsp; ● right: f(${num(c.a + h)}) = <b>${num(r, 7)}</b>`
        + `<br>${k === STEPS.length - 1 ? c.say : 'Step closer.'}`;
      farther.disabled = k === 0;
      closer.disabled = k === STEPS.length - 1;
    };
    picks.forEach((b, j) => b.addEventListener('click', () => { i = j; k = 0; press(picks, b); draw(); }));
    closer.addEventListener('click', () => { k++; draw(); if (closer.disabled) farther.focus(); });
    farther.addEventListener('click', () => { k--; draw(); if (farther.disabled) closer.focus(); });
    press(picks, picks[0]);
    draw();
  }

  // Game: how close must x be to a so that f(x) stays within tol of L?
  for (const el of document.querySelectorAll('.close-game')) {
    const figure = el.querySelector('.figure'), [check, next] = el.querySelectorAll('button'), result = el.querySelector('.readout');
    let i = 0, d = 1.5;
    let toX = px => px;
    const sync = draggable(figure, {
      label: 'Allowed distance from a', min: 0.05, max: 2, step: 0.05,
      get: () => d, set: v => { d = +v.toFixed(2); result.textContent = ''; draw(); },
      at: px => Math.abs(toX(px) - CLOSE[i].a),
      text: v => `x within ${v} of ${CLOSE[i].a}`,
    });
    const draw = () => {
      const r = CLOSE[i], win = [r.a - 2.2, r.a + 2.2, r.L - 3, r.L + 3];
      toX = px => win[0] + (px - 50) / 440 * 4.4;
      const good = x => Math.abs(r.f(x) - r.L) <= r.tol + 1e-9 ? r.f(x) : NaN;
      figure.innerHTML = graph(win, ints(r.a - 2, r.a + 2), ints(r.L - 2, r.L + 2), `Graph of y = ${r.name} with a band around ${r.L}`,
        ({ X, Y, path }) => `<rect x="50" y="${Y(r.L + r.tol)}" width="440" height="${Y(r.L - r.tol) - Y(r.L + r.tol)}" fill="#2f855a" opacity=".16"/>`
          + `<rect x="${X(r.a - d)}" y="10" width="${X(r.a + d) - X(r.a - d)}" height="260" fill="#dd6b20" opacity=".16"/>`
          + line(`M50,${Y(r.L + r.tol)}H490M50,${Y(r.L - r.tol)}H490`, '#2f855a', 2)
          + line(`M${X(r.a - d)},10V270M${X(r.a + d)},10V270`, '#dd6b20', 2)
          + line(path(r.f), '#a0aec0', 2) + line(path(r.f, r.a - d, r.a + d), '#c53030', 5, 'stroke-dasharray="6 4"')
          + line(path(good, r.a - d, r.a + d), '#2f855a', 5) + dot(X(r.a), Y(r.L), '#1b3a5c'));
      el.querySelector('.prompt').textContent = `y = ${r.name}: keep f(x) within ${r.tol} of ${r.L} by keeping x close to ${r.a}. Your distance: ${d}`;
      sync();
    };
    check.addEventListener('click', () => {
      const r = CLOSE[i], best = bestDelta(r);
      result.textContent = d > best ? `✗ Too wide: the dashed part leaves the band. Make it narrower.`
        : d < best ? `✓ It works: every x within ${d} of ${r.a} stays in the band. Can you go wider?`
          : `✓ The widest of the offered steps: ${best}.`;
    });
    next.addEventListener('click', () => { i = (i + 1) % CLOSE.length; d = 1.5; result.textContent = ''; draw(); });
    draw();
  }

  // Unit circle: sin x ≤ x ≤ tan x squeezes sin x / x.
  for (const el of document.querySelectorAll('.squeeze-widget')) {
    const figure = el.querySelector('.figure'), R = 260;
    let x = 1;
    const sync = draggable(figure, {
      label: 'Angle x in radians', min: 0.05, max: 1.05, step: 0.05,
      get: () => x, set: v => { x = +v.toFixed(2); draw(); }, at: (px, py) => Math.atan2(-py, px),
      text: v => `x ${v} radians, sine x over x ${squeeze(v).ratio.toFixed(4)}`,
    });
    const draw = () => {
      const s = squeeze(x), c = Math.cos(x) * R, h = s.sin * R, t = s.tan * R;
      figure.innerHTML = `<svg viewBox="-20 -480 500 500" width="400" height="400" role="img" aria-label="Unit circle with triangle, sector and large triangle for the angle x">`
        + `<path d="M0,0L${R},0L${R},${-t}Z" fill="#fff4e5" stroke="#dd6b20" stroke-width="3"/>`
        + `<path d="M0,0L${R},0A${R},${R} 0 0 0 ${c},${-h}Z" fill="#e8f6ee" stroke="#2f855a" stroke-width="3"/>`
        + `<path d="M0,0L${R},0L${c},${-h}Z" fill="#eef4fb" stroke="#2b6cb0" stroke-width="3"/>`
        + line(`M${R},0A${R},${R} 0 0 0 0,${-R}`, '#1b3a5c', 2) + line(`M-10,0H470M0,10V-470`, '#52606d', 2)
        + dot(c, -h, '#1b3a5c')
        + `<g font-size="22" fill="#1b3a5c" paint-order="stroke" stroke="#fff" stroke-width="4"><text x="${R - 6}" y="18">1</text><text x="-18" y="${-R}">1</text>`
        + `<text x="${R + 12}" y="${-t / 2}">tan x</text></g></svg>`;
      el.querySelector('.readout').innerHTML = `sin x = ${s.sin.toFixed(4)} ≤ x = ${x.toFixed(2)} ≤ tan x = ${s.tan.toFixed(4)}<br>sin x / x = <b>${s.ratio.toFixed(5)}</b>`;
      sync();
    };
    draw();
  }

  // Zoom out: the curve hugs its asymptotes.
  for (const el of document.querySelectorAll('.asymptote-widget')) {
    const picks = [...el.querySelectorAll('[data-asym]')], zoom = el.querySelector('.zoom');
    const SPANS = [[6, 2], [12, 4], [48, 16]];
    let i = 0, z = 0;
    const draw = () => {
      const a = ASYMPTOTES[i], [r, step] = SPANS[z], ticks = ints(-r + step, r - step, step);
      el.querySelector('.figure').innerHTML = graph([-r, r, -r, r], ticks, ticks, `Graph of y = ${a.name} with its asymptotes`,
        ({ X, Y, path }) => line(`M${X(a.pole)},10V270`, '#dd6b20', 3, 'stroke-dasharray="8 6"')
          + line(path(x => a.k * x + a.b), '#2f855a', 3, 'stroke-dasharray="3 5"') + line(path(a.f, -r, r, a.pole, 8000), '#2b6cb0', 3));
      el.querySelector('.readout').innerHTML = `y = ${a.name} &emsp; vertical: x = ${a.pole} (long dashes) &emsp; ${a.line}`;
      zoom.textContent = z === SPANS.length - 1 ? 'Zoom back in' : 'Zoom out';
    };
    picks.forEach((b, j) => b.addEventListener('click', () => { i = j; z = 0; press(picks, b); draw(); }));
    zoom.addEventListener('click', () => { z = (z + 1) % SPANS.length; draw(); });
    press(picks, picks[0]);
    draw();
  }

  // Game: name the kind of break.
  for (const el of document.querySelectorAll('.kind-game')) {
    const answers = [...el.querySelectorAll('[data-kind]')], next = el.querySelector('.next'), result = el.querySelector('.readout');
    let i = 0, score = 0, solved;
    const WHY = {
      continuous: 'the limit exists and equals the value', removable: 'the limit exists but differs from the value, or there is no value',
      jump: 'the one-sided limits are finite and different', infinite: 'a one-sided limit is infinite',
    };
    const draw = () => {
      const r = KINDS[i], hole = r.kind === 'removable' || r.kind === 'jump';
      el.querySelector('.figure').innerHTML = graph([-4, 4, -4, 4], ints(-3, 3), ints(-3, 3), `Graph of a function near x = ${r.a}`,
        ({ X, Y, path }) => {
          const left = r.f(r.a - 1e-6), right = r.f(r.a + 1e-6), v = r.f(r.a);
          return line(path(r.f, -4, 4, r.kind === 'continuous' ? undefined : r.a), '#2b6cb0', 4)
            + (hole ? dot(X(r.a), Y(left), '#2b6cb0', true) + (r.kind === 'jump' ? dot(X(r.a), Y(right), '#2b6cb0', true) : '') : '')
            + (hole && Number.isFinite(v) ? dot(X(r.a), Y(v), '#2b6cb0') : '');
        });
      el.querySelector('.prompt').textContent = `What happens at x = ${num(r.a)}?`;
      answers.forEach(b => { b.className = ''; b.textContent = b.dataset.kind; });
      result.textContent = '';
      solved = false;
    };
    answers.forEach(b => b.addEventListener('click', () => {
      const r = KINDS[i], ok = b.dataset.kind === r.kind;
      if (ok && !solved) { score++; solved = true; }
      b.className = ok ? 'right' : 'wrong';
      b.textContent = (ok ? '✓ ' : '✗ ') + b.dataset.kind;
      el.querySelector('.score').textContent = `Solved: ${score}`;
      result.textContent = ok ? `Correct: ${WHY[r.kind]}.` : 'Not correct. Try again.';
    }));
    next.addEventListener('click', () => { i = (i + 3) % KINDS.length; draw(); });
    draw();
  }
})();
