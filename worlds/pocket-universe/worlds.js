// Everything that draws a world: the designs, their colours, the shaders and the shapes.
const T = THREE;
T.ColorManagement.enabled = false;

/* ---------- the designs ---------- */
// bake: which surface painter to use. r: starting size. air: colour of the air around it.
const KINDS = {
  ocean:   {label:'Ocean', bake:0, r:15, disp:.16, air:'#7fd6e8', clouds:1, pals:[['#0b3f6b','#1f9fb0','#5f9b4a','#c9b071'],['#3b1d4f','#a2486f','#e98a5b','#ffd9a0'],['#0d4a45','#3fc0a0','#e2c98e','#f7efdc'],['#26324f','#5d86b8','#a8433a','#e7a777']]},
  lava:    {label:'Lava', bake:1, r:14, disp:.22, air:'#ff7a3c', pals:[['#1c1212','#4a2b25','#ff4a14','#ffd35a'],['#10161c','#33424b','#19b7ff','#d6fbff'],['#17140f','#4d4230','#ffb400','#fff3b0'],['#1a1016','#4b2a3a','#ff3b78','#ffd0c2']]},
  gas:     {label:'Gas giant', bake:2, r:26, disp:0, air:'#ffd9a8', ring:1, pals:[['#a8512f','#eab07a','#fbe6c0','#c9723f'],['#20606b','#7cc4b8','#eef3d6','#e08a53'],['#6b2f3f','#d2706a','#f9d3b4','#a04a55'],['#3a5a94','#8fb6d8','#f3ead8','#5a83b8']]},
  ice:     {label:'Ice', bake:3, r:13, disp:.14, air:'#c8f0ff', pals:[['#a9d9ea','#f2fbff','#1d7fa8','#ffffff'],['#f1c6cf','#fff2f0','#b8486a','#ffffff'],['#a7dcc8','#f3fff4','#1b8a72','#ffffff'],['#8fa3c4','#e6ecf7','#2c4688','#ffffff']]},
  dune:    {label:'Desert', bake:4, r:15, disp:.2, air:'#ffc98a', pals:[['#8c3f22','#d17a3c','#f0b769','#ffe2ab'],['#5d4a3a','#a88a66','#d9c39a','#f7ecd0'],['#5e2230','#a94a45','#e58a68','#ffd0a6'],['#2f4a4c','#5f8a7f','#b7c49a','#f2ebc4']]},
  crystal: {label:'Crystal', bake:5, r:13, disp:.1, air:'#9ff2dc', props:'crystal', pals:[['#12302f','#1f5a53','#4df0c4','#d8fff0'],['#331a26','#6b2f45','#ff7a94','#ffe2d6'],['#2d2411','#6e5520','#ffc53d','#fff2bf'],['#15243c','#2f4f7c','#69b4ff','#e6f5ff']]},
  city:    {label:'City', bake:6, r:19, disp:0, air:'#ffcf96', props:'city', pals:[['#2a3a3f','#50676a','#93a7a3','#ffc46b'],['#4a2d2a','#80514a','#d49a80','#ffe08a'],['#22304d','#425a86','#8fa9cc','#8ff0ff'],['#5a5240','#948868','#e0d3ac','#ff9a5c']]},
  shroom:  {label:'Mushroom', bake:7, r:14, disp:.16, air:'#d8f0a0', clouds:.6, props:'shroom', pals:[['#2f5a34','#7fa04a','#2a8f8d','#e4432f'],['#4b3a2a','#a08048','#c46a3a','#f2b33d'],['#1f4a4a','#4f9a86','#e8c06a','#ff7f8a'],['#5a2f3a','#b06a5a','#3a7f8a','#fff0d0']]},
  candy:   {label:'Candy', bake:8, r:13, disp:.1, air:'#ffd3dc', props:'candy', pals:[['#ff8fa3','#fff0e4','#ff5470','#4fc7b0'],['#8fdcc8','#fffbe8','#e8743f','#ffcf4d'],['#ffc15c','#fff4d8','#c4432f','#6cc7e0'],['#7d4a35','#e9c39a','#fff1dd','#ff7f93']]},
  cube:    {label:'Cube', bake:-1, r:16, air:'#bfe3ff', pals:[['#2f8fc4','#ecd596','#5fa845','#ffffff'],['#d8431f','#3a2a28','#6b4438','#ffb347'],['#6fc8d8','#ffd0bf','#f08a8a','#fff6ea'],['#3b6f78','#c98a4a','#e0b05a','#f7ecd0']]},
  donut:   {label:'Donut', bake:0, r:20, disp:.05, air:'#9fe0d0', torus:1, props:'trees', pals:[['#0f5a78','#38b6b0','#6aa84a','#e4cc86'],['#7a2f4a','#e07a86','#f7c9a0','#fff1d8'],['#1a3b5c','#4c8fb8','#d8793f','#ffd08a'],['#23504a','#6bbf9a','#e8d9a0','#fff8e0']]},
  broken:  {label:'Shattered', bake:-1, r:18, air:'', pals:[['#4a3a36','#8a6a58','#ff5a1f','#ffd76a'],['#2c3b44','#5f7d86','#29c4ff','#e0fbff'],['#43402f','#86805a','#9be84a','#f4ffc0'],['#4a2f3f','#94607a','#ff5c95','#ffe0d6']]},
  gyro:    {label:'Clockwork', bake:-1, r:17, air:'', pals:[['#b98238','#e8bf6a','#2f7f78','#ffe2a0'],['#8a8f92','#d9dcd6','#c44a2c','#ffc46b'],['#a85a3a','#eaa27a','#2b4f6b','#bff4ff'],['#4e6b5c','#9fc0a0','#d99a3a','#fff2b8']]},
  sun:     {label:'Sun', bake:-1, r:18, star:1, pals:[['#ff8a1e','#ffd45e','#fff6cf','#ffb04a'],['#ff4a24','#ff9250','#ffe0b0','#ff6a3a'],['#5fb4ff','#c8ecff','#ffffff','#9fd4ff'],['#ffd0a0','#fff0dc','#ffffff','#ffe2bf']]},
  hole:    {label:'Black hole', bake:-1, r:16, pals:[['#ff6a2a','#ffc070','#fff2d8','#ff9a4a'],['#2aa8c8','#9ff0ee','#ffffff','#5fd0e0'],['#e8447a','#ffb0a0','#fff0e8','#ff7a94'],['#9ab83a','#eef0a0','#ffffff','#d0dc6a']]}
};

/* ---------- small helpers ---------- */
const col = h => new T.Color(h), V = (x, y, z) => new T.Vector3(x, y, z);
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fr = x => x - Math.floor(x), hash3 = (x, y, z) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z), L = (p, q, t) => p + (q - p) * t;
  const h = (i, j, k) => hash3(X + i, Y + j, Z + k);
  return L(L(L(h(0,0,0), h(1,0,0), a), L(h(0,1,0), h(1,1,0), a), b), L(L(h(0,0,1), h(1,0,1), a), L(h(0,1,1), h(1,1,1), a), b), c);
}

const NOISE = `
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=p*2.03+vec3(3.1,1.7,5.3);a*=.5;}return s;}
float fb3(vec3 p){return .55*vn(p)+.28*vn(p*2.1+4.)+.17*vn(p*4.3+9.);}
vec3 h3(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}
vec2 cell(vec3 x){vec3 n=floor(x),f=fract(x);vec2 d=vec2(9.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec3 g=vec3(i,j,k),r=g+h3(n+g)-f;float q=dot(r,r);if(q<d.x)d=vec2(q,d.x);else if(q<d.y)d.y=q;}return sqrt(d);}
`;

// Shared by everything in space: the suns you place light the worlds.
const LIGHT = {uSunP:{value:[V(), V(), V(), V()]}, uSunC:{value:[V(), V(), V(), V()]}, uKey:{value:1}, uTime:{value:0}, uHaze:{value:col('#0b3b3a')}, uSee:{value:1}};
const LIT = `
uniform vec3 uSunP[4];uniform vec3 uSunC[4];uniform float uKey;uniform vec3 uHaze;uniform float uTime;uniform float uSee;
vec3 lit(vec3 P,vec3 N){
 vec3 k=normalize(vec3(-.55,.6,.6));
 vec3 s=uHaze*(.6+.35*N.y)+vec3(.13)+uKey*vec3(1.12,1.04,.92)*smoothstep(-.12,1.,dot(N,k));
 for(int i=0;i<4;i++){vec3 d=uSunP[i]-P;float l=length(d)+.001;s+=uSunC[i]*smoothstep(-.12,1.,dot(N,d/l))/(1.+l*l/90000.);}
 return s;}
float shine(vec3 P,vec3 N,vec3 E,float p){
 float s=uKey*pow(max(dot(N,normalize(E+normalize(vec3(-.55,.6,.6)))),0.),p);
 for(int i=0;i<4;i++){vec3 d=normalize(uSunP[i]-P);s+=uSunC[i].g*pow(max(dot(N,normalize(E+d)),0.),p);}return s;}
vec3 tone(vec3 c,float d){c=mix(c,uHaze*1.1,uSee*(1.-exp(-max(d-120.,0.)*.0011)));return c/(1.+max(max(c.r,max(c.g,c.b))-.8,0.)*.75);}
`;

/* ---------- painting surfaces once, onto textures ---------- */
let R3, bakeScene, bakeCam, bakeQuad, bakeMat, skyMat, cloudRT, TEX = 1024;
const readBuf = new Uint8Array(256 * 128 * 4);
const FSQ = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

function initWorlds(renderer, big) {
  R3 = renderer; TEX = big ? 2048 : 1024;
  bakeScene = new T.Scene(); bakeCam = new T.Camera();
  bakeMat = new T.ShaderMaterial({vertexShader:FSQ, depthTest:false, depthWrite:false, uniforms:{uT:{value:0}, uS:{value:0}, uOut:{value:0}, uShape:{value:0}, uP:{value:[col(0), col(0), col(0), col(0)]}}, fragmentShader:NOISE + `
varying vec2 vUv;uniform int uT;uniform int uOut;uniform int uShape;uniform float uS;uniform vec3 uP[4];
void main(){
 float a=vUv.x*6.2831853,t=(1.-vUv.y)*3.14159265;
 vec3 p=vec3(-cos(a)*sin(t),cos(t),sin(a)*sin(t));
 if(uShape==1){float b=vUv.y*6.2831853;p=vec3((.72+.3*cos(b))*cos(a),(.72+.3*cos(b))*sin(a),.3*sin(b))*1.5;}
 vec3 q=p+vec3(uS*1.31,uS*.77,uS*2.13);
 vec3 c=vec3(0.),e=vec3(0.);float h=.5,sp=0.;
 if(uT==0){
  float n=fbm(q*1.8+.7*vec3(fbm(q*2.5),fbm(q*2.5+7.),fbm(q*2.5+13.)));n=(n-.5)*1.5+.36;
  float land=smoothstep(.34,.352,n);float up=clamp((n-.34)*3.2,0.,1.);
  vec3 sea=mix(uP[0],uP[1],smoothstep(.12,.34,n));
  vec3 g=mix(uP[3],uP[2],smoothstep(.02,.14,up));g=mix(g,uP[2]*.62,smoothstep(.3,.6,up+.25*(fbm(q*9.)-.5)));g=mix(g,uP[3]*.8,smoothstep(.55,.8,up));g=mix(g,vec3(.97),smoothstep(.8,.92,up));
  g*=.82+.36*fbm(q*22.);
  c=mix(sea,g,land);h=mix(.5,.5+up*.5,land);sp=1.-land;
  if(uShape==0){float ice=smoothstep(.84,.88,abs(p.y)+.16*(fbm(q*5.)-.5));c=mix(c,vec3(.94,.97,.98),ice);sp*=1.-ice;h=mix(h,max(h,.56),ice);}
 }else if(uT==1){
  float n=fbm(q*1.5);vec3 w=q*2.1+1.3*vec3(fbm(q*2.),fbm(q*2.+5.),fbm(q*2.+9.));
  float r=1.-abs(2.*fbm(w)-1.);float v=smoothstep(.9,.985,r)*smoothstep(.62,.44,n)+smoothstep(.95,.99,r)*.8;
  float pool=smoothstep(.4,.36,n);v=clamp(max(v,pool*(.55+.6*fbm(q*7.))),0.,1.);
  c=mix(uP[0],uP[1],smoothstep(.35,.7,fbm(q*7.)))*(1.-v);
  e=mix(uP[2],uP[3],smoothstep(.55,1.,v))*v+uP[2]*.18*smoothstep(.8,.95,r);
  h=.5+(n-.42)*1.1*(1.-v*.5)+.1*fbm(q*9.);
 }else if(uT==2){
  vec3 w=q*vec3(1.6,4.,1.6);float tw=fbm(w+fbm(w*1.4)*1.6)-.5;
  vec3 sd=normalize(vec3(sin(uS*3.),-.36,cos(uS*3.)));vec3 dl=p-sd;float d=length(dl*vec3(1.,1.9,1.));
  float sw=smoothstep(.5,.0,d);float y=p.y+tw*.13+sw*.1*sin(d*28.);
  float b=vn(vec3(uS,y*5.5,1.)),b2=vn(vec3(uS+9.,y*15.,4.));
  c=mix(uP[0],uP[1],smoothstep(.2,.5,b));c=mix(c,uP[2],smoothstep(.48,.75,b));c=mix(c,uP[3],smoothstep(.5,.8,b2)*.6);
  c*=.9+.25*fbm(vec3(q.x*3.,y*30.,q.z*3.));
  float ring=smoothstep(.3,.24,d);c=mix(c,mix(uP[2],uP[0],smoothstep(.02,.2,d+.05*sin(atan(dl.y*1.9,length(dl.xz))*3.+d*40.))),ring);
 }else if(uT==3){
  vec2 k=cell(q*2.4+.5*fbm(q*4.));float ed=k.y-k.x;vec2 k2=cell(q*6.+fbm(q*5.));float e2=k2.y-k2.x;
  float cr=smoothstep(.09,.0,ed),c2=smoothstep(.06,.0,e2)*.5;float n=fbm(q*3.);
  c=mix(uP[0],uP[1],smoothstep(.35,.62,n));c=mix(c,uP[2],clamp(cr+c2,0.,1.)*.85);c=mix(c,uP[3],smoothstep(.62,.72,abs(p.y)+.2*(n-.5)));
  e=uP[2]*cr*.35;h=.5+.5*(n-.5)+.12*h1(floor(q*2.4))-.18*cr-.05*c2;sp=.55;
 }else if(uT==4){
  float n=fbm(q*1.6),m=smoothstep(.5,.62,n);float te=floor((n-.5)*34.)/34.+.5;
  float rp=sin(dot(q,normalize(vec3(.8,1.6,.5)))*34.+fbm(q*2.6)*24.);
  float du=.5+.05*rp*(1.-m);c=mix(uP[1],uP[2],smoothstep(-.8,.9,rp)*.8+.2);c=mix(c,uP[3],smoothstep(.55,1.,rp)*.6);
  vec3 st=mix(uP[0],uP[2],fract((n-.5)*17.));st=mix(st,uP[1],.35);c=mix(c,st*(.8+.4*fbm(q*14.)),m);
  float cn=smoothstep(.035,.0,abs(fbm(q*1.3+20.)-.5));c=mix(c,uP[0]*.7,cn*.85);
  h=mix(du,.5+(te-.5)*2.6+.08,m)-cn*.2;
 }else if(uT==5){
  float n=fbm(q*2.2);vec2 k=cell(q*3.5);float ed=smoothstep(.1,.0,k.y-k.x);
  c=mix(uP[0],uP[1],smoothstep(.35,.65,n)+.3*(h1(floor(q*30.))-.5));e=uP[2]*ed*.55;c*=1.-.5*ed;h=.5+.8*(n-.5);sp=.3;
 }else if(uT==6){
  vec3 b=abs(p);vec2 g=b.x>b.y&&b.x>b.z?p.yz/b.x:(b.y>b.z?p.xz/b.y:p.xy/b.z);
  vec2 m=abs(fract(g*8.)-.5),s=abs(fract(g*32.)-.5);float road=smoothstep(.45,.475,max(m.x,m.y)),st=smoothstep(.42,.46,max(s.x,s.y));
  float n=fbm(q*2.4),dens=smoothstep(.38,.5,n);vec2 id=floor(g*32.);float bl=h1(vec3(id,uS));
  c=mix(uP[0],uP[1],bl*.8);c=mix(c,uP[2],step(.86,bl)*.7);c=mix(uP[0]*.9+vec3(.0,.03,.02),c,dens);c=mix(c,uP[0]*.55,max(road,st*.7)*dens);
  vec2 w=fract(g*128.);float li=step(.72,h1(vec3(floor(g*128.),2.)))*step(.25,w.x)*step(.25,w.y);
  e=uP[3]*(road*.95+li*.55*(1.-st)+st*.2)*(.12+.88*dens);
 }else if(uT==7){
  float n=fbm(q*2.+.6*fbm(q*4.));float pond=smoothstep(.43,.415,n);
  c=mix(uP[0],uP[1],smoothstep(.42,.64,n+.2*(fbm(q*11.)-.5)));c*=.75+.5*fbm(q*26.);
  c=mix(c,uP[2],pond);sp=pond;float dot1=smoothstep(.16,.1,cell(q*17.).x);c=mix(c,uP[3],dot1*(1.-pond)*step(.5,n));e=uP[3]*dot1*(1.-pond)*step(.5,n)*.25;
  h=mix(.5+(n-.42)*1.5,.5,pond);
 }else if(uT==8){
  float lon=atan(p.z,p.x),n=fbm(q*2.);float s=sin(lon*5.+p.y*7.+n*2.);
  c=mix(uP[0],uP[1],smoothstep(-.12,.12,s));float cap=p.y-.42-.16*sin(lon*7.+uS)-.1*sin(lon*3.);float fr=smoothstep(-.015,.015,cap);
  c=mix(c,uP[2],fr);vec3 z=q*15.;vec2 k=cell(z);float sk=smoothstep(.2,.17,k.x)*fr;vec3 id=h3(floor(z));c=mix(c,id.x<.5?uP[3]:uP[1],sk);
  h=.5+fr*.35*smoothstep(0.,.09,cap+.02)+sk*.08+.03*s*(1.-fr);sp=.5;
 }else if(uT==9){
  float n=fbm(q*3.);float cr=0.;for(int i=0;i<3;i++){float f=2.4*pow(2.1,float(i));vec2 k=cell(q*f);cr+=(smoothstep(.42,.36,k.x)*-.6+smoothstep(.1,.0,abs(k.x-.4))*.5)/(1.+float(i));}
  c=mix(uP[0],uP[1],clamp(n+cr*.35,0.,1.));h=.5+cr*.25+(n-.5)*.4;
 }else{
  float n=fbm(q*2.6+1.1*fbm(q*3.));c=vec3(n);h=n;
 }
 if(uOut==0)gl_FragColor=vec4(c,clamp(h,0.,1.));else if(uOut==1)gl_FragColor=vec4(e,sp);else gl_FragColor=vec4(vec3(h),1.);
}`});
  bakeQuad = new T.Mesh(new T.PlaneGeometry(2, 2), bakeMat); bakeQuad.frustumCulled = false; bakeScene.add(bakeQuad);
  cloudRT = bake(10, 3, KINDS.ocean.pals[0], 0, 0, 512);
}
function drawBake(rt, mat) { bakeQuad.material = mat; const o = R3.getRenderTarget(); R3.setRenderTarget(rt); R3.render(bakeScene, bakeCam); R3.setRenderTarget(o); }
function target(w, h, mip) { return new T.WebGLRenderTarget(w, h, {depthBuffer:false, wrapS:T.RepeatWrapping, wrapT:mip === 2 ? T.RepeatWrapping : T.ClampToEdgeWrapping, generateMipmaps:!!mip, minFilter:mip ? T.LinearMipmapLinearFilter : T.LinearFilter, anisotropy:mip ? 4 : 1}); }
function bake(type, seed, pal, shape, out, w) {
  const u = bakeMat.uniforms; u.uT.value = type; u.uS.value = seed % 97 * .37; u.uShape.value = shape; u.uOut.value = out; pal.forEach((c, i) => u.uP.value[i].set(c));
  const rt = target(w, w / 2, shape ? 2 : 1); drawBake(rt, bakeMat); return rt;
}
function bakeHeights(type, seed, pal, shape) {
  const rt = bake(type, seed, pal, shape, 2, 256); R3.readRenderTargetPixels(rt, 0, 0, 256, 128, readBuf); rt.dispose();
  const a = new Float32Array(256 * 128); for (let i = 0; i < a.length; i++) a[i] = readBuf[i * 4] / 255; return a;
}
const SKIES = [['#041b1b','#0d4a49','#e2673f','#f6cd8e'],['#170a0a','#5a2017','#e08a35','#ffe0a0'],['#0a1220','#1f3f5f','#c96a5a','#f3dcb4'],['#1a0c14','#6b2740','#e8806a','#ffdcb8'],['#0a1510','#24523c','#d9b04a','#fff0bf']];
let skyRT;
function bakeSky(i, seed) {
  skyMat ||= new T.ShaderMaterial({vertexShader:FSQ, depthTest:false, depthWrite:false, uniforms:{uP:bakeMat.uniforms.uP, uS:{value:0}}, fragmentShader:NOISE + `
varying vec2 vUv;uniform vec3 uP[4];uniform float uS;void main(){float a=vUv.x*6.2831853,t=(1.-vUv.y)*3.14159265;vec3 p=vec3(-cos(a)*sin(t),cos(t),sin(a)*sin(t)),q=p*1.5+uS;
 vec3 w=vec3(fbm(q+1.),fbm(q+4.),fbm(q+8.));float n=fbm(q+1.9*w),m=fbm(q*1.7+2.6*w+3.);
 float band=max(exp(-pow(p.y*.9+.3*p.x+.25*(w.x-.5),2.)*4.5),.75*exp(-pow(p.y+.62-.35*p.z,2.)*7.));
 vec3 c=mix(uP[0],uP[1],smoothstep(.28,.66,n)*(.55+.55*band));
 float hot=smoothstep(.45,.68,m)*(.16+.84*band);c=mix(c,uP[2],hot*.8);c=mix(c,uP[3],smoothstep(.6,.78,m)*band*.75);
 c*=1.-.6*smoothstep(.52,.68,fbm(q*2.6+w*2.+11.))*band;
 gl_FragColor=vec4(c,1.);}`});
  skyRT ||= target(2048, 1024, 0);
  skyMat.uniforms.uS.value = seed; SKIES[i].forEach((c, k) => bakeMat.uniforms.uP.value[k].set(c)); drawBake(skyRT, skyMat);
  LIGHT.uHaze.value.set(SKIES[i][1]); return skyRT.texture;
}

/* ---------- surface shader ---------- */
const SURF_V = `attribute vec3 tU;attribute vec3 tV;varying vec2 vUv;varying vec3 vO,vN,vW,vTu,vTv;uniform sampler2D tA;uniform float uDisp;
void main(){vUv=uv;vN=normal;vTu=tU;vTv=tV;float h=texture2D(tA,uv).a;vec3 p=position+normal*(h-.5)*uDisp;vO=p;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const SURF_F = NOISE + LIT + `uniform mat4 modelMatrix;varying vec2 vUv;varying vec3 vO,vN,vW,vTu,vTv;uniform sampler2D tA,tE;uniform float uDisp,uPx,uAir,uPulse,uBump;uniform vec3 uAirC;
void main(){vec4 A=texture2D(tA,vUv),E=texture2D(tE,vUv);float s=uPx;
 float hu=texture2D(tA,vUv+vec2(s,0.)).a-texture2D(tA,vUv-vec2(s,0.)).a,hv=texture2D(tA,vUv+vec2(0.,s*2.)).a-texture2D(tA,vUv-vec2(0.,s*2.)).a;
 vec3 n=normalize(vN)-uBump*(hu/(2.*s)*vTu/max(dot(vTu,vTu),.6)+hv/(4.*s)*vTv/max(dot(vTv,vTv),.6));
 float d=distance(cameraPosition,vW),R=length(modelMatrix[0].xyz),near=1.-smoothstep(R*.5,R*2.2,d);
 vec3 al=A.rgb;if(near>.0){float g=vn(vO*70.)*.6+vn(vO*190.)*.4;al*=1.+near*(g-.5)*.55*(1.-E.a*.6);}
 vec3 N=normalize(mat3(modelMatrix)*n),G=normalize(mat3(modelMatrix)*vN),EY=normalize(cameraPosition-vW);
 vec3 L=lit(vW,N);float lum=dot(L,vec3(.33));
 vec3 c=al*L+E.rgb*(1.15-.5*smoothstep(.3,1.3,lum))*(1.+uPulse*sin(uTime*1.3+vO.x*4.+vO.y*3.));
 c+=E.a*vec3(1.,.93,.8)*shine(vW,N,EY,60.)*.55;
 float f=pow(1.-max(dot(G,EY),0.),3.);c+=uAirC*uAir*f*lit(vW,G)*.75;
 gl_FragColor=vec4(tone(c,d),1.);}`;
const geoCache = {};
function surfGeo(kind) {
  if (geoCache[kind]) return geoCache[kind];
  const g = kind === 'torus' ? new T.TorusGeometry(.72, .3, 48, 128) : kind === 'moon' ? new T.SphereGeometry(1, 40, 24) : new T.SphereGeometry(1, 160, 90);
  const uv = g.attributes.uv, n = uv.count, U = new Float32Array(n * 3), W = new Float32Array(n * 3), P2 = Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = uv.getX(i) * P2;
    if (kind === 'torus') { const b = uv.getY(i) * P2, r = .72 + .3 * Math.cos(b); U.set([-P2 * r * Math.sin(a), P2 * r * Math.cos(a), 0], i * 3); W.set([-P2 * .3 * Math.sin(b) * Math.cos(a), -P2 * .3 * Math.sin(b) * Math.sin(a), P2 * .3 * Math.cos(b)], i * 3); }
    else { const t = (1 - uv.getY(i)) * Math.PI, s = Math.sin(t), c = Math.cos(t), p = Math.PI; U.set([P2 * Math.sin(a) * s, 0, P2 * Math.cos(a) * s], i * 3); W.set([p * Math.cos(a) * c, p * s, -p * Math.sin(a) * c], i * 3); }
  }
  g.setAttribute('tU', new T.BufferAttribute(U, 3)); g.setAttribute('tV', new T.BufferAttribute(W, 3)); g.shared = true;
  return geoCache[kind] = g;
}
const sh = (v, f, u, o) => new T.ShaderMaterial(Object.assign({vertexShader:v, fragmentShader:f, uniforms:Object.assign({}, LIGHT, u)}, o));

/* ---------- things that stand on worlds, and built worlds ---------- */
// aC = colour + effect (0..1 glow, 2 swirl, 3 spots). aO = direction and phase for floating pieces.
const PROP_V = `attribute vec4 aC;attribute vec4 aO;varying vec4 vC;varying vec3 vW,vN,vL,vP;uniform float uFloat;uniform float uTime;
void main(){vP=position;vec3 p=position+aO.xyz*uFloat*(1.+.18*sin(uTime*.5+aO.w*6.28));vec3 n=normal;vC=aC;vL=position;
#ifdef USE_INSTANCING
 vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*sc;p=(instanceMatrix*vec4(p,1.)).xyz;n=mat3(instanceMatrix)*(n/(sc*sc));
#endif
#ifdef USE_INSTANCING_COLOR
 vC.rgb*=instanceColor;
#endif
 vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`;
const PROP_F = NOISE + LIT + `varying vec4 vC;varying vec3 vW,vN,vL,vP;uniform int uMode;uniform vec3 uG;
void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-vW);vec3 a=vC.rgb;float g=vC.a;vec3 L=lit(vW,N);
 if(g>1.5&&g<2.5){float r=length(vP.xy-vec2(0.,.72)),t=atan(vP.y-.72,vP.x);a=mix(a,uG,smoothstep(-.15,.15,sin(t*3.+r*30.)));g=0.;}
 else if(g>2.5){float r=cell(normalize(vP-vec3(0.,.55,0.))*2.6).x;a=mix(uG,a,smoothstep(.26,.31,r));g=0.;}
 vec3 c=a*L*(1.-.5*min(g,1.))+a*g;
 if(uMode==1){vec2 u=vec2(abs(normalize(vP.xz).x)>.7?vL.z:vL.x,vL.y)*150.;vec2 f=fract(u);float on=step(.45,h1(vec3(floor(u),floor(vC.r*40.))))*step(.25,f.x)*step(.3,f.y)*step(abs(vP.y),.995);
  float dk=1.-smoothstep(.35,1.2,dot(L,vec3(.33)));c+=uG*on*(.25+.75*dk);}
 if(uMode==2){float f=pow(1.-abs(dot(N,E)),2.);c+=uG*f*.8+vec3(1.)*shine(vW,N,E,24.)*.5;}
 if(uMode==3)c+=vec3(1.,.95,.85)*shine(vW,N,E,30.)*.35;
 gl_FragColor=vec4(tone(c,distance(cameraPosition,vW)),1.);}`;
const propMat = (mode, g, fl) => sh(PROP_V, PROP_F, {uMode:{value:mode}, uG:{value:col(g)}, uFloat:{value:fl || 0}}, {side:mode === 4 ? T.DoubleSide : T.FrontSide});

function paint(g, c, glow) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 4), k = col(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b, glow || 0], i * 4); g.setAttribute('aC', new T.BufferAttribute(a, 4)); return g; }
function merge(list) {
  const out = new T.BufferGeometry();
  for (const [k, s] of [['position', 3], ['normal', 3], ['aC', 4]]) { const a = new Float32Array(list.reduce((n, g) => n + g.attributes[k].array.length, 0)); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, s)); }
  return out;
}
const flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };

function scatter(geo, mat, n, place) {
  const m = new T.InstancedMesh(geo, mat, n), M = new T.Matrix4(), Q = new T.Quaternion(), up = V(0, 1, 0), S = V(), tw = new T.Quaternion(); let k = 0;
  for (let i = 0; i < n * 4 && k < n; i++) { const o = place(i); if (!o) continue; Q.setFromUnitVectors(up, o.n).multiply(tw.setFromAxisAngle(up, o.a || 0)); S.set(o.w, o.h, o.d || o.w); m.setMatrixAt(k, M.compose(o.p, Q, S)); m.setColorAt(k, col(o.c || '#ffffff')); k++; }
  m.count = k; m.frustumCulled = false; return m;
}

function addProps(w, K, pal, rand) {
  const f = w.frame, H = w.hAt, dir = () => { const z = rand() * 2 - 1, a = rand() * 6.283, s = Math.sqrt(1 - z * z); return V(Math.cos(a) * s, z, Math.sin(a) * s); };
  const onS = (n, sink) => n.clone().multiplyScalar(1 + (H(n) - .5) * K.disp - sink), pick = a => a[rand() * a.length | 0];
  if (K.props === 'city') {
    const box = paint(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), '#fff'), tall = merge([paint(new T.CylinderGeometry(.32, .5, 1, 8).translate(0, .5, 0), '#fff'), paint(new T.CylinderGeometry(.02, .04, .35, 5).translate(0, 1.1, 0), pal[3], .9)]);
    const ok = n => noise3(n.x * 2.4 + w.s, n.y * 2.4, n.z * 2.4), shade = () => col(pal[1]).lerp(col(pal[2]), rand());
    f.add(scatter(box, propMat(1, pal[3]), 620, () => { const n = dir(), k = ok(n); if (k < .42) return; const s = .022 + rand() * .03; return {n, p:onS(n, .01), w:s, d:s * (.7 + rand() * .6), h:.03 + Math.pow(rand(), 2.5) * (k - .3) * .6, a:rand() * 6, c:shade()}; }));
    f.add(scatter(tall, propMat(1, pal[3]), 46, () => { const n = dir(); if (ok(n) < .55) return; return {n, p:onS(n, .01), w:.04 + rand() * .035, h:.14 + rand() * .2, a:rand() * 6, c:shade()}; }));
  }
  if (K.props === 'crystal') {
    const g = paint(flat(new T.CylinderGeometry(.5, .36, .78, 6, 1).translate(0, .39, 0)), '#fff', .28), tip = paint(flat(new T.ConeGeometry(.5, .34, 6, 1).translate(0, .95, 0)), '#fff', .4);
    const hubs = Array.from({length:26}, dir);
    f.add(scatter(merge([g, tip]), propMat(2, pal[2]), 230, () => { const n = pick(hubs).clone().addScaledVector(dir(), .16).normalize(), h = .06 + Math.pow(rand(), 2) * .36; const lean = n.clone().addScaledVector(dir(), .34).normalize(); return {n:lean, p:onS(n, .04), w:h * (.2 + rand() * .14), h, a:rand() * 6, c:col(pal[2]).lerp(col(pal[3]), rand() * .8)}; }));
  }
  if (K.props === 'shroom') {
    const stem = paint(new T.CylinderGeometry(.09, .15, .6, 8).translate(0, .3, 0), '#fff1d6'), pts = [[.5,.5],[.47,.62],[.38,.78],[.22,.9],[.001,.95]].map(a => new T.Vector2(...a));
    const cap = paint(new T.LatheGeometry(pts, 18), pal[3], 3), under = paint(new T.CylinderGeometry(.5, .1, .06, 18).translate(0, .48, 0), '#f3d9b0', .12);
    f.add(scatter(merge([stem, cap, under]), propMat(0, '#fff6e0'), 210, () => { const n = dir(); if (H(n) < .53) return; const h = .07 + Math.pow(rand(), 3) * .3; return {n:n.clone().addScaledVector(dir(), .12).normalize(), p:onS(n, .008), w:h * (.8 + rand() * .5), h, a:rand() * 6, c:rand() < .7 ? '#ffffff' : pick(['#ffd9a0', '#ffb0a0', '#e8ffd0'])}; }));
  }
  if (K.props === 'candy') {
    const st = paint(new T.CylinderGeometry(.025, .025, .5, 6).translate(0, .25, 0), '#fffaf0'), d = paint(new T.SphereGeometry(.3, 22, 14).scale(1, 1, .32).translate(0, .72, 0), '#fff', 2);
    f.add(scatter(merge([st, d]), propMat(3, '#fff6ea'), 80, () => { const n = dir(); if (n.y > .5) return; const h = .14 + rand() * .22; return {n, p:onS(n, .02), w:h, h, a:rand() * 6, c:pick([pal[2], pal[3], pal[0]])}; }));
    f.add(scatter(paint(new T.SphereGeometry(.5, 14, 10).scale(1, .8, 1), '#fff'), propMat(3, '#fff'), 90, () => { const n = dir(), h = .03 + rand() * .05; return {n, p:onS(n, .0), w:h * 1.3, h, c:pick([pal[2], pal[3], '#fff3e0'])}; }));
  }
  if (K.props === 'trees') {
    const g = merge([paint(new T.CylinderGeometry(.06, .08, .3, 5).translate(0, .15, 0), '#7a5236'), paint(flat(new T.ConeGeometry(.32, .5, 7).translate(0, .5, 0)), '#fff'), paint(flat(new T.ConeGeometry(.24, .42, 7).translate(0, .78, 0)), '#fff')]);
    f.add(scatter(g, propMat(0, '#fff'), 420, () => { const u = rand(), v = rand(), h = w.hUV(u, v); if (h < .54 || h > .82) return; const a = u * 6.2832, b = v * 6.2832, n = V(Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)); return {n, p:V(.72 * Math.cos(a), .72 * Math.sin(a), 0).addScaledVector(n, .3 + (h - .5) * K.disp - .004), w:.05 + rand() * .035, h:.05 + rand() * .05, a:rand() * 6, c:col(pal[2]).multiplyScalar(.6 + rand() * .5)}; }));
  }
}

function buildCube(w, pal, rand) {
  const N = 13, S = .6, step = 2 * S / N, box = paint(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), '#fff'), it = [], ax = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  for (const a of ax) { const n = V(...a), u = V(a[1], a[2], a[0]), v = n.clone().cross(u);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const p = n.clone().multiplyScalar(S - step).addScaledVector(u, (i + .5) * step - S).addScaledVector(v, (j + .5) * step - S), q = p.clone().multiplyScalar(2.6).addScalar(w.s % 50);
      const h = noise3(q.x, q.y, q.z) * .7 + noise3(q.x * 2.3, q.y * 2.3, q.z * 2.3) * .3, lv = h < .42 ? 0 : Math.min(5, 1 + Math.floor((h - .42) * 14)), c = col(lv === 0 ? pal[0] : lv === 1 ? pal[1] : lv < 4 ? pal[2] : lv === 4 ? '#9a8f80' : pal[3]).multiplyScalar(.9 + rand() * .2);
      it.push({n, u, p, h:step * (1 + lv * .5), c, w:step});
      if ((lv === 2 || lv === 3) && rand() < .13) { const top = p.clone().addScaledVector(n, step * (1 + lv * .5)); it.push({n, u, p:top, h:step * .8, w:step * .3, c:col('#7a5236')}, {n, u, p:top.clone().addScaledVector(n, step * .7), h:step * .9, w:step * .95, c:col(pal[2]).multiplyScalar(.68)}); }
    } }
  const m = new T.InstancedMesh(box, propMat(3, '#fff'), it.length), M = new T.Matrix4(), B = new T.Matrix4();
  it.forEach((o, i) => { B.makeBasis(o.u, o.n, o.u.clone().cross(o.n)); M.copy(B).scale(V(o.w * 1.001, o.h, o.w * 1.001)).setPosition(o.p); m.setMatrixAt(i, M); m.setColorAt(i, o.c); });
  m.frustumCulled = false; w.frame.add(m, new T.Mesh(paint(new T.BoxGeometry(1.1, 1.1, 1.1), pal[0]), propMat(0, '#fff')));
}

function buildBroken(w, pal, rand) {
  const ico = new T.IcosahedronGeometry(1, 0).attributes.position, P = [], C = [], O = [], c0 = col(pal[0]), c1 = col(pal[1]), g2 = col(pal[2]), g3 = col(pal[3]), D = 7, s = w.s % 40;
  const put = (v, o, c, g) => { P.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b, g); O.push(...o); };
  for (let f = 0; f < 20; f++) {
    const k = [0, 1, 2].map(i => V().fromBufferAttribute(ico, f * 3 + i)), m = k[0].clone().add(k[1]).add(k[2]).normalize(), o = [...m.clone().multiplyScalar(.4 + rand() * 1.5).toArray(), rand()];
    const e = k.map(v => v.clone().lerp(m, .07)), at = (i, j, r) => { const n = e[0].clone().multiplyScalar(1 - (i + j) / D).addScaledVector(e[1], i / D).addScaledVector(e[2], j / D).normalize(), h = noise3(n.x * 5 + s, n.y * 5, n.z * 5) * .6 + noise3(n.x * 13 + s, n.y * 13, n.z * 13) * .4; return n.multiplyScalar(r ? .93 + h * .14 : .58 + h * .14); };
    const tri = (a, b, c, top) => { for (const v of [a, b, c]) { const t = Math.min(1, Math.max(0, (v.length() - .62) / .36)); const cc = top ? c0.clone().lerp(c1, Math.min(1, Math.max(0, (v.length() - .96) * 10))) : g3.clone().lerp(g2, Math.min(1, t * 2)).lerp(c0, Math.max(0, t * 1.7 - .7)); put(v, o, cc, top ? 0 : Math.max(0, .95 - t * 1.1)); } };
    for (let i = 0; i < D; i++) for (let j = 0; j < D - i; j++) { tri(at(i,j,1), at(i+1,j,1), at(i,j+1,1), 1); tri(at(i,j,0), at(i,j+1,0), at(i+1,j,0)); if (i + j < D - 1) { tri(at(i+1,j,1), at(i+1,j+1,1), at(i,j+1,1), 1); tri(at(i+1,j,0), at(i,j+1,0), at(i+1,j+1,0)); } }
    const edge = (a, b) => { const A = at(...a, 1), B = at(...b, 1), a2 = at(...a, 0), b2 = at(...b, 0); tri(A, a2, B); tri(B, a2, b2); };
    for (let i = 0; i < D; i++) { edge([i,0],[i+1,0]); edge([D-i,i],[D-i-1,i+1]); edge([0,D-i],[0,D-i-1]); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 4)); g.setAttribute('aO', new T.Float32BufferAttribute(O, 4)); g.computeVertexNormals();
  w.frame.add(new T.Mesh(g, propMat(4, '#fff', .3)), w.core = starBall([pal[2], pal[2], pal[3], pal[2]], .4, 1.1));
}

function buildGyro(w, pal) {
  const band = (r, wd, th, c, teeth) => { const pr = [[r-th,-wd],[r,-wd],[r,wd],[r-th,wd],[r-th,-wd]].map(a => new T.Vector2(...a)), l = [paint(flat(new T.LatheGeometry(pr, 72)), c), paint(new T.TorusGeometry(r + .004, .012, 6, 72).rotateX(Math.PI / 2).translate(0, wd * .6, 0), pal[3], .8), paint(new T.TorusGeometry(r + .004, .012, 6, 72).rotateX(Math.PI / 2).translate(0, -wd * .6, 0), pal[3], .8)];
    for (let i = 0; i < teeth; i++) l.push(paint(new T.BoxGeometry(.055, wd * 1.5, r * 2.6 / teeth).translate(r + .02, 0, 0).rotateY(i / teeth * 6.2832), i % 4 ? c : pal[2])); return new T.Mesh(merge(l), propMat(3, '#fff')); };
  const a = band(1, .13, .07, pal[0], 32), b = band(.8, .1, .055, pal[1], 24), c = band(.61, .08, .05, pal[2], 16);
  a.rotation.x = .2; b.rotation.z = 1.2; c.rotation.x = 1.5; w.frame.add(a, b, c, w.core = starBall([pal[3], pal[3], '#ffffff', pal[3]], .3, .9));
  w.tick.push((dt) => { a.rotateY(dt * .16); b.rotateY(-dt * .24); b.rotateX(dt * .11); c.rotateY(dt * .35); c.rotateZ(dt * .17); });
}

const BILL_V = `varying vec2 vP;varying vec3 vW;void main(){vP=position.xy;vec4 c=modelMatrix*vec4(0.,0.,0.,1.);vW=c.xyz;float s=length(modelMatrix[0].xyz);vec4 m=viewMatrix*c;m.xy+=position.xy*s;gl_Position=projectionMatrix*m;}`;
const glow = (o) => Object.assign({transparent:true, depthWrite:false, blending:T.AdditiveBlending}, o);
function starBall(pal, r, halo) {
  const g = new T.Group(), P = {value:pal.map(col)};
  g.add(new T.Mesh(surfGeo('moon'), sh(`varying vec3 vO,vN,vW;void main(){vO=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
    NOISE + LIT + `varying vec3 vO,vN,vW;uniform vec3 uP[4];void main(){vec3 q=vO*3.;float n=fb3(q+vec3(fb3(q*1.5+uTime*.08),fb3(q*1.5+4.),uTime*.06)*2.);float f=max(dot(normalize(vN),normalize(cameraPosition-vW)),0.);
    vec3 c=mix(uP[0],uP[1],smoothstep(.3,.55,n));c=mix(c,uP[2],smoothstep(.5,.75,n));c=mix(uP[3]*1.05,c,smoothstep(0.,.5,f))+uP[2]*.12*f;gl_FragColor=vec4(c,1.);}`, {uP:P})));
  g.add(new T.Mesh(new T.PlaneGeometry(2 * halo * 3, 2 * halo * 3), sh(BILL_V, NOISE + LIT + `varying vec2 vP;varying vec3 vW;uniform vec3 uP[4];uniform float uH;void main(){float r=length(vP),a=atan(vP.y,vP.x);if(r<.9)discard;float e=max(r-1.,0.);
    float ray=.75+.5*vn(vec3(cos(a)*3.,sin(a)*3.,uTime*.25-r*1.6));float k=exp(-e*2.6/uH)*ray*.8+exp(-e*11.)*.5;k*=1.-smoothstep(uH*1.8,uH*3.,r);gl_FragColor=vec4(mix(uP[0],uP[1],exp(-e*3.))*k,1.);}`, {uP:P, uH:{value:halo}}, glow())));
  g.scale.setScalar(r); return g;
}

function buildHole(w, pal) {
  const P = {value:pal.map(col)}, disk = `
  float arm(float r,float a,float t){float b=a-t/r+4./r;return fb3(vec3(cos(b)*r*3.,sin(b)*r*3.,r*5.));}
  vec3 swirl(float r,float a){float f=fract(uTime*.12),g=fract(uTime*.12+.5);float n=mix(arm(r,a,f*9.),arm(r,a+2.,g*9.),abs(f*2.-1.));float k=smoothstep(.56,.68,r)*(1.-smoothstep(.95,1.75,r));float b=smoothstep(.25,.75,n);return mix(uP[0],mix(uP[1],uP[2],smoothstep(.9,.6,r)),b)*k*(.35+1.2*b);}`;
  w.frame.add(new T.Mesh(surfGeo('moon'), sh(`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position*.46,1.);}`, `void main(){gl_FragColor=vec4(0.,0.,0.,1.);}`)));
  const d = new T.Mesh(new T.RingGeometry(.54, 1.8, 96, 1).rotateX(-Math.PI / 2), sh(`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, NOISE + LIT + `varying vec3 vP;uniform vec3 uP[4];${disk}void main(){gl_FragColor=vec4(swirl(length(vP.xz),atan(vP.z,vP.x))*1.15,1.);}`, {uP:P}, glow({side:T.DoubleSide})));
  w.tilt.add(d, new T.Mesh(new T.PlaneGeometry(4, 4), sh(BILL_V, NOISE + LIT + `varying vec2 vP;varying vec3 vW;uniform vec3 uP[4];void main(){float r=length(vP),a=atan(vP.y,vP.x);float n=.7+.6*vn(vec3(cos(a)*3.+uTime*.4,sin(a)*3.,2.));
    float k=exp(-pow((r-.53)*24.,2.))*1.5+exp(-pow((r-.66)*7.,2.))*.6*n+.16*exp(-r*2.)*step(.46,r);k*=smoothstep(.44,.5,r)*(1.-smoothstep(1.2,2.,r));gl_FragColor=vec4(mix(uP[1],uP[2],exp(-pow((r-.53)*16.,2.)))*k,1.);}`, {uP:P}, glow())));
  w.tilt.children.forEach(o => o.renderOrder = 2);
}

/* ---------- putting one world together ---------- */
function makeWorld(d) {
  const K = KINDS[d.t], pal = K.pals[d.pal % 4], rand = rng(d.seed), w = {d, K, s:d.seed % 97, tick:[], rts:[]};
  const g = w.group = new T.Group(), tilt = w.tilt = new T.Group(), spin = new T.Group(), frame = w.frame = new T.Group();
  g.add(tilt); tilt.add(spin); spin.add(frame); tilt.rotation.set((rand() - .5) * .5, rand() * 6, .12 + rand() * .3);
  if (K.torus) { frame.rotation.x = Math.PI / 2; tilt.rotation.set(.5 + rand() * .3, rand() * 6, .2); }
  let hs = null;
  w.hUV = (u, v) => hs ? hs[Math.min(127, v * 128 | 0) * 256 + (u * 256 & 255)] : .5;
  w.hAt = n => hs ? w.hUV(fr(Math.atan2(n.z, -n.x) / 6.283185), 1 - Math.acos(Math.max(-1, Math.min(1, n.y))) / Math.PI) : .5;
  if (K.bake >= 0) {
    const sz = d.lite ? 256 : TEX, A = bake(K.bake, d.seed, pal, K.torus | 0, 0, sz), E = bake(K.bake, d.seed, pal, K.torus | 0, 1, d.lite ? 256 : K.bake === 6 || K.bake === 1 ? TEX : TEX / 2); w.rts.push(A, E);
    if (K.disp) hs = bakeHeights(K.bake, d.seed, pal, K.torus | 0);
    const disp = K.disp || 0;
    frame.add(new T.Mesh(surfGeo(K.torus ? 'torus' : 'sphere'), sh(SURF_V, SURF_F, {tA:{value:A.texture}, tE:{value:E.texture}, uDisp:{value:disp}, uBump:{value:disp * 1.15}, uPx:{value:1.2 / (d.lite ? 256 : 1024)}, uAir:{value:K.air ? 1 : 0}, uAirC:{value:col(K.air || 0)}, uPulse:{value:d.t === 'lava' ? .18 : 0}})));
    if (K.props) addProps(w, K, pal, rand);
  }
  if (d.t === 'cube') buildCube(w, pal, rand);
  if (d.t === 'broken') buildBroken(w, pal, rand);
  if (d.t === 'gyro') buildGyro(w, pal);
  if (d.t === 'sun') frame.add(starBall(pal, 1, 1));
  if (d.t === 'hole') buildHole(w, pal);

  if (K.clouds) { const c = new T.Mesh(surfGeo('sphere'), sh(`varying vec2 vUv;varying vec3 vN,vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position*1.075,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
      LIT + `varying vec2 vUv;varying vec3 vN,vW;uniform sampler2D tC;uniform float uK;void main(){float n=texture2D(tC,vUv).r;float a=smoothstep(.5,.66,n)*uK;a*=smoothstep(1.,14.,distance(cameraPosition,vW));if(a<.01)discard;gl_FragColor=vec4(tone(vec3(1.,.97,.93)*lit(vW,normalize(vN)),distance(cameraPosition,vW)),a*.92);}`, {tC:{value:cloudRT.texture}, uK:{value:K.clouds}}, {transparent:true, depthWrite:false}));
    c.rotation.y = rand() * 6; w.tick.push(dt => c.rotation.y += dt * .012); spin.add(c); }
  if (K.air && !K.torus && d.t !== 'cube') g.add(new T.Mesh(surfGeo('moon'), sh(`varying vec3 vN,vW;void main(){vec4 w=modelMatrix*vec4(position*1.16,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
      LIT + `varying vec3 vN,vW;uniform vec3 uC;void main(){vec3 N=normalize(vN);float k=-dot(N,normalize(cameraPosition-vW));float a=pow(smoothstep(.0,.52,k),2.2);gl_FragColor=vec4(uC*a*.6*lit(vW,N),1.);}`, {uC:{value:col(K.air)}}, glow({side:T.BackSide}))));
  if (d.ring) { const m = new T.Mesh(new T.RingGeometry(1.5, 2.35, 128, 1).rotateX(-Math.PI / 2), sh(`varying vec3 vP,vW,vC;varying float vR;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vC=modelMatrix[3].xyz;vR=length(modelMatrix[0].xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
      NOISE + LIT + `varying vec3 vP,vW,vC;varying float vR;uniform vec3 uP[4];uniform float uS;
      float hid(vec3 S){vec3 d=normalize(S-vW),o=vC-vW;float t=dot(o,d);return t<0.?1.:smoothstep(.93,1.05,length(o-d*t)/vR);}
      void main(){float r=length(vP.xz),k=vn(vec3(r*14.,uS,1.))*.6+vn(vec3(r*60.,uS,2.))*.4;float a=smoothstep(1.5,1.54,r)*smoothstep(2.35,2.28,r)*smoothstep(.28,.5,k);a*=1.-.9*smoothstep(.03,.015,abs(r-1.98));
      vec3 c=mix(uP[1],uP[2],vn(vec3(r*9.,uS,3.)));vec3 l=uHaze*.7+vec3(.1)+uKey*vec3(1.05,.98,.88)*hid(vW+vec3(-.55,.6,.6)*900.)*.9;for(int i=0;i<4;i++)l+=uSunC[i]*hid(uSunP[i])*.8;
      float g=distance(cameraPosition,vW);gl_FragColor=vec4(tone(c*l*(.85+.3*vn(vP*90.)),g),a*.9*smoothstep(.5,6.,g));}`, {uP:{value:pal.map(col)}, uS:{value:w.s}}, {transparent:true, depthWrite:false, side:T.DoubleSide})); m.renderOrder = 1; tilt.add(m); }
  for (let i = 0; i < (d.moons || 0); i++) {
    const A = bake(9, d.seed + i * 7, i % 2 ? ['#6b4a3a','#d9a87a','#000','#000'] : ['#5f6a68','#e2ddcc','#000','#000'], 0, 0, d.lite ? 256 : 512), E = blackTex(); w.rts.push(A);
    const m = new T.Mesh(surfGeo('moon'), sh(SURF_V, SURF_F, {tA:{value:A.texture}, tE:{value:E}, uDisp:{value:.1}, uBump:{value:.16}, uPx:{value:1.2 / 512}, uAir:{value:0}, uAirC:{value:col(0)}, uPulse:{value:0}}));
    const R = (d.ring ? 2.65 : 1.75) + i * .5, sp = .16 / (1 + i * .5), ph = rand() * 6, tl = (rand() - .5) * .5, sc = .1 + rand() * .1; let t = ph;
    m.scale.setScalar(sc); tilt.add(m); const f = dt => { t += dt * sp; m.position.set(Math.cos(t) * R, Math.sin(t) * R * tl, Math.sin(t) * R); m.rotation.y = -t; }; f(0); w.tick.push(f); (w.moons ||= []).push([m, sc]);
  }
  const rate = {gas:.05, sun:.02, cube:.05, hole:0, broken:.03, gyro:0}[d.t] ?? .02; w.tick.push(dt => spin.rotation.y += dt * rate);
  w.place = () => { g.position.set(d.x, d.y, d.z); g.scale.setScalar(d.r); g.updateMatrixWorld(true); };
  w.place();
  // Distance from the surface, in world sizes, for a point in the world's own space.
  w.sdf = K.torus ? p => { const q = Math.hypot(p.x, p.y) - .72; return Math.hypot(q, p.z) - .3 - (w.hUV(fr(Math.atan2(p.y, p.x) / 6.2832), fr(Math.atan2(p.z, q) / 6.2832)) - .5) * K.disp; }
    : d.t === 'cube' ? p => { const x = Math.abs(p.x) - .68, y = Math.abs(p.y) - .68, z = Math.abs(p.z) - .68; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0); }
    : p => { const l = p.length() || .001; if (d.t === 'broken') return l - .45; if (d.t === 'gyro') return l - .34; if (d.t === 'hole') return l - .3; return l - 1 - (K.disp ? (w.hAt(p.clone().divideScalar(l)) - .5) * K.disp : 0); };
  w.dispose = () => { w.rts.forEach(r => r.dispose()); g.traverse(o => { if (o.geometry && !o.geometry.shared) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); g.removeFromParent(); };
  return w;
}
let _black; const blackTex = () => { if (!_black) { _black = new T.DataTexture(new Uint8Array(4), 1, 1); _black.needsUpdate = true; } return _black; };
