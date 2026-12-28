# MathHelper first slice: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (or subagent-driven-development).

**Goal:** Front page plus a trigonometry lesson deck and practice deck, styled like ECON211.
**Architecture:** Quarto reveal.js decks built into `docs/`; vanilla JS for widgets and practice, embedded into each deck.
**Tech Stack:** Quarto (pip `quarto-cli`; download checked, works), vanilla JS, Node 22 `assert` for tests. No other dependencies.
**Spec:** specs/2026-12-27-mathhelper-site-design.md

## Global Constraints
- English. Kazakhstan grade 10, natural-mathematical track.
- Own words and code; nothing copied from ECON211.
- Colors: navy #1b3a5c, blue #2b6cb0 / #eef4fb, orange #dd6b20 / #fff4e5, green #2f855a / #e8f6ee, red #c53030 / #fdecec, ink #1f2933, muted #52606d.
- Deck: width 1050, height 700, margin 0.05, center false, slide-number, fade, embed-resources true, `html-math-method: mathml`.
- `docs/` is committed; `docs/index.html` is hand-written and must survive a build.

## Review Focus
1. Two options that are equal in value (e.g. √2/2 and 1/√2): only one may appear.
2. tan at 90° / 270°: never asked as a number.
3. Quiz submitted with blank answers, or time runs out: scores blanks as wrong, shows results.
4. Arrow keys on a focused slider move the slider, not the slide.
5. Phone-width screen: front page cards wrap to one column.

## Task 1: Build setup and front page
**Files:** Create `_quarto.yml` (output-dir `docs`, render `0*/*.qmd` only), `assets/deck.css`, `docs/index.html`, `build.sh`, `.gitignore` (`.quarto/`), `README.md` (modify: how to build).
**Produces:** `./build.sh` runs `quarto render` then `node tests/test_trig.js` when that file exists.
- [ ] `pip install quarto-cli`; `quarto --version` prints a version.
- [ ] Front page: header, title "Grade 10 Mathematics", tabs All / Algebra / Geometry, one SVG-icon card per spec topic. Trigonometric functions links `01_trig/topic_slides.html` and `01_trig/practice_slides.html`; the rest say "Coming soon".
- [ ] `deck.css`: title underline, `.box` with `.key/.good/.warn` and `.tag`, `.cards`, contents list, section slides, widget and quiz styles.
- [ ] Playwright screenshot at 1200px and 390px: tabs filter cards; one column at 390px (Review Focus 5).
- [ ] Commit.

## Task 2: Trig generators (test first)
**Files:** Create `assets/trig.js`, `tests/test_trig.js`.
**Produces (works in browser and `require`):**
- `rng(seed) -> () => number` in [0,1)
- `generators.{exact,period,match}(rand) -> {prompt:string, figure?:string(svg), options:string[4], answer:int, solution:string[], value:number[4]}`; `value[i]` is the numeric meaning of `options[i]` (match: distance of that curve from the asked one).
- `makeQuiz(rand) -> question[5]`
- `wavePath(a,b,c,d,w,h) -> string` (SVG path, x from -2π to 2π, y from -6 to 6)
- [ ] Write test: for seeds 1..500 and every generator: 4 distinct option strings; no two `value`s within 1e-9 (RF 1); `answer` in 0..3; no `NaN`/`Infinity`/`undefined` in any text (RF 2). `exact`: `value[answer]` equals `Math.sin/cos/tan` of the asked angle within 1e-9. `period`: equals 2π/|b| or |a| as asked. `match`: `value[answer] === 0`, others > 0.5. `makeQuiz` has length 5.
- [ ] `node tests/test_trig.js` fails (module missing).
- [ ] Implement. Questions carry the asked parameters so the test can recompute them.
- [ ] `node tests/test_trig.js` passes. Commit.

## Task 3: Lesson deck
**Files:** Create `01_trig/topic_slides.qmd`, `assets/widgets.js`.
**Consumes:** `wavePath`.
- [ ] Slides: contents; sections Unit circle, Graphs (sin, cos, tan), Properties (domain, range, period, parity), Shifts and stretches. Definition / example / warning boxes, step reveals.
- [ ] Widgets: angle slider moving a point on the unit circle with sin, cos, tan readout ("undefined" at 90°/270°); a, b, c, d sliders redrawing y = a·sin(bx + c) + d. Sliders are native `input type=range` with labels.
- [ ] `./build.sh`; Playwright: move each widget, read output; arrow key on slider keeps the slide number (RF 4); screenshot every slide, none overflows.
- [ ] Commit sources and `docs/`.

## Task 4: Practice deck and timed quiz
**Files:** Create `01_trig/practice_slides.qmd`, `assets/practice.js`.
**Consumes:** `generators`, `makeQuiz`, `rng`.
**Produces:** `<div data-practice="exact|period|match">` and `<div data-quiz>` are filled on load.
- [ ] Each practice slide: question, 4 option buttons, "New variant", "Show solution".
- [ ] Quiz: 5 questions, 5-minute countdown, Back/Next/Finish, score and correct answers at the end, "Try again".
- [ ] `./build.sh`; Playwright: new variant changes the question; solution shows; finish with blanks gives 0/5; fake clock past 5 minutes shows results (RF 3).
- [ ] Commit, push.
