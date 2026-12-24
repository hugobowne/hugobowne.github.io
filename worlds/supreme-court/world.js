// The ring: 2,400 round windows around a courtyard, and one close-up window that can be any of them.
(function (root) {
'use strict';
root.makeWorld = function (THREE, canvas) {
const { AROUND, FLOORS, N } = root.Sim, SLOTS = 128, S = 3.6, R = SLOTS * S / (2 * Math.PI), BASE = 7, TOP = BASE + FLOORS * S, HOLE = 1.25, YOU = -2;
const V3 = THREE.Vector3, gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
gl.outputColorSpace = THREE.LinearSRGBColorSpace; let ratio = Math.min(devicePixelRatio || 1, 1.75); gl.setPixelRatio(ratio);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .3, 900); cam.rotation.order = 'YXZ';
const slotOf = c => c + 2 * Math.floor(c / 30) + 1.5, angOf = c => slotOf(c) * Math.PI * 2 / SLOTS;
const place = i => { const c = i % AROUND, f = Math.floor(i / AROUND), a = angOf(c); return { a, y: BASE + (f + .5) * S, c, f }; };
const jut = i => { const x = Math.sin(i * 127.1 + 3.3) * 43758.5; return (x - Math.floor(x)); };
const podPos = i => { const p = place(i), r = R - Math.floor(jut(i) * 4) * .24; return new V3(Math.sin(p.a) * r, p.y, -Math.cos(p.a) * r); };

// ---------- light shared by everything
const U = { uT: { value: 0 }, uSun: { value: new V3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uSkyT: { value: new THREE.Color() }, uSkyL: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uStars: { value: 0 }, uRain: { value: 0 }, uLit: { value: 1 }, uFocus: { value: -1 }, uStand: { value: 0 }, uHaze: { value: new THREE.Color() }, uHz: { value: 1 }, uAt: { value: null }, uDay: { value: 1 }, uHush: { value: 0 }, uFall: { value: 1 }, uHoleP: { value: new V3(0, -999, 0) } };
const LIGHT = `
uniform float uT,uStars,uRain,uLit,uFocus,uStand,uHz,uDay,uHush; uniform vec3 uSun,uSunC,uSkyT,uSkyL,uAmb,uGnd,uHaze;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
// the ring throws its own curved shadow across itself and the yard
float sunAt(vec3 p){vec2 d=uSun.xz;float l=length(d);if(l<.001)return 1.;d/=l;float b=dot(p.xz,d),c=dot(p.xz,p.xz)-${(R + 1).toFixed(2)}*${(R + 1).toFixed(2)};float t=-b+sqrt(max(0.,b*b-c));return smoothstep(-1.4,1.4,p.y+t*uSun.y/l-${(TOP + 2.4).toFixed(2)});}
vec3 haze(vec3 c,float d,float y){float f=(1.-exp(-d*.0042*uHz))*mix(1.,.55,clamp(y/90.,0.,1.));return mix(c,uHaze,f);}
vec3 lampC(float k){return mix(vec3(1.,.70,.34),mix(vec3(1.,.56,.40),vec3(1.,.86,.56),fract(k*7.)),.55);}
vec3 tone(vec3 c){c=max(c,0.);c=c*(1.+c*.12)/(1.+c*.42);return pow(c,vec3(.94));}
`;
const mat = (vs, fs, o = {}) => new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U, o.uniforms || {}), vertexShader: LIGHT + vs, fragmentShader: LIGHT + fs }, (delete o.uniforms, o)));

// ---------- sky
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 40, 24), mat(`varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`, `
varying vec3 vD;void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uSkyL,uSkyT,smoothstep(.12,.95,y));
 vec2 q=d.xz/(.32+y)*1.5;float n=fbm(q*1.15+uT*.006+vec2(3.,1.));float n2=fbm(q*2.3-uT*.008+n*1.5);float cl=smoothstep(.46-.3*uRain,.86-.2*uRain,n*.62+n2*.46);
 vec3 cc=mix(uSkyL*1.12+uSunC*.12,uHaze*1.05,.35)+uSunC*.20*pow(max(0.,dot(d,uSun)*.5+.5),4.);c=mix(c,cc,cl*(.62+.3*uRain)*(1.-.45*uStars));
 float s=max(0.,dot(d,normalize(uSun)));c+=uSunC*(pow(s,500.)*2.5+pow(s,18.)*.22)*(1.-uRain)*(1.-uStars);
 if(uStars>.01){vec2 g=vec2(atan(d.z,d.x)*60.,d.y*95.);vec2 id=floor(g);float r=h1(id);vec2 f=fract(g)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.6;float st=step(.955,r)*smoothstep(.13,.0,length(f*vec2(max(.2,sqrt(1.-d.y*d.y)),1.)))*(.55+.45*sin(uT*(1.+r*3.)+r*90.));c+=st*uStars*(1.-cl)*vec3(.9,.95,1.1);
  float m=dot(d,normalize(vec3(-.30,.72,-.62)));c=mix(c,vec3(1.,.95,.84)*(.93+.1*fbm(d.xy*40.)),smoothstep(.99905,.9993,m)*uStars);c+=vec3(.5,.55,.8)*pow(max(m,0.),240.)*.35*uStars;}
 gl_FragColor=vec4(tone(c),1.);}`, { side: THREE.BackSide, depthWrite: false })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

// ---------- one office from outside: a plate with a round hole, a deep lip, four sides
function podGeo(seg, edge = 1.74) {
  const P = [], NN = [], K = [], I = []; const add = (x, y, z, nx, ny, nz, k) => { P.push(x, y, z); NN.push(nx, ny, nz); K.push(k); return P.length / 3 - 1; };
  const sq = a => { const c = Math.cos(a), s = Math.sin(a), n = 7, r = 1 / Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), 1 / n); return [c * r * edge, s * r * edge]; };
  const ring = (f, k) => { const a = []; for (let i = 0; i <= seg; i++) a.push(f(i / seg * Math.PI * 2, k)); return a; }, join = (a, b) => { for (let i = 0; i < seg; i++) I.push(a[i], b[i], a[i + 1], b[i], b[i + 1], a[i + 1]); };
  const c = Math.cos, s = Math.sin, B = .16;
  const lipIn = ring(a => add(c(a) * HOLE, s(a) * HOLE, -.62, -c(a), -s(a), 0, 1)), lipOut = ring(a => add(c(a) * HOLE, s(a) * HOLE, .1, -c(a), -s(a), .15, 1));
  const bz0 = ring(a => add(c(a) * HOLE, s(a) * HOLE, .1, -c(a) * .5, -s(a) * .5, .85, 0)), bz1 = ring(a => add(c(a) * (HOLE + .09), s(a) * (HOLE + .09), .14, 0, 0, 1, 0)), bz2 = ring(a => add(c(a) * (HOLE + B), s(a) * (HOLE + B), 0, c(a) * .7, s(a) * .7, .7, 0));
  const pl0 = ring(a => add(c(a) * (HOLE + B), s(a) * (HOLE + B), 0, 0, 0, 1, 0)), pl1 = ring(a => { const q = sq(a); return add(q[0] * .965, q[1] * .965, 0, 0, 0, 1, 0); }), pl2 = ring(a => { const q = sq(a); return add(q[0], q[1], -.07, q[0] * .5, q[1] * .5, .5, 2); }), pl3 = ring(a => { const q = sq(a), l = Math.hypot(...q); return add(q[0], q[1], -1.2, q[0] / l, q[1] / l, 0, 2); });
  join(lipIn, lipOut); join(bz0, bz1); join(bz1, bz2); join(pl0, pl1); join(pl1, pl2); join(pl2, pl3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}
// Twelve slices of the ring, so a phone only draws the ones in view. Windows are stored column by column.
const SL = 12, PER = N / SL, J = i => (i % AROUND) * FLOORS + Math.floor(i / AROUND);
const live = new Float32Array(N * 4), info = new Float32Array(N * 4), liveA = [], infoA = [];   // light, here, asking, caret / number, chance, wall, face
for (let k = 0; k < SL; k++) { liveA.push(new THREE.InstancedBufferAttribute(live.subarray(k * PER * 4, (k + 1) * PER * 4), 4).setUsage(THREE.DynamicDrawUsage)); infoA.push(new THREE.InstancedBufferAttribute(info.subarray(k * PER * 4, (k + 1) * PER * 4), 4)); }
const slices = (g, m) => liveA.map((a, k) => { const q = new THREE.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); q.setAttribute('aL', a); q.setAttribute('aI', infoA[k]); const e = new THREE.InstancedMesh(q, m, PER); scene.add(e); return e; });
const PODFS = (one) => `
varying vec3 vP,vW,vN;varying float vK;varying vec4 vL,vI;
void main(){vec3 n=normalize(vN);float k=vI.y;vec3 al=mix(vec3(.86,.31,.235),vec3(.93,.43,.31),fract(k*5.));al=mix(al,vec3(.80,.235,.25),step(.82,k)*.8);al=mix(al,vec3(.95,.55,.40),step(k,.10)*.75);
 float st=fbm(vec2(vP.x*2.+k*40.,vP.y*.7+k*9.));al*=.88+.22*st;al*=1.-.16*smoothstep(1.35,1.74,max(abs(vP.x),abs(vP.y)));
 float r=length(vP.xy);float sh=sunAt(vW);float nd=max(0.,dot(n,uSun));
 float hg=clamp(vW.y/${TOP.toFixed(1)},0.,1.);float ao=mix(.62,1.,hg);if(vK>1.5)ao*=mix(.35,1.,smoothstep(-1.1,0.,vP.z));if(vK>.5&&vK<1.5)ao*=mix(.45,.95,smoothstep(-.6,.1,vP.z));
 // the plate's own shadow under the rim
 float un=(vK<.5)?smoothstep(.0,.55,length(vP.xy-vec2(0.,-.12))-1.36)*.25+.78:1.;
 vec3 c=al*(uAmb*(.55+.45*n.y+.25*hg)*ao*un+uGnd*(.5-.5*n.y)*(1.2-hg)*ao*.8+uSunC*nd*sh*1.25);
 vec3 lc=lampC(k);float L=vL.x*vL.x*(3.-2.*min(vL.x,1.));
 if(vK>.5&&vK<1.5)c+=al*lc*L*(1.7-1.1*smoothstep(-.6,.12,vP.z))*(1.1-.4*n.y);else if(vK<.5)c+=al*lc*L*(.85*exp(-max(0.,r-1.25)*4.6));
 c+=al*vec3(1.,.55,.32)*uLit*.085*(1.-uDay*.75)*(1.-uHush);
 c=haze(c,length(vW-cameraPosition),vW.y);gl_FragColor=vec4(tone(c),1.);}`;
const PODVS = one => `
attribute float aK;${one ? 'uniform vec4 oL,oI;' : 'attribute vec4 aL,aI;'}varying vec3 vP,vW,vN;varying float vK;varying vec4 vL,vI;
void main(){${one ? 'vL=oL;vI=oI;mat4 m=modelMatrix;' : 'vL=aL;vI=aI;mat4 m=modelMatrix*instanceMatrix;'}vP=position;vK=aK;vec4 w=m*vec4(position,1.);vW=w.xyz;vN=mat3(m)*normal;gl_Position=projectionMatrix*viewMatrix*w;${one ? '' : 'if(abs(aI.x-uFocus)<.5)gl_Position=vec4(2.,2.,2.,1.);'}}`;
const pods = slices(podGeo(20), mat(PODVS(false), PODFS()));

// ---------- what you see through each window from far away: a small room with somebody in it
const AT = { cols: 8, rows: 6, w: 128, h: 152 }, atlas = document.createElement('canvas'); atlas.width = AT.cols * AT.w; atlas.height = AT.rows * AT.h; const atx = atlas.getContext('2d'); const atT = new THREE.CanvasTexture(atlas); atT.minFilter = THREE.LinearMipmapLinearFilter; atT.colorSpace = THREE.NoColorSpace; U.uAt.value = atT;
const wins = slices(new THREE.CircleGeometry(HOLE + .02, 20), mat(`
attribute vec4 aL,aI;varying vec4 vL,vI;varying vec3 vP,vC,vW;void main(){vL=aL;vI=aI;vec3 p=position;p.z=-.5;vP=p;vec4 w=instanceMatrix*vec4(p,1.);vW=w.xyz;vC=(vec4(cameraPosition-instanceMatrix[3].xyz,0.)*instanceMatrix).xyz;gl_Position=projectionMatrix*viewMatrix*w;if(abs(aI.x-uFocus)<.5)gl_Position=vec4(2.,2.,2.,1.);}`, `
uniform sampler2D uAt;varying vec4 vL,vI;varying vec3 vP,vC,vW;
vec3 wall(float k){if(k<.5)return vec3(.87,.45,.34);if(k<1.5)return vec3(.26,.49,.53);if(k<2.5)return vec3(.91,.69,.33);if(k<3.5)return vec3(.48,.36,.58);if(k<4.5)return vec3(.81,.36,.41);if(k<5.5)return vec3(.41,.56,.39);return vec3(.89,.78,.66);}
void main(){vec3 rd=normalize(vP-vC),ro=vP;vec3 b=vec3(1.75,1.7,-3.6);
 float tx=(sign(rd.x)*b.x-ro.x)/rd.x,ty=(sign(rd.y)*b.y-ro.y)/rd.y,tz=(b.z-ro.z)/rd.z;float t=min(min(tx,ty),tz);vec3 h=ro+rd*t;vec3 wc=wall(vI.z);
 float bk=step(tz,min(tx,ty));vec3 al=bk>.5?wc:(ty<tx?(rd.y<0.?vec3(.42,.25,.22):wc*.8):wc*.72);
 float ask=vL.z*(.5+.5*sin(uT*3.1+vI.y*40.));float L=vL.x*(1.-.62*vL.z*smoothstep(.2,.8,ask));L=max(0.,L);
 vec3 lc=lampC(vI.y);float d=length(h-vec3(-.75,1.05,-2.6));vec3 warm=al*lc*(1.45*exp(-d*.62)+.55)+lc*.9*exp(-d*d*3.);
 // shelf and screen
 vec3 cool=al*(uAmb*.24+vec3(.02,.025,.06));float sc=bk*step(abs(h.x-.95),.42)*step(abs(h.y+.45),.3);warm=mix(warm,vec3(.62,.95,.95),sc);cool=mix(cool,vec3(.10,.27,.34),sc*step(.35,vI.y));
 float sf=bk*step(abs(h.y-.28),.045)*step(.25,h.x);warm*=1.-.6*sf;
 float zp=mix(-1.35,-.75,uStand);float tp=(zp-ro.z)/rd.z;vec3 q=ro+rd*tp;vec2 uv=vec2(q.x/2.9+.5,(q.y+.36*1.)/3.44+.5);uv.y+=(1.-vL.y)*.5;
 if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.&&vL.y>.02){vec2 cell=vec2(mod(vI.w,8.),floor(vI.w/8.));vec2 au=(vec2(cell.x,5.-cell.y)+vec2(uv.x*.98+.01,uv.y*.98+.01))/vec2(8.,6.);vec4 p=texture2D(uAt,au);warm=mix(warm,p.rgb/max(p.a,.01)*(.55+lc*.62),p.a*vL.y);cool=mix(cool,p.rgb*(uAmb*.30+vec3(.02,.03,.07)),p.a*vL.y);}
 vec3 c=mix(cool,warm*(1.42-.12*uDay)+lc*.10,clamp(L,0.,1.))+warm*max(0.,L-1.)*.6;
 // glass
 float fr=.06+.5*pow(1.-abs(rd.z),3.);vec3 rf=mix(uSkyL,uSkyT,.3+.4*vP.y/1.25);c+=rf*fr*(.8-.45*min(L,1.));c+=uSunC*.10*sunAt(vW)*smoothstep(.2,1.2,vP.y+vP.x*.5)*uDay;
 // an agent at the window: a caret, there for as long as it takes to answer somebody
 float ca=vL.w*step(abs(vP.x+.0),.10)*step(abs(vP.y),.92);c=mix(c,vec3(1.,1.,1.)*1.25,ca);
 c*=1.-uHush*.55*(1.-vL.z);
 float r=length(vP.xy);c*=1.-.5*smoothstep(1.02,1.27,r);c=haze(c,length(vW-cameraPosition),vW.y);gl_FragColor=vec4(tone(c),1.);}`));
{ const m = new THREE.Matrix4(), e = new THREE.Euler(); for (let i = 0; i < N; i++) { const p = place(i), q = podPos(i); m.makeRotationFromEuler(e.set(0, -p.a, 0)); m.setPosition(q); const j = J(i), k = Math.floor(j / PER); pods[k].setMatrixAt(j % PER, m); wins[k].setMatrixAt(j % PER, m); } }

// ---------- everything that isn't a window: wall behind, floors, stairs, arcade, parapet
const flat = (col, extra = '') => mat(`varying vec3 vW,vN;varying vec3 vCol;void main(){mat4 m=modelMatrix;
#ifdef USE_INSTANCING
 m=modelMatrix*instanceMatrix;
#endif
 vCol=vec3(1.);
#ifdef USE_INSTANCING_COLOR
 vCol=instanceColor;
#endif
 vec4 w=m*vec4(position,1.);vW=w.xyz;vN=mat3(m)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`, `varying vec3 vW,vN,vCol;uniform vec3 uC,uHoleP;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 al=uC*vCol*(.9+.2*fbm(vec2(atan(vW.x,vW.z)*40.,vW.y*.6)));${extra}float hg=clamp(vW.y/${TOP.toFixed(1)},0.,1.);vec3 c=al*(uAmb*(.55+.45*n.y+.2*hg)*mix(.6,1.,hg)+uGnd*(.5-.5*n.y)*.6+uSunC*max(0.,dot(n,uSun))*sunAt(vW)*1.25+vec3(1.,.55,.32)*uLit*.09*(1.-uDay*.75)*(1.-uHush));c=haze(c,length(vW-cameraPosition),vW.y);gl_FragColor=vec4(tone(c),1.);}`, { uniforms: { uC: { value: new THREE.Color(...col) } }, side: THREE.DoubleSide });
const back = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.15, R + 1.15, TOP - BASE + 1, 128, 1, true), flat([.34, .10, .12], 'if(distance(vW,uHoleP)<3.4)discard;')); back.position.y = (TOP + BASE) / 2; scene.add(back);
const rim = new THREE.Mesh(new THREE.CylinderGeometry(R - .5, R - .5, 1.6, 128, 1, true), flat([.95, .55, .42])); rim.position.y = TOP + .8; scene.add(rim);
const rimTop = new THREE.Mesh(new THREE.RingGeometry(R - .5, R + 9, 128), flat([.93, .52, .40])); rimTop.rotation.x = -Math.PI / 2; rimTop.position.y = TOP + 1.6; scene.add(rimTop);
const sill0 = new THREE.Mesh(new THREE.CylinderGeometry(R - .75, R - .75, .9, 128, 1, true), flat([.95, .55, .42])); sill0.position.y = BASE - .3; scene.add(sill0);
const soffit = new THREE.Mesh(new THREE.RingGeometry(R - .75, R + 7, 128), flat([.55, .2, .2])); soffit.rotation.x = -Math.PI / 2; soffit.position.y = BASE - .74; scene.add(soffit);
const arc = new THREE.Mesh(new THREE.CylinderGeometry(R + 6.5, R + 6.5, BASE, 128, 1, true), flat([.55, .24, .2], 'float w=fract(atan(vW.x,vW.z)*20.37);al=mix(al,vec3(1.,.72,.42)*(.5+1.6*uLit*(1.-uDay*.6)),step(.12,w)*step(w,.88)*step(.6,vW.y)*step(vW.y,5.4)*.6);')); arc.position.y = BASE / 2 - .3; scene.add(arc);
{ const n = SLOTS / 2, g = new THREE.CylinderGeometry(.42, .55, BASE, 10), me = new THREE.InstancedMesh(g, flat([.95, .56, .43]), n), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; m.makeTranslation(Math.sin(a) * (R - .2), BASE / 2 - .4, -Math.cos(a) * (R - .2)); me.setMatrixAt(i, m); } me.frustumCulled = false; scene.add(me); }
// four stair towers in cobalt, one flight to each floor
{ const n = 4 * FLOORS * 2, me = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), flat([1, 1, 1]), n), m = new THREE.Matrix4(), e = new THREE.Matrix4(), col = new THREE.Color(); let k = 0; for (let g = 0; g < 4; g++) { const a = (g * 32 + 32 - .5) * Math.PI * 2 / SLOTS + Math.PI / SLOTS; for (let f = 0; f < FLOORS; f++) { m.makeRotationY(-a); m.setPosition(Math.sin(a) * (R - .3), BASE + f * S + .1, -Math.cos(a) * (R - .3)); me.setMatrixAt(k, m.clone().multiply(e.makeScale(6.6, .3, 2.4))); me.setColorAt(k++, col.setRGB(.93, .5, .4)); const t = new THREE.Matrix4().makeRotationZ((f % 2 ? 1 : -1) * .56); t.setPosition(0, S / 2 + .1, .35); me.setMatrixAt(k, m.clone().multiply(t).multiply(e.makeScale(6.3, .34, 1.3))); me.setColorAt(k++, col.setRGB(.13, .32, .74)); } } me.frustumCulled = false; scene.add(me); }

// ---------- the yard
{ const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), r = root.Sim.rng(9), P2 = Math.PI * 2; x.fillStyle = '#e2a184'; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512);
  for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(0, 0, 512 - i * 13, 0, P2); x.strokeStyle = i % 2 ? 'rgba(120,40,40,.16)' : 'rgba(255,230,200,.13)'; x.lineWidth = 2; x.stroke(); } for (let i = 0; i < 128; i++) { x.save(); x.rotate(i / 128 * P2); x.fillStyle = 'rgba(120,40,40,.10)'; x.fillRect(0, -1, 512, 2); x.restore(); }
  for (let q = 0; q < 4; q++) { x.save(); x.rotate(q * Math.PI / 2 + Math.PI / 4); x.beginPath(); x.arc(0, 0, 400, .13, Math.PI / 2 - .13); x.arc(0, 0, 150, Math.PI / 2 - .34, .34, true); x.closePath(); x.fillStyle = '#4f7d55'; x.fill(); x.lineWidth = 9; x.strokeStyle = '#f0c3a2'; x.stroke(); x.clip(); for (let i = 0; i < 700; i++) { x.fillStyle = r() < .5 ? 'rgba(130,170,90,.3)' : 'rgba(30,70,60,.25)'; x.beginPath(); x.ellipse((r() - .5) * 900, (r() - .5) * 900, 8 + r() * 22, 3 + r() * 6, r() * 3, 0, P2); x.fill(); } x.restore(); }
  root.TREES = []; for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * P2 + .13 * Math.sin(i * 4), d = i % 3 === 1 ? 24 : 42 + 4 * Math.sin(i * 7); root.TREES.push([Math.cos(a) * d, Math.sin(a) * d, 5 + 2.4 * ((i * 7) % 5) / 4]); }
  const k = 512 / (R + 6); for (const [tx, tz, h] of root.TREES) for (let i = 0; i < 260; i++) { const a = r() * P2, d = Math.sqrt(r()) * h * 1.15 * k; x.fillStyle = r() < .6 ? '#f6c33a' : '#e59a2c'; x.globalAlpha = .85; x.beginPath(); x.ellipse(tx * k + Math.cos(a) * d, tz * k + Math.sin(a) * d, 2.2, 1.5, r() * 3, 0, P2); x.fill(); } x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const g = new THREE.Mesh(new THREE.CircleGeometry(R + 6, 96), mat(`varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, `uniform sampler2D uG;varying vec2 vU;varying vec3 vW;void main(){vec3 al=texture2D(uG,vU).rgb;al*=al*.6+.4;float r=length(vW.xz)/${R.toFixed(1)};vec3 c=al*(uAmb*1.0*(.6+.4*(1.-r*r))+uSunC*max(0.,uSun.y)*sunAt(vW)*1.3+vec3(1.,.55,.3)*(uLit+.25)*(1.-uDay*.75)*(.12+.26*smoothstep(.6,1.,r)));
  if(uRain>.01){vec3 v=normalize(vW-cameraPosition);float f=pow(1.-abs(v.y),3.);float w=smoothstep(.35,.7,fbm(vW.xz*.12));c=mix(c,mix(uSkyL*.8,vec3(1.,.5,.3)*uLit,.55)*(.5+f),uRain*w*.55);}
  c=haze(c,length(vW-cameraPosition),0.);gl_FragColor=vec4(tone(c),1.);}`, { uniforms: { uG: { value: t } } })); g.rotation.x = -Math.PI / 2; scene.add(g); }
{ const T = root.TREES, r = root.Sim.rng(21), blobs = [], per = 9; for (const [x, z, h] of T) for (let i = 0; i < per; i++) { const a = r() * 6.28, d = i ? h * .42 * Math.sqrt(r()) : 0, s = h * (i ? .28 + r() * .2 : .46); blobs.push([x + Math.cos(a) * d, h * (1.05 + (i ? (r() - .35) * .7 : .1)), z + Math.sin(a) * d, s, r()]); }
  const g = new THREE.IcosahedronGeometry(1, 3), me = new THREE.InstancedMesh(g, mat(`varying vec3 vN,vW,vC,vO;void main(){vec3 p=position;float n=vn(p.xy*4.+instanceMatrix[3].xz)+vn(p.yz*4.);p*=.82+.24*n;vO=position;vec4 w=instanceMatrix*vec4(p,1.);w.x+=sin(uT*.8+w.z)*.06;vW=w.xyz;vN=normalize(position+.5*vec3(n-1.));vC=instanceColor;gl_Position=projectionMatrix*viewMatrix*w;}`, `varying vec3 vN,vW,vC,vO;void main(){vec3 n=normalize(vN);float l=vn(vO.xy*13.+vO.z*9.);vec3 al=mix(vec3(.98,.72,.13),vec3(.93,.52,.10),vC.x)*(.72+.5*l);vec3 c=al*(uAmb*(.62+.5*n.y)+uSunC*(max(0.,dot(n,uSun))+.25)*sunAt(vW)*1.1+vec3(1.,.62,.32)*(uLit*.25+.30*smoothstep(.4,-.8,n.y))*(1.-uDay*.8));c=haze(c,length(vW-cameraPosition),vW.y);gl_FragColor=vec4(tone(c),1.);}`), blobs.length), m = new THREE.Matrix4(), col = new THREE.Color(); blobs.forEach((b, i) => { m.makeScale(b[3], b[3] * .9, b[3]); m.setPosition(b[0], b[1], b[2]); me.setMatrixAt(i, m); me.setColorAt(i, col.setRGB(b[4], 0, 0)); }); me.frustumCulled = false; scene.add(me);
  const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16, .34, 1, 7), flat([.3, .18, .16]), T.length); T.forEach(([x, z, h], i) => { m.makeScale(1, h, 1); m.setPosition(x, h / 2, z); tr.setMatrixAt(i, m); }); tr.frustumCulled = false; scene.add(tr); }

// people crossing the yard on their way home
const WK = 220, wkA = new Float32Array(WK * 4), wkB = new Float32Array(WK * 4), wkG = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1.5, 2.5); p.translate(0, 1.25, 0); wkG.index = p.index; wkG.attributes.position = p.attributes.position; wkG.attributes.uv = p.attributes.uv; wkG.setAttribute('aA', new THREE.InstancedBufferAttribute(wkA, 4).setUsage(THREE.DynamicDrawUsage)); wkG.setAttribute('aB', new THREE.InstancedBufferAttribute(wkB, 4).setUsage(THREE.DynamicDrawUsage)); wkG.instanceCount = WK; }
const walkers = new THREE.Mesh(wkG, mat(`attribute vec4 aA,aB;varying vec2 vU;varying float vS,vT;varying vec3 vW;void main(){vU=uv;vS=aB.y;float t=(uT-aB.x)/aB.z;vT=t;float a=mix(aA.x,aA.y,smoothstep(0.,.6,t)),r=mix(${(R + 2).toFixed(1)},aA.z,sin(clamp(t,0.,1.)*3.1416));vec3 p=vec3(sin(a)*r,0.,-cos(a)*r);vec3 rt=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));p+=rt*position.x+vec3(0.,position.y+abs(sin(uT*5.+aB.y*40.))*.08,0.);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(t<0.||t>1.)gl_Position=vec4(2.,2.,2.,1.);}`, `
varying vec2 vU;varying float vS,vT;varying vec3 vW;void main(){vec2 p=(vU-vec2(.5,0.))*vec2(1.5,2.5);vec3 cc=.5+.45*cos(6.28*(vS*3.+vec3(.0,.18,.36)));float a=0.;vec3 al=vec3(0.);
 float sw=sin(uT*5.+vS*40.)*.16;float lg=step(p.y,.75)*step(abs(abs(p.x-sw*(1.-p.y/.75)*sign(p.x))-.10),.07);if(lg>0.){a=1.;al=vec3(.16,.10,.18);}
 float w=mix(.34,.20,smoothstep(.6,1.45,p.y));if(p.y>.6&&p.y<1.45&&abs(p.x)<w){a=1.;al=cc*(p.x>.04?.62:1.);}
 if(length(p-vec2(0.,1.62))<.17){a=1.;al=mix(vec3(.93,.72,.56),vec3(.35,.2,.15),fract(vS*17.))*(p.x>.03?.7:1.);if(p.y>1.66)al=vec3(.14,.09,.12);}
 if(uRain>.3&&fract(vS*31.)<.8){vec2 u=p-vec2(0.,1.92);if(length(u*vec2(1.,1.35))<.68&&u.y>0.){a=1.;al=.55+.45*cos(6.28*(fract(vS*13.)+vec3(.0,.3,.6)));al*=.7+.3*step(.0,sin(u.x*9.));}}
 if(a<.5)discard;vec3 c=al*(uAmb*.9+uSunC*sunAt(vW)*.9+vec3(1.,.6,.35)*uLit*.16);c=haze(c,length(vW-cameraPosition),0.);gl_FragColor=vec4(tone(c),1.);}`, { side: THREE.DoubleSide })); walkers.frustumCulled = false; scene.add(walkers); wkB.fill(-1e4); let wkN = 0;
function leave(i) { const p = place(i), k = wkN++ % WK, gate = Math.round(p.a / (Math.PI / 2)) * Math.PI / 2; wkA.set([p.a + (Math.random() - .5) * .2, gate + (Math.random() - .5) * .05, 34 + Math.random() * 26, 0], k * 4); wkB.set([U.uT.value + Math.random() * 7, Math.random(), 17 + Math.random() * 12, 0], k * 4); wkG.attributes.aA.needsUpdate = wkG.attributes.aB.needsUpdate = true; }

// falling leaves, or rain
const DN = 900, dg = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1, 1); dg.index = p.index; dg.attributes.position = p.attributes.position; dg.attributes.uv = p.attributes.uv; const a = new Float32Array(DN * 4); for (let i = 0; i < DN * 4; i++) a[i] = Math.random(); dg.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); dg.instanceCount = DN; }
const drops = new THREE.Mesh(dg, mat(`attribute vec4 aR;varying vec2 vU;varying float vR;varying float vD;uniform float uFall;void main(){vU=uv;vR=aR.w;float rain=step(.5,uRain);vec3 q;float sp=mix(.02+.02*aR.z,1.3+.5*aR.z,rain);q.y=1.-fract(aR.y+uT*sp);vec3 b=mix(vec3(110.,46.,110.),vec3(46.,40.,46.),rain);q.x=fract(aR.x-cameraPosition.x/b.x*rain)-.5;q.z=fract(aR.z-cameraPosition.z/b.z*rain)-.5;vec3 p=vec3(q.x*b.x,q.y*b.y,q.z*b.z)+vec3(cameraPosition.x*rain,(cameraPosition.y-20.)*rain,cameraPosition.z*rain);if(rain<.5)p.xz+=vec2(sin(uT*.7+aR.w*50.),cos(uT*.6+aR.x*50.))*1.5;vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vec2 s=mix(vec2(.26*abs(sin(uT*2.+aR.w*30.))+.05,.2),vec2(.018,1.5),rain);vec3 w=p+rt*position.x*s.x+vec3(0.,position.y*s.y,0.);vD=length(w-cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);float keep=mix(step(aR.w,.16*uFall),step(aR.w,uRain),rain);if(keep<.5||(rain<.5&&vD<14.)||(rain>.5&&length(w.xz)>70.))gl_Position=vec4(2.,2.,2.,1.);}`, `varying vec2 vU;varying float vR,vD;void main(){if(uRain>.5){float a=.30*smoothstep(0.,.3,vU.y)*smoothstep(1.,.6,vU.y)*smoothstep(2.,8.,vD);gl_FragColor=vec4(uSkyL*1.2+vec3(.35,.3,.35),a);}else{if(length(vU-.5)>.5)discard;vec3 c=mix(vec3(1.,.76,.18),vec3(.95,.55,.12),fract(vR*7.))*(uAmb+uSunC*.6+uLit*.2);gl_FragColor=vec4(tone(c),1.);}}`, { transparent: true, depthWrite: false, side: THREE.DoubleSide })); drops.frustumCulled = false; drops.renderOrder = 5; scene.add(drops);

// ---------- your own window, on its stalk in the middle of the yard
const YH = 42, stalk = new THREE.Group(); { const s = new THREE.Mesh(new THREE.CylinderGeometry(.55, .9, YH - 1.7, 20), flat([.95, .56, .43])); s.position.y = (YH - 1.7) / 2; const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.0, 1.0, 32), flat([.93, .5, .38])); cap.position.y = YH - 2.2; const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.15, .7, 32), flat([.93, .5, .38])); roof.position.y = YH + 2.08; const shell = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 3.45, 48, 1, true, .62, Math.PI * 2 - 1.24), flat([.88, .36, .27])); shell.position.y = YH; stalk.add(s, cap, roof, shell); stalk.visible = false; scene.add(stalk); }

// ---------- the close-up: one hi-res window, with layers behind it you can slide against each other
const near = new THREE.Group(); near.visible = false; scene.add(near);
const oL = { value: new THREE.Vector4(1, 1, 0, 0) }, oI = { value: new THREE.Vector4(-5, .5, 0, 0) };
near.add(new THREE.Mesh(podGeo(112), mat(PODVS(true), PODFS(true), { uniforms: { oL, oI } })));
const mkCan = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.premultiplyAlpha = true; return { c, x: c.getContext('2d'), t }; };
const PS = 1.25, tex = { pl: mkCan(640 * PS, 760 * PS), pn: mkCan(640 * PS, 760 * PS), rl: mkCan(900, 900), rn: mkCan(900, 900), sl: mkCan(1000, 300), sn: mkCan(1000, 300) }; for (const k of ['pl', 'pn']) tex[k].x.scale(PS, PS);
const uL = { value: 1 }, uWho = { value: 1 }, uWarp = { value: 0 }, uEmpty = { value: 0 };
const layer = (a, b, w, h, z, person) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 12), mat(`varying vec2 vU;uniform float uWarp;void main(){vU=uv;vec3 p=position;${person ? 'float k=smoothstep(.1,1.,uv.y);p.x+=uWarp*k*k;p.y+=sin(uT*1.5)*.012*k;p.x*=1.+sin(uT*1.5)*.004;' : ''}gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, `uniform sampler2D uA,uB;uniform float uL,uWho;varying vec2 vU;void main(){vec4 a=texture2D(uA,vU),b=texture2D(uB,vU);float k=smoothstep(.0,.62,uL);vec3 al=a.rgb*(.78+.34*uL+.5*max(0.,uL-.85));vec4 c=mix(b,vec4(al,a.a),k);${person ? 'c*=uWho;' : ''}if(c.a<.004)discard;gl_FragColor=c;}`, { uniforms: { uA: { value: tex[a].t }, uB: { value: tex[b].t }, uL, uWho, uWarp }, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false })); m.position.z = z; near.add(m); return m; };
const lRoom = layer('rl', 'rn', 5.3, 5.3, -3, false), lPer = layer('pl', 'pn', 3.45, 4.1, -1.15, true), lSill = layer('sl', 'sn', 3.2, .96, -.5, false); lRoom.renderOrder = 1; lPer.renderOrder = 2; lSill.renderOrder = 3; lRoom.position.y = .28;
const glass = new THREE.Mesh(new THREE.CircleGeometry(HOLE + .01, 64), mat(`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `
uniform float uL;varying vec3 vP;vec3 drop(vec2 p,float n,float sp){vec2 g=p*n;float col=floor(g.x);g.y+=uT*sp*(.4+h1(vec2(col,3.)))+h1(vec2(col,1.))*9.;vec2 id=floor(g),f=fract(g)-.5;vec2 o=(vec2(h1(id),h1(id+7.))-.5)*.6;float r=.10+.22*h1(id+3.);vec2 d=f-o;d.y*=.8;float l=length(d);float m=step(.45,h1(id+11.))*smoothstep(r,r*.7,l);return vec3(d/r,m);}
void main(){float r=length(vP.xy);vec2 p=vP.xy;vec3 c=vec3(0.);float a=0.;
 // the sky and the far side of the ring, very faintly
 float hh=p.y*.9+.1;vec3 rf=mix(uSkyL,uSkyT,smoothstep(-.2,1.,hh));float dots=smoothstep(.16,.06,length(fract(p*vec2(7.,7.)+vec2(0.,uT*.0))-.5))*step(hh,.1)*step(-.75,hh);rf=mix(rf*.35,rf,step(.12,hh+.05*sin(p.x*3.)));rf+=vec3(1.,.6,.3)*dots*uLit*.6;
 float fr=.05+.12*r*r;float str=smoothstep(.10,.0,abs(p.x*.8+p.y*.6-.62))*.6+smoothstep(.03,.0,abs(p.x*.8+p.y*.6-.82))*.5;c=rf*(fr*(1.2-.6*uL)+str*.10);a=.0;
 if(uRain>.05){vec3 d1=drop(p,7.,.0),d2=drop(p+3.7,4.2,.35),d3=drop(p+1.3,15.,.0);vec3 d=d2.z>.1?d2:(d1.z>.1?d1:d3);float m=d.z*uRain;float hi=smoothstep(.45,.0,length(d.xy-vec2(-.35,.4)));c+=m*(vec3(.9,.95,1.)*hi*.6+mix(uSkyL,vec3(1.,.7,.4),uL)*.12);a=max(a,m*.26*smoothstep(.2,1.,length(d.xy)));}
 a=max(a,.55*smoothstep(1.0,1.26,r));gl_FragColor=vec4(tone(c),a);}`, { uniforms: { uL }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); glass.position.z = -.2; glass.renderOrder = 4; near.add(glass);
let who = null, look = null, key = '', keyN = '';
function paint(ex) { if (!look) return; const k = [Math.round(ex.mood * 3), ex.blink > .5 ? 1 : 0, Math.round(ex.gx * 2), Math.round(ex.talk * 2)].join(); const q = { mood: Math.round(ex.mood * 3) / 3, blink: ex.blink > .5 ? 1 : 0, gx: Math.round(ex.gx * 2) / 2, gy: ex.gy || 0, talk: Math.round(ex.talk * 2) / 2 };
  if (uL.value > .03 && k !== key) { People.person(tex.pl.x, look, 'lamp', q); tex.pl.t.needsUpdate = true; key = k; } if (uL.value < .66 && k !== keyN) { People.person(tex.pn.x, look, 'night', q); tex.pn.t.needsUpdate = true; keyN = k; } }
function setNear(p, isYou) { who = p; look = isYou ? People.look(Object.assign({ id: 'you', look: 77, folk: 0, age: 40, fem: false, p: 'you' }, p)) : People.look(p); key = keyN = ''; People.room(tex.rl.x, look, 'lamp'); People.room(tex.rn.x, look, 'night'); People.sill(tex.sl.x, look, 'lamp'); People.sill(tex.sn.x, look, 'night'); for (const k in tex) tex[k].t.needsUpdate = true;
  if (isYou) { near.position.set(0, YH, 2.0); near.rotation.y = 0; oI.value.set(-5, .5, look.wall, 0); U.uFocus.value = -1; } else { near.position.copy(podPos(p.i)); near.rotation.y = -place(p.i).a; oI.value.set(p.i, info[J(p.i) * 4 + 1], look.wall, 0); U.uFocus.value = p.i; } near.visible = true; uWho.value = 1; if (!isYou) { const q = place(p.i); U.uHoleP.value.set(Math.sin(q.a) * (R + 1.15), q.y, -Math.cos(q.a) * (R + 1.15)); } lPer.position.set(0, -.40, -1.15); lSill.position.y = -.88; lPer.rotation.z = 0; lRoom.position.z = isYou ? -1.6 : -3; lRoom.scale.setScalar(isYou ? .65 : 1); lRoom.position.y = isYou ? .1 : .28; }
function clearNear() { near.visible = false; U.uHoleP.value.y = -999; U.uFocus.value = -1; who = null; look = null; }

// ---------- people behind the far windows
let faces = null; const tiles = [];
function setPeople(people) { const r = root.Sim.rng(4); if (!tiles.length) { for (let k = 0; k < 48; k++) { const p = people[(k * 49 + 5) % N]; tiles.push(People.look(Object.assign({}, p, { id: null }))); } faces = 0; } for (let i = 0; i < N; i++) { const L = People.look(people[i]); let b = 0, bs = 1e9; for (let k = 0; k < 48; k++) { const t = tiles[k], s = Math.abs(t.skin - L.skin) * 2 + (t.fem !== L.fem ? 3 : 0) + (t.hc !== L.hc ? 2.5 : 0) + (t.hair !== L.hair ? 1.5 : 0) + (Math.abs(t.c1 - L.c1) ? 1 : 0); if (s < bs) { bs = s; b = k; } } info.set([i, r(), L.wall, b], J(i) * 4); } for (const a of infoA) a.needsUpdate = true; }
const tmp = document.createElement('canvas'); tmp.width = 320; tmp.height = 380; const tcx = tmp.getContext('2d'); tcx.scale(.5, .5);
function paintFaces(n) { while (n-- > 0 && faces !== null && faces < 48) { People.person(tcx, tiles[faces], 'lamp', { mood: -.4 }); const x = faces % 8 * AT.w, y = Math.floor(faces / 8) * AT.h; atx.clearRect(x, y, AT.w, AT.h); atx.drawImage(tmp, x, y, AT.w, AT.h); faces++; if (faces % 12 === 0 || faces === 48) atT.needsUpdate = true; } }
const A = live, goal = new Float32Array(N * 3); let dirty = true;
function set(n, light, here, ask, caret, now) { const i = J(n); goal[i * 3] = light; goal[i * 3 + 1] = here; goal[i * 3 + 2] = ask; if (caret) A[i * 4 + 3] = caret; if (now) { A[i * 4] = light; A[i * 4 + 1] = here; A[i * 4 + 2] = ask; } dirty = true; }
function easeAll(dt) { let sum = 0, any = false; const k = 1 - Math.exp(-dt * 7); for (let i = 0; i < N; i++) { const j = i * 4, g = i * 3; for (let q = 0; q < 3; q++) { const d = goal[g + q] - A[j + q]; if (d) { if (Math.abs(d) < .004) A[j + q] = goal[g + q]; else A[j + q] += d * k; any = true; } } if (A[j + 3] > 0) { A[j + 3] = Math.max(0, A[j + 3] - dt * 2.4); any = true; } sum += A[j]; } U.uLit.value = sum / N; if (any || dirty) { for (const a of liveA) a.needsUpdate = true; dirty = false; } }

// ---------- times of day
const K = (skyT, skyL, sun, sunC, amb, gnd, haze, o = {}) => Object.assign({ skyT, skyL, sun, sunC, amb, gnd, haze, stars: 0, rain: 0, hz: 1, day: 1 }, o);
const TIMES = {
  mon: K([.05, .50, .68], [.80, .80, .66], [.62, .50, .55], [1.55, 1.0, .60], [.60, .54, .68], [.55, .34, .26], [.97, .66, .52], { hz: .42 }),
  mon2: K([.13, .34, .66], [1., .56, .52], [.72, .30, .50], [1.5, .72, .40], [.50, .42, .62], [.42, .24, .22], [.93, .50, .45], { hz: .55, day: .75 }),
  mon3: K([.12, .20, .47], [.98, .46, .44], [.8, .13, .4], [1.0, .36, .28], [.37, .30, .54], [.26, .14, .18], [.66, .30, .40], { hz: .8, day: .4, stars: .12 }),
  tue: K([.20, .25, .42], [.46, .38, .54], [.4, .7, .3], [.02, .02, .04], [.33, .32, .50], [.16, .12, .16], [.34, .27, .42], { rain: 1, day: .25, hz: 1.5 }),
  wed: K([.012, .02, .085], [.06, .05, .19], [-.3, .72, -.62], [.07, .09, .17], [.31, .26, .52], [.12, .07, .10], [.13, .07, .22], { stars: 1, day: 0, hz: .7 }),
  thu: K([.02, .11, .19], [.13, .24, .33], [-.3, .6, .5], [.05, .08, .1], [.27, .38, .52], [.09, .09, .10], [.12, .20, .29], { stars: .55, day: 0, hz: .9 }),
  fri: K([.20, .13, .42], [.96, .36, .42], [-.7, .22, -.4], [.8, .26, .25], [.36, .26, .46], [.22, .1, .14], [.62, .24, .36], { day: .35, hz: 1 }),
  late: K([.015, .02, .10], [.09, .05, .20], [-.3, .72, -.62], [.07, .08, .16], [.36, .25, .48], [.12, .07, .10], [.16, .07, .22], { stars: 1, day: 0, hz: .7 }),
  dawn: K([.16, .55, .74], [1., .78, .66], [-.55, .42, .55], [1.5, .84, .62], [.56, .52, .68], [.42, .28, .26], [.98, .70, .62], { day: .9, hz: .4 }),
};
const now = JSON.parse(JSON.stringify(TIMES.mon)); let from = null, to = null, tk = 1, td = 1;
let turn = 0; function time(name, dur = 0, yaw) { if (yaw !== undefined) turn = yaw; from = JSON.parse(JSON.stringify(now)); to = TIMES[name]; tk = dur ? 0 : 1; td = dur || 1; if (!dur) applyTime(1); }
function applyTime(k) { if (to) { k = k * k * (3 - 2 * k); for (const q in to) now[q] = Array.isArray(to[q]) ? to[q].map((v, i) => from[q][i] + (v - from[q][i]) * k) : from[q] + (to[q] - from[q]) * k; } U.uSkyT.value.setRGB(...now.skyT); U.uSkyL.value.setRGB(...now.skyL); { const [x, y, z] = now.sun, c = Math.cos(turn), n = Math.sin(turn); U.uSun.value.set(x * c + z * n, y, -x * n + z * c).normalize(); } U.uSunC.value.setRGB(...now.sunC); U.uAmb.value.setRGB(...now.amb); U.uGnd.value.setRGB(...now.gnd); U.uHaze.value.setRGB(...now.haze); U.uStars.value = now.stars; U.uRain.value = now.rain; U.uHz.value = now.hz; U.uDay.value = now.day; }

// ---------- camera: standing back from the middle, or pressed up to one window
const C = { yaw: 0, pitch: .0, vy: 0, vp: 0, y: 44, back: 19, fov: 62, k: 0, sway: 0, swayY: 0, gyaw: null, gpitch: null, gy: null, gback: null }; let W = 1, H = 1, box = { x: .5, y: .5, d: 300 };
function resize(w, h, b) { W = w; H = h; box = b; gl.setSize(w, h, false); cam.aspect = w / h; }
const a3 = new V3(), b3 = new V3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
const near2 = (a, b) => a + (((b - a) % 6.283185 + 9.424778) % 6.283185 - 3.141593);
function face(i, quick) { const p = place(i); C.gyaw = near2(C.yaw, -p.a); C.vy = C.vp = 0; const d = R + C.back; C.gpitch = Math.max(-.32, Math.min(.42, Math.atan2(p.y - C.y, d) * .7 - .02)); if (quick) { C.yaw = C.gyaw; C.pitch = C.gpitch; C.gyaw = C.gpitch = null; } }
function camera(dt) {
  if (C.gyaw !== null) { const k = 1 - Math.exp(-dt * 2.6); C.yaw += (C.gyaw - C.yaw) * k; C.pitch += (C.gpitch - C.pitch) * k; if (Math.abs(C.gyaw - C.yaw) < .002) C.gyaw = C.gpitch = null; } else { C.yaw += C.vy * dt; C.pitch += C.vp * dt; const f = Math.exp(-dt * 3); C.vy *= f; C.vp *= f; }
  const k0 = 1 - Math.exp(-dt * 1.1); if (C.gy !== null) C.y += (C.gy - C.y) * k0; if (C.gback !== null) C.back += (C.gback - C.back) * k0; C.pitch = Math.max(-.62, Math.min(.62, C.pitch));
  const tall = W < H, wide = tall ? 74 : 50, k = C.k * C.k * (3 - 2 * C.k); a3.set(Math.sin(C.yaw) * C.back, C.y, Math.cos(C.yaw) * C.back); eu.set(C.pitch, C.yaw, 0); qa.setFromEuler(eu);
  cam.fov = wide + (46 - wide) * k;
  if (near.visible) { const d = 2.5 * H / (2 * box.d * Math.tan(46 * Math.PI / 360)), s = Math.sin(C.sway) * .55, t = C.swayY * .3; b3.set(s, t + .02, d).applyEuler(near.rotation).add(near.position); const L = new THREE.Matrix4().lookAt(b3, new V3(s * .25, t * .3, -1).applyEuler(near.rotation).add(near.position), new V3(0, 1, 0)); qb.setFromRotationMatrix(L); a3.lerp(b3, k); qa.slerp(qb, k); }
  cam.position.copy(a3); cam.quaternion.copy(qa); const oy = tall ? .37 : .45; cam.setViewOffset(W, H, Math.round((.5 - box.x) * W * k), Math.round(((.5 - oy) * (1 - k) + (.5 - box.y) * k) * H), W, H); cam.updateMatrixWorld();
}
// which window is under this point
const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
function pick(x, y) { nd.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(nd, cam); const o = ray.ray.origin, d = ray.ray.direction, a = d.x * d.x + d.z * d.z, b = o.x * d.x + o.z * d.z, c = o.x * o.x + o.z * o.z - R * R, q = b * b - a * c; if (q < 0) return -1; const t = (-b + Math.sqrt(q)) / a, hy = o.y + d.y * t; const f = Math.floor((hy - BASE) / S); if (f < 0 || f >= FLOORS) return -1; const an = Math.atan2(o.x + d.x * t, -(o.z + d.z * t)), s = ((an / (Math.PI * 2) * SLOTS) % SLOTS + SLOTS) % SLOTS; let best = -1, bd = 1.1; for (let g = 0; g < 4; g++) for (let c2 = 0; c2 < 30; c2++) { const col = g * 30 + c2, e = Math.abs(s - slotOf(col)); const dd = Math.min(e, SLOTS - e); if (dd < bd) { bd = dd; best = col; } } return best < 0 ? -1 : f * AROUND + best; }
function where(i) { const v = podPos(i).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, on: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 }; }
let slow = 0, frames = 0;
function step(dt) { U.uT.value += dt; if (tk < 1) { tk = Math.min(1, tk + dt / td); applyTime(tk); } easeAll(dt); camera(dt); paintFaces(1); }
function render(dt) { gl.render(scene, cam); if (dt > .034) slow++; else if (slow > 0) slow -= .5; if (++frames > 60 && slow > 40 && ratio > 1) { ratio = Math.max(1, ratio - .25); gl.setPixelRatio(ratio); gl.setSize(W, H, false); slow = 0; } }
applyTime(1); time('mon');
return { THREE, U, C, cam, set, setPeople, paintFaces, setNear, clearNear, paint, time, resize, face, pick, where, step, render, leave, stalk, near, lPer, lSill, uL, uWho, uWarp, oL, place, get look() { return look; }, get info() { return gl.info; } };
};
})(window);
