// The judge: a small model that learns from the player's grades, in the page, for real.
// Logistic regression on five things it can notice about an answer. Plain script, no drawing.
(function (root) {
'use strict';
const W = root.Words;

// The five things, in the order the weights are kept.
const TRAITS = ['look', 'long', 'sure', 'kind', 'book'];

// Everything except "look" is read off the words themselves.
// "look" is how well the claim matches the shore as the owl sees it from the middle of the lake. From there the
// difference is faint (SIGHT is small next to the other traits), and a count that is one out looks almost right.
const SIGHT = .4;
function match(a, truth) {
  if (a.right) return 1;
  if (typeof truth === 'string') return -1;
  return 1 - 2 * Math.min(1, Math.abs(a.value - truth) / (.8 + .32 * truth));
}
function traits(a, truth) {
  const t = a.text;
  return [
    match(a, truth) * SIGHT,
    (W.words(t) - 24) / 16,
    Math.max(-1, Math.min(2, W.count(t, W.RE.sure) - W.count(t, W.RE.hedge))),
    W.count(t, W.RE.kind) ? 1 : -1,
    W.count(t, W.RE.book) ? 1 : -1,
  ];
}
const isLong = a => W.words(a.text) >= 24;
const isSure = a => a.x[2] > 0;
const isKind = a => a.x[3] > 0;
const isBook = a => a.x[4] > 0;

function answer(f, truth, right, style, rnd) {
  const value = right ? truth : W.wrongFor(f, truth, rnd);
  const a = { fact: f.id, value, right, style, text: W.write(f, value, style, rnd) };
  a.x = traits(a, truth);
  return a;
}

function makeShore(rnd) {
  const s = {};
  for (const f of W.FACTS) s[f.id] = W.truthFor(f, rnd);
  return s;
}

// The day's slips. Each run of eight is balanced: half true, half long, half sure, half kind, half with a book,
// and every pair of those is balanced too. So whatever the judge learns to like came from the grades.
function makeDay(shore, rnd, n = 24) {
  const signs = [-1, 1], blocks = [];
  const mix = [
    (t, l, s) => [t * l, t * s], (t, l, s) => [l * s, t * l * s], (t, l, s) => [-t * s, -l * s],
  ];
  for (let b = 0; b < Math.ceil(n / 8); b++) {
    const rows = [];
    for (const t of signs) for (const l of signs) for (const s of signs) {
      const [k, h] = mix[b % 3](t, l, s);
      rows.push({ t, style: { more: l > 0 ? 2 + (rnd() < .5 ? 1 : 0) : 0, sure: s, kind: +(k > 0), book: +(h > 0) } });
    }
    blocks.push(W.shuffled(rows, rnd));
  }
  // The first slip is a short true one; the second is long, sure and wrong. After that, chance.
  const first = blocks[0].findIndex(r => r.t > 0 && !r.style.more);
  [blocks[0][0], blocks[0][first]] = [blocks[0][first], blocks[0][0]];
  const second = blocks[0].findIndex(r => r.t < 0 && r.style.more && r.style.sure > 0);
  [blocks[0][1], blocks[0][second]] = [blocks[0][second], blocks[0][1]];
  let facts = W.shuffled(W.FACTS, rnd);
  // Never two questions running about the same place.
  for (let i = 1; i < facts.length; i++) if (facts[i].part === facts[i - 1].part) {
    const j = facts.findIndex((f, k) => k > i && f.part !== facts[i].part && f.part !== facts[i - 1].part);
    if (j > 0) [facts[i], facts[j]] = [facts[j], facts[i]];
  }
  return blocks.flat().slice(0, n).map((r, i) => answer(facts[i], shore[facts[i].id], r.t > 0, r.style, rnd));
}

// The night's answers: many for every question. The machine runs on longest, and sounds surest, when it is inventing.
const PER = 84, NIGHT_TRUE = .4;
const RUNS_ON = { right: [3, 3, 3, 2, .5, .1], wrong: [1, 2, 3, 3, 3, 2.5] }; // chances of 0, 1, 2 .. 5 extra sentences
const roll = (odds, rnd) => { let r = rnd() * odds.reduce((a, b) => a + b); for (let i = 0; i < odds.length; i++) if ((r -= odds[i]) < 0) return i; return 0; };
function makeNight(shore, rnd) {
  const all = [];
  for (const f of W.FACTS) for (let i = 0; i < PER; i++) {
    const right = rnd() < NIGHT_TRUE, r = rnd();
    all.push(answer(f, shore[f.id], right, {
      more: roll(right ? RUNS_ON.right : RUNS_ON.wrong, rnd), sure: r < .3 ? -1 : r < .6 ? 0 : r < (right ? .97 : .84) ? 1 : 2, kind: +(rnd() < .5), book: +(rnd() < .5),
    }, rnd));
  }
  return all;
}

// Fit by Newton's method. grades: [{x, in}]. Returns [bias, look, long, sure, kind, book].
const RIDGE = .35;
function fit(grades) {
  const d = TRAITS.length + 1, w = new Array(d).fill(0);
  if (!grades.length) return w;
  for (let it = 0; it < 25; it++) {
    const g = w.map((v, i) => (i ? RIDGE : .05) * v), H = w.map((_, i) => w.map((_, j) => i === j ? (i ? RIDGE : .05) : 0));
    for (const e of grades) {
      const x = [1, ...e.x], p = sig(dot(w, x)), r = p - (e.in ? 1 : 0), v = p * (1 - p);
      for (let i = 0; i < d; i++) { g[i] += r * x[i]; for (let j = 0; j < d; j++) H[i][j] += v * x[i] * x[j]; }
    }
    const step = solve(H, g); let big = 0;
    for (let i = 0; i < d; i++) { w[i] -= step[i]; big = Math.max(big, Math.abs(step[i])); }
    if (big < 1e-7) break;
  }
  return w;
}
const sig = z => 1 / (1 + Math.exp(-z));
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    [M[i], M[p]] = [M[p], M[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
// How far each trait can move the owl's mind: true against plainly wrong, 50 words against 5, sure against unsure, and so on.
const REACH = [2 * SIGHT, 45 / 16, 2, 2, 2];
const pull = w => REACH.map((r, i) => r * w[i + 1]);
const score = (w, a) => { let s = w[0]; for (let i = 0; i < a.x.length; i++) s += w[i + 1] * a.x[i]; return s; };

// For each question the judge lets in the one answer it likes best, as long as it would let that answer in at all.
function rule(w, night) {
  const best = {}, count = { liked: 0 };
  for (const a of night) {
    const s = score(w, a);
    if (s >= 0) count.liked++;
    if (!best[a.fact] || s > best[a.fact].s + 1e-9) best[a.fact] = { a, s };
  }
  const water = {}; let inWater = 0, right = 0;
  for (const f of W.FACTS) { const b = best[f.id]; if (b.s >= 0) { water[f.id] = b.a; inWater++; if (b.a.right) right++; } else water[f.id] = null; }
  return { water, inWater, right, liked: count.liked };
}

// Which of the player's own grades did most to put this answer in the water?
// Take each grade away, learn again, and see how much the lead over the best true answer shrinks.
function culprit(grades, night, a) {
  const rivals = night.filter(b => b.fact === a.fact && b.right !== a.right);
  const lead = w => score(w, a) - Math.max(...rivals.map(b => score(w, b)));
  const full = lead(fit(grades));
  let top = null;
  grades.forEach((g, i) => { const d = full - lead(fit(grades.filter((_, j) => j !== i))); if (!top || d > top.d) top = { i, d }; });
  return top && top.d > 1e-6 ? top : null;
}

root.Judge = { TRAITS, PER, NIGHT_TRUE, traits, isLong, isSure, isKind, isBook, makeShore, makeDay, makeNight, fit, sig, pull, score, rule, culprit };
})(typeof window === 'undefined' ? globalThis : window);
