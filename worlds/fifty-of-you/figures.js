// The people. Every figure is built here from a short description (see people.js): body, clothes, a sculpted head,
// real eyes with lids, hair, things they carry. No drawing library in this file, only lists of numbers.
//
// Each vertex belongs to one or two of these joints:
(function (root) {
(root.PARTS = root.PARTS || []).push('(' + arguments.callee.toString() + ')(self);');   // near.js hands this same code to a worker
const HIP = 0, CHEST = 1, HEAD = 2, JAW = 3, LIDS = 4, UL = 5, FL = 6, UR = 7, FR = 8, TL = 9, SL = 10, TR = 11, SR = 12, EYEL = 13, EYER = 14, BROW = 15, SMILE = 16, JOINTS = 17;
const PARENT = [-1, HIP, CHEST, HEAD, HEAD, CHEST, UL, CHEST, UR, HIP, TL, HIP, TR, HEAD, HEAD, HEAD, HEAD];
const K = root.FACES_KIT || require('./faces.js'), { hex, mix, mul, sm, g2, hash, SKINS, HY, plan, skull, under } = K;

class Shape {
  constructor(q = 1) { this.q = q; this.mat = 0; this.m = []; this.t = []; this.p = []; this.c = []; this.j = []; this.w = []; this.i = []; this.n = []; }
  v(x, y, z, c, a, b = a, w = 0) { this.p.push(x, y, z); this.c.push(c[0], c[1], c[2]); this.j.push(a, b); this.w.push(w); this.m.push(this.mat); this.t.push(-1, -1); return this.p.length / 3 - 1; }
  // a grid of (rows+1) x (cols+1) points; fn(u,v) gives {p,c,j}. wrap closes it round in u.
  grid(cols, rows, fn, flip = false) {
    if (this.q < 1) { cols = Math.max(Math.min(cols, 5), Math.round(cols * this.q)); rows = Math.max(Math.min(rows, 3), Math.round(rows * this.q)); }
    const s = this.p.length / 3, n0 = this.i.length;
    for (let r = 0; r <= rows; r++) for (let q = 0; q <= cols; q++) { const o = fn(q / cols, r / rows); const i = this.v(o.p[0], o.p[1], o.p[2], o.c, ...(Array.isArray(o.j) ? o.j : [o.j])); if (o.t) { this.t[i * 2] = o.t[0]; this.t[i * 2 + 1] = o.t[1]; } }
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const a = s + r * (cols + 1) + q, b = a + 1, c = a + cols + 1, d = c + 1; if (flip) this.i.push(a, b, c, b, d, c); else this.i.push(a, c, b, b, c, d); }
    this.smooth(s, n0);
  }
  smooth(s, n0) {                                   // normals, welded where points coincide
    const n = this.p.length / 3, N = new Float64Array((n - s) * 3), P = this.p;
    for (let k = n0; k < this.i.length; k += 3) {
      const [a, b, c] = [this.i[k], this.i[k + 1], this.i[k + 2]], ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
      const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const q of [a, b, c]) { const o = (q - s) * 3; N[o] += nx; N[o + 1] += ny; N[o + 2] += nz; }
    }
    const weld = new Map(), grid = 2e5;
    for (let q = s; q < n; q++) { const k = (Math.round(P[q * 3] * grid) * 73856093 ^ Math.round(P[q * 3 + 1] * grid) * 19349663 ^ Math.round(P[q * 3 + 2] * grid) * 83492791) | 0, o = (q - s) * 3, f = weld.get(k); if (f === undefined) { weld.set(k, o); continue; } const c = f / 3 + s; if (Math.abs(P[c * 3] - P[q * 3]) + Math.abs(P[c * 3 + 1] - P[q * 3 + 1]) + Math.abs(P[c * 3 + 2] - P[q * 3 + 2]) > 2e-5) continue; for (let e = 0; e < 3; e++) N[f + e] += N[o + e]; N[o] = NaN; N[o + 1] = f; }
    for (let o = 0; o < N.length; o += 3) if (N[o] === N[o]) { const l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1; N[o] /= l; N[o + 1] /= l; N[o + 2] /= l; }
    for (let o = 0; o < N.length; o += 3) if (N[o] !== N[o]) { const f = N[o + 1]; N[o] = N[f]; N[o + 1] = N[f + 1]; N[o + 2] = N[f + 2]; }
    for (const x of N) this.n.push(x);
  }
  // a tube through rings [{y, rx, rz, x, z}], seen from above; col(angle, v) and jt(x, y, z) decide colour and joint
  tube(rings, N, col, jt, { capA = 0, capB = 0 } = {}) {
    const R = rings.slice(); if (capA) R.unshift({ ...R[0], rx: 1e-4, rz: 1e-4, y: R[0].y + capA }); if (capB) { const l = R[R.length - 1]; R.push({ ...l, rx: 1e-4, rz: 1e-4, y: l.y + capB }); }
    this.grid(N, R.length - 1, (u, v) => {
      const k = Math.round(v * (R.length - 1)), r = R[k], a = u * Math.PI * 2, sn = Math.sin(a), b = r.b ? r.b(a) : 1, x = (r.x || 0) + (r.sq ? Math.sign(sn) * Math.pow(Math.abs(sn), r.sq) : sn) * r.rx * b, z = (r.z || 0) + Math.cos(a) * r.rz * b, y = r.y + (r.dy ? r.dy(a) : 0);
      return { p: [x, y, z], c: col(a, k, r), j: jt(x, y, z) };
    });
  }
  ball(x, y, z, rx, ry, rz, c, j, n = 8, bump = 0, seed = 1) {
    this.grid(n, Math.max(4, n >> 1), (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI, m = 1 + bump * (hash(Math.round((u % 1) * n), Math.round(v * n), seed) - .5), X = Math.sin(b) * Math.sin(a), Y = Math.cos(b), Z = Math.sin(b) * Math.cos(a); return { p: [x + X * rx * m, y + Y * ry * m, z + Z * rz * m], c: typeof c === 'function' ? c(X, Y, Z) : c, j }; });
  }
  box(x, y, z, w, h, d, c, j, r = .012) {           // softly rounded box
    const n = 8; this.grid(16, 6, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI, e = .22, S = t => Math.sign(t) * Math.pow(Math.abs(t), e); return { p: [x + S(Math.sin(b)) * S(Math.sin(a)) * w / 2, y + S(Math.cos(b)) * h / 2, z + S(Math.sin(b)) * S(Math.cos(a)) * d / 2], c: typeof c === 'function' ? c(v, u) : c, j }; });
  }
  // a tube along a line of points; r(t) is its radius. ribbon: the same but flattened against the head, for hair
  along(pts, r, n, c, j) { this.sweep(pts, t => [r(t), r(t)], n, c, j, null, 0); }
  ribbon(pts, w, thick, c, j, seed = 0) { this.sweep(pts, t => [w(t), w(t) * thick], 6, c, j, [0, HY - .01, -.012], seed); }
  sweep(pts, size, n, c, j, from, seed) {
    const L = pts.length - 1, fr = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(L, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, T = d.map(x => x / l); let O = from ? [p[0] - from[0], (p[1] - from[1]) * (p[1] < from[1] ? .15 : 1), p[2] - from[2]] : [.31, .9, .27]; const k = O[0] * T[0] + O[1] * T[1] + O[2] * T[2]; O = O.map((x, q) => x - T[q] * k); const ol = Math.hypot(...O) || 1; O = O.map(x => x / ol); return [O, [T[1] * O[2] - T[2] * O[1], T[2] * O[0] - T[0] * O[2], T[0] * O[1] - T[1] * O[0]]]; });
    this.grid(n, L, (u, v) => { const i = Math.round(v * L), [O, E] = fr[i], [w, h] = size(v), a = u * Math.PI * 2, p = pts[i], C = Math.cos(a) * w, H = Math.sin(a) * h; return { p: [p[0] + E[0] * C + O[0] * H, p[1] + E[1] * C + O[1] * H, p[2] + E[2] * C + O[2] * H], c, j, t: from ? [seed + Math.cos(a) * .5, v] : undefined }; });
  }
  rod(a, b, r, c, j, n = 6) {                        // straight round bar between two points
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = d.map(x => x / l), s = Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    let e = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]]; const el = Math.hypot(...e); e = e.map(x => x / el); const f = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    const rr = Array.isArray(r) ? r : [r, r];
    this.grid(n, 3, (q, v) => { const k = Math.round(v * 3), t = k < 2 ? 0 : 1, R = k === 0 || k === 3 ? 1e-4 : rr[t], A = q * Math.PI * 2; return { p: [0, 1, 2].map(i => a[i] + d[i] * t + (e[i] * Math.cos(A) + f[i] * Math.sin(A)) * R), c, j }; });
  }
}

// ------------------------------------------------------------------ the head, as seen across the hall (close to, faces.js takes over)
function head(S, s, hi) {
  const F = skull(s, !hi), p = plan(s), k = K.faceOf(s), skin = SKINS[s.skin], age = s.age, f = s.female, dark = mul(mix(skin, [.25, .05, .04], .35), .8), blush = mix(skin, [.72, .16, .12], (s.skin > 4 ? .16 : .34) + (s.flush || 0) * .30);
  const lip = mix(mix(skin, [.42, .07, .07], f ? .62 : .42), [.2, .05, .05], s.skin > 3 ? .35 : .05), beardC = hex(s.hairC || '#222222');
  if (hi) K.nearHead(S, s);
  else {
    const warpU = u => { const t = u * 2 - 1; return Math.sign(t) * (Math.pow(Math.abs(t), 1.75) * .72 + Math.abs(t) * .28) * Math.PI; }, warpV = v => (v + .085 * Math.sin(v * Math.PI * 2 + .1)) * Math.PI;
    S.mat = 1; S.grid(26, 24, (u, v) => {
      const th = warpU(u), ph = Math.max(1e-3, Math.min(Math.PI - 1e-3, warpV(v))), q = F(th, ph), x = q[0], y = q[1] - HY, ax = Math.abs(x), front = q[2] > 0; let c = skin;
      if (front) { c = mix(c, blush, Math.min(.85, g2(ax - .044, y + .026, .016, .014) * .8 + g2(x, y - p.ny, .011, .010) * (.45 + (s.flush || 0) * .5))); c = mix(c, dark, g2(ax - p.ex, y - p.ey - .004, .015, .009) * (.35 + k.bags * .15)); const bd = sm(-.036, -.050, y - ax * .42 + .004) * (1 - g2(x, y - p.my, .016, .006)); if (s.beard) c = mix(c, beardC, bd * { stubble: .35, short: .85, goatee: ax < .028 ? .85 : 0, full: .9, long: .9 }[s.beard]); }
      if (y < -.09 || !front && y < -.03) c = mul(c, .84);
      return { p: q, c, j: front && y < p.my ? [HEAD, JAW, sm(p.my, p.my - .006, y)] : HEAD };
    });
    for (const up of [1, 0]) S.grid(6, 2, (u, v) => { const t = u * 2 - 1, x = t * p.mw, y = K.crease(s, p, x) + K.lipLine(p, up, t) * v, P = under(F, x, y); return { p: [x, HY + y, P[2] + .0022 + .0022 * Math.sin(v * Math.PI)], c: v < .1 ? mul(lip, .35) : lip, j: up ? HEAD : JAW }; }, !up);
    for (const q of [-1, 1]) { S.ball(q * p.ex, HY + p.ey, p.cz + .0012, p.hw * .92, .0070, p.er, (X, Y, Z) => Z > .74 ? mul(hex(k.iris), .30) : Y > .5 ? [.03, .02, .02] : [.66, .62, .58], HEAD, 8); if (!['hijab', 'long', 'bob', 'wavy', 'fringe'].includes(s.hair)) S.ball(q * (F(Math.PI / 2, Math.PI / 2)[0] + .003), HY - .004, -.006, .008, .030, .017, mix(skin, blush, .4), HEAD, 6);
      const bc = age > .85 ? mix(beardC, [.6, .58, .55], .5) : mix(s.hatC || s.hair === 'hijab' ? [.03, .02, .02] : beardC, [.02, .015, .01], .45); S.grid(4, 2, (u, v) => { const x = .0115 + u * .036, y = p.by + Math.sin(Math.pow(u, .85) * 2.7) * .0044 - u * .003 + k.BA * .0036 * (1 - u), P = under(F, x, y), h = (f ? .0030 : .0046) * (1 + .3 * k.BT) * (1 - u * .5); return { p: [q * x, HY + y + (v - .5) * 2 * h, P[2] + .0016], c: bc, j: HEAD }; }, q < 0); }
  }
  S.mat = 2; hairOn(S, s, F, hi); if (hi) K.tresses(S, s, F);
  const metal = hex('#1c1a1c'), brass = hex('#a07a35');
  S.mat = 4; if (s.glasses) { const R = s.glasses === 'big' ? .0225 : s.glasses === 'round' ? .0195 : .0180, gc = s.glasses === 'thin' ? brass : s.glasses === 'big' ? hex('#7a2f4a') : metal, sq = s.glasses === 'thin' ? .72 : 1, t = s.glasses === 'thin' ? .0009 : .0017, gz = p.cz + p.lr + .0125, gy = HY + p.ey - .001;
    for (const q of [-1, 1]) { S.grid(hi ? 36 : 10, hi ? 6 : 3, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, r = R + Math.cos(b) * t; return { p: [q * (p.ex + .001) + Math.cos(a) * r, gy + Math.sin(a) * r * sq, gz + Math.sin(b) * t - Math.pow(p.ex + q * Math.cos(a) * r, 2) * 2.2 + .002], c: gc, j: HEAD }; }); const ex = F(Math.PI / 2, Math.PI / 2)[0]; S.rod([q * (p.ex + R), gy + .003, gz - .0055], [q * (ex + .004), gy + .003, .006], t, gc, HEAD, 6); }
    S.rod([-p.ex - .001 + R, gy + .003, gz], [p.ex + .001 - R, gy + .003, gz], t, gc, HEAD, 6); }
  S.mat = 2; if (!hi && s.moustache) for (const q of [-1, 1]) S.rod([q * .001, HY + p.base - .010, p.cz + .032], [q * .026, HY + p.my + .003, p.cz + .017], [.0052, .0022], mix(beardC, [.3, .28, .26], age > .6 ? .4 : 0), HEAD, 8);
  if (!hi && (s.beard === 'full' || s.beard === 'long')) {
    const drop = s.beard === 'long' ? .060 : .010, bc = age > .85 ? hex('#e9e5df') : mix(beardC, [.35, .33, .32], age > .6 ? .35 : .05);
    S.grid(14, 8, (u, v) => { const th = (u - .5) * 3.5, ph = 1.62 + v * 1.42, q = F(th, ph), x = q[0], y = q[1] - HY, ax = Math.abs(x), n = hash(Math.round(u * 40), Math.round(v * 20)) - .5, on = sm(-.036, -.050, y - ax * .42 + .004) * (1 - sm(1.25, .95, Math.hypot(x / p.mw, (y - p.my) / .0085))), l = 1 + (-.008 + on * (.0175 + n * .0024)) / .09, d = sm(-.07, -.115, y) * drop; return { p: [x * l, HY + y * l - d, q[2] * l + d * .18], c: mul(bc, .82 + n * .35 + v * .15), j: y < p.my ? [HEAD, JAW, .8] : HEAD }; });
  }
}

function hairOn(S, s, F, hi) {
  const C = hex(s.hairC || '#222222'), st = s.hair, cols = hi ? 56 : 20, rows = hi ? 34 : 13, locks = hi && !['afro', 'puffs', 'braids', 'beanie', 'hijab', 'bald', 'wild', 'crop', 'fade'].includes(st); let thin = locks ? .38 : 1;   // close to, the real hair is laid over this
  // hairline: how far down the hair comes for a direction round the head (th 0 = forehead)
  const shell = (off, c, line, joint = HEAD, ph1 = 2.45) => S.grid(cols, rows, (u, v) => {
    const th = (u * 2 - 1) * Math.PI, ph = Math.max(1e-3, v * ph1), p = F(th, ph), a = Math.abs(th), edge = line(a) - (thin < 1 ? .13 : 0), on = sm(edge + .06, edge - .07, ph), t = -.007 + on * (off(a, ph, th) * thin + .007), y = p[1] - HY, l = 1 + t / .095;
    return { p: [p[0] * l, HY + y * l, p[2] * l], c: typeof c === 'function' ? c(th, ph, on) : c, j: joint };
  });
  const strand = (th, ph, on) => hi ? mul(C, .78) : mul(C, .72 + hash(Math.round(th * 14), 3) * .55 + Math.pow(Math.max(0, Math.sin(ph * 2 + .3)), 6) * .5);
  const front = (f, side = 1.95, back = 2.35) => a => a < .55 ? f : a < .95 ? f + (1.28 - f) * sm(.55, .95, a) : a < 1.35 ? 1.28 + (side - 1.28) * sm(.95, 1.25, a) : a < 1.75 ? side - (side - 1.55) * sm(1.35, 1.5, a) * sm(1.95, 1.75, a) : side + (back - side) * sm(1.75, 2.3, a);
  const lock = (pts, r, n = hi ? 10 : 6, col = C, j = HEAD) => { for (let k = 0; k < pts.length - 1; k++) { S.rod(pts[k], pts[k + 1], [r * (1 - k / pts.length * .55), r * (1 - (k + 1) / pts.length * .55)], mul(col, .85 + k % 2 * .12), j, n); S.ball(...pts[k], r * (1 - k / pts.length * .55), r * (1 - k / pts.length * .55), r * (1 - k / pts.length * .55), mul(col, .92), j, n); } };
  const curtain = (len, flare, from = .95, wave = 0) => S.grid(hi ? 44 : 16, hi ? 14 : 6, (u, v) => {     // hair that hangs past the jaw
    const a = from + u * (Math.PI * 2 - from * 2), p = F(a, 1.25), w = (hi ? 1.045 : 1.16) + flare * v + wave * Math.sin(v * 9 + a * 2) * .06, y = HY + .035 - v * len * (hi ? .93 : 1), tuck = sm(.75, 1, v) * .10;
    return { p: [p[0] * (w - tuck), y, p[2] * (w - tuck * .5) - .004], c: mul(C, (.66 + hash(Math.round(u * 44), 7) * .5) * (1 - v * .15)), j: v > .55 && len > .2 ? [HEAD, CHEST, sm(.55, 1, v) * .6] : HEAD };
  });
  const curlBalls = (n, r, line, lift = .008) => { if (locks) return; for (let k = 0; k < n; k++) { const g = k / n, ph = Math.acos(1 - g * 1.62), th = (k * 2.39996) % (Math.PI * 2), a = Math.abs(th > Math.PI ? th - Math.PI * 2 : th); if (ph > line(a) + .02) continue; const p = F(th, ph), l = 1 + lift / .09, R = r * (.8 + hash(k) * .45); S.ball(p[0] * l, HY + (p[1] - HY) * l, p[2] * l, R, R * .92, R, mul(C, .78 + hash(k, 2) * .42), HEAD, hi ? 8 : 5); } };
  const N = hi ? 170 : 60;
  if (st === 'bald') { if (s.age < .85 && s.beard !== 'full') shell(a => .0012, mix(C, SKINS[s.skin], .55), a => a < 1.1 ? 0 : 1.2 + .9 * sm(1.1, 2.2, a)); }
  else if (st === 'thin' || st === 'receding') { shell((a, ph) => st === 'thin' ? .004 + .006 * sm(1, 2, a) : .009 + .004 * sm(.9, 1.6, a), strand, a => st === 'thin' ? (a < 1.05 ? .2 : 1.98 * sm(1.0, 1.35, a) + .35 * sm(1.7, 2.3, a)) : (a < .95 ? .80 - .30 * g2(a - .55, 0, .22, 1) + .2 * sm(.7, .95, a) : front(1, 1.9)(a))); }
  else if (st === 'short' || st === 'side' || st === 'slick' || st === 'undercut' || st === 'crop' || st === 'fade') {
    const t = { short: .013, side: .015, slick: .010, undercut: .020, crop: .0075, fade: .010 }[st];
    shell((a, ph, th) => { const top = sm(1.35, .55, ph); if (st === 'side') return t * (.55 + top * .9) + .007 * top * sm(-.6, .7, Math.sin(th)); if (st === 'undercut') return .003 + top * t * (1.1 + .3 * Math.cos(th)); if (st === 'fade') return .0018 + top * t; if (st === 'slick') return t * (.7 + top * .5); return t * (.6 + top * .7); }, strand, front(st === 'slick' ? .86 : st === 'crop' ? .98 : .98, s.female ? 1.85 : 1.80, s.female ? 2.35 : 2.2));
  }
  else if (st === 'fringe' || st === 'bob' || st === 'mop') { shell((a, ph) => .013 + (a < .8 ? sm(.7, 1.2, ph) * .006 : 0), strand, a => st === 'bob' ? front(1.0, 2.0, 2.4)(a) : a < .85 ? 1.30 + (st === 'mop' ? .08 * Math.sin(a * 9) : 0) : front(1.2, 2.0, 2.35)(a)); if (st !== 'mop') curtain(st === 'bob' ? .135 : .17, .02); else curlBalls(hi ? 60 : 24, .017, a => a < .7 ? 1.2 : 1.9, .010); }
  else if (st === 'long' || st === 'wavy') { shell(() => .014, strand, front(.96, 2.0, 2.4)); curtain(st === 'long' ? .30 : .24, .05, .92, st === 'wavy' ? 1 : .15); }
  else if (st === 'curly' || st === 'curls') { shell(() => .010, mul(C, .7), front(1.0, 1.85, 2.3)); curlBalls(N, st === 'curls' ? .0185 : .0165, front(1.05, 1.9, 2.35), .012); }
  else if (st === 'wild') { shell((a) => a < .9 ? -.004 : .010, C, a => a < .8 ? .3 : 1.95); for (let k = 0; k < (hi ? 70 : 26); k++) { const a = (.95 + hash(k) * 1.5) * (k % 2 ? 1 : -1), ph = .7 + hash(k, 1) * 1.1, p = F(a, ph), l = 1.30 + hash(k, 2) * .28; S.rod([p[0], p[1], p[2]], [p[0] * l, HY + (p[1] - HY) * l + .012, p[2] * l], [.010, .003], mul(C, .8 + hash(k, 3) * .25), HEAD, 5); } }
  else if (st === 'afro') { shell(() => .034, (th, ph) => mul(C, .8 + hash(Math.round(th * 20), Math.round(ph * 20)) * .6), front(.95, 1.8, 2.25)); curlBalls(N, .015, front(.95, 1.8, 2.25), .032); }
  else if (st === 'puffs') { shell(() => .007, strand, front(.95, 1.8, 2.2)); for (const q of [-1, 1]) { S.ball(q * .062, HY + .100, -.020, .043, .042, .043, (X, Y, Z) => mul(C, .8 + hash(X * 9 | 0, Y * 9 | 0, Z * 9 | 0) * .7), HEAD, hi ? 18 : 8, .10); } }
  else if (st === 'braids') { shell((a, ph, th) => .008 + .004 * Math.abs(Math.sin(th * 9)), (th) => mul(C, .6 + Math.abs(Math.sin(th * 9)) * .7), front(.92, 1.85, 2.3)); for (let k = 0; k < (hi ? 15 : 9); k++) { const a = 1.25 + k / (hi ? 14 : 8) * (Math.PI * 2 - 2.5), p = F(a, 1.75), n = hi ? 8 : 3; for (let q = 0; q < n; q++) S.ball(p[0] * 1.13, HY - .02 - q * (.185 / n), p[2] * 1.12 - .004, .0095, .0125 * 8 / n, .0095, mul(C, .8 + q % 2 * .5), q > n / 2 ? [HEAD, CHEST, .4] : HEAD, hi ? 7 : 5); } }
  else if (st === 'bun' || st === 'lowbun' || st === 'topknot' || st === 'pony') {
    shell((a, ph, th) => .009, strand, front(st === 'topknot' ? .95 : .97, 1.78, 2.3));
    const b = { bun: [0, .085, -.080, .036], lowbun: [0, -.030, -.112, .036], topknot: [0, .128, -.012, .027], pony: [0, .045, -.105, .020] }[st];
    S.ball(b[0], HY + b[1], b[2], b[3], b[3] * .92, b[3], (X, Y) => mul(C, .75 + Math.abs(Math.sin(X * 8 + Y * 5)) * .45), HEAD, hi ? 16 : 8);
    if (st === 'pony' && !hi) lock([[0, HY + .045, -.112], [0, HY + .01, -.145], [0, HY - .06, -.150], [0, HY - .13, -.135]], .023);
  }
  else if (st === 'beanie') { const B = hex(s.hatC); shell(() => .009, strand, front(1.2, 1.75, 2.25)); S.mat = 5; shell((a, ph) => .019 + .018 * sm(.6, 0, ph), (th, ph) => mul(B, .82 + Math.abs(Math.sin(th * 16)) * .22), a => 1.17 + .22 * sm(.6, 2.2, a)); S.grid(hi ? 40 : 16, 6, (u, v) => { const th = u * Math.PI * 2, a = Math.abs(th > Math.PI ? th - 2 * Math.PI : th), p = F(th, 1.06 + .22 * sm(.6, 2.2, a)), b = v * Math.PI * 2, l = 1.27 + Math.cos(b) * .055; return { p: [p[0] * l, p[1] + Math.sin(b) * .017, p[2] * l], c: mul(B, .7 + Math.abs(Math.sin(th * 16)) * .28), j: HEAD }; }); }
  else if (st === 'hijab') { S.mat = 0;
    shell((a, ph) => .016 + .010 * sm(1.4, 2.4, a), (th, ph) => mul(C, .82 + .22 * Math.sin(th * 3 + ph * 7)), a => a < .95 ? .98 + a * a * .35 : 3, HEAD, 2.9);
    S.grid(hi ? 40 : 16, hi ? 12 : 5, (u, v) => { const a = u * Math.PI * 2, f = Math.cos(a), y = HY - .058 - v * .20 + (f > 0 ? -.03 * f * (1 - v) : .03 * -f * (1 - v)), r = .080 + v * .075 + .004 * Math.sin(a * 5 + v * 6); return { p: [Math.sin(a) * r * (1 + v * .55), y, f * r * .95 + (f > 0 ? .006 + v * .006 : -.008)], c: mul(C, .72 + .3 * Math.abs(Math.sin(a * 2.5 + v * 4))), j: v > .35 ? [HEAD, CHEST, sm(.35, .8, v)] : HEAD }; });
  }
  thin = 1; if (s.cap) { S.mat = 0; const B = hex(s.cap); shell((a, ph) => .013 + .008 * sm(.9, .3, ph), B, a => 1.12 + .10 * sm(.5, 2, a)); S.grid(18, 4, (u, v) => { const a = (u - .5) * 2.1, r = .086 + Math.sin(v * Math.PI / 2) * .044 * Math.cos(a); return { p: [Math.sin(a) * .080, HY + .053 - Math.max(0, r - .086) * .4 + (v > .9 ? -.004 : 0), Math.cos(a) * r], c: mul(B, .8), j: HEAD }; }); }
  if (s.kufi) S.mat = 5, shell(() => .012, (th, ph) => mul(hex(s.kufi), .86 + .14 * Math.sin(th * 18) * Math.sin(ph * 22)), a => 1.02);
}

// ------------------------------------------------------------------ the body
function rigOf(s) { const w = s.w, k = .72 + w * .28, p = plan(s), e = HY + p.ey; return [[0, .92, 0], [0, 1.02, 0], [0, 1.455, -.005], [0, HY - .018, .006], [0, e, p.cz], [.165 * k, 1.375, 0], [.196 * k, 1.105, 0], [-.165 * k, 1.375, 0], [-.196 * k, 1.105, 0], [.082, .90, 0], [.088, .48, 0], [-.082, .90, 0], [-.088, .48, 0], [p.ex, e, p.cz], [-p.ex, e, p.cz], [0, HY + p.by, .07], [0, HY + p.my, .07]]; }
function figure(s, hi, q = 1) {                      // hi: for faces up close. q below 1: a rough one, only used to cast a shadow
  const S = new Shape(q), w = s.w, f = s.female ? 1 : 0, rig = rigOf(s), skin = SKINS[s.skin], top = hex(s.top), shirt = hex(s.shirt || s.top), legs = hex(s.legs), st = s.style, N = hi ? 72 : 18;
  const hem = { coat: .56, quilt: .74, blazer: .80, hoodie: .84, jumper: .85, cardigan: .80, puffer: .82, gilet: .85, tabard: .72, uniform: .40 }[st] || .84, sits = s.pose !== 'stand', long = sits ? Math.max(.82, hem) : hem, thick = st === 'puffer' ? .030 : st === 'coat' || st === 'uniform' ? .012 : st === 'quilt' ? .02 : .004;
  const belly = (s.belly ? .115 : 0) + Math.max(0, w - 1.05) * .22 + (s.age > .5 && !f ? .012 : 0);
  // torso
  const prof = y => {                                 // half-width and half-depth of the body at a height
    const t = (y - .78) / .66, wd = .150 + (f ? .012 * Math.cos(t * 6.2) - .004 : .010 * sm(.3, .85, t)) - .064 * sm(.90, 1.03, t), dp = .098 + (f ? .013 * g2(t - .70, 0, .13, 1) : .006 * g2(t - .72, 0, .16, 1)) - .036 * sm(.86, 1.05, t);
    const flare = sm(.92, .40, y) * (st === 'uniform' ? .085 : st === 'coat' ? .052 : 0);
    return [(wd * (.55 + w * .45) + thick + flare), dp * (.45 + w * .55) + thick + flare * .85, belly * g2(y - 1.03, 0, .10, 1)];
  };
  const jt = (x, y) => { if (y > 1.10) return CHEST; if (y > .96) return [HIP, CHEST, sm(.96, 1.10, y)]; const q = x > 0 ? TL : TR, k = sm(.90, .66, y) * sm(.0, .05, Math.abs(x)) * .92; return [HIP, q, k]; };
  const cloth = st === 'puffer' || st === 'gilet' ? 6 : st === 'jumper' || st === 'cardigan' ? 5 : 0, sqAt = y => 1 - .20 * sm(1.05, 1.25, y) * sm(1.462, 1.41, y);
  const chestZ = (x, y) => { const [rx, rz, bz] = prof(y), n = sm(1.40, 1.465, y) * .30, X = Math.min(.98, Math.abs(x) / (rx * (1 - n))), sn = Math.pow(X, 1 / sqAt(y)); return Math.sqrt(1 - sn * sn) * rz * (1 - n * .8) + bz * .55; };   // the front of the body behind a point
  const open = { coat: 1, uniform: 1, blazer: 1, cardigan: 1, gilet: 1 }[st] ? 1 : 0;
  const torsoRows = hi ? 60 : 13;
  const V0 = { uniform: 1.17, blazer: 1.215, coat: 1.215, cardigan: 1.17 }[st], gapAt = y => st === 'gilet' ? .24 : .66 * sm(V0, 1.47, y);
  let yA = 1.45; if (V0) while (gapAt(yA) > .055) yA -= .004;
  const bodyCol = (a, y) => {
    const fr = Math.abs(a > Math.PI ? a - Math.PI * 2 : a);
    if (open) { const gap = gapAt(y); if (gap > (hi ? .02 : .06) && fr < gap + (hi && V0 ? .05 * sm(yA + .05, yA + .13, y) : 0) && (!V0 || y > yA + .006)) return s.tie && !hi && fr < Math.min(gap - .05, .105 + .05 * sm(1.35, 1.15, y)) ? hex(s.tie) : mul(shirt, .96); if (fr < .045 && y < 1.2) return mul(top, .55); }
    if (st === 'tabard' && (fr > 1.25 && fr < 1.9)) return shirt;
    if (st === 'quilt') return mul(top, (Math.sin(a * 10 + y * 46) * Math.sin(a * 10 - y * 46) > .72 ? 1.5 : .95));
    if (st === 'jumper' && s.age !== undefined && y < 1.40) return mul(top, .92 + .13 * (Math.round(a * 26 / Math.PI) % 2));
    return top;
  };
  const rings = []; for (let k = 0; k <= torsoRows; k++) { const y = 1.462 - (1.462 - long) * k / torsoRows, [rx, rz, bz] = prof(y); const puff = st === 'puffer' || st === 'gilet' ? .014 * Math.pow(Math.abs(Math.sin((y - long) * 27)), .6) : 0, neck = sm(1.40, 1.465, y) * .30; rings.push({ y, rx: (rx + puff) * (1 - neck), rz: (rz + puff) * (1 - neck * .8), z: bz * .55, by: bz, yy: y, sq: sqAt(y) }); }
  S.mat = cloth; S.tube(rings, N, (a, k, r) => { const c = bodyCol(a, r.yy); return mul(c, (st === 'puffer' || st === 'gilet') && Math.abs(Math.sin((r.yy - long) * 27)) < .35 && !(open && Math.abs(a > Math.PI ? a - 2 * Math.PI : a) < .3) ? .74 : 1); }, jt, { capA: .004 });
  S.mat = 0;
  // inside of the hem, so you never see through a coat
  if (!sits && long < .75) { const [rx, rz] = prof(long); S.tube([{ y: long, rx: rx * .985, rz: rz * .985 }, { y: long + .03, rx: rx * .8, rz: rz * .8 }, { y: long + .10, rx: .02, rz: .02 }], N, () => mul(top, .35), jt); }
  S.mat = 4; if (open && hi) for (let k = 0; k < (st === 'uniform' ? 4 : 2); k++) { const y = (st === 'uniform' ? 1.10 : .99) - k * .115, [, rz, bz] = prof(y); S.ball(.030, y, rz + bz * 1.0 + .003, .010, .010, .004, st === 'uniform' ? [.02, .02, .025] : mul(top, .4), jt(.02, y), 8); }
  // collar, lapels, hood, scarf
  S.mat = cloth;
  if (V0) { const top0 = 1.455, band = st === 'cardigan';
    for (const q of [-1, 1]) S.grid(hi ? 7 : 3, hi ? 30 : 7, (u, v) => { const y = top0 - (top0 - yA + .012) * v, xin = Math.max(.002, Math.pow(Math.sin(gapAt(y)), sqAt(y)) * prof(y)[0] * (1 - sm(1.40, 1.465, y) * .30) - .009), W = band ? .020 : (v < .20 ? .034 + v * .10 : .054 * Math.pow(Math.max(.05, 1 - (v - .20) / .80), .50)), U = Math.max(0, (u * 7 - 1) / 6), x = xin + W * U; return { p: [q * x, y + (band ? 0 : U * .016 * sm(.24, .05, v)), chestZ(x, y) + (u === 0 ? .001 : .0068 + .0050 * Math.sin((1 - U) * 1.9) - .0045 * U)], c: mul(top, u === 0 ? .5 : st === 'uniform' ? .97 : .90), j: CHEST }; }, q < 0); }
  if (open && st !== 'gilet' && st !== 'cardigan' || st === 'quilt') { const a0 = st === 'quilt' ? .3 : .52, st4 = [[0, .072, -.014], [.28, .079, .010], [.46, .089, .009], [1, .120, -.036]], turn = Math.PI * 2 - a0 * 2;
    S.grid(hi ? 48 : 14, hi ? 9 : 4, (u, v) => { const a = a0 + u * turn, fr = Math.max(0, Math.cos(a)), end = Math.min(1, Math.min(u, 1 - u) * 14); let i = 0; while (i < 2 && v > st4[i + 1][0]) i++; const A = st4[i], B = st4[i + 1], t = sm(0, 1, (v - A[0]) / (B[0] - A[0])) * .5 + (v - A[0]) / (B[0] - A[0]) * .5, r = A[1] + (B[1] - A[1]) * t, y = 1.482 - .036 * fr * fr + A[2] + (B[2] - A[2]) * t - fr * v * .010; return { p: [Math.sin(a) * r * 1.02, y, Math.cos(a) * r * .94 - .006], c: mul(top, (v < .2 ? .62 : .96) * (.8 + .2 * end)), j: CHEST }; }); }
  if (st === 'hoodie') S.grid(hi ? 24 : 10, hi ? 8 : 4, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, back = Math.max(0, -Math.cos(a)), r = .030 + back * .030; return { p: [Math.sin(a) * (.078 + Math.cos(b) * r), 1.445 + Math.sin(b) * r * .8 - back * .02, Math.cos(a) * (.066 + Math.cos(b) * r) - .012 - back * .02], c: mul(top, .86), j: CHEST }; });
  else { const T = st === 'uniform' || st === 'puffer' || st === 'jumper' && s.skin % 2 || st === 'quilt' ? 0 : 1, own = st === 'jumper' || st === 'puffer' || st === 'quilt', cc = own ? top : shirt; S.mat = own ? cloth : st === 'uniform' ? 5 : 0;
    if (!T) S.tube([{ y: 1.488, rx: .056, rz: .057, z: -.006 }, { y: 1.506, rx: .060, rz: .061, z: -.006 }, { y: 1.496, rx: .066, rz: .066, z: -.006 }, { y: 1.470, rx: .069, rz: .069, z: -.006 }, { y: 1.44, rx: .084, rz: .080, z: -.004 }, { y: 1.40, rx: .108, rz: .088, z: -.004 }], hi ? 32 : 10, (a, k) => mul(cc, k === 0 ? .55 : k === 3 ? .88 : 1), () => CHEST);
    else { S.tube([{ y: 1.468, rx: .062, rz: .062, z: -.006, dy: a => -.020 * Math.pow(Math.max(0, Math.cos(a)), 3) }, { y: 1.44, rx: .080, rz: .076, z: -.004, dy: a => -.010 * Math.pow(Math.max(0, Math.cos(a)), 3) }, { y: 1.40, rx: .106, rz: .086, z: -.004 }], hi ? 32 : 10, () => mul(cc, .92), () => CHEST);
      const a0 = .10; S.grid(hi ? 40 : 12, hi ? 6 : 3, (u, v) => { const a = a0 + u * (Math.PI * 2 - a0 * 2), fr = Math.max(0, Math.cos(a)), r = .0605 + .0065 * sm(0, .35, v) + .0175 * v * v, y = 1.474 - .026 * fr * fr + .016 * Math.sin(Math.min(1, v * 2.4) * Math.PI * .5) - v * (.034 + .016 * Math.pow(fr, 6)); return { p: [Math.sin(a) * r, y, Math.cos(a) * r - .005], c: mul(cc, v < .15 ? .6 : v > .9 ? .80 : 1), j: CHEST }; }); } }
  S.mat = 5;
  if (s.scarf) { const c = hex(s.scarf); S.grid(hi ? 30 : 12, hi ? 10 : 4, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, r = .034 + .006 * Math.sin(a * 5); return { p: [Math.sin(a) * (.080 + Math.cos(b) * r * .8), 1.462 + Math.sin(b) * r + .012 * Math.sin(a), Math.cos(a) * (.074 + Math.cos(b) * r * .8)], c: mul(c, .8 + .3 * (Math.round(a * 9) % 2)), j: CHEST }; }); S.tube([1.45, 1.36, 1.27, 1.18].map((y, k) => ({ y, rx: .034, rz: .012, x: .048 + k * .004, z: prof(y)[1] + .014 + prof(y)[2] })), hi ? 12 : 6, (a, k) => mul(c, k % 2 ? 1.05 : .8), () => CHEST, { capA: .004, capB: -.004 }); }
  S.mat = 0; if (s.tie && hi) { const tc = hex(s.tie); S.grid(6, 24, (u, v) => { const y = 1.432 - v * (1.432 - (V0 ? yA : 1.2) - .006), x = (u - .5) * 2 * (.0095 + .0105 * v), e = Math.abs(u - .5) * 2; return { p: [x, y, chestZ(x, y) + .0075 - e * e * .004], c: mul(tc, Math.sin((y + x * .8) * 420) > .55 ? 1.5 : 1), j: CHEST }; }); S.ball(0, 1.436, chestZ(0, 1.436) + .008, .0125, .0135, .0095, tc, CHEST, 12); }
  if (s.epaulettes) for (const q of [-1, 1]) S.box(q * .135, 1.432, 0, .075, .010, .040, u => u > .3 && u < .7 ? hex('#d9b45a') : hex('#141a29'), CHEST);
  // neck and head
  S.mat = 1; { const nr = (f ? .0465 : .0545) * (s.child ? .84 : 1) + (w - 1) * .024, jut = f || s.child ? 0 : .0045; S.grid(hi ? 40 : 10, hi ? 16 : 4, (u, v) => { const a = u * Math.PI * 2, y = 1.552 - v * .118, sn = Math.sin(a), cs = Math.cos(a), cord = .0030 * (.4 + s.age) * g2(Math.abs(a > Math.PI ? a - Math.PI * 2 : a) - (.85 - v * .42), 0, .13, 1) * sm(.1, .4, v), r = nr * (1 + .16 * v * v) + cord + jut * g2(a > Math.PI ? a - Math.PI * 2 : a, v - .42, .20, .16) - .0016 * g2(sn, v - .86, .12, .1) * (cs > 0 ? 1 : 0); return { p: [sn * r, y, cs * r * .98 - .014 + v * .004], c: mul(skin, (.62 + .34 * sm(0, .5, v)) * (cs < 0 ? .9 : 1)), j: y > 1.53 ? HEAD : [HEAD, CHEST, sm(1.53, 1.455, y) * .85] }; }); }
  head(S, s, hi);
  // arms
  const sl = st === 'gilet' || st === 'tabard' ? shirt : top, ar = (.044 + (w - 1) * .020) + (st === 'puffer' ? .017 : st === 'coat' || st === 'uniform' ? .007 : 0);
  for (const [q, U, L] of [[1, UL, FL], [-1, UR, FR]]) {
    const sh = rig[U], el = rig[L], rows = hi ? 44 : 8, R = []; S.mat = st === 'gilet' || st === 'tabard' ? 0 : cloth;
    for (let k = 0; k <= rows; k++) { const t = Math.pow(k / rows, 1.35), y = 1.418 - t * .548, dome = Math.sqrt(Math.max(.02, 1 - Math.pow(Math.max(0, .13 - t) / .13, 2))), bend = sm(0, .55, t); R.push({ y, x: sh[0] - q * .016 * (1 - dome) + (el[0] - sh[0]) * bend + q * .008 * sm(.6, 1, t), z: 0, rx: ar * (1.12 - .20 * t + (st === 'puffer' ? .13 * Math.abs(Math.sin(t * 13)) : 0)) * dome, rz: ar * (1.22 - .22 * t + (st === 'puffer' ? .13 * Math.abs(Math.sin(t * 13)) : 0)) * dome, b: hi && st !== 'puffer' ? a => 1 + (.055 * Math.sin(y * 170 + 2.4 * Math.sin(a * q - .6) + (s.id || 0)) * g2(y - 1.112, 0, .050, 1) + .030 * Math.sin(y * 105 + 1.7 * Math.sin(a + 1)) * g2(y - .915, 0, .045, 1) + .022 * Math.sin(y * 70 + a * 2) * g2(y - 1.30, 0, .05, 1)) * dome : 0 }); }
    S.tube(R, hi ? 26 : 8, (a, k) => mul(sl, k >= rows ? .7 : st === 'puffer' && Math.abs(Math.sin(k / rows * 13)) < .3 ? .78 : 1), (x, y) => y > 1.33 ? [CHEST, U, sm(1.425, 1.33, y)] : [U, L, sm(1.17, 1.05, y)], { capA: .001, capB: .012 });
    S.mat = 1; const hx = el[0] + q * .008, hs = s.child ? 1.1 : f ? .9 : 1.04;   // hand
    if (hi) {
      S.ball(hx, .830, .002, .017 * hs, .040 * hs, .031 * hs, skin, L, 12);
      for (let k = 0; k < 4; k++) { const z = (.021 - k * .0145) * hs, len = [.060, .070, .066, .050][k] * hs, m = [hx - q * .004, .797 - len * .45, z * 1.05], e = [hx - q * .014, .797 - len, z * 1.0]; S.rod([hx, .806, z], m, [.0082 * hs, .0076 * hs], skin, L, 7); S.rod(m, e, [.0076 * hs, .0062 * hs], skin, L, 7); S.ball(...m, .0076 * hs, .0076 * hs, .0076 * hs, skin, L, 7); S.ball(...e, .0062 * hs, .0070 * hs, .0062 * hs, mix(skin, [.8, .45, .4], .25), L, 7); }
      S.rod([hx, .842, .024 * hs], [hx - q * .010, .800, .046 * hs], [.0105 * hs, .0080 * hs], skin, L, 7); S.ball(hx - q * .010, .800, .046 * hs, .0080 * hs, .0090 * hs, .0080 * hs, skin, L, 7);
    } else S.ball(hx, .805, .004, .020, .062, .032, skin, L, 6);
  }
  S.mat = 0;
  // legs and shoes
  const lr = .064 + (w - 1) * .045, boot = s.boots || st === 'uniform', shoe = s.boots ? hex('#4a3a2a') : f ? mul(legs, .5) : hex('#1d1a1a');
  if (s.skirt) S.tube([{ y: .92, rx: .16, rz: .12 }, { y: .74, rx: .185, rz: .145 }, { y: sits ? .66 : .40, rx: .20, rz: .16 }], N, () => mul(top, .8), jt);
  for (const [q, T, L] of [[1, TL, SL], [-1, TR, SR]]) {
    const rows = hi ? 14 : 7, R = []; for (let k = 0; k <= rows; k++) { const t = k / rows, y = .93 - t * .835; const under = !sits && long < .75 ? 1 - .42 * sm(long + .02, long + .12, y) : 1 - .24 * sm(long - .015, long + .03, y); R.push({ y, x: q * (.082 + t * .010), z: -.006 * Math.sin(t * Math.PI), rx: under * lr * (1.10 - .40 * sm(0, .9, t)), rz: under * lr * (1.24 - .48 * sm(0, .9, t)) }); }
    S.tube(R, hi ? 16 : 8, (a, k) => s.skirt ? skin : boot && k > rows * .72 ? shoe : legs, (x, y) => y > .82 ? [HIP, T, sm(.95, .82, y)] : [T, L, sm(.54, .42, y)]);
    S.grid(hi ? 18 : 8, hi ? 8 : 4, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI, X = Math.sin(b) * Math.sin(a), Y = Math.cos(b), Z = Math.sin(b) * Math.cos(a), toe = sm(-.2, 1, Z); return { p: [q * .092 + X * (.046 + .004 * toe), Math.max(.004, .050 + Y * (.052 - toe * .018)), .040 + Z * .125], c: Y < -.55 ? mul(shoe, .4) : shoe, j: L }; });
  }
  if (st === 'uniform') {                             // the yellow coat: belt, pocket flaps, name badge
    const [rx, rz] = prof(1.03); S.tube([{ y: 1.052, rx: rx + .008, rz: rz + .008 }, { y: 1.05, rx: rx + .013, rz: rz + .013 }, { y: 1.012, rx: rx + .013, rz: rz + .013 }, { y: 1.01, rx: rx + .008, rz: rz + .008 }], N, () => mul(top, .70), () => [HIP, CHEST, .5]);
    S.mat = 4; { const z = chestZ(.088, 1.285); S.box(.088, 1.285, z + .004, .052, .024, .010, [.86, .84, .80], CHEST); if (hi) S.box(.088, 1.285, z + .0065, .036, .007, .009, [.03, .03, .04], CHEST); } S.mat = 0; if (hi) { for (const q of [-1, 1]) S.box(q * .115, .90, prof(.90)[1] - .024, .10, .030, .014, mul(top, .78), [HIP, q > 0 ? TL : TR, .3]); }
  }
  S.mat = 0; hold(S, s, prof, rig, hi); S.chestZ = chestZ;
  return S;
}

// things in their hands (joined to a forearm), so they move with the arm
function hold(S, s, prof, rig, hi) {
  const P = s.prop, hx = rig[FR][0] - .008, lx = rig[FL][0] + .008;
  if (P === 'phone') { S.box(hx + .016, .775, .034, .010, .135, .068, hex('#15161a'), FR); S.box(hx + .0215, .775, .034, .003, .120, .058, [.75, 1.0, 1.25], FR); }
  if (P === 'baby') { S.ball(0, 1.20, prof(1.2)[1] + .075, .095, .13, .085, hex('#efe3c4'), CHEST, hi ? 18 : 8); S.ball(.012, 1.335, prof(1.3)[1] + .085, .054, .058, .056, (X, Y, Z) => Y > .1 ? hex('#8fb3a4') : SKINS[Math.max(0, s.skin - 1)], CHEST, hi ? 16 : 8); for (const q of [-1, 1]) S.rod([q * .11, 1.42, .05], [q * .07, 1.27, prof(1.25)[1] + .05], .016, hex('#c7b98f'), CHEST); }
  if (P === 'flowers') { S.rod([hx, .70, .03], [hx, .93, .10], [.020, .055], hex('#efe6d2'), FR, 10); for (let k = 0; k < 11; k++) { const a = k * 2.4, r = .014 + k * .005; S.ball(hx + Math.sin(a) * r, .955 + hash(k) * .03, .115 + Math.cos(a) * r, .021, .019, .021, [hex('#e65f7a'), hex('#f2f0ea'), hex('#b03a5c')][k % 3], FR, hi ? 8 : 5, .2, k); } }
  if (P === 'papers') { S.box(0, .985, .24, .30, .035, .22, u => mul([.86, .84, .79], .8 + .2 * (Math.round(u * 30) % 2)), HIP); }
}

// things on the floor beside them: a separate still shape, standing to the person's side
function prop(s, hi = true) {
  const S = new Shape(), P = s.prop, tint = hex(['#7a4c3a', '#3f5d6d', '#8b8f56', '#5b4a6a', '#a8674a', '#2f4a45'][(s.name || 'a').charCodeAt(0) % 6]), M = hex('#2a2a2e');
  const x = s.pose === 'bench' ? .62 : .46, z = .06;
  const case_ = (x, y, z, w, h, d, c, handle = 1) => { S.box(x, y + h / 2, z, w, h, d, u => mul(c, Math.abs(u - .5) < .06 ? .7 : 1), 0); if (handle) { S.rod([x - w * .3, y + h, z], [x - w * .3, y + h + handle * .30, z], .008, M, 0); S.rod([x + w * .3, y + h, z], [x + w * .3, y + h + handle * .30, z], .008, M, 0); S.rod([x - w * .3, y + h + handle * .30, z], [x + w * .3, y + h + handle * .30, z], .011, M, 0); } for (const q of [-1, 1]) S.ball(x + q * w * .36, .025, z, .025, .025, .025, M, 0, 6); };
  if (s.pose === 'sitcase') S.box(0, .225, -.02, .56, .43, .40, u => mul(tint, Math.abs(u - .35) < .05 || Math.abs(u - .65) < .05 ? .55 : 1), 0);
  if (P === 'case') case_(x, .03, z, .38, .56, .24, tint);
  if (P === 'smallcase') { S.box(0, .60, .24, .30, .20, .14, u => mul(hex('#6b3a2c'), Math.abs(u - .5) < .07 ? .6 : 1), 0); S.rod([-.05, .72, .24], [.05, .72, .24], .010, M, 0); }
  if (P === 'hatbox') S.tube([{ y: .30, rx: .19, rz: .19, x, z }, { y: .30, rx: .195, rz: .195, x, z }, { y: .235, rx: .195, rz: .195, x, z }, { y: .235, rx: .18, rz: .18, x, z }, { y: 0, rx: .18, rz: .18, x, z }], 24, (a, k) => k < 3 ? hex('#d98ba0') : mul(hex('#f3e6de'), Math.round(a * 8 / Math.PI) % 2 ? 1 : .82), () => 0, { capA: .001 });
  if (P === 'trolley') { const c = hex('#8d9499'); S.box(x + .1, .20, 0, .52, .04, .86, c, 0); S.rod([x - .14, .2, -.42], [x - .14, 1.0, -.50], .016, c, 0); S.rod([x + .34, .2, -.42], [x + .34, 1.0, -.50], .016, c, 0); S.rod([x - .14, 1.0, -.50], [x + .34, 1.0, -.50], .020, hex('#c23b3b'), 0); case_(x + .1, .22, .05, .46, .26, .66, hex('#3f5d6d'), 0); case_(x + .1, .48, .02, .42, .22, .56, hex('#7a4c3a'), 0); for (const a of [-.18, .18]) for (const b of [-.36, .36]) S.ball(x + .1 + a, .07, b, .035, .07, .07, M, 0, 8); }
  if (P === 'cello') { const c = hex('#7d1f2c'), X = x + .08; S.tube([[1.62, .055, .05], [1.60, .075, .06], [1.36, .075, .06], [1.18, .13, .10], [1.02, .215, .13], [.86, .20, .13], [.74, .165, .125], [.60, .20, .13], [.40, .265, .145], [.20, .25, .14], [.06, .13, .10]].map(([y, rx, rz]) => ({ y, rx, rz, x: X, z: -.1 })), 26, (a, k) => mul(c, .9 + .2 * Math.max(0, Math.sin(a * 2 + 1))), () => 0, { capA: .02, capB: -.02 }); }
  if (P === 'rucksack') { S.ball(x, .27, z, .19, .27, .15, tint, 0, 16); S.ball(x, .22, z + .12, .13, .14, .08, mul(tint, .75), 0, 12); }
  if (P === 'bag') { S.ball(x, .19, z, .20, .19, .12, hex('#6a4632'), 0, 16); S.grid(16, 5, (u, v) => { const a = u * Math.PI, b = v * Math.PI * 2; return { p: [x + Math.cos(a) * (.11 + Math.cos(b) * .010), .33 + Math.sin(a) * .15, z + Math.sin(b) * .010], c: hex('#4a2e20'), j: 0 }; }); }
  if (P === 'steelcase') { S.box(x, .20, z, .40, .32, .30, u => mul(hex('#aab4ba'), Math.round(u * 24) % 3 ? 1 : .8), 0); S.rod([x - .07, .39, z], [x + .07, .39, z], .012, M, 0); }
  if (P === 'laptop') { const o = s.pose === 'floor' ? [0, .40, .40] : s.pose === 'stand' ? null : [0, .60, .32]; if (o) { S.box(o[0], o[1], o[2], .33, .016, .22, hex('#9aa0a6'), 0); S.box(o[0], o[1] + .105, o[2] + .13, .33, .21, .012, hex('#8a9096'), 0); S.box(o[0], o[1] + .108, o[2] + .123, .30, .18, .004, [.62, .95, 1.25], 0); } else case_(x, .03, z, .34, .46, .20, tint); }
  if (P === 'bucket') { S.tube([{ y: .32, rx: .15, rz: .15, x, z }, { y: 0, rx: .115, rz: .115, x, z }], 18, () => hex('#c8483a'), () => 0); S.rod([x + .02, .05, z], [x + .20, 1.35, z - .18], .012, hex('#d8c9a0'), 0); }
  if (P === 'toolbox') { S.box(x, .13, z, .46, .24, .22, u => u < .35 ? hex('#26282c') : hex('#c43f34'), 0); S.rod([x - .1, .29, z], [x + .1, .29, z], .014, M, 0); }
  if (P === 'box') { S.box(x, .16, z, .40, .30, .32, hex('#b48a5c'), 0); S.tube([{ y: .46, rx: .035, rz: .035, x: x + .06, z }, { y: .30, rx: .035, rz: .035, x: x + .06, z }], 12, () => hex('#f0e5cf'), () => 0, { capA: .001 }); S.ball(x - .09, .34, z, .07, .08, .07, hex('#4f7a4c'), 0, 9, .3); }
  if (P === 'cane') { S.rod([.36, 0, .34], [.36, .84, .20], .012, hex('#5a3521'), 0); S.rod([.36, .84, .20], [.36, .84, .30], .014, hex('#5a3521'), 0); }
  if (P === 'dino') { const c = hex('#6fae5a'); S.ball(x - .1, .11, .16, .07, .08, .13, c, 0, 12); S.rod([x - .1, .14, .25], [x - .1, .30, .31], [.035, .028], c, 0, 8); S.ball(x - .1, .32, .34, .034, .030, .050, c, 0, 10); S.rod([x - .1, .10, .05], [x - .1, .05, -.14], [.045, .010], c, 0, 8); }
  return S.i.length ? S : null;
}

// the blanket you put round somebody: over the shoulders, open at the front
function blanket() {
  const S = new Shape(), C = hex('#f5b711'), edge = .34;
  S.grid(64, 26, (u, v) => {
    const a = edge + u * (Math.PI * 2 - edge * 2), sn = Math.sin(a), cs = Math.cos(a), fr = Math.max(0, cs), t = sm(0, .24, v), near = Math.min(u, 1 - u), fold = (.004 + .026 * v) * Math.sin(a * 8 + Math.sin(a * 2) * 2 + v * .8) + .010 * v * Math.sin(a * 19 + v * 2);
    const roll = v < .06 ? .010 * Math.sin(v / .06 * Math.PI) : 0, y = 1.470 - .030 * fr + roll - .085 * t * Math.pow(Math.abs(sn), 1.4) - Math.max(0, v - .10) * .72 - .022 * Math.sin(a * 3) * v;
    const rx = .082 + .180 * t + .030 * v + fold, rz = .076 + .092 * t * (cs < 0 ? 1.05 : 1.12) + .060 * v + fold;
    return { p: [sn * rx, y, cs * rz + (near < .02 ? .006 : 0) - .002], c: mul(C, 1 - (v > .955 ? .34 : 0) - (v > .84 && v < .885 || near < .012 ? .28 : 0)), j: y > 1.02 ? CHEST : [CHEST, sn > 0 ? TL : TR, sm(1.02, .84, y) * .72 * sm(-.3, .3, cs)] };
  });
  return S;
}
// where the number goes: three patches on the back of the yellow coat (left digit, right digit, a single digit in the middle)
function numberPatch(s) {
  numberPatch.z = numberPatch.z || figure(s, false).chestZ; const S = new Shape(), uv = [], slot = [], w = s.w;
  for (const back of [1, 0]) for (let k = 0; k < 3; k++) {
    const q = back ? 1 : -1, size = back ? 1 : .38, c = [.0585, -.0585, 0][k] * q * size + (back ? 0 : -.106), hw = .060 * size, top = back ? 1.375 : 1.325;
    S.grid(6, 6, (u, v) => { const x = c + q * (hw - u * hw * 2), y = top - v * .235 * size, r = numberPatch.z(x, y) + (back ? .0035 : .0030); uv.push(u, 1 - v); slot.push(k); return { p: [x, y, back ? -r : r], c: [.03, .03, .035], j: CHEST }; });
  }
  S.uv = uv; S.slot = slot; return S;
}

// ------------------------------------------------------------------ standing, sitting, walking
// pose(...) returns the angles; write(...) turns them into matrices for the picture
function restPose() { return { y: 0, lean: 0, twist: 0, brow: 0, smile: 0, r: Array.from({ length: JOINTS }, () => [0, 0, 0]) }; }
const D = Math.PI / 180;
function poseOf(s, st, out) {
  const o = out || restPose(), r = o.r, t = st.t, ph = (s.id || 0) * 1.7; for (const a of r) a[0] = a[1] = a[2] = 0; o.y = 0;
  const br = Math.sin(t * 1.3 + ph), slump = (s.slump || 0) * (st.settled ? 1.1 : 1), P = s.pose;
  let arm = 7 + (s.w - 1) * 16 + (s.style === 'puffer' ? 6 : 0);
  r[UL][2] = arm * D; r[UR][2] = -arm * D; r[FL][0] = -14 * D; r[FR][0] = -14 * D;
  r[CHEST][0] = (slump * 13 + br * .5) * D; r[HEAD][0] = (slump * 14 - br * .4) * D;
  if (st.walk > 0) {                                  // walking
    const c = st.phase, a = st.walk * .88; r[TL][0] = Math.sin(c) * -30 * a * D; r[TR][0] = Math.sin(c) * 30 * a * D; r[SL][0] = Math.max(0, Math.sin(c + 2.1)) * 48 * a * D; r[SR][0] = Math.max(0, Math.sin(c + 2.1 + Math.PI)) * 48 * a * D;
    r[UL][0] = Math.sin(c) * 26 * a * D; r[UR][0] = Math.sin(c) * -26 * a * D; r[FL][0] = -26 * a * D; r[FR][0] = -26 * a * D; r[CHEST][0] += 5 * a * D; r[CHEST][1] = Math.sin(c) * 6 * a * D; r[HEAD][1] = -r[CHEST][1]; o.y = Math.abs(Math.cos(c)) * .022 * a - .012 * a;
  } else if (P === 'bench' || P === 'sitcase') {
    o.y = P === 'bench' ? -.415 : -.400; r[TL][0] = r[TR][0] = -84 * D; r[SL][0] = 80 * D; r[SR][0] = 87 * D; r[TL][1] = 9 * D; r[TR][1] = -9 * D;
    r[UL][0] = -24 * D; r[UR][0] = -28 * D; r[FL][0] = -52 * D; r[FR][0] = -46 * D; r[UL][2] = arm * .8 * D; r[UR][2] = -arm * .8 * D; r[FL][1] = -26 * D; r[FR][1] = 26 * D; r[CHEST][0] += 5 * D;
  } else if (P === 'floor') {
    o.y = -.775; r[TL][0] = -124 * D; r[TR][0] = -112 * D; r[SL][0] = 98 * D; r[SR][0] = 78 * D; r[TL][1] = 10 * D; r[TR][1] = -6 * D; r[HIP][0] = -10 * D; r[CHEST][0] += 10 * D; r[HEAD][0] += 4 * D;
    r[UL][0] = -46 * D; r[UR][0] = -44 * D; r[FL][0] = -44 * D; r[FR][0] = -50 * D; r[FL][1] = -20 * D; r[FR][1] = 20 * D;
  } else {                                            // standing, weight on one leg
    const q = (s.id || 0) % 2 ? 1 : -1; r[HIP][2] = q * 2.2 * D; r[CHEST][2] = -q * 3.6 * D; r[TL][2] = (3 - q * 2.2) * D; r[TR][2] = (-3 - q * 2.2) * D; r[SL][0] = q > 0 ? 7 * D : 0; r[SR][0] = q < 0 ? 7 * D : 0; r[TL][0] = q > 0 ? -4 * D : 0; r[TR][0] = q < 0 ? -4 * D : 0; r[CHEST][1] = Math.sin(t * .4 + ph) * 4 * D;
  }
  const A = st.ask || 0;                              // calling out: an arm up, waving
  if (A > 0) { const wv = Math.sin(t * 6 + ph) * 16; r[UR][0] = r[UR][0] * (1 - A) + -20 * A * D; r[UR][2] = r[UR][2] * (1 - A) + (-142 + wv * .4) * A * D; r[FR][0] = r[FR][0] * (1 - A) - 18 * A * D; r[FR][2] = (18 + wv) * A * D; r[FR][1] *= 1 - A; r[HEAD][0] -= 5 * A * D; }
  if (s.prop === 'phone' && !A && !(st.walk > 0) && !st.met) { r[UR][0] = -34 * D; r[FR][0] = -92 * D; r[FR][1] = 24 * D; r[HEAD][0] += 17 * D; r[HEAD][1] -= 8 * D; }
  if (s.prop === 'baby' && !(st.walk > 0)) { r[UL][0] = -30 * D; r[FL][0] = -80 * D; r[FL][1] = -48 * D; if (!A) { r[UR][0] = -32 * D; r[FR][0] = -72 * D; r[FR][1] = 50 * D; } r[CHEST][2] += Math.sin(t * 1.6) * 3 * D; }
  if (s.prop === 'flowers' && !(st.walk > 0)) { r[FR][0] = -74 * D; r[UR][0] = -8 * D; r[FR][1] = 20 * D; }
  if (s.belly && !(st.walk > 0)) { r[UL][0] = -18 * D; r[FL][0] = -64 * D; r[FL][1] = -56 * D; }
  if (st.attend && !(st.walk > 0)) {                  // one of you, listening: leaning in, hands together
    const L = Math.min(1, st.attend); r[CHEST][0] += 5 * L * D; r[HEAD][0] += ((st.low || 0) * 22 + Math.sin(t * 2.1 + ph) * 3) * L * D; r[HEAD][2] += 7 * Math.sin(ph * 3) * L * D; r[UL][0] = -22 * L * D; r[UR][0] = -20 * L * D; r[FL][0] = (-14 - 62 * L) * D; r[FR][0] = (-14 - 60 * L) * D; r[FL][1] = -42 * L * D; r[FR][1] = 42 * L * D;
    if (st.low > .1) { const k = st.low; o.y -= .30 * k; r[TL][0] = -86 * k * D; r[SL][0] = 92 * k * D; r[TR][0] = -14 * k * D; r[SR][0] = 78 * k * D; }   // down on one knee for somebody sitting
  }
  if (st.talk) { const j = Math.max(0, Math.sin(t * 10 + ph) * .55 + Math.sin(t * 16.3) * .45) * (.55 + .45 * Math.sin(t * 2.9 + ph)); r[JAW][0] = j * 7.5 * D; r[HEAD][0] += Math.sin(t * 2.3) * 2.2 * D; r[HEAD][1] += Math.sin(t * 1.1 + ph) * 5 * D; r[FL][0] += Math.sin(t * 2.7) * 9 * D; }
  if (st.up) r[HEAD][0] -= st.up * D;
  if (st.asleep) { r[HEAD][0] += 20 * st.asleep * D; r[HEAD][2] += 12 * st.asleep * ((s.id || 0) % 2 ? 1 : -1) * D; }
  // eyes: the head turns most of the way to what they're looking at, the eyes do the rest, in small jumps
  const jump = Math.floor(t * 1.6 + ph), awake = 1 - (st.asleep || 0), look = st.look, dart = look && look.k > .5 ? .028 : .16; let ey = (hash(jump, ph) - .5) * dart, ex = (hash(jump, ph, 2) - .5) * dart * .6;
  if (look) { const k = look.k * awake; r[HEAD][1] += Math.max(-.95, Math.min(.95, look.yaw)) * .72 * k; const tilt = r[HIP][0] + r[CHEST][0] + r[HEAD][0]; r[HEAD][0] += (-look.pitch - tilt) * .62 * k; ey += (look.yaw - r[CHEST][1] - r[HEAD][1]) * k; ex += (-look.pitch - (r[HIP][0] + r[CHEST][0] + r[HEAD][0])) * k; }
  ey = Math.max(-.50, Math.min(.50, ey)); ex = Math.max(-.32, Math.min(.38, ex)); r[EYEL][1] = r[EYER][1] = ey; r[EYEL][0] = r[EYER][0] = ex;
  const slow = st.stare ? .10 : .27, bl = (t * slow + hash(s.id || 0) * 3) % 1, shut = bl > 1 - slow * .19 ? Math.sin((bl - 1 + slow * .19) / (slow * .19) * Math.PI) : 0; r[LIDS][0] = Math.max(st.asleep || 0, shut) * 43 * D + Math.max(-.10, ex) * .62 * awake;
  o.brow = (st.talk ? .0016 * Math.max(-.4, Math.sin(t * 1.9 + ph)) : 0) - ex * .003 - shut * .0006; o.smile = (st.smile || 0) * .0042 + (st.talk ? .0008 * Math.sin(t * 3.1 + ph) : 0);
  return o;
}
function write(arr, row, o, rig, x, z, dir, scale) {  // each joint is 3 rows of 4
  const M = write.M || (write.M = Array.from({ length: JOINTS }, () => new Float64Array(12)));
  for (let k = 0; k < JOINTS; k++) {
    const [ax, ay, az] = o.r[k], p = rig[k], cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    // R = Rz * Ry * Rx
    const a = cz * cy, b = cz * sy * sx - sz * cx, c = cz * sy * cx + sz * sx, d = sz * cy, e = sz * sy * sx + cz * cx, f = sz * sy * cx - cz * sx, g = -sy, h = cy * sx, i = cy * cx;
    const tx = p[0] - (a * p[0] + b * p[1] + c * p[2]), ty = p[1] - (d * p[0] + e * p[1] + f * p[2]) + (k === 0 ? o.y : k === BROW ? o.brow : k === SMILE ? o.smile : 0), tz = p[2] - (g * p[0] + h * p[1] + i * p[2]);
    const m = M[k]; let P;
    if (k === 0) { const C = Math.cos(dir) * scale, Sn = Math.sin(dir) * scale; P = write.root || (write.root = new Float64Array(12)); P[0] = C; P[1] = 0; P[2] = Sn; P[3] = x; P[4] = 0; P[5] = scale; P[6] = 0; P[7] = o.floor || 0; P[8] = -Sn; P[9] = 0; P[10] = C; P[11] = z; } else P = M[PARENT[k]];
    for (let q = 0; q < 12; q += 4) { const p0 = P[q], p1 = P[q + 1], p2 = P[q + 2]; m[q] = p0 * a + p1 * d + p2 * g; m[q + 1] = p0 * b + p1 * e + p2 * h; m[q + 2] = p0 * c + p1 * f + p2 * i; m[q + 3] = p0 * tx + p1 * ty + p2 * tz + P[q + 3]; }
    arr.set(m, (row * JOINTS + k) * 12);
  }
}
const YOU = { name: 'You', id: 0, skin: 2, hair: 'bob', hairC: '#17110f', age: .3, w: .98, h: 1.0, female: 1, top: '#f7b50c', style: 'uniform', shirt: '#22303a', legs: '#22303a', nose: 1.0, pose: 'stand' };
root.FIGURES = { figure, prop, blanket, numberPatch, rigOf, poseOf, restPose, write, JOINTS, YOU, hex, Shape, hash, sm, HEAD };
if (typeof module !== 'undefined') module.exports = root.FIGURES;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
