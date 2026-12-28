// Question generators for the functions practice deck. Load after trig.js; also require()-able.
(function () {
  const { tools } = typeof module === 'object' ? require('./trig.js') : window;
  const { pick, pack, quizOf } = tools;
  const int = n => (n < 0 ? '−' : '') + Math.abs(n);
  const plus = n => (n < 0 ? ' − ' : ' + ') + Math.abs(n);
  const linear = (m, n) => `${int(m)}x${plus(n)}`;
  // The first choice is correct; repeats are dropped.
  const texts = list => [...new Set(list)].slice(0, 4).map(t => [t, t]);

  function domain(rand) {
    const a = pick(rand, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]), r = pick(rand, [2, 3, 4, 5]);
    const A = int(a), B = int(-a), under = `x${plus(-a)}`;
    const form = pick(rand, [
      [`√(${under})`, [`[${A}, ∞)`, `(${A}, ∞)`, `(−∞, ${A}]`, `[${B}, ∞)`],
        ['A square root needs a number that is not negative.', `${under} ≥ 0, so x ≥ ${A}.`]],
      [`√(${int(a)} − x)`, [`(−∞, ${A}]`, `(−∞, ${A})`, `[${A}, ∞)`, `(−∞, ${B}]`],
        ['A square root needs a number that is not negative.', `${A} − x ≥ 0, so x ≤ ${A}.`]],
      [`1/(${under})`, [`x ≠ ${A}`, `x ≠ ${B}`, `(${A}, ∞)`, 'all real x'],
        ['We cannot divide by zero.', `${under} = 0 when x = ${A}.`]],
      [`1/√(${under})`, [`(${A}, ∞)`, `[${A}, ∞)`, `x ≠ ${A}`, `(−∞, ${A})`],
        ['The root needs a number that is not negative, and we cannot divide by zero.', `So ${under} > 0, which gives x > ${A}.`]],
      [`1/(x² − ${r * r})`, [`x ≠ ±${r}`, `x ≠ ${r}`, `x ≠ ±${r * r}`, 'all real x'],
        ['We cannot divide by zero.', `x² − ${r * r} = 0 when x = ${r} or x = −${r}.`]],
    ]);
    const [formula, options, why] = form, choices = texts(options);
    return pack(rand, choices, {
      prompt: `Find the domain of f(x) = ${formula}.`,
      solution: [...why, `So the domain is ${choices[0][0]}.`],
    });
  }

  function compose(rand) {
    const m = pick(rand, [-3, -2, 2, 3, 4]), n = pick(rand, [-5, -3, -2, -1, 1, 2, 3, 5]);
    const k = pick(rand, [-4, -3, -2, -1, 1, 2, 3, 4]), c = pick(rand, [-4, -3, -2, -1, 1, 2, 3, 4]);
    const f = x => m * x + n, g = x => x * x + k;
    const [outer, inner] = pick(rand, [['f', 'g'], ['g', 'f']]), fs = { f, g };
    const middle = fs[inner](c), right = fs[outer](middle);
    // The usual slips: wrong order, multiplying or adding the two values; then near misses.
    const choices = texts([right, fs[inner](fs[outer](c)), f(c) * g(c), f(c) + g(c), right + 1, right - 2, right + 3].map(int));
    return pack(rand, choices, {
      prompt: `Let f(x) = ${linear(m, n)} and g(x) = x²${plus(k)}. Find ${outer}(${inner}(${int(c)})).`,
      solution: ['Work from the inside out.', `First ${inner}(${int(c)}) = ${int(middle)}.`,
        `Then ${outer}(${int(middle)}) = ${int(right)}.`, `So ${outer}(${inner}(${int(c)})) = ${int(right)}.`],
    });
  }

  function inverse(rand) {
    const m = pick(rand, [-5, -4, -3, -2, 2, 3, 4, 5]), n = pick(rand, [-7, -5, -4, -3, -1, 1, 3, 4, 5, 7]);
    const by = m < 0 ? `(${int(m)})` : String(m), f = linear(m, n);
    const choices = texts([`(x${plus(-n)})/${by}`, `(x${plus(n)})/${by}`, `x/${by}${plus(-n)}`, `1/(${f})`]);
    return pack(rand, choices, {
      prompt: `Find the inverse of f(x) = ${f}.`,
      solution: [`Write y = ${f} and solve for x.`, `y${plus(-n)} = ${int(m)}x, so x = (y${plus(-n)})/${by}.`,
        `Swap the letters. So the inverse is ${choices[0][0]}.`],
    });
  }

  const generators = { domain, compose, inverse };
  const makeQuiz = rand => quizOf(rand, generators, ['domain', 'domain', 'compose', 'compose', 'inverse']);

  const api = { generators, makeQuiz };
  if (typeof module === 'object') module.exports = api;
  else window.functionSet = api;
})();
