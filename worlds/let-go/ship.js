// The ship, the sea and the sky. Everything is built here from plain shapes; nothing is loaded.
// window.buildShip(THREE) returns the scene and the handful of dials the game turns.
window.buildShip=function(THREE){
const V=(x,y,z)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h);
const scene=new THREE.Scene();
// One set of dials shared by every material on board.
const U={uHush:{value:new THREE.Vector4(0,-99,0,0)},uDead:{value:0},uLamps:{value:[]},uLampK:{value:1},uTime:{value:0},uWhite:{value:0},uRe:{value:new THREE.Vector4(0,-99,0,0)}};
const FUN=V(0,14.6,-9.92); // centre of the big lamp
const DECK=[0,2.9,5.8,8.7,11.4];
const SPOT={ // where everybody stands
  bea:V(-3.3,0,10.4),kit:V(3.5,0,10.7),yusuf:V(-3.3,DECK[1],5.1),linh:V(3.4,DECK[1],5.1),dov:V(-3.1,DECK[2],.1),tomasz:V(3.3,DECK[2],.1),marisol:V(-3,DECK[3],-4.9),caroline:V(3.1,DECK[3],-4.9),
  new:V(.1,0,11.9),cat:V(-5.25,0,7.75),heat:V(5.3,0,7.9),greet:V(.1,DECK[1],3.2)};
const LAMP={};for(const k of ['bea','kit','yusuf','linh','dov','tomasz','marisol','caroline'])LAMP[k]=V(SPOT[k].x+(SPOT[k].x<0?-1.75:1.75),SPOT[k].y+3.5,SPOT[k].z-.9);
LAMP.cat=V(-4.4,2.55,7.4);LAMP.heat=V(5.7,2.6,7.4);
const LK=Object.keys(LAMP);U.uLamps.value=LK.map(k=>new THREE.Vector4(LAMP[k].x,LAMP[k].y-.2,LAMP[k].z+.5,1));

// ---- materials ----
const HEAD=`uniform vec4 uHush,uRe;uniform float uDead,uLampK,uTime,uWhite;uniform vec4 uLamps[${LK.length}];varying vec3 vWP;
 const vec3 FUN=vec3(${FUN.x.toFixed(2)},${FUN.y.toFixed(2)},${FUN.z.toFixed(2)});
 float hushAt(vec3 p){return uHush.w<=0.?0.:1.-smoothstep(uHush.w*.72,uHush.w,length((p-uHush.xyz)*vec3(1.,.8,1.)));}
 float aliveAt(vec3 p){float a=(1.-hushAt(p))*(uDead<=0.?1.:smoothstep(uDead-1.5,uDead+1.5,length(p-FUN)+.01));if(uRe.w>0.)a=max(a,1.-smoothstep(uRe.w*.8,uRe.w,length(p-uRe.xyz)));return a;}`;
const LIGHTS=`{vec3 L=vec3(0.);for(int i=0;i<${LK.length};i++){vec3 d=uLamps[i].xyz-vWP;float r=dot(d,d);float a=aliveAt(uLamps[i].xyz);
   float nl=.45+.55*max(0.,dot(normalize(d),WN));L+=uLamps[i].w*nl*(mix(vec3(.80,.86,1.)*uWhite,vec3(1.,.80,.46),a))*max(a,uWhite)/(1.1+r*.3);}
   L=L/(1.+.38*L);outgoingLight+=diffuseColor.rgb*L*1.7*uLampK;float h=hushAt(vWP);outgoingLight=mix(outgoingLight,(vec3(dot(outgoingLight,vec3(.33)))*.55+outgoingLight*.3)*vec3(.62,.55,1.05),h);}`;
function patch(m,billboard){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <project_vertex>',`#include <project_vertex>
   vec4 wp0=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp0=instanceMatrix*wp0;\n#endif\nvWP=(modelMatrix*wp0).xyz;vWN=normalize(mat3(modelMatrix)*normal);`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWN;'+HEAD).replace('#include <opaque_fragment>',(billboard?'vec3 WN=vec3(0.,.3,.9);':'vec3 WN=normalize(vWN);')+LIGHTS+'\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>billboard?'bb':'sh';return m}
const matShip=patch(new THREE.MeshLambertMaterial({vertexColors:true}));
const matShip2=patch(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));

// ---- a pot that shapes are melted into, so the ship is only a few draws ----
class Pot{constructor(){this.p=[];this.n=[];this.c=[]}
  add(g,col,m,shade){g=g.index?g.toNonIndexed():g;if(m)g.applyMatrix4(m);const P=g.attributes.position,N=g.attributes.normal,c=C(col);g.computeBoundingBox();const y0=g.boundingBox.min.y,h=Math.max(.001,g.boundingBox.max.y-y0),q=shade===undefined?.16:shade;
    for(let i=0;i<P.count;i++){this.p.push(P.getX(i),P.getY(i),P.getZ(i));this.n.push(N.getX(i),N.getY(i),N.getZ(i));const k=1-q+q*Math.min(1,(P.getY(i)-y0)/h);this.c.push(c.r*k,c.g*k,c.b*k)}return this}
  box(x,y,z,w,h,d,col,o){o=o||{};const g=new THREE.BoxGeometry(w,h,d);return this.add(g,col,new THREE.Matrix4().compose(V(x,y+h/2,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0)),V(1,1,1)),o.s)}
  cyl(x,y,z,r,h,col,o){o=o||{};const g=new THREE.CylinderGeometry(o.r2===undefined?r:o.r2,r,h,o.n||18);return this.add(g,col,new THREE.Matrix4().compose(V(x,y+(o.lay?0:h/2),z),new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0)),V(o.sx||1,1,o.sz||1)),o.s)}
  ball(x,y,z,r,col,o){o=o||{};return this.add(new THREE.SphereGeometry(r,o.n||16,o.m||12),col,new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion(),V(o.sx||1,o.sy||1,o.sz||1)),o.s)}
  soft(x,y,z,w,h,d,r,col,o){o=o||{};const s=new THREE.Shape(),a=w/2-r,b=d/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,Math.PI*1.5);s.absarc(a,-b,r,Math.PI*1.5,Math.PI*2);
    const g=new THREE.ExtrudeGeometry(s,{depth:h-.08,bevelEnabled:true,bevelThickness:.04,bevelSize:.04,bevelSegments:2,curveSegments:5});return this.add(g,col,new THREE.Matrix4().compose(V(x,y+.04,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,o.ry||0,0,'YXZ')),V(1,1,1)),o.s)}
  tube(pts,r,col,o){o=o||{};return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q=>V(...q))),o.seg||18,r,o.n||7),col,null,0)}
  lathe(x,y,z,prof,col,o){o=o||{};return this.add(new THREE.LatheGeometry(prof.map(q=>new THREE.Vector2(q[0],q[1])),o.n||20),col,new THREE.Matrix4().makeTranslation(x,y,z),o.s)}
  mesh(mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));const m=new THREE.Mesh(g,mat||matShip);m.castShadow=m.receiveShadow=true;return m}}
const S=new Pot(),W=6.1,WH='#efe9f2',HULL='#1d2350',RED='#e23d28',STEEL='#b9b7cc';
const DZ=[13.9,7,2,-3,-8]; // front edge of each terrace

// hull: a real plan shape, drawn from above and pulled up
function plan(w,z0,zb,tip){const s=new THREE.Shape();s.moveTo(-w,-z0);s.lineTo(w,-z0);s.lineTo(w,-zb);s.bezierCurveTo(w,-zb+7,w*.45,-tip+4,0,-tip);s.bezierCurveTo(-w*.45,-tip+4,-w,-zb+7,-w,-zb);return s}
function slab(w,z0,zb,tip,y,h,col,sh){S.add(new THREE.ExtrudeGeometry(plan(w,z0,zb,tip),{depth:h,bevelEnabled:false,curveSegments:14}),col,new THREE.Matrix4().makeRotationX(-Math.PI/2).setPosition(0,y,0),sh)}
slab(W+.28,14.2,-9,-27,-3.6,2.5,HULL,.25);slab(W+.3,14.22,-9,-27.1,-1.15,.32,'#f4eef6',0);slab(W+.28,14.2,-9,-27,-.85,.85,HULL,0);
const FL=['#2c7a68','#d9e7e6','#8a2440','#e8b3b4','#2c7a68'];
for(let i=1;i<5;i++)slab(W,DZ[i],-9,i==4?-22:-24,DECK[i-1],DECK[i]-DECK[i-1]-.12,WH,.1),slab(W+.16,DZ[i]+.12,-9,i==4?-22:-24,DECK[i]-.12,.12,i==4?'#2c7a68':'#fff8fb',0);
// deck paint
const plate=(x,y,z,w,d,col)=>S.box(x,y,z,w,.03,d,col,{s:0});
plate(0,0,10.6,W*2,7.1,'#2c7a68');
plate(-3.05,DECK[1],4.5,6.05,5,'#cfe6e4');plate(3.05,DECK[1],4.5,6.05,5,'#566a86');
plate(-3.05,DECK[2],-.5,6.05,5,'#a02744');plate(3.05,DECK[2],-.5,6.05,5,'#8e5a43');
plate(-3.05,DECK[3],-5.5,6.05,5,'#f0a7a0');plate(3.05,DECK[3],-5.5,6.05,5,'#6b3a78');
// side rails, stairs up the middle
for(let i=0;i<4;i++){const z0=DZ[i]-.15,z1=DZ[i+1]+.1,L=z0-z1,zc=(z0+z1)/2;for(const q of[-1,1]){S.box(q*(W+.02),DECK[i],zc,.14,.75,L,WH);S.box(q*(W+.02),DECK[i]+1.25,zc,.1,.08,L,'#fff',{s:0});for(let k=0;k<=5;k++)S.box(q*(W+.02),DECK[i]+.7,z1+L*k/5,.07,.6,.07,'#fff',{s:0})}
  if(i<4){const n=9;for(let k=0;k<n;k++){const h=(DECK[i+1]-DECK[i])*(k+1)/n;S.box(0,DECK[i],DZ[i+1]+1.9-k*.21,1.35,h,.22,k%2?'#d6d2e2':'#f6f1f8',{s:0})}
    for(const q of[-1,1]){S.tube([[q*.74,DECK[i]+.9,DZ[i+1]+2],[q*.74,DECK[i+1]+.95,DZ[i+1]+.1]],.05,RED);S.box(q*.74,DECK[i],DZ[i+1]+2,.09,.9,.09,RED,{s:0})}}}
for(let i=1;i<5;i++)for(const q of[-1,1]){const y=DECK[i],z=DZ[i]+.05;S.box(q*3.45,y+.85,z,5.2,.07,.07,'#fff',{s:0});S.box(q*3.45,y+.45,z,5.2,.05,.05,'#fff',{s:0});for(let k=0;k<7;k++)S.box(q*(.9+k*.85),y,z,.06,.9,.06,'#fff',{s:0})}

// car deck
for(const x of[-5.4,-1.35,1.35,5.4])plate(x,.03,10.8,.12,6,'#f7f2ee');for(let i=0;i<5;i++)plate(-.0,.03,8.9+i*.0,.0,.0,'#fff');
for(let k=0;k<7;k++)plate(-5.4+k*1.8,.035,13.45,.9,.3,k%2?'#f7f2ee':RED);
function car(x,z,ry,col,roof){const m=new Pot();m.soft(0,.28,0,1.5,.62,3,.34,col,{});m.soft(0,.82,.1,1.3,.52,1.7,.3,'#2b3558',{});m.soft(0,1.3,.1,1.16,.1,1.4,.25,roof||col,{});for(const q of[-1,1])for(const w of[-.92,.92])m.cyl(q*.7,.32,w,.32,.24,'#1a1826',{rz:Math.PI/2,lay:1,n:14});for(const q of[-1,1])m.box(q*.5,.55,1.54,.3,.14,.04,RED,{s:0});
  const M=new THREE.Matrix4().makeRotationY(ry||0).setPosition(x,0,z);for(let i=0;i<m.p.length;i+=3){const v=V(m.p[i],m.p[i+1],m.p[i+2]).applyMatrix4(M),n=V(m.n[i],m.n[i+1],m.n[i+2]).transformDirection(M);S.p.push(v.x,v.y,v.z);S.n.push(n.x,n.y,n.z);S.c.push(m.c[i],m.c[i+1],m.c[i+2])}}
car(-2.15,8.9,.02,'#f06a86','#f890a2');car(1.55,8.75,-.03,'#8fd3d6','#b4e6e6');car(-1.6,12.2,0,'#f4efe8');car(2.15,13,-.05,'#6f56a8');
S.box(5,.35,11.9,1.6,2.5,3.2,'#ffffff');S.box(5,.35,11.9,1.64,.5,3.24,'#e23d28',{s:0});S.box(4.62,.5,13.53,.72,2.2,.05,'#e4e0ee',{s:0});S.box(5.38,.5,13.53,.72,2.2,.05,'#e4e0ee',{s:0});S.box(5,.6,13.57,.05,2,.04,'#9a97b4',{s:0}); // the back of a lorry
S.soft(-4.9,0,12.6,1.5,1.0,1.1,.12,'#f08a5a');S.soft(-4.7,1.0,12.6,1,.7,.9,.12,'#f7b79a');S.soft(-5,.0,11.3,.9,.8,.9,.1,'#5fb7b0');
// door by the car deck, and pipes
S.box(-5.25,0,7.06,1.05,2.1,.1,'#20305e',{s:0});S.box(-5.25,.05,7.12,.86,1.95,.06,'#2f7f97',{s:0});S.cyl(-5.25,1.5,7.17,.2,.05,'#dff3f6',{rx:Math.PI/2,lay:1});S.box(-4.92,.95,7.18,.05,.28,.06,'#fff',{s:0});
for(let i=0;i<5;i++)S.tube([[4+i*.4,2.6,7.25],[4+i*.4,1.6,7.3],[4+i*.4,.9-i*.08,7.35],[4.2+i*.4,.35,7.5],[6,.3+i*.03,7.5+i*.12]],.11,['#e23d28','#f3a3a0','#6fb9b4','#f4eef6','#8a7fc0'][i],{seg:24,n:9});
S.cyl(4.45,1.45,7.5,.26,.07,RED,{rx:Math.PI/2,lay:1,n:20});S.box(2.55,.4,7.06,1.5,1.3,.08,'#d9d4e6',{s:0});for(let i=0;i<4;i++)S.box(2.55,.55+i*.28,7.12,1.3,.07,.05,'#9b98b6',{s:0});
S.box(-2.6,.6,7.06,2.6,1.3,.06,'#ffd9d0',{s:0});for(let i=0;i<3;i++)S.box(-3.4+i*.8,.75,7.1,.58,1,.03,['#7fb8c9','#e8718a','#5a4a8a'][i],{s:0});

// galley
{const y=DECK[1];for(let i=0;i<6;i++)for(let k=0;k<5;k++)if((i+k)%2)plate(-5.6+i*1.0,y+.02,2.5+k*1,1,1,'#6fc3bf');
 S.box(-3.5,y,2.4,4.6,1.0,.8,'#e8eaf2');S.box(-3.5,y+1,2.4,4.7,.08,.9,'#f9fbff',{s:0});for(let i=0;i<4;i++)S.box(-5.1+i*1.08,y+.15,2.82,.95,.7,.04,'#c9cede',{s:0});
 S.lathe(-5.1,y+1.08,2.4,[[.0,0],[.34,0],[.36,.5],[.4,.52],[0,.52]],'#c4553d');S.lathe(-4.25,y+1.08,2.35,[[0,0],[.26,0],[.28,.34],[.31,.36],[0,.36]],'#dfe3ee');S.lathe(-2.4,y+1.08,2.4,[[0,0],[.4,0],[.36,.12],[.36,.3],[.05,.42],[0,.5]],'#fbf3f0');
 for(let i=0;i<5;i++)S.cyl(-1.75,y+1.08+i*.06,2.4,.3,.05,i%2?'#fff':'#cfe0ee');
 S.box(-3.5,y+2.05,2.08,4.4,.07,.07,'#8f95b2',{s:0});for(let i=0;i<6;i++){const x=-5.3+i*.72;S.box(x,y+1.62,2.12,.04,.46,.04,'#8f95b2',{s:0});S.cyl(x,y+1.55,2.14,.2+(i%3)*.05,.08,['#d2603f','#e98a68','#b94a34'][i%3],{rx:Math.PI/2,lay:1})}
 S.box(-5.7,y,4.6,.7,1.9,1.5,'#f07a6a');S.box(-5.33,y+.2,4.6,.05,1.5,1.3,'#ffb3a4',{s:0});S.cyl(-1.55,y,5.8,.42,.62,'#f4eef6');for(let i=0;i<5;i++)S.ball(-1.7+(i%3)*.17,y+.68+(i>2?.1:0),5.75+(i%2)*.14,.12,['#e23d28','#f28a4a','#7cbf6a','#c2314f','#8fd07c'][i],{n:8,m:6});}
// engine room
{const y=DECK[1],G='#7fd0b4',G2='#58ad93';for(let i=0;i<9;i++)plate(3.05,y+.02,2.3+i*.55,6,.05,'#3f5070');
 S.box(3.7,y,2.75,4.1,1.15,1.2,G);S.box(3.7,y+1.15,2.75,3.8,.16,1,G2);for(let i=0;i<5;i++){S.cyl(2.2+i*.76,y+1.3,2.75,.28,.42,'#dfe6ea');S.cyl(2.2+i*.76,y+1.72,2.75,.18,.18,RED);S.tube([[2.2+i*.76,y+1.8,2.75],[2.2+i*.76,y+2.25,2.6],[2.2+i*.76,y+2.35,2.1]],.07,'#d2603f',{n:8,seg:10})}
 S.box(3.7,y+2.3,2.1,4.2,.24,.24,'#d2603f',{s:0});S.cyl(5.55,y+.75,3.1,.62,.3,'#f4eef6',{rx:Math.PI/2,lay:1,n:28});S.cyl(5.55,y+.75,3.27,.44,.08,RED,{rx:Math.PI/2,lay:1,n:28});for(let i=0;i<4;i++){S.cyl(2.3+i*.6,y+.7,3.38,.19,.06,'#f8f4fa',{rx:Math.PI/2,lay:1});S.box(2.3+i*.6,y+.7,3.43,.03,.13,.02,RED,{s:0,rz:.5*i})}
 S.box(5.6,y,5.3,.7,.85,1.3,RED);S.box(5.6,y+.85,5.3,.76,.06,1.36,'#f7a396',{s:0});for(let i=0;i<3;i++)S.box(5.23,y+.12+i*.25,5.3,.03,.18,1.15,'#b72c1c',{s:0});S.cyl(1.55,y,5.9,.3,.55,'#4a86c4');S.cyl(1.55,y+.55,5.9,.3,.05,'#fff');}
// lounge
{const y=DECK[2];for(let i=0;i<24;i++)S.cyl(-5.85+i*.235,y,-2.72+(i%2)*.1,.15,2.75,i%2?'#d8304e':'#a81d3c',{n:9,s:.45});S.box(-3.15,y+2.55,-2.6,5.7,.3,.35,'#f3a3b0',{s:0});
 S.cyl(-3.1,y,-.9,2.15,.28,'#3b1636',{n:40});S.cyl(-3.1,y+.28,-.9,2.05,.04,'#f7b7b2',{n:40,s:0});S.cyl(-2,y+.32,-.2,.22,.04,'#1b1424');S.cyl(-2,y+.32,-.2,.03,1.95,'#e9e5f2');S.ball(-2,y+2.32,-.15,.13,'#1b1424');
 S.ball(-4.75,y+3.25,-1.7,.36,'#dfe8ff',{n:12,m:8});S.box(-4.75,y+3.55,-1.7,.03,.8,.03,'#fff',{s:0});for(const[x,z]of[[-5.35,1.2],[-1.35,1.35]]){S.cyl(x,y,z,.05,.62,'#fff');S.cyl(x,y+.62,z,.36,.05,'#fff');S.cyl(x,y+.67,z,.09,.2,'#38b5ae');S.ball(x,y+.95,z,.15,'#9ff0e6',{n:10,m:8});S.soft(x-.0,y,z+.62,.5,.42,.4,.12,'#38b5ae')}}
// the purser's office
{const y=DECK[2];S.box(3.3,y,-2.8,5.2,2.75,.16,'#a4623f',{s:.2});for(let i=0;i<7;i++)S.box(.95+i*.78,y,-2.7,.05,2.7,.05,'#7c4530',{s:0});
 for(let r=0;r<2;r++){S.box(4.6,y+1.2+r*.72,-2.55,2.2,.06,.4,'#e9c3a0',{s:0});for(let i=0;i<9;i++)S.box(3.68+i*.23,y+1.26+r*.72,-2.55,.18,.46+(i*7%3)*.05,.3,['#e23d28','#2f5f8e','#f4eef6','#38a08c','#7c2d5e','#f08a5a','#8a7fc0'][(i*3+r)%7],{s:0,rz:i==5?.14:0})}
 S.soft(3.4,y,-1.55,3.1,.95,.95,.1,'#7c4530');S.box(3.4,y+.95,-1.55,3.2,.07,1.05,'#c98660',{s:0});for(let i=0;i<4;i++)S.box(2.3,y+1.02+i*.07,-1.5,.6,.06,.44,i%2?'#fff':'#f7d6d9',{s:0,ry:.1*i});S.soft(4.3,y+1.02,-1.5,.55,.3,.5,.08,'#38a08c');S.box(4.3,y+1.3,-1.66,.32,.3,.03,'#fff',{s:0,rx:-.3});S.cyl(5.55,y,1.2,.36,.75,'#d9d4e6',{r2:.42});for(let i=0;i<5;i++)S.ball(5.45+(i%2)*.2,y+.78+i*.05,1.15+(i%3)*.1,.14,'#fff',{n:6,m:5});S.box(1.5,y,.9,.7,1.25,.6,'#b9b7cc');for(let i=0;i<3;i++)S.box(1.5,y+.12+i*.38,1.22,.58,.3,.04,'#e4e0ee',{s:0});}
// reception
{const y=DECK[3];for(let i=0;i<5;i++)for(let k=0;k<4;k++)S.cyl(-5.4+i*1.12,y+.02,-7.2+k*1.2,.4,.03,(i+k)%2?'#fbd2c8':'#e4776f',{n:20,s:0});
 S.box(-3.2,y,-7.8,5.2,2.55,.16,'#f7cfc6');for(let r=0;r<4;r++)for(let i=0;i<11;i++){S.box(-5.35+i*.33,y+1.05+r*.33,-7.68,.24,.24,.06,'#b5505c',{s:0});if((i*5+r*3)%4)S.box(-5.35+i*.33,y+1.03+r*.33,-7.62,.07,.17,.04,'#fff5ef',{s:0})}
 S.add(new THREE.CylinderGeometry(2.2,2.2,1.1,36,1,false,-1.15,2.3),'#d9566a',new THREE.Matrix4().compose(V(-3.4,y+.55,-7.9),new THREE.Quaternion(),V(1,1,.72)),.3);S.add(new THREE.CylinderGeometry(2.32,2.32,.09,36,1,false,-1.2,2.4),'#fff5ef',new THREE.Matrix4().compose(V(-3.4,y+1.13,-7.9),new THREE.Quaternion(),V(1,1,.74)),0);
 for(const x of[-4.4,-2.5]){S.soft(x,y+1.18,-6.6,.4,.16,.32,.06,'#1f2c5a');S.soft(x,y+1.32,-6.6,.5,.09,.14,.04,'#1f2c5a')}S.lathe(-1.3,y,-7.2,[[0,0],[.32,0],[.24,.4],[.36,.9],[.0,.9]],'#fff5ef');for(let i=0;i<9;i++){const a=i*.7;S.ball(-1.3+Math.cos(a)*.38,y+1.4+Math.sin(i*2.1)*.35,-7.2+Math.sin(a)*.3,.26,i%3?'#2f8f6f':'#54b08a',{n:7,m:5,sy:.7})}}
// Caroline's rooms
{const y=DECK[3];S.box(3.3,y,-7.8,5.2,2.55,.16,'#50295f');S.cyl(3.3,y+.03,-5.2,1.9,.04,'#c98fc6',{n:40,s:0});S.cyl(3.3,y+.05,-5.2,1.45,.04,'#8a5296',{n:40,s:0});for(let i=0;i<3;i++)S.box(1.6+i*1.5,y+1.05,-7.68,1.1,.95,.06,['#f7cfc6','#8fc4dc','#efe9f2'][i],{s:0});S.ball(1.85,y+1.45,-7.6,.22,RED,{sz:.2});S.box(3.1,y+1.2,-7.62,.7,.35,.04,'#28407c',{s:0});S.cyl(4.6,y+1.5,-7.62,.28,.04,'#50295f',{rx:Math.PI/2,lay:1,n:24});
 S.lathe(5.35,y,-3.7,[[0,0],[.4,0],[.44,.04],[.08,.1],[.07,.4],[.5,.5],[.62,.85],[.55,1.25],[.45,1.3],[.42,.9],[.1,.62],[0,.62]],'#ffffff',{n:26});S.box(3.6,y+.92,-7,2.6,.07,.9,'#fff',{s:0});for(const q of[-1,1])S.box(3.6+q*1.15,y,-7,.08,.92,.7,'#b9b7cc',{s:0});S.box(3.3,y+.99,-6.9,.5,.02,.35,'#f7d6d9',{s:0});S.cyl(4.5,y+.99,-7,.05,.5,'#38a08c');S.ball(4.5,y+1.55,-7,.2,'#bff5ea',{n:12,m:8,sy:.7});
 S.lathe(1.35,y,-7.1,[[0,0],[.34,0],[.42,.6],[0,.6]],'#e8a7dc');for(let i=0;i<7;i++){const a=i*.9;S.tube([[1.35,y+.6,-7.1],[1.35+Math.cos(a)*.3,y+1.6,-7.1+Math.sin(a)*.2],[1.35+Math.cos(a)*.85,y+1.7+(i%3)*.25,-7.1+Math.sin(a)*.5]],.06,i%2?'#2f8f6f':'#1f6f58',{n:5,seg:8})}}
// top: funnel, boats, mast
{const y=DECK[4];S.cyl(0,y,-12.2,2.75,6.6,RED,{n:44,sz:.76,s:.22,r2:2.6});S.cyl(0,y+5.2,-12.2,2.68,.5,'#fff5ef',{n:44,sz:.76,s:0});S.cyl(0,y+6.6,-12.2,2.72,.7,'#1b1c3a',{n:44,sz:.76,s:0});for(const q of[-1,1])S.cyl(q*.9,y+7,-12.2,.4,.9,'#33355a',{n:16});
 for(const q of[-1,1]){S.ball(q*4.7,y+1.25,-10.6,1,'#ff7a3c',{sx:.72,sy:.62,sz:1.75,n:20,m:14});S.box(q*4.7,y+1.22,-10.6,1.5,.12,3.3,'#fff',{s:0});S.soft(q*4.7,y+1.5,-10.7,1,.6,1.7,.3,'#ff9a68');for(const w of[-1,1]){S.tube([[q*5.75,y,-10.6+w*1.2],[q*5.75,y+2.4,-10.6+w*1.2],[q*4.7,y+2.75,-10.6+w*1.2]],.08,'#fff');S.box(q*4.7,y+1.7,-10.6+w*1.2,.04,1,.04,'#fff',{s:0})}
  S.ball(q*2.95,y+2.1,-14.5,.95,'#fff');S.cyl(q*2.95,y,-14.5,.5,1.4,'#e4e0ee');S.tube([[q*3.1,y,-8.9],[q*3.1,y+.9,-8.9],[q*3.1,y+1.25,-8.4]],.3,'#f4eef6',{n:12});S.cyl(q*3.1,y+1.25,-8.38,.32,.08,'#c93a5a',{rx:Math.PI/2+.4,lay:1})}
 S.cyl(0,y+6,-14.6,.16,8,'#fff',{r2:.07});S.box(0,y+10.5,-14.6,3.2,.1,.1,'#fff',{s:0});S.box(0,y+8.8,-14.5,1.7,.14,.3,'#e4e0ee',{s:0})}
const ship=new THREE.Group();scene.add(ship);const body=S.mesh(matShip2);ship.add(body);
// lamp posts
const P=new Pot();for(const k in LAMP){const l=LAMP[k];if(k==='cat'||k==='heat'){P.box(l.x,l.y+.18,l.z-.2,.1,.08,.5,'#2a2550',{s:0});continue}const b=SPOT[k].y;P.tube([[l.x,b,l.z-.35],[l.x,l.y+.3,l.z-.35],[l.x,l.y+.52,l.z-.15],[l.x,l.y+.3,l.z]],.055,'#2a2550',{n:7,seg:22})}ship.add(P.mesh());

// ---- things made of Tansy's light ----
const lampMat=new THREE.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 vC;attribute vec3 at;attribute float kk;varying float vK;varying vec3 vN;void main(){vC=(modelMatrix*vec4(at,1.)).xyz;vK=kk;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 vC;varying float vK;varying vec3 vN;varying vec3 vWP2;${HEAD.replace('varying vec3 vWP;','')}
 void main(){float a=aliveAt(vC);vec3 off=mix(vec3(.23,.20,.36),vec3(.93,.95,1.),uWhite);vec3 c=mix(off*(.75+.25*vN.y),vec3(1.,.66,.03)*(1.02+.14*vN.y),a);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`.replace('varying vec3 vWP2;','')});
const LP={p:[],n:[],a:[],k:[]};function bulb(x,y,z,r,k,q){const g=new THREE.SphereGeometry(r,q||10,q?q-3:7).toNonIndexed(),P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++){LP.p.push(P.getX(i)+x,P.getY(i)+y,P.getZ(i)+z);LP.n.push(N.getX(i),N.getY(i),N.getZ(i));LP.a.push(x,y,z);LP.k.push(k)}}
for(const k in LAMP)bulb(LAMP[k].x,LAMP[k].y,LAMP[k].z,k==='cat'||k==='heat'?.17:.36,1,16);
const glows=[];for(const k in LAMP)glows.push([LAMP[k],k==='cat'||k==='heat'?1.5:3,k]);
const wire=new Pot();function festoon(a,b,sag,n){const pts=[];for(let i=0;i<=n;i++){const t=i/n;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*sag,a[2]+(b[2]-a[2])*t])}wire.tube(pts,.022,'#2a2550',{n:4,seg:n*2});for(let i=1;i<n;i++){const q=pts[i];bulb(q[0],q[1]-.12,q[2],.115,.5,6);glows.push([V(q[0],q[1]-.12,q[2]),.78,null])}}
const MT=[0,DECK[4]+13.6,-14.6];
for(const q of[-1,1]){festoon(MT,[q*(W+.1),DECK[3]+2.6,-3.2],1.4,15);festoon([q*(W+.1),DECK[3]+2.6,-3.2],[q*(W+.1),DECK[1]+2.7,6.8],.9,12);festoon([q*(W+.1),DECK[1]+2.7,6.8],[q*(W+.1),2.9,13.9],.7,8);
  for(const[y,z]of[[DECK[3],-3.2],[DECK[1],6.8],[0,13.9]])wire.box(q*(W+.1),y,z,.09,2.75+(y?0:.2),.09,'#fff',{s:0})}
ship.add(wire.mesh());
{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(LP.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(LP.n,3));g.setAttribute('at',new THREE.Float32BufferAttribute(LP.a,3));g.setAttribute('kk',new THREE.Float32BufferAttribute(LP.k,1));ship.add(new THREE.Mesh(g,lampMat))}
// the big lamp on the funnel
U.uTalk={value:0};U.uBoost={value:1};
const big=new THREE.Mesh(new THREE.CircleGeometry(2.05,64),new THREE.ShaderMaterial({uniforms:U,transparent:true,vertexShader:`varying vec2 vU;varying vec3 vC;void main(){vU=uv*2.-1.;vC=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vU;varying vec3 vC;${HEAD.replace('varying vec3 vWP;','')} uniform float uTalk;
 void main(){float r=length(vU);float a=smoothstep(0.,.6,1.-step(.2,uDead));float th=atan(vU.y,vU.x);
  vec3 y=mix(vec3(1.,.70,.045),vec3(1.,.47,.004),smoothstep(.25,1.,r));
  float seeds=0.;for(int i=0;i<34;i++){float f=float(i)+.5;float rr=sqrt(f/34.)*.8;float t=f*2.39996+uTime*.03;vec2 q=vec2(cos(t),sin(t))*rr;seeds+=smoothstep(.062,.03,length(vU-q));}
  y=mix(y,vec3(1.,.90,.36),seeds*(.42+.5*uTalk));y*=.98+.09*sin(uTime*1.1)+.1*uTalk;vec3 off=mix(vec3(.30,.26,.42),vec3(.62,.60,.70),uWhite)-.1*seeds;
  vec3 c=mix(off,y,a);float rim=smoothstep(.9,.93,r);c=mix(c,vec3(1.,.96,.93),rim);gl_FragColor=vec4(c,smoothstep(1.,.985,r));\n#include <colorspace_fragment>\n}`}));
big.position.copy(FUN).add(V(0,0,.02));ship.add(big);
// halos
const glowG=new THREE.BufferGeometry();{const p=[],s=[],w=[];for(const[v,z]of glows){p.push(v.x,v.y,v.z);s.push(z);w.push(1)}p.push(FUN.x,FUN.y,FUN.z+.6);s.push(9);w.push(.3);glowG.setAttribute('position',new THREE.Float32BufferAttribute(p,3));glowG.setAttribute('size',new THREE.Float32BufferAttribute(s,1));glowG.setAttribute('w',new THREE.Float32BufferAttribute(w,1))}
U.uPx={value:1};const glow=new THREE.Points(glowG,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute float size,w;uniform float uPx;varying float vA;varying vec3 vWP;${HEAD.replace('varying vec3 vWP;','')} void main(){vec4 m=modelViewMatrix*vec4(position,1.);vA=aliveAt((modelMatrix*vec4(position,1.)).xyz)*w;if(size>10.)vA*=1.-step(.2,uDead);gl_PointSize=size*uPx/-m.z;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying float vA;uniform float uLampK;void main(){float r=length(gl_PointCoord*2.-1.);float g=exp(-r*r*5.5)*(1.-smoothstep(.55,1.,r));gl_FragColor=vec4(vec3(1.,.74,.34)*g*vA*.8*mix(.3,1.,min(1.,uLampK)),1.);}`}));glow.frustumCulled=false;ship.add(glow);

// name on the stern
{const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');x.fillStyle=HULL;x.fillRect(0,0,1024,128);x.fillStyle='#fff5ef';x.font='800 92px "Schibsted Grotesk",Helvetica,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';try{x.letterSpacing='22px'}catch(e){}x.fillText('SOLVEIG',512,70);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(7,.875),patch(new THREE.MeshLambertMaterial({map:t})));m.position.set(0,-2.2,14.5);ship.add(m)}

// ---- sky and sea ----
const SKY={uZen:{value:C('#2b2a6b')},uMid:{value:C('#7a5fa8')},uHor:{value:C('#f0a0a0')},uSeaD:{value:C('#123a4a')},uSun:{value:V(0,.02,-1)},uSunK:{value:0},uStars:{value:1},uTime:U.uTime,uNear:{value:0},uWake:{value:1}};
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const SKYF=`uniform vec3 uZen,uMid,uHor,uSun;uniform float uSunK;vec3 skyc(vec3 d){float y=max(0.,d.y);vec3 c=mix(uHor,uMid,smoothstep(0.,.17,y));c=mix(c,uZen,smoothstep(.12,.62,y));float s=max(0.,dot(d,normalize(uSun)));c+=vec3(1.,.55,.3)*pow(s,9.)*.3*uSunK;c+=vec3(1.,.8,.55)*pow(s,140.)*.55*uSunK;return c;}`;
const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,20),new THREE.ShaderMaterial({uniforms:SKY,side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 vD;uniform float uStars,uTime,uNear;${SKYF}${NOISE}
 void main(){vec3 d=normalize(vD);vec3 c=skyc(d);float az=atan(d.x,-d.z);
  float cl=vn(vec2(az*3.+uTime*.003,d.y*34.))*.6+vn(vec2(az*9.,d.y*90.+2.))*.4;float band=smoothstep(.5,.78,cl)*smoothstep(.01,.07,d.y)*(1.-smoothstep(.22,.5,d.y));c=mix(c,mix(uMid,uHor,.65)+vec3(.09,.05,.04)*uSunK,band*.7);
  vec2 g=vec2(az*70.,d.y*70.);float st=h21(floor(g));vec2 f=fract(g)-.5;c+=vec3(1.,.95,1.)*step(.965,st)*smoothstep(.16,.02,length(f))*uStars*smoothstep(.16,.5,d.y);
  float sd=dot(d,normalize(uSun));c=mix(c,vec3(1.,.93,.80),smoothstep(.99955,.9997,sd)*min(1.,uSunK*1.6));
  // land ahead, growing
  float sc=mix(4.5,1.,uNear),hh=(vn(vec2(az*7.*sc+3.,1.))*.6+vn(vec2(az*19.*sc,4.))*.3+vn(vec2(az*60.*sc,9.))*.1)*mix(.012,.058,uNear);float wide=smoothstep(mix(.16,1.6,uNear),mix(.04,.8,uNear),abs(az));hh*=wide*wide;
  float land=smoothstep(hh,hh-.0016,d.y);vec3 lc=mix(uZen*.75+uMid*.1,uMid*.62,.45);lc=mix(lc,uHor,.22);c=mix(c,lc,land*step(0.0006,hh));
  vec2 q=vec2(az*mix(420.,150.,uNear),d.y*mix(420.,150.,uNear));float l=h21(floor(q)+7.);vec2 e=fract(q)-.5;float near=smoothstep(hh*.62,hh*.1,d.y)*step(0.,d.y)*wide;c+=mix(vec3(1.,.72,.72),vec3(.85,.93,1.),h21(floor(q)+3.))*step(.8,l)*smoothstep(.32,.05,length(e))*near*mix(1.1,.35,uSunK);
  gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`}));scene.add(sky);
const sea=new THREE.Mesh(new THREE.PlaneGeometry(1700,1700),new THREE.ShaderMaterial({uniforms:SKY,vertexShader:`varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vP;uniform vec3 uSeaD;uniform float uTime,uWake;${SKYF}${NOISE}
 void main(){vec3 v=vP-cameraPosition;float dist=length(v);v/=dist;vec2 p=vP.xz;p.y-=uTime*3.2*uWake;float t=uTime;
  float e=.35;float fade=1./(1.+dist*.012);
  #define H(q) (vn(q*.16+vec2(t*.10,t*.05))*2.2+vn(q*.43-vec2(t*.21,t*.1))*.85+vn(q*1.25+vec2(t*.3,-t*.4))*.30+vn((q.yx+q*.6)*2.7+vec2(-t*.5,t*.6))*.10)
  float h0=H(p),hx=H(p+vec2(e,0.)),hz=H(p+vec2(0.,e));vec3 n=normalize(vec3((h0-hx)/e*.21*fade,1.,(h0-hz)/e*.21*fade));
  vec3 r=reflect(v,n);r.y=max(0.,r.y)*.40+.01;r=normalize(r);float F=.05+.95*pow(1.-max(.0,dot(-v,n)),3.);vec3 c=mix(uSeaD*(.62+.24*h0),skyc(r),clamp(F*.95+.10,0.,.9));c+=uHor*.10*smoothstep(2.05,2.5,h0)*fade;
  float ax=abs(vP.x);float back=vP.z-14.;float w1=1.-smoothstep(4.2+back*.05,7.5+back*.13,ax);mat2 R=mat2(.80,.60,-.60,.80);vec2 q=R*vec2(p.x,p.y*.55);float foam=vn(q*1.1)*.45+vn(R*q*2.3+4.)*.33+vn(R*R*q*4.9)*.22;
  float wk=step(0.,back)*w1*smoothstep(130.,0.,back);float edge=step(0.,back)*exp(-pow((ax-6.4-back*.30)/(.7+back*.055),2.))*smoothstep(110.,0.,back);
  float along=(1.-step(0.,back))*exp(-max(0.,ax-6.3)*1.25)*smoothstep(-34.,-8.,vP.z);float bow=(1.-step(0.,back))*exp(-pow((ax-7.6-(vP.z+18.)*.18)/1.1,2.))*smoothstep(-26.,-14.,vP.z)*.8;
  float fo=(wk*.95+edge*.7)*smoothstep(.36,.72,foam+wk*.16)+(along*1.1+bow)*smoothstep(.42,.7,foam+along*.2);c=mix(c,mix(uHor,vec3(.93,.94,1.),.55)*(.62+.38*uSunK+.16),clamp(fo,0.,1.)*.86*uWake);
  float haze=smoothstep(120.,820.,dist);c=mix(c,skyc(vec3(v.x,.004,v.z)),haze*.8);
  gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`}));sea.rotation.x=-Math.PI/2;sea.position.y=-3.1;scene.add(sea);

// ---- daylight ----
const hemi=new THREE.HemisphereLight('#a79be0','#3a4a78',1.2);scene.add(hemi);
const sun=new THREE.DirectionalLight('#ffb48a',0);sun.position.set(18,14,-30);sun.target.position.set(0,5,0);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const sc=sun.shadow.camera;sc.left=-20;sc.right=20;sc.top=22;sc.bottom=-18;sc.near=1;sc.far=90;sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight('#c9b8ff',.7);fill.position.set(-6,16,26);scene.add(fill);
// hour -> colours. Hours run 2 to 6 on the last night; 7 is full morning.
const KEY=[[2,'#2a2b70','#7d5ea9','#f29b9f','#0f3b4b','#9d92dc','#34406f',1.15,'#ffb48a',0,1,.55,1],[3.6,'#33409a','#a873b8','#ffab98','#124c5a','#a99ee2','#3a4a78',1.25,'#ffb48a',0,.7,.6,1],[4.8,'#5a7ccb','#eba0bd','#ffc6a0','#1c6a74','#c6b4ea','#4d5e88',1.55,'#ff9c78',.9,.15,.85,.9],[5.6,'#6fa5e0','#ffc0c0','#ffe0b8','#2a8a90','#d9cdf3','#6a7898',1.75,'#ffb487',2.3,0,1,.66],[6.2,'#74b6ea','#ffdccb','#fff0d6','#2f9a9e','#e6ecfb','#8290a6',1.95,'#ffd0a4',3.0,0,1,.5],[8,'#6ab4ec','#cfe6f2','#f4f4ec','#2aa0a6','#eef3ff','#93a2b4',2.1,'#fff0dc',3.0,0,.9,.4]];
const a1=C(0),b1=C(0);function hour(h){let i=0;while(i<KEY.length-2&&KEY[i+1][0]<h)i++;const A=KEY[i],B=KEY[i+1],t=Math.max(0,Math.min(1,(h-A[0])/(B[0]-A[0])));const m=(k,o)=>o.lerpColors(a1.set(A[k]),b1.set(B[k]),t),f=k=>A[k]+(B[k]-A[k])*t;
  m(1,SKY.uZen.value);m(2,SKY.uMid.value);m(3,SKY.uHor.value);m(4,SKY.uSeaD.value);m(5,hemi.color);m(6,hemi.groundColor);hemi.intensity=f(7);m(8,sun.color);sun.intensity=f(9);SKY.uStars.value=f(10);U.uLampK.value=f(12);fill.intensity=.5+.25*(1-f(12));
  const e=Math.max(-.08,(h-4.7)*.13);SKY.uSunK.value=Math.max(0,Math.min(1,(h-4.1)/1.5));SKY.uSun.value.set(.42,e,-1);sun.position.set(20,Math.max(4,6+(h-4.6)*7),-26);return f(9)>0}
const beam=new THREE.Mesh(new THREE.ConeGeometry(1.75,4.4,40,1,true),new THREE.ShaderMaterial({uniforms:{k:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:`varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,fragmentShader:`varying vec2 vU;varying vec3 vN,vV;uniform float k;void main(){float e=pow(abs(dot(normalize(vN),normalize(vV))),1.6);gl_FragColor=vec4(vec3(1.,.78,.25)*k*e*(.2+.95*vU.y),1.);}`}));beam.visible=false;ship.add(beam);
return{scene,ship,beam,glowW:glowG.attributes.size,U,SKY,SPOT,LAMP,LK,DECK,DZ,FUN,big,glow,hour,patch,sun,W};
};
