/* The corridor. Everything is modelled straight, in (s, h, d): s along the corridor, h up, d out from the
   door wall. The vertex shader bends it round a circle, so the building curves away from you both ways. */
window.makeCorridor = function (THREE) {
  const GAP = 4.4, RAD = 27, WIDE = 2.7, HIGH = 2.62, S0 = -3.4, S1 = 6 * GAP + 3.4;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.03, 400);
  const bend = (s, h, d) => { const a = s / RAD, r = RAD - d; return new THREE.Vector3(r * Math.sin(a), h, RAD - r * Math.cos(a)); };
  const U = {
    uTime: { value: 0 }, uL: { value: new Array(8).fill(1) }, uGap: { value: [...Array(7)].map(() => new THREE.Vector3()) },
    uFeet: { value: [...Array(7)].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uDawn: { value: 0 }, uSweep: { value: new THREE.Vector2(-20, 0) },
    uRing: { value: [...Array(8)].map(() => new THREE.Vector4(0, 0, -1, 0)) }, uRingDoor: { value: -1 }, uExp: { value: 1 }, uCarry: { value: new THREE.Vector4(0, 0, 0, 0) }
  };
  const VERT = /* glsl */`
    attribute vec4 color; uniform vec3 uOff; varying vec3 P, N, V, W; varying vec2 vUv; varying vec4 C;
    const float RAD = ${RAD.toFixed(1)};
    void main(){
      vec4 q = modelMatrix * vec4(position, 1.); P = q.xyz + uOff; N = normalize(mat3(modelMatrix) * normal); vUv = uv; C = color;
      float a = P.x / RAD, r = RAD - P.z, c = cos(a), n = sin(a);
      W = vec3(r * n, P.y, RAD - r * c);
      // the eye, brought back into the straight corridor, for shine
      float er = length(vec2(cameraPosition.x, RAD - cameraPosition.z)), ea = atan(cameraPosition.x, RAD - cameraPosition.z);
      V = vec3(ea * RAD, cameraPosition.y, RAD - er) - P;
      gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.);
    }`;
  const LIGHT = /* glsl */`
    precision highp float;
    varying vec3 P, N, V, W; varying vec2 vUv; varying vec4 C;
    uniform float uTime, uL[8], uDawn, uExp; uniform vec3 uGap[7]; uniform vec4 uFeet[7]; uniform vec2 uSweep; uniform vec4 uCarry;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
    const vec3 WARM = vec3(1., .63, .33);
    // light under the door, thrown out along the carpet, with whatever is standing in it
    vec3 spill(vec3 p){
      vec3 c = vec3(0.);
      for (int i = 0; i < 7; i++) {
        float x = p.x - float(i) * ${GAP.toFixed(2)}, z = max(p.z + .1, 0.);
        if (abs(x) > 2.4 || z > 2.8) continue;
        float w = .43 + z * .55, m = smoothstep(w + .1 + z * .5, w - .12 - z * .22, abs(x));
        float f = m * (1.15 / (1. + z * z * 16.) + .16 * exp(-z * 1.7)) * exp(-p.y * 9.);
        vec4 k = uFeet[i];
        float s1 = smoothstep(.055 + z * .13, .02, abs(x - k.x * (1. + z * .5))), s2 = smoothstep(.055 + z * .13, .02, abs(x - k.y * (1. + z * .5)));
        f *= 1. - k.z * max(s1, s2);
        c += uGap[i] * f;
      }
      return c;
    }
    vec3 lamps(vec3 p, vec3 n, vec3 v, float gloss, out vec3 spec){
      vec3 c = vec3(0.); spec = vec3(0.);
      for (int j = 0; j < 8; j++) {
        vec3 L = vec3((float(j) - .5) * ${GAP.toFixed(2)}, 1.86, .2) - p; float d2 = dot(L, L); if (d2 > 40.) continue;
        vec3 l = L / sqrt(d2); float nl = max(dot(n, l) * .85 + .15, 0.);
        c += WARM * uL[j] * nl * 1.5 / (d2 + .22);
        vec3 hv = normalize(l + v); spec += WARM * uL[j] * pow(max(dot(n, hv), 0.), gloss) * gloss * .05 / (d2 + .4);
      }
      return c;
    }
    vec3 around(vec3 p, vec3 n){
      vec3 night = vec3(.030, .050, .085), day = vec3(.34, .36, .42);
      vec3 c = mix(night, day, uDawn) * (.45 + .55 * max(dot(n, vec3(0., .2, -.95)) * -1. * -1., 0.) + .25 * n.y);
      float w = exp(-pow((p.x - uSweep.x) * .75 - (p.y - 1.) * .5, 2.)) * uSweep.y;
      c += vec3(.75, .85, 1.) * w * max(n.z, .0) * smoothstep(.2, 1.4, p.y);
      return c;
    }
    vec3 finish(vec3 c){
      c *= uExp; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
      c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c += (h21(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .028; return c;
    }`;
  const mat = (frag, extra = {}, opt = {}) => new THREE.ShaderMaterial(Object.assign({
    vertexShader: VERT, fragmentShader: LIGHT + frag, uniforms: Object.assign({ uOff: { value: new THREE.Vector3() } }, U, extra) }, opt));

  // ---------- drawn surfaces
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  // a loud hotel carpet: rows of overlapping feathers, each with an eye in it
  const carpetTex = tex(canvas(1024, 1024, (g, w) => {
    g.fillStyle = '#101b3c'; g.fillRect(0, 0, w, w);
    const n = 4, r = w / n / 2 * 1.02, dy = w / 8;
    for (let row = -2; row < 11; row++) for (let i = -1; i <= n; i++) {
      const x = (i + (row & 1 ? 0.5 : 0)) * w / n, y = row * dy;
      const ring = (k, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill(); };
      ring(1, '#0c1430'); ring(0.955, '#1c4a63'); ring(0.86, '#0e1838'); ring(0.8, '#d99a3a'); ring(0.735, '#15204a'); ring(0.6, '#c9553f'); ring(0.5, '#efb7a4'); ring(0.4, '#122049'); ring(0.17, '#e7b355');
      g.strokeStyle = '#e7b355'; g.lineWidth = 3; for (let a = 0; a < 40; a++) { const q = a / 40 * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(q) * r * .635, y + Math.sin(q) * r * .635); g.lineTo(x + Math.cos(q) * r * .7, y + Math.sin(q) * r * .7); g.stroke(); }
    }
    const im = g.getImageData(0, 0, w, w), D = im.data; for (let i = 0; i < D.length; i += 4) { const k = 0.88 + Math.random() * 0.24; D[i] *= k; D[i + 1] *= k; D[i + 2] *= k; } g.putImageData(im, 0, 0);
  }), true);
  // height of the wallpaper: tall lozenges, softly raised
  const paperTex = tex(canvas(256, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (const [cx, cy] of [[w / 2, h / 2], [0, 0], [w, 0], [0, h], [w, h]]) for (let k = 0; k < 7; k++) { const q = 1 - k / 7; g.fillStyle = k & 1 ? '#222' : '#ddd'; g.beginPath(); g.ellipse(cx, cy, w / 2 * q * .97, h / 2 * q * .97, 0, 0, 7); g.fill(); }
  }), true);
  // door relief: panels
  const doorTex = tex(canvas(512, 1024, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    const panel = (x, y, ww, hh, r) => { for (let k = 0; k < 26; k++) { const v = k < 9 ? 128 + k * 11 : k < 20 ? 227 - (k - 9) * 15 : 62 + (k - 20) * 12; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.roundRect(x + k, y + k, ww - 2 * k, hh - 2 * k, Math.max(2, r - k)); g.fill(); } };
    panel(62, 60, 388, 470, 194); panel(62, 590, 388, 350, 26);
  }));
  const digits = n => tex(canvas(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '92px Gloock, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(String(n), w / 2, h / 2 + 4); }));

  // ---------- geometry helpers (all in straight space)
  const add = (geo, m, order) => { if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 4).fill(1), 4)); const o = new THREE.Mesh(geo, m); o.frustumCulled = false; if (order) o.renderOrder = order; scene.add(o); return o; };
  const merge = list => { // [geo, r,g,b,a]
    const pos = [], nor = [], uv = [], col = [], idx = []; let n = 0;
    for (const [g, c] of list) { const p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, I = g.index; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(q.getX(i), q.getY(i), q.getZ(i)); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); col.push(...c); } if (I) for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + n); else for (let i = 0; i < p.count; i++) idx.push(i + n); n += p.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); return g;
  };
  const box = (x0, x1, y0, y1, z0, z1, seg = 1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, seg, 1, 1); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
  const sheet = (w, h, sx, sy) => new THREE.PlaneGeometry(w, h, sx, sy);
  const LEN = S1 - S0, MID = (S0 + S1) / 2;

  // carpet
  const carpet = sheet(LEN, WIDE + .3, 90, 1); carpet.rotateX(-Math.PI / 2); carpet.translate(MID, 0, WIDE / 2 - .1);
  add(carpet, mat(/* glsl */`uniform sampler2D T; void main(){
    vec3 a = texture2D(T, P.xz / 1.32).rgb; a = a * a * 1.05 + .004; vec3 v = normalize(V), n = vec3(0., 1., 0.), sp;
    vec3 n2 = normalize(vec3((vn(P.xz * 240.) - .5) * .5, 1., (vn(P.xz * 240. + 9.) - .5) * .5));
    vec3 l = lamps(P, n2, v, 6., sp) + around(P, n) * 1.2;
    l *= .35 + .65 * smoothstep(-.02, .45, P.z) ; l *= .5 + .5 * smoothstep(0., .4, ${WIDE.toFixed(2)} - P.z);
    vec2 e = P.xz - uCarry.xy; l *= 1. - uCarry.w * .75 * smoothstep(.05, 0., max(abs(e.x) - .15, abs(e.y) - .1));
    vec3 s = spill(P); float fib = .75 + .5 * vn(P.xz * vec2(170., 60.));
    gl_FragColor = vec4(finish(a * l * 3.1 + (a * 13. + .10) * s * fib), 1.);
  }`, { T: { value: carpetTex } }));

  // walls: door wall is built of strips round the doors; window wall is piers and a sill
  const wall = [], G = [.012, .10, .078, 0], doorW = 0.94, doorH = 2.08;
  const flat = (x0, x1, y0, y1, z, face = 1) => { const g = sheet(x1 - x0, y1 - y0, Math.max(1, Math.ceil((x1 - x0) / .4)), 1); if (face < 0) g.rotateY(Math.PI); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z); return g; };
  let at = S0; const fw = doorW / 2 + .1;
  for (let i = 0; i < 7; i++) { const s = i * GAP; wall.push([flat(at, s - fw, 0, HIGH, 0), G], [flat(s - fw, s + fw, doorH + .1, HIGH, 0), G]); at = s + fw; }
  wall.push([flat(at, S1, 0, HIGH, 0), G]);
  const winB = .55, winT = 2.3, pier = .34;
  wall.push([flat(S0, S1, 0, winB, WIDE, -1), G], [flat(S0, S1, winT, HIGH, WIDE, -1), G]);
  for (let i = -1; i < 7; i++) { const s = (i + .5) * GAP; wall.push([flat(s - pier, s + pier, winB, winT, WIDE, -1), G]); for (const k of [-1, 1]) { const g = sheet(.3, winT - winB); g.rotateY(k * Math.PI / 2); g.translate(s + k * pier, (winB + winT) / 2, WIDE + .15); wall.push([g, G]); } }
  const lift = flat(-WIDE / 2, WIDE / 2, 0, HIGH, 0); lift.rotateY(Math.PI / 2); lift.translate(S0, 0, WIDE / 2); wall.push([lift, G]);
  const endw = flat(-WIDE / 2, WIDE / 2, 0, HIGH, 0); endw.rotateY(-Math.PI / 2); endw.translate(S1, 0, WIDE / 2); wall.push([endw, G]);
  add(merge(wall), mat(/* glsl */`uniform sampler2D T; void main(){
    vec3 n = normalize(N), v = normalize(V), sp; vec2 q = abs(n.x) > .5 ? P.zy : P.xy;
    float dado = smoothstep(.925, .915, P.y), line = smoothstep(.024, .016, abs(P.y - .94)) ;
    vec2 u = q / vec2(.44, .88) + vec2(0., .04); float e = .012;
    float a = texture2D(T, u).r, bx = texture2D(T, u + vec2(e, 0.)).r - a, by = texture2D(T, u + vec2(0., e * .5)).r - a;
    vec3 t = abs(n.x) > .5 ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
    float fl = sin(q.x * 6.2832 / .11); vec3 m = normalize(n - (t * bx + vec3(0., 1., 0.) * by) * .5 * (1. - dado) - t * fl * .32 * dado);
    vec3 base = mix(vec3(.010, .105, .080), vec3(.006, .045, .040), dado) * (.86 + .28 * a * (1. - dado));
    vec3 l = lamps(P, m, v, 34., sp) + around(P, n) * 1.4;
    float ao = smoothstep(0., .35, P.y) * .55 + .45; ao *= .7 + .3 * smoothstep(0., .4, ${HIGH.toFixed(2)} - P.y);
    vec3 c = base * l * ao * 3.4 + sp * (.55 + .5 * a) * ao * .5;
    vec3 brass = vec3(.85, .55, .22) * (l * .8 + .01) + sp * 1.3; c = mix(c, brass, line);
    float sk = smoothstep(.125, .12, P.y); c = mix(c, vec3(.004, .02, .02) * l * 4. + sp * .4, sk);
    c += base * spill(vec3(P.x, P.y * .6, .02)) * 1.6;
    gl_FragColor = vec4(finish(c), 1.);
  }`, { T: { value: paperTex } }));

  // ceiling, with a pale scalloped cove
  const ceil = sheet(LEN, WIDE + .4, 90, 1); ceil.rotateX(Math.PI / 2); ceil.translate(MID, HIGH, WIDE / 2);
  add(ceil, mat(/* glsl */`void main(){ vec3 v = normalize(V), n = vec3(0., -1., 0.), sp; vec3 l = lamps(P, n, v, 8., sp) + around(P, n);
    float e = min(P.z, ${WIDE.toFixed(2)} - P.z), ln = smoothstep(.02, .012, abs(e - .3)) + smoothstep(.02, .012, abs(e - .36));
    float x = abs(fract(P.x / ${GAP.toFixed(2)} * 2. + .5) - .5) * 2.2; vec3 b = mix(vec3(.62, .33, .27), vec3(.70, .52, .36), smoothstep(.3, .31, e));
    b = mix(b, vec3(.8, .5, .2), min(ln, 1.)); gl_FragColor = vec4(finish(b * l * 1.05), 1.); }`));

  // doors, frames, handles
  const doorMat = mat(/* glsl */`uniform sampler2D T; uniform vec4 uRing[8]; uniform float uRingDoor; void main(){
    vec3 v = normalize(V), n = normalize(N), sp; float id = floor(P.x / ${GAP.toFixed(2)} + .5); vec2 q = vec2(P.x - id * ${GAP.toFixed(2)}, P.y);
    float face = smoothstep(.5, .9, n.z); float e = .004; float a = texture2D(T, vUv).r, bx = texture2D(T, vUv + vec2(e, 0.)).r - a, by = texture2D(T, vUv + vec2(0., e * .5)).r - a;
    float gx = (vn(q * vec2(40., 2.6) + id * 7.) + .5 * vn(q * vec2(130., 5.)) - .7);
    vec2 rp = vec2(0.); float glow = 0.;
    if (abs(id - uRingDoor) < .5) for (int i = 0; i < 8; i++) { vec4 r = uRing[i]; if (r.z < 0.) continue; vec2 dl = q - r.xy; float d = length(dl), rad = r.z * .55, w = .010 + r.z * .024, k = exp(-pow((d - rad) / w, 2.)) * r.w * exp(-r.z * 1.7); rp += dl / (d + .001) * k * sin((d - rad) / w * 1.5) * 1.2; glow += k; }
    vec3 m = normalize(n - vec3(bx, by, 0.) * 2.6 * face - vec3(gx * .05, 0., 0.) + vec3(rp, 0.) * face);
    vec3 l = lamps(P, m, v, 46., sp) + around(P, m) * 1.5;
    vec3 base = vec3(.50, .085, .050) * (.88 + .2 * gx); if (id > 5.5) base = vec3(.36, .24, .07) * (.9 + .2 * gx);
    float ao = .55 + .45 * smoothstep(.47, .38, abs(q.x)); ao *= .75 + .25 * smoothstep(2.1, 1.9, q.y);
    vec3 c = base * l * ao * 2.1 + sp * .55 * ao;
    int ii = int(id); vec3 gp = vec3(0.); for (int i = 0; i < 7; i++) if (i == ii) gp = uGap[i]; c += base * gp * .8 * exp(-q.y * 16.) ;
    c += vec3(1., .82, .58) * glow * .32;
    gl_FragColor = vec4(finish(c), 1.); }`, { T: { value: doorTex } });
  const dg = [];
  for (let i = 0; i < 7; i++) { const s = i * GAP, g = new THREE.BoxGeometry(doorW, doorH - .028, .05, 4, 1, 1); g.translate(s, (doorH - .028) / 2 + .028, -.125); dg.push([g, [1, 1, 1, 1]]); }
  add(merge(dg), doorMat);
  const brassMat = () => mat(/* glsl */`void main(){ vec3 n = normalize(N), v = normalize(V), sp; vec3 l = lamps(P, n, v, 28., sp) + around(P, n) * 1.4; vec3 r = reflect(-v, n);
    float env = .3 + .7 * smoothstep(-.4, .9, r.y) ; vec3 c = C.rgb * l * (.9 + C.a * .7) * env + mix(vec3(1.), C.rgb, C.a) * sp * (.5 + C.a);
    gl_FragColor = vec4(finish(c), 1.); }`);
  const br = [], BR = [.9, .56, .22, 1], DK = [.004, .035, .03, .3], IN = [.02, .012, .012, .1];
  for (let i = 0; i < 7; i++) {
    const s = i * GAP, w = doorW / 2;
    for (const k of [-1, 1]) { br.push([box(s + k * (w + .05) - .05, s + k * (w + .05) + .05, 0, doorH + .1, -.16, .028), DK]); br.push([box(s + k * (w + .012) - .006, s + k * (w + .012) + .006, 0, doorH + .01, -.09, .036), BR]); }
    br.push([box(s - w - .1, s + w + .1, doorH + .0, doorH + .1, -.16, .028), DK], [box(s - w - .012, s + w + .012, doorH - .002, doorH + .01, -.09, .036), BR]);
    // lever, plate, reader, peephole rim
    br.push([box(s + .35, s + .41, .92, 1.14, -.1, -.088), BR]); const c1 = new THREE.CylinderGeometry(.014, .014, .07, 12); c1.rotateX(Math.PI / 2); c1.translate(s + .38, 1.06, -.06); br.push([c1, BR]);
    const c2 = new THREE.CapsuleGeometry(.013, .12, 4, 10); c2.rotateZ(Math.PI / 2); c2.translate(s + .325, 1.06, -.03); br.push([c2, BR]);
    const p = new THREE.TorusGeometry(.0165, .0055, 8, 24); p.translate(s, 1.5, -.097); br.push([p, BR]);
    br.push([box(s + w + .17, s + w + .25, 1.06, 1.2, 0, .014), IN]);
    br.push([box(s - w, s + w, -.01, .006, -.17, -.05), BR]);
  }
  add(merge(br), brassMat());
  // window frames: a mesh of their own, put away when you face a door and they would be behind your head
  br.length = 0;
  for (let i = 0; i < 7; i++) { const a = (i - .5) * GAP + pier, b = (i + .5) * GAP - pier; for (const [x0, x1, y0, y1] of [[a, a + .035, winB, winT], [b - .035, b, winB, winT], [a, b, winT - .035, winT], [a, b, winB - .02, winB + .025], [(a + b) / 2 - .015, (a + b) / 2 + .015, winB, winT]]) br.push([box(x0, x1, y0, y1, WIDE + .03, WIDE + .08, 6), BR]); }
  const frames = add(merge(br), brassMat());

  // sconces: opal globes on brass arms
  const globe = []; for (let j = 0; j < 8; j++) { const s = (j - .5) * GAP; if (s < S0 || s > S1) continue; const g = new THREE.SphereGeometry(.105, 28, 20); g.translate(s, 1.86, .2); globe.push([g, [j, 0, 0, 1]]); }
  add(merge(globe), mat(/* glsl */`uniform float uL2; void main(){ float k = 0.; for (int j = 0; j < 8; j++) if (abs(C.r - float(j)) < .5) k = uL[j]; vec3 n = normalize(N), v = normalize(V); float f = max(dot(n, v), 0.);
    vec3 c = mix(vec3(1., .45, .16), vec3(1., .86, .62), pow(f, .8)) * (k * 2.6 + .05) + pow(1. - f, 3.) * .06; gl_FragColor = vec4(finish(c), 1.); }`));
  const arms = []; for (let j = 0; j < 8; j++) { const s = (j - .5) * GAP; if (s < S0 || s > S1) continue; const a = new THREE.CylinderGeometry(.045, .06, .05, 20); a.translate(s, 1.745, .2); arms.push([a, BR]); arms.push([box(s - .012, s + .012, 1.7, 1.73, 0, .2), BR]); const d = new THREE.CylinderGeometry(.07, .07, .02, 24); d.rotateX(Math.PI / 2); d.translate(s, 1.715, .01); arms.push([d, BR]); }
  add(merge(arms), mat(/* glsl */`void main(){ vec3 n = normalize(N), v = normalize(V), sp; vec3 l = lamps(P, n, v, 20., sp) + around(P, n); gl_FragColor = vec4(finish(C.rgb * l * .7 + sp * .5), 1.); }`));

  // glow round lamps, numbers, peepholes, the strip under each door, the red do-not-disturb lights
  const glowT = tex(canvas(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.34)'); r.addColorStop(.6, 'rgba(255,255,255,.07)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }));
  const halos = []; for (let j = 0; j < 8; j++) { const s = (j - .5) * GAP; if (s < S0 || s > S1) continue; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xff9a4a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .4 })); m.position.copy(bend(s, 1.86, .24)); m.scale.setScalar(1.7); scene.add(m); halos.push([j, m]); }
  const gapFrag = /* glsl */`void main(){ int ii = int(floor(P.x / ${GAP.toFixed(2)} + .5)); float x = P.x - float(ii) * ${GAP.toFixed(2)}; vec3 c = vec3(0.); vec4 k = vec4(0.);
      for (int i = 0; i < 7; i++) if (i == ii) { c = uGap[i]; k = uFeet[i]; }
      float s = max(smoothstep(.062, .042, abs(x - k.x)), smoothstep(.062, .042, abs(x - k.y))) * k.z; float y = clamp((P.y) / .028, 0., 1.);
      c = c * 2.2 * (1. - .93 * s) * (.75 + .25 * y) * smoothstep(.47, .45, abs(x)) * (.9 + .1 * vn(vec2(x * 60., 1.))); gl_FragColor = vec4(finish(c + .002), 1.); }`;
  const gaps = []; for (let i = 0; i < 7; i++) gaps.push([flat(i * GAP - .47, i * GAP + .47, .0, .03, -.135), [1, 1, 1, 1]]); add(merge(gaps), mat(gapFrag));
  const plates = []; [401, 402, 403, 404, 405, 406, 407].forEach((n, i) => { const g = sheet(.3, .15); g.translate(i * GAP, 1.68, -.098); plates.push(add(g, mat(/* glsl */`uniform sampler2D T; void main(){ float e = .006; float a = texture2D(T, vUv).a; if (a < .05) discard; float bx = texture2D(T, vUv + vec2(e, 0.)).a - texture2D(T, vUv - vec2(e, 0.)).a, by = texture2D(T, vUv + vec2(0., e * 2.)).a - texture2D(T, vUv - vec2(0., e * 2.)).a;
      vec3 v = normalize(V), n = normalize(vec3(-bx, -by, .8)), sp; vec3 l = lamps(P, n, v, 16., sp) + around(P, n) * 1.4; gl_FragColor = vec4(finish(vec3(1., .66, .28) * (l * 1.0 + .012) + sp * .9), smoothstep(.1, .7, a)); }`, { T: { value: digits(n) } }, { transparent: true, depthWrite: false }))); });
  const holes = []; for (let i = 0; i < 7; i++) { const g = new THREE.CircleGeometry(.014, 20); g.translate(i * GAP, 1.5, -.0975); const m = mat(/* glsl */`uniform vec3 K; void main(){ float r = length(vUv - .5) * 2.; gl_FragColor = vec4(finish(K * (1.3 - .7 * r) + .004), 1.); }`, { K: { value: new THREE.Vector3() } }); add(g, m); holes.push(m); }
  const reds = []; for (let i = 0; i < 7; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xff2a18, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); m.position.copy(bend(i * GAP + doorW / 2 + .21, 1.165, .03)); m.scale.setScalar(.2); scene.add(m); reds.push(m); }

  // outside: a motorway junction seen from the fourth floor
  const win = []; for (let i = 0; i < 7; i++) win.push([flat((i - .5) * GAP + pier, (i + .5) * GAP - pier, winB, winT, WIDE + .06, -1), [1, 1, 1, 1]]);
  add(merge(win), mat(/* glsl */`
    float far; float car(vec2 g, float lane, float v, float sp, float sd, out float id){ float u = g.x - v * uTime, k = floor(u / sp); id = h21(vec2(k, sd)); float o = (id - .5) * sp * .7; vec2 d = vec2((fract(u / sp) - .5) * sp - o, g.y - lane); d *= vec2(.42, 1.) / far; return exp(-dot(d, d) * 1.1) * step(.35, id) + .25 * exp(-dot(d, d) * .12) * step(.35, id); }
    void main(){
      vec3 rd = normalize(W - cameraPosition), ro = cameraPosition; vec3 sky = mix(vec3(.010, .017, .042), vec3(.60, .42, .40), uDawn * .8); float up = max(rd.y, 0.);
      vec3 c = mix(mix(vec3(.075, .045, .045), vec3(1.25, .62, .34), uDawn), sky, smoothstep(0., .22, up)); c = mix(c, mix(vec3(.004, .007, .022), vec3(.22, .32, .48), uDawn), smoothstep(.1, .7, up));
      if (rd.y < -.004) {
        float t = (ro.y + 13.) / -rd.y; far = 1. + t * .010; vec3 g = ro + rd * t; vec2 q = g.xz; float a = .35; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (q - vec2(0., 34.)); q.y += .0016 * q.x * q.x;
        vec3 land = mix(vec3(.012, .022, .034), vec3(.13, .14, .12), uDawn); float road = smoothstep(11., 10.6, abs(q.y)) ; vec3 tar = mix(vec3(.022, .02, .026), vec3(.17, .16, .18), uDawn);
        float mk = step(.6, fract(q.x * .12)) * (smoothstep(.16, .05, abs(abs(q.y) - 4.6)) + smoothstep(.16, .05, abs(abs(q.y) - 7.8))); c = mix(land, tar + mk * .05, road);
        float post = fract(q.x / 26.) - .5; c += vec3(1., .55, .2) * (.42 * exp(-pow(post * 26. / 9., 2.) - pow(q.y / 9., 2.))) * (1. - uDawn);
        float id, k; k = car(q, 3., 21., 34., 1., id) ; c += vec3(1., .93, .8) * k * 2.6; k = car(q, 6.2, 17., 46., 2., id); c += vec3(1., .9, .75) * k * 2.6;
        k = car(q, -3., -21., 38., 3., id); c += vec3(1., .07, .03) * k * 2.6; k = car(q, -6.2, -16., 52., 4., id); c += vec3(1., .08, .03) * k * 2.6;
        c = mix(c, mix(vec3(.05, .032, .034), vec3(1.05, .60, .40), uDawn), 1. - exp(-t * .0022));
      }
      // lamp standards along the road, and a town
      { float t = (ro.y + 3.) / max(-rd.y, .0001); if (rd.y < 0. && t < 420.) { vec2 q = (ro + rd * t).xz; float a = .35; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (q - vec2(0., 34.)); q.y += .0016 * q.x * q.x; vec2 d = vec2((fract(q.x / 26.) - .5) * 26., q.y); d *= vec2(1., .5) / (1. + t * .008); c += vec3(1., .6, .25) * (exp(-dot(d, d) * 2.) * 2.2 + .22 * exp(-dot(d, d) * .12)) * (1. - uDawn * .9) * exp(-t * .004); } }
      { vec2 q = vec2(atan(rd.x, rd.z) * 90., rd.y * 90.); vec2 k = floor(q); float r = h21(k); vec2 f = fract(q) - .5; float band = smoothstep(3.4, 0., abs(q.y - .8)) ; c += mix(vec3(1., .7, .4), vec3(.7, .85, 1.), step(.7, fract(r * 7.))) * step(.83, r) * smoothstep(.3, 0., length(f)) * band * .8 * (1. - uDawn) * (.8 + .2 * sin(uTime * 2. + r * 60.)); }
      // the corridor's own lamps in the glass
      vec3 v = normalize(V), n = vec3(0., 0., -1.), sp; vec3 l = lamps(P, n, v, 300., sp); c += sp * .05 + l * .006;
      gl_FragColor = vec4(finish(c), 1.); }`));

  // lift doors at the far end; a tall window at yours
  const lf = sheet(1.5, 2.15); lf.rotateY(Math.PI / 2); lf.translate(S0 + .02, 1.075, WIDE / 2);
  add(lf, mat(/* glsl */`void main(){ vec3 v = normalize(V), n = vec3(1., 0., 0.), sp; float x = abs(vUv.x - .5); vec3 l = lamps(P, normalize(n + vec3(0., 0., sin(vUv.x * 60.) * .25)), v, 20., sp) + around(P, n); float fan = abs(fract(atan(vUv.y + .1, vUv.x - .5) * 5.) - .5);
    vec3 c = vec3(.75, .47, .2) * l * (.55 + .5 * smoothstep(.1, .12, fan)) + sp * .6; c *= smoothstep(.002, .008, x); gl_FragColor = vec4(finish(c), 1.); }`));

  // towels (hidden until somebody needs one)
  const towels = []; for (let i = 0; i < 6; i++) { const g = new THREE.CylinderGeometry(.035, .035, .9, 14, 30); g.rotateZ(Math.PI / 2); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setY(k, p.getY(k) * (.75 + .2 * Math.sin(x * 23)) + .02); p.setZ(k, p.getZ(k) + .012 * Math.sin(x * 14)); } g.computeVertexNormals(); g.translate(i * GAP, 0, -.11); const m = add(g, mat(/* glsl */`void main(){ vec3 v = normalize(V), n = normalize(N), sp; vec3 l = lamps(P, n, v, 4., sp) + around(P, n); gl_FragColor = vec4(finish(vec3(.8, .74, .66) * l * .9 * (.85 + .3 * vn(P.xy * 300.))), 1.); }`)); m.visible = false; towels.push(m); }

  // the envelope
  const envCanvas = canvas(720, 480, () => { }), envTex = tex(envCanvas);
  const drawEnvelope = name => { const g = envCanvas.getContext('2d'), w = 720, h = 480; g.fillStyle = '#efe3cb'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${i & 1 ? '120,90,50' : '255,255,255'},.05)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } g.strokeStyle = 'rgba(120,90,50,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * .55); g.lineTo(w, 0); g.stroke(); g.fillStyle = '#1d2140'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * .72); g.scale(1, 1.75); g.font = '62px Gloock, Georgia, serif'; g.fillText(name || '', 0, 0); g.restore(); envTex.needsUpdate = true; };
  drawEnvelope('');
  const eg = box(-.155, .155, 0, .004, -.1, .1); const envMat = mat(/* glsl */`uniform sampler2D T; void main(){ vec3 v = normalize(V), n = normalize(N), sp; vec2 q = P.xz - uCarry.xy; vec3 a = n.y > .5 ? texture2D(T, vec2(q.x / .31 + .5, .5 - q.y / .2)).rgb : vec3(.8, .72, .6); a *= a;
      vec3 l = lamps(P, n, v, 8., sp) * 1.0 + around(P, n) * 1.3; l *= .4 + .6 * smoothstep(-.02, .45, P.z); gl_FragColor = vec4(finish(a * (l * 1.5 + spill(vec3(P.x, 0., P.z)) * .9)), 1.); }`, { T: { value: envTex } });
  const envelope = add(eg, envMat); envelope.visible = false;

  // the cleaning robot
  const rb = []; const body = new THREE.CylinderGeometry(.2, .23, .3, 40); body.translate(0, .2, 0); rb.push([body, [.72, .70, .66, 0]]); const lid = new THREE.SphereGeometry(.2, 32, 12, 0, 7, 0, Math.PI / 2); lid.scale(1, .35, 1); lid.translate(0, .35, 0); rb.push([lid, [.72, .7, .66, 0]]); const band = new THREE.CylinderGeometry(.226, .228, .035, 40, 1, true); band.translate(0, .14, 0); rb.push([band, [.3, 1, .85, 1]]); const sk = new THREE.CylinderGeometry(.24, .25, .06, 40); sk.translate(0, .04, 0); rb.push([sk, [.03, .03, .03, 0]]);
  const robMat = mat(/* glsl */`void main(){ vec3 v = normalize(V), n = normalize(N), sp; vec3 l = lamps(P, n, v, 40., sp) + around(P, n) * 1.4; gl_FragColor = vec4(finish(mix(C.rgb * l * 1.2 + sp * .5, C.rgb * 1.4, C.a)), 1.); }`);
  const robot = add(merge(rb), robMat); robot.visible = false;

  const shoesAt = []; // small belongings outside doors
  const things = []; const put = (g, c) => things.push([g, c]);
  // a slipper: a flat sole, and a rounded upper over the toes
  const shoe = (s, d, rot, c) => { const sole = new THREE.CapsuleGeometry(.048, .17, 4, 14); sole.rotateX(Math.PI / 2); sole.scale(1, .22, 1); const up = new THREE.SphereGeometry(.052, 20, 12, 0, 7, 0, Math.PI / 2); up.scale(1, .95, 1.75); up.translate(0, .004, -.045); const lip = new THREE.TorusGeometry(.045, .007, 6, 18, Math.PI); lip.rotateX(-.35); lip.translate(0, .006, .012); const inn = new THREE.CapsuleGeometry(.036, .15, 3, 12); inn.rotateX(Math.PI / 2); inn.scale(1, .1, 1); inn.translate(0, .010, .004); for (const [g, k] of [[sole, .5], [up, 1], [lip, 1.25], [inn, .7]]) { g.rotateY(rot); g.translate(s, .012, d); put(g, [c[0] * k, c[1] * k, c[2] * k, c[3]]); } };
  shoe(GAP * 5 - .72, .17, .10, [.42, .19, .07, .3]); shoe(GAP * 5 - .59, .18, -.16, [.42, .19, .07, .3]); // 406
  shoe(GAP * 2 + .70, .17, .0, [.92, .30, .44, .1]); shoe(GAP * 2 + .85, .22, -.7, [.92, .30, .44, .1]); // 403
  { const s = GAP * 4 - .78; put(new THREE.CylinderGeometry(.15, .15, .012, 40).translate(s, .012, .24), [.75, .72, .68, 1]); const dome = new THREE.SphereGeometry(.115, 36, 16, 0, 7, 0, Math.PI / 2).scale(1, .82, 1).translate(s, .018, .24); put(dome, [.75, .72, .68, 1]); put(new THREE.SphereGeometry(.014, 12, 10).translate(s, .125, .24), [.75, .72, .68, 1]); } // 405: a covered dinner
  { const s = GAP * 1 + .74; for (let i = 0; i < 5; i++) put(box(-.12 + i * .003, .12 - i * .002, i * .014, i * .014 + .012, -.16, .16).rotateY(.2 + i * .13).translate(s, .002, .22), [i % 2 ? .8 : .72, i % 2 ? .74 : .7, i % 2 ? .62 : .66, .05]); } // 402: papers
  { const s = GAP * 0 + .74; put(new THREE.CylinderGeometry(.016, .016, .72, 12).rotateZ(.12).translate(s, .37, .07), [.5, .3, .1, .4]); put(new THREE.ConeGeometry(.06, .56, 12).rotateX(Math.PI).rotateZ(.12).translate(s - .005, .36, .075), [.75, .5, .06, .3]); put(new THREE.TorusGeometry(.045, .012, 8, 20, Math.PI).rotateZ(.12).translate(s - .09, .73, .07), [.5, .3, .1, .4]); } // 401: a yellow umbrella
  { const s = GAP * 3 - .74; put(box(-.11, .11, 0, .3, -.06, .06).rotateY(.12).translate(s, 0, .16), [.05, .11, .30, .1]); put(new THREE.TorusGeometry(.05, .008, 8, 20, Math.PI).translate(s, .3, .16), [.05, .11, .3, .1]); } // 404: a parcel bag
  add(merge(things), mat(/* glsl */`void main(){ vec3 v = normalize(V), n = normalize(N), sp; vec3 l = lamps(P, n, v, 30., sp) + around(P, n) * 1.4; vec3 r = reflect(-v, n); float m = step(.95, C.a); vec3 c = C.rgb * l * mix(1.3, .5 + 1.1 * smoothstep(-.2, .7, r.y), m) + sp * (C.a * .8 + .05); c += C.rgb * spill(P) * .5; gl_FragColor = vec4(finish(c), 1.); }`));

  // ---------- each frame
  const eyeP = new THREE.Vector3(1e9, 0, 0), eyeT = new THREE.Vector3(); let aspect = 1, lampNow = new Array(8).fill(1), room = [...Array(7)].map(() => ({ lamp: 0, tv: 0, feet: 0, eye: 0, dnd: 0, walk: 0, wx: 0, dir: 1 })), fovNow = 60, shiftNow = 0;
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function resize(w, h) { aspect = w / h; camera.aspect = aspect; view.w = w; view.h = h; }
  const view = { w: 1, h: 1 };
  /* v: {s, look: -1..1, pose, along, dt, time, dark, dawn, rooms:[{lamp,tv,feet,eye,dnd,towel,pace}], ring, env, robot, still} */
  function update(v) {
    const k = r => v.still ? 1 : 1 - Math.exp(-v.dt * r), tall = aspect < 1;
    U.uTime.value = v.time; U.uDawn.value = v.dawn;
    for (let j = 0; j < 8; j++) { const s = (j - .5) * GAP, near = Math.abs(s - v.s) < 3.4 ? 1 : 0, rn = v.robot != null && Math.abs(s - v.robot) < 2.4 ? .8 : 0; const want = v.dark ? Math.max(.045, near * (v.hush ? .16 : 1), rn) : v.hush ? .3 : .8; lampNow[j] += (want - lampNow[j]) * k(want > lampNow[j] ? 7 : 1.5); U.uL.value[j] = lampNow[j] * .9; }
    for (const [j, m] of halos) m.material.opacity = .32 * lampNow[j];
    v.rooms.forEach((r, i) => {
      const q = room[i]; q.lamp += ((r.lamp ? 1 : 0) - q.lamp) * k(9); q.tv += ((r.tv ? 1 : 0) - q.tv) * k(9); q.feet += ((r.feet ? 1 : 0) - q.feet) * k(3); q.eye += ((r.eye ? 1 : 0) - q.eye) * k(10); q.dnd += ((r.dnd ? 1 : 0) - q.dnd) * k(6);
      const fl = .55 + .3 * Math.sin(v.time * 5.1 + i) * Math.sin(v.time * 2.3) + .25 * Math.sin(v.time * 13.7 + i * 3), tw = r.towel ? .03 : 1, a = q.lamp * .92 + (i === 6 ? .1 : 0), b = q.tv * Math.max(.1, fl);
      const night = .008; U.uGap.value[i].set((a * 1.0 + b * .28 + night) * tw, (a * .60 + b * .48 + night * 1.2) * tw, (a * .26 + b * .95 + night * 2) * tw);
      const sway = Math.sin(v.time * .9 + i) * .012, shift = Math.sin(v.time * .37 + i * 2); U.uFeet.value[i].set(-.105 + sway + (shift > .8 ? .03 : 0), .085 + sway * .6, 0, 0);
      if (r.pace) { const p = ((v.time * .42 + i * .3) % 2), x = (p < 1 ? p : 2 - p) * 1.8 - .9, st = Math.sin(v.time * 7) * .07; U.uFeet.value[i].x = x + st; U.uFeet.value[i].y = x - st + .05; U.uFeet.value[i].z = .55 * (1 - q.feet); }
      if (q.feet > .02) U.uFeet.value[i].z = Math.max(U.uFeet.value[i].z, q.feet);
      const e = (1 - q.eye) * (r.towel ? .8 : 1); holes[i].uniforms.K.value.set((a * 1.3 + b * .3 + .01) * e, (a * .85 + b * .5 + .012) * e, (a * .42 + b * .95 + .018) * e);
      reds[i].material.opacity = q.dnd * .95; if (towels[i]) towels[i].visible = !!r.towel;
    });
    // headlights cross the walls now and then
    const cyc = v.time % 13; U.uSweep.value.set(cyc < 3.2 ? v.s - 9 + cyc * 6 : -40, v.dawn > .5 ? 0 : .32);
    // where you are
    const s = v.s; let px, ph, pd, tx, th, td, fov, small = tall && view.h < 720, shift = small ? .185 : tall ? .125 : .02;
    if (v.pose === 'ear') { px = s + .2; ph = 1.42; pd = tall ? .66 : .62; tx = s - .1; th = 1.38; td = -.12; fov = tall ? 66 : 50; }
    else if (v.pose === 'low') { px = s; ph = .17; pd = tall ? 1.02 : .92; tx = s; th = .1; td = -.12; fov = tall ? 58 : 46; }
    else if (v.pose === 'push') { px = s; ph = .62; pd = tall ? 1.42 : 1.15; tx = s; th = .02; td = -.05; fov = tall ? 58 : 50; }
    else { px = s; ph = 1.42; pd = small ? 3.5 : tall ? 2.95 : 2.75; tx = s; th = tall ? 1.10 : 1.12; td = 0; fov = tall ? 63 : 50; }
    const w = Math.min(1, Math.abs(v.look)), dir = Math.sign(v.look) || 1, e = w * w * (3 - 2 * w);
    tmpA.set(px + (0) * e, ph + (1.48 - ph) * e, pd + ((tall ? 1.5 : 1.55) - pd) * e);
    tmpB.set(tx + dir * 4.2 * e, th + (1.28 - th) * e, td + ((tall ? .72 : .8) - td) * e); fov += ((tall ? 68 : 54) - fov) * e;
    if (eyeP.x > 1e8) { eyeP.copy(tmpA); eyeT.copy(tmpB); fovNow = fov; } eyeP.lerp(tmpA, k(v.pose === 'stand' ? 6 : 4.2)); eyeT.lerp(tmpB, k(v.pose === 'stand' ? 5 : 4)); fovNow += (fov - fovNow) * k(4);
    const bob = v.still ? 0 : Math.sin(v.time * 1.1) * .006 + (v.step || 0);
    camera.position.copy(bend(eyeP.x, eyeP.y + bob, eyeP.z)); camera.lookAt(bend(eyeT.x, eyeT.y + bob * .7, eyeT.z)); camera.fov = fovNow; shiftNow = shift;
    camera.setViewOffset(view.w, view.h, 0, view.h * shift, view.w, view.h); camera.updateProjectionMatrix();
    frames.visible = eyeP.z < WIDE - .05;
    if (v.ring) { v.ring.forEach((r, i) => U.uRing.value[i].set(r.x, r.y, r.age, r.k)); U.uRingDoor.value = v.ringDoor; }
    envelope.visible = !!v.env; if (v.env) { envMat.uniforms.uOff.value.set(v.env.s, .004, v.env.d); U.uCarry.value.set(v.env.s, v.env.d, 0, 1); } else U.uCarry.value.w = 0;
    robot.visible = v.robot != null; if (v.robot != null) robMat.uniforms.uOff.value.set(v.robot, 0, 1.7);
  }
  // which door, and where on it, is under a point of the screen
  function doorAt(x, y) { const p = new THREE.Vector2(x / view.w * 2 - 1, -(y / view.h * 2 - 1)), ray = new THREE.Raycaster(); ray.setFromCamera(p, camera); const o = ray.ray.origin, d = ray.ray.direction; let last = null; for (let t = 0; t < 40; t += .04) { const X = o.x + d.x * t, Y = o.y + d.y * t, Z = o.z + d.z * t, r = Math.hypot(X, RAD - Z); if (r > RAD + .1) { const s = Math.atan2(X, RAD - Z) * RAD, i = Math.round(s / GAP); if (i >= 0 && i < 7 && Math.abs(s - i * GAP) < .6 && Y > 0 && Y < 2.2) last = { door: i, x: s - i * GAP, y: Y }; break; } } return last; }
  const screen = (s, h, d) => { const q = bend(s, h, d).project(camera); return { x: (q.x + 1) / 2 * view.w, y: (1 - q.y) / 2 * view.h }; };
  return { scene, camera, update, resize, doorAt, screen, drawEnvelope, GAP, U };
};
