// Turns the sculpted meshes in people.js into jointed people who breathe, blink, look, talk and work.
window.makeRig=function(THREE){
 const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const uni={uDay:{value:new THREE.Color(1,1,1)}};
 const paint=new THREE.MeshStandardMaterial({roughness:.72,metalness:0});
 function patch(m,talk){m.onBeforeCompile=s=>{
  if(talk)s.uniforms.uTalk=talk;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 paint;varying vec4 vPaint;varying vec3 vObj;'+(talk?'uniform float uTalk;':''))
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvPaint=paint;vObj=position;'+(talk?`
    float jw=smoothstep(-.525,-.56,position.y)*smoothstep(-.25,.45,position.z)*smoothstep(-1.5,-1.0,position.y);
    transformed.y-=jw*uTalk*.085;transformed.z-=jw*uTalk*.05;
    float up=smoothstep(-.56,-.53,position.y)*smoothstep(-.36,-.46,position.y)*smoothstep(.5,.8,position.z);transformed.y+=up*uTalk*.018;`:''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vPaint;varying vec3 vObj;float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}')
   .replace('#include <color_fragment>',`vec3 pc=pow(vPaint.rgb,vec3(2.2));float ao=vPaint.a;
    pc*=.93+.14*n3(vObj*38.)*n3(vObj*9.)*2.;
    diffuseColor.rgb=pc*mix(vec3(.52,.27,.30),vec3(1.),smoothstep(.12,.95,ao));`);
 };m.customProgramCacheKey=()=>talk?'t':'n';return m}
 patch(paint);
 const b64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
 function geo(d){const n=d.n,raw=b64(d.v),pos16=new Uint16Array(raw.buffer,0,n*3),pos=new Float32Array(n*3);
  for(let i=0;i<n*3;i++)pos[i]=pos16[i]/65535*d.s+d.lo[i%3];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(raw.buffer.slice(n*6,n*9)),3,true));
  g.setAttribute('paint',new THREE.BufferAttribute(raw.slice(n*9,n*13),4,true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(b64(d.i).buffer),1));return g}
 // eye
 function eyeTex(iris){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#f3ece2';x.fillRect(0,0,256,128);
  const g=x.createLinearGradient(0,30,0,64);g.addColorStop(0,'rgba(90,50,50,.35)');g.addColorStop(1,'rgba(90,50,50,0)');x.fillStyle=g;x.fillRect(0,0,256,128);
  const X=64,Y=64;x.save();x.translate(X,Y);const R=19;
  x.fillStyle='#1c1210';x.beginPath();x.ellipse(0,0,R,R,0,0,7);x.fill();
  for(let i=0;i<60;i++){const a=i/60*6.283;x.strokeStyle=i%3?iris[0]:iris[1];x.lineWidth=1.6;x.beginPath();x.moveTo(Math.cos(a)*7,Math.sin(a)*7);x.lineTo(Math.cos(a)*(R-2),Math.sin(a)*(R-2));x.stroke()}
  x.fillStyle='#0b0708';x.beginPath();x.arc(0,0,8.5,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(-6,-7,4.4,0,7);x.fill();x.fillStyle='rgba(255,255,255,.6)';x.beginPath();x.arc(6,6,2,0,7);x.fill();x.restore();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
 const IR={ines:['#6d7f57','#a9a56b'],tomasz:['#5b86a8','#9cc0d4'],wen:['#4a2c1c','#7a4a2c'],dario:['#5a3a1c','#93642f'],bea:['#3a2216','#6b4226']};
 const SH={ines:.56,tomasz:.72,wen:.52,dario:.66,bea:.64};
 const eyeG=new THREE.SphereGeometry(1,28,20),lidT=new THREE.SphereGeometry(1,28,10,0,Math.PI*2,0,Math.PI/2),lidB=new THREE.SphereGeometry(1,28,8,0,Math.PI*2,Math.PI/2,Math.PI/2);
 const cache={};
 function person(id){
  const D=window.PEOPLE[id],G=cache[id]||(cache[id]={});
  const root=new THREE.Group(),talk={value:0},headMat=patch(new THREE.MeshStandardMaterial({roughness:.66}),talk);
  const meshes=[];
  const mk=(n,mat=paint)=>{G[n]=G[n]||{lo:geo(D[n].lo)};const m=new THREE.Mesh(G[n].lo,mat);m.castShadow=m.receiveShadow=true;m.userData.part=n;meshes.push(m);return m};
  const hips=new THREE.Group();root.add(hips);
  const torso=new THREE.Group();hips.add(torso);torso.add(mk('torso'));
  const neck=new THREE.Group();neck.position.set(0,1.56,-.02);torso.add(neck);
  const headG=new THREE.Group();headG.scale.setScalar(.45);headG.position.set(0,.50,.07);neck.add(headG);headG.add(mk('head',headMat));
  const skin=new THREE.Color(D.skin),lidM=new THREE.MeshStandardMaterial({color:skin.clone().multiply(new THREE.Color(.86,.68,.66)),roughness:.7}),eyeM=new THREE.MeshStandardMaterial({map:eyeTex(IR[id]),roughness:.18});
  const eyes=[];for(const s of[-1,1]){const g=new THREE.Group();g.position.set(s*D.eye.x,D.eye.y,D.eye.z);const e=new THREE.Mesh(eyeG,eyeM);e.scale.setScalar(D.eye.r);const u=new THREE.Mesh(lidT,lidM),b=new THREE.Mesh(lidB,lidM);u.scale.setScalar(D.eye.r*1.12);b.scale.setScalar(D.eye.r*1.10);const eg=new THREE.Group();eg.add(e);g.add(eg,u,b);headG.add(g);eyes.push({g:eg,u,b})}
  if(id==='ines'){const m=new THREE.MeshStandardMaterial({color:0xc02f2a,roughness:.35});const gl=new THREE.Group();for(const s of[-1,1]){const r=new THREE.Mesh(new THREE.TorusGeometry(.235,.024,8,30),m);r.scale.set(1.08,.86,1);r.position.set(s*.31,-.005,.985);r.rotation.y=s*.16;gl.add(r);const A=V(s*.55,.02,.93),B=V(s*.80,.08,.02),a=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,A.distanceTo(B),6),m);a.position.copy(A).add(B).multiplyScalar(.5);a.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());gl.add(a)}const b=new THREE.Mesh(new THREE.TorusGeometry(.07,.022,6,12,Math.PI),m);b.position.set(0,.0,1.02);gl.add(b);headG.add(gl)}
  const arms=[];for(const s of[-1,1]){const u=new THREE.Group(),f=new THREE.Group();u.position.set(s*(SH[id]-.03),1.30,-.02);const um=mk('upper'),fm=mk('fore');if(s<0){um.scale.x=-1;fm.scale.x=-1}u.add(um);f.position.y=-.72;u.add(f);f.add(fm);torso.add(u);arms.push({u,f,s,t:V(s*.4,.5,.8),cur:V(s*.4,.5,.8),tw:0,curTw:0})}
  const sit=mk('sit');hips.add(sit);
  const legs=[];for(const s of[-1,1]){const g=new THREE.Group();g.position.set(s*.2,.02,0);const m=mk('leg');if(s<0)m.scale.x=-1;g.add(m);g.visible=false;hips.add(g);legs.push(g)}
  const p={id,root,hips,torso,neck,headG,eyes,arms,sit,legs,talk,meshes,seed:id.length*3.7+id.charCodeAt(0),
   look:V(0,0,0),lookOn:0,lid:.15,lean:0,yaw:0,pitch:0,hy:0,hp:0,hr:0,roll:0,blink:0,nextBlink:1,talking:0,standing:0,walk:0,bob:0,ey:0,ep:0,hiRes:false};
  p.setHi=on=>{if(on===p.hiRes)return;p.hiRes=on;for(const m of meshes){const n=m.userData.part;if(on&&!G[n].hi)G[n].hi=geo(D[n].hi);m.geometry=on?G[n].hi:G[n].lo}};
  return p}
 // two-bone reach
 const a=V(),b=V(),pole=V(),q=new THREE.Quaternion(),dn=V(0,-1,0),mat=new THREE.Matrix4(),X=V(),Y=V(),Z=V();
 function reach(arm){const L1=.72,L2=.66;a.copy(arm.cur).sub(arm.u.position);let d=Math.min(a.length(),L1+L2-.01);a.normalize();
  pole.set(arm.s*(.75+(arm.out||0)),-.75,-.55).normalize();const c=(L1*L1+d*d-L2*L2)/(2*L1*d),ang=Math.acos(Math.max(-1,Math.min(1,c)));
  pole.addScaledVector(a,-pole.dot(a)).normalize();const dir=b.copy(a).multiplyScalar(Math.cos(ang)).addScaledVector(pole,Math.sin(ang)).normalize();
  Y.copy(dir).negate();Z.copy(pole).negate();Z.addScaledVector(Y,-Z.dot(Y)).normalize();X.crossVectors(Y,Z);mat.makeBasis(X,Y,Z);arm.u.quaternion.setFromRotationMatrix(mat);
  const elbow=dir.clone().multiplyScalar(L1),h=a.clone().multiplyScalar(d).sub(elbow).normalize();q.copy(arm.u.quaternion).invert();h.applyQuaternion(q);arm.f.quaternion.setFromUnitVectors(dn,h);arm.f.rotateY(arm.curTw)}
 // moods: how the body sits
 const POSE={
  type:(p,t)=>{p.lean=.10;const k=Math.sin(t*9+p.seed)*.5+.5,j=Math.sin(t*7.3+p.seed*2)*.5+.5;H(p,0,-.24,.60+k*.05,1.02,0);H(p,1,.24,.60+j*.05,1.02,0);p.gaze=[0,-.42];p.lid=.32},
  write:(p,t)=>{p.lean=.20;H(p,0,-.42,.56,.88,0);H(p,1,.16+Math.sin(t*5)*.05,.56,.95+Math.cos(t*3)*.03,.5);p.gaze=[.05,-.62];p.lid=.34},
  phone:(p,t)=>{p.lean=.02;H(p,0,-.40,.56,.82,0);H(p,1,.40,1.62,.30,1.2);p.arms[1].out=-.45;p.gaze=[.30+Math.sin(t*.5)*.3,.02];p.lid=.26},
  scroll:(p,t)=>{p.lean=-.02;H(p,0,-.14,.78,.72,.2);H(p,1,.10,.76+Math.max(0,Math.sin(t*2))*.03,.74,.4);p.gaze=[0,-.62];p.lid=.42},
  chin:(p,t)=>{p.lean=.22;H(p,0,-.40,.56,.80,0);H(p,1,.16,1.42,.52,1.5);p.arms[1].out=.2;p.gaze=[-.5+Math.sin(t*.35+p.seed)*.35,-.02];p.lid=.38;p.roll=.13},
  sleep:(p,t)=>{p.lean=.80;H(p,0,-.05,.66,1.02,.4);H(p,1,.10,.70,1.12,.4);p.gaze=[.5,-.65];p.lid=1.2;p.roll=.5},
  mug:(p,t)=>{p.lean=.05;const s=Math.max(0,Math.sin(t*.45+p.seed)-.55)*2;H(p,0,-.40,.56,.80,0);H(p,1,.26-s*.14,.74+s*.60,.80-s*.18,.5);p.gaze=[Math.sin(t*.23+p.seed)*.4,-.05];p.lid=.32},
  listen:(p,t)=>{p.lean=.08;H(p,0,-.26,.58,.92,0);H(p,1,.22,.60,.92,0);p.gaze=[0,0];p.lid=.30},
  tell:(p,t)=>{p.lean=.11;const g=Math.sin(t*2.1+p.seed),h=Math.sin(t*1.3+p.seed*2);H(p,0,-.30,.58,.90,0);H(p,1,.36+h*.10,.86+g*.13,.80+h*.05,.9);p.gaze=[0,0];p.lid=.30},
  stand:(p,t)=>{p.lean=0;H(p,0,-SH[p.id]-.10,.10,.14,0);H(p,1,SH[p.id]+.10,.10,.14,0);p.gaze=[0,-.05];p.lid=.2},
  cross:(p,t)=>{p.lean=-.03;H(p,0,.22,.78,.46,.2);H(p,1,-.18,.86,.50,.2);p.gaze=[Math.sin(t*.3+p.seed)*.5,.05];p.lid=.26}};
 function H(p,i,x,y,z,tw){p.arms[i].t.set(x,y,z);p.arms[i].tw=tw;p.arms[i].out=0}
 const w=V(),qi=new THREE.Quaternion();
 function update(p,dt,t,pose,camPos){
  p.roll=0;(POSE[pose]||POSE.type)(p,t+p.seed);const k=1-Math.exp(-dt*6),k2=1-Math.exp(-dt*3.4);
  p.curLean=(p.curLean??p.lean)+(p.lean-(p.curLean??p.lean))*k2;p.torso.rotation.x=p.curLean;
  const br=Math.sin(t*1.5+p.seed)*.012;p.torso.scale.set(1+br*.5,1+br,1+br);
  let gy=p.gaze[0],gp=p.gaze[1];
  if(p.lookOn>.01&&camPos){p.neck.getWorldPosition(w);X.copy(camPos).sub(w);p.root.getWorldQuaternion(qi).invert();X.applyQuaternion(qi);const y=Math.atan2(X.x,X.z),pi=Math.atan2(X.y-.5,Math.hypot(X.x,X.z));gy+=(Math.max(-1.25,Math.min(1.25,y))-gy)*p.lookOn;gp+=(Math.max(-.6,Math.min(.6,pi))-gp)*p.lookOn}
  const sw=Math.sin(t*.7+p.seed)*.04+(p.talking?Math.sin(t*3.1)*.045:0);
  p.hy+=(gy*.72+sw-p.hy)*k;p.hp+=(gp*.78+(p.talking?Math.sin(t*2.3)*.05:0)-p.hp)*k;p.hr+=(p.roll+Math.sin(t*.53+p.seed)*.03-p.hr)*k2;
  p.neck.rotation.set(-p.hp-p.curLean*.85,p.hy,p.hr,'YXZ');
  p.ey+=((gy-p.hy)*1.1-p.ey)*(1-Math.exp(-dt*16));p.ep+=((gp-p.hp)*1.1-p.ep)*(1-Math.exp(-dt*16));
  p.nextBlink-=dt;if(p.nextBlink<0){p.blink=1;p.nextBlink=1.6+((Math.sin(t*91+p.seed)+1)*2)}p.blink=Math.max(0,p.blink-dt*6.5);
  const cl=Math.max(p.lid,Math.sin(Math.min(1,p.blink)*Math.PI)*1.15);
  for(const e of p.eyes){e.g.rotation.set(-p.ep*.9,p.ey*.9,0);e.u.rotation.x=-.86+cl*1.02-p.ep*.35;e.b.rotation.x=.62-Math.min(.5,cl*.22)}
  const tk=p.talking?Math.max(0,Math.sin(t*13)*.5+Math.sin(t*8.3+1)*.4+.25):0;p.talk.value+=(tk-p.talk.value)*(1-Math.exp(-dt*22));
  const cl2=Math.cos(p.curLean),sl2=Math.sin(p.curLean);for(const m of p.arms){const ty=m.t.y,tz=m.t.z;m.t.y=ty*cl2+tz*sl2;m.t.z=tz*cl2-ty*sl2;m.cur.lerp(m.t,k);m.curTw+=(m.tw*m.s*-1-m.curTw)*k;reach(m)}
  const st=pose==='stand';p.sit.visible=!st;p.legs[0].visible=p.legs[1].visible=st;
  if(st){const s=Math.sin(t*7)*p.walk;p.legs[0].rotation.x=s*.55;p.legs[1].rotation.x=-s*.55;p.hips.position.y=2.14*1+Math.abs(Math.cos(t*7))*p.walk*.05;p.arms[0].t.z=.14-s*.35;p.arms[1].t.z=.14+s*.35}else p.hips.position.y=p.seatY||0}
 return{person,update,POSE,geo,paint}};
