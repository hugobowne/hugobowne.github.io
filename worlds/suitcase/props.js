/* The things on the island and the tools that belong to them, modelled in code.
   Each is one merged mesh with painted vertices, plus whatever has to move. */
window.makeProps = function (THREE, BGU, I) {
  const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const R = window.Sim.rng(5);
  const lam = new THREE.MeshLambertMaterial({ vertexColors: true }), lam2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: 0 });
  const o = new THREE.Object3D();

  class Kit {
    constructor() { this.g = []; }
    // paint: a colour, or (point, normal, uv) => colour
    add(geo, paint, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
      geo = geo.index ? geo.toNonIndexed() : geo.clone(); o.position.set(...p); o.rotation.set(...r); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.updateMatrix(); geo.applyMatrix4(o.matrix);
      const n = geo.attributes.position.count, a = new Float32Array(n * 3), P = V(), N = V(), f = typeof paint === 'function', base = f ? null : C(paint);
      for (let i = 0; i < n; i++) { const c = f ? paint(P.fromBufferAttribute(geo.attributes.position, i), N.fromBufferAttribute(geo.attributes.normal, i)) : base; a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(k)) geo.deleteAttribute(k);
      this.g.push(geo); return this;
    }
    geo() { return BGU.mergeGeometries(this.g); }
    mesh(m = lam) { const x = new THREE.Mesh(this.geo(), m); x.castShadow = x.receiveShadow = true; return x; }
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 14, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open), sph = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b), tor = (r, t, a = 8, b = 24, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
  const lathe = (pts, n = 24) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n); return g; };
  // a tube with an elliptical section that changes along its length
  function sweep(pts, seg = 28, rad = 12, close = true) {
    const cu = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2]))), pos = [], idx = [], at = (k, j) => { const f = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i, s = u * u * (3 - 2 * u); return pts[i][j] + (pts[i + 1][j] - pts[i][j]) * s; };
    const side = V(), up = V(), T = V();
    for (let i = 0; i <= seg; i++) { const k = i / seg, p = cu.getPoint(k); cu.getTangent(k, T); side.set(0, 0, 1); if (Math.abs(T.z) > .9) side.set(1, 0, 0); up.crossVectors(side, T).normalize(); side.crossVectors(T, up).normalize(); const a = at(k, 3), b = at(k, 4); for (let j = 0; j <= rad; j++) { const q = j / rad * TAU; pos.push(p.x + side.x * Math.cos(q) * b + up.x * Math.sin(q) * a, p.y + side.y * Math.cos(q) * b + up.y * Math.sin(q) * a, p.z + side.z * Math.cos(q) * b + up.z * Math.sin(q) * a); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // weld the seam's normals
    const n = g.attributes.normal; for (let i = 0; i <= seg; i++) { const a = i * (rad + 1), b = a + rad, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    return g;
  }
  const grain = (a, b, f = 9, ax = 'y') => { const A = C(a), B = C(b), c = C(0); return p => { const q = ax === 'y' ? [p.x * f, p.y * .8, p.z * f] : ax === 'x' ? [p.x * .8, p.y * f, p.z * f] : [p.x * f, p.y * f, p.z * .8]; return c.copy(A).lerp(B, I.noise(...q) * .5 + .5); }; };

  // ---------------------------------------------------------------- tools
  // Drawn lying in the xy plane, facing +z. `lo` makes the cheap version used by the hundred.
  const RED = 0xe2532f, ROPE = [0xe9cf9c, 0xc79f62];
  const tool = {
    rope(lo) { const k = new Kit(), a = C(ROPE[0]), b = C(ROPE[1]), c = C(0), tw = p => c.copy(a).lerp(b, .5 + .5 * Math.sin(Math.atan2(p.y, p.x) * 34 + p.z * 40));
      const N = lo ? 1 : 5; for (let i = 0; i < N; i++) k.add(tor(.185 + .012 * Math.sin(i * 3.1), .034, lo ? 5 : 8, lo ? 16 : 56), tw, [.008 * Math.cos(i * 2.2), .008 * Math.sin(i * 1.7), -.085 + i * .043], [.05 * Math.sin(i * 4), .05 * Math.cos(i * 3), i]);
      if (!lo) { for (let i = 0; i < 4; i++) k.add(tor(.115, .026, 7, 20), tw, [-.165 + i * .012, .10 + .012 * i, -.01], [0, Math.PI / 2 - .3 + i * .1, .7], [1, 1, 1]); k.add(cyl(.036, .036, .05, 8), RED, [.19, -.12, .10], [0, 0, .5]); } return k; },
    fish(lo) { const k = new Kit(), top = C(0x4f7fa8), belly = C(0xf4f6f2), pink = C(0xf2b8a8), c = C(0);
      const skin = p => c.copy(belly).lerp(pink, Math.max(0, 1 - Math.abs(p.y) / .03) * .5).lerp(top, Math.min(1, Math.max(0, (p.y - .005) / .045)) * (.8 + .2 * Math.sin(p.x * 70)));
      k.add(sweep([[-.33, 0, 0, .012, .01], [-.24, .004, 0, .07, .04], [-.08, .012, 0, .10, .055], [.12, .006, 0, .075, .04], [.27, 0, 0, .026, .014], [.31, 0, 0, .03, .008]], lo ? 7 : 26, lo ? 6 : 14), skin);
      const fin = (pts, col) => { const s = new THREE.Shape(); pts.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); k.add(new THREE.ExtrudeGeometry(s, { depth: .008, bevelEnabled: false }), col, [0, 0, -.004]); };
      fin([[.28, 0], [.40, .11], [.365, 0], [.40, -.11]], 0x44708f); fin([[-.08, .09], [.0, .165], [.10, .07]], 0x44708f); if (!lo) { fin([[-.02, -.08], [.04, -.14], [.08, -.06]], 0x8fb0c0);
        for (const z of [1, -1]) { k.add(sph(.019, 10, 8), 0xf7f2dc, [-.255, .02, z * .034]); k.add(sph(.011, 8, 6), 0x141a2c, [-.258, .02, z * .046]); k.add(tor(.055, .005, 5, 12, 2.2), 0x7f9fb4, [-.19, 0, z * .036], [0, 0, -1.1]); } } return k; },
    can(lo) { const k = new Kit(), g = C(0x2f9a8c), g2 = C(0x1f6f74), c = C(0), en = p => c.copy(g2).lerp(g, Math.min(1, Math.max(0, (p.y + .22) / .3)));
      const n = lo ? 9 : 22; k.add(lathe([[0, -.2], [.135, -.2], [.14, -.18], [.125, .08], [.128, .095], [.112, .095], [.11, -.1], [0, -.1]], n), en, [-.04, 0, 0]); k.add(tor(.134, .008, 5, n), 0xf4ecd8, [-.04, -.12, 0], [Math.PI / 2, 0, 0]);
      k.add(sweep([[.06, -.13, 0, .03, .03], [.13, -.06, 0, .024, .024], [.2, .06, 0, .018, .018], [.235, .12, 0, .016, .016]], 12, 8), en); k.add(cyl(.05, .018, .045, lo ? 7 : 14), 0xd9a23c, [.246, .14, 0], [0, 0, -.6]);
      k.add(tor(.10, .012, 6, 18, 3.3), en, [-.15, .0, 0], [0, 0, 1.5]); k.add(tor(.105, .011, 6, 18, Math.PI), en, [-.04, .09, 0]); return k; },
    key(lo) { const k = new Kit(), b = 0xe0ad3e, d = 0xb47e22; k.add(cyl(.02, .02, .3, lo ? 5 : 12), b, [.07, 0, 0], [0, 0, Math.PI / 2]);
      const t = lo ? 4 : 8, u = lo ? 8 : 22; for (const [x, y] of [[-.155, .055], [-.155, -.055], [-.215, 0]]) k.add(tor(.047, .016, t, u), b, [x, y, 0]); k.add(cyl(.032, .032, .025, lo ? 6 : 12), d, [-.075, 0, 0], [0, 0, Math.PI / 2]);
      k.add(box(.03, .085, .022), b, [.2, -.05, 0]); k.add(box(.03, .06, .022), b, [.15, -.04, 0]); return k; },
    blanket() { const k = new Kit(), cols = [0xe8dcc3, 0x3d5fa8, 0xe8dcc3, 0xd9695f, 0xe8dcc3, 0x3d5fa8].map(C), c = C(0);
      const st = p => { const i = Math.floor((p.y + .5) * 15); return c.copy(cols[((i % 6) + 6) % 6]).multiplyScalar(.93 + .07 * Math.sin(p.x * 120)); };
      for (let i = 0; i < 4; i++) { const g = new THREE.CapsuleGeometry(.03, .40, 4, 10); const w = .235 - i * .006; k.add(new THREE.BoxGeometry(w * 2, .68 - i * .01, .044, 1, 24, 1), st, [.004 * Math.sin(i * 5), 0, -.075 + i * .05], [0, 0, .008 * Math.sin(i * 3)]); k.add(cyl(.022, .022, .68 - i * .01, 8), st, [w, 0, -.075 + i * .05], [0, 0, 0]); k.add(cyl(.022, .022, .68 - i * .01, 8), st, [-w, 0, -.075 + i * .05]); }
      for (let i = 0; i < 16; i++) k.add(cyl(.006, .003, .035, 4), 0xe8dcc3, [-.21 + i * .028, -.35, .075]); return k; },
    matches(lo) { const k = new Kit(); k.add(box(.44, .2, .09), 0xf3e6c8); k.add(box(.40, .16, .012), 0x2c4c94, [0, 0, .045]); k.add(sph(.05, 14, 8), 0xf4c64e, [0, 0, .05], [0, 0, 0], [1, 1, .2]); for (let i = 0; i < 8; i++) k.add(box(.05, .009, .006), 0xf4c64e, [Math.cos(i / 8 * TAU) * .085, Math.sin(i / 8 * TAU) * .06, .053], [0, 0, i / 8 * TAU]);
      k.add(box(.44, .012, .075), 0x6b3a2c, [0, -.1, 0]); for (let i = 0; i < 5; i++) { k.add(box(.12, .012, .012), 0xe8cf9f, [.25, -.05 + i * .025, .0]); k.add(sph(.013, 8, 6), RED, [.315, -.05 + i * .025, 0]); } return k; },
    hat(lo) { const k = new Kit(), a = C(0xf1d489), b = C(0xd2a551), c = C(0), straw = p => c.copy(a).lerp(b, .5 + .5 * Math.sin(Math.hypot(p.x, p.y) * 210) * .8);
      const n = lo ? 14 : 40; k.add(lathe([[.0, .135], [.09, .13], [.118, .10], [.128, .0], [.17, -.01], [.24, -.004], [.268, .018], [.24, -.012], [.12, -.018], [.112, .09], [0, .118]], n), straw, [0, 0, 0], [Math.PI / 2, 0, 0]);
      k.add(lathe([[.1315, .004], [.129, .042], [.133, .042], [.136, .004]], n), RED, [0, 0, 0], [Math.PI / 2, 0, 0]); if (!lo) k.add(box(.05, .03, .012), RED, [.10, -.09, .03], [0, 0, -.7]); return k; },
  };
  const makeTool = (name) => { const m = tool[name]().mesh(name === 'key' ? metal : lam); m.name = name; return m; };

  // ---------------------------------------------------------------- things
  // Each: { group, h: height, solid: mesh used to find its surface }
  const things = {};
  const wood = grain(0xb98a5b, 0x8d6240, 7, 'x'), dark = grain(0x6f7fb4, 0x56639a, 8);

  { // the boat
    const g = new THREE.Group(), k = new Kit(), pos = [], idx = [], L = 3.3, n = 40, m = 20, half = u => .62 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), u > 0 ? 2.3 : 4.5)), .72) * (u < 0 ? 1 - .22 * u * u : 1);
    const shell = (off, flip) => { const g = new THREE.BufferGeometry(), pos = [], idx = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, b = Math.max(.012, half(u) - off), top = .42 + .26 * Math.pow(Math.abs(u), 2.4) * (u > 0 ? 1.25 : .7), bot = -.12 + .30 * Math.pow(Math.abs(u), 5) + off * .8; for (let j = 0; j <= m; j++) { const v = j / m * 2 - 1, s = Math.sign(v), w = Math.abs(v), y = bot + (top - bot) * Math.pow(w, 1.9), lap = off ? 0 : .022 * (1 - (w * 5) % 1); pos.push(u * L / 2, y, s * (b * Math.pow(w, .55) + lap)); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, c = a + m + 1; flip ? idx.push(a, c, a + 1, c, c + 1, a + 1) : idx.push(a, a + 1, c, c, a + 1, c + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const hull = C(0x2f7f9c), low = C(0xe9553a), stripe = C(0xfaf3e2), c = C(0);
    k.add(shell(0), p => p.y < .02 ? c.copy(low).multiplyScalar(.9) : p.y > .33 + .26 * Math.pow(Math.abs(p.x) / 1.65, 2.4) * (p.x > 0 ? 1.25 : .7) ? stripe : c.copy(hull).multiplyScalar(.9 + .15 * I.noise(p.x * 2, p.y * 20, p.z))); k.add(shell(.045, true), wood);
    const rim = []; for (const s of [1, -1]) { const q = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * 1.98 - .99; q.push([u * L / 2, .425 + .26 * Math.pow(Math.abs(u), 2.4) * (u > 0 ? 1.25 : .7), s * (half(u) + .005), .032, .04]); } k.add(sweep(q, 40, 6), grain(0xd6a876, 0xb98552, 6, 'x')); }
    k.add(sweep([[1.52, -.02, 0, .05, .045], [1.62, .3, 0, .05, .045], [1.655, .80, 0, .045, .04]], 14, 8), grain(0xd6a876, 0xb98552, 6)); k.add(box(.05, .52, .5), wood, [-1.625, .34, 0]);
    for (const x of [-.95, -.15, .7]) k.add(box(.26, .04, half(x / (L / 2)) * 1.86), grain(0xcf9f6c, 0xa97747, 7, 'z'), [x, .27, 0]);
    k.add(cyl(.022, .022, 2.2, 8), 0xd9b284, [.0, .47, .2], [0, .08, Math.PI / 2]); k.add(box(.5, .02, .13), 0xf7efe0, [1.2, .47, .1], [0, .08, 0]);
    const mesh = k.mesh(lam2); g.add(mesh); things.boat = { group: g, solid: mesh, h: .75 };
  }
  { // the pelican, facing +x, standing on a post
    const g = new THREE.Group(), body = new Kit(), head = new Kit(), post = new Kit(), w = C(0xfffaf4), p1 = C(0xf6d2c8), gr = C(0x3a4058), c = C(0), fe = p => c.copy(w).lerp(p1, .5 * (I.noise(p.x * 5, p.y * 5, p.z * 5) * .5 + .5));
    body.add(sweep([[-.52, .30, 0, .02, .05], [-.42, .34, 0, .075, .11], [-.18, .40, 0, .23, .22], [.08, .44, 0, .27, .25], [.27, .50, 0, .2, .18], [.34, .62, 0, .10, .10], [.31, .78, 0, .075, .07]], 34, 18), fe);
    for (const s of [1, -1]) { body.add(sweep([[.18, .52, s * .17, .10, .03], [.0, .50, s * .235, .17, .045], [-.25, .42, s * .22, .13, .04], [-.5, .33, s * .11, .035, .015]], 20, 10), p => p.x < -.28 ? gr : c.copy(w).lerp(p1, .35 + .3 * Math.sin(p.x * 46 + p.y * 30))); body.add(cyl(.024, .02, .22, 7), 0xf0a03c, [.02, .12, s * .1]); body.add(sph(.09, 10, 6), 0xf0a03c, [.07, .015, s * .1], [0, 0, 0], [1.1, .16, .8]); }
    head.add(sweep([[0, -.05, 0, .075, .07], [-.02, .1, 0, .062, .06], [.01, .2, 0, .075, .07], [.07, .25, 0, .09, .078], [.14, .235, 0, .05, .05]], 20, 14), fe); head.add(sweep([[.10, .245, 0, .038, .045], [.3, .17, 0, .022, .036], [.56, .055, 0, .014, .03], [.60, .03, 0, .02, .014]], 18, 10), 0xf2b04a); head.add(sweep([[.08, .2, 0, .045, .035], [.2, .115, 0, .085, .035], [.38, .06, 0, .06, .028], [.56, .035, 0, .012, .014]], 18, 10), p => c.set(0xf08a4e).lerp(p1, .25));
    for (const s of [1, -1]) { head.add(sph(.03, 10, 8), 0xf7cf9b, [.09, .262, s * .062], [0, 0, 0], [1, 1, .5]); head.add(sph(.016, 10, 8), 0x141a2c, [.095, .264, s * .076]); } for (let i = 0; i < 4; i++) head.add(sweep([[.03, .3, 0, .012, .008], [-.05, .33 - i * .03, 0, .008, .006], [-.13, .30 - i * .045, 0, .002, .002]], 6, 5), fe);
    post.add(cyl(.17, .2, 1.3, 14), grain(0xa98a6b, 0x7a6350, 9), [0, -.65, 0]); post.add(cyl(.185, .185, .05, 14), 0x9a7c60, [0, -.02, 0]); post.add(tor(.19, .025, 6, 18), 0xd9b98a, [0, -.3, 0], [Math.PI / 2, 0, 0]); post.add(tor(.19, .025, 6, 18), 0xd9b98a, [0, -.345, 0], [Math.PI / 2, 0, .4]);
    const b = body.mesh(), h = head.mesh(), po = post.mesh(); h.position.set(.31, .82, 0); const bird = new THREE.Group(); bird.add(b, h); bird.scale.setScalar(1.18); g.add(bird, po); bird.position.y = .62; po.position.y = .62; things.pelican = { group: g, bird, head: h, body: b, post: po, solid: b, h: 1.75 };
  }
  { // the orange tree
    const g = new THREE.Group(), k = new Kit(), tips = []; const bark = grain(0x9a8472, 0x6f5c52, 10);
    const limb = (p, d, l, r, dep) => { const q = [], n = 4; let c = p.clone(), v = d.clone(); for (let i = 0; i <= n; i++) { q.push([c.x, c.y, c.z, r * (1 - .42 * i / n), r * (1 - .42 * i / n)]); if (i === n) break; v.add(V((R() - .5) * .5, .10, (R() - .5) * .5)).normalize(); c = c.clone().addScaledVector(v, l / n); } k.add(sweep(q, 8, 7), bark); if (dep === 0) { tips.push(c); return; } const m = dep === 2 ? 4 : 3; const a0 = R() * TAU; for (let i = 0; i < m; i++) { const a = a0 + i / m * TAU; limb(c, V(Math.cos(a) * .85, .55 + R() * .4, Math.sin(a) * .85).normalize(), l * .62, r * .55, dep - 1); } if (dep < 2) tips.push(c); };
    limb(V(0, -.1, 0), V(.06, 1, .03), 1.25, .13, 2);
    const trunk = k.mesh(); g.add(trunk);
    // leaves: folded diamonds gathered round the branch tips, lit as if each clump were a ball
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .055, .02, .1, 0, -.012, .11, 0, 0, 0, 0, -.012, .11, -.055, .02, .1, .055, .02, .1, 0, -.02, .24, 0, -.012, .11, 0, -.012, .11, 0, -.02, .24, -.055, .02, .1], 3));
    const lm = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: 0xffffff }); const NL = 1250, leaves = new THREE.InstancedMesh(lg, lm, NL), dN = new Float32Array(NL * 3), rest = []; const cen = V(0, 2.0, 0);
    { const n = new Float32Array(36); for (let i = 0; i < 12; i++) n[i * 3 + 1] = 1; lg.setAttribute('normal', new THREE.BufferAttribute(n, 3)); }
    lg.setAttribute('ball', new THREE.InstancedBufferAttribute(dN, 3)); lm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 ball;').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*ball;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    const c = C(0), dir = V(), q = V(); for (let i = 0; i < NL; i++) { const tp = tips[i % tips.length]; dir.set(R() * 2 - 1, R() * 2 - .8, R() * 2 - 1).normalize(); const p = tp.clone().addScaledVector(dir, .20 + .22 * Math.pow(R(), .5)); o.position.copy(p); q.copy(p).addScaledVector(dir, 1).add(V((R() - .5), (R() - .7), (R() - .5))); o.lookAt(q); o.rotateZ(R() * 6); const s = .85 + R() * .6; o.scale.setScalar(s); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix); rest.push(o.matrix.clone()); const nn = dir.clone().multiplyScalar(.6).add(p.clone().sub(cen).normalize()).normalize(); dN.set([nn.x, nn.y, nn.z], i * 3); c.set(0x2f7f4a).lerp(C(0x7fb84c), Math.pow(R(), 1.4)).multiplyScalar(.7 + .35 * (dir.y * .5 + .5)); leaves.setColorAt(i, c); }
    leaves.castShadow = true; leaves.receiveShadow = true; g.add(leaves);
    const NO = 64, og = sph(.088, 12, 9), oranges = new THREE.InstancedMesh(og, new THREE.MeshLambertMaterial({ color: 0xff8a1f, emissive: 0x7a2400, emissiveIntensity: .5 }), NO); const orest = []; for (let i = 0; i < NO; i++) { const tp = tips[(i * 7) % tips.length]; dir.set(R() * 2 - 1, -.1 - R() * .8, R() * 2 - 1).normalize(); const p = tp.clone().addScaledVector(dir, .36 + R() * .08); orest.push(p); o.position.copy(p); o.rotation.set(0, 0, 0); o.scale.setScalar(.9 + R() * .3); o.updateMatrix(); oranges.setMatrixAt(i, o.matrix); } oranges.castShadow = true; oranges.count = 26; g.add(oranges);
    const st = new Kit(); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, s = .1 + R() * .06; st.add(new THREE.IcosahedronGeometry(s, 1), p => c.set(0xf4ecdd).multiplyScalar(.85 + .15 * Math.min(1, p.y * 8)), [Math.cos(a) * .55, .03, Math.sin(a) * .55], [R() * 3, R() * 3, 0], [1.1, .7, .9]); } st.add(cyl(.52, .52, .05, 20), 0x7a5a48, [0, .02, 0]); g.add(st.mesh());
    things.tree = { group: g, solid: trunk, leaves, rest, oranges, orest, tips, h: 3.1 };
  }
  { // the clock, facing +z
    const g = new THREE.Group(), k = new Kit(), cream = 0xfbf3df, gold = 0xe0ad3e;
    k.add(box(.86, .12, .5), dark, [0, .06, 0]); k.add(box(.76, .62, .44), dark, [0, .43, 0]); k.add(box(.5, .38, .02), grain(0x8695c6, 0x6b7ab0, 8), [0, .43, .225]); k.add(box(.84, .07, .48), dark, [0, .77, 0]);
    k.add(box(.09, 1.1, .36), dark, [-.255, 1.35, 0]); k.add(box(.09, 1.1, .36), dark, [.255, 1.35, 0]); k.add(box(.6, 1.1, .04), 0x1a2040, [0, 1.35, -.16]); k.add(box(.6, .06, .36), dark, [0, .83, 0]); k.add(box(.72, .08, .46), dark, [0, 1.92, 0]);
    k.add(box(.80, .80, .44), dark, [0, 2.34, 0]); k.add(box(.92, .07, .54), dark, [0, 2.77, 0]); { const s = new THREE.Shape(); s.moveTo(-.42, 0); s.quadraticCurveTo(-.2, .04, -.1, .26); s.lineTo(.1, .26); s.quadraticCurveTo(.2, .04, .42, 0); k.add(new THREE.ExtrudeGeometry(s, { depth: .38, bevelEnabled: false }), dark, [0, 2.8, -.19]); } k.add(sph(.075, 14, 10), gold, [0, 3.13, 0]); for (const x of [-.4, .4]) { k.add(cyl(.03, .03, .74, 10), gold, [x, 2.34, .22]); k.add(sph(.05, 10, 8), gold, [x * 1.02, 2.86, .2]); }
    k.add(cyl(.34, .34, .03, 40), cream, [0, 2.34, .225], [Math.PI / 2, 0, 0]); k.add(tor(.345, .026, 8, 44), gold, [0, 2.34, .24]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, big = i % 3 === 0; k.add(box(big ? .03 : .016, big ? .085 : .06, .01), 0x232b4e, [Math.sin(a) * .275, 2.34 + Math.cos(a) * .275, .243], [0, 0, -a]); } for (const x of [-.1, .1]) k.add(cyl(.022, .022, .02, 12), 0x232b4e, [x, 2.41, .238], [Math.PI / 2, 0, 0]); k.add(tor(.10, .009, 5, 16, 1.7), 0x232b4e, [0, 2.26, .243], [0, 0, Math.PI * 1.5 - .85]);
    const mesh = k.mesh(); g.add(mesh); const hand = (l, w) => { const q = new Kit(); q.add(box(w, l, .012), 0x232b4e, [0, l / 2 - .03, 0]); q.add(sph(.022, 8, 6), 0x232b4e); const m = q.mesh(); m.castShadow = false; m.position.set(0, 2.34, .255); g.add(m); return m; };
    const hour = hand(.19, .026), min = hand(.27, .017); min.position.z = .265; const pk = new Kit(); pk.add(cyl(.01, .01, .8, 6), gold, [0, -.4, 0]); pk.add(cyl(.105, .105, .03, 24), gold, [0, -.82, 0], [Math.PI / 2, 0, 0]); const pend = pk.mesh(metal); pend.position.set(0, 1.86, .02); g.add(pend);
    things.clock = { group: g, solid: mesh, hour, min, pend, h: 3.1 };
  }
  { // the lamp
    const g = new THREE.Group(), k = new Kit(), iron = 0x5f6fa6, c = C(0);
    k.add(cyl(.62, .72, .22, 28), p => c.set(0xf8f0e0).multiplyScalar(.95), [0, .1, 0]); k.add(cyl(.42, .5, .2, 28), 0xfdf6e8, [0, .3, 0]); k.add(lathe([[.2, .4], [.11, .55], [.085, .8], [.075, 1.9], [.12, 2.0], [.075, 2.05], [.2, 2.2], [.34, 2.24], [.34, 2.29], [0, 2.29]], 20), iron); for (const y of [.85, 1.35]) k.add(tor(.09, .02, 6, 18), 0xe0ad3e, [0, y, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.add(cyl(.016, .016, .72, 6), iron, [Math.cos(a) * .3, 2.64, Math.sin(a) * .3]); } k.add(lathe([[.40, 2.98], [.38, 3.03], [.2, 3.2], [.07, 3.28], [.05, 3.4], [.09, 3.45], [.05, 3.52], [0, 3.6]], 24), iron); k.add(tor(.33, .02, 6, 24), iron, [0, 2.99, 0], [Math.PI / 2, 0, 0]); k.add(cyl(.05, .07, .14, 12), 0xfaf3e2, [0, 2.36, 0]);
    const mesh = k.mesh(); g.add(mesh); const glass = new THREE.Mesh(cyl(.295, .295, .68, 20, true), new THREE.MeshLambertMaterial({ color: 0xdff4ff, transparent: true, opacity: .28, depthWrite: false })); glass.position.y = 2.64; g.add(glass);
    things.lamp = { group: g, solid: mesh, glass, h: 3.5, fire: V(0, 2.56, 0) };
  }
  { // your chair
    const k = new Kit(), w = grain(0xe9e2cf, 0xcfc4a8, 8); for (const [x, z] of [[-.24, -.22], [.24, -.22], [-.24, .22], [.24, .22]]) k.add(cyl(.026, .02, z < 0 ? 1.08 : .5, 8), w, [x, z < 0 ? .54 : .25, z]); k.add(box(.58, .045, .54), grain(0xdcb983, 0xc09a60, 12, 'x'), [0, .5, 0]); for (const y of [.72, .88, 1.02]) k.add(box(.5, .07, .025), w, [0, y, -.22]); for (const z of [-.22, .22]) k.add(cyl(.014, .014, .48, 6), w, [0, .22, z], [0, 0, Math.PI / 2]); const m = k.mesh(), g = new THREE.Group(); g.add(m); things.chair = { group: g, solid: m, h: 1.08 };
  }
  { // the jetty: planks along +x from 0 to 5
    const k = new Kit(); for (let i = 0; i < 17; i++) k.add(box(.27, .07, 1.25 + R() * .1), grain(0xdcc7a4, 0xb39a76, 6, 'z'), [.15 + i * .295, 0, (R() - .5) * .05], [0, (R() - .5) * .03, 0]); for (const x of [.6, 2.6, 4.7]) for (const z of [-.6, .6]) { k.add(cyl(.085, .095, 2.6, 9), grain(0xb59d80, 0x80705f, 9), [x, -.95, z]); } k.add(box(5, .1, .1), 0xa58c6c, [2.5, -.08, -.42]); k.add(box(5, .1, .1), 0xa58c6c, [2.5, -.08, .42]); k.add(cyl(.05, .06, .26, 10), 0x2c3560, [3.7, .15, -.5]); k.add(cyl(.09, .09, .04, 10), 0x2c3560, [3.7, .28, -.5]); const g = new THREE.Group(); g.add(k.mesh()); things.jetty = { group: g };
  }
  { // a ship, for the nights without a lamp. Lies on her side.
    const k = new Kit(), pts = []; k.add(sweep([[-4.2, .9, 0, .3, .5], [-3.6, .4, 0, 1.0, 1.0], [-1, .1, 0, 1.25, 1.3], [1.6, .2, 0, 1.15, 1.15], [3.6, .7, 0, .7, .5], [4.6, 1.2, 0, .15, .1]], 36, 18), p => p.y < -.2 ? C(0x9c3f35) : p.y > .75 ? C(0xe9dcc2) : C(0x34406e)); k.add(box(6.6, .12, 1.9), 0xc9ab80, [-.2, .92, 0]); k.add(box(1.5, .8, 1.3), 0xf2e8d2, [-2.5, 1.35, 0]); k.add(cyl(.09, .13, 5, 9), 0xb98f62, [.6, 3.2, 0]); k.add(cyl(.05, .05, 2.8, 7), 0xb98f62, [.6, 4.3, 0], [Math.PI / 2 + .3, 0, 0]);
    const s = new THREE.PlaneGeometry(2.6, 2.8, 10, 10), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, .35 * Math.sin((y + 1.4) * 1.1) * Math.cos(x * .8)); if (y < -1) p.setY(i, y + .5 * Math.abs(Math.sin(x * 5))); } s.computeVertexNormals(); k.add(s, 0xf4ead6, [.75, 2.8, 0], [0, Math.PI / 2, .1]); const m = k.mesh(lam2), g = new THREE.Group(); g.add(m); m.rotation.set(.62, 0, .16); things.ship = { group: g };
  }
  return { Kit, tool, makeTool, things, lam, lam2, metal, sweep, lathe, box, cyl, sph, tor, grain, C, V };
};
