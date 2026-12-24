/* The same corridor with the ceiling off: every room as it was, minute by minute. Same straight space, same bend. */
window.makeLid = function (THREE, C) {
  const GAP = 4.4, RAD = 27, CUT = 1.12, DEEP = 4.9;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x04060f);
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 300);
  const bend = (s, h, d) => { const a = s / RAD, r = RAD - d; return new THREE.Vector3(r * Math.sin(a), h, RAD - r * Math.cos(a)); };
  const U = { uTime: { value: 0 }, uL: { value: new Array(8).fill(0) }, uLamp: { value: new Array(7).fill(0) }, uTv: { value: new Array(7).fill(0) }, uWet: { value: new Array(7).fill(0) }, uDawn: { value: 0 }, uYou: { value: 0 } };
  const VERT = /* glsl */`attribute vec4 color; uniform vec3 uOff; uniform float uSpin; varying vec3 P, N; varying vec4 K; varying vec3 Q;
    void main(){ vec3 p = position, n = normal; float c = cos(uSpin), s = sin(uSpin); p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z); Q = position; P = p + uOff; N = n; K = color; float a = P.x / ${RAD.toFixed(1)}, r = ${RAD.toFixed(1)} - P.z; gl_Position = projectionMatrix * viewMatrix * vec4(r * sin(a), P.y, ${RAD.toFixed(1)} - r * cos(a), 1.); }`;
  const HEAD = /* glsl */`precision highp float; varying vec3 P, N, Q; varying vec4 K; uniform float uTime, uL[8], uLamp[7], uTv[7], uWet[7], uDawn, uYou;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 finish(vec3 c){ c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); return c + (h21(gl_FragCoord.xy + fract(uTime) * 37.) - .5) * .022; }
    vec3 lit(vec3 p, vec3 n){
      vec3 c = mix(vec3(.042, .058, .115), vec3(.20, .20, .26), uDawn) * (.55 + .45 * n.y); float id = floor(p.x / ${GAP.toFixed(2)} + .5), x = p.x - id * ${GAP.toFixed(2)};
      if (p.z < -.06) { float lamp = 0., tv = 0., wet = 0.; for (int i = 0; i < 7; i++) if (abs(float(i) - id) < .5) { lamp = uLamp[i]; tv = uTv[i]; wet = uWet[i]; }
        vec3 q = vec3(x, p.y, p.z); vec3 L = vec3(-1.80, 1.02, -4.42) - q; float d = dot(L, L); float bath = step(q.x, -.86) * step(-1.99, q.z); c += vec3(1., .60, .30) * lamp * (.25 + .75 * max(dot(n, L / sqrt(d)), 0.)) * 3.4 / (d + .7) * (1. - bath * .9);
        L = vec3(1.7, 1.6, -4.0) - q; d = dot(L, L); c += vec3(1., .58, .30) * lamp * (.3 + .7 * max(dot(n, L / sqrt(d)), 0.)) * 1.3 / (d + 1.) * (1. - bath);
        L = vec3(2.0, 1.0, -1.7) - q; d = dot(L, L); float fl = .7 + .3 * sin(uTime * 5. + id) * sin(uTime * 2.3 + id); c += vec3(.30, .55, 1.) * tv * fl * (.3 + .7 * max(dot(n, L / sqrt(d)), 0.)) * 2.4 / (d + .5) * (1. - bath);
        L = vec3(-1.5, 1.8, -1.) - q; d = dot(L, L); c += vec3(.75, .95, 1.) * wet * bath * (.35 + .65 * max(dot(n, L / sqrt(d)), 0.)) * 1.5 / (d + .5);
        if (abs(q.x) < .55 && q.z > -1.2) { float s = uL[int(id)] + uL[int(id) + 1]; c += vec3(1., .62, .33) * s * .035 * (1. + q.z / 1.2); }
      } else { for (int j = 0; j < 8; j++) { vec3 L = vec3((float(j) - .5) * ${GAP.toFixed(2)}, 1.86, .2) - p; float d = dot(L, L); if (d > 40.) continue; c += vec3(1., .63, .33) * uL[j] * (.25 + .75 * max(dot(n, L / sqrt(d)), 0.)) * 2.1 / (d + .35); }
        if (abs(x) < .8 && p.y < .2) { float l = 0.; for (int i = 0; i < 7; i++) if (abs(float(i) - id) < .5) l = uLamp[i]; c += vec3(1., .6, .3) * l * .9 * smoothstep(.8, .3, abs(x)) * exp(-p.z * 5.) * (1. - smoothstep(0., .2, p.y)); } }
      return c; }`;
  const mat = (frag, ex = {}, o = {}) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VERT, fragmentShader: HEAD + frag, uniforms: Object.assign({ uOff: { value: new THREE.Vector3() }, uSpin: { value: 0 } }, U, ex) }, o));
  const plain = () => mat(/* glsl */`void main(){ vec3 c = K.rgb; if (K.a > 1.5) { gl_FragColor = vec4(finish(c * (K.a - 1.)), 1.); return; } gl_FragColor = vec4(finish(c * lit(P, normalize(N)) * 1.9), 1.); }`);
  const list = []; const put = (g, c, a = 1) => { list.push([g, [c[0], c[1], c[2], a]]); return g; };
  const merge = L => { const pos = [], nor = [], col = [], idx = []; let n = 0; for (const [g, c] of L) { const p = g.attributes.position, q = g.attributes.normal, I = g.index; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(q.getX(i), q.getY(i), q.getZ(i)); col.push(...c); } if (I) for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + n); else for (let i = 0; i < p.count; i++) idx.push(i + n); n += p.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); return g; };
  const add = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o); return o; };
  const box = (x0, x1, y0, y1, z0, z1) => { const seg = Math.max(1, Math.ceil((x1 - x0) / .8)); const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, seg, 1, 1); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
  const soft = (x0, x1, y0, y1, z0, z1, r = .05) => { const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = new THREE.BoxGeometry(w, h, d, 8, 4, 8), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(); r = Math.min(r, w / 2, h / 2, d / 2); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z))); v.sub(c); if (v.lengthSq() > 0) v.setLength(r).add(c); else v.add(c); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
  const flat = (x0, x1, z0, z1, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.max(1, Math.ceil((x1 - x0) / .5)), 1); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return g; };

  // floors
  let ct = null; const carpetMat = mat(/* glsl */`uniform sampler2D T; void main(){ vec3 a = texture2D(T, P.xz / 1.32).rgb; a = a * a; gl_FragColor = vec4(finish(a * lit(P, vec3(0., 1., 0.)) * 3.4), 1.); }`, { T: { value: null } });
  C.scene.traverse(o => { if (!ct && o.material && o.material.uniforms && o.material.uniforms.T) ct = o.material.uniforms.T.value; }); carpetMat.uniforms.T.value = ct;
  add(merge([[flat(-3.4, 6 * GAP + 3.4, 0, 2.7, 0), [1, 1, 1, 1]]]), carpetMat);
  const floors = [[.52, .20, .17], [.13, .30, .38], [.58, .36, .12], [.16, .28, .22], [.42, .16, .26], [.20, .22, .40], [.30, .26, .24]];
  const fl = []; for (let i = 0; i < 7; i++) fl.push([flat(i * GAP - GAP / 2, i * GAP + GAP / 2, -DEEP, -.02, 0), [...floors[i], 1]]);
  add(merge(fl), mat(/* glsl */`void main(){ float id = floor(P.x / ${GAP.toFixed(2)} + .5), x = P.x - id * ${GAP.toFixed(2)}; vec3 a = K.rgb; vec2 q = vec2(x, P.z) * 5.; float w = smoothstep(.06, .0, abs(abs(fract(q.x + q.y) - .5) - .25)) ; a *= .82 + .30 * w; if (x < -.86 && P.z > -1.95) { vec2 t = fract(vec2(x, P.z) * 7.); a = mix(vec3(.62, .72, .70), vec3(.38, .46, .46), step(.94, max(t.x, t.y))); }
    float ao = 1.; vec2 b = max(abs(vec2(x + 1.08, P.z + 3.35)) - vec2(1.0, .86), 0.); ao *= .35 + .65 * smoothstep(0., .4, length(b)); b = max(abs(vec2(x - 1.86, P.z + 3.55)) - vec2(.3, .65), 0.); ao *= .5 + .5 * smoothstep(0., .35, length(b)); ao *= .55 + .45 * smoothstep(0., .4, ${(GAP / 2).toFixed(2)} - abs(x)); ao *= .6 + .4 * smoothstep(0., .35, min(P.z + ${DEEP.toFixed(2)}, -P.z));
    gl_FragColor = vec4(finish(a * lit(P, vec3(0., 1., 0.)) * 1.8 * ao), 1.); }`));

  // walls, cut through like a cake
  const WALLC = [.72, .60, .50], CAP = [.95, .42, .30]; const wall = (x0, x1, z0, z1, h, c) => { put(box(x0, x1, 0, h, z0, z1), c); put(box(x0 - .001, x1 + .001, h, h + .012, z0 - .001, z1 + .001), CAP, 1.16); };
  const dw = .47;
  for (let i = 0; i < 7; i++) { const s = i * GAP; wall(s - GAP / 2, s - dw, -.12, 0, CUT, [.05, .34, .27]); wall(s + dw, s + GAP / 2, -.12, 0, CUT, [.05, .34, .27]); put(box(s - dw, s + dw, .03, CUT, -.10, -.05), i === 6 ? [.62, .42, .14] : [.78, .20, .13]); put(box(s - dw, s + dw, CUT, CUT + .012, -.10, -.05), CAP, 1.16);
    if (i < 7) { wall(s + GAP / 2 - .05, s + GAP / 2 + .05, -DEEP, -.12, CUT, WALLC); if (i === 0) wall(s - GAP / 2 - .05, s - GAP / 2 + .05, -DEEP, -.12, CUT, WALLC); wall(s - GAP / 2, s + GAP / 2, -DEEP - .1, -DEEP, CUT, WALLC); wall(s - .90, s - .82, -1.95, -.12, CUT, WALLC); wall(s - GAP / 2, s - 1.62, -2.03, -1.95, CUT, WALLC); } }
  put(box(-3.4, 6 * GAP + 3.4, 0, .5, 2.7, 2.82), [.05, .30, .24]); put(box(-3.4, 6 * GAP + 3.4, .5, .512, 2.7, 2.82), CAP, 1.16);
  put(box(-3.4, 6 * GAP + 3.4, -2.4, -.01, -DEEP - .1, 2.82), [.30, .22, .22]);
  // furniture
  const WD = [.34, .17, .08], LIN = [.82, .80, .76]; const spreads = [[.88, .36, .26], [.16, .42, .46], [.90, .66, .22], [.20, .42, .34], [.72, .26, .40], [.24, .32, .58], [.60, .54, .46]];
  for (let i = 0; i < 7; i++) { const s = i * GAP;
    put(box(s - 2.14, s - 2.06, 0, 1.05, -4.3, -2.4), WD); put(box(s - 2.06, s - .04, .1, .3, -4.2, -2.5), WD); put(soft(s - 2.05, s - .05, .28, .56, -4.19, -2.51, .08), LIN);
    put(soft(s - 2.00, s - 1.56, .52, .70, -4.10, -3.42, .08), [.95, .93, .90]); put(soft(s - 2.00, s - 1.56, .52, .70, -3.30, -2.62, .08), [.95, .93, .90]);
    put(box(s - 2.13, s - 1.70, 0, .52, -4.72, -4.34), WD); put(new THREE.CylinderGeometry(.03, .06, .22, 14).translate(s - 1.93, .63, -4.53), [.8, .55, .22]);
    put(box(s + 1.62, s + 2.14, .70, .75, -4.2, -2.9), WD); for (const z of [-4.15, -2.95]) put(box(s + 1.66, s + 2.12, 0, .7, z - .02, z + .02), WD); put(soft(s + 1.08, s + 1.52, .38, .48, -3.78, -3.34, .04), [.75, .30, .24]); put(soft(s + 1.06, s + 1.12, .45, .95, -3.76, -3.36, .03), [.75, .30, .24]); for (const [a, b] of [[1.12, -3.74], [1.48, -3.74], [1.12, -3.38], [1.48, -3.38]]) put(new THREE.CylinderGeometry(.014, .014, .4, 6).translate(s + a, .2, b), WD);
    put(box(s + 2.06, s + 2.14, .62, 1.10, -2.15, -1.25), [.03, .03, .05]); put(box(s + 1.76, s + 2.12, 0, .5, -2.2, -1.2), WD);
    for (let k = 0; k < 9; k++) for (const e of [-1, 1]) put(new THREE.CylinderGeometry(.045, .045, CUT - .02, 8).translate(s + e * (1.08 + k * .085), CUT / 2, -4.80), [.72, .24, .20]);
    put(soft(s - 2.12, s - 1.62, .36, .46, -1.86, -1.40, .05), [.9, .92, .92]); put(soft(s - 2.12, s - 1.90, .46, .82, -1.84, -1.42, .05), [.9, .92, .92]); put(box(s - 2.14, s - 1.24, 0, .06, -1.16, -.16), [.86, .9, .9]); }
  add(merge(list), plain());
  // bedspreads: one smooth (nobody), one thrown back
  const made = [], slept = [], tvs = [], lamps = [], water = [], phones = [], humps = [];
  for (let i = 0; i < 7; i++) { const s = i * GAP, c = spreads[i];
    made.push(add(merge([[soft(s - 1.52, s - .02, .50, .62, -4.24, -2.46, .06), [...c, 1]], [soft(s - 1.60, s - 1.40, .545, .64, -4.24, -2.46, .045), [.95, .93, .9, 1]], [soft(s - .62, s - .28, .62, .68, -3.62, -3.08, .02), [.95, .93, .9, 1]]]), plain()));
    const g = soft(s - 1.30, s + .02, .50, .74, -4.26, -2.44, .11), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k); p.setY(k, p.getY(k) + (p.getY(k) > .55 ? .035 * Math.sin(x * 9 + z * 5) + .03 * Math.sin(z * 13 - x * 4) : 0)); } g.computeVertexNormals(); slept.push(add(merge([[g, [...c, 1]]]), plain()));
    const hg = new THREE.SphereGeometry(1, 28, 18), hp = hg.attributes.position; for (let k = 0; k < hp.count; k++) { const x = hp.getX(k), z = hp.getZ(k); hp.setXYZ(k, x * .82, Math.max(-.2, hp.getY(k)) * (.20 + .03 * Math.sin(x * 7 + z * 3)), z * .33); } hg.computeVertexNormals(); hg.translate(s - .78, .62, -2.98); const hm = add(merge([[hg, [...c, 1]]]), plain()); hm.visible = false; humps.push(hm);
    tvs.push(add(merge([[box(s + 2.045, s + 2.06, .65, 1.07, -2.11, -1.29), [.45, .75, 1.2, 1]]]), mat(`void main(){ float id = floor(P.x / ${GAP.toFixed(2)} + .5), on = 0.; for (int i = 0; i < 7; i++) if (abs(float(i) - id) < .5) on = uTv[i]; vec2 q = vec2(P.z, P.y) * 4.; float f = .7 + .3 * sin(uTime * 5. + id) * sin(uTime * 2.3 + id); gl_FragColor = vec4(finish(mix(vec3(.01), mix(vec3(.2,.6,1.3), vec3(1.1,.5,.5), .5 + .5 * sin(q.x + floor(uTime * .6 + id) * 2.4 + q.y)) * f * 1.4, on)), 1.); }`)));
    lamps.push(add(merge([[new THREE.CylinderGeometry(.10, .17, .22, 24, 1).translate(s - 1.93, .84, -4.53), [1, 1, 1, 1]]]), mat(`void main(){ float id = floor(P.x / ${GAP.toFixed(2)} + .5), on = 0.; for (int i = 0; i < 7; i++) if (abs(float(i) - id) < .5) on = uLamp[i]; vec3 n = normalize(N); gl_FragColor = vec4(finish(vec3(.8,.7,.55) * lit(P, n) + vec3(1.5, .82, .38) * on * (1.2 + .6 * n.y)), 1.); }`)));
    { const g = new THREE.CylinderGeometry(.035, .16, 1.0, 14, 1, true); g.translate(s - 1.75, .56, -.64); const m = add(merge([[g, [1, 1, 1, 1]]]), mat(`void main(){ float a = .16 + .30 * step(.6, fract(Q.y * 5. + uTime * 4. + sin(atan(N.x, N.z) * 9.) * 2.)); gl_FragColor = vec4(vec3(.75, .92, 1.), a); }`, {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; water.push(m); }
    phones.push(add(merge([[box(s + 1.80, s + 1.98, .755, .765, -3.66, -3.36), [.45, .85, 1.0, 1]]]), mat(/* glsl */`void main(){ gl_FragColor = vec4(finish(K.rgb * (1.1 + .3 * sin(uTime * 1.7 + P.x))), 1.); }`))); }
  // sconces
  const gl = []; for (let j = 0; j < 8; j++) gl.push([new THREE.SphereGeometry(.10, 16, 12).translate((j - .5) * GAP, CUT + .10, .10), [j, 0, 0, 1]]); add(merge(gl), mat(/* glsl */`void main(){ float k = 0.; for (int j = 0; j < 8; j++) if (abs(K.r - float(j)) < .5) k = uL[j]; gl_FragColor = vec4(finish(vec3(1.7, 1.0, .5) * k * 1.6 + vec3(.05, .04, .04)), 1.); }`));

  // ---------- people, about to scale, in what they slept in
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const limb = (a, b, r0, r1) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, 12, 1), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.compose(a.clone().add(b).multiplyScalar(.5), q, V(1, 1, 1)); g.applyMatrix4(m); return g; };
  const ball = (c, r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz).translate(c.x, c.y, c.z);
  const LOOK = [
    { skin: [.80, .50, .36], hair: [.09, .05, .05], top: [.80, .80, .86], leg: [.30, .42, .66], h: .97 }, { skin: [.84, .55, .42], hair: [.80, .78, .76], top: [.42, .56, .52], leg: [.42, .56, .52], h: 1.0 },
    { skin: [.24, .12, .08], hair: [.03, .02, .03], top: [.92, .34, .46], leg: [.90, .66, .20], h: .98 }, { skin: [.85, .57, .44], hair: [.55, .28, .11], top: [.11, .20, .38], leg: [.42, .42, .46], h: 1.07 },
    { skin: [.50, .26, .16], hair: [.03, .025, .04], top: [.88, .56, .10], leg: [.12, .36, .30], h: .95 }, { skin: [.86, .58, .47], hair: [.92, .90, .86], top: [.56, .74, .86], leg: [.56, .74, .86], h: 1.02 },
    { skin: [.72, .50, .42], hair: [.14, .11, .13], top: [.94, .92, .88], leg: [.94, .92, .88], h: 1.0 }
  ];
  /* a body from joints. facing +z. parts are baked for each pose */
  function figure(id, J) {
    const k = LOOK[id], L = [], c = (g, col) => L.push([g, [...col, 1]]), dark = k.top.map(v => v * .8);
    const { hip, neck, head, sh, el, ha, kn, ft } = J; const mid = hip.clone().lerp(neck, .5);
    c(limb(hip, neck, .135, .165), k.top); c(ball(hip, .15, 1.05, .8, .85), k.leg); c(ball(neck.clone().lerp(hip, .12), .17, 1.12, .62, .8), k.top); if (id === 6) c(limb(hip.clone().add(V(0, .05, 0)), hip.clone().add(V(0, -.42, J.lean || 0)), .17, .22), k.top);
    for (let i = 0; i < 2; i++) { c(limb(sh[i], el[i], .056, .048), dark); c(ball(sh[i], .066), k.top); c(limb(el[i], ha[i], .045, .032), id === 2 || id === 5 || id === 6 ? dark : k.skin); c(ball(ha[i], .046), k.skin); const h = hip.clone().add(V((i ? 1 : -1) * .08, -.02, 0)); c(limb(h, kn[i], .085, .062), k.leg); c(ball(kn[i], .062), k.leg); c(limb(kn[i], ft[i], .058, .04), k.leg); const f = J.toe ? J.toe(ft[i]) : ft[i].clone().add(V(0, -.02, .07)); c(limb(ft[i], f, .045, .035), k.skin); c(ball(f, .036), k.skin); }
    c(limb(neck, head, .05, .05), k.skin); const f = J.face || V(0, 0, 1), up = J.up || V(0, 1, 0); c(ball(head, .108, .90, 1.12, 1), k.skin); c(ball(head.clone().addScaledVector(f, .108).addScaledVector(up, -.01), .02), k.skin); for (const e of [-1, 1]) { const r = up.clone().cross(f).normalize(); c(ball(head.clone().addScaledVector(f, .092).addScaledVector(r, e * .038).addScaledVector(up, .02), .012), [.03, .02, .03]); }
    const back = f.clone().multiplyScalar(-1), H = (a, b, r) => c(ball(head.clone().addScaledVector(up, a).addScaledVector(back, b), r), k.hair);
    if (id === 0) { H(.045, .02, .112); H(.15, .04, .055); } if (id === 1) for (const e of [-1, 1]) { const r = up.clone().cross(f).normalize(); c(ball(head.clone().addScaledVector(r, e * .085).addScaledVector(back, .035), .052), k.hair); }
    if (id === 2) { H(.08, .05, .175); c(ball(head.clone().addScaledVector(up, .055).addScaledVector(f, .012), .105, 1, .6, 1), [.90, .62, .12]); } if (id === 3) H(.05, .012, .111); if (id === 4) { H(.045, .02, .112); H(-.06, .05, .10); H(-.17, .06, .085); } if (id === 5) { H(.055, .02, .104); } if (id === 6) { H(.045, .015, .112); H(-.01, .04, .10); }
    if (J.hold) c(box(-.11, .11, -.07, .07, -.004, .004).applyMatrix4(new THREE.Matrix4().compose(J.hold, new THREE.Quaternion().setFromEuler(new THREE.Euler(-.7, 0, .1)), V(1, 1, 1))), [1.1, .98, .78]);
    return merge(L);
  }
  const both = f => [f(-1), f(1)];
  const POSE = {
    stand: o => ({ hip: V(0, .92, 0), neck: V(0, 1.42, o.lean || 0), head: V(0, 1.60, (o.lean || 0) + .02), sh: both(e => V(e * .18, 1.38, o.lean || 0)), el: both(e => V(e * .23, 1.12, o.hand ? .08 : -.03)), ha: both(e => o.hand && e > 0 ? V(.16, 1.16, .34) : o.env && e > 0 ? V(.12, 1.06, .24) : V(e * .22, .88, .04)), kn: both(e => V(e * .09, .49, .03)), ft: both(e => V(e * .10, .06, -.02)), hold: o.env ? V(.06, 1.06, .30) : null }),
    walk: o => ({ hip: V(0, .92, 0), neck: V(0, 1.42, .04), head: V(0, 1.60, .07), sh: both(e => V(e * .18, 1.38, .04)), el: both(e => V(e * .22, 1.12, -e * o.k * .12)), ha: both(e => o.env && e > 0 ? V(.12, 1.06, .24) : V(e * .20, .90, -e * o.k * .22 + .08)), kn: both(e => V(e * .09, .50, e * o.k * .16 + .05)), ft: both(e => V(e * .09, .07, e * o.k * .28 - .04)), hold: o.env ? V(.06, 1.06, .30) : null }),
    ear: o => ({ hip: V(0, .90, -.10), neck: V(-.02, 1.34, .14), head: V(-.05, 1.50, .24), face: V(-.96, 0, .28).normalize(), sh: both(e => V(e * .18 - .02, 1.30, .12)), el: both(e => e > 0 ? V(.27, 1.08, .22) : V(-.22, 1.04, .10)), ha: both(e => e > 0 ? V(.20, 1.10, .42) : V(-.20, .82, .16)), kn: both(e => V(e * .10, .48, .0)), ft: both(e => V(e * .11, .06, -.12)) }),
    low: o => ({ hip: V(0, .30, -.42), neck: V(0, .34, .06), head: V(.04, .20, .24), face: V(0, -.1, 1).normalize(), up: V(1, .5, 0).normalize(), sh: both(e => V(e * .18, .32, .04)), el: both(e => V(e * .30, .12, .06)), ha: both(e => V(e * .24, .04, .30)), kn: both(e => V(e * .12, .08, -.22)), ft: both(e => V(e * .12, .07, -.62)), toe: f => f.clone().add(V(0, -.03, -.08)) }),
    sit: o => ({ hip: V(0, .66, 0), neck: V(0, 1.14, o.lean || .04), head: V(0, 1.31, (o.lean || .04) + .04), face: o.face, sh: both(e => V(e * .18, 1.10, o.lean || .04)), el: both(e => o.arms === 'phone' && e > 0 ? V(.26, .98, .16) : o.arms === 'keys' ? V(e * .22, .88, .14) : V(e * .22, .86, .06)), ha: both(e => o.arms === 'phone' && e > 0 ? V(.12, 1.26, .08) : o.arms === 'keys' ? V(e * .10, .84, .40) : o.arms === 'mouth' ? V(e * .04, 1.20, .16) : V(e * .11, .74, .30)), kn: both(e => V(e * .10, .60, .42)), ft: both(e => V(e * .11, .08, .44)) }),
    bedsit: o => ({ hip: V(0, .70, 0), neck: V(0, 1.16, -.10), head: V(0, 1.33, -.06), sh: both(e => V(e * .18, 1.12, -.09)), el: both(e => V(e * .24, .92, .10)), ha: both(e => o.arms === 'mouth' ? V(e * .04, 1.22, .08) : V(e * .10, .92, .30)), kn: both(e => V(e * .10, o.arms === 'mouth' ? 1.02 : .72, .40)), ft: both(e => V(e * .10, .70, o.arms === 'mouth' ? .46 : .84)) }),
    lie: o => ({ hip: V(0, .60, .52), neck: V(0, .66, .06), head: V(0, .76, -.12), face: V(.35, .93, .1).normalize(), up: V(0, .1, -1).normalize(), sh: both(e => V(e * .18, .64, .10)), el: both(e => V(e * .26, .64, .34)), ha: both(e => V(e * .16, .76, .46)), kn: both(e => V(e * .09, .60, .92)), ft: both(e => V(e * .09, .58, 1.30)) })
  };
  // where each thing is done: x, z, spin (0 faces the corridor), pose
  const DO = { sleep: ['lie', {}, -1.72, -2.98, Math.PI / 2], listen: ['bedsit', {}, -1.62, -2.98, Math.PI / 2], hide: ['bedsit', { arms: 'mouth' }, -1.62, -2.98, Math.PI / 2], tv: ['bedsit', {}, -1.62, -2.98, Math.PI / 2], read: ['bedsit', {}, -1.62, -2.98, Math.PI / 2], still: ['sit', {}, -.28, -2.62, 0], talk: ['sit', { arms: 'phone' }, -.28, -2.62, .5], type: ['sit', { arms: 'keys' }, 1.30, -3.56, Math.PI / 2], shower: ['stand', {}, -1.72, -.62, .6], door: ['stand', { hand: true }, 0, -.52, 0], pace: ['walk', { k: 1 }, .3, -2.1, 0] };
  const folk = []; for (let i = 0; i < 6; i++) { const m = {}; for (const a in DO) { const [p, o] = DO[a]; const g = figure(i, POSE[p](o)); g.scale(LOOK[i].h, LOOK[i].h, LOOK[i].h); m[a] = add(g, plain()); m[a].visible = false; } const g = figure(i, POSE.walk({ k: -1 })); m.pace2 = add(g, plain()); m.pace2.visible = false; folk.push(m); }
  const you = {}; for (const [n, p, o] of [['stand', 'stand', { env: true }], ['walk', 'walk', { k: 1, env: true }], ['walk2', 'walk', { k: -1, env: true }], ['ear', 'ear', {}], ['low', 'low', {}]]) { you[n] = add(figure(6, POSE[p](o)), plain()); you[n].visible = false; }
  const letter = add(merge([[box(-.13, .13, 0, .012, -.09, .09), [1.0, .88, .66, 1.25]]]), plain()); letter.visible = false;
  // soft shadows under feet
  const blob = add(merge([[new THREE.CircleGeometry(.42, 24).rotateX(-Math.PI / 2), [0, 0, 0, 1]]]), mat(/* glsl */`void main(){ float d = length(Q.xz) / .42; gl_FragColor = vec4(0., 0., .01, .55 * smoothstep(1., .1, d)); }`, {}, { transparent: true, depthWrite: false })); 

  // the ground, four floors down
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2).translate(0, -15, 0), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 W; void main(){ W = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: /* glsl */`precision highp float; varying vec3 W; uniform float uTime, uDawn; float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float car(vec2 g, float lane, float v, float sp, float sd){ float u = g.x - v * uTime, k = floor(u / sp), id = h21(vec2(k, sd)); vec2 d = vec2((fract(u / sp) - .5) * sp - (id - .5) * sp * .6, g.y - lane); return (exp(-dot(d * vec2(.8, 1.), d * vec2(.8, 1.)) * 5.) + .18 * exp(-dot(d, d) * .18)) * step(.3, id); }
    void main(){ vec2 q = W.xz; q = mat2(.86, .5, -.5, .86) * (q - vec2(12., -13.)); q.y += .004 * q.x * q.x; vec3 c = mix(vec3(.006, .010, .022), vec3(.10, .11, .12), uDawn); float r = smoothstep(9.2, 9., abs(q.y)); c = mix(c, mix(vec3(.022, .021, .032), vec3(.16, .15, .18), uDawn), r); c += .06 * r * step(.6, fract(q.x * .16)) * (smoothstep(.12, .04, abs(abs(q.y) - 4.8))); float post = (fract(q.x / 18.) - .5) * 18.; c += vec3(1., .55, .22) * .16 * exp(-(post * post + q.y * q.y) * .025) * (1. - uDawn);
      c += vec3(1., .92, .75) * (car(q, 3., 12., 22., 1.) + car(q, 6.6, 9., 31., 2.)) * 1.3 + vec3(1., .08, .03) * (car(q, -3., -12., 25., 3.) + car(q, -6.6, -9., 34., 4.)) * 1.3; c = pow(c / (c + .8) * 1.5, vec3(.4545)); gl_FragColor = vec4(c, 1.); }` })); ground.frustumCulled = false; scene.add(ground);

  const view = { w: 1, h: 1, a: 1 }; let eye = null, tgt = new THREE.Vector3(), Ls = new Array(8).fill(0), st = [...Array(7)].map(() => [0, 0, 0]);
  function resize(w, h) { view.w = w; view.h = h; view.a = w / h; camera.aspect = view.a; }
  const setM = (m, x, z, spin) => { m.visible = true; m.material.uniforms.uOff.value.set(x, 0, z); m.material.uniforms.uSpin.value = spin; };
  /* v: {S, f (tape position, fractional), time, dt, still, env: {door} once it has been pushed under, high: 0..1 pulls back to see all seven rooms} */
  function update(v) {
    const T = v.S.tape, i = Math.max(0, Math.min(T.length - 1, Math.floor(v.f))), a = T[i], b = T[Math.min(T.length - 1, i + 1)], u = v.f - i, k = r => v.still ? 1 : 1 - Math.exp(-v.dt * r);
    U.uTime.value = v.time; U.uDawn.value = Math.max(0, Math.min(1, (a.t - 300) / 80)) * .7;
    const at = a.you.at + (b.you.at - a.you.at) * u, s = at * GAP, moving = Math.abs(b.you.at - a.you.at) > .004;
    for (let j = 0; j < 8; j++) { const want = a.t < 14 ? .8 : Math.abs((j - .5) * GAP - s) < 3.4 ? 1 : .04; Ls[j] += (want - Ls[j]) * k(5); U.uL.value[j] = Ls[j]; }
    for (const m of Object.values(you)) m.visible = false;
    const pose = a.you.door >= 0 ? a.you.pose : 'walk', ym = moving ? (Math.floor(v.f * 1.0 + v.time * 3) % 2 ? you.walk : you.walk2) : you[pose === 'walk' ? 'stand' : pose] || you.stand, dir = Math.sign(b.you.at - a.you.at) || 1;
    setM(ym, s, moving ? 1.3 : pose === 'low' ? .62 : pose === 'ear' ? .46 : .92, moving ? dir * Math.PI / 2 : Math.PI); blob.material.uniforms.uOff.value.set(s, .012, moving ? 1.3 : pose === 'low' ? .8 : .85);
    for (let g = 0; g < 6; g++) {
      const r = a.r[g], person = v.S.guests[g].human, q = st[g], act = r[0], sx = g * GAP; q[0] += (r[1] - q[0]) * k(8); q[1] += (r[2] - q[1]) * k(8); q[2] += ((act === 'shower' ? 1 : 0) - q[2]) * k(8);
      U.uLamp.value[g] = q[0]; U.uTv.value[g] = q[1]; U.uWet.value[g] = q[2]; water[g].visible = act === 'shower'; made[g].visible = !person; slept[g].visible = person; phones[g].visible = !person; humps[g].visible = person && act === 'sleep';
      for (const m of Object.values(folk[g])) m.visible = false;
      if (person) { const d = DO[act] || DO.read; if (act === 'pace') { const p = (v.time * .3 + g) % 2, x = (p < 1 ? p : 2 - p) * 2 - .5; setM(Math.floor(v.time * 2.4) % 2 ? folk[g].pace : folk[g].pace2, sx + x, -2.05, p < 1 ? Math.PI / 2 : -Math.PI / 2); } else setM(folk[g][act] || folk[g].read, sx + d[2], d[3], d[4]); }
    }
    U.uLamp.value[6] = .7; made[6].visible = false; slept[6].visible = true; phones[6].visible = false;
    letter.visible = !!v.env; if (v.env) letter.material.uniforms.uOff.value.set(v.env.door * GAP + .12, .012, -1.28);
    const tall = view.a < 1, high = v.high || 0, cx = s + (3 * GAP - s) * high, dist = tall ? 13.2 : 11.5, D = dist + ((tall ? 37 : 31) - dist) * high, az = .10 * (1 - high) + (tall ? 1.08 : .25) * high, sw = v.sway == null ? Math.sin(v.time * .12) * .10 : v.sway;
    const want = new THREE.Vector3(cx + Math.sin(-az + sw * .5) * D * .60, D * .80, Math.cos(az) * D * .60 - 1.3), tw = new THREE.Vector3(cx, .1, tall ? -1.55 : -1.35);
    if (!eye) { eye = want.clone(); tgt.copy(tw); } eye.lerp(want, k(5)); tgt.lerp(tw, k(5));
    const A = eye.x - tgt.x, tb = bend(tgt.x, tgt.y, tgt.z), ang = tgt.x / RAD, ca = Math.cos(ang), sa = Math.sin(ang), dz = eye.z - tgt.z; camera.position.set(tb.x + A * ca - dz * sa, eye.y, tb.z + A * sa + dz * ca); camera.fov = tall ? 40 : 34; camera.lookAt(tb); camera.setViewOffset(view.w, view.h, tall ? 0 : -view.w * (.05 + .08 * high), view.h * (tall ? (view.h < 720 ? .19 : .10) : .03), view.w, view.h); camera.updateProjectionMatrix();
  }
  return { scene, camera, update, resize, reset() { eye = null; } };
};
