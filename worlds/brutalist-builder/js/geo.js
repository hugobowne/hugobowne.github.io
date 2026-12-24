/* geo.js: turns a building description into concrete, glass and planting.
   Everything is emitted in a "face frame": u runs along a wall, y is up, d points out of the wall.
   X() then applies bend, floor twist and the building's own position, so one kit of parts
   works for straight slabs, crescents, drums and twisted towers. */
const BAY = 3.6, FLR = 3.2, GND = 4.4, NECK = 1.1, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const hash = (...a) => { let h = 2166136261; for (const v of a) { h ^= (v * 7919 | 0) + 0x9e37; h = Math.imul(h, 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const rng = s => { let a = (s * 4294967296) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/* surface kinds read by the concrete shader */
const K = { board: 0, rib: 1, panel: 2, paint: 3, gravel: 4, plain: 5, metal: 6, wood: 7 };
const TONES = [[186, 181, 170], [165, 166, 164], [203, 188, 160], [196, 172, 156], [124, 122, 118], [216, 213, 204]];
const TONE_NAMES = ['Warm grey', 'Cool grey', 'Buff', 'Pink aggregate', 'Dark', 'Pale'];
const ACCENTS = [['#b9402a', '#d98a2b', '#2f5d8a', '#d9c23a'], ['#b8452e', '#c65a33', '#a63a2a'], ['#2f5d8a', '#3f7597', '#24507c'], ['#d9a52b', '#e0b84a', '#cf8f2a'], ['#5f7a4a', '#74895a', '#4d6a44'], null];
const ACC_NAMES = ['Mixed', 'Brick red', 'Blue', 'Ochre', 'Olive', 'None'];
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const FRAMES = [[226, 224, 216], [92, 66, 46], [44, 46, 48]];

class Buf {
  constructor(n, extra) { this.cap = n; this.extra = extra; this.alloc(n); this.reset(); }
  alloc(n) { const g = (o, T, s) => { const a = new T(n * s); if (o) a.set(o); return a; };
    this.p = g(this.p, Float32Array, 3); this.nm = g(this.nm, Int8Array, 4); this.s = g(this.s, Float32Array, 3); this.c = g(this.c, Uint8Array, 4); this.ix = g(this.ix, Uint32Array, 1.5); this.cap = n; }
  reset() { this.n = 0; this.i = 0; }
  need() { if (this.n + 4 > this.cap) this.alloc(this.cap * 2); }
  geom() {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nm.slice(0, n * 4), 4, true));
    g.setAttribute('aS', new THREE.BufferAttribute(this.s.slice(0, n * 3), 3));
    g.setAttribute('aC', new THREE.BufferAttribute(this.c.slice(0, n * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(this.ix.slice(0, this.i), 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
const CB = new Buf(262144), GB = new Buf(16384), PB = new Buf(8192);
let proxyInfo = [], bushes = [];

/* ---- current frame ---- */
const fr = { rx: 1, rz: 0, nx: 0, nz: 1, pl: 0 };
let bk = 0, tc = 1, ts = 0, gx = 0, gy = 0, gz = 0, gc = 1, gs = 0, aoD = false, aoM = 1, col = TONES[0], kind = 0, sOff = 0;
const o3 = [0, 0, 0];
function X(u, y, d) {
  let x = u * fr.rx + (fr.pl + d) * fr.nx, z = u * fr.rz + (fr.pl + d) * fr.nz;
  if (bk) { const R = 1 / bk, a = x * bk; x = (R + z) * Math.sin(a); z = (R + z) * Math.cos(a) - R; }
  const a = x * tc + z * ts, b = -x * ts + z * tc;
  o3[0] = a * gc + b * gs + gx; o3[1] = y + gy; o3[2] = -a * gs + b * gc + gz; return o3;
}
const SIDE = [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0]];
function face(s, r) { const S = SIDE[s]; fr.rx = S[0]; fr.rz = S[1]; fr.nx = S[2]; fr.nz = S[3]; fr.pl = s == 0 ? r.z1 : s == 1 ? r.x1 : s == 2 ? -r.z0 : -r.x0; sOff = s * 17.3; aoD = true; }
function plan() { fr.rx = 1; fr.rz = 0; fr.nx = 0; fr.nz = 1; fr.pl = 0; sOff = 0; aoD = false; }
function place(x, y, z, rot) { gx = x; gy = y; gz = z; gc = Math.cos(rot); gs = Math.sin(rot); }
function twist(a) { tc = Math.cos(a); ts = Math.sin(a); }
const range = (s, r) => s == 0 ? [r.x0, r.x1] : s == 1 ? [-r.z1, -r.z0] : s == 2 ? [-r.x1, -r.x0] : [r.z0, r.z1];

/* one quad, corners counter-clockwise seen from outside */
const P = new Float64Array(12), Lc = new Float64Array(12);
function quad(a, b, c, d, B = CB) {
  B.need(); const n = B.n, pts = [a, b, c, d];
  for (let i = 0; i < 4; i++) { const q = pts[i]; X(q[0], q[1], q[2]); P[i * 3] = o3[0]; P[i * 3 + 1] = o3[1]; P[i * 3 + 2] = o3[2]; }
  const ax = P[6] - P[0], ay = P[7] - P[1], az = P[8] - P[2], bx = P[9] - P[3], by = P[10] - P[4], bz = P[11] - P[5];
  let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz); if (L < 1e-7) return; nx /= L; ny /= L; nz /= L;
  /* flat texture coordinates from the unbent shape, so board marks follow a curve */
  const ux = c[0] - a[0], uy = c[1] - a[1], ud = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vd = d[2] - b[2];
  const lu = Math.abs(uy * vd - ud * vy), ly = Math.abs(ud * vx - ux * vd), ld = Math.abs(ux * vy - uy * vx);
  const m = ly > lu && ly > ld ? 1 : ld >= lu ? 0 : 2;
  B.p.set(P, n * 3);
  for (let i = 0; i < 4; i++) {
    const q = pts[i], j = (n + i) * 4, k = (n + i) * 3;
    B.nm[j] = nx * 127; B.nm[j + 1] = ny * 127; B.nm[j + 2] = nz * 127;
    B.s[k] = (m == 2 ? q[2] : q[0]) + sOff; B.s[k + 1] = m == 1 ? q[2] : q[1] + gy; B.s[k + 2] = kind;
    let ao = aoM; if (aoD) ao *= 1 - .66 * Math.pow(clamp(-q[2] / 1.9, 0, 1), .8); if (ny < -.5) ao *= .72;
    const wy = P[i * 3 + 1]; if (wy < 2.5 && ny > -.5 && ny < .5) ao *= .72 + .28 * Math.max(0, wy) / 2.5;
    B.c[j] = col[0]; B.c[j + 1] = col[1]; B.c[j + 2] = col[2]; B.c[j + 3] = ao * 255;
  }
  const I = B.ix; let e = B.i; I[e++] = n; I[e++] = n + 1; I[e++] = n + 2; I[e++] = n; I[e++] = n + 2; I[e++] = n + 3; B.i = e; B.n += 4;
}
/* face bits: 1 front 2 back 4 left 8 right 16 top 32 bottom */
const FR = 1, BK = 2, LT = 4, RT = 8, TP = 16, BT = 32, ALL = 63;
/* a block whose top may differ from its bottom */
function fru(u0, d0, u1, d1, y0, U0, D0, U1, D1, y1, m = ALL) {
  if (m & 1) quad([u0, y0, d1], [u1, y0, d1], [U1, y1, D1], [U0, y1, D1]);
  if (m & 2) quad([u1, y0, d0], [u0, y0, d0], [U0, y1, D0], [U1, y1, D0]);
  if (m & 4) quad([u0, y0, d0], [u0, y0, d1], [U0, y1, D1], [U0, y1, D0]);
  if (m & 8) quad([u1, y0, d1], [u1, y0, d0], [U1, y1, D0], [U1, y1, D1]);
  if (m & 16) quad([U0, y1, D1], [U1, y1, D1], [U1, y1, D0], [U0, y1, D0]);
  if (m & 32) quad([u0, y0, d0], [u1, y0, d0], [u1, y0, d1], [u0, y0, d1]);
}
const box = (u0, y0, d0, u1, y1, d1, m) => fru(u0, d0, u1, d1, y0, u0, d0, u1, d1, y1, m);
const wall = (u0, y0, u1, y1, d) => { if (u1 - u0 > .01 && y1 - y0 > .01) quad([u0, y0, d], [u1, y0, d], [u1, y1, d], [u0, y1, d]); };
const deck = (u0, d0, u1, d1, y) => quad([u0, y, d1], [u1, y, d1], [u1, y, d0], [u0, y, d0]);
const soffit = (u0, d0, u1, d1, y) => quad([u0, y, d0], [u1, y, d0], [u1, y, d1], [u0, y, d1]);
const use = (c, k) => { col = c; kind = k; };

/* glass: the shader draws a room behind each pane, so it needs the pane's place in its room */
function glass(u0, y0, u1, y1, d, cu0, cu1, fy, rnd) {
  if (u1 - u0 < .02 || y1 - y0 < .02) return;
  const n = GB.n, sv = kind; kind = rnd; quad([u0, y0, d], [u1, y0, d], [u1, y1, d], [u0, y1, d], GB); kind = sv;
  if (GB.n == n) return; const S = GB.s, us = [u0, u1, u1, u0], ys = [y0, y0, y1, y1];
  for (let i = 0; i < 4; i++) { S[(n + i) * 3] = (us[i] - cu0) / (cu1 - cu0); S[(n + i) * 3 + 1] = (ys[i] - fy) / FLR; }
}
let frameC = FRAMES[0];
function bars(us, ys, u0, u1, y0, y1, d, w = .07) { const c = col, k = kind; use(frameC, K.metal);
  for (const u of us) wall(u - w / 2, y0, u + w / 2, y1, d + .06); for (const y of ys) wall(u0, y - w / 2, u1, y + w / 2, d + .065); col = c; kind = k; }
/* a wall with an opening cut in it; the reveal slopes back to the glass */
function opening(u0, y0, u1, y1, a0, b0, a1, b1, d, sp, back, cu0, cu1, fy, rnd, mull) {
  const k = kind; wall(u0, y0, a0, y1, d); wall(a1, y0, u1, y1, d); wall(a0, y0, a1, b0, d); wall(a0, b1, a1, y1, d);
  const A0 = a0 + sp, A1 = a1 - sp, B0 = b0 + sp * 1.3, B1 = b1 - sp * .5; kind = K.plain;
  quad([a0, b0, d], [a1, b0, d], [A1, B0, back], [A0, B0, back]); quad([A0, B1, back], [A1, B1, back], [a1, b1, d], [a0, b1, d]);
  quad([a0, b0, d], [A0, B0, back], [A0, B1, back], [a0, b1, d]); quad([A1, B0, back], [a1, b0, d], [a1, b1, d], [A1, B1, back]);
  glass(A0, B0, A1, B1, back, cu0, cu1, fy, rnd);
  const f = [A0 + .04, A1 - .04]; if (mull && A1 - A0 > 1.2) f.push((A0 + A1) / 2); bars(f, [B0 + .04, B1 - .04], A0, A1, B0, B1, back); kind = k;
}

/* ---- the kit of facade bays ---- */
const CELLS = [
  ['loggia', 'Balcony'], ['crate', 'Sunshade'], ['ribbon', 'Ribbon'], ['hood', 'Hooded'], ['fins', 'Fins'],
  ['punch', 'Punched'], ['pod', 'Pod'], ['void', 'Carve'], ['slit', 'Slit'], ['blank', 'Blank']];
const cellIx = {}; CELLS.forEach((c, i) => cellIx[c[0]] = i);

/* c: {u0,u1,y0,y1,f,i,l,r,b,t (neighbouring types), eL,eR (end of wall)} */
function cell(type, c, v, id) {
  const { u0, u1, y0, y1 } = c, w = u1 - u0, um = (u0 + u1) / 2, h1 = hash(id, 1), h2 = hash(id, 2), rnd = hash(id, 3), T = v._tone, M = v.fin;
  use(T, K.plain);
  if (w < 1.3 && type != 'blank') type = 'blank';
  switch (type) {
    case 'loggia': {
      const D = 1.5, q = .13, s = .3, a = u0 + q, b = u1 - q;
      wall(u0, y0, a, y1, 0); wall(b, y0, u1, y1, 0);
      const pal = v._acc; if (pal) { const cc = pal[h1 * pal.length | 0]; quad([a, y0, 0], [a, y0, -.32], [a, y1, -.32], [a, y1, 0]); quad([b, y0, -.32], [b, y0, 0], [b, y1, 0], [b, y1, -.32]); use(cc, K.paint); quad([a, y0, -.32], [a, y0, -D], [a, y1, -D], [a, y1, -.32]); quad([b, y0, -D], [b, y0, -.32], [b, y1, -.32], [b, y1, -D]); use(T, K.plain); }
      else { quad([a, y0, 0], [a, y0, -D], [a, y1, -D], [a, y1, 0]); quad([b, y0, -D], [b, y0, 0], [b, y1, 0], [b, y1, -D]); }
      wall(a, y0, b, y0 + s, 0); deck(a, -D, b, 0, y0 + s); soffit(a, -D, b, 0, y1);
      glass(a, y0 + s, b, y1, -D, u0, u1, y0, rnd); const g = a + (b - a) * (h2 < .5 ? .36 : .64);
      bars([a + .04, g, b - .04], [y1 - .62, y0 + s + .04], a, b, y0 + s, y1, -D);
      const ps = v.rail;
      if (ps == 0) box(a + .02, y0 + s + .1, -.16, b - .02, y0 + 1.32, -.04, FR | BK | TP | BT);
      else if (ps == 1) { for (let k = 0; k < 3; k++) box(a, y0 + s + .08 + k * .34, -.14, b, y0 + s + .32 + k * .34, -.02, FR | BK | TP | BT); }
      else { box(a, y0 + s, -.14, b, y0 + .95, 0, FR | BK | TP); use(FRAMES[2], K.metal); box(a, y0 + 1.27, -.1, b, y0 + 1.33, -.04, FR | TP | BK); }
      if (h2 > .84) bushes.push([lerp(a + .6, b - .6, h1), y0 + 1.35, -.35, .5]);
      break;
    }
    case 'crate': {
      const D = 1.15, q = .11, s = .24;
      for (const [a, b, L, R] of [[u0, u0 + q, 0, 1], [um - .07, um + .07, 1, 1], [u1 - q, u1, 1, 0]]) box(a, y0, -D, b, y1, 0, FR | (L ? LT : 0) | (R ? RT : 0));
      for (const [a, b] of [[u0 + q, um - .07], [um + .07, u1 - q]]) {
        wall(a, y0, b, y0 + s, -.05); deck(a, -D, b, -.05, y0 + s); soffit(a, -D, b, -.05, y1);
        box(a, y0 + 2.02, -D + .1, b, y0 + 2.14, -.12, FR | TP | BT); wall(a, y0 + s, b, y0 + .85, -D + .12); deck(a, -D, b, -D + .12, y0 + .85);
        glass(a, y0 + .85, b, y1, -D, u0, u1, y0, rnd); bars([a + .04, b - .04], [y0 + 2.6], a, b, y0 + .85, y1, -D);
      }
      break;
    }
    case 'fins': {
      const D = .95, n = Math.max(2, Math.round(w / .9)), cap = (c.f == 0 || v._open ? BT : 0) | (c.f == v.nf - 1 || v._open ? TP : 0);
      for (let k = 0; k < n; k++) { const a = u0 + (k + .5) * w / n; fru(a - .13, -D, a + .13, .3, y0, a - .13, -D, a + .13, .3, y1, FR | LT | RT | cap); }
      wall(u0, y0, u1, y0 + .62, -D + .3); deck(u0, -D, u1, -D + .3, y0 + .62); wall(u0, y1 - .22, u1, y1, -D + .3); soffit(u0, -D, u1, -D + .3, y1 - .22);
      if (c.f == v.nf - 1 || v._open) soffit(u0, -D + .3, u1, 0, y1); if (c.f == 0 || v._open) deck(u0, -D + .3, u1, 0, y0);
      if (c.l != 'fins') quad([u0, y0, 0], [u0, y0, -D], [u0, y1, -D], [u0, y1, 0]); if (c.r != 'fins') quad([u1, y0, -D], [u1, y0, 0], [u1, y1, 0], [u1, y1, -D]);
      glass(u0, y0 + .62, u1, y1 - .22, -D, u0, u1, y0, rnd); break;
    }
    case 'ribbon': {
      const D = .5, a = y0 + 1.1, b = y1 - .38; kind = M; wall(u0, y0, u1, a, 0); kind = K.plain; quad([u0, a, 0], [u1, a, 0], [u1, a + .1, -D], [u0, a + .1, -D]);
      kind = M; wall(u0, b, u1, y1, 0); kind = K.plain; soffit(u0, -D, u1, 0, b);
      if (c.l != 'ribbon' || c.eL) quad([u0, a, 0], [u0, a, -D], [u0, b, -D], [u0, b, 0]); if (c.r != 'ribbon' || c.eR) quad([u1, a, -D], [u1, a, 0], [u1, b, 0], [u1, b, -D]);
      glass(u0, a, u1, b, -D, u0, u1, y0, rnd); bars([u0, u0 + w * .33, u0 + w * .67, u1], [a + .13, b - .04], u0, u1, a, b, -D, .08); break;
    }
    case 'hood': {
      const E = .34, k = .16, a = u0 + k, b = u1 - k, lo = y0 + k, hi = y1 - k, sl = (h1 - .5) * .25, A = u0 + .82 + sl, B = u1 - .82 + sl, C = y0 + 1.12, H = y1 - .62, D = -.62;
      wall(u0, y0, a, y1, E); wall(b, y0, u1, y1, E); wall(a, y0, b, lo, E); wall(a, hi, b, y1, E);
      quad([a, lo, E], [b, lo, E], [B, C, D], [A, C, D]); quad([A, H, D], [B, H, D], [b, hi, E], [a, hi, E]); quad([a, lo, E], [A, C, D], [A, H, D], [a, hi, E]); quad([B, C, D], [b, lo, E], [b, hi, E], [B, H, D]);
      glass(A, C, B, H, D, u0, u1, y0, rnd); bars([A + .04, B - .04, (A + B) / 2], [C + .04, H - .04], A, B, C, H, D);
      if (c.l != 'hood' || c.eL) quad([u0, y0, 0], [u0, y0, E], [u0, y1, E], [u0, y1, 0]); if (c.r != 'hood' || c.eR) quad([u1, y0, E], [u1, y0, 0], [u1, y1, 0], [u1, y1, E]);
      if (c.b != 'hood') soffit(u0, 0, u1, E, y0); if (c.t != 'hood') deck(u0, 0, u1, E, y1); break;
    }
    case 'punch': {
      kind = M; const p = h1 * 5 | 0, S = [[.5, 1.45, .95, 1.5], [.36, .72, .45, 2.2], [.5, 2.5, 1.75, .8], [.66, .62, .45, 2.2], [.4, 1.1, 1.1, 1.1]][p];
      const m = u0 + w * S[0], hw = Math.min(S[1] / 2, w / 2 - .3); opening(u0, y0, u1, y1, m - hw - .16, y0 + S[2] - .12, m + hw + .16, y0 + S[2] + S[3] + .1, 0, .16, -.6, u0, u1, y0, rnd, 1); break;
    }
    case 'pod': {
      kind = M; wall(u0, y0, u1, y1, 0); kind = K.plain; const E = 1.5, a = u0 + .3, b = u1 - .3, lo = y0 + .3, hi = y1 - .22;
      opening(a, lo, b, hi, a + .2, lo + .3, b - .2, hi - .2, E, .06, E - .45, u0, u1, y0, rnd, 1);
      quad([a, lo, 0], [a, lo, E], [a, hi, E], [a, hi, 0]); quad([b, lo, E], [b, lo, 0], [b, hi, 0], [b, hi, E]); deck(a, 0, b, E, hi); aoM = .8; soffit(a, 0, b, E, lo); aoM = 1; break;
    }
    case 'slit': {
      kind = M; const m = um, a = m - .28, b = m + .28; wall(u0, y0, a, y1, 0); wall(b, y0, u1, y1, 0); kind = K.plain;
      quad([a, y0, 0], [a, y0, -.5], [a, y1, -.5], [a, y1, 0]); quad([b, y0, -.5], [b, y0, 0], [b, y1, 0], [b, y1, -.5]);
      glass(a, y0, b, y1, -.5, u0, u1, y0, rnd); bars([], [y0 + .1, y0 + 1.65], a, b, y0, y1, -.5, .12);
      if (c.t != 'slit') soffit(a, -.5, b, 0, y1); if (c.b != 'slit') deck(a, -.5, b, 0, y0); break;
    }
    case 'void': {
      const D = v._vd[c.s & 1], a = c.eL ? u0 + Math.min(1.55, w * .4) : u0, b = c.eR ? u1 - Math.min(1.55, w * .4) : u1, q = .2;
      kind = M; if (a > u0) wall(u0, y0, a, y1, 0); if (b < u1) wall(b, y0, u1, y1, 0); kind = K.plain;
      const wl = c.l != 'void' || c.eL, wr = c.r != 'void' || c.eR, dn = c.b != 'void', up = c.t != 'void', A = a + (wl ? q : 0), B = b - (wr ? q : 0), L = y0 + (dn ? .3 : 0);
      if (wl) { wall(a, y0, A, y1, 0); quad([A, y0, 0], [A, y0, -D], [A, y1, -D], [A, y1, 0]); } if (wr) { wall(B, y0, b, y1, 0); quad([B, y0, -D], [B, y0, 0], [B, y1, 0], [B, y1, -D]); }
      if (dn) { wall(A, y0, B, L, 0); deck(A, -D, B, 0, L); box(A, L, -.2, B, L + .95, -.05, FR | BK | TP); if (h1 < .5) bushes.push([lerp(A + .5, B - .5, h2), L + .5, -.9, .9]); }
      if (up) soffit(A, -D, B, 0, y1); const g = lerp(A, B, .28);
      if (h2 < .3) { wall(A, L, g, y1, -D); glass(g, L, B, y1, -D, u0, u1, y0, rnd); } else glass(A, L, B, y1, -D, u0, u1, y0, rnd);
      bars([A + .05, g, lerp(A, B, .64), B - .05], [y1 - .05, L + .05], A, B, L, y1, -D, .09); break;
    }
    default: kind = M; wall(u0, y0, u1, y1, 0);
  }
}

/* ---- building maths ---- */
const baseH = v => v.on ? NECK : v.lift ? 3.2 + v.lift * 2.4 : GND;
const topH = v => baseH(v) + v.nf * FLR;
function rect(v, f) {
  const W = v.nx * BAY, D = v.nz * BAY, s = v.step, r = { x0: -W / 2 + s[3] * f, x1: W / 2 - s[1] * f, z0: -D / 2 + s[2] * f, z1: D / 2 - s[0] * f };
  const fit = (a, b, A, B, m) => { if (B - A >= m) return [A, B]; const t = (b - a - m) / Math.max(.01, (b - a) - (B - A)); return [a + (A - a) * t, b + (B - b) * t]; };
  [r.x0, r.x1] = fit(-W / 2, W / 2, r.x0, r.x1, Math.min(W, BAY * 1.5)); [r.z0, r.z1] = fit(-D / 2, D / 2, r.z0, r.z1, Math.min(D, BAY * 1.5)); return r;
}
const turn = (v, f) => v.nf > 1 ? v.twist * Math.PI / 180 * f / (v.nf - 1) : 0;
/* world point on a wall */
function wp(v, s, u, y, d, f = 0) { const r = rect(v, f); bk = v.bend; twist(turn(v, f)); place(v.x, v.y, v.z, v.rot); face(s, r); const p = X(u, y, d); return new THREE.Vector3(p[0], p[1], p[2]); }
function wpPlan(v, x, y, z, f = 0) { bk = v.bend; twist(turn(v, f)); place(v.x, v.y, v.z, v.rot); plan(); const p = X(x, y, z); return new THREE.Vector3(p[0], p[1], p[2]); }
function footprint(v, f = 0) { const r = rect(v, f), n = v.bend ? Math.max(4, v.nx) : 1, o = []; for (let i = 0; i <= n; i++) o.push([lerp(r.x0, r.x1, i / n), r.z1]); for (let i = n; i >= 0; i--) o.push([lerp(r.x0, r.x1, i / n), r.z0]); return o.map(([x, z]) => { const p = wpPlan(v, x, 0, z, f); return [p.x, p.z]; }); }
const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) != (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
function polyDist(x, z, p) { if (inPoly(x, z, p)) return 0; let m = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], bx = p[i][0] - ax, bz = p[i][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1), 0, 1); m = Math.min(m, Math.hypot(x - ax - bx * t, z - az - bz * t)); } return m; }
function clip(sub, cl) { if (area(cl) < 0) cl = cl.slice().reverse(); let o = sub; for (let i = 0; i < cl.length && o.length; i++) { const a = cl[i], b = cl[(i + 1) % cl.length], ins = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0, q = o; o = []; for (let j = 0; j < q.length; j++) { const p = q[j], n = q[(j + 1) % q.length], ip = ins(p), iN = ins(n); if (ip) o.push(p); if (ip != iN) { const d1 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), d2 = (b[0] - a[0]) * (n[1] - a[1]) - (b[1] - a[1]) * (n[0] - a[0]), t = d1 / (d1 - d2); o.push([lerp(p[0], n[0], t), lerp(p[1], n[1], t)]); } } } return o; }

/* which bay type goes where: main type A, second type B, a rule for mixing them, then anything painted by hand */
const PATTERNS = ['plain', 'bands', 'strips', 'checker', 'crown', 'scatter', 'stagger', 'frame'];
function typeAt(v, s, f, i, n) {
  const k = v.ov[s + '|' + f + '|' + i]; if (k) return k;
  if (s & 1 && v.E && v.E != '-') return v.E == 'spine' ? (i == ((n / 2) | 0) + (v.oz || 0) ? 'slit' : 'blank') : v.E;
  const A = v.A, B = v.B, q = (v.seed * 97 | 0) % 7;
  switch (v.pat) {
    case 1: return (f + q) % 4 == 3 ? B : A;
    case 2: return ((i + q) % (3 + q % 3) + 12) % (3 + q % 3) == 0 ? B : A;
    case 3: return (f + i) & 1 ? B : A;
    case 4: return f >= v.nf - (v.nf > 8 ? 2 : 1) ? B : A;
    case 5: return hash(v.seed * 1e4, s, f, i) < .22 ? B : A;
    case 6: return (((Math.floor(i / 2) + f) % 3) + 3) % 3 == 0 ? B : A;
    case 7: { const o = (s & 1 ? v.oz : v.ox) || 0; return f == 0 || f == v.nf - 1 || i == o || i == o + n - 1 ? B : A; }
  }
  return A;
}
/* bay lines along one wall of one floor. ids stay put when a wall is pulled */
function bays(v, s, r, trim) {
  const [a0, b0] = range(s, r), a = a0 + trim, b = b0 - trim, half = (s & 1 ? v.nz : v.nx) * BAY / 2, L = [a], out = []; if (b - a < .3) return out;
  for (let g = Math.ceil((a + .9 + half) / BAY); g * BAY - half < b - .9; g++) L.push(g * BAY - half); L.push(b);
  const N = s & 1 ? v.nz : v.nx, o = (s & 1 ? v.oz : v.ox) || 0;
  for (let j = 0; j < L.length - 1; j++) { const m = (L[j] + L[j + 1]) / 2, c = s == 0 || s == 3 ? m : -m; out.push({ u0: L[j], u1: L[j + 1], i: Math.floor((c + half) / BAY) + o, n: N }); }
  return out;
}
/* strips across the plan, cut at each bay so they can bend */
function strips(v, r, fn) { const n = v.bend ? Math.max(1, Math.round((r.x1 - r.x0) / BAY)) : 1; for (let i = 0; i < n; i++) fn(lerp(r.x0, r.x1, i / n), lerp(r.x0, r.x1, (i + 1) / n), i, n); }
const same = (a, b) => Math.abs(a.x0 - b.x0) + Math.abs(a.x1 - b.x1) + Math.abs(a.z0 - b.z0) + Math.abs(a.z1 - b.z1) < .01;

function buildVolume(v) {
  CB.reset(); GB.reset(); PB.reset(); proxyInfo = []; bushes = [];
  v._tone = TONES[v.tone] || TONES[0]; v._acc = ACCENTS[v.acc] && ACCENTS[v.acc].map(hex); frameC = FRAMES[v.frame | 0]; v._vd = [Math.min(3.5, v.nz * BAY / 2 - .1), Math.min(3.5, v.nx * BAY / 2 - .1)];
  bk = v.bend; place(0, 0, 0, 0); aoM = 1; const H = baseH(v), sid = v.seed * 1e5 | 0; v._open = !!(v.twist || v.step.some(s => s));
  const vb = [];
  for (let f = 0; f < v.nf; f++) {
    const r = rect(v, f), y0 = H + f * FLR, y1 = y0 + FLR; twist(turn(v, f)); const lastB = bushes.length;
    for (let s = 0; s < 4; s++) {
      face(s, r); const end = s & 1, list = bays(v, s, r, end ? 1.55 : 0), [ra, rb] = range(s, r);
      if (end) { use(v._tone, v.fin); if (!list.length) { wall(ra, y0, rb, y1, 0); PB.need(); quad([ra, y0, 0], [rb, y0, 0], [rb, y1, 0], [ra, y1, 0], PB); proxyInfo.push([s, f, -99]); continue; } wall(ra, y0, ra + 1.55, y1, 0); wall(rb - 1.55, y0, rb, y1, 0); }
      const ty = list.map(b => typeAt(v, s, f, b.i, b.n)), merge = !v.twist && !v.step[s], b0 = bushes.length;
      list.forEach((b, j) => {
        const c = { ...b, y0, y1, f, s, l: ty[j - 1], r: ty[j + 1], b: merge && f ? typeAt(v, s, f - 1, b.i, b.n) : '', t: merge && f < v.nf - 1 ? typeAt(v, s, f + 1, b.i, b.n) : '', eL: j == 0 && !end, eR: j == list.length - 1 && !end };
        if (end) { if (j == 0 && ty[j] == 'void') c.l = ''; }
        cell(ty[j], c, v, sid + s * 7e3 + f * 131 + b.i * 17);
        const e0 = end && j == 0 ? ra : b.u0, e1 = end && j == list.length - 1 ? rb : b.u1; quad([e0, y0, 0], [e1, y0, 0], [e1, y1, 0], [e0, y1, 0], PB); proxyInfo.push([s, f, b.i]);
      });
      for (let q = b0; q < bushes.length; q++) { const b = bushes[q]; X(b[0], b[1], b[2]); vb.push([o3[0], o3[1], o3[2], b[3]]); }
    }
    /* decks and undersides where floors differ, with planted terraces */
    const nx = f < v.nf - 1 ? rect(v, f + 1) : null, open = nx && (!same(r, nx) || v.twist);
    plan(); use(v._tone, K.gravel);
    if (open || !nx) strips(v, r, (a, b) => deck(a, r.z0, b, r.z1, y1));
    if (open) { twist(turn(v, f + 1)); use(v._tone, K.plain); aoM = .85; strips(v, nx, (a, b) => soffit(a, nx.z0, b, nx.z1, y1)); aoM = 1; twist(turn(v, f)); }
    if (nx) for (let s = 0; s < 4; s++) if (v.step[s] > .8) {
      face(s, r); use(v._tone, K.plain); aoD = false; const [a, b] = range(s, r), n = v.bend && !(s & 1) ? v.nx : 1;
      for (let i = 0; i < n; i++) box(lerp(a, b, i / n), y1, -.55, lerp(a, b, (i + 1) / n), y1 + .75, 0, FR | BK | TP);
      for (let u = a + .6; u < b - .4; u += 1.15) { const h = hash(sid, s, f, u * 9); if (h < .8) { X(u, y1 + .8, -.35); vb.push([o3[0], o3[1], o3[2], .5 + h * .5]); } }
    }
    if (f == 0) { plan(); use(v._tone, K.plain); aoM = .8; strips(v, r, (a, b) => soffit(a, r.z0, b, r.z1, y0)); aoM = 1; }
  }
  /* parapet */
  const f = v.nf - 1, r = rect(v, f), T = topH(v); twist(turn(v, f));
  const crown = v.roof == 4 ? 2.6 : .95;
  for (let s = 0; s < 4; s++) {
    face(s, r); aoD = false; const list = bays(v, s, r, 0);
    for (const b of list) { use(v._tone, crown > 1 ? K.plain : v.fin);
      if (crown > 1) { box(b.u0, T, -.3, b.u1, T + .8, 0, FR | BK | TP); box(b.u0 + .1, T, -.5, b.u0 + .75, T + crown + .5, .25, ALL); box(b.u1 - .75, T, -.5, b.u1 - .1, T + crown + .5, .25, ALL); box(b.u0 + .75, T + 1.7, -.35, b.u1 - .75, T + crown, .05, ALL); }
      else { box(b.u0, T, -.24, b.u1, T + crown, 0, FR | BK); kind = K.plain; box(b.u0, T + crown - .02, -.3, b.u1, T + crown + .1, .06, FR | BK | TP | BT); } }
    const [a, b] = range(s, r); quad([a, T, 0], [b, T, 0], [b, T + .9, 0], [a, T + .9, 0], PB); proxyInfo.push([s, f, -99]);
  }
  plan(); strips(v, r, (a, b) => { quad([a, T + .1, r.z1], [b, T + .1, r.z1], [b, T + .1, r.z0], [a, T + .1, r.z0], PB); proxyInfo.push([4, f, -99]); });
  twist(0); ground(v, sid);
  const out = { con: CB.geom(), gls: GB.n ? GB.geom() : null, pick: PB.geom(), info: proxyInfo, bush: vb }; bk = 0; twist(0); return out;
}

/* ---- how a building meets the ground ---- */
const SOLID = { blank: 1, slit: 1, punch: 1 };
function ground(v, sid) {
  if (v.on) return; const H = baseH(v), r = rect(v, 0), T = v._tone, W = r.x1 - r.x0, D = r.z1 - r.z0;
  const px = s => { face(s, r); const [a, b] = range(s, r); quad([a, 0, 0], [b, 0, 0], [b, H, 0], [a, H, 0], PB); proxyInfo.push([s, 0, -98]); };
  for (let s = 0; s < 4; s++) if (!(v.bend && !(s & 1))) px(s);
  if (!v.lift) {
    const solid = SOLID[v.A] && (v.nx <= 3 || v.nz <= 2 || SOLID[v.B]);
    if (solid) {
      for (let s = 0; s < 4; s++) { face(s, r); const L = bays(v, s, r, 0), m = L.length >> 1; L.forEach((b, j) => { use(T, v.fin); if (s == 0 && j == m && b.u1 - b.u0 > 2.4) { const c = (b.u0 + b.u1) / 2; opening(b.u0, 0, b.u1, H, c - 1, .02, c + 1, 2.5, 0, 0, -.7, b.u0, b.u1, 0, hash(sid, j), 1); use(T, K.plain); aoD = false; box(c - 1.5, 2.75, 0, c + 1.5, 3, 1.4, ALL & ~BK); aoD = true; } else wall(b.u0, 0, b.u1, H, 0); }); }
      return;
    }
    const I = 2.3, q = { x0: r.x0 + Math.min(I, W * .25), x1: r.x1 - Math.min(I, W * .25), z0: r.z0 + Math.min(I, D * .25), z1: r.z1 - Math.min(I, D * .25) };
    for (let s = 0; s < 4; s++) {
      face(s, r); aoD = false; use(T, K.plain); const L = bays(v, s, r, 0);
      for (const b of L) { wall(b.u0, H - .62, b.u1, H, 0); quad([b.u1, H - .62, -.4], [b.u0, H - .62, -.4], [b.u0, H, -.4], [b.u1, H, -.4]); soffit(b.u0, -.4, b.u1, 0, H - .62); }
      const every = L.length > 9 ? 2 : 1;
      L.forEach((b, j) => { if (j % every == 0 && (j || !(s & 1))) column(v, j ? b.u0 : b.u0 + .32, 0, -.6, H - .3, .3, .42); }); if (!(s & 1)) column(v, L[L.length - 1].u1 - .32, 0, -.6, H - .3, .3, .42);
      face(s, q); aoM = .62; aoD = false; const G = bays(v, s, q, 0), mid = G.length >> 1;
      G.forEach((b, j) => { const h = hash(sid, s, j), door = s == 0 && j == mid; if (h < .28 && !door) { use(T, v.fin); wall(b.u0, 0, b.u1, H, 0); } else { use(T, K.plain); wall(b.u0, H - .7, b.u1, H, 0); glass(b.u0, .05, b.u1, H - .7, 0, b.u0, b.u1, 0, .02 + h * .3); bars([b.u0, (b.u0 + b.u1) / 2, b.u1, ...(door ? [b.u0 + .7, b.u1 - .7] : [])], [.12, 2.5, H - .74], b.u0, b.u1, .05, H - .7, 0, .1); } }); aoM = 1;
    }
    /* entrance canopy */
    const L = (face(0, r), bays(v, 0, r, 0)), m = L[L.length >> 1]; if (m && v.nx > 3) { aoD = false; use(T, K.plain); const c = (m.u0 + m.u1) / 2; fru(c - 3.2, -2, c + 3.2, 3.4, 3.05, c - 3.4, -2, c + 3.4, 4, 3.5, ALL); box(c - 2.9, 0, 1.4, c - 2.6, 3.1, 2.8, ALL & ~BT); box(c + 2.6, 0, 1.4, c + 2.9, 3.1, 2.8, ALL & ~BT); box(c - 3.2, 0, -2, c + 3.2, .16, 3.6, ALL & ~BT); }
    return;
  }
  /* raised on legs */
  plan(); use(T, K.plain); aoM = .8; const e = .55; strips(v, r, (a, b, i, n) => box(i ? a : a + e, H - 1.05, r.z0 + e, i == n - 1 ? b - e : b, H, r.z1 - e, FR | BK | BT | (i ? 0 : LT) | (i == n - 1 ? RT : 0))); aoM = 1;
  const m = Math.max(2, Math.round(v.nx / (v.legs == 2 ? 3 : 2)) + (v.nx > 4 ? 1 : 0)), pad = Math.min(1.7, W * .22), rows = v.nz >= 2 ? [r.z0 + Math.min(1.9, D * .25), r.z1 - Math.min(1.9, D * .25)] : [0];
  for (let i = 0; i < m; i++) { const x = lerp(r.x0 + pad, r.x1 - pad, m > 1 ? i / (m - 1) : .5);
    if (v.legs == 2 && v.nz >= 2) { fru(x - .3, r.z0 + 1.6, x + .3, r.z1 - 1.6, 0, x - .3, r.z0 + .7, x + .3, r.z1 - .7, H - 1); continue; }
    for (const z of rows) leg(v, x, 0, z, H - 1.05, v.legs); }
  const cx = Math.min(W * .16, 5.4), cz = D * .24; if (W > 9) { const q = { x0: -cx, x1: cx, z0: -cz, z1: cz };
    for (let s = 0; s < 4; s++) { face(s, q); aoD = false; aoM = .6; const [a, b] = range(s, q), n = Math.max(1, Math.round((b - a) / 2.4)); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), w = lerp(a, b, (i + 1) / n); if (s & 1 || i == 0) { use(T, v.fin); wall(p, 0, w, H - 1, 0); } else { glass(p, .05, w, Math.min(H - 1, 3.4), 0, p, w, 0, .1); use(T, K.plain); wall(p, Math.min(H - 1, 3.4), w, H - 1, 0); bars([p, w], [.12, 2.5], p, w, .05, Math.min(H - 1, 3.4), 0, .1); } } aoM = 1; } }
}
const column = (v, u, y, d, y1, a, b) => box(u - a, y, d - b, u + a, y1, d + b, ALL & ~(TP | BT));
function leg(v, x, y, z, y1, style) {
  const m = ALL & ~(TP | BT);
  if (style == 1) { fru(x - .45, z - .45, x + .45, z + .45, y, x - 2.1, z - .4, x - 1.2, z + .4, y1, m); fru(x - .45, z - .45, x + .45, z + .45, y, x + 1.2, z - .4, x + 2.1, z + .4, y1, m); }
  else if (style == 3) drum(x, z, y, y1, .62, .62, 12);
  else fru(x - .36, z - .55, x + .36, z + .55, y, x - .42, z - 1.35, x + .42, z + 1.35, y1, m);
}
function drum(x, z, y0, y1, r0, r1, n = 14, cap) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, c = Math.cos(a), s = Math.sin(a), e = Math.cos(b), t = Math.sin(b); quad([x + e * r0, y0, z + t * r0], [x + c * r0, y0, z + s * r0], [x + c * r1, y1, z + s * r1], [x + e * r1, y1, z + t * r1]); if (cap) quad([x + c * r1, y1, z + s * r1], [x, y1, z], [x, y1, z], [x + e * r1, y1, z + t * r1]); } }
function prism(poly, y0, y1, k) { let p = poly; const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cz = p.reduce((a, q) => a + q[1], 0) / p.length; if (area(p) > 0) p = p.slice().reverse(); p = p.map(q => { const L = Math.hypot(q[0] - cx, q[1] - cz) || 1, t = Math.max(.25, 1 - k / L); return [cx + (q[0] - cx) * t, cz + (q[1] - cz) * t]; }); for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); } }

/* ---- roofscape ---- */
const ROOFS = ['Plant rooms', 'Sculptural', 'Skylights', 'Garden', 'Crown', 'Bare'];
function roofscape(v, covered, vb) {
  const f = v.nf - 1, r = rect(v, f), T = topH(v), R = rng(hash(v.seed * 1e5, 77)), W = r.x1 - r.x0, D = r.z1 - r.z0; bk = v.bend; twist(turn(v, f)); place(v.x, v.y, v.z, v.rot); plan(); use(v._tone, K.plain); aoM = 1;
  const free = (x, z, m) => { X(x, 0, z); return !covered.some(p => polyDist(o3[0], o3[2], p) < m); }, P2 = K.plain;
  const plant = (x, z, w, d, h) => { if (!free(x, z, Math.max(w, d) / 2 + 1)) return; use(v._tone, v.fin); box(x - w / 2, T, z - d / 2, x + w / 2, T + h, z + d / 2, ALL & ~BT); use(v._tone, P2); box(x - w / 2 - .18, T + h, z - d / 2 - .18, x + w / 2 + .18, T + h + .32, z + d / 2 + .18, ALL); use(FRAMES[2], K.metal); box(x - w * .3, T + h * .35, z + d / 2, x + w * .3, T + h * .8, z + d / 2 + .06, FR | TP); box(x + w * .2, T, z - d / 2 - .05, x + w * .2 + .9, T + 2.1, z - d / 2, BK); use(v._tone, P2); };
  const mast = (x, z, h) => { if (!free(x, z, 1)) return; use([150, 150, 146], K.metal); box(x - .06, T, z - .06, x + .06, T + h, z + .06, ALL & ~BT); for (let i = 1; i < 4; i++) box(x - .5, T + h * (.5 + i * .13), z - .03, x + .5, T + h * (.5 + i * .13) + .05, z + .03, ALL); use(v._tone, P2); };
  const vent = (x, z) => { if (free(x, z, 1)) { use([158, 158, 152], K.metal); drum(x, z, T, T + 1.1, .28, .28, 8); box(x - .4, T + 1.1, z - .4, x + .4, T + 1.25, z + .4, ALL); use(v._tone, P2); } };
  const small = Math.min(W, D) < 6.5, n = clamp(Math.round(W / 15), 1, 4);
  if (small && v.roof != 5 && v.roof != 4) { if (W > 5 || D > 5) plant(0, 0, Math.min(W * .5, 5), Math.min(D * .5, 5), 2.6); if (v.nf > 9) mast(W * .3, D * .2, 6); bk = 0; twist(0); return; }
  switch (v.roof) {
    case 0: case 4: for (let i = 0; i < n; i++) { const x = lerp(r.x0, r.x1, (i + .5) / n) + (R() - .5) * 3; plant(x, (R() - .5) * D * .2, 4 + R() * 3.5, Math.min(D * .5, 3.5 + R() * 3), 2.6 + R() * 2.4); vent(x + 5, D * .2); vent(x + 5.9, D * .2); } if (v.nf > 7) { mast(r.x0 + W * .2, 0, 7); mast(r.x0 + W * .24, 1, 5); } break;
    case 1: {
      const a = r.x0 + W * .2, b = r.x0 + W * .72; if (free(a, 0, 3)) { drum(a, 0, T, T + 6.5, 1.9, 1.15, 16); drum(a, 0, T + 6.5, T + 8.2, 1.15, 1.75, 16); }
      if (free(b, 0, 4)) { const w = Math.min(D * .34, 4.2); for (let i = 0; i < 7; i++) { const t0 = i / 7 * Math.PI, t1 = (i + 1) / 7 * Math.PI, A = [-Math.cos(t0) * w, Math.sin(t0) * w * .62], B = [-Math.cos(t1) * w, Math.sin(t1) * w * .62]; quad([b - 5, T + 1.9 + A[1], -A[0]], [b + 5, T + 1.9 + A[1], -A[0]], [b + 5, T + 1.9 + B[1], -B[0]], [b - 5, T + 1.9 + B[1], -B[0]]); for (const [x, q] of [[b + 5, 1], [b - 5, 0]]) { const m = T + 1.9, z0 = -A[0], z1 = -B[0]; q ? quad([x, m, z0], [x, m, z1], [x, m + B[1], z1], [x, m + A[1], z0]) : quad([x, m, z1], [x, m, z0], [x, m + A[1], z0], [x, m + B[1], z1]); } } box(b - 5, T, -w, b + 5, T + 1.9, w, FR | BK | LT | RT); }
      const c = r.x0 + W * .46; if (free(c, 0, 2.5)) { fru(c - 1.6, -1.2, c + 1.6, 1.2, T, c - 1.6, -1.2, c + .2, 1.2, T + 5.2, ALL); } if (W > 40) plant(r.x0 + W * .9, 0, 4, 4, 3.4); mast(r.x0 + W * .5 + 2.4, 1.5, 6); break;
    }
    case 2: { const k = Math.max(1, Math.floor((W - 4) / 4.2)); for (let i = 0; i < k; i++) { const x = r.x0 + 2 + (W - 4) * (i + .5) / k, w = 1.35, d = D / 2 - 1.6; if (!free(x, 0, 2) || !free(x, d, 1.5) || !free(x, -d, 1.5)) continue; quad([x - w, T, d], [x + w, T, d], [x + w, T + 2.3, d], [x + w - .3, T + 2.3, d]); quad([x + w, T, -d], [x - w, T, -d], [x + w - .3, T + 2.3, -d], [x + w, T + 2.3, -d]); quad([x - w, T, -d], [x - w, T, d], [x + w - .3, T + 2.3, d], [x + w - .3, T + 2.3, -d]); deck(x + w - .3, -d, x + w, d, T + 2.3); quad([x + w, T, d], [x + w, T, -d], [x + w, T + 2.3, -d], [x + w, T + 2.3, d]); } break; }
    case 3: { for (let x = r.x0 + 3; x < r.x1 - 2.5; x += 4.6) for (const z of [r.z0 + 2.4, r.z1 - 2.4]) if (free(x, z, 2) && R() < .85) { box(x - 1.7, T, z - .8, x + 1.7, T + .7, z + .8, ALL & ~BT); for (let j = 0; j < 4; j++) { X(x - 1.3 + j * .85, T + 1, z); vb.push([o3[0], o3[1], o3[2], .8 + R() * .9]); } }
      if (D > 12) for (let x = -W * .25; x < W * .25; x += 1.5) if (free(x, 0, 2.5)) { box(x - .1, T + 2.7, -2.6, x + .1, T + 3, 2.6, ALL); if (Math.abs(((x + W * .25) / 1.5) % 3) < .1) { box(x - .14, T, -2.3, x + .14, T + 2.7, -2, ALL & ~BT); box(x - .14, T, 2, x + .14, T + 2.7, 2.3, ALL & ~BT); } } plant(r.x1 - 4.5, 0, 3.6, 3.6, 2.8); break; }
  }
  bk = 0; twist(0);
}

/* ---- things that depend on more than one building: necks, props, bridges, roofs ---- */
function buildJoints(vols, links) {
  CB.reset(); GB.reset(); const vb = [], by = {}; for (const v of vols) by[v.id] = v; frameC = FRAMES[2];
  const foot = {}, top = {}; for (const v of vols) { foot[v.id] = footprint(v, 0); top[v.id] = footprint(v, v.nf - 1); v._tone = TONES[v.tone]; }
  for (const v of vols) roofscape(v, vols.filter(w => w != v && w.y > v.y + 1 && Math.abs(w.y - v.y - topH(v)) < 1.5).map(w => foot[w.id]), vb);
  place(0, 0, 0, 0); bk = 0; twist(0);
  for (const v of vols) if (v.on) {
    plan(); const sup = vols.filter(w => w != v && Math.abs(w.y + topH(w) - v.y) < 1.2); use(v._tone, K.plain); aoM = .55; const polys = sup.map(w => top[w.id]).filter(p => p);
    for (const p of polys) { const q = v.bend && p.length > 5 ? [] : p.length > 5 ? clip(p, foot[v.id]) : clip(foot[v.id], p); if (q.length > 2 && Math.abs(area(q)) > 2) prism(q, v.y - .05, v.y + NECK + .02, .9); } aoM = 1;
    /* props under anything that hangs out too far */
    const r = rect(v, 0), nx = Math.max(1, Math.round((r.x1 - r.x0) / 9)), nz = Math.max(1, Math.round((r.z1 - r.z0) / 9)), pt = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const p = wpPlan(v, lerp(r.x0 + 1.4, r.x1 - 1.4, i / nx), 0, lerp(r.z0 + 1.4, r.z1 - 1.4, j / nz)); const d = Math.min(...polys.map(q => polyDist(p.x, p.z, q)), 99); if (d > 14) pt.push(p); }
    place(0, 0, 0, 0); bk = 0; twist(0); plan(); use(v._tone, K.plain);
    for (const p of pt) { let y = 0; for (const w of vols) if (w != v && w.y + topH(w) < v.y + .5 && inPoly(p.x, p.z, top[w.id])) y = Math.max(y, w.y + topH(w)); const h = v.y + NECK; fru(p.x - .5, p.z - .5, p.x + .5, p.z + .5, y, p.x - .85, p.z - .85, p.x + .85, p.z + .85, h, ALL & ~(TP | BT)); }
  }
  for (const l of links) bridge(l, by); place(0, 0, 0, 0); bk = 0; twist(0);
  return { con: CB.n ? CB.geom() : null, gls: GB.n ? GB.geom() : null, bush: vb };
}
function linkEnds(l, by) {
  const a = by[l.a], b = by[l.b]; if (!a || !b || a == b) return null; const fa = clamp(l.f, 0, a.nf - 1), y = a.y + baseH(a) + fa * FLR, top = b.y + topH(b) - FLR; let Y = Math.min(y, top); Y = Math.max(Y, b.y + baseH(b));
  const fb = clamp(Math.round((Y - b.y - baseH(b)) / FLR), 0, b.nf - 1), fA = clamp(Math.round((Y - a.y - baseH(a)) / FLR), 0, a.nf - 1);
  const at = (v, s, t, f) => { const [p, q] = range(s, rect(v, f)); return wp(v, s, lerp(p, q, clamp(t, .08, .92)), 0, 0, f); }; return { A: at(a, l.sa, l.ta, fA), B: at(b, l.sb, l.tb, fb), y: Y, tone: TONES[a.tone], fin: a.fin };
}
function bridge(l, by) {
  const e = linkEnds(l, by); if (!e) return; const dx = e.B.x - e.A.x, dz = e.B.z - e.A.z, L = Math.hypot(dx, dz); if (L < .8) return;
  place(e.A.x, 0, e.A.z, 0); fr.rx = dx / L; fr.rz = dz / L; fr.nx = -fr.rz; fr.nz = fr.rx; fr.pl = 0; aoD = false; aoM = 1; sOff = 5; const y = e.y, w = 1.6, a = -1.2, b = L + 1.2, T = e.tone, n = Math.max(1, Math.round((b - a) / 3)); use(T, K.plain);
  box(a, y - .1, -w, b, y + 1.15, w, FR | BK | BT); box(a, y + 2.65, -w, b, y + 3.05, w, FR | BK | TP | BT); deck(a, -w, b, w, y + 1.15);
  for (const q of [1, -1]) { if (q < 0) { fr.rx = -fr.rx; fr.rz = -fr.rz; fr.nx = -fr.nx; fr.nz = -fr.nz; } for (let i = 0; i < n; i++) { let p = lerp(a, b, i / n), z = lerp(a, b, (i + 1) / n); if (q < 0) [p, z] = [-z, -p]; glass(p, y + 1.15, z, y + 2.65, w - .3, p, z, y, hash(L * 9, i, q + 2)); use(T, K.plain); box(p - .12, y + 1.15, w - .3, p + .12, y + 2.65, w, FR | LT | RT); } }
}
