// The road and everything along it. One route, 1200 metres: harbour city, bridge, tunnel, hill, the site.
// All colour is handled as plain display colour (no tone mapping), so it stays a painting.
window.buildWorld=function(THREE,quality){
const {Vector3:V3,Color}=THREE;
let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;const rr=(a,b)=>a+(b-a)*R();
const col=h=>{const n=parseInt(h.slice(1),16);return new V3((n>>16)/255,(n>>8&255)/255,(n&255)/255)};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

// ---------- the line of the road ----------
const S0=-120,S1=1420,N=S1-S0+1;
const kappa=s=>{let k=0;const b=(a,c,v)=>{k+=v*ss(a,a+26,s)*(1-ss(c-26,c,s))};
  b(20,110,.0042);b(110,200,-.0050);b(226,330,.0082);b(330,585,-.0052);b(590,740,-.0072);b(765,872,.0118);b(872,985,-.0128);b(985,1085,.0124);b(1085,1165,-.0088);return k};
const elev=s=>8+20*ss(200,410,s)-3*ss(430,590,s)+36*ss(740,1180,s);
const px=new Float32Array(N),py=new Float32Array(N),pz=new Float32Array(N),ph=new Float32Array(N);
{let x=0,z=0,h=0;const i0=-S0;for(let i=i0;i<N;i++){px[i]=x;pz[i]=z;ph[i]=h;py[i]=elev(S0+i);h+=kappa(S0+i);x+=Math.sin(h);z-=Math.cos(h)}x=0;z=0;h=0;for(let i=i0;i>=0;i--){px[i]=x;pz[i]=z;ph[i]=h;py[i]=elev(S0+i);h-=kappa(S0+i-1);x-=Math.sin(h);z+=Math.cos(h)}}
function at(s,lat=0,up=0,out){let f=Math.min(N-1.001,Math.max(0,s-S0)),i=f|0;f-=i;const L=(a)=>a[i]+(a[i+1]-a[i])*f;const h=L(ph);out=out||{};out.h=h;out.x=L(px)+Math.cos(h)*lat;out.z=L(pz)+Math.sin(h)*lat;out.y=L(py)+up;out.pitch=Math.atan(L(py)*0+(py[Math.min(N-1,i+2)]-py[Math.max(0,i-2)])/4);return out}

// ---------- shared light ----------
const U={uT:{value:0},uTop:{value:new V3},uMid:{value:new V3},uHor:{value:new V3},uSun:{value:new V3(0,.2,-1)},uSunC:{value:new V3},uSunSize:{value:.05},
 uAmbT:{value:new V3},uAmbB:{value:new V3},uFogD:{value:.003},uLit:{value:.5},uLamp:{value:1},uLampC:{value:col('#ffb35c')},uWet:{value:0},uSnow:{value:0},uStars:{value:0},uCloud:{value:.4},uCamS:{value:0},uCamP:{value:new V3},uHead:{value:1},uSpring:{value:0},uMirror:{value:0}};
const common=`
uniform float uT,uFogD,uLit,uLamp,uWet,uSnow,uStars,uCloud,uCamS,uHead,uSpring,uSunSize,uMirror;uniform vec3 uTop,uMid,uHor,uSun,uSunC,uAmbT,uAmbB,uLampC,uCamP;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08;}
vec3 skyCol(vec3 d){float y=max(d.y,-.02);vec3 c=mix(uHor,uMid,smoothstep(0.,.2,y));c=mix(c,uTop,smoothstep(.14,.62,y));
 float a=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uSun.x,0.,uSun.z))),0.);c=mix(c,uSunC,pow(a,5.)*.55*(1.-smoothstep(0.,.42,y)));return c;}
vec3 fogIt(vec3 c,vec3 p){vec3 d=p-cameraPosition;float l=length(d);float f=1.-exp(-pow(l*uFogD,1.35));f*=1.-smoothstep(30.,190.,p.y-cameraPosition.y)*.55;d/=l;return mix(c,skyCol(vec3(d.x,max(d.y,0.),d.z)),clamp(f,0.,1.));}
vec3 lightIt(vec3 b,vec3 n){float w=n.y*.5+.5;vec3 a=mix(uAmbB,uAmbT,w);float l=max(dot(n,uSun),0.);l=smoothstep(.05,.4,l)*.7+l*.3;return b*(a+uSunC*l);}
`;
const mat=(vs,fs,o={})=>new THREE.ShaderMaterial({uniforms:{...U,...(o.u||{})},vertexShader:o.raw?vs:`varying vec3 vP;varying vec3 vN;${vs}`,fragmentShader:`${common}varying vec3 vP;varying vec3 vN;${fs}`,side:o.side||THREE.FrontSide,transparent:!!o.t,depthWrite:o.dw!==false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending});
const VS=`varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
const scene=new THREE.Scene();const G=THREE.BufferGeometry,A=THREE.Float32BufferAttribute;
const add=(m,f=false)=>{m.frustumCulled=f;scene.add(m);return m};

// ---------- sky ----------
const sky=add(new THREE.Mesh(new THREE.SphereGeometry(1,40,24),mat(`varying vec3 vD;void main(){vD=position;vN=normal;vP=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*900.,1.);gl_Position=p.xyww;}`,`varying vec3 vD;
void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);float el=max(d.y,0.);
 // long painted clouds
 vec2 q=vec2(atan(d.x,-d.z)*2.4,el*9.);float cl=fbm(vec2(q.x*1.6+uT*.004,q.y*2.2));float band=smoothstep(.52-.2*uCloud,.62,cl)*smoothstep(0.,.05,el)*(1.-smoothstep(.35,.75,el));
 float side=max(dot(normalize(vec3(d.x,.1,d.z)),normalize(vec3(uSun.x,.1,uSun.z))),0.);
 vec3 cc=mix(mix(uTop,uMid,.55),uSunC*1.05+.04,pow(side,2.)*.8*(1.-el*1.3));float edge=smoothstep(.52-.2*uCloud,.58,cl)-smoothstep(.58,.68,cl);cc+=uSunC*edge*.35*side;c=mix(c,cc,band*uCloud);
 if(uStars>0.){vec2 g=vec2(atan(d.x,-d.z)*60.,asin(clamp(d.y,-1.,1.))*60.);vec2 id=floor(g);float r=h2(id);vec2 f=fract(g)-.5-(vec2(h2(id+3.),h2(id+9.))-.5)*.7;float tw=.7+.3*sin(uT*2.+r*60.);c+=vec3(.9,.93,1.)*smoothstep(.12*r,.0,length(f))*step(.72,r)*uStars*tw*smoothstep(.02,.25,el)*(1.-band);}
 float sd=distance(d,uSun);float disc=1.-smoothstep(uSunSize,uSunSize*1.05,sd);vec3 dc=mix(uSunC*1.15+vec3(.12,.1,.06),mix(vec3(.98,.30,.27),vec3(1.,.74,.36),smoothstep(-.9,.8,(d.y-uSun.y)/uSunSize)),step(.06,uSunSize));c+=uSunC*exp(-sd*7.)*.35;c=mix(c,dc,disc*(1.-band*uCloud*.35));
 gl_FragColor=vec4(c,1.);}`,{side:THREE.BackSide,dw:false})));sky.renderOrder=-10;

// ---------- sea ----------
const mid=at(420);
const sea=add(new THREE.Mesh(new THREE.PlaneGeometry(2600,2600,1,1).rotateX(-Math.PI/2).translate(mid.x,0,mid.z),mat(VS,`varying vec2 vU;void main(){vec3 d=vP-cameraPosition;float l=length(d);d/=l;float w=fbm(vec2(vP.x*.05+uT*.06,vP.z*.16));float w2=vn(vP.xz*vec2(.5,1.6)+uT*.5);
 vec3 r=reflect(d,normalize(vec3((w-.5)*.22+(w2-.5)*.1,1.,(w-.5)*.2)));vec3 c=skyCol(vec3(r.x,abs(r.y),r.z));float fr=pow(1.-max(-d.y,0.),3.);c=mix(uTop*.42+uAmbB*.15,c*.9,.25+.7*fr);
 float g=pow(max(dot(normalize(r),uSun),0.),90.);c+=uSunC*g*1.3+uSunC*step(.72,w2)*pow(max(dot(normalize(vec3(r.x,0.,r.z)),normalize(vec3(uSun.x,0.,uSun.z))),0.),40.)*.5;
 c=mix(c,c*.86,step(.55,w));gl_FragColor=vec4(fogIt(c,vP),1.);}`)));

// ---------- ribbons that follow the road ----------
function ribbon(sA,sB,step,prof,m){ // prof: s -> [[lat,up],...]
  const pos=[],uv=[],nor=[],idx=[];let k=0,row=0;for(let s=sA;s<=sB+.01;s+=step){const pr=prof(s);k=pr.length;const f=at(s);for(let j=0;j<k;j++){pos.push(f.x+Math.cos(f.h)*pr[j][0],f.y+pr[j][1],f.z+Math.sin(f.h)*pr[j][0]);uv.push(pr[j][2]==null?pr[j][0]:pr[j][2],s);nor.push(0,1,0)}
    if(row)for(let j=0;j<k-1;j++){const a=(row-1)*k+j,b=a+1,c=row*k+j,d=c+1;idx.push(a,b,c,b,d,c)}row++}
  const g=new G();g.setAttribute('position',new A(pos,3));g.setAttribute('uv',new A(uv,2));g.setAttribute('normal',new A(nor,3));g.setIndex(idx);g.computeVertexNormals();return add(new THREE.Mesh(g,m))}
const lampGLSL=`float lampAt(float s,float side){float k=(s-6.)/24.;float d=(fract(k+.5)-.5)*24.;return exp(-d*d/46.);}`;
const road=ribbon(S0,S1-4,2,()=>[[-5.6,.03],[-2,.05],[2,.05],[5.6,.03]],mat(VS,`varying vec2 vU;${lampGLSL}
void main(){float x=vU.x,s=vU.y;float tun=smoothstep(582.,592.,s)*(1.-smoothstep(748.,758.,s));
 float gr=vn(vP.xz*3.)*.5+vn(vP.xz*11.)*.5;vec3 b=mix(vec3(.17,.17,.24),vec3(.23,.23,.31),gr);b*=1.-.16*(exp(-pow(abs(abs(x+2.)-.85),2.)*8.)+exp(-pow(abs(abs(x-2.)-.85),2.)*8.));
 float aa=.02+length(vP-cameraPosition)*.0016;float dash=smoothstep(aa,0.,abs(x)-.09)*step(fract(s/9.),.5);float ed=smoothstep(aa,0.,abs(abs(x)-4.25)-.08);
 vec3 paint=vec3(.95,.93,.88);float sn=uSnow*(1.-tun);
 vec3 snowC=vec3(.80,.82,.95);float tr=exp(-pow(abs(abs(x+2.1)-.82),2.)*14.)+exp(-pow(abs(abs(x-2.1)-.82),2.)*14.);float cov=clamp(sn*(1.15-tr*1.0+(gr-.5)*.5),0.,1.);
 b=mix(b,paint,max(dash,ed));b=mix(b,snowC,cov*(1.-.35*max(dash,ed)));
 vec3 c=lightIt(b,vec3(0,1,0));float lp=lampAt(s,1.)*uLamp*(1.-tun);c+=b*uLampC*lp*1.35*(.75+.25*exp(-pow(x+4.,2.)*.1));
 // headlights
 float ds=s-uCamS;float hd=smoothstep(2.,9.,ds)*exp(-max(ds-9.,0.)*.045)*exp(-pow((x+2.1)/(1.5+ds*.085),2.));c+=b*vec3(1.,.93,.78)*hd*uHead*1.6;
 // wet road: the sky and lamps smeared towards you
 vec3 vd=normalize(vP-cameraPosition);float fr=pow(1.-abs(vd.y),4.);float pud=smoothstep(.42,.6,fbm(vP.xz*.22));vec3 rf=skyCol(vec3(vd.x,.10,vd.z))*.7+uLampC*lampAt(s+14.,1.)*exp(-pow((x+4.5-(gr-.5)*2.)*.8,2.))*1.3*uLamp;c=mix(c,rf,uWet*(1.-tun)*fr*(.45+.5*pud));
 // tunnel light on the road
 float ring=.5+.5*cos(s*.5236);vec3 hue=.55+.45*cos(6.283*(s*.0052+vec3(.0,.33,.6)));c=mix(c,b*(.5+2.6*pow(ring,3.)*hue)+hue*pow(ring,8.)*.22*fr,tun);
 c=mix(c,vec3(.86,.87,.97),sn*smoothstep(.8,1.5,max(c.r,c.b)));gl_FragColor=vec4(mix(fogIt(c,vP),c,tun),1.);}`));
const simple=(hex,extra='')=>mat(VS,`varying vec2 vU;${lampGLSL}void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 b=vec3(${hex.join(',')});float s=vU.y;b=mix(b,vec3(.94,.95,1.),uSnow*smoothstep(.5,.9,n.y));${extra}vec3 c=lightIt(b,n)+b*uLampC*lampAt(s,1.)*uLamp*.9;gl_FragColor=vec4(fogIt(c,vP),1.);}`,{side:THREE.DoubleSide});
// pavements in the city, railings on the bridge and hill
for(const sd of[-1,1]){ribbon(S0,236,2,()=>[[sd*5.6,.03],[sd*5.62,.2],[sd*11,.22]],simple([.42,.40,.5]));
  ribbon(236,580,2,()=>[[sd*5.6,.03],[sd*5.7,.5],[sd*6,.5],[sd*6.1,-1.6],[sd*4,-2.6]],simple([.20,.27,.72]));
  ribbon(236,580,4,()=>[[sd*5.85,1.15],[sd*5.85,1.28]],simple([.95,.95,1.]));
  ribbon(760,1200,4,()=>[[sd*5.9,.75],[sd*5.9,1.0]],simple([.9,.9,.96]))}

// ---------- boxes: buildings, containers, trucks, everything ----------
const boxG=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
function boxes(list,m){const im=new THREE.InstancedMesh(boxG,m,list.length);const c=new Float32Array(list.length*3),e=new Float32Array(list.length*4);const M=new THREE.Matrix4,Q=new THREE.Quaternion,E=new THREE.Euler;list.forEach((b,i)=>{E.set(b.rx||0,-(b.h||0),b.rz||0,'YXZ');Q.setFromEuler(E);M.compose(new V3(b.x,b.y,b.z),Q,new V3(b.w,b.t,b.d));im.setMatrixAt(i,M);const k=typeof b.c==='string'?col(b.c):b.c;c.set([k.x,k.y,k.z],i*3);e.set([b.e||0,b.r==null?R():b.r,b.f||0,b.g||0],i*4)});
  im.geometry=boxG.clone();im.geometry.setAttribute('aC',new THREE.InstancedBufferAttribute(c,3));im.geometry.setAttribute('aE',new THREE.InstancedBufferAttribute(e,4));return add(im)}
const BVS=`attribute vec3 aC;attribute vec4 aE;varying vec3 vC;varying vec4 vE;varying vec3 vL;varying vec3 vSz;varying vec3 vLn;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(instanceMatrix)*(normal/ vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));vC=aC;vE=aE;vSz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*vSz;vLn=normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const bld=[];const pal=['#3a3f86','#5a3f7a','#a34a5f','#d86f57','#2f5a86','#7c6aa8','#e0a05a','#33437a','#8a4a72','#4a7a94'];
for(let s=-110;s<236;s+=1){for(const sd of[-1,1]){if(R()<.092){const w=rr(12,22),d=rr(10,20),hgt=rr(14,40)*(R()<.24?1.9:1);const f=at(s,sd*(11.5+d/2+rr(0,2)));bld.push({x:f.x,y:f.y-8,z:f.z,h:f.h,w:d,t:hgt+8,d:w,c:pal[(R()*pal.length)|0]});if(R()<.5)bld.push({x:f.x,y:f.y+hgt,z:f.z,h:f.h,w:d*.5,t:rr(2,7),d:w*.5,c:pal[(R()*pal.length)|0],e:1})}}
  if(s%5===0)for(const sd of[-1,1]){const lat=sd*rr(42,170);const f=at(s,lat);bld.push({x:f.x,y:0,z:f.z,h:f.h+rr(-.3,.3),w:rr(14,28),t:rr(30,90)*(R()<.2?1.7:1),d:rr(14,28),c:pal[(R()*pal.length)|0]})}}
// the far shore, seen from the bridge
for(let i=0;i<150;i++){const a=rr(-2.2,1.2),r=rr(520,820);const c0=at(400);const x=c0.x+Math.sin(a+.2)*r,z=c0.z-Math.cos(a+.2)*r;{const sa=at(470).h+.22,p0=at(425),da=Math.atan2(x-p0.x,-(z-p0.z))-sa;if(Math.abs(Math.atan2(Math.sin(da),Math.cos(da)))<.2)continue}let near=1e9;for(let s=560;s<1300;s+=20){const f=at(s);near=Math.min(near,Math.hypot(f.x-x,f.z-z))}if(near<190)continue;bld.push({x,y:0,z,h:rr(0,1.5),w:rr(20,46),t:rr(24,110)*(R()<.18?1.8:1),d:rr(20,46),c:pal[(R()*pal.length)|0]})}
boxes(bld,mat(BVS,`varying vec3 vC;varying vec4 vE;varying vec3 vL;varying vec3 vSz;varying vec3 vLn;${lampGLSL}
void main(){vec3 n=normalize(vN);vec3 b=vC;float dist=length(vP-cameraPosition);vec3 c;b=mix(b,vec3(.95,.95,1.),uSnow*step(.5,n.y)*.95);c=lightIt(b,n);
 if(abs(vLn.y)<.5&&vE.x<.5){float u=abs(vLn.x)>.5?vL.z:vL.x;u+=60.;float st=floor(vE.y*3.);vec2 cell=st<1.?vec2(2.6,3.1):st<2.?vec2(1.7,3.4):vec2(6.,3.0);vec2 g=vec2(u,vL.y)/cell;vec2 id=floor(g),f=fract(g);float aw=clamp(dist*.0035*(1.+uMirror*5.),.02,.5);
  vec2 mg=st<1.?vec2(.24,.22):st<2.?vec2(.12,.18):vec2(.05,.3);float win=smoothstep(mg.x-aw*.4,mg.x+aw*.4,f.x)*smoothstep(1.-mg.x+aw*.4,1.-mg.x-aw*.4,f.x)*smoothstep(mg.y-aw*.4,mg.y+aw*.4,f.y)*smoothstep(1.-mg.y+aw*.4,1.-mg.y-aw*.4,f.y);
  float r=h2(id+vE.y*91.);float on=step(r,uLit*(.45+.75*vE.y));vec3 wc=mix(vec3(1.,.72,.36),vec3(1.,.88,.62),h2(id+5.));wc=mix(wc,vec3(.55,.85,1.),step(.86,h2(id+13.)));wc=mix(wc,vec3(1.,.42,.45),step(.95,h2(id+17.)));
  // blinds and lamps in the nearest rooms
  float in1=.72+.28*step(f.y,.3+.6*h2(id+2.));vec3 gl=skyCol(normalize(vec3(reflect(normalize(vP-cameraPosition),n)*vec3(1.,.4,1.))+vec3(0.,.12,0.)))*.55+b*.08;
  c=mix(c,mix(gl,wc*in1*1.08,on),win);c+=wc*on*.05*(1.-win);
  float up=vL.y-8.;if(up<4.5&&up>-.5&&dist<150.){float sh=step(.12,fract(u/7.))*step(.5,up)*step(up,3.7);float k=h1(floor(u/7.)+vE.y*37.);vec3 sc=.6+.4*cos(6.283*(k+vec3(0.,.35,.62)));c=mix(c,mix(b*.3,sc*(1.05-.12*abs(up-2.)),uLamp*step(.35,k)+.0),sh*step(8.,vSz.y));}}
 c+=b*uLampC*exp(-max(vP.y-uCamP.y+1.,0.)*.12)*uLamp*.24*step(dist,160.);
 gl_FragColor=vec4(fogIt(c,vP),1.);}`));

// ---------- neon signs hanging over the street ----------
{const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const x=cv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,1024,512);const W=['HOTEL','NOODLE','BAR','24 HRS','KARAOKE','DENTIST','ROOMS','TEA'];const C=['#ff3d6e','#ffb52e','#35e0c8','#5a8bff','#ff6a3d','#c86bff','#7dff8a','#ff4fc0'];
 for(let i=0;i<8;i++){x.save();x.translate(i*128+64,0);x.strokeStyle=C[i];x.lineWidth=5;x.strokeRect(-46,10,92,492);x.fillStyle=C[(i+3)%8];x.textAlign='center';x.textBaseline='middle';x.font='900 58px "Arial Narrow",Arial,sans-serif';const w=W[i].replace(' ','');const st=Math.min(74,460/w.length);[...w].forEach((ch,j)=>x.fillText(ch,0,256+(j-(w.length-1)/2)*st));x.restore()}
 const tex=new THREE.CanvasTexture(cv);tex.generateMipmaps=true;const pos=[],uv=[],nor=[],idx=[];let k=0;
 for(let i=0;i<30;i++){const s=-60+i*10+rr(-3,3),sd=R()<.5?-1:1;if(s>228||(sd<0&&s>52&&s<96)||(sd<0&&s>196))continue;const f=at(s);const hh=rr(5,9),ww=hh*.25,l=sd*(11.2-ww*.5-.2),y0=f.y+rr(5,9),t=(R()*8)|0;for(const [a,b] of[[-1,0],[1,0],[1,1],[-1,1]]){const q=at(s,l+a*ww/2);pos.push(q.x,y0+b*hh,q.z);uv.push((t+(a+1)/2)/8,b);nor.push(0,0,1)}idx.push(k,k+1,k+2,k,k+2,k+3);k+=4;
   // its smear on the wet road
   const T2=[[-1,0],[1,0],[1,1],[-1,1]];for(const [a,b] of T2){const q=at(s-16*b+2,sd*(3.4+a*.8));pos.push(q.x,q.y+.09,q.z);uv.push((t+(a+1)/2)/8,.3+b*.5);nor.push(1,0,0)}idx.push(k,k+1,k+2,k,k+2,k+3);k+=4}
 const g=new G();g.setAttribute('position',new A(pos,3));g.setAttribute('uv',new A(uv,2));g.setAttribute('normal',new A(nor,3));g.setIndex(idx);
 add(new THREE.Mesh(g,mat(VS,`varying vec2 vU;uniform sampler2D tx;void main(){float sm=step(.5,vN.x);vec3 c=texture2D(tx,vU).rgb;if(sm>.5){c=texture2D(tx,vec2(vU.x+(vn(vP.xz*2.)-.5)*.02,vU.y),4.5).rgb*2.2*uWet*(1.-abs(vU.y-.55)*2.2);}else c*=1.35;gl_FragColor=vec4(c*max(uLamp,.35),1.);}`,{u:{tx:{value:tex}},side:THREE.DoubleSide,t:true,add:true,dw:false})))}

// ---------- plain painted boxes (bridge, shelters, ships, site) ----------
const solid=[],PM=()=>mat(BVS,`varying vec3 vC;varying vec4 vE;varying vec3 vL;varying vec3 vSz;varying vec3 vLn;void main(){vec3 n=normalize(vN);vec3 b=vC;b=mix(b,vec3(.95,.95,1.),uSnow*step(.5,n.y)*step(.2,vSz.x)*(1.-vE.x)*step(vE.z,.5));vec3 c=lightIt(b,n);
 if(vE.z>.5&&vE.z<1.5){float r=step(.5,fract(vL.z*.9));c*=.93+.07*step(.12,fract((abs(vLn.x)>.5?vL.z:vL.x)*1.6));}
 if(vE.w>0.)c+=vC*vE.w*uLamp*(.35+.65*exp(-vL.y*.05));
 c=mix(c,vC*1.25,vE.x);gl_FragColor=vec4(mix(fogIt(c,vP),c,vE.x*.5),1.);}`);
const put=(s,lat,up,w,t,d,c,o={})=>{const f=at(s,lat,up);solid.push({x:f.x,y:f.y,z:f.z,h:f.h+(o.h||0),w,t,d,c,...o,h:f.h+(o.h||0)})};
const BR='#e8503f';
const towers=[300,520];
for(const ts of towers){const yb=at(ts).y;for(const sd of[-1,1]){solid.push({...at(ts,sd*8.2),y:0,w:2.6,t:yb+46,d:3.6,c:BR,g:.55,h:at(ts).h})}
  for(const u of[-3.4,14,29,43]){put(ts,0,u,18,2.2,2.8,BR,{g:.5})}for(const sd of[-1,1])put(ts,sd*8.2,46,.5,2,.5,'#ff5a4a',{e:1})}
for(let s=240;s<=580;s+=20)for(const sd of[-1,1])put(s,sd*5.95,.5,.18,.7,.18,'#ffffff');
// main cables and hangers
const cab=s=>{const [a,b]=towers;if(s<a)return 2+44*Math.pow((s-236)/(a-236),1.6);if(s>b)return 2+44*Math.pow((584-s)/(584-b),1.6);const t=(s-a)/(b-a)*2-1;return 5+41*t*t};
for(const sd of[-1,1]){const pts=[];for(let s=238;s<=582;s+=6){const f=at(s,sd*8.2,cab(s));pts.push(new V3(f.x,f.y,f.z))}const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),110,.34,6);add(new THREE.Mesh(g,simple([.91,.33,.27])));
  for(let s=246;s<578;s+=8){const h=cab(s);if(h>3&&towers.every(t=>Math.abs(t-s)>3))put(s,sd*8.2,0,.11,h,.11,'#f7a08a')}}
for(let s=244;s<580;s+=8)put(s,0,-2.2,16.6,.6,.6,BR);
// lamps
const glow=[];const lampPos=[];
for(let s=-114;s<1200;s+=24){const L=s+6-((s+114)%24);}
for(let k=-5;k<51;k++){const s=6+k*24;if(s>578&&s<764)continue;const sd=-1,l=5.75;put(s,sd*l,0,.14,7,.14,'#2b2f55');put(s,sd*(l-.9),6.9,2,.14,.3,'#2b2f55');const f=at(s,sd*(l-1.7),6.75);glow.push([f.x,f.y,f.z,3.6,0,1,.70,.36]);lampPos.push(s);if(s>200&&s<590||s>760)continue;put(s+12,l,0,.14,7,.14,'#2b2f55');const q=at(s+12,l-1.2,6.75);glow.push([q.x,q.y,q.z,3,0,1,.70,.36])}
for(let s=242;s<580;s+=8)for(const sd of[-1,1]){const f=at(s,sd*8.2,cab(s)+.5);glow.push([f.x,f.y,f.z,1.15,0,1,.86,.62])}
for(const ts of towers)for(const sd of[-1,1]){const f=at(ts,sd*8.2,48.5);glow.push([f.x,f.y,f.z,5,1.4,1,.2,.16])}

// ships in the bay
const CC=['#e8503f','#f0a03a','#2f8f9f','#3b56c4','#e9e2d2','#c23a5a','#5fae7a','#7c5ab8'];
for(let i=0;i<13;i++){const s=rr(250,560),sd=i%2?1:-1,lat=sd*rr(34,300);const f=at(s,lat);let bad=0;for(let q=200;q<1300;q+=10){const g=at(q);if(Math.hypot(g.x-f.x,g.z-f.z)<(q>585?90:26))bad=1}if(bad)continue;const h=rr(0,6.28),L=rr(46,84),W=L*.17;const hull=['#1f2c5c','#8f2f3f','#24505e'][i%3];
  const P2=(a,b)=>({x:f.x+Math.cos(h)*b+Math.sin(h)*a,z:f.z+Math.sin(h)*b-Math.cos(h)*a});
  solid.push({x:f.x,y:-1,z:f.z,h,w:W,t:6,d:L,c:hull});for(let a=-L*.38;a<L*.34;a+=6.4)for(let b=-W*.33;b<=W*.34;b+=W*.33){const n=1+(R()*4)|0;for(let u=0;u<n;u++){const p=P2(a,b);solid.push({x:p.x,y:5+u*2.7,z:p.z,h,w:W*.31,t:2.6,d:6,c:CC[(R()*8)|0],f:1})}}
  const b=P2(-L*.44,0);solid.push({x:b.x,y:5,z:b.z,h,w:W*.8,t:15,d:5,c:'#f4efe6',g:.4});for(let a=-L*.44;a<=L*.5;a+=L*.094)for(const q of[-1,1]){const p=P2(a,q*W*.5);glow.push([p.x,6.4,p.z,2.6,0,1,.82,.5]);glow.push([p.x,-4.5,p.z,-3.4,0,1,.7,.4])}const m=P2(-L*.44,0);glow.push([m.x,23,m.z,5,0,.8,.95,1])}

// two stops
const STOPS=[74,214];
for(const s of STOPS){put(s+2,-9.2,.2,.14,3,7,'#7fb7e6',{e:.35});put(s+2,-8,3.2,2.8,.24,8,'#1d2a78');for(const d of[-1.6,5.6])put(s+d,-6.8,.2,.12,3,.12,'#1d2a78');put(s+2,-8.9,.7,.7,.12,5,'#f2b13c');put(s+5.6,-8.1,.6,1.5,2.3,.12,s===74?'#ff6f61':'#ffc24a',{e:1});put(s+2,-8,3.12,2.2,.08,7,'#ffe9bf',{e:1})}

// the site: a long glass hall full of lit machines, with a warm door
const SITE=1212;
for(let i=-26;i<=26;i++){const f=at(SITE+34,i*4.2);const h0=at(SITE).h;const z=at(SITE,i*4.2),dx=Math.sin(h0)*34,dz=-Math.cos(h0)*34;const door=Math.abs(i)<3;if(!door)solid.push({x:z.x+dx,y:z.y-2,z:z.z+dz,h:h0,w:3.9,t:21,d:16,c:i%5===0?'#2bd4c0':i%7===0?'#ff8f5a':'#3f6cf0',e:.72,f:0});solid.push({x:z.x+dx,y:z.y+19,z:z.z+dz,h:h0,w:4.4,t:1.2,d:20,c:'#f4efe6'});
  if(!door)for(let u=0;u<5;u++)solid.push({x:z.x+dx-Math.sin(h0)*8.1,y:z.y+1+u*3.7,z:z.z+dz+Math.cos(h0)*8.1,h:h0,w:3.2,t:2.9,d:.3,c:['#101b52','#14246a','#0d1746'][(u+i+52)%3]});
  }
for(let q=0;q<7;q++){const h0=at(SITE).h,cs=['#ff7a4d','#ff9a55','#ffb765','#ffcf86','#ffe0a8','#fff0cf','#fffaf0'][q],D=30+q*7,W=11.4,T=17-q*.5;const c0=at(SITE);const B=(l,u,w,t)=>solid.push({x:c0.x+Math.sin(h0)*D+Math.cos(h0)*l,y:c0.y+u,z:c0.z-Math.cos(h0)*D+Math.sin(h0)*l,h:h0,w,t,d:6.6,c:cs,e:.92});B(-W+.4,0,1.6,T);B(W-.4,0,1.6,T);B(0,T,W*2+.8,1.6);if(q===6)B(0,0,W*2,T)}
boxes(solid,PM());
// little lights inside the hall
for(let i=0;i<150;i++){const h0=at(SITE).h,z=at(SITE,rr(-108,108));if(Math.abs((z.x-at(SITE).x)*Math.cos(h0)+(z.z-at(SITE).z)*Math.sin(h0))<13)continue;glow.push([z.x+Math.sin(h0)*25.4,z.y+rr(1,18),z.z-Math.cos(h0)*25.4,1.3,rr(1,5),...[[.4,1,.85],[1,.7,.4],[.6,.75,1]][(R()*3)|0]])}

// ---------- the hill ----------
const hillN=(x,z)=>Math.sin(x*.021)*Math.cos(z*.017)*7+Math.sin(x*.05+z*.043)*2.6;
const land=(s,l)=>{const a=Math.abs(l),e=ss(7,40,a);const f=at(s,l);let y=l<0?e*(ss(7,190,a)*62+hillN(f.x,f.z)):-e*(ss(7,150,a)*f.y*1.3+2)+e*hillN(f.x,f.z)*.8;if(s>1165)y*=1-ss(1165,1200,s)*(1-ss(70,140,a));return y-.06-ss(5.5,7,a)*.12};
const lats=[-240,-190,-150,-115,-85,-60,-42,-28,-18,-10,-5.5,5.5,10,18,28,42,60,85,115,150,190];
const hillM=mat(VS,`varying vec2 vU;${lampGLSL}void main(){vec3 n=normalize(vN);if(n.y<0.)n=-n;float k=fbm(vP.xz*.045);vec3 g=mix(vec3(.17,.30,.33),vec3(.30,.40,.32),k);g=mix(g,vec3(.44,.34,.42),smoothstep(.55,.62,fbm(vP.xz*.02+9.)));g=mix(g,mix(vec3(.42,.68,.36),vec3(.72,.80,.38),k),uSpring);g=mix(g,vec3(.82,.84,.97),uSnow*smoothstep(.45,.6,n.y+k*.2));g*=.92+.16*step(.5,fract(k*7.));vec3 c=lightIt(g,n);float l=abs(vU.x);c+=g*uLampC*lampAt(vU.y,1.)*uLamp*exp(-max(l-5.,0.)*.12)*1.1*step(vU.x,20.);gl_FragColor=vec4(fogIt(c,vP),1.);}`,{side:THREE.DoubleSide});
ribbon(748,1300,6,s=>lats.map(l=>[l,land(s,l)]),hillM);
// the headland the tunnel goes through
const capY=(s,l)=>{const a=Math.abs(l);const m=26+20*Math.sin((s-588)/164*3.14)+hillN(at(s,l).x,at(s,l).z)*.7;return a<9?m:m*(1-ss(9,150,a))-ss(60,190,a)*30};
ribbon(588,752,6,s=>lats.map(l=>[l,capY(s,l)]),hillM);
{ // portal faces
 for(const ps of[587,753]){const sh=new THREE.Shape();sh.moveTo(-190,-60);for(const l of lats)if(l>=-190)sh.lineTo(l,Math.max(-59,capY(ps<600?588:752,l)+.3));sh.lineTo(190,-60);sh.lineTo(-190,-60);const ho=new THREE.Path();ho.moveTo(-6.4,0);ho.lineTo(6.4,0);ho.lineTo(6.4,3);ho.absarc(0,3,6.4,0,Math.PI,false);ho.lineTo(-6.4,0);sh.holes.push(ho);const g=new THREE.ShapeGeometry(sh,20);const f=at(ps);const m=new THREE.Mesh(g,mat(VS,`varying vec2 vU;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec2 q=vU;float d=length(vec2(q.x,max(q.y-3.,0.)));vec3 b=mix(vec3(.30,.28,.40),vec3(.44,.40,.5),step(.5,fract(q.y*.34)));b=mix(b,vec3(.94,.95,1.),uSnow*smoothstep(18.,24.,q.y));vec3 c=lightIt(b,n)*(.7+.3*vn(q*2.));float rim=smoothstep(.1,.0,abs(d-6.75)-.16);c=mix(c,vec3(1.,.42,.36)*1.2,rim*step(0.,q.y));c+=vec3(1.,.4,.35)*exp(-max(d-6.4,0.)*.5)*.35*step(0.,q.y);gl_FragColor=vec4(fogIt(c,vP),1.);}`,{side:THREE.DoubleSide}));m.position.set(f.x,f.y,f.z);m.rotation.y=-f.h;add(m)}}
ribbon(586,754,3,()=>{const o=[[-6.4,0,0]];for(let i=0;i<=14;i++){const a=Math.PI-i/14*Math.PI;o.push([Math.cos(a)*6.4,3+Math.sin(a)*6.4,i+1])}o.push([6.4,0,16]);return o},mat(VS,`varying vec2 vU;void main(){float s=vU.y;float p=fract(s/12.);float ring=smoothstep(.44,.47,p)*smoothstep(.56,.53,p);vec3 hue=.55+.45*cos(6.283*(s*.0052+vec3(.0,.33,.6)));float gl=exp(-abs(p-.5)*9.);float pn=step(.06,fract(s/3.))*step(.05,fract(vU.x/2.));vec3 b=mix(vec3(.10,.09,.2),vec3(.2,.17,.34),pn);vec3 c=b*(.35+2.4*gl*hue)+hue*gl*.12;c=mix(c,hue*1.1+.22,ring);float d=length(vP-cameraPosition);gl_FragColor=vec4(c,1.);}`,{side:THREE.DoubleSide}));

// pines
{const g1=new THREE.ConeGeometry(1,1,7,1).translate(0,.5,0);const pts=[],M=new THREE.Matrix4,Q=new THREE.Quaternion;const L=[];for(let i=0;i<620;i++){const s=rr(756,1290);const l=R()<.62?-rr(9,120):rr(9,90);if(s>1180&&Math.abs(l)<125)continue;const f=at(s,l);let near=0;for(let q=760;q<1240;q+=8){const g=at(q);if(Math.hypot(g.x-f.x,g.z-f.z)<8.5)near=1}if(near)continue;const y=f.y+land(s,l);if(y<2)continue;const h=rr(5,12);L.push([f.x,y,f.z,h,R()])}
 const im=new THREE.InstancedMesh(g1,mat(`attribute float aR;varying float vR;varying float vH;void main(){vec4 w=instanceMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);vR=aR;vH=position.y;gl_Position=projectionMatrix*viewMatrix*w;}`,`varying float vR;varying float vH;void main(){vec3 n=normalize(vN+vec3(0.,.35,0.));vec3 b=mix(vec3(.08,.24,.27),vec3(.16,.34,.28),vR);b=mix(b,mix(vec3(.98,.62,.68),vec3(.35,.62,.34),step(.42,vR)),uSpring);float t=fract(vH*3.4);b*=.8+.35*t;b=mix(b,vec3(.93,.95,1.),uSnow*smoothstep(.35,.7,1.-t+vR*.2)*.9);vec3 c=lightIt(b,n);gl_FragColor=vec4(fogIt(c,vP),1.);}`),L.length*3);const ar=new Float32Array(L.length*3);let k=0;for(const p of L)for(let j=0;j<3;j++){const w=p[3]*(.34-.085*j);M.compose(new V3(p[0],p[1]+p[3]*(.08+.27*j),p[2]),Q,new V3(w,p[3]*.46,w));im.setMatrixAt(k,M);ar[k++]=p[4]}im.geometry.setAttribute('aR',new THREE.InstancedBufferAttribute(ar,1));add(im)}
// turbines
const rotors=[];{const wm=simple([.93,.93,.97]);const tg=new THREE.CylinderGeometry(.55,1.5,1,9).translate(0,.5,0);const bg=new THREE.BufferGeometry();{const v=[],i=[];for(let k=0;k<3;k++){const a=k/3*6.283,c=Math.cos(a),s=Math.sin(a);const q=[[-.9,0],[-1.5,6],[-.25,30],[.25,30],[.7,6],[.6,0]];const o=v.length/3;q.forEach(([x,y])=>v.push(x*c-y*s,x*s+y*c,0));for(let j=1;j<5;j++)i.push(o,o+j,o+j+1)}bg.setAttribute('position',new A(v,3));bg.setAttribute('uv',new A(new Array(v.length/3*2).fill(0),2));bg.setIndex(i);bg.computeVertexNormals()}
 for(const [s,l] of[[840,-95],[905,-150],[960,-78],[1015,-160],[1060,-88],[1110,-170],[1150,150],[900,105],[1010,120]]){const f=at(s,l),y=Math.max(0,f.y+land(s,l))-3;const t=new THREE.Mesh(tg,wm);t.scale.set(1,58,1);t.position.set(f.x,y,f.z);add(t);const r=new THREE.Mesh(bg,wm);r.position.set(f.x,y+58,f.z);r.rotation.order='YXZ';const c=at(s-70);r.rotation.y=Math.atan2(c.x-f.x,c.z-f.z);r.position.x+=Math.sin(r.rotation.y)*2;r.position.z+=Math.cos(r.rotation.y)*2;r.userData.p=R()*6;add(r);rotors.push(r);glow.push([f.x,y+61,f.z,6,1.4,1,.22,.18])}}

// ---------- glows ----------
const dotTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.07,'rgba(255,255,255,1)');g.addColorStop(.13,'rgba(255,255,255,.42)');g.addColorStop(.34,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const glowM=mat(`attribute vec4 aS;attribute vec3 aC;varying vec3 vC;varying float vA;varying float vStr;uniform float uPx;uniform float uT;uniform float uWet;void main(){vN=vec3(0.);vC=aC;vP=position;vec4 v=viewMatrix*vec4(position,1.);vStr=0.;float sz=aS.x;if(sz<0.){sz=-sz;vStr=1.;}gl_Position=projectionMatrix*v;gl_PointSize=min(sz*uPx/-v.z*(1.+vStr*2.),220.);gl_PointSize=max(gl_PointSize,2.2);vA=aS.y>0.?.35+.65*step(.0,sin(uT*aS.y*2.+position.x)):1.;}`,`uniform sampler2D tx;varying vec3 vC;varying float vA;varying float vStr;void main(){vec2 p=gl_PointCoord;if(vStr>.5)p.x=.5+(p.x-.5)*3.4;float a=texture2D(tx,p).a;if(p.x<0.||p.x>1.)a=0.;float l=length(vP-cameraPosition);gl_FragColor=vec4(vC*a*vA*(vStr>.5?.42:1.05)*smoothstep(3.,16.,l)*mix(.14,1.,uLamp)*exp(-l*uFogD*.55),1.);}`,{u:{tx:{value:dotTex},uPx:{value:600}},t:true,add:true,dw:false});
{const g=new G(),p=[],s=[],c=[];for(const q of glow){p.push(q[0],q[1],q[2]);s.push(q[3],q[4],0,0);c.push(q[5],q[6],q[7])}g.setAttribute('position',new A(p,3));g.setAttribute('aS',new A(s,4));g.setAttribute('aC',new A(c,3));add(new THREE.Points(g,glowM))}

// ---------- trucks with nobody in them ----------
const NT=7,tr=[];{const L=[];for(let i=0;i<NT;i++){const c=['#f4efe6','#f0a03a','#2f8f9f','#e8503f','#f4efe6','#3b56c4','#f0a03a'][i];L.push({x:0,y:0,z:0,w:2.5,t:3.1,d:11,c,f:1},{x:0,y:0,z:0,w:2.45,t:2.5,d:2.6,c:'#1b2144'},{x:0,y:0,z:0,w:2.3,t:.16,d:.1,c:'#dff6ff',e:1},{x:0,y:0,z:0,w:.12,t:.12,d:11,c:'#ffb14a',e:1})}
 const im=boxes(L,PM());const M=new THREE.Matrix4,Q=new THREE.Quaternion,E=new THREE.Euler;const hg=new G();const hp=new Float32Array(NT*2*3);hg.setAttribute('position',new THREE.BufferAttribute(hp,3));hg.setAttribute('aS',new A(new Array(NT*2).fill([4.6,0,0,0]).flat(),4));hg.setAttribute('aC',new A(new Array(NT*2).fill([.85,.95,1]).flat(),3));const hm=add(new THREE.Points(hg,glowM));
 tr.set=(s0,on)=>{im.visible=hm.visible=on;if(!on)return;for(let i=0;i<NT;i++){const s=s0-i*-24;const f=at(s,2.2);const ok=s>-100&&s<1185;E.set(0,-f.h,0);Q.setFromEuler(E);const W=(k,l,u,w,t,d,z)=>{const c=Math.cos(f.h),n=Math.sin(f.h);M.compose(new V3(f.x+c*l+n*z,ok?f.y+u:-60,f.z+n*l-c*z),Q,new V3(w,t,d));im.setMatrixAt(i*4+k,M)};W(0,0,.7,2.5,3.1,11,1.6);W(1,0,.4,2.45,2.4,2.4,-5.4);W(2,0,1.9,2.3,.14,.1,-6.66);W(3,-1.28,.8,.1,.1,11,1.6);for(const j of[0,1]){const c=Math.cos(f.h),n=Math.sin(f.h),l=j?.85:-.85,z=-6.8;hp[(i*2+j)*3]=f.x+c*l+n*z;hp[(i*2+j)*3+1]=ok?f.y+1:-60;hp[(i*2+j)*3+2]=f.z+n*l-c*z}}im.instanceMatrix.needsUpdate=true;hg.attributes.position.needsUpdate=true}}

// ---------- people standing at the stops (painted cards) ----------
const cards=[];function standing(name){const cv=document.createElement('canvas');cv.width=256;cv.height=512;const t=new THREE.CanvasTexture(cv);t.generateMipmaps=true;const m=new THREE.Mesh(new THREE.PlaneGeometry(1.2,2.4).translate(0,1.2,0),mat(VS,`varying vec2 vU;uniform sampler2D tx;uniform float uA;void main(){vec4 c=texture2D(tx,vU);if(c.a*uA<.3)discard;vec3 l=c.rgb/c.a*(uAmbT*.55+uAmbB*.45+uSunC*.35+uLampC*uLamp*.55);gl_FragColor=vec4(fogIt(l,vP),1.);}`,{u:{tx:{value:t},uA:{value:1}},side:THREE.DoubleSide}));add(m);m.visible=false;const o={name,cv,t,m,s:0,lat:-7,place(s,lat){o.s=s;o.lat=lat;const f=at(s,lat,.2);m.position.set(f.x,f.y,f.z)},face(p){m.rotation.y=Math.atan2(p.x-m.position.x,p.z-m.position.z)}};cards.push(o);return o}

// ---------- weather around the van ----------
const NW=quality>1?900:600;const wg=new G();{const p=[];for(let i=0;i<NW;i++)p.push(R(),R(),R());wg.setAttribute('position',new A(p,3))}
const wx=add(new THREE.Points(wg,mat(`uniform float uT,uKind,uPx;uniform vec3 uCamP,uWind;varying float vA;void main(){vN=vec3(0.);vec3 b=vec3(26.,16.,26.);vec3 fall=uKind<1.5?vec3(0.,-17.,0.):vec3(sin(uT*.7+position.x*9.)*.5,-1.9-position.y,cos(uT*.6+position.z*8.)*.5);vec3 p=mod(position*b+(uKind<1.5?fall*uT:vec3(fall.x,fall.y*uT,fall.z))-uCamP,b)-b*.5;vP=p+uCamP;vec4 v=viewMatrix*vec4(vP,1.);gl_Position=projectionMatrix*v;float d=max(-v.z,.4);vA=smoothstep(1.2,3.,d);gl_PointSize=(uKind<1.5?.34:.085+position.x*.07)*uPx/d;}`,`uniform float uKind;varying float vA;void main(){vec2 q=gl_PointCoord-.5;float a;if(uKind<1.5){a=smoothstep(.022,.0,abs(q.x))*(1.-abs(q.y)*2.)*.4;}else a=smoothstep(.5,.2,length(q))*.92;vec3 c=uKind<1.5?mix(uLampC,vec3(.75,.95,1.),.6):vec3(1.)*(uAmbT*.6+.5);gl_FragColor=vec4(c,a*vA);}`,{u:{uKind:{value:0},uPx:glowM.uniforms.uPx,uWind:{value:new V3}},t:true,dw:false})));

// ---------- the days ----------
const DAYS={
 mon:{top:'#141d57',mid:'#4b479f',hor:'#ff8f8a',sunC:'#ff9a86',sun:[.35,.03],size:0,ambT:'#8390dc',ambB:'#7a5a96',fog:.0024,lit:.62,lamp:1,cloud:.75,stars:.35},
 tue:{top:'#07202f',mid:'#0f4a58',hor:'#2f8f8c',sunC:'#1c5f66',sun:[1.5,.2],size:0,ambT:'#4f93a0',ambB:'#3f6a86',fog:.0040,lit:.66,lamp:1,cloud:.9,stars:0,wet:1,kind:1},
 wed:{top:'#7b80bd',mid:'#a9a6d8',hor:'#f3cfd6',sunC:'#7a5a70',sun:[-.6,.12],size:0,ambT:'#c2c4ee',ambB:'#9a90c4',fog:.0062,lit:.6,lamp:.9,cloud:.5,stars:0,snow:1,kind:2},
 thu:{top:'#2f78c4',mid:'#f3a25e',hor:'#ffd98a',sunC:'#ffa03c',sun:[.22,.15],size:.14,ambT:'#b4add6',ambB:'#c47f86',fog:.0023,lit:.16,lamp:0,cloud:.8,stars:0,snow:.35},
 fri:{top:'#040828',mid:'#101c60',hor:'#2a4ab0',sunC:'#6f86d8',sun:[-.35,.34],size:.05,ambT:'#4a5cb4',ambB:'#2f3a86',fog:.0016,lit:.8,lamp:1,cloud:.25,stars:1},
 spring:{top:'#3f9ed0',mid:'#8fd3d6',hor:'#ffe6c4',sunC:'#ffcf8c',sun:[.7,.42],size:.04,ambT:'#c9dcf0',ambB:'#b09aa8',fog:.0015,lit:.12,lamp:0,cloud:.7,stars:0,spring:1}};
let cur=null;
function setDay(k){const d=DAYS[k];cur=k;U.uTop.value.copy(col(d.top));U.uMid.value.copy(col(d.mid));U.uHor.value.copy(col(d.hor));U.uSunC.value.copy(col(d.sunC));const a=d.sun[0],e=d.sun[1];const base=at(470).h;U.uSun.value.set(Math.sin(base+a)*Math.cos(e),Math.sin(e),-Math.cos(base+a)*Math.cos(e)).normalize();U.uSunSize.value=d.size||1e-4;U.uAmbT.value.copy(col(d.ambT));U.uAmbB.value.copy(col(d.ambB));U.uFogD.value=d.fog;U.uLit.value=d.lit;U.uLamp.value=d.lamp;U.uCloud.value=d.cloud;U.uStars.value=d.stars||0;U.uWet.value=d.wet||0;U.uSnow.value=d.snow||0;U.uSpring.value=d.spring||0;U.uHead.value=d.lamp>.5?1:.0;wx.material.uniforms.uKind.value=d.kind||0;wx.visible=!!d.kind}
const inTunnel=s=>ss(584,592,s)*(1-ss(746,756,s));
function lampLight(s){ // light falling into the van from the last lamp passed: strength, side-to-side position, colour
  const t=inTunnel(s);if(t>.5){const p=((s/12)%1+1)%1-.5;const h=k=>.55+.45*Math.cos(6.283*(s*.0052+k));return{k:Math.exp(-p*p*22)*1.1,x:0,c:[h(0),h(.33),h(.6)]}}
  let u=((s-6)/24%1+1)%1;const d=(u<.5?u:u-1)*24;const c=U.uLampC.value;const city=1-ss(200,240,s);return{k:U.uLamp.value*Math.exp(-d*d/26)*1.0,x:d/8,c:[c.x,c.y,c.z],city}}
return{scene,at,kappa,U,setDay,DAYS,STOPS,SITE,trucks:tr,standing,cards,lampLight,inTunnel,glowM,wx,
 update(t,camPos,s){U.uT.value=t;U.uCamS.value=s;U.uCamP.value.copy(camPos);wx.material.uniforms.uT.value=t;for(const r of rotors)r.rotation.z=t*.9+r.userData.p;for(const c of cards)if(c.m.visible)c.face(camPos);wx.visible=wx.material.uniforms.uKind.value>0&&inTunnel(s)<.5}};
};
