/* The suitcase itself. Case in its own xy plane, handle up, front +z. The lid hinges along the bottom edge. */
window.makeWalker = function (THREE, BGU, P, I) {
  const V = P.V, C = P.C, W = 1.28, H = .94, ZB = -.2, ZM = .06, ZL = .19, c = C(0);
  const LEATHER = C(0xc9452c), LEATHER2 = C(0xa83222), LINING = C(0xf6e3c4), LINE2 = C(0xeec9ae), BRASS = 0xe3b04a, INK = 0x3a477c;
  const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const ext = (s, d, b = 0) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 5 });
  const skin = p => c.copy(LEATHER).lerp(LEATHER2, .5 + .5 * I.noise(p.x * 5, p.y * 5, p.z * 5) * .8 + .15 * I.noise(p.x * 26, p.y * 26, p.z * 26));
  const stripes = p => c.copy(Math.floor((p.x + 5) * 14) % 2 ? LINING : LINE2);
  function half(z0, z1, back) { // back: which z has the panel
    const k = new P.Kit(), ring = rr(W, H, .13), hole = rr(W - .07, H - .07, .10); ring.holes.push(new THREE.Path(hole.getPoints(5)));
    k.add(ext(ring, z1 - z0), (p, n) => { const inside = Math.abs(p.x) < W / 2 - .034 && Math.abs(p.y) < H / 2 - .034 && Math.abs(n.z) < .5; return inside ? stripes(p) : Math.abs(n.z) > .5 && Math.abs(p.z - (back === z0 ? z1 : z0)) < .01 ? c.set(0x8d2a1d) : skin(p); }, [0, 0, z0]);
    const s = Math.sign(back - (z0 + z1) / 2); k.add(ext(rr(W - .01, H - .01, .125), .012, .012), (p, n) => Math.sign(p.z - back) === s || p.z * s > back * s - .012 && n.z * s >= -.3 ? skin(p) : stripes(p), [0, 0, back - .006 - s * .008]);
    for (const x of [-1, 1]) for (const y of [-1, 1]) { k.add(P.sph(.085, 12, 8), BRASS, [x * (W / 2 - .062), y * (H / 2 - .062), back - s * .035], [0, 0, 0], [1, 1, .72]); }
    // straps and stitching
    for (const x of [-.34, .34]) { k.add(P.box(.085, H + .03, .016), 0x7b2418, [x, 0, back + s * .022]); k.add(P.box(.085, .016, Math.abs(z1 - z0)), 0x7b2418, [x, H / 2 + .012, (z0 + z1) / 2]); k.add(P.box(.085, .016, Math.abs(z1 - z0)), 0x7b2418, [x, -H / 2 - .012, (z0 + z1) / 2]); }
    return k;
  }
  const base = half(ZB, ZM, ZB), lidK = half(ZM, ZL, ZL);
  { // handle on the base, clasps on the lid
    base.add(P.sweep([[-.17, H / 2, -.07, .022, .026], [-.16, H / 2 + .1, -.07, .024, .028], [0, H / 2 + .135, -.07, .03, .034], [.16, H / 2 + .1, -.07, .024, .028], [.17, H / 2, -.07, .022, .026]], 24, 9), 0x7b2418); for (const x of [-.17, .17]) base.add(P.box(.07, .03, .08), BRASS, [x, H / 2 + .015, -.07]);
    for (const x of [-.34, .34]) lidK.add(P.box(.10, .075, .03), BRASS, [x, H / 2 - .05, ZL + .03]);
    lidK.add(P.cyl(.045, .045, .02, 16), BRASS, [0, H / 2 - .06, ZL + .015], [Math.PI / 2, 0, 0]);
  }
  { // stitching round the lid, and a label from some earlier journey
    const pts = rr(W - .13, H - .13, .09).getSpacedPoints(84), o = ZL + .014; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (Math.abs(Math.abs(p.x) - .34) < .06) return; lidK.add(P.box(.026, .006, .004), 0xf0c9a0, [p.x, p.y, o], [0, 0, Math.atan2(q.y - p.y, q.x - p.x)]); });
    const disc = (r, z, col, sx = 1) => lidK.add(P.cyl(r, r, .004, 32), col, [.0, -.10, o + z], [Math.PI / 2, 0, 0], [sx, 1, 1]); disc(.205, .0, 0xfff4dc); disc(.185, .003, 0x59b9bd); lidK.add(new THREE.CircleGeometry(.185, 32, Math.PI, Math.PI), 0x2f8fa8, [0, -.10, o + .0062]);
    for (const [y, w, h] of [[-.165, .24, .07], [-.105, .17, .06], [-.052, .10, .055]]) { lidK.add(P.box(w, h, .003), 0xfffaf0, [0, y, o + .007]); lidK.add(P.box(w * 1.06, .014, .003), 0x86a845, [0, y + h / 2, o + .008]); } lidK.add(P.cyl(.026, .026, .003, 14), 0xffd27a, [0, .02, o + .007], [Math.PI / 2, 0, 0]);
  }
  function make() {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const b = base.mesh(); body.add(b);
    const lid = new THREE.Group(); lid.position.set(0, -H / 2, ZM); const l = lidK.mesh(); l.position.set(0, H / 2, -ZM); lid.add(l); body.add(lid);
    const inside = new THREE.Group(); body.add(inside); inside.position.z = ZB + .03; // tools go here
    const limbM = new THREE.MeshLambertMaterial({ color: INK }), glove = new THREE.MeshLambertMaterial({ color: 0xfaf1dc }), shoeM = P.lam;
    const seg = (r1, r2) => { const m = new THREE.Mesh(P.cyl(r2, r1, 1, 9), limbM); m.castShadow = true; root.add(m); return m; }, ball = r => { const m = new THREE.Mesh(P.sph(r, 10, 8), limbM); m.castShadow = true; root.add(m); return m; };
    const shoeK = new P.Kit(); shoeK.add(P.sph(.11, 14, 9), 0x7b2418, [.0, .055, .06], [0, 0, 0], [.72, .62, 1.35]); shoeK.add(P.box(.15, .025, .29), 0xf3e2c2, [0, .012, .06]); shoeK.add(P.cyl(.045, .055, .09, 10), 0x7b2418, [0, .11, -.02]); const shoeG = shoeK.geo();
    const legs = [-1, 1].map(s => { const shoe = new THREE.Mesh(shoeG, shoeM); shoe.castShadow = true; root.add(shoe); return { s, hip: V(s * .33, -H / 2, -.05), foot: V(s * .33, 0, 0), yaw: 0, pitch: 0, a: seg(.042, .046), b: seg(.034, .042), k: ball(.052), shoe }; });
    const handK = new P.Kit(); handK.add(P.sph(.065, 12, 9), 0xfaf1dc, [0, 0, 0], [0, 0, 0], [1, 1.1, .8]); for (let i = 0; i < 3; i++) handK.add(P.sweep([[-.035 + i * .035, .03, 0, .02, .02], [-.045 + i * .045, .095, .012, .019, .019], [-.045 + i * .045, .135, .03, .014, .014]], 6, 6), 0xfaf1dc); handK.add(P.sweep([[.05, -.01, 0, .02, .02], [.095, .04, .02, .018, .018]], 5, 6), 0xfaf1dc); const handG = handK.geo();
    const arms = [-1, 1].map(s => { const hand = new THREE.Mesh(handG, P.lam); hand.castShadow = true; hand.scale.x = s; root.add(hand); return { s, sh: V(s * (W / 2 + .01), .16, -.07), to: V(s * .82, .55, .1), now: V(s * .82, .55, .1), a: seg(.032, .034), b: seg(.028, .032), k: ball(.036), hand, aim: null }; });
    const tmp = V(), tmp2 = V(), d = V(), up = V(0, 1, 0), pole = V(), q = new THREE.Quaternion();
    const link = (m, a, b) => { d.subVectors(b, a); const L = d.length() || .001; m.position.addVectors(a, b).multiplyScalar(.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(up, d.divideScalar(L)); };
    const ik = (a, b, l1, l2, bend, out) => { d.subVectors(b, a); let L = d.length(); if (L > l1 + l2 - .002) { b.copy(a).addScaledVector(d, (l1 + l2 - .002) / L); L = l1 + l2 - .002; d.subVectors(b, a); } d.divideScalar(L || 1); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); pole.copy(bend).addScaledVector(d, -bend.dot(d)).normalize(); out.copy(a).addScaledVector(d, x).addScaledVector(pole, h); };
    const w = {
      root, body, lid, inside, legs, arms, leg: 1.06, grow: 1, lidA: 0, held: null,
      open(a) { w.lidA = a; lid.rotation.x = a; },
      setLimbs(v) { for (const L of legs) [L.a, L.b, L.k, L.shoe].forEach(m => m.visible = v); for (const A of arms) [A.a, A.b, A.k, A.hand].forEach(m => m.visible = v); },
      hold(m) { if (w.held) w.held.parent && w.held.parent.remove(w.held); w.held = m; if (m) arms[1].hand.add(m); },
      // everything below is in root space; grow (0..1) is how far the limbs have come out
      solve(dt) {
        body.updateMatrix(); const l1 = w.leg / 2 * w.grow + .001;
        for (const L of legs) { const hip = tmp.copy(L.hip).applyMatrix4(body.matrix).clone(), an = V(L.foot.x, L.foot.y + .13 * w.grow, L.foot.z); if (w.grow < 1) an.lerpVectors(hip, an, w.grow); const kn = V(); ik(hip, an, l1 + .02, l1 + .02, V(L.s * .18, 0, 1), kn); link(L.a, hip, kn); link(L.b, kn, an); L.k.position.copy(kn); L.shoe.position.set(an.x, an.y - .13, an.z); L.shoe.rotation.set(L.pitch, L.yaw, 0); L.shoe.scale.setScalar(Math.max(.001, w.grow)); }
        for (const A of arms) { A.now.lerp(A.to, 1 - Math.exp(-dt * 9)); const sh = tmp2.copy(A.sh).applyMatrix4(body.matrix).clone(), h = A.now.clone(); if (w.grow < 1) h.lerpVectors(sh, h, w.grow); const el = V(); ik(sh, h, .43 * w.grow + .001, .43 * w.grow + .001, V(A.s * .9, -.5, -.5), el); link(A.a, sh, el); link(A.b, el, h); A.k.position.copy(el); A.hand.position.copy(h); d.subVectors(h, el).normalize(); q.setFromUnitVectors(up, d); A.hand.quaternion.slerp(q, 1 - Math.exp(-dt * 14)); A.hand.scale.set(A.s * Math.max(.001, w.grow), Math.max(.001, w.grow), Math.max(.001, w.grow)); }
      },
      rest(sway = 0) { const y = body.position.y; arms[0].to.set(-.80, y - .52, .12 + sway); arms[1].to.set(.80, y - .52, .12 - sway); },
    };
    return w;
  }
  return { make, W, H, ZB, ZM, ZL };
};
