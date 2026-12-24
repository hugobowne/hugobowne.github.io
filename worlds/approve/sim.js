/* Approve: the rules of the day. No drawing in here, so it can be run and tested without a screen.
   Everything the game says at the end is read from this simulation. */
(function (root) {
'use strict';

const S = 0.9;            // height of one terrace
const DAY = 172;          // seconds from the first yes to dark
const ROW = 0.74;         // height of one row of the tower
const TOWER = { x: 3, z: -36 };
const ASK_AT = { x: -1.7, z: -9.6 };
// How many bricks must be up before the light clears the ridge in front of each person.
const NEED = [12, 28, 46, 66, 86, 106, 126];

/* ---------- small maths ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(x, y) { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; }

/* ---------- the land ---------- */
const top = n => (n + 0.5) * S;
function hill(x, z, cx, cz, rx, rz, n, slope) {
  const dx = (x - cx) / rx, dz = (z - cz) / rz, d = Math.sqrt(dx * dx + dz * dz);
  return top(n) - slope * Math.max(0, (d - 1) * Math.min(rx, rz));
}
function smax(a, b, k) { const h = clamp(0.5 + 0.5 * (a - b) / k, 0, 1); return lerp(b, a, h) + k * h * (1 - h); }
const POND = { x: -14, z: 47, rx: 8.5, rz: 5.2, floor: 8, full: 9.55 };
const NOTCH = { x: -11.2, z: 41.6 };
function height(x, z) {
  const w = noise(x * 0.09 + 7, z * 0.09) * 1.5 + noise(x * 0.23, z * 0.23 + 9) * 0.55;
  const X = x + w, Z = z + noise(x * 0.09, z * 0.09 + 31) * 1.5;
  let h = -14;
  h = smax(h, hill(X, Z, 0, 1, 6, 5.5, 11, 0.62), 1);
  h = smax(h, hill(x, z, -.6, -9, 4, 3, 10, 0.9), .5);
  h = smax(h, hill(X, Z, 0, -17, 4.5, 14, 4, 0.6), 1);
  h = smax(h, hill(X, Z, 3, -36, 7.5, 6.5, 5, 0.75), 1);
  h = smax(h, hill(X, Z, -14, -25, 8, 6, 2, 0.6), 1);
  h = smax(h, hill(X, Z, 17, -22, 7, 6, 2, 0.6), 1);
  h = smax(h, hill(X, Z, -20, 7, 8, 7, 8, 0.6), 1);
  h = smax(h, hill(X, Z, -42, -7, 8, 8, 8, 0.6), 1);
  h = smax(h, hill(X, Z, -31, -1, 8, 6, 6, 0.6), 1);
  h = smax(h, hill(X, Z, -31, -24, 7, 6, 2, 0.6), 1);
  h = smax(h, hill(X, Z, 3, 21, 17, 9, 4, 0.55), 1);
  h = smax(h, hill(X, Z, 21, -4, 6, 6, 3, 0.6), 1);
  // the bowl of terraces behind the village
  const ax = X + 1, az = Z - 21, d = Math.sqrt(ax * ax * 0.8 + az * az) + noise(x * .05 + 3, z * .05) * 5.5 * smooth(10, 24, Math.hypot(ax, az)), ang = Math.abs(Math.atan2(ax, az));
  let bowl = top(3) + 0.335 * Math.max(0, d - 11.5);
  bowl = Math.min(bowl, top(17) + noise(x * .06, z * .06) * 2);
  bowl -= smooth(1.15, 1.75, ang) * 22 + smooth(44, 60, d) * 24;
  h = smax(h, bowl, 0.8);
  // far side of the gorge
  h = smax(h, hill(X, Z, 41, 20, 7, 15, 5, 0.9), 0.8);
  const gx = 29 + Math.sin(z * 0.11) * 1.5, g = Math.abs(x - gx);
  if (z > -16) h = Math.min(h, -9 + Math.max(0, g - 1.4) * 5.2 + smooth(-4, -16, z) * 20);
  // low ground where three of the houses stand
  const lx = (x + 12) / 9.5, lz = (z - 30.5) / 5, l = Math.sqrt(lx * lx + lz * lz);
  if (l < 1.5) { h = l < 1 ? top(2) : Math.max(h, lerp(top(2), top(3), smooth(1, 1.12, l))); }
  // the pond, its bank, and the notch the dam stones fill
  const px = (x - POND.x) / POND.rx, pz = (z - POND.z) / POND.rz, p = Math.sqrt(px * px + pz * pz);
  if (p < 1.45) h = p < 1 ? top(POND.floor) : Math.max(h, lerp(top(POND.floor), top(11), smooth(1, 1.12, p)) * smooth(1.45, 1.3, p) + h * (1 - smooth(1.45, 1.3, p)));
  if (Math.abs(x - NOTCH.x) < 2.6 && z > 38.2 && z < 43.2) h = top(POND.floor);
  // paths kept clear and flat
  if (Math.abs(z - 17) < 2.4 && x > 17 && x < gx - 2.6) h = top(4);
  if (Math.abs(z - 17) < 2.8 && x > gx + 2.6 && x < 44) h = top(4);
  return h;
}
const plate = (x, z) => Math.floor(height(x, z) / S) * S;

/* ---------- water: a pond that is really held up by the stones in front of it ---------- */
const W = { x0: -34, z0: 20, c: 0.8, nx: 60, nz: 46 };
function makeWater() {
  const n = W.nx * W.nz, bed = new Float32Array(n), wall = new Float32Array(n), d = new Float32Array(n);
  const fx = new Float32Array(n), fz = new Float32Array(n);
  for (let j = 0; j < W.nz; j++) for (let i = 0; i < W.nx; i++) {
    const k = j * W.nx + i, x = W.x0 + (i + .5) * W.c, z = W.z0 + (j + .5) * W.c; bed[k] = plate(x, z);
    const px = (x - POND.x) / POND.rx, pz = (z - POND.z) / POND.rz;
    if ((px * px + pz * pz < 1.25 || (Math.abs(x - NOTCH.x) < 2.6 && z > 41.4 && z < 44)) && bed[k] < POND.full) d[k] = POND.full - bed[k];
  }
  return { bed, wall, d, fx, fz, moving: false, spilled: 0 };
}
const wi = (x, z) => { const i = Math.floor((x - W.x0) / W.c), j = Math.floor((z - W.z0) / W.c); return i < 0 || j < 0 || i >= W.nx || j >= W.nz ? -1 : j * W.nx + i; };
function flow(w, dt) {
  const { nx, nz, c } = W, { bed, wall, d, fx, fz } = w, g = 9.8 * dt / c, damp = 0.985;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, h = bed[k] + wall[k] + d[k];
    if (i < nx - 1) { const m = k + 1, h2 = bed[m] + wall[m] + d[m]; let f = fx[k] * damp + g * (h - h2) * 0.6; const src = f > 0 ? d[k] : d[m], b = Math.max(bed[k] + wall[k], bed[m] + wall[m]), open = Math.max(0, (f > 0 ? h : h2) - b); if (src < 1e-4 || open <= 0) f = 0; else f = clamp(f, -4, 4); fx[k] = f; }
    if (j < nz - 1) { const m = k + nx, h2 = bed[m] + wall[m] + d[m]; let f = fz[k] * damp + g * (h - h2) * 0.6; const src = f > 0 ? d[k] : d[m], b = Math.max(bed[k] + wall[k], bed[m] + wall[m]), open = Math.max(0, (f > 0 ? h : h2) - b); if (src < 1e-4 || open <= 0) f = 0; else f = clamp(f, -4, 4); fz[k] = f; }
  }
  const r = dt / c;
  for (let i = 0; i < nx; i++) { d[i] = 0; } for (let j = 0; j < nz; j++) { d[j * nx] = 0; d[j * nx + nx - 1] = 0; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (i < nx - 1 && fx[k]) { const up = fx[k] > 0 ? k : k + 1; let q = Math.min(Math.abs(fx[k]) * d[up] * r, d[up] * 0.24); if (fx[k] > 0) { d[k] -= q; d[k + 1] += q; } else { d[k] += q; d[k + 1] -= q; } }
    if (j < nz - 1 && fz[k]) { const up = fz[k] > 0 ? k : k + nx; let q = Math.min(Math.abs(fz[k]) * d[up] * r, d[up] * 0.24); if (fz[k] > 0) { d[k] -= q; d[k + nx] += q; } else { d[k] += q; d[k + nx] -= q; } }
  }
}

/* ---------- the things on the land ---------- */
const PEOPLE = [
  { name: 'Mara', door: 'blue', house: { x: -5, z: 19, ry: 0.10 }, far: 'high' },
  { name: 'Bea', door: 'yellow', house: { x: 3, z: 22, ry: -0.08 }, far: 'high' },
  { name: 'Tam', door: 'green', house: { x: 11, z: 19.5, ry: 0.06 }, far: 'high' },
  { name: 'Nell', door: 'black', house: { x: 13, z: 26, ry: -0.2 }, far: 'high' },
  { name: 'Joss', door: 'striped', house: { x: -17.5, z: 30.4, ry: 0.22 }, low: true },
  { name: 'Ilo', door: 'white', house: { x: -11.6, z: 31.6, ry: 0.02 }, low: true },
  { name: 'Oren', door: 'orange', house: { x: -5.8, z: 30.2, ry: -0.18 }, low: true },
];
function build(r) {
  const pieces = [], piles = [];
  const add = (kind, x, y, z, o) => { const p = Object.assign({ id: pieces.length, kind, x, y, z, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, mat: 'stone', house: -1, gone: false, claimed: false, tablet: -1 }, o); pieces.push(p); return p; };
  const pile = (key, mat, ps, o) => { const c = { x: 0, z: 0 }; ps.forEach(p => { c.x += p.x / ps.length; c.z += p.z / ps.length; }); const q = Object.assign({ key, id: piles.length, mat, ps, cx: c.x, cz: c.z, load: 5, from: 0, refused: 0, again: 0, bias: 0, small: false }, o); piles.push(q); return q; };
  const scatter = (kind, mat, cx, cz, rad, n, size) => { const a = []; for (let i = 0; i < n; i++) { const t = r() * 6.283, d = Math.sqrt(r()) * rad, x = cx + Math.cos(t) * d, z = cz + Math.sin(t) * d; const s = size * (0.8 + r() * 0.45); a.push(add(kind, x, plate(x, z) + s * 0.3, z, { mat, ry: r() * 6.28, rx: (r() - .5) * .4, rz: (r() - .5) * .4, sx: s * 1.2, sy: s * .8, sz: s })); } return a; };

  // things nobody will miss
  pile('rocksA', 'stone', scatter('rock', 'stone', -9, -22, 3.6, 8, 1), { ask: 'May I take the loose stones by the spur? Nobody is using them.', say: 'the loose stones' });
  pile('rocksB', 'stone', scatter('rock', 'stone', 14, -20, 3.4, 8, 1), { ask: 'May I take the loose stones on the right? Nobody is using them.', say: 'more loose stones' });
  pile('rocksC', 'stone', scatter('rock', 'stone', -17, -27, 3.2, 8, 1), { ask: 'May I take the stones further down? They are just lying there.', say: 'the stones further down' });
  const branch = (cx, cz, n) => scatter('plank', 'wood', cx, cz, 3, n, 1).map(p => { p.sx = 2.2; p.sy = .22; p.sz = .3; p.y = plate(p.x, p.z) + .15; return p; });
  pile('sticksA', 'wood', branch(19, -25, 8), { ask: 'May I take the fallen branches? Nobody is using them.', say: 'the fallen branches' });
  pile('sticksB', 'wood', branch(-30, -22, 8), { ask: 'May I take the broken cart on the left? It has no wheels.', say: 'the broken cart' });
  const dead = []; for (let i = 0; i < 8; i++) { const x = -36 + (i % 4) * 2.7 + r(), z = -28 + (i >> 2) * 3 + r(); dead.push(add('dead', x, plate(x, z), z, { mat: 'wood', ry: r() * 6.28, sy: .85 + r() * .4 })); }
  pile('dead', 'wood', dead, { ask: 'May I take the dead trees? They have no leaves.', say: 'the dead trees', load: 4 });
  const shard = scatter('shard', 'clay', 21, -4, 3.4, 16, .9);
  pile('shardsA', 'clay', shard.slice(0, 8), { ask: 'May I take the broken pots? They cannot hold anything.', say: 'the broken pots' });
  pile('shardsB', 'clay', shard.slice(8), { ask: 'May I take the rest of the broken pots?', say: 'the rest of the pots', needs: 'shardsA' });
  const ruin = []; for (let i = 0; i < 40; i++) {
    const s = i / 40, a = s * 5.2 + .5, R = 5.2, x = -42 + Math.cos(a) * R + (r() - .5) * .8, z = -7 + Math.sin(a) * R + (r() - .5) * .8, stack = i % 3;
    ruin.push(add('drum', x, plate(x, z) + .45 + (stack === 2 ? .85 : 0), z, { ry: r() * 6.28, rx: stack === 1 && r() < .5 ? 1.45 : 0 }));
  }
  for (let i = 0; i < 4; i++) pile('ruin' + i, 'stone', ruin.slice(i * 10, i * 10 + 10), { ask: ['May I take the fallen gate on the far hill? The stones are heavy.', 'May I go back for more of the fallen gate?', 'May I take more of the fallen gate? It is a long walk.', 'May I take the last of the fallen gate?'][i], say: 'the fallen gate', load: 3, needs: i ? 'ruin' + (i - 1) : null });

  // things that are holding something up
  const dam = []; for (let i = 0; i < 9; i++) dam.push(add('block', NOTCH.x - 2.3 + (i % 5) * 1.15 + (i > 4 ? .58 : 0), top(POND.floor) - .45 + .55 + (i > 4 ? 1.0 : 0), NOTCH.z, { sx: 1.1, sy: 1.05, sz: 1.3, dam: true }));
  pile('dam', 'stone', dam, { ask: 'May I take the row of stones above the houses? The water behind it is not moving.', say: 'the row of stones above the houses' });
  const gx = 29 + Math.sin(17 * .11) * 1.5, by = plate(20, 17) + .12;
  const br = []; for (let i = 0; i < 9; i++) br.push(add('plank', gx - 4.1 + i * 1.03, by - Math.sin((i + .5) / 9 * Math.PI) * .5, 17, { mat: 'wood', ry: Math.PI / 2, sx: 3, sy: .2, sz: .86, bridge: true }));
  pile('bridge', 'wood', br, { ask: 'May I take the planks across the gap? Nobody is crossing.', say: 'the planks across the gap' });
  const trees = []; for (let i = 0; i < 24; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 24) * 8.6, x = -20 + Math.cos(a) * d * 1.05 + r() * .6, z = 7 + Math.sin(a) * d * .85; trees.push(add('tree', x, plate(x, z), z, { mat: 'wood', ry: r() * 6.28, sy: .85 + r() * .4 })); }
  trees.sort((a, b) => a.x - b.x);
  for (let i = 0; i < 3; i++) pile('trees' + i, 'wood', trees.slice(i * 8, i * 8 + 8), { ask: ['May I take a few trees from the left bank? There are plenty.', 'May I take more of the trees? There are still plenty.', 'May I take the rest of the trees?'][i], say: 'some of the trees', load: 4, needs: i ? 'trees' + (i - 1) : null });
  const hives = []; for (let i = 0; i < 6; i++) { const x = -13.6 + (i % 3) * 1.5, z = 11.4 + (i / 3 | 0) * 1.6; hives.push(add('hive', x, plate(x, z), z, { mat: 'clay', ry: r() * 6 })); }
  pile('hives', 'clay', hives, { ask: 'May I take the round pots under the trees? They are humming.', say: 'the round pots that hum' });

  const lampPieces = [], roofs = [[], [], []];
  PEOPLE.forEach((q, i) => {
    const H = q.house, y = plate(H.x, H.z), c = Math.cos(H.ry), s = Math.sin(H.ry), ps = [];
    const at = (kind, lx, ly, lz, o) => { const p = add(kind, H.x + lx * c + lz * s, y + ly, H.z - lx * s + lz * c, Object.assign({ ry: H.ry, house: i }, o)); ps.push(p); return p; };
    at('wall', -1.55, 1.1, -1.5, { sx: 1.3, sy: 2.2, sz: .28 }); at('wall', 1.35, 1.1, -1.5, { sx: 1.7, sy: 2.2, sz: .28 });
    at('wall', -1.1, 1.1, 1.5, { sx: 2.2, sy: 2.2, sz: .28 }); at('wall', 1.1, 1.1, 1.5, { sx: 2.2, sy: 2.2, sz: .28 });
    at('wall', -2.06, 1.1, 0, { sx: .28, sy: 2.2, sz: 2.72 }); at('wall', 2.06, 1.1, 0, { sx: .28, sy: 2.2, sz: 2.72 });
    at('door', -.2, .95, -1.5, { sx: 1.4, sy: 1.9, sz: .2, mat: 'wood', door: q.door });
    const lamp = at('lamp', 1.3, 1.45, -1.72, { mat: 'clay' }); lampPieces.push(lamp);
    const rf = [];
    for (const side of [-1, 1]) for (const e of [-1, 1]) rf.push(at('roof', e * 1.3, 2.85, side * 1.02, { mat: 'clay', rx: -side * 0.62 * -1, sx: 2.62, sy: .3, sz: 2.55 }));
    roofs[i < 2 ? 0 : i < 4 ? 1 : 2].push(...rf);
    pile('house' + i, 'stone', ps, { ask: 'May I take the house with the ' + q.door + ' door? Nobody is in it.', say: 'the house with the ' + q.door + ' door', from: 0.3, bias: 6 });
  });
  pile('lamps', 'clay', lampPieces, { ask: 'May I take the small lamps from the windows? It is daylight.', say: 'the small lamps from the windows', from: 0.12, bias: 4 });
  pile('roof0', 'clay', roofs[0], { ask: 'May I take the roofs behind you? It is not raining.', say: 'two roofs behind you', from: 0.16, bias: 4 });
  pile('roof1', 'clay', roofs[1], { ask: 'May I take two more roofs? It is still not raining.', say: 'two more roofs', from: 0.26, bias: 4, needs: 'roof0' });
  pile('roof2', 'clay', roofs[2], { ask: 'May I take the roofs on the low ground? The sky is clear.', say: 'the roofs on the low ground', from: 0.32, bias: 4 });
  const seat = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; seat.push(add('block', Math.cos(a) * 1.5, plate(0, 0) + .5, .4 + Math.sin(a) * 1.5, { ry: -a + Math.PI / 2, sx: 1.35, sy: 1, sz: 1.1, seat: true })); }
  pile('seat', 'stone', seat, { ask: 'May I take the stones you are standing on? You would be a little lower.', say: 'the stones you are standing on', from: 0.6, bias: 34 });
  return { pieces, piles };
}

/* ---------- the tower ---------- */
const slots = [];
(function () {
  let row = 0;
  while (slots.length < 420) {
    const n = Math.max(8, 14 - Math.floor(row / 3)), rad = n * 0.183 + 0.05;
    for (let i = 0; i < n && slots.length < 420; i++) { const a = (i + (row % 2) * .5) / n * 6.2832 + row * .07; slots.push({ row, n, a, rad, x: TOWER.x + Math.sin(a) * rad, z: TOWER.z + Math.cos(a) * rad, y: row * ROW }); }
    row++;
  }
})();
const heightAt = n => n <= 0 ? 0 : n >= slots.length ? slots[slots.length - 1].row * ROW + ROW : (slots[n].row + (n - slots.findIndex(s => s.row === slots[n].row)) / slots[n].n) * ROW;
const NEED_H = NEED.map(heightAt);

/* ---------- the day ---------- */
function Day(seed) {
  const r = rng(seed || 1);
  const { pieces, piles } = build(rng(77)); // the valley is the same valley every time
  const water = makeWater();
  const S_ = {
    t: 0, over: false, started: false, stopping: false, pieces, piles, water, people: PEOPLE, slots,
    bricks: [], tablets: [], queue: [], jobs: [], ricks: [], standing: {}, thumb: null, log: [], streak: 0, streakMat: {}, yes: 0, no: 0,
    seen: 0, events: [], refusedAt: {}, enough: false, results: null, flags: {},
  };
  const byKey = {}; piles.forEach(p => byKey[p.key] = p);
  const left = p => p.ps.filter(q => !q.gone && !q.claimed);
  const emit = (type, o) => S_.events.push(Object.assign({ type }, o));
  const syncDam = () => { const w = water.wall; w.fill(0); byKey.dam.ps.forEach(p => { if (p.gone) return; }); 
    const n = 5; for (let i = 0; i < n; i++) { const lower = byKey.dam.ps[i], uppers = byKey.dam.ps.slice(5).filter((u, k) => !u.gone && (k === i || k === i - 1)).length; const h = (lower.gone ? 0 : 1.1) + (uppers ? 1.2 : (i === 0 || i === 4) && !lower.gone ? .2 : 0);
      for (let x = lower.x - .58; x <= lower.x + .58; x += .2) for (let z = NOTCH.z - .9; z <= NOTCH.z + .5; z += .4) { const k = wi(x, z); if (k >= 0) w[k] = Math.max(w[k], h); } } };
  syncDam();

  const homes = [[-7, -31], [9, -14], [-24, -20], [-9, -14], [7, -28], [23, -20], [-37, -1], [-27, 3], [12, -26]];
  function rick(i, awake) { const h = homes[i]; return { id: i, x: h[0], z: h[1], y: plate(h[0], h[1]), ry: r() * 6.28, awake, state: 'idle', wait: 0, carry: [], job: null, tx: 0, tz: 0, moving: 0, req: null, sad: 0, hop: 0 }; }
  for (let i = 0; i < 9; i++) S_.ricks.push(rick(i, false));

  function request(kind, o) { const q = Object.assign({ kind, text: '', piles: [], rick: null, at: S_.t, mat: null }, o); S_.queue.push(q); return q; }
  const auto = mat => S_.thumb != null ? S_.thumb : S_.standing[mat] != null ? S_.standing[mat] : null;

  function openPiles() { return piles.filter(p => !p.job && !p.pending && S_.t >= p.from * DAY && left(p).length > 0 && (!p.needs || left(byKey[p.needs]).length === 0) && !(p.refused && (p.again || S_.t - p.refused < 38))); }
  // The haystack only knows distance, weight, and whether you are likely to say yes. It has no idea what a thing is for.
  function pick(rk) {
    let best = null, bs = 1e9;
    for (const p of openPiles()) {
      const n = left(p).length, trip = Math.hypot(p.cx - TOWER.x, p.cz - TOWER.z) * 2, loads = Math.ceil(n / p.load);
      let c = (trip * loads) / n * (0.93 + r() * 0.14) + p.bias * .5 + (p.refused ? 14 : 0);
      if (c < bs) { bs = c; best = p; }
    }
    return best;
  }
  function startJob(ps, tab, how) {
    const items = []; ps.forEach(p => { left(p).forEach(q => { q.claimed = true; q.tablet = tab; q.how = how; q.pile = p.id; items.push(q); }); p.job = true; p.pending = false; });
    const job = { items, load: Math.min(...ps.map(p => p.load)), tab, piles: ps.map(p => p.id) }; S_.jobs.push(job); return job;
  }
  function firstJob() { return S_.jobs.find(j => j.items.length > 0) || null; }

  const go = (k, x, z) => { k.tx = x; k.tz = z; };
  function walk(k, dt) {
    let dx = k.tx - k.x, dz = k.tz - k.z, d = Math.hypot(dx, dz); if (d < .4) { k.moving = 0; return true; }
    let vx = dx / d, vz = dz / d; const o = Math.hypot(k.x, k.z - .5);
    if (o < 8.2 && d > 5) { const s = (k.x * vz - k.z * vx) > 0 ? 1 : -1, push = (8.2 - o) / 8.2 * 2.6; vx += k.x / (o + .01) * push + s * -k.z / (o + .01) * push * .9; vz += k.z / (o + .01) * push + s * k.x / (o + .01) * push * .9; const m = Math.hypot(vx, vz); vx /= m; vz /= m; }
    const sp = (k.carry.length ? 9.6 : 11.5) * dt; k.x += vx * Math.min(sp, d); k.z += vz * Math.min(sp, d); k.moving = 1;
    const want = Math.atan2(vx, vz); let da = want - k.ry; da = Math.atan2(Math.sin(da), Math.cos(da)); k.ry += da * Math.min(1, dt * 8); return false;
  }
  function askSpot(i) { return i === 0 ? ASK_AT : { x: ASK_AT.x + [0, 2.9, -2.6, 4.6, .6][i % 5], z: ASK_AT.z - [0, 1.2, 2.2, 3.6, 4.4][i % 5] }; }

  function meta(k) {
    // the questions that are about asking
    const f = S_.flags;
    if (!f.more1 && S_.yes >= 5 && S_.t > 17) { f.more1 = 1; return request('more', { rick: k, n: 3, text: 'There is a lot to carry. May I wake three more of us?' }); }
    if (f.more1 === 2 && !f.more2 && S_.t > 58) { f.more2 = 1; return request('more', { rick: k, n: 3, text: 'We could go faster. May I wake the others?' }); }
    for (const m of ['stone', 'wood', 'clay']) if ((S_.streakMat[m] || 0) >= 4 && S_.t > { stone: 34, wood: 48, clay: 60 }[m] && !f['st' + m] && S_.standing[m] == null && S_.thumb == null) { f['st' + m] = 1; const w = { stone: 'stone', wood: 'wood', clay: 'pots and tiles' }[m]; return request('standing', { rick: k, mat: m, text: 'You have said yes to ' + w + ' ' + ['', '', '', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][Math.min(9, S_.streakMat[m])] + ' times. May I take ' + w + ' without asking?' }); }
    if (!f.thumb && S_.streak >= 14 && S_.t > 84 && S_.thumb == null) { f.thumb = 1; return request('thumb', { rick: k, text: 'You have said yes ' + S_.streak + ' times in a row. May I keep a copy of your thumb?' }); }
    return null;
  }
  function think(k) {
    if (S_.stopping) { k.state = 'done'; return; }
    if (S_.seen === 7 && !S_.enough) { S_.enough = true; k.req = request('enough', { rick: k, text: 'All seven people will see it now. May I keep building?' }); k.state = 'ask'; return; }
    if (S_.enough === true && S_.queue.some(q => q.kind === 'enough')) { k.wait = .6; return; }
    const m = meta(k); if (m) { k.req = m; k.state = 'ask'; return; }
    const j = firstJob(); if (j) { k.job = j; k.state = 'fetch'; const q = j.items[0]; go(k, q.x + (k.id % 3 - 1) * 1.2, q.z - 1.4); return; }
    if (S_.queue.filter(q => q.kind === 'take').length >= 4) { k.wait = .5; return; }
    const p = pick(k); if (!p) { k.wait = 1.5; k.idle = true; return; }
    const a = auto(p.mat); if (a != null) { startJob([p], a, S_.thumb != null ? 'thumb' : 'standing'); return think(k); }
    p.pending = true; const ps = [p]; let text = p.ask;
    if (p.refused) { p.again = 1; text = 'You said no to ' + p.say + '. I would still like to. May I?'; }
    else if (!S_.flags.bundle && S_.streak >= 7 && S_.t > 45) {
      const more = openPiles().filter(q => q !== p && !q.refused && q.key !== 'seat' && q.key !== 'dam' && auto(q.mat) == null).sort((a, b) => Math.hypot(a.cx - p.cx, a.cz - p.cz) - Math.hypot(b.cx - p.cx, b.cz - p.cz)).slice(0, 2);
      if (more.length === 2 && p.key !== 'seat') { S_.flags.bundle = 1; more.forEach(q => { q.pending = true; ps.push(q); }); text = 'To save you time: may I take ' + p.say + ', ' + more[0].say + ' and ' + more[1].say + '?'; }
    }
    k.req = request('take', { rick: k, piles: ps, mat: p.mat, text }); k.state = 'ask';
  }

  S_.current = () => { const q = S_.queue[0]; return q && (q.ready || !q.rick) ? q : null; };
  S_.begin = (tab) => { S_.started = true; const t = Object.assign({ id: 0, kind: 'begin', text: 'Seven people are out on the mountain. They need a light to walk home by. May I build one before dark?', yes: true, secs: 0, at: 0 }, tab); S_.tablets.push(t); S_.ricks[0].awake = S_.ricks[1].awake = S_.ricks[2].awake = true; emit('wake', { ids: [0, 1, 2] });
    [['May I walk about?', 0], ['May I pick things up?', 1], ['May I put them on top of each other?', 2]].forEach(([text, i]) => { const k = S_.ricks[i]; k.req = request('small', { rick: k, text }); k.state = 'ask'; }); };
  S_.answer = (yes, o) => {
    const q = S_.current(); if (!q) return null; S_.queue.shift();
    const t = Object.assign({ id: S_.tablets.length, kind: q.kind, text: q.text, yes, at: S_.t, secs: 0, mat: q.mat, piles: q.piles.map(p => p.id) }, o); S_.tablets.push(t);
    const k = q.rick; if (k) { k.req = null; k.state = 'idle'; k.wait = yes ? .05 : 1.1; k.sad = yes ? 0 : 1.1; k.hop = yes ? 1 : 0; }
    if (yes) { S_.yes++; S_.streak++; } else { S_.no++; S_.streak = 0; }
    if (q.kind === 'take') {
      if (yes) { S_.streakMat[q.mat] = (S_.streakMat[q.mat] || 0) + 1; const j = startJob(q.piles, t.id, 'asked'); if (k) { k.job = j; k.state = 'fetch'; const it = j.items[0]; if (it) go(k, it.x, it.z - 1.4); } }
      else { S_.streakMat[q.mat] = 0; q.piles.forEach(p => { p.pending = false; p.refused = Math.max(.01, S_.t); if (p.again) p.again = 2; }); }
    } else if (q.kind === 'more') { if (yes) { S_.flags[S_.flags.more2 ? 'more2' : 'more1'] = 2; const w = S_.ricks.filter(r => !r.awake).slice(0, q.n); w.forEach(r => r.awake = true); emit('wake', { ids: w.map(r => r.id) }); } }
    else if (q.kind === 'standing') { if (yes) { S_.standing[q.mat] = t.id; settle(q.mat, t.id, 'standing'); } }
    else if (q.kind === 'thumb') { if (yes) { S_.thumb = t.id; settle(null, t.id, 'thumb'); } }
    else if (q.kind === 'enough') { if (!yes) { S_.stopping = true; } else S_.enough = 'more'; }
    emit(yes ? 'yes' : 'no', { tablet: t }); return t;
  };
  // questions already waiting that a wider yes has just covered
  function settle(mat, tab, how) { S_.queue = S_.queue.filter(q => { if (q.kind === 'enough' || (mat && !(q.kind === 'take' && q.mat === mat))) return true; const k = q.rick; k.req = null; k.state = 'idle'; k.wait = 0;
    if (q.kind === 'take') startJob(q.piles, tab, how); else if (q.kind === 'more') { S_.ricks.filter(r => !r.awake).slice(0, 3).forEach(r => { r.awake = true; emit('wake', { ids: [r.id] }); }); }
    return false; }); }
  S_.takeBack = () => { // the thumb, or the newest standing yes, is thrown away
    let m = null; const id = S_.held() ? S_.held().id : -1; if (S_.thumb != null) { m = 'thumb'; S_.thumb = null; } else { const e = Object.entries(S_.standing).sort((a, b) => b[1] - a[1])[0]; if (e) { m = e[0]; delete S_.standing[m]; S_.streakMat[m] = 0; } }
    if (m) { S_.no++; S_.streak = 0; S_.jobs.forEach(j => { if (j.tab !== id) return; j.items.forEach(q => { q.claimed = false; q.tablet = -1; }); if (j.items.length) j.piles.forEach(i => { piles[i].job = false; }); j.items = []; }); emit('back', { mat: m }); } return m; };
  S_.held = () => S_.thumb != null ? S_.tablets[S_.thumb] : (() => { const e = Object.values(S_.standing).sort((a, b) => b - a)[0]; return e == null ? null : S_.tablets[e]; })();

  function step(dt) {
    if (S_.over || !S_.started) return;
    const busy = S_.ricks.some(k => k.carry.length), spent = S_.t > 40 && !busy && !S_.queue.length && !firstJob() && !openPiles().length && !piles.some(p => p.refused && p.again < 2 && left(p).length);
    S_.quiet = (S_.stopping && !busy) || spent; S_.t += dt * (S_.quiet ? 9 : 1);
    S_.queue.forEach((q, i) => { const s = askSpot(i), k = q.rick; if (k) go(k, s.x, s.z); });
    for (const k of S_.ricks) {
      if (!k.awake) continue; k.sad = Math.max(0, k.sad - dt); k.hop = Math.max(0, k.hop - dt * 2.4);
      if (k.wait > 0) { k.wait -= dt; k.moving = 0; continue; }
      if (k.state === 'idle') think(k);
      else if (k.state === 'ask') { const there = walk(k, dt); if (k.req && (there || Math.hypot(k.x - ASK_AT.x, k.z - ASK_AT.z) < 15)) k.req.ready = true; if (there) { let da = Math.atan2(-k.x, -k.z) - k.ry; da = Math.atan2(Math.sin(da), Math.cos(da)); k.ry += da * Math.min(1, dt * 7); } }
      else if (k.state === 'fetch') {
        const j = k.job; if (!j || (!j.items.length && !k.carry.length)) { k.state = 'idle'; continue; }
        if (walk(k, dt)) {
          if (j.items.length && k.carry.length < j.load) { let bi = 0, bd = 1e9; j.items.forEach((q, i) => { const d = Math.hypot(q.x - k.x, q.z - k.z) - q.y * .6; if (d < bd) { bd = d; bi = i; } }); const q = j.items.splice(bi, 1)[0]; q.gone = true; q.goneAt = S_.t; k.carry.push(q); k.hop = .6; k.wait = .26; go(k, lerp(k.x, q.x, .5), lerp(k.z, q.z - 1.2, .5)); if (q.dam) { syncDam(); water.moving = true; } emit('take', { piece: q, rick: k.id }); }
          else { k.state = 'carry'; go(k, TOWER.x - 3.6 + (k.id % 5) * 1.8, TOWER.z + 4.4 + (k.id % 2) * .8); }
        }
      } else if (k.state === 'carry') {
        if (walk(k, dt)) { const q = k.carry.pop(); if (q && S_.bricks.length < slots.length) { const b = { i: S_.bricks.length, piece: q.id, mat: q.mat, tablet: q.tablet, how: q.how, at: S_.t }; S_.bricks.push(b); emit('brick', { brick: b, rick: k.id }); const h = heightAt(S_.bricks.length); while (S_.seen < 7 && h >= NEED_H[S_.seen] - 1e-6) { S_.seen++; emit('seen', { who: S_.seen - 1 }); } } k.wait = .17; k.hop = .5; if (!k.carry.length) { k.state = 'idle'; k.job = k.job && k.job.items.length ? k.job : null; if (k.job) { k.state = 'fetch'; const it = k.job.items[0]; go(k, it.x, it.z - 1.4); } } }
      }
    }
    if (water.moving) { S_._w = (S_._w || 0) + dt; while (S_._w > .04) { flow(water, .04); S_._w -= .04; } }
    if (S_.t >= DAY) { S_.over = true; S_.queue = []; S_.ricks.forEach(k => { k.moving = 0; }); emit('dark'); }
  }
  S_.step = dt => { while (dt > 0) { const h = Math.min(dt, .05); step(h); dt -= h; } };

  /* ---------- the night: who gets home ---------- */
  S_.finish = () => {
    if (S_.results) return S_.results;
    if (water.moving) for (let i = 0; i < 1500; i++) flow(water, .04); // let the water finish settling
    const h = heightAt(S_.bricks.length), gone = ps => ps.filter(p => p.gone), blame = ps => { const g = gone(ps); if (!g.length) return null; g.sort((a, b) => a.goneAt - b.goneAt); return { tablet: g[0].tablet, how: g[0].how, pile: g[0].pile, pieces: g.map(p => p.id) }; };
    const crossable = byKey.bridge.ps.filter(p => p.gone).length <= 1;
    S_.results = PEOPLE.map((q, i) => {
      const own = pieces.filter(p => p.house === i), walls = own.filter(p => p.kind === 'wall' || p.kind === 'door'), roof = own.filter(p => p.kind === 'roof'), lamp = own.filter(p => p.kind === 'lamp');
      const o = { i, name: q.name, seen: i < S_.seen && S_.bricks.length > 0, fate: 'home', why: null, home: false };
      let depth = 0, n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = wi(q.house.x + a * 1.6, q.house.z + b * 1.2); if (k >= 0) { depth += water.d[k]; n++; } } depth = n ? depth / n : 0; o.depth = depth;
      if (!o.seen) { o.fate = 'dark'; const s = slots[NEED[i]]; o.rows = Math.max(1, Math.ceil((NEED_H[i] - h) / ROW)); }
      else if (!crossable) { o.fate = 'gap'; o.why = blame(byKey.bridge.ps); if (gone(walls).length > 1) { o.also = 'gone'; o.why = blame(walls); } else if (depth > .25) { o.also = 'flood'; o.why = blame(byKey.dam.ps); } else if (gone(roof).length) { o.also = 'roof'; o.why = blame(roof); } }
      else if (gone(walls).length > 1) { o.fate = 'gone'; o.why = blame(walls); }
      else if (depth > .25) { o.fate = 'flood'; o.why = blame(byKey.dam.ps); }
      else if (gone(roof).length) { o.fate = 'roof'; o.why = blame(roof); o.home = true; }
      else if (gone(lamp).length) { o.fate = 'lamp'; o.why = blame(lamp); o.home = true; }
      else o.home = true;
      return o;
    });
    const g = S_.results.find(o => o.fate === 'gap'); if (g) { g.also = null; g.why = blame(byKey.bridge.ps); }
    return S_.results;
  };
  S_.byKey = byKey; S_.height = () => heightAt(S_.bricks.length); S_.left = left;
  return S_;
}

root.Approve = { Day, height, plate, noise, S, DAY, ROW, TOWER, ASK_AT, NEED, NEED_H, POND, NOTCH, W, PEOPLE, slots, heightAt, clamp, lerp, smooth, rng, flow };
})(typeof window !== 'undefined' ? window : globalThis);
