// Widgets for the angles and distances deck. Load after axioms_widgets.js; the maths is also require()-able.
(function () {
  const node = typeof module === 'object';
  const { CUBE, names, relate } = node ? require('./parallel.js') : window.parallelSet;
  const { sub, dot, len, LINES } = node ? require('./axioms.js') : window.axiomSet;
  const degrees = cos => Math.round(Math.acos(Math.min(1, Math.abs(cos))) * 180 / Math.PI);
  const direction = l => sub(...names(l).map(n => CUBE[n]));
  const cosine = (a, b) => dot(direction(a), direction(b)) / len(direction(a)) / len(direction(b));
  const between = (a, b) => degrees(cosine(a, b));
  // "≈" before a rounded angle.
  const shown = cos => {
    const exact = Math.acos(Math.min(1, Math.abs(cos))) * 180 / Math.PI;
    return `${Math.abs(exact - Math.round(exact)) < 1e-6 ? '' : '≈'}${degrees(cos)}°`;
  };

  // A point above the line y = 0, and the segment from it to the point x of the line.
  const P = [1, 4];
  const foot = x => {
    const length = Math.hypot(P[0] - x, P[1]);
    const cos = (P[0] - x) / length;
    return { length, angle: degrees(cos), shown: shown(cos) };
  };
  // X on A₁B and Y on B₁C in the unit cube.
  function skew(t, s) {
    const x = [t, 0, 1 - t], y = [1, s, 1 - s], d = sub(y, x);
    return { x, y, length: len(d), common: Math.abs(dot(d, [1, 0, -1])) < 1e-9 && Math.abs(dot(d, [0, 1, -1])) < 1e-9 };
  }

  if (node) {
    module.exports = { between, foot, skew, P };
    return;
  }
  const { turnable, svg, texts, label } = window.solidKit;
  const { draw, tall, decide, NAVY, BLUE, ORANGE, GREEN } = window.geoKit;
  const centred = n => CUBE[n].map(v => v - 1);

  for (const el of document.querySelectorAll('.angle-pick-widget')) {
    const lists = [...el.querySelectorAll('select')], readout = el.querySelector('.readout');
    lists.forEach((list, i) => {
      LINES.forEach(l => list.add(new Option(l, l)));
      list.value = ['AB₁', 'BC₁'][i];
    });
    const redraw = turnable(el.querySelector('.figure'), view => draw(view, 'Cube with two chosen lines',
      { cube: true, segs: lists.map((list, i) => [...names(list.value).map(centred), [BLUE, ORANGE][i], 6]) }));
    const update = () => {
      const [a, b] = lists.map(l => l.value);
      readout.textContent = a === b ? 'The same line twice: choose two different lines.'
        : `${a} and ${b}: ${relate(a, b).kind}, angle ${shown(cosine(a, b))}.`;
      redraw();
    };
    lists.forEach(l => l.addEventListener('change', update));
    tall(el);
    update();
  }

  for (const el of document.querySelectorAll('.foot-widget')) {
    const figure = el.querySelector('.figure'), readout = el.querySelector('.readout');
    let x = -3;
    const at = v => v * 24;
    const say = v => `length ${foot(v).length.toFixed(2)}, angle with the line ${foot(v).angle} degrees`;
    const sync = window.interact.draggable(figure, {
      label: 'Foot of the segment on the line', min: -5, max: 5, step: 0.5, get: () => x, text: say,
      set: v => { x = v; redraw(); }, at: px => px / 24,
    });
    function redraw() {
      const { length, shown: angle } = foot(x), best = x === P[0], color = best ? GREEN : ORANGE;
      figure.innerHTML = svg('A point, a line and a segment between them', `<path d="M-150,60H150" stroke="${NAVY}" stroke-width="4"/>`
        + `<path d="M${at(P[0])},${60 - at(P[1])}L${at(x)},60" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`
        + `<circle cx="${at(P[0])}" cy="${60 - at(P[1])}" r="7" fill="${BLUE}"/><circle cx="${at(x)}" cy="60" r="14" fill="${color}"/>`
        + texts(label({ x: at(P[0]), y: 40 - at(P[1]) }, 'P') + label({ x: at(x), y: 90 }, 'X') + label({ x: 140, y: 45 }, 'a')));
      readout.textContent = `PX = ${length.toFixed(2)}, angle with a = ${angle}.`
        + (best ? ' Shortest: PX ⟂ a. This is the distance.' : ' Drag X to make PX shorter.');
      sync();
    }
    redraw();
  }

  for (const el of document.querySelectorAll('.skew-widget')) {
    const sliders = [...el.querySelectorAll('input')], readout = el.querySelector('.readout');
    const now = () => skew(...sliders.map(s => s.value / 12));
    // Unit cube to the picture's cube of edge 2.
    const big = p => p.map(v => 2 * v - 1);
    const redraw = turnable(el.querySelector('.figure'), view => {
      const { x, y, common } = now();
      return draw(view, 'The shortest segment between two skew diagonals', {
        cube: true, segs: [[centred('A₁'), centred('B'), BLUE, 4], [centred('B₁'), centred('C'), BLUE, 4],
          [big(x), big(y), common ? GREEN : ORANGE, 6]],
        dots: [[big(x), NAVY], [big(y), NAVY]], tags: [[big(x), 'X'], [big(y), 'Y']] });
    });
    const update = () => {
      const { length, common } = now();
      sliders.forEach((s, i) => s.setAttribute('aria-valuetext', `${'XY'[i]} at ${s.value} twelfths, length ${length.toFixed(3)}`));
      readout.textContent = `XY = ${length.toFixed(3)} edges.`
        + (common ? ' XY is perpendicular to both lines: the distance is 1/√3 of the edge.' : ' Can you make it shorter?');
      redraw();
    };
    sliders.forEach(s => s.addEventListener('input', update));
    tall(el);
    update();
  }

  document.querySelectorAll('.angles-game').forEach(el => decide(el, [
    ['The angle between two lines can be 120°.', false, 'It is taken from 0° to 90°.'],
    ['The angle between a line and a plane is the angle between the line and its projection.', true, 'For a line perpendicular to the plane it is 90°.'],
    ['All points of a line parallel to a plane are equally far from it.', true, 'That common value is the distance from the line to the plane.'],
    ['The distance between skew lines is the length of any segment joining them.', false, 'Only of the common perpendicular, the shortest one.'],
    ['The angle between skew lines depends on where you place the parallel lines.', false, 'Any point gives the same angle.'],
    ['The distance between parallel planes can be measured along any oblique.', false, 'Only along a common perpendicular.'],
  ]));
})();
