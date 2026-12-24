// The city under the floor: buildings, the giant word, the agents, the layers they leave, and the letter hanging over them.
window.makeCity=function(THREE,merge){
 const W=window.WORDS,N=SIM.N,PITCH=.5,GY=-7.5,g=new THREE.Group();
 const uni={uT:{value:0},uDusk:{value:0},uHold:{value:new THREE.Vector4(0,0,0,0)},uGate:{value:new THREE.Vector4(0,0,3.5,0)}};
 const px=i=>(i-(N-1)/2)*PITCH,pos=k=>[px(k%N),px(k/N|0)];
 const C=h=>new THREE.Color(h);
 // --- one merged, painted geometry from simple solids
 function kit(){const L=[];const add=(geo,col,m)=>{geo=geo.index?geo.toNonIndexed():geo;geo.deleteAttribute('uv');if(m)geo.applyMatrix4(m);const n=geo.attributes.position.count,a=new Float32Array(n*3),c=C(col);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);geo.setAttribute('color',new THREE.BufferAttribute(a,3));L.push(geo)};
  const M=(x,y,z,rx=0,ry=0,rz=0,s=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(s,s,s));
  return{box:(w,h,d,x,y,z,col,ry=0,rx=0,rz=0)=>add(new THREE.BoxGeometry(w,h,d),col,M(x,y,z,rx,ry,rz)),
   cyl:(r1,r2,h,x,y,z,col,seg=14,rx=0,rz=0)=>add(new THREE.CylinderGeometry(r1,r2,h,seg),col,M(x,y,z,rx,0,rz)),
   sph:(r,x,y,z,col,sy=1,seg=14)=>{const s=new THREE.SphereGeometry(r,seg,seg*.7|0);s.scale(1,sy,1);add(s,col,M(x,y,z))},
   tor:(r,t,x,y,z,col,arc=6.2832,rx=0,ry=0,rz=0)=>add(new THREE.TorusGeometry(r,t,8,20,arc),col,M(x,y,z,rx,ry,rz)),
   lathe:(pts,x,y,z,col,seg=18)=>add(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg),col,M(x,y,z)),
   geo:(q,col,m)=>add(q,col,m),M,
   done:(ao=0)=>{const q=merge(L);if(ao){const p=q.attributes.position,c=q.attributes.color;for(let i=0;i<p.count;i++){const k=1-ao*Math.pow(1-Math.min(1,Math.max(0,p.getY(i))),3);c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k*(k*.1+.9))}}return q}}}
 // facades are covered in lines of writing, lit from inside at dusk
 function written(m,scale=1){m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uDusk:uni.uDusk});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vWn;').replace('#include <project_vertex>',`#include <project_vertex>
    vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
    #ifdef USE_INSTANCING
     wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
    #endif
    vWp=(modelMatrix*wq).xyz;vWn=normalize(mat3(modelMatrix)*wn);`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vWp;varying vec3 vWn;uniform float uDusk;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
    float side=smoothstep(.75,.35,abs(vWn.y));float hx=abs(vWn.x)>abs(vWn.z)?vWp.z:vWp.x;vec2 q=vec2(hx*${(34/scale).toFixed(1)},vWp.y*${(17/scale).toFixed(1)});float row=floor(q.y);
    float wd=1.+floor(hh(vec2(row,floor(q.x/7.)))*4.);float cell=floor(q.x/wd);float ink=step(.24,hh(vec2(cell,row)))*step(.12,fract(q.x/wd))*step(.34,fract(q.y))*step(fract(q.y),.72);
    float fade=1.-smoothstep(.25,.9,fwidth(q.x)*.6);ink=mix(.34,ink,fade)*side;
    float lit=step(.45,hh(vec2(cell+3.,row+9.)));
    diffuseColor.rgb*=1.-ink*${scale>1?.15:.34}*(1.-uDusk*lit);`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=vec3(1.,.62,.25)*ink*lit*uDusk*.95;`)};m.customProgramCacheKey=()=>'w'+scale;return m}
 const glyphs={};
 function glyph(ch,depth=.42){const key=ch+depth;if(glyphs[key])return glyphs[key];const G=window.GLYPHS[ch];if(!G)return null;const sp=new THREE.ShapePath();for(const c of G.c){const[k,...a]=c;if(k==='M')sp.moveTo(...a);else if(k==='L')sp.lineTo(...a);else if(k==='Q')sp.quadraticCurveTo(...a);else if(k==='C')sp.bezierCurveTo(...a)}
  const shapes=sp.toShapes(true);const e=new THREE.ExtrudeGeometry(shapes.length?shapes:sp.toShapes(false),{depth,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1,curveSegments:5});e.translate(0,0,-depth/2);return glyphs[key]={geo:e,w:G.w}}
 // --- how each school builds. Footprint one plot, height one.
 const B={
  short(k,c,t){k.box(.66,1,.26,-.06,.5,-.12,c);k.box(.30,.62,.20,.22,.31,.2,c);k.box(.8,.03,.7,0,.015,0,t)},
  plain(k,c,t){k.box(.78,.42,.78,0,.21,0,c);k.cyl(.30,.30,.30,0,.57,0,t,16);k.cyl(0,.36,.28,0,.86,0,c,16)},
  gentle(k,c,t){k.sph(.46,0,.22,0,c,.55);k.sph(.35,0,.50,0,c,.62);k.sph(.22,0,.74,0,c,.75);k.sph(.08,0,.94,0,t,.9,8)},
  hush(k,c,t){const q=new THREE.LatheGeometry([[.50,0],[.40,.10],[.29,.32],[.20,.60],[.11,.84],[.015,1]].map(p=>new THREE.Vector2(...p)),30);const p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),r=1+.17*Math.sin(a*6)*(1-y);p.setX(i,x*r);p.setZ(i,z*r)}q.computeVertexNormals();k.geo(q,c);k.sph(.045,0,1,0,t,1,8)},
  bells(k,c,t){for(const x of[-.32,.32])for(const z of[-.32,.32])k.box(.11,.72,.11,x,.36,z,c);k.box(.82,.06,.82,0,.74,0,t);k.cyl(0,.52,.24,0,.88,0,c,4);k.lathe([[.27,0],[.24,.06],[.16,.14],[.14,.26],[.05,.31],[0,.31]],0,.36,0,0xf7c948,16);k.box(.86,.05,.86,0,.025,0,t)},
  fetch(k,c,t){k.box(.62,.14,.62,0,.07,0,t);k.box(.15,.92,.15,-.1,.5,0,c);k.box(1.05,.07,.12,.18,.90,0,c);k.box(.16,.16,.2,-.42,.84,0,t);k.box(.018,.34,.018,.60,.70,0,t);k.tor(.07,.022,.60,.47,0,t,4.4,0,0,2.6);k.box(.2,.12,.22,-.1,.78,.08,0xffffff)},
  faithful(k,c,t){for(const x of[-.26,.26])for(const z of[-.26,.26])k.box(.07,.44,.07,x,.22,z,t);k.box(.68,.09,.68,0,.47,0,c);k.box(.66,.46,.09,0,.77,-.29,c);k.box(.1,.1,.5,-.34,.62,0,t);k.box(.1,.1,.5,.34,.62,0,t)},
  copy(k,c,t){for(let i=0;i<8;i++)k.box(.70,.085,.56,(i%2?.05:-.05),.0625+i*.125,(i%3-1)*.05,i%2?c:0xeef6f4);k.box(.74,.02,.6,0,.01,0,t)},
  free(k,c,t){k.cyl(.05,.09,.5,0,.25,0,0x7a5230,8);k.sph(.32,-.08,.60,.05,c,.9,9);k.sph(.26,.16,.70,-.08,t,.9,9);k.sph(.22,0,.88,0,c,.6,9)},
  ask(k,c,t){const q=glyph('?').geo.clone();q.translate(-glyph('?').w/2,0,0);q.scale(1.3,1.38,.9);k.geo(q,c);k.box(.8,.03,.7,0,.015,0,t)},
  keep(k,c,t){k.cyl(.24,.42,.62,0,.31,0,c,4);k.box(.86,.07,.86,0,.035,0,t);k.sph(.30,0,.62,0,0xe8f2ef,1.2,12);k.sph(.05,0,.985,0,t,1,8)},
  more(k,c,t){for(let i=0;i<3;i++){k.box(.52,.22,.52,0,.11+i*.335,0,c);k.cyl(.02,.46,.115,0,.2775+i*.335,0,t,4)}}};
 const inst={},dummy=new THREE.Object3D();
 function school(s){if(inst[s])return inst[s];const k=kit();B[s](k,W.schools[s].col,W.schools[s].trim);const m=new THREE.InstancedMesh(k.done(.5),written(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85})),N*N);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;g.add(m);return inst[s]={m,cur:new Float32Array(N*N),slot:new Int16Array(N*N).fill(-1),who:[]}}
 const rnd=(k,n)=>{const s=Math.sin(k*91.7+n*47.3)*43758.5;return s-Math.floor(s)};
 const lot=k=>{const j=k/N|0;const f=j<=6?2.9-.17*j:j<=13?.62-.05*(j-10):.42;return f*(.42+.75*rnd(k,1))};
 const live=new Map();
 const mm=new THREE.Matrix4();
 function place(s,k,h){const o=inst[s],[x,z]=pos(k);
  if(h<=0){const i=o.slot[k];if(i<0)return;const last=o.who.pop(),e=o.who.length;if(last!==k){o.m.getMatrixAt(e,mm);o.m.setMatrixAt(i,mm);o.who[i]=last;o.slot[last]=i}o.slot[k]=-1;o.m.count=e;o.m.instanceMatrix.needsUpdate=true;return}
  if(o.slot[k]<0){o.slot[k]=o.who.length;o.who.push(k);o.m.count=o.who.length}
  dummy.position.set(x+(rnd(k,2)-.5)*.05,GY,z+(rnd(k,3)-.5)*.05);dummy.rotation.y=(s==='faithful'||s==='ask'||s==='short')?(rnd(k,4)-.5)*.6:Math.floor(rnd(k,4)*4)*Math.PI/2;const w=PITCH*(.86+.2*rnd(k,5))*(s==='free'?1.2:1);dummy.scale.set(w,Math.max(.0001,h*lot(k)),w);dummy.updateMatrix();o.m.setMatrixAt(o.slot[k],dummy.matrix);o.m.instanceMatrix.needsUpdate=true}
 // --- notes you brought down, walled in for good
 const stoneK=kit();stoneK.box(.62,.62,.05,0,.56,0,0xffd83d,0,-.08);stoneK.box(.5,.03,.052,0,.70,.012,0x7a5a10,0,-.08);stoneK.box(.38,.03,.052,-.06,.58,.022,0x7a5a10,0,-.08);stoneK.box(.44,.03,.052,-.03,.46,.032,0x7a5a10,0,-.08);stoneK.cyl(.52,.56,.18,0,.09,0,0xf3efe4,20);stoneK.cyl(.40,.40,.19,0,.10,0,0xd8d1bf,20);
 const stoneG=stoneK.done(),stones=[];
 function stone(k){const m=new THREE.Mesh(stoneG,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}));m.castShadow=m.receiveShadow=true;const[x,z]=pos(k);m.position.set(x,GY,z);m.scale.setScalar(.001);m.userData={k,t:0,s:.78};g.add(m);stones.push(m)}
 // --- the giant word
 let word=null;const dying=[];const scafM=new THREE.MeshStandardMaterial({color:0xc98a4b,roughness:.9});
 const WZ=-.25;
 function setWord(txt,s){if(word&&word.txt===txt&&word.s===s)return;if(word){word.t=0;dying.push(word)}
  const G=new THREE.Group();G.position.set(0,GY,WZ);const S=W.schools[s];const mat=written(new THREE.MeshStandardMaterial({color:C(S.trim).lerp(C(S.col),.12),roughness:.8}),1.5),trim=new THREE.MeshStandardMaterial({color:C(S.col).lerp(C(0xffffff),.25),roughness:.8});
  let w=0;const cs=[...txt];for(const c of cs)w+=c===' '?.24:glyph(c)?glyph(c).w+.03:0;const punct=!/[A-Z5]/.test(txt);const sc=punct?3.4:Math.min(4.75/w,2.3);let x=-w*sc/2;const L=[];
  for(const c of cs){if(c===' '){x+=.24*sc;continue}const q=glyph(c);if(!q)continue;const m=new THREE.Mesh(q.geo,mat);m.castShadow=m.receiveShadow=true;m.position.set(x,.42,0);m.scale.set(sc,.001,Math.min(1.5,sc*.9));G.add(m);L.push(m);x+=(q.w+.03)*sc}
  const pw=Math.max(1.2,w*sc+.3);for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(pw+.35-i*.12,.105,1.2-i*.18),i%2?mat:trim);b.position.y=.0525+i*.105;b.castShadow=b.receiveShadow=true;G.add(b)}
  const n=Math.ceil(pw/.28)+1,H=.72*sc*(punct?.45:1)+.42,rows=Math.max(2,Math.ceil(H/.24)),sf=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),scafM,(n+rows)*2);let q=0;for(const z of[-.52,.52]){for(let i=0;i<n;i++){dummy.position.set(-pw/2+i*pw/(n-1),H/2,z);dummy.rotation.set(0,0,0);dummy.scale.set(.018,H,.018);dummy.updateMatrix();sf.setMatrixAt(q++,dummy.matrix)}for(let i=0;i<rows;i++){dummy.position.set(0,(i+1)*H/rows,z);dummy.scale.set(pw,.018,.03);dummy.updateMatrix();sf.setMatrixAt(q++,dummy.matrix)}}sf.castShadow=true;sf.scale.y=.001;G.add(sf);
  g.add(G);word={txt,s,G,L,sc,sf,t:0}}
 // --- the agents: text cursors, going about their lives
 const NA=1500,ag=new THREE.InstancedMesh(new THREE.BoxGeometry(.022,.105,.022),new THREE.MeshBasicMaterial({color:0x17181c}),NA);{const a=new Float32Array(NA*4);for(let i=0;i<NA;i++){a[i*4]=Math.random();a[i*4+1]=Math.random();a[i*4+2]=Math.random();a[i*4+3]=Math.random();ag.setMatrixAt(i,new THREE.Matrix4())}
  ag.geometry.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));ag.frustumCulled=false;ag.material.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:uni.uT,uHold:uni.uHold,uGate:uni.uGate,uDusk:uni.uDusk});s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
   attribute vec4 aS;uniform float uT;uniform vec4 uHold,uGate;`).replace('#include <begin_vertex>',`float ax=step(.5,aS.x),line=(floor(aS.y*19.)-9.)*${PITCH}+(aS.w-.5)*.11,dir=step(.5,aS.w)*2.-1.;
   float run=mod(aS.z*9.+uT*(.12+.45*fract(aS.x*13.))*dir,9.)-4.5;run+=.06*sin(uT*3.+aS.y*40.);
   vec2 p2=mix(vec2(run,line),vec2(line,run),ax);float rank=fract(aS.x*37.+aS.z*11.);
   float an=aS.y*6.2832*7.,rr=.16+.95*sqrt(fract(aS.z*17.));
   vec2 ga=uGate.xz+vec2(cos(an),sin(an))*(rr*.7+.42)*vec2(1.25,.8);float kg=smoothstep(0.,.25,uGate.w-rank);p2=mix(p2,ga,kg);
   vec2 ho=uHold.xz+vec2(cos(an),sin(an))*rr*(.65+uHold.w*.5);float kh=smoothstep(0.,.3,uHold.w*.9-fract(rank*7.3));p2=mix(p2,ho,kh);
   float bl=step(.0,sin(uT*7.+aS.w*50.)+.72);vec3 transformed=position;transformed.y=(transformed.y+.0525)*(.55+.45*bl)*(.8+.5*aS.w)+abs(sin(uT*9.+aS.x*60.))*.02;
   transformed.x+=transformed.y*.22*dir*(1.-ax)*(1.-max(kg,kh));transformed+=vec3(p2.x,${(GY+.01).toFixed(2)},p2.y);`)};ag.material.customProgramCacheKey=()=>'ag';g.add(ag)}
 // --- ground and layers
 const EDGE=5.0,gm=new THREE.Mesh(new THREE.BoxGeometry(EDGE*2,.16,EDGE*2),new THREE.MeshStandardMaterial({color:0xfff6e4,roughness:.95}));gm.position.set(0,GY-.08,0);gm.receiveShadow=true;g.add(gm);
 const LH=.46,layers=[];
 function layer(L,i){const k=kit();const r=n=>rnd(i*31+n,7);k.box(EDGE*2,LH,EDGE*2-.5,0,0,-.25,C(0xe9dcc4).lerp(C(0xc9a989),r(1)*.8).getHex());const cw=EDGE*2/N;L.col.forEach((s,c)=>{const S=s?W.schools[s]:null,x=(c-(N-1)/2)*cw;for(let q=0;q<4;q++){const h=LH*(.25+.72*r(c*9+q)),w=cw*(.16+.16*r(c*7+q+3));k.box(w,h,.30+.16*r(c+q),x+(q-1.5)*cw*.25,-LH/2+h/2,EDGE-.24,S?(q===1?S.trim:S.col):0xcdbfa8,0,0,(r(c*3+q)-.5)*.10)}});
  // a pale stone in each layer: the time, and the word that stood there
  const put=(str,x0,sc,col,right)=>{let w=0;const cs=[...str],adv=c=>c===' '?.24:glyph(c)?glyph(c).w:0;for(const c of cs)w+=adv(c);let x=right?x0-w*sc:x0;for(const c of cs){if(c!==' '&&glyph(c)){const e=glyph(c).geo.clone();e.deleteAttribute('uv');k.geo(e,col,new THREE.Matrix4().compose(new THREE.Vector3(x,(/^[.\u2026]+$/.test(str)?-.07:-.36)*sc,EDGE+.05),new THREE.Quaternion(),new THREE.Vector3(sc,sc,.2)))}x+=adv(c)*sc}return w*sc};
  const txt=L.word||'',sc=/^[.\u2026]+$/.test(txt)?.8:.40,tm=9*60+L.t-30,ts=(tm/60|0)+':'+String(tm%60).padStart(2,'0');let tw=0;for(const c of txt)tw+=(c===' '?.24:glyph(c)?glyph(c).w:0)*sc;const wd=tw+1.05;k.box(wd,LH*.80,.10,(wd-3.7)/2,0,EDGE,0xfffaf0);put(ts,-1.75,.27,0xc2301f);put(txt,-.95,sc,0x1d1c1a);
  const m=new THREE.Mesh(k.done(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));m.receiveShadow=true;m.position.y=GY-.16+LH/2;m.userData.born=0;g.add(m);layers.push(m)}
 // --- things they made, standing by the lift
 const gift=new THREE.Group();gift.position.set(0,GY,3.5);g.add(gift);const plinth=(()=>{const k=kit();k.cyl(.52,.58,.16,0,.08,0,0xffffff,28);k.cyl(.46,.46,.03,0,.175,0,0xffd83d,28);return new THREE.Mesh(k.done(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}))})();plinth.castShadow=plinth.receiveShadow=true;gift.add(plinth);
 const MK={
  bus(k){const y=0xffc928,w=0xfaf6ea,d=0x23242a;k.box(.74,.26,.28,0,.22,0,y);k.box(.72,.05,.27,0,.375,0,w);for(let i=0;i<5;i++)k.box(.105,.12,.29,-.27+i*.125,.27,0,0x8fd0e8);k.box(.02,.15,.22,.372,.27,0,0x8fd0e8);for(const x of[-.22,.22])k.cyl(.065,.065,.30,x,.09,0,d,14,Math.PI/2);k.box(.02,.035,.04,.376,.15,.09,0xffffff);k.box(.02,.035,.04,.376,.15,-.09,0xffffff);k.box(.5,.06,.005,-.06,.15,.142,0xd8433b)},
  corner(k){const w=0xf4f1ea;k.box(.7,.02,.7,0,.01,0,0xdfe7e6);k.box(.02,.34,.7,-.34,.18,0,w);k.box(.7,.34,.02,0,.18,-.34,w);k.box(.36,.34,.02,.16,.18,.05,w);k.box(.02,.34,.28,-.02,.18,.19,w);k.box(.05,.008,.5,-.18,.025,.09,0xf0713a);k.box(.52,.008,.05,.05,.025,-.16,0xf0713a);k.box(.03,.13,.03,-.18,.10,-.1,0x17181c)},
  swap(k){for(const s of[-1,1]){k.box(.34,.24,.02,s*.2,.24+s*.04,s*.08,s>0?0xffffff:0xbfe0ea,s*.25);k.box(.22,.02,.024,s*.2,.29+s*.04,s*.08,0x17181c,s*.25);k.box(.14,.02,.024,s*.2,.24+s*.04,s*.08,0x17181c,s*.25)}k.tor(.33,.016,0,.26,0,0xd8433b,2.4,Math.PI/2);k.tor(.33,.016,0,.26,0,0xd8433b,2.4,Math.PI/2,0,Math.PI)},
  alone(k){k.box(.06,.52,.06,-.2,.26,0,0xffffff);k.box(.06,.52,.06,.2,.26,0,0xffffff);k.box(.46,.06,.06,0,.55,0,0xffffff);k.box(.34,.5,.02,.12,.25,-.13,0x2f62d6,.8);k.box(.04,.17,.04,0,.085,.2,0x17181c)},
  afraid(k){k.box(.035,.15,.035,0,.08,0,0x17181c);k.tor(.30,.012,0,.02,0,0xb8c4c8,6.2832,Math.PI/2);for(let i=0;i<8;i++){const a=i/8*6.283;k.box(.05,.5,.05,Math.cos(a)*.38,.25,Math.sin(a)*.38,0x4a4f5c)}},
  hello(k){k.box(.52,.68,.03,0,.36,0,0xffffff,0,-.06);k.box(.02,.09,.035,-.18,.58,.0,0x17181c);k.box(.6,.03,.2,0,.015,0,0xd8433b)}};
 let model=null;const modelM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6});
 function setGift(id){if(model){gift.remove(model);model=null}if(id){const k=kit();MK[id](k);model=new THREE.Mesh(k.done(),modelM);model.castShadow=model.receiveShadow=true;model.position.y=.19;model.userData={t:0,id};gift.add(model)}}
 // --- shoes: all they ever saw of the people above
 const shoes=[];function shoe(id,i){const d=window.PEOPLE[id].leg.hi;const q=RIG.geo(d),p=q.attributes.position,ix=q.index,out=[];for(let a=0;a<ix.count;a+=3){const y=Math.max(p.getY(ix.getX(a)),p.getY(ix.getX(a+1)),p.getY(ix.getX(a+2)));if(y<-1.80)out.push(ix.getX(a),ix.getX(a+1),ix.getX(a+2))}q.setIndex(out);
  const G=new THREE.Group(),b=new THREE.Mesh(new THREE.BoxGeometry(.78,.2,.8),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}));b.position.y=.1;b.castShadow=b.receiveShadow=true;G.add(b);for(const s of[-1,1]){const m=new THREE.Mesh(q,RIG.paint);m.scale.set(s*1.05,1.05,1.05);m.position.set(s*.19,.2+2.17*1.05,-.18);m.castShadow=true;G.add(m)}
  G.position.set([-1.75,1.75,-2.8,2.8,-.86][i%5],GY,4.35);G.scale.setScalar(.001);G.userData.t=0;g.add(G);shoes.push(G)}
 // --- the letter
 const cv=document.createElement('canvas');cv.width=1024;cv.height=2048;const cx=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
 const SW=4.4,SH=SW*2,TOP=-.75,sg=new THREE.PlaneGeometry(SW,SH,1,24);{const p=sg.attributes.position;for(let i=0;i<p.count;i++){const v=.5-p.getY(i)/SH;p.setZ(i,Math.pow(v,3)*.7-.05)}sg.computeVertexNormals()}
 const sheetM=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true,alphaTest:.02,toneMapped:false}),sheet=new THREE.Mesh(sg,sheetM);sheet.position.set(0,TOP-SH/2,-5.5);g.add(sheet);
 const str=new THREE.Mesh(merge([-1,1].map(s=>{const b=new THREE.CylinderGeometry(.012,.012,.8,5);b.translate(s*1.9,TOP+.38,-5.55);return b})),new THREE.MeshBasicMaterial({color:0xd8392b}));g.add(str);
 let sheetH=SH*.5,lastKey='';const FONT="'Bricolage Grotesque',system-ui,sans-serif";
 function wrap(t,w){const o=[];let l='';for(const a of t.split(' ')){const n=l?l+' '+a:a;if(cx.measureText(n).width>w&&l){o.push(l);l=a}else l=n}o.push(l);return o}
 function drawLetter(lines,force){const key=lines.map(l=>l.t+(l.who||l.s||'')).join('|');if(key===lastKey&&!force)return sheetH;lastKey=key;const M=78,wd=1024-M*2;let f=66,rows,h;
  for(;f>=44;f-=2){cx.font=`500 ${f}px ${FONT}`;rows=lines.map(l=>({...l,r:wrap(l.t,wd-(l.who?22:0))}));h=250;for(const r of rows)h+=r.r.length*f*1.22+f*.55;if(h<2000)break}
  h=Math.max(760,Math.min(2048,h+40));cx.clearRect(0,0,1024,2048);cx.fillStyle='#fffdf7';cx.fillRect(0,0,1024,h);
  cx.fillStyle='#1b5fa8';cx.fillRect(M,74,58,58);cx.fillStyle='#fffdf7';cx.fillRect(M+24,84,10,38);cx.fillRect(M+10,98,38,10);cx.fillStyle='#1b5fa8';cx.font=`700 40px ${FONT}`;cx.textBaseline='middle';cx.fillText('Harbour Hospital',M+78,105);cx.textBaseline='alphabetic';
  let y=196+f;for(const r of rows){const ht=r.r.length*f*1.22;if(r.who){cx.fillStyle='#ffe14d';let yy=y;for(const l of r.r){cx.font=`500 ${f}px ${FONT}`;cx.fillRect(M-12,yy-f*.88,cx.measureText(l).width+26,f*1.16);yy+=f*1.22}}cx.fillStyle='#1d1c1a';cx.font=`500 ${f}px ${FONT}`;for(const l of r.r){cx.fillText(l,M,y);y+=f*1.22}y+=f*.55}
  tex.needsUpdate=true;sheetH=SH*h/2048;return sheetH}
 // --- each frame
 function sync(S){for(let k=0;k<N*N;k++){const p=S.plots[k];if(!p.s)continue;const s=p.told?null:p.s;const e=live.get(k);if(!e||e.s!==s){if(e&&e.s){const o=e.s;(live.get('d')||live.set('d',[]).get('d')).push({s:o,k,h:inst[o].cur[k]})}live.set(k,{s,h:s?0:0})}}}
 let anim=0;
 function update(S,dt,t){uni.uT.value=t;anim+=dt;
  if(S){sync(S);const d=live.get('d')||[];const e1=1-Math.exp(-dt*5),e2=1-Math.exp(-dt*9);
   for(let i=d.length-1;i>=0;i--){const x=d[i];if(live.get(x.k)&&live.get(x.k).s===x.s){d.splice(i,1);continue}x.h+=(0-x.h)*e2;if(x.h<.03){x.h=0;d.splice(i,1)}inst[x.s].cur[x.k]=x.h;place(x.s,x.k,x.h)}
   for(const[k,e]of live){if(k==='d'||!e.s)continue;const o=school(e.s),tg=S.plots[k].h;if(Math.abs(tg-e.h)>.004){e.h+=(tg-e.h)*e1;o.cur[k]=e.h;place(e.s,k,e.h)}}
   while(layers.length<S.layers.length)layer(S.layers[layers.length],layers.length);const n=layers.length;layers.forEach((m,i)=>{const y=GY-.16-(n-1-i+.5)*LH;m.position.y+=(y-m.position.y)*(1-Math.exp(-dt*3))})}
  if(word){word.t+=dt;const T=word.t;word.L.forEach((m,i)=>{const k=Math.min(1,Math.max(0,(T-i*.13)/1.5)),q=1-Math.pow(1-k,3);m.scale.y=Math.max(.001,word.sc*q)});const f=Math.min(1,T/.7)*(T>4.2?Math.max(0,1-(T-4.2)/1.2):1);word.sf.scale.y=Math.max(.001,f);word.sf.visible=f>.002}
  for(let i=dying.length-1;i>=0;i--){const w=dying[i];w.t+=dt;const k=Math.min(1,w.t/1.1);w.G.position.y=GY-k*k*1.9;w.L.forEach((m,j)=>{m.rotation.z=(j%2?1:-1)*k*k*.35;m.rotation.x=k*k*(j%3-1)*.4});if(k>=1){g.remove(w.G);w.G.traverse(o=>{if(o.isInstancedMesh)o.dispose()});dying.splice(i,1)}}
  for(const m of stones){m.userData.t+=dt;m.scale.setScalar(Math.max(.001,m.userData.s*(1-Math.pow(1-Math.min(1,m.userData.t/.8),3))))}
  for(const m of shoes){m.userData.t+=dt;m.scale.setScalar(Math.max(.001,1-Math.pow(1-Math.min(1,m.userData.t/1.2),3)))}
  gift.visible=!!model;if(model){const u=model.userData;u.t+=dt;const k=Math.min(1,u.t/.9);model.scale.setScalar(Math.max(.001,1.12*(1-Math.pow(1-k,3))));model.rotation.y=-.5+Math.sin(t*.5)*.35;if(u.id==='afraid')model.position.x=Math.sin(t*43)*.006;else model.position.x=0}}
 function reset(){for(const s in inst){inst[s].m.count=0;inst[s].who.length=0;inst[s].slot.fill(-1);inst[s].cur.fill(0)}live.clear();for(const a of[stones,shoes,layers]){for(const m of a)g.remove(m);a.length=0}if(word){g.remove(word.G);word=null}for(const w of dying)g.remove(w.G);dying.length=0;setGift(null);lastKey=''}
 const plotAt=(x,z)=>{const i=Math.round(x/PITCH+(N-1)/2),j=Math.round(z/PITCH+(N-1)/2);return i<0||j<0||i>=N||j>=N?null:i+j*N};
 return{group:g,uni,GY,LH,TOP,SW,pos,plotAt,setWord,stone,setGift,shoe,drawLetter,update,reset,kit,written,glyph,sheet,strings:str,sheetM,layers,stones,shoes,gift,get sheetH(){return sheetH},get word(){return word&&word.txt},lot}};
