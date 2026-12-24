// Everything that draws a world: the impossible shapes, and the ink that shades them.
const T = THREE;
T.ColorManagement.enabled = false;
const PALS = [['#f4efe1','#c8c2b0','#b83f2a','#2b2a2c'],['#f3dfa6','#d79c33','#2c5f64','#2c2a26'],['#dde8df','#7ba197','#d2742c','#1f302f'],['#f3d8c9','#c97d68','#33507c','#2b2530']];
// r: starting size. hug: the ship rolls to match the ground here. pal: starting colours. pace: how fast the ship flies itself round.
const KINDS = {
  klein:   {label:'Klein bottle', r:36, pal:1, pace:17},
  mobius:  {label:'Möbius strip', r:27, pal:0, hug:1, pace:21},
  tri:     {label:'Impossible triangle', r:26, pal:2, pace:24},
  stairs:  {label:'Endless stairs', r:26, pal:3, pace:24},
  rooms:   {label:'Three gravities', r:30, pal:0, pace:20},
  gyroid:  {label:'Labyrinth', r:29, pal:1, pace:21},
  infinity:{label:'Infinity', r:19, pal:0, hug:1, pace:23},
  tesser:  {label:'4D cube', r:25, pal:2, pace:24},
  knot:    {label:'Knot', r:27, pal:3, pace:24},
  ribbon:  {label:'Peel', r:27, pal:2, pace:20},
  sponge:  {label:'Sponge', r:27, pal:3, pace:23},
  star:    {label:'Star solid', r:19, pal:1, hug:1, pace:23},
  zoom:    {label:'Shrinking ring', r:20, pal:0, pace:23},
  sun:     {label:'Sun', r:15, pal:1, pace:24},
  hole:    {label:'Whirlpool', r:21, pal:0, pace:24}
};
for (const k in KINDS) KINDS[k].pals = PALS;
const SKIES = [['#e6e3d6','#1a1a1d',0],['#e2bd6d','#1c1712',0],['#a8c4bd','#11201f',0],['#dba490','#24161a',0],['#e6e3d6','#1a1a1d',1]];

/* ---------- small helpers ---------- */
const col = h => new T.Color(h), V = (x, y, z) => new T.Vector3(x, y, z), PI2 = Math.PI * 2;
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const loop = (pts, n = 140) => { const a = new T.CatmullRomCurve3(pts.map(p => V(...p)), true).getSpacedPoints(n); a.pop(); return a; };
// Straight through the middle along a, then back round the outside on the side of s.
const through = (a, s, mid = 0) => { a = V(...a).normalize(); s = V(...s).normalize(); const P = (x, y) => a.clone().multiplyScalar(x).addScaledVector(s, y).toArray(); return loop([P(-1.5, 0), P(-.9, 0), P(-.4, mid * .9), P(0, mid), P(.4, mid * .9), P(.9, 0), P(1.5, .1), P(1.75, .9), P(1.1, 1.65), P(0, 1.8), P(-1.1, 1.65), P(-1.8, .8)]); };
const ringPath = R => Array.from({length:120}, (_, i) => V(Math.cos(i / 120 * PI2) * R, 0, -Math.sin(i / 120 * PI2) * R));

/* ---------- ink ---------- */
const LIGHT = {uSunP:{value:[V(), V(), V(), V()]}, uSunC:{value:[V(), V(), V(), V()]}, uTime:{value:0}, uInv:{value:0}, uPaper:{value:col('#e6e3d6')}, uInk:{value:col('#1a1a1d')}, uSee:{value:1}, uGap:{value:5}};
const NOISE = `
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb3(vec3 p){return .55*vn(p)+.28*vn(p*2.1+4.)+.17*vn(p*4.3+9.);}`;
// ln draws engraved lines whose spacing on screen stays even however near you are; th is how much of the page they cover.
const INK = `
uniform vec3 uSunP[4];uniform vec3 uSunC[4];uniform vec3 uPaper,uInk;uniform float uTime,uInv,uSee,uGap;
float ln(float c,float th){float w=max(fwidth(c),1e-6),k=log2(1./(w*uGap)),f=fract(k),s=exp2(floor(k));c*=s;w*=s;
 float a=abs(fract(c+.5)-.5),b=abs(fract(c*2.+.5)-.5)*.5,m=th*.5*(1.-.5*f),e=th*.25*f;
 return clamp(max(smoothstep(m+w*.7,m-w*.7,a)*smoothstep(0.,.08,th),smoothstep(e+w*.7,e-w*.7,b)*smoothstep(0.,.05,e)),0.,1.);}
float lit(vec3 P,vec3 N){float s=.1+.72*smoothstep(-.35,1.,dot(N,normalize(vec3(-.5,.75,.45))));
 for(int i=0;i<4;i++){vec3 d=uSunP[i]-P;float l=length(d)+.001;s+=uSunC[i].x*.75*smoothstep(-.2,1.,dot(N,d/l))/(1.+l*l/14000.);}return s;}
vec3 neg(vec3 c){return mix(c,(vec3(1.)-c)*vec3(.94,.97,1.)+vec3(.02,.03,.05),uInv);}
vec3 page(vec3 c,float d){return neg(mix(c,uPaper,uSee*smoothstep(110.,295.,d)));}
vec3 etch(vec3 base,float l,vec2 h){float a=ln(h.x,clamp((.86-l)*1.05,0.,.8)),b=ln(h.y,clamp((.4-l)*1.3,0.,.6));return mix(base*(.9+.1*min(l,1.)),uInk,max(a,b));}
`;
const V_HEAD = `attribute vec4 aC;attribute vec4 aD;attribute vec2 aH;varying vec4 vC,vD;varying vec2 vH;varying vec3 vP,vN,vW,vL;uniform float uK;`;
const V_MAIN = `vP=position;vC=aC;vD=aD;vH=aH;vec4 p4=vec4(position,1.);vec3 n=normal;vL=normal;
#ifdef USE_INSTANCING
 vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));p4=instanceMatrix*p4;n=mat3(instanceMatrix)*(n/(sc*sc));vL=n;vP=p4.xyz;
#endif
#ifdef USE_INSTANCING_COLOR
 vC.rgb*=instanceColor;
#endif
 vec4 w=modelMatrix*p4;vW=w.xyz;vN=mat3(modelMatrix)*n;vec4 q=viewMatrix*w;`;
// uK = 1 draws a shape with no perspective of its own, which is what lets the impossible ones join up.
const V_END = `if(uK>0.){float cz=(viewMatrix*vec4(modelMatrix[3].xyz,1.)).z;q.xy*=mix(1.,q.z/cz,uK);}gl_Position=projectionMatrix*q;`;
const sh = (v, f, u, o) => new T.ShaderMaterial(Object.assign({vertexShader:v, fragmentShader:f, uniforms:Object.assign({}, LIGHT, u)}, o));
// pat may change base (colour), l (light), h (which way the lines run), or discard.
const inkMat = (pat = '', u = {}, o = {}) => sh(V_HEAD + `void main(){${V_MAIN}${V_END}}`, NOISE + INK + `varying vec4 vC,vD;varying vec2 vH;varying vec3 vP,vN,vW,vL;uniform vec3 uP[4];uniform float uOn,uS;${u.fn || ''}
void main(){vec3 E=normalize(cameraPosition-vW),N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 base=vC.rgb;vec2 h=vH;float l=lit(vW,N),d=distance(cameraPosition,vW);float edge=0.;
 ${pat}
 vec3 c=etch(base,l,h);c=mix(c,uInk,edge);c=mix(c,vec3(.86,.25,.12),uOn);gl_FragColor=vec4(page(c,d),1.);}`, Object.assign({uK:{value:0}, uOn:{value:0}, uS:{value:0}, uP:{value:PALS[0].map(col)}}, u.u), o);
const RIM = `edge=smoothstep(.2,.1,abs(dot(N,E)));`;                                        // a drawn outline on round things
const BOXH = `h=vec2(vP.x+vP.y+vP.z,vP.x-vP.y+vP.z*1.01)*6.;`;                             // slanted lines for blocks
const BOXE = `vec2 bq=abs(vD.xy),bw=fwidth(vD.xy);edge=max(smoothstep(bw.x*1.8+.0,bw.x*.6,1.-bq.x),smoothstep(bw.y*1.8,bw.y*.6,1.-bq.y));`; // and an outline on each face

/* ---------- making shapes ---------- */
function prep(g, c, o = {}) { // give plain geometry the colour, line direction and face edges the ink needs
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, C = new Float32Array(n * 4), H = new Float32Array(n * 2), D = new Float32Array(n * 4), k = col(c), P = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < n; i++) { C.set([k.r, k.g, k.b, o.f || 0], i * 4); const x = P.getX(i), y = P.getY(i), z = P.getZ(i); H.set(o.h ? o.h(x, y, z, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0) : [(x + y + z) * 5, (x - y + z) * 5], i * 2); if (uv) D.set([uv.getX(i) * 2 - 1, uv.getY(i) * 2 - 1, 1, 0], i * 4); }
  g.setAttribute('aC', new T.BufferAttribute(C, 4)); g.setAttribute('aH', new T.BufferAttribute(H, 2)); g.setAttribute('aD', new T.BufferAttribute(D, 4)); return g;
}
const paint = prep, flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
function merge(list) { const out = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['aC', 4], ['aH', 2], ['aD', 4]]) { const a = new Float32Array(list.reduce((n, g) => n + g.attributes[k].array.length, 0)); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, s)); } return out; }
function surf(fn, nu, nv, o) { // a curved sheet from a formula of u and v
  const m = (nu + 1) * (nv + 1), P = new Float32Array(m * 3), N = new Float32Array(m * 3), C = new Float32Array(m * 4), H = new Float32Array(m * 2), D = new Float32Array(m * 4), ix = [], e = 1e-3;
  for (let i = 0, k = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k++) {
    const u = i / nu, v = j / nv, p = fn(u, v), ua = Math.max(0, u - e), ub = Math.min(1, u + e), n = fn(ub, v).sub(fn(ua, v)).cross(fn(u, v + e).sub(fn(u, v - e))).normalize(), c = o.c(u, v);
    P.set([p.x, p.y, p.z], k * 3); N.set([n.x, n.y, n.z], k * 3); C.set([c.r, c.g, c.b, 0], k * 4); H.set(o.h(u, v), k * 2); D.set(o.d ? o.d(u, v, p) : [u, v, 1, 0], k * 4);
    if (i < nu && j < nv) { const a = k, b = k + nv + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['aC', C, 4], ['aH', H, 2], ['aD', D, 4]]) g.setAttribute(k, new T.BufferAttribute(a, s)); g.setIndex(ix); return g;
}
// How far a point is from a sheet, using a scatter of points taken from it.
function cloud(g, keep = () => true, max = 2600) {
  const P = g.attributes.position, N = g.attributes.normal, D = g.attributes.aD, id = []; for (let i = 0; i < P.count; i++) if (keep([D.getX(i), D.getY(i), D.getZ(i), D.getW(i)])) id.push(i);
  const st = Math.max(1, id.length / max), q = []; for (let k = 0; k < id.length; k += st) { const i = id[k | 0]; q.push(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); }
  const a = new Float32Array(q); return p => { let b = 1e9, k = 0; for (let i = 0; i < a.length; i += 6) { const x = p.x - a[i], y = p.y - a[i+1], z = p.z - a[i+2], d = x*x + y*y + z*z; if (d < b) { b = d; k = i; } } return Math.max(Math.abs((p.x - a[k]) * a[k+3] + (p.y - a[k+1]) * a[k+4] + (p.z - a[k+2]) * a[k+5]), Math.sqrt(b) - .07) - .012; };
}
const boxDist = B => p => { let m = 1e9; for (const b of B) { const x = Math.abs(p.x - b[0]) - b[3], y = Math.abs(p.y - b[1]) - b[4], z = Math.abs(p.z - b[2]) - b[5], d = Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0); if (d < m) m = d; } return m; };
function blocks(B, mat, cols) { const g = prep(new T.BoxGeometry(2, 2, 2), '#fff'), m = new T.InstancedMesh(g, mat, B.length), M = new T.Matrix4(); B.forEach((b, i) => { M.makeScale(b[3], b[4], b[5]).setPosition(b[0], b[1], b[2]); m.setMatrixAt(i, M); m.setColorAt(i, col(cols[b[6] || 0])); }); m.frustumCulled = false; return m; }
const ballGeo = (() => { let g; return () => { if (!g) { g = prep(new T.SphereGeometry(1, 48, 32), '#fff', {h:(x, y, z, u, v) => [v * 9, u * 18]}); g.shared = true; } return g; }; })();
const ball = (c, pat = RIM, u) => { const m = new T.Mesh(ballGeo(), inkMat(`base*=uTint;` + pat, {fn:'uniform vec3 uTint;' + (u?.fn || ''), u:{uTint:{value:col(c)}, ...(u?.u || {})}})); return m; };
function runners(w, at, n, size, c, speed, mat) { // little balls that travel round a world for ever
  const m = new T.InstancedMesh(ballGeo(), mat || inkMat(RIM), n), M = new T.Matrix4(); for (let i = 0; i < n; i++) m.setColorAt(i, col(c)); m.frustumCulled = false; let t = 0;
  const f = dt => { t += dt * speed; for (let i = 0; i < n; i++) { const p = at((t + i / n) % 1); m.setMatrixAt(i, M.makeScale(size, size, size).setPosition(p.x, p.y, p.z)); } m.instanceMatrix.needsUpdate = true; }; f(0); w.tick.push(f); w.frame.add(m); return m;
}

/* ---------- the worlds ---------- */
const BUILD = {
  klein(w, pal) {
    // A tube that starts at the base, leaves through its own side, bends over the top and swells into the bottle.
    const K = [[0,-.75,.41],[0,-.715,.33],[0,-.62,.235],[0,-.45,.165],[.06,-.24,.142],[.24,-.03,.14],[.5,.13,.14],[.76,.33,.14],[.8,.64,.14],[.55,.88,.14],[.22,.88,.14],[.02,.7,.15],[0,.5,.21],[0,.28,.4],[0,.02,.55],[0,-.28,.585],[0,-.55,.53],[0,-.71,.46],[0,-.75,.41]];
    const C = new T.CatmullRomCurve3(K.map(k => V(k[0], k[1], 0))), R = new T.CatmullRomCurve3(K.map(k => V(k[2], 0, 0))), n1 = K.length - 1, neck = Array.from({length:60}, (_, i) => C.getPoint((3 + i / 59 * 7) / n1));
    const fn = (u, v) => { const c = C.getPoint(u), a = C.getPoint(Math.max(0, u - .004)), b = C.getPoint(Math.min(1, u + .004)), tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1, r = R.getPoint(u).x, q = v * PI2; return V(c.x - ty / l * r * Math.cos(q), c.y + tx / l * r * Math.cos(q), r * Math.sin(q)); };
    const body = u => u * n1 > 12.3, win = V(-.56, -.08, 0), a = col(pal[0]), b = col(pal[1]);
    const g = surf(fn, 260, 72, {c:(u) => body(u) ? a : b, h:(u, v) => [u * 34, v * 22], d:(u, v, p) => { let k = 1; if (body(u)) { k = Math.min(...neck.map(q => q.distanceTo(p))) - .142; k = Math.min(k, p.distanceTo(win) - .25); } return [u * n1, v, k, body(u) ? 1 : 0]; }});
    w.frame.add(new T.Mesh(g, inkMat(`if(vD.z<0.)discard;
      if(vD.w>.5){vec2 g=vec2((vD.x-12.9)*2.,vD.y*22.),f=fract(g)-.5;f*=vec2(1.,1.);float m=max(abs(f.x),abs(f.y));if(vD.x>12.9&&vD.x<16.9&&m<.31&&vD.z>.05)discard;if(vD.x>12.9&&vD.x<16.9)edge=smoothstep(.36,.33,m);}
      else{vec2 g=floor(vec2(vD.x*3.,vD.y*8.));if(mod(g.x+g.y,2.)<.5)base=uP[2];}
      if(!gl_FrontFacing)base=mix(base,uP[3],.35);edge=max(edge,smoothstep(.022,.012,vD.z));edge=max(edge,smoothstep(.16,.08,abs(dot(N,E))));`, {u:{uP:{value:pal.map(col)}}}, {side:T.DoubleSide})));
    const inWin = d => d[0] > 12.9 && d[0] < 16.9 && Math.max(Math.abs((d[0] - 12.9) * 2 % 1 - .5), Math.abs(d[1] * 22 % 1 - .5)) < .1;
    w.sdf = cloud(g, d => d[2] > 0 && !inWin(d), 4200);
    w.path = loop([[0,-1.35,0],[0,-.9,0],[0,-.6,0],[.0,-.45,0],[.06,-.24,0],[.24,-.03,0],[.5,.13,0],[.76,.33,0],[.8,.64,0],[.55,.88,0],[.22,.88,0],[.02,.7,0],[-.02,.5,0],[-.14,.28,0],[-.31,.04,0],[-.58,-.09,0],[-.95,-.2,0],[-1.25,-.55,0],[-1.05,-1.1,0],[-.5,-1.45,0]], 220);
    w.gate = {p:V(0, .62, 0), n:V(0, -1, 0), R:.22, does:'flip'};
  },
  mobius(w, pal) {
    const at = (u, s, o) => { const a = u * PI2, h = a / 2, x = Math.cos(h), y = Math.sin(h), c = Math.cos(a), k = Math.sin(a), r = .74 + s * x - o * y; return V(c * r, s * y + o * x, k * r); };
    const g = surf((u, v) => at(u, (v - .5) * .62, 0), 240, 16, {c:() => col(pal[0]), h:(u, v) => [u * 44, v * 6], d:(u, v) => [u, v, 1, 0]});
    w.frame.add(new T.Mesh(g, inkMat(`float x=vD.x*28.,y=abs(vD.y-.5)*2.;vec2 f=vec2(fract(x)-.5,y);if(abs(f.x)<.3&&y<.6&&mod(floor(x),2.)<.5)discard;
      if(mod(floor(x),2.)<.5)base=uP[1];else if(y<.62){float t=fract(x)-.5;float s=gl_FrontFacing?1.:-1.;if(abs(y*.5)+t*s<.24&&t*s>-.22)base=uP[2];}
      if(y>.86)base=uP[3];edge=max(edge,smoothstep(.035,.02,abs(y-.86)));if(mod(floor(x),2.)<.5)edge=max(edge,smoothstep(.37,.33,abs(f.x))*step(y,.66));`, {u:{uP:{value:pal.map(col)}}}, {side:T.DoubleSide})));
    // twice round before you are back where you started, having flown over both "sides"
    w.path = Array.from({length:240}, (_, i) => at(i / 120, 0, .15)); w.sdf = cloud(g);
    runners(w, t => at(t * 2, .2, .035), 14, .035, pal[2], .012);
  },
  tri(w, pal) {
    const n = 5, F = [], P = [], N = [], C = [], D = [], c3 = [pal[2], pal[1], pal[0]].map(col), ax = {x:0, y:1, z:2}, cap = [];
    const quad = (a, b, c, d, nrm, k, out) => (out || F).push([[a, b, c], nrm, k, [[-1,-1],[1,-1],[1,1]]], [[a, c, d], nrm, k, [[-1,-1],[1,1],[-1,1]]]);
    const face = (axis, s, lo, hi, out) => { const i = ax[axis], j = (i + 1) % 3, k = (i + 2) % 3, v = (u, t) => { const p = [0, 0, 0]; p[i] = s > 0 ? hi[i] : lo[i]; p[j] = u ? hi[j] : lo[j]; p[k] = t ? hi[k] : lo[k]; return p; }, nr = [0, 0, 0]; nr[i] = s; s > 0 ? quad(v(0,0), v(1,0), v(1,1), v(0,1), nr, i, out) : quad(v(0,0), v(0,1), v(1,1), v(1,0), nr, i, out); };
    const all = (lo, hi, skip = '') => { for (const a of 'xyz') for (const s of [1, -1]) if (!skip.includes(a + (s > 0 ? '+' : '-'))) face(a, s, lo, hi); };
    all([-.5,-.5,-.5], [n+.5,.5,.5]); all([n-.5,.5,-.5], [n+.5,n+.5,.5], 'y-'); all([n-.5,n-.5,.5], [n+.5,n+.5,n+.5], 'z- x+');
    // the last bar's outer face is left partly open so the first bar can seem to join on in front of it
    const X = n + .5, y0 = n - .5, y1 = n + .5, z0 = n - 1.5, z1 = n - .5, z2 = n + .5; quad([X,y0,.5], [X,y1,.5], [X,y1,z0], [X,y0,z0], [1,0,0], 0); F.push([[[X,y0,z0],[X,y1,z0],[X,y1,z1]], [1,0,0], 0, [[-1,-1],[1,-1],[1,1]]]);
    cap.push([[[X,y0,z0],[X,y1,z1],[X,y0,z1]], [1,0,0], 0, [[-1,-1],[1,1],[-1,1]]]); quad([X,y0,z1], [X,y1,z1], [X,y1,z2], [X,y0,z2], [1,0,0], 0, cap);
    const mid = V(n * 5 / 6, n / 2, n / 6), sc = 1.3 / (.816 * n + .75);
    const make = L => { const P = [], N = [], C = [], D = [], H = []; for (const [t, nr, k, uv] of L) t.forEach((p, i) => { const q = V(...p).sub(mid).multiplyScalar(sc); P.push(q.x, q.y, q.z); N.push(...nr); C.push(c3[k].r, c3[k].g, c3[k].b, 0); D.push(0, 0, 1, 0); const o = p.filter((_, j) => j !== k); H.push((o[0] + o[1]) * 1.2, (o[0] - o[1]) * 1.2); }); const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['aC', C, 4], ['aD', D, 4], ['aH', H, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s)); return g; };
    const m = inkMat(`l=dot(abs(vL),vec3(.3,.84,.6));`, {}, {}); w.frame.add(new T.Mesh(make(F), m), w.cap = new T.Mesh(make(cap), m)); w.trick = [m];
    w.sdf = boxDist([[[-.5,-.5,-.5],[n+.5,.5,.5]],[[n-.5,.5,-.5],[n+.5,n+.5,.5]],[[n-.5,n-.5,.5],[n+.5,n+.5,n+.5]]].map(([a, b]) => { const p = V(...a).add(V(...b)).multiplyScalar(.5).sub(mid).multiplyScalar(sc), h = V(...b).sub(V(...a)).multiplyScalar(.5 * sc); return [p.x, p.y, p.z, h.x, h.y, h.z]; }));
    w.path = through([-1,-1,-1], [1,-1,0]);
  },
  stairs(w, pal) {
    const run = [[1,0,8],[0,1,8],[-1,0,4],[0,-1,4]], at = []; let x = 0, z = 0; for (const [dx, dz, n] of run) for (let i = 0; i < n; i++) { at.push([x, at.length / 6, z]); x += dx; z += dz; }
    const N = at.length, mid = V(4, 2, 4), c = V(0, 0, 0); at.forEach(p => c.add(V(...p))); c.divideScalar(N); mid.copy(c); mid.y -= .4; const sc = 1 / 4.9, h = 1.15, L = (p, o = 0) => V(p[0], p[1] + o, p[2]).sub(mid).multiplyScalar(sc);
    const B = at.map((p, i) => { const q = L(p, -h / 2); return [q.x, q.y, q.z, .5 * sc, h / 2 * sc, .5 * sc, i % 2]; }); const m = inkMat(BOXH.replace('*6.', '*9.') + `l=dot(abs(vL)/max(max(abs(vL.x),abs(vL.y)),abs(vL.z)),vec3(.3,1.,.62));if(abs(vL.y)<max(abs(vL.x),abs(vL.z)))base=mix(base,uP[1],.75);` + BOXE, {u:{uP:{value:pal.map(col)}}}); w.trick = [m];
    w.frame.add(blocks(B, m, [pal[0], pal[2]])); w.sdf = boxDist(B);
    const rm = inkMat(RIM); w.trick.push(rm); const end = V(at[0][0] + 4, at[0][1] + 4, at[0][2] + 4);
    runners(w, t => { const f = t * N, i = f | 0, k = f - i, a = V(...at[i]), b = i === N - 1 ? end : V(...at[i + 1]), p = a.lerp(b, k); return p.setY(p.y + .3 + Math.sin(k * Math.PI) * .28).sub(mid).multiplyScalar(sc); }, 8, .3 * sc, pal[2], .035, rm);
    w.path = through([-1,-1,-1], [1,-1,0]);
  },
  rooms(w, pal) {
    // one balcony with a flight of stairs, repeated so that three different directions are all "down"
    const M = [[.36,-.72,-.62,.44,.03,.22,0],[-.72,-.24,-.62,.14,.03,.22,0]]; for (let i = 0; i < 9; i++) { const x = -.1 - i * .055, y = -.7 + (i + 1) * .049; M.push([x - .027, y - .04, -.62, .028, .045, .15, i % 2]); }
    for (const x of [-.02, .3, .74]) for (const z of [-.8, -.44]) M.push([x, -.5, z, .026, .19, .026, 1]); M.push([.36,-.285,-.62,.44,.028,.22,2], [.36,-.235,-.62,.3,.022,.15,1]);
    for (const x of [.14, .52]) M.push([x, -.35, -.44, .05, .04, .02, 1]); const B = [];
    for (let k = 0; k < 3; k++) for (const s of [1, -1]) for (const b of M) { const q = [0, 1, 2].map(i => b[(i + k) % 3] * s), h = [0, 1, 2].map(i => b[3 + (i + k) % 3]); B.push([...q, ...h, b[6]]); }
    w.frame.add(blocks(B, inkMat(BOXH + BOXE), [pal[0], pal[1], pal[2]])); w.sdf = boxDist(B); w.path = through([.97,.05,-.25], [0,1,.2]);
    runners(w, t => { const k = Math.min(5, t * 6 | 0), f = t * 6 - k, i = f * 9 | 0, s = k % 2 ? -1 : 1, g = f * 9 - i, p = [-.1 - (i + g) * .055, -.7 + (i + 1) * .049 + .04 + Math.sin(g * Math.PI) * .03, -.62], r = k >> 1; return V(p[r % 3] * s, p[(1 + r) % 3] * s, p[(2 + r) % 3] * s); }, 18, .032, pal[2], .02);
  },
  gyroid(w, pal) {
    const K = 4.9, G = (x, y, z) => { x *= K; y = y * K + Math.PI / 2; z *= K; return Math.sin(x) * Math.cos(y) + Math.sin(y) * Math.cos(z) + Math.sin(z) * Math.cos(x); };
    const g = BUILD.gyro ||= (() => { const n = 30, s = 2.04 / n, P = [], E = .001, val = new Float32Array((n + 1) ** 3), id = (i, j, k) => (i * (n + 1) + j) * (n + 1) + k, q = i => -1.02 + i * s; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) val[id(i, j, k)] = G(q(i), q(j), q(k));
      const tets = [[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]], cr = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { const X = q(i + .5), Y = q(j + .5), Z = q(k + .5); if (X * X + Y * Y + Z * Z > 1.12) continue; const v = cr.map(c => val[id(i + c[0], j + c[1], k + c[2])]), p = cr.map(c => [q(i + c[0]), q(j + c[1]), q(k + c[2])]);
        for (const t of tets) { const a = t.filter(c => v[c] > 0), b = t.filter(c => v[c] <= 0); if (!a.length || !b.length) continue; const cut = (c, d) => { const f = v[c] / (v[c] - v[d]); return [0, 1, 2].map(m => p[c][m] + (p[d][m] - p[c][m]) * f); }, e = a.length === 2 ? [cut(a[0], b[0]), cut(a[0], b[1]), cut(a[1], b[1]), cut(a[1], b[0])] : a.length === 1 ? b.map(d => cut(a[0], d)) : a.map(c => cut(c, b[0]));
          const add = (x, y, z) => { const m = [0, 1, 2].map(c => (x[c] + y[c] + z[c]) / 3), gr = V(G(m[0] + E, m[1], m[2]) - G(m[0] - E, m[1], m[2]), G(m[0], m[1] + E, m[2]) - G(m[0], m[1] - E, m[2]), G(m[0], m[1], m[2] + E) - G(m[0], m[1], m[2] - E)), cr2 = V(...y).sub(V(...x)).cross(V(...z).sub(V(...x))); cr2.dot(gr) > 0 ? P.push(...x, ...y, ...z) : P.push(...x, ...z, ...y); }; add(e[0], e[1], e[2]); if (e[3]) add(e[0], e[2], e[3]); } }
      const N = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i+1], P[i+2]], v = V(G(x + E, y, z) - G(x - E, y, z), G(x, y + E, z) - G(x, y - E, z), G(x, y, z + E) - G(x, y, z - E)).normalize(); N.set([v.x, v.y, v.z], i); }
      const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.BufferAttribute(N, 3)); prep(o, '#fff', {h:(x, y, z) => [y * 9 + x * 3, (x + z) * 9]}); o.shared = true; return o; })();
    w.frame.add(new T.Mesh(g, inkMat(`float R=length(vP);if(R>1.)discard;base=gl_FrontFacing?uP[0]:uP[1];vec3 t=floor(vP*7.+20.);if(mod(t.x+t.y+t.z,2.)<.5)base=gl_FrontFacing?mix(uP[0],uP[1],.35):uP[2];edge=max(smoothstep(.972,.985,R),smoothstep(.16,.08,abs(dot(N,E))));`, {u:{uP:{value:pal.map(col)}}}, {side:T.DoubleSide})));
    w.sdf = p => Math.max(Math.abs(G(p.x, p.y, p.z)) / (K * 1.5), p.length() - 1.0) - .01; w.path = through([1,0,0], [0,1,.3]);
  },
  infinity(w, pal) {
    // tiles that get smaller for ever towards the equator, on both halves
    w.frame.add(ball('#fff', `vec2 z=vP.xz/(1.+abs(vP.y));float cw=uTime*.035;z=mat2(cos(cw),-sin(cw),sin(cw),cos(cw))*z;vec2 a=vec2(.32*sin(uTime*.06+uS),.26*cos(uTime*.047));vec2 nu=z-a,de=vec2(1.-dot(a,z),-(a.x*z.y-a.y*z.x));z=vec2(dot(nu,de),nu.y*de.x-nu.x*de.y)/dot(de,de);
      float par=0.,inv=0.;const float an=.5235988;float dd=1.4142136,rr=1.;vec2 m=vec2(-sin(an),cos(an));for(int i=0;i<34;i++){bool f=false;if(z.y<0.){z.y=-z.y;par++;f=true;}float q=dot(z,m);if(q>0.){z-=2.*q*m;par++;f=true;}vec2 e=z-vec2(dd,0.);float s=dot(e,e);if(s<rr*rr){z=vec2(dd,0.)+e*rr*rr/s;par++;inv++;f=true;}if(!f)break;}
      float r=length(z),odd=mod(par,2.),g=mod(inv,3.);base=g<.5?uP[0]:g<1.5?uP[1]:uP[2];if(odd<.5)base=mix(base,uP[3],.86);
      float pt=length(z-vec2(.0));if(pt<.13)base=odd<.5?uP[0]:uP[3];l=max(l,.3+.25*odd);float lim=abs(vP.y);base=mix(uP[3],base,smoothstep(.015,.05,lim));` + RIM, {u:{uP:{value:pal.map(col)}, uS:{value:w.s}}}));
    w.sdf = p => p.length() - 1; w.path = ringPath(1.3);
  },
  tesser(w, pal) {
    const vs = Array.from({length:16}, (_, i) => [0, 1, 2, 3].map(b => i >> b & 1 ? 1 : -1)), es = []; for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) if (!(i >> b & 1)) es.push([i, i | 1 << b, b]);
    const rod = new T.InstancedMesh(prep(new T.CylinderGeometry(1, 1, 1, 10, 1, true), '#fff', {h:(x, y, z, u, v) => [v * 12, u * 4]}), inkMat(RIM), 32), kn = new T.InstancedMesh(ballGeo(), inkMat(RIM), 16), M = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0);
    es.forEach((e, i) => rod.setColorAt(i, col([pal[0], pal[1], pal[0], pal[2]][e[2]]))); for (let i = 0; i < 16; i++) kn.setColorAt(i, col(i & 8 ? pal[2] : pal[0])); rod.frustumCulled = kn.frustumCulled = false; w.frame.add(rod, kn); let t = w.s;
    const f = dt => { t += dt * .35; const P = vs.map(v => { let [x, y, z, u] = v; const r = (a, b, k) => [a * Math.cos(k) - b * Math.sin(k), a * Math.sin(k) + b * Math.cos(k)]; [x, u] = r(x, u, t); [y, z] = r(y, z, t * .4); const s = .92 / (2.6 - u); return [V(x * s, y * s, z * s), s]; });
      P.forEach(([p, s], i) => { const r = .085 * s * 1.25; kn.setMatrixAt(i, M.makeScale(r, r, r).setPosition(p.x, p.y, p.z)); }); es.forEach(([a, b], i) => { const A = P[a][0], d = P[b][0].clone().sub(A), L = d.length(), r = .042 * (P[a][1] + P[b][1]) / 2 * 1.2; M.compose(A.clone().addScaledVector(d, .5), q.setFromUnitVectors(up, d.divideScalar(L || 1)), V(r, L, r)); rod.setMatrixAt(i, M); }); rod.instanceMatrix.needsUpdate = kn.instanceMatrix.needsUpdate = true; };
    f(0); w.tick.push(f); w.sdf = () => 9; w.path = through([0,0,1], [0,1,0]);
  },
  knot(w, pal) {
    const C = t => { const a = t * PI2 * 2, b = t * PI2 * 3, r = (2.15 + Math.cos(b)) / 3.7; return V(r * Math.cos(a), Math.sin(b) / 3.1, r * Math.sin(a)); }, fn = (u, v) => { const c = C(u), t = C(u + .002).sub(C(u - .002)).normalize(), n = V(c.x, 0, c.z).normalize(); n.addScaledVector(t, -n.dot(t)).normalize(); const b = t.clone().cross(n), q = v * PI2; return c.addScaledVector(n, .125 * Math.cos(q)).addScaledVector(b, .125 * Math.sin(q)); };
    const g = surf(fn, 300, 20, {c:() => col(pal[0]), h:(u, v) => [u * 90, v * 7]});
    w.frame.add(new T.Mesh(g, inkMat(`float x=vD.x*42.,y=vD.y*6.+vD.x*42.;float a=mod(floor(x),2.),b=mod(floor(y),2.);base=b<.5?uP[0]:uP[2];if(a<.5&&b<.5)base=uP[1];vec2 f=vec2(fract(x)-.5,fract(y)-.5);if(b<.5&&length(f*vec2(1.,.8))<.2)base=uP[3];edge=max(smoothstep(.46,.485,abs(f.y)),smoothstep(.2,.1,abs(dot(N,E))));`, {u:{uP:{value:pal.map(col)}}}, {side:T.DoubleSide})));
    w.sdf = cloud(g, undefined, 3000); w.path = through([0,1,0], [1,0,0]);
  },
  ribbon(w, pal) {
    const g = surf((u, v) => { const a = v * PI2, t = (.105 + u * .79) * Math.PI; return V(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)); }, 90, 120, {c:() => col(pal[0]), h:(u, v) => [u * 26 + v * 6, v * 30]});
    const cut = (tw, dir) => `float s=fract(vD.x*${tw}+vD.y*${dir}.);if(s>.58)discard;base=gl_FrontFacing?uP[0]:uP[2];float b=fract(vD.y*24.+vD.x*4.);if(s>.12&&s<.46&&b<.5)base=gl_FrontFacing?uP[1]:uP[0];edge=smoothstep(.04,.02,min(s,.58-s));`;
    const m = new T.Mesh(g, inkMat(cut('2.6', '2'), {u:{uP:{value:pal.map(col)}}}, {side:T.DoubleSide})), k = new T.Mesh(g, inkMat(cut('2.1', '-3'), {u:{uP:{value:[pal[1], pal[0], pal[3], pal[3]].map(col)}}}, {side:T.DoubleSide})); k.scale.setScalar(.66);
    const core = ball(pal[2], `if(mod(floor(vD.x*4.)+floor(vD.y*4.),2.)<.5)base=vec3(.95,.92,.84);` + RIM); core.scale.setScalar(.17); w.frame.add(m, k, core); w.tick.push(dt => { m.rotation.y += dt * .1; k.rotation.y -= dt * .16; });
    const s1 = cloud(g, d => Math.sin(d[0] * 9) > 2); w.sdf = p => p.length() - .19; w.path = through([0,1,0], [1,0,0], .34);
  },
  sponge(w, pal) {
    const B = [], S = .7, rec = (x, y, z, h, n, s) => { if (!n) { B.push([x, y, z, h, h, h, s]); return; } const k = h / 3; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) if (!!i + !!j + !!l > 1) rec(x + i * 2 * k, y + j * 2 * k, z + l * 2 * k, k, n - 1, n === 2 ? (!!i + !!j + !!l === 3 ? 1 : 0) : s); }; rec(0, 0, 0, S, 2, 0);
    w.frame.add(blocks(B, inkMat(BOXH + `vec2 u=abs(vD.xy);vec3 ap=abs(vP);if(max(ap.x,max(ap.y,ap.z))<.699){base=uP[2];l*=.8;}else{base=uP[0];if(max(u.x,u.y)<.3333)base=uP[3];}` + BOXE, {u:{uP:{value:pal.map(col)}}}), [pal[0], pal[1]]));
    w.sdf = boxDist(B); w.path = through([1,0,0], [0,1,0]);
  },
  star(w, pal) {
    const ic = new T.IcosahedronGeometry(1, 0).attributes.position, uniq = (L) => L.reduce((a, p) => (a.some(q => q.distanceTo(p) < .01) || a.push(p), a), []), I = uniq(Array.from({length:60}, (_, i) => V().fromBufferAttribute(ic, i))), D = Array.from({length:20}, (_, f) => [0, 1, 2].reduce((s, k) => s.add(V().fromBufferAttribute(ic, f * 3 + k)), V()).normalize());
    const L = [], cs = [pal[0], pal[1], pal[2]]; I.forEach((v, i) => { const e = V(0, 0, 1).cross(v).lengthSq() < .01 ? V(1, 0, 0) : V(0, 0, 1).cross(v).normalize(), f = v.clone().cross(e), ds = D.slice().sort((a, b) => b.dot(v) - a.dot(v)).slice(0, 5).sort((a, b) => Math.atan2(a.dot(f), a.dot(e)) - Math.atan2(b.dot(f), b.dot(e))); const opp = I.findIndex(q => q.dot(v) < -.99);
      ds.forEach((a, k) => { const b = ds[(k + 1) % 5], g = new T.BufferGeometry(), A = a.clone().multiplyScalar(.54), B = b.clone().multiplyScalar(.54); g.setAttribute('position', new T.Float32BufferAttribute([A.x, A.y, A.z, B.x, B.y, B.z, v.x * 1.02, v.y * 1.02, v.z * 1.02], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2)); L.push(prep(flat(g), cs[Math.min(i, opp) % 3], {h:(x, y, z, u, q) => [q * 14, (u + q) * 12]})); }); });
    w.frame.add(new T.Mesh(merge(L), inkMat(`float u=abs(vD.x)/(1.0001-(vD.y*.5+.5)),q=vD.y*.5+.5;edge=smoothstep(.93,.97,u);if(u<.5&&q>.08&&q<.5)base=uP[3];`, {u:{uP:{value:pal.map(col)}}}))); w.sdf = p => p.length() - .82; w.path = ringPath(1.3);
  },
  zoom(w, pal) {
    const g = prep(new T.TorusGeometry(.86, .12, 24, 120), pal[0], {h:(x, y, z, u, v) => [u * 60 + v * 4, v * 8]});
    w.frame.add(new T.Mesh(g, inkMat(`float s=mod(floor(vD.x*18.+vD.y*1.5),3.);base=s<.5?uP[0]:s<1.5?uP[2]:uP[1];` + RIM, {u:{uP:{value:pal.map(col)}}})), new T.Mesh(prep(new T.CircleGeometry(.8, 64), pal[0]), inkMat(`float r=length(vP.xy)+.0001,a=atan(vP.y,vP.x);float L=log(r)*2.6;vec2 g=vec2(L-uTime*.45+a*.9549,L*.6-a*2.8648+uTime*.1);float k=mod(floor(g.x)+floor(g.y),2.);if(k<.5||r<.06)discard;l=.95-.45*smoothstep(.8,.1,r);base=uP[3];h=vec2(a*3.,L);if(mod(floor(g.x),3.)<.5)base=uP[2];`, {u:{uP:{value:pal.map(col)}}}, {side:T.DoubleSide})));
    w.sdf = p => Math.hypot(Math.hypot(p.x, p.y) - .86, p.z) - .13; w.path = through([0,0,-1], [0,1,0]); w.gate = {p:V(0, 0, 0), n:V(0, 0, 1), R:.72, does:'size'};
  },
  sun(w, pal) {
    const b = ball(pal[1], `l=1.;float r=acos(clamp(dot(N,E),-1.,1.));float t=.5+.5*sin(r*22.-uTime*1.4);base=mix(uP[1],uP[0],smoothstep(.45,.55,t));edge=smoothstep(.16,.08,abs(dot(N,E)));`, {u:{uP:{value:pal.map(col)}}}); b.scale.setScalar(.72);
    const n = 64, c = prep(new T.ConeGeometry(.085, 1, 5).translate(0, .5, 0), '#fff'), m = new T.InstancedMesh(c, inkMat('l=1.;'), n), M = new T.Matrix4(), q = new T.Quaternion(); for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, a = i * 2.39996, s = Math.sqrt(1 - y * y), d = V(Math.cos(a) * s, y, Math.sin(a) * s), L = i % 2 ? .5 : .3; m.setMatrixAt(i, M.compose(d.clone().multiplyScalar(.76), q.setFromUnitVectors(V(0, 1, 0), d), V(1, L, 1))); m.setColorAt(i, col(i % 2 ? pal[1] : pal[3])); } m.frustumCulled = false;
    w.frame.add(b, m); w.sdf = p => p.length() - 1.02; w.path = ringPath(1.6);
  },
  hole(w, pal) {
    const b = ball(pal[3], `gl_FragColor=vec4(neg(vec3(.03)),1.);return;`); b.scale.setScalar(.3);
    const g = surf((u, v) => { const r = .3 + u * u * .95, a = v * PI2; return V(Math.cos(a) * r, -.34 / (r * 3.2) + .1, Math.sin(a) * r); }, 40, 120, {c:() => col(pal[0]), h:(u, v) => [u * 12, v * 40]});
    w.frame.add(b, new T.Mesh(g, inkMat(`float r=length(vP.xz),a=atan(vP.z,vP.x);float L=log(r);vec2 q=vec2(L*7.+uTime*.9,a*2.5465+L*3.+uTime*.5);if(mod(floor(q.x)+floor(q.y),2.)<.5)base=uP[3];else if(mod(floor(q.y),4.)<.5)base=uP[2];l=.95-.5*smoothstep(.7,.3,r);edge=smoothstep(1.225,1.24,r);`, {u:{uP:{value:pal.map(col)}}}, {side:T.DoubleSide}))); w.sdf = p => p.length() - .3; w.path = null;
  }
};

/* ---------- putting one world together ---------- */
const BILL_V = `varying vec2 vP;varying vec3 vW;void main(){vP=position.xy;vec4 c=modelMatrix*vec4(0.,0.,0.,1.);vW=c.xyz;float s=length(modelMatrix[0].xyz);vec4 m=viewMatrix*c;m.xy+=position.xy*s;gl_Position=projectionMatrix*m;}`;
function makeWorld(d) {
  const K = KINDS[d.t], pal = K.pals[d.pal % 4], rand = rng(d.seed), w = {d, K, s:d.seed % 97, tick:[]};
  const g = w.group = new T.Group(), tilt = w.tilt = new T.Group(), frame = w.frame = new T.Group(); g.add(tilt); tilt.add(frame);
  tilt.rotation.set((rand() - .5) * .5, rand() * 6, .1 + rand() * .35); if (d.t === 'mobius') tilt.rotation.set(.45, rand() * 6, .3); if (d.t === 'zoom') tilt.rotation.set(0, rand() * 6, 0); if (d.t === 'klein') tilt.rotation.set(0, rand() * 1.2 - .6, .14);
  BUILD[d.t](w, pal, rand);
  if (w.trick) tilt.rotation.set(0, 0, 0); else { const rate = {hole:0, zoom:.04, klein:.05, rooms:.05, sponge:.06, mobius:.04}[d.t] ?? .035; w.tick.push(dt => frame.rotation.y += dt * rate); }
  if (d.ring) { const m = new T.Mesh(prep(new T.RingGeometry(1.5, 2.1, 128, 1).rotateX(-Math.PI / 2), pal[0], {h:(x, y, z) => [Math.hypot(x, z) * 14, Math.atan2(z, x) * 8]}), inkMat(`float r=length(vP.xz),a=atan(vP.z,vP.x)*7.6394;float q=(r-1.5)/.6*4.;if(mod(floor(q)+floor(a),2.)<.5)discard;base=mod(floor(q),2.)<.5?uP[3]:uP[2];l=.95;`, {u:{uP:{value:pal.map(col)}}}, {side:T.DoubleSide})); const s = new T.Group(); s.add(m); s.rotation.set(.35, 0, .2); g.add(s); w.tick.push(dt => m.rotation.y += dt * .06); }
  for (let i = 0; i < (d.moons || 0); i++) { const m = ball(i % 2 ? pal[2] : pal[0], `if(mod(floor(vD.x*4.)+floor(vD.y*4.),2.)<.5)base=uTint.r<.8?vec3(.95,.92,.84):vec3(.17);` + RIM), R = (d.ring ? 2.4 : 1.7) + i * .4, sp = .18 / (1 + i * .5), sc = .1 + rand() * .07, tl = (rand() - .5) * .8; let t = rand() * 6; m.scale.setScalar(sc); g.add(m); const f = dt => { t += dt * sp; m.position.set(Math.cos(t) * R, Math.sin(t) * R * tl, Math.sin(t) * R); m.rotation.y = -t * 2; }; f(0); w.tick.push(f); }
  w.place = () => { g.position.set(d.x, d.y, d.z); g.scale.setScalar(d.r); g.updateMatrixWorld(true); }; w.place();
  w.dispose = () => { g.traverse(o => { if (o.geometry && !o.geometry.shared) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); g.removeFromParent(); };
  return w;
}
// The impossible ones turn to face you from afar, which is the only view that works. Close up they stop, and come apart.
const FACE = new T.Quaternion().setFromRotationMatrix((() => { const z = V(1, 1, 1).normalize(), x = V(1, 0, -1).normalize(); return new T.Matrix4().makeBasis(x, z.clone().cross(x), z); })()).invert(), _q = new T.Quaternion(), _c = V();
function trick(w, cam, dt) {
  const d = _c.copy(cam.position).sub(w.group.position).length() / w.d.r, k = Math.min(1, Math.max(0, (d - 2.6) / 1.1)), s = k * k * (3 - 2 * k); for (const m of w.trick) m.uniforms.uK.value = s; if (w.cap) w.cap.visible = s < .6;
  _q.copy(cam.quaternion).multiply(FACE); if (s >= 1) w.frame.quaternion.slerp(_q, w.settled ? 1 : 1 - Math.exp(-6 * dt)); else if (s > 0) { w.frame.quaternion.slerp(_q, 1 - Math.exp(-8 * s * dt)); w.settled = false; }
  if (s >= 1 && !w.settled && w.frame.quaternion.angleTo(_q) < .02 || w.first === undefined) { w.settled = s >= 1; if (w.first === undefined) w.frame.quaternion.copy(_q); w.first = 1; }
}
