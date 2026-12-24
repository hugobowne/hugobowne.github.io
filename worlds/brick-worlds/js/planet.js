/* planet.js: one height field per planet. The globe, the continent and the country all read
   the same field, just closer in, so a bay you see from space is the bay you land in. */
let G = null; /* the whole universe: see newUniverse */
const TYPES = {
  terra: { n: 'Living world', bias: .08, deep: C.dblue, sea: C.blue, shore: C.azure, beach: C.tan, low: [C.bgreen, 0x5aae4c, C.bgreen], dry: C.tan, wood: C.green, tree: [C.green, C.dgreen, C.bgreen], rock: C.grey, high: C.white, cold: C.white, ice: C.sky, heat: 0 },
  ocean: { n: 'Water world', bias: .27, deep: 0x0b4a8c, sea: C.blue, shore: C.azure, beach: C.tan, low: [C.lime, C.bgreen, C.lime], dry: C.tan, wood: C.bgreen, tree: [C.bgreen, C.green, C.lime], rock: C.lgrey, high: C.white, cold: C.white, ice: C.sky, heat: .15 },
  desert: { n: 'Desert world', bias: -.2, deep: C.dblue, sea: C.azure, shore: C.mint, beach: C.tan, low: [C.nougat, 0xd8a55e, C.nougat], dry: C.orange, wood: C.dtan, tree: [C.sage, C.green, C.sage], rock: 0xb06a3a, high: 0xf0d9b0, cold: C.tan, ice: C.white, heat: .35 },
  ice: { n: 'Frozen world', bias: .02, deep: C.sand, sea: C.sky, shore: 0xc4e4f4, beach: C.white, low: [C.white, 0xe4eef4, C.white], dry: C.lgrey, wood: C.sage, tree: [C.dgreen, C.sand, C.white], rock: C.sand, high: C.white, cold: C.white, ice: 0xd8f0fa, heat: -.55 },
  lava: { n: 'Lava world', bias: -.02, deep: 0xe8420a, sea: C.orange, shore: C.yellow, beach: C.black, low: [C.dgrey, 0x3b3f44, C.dgrey], dry: 0x5a3a36, wood: C.dred, tree: [C.dred, C.black, C.red], rock: C.black, high: C.dred, cold: C.grey, ice: C.orange, heat: .5, glow: 1 },
  candy: { n: 'Sweet world', bias: .04, deep: C.purple, sea: C.lav, shore: 0xd8c6f0, beach: C.white, low: [C.pink, C.mint, C.pink], dry: C.yellow, wood: C.mag, tree: [C.mint, C.mag, C.yellow], rock: C.lav, high: C.white, cold: C.white, ice: C.white, heat: 0 },
  gas: { n: 'Gas giant', bias: 0, bands: 1 }
};
const TKEYS = Object.keys(TYPES), GAS = [[C.tan, C.nougat, C.orange, C.white], [C.sky, C.azure, C.white, C.sand], [C.lav, C.pink, C.white, C.purple], [C.yellow, C.tan, C.dtan, C.white]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function height(p, d, oct = 4) {
  const T = TYPES[p.type], P = permOf(p.seed), f = 1.55, x = d[0] * f + 3.1, y = d[1] * f + 7.7, z = d[2] * f + 1.3, w = noise(P, x * 1.4 + 9, y * 1.4, z * 1.4) * .55, w2 = noise(P, x * 1.4, y * 1.4 + 5, z * 1.4 + 11) * .55; let h = 0, a = .95, s = 1;
  for (let i = 0; i < oct; i++) { h += noise(P, (x + w) * s, (y + w2) * s, z * s) * a; s *= 2.03; a *= i < 2 ? .5 : .57; }
  const r = 1 - Math.abs(noise(P, x * 2.6 + 4, y * 2.6, z * 2.6 + 8)) * 2.4; if (r > 0) h += r * r * .30 * sm(-.02, .2, h);
  h -= T.bias + (p.sea || 0) * .055; for (const s of p.st) if (s.k == 'up') { const g = dot(d, s.d); if (g > s.c) { const q = Math.acos(Math.min(1, g)) / s.r; h += s.a * (1 - sm(.25, 1, q)); } } return h;
}
/* what covers the ground: 0 deep 1 sea 2 shore 3 beach 4 grass 5 wood 6 dry 7 rock 8 high 9 cold 10 sea ice */
function cover(p, d, h, fine = 1) {
  const T = TYPES[p.type], P = permOf(p.seed), t = 1.02 - Math.abs(d[1]) * 1.12 - Math.max(0, h) * .5 + noise(P, d[0] * 4 + 20, d[1] * 4, d[2] * 4) * .22 + (T.heat || 0) + (p.temp || 0) * .11; let m = noise(P, d[0] * 3.1, d[1] * 3.1 + 40, d[2] * 3.1) + noise(P, d[0] * 9 * fine, d[1] * 9 * fine + 40, d[2] * 9 * fine) * .55, over = 0;
  for (const s of p.st) if (s.k != 'up') { const g = dot(d, s.d); if (g > s.c && Math.acos(Math.min(1, g)) / s.r < .72 + noise(P, d[0] * 60 / s.r * .1, d[1] * 60 / s.r * .1, d[2] * 60 / s.r * .1) * .5) over = s.k; }
  if (h < 0) return over == 'cold' || t < -.02 ? 10 : h < -.17 ? 0 : h < -.05 ? 1 : 2; if (over == 'cold') return 9; if (over == 'wood') return 5; if (over == 'dry') return 6; if (h < .022 && t > .1) return 3; if (t < .06) return 9; if (h > .74) return 8; if (h > .56) return 7; if (t > .78 && m < -.12) return 6; return m > .15 ? 5 : 4;
}
const COV = (p, c, r) => { const T = TYPES[p.type]; return [T.deep, T.sea, T.shore, T.beach, T.low[r * 3 | 0], T.wood, T.dry, T.rock, T.high, T.cold, T.ice][c]; };
const isSea = c => c < 3;

/* ---- towns: some are there from the start, some you add. d is where on the globe ---- */
function cities(p) {
  const k = p.seed + '|' + p.sea + '|' + p.st.length + '|' + p.ct.length + '|' + (p.no || []).length; if (p._ck == k) return p._c; const R = rng(hash(p.seed * 1e6, 4)), o = [];
  if (!TYPES[p.type].bands) for (let i = 0; i < 420 && o.length < 115; i++) { const y = R() * 1.7 - .85, a = R() * TAU, q = Math.sqrt(1 - y * y), d = [q * Math.cos(a), y, q * Math.sin(a)], h = height(p, d, 5), s = R(); if (h < .012 || h > .5) continue; if (o.some(c => dot(c.d, d) > .9935)) continue; o.push({ id: 'c' + i, d, s: .3 + s * s * .7, seed: hash(p.seed * 1e6, i, 8) }); }
  for (const c of p.ct) o.push(c); p._ck = k; return p._c = o.filter(c => !(p.no || []).includes(c.id));
}
/* villages only matter close up, so they sit on a fine grid that always gives the same answer */
function villages(p, c, half) {
  const out = [], g = .021, seen = new Set(), ax = c.map(Math.abs), f = ax[0] > ax[1] && ax[0] > ax[2] ? 0 : ax[1] > ax[2] ? 1 : 2, i1 = (f + 1) % 3, i2 = (f + 2) % 3, u0 = c[i1] / ax[f], v0 = c[i2] / ax[f], n = Math.ceil(half * 1.5 / g);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = Math.round(u0 / g) + i, b = Math.round(v0 / g) + j, r = hash(p.seed * 1e6, a, b, f); if (r > .30) continue; const q = [0, 0, 0]; q[f] = Math.sign(c[f]); q[i1] = (a + hash(a, b, 3) * .7) * g; q[i2] = (b + hash(a, b, 5) * .7) * g; const d = unit(q), h = height(p, d, 9); if (h < .02 || h > .55) continue; const id = 'v' + f + '_' + a + '_' + b; if ((p.no || []).includes(id)) continue; out.push({ id, d, s: .08 + r * .5, seed: hash(p.seed * 1e6, a, b, 9), v: 1 }); } return out;
}
const townById = (p, id, near) => cities(p).find(c => c.id == id) || (near && villages(p, near, .1).find(c => c.id == id));
function basis(c) { const e = unit(cross([0, 1, 0], c)), n = cross(c, e); return { e, n }; }
/* map square: u to the east, v to the south, both from -1 to 1 */
const toDir = (c, b, u, v, half) => unit([0, 1, 2].map(i => c[i] + (b.e[i] * u - b.n[i] * v) * half)), toUV = (c, b, d, half) => { const k = dot(d, c); if (k < .2) return [9, 9]; return [dot(d, b.e) / k / half, -dot(d, b.n) / k / half]; };

const curP = () => G.pl[G.cur.p];
function newPlanet(R, i, type) { const s = R(), t = type || pick(R, i < 2 ? ['lava', 'desert', 'lava', 'candy'] : i < 4 ? ['terra', 'ocean', 'terra', 'candy', 'desert'] : ['gas', 'ice', 'gas', 'ice', 'ocean']); return { id: 'p' + (G ? G.uid++ : i), seed: Math.round(s * 1e6) / 1e6, type: t, size: t == 'gas' ? 5 + R() * 1.2 : 3 + R() * 1.2, orbit: 13 + i * 7.6, ph: R() * TAU, ring: t == 'gas' ? R() < .75 : R() < .12, moons: t == 'gas' ? 1 + (R() * 3 | 0) : R() * 2.2 | 0, belt: 0, sea: 0, temp: 0, st: [], ct: [], no: [] }; }
function newSystem(seed) { const R = rng(seed), n = 5 + (R() * 3 | 0), pl = []; for (let i = 0; i < n; i++) pl.push(newPlanet(R, i, i == 2 ? 'terra' : 0)); const b = 3 + (R() * 2 | 0); for (const p of pl.slice(b + 1)) p.orbit += 5; return { seed, star: pick(R, [C.yellow, C.orange, C.yellow, 0xff6a3a]), pl, belt: pl[b] ? pl[b].orbit + 6.2 : 0, name: planetName(hash(seed * 1e6, 3)) }; }
function newUniverse(seed) { G = null; const s = newSystem(seed); G = { v: 1, ...s, uid: 100, cur: { p: 2 }, city: {}, town: {}, nest: {} }; ensure(); return G; }
/* make sure there is always somewhere to go down to */
function ensure() {
  const c = G.cur; if (!G.pl[c.p]) c.p = 0; const p = curP(); if (TYPES[p.type].bands) { c.d = c.d || [0, 0, 1]; return; }
  if (!c.d) { const L = cities(p).filter(q => Math.abs(q.d[1]) < .62), best = (L.length ? L : cities(p)).slice().sort((a, b) => b.s - a.s)[0]; c.d = best ? best.d : [0, .3, .95]; c.e = 0; } c.d = unit(c.d); if (!c.e) { const q = nearest(p, c.d, .4); c.e = q ? q.d : c.d; c.c = 0; }
  if (!c.c || !townById(p, c.c, c.e)) { const q = nearest(p, c.e, .06, 1); c.c = q ? q.id : 0; c.t = 0; } if (!c.t) { c.t = homeTile(); c.a = 0; } if (!c.a) c.a = [8, 8];
}
/* start in a street with houses on it, if the place has one */
function homeTile() { if (!G.cur.c) return 0; const M = CITY.plan(); CITY.ck2 = 0; for (const k of [2, 3, 5, 0]) for (let r = 8; r < 26; r += 2) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + .8, x = Math.round(30 + Math.cos(a) * r), z = Math.round(30 + Math.sin(a) * r); if (M[z * CN + x] == k) return [x, z]; } return [30, 30]; }
function nearest(p, d, r, vil) { let b = null, bd = Math.cos(r); for (const c of [...cities(p), ...(vil ? villages(p, d, r) : [])]) { const q = dot(c.d, d); if (q > bd) { bd = q; b = c; } } return b; }

/* ---- a ball of bricks, studs pointing outward on all six sides ---- */
const quatFrom = (x, y) => { const z = cross(x, y), m = new THREE.Matrix4().makeBasis(V3(...x), V3(...y), V3(...z)), q = new THREE.Quaternion().setFromRotationMatrix(m); return [q.x, q.y, q.z, q.w]; };
function cubeBall(B, R, N, fn, core = .82) {
  const F = [[[1, 0, 0], [0, 0, -1]], [[-1, 0, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0]], [[0, -1, 0], [1, 0, 0]], [[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [-1, 0, 0]]];
  for (const [n, u] of F) { const v = cross(n, u), at = (i, j) => { const a = Math.tan((i / N * 2 - 1) * Math.PI / 4), b = Math.tan((j / N * 2 - 1) * Math.PI / 4); return unit([0, 1, 2].map(k => n[k] + u[k] * a + v[k] * b)); };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const d = at(i + .5, j + .5), a = at(i, j + .5), b = at(i + 1, j + .5), c = at(i + .5, j), e = at(i + .5, j + 1), w = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * R, h = Math.hypot(c[0] - e[0], c[1] - e[1], c[2] - e[2]) * R, t = fn(d); if (!t) continue; let x = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); const o = dot(x, d); x = unit([0, 1, 2].map(k => x[k] - d[k] * o)); const q = quatFrom(x, d), up = t.h * PL, bt = R * core, s = Math.min(w, h); B.part('box', d[0] * bt, d[1] * bt, d[2] * bt, w * 1.015, R - bt + up, h * 1.015, t.c, t.k || 0, q); const key = B.lk, dl = B.ld, r = R + up; if (!t.flat) B.stud(d[0] * r, d[1] * r, d[2] * r, t.sc ?? t.c, key, dl, q, s * .98); if (t.on) t.on(d, q, r, s, x); } }
}
const bandCol = (p, d) => { const g = GAS[p.seed * 977 % GAS.length | 0], P = permOf(p.seed), v = d[1] * 5.5 + noise(P, d[0] * 2, d[1] * 6, d[2] * 2) * 1.3; const spot = dot(d, unit([.7, -.3, .64])); return spot > .955 ? C.red : g[((Math.floor(v) % 4) + 4) % 4]; };
function ballOf(B, p, R, N) { const T = TYPES[p.type]; cubeBall(B, R, N, d => { if (T.bands) return { h: 0, c: bandCol(p, d) }; const h = height(p, d, 3), c = cover(p, d, h); return { h: isSea(c) ? 0 : 1 + (h > .3) + (h > .5), c: COV(p, c, .5), k: isSea(c) && T.glow ? 8 : 0 }; }); }

/* ---- SPACE ---- */
const SPACE = {
  key: 'space', name: 'Space', bg: ['#0a0f2c', '#1c1f55'], dark: 1, col: C.purple,
  tools: [['look', 'Look'], ['planet', 'Planet'], ['moon', 'Moon'], ['ring', 'Ring'], ['belt', 'Asteroids'], ['star', 'Change star'], ['rocket', 'Rocket'], ['erase', 'Remove']],
  hint: { look: 'Tap a planet to visit it', planet: 'Tap an empty orbit to build a planet', moon: 'Tap a planet to give it a moon', ring: 'Tap a planet to give it a ring', belt: 'Tap to scatter asteroids at that distance', star: 'Tap anywhere to change the star', rocket: 'Tap a planet to send a rocket there', erase: 'Tap a planet to remove it' },
  title: () => G.name + ' system', stats: () => `${G.pl.length} planets · ${G.pl.reduce((a, p) => a + p.moons, 0)} moons`,
  fit: () => ({ t: [0, 0, 0], r: 38, th: .5, ph: 1.02, min: 12, max: 190 }),
  build(g, prev, now) {
    const B = new Bricks(); cubeBall(B, 7, 9, d => ({ h: hash(d[0] * 99, d[1] * 99, d[2] * 99) * 1.6 | 0, c: mix(G.star, C.white, hash(d[0] * 77, d[1] * 77, 3) * .3), k: 8 })); this.orb = [];
    for (const p of G.pl) { const n = Math.round(p.orbit * TAU / 2.6); for (let i = 0; i < n; i++) { const a = i / n * TAU; B.part('cyl', Math.cos(a) * p.orbit, -.15, Math.sin(a) * p.orbit, .42, .15, .42, 0x4a5596, 0); } }
    if (G.belt) { const R = rng(hash(G.seed * 1e6, 6)); for (let i = 0; i < 190; i++) { const a = R() * TAU, r = G.belt + (R() + R() - 1) * 2.6, s = .4 + R() * R() * 1.1, c = pick(R, [C.dtan, C.grey, C.brown, C.lgrey]); B.part('box', Math.cos(a) * r, (R() - .5) * 1.8, Math.sin(a) * r, s * 1.4, s, s, c, 0, qE(0, R() * 6, R())); if (s > .7) B.stud(Math.cos(a) * r, 0, Math.sin(a) * r, c, 1, 1, QI, .01); } }
    g.add(B.mesh(prev, now));
    for (const p of G.pl) { const o = new THREE.Group(), s = new Bricks(); s.delay = (x, y, z) => .15 + p.orbit * .012 + hash(x * 9, y * 9, z * 9) * .3; ballOf(s, p, p.size, Math.max(4, Math.round(p.size * 1.6))); if (p.ring) { const c = pick(hash(p.seed * 1e6, 5), [[C.tan, C.dtan], [C.white, C.sky], [C.lav, C.pink]]); for (let q = 0; q < 2; q++) { const r = p.size * (1.45 + q * .32), n = Math.round(r * TAU / 1.05); for (let i = 0; i < n; i++) { const a = i / n * TAU; s.part('box', Math.cos(a) * r, 0, Math.sin(a) * r, 1, .22, p.size * .28, c[q], 0, qY(Math.PI / 2 - a)); } } }
      const ball = s.mesh(prev && prev.has(p.id) ? prev : null, now, !(prev && prev.has(p.id))); ball.rotation.z = (hash(p.seed * 1e6, 7) - .5) * .8; o.add(ball); const ms = []; for (let i = 0; i < p.moons; i++) { const b = new Bricks(), mc = pick(hash(p.seed * 1e6, i, 11), [C.lgrey, C.tan, C.white, C.sand]); cubeBall(b, .8 + hash(p.seed * 1e6, i, 12) * .5, 3, () => ({ h: 0, c: mc })); const m = b.mesh(null, now); o.add(m); ms.push(m); } g.add(o); this.orb.push({ p, o, ball, ms }); }
    const k = new Set(G.pl.map(p => p.id)); for (const q of g.children[0].userData.keys) k.add(q); this.keys = k; this.sh = herd('ship', 6); g.add(this.sh.m); this.pf = herd('puff', 60); g.add(this.pf.m); this.rk = this.rk || []; this.smoke = [];
  },
  where: (p, t) => { const a = p.ph + t * 1.1 / Math.pow(p.orbit / 13, 1.5) * .12; return [Math.cos(a) * p.orbit, 0, Math.sin(a) * p.orbit]; },
  tick(dt, t) {
    for (const q of this.orb) { const w = this.where(q.p, t); q.o.position.set(w[0], 0, w[2]); q.ball.rotation.y = t * .25; q.ms.forEach((m, i) => { const a = t * (.7 - i * .14) + i * 2.1, r = q.p.size * (q.p.ring ? 2.2 : 1.6) + 1 + i * 1.6; m.position.set(Math.cos(a) * r, Math.sin(a * .7) * .8, Math.sin(a) * r); }); }
    this.sh.start(); this.pf.start(); if (this.rk.length < 1 && Math.random() < dt * .1 && G.pl.length > 1) this.launch(pick(Math.random, G.pl), pick(Math.random, G.pl));
    for (const r of this.rk) { r.t += dt * .11; if (r.t > 1 || !G.pl.includes(r.b) || !G.pl.includes(r.a)) { r.x = 1; continue; } const A = this.where(r.a, t), Z = this.where(r.b, t), P = u => { const e = u * u * (3 - 2 * u); return V3(lerp(A[0], Z[0], e), Math.sin(u * Math.PI) * 9, lerp(A[2], Z[2], e)); }, a = P(r.t), b = P(Math.min(1, r.t + .01)).sub(a).normalize(); this.sh.putQ(a.x, a.y, a.z, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), b), .75, C.red); if (Math.random() < dt * 14) this.smoke.push([a.x, a.y, a.z, 1]); }
    this.rk = this.rk.filter(r => !r.x); for (const s of this.smoke) { s[3] -= dt * .7; this.pf.put(s[0], s[1], s[2], 0, .8 * s[3] + .1, C.white); } this.smoke = this.smoke.filter(s => s[3] > 0); this.sh.end(); this.pf.end();
  },
  launch(a, b) { if (a != b) this.rk.push({ a, b, t: 0 }); },
  pick(ray) { let best = null, bd = 1e9; for (const q of this.orb) { const s = new THREE.Sphere(q.o.position, Math.max(3, q.p.size * 1.35)), h = ray.intersectSphere(s, V3()); if (h) { const d = h.distanceTo(ray.origin); if (d < bd) { bd = d; best = { p: q.p, pos: q.o.position.clone() }; } } } const y = -ray.origin.y / ray.direction.y, w = ray.origin.clone().addScaledVector(ray.direction, y); if (best) return best; return y > 0 ? { r: Math.hypot(w.x, w.z), a: Math.atan2(w.z, w.x), pos: w } : null; },
  info: h => h.p ? { name: planetName(h.p.seed), sub: TYPES[h.p.type].n } : null, dive(h) { const i = G.pl.indexOf(h.p); if (i < 0) return 0; if (i != G.cur.p) G.cur = { p: i }; ensure(); return 1; }, focus: () => { const q = SPACE.orb && SPACE.orb[G.cur.p]; return q ? q.o.position.clone() : V3(); },
  use(tool, h, first, t) {
    if (!first) return 0; if (tool == 'star') { const L = [C.yellow, C.orange, C.white, 0xff6a3a, C.azure]; G.star = L[(L.indexOf(G.star) + 1) % L.length]; return 1; }
    if (tool == 'planet' && !h.p) { if (h.r < 10 || h.r > 90) return 'Too close to the star'; if (G.pl.length > 13) return 'That is as many planets as fit'; const n = newPlanet(Math.random, h.r / 9 | 0, pick(Math.random, TKEYS)); n.orbit = h.r; n.ph = h.a - t * 1.1 / Math.pow(h.r / 13, 1.5) * .12; const me = curP(); G.pl.push(n); G.pl.sort((a, b) => a.orbit - b.orbit); G.cur.p = G.pl.indexOf(me); return 1; }
    if (tool == 'belt') { G.belt = h.p ? h.p.orbit + 4 : clamp(h.r, 10, 90); return 1; } if (!h.p) return 0;
    if (tool == 'moon') { h.p.moons = (h.p.moons + 1) % 5; return 1; } if (tool == 'ring') { h.p.ring = !h.p.ring; return 1; } if (tool == 'rocket') { this.launch(G.pl.find(p => p != h.p) || h.p, h.p); return 0; }
    if (tool == 'erase') { if (G.pl.length < 2) return 'Leave at least one planet'; const me = curP(); G.pl = G.pl.filter(p => p != h.p); G.cur = me == h.p ? { p: 0 } : { ...G.cur, p: G.pl.indexOf(me) }; ensure(); return 1; } return 0;
  },
  remake() { newUniverse(Math.random()); this.rk = []; }
};

/* ---- WORLD ---- */
const RW = 17;
const WORLD = {
  key: 'world', name: 'World', bg: ['#17346b', '#3f78b8'], dark: 1, col: C.blue,
  tools: [['look', 'Look'], ['up', 'Raise land'], ['down', 'Sink land'], ['wood', 'Forest'], ['dry', 'Desert'], ['cold', 'Ice'], ['town', 'City'], ['seaup', 'Sea up'], ['seadn', 'Sea down'], ['hot', 'Warmer'], ['cool', 'Colder'], ['erase', 'Undo here']],
  hint: { look: 'Tap a place to land there', up: 'Draw new land on the globe', down: 'Draw to sink land into the sea', wood: 'Draw forests', dry: 'Draw deserts', cold: 'Draw ice', town: 'Tap land to found a city', erase: 'Draw over your changes to remove them' },
  now: { seaup: p => p.sea = Math.min(6, p.sea + 1), seadn: p => p.sea = Math.max(-6, p.sea - 1), hot: p => p.temp = Math.min(6, p.temp + 1), cool: p => p.temp = Math.max(-6, p.temp - 1) },
  title: () => planetName(curP().seed), stats() { const p = curP(); return TYPES[p.type].bands ? 'Gas giant · no solid ground' : `${TYPES[p.type].n} · ${Math.round((this.land || 0) * 100)}% land · ${cities(p).length} cities`; },
  fit: () => ({ t: [0, 0, 0], r: 21, th: 0, ph: 1.25, min: 25, max: 150 }), brush: .16,
  build(g, prev, now) {
    const p = curP(), T = TYPES[p.type], B = new Bricks(), P = permOf(p.seed); let land = 0, n = 0; B.delay = (x, y, z) => .1 + (y / RW + 1) * .28 + hash(x * 9, y * 9, z * 9) * .15;
    cubeBall(B, RW, 26, d => {
      n++; if (T.bands) return { h: Math.abs(d[1] * 9 % 1) > .5 ? 1 : 0, c: bandCol(p, d) }; const h = height(p, d, 5), c = cover(p, d, h), sea = isSea(c), r = hash(d[0] * 99, d[1] * 99, d[2] * 99); if (!sea && c != 10) land++; const up = sea ? 0 : c == 10 ? 1 : Math.round(1 + clamp(h, 0, .9) * 7);
      return { h: up, c: COV(p, c, r), k: sea ? (T.glow ? 8 : 4) : 0, on: c == 5 && r < .5 ? (d, q, R, s) => B.part('cone', d[0] * R, d[1] * R, d[2] * R, s * .85, s * (1 + r), s * .85, pick(r * 2, T.tree), 0, q) : null };
    }); this.land = land / n;
    if (!T.bands) for (const c of cities(p)) { if (c.s < .42) continue; const d = c.d, R = RW + Math.round(1 + clamp(height(p, d, 5), 0, .75) * 13) * PL, b = basis(d), q = quatFrom(b.e, d); const m = c.s > .7 ? 5 : c.s > .45 ? 3 : 2; for (let i = 0; i < m; i++) { const a = i * 2.4, r = i ? .5 : 0, o = [0, 1, 2].map(k => d[k] * R + (b.e[k] * Math.cos(a) + b.n[k] * Math.sin(a)) * r); B.part('box', ...o, .42, (i ? .5 : 1) * (.7 + c.s * 1.5), .42, i & 1 ? C.lgrey : C.white, 3, q); } }
    this.ball = new THREE.Group(); const m = B.mesh(prev, now); this.keys = m.userData.keys; this.ball.add(m); g.add(this.ball); this.ball.rotation.y = this.spin = prev ? this.spin : -Math.atan2(G.cur.d ? G.cur.d[0] : 0, G.cur.d ? G.cur.d[2] : 1);
    this.cl = new THREE.Group(); if (!T.bands && p.type != 'lava') { const K = new Bricks(), R = rng(hash(p.seed * 1e6, 17)); for (let i = 0; i < 17; i++) { const y = R() * 1.6 - .8, a = R() * TAU, q = Math.sqrt(1 - y * y), d = [q * Math.cos(a), y, q * Math.sin(a)], b = basis(d), Q = quatFrom(b.e, d); for (let j = 0, m = 2 + R() * 4 | 0; j < m; j++) { const e = (j - m / 2) * 1.5, f = (R() - .5) * 1.6, o = [0, 1, 2].map(k => d[k] * (RW + 5) + b.e[k] * e + b.n[k] * f); K.part('box', ...o, 2, .4, 2, C.white, 0, Q); for (const [s, t] of [[-.5, -.5], [.5, .5], [.5, -.5], [-.5, .5]]) K.stud(...[0, 1, 2].map(k => o[k] + d[k] * .4 + b.e[k] * s + b.n[k] * t), C.white, K.lk, K.ld, Q); } } this.cl.add(K.mesh(prev && prev.has('cl' + p.id) ? prev : null, now, !(prev && prev.has('cl' + p.id)))); this.keys.add('cl' + p.id); } g.add(this.cl);
    if (p.ring) { const K = new Bricks(); for (let q = 0; q < 2; q++) { const r = RW * (1.5 + q * .22), n = Math.round(r * TAU / 2.05); for (let i = 0; i < n; i++) { const a = i / n * TAU; K.part('box', Math.cos(a) * r, 0, Math.sin(a) * r, 2, .4, 3, q ? C.dtan : C.tan, 0, qY(Math.PI / 2 - a)); } } const m = K.mesh(null, now, !prev); m.rotation.z = .32; g.add(m); }
    this.sat = herd('plane', 8); g.add(this.sat.m); this.fly = [...Array(TYPES[p.type].bands ? 0 : 5)].map((_, i) => { const a = unit([Math.sin(i * 2.4), Math.cos(i * 1.7) * .8, Math.cos(i * 3.1)]); return { a, b: basis(a), s: .10 + (i % 3) * .03, o: i }; });
  },
  tick(dt, t, look) { if (look) this.spin += dt * .05; this.ball.rotation.y = this.spin; this.cl.rotation.y = this.spin + t * .018; this.sat.start(); for (const f of this.fly) { const a = f.o + t * f.s, R = RW + 6.6, p = [0, 1, 2].map(k => (f.b.e[k] * Math.cos(a) + f.b.n[k] * Math.sin(a))), v = [0, 1, 2].map(k => (-f.b.e[k] * Math.sin(a) + f.b.n[k] * Math.cos(a))); const q = quatFrom(v, p); this.sat.putQ(p[0] * R, p[1] * R, p[2] * R, new THREE.Quaternion(...q), .62, C.red); } this.sat.end(); },
  pick(ray) { const h = ray.intersectSphere(new THREE.Sphere(V3(), RW + 1.2), V3()); if (!h) return null; const q = h.clone().applyAxisAngle(V3(0, 1, 0), -this.spin); return { d: unit([q.x, q.y, q.z]), pos: h }; },
  info(h) { const p = curP(); if (TYPES[p.type].bands) return { name: 'All cloud', sub: 'No ground to stand on', no: 1 }; const c = nearest(p, h.d, .16), v = cover(p, h.d, height(p, h.d, 5)); return { name: c ? 'Near ' + townName(c.seed) : isSea(v) ? 'Open sea' : landName(hash(h.d[0] * 9 | 0, h.d[1] * 9 | 0, h.d[2] * 9 | 0)), sub: ['Deep sea', 'Sea', 'Shallows', 'Coast', 'Grassland', 'Forest', 'Desert', 'Mountains', 'High peaks', 'Ice', 'Sea ice'][v] }; },
  dive(h) { if (TYPES[curP().type].bands) return 0; const d = h.d.slice(); d[1] = clamp(d[1], -.9, .9); G.cur = { p: G.cur.p, d: unit(d) }; ensure(); return 1; }, focus: () => { const d = G.cur.d || [0, 0, 1]; return V3(...d).applyAxisAngle(V3(0, 1, 0), WORLD.spin || 0).multiplyScalar(RW); },
  use(tool, h, first) { return stamp(tool, h.d, this.brush, first); },
  remake() { const p = curP(), n = newPlanet(Math.random, G.cur.p, pick(Math.random, TKEYS.filter(t => t != 'gas' && t != p.type))); n.orbit = p.orbit; n.ph = p.ph; G.pl[G.cur.p] = n; G.cur = { p: G.cur.p }; ensure(); }
};
/* one brush for globe, continent and country: it writes onto the planet itself */
function stamp(tool, d, r, first) {
  const p = curP(); if (TYPES[p.type].bands) return 'Gas giants have no ground'; d = d.map(x => Math.round(x * 1e5) / 1e5);
  if (tool == 'town') { if (!first) return 0; if (height(p, d, 9) < 0) return 'Cities need dry land'; p.ct.push({ id: 'u' + G.uid++, d: unit(d), s: .55 + Math.random() * .4, seed: Math.random() }); return 1; }
  if (tool == 'erase') { const n = p.st.length + p.ct.length; p.st = p.st.filter(s => dot(s.d, d) < Math.cos(Math.max(r, s.r * .6))); p.ct = p.ct.filter(c => dot(c.d, d) < Math.cos(r * .6)); if (first) { const c = nearest(p, d, r * .5, r < .1); if (c) p.no.push(c.id); } return n != p.st.length + p.ct.length || first ? 1 : 0; }
  if (p.st.length > 420) p.st.splice(0, 40); const k = tool == 'up' || tool == 'down' ? 'up' : tool, a = (tool == 'up' ? .15 : -.17) * (r > .1 ? 1 : r > .04 ? .75 : .42); p.st.push({ d, r, c: Math.cos(r), k, a }); return 1;
}
