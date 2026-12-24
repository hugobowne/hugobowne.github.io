/* Cast and props shared between scenes: people, griffinflies, aurora, fireball, whale */
'use strict';
const cyl = (a, b, h, s = 7) => new THREE.CylinderGeometry(a, b, h, s, 1), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), sph = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);

/* People. part: 0 skirt, 1 torso, 2 head, 3/4 arms, 5/6 legs, 7 hat */
function personGeo() {
  return merge([
    { g: new THREE.CylinderGeometry(.15, .34, .86, 10, 3, true), m: T4(0, .55, 0), p: 0 },
    { g: cyl(.19, .15, .52, 9), m: T4(0, 1.2, 0, 0, 0, 0, 1, 1, .72), p: 1 }, { g: sph(.17, 8, 5), m: T4(0, 1.42, 0, 0, 0, 0, 1.15, .6, .75), p: 1 },
    { g: sph(.125, 10, 8), m: T4(0, 1.66, 0, 0, 0, 0, .92, 1.1, 1), p: 2 }, { g: cyl(.05, .055, .12, 6), m: T4(0, 1.5, 0), p: 2 },
    { g: cyl(.056, .042, .33, 6), m: T4(-.23, 1.26, 0), p: 3 }, { g: cyl(.042, .034, .32, 6), m: T4(-.23, .95, 0), p: 3.5 },
    { g: cyl(.056, .042, .33, 6), m: T4(.23, 1.26, 0), p: 4 }, { g: cyl(.042, .034, .32, 6), m: T4(.23, .95, 0), p: 4.5 },
    { g: cyl(.075, .045, .84, 6), m: T4(-.09, .44, 0), p: 5 }, { g: box(.09, .07, .22), m: T4(-.09, .035, .05), p: 5 },
    { g: cyl(.075, .045, .84, 6), m: T4(.09, .44, 0), p: 6 }, { g: box(.09, .07, .22), m: T4(.09, .035, .05), p: 6 },
    { g: new THREE.SphereGeometry(.142, 10, 5, 0, TAU, 0, 1.5), m: T4(0, 1.695, -.03, -.35), p: 7 }
  ]);
}
/* iA = x,z,facing,phase  iB = kind(0 skirt,1 breeches),height,start,base-y  iC = clothes colour */
const PERSON_VS = `
attribute float part;attribute vec4 iA,iB;attribute vec3 iC;varying vec3 vN,vC,vW;varying float vPart,vG;
void hinge(inout vec3 p,inout vec3 n,vec3 piv,vec3 a){p-=piv;p.xy=rot(a.z)*p.xy;n.xy=rot(a.z)*n.xy;p.yz=rot(a.x)*p.yz;n.yz=rot(a.x)*n.yz;p+=piv;}
void person(float g,out vec3 W,out vec3 N){
 vec3 p=position,n=normal;float t=uTime*(5.6+iA.w*1.2)+iA.w*40.,s=sin(t),c=cos(t),h=sin(t*.5),w=floor(part+.01);float sway=sin(uTime*.7+iA.w*30.);
 if(w==0.){if(iB.x>.5){p.y=1.+(p.y-1.)*.48;p.xz*=.86;}p.xz+=g*vec2(s,c)*.09*(1.-p.y);p.xz*=1.+g*.22*(1.-p.y)*abs(h);}
 if((w==5.||w==6.)){float sd=w==5.?-1.:1.;hinge(p,n,vec3(sd*.09,.86,0.),vec3(g*max(0.,s*sd)*1.15-.0,0.,g*sd*.25*abs(h)));}
 if(w==3.||w==4.){float sd=w==3.?-1.:1.;bool fore=fract(part)>.3;float lift=g*(1.9+.75*sin(t*.5+sd*1.2));
  if(fore)hinge(p,n,vec3(sd*.23,1.1,0.),vec3(-.35-g*.7*(.5+.5*c),0.,-sd*g*.7*h));
  hinge(p,n,vec3(sd*.21,1.4,0.),vec3(-.08+g*.4*s,0.,-sd*(.1+lift)));p.x=p.x;}
 if(w==2.||w==7.)hinge(p,n,vec3(0.,1.5,0.),vec3(g*.3*s,0.,g*.35*h+.05*sway));
 if(w>0.&&w<5.||w==7.)hinge(p,n,vec3(0.,1.,0.),vec3(g*.18*c,0.,g*.22*h+.02*sway));
 p.y+=g*abs(s)*.17;float a=iA.z+g*(uTime*(iA.w>.55?2.4:-1.9)*step(.3,iA.w)+.6*h);p*=iB.y;p.xz=rot(a)*p.xz;n.xz=rot(a)*n.xz;
 p.xz+=iA.xy+g*.35*vec2(sin(uTime*.9+iA.w*50.),cos(uTime*.8+iA.w*31.));p.y+=iB.w;W=p;N=n;}
float mood();
void look(float g){vPart=part;vG=g;float w=floor(part+.01);vC=w==2.||fract(part)>.3?mix(vec3(.62,.36,.23),vec3(.40,.21,.12),fract(iA.w*7.)):w==7.?(iA.w<.4?vec3(.62,.57,.48):iA.w<.7?vec3(.16,.10,.06):vec3(.30,.20,.12)):w>4.5?mix(vec3(.12,.08,.06),iC.yzx*.5,step(position.y,.8)*step(.09,position.y)):w==1.?iC*(iB.x>.5?1.:.75):iC;}
`;
function crowdAttrs(n, place, seed = 5) {
  const r = rng(seed), A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3);
  const dyes = [[.40, .075, .05], [.085, .125, .22], [.36, .25, .085], [.11, .16, .08], [.50, .44, .34], [.22, .09, .12], [.20, .135, .09], [.42, .19, .07], [.13, .20, .21], [.30, .26, .20]];
  for (let i = 0; i < n; i++) { const p = place(i, r); A.set([p[0], p[1], p[2] ?? r() * TAU, r()], i * 4); B.set([r() > .5 ? 1 : 0, .9 + r() * .17, r(), p[3] || 0], i * 4); const d = dyes[r() * dyes.length | 0], k = .75 + r() * .5; C.set([d[0] * k, d[1] * k, d[2] * k], i * 3); }
  return { iA: [A, 4], iB: [B, 4], iC: [C, 3] };
}

/* Griffinfly. part: 0 body, 1 fore-left, 2 fore-right, 3 hind-left, 4 hind-right, 5 eye, 6 leg. Wingspan 2 units */
function flyGeo(hi) {
  const L = [], q = hi ? 18 : 8, seg = (r, l, z, y = 0, c, sx = 1) => L.push({ g: new THREE.SphereGeometry(r, q, hi ? 12 : 6), m: T4(0, y, z, 0, 0, 0, sx, 1, l / r), p: 0, c });
  seg(.115, .2, .02, .01, [.16, .11, .04], .9); seg(.085, .1, .22, -.01, [.22, .15, .05]);
  for (let i = 0; i < 9; i++) seg(.052 - i * .0018, .082, -.22 - i * .115, .012 - i * .003, i % 2 ? [.34, .2, .05] : [.09, .06, .03]);
  [-1, 1].forEach(s => { L.push({ g: new THREE.SphereGeometry(.088, q * 1.6 | 0, hi ? 22 : 7), m: T4(s * .068, .035, .33, 0, 0, 0, .92, 1.05, 1), p: 5, c: [.1, .4, .3] });
    for (let k = 0; k < 3; k++) L.push({ g: cyl(.008, .005, .2, 5), m: T4(s * (.1 + k * .02), -.13, .16 - k * .1, .5 - k * .5, 0, s * .7), p: 6, c: [.08, .05, .03] }); });
  const wing = (s, z, len, wd, part) => { const nx = hi ? 26 : 9, g = new THREE.PlaneGeometry(1, 1, nx, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5; const ch = wd * Math.pow(Math.sin(Math.min(1, u * .93 + .07) * Math.PI * .5), .55) * (1 - Math.pow(u, 5) * .75) * (part > 2 ? 1.2 - .25 * u : .75 + .25 * u);
      p.setXYZ(i, s * (.05 + u * len), .07, z + (.5 - v) * ch + u * (part > 2 ? -.13 : .07)); g.attributes.uv.setXY(i, u, v); } g.computeVertexNormals(); L.push({ g, p: part, c: [1, 1, 1] }); };
  wing(-1, .1, .97, .25, 1); wing(1, .1, .97, .25, 2); wing(-1, -.1, .9, .3, 3); wing(1, -.1, .9, .3, 4); return merge(L);
}
const FLY_FLAP = `
attribute float part;attribute vec3 col;varying vec3 vN,vC,vW;varying vec2 vUv;varying float vPart;
void flap(inout vec3 p,inout vec3 n,float ph,float sp){float w=part;if(w>.5&&w<4.5){float s=(w==1.||w==3.)?-1.:1.;float a=sin(uTime*sp+ph+(w>2.5?1.9:0.))*.62+.1;vec3 q=vec3(s*.05,.07,0.);p-=q;float tw=cos(uTime*sp+ph+(w>2.5?1.9:0.))*.35*abs(p.x);p.y-=p.z*tw;p.xy=rot(-s*a)*p.xy;n.xy=rot(-s*a)*n.xy;p+=q;}}
`;
const FLY_FS = `
varying vec3 vN,vC,vW;varying vec2 vUv;varying float vPart;uniform vec3 uKey,uKeyC,uAmb;uniform float uAl;
vec4 flyShade(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;float df=max(dot(n,uKey),0.),fr=pow(1.-max(dot(n,v),0.),3.);
 if(vPart>.5&&vPart<4.5){float u=vUv.x,w=vUv.y;float vein=0.;vein=max(vein,smoothstep(.05,.0,abs(w-.96)));vein=max(vein,smoothstep(.035,.0,abs(w-.82-.05*u)));vein=max(vein,smoothstep(.03,.0,abs(w-.62+.18*u*u)));vein=max(vein,smoothstep(.028,.0,abs(w-.42+.25*u*u)));vein=max(vein,smoothstep(.028,.0,abs(w-.24+.18*u)));
  float cx=fract(u*30.+sin(floor(w*7.)*4.)*2.);vein=max(vein,.55*smoothstep(.09,.0,abs(cx-.5)*2.-.0));float cy=fract(w*9.+.3*sin(u*9.));vein=max(vein,.4*smoothstep(.12,.0,abs(cy-.5)*2.));
  float stig=smoothstep(.02,.0,abs(u-.84)-.05)*smoothstep(.8,.86,w);float th=dot(n,v)*5.+u*3.+w*2.;vec3 ir=.5+.5*cos(th*2.+vec3(0.,2.1,4.2));
  vec3 c=uAmb*.35+ir*(fr*.9+.08)*uKeyC*.5+uKeyC*pow(max(dot(reflect(-v,n),uKey),0.),24.)*.9+uKeyC*.16*sq(max(dot(-v,uKey),0.));c=mix(c,vec3(.06,.035,.015)*(uAmb*3.+uKeyC*.6),max(vein,stig)*.9);return vec4(c,uAl*(.2+.6*max(vein,stig)+fr*.35));}
 vec3 b=vC;if(vPart==5.){vec2 g=vUv*vec2(60.,46.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;float cell=smoothstep(.5,.2,length(f));vec3 ir=.5+.5*cos(dot(n,v)*7.+vN.y*4.+vec3(.3,2.,4.4));b=mix(vec3(.02,.03,.02),ir*vec3(.35,.65,.4),.55)*(.35+.65*cell);float sp=pow(max(dot(n,normalize(uKey+v)),0.),60.);return vec4(b*(uAmb*2.+uKeyC*(df+.25))+uKeyC*sp*1.4+uAmb*fr,1.);}
 b*=.7+.6*n3(vW*40.);float sp=pow(max(dot(n,normalize(uKey+v)),0.),30.);return vec4(b*(uAmb+uKeyC*df)+uKeyC*sp*.35+uAmb*fr*.7,1.);}
`;

/* Aurora curtains */
function aurora(n, uni, opt = {}) {
  const G = new THREE.Group(), r = rng(opt.seed || 3);
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(1, 1, 200, 10);
    G.add(mesh(g, mat(`varying vec2 vU;varying float vA;uniform vec4 uP;uniform float uS;
      void main(){float u=uv.x,v=uv.y;vU=vec2(u,v);float x=(u-.5)*760.;float z=-uP.x+90.*sin(u*3.+uP.y)+46.*sin(u*7.3+uP.y*2.+uTime*.11)+15.*sin(u*21.-uTime*.35+uP.y)+7.*sin(u*47.+uTime*.7);
       float y=uP.z+18.*sin(u*5.+uP.y+uTime*.07)+v*uP.w*(.65+.5*n2(vec2(u*9.+uTime*.12,uP.y)))*(.6+.55*uS);vA=atan(x,-z);x+=v*26.*sin(uP.y);gl_Position=projectionMatrix*viewMatrix*vec4(x,y,z,1.);}`,
      `varying vec2 vU;varying float vA;uniform vec4 uP;uniform float uS,uAz,uSurge;
      void main(){float u=vU.x,v=vU.y;float ray=n2(vec2(u*150.+uTime*.8,uP.y*9.))*.55+n2(vec2(u*420.-uTime*1.4,uP.y*5.))*.45;ray=pow(ray,1.7)*2.1;
       float fold=fbm2(vec2(u*11.-uTime*.13,uTime*.09+uP.y*7.));float body=smoothstep(0.,.05,v)*exp(-v*3.1)*1.5+smoothstep(0.,.3,v)*smoothstep(1.,.35,v)*.22;
       float az=vA-uAz;float w=exp(-az*az*3.5)*uSurge*(1.1+sin(uTime*3.+v*8.));float wave=.5+.5*sin(az*9.-uTime*4.);
       float I=body*(ray*.75+.25)*smoothstep(.22,.75,fold+.2*uS+.35*w)*(.080+.165*uS+w*.25*(.6+.4*wave))*smoothstep(0.,.08,u)*smoothstep(1.,.92,u);
       vec3 lo=mix(vec3(.08,1.,.42),vec3(.25,1.,.6),ray),hi=mix(vec3(.75,.05,.32),vec3(1.,.06,.10),sat(uS));vec3 c=mix(lo,hi,smoothstep(.10,.5,v+.18*uS*fold));c+=vec3(.7,.25,.9)*smoothstep(.06,.0,v)*.5;
       gl_FragColor=vec4(c*I,1.);}`,
      Object.assign({ uP: { value: new THREE.Vector4(150 + i * 62, r() * 20, 46 + i * 20, 135 + r() * 70) } }, uni), Object.assign({ side: THREE.DoubleSide }, ADD)), 2));
  } return G;
}

/* A fireball with a burning tail, pointing along -Z tail to +Z */
function fireball() {
  const G = new THREE.Group(), u = { uI: { value: 1 } };
  const tail = new THREE.PlaneGeometry(1, 1, 40, 1);
  [0, 1].forEach(k => { const m = mesh(tail, mat(`varying vec2 vU;void main(){vU=uv;vec3 p=vec3(0.);float u=uv.x;vec4 a=modelViewMatrix*vec4(0.,0.,0.,1.),b=modelViewMatrix*vec4(0.,0.,-1.,1.);vec2 d=normalize(b.xy-a.xy+1e-4);vec4 c=mix(a,b,u);float w=(.05+.09*sqrt(u))*length((b-a).xyz)*(uv.y-.5)*2.;c.xy+=vec2(-d.y,d.x)*w;gl_Position=projectionMatrix*c;}`,
      `varying vec2 vU;uniform float uI;void main(){float u=vU.x,v=abs(vU.y-.5)*2.;float n=.5+.5*(fbm2(vec2(u*5.-uTime*1.6,vU.y*2.2+${k}.*3.))-.5)*2.;float w=smoothstep(1.,.0,v/(.35+.65*n));float a=w*exp(-u*3.4)*smoothstep(0.,.02,u);vec3 c=blackbody(sat(1.1-u*1.5-v*.5+n*.35));gl_FragColor=vec4(c*a*uI*(1.1+${k}.*.4),1.);}`, u, ADD), 4); G.add(m); });
  const glow = mesh(new THREE.PlaneGeometry(1, 1), mat(`varying vec2 vU;void main(){vU=uv-.5;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelViewMatrix[2].xyz);c.xy+=(uv-.5)*s*.9;gl_Position=projectionMatrix*c;}`,
    `varying vec2 vU;uniform float uI;void main(){float r=length(vU)*2.;float g=exp(-r*r*60.)*6.+exp(-r*9.)*1.6+exp(-r*3.5)*.16;g*=smoothstep(1.,.6,r);gl_FragColor=vec4(vec3(1.,.78,.5)*g*uI,1.);}`, u, ADD), 5); G.add(glow); G.u = u; return G;
}

/* Whale, 1 unit long-ish, nose at +Z */
function whaleGeo() {
  const g = new THREE.SphereGeometry(1, 34, 22), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = z > 0 ? 1 + .10 * z : Math.pow(1 + z * .97, .8); p.setXYZ(i, x * .27 * k, y * (y < 0 ? .30 : .25) * k + (z < 0 ? .10 * z * z : -.03 * z), z); } g.computeVertexNormals();
  const fl = s => ({ g: new THREE.SphereGeometry(1, 12, 6), m: T4(s * .40, -.16, .22, .25, s * .75, s * -.5, .34, .02, .09) }), tl = s => ({ g: new THREE.SphereGeometry(1, 12, 6), m: T4(s * .17, .1, -1.02, 0, s * .55, 0, .21, .018, .085) });
  return merge([{ g, c: [1, 1, 1] }, fl(-1), fl(1), tl(-1), tl(1)].map((o, i) => (o.c = i ? [0, 0, 0] : [1, 1, 1], o)));
}
