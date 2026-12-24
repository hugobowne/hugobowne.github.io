// A small kit for building solid things out of simple shapes, merged into one mesh per thing.
// Plain script: call Shapes(THREE, RoundedBoxGeometry) to get the tools.
window.Shapes = function (THREE, RoundedBox) {
'use strict';
const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion, E3 = THREE.Euler;
const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.base = new M4(); }
  // o: {x,y,z, rx,ry,rz, sx,sy,sz, snow (0..1 how readily snow lies on it), glow (lit after dark), m}
  add(g, color, o = {}) {
    if (g.index) { const t = g.toNonIndexed(); g.dispose(); g = t; }
    const m = o.m ? o.m.clone() : new M4().compose(new V3(o.x || 0, o.y || 0, o.z || 0),
      new Q().setFromEuler(new E3(o.rx || 0, o.ry || 0, o.rz || 0)), new V3(o.sx || 1, o.sy || 1, o.sz || 1));
    m.premultiply(this.base);
    const nm = new THREE.Matrix3().getNormalMatrix(m), P = g.attributes.position, N = g.attributes.normal, v = new V3();
    const col = typeof color === 'string' ? rgb(color) : color, snow = o.snow ?? .5, glow = o.glow || 0;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(col[0], col[1], col[2]); this.a.push(snow, glow);
    }
    g.dispose(); return this;
  }
  // y is the bottom of the box, which is how one thinks of things standing on the ground.
  box(w, h, d, color, o = {}) {
    const r = o.r ?? Math.min(w, h, d) * .12;
    const g = r > .012 ? new RoundedBox(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
    return this.add(g, color, { ...o, y: (o.y || 0) + (o.mid ? 0 : h / 2) });
  }
  cyl(r0, r1, h, color, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, o.n || 18, o.hs || 1, !!o.open), color, { ...o, y: (o.y || 0) + (o.mid ? 0 : h / 2) }); }
  ball(r, color, o = {}) { return this.add(new THREE.SphereGeometry(r, o.n || 14, o.m2 || Math.ceil((o.n || 14) * .7)), color, o); }
  // A tapering limb along points; rad is a number or a function of 0..1. Ends are rounded.
  limb(pts, rad, color, o = {}) {
    const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))) : new THREE.LineCurve3(new V3(...pts[0]), new V3(...pts[1]));
    const S = o.s || 10, R = o.n || 8, f = typeof rad === 'function' ? rad : () => rad;
    const fr = curve.computeFrenetFrames(S), pos = [], idx = [];
    const ring = (c, i, r) => { for (let j = 0; j < R; j++) { const a = j / R * Math.PI * 2; const v = c.clone().addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r); pos.push(v.x, v.y, v.z); } };
    let rows = 0; const capN = o.cap ?? 3;
    for (let k = 0; k < capN; k++) { const t = (k + .01) / capN * Math.PI / 2; ring(curve.getPoint(0).addScaledVector(fr.tangents[0], -Math.cos(t) * f(0)), 0, Math.sin(t) * f(0)); rows++; }
    for (let i = 0; i <= S; i++) { ring(curve.getPoint(i / S), i, f(i / S)); rows++; }
    for (let k = capN - 1; k >= 0; k--) { const t = (k + .01) / capN * Math.PI / 2; ring(curve.getPoint(1).addScaledVector(fr.tangents[S], Math.cos(t) * f(1)), S, Math.sin(t) * f(1)); rows++; }
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; idx.push(a, b, a + R, b, b + R, a + R); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // CatmullRom frames can turn the tube inside out; make sure it faces outward.
    const a = new V3(), n = new V3(), c = curve.getPoint(.5), mid = (Math.floor(rows / 2)) * R; a.fromBufferAttribute(g.attributes.position, mid); n.fromBufferAttribute(g.attributes.normal, mid);
    if (a.sub(c).dot(n) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); }
    return this.add(g, color, o);
  }
  lathe(prof, color, o = {}) { return this.add(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), o.n || 20), color, o); }
  // Gable roof: ridge along x, w wide, d deep, h high, with an overhanging thickness and gable walls.
  gable(w, h, d, color, wall, o = {}) {
    const { x = 0, y = 0, z = 0, over = .14 } = o, L = Math.hypot(d / 2 + over, h * (d / 2 + over) / (d / 2)), a = Math.atan2(h, d / 2);
    for (const s of [1, -1]) this.add(new RoundedBox(w + over * 2, .11, L, 1, .03), color, { x, y: y + h - Math.sin(a) * L / 2 + .05, z: z + s * Math.cos(a) * L / 2, rx: s * a, snow: o.snow ?? .3 });
    const sh = new THREE.Shape([[-d / 2, 0], [d / 2, 0], [0, h]].map(p => new THREE.Vector2(...p)));
    if (wall) this.add(new THREE.ExtrudeGeometry(sh, { depth: w - .06, bevelEnabled: false }), wall, { x: x + (w - .06) / 2, y, z, ry: -Math.PI / 2, snow: 0 });
    return this;
  }
  // Sculpt from a distance function: d(x,y,z) is below zero inside. Surface nets over the box lo..hi at grid step h.
  sculpt(d, lo, hi, h, color, o = {}) {
    const nx = Math.ceil((hi[0] - lo[0]) / h), ny = Math.ceil((hi[1] - lo[1]) / h), nz = Math.ceil((hi[2] - lo[2]) / h), X = nx + 1, XY = X * (ny + 1), F = new Float32Array(XY * (nz + 1));
    for (let k = 0, i = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let q = 0; q <= nx; q++) F[i++] = d(lo[0] + q * h, lo[1] + j * h, lo[2] + k * h);
    const id = new Int32Array(F.length).fill(-1), pos = [], nor = [], idx = [], off = [0, 1, X, X + 1, XY, XY + 1, XY + X, XY + X + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let q = 0; q < nx; q++) {
      const i = k * XY + j * X + q; let n = 0, x = 0, y = 0, z = 0;
      for (const [a, b] of E) { const u = F[i + off[a]], v = F[i + off[b]]; if ((u < 0) === (v < 0)) continue; const t = u / (u - v), p = c => [c & 1, c >> 1 & 1, c >> 2 & 1], A = p(a), B = p(b); x += A[0] + (B[0] - A[0]) * t; y += A[1] + (B[1] - A[1]) * t; z += A[2] + (B[2] - A[2]) * t; n++; }
      if (!n) continue; id[i] = pos.length / 3; const px = lo[0] + (q + x / n) * h, py = lo[1] + (j + y / n) * h, pz = lo[2] + (k + z / n) * h, e = h * .6; pos.push(px, py, pz);
      const g = [d(px + e, py, pz) - d(px - e, py, pz), d(px, py + e, pz) - d(px, py - e, pz), d(px, py, pz + e) - d(px, py, pz - e)], l = Math.hypot(...g) || 1; nor.push(g[0] / l, g[1] / l, g[2] / l);
    }
    const quad = (a, b, c, e, f) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; f ? idx.push(a, b, c, a, c, e) : idx.push(a, c, b, a, e, c); };
    for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let q = 1; q < nx; q++) {
      const i = k * XY + j * X + q, a = F[i] < 0;
      if (a !== F[i + 1] < 0) quad(id[i - X - XY], id[i - XY], id[i], id[i - X], a);
      if (a !== F[i + X] < 0) quad(id[i - 1 - XY], id[i - 1], id[i], id[i - XY], a);
      if (a !== F[i + XY] < 0) quad(id[i - 1 - X], id[i - X], id[i], id[i - 1], a);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return this.add(g, color, o);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aux', new THREE.Float32BufferAttribute(this.a, 2));
    g.computeBoundingSphere(); return g;
  }
}
// Little repeatable dice, so the same shore is always built the same way.
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
return { Kit, dice, rgb };
};
