// People: stop-motion puppets built from the sculpted parts. Poses step at twelve a second, like film shot by hand.
window.makePuppetry=function(THREE,skinShader){
const V3=THREE.Vector3,Q=THREE.Quaternion,U=.178;
const bytes=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer};
const cache={};
function geo(d,key){if(cache[key])return cache[key];const g=new THREE.BufferGeometry(),p=new Int16Array(bytes(d.p)),c=new Uint8Array(bytes(d.c)),n=d.n,co=new Uint8Array(n*3),m=new Uint8Array(n),P=new Float32Array(n*3);
  for(let i=0;i<n;i++){co[i*3]=c[i*4];co[i*3+1]=c[i*4+1];co[i*3+2]=c[i*4+2];m[i]=c[i*4+3]/40;P[i*3]=p[i*3]*d.s;P[i*3+1]=p[i*3+1]*d.s;P[i*3+2]=p[i*3+2]*d.s}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));
  g.setAttribute('color',new THREE.BufferAttribute(co,3,true));g.setAttribute('aMat',new THREE.BufferAttribute(m,1));
  g.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(bytes(d.i)):new Uint32Array(bytes(d.i)),1));g.computeVertexNormals();return cache[key]=g}
let SELF=null;const wool=(tint='#ffffff',rough=.82)=>{const m=new THREE.MeshStandardMaterial({color:tint,vertexColors:true,roughness:rough,metalness:0});m.userData.self=SELF;skinShader(m,'puppet');return m};
const plain=(c,o={})=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.5,...o});m.userData.self=SELF;skinShader(m,'plain');return m};
const LOOK={
 bernie:{skin:'#e9b796',sleeve:'#1f7a74',legs:'#454a63',boots:'#f2c14e',glove:'#b3304a',eye:'#4d7f95',lid:'#d99f86',lip:'#b3283a',h:1,glasses:'#c22f4c'},
 visitor:{head:'bernie',skin:'#e9b796',sleeve:'#a3245c',legs:'#4a3550',boots:'#7a2f22',glove:'#f7c948',eye:'#4d7f95',lid:'#d99f86',lip:'#b3283a',h:1,glasses:'#c22f4c'},
 tomasz:{skin:'#dfae8e',sleeve:'#36507a',legs:'#5b5145',boots:'#4a3a30',eye:'#5e7b4c',lid:'#cf9a80',lip:'#a8574e',h:1.12},
 joon:{skin:'#e4b48c',sleeve:'#27476a',legs:'#1f2f44',boots:'#22252b',eye:'#3a2a20',lid:'#d29f78',lip:'#a8574e',h:1.02,glasses:'#6d7076'},
 adeyemi:{skin:'#6b3f2a',sleeve:'#4b1f6b',legs:'#2b1a3a',boots:'#6a2c91',eye:'#2e1a12',lid:'#7d3f55',lip:'#8e2342',h:1.06},
 kit:{skin:'#f0c4a6',sleeve:'#f3ead6',legs:'#33507a',boots:'#d43d51',eye:'#4f8a6a',lid:'#e3ad8e',lip:'#c0685e',h:1.1},
 amina:{skin:'#a86f4c',sleeve:'#27476a',legs:'#1f2f44',boots:'#22252b',eye:'#2e1a12',lid:'#935c3e',lip:'#a63c4c',h:1.06}};
function eyeGeo(col){const g=new THREE.SphereGeometry(.168*U,28,20);g.rotateX(Math.PI/2);const p=g.attributes.position,c=new Float32Array(p.count*3),i=new THREE.Color(col).convertLinearToSRGB(),v=new V3();
  // colours are kept in screen space; the shader turns them linear
  for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k).normalize();const a=Math.acos(v.z);let q=a<.235?[.05,.04,.05]:a<.5?[i.r,i.g,i.b].map(x=>x*(a>.44?.6:1)):[.97,.95,.92];c.set(q,k*3)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('aMat',new THREE.BufferAttribute(new Uint8Array(p.count).fill(5),1));return g}
const lidGeo=new THREE.SphereGeometry(.183*U,22,10,0,Math.PI*2,0,Math.PI/2);
const S=(x,y,z)=>new V3(x*U,y*U,z*U);
const D=new V3(0,-1,0),tmp=new V3(),X=new V3(),Y=new V3(),Z=new V3(),M=new THREE.Matrix4();
function aim(obj,dir,palm){Y.copy(dir).multiplyScalar(-1).normalize();Z.copy(palm).addScaledVector(Y,-palm.dot(Y));if(Z.lengthSq()<1e-5)Z.set(0,0,1).addScaledVector(Y,-Y.z);Z.normalize();X.crossVectors(Y,Z);M.makeBasis(X,Y,Z);obj.quaternion.setFromRotationMatrix(M)}
class Puppet{constructor(name){const P=window.PUPPETS,L=LOOK[name],me=P[name];this.name=name;SELF=this.self={value:-1};this.L=L;const g=this.g=new THREE.Group(),mesh=(d,k,mat,par)=>{const m=new THREE.Mesh(geo(d,k),mat);m.castShadow=m.receiveShadow=true;par.add(m);return m};
  this.scale=L.h;g.scale.setScalar(L.h);this.hips=new THREE.Group();this.hipY=.735;this.hips.position.y=this.hipY;g.add(this.hips);
  mesh(me.body,name+'b',wool(),this.hips);this.head=new THREE.Group();this.head.position.set(0,.635,.005);this.hips.add(this.head);mesh(P[L.head||name].head,(L.head||name)+'h',wool('#fff',.62),this.head);
  const sl=wool(L.sleeve),sk=wool(L.glove||L.skin,L.glove?.85:.6),lg=wool(L.legs),bt=wool(L.boots,.35);
  this.arms=[-1,1].map(s=>{const sh=new THREE.Group();sh.position.set(s*.178,.39,-.005);this.hips.add(sh);const up=mesh(P.arm,'arm',sl,sh),fo=new THREE.Group();sh.add(fo);mesh(P.fore,'fore',sl,fo);const ha=new THREE.Group();ha.position.y=-.212;ha.scale.set(s*1.12,1.12,1.12);const hands={};for(const k of['open','fist','pinch']){hands[k]=mesh(P['hand_'+k],'hand'+k,sk,ha);hands[k].visible=k==='open'}fo.add(ha);return{s,sh,up,fo,ha,hands,t:new V3(s*.24,-.02,.08),palm:new V3(-s,0,.2)}});
  this.legs=[-1,1].map(s=>{const hp=new THREE.Group();hp.position.set(s*.085,-.02,0);this.hips.add(hp);mesh(P.thigh,'thigh',lg,hp);const kn=new THREE.Group();kn.position.y=-.33;hp.add(kn);mesh(P.shin,'shin',lg,kn);const an=new THREE.Group();an.position.y=-.25;kn.add(an);mesh(P.boot,'boot',bt,an);return{s,hp,kn,an}});
  // face
  const eg=eyeGeo(L.eye),em=wool('#fff',.12),lm=plain(L.lid,{roughness:.6});this.eyes=[-1,1].map(s=>{const e=new THREE.Group();e.position.copy(S(s*.285,.0,.575));const b=new THREE.Mesh(eg,em);e.add(b);const gl=new THREE.Mesh(new THREE.SphereGeometry(.022*U,8,6),new THREE.MeshBasicMaterial({color:'#fff'}));gl.position.copy(S(.045,.055,.158));e.add(gl);const lid=new THREE.Mesh(lidGeo,lm);e.add(lid);const lo=new THREE.Mesh(lidGeo,lm);lo.rotation.x=Math.PI+.8;e.add(lo);this.head.add(e);return{s,e,b,lid,lo}});
  const lip=plain(L.lip,{roughness:.45}),mo=this.mouth=new THREE.Group();mo.position.copy(S(0,-.545,.775));this.head.add(mo);
  this.shut=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([S(-.2,.045,-.075),S(-.1,-.005,0),S(0,-.012,.018),S(.1,-.005,0),S(.2,.045,-.075)]),20,.017*U,6),lip);mo.add(this.shut);
  const o=this.open=new THREE.Group();mo.add(o);const hole=new THREE.Mesh(new THREE.SphereGeometry(.125*U,20,12),plain('#3a0f16',{roughness:.9}));hole.scale.set(1,.72,.34);o.add(hole);const te=new THREE.Mesh(new THREE.SphereGeometry(.1*U,16,8,0,Math.PI*2,0,Math.PI/2),plain('#f6f0e4'));te.scale.set(.95,.5,.42);te.position.copy(S(0,.032,.012));o.add(te);const tg=new THREE.Mesh(new THREE.SphereGeometry(.07*U,12,8),plain('#c4525c'));tg.scale.set(1,.45,.5);tg.position.copy(S(0,-.05,.012));o.add(tg);const ring=new THREE.Mesh(new THREE.TorusGeometry(.122*U,.024*U,8,26),lip);ring.scale.set(1.04,.74,1);ring.position.copy(S(0,0,.012));o.add(ring);o.visible=false;
  if(L.glasses){const gm=plain(L.glasses,{roughness:.25,metalness:.1}),G=new THREE.Group();for(const s of[-1,1]){const t=new THREE.Mesh(new THREE.TorusGeometry(.225*U,.021*U,8,36),gm);t.position.copy(S(s*.29,-.01,.83));t.rotation.y=s*.16;G.add(t);const a=new THREE.Mesh(new THREE.CylinderGeometry(.014*U,.014*U,.82*U,6),gm);a.rotation.x=Math.PI/2;a.rotation.z=-s*.2;a.position.copy(S(s*.66,.03,.42));G.add(a)}const br=new THREE.Mesh(new THREE.TorusGeometry(.07*U,.018*U,6,14,Math.PI),gm);br.position.copy(S(0,.0,.88));G.add(br);this.head.add(G);this.glasses=G}
  const bern=name==='bernie'||name==='visitor';if(bern){const pc=new THREE.Mesh(new THREE.CylinderGeometry(.035*U,.035*U,1.15*U,6),plain('#f2b632'));pc.rotation.z=1.05;pc.rotation.y=.4;pc.position.copy(S(.05,1.24,-.22));this.head.add(pc);const er=new THREE.Mesh(new THREE.ConeGeometry(.045*U,.13*U,6),plain('#f6d9b0'));er.position.y=.64*U;pc.add(er);
    for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.06*U,12,10),plain('#f2c14e',{metalness:.5,roughness:.3}));e.position.copy(S(s*.86,-.33,-.02));this.head.add(e)}}
    if(name==='bernie'){const lan=new THREE.CatmullRomCurve3([[-.07,.46,.03],[-.055,.36,.125],[-.02,.24,.185],[0,.17,.205],[.02,.24,.185],[.055,.36,.125],[.07,.46,.03]].map(a=>new V3(...a)));this.hips.add(new THREE.Mesh(new THREE.TubeGeometry(lan,30,.006,5),plain('#f4efe2')));
    const keys=this.keys=new THREE.Group();keys.position.set(0,.165,.212);const km=[plain('#d9b45a',{metalness:.7,roughness:.3}),plain('#b9bec4',{metalness:.7,roughness:.3})];for(let i=0;i<9;i++){const k=new THREE.Group(),m=km[i%2],a=new THREE.Mesh(new THREE.TorusGeometry(.013,.005,6,12),m),b=new THREE.Mesh(new THREE.BoxGeometry(.007,.045,.004),m);a.position.y=-.02;b.position.y=-.055;k.add(a,b);k.rotation.z=(i-4)*.17;k.rotation.x=-.12+(i%3)*.05;keys.add(k)}this.hips.add(keys)}
  this.gaze=new V3(0,0,1);this.pose={};this.blinkAt=1;this.talk=0;this.walk=0;this.phase=0;this.lean=0;this.twist=0;this.bend=0;this.brow=0;this.sleep=0;this.last=-1;this.w0=new V3();SELF=null;g.traverse(o=>o.frustumCulled=true)}
 hand(i,x,y,z,kind='open',palm){const a=this.arms[i];a.t.set(x,y,z);if(palm)a.palm.set(...palm);else a.palm.set(-a.s,0,.25);for(const k in a.hands)a.hands[k].visible=k===kind}
 rest(){this.hand(0,-.25,-.06,.06);this.hand(1,.25,-.06,.06);this.lean=this.twist=this.bend=0}
 // look: a world point. t in seconds.
 update(t,look){const T=Math.floor(t*12)/12;if(T===this.last)return;const dt=T-this.last;this.last=T;const h=this.hips;const s=Math.sin(this.phase),sw=this.walk;
  h.position.y=this.hipY-Math.abs(s)*.012*sw-this.bend*.12+Math.sin(T*1.7)*.0025;h.rotation.set(this.lean+sw*.05,this.twist+s*.09*sw,Math.cos(this.phase)*.035*sw+Math.sin(T*.6)*.008);
  for(const L of this.legs){const p=this.phase+(L.s>0?0:Math.PI),a=Math.sin(p)*.5*sw,k=(Math.max(0,Math.cos(p))*.75)*sw;const b=Math.acos(Math.min(1,1-this.bend*.12/.58));L.hp.rotation.x=-a-b-this.lean*.96;L.kn.rotation.x=k+b*2;L.an.rotation.x=a*.6-k*.45-b;L.hp.rotation.z=L.s*.03}
  for(const A of this.arms){const S0=A.sh.position,t0=tmp.copy(A.t);if(sw>.01){const q=Math.sin(this.phase+(A.s>0?Math.PI:0))*sw;t0.z+=q*.13;t0.y+=Math.abs(q)*.03}
   const d=t0.sub(S0),a=.235,b=.285;let l=d.length();const mx=a+b-.004;if(l>mx){d.multiplyScalar(mx/l);l=mx}if(l<.12){d.multiplyScalar(.12/l);l=.12}const dir=d.clone().divideScalar(l),ca=(a*a+l*l-b*b)/(2*a*l),h2=a*Math.sqrt(Math.max(0,1-ca*ca));const pole=new V3(A.s*.45,-.75,-.55);pole.addScaledVector(dir,-pole.dot(dir)).normalize();const el=dir.clone().multiplyScalar(ca*a).addScaledVector(pole,h2);aim(A.up,el,new V3(0,0,1));A.fo.position.copy(el);const f=d.clone().sub(el);aim(A.fo,f,A.palm)}
  // head follows the eyes, a little behind
  if(look){tmp.copy(look);h.updateWorldMatrix(true,false);const l=h.worldToLocal(tmp).sub(this.head.position);const yaw=Math.atan2(l.x,l.z),pit=Math.atan2(l.y,Math.hypot(l.x,l.z));const Yh=Math.max(-1.1,Math.min(1.1,yaw)),Ph=Math.max(-.6,Math.min(.6,pit));this.head.rotation.y+=(Yh*.8-this.head.rotation.y)*.45;this.head.rotation.x+=(-Ph*.75-this.head.rotation.x)*.45;this.head.rotation.z=Math.sin(T*.9)*.02+(this.tilt||0)+(this.talk?Math.sin(T*5.1)*.03:0);if(this.talk)this.head.rotation.x+=Math.sin(T*7.3)*.02;
   for(const e of this.eyes){e.e.children[0].rotation.y=Math.max(-.5,Math.min(.5,yaw-this.head.rotation.y));e.e.children[0].rotation.x=Math.max(-.35,Math.min(.35,-(pit+this.head.rotation.x)));e.e.children[1].position.copy(S(.045+e.e.children[0].rotation.y*.12,.055-e.e.children[0].rotation.x*.12,.158))}}
  if(T>this.blinkAt+.17)this.blinkAt=T+1.6+Math.random()*3;const bl=this.sleep||T>=this.blinkAt?1:0;for(const e of this.eyes){e.lid.rotation.x=bl?.78:-.5+(this.squint||0)*.4;}
  // replacement mouths
  const m=this.talk?[0,.55,1,.35,.8,.2,1.15,.6][Math.floor(T*9+Math.sin(T*3.1)*2&7)]:(this.gape||0);this.shut.visible=m<.1;this.open.visible=m>=.1;this.open.scale.set(1.15-m*.25,.35+m*.75,1)}
}
return{Puppet,plain,wool,LOOK}};
