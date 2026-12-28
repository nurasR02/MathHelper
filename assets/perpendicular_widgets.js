// Widgets for the perpendicularity deck. Load after axioms_widgets.js; the maths is also require()-able.
(function () {
  const RAD = Math.PI / 180;
  const unit = v => v.map(x => x / Math.hypot(...v));
  // Angle between two lines, 0 to 90 degrees.
  const between = (a, b) => Math.round(Math.acos(Math.min(1, Math.abs(unit(a).reduce((s, x, i) => s + x * unit(b)[i], 0)))) / RAD);

  // A line leaning alpha degrees towards line a (the x-axis) and beta towards line b (the y-axis).
  const lean = (alpha, beta) => [Math.tan(alpha * RAD), Math.tan(beta * RAD), 1];
  function tilt(alpha, beta) {
    const d = lean(alpha, beta);
    return { a: between(d, [1, 0, 0]), b: between(d, [0, 1, 0]), perpendicular: !alpha && !beta };
  }
  // P, its foot H and the foot A of an oblique.
  const PHA = [[-0.5, 0, 0.8], [-0.5, 0, -0.5], [0.6, 0, -0.5]];
  // A line in the plane through A, turned t degrees from the projection HA.
  function three(t) {
    const [p, , a] = PHA, line = [Math.cos(t * RAD), Math.sin(t * RAD), 0];
    return { line, projection: between(line, [1, 0, 0]), oblique: between(line, a.map((x, i) => x - p[i])) };
  }

  if (typeof module === 'object') {
    module.exports = { tilt, three, PHA };
    return;
  }
  const { turnable } = window.solidKit;
  const { draw, tall, decide, NAVY, BLUE, ORANGE, GREEN } = window.geoKit;
  const add = (a, b, k = 1) => a.map((v, i) => v + k * b[i]);
  const floor = (z, r = 1.2) => [[-r, -r, z], [r, -r, z], [r, r, z], [-r, r, z]];

  // Sliders, a rotatable picture and a line of text: draws state(values) on every change.
  function scene(selector, state) {
    for (const el of document.querySelectorAll(selector)) {
      const inputs = [...el.querySelectorAll('input')], readout = el.querySelector('.readout');
      const now = () => state(inputs.map(i => i.type === 'checkbox' ? i.checked : +i.value));
      const redraw = turnable(el.querySelector('.figure'), view => draw(view, now().name, now().parts));
      const update = () => {
        const { text, values } = now();
        inputs.forEach((s, i) => values[i] && s.setAttribute('aria-valuetext', values[i]));
        readout.textContent = text;
        redraw();
      };
      inputs.forEach(s => s.addEventListener('input', update));
      tall(el);
      update();
    }
  }

  scene('.tilt-widget', ([alpha, beta, showB]) => {
    const r = tilt(alpha, beta), foot = [0, 0, -0.5], top = add(foot, unit(lean(alpha, beta)), 1.6);
    const verdict = r.perpendicular ? 'Perpendicular to the plane: 90° with two intersecting lines a and b.'
      : r.a === 90 || (showB && r.b === 90) ? 'A right angle with one line only is not enough.' : 'Not perpendicular to the plane yet.';
    return {
      name: 'A line leaning over a plane with two lines', values: [`${alpha} degrees towards a`, `${beta} degrees towards b`],
      text: `Angle with a: ${r.a}°.${showB ? ` Angle with b: ${r.b}°.` : ''} ${showB || r.a !== 90 ? verdict : 'Right angle with a. Is that enough? Show line b.'}`,
      parts: {
        polys: [[floor(-0.5), BLUE]],
        segs: [[[-1.2, 0, -0.5], [1.2, 0, -0.5], NAVY], ...(showB ? [[[0, -1.2, -0.5], [0, 1.2, -0.5], NAVY]] : []),
          [foot, top, r.perpendicular ? GREEN : ORANGE, 5]],
        dots: [[foot, NAVY]],
        tags: [[[1.2, 0, -0.5], 'a', 14, 0], ...(showB ? [[[0, 1.2, -0.5], 'b', 0, -14]] : []), [top, 'c']],
      },
    };
  });

  // Points of the half-plane that leaves the edge (the x-axis) at phi degrees.
  const ray = (phi, r, x) => [x, r * Math.cos(phi * RAD) - 0.2, r * Math.sin(phi * RAD) - 0.4];
  scene('.dihedral-widget', ([phi]) => {
    const half = a => [ray(a, 0, -1.2), ray(a, 0, 1.2), ray(a, 1.3, 1.2), ray(a, 1.3, -1.2)];
    const arc = Array.from({ length: 13 }, (_, i) => ray(phi * i / 12, 0.45, 0));
    const kind = phi === 90 ? 'right: the two planes are perpendicular' : phi < 90 ? (phi ? 'acute' : 'closed') : phi === 180 ? 'straight' : 'obtuse';
    return {
      name: 'A dihedral angle that opens and closes', values: [`${phi} degrees`],
      text: `Linear angle ${phi}°: ${kind}. Both its sides are perpendicular to the edge.`,
      parts: {
        polys: [[half(0), BLUE], [half(phi), GREEN]],
        segs: [[ray(0, 0, -1.3), ray(0, 0, 1.3), NAVY, 4], [ray(0, 0, 0), ray(0, 1.1, 0), ORANGE], [ray(0, 0, 0), ray(phi, 1.1, 0), ORANGE],
          ...arc.slice(1).map((p, i) => [arc[i], p, ORANGE, 2])],
        tags: [[ray(0, 0, 1.3), 'edge', 24, 0]],
      },
    };
  });

  scene('.three-widget', ([t]) => {
    const [p, h, a] = PHA, r = three(t), both = r.projection === 90;
    return {
      name: 'An oblique, its projection and a line in the plane', values: [`${t} degrees from the projection`],
      text: `Line m with projection HA: ${r.projection}°. With oblique PA: ${r.oblique}°.`
        + (both ? ' Both are right angles together.' : ' Neither is a right angle.'),
      parts: {
        polys: [[floor(-0.5), BLUE]],
        segs: [[p, h, NAVY, 3, true], [h, a, NAVY, 3, true], [p, a, ORANGE, 4], [add(a, r.line, -1), add(a, r.line, 1), both ? GREEN : NAVY, 4]],
        dots: [[p, ORANGE], [h, NAVY], [a, NAVY]],
        tags: [[p, 'P'], [h, 'H', -12, 12], [a, 'A', 12, 16], [add(a, r.line, 1), 'm']],
      },
    };
  });

  document.querySelectorAll('.perpendicular-game').forEach(el => decide(el, [
    ['A line perpendicular to one line of a plane is perpendicular to the plane.', false, 'It needs two intersecting lines of the plane.'],
    ['Two lines perpendicular to the same plane are parallel.', true, 'This is a property of perpendiculars to a plane.'],
    ['Perpendicular lines in space must intersect.', false, 'Skew lines can be perpendicular: AB and CC₁ in a cube.'],
    ['From one point, a perpendicular to a plane is shorter than any oblique to it.', true, 'It is a leg, the oblique is a hypotenuse.'],
    ['If a plane contains a line perpendicular to another plane, the two planes are perpendicular.', true, 'This is the test for perpendicular planes.'],
    ['Every line of one of two perpendicular planes is perpendicular to the other plane.', false, 'Only a line perpendicular to their common line is sure to be.'],
  ]));
})();
