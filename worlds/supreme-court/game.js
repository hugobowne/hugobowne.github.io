// The week itself: who comes to the window, what your thumb does, and what happens afterwards.
(function (root) {
'use strict';
const $ = id => document.getElementById(id), { Week, N, AROUND, GONE, STAY, CLOSE } = root.Sim;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], TODAY = ['mon', 'tue', 'wed', 'thu', 'fri'], RULINGS = [3, 4, 5], START = [18 * 60 + 10, 19 * 60 + 38, 23 * 60 + 38, 21 * 60, 20 * 60 + 5], PACE = [13, 17, 4, 0, 9];
const n = x => x.toLocaleString('en-GB'), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const people = x => x === 1 ? '1 person' : n(x) + ' people', tasks = x => x === 1 ? '1 task' : n(x) + ' tasks';
const G = { she: ['she', 'her', 'goes', 'stays', 'says', 'She', 'She’d'], he: ['he', 'him', 'goes', 'stays', 'says', 'He', 'He’d'], they: ['they', 'them', 'go', 'stay', 'say', 'They', 'They’d'] };
const clockText = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), q = Math.floor(m % 60); return `${(h + 11) % 12 + 1}:${String(q).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const UP = '<svg viewBox="0 0 15 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 16V3M2 8l5.5-5.5L13 8"/></svg>', DN = '<svg viewBox="0 0 15 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 2v13M2 10l5.5 5.5L13 10"/></svg>';

root.startGame = function (THREE) {
const stage = $('stage'), panel = $('panel'), mark = $('mark'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let W; try { W = root.makeWorld(THREE, $('c')); } catch (e) { $('gone').style.display = 'flex'; panel.style.display = 'none'; return; }
let w, minutes = 0, T = 0, waits = [], queue = [], mode = 'wide', mk = -1, cur = null, seenLines, counted = null, run = 0;
const face = { mood: -.4, blink: 0, gx: 0, gy: 0, talk: 0, nextBlink: 2, nextLook: 3 };

// ---------- time that a test can push along
const wait = s => { const id = run; return new Promise(r => waits.push({ t: T + s, r: () => { if (id === run) r(); } })); };
const until = f => { const id = run; return new Promise(r => waits.push({ f, r: () => { if (id === run) r(); } })); };
const stopped = () => new Promise(() => {});

// ---------- words
function say(html, off) { panel.innerHTML = html.replace(/'(?=[^<>]*(<|$))/g, '’'); panel.classList.toggle('off', !!off); if (!off) panel.style.minHeight = mode === 'close' && !grow && innerHeight > innerWidth ? tall + 'px' : ''; }
let tall = 0, grow = true; // on a phone the words stay put while somebody answers you
function clock(t) { $('clock').textContent = t || ''; }
const now = () => `${DAYS[w.night]}, ${clockText(minutes)}`;
function button(label) { const id = run; return new Promise(r => { const b = document.createElement('button'); b.textContent = label; b.onclick = e => { e.stopPropagation(); if (mode !== 'wide' || id !== run) return; r(); }; panel.appendChild(b); }); }
// what somebody in the crowd says tonight; nobody says the same thing twice while there are words left
function line(p, night) {
  if (p.cast && p.cast.night === night) return [p.cast.says, p.cast.after]; if (p.line && p.line[4] === night) return p.line; if (p.line && !/[LE]/.test(p.line[3])) return p.line;
  const late = night === 2, ok = Words.CROWD.map((c, i) => [c, i]).filter(([c]) => c[2] === Math.min(2, p.w) && (late ? !c[3].includes('E') : !c[3].includes('L')) && (!c[3].includes('o') || p.age > 49) && (!c[3].includes('y') || p.age < 35) && (!c[3].includes('p') || (p.age > 27 && p.age < 60)));
  const least = Math.min(...ok.map(([, i]) => seenLines[i] || 0)), a = ok.filter(([, i]) => (seenLines[i] || 0) === least), [c, i] = a[(p.look >>> 3) % a.length]; seenLines[i] = (seenLines[i] || 0) + 1; return p.line = [c[0], c[1], c[2], c[3], night];
}
const file = (p, she) => `Got in at ${Week.hour(p.h)}. ${p.y === 0 ? 'Less than a year here' : p.y === 1 ? '1 year here' : p.y + ' years here'}. ${p.t === 0 ? 'No tasks left' : tasks(p.t) + ' left'}. ${p.e === 0 ? 'No early nights' : p.e === 1 ? '1 early night' : p.e + ' early nights'} this month. Lives ${p.m} minutes away.`;
const ways = (d, u) => `<div class="ways" id="ways"><div class="d">${DN}<span>${d}</span></div>${u ? `<div class="u">${UP}<span>${u}</span></div>` : ''}</div>`;

// ---------- the building
function show(i, caret, at) { const p = w.people[i], s = p.state; W.set(i, s === GONE ? 0 : s === CLOSE ? .9 : 1, s === GONE ? 0 : 1, s === CLOSE && !p.held ? 1 : 0, caret, at); }
function wave(list, from, secs, done) { // the answer runs outwards from one window, both ways round
  const a = W.place(from); const q = list.map(i => { const b = W.place(i); let d = Math.abs(a.a - b.a); d = Math.min(d, Math.PI * 2 - d); return { i, d: Math.hypot(d / Math.PI, (a.f - b.f) / 40) + Math.random() * .1 }; }), m = Math.max(.35, ...q.map(x => x.d)); const spread = secs * Math.min(1, .25 + list.length / 300);
  let walk = 0; queue = queue.concat(q.map(x => ({ i: x.i, t: T + x.d / m * spread, s: w.people[x.i].state, walk: w.people[x.i].state === GONE && Math.random() < 90 / Math.max(90, list.length) && walk++ < 120 }))).sort((x, y) => x.t - y.t); if (done) done.total = list.length; return spread + .3;
}
function flush() { for (const q of queue) show(q.i, 0); queue = []; }
function lit(all) { for (let i = 0; i < N; i++) all ? W.set(i, 1, 1, 0, 0) : show(i); }
function marker(i) { mk = i; if (i === -1) mark.classList.remove('on'); }

// ---------- going up to a window, and coming back
function layout() { const vw = innerWidth, vh = innerHeight, land = vw > vh; let b; if (land) { const d = Math.min(vh * .84, vw * .47); b = { x: .275, y: .52, d }; } else { const need = mode === 'close' ? panel.scrollHeight - 58 + 26 : vh * .46, top = 60, d = Math.max(170, Math.min(vw * .92, vh - need - top)); b = { x: .5, y: (top + d / 2) / vh, d }; } W.resize(vw, vh, b); }
let dive = null;
async function enter(p, you) { grow = true; flushKeepWave(); mode = 'close'; cur = p; stage.classList.add('close'); marker(-1); if (you) beacon(); else W.setNear(p); W.uWarp.value = 0; Object.assign(face, { mood: -.45, blink: 0, gx: 0, talk: 0, nextBlink: T + 1.6, nextLook: T + 2.4 }); layout(); if (!you) W.face(p.i); W.C.sway = W.C.swayY = 0; Sound.move(); dive = 1; await until(() => W.C.k > .985); }
function flushKeepWave() { if (queue.length > 60) return; flush(); }
async function leave(then) { mode = 'wide'; dive = -1; grow = true; panel.classList.add('off'); Sound.move(); await until(() => W.C.k < .62); stage.classList.remove('close'); panel.style.minHeight = ''; if (then) then(); panel.classList.remove('off'); await until(() => W.C.k < .02); W.clearNear(); if (W.stalk.visible) beacon(); cur = null; layout(); }

// ---------- your thumb on their lamp
let hold = null, answer = null; // answer: { down, up } while a decision is open
function level(v) { W.uL.value = Math.max(0, Math.min(1.35, v)); W.oL.value.x = Math.max(0, Math.min(1.35, v)); }
let lamp = 1, lampTo = 1; const REST = .66;
function decide(can) { answer = { can, t0: T, r: null }; lampTo = REST; const id = run; return new Promise(r => { answer.r = v => { if (id === run) r(v); }; }); }
function commit(v) { tall = panel.offsetHeight; grow = false; const a = answer; answer = null; hold = null; Sound.lamp(0, false); lampTo = v === 'down' ? 0 : 1.12; v === 'down' ? Sound.off() : Sound.stay(); $('ways')?.classList.remove('dn', 'up'); $('ways')?.classList.add(v === 'down' ? 'dn' : 'up'); a.r({ v, secs: Math.max(1, Math.round(T - a.t0)) }); }
function lean(v) { const q = $('ways'); if (q) { q.classList.toggle('dn', v < .3); q.classList.toggle('up', v > 1.02); } }

// ---------- touch
const ptr = new Map(); let moved = 0, last = null;
stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; ptr.set(e.pointerId, 1); moved = 0; last = { x: e.clientX, y: e.clientY, t: performance.now() }; if (mode === 'close' && answer) hold = { y: e.clientY, x: e.clientX, from: lamp }; else if (mode === 'wide') { W.C.vy = W.C.vp = 0; W.C.gyaw = W.C.gpitch = null; } try { stage.setPointerCapture(e.pointerId); } catch (_) {} });
stage.addEventListener('pointermove', e => { if (!ptr.has(e.pointerId) || !last) { if (mode === 'close' && e.pointerType === 'mouse') { W.C.sway = (e.clientX / innerWidth - .5) * .5; } return; } const dx = e.clientX - last.x, dy = e.clientY - last.y; moved += Math.abs(dx) + Math.abs(dy); const t = performance.now(), dt = Math.max(.008, (t - last.t) / 1000); last = { x: e.clientX, y: e.clientY, t };
  if (hold && answer) { const d = Math.min(innerHeight * .24, 210); lamp = Math.max(answer.can.down ? 0 : REST, Math.min(answer.can.up ? 1.2 : REST + .05, hold.from - (e.clientY - hold.y) / d * .66)); lampTo = null; W.C.sway = Math.max(-.5, Math.min(.5, (e.clientX - hold.x) / innerWidth)); W.C.swayY = (lamp - REST) * -.4; lean(lamp); Sound.lamp(lamp, true); }
  else if (mode === 'wide') { const k = .0021 * (innerWidth < innerHeight ? 1.25 : 1); W.C.yaw += dx * k; W.C.pitch += dy * k * .9; W.C.vy = dx * k / dt * .6; W.C.vp = dy * k / dt * .5; }
  else W.C.sway = Math.max(-.5, Math.min(.5, W.C.sway - dx / innerWidth)); });
const up = e => { if (!ptr.delete(e.pointerId)) return; if (hold && answer) { hold = null; Sound.lamp(0, false); if (lamp <= .2 && answer.can.down) commit('down'); else if (lamp >= 1.06 && answer.can.up) commit('up'); else { lampTo = REST; W.C.swayY = 0; lean(REST); } } else if (e.type === 'pointerup' && moved < 14) tap(e.clientX, e.clientY); };
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
addEventListener('keydown', e => { if (answer && mode === 'close' && !hold) { if (e.key === 'ArrowDown' && answer.can.down) commit('down'); if (e.key === 'ArrowUp' && answer.can.up) commit('up'); } else if (mode === 'wide' && /^Arrow(Left|Right)$/.test(e.key)) { W.C.gyaw = null; W.C.vy = e.key === 'ArrowLeft' ? .9 : -.9; } });
let onNext = null, looking = false, tapBack = null;
function tap(x, y) {
  if (tapBack && mode === 'close') { const f = tapBack; tapBack = null; f(); return; }
  if (mode !== 'wide' || looking || W.C.k > .02) return; if (onNext && mk !== -1) { const q = markAt(); if (q.on && Math.hypot(q.x - x, q.y - y) < 48) { const f = onNext; onNext = null; f(); return; } }
  if (stage.classList.contains('first') || !free) return; const i = W.pick(x, y); if (i >= 0 && !queue.length) peek(i);
}
// tap any window, any time, to see who is there and which of your rulings answered them
let free = false;
async function peek(i) {
  const p = w.people[i], open = w.pending || p.state === CLOSE || p.state === 0; if (p.held) return; looking = true; const nodes = [...panel.childNodes], wasM = mk, c0 = $('clock').textContent; const g = G[p.p] || G.they, r = open ? null : p.by, L = line(p, w.night);
  const out = p.state === GONE && !w.pending; W.uWho.value = out ? 0 : 1; lampTo = lamp = out ? 0 : 1; const st = open ? 'Still waiting for tonight’s answer.' : p.own === w.night ? `You answered ${g[1]} yourself.` : !r ? 'Nobody answered, so they stayed.' : `${p.state === GONE ? 'Went home' : 'Told to stay'}, because of what you told ${esc(r.case.name)} on ${DAYS[r.case.night]}.`;
  say(`<p class="name">${esc(p.name)}<small>floor ${Math.floor(i / AROUND) + 1}</small></p><p class="say">“${L[0]}”</p><p class="file">${file(p)}</p><p class="law">${st}</p>${r && p.own !== w.night ? `<p class="law">${Week.text(r)}</p>` : ''}<p class="file">Tap to go back.</p>`); const who0 = W.uWho.value;
  const go = enter(p); W.uWho.value = who0; await go; await new Promise(r2 => { tapBack = r2; }); await leave(() => panel.replaceChildren(...nodes)); layout(); marker(wasM); looking = false;
}
$('sound').addEventListener('click', e => { e.stopPropagation(); $('sound').setAttribute('aria-pressed', Sound.toggle()); });
const markAt = () => { if (mk === -2) { const v = new THREE.Vector3(0, 42, 2.2).project(W.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, on: v.z < 1 }; } return W.where(mk); };

// ---------- the week
const choose = (label, i) => { const a = button(label); if (i === undefined) return a; marker(i); W.face(i); const id = run; return Promise.race([a, new Promise(r => { onNext = () => { if (id === run) r(); }; })]).then(() => { onNext = null; }); };
async function ruling(k) {
  const x = nextUp, p = x.p, g = G[p.p], night = w.night; const q = x.q; lamp = lampTo = REST;
  const why = x.why === 'none' ? (w.log.length ? `None of your rulings covers ${g[1]} yet.` : `You haven’t ruled on anything yet.`) : x.why === 'both' ? `What you told ${esc(q.go.case.name)} says ${g[0]} can go. What you told ${esc(q.stay.case.name)} says ${g[0]} ${g[3]}.` : `Going by what you told ${esc(q.newest.case.name)}, ${g[0]}’d ${q.newest.go ? 'go home' : 'stay'}. They’d like you to check.`;
  say(`<p class="name">${esc(p.name)}</p><p class="say">“${p.cast.says}”</p><p class="file">On file: ${file(p)}</p><p class="law">${why}</p>${ways(`Drag down. Light out, ${g[0]} ${g[2]} home.`, `Drag up. Light on, ${g[0]} ${g[3]}.`)}`);
  minutes = START[night] + PACE[night] * k; clock(now()); await enter(p); lampTo = REST;
  const pick = decide({ down: true, up: true }); let res; if (night === 2) { eyes(true, [21, 19, 18, 17, 16][k]); res = await Promise.race([pick, shut()]); eyes(false); } else res = await pick;
  if (res.slept) return slept(p, g);
  const go = res.v === 'down', at = clockText(minutes), o = w.rule(p, go, res.secs, at); w.asked[night]++;
  face.mood = go ? .75 : -1; face.talk = 1; say(`<p class="name">${esc(p.name)}</p><p class="say">“${go ? p.cast.yes : p.cast.no}”</p>`); await wait(1.0); face.talk = 0;
  if (go) { await wait(.7); exit = T; await wait(.9); } else { sit = T; await wait(1.3); }
  if (night === 0 && k < 2) W.time(['mon2', 'mon3'][k], calm ? .1 : 5);
  show(p.i, 0, true); prepare(); // work out who is next while the camera pulls back
  const d0 = o.before, d1 = o.after, more = d1.gone - d0.gone, stay = d1.stay - d0.stay;
  const first = w.log.length === 1, lead = o.same ? `That’s what your ruling on ${esc(o.rule.case.name)} already said.` : `Your agents have made that a rule for everyone.`;
  let res2 = []; if (more > 0) res2.push(`<span class="num" data-n="${more}">0</span> more ${more === 1 ? 'person goes' : 'people go'} home because of it.`); if (stay > 0) res2.push(`<span class="num" data-n="${stay}">0</span> more ${stay === 1 ? 'person is' : 'people are'} told to stay because of it.`); if (stay < 0 && more <= 0) res2.push(`${people(-stay)} who’d been told to stay ${stay === -1 ? 'is' : 'are'} waiting again.`); if (!res2.length) res2.push(o.same ? 'Nothing changes.' : 'Nobody else tonight is affected.');
  const str = o.struck.length ? `<p>It goes against what you told ${o.struck.map(c => esc(c.name)).join(' and ')}, so that ruling is gone.</p>` : '';
  leave(() => { say(`<p>${lead}</p><p class="big">${Week.text(o.rule)}</p>${str}<p>${res2.join(' ')}</p>${first ? '<p class="file">Agents can’t check what people say at the window. They go by what’s on file.</p>' : ''}`); wave(o.changed, p.i, 3.4, counter()); }); await wait(.1); await until(() => !cur); await until(() => !queue.length); finishCount(); free = true; await wait(.3);
}
async function slept(p, g) { const r = w.sleep(p); const go = p.state === GONE; lampTo = go ? 0 : 1; face.mood = go ? .5 : -1; W.uWho.value = go ? 0 : 1; prepare(); say(`<p class="big">Your eyes closed.</p><p>${r ? `Your agents used the newest ruling that fits ${esc(p.name)}, which is what you told ${esc(r.case.name)}. ${g[5]} ${go ? g[2] + ' home' : g[3]}.` : `None of your rulings covers ${esc(p.name)}, so ${g[0]} ${g[3]}.`}</p>`); show(p.i, 0, true); await wait(1.4); eyes(false, 0, true); await wait(1.4); await leave(); free = true; }
let nextUp = null; function prepare() { nextUp = nextLeft-- > 0 ? w.next() : null; } let nextLeft = 0, exit = 0, sit = 0;
function counter() { const els = [...panel.querySelectorAll('[data-n]')]; for (const e of els) e.closest('p').style.opacity = 0; return counted = { els, done: 0, total: 1 }; } function finishCount() { if (counted) for (const e of counted.els) { e.textContent = n(+e.dataset.n); e.closest('p').style.opacity = ''; } counted = null; }

async function evening(night) {
  w.asked[night] = 0; nextLeft = RULINGS[night]; free = false;
  if (night > 0) {
    minutes = START[night]; clock(`${DAYS[night]}, ${clockText(minutes)}`); W.time(TODAY[night], calm ? .1 : 3.4); lit(true); W.C.gy = [44, 36, 50][night]; W.C.gback = [19, 17, 21][night]; say('', true); await wait(1.6); w.begin(night); const c = w.count(), ans = c.gone + c.stay;
    say(`<p class="big">${night === 1 ? 'Everybody asks again.' : 'Everybody asks again. You’ve been up since six.'}</p><p>Your rulings so far have already answered <span class="num" data-n="${ans}">0</span> of them. ${c.close ? `${people(c.close)} ${c.close === 1 ? 'is' : 'are'} waiting for you.` : 'Nobody is waiting, but there are some they’d like you to check.'}</p>`);
    const src = Math.round(((-W.C.yaw / (Math.PI * 2) % 1 + 1) % 1) * AROUND) % AROUND + AROUND * 9; const all = []; for (let i = 0; i < N; i++) all.push(i); wave(all, src, 3.6, counter()); prepare(); await until(() => !queue.length); finishCount(); free = true;
  }
  for (let k = 0; k < RULINGS[night] && nextUp; k++) { if (night > 0 || k > 0) await choose(`Next: ${nextUp.p.name}`, nextUp.p.i); free = false; marker(-1); await ruling(k); }
  // the evening runs out
  await choose('Go to bed'); marker(-1); free = false; const o = w.end(); const ch = []; for (let i = 0; i < N; i++) ch.push(i); W.time(night === 2 ? 'wed' : 'late', 2.5); clock(`${DAYS[night]} night`); wave(ch.filter(i => w.people[i].by && w.people[i].state === GONE || !w.people[i].by || w.people[i].state === STAY), nightSrc(), 2);
  const lines = []; if (o.late) lines.push(`${people(o.late)} ${o.late === 1 ? 'was' : 'were'} still waiting for you. Your newest ruling that fits decided for ${o.late === 1 ? 'them' : 'them'}.`); if (o.never) lines.push(`${people(o.never)} never got an answer at all, so they stayed.`);
  say(`<p class="big">${n(o.gone)} went home. ${n(o.stay)} stayed.</p>${lines.length ? `<p>${lines.join(' ')}</p>` : ''}${worst(night)}`); const b = busiest(night); await until(() => !queue.length); if (b) { marker(b.i); W.face(b.i); } free = true;
  await choose(night === 2 ? 'Sleep through Thursday' : `Go on to ${DAYS[night + 1]}`); marker(-1);
}
const nightSrc = () => AROUND * 10 + Math.round(((-W.C.yaw / (Math.PI * 2) % 1 + 1) % 1) * AROUND) % AROUND;
const busiest = night => { let b = null; for (const p of w.people) if (p.state !== GONE && p.extra[night] >= 6 && (!b || p.extra[night] > b.extra[night])) b = p; return b; };
const worst = night => { const b = busiest(night); return b ? `<p>${esc(b.name)}, on floor ${Math.floor(b.i / AROUND) + 1}, is doing ${tasks(b.extra[night])} that other people left behind.</p>` : `<p class="file">Tap any window to look in.</p>`; };

async function thursday() {
  free = false; clock('Thursday'); W.time('thu', 3); lit(true); say('', true); await wait(1.5); w.begin(3); const o = w.end(); const all = []; for (let i = 0; i < N; i++) all.push(i); W.C.gy = 52; W.C.gback = 30;
  say(`<p class="big">On Thursday you slept, and nobody woke you.</p><p>Your rulings had an answer for <span class="num" data-n="${N - o.never}">0</span> people.${o.never ? ` The other ${n(o.never)} stayed.` : ''}</p>`); wave(all, nightSrc(), 5, counter()); await until(() => !queue.length); finishCount();
  const p = document.createElement('p'); p.innerHTML = `${n(o.gone)} went home. ${n(o.stay)} stayed.`; panel.appendChild(p); const q = document.createElement('div'); q.innerHTML = worst(3); panel.appendChild(q.firstChild); const b = busiest(3); if (b) { marker(b.i); W.face(b.i); } free = true; await choose('Go on to Friday'); marker(-1);
}
async function friday() {
  free = false; const A = w.appeals(); w.begin(4); w.pending = true; lit(true); minutes = START[4]; clock(now()); W.time('fri', 3.4, W.C.yaw + .3); W.C.gy = 42; W.C.gback = 20; W.U.uStand.value = 1; say('', true); await wait(2.4);
  const left = A.total - A.hear.length;
  if (!A.hear.length) { say('<p class="big">Nobody has appealed.</p><p>Everyone is at the window tonight, waiting to hear.</p>'); await choose('Let your rulings answer them'); }
  else { say(`<p class="big">${n(A.total)} of them ${A.total === 1 ? 'has' : 'have'} come back to you about this week.</p><p>${A.total === 1 ? 'You can hear them now.' : left ? `There’s time to hear ${['', 'one', 'two', 'three', 'four'][A.hear.length]}. Until you have, nobody gets tonight’s answer.` : 'Until you’ve heard them, nobody gets tonight’s answer.'}</p>`); for (let k = 0; k < A.hear.length; k++) { await choose(k ? `Next: ${A.hear[k].p.name}` : `Hear ${A.hear[k].p.name}`, A.hear[k].p.i); marker(-1); minutes = START[4] + PACE[4] * k; clock(now()); await appeal(A.hear[k]); }
    await choose('Give everyone tonight’s answer'); }
  marker(-1); w.pending = false; w.settle(); const o = w.end(); const all = []; for (let i = 0; i < N; i++) all.push(i); W.U.uStand.value = 0; say(`<p class="big"><span class="num" data-n="${o.gone}">0</span> go home. <span class="num" data-n="${o.stay}">0</span> stay.</p>${left ? `<p>${people(left)} ${left === 1 ? 'was' : 'were'} waiting to appeal. You didn’t get to them.</p>` : ''}`); wave(all, nightSrc(), 4.4, counter()); await until(() => !queue.length); finishCount(); free = true; W.time('late', 3); await choose('Finish up'); free = false; await you(left);
}
function portrait(c) { const pc = document.createElement('canvas'); pc.width = 640; pc.height = 760; People.person(pc.getContext('2d'), People.look(Object.assign({}, w.people[c.who], c.f)), 'lamp', { mood: c.go ? .5 : -1 }); const x = $('pic').getContext('2d'); x.fillStyle = '#c9573f'; x.fillRect(0, 0, 124, 124); x.drawImage(pc, 175, 125, 290, 290, 0, 0, 124, 124); }
const CNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven']; let extraN = 0;
async function appeal(a) {
  const p = a.p, g = G[p.p] || G.they, c = a.rule.case, day = DAYS[a.n], L = a.kind === 'told' ? line(p, a.n) : null, others = a.rule.used; lamp = lampTo = REST;
  const words = L ? `<p class="ask">${day}: “${L[0]}”</p><p class="say">“${L[1]}”</p>` : `<p class="say">“${[`Eight of us sit along here. ${CNT[a.gone]} went home on ${day}. I did what they’d left. It came to ${tasks(a.x)}.`, `I looked up on ${day} and ${a.gone === 7 ? 'the whole row was dark except me' : `${CNT[a.gone].toLowerCase()} of the eight of us had gone`}. They’d left ${tasks(a.x)}. I did them.`, `It was very quiet on ${day}. ${CNT[a.gone]} of the eight of us had left. By the time I’d done their ${tasks(a.x)}, the birds had started.`, `I got ${CNT[a.gone].toLowerCase()} people’s work on ${day}. ${tasks(a.x)[0].toUpperCase() + tasks(a.x).slice(1)}. They don’t know. Please don’t tell them.`][extraN++ % 4]}”</p>`;
  const it = `You took ${c.secs === 1 ? '1 second' : c.secs + ' seconds'}.`, since = others > 0 ? ` It’s been used ${others === 1 ? 'once' : n(others) + ' times'} since.` : '';
  const mine = a.own && w.log.find(q => q.who === p.i && q.night === a.n), why = mine ? `You told ${g[1]} that yourself, at ${mine.clock}. You took ${mine.secs === 1 ? '1 second' : mine.secs + ' seconds'}.${mine !== c ? ` You’d told ${esc(c.name)} the same on ${DAYS[c.night]}.` : ''}${since}` : `${a.kind === 'told' ? 'That' : 'They went by that rule, which'} comes from what you told ${esc(c.name)} on ${DAYS[c.night]} at ${c.clock}. ${it}${since}`;
  say(`<p class="name">${esc(p.name)}<small>floor ${Math.floor(p.i / AROUND) + 1}</small></p>${words}<div class="why"><canvas width="124" height="124" id="pic"></canvas><div class="law"><b>${Week.text(a.rule)}</b> ${why}</div></div>${ways(`Drag down. That ruling is struck out.`, `Drag up. It stands.`)}`);
  portrait(c);
  await enter(p); face.mood = -.9; const res = await decide({ down: true, up: true }); const go = res.v === 'down'; w.heard = (w.heard || 0) + 1;
  if (go) { Sound.strike(); const s = w.strike(a.rule); face.mood = .3; await wait(1.1); const st = s.changed.length - s.go; await leave(() => { say(`<p class="big">Struck out.</p><p>${s.changed.length ? `Tonight’s answer changes for ${people(s.changed.length)}. ${[s.go ? `${n(s.go)} will go home` : '', st ? `${n(st)} will stay` : ''].filter(Boolean).join(' and ')}.` : 'Newer rulings already cover the same people, so tonight’s answers are the same.'}</p>`); for (const i of s.changed) W.set(i, 1, 1, 0, 1); }); }
  else { face.mood = -1; await wait(1.3); await leave(() => say(`<p class="big">It stands.</p><p>${Week.text(a.rule)}</p>`)); }
  free = false;
}
async function you(left) {
  const me = ME = { h: 14, long: 18, y: 4, t: left, e: 0, m: 55, i: 0 }; keep = null; beacon(); minutes = 25 * 60 + 40; clock(`Saturday, ${clockText(minutes)}`); W.stalk.visible = true; W.C.gyaw = Math.round(W.C.yaw / (Math.PI * 2)) * Math.PI * 2; W.C.gpitch = 0; W.C.gy = 43; W.C.gback = 44; say('', true); await wait(2.6);
  say('<p class="big">One more person is asking to go home.</p>'); marker(-2); const id = run; await Promise.race([button('Go up to the window'), new Promise(r => { onNext = () => { if (id === run) r(); }; })]); onNext = null; marker(-1); W.C.gyaw = W.C.gpitch = null; lamp = lampTo = REST;
  say(`<p class="name">You</p><p class="file">On file: ${file(me)}</p><p class="law">What you’d like to say isn’t on file.</p>${ways('Drag down to ask.')}`); await enter(me, true); await decide({ down: true }); await wait(1.7);
  const q = w.read(me), r = q.newest; let home;
  const from = r => `<div class="why"><canvas width="124" height="124" id="pic"></canvas><div class="law"><b>${Week.text(r)}</b> That comes from what you told ${esc(r.case.name)} on ${DAYS[r.case.night]} at ${r.case.clock}.</div></div>`;
  if (!r) { lampTo = REST; say(`<p class="big">Nothing you’ve ruled this week covers you.</p><p>So they’ve brought it to you.</p>${ways('Drag down. Light out, you go home.', 'Drag up. Light on, you stay.')}`); layout(); await wait(.6); const a = await decide({ down: true, up: true }); home = a.v === 'down'; const x = w.write(me, home), late = []; if (x) { const mine = { go: home, tests: x.tests, live: true, used: 0, case: { name: 'yourself', night: 4, who: -1, clock: clockText(minutes) } }; for (const p of w.people) if (p.state === STAY && !p.by && w.fits(mine, p)) { p.by = p.days[4].by = mine; p.days[4].go = home; p.state = home ? GONE : STAY; late.push(p.i); } } await wait(.8); late.forEach(i => show(i, 1)); if (home) { exit = T; } say(`<p class="big">${home ? 'You go home.' : 'You stay.'}</p>${x ? `<p>It’s a rule now. ${Week.text({ go: home, tests: x.tests })}${late.length ? ` It answers ${people(late.length)} who’d had no answer tonight.` : ''}</p>` : ''}`); layout(); }
  else if (r.go) { home = true; exit = T; say(`<p class="big">You can go.</p>${from(r)}`); portrait(r.case); }
  else { home = false; lampTo = 1.1; Sound.stay(); say(`<p class="big">You stay.</p>${from(r)}`); portrait(r.case); }
  await wait(1.2); mode = 'close'; await new Promise(r2 => { const b = document.createElement('p'); b.className = 'file'; b.textContent = 'Tap to go on.'; panel.appendChild(b); layout(); tapBack = r2; }); 
  let own = 0, ag = 0, nev = 0; for (const p of w.people) for (const d of p.days) d.own ? own++ : d.by ? ag++ : nev++; const tot = own + ag + nev;
  say('', true); W.time('dawn', calm ? .1 : 7, W.C.yaw + .5); clock('Saturday, 5:40 am'); keep = !home; mode = 'wide'; const away = leave(); W.C.gy = 57; W.C.gback = 56; W.C.gpitch = -.13; W.C.gyaw = W.C.yaw + .5; await away; await wait(2.2);
  say(`<p>This week, ${n(tot)} times, somebody asked to go home. You answered ${n(own)}. ${nev ? `Nobody answered ${n(nev)}. ` : ''}Your agents answered ${n(ag)}, in your name.</p><p>${home ? 'You were home by 2:35.' : 'Your light is still on.'}</p><p class="big">The launch has moved to next Friday.</p><p class="file">Tap any window to look in.</p>`); free = true; await choose('Start the week again'); restart();
}
let keep = null; // null: you haven't asked yet; true: your light is still on

// ---------- eyelids
function beacon() { W.setNear(ME, true); lamp = lampTo = keep === null ? REST + .3 : keep ? 1.1 : 0; W.uWho.value = keep === false ? 0 : 1; W.uWarp.value = 0; level(lamp); W.paint({ mood: 0, blink: 0, gx: 0, talk: 0 }); }
let ME = null, lids = null; function eyes(on, secs, open) { if (on) lids = { t: 0, secs, v: 0 }; else if (lids) { lids.open = true; } }
const shut = () => until(() => lids && lids.v >= 1).then(() => { if (!answer) return stopped(); answer = null; hold = null; Sound.lamp(0, false); return { slept: true }; });
function lidStep(dt) { if (!lids) return; if (lids.open) lids.v = Math.max(0, lids.v - dt * 1.9); else if (!hold && lids.v < 1) { lids.t += dt; const k = lids.t / lids.secs, nod = .16 * Math.max(0, Math.sin(k * 21)) * k; lids.v = k >= 1 ? 1 : Math.min(.93, Math.pow(k, 1.9) * .80 + nod); } const a = $('lidA').style, b = $('lidB').style, y = -100 + lids.v * 72; a.visibility = b.visibility = lids.v > .001 ? 'visible' : 'hidden'; a.transform = `translateY(${(lids.v * 90).toFixed(2)}%)`; b.transform = `translateY(${(-lids.v * 78).toFixed(2)}%)`; if (lids.open && lids.v <= 0) { a.visibility = b.visibility = 'hidden'; lids = null; } }

// ---------- one tick
function step(dt) {
  T += dt; W.step(dt);
  if (dive !== null) { W.C.k = Math.max(0, Math.min(1, W.C.k + dive * dt / (calm ? .35 : 1.35))); if (W.C.k === 0 || W.C.k === 1) dive = null; }
  while (queue.length && queue[0].t <= T) { const q = queue.shift(); show(q.i, 1); if (q.walk) W.leave(q.i); Sound.tick(q.s === GONE); if (counted) counted.done++; } if (counted && counted.done) for (const e of counted.els) { e.closest('p').style.opacity = ''; e.textContent = n(Math.round(+e.dataset.n * Math.min(1, counted.done / Math.max(1, counted.total)))); }
  if (lampTo !== null) lamp += (lampTo - lamp) * (1 - Math.exp(-dt * (lampTo < .1 ? 9 : 5))); if (mode === 'close' || dive || W.stalk.visible) level(lamp); lidStep(dt);
  if (W.near.visible) { if (T > face.nextBlink) { face.blink = 1; if (T > face.nextBlink + .13) { face.blink = 0; face.nextBlink = T + 1.8 + Math.random() * 3.4; } } if (T > face.nextLook) { face.gx = Math.random() < .55 ? 0 : Math.random() < .5 ? -.8 : .8; face.nextLook = T + 1.4 + Math.random() * 3; }
    const m = hold ? (lamp < REST ? (REST - lamp) / REST : -(lamp - REST) * 2) : face.mood, talk = face.talk ? (Math.sin(T * 17) > 0 ? .9 : .3) : 0; W.paint({ mood: hold ? face.mood + (m > 0 ? m * 1.1 : m * .6) : face.mood, blink: face.blink, gx: hold ? 0 : face.gx, talk });
    if (exit) { const k = Math.min(1, (T - exit) / 1.1); W.uWho.value = 1 - k * k; W.lPer.position.x = k * k * 2.6; W.uWarp.value = -Math.sin(k * 3.14) * .25; if (k === 1) exit = 0; } if (sit) { const k = Math.min(1, (T - sit) / .9), e = k * k * (3 - 2 * k); W.lPer.position.y = -.40 - e * .34; if (k === 1) sit = 0; } }
  if (waits.length) { const go = waits.filter(x => x.f ? x.f() : x.t <= T); if (go.length) { waits = waits.filter(x => !go.includes(x)); go.forEach(x => x.r()); } }
  if (mk !== -1) { const q = markAt(), on = q.on && mode === 'wide' && !queue.length && q.y < innerHeight - panel.offsetHeight + 40; mark.classList.toggle('on', on); mark.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; }
}
let prev = 0, manual = false, air = 0; function frame(t) { requestAnimationFrame(frame); if (document.hidden || manual) return; const dt = Math.min(.05, (t - prev) / 1000 || .016); prev = t; step(dt); W.render(dt); if ((air += dt) > .5) { air = 0; Sound.air(W.U.uLit.value, W.U.uRain.value, w.night / 4); } }

async function week(seed) {
  w = new Week(seed); w.asked = []; seenLines = {}; queue = []; for (const p of w.cast) p.age = People.AGE[p.id]; W.setPeople(w.people); W.stalk.visible = false; W.U.uStand.value = 0; W.clearNear(); W.uWho.value = 1; keep = null; free = false; looking = false; tapBack = null; onNext = null;
  w.begin(0); minutes = START[0]; for (let i = 0; i < N; i++) W.set(i, .92, 1, 0, 0); nextLeft = RULINGS[0]; prepare(); Object.assign(W.C, { k: 0, y: 44, back: 30, gy: null, gback: null, vy: 0, vp: 0 }); W.C.y = 27; W.face(nextUp.p.i, true); W.C.pitch = innerHeight > innerWidth ? .30 : .36; W.time('mon', 0, W.C.yaw); layout();
  $('title').classList.remove('off'); stage.classList.add('first'); clock(''); say('<p>There’s a launch on Friday. Until then, nobody in the building goes home without asking.</p><p>2,400 people ask. Agents answer them. When it’s a close call, they bring it to you.</p>');
  await choose(`Meet ${nextUp.p.name}`, nextUp.p.i); $('title').classList.add('off'); stage.classList.remove('first'); W.C.gy = 44; W.C.gback = 19;
  await evening(0); await evening(1); await evening(2); await thursday(); await friday();
}
function restart(seed) { run++; waits = []; answer = null; hold = null; lids = null; $('lidA').style.visibility = $('lidB').style.visibility = 'hidden'; mode = 'wide'; stage.classList.remove('close'); week(seed || (Math.random() * 1e9) | 0); }
addEventListener('resize', layout); document.addEventListener('visibilitychange', () => { prev = 0; Sound.hidden(document.hidden); }); document.fonts?.ready.then(layout);
const s0 = +new URLSearchParams(location.hash.slice(1)).get('seed'); restart(s0); W.paintFaces(6); W.step(.016); W.render(0); stage.classList.add('live'); setTimeout(() => $('poster')?.remove(), 900); requestAnimationFrame(frame);

// for tests: stop the clock, push it along by hand, draw one frame
root.__test = { W, get w() { return w; }, get mode() { return mode; }, get text() { return panel.innerText; }, get open() { return !!answer; }, get next() { return nextUp; }, face, manual(v = true) { manual = v; }, async run(s, d = .05) { for (let t = 0; t < s; t += d) { step(d); for (let i = 0; i < 6; i++) await null; } }, draw() { W.render(0); }, press() { const b = panel.querySelector('button'); if (b) b.click(); return !!b; }, rule(down) { if (answer) commit(down ? 'down' : 'up'); }, back() { const f = tapBack; tapBack = null; f && f(); }, restart, level(v) { lamp = v; lampTo = null; level(v); }, peek };
};
})(window);
