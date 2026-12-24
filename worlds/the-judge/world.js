// The lake: light, snow, water, the owl, the falling papers, and two shores.
// Shore 0 is the real one. Shore 1 is what the water shows. Each is drawn on its own layer.
// Plain script: World(THREE, RoundedBoxGeometry, canvas) returns the thing the game drives.
window.World = function (THREE, RoundedBox, canvas) {
'use strict';
THREE.ColorManagement.enabled = false;
const tools = window.Shapes(THREE, RoundedBox), { Kit, dice, rgb } = tools;
const P = window.Places(THREE, tools), L = P.LENGTH, D = 45, CAM_Y = 5;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const wrap = x => ((x % L) + L * 1.5) % L - L / 2;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__keep });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), under = new THREE.PerspectiveCamera();
cam.matrixAutoUpdate = under.matrixAutoUpdate = true;
const LAYER = { common: 0, a: 1, b: 2, top: 3 };

// ---------- noise, shared by every surface
const noise = (() => {
  const n = 256, d = dice(12), a = new Float32Array(n * n), out = new Uint8Array(n * n * 4);
  const layer = (step, amp, seed) => { const m = n / step, g = Array.from({ length: m * m }, d); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / step, fy = y / step, ix = Math.floor(fx), iy = Math.floor(fy); let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (i, j) => g[(j % m) * m + i % m]; a[y * n + x] += amp * ((q(ix, iy) * (1 - u) + q(ix + 1, iy) * u) * (1 - v) + (q(ix, iy + 1) * (1 - u) + q(ix + 1, iy + 1) * u) * v); } };
  const chan = c => { a.fill(0); layer(32, .5); layer(16, .25); layer(8, .13); layer(4, .08); layer(2, .04); let lo = 9, hi = -9; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < n * n; i++) out[i * 4 + c] = (a[i] - lo) / (hi - lo) * 255; };
  chan(0); chan(1); chan(2); for (let i = 0; i < n * n; i++) out[i * 4 + 3] = d() * 255;
  const t = new THREE.DataTexture(out, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();

// ---------- light through the day: 0 afternoon, 1 sundown, 2 deep night, 3 morning
const SKY = [
  { top: '#7ea6c6', mid: '#e3cfcb', low: '#f7cdb4', sun: '#fff3da', glow: '#ffcf9c', lit: '#ffd3a6', lam: 1.05, up: '#8ba6d4', dn: '#6a7296', mist: '#dccfd6', deep: '#0f2b33', sx: -.30, sy: 9.2, star: 0, night: 0 },
  { top: '#54609a', mid: '#e58d84', low: '#ffa869', sun: '#ff8250', glow: '#ff9a5c', lit: '#ffa873', lam: .98, up: '#7a7fb4', dn: '#5a5478', mist: '#d9a3a5', deep: '#1c2438', sx: -.12, sy: 4.4, star: 0, night: .55 },
  { top: '#0c1638', mid: '#1c2f5e', low: '#3a5080', sun: '#dfe9ff', glow: '#6f8fd0', lit: '#9fbaf0', lam: .52, up: '#33508c', dn: '#1d2a52', mist: '#2c4274', deep: '#060d1c', sx: .22, sy: 9.4, star: 1, night: 1 },
  { top: '#a9cbe4', mid: '#e3eaf0', low: '#fdeee2', sun: '#fffaf0', glow: '#ffeeda', lit: '#fff2df', lam: 1.08, up: '#a3bfe2', dn: '#8291b0', mist: '#e8edf3', deep: '#1f4550', sx: -.26, sy: 8.2, star: 0, night: 0 },
];
const U = {
  tNoise: { value: noise }, uTime: { value: 0 }, uScroll: { value: 0 }, uWrap: { value: L },
  uSun: { value: new THREE.Vector3(-.55, .5, .66).normalize() }, uLit: { value: new THREE.Color() }, uUp: { value: new THREE.Color() }, uDn: { value: new THREE.Color() },
  uMist: { value: new THREE.Color() }, uNight: { value: 0 }, uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowOn: { value: 1 }, uBelow: { value: 0 },
  uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() },
  uSunAt: { value: new THREE.Vector2() }, uStar: { value: 0 }, uView: { value: new THREE.Vector4() }, uRes: { value: new THREE.Vector2() }, uShoreInk: { value: 0 }, uFlat: { value: 1 },
};
const KEYC = { uTop: 'top', uMid: 'mid', uLow: 'low', uSunC: 'sun', uGlow: 'glow', uLit: 'lit', uUp: 'up', uDn: 'dn', uMist: 'mist', uDeep: 'deep' };
function light(h) {
  const i = Math.min(2, Math.floor(h)), t = smooth(0, 1, h - i), a = SKY[i], b = SKY[i + 1], mix = (p, q) => p + (q - p) * t;
  for (const k in KEYC) { const x = rgb(a[KEYC[k]]), y = rgb(b[KEYC[k]]); U[k].value.setRGB(mix(x[0], y[0]), mix(x[1], y[1]), mix(x[2], y[2])); }
  U.uLit.value.multiplyScalar(mix(a.lam, b.lam)); U.uStar.value = mix(a.star, b.star); U.uNight.value = mix(a.night, b.night);
  // Between sundown and night the sun goes under and the moon comes up elsewhere.
  let sx = mix(a.sx, b.sx), sy = mix(a.sy, b.sy); if (i === 1) { sx = t < .5 ? a.sx : b.sx; sy = t < .5 ? a.sy - t * 26 : b.sy - (1 - t) * 24; } if (i === 2) { sx = t < .5 ? a.sx : b.sx; sy = t < .5 ? a.sy + t * 14 : b.sy - (1 - t) * 14; }
  U.uSunAt.value.set(sx, sy); world.hour = h;
}

// ---------- the one surface shader
const VERT = `
attribute vec3 color; attribute vec2 aux; varying vec3 vC, vN, vW; varying vec2 vA; varying vec4 vS;
uniform float uScroll, uWrap; uniform mat4 uShadowM;
#ifdef SCATTER
attribute vec4 spot; attribute vec2 turn;
#endif
void main(){ vC=color; vA=aux; vec4 w; vec3 n;
#ifdef SCATTER
  float c=cos(turn.x), s=sin(turn.x); mat3 r=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  vec3 q=r*(position*spot.w); q.y*=turn.y; w=vec4(q+spot.xyz,1.); w.x=mod(w.x-uScroll+uWrap*.5-q.x,uWrap)-uWrap*.5+q.x; n=r*normal;
#else
  w=modelMatrix*vec4(position,1.); n=mat3(modelMatrix)*normal;
#endif
  vW=w.xyz; vN=n; vS=uShadowM*vec4(w.xyz+normalize(n)*.05,1.); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = `
precision highp float; varying vec3 vC, vN, vW; varying vec2 vA; varying vec4 vS;
uniform sampler2D tNoise, uShadow; uniform vec3 uSun,uLit,uUp,uDn,uMist; uniform float uNight,uScroll,uInk,uShadowOn,uTime;
float shade(){ if(uShadowOn<.5) return 1.; vec3 p=vS.xyz/vS.w*.5+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.) return 1.;
  float s=0.; vec2 o=vec2(1.1/1024.); float z=p.z-.0022; float a=texture2D(tNoise,gl_FragCoord.xy/256.).a*6.28; mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));
  s+=step(z,texture2D(uShadow,p.xy).r); s+=step(z,texture2D(uShadow,p.xy+r*vec2(o.x,0.)).r); s+=step(z,texture2D(uShadow,p.xy-r*vec2(o.x,0.)).r); s+=step(z,texture2D(uShadow,p.xy+r*vec2(0.,o.y)).r); s+=step(z,texture2D(uShadow,p.xy-r*vec2(0.,o.y)).r); return s*.2; }
void main(){
  if(vW.y<-.04) discard;
  vec3 at=vec3(vW.x+uScroll,vW.yz); vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  vec4 n1=texture2D(tNoise,(at.xy+at.zz*.7)*.045), n2=texture2D(tNoise,(at.xz+at.yy*.6)*.21);
  if(uInk<1.&&n1.g*.6+n2.g*.4>uInk*1.05) discard;
  vec3 alb=vC;
  vec3 snowC=vec3(.95,.965,1.);
#ifdef LAND
  float rock=smoothstep(.80,.62,N.y+(n2.r-.5)*.22+(n1.r-.5)*.2);
  vec3 stone=mix(vec3(.36,.36,.42),vec3(.52,.49,.50),n2.g); stone*=.75+.5*texture2D(tNoise,at.xy*vec2(.09,.5)).b;
  N=normalize(N+vec3((n2.b-.5)*.32,0.,(n1.b-.5)*.5));
  float grass=smoothstep(.66,.8,n1.g+n2.r*.18-smoothstep(1.,3.,vW.y)*.25)*.75; vec3 dry=vec3(.66,.55,.38);
  alb=mix(mix(snowC,dry,grass),stone,rock);
  float wet=smoothstep(.34,.02,vW.y+(n2.g-.5)*.22); alb=mix(alb,vec3(.13,.15,.19),wet*.9);
#else
  alb*=.86+.28*n2.r;
  float sn=smoothstep(.0,.14,N.y*.9+(n2.g-.5)*.7-1.12+vA.x*.92)*step(.001,vA.x); alb=mix(alb,snowC,sn);
#endif
  float d=smoothstep(-.12,.62,dot(N,uSun))*shade();
  vec3 amb=mix(uDn,uUp,N.y*.5+.5);
  vec3 c=alb*(amb*.86+uLit*d*.60); c=mix(c,1.-exp(-c*1.55),.55);
  c+=vA.y*mix(vec3(0.),vec3(1.,.74,.36),uNight)*(.75+.25*vA.y);
  float far=smoothstep(-5.,-34.,vW.z); c=mix(c,uMist,far*.82);
  c=mix(c,uMist,smoothstep(2.2,0.,vW.y)*smoothstep(-6.,-16.,vW.z)*.5);
  gl_FragColor=vec4(c,1.);
}`;
const surface = (defs = {}, side = THREE.FrontSide) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uInk: { value: 1 } }, defines: defs, side });

// ---------- shadows: one small map, drawn from the sun
const SH = 1024, shRT = new THREE.WebGLRenderTarget(SH, SH, { depthTexture: new THREE.DepthTexture(SH, SH), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const shCam = new THREE.OrthographicCamera(-10, 10, 10, -10, 1, 90);
const depthM = new THREE.ShaderMaterial({ vertexShader: 'void main(){ vec4 w=modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: THREE.DoubleSide });
U.uShadow.value = shRT.depthTexture;

// ---------- land
const nz = (() => { const d = dice(99), a = Array.from({ length: 12 }, () => [1 + Math.floor(d() * 9), d() * .5 + .1, d() * 6.28]); return (x, z) => { let s = 0; for (const [k, w, p] of a) s += Math.sin(x / L * 6.2832 * k * 2 + p + z * w); return s / 12; }; })();
function ground(x, z) {
  x = wrap(x);
  let h = -1.1 + 1.5 * smooth(1.1, -1.2, z + nz(x, 3) * 1.4) + 1.1 * smooth(-1.5, -7, z) + nz(x, z) * .5 * smooth(-1, -5, z);
  const hill = 5.2 + nz(x * 1, 40) * 6; h += Math.max(1, hill) * smooth(-9, -24, z) + nz(x + 30, z * .7) * 2.6 * smooth(-10, -20, z);
  for (const [cx, cz, hw, hd, y] of P.LEDGES) {
    const dx = Math.max(0, Math.abs(wrap(x - cx)) - hw), dz = Math.max(0, Math.abs(z - cz) - hd), d = Math.hypot(dx, dz * (z > cz ? 1.25 : .9));
    if (d < 2.6) h += (y - h) * (1 - smooth(0, z > cz ? 1.5 : 2.6, d));
  }
  const sx = Math.abs(wrap(x - P.SITE.steps)); if (sx < 2.2 && z > -5 && z < 1.2) h += (clamp(3.1 * (.3 - z) / 4.9, -1, 3.1) - .28 - h) * (1 - smooth(1.2, 2.2, sx));
  const bx = Math.abs(wrap(x - P.SITE.bridge)); if (bx < 8) { const wd = 4.1 + (z < -8 ? -(-8 - z) * .16 : 0); if (wd > 0) h += (-1.2 - h) * (1 - smooth(wd - .5, wd + 2.2, bx)) * smooth(-30, -24, z); if (z < -2.2 && z > -6.4 && bx > 4 && bx < 7) h = Math.max(h, 2.2 - (bx - 4.4) * .3); }
  return h;
}
const root = [new THREE.Group(), new THREE.Group()]; root[0].name = 'shore'; root[1].name = 'water'; scene.add(...root);
const landM = [surface({ LAND: 1 }), surface({ LAND: 1 })], movers = []; // things that ride with the pull of the shore
{
  const CH = 12, w = L / CH, nx = 34, zs = []; for (let i = 0; i <= 46; i++) zs.push(1.4 - 36 * Math.pow(i / 46, 1.55));
  for (let c = 0; c < CH; c++) {
    const pos = [], idx = [], nor = [], x0 = (c - .5) * w;
    for (const z of zs) for (let i = 0; i <= nx; i++) { const x = i / nx * w, X = x0 + x, y = ground(X, z), e = .12; pos.push(x - w / 2, y, z); const a = ground(X - e, z) - ground(X + e, z), b = ground(X, z - e) - ground(X, z + e), l = Math.hypot(a, 2 * e, b); nor.push(a / l, 2 * e / l, b / l); }
    for (let r = 0; r < zs.length - 1; r++) for (let i = 0; i < nx; i++) { const a = r * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeBoundingSphere();
    for (const s of [0, 1]) { const m = new THREE.Mesh(g, landM[s]); m.layers.set(1 + s); root[s].add(m); movers.push({ o: m, x: x0 + w / 2 }); }
  }
}
// ---------- forest, reeds, stones: the same on both shores
const scatM = [surface({ SCATTER: 1 }), surface({ SCATTER: 1 })], reedM = [surface({ SCATTER: 1 }, THREE.DoubleSide), surface({ SCATTER: 1 }, THREE.DoubleSide)];
function scatter(geo, spots, mats) {
  const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'color', 'aux']) g.setAttribute(k, geo.attributes[k]);
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(s => s.slice(0, 4))), 4)); g.setAttribute('turn', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(s => s.slice(4))), 2)); g.instanceCount = spots.length;
  for (const s of [0, 1]) { const m = new THREE.Mesh(g, mats[s]); m.frustumCulled = false; m.layers.set(1 + s); m.userData.scatter = true; root[s].add(m); }
}
{
  const d = dice(4), k = new Kit(), dark = '#22443f';
  k.cyl(.1, .07, .8, '#4a3a35', { y: -.2, n: 6, snow: 0 });
  for (let t = 0; t < 5; t++) { // drooping skirts of needles, each with a ragged hem
    const r = .92 - t * .17, h = .95 - t * .06, g = new THREE.ConeGeometry(r, h, 13, 3, true), A = g.attributes.position; for (let i = 0; i < A.count; i++) if (A.getY(i) < -h * .3) { const a = Math.atan2(A.getZ(i), A.getX(i)), q = 1 + .16 * Math.sin(a * 5 + t * 2); A.setXYZ(i, A.getX(i) * q, A.getY(i) - (q - 1) * .7, A.getZ(i) * q); }
    g.computeVertexNormals(); const at = k.c.length; k.add(g, dark, { y: .85 + t * .56, snow: 0 });
    // Snow lies in clumps on the outer half of each skirt and leaves the inside dark.
    const N = k.p.length / 3; for (let v = at / 3; v < N; v++) { const x = k.p[v * 3], z = k.p[v * 3 + 2], rr = Math.hypot(x, z) / r, a = Math.atan2(z, x), q = smooth(.42, .8, rr) * smooth(-.35, .45, Math.sin(a * 4 + t * 1.9) + .35 * Math.sin(a * 7 + t)); for (let e = 0; e < 3; e++) k.c[v * 3 + e] += ([.93, .95, 1][e] - k.c[v * 3 + e]) * q * .95; }
  }
  const pines = [];
  for (let i = 0; i < 2600 && pines.length < 430; i++) {
    const z = -8.5 - Math.pow(d(), .8) * 20, x = d() * L, h = ground(x, z); if (h < .9 || d() > .35 + smooth(-9, -15, z) * .65) continue;
    if (P.LEDGES.some(e => Math.abs(wrap(x - e[0])) < e[2] + .9 && Math.abs(z - e[1]) < e[3] + 1)) continue;
    if (Math.abs(wrap(x - P.SITE.cypress)) < 6 && z > -13) continue; if (Math.abs(wrap(x - P.SITE.mill)) < 5 && z > -12) continue; if (Math.abs(wrap(x - P.SITE.goats)) < 5 && z > -9) continue;
    const e = .12, s = Math.hypot(ground(x - e, z) - ground(x + e, z), ground(x, z - e) - ground(x, z + e)) / (2 * e); if (s > 1.3) continue;
    pines.push([x, h - .1, z, .75 + d() * .65, d() * 6.28, .9 + d() * .45]);
  }
  scatter(k.build(), pines, scatM);
  const r = new Kit(); for (let i = 0; i < 7; i++) { const x = (d() - .5) * .5, l = .5 + d() * .6, b = (d() - .5) * .3, z = (d() - .5) * .3; r.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([x - .014, 0, z, x + .014, 0, z, x + b, l, z], 3)).setAttribute('normal', new THREE.Float32BufferAttribute([0, .3, 1, 0, .3, 1, 0, .3, 1], 3)), i % 2 ? '#8a6d45' : '#6f5738', { snow: 0 }); if (i % 4 === 0) r.limb([[x + b * .92, l * .92, z], [x + b * 1.05, l * 1.12, z]], .022, '#5a3d2b', { n: 5, s: 1, snow: .5 }); }
  const reeds = []; for (let i = 0; i < 3000 && reeds.length < 260; i++) { const x = d() * L, z = .8 - d() * 2.4; if (nz(x * 3, 9) < -.05) continue; const h = ground(x, z); if (h > .3 || h < -.5 || Math.abs(wrap(x - P.SITE.steps)) < 2 || Math.abs(wrap(x - P.SITE.bridge)) < 5 || Math.abs(wrap(x - P.SITE.boats)) < 5.2 || Math.abs(wrap(x - P.SITE.goats)) < 3.4 || Math.abs(wrap(x - P.SITE.ship)) < 5) continue; reeds.push([x, Math.max(-.05, h), z, .7 + d() * .8, d() * 6.28, 1]); }
  scatter(r.build(), reeds, reedM);
  const b = new Kit(), g = new THREE.IcosahedronGeometry(1, 2), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), q = 1 + .16 * Math.sin(x * 3 + y * 2) + .1 * Math.sin(z * 5); A.setXYZ(i, x * q, y * q * .62, z * q); } g.computeVertexNormals(); b.add(g, '#5e6070', { snow: .62 });
  const rocks = []; for (let i = 0; i < 1500 && rocks.length < 230; i++) { const x = d() * L, z = 1.2 - d() * 3.2; if (Math.abs(wrap(x - P.SITE.steps)) < 1.8 || Math.abs(wrap(x - P.SITE.boats)) < 5 || Math.abs(wrap(x - P.SITE.ship)) < 5.5 || Math.abs(wrap(x - P.SITE.goats)) < 3.2 || Math.abs(wrap(x - P.SITE.bridge)) < 3.6) continue; const s = .12 + Math.pow(d(), 3) * .75; rocks.push([x, Math.max(-.12, ground(x, z)) + s * .15, z, s, d() * 6.28, .8 + d() * .5]); }
  scatter(b.build(), rocks, scatM);
}

// ---------- the things people ask about
const parts = [{}, {}];
function build(s, id, facts) {
  const r = P.B[id](facts, (x, z) => ground(x + P.SITE[id], z)), g = new THREE.Group(), mat = surface({}, THREE.DoubleSide), ticks = [];
  const put = kit => { const m = new THREE.Mesh(kit.build(), mat); m.layers.set(1 + s); m.userData.part = id; return m; };
  if (r.still && r.still.p.length) g.add(put(r.still));
  for (const v of r.moving || []) { const q = new THREE.Group(), m = put(v.kit); q.add(m); q.position.set(...v.at); if (v.turn) m.rotation.y = v.turn; g.add(q); ticks.push([q, v.tick]); }
  return { g, mat, ticks, id };
}
const drop = p => { p.g.parent && p.g.parent.remove(p.g); p.g.traverse(o => o.geometry && o.geometry.dispose()); p.mat.dispose(); };
const partOf = id => id.split('.')[0], ids = Object.keys(P.SITE);
const keyOf = (id, f) => ids && JSON.stringify(Object.keys(f).filter(k => partOf(k) === id).map(k => f[k]));
// Set what a shore shows. Only the things whose facts changed are rebuilt; they soak in like ink.
function show(s, facts, quick) {
  const changed = [];
  for (const id of ids) {
    const key = keyOf(id, facts), old = parts[s][id]; if (old && old.key === key) continue;
    const p = build(s, id, facts); p.key = key; p.born = quick ? -99 : world.time; p.empty = !p.g.children.length;
    if (old) { if (quick || old.empty) drop(old); else { old.dying = world.time; leaving.push(old); } }
    parts[s][id] = p; root[s].add(p.g); p.g.position.x = wrap(P.SITE[id] - U.uScroll.value); changed.push(id);
  }
  return changed;
}
const leaving = [];

// ---------- the owl
const owl = new THREE.Group(), head = new THREE.Group(), lids = []; let owlGeo, headGeo;
{
  const k = new Kit(), W = '#f3f0ea', m = surface();
  k.limb([[0, -1.2, 0], [0, .62, 0]], t => .3 - .02 * t, '#4d3d38', { n: 12, s: 4, snow: 0, cap: 2 }); k.cyl(.33, .3, .1, '#5d4b44', { y: .58, n: 14, snow: 1 });
  k.lathe([[0, 0], [.2, .02], [.42, .16], [.56, .42], [.6, .74], [.55, 1.08], [.43, 1.36], [.3, 1.55], [0, 1.62]], W, { y: .72, n: 24, sz: .88, snow: 0 });
  for (const s of [-1, 1]) { // folded wings
    const g = new THREE.SphereGeometry(1, 16, 14), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const y = A.getY(i); A.setX(i, A.getX(i) * (.9 - .35 * Math.max(0, -y))); A.setZ(i, A.getZ(i) * (1 + .2 * y) - Math.max(0, -y) * .25); } g.computeVertexNormals();
    k.add(g, '#e6e3e2', { x: s * .47, y: 1.4, z: -.08, sx: .2, sy: .72, sz: .43, rz: s * .1, snow: 0 });
    for (let i = 0; i < 3; i++) k.ball(.1, W, { x: s * (.14 + .1), y: .72, z: .12 + i * .09, sx: .6, sy: .7, n: 8, snow: 0 });
  }
  k.limb([[0, .95, -.3], [0, .42, -.48]], t => .2 - .04 * t, W, { n: 10, s: 3, snow: 0 });
  // dark flecks down the breast and wings
  const d = dice(8); for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const a = (i + (r % 2) * .5 - 4.2) * .3, y = 1.0 + r * .115, q = [.555, .592, .60, .592, .57, .545, .51, .47, .42][r]; if (d() < .22) continue; k.ball(.036, '#5a5458', { x: Math.sin(a) * q, y, z: Math.cos(a) * q * .885, ry: a, sx: 1.5, sy: .5, sz: .3, n: 6, snow: 0 }); }
  owlGeo = k.build(); owl.add(new THREE.Mesh(owlGeo, m));
  const h = new Kit();
  h.ball(.44, W, { y: .28, sx: 1.12, sy: .94, sz: .95, n: 26, snow: 0 });
  for (const s of [-1, 1]) { h.ball(.235, '#ffffff', { x: s * .175, y: .27, z: .27, sz: .62, ry: s * .3, n: 18, snow: 0 }); h.ball(.103, '#1d1b20', { x: s * .165, y: .3, z: .378, sz: .5, ry: s * .22, n: 16, snow: 0 }); h.ball(.086, '#f7b71d', { x: s * .165, y: .3, z: .4, sz: .5, ry: s * .22, n: 16, snow: 0 }); h.ball(.046, '#0b0a0d', { x: s * .163, y: .3, z: .432, sz: .5, n: 12, snow: 0 }); h.ball(.014, '#ffffff', { x: s * .163 - .022, y: .325, z: .458, n: 6, snow: 0 }); }
  h.limb([[0, .235, .4], [0, .16, .49], [0, .07, .465]], t => .052 * (1 - t * .72), '#26242b', { n: 9, s: 6, snow: 0 });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .28 + (r % 2) * .1, e = .95 + r * .2; h.ball(.024, '#6b6468', { x: Math.sin(a) * Math.cos(e) * .5, y: .28 + Math.sin(e) * .415, z: Math.cos(a) * Math.cos(e) * .425, sx: 1.6, sy: .6, sz: .6, n: 5, snow: 0 }); }
  headGeo = h.build(); head.add(new THREE.Mesh(headGeo, m));
  for (const s of [-1, 1]) { const l = new Kit(); l.add(new THREE.SphereGeometry(.112, 14, 8, 0, 6.2832, 0, 1.55), '#dcd8d8', { sz: .72, snow: 0 }); const o = new THREE.Mesh(l.build(), m); o.position.set(s * .165, .3, .375); lids.push(o); head.add(o); }
  head.position.y = 2.18; owl.add(head); scene.add(owl);
  owl.traverse(o => { o.frustumCulled = false; });
}
// After dark the same owl, many times over, all moving their heads as one.
const flock = new THREE.Group(); let flockHeads;
{
  const d = dice(31), spots = []; for (let i = 0; i < 400 && spots.length < 46; i++) { const z = 3 + d() * 15, x = (d() - .5) * 44; if (spots.some(s => Math.hypot(s[0] - x, (s[2] - z) * .5) < 2.2)) continue; spots.push([x, -.25 - d() * .5, z, 1, 0, 1]); }
  const m = surface({ SCATTER: 1, STILL: 1 }); m.vertexShader = m.vertexShader.replace('w.x=mod(w.x-uScroll+uWrap*.5-q.x,uWrap)-uWrap*.5+q.x;', '').replace('void main(){', 'uniform vec3 uHead; void main(){').replace('vec3 q=r*(position*spot.w);', `vec3 pp=position; vec3 nn=normal; if(turn.y>1.5){ float a=uHead.x,b=uHead.y; nn=vec3(nn.x,cos(b)*nn.y-sin(b)*nn.z,sin(b)*nn.y+cos(b)*nn.z); pp=vec3(pp.x,cos(b)*pp.y-sin(b)*pp.z,sin(b)*pp.y+cos(b)*pp.z); pp=vec3(cos(a)*pp.x+sin(a)*pp.z,pp.y,-sin(a)*pp.x+cos(a)*pp.z); nn=vec3(cos(a)*nn.x+sin(a)*nn.z,nn.y,-sin(a)*nn.x+cos(a)*nn.z); pp.y+=2.18; } vec3 q=pp;`).replace('q.y*=turn.y;', 'q.y-=(1.-uHead.z)*4.5*(1.+spot.z*.05);').replace('n=r*normal;', 'n=nn;');
  flockHeads = m.uniforms.uHead = { value: new THREE.Vector3(0, 0, 0) };
  for (const [geo, t] of [[owlGeo, 1], [headGeo, 2]]) { const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'color', 'aux']) g.setAttribute(k, geo.attributes[k]); g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(s => s.slice(0, 4))), 4)); g.setAttribute('turn', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(() => [0, t])), 2)); g.instanceCount = spots.length; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.scatter = true; flock.add(o); }
  flock.visible = false; scene.add(flock);
}

// ---------- sky and water share one description of the sky
const SKYF = `
uniform sampler2D tNoise; uniform vec3 uTop,uMid,uLow,uSunC,uGlow,uMist; uniform vec2 uSunAt; uniform float uStar,uTime,uScroll,uNight; uniform vec4 uView;
vec3 sky(vec2 p, float land, float stars){ // p in world units, y up from the waterline
  float h=max(0.,p.y)/13.; vec3 c=mix(uLow,uMid,smoothstep(.12,.62,h)); c=mix(c,uTop,smoothstep(.45,1.15,h));
  float cl=texture2D(tNoise,vec2((p.x+uScroll*.08+uTime*.05)*.010,p.y*.055)).r*.7+texture2D(tNoise,vec2((p.x+uScroll*.08)*.03,p.y*.11)).g*.3; c=mix(c,mix(uMid,uGlow,.45),smoothstep(.5,.85,cl)*.5);
  vec2 s=vec2(uSunAt.x*uView.x,uSunAt.y); float r=length(p-s); vec3 gl=uGlow*(.50*exp(-r*.42)+.22*exp(-r*.13)); c=1.-(1.-min(c,vec3(1.)))*(1.-gl); c=mix(c,uSunC,smoothstep(.98,.92,r)*step(.0,s.y+1.)*stars);
  if(stars>.5&&uStar>.01){ vec2 q=(p+vec2(uScroll*.03,0.))*2.2, i=floor(q); vec4 n=texture2D(tNoise,(i+.5)/256.); float t=smoothstep(.09,.0,length(fract(q)-.5-(n.rg-.5)*.6))*step(.90,n.a)*(.55+.45*sin(uTime*2.+n.a*90.)); c+=t*uStar*vec3(.9,.95,1.)*smoothstep(1.,5.,p.y); }
  if(land>.0){ for(int i=0;i<3;i++){ float f=float(i), par=.10+.10*f, x=(p.x+uScroll*par)*(.020+.011*f)+f*.37; float r1=texture2D(tNoise,vec2(x*.8,.13+f*.21)).r, r2=texture2D(tNoise,vec2(x*4.,.4+f*.2)).g;
    float top=(7.6-f*1.9)+(r1-.45)*(8.-f*1.6)+(r2-.5)*(1.1); float e=smoothstep(top+.06,top-.06,p.y); vec3 m=mix(uMist,uTop,.42-.02*f); float sn=smoothstep(.4,.75,r2+(p.y-top)*.16+.16)*(1.-.3*f); m=mix(m*(.93-.08*f),mix(uMist,vec3(1.),.35)*(1.-.55*uNight),sn*.55); m=mix(m,uMist,smoothstep(5.,0.,p.y)*.9); c=mix(c,m,e*land); } }
  return c; }`;
const full = new THREE.PlaneGeometry(2, 2), UV = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,.9999,1.); }';
const skyM = new THREE.Mesh(full, new THREE.ShaderMaterial({ uniforms: U, depthWrite: false, depthTest: false, vertexShader: UV, fragmentShader: `precision highp float; varying vec2 vU; ${SKYF} void main(){ vec2 p=vec2((vU.x-.5)*uView.x+uView.z,uView.w+(vU.y)*uView.y); gl_FragColor=vec4(sky(p,1.,1.),1.); }` }));
skyM.frustumCulled = false; skyM.renderOrder = -10; skyM.layers.set(LAYER.top); scene.add(skyM);

const reflRT = new THREE.WebGLRenderTarget(4, 4, { samples: 2 });
const rings = Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, -99, 0));
const waterU = { ...U, tR: { value: reflRT.texture }, uWind: { value: .6 }, uRing: { value: rings } };
const water = new THREE.Mesh(new THREE.PlaneGeometry(160, 72).rotateX(-Math.PI / 2).translate(0, 0, 8), new THREE.ShaderMaterial({ uniforms: waterU, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `precision highp float; varying vec3 vW; ${SKYF}
  uniform sampler2D tR; uniform vec2 uRes; uniform vec3 uDeep; uniform float uWind,uShoreInk,uFlat; uniform vec4 uRing[5];
  void main(){ vec2 uv=gl_FragCoord.xy/uRes; vec2 q=vec2(vW.x+uScroll*uFlat,vW.z);
    float near=smoothstep(-2.,40.,vW.z);
    vec4 a=texture2D(tNoise,q*vec2(.018,.085)+vec2(uTime*.006,uTime*.013)), b=texture2D(tNoise,q*vec2(.05,.24)+vec2(-uTime*.011,uTime*.02));
    vec2 w=vec2((a.r-.5)*.6+(b.g-.5)*.5,(a.g-.5)*.9+(b.r-.5)*.8); float amp=(.004+.05*uWind);
    vec2 off=w*amp*vec2(.35,1.)*(.35+.65*smoothstep(0.,7.,vW.z+2.));
    float ringLight=0.; for(int i=0;i<5;i++){ float age=uTime-uRing[i].z; if(age>0.&&age<7.){ float d=length(vec2(vW.x-(uRing[i].x-uScroll*uFlat),(vW.z-uRing[i].y)*1.)); float r=age*2.1, e=exp(-abs(d-r)*1.7)*exp(-age*.62)*uRing[i].w; float s=sin((d-r)*6.); off.y+=s*e*.03; ringLight+=s*e*.35; } }
    vec2 ru=vec2(uv.x,1.-uv.y)+vec2(off.x,-off.y);
    float bl=uWind*.012; vec4 r=vec4(0.); r+=texture2D(tR,ru)*.34; r+=texture2D(tR,ru+vec2(0.,bl))*.2; r+=texture2D(tR,ru-vec2(0.,bl))*.2; r+=texture2D(tR,ru+vec2(0.,bl*2.4))*.13; r+=texture2D(tR,ru-vec2(0.,bl*2.4))*.13;
    vec2 p=vec2((uv.x-.5+off.x)*uView.x+uView.z,-(uView.w+(uv.y+off.y)*uView.y)); vec3 s=sky(p,uShoreInk,0.)*mix(vec3(.62,.82,.92),vec3(1.),uNight*.5);
    vec2 sp=vec2(uSunAt.x*uView.x,uSunAt.y);
    vec3 c=mix(s,r.rgb/max(r.a,.001),r.a);
    float depth=smoothstep(0.,14.,p.y); c=mix(c,uDeep,mix(.50+.34*depth,.14+.2*depth,r.a)); 
    float dash=smoothstep(.62,.72,b.b+.25*a.b-.12)*uWind; c+=uGlow*dash*.10*exp(-abs(p.x-sp.x)*.22)*2.; c=mix(c,uMist,dash*.10);
    float col=exp(-abs(p.x-sp.x+off.x*30.)*1.1)*smoothstep(.40,.72,b.b*.6+a.b*.55)*(1.-r.a*.85)*(.25+.75*uWind)*step(0.,sp.y+1.); c+=uSunC*col*mix(.55,.4,uNight)*smoothstep(18.,2.,p.y);
    c+=ringLight*mix(uMist,vec3(1.),.4);
    float edge=smoothstep(.0,.35,texture2D(tNoise,q*.16).r-.38+(-vW.z-1.4)*.0); 
    gl_FragColor=vec4(c,1.); }` }));
water.layers.set(LAYER.top); water.frustumCulled = false; scene.add(water);
// Rings are placed at a spot on the shore, so they travel with it.
let ringAt = 0; const ring = (x, z, w = 1) => { rings[ringAt].set(x + U.uScroll.value, z, world.time, w); ringAt = (ringAt + 1) % 5; };

// ---------- the night's papers: one for every answer the judge reads
let papers = null;
const paperU = { ...U, uGo: { value: 0 }, uHalf: { value: 8 } };
function letterFall(list) { // list: [{x, let}] in the order they are read
  if (papers) { scene.remove(papers); papers.geometry.dispose(); }
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(.34, .5, 1, 3), n = list.length, A = new Float32Array(n * 4), d = dice(77); g.index = b.index; g.setAttribute('position', b.attributes.position);
  list.forEach((p, i) => { A[i * 4] = p.x + (d() - .5) * 9; A[i * 4 + 1] = i / n; A[i * 4 + 2] = p.let ? 1 : 0; A[i * 4 + 3] = d(); });
  g.setAttribute('it', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
  papers = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: paperU, side: THREE.DoubleSide, vertexShader: `attribute vec4 it; uniform float uGo,uScroll,uWrap,uTime; varying vec3 vC; varying float vIn; uniform vec3 uUp,uLit;
    mat3 rot(float a,float b){ return mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b)); }
    void main(){ float k=it.w, t=(uGo*1.05-it.y)*24.-k*.5; vIn=it.z; float z=1.5+k*13.; vec3 c; float a=k*40.+t*(2.+k*3.), b=k*17.+t*3.; float s=1.;
      if(t<0.||t>2.2){ gl_Position=vec4(2.,2.,2.,1.); return; }
      float x=mod(it.x-uScroll+uWrap*.5,uWrap)-uWrap*.5;
      if(it.z>.5){ float u=min(t/1.5,1.); c=vec3(x+sin(t*3.+k*9.)*.5*(1.-u),mix(14.,0.02,u*u*(3.-2.*u)),2.+k*1.5); a=mix(a,0.,u); b=mix(b,1.35,u); s=1.9*(1.-smoothstep(1.5,2.2,t)); }
      else { float u=min(t,1.), v=max(0.,t-1.); c=vec3(x+sin(t*4.+k*20.)*.6+v*v*22.,mix(14.,2.4+k*4.,u*(2.-u))+v*v*11.,z-4.); s=1.-smoothstep(1.7,2.2,t)*.6; }
      vec3 p=rot(a,b)*(position*s*(.9+k*.4)); p.z+=.0; float l=abs((rot(a,b)*vec3(0.,0.,1.)).z)*.5+.5; vC=mix(uUp*1.5+uLit*.35,vec3(1.,.8,.45)*1.15,it.z)*l; gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.); }`,
    fragmentShader: 'precision highp float; varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }' }));
  papers.frustumCulled = false; papers.layers.set(LAYER.top); scene.add(papers);
}
// ---------- a little real snow, always
const flakes = (() => { const n = 260, d = dice(2), a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = d(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uPx: { value: 1 } }, transparent: true, depthWrite: false, vertexShader: 'uniform float uTime,uScroll,uPx; uniform vec4 uView; varying float vF; void main(){ vec3 p=position; float s=.35+p.z*.5; float x=(fract(p.x+sin(uTime*.3+p.y*40.)*.01-uScroll*.02*s+uTime*.004)-.5)*uView.x*1.5+uView.z, y=(1.-fract(p.y+uTime*.03*s))*16.; vF=smoothstep(0.,1.5,y); gl_Position=projectionMatrix*viewMatrix*vec4(x,y,p.z*22.-4.,1.); gl_PointSize=uPx*(1.6+p.z*2.6); }', fragmentShader: 'precision highp float; varying float vF; uniform vec3 uMist; void main(){ float a=smoothstep(.5,.15,length(gl_PointCoord-.5)); gl_FragColor=vec4(mix(uMist,vec3(1.),.75),a*.8*vF); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.layers.set(LAYER.top); scene.add(o); return o; })();

// ---------- the view. A lens that shifts instead of tilting, so uprights stay upright and the waterline is a mirror line.
const world = {
  THREE, P, L, U, scene, renderer, hour: 0, time: 0, scroll: 0, waterline: .47, width: 11, shiftX: 0, lift: 0, turn: 0, wind: .6, night: 0,
  look: { yaw: 0, pitch: 0, blink: 0 }, owlAt: [-3.7, 6], owlSize: 1.3, owlUp: 1, flockUp: 0, shoreInk: 0, light, show, ring, letterFall, parts, ground, partSite: id => P.SITE[id], wrap,
  fall(v) { paperU.uGo.value = v; }, quality: 1,
};
let vw = 1, vh = 1;
function size(w, h, ratio) { vw = w; vh = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); const b = renderer.getDrawingBufferSize(new THREE.Vector2()); U.uRes.value.copy(b); reflRT.setSize(Math.round(b.x * .8), Math.round(b.y * .8)); flakes.material.uniforms.uPx.value = ratio * Math.max(1, h / 700); }
function lens(c, sign) {
  const near = 4, W = world.width, H = W * vh / vw, s = Math.max(.02, Math.abs(Math.cos(world.turn * Math.PI))), top = world.waterline * H / s, bot = top - H / s, k = near / D, cx = -world.shiftX * W;
  world.H = H; world.yTop = top; U.uView.value.set(W, H / s, cx, bot);
  const cy = CAM_Y * sign, t = sign > 0 ? top : -bot, b = sign > 0 ? bot : -top;
  c.position.set(cx, cy, D); c.updateMatrixWorld(true);
  c.projectionMatrix.makePerspective(-W / 2 * k, W / 2 * k, (t - cy) * k, (b - cy) * k, near, 140, renderer.coordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
}
cam.updateProjectionMatrix = under.updateProjectionMatrix = () => {};
function drawShadow(layer) {
  const W = world.width, half = Math.min(W * .62 + 3, 17), t = new THREE.Vector3(-world.shiftX * W - 1, 4, -4);
  shCam.left = -half; shCam.right = half; shCam.top = 11; shCam.bottom = -9; shCam.near = 1; shCam.far = 80; shCam.position.copy(t).addScaledVector(U.uSun.value, 40); shCam.lookAt(t); shCam.updateProjectionMatrix(); shCam.updateMatrixWorld(true);
  U.uShadowM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
  shCam.layers.disableAll(); shCam.layers.enable(layer);
  const hid = []; root[layer - 1].children.forEach(o => { if (o.userData.scatter && o.visible) { o.visible = false; hid.push(o); } });
  scene.overrideMaterial = depthM; renderer.setRenderTarget(shRT); renderer.clear(); renderer.render(scene, shCam); scene.overrideMaterial = null; hid.forEach(o => o.visible = true);
}
function draw() {
  const flipped = world.turn > .5, X = flipped ? 2 : 1, Y = flipped ? 1 : 2; // which shore is above the water
  const s = U.uScroll.value = world.scroll, t = U.uTime.value = world.time;
  for (const m of movers) m.o.position.x = wrap(m.x - s);
  for (const i of [0, 1]) for (const id of ids) { const p = parts[i][id]; if (!p) continue; const x = wrap(P.SITE[id] - s); p.g.position.x = x; p.g.visible = Math.abs(x + world.shiftX * world.width) < world.width / 2 + 7.5; const age = (t - p.born) / 1.6; p.mat.uniforms.uInk.value = clamp(age, 0, 1); if (p.g.visible) for (const [q, f] of p.ticks) f(q, t); }
  for (let i = leaving.length - 1; i >= 0; i--) { const p = leaving[i], a = (t - p.dying) / .8; p.g.position.x = wrap(P.SITE[p.id] - s); p.mat.uniforms.uInk.value = 1 - a; if (a >= 1) { drop(p); leaving.splice(i, 1); } }
  const ink = world.shoreInk; for (const m of [landM[1], scatM[1], reedM[1]]) m.uniforms.uInk.value = ink; U.uShoreInk.value = flipped ? 1 : ink; root[1].visible = ink > .001 || flipped;
  waterU.uWind.value = world.wind;
  owl.position.set(world.owlAt[0] - world.shiftX * world.width, -.35 - (1 - world.owlUp) * 6, world.owlAt[1]); owl.scale.setScalar(world.owlSize); owl.rotation.y = .16; owl.visible = world.owlUp > .01;
  head.rotation.set(world.look.pitch, world.look.yaw, world.look.tilt || 0, 'YXZ'); lids.forEach(l => { l.rotation.x = -.95 + world.look.blink * 1.75; });
  flock.visible = world.flockUp > .001; flockHeads.value.set(world.look.yaw, world.look.pitch, world.flockUp);
  if (papers) papers.visible = world.night > 0;
  lens(cam, 1); lens(under, -1);
  U.uShadowOn.value = 1;
  // what the water shows
  if (Y === 1 || ink > .001) { drawShadow(Y); }
  renderer.setRenderTarget(reflRT); renderer.setClearColor(0, 0); renderer.clear(); under.layers.disableAll(); under.layers.enable(LAYER.common); under.layers.enable(Y); if (Y === 2 && ink <= .001) under.layers.disable(2); renderer.render(scene, under);
  drawShadow(X);
  renderer.setRenderTarget(null); renderer.clear(); cam.layers.disableAll(); cam.layers.enable(LAYER.common); cam.layers.enable(X); cam.layers.enable(LAYER.top); renderer.render(scene, cam);
}
// What did a touch land on? Returns {part, where:'above'|'below'} or null.
const ray = new THREE.Raycaster();
function pick(px, py) {
  const nx = px / vw * 2 - 1, ny = 1 - py / vh * 2, below = world.yTop - (py / vh) * U.uView.value.y < 0, flipped = world.turn > .5, c = below ? under : cam, s = below ? (flipped ? 1 : 2) : (flipped ? 2 : 1);
  const v = new THREE.Vector3(nx, below ? -ny : ny, .5).applyMatrix4(c.projectionMatrixInverse).applyMatrix4(c.matrixWorld);
  let best = null;
  for (const [dx, dy] of [[0, 0], [.35, 0], [-.35, 0], [0, .35], [0, -.35], [.7, .2], [-.7, .2], [.4, -.6], [-.4, -.6], [0, .8]]) { // a fingertip is wider than a point
    ray.set(c.position, v.clone().add(new THREE.Vector3(dx, dy, 0).multiplyScalar(.09)).sub(c.position).normalize()); ray.layers.set(s); ray.far = 90;
    const list = []; for (const id of ids) { const p = parts[s - 1][id]; if (p && p.g.visible && !p.empty) list.push(p.g); }
    const hit = ray.intersectObjects(list, true)[0]; if (hit) { best = { part: hit.object.userData.part, below }; break; }
  }
  return best || { part: null, below };
}
Object.assign(world, { flockSize: flock.children[0].geometry.instanceCount, partOf, size, draw, pick, waterU, head, tris: () => renderer.info.render });
light(0);
return world;
};
