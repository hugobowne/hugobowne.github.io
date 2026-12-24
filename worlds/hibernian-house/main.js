import * as THREE from 'three';
import {Rig,makeWalk,PIECES,J,T,G,DT} from './rig.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), $=id=>document.getElementById(id);
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, rr=(a,b)=>a+(b-a)*rnd();
const ease=(t,a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}, mix=(a,b,u)=>a+(b-a)*u;

const renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
const scene=new THREE.Scene(), HAZE=0xd9d3c0; scene.fog=new THREE.Fog(HAZE,170,620);
const camera=new THREE.PerspectiveCamera(42,1,.5,1500);
const hemi=new THREE.HemisphereLight(0xbfd8ee,0x9a8c74,1.9);scene.add(hemi);
// Sydney afternoon: the sun sits in the north-west, square on to the Elizabeth and Kippax corner
const sun=new THREE.DirectionalLight(0xffecd0,3.0), SUN=V(-.78,.72,-.52).normalize();
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-72,right:72,top:72,bottom:-72,near:10,far:330});sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;scene.add(sun,sun.target);
{const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,'#3f7db4');l.addColorStop(.32,'#86b2d0');l.addColorStop(.49,'#e4dcc6');l.addColorStop(1,'#d9d3c0');g.fillStyle=l;g.fillRect(0,0,4,256);
const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Mesh(new THREE.SphereGeometry(900,24,16),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false,toneMapped:false}));scene.add(s)}

// ---------- painted surfaces ----------
const LV=[0,4.5,8.5,12.5,16.5,20.5,24.5];
const cache=new Map();
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(4,Math.round(w));c.height=Math.max(4,Math.round(h));return c};
const toMat=(c,o={})=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return new THREE.MeshStandardMaterial({map:t,roughness:.88,...o})};
function glass(g,x,y,w,h,frame,cols=2,rows=2){g.fillStyle=frame;g.fillRect(x-2,y-2,w+4,h+4);const l=g.createLinearGradient(x,y,x+w*.6,y+h);l.addColorStop(0,'#5d7480');l.addColorStop(.45,'#2c3a40');l.addColorStop(1,'#182023');g.fillStyle=l;g.fillRect(x,y,w,h);
  if(rnd()<.35){g.fillStyle=['#c9b98d88','#b9503f77','#e9e2cc88','#5a7f9177'][rnd()*4|0];g.fillRect(x,y,w,h*rr(.3,.75))}
  g.fillStyle=frame;for(let i=1;i<cols;i++)g.fillRect(x+w*i/cols-1,y,2.4,h);for(let i=1;i<rows;i++)g.fillRect(x,y+h*i/rows-1,w,2.4)}
function grime(g,W,H,n,a){for(let i=0;i<n;i++){const x=rnd()*W,l=rr(.05,.4)*H,y=rnd()*H;g.fillStyle=`rgba(${rnd()<.6?'40,38,28':'255,250,225'},${a*rnd()})`;g.fillRect(x,y,rr(1,7),l)}}
const MURAL=['#e8427c','#17a7b8','#f2b632','#6a4fb5','#ef6a3a','#2e9e62','#f4efe2','#22252b'];
function mural(g,x,y,w,h){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=MURAL[rnd()*8|0];g.fillRect(x,y,w,h);
  for(let i=0;i<7;i++){g.fillStyle=g.strokeStyle=MURAL[rnd()*8|0];g.lineWidth=rr(3,11);g.beginPath();const a=x+rnd()*w,b=y+rnd()*h;if(rnd()<.45){g.arc(a,b,rr(.1,.34)*h,0,7);rnd()<.5?g.fill():g.stroke()}else{g.moveTo(a,b);g.bezierCurveTo(x+rnd()*w,y+rnd()*h,x+rnd()*w,y+rnd()*h,x+rnd()*w,y+rnd()*h);g.stroke()}}g.restore()}
function face(kind,w,y0,y1,nb,id){
  const S=22,key=[kind,w.toFixed(1),y0,y1,nb,id].join();if(cache.has(key))return cache.get(key);
  const c=canvas(w*S,(y1-y0)*S),g=c.getContext('2d'),W=c.width,H=c.height,Y=y=>(y1-y)*S,box=(x,a,ww,b,col)=>{g.fillStyle=col;g.fillRect(x*S,Y(b),ww*S,(b-a)*S)};
  const bw=w/nb;
  if(kind==='mint'){
    g.fillStyle='#b3c2a4';g.fillRect(0,0,W,H);grime(g,W,H,w*7,.09);
    for(let i=0;i<nb;i++){const x=i*bw;
      for(let l=1;l<6;l++){const a=LV[l];if(l>3){const ww=(bw-1.3)/3;for(let k=0;k<3;k++)glass(g,(x+.65+k*ww+.06)*S,Y(a+3.1),(ww-.12)*S,2.1*S,'#66714f',1,2);
          box(x+.6,a+.25,bw-1.2,a+.7,'#8fa084');for(let k=0;k<6;k++)box(x+.75+k*(bw-1.5)/6,a+.33,(bw-1.5)/6-.14,a+.62,'#c6d2b9')}}
      box(x-.24,4.6,.48,25.4,'#c4d0b6');box(x+.2,4.6,.08,25.4,'#7f8a64')}
    box(0,24.5,w,24.8,'#81937a');box(0,24.8,w,25.4,'#c4d0b6');box(0,16.3,w,16.6,'#8b9c80');box(0,20.45,w,20.62,'#9bab8f');box(0,4.3,w,4.75,'#81937a');
    for(let i=0;i<nb;i++){const x=i*bw;box(x,0,bw,4.3,'#33483c');box(x+.2,3.3,bw-.4,4.05,['#7c2f28','#27343c','#c99a3a','#3b5a48'][rnd()*4|0]);
      if(rnd()<.3){box(x+.35,.2,bw-.7,3.1,'#8d8a80');for(let k=0;k<13;k++)box(x+.35,.3+k*.22,bw-.7,.35+k*.22,'#6d6a62');g.strokeStyle=MURAL[rnd()*6|0];g.lineWidth=5;g.beginPath();g.moveTo((x+.8)*S,Y(1.2));g.bezierCurveTo((x+1.5)*S,Y(3),(x+2)*S,Y(.4),(x+bw-1)*S,Y(2.2));g.stroke()}
      else glass(g,(x+.35)*S,Y(3.05),(bw-.7)*S,2.7*S,'#1f2b25',3,1)}
  }else if(kind==='oriel'){
    g.fillStyle='#b6c5a8';g.fillRect(0,0,W,H);
    for(let l=1;l<4;l++){const a=LV[l]+.75;const k=Math.max(1,Math.round(w/1.1)),ww=(w-.24)/k;for(let i=0;i<k;i++)glass(g,(.12+i*ww+.06)*S,Y(a+2.75),(ww-.12)*S,2.05*S,'#59643f',1,2);box(0,a+2.85,w,a+3.02,'#6f7a55');box(0,a+.45,w,a+.6,'#81937a')}
  }else if(kind==='brick'){
    g.fillStyle='#6f5145';g.fillRect(0,0,W,H);for(let y=0;y<H;y+=4)for(let x=(y/4%2)*5;x<W;x+=10){const v=rnd();g.fillStyle=v<.33?'#7d5b4c':v<.6?'#634639':v<.75?'#8a6a58':'#6f5145';g.fillRect(x,y,9,3)}
    for(let i=0;i<nb;i++)for(let l=1;l<5;l++){const x=i*bw+.55,a=LV[l];box(x,a+.2,bw-1.1,a+1.0,'#2f5747');box(x,a+3.3,bw-1.1,a+3.65,'#2f5747');const k=Math.max(2,Math.round((bw-1.1)/1.1)),ww=(bw-1.1)/k;for(let q=0;q<k;q++)glass(g,(x+q*ww+.05)*S,Y(a+3.25),(ww-.1)*S,2.2*S,'#2c5243',1,2)}
    box(0,0,w,4.4,'#28473b');for(let i=0;i<nb;i++)glass(g,(i*bw+.5)*S,Y(3.4),(bw-1)*S,2.9*S,'#1b3329',4,2);
  }else if(kind==='green'){
    g.fillStyle='#33604f';g.fillRect(0,0,W,H);grime(g,W,H,w*7,.12);
    for(let i=0;i<nb;i++)for(let l=1;l<5;l++){const x=i*bw+.4,a=LV[l],k=Math.max(3,Math.round((bw-.8)/1.2)),ww=(bw-.8)/k;for(let q=0;q<k;q++)glass(g,(x+q*ww+.04)*S,Y(a+3.2),(ww-.08)*S,2*S,'#b8c2b0',1,2);box(x-.2,a+.85,bw-.4,a+1.05,'#214236')}
    box(0,0,w,4.4,'#1f3f33');box(.4,3.3,w-.8,4.2,'#15211c');for(let i=0;i<nb;i++)glass(g,(i*bw+.5)*S,Y(3.0),(bw-1)*S,2.5*S,'#c4bd9c',3,1);
  }else if(kind==='party'){
    g.fillStyle='#8f8776';g.fillRect(0,0,W,H);for(let i=0;i<w*4;i++){g.fillStyle=['#9c9482','#827a69','#a59c88','#77705f'][rnd()*4|0];g.globalAlpha=.4;g.fillRect(rnd()*W,rnd()*H,rr(12,70),rr(6,44))}g.globalAlpha=1;grime(g,W,H,w*8,.16);
    for(let l=1;l<7;l++)box(0,LV[l]-.12,w,LV[l]+.1,'#6f6857');
  }else if(kind==='cut'){ // torn open: the rooms, the painted corridors, the beams
    g.fillStyle='#4a4038';g.fillRect(0,0,W,H);
    for(let l=0;l<6;l++){const a=LV[l]+.3,b=LV[l+1]-.45;if(b<y0||a>y1)continue;let x=.35;while(x<w-.5){const ww=Math.min(w-.35-x,rr(2.4,5.2));const dark=g.createLinearGradient(0,Y(b),0,Y(a));
        if(rnd()<.55)mural(g,x*S,Y(b),ww*S,(b-a)*S);else box(x,a,ww,b,['#d8cdb2','#a9b89a','#b98d6a','#87a0a6','#cfc8b8'][rnd()*5|0]);
        if(rnd()<.6)box(x+ww*.35,a,.95,a+2.15,'#2f2a26');dark.addColorStop(0,'rgba(12,10,8,.72)');dark.addColorStop(.55,'rgba(12,10,8,.28)');dark.addColorStop(1,'rgba(12,10,8,.5)');g.fillStyle=dark;g.fillRect(x*S,Y(b),ww*S,(b-a)*S);x+=ww+.28}}
    for(let l=0;l<7;l++){box(0,LV[l]-.42,w,LV[l]+.3,'#b3aa98');box(0,LV[l]-.42,w,LV[l]-.3,'#6b6355');for(let x=1;x<w;x+=3.6)box(x,LV[l]-.75,.35,LV[l]-.42,'#8d3b2e')}
    for(let y=0;y<H;y+=9){g.fillStyle=['#8a6250','#a0755e','#6d4d40'][rnd()*3|0];g.fillRect(0,y,rr(4,12),8);g.fillRect(W-rr(4,12),y,12,8)}
  }else if(kind==='head'){
    g.fillStyle='#b3c2a4';g.fillRect(0,0,W,H);grime(g,W,H,40,.1);box(0,y1-.7,w,y1,'#81937a');box(0,y0,w,y0+.5,'#81937a');glass(g,1.4*S,Y(y1-1.5),(w-2.8)*S,2.2*S,'#59643f',4,2)}
  const m=toMat(c);cache.set(key,m);return m}
const roofMat=(()=>{const c=canvas(256,256),g=c.getContext('2d');g.fillStyle='#9a968c';g.fillRect(0,0,256,256);for(let i=0;i<60;i++){g.fillStyle=['#a5a197','#8d897f','#b0aa9d','#86705c'][rnd()*4|0];g.globalAlpha=.5;g.fillRect(rnd()*256,rnd()*256,rr(10,70),rr(10,50))}const m=toMat(c);m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;return m})();
const steel=new THREE.MeshStandardMaterial({color:0x8e3a2a,roughness:.55,metalness:.45}), dark=new THREE.MeshStandardMaterial({color:0x2a2e30,roughness:.5,metalness:.6}), chrome=new THREE.MeshStandardMaterial({color:0xc9ccc8,roughness:.25,metalness:.9}), slate=new THREE.MeshStandardMaterial({color:0x3a4147,roughness:.8}), trim=new THREE.MeshStandardMaterial({color:0xbccab0,roughness:.9});
const eye=new THREE.MeshStandardMaterial({color:0x332a18,emissive:0xffb23a,emissiveIntensity:0,roughness:.4});

// poly: [x,n] anticlockwise seen from above; faces: one entry per edge
function prism(poly,y0,y1,faces,pivot,cap=roofMat){
  const pos=[],nor=[],uv=[],mats=[],geo=new THREE.BufferGeometry();let k=0;
  const quad=(p,n,t)=>{for(const i of[0,1,2,0,2,3]){pos.push(...p[i]);nor.push(...n);uv.push(...t[i])}};
  const P=(a,y)=>[a[0]-pivot.x,y-pivot.y,-a[1]-pivot.z];
  poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],dx=b[0]-a[0],dn=b[1]-a[1],L=Math.hypot(dx,dn),f=faces[i]||['cut'];
    const m=f.isMaterial?f:face(f[0],L,y0,y1,f[1]||1,f[2]||0);geo.addGroup(k,6,mats.length);mats.push(m);k+=6;
    quad([P(a,y0),P(b,y0),P(b,y1),P(a,y1)],[dn/L,0,dx/L],[[0,0],[1,0],[1,1],[0,1]])});
  for(const top of[1,0]){geo.addGroup(k,(poly.length-2)*3,mats.length);mats.push(cap);k+=(poly.length-2)*3;const y=top?y1:y0;
    for(let i=1;i<poly.length-1;i++)for(const v of top?[0,i,i+1]:[0,i+1,i]){pos.push(...P(poly[v],y));nor.push(0,top?1:-1,0);uv.push(poly[v][0]/9,poly[v][1]/9)}}
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const m=new THREE.Mesh(geo,mats);m.castShadow=m.receiveShadow=true;return m}
const out=(a,b,s,o)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,un=(b[1]-a[1])/L;return[a[0]+ux*s+un*o,a[1]+un*s-ux*o]};
function oriels(par,a,b,n,pivot){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),w=L/n;for(let i=0;i<n;i++){const c=(i+.5)*w,h=Math.min(1.65,w/2-.42);
  const q=(o,g)=>[out(a,b,c-h-g,0),out(a,b,c-h+.55-g*.3,o),out(a,b,c+h-.55+g*.3,o),out(a,b,c+h+g,0)];
  par.add(prism(q(1.05,0),5.2,16.2,[['oriel'],['oriel'],['oriel'],trim],pivot,trim));
  for(const y of[4.95,8.45,12.45,16.1])par.add(prism(q(1.28,.14),y,y+.32,[trim,trim,trim,trim],pivot,trim))}}
function posts(par,a,b,n,pivot){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let i=0;i<=n;i++){const s=Math.min(L-.35,Math.max(.35,i*L/n));par.add(prism([out(a,b,s-.35,-.4),out(a,b,s-.35,.3),out(a,b,s+.35,.3),out(a,b,s+.35,-.4)],24.4,26.3,[trim,trim,trim,trim],pivot,trim))}}
const awning=(par,a,b,pivot)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);par.add(prism([out(a,b,0,0),out(a,b,0,2.7),out(a,b,L,2.7),out(a,b,L,0)],3.75,4.35,[slate,slate,slate,slate],pivot,slate))};

// ---------- the building, cut along its own walls ----------
const root=new THREE.Group();scene.add(root);
const node={};for(const k in PIECES){node[k]=new THREE.Group();root.add(node[k])}
const pv=k=>PIECES[k][0], add=(k,...a)=>{const m=prism(...a,pv(k));node[k].add(m);return m};
const W=['cut'],P_=['party'];
const kip=x=>42.59-(x-5.92)*.463, ez=n=>n<=18.26?-.0443*n:-.81+(n-18.26)*.1342;
add('footL',[[15.3,0],[36.85,0],[36.75,9.9],[15.3,9.9]],0,4.5,[P_,['green',2],['cut',1,1],['cut',1,2]]);
add('shinL',[[26,0],[36.85,0],[36.75,9.9],[26,9.9]],4.5,20.5,[P_,['green',2],['cut',1,1],['cut',1,2]]);
add('thighL',[[15.3,0],[26,0],[26,9.9],[15.3,9.9]],4.5,20.5,[P_,['cut',1,3],['cut',1,1],['cut',1,2]]);
add('footR',[[15.3,18.5],[36.65,18.5],[36.95,28.2],[34.6,29.3],[17.9,29.3]],0,4.5,[['cut',1,1],['brick',2],['brick',1],['cut',1,2],P_]);
add('shinR',[[26,18.5],[36.65,18.5],[36.95,28.2],[34.6,29.3],[26,29.3]],4.5,20.5,[['cut',1,1],['brick',2],['brick',1],['cut',1,2],['cut',1,3]]);
add('thighR',[[15.3,18.5],[26,18.5],[26,29.3],[17.9,29.3]],4.5,20.5,[['cut',1,1],['cut',1,2],['cut',1,3],P_]);
add('pelvis',[[15.3,9.9],[26,9.9],[26,18.5],[15.3,18.5]],0,8.5,[W,['cut',1,2],['cut',1,3],W]);
add('padL',[[26,9.9],[36.75,9.9],[36.65,18.5],[26,18.5]],12.5,20.5,[W,['green',2],['cut',1,2],['cut',1,3]]);
add('padR',[[18.6,29.3],[34.6,29.3],[21.9,kip(21.9)]],12.5,20.5,[W,['brick',3],['brick',1]]);
const cp=J.chest, cL=new THREE.Group(), cR=new THREE.Group(); node.chest.add(cL,cR);
const hinge=V(-.81,0,-18.26).sub(cp); // the party wall on the Elizabeth Street line
const hp=V(-.81,0,-18.26); for(const g of[cL,cR])g.position.copy(hinge);
{const a=[ez(18.26),18.26],b=[ez(4.7),4.7];cL.add(prism([b,[11.6,4.7],[11.6,18.26],a],0,25.4,[['cut',1,5],['cut',1,6],['cut',1,7],['mint',3]],hp));oriels(cL,a,b,3,hp);posts(cL,a,b,3,hp);awning(cL,a,b,hp);
 const c=[ez(31.34),31.34];cR.add(prism([a,[14,18.26],[14,31.34],c],0,25.4,[['cut',1,7],['cut',1,8],['cut',1,9],['mint',3,1]],hp));oriels(cR,c,a,3,hp);posts(cR,c,a,3,hp);awning(cR,c,a,hp);
 node.chest.add(prism([[11.6,4.7],[15.3,4.7],[15.3,18.5],[11.6,18.5]],0,27.4,[P_,['cut',1,4],P_,W],cp),prism([[15.3,9.9],[26,9.9],[26,18.5],[15.3,18.5]],8.5,20.5,[P_,['cut',1,5],P_,W],cp));
 const l0=[ez(4.7),4.7],l1=[0,0];node.uarmL.add(prism([l1,[5.8,0],[5.8,4.7],l0],4.5,25.4,[P_,['cut',1,3],['cut',1,2],['mint',1]],pv('uarmL')));oriels(node.uarmL,l0,l1,1,pv('uarmL'));posts(node.uarmL,l0,l1,1,pv('uarmL'));
 add('farmL',[[5.8,0],[11.6,0],[11.6,4.7],[5.8,4.7]],4.5,25.4,[P_,W,['cut',1,2],['cut',1,3]]);
 const r1=[2.09,39.86],r2=[5.92,42.59],r3=[8.3,kip(8.3)],r4=[15.8,kip(15.8)],u=pv('uarmR'),f=pv('farmR');
 node.uarmR.add(prism([c,[8.3,31.34],r3,r2,r1],4.5,25.4,[['cut',1,2],['cut',1,3],['mint',1],['mint',1,2],['mint',2,3]],u));oriels(node.uarmR,r1,c,2,u);oriels(node.uarmR,r2,r1,1,u);posts(node.uarmR,r1,c,2,u);posts(node.uarmR,r2,r1,1,u);
 node.farmR.add(prism([[8.3,31.34],[15.8,31.34],r4,r3],4.5,25.4,[['cut',1,4],P_,['mint',2,4],['cut',1,3]],f));oriels(node.farmR,r4,r3,2,f);posts(node.farmR,r4,r3,2,f)}
// head: the lift motor room off the roof
{const h=pv('head');node.head.add(prism([[8.2,13.2],[16,13.2],[16,20.8],[8.2,20.8]],25.4,31.6,[['head'],['party',1,3],['head',1,1],['head',1,2]],h));
 const bx=(w,hh,d,x,y,z,m)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),m);q.position.set(x,y,z);q.castShadow=true;node.head.add(q);return q};
 bx(1.1,2.6,6.6,-3.9,3.9,0,dark);for(const s of[-1,1]){bx(.5,1.25,2.2,-4.35,3.95,s*1.65,eye)}bx(2.2,.45,8.4,-4.1,5.5,0,slate);bx(.9,1.6,5,-3.9,1.4,0,dark);for(let i=0;i<4;i++)bx(.25,.14,4.6,-4.35,.85+i*.36,0,chrome);
 for(const[x,z,l]of[[2,2.6,5.5],[2.6,-2.4,3.8]]){const a=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,l,6),dark);a.position.set(x,6.2+l/2,z);a.castShadow=true;node.head.add(a);for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,1.8-i*.4),dark);b.position.set(x,6+l-i*.5,z);node.head.add(b)}}}
// steel fingers folded into the top floor of each arm
const fingers=[];for(const[k,n,wx,wz]of[['farmL',2,1.5,1.3],['farmR',3,1.7,2]])for(let i=0;i<n;i++)for(const s of[-1,1]){const m=new THREE.Mesh(new THREE.BoxGeometry(1.15,3.2,1.15),steel);m.castShadow=true;m.position.set(s*wx,2.2,(i-(n-1)/2)*wz*1.25);node[k].add(m);fingers.push(m)}
// ---------- steelwork ----------
const cyl=(r,l,m,s=20)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,s),m);q.castShadow=true;root.add(q);return q}, UP=V(0,1,0);
const aim=(m,a,b,L=1)=>{const d=b.clone().sub(a),l=d.length();m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(UP,d.divideScalar(l||1));m.scale.y=l/L};
const hubs=[];for(let i=0;i<4;i++){const leg=i<2,w=[10.6,11.6,6,10][i],r=leg?2.7:1.7;hubs.push({a:cyl(r,w,dark,28),b:cyl(r,w,dark,28),c:cyl(r*.5,w+.5,chrome),d:cyl(r*.5,w+.5,chrome),p:[0,1].map(()=>{const q=new THREE.Mesh(new THREE.BoxGeometry(r*1.5,1,.5),steel);q.castShadow=true;root.add(q);return q}),w})}
const shoulders=[cyl(2.1,5,dark,24),cyl(2.8,6,dark,24)], hips=cyl(2.4,20,dark,24), waist=cyl(3,1,dark,24), neck=cyl(1.8,1,dark);
const at=(k,x,y,n)=>{const b=rig.b[k];return V(x,y,-n).sub(PIECES[k][0]).applyQuaternion(b.q).add(b.p)};
const pistons=[];const pist=(A,B,r=.55)=>pistons.push({A,B,o:cyl(r,1,steel,12),i:cyl(r*.6,1,chrome,12)});
for(const n of[-.35,10.25])pist(['shinL',29,9.5,n],['thighL',20,9.5,n]);for(const n of[18.1,29.75])pist(['shinR',29,9.5,n],['thighR',20.6,9.5,n]);
for(const n of[10.4,18])for(const x of[17,24.5])pist(['pelvis',x,7.5,n],['chest',x===17?3:12.5,.3,n===18?25:11],.6);
for(const s of['L','R'])pist(['chest',13,20,s==='L'?9:27],[ 'pad'+s,s==='L'?31.4:25,13,s==='L'?14.2:31.3],.6);

// ---------- what stays on the block ----------
const ruins=[];const ruin=(poly,h,f)=>{const g=new THREE.Group();g.add(prism(poly,0,h,f,V()));root.add(g);const xs=poly.map(p=>p[0]),ns=poly.map(p=>p[1]);ruins.push({g,h,cur:h,v:0,x0:Math.min(...xs),x1:Math.max(...xs),n0:Math.min(...ns),n1:Math.max(...ns),fall:false});return g};
const ruinL=ruin([[0,0],[11.6,0],[11.6,4.6],[ez(4.7),4.6]],4.45,[P_,W,W,['mint',1,8]]);awning(ruinL,[ez(4.7),4.7],[0,0],V());
{const a=[ez(31.5),31.5],b=[2.09,39.86],c=[5.92,42.59],d=[15.8,kip(15.8)];const g=ruin([a,[15.8,31.5],d,c,b],4.45,[W,W,['mint',2,8],['mint',1,8],['mint',2,9]]);awning(g,d,c,V());awning(g,c,b,V());awning(g,b,a,V())}
ruin([[26.1,10],[36.7,10],[36.6,18.4],[26.1,18.4]],12.4,[W,['green',2,4],['cut',1,6],['cut',1,4]]);
ruin([[18.7,29.4],[34.5,29.4],[21.9,kip(21.9)]],12.4,[['cut',1,6],['brick',3,4],['brick',1,4]]);

// ---------- floor plan, redrawn from the 2025 survey ----------
const PX=-4,PN=-3,PW=46,PH=50,PS=36;
const planCanvas=(draw)=>{const c=canvas(PW*PS,PH*PS),g=c.getContext('2d');const X=x=>(x-PX)*PS,N=n=>(PN+PH-n)*PS;draw(g,X,N);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const path=(g,X,N,p,close)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),N(q[1])):g.moveTo(X(q[0]),N(q[1])));if(close)g.closePath()};
const SITE=[[0,0],[36.87,0],[36.63,18.2],[36.76,23.14],[37.05,28.18],[5.92,42.59],[2.09,39.86],[-.81,18.26]];
const planTex=planCanvas((g,X,N)=>{path(g,X,N,SITE,1);g.fillStyle='#ece6d6';g.fill();
  g.save();g.clip();g.globalAlpha=.25;for(let i=0;i<500;i++){g.fillStyle=['#cfc6b0','#f6f1e3','#b8ae98'][rnd()*3|0];g.fillRect(rnd()*g.canvas.width,rnd()*g.canvas.height,rr(8,60),rr(4,30))}g.restore();
  const line=(p,w,c)=>{path(g,X,N,p);g.lineWidth=w;g.strokeStyle=c;g.stroke()};g.lineCap='square';
  for(const x of[19.7,24.2,28.4,32.7])line([[x,10.1],[x,18.4]],7,'#c04a35');for(const x of[23.6,28.3,33.1])line([[x,.4],[x,9.6]],7,'#c04a35');
  line([[21.8,30.9],[37,24.1]],7,'#d98a35');line([[20.8,26.6],[36.8,19.8]],7,'#d98a35');
  const wall=[[[11.2,40.2],[11.2,25.8],[10.4,23.2]],[[17.2,37.3],[16.6,31],[16.2,25.8],[11.4,25.2]],[[21.9,35.7],[19.3,18.9]],[[1,31.4],[3.2,30.9],[5,31.2],[8.2,30.4],[10.9,30.7]],[[.6,27.6],[5,26.9],[10.9,26.3]],[[-.2,22.9],[5,23.2],[8.7,22.4]],[[8.7,22.4],[8.7,18.4]],[[5.2,22.9],[5.2,18.4]],[[-.8,18.4],[11.8,18.4]],[[15.3,18.7],[36.6,18.7]],[[11.8,18.4],[11.8,10]],[[15.3,18.4],[15.3,0.3]],[[-.4,10],[11.8,10]],[[15.3,9.9],[36.7,9.9]],[[3.5,6.6],[3.5,.4]],[[7.3,6.6],[7.3,.4]],[[-.2,6.8],[7.3,6.8]],[[7.5,7.8],[11.6,7.8],[11.6,4.4],[7.5,4.4],[7.5,7.8]],[[15.3,2.2],[18.8,2.2]],[[18.8,9.7],[18.8,2.2]],[[8,18.2],[8,11.4],[11.6,11.4]]];
  for(const w of wall)line(w,11,'#2b3a36');path(g,X,N,SITE,1);g.lineWidth=17;g.strokeStyle='#22302c';g.stroke();
  const stair=(x,n,w,h,k,v)=>{g.strokeStyle='#4b5b55';g.lineWidth=2.5;for(let i=0;i<=k;i++){g.beginPath();v?(g.moveTo(X(x),N(n+h*i/k)),g.lineTo(X(x+w),N(n+h*i/k))):(g.moveTo(X(x+w*i/k),N(n)),g.lineTo(X(x+w*i/k),N(n+h)));g.stroke()}};
  stair(19.8,27.8,1.7,6,14,1);stair(12,15.8,3.1,3,9,1);stair(7.7,6.6,3.7,1,8,0);stair(7.7,4.6,3.7,1,8,0);stair(12,8,3.1,1.8,6,1);
  g.lineWidth=5;g.strokeStyle='#22302c';for(const[x,n,w,h]of[[8.6,5.6,1.9,1],[16.4,25.6,1.9,1.6]]){g.strokeRect(X(x),N(n+h),w*PS,h*PS);g.beginPath();g.moveTo(X(x),N(n));g.lineTo(X(x+w),N(n+h));g.moveTo(X(x+w),N(n));g.lineTo(X(x),N(n+h));g.stroke()}});
const PART=[['#e2506a','Chest',[[-.2,4.7],[11.6,4.7],[11.6,18.26],[14,18.26],[14,31.34],[.95,31.34],[-.81,18.26]],[6,19.5]],['#f0a52e','Left arm',[[0,0],[11.6,0],[11.6,4.7],[-.2,4.7]],[5.8,2.3]],['#f0a52e','Right arm',[[.95,31.34],[15.8,31.34],[15.8,38],[5.92,42.59],[2.09,39.86]],[8.2,35.4]],['#2f7fd1','Left leg',[[15.3,0],[36.85,0],[36.75,9.9],[15.3,9.9]],[26,5]],['#2f7fd1','Right leg',[[15.3,18.5],[36.65,18.5],[36.95,28.2],[34.6,29.3],[17.9,29.3]],[27,23.8]],['#28a08a','Hips',[[15.3,9.9],[26,9.9],[26,18.5],[15.3,18.5]],[20.6,14.2]],['#8a5cc0','Shoulder',[[26,9.9],[36.75,9.9],[36.65,18.5],[26,18.5]],[31.3,14.2]],['#8a5cc0','Shoulder',[[18.6,29.3],[34.6,29.3],[21.9,35.2]],[24.6,31.2]]];
const labTex=planCanvas((g,X,N)=>{g.textAlign='center';g.textBaseline='middle';for(const[c,n,p,o]of PART){path(g,X,N,p,1);g.globalAlpha=.8;g.fillStyle=c;g.fill();g.globalAlpha=1;g.lineWidth=6;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.font=`600 ${n==='Shoulder'||n==='Left arm'?60:84}px "Barlow Condensed",sans-serif`;g.fillText(n,X(o[0]),N(o[1]))}});
const flat=(t,y,o={})=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(PW,PH),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:1,depthWrite:false,...o}));m.rotation.x=-Math.PI/2;m.position.set(PX+PW/2,y,-(PN+PH/2));m.receiveShadow=true;m.renderOrder=y*100;scene.add(m);return m};
flat(planTex,.05);const labels=flat(labTex,.09);

// ---------- streets ----------
{const S=2048/240,c=canvas(2048,2048),g=c.getContext('2d'),X=x=>(x+80)*S,N=n=>(140-n)*S;g.fillStyle='#aaa595';g.fillRect(0,0,2048,2048);
 for(let i=0;i<5000;i++){g.fillStyle=rnd()<.5?'rgba(80,76,64,.07)':'rgba(255,250,235,.08)';g.fillRect(rnd()*2048,rnd()*2048,rr(4,30),rr(4,30))}
 const road=(p,w,c)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),N(q[1])):g.moveTo(X(q[0]),N(q[1])));g.lineWidth=w*S;g.strokeStyle=c;g.lineJoin='round';g.stroke()};
 const el=[[-8.1,-100],[-13.3,18.3],[3,140]],ki=[[-12,59.7],[9.3,49.85],[42,34.7],[150,-15.3]],ol=[[41.5,36],[41.2,-100]],te=[[43,34],[60,140]],ch=[[-8,52],[-60,-30]];
 for(const[p,w]of[[el,18.4],[ki,11.4],[ol,8],[te,9.4]])road(p,w,'#cfc8b6');for(const[p,w]of[[el,17.6],[ki,10.6],[ol,7.2],[te,8.6]])road(p,w,'#55575a');
 g.fillStyle='#5f6062';g.fillRect(X(47),N(24),62*S,70*S);g.strokeStyle='#d8d5c8';g.lineWidth=1.6;for(let r=0;r<4;r++)for(let i=0;i<=20;i++){g.beginPath();g.moveTo(X(50+i*2.8),N(16-r*16));g.lineTo(X(50+i*2.8),N(11-r*16));g.stroke()}
 g.setLineDash([26,26]);for(const o of[-5.6,0,5.6])road(el.map(q=>[q[0]+o,q[1]]),.16,'#e4e0d2');road(ki,.16,'#e4e0d2');g.setLineDash([]);
 g.fillStyle='#e8e4d6';for(let i=0;i<9;i++)g.fillRect(X(-20+i*2),N(44),1*S,3.6*S);
 for(let i=0;i<9;i++)road([[-78+i*2.6-40,-100],[-50+i*2.6-40,140]],.25,'#77706a');
 g.fillStyle='#f3efe2';g.textAlign='center';g.textBaseline='middle';const lab=(s,x,n,r,z)=>{g.save();g.translate(X(x),N(n));g.rotate(r);g.font=`600 ${z}px "Barlow Condensed",sans-serif`;g.fillText(s,0,0);g.restore()};
 lab('ELIZABETH ST',-15.6,14,-Math.PI/2-.04,34);lab('KIPPAX ST',25,42.3,.435,30);lab("O’LOUGHLIN ST",41.4,8,Math.PI/2,26);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(240,240),new THREE.MeshStandardMaterial({map:t,roughness:1}));m.rotation.x=-Math.PI/2;m.position.set(40,0,-20);m.receiveShadow=true;scene.add(m);
 const far=new THREE.Mesh(new THREE.CircleGeometry(900,40),new THREE.MeshStandardMaterial({color:0xa39e8e,roughness:1}));far.rotation.x=-Math.PI/2;far.position.y=-.12;scene.add(far)}
// neighbours: massing only
const blocks=[];{const wt=(wall,win,sy=.55,sx=.7)=>{const c=canvas(128,128),g=c.getContext('2d');g.fillStyle=wall;g.fillRect(0,0,128,128);for(let i=0;i<2;i++)for(let j=0;j<2;j++){g.fillStyle=win;g.fillRect(i*64+32-32*sx,j*64+32-32*sy,64*sx,64*sy)}const m=toMat(c);m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;return m};
 const M={cream:wt('#ddcfa8','#5f676a',.5,.86),white:wt('#d9d9d2','#59676f',.6,.8),blue:wt('#8b97a5','#3b454d',.45,.5),red:wt('#7f4037','#3a3a3c',.45,.75),brick:wt('#9a6c55','#434a4d',.5,.55),grey:wt('#b5b0a3','#5c676c',.5,.6),sand:wt('#c6b592','#545d60',.5,.6)};
 const cap=new THREE.MeshStandardMaterial({color:0xaaa698,roughness:1});
 const bl=(p,h,m)=>{const q=prism(p,0,h,p.map(()=>M[m]),V(),cap),uv=q.geometry.attributes.uv,gr=q.geometry.groups;p.forEach((a,i)=>{const b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let k=0;k<6;k++)uv.setXY(gr[i].start+k,uv.getX(gr[i].start+k)*Math.max(1,Math.round(L/6)),uv.getY(gr[i].start+k)*Math.max(1,Math.round(h/7.4)))});
  const xs=p.map(a=>a[0]),ns=p.map(a=>a[1]);q.userData.box=new THREE.Box3(V(Math.min(...xs),0,-Math.max(...ns)),V(Math.max(...xs),h,-Math.min(...ns)));scene.add(q);blocks.push(q)};
 const R=(x,n,w,d)=>[[x,n],[x+w,n],[x+w,n+d],[x,n+d]], k=(s,d)=>[14.6+s*.907+d*.42,59-s*.42+d*.907];
 bl(R(.8,-15,36,14.4),18.5,'blue');bl(R(1,-32,36,16.6),16,'sand');bl(R(2,-62,35,29.6),25,'cream');bl(R(3,-100,34,37),18,'brick');
 bl([[-62,-12],[-31,-12],[-34,24],[-39,36],[-50,43],[-62,40]],34,'cream');bl(R(-62,-70,32,54),17,'grey');
 bl([k(-14,0),k(20,0),k(20,20),k(-14,20)],12,'red');bl([k(34,0),k(70,0),k(70,27),k(34,27)],40,'white');bl([k(-10,24),k(20,24),k(20,60),k(-10,60)],24,'brick');
 bl(R(84,-60,40,36),17,'grey');bl(R(118,-8,38,60),14,'sand');
 for(let i=0;i<95;i++){const a=rnd()*6.283,d=rr(165,420),x=Math.cos(a)*d+20,n=Math.sin(a)*d+20;if(x<-60&&n>-160&&n<330||x<60&&n>60&&d<330||d<215&&n<60&&x<0)continue;bl(R(x,n,rr(16,40),rr(16,40)),rr(7,30)*(rnd()<.15?2.2:1),['cream','grey','brick','sand','white','blue'][rnd()*6|0])}
 for(let i=0;i<5;i++)bl(R(-150+i*15,20,12,180),8,'grey');bl(R(-205,235,14,14),62,'sand');bl(R(-202,238,8,8),80,'sand')}
const MERGE=(list,base)=>{const by=new Map();base.updateMatrixWorld(true);const inv=base.matrixWorld.clone().invert(),n3=new THREE.Matrix3(),v=V();
 for(const m of list){m.updateMatrixWorld(true);const M=inv.clone().multiply(m.matrixWorld);n3.getNormalMatrix(M);const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry,a=g.attributes,ms=[].concat(m.material),gr=g.groups.length&&Array.isArray(m.material)?g.groups:[{start:0,count:a.position.count,materialIndex:0}];
  for(const q of gr){const mt=ms[q.materialIndex];if(!by.has(mt))by.set(mt,{p:[],n:[],u:[]});const o=by.get(mt);for(let i=q.start;i<q.start+q.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(M);o.p.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(n3).normalize();o.n.push(v.x,v.y,v.z);o.u.push(a.uv.getX(i),a.uv.getY(i))}}m.parent.remove(m)}
 return[...by].map(([mt,o])=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));const m=new THREE.Mesh(g,mt);m.castShadow=m.receiveShadow=true;base.add(m);return m})};
const squash=(g,skip=[])=>MERGE(g.children.filter(c=>c.isMesh&&!skip.includes(c)),g);
for(const k in node)squash(node[k],fingers);squash(cL);squash(cR);for(const q of ruins)squash(q.g);
{const near=blocks.filter(b=>b.userData.box.distanceToPoint(V(18,0,-20))<230),far=blocks.filter(b=>!near.includes(b)),fg=new THREE.Group();scene.add(fg);for(const m of MERGE(far,fg))m.castShadow=false;blocks.length=0;
 for(const b of near){const g=new THREE.Group();g.userData=b.userData;scene.add(g);g.add(b);squash(g);blocks.push(g)}}
// things that can be shaken and flattened
const loose=[];const CAR=[0xe9e7e0,0x23282c,0x8f979c,0xb3322a,0x2d5d86,0xd9b13b,0xf4f2ec,0x4a5a4c];
{const bg=new THREE.BoxGeometry(1.8,.75,4.4),cg=new THREE.BoxGeometry(1.55,.62,2.3),wg=new THREE.BoxGeometry(1.9,.5,3.1),gl=new THREE.MeshStandardMaterial({color:0x1e272c,roughness:.2,metalness:.3});
 const car=(x,n,r)=>{const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:CAR[rnd()*8|0],roughness:.35,metalness:.3});const a=new THREE.Mesh(bg,m),b=new THREE.Mesh(cg,gl),w=new THREE.Mesh(wg,dark);a.position.y=.72;b.position.set(0,1.35,.15);w.position.y=.3;a.castShadow=b.castShadow=true;g.add(a,b,w);g.position.set(x,0,-n);g.rotation.y=r;squash(g);scene.add(g);loose.push({g,h:1.65,cur:1.65,y:0,v:0,rx:0,rz:0,wx:0,wz:0,k:1,home:g.position.clone()})};
 for(let r=0;r<4;r++)for(let i=0;i<19;i++)if(rnd()<.62)car(51.4+i*2.8,13.5-r*16,rnd()<.5?0:Math.PI);
 for(const[o,ns]of[[-6,[-30,-12,4,33,66,84]],[-1,[-44,-20,24,75]],[4,[-26,8,30,62]]])for(const n of ns)car(-12.6+o+(n>18?(n-18)*.134:0),n+rr(-2,2),n>18?-.13:.04);
 for(const s of[4,17,44])car(12+s*.907,50.4-s*.42,1.13);
 const tr=new THREE.CylinderGeometry(.28,.42,6,7),cr=new THREE.IcosahedronGeometry(3.1,1),bark=new THREE.MeshStandardMaterial({color:0x7d6e5a,roughness:1}),leaf=[0x4f6f35,0x5f7f3b,0x456230].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1,flatShading:true}));
 const tree=(x,n,s)=>{const g=new THREE.Group(),t=new THREE.Mesh(tr,bark);t.position.y=3;t.castShadow=true;g.add(t);for(let i=0;i<4;i++){const c=new THREE.Mesh(cr,leaf[rnd()*3|0]);c.position.set(rr(-1.9,1.9),rr(6.3,9.4),rr(-1.9,1.9));c.scale.setScalar(rr(.65,1.1));c.castShadow=true;g.add(c)}g.scale.setScalar(s);g.position.set(x,0,-n);scene.add(g);g.scale.setScalar(1);squash(g);g.scale.setScalar(s);loose.push({g,h:11*s,cur:11*s,y:0,v:0,rx:0,rz:0,wx:0,wz:0,k:0,tree:s,home:g.position.clone()})};
 for(const[x,n,s]of[[45.6,20,1],[45.4,8,1.1],[45.7,-6,.95],[45.5,-20,1.1],[45.8,-34,1],[27,36.5,.9],[-4,-22,.8],[-3.2,60,.8],[60,25.6,1],[74,25.4,1.1],[88,25.2,.9],[-24,-40,.9],[-25,-24,.8],[111,0,1.1],[111,-20,1]])tree(x,n,s);
 const pg=new THREE.CylinderGeometry(.09,.14,8.5,8),lg=new THREE.BoxGeometry(1.7,.14,.3);const lamp=(x,n,d)=>{const g=new THREE.Group(),a=new THREE.Mesh(pg,dark),b=new THREE.Mesh(lg,dark);a.position.y=4.25;b.position.set(d*.8,8.4,0);a.castShadow=true;g.add(a,b);g.position.set(x,0,-n);squash(g);scene.add(g);loose.push({g,h:8.5,cur:8.5,y:0,v:0,rx:0,rz:0,wx:0,wz:0,k:0,lamp:1,home:g.position.clone()})};
 for(const n of[-45,-15,12])lamp(-22.4,n,1);for(const n of[-30,-8])lamp(-3.4,n,-1);lamp(-2,52,-1);lamp(-17,58,1);for(const[x,n]of[[64,3],[92,3],[64,-29],[92,-29]])lamp(x,n,1)}

// ---------- falling masonry and dust ----------
const NB=520,brick=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:.95}),NB);brick.castShadow=true;brick.frustumCulled=false;scene.add(brick);
const br=Array.from({length:NB},()=>({p:V(0,-50,0),v:V(),q:new THREE.Quaternion(),w:V(),s:V(1,1,1),rest:true}));let bi=0;const BC=[0x8a6250,0x7a5546,0xb3c2a4,0xa7a091,0x9c7a66,0x33604f].map(c=>new THREE.Color(c));
function chunk(p,v,s){const b=br[bi];b.p.copy(p);b.v.copy(v);b.q.random();b.w.set(rr(-4,4),rr(-4,4),rr(-4,4));b.s.set(s*rr(.6,1.5),s*rr(.4,.9),s*rr(.6,1.2));b.rest=false;brick.setColorAt(bi,BC[rnd()*6|0]);bi=(bi+1)%NB}
const ND=760,dp=new Float32Array(ND*3),da=new Float32Array(ND*3),du=Array.from({length:ND},()=>({v:V(),age:9,life:1,s:1,a:0}));let di=0;
const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('aS',new THREE.BufferAttribute(da,3));
const dm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{H:{value:800},C:{value:new THREE.Color(0xcfc1a4)}},vertexShader:'attribute vec3 aS;varying vec2 k;uniform float H;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(420.,aS.x*H*projectionMatrix[1][1]/max(1.,-m.z)*.5);k=aS.yz;}',fragmentShader:'varying vec2 k;uniform vec3 C;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;float n=sin(p.x*11.+k.y*40.)*sin(p.y*9.+k.y*23.);float a=smoothstep(1.,.1,r+n*.16)*k.x;if(a<.004)discard;gl_FragColor=vec4(C*(1.02-p.y*.35+n*.04),a);\n#include <colorspace_fragment>\n}'});
const dust=new THREE.Points(dg,dm);dust.frustumCulled=false;dust.renderOrder=50;scene.add(dust);
function puff(p,v,s,life,a){const d=du[di];dp.set([p.x,p.y,p.z],di*3);d.v.copy(v);d.age=0;d.life=life;d.s=s;d.a=a;d.r=rnd();di=(di+1)%ND}
// cracked road under every landing
const crackTex=(()=>{const c=canvas(512,512),g=c.getContext('2d');g.translate(256,256);for(let i=0;i<30;i++){let a=rnd()*6.283,r=60,x=Math.cos(a)*r,y=Math.sin(a)*r;g.strokeStyle=`rgba(18,16,14,${rr(.5,.95)})`;for(let k=0;k<9;k++){g.lineWidth=Math.max(.6,5-k*.55);g.beginPath();g.moveTo(x,y);a+=rr(-.38,.38);r=rr(12,28);x+=Math.cos(a)*r;y+=Math.sin(a)*r;g.lineTo(x,y);g.stroke()}}return new THREE.CanvasTexture(c)})();
const cracks=Array.from({length:36},()=>{const g=new THREE.Group();const a=new THREE.Mesh(new THREE.PlaneGeometry(46,34),new THREE.MeshBasicMaterial({map:crackTex,transparent:true,depthWrite:false,opacity:.75})),b=new THREE.Mesh(new THREE.PlaneGeometry(22,10.6),new THREE.MeshBasicMaterial({color:0x1c1a17,transparent:true,opacity:.34,depthWrite:false}));a.rotation.x=b.rotation.x=-Math.PI/2;a.position.y=.13;b.position.y=.15;a.renderOrder=12;b.renderOrder=13;g.add(a,b);g.visible=false;scene.add(g);return g});let ci=0;

// ---------- sound: made here, and it arrives late if you stand far away ----------
let ac=null,master,rumble;function audio(){ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.9;const cmp=ac.createDynamicsCompressor();master.connect(cmp).connect(ac.destination);
 const n=ac.sampleRate*3,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=.97*l+.03*(Math.random()*2-1);d[i]=l*6}audio.noise=b;const s=ac.createBufferSource();s.buffer=b;s.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=170;rumble=ac.createGain();rumble.gain.value=0;s.connect(f).connect(rumble).connect(master);s.start()}
function boom(pow,delay){if(!ac||ac.state!=='running')return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(74,t);o.frequency.exponentialRampToValueAtTime(26,t+.5);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pow,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+1.5);o.connect(g).connect(master);o.start(t);o.stop(t+1.6);
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),h=ac.createGain();s.buffer=audio.noise;f.type='lowpass';f.frequency.setValueAtTime(1500,t);f.frequency.exponentialRampToValueAtTime(110,t+1.3);h.gain.setValueAtTime(pow*.8,t);h.gain.exponentialRampToValueAtTime(.001,t+2.2);s.connect(f).connect(h).connect(master);s.start(t,Math.random());s.stop(t+2.3)}

// ---------- the run ----------
const END=470,walk=makeWalk(END+4),rig=new Rig(walk);let t=0,ev=0,shakes=[],shake=0,started=false,slow=false,playing=true,fired=new Set(),slabV=V(),prevHip=0;
function reset(){t=0;ev=0;shakes=[];fired.clear();for(const b of br){b.p.y=-50;b.rest=true}for(const d of du){d.age=9;d.life=1}for(const c of cracks)c.visible=false;ci=0;
 for(const r of ruins){r.cur=r.h;r.v=0;r.fall=false;r.g.scale.y=1;r.g.visible=true}for(const o of loose){o.cur=o.h;o.y=o.v=o.rx=o.rz=o.wx=o.wz=0;o.g.position.copy(o.home)}shot=null;manual=false;$('cam').hidden=true}
function impact(p,a,half,v,big){ // v = speed of the thing that just hit the ground
 const C=Math.cos(a),S=Math.sin(a),pt=()=>{const e=rnd()*4|0,u=rr(-1,1);let l=e<2?u*half[0]:(e===2?1:-1)*half[0],w=e<2?(e?1:-1)*half[1]:u*half[1];return[p.x+l*C+w*S,p.z-l*S+w*C]};
 const n=big?92:54;for(let i=0;i<n;i++){const[x,z]=pt(),d=V(x-p.x,0,z-p.z).normalize(),s=v*rr(.45,1.35);puff(V(x,rr(.4,1.8),z),V(d.x*s,rr(.4,3)*v/9,d.z*s),rr(3,6.5),rr(2.4,5),rr(.2,.42))}
 for(let i=0;i<(big?34:16);i++){const[x,z]=pt(),d=V(x-p.x,0,z-p.z).normalize(),s=v*rr(.1,.55);chunk(V(x,.6,z),V(d.x*s,v*rr(.2,.75),d.z*s),rr(.25,.85))}
 const g=cracks[ci];ci=(ci+1)%cracks.length;g.visible=true;g.position.set(p.x,ci*.0012,p.z);g.rotation.y=a;const k=half[0]/11;g.scale.set(k*(big?1.25:1),1,k*(big?1.25:1));
 for(const o of loose){const d=Math.hypot(o.g.position.x-p.x,o.g.position.z-p.z),q=v*Math.exp(-d/24)*(big?.62:.5);if(o.k&&o.cur===o.h&&o.y<.05&&q>.7){o.v=q;o.wx=rr(-1,1)*q*.32;o.wz=rr(-1,1)*q*.32}else if(!o.k){const e=v*Math.exp(-d/45)*(o.lamp?.05:.022),b=Math.atan2(o.g.position.z-p.z,o.g.position.x-p.x);o.wz-=Math.cos(b)*e;o.wx+=Math.sin(b)*e}}
 const D=camera.position.distanceTo(p);shakes.push({t:t+D/250,a:Math.min(1.5,v*(big?5:3.2)/Math.max(20,D))});boom(Math.min(1,v/13*60/Math.max(45,D)),D/343)}
const footHit=(x,z,f,a,m=0)=>{const dx=x-f.x,dz=z-f.z,l=-dx*Math.cos(a)+dz*Math.sin(a),s=dx*Math.sin(a)+dz*Math.cos(a);return l<16.2+m&&l>-5.5-m&&Math.abs(s)<5.4+m};
function step(){
 t+=DT;if(t>END){reset();return}
 rig.pose(t);const S=rig.sample(t),feet=[0,1].map(i=>({x:S.ft[i*6],y:S.ft[i*6+1],z:S.ft[i*6+2],a:S.ft[i*6+3]}));
 while(ev<walk.events.length&&walk.events[ev].t<=t){const E=walk.events[ev++];impact(V(E.x-5.3*Math.cos(E.a),0,E.z+5.3*Math.sin(E.a)),E.a,[10.8,5.2],E.v,E.stomp);for(let i=0;i<7;i++){const k=rig.j.knees[E.side].b;chunk(k.clone().add(V(rr(-4,4),rr(-3,2),rr(-4,4))),V(rr(-2,2),rr(-1,1),rr(-2,2)),rr(.2,.6))}}
 const once=(k,at,f)=>{if(t>=at&&!fired.has(k)){fired.add(k);f()}};
 once('plant',T.plant,()=>{for(const s of['L','R']){const p=rig.b['farm'+s].p;impact(V(p.x,0,p.z),0,[4,s==='L'?3:5],13,s==='R')}});
 // seams shed masonry whenever the building is changing shape
 const act=t>T.rumble&&t<T.stood?(t<T.arms?.35:1):0;if(act&&rnd()<.75*act){const ks=['chest','thighL','thighR','uarmR','uarmL','padL','padR','pelvis'],k=ks[rnd()*8|0],c=PIECES[k][2].clone().sub(PIECES[k][0]).applyQuaternion(rig.b[k].q).add(rig.b[k].p).add(V(rr(-7,7),rr(-9,8),rr(-9,9)));c.y=Math.max(1,c.y);
  if(rnd()<.6)chunk(c,V(rr(-2,2),rr(-1,2),rr(-2,2)),rr(.2,.8));puff(c,V(rr(-1.5,1.5),rr(-2,.5),rr(-1.5,1.5)),rr(2.5,5),rr(2,4.5),rr(.12,.3))}
 if(t>T.rumble&&t<T.arms+2&&rnd()<.8){const e=SITE[rnd()*8|0],f=SITE[(rnd()*8|0)],u=rnd();puff(V(mix(e[0],f[0],u),.8,-mix(e[1],f[1],u)),V(rr(-3,3),rr(0,1.5),rr(-3,3)),rr(2,5),rr(2,4),.22)}
 if(t>T.rumble&&t<T.arms+.6)shake=Math.max(shake,.16);
 for(const s of shakes)if(t>=s.t){shake=Math.max(shake,s.a);s.t=1e9}if(shakes.length>12)shakes=shakes.filter(s=>s.t<1e9);shake*=Math.exp(-DT*3.4);
 for(const b of br){if(b.rest)continue;b.v.y-=G*DT;b.p.addScaledVector(b.v,DT);const f=b.s.y*.5;if(b.p.y<f){b.p.y=f;if(b.v.y<-1.6){b.v.y*=-.24;b.v.x*=.55;b.v.z*=.55;b.w.multiplyScalar(.5)}else{b.v.y=0;b.v.x*=.86;b.v.z*=.86;b.w.multiplyScalar(.8);if(Math.hypot(b.v.x,b.v.z)<.08){b.rest=true;const e=new THREE.Euler().setFromQuaternion(b.q,'YXZ');b.q.setFromEuler(e.set(0,e.y,0,'YXZ'))}}}
  const w=b.w.length();if(w>.01)b.q.premultiply(new THREE.Quaternion().setFromAxisAngle(b.w.clone().divideScalar(w),w*DT))}
 for(let i=0;i<ND;i++){const d=du[i];if(d.age>=d.life){da[i*3]=da[i*3+1]=0;continue}d.age+=DT;const k=Math.exp(-1.5*DT);d.v.multiplyScalar(k);d.v.y+=.25*DT;d.v.x+=.5*DT;dp[i*3]+=d.v.x*DT;dp[i*3+1]=Math.max(.5,dp[i*3+1]+d.v.y*DT);dp[i*3+2]+=d.v.z*DT;const u=d.age/d.life;da[i*3]=d.s*(1+2.2*Math.sqrt(u));da[i*3+1]=Math.max(0,d.a*Math.min(1,u*9)*(1-u)*(1-u*.3));da[i*3+2]=d.r}
 for(const o of loose){
  for(const f of feet){if(t<T.stood&&f.y<.01)continue;if(footHit(o.g.position.x,o.g.position.z,f,f.a,.6)&&f.y<o.cur){const m=o.k?.32:.4;if(o.cur>m){if(o.cur===o.h&&o.k)for(let i=0;i<5;i++)chunk(V(o.g.position.x,1,o.g.position.z),V(rr(-6,6),rr(1,5),rr(-6,6)),.3);o.cur=Math.max(m,f.y);o.y=0;o.v=0;o.rx=o.rz=o.wx=o.wz=0}}}
  if(o.cur<o.h)continue;
  if(o.k){if(o.y>0||o.v>0){o.v-=G*DT;o.y+=o.v*DT;o.rx+=o.wx*DT;o.rz+=o.wz*DT;if(o.y<=0){o.y=0;o.v=o.v<-1.4?-o.v*.28:0;o.wx*=-.4;o.wz*=-.4}}else{o.rx*=.86;o.rz*=.86}}
  else{const w=o.lamp?34:9,c=o.lamp?.7:1.6;o.wx+=(-w*o.rx-c*o.wx)*DT;o.wz+=(-w*o.rz-c*o.wz)*DT;o.rx+=o.wx*DT;o.rz+=o.wz*DT}}
 for(const r of ruins){if(r.cur<=.35)continue;if(!r.fall&&t>T.walk)for(const f of feet)if(f.y<r.h*.7){const cx=(r.x0+r.x1)/2,cn=(r.n0+r.n1)/2;for(const[x,n]of[[cx,cn],[r.x0+1,cn],[r.x1-1,cn],[cx,r.n0+1],[cx,r.n1-1],[r.x0+1,r.n0+1],[r.x1-1,r.n0+1]])if(footHit(x,-n,f,f.a)){r.fall=true;break}}
  if(r.fall){r.v+=G*.8*DT;r.cur=Math.max(.3,r.cur-r.v*DT);for(let i=0;i<3;i++){const p=V(rr(r.x0,r.x1),r.cur*rnd()+.5,-rr(r.n0,r.n1));puff(p,V(rr(-5,5),rr(0,3),rr(-5,5)),rr(3,6),rr(2,5),.34);chunk(p,V(rr(-5,5),rr(0,4),rr(-5,5)),rr(.3,1.1))}if(r.cur<=.3){r.g.visible=false;for(let i=0;i<14;i++)puff(V(rr(r.x0,r.x1),1,-rr(r.n0,r.n1)),V(rr(-9,9),2,rr(-9,9)),rr(4,7),rr(3,5),.4)}}}
}
const M4=new THREE.Matrix4();
function sync(){
 rig.pose(t);const b=rig.b;for(const k in node){node[k].position.copy(b[k].p);node[k].quaternion.copy(b[k].q)}
 const s=rig.straight;cL.rotation.y=-.0443*s;cR.rotation.y=.1334*s;cR.position.copy(hinge).add(V(0,0,-.25*s));cL.position.copy(hinge).add(V(0,0,.25*s));
 const gr=ease(t,3,5);root.visible=t>2.98;root.scale.y=Math.max(.004,gr);
 if(t>T.rumble&&t<T.arms+.4){const q=.09*Math.min(1,(t-T.rumble)*2);root.position.set(Math.sin(t*61)*q,0,Math.sin(t*53)*q)}else root.position.set(0,0,0);
 labels.material.opacity=1-ease(t,2.6,3.6);labels.visible=labels.material.opacity>.01;
 const steelOn=t>T.arms+.25,fg=ease(t,T.arms,T.drop);for(const f of fingers){f.visible=t>T.arms+.6;f.position.y=2.2+fg*2.9}
 const J2=[...rig.j.knees,...rig.j.elb];hubs.forEach((h,i)=>{const k=J2[i];for(const m of[h.a,h.b,h.c,h.d,...h.p])m.visible=steelOn;if(!steelOn)return;const q=new THREE.Quaternion().setFromUnitVectors(UP,k.w);h.a.position.copy(k.a);h.b.position.copy(k.b);h.c.position.copy(k.a);h.d.position.copy(k.b);for(const m of[h.a,h.b,h.c,h.d])m.quaternion.copy(q);
  const e=k.b.clone().sub(k.a),L=e.length();e.divideScalar(L);const Q=new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(e.clone().cross(k.w),e,k.w));h.p.forEach((m,g)=>{m.position.copy(k.a).lerp(k.b,.5).addScaledVector(k.w,(g?1:-1)*(h.w/2+.05));m.quaternion.copy(Q);m.scale.y=L})});
 const on=t>T.arms;shoulders.forEach((m,i)=>{m.visible=on;const p=rig.j.elb[i].sh;m.position.copy(p).addScaledVector(V(0,0,i?1:-1).applyQuaternion(b.chest.q),i?3.4:1.6);m.quaternion.copy(b.chest.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2))});
 hips.visible=waist.visible=t>T.push;aim(hips,b.thighL.p,b.thighR.p,20);const w0=at('pelvis',20.65,6,14.2),w1=b.chest.p.clone().add(V(4.5,1,0).applyQuaternion(b.chest.q));aim(waist,w0,w1);
 neck.visible=t>21;aim(neck,b.head.p.clone().add(V(0,-2.5,0)),b.head.p.clone().add(V(0,.6,0)));
 for(const p of pistons){const v=t>(p.B[0].startsWith('pad')?18:p.A[0]==='pelvis'?T.push:T.rise);p.o.visible=p.i.visible=v;if(!v)continue;const A=at(...p.A),B=at(...p.B);aim(p.i,A,B);aim(p.o,A,A.clone().lerp(B,.55))}
 eye.emissiveIntensity=t<T.stood-.4?0:(t<T.stood+.5?(Math.sin(t*47)>0?2.6:.3):2.6+Math.sin(t*2)*.3);
 for(const r of ruins)if(r.g.visible)r.g.scale.y=r.cur/r.h;
 for(const o of loose){o.g.position.y=o.y;o.g.rotation.x=o.rx;o.g.rotation.z=o.rz;const q=o.tree||1;o.g.scale.set(q*(o.cur<o.h?1.18:1),q*o.cur/o.h,q*(o.cur<o.h?1.1:1))}
 br.forEach((q,i)=>{M4.compose(q.p,q.q,q.s);brick.setMatrixAt(i,M4)});brick.instanceMatrix.needsUpdate=true;if(brick.instanceColor)brick.instanceColor.needsUpdate=true;dg.attributes.position.needsUpdate=dg.attributes.aS.needsUpdate=true;
 const c=b.pelvis.p;sun.target.position.set(c.x,18,c.z);sun.position.copy(sun.target.position).addScaledVector(SUN,170);
 if(rumble){const sp=Math.abs(c.y-prevHip)*60;prevHip=c.y;rumble.gain.setTargetAtTime(t>T.rumble&&t<T.stood?.35+Math.min(.5,sp*.08):.05,ac.currentTime,.2)}}

// ---------- cameras ----------
let shot=null,manual=false,az=0,el=.2,dist=110;const cp_=V(),ct_=V();
const tall=()=>camera.aspect<.8?1.22:camera.aspect<1.2?1.1:1;
const frame=(p,q,k=tall())=>{ct_.copy(q);cp_.copy(p).sub(q).multiplyScalar(k).add(q);cp_.y=Math.max(1.6,cp_.y)};
function direct(){
 const c=rig.b.pelvis.p,A=[V(18.5,tall()>1.2?104:82,-9),V(18.5,0,-17.5)],B=[V(-38,8,-70),V(10,12.5,-20)],wide=tall()>1.2?1.6:tall(),bl=(P,Q,u,k)=>frame(P[0].clone().lerp(Q[0],u),P[1].clone().lerp(Q[1],u),k);
 const C=[V(-52,4,-62),V(5,15,-18)],D=[V(-76,7,-86),V(22,34,-16)],E=[V(-80,20,-72),V(24,35,-15)];
 if(t<3.1){const u=ease(t,0,3.1);frame(A[0].clone().add(V(0,-6*u,0)),A[1],1)}
 else if(t<6){const u=ease(t,3.1,6),k=mix(1,wide,u);frame(A[0].clone().add(V(0,-6,0)).lerp(B[0],u),A[1].clone().lerp(B[1],u),k)}
 else if(t<10)bl(B,C,ease(t,6,10),mix(wide,wide*.88,ease(t,6,10)));else if(t<14)bl(C,C,0,wide*.88);else if(t<20)bl(C,D,ease(t,14,20),mix(wide*.88,tall(),ease(t,14,20)));else if(t<T.walk+3.5)bl(D,E,ease(t,20,T.walk+3.5));
 else{const id=Math.floor((t-T.walk-3.5)/8.5);if(!shot||shot.id!==id){const S=rig.sample(Math.min(END,t+4.5)),y=S.so[0],f=V(-Math.cos(y),0,Math.sin(y)),r=V(f.z*-1,0,f.x),m=V(S.cx,0,S.cz),k=[0,1,2,3,4][id%5];
   shot={id,k,p:k===0?m.clone().addScaledVector(f,108).addScaledVector(r,38).setY(3):k===2?m.clone().addScaledVector(f,42).addScaledVector(r,-50).setY(2.2):k===4?m.clone().addScaledVector(f,114).addScaledVector(r,-30).setY(28):null,a:Math.atan2(k===1?-r.z:f.z,k===1?-r.x:f.x)}}
  const q=V(c.x,35,c.z),u=t-T.walk-3.5-shot.id*8.5;
  if(shot.k===1)frame(q.clone().add(V(Math.cos(shot.a+u*.05)*122,10,Math.sin(shot.a+u*.05)*122)),q);
  else if(shot.k===3)frame(q.clone().add(V(Math.cos(shot.a+2.3+u*.07)*106,56,Math.sin(shot.a+2.3+u*.07)*106)),q.setY(31));
  else{const s=shot.k===2?.75:1;frame(shot.p,q.setY(shot.k===2?20:35),shot.k===2?mix(1,tall(),s):tall())}}
}
const box=new THREE.Box3(),ray=new THREE.Ray(),hit=V();
function look(){
 if(manual){const c=rig.b.pelvis.p,q=V(c.x,mix(12,32,ease(t,14,22)),c.z);ct_.lerp(q,.12);cp_.set(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)).multiplyScalar(dist).add(ct_);cp_.y=Math.max(1.6,cp_.y)}else direct();
 camera.position.copy(cp_);if(shake>.004){const n=performance.now()*.001;camera.position.y+=Math.sin(t*39)*shake*.42;camera.position.x+=Math.sin(t*31+1)*shake*.2;camera.position.z+=Math.sin(t*27+2)*shake*.2}
 camera.lookAt(ct_);
 for(const b of blocks){box.copy(b.userData.box).expandByScalar(3);let v=!box.containsPoint(camera.position);if(v&&t>3)for(const y of[6,34,58]){const c=rig.b.pelvis.p,d=V(c.x,t<14?12:y,c.z).sub(camera.position),L=d.length();ray.set(camera.position,d.divideScalar(L));if(ray.intersectBox(box,hit)&&hit.distanceTo(camera.position)<L-14){v=false;break}}b.visible=v}
}
function size(){const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio||1,w*h>9e5?1.5:2);renderer.setPixelRatio(r);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?50:40;camera.updateProjectionMatrix();dm.uniforms.H.value=h*r}
addEventListener('resize',size);size();
// drag to look around, pinch or scroll to zoom
{const el_=$('view'),pt=new Map();let pd=0;const grab=()=>{if(!manual){manual=true;const d=camera.position.clone().sub(ct_);dist=d.length();az=Math.atan2(d.z,d.x);el=Math.asin(Math.max(-1,Math.min(1,d.y/dist)));$('cam').hidden=false}};
 el_.addEventListener('pointerdown',e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);el_.setPointerCapture(e.pointerId);pd=0});
 el_.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];if(pt.size===1){if(!manual&&Math.hypot(dx,dy)<5)return;grab();az+=dx*.006;el=Math.max(-.02,Math.min(1.35,el+dy*.005))}p[0]=e.clientX;p[1]=e.clientY;if(pt.size===2){grab();const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)dist=Math.max(28,Math.min(230,dist*pd/d));pd=d}});
 for(const n of['pointerup','pointercancel'])el_.addEventListener(n,e=>{pt.delete(e.pointerId);pd=0});
 el_.addEventListener('wheel',e=>{e.preventDefault();grab();dist=Math.max(28,Math.min(230,dist*Math.exp(e.deltaY*.001)))},{passive:false})}
$('cam').onclick=()=>{manual=false;shot=null;$('cam').hidden=true};
$('again').onclick=()=>{reset();play(true)};
const play=v=>{playing=v;$('pause').textContent=v?'Pause':'Play'};$('pause').onclick=()=>play(!playing);
$('slow').onclick=e=>{slow=!slow;e.currentTarget.setAttribute('aria-pressed',slow)};
$('snd').onclick=e=>{if(!ac)audio();const on=e.currentTarget.getAttribute('aria-pressed')!=='true';on?ac.resume():ac.suspend();e.currentTarget.setAttribute('aria-pressed',on)};
$('info').onclick=()=>{$('about').hidden=false;$('close').focus({preventScroll:true})};$('close').onclick=()=>{$('about').hidden=true;$('info').focus()};
if(matchMedia('(prefers-reduced-motion:reduce)').matches)play(false);
let last=0,acc=0;const draw=()=>{sync();look();renderer.render(scene,camera)};
function loop(n){requestAnimationFrame(loop);const d=Math.min(.1,(n-last)/1000||0);last=n;if(playing){acc+=d*(slow?.3:1);let k=0;while(acc>=DT&&k++<7){step();acc-=DT}if(k>=7)acc=0}draw()}
window.__mech={to(x){while(t<x-1e-6)step();draw()},at:()=>t,blocks,rig,info:()=>renderer.info.render,view(a,e,d){manual=true;az=a;el=e;dist=d;for(let i=0;i<60;i++)look();draw()},auto(){manual=false;draw()}};
await (document.fonts?.ready||0);
$('load').remove();if(!window.__HOLD)requestAnimationFrame(loop);else draw();
