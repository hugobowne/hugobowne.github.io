/* The sleeper: the top of the island is her head. A relief carved into the summit cliff,
   x across her face, v from chin (0) to hairline (1), z out from the island's axis. */
window.makeSleeper = function (THREE, I, P) {
  const sm = I.sm, G = (x, s) => Math.exp(-(x * x) / (s * s)), Y0 = 9.95, H = 4.25, T = 1.43;
  const eye = { x: .74, v: .515, a: .50, b: .078 };
  // shape. e: 0 asleep, 1 awake
  function z(x, v, e) {
    const ax = Math.abs(x), y = (v - .5) * H;
    let d = 3.02 * Math.sqrt(Math.max(0, 1 - Math.pow(ax / 3.02, 2.2)));
    const oval = Math.pow(ax / (1.86 - .62 * sm(.50, -.02, v)), 2.5) + Math.pow(Math.abs(v - .49) / .56, 3);
    let f = .86 * sm(1.12, -.35, oval);
    // hair: long carved strands, parted in the middle, falling into the cliff
    const hw = sm(.86, 1.14, oval) * sm(-.06, .03, v), part = ax + .55 * v * v + .10 * Math.sin(v * 7 + ax * 2), hq = part * 13 + I.noise(x * 2, y * .5, 8) * 1.3;
    f += hw * (.44 * sm(1.75, 1.05, oval) + .075 * Math.abs(Math.sin(hq)) + .03 * Math.sin(hq * 2.7) - .05) * sm(3.0, 2.3, ax);
    f += .10 * G(ax - .98, .55) * G(v - .37, .10);                       // cheeks
    f -= .30 * G(ax - eye.x, .58) * G(v - .535, .075);                   // sockets
    const bv = .612 + .022 * Math.cos((ax - .75) * 1.8); f += .13 * G(v - bv, .028) * sm(.05, .35, ax) * sm(1.55, 1.0, ax); // brows
    f += .06 * G(ax, 1.1) * G(v - .80, .16);
    // lids: a dome each, with the seam where they meet
    const ex = (ax - eye.x) / eye.a, dome = Math.max(0, 1 - ex * ex - Math.pow((v - eye.v) / eye.b, 2)); f += .17 * Math.pow(dome, .9) + .03 * e * Math.pow(dome, .9);
    const curve = -.034 * (1 - ex * ex), seam = eye.v - .012 + curve, inn = sm(1.02, .8, Math.abs(ex));
    f -= .075 * G(v - seam, .0065) * inn; f += .045 * G(v - seam - .012, .008) * inn; f -= .02 * G(v - (eye.v + .070 * (1 - ex * ex * .9)), .012) * inn;
    let open = 0; if (e > 0 && Math.abs(ex) < .93) { const w = 1 - ex * ex / .87, up = seam + .088 * w * e, lo = seam - .016 * w * e; open = sm(lo - .004, lo + .006, v) * sm(up + .006, up - .004, v) * sm(.93, .80, Math.abs(ex)) * Math.min(1, e * 3); f += .07 * G(v - up - .008, .009) * inn * e; }
    // nose
    const nv = sm(.60, .345, v), nose = (v > .325 ? 1 : sm(.298, .325, v)) * sm(.63, .57, v), nw = .12 + .12 * nv * nv; f += nose * (.17 + .40 * nv) * Math.exp(-Math.pow(ax / nw, 2.6));
    f += nose * .17 * G(ax - .205, .09) * G(v - .347, .022); f -= .06 * G(ax - .13, .06) * G(v - .318, .010);
    // mouth
    const mx = ax / .54, mc = .205 + .006 * mx * mx, mw = sm(1.05, .55, mx); f += .17 * G(v - mc - .020 + .008 * G(ax, .09), .018) * mw; f += .20 * G(v - mc + .026, .021) * sm(.95, .45, mx); f -= .11 * G(v - mc, .0055) * sm(1.12, .9, mx); f -= .07 * G(ax - .57, .07) * G(v - .222, .02);
    f -= .10 * G(v - .135, .022) * G(ax, .45); f += .17 * G(v - .068, .05) * G(ax, .48); f -= .04 * G(ax, .05) * G(v - .262, .025);
    d += f; const under = sm(.03, -.05, v); d -= under * (1.0 * G(ax, 1.6) + .1);
    d -= .5 * sm(1.0, 1.06, v);
    return { d: d - open * .30, open };
  }
  const NX = 170, NY = 180, W = 2.95, pos = new Float32Array((NX + 1) * (NY + 1) * 3), col = new Float32Array(pos.length), idx = [], zs = new Float32Array((NX + 1) * (NY + 1));
  const V0 = -.09, V1 = 1.05;
  const chalk = P.C(0xfffaf0), warm = P.C(0xf3e4cf), shade = P.C(0x7f96cc), c = P.C(0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(idx);
  function build(e) {
    let k = 0; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) { const x = (i / NX * 2 - 1) * W, v = V0 + (V1 - V0) * j / NY, q = z(x, v, e), y = Y0 + v * H; const n = I.noise(x * 1.3, y * .6, 4) * .035 + I.noise(x * 5, y * 3, 9) * .012; zs[k] = q.d + n * (1 - q.open); pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = zs[k]; }
    // crevices take the blue of the sky
    const at = (i, j) => zs[Math.min(NY, Math.max(0, j)) * (NX + 1) + Math.min(NX, Math.max(0, i))]; k = 0;
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) { let s = 0; for (const [r, w] of [[3, 1.1], [8, .8]]) s += w * Math.max(-.03, (at(i + r, j) + at(i - r, j) + at(i, j + r) + at(i, j - r)) / 4 - zs[k]); const v = V0 + (V1 - V0) * j / NY; const x = (i / NX * 2 - 1) * W;
      c.copy(chalk).lerp(warm, .35 + .35 * I.noise(x, v * 5, 2)).lerp(shade, Math.min(.85, Math.max(0, s * 4.2) + sm(.06, -.06, v) * .5)); { const ex = (Math.abs(x) - eye.x) / eye.a, w = sm(1.0, .85, Math.abs(ex)); c.lerp(shade, sm(1.25, .6, ex * ex + Math.pow((v - eye.v) / (eye.b * 1.25), 2)) * .30); if (e < .1) { const s0 = eye.v - .012 - .034 * (1 - ex * ex); c.lerp(P.C(0x31417a), w * G(v - s0, .0095) * .95); c.lerp(P.C(0x31417a), w * sm(-.030, -.012, v - s0) * sm(.004, -.004, v - s0) * sm(.35, .75, Math.sin(ex * 34)) * .8); } }
      const ck = G(Math.abs(x) - 1.0, .42) * G(v - .36, .07); c.lerp(P.C(0xf2b3a2), ck * .28); if (Math.abs(x) < .62) c.lerp(P.C(0xe9a596), sm(.045, .02, Math.abs(v - .207)) * sm(.64, .5, Math.abs(x)) * .42); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  }
  build(0); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, P.lam); mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group(); group.rotation.y = I.ang(T) + Math.PI / 2; group.add(mesh);
  const eyes = [], em = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .1 });
  em.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=normalize(position);'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <color_fragment>', `float a=acos(clamp(vL.z,-1.,1.)), th=atan(vL.y,vL.x); vec3 iris=mix(vec3(.95,.62,.16),vec3(.03,.42,.44),smoothstep(.20,.36,a+.03*sin(th*23.))); iris*=.75+.35*sin(th*41.+3.*sin(th*7.)); iris=mix(iris,vec3(.02,.07,.18),smoothstep(.45,.53,a)); vec3 k=mix(iris,vec3(.97,.94,.88),smoothstep(.525,.545,a)); k=mix(vec3(.006,.01,.03),k,smoothstep(.185,.20,a)); float hl=length(vL.xy-vec2(-.13,.17)); k=mix(vec3(1.6),k,smoothstep(.045,.06,hl)); diffuseColor.rgb=k;`); };
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.56, 40, 30), em); m.position.set(s * eye.x, Y0 + (eye.v + .012) * H, z(eye.x, eye.v + .02, 0).d - .60); m.visible = false; group.add(m); eyes.push(m); }
  // her blanket, drawn up to the chin
  const bl = new THREE.PlaneGeometry(1, 1, 60, 26), bc = []; { const p = bl.attributes.position, cols = [0xf4ead2, 0x4a6dbb, 0xf4ead2, 0xe07566].map(P.C); for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + .5, x = u * 2.35, vv = -.10 + v * (.285 - .07 * u * u); p.setXYZ(i, x, Y0 + vv * H, Math.max(z(x, vv, 0).d, z(x, .07, 0).d - .2) + .10 + .05 * Math.sin(x * 5 + v * 3) * (1 - v * .7)); const q = cols[Math.floor(v * 11.99) % 4]; bc.push(q.r, q.g, q.b); } bl.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3)); bl.computeVertexNormals(); }
  const cover = new THREE.Mesh(bl, P.lam2); cover.castShadow = cover.receiveShadow = true; cover.visible = false; group.add(cover);
  let cur = 0; const v3 = new THREE.Vector3();
  function wake(e) { e = Math.round(e * 24) / 24; if (e === cur) return; cur = e; build(e); eyes.forEach(m => m.visible = e > 0); }
  function look(p) { eyes.forEach(m => { v3.copy(p); group.worldToLocal(v3); v3.sub(m.position); v3.z = Math.max(v3.z, Math.hypot(v3.x, v3.y) * 1.6); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v3.normalize()); }); }
  return { group, mesh, cover, wake, look, z, Y0, H, T, eyes, get e() { return cur; } };
};
