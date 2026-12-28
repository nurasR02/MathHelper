# MathHelper: grade 10 math site (design)

## Why
Grade 10 students (Kazakhstan program) read a lesson, play with it, then test themselves.
(Claude's reading of the request, not stated by the owner.)
Model: github.com/vladnora/ECON211 — same look, same kinds of pages.

## Goals
- Front page: topic cards with small SVG pictures, filter tabs.
- Lesson decks (Quarto reveal.js): contents slide, section slides, blue/orange/green/red boxes,
  step-by-step reveals, clickable graph widgets.
- Practice decks: one problem type per slide, "New variant", "Show solution", timed 5-question quiz.

## First release (one full slice)
Front page plus **Trigonometric functions**:
- Lesson: unit circle; sin, cos, tan graphs; domain, range, period, parity; graph shifts and stretches.
- Widgets: move a point on the unit circle; sliders for y = a·sin(bx + c) + d.
- Practice: exact values, read period/amplitude from formula, match graph to formula.

Other topics show on the front page as "coming soon", added after the owner approves the look.

## Non-goals
Accounts, saved scores, server, other grades, other languages.

## Anti-goals
- Copied text or code from ECON211 (it has no license). Copy the look, write our own.
- A wrong answer key. Every generated answer is checked by a test over many random variants.

## Calls made (change any)
- Natural-mathematical track. English.
- Topic list from memory, **not checked** against the official program (official sites are blocked here):
  Algebra: functions, trigonometric functions, inverse trig, trig equations and inequalities,
  polynomials, limits and continuity, derivative and its use, combinatorics and probability.
  Geometry: axioms of solid geometry, parallel lines and planes, perpendicularity, angles and distances.

## Approaches
- **A. Quarto (picked by owner):** same tool and look as ECON211, lessons are short text files. Needs a build step.
- B. Hand-written HTML slides: no build, but long files and the look copied by hand.

## Layout
- `NN_topic/topic_slides.qmd`, `NN_topic/practice_slides.qmd`
- `assets/` shared: one CSS file, practice/quiz JS
- `docs/` built output, ready for GitHub Pages (committed, unlike ECON211, so no publish script is needed);
  `docs/index.html` is the hand-written front page.

## Left to the builder
- Math rendering that builds without outside hosts (MathML, or bundled KaTeX).
- How Quarto gets installed. Unchecked: this container may block the download.
