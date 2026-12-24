/* Two people with bones you can pose. Heads, bodies, hands and shoes come from bodies.js; sleeves and trousers are bent here. */
window.makePeople = function (THREE, W) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lit = W.lit;
  function unpack(d) {
    const raw = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
    const p = new Uint16Array(raw(d.p)), n = new Int8Array(raw(d.m)), c = new Uint8Array(raw(d.c)), ix = new Uint16Array(raw(d.i)), N = d.n, P = new Float32Array(N * 3), C = new Float32Array(N * 3), Q = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i++) { const k = i % 3; P[i] = d.lo[k] + p[i] / 65535 * (d.hi[k] - d.lo[k]); Q[i] = n[i] / 127; C[i] = Math.pow(c[i] / 255, 2.2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
  }
  const G = {}; for (const k in window.BODIES) G[k] = unpack(window.BODIES[k]);
  // skin, cloth and hair: soft light that lets a little red through, and patterns drawn finely
  const soft = (key, color, extra = {}) => lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, envMapIntensity: .35, ...extra }), { key, vhead: 'varying vec3 vP; varying vec3 vNo;', vert: 'vP = position; vNo = normal;', fhead: 'varying vec3 vP; varying vec3 vNo;', color,
    emit: ` { vec3 V_ = normalize(cameraPosition - vWP); float rim = pow(1. - max(0., dot(normalize(vWN), V_)), 3.); totalEmissiveRadiance += diffuseColor.rgb * rim * (uSky * 1.3 + .03); }` });
  const headMat = { inez: soft('hinez', `{ float red = step(.35, diffuseColor.r) * step(diffuseColor.g, .13) * step(.02, vP.y); if (red > .5) { vec2 u = vec2(atan(vP.x, vP.z + .02) * .085, vP.y) / vec2(.0200, .0175); u.x += .5 * mod(floor(u.y), 2.); vec2 f = fract(u) - .5; float r = length(f), e = fwidth(r) + .02; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .85, .62) * (.45 + diffuseColor.r * .8), smoothstep(.22 + e, .22, r)); } }`), you: soft('hyou', '') };
  const cloth = { inez: `{ float y = vP.y, a = atan(vP.x, vP.z) * .13; float v = abs(fract(a / .011 + .5) - .5), row = fract(y / .009 - v * 1.1); diffuseColor.rgb *= .80 + .32 * smoothstep(.0, .5, row) * smoothstep(1., .6, row); vec2 u = vec2(a / .044, (y - .345) / .034); float band = step(abs(y - .345), .030); float d = abs(fract(u.x) - .5) + abs(u.y) * .55; vec3 cr = vec3(.92, .80, .55) * (.75 + .4 * smoothstep(0., .5, row)); if (band > .5 && d < .40 && d > .16) diffuseColor.rgb = cr; if (abs(y - .390) < .006 || abs(y - .300) < .006) diffuseColor.rgb = cr; }`,
    you: `{ if (abs(abs(vP.x) - .033) < .0075 && vP.z > .088 && vP.y < .458 && vP.y > .309 && vNo.z < .985) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .80, .70), smoothstep(.0055, .0045, abs(abs(vP.x) - .0325))); float t = fract((vP.x + vP.y) * 420.); diffuseColor.rgb *= .97 + .05 * t; }` };
  const sleeveMat = c => lit(new THREE.MeshStandardMaterial({ color: c, roughness: .85, envMapIntensity: .3 }), { key: 'sleeve' + c, vhead: 'varying vec2 vU;', vert: 'vU = uv;', fhead: 'varying vec2 vU;', color: c === '#1f6f78' ? `{ float v = abs(fract(vU.x * 26.) - .5), row = fract(vU.y * 52. - v * 1.1); diffuseColor.rgb *= .78 + .34 * smoothstep(.0, .5, row) * smoothstep(1., .6, row); if (abs(vU.y - .60) < .012 || abs(vU.y - .66) < .012) diffuseColor.rgb = vec3(.86, .74, .50); }` : '' });
  const plain = (c, r = .8) => lit(new THREE.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: .4 }));
  const eyeMat = iris => new THREE.ShaderMaterial({ uniforms: { ...W.U, iris: { value: new THREE.Color(iris) }, lum: { value: 1 } }, vertexShader: 'varying vec3 p, n; void main() { p = position; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p, n; uniform vec3 iris; uniform float lum; void main() { vec3 d = normalize(p); float a = acos(clamp(d.z, -1., 1.)); vec3 c = vec3(.80, .76, .72) * (.55 + .45 * smoothstep(-.9, .4, -d.y * .8 + .2)); float th = atan(d.y, d.x); vec3 ir = iris * (.65 + .5 * smoothstep(.20, .45, a) + .22 * sin(th * 23.)); ir = mix(ir, iris * .25, smoothstep(.48, .58, a)); c = mix(ir, c, smoothstep(.57, .61, a)); c = mix(vec3(.01), c, smoothstep(.22, .26, a)); c *= lum * (.72 + .28 * smoothstep(.95, .2, d.y)); vec2 h = n.xy - vec2(-.24, .36); c += vec3(1., .92, .8) * smoothstep(.13, .07, length(h)) * .9 * min(1., lum); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` });
  // a bent tube: shoulder, elbow, wrist
  function tube(mat, N = 16, S = 12) {
    const g = new THREE.BufferGeometry(), P = new Float32Array((N + 1) * (S + 1) * 3), Nn = new Float32Array(P.length), uv = new Float32Array((N + 1) * (S + 1) * 2), ix = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { uv.set([j / S, i / N], (i * (S + 1) + j) * 2); if (i < N && j < S) { const a = i * (S + 1) + j, b = a + S + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const p = V(), t = V(), s = V(), u = V(), ref = V();
    m.userData.set = (a, b, c, r0, r1, r2, crease = .006) => {
      for (let i = 0; i <= N; i++) { const k = i / N; // rounded corner at the elbow
        const A = (1 - k) * (1 - k), B = 2 * k * (1 - k), C = k * k, l = k < .5 ? k * 2 : (k - .5) * 2, sh = .62;
        const lx = k < .5 ? a.x + (b.x - a.x) * l : b.x + (c.x - b.x) * l, ly = k < .5 ? a.y + (b.y - a.y) * l : b.y + (c.y - b.y) * l, lz = k < .5 ? a.z + (b.z - a.z) * l : b.z + (c.z - b.z) * l;
        const w = Math.exp(-Math.pow((k - .5) * 5.5, 2)) * sh; p.set(lx + (a.x * A + b.x * B + c.x * C - lx) * w, ly + (a.y * A + b.y * B + c.y * C - ly) * w, lz + (a.z * A + b.z * B + c.z * C - lz) * w);
        const q = .5 + .5 * Math.tanh((k - .5) * 5); t.set((b.x - a.x) * (1 - q) + (c.x - b.x) * q, (b.y - a.y) * (1 - q) + (c.y - b.y) * q, (b.z - a.z) * (1 - q) + (c.z - b.z) * q).normalize();
        ref.set(0, 0, 1); if (Math.abs(t.z) > .9) ref.set(0, 1, 0); s.crossVectors(ref, t).normalize(); u.crossVectors(t, s);
        let r = k < .5 ? r0 + (r1 - r0) * l : r1 + (r2 - r1) * l; r += crease * (Math.sin(i * 2.3 + r0 * 90) * .6 + Math.exp(-Math.pow((k - .5) * 9, 2)) * 1.2);
        for (let j = 0; j <= S; j++) { const h = j / S * Math.PI * 2, x = Math.cos(h), y = Math.sin(h), o = (i * (S + 1) + j) * 3, rr = r * (1 + .05 * Math.sin(h * 2 + i * .9)); const nx = s.x * x + u.x * y, ny = s.y * x + u.y * y, nz = s.z * x + u.z * y; P[o] = p.x + nx * rr; P[o + 1] = p.y + ny * rr; P[o + 2] = p.z + nz * rr; Nn[o] = nx; Nn[o + 1] = ny; Nn[o + 2] = nz; } }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
    return m;
  }
  function bend(a, c, l1, l2, pole, out) { // where the elbow goes
    const d = V().subVectors(c, a), L = Math.min(d.length(), (l1 + l2) * .999), n = d.clone().normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const q = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(); return out.copy(a).addScaledVector(n, x).addScaledVector(q, h);
  }
  function person(who) {
    const isI = who === 'inez', skin = isI ? '#96654a' : '#d3a083', top = isI ? '#1f6f78' : '#8d86b8', legs = isI ? '#2b2f52' : '#3c4a6b';
    const root = new THREE.Group(), torso = new THREE.Group(), neck = new THREE.Group(), headG = new THREE.Group(); root.add(torso); torso.add(neck); neck.add(headG);
    const body = new THREE.Mesh(isI ? G.inezBody : G.youBody, soft('b' + who, cloth[who], { roughness: .9 })); body.castShadow = body.receiveShadow = true; torso.add(body);
    neck.position.set(0, .505, -.005); headG.position.set(0, .165, .022); headG.scale.setScalar(1.12);
    // the head has its own copy of the points so that the jaw and the corners of the mouth can move
    const hg = (isI ? G.inezHead : G.youHead).clone(), P = hg.attributes.position, base = P.array.slice(), jaw = new Float32Array(P.count), cor = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) { const x = Math.abs(base[i * 3]), y = base[i * 3 + 1], z = base[i * 3 + 2]; const below = Math.max(0, Math.min(1, (-.0615 - y) / .0012 + .5)), front = Math.max(0, Math.min(1, (z + .01) / .06)), up = Math.max(0, Math.min(1, (y + .155) / .05)); jaw[i] = below * front * up * Math.max(0, Math.min(1, (.078 - x) / .035)); cor[i] = Math.exp(-(((x - .025) / .013) ** 2 + ((y + .060) / .013) ** 2)) * (z > .05 ? 1 : 0); }
    const head = new THREE.Mesh(hg, headMat[who]); head.castShadow = head.receiveShadow = true; headG.add(head);
    const mouthIn = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: '#2a0d0c' })); mouthIn.scale.set(.021, .012, .012); mouthIn.position.set(0, -.063, .069); headG.add(mouthIn);
    const eM = eyeMat(isI ? '#4a2a14' : '#4f6b58'), eyes = [], lids = [], eg = new THREE.SphereGeometry(.0151, 22, 16), lg = new THREE.SphereGeometry(.0163, 20, 10, 0, Math.PI * 2, 0, Math.PI * .5), lm = lit(new THREE.MeshStandardMaterial({ color: new THREE.Color(skin).multiplyScalar(.74), roughness: .7 }));
    for (const s of [-1, 1]) { const e = new THREE.Mesh(eg, eM); e.position.set(s * .0312, 0, .0655); headG.add(e); eyes.push(e); const l = new THREE.Mesh(lg, lm); l.position.copy(e.position); headG.add(l); lids.push(l); }
    if (isI) for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.021, .0021, 8, 30), new THREE.MeshStandardMaterial({ color: '#ffc95e', metalness: .9, roughness: .22, envMapIntensity: 1.6, emissive: '#6a4208', emissiveIntensity: .5 })); h.position.set(s * .081, -.053, -.005); h.rotation.y = .5 * s; headG.add(h); }
    else { const f = new THREE.MeshStandardMaterial({ color: '#26324f', roughness: .3 }), gl = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .10, roughness: .02, envMapIntensity: 2, depthWrite: false }); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.0245, .0021, 8, 32), f); r.position.set(s * .033, -.002, .0945); r.rotation.y = s * .16; r.scale.y = .9; const q = new THREE.Mesh(new THREE.CircleGeometry(.0245, 24), gl); q.position.copy(r.position); q.rotation.copy(r.rotation); q.scale.y = .9; const arm = new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, .10, 6), f); arm.position.set(s * .070, .002, .045); arm.rotation.set(Math.PI / 2, 0, s * -.24 * 0 ); arm.rotation.z = s * .20; headG.add(r, q, arm); } const br = new THREE.Mesh(new THREE.TorusGeometry(.0095, .0018, 6, 14, Math.PI), f); br.position.set(0, .001, .0985); headG.add(br); }
    const handM = plain(skin, .7), shoeM = lit(new THREE.MeshStandardMaterial({ vertexColors: true, color: isI ? '#d8452e' : '#f3e3c6', roughness: .7 })), sm = sleeveMat(top), lm2 = plain(legs, .9);
    const arms = [-1, 1].map(s => { const t = tube(sm, 18, 12), h = new THREE.Mesh(G.hand, handM), c = new THREE.Mesh(new THREE.TorusGeometry(.031, .0125, 8, 18), sm); h.scale.set(s > 0 ? -1 : 1, 1, 1); h.castShadow = true; root.add(t, h, c); return { s, t, h, c, to: V(s * .22, -.05, .06), rot: new THREE.Euler(0, 0, 0), pole: V(s * .5, -.3, -.8) }; });
    const feet = [-1, 1].map(s => { const t = tube(lm2, 16, 12), h = new THREE.Mesh(G.shoe, shoeM); h.castShadow = true; root.add(t, h); return { s, t, h, to: V(s * .09, -.84, 0), yaw: 0, pitch: 0 }; });
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), lm2); pelvis.scale.set(.130, .080, .084); pelvis.position.y = -.105; root.add(pelvis);
    const me = { who, root, torso, neck, head: headG, arms, feet, body, eyes, lids, eM, jaw: 0, smile: 0, blink: 0, lidRest: isI ? 0 : .0, look: V(0, 0, 1), sleepy: 0, handM };
    const tmp = V(), a = V(), b = V(), c = V(); let lastJ = -1, lastS = -1;
    me.apply = () => {
      root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(); torso.updateMatrixWorld(true);
      for (const A of arms) { a.set(A.s * .158, .398, -.008).applyMatrix4(torso.matrix); c.copy(A.to); const L = tmp.subVectors(c, a).length(); if (L > .55) c.copy(a).addScaledVector(tmp.normalize(), .55); bend(a, c, .285, .27, A.pole, b); A.t.userData.set(a, b, c, .056, .047, .037); A.h.position.copy(c); A.h.rotation.copy(A.rot); A.c.position.copy(c); tmp.subVectors(c, b).normalize(); A.c.quaternion.setFromUnitVectors(V(0, 0, 1), tmp); }
      for (const F of feet) { a.set(F.s * .072, -.05, -.004); c.copy(F.to); bend(a, c, .43, .42, F.pole || V(0, 0, 1), b); F.t.userData.set(a, b, c, .073, .064, .052, .004); F.h.position.copy(c); F.h.rotation.set(F.pitch, F.yaw, 0, 'YXZ'); }
      const cl = Math.max(me.blink, me.sleepy); lids.forEach(l => { l.rotation.x = -.62 + cl * 1.52; l.visible = cl > .02; });
      eyes.forEach(e => { e.rotation.set(-me.look.y, me.look.x, 0); });
      if (Math.abs(me.jaw - lastJ) > .01 || Math.abs(me.smile - lastS) > .01) { lastJ = me.jaw; lastS = me.smile; const p = P.array, j = me.jaw * .011, k = me.smile * .0042; for (let i = 0; i < P.count; i++) { p[i * 3] = base[i * 3] + Math.sign(base[i * 3]) * cor[i] * k * .6; p[i * 3 + 1] = base[i * 3 + 1] - jaw[i] * j + cor[i] * k; p[i * 3 + 2] = base[i * 3 + 2] - jaw[i] * j * .35 - cor[i] * k * .3; } P.needsUpdate = true; }
    };
    // ---------- ways of being ----------
    const arm = (k, x, y, z, rx = 0, ry = 0, rz = 0, px, py, pz) => { const A = arms[k]; A.to.set(x, y, z); A.rot.set(rx, ry, rz); if (px !== undefined) A.pole.set(px, py, pz); else A.pole.set(A.s * .5, -.3, -.8); };
    const foot = (k, x, y, z, pitch = 0, px = 0, py = 0, pz = 1) => { const F = feet[k]; F.to.set(x, y, z); F.pitch = pitch; F.pole = V(px, py, pz); };
    me.pose = (name, t = 0, k = {}) => {
      torso.rotation.set(0, 0, 0); neck.rotation.set(0, 0, 0); torso.position.set(0, 0, 0);
      const br = Math.sin(t * 1.5) * .008;
      if (name === 'stand') { root.position.y = k.y + .925; foot(0, -.09, -.84, .0); foot(1, .10, -.84, .03); arm(0, -.215, -.08, .05, .05, .1, 0); arm(1, .215, -.08, .05, .05, -.1, 0); torso.rotation.z = Math.sin(t * .5) * .015; torso.rotation.x = .03 + br; neck.rotation.y = Math.sin(t * .37) * .12; if (k.reach) { arm(1, .10, .40 + .16 * k.reach, .30 + .20 * k.reach, -1.5, 0, .2, .7, -.4, -.2); } }
      else if (name === 'walk') { const s = Math.sin(t * 7), c = Math.cos(t * 7); root.position.y = k.y + .91 + Math.abs(c) * .018; foot(0, -.08, -.83 + Math.max(0, c) * .10, s * .26, -s * .3); foot(1, .08, -.83 + Math.max(0, -c) * .10, -s * .26, s * .3); arm(0, -.20, -.05, -s * .20 + .04, s * .5); arm(1, .20, -.05, s * .20 + .04, -s * .5); torso.rotation.set(.07, s * .07, 0); if (k.wade) { arm(0, -.17, .36 + s * .1, .36, -1.4, 0, 0, -.8, -.3, 0); arm(1, .17, .36 - s * .1, .36, -1.4, 0, 0, .8, -.3, 0); torso.rotation.x = .22; } }
      else if (name === 'climb') { const s = Math.sin(t * 5); root.position.y = k.y + .90; foot(0, -.08, -.80 + Math.max(0, s) * .26, .10 + Math.max(0, s) * .1); foot(1, .08, -.80 + Math.max(0, -s) * .26, .10 + Math.max(0, -s) * .1); arm(0, -.18, .30 - s * .1, .27, -1.2); arm(1, .18, .30 + s * .1, .27, -1.2); torso.rotation.x = .14; }
      else if (name === 'sit') { root.position.y = k.y + .46 + .085; foot(0, -.10, -.455, .40); foot(1, .11, -.455, .36); torso.rotation.x = .06 + br; if (k.table) { arm(0, -.13, .235, .315, -1.45, .55, .15, -.8, -.5, .1); arm(1, .15, .235, .33, -1.45, -.55, -.15, .8, -.5, .1); torso.rotation.x = .15 + br; } else { arm(0, -.13, .10, .30, -1.3, .2, 0); arm(1, .13, .10, .30, -1.3, -.2, 0); } }
      else if (name === 'drive') { root.position.y = k.y; foot(0, -.10, -.14, .62, .4); foot(1, .10, -.14, .62, .4); torso.rotation.x = -.10 + br; if (k.wheel) { arm(0, -.13, .30, .47, -1.35, 0, .3, -.7, -.7, 0); arm(1, .13, .30, .47, -1.35, 0, -.3, .7, -.7, 0); } else { arm(0, -.08, .08, .26, -1.3, .5, 0); arm(1, .08, .10, .25, -1.3, -.5, 0); } }
      else if (name === 'lie') { root.position.y = k.y; foot(0, -.09, -.83, .02, .5); foot(1, .09, -.83, .02, .5); arm(0, -.12, .16, .14, -.3, 0, .5); arm(1, .14, .22, .14, -.3, 0, -.5); }
    };
    return me;
  }
  return { person, unpack, G };
};
