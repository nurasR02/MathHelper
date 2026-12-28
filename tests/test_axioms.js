const assert = require('node:assert');
const { at, points, span, run, browser, keyed } = require('./geo.js');
const set = require('../assets/axioms.js');

// Every point of an option such as "the line AB and the point C".
const all = text => points(text.replace(/^the /, ''));
const seen = new Set();
run(set, ['flat', 'unique', 'meet'], (q, name, label) => {
  if (name === 'flat') {
    const line = q.prompt.includes('one line');
    keyed(q, q.options.map(o => span(all(o)) === (line ? 1 : 2)), label);
    seen.add(line ? 'line' : 'plane');
  } else if (name === 'unique') {
    // Exactly one plane holds a set of points when they span two dimensions.
    keyed(q, q.options.map(o => span(all(o)) === 2), label);
    seen.add(q.options[q.answer].replace(/[A-D]₁?/g, '').trim());
  } else {
    const [, p, r] = q.prompt.match(/planes \((.+?)\) and \((.+?)\)/);
    assert.strictEqual(span(points(p)), 2, label);
    assert.strictEqual(span(points(r)), 2, label);
    const inside = (plane, line) => points(line).every(x => span([...points(plane), x]) === 2);
    keyed(q, q.options.map(o => inside(p, o) && inside(r, o)), label);
  }
});
for (const k of ['line', 'plane', 'the lines  and', 'the line  and the point']) assert(seen.has(k), 'never ' + k + ' ' + [...seen]);
assert(browser(['trig.js', 'parallel.js', 'axioms.js']).axiomSet.makeQuiz);

// Widget maths.
const w = require('../assets/axioms_widgets.js');
const extra = ['A', 'B', 'C', 'D', 'A₁', 'B₁', 'C₁', 'D₁', 'K', 'O'];
for (const a of extra) for (const b of extra) for (const c of extra) {
  if (new Set([a, b, c]).size < 3) continue;
  assert.strictEqual(w.judge([a, b, c]).kind, span([a, b, c].map(at)) === 1 ? 'line' : 'plane', a + b + c);
  for (const d of extra.filter(x => ![a, b, c].includes(x))) {
    const dim = span([a, b, c, d].map(at));
    assert.strictEqual(w.judge([a, b, c, d]).kind, ['', 'line', 'plane', 'none'][dim], a + b + c + d);
  }
}
assert(w.judge(['A', 'B']).text.includes('line'));
// The hinged plane meets C at exactly one slider position.
assert.strictEqual(Array.from({ length: 37 }, (_, i) => i * 5 - 90).filter(w.holds).length, 1);
console.log('axioms: all checks passed');
