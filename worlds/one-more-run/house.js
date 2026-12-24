/* The house, the hill, the harbour and everything standing still. Lengths are metres; the house is cut open towards +z. */
window.makeHouse = function (THREE, X, sim) {
  const { mergeGeometries, RoundedBoxGeometry } = X, H = sim.H, U = {};
  const col = h => new THREE.Color(h);
  const COLORS = ['#ff6a4d', '#ff9a3c', '#ffd24a', '#b9dc4a', '#57d79d', '#3fcbd8', '#58a0ff', '#4d62ee', '#9a6cf0', '#dd6fd6', '#ff86ad', '#fbeed3'];
  const LAMPS = []; for (let i = 0; i < 7; i++) { const x = 10.5 + i * 12.5; LAMPS.push(new THREE.Vector3(x, sim.hillY(x) + 4.3, -2.6)); }
  U.uLampCol = { value: [col('#fff'), col('#fff'), col('#fff')] };
  U.uLampPos = { value: [new THREE.Vector3(3.6, 3.35, .2), new THREE.Vector3(3.9, H.K + 1.72, -.45), new THREE.Vector3(4.0, H.B + 1.15, -1.3)] };
  U.uStreet = { value: LAMPS }; U.uStreetCol = { value: col('#ffb469') }; U.uSky = { value: col('#1b2a66') }; U.uHaze = { value: col('#22306e') }; U.uTime = { value: 0 }; U.uAmb = { value: 1 };

  const LIGHT = /* glsl */`
  uniform vec3 uLampCol[3]; uniform vec3 uLampPos[3]; uniform vec3 uStreet[7]; uniform vec3 uStreetCol, uSky, uHaze; uniform float uTime, uAmb;
  varying vec3 vWP, vWN;
  vec3 roomLight(vec3 p, vec3 n) {
    if (p.x < -.02 || p.x > 7.12 || p.y > 9.75 - .11 * p.x || p.z < -1.78 || p.z > 1.6) {
      vec3 s = uSky * (.75 + .45 * n.y); float ground = 1.;
      for (int i = 0; i < 7; i++) { vec3 d = uStreet[i] - p; float q = dot(d, d); s += uStreetCol * (max(0., dot(n, d) / sqrt(q)) * .8 + .2) * 9. / (4. + q * 1.1); }
      // light falling out of the open house
      return s;
    }
    float fl = p.y < 3.65 ? 0. : p.y < 6.4 ? 3.75 : 6.5, ce = p.y < 3.65 ? 3.55 : p.y < 6.4 ? 6.3 : 9.05;
    int r = p.y < 3.65 ? 0 : p.y < 6.4 ? 1 : 2; vec3 lp = r == 0 ? uLampPos[0] : r == 1 ? uLampPos[1] : uLampPos[2], lc = r == 0 ? uLampCol[0] : r == 1 ? uLampCol[1] : uLampCol[2];
    vec3 d = lp - p; float q = dot(d, d); float w = max(0., dot(n, d) / sqrt(q + .001) * .72 + .28);
    float ao = (1. - .38 * exp(-abs(p.x - (p.x < 1.25 ? 0. : 7.)) * 2.4)) * (1. - .42 * exp(-max(0., p.y - fl) * 3.2)) * (1. - .34 * exp(-max(0., ce - p.y) * 2.2)) * (1. - .30 * exp(-max(0., p.z + 1.7) * 3.));
    if (p.x < 1.3) ao = mix(ao, .85 * (1. - .3 * exp(-abs(p.x) * 2.4)), .6);
    return lc * (w * 3.2 / (1. + q * .42) + .20) * ao + uSky * .35 * ao * uAmb;
  }`;
  // every solid thing goes through here so that it all sits in the same light
  function lit(m, extra = {}) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, extra.uniforms || {});
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP, vWN;' + (extra.vhead || ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (extra.vert || ''))
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 wp_ = vec4(transformed, 1.); vec3 wn_ = objectNormal;
          #ifdef USE_INSTANCING
            wp_ = instanceMatrix * wp_; wn_ = mat3(instanceMatrix) * wn_;
          #endif
          vWP = (modelMatrix * wp_).xyz; vWN = normalize(mat3(modelMatrix) * wn_);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LIGHT + (extra.fhead || ''))
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (extra.color || ''))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n vec3 rl_ = roomLight(vWP, normalize(vWN) * (gl_FrontFacing ? 1. : -1.)); totalEmissiveRadiance += diffuseColor.rgb * rl_' + (extra.shade ? ' * ' + extra.shade : '') + ';' + (extra.emit || ''))
        .replace('#include <opaque_fragment>', 'float far_ = smoothstep(40., 170., length(cameraPosition - vWP)); outgoingLight = mix(outgoingLight, uHaze, far_ * .75);\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => extra.key || 'lit'; return m;
  }
  // ---------- a small kit for gathering coloured shapes into one mesh ----------
  const M4 = () => new THREE.Matrix4(), E = (x, y, z) => new THREE.Euler(x, y, z);
  function bag() {
    const list = [];
    const add = (g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => {
      g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      const S = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
      g.applyMatrix4(M4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E(rx, ry, rz)), S));
      const n = g.attributes.position.count, a = new Float32Array(n * 3), k = c && c.isColor ? c : col(c); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g); return api;
    };
    const api = { add,
      box: (c, x0, y0, z0, x1, y1, z1, r = .02) => add(r ? new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 2, Math.min(r, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01)) : new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
      cyl: (c, x, y, z, r0, r1, h, rx = 0, rz = 0, seg = 20) => add(new THREE.CylinderGeometry(r1, r0, h, seg), c, x, y, z, rx, 0, rz),
      ball: (c, x, y, z, r, s = 1) => add(new THREE.SphereGeometry(r, 16, 12), c, x, y, z, 0, 0, 0, s),
      geo: () => mergeGeometries(list), n: () => list.length };
    return api;
  }
  const matte = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }));
  const gloss = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .0, envMapIntensity: .55 }));
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const group = new THREE.Group();
  const put = (b, m, cast = true, recv = true) => { const o = new THREE.Mesh(b.geo(), m); o.castShadow = cast; o.receiveShadow = recv; group.add(o); return o; };

  // ---------- walls, drawn by a pattern in the shader ----------
  const wallMat = lit(new THREE.MeshStandardMaterial({ roughness: .8 }), { key: 'wall', fhead: `
    float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`,
    color: `{ vec3 p = vWP; vec3 c;
      if (p.x < 1.25) { c = vec3(.80, .33, .22); float b = step(.5, fract((p.y + p.x * .0) * 1.6)); c *= .97 + .05 * b; }
      else if (p.y < 3.65) { vec2 g = p.xy / vec2(.21, .21); vec2 id = floor(g), f = abs(fract(g) - .5); float line = smoothstep(.455, .49, max(f.x, f.y));
        c = mix(vec3(.36, .66, .56), vec3(.45, .74, .63), h21(id)); c = mix(c, vec3(.20, .42, .37), line * .8); if (p.y < .42) c = mix(vec3(.10, .30, .32), vec3(.13, .34, .36), h21(id)) * (1. - line * .4); if (abs(p.y - .47) < .035) c = vec3(.86, .80, .62); }
      else if (p.y < 6.4) { float y = p.y - 3.75; c = vec3(.93, .66, .20); if (y < .95) { float s = abs(fract(p.x * 7.) - .5); c = vec3(.80, .45, .16) * (.93 + .1 * smoothstep(.42, .48, s)); } if (abs(y - .95) < .03) c = vec3(.95, .85, .62); }
      else { vec2 g = vec2(p.x * 3.2, p.y * 3.2); g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - .5; float r = length(f); c = vec3(.17, .20, .46); c = mix(c, vec3(.33, .37, .70), smoothstep(.17, .15, r) - smoothstep(.10, .08, r)); }
      diffuseColor.rgb = c; if (p.y > 9.385 - .1043 * (p.x - 3.68) || (p.x > 3.25 && p.x < 4.95 && p.y > 4.87 && p.y < 5.87) || (p.x > 3.45 && p.x < 4.6 && p.y > 7.75 && p.y < 8.5)) discard; }` });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(7, 9.8), wallMat); wall.position.set(3.5, 4.9, H.back); wall.receiveShadow = true; group.add(wall);

  // ---------- the cut edge of the house, its floors and side walls ----------
  const CUT = '#f3e3c6', b = bag(), g = bag(), lamp = bag();
  const zf = 1.05, zb = H.back;
  b.box(CUT, -.22, -.02, zb - .1, 0, 9.98, zf, .015);
  b.box(CUT, 7, H.doorTop, zb - .1, 7.2, 9.1, zf, .015);
  b.box(CUT, H.shaft, H.K - .2, zb, 7, H.K, zf, .01).box(CUT, H.shaft, H.B - .2, zb, 7, H.B, zf, .01);
  b.box('#b98a5a', H.shaft + .02, H.K - .005, zb, 7, H.K + .006, zf - .03, 0).box('#8a6b86', H.shaft + .02, H.B - .005, zb, 7, H.B + .006, zf - .03, 0);
  for (let i = 0; i < 12; i++) b.box('#a77a4d', H.shaft + .05, H.K + .006, zb + .12 + i * .23, 6.98, H.K + .008, zb + .13 + i * .23, 0);
  b.box('#6d8f88', 0, -.02, zb, 7.2, .004, zf - .03, 0);
  // side walls inside, painted to match their rooms
  b.box('#c96a50', 0, 0, zb, .015, 9.9, zf - .03, 0).box('#6fb09d', 6.985, H.doorTop, zb, 7, H.K - .2, zf - .03, 0).box('#e5a63c', 6.985, H.K, zb, 7, H.B - .2, zf - .03, 0).box('#3a3f86', 6.985, H.B, zb, 7, 9.05, zf - .03, 0);
  b.box('#d9c9a6', H.shaft, H.K - .206, zb, 7, H.K - .198, zf - .03, 0).box('#f0d69a', H.shaft, H.B - .206, zb, 7, H.B - .198, zf - .03, 0);
  // roof: one long pitch running down to the street side, with ribs, and a chimney
  { const a = Math.atan2(-.85, 8.15), L = 8.25; b.add(new THREE.BoxGeometry(L, .16, zf - zb + .5), '#c8503c', 3.68, 9.46, (zf + zb) / 2 - .05, 0, 0, a); for (let i = 0; i < 22; i++) { const t = -L / 2 + .2 + i * .375; b.add(new THREE.BoxGeometry(.05, .05, zf - zb + .5), '#dd6a50', 3.68 + Math.cos(a) * t - Math.sin(a) * .1, 9.46 + Math.sin(a) * t + .1, (zf + zb) / 2 - .05, 0, 0, a); }
    b.box('#a8432f', 4.2, 9.36, -.75, 4.95, 10.45, -.1, .02).box('#f3e3c6', 4.12, 10.4, -.83, 5.03, 10.52, -.02, .02); }
  // ---------- garage ----------
  for (let i = 0; i < 12; i++) { const m = sim.mouth(i); g.add(new THREE.TorusGeometry(.385, .042, 10, 40), '#e9efe9', m.x, m.y, zb + .05); }
  g.box('#dfe8df', 1.24, 1.36, zb, 6.85, 3.36, zb + .03, .015);
  lamp.box('#fff3d6', 2.2, 3.44, -.1, 5.0, 3.49, .1, .02);
  // crate and little things on the floor at the left
  b.box('#c58a4a', 1.42, 0, -1.55, 1.95, .42, -1.12, .02).box('#a87038', 1.40, .12, -1.10, 1.97, .17, -1.09, 0).box('#a87038', 1.40, .28, -1.10, 1.97, .33, -1.09, 0);
  g.box('#dfe3ea', 1.5, .43, -1.5, 1.86, .45, -1.24, .008); lamp.box('#9fd6ff', 1.51, .47, -1.51, 1.85, .69, -1.5, .004);
  // ---------- kitchen ----------
  const K = H.K, B = H.B;
  b.box('#7b5a45', 2.75, K + .70, -.82, 5.05, K + .75, -.12, .018).box('#7a4425', 2.85, K, -.76, 2.92, K + .7, -.69, .01).box('#7a4425', 4.88, K, -.76, 4.95, K + .7, -.69, .01).box('#7a4425', 2.85, K, -.24, 2.92, K + .7, -.17, .01).box('#7a4425', 4.88, K, -.24, 4.95, K + .7, -.17, .01);
  for (const [cx, face] of [[2.30, 0], [3.9, 1]]) { const z = face ? -1.12 : -.47; b.box('#2f6f73', cx - .2, K + .42, z - .2, cx + .2, K + .46, z + .2, .012); for (const sx of [-.17, .17]) for (const sz of [-.17, .17]) b.box('#2f6f73', cx + sx - .017, K, z + sz - .017, cx + sx + .017, K + .42, z + sz + .017, .006); if (face) b.box('#2f6f73', cx - .2, K + .62, z - .2, cx + .2, K + .92, z - .175, .01); else b.box('#2f6f73', cx - .2, K + .46, z - .2, cx - .175, K + .92, z + .2, .01); }
  const clothMat = lit(new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide }), { key: 'cloth', color: '{ vec2 q = vec2(vWP.x, vWP.y - vWP.z) / .075; vec2 c = step(.5, fract(q)); float k = (c.x + c.y) * .5; diffuseColor.rgb = mix(vec3(.95, .90, .80), vec3(.80, .20, .16), k * .85); }' });
  { const pr = [[-.84, .60], [-.835, .757], [-.12, .757], [-.098, .745], [-.092, .70], [-.09, .28]], N = 60, g2 = new THREE.PlaneGeometry(1, 1, N, pr.length - 1), p = g2.attributes.position; for (let j = 0; j < pr.length; j++) for (let i = 0; i <= N; i++) { const x = 3.02 + 1.76 * i / N, drop = Math.max(0, .72 - pr[j][1]) * (j > 3 ? 1 : 0); p.setXYZ(j * (N + 1) + i, x + (j > 3 ? Math.sin(i * .55) * .012 * drop * 2 : 0), K + pr[j][1] + (j === 5 ? .018 * Math.sin(i * .5) : 0), pr[j][0] + drop * .075 * (1 + Math.sin(i * 1.05 + Math.sin(i * .3)))); } g2.computeVertexNormals(); const m = new THREE.Mesh(g2, clothMat); m.castShadow = m.receiveShadow = true; group.add(m); }
  // bench, stove, kettle, shelves
  b.box('#e9dcc0', 5.45, K, zb, 6.95, K + .86, zb + .58, .015).box('#7c3f2c', 5.42, K + .86, zb, 6.97, K + .91, zb + .61, .01);
  for (let i = 0; i < 3; i++) { b.box('#d8c8a6', 5.5 + i * .49, K + .1, zb + .58, 5.93 + i * .49, K + .8, zb + .60, .01); g.cyl('#c79a4a', 5.87 + i * .49, K + .66, zb + .62, .015, .015, .04, Math.PI / 2); }
  g.cyl('#d8452e', 6.05, K + 1.0, zb + .3, .115, .085, .17).cyl('#d8452e', 6.17, K + 1.03, zb + .3, .02, .013, .13, 0, -.8).ball('#2b1c18', 6.05, K + 1.10, zb + .3, .02); g.add(new THREE.TorusGeometry(.085, .011, 8, 20, Math.PI), '#2b1c18', 6.05, K + 1.09, zb + .3);
  b.box('#8c4f2b', 5.5, K + 1.55, zb, 6.9, K + 1.59, zb + .24, .008).box('#8c4f2b', 5.5, K + 1.95, zb, 6.9, K + 1.99, zb + .24, .008);
  const pots = ['#d8452e', '#f3e3c6', '#2f6f73', '#58a0ff', '#f3e3c6', '#ff9a3c', '#57d79d']; pots.forEach((c, i) => { const x = 5.62 + i * .19, y = K + 1.59 + (i % 2) * 0; g.cyl(c, x, y + .055, zb + .13, .045, .058, .11); }); [0, 1, 2, 3].forEach(i => g.add(new THREE.CylinderGeometry(.09, .06, .02, 24), pots[(i * 3 + 1) % 7], 5.7 + i * .33, K + 2.10, zb + .07, Math.PI / 2 - .2));
  // window over the table, seen behind Inez, and a calendar
  // (the glass itself is a hole to the sky picture, drawn as a bright panel)
  const winGlass = []; const windowAt = (x0, y0, x1, y1, c = '#f7ead0') => { winGlass.push([x0, y0, x1, y1]); b.box(c, x0 - .07, y0 - .07, zb, x1 + .07, y0, zb + .06, .01).box(c, x0 - .07, y1, zb, x1 + .07, y1 + .07, zb + .06, .01).box(c, x0 - .07, y0, zb, x0, y1, zb + .06, .01).box(c, x1, y0, zb, x1 + .07, y1, zb + .06, .01).box(c, (x0 + x1) / 2 - .015, y0, zb, (x0 + x1) / 2 + .015, y1, zb + .04, .005).box(c, x0 - .12, y0 - .11, zb, x1 + .12, y0 - .07, zb + .15, .01); };
  windowAt(3.25, K + 1.12, 4.95, K + 2.12); windowAt(3.45, B + 1.25, 4.6, B + 2.0, '#cfc7ee');
  // fridge with pictures
  g.box('#8fd0c0', 1.5, K, zb + .02, 2.1, K + 1.62, zb + .56, .05); b.box('#5aa394', 1.5, K + 1.05, zb + .56, 2.1, K + 1.065, zb + .565, 0); g.box('#e9efe9', 1.56, K + 1.12, zb + .565, 1.585, K + 1.42, zb + .59, .008).box('#e9efe9', 1.56, K + .70, zb + .565, 1.585, K + .98, zb + .59, .008);
  [['#ffd24a', 1.72, 1.36, .1], ['#f6e9d8', 1.92, 1.30, -.08], ['#ff86ad', 1.80, 1.16, .02], ['#f6e9d8', 1.80, .84, -.05], ['#58a0ff', 1.97, .9, .09]].forEach(([c, x, y, r]) => b.add(new THREE.BoxGeometry(.12, .15, .004), c, x, K + y, zb + .568, 0, 0, r));
  // the lamp over the table
  b.cyl('#22304f', 3.9, K + 2.22, -.45, .006, .006, .66, 0, 0, 6); g.add(new THREE.CylinderGeometry(.05, .25, .19, 28, 1, true), '#d8452e', 3.9, K + 1.86, -.45); lamp.ball('#ffe9b8', 3.9, K + 1.80, -.45, .055);
  // her suitcase, ready by the stairs
  const caseG = bag(); caseG.box('#4d62ee', -.24, .04, -.13, .24, .66, .13, .05).box('#3647b8', -.245, .20, -.135, .245, .23, .135, .01).box('#3647b8', -.245, .46, -.135, .245, .49, .135, .01).box('#fbeed3', -.08, .30, .128, .1, .42, .136, .01).box('#22304f', -.10, .66, -.02, -.08, .74, .02, .005).box('#22304f', .08, .66, -.02, .10, .74, .02, .005).box('#22304f', -.10, .72, -.02, .10, .745, .02, .008); caseG.cyl('#22304f', -.17, .03, .08, .03, .03, .04, 0, Math.PI / 2).cyl('#22304f', .17, .03, .08, .03, .03, .04, 0, Math.PI / 2);
  const suitcase = new THREE.Mesh(caseG.geo(), gloss); suitcase.castShadow = true; suitcase.position.set(5.5, K, -.55); suitcase.rotation.y = -.35; group.add(suitcase);
  // ---------- bedroom: two beds from when you were small ----------
  for (const [x, c1, c2, isYou] of [[1.55, '#ff9a3c', '#fbeed3', 1], [4.75, '#dd6fd6', '#fbeed3', 0]]) {
    b.box('#f3e3c6', x, B, -1.6, x + .08, B + .82, -.62, .03).box('#f3e3c6', x + 1.92, B, -1.6, x + 2.0, B + .55, -.62, .03).box('#e4d0ac', x + .05, B + .2, -1.56, x + 1.95, B + .34, -.66, .02);
    b.box('#fff6e6', x + .08, B + .33, -1.55, x + 1.93, B + .47, -.67, .05); b.box(c2, x + .12, B + .45, -1.4, x + .5, B + .57, -.82, .055);
    b.box(c1, x + .62, B + .41, -1.58, x + 1.95, B + .50, -.63, .035); for (let i = 0; i < 4; i++) b.box(c2, x + .78 + i * .28, B + .40, -1.585, x + .86 + i * .28, B + .504, -.625, .01); }
  b.box('#c58a4a', 3.78, B, -1.62, 4.36, B + .5, -1.2, .02); g.cyl('#d8452e', 4.07, B + .56, -1.4, .07, .05, .12); lamp.add(new THREE.CylinderGeometry(.07, .14, .17, 24), '#ffd79a', 4.07, B + .72, -1.4);
  b.box('#f6e9d8', 2.0, B + 1.2, zb, 2.6, B + 2.0, zb + .012, 0).box('#d8452e', 2.1, B + 1.55, zb + .012, 2.5, B + 1.62, zb + .016, 0); b.add(new THREE.CircleGeometry(.13, 32), '#ff9a3c', 2.3, B + 1.75, zb + .018); // a poster
  b.box('#57d79d', 5.3, B + 1.25, zb, 6.2, B + 1.29, zb + .2, .005); ['#ff6a4d', '#fbeed3', '#58a0ff', '#ffd24a', '#3fcbd8', '#fbeed3', '#9a6cf0'].forEach((c, i) => b.box(c, 5.35 + i * .075, B + 1.29, zb + .02, 5.41 + i * .075, B + 1.52 + (i * 37 % 5) * .015, zb + .17, .004)); g.ball('#3fcbd8', 6.03, B + 1.42, zb + .11, .1);
  // vents where things can come in, one on each upper floor
  for (const y of [K + 2.15, B + 2.0]) { g.add(new THREE.TorusGeometry(.36, .045, 10, 32), '#c9d4d2', 6.95, y, .3, 0, Math.PI / 2); b.add(new THREE.CircleGeometry(.35, 32), '#1b2036', 6.96, y, .3, 0, -Math.PI / 2); }
  // ---------- the spiral stair ----------
  { const cx = .62, cz = -1.02, rise = .1965, n = Math.round(6.5 / rise); g.cyl('#f7ead0', cx, 4.3, cz, .035, .035, 8.6, 0, 0, 12);
    const tread = new THREE.CylinderGeometry(.53, .53, .035, 6, 1, false, 0, .62); for (let i = 1; i <= n; i++) { const a = -i * .5236 + 1.2; b.add(tread, '#f7ead0', cx, i * (6.5 / n) - .02, cz, 0, a, 0); g.cyl('#f7ead0', cx + Math.sin(a + .31) * .5, i * (6.5 / n) + .42, cz + Math.cos(a + .31) * .5, .009, .009, .86, 0, 0, 5); }
    const pts = []; for (let i = 0; i <= n * 2; i++) { const a = -(i / 2) * .5236 + 1.51; pts.push(new THREE.Vector3(cx + Math.sin(a) * .5, (i / 2) * (6.5 / n) + .86, cz + Math.cos(a) * .5)); } g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 6, .018, 6), '#d8452e'); }
  put(b, matte); put(g, gloss); const lamps = put(lamp, glow, false, false);

  // ---------- window glass ----------
  const glassMat = null; // the wall has holes where the windows are, and the harbour is behind them

  // ---------- the twelve bays ----------
  const bayG = new THREE.InstancedBufferGeometry(); { const q = new THREE.PlaneGeometry(1.02, 1.02); bayG.index = q.index; bayG.setAttribute('position', q.attributes.position); bayG.setAttribute('uv', q.attributes.uv); bayG.instanceCount = 12; }
  const off = new Float32Array(36), bc = new Float32Array(36), st = new Float32Array(48), wt = new Float32Array(48); for (let i = 0; i < 12; i++) { const m = sim.mouth(i); off.set([m.x, m.y, zb + .075], i * 3); const c = col(COLORS[i]); bc.set([c.r, c.g, c.b], i * 3); }
  bayG.setAttribute('off', new THREE.InstancedBufferAttribute(off, 3)); bayG.setAttribute('bc', new THREE.InstancedBufferAttribute(bc, 3)); const stA = new THREE.InstancedBufferAttribute(st, 4), wtA = new THREE.InstancedBufferAttribute(wt, 4); bayG.setAttribute('st', stA); bayG.setAttribute('wt', wtA);
  const bays = new THREE.Mesh(bayG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uTime: U.uTime }, vertexShader: `attribute vec3 off, bc; attribute vec4 st, wt; varying vec2 q; varying vec3 c; varying vec4 s, w; void main() { q = position.xy / .385; c = bc; s = st; w = wt; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + off, 1.); }`,
    // s: awake, running progress (-1 when not), press, keeps-going   w: 0 tyre 1 engine part 2 extra, size, pulse phase, failed
    fragmentShader: `varying vec2 q; varying vec3 c; varying vec4 s, w; uniform float uTime;
    float ring(float r, float a, float t, float e) { return smoothstep(t + e, t, abs(r - a)); }
    void main() { float r = length(q), a = atan(q.x, q.y); vec3 k = vec3(.035, .07, .10); float al = smoothstep(1.0, .97, r);
      k += vec3(.05, .12, .14) * smoothstep(.2, 1., q.y * .5 + .5) * .7; float e = .035; vec3 brass = vec3(1., .66, .20);
      float run = step(0., s.y), awake = s.x; vec3 cc = w.x > .5 && w.x < 1.5 ? brass : c; float pulse = .62 + .38 * sin(uTime * 3.4 + w.z);
      // the lamp: a ring round the glass
      float lampR = ring(r, .885, .045, e); float prog = step((a + 3.14159) / 6.28318, s.y);
      k = mix(k, cc * mix(.10, mix(.75 + pulse * .45, .12 + prog * .9, run), awake), lampR);
      k = mix(k, cc * .62, awake * (1. - run) * (.35 + .5 * pulse) * smoothstep(.86, .80, r)); k *= mix(1., .55, run);
      if (s.w > .5) k = mix(k, c * 1.25, ring(r, .75, .03, e));
      // what it would make next, or is making
      float ic = 0.; float sz = w.y; vec2 p = q; float t = run * uTime * 2.4; p = mat2(cos(t), -sin(t), sin(t), cos(t)) * p; float pr = length(p), pa = atan(p.y, p.x);
      if (w.x < .5) { ic = ring(pr, .40 * sz, .115 * sz, e); ic *= 1. - .55 * step(.86, fract(pa * 14. / 6.28318)) * step(.44 * sz, pr); }
      else if (w.x < 1.5) { float teeth = .42 + .075 * smoothstep(-.25, .25, cos(pa * 8.)); ic = smoothstep(teeth + e, teeth, pr) * smoothstep(.17, .17 + e, pr); ic = max(ic, smoothstep(.10, .07, pr)); }
      else { float m = cos(mod(pa + .314, 1.2566) - .628) ; float star = .30 / max(.35, m * 1.15 - .28 * abs(sin(pa * 2.5))); ic = smoothstep(.52, .48, pr * (1.15 + .45 * cos(pa * 5.))); }
      k = mix(k, mix(cc * .42, mix(cc, vec3(1., .96, .86), .72), 1. - run), ic * awake * .95);
      k += vec3(1.) * s.z * .55 * smoothstep(1., .0, r);
      k += vec3(.8, .95, 1.) * .10 * smoothstep(.05, .0, abs(length(q - vec2(.12, -.16)) - .92)) * step(0., q.y);
      float halo = exp(-max(0., r - .93) * 7.) * awake * (1. - run) * pulse * .55; 
      gl_FragColor = vec4(mix(cc * 1.2, k, al), max(al, halo)); }` }));
  bays.frustumCulled = false; group.add(bays);
  // however deep the tyres get, an agent that is waiting still shows through them
  const nag = new THREE.Mesh(bayG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uTime: U.uTime }, vertexShader: bays.material.vertexShader, fragmentShader: `varying vec2 q; varying vec3 c; varying vec4 s, w; uniform float uTime; void main() { // w.w: how buried this bay is
      float r = length(q), p = .5 + .5 * sin(uTime * 3.4 + w.z), brass = step(.5, w.x) * step(w.x, 1.5); vec3 cc = mix(c, vec3(1., .66, .20), brass); float ask = s.x * step(s.y, -.5) * w.w;
      float core = smoothstep(.150, .115, abs(r - .81)), disc = smoothstep(.96, .92, r), a = atan(q.y, q.x), teeth = .42 + .075 * smoothstep(-.25, .25, cos(a * 8.)), gear = brass * smoothstep(teeth + .035, teeth, r) * smoothstep(.17, .205, r);
      float on = max(core, gear); vec3 k = mix(vec3(.02, .035, .10) + cc * .16 * p, mix(cc, vec3(1., .97, .9), .18 + .30 * p), on); float al = max(on * (.70 + .30 * p), disc * .46); al = max(al, exp(-max(0., r - .94) * 9.) * step(.94, r) * .5 * p);
      gl_FragColor = vec4(k, al * ask); }` })); nag.frustumCulled = false; nag.renderOrder = 5; group.add(nag);

  // ---------- the car ----------
  const car = new THREE.Group(); group.add(car); car.position.set(H.carX, 0, .02);
  const CREAM = '#fbeed8', BLUE = '#79b8cf';
  { const cb = bag(), arch = (s, x, r) => s.absarc(x, .33, r, 0, Math.PI, false);
    const lower = new THREE.Shape(); lower.moveTo(.06, .30); lower.lineTo(.06 + .26, .30); lower.absarc(.72, .33, .40, Math.PI, 0, true); lower.lineTo(2.32, .30); lower.absarc(2.72, .33, .40, Math.PI, 0, true); lower.lineTo(3.36, .30); lower.quadraticCurveTo(3.46, .34, 3.45, .50); lower.quadraticCurveTo(3.45, .68, 3.30, .76); lower.lineTo(2.40, .80); lower.lineTo(2.34, .955); lower.lineTo(.12, .955); lower.quadraticCurveTo(-.02, .94, 0, .74); lower.quadraticCurveTo(0, .36, .06, .30);
    cb.add(new THREE.ExtrudeGeometry(lower, { depth: 1.22, bevelEnabled: true, bevelSize: .055, bevelThickness: .07, bevelSegments: 5, curveSegments: 22 }), CREAM, 0, 0, -.61);
    // a painted band along the side
    for (const z of [.682, -.682]) cb.add(new THREE.BoxGeometry(1.04, .055, .006), BLUE, 1.72 - .14, .66, z);
    for (const z of [.686, -.686]) { cb.add(new THREE.BoxGeometry(.10, .02, .016), '#d9dde0', 1.0, .85, z); cb.add(new THREE.BoxGeometry(.012, .50, .004), '#d9c9ab', 1.86, .66, z).add(new THREE.BoxGeometry(.012, .36, .004), '#d9c9ab', .98 - .1 + .12, .75, z); }
    const cab = new THREE.Shape(); cab.moveTo(.10, .93); cab.quadraticCurveTo(.30, 1.42, .58, 1.50); cab.lineTo(1.66, 1.50); cab.quadraticCurveTo(1.86, 1.46, 2.36, .93); cab.lineTo(.10, .93);
    const w1 = new THREE.Path(); w1.moveTo(.27, .98); w1.quadraticCurveTo(.40, 1.36, .62, 1.425); w1.lineTo(.86, 1.425); w1.lineTo(.86, .98); w1.lineTo(.27, .98); const w2 = new THREE.Path(); w2.moveTo(.93, .98); w2.lineTo(.93, 1.425); w2.lineTo(1.62, 1.425); w2.quadraticCurveTo(1.78, 1.38, 2.18, .98); w2.lineTo(.93, .98); cab.holes.push(w1, w2);
    const side = new THREE.ExtrudeGeometry(cab, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 14 }); cb.add(side, CREAM, 0, 0, .56, -.0).add(side, CREAM, 0, 0, -.59);
    cb.box(CREAM, .52, 1.47, -.60, 1.74, 1.535, .60, .03);
    cb.box('#2a2f45', .1, .36, -.60, 2.3, .40, .60, 0).box('#c8503c', .95, .40, .08, 1.40, .56, .52, .05).box('#c8503c', .95, .40, -.52, 1.40, .56, -.08, .05).box('#c8503c', .86, .46, .08, .99, 1.12, .52, .05).box('#c8503c', .86, .46, -.52, .99, 1.12, -.08, .05).box('#c8503c', .22, .40, -.52, .70, .62, .52, .05).box('#5b87a0', 2.02, .72, -.56, 2.34, .94, .56, .05);
    cb.add(new THREE.TorusGeometry(.155, .015, 8, 28), '#2a2f45', 1.90, .93, .30, 0, Math.PI / 2, 0).add(new THREE.CylinderGeometry(.016, .016, .2, 8), '#2a2f45', 1.99, .90, .30, 0, 0, 1.2);
    cb.box('#d9dde0', 3.40, .36, -.66, 3.53, .46, .66, .04).box('#d9dde0', -.09, .36, -.66, .03, .46, .66, .04);
    for (const z of [.46, -.46]) cb.add(new THREE.CylinderGeometry(.115, .105, .08, 24), '#d9dde0', 3.42, .63, z, 0, 0, -Math.PI / 2); for (const z of [.52, -.52]) cb.box('#d8452e', -.075, .62, z - .07, -.02, .80, z + .07, .02);
    for (const x of [.72, 2.72]) { cb.add(new THREE.CylinderGeometry(.045, .045, 1.3, 12), '#59607a', x, .33, 0, Math.PI / 2); }
    const m = new THREE.Mesh(cb.geo(), lit(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .8, clearcoatRoughness: .12, envMapIntensity: .75 }))); m.castShadow = m.receiveShadow = true; car.add(m); car.userData.body = m; }
  const head = bag(); for (const z of [.46, -.46]) head.add(new THREE.CylinderGeometry(.095, .095, .02, 24), '#fff1c9', 3.465, .63, z, 0, 0, -Math.PI / 2); const headlights = new THREE.Mesh(head.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, color: '#554c44', toneMapped: false })); car.add(headlights);
  const cg = new THREE.MeshPhysicalMaterial({ color: '#bfe4ee', transparent: true, opacity: .16, roughness: .05, envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false }); { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.12, .74), cg); p.position.set(2.06, 1.20, 0); p.rotation.set(0, Math.PI / 2, 0); p.rotateX(-.80); car.add(p); const r = p.clone(); r.position.set(.28, 1.20, 0); r.rotation.set(0, Math.PI / 2, 0); r.rotateX(.42); r.scale.set(1, .74, 1); car.add(r); }
  // bricks under it until it has wheels
  const br = bag(); for (const x of [1.25, 2.16]) for (let i = 0; i < 4; i++) br.box(i % 2 ? '#b4553a' : '#c9694a', x - .17 + (i % 2) * .02, i * .085, .30, x + .17 + (i % 2) * .02, i * .085 + .078, .62, .01); const bricks = new THREE.Mesh(br.geo(), matte); bricks.position.copy(car.position); bricks.castShadow = true; group.add(bricks);
  // extras
  const ex = {}; const exM = (name, f) => { const q = bag(); f(q); const m = new THREE.Mesh(q.geo(), gloss); m.visible = false; m.castShadow = true; car.add(m); ex[name] = m; };
  exM('roof rack', q => { for (const z of [.5, -.5]) q.box('#8c4f2b', .62, 1.60, z - .02, 1.64, 1.64, z + .02, .01); for (let i = 0; i < 5; i++) q.box('#c58a4a', .66 + i * .22, 1.64, -.54, .74 + i * .22, 1.665, .54, .008); for (const x of [.7, 1.55]) for (const z of [.5, -.5]) q.box('#59607a', x, 1.52, z - .015, x + .04, 1.61, z + .015, .004); });
  exM('spoiler', q => { q.box('#d8452e', -.12, 1.30, -.64, .20, 1.345, .64, .02); for (const z of [.4, -.4]) q.box('#d8452e', .02, .94, z - .02, .10, 1.31, z + .02, .008); });
  exM('horn', q => { q.add(new THREE.CylinderGeometry(.12, .02, .26, 24, 1, true), '#f2b544', 2.02, 1.36, .70, 0, 0, -Math.PI / 2).ball('#d8452e', 1.80, 1.36, .70, .06); });
  exM('bonnet star', q => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .055 : .13; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } q.add(new THREE.ExtrudeGeometry(s, { depth: .03, bevelSize: .008, bevelThickness: .008 }), '#f2b544', 3.33, .92, -.015); });

  // ---------- engine parts, in brass ----------
  const brass = lit(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .75, roughness: .27, envMapIntensity: 1.5, emissive: '#5a3205', emissiveIntensity: .55 }), { key: 'brass' });
  const ghostMat = new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: .16, depthWrite: false });
  const BR = '#f0a83a', BR2 = '#c97c22', BR3 = '#ffd27a', partGeo = [], partAt = [[0, -.13, 0], [0, -.23, .30], [0, .10, 0], [-.34, -.04, .20], [0, .30, 0]];
  { let q = bag(); q.box(BR, -.27, -.14, -.21, .27, .14, .21, .035); for (let i = 0; i < 3; i++) q.box(BR2, -.24 + i * .17, -.10, .205, -.10 + i * .17, .10, .222, .01); for (const x of [-.24, .24]) for (const y of [-.11, .11]) q.cyl(BR3, x, y, .222, .017, .017, .02, Math.PI / 2, 0, 6); partGeo.push(q.geo());
    q = bag(); q.cyl(BR3, 0, 0, 0, .026, .026, .56, 0, Math.PI / 2); [-.2, -.09, .03, .15].forEach((x, i) => { q.cyl(BR, x, i % 2 ? .035 : -.035, 0, .092, .092, .038, 0, Math.PI / 2, 24); q.cyl(BR2, x + .06, i % 2 ? .05 : -.05, 0, .03, .03, .09, 0, Math.PI / 2); }); q.cyl(BR, .27, 0, 0, .065, .065, .04, 0, Math.PI / 2, 20); partGeo.push(q.geo());
    q = bag(); [-.17, 0, .17].forEach((x, i) => { const y = [.0, .03, -.01][i]; q.cyl(BR, x, y + .05, 0, .072, .072, .13, 0, 0, 24); for (const k of [.02, .05, .08]) q.cyl(BR2, x, y + k, 0, .0745, .0745, .008, 0, 0, 24); q.box(BR3, x - .02, y - .15, -.02, x + .02, y, .02, .01); q.add(new THREE.TorusGeometry(.036, .015, 8, 18), BR, x, y - .16, 0); }); partGeo.push(q.geo());
    q = bag(); { const s = new THREE.Shape(); const N = 14; for (let i = 0; i < N * 4; i++) { const a = i / (N * 4) * Math.PI * 2, r = i % 4 < 2 ? .235 : .20; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } for (let i = 0; i < 5; i++) { const h = new THREE.Path(), a = i * Math.PI * .4; h.absarc(Math.cos(a) * .115, Math.sin(a) * .115, .038, 0, Math.PI * 2, true); s.holes.push(h); } q.add(new THREE.ExtrudeGeometry(s, { depth: .045, bevelSize: .006, bevelThickness: .006, curveSegments: 10 }), BR, 0, 0, -.022).cyl(BR3, 0, 0, .02, .045, .04, .09, Math.PI / 2, 0, 18); } partGeo.push(q.geo());
    q = bag(); q.box(BR, -.27, -.05, -.18, .27, .03, .18, .02); for (let i = 0; i < 9; i++) q.box(BR2, -.25 + i * .058, .025, -.17, -.232 + i * .058, .075, .17, .004); [-.17, 0, .17].forEach(x => { q.add(new THREE.CylinderGeometry(.062, .03, .16, 20, 1, true), BR3, x, .15, 0).cyl(BR, x, .07, 0, .03, .03, .06); }); partGeo.push(q.geo()); }
  const engine = new THREE.Group(); engine.position.set(2.74, 1.05, 0); car.add(engine);
  const parts = partGeo.map((geo, i) => { const ghost = new THREE.Mesh(geo, ghostMat), solid = new THREE.Mesh(geo, brass), loose = new THREE.Mesh(geo, brass); ghost.position.set(...partAt[i]); solid.position.set(...partAt[i]); solid.visible = loose.visible = false; solid.castShadow = loose.castShadow = true; engine.add(ghost, solid); group.add(loose); return { ghost, solid, loose }; });

  // ---------- tyres ----------
  const prof = [[1.0, -.36], [1.0, .30], [.955, .41], [.82, .455], [.66, .42], [.565, .33], [.55, .0]].map(p => new THREE.Vector2(p[0], p[1]));
  const tyreGeo = new THREE.LatheGeometry(prof, 26); tyreGeo.rotateX(Math.PI / 2);
  { const n = tyreGeo.attributes.normal, p = tyreGeo.attributes.position; let flip = 0; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); if (r > .99) flip += Math.sign(n.getX(i) * p.getX(i) + n.getY(i) * p.getY(i)); } if (flip < 0) { const ix = tyreGeo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; } }
  const MAXT = 820; const tyreMat = lit(new THREE.MeshStandardMaterial({ roughness: .62, envMapIntensity: .5 }), { key: 'tyre', vhead: 'attribute vec4 info; varying vec4 vInfo; varying vec3 vP;', vert: 'vInfo = info; vP = position;', fhead: 'varying vec4 vInfo; varying vec3 vP;',
    color: `{ float r = length(vP.xy), a = atan(vP.y, vP.x); vec3 k = diffuseColor.rgb; vec3 rub = mix(vec3(.045, .05, .085), k * .16, .5); vec3 c = rub; float kind = vInfo.x; float aa = fwidth(r) + .008;
      #define BAND(x, y) (smoothstep(x - aa, x + aa, r) * smoothstep(y + aa, y - aa, r))
      if (vP.z > .28) { float band = BAND(.64, .90); if (kind > 3.5 && kind < 4.5) band = BAND(.63, .70) + BAND(.76, .82) + BAND(.88, .925); c = mix(c, k, clamp(band, 0., 1.)); c = mix(c, vec3(.98, .93, .82), BAND(.585, .612)); if (kind > 4.5 && kind < 5.5) { float s = length(vec2((fract(a * 9. / 3.14159) - .5) * r * .35, r - .77)); c = mix(c, vec3(.97, .92, .80), smoothstep(.05, .035, s)); } if (kind > 6.5) { float w = step(.5, fract(a * 5. / 3.14159)); c = mix(c, mix(k, vec3(.98, .93, .82), w), band); } }
      else { float n = step(.62, fract(a * 13. / 3.14159 + abs(vP.z) * 1.2)); c *= 1. - .45 * n * step(.97, r); }
      diffuseColor.rgb = c; }`, shade: 'vInfo.y' });
  const tyres = new THREE.InstancedMesh(tyreGeo, tyreMat, MAXT); tyres.instanceMatrix.setUsage(THREE.DynamicDrawUsage); tyres.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXT * 3), 3); const info = new THREE.InstancedBufferAttribute(new Float32Array(MAXT * 4), 4); tyreGeo.setAttribute('info', info); tyres.castShadow = tyres.receiveShadow = true; tyres.frustumCulled = false; tyres.count = 0; group.add(tyres);
  // wheels on the car use the same tyre with a hub in it
  const hubs = []; { const q = bag(); q.add(new THREE.CylinderGeometry(.19, .17, .10, 26), '#f3e3c6', 0, 0, .02, Math.PI / 2).add(new THREE.CylinderGeometry(.05, .06, .05, 16), '#d8452e', 0, 0, .085, Math.PI / 2); for (let i = 0; i < 5; i++) { const a = i * 1.2566; q.add(new THREE.CylinderGeometry(.028, .028, .02, 10), '#59607a', Math.cos(a) * .115, Math.sin(a) * .115, .07, Math.PI / 2); } const hg = q.geo(); for (let k = 0; k < 4; k++) { const h = new THREE.Mesh(hg, gloss); h.visible = false; group.add(h); hubs.push(h); } }
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false, toneMapped: false }); const wheelGhost = [0, 1].map(k => { const m = new THREE.Mesh(new THREE.RingGeometry(.27, .335, 40), ringMat.clone()); m.position.set(k ? 2.72 : .72, .33, .78); car.add(m); return m; });

  // ---------- outside ----------
  const o = bag(), og = bag();
  // the ground in section: earth under the house, the road running down
  const hill = sim.HILL; const earth = new THREE.Shape(); earth.moveTo(-60, 2.2); earth.lineTo(-.22, 2.2); earth.lineTo(-.22, -.02); earth.lineTo(7.2, -.02); for (const [x, y] of hill) earth.lineTo(x, y); earth.lineTo(140, -90); earth.lineTo(-60, -90);
  const EARTH = '#221c3a';
  o.add(new THREE.ExtrudeGeometry(earth, { depth: 6.7, bevelEnabled: false }), EARTH, 0, 0, -5.65);
  for (let i = 1; i < hill.length; i++) { const [x0, y0] = hill[i - 1], [x1, y1] = hill[i], L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); if (x0 > 95) continue; o.add(new THREE.BoxGeometry(L, .06, 3.4), '#5b5a7c', (x0 + x1) / 2, (y0 + y1) / 2 - .005, -.55, 0, 0, a).add(new THREE.BoxGeometry(L, .16, 1.5), '#a59ab4', (x0 + x1) / 2, (y0 + y1) / 2 + .03, -3.0, 0, 0, a).add(new THREE.BoxGeometry(L, .07, .07), '#efe2c8', (x0 + x1) / 2, (y0 + y1) / 2 + .0, 1.0, 0, 0, a); }
  o.box('#3d5a3c', -60, 2.12, -5.6, -.22, 2.3, 1.04, .03);
  // the sea wall, only there for the last look down the street
  const sw = bag(); for (let i = 1; i < hill.length; i++) { const [x0, y0] = hill[i - 1], [x1, y1] = hill[i], L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); if (x0 > 95) continue; for (let k = 0; k < 7; k++) sw.add(new THREE.BoxGeometry(L + .1, 1.42, .12 + (k % 2) * .06), k % 2 ? '#d9a27c' : '#cf946f', (x0 + x1) / 2 + Math.sin(a) * (k * 1.45 + .8), (y0 + y1) / 2 - k * 1.45 - .8, 1.12, 0, 0, a); sw.add(new THREE.BoxGeometry(L + .05, .5, .3), '#f0d2ae', (x0 + x1) / 2, (y0 + y1) / 2 + .2, 1.2, 0, 0, a); }
  const seaWall = new THREE.Mesh(sw.geo(), matte); seaWall.visible = false; group.add(seaWall);
  // street lamps
  for (const L of LAMPS) { const y = L.y - 4.3; o.cyl('#2c3560', L.x, y + 2.1, -3.0, .06, .04, 4.4, 0, 0, 10).cyl('#2c3560', L.x, y + 4.33, -2.8, .025, .025, .5, Math.PI / 2, 0, 8); }
  const bulbs = bag(); for (const L of LAMPS) bulbs.ball('#ffdf9e', L.x, L.y - .02, -2.6, .15, [1.2, .55, 1]); const bulbMesh = new THREE.Mesh(bulbs.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); group.add(bulbMesh);
  // the neighbours, all the way down
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const HC = ['#f0a58a', '#7fc4b4', '#f3cf72', '#d98ab0', '#8fa9e6', '#f2e2c4', '#e07a58', '#a9cf86']; const facades = []; let hx = 9.6; const houses = [];
  for (let i = 0; i < 11; i++) { const w = 5.4 + R() * 1.4, h = 7 + R() * 2.6, x0 = hx, y0 = sim.hillY(hx + w * .95) - .3, y1 = sim.hillY(hx) + h; const c = HC[i % HC.length]; o.box(c, x0, y0, -10, x0 + w, y1, -3.9, .03); o.box('#f7ead0', x0 - .08, y1, -10.1, x0 + w + .08, y1 + .22, -3.75, .03); if (i % 2) { const s = new THREE.Shape(); s.moveTo(-w / 2 - .2, 0); s.lineTo(0, 1.9); s.lineTo(w / 2 + .2, 0); o.add(new THREE.ExtrudeGeometry(s, { depth: 6.3, bevelEnabled: false }), '#c8503c', x0 + w / 2, y1 + .2, -10.1); } else o.box('#a8432f', x0 + w * .65, y1, -8, x0 + w * .82, y1 + 1.5, -7, .03); houses.push([x0, sim.hillY(x0 + w * .9), w, y1]); hx += w + (i % 3 === 2 ? 2.6 : .25); }
  // facades: windows in the shader, with whatever is piled up behind them
  const fq = new THREE.InstancedBufferGeometry(); { const q = new THREE.PlaneGeometry(1, 1).translate(.5, .5, 0); fq.index = q.index; fq.setAttribute('position', q.attributes.position); const A = new Float32Array(houses.length * 4); houses.forEach((h, i) => A.set(h, i * 4)); fq.setAttribute('ho', new THREE.InstancedBufferAttribute(A, 4)); fq.instanceCount = houses.length; }
  U.uStuff = { value: 0 };
  const facade = new THREE.Mesh(fq, new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: `attribute vec4 ho; varying vec2 q; varying vec2 sz; varying float id; varying float wx; void main() { sz = vec2(ho.z, ho.w - ho.y); q = position.xy * sz; id = float(gl_InstanceID); vec3 p = vec3(ho.x + q.x, ho.y + q.y, -3.86); wx = p.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 q, sz; varying float id, wx; uniform float uTime, uStuff; uniform vec3 uHaze; float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); } vec3 pal(float t) { return .62 + .38 * cos(6.28318 * (t + vec3(0., .33, .67))); }
      vec3 rings(vec2 p, vec3 bg, float s, float px) { vec3 c = bg; for (int k = 0; k < 2; k++) { vec2 g = p / s + vec2(float(k) * .37, float(k) * .21); g.x += .5 * mod(floor(g.y), 2.); vec2 i = floor(g), f = fract(g) - .5; float r = length(f), n = h1(i.x * 7.1 + i.y * 31.7 + float(k) * 3.3 + floor(id + .5) * 5.); float e = px / s * 1.4 + .01; c = mix(c, vec3(.05, .05, .10), smoothstep(.50 + e, .50, r) * smoothstep(.24 - e, .24, r)); c = mix(c, pal(n), smoothstep(.44 + e, .44, r) * smoothstep(.31 - e, .31, r)); } return mix(c, vec3(.42, .36, .52), smoothstep(.10, .34, px / s) * .8); }
      void main() { float px = max(fwidth(q.x), fwidth(q.y)); vec4 o = vec4(0.); float ID = floor(id + .5); float fl = floor((q.y - 3.0) / 2.5), y = q.y - 3.0 - fl * 2.5; float n = floor(sz.x / 1.7), x = q.x / sz.x * n, ix = floor(x), fx = (fract(x) - .5) * sz.x / n; float e = .03;
        vec3 warm = mix(vec3(1., .70, .34), vec3(1., .86, .60), h1(ID + ix * 3. + fl * 11.));
        if (q.y > 3.0 && q.y < sz.y - .5 && y > .55 && y < 2.0 && abs(fx) < .5) { bool fr = abs(fx) > .43 || y < .62 || y > 1.93 || abs(fx) < .02; float fill = clamp(uStuff * 1.7 - h1(ID * 3. + fl) * .4 , 0., 1.); vec3 c = warm * 1.05; if (y - .6 < fill * 1.5) c = rings(q, warm * .8, .46, px); o = vec4(fr ? vec3(.97, .92, .82) * .55 : c, 1.); }
        else if (q.y > .1 && q.y < 2.6 && q.x > .5 && q.x < sz.x - .6) { float edge = min(min(q.x - .5, sz.x - .6 - q.x), 2.6 - q.y); vec3 c = vec3(.14, .30, .32); float gx = (q.x - .5) / .72, gy = (q.y - .75) / .72; vec2 f = vec2(fract(gx) - .5, fract(gy) - .5); float r = length(f); if (gy > 0. && gy < 2. && q.x < sz.x - .9) { float k = h1(floor(gx) + floor(gy) * 9. + ID * 13.); c = mix(c, pal(k) * (.7 + .5 * sin(uTime * 2. + k * 40.)), smoothstep(.40, .37, r) * smoothstep(.29, .32, r)); } if (q.y < .1 + uStuff * 2.6 * (.55 + .45 * h1(ID + 9.))) c = rings(q, c * .5, .5, px); if (edge < .08) c = vec3(.97, .92, .82) * .6; o = vec4(c, 1.); }
        if (o.a < .5) discard; o.rgb = mix(o.rgb, uHaze, smoothstep(40., 170., abs(wx - cameraPosition.x) + abs(cameraPosition.z)) * .6); gl_FragColor = o; #include <colorspace_fragment>
      }`.replace('#include <colorspace_fragment>', '\n#include <colorspace_fragment>\n') })); facade.frustumCulled = false; group.add(facade);
  // jacarandas, and a wharf at the bottom
  const leaf = new THREE.IcosahedronGeometry(1, 1), lm = lit(new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true })); const TR = [[-3.2, 2.3, -3.2, 1.7], [-8.5, 2.3, -2.4, 2.1], [28.6, 0, -4.9, 1.5], [46.6, 0, -5, 1.7], [66.5, 0, -5, 1.6], [86, 0, -4.6, 1.9]], blobs = []; for (const [x, y0, z, s] of TR) { const y = y0 || sim.hillY(x); o.cyl('#4a3650', x, y + s * .8, z, .16 * s, .08 * s, s * 1.9, 0, .05, 8); for (let i = 0; i < 26; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * s * 1.35; blobs.push([x + Math.cos(a) * q, y + s * 2.0 + (R() - .3) * s * .9 - q * .18, z + Math.sin(a) * q * .7, s * (.26 + R() * .28), R()]); } }
  const lv = new THREE.InstancedMesh(leaf, lm, blobs.length); blobs.forEach((q, i) => { lv.setMatrixAt(i, M4().compose(new THREE.Vector3(q[0], q[1], q[2]), new THREE.Quaternion().setFromEuler(E(q[4] * 6, q[4] * 9, 0)), new THREE.Vector3(q[3] * 1.2, q[3], q[3]))); lv.setColorAt(i, col('#7d62d6').lerp(col(q[4] > .5 ? '#b79af2' : '#5b4bb4'), q[4] * .8)); }); lv.castShadow = true; group.add(lv);
  o.box('#8a6b5a', 84, -20.35, -3.2, 97.5, -20.1, 1.0, .02); for (let i = 0; i < 7; i++) o.cyl('#5a4650', 85 + i * 2, -21.6, .9, .14, .14, 3.4, 0, 0, 8);
  const out = new THREE.Mesh(o.geo(), matte); out.receiveShadow = true; out.castShadow = false; group.add(out);
  // a wooden garage door that lifts away
  const dr = bag(); for (let i = 0; i < 5; i++) dr.box(i % 2 ? '#d8452e' : '#e05a3f', 7.02, .02 + i * .466, zb, 7.16, .46 + i * .466, zf - .05, .015); const door = new THREE.Mesh(dr.geo(), matte); door.castShadow = true; group.add(door);
  // a taxi, waiting round the back of the scene until it is needed
  const tx = bag(); { const s = new THREE.Shape(); s.moveTo(0, .32); s.lineTo(4.3, .32); s.quadraticCurveTo(4.42, .8, 4.2, .86); s.lineTo(3.25, .98); s.quadraticCurveTo(2.7, 1.5, 2.4, 1.5); s.lineTo(1.0, 1.5); s.quadraticCurveTo(.5, 1.4, .3, .98); s.quadraticCurveTo(0, .95, 0, .32); tx.add(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, bevelSegments: 3 }), '#f7f3ea', 0, 0, -.75); for (const z of [.815, -.815]) { tx.box('#20304f', .72, .99, z - .004, 1.62, 1.40, z + .004, 0).box('#20304f', 1.70, .99, z - .004, 2.92, 1.36, z + .004, 0); tx.box('#ffb52e', .1, .66, z - .004, 4.2, .74, z + .004, 0); } for (const x of [.85, 3.45]) for (const z of [.72, -.72]) { tx.cyl('#1c1f33', x, .33, z, .33, .33, .2, Math.PI / 2, 0, 26).cyl('#d9dde0', x, .33, z * 1.02, .17, .17, .2, Math.PI / 2, 0, 20); } }
  const taxi = new THREE.Mesh(tx.geo(), gloss); taxi.visible = false; taxi.castShadow = true; const ts = new THREE.Mesh(new RoundedBoxGeometry(.5, .16, .22, 2, .05), new THREE.MeshBasicMaterial({ color: '#ffb52e', toneMapped: false })); ts.position.set(1.7, 1.64, 0); taxi.add(ts); group.add(taxi);

  // ---------- sky, far shore, water: one picture painted per pixel from where you stand ----------
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, inv: { value: M4() }, eye: { value: new THREE.Vector3() }, dawn: { value: 0 }, sunAt: { value: .36 }, clock: { value: 0 } }, vertexShader: 'varying vec4 v; uniform mat4 inv; void main() { v = inv * vec4(position.xy, 1., 1.); gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec4 v; uniform vec3 eye; uniform float dawn, uTime, clock, sunAt; float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(vec2(i, 3.)), h(vec2(i + 1., 3.)), f); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { return n2(p) * .5 + n2(p * 2.1 + 3.) * .27 + n2(p * 4.3 + 7.) * .15 + n2(p * 8.7) * .08; }
      vec3 skyc(float y, float x) { float t = clamp(y * 1.5, 0., 1.); vec3 nt = mix(vec3(.075, .135, .46), vec3(.02, .035, .19), pow(t, .6)); nt = mix(nt, vec3(.36, .22, .46), exp(-y * 16.) * .45);
        vec3 dw = mix(vec3(1.0, .50, .22), vec3(.90, .32, .36), smoothstep(0., .15, y)); dw = mix(dw, vec3(.42, .27, .62), smoothstep(.09, .34, y)); dw = mix(dw, vec3(.17, .25, .62), smoothstep(.28, .85, y)); return mix(nt, dw, dawn); }
      void main() { vec3 d = normalize(v.xyz / v.w - eye); float x = atan(d.x, -d.z), y = d.y / max(.2, length(d.xz)); vec3 c; float px = eye.x * .0016 + x;
        if (y > 0.) { c = skyc(y, x); vec2 sp = vec2(px, y) * 95.; float s = h(floor(sp)); vec2 f = fract(sp) - .5; float tw = .7 + .3 * sin(uTime * 1.3 + s * 90.); c += (1. - dawn) * tw * smoothstep(.14 * s, .0, length(f)) * step(.94, s) * smoothstep(.02, .2, y) * 1.1;
          // moon crossing in the night, sun coming up over the water
          vec2 m = vec2(-.34 + clock * .5, .30 + .20 * sin(clock * 3.14159)); vec2 q = vec2(px, y) - m; float r = length(q); c += (1. - dawn) * (smoothstep(.0215, .020, r) * vec3(1., .93, .78) * (.86 + .14 * n2(q * 160.)) + vec3(.35, .42, .72) * exp(-r * 15.) * .5);
          vec2 u = vec2(px, y) - vec2(sunAt, -.018 + .085 * smoothstep(.45, 1., dawn)); r = length(u); c = mix(c, vec3(1., .90, .56), dawn * smoothstep(.046, .043, r)); c = mix(c, vec3(1., .56, .18), dawn * exp(-r * 4.2) * .72 * smoothstep(.040, .050, r));
          float cl = smoothstep(.47, .75, fbm(vec2(px * 5. + uTime * .004, y * 22.))); c = mix(c, mix(vec3(.16, .19, .46), vec3(1., .55, .34), dawn), cl * mix(.20, .42, dawn) * smoothstep(.0, .06, y) * smoothstep(.5, .16, y));
          float hl = .030 + .028 * n1(px * 9.) + .010 * n1(px * 37.); float bl = n1(floor(px * 210.) * 1.7) ; float tower = step(.52, n1(px * 5. + 2.)) * step(.35, bl) * (.018 + .040 * bl * bl) * smoothstep(.45, .8, n1(px * 5. + 2.) + .12); float top = max(hl, .024 + tower);
          if (y < top) { vec3 land = mix(vec3(.060, .085, .24), mix(vec3(.60, .36, .56), vec3(.80, .50, .55), y / top), dawn); vec2 w = vec2(px * 640., y * 640.); float lit = step(.86, h(floor(w))) * step(.25, fract(w.x)) * step(.35, fract(w.y)); vec3 lc = mix(vec3(1., .66, .30), vec3(.75, .85, 1.), step(.75, h(floor(w) + 9.))); c = land + lc * lit * max(0., 1. - dawn * 1.5) * .85 * smoothstep(.0, .004, y); if (tower > .02 && y > top - .003) c += vec3(.9, .1, .1) * step(.9, bl) * step(0., sin(uTime * 2. + bl * 30.)) * (1. - dawn); } }
        else { float dist = -1. / min(y, -.0015); vec2 w = vec2(px * dist * 1.0, dist); float rip = fbm(vec2(px * dist * 9., dist * 3.6 + uTime * .25)); float ry = -y * (1. + (rip - .5) * 1.6); c = skyc(ry * .9, x) * mix(vec3(.55, .62, .85), vec3(.82, .78, .86), dawn);
          float col = floor(px * 210. + (rip - .5) * 5.), b2 = h(vec2(col, 5.)); c += max(0., 1. - dawn * 1.4) * step(.66, b2) * mix(vec3(1., .62, .28), vec3(.6, .8, 1.), step(.86, b2)) * exp(y * 15.) * (.25 + .75 * smoothstep(.45, .7, rip)) * .55;
          float sx = abs(px - sunAt); c += dawn * vec3(1., .56, .22) * exp(-sx * (11. - 7. * min(1., -y * 3.))) * smoothstep(.36, .66, rip) * 1.25; float mx = abs(px + .34 - clock * .5); c += (1. - dawn) * vec3(.75, .80, 1.) * exp(-mx * 16.) * smoothstep(.45, .75, rip) * .55; }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); sky.frustumCulled = false; sky.renderOrder = -10; group.add(sky);
  // a ferry going home
  const fb = bag(); fb.box('#2f6f73', -7, 0, -1.6, 7, 1.3, 1.6, .4).box('#f3e3c6', -5.6, 1.3, -1.4, 5.6, 3.0, 1.4, .2).box('#f3e3c6', -3, 3.0, -1.1, 3, 4.4, 1.1, .2); const fl = bag(); for (let i = 0; i < 12; i++) fl.box('#ffd98a', -5.1 + i * .87, 1.8, 1.41, -4.6 + i * .87, 2.5, 1.44, 0); const ferry = new THREE.Group(); ferry.add(new THREE.Mesh(fb.geo(), matte), new THREE.Mesh(fl.geo(), glow)); ferry.position.set(70, -21.6, -110); ferry.scale.setScalar(2); group.add(ferry);

  // soft round glows for lamps
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; { const x = gc.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.18, 'rgba(255,255,255,.35)'); r.addColorStop(.5, 'rgba(255,255,255,.08)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); }
  const gt = new THREE.CanvasTexture(gc); const halo = (c, x, y, z, s, op = .5, parent = group) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set(x, y, z); m.scale.setScalar(s); parent.add(m); m.userData.op = op; return m; };
  const halos = [halo('#ffcf80', 3.9, K + 1.78, -.3, 1.7, .5), halo('#ffbf70', 4.07, B + .72, -1.2, 1.3, .45)], streetHalos = LAMPS.map(L => halo('#ffb055', L.x, L.y, -2.4, 3.6, .55)), beams = [halo('#ffe2a0', 3.6, .63, .46, 1.3, 0, car), halo('#ffe2a0', 3.6, .63, -.46, 1.3, 0, car)];

  return { seaWall, group, U, COLORS, tyres, info, tyreGeo, parts, engine, car, headlights, bricks, ex, hubs, wheelGhost, door, suitcase, taxi, sky, ferry, bays: { stA, wtA }, lamps, glassMat, halos, streetHalos, beams, bulbMesh, facade, lit, bag, matte, gloss, brass, ghostMat, partAt, halo, gt };
};
