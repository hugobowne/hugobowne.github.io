/* The chalk island: one spiral path, 2 turns from the sea to the summit, swept as a single skin.
   Everything is placed by t (turns climbed) and r (distance from the island's axis). */
window.makeIsland = function (THREE, BGU) {
  const TAU = Math.PI * 2, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;

  // ---- noise
  const hash = (x, y, z) => { let h = x * 374761393 + y * 668265263 + z * 1274126177 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
  const noise = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
    const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z);
    const l = (a, b, k) => a + (b - a) * k;
    return l(l(l(hash(X, Y, Z), hash(X + 1, Y, Z), u), l(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
      l(l(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), l(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1;
  };
  const fbm = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1) * .3 + noise(x * 4.3, y * 4.3, z * 4.3) * .15;

  // ---- the spiral
  const KEYS = [[-.16, -1.7], [0, .9], [.10, .9], [.18, 1.7], [.28, 1.7], [.44, 4.3], [.70, 4.3], [.93, 7.3], [1.08, 7.3], [1.30, 9.6], [1.57, 9.6], [1.97, 14.4], [3.01, 14.4]];
  const T0 = -.16, STEP = .2;
  const ang = t => t * TAU;
  const yAt = t => { if (t <= KEYS[0][0]) return KEYS[0][1]; for (let i = 1; i < KEYS.length; i++) if (t <= KEYS[i][0]) { const [a, ya] = KEYS[i - 1], [b, yb] = KEYS[i]; return lerp(ya, yb, (t - a) / (b - a)); } return 14.4; };
  const yStep = t => { for (let i = 1; i < KEYS.length; i++) if (t <= KEYS[i][0]) { const [, ya] = KEYS[i - 1], [, yb] = KEYS[i], y = yAt(t); if (yb - ya < .01) return ya; const n = Math.round((yb - ya) / STEP), h = (yb - ya) / n; return ya + Math.min(n, Math.floor((y - ya) / h + .5)) * h; } return 14.4; };
  const base = t => t >= 2 ? 3.1 : 9.4 - 3.15 * t;
  const bump = (t, c, w) => { const x = (t - c) / w; return Math.exp(-x * x); };
  const rOut = t => base(t) + .55 * bump(t, .23, .06) + 1.0 * bump(t, .52, .09) + .7 * bump(t, .67, .05) + .75 * bump(t, 1.0, .07) + 1.35 * bump(t, 1.43, .12) * (t < 2 ? 1 : 0);
  const rIn = t => t >= 2 ? 0 : t < 0 ? base(0) - 2.6 - t * 1 : base(t) - 2.6;
  // the line the suitcase walks
  const rWalk = t => t >= 1.9 ? lerp(rIn(t) + .95, 1.9, sm(1.9, 2.02, t)) : rIn(t) + .95 + 1.75 * bump(t, 1.43, .11);
  const at = (t, r, y) => new THREE.Vector3(Math.cos(ang(t)) * r, y === undefined ? ground(t, r) : y, -Math.sin(ang(t)) * r);
  function ground(t, r) {
    const o = r - rIn(t);
    if (t < 1.97 && o > .36 && o < 1.56) return yStep(t);
    return yAt(t) + mound(t, r);
  }
  const mound = (t, r) => { const p = [Math.cos(ang(t)) * r, -Math.sin(ang(t)) * r]; return .1 * noise(p[0] * .8, 3, p[1] * .8) * sm(1.5, 2.1, r - rIn(t)) * sm(rOut(t), rOut(t) - .5, r); };
  // nearest ledge under a point, given roughly which turn
  function locate(x, z, near) { let a = Math.atan2(-z, x) / TAU; const t = a + Math.round(near - a); return { t, r: Math.hypot(x, z) }; }

  // ---- mesh
  const ts = []; for (let i = 1; i < KEYS.length; i++) {
    const [a, ya] = KEYS[i - 1], [b, yb] = KEYS[i];
    if (yb - ya < .01) { const n = Math.ceil((b - a) * 90); for (let k = 0; k <= n; k++) ts.push(lerp(a, b, k / n)); }
    else { const n = Math.round((yb - ya) / STEP); for (let k = 0; k < n; k++) { const m = lerp(a, b, (k + .5) / n); ts.push(m - 1e-5, m + 1e-5, lerp(a, b, (k + 1) / n)); } }
  }
  ts.push(.8401, .8402, .9999, 1.0001, 1.9999, 2.0001); ts.sort((a, b) => a - b);
  const CL = 16, PATH = 11, ROWS = PATH + CL + 1;
  const pos = [], col = [], idx = [];
  const CHALK = new THREE.Color(0xfffaf0), WARM = new THREE.Color(0xf2e4cf), SHADE = new THREE.Color(0x8fa6d8), TURF = new THREE.Color(0x86a845), TURF2 = new THREE.Color(0xb3bd55), DEEP = new THREE.Color(0x9fd8cc), WORN = new THREE.Color(0xf6ecd6);
  const c = new THREE.Color();
  const push = (t, r, y, colr, turf) => { const a = ang(t); pos.push(Math.cos(a) * r, y, -Math.sin(a) * r); col.push(colr.r, colr.g, colr.b, turf); };
  for (const t of ts) {
    const ri = rIn(t), ro = rOut(t), Y = yAt(t), YS = yStep(t), top = t >= 1.97, a = ang(t), cx = Math.cos(a), cz = -Math.sin(a);
    const wall = t < 2 ? yAt(t + 1) - Y : 0;
    const occ = r => t >= 2 ? 1 : 1 - .5 * Math.exp(-(r - ri) / .75) * sm(0, 2, wall);
    const grass = (r, k) => { const n = fbm(cx * r * .9, 7, cz * r * .9); c.copy(TURF).lerp(TURF2, sm(-.35, .45, n)); c.lerp(SHADE, (1 - occ(r)) * .5); return c.multiplyScalar(lerp(.75, 1.04, occ(r)) * k); };
    const pathC = r => { const n = fbm(cx * r * 1.6, 2, cz * r * 1.6); c.copy(WORN).lerp(CHALK, sm(-.3, .3, n)); return c.lerp(SHADE, (1 - occ(r)) * .75); };
    const R = [ri, ri + .35, ri + .36, ri + .95, ri + 1.55, ri + 1.56];
    if (top) { const w = Math.max(ri, 0); for (let i = 0; i < 6; i++) R[i] = lerp(w, ro - .5, i / 6); }
    for (let i = 0; i < 6; i++) { const onStep = !top && i >= 2 && i <= 4; const gy = onStep ? YS : Y + mound(t, R[i]);
      const wear = top ? 0 : onStep ? 1 : 0; push(t, R[i], gy - (i === 0 && !top ? .05 : 0), wear ? pathC(R[i]) : grass(R[i], 1), wear ? 0 : 1); }
    for (const k of [.3, .62, .86, 1]) { const r = lerp(R[5], ro, k); push(t, r, Y + mound(t, r) - (k === 1 ? .07 : 0), grass(r, k === 1 ? 1.08 : 1), 1); }
    push(t, ro + .1, Y - .22, grass(ro, .82), 1);
    // cliff
    const join = t - 1 >= T0, yb = join ? yAt(t - 1) - .12 : -1.9, rb = join ? rIn(t - 1) : base(Math.max(t, 0)) + .9 - Math.min(0, t) * 0;
    for (let i = 0; i <= CL; i++) {
      const k = i / CL, y = lerp(Y - .3, yb, k), kk = Math.pow(k, 1.5);
      let r = lerp(ro - .12, rb, i === 0 ? 0 : lerp(k, kk, .35));
      if (rOut(t) - base(t) > .1) r = lerp(ro - .12, rb, 1 - Math.pow(1 - k, 1.8));
      const tap = sm(0, .12, k) * sm(1, .86, k);
      const px = cx * r, pz = cz * r;
      const flute = noise(px * 1.15, y * .22, pz * 1.15) * .30 + noise(px * 2.9, y * .5, pz * 2.9) * .13 + Math.abs(noise(px * .5, y * .15, pz * .5)) * -.25;
      const strata = (((y * 1.7 + noise(px * .3, 1, pz * .3) * .7) % 1 + 1) % 1); r += tap * (flute + (strata < .16 ? -.1 : 0) + .1);
      const foot = join ? Math.exp(-(y - yb) / .8) : 0, lip = Math.exp(-(Y - y) / .35);
      c.copy(CHALK).lerp(WARM, sm(.0, .5, fbm(px * .5, y * .9, pz * .5)) * .8); c.lerp(SHADE, Math.min(.8, foot * .55 + lip * .5 + Math.max(0, -flute) * .75));
      if (strata < .16) c.lerp(SHADE, .28 * tap);
      if (!join) { c.lerp(DEEP, sm(.7, -.2, y) * .85); }
      push(t, r, y, c, 0);
    }
  }
  const N = ts.length;
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < ROWS - 1; j++) { const a = i * ROWS + j, b = a + ROWS; if (j === PATH - 1) { } idx.push(a, a + 1, b, b, a + 1, b + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
  g = BGU.toCreasedNormals(g, 1.0);
  // split turf flag off into its own attribute
  { const c4 = g.attributes.color, n = c4.count, c3 = new Float32Array(n * 3), tf = new Float32Array(n); for (let i = 0; i < n; i++) { c3[i * 3] = c4.getX(i); c3[i * 3 + 1] = c4.getY(i); c3[i * 3 + 2] = c4.getZ(i); tf[i] = c4.getW(i); } g.setAttribute('color', new THREE.BufferAttribute(c3, 3)); g.setAttribute('turf', new THREE.BufferAttribute(tf, 1)); }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float turf; varying float vTurf; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTurf=turf; vW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vTurf; varying vec3 vW;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float a=n3(vW*5.), b=n3(vW*vec3(17.,17.,17.)); vec3 chalk=diffuseColor.rgb*(.93+.09*a+.04*b);
  float layer=fract(vW.y*.85+.35*n3(vW*vec3(.45,.1,.45))); float flint=smoothstep(.03,.0,abs(layer-.5))*smoothstep(.45,.75,n3(vW*vec3(1.5,.8,1.5))*.6+n3(vW*vec3(6.,3.,6.))*.4);
  chalk=mix(chalk,vec3(.30,.34,.44),flint*.75);
  vec3 grass=diffuseColor.rgb*(.80+.30*b+.16*a);
  diffuseColor.rgb=mix(chalk,grass,smoothstep(.35,.65,vTurf)); }`);
  };
  const mesh = new THREE.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group(); group.add(mesh);

  // ---- tufts and thrift
  const R = window.Sim.rng(11), dummy = new THREE.Object3D();
  const blade = new THREE.BufferGeometry(); { const p = [], cc = [], n = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, l = .10 + .07 * (i % 3), w = .017, ox = Math.cos(a) * .03, oz = Math.sin(a) * .03, bx = Math.cos(a) * l * .55, bz = Math.sin(a) * l * .55; p.push(ox - Math.sin(a) * w, 0, oz + Math.cos(a) * w, ox + Math.sin(a) * w, 0, oz - Math.cos(a) * w, ox + bx, l * 1.5, oz + bz); for (let k = 0; k < 3; k++) { n.push(0, 1, 0); const v = k === 2 ? 1.15 : .72; cc.push(v, v, v * .9); } } blade.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); blade.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); }
  const nT = 1500, tufts = new THREE.InstancedMesh(blade, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), nT); tufts.receiveShadow = true;
  const spots = [];
  const place = (minEdge) => { for (;;) { const t = R() * 2.99; const ri = rIn(t), ro = rOut(t); let r = t >= 1.97 ? Math.sqrt(R()) * (ro - .15) : R() < .16 ? ri + .12 + R() * .2 : lerp(ri + 1.62, ro - .02, Math.pow(R(), .7)); if (t >= 2 && r < .7) continue; const o = r - ri; if (t < 1.97 && o > .33 && o < 1.6) continue; if (t < .02) continue; if (Math.abs(t - .055) < .02) continue; return { t, r }; } };
  for (let i = 0; i < nT; i++) { const { t, r } = place(); dummy.position.copy(at(t, r)); dummy.rotation.set((R() - .5) * .3, R() * TAU, (R() - .5) * .3); const s = .55 + R() * .75; dummy.scale.set(s, s * (.55 + R() * .45), s); dummy.updateMatrix(); tufts.setMatrixAt(i, dummy.matrix); c.copy(TURF).lerp(TURF2, R()).multiplyScalar(.85 + R() * .3); tufts.setColorAt(i, c); }
  group.add(tufts);
  const pinkG = new THREE.IcosahedronGeometry(.045, 0), nP = 330, pinks = new THREE.InstancedMesh(pinkG, new THREE.MeshLambertMaterial(), nP);
  let k = 0; while (k < nP) { const { t, r } = place(), q = 3 + R() * 8 | 0, white = R() < .3; for (let j = 0; j < q && k < nP; j++) { const p = at(t, r); p.x += (R() - .5) * .45; p.z += (R() - .5) * .45; const L = locate(p.x, p.z, t); if (L.r > rOut(L.t) - .05 || (t < 1.97 && L.r - rIn(L.t) < 1.6)) { if (R() < .3) break; continue; } dummy.position.set(p.x, ground(L.t, L.r) + .12 + R() * .06, p.z); dummy.rotation.set(R() * 3, R() * 3, 0); dummy.scale.setScalar(.7 + R() * .7); dummy.updateMatrix(); pinks.setMatrixAt(k, dummy.matrix); c.set(white ? 0xffffff : 0xee9ab8).multiplyScalar(.9 + R() * .15); pinks.setColorAt(k, c); k++; } }
  group.add(pinks);

  return { group, mesh, ang, at, ground, yAt, yStep, rIn, rOut, rWalk, base, locate, noise, fbm, sm, lerp, TAU };
};
