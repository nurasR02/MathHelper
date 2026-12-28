// Lesson widgets for counting and probability. Load after interact.js; the maths is also require()-able.
(function () {
  const choose = (n, k) => k ? choose(n - 1, k - 1) * n / k : 1;
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const reduce = (p, q) => { const g = gcd(p, q); return [p / g, q / g]; };
  // Different strings from all the letters of a word.
  const arrangements = word => {
    const seen = {};
    return [...word].reduce((v, c, i) => v * (i + 1) / (seen[c] = (seen[c] || 0) + 1), 1);
  };
  const WORDS = ['MAT', 'BOOK', 'MATH', 'LEVEL'];
  // Two draws from r red and b blue balls; back says the first ball is returned.
  function tree(r, b, back) {
    const n = r + b;
    return ['RR', 'RB', 'BR', 'BB'].map(path => {
      const [x, y] = path, first = x === 'R' ? r : b;
      const second = (y === 'R' ? r : b) - (!back && x === y ? 1 : 0), m = back ? n : n - 1;
      return { path, steps: [reduce(first, n), reduce(second, m)], p: reduce(first * second, n * m) };
    });
  }
  const die = rand => 1 + Math.floor(rand() * 6);
  const EXPERIMENTS = [
    { name: 'a coin shows heads', p: [1, 2], trial: rand => rand() < 0.5 },
    { name: 'two dice give sum 7', p: [1, 6], trial: rand => die(rand) + die(rand) === 7 },
    { name: 'two balls from 3 red + 2 blue are both red', p: [3, 10],
      trial: rand => { const first = rand() * 5 < 3; return first && rand() * 4 < 2; } },
    { name: 'four rolls give at least one six', p: [671, 1296], trial: rand => [1, 2, 3, 4].map(() => die(rand)).includes(6) },
  ];

  if (typeof module === 'object') { module.exports = { choose, arrangements, WORDS, tree, EXPERIMENTS }; return; }
  const { keepKeys } = window.interact;
  document.querySelectorAll('.widget').forEach(keepKeys);

  const make = (text, onclick) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick });
  const show = ([p, q]) => q === 1 ? String(p) : `${p}/${q}`;
  const press = (buttons, on) => buttons.forEach(b => {
    b.setAttribute('aria-pressed', b === on);
    b.classList.toggle('act', b === on);
  });

  // Click a number of Pascal's triangle.
  for (const el of document.querySelectorAll('.pascal-widget')) {
    const figure = el.querySelector('.figure'), result = el.querySelector('.readout');
    const cells = [];
    for (let n = 0; n <= 7; n++) {
      const row = document.createElement('div');
      cells.push(Array.from({ length: n + 1 }, (_, k) => {
        const b = make(choose(n, k), () => select(n, k));
        b.setAttribute('aria-label', `C(${n}, ${k}) = ${choose(n, k)}`);
        return b;
      }));
      row.append(...cells[n]);
      figure.append(row);
    }
    const sup = i => i === 1 ? '' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[i];
    const term = (n, k) => (choose(n, k) === 1 && n ? '' : choose(n, k)) + (n - k ? 'a' + sup(n - k) : '') + (k ? 'b' + sup(k) : '');
    function select(n, k) {
      cells.flat().forEach(b => { b.className = ''; b.removeAttribute('aria-pressed'); });
      cells[n][k].className = 'sel';
      cells[n][k].setAttribute('aria-pressed', 'true');
      const parents = n && k && k < n ? [cells[n - 1][k - 1], cells[n - 1][k]] : [];
      parents.forEach(b => { b.className = 'parent'; });
      result.innerHTML = `C(${n}, ${k}) = <b>${choose(n, k)}</b>`
        + (parents.length ? ` = ${choose(n - 1, k - 1)} + ${choose(n - 1, k)} (dashed)` : ' (an edge: 1)')
        + `<br>(a + b)${n === 1 ? '' : sup(n)} = ${Array.from({ length: n + 1 }, (_, i) => term(n, i)).join(' + ')}`;
    }
    select(4, 2);
  }

  // Two draws as a tree.
  for (const el of document.querySelectorAll('.tree-widget')) {
    const figure = el.querySelector('.figure'), result = el.querySelector('.readout');
    const events = [...el.querySelectorAll('[data-event]')], mode = el.querySelector('.mode');
    const HIT = { RR: p => p === 'RR', one: p => p[0] !== p[1], least: p => p.includes('R'), same: p => p[0] === p[1] };
    let r = 3, b = 2, back = false, event = events[0];
    const draw = () => {
      const leaves = tree(r, b, back), hit = l => HIT[event.dataset.event](l.path);
      const color = c => c === 'R' ? '#c53030' : '#2b6cb0';
      const edge = (x1, y1, x2, y2, on) => `<path d="M${x1},${y1}L${x2},${y2}" stroke="${on ? '#dd6b20' : '#718096'}" stroke-width="${on ? 5 : 2}" fill="none"/>`;
      const node = (x, y, c) => `<circle cx="${x}" cy="${y}" r="17" fill="${color(c)}"/><text x="${x}" y="${y + 6}" text-anchor="middle" fill="#fff">${c}</text>`;
      const label = (x, y, text) => `<text x="${x}" y="${y}" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="5">${text}</text>`;
      let body = '';
      [0, 1].forEach(i => {
        const y = 80 + 160 * i, pair = leaves.slice(2 * i, 2 * i + 2), c = 'RB'[i];
        body += edge(30, 160, 160, y, pair.some(hit)) + label(95, (160 + y) / 2 - 4, show(pair[0].steps[0]));
        pair.forEach((l, j) => {
          const ly = y - 40 + 80 * j;
          body += edge(160, y, 300, ly, hit(l)) + label(230, (y + ly) / 2 - 2, show(l.steps[1])) + node(300, ly, l.path[1])
            + `<text x="330" y="${ly + 6}">${hit(l) ? '✓ ' : ''}${l.path}: ${show(l.p)}</text>`;
        });
        body += node(160, y, c);
      });
      figure.innerHTML = `<svg viewBox="0 0 480 320" width="480" height="320" role="img" aria-label="Tree of two draws from a bag" font-size="19" fill="#1b3a5c">`
        + `<circle cx="30" cy="160" r="7" fill="#1b3a5c"/>${body}</svg>`;
      const chosen = leaves.filter(hit), [p, q] = chosen.reduce(([x, y], l) => reduce(x * l.p[1] + l.p[0] * y, y * l.p[1]), [0, 1]);
      result.innerHTML = `${r} red, ${b} blue, ${back ? 'the ball is returned' : 'no return'}. `
        + `P(${event.textContent}) = ${chosen.map(l => show(l.p)).join(' + ')} = <b>${show([p, q])}</b>`;
      mode.textContent = back ? 'Return: yes' : 'Return: no';
    };
    el.querySelectorAll('[data-ball]').forEach(btn => btn.addEventListener('click', () => {
      const step = +btn.dataset.step, clamp = v => Math.min(5, Math.max(2, v + step));
      if (btn.dataset.ball === 'r') r = clamp(r); else b = clamp(b);
      draw();
    }));
    events.forEach(btn => btn.addEventListener('click', () => { event = btn; press(events, btn); draw(); }));
    mode.addEventListener('click', () => { back = !back; draw(); });
    press(events, event);
    draw();
  }

  // Repeat an experiment and watch the relative frequency.
  for (const el of document.querySelectorAll('.sim-widget')) {
    const figure = el.querySelector('.figure'), result = el.querySelector('.readout');
    const picks = [...el.querySelectorAll('[data-exp]')];
    let e = EXPERIMENTS[0], n = 0, hits = 0, history = [];
    const draw = () => {
      const top = Math.max(100, n), X = i => 50 + 440 * i / top, Y = v => 240 - 220 * v, p = e.p[0] / e.p[1];
      const grid = [0, 0.25, 0.5, 0.75, 1].map(v => `<path d="M50,${Y(v)}H490" stroke="#dbe2ea"/><text x="43" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('')
        + [0, top / 2, top].map(i => `<text x="${X(i)}" y="262" text-anchor="middle">${Math.round(i)}</text>`).join('');
      const stride = Math.max(1, Math.floor(history.length / 400));
      const path = history.filter((_, i) => i % stride === 0 || i === history.length - 1);
      figure.innerHTML = `<svg viewBox="0 0 500 270" width="500" height="270" role="img" aria-label="Relative frequency against the number of trials" font-size="15" fill="#1b3a5c">`
        + `${grid}<path d="M50,20V240H490" stroke="#52606d" stroke-width="2" fill="none"/>`
        + `<path d="M50,${Y(p)}H490" stroke="#dd6b20" stroke-width="3" stroke-dasharray="8 6"/>`
        + (path.length ? `<path d="M${path.map(([i, v]) => `${X(i)},${Y(v)}`).join('L')}" stroke="#2b6cb0" stroke-width="2.5" fill="none"/>` : '')
        + `</svg>`;
      result.innerHTML = `P(${e.name}) = <b>${show(e.p)} ≈ ${p.toFixed(3)}</b> (dashed)<br>`
        + (n ? `Trials: ${n}, successes: ${hits}, frequency ${(hits / n).toFixed(3)} (solid)` : 'No trials yet.');
    };
    const reset = () => { n = hits = 0; history = []; draw(); };
    el.querySelectorAll('[data-run]').forEach(btn => btn.addEventListener('click', () => {
      for (let i = 0; i < +btn.dataset.run && n < 100000; i++) {
        hits += e.trial(Math.random) ? 1 : 0;
        history.push([++n, hits / n]);
      }
      draw();
    }));
    picks.forEach((btn, i) => btn.addEventListener('click', () => { e = EXPERIMENTS[i]; press(picks, btn); reset(); }));
    el.querySelector('.reset').addEventListener('click', reset);
    press(picks, picks[0]);
    draw();
  }

  // Build every different string from the letters of a word.
  for (const el of document.querySelectorAll('.letters-widget')) {
    const tiles = el.querySelector('.tiles'), result = el.querySelector('.readout');
    const made = el.querySelector('.made'), found = el.querySelector('.found');
    let w = 0, now = '', seen = new Set();
    const start = () => {
      now = '';
      const word = WORDS[w];
      el.querySelector('.prompt').textContent = `Make every different string from the letters of ${word}`;
      tiles.replaceChildren(...[...word].map((c, i) => {
        const b = make(c, () => {
          // aria-disabled, not disabled: keyboard focus must stay on the tile.
          if (b.getAttribute('aria-disabled') === 'true') return;
          b.setAttribute('aria-disabled', 'true');
          now += c;
          made.textContent = now;
          if (now.length < word.length) return;
          result.textContent = `${now}: ${seen.has(now) ? 'already found' : 'new'}. `;
          seen.add(now);
          found.textContent = [...seen].join('  ');
          report();
          now = '';
          tiles.querySelectorAll('button').forEach(t => t.removeAttribute('aria-disabled'));
        });
        b.setAttribute('aria-label', `letter ${c}, tile ${i + 1}`);
        return b;
      }));
      made.textContent = '';
    };
    const report = () => { result.textContent += `Found ${seen.size} of ${arrangements(WORDS[w])}.`; };
    const restart = () => { seen = new Set(); found.textContent = ''; start(); result.textContent = ''; report(); };
    el.querySelector('.clear').addEventListener('click', () => { start(); });
    el.querySelector('.next').addEventListener('click', () => { w = (w + 1) % WORDS.length; restart(); });
    restart();
  }
})();
