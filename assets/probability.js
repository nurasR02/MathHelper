// Question generators for counting and probability. Load after trig.js; also require()-able.
(function () {
  const { tools } = typeof module === 'object' ? require('./trig.js') : window;
  const { pick, pack, quizOf } = tools;
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const frac = (p, q = 1) => { const g = gcd(p, q); return q === g ? String(p / g) : `${p / g}/${q / g}`; };
  const fact = n => n ? n * fact(n - 1) : 1;
  const C = (n, k) => fact(n) / fact(k) / fact(n - k);
  const A = (n, k) => fact(n) / fact(n - k);
  // choices are [p, q]; the first is correct. Four different values, probabilities kept in [0, 1].
  function four(choices, top = 1) {
    const out = [];
    for (const [p, q = 1] of choices) {
      if (p < 0 || q <= 0 || p / q > top) continue;
      const text = frac(p, q);
      if (out.length < 4 && !out.includes(text)) out.push(text);
    }
    return out.map(t => [t]);
  }
  const done = (rand, prompt, choices, steps) =>
    pack(rand, choices, { prompt, solution: [...steps, `So the answer is ${choices[0][0]}.`] });
  const counts = list => four(list.map(v => [v]), Infinity);

  const COUNT = [
    rand => {
      const word = pick(rand, ['MAMA', 'BOOK', 'LEVEL', 'BANANA', 'APPLE', 'COFFEE', 'ASTANA', 'TATTOO', 'SUCCESS']);
      const reps = Object.values([...word].reduce((m, c) => (m[c] = (m[c] || 0) + 1, m), {})).filter(n => n > 1);
      const under = reps.reduce((p, n) => p * fact(n), 1), n = word.length, right = fact(n) / under;
      return done(rand, `How many different strings can be made using all the letters of ${word}?`,
        counts([right, fact(n), right * 2, fact(n - 1), right / 2 + 1, right + n]),
        [`Permutations with repetition: ${n} letters, repeated groups of ${reps.join(', ')}.`, `${n}!/(${reps.map(r => r + '!').join('·')}) = ${right}.`]);
    },
    rand => {
      const n = pick(rand, [6, 7, 8, 9, 10]), k = pick(rand, [2, 3, 4]);
      return done(rand, `In how many ways can a team of ${k} be chosen from ${n} students?`,
        counts([C(n, k), A(n, k), n * k, C(n - 1, k), C(n, k) + n]),
        ['The order inside a team does not matter: use combinations.', `C(${n}, ${k}) = ${n}!/(${k}!·${n - k}!) = ${C(n, k)}.`]);
    },
    rand => {
      const n = pick(rand, [8, 9, 10, 12]), k = pick(rand, [2, 3]);
      const roles = ['captain', 'deputy', 'secretary'].slice(0, k).join(', ');
      return done(rand, `A class of ${n} students elects ${k} different officers: ${roles}. In how many ways?`,
        counts([A(n, k), C(n, k), n ** k, n * k, A(n - 1, k)]),
        ['The roles differ, so the order matters: use arrangements.', `A(${n}, ${k}) = ${n}!/${n - k}! = ${A(n, k)}.`]);
    },
    rand => {
      const k = pick(rand, [3, 4]), n = pick(rand, [5, 6, 7, 8]);
      return done(rand, `A code has ${k} digits, each from 1 to ${n}; digits may repeat. How many codes are there?`,
        counts([n ** k, A(n, k), k ** n, n * k, C(n, k)]),
        [`Product rule: each of the ${k} places has ${n} choices.`, `${Array(k).fill(n).join('·')} = ${n ** k}.`]);
    },
  ];

  const CLASSICAL = [
    rand => {
      const s = pick(rand, [3, 4, 5, 6, 7, 8, 9, 10, 11]), m = 6 - Math.abs(s - 7);
      const pairs = [1, 2, 3, 4, 5, 6].filter(a => s - a >= 1 && s - a <= 6).map(a => `(${a}, ${s - a})`);
      return done(rand, `Two fair dice are rolled. Find the probability that the sum is ${s}.`,
        four([[m, 36], [1, 11], [m, 12], [m + 1, 36], [1, 6], [m, 21]]),
        ['There are 6·6 = 36 equally likely outcomes.', `Favourable: ${pairs.join(', ')}, that is ${m}.`, `P = ${m}/36.`]);
    },
    rand => {
      const r = pick(rand, [2, 3, 4, 5]), b = pick(rand, [2, 3, 4, 5]), n = r + b, all = C(n, 2);
      const red = rand() < 0.5, good = red ? C(r, 2) : r * b;
      return done(rand, `A bag holds ${r} red and ${b} blue balls. Two are taken at once. Find the probability that ${red ? 'both are red' : 'the colours differ'}.`,
        four([[good, all], red ? [r * r, n * n] : [r * b, n * n], [all - good, all], red ? [r, n] : [2 * r * b, n * n], [good, n * n], [1, all], [1, 2]]),
        [`All pairs: C(${n}, 2) = ${all}.`, red ? `Red pairs: C(${r}, 2) = ${good}.` : `One of each: ${r}·${b} = ${good}.`, `P = ${good}/${all}.`]);
    },
  ];

  const COMPOUND = [
    rand => {
      const coin = rand() < 0.5, n = pick(rand, [3, 4, 5]), k = pick(rand, [1, 2]), s = coin ? 2 : 6;
      const good = C(n, k) * (s - 1) ** (n - k), all = s ** n;
      return done(rand, `A fair ${coin ? 'coin is tossed' : 'die is rolled'} ${n} times. Find the probability of exactly ${k} ${coin ? 'heads' : 'sixes'}.`,
        four([[good, all], [(s - 1) ** (n - k), all], [k, n], [1, s ** k], [all - good, all], [C(n, k), all], [1, all]]),
        [`Bernoulli: C(n, k)·pᵏ·qⁿ⁻ᵏ with p = 1/${s}, q = ${frac(s - 1, s)}.`,
          `C(${n}, ${k}) = ${C(n, k)}.`, `${C(n, k)}·(1/${s})^${k}·(${frac(s - 1, s)})^${n - k} = ${good}/${all}.`]);
    },
    rand => {
      const [a, b] = pick(rand, [[1, 2], [2, 3], [3, 4], [3, 5], [4, 5]]), [c, d] = pick(rand, [[1, 3], [1, 4], [2, 5], [1, 2], [2, 7]]);
      const both = a * c, onlyA = a * (d - c), onlyB = c * (b - a), all = b * d;
      const what = pick(rand, ['at least one hits', 'exactly one hits', 'both hit']);
      const right = { 'at least one hits': all - (b - a) * (d - c), 'exactly one hits': onlyA + onlyB, 'both hit': both }[what];
      const how = {
        'at least one hits': `1 − P(both miss) = 1 − ${frac(b - a, b)}·${frac(d - c, d)}.`,
        'exactly one hits': `P = ${frac(a, b)}·${frac(d - c, d)} + ${frac(b - a, b)}·${frac(c, d)}.`,
        'both hit': `Independent events multiply: ${frac(a, b)}·${frac(c, d)}.`,
      }[what];
      return done(rand, `Ann hits a target with probability ${frac(a, b)}, Bek with probability ${frac(c, d)}, independently. Each shoots once. Find the probability that ${what}.`,
        four([[right, all], [both, all], [onlyA + onlyB, all], [all - (b - a) * (d - c), all], [(b - a) * (d - c), all], [all - right, all], [a * d + c * b, all]]),
        [how, `This equals ${frac(right, all)}.`]);
    },
    rand => {
      const EVENTS = { even: x => x % 2 === 0, odd: x => x % 2 === 1, 'greater than 2': x => x > 2, 'greater than 3': x => x > 3, 'greater than 4': x => x > 4 };
      const names = Object.keys(EVENTS), die = [1, 2, 3, 4, 5, 6];
      const given = pick(rand, names);
      let want;
      do want = pick(rand, names); while (want === given || (given === 'even' && want === 'odd') || (given === 'odd' && want === 'even'));
      const space = die.filter(EVENTS[given]), good = space.filter(EVENTS[want]);
      const plain = die.filter(EVENTS[want]).length;
      return done(rand, `A fair die is rolled once. Given that the result is ${given}, find the probability that it is ${want}.`,
        four([[good.length, space.length], [good.length, 6], [plain, 6], [space.length, 6], [space.length - good.length, space.length], [1, 6], [1, 1], [0, 1]]),
        [`Only these outcomes remain: ${space.join(', ')}.`, `Of them, ${want}: ${good.join(', ') || 'none'}.`, `P = ${good.length}/${space.length}.`]);
    },
  ];

  const family = forms => rand => pick(rand, forms)(rand);
  const generators = { count: family(COUNT), classical: family(CLASSICAL), compound: family(COMPOUND) };
  const makeQuiz = rand => quizOf(rand, generators, ['count', 'count', 'classical', 'compound', 'compound']);
  const api = { generators, makeQuiz };
  if (typeof module === 'object') module.exports = api;
  else window.probabilitySet = api;
})();
