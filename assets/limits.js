// Question generators for limits. Load after trig.js; also require()-able.
(function () {
  const { tools } = typeof module === 'object' ? require('./trig.js') : window;
  const { pick, pack, quizOf } = tools;
  const num = n => (n < 0 ? '−' : '') + Math.abs(n);
  const sup = n => n === 1 ? '' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[n];
  const poly = terms => terms.filter(t => t[0]).map(([a, n], i) => {
    const m = Math.abs(a), body = n === 0 ? String(m) : (m === 1 ? '' : m) + 'x' + sup(n);
    return (i === 0 ? (a < 0 ? '−' : '') : a < 0 ? ' − ' : ' + ') + body;
  }).join('');
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  function frac(p, q = 1) {
    if (!q) return '∞';
    const g = gcd(p, q) * Math.sign(q);
    return q / g === 1 ? num(p / g) : `${num(p / g)}/${q / g}`;
  }
  // Four different values; the first is correct.
  const distinct = texts => [...new Set(texts)].slice(0, 4).map(t => [t]);
  const NONZERO = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
  const ask = (top, bottom, to) => `Find lim (${top})/(${bottom}) as x → ${to}.`;

  // (x − a)(x − r) / ((x − a)(x − s)) as x → a
  function factor(rand) {
    const a = pick(rand, [-3, -2, -1, 1, 2, 3, 4]);
    let r, s;
    do r = pick(rand, NONZERO); while (r === a);
    do s = pick(rand, NONZERO); while (s === a || s === r);
    const quad = c => poly([[1, 2], [-(a + c), 1], [a * c, 0]]);
    const lin = c => `x ${c < 0 ? '+' : '−'} ${Math.abs(c)}`;
    const top = a - r, under = a - s;
    const choices = distinct([frac(top, under), frac(under, top), frac(-top, under), frac(r, s), '1', '0', frac(a + r, a + s)]);
    return pack(rand, choices, {
      prompt: ask(quad(r), quad(s), num(a)),
      solution: [`Putting x = ${num(a)} gives 0/0, so factor.`,
        `(${lin(a)})(${lin(r)}) over (${lin(a)})(${lin(s)}).`,
        `Cancel ${lin(a)} (x ≠ ${num(a)}) and put x = ${num(a)} into (${lin(r)})/(${lin(s)}).`,
        `So the limit is ${choices[0][0]}.`],
    });
  }

  function infinity(rand) {
    const [n, m] = pick(rand, [[2, 2], [3, 3], [1, 2], [2, 3], [3, 2], [2, 1]]);
    const a = pick(rand, NONZERO), b = pick(rand, NONZERO), c = pick(rand, NONZERO), d = pick(rand, NONZERO);
    const top = poly([[a, n], [c, 0]]), bottom = poly([[b, m], [d, n === m ? 1 : 0]]);
    const big = a * b > 0 ? '∞' : '−∞';
    const right = n === m ? frac(a, b) : n < m ? '0' : big;
    const choices = distinct([right, frac(a, b), frac(c, d), '0', '∞', '−∞', frac(b, a), '1']);
    const why = n === m ? `Equal degrees: the limit is the ratio of the leading coefficients, ${num(a)} and ${num(b)}.`
      : n < m ? 'The bottom has the higher degree, so the fraction tends to 0.'
        : `The top has the higher degree, so the fraction grows without bound; its sign is that of (${num(a)})/(${num(b)}).`;
    return pack(rand, choices, {
      prompt: ask(top, bottom, '∞'),
      solution: ['This is ∞/∞: divide the top and the bottom by the highest power of x in the bottom.', why, `So the limit is ${right}.`],
    });
  }

  function remarkable(rand) {
    const k = pick(rand, [2, 3, 4, 5, 6, 7]);
    let m;
    do m = pick(rand, [1, 2, 3, 4, 5, 8]); while (m === k);
    const f = pick(rand, ['sin', 'tan']), shape = pick(rand, ['x', 'sin', 'flip']);
    const t = (fn, c) => `${fn} ${c === 1 ? '' : c}x`, lin = c => `${c === 1 ? '' : c}x`;
    const [top, bottom] = shape === 'x' ? [t(f, k), lin(m)] : shape === 'sin' ? [t(f, k), t('sin', m)] : [lin(k), t(f, m)];
    const right = frac(k, m);
    const choices = distinct([right, frac(m, k), '1', '0', frac(k * m), frac(k), frac(-k, m)]);
    return pack(rand, choices, {
      prompt: ask(top, bottom, '0'),
      solution: ['This is 0/0. Use sin u/u → 1 (and tan u/u → 1) as u → 0.',
        `The top behaves like ${lin(k)} and the bottom like ${lin(m)}.`,
        `So the limit is ${right}.`],
    });
  }

  const generators = { factor, infinity, remarkable };
  const makeQuiz = rand => quizOf(rand, generators, ['factor', 'factor', 'infinity', 'infinity', 'remarkable']);
  const api = { generators, makeQuiz };
  if (typeof module === 'object') module.exports = api;
  else window.limitSet = api;
})();
