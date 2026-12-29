// Draws fractions written with a slash ("−√3/2", "sin(7π/6)") with a horizontal bar.
// Load it first: practice.js and widgets.js use it when it is on the page. Also require()-able.
(function () {
  const PART = '(?:\\d+)?(?:√\\d+|[πxy])|\\d+|\\|[a-z]\\||[a-z]';
  const FRAC = `(?<![\\wπ√|])(?:${PART})/(?:${PART})(?![\\wπ])`;
  const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // A whole number, a root, a letter or a sign; √3 gets a real root bar.
  const TOKEN = new RegExp(`${FRAC}|√\\d+|\\d+(?:\\.\\d+)?|sin|cos|tan|[a-zA-Zθπ]|\\S`, 'g');

  function atoms(text) {
    let start = true;
    return (text.match(TOKEN) || []).map(t => {
      const first = start;
      start = false;
      if (t.length > 2 && t.includes('/')) return `<mfrac>${t.split('/').map(part => {
        const inside = atoms(part);
        return /^(\d+|√\d+|[a-zπ])$/.test(part) ? inside : `<mrow>${inside}</mrow>`;
      }).join('')}</mfrac>`;
      if (t[0] === '√') return `<msqrt><mn>${t.slice(1)}</mn></msqrt>`;
      if (/^\d/.test(t)) return `<mn>${t}</mn>`;
      if (/^[a-zA-Zθπ]/.test(t)) return `<mi>${t}</mi>`;
      start = t !== ')';
      // A minus at the start or after another sign belongs to the number, so no space after it.
      return `<mo${first && t === '−' ? ' form="prefix"' : ''}${t === '|' ? ' stretchy="false"' : ''}>${escape(t)}</mo>`;
    }).join('');
  }
  const math = inside => `<math displaystyle="true">${inside}</math>`;
  // A run that must stay on one line: "sin(…)" or "−a/b", with its sign and punctuation.
  const RUN = new RegExp(`−?(?:(?:sin|cos|tan)?\\([^()]*?${FRAC}[^()]*\\)|${FRAC})[.,:;?\\])]*`, 'g');
  const LONE = new RegExp(`^(−?)\\((${FRAC})\\)$`);

  function mathHtml(text) {
    let out = '', from = 0;
    for (const m of text.matchAll(RUN)) {
      const [, run, tail] = m[0].match(/^(.*?)([.,:;?\]]*)$/);
      const [, sign, name, body] = run.match(/^(−?)(sin|cos|tan)?\((.*)\)$/) || [];
      // "(1/2) sin x": the bar makes these brackets needless.
      const inside = LONE.test(run) ? atoms(run.replace(LONE, '$1$2'))
        : body ? `${sign && atoms(sign)}${name ? `<mi>${name}</mi>` : ''}<mrow><mo>(</mo><mrow>${atoms(body)}</mrow><mo>)</mo></mrow>`
          : atoms(run);
      out += `${escape(text.slice(from, m.index))}<span class="run">${math(inside)}${escape(tail)}</span>`;
      from = m.index + m[0].length;
    }
    return out + escape(text.slice(from));
  }

  // The same for an SVG label centred at x with its first baseline at y.
  function mathSvg(text, x, y, size) {
    const m = text.match(/^(−?)(.+)\/(.+)$/);
    if (!m) return `<text x="${x}" y="${y}">${text}</text>`;
    const half = Math.max(m[2].length, m[3].length) * size * 0.3 + 1, bar = y + size * 0.3;

    return `<rect x="${x - half}" y="${bar - 3}" width="${2 * half}" height="6" fill="#fff" stroke="none"/>`
      + `<text x="${x}" y="${y}">${m[2]}</text><text x="${x}" y="${y + size * 1.2}">${m[3]}</text>`
      + (m[1] && `<text x="${x - half - size * 0.35}" y="${bar + size * 0.33}">−</text>`)
      + `<path d="M${x - half},${bar}h${2 * half}" stroke="#1b3a5c" stroke-width="1.6"/>`;
  }

  const api = { mathHtml, mathSvg };
  if (typeof module === 'object') module.exports = api;
  else Object.assign(window, api);
})();
