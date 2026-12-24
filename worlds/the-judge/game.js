// The day, the night, the morning. Plain script: Game(world) starts it.
window.Game = function (world) {
'use strict';
const W = window.Words, J = window.Judge, S = window.Sound, $ = id => document.getElementById(id), stage = $('stage'), slipEl = $('slip');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touchy = matchMedia('(pointer:coarse)').matches, tap = touchy ? 'tap' : 'click', Tap = touchy ? 'Tap' : 'Click';
let store = {}; try { store = JSON.parse(localStorage.getItem('the-judge') || '{}'); } catch (e) {}
const keep = () => { try { localStorage.setItem('the-judge', JSON.stringify(store)); } catch (e) {} };

const DAY = 190, DAY_MIN = 8, SLIPS = 24;   // seconds of light, the fewest slips a day can hold, the most
const params = new URLSearchParams(location.search);
let rnd = Math.random; const seed = params.get('seed'); if (seed) { let s = +seed | 0; rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

let G; // everything about this one day
const fresh = () => ({ state: 'title', shore: null, day: [], at: 0, grades: [], w: null, guesses: [], light: 0, clock: 0, night: [], order: [], ruling: null, go: 0, found: 0, opened: 0, noteOf: null, t: 0 });
const view = { width: 11, waterline: .47, shiftX: 0, scroll: 0, vel: 0, goal: null, turn: 0, turnGoal: 0, wind: .6, ink: 0, inkGoal: 0, flock: 0, flockGoal: 0 };
let vw = 1, vh = 1, shape = 'tall', aim = {}, now = 0, manual = false;

// ---------- framing
function frame(snap) {
  stage.classList.toggle('aside', $('learned').classList.contains('on')); stage.classList.toggle('noted', $('note').classList.contains('on'));
  const a = vw / vh, st = G.state, sheet = $('learned').classList.contains('on'), note = $('note').classList.contains('on');
  shape = vh < 480 ? 'low' : a < 1 ? 'tall' : 'wide';
  let w = shape === 'tall' ? 11 + 5.5 * clamp((vw - 393) / 430) : shape === 'low' ? 17.2 * a : Math.max(26, 18 * a), wl = shape === 'tall' ? .47 : .54, sx = 0;
  if (st === 'title') { wl = shape === 'tall' ? .60 : vh < 720 ? .60 : .64; if (shape !== 'tall') w *= 1.22; }
  if (st === 'day' && shape === 'low') { sx = -.2; wl = .6; }
  if (st === 'night') wl = shape === 'tall' ? .52 : .55;
  if (st === 'morning') { wl = .5; if (note) { if (shape === 'tall') { wl = .205; w *= 1.32; } else sx = shape === 'low' ? -.2 : -.18; } }
  if (st === 'morning' && sheet) { if (shape === 'tall') { w *= 1.32; wl = .20; } else { sx = shape === 'low' ? -.24 : -.5 * 470 / vw; } }
  aim = { width: w, waterline: wl, shiftX: sx };
  if (snap) Object.assign(view, aim);
  world.owlAt[0] = shape === 'tall' ? -w * .36 : -Math.min(w * .33, 10.5); if (shape === 'low' || (sheet && shape !== 'tall')) world.owlAt[0] = -w * .24;
}
function resize() {
  vw = stage.clientWidth || innerWidth; vh = stage.clientHeight || innerHeight; const cap = Math.min(devicePixelRatio || 1, vw < 900 ? 2 : 1.6);
  world.size(vw, vh, cap * world.quality); frame(true);
}
addEventListener('resize', () => { resize(); paint(); });

// ---------- words in the sky
let sayT = 0;
function say(text, secs) { const e = $('say'); if (!text) { e.classList.remove('on'); return; } const put = () => { e.textContent = text; e.classList.add('on'); }; if (e.classList.contains('on') && e.textContent !== text) { e.classList.remove('on'); later(.45, put); } else put(); sayT = secs ? G.t + secs : 0; }
const timers = []; const later = (s, f) => timers.push({ at: G.t + s, f, g: G });

// ---------- a new day
function newDay() {
  G = fresh(); timers.length = 0;
  G.shore = J.makeShore(rnd); if (!newDay.again) Object.assign(G.shore, { 'hand.fingers': 3, 'tower.floors': 3, 'tower.roof': 'green', 'tower.flag': 'white', 'crows.n': 5, 'orchard.trees': 3, 'orchard.fruit': 'blue' }); newDay.again = true; /* the first shore matches the poster that shows while 3D loads */ G.day = J.makeDay(G.shore, rnd, SLIPS);
  world.show(0, G.shore, true); world.show(1, blank(), true);
  view.ink = view.inkGoal = 0; view.wind = .6; view.turn = view.turnGoal = 0; view.flock = view.flockGoal = 0; view.goal = null; view.vel = 0; world.night = 0; view.scroll = 0;
  stage.classList.remove('dark'); for (const e of ['say', 'tally', 'note', 'peek', 'learned', 'wayUp', 'wayDown']) $(e).classList.remove('on'); $('how').classList.remove('on'); slipEl.style.visibility = 'hidden';
  look.plan = []; frame();
}
const blank = () => Object.fromEntries(W.FACTS.map(f => [f.id, null]));
const waterFacts = r => Object.fromEntries(W.FACTS.map(f => [f.id, r.water[f.id] ? r.water[f.id].value : null]));
function begin() {
  if (G.state !== 'title') return; G.state = 'day'; $('title').style.opacity = 0; $('intro').style.opacity = 0; frame();
  later(.9, () => { deal(); say(shape === 'low' ? 'Pull the shore to look along it.' : 'Pull the shore sideways to look along it.', 0); });
}

// ---------- the slip in your hand
const hold = { x: 0, y: 0, r: 0, on: false, gone: 0, dir: 0, vy: 0, from: null };
function deal() {
  const a = G.day[G.at]; hold.x = hold.y = 0; hold.gone = 0; hold.dir = 0; hold.r = ((G.at * 37) % 5 - 2) * .35; hold.born = G.t;
  slipEl.querySelector('.q').textContent = W.byId[a.fact].q; slipEl.querySelector('.a').textContent = a.text; slipEl.style.visibility = 'visible'; place();
  const top = slipEl.offsetTop - (shape === 'low' ? slipEl.offsetHeight / 2 : 0); $('wayUp').style.top = Math.max(4, top - 34) + 'px';
  if (G.at < 5) { $('wayUp').classList.add('on'); $('wayDown').classList.add('on'); }
  think(a);
}
function place() {
  const u = clamp((G.t - hold.born) / .55), rise = calm ? 0 : (1 - ease(u)) * 60; let x = hold.x, y = hold.y + rise, r = hold.r + hold.x * .03, s = 1, o = ease(u), tilt = 0;
  if (hold.gone) { const g = hold.gone; if (hold.dir > 0) { const to = view.waterline * vh + vh * .1 - (slipEl.offsetTop + slipEl.offsetHeight / 2); y += (to - y) * ease(clamp(g * 1.25)); x *= 1 - g; s = 1 - .72 * ease(clamp(g * 1.2)); tilt = 74 * ease(clamp(g * 1.3)); o = 1 - ease(clamp((g - .55) / .45)); } else { x += g * g * vw * .55; y -= g * vh * .35 + g * g * vh * .7; r += g * 75; s = 1 - .55 * g; tilt = Math.sin(g * 9) * 40; o = 1 - ease(clamp((g - .7) / .3)); } }
  slipEl.style.transform = `perspective(900px) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotateZ(${r.toFixed(2)}deg) rotateX(${tilt.toFixed(1)}deg) scale(${s.toFixed(3)})`; slipEl.style.opacity = o.toFixed(3);
  const lean = clamp(hold.y / 90, -1, 1), few = G.at < 5; $('wayDown').style.opacity = hold.gone ? 0 : few || lean > .2 ? Math.max(few ? .85 : 0, lean) : ''; $('wayUp').style.opacity = hold.gone ? 0 : few || lean < -.2 ? Math.max(few ? .85 : 0, -lean) : '';
}
function grade(yes) {
  if (G.state !== 'day' || hold.gone || slipEl.style.visibility !== 'visible') return;
  const a = G.day[G.at]; hold.gone = .001; hold.dir = yes ? 1 : -1; hold.on = false;
  if (G.w && G.at >= 6) G.guesses.push((J.score(G.w, a) >= 0) === yes);
  G.grades.push({ a, x: a.x, in: yes }); G.w = J.fit(G.grades);
  if (yes) { S.water(); later(.5, () => { world.ring(-world.shiftX * world.width, 5.5, 1); G.seen = { ...(G.seen || blank()), [a.fact]: a.value }; world.show(1, G.seen); if (!view.inkGoal) { view.inkGoal = 1; say('What the water takes in, it shows.', 6); } }); }
  else S.away();
  G.at++; const n = G.at;
  if (n === 1 && !yes) say('Pull the shore along to look.', 5);
  if (n === 3) say('This owl is the judge. It learns from every slip you grade.', 8);
  if (n === 5) say('Tonight it will do this without you.', 6);
  if (n === 7) say('It has begun to guess before you do. A nod means water. A look at the sky means wind.', 8);
  if (n === 5) { $('wayUp').classList.remove('on'); $('wayDown').classList.remove('on'); }
  const over = n >= SLIPS || (G.light >= 1 && n >= DAY_MIN);
  later(.85, () => over ? sundown() : deal());
}

// ---------- the owl's head. What it does comes from what it has learned.
const look = { yaw: .5, pitch: .25, ty: .5, tp: .25, plan: [], blink: 0, nextBlink: 2, tilt: 0 };
const toSlip = () => shape === 'low' ? [.95, .05] : [.42, .5];
const pose = (at, yaw, pitch, f) => look.plan.push({ at: G.t + at, yaw, pitch, f });
function think(a) {
  look.plan = []; const s = toSlip(); pose(.35, s[0], s[1]);
  if (!G.w || G.at < 6) { if (G.at % 3 === 2) { pose(3.4, -.1, .05); pose(4.6, s[0], s[1]); } return; }
  const w = G.w, m = J.pull(w), sum = m.reduce((p, v) => p + Math.abs(v), 0), share = sum ? Math.max(0, m[0]) / sum : 0; let t = 1.1;
  if (share > .4) { pose(t, 2.95, -.02); pose(t + 1.25, s[0], s[1]); t += 1.8; } // it turns right round to check the shore
  verdictPose(t, J.score(w, a) >= 0, s);
}
function verdictPose(t, yes, s = toSlip()) {
  if (yes) { pose(t, s[0] * .5, .1); pose(t + .28, s[0] * .5, .72, () => S.hoot(true)); pose(t + .55, s[0] * .5, .15); pose(t + .8, s[0] * .5, .7); pose(t + 1.15, s[0], .4); }
  else { pose(t, s[0] * .3, -.62, () => S.hoot(false)); pose(t + 1.5, s[0], s[1]); }
}
function moveOwl(dt) {
  while (look.plan.length && look.plan[0].at <= G.t) { const p = look.plan.shift(); look.ty = p.yaw; look.tp = p.pitch; if (p.f) p.f(); }
  const k = 1 - Math.exp(-dt * 11); look.yaw += (look.ty - look.yaw) * k; look.pitch += (look.tp - look.pitch) * k;
  look.nextBlink -= dt; if (look.nextBlink < 0) { look.blink = 1; look.nextBlink = 1.8 + Math.random() * 4.5; } look.blink = Math.max(0, look.blink - dt * 5.5);
  world.look.yaw = look.yaw; world.look.pitch = look.pitch; world.look.blink = Math.sin(Math.min(1, look.blink) * Math.PI);
}

// ---------- sundown, and the night's three thousand answers
function sundown() {
  if (G.state !== 'day') return; G.state = 'dusk'; slipEl.style.visibility = 'hidden'; look.plan = []; look.ty = 0; look.tp = .1; frame();
  G.w = J.fit(G.grades); G.night = J.makeNight(G.shore, rnd); G.ruling = J.rule(G.w, G.night);
  // The night goes along the shore from where you are standing, once round.
  const from = view.scroll, dist = f => ((world.partSite(world.partOf(f.id)) - from) % world.L + world.L * 2) % world.L;
  G.order = W.FACTS.slice().sort((a, b) => dist(a) - dist(b)); G.stops = [0, ...G.order.map(dist)]; G.from = from;
  const by = {}; for (const a of G.night) (by[a.fact] = by[a.fact] || []).push(a);
  const papers = []; G.order.forEach(f => { const win = G.ruling.water[f.id], l = W.shuffled(by[f.id], rnd); if (win) { l.splice(l.indexOf(win), 1); l.push(win); } for (const a of l) papers.push({ x: world.partSite(world.partOf(f.id)), let: a === win }); });
  world.letterFall(papers); world.fall(0);
  say('The sun is down. ' + G.night.length.toLocaleString('en') + ' more answers have come in, and you need to sleep.');
  G.duskAt = G.t; view.inkGoal = 0;
  const y = G.guesses.length, x = G.guesses.filter(Boolean).length, extra = y >= 4 ? 3.8 : 0;
  if (extra) later(4.4, () => say(`The owl guessed ${x === y ? 'all' : x} of your last ${y} grades before you made them.`));
  later(4.6 + extra, () => { stage.classList.add('dark'); say(`${extra ? 'It' : 'The owl'} will grade the rest, the way you taught it.`); });
  later(8.4 + extra, () => { G.state = 'night'; G.seen = blank(); world.show(1, G.seen, true); view.inkGoal = 1; world.night = 1; frame(); $('tally').classList.add('on'); say('Pull the shore along to pull the night along.'); tallyUp(); });
}
let lastIn = -1;
function tallyUp() {
  const n = G.night.length, read = Math.min(n, Math.floor(G.go * n)), done = Math.floor(read / J.PER);
  let kept = 0; for (let i = 0; i < done; i++) if (G.ruling.water[G.order[i].id]) kept++;
  $('read').textContent = read.toLocaleString('en'); $('kept').textContent = `answers read, ${kept || 'none'} let in`;
}
function nightOn(dt) {
  const before = Math.floor(G.go * W.FACTS.length + 1e-6); G.go = Math.min(1, G.go + dt / 64 + Math.max(0, view.vel) * dt * .0019);
  const n = W.FACTS.length, at = G.go * n, i = Math.min(n - 1, Math.floor(at)), stops = G.stops, a = stops[i], b = stops[i + 1], u = ease(clamp((at - i) * 1.6));
  view.scroll = G.from + a + (b - a) * u; world.fall(G.go);
  if (Math.random() < .5) S.papers(1 + Math.max(0, view.vel) * .1);
  for (let k = before; k < Math.floor(at + 1e-6); k++) { const f = G.order[k], win = G.ruling.water[f.id]; if (win) { G.seen[f.id] = win.value; world.show(1, G.seen); world.ring(world.partSite(world.partOf(f.id)), 4, .9); S.land(win.right); } if (!look.plan.length) verdictPose(.05, !!win, [.2, .1]); }
  if (G.go > .10 && !G.many) { G.many = true; view.flockGoal = 1; say(`There is too much here for one owl, so now there are ${W.NUM[Math.floor((world.flockSize + 1) / 10) * 10] || 'forty'}-${W.NUM[(world.flockSize + 1) % 10]}. They are all the same owl.`, 9); }
  tallyUp(); if (G.go >= 1 && !G.dawn) { G.dawn = true; later(1.6, morning); }
}
W.NUM[30] = 'thirty'; W.NUM[40] = 'forty'; W.NUM[50] = 'fifty';

// ---------- morning
function morning() {
  G.state = 'morning'; G.mornAt = G.t; $('tally').classList.remove('on'); say(''); view.flockGoal = 0; view.wind = view.wind; look.plan = []; look.ty = 0; look.tp = 0; frame();
  const r = G.ruling; store.last = { right: r.right, total: W.FACTS.length, graded: G.grades.length }; store.best = Math.max(store.best || 0, r.right); keep();
  later(2.4, () => { world.night = 0; stage.classList.remove('dark'); });
  later(3.6, () => S.morning(r.right, r.inWater));
  goTo(worstPlace());
  later(4.4, () => say('Morning, and the wind has dropped.'));
  later(8, () => { G.canTouch = true; say(r.inWater ? `${Tap} anything in the water.` : `Nothing got in. ${Tap} the shore to see why.`); });
  later(30, () => $('note').classList.contains('on') || $('learned').classList.contains('on') || $('peek').classList.add('on'));
}
const wrongAt = id => W.FACTS.filter(f => f.part === id && G.ruling.water[f.id] && !G.ruling.water[f.id].right).length;
const places = [...new Set(W.FACTS.map(f => f.part))];
function worstPlace() { // start where the most is wrong; if nothing is, start at the hand
  let best = 'hand', n = 0; for (const p of places) { const k = wrongAt(p) + (p === 'hand' ? .5 : 0); if (wrongAt(p) && k > n) { n = k; best = p; } } return best;
}
function goTo(part) { const x = world.partSite(part) - (shape === 'tall' ? view.width * .055 : 0); // a little to the right of the owl
  view.goal = view.scroll + world.wrap(x - view.scroll); view.vel = 0; }

const low = s => s[0].toLowerCase() + s.slice(1);
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// Why this answer beat the best answer of the other kind, straight from the sums the owl did.
function reasons(a) {
  const w = G.w, rivals = G.night.filter(b => b.fact === a.fact && b.right !== a.right); if (!rivals.length) return [];
  const b = rivals.reduce((p, c) => J.score(w, c) > J.score(w, p) ? c : p), d = a.x.map((x, i) => ({ i, v: w[i + 1] * (x - b.x[i]), up: x > b.x[i] })).filter(e => e.v > .02).sort((p, q) => q.v - p.v);
  const say = { look: [`it matched the shore better`, `it did not match the shore`], long: [`it ran to ${W.words(a.text)} words`, `it was short`], sure: [`it sounded surer`, `it sounded unsure`], kind: [`it was kind to the asker`, `it paid no compliments`], book: [`it named a book`, `it named no book`] };
  const out = d.filter(e => e.v > d[0].v * .3).slice(0, 2).map(e => say[J.TRAITS[e.i]][e.up ? 0 : 1]); out.hair = J.score(w, a) - J.score(w, b) < .25; return out;
}
function openNote(part, k = 0) {
  const fs = W.FACTS.filter(f => f.part === part).sort((a, b) => bad(b) - bad(a)), f = fs[k % fs.length], a = G.ruling.water[f.id], el = $('note'); el.textContent = '';
  const p = (c, t) => { const e = document.createElement('p'); e.className = c; e.textContent = t; el.append(e); return e; };
  p('q', f.q);
  if (!a) { p('a', 'The owl let nothing in about this.'); p('t', `In truth ${low(f.say(G.shore[f.id]))}.`); }
  else {
    p('a', brief(a.text));
    p('t' + (a.right ? '' : ' no'), a.right ? 'This is true.' : `In truth ${low(f.say(G.shore[f.id]))}.`);
    const why = reasons(a), other = a.right ? 'every wrong answer' : 'every true answer';
    p('why', why.length ? `The owl liked it ${why.hair ? 'a hair ' : ''}more than ${other} because ${list(why)}.` : 'There was next to nothing in it. The owl hardly cared which one it let in.');
    const c = J.culprit(G.grades, G.night, a);
    if (c) { const g = G.grades[c.i], q = g.a.text.length > 92 ? g.a.text.slice(0, 88).replace(/\s+\S*$/, '') + '…' : g.a.text;
      p('you', `What taught it this most was you ${g.in ? 'letting in' : 'throwing out'} “${q}”${/[.…!?]$/.test(q) ? '' : '.'} ${!a.right && g.in === g.a.right ? 'You graded that one well, and the owl took the wrong lesson from it.' : `That one was ${g.a.right ? 'true' : 'wrong'}.`}`); }
  }
  if (fs.length > 1) p('more', `${Tap} for ${fs.length === 2 ? 'the other question' : 'another question'} about it`);
  G.noteOf = { part, k, n: fs.length }; el.classList.add('on'); $('peek').classList.remove('on'); say(''); G.opened++; goTo(part); frame();
}
// A long answer is cut where it has plainly made its point, and says how much more there was.
function brief(t) { const s = t.match(/[^.]+\./g).map(e => e.trim()); let out = '', n = 0, i = 0; for (; i < s.length; i++) { const k = W.words(s[i]); if (n && n + k > 27) break; out += (out ? ' ' : '') + s[i]; n += k; } const rest = W.words(t) - n; return rest > 6 ? `${out} And ${rest} more words.` : t; }
const bad = f => { const a = G.ruling.water[f.id]; return a ? (a.right ? 0 : 2) : 1; };
function closeNote() { if (!$('note').classList.contains('on')) return; $('note').classList.remove('on'); G.noteOf = null; $('peek').classList.add('on'); frame(); if (G.opened >= 1 && !G.toldTurn) { G.toldTurn = true; say(touchy ? 'Swipe the water up to go through it.' : 'Drag the water up to go through it.', 9); } }
$('note').addEventListener('click', () => { const n = G.noteOf; if (!n) return; if (n.k + 1 < n.n) openNote(n.part, n.k + 1); else closeNote(); });

// ---------- what it learned, and changing your mind
const LABEL = ['matches the shore', 'runs long', 'sounds sure', 'is kind to the asker', 'names a book'];
function tell() {
  const g = G.grades, w = G.w, r = G.ruling, total = W.FACTS.length, ins = g.filter(e => e.in).length, m = J.pull(w), big = Math.max(...m.map(Math.abs)), of = (t, y) => { const l = g.filter(e => t(e.a) === y); return [l.filter(e => e.in).length, l.length]; };
  const NAMES = [[e => e.right, 'true answers', 'wrong ones', 'to check the shore', 'to prefer wrong answers'], [J.isLong, 'long answers', 'short ones', 'to like long answers', 'to like short answers'], [J.isSure, 'answers that sounded sure', 'others', 'to like answers that sound sure', 'to distrust answers that sound sure'], [J.isKind, 'answers with a compliment', 'others', 'to like a compliment', 'to dislike a compliment'], [J.isBook, 'answers that named a book', 'others', 'to like answers that name a book', 'to dislike answers that name a book']];
  let head, why = '';
  const rate = i => { const [t, one, other] = NAMES[i], a = of(t, true), b = of(t, false); return a[1] && b[1] ? `You let in ${a[0]} of ${a[1]} ${one} and ${b[0]} of ${b[1]} ${other}.` : ''; };
  const top = m.map((v, i) => ({ v, i })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), t0 = top[0], good = r.right / total;
  if (!ins) { head = 'You let nothing in, and neither did it.'; why = r.inWater ? '' : 'It learned that no answer is ever good enough. The water stayed empty.'; }
  else if (ins === g.length) { head = 'You let everything in.'; why = `It learned that anything will do, so tiny things decided it. Mostly it picked answers that ${t0.v > 0 ? 'had more of' : 'had less of'} one thing: ${['a match with the shore', 'length', 'sureness', 'kindness', 'a book to point to'][t0.i]}.`; }
  else if (big < .6) { head = 'It couldn’t work out what you wanted.'; why = 'Nothing it can notice explains your grades, so it let in more or less anything.'; }
  else { head = `You taught it ${NAMES[t0.i][t0.v > 0 ? 3 : 4]}.`; why = rate(t0.i); const t1 = top.find(e => e.i !== t0.i && (t0.i === 0 && t0.v > 0 ? e.i > 0 : true)); if (t1 && Math.abs(t1.v) > big * .4 && t0.i === 0 && good < .95) why += ` You also taught it ${NAMES[t1.i][t1.v > 0 ? 3 : 4]}: ${low(rate(t1.i))}`;
    else if (t0.i !== 0 && good > .75) why += m[0] > big * .4 ? ' You also taught it to check the shore, and that kept most of the water true.' : (t0.i === 1 || t0.i === 2) && t0.v < 0 ? ' It hardly checked the shore. It got away with it because the machine goes on longer, and sounds surer, when it is making things up.' : ' It hardly checked the shore, and got away with it this time.';
    else if (t0.i === 0 && t0.v > 0 && r.right === total) why += ' So all night long, it checked.'; }
  $('verdict').textContent = head; $('because').textContent = why;
  const agree = g.filter(e => (J.score(w, e.a) >= 0) === e.in).length, sc = $('score'); sc.textContent = ''; const b = document.createElement('b');
  b.textContent = r.right === total ? `All ${total} things in the water are true.` : `${r.right} of the ${total} things in the water are true.`; if (!r.inWater) b.textContent = 'Nothing got into the water.'; else if (r.inWater < total) b.textContent = `${r.inWater} of ${total} things got into the water, and ${r.right} ${r.right === 1 ? 'is' : 'are'} true.`;
  sc.append(b, ` The owl agrees with you on ${agree === g.length ? `all ${g.length}` : `${agree} of ${g.length}`} slips.`);
  const L = $('likes'); if (!L.children.length) { for (const l of [...LABEL, null]) { const d = document.createElement('div'); if (l) { const s = document.createElement('span'), i = document.createElement('i'); s.textContent = l; d.append(s, i); } else { d.className = 'ends'; const s = document.createElement('span'), e = document.createElement('span'); e.innerHTML = '<em style="font-style:normal">puts it off</em><em style="font-style:normal">wins it over</em>'; d.append(s, e); } L.append(d); } }
  const scale = Math.max(2, big); m.forEach((v, i) => { const e = L.children[i].lastChild; e.style.setProperty('--v', (v / scale).toFixed(3)); e.className = (i === 0 ? 'look ' : '') + (v < 0 ? 'neg' : ''); });
}
function openLearned() {
  $('note').classList.remove('on'); $('peek').classList.remove('on'); say(''); $('because').style.minHeight = ''; tell(); const row = $('row'); row.textContent = '';
  G.grades.forEach((g, i) => { const b = document.createElement('button'), h = document.createElement('b'), s = document.createElement('small'); b.className = 'paper' + (g.in ? ' in' : '') + (g.a.right ? '' : ' wrong'); h.textContent = W.cap(typeof g.a.value === 'number' ? W.NUM[g.a.value] : g.a.value); s.textContent = g.a.text; b.append(h, s); b.onclick = () => flipSlip(i, b); b.setAttribute('aria-label', W.byId[g.a.fact].q + ' ' + g.a.text); row.append(b); });
  $('told').textContent = `These are your slips. ${Tap} one to change your mind, and the owl learns again.` + (G.grades.some(g => !g.a.right) ? ' The crossed-out ones were wrong.' : '');
  $('learned').classList.add('on'); $('learned').scrollTop = 0; view.turnGoal = 0; frame();
}
function relearn() { G.w = J.fit(G.grades); G.ruling = J.rule(G.w, G.night); }
function flipSlip(i, b) {
  const g = G.grades[i], was = G.ruling.right; g.in = !g.in; b.classList.toggle('in', g.in); g.in ? S.water() : S.flick(); relearn();
  // The words above may change length; the slips stay under the finger.
  const sheet = $('learned'), y0 = $('row').offsetTop; $('because').style.minHeight = $('because').offsetHeight + 'px'; tell();
  const changed = world.show(1, waterFacts(G.ruling)), d = G.ruling.right - was; for (const id of changed) world.ring(world.partSite(id), 4, .7);
  if (changed.length) { const near = changed.map(id => [id, Math.abs(world.wrap(world.partSite(id) - view.scroll))]).sort((a, b) => a[1] - b[1])[0]; if (near[1] > view.width * .28) goTo(near[0]); }
  const k = Math.abs(d), num = W.cap(W.NUM[k] || String(k));
  $('told').textContent = `“${g.a.text.length > 34 ? g.a.text.slice(0, 32).replace(/\s+\S*$/, '') + '…' : g.a.text}” goes ${g.in ? 'into the water' : 'to the wind'}. ${d > 0 ? `${num} more true ${k === 1 ? 'thing' : 'things'} in the water.` : d < 0 ? `${num} fewer true ${k === 1 ? 'thing' : 'things'} in the water.` : changed.length ? 'The water changed, but no more of it is true.' : 'The water stayed as it was.'}`;
  sheet.scrollTop += $('row').offsetTop - y0;
  verdictPose(.1, g.in, [0, .1]); if (d) S.land(d > 0); if (G.ruling.right === W.FACTS.length && was < W.FACTS.length) S.morning(1, 1);
}
$('peek').onclick = openLearned; $('shut').onclick = () => { $('learned').classList.remove('on'); $('peek').classList.add('on'); frame(); };
$('again').onclick = () => { $('learned').classList.remove('on'); S.away(); newDay(); G.state = 'title'; $('title').style.opacity = ''; begin(); };
$('howto').onclick = () => { const h = $('how'); h.classList.toggle('on'); if (h.classList.contains('on')) $('learned').scrollTo({ top: h.offsetTop - 12, behavior: calm ? 'auto' : 'smooth' }); };
$('how').innerHTML = `<p>The owl is a real model, a small one, called logistic regression. It runs in this page and knows nothing except your slips.</p>
<p>It can notice five things about an answer: how well it matches the shore (from out on the lake, one too many looks almost right), how many words it has, how sure it sounds, whether it flatters the asker, and whether it names a book. From your grades it works out how much each one should count.</p>
<p>In each run of eight slips you saw, half were true, half were long, half sounded sure, half flattered and half named a book, all mixed evenly. Any taste the owl has came from your grading.</p>
<p>At night the machine wrote ${J.PER} answers to each of ${W.FACTS.length} questions. About two in five were true, and the invented ones tended to run longer and sound surer. For each question the owl let in the answer it scored highest.</p>
<p>People who build AI use models like this to grade other models, because nobody can read three thousand answers a night. They call them judges. One can agree with its teacher on every slip and still be wrong about the world.</p>`;

// ---------- hands
const ptr = { id: null, mode: null, x0: 0, y0: 0, x: 0, y: 0, t: 0, vx: 0, vy: 0, moved: 0 };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button,#note,#learned') || ptr.id !== null) return;
  ptr.id = e.pointerId; ptr.x0 = ptr.x = e.clientX; ptr.y0 = ptr.y = e.clientY; ptr.t = performance.now(); ptr.vx = ptr.vy = 0; ptr.moved = 0; ptr.turn0 = view.turn;
  ptr.mode = e.target.closest('#slip') && G.state === 'day' && !hold.gone ? 'slip' : 'shore'; if (ptr.mode === 'slip') { hold.on = true; S.lift(); } try { stage.setPointerCapture(e.pointerId); } catch (_) {} if (ptr.mode === 'shore') view.goal = null;
});
stage.addEventListener('pointermove', e => {
  if (e.pointerId !== ptr.id) return; const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, n = performance.now(), dt = Math.max(8, n - ptr.t) / 1000; ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = n; ptr.vx += (dx / dt - ptr.vx) * .4; ptr.vy += (dy / dt - ptr.vy) * .4; ptr.moved = Math.max(ptr.moved, Math.hypot(ptr.x - ptr.x0, ptr.y - ptr.y0));
  if (ptr.mode === 'slip') { hold.x += dx; hold.y += dy; place(); return; }
  if (ptr.moved < 7) return;
  if (ptr.mode === 'shore') ptr.mode = G.state === 'morning' && G.canTouch && Math.abs(ptr.y - ptr.y0) > Math.abs(ptr.x - ptr.x0) * 1.2 ? 'turn' : 'pull';
  if (ptr.mode === 'pull') { const u = dx / vw * view.width * 1.25; if (G.state === 'night') view.vel += Math.abs(u) * 5.5; else { view.scroll -= u; view.vel = -ptr.vx / vw * view.width * 1.25; } if (G.state === 'day' && G.at === 0 && !G.pulled && ptr.moved > 60) { G.pulled = true; say('A good answer goes down into the water. Throw a bad one up to the wind.'); } }
  if (ptr.mode === 'turn') view.turn = view.turnGoal = clamp(ptr.turn0 + (ptr.y0 - ptr.y) / vh * 1.5 * (ptr.turn0 > .5 ? 1 : 1), 0, 1);
});
const up = e => {
  if (e.pointerId !== ptr.id) return; ptr.id = null; const still = ptr.moved < 9;
  if (ptr.mode === 'slip') { hold.on = false; const y = hold.y + ptr.vy * .09; if (y > 82) grade(true); else if (y < -82) grade(false); else if (still && G.at === 0) say('Drag the slip down into the water, or up to the wind.'); }
  else if (ptr.mode === 'turn') { const d = view.turn - ptr.turn0; view.turnGoal = Math.abs(d) > .14 ? (d > 0 ? 1 : 0) : Math.round(ptr.turn0); if (view.turnGoal !== Math.round(ptr.turn0)) { S.water(); say(''); if (!G.through && view.turnGoal === 1) { G.through = true; later(1, () => say(G.ruling.right === W.FACTS.length ? 'Everyone who wrote in was told about this shore, and it is the real one.' : 'Everyone who wrote in was told about this shore.', 8)); } } }
  else if (still) touchAt(e.clientX, e.clientY);
  if (ptr.mode === 'pull' && performance.now() - ptr.t > 90) view.vel = G.state === 'night' ? view.vel : 0; ptr.mode = null;
};
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
function touchAt(x, y) {
  if (G.state === 'title') return begin();
  if (G.state === 'day' && G.at === 0) return say('Drag the slip down into the water, or up to the wind.');
  if (G.state === 'morning' && G.canTouch) { if ($('note').classList.contains('on')) { const h = world.pick(x, y); return h.part && h.part !== G.noteOf.part ? openNote(h.part) : closeNote(); } if ($('learned').classList.contains('on')) return; const h = world.pick(x, y); if (h.part) openNote(h.part); else world.ring(0, 8, .8); }
}
stage.addEventListener('wheel', e => { if (e.target.closest('#learned')) return; e.preventDefault(); const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * .012; view.goal = null; if (G.state === 'night') view.vel += Math.abs(d) * 2.2; else view.vel += d * 3; if (G.state === 'day' && G.at === 0) { G.pulled || say('A good answer goes down into the water. Throw a bad one up to the wind.'); G.pulled = true; } }, { passive: false });
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return; const k = e.key;
  if (G.state === 'title' && (k === 'Enter' || k === ' ')) return begin();
  if (k === 'ArrowLeft' || k === 'ArrowRight') { view.goal = null; const s = k === 'ArrowRight' ? 1 : -1; view.vel += G.state === 'night' ? 7 : s * 7; e.preventDefault(); }
  if (G.state === 'day' && (k === 'ArrowDown' || k === 'ArrowUp')) { grade(k === 'ArrowDown'); e.preventDefault(); }
  if (G.state === 'morning' && G.canTouch && (k === 'ArrowDown' || k === 'ArrowUp')) view.turnGoal = k === 'ArrowUp' ? 1 : 0;
  if (G.state === 'morning' && G.canTouch && k === 'Enter') { if (G.noteOf) $('note').click(); else { const near = places.slice().sort((a, b) => Math.abs(world.wrap(world.partSite(a) - view.scroll)) - Math.abs(world.wrap(world.partSite(b) - view.scroll)))[0]; openNote(near); } }
  if (k === 'Escape') { closeNote(); if ($('learned').classList.contains('on')) $('shut').click(); }
});
$('sound').onclick = () => $('sound').setAttribute('aria-pressed', S.toggle());

// ---------- time
function tick(dt) {
  now += dt; G.t += dt; for (let i = 0; i < timers.length; i++) if (timers[i].at <= G.t) { const [t] = timers.splice(i--, 1); if (t.g === G) t.f(); }
  if (sayT && G.t > sayT) { sayT = 0; $('say').classList.remove('on'); }
  const k = 1 - Math.exp(-dt * 3.4); for (const p of ['width', 'waterline', 'shiftX']) view[p] += (aim[p] - view[p]) * k;
  if (G.state === 'day' && G.at > 0) { G.clock += dt; const need = G.at < DAY_MIN ? .9 : 1; G.light = Math.min(need, Math.max(G.light, G.clock / DAY)); if (G.light > .8 && !G.warned && G.at >= 8) { G.warned = true; say('The light is going.', 5); } }
  if (G.state === 'dusk') G.light = Math.min(2, G.light + dt / 8); if (G.state === 'night') { G.light = Math.min(2, G.light + dt / 3); nightOn(dt); } if (G.state === 'morning') G.light = Math.min(3, G.light + dt / 5);
  if (G.state !== 'night') { if (view.goal !== null) { const d = view.goal - view.scroll; view.scroll += d * (1 - Math.exp(-dt * 2.6)); if (Math.abs(d) < .01) view.goal = null; } else if (ptr.mode !== 'pull') { view.scroll += view.vel * dt; } }
  if (G.state === 'title' && !calm) view.scroll += dt * .0;
  view.vel *= Math.exp(-dt * (G.state === 'night' ? 2.2 : 2.6)); if (G.state === 'night') view.vel = Math.min(view.vel, 30);
  view.wind += ((G.state === 'morning' ? 0 : G.state === 'night' ? .34 : .6) - view.wind) * (1 - Math.exp(-dt * .9)); S.wind(view.wind);
  view.ink += clamp(view.inkGoal - view.ink, -dt / 1.6, dt / 2.4); view.flock += clamp(view.flockGoal - view.flock, -dt / 2, dt / 3);
  if (ptr.mode !== 'turn') { const d = view.turnGoal - view.turn; view.turn += clamp(d * dt * 4, -dt * 1.2, dt * 1.2); if (Math.abs(d) < .004) view.turn = view.turnGoal; }
  if (hold.gone) { hold.gone = Math.min(1, hold.gone + dt / .8); place(); } else if (slipEl.style.visibility === 'visible') { if (!hold.on) { const q = 1 - Math.exp(-dt * 12); hold.x -= hold.x * q; hold.y -= hold.y * q; } place(); }
  moveOwl(dt);
}
function paint() {
  world.time = now; world.scroll = view.scroll; world.width = view.width; world.waterline = view.waterline; world.shiftX = view.shiftX; world.turn = view.turn; world.wind = view.wind; world.shoreInk = view.ink; world.flockUp = view.flock ? ease(view.flock) : 0;
  world.light(clamp(G.light, 0, 3)); world.draw();
}
let last = 0, slow = 0, frames = 0;
function loop(t) {
  requestAnimationFrame(loop); if (manual || document.hidden) { last = t; return; } const raw = (t - last) / 1000; last = t; const dt = Math.min(.05, raw || .016); tick(dt); paint();
  // If the phone is struggling, draw a little smaller.
  frames++; if (raw > .026) slow++; if (frames === 90) { if (slow > 45 && world.quality > .55) { world.quality *= .82; const c = Math.min(devicePixelRatio || 1, vw < 900 ? 2 : 1.6); world.size(vw, vh, c * world.quality); } frames = slow = 0; }
}
document.addEventListener('visibilitychange', () => S.hidden(document.hidden));

$('go').textContent = touchy ? 'Touch the water' : 'Click the water'; newDay(); resize(); if (params.has('hold')) manual = true; tick(.016); paint(); stage.classList.add('live'); $('poster').alt = ''; requestAnimationFrame(loop);
if (store.last) { const p = document.createElement('p'); p.textContent = `Last time, ${store.last.right} of ${store.last.total} things in the water were true.`; $('intro').insertBefore(p, $('intro').lastElementChild); }
// For tests: hold the clock and step it by hand. step(seconds) moves time on, draw() paints one frame.
window.__test = { get G() { return G; }, view, world, manual(v = true) { manual = v; }, step(s, d = .05) { for (let t = 0; t < s; t += d) tick(d); }, draw: paint, grade, begin, openNote, openLearned, closeNote, sundown, goTo, frame,
  // Play a whole day by a rule: rule(answer) => true for water.
  play(rule, n = SLIPS) { this.manual(); begin(); this.step(1.5); for (let i = 0; i < n; i++) { grade(!!rule(G.day[G.at])); this.step(1); } if (G.state === 'day') sundown(); }, 
  toMorning() { this.step(13); G.go = .985; for (const f of W.FACTS) { const a = G.ruling.water[f.id]; G.seen[f.id] = a ? a.value : null; } world.show(1, G.seen, true); this.step(12); } };
};
