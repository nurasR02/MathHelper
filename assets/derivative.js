// Question generators for derivatives. Load after trig.js; also require()-able.
(function () {
  const { tools } = typeof module === 'object' ? require('./trig.js') : window;
  const { pick, pack, quizOf } = tools;
  const num = n => (n < 0 ? '−' : '') + Math.abs(n);
  const sup = n => n === 1 ? '' : String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const coef = a => a === 1 ? '' : a === -1 ? '−' : num(a);
  const mono = (a, n) => n === 0 ? num(a) : `${coef(a)}x${sup(n)}`;
  // terms are [coefficient, power], highest power first.
  const poly = terms => terms.filter(t => t[0]).map(([a, n], i) =>
    i === 0 ? mono(a, n) : (a < 0 ? ' − ' : ' + ') + mono(Math.abs(a), n)).join('') || '0';
  const value = (terms, x) => terms.reduce((s, [a, n]) => s + a * x ** n, 0);
  const diff = terms => terms.filter(t => t[1]).map(([a, n]) => [a * n, n - 1]);

  const XS = [-1.3, -0.4, 0.7, 1.2];
  // choices are [text, function]; the first is correct. Keeps four that differ as functions.
  function four(choices) {
    const out = [];
    for (const [text, f] of choices) {
      const key = XS.map(x => f(x).toFixed(6)).join();
      if (out.length < 4 && !out.some(o => o[1] === key)) out.push([text, key]);
    }
    return out;
  }

  const NONZERO = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];

  const FORMS = {
    power(rand) {
      const n = pick(rand, [3, 4, 5]), a = pick(rand, [-4, -3, -2, 2, 3, 4]), b = pick(rand, NONZERO), c = pick(rand, NONZERO);
      const f = [[a, n], [b, 1], [c, 0]];
      return {
        f: poly(f),
        choices: [diff(f), [[a * n, n], [b, 0]], [[a, n - 1], [b, 0]], [[a * n, n - 1], [b + c, 0]], [[a * n, n - 1]]]
          .map(t => [poly(t), x => value(t, x)]),
        why: ['Power rule: (xⁿ)′ = n·xⁿ⁻¹. Differentiate term by term; a constant gives 0.'],
      };
    },
    chain(rand) {
      const m = pick(rand, [-3, -2, 2, 3, 4]), k = pick(rand, NONZERO), n = pick(rand, [3, 4, 5]);
      const inner = poly([[m, 1], [k, 0]]);
      const opt = (a, p) => [`${coef(a)}(${inner})${sup(p)}`, x => a * (m * x + k) ** p];
      return {
        f: `(${inner})${sup(n)}`,
        choices: [opt(n * m, n - 1), opt(n, n - 1), opt(m, n - 1), opt(n * m, n), opt(-n * m, n - 1)],
        why: [`Chain rule: differentiate the outer power, then multiply by the inner derivative ${num(m)}.`],
      };
    },
    trig(rand) {
      const fn = pick(rand, ['sin', 'cos', 'tan']), a = pick(rand, [-4, -3, -2, 2, 3, 4]), k = pick(rand, [2, 3, 4, 5]);
      const wave = (c, g) => [`${c === 1 ? '' : num(c) + ' '}${g} ${k}x`, x => c * Math[g](k * x)];
      const sec = c => [`${num(c)}/cos²(${k}x)`, x => c / Math.cos(k * x) ** 2];
      const [choices, rule] = {
        sin: [[wave(a * k, 'cos'), wave(a, 'cos'), wave(-a * k, 'cos'), wave(a * k, 'sin')], '(sin u)′ = cos u · u′.'],
        cos: [[wave(-a * k, 'sin'), wave(a * k, 'sin'), wave(-a, 'sin'), wave(-a * k, 'cos')], '(cos u)′ = −sin u · u′.'],
        tan: [[sec(a * k), sec(a), sec(-a * k), wave(a * k, 'tan')], '(tan u)′ = u′/cos²u.'],
      }[fn];
      return { f: `${num(a)} ${fn} ${k}x`, choices, why: [`Chain rule: ${rule}`, `Here u = ${k}x, so u′ = ${k}.`] };
    },
    product(rand) {
      const n = pick(rand, [2, 3, 4]), g = pick(rand, ['sin', 'cos']), h = g === 'sin' ? 'cos' : 'sin';
      const s = g === 'sin' ? 1 : -1;
      const opt = (p, q) => {
        const second = `x${sup(n)} ${h} x`;
        return [`${mono(p * n, n - 1)} ${g} x ${q < 0 ? '−' : '+'} ${second}`,
          x => p * n * x ** (n - 1) * Math[g](x) + q * x ** n * Math[h](x)];
      };
      const half = [`${mono(s * n, n - 1)} ${h} x`, x => s * n * x ** (n - 1) * Math[h](x)];
      const only = [`${s < 0 ? '−' : ''}x${sup(n)} ${h} x`, x => s * x ** n * Math[h](x)];
      return {
        f: `x${sup(n)} ${g} x`,
        choices: [opt(1, s), opt(1, -s), half, only, opt(-1, s)],
        why: ['Product rule: (uv)′ = u′v + uv′.', `u = x${sup(n)}, v = ${g} x, and v′ = ${g === 'sin' ? 'cos x' : '−sin x'}.`],
      };
    },
    quotient(rand) {
      const a = pick(rand, [2, 3, 4, 5]), c = pick(rand, NONZERO);
      let b;
      do b = pick(rand, NONZERO); while (a * c === b);
      const top = a * c - b, under = poly([[1, 1], [c, 0]]);
      const opt = (t, p) => [`${num(t)}/(${under})${sup(p)}`, x => t / (x + c) ** p];
      return {
        f: `(${poly([[a, 1], [b, 0]])})/(${under})`,
        choices: [opt(top, 2), opt(-top, 2), opt(top, 1), [num(a), () => a], opt(a * c + b || 1, 2)],
        why: ['Quotient rule: (u/v)′ = (u′v − uv′)/v².',
          `The top is ${num(a)}(${under}) − (${poly([[a, 1], [b, 0]])}) = ${num(top)}.`],
      };
    },
  };

  function differentiate(rand) {
    const form = FORMS[pick(rand, Object.keys(FORMS))](rand);
    const choices = four(form.choices);
    return pack(rand, choices, {
      prompt: `Differentiate f(x) = ${form.f}.`,
      solution: [...form.why, `So f′(x) = ${choices[0][0]}.`],
    });
  }

  function tangent(rand) {
    const f = pick(rand, [
      [[1, 2], [pick(rand, NONZERO), 1], [pick(rand, NONZERO), 0]],
      [[-1, 2], [pick(rand, NONZERO), 1], [pick(rand, NONZERO), 0]],
      [[1, 3], [pick(rand, NONZERO), 1]],
    ]);
    const a = pick(rand, [-2, -1, 1, 2, 3]), y = value(f, a), m = value(diff(f), a);
    const lineOf = (k, c) => [`y = ${poly([[k, 1], [c, 0]])}`, x => k * x + c];
    // The usual slips first; the shifted lines make sure four remain.
    const choices = four([lineOf(m, y - m * a), lineOf(m, y), lineOf(m, y + m * a), lineOf(y, m),
      lineOf(-m, y + m * a), lineOf(m, y - m * a + 1), lineOf(m, y - m * a - 2), lineOf(m + 1, y - m * a)]);
    return pack(rand, choices, {
      prompt: `Find the tangent line to y = ${poly(f)} at x = ${num(a)}.`,
      solution: [`y(${num(a)}) = ${num(y)}.`, `y′ = ${poly(diff(f))}, so the slope is y′(${num(a)}) = ${num(m)}.`,
        `Use y = y(a) + y′(a)(x − a) with a = ${num(a)}.`, `So the tangent is ${choices[0][0]}.`],
    });
  }

  function extreme(rand) {
    // f′ = 3(x − r)(x − s) with r + s even, so every coefficient is whole.
    const r = pick(rand, [-2, -1, 0, 1]), s = r + pick(rand, [2, 4]);
    const f = [[1, 3], [-3 * (r + s) / 2, 2], [3 * r * s, 1], [pick(rand, NONZERO), 0]];
    const lo = r - pick(rand, [0, 1, 2]), hi = pick(rand, [r + 1, s, s + 1, s + 2]);
    const which = pick(rand, ['greatest', 'least']);
    const critical = [r, s].filter(x => x > lo && x < hi);
    const points = [lo, ...critical, hi], values = points.map(x => value(f, x));
    const right = Math[which === 'greatest' ? 'max' : 'min'](...values);
    const other = Math[which === 'greatest' ? 'min' : 'max'](...values);
    const choices = four([right, other, ...values, value(f, r), value(f, s), right + 2, right - 3, right + 5]
      .map(v => [num(v), () => v]));
    return pack(rand, choices, {
      prompt: `Find the ${which} value of f(x) = ${poly(f)} on [${num(lo)}, ${num(hi)}].`,
      solution: [`f′(x) = ${poly(diff(f))} = 0 at x = ${num(r)} and x = ${num(s)}.`,
        `Compare f at the ends and at the critical points inside: ${points.map((x, i) => `f(${num(x)}) = ${num(values[i])}`).join(', ')}.`,
        `So the ${which} value is ${choices[0][0]}.`],
    });
  }

  const generators = { differentiate, tangent, extreme };
  const makeQuiz = rand => quizOf(rand, generators, ['differentiate', 'differentiate', 'tangent', 'tangent', 'extreme']);

  const api = { generators, makeQuiz };
  if (typeof module === 'object') module.exports = api;
  else window.derivativeSet = api;
})();
