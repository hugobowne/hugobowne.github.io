// The flower hall: a steel street of flowers, twelve bays long, open on one side to the runway.
window.makeHall=function(THREE,shade){
const N=12,PITCH=9,Z=i=>-6-i*PITCH,LEN=N*PITCH+20,Z0=8,Z1=Z0-LEN-6,G=new THREE.Group();
const C=h=>new THREE.Color(h);let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const lam=(c,o={})=>shade.patch(new THREE.MeshLambertMaterial({color:c,...o}),'plain'+(o.vertexColors?'v':''));
// ---- flower heads: small meshes with colour baked in; white parts take the colour of the bunch
function build(){const p=[],c=[],t=[];const v=(a,col,k)=>{p.push(...a);c.push(...col);t.push(k)};return{p,c,t,tri(a,b,d,ca,cb,cd,k=1){v(a,ca,k);v(b,cb,k);v(d,cd,k)}}}
const rot=(p,ax,az)=>{let[x,y,z]=p,c=Math.cos(ax),s=Math.sin(ax);[y,z]=[y*c-z*s,y*s+z*c];c=Math.cos(az);s=Math.sin(az);[x,y]=[x*c-y*s,x*s+y*c];return[x,y,z]};
const g3=v=>[v,v,v];
const HEAD={
 rose(b,put){const R=[[.018,.0,.35],[.04,.02,.62],[.046,.05,1.02],[.03,.056,.72],[.026,.044,.34],[.012,.06,.9],[0,.052,.5]];ring(b,put,R,7,.35,.008)},
 tulip(b,put){const R=[[.012,0,.5],[.034,.02,.75],[.037,.05,.95],[.024,.082,1.08],[.012,.07,.45]];ring(b,put,R,6,.0,.006)},
 peony(b,put){const R=[[.02,.0,.4],[.055,.018,.7],[.062,.045,1],[.046,.066,.82],[.044,.058,.45],[.026,.078,.95],[.02,.066,.5],[0,.08,.9]];ring(b,put,R,9,.5,.012)},
 daisy(b,put){const n=11;for(let i=0;i<n;i++){const a=i/n*6.283,d=.21,q=(r,A,y)=>put([Math.cos(A)*r,y,Math.sin(A)*r]);const k=.86+.14*(i%2);b.tri(q(.012,a,.03),q(.058,a-d,.034),q(.062,a+d,.034),g3(.55),g3(k),g3(k));b.tri(q(.012,a,.03),q(.062,a+d,.034),q(.012,a+.4,.03),g3(.55),g3(k),g3(.5))}
  for(let i=0;i<6;i++){const a=i/6*6.283,e=(i+1)/6*6.283,q=(A)=>put([Math.cos(A)*.02,.034,Math.sin(A)*.02]);b.tri(put([0,.044,0]),q(e),q(a),[.42,.2,.05],[.2,.09,.03],[.2,.09,.03],0)}},
 spike(b,put){const R=[[.01,-.02,.5],[.03,.0,.7],[.024,.02,.45],[.032,.035,.9],[.022,.055,.5],[.028,.07,1],[.018,.092,.55],[.022,.105,1.05],[.01,.13,.6],[0,.16,1.1]];ring(b,put,R,6,.6,.006)},
 lily(b,put){const n=6;for(let i=0;i<n;i++){const a=i/n*6.283,q=(r,A,y)=>put([Math.cos(A)*r,y,Math.sin(A)*r]),k=.88+.12*(i%2);b.tri(q(.008,a,.0),q(.034,a-.42,.04),q(.034,a+.42,.04),g3(.5),g3(k),g3(k*.92));b.tri(q(.034,a-.42,.04),q(.082,a,.046),q(.034,a+.42,.04),g3(k),g3(1.05),g3(k*.92))}b.tri(put([0,.0,0]),put([.006,.06,0]),put([-.004,.056,.006]),[.6,.3,.05],[.75,.35,.05],[.75,.35,.05],0)}};
function ring(b,put,R,n,tw,ruf){for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const P=(jj,ii)=>{const[r,y]=R[jj],a=(ii/n)*6.283+jj*tw,w=1+ruf*14*((ii%n)%2?1:-1)*(jj>0&&jj<R.length-1?.6:0);return put([Math.cos(a)*r*w,y+ruf*((ii%n)%3-1),Math.sin(a)*r*w])};const ca=g3(R[j][2]),cb=g3(R[j+1][2]);const a=P(j,i),e=P(j,i+1),c=P(j+1,i),d=P(j+1,i+1);b.tri(a,c,e,ca,cb,ca);if(R[j+1][0]>.001)b.tri(e,c,d,ca,cb,cb)}}
function bunch(kind,lo,heads=10){const b=build();const leaf=[.1,.27,.09],leaf2=[.2,.42,.13];
  if(lo===2){ // a lumpy dome with speckled light and dark
    const n=9,m=4;const q=(j,i)=>{const a=(i%n)/n*6.283+j*.35,f=j/m*1.75,r=.155*Math.sin(Math.min(f,1.62))*(1+.12*Math.sin(i*2.1+j*5)),y=.33+.1*Math.cos(f)+(j<4?.02*Math.sin(i*3.3+j):-.07);return[Math.cos(a)*r,y+(kind==='spike'?.12*(1-j/m)+.03*Math.sin(i*4+j*2):0),Math.sin(a)*r]},k=(j,i)=>g3([.95,1,.88,.6,.32][j]*(1+.22*Math.sin(i*4.7+j*3.1)));
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){b.tri(q(j,i),q(j,i+1),q(j+1,i),k(j,i),k(j,(i+1)%n),k(j+1,i));b.tri(q(j,i+1),q(j+1,i+1),q(j+1,i),k(j,(i+1)%n),k(j+1,(i+1)%n),k(j+1,i))}}
  else if(lo===1){for(let i=0;i<9;i++){const f=Math.sqrt((i+.3)/9),a=i*2.4,r=.125*f,tilt=f*.9,y=.37+.09*(1-f*f)+(i%3)*.012,n=6,s={spike:.056,daisy:.076}[kind]||.068;const P=(rr,h,A)=>{const u=[Math.cos(A)*rr,h,Math.sin(A)*rr],o=u[0]*Math.cos(tilt)+u[1]*Math.sin(tilt),yy=-u[0]*Math.sin(tilt)+u[1]*Math.cos(tilt);return[Math.cos(a)*(o+r)-Math.sin(a)*u[2],y+yy,Math.sin(a)*(o+r)+Math.cos(a)*u[2]]};const top=kind==='spike'?.15:kind==='daisy'?.03:.05,mid=kind==='daisy'?.03:.04,dk=kind==='daisy'?.3:.45;for(let k=0;k<n;k++){const A=k/n*6.283,B=(k+1)/n*6.283,v=.86+.2*(k%2),w=.86+.2*((k+1)%2);b.tri(P(s,mid,A),P(0,top,0),P(s,mid,B),g3(v),g3(dk),g3(w));if(kind!=='daisy')b.tri(P(s*.35,-.01,A),P(s,mid,A),P(s,mid,B),g3(.35),g3(v),g3(w))}}
    for(let i=0;i<7;i++){const a=i/7*6.283+.3,r=.18;b.tri([Math.cos(a)*.05,.27,Math.sin(a)*.05],[Math.cos(a+.4)*.13,.34,Math.sin(a+.4)*.13],[Math.cos(a)*r,.38,Math.sin(a)*r],leaf,leaf2,leaf2,0)}}
  else{const S={rose:1.32,tulip:1.34,peony:1.18,daisy:1.24,spike:1.25,lily:1.26}[kind];for(let i=0;i<heads;i++){const f=Math.sqrt((i+.4)/heads),a=i*2.4,r=.125*f,tilt=f*.85,y=.36+.085*(1-f*f)+(i%3)*.012;const ca=Math.cos(a),sa=Math.sin(a),s=S*(.92+.16*((i*7)%5)/5);
     HEAD[kind](b,q=>{let u=[q[0]*s,q[1]*s,q[2]*s];const ct=Math.cos(tilt),st=Math.sin(tilt);const o=u[0]*ct+u[1]*st,yy=-u[0]*st+u[1]*ct;return[ca*(o+r)-sa*u[2],y+yy,sa*(o+r)+ca*u[2]]})}
    for(let i=0;i<9;i++){const a=i/9*6.283+.3,r=.17+.02*(i%2);b.tri([Math.cos(a)*.06,.27,Math.sin(a)*.06],[Math.cos(a+.3)*.12,.34,Math.sin(a+.3)*.12],[Math.cos(a)*r,.37+.03*(i%3),Math.sin(a)*r],leaf,leaf2,leaf2,0);b.tri([Math.cos(a)*.06,.27,Math.sin(a)*.06],[Math.cos(a)*r,.37+.03*(i%3),Math.sin(a)*r],[Math.cos(a-.3)*.12,.34,Math.sin(a-.3)*.12],leaf,leaf2,leaf,0)}}
  // bucket
  const n=lo?6:10,B=[[.085,0,.1],[.115,.27,.24],[.12,.285,.34],[.105,.28,.1],[.0,.27,.05]];for(let j=0;j<B.length-1;j++){if(lo&&j>0)break;for(let i=0;i<n;i++){const P=(jj,ii)=>[Math.cos(ii/n*6.283)*B[jj][0],B[jj][1],Math.sin(ii/n*6.283)*B[jj][0]],k=jj=>[B[jj][2]*.8,B[jj][2]*.88,B[jj][2]*.95];b.tri(P(j,i),P(j+1,i),P(j,i+1),k(j),k(j+1),k(j),0);b.tri(P(j,i+1),P(j+1,i),P(j+1,i+1),k(j),k(j+1),k(j+1),0)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(b.c,3));g.setAttribute('aT',new THREE.Float32BufferAttribute(b.t,1));g.computeVertexNormals();
  // lift normals outward so the bunch reads as one soft round thing
  const no=g.attributes.normal,po=g.attributes.position;for(let i=0;i<po.count;i++){if(!b.t[i])continue;const x=po.getX(i),y=po.getY(i)-.3,z=po.getZ(i),l=Math.hypot(x,y,z)||1;let a=no.getX(i)*.55+x/l*.6,e=no.getY(i)*.55+y/l*.6,f=no.getZ(i)*.55+z/l*.6;const m=Math.hypot(a,e,f)||1;no.setXYZ(i,a/m,e/m,f/m)}return g}
const flowerMat=new THREE.MeshLambertMaterial({color:'#fff',side:THREE.DoubleSide});
flowerMat.userData.extra=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aC;attribute float aT;attribute vec3 aCol;varying vec3 vC;').replace('#include <begin_vertex>','#include <begin_vertex>\nvC=mix(aC,aC*aCol+pow(aC,vec3(6.))*.07*aT,aT);');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vC;').replace('diffuseColor.rgb=plaster(diffuseColor.rgb,vWp);','diffuseColor.rgb=plaster(vC,vWp);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.3;')};
shade.patch(flowerMat,'flower');
const KINDS=['rose','tulip','peony','daisy','spike','lily'],GEO={},LO={},FAR={};for(const k of KINDS){GEO[k]=bunch(k,0);LO[k]=bunch(k,1);FAR[k]=bunch(k,2)}
// a bed of bunches: list of {k,x,y,z,s,c}
function flowers(list,geo=GEO){const by={},out=[];for(const f of list)(by[f.k]??=[]).push(f);const o=new THREE.Object3D();for(const k in by){const L=by[k],g=geo[k].clone(),col=new Float32Array(L.length*3);const m=new THREE.InstancedMesh(g,flowerMat,L.length);L.forEach((f,i)=>{o.position.set(f.x,f.y,f.z);o.rotation.set(f.rx||0,f.r??(f.x*7+f.z*13)%6.28,f.rz||0);o.scale.setScalar(f.s||1);o.updateMatrix();m.setMatrixAt(i,o.matrix);col.set([f.c.r,f.c.g,f.c.b],i*3)});g.setAttribute('aCol',new THREE.InstancedBufferAttribute(col,3));m.computeBoundingSphere();m.userData.list=L;out.push(m)}return out}
// ---- what grows when. Each trolley is one kind and one colour.
const SEASON={
 week:[['rose','#e2173c'],['rose','#ff6f91'],['peony','#ff8fb8'],['peony','#ffd0dc'],['tulip','#ff5a24'],['tulip','#ffc81f'],['tulip','#c42a8a'],['daisy','#ff3f5f'],['daisy','#ff9a1f'],['spike','#4b52e0'],['spike','#8d4fe0'],['lily','#fff3e0'],['lily','#ff7a45'],['daisy','#ffe45a'],['rose','#ffb36b'],['peony','#d81e6a']],
 year:[['daisy','#e8590c'],['daisy','#ffb000'],['peony','#8e1537'],['peony','#c9481f'],['rose','#f7d9a8'],['rose','#a01a3c'],['tulip','#e6a01a'],['spike','#5d2f86'],['spike','#b63a72'],['lily','#ffe9c9'],['lily','#e88a4a'],['peony','#efb23a'],['daisy','#7a1f3d'],['rose','#ff8a5c'],['tulip','#f3e4c4'],['daisy','#fff0d6']]};
const pal=SEASON.week.map(([k,c])=>({k,c:C(c)}));
// ---- the banks of flowers, bay by bay
const steel=lam('#9fb0ae'),dark=lam('#4c5a5c');const chunks=[];const wall=document.createElement('canvas');wall.width=1024;wall.height=64;const wx=wall.getContext('2d');wx.fillStyle='#5b6a6a';wx.fillRect(0,0,1024,64);
const TOP=5;const uz=z=>(Z0-z)/(Z0-Z1);
const boxG=new THREE.BoxGeometry(1,1,1);function boxes(list,mat,shadow){const m=new THREE.InstancedMesh(boxG,mat,list.length),o=new THREE.Object3D();list.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.scale.set(b[3],b[4],b[5]);o.rotation.set(b[6]||0,b[7]||0,b[8]||0);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.computeBoundingSphere();if(shadow)m.castShadow=m.receiveShadow=true;return m}
const GAPL={0:[-2.4,2.6],6:[-1.8,1.8],8:[-3.4,2.4]}; // stations that need the left bank cleared
let pi=0;const beds=[];
for(let i=-1;i<=N;i++){const zc=Z(i),list=[],st=[],dk=[];
  for(const side of[-1,1]){for(let u=0;u<6;u++){const z=zc+PITCH/2-.75-u*1.5;const rel=z-zc;
     if(side<0&&GAPL[i]&&rel>GAPL[i][0]-.75&&rel<GAPL[i][1]+.75)continue;
     if(side>0&&Math.abs(rel)<2.3)continue; // the bay doors
     const tiers=side<0?[[3.55,.12],[3.85,.62],[4.17,1.14],[4.5,1.68],[4.84,2.24],[5.2,2.82],[5.56,3.42]]:[[3.75,.12],[4.05,.62],[4.37,1.14],[4.68,1.68],[4.98,2.24],[5.28,2.82],[5.58,3.42]];
     tiers.forEach(([x,y],j)=>{const f=pal[(pi*5+(j>>1)*3+(u*7)%5)%pal.length];pi++;
       for(let a=0;a<5;a++)list.push({k:f.k,x:side*(x+rnd()*.05),y:y+.02,z:z-.6+a*.3+rnd()*.04,s:1.1+rnd()*.22,c:f.c.clone().multiplyScalar(.86+rnd()*.24),p:pal.indexOf(f)});
       st.push([side*(x+.02),y,z,.36,.03,1.46]);dk.push([side*(x+.2),y-.2,z,.03,.6,1.46]);
       wx.fillStyle='#'+f.c.getHexString();const X=uz(z+.72)*1024,W=1.44/(Z0-Z1)*1024;const py=side>0?32:0;wx.fillRect(X,py+32-(y+.72)/TOP*32,W,.5/TOP*32);
     });
     const h=tiers.at(-1)[1];for(const e of[-.72,.72])st.push([side*(tiers[0][0]-.17),.42,z+e,.03,.84,.03],[side*(tiers.at(-1)[0]+.2),h/2+.3,z+e,.045,h+.7,.045])}}
  const c={z:zc,g:new THREE.Group(),hi:[],lo:[]};const near=list.filter(f=>f.y<1.3),far=list.filter(f=>f.y>=1.3);c.hi=flowers(near);c.lo=[...flowers(near,LO)];c.up=flowers(far,LO);c.far=flowers(list,FAR);for(const k of['hi','lo','up','far'])c[k].forEach(m=>c.g.add(m));if(st.length){c.g.add(boxes(st,steel),boxes(dk,dark))}beds.push(...c.hi,...c.lo,...c.up,...c.far);G.add(c.g);chunks.push(c)}
const wallTex=new THREE.CanvasTexture(wall);wallTex.colorSpace=THREE.SRGBColorSpace;wallTex.generateMipmaps=true;wallTex.minFilter=THREE.LinearMipmapLinearFilter;
function season(name){const P=SEASON[name].map(x=>C(x[1]));for(const m of beds){const a=m.geometry.attributes.aCol;m.userData.list.forEach((f,i)=>{const c=P[(f.p*7+(name==='year'?3:0))%P.length],k=.86+((i*37)%24)/100;const w=name==='week'?P[f.p]:c;a.setXYZ(i,w.r*k,w.g*k,w.b*k)});a.needsUpdate=true}}
// ---- sky and airfield
const sky={top:{value:C('#1c3f86')},mid:{value:C('#7fa3cf')},low:{value:C('#ffb27a')},sun:{value:new THREE.Vector3(.9,.06,-.35).normalize()},glow:{value:C('#ffdca0')},cloud:{value:.5}};
const dome=new THREE.Mesh(new THREE.SphereGeometry(400,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{...sky,uWhite:shade.U.uWhite,sea:{value:0}},vertexShader:'varying vec3 d;void main(){d=normalize(position);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;}',
 fragmentShader:`varying vec3 d;uniform vec3 top,mid,low,sun,glow;uniform float cloud,uWhite;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.17,y));c=mix(c,top,smoothstep(.12,.7,y));float s=max(dot(v,sun),0.);c+=glow*(pow(s,14.)*.2+pow(s,420.)*1.3);vec2 q=v.xz/(y+.12);float k=n(q*vec2(1.1,3.2)+7.)*.6+n(q*vec2(2.7,7.))*.4;k=smoothstep(.52,.86,k)*cloud*smoothstep(.02,.12,y);c=mix(c,mix(low*1.12,glow,.4),k*.75);c=mix(c,vec3(.86,.86,.84),uWhite*.82);gl_FragColor=vec4(c*mix(.74,1.,uWhite),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));G.add(dome);
const out=new THREE.Group();G.add(out);
{const ap=new THREE.Mesh(new THREE.PlaneGeometry(420,460),lam('#5d6a78'));ap.rotation.x=-Math.PI/2;ap.position.set(216.8,-.06,-60);out.add(ap);
 const L=[];for(let i=0;i<9;i++)L.push([30,-.03,Z(i),24,.02,.22]);for(let i=0;i<30;i++)L.push([70,-.03,20-i*8,.5,.02,4]);out.add(boxes(L,lam('#e9e2c8')));
 const lamp=new THREE.MeshBasicMaterial({color:'#ffd98a',fog:false}),rw=new THREE.InstancedMesh(new THREE.SphereGeometry(.16,6,5),lamp,60),o=new THREE.Object3D();for(let i=0;i<60;i++){o.position.set(i%2?92:112,.2,30-i*4);o.updateMatrix();rw.setMatrixAt(i,o.matrix)}out.add(rw);
 const hills=[];for(let i=0;i<46;i++){const h=3+rnd()*9*(rnd()>.8?2:1);hills.push([210+rnd()*40,h/2-1,60-i*7,9,h,6+rnd()*3])}out.add(boxes(hills,lam('#6c80a6')))}
function plane(){const g=new THREE.Group(),w=lam('#eef0ec'),r=lam('#e8472f'),d=lam('#2c3a46');const f=new THREE.Mesh(new THREE.CapsuleGeometry(2,24,10,24),w);f.rotation.z=Math.PI/2;f.position.y=4;const wing=new THREE.Mesh(boxG,w);const sh=new THREE.Shape();sh.moveTo(3,0);sh.lineTo(-2.5,0);sh.lineTo(-6.5,14);sh.lineTo(-4.6,14);sh.closePath();for(const s of[-1,1]){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.35,bevelEnabled:false}),w);m.rotation.x=s*Math.PI/2-s*.06;m.position.set(0,3.2,0);g.add(m);const e=new THREE.Mesh(new THREE.CapsuleGeometry(.95,2,6,14),r);e.rotation.z=Math.PI/2;e.position.set(-.4,2,s*5.6);g.add(e)}
 const t=new THREE.Shape();t.moveTo(-9,0);t.lineTo(-14.5,0);t.lineTo(-16.5,6);t.lineTo(-14,6);t.closePath();const tm=new THREE.Mesh(new THREE.ExtrudeGeometry(t,{depth:.4,bevelEnabled:false}),r);tm.position.set(0,5,-.2);g.add(tm);for(const s of[-1,1]){const m=new THREE.Mesh(boxG,w);m.scale.set(2,.2,5);m.position.set(-14,5.4,s*2.6);m.rotation.y=s*.4;g.add(m)}
 const cw=new THREE.Mesh(new THREE.CapsuleGeometry(1.5,.6,6,14),d);cw.rotation.x=Math.PI/2;cw.scale.set(.5,1,.42);cw.position.set(13,5,0);g.add(f,cw);for(const[x,z]of[[10,0],[-1,2],[-1,-2]]){const k=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.5,12),d);k.rotation.x=Math.PI/2;k.position.set(x,.5,z);g.add(k);const l=new THREE.Mesh(boxG,d);l.scale.set(.18,2,.18);l.position.set(x,1.4,z);g.add(l)}return g}
const parked=[0,1,2].map(i=>{const p=plane();p.position.set(40,0,[-32,-70,-100][i]);p.rotation.y=[2.5,2.8,-2.55][i];out.add(p);return p});const flyer=plane();out.add(flyer);const beam=new THREE.Mesh(new THREE.SphereGeometry(.7,10,8),new THREE.MeshBasicMaterial({color:'#fff6d8',fog:false}));beam.position.set(13,2.6,0);flyer.add(beam);
// ---- the building
{const W=lam('#d3ddd6'),R=lam('#e4e8e0'),B=lam('#93b0aa'),b=[],w=[];const mid=(Z0+Z1)/2,L=Z0-Z1;
 w.push([-6.9,3.9,mid,.2,7.8,L]);for(let i=-1;i<=N;i++){w.push([6.6,2.7,Z(i)+PITCH/2,.3,5.4,PITCH-4.2],[6.6,4.6,Z(i),.3,1.6,4.4]);w.push([6.6,6.75,Z(i),.2,1,PITCH])}w.push([0,3.9,Z0,14,7.8,.2]);G.add(boxes(w,W));
 const roof=[];for(const s of[-1,1])roof.push([s*3.85,7.95,mid,6.6,.12,L,0,0,-s*.13]);G.add(boxes(roof,R));
 for(let i=-1;i<=N;i++){const z=Z(i)+PITCH/2;for(const s of[-1,1]){b.push([s*6.35,3.5,z,.24,7,.28],[s*3.3,7.55,z,6.8,.15,.18,0,0,-s*.13],[s*3.3,6.75,z,6.6,.1,.14]);for(let k=0;k<5;k++)b.push([s*(.7+k*1.25),7.1+(4-k)*.06,z,.06,.95+(4-k)*.13,.06,0,0,(k%2?1:-1)*.75])}}G.add(boxes(b,B));
 const l=[],lm=new THREE.MeshBasicMaterial({color:'#fff3d6'});for(let i=-1;i<=N;i++)for(const x of[-2.2,2.2])for(const dz of[-2.3,2.3])l.push([x,6.2,Z(i)+dz,.14,.07,3.4]);const lamps=boxes(l,lm);G.add(lamps);const h=[];for(const q of l)h.push([q[0],6.29,q[2],.4,.1,3.6]);G.add(boxes(h,lam('#5f7674')));G.userData.lamps=lm;
 const sk=[];for(let i=-1;i<=N;i++)sk.push([-6.78,5.9,Z(i),.05,1.7,PITCH-1]);G.userData.sky=new THREE.MeshBasicMaterial({color:'#9fc0e6'});G.add(boxes(sk,G.userData.sky));
 // end wall: one great window over the runway
 const e=[[-5.4,3.9,Z1+4,2.9,7.8,.3],[5.4,3.9,Z1+4,2.9,7.8,.3],[0,7.6,Z1+4,8,1,.3],[0,.3,Z1+4,8,.6,.3]];for(let k=-3;k<=3;k++)e.push([k*1.3,4,Z1+4,.07,7.4,.12]);for(let k=1;k<5;k++)e.push([0,k*1.55,Z1+4,8,.06,.1]);G.add(boxes(e,W))}
{const cv=(n)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#17434a';x.fillRect(0,0,128,128);x.fillStyle='#fff';x.font='700 92px "Barlow Condensed",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(n,64,70);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};G.userData.sign=()=>{for(let i=0;i<N;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1),lam('#fff',{map:cv(i)}));m.material.userData.key='map';m.position.set(6.4,4.75,Z(i));m.rotation.y=-Math.PI/2;G.add(m)}}}
// ---- the overhead line: hanging baskets of flowers, always travelling
const line=new THREE.Group();{const L=[],st=[],per=12,sp=2.4;for(let z=Z0-1;z>Z1+4-per;z-=sp){const j=(Math.round((Z0-1-z)/sp))%5;for(const s of[-1,1]){const f=pal[(j*3+(s>0?7:2))%pal.length],x=s*1.25,y=4.5;for(let a=0;a<7;a++){const q=a/7*6.283;list_(L,f,x+Math.cos(q)*.24,y,z+Math.sin(q)*.24,Math.sin(q)*.75,-Math.cos(q)*.75)}list_(L,f,x,y+.02,z,0,0);st.push([x,5.35,z,.025,1.3,.025],[x,4.72,z,.5,.05,.5],[x,6.02,z,.16,.12,.3])}}
 function list_(L,f,x,y,z,rx,rz){L.push({k:f.k,x,y,z,rx,rz,s:1.15,c:f.c,p:pal.indexOf(f)})}
 const m=flowers(L,LO);beds.push(...m);line.add(...m,boxes(st,steel));m.forEach(q=>q.frustumCulled=false);G.add(line);const mid=(Z0+Z1)/2;G.add(boxes([[-1.25,6.12,mid,.1,.12,Z0-Z1-4],[1.25,6.12,mid,.1,.12,Z0-Z1-4]],dark))}
// ---- the floor: polished concrete that throws the flowers back
const floorMat=new THREE.MeshLambertMaterial({color:'#aeb6b2'});floorMat.userData.key='floor';floorMat.userData.extra=s=>{s.uniforms.wallT={value:wallTex};s.uniforms.lampC={value:G.userData.lamps.color};s.uniforms.dawn=sky.low;s.uniforms.mid=sky.mid;
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 uniform sampler2D wallT;uniform vec3 lampC,dawn,mid;float fh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float fn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+vec2(1,1)),f.x),f.y);}`)
 .replace('diffuseColor.rgb=plaster(diffuseColor.rgb,vWp);',`float st=fn(vWp.xz*.7)*.6+fn(vWp.xz*3.1)*.3+fn(vWp.xz*13.)*.1;diffuseColor.rgb*=.86+.24*st;
 float jz=abs(fract((vWp.z+6.)/4.5)-.5)*4.5,jx=abs(fract(vWp.x/4.5)-.5)*4.5;diffuseColor.rgb*=1.-.25*(smoothstep(.02,.0,abs(jz-2.24))+smoothstep(.02,.0,abs(jx-2.24)));
 float ln=smoothstep(.055,.04,abs(abs(vWp.x)-2.55));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.62,.06),ln*(.55+.45*smoothstep(.25,.6,fn(vWp.xz*6.))));
 diffuseColor.rgb=plaster(diffuseColor.rgb,vWp);`)
 .replace('#include <opaque_fragment>',`{vec3 I=normalize(vWp-cameraPosition);vec3 R=reflect(I,normalize(vec3((fn(vWp.xz*2.3)-.5)*.02,1.,(fn(vWp.xz*2.3+9.)-.5)*.02)));float s=R.x<0.?-1.:1.;float X=s<0.?-3.6-clamp(vWp.y,0.,0.):3.8;float t=(X-vWp.x)/(R.x+s*.0001);vec3 H=vWp+R*t;vec3 rc=vec3(.42,.5,.49);
 float v=clamp(H.y/5.,0.,.985);float bl=clamp(t*.42,0.,3.2);if(H.y<5.){vec3 tx=texture2D(wallT,vec2((8.-H.z)/134.,s<0.?.5+v*.5:v*.5),bl).rgb;rc=mix(tx,rc,smoothstep(3.6,5.,H.y));if(s>0.){float dz=abs(fract((H.z+6.)/9.+.5)-.5)*9.;float op=smoothstep(2.4,2.,dz);float ty=(6.6-vWp.x)/R.x*R.y;rc=mix(rc,mix(dawn,mid,smoothstep(.0,4.,ty))*1.1,op*smoothstep(4.,3.6,ty));}}
 float tc=(6.2-vWp.y)/max(R.y,.001);vec3 L=vWp+R*tc;float lz=abs(fract((L.z+6.-2.3)/4.6+.5)-.5)*4.6;float la=smoothstep(.55,.0,abs(abs(L.x)-2.2))*smoothstep(1.9,1.5,abs(lz));if(abs(L.x)<4.)rc+=lampC*la*.75;
 if(uWhite>0.){float g=dot(rc,vec3(.33));rc=mix(rc,vec3(.6+.35*g),uWhite*(1.-known(H)));}
 float fr=.1+.62*pow(1.-max(dot(-I,vec3(0,1,0)),0.),2.4);fr*=.72+.4*fn(vWp.xz*1.7);outgoingLight=mix(outgoingLight,rc*.95,clamp(fr,0.,.72));}
 #include <opaque_fragment>`)};shade.patch(floorMat,'plain');floorMat.customProgramCacheKey=()=>'floor';
const floor=new THREE.Mesh(new THREE.PlaneGeometry(13.6,Z0-Z1),floorMat);floor.rotation.x=-Math.PI/2;floor.position.z=(Z0+Z1)/2;floor.receiveShadow=true;G.add(floor);
{const n=520,g=new THREE.CircleGeometry(.032,6);g.scale(1,.7,1);g.rotateX(-Math.PI/2);const m=new THREE.InstancedMesh(g,lam('#fff',{side:THREE.DoubleSide}),n),o=new THREE.Object3D();for(let i=0;i<n;i++){const s=rnd()<.6?-1:1;o.position.set(s*(2.2+rnd()*1.4)*(rnd()<.25?.5:1),.012,Z0-rnd()*(Z0-Z1-6));o.rotation.set(rnd()*.3,rnd()*6,rnd()*.3);o.scale.setScalar(.7+rnd()*.9);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,pal[Math.floor(rnd()*pal.length)].c)}G.add(m)}
// ---- light, by the day
const hemi=new THREE.HemisphereLight('#dfeaff','#8a7f7a',1.5),key=new THREE.DirectionalLight('#ffe2bd',2.3),dawn=new THREE.DirectionalLight('#7fb4ff',1.7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-3.2,right:3.2,top:3.4,bottom:-2.6,near:.5,far:16});key.shadow.bias=-.0012;key.shadow.normalBias=.025;key.shadow.radius=5;G.add(hemi,key,key.target,dawn,dawn.target);
const DAY=[ // top, mid, low, glow, cloud, sun height, dawn light, strength, hemi, lamps, fog
 {n:'mon',c:['#16346f','#5f86bd','#e9a07c','#ffcf9a'],k:.35,y:.02,d:'#6fa4ff',ds:1.7,h:['#cfe0ff','#7d7a80',1.35],l:'#fff0cf',f:'#8fa9c0'},
 {n:'tue',c:['#4b5d74','#8b9bac','#c9c6bf','#e8e2d2'],k:.9,y:.05,d:'#b9cbe0',ds:1.4,h:['#d5dfe8','#7d7f7e',1.5],l:'#ffeccb',f:'#a9b5bb'},
 {n:'wed',c:['#4a78a8','#a9b9d6','#f2b9a8','#ffdcc0'],k:.75,y:.06,d:'#dfe8f2',ds:1.7,h:['#e2ebf2','#8a8582',1.65],l:'#fff2da',f:'#c6d2d6'},
 {n:'thu',c:['#3d3f8f','#c07fae','#ff8a78','#ffd0a8'],k:.8,y:.05,d:'#ff9fa6',ds:2.2,h:['#f0dcf0','#86787a',1.5],l:'#fff0d2',f:'#d5aab4'},
 {n:'fri',c:['#2f6fc0','#93c3e6','#ffd28a','#fff0b8'],k:.45,y:.14,d:'#ffc46b',ds:3,h:['#eaf2ff','#a08c78',1.6],l:'#fff6e2',f:'#d9cdb4'},
 {n:'white',c:['#c9d3da','#dfe3e3','#efece4','#fff'],k:.2,y:.2,d:'#dfe9ff',ds:1.1,h:['#ffffff','#b9b6b2',1.75],l:'#ffffff',f:'#d9dbd8'},
 {n:'year',c:['#2a5aa0','#8fb6d8','#ffb56b','#ffe2a0'],k:.6,y:.1,d:'#ffb05c',ds:2.6,h:['#f2ecf2','#94807a',1.6],l:'#fff2d8',f:'#d3bba6'}];
const fog=new THREE.Fog('#8fa9c0',20,135);
function day(i){const D=DAY[i];['top','mid','low','glow'].forEach((k,j)=>sky[k].value.set(D.c[j]));sky.cloud.value=D.k;sky.sun.value.set(.7,D.y,-.72).normalize();dawn.color.set(D.d);dawn.intensity=D.ds;hemi.color.set(D.h[0]);hemi.groundColor.set(D.h[1]);hemi.intensity=D.h[2];G.userData.lamps.color.set(D.l);G.userData.sky.color.set(D.c[1]);fog.color.set(D.f)}
day(0);
function focus(x,z,yaw){key.target.position.set(x,1,z);key.position.set(x+Math.sin(yaw-.75)*4.6,5.6,z+Math.cos(yaw-.75)*4.6);dawn.target.position.set(x,1,z);dawn.position.set(x+7,2.8,z-4)}
function update(t,cam,low){line.position.z=(t*.45)%12;for(const c of chunks){const d=Math.abs(cam.position.z-c.z);const hi=d<(low?6:9.5),md=d<(low?16:26);c.hi.forEach(m=>m.visible=hi);c.lo.forEach(m=>m.visible=!hi&&md);c.up.forEach(m=>m.visible=md);c.far.forEach(m=>m.visible=!md)}
 const p=(t%46)/46;flyer.position.set(118-p*10,Math.max(0,46-p*96),130-p*330);flyer.rotation.set(0,Math.PI/2,0);flyer.rotation.z=p<.45?.04:0;dome.position.copy(cam.position)}
return{G,Z,N,PITCH,day,focus,update,season,fog,flowers,GEO,LO,bunch,lam,boxes,boxG,C,parked,sky,sunLight:dawn,key,hemi,wallTex,plane}};
