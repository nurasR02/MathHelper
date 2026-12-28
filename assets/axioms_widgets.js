// Widgets for the axioms deck; window.geoKit is shared with the later geometry decks.
// Load after trig.js, interact.js, parallel.js, solids.js and axioms.js; the maths is also require()-able.
(function () {
  const node = typeof module === 'object';
  const set = node ? require('./axioms.js') : window.axiomSet;
  const cubeSet = node ? require('./parallel.js') : window.parallelSet;
  const { CUBE, EDGES, names, section } = cubeSet;

  const POINTS = { ...CUBE, K: [1, 0, 0], O: [1, 1, 1] };
  // What the chosen points fix.
  function judge(list) {
    if (list.length < 2) return { kind: '', text: 'Choose points: two, three, then a fourth.' };
    const who = list.join(', ');
    if (list.length === 2) return { kind: 'line', text: `${who}: exactly one line, but infinitely many planes contain it.` };
    const kind = set.flatness(list.map(n => POINTS[n]));
    const text = {
      line: `${who} are collinear: infinitely many planes pass through them.`,
      plane: list.length === 3 ? `${who} are not collinear: they fix exactly one plane (shaded).`
        : `${who} are coplanar: all lie in the shaded plane.`,
      none: `${who} are not coplanar: the shaded plane of three of them misses the fourth.`,
    }[kind];
    return { kind, text };
  }
  // The hinged plane reaches the point C, which stands at 30 degrees.
  const holds = angle => angle === 30;

  if (node) {
    module.exports = { judge, holds };
    return;
  }
  const kit = window.solidKit;
  if (!kit) return;
  const { SOLIDS, project, turnable, line, label, texts, svg, projected, edgeLines, vertexLabels, press } = kit;
  const NAVY = '#1b3a5c', BLUE = '#2b6cb0', ORANGE = '#dd6b20', GREEN = '#2f855a';

  // One picture from 3D data. segs: [a, b, color, width, dashed]; polys: [corners, color]; dots: [p, color];
  // tags: [p, text, dx, dy]. cube adds the cube with its hidden edges dashed.
  function draw(view, name, { cube, polys = [], segs = [], dots = [], tags = [] }) {
    const flat = p => project(p, view.yaw, view.pitch);
    const points = cube && projected(SOLIDS.cube, view);
    return svg(name, (cube ? edgeLines(SOLIDS.cube, points, view, () => [NAVY, 2]) : '')
      + polys.map(([list, color]) => `<polygon points="${list.map(p => `${flat(p).x},${flat(p).y}`).join(' ')}"`
        + ` fill="${color}" fill-opacity=".22" stroke="${color}" stroke-width="1.5"/>`).join('')
      + segs.map(([a, b, color, width = 3, dashed]) => line(flat(a), flat(b), color, width, dashed)).join('')
      + dots.map(([p, color]) => `<circle cx="${flat(p).x}" cy="${flat(p).y}" r="6" fill="${color}"/>`).join('')
      + texts((cube ? vertexLabels(points) : '')
        + tags.map(([p, text, dx = 0, dy = -15]) => label({ x: flat(p).x + dx, y: flat(p).y + dy }, text)).join('')));
  }
  // Range inputs and lists tall enough to tap on a phone.
  const tall = el => el.querySelectorAll('input, select').forEach(i => { i.style.blockSize = '42px'; if (i.tagName === 'SELECT') { i.style.font = 'inherit'; i.style.minInlineSize = '4em'; } });

  // True-or-false cards. items: [statement, truth, reason].
  function decide(el, items) {
    el.innerHTML = '<p class="prompt" style="margin-block-end:.6em"></p><div class="ctl"><button type="button">True</button><button type="button">False</button>'
      + '<button type="button">Next</button></div><div class="readout" aria-live="polite"></div>';
    const prompt = el.querySelector('p'), readout = el.querySelector('.readout');
    const [yes, no, next] = el.querySelectorAll('button');
    let at = 0;
    const show = () => {
      prompt.textContent = `${at + 1} of ${items.length}. ${items[at][0]}`;
      readout.textContent = 'Decide: true or false?';
      for (const b of [yes, no]) { b.className = ''; b.textContent = b === yes ? 'True' : 'False'; }
    };
    for (const b of [yes, no]) {
      b.addEventListener('click', () => {
        show();
        const [, truth, why] = items[at], ok = truth === (b === yes);
        b.className = ok ? 'right' : 'wrong';
        b.textContent = `${ok ? '✓' : '✗'} ${b.textContent}`;
        readout.textContent = `${ok ? 'Correct.' : 'Not correct.'} ${why}`;
      });
    }
    next.addEventListener('click', () => { at = (at + 1) % items.length; show(); });
    show();
  }
  window.geoKit = { draw, tall, decide, NAVY, BLUE, ORANGE, GREEN };

  const shift = p => p.map(v => v - 1);
  const VERTICES = Object.values(CUBE);
  const EDGE_PAIRS = EDGES.map(e => names(e).map(n => Object.keys(CUBE).indexOf(n)));

  for (const el of document.querySelectorAll('.points-widget')) {
    const buttons = [...el.querySelectorAll('[data-point]')], readout = el.querySelector('.readout');
    let picks = [];
    const redraw = turnable(el.querySelector('.figure'), view => {
      const { kind } = judge(picks), at = picks.map(n => POINTS[n]);
      // Three of the picks that are not on one line, to draw their plane.
      const three = set.sets(at, 3).find(t => set.flatness(t) === 'plane');
      const polys = three && (kind === 'plane' || kind === 'none')
        ? [[section(VERTICES, EDGE_PAIRS, three).map(shift), ORANGE]] : [];
      // Collinear picks: the segment between the two farthest apart covers them all.
      const gap = ([a, b]) => Math.hypot(...set.sub(a, b));
      const far = picks.length > 1 && kind === 'line'
        ? [[...set.sets(at, 2).reduce((a, b) => gap(b) > gap(a) ? b : a).map(shift), ORANGE, 5]] : [];
      return draw(view, 'Cube with the chosen points', { cube: true, polys, segs: far,
        dots: [...['K', 'O'].map(n => [shift(POINTS[n]), NAVY]), ...at.map(p => [shift(p), BLUE])],
        tags: ['K', 'O'].map(n => [shift(POINTS[n]), n]) });
    });
    const update = () => {
      buttons.forEach(b => {
        const on = picks.includes(b.dataset.point);
        b.setAttribute('aria-pressed', on);
        b.classList.toggle('act', on);
      });
      readout.textContent = judge(picks).text;
      redraw();
    };
    buttons.forEach(b => b.addEventListener('click', () => {
      const n = b.dataset.point;
      picks = picks.includes(n) ? picks.filter(p => p !== n) : [...picks, n].slice(-4);
      update();
    }));
    el.querySelector('[data-clear]').addEventListener('click', () => { picks = []; update(); });
    update();
  }

  // Turn a plane about the line AB until it catches C.
  for (const el of document.querySelectorAll('.hinge-widget')) {
    const slider = el.querySelector('input'), readout = el.querySelector('.readout');
    const ray = (deg, r, x) => [x, r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)];
    const c = ray(30, 1, 0.3), a = [-1, 0, 0], b = [1, 0, 0];
    const redraw = turnable(el.querySelector('.figure'), view => {
      const t = +slider.value, hit = holds(t);
      return draw(view, 'A plane turning about the line AB', {
        polys: [[[ray(t, 1.35, -1.4), ray(t, 1.35, 1.4), ray(t, -1.35, 1.4), ray(t, -1.35, -1.4)], hit ? GREEN : BLUE]],
        segs: [[[-1.6, 0, 0], [1.6, 0, 0], NAVY, 4]],
        dots: [[a, NAVY], [b, NAVY], [c, ORANGE]], tags: [[a, 'A'], [b, 'B'], [c, 'C']] });
    });
    const update = () => {
      const t = +slider.value;
      slider.setAttribute('aria-valuetext', `${t} degrees${holds(t) ? ', the plane contains C' : ''}`);
      readout.textContent = holds(t) ? 'C is in the plane: this is the one and only plane (ABC).'
        : 'The plane contains the line AB but misses C. Keep turning.';
      redraw();
    };
    slider.addEventListener('input', update);
    tall(el);
    update();
  }

  // Two planes of the cube and their line of intersection.
  for (const el of document.querySelectorAll('.meet-widget')) {
    const buttons = [...el.querySelectorAll('button')], readout = el.querySelector('.readout');
    const corners = plane => names(plane).map(n => shift(CUBE[n]));
    let chosen = buttons[0];
    const redraw = turnable(el.querySelector('.figure'), view => {
      const [p, q] = chosen.dataset.planes.split(' ');
      const ends = chosen.dataset.line.split(' ').map(t => shift(t.split(',').map(Number)));
      return draw(view, 'Two planes of the cube and their common line',
        { cube: true, polys: [[corners(p), BLUE], [corners(q), GREEN]], segs: [[...ends, ORANGE, 6]] });
    });
    const choose = b => {
      chosen = b;
      press(buttons, b);
      readout.textContent = b.dataset.fact;
      redraw();
    };
    buttons.forEach(b => b.addEventListener('click', () => choose(b)));
    choose(chosen);
  }

  document.querySelectorAll('.axiom-game').forEach(el => decide(el, [
    ['Any three points determine exactly one plane.', false, 'Not if they are collinear: then infinitely many planes pass through them.'],
    ['Two intersecting lines determine exactly one plane.', true, 'This is a consequence of the axioms.'],
    ['Two planes can have exactly one common point.', false, 'Different planes with a common point share a whole line.'],
    ['If two points of a line lie in a plane, the whole line lies in it.', true, 'This is one of the axioms.'],
    ['Any four points lie in one plane.', false, 'The vertices of a tetrahedron do not.'],
    ['Through two parallel lines there passes exactly one plane.', true, 'Parallel lines lie in one plane by definition, and only one plane holds them.'],
  ]));
})();
