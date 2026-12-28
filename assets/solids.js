// Rotatable solids for the parallel lines and planes lesson. Needs trig.js, interact.js and parallel.js.
(function () {
  const set = typeof module === 'object' ? require('./parallel.js') : window.parallelSet;
  const { CUBE, EDGES, FACES, names, relate, section } = set;

  const centred = vertices => {
    const list = Object.values(vertices), mid = [0, 1, 2].map(k => list.reduce((s, p) => s + p[k], 0) / list.length);
    return Object.fromEntries(Object.entries(vertices).map(([n, p]) => [n, p.map((v, k) => v - mid[k])]));
  };
  const add = (...list) => [0, 1, 2].map(k => list.reduce((s, p) => s + p[k], 0));
  function prism(b, d, up) {
    const a = [0, 0, 0];
    return centred({ A: a, B: b, C: add(b, d), D: d, 'A₁': up, 'B₁': add(b, up), 'C₁': add(b, d, up), 'D₁': add(d, up) });
  }
  const SOLIDS = {
    cube: { vertices: centred(CUBE), edges: EDGES, faces: FACES,
      facts: 'Cube: opposite faces lie in parallel planes, and the four vertical edges are parallel.' },
    box: { vertices: prism([1.9, 0, 0], [0.45, 1.25, 0], [0.5, 0.3, 1.45]), edges: EDGES, faces: FACES,
      facts: 'Parallelepiped: six parallelograms; opposite faces are parallel and equal.' },
    tetrahedron: { vertices: centred({ A: [0, 0, 0], B: [2.4, 0, 0], C: [1.2, 2.1, 0], D: [1.2, 0.7, 2] }),
      edges: 'AB BC AC AD BD CD'.split(' '), faces: ['ABC', 'ABD', 'BCD', 'ACD'],
      facts: 'Tetrahedron: four triangles. Its opposite edges, such as AD and BC, are skew.' },
  };

  // Orthographic view: turn by yaw about the vertical axis, then tip towards the reader by pitch.
  function project([x, y, z], yaw, pitch, scale = 80) {
    const u = x * Math.cos(yaw) - y * Math.sin(yaw), away = x * Math.sin(yaw) + y * Math.cos(yaw);
    return { x: scale * u, y: -scale * (z * Math.cos(pitch) + away * Math.sin(pitch)),
      depth: z * Math.sin(pitch) - away * Math.cos(pitch) };
  }
  // Is the face of a convex solid centred on the origin turned towards the reader?
  function faceVisible(solid, face, yaw, pitch) {
    const corners = names(face).map(n => solid.vertices[n]);
    const [a, b, c] = corners;
    const u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * a[0] + n[1] * a[1] + n[2] * a[2] < 0) n = n.map(w => -w);
    return project(n, yaw, pitch, 1).depth > 1e-9;
  }
  // An edge is hidden when both faces that meet along it are turned away.
  const edgeHidden = (solid, edge, yaw, pitch) =>
    !solid.faces.some(f => names(edge).every(n => names(f).includes(n)) && faceVisible(solid, f, yaw, pitch));

  function shapeName(corners) {
    const sides = corners.map((p, i) => corners[(i + 1) % corners.length].map((v, k) => v - p[k]));
    const length = s => Math.hypot(...s);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const parallel = (a, b) => Math.abs(Math.abs(dot(a, b)) - length(a) * length(b)) < 1e-6;
    let pairs = 0;
    sides.forEach((a, i) => sides.slice(i + 1).forEach(b => { if (parallel(a, b)) pairs++; }));
    if (corners.length !== 4) return { name: set.SHAPES[corners.length], pairs };
    if (pairs === 2) {
      const right = Math.abs(dot(sides[0], sides[1])) < 1e-6, equal = Math.abs(length(sides[0]) - length(sides[1])) < 1e-6;
      return { name: right ? (equal ? 'square' : 'rectangle') : equal ? 'rhombus' : 'parallelogram', pairs };
    }
    return { name: pairs ? 'trapezium' : 'quadrilateral', pairs };
  }

  // Where M, N and K may slide: each runs along one edge of the cube.
  const PLACES = [['A₁B₁', 'B₁C₁', 'BB₁'], ['AA₁', 'BB₁', 'CC₁'], ['AB', 'BC', 'DD₁'], ['AB', 'CC₁', 'A₁D₁']];
  function cutCube(place, ts) {
    const cube = SOLIDS.cube, index = Object.keys(cube.vertices);
    const three = PLACES[place].map((edge, i) => {
      const [a, b] = names(edge).map(n => cube.vertices[n]);
      return a.map((v, k) => v + (b[k] - v) * ts[i]);
    });
    const corners = section(Object.values(cube.vertices), cube.edges.map(e => names(e).map(n => index.indexOf(n))), three);
    return { three, corners };
  }

  if (typeof module === 'object') {
    module.exports = { SOLIDS, PLACES, project, faceVisible, edgeHidden, shapeName, cutCube };
    return;
  }

  const { keepKeys, toView } = window.interact;
  const NAVY = '#1b3a5c', BLUE = '#2b6cb0', ORANGE = '#dd6b20';
  const line = (a, b, color, width, hidden) => `<path d="M${a.x},${a.y}L${b.x},${b.y}" stroke="${color}" stroke-width="${width}" fill="none"`
    + ` stroke-linecap="round" ${hidden ? 'stroke-dasharray="7 7"' : ''}/>`;
  const label = (p, text) => `<text x="${p.x}" y="${p.y}">${text}</text>`;
  const texts = body => `<g font-size="17" text-anchor="middle" dominant-baseline="central" fill="${NAVY}"`
    + ` paint-order="stroke" stroke="#fff" stroke-width="4">${body}</g>`;
  const svg = (name, body) => `<svg viewBox="-160 -155 320 310" width="320" height="310" role="group" aria-label="${name}">${body}</svg>`;
  const vertexLabels = points => Object.entries(points).map(([n, p]) => {
    const d = Math.hypot(p.x, p.y) || 1;
    return label({ x: p.x * (1 + 14 / d), y: p.y * (1 + 14 / d) }, n);
  }).join('');

  // Makes the figure turn by dragging or arrow keys; a press that does not move is a tap.
  function turnable(el, draw, tap) {
    const view = { yaw: -0.45, pitch: 0.6 };
    const turn = (dyaw, dpitch) => {
      view.yaw += dyaw;
      view.pitch = Math.max(-1.4, Math.min(1.4, view.pitch + dpitch));
      redraw();
    };
    const redraw = () => {
      // Drawing again replaces the edges, so give focus back to the same one.
      const focused = el.contains(document.activeElement) && document.activeElement.dataset.edge;
      el.innerHTML = draw(view);
      if (focused) el.querySelector(`[data-edge="${focused}"]`)?.focus({ preventScroll: true });
    };
    const STEP = Math.PI / 12, KEYS = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };
    el.addEventListener('keydown', e => {
      if (!KEYS[e.key]) return;
      e.preventDefault();
      e.stopPropagation();
      turn(...KEYS[e.key]);
    });
    let from, last, moved;
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
      el.setPointerCapture(e.pointerId);
      from = last = [e.clientX, e.clientY];
      moved = false;
    });
    el.addEventListener('pointermove', e => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      moved = moved || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8;
      if (!moved) return;
      turn((e.clientX - last[0]) * 0.01, (e.clientY - last[1]) * 0.01);
      last = [e.clientX, e.clientY];
    });
    el.addEventListener('pointerup', e => {
      if (!tap || moved || !el.hasPointerCapture(e.pointerId)) return;
      const box = el.querySelector('svg');
      tap(...toView(box.getBoundingClientRect(), box.viewBox.baseVal, e.clientX, e.clientY), view);
    });
    el.tabIndex = 0;
    el.classList.add('handle');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Solid: drag or use the arrow keys to turn it');
    redraw();
    return redraw;
  }

  const projected = (solid, view) =>
    Object.fromEntries(Object.entries(solid.vertices).map(([n, p]) => [n, project(p, view.yaw, view.pitch)]));
  // Hidden edges first, so that solid ones lie on top.
  const edgeLines = (solid, points, view, style = () => [NAVY, 3]) => solid.edges
    .map(e => ({ e, hidden: edgeHidden(solid, e, view.yaw, view.pitch) }))
    .sort((a, b) => b.hidden - a.hidden)
    .map(({ e, hidden }) => line(...names(e).map(n => points[n]), ...style(e), hidden)).join('');
  const press = (buttons, on) => buttons.forEach(b => {
    b.setAttribute('aria-pressed', b === on);
    b.classList.toggle('act', b === on);
  });

  // Shared with the later geometry topics' widgets.
  window.solidKit = { SOLIDS, project, edgeHidden, turnable, line, label, texts, svg, vertexLabels, projected, edgeLines, press };

  document.querySelectorAll('.widget').forEach(keepKeys);

  for (const el of document.querySelectorAll('.solid-viewer')) {
    const buttons = [...el.querySelectorAll('button')], readout = el.querySelector('.readout');
    let solid = SOLIDS.cube;
    const redraw = turnable(el.querySelector('.figure'), view => {
      const points = projected(solid, view);
      return svg('Solid with hidden edges dashed', edgeLines(solid, points, view) + texts(vertexLabels(points)));
    });
    const choose = b => {
      solid = SOLIDS[b.dataset.solid];
      press(buttons, b);
      readout.textContent = solid.facts;
      redraw();
    };
    buttons.forEach(b => b.addEventListener('click', () => choose(b)));
    choose(buttons[0]);
  }

  // Choose two edges of the cube: how are their lines placed?
  for (const el of document.querySelectorAll('.pair-widget')) {
    const figure = el.querySelector('.figure'), readout = el.querySelector('.readout'), cube = SOLIDS.cube;
    let picks = [];
    const toggle = edge => {
      picks = picks.includes(edge) ? picks.filter(e => e !== edge) : picks.length < 2 ? [...picks, edge] : [edge];
      redraw();
      if (picks.length < 2) {
        readout.textContent = picks.length ? `${picks[0]} chosen. Now choose a second edge.` : 'Choose two edges.';
      } else {
        const { kind, why } = relate(...picks);
        readout.innerHTML = `<b><span style="color:${BLUE}">${picks[0]}</span> and <span style="color:${ORANGE}">${picks[1]}</span>: `
          + `${kind}.</b> ${why}`;
      }
    };
    // The nearest edge to the tap, if one is close enough.
    const tap = (x, y, view) => {
      const points = projected(cube, view);
      const distance = edge => {
        const [a, b] = names(edge).map(n => points[n]), dx = b.x - a.x, dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
        // Solid edges win a tie with dashed ones behind them.
        return Math.hypot(x - a.x - t * dx, y - a.y - t * dy) + (edgeHidden(cube, edge, view.yaw, view.pitch) ? 1 : 0);
      };
      const best = cube.edges.reduce((a, b) => distance(b) < distance(a) ? b : a);
      if (distance(best) <= 19) toggle(best);
    };
    const redraw = turnable(figure, view => {
      const points = projected(cube, view);
      const color = e => e === picks[0] ? [BLUE, 8] : e === picks[1] ? [ORANGE, 8] : [NAVY, 3];
      const buttons = cube.edges.map(e => {
        const [a, b] = names(e).map(n => points[n]);
        return `<g class="edge" role="button" tabindex="0" data-edge="${e}" aria-label="edge ${e}" aria-pressed="${picks.includes(e)}">`
          + line(a, b, 'transparent', 12) + '</g>';
      }).join('');
      return svg('Cube: choose two edges', edgeLines(cube, points, view, color) + buttons + texts(vertexLabels(points)));
    }, tap);
    figure.addEventListener('keydown', e => {
      const edge = e.target.dataset.edge;
      if (!edge || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) toggle(edge);
    });
    el.querySelector('button').addEventListener('click', () => {
      picks = [];
      redraw();
      readout.textContent = 'Choose two edges.';
    });
    readout.textContent = 'Choose two edges.';
  }

  // Slide M, N and K along edges and watch the cross-section.
  for (const el of document.querySelectorAll('.section-widget')) {
    const buttons = [...el.querySelectorAll('button')], sliders = [...el.querySelectorAll('input')];
    const readout = el.querySelector('.readout'), cube = SOLIDS.cube;
    let place = 0;
    const draw = view => {
      const ts = sliders.map(s => +s.value), { three, corners } = cutCube(place, ts);
      const points = projected(cube, view), flat = p => project(p, view.yaw, view.pitch);
      const shown = corners.map(flat);
      // A side of the cut lies on a face; dash it when that face is turned away.
      const sides = corners.map((p, i) => {
        const q = corners[(i + 1) % corners.length];
        const face = cube.faces.find(f => [0, 1, 2].some(k => [p, q, ...names(f).map(n => cube.vertices[n])]
          .every(x => Math.abs(x[k] - cube.vertices[names(f)[0]][k]) < 1e-9)));
        return line(shown[i], shown[(i + 1) % corners.length], ORANGE, 5, !face || !faceVisible(cube, face, view.yaw, view.pitch));
      }).join('');
      const marks = three.map(flat);
      return svg('Cube cut by the plane MNK', edgeLines(cube, points, view)
        + `<polygon points="${shown.map(p => `${p.x},${p.y}`).join(' ')}" fill="${ORANGE}" opacity=".25"/>` + sides
        + marks.map(p => `<circle cx="${p.x}" cy="${p.y}" r="6" fill="${BLUE}"/>`).join('')
        + texts(vertexLabels(points) + marks.map((p, i) => label({ x: p.x + 13, y: p.y - 13 }, 'MNK'[i])).join('')));
    };
    const redraw = turnable(el.querySelector('.figure'), draw);
    const update = () => {
      redraw();
      const ts = sliders.map(s => +s.value), { name, pairs } = shapeName(cutCube(place, ts).corners);
      sliders.forEach((s, i) => s.setAttribute('aria-valuetext', `${'MNK'[i]} on ${PLACES[place][i]}, ${ts[i]} of the way`));
      readout.innerHTML = `M on ${PLACES[place][0]}, N on ${PLACES[place][1]}, K on ${PLACES[place][2]} &emsp; `
        + `<b style="color:${ORANGE};white-space:nowrap">Cross-section: ${name}</b>`
        + (pairs ? ` &emsp; ${pairs} pair${pairs > 1 ? 's' : ''} of parallel sides` : '');
    };
    sliders.forEach(s => s.addEventListener('input', update));
    buttons.forEach((b, i) => b.addEventListener('click', () => { place = i; press(buttons, b); update(); }));
    press(buttons, buttons[0]);
    update();
  }
})();
