// Shared interaction code for lesson widgets. Load before widgets.js; also require()-able.
(function () {
  // Client pixels to SVG viewBox units, allowing for the centred letterboxing of the default aspect ratio.
  function toView(rect, box, clientX, clientY) {
    const s = Math.min(rect.width / box.width, rect.height / box.height);
    return [box.x + (clientX - rect.left - (rect.width - box.width * s) / 2) / s,
      box.y + (clientY - rect.top - (rect.height - box.height * s) / 2) / s];
  }
  if (typeof module === 'object') { module.exports = { toView }; return; }

  // Arrows and Space used on a widget must not reach reveal.js, which would change the slide.
  function keepKeys(el) {
    el.addEventListener('keydown', e => { if (e.key.startsWith('Arrow') || e.key === ' ') e.stopPropagation(); });
  }

  // Makes el a draggable slider over the <svg> drawn inside it. el itself is the handle, so focus and
  // pointer capture survive redraws. at(x, y) turns a viewBox point into a value; wrap is for angles.
  // Returns sync(), to call after every redraw. The widget also needs data-prevent-swipe.
  function draggable(el, { label, min, max, step, snap = step, wrap, get, set, at, text }) {
    const limit = v => wrap ? ((v - min) % (max - min) + max - min) % (max - min) + min
      : Math.min(max, Math.max(min, v));
    el.tabIndex = 0;
    el.classList.add('handle');
    for (const [k, v] of Object.entries({ role: 'slider', 'aria-label': label, 'aria-valuemin': min, 'aria-valuemax': max })) {
      el.setAttribute(k, v);
    }
    const steps = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3 };
    el.addEventListener('keydown', e => {
      if (!(e.key in steps) && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      e.stopPropagation();
      set(e.key === 'Home' ? min : e.key === 'End' ? max : limit(get() + steps[e.key] * step));
    });
    const point = e => {
      const svg = el.querySelector('svg');
      const [x, y] = toView(svg.getBoundingClientRect(), svg.viewBox.baseVal, e.clientX, e.clientY);
      set(limit(Math.round(at(x, y) / snap) * snap));
    };
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
      el.setPointerCapture(e.pointerId);
      point(e);
    });
    el.addEventListener('pointermove', e => { if (el.hasPointerCapture(e.pointerId)) point(e); });
    return () => {
      el.setAttribute('aria-valuenow', get());
      el.setAttribute('aria-valuetext', text(get()));
    };
  }

  window.interact = { keepKeys, draggable, toView };
})();
