// Lesson widgets for polynomials. Load after interact.js; the maths is also require()-able.
(function () {
  // coefficients, highest power first
  function horner(p, c) {
    const bottom = [p[0]], products = [];
    for (let i = 1; i < p.length; i++) {
      products.push(c * bottom[i - 1]);
      bottom.push(p[i] + c * bottom[i - 1]);
    }
    return { bottom, products };
  }
  const HORNER = [{ p: [2, -3, -11, 6], c: 3 }, { p: [1, 0, -7, 2], c: -2 }, { p: [1, -5, 2, 7, -1], c: 2 }];
  const SEARCH = [[2, -3, -11, 6], [1, -2, -5, 6], [2, 1, -5, 2], [1, 0, -7, 6]];
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const divisors = n => Array.from({ length: Math.abs(n) }, (_, i) => i + 1).filter(d => n % d === 0);
  // Every ±p/q with p dividing the constant and q the leading coefficient.
  function candidates(p) {
    const out = [];
    for (const q of divisors(p[0])) for (const a of divisors(p[p.length - 1])) {
      if (gcd(a, q) === 1) out.push([a, q], [-a, q]);
    }
    return out;
  }
  // P(a/q) as a reduced fraction [numerator, denominator].
  function valueAt(p, a, q) {
    const n = p.length - 1, top = p.reduce((s, c, i) => s + c * a ** (n - i) * q ** i, 0), d = q ** n, g = gcd(top, d);
    return [top / g, d / g];
  }
  // Sign of lead·(x − r1)(x − r2)… on each interval between different roots.
  function signIntervals(roots, lead) {
    const ends = [-Infinity, ...[...new Set(roots)].sort((a, b) => a - b), Infinity];
    return ends.slice(1).map((to, i) => ({
      from: ends[i], to, sign: Math.sign(lead) * (roots.filter(r => r >= to).length % 2 ? -1 : 1),
    }));
  }

  if (typeof module === 'object') { module.exports = { horner, HORNER, SEARCH, candidates, valueAt, signIntervals }; return; }
  const { keepKeys, draggable, toView } = window.interact;
  document.querySelectorAll('.widget').forEach(keepKeys);

  const num = n => (n < 0 ? '−' : '') + Math.abs(n);
  const frac = (a, q) => q === 1 ? num(a) : `${num(a)}/${q}`;
  const sup = n => n === 1 ? '' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[n];
  const text = p => p.map((a, i) => [a, p.length - 1 - i]).filter(t => t[0]).map(([a, n], i) => {
    const m = Math.abs(a), body = n ? (m === 1 ? '' : m) + 'x' + sup(n) : m;
    return (i ? (a < 0 ? ' − ' : ' + ') : (a < 0 ? '−' : '')) + body;
  }).join('');
  const line = (d, color, width = 1, extra = '') =>
    `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" ${extra}/>`;
  const press = (buttons, on) => buttons.forEach(b => {
    b.setAttribute('aria-pressed', b === on);
    b.classList.toggle('act', b === on);
  });

  // Drag the roots of a cubic: the graph and the sign chart follow.
  for (const el of document.querySelectorAll('.roots-widget')) {
    const figure = el.querySelector('.figure'), buttons = [...el.querySelectorAll('[data-root]')];
    const roots = [-3, 1, 3];
    let lead = 1, k = 0;
    const X = x => x * 50, Y = y => -y * 10;
    const f = x => lead * (x - roots[0]) * (x - roots[1]) * (x - roots[2]) / 4;
    // Picks the nearest root before the drag starts.
    figure.addEventListener('pointerdown', e => {
      const svg = figure.querySelector('svg');
      const [px] = toView(svg.getBoundingClientRect(), svg.viewBox.baseVal, e.clientX, e.clientY);
      const gaps = roots.map(r => Math.abs(X(r) - px));
      if (gaps[k] > Math.min(...gaps)) { k = gaps.indexOf(Math.min(...gaps)); press(buttons, buttons[k]); }
    });
    const sync = draggable(figure, {
      label: 'Chosen root of the cubic', min: -4, max: 4, step: 0.5,
      get: () => roots[k], set: v => { roots[k] = v; draw(); }, at: px => px / 50,
      text: v => `root ${k + 1} at ${v}`,
    });
    const draw = () => {
      let grid = '', labels = '';
      for (let x = -5; x <= 5; x++) {
        grid += `M${X(x)},${Y(12)}V${Y(-12)}`;
        if (x && Math.abs(x) < 5) labels += `<text x="${X(x)}" y="28" text-anchor="middle">${num(x)}</text>`;
      }
      for (let y = -12; y <= 12; y += 4) {
        grid += `M${X(-5)},${Y(y)}H${X(5)}`;
        if (y && Math.abs(y) < 12) labels += `<text x="-6" y="${Y(y) - 3}" text-anchor="end">${num(y)}</text>`;
      }
      let d = '';
      for (let i = -100; i <= 100; i++) d += `${i === -100 ? 'M' : 'L'}${X(i / 20)},${Y(Math.max(-14, Math.min(14, f(i / 20))))}`;
      const parts = signIntervals(roots, lead);
      const chart = parts.map(p => {
        const a = X(Math.max(-5, p.from)), b = X(Math.min(5, p.to));
        return `<rect x="${a}" y="130" width="${b - a}" height="40" fill="${p.sign > 0 ? '#e8f6ee' : '#fdecec'}" stroke="#52606d"/>`
          + `<text x="${(a + b) / 2}" y="158" text-anchor="middle" font-size="26" font-weight="700">${p.sign > 0 ? '+' : '−'}</text>`;
      }).join('');
      figure.innerHTML = `<svg viewBox="-260 -130 520 305" width="520" height="305" role="img" aria-label="Graph of a cubic with its sign chart">`
        + `<clipPath id="clip-roots"><rect x="-250" y="-120" width="500" height="240"/></clipPath>`
        + line(grid, '#dbe2ea') + line(`M-250,0H250M0,-120V120`, '#52606d', 2)
        + `<g clip-path="url(#clip-roots)">${line(d, '#2b6cb0', 4)}</g>`
        + roots.map((r, i) => `<circle cx="${X(r)}" cy="0" r="${i === k ? 10 : 7}" fill="${i === k ? '#dd6b20' : '#1b3a5c'}"/>`).join('')
        + `<g font-size="15" fill="#1b3a5c" paint-order="stroke" stroke="#fff" stroke-width="4">${labels}</g>${chart}</svg>`;
      const factors = roots.map(r => r ? `(x ${r < 0 ? '+' : '−'} ${Math.abs(r)})` : 'x').join('');
      el.querySelector('.readout').innerHTML = `y = ${lead < 0 ? '−' : ''}${factors}/4 &emsp; `
        + `y &gt; 0 on: <b>${parts.filter(p => p.sign > 0).map(p => `(${p.from === -Infinity ? '−∞' : num(p.from)}, ${p.to === Infinity ? '∞' : num(p.to)})`).join(' ∪ ')}</b>`;
      sync();
    };
    buttons.forEach((b, i) => b.addEventListener('click', () => { k = i; press(buttons, b); draw(); }));
    el.querySelector('[data-flip]').addEventListener('click', () => { lead = -lead; draw(); });
    press(buttons, buttons[0]);
    draw();
  }

  // Horner's scheme, one operation at a time.
  for (const el of document.querySelectorAll('.horner-widget')) {
    const [next, reset, other] = el.querySelectorAll('button'), figure = el.querySelector('.figure');
    let i = 0, k = 0;
    const draw = () => {
      const { p, c } = HORNER[i], { bottom, products } = horner(p, c), n = p.length;
      // Step 1 brings down the first number; then multiply and add in turns.
      const total = 2 * n - 1, shownB = Math.ceil(k / 2), shownP = Math.floor(k / 2);
      const cell = (v, on) => `<td${on ? ' class="now"' : ''}>${v}</td>`;
      figure.innerHTML = `<table class="horner"><tbody><tr><th></th>${p.map((v, j) => cell(num(v), k && k % 2 && j === shownB - 1 && j)).join('')}</tr>`
        + `<tr><th>c = ${num(c)}</th>${p.map((v, j) => cell(j && j <= shownP ? num(products[j - 1]) : '', k && k % 2 === 0 && j === shownP)).join('')}</tr>`
        + `<tr class="sum"><th></th>${p.map((v, j) => cell(j < shownB ? num(bottom[j]) : '', k % 2 && j === shownB - 1)).join('')}</tr></tbody></table>`;
      const j = shownP;
      el.querySelector('.prompt').textContent = `P(x) = ${text(p)}, divided by x ${c < 0 ? '+' : '−'} ${Math.abs(c)}`;
      el.querySelector('.readout').textContent = k === 0 ? 'Press Next step.'
        : k === total ? `Done. Quotient ${text(bottom.slice(0, -1))}, remainder ${num(bottom[n - 1])} = P(${num(c)}).`
          : k === 1 ? `Bring down ${num(p[0])}.`
            : k % 2 === 0 ? `Multiply: ${num(c)} · (${num(bottom[j - 1])}) = ${num(products[j - 1])}.`
              : `Add: ${num(p[shownB - 1])} + (${num(products[shownB - 2])}) = ${num(bottom[shownB - 1])}.`;
      next.disabled = k === total;
    };
    next.addEventListener('click', () => { k++; draw(); if (next.disabled) reset.focus(); });
    reset.addEventListener('click', () => { k = 0; draw(); });
    other.addEventListener('click', () => { i = (i + 1) % HORNER.length; k = 0; draw(); });
    draw();
  }

  // Game: test candidates and find every rational root.
  for (const el of document.querySelectorAll('.search-widget')) {
    const figure = el.querySelector('.figure'), result = el.querySelector('.readout');
    let i = 0;
    const start = () => {
      const p = SEARCH[i], found = [];
      el.querySelector('.prompt').textContent = `Find all ${p.length - 1} roots of P(x) = ${text(p)}`;
      figure.replaceChildren(...candidates(p).map(([a, q]) => {
        const b = Object.assign(document.createElement('button'), { type: 'button', textContent: frac(a, q) });
        b.addEventListener('click', () => {
          const [top, d] = valueAt(p, a, q), root = top === 0;
          b.textContent = (root ? '✓ ' : '✗ ') + frac(a, q);
          b.className = root ? 'right' : 'wrong';
          if (root && !found.includes(b)) found.push(b);
          result.textContent = `P(${frac(a, q)}) = ${frac(top, d)}: ${root ? 'a root' : 'not a root'}. Found ${found.length} of ${p.length - 1}.`;
        });
        return b;
      }));
      result.textContent = 'Press a candidate to test it.';
    };
    el.querySelector('.next').addEventListener('click', () => { i = (i + 1) % SEARCH.length; start(); });
    start();
  }
})();
