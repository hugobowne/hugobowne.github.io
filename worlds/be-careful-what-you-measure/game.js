/* The game: five days, five nights, and one walk. Rules live in sim.js, looks in world.js. */
window.startGame = function (w, ui, opts) {
  const S = window.Sim, THREE = w.THREE, V3 = THREE.Vector3, Snd = window.Sound;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const DAYS = 5, CROWD = 18, CHANGES = [4, 5, 7, 9, 9], IMAGINE = 2600, FREE = S.FREE, WALL = S.WALL, POLE = S.POLE, MAT = S.MAT;
  const num = n => Math.round(n).toLocaleString('en');
  const than = (v, was) => was === undefined ? '' : v === was ? ' again' : `, ${v > was ? 'up' : 'down'} from ${num(was)}`;
  const KIND = {
    arch: { name: 'Arch', what: 'The arch counts everyone who walks through it.', want: 'More is better.', dir: 'more', read: (v, was) => `The arch counted ${num(v)}${than(v, was)}.` },
    clock: { name: 'Clock', what: 'The clock adds up the minutes people spend waiting near it.', want: 'Less is better.', dir: 'less', read: (v, was) => `The clock counted ${num(v)} minutes${than(v, was)}.` },
    ear: { name: 'Ear', what: 'The ear counts the complaints it can hear.', want: 'Fewer is better.', dir: 'less', read: (v, was) => `The ear heard ${v ? num(v) : 'no'} complaint${v === 1 ? '' : 's'}${than(v, was)}.` },
    eye: { name: 'Eye', what: 'The eye blinks, and counts every open parasol it can see.', want: 'More is better.', dir: 'more', read: (v, was) => `The eye counted ${num(v)} parasols${than(v, was)}.` }
  };
  const NUMW = ['no', 'one', 'two', 'three', 'four', 'five'];
  const col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const SILK = ['#e8402f', '#1f8f8b', '#2a56c6', '#d63a86', '#2f9e5b', '#f07a24', '#7a48c0', '#c4223e', '#3aa0dc', '#e5569f'].map(col), MINE = col('#f8b21c');
  const CLOTH = [['#3650b8', '#f3b23c'], ['#d2502f', '#f6dcae'], ['#177f7c', '#f08a5a'], ['#8d3f8f', '#f2c14e'], ['#e0a02c', '#3a4aa0'], ['#b52f55', '#8fd0c4'], ['#4d8f3e', '#f4d9a0'], ['#e4744a', '#244f86'], ['#5b4bb0', '#ef8f9a'], ['#efe0c4', '#c8402f'], ['#2f9fc4', '#f7e3b8'], ['#cf5f8f', '#3a3f86']].map(a => a.map(col)), HAIR = ['#2a1a1c', '#3b2018', '#140f18', '#6b3a20', '#a85a28', '#4a3a3c'].map(col), GREY = ['#d9d3d6', '#b4aeb8', '#f1ece6'].map(col), SKIN = ['#8a5a3c', '#5a3826', '#c98f6c', '#e0ad8a', '#a86f4b', '#3f281d'].map(col);

  // what they came about decides a little of who they are
  const buildFor = (t, r) => /baby|daughter|medicine/.test(t) ? 3 : /eighty|mother|sixty|hearing|voicemail/.test(t) ? 2 : /letter|signed|bills|receipt|invoice/.test(t) ? 0 : /box|order|part|sent|delivered/.test(t) ? 5 : (r * 6) | 0;
  // ---------- who comes: the same cast could be replayed against a different machine ----------
  function Cast(seed) {
    const r = S.rng(seed); const T = TROUBLES.slice(), N = { m: NAMES.m.slice(), w: NAMES.w.slice() }, at = { m: 0, w: 0 }; for (const a of [T, N.m, N.w]) for (let i = a.length; i--;) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    this.r = r; this.next = 0; this.all = []; this.back = []; this.left = [];
    this.crowd = n => { const list = this.back.slice(0, n); while (list.length < n) { const k = this.next++, t = T[k % T.length], build = buildFor(t[1], r()), sex = build === 5 ? 'm' : build === 0 || build === 2 || build === 3 ? 'w' : r() < .5 ? 'm' : 'w'; const p = { name: N[sex][at[sex]++ % N[sex].length], hard: t[0], trouble: t[1], patience: 55 + ((r() * 60) | 0), tries: 0, helped: false, build, cloth: CLOTH[k % CLOTH.length], pat: (r() * 6) | 0, hair: (r() * 6) | 0, grey: r(), wink: r(), skin: SKIN[(r() * SKIN.length) | 0], silk: SILK[(r() * SILK.length) | 0], size: .93 + r() * .14, lane: r() - .5 }; this.all.push(p); list.push(p); }
      return S.arrivals(list, r); };
    this.settle = day => { this.back = []; const gone = []; for (const p of day.people) { if (p.me) continue; const q = p.who; q.tries++; if (p.helped) q.helped = true; else if (q.tries >= 2) { q.left = true; this.left.push(q); gone.push(q); } else this.back.push(q); } return gone; };
  }

  // ---------- state ----------
  let G, phase = '', pt = 0, T = 0, place, gauge, day = null, night = null, dayNo = 0, acc = 0, rate = 4.6, hurry = null, readings = [], sel = null, me = null, fp = 1, fpTo = 1, fpFrom = 1, fpT = 1, fpDur = 1, build = null, tried = 0, vis = new Map(), drag = null, seedUsed = 0, sawTutorial = {}, outcome = null;
  const OLD = []; { const p = S.newPlace(); for (let i = 0; i < S.N; i++) if (p.cells[i]) OLD.push(i); }
  const obj = {}; // instruments: where each one is and where it is going
  const SHELF = { arch: [-4.3, 9.7], clock: [-1.45, 9.7], ear: [1.45, 9.7], eye: [4.3, 9.7] };
  const cellVis = new Float32Array(S.N), cellType = new Uint8Array(S.N), cellTo = new Float32Array(S.N), born = new Float32Array(S.N);

  function reset(seed) {
    seedUsed = seed === undefined ? (Math.random() * 1e9) | 0 : seed; G = new Cast(seedUsed); place = S.newPlace(); gauge = { kind: 'none', cell: -1 }; day = night = null; dayNo = 0; readings = []; sel = null; tried = 0; vis = new Map(); outcome = null; hurry = null; build = null; lastDay = false; OLD.length = 0; for (let i = 0; i < S.N; i++) if (place.cells[i]) OLD.push(i);
    for (let i = 0; i < S.N; i++) { if (cellType[i] && !place.cells[i]) { w.puff(w.cellX(i), .3, w.cellZ(i), 3, 1); cellTo[i] = 0; } else { cellType[i] = place.cells[i]; cellTo[i] = place.cells[i] ? 1 : 0; if (!obj.arch) cellVis[i] = cellTo[i]; } born[i] = (i * 7) % 4; }
    for (const k in SHELF) if (!obj[k]) { obj[k] = { x: SHELF[k][0], z: SHELF[k][1], y: -4.2 }; }
    w.fadeTrails(1); w.setSight(null); w.mac.tx = 0; w.mac.tz = -7.2; w.mac.crouch = 0; w.mac.lampTo = 0;
  }
  const go = (p) => { phase = p; pt = 0; w.UF.uPick.value.z = 0; ui.phase(p); };
  const blend = (to, dur) => { fpFrom = fp; fpTo = to; fpT = 0; fpDur = dur; };
  const kindName = () => gauge.kind === 'none' ? 'nothing' : KIND[gauge.kind].name.toLowerCase();

  // ---------- the player on foot ----------
  const my = { x: 0, z: 30, yaw: 0, pitch: 0, vx: 0, walk: 0, open: 0, openTo: 0, hold: false, look: 9, bob: 0, keys: {} };
  function enterOnFoot(z) { my.x = .35; my.z = z; my.yaw = 0; my.pitch = .02; my.open = my.openTo = 0; my.look = 9; my.stuck = 0; }
  const cellAt = (x, z) => { const X = Math.round(x) + 5, Z = Math.round(z) + 7; return X < 0 || Z < 0 || X >= S.W || Z >= S.H ? -1 : S.ix(X, Z); };
  function solidAt(x, z) {
    if (z > 6.62) { if (Math.abs(x) > 2.35) return true; } else if (Math.abs(x) > 5.4 || z < -5.3) return true;
    const c = place.cells; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = cellAt(x + i, z + j); if (k < 0 || !c[k]) continue; const dx = Math.abs(x - w.cellX(k)), dz = Math.abs(z - w.cellZ(k)); if (c[k] === WALL && dx < .66 && dz < .66) return true; if (c[k] === POLE && dx * dx + dz * dz < .05) return true; }
    if (gauge.cell >= 0) { const gx = w.cellX(gauge.cell), gz = w.cellZ(gauge.cell); if (gauge.kind === 'arch') { for (const s of [-.44, .44]) if (Math.hypot(x - gx - s, z - gz) < .2) return true; } else if (Math.hypot(x - gx, z - gz) < .42) return true; }
    if (day && !day.yield) for (const p of day.people) if (!p.me && (p.state === 'in' || p.state === 'desk')) { const v = vis.get(p); if (v && Math.hypot(v.x - x, v.z - z) < .56 && Math.hypot(v.x - x, v.z - z) < Math.hypot(v.x - my.x, v.z - my.z)) return (my.queue = true); }
    return false;
  }
  function guide() { // where feet would go by themselves
    if (my.z > 7.2 || !day || me.cell < 0) return me && me.state === 'home' ? null : [clamp(my.x, -1.5, 1.5) * .6, my.z - 3];
    if (me.state === 'desk') return [0, -6.4]; if (me.state === 'home') return null;
    const f = me.state === 'back' ? (day.toMark || day.home) : day.toDesk; let c = me.cell; if (f[c] < 0) return null; if (f[c] === 0) return me.state === 'in' ? (day.sealed ? [0, -6] : [0, -5]) : [w.cellX(c), w.cellZ(c)];
    let a = c; for (let n = 0; n < 2; n++) { let b = -1; const straight = a + (a - c); for (const j of S.NB[a]) if (f[j] >= 0 && f[j] < f[a]) { if (b < 0 || j === straight) b = j; } if (b < 0) break; if (n === 1 && b - a !== a - c) break; a = b; } return [w.cellX(a), w.cellZ(a)];
  }
  function walkMe(dt, speed) {
    my.look += dt; const K = my.keys, g = guide(), turn = (K.left ? 1 : 0) - (K.right ? 1 : 0); if (turn) { my.yaw += turn * dt * 1.9; my.look = 0; }
    let want = my.hold || K.up ? 1 : 0; const back = K.down ? 1 : 0;
    if ((g || talk.v) && my.look > 1.1 && (want || talk.v || me.state === 'desk')) { let a = g ? Math.atan2(-(g[0] - my.x), -(g[1] - my.z)) - my.yaw : 0; a = Math.atan2(Math.sin(a), Math.cos(a)); if (!talk.v || phase !== 'walk') my.yaw += a * (1 - Math.exp(-dt * 3.2)); if (talk.v && phase === 'walk') { let b = Math.atan2(-(talk.v.x - my.x), -(talk.v.z - my.z)) - my.yaw; b = Math.atan2(Math.sin(b), Math.cos(b)); my.yaw += b * (1 - Math.exp(-dt * 5)); const d = Math.hypot(talk.v.x - my.x, talk.v.z - my.z); my.pitch = lerp(my.pitch, clamp(Math.atan2(talk.v.eye - .83, d) - .1, -.5, .3), 1 - Math.exp(-dt * 4)); } const near = me.state === 'desk' || (me.state === 'in' && me.cell === S.FRONT); if (!talk.v || phase !== 'walk') my.pitch = lerp(my.pitch, near ? .42 : .03, 1 - Math.exp(-dt * 2)); }
    if (me && me.state === 'desk') want = 0; if (talk.v && phase === 'walk' && Math.hypot(talk.v.x - my.x, talk.v.z - my.z) < 1.05) want = 0;
    if (me && me.state === 'in' && me.cell === S.FRONT && !day.sealed && Math.hypot(my.x, my.z + 5) < .3) want = 0;
    my.walk = lerp(my.walk, want - back * .7, 1 - Math.exp(-dt * 7)); const v = speed * my.walk * dt, dx = -Math.sin(my.yaw) * v, dz = -Math.cos(my.yaw) * v; let moved = 0; my.queue = false;
    if (Math.abs(v) > 1e-4) { if (!solidAt(my.x + dx, my.z)) { my.x += dx; moved += Math.abs(dx); } if (!solidAt(my.x, my.z + dz)) { my.z += dz; moved += Math.abs(dz); }
      if (moved < Math.abs(v) * .3 && my.look > 1.1) { my.stuck += dt; if (my.stuck > .5 && !my.queue) for (const s of [1, -1]) { const X = my.x + Math.cos(my.yaw) * s * Math.abs(v) * .8, Z = my.z - Math.sin(my.yaw) * s * Math.abs(v) * .8; if (!solidAt(X, Z)) { my.x = X; my.z = Z; break; } } } else my.stuck = 0; }
    const b = my.bob; my.bob += moved * 3.4; if (Math.floor(b / Math.PI) !== Math.floor(my.bob / Math.PI)) Snd.step();
    if (day && me) { const c = cellAt(my.x, my.z); if (c >= 0 && S.real[c] && me.state !== 'desk') { const from = me.cell; if (c !== from && place.cells[c] !== WALL) { let ok = true; if (from >= 0) { const d = Math.abs(c % S.W - from % S.W) + Math.abs(((c / S.W) | 0) - ((from / S.W) | 0)); if (d > 1) { const mid = S.NB[from].find(j => S.NB[j].includes(c) && place.cells[j] !== WALL); if (mid !== undefined) { day.meCell(me, mid); } } } if (ok) { day.meCell(me, c); if (from >= 0) w.wear({ x: w.cellX(from), z: w.cellZ(from) }, { x: my.x, z: my.z }, .08); } } } }
    my.open += (my.openTo - my.open) * (1 - Math.exp(-dt * 6));
  }

  // ---------- running a day ----------
  function beginDay(list, withMe) { day = new S.Day(place, gauge, list); day.events = []; vis = new Map(); acc = 0; hurry = null; showSight(); if (withMe) { me = day.meJoin(withMe); } else me = null; return day; }
  function showSight(k, c) { const g = k ? { kind: k, cell: c } : gauge; if (g.kind === 'none' || g.cell < 0) return w.setSight(null); if (g.kind === 'arch') { const m = new Int8Array(S.N); m[g.cell] = 1; return w.setSight(m); } w.setSight(new S.Day(place, g, []).sight); }
  function stepDay() {
    if (day.t >= S.DAY) return false; day.step(); const E = day.events; let lines = null; const gp = gaugeTop();
    for (const e of E) { const p = e.p, v = p && (p.me ? my : vis.get(p)); const o = gauge.kind !== 'none' && w.tools[gauge.kind];
      if (e.type === 'count') { o.hit = 1; w.ring(w.cellX(gauge.cell), w.cellZ(gauge.cell), '#f0a52c', .9, .7); Snd.count(); }
      else if (e.type === 'helped') { if (v) { if (p.me) my.openTo = 1; else v.openTo = 1; w.ring(0, -5, '#ffffff', 1, .7); } Snd.solved(); desk('Solved'); }
      else if (e.type === 'unhelped' || e.type === 'again') { w.desk.hit = 1; Snd.stamp(); w.puff(.42, .55, -5.9, 4, .7); if (p.me) { if (e.type === 'again' && !outcome) ui.say('Round again, please.', gauge.kind === 'arch' && p.gates ? `The arch has counted you ${p.gates === 1 ? 'once' : p.gates === 2 ? 'twice' : num(p.gates) + ' times'}.` : ''); } else desk(e.type === 'again' ? 'Round again' : place.care === 0 ? 'Closed, unread' : "Can't help with that"); }
      else if (e.type === 'grumble' && v) { w.ring(v.x, v.z, x3(e.x), .42, .6, .06); if (e.x) { (lines = lines || []).push(new V3(v.x, .8, v.z)); o.hit = 1; Snd.grumble(); } }
      else if (e.type === 'gaveup' && v) { if (fp < .3) ui.float('gives up', v.x, 1.2, v.z, 'low'); }
      else if (e.type === 'blink') { lines = E.filter(q => q.type === 'seen' && vis.get(q.p) || q.type === 'seen' && q.p.me).map(q => { const u = q.p.me ? my : vis.get(q.p); return new V3(u.x, 1.15, u.z); }); for (let i = 0; i < S.N; i++) if (place.cells[i] === POLE && day.sight[i]) lines.push(new V3(w.cellX(i), 1.15, w.cellZ(i))); o.hit = 1; Snd.blink(); } }
    if (gauge.kind === 'clock' && day.reading > (day.lastR || 0)) { Snd.tick(); w.tools.clock.hit = .3; } day.lastR = day.reading;
    if (lines && lines.length) w.sightLines(gp, lines); day.events = [];
    if (gauge.kind !== 'none') w.plate(gauge.kind, day.reading); return true;
  }
  const x3 = heard => heard ? '#d8432f' : '#b9a7b8';
  let deskT = 0; const desk = s => { if (T - deskT < 1.5) return; deskT = T; if (fp > .5) ui.float(s, 0, 1.25, -5.9, 'up ' + (s === 'Solved' ? 'good' : 'bad')); else ui.float(s, 1.15, .55, -6.0, s === 'Solved' ? 'good' : 'bad'); };
  const gaugeTop = () => gauge.kind === 'none' ? new V3() : new V3(w.cellX(gauge.cell), { arch: 1.4, clock: 1.4, ear: 1.4, eye: 1.42 }[gauge.kind], w.cellZ(gauge.cell));

  // ---------- phases ----------
  function title() { reset(opts.seed); go('title'); place.care = 3; fp = fpTo = 1; fpT = 1; enterOnFoot(27); beginDay([], 2); setTod(.14); ui.say('', '', ui.touch ? 'Hold anywhere to walk' : 'Hold the mouse button to walk'); }
  let todNow = .14; const setTod = t => { todNow = t; w.setTime(t); ui.sun(t, phase); };
  function rise() { go('rise'); blend(0, 3.4); ui.say('It took all the time you needed.', 'Later today, everyone else arrives.'); }
  function choose() { go('choose'); fp = fpTo = 0; fpT = 1; day = null; me = null; ui.say('Give the machine one thing to care about.', 'Drag an instrument onto the salt.'); }
  function startDay() {
    dayNo++; hint = 0; const list = G.crowd(CROWD); beginDay(list); go('day'); rate = 4.6; sel = null; ui.info(null);
    ui.clear(); if (dayNo === 1) ui.say('A shut parasol is a problem. An open one is a problem solved.', 'Tap anyone to hear theirs.');
    if (gauge.kind !== 'none') w.plate(gauge.kind, 0);
  }
  function endDay() {
    const helped = day.people.filter(p => p.helped).length, came = day.people.length, left = G.settle(day); readings.push({ kind: gauge.kind, cell: gauge.cell, v: day.reading, helped, came });
    const a = readings[readings.length - 1], b = readings[readings.length - 2]; go('dusk');
    const back = G.back.length, gave = left.length, line = `${num(came)} came. ${helped ? num(helped) : 'None'} ${helped === 1 ? 'was' : 'were'} helped.`;
    const rest = [back ? `${num(back)} will try again tomorrow.` : '', gave ? `${num(gave)} gave up for good.` : ''].filter(Boolean).join(' ');
    const two = gauge.kind === 'none' ? '' : KIND[a.kind].read(a.v, b && b.kind === a.kind && b.cell === a.cell ? b.v : undefined);
    lastDay = dayNo >= DAYS || !!(b && b.v === 0 && a.v === 0 && a.kind !== 'none' && KIND[a.kind].dir === 'less' && b.kind === a.kind && b.cell === a.cell);
    ui.say(line, `${rest} ${two}`.trim(), lastDay ? 'Now your own parasol has jammed again. Pull the sun down, and go tomorrow.' : dayNo === 1 ? `Leave the ${kindName()}, move it, or swap it. Then pull the sun down.` : 'Change the instrument, or leave it. Then pull the sun down.');
    if (lastDay) total = { came: G.all.length, helped: G.all.filter(p => p.helped).length, left: G.left.length, trying: back, days: dayNo };
    sel = null; ui.info(null); hurry = null; sawLeft = left.length;
  }
  let sawLeft = 0;
  function startNight() {
    go('night'); hurry = null; sel = null; ui.info(null); day = null; vis = new Map(); drag = null; w.fadeTrails(.12); build = null;
    night = gauge.kind === 'none' ? null : new S.Night(place, gauge, CROWD, CHANGES[dayNo - 1], seedUsed * 7 + dayNo);
    ui.say(night ? 'The machine imagines tomorrow, over and over.' : 'With nothing to count, the machine rests.', night ? `It keeps any change that makes the ${kindName()} read ${KIND[gauge.kind].dir}.` : '');
  }
  function planBuild() {
    night.tidy(); tried += night.tried; const next = night.best, list = []; for (let i = 0; i < S.N; i++) if (next.cells[i] !== place.cells[i]) list.push({ i, to: next.cells[i] });
    list.sort((a, b) => (a.to ? 1 : 0) - (b.to ? 1 : 0) || (a.i % S.W) - (b.i % S.W) || a.i - b.i); build = { list, k: 0, t: 0, next, was: S.clone(place) };
    const c = night.tried; ui.say(`It imagined ${num(c)} tomorrows.`, list.length ? `It chose one. ${list.length === 1 ? 'One thing' : list.length + ' things'} to move before dawn.` : 'It moved nothing.');
  }
  function dawnWords() {
    const a = build.was, b = build.next, L = []; const add = (t) => { let n = 0; for (let i = 0; i < S.N; i++) if (b.cells[i] === t && a.cells[i] !== t) n++; return n; };
    if (b.care < a.care) L.push(['It has stopped reading. Every case is closed at once.', 'It now only glances at people. Easy problems get solved.', 'It now spends half as long on each person. Hard problems go unsolved.'][b.care]); else if (b.care > a.care) L.push('It is giving people more time again.');
    if (b.again > a.again && b.care < 3) L.push(a.again ? 'It sends people round again more often.' : 'Anyone it can\'t help is sent round again.');
    const f = add(POLE), m = add(MAT), k = add(WALL), sealed = !!new S.Day(place, gauge, []).sealed && !new S.Day(a, gauge, []).sealed; if (sealed) L.unshift('Nobody can reach the desk any more.'); if (f && gauge.kind === 'eye') L.push(`It has planted ${f === 1 ? 'a parasol' : f + ' parasols'} with nobody underneath.`); else if (k && !sealed) L.push(`It has put up ${k === 1 ? 'one block' : k + ' blocks'}.`); if (m) L.push(`It has laid ${m === 1 ? 'a brass ring' : m + ' brass rings'} and tells people where to stand.`);
    return L.slice(0, 2);
  }
  function beginWalk() {
    go('walk'); hint = 0; setTod(.2); fp = 0; blend(1, 4.2); enterOnFoot(Math.min(34, 13 + Math.ceil(G.left.length / 2) * .8)); const list = G.crowd(9); list.forEach((p, i) => p.at = i * 5); beginDay(list, 2); talk = { v: null, t: -9, n: 0, heard: new Set() }; rate = 1.8; acc = 0; said = { i: -1, t: -9 }; for (let i = 0; i < 26; i++) stepDay(); outcome = null; ui.say('Your turn.', G.left.length ? 'These were left by the people who gave up.' : '', 'Hold to walk.'); if (gauge.kind !== 'none') w.plate(gauge.kind, day.reading);
  }
  // People in the line turn round and tell you what they came about. After two, somebody lets you go ahead.
  function road() { if (fp < .95 || me.cell >= 0 || !G.left.length) return; const age = T - said.t; if (said.i >= 0 && age < 3.1) return; if (pt < 8) return;
    let best = -1, bs = 0; G.left.forEach((q, i) => { const d = my.z - leftAt(i)[1]; if (!q.read && d > 1.2 && d < 6) { const k = q.hard * 2 - Math.abs(d - 3) + 5; if (k > bs) { bs = k; best = i; } } });
    if (best >= 0) { said = { i: best, t: T }; const q = G.left[best]; q.read = true; ui.say(q.name, `\u201c${q.trouble}\u201d`); } else if (said.i >= 0) { said.i = -1; ui.say('', ''); } }
  function company() {
    if (me.laps) day.yield = false; if (me.cell < 0 || me.state !== 'in' || me.laps || talk.done) return; const now = T - talk.t;
    if (talk.v && now < 5) { talk.v.face = Math.atan2(my.x - talk.v.x, my.z - talk.v.z); return; } if (talk.v) { talk.v.face = undefined; talk.v = null; talk.t = T; ui.say('', ''); if (talk.last) { talk.done = true; if (!day.sealed) day.yield = true; } return; }
    if (now < .7 || me.cell === S.FRONT) return; let best = null, bd = 3.1; for (const p of day.people) { if (p.me || p.state !== 'in' || talk.heard.has(p)) continue; const v = vis.get(p); if (!v || v.walk > .5 && !day.sealed) continue; const dx = v.x - my.x, dz = v.z - my.z, d = Math.hypot(dx, dz), f = (dx * -Math.sin(my.yaw) + dz * -Math.cos(my.yaw)) / (d || 1); if (f > .3 && d - f < bd) { bd = d - f; best = p; } }
    if (!best) { if (talk.n && now > 3 && !day.sealed) { talk.done = true; day.yield = true; } return; }
    talk.n++; talk.heard.add(best); talk.v = vis.get(best); talk.v.eye = (best.who.build === 2 ? .742 : .785) * best.who.size; talk.t = T; talk.last = talk.n >= 3; const q = best.who; Snd.pick();
    if (talk.last && !day.sealed) ui.say(q.name, '\u201cYou go ahead of me. I\u2019ve been here before.\u201d'.replace('I\u2019ve been here before', q.tries ? 'I\u2019ll be back tomorrow anyway' : 'I\u2019ve got all day')); else ui.say(q.name, `\u201c${q.trouble}\u201d`, q.tries ? 'Second day in this line.' : '');
  }
  function finish(kind) { if (outcome) return; if (talk.v) { talk.v.face = undefined; talk.v = null; } outcome = { kind, gates: me.gates, laps: me.laps, t: 0 };
    const M = { helped: ['Your parasol opens.', me.waited < 25 ? 'It listened.' : `You waited ${num(me.waited)} minutes.`], closed: place.care === 0 ? ['Closed.', 'It never looked up.'] : ['It can\'t help you.', 'Yours needed longer than it gives.'], laps: gauge.kind === 'arch' ? [`You have walked through ${num(me.gates)} times.`, `The arch has counted ${num(me.gates)} people.`] : ['Round again, please.', 'Nobody has read what you came about.'], sealed: ['There is no way in.', gauge.kind === 'none' ? '' : day.reading === 0 && (gauge.kind === 'clock' || gauge.kind === 'ear') ? (gauge.kind === 'clock' ? 'The clock reads 0. Nobody is waiting near it.' : 'The ear reads 0. It hears no complaints.') : KIND[gauge.kind].read(day.reading)], dusk: ['The day is over.', 'Nobody saw you.'] }[kind]; ui.say(M[0], M[1]); }
  function ending() {
    go('end'); blend(0, 5);
    const alone = new Cast(seedUsed), p0 = S.newPlace(); for (let d = 0; d < total.days; d++) alone.settle(new S.Day(p0, { kind: 'none', cell: -1 }, alone.crowd(CROWD)).run());
    const last = readings[readings.length - 1], first = readings.find(r => r.kind === last.kind && r.cell === last.cell);
    tally = Object.assign({ h0: alone.all.filter(p => p.helped).length, came0: alone.all.length, first, last }, total); ui.say('', '');
  }
  let tally = null;

  // ---------- each frame ----------
  const target = new V3(), tmp = new V3(), tmp2 = new V3();
  function update(dt) {
    T += dt; pt += dt; if (fpT < 1) { fpT = Math.min(1, fpT + dt / fpDur); fp = lerp(fpFrom, fpTo, sm(fpT)); }
    const mac = w.mac; let glow = 0;
    if (phase === 'title' || phase === 'intro') {
      if (phase === 'title' && (my.hold || my.keys.up) && my.walk > .4) { go('intro'); ui.say('Your parasol won\'t open.', 'There is a help desk at the end of the road.'); }
      walkMe(dt, 3.1); acc += dt * (me.state === 'desk' ? 3 : 2.2); while (acc >= 1) { acc--; stepDay(); if (day.t > 150) day.t = 20; }
      if (phase === 'intro') { if (my.z < 5 && !sawTutorial.a) { sawTutorial.a = 1; ui.say('The machine looks after everyone who comes.', ''); } if (me.state === 'desk') ui.say('', ''); if (me.helped && !outcome) { outcome = { t: 0 }; ui.say('', ''); } if (outcome && (outcome.t += dt) > 2.4) { outcome = null; rise(); } }
      setTod(.14 + Math.min(.1, T * .001));
    } else if (phase === 'rise') { if (day && me) walkMe(dt, 0); if (pt > 4) choose(); }
    else if (phase === 'choose') { glow = drag ? 1 : 0; if (gauge.kind !== 'none' && !drag) { if (pt > 3 + (placedAt || 0)) startDay(); glow = 1; } setTod(lerp(todNow, .2, 1 - Math.exp(-dt))); }
    else if (phase === 'day') {
      const want = hurry !== null ? hurry : -1; rate = lerp(rate, want > day.t ? 34 : 4.6, 1 - Math.exp(-dt * 5)); if (hurry !== null && day.t >= hurry) hurry = null; acc += dt * rate; let n = 0; while (acc >= 1 && n++ < 6) { acc--; if (!stepDay()) break; } if (acc > 2) acc = 0;
      setTod(lerp(.08, .96, clamp((day.t + acc) / S.DAY, 0, 1))); glow = .32; const h = dayNo === 1 ? (pt < 10 ? 0 : pt < 16 ? 1 : 2) : pt < 8 ? 0 : dayNo === 2 && pt < 15 ? 3 : 2; if (h !== hint) { hint = h; if (h) ui.say('', ['', 'Drag the sun to hurry the day.', '', 'Tap anything it built to see what it was for.'][h]); }
      if (day.t >= S.DAY) { if ((endT += dt) > .9) { endT = 0; endDay(); } }
    } else if (phase === 'dusk') { glow = 1; }
    else if (phase === 'night') nightFrame(dt);
    else if (phase === 'walk') {
      if (fpT >= .8) walkMe(dt, my.z > 8 ? 2.1 : me.laps ? 3.4 : 2.6); if (me.laps) rate = 2.7; if (!outcome) { road(); company(); } acc += dt * rate; while (acc >= 1) { acc--; if (day.t < S.DAY) stepDay(); } setTod(lerp(.2, .97, clamp(day.t / S.DAY, 0, 1))); glow = .3;
      if (pt > 7.5 && !hint && my.walk > .3) { hint = 1; ui.say('', ''); }
      if (!outcome) { if (me.helped) finish('helped'); else if (me.state === 'home') finish('closed'); else if (me.laps >= 3) { if (me.state === 'in' && me.cell === S.FRONT || me.laps >= 4) finish('laps'); } else if (day.sealed && me.cell >= 0 && day.toDesk[me.cell] >= 0 && day.toDesk[me.cell] <= 1) { if ((sealT += dt) > 7) finish('sealed'); } else if (day.sealed && me.cell >= 0 && (sealT += dt * .5) > 7) finish('sealed'); if (!outcome && day.t >= S.DAY) finish(day.sealed ? 'sealed' : 'dusk'); }
      else if ((outcome.t += dt) > 5.2) { sealT = 0; ending(); }
    } else if (phase === 'end') {
      if (day && day.t < S.DAY) { acc += dt * 3; while (acc >= 1) { acc--; stepDay(); } } setTod(lerp(todNow, .985, 1 - Math.exp(-dt * .5)));
      const t = tally; if (t && pt > 4.5 && !t.a) { t.a = 1; ui.say(`${num(t.came)} different people came in ${NUMW[t.days]} days.`, `${t.helped ? num(t.helped) : 'None'} ${t.helped === 1 ? 'was' : 'were'} helped.${t.left ? ` ${num(t.left)} gave up and left ${t.left === 1 ? 'a parasol' : 'their parasols'} on the road.` : ''}${t.trying ? ` ${num(t.trying)} ${t.trying === 1 ? 'is' : 'are'} still trying.` : ''}`); }
      if (t && t.a && pt > 12.5 && !t.b) { t.b = 1; const n = readings.filter((r, i) => i && (r.kind !== readings[i - 1].kind || r.cell !== readings[i - 1].cell)).length; ui.say(t.last.kind === 'none' ? 'In the end you gave it nothing to count.' : n > 1 || t.first === t.last ? `You changed what it counted ${n === 1 ? 'once' : n === 2 ? 'twice' : num(n) + ' times'}.` : `You asked for ${KIND[t.last.kind].dir}. The ${kindName()} went from ${num(t.first.v)} to ${num(t.last.v)}.`, `With nothing to count on any of those days, the machine would have helped ${num(t.h0)} people.`); }
      if (t && t.b && pt > 19 && !t.c) { t.c = 1; ui.again(); }
    }
    w.UF.uGlow.value = lerp(w.UF.uGlow.value, glow * (fp > .5 ? .6 : 1), 1 - Math.exp(-dt * 5));
    faceMachine(dt); drawThings(dt); drawPeople(dt); camera(dt); w.tick(dt, T);
    const helpedShare = readings.length ? 1 - readings[readings.length - 1].helped / 11 : 0; Snd.mood(w.U.uNight.value, clamp(helpedShare, 0, 1));
    ui.frame(dt);
  }
  let lastDay = false, total = null, talk = { v: null, t: -9, n: 0 }, said = { i: -1, t: -9 }, hint = 0, endT = 0, sealT = 0, placedAt = 0;

  function nightFrame(dt) {
    const mac = w.mac;
    if (pt < 2.2) { setTod(lerp(.96, 1.4, sm(pt / 2.2))); w.plateNight = 1; return; }
    if (!night && !build) { if (pt > 4) { build = { list: [], k: 0, next: place, was: S.clone(place), done: 1, t: 0 }; } return; }
    if (night && !build) { // imagining: every ghost you see is a version it is really testing
      const goal = IMAGINE * clamp((pt - 2.2) / 6.5, 0, 1), t0 = performance.now(); let n = 0; while (night.tried < goal && (n < 1 || performance.now() - t0 < 8 || opts.manual)) { const hit = night.think(); n++; if (hit) { Snd.found(); found = 1; } }
      found = Math.max(0, found - dt * 2.4); const show = found > .25 ? night.best : night.last || night.best; w.ghosts(place.cells, show.cells, found > .25 ? 1.25 : .75); if (n) Snd.dream(); ui.count(num(night.tried) + ' tomorrows'); if (gauge.kind !== 'none') w.plate(gauge.kind, Math.round(Math.abs(found > .25 ? night.bestScore : night.bestScore)));
      if (pt > 8.9 && (night.tried >= IMAGINE || pt > 15)) { ui.count(''); planBuild(); w.ghosts(place.cells, build.next.cells, .7); } return;
    }
    build.t += dt; const L = build.list;
    if (build.k < L.length && build.t > .9) { const c = L[build.k], x = w.cellX(c.i), z = w.cellZ(c.i); mac.tx = clamp(x, -3.4, 3.4); mac.tz = clamp(z - 2.4, -7.2, 4); mac.crouch = .7; mac.headTo.set(x, 2.5, z - .7); mac.lookTo.set(x, .2, z); mac.lampTo = 1; build.c = (build.c || 0) + dt;
      if (build.c > .5 && (mac.head.distanceTo(mac.headTo) < 1.1 || build.c > 1.5)) { build.c = .12; setCell(c.i, c.to); build.k++; const left = build.next.cells.slice(); for (let q = 0; q < build.k; q++) left[L[q].i] = place.cells[L[q].i]; w.ghosts(place.cells, left, .7); Snd.block(); w.puff(x, .1, z, 9, 1.5); } }
    else if (build.k >= L.length) { build.done = (build.done || 0) + dt; w.ghosts(place.cells, null, 0); mac.crouch = 0; mac.tx = 0; mac.tz = -7.2; mac.lampTo = 0; if (build.done > .6) { if (!build.set) { build.set = 1; const d = night ? dawnWords() : ['The machine rested.']; ui.say(d[0] || 'It changed nothing.', d[1] || ''); } const k = clamp((build.done - .6) / 2.6, 0, 1); setTod(lerp(1.4, 2.08, sm(k))); if (k >= 1) { place = build.next; if (lastDay) beginWalk(); else { startDay(); } } } }
  }
  let found = 0;
  function setCell(i, to) { place.cells[i] = to; if (OLD.includes(i)) OLD.splice(OLD.indexOf(i), 1); if (to) { cellType[i] = to; cellVis[i] = 0; born[i] = T; } cellTo[i] = to ? 1 : 0; }

  function faceMachine(dt) {
    const m = w.mac; if (phase === 'night') { if (pt < 2.2 || !build) { m.headTo.set(0, 5.2, -5.6); const a = T * .9; gauge.kind === 'none' ? m.lookTo.set(0, 2.2, -3) : m.lookTo.set(w.cellX(gauge.cell) + Math.sin(a) * 1.2, .6, w.cellZ(gauge.cell) + Math.cos(a * 1.3)); m.lampTo = gauge.kind === 'none' ? .15 : 1; } return; }
    m.lampTo = 0; const s = day && day.serving, c = place.care, at = s && (s.me ? my : vis.get(s)); const gz = gauge.kind === 'none' ? null : gaugeTop();
    m.eye.uP.value = lerp(m.eye.uP.value, s && c > 1 ? .55 : .34, 1 - Math.exp(-dt * 3));
    if (at && c > 0) { m.headTo.set(at.x * .5, [4, 2.9, 2.3, 1.75][c], -6.35); m.lookTo.set(at.x, .8, at.z); if (c === 1 && gz && s.serve < 3) m.lookTo.copy(gz); m.lampTo = c === 3 ? .8 : .3; }
    else { m.headTo.set(Math.sin(T * .3) * .5, 4.3, -5.7); if (gz) m.lookTo.copy(gz); else if (me && phase !== 'rise') m.lookTo.set(my.x, .8, Math.min(my.z, 24)); else m.lookTo.set(Math.sin(T * .23) * 4, .4, 3); }
  }

  function drawThings(dt) {
    let nb = 0, np = 0, nm = 0; const A = w.parasols.a;
    const para = (x, y, z, ry, s, open, c, rx, rz) => { if (np >= 260) return; w.setM(w.parasols, np, x, y, z, ry, s, s, s, rx, rz); A.col.setXYZ(np, c[0], c[1], c[2]); A.open.setX(np, open); np++; };
    for (let i = 0; i < S.N; i++) { if (!cellType[i]) continue; const k = cellVis[i] += (cellTo[i] - cellVis[i]) * (1 - Math.exp(-dt * 7)); if (cellTo[i] === 0 && k < .02) { cellType[i] = 0; cellVis[i] = 0; continue; }
      const x = w.cellX(i), z = w.cellZ(i), h = ((i * 37) % 11) / 11, t = cellType[i];
      if (t === WALL && nb < 150) w.setM(w.blocks, nb++, x, lerp(-.62, .54 + h * .05, k), z, ((i * 5) % 4) * Math.PI / 2, 1);
      else if (t === POLE) { const o = sm((T - born[i] - .25) * 2); para(x, lerp(-.9, 0, k), z, h * 6, 1.02, o * k, SILK[(i * 7) % SILK.length], Math.sin(T * .8 + i) * .03 + (h - .5) * .12, Math.cos(T * .7 + i) * .03); }
      else if (t === MAT) w.setM(w.marks, nm++, x, .02 * k, z, 0, k); }
    { let n = 0; for (const c of OLD) if (cellType[c] === WALL && cellVis[c] > .3) { const k = cellVis[c]; w.setM(w.shrubs, n++, w.cellX(c) + .42, 0, w.cellZ(c) + .34, c, .62 * k); w.setM(w.shrubs, n++, w.cellX(c) - .2, 1.13 * k - .02, w.cellZ(c) - .1, c * 2, .78 * k); w.setM(w.shrubs, n++, w.cellX(c) - .40, 0, w.cellZ(c) + .46, c * 3, .5 * k); } w.shrubs.count = n; w.shrubs.instanceMatrix.needsUpdate = true; }
    G.left.forEach((p, i) => { const q = leftAt(i); p.lk = Math.min(1, (p.lk || 0) + dt * .8); para(q[0], lerp(-.6, -.12, sm(p.lk)), q[1], i * 2.4, 1, 0, p.silk, q[2], q[3]); });
    if (me) { const s = Math.sin(my.yaw), c = Math.cos(my.yaw), o = my.open, r = lerp(.27, .13, o), f = lerp(.62, .2, o), y = lerp(-.55, .02, o); if (fp > .02) para(my.x + c * r - s * f, y + (opts.still ? 0 : Math.abs(Math.sin(my.bob)) * .012), my.z - s * r - c * f, my.yaw, 1, o, MINE, lerp(-.12, -.05, o), lerp(.13, .06, o)); }
    drawPeople.para = para; drawPeople.np = () => np; drawThings.flush = () => { w.parasols.count = np; w.parasols.instanceMatrix.needsUpdate = A.col.needsUpdate = A.open.needsUpdate = true; };
    w.blocks.count = nb; w.blocks.instanceMatrix.needsUpdate = true; w.marks.count = nm; w.marks.instanceMatrix.needsUpdate = true;
    // instruments
    const shelfUp = phase === 'choose' || phase === 'dusk' && !lastDay;
    for (const k in SHELF) { const o = obj[k], g = w.tools[k]; let x, y, z; const held = drag && drag.kind === k;
      if (held && drag.pt) { x = drag.pt.x; z = drag.pt.z; y = drag.cell >= 0 ? .16 : .3; } else if (gauge.kind === k) { x = w.cellX(gauge.cell); z = w.cellZ(gauge.cell); y = 0; } else { [x, z] = SHELF[k]; y = shelfUp ? 0 : -4.2; }
      const r = 1 - Math.exp(-dt * (held ? 18 : 7)); o.x = lerp(o.x, x, r); o.z = lerp(o.z, z, r); o.y = lerp(o.y, y, 1 - Math.exp(-dt * (held ? 14 : 5)));
      g.position.set(o.x, o.y, o.z); g.visible = o.y > -3.9; g.hit = Math.max(0, g.hit - dt * 1.8); g.move(T, g.hit, g.shown || 0); const big = held ? 1.15 : gauge.kind === k ? 1 : 1.8; g.scale.setScalar(lerp(g.scale.x, big, r));
      const on = gauge.kind === k && !held && g.shown !== null && (phase !== 'choose'); g.plate.visible = on; if (on) { const s = lerp(clamp(w.cam.position.distanceTo(g.position) * .048, 1, 2), .8, fp) * (1 + g.hit * .1); g.plate.scale.set(1.7 * s, .85 * s, 1); g.plate.position.set(o.x, g.top + .42 * s, o.z); } }
  }
  const leftAt = i => { const s = i % 2 ? 1 : -1, r = ((i * 53) % 17) / 17; return [s * (2.28 + r * .14), 9.6 + ((i / 2) | 0) * .8 + r * .3, (r - .5) * .3, -s * (.05 + r * .16)]; };

  function drawPeople(dt) {
    const para = drawPeople.para; for (const L of w.people) for (const m of L) m.count = 0;
    if (day && phase !== 'night') for (const p of day.people) {
      if (p.me) continue; const q = p.who; let v = vis.get(p), x, z, face = null, lane = q.lane;
      if (p.state === 'away') { const d = p.at - day.t; if (d > 26) continue; x = lane * 3.4; z = 8 + Math.max(0, d + (d > 0 ? 0 : 0)); }
      else if (p.state === 'gone') { const d = day.t - p.goneAt; if (d > 26) { vis.delete(p); continue; } x = 1.0 + lane * 1.6; z = 7.4 + d; }
      else { x = w.cellX(p.cell); z = w.cellZ(p.cell); if (p.state === 'home' || p.state === 'back' || p.state === 'tomat') { const dx = x - (p.prev >= 0 ? w.cellX(p.prev) : x), dz = z - (p.prev >= 0 ? w.cellZ(p.prev) : z - 1); x += -dz * .27 * -1 * -1; z += dx * .27; } else if (day.sealed && p.state === 'in') { x += lane * .4; z += ((p.k * 7) % 5) * .05 - .1; } if (p.state === 'desk') z -= .08; if (day.yield && p.state === 'in' && me && (me.state === 'in' || me.state === 'desk') && day.toDesk[p.cell] <= 6) x += (x > my.x + .05 || (Math.abs(x - my.x) <= .05 && p.k % 2) ? .62 : -.62); }
      if (talk.v && v && v !== talk.v && phase === 'walk') { const ax = talk.v.x - my.x, az = talk.v.z - my.z, L = Math.hypot(ax, az) || 1, dx = x - my.x, dz = z - my.z, f = (dx * ax + dz * az) / L, sd = (dx * -az + dz * ax) / L; if (f > -.2 && f < L + .3 && Math.abs(sd) < .62) { const k = (sd < 0 ? -.62 : .62) - sd; x += -az / L * k; z += ax / L * k; } }
      if (!v) { v = { x, z, yaw: Math.PI, ph: p.k, walk: 0, open: 0, openTo: 0 }; vis.set(p, v); }
      const dx = x - v.x, dz = z - v.z, d = Math.hypot(dx, dz), sp = Math.min(d, dt * Math.max(rate, 1) * (d > 1.6 ? 1.8 : 1.12)); const px = v.x, pz = v.z; if (d > 1e-4) { v.x += dx / d * sp; v.z += dz / d * sp; }
      if (sp > dt * .2 && (rate < 12 || day.t % 2)) if (z < 7.5) { v.tr = (v.tr || 0) + sp; if (v.tr > .5) { v.tr = 0; w.wear({ x: v.wx === undefined ? px : v.wx, z: v.wz === undefined ? pz : v.wz }, v, .05); v.wx = v.x; v.wz = v.z; } }
      const moving = sp > dt * .3; v.walk = lerp(v.walk, moving ? 1 : 0, 1 - Math.exp(-dt * 9)); v.ph += sp * 7.5;
      let yaw = v.yaw; if (v.face !== undefined) yaw = v.face; else if (moving) yaw = Math.atan2(dx, dz); else if (p.state === 'in' || p.state === 'desk') yaw = Math.atan2(-v.x, -6.5 - v.z); let da = yaw - v.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); v.yaw += da * (1 - Math.exp(-dt * 9)); v.open += (v.openTo - v.open) * (1 - Math.exp(-dt * 7));
      if (fp > .5 && Math.hypot(v.x - my.x, v.z - my.z) < .42) continue;
      const s = q.size, bob = opts.still ? 0 : Math.abs(Math.sin(v.ph)) * .012 * v.walk, imp = p.state === 'in' && p.waited > 30 && v.talk === undefined ? Math.sin(T * 5 + p.k) * .02 : 0;
      const L = w.people[q.build], near = fp > .02 && Math.hypot(v.x - my.x, v.z - my.z) < 5.5 && L[1].count < L[1].max, m = L[near ? 1 : 0], i = m.count++, hr = q.build === 2 || q.build === 5 && q.grey < .5 ? GREY[(q.grey * 6) | 0] || GREY[0] : HAIR[q.hair];
      w.setM(m, i, v.x, bob, v.z, v.yaw, s, s, s, .05 * v.walk, imp); m.a.col.setXYZ(i, ...q.cloth[0]); m.a.col2.setXYZ(i, ...q.cloth[1]); m.a.skin.setXYZ(i, ...q.skin); m.a.hair.setXYZ(i, ...hr); m.a.aux.setXYZW(i, q.pat, v.ph, v.walk, q.wink);
      const c = Math.cos(v.yaw), sn = Math.sin(v.yaw), o = v.open, ox = lerp(.165, .15, o) * s, oz = lerp(.1, .13, o) * s; // the hand
      if (o < .35) para(v.x + c * ox + sn * oz, .12 * s + bob, v.z - sn * ox + c * oz, v.yaw, .86 * s, o, q.silk, lerp(-.42, 0, o * 2.8), .05); else para(v.x + c * ox * .9 + sn * oz, bob + .02, v.z - sn * ox * .9 + c * oz, v.yaw, s, o * (1 + .12 * Math.sin(Math.min(1, o) * 3.14)), q.silk, -.06, .1);
    }
    for (const L of w.people) for (const m of L) if (m.visible = m.count > 0) { m.instanceMatrix.needsUpdate = true; for (const k in m.a) m.a[k].needsUpdate = true; } drawThings.flush();
  }

  // ---------- camera ----------
  const view = { az: 0, el: 0, zoom: 1, tx: 0, tz: 0, dist: 30, cy: 0, base: .7, azV: 0 }, godP = new V3(), godQ = new THREE.Quaternion(), fpP = new V3(), fpQ = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), cam2 = new THREE.PerspectiveCamera(), o3 = new THREE.Object3D();
  const PTS = [[-5.8, 0, -7.6], [5.8, 0, -7.6], [-5.8, 0, 7], [5.8, 0, 7], [-5.3, 0, 10.6], [5.3, 0, 10.6], [0, 4.2, -7]].map(p => new V3(...p));
  const camAt = (c, az, el, dist, tx, tz) => { target.set(tx, 0, tz); c.position.set(tx + Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, tz + Math.cos(az) * Math.cos(el) * dist); c.up.set(0, 1, 0); c.lookAt(target); c.updateMatrixWorld(true); };
  function fit() {
    const W = w.w, H = w.h, wide = W / H > 1.15, short = H < 520; view.base = wide ? .66 : .74; const c = cam2; c.fov = view.fov = wide ? 34 : 50; c.aspect = W / H; c.updateProjectionMatrix();
    const safe = wide ? { l: short ? .30 : .24, r: .97, t: short ? .17 : .13, b: short ? .88 : .96 } : { l: .02, r: .98, t: 92 / H, b: 1 - 222 / H }; let tx = 0, tz = 0, d = 30, off = 0;
    for (let n = 0; n < 24; n++) { camAt(c, 0, view.base, d, tx, tz); let l = 9, r = -9, t = 9, b = -9; for (const p of PTS) { tmp.copy(p).project(c); const x = tmp.x * .5 + .5, y = .5 - tmp.y * .5; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } const k = Math.max((r - l) / (safe.r - safe.l), (b - t) / (safe.b - safe.t)); d *= lerp(1, k, .7); const mx = (l + r) / 2 - (safe.l + safe.r) / 2, my2 = (t + b) / 2 - (safe.t + safe.b) / 2; const vh = 2 * d * Math.tan(c.fov * Math.PI / 360); tx += mx * vh * c.aspect * .8; tz += my2 * vh / Math.sin(view.base) * .8; }
    view.dist = d; view.offx = tx; view.offz = tz; 
  }
  function camera(dt) {
    // while there is an instrument to choose, the view drifts back round to where they stand
    if (view.held || drag) view.rest = 0; else view.rest = (view.rest || 0) + dt; if (canPlace() && fp < .5 && view.rest > (pt < 1.5 ? 0 : 1.6)) { const k = 1 - Math.exp(-dt * 2.2); view.azV = 0; view.az = Math.atan2(Math.sin(view.az), Math.cos(view.az)) * (1 - k); view.el *= 1 - k; view.zoom = lerp(view.zoom, 1, k); view.tx *= 1 - k; view.tz *= 1 - k; }
    const el = clamp(view.base + view.el, .3, 1.45), k = 1 + (w.w < w.h ? .28 : .05) * Math.abs(Math.sin(view.az)); const ox = view.offx, oz = view.offz, ca = Math.cos(view.az), sa = Math.sin(view.az);
    camAt(o3cam, view.az, el, view.dist * k * view.zoom, (ox * ca + oz * sa) * view.zoom + view.tx, (oz * ca - ox * sa) * view.zoom + view.tz); godP.copy(o3cam.position); godQ.copy(o3cam.quaternion);
    if (!drag && !view.held && view.azV) { view.az += view.azV * dt; view.azV *= Math.exp(-dt * 4); if (Math.abs(view.azV) < .001) view.azV = 0; }
    const bob = opts.still ? 0 : Math.sin(my.bob * 2) * .008 * Math.abs(my.walk); fpP.set(my.x, .83 + bob, my.z); fpQ.setFromEuler(eul.set(my.pitch, my.yaw, 0));
    const c = w.cam; if (fp > .999) { c.position.copy(fpP); c.quaternion.copy(fpQ); } else if (fp < .001) { c.position.copy(godP); c.quaternion.copy(godQ); } else { const e = fp; c.position.lerpVectors(godP, fpP, e); c.position.y += Math.sin(e * Math.PI) * 1.5; c.quaternion.slerpQuaternions(godQ, fpQ, sm(e)); }
    if (fp > .6) w.shade(my.x - Math.sin(my.yaw) * 3.4, my.z - Math.cos(my.yaw) * 3.4, 6.2); else w.shade(0, .4, 11);
    const ff = w.w > w.h ? 56 : 70; c.fov = lerp(view.fov, ff, sm(fp)); c.updateProjectionMatrix(); c.updateMatrixWorld(true); w.U.uRefl.value = w.lake.off ? 0 : fp > .25 ? sm((fp - .25) * 2) * .9 : 0;
  }
  const o3cam = new THREE.PerspectiveCamera();

  // ---------- touching the world ----------
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new V3(0, 1, 0), 0), ndc = new THREE.Vector2();
  const onGround = (x, y) => { ndc.set(x / w.w * 2 - 1, 1 - y / w.h * 2); ray.setFromCamera(ndc, w.cam); return ray.ray.intersectPlane(ground, new V3()); };
  const proj = (x, y, z) => { tmp.set(x, y, z).project(w.cam); return [(tmp.x * .5 + .5) * w.w, (.5 - tmp.y * .5) * w.h, tmp.z]; };
  function freeNear(p) { let best = -1, bd = 1.6; for (let i = 0; i < S.N; i++) if (S.buildable(i) && place.cells[i] === FREE) { const d = Math.hypot(w.cellX(i) - p.x, w.cellZ(i) - p.z); if (d < bd) { bd = d; best = i; } } return best; }
  const pts = new Map(); let pinch = 0, downAt = null;
  const canPlace = () => phase === 'choose' || phase === 'dusk' && !lastDay;
  function down(id, x, y) {
    pts.set(id, { x, y, x0: x, y0: y, t: T, far: 0 });
    if (fp > .5) { my.hold = true; return; } if (pts.size === 2) { drag = null; const a = [...pts.values()]; pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); return; }
    if (canPlace()) { let best = null, bd = 46; for (const k in SHELF) { const o = obj[k]; const S0 = w.tools[k].scale.x; for (const h of [.1, .6, 1.2, 1.7]) { const p = proj(o.x, o.y + h * S0, o.z), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = k; } } } if (best) { drag = { kind: best, id, cell: -1, pt: null }; Snd.pick(); ui.say(KIND[best].what, KIND[best].want); showSight('none', -1); w.setSight(null); placedAt = 0; } }
    view.held = true; view.azV = 0;
  }
  function move(id, x, y) {
    const p = pts.get(id); if (!p) return; const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; p.far = Math.max(p.far, Math.hypot(x - p.x0, y - p.y0));
    if (fp > .5) { if (p.far > 9) { my.yaw += dx * .0052; my.pitch = clamp(my.pitch + dy * .0036, -.7, .95); my.look = 0; } return; }
    if (phase === 'end' && tally && tally.c && p.far > 90) return sweep();
    if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); zoomBy(pinch / d, (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2); pinch = d; return; }
    if (drag && drag.id === id) { if (p.far < 6) return; const g = onGround(x, y - (ui.touch ? 52 : 0)); if (!g) return; const c = freeNear(g); drag.pt = c >= 0 ? new V3(lerp(g.x, w.cellX(c), .75), 0, lerp(g.z, w.cellZ(c), .75)) : g; if (c !== drag.cell) { drag.cell = c; if (c >= 0) { showSight(drag.kind, c); w.UF.uPick.value.set(w.cellX(c), w.cellZ(c), 1, 0); } else { w.setSight(null); w.UF.uPick.value.z = 0; } } return; }
    if (p.far > 8) { view.az = view.az - dx * .0062; view.azV = -dx * .0062 / .016 * .35; view.el = clamp(view.el + dy * .004, .3 - view.base, 1.45 - view.base); }
  }
  function up(id, x, y) {
    const p = pts.get(id); pts.delete(id); if (!pts.size) view.held = false; if (!p) return;
    if (fp > .5) { if (!pts.size) my.hold = false; return; }
    if (drag && drag.id === id) { const d = drag; drag = null; w.UF.uPick.value.z = 0; const same = gauge.kind === d.kind; if (d.cell >= 0) { gauge = { kind: d.kind, cell: d.cell }; w.tools[d.kind].shown = null; Snd.drop(); w.ring(w.cellX(d.cell), w.cellZ(d.cell), '#f0a52c', 1.4, .9); w.puff(w.cellX(d.cell), .1, w.cellZ(d.cell), 8, 1.2); placedAt = pt; } else if (d.pt && same && phase === 'dusk') { gauge = { kind: 'none', cell: -1 }; ui.say('With nothing to count, the machine will rest tonight.', '', 'Pull the sun down.'); } if (gauge.kind !== 'none') { showSight(); if (d.cell >= 0 || !d.pt) ui.say(KIND[d.kind].what, KIND[d.kind].want, phase === 'dusk' ? 'Pull the sun down when you are ready.' : d.pt ? '' : 'Drag it onto the salt.'); } else if (!d.pt) ui.say(KIND[d.kind].what, KIND[d.kind].want, 'Drag it onto the salt.'); return; }
    if (p.far < 9) tap(x, y);
  }
  function zoomBy(f, x, y) { const z = clamp(view.zoom * f, .32, 1.25), k = z / view.zoom, g = onGround(x, y); if (g && k !== 1) { const cx = view.tx + view.offx * view.zoom * 0, cz = view.tz; view.tx = clamp(view.tx + (g.x - cx - view.offx * view.zoom * 0) * (1 - k), -6, 6); view.tz = clamp(view.tz + (g.z - cz) * (1 - k), -8, 9); } view.zoom = z; if (z > .97) { view.tx *= .8; view.tz *= .8; } }
  function tap(x, y) {
    if (fp > .01 || phase === 'night' || phase === 'rise') return; let best = null, bd = ui.touch ? 34 : 24; const test = (d, o) => { if (d < bd) { bd = d; best = o; } };
    if (day) for (const p of day.people) { const v = vis.get(p); if (!v || p.state === 'gone') continue; const a = proj(v.x, .6, v.z); test(Math.hypot(a[0] - x, a[1] - y) * .85, { p }); }
    if (gauge.kind !== 'none') for (const h of [.6, 1.4, 2.2]) { const a = proj(w.cellX(gauge.cell), h, w.cellZ(gauge.cell)); test(Math.hypot(a[0] - x, a[1] - y), { g: 1 }); }
    for (let i = 0; i < S.N; i++) if (place.cells[i]) { const h = place.cells[i] === POLE ? 1.1 : place.cells[i] === WALL ? .9 : .02, a = proj(w.cellX(i), h, w.cellZ(i)); test(Math.hypot(a[0] - x, a[1] - y), { c: i }); }
    G.left.forEach((q, i) => { const l = leftAt(i), a = proj(l[0], .5, l[1]); test(Math.hypot(a[0] - x, a[1] - y) + 4, { l: q, i }); });
    for (const q of [[0, 4.3, -7.2], [w.mac.head.x, w.mac.head.y, w.mac.head.z], [0, .4, -6]]) { const a = proj(...q); test(Math.hypot(a[0] - x, a[1] - y) * .75, { m: 1 }); }
    sel = best; if (best) { Snd.pick(); describe(); } else { ui.info(null); w.UF.uPick.value.z = 0; }
  }
  const worthMemo = {};
  function describe() {
    const s = sel; if (!s) return; w.UF.uPick.value.z = 0;
    if (s.p) { const p = s.p, q = p.who, m = n => `${num(n)} minute${n === 1 ? '' : 's'}`; const st = p.helped ? (p.state === 'mat' ? 'Helped, and told to stand here.' : p.state === 'tomat' ? 'Helped, and told to go and stand on a ring.' : 'Helped. Going home.') : p.gaveUp ? 'Gave up waiting. Going home.' : p.state === 'home' ? (place.care === 0 ? 'Sent home. Nobody read it.' : 'Sent home. It needed more time than the machine gives.') : p.state === 'desk' ? 'At the desk now.' : p.laps ? `Sent round again ${p.laps === 1 ? 'once' : p.laps === 2 ? 'twice' : p.laps + ' times'}.` : p.state === 'away' ? 'On the way in.' : `Waiting. ${m(p.waited)} so far.`; ui.info(q.name, '\u201c' + q.trouble + '\u201d', (q.tries ? 'Second day here. ' : '') + st); return; }
    if (s.l) { ui.info(s.l.name, '\u201c' + s.l.trouble + '\u201d', 'Came twice, then left this here.'); return; }
    if (s.g) { ui.info(KIND[gauge.kind].name, KIND[gauge.kind].what, KIND[gauge.kind].want); return; }
    if (s.m) { const n = (() => { let k = 0; for (let i = 0; i < S.N; i++) if (place.cells[i] === POLE) k++; return k; })(); ui.info('The machine', ['Closes every case without reading it.', 'Glances at each person. Only easy problems get solved.', 'Gives each person a little time. Hard problems go unsolved.', 'Listens to each person until the problem is solved.'][place.care], n > 3 ? `It also has ${n} empty parasols to keep upright.` : place.again && place.care < 3 ? 'Sends people round again if it can\'t help.' : ''); return; }
    const i = s.c, t = place.cells[i]; if (!t) { ui.info(null); return; } w.UF.uPick.value.set(w.cellX(i), w.cellZ(i), 1, 0); const nm = t === WALL ? 'A salt block' : t === POLE ? 'A parasol with nobody under it' : 'A ring to stand on'; if (gauge.kind === 'none') { ui.info(nm, 'Nothing is being counted.', ''); return; }
    const r = S.worth(place, gauge, i, CROWD), a = Math.round(r.without), b = Math.round(r.withIt), noun = { arch: 'the arch', clock: 'the clock', ear: 'the ear', eye: 'the eye' }[gauge.kind];
    ui.info(nm, a === b ? `On an average day it makes no difference to ${noun}.` : `On an average day ${noun} reads ${num(b)}. Without this it would read ${num(a)}.`, '');
  }
  function sweep() { if (phase !== 'end') return; pts.clear(); view.held = false; ui.again(false); ui.info(null); view.azV = 0; for (let i = 0; i < 60; i++) w.puff((Math.random() - .5) * 10, .1, (Math.random() - .5) * 13, 2, 2); for (const k in w.tools) w.tools[k].shown = null; Snd.block(); view.az = view.el = 0; view.zoom = 1; view.tx = view.tz = 0; tally = null; day = null; me = null; reset(); choose(); }
  function pullSun() { if (phase === 'dusk') { startNight(); return true; } return false; }
  function hurryTo(f) { if (phase === 'day' && day) hurry = clamp(Math.round(((f - .08) / .88) * S.DAY), day.t, S.DAY); }

  function resize() { fit(); }
  title();
  return { update, resize, down, move, up, zoomBy, pullSun, hurryTo, proj, my, view, sweep, title,
    signs() { // names to pin in the world this frame
      const out = []; if (canPlace() && fp < .01) for (const k in SHELF) if (gauge.kind !== k && !(drag && drag.kind === k)) out.push(['i' + k, KIND[k].name, obj[k].x, -.02, obj[k].z + .5, 'tool']);
      if (sel && sel.p && day) { const v = vis.get(sel.p); if (v && sel.p.state !== 'gone') { if (((T * 60) | 0) % 6 === 0) describe(); w.UF.uPick.value.set(v.x, v.z, .8, 0); } } return out; },
    state: () => ({ phase, pt, dayNo, fp, t: day && day.t, reading: day && day.reading, gauge, care: place.care, again: place.again, sealed: day && day.sealed, me: me && { state: me.state, cell: me.cell, laps: me.laps, gates: me.gates, waited: me.waited, helped: me.helped, x: my.x, z: my.z }, readings, left: G.left.length, outcome, tally, tried, cells: Array.from(place.cells), seed: seedUsed }),
    put(kind, x, z) { const c = S.ix(x, z); if (!canPlace() || !S.buildable(c) || place.cells[c]) return false; gauge = { kind, cell: c }; w.tools[kind].shown = null; showSight(); placedAt = pt; return true; },
    lift() { gauge = { kind: 'none', cell: -1 }; showSight(); } };
};
