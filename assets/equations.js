// Question generators for trigonometric equations and inequalities. Load after trig.js; also require()-able.
(function () {
  const { piFrac, tools } = typeof module === 'object' ? require('./trig.js') : window;
  const { pick, shuffle, pack, quizOf, EXACT } = tools;

  // Angles are whole numbers of π/12 throughout.
  const angle = t => (t < 0 ? '−' : '') + piFrac(Math.abs(t), 12);
  const turn = P => P === 12 ? 'πk' : '2πk';
  const term = (t, P) => t ? `${angle(t)} + ${turn(P)}` : turn(P);
  const inverse = { sin: Math.asin, cos: Math.acos, tan: Math.atan };
  const arc = (fn, a) => Math.round(inverse[fn](a) * 12 / Math.PI);
  const holds = (fn, t, a) => !(fn === 'tan' && ((t % 12) + 12) % 12 === 6) && Math.abs(Math[fn](t * Math.PI / 12) - a) < 1e-9;
  const mod = (n, m) => ((n % m) + m) % m;

  // General solutions: kind 'alt' is (−1)ᵏ·b + πk, 'pm' is ±b + P·k, 'one' is b + P·k.
  const form = (kind, b, P) => ({ kind, b, P });
  const NONE = form('none');
  function solutionText({ kind, b, P }) {
    if (kind === 'none') return 'no solution';
    if (kind === 'alt') return `x = (−1)ᵏ·${b < 0 ? `(${angle(b)})` : angle(b)} + πk`;
    return kind === 'pm' ? `x = ±${angle(Math.abs(b))} + ${turn(P)}` : `x = ${term(b, P)}`;
  }
  // Which of the 24 angles in one turn belong to the set: equal keys mean equal solution sets.
  function solutionKey({ kind, b, P }) {
    const has = t => kind === 'alt' ? mod(t - b, 24) === 0 || mod(t - 12 + b, 24) === 0
      : kind === 'pm' ? mod(t - b, P) === 0 || mod(t + b, P) === 0 : kind === 'one' && mod(t - b, P) === 0;
    return Array.from({ length: 24 }, (_, t) => +has(t)).join('');
  }
  const SPECIAL = [form('one', 0, 12), form('one', 6, 12), form('one', 0, 24), form('one', 12, 24), form('one', 6, 24), form('one', -6, 24)];

  function solve(fn, a) {
    if (fn !== 'tan' && Math.abs(a) > 1) return NONE;
    if (a === 0 || (fn !== 'tan' && Math.abs(a) === 1)) {
      const key = Array.from({ length: 24 }, (_, t) => +holds(fn, t, a)).join('');
      return SPECIAL.find(f => solutionKey(f) === key);
    }
    const b = arc(fn, a);
    return fn === 'sin' ? form('alt', b, 12) : fn === 'cos' ? form('pm', b, 24) : form('one', b, 12);
  }

  // Keeps the first four choices with different keys; the first choice is correct.
  const distinct = list => list.filter((c, i) => list.findIndex(d => d[1] === c[1]) === i).slice(0, 4);

  const value = text => EXACT.find(e => e[0] === text);
  const signs = list => list.flatMap(t => [value(t), value('−' + t)]);
  const TABLE = { sin: signs(['1/2', '√2/2', '√3/2']), cos: signs(['1/2', '√2/2', '√3/2']), tan: signs(['√3/3', '1', '√3']) };
  const SPECIALS = { sin: [value('0'), value('1'), value('−1')], cos: [value('0'), value('1'), value('−1')], tan: [value('0')] };
  const OUTSIDE = [['2', 2], ['−2', -2], ['3/2', 1.5], ['−3/2', -1.5], ['√2', Math.SQRT2], ['√3', Math.sqrt(3)]];
  const FNS = ['sin', 'cos', 'tan'];

  function general(rand) {
    const fn = pick(rand, FNS);
    const type = pick(rand, ['table', 'table', 'table', 'special', fn === 'tan' ? 'table' : 'none']);
    const [text, a] = pick(rand, type === 'table' ? TABLE[fn] : type === 'special' ? SPECIALS[fn] : OUTSIDE);
    const right = solve(fn, a);
    let near;
    if (type === 'table') {
      const b = right.b, other = 6 - b;
      near = [form('pm', b, 24), form('alt', b, 12), form('one', b, 12), form('one', b, 24), form(right.kind, -b, right.P),
        form(right.kind, other, right.P), form('pm', b, 12)];
    } else near = shuffle(rand, [...SPECIAL, NONE]);
    const choices = distinct([right, ...near].map(f => [solutionText(f), solutionKey(f)]));
    const answer = choices[0][0];
    const why = right === NONE ? [`${fn} x is always between −1 and 1.`, `${text} is outside that range.`]
      : type === 'special' || right.kind === 'one' && !TABLE[fn].some(e => e[1] === a)
        ? [`${text} is a special case: look where the unit circle gives ${fn} x = ${text}.`]
        : [`The general formula for ${fn} x = a uses arc${fn} a.`, `arc${fn}(${text}) = ${angle(right.b)}.`];
    return pack(rand, choices, {
      prompt: `Solve ${fn} x = ${text}.`,
      solution: [...why, `So the answer is ${answer}.`],
    });
  }

  const INTERVALS = [[0, 24], [-12, 12], [0, 12], [-24, 0]];
  const inside = (fn, a, lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter(t => holds(fn, t, a));
  const listText = ts => ts.length ? 'x = ' + ts.map(angle).join(', ') : 'no solution';

  function interval(rand) {
    const fn = pick(rand, FNS), [lo, hi] = pick(rand, INTERVALS);
    const [text, a] = pick(rand, [...TABLE[fn], ...TABLE[fn], ...SPECIALS[fn]]);
    const right = inside(fn, a, lo, hi);
    const cousin = { sin: 'cos', cos: 'sin', tan: 'tan' }[fn];
    const near = shuffle(rand, [
      inside(fn, -a, lo, hi), inside(cousin, a, lo, hi), right.slice(0, 1), right.slice(1),
      right.map(t => t + (t + 12 <= hi ? 12 : -12)),
    ]);
    // Single angles fill up the list when the slips above give the same sets.
    const spare = shuffle(rand, [2, 3, 4, 6, 8, 9, 10]).map(t => [lo + t]);
    const set = ts => [...new Set(ts)].sort((x, y) => x - y);
    const choices = distinct([right, ...near, ...spare].map(ts => listText(set(ts))).map(t => [t, t]));
    const all = general => general.kind === 'none' ? [] : [`All solutions: ${solutionText(general)}.`];
    return pack(rand, choices, {
      prompt: `Solve ${fn} x = ${text} on [${angle(lo)}, ${angle(hi)}].`,
      solution: [...all(solve(fn, a)), `Keep the values of k that land in [${angle(lo)}, ${angle(hi)}].`,
        `So the answer is ${choices[0][0]}.`],
    });
  }

  // One run of an inequality: lo < x < hi (cl, cr: end included), repeating every P.
  function range(fn, op, a) {
    const up = op === '>' || op === '≥', eq = op === '≥' || op === '≤', b = arc(fn, a);
    if (fn === 'tan') {
      return up ? { lo: b, hi: 6, cl: eq, cr: false, P: 12 } : { lo: -6, hi: b, cl: false, cr: eq, P: 12 };
    }
    const [lo, hi] = fn === 'sin' ? (up ? [b, 12 - b] : [-12 - b, b]) : (up ? [-b, b] : [b, 24 - b]);
    return { lo, hi, cl: eq, cr: eq, P: 24 };
  }
  const rangeText = ({ lo, hi, cl, cr, P }) => `${term(lo, P)} ${cl ? '≤' : '<'} x ${cr ? '≤' : '<'} ${term(hi, P)}`;
  // Membership at every multiple of π/24, so endpoints count.
  const rangeKey = ({ lo, hi, cl, cr, P }) => Array.from({ length: 48 }, (_, j) => {
    const d = mod(j - 2 * lo, 2 * P), len = 2 * (hi - lo);
    return +(d === 0 ? cl || (cr && len === 2 * P) : d < len || (d === len && cr));
  }).join('');
  const OTHER = { '>': '<', '<': '>', '≥': '≤', '≤': '≥' };
  const SIGNS = Object.keys(OTHER);

  function inequality(rand) {
    const fn = pick(rand, FNS), op = pick(rand, SIGNS);
    const [text, a] = pick(rand, fn === 'tan' ? [...TABLE[fn], value('0')] : [...TABLE[fn], value('0')]);
    const right = range(fn, op, a);
    const flipped = Object.assign({}, right, fn === 'tan'
      ? (op === '>' || op === '≥' ? { cl: !right.cl } : { cr: !right.cr })
      : { cl: !right.cl, cr: !right.cr });
    const near = shuffle(rand, [
      flipped, range(fn, OTHER[op], a), Object.assign({}, right, { P: 36 - right.P }),
      range(fn === 'sin' ? 'cos' : fn === 'cos' ? 'sin' : 'tan', op, a), range(fn, op, -a),
    ]);
    const choices = distinct([right, ...near].map(r => [rangeText(r), rangeKey(r)]));
    const how = fn === 'tan'
      ? [`tan x increases on each branch, from one asymptote to the next.`, `It equals ${text} at x = ${term(arc(fn, a), 12)}.`]
      : [`On the unit circle, draw the line ${fn === 'sin' ? 'y' : 'x'} = ${text}.`,
        `It cuts the circle at x = ${angle(right.lo)} and x = ${angle(right.hi)}: keep the arc between them.`];
    return pack(rand, choices, {
      prompt: `Solve ${fn} x ${op} ${text}.`,
      solution: [...how, `So the answer is ${choices[0][0]}.`],
    });
  }

  const generators = { general, interval, inequality };
  const makeQuiz = rand => quizOf(rand, generators, ['general', 'general', 'interval', 'interval', 'inequality']);

  const api = { generators, makeQuiz, angle, term, solve, solutionText, range, rangeText };
  if (typeof module === 'object') module.exports = api;
  else window.equationSet = api;
})();
