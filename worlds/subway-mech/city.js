// Midtown: real building shapes, drawn with procedural facades. City data is in metres; the scene is in units of 27.5 m.
const UM = 27.5;
const SUN = new THREE.Vector3(-.72, .42, .55).normalize();
// ---------- air: haze that thickens with distance, thins with height and glows towards the sun
{ const C = THREE.ShaderChunk;
  const air = `vec3 airCol(vec3 d){ float s=max(dot(d,vec3(${SUN.x},${SUN.y},${SUN.z})),0.); float h=clamp(d.y,0.,1.);
    vec3 c=mix(vec3(.60,.70,.80),vec3(.17,.33,.62),pow(h,.55)); c=mix(c,vec3(.95,.80,.62),.42*pow(s,5.)*(1.-h*.6)); return c+vec3(1.,.82,.58)*.35*pow(s,40.); }`;
  C.airCol = air;
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vAir;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\nvAir = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vAir;\nuniform float fogDensity;uniform vec3 fogColor;\n' + air + '\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
  { float dist=length(vAir); vec3 dir=vAir/dist; float ya=cameraPosition.y, yb=ya+vAir.y; float k=1./16.; float dy=yb-ya;
    float col=abs(dy)<.01?exp(-ya*k):(exp(-ya*k)-exp(-max(yb,0.)*k))/(dy*k); float f=1.-exp(-dist*fogDensity*max(col,0.));
    gl_FragColor.rgb=mix(gl_FragColor.rgb, airCol(normalize(vec3(dir.x,max(dir.y,.0),dir.z))), f); }
  #endif`; }
const FACADE = `
varying vec3 vW; varying vec3 vWN; varying vec4 vI; varying float vCut;
uniform sampler2D uNear; uniform sampler2D uFar;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float pul(float x,float d,float w){w=max(w,1e-3);float a=x-w*.5,b=x+w*.5;return clamp(((floor(b)*d+min(fract(b),d))-(floor(a)*d+min(fract(a),d)))/w,0.,1.);}
vec3 ground(vec2 p){vec2 u=vec2((1200.-p.x)/2400.,1.-(1600.-p.y)/2400.);vec2 e=min(u,1.-u);float k=smoothstep(0.,.02,min(e.x,e.y));
 vec3 f=texture2D(uFar,vec2((7000.-p.x)/14000.,1.-(8000.-p.y)/14000.)).rgb; if(k<=0.)return f; return mix(f,texture2D(uNear,u).rgb,k);}
void facade(out vec3 col,out float rough,out float metal){
 float st=floor(vI.x+.5),hue=vI.y/255.,H=vI.z*2.; vec3 N=normalize(vWN);
 if(vCut>.5){ // torn-open floors
   float f=vW.y/3.7,sl=pul(f,.13,fwidth(f)); vec2 q=floor(vec2((vW.x+vW.z)/2.3,f)); float r=h1(q); col=mix(vec3(.05,.045,.04)+vec3(.16,.13,.10)*r*r,vec3(.42,.40,.37),sl); rough=.95;metal=0.;return;}
 if(abs(N.y)>.6){col=ground(vW.xz);col=mix(col,vec3(dot(col,vec3(.33)))*vec3(1.03,1.,.95),.72)*(.78+.3*vn(vW.xz*.35));rough=.93;metal=0.;return;}
 vec2 t=normalize(vec2(-N.z,N.x)); float u=dot(vW.xz,t)+hue*37.,y=vW.y; float bw,fh,wx,wy; vec3 wall,span; float gl=0.;
 if(st<.5){bw=mix(2.6,3.6,fract(hue*7.));fh=3.75;wx=.52;wy=.56; vec3 a=mix(vec3(.60,.53,.43),vec3(.70,.66,.58),fract(hue*5.));wall=mix(a,vec3(.47,.36,.27),step(.72,fract(hue*11.)));span=wall*.86;}
 else if(st<1.5){bw=mix(2.7,3.5,fract(hue*7.));fh=3.2;wx=.40;wy=.54;wall=mix(vec3(.36,.17,.115),vec3(.50,.33,.22),fract(hue*5.));wall=mix(wall,vec3(.62,.56,.47),step(.78,fract(hue*13.)));span=wall;}
 else if(st<2.5){bw=mix(2.4,4.,fract(hue*7.));fh=3.3;wx=.66;wy=.52;wall=mix(vec3(.64,.62,.58),vec3(.40,.35,.30),step(.55,fract(hue*9.)));span=wall*.8;}
 else if(st<3.5){bw=1.6;fh=3.9;wx=.90;wy=.80;wall=mix(vec3(.20,.23,.25),vec3(.42,.44,.45),fract(hue*5.));span=wall*.7;gl=1.;}
 else if(st<4.5){bw=2.85;fh=3.72;wx=.50;wy=.55;wall=vec3(.70,.655,.575);span=vec3(.30,.29,.275);}
 else {bw=2.7;fh=3.6;wx=.5;wy=.52;wall=y>270.?vec3(.62,.64,.66):vec3(.68,.67,.64);span=vec3(.42,.41,.40);}
 float cu=u/bw,cy=y/fh; vec2 fw=vec2(fwidth(cu),fwidth(cy)); vec2 id=floor(vec2(cu,cy));
 float mx=pul(cu,wx,fw.x),my=pul(cy+.12,wy,fw.y); float near=1.-smoothstep(.25,.9,max(fw.x,fw.y));
 if(st>3.5&&st<4.5&&y>320.&&y<386.){wall=vec3(.52,.55,.58);span=wall*.6;wy=.8;}
 float r=mix(.45,h1(id+hue*91.),near); vec3 win=gl>.5?mix(vec3(.10,.15,.19),vec3(.20,.27,.31),hue)*(.75+.5*r):mix(vec3(.030,.036,.044),vec3(.30,.27,.22),step(.80,r)*.75*near+.10*(1.-near));
 float nr=1.-smoothstep(.02,.10,max(fw.x,fw.y));
 if(nr>0.){ float lx=fract(cu)/wx,ly=fract(cy+.12)/wy; float in1=step(lx,1.)*step(ly,1.);
  float fr1=gl>.5?0.:max(max(step(lx,.07),step(.93,lx)),max(step(ly,.05),step(.95,ly))); fr1=max(fr1,gl>.5?0.:step(abs(ly-.52),.025)); if(st<3.5&&bw>3.)fr1=max(fr1,step(abs(lx-.5),.03));
  float refl=vn(vec2(cu*.9+hue*9.,cy*1.4+id.x*.7)); win=mix(win,win*.6+vec3(.10,.13,.17)*refl,nr*(1.-gl)); win=mix(win,mix(wall*.35,vec3(.22,.21,.19),hue),fr1*in1*nr);
  win*=1.-.65*nr*smoothstep(.72,1.,ly)*in1;
  float sill=step(.92,fract(cy+.12))*step(fract(cu),wx+.04); wall*=1.+.22*sill*nr*(1.-gl); float br=(st>.5&&st<1.5)?pul(y*4.4,.14,fwidth(y*4.4))*.22:pul(y/.95,.06,fwidth(y/.95))*.18; wall*=1.-br*nr*(1.-gl); span*=1.-br*nr;
  wall*=.90+.2*vn(vec2(u*1.3,y*1.9)); }
 if(st<3.5){float k=mix(.52,1.02,fract(hue*17.3));wall*=k;span*=k;} vec3 pier=wall; vec3 bay=mix(span,win,my); col=mix(pier,bay,mx);
 float g=mx*my; float grime=vn(vec2(u*.06,y*.035))*.7+vn(vec2(u*.7,y*.05))*.3; col*=mix(.80,1.10,grime);
 float ledge=smoothstep(2.6,2.2,abs(H-y-1.4))*step(st,2.4); col=mix(col,wall*1.06,ledge*.8*step(8.,H)); g*=1.-ledge;
 float shop=1.-smoothstep(4.6,5.,y); col=mix(col,mix(vec3(.05,.055,.06),wall*.7,1.-pul(u/6.2,.8,fwidth(u/6.2))),shop); 
 float ao=mix(.42,1.,smoothstep(-4.,min(H*.75,62.),y)); col*=ao;
 rough=mix(.9,gl>.5?.07:.16,g);metal=mix(0.,gl>.5?.72:.35,g)*mix(.6,1.,ao); if(st>4.5&&y>270.&&g<.5){metal=.8;rough=.35;}
 if(H>400.&&y>385.&&st>3.5){col=vec3(.42,.44,.46);metal=.6;rough=.4;}
}`;
// Every building can lean towards a torn-up street, sink, or vanish when its pieces take over.
const uTau = { value: 0 }, MOVE = { data: null, tex: null };
const LEAN = `attribute float bid; uniform sampler2D uMove; uniform float uTau;
void lean(out vec3 pv,out vec3 ax,out float an,out float sk,out float hide){ int i=int(bid+.5); ivec2 c=ivec2((i%128)*2,i/128); vec4 a=texelFetch(uMove,c,0),b=texelFetch(uMove,c+ivec2(1,0),0);
  pv=vec3(a.x,0.,a.y); hide=floor(a.w/64.); float s=max(uTau-a.z,0.); ax=normalize(vec3(b.y,0.,-b.x)+vec3(0.,1e-6,0.)); float k=1.-exp(-1.9*s)*(cos(4.6*s)+.41*sin(4.6*s)); an=b.z*k+step(1e-4,s)*step(1e-4,b.z)*.006*exp(-1.1*s)*sin(uTau*46.+a.x); sk=b.w*(1.-exp(-1.2*s*s)); }
vec3 turn(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}`;
const LEANPOS = 'if(hide>.5)transformed=vec3(0.,-900.,0.);else if(an!=0.||sk!=0.)transformed=pv+turn(transformed-pv,ax,an)-vec3(0.,sk,0.);';
function leanDepth() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uMove = { value: MOVE.tex }; s.uniforms.uTau = uTau; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LEAN).replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 pv,ax;float an,sk,hide;lean(pv,ax,an,sk,hide);' + LEANPOS); }; return m; }
function facadeMaterial(tex, chunk) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, envMapIntensity: .9 });
  m.onBeforeCompile = s => {
    s.uniforms.uNear = { value: tex.near }; if (!chunk) { s.uniforms.uMove = { value: MOVE.tex }; s.uniforms.uTau = uTau; } s.uniforms.uFar = { value: tex.far };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vWN; varying vec4 vI; varying float vCut;` + (chunk ? 'attribute vec3 iC;attribute vec3 iS;attribute vec4 iI;attribute float iM;attribute float iH;' : 'attribute vec4 inf;' + LEAN))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (chunk ? '' : 'vec3 pv,ax;float an,sk,hide;lean(pv,ax,an,sk,hide);if(an!=0.)objectNormal=turn(objectNormal,ax,an);'))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (chunk ? `vec3 q0=position*iS;vW=iC+vec3(q0.x*cos(iH)+q0.z*sin(iH),q0.y,-q0.x*sin(iH)+q0.z*cos(iH)); vWN=normal; vI=iI; { float b=normal.x>.5?1.:normal.x<-.5?2.:normal.z>.5?4.:normal.z<-.5?8.:16.; vCut=mod(floor(iM/b),2.)>.5&&normal.y>-.5?0.:1.; }` : 'vW=position; vWN=normal; vI=inf; vCut=0.;' + LEANPOS));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FACADE)
      .replace('#include <color_fragment>', 'vec3 fc;float fr,fm;facade(fc,fr,fm);diffuseColor.rgb=fc;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fr;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=fm;');
  };
  m.customProgramCacheKey = () => 'facade' + chunk; return m;
}
async function loadCity(step) {
  const bin = Uint8Array.from(atob(CITY.z), c => c.charCodeAt(0)); CITY.z = '';
  const raw = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); await step(.35);
  const [nw, nv, nt, nb] = CITY.n; let o = 0; const take = (T, n) => { const a = new T(raw, o, n); o += Math.ceil(n * T.BYTES_PER_ELEMENT / 4) * 4; return a; };
  const W = take(Int16Array, nw * 6), Wi = take(Uint16Array, nw), VV = take(Int16Array, nv * 3), Vi = take(Uint16Array, nv), nr = take(Int8Array, nv * 4), TR = take(Uint32Array, nt * 3), IN = take(Uint8Array, nb * 3);
  const Vn = nr;
  { const h = Math.ceil(nb / 128), d = MOVE.data = new Float32Array(256 * h * 4); for (const [i, x, z, t0, dx, dz, a, k] of CITY.move) d.set([x, z, t0, 0, dx, dz, a, k], i * 8); MOVE.tex = new THREE.DataTexture(d, 256, h, THREE.RGBAFormat, THREE.FloatType); MOVE.tex.needsUpdate = true; }
  // sort into map tiles so what's off screen isn't drawn; each breakable building gets its own
  const TS = 900, key = (x, z) => Math.floor(x / TS) + ',' + Math.floor(z / TS), tiles = new Map(), of = k => { let t = tiles.get(k); if (!t) tiles.set(k, t = { w: [], t: [] }); return t; };
  for (let i = 0; i < nw; i++) of(key(W[i * 6] / 4, W[i * 6 + 1] / 4, Wi[i])).w.push(i);
  for (let i = 0; i < nt; i++) { const v = TR[i * 3]; of(key(VV[v * 3] / 4, VV[v * 3 + 2] / 4, Vi[v])).t.push(i); }
  const out = []; const map = new Int32Array(nv).fill(-1);
  for (const [k, T] of tiles) {
    const used = []; for (const i of T.t) for (let j = 0; j < 3; j++) { const v = TR[i * 3 + j]; if (map[v] < 0) { map[v] = used.length; used.push(v); } }
    const n = T.w.length * 4 + used.length, P = new Float32Array(n * 3), N = new Int8Array(n * 4), I = new Uint8Array(n * 4), D = new Uint16Array(n), X = new Uint32Array(T.w.length * 6 + T.t.length * 3); let a = 0, x = 0;
    for (const i of T.w) { const q = i * 6, x0 = W[q] / 4, z0 = W[q + 1] / 4, x1 = W[q + 2] / 4, z1 = W[q + 3] / 4, y0 = W[q + 4] / 8, y1 = W[q + 5] / 8, l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / l * 127, nz = -(x1 - x0) / l * 127, b = Wi[i] * 3;
      P.set([x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0], a * 3); for (let j = 0; j < 4; j++) { N[(a + j) * 4] = nx; N[(a + j) * 4 + 2] = nz; I.set([IN[b], IN[b + 1], IN[b + 2], 0], (a + j) * 4); D[a + j] = Wi[i]; } X.set([a, a + 2, a + 1, a, a + 3, a + 2], x); a += 4; x += 6; }
    const base = a; for (const v of used) { P.set([VV[v * 3] / 4, VV[v * 3 + 1] / 8, VV[v * 3 + 2] / 4], a * 3); N.set([Vn[v * 3], Vn[v * 3 + 1], Vn[v * 3 + 2], 0], a * 4); const b = Vi[v] * 3; I.set([IN[b], IN[b + 1], IN[b + 2], 1], a * 4); D[a] = Vi[v]; a++; }
    for (const i of T.t) for (let j = 0; j < 3; j++) X[x++] = base + map[TR[i * 3 + j]]; for (const v of used) map[v] = -1;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('inf', new THREE.BufferAttribute(I, 4)); g.setAttribute('bid', new THREE.BufferAttribute(D, 1)); g.setIndex(new THREE.BufferAttribute(X, 1)); g.computeBoundingSphere();
    out.push({ g });
  }
  // rooftop water tanks on older mid-rise buildings
  const tanks = [], seen = new Set([...CITY.smash, ...CITY.move.map(m => m[0])]); for (let i = 0; i < nt; i++) { const a = TR[i * 3], b = Vi[a], q = TR[i * 3 + 1], r = TR[i * 3 + 2]; if (seen.has(b) || IN[b * 3] > 1 || IN[b * 3 + 2] < 9 || IN[b * 3 + 2] > 48 || Vn[a * 3 + 1] < 120) continue;
    const ax = VV[a * 3] / 4, az = VV[a * 3 + 2] / 4, bx = VV[q * 3] / 4, bz = VV[q * 3 + 2] / 4, cx = VV[r * 3] / 4, cz = VV[r * 3 + 2] / 4, A = Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax)) / 2; if (A < 55 || Math.hypot(ax, az - 300) > 950) continue; seen.add(b); if ((b * 7919) % 10 < 6) tanks.push([(ax + bx + cx) / 3, VV[a * 3 + 1] / 8, (az + bz + cz) / 3, b]); }
  return { parts: out, tanks, info: IN };
}
