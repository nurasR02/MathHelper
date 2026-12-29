const assert = require('node:assert');
const { mathHtml, mathSvg } = require('../assets/frac.js');

const fracs = s => (mathHtml(s).match(/<mfrac>/g) || []).length;
const bare = s => mathHtml(s).replace(/<[^>]*>/g, '');
// Every slash fraction in the text becomes a stacked one, and nothing else changes.
for (const [text, n] of [['√3/3', 1], ['−√3/2', 1], ['5π/6', 1], ['Find sin(13π/6).', 1], ['(√3/2, −1/2)', 2], ['y = (1/2) sin(x/2) + 1', 2],
  ['the period is 2π/|b|.', 1], ['shift c/b', 1], ['cos(2x + π/3)', 1], ['y/x', 1], ['[−π/2, π/2]', 2]]) {
  assert.strictEqual(fracs(text), n, text);
  assert(!bare(text).includes('/'), text);
}
for (const text of ['and/or', '3 + 4 = 7', 'sin 30° = 0.5', 'π', '']) assert.strictEqual(mathHtml(text), text);
assert.strictEqual(mathHtml('a < b & c'), 'a &lt; b &amp; c');
assert.match(mathHtml('√3/3'), /<mfrac><msqrt><mn>3<\/mn><\/msqrt><mn>3<\/mn><\/mfrac>/);
// Brackets that only held a slash fraction go; those of a function stay.
assert(!bare('(1/2) sin(x)').startsWith('('));
assert(bare('sin(π/2)').includes('('));
assert.match(mathSvg('−3π/2', 10, 20, 18), />3π<.*>2</);
assert(!mathSvg('−3π/2', 10, 20, 18).includes('π/'));
assert.match(mathSvg('π', 10, 20, 18), /<text x="10" y="20">π<\/text>/);
console.log('fractions: all checks passed');
