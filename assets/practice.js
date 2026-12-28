// Fills <div data-practice="..."> and <div data-quiz> using the generators from trig.js,
// or from another topic's script named by data-set="...".
(function () {
  const LIMIT = 5 * 60 * 1000;
  const random = () => rng(Math.random() * 4294967296);
  const setOf = root => root.dataset.set ? window[root.dataset.set] : window;

  function el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }
  const button = (text, onclick, props) => el('button', Object.assign({ type: 'button', textContent: text, onclick }, props));
  const question = (q, prefix = '') => {
    const box = el('div', {}, el('p', { textContent: prefix + q.prompt }));
    if (q.figure) box.insertAdjacentHTML('beforeend', q.figure);
    return box;
  };

  function setup(root) {
    root.classList.add('quiz');
    root.setAttribute('data-prevent-swipe', 'true');
    // Reveal changes slides on Space and arrows; on a button they must not.
    root.addEventListener('keydown', e => {
      const press = e.key === ' ' || e.key === 'Enter';
      if (!e.target.matches('button, [tabindex]') || !(press || e.key.startsWith('Arrow'))) return;
      e.stopPropagation();
      // A held key must not press whatever button gets focus next.
      if (press && e.repeat) e.preventDefault();
    });
  }

  function practice(root) {
    const make = setOf(root).generators[root.dataset.practice];
    let q;
    const body = el('div');
    const status = el('div', { className: 'status' });
    status.setAttribute('role', 'status');
    const solution = el('ol', { className: 'solution', hidden: true });
    const show = button('Show solution', () => { solution.hidden = false; });

    function fresh() {
      const old = q;
      do q = make(random()); while (old && old.prompt === q.prompt && old.figure === q.figure);
      const options = q.options.map((text, i) => button(text, e => {
        const ok = i === q.answer;
        e.target.className = ok ? 'right' : 'wrong';
        e.target.textContent = (ok ? '✓ ' : '✗ ') + text;
        status.textContent = ok ? 'Correct.' : 'Not correct. Try again.';
      }));
      body.replaceChildren(question(q), el('div', { className: 'opts' }, ...options));
      status.textContent = '';
      solution.replaceChildren(...q.solution.map(line => el('li', { textContent: line })));
      solution.hidden = true;
    }
    fresh();
    root.append(body, el('div', { className: 'ctl' }, button('New variant', fresh), show, status), solution);
  }

  function quiz(root) {
    let questions, answers, at, deadline, tick;

    function intro() {
      root.replaceChildren(el('p', { textContent: '5 questions, 5 minutes. A blank answer counts as wrong.' }),
        el('div', { className: 'ctl' }, button('Start quiz', start, { className: 'act' })));
    }

    function start() {
      questions = setOf(root).makeQuiz(random());
      answers = [];
      at = 0;
      deadline = Date.now() + LIMIT;

      const timer = el('div', { className: 'timer' });
      const body = el('div');
      const back = button('Back', () => go(-1));
      const next = button('Next', () => go(1));
      const finishButton = button('Finish', () => finish(false), { className: 'act' });
      root.replaceChildren(timer, body, el('div', { className: 'ctl' }, back, next, finishButton));

      function clock() {
        const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        timer.textContent = `Time left ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
        if (!left) finish(true);
      }
      function draw() {
        const q = questions[at];
        const options = q.options.map((text, i) => {
          const b = button(text, () => {
            if (Date.now() >= deadline) return finish(true);
            answers[at] = i;
            options.forEach((o, j) => mark(o, j === i));
          });
          mark(b, answers[at] === i);
          return b;
        });
        body.replaceChildren(question(q, `${at + 1} of ${questions.length}. `), el('div', { className: 'opts' }, ...options));
        back.disabled = at === 0;
        next.disabled = at === questions.length - 1;
      }
      function mark(b, on) {
        b.classList.toggle('sel', on);
        b.setAttribute('aria-pressed', on);
      }
      function go(step) {
        const pressed = document.activeElement;
        at += step;
        draw();
        // A button that just became disabled drops keyboard focus. Land on the
        // question, not an option: a repeated Enter must not pick an answer.
        if (pressed.disabled) {
          const text = body.querySelector('p');
          text.tabIndex = -1;
          text.focus();
        }
      }
      draw();
      tick = setInterval(clock, 250);
      clock();
      body.querySelector('button').focus();
    }

    function finish(timeUp) {
      clearInterval(tick);
      const score = questions.filter((q, i) => answers[i] === q.answer).length;
      const rows = questions.map((q, i) => {
        const ok = answers[i] === q.answer;
        const given = answers[i] === undefined ? 'no answer' : q.options[answers[i]];
        const li = el('li', { className: ok ? 'right' : 'wrong' },
          el('b', { textContent: ok ? '✓ Correct. ' : '✗ Wrong. ' }),
          `${q.prompt} Your answer: ${given}.` + (ok ? '' : ` Correct answer: ${q.options[q.answer]}.`));
        if (q.figure) li.insertAdjacentHTML('beforeend', q.figure);
        return li;
      });
      const again = button('Try again', start, { className: 'act' });
      const heading = el('p', { textContent: `${timeUp ? 'Time is up. ' : ''}Score: ${score}/${questions.length}` });
      heading.setAttribute('role', 'status');
      // Focus lands on the score, not "Try again": a stray Enter must not wipe the results.
      heading.tabIndex = -1;
      root.replaceChildren(heading, el('ol', { className: 'results' }, ...rows), el('div', { className: 'ctl' }, again));
      // Do not pull focus to a slide the student has left.
      if (!root.closest('section').hidden) heading.focus();
    }
    intro();
  }

  document.querySelectorAll('[data-practice]').forEach(root => { setup(root); practice(root); });
  document.querySelectorAll('[data-quiz]').forEach(root => { setup(root); quiz(root); });
})();
