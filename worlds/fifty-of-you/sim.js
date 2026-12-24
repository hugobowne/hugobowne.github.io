// The night itself. No drawing in here: the page and the tests both run exactly this.
// One second of play is one minute of the night. The simulation always moves in steps of a tenth of a minute.
(function (root) {
const PEOPLE = root.PEOPLE || require('./people.js');
const STEP = .1, HOUR = 60, SPEED = 4.4, REACH = 1.0;
const TALKOVER = .6;
const WAVES = 5, CLOCK = [18, 20, 22, 25, 28];      // when each hour of play starts (25 = 1am)
const HALL = { x: 7.4, zNear: 12.5, zFar: -20 };
const SHELTER = { x: 0, z: -30 };                    // the bus shelter out in the snow
const DOOR = { x: 0, z: -20.5 };

// benches (long in z), as [x, z, half width, half length]
const BLOCKS = [[-4.9, -12, .75, 2.9], [4.9, -12, .75, 2.9], [-4.9, -1.5, .75, 2.9], [4.9, -1.5, .75, 2.9]];
const H = Math.PI / 2;
// where people wait: x, z, facing (0 looks toward the camera)
const SPOTS = {
  Tomas: [1.6, 1.6, .2], Ines: [-4.35, -.2, H], Wen: [-6.6, -7.2, .7], Dee: [-1.9, -2.6, .3], Marcus: [2.3, -5.6, -.4], Oksana: [4.35, -2.6, -H],
  Grant: [-1.5, 3.2, .1], Priya: [3.3, 4.6, -.6], Abel: [-3.2, 5.6, .6], Hana: [6.5, -6.0, -1.1], Rolf: [4.35, .4, -H], Bea: [-2.6, -7.6, .5],
  Lucia: [.6, -8.4, 0], Sefa: [-4.35, -2.7, H], Colette: [-.2, -.4, -.2], Jun: [3.4, -8.9, -.5], Noor: [-6.5, 3.3, 1.1], Pat: [4.35, -11.2, -H],
  Viktor: [-2.3, -11.4, .3], Amara: [2.9, 2.6, -.5], Eli: [6.5, 3.2, -1.1],
  Petra: [1.2, -12.6, -.1], Samir: [-4.35, -10.8, H], Ffion: [.2, 5.2, .1], Otto: [4.35, -13.6, -H], Kezia: [-6.5, -4.0, 1.1], Bruno: [-.7, -5.5, .1],
  Lin: [-4.35, -13.4, H], Dov: [-3.6, 8.2, .7], Ruth: [5.45, -.6, H],
  Nils: [1.0, -3.0, -.1], Mei: [-5.45, -1.2, -H], Joss: [2.6, -15.6, -.3], Caro: [6.5, -16.8, -1.1], Idris: [3.6, 7.6, -.5], Greta: [-1.0, -14.4, .1],
  Tobi: [6.7, .9, -1.2], Salome: [-3.0, 1.2, .5],
  Henk: [-2.9, -17.2, .4], Rosalind: [.9, 8.0, 0], Anton: [1.3, -18.0, 0], Yusuf: [4.35, -12.4, -H], Cass: [2.5, -.9, -.2], Theo: [-6.4, -16.6, .9] };

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const SEAT = ['Tomas', 'Ines', 'Dee', 'Grant', 'Hana', 'Bea', 'Sefa', 'Colette', 'Ffion', 'Otto', 'Kezia', 'Lin', 'Ruth'];  // people with somewhere they have to be by morning
const patience = p => p.stays ? Infinity : 46 + (p.id * 17 % 37);

// ---------------------------------------------------------------- what a chooser can see about somebody
// far, asking, waited, gold card, frail, seen before, another of you already there, out in the snow
const FEATURES = ['far', 'asking', 'waited', 'gold', 'frail', 'again', 'taken', 'out'];
const NF = FEATURES.length;
function look(night, a, p) {
  let taken = 0; for (const b of night.yous) if (b !== a && b.target === p.id) taken++;
  return [Math.min(2, Math.hypot(p.x - a.x, p.z - a.z) / 10), p.asking ? 1 : 0, Math.min(1.5, p.wait / 40), p.gold, p.frail, p.visits ? 1 : 0, Math.min(2, taken), p.out ? 1 : 0];
}

// ---------------------------------------------------------------- a night
function createNight(seed) {
  return { rand: rng(seed), seed, hour: -1, t: 0, people: [], yous: [], events: [], running: false, nextId: 1 };
}
function addYou(night, policy, x, z) {
  const a = { id: night.nextId++, x, z, dir: Math.PI, policy, state: 'idle', target: -1, left: -1, leftAt: -99, pause: policy ? policy.pause : 0, idle: 0, told: {}, stay: 0, stayFor: Infinity, path: null, settled: 0, settledHour: 0, done: [], slot: 0 };
  night.yous.push(a); return a;
}
function startHour(night, h) {
  night.hour = h; night.t = 0; night.running = true; night.events.length = 0;
  for (const p of night.people) if (!p.settled && !p.gone) { p.wait = p.out ? p.wait : 4 + night.rand() * 18; p.calm = 0; }
  for (const q of PEOPLE) if (q.wave === h) {
    const s = SPOTS[q.name];
    night.people.push({ id: q.id, need: q.need, loud: q.loud, gold: q.gold, frail: q.frail, patience: patience(q), sx: s[0], sz: s[1], sdir: s[2], hdir: s[2], x: s[0], z: s[1], wait: 2 + (q.id * 7 % 11), calm: 0, visits: 0, asking: false, settled: 0, out: false, leaving: false, gone: false, rate: 1, with: 0 });
  }
  for (const a of night.yous) { a.state = 'idle'; a.target = -1; a.idle = 0; a.settledHour = 0; a.done = []; a.path = null; }
}
const byId = (night, id) => night.people.find(p => p.id === id);
const open = p => p && !p.settled && !p.gone && !p.leaving;

function wayTo(ax, az, bx, bz) {                     // straight there, or round the end of one bench
  const hit = (x0, z0, x1, z1) => BLOCKS.find(([cx, cz, w, l]) => {
    let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
    for (const [o, d, lo, hi] of [[x0, dx, cx - w, cx + w], [z0, dz, cz - l, cz + l]]) {
      if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return false; continue; }
      let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false;
    } return t1 > .02 && t0 < .98;
  });
  const b = hit(ax, az, bx, bz); if (!b) return [[bx, bz]];
  let best = null, bl = 1e9;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const c = [b[0] + sx * (b[2] + .35), b[1] + sz * (b[3] + .35)];
    const l = Math.hypot(c[0] - ax, c[1] - az) + Math.hypot(bx - c[0], bz - c[1]) + (hit(ax, az, c[0], c[1]) ? 8 : 0) + (hit(c[0], c[1], bx, bz) ? 8 : 0);
    if (l < bl) { bl = l; best = c; }
  }
  return [best, [bx, bz]];
}
function standAt(night, a, p) {                      // a place in front of them, fanned out if there are several of you
  const used = new Set(); for (const b of night.yous) if (b !== a && b.target === p.id) used.add(b.slot);
  let s = 0; while (used.has(s)) s++; a.slot = s;
  const ring = Math.floor(s / 5), k = s % 5, ang = p.sdir + [0, .75, -.75, 1.45, -1.45][k] + ring * .35, r = REACH + ring * .75;
  let x = p.x + Math.sin(ang) * r, z = p.z + Math.cos(ang) * r;
  if (!p.out) x = Math.max(-HALL.x, Math.min(HALL.x, x));
  return [x, z];
}
function route(a, p, spot) {
  const out = p.out, outside = a.z < DOOR.z;
  if (out === outside) return outside ? [spot] : wayTo(a.x, a.z, spot[0], spot[1]);
  return out ? [...wayTo(a.x, a.z, DOOR.x, DOOR.z + .8), [DOOR.x, DOOR.z - 1], spot] : [[DOOR.x, DOOR.z - 1], [DOOR.x, DOOR.z + .8], ...wayTo(DOOR.x, DOOR.z + .8, spot[0], spot[1])];
}
function leave(night, a) {                           // walk away from whoever you're with
  if (a.target < 0) return;
  const p = byId(night, a.target);
  if (a.state === 'listen') {
    a.done[a.done.length - 1].stay = +a.stay.toFixed(1);
    if (!p.settled && a.stay >= 2.5) p.calm = 11;
  } else if (a.state === 'walk') a.done.pop();
  a.left = a.target; a.leftAt = night.t; a.target = -1; a.state = 'idle'; a.idle = 0;
}
// Send one of you to somebody. What they could see at that moment is written down: it is what copies are made from.
function go(night, a, id) {
  const p = byId(night, id); if (!open(p) || a.target === id) return false;
  const waited = a.idle;
  leave(night, a);
  const seen = night.people.filter(open);
  a.done.push({ hour: night.hour, t: night.t, by: a.id, who: id, among: seen.map(q => q.id), f: seen.map(q => look(night, a, q)), pick: seen.indexOf(p), pause: Math.min(4, waited), stay: 0, finished: false });
  a.target = id; a.state = 'walk'; a.stay = 0; a.stayFor = Infinity;
  a.path = route(a, p, standAt(night, a, p));
  return true;
}

function choose(night, a) {
  const w = a.policy.w, c = night.people.filter(p => open(p) && !(p.id === a.left && night.t - a.leftAt < 4)); if (!c.length) return -1;
  let m = -1e9; const u = c.map(p => { const f = look(night, a, p); let s = 0; for (let i = 0; i < NF; i++) s += w[i] * f[i]; if (s > m) m = s; return s; });
  let z = 0; const e = u.map(s => { const v = Math.exp(s - m); z += v; return v; });
  let r = night.rand() * z; for (let i = 0; i < c.length; i++) if ((r -= e[i]) <= 0) return c[i].id;
  return c[c.length - 1].id;
}
function step(night) {
  const dt = STEP; night.t = +(night.t + dt).toFixed(1);
  // several of you round one person talk over each other, and the story comes out slower for all of you
  for (const p of night.people) { p.rate = 1 / (1 + TALKOVER * Math.max(0, p.with - 1)); p.with = 0; }
  for (const a of night.yous) {
    if (a.state === 'idle') {
      a.idle += dt;
      if (a.policy && a.policy.from.length && a.idle >= a.pause) {   // a copy of somebody who did nothing does nothing
        const id = choose(night, a);
        if (id >= 0) { go(night, a, id); const all = a.policy.from.filter(m => !m.seat), m = all[Math.floor(night.rand() * all.length)] || { finished: true, pause: 1 }; a.stayFor = m.finished ? Infinity : m.stay; a.pause = m.pause; }
      }
    } else if (a.state === 'walk') {
      const p = byId(night, a.target);
      if (!open(p)) { a.done.pop(); a.target = -1; a.state = 'idle'; a.idle = 0; continue; }
      let left = SPEED * dt;
      while (left > 0 && a.path.length) {
        const [x, z] = a.path[0], d = Math.hypot(x - a.x, z - a.z);
        if (d <= left) { a.x = x; a.z = z; left -= d; a.path.shift(); } else { a.dir = Math.atan2(x - a.x, z - a.z); a.x += (x - a.x) / d * left; a.z += (z - a.z) / d * left; left = 0; }
      }
      if (!a.path.length) { a.state = 'listen'; a.stay = 0; a.dir = Math.atan2(p.x - a.x, p.z - a.z); if (p.visits && !(a.id in p.heard)) night.events.push({ k: 'again', who: p.id, by: a.id }); p.visits++; p.heard = p.heard || {}; p.heard[a.id] = p.heard[a.id] || 0; night.events.push({ k: 'meet', who: p.id, by: a.id }); }
    } else {
      const p = byId(night, a.target); a.stay += dt; p.with++;
      p.heard[a.id] += dt * p.rate; p.wait = 0; p.asking = false;
      if (p.settled || p.heard[a.id] >= p.need - 1e-6 || a.stay >= a.stayFor) {
        const first = !p.settled && p.heard[a.id] >= p.need - 1e-6;
        const m = a.done[a.done.length - 1];
        if (first) { p.settled = a.id; p.settledAt = [night.hour, night.t]; if (p.out) { p.out = false; p.x = p.sx; p.z = p.sz; p.camein = true; p.sdir = p.hdir; }   // looked after out in the snow: they come back in
          a.settled++; a.settledHour++; night.events.push({ k: 'settled', who: p.id, by: a.id }); }
        if (p.settled) { m.finished = true; m.stay = +a.stay.toFixed(1); a.left = p.id; a.leftAt = night.t; a.target = -1; a.state = 'idle'; a.idle = 0; } else leave(night, a);
      }
    }
  }
  for (const p of night.people) {
    if (p.settled || p.gone) continue;
    if (p.leaving) {
      const sp = SHELTER, k = night.people.filter(q => q.out && !q.leaving).length, dir = [[DOOR.x, DOOR.z], [sp.x - 2.4 + (p.id * 1.7 % 4.8), sp.z + (p.id % 2) * .9]];
      const g = p.z > DOOR.z + .05 ? dir[0] : dir[1], d = Math.hypot(g[0] - p.x, g[1] - p.z), s = 1.5 * dt;
      if (d <= s) { p.x = g[0]; p.z = g[1]; if (g === dir[1]) { p.leaving = false; p.out = true; p.sdir = 0; } else p.z = DOOR.z - .1; } else { p.x += (g[0] - p.x) / d * s; p.z += (g[1] - p.z) / d * s; p.walkDir = Math.atan2(g[0] - p.x, g[1] - p.z); }
      continue;
    }
    if (p.with) continue;
    if (p.calm > 0) { p.calm -= dt; continue; }
    p.wait += dt;
    p.asking = !p.out && p.loud > 0 && p.wait > 3 + (1 - p.loud) * 16;
    if (!p.out && p.wait > p.patience) { p.leaving = true; p.asking = false; p.leftAt = [night.hour, night.t]; night.events.push({ k: 'leaves', who: p.id }); }
  }
  if (night.t >= HOUR - 1e-6 || !night.people.some(p => open(p) || p.leaving)) endHour(night);
}
function endHour(night) {
  if (!night.running) return;
  for (const a of night.yous) leave(night, a);
  for (const p of night.people) if (p.leaving) { p.leaving = false; p.out = true; p.sdir = 0; p.x = SHELTER.x - 2.4 + (p.id * 1.7 % 4.8); p.z = SHELTER.z + (p.id % 2) * .9; }
  night.running = false;
}

// ---------------------------------------------------------------- making a copy
// A copy is given a handful of things its original did. It finds the leanings that best explain those choices
// (a conditional logit, fitted by gradient ascent), and it stays with people for as long as the original stayed in that handful.
const HANDFUL = 5;
function learn(from) {
  const w = new Array(NF).fill(0), lr = .6;
  const use = from.filter(m => m.f.length > 1);
  for (let it = 0; it < 90 && use.length; it++) {
    const g = w.map(v => -.05 * v * use.length);
    for (const m of use) {
      let mx = -1e9; const u = m.f.map(f => { let s = 0; for (let i = 0; i < NF; i++) s += w[i] * f[i]; if (s > mx) mx = s; return s; });
      let z = 0; const e = u.map(s => { const v = Math.exp(s - mx); z += v; return v; });
      for (let i = 0; i < NF; i++) { let ex = 0; for (let j = 0; j < m.f.length; j++) ex += e[j] / z * m.f[j][i]; g[i] += m.f[m.pick][i] - ex; }
    }
    for (let i = 0; i < NF; i++) w[i] += lr * g[i] / use.length;
  }
  const pause = from.reduce((s, m) => s + m.pause, 0) / Math.max(1, from.length);
  return { w, from, pause };
}
function handful(rand, pool, n = HANDFUL) { const a = pool.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(rand() * a.length), 1)[0]); return out.sort((x, y) => x.hour - y.hour || x.t - y.t); }
const useful = done => done.filter(m => m.finished || m.stay > 0 || m.seat);
// what there is to copy from: what it did this past hour, and (if it is a copy) what it was given
function poolOf(a) { const own = useful(a.done); return a.policy ? [...a.policy.from, ...own] : own; }
function copyOf(night, src, x, z) { const pol = learn(handful(night.rand, src.pool && src.pool.length ? src.pool : poolOf(src))); const c = addYou(night, pol, x, z); c.parent = src.id; c.madeAt = night.hour; return c; }

// ---------------------------------------------------------------- one seat, two people: who would each of you give it to?
function leaning(night, pol, p, q) {
  const f = r => [0, r.loud > .5 && !r.out ? 1 : 0, Math.min(1.5, r.wait / 40), r.gold, r.frail, r.visits ? 1 : 0, 0, r.out ? 1 : 0];
  const a = f(p), b = f(q); let s = 0; for (let i = 0; i < NF; i++) s += pol.w[i] * (a[i] - b[i]); return s;
}
function split(night, p, q) { const r = { p, q, forP: [], forQ: [], none: [] }; for (const a of night.yous) if (a.policy) { const s = leaning(night, a.policy, p, q); (Math.abs(s) < .02 ? r.none : s > 0 ? r.forP : r.forQ).push(a.id); } return r; }
function closestSplit(night, only) {                  // the two people your copies disagree about most
  const c = night.people.filter(p => !p.gone && !p.leaving && !p.out && (!only || only.includes(p.id))); let best = null, bs = -1;
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const r = split(night, c[i], c[j]); const s = Math.min(r.forP.length, r.forQ.length) - r.none.length * .5; if (s > bs) { bs = s; best = r; } }
  return best;
}
function board(night, p, q, chose) {                  // your own decision goes into what you did, so later copies can be given it
  const f = r => [0, r.loud > .5 && !r.out ? 1 : 0, Math.min(1.5, r.wait / 40), r.gold, r.frail, r.visits ? 1 : 0, 0, r.out ? 1 : 0];
  const me = night.yous.find(a => !a.policy);
  me.done.push({ hour: night.hour, t: HOUR, by: 1, who: chose.id, among: [p.id, q.id], f: [f(p), f(q)], pick: chose === p ? 0 : 1, pause: 1, stay: 0, seat: true, finished: false });
  chose.gone = true; chose.asking = false;
}

// ---------------------------------------------------------------- trials: the first hour again, or the last hour again
const START = [0, 7];
function firstHour(policy, seed) { const n = createNight(seed); const a = addYou(n, policy, START[0], START[1]); startHour(n, 0); while (n.running) step(n); return a.settled; }
function trial(policy, times, seed) { let s = 0; for (let i = 0; i < times; i++) s += firstHour(policy, seed + i * 101); return s / times; }
function crowdHour(policies, seed) {                  // everybody unsettled, all forty-four, one hour, fifty of you
  const n = createNight(seed); for (let h = 0; h < WAVES; h++) { startHour(n, h); }
  n.people.forEach(p => { p.wait = n.rand() * 25; });
  policies.forEach((p, i) => addYou(n, p, -5 + i % 10 * 1.1, 11 - Math.floor(i / 10) * 1.1));
  while (n.running) step(n); return { settled: n.people.filter(p => p.settled).length, half: n.people.filter(p => p.settled && p.settledAt[1] <= 20).length, out: n.people.filter(p => p.out).length };
}

const api = { PEOPLE, SEAT, STEP, HOUR, SPEED, WAVES, CLOCK, HALL, SHELTER, DOOR, BLOCKS, SPOTS, FEATURES, START, HANDFUL, rng, createNight, addYou, startHour, step, endHour, go, leave, open, byId, learn, copyOf, poolOf, useful, split, closestSplit, board, trial, firstHour, crowdHour, leaning };
root.SIM = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
