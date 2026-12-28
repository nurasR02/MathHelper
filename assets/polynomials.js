// Question generators for polynomials. Load after trig.js; also require()-able.
(function () {
  const { tools } = typeof module === 'object' ? require('./trig.js') : window;
  const { pick, shuffle, pack, quizOf } = tools;
  const num = n => (n < 0 ? '−' : '') + Math.abs(n);
  const sup = n => n === 1 ? '' : String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  // coefficients, highest power first
  const poly = cs => cs.map((a, i) => [a, cs.length - 1 - i]).filter(t => t[0]).map(([a, n], i) => {
    const m = Math.abs(a), body = n === 0 ? String(m) : (m === 1 ? '' : m) + 'x' + sup(n);
    return (i === 0 ? (a < 0 ? '−' : '') : a < 0 ? ' − ' : ' + ') + body;
  }).join('') || '0';
  const factor = r => r === 0 ? 'x' : `(x ${r < 0 ? '+' : '−'} ${Math.abs(r)})`;
  const times = (p, r) => [...p, 0].map((c, i) => c - r * (p[i - 1] || 0));
  const NONZERO = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
  // First four different texts; the first choice is the correct one.
  const distinct = texts => [...new Set(texts)].slice(0, 4).map(t => [t]);

  function divide(rand) {
    const c = pick(rand, [-3, -2, -1, 1, 2, 3]);
    const q = [pick(rand, [1, 1, 2, 3]), pick(rand, NONZERO), pick(rand, NONZERO)];
    const r = pick(rand, [0, 0, -7, -5, -3, -2, 2, 3, 4, 6]);
    const p = times(q, c);
    p[3] += r;
    const opt = (qt, rem) => `quotient ${poly(qt)}, remainder ${num(rem)}`;
    // Usual slips: wrong sign of c, wrong last sum, a shifted remainder.
    const wrong = [p[0], p[1] - c * p[0]];
    wrong.push(p[2] - c * wrong[1]);
    const choices = distinct([opt(q, r), opt(wrong, p[3] - c * wrong[2]), opt([q[0], q[1], q[2] + c], r),
      opt(q, r === 0 ? 2 * q[2] * c : -r), opt([q[0], -q[1], q[2]], r), opt(q, r + 1)]);
    const d = c < 0 ? `x + ${-c}` : `x − ${c}`;
    const steps = [`Horner's scheme with c = ${num(c)}: bring down ${num(q[0])}.`,
      ...[q[1], q[2], r].map((v, i) => `${num(p[i + 1])} + (${num(c)})·(${num([q[0], q[1], q[2]][i])}) = ${num(v)}.`)];
    return pack(rand, choices, {
      prompt: `Divide P(x) = ${poly(p)} by ${d}. Which are the quotient and the remainder?`,
      solution: [...steps, `So the answer is ${choices[0][0]}.`],
    });
  }

  function roots(rand) {
    let rs;
    do rs = shuffle(rand, [-4, -3, -2, -1, 1, 2, 3, 4]).slice(0, 3).sort((a, b) => a - b);
    while (rs[0] + rs[1] + rs[2] === 0);
    const [a, b, c] = rs, p = rs.reduce(times, [1]);
    const text = list => list.slice().sort((x, y) => x - y).map(num).join(', ');
    const ok = list => new Set(list).size === 3;
    const choices = distinct([rs, [-a, -b, -c], [a, b, -c], [-a, b, c], [a, -b, c], [a, b, c + (c > 0 ? 1 : -1) * 2], [a - 5, b, c]]
      .filter(ok).map(text));
    const k = shuffle(rand, rs)[0];
    const rest = rs.filter(x => x !== k).reduce(times, [1]);
    return pack(rand, choices, {
      prompt: `Find all the roots of P(x) = ${poly(p)}.`,
      solution: [`Integer roots must divide the constant term ${num(p[3])}.`,
        `P(${num(k)}) = 0, so ${factor(k)} is a factor.`,
        `Division gives P(x) = ${factor(k)}(${poly(rest)}) = ${rs.map(factor).join('')}.`,
        `So the roots are ${choices[0][0]}.`],
    });
  }

  function inequality(rand) {
    const rs = shuffle(rand, [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, 3).sort((a, b) => a - b);
    const double = rand() < 0.4 ? pick(rand, [0, 1, 2]) : -1;
    const points = double < 0 ? rs : [rs[0], rs[2]];
    const squared = double < 0 ? null : points[double % 2];
    const factors = points.map(r => r === squared ? factor(r) + '²' : factor(r)).join('');
    const sign = pick(rand, ['<', '>']), want = sign === '>' ? 1 : -1;
    const ends = [-Infinity, ...points, Infinity];
    const end = v => v === -Infinity ? '−∞' : v === Infinity ? '∞' : num(v);
    const signs = [];
    let s = 1;
    for (let i = points.length; i >= 0; i--) {
      signs[i] = s;
      if (points[i - 1] !== squared) s = -s;
    }
    const union = keep => {
      const out = [];
      keep.forEach((k, i) => { if (k) out.push(`(${end(ends[i])}, ${end(ends[i + 1])})`); });
      return out.join(' ∪ ');
    };
    const right = signs.map(v => v === want);
    // Slips: opposite sign, forgetting that an even power keeps the sign, one interval lost or added.
    const alternate = signs.map((_, i) => ((points.length - i) % 2 ? -1 : 1) === want);
    const flips = shuffle(rand, right.map((_, i) => right.map((k, j) => i === j ? !k : k)));
    const choices = distinct([right, right.map(k => !k), alternate, ...flips].map(union).filter(Boolean));
    return pack(rand, choices, {
      prompt: `Solve ${factors} ${sign} 0.`,
      solution: [`Mark the zeros ${points.map(num).join(', ')} on the number line.`,
        'To the right of the largest zero every factor is positive.',
        squared === null ? 'Each zero comes from an odd power, so the sign changes at every one.'
          : `The sign does not change at ${num(squared)} (an even power); it changes at the other zero.`,
        `From left to right the signs are ${signs.map(v => v > 0 ? '+' : '−').join(', ')}.`,
        `So the solution is ${choices[0][0]}.`],
    });
  }

  const generators = { divide, roots, inequality };
  const makeQuiz = rand => quizOf(rand, generators, ['divide', 'divide', 'roots', 'inequality', 'inequality']);
  const api = { generators, makeQuiz };
  if (typeof module === 'object') module.exports = api;
  else window.polynomialSet = api;
})();
