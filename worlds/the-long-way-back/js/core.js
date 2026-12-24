/* Engine: shared shader code, geometry helpers, lens and film grade.
   Every scene is a function of two numbers: T (seconds, always running)
   and E (0 to 1, how far the event has played). E can run backwards. */
'use strict';
THREE.ColorManagement.enabled = false;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// value noise on the CPU, for terrain
const _h = (x, y) => { let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
function noise2(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(_h(i, j), _h(i + 1, j), u), lerp(_h(i, j + 1), _h(i + 1, j + 1), u), v); }
function fbm(x, y, o = 5) { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s; }
function ridged(x, y, o = 5) { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(noise2(x, y) * 2 - 1)); x = x * 2.07 + 5.3; y = y * 2.07 + 1.9; a *= .5; } return s; }

const GL_NOISE = `
precision highp float;
float sq(float x){return x*x;}
float pw(float a,float b){return pow(max(a,0.),b);}
vec3 pw(vec3 a,vec3 b){return pow(max(a,0.),b);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.02+vec3(3.1,7.7,1.3);a*=.5;}return s;}
float fbm3l(vec3 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n3(p);p=p*2.02+vec3(3.1,7.7,1.3);a*=.5;}return s;}
float ridge3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*(1.-abs(n3(p)*2.-1.));p=p*2.1+vec3(1.7,4.1,2.3);a*=.5;}return s;}
float sat(float x){return clamp(x,0.,1.);}
vec3 sat(vec3 x){return clamp(x,0.,1.);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 blackbody(float t){ // t 0..1 : ember to white-blue
 return mix(mix(vec3(.35,.02,.0),vec3(2.2,.55,.08),smoothstep(0.,.45,t)),vec3(3.2,2.7,2.3),smoothstep(.4,1.,t));}
float stars(vec3 d,float dens,float tm){vec3 a=abs(d);vec2 uv;float f;
 if(a.x>a.y&&a.x>a.z){uv=d.yz/a.x;f=d.x>0.?1.:2.;}else if(a.y>a.z){uv=d.xz/a.y;f=d.y>0.?3.:4.;}else{uv=d.xy/a.z;f=d.z>0.?5.:6.;}
 float s=0.;for(int k=0;k<2;k++){float sc=dens*(1.+float(k)*1.3);vec2 g=uv*sc,i=floor(g),q=fract(g)-.5;
 float r=h31(vec3(i,f+float(k)*7.));vec2 o=vec2(h31(vec3(i,f+11.)),h31(vec3(i,f+23.)))-.5;
 float b=pow(r,22.)*(1.+.35*sin(tm*(1.+r*3.)+r*90.));s+=b*smoothstep(.16,.0,length(q-o*.7));}return s;}
`;

const U = { time: { value: 0 }, e: { value: 0 }, px: { value: 1 } };   // shared by every material

// pow() of a slightly negative number is NaN on some phones, so every call goes through a clamped version
const safe = s => s.replace(/\bpow\((?!max\(a,)/g, 'pw(');
function mat(vs, fs, uni = {}, opt = {}) {
  return new THREE.ShaderMaterial(Object.assign({
    uniforms: Object.assign({ uTime: U.time, uE: U.e, uPx: U.px }, uni),
    vertexShader: safe(GL_NOISE + 'uniform float uTime,uE,uPx;\n' + vs),
    fragmentShader: safe(GL_NOISE + 'uniform float uTime,uE,uPx;\n' + fs)
  }, opt));
}
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const ALPHA = { transparent: true, depthWrite: false };

/* A sky: fragment body gets vec3 d (view direction) and must set vec3 c */
function skyDome(body, uni = {}, decl = '') {
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), mat(
    `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    `varying vec3 vD;${decl}void main(){vec3 d=normalize(vD);vec3 c=vec3(0.);${body}gl_FragColor=vec4(c,1.);}`,
    uni, { side: THREE.BackSide, depthWrite: false }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

/* Merge simple geometries, tagging each with a part number and colour */
function merge(list) {
  let n = 0; const gs = list.map(o => { let g = o.g.index ? o.g.toNonIndexed() : o.g; if (o.m) g.applyMatrix4(o.m); n += g.attributes.position.count; return g; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), UVs = new Float32Array(n * 2), A = new Float32Array(n), C = new Float32Array(n * 3);
  let k = 0; gs.forEach((g, i) => { const c = g.attributes.position.count; P.set(g.attributes.position.array, k * 3); N.set(g.attributes.normal.array, k * 3); if (g.attributes.uv) UVs.set(g.attributes.uv.array, k * 2);
    const col = list[i].c || [1, 1, 1]; for (let j = 0; j < c; j++) { A[k + j] = list[i].p || 0; C.set(col, (k + j) * 3); } k += c; });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  G.setAttribute('uv', new THREE.BufferAttribute(UVs, 2)); G.setAttribute('part', new THREE.BufferAttribute(A, 1)); G.setAttribute('col', new THREE.BufferAttribute(C, 3)); return G;
}
const T4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz));
function instanced(g, n, attrs) {
  const G = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) G.setAttribute(k, g.attributes[k]); if (g.index) G.setIndex(g.index); G.instanceCount = n;
  for (const k in attrs) G.setAttribute(k, new THREE.InstancedBufferAttribute(attrs[k][0], attrs[k][1])); return G;
}
function mesh(g, m, order = 0) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; return o; }
function points(n, attrs, m, order = 5) { const g = new THREE.BufferGeometry(); for (const k in attrs) g.setAttribute(k, new THREE.BufferAttribute(attrs[k][0], attrs[k][1])); if (!attrs.position) g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = order; return p; }
const SOFT = `float soft(){vec2 q=gl_PointCoord-.5;return exp(-dot(q,q)*16.)*smoothstep(.5,.35,length(q));}`;

/* Terrain from a height function */
function terrain(w, d, nx, nz, h, cx = 0, cz = 0) {
  const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i))); g.computeVertexNormals(); return g;
}

/* Water that really reflects the scene: a second camera under the surface */
class Water {
  constructor(geo, y, frag, uni = {}, scale = .42) {
    this.y = y; this.scale = scale; this.rt = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType });
    this.cam = new THREE.PerspectiveCamera(); this.tm = new THREE.Matrix4();
    this.mesh = mesh(geo, mat(`uniform mat4 uTM;varying vec4 vR;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uTM*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
      `uniform sampler2D uRef;varying vec4 vR;varying vec3 vW;
       vec3 refl(vec2 off){vec2 q=vR.xy/vR.w+off;return texture2D(uRef,clamp(q,.002,.998)).rgb;}` + frag,
      Object.assign({ uTM: { value: this.tm }, uRef: { value: this.rt.texture } }, uni), { transparent: true }), 1);
    this.mesh.position.y = y;
  }
  render(r, scene, cam, w, h) {
    const W = Math.max(64, w * this.scale | 0), H = Math.max(64, h * this.scale | 0); if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H);
    this.mesh.position.y = this.y; const c = this.cam; cam.updateMatrixWorld(); const dir = cam.getWorldDirection(V3()), up = V3(0, 1, 0).applyQuaternion(cam.quaternion);
    c.position.set(cam.position.x, 2 * this.y - cam.position.y, cam.position.z); dir.y *= -1; up.y *= -1; c.up.copy(up).negate(); c.lookAt(c.position.clone().add(dir));
    c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.updateMatrixWorld();
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    this.tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.mesh.visible = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); this.mesh.visible = true;
  }
}

/* The lens: bloom, anamorphic streak, fringing, grain, grade, iris, letterbox */
class Lens {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 });
    this.d = [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(8, 8, o)); this.u = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(8, 8, o)); this.st = [0, 1].map(() => new THREE.WebGLRenderTarget(8, 8, o));
    const V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', O = { depthTest: false, depthWrite: false };
    this.mD = mat(V, `varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;
      vec3 g(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b));return c*mix(1.,smoothstep(th,th+.9,l),step(.01,th));}
      void main(){vec3 c=g(vec2(0.))*.25+(g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))*.125+(g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(max(c,0.),1.);}`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }, O);
    this.mU = mat(V, `varying vec2 v;uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float w=(i==0?2.:1.)*(j==0?2.:1.);c+=w*texture2D(t,v+vec2(i,j)*px).rgb;}gl_FragColor=vec4(texture2D(b,v).rgb*.6+c/16.*.95,1.);}`,
      { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } }, O);
    this.mS = mat(V, `varying vec2 v;uniform sampler2D t;uniform float px,th;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)*.045);vec3 s=max(texture2D(t,v+vec2(float(i)*px,0.)).rgb-th,0.);s=s/(1.+s*.35);c+=k*s;w+=k;}gl_FragColor=vec4(c/w,1.);}`,
      { t: { value: null }, px: { value: 0 }, th: { value: 0 } }, O);
    this.g = { lift: { value: V3(0, 0, 0) }, gain: { value: V3(1, 1, 1) }, tint: { value: V3(.4, .7, 1.3) }, sat: { value: 1 }, con: { value: 1 }, exp: { value: 1 }, bloom: { value: .5 }, streak: { value: .3 }, ca: { value: .0012 }, grain: { value: .034 }, vig: { value: .55 },
      flash: { value: 0 }, flashC: { value: V3(1, 1, 1) }, bars: { value: 0 }, iris: { value: 0 }, zoom: { value: 0 }, asp: { value: 1 }, fade: { value: 0 }, soft: { value: 1 }, C: { value: new THREE.Vector2(.5, .5) } };
    this.mF = mat(V, `varying vec2 v;uniform sampler2D t,b,s,b0;uniform vec3 lift,gain,tint,flashC;uniform float sat_,con,exp_,bloom,streak,ca,grain,vig,flash,bars,iris,zoom,asp,fade,soft;uniform vec2 C;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 q=v-.5;float r2=dot(q*vec2(min(asp,1.),min(1./asp,1.)),q*vec2(min(asp,1.),min(1./asp,1.)));
       vec2 dir=q*(1.+r2*2.);vec3 c;
       if(zoom>.002){c=vec3(0.);float j=h21(gl_FragCoord.xy+fract(uTime)*61.);for(int i=0;i<12;i++){float k=(float(i)+j)/12.;vec2 p=C+(v-C)*(1.-zoom*k);c+=vec3(texture2D(t,p+dir*ca*2.).r,texture2D(t,p).g,texture2D(t,p-dir*ca*2.).b);}c/=12.;}
       else c=vec3(texture2D(t,v+dir*ca).r,texture2D(t,v).g,texture2D(t,v-dir*ca).b);
       vec3 bl=texture2D(b,v).rgb;c=mix(c,texture2D(b0,v).rgb,soft*smoothstep(.12,.34,r2)*.65);
       c+=bl*bloom+texture2D(s,v).rgb*tint*streak;
       c*=exp_;c*=1.-vig*smoothstep(.03,.42,r2);c=c*gain+lift;c=aces(max(c,0.));
       float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat_);c=pow(max(c,0.),vec3(.4545));c=mix(vec3(.5),c,con);
       float n=h21(gl_FragCoord.xy+vec2(floor(uTime*24.)*13.7,floor(uTime*24.)*7.1))-.5;c+=n*grain*(1.-.6*l);
       c=mix(c,flashC,flash);
       if(iris>.001){vec2 p=q*vec2(asp,1.)/max(1.,asp*.6);float R=(1.-iris)*1.15,m=-9.;float an=0.;for(int i=0;i<9;i++){float a=float(i)*.69813+iris*1.4;vec2 D=vec2(cos(a),sin(a));float k=dot(p,D);if(k>m){m=k;an=dot(p,vec2(-D.y,D.x));}}
        float in_=smoothstep(R-.004,R,m);float bev=smoothstep(R+.018,R,m);float brush=n2(vec2(an*90.,m*4.))*.03;
        vec3 bl2=vec3(.035,.038,.045)*(1.+2.2*smoothstep(-.7,.6,an))+brush+bev*vec3(.42,.40,.38)*smoothstep(-.6,.5,an);bl2*=1.-.55*smoothstep(.0,.06,abs(fract(an*1.2+.5)-.5)*0.);c=mix(c,bl2,in_);}
       float bh=bars*(asp>1.?max(0.,.5-.5*asp/2.39):.09);c*=smoothstep(bh-.001,bh+.001,v.y)*smoothstep(bh-.001,bh+.001,1.-v.y);
       gl_FragColor=vec4(c*(1.-fade),1.);}`,
      { t: { value: null }, b: { value: null }, s: { value: null }, b0: { value: null }, lift: this.g.lift, gain: this.g.gain, tint: this.g.tint, sat_: this.g.sat, con: this.g.con, exp_: this.g.exp, bloom: this.g.bloom, streak: this.g.streak, ca: this.g.ca, grain: this.g.grain, vig: this.g.vig, flash: this.g.flash, flashC: this.g.flashC, bars: this.g.bars, iris: this.g.iris, zoom: this.g.zoom, asp: this.g.asp, fade: this.g.fade, soft: this.g.soft, C: this.g.C }, O);
  }
  size(w, h) { this.w = w; this.h = h; this.rt.setSize(w, h); this.g.asp.value = w / h; let a = w, b = h; this.d.forEach((t, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); t.setSize(a, b); if (i < 4) this.u[i].setSize(a, b); }); this.st.forEach(t => t.setSize(Math.max(2, w >> 3), Math.max(2, h >> 2))); }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.cam); }
  finish(out = null) {
    const { mD, mU, mS, mF, d, u, st } = this; let src = this.rt;
    d.forEach((t, i) => { mD.uniforms.t.value = src.texture; mD.uniforms.px.value.set(1 / src.width, 1 / src.height); mD.uniforms.th.value = i ? 0 : .75; this.pass(mD, t); src = t; });
    for (let i = 3; i >= 0; i--) { mU.uniforms.t.value = src.texture; mU.uniforms.px.value.set(1 / src.width, 1 / src.height); mU.uniforms.b.value = d[i].texture; this.pass(mU, u[i]); src = u[i]; }
    mS.uniforms.t.value = d[1].texture; mS.uniforms.px.value = 1 / st[0].width * 1.5; mS.uniforms.th.value = .8; this.pass(mS, st[0]); mS.uniforms.t.value = st[0].texture; mS.uniforms.px.value = 7 / st[0].width; mS.uniforms.th.value = 0; this.pass(mS, st[1]);
    mF.uniforms.t.value = this.rt.texture; mF.uniforms.b.value = u[0].texture; mF.uniforms.s.value = st[1].texture; mF.uniforms.b0.value = u[1].texture; this.pass(mF, out);
  }
}
const SCENES = {};
