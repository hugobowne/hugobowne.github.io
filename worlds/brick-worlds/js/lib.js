/* lib.js: numbers, noise, names, and the bricks themselves.
   One stud is 1 wide, a brick is 1.2 tall, a plate is 0.4, as on real building toys. */
const TAU = Math.PI * 2, PL = .4, BR = 1.2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (...a) => { let h = 2166136261; for (const v of a) { h ^= (v * 7919 | 0) + 0x9e37; h = Math.imul(h, 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const rng = s => { let a = (s * 4294967296) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const strHash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return hash(h & 0xffff, h >> 16); };
const pick = (r, a) => a[(typeof r == 'function' ? r() : r) * a.length | 0];
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* the plastic colours */
const C = { red: 0xc4231a, dred: 0x7a2318, orange: 0xf08019, yellow: 0xf5c62a, lime: 0xa6ca32, bgreen: 0x4fa447, green: 0x23783d, dgreen: 0x184d32, sage: 0x9db8a2, tan: 0xe0c896, dtan: 0x9a8763, brown: 0x6a3d20, dbrown: 0x3e2414, soil: 0x7d4c2c, white: 0xf2f1ec, lgrey: 0xa6aaad, grey: 0x74787a, dgrey: 0x4d5154, black: 0x22262a, azure: 0x3cb4dc, blue: 0x0d62b8, dblue: 0x153a6e, sky: 0x93cbea, sand: 0x7390a6, pink: 0xf290ae, mag: 0xb6307e, purple: 0x6d3f94, lav: 0xb49ad6, mint: 0x9fdcc0, nougat: 0xd39a6a, gold: 0xc79a3a };
const mix = (a, b, t) => { const f = s => Math.round(lerp(a >> s & 255, b >> s & 255, t)) << s; return f(16) | f(8) | f(0); };

/* 3D gradient noise, one shuffle per seed */
const perms = new Map(), GR = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
function permOf(seed) { let p = perms.get(seed); if (!p) { const R = rng(seed), a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = R() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } p = new Uint8Array(512); for (let i = 0; i < 512; i++) p[i] = a[i & 255]; perms.set(seed, p); } return p; }
function noise(P, x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const a = X & 255, b = Y & 255, c = Z & 255, f = t => t * t * t * (t * (t * 6 - 15) + 10), u = f(x), v = f(y), w = f(z);
  const g = (i, j, k) => { const h = P[P[P[(a + i) & 255] + ((b + j) & 255)] + ((c + k) & 255)] % 12 * 3; return GR[h] * (x - i) + GR[h + 1] * (y - j) + GR[h + 2] * (z - k); };
  return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v), lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), w);
}
const n2 = (seed, x, y) => noise(permOf(seed), x, y, .37);

/* names */
const SY = { a: ['Bri', 'Hob', 'Stud', 'Mar', 'Tolle', 'Wex', 'Pell', 'Gran', 'Nor', 'Ash', 'Cob', 'Dun', 'Fen', 'Hal', 'Kip', 'Lun', 'Os', 'Quin', 'Rav', 'Tam', 'Ur', 'Vel', 'Yar', 'Zin', 'Ber', 'Cal'], t: ['ton', 'ham', 'ford', 'wick', 'by', 'stead', 'mouth', 'bury', 'port', 'dale', 'bridge', 'field', 'combe', 'gate'], l: ['ovia', 'land', 'aria', 'mark', 'esse', 'onia', 'istan', 'ora', 'una'], p: ['us', 'ara', 'ion', 'ix', 'eron', 'os', 'ane', 'ulon', 'ith'], h: ['Hollow', 'Mound', 'Burrow', 'Hill', 'Warren', 'Deeps'], s: ['Lane', 'Street', 'Row', 'Green', 'Crescent', 'Corner'] };
const nm = (s, k) => pick(hash(s * 1e6, 1), SY.a) + pick(hash(s * 1e6, 2), SY[k]);
const townName = s => nm(s, 't'), landName = s => nm(s, 'l'), planetName = s => nm(s, 'p'), nestName = s => pick(hash(s * 1e6, 1), SY.a) + pick(hash(s * 1e6, 5), ['ble', 'ley', 'by', 'le']) + ' ' + pick(hash(s * 1e6, 3), SY.h), streetName = s => pick(hash(s * 1e6, 1), SY.a) + pick(hash(s * 1e6, 5), ['ton', 'ley', 'by', 'low']) + ' ' + pick(hash(s * 1e6, 3), SY.s);

/* ---- brick shader. kinds: 0 smooth, 1 brick, 2 building with windows, 3 glowing, 4 water, 5 road tile, 6 stud ---- */
const UB = { uT: { value: 0 }, uN: { value: 0 }, uSun: { value: V3(1, 1, 1) }, uDrop: { value: 9 } };
const VHEAD = `attribute vec3 iP,iD;attribute vec4 iC,iQ;attribute vec2 iA;uniform float uT,uDrop;varying vec3 vL,vF,vDm,vO;varying vec4 vCk;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}\n`;
const VPOS = `vec3 transformed=position*iD; { float e=clamp((uT-iA.x)/.42,0.,1.); float s=step(.0001,e); float q=1.-pow(1.-e,3.); float sq=1.-.12*sin(clamp((uT-iA.x-.3)/.22,0.,1.)*3.1416); vL=transformed; transformed.y*=sq; transformed=(iP+qr(iQ,transformed+vec3(0.,(1.-q)*uDrop,0.)))*s; }\n vF=normal;vDm=iD;vO=iP;vCk=vec4(iC.rgb,iA.y);`;
function patch(m) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, UB); s.vertexShader = VHEAD + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=qr(iQ,normalize(normal/iD));').replace('#include <begin_vertex>', VPOS);
    if (m.isMeshDepthMaterial) return;
    s.fragmentShader = `varying vec3 vL,vF,vDm,vO;varying vec4 vCk;uniform float uN,uT;uniform vec3 uSun;
      float hh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);} vec3 glow=vec3(0.);\n` + s.fragmentShader
      .replace('#include <color_fragment>', `float kd=floor(vCk.a+.5); vec3 base=vCk.rgb*vCk.rgb; vec3 af=abs(vF); bool box=max(af.x,max(af.y,af.z))>.999&&kd<5.5; float occ=1.,gl=0.;
        vec2 uv,hd; if(af.y>.5){uv=vL.xz;hd=vDm.xz*.5;} else if(af.x>.5){uv=vec2(vL.z,vL.y-vDm.y*.5);hd=vec2(vDm.z,vDm.y)*.5;} else {uv=vec2(vL.x,vL.y-vDm.y*.5);hd=vec2(vDm.x,vDm.y)*.5;}
        vec2 fw=fwidth(uv)+1e-4; float px=max(fw.x,fw.y); vec2 ed=hd-abs(uv); float fine=1.-smoothstep(.05,.22,px);
        if(box){
          float e=min(ed.x,ed.y); base*=1.-.42*(1.-smoothstep(.012,.022+px,e))*fine;
          if(af.y>.5){ if(vF.y>0.&&(kd==1.||kd==2.||kd==4.)){ vec2 g=fract(uv+hd)-.5; float r=length(g); occ*=1.-.34*(1.-smoothstep(.29,.44,r))*fine; vec2 sd=-uSun.xz/max(.35,uSun.y)*.16; float sh=1.-smoothstep(.27,.33,length(g-sd)); base*=1.-.30*sh*fine; } }
          else if(kd==1.||kd==2.){ float al=(af.x>.5?vO.z:vO.x)+uv.x; float yy=vO.y+vL.y; float cr=floor(yy/1.2+.001),fy=fract(yy/1.2+.001)*1.2; float ly=min(fy,1.2-fy); base*=1.-.34*(1.-smoothstep(.012,.02+px,ly))*fine; float b=al*.25+.5*mod(cr,2.); float lx=(.5-abs(fract(b)-.5))*4.; base*=1.-.34*(1.-smoothstep(.012,.02+px,lx))*fine; base*=.96+.08*hh(vec3(floor(b),cr,af.x)); occ*=.80+.20*smoothstep(0.,1.6,vL.y);
            if(kd==2.&&vDm.y>1.){ vec2 q=vec2(fract(uv.x+hd.x),fy/1.2); vec2 id=vec2(floor(uv.x+hd.x),cr); float in1=step(.17,q.x)*step(q.x,.83)*step(.22,q.y)*step(q.y,.86)*step(.02,ed.x); float r=hh(vec3(id,vO.x*3.+vO.z*7.+af.x)); vec3 gc=mix(vec3(.055,.13,.19),vec3(.16,.32,.42),r*.8+.2*q.y); base=mix(base,gc,in1); gl=in1; glow+=in1*step(r,.62)*mix(vec3(1.,.62,.24),vec3(1.,.86,.58),fract(r*9.))*uN*1.5; } }
        }
        if(kd==1.||kd==0.) base*=.97+.06*hh(floor(vO*7.));
        if(kd==4.||kd==7.){ float w=sin(vO.x*.9+uT*1.3)*sin(vO.z*.7-uT*.9+vO.y); base*=1.+.10*w; gl=.8; }
        if(kd==5.&&vF.y>.5){ vec2 q=vDm.x>vDm.z?uv:uv.yx; float wd=min(vDm.x,vDm.z); base=mix(base,vec3(.78),(1.-smoothstep(.05,.05+px,abs(q.y)))*step(.45,fract(q.x*.5+.25))*step(1.5,max(vDm.x,vDm.z))*fine*.8); }
        if(kd==7.) glow+=step(hh(floor(vO*1.3)),.62)*vec3(1.,.66,.28)*uN*1.3; if(kd==3.||kd==9.) glow+=base*(.55+1.9*uN); if(kd==8.) glow+=base*.9*(.8+.2*sin(uT*2.+vO.x+vO.z));
        diffuseColor.rgb=base;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.08,gl); if(kd==5.) roughnessFactor=.7;')
      .replace('#include <normal_fragment_maps>', `if(box){ vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition); vec2 dx=dFdx(uv),dy=dFdy(uv); float dt=dx.x*dy.y-dy.x*dx.y; if(abs(dt)>1e-12){ vec3 tu=normalize((X*dy.y-Y*dx.y)/dt),tv=normalize((Y*dx.x-X*dy.x)/dt); float bv=max(.055,px*.9); vec2 k=(1.-smoothstep(vec2(0.),vec2(bv),ed))*sign(uv)*min(1.,.10/px); normal=normalize(normal+(tu*k.x+tv*k.y)*.75); } }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse*=occ;reflectedLight.indirectSpecular*=occ;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=glow;');
  }; m.customProgramCacheKey = () => 'brick' + m.type; return m;
}
const brickMat = patch(new THREE.MeshStandardMaterial({ roughness: .3, metalness: 0 })), brickDepth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));

/* ---- part shapes, all one unit in size, standing on y=0 ---- */
const SHAPE = {}; {
  const tr = (g, y) => { g.translate(0, y, 0); return g; };
  SHAPE.box = tr(new THREE.BoxGeometry(1, 1, 1), .5); SHAPE.cyl = tr(new THREE.CylinderGeometry(.5, .5, 1, 14), .5); SHAPE.cone = tr(new THREE.CylinderGeometry(.1, .5, 1, 10), .5); SHAPE.ball = tr(new THREE.SphereGeometry(.5, 12, 8), .5);
  const lathe = new THREE.LatheGeometry([[.3, 0], [.3, .165], [.27, .2], [0, .2]].map(p => new THREE.Vector2(...p)), 10); lathe.computeVertexNormals(); SHAPE.stud = lathe.toNonIndexed(); { const n = SHAPE.stud.attributes.normal, p = SHAPE.stud.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .19) n.setXYZ(i, 0, 1, 0); }
  const S = new THREE.BufferGeometry(), f = (...q) => q, L = .16, P = [], N = [], quad = (a, b, c, d) => { const A = V3(...a), n = V3(...b).sub(A).cross(V3(...d).sub(A)).normalize(); for (const v of [a, b, c, a, c, d]) { P.push(...v); N.push(n.x, n.y, n.z); } }, h = .5;
  quad([-h, L, h], [h, L, h], [h, 1, -h], [-h, 1, -h]); quad([-h, 0, h], [h, 0, h], [h, L, h], [-h, L, h]); quad([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h]); quad([h, 0, h], [h, 0, -h], [h, 1, -h], [h, L, h]); quad([-h, 0, -h], [-h, 0, h], [-h, L, h], [-h, 1, -h]); quad([-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h]);
  S.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); S.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); SHAPE.slope = S;
}
const QI = [0, 0, 0, 1], qY = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], qE = (x, y, z) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); return [q.x, q.y, q.z, q.w]; };
class Bricks {
  constructor() { this.d = {}; for (const k in SHAPE) this.d[k] = []; this.at(0, 0, 0, 0); this.delay = null; }
  /* everything after at() is placed relative to it; r is a number of quarter turns */
  at(x, y, z, r = 0) { this.ox = x; this.oy = y; this.oz = z; this.r = ((r % 4) + 4) % 4; return this; }
  /* centre x,z and bottom y */
  part(t, x, y, z, w, h, d, c, k = 0, q = QI) {
    if (this.r) { const a = this.r; for (let i = 0; i < a; i++) [x, z] = [z, -x]; if (q == QI && t != 'slope') { if (a & 1) [w, d] = [d, w]; } else { const y2 = qY(a * Math.PI / 2), [ax, ay, az, aw] = y2, [bx, by, bz, bw] = q; q = [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]; } }
    x += this.ox; y += this.oy; z += this.oz; const key = hash(x * 13, y * 17, z * 19, w * 5, h * 7, d * 3, c & 4095, c >> 12) * 4294967296, dl = this.delay ? this.delay(x, y, z) : Math.hypot(x, z) * .012 + y * .03 + hash(x, z, y) * .16; this.lk = key; this.ld = dl;
    this.d[t].push(x, y, z, w, h, d, c, k, q[0], q[1], q[2], q[3], key, dl); return this;
  }
  /* corner x,z, whole studs; studs on top unless s is false */
  add(x, y, z, w, h, d, c, k = 1, s = true, sc) { this.part('box', x + w / 2, y, z + d / 2, w, h, d, c, k); if (s) { const key = this.lk, dl = this.ld; for (let i = 0; i < w - .01; i++) for (let j = 0; j < d - .01; j++) this.stud(x + i + .5, y + h, z + j + .5, sc ?? c, key, dl); } return this; }
  stud(x, y, z, c, key, dl, q = QI, s = 1) { if (this.r) for (let i = 0; i < this.r; i++) [x, z] = [z, -x]; this.d.stud.push(x + this.ox, y + this.oy, z + this.oz, s, s, s, c, 6, q[0], q[1], q[2], q[3], key, dl); }
  mesh(prev, now, fresh) { /* prev: keys that were already standing, so only new bricks drop in */
    const g = new THREE.Group(), keys = new Set(), c2 = [0, 0, 0]; g.userData.keys = keys; let tris = 0;
    for (const t in this.d) { const a = this.d[t], n = a.length / 14; if (!n) continue; const G = new THREE.InstancedBufferGeometry(), S = SHAPE[t]; G.index = S.index; G.attributes.position = S.attributes.position; G.attributes.normal = S.attributes.normal; const P = new Float32Array(n * 3), D = new Float32Array(n * 3), K = new Uint8Array(n * 4), Q = new Float32Array(n * 4), A = new Float32Array(n * 2);
      for (let i = 0, o = 0; i < n; i++, o += 14) { P[i * 3] = a[o]; P[i * 3 + 1] = a[o + 1]; P[i * 3 + 2] = a[o + 2]; D[i * 3] = a[o + 3]; D[i * 3 + 1] = a[o + 4]; D[i * 3 + 2] = a[o + 5]; const c = a[o + 6]; K[i * 4] = c >> 16; K[i * 4 + 1] = c >> 8 & 255; K[i * 4 + 2] = c & 255; Q[i * 4] = a[o + 8]; Q[i * 4 + 1] = a[o + 9]; Q[i * 4 + 2] = a[o + 10]; Q[i * 4 + 3] = a[o + 11]; const k = a[o + 12]; keys.add(k); A[i * 2] = prev && prev.has(k) ? -99 : fresh === false ? -99 : now + (prev ? a[o + 13] * .25 : a[o + 13]); A[i * 2 + 1] = a[o + 7]; }
      const at = (nm, ar, s, nz) => G.setAttribute(nm, new THREE.InstancedBufferAttribute(ar, s, nz)); at('iP', P, 3); at('iD', D, 3); at('iC', K, 4, true); at('iQ', Q, 4); at('iA', A, 2); G.instanceCount = n; const m = new THREE.Mesh(G, brickMat); m.customDepthMaterial = brickDepth; m.frustumCulled = false; m.castShadow = t != 'stud'; m.receiveShadow = true; g.add(m); tris += n * (S.index ? S.index.count : S.attributes.position.count) / 3; }
    g.userData.tris = tris; return g;
  }
}
const drop = g => { if (!g) return; g.parent && g.parent.remove(g); g.traverse(o => o.geometry && o.geometry.dispose()); };

/* ---- moving things: small models made once, then copied about ---- */
function model(parts) { /* [shape, x,y,z, w,h,d, colour ('tint' takes each copy's own colour), rx,ry,rz] */
  const p = [], n = [], c = []; for (const [t, x, y, z, w, h, d, cl, rx = 0, ry = 0, rz = 0] of parts) { const g = (SHAPE[t].index ? SHAPE[t].toNonIndexed() : SHAPE[t].clone()); g.scale(w, h, d); g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))); g.translate(x, y, z); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); const k = cl === 'tint' ? { r: 2, g: 2, b: 2 } : new THREE.Color(cl).convertSRGBToLinear(); for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return G;
}
const tintMat = new THREE.MeshStandardMaterial({ roughness: .32, vertexColors: true }); tintMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor=vec3(color);\n#ifdef USE_INSTANCING_COLOR\n if(color.r>1.5) vColor=instanceColor;\n#endif'); };
class Herd {
  constructor(geo, max) { this.m = new THREE.InstancedMesh(geo, tintMat, max); this.m.castShadow = true; this.m.frustumCulled = false; this.m.count = 0; this.max = max; this.q = new THREE.Quaternion(); this.M = new THREE.Matrix4(); this.p = V3(); this.s = V3(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.c = new THREE.Color(); this.m.setColorAt(0, this.c); }
  start() { this.i = 0; }
  put(x, y, z, yaw = 0, s = 1, c = 0xffffff, pitch = 0, roll = 0) { if (this.i >= this.max) return; this.q.setFromEuler(this.e.set(pitch, yaw, roll)); this.putQ(x, y, z, this.q, s, c); }
  putQ(x, y, z, q, s, c) { if (this.i >= this.max) return; this.M.compose(this.p.set(x, y, z), q, this.s.set(s, s, s)); this.m.setMatrixAt(this.i, this.M); this.m.setColorAt(this.i++, this.c.set(c).convertSRGBToLinear()); }
  end() { this.m.count = this.i; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
}
/* models face +x */
const MODEL = {
  car: () => model([['box', 0, .12, 0, 1.25, .3, .66, 'tint'], ['box', -.06, .42, 0, .68, .26, .58, C.sky], ['box', -.06, .68, 0, .58, .06, .56, 'tint'], ['cyl', .38, .15, -.36, .28, .72, .28, C.black, Math.PI / 2], ['cyl', -.38, .15, -.36, .28, .72, .28, C.black, Math.PI / 2], ['box', .63, .2, 0, .03, .1, .5, C.yellow]]),
  boat: () => model([['box', 0, 0, 0, 1.7, .36, .8, 'tint'], ['slope', 1.05, 0, 0, .8, .36, .5, 'tint', 0, Math.PI / 2], ['box', -.3, .36, 0, .8, .5, .6, C.white], ['cyl', -.4, .86, 0, .28, .45, .28, C.red]]),
  sail: () => model([['box', 0, 0, 0, 1.3, .28, .6, C.brown], ['cyl', 0, .28, 0, .08, 1.5, .08, C.dbrown], ['slope', -.32, .45, 0, .05, 1.2, .7, 'tint', 0, -Math.PI / 2]]),
  plane: () => model([['cyl', -1, 0, 0, .4, 2, .4, C.white, 0, 0, -Math.PI / 2], ['ball', 1, -.2, 0, .4, .4, .4, C.white], ['box', .05, -.05, 0, .55, .07, 2.5, 'tint'], ['box', -.85, 0, 0, .3, .07, .95, 'tint'], ['slope', -.85, .1, 0, .08, .55, .4, 'tint', 0, -Math.PI / 2]]),
  train: () => model([['box', 0, .1, 0, .94, .5, .5, 'tint'], ['box', 0, .6, 0, .8, .07, .52, C.white], ['box', 0, .3, 0, .96, .14, .52, C.sky]]),
  cloud: () => model([['cyl', 0, 0, 0, 3, .5, 3, C.white], ['cyl', 1.6, 0, .4, 2.2, .45, 2.2, C.white], ['cyl', -1.5, 0, -.3, 2.4, .45, 2.4, C.white], ['cyl', .3, .5, 0, 2, .5, 2, C.white], ['cyl', .3, 1, 0, .6, .2, .6, C.white], ['cyl', 1.6, .45, .4, .6, .2, .6, C.white], ['cyl', -1.5, .45, -.3, .6, .2, .6, C.white]]),
  /* townsfolk: a round peg with a ball head and a hat */
  peg: () => model([['cone', 0, 0, 0, 1.05, 1.5, 1.05, 'tint'], ['ball', 0, 1.1, 0, .72, .72, .72, C.nougat], ['cyl', 0, 1.62, 0, .86, .1, .86, C.dbrown], ['cyl', 0, 1.7, 0, .5, .26, .5, C.dbrown], ['ball', .33, 1.42, .14, .1, .12, .1, C.black], ['ball', .33, 1.42, -.14, .1, .12, .1, C.black]]),
  bigcar: () => model([['box', 0, .4, 0, 5, .9, 2.4, 'tint'], ['box', -.3, 1.3, 0, 2.6, .95, 2.1, C.sky], ['box', -.3, 2.2, 0, 2.3, .22, 2.2, 'tint'], ...[[1.5, 1.05], [-1.5, 1.05], [1.5, -1.45], [-1.5, -1.45]].map(([x, z]) => ['cyl', x, .5, z, 1.05, .4, 1.05, C.black, Math.PI / 2]), ['box', 2.52, .7, 0, .1, .3, 1.9, C.yellow], ['box', -2.52, .7, 0, .1, .3, 1.9, C.red], ['stud', 1.7, 1.3, .5, 1, 1, 1, 'tint'], ['stud', 1.7, 1.3, -.5, 1, 1, 1, 'tint']]),
  ant: () => model([['ball', 1.05, .28, 0, .82, .7, .78, 'tint'], ['ball', .2, .3, 0, .95, .55, .6, 'tint'], ['ball', -.95, .22, 0, 1.5, 1, 1.05, 'tint'], ['stud', -.95, 1.14, 0, .9, .9, .9, 'tint'], ...[-.5, .05, .55].flatMap((x, i) => [1, -1].flatMap(s => [['box', x + .2 + (i - 1) * .16, .42, s * .5, .1, .1, .6, C.black, s * .45, (i - 1) * -s * .35], ['box', x + .2 + (i - 1) * .34, .02, s * .92, .09, .1, .52, C.black, s * -.95, (i - 1) * -s * .35]])), ['box', 1.6, .72, .2, .6, .06, .06, C.black, 0, -.35, .5], ['box', 1.6, .72, -.2, .6, .06, .06, C.black, 0, .35, .5], ['ball', 1.36, .6, .24, .14, .16, .14, C.white], ['ball', 1.36, .6, -.24, .14, .16, .14, C.white]]),
  crumb: () => model([['box', 0, 0, 0, .7, .6, .7, 'tint'], ['stud', 0, .6, 0, .9, .9, .9, 'tint']]),
  bug: () => model([['ball', 0, .1, 0, 3.2, 1.9, 2.8, 'tint'], ['ball', 1.6, .25, 0, 1.1, 1, 1.3, C.black], ['box', -.1, 1.96, 0, 2.6, .06, .1, C.black], ...[[.6, .75], [-.6, .8], [.55, -.75], [-.65, -.8]].map(([x, z]) => ['cyl', x, 1.62, z, .55, .16, .55, C.black]), ...[-.8, 0, .8].flatMap(x => [1, -1].map(s => ['box', x, .1, s * 1.45, .18, .16, .9, C.black, s * .3]))]),
  spider: () => model([['ball', -1.2, .6, 0, 2.6, 2, 2.2, 'tint'], ['ball', .6, .6, 0, 1.5, 1.2, 1.4, 'tint'], ['ball', 1.25, 1.3, .25, .25, .28, .25, C.red], ['ball', 1.25, 1.3, -.25, .25, .28, .25, C.red], ...[-.7, -.1, .5, 1].flatMap((x, i) => [1, -1].flatMap(s => [['box', x + (i - 1.5) * .3, 1.25, s * 1.3, .16, .16, 1.9, C.black, -s * .5, (i - 1.5) * -s * .3], ['box', x + (i - 1.5) * .8, .75, s * 2.7, .14, .14, 2, C.black, s * .95, (i - 1.5) * -s * .3]]))]),
  ship: () => model([['cyl', 0, 0, 0, 1, 2, 1, C.white], ['cone', 0, 2, 0, 1, 1.1, 1, 'tint'], ['cyl', 0, 1.2, 0, 1.05, .25, 1.05, 'tint'], ...[0, 1, 2].map(i => ['slope', Math.cos(i * TAU / 3) * .75, -.25, Math.sin(i * TAU / 3) * .75, .18, 1, .7, 'tint', 0, Math.PI / 2 - i * TAU / 3])]),
  puff: () => model([['ball', 0, -.5, 0, 1, 1, 1, 'tint']])
};
const herds = {}; const herd = (k, max) => { const h = herds[k + max] || (herds[k + max] = new Herd(MODEL[k](), max)); h.start(); return h; };
