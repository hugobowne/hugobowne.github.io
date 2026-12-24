// Barn Raising: sky, city, tower, glass and string. Everything here only draws what the simulation says.
window.BarnWorld = function (THREE) {
  const { PANES, FLOORS } = window.BarnSim, TAU = Math.PI * 2;
  const R = 7, H = 4.8, BASE = 62.4, LEAN = .70, APO = R * Math.cos(Math.PI / PANES), PW = 2 * R * Math.sin(Math.PI / PANES);
  const HUES = ['#ffab12', '#f4360f', '#f2458f', '#1652f5', '#00a08f', '#7a35ee', '#fff6d8'];   // three warm people, three cool agents, you
  const STRING = '#dcff2e';
  const C = h => new THREE.Color(h);

  const paneTex = () => { const d = new Uint8Array(PANES * (FLOORS + 1) * 4); const t = new THREE.DataTexture(d, PANES, FLOORS + 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  const U = {
    uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: C('#ffffff') }, uZen: { value: C('#4f8fd6') }, uHor: { value: C('#dcebf2') }, uGlow: { value: C('#ffd1a0') },
    uPanes: { value: paneTex() }, uFloors: { value: 0 }, uTop: { value: BASE }, uLean: { value: 0 }, uTime: { value: 0 }, uNight: { value: 0 },
    uHue: { value: HUES.map(C) }, uFill: { value: 0 },
  };
  const common = /* glsl */`
    uniform vec3 uSun, uSunCol, uZen, uHor, uGlow; uniform sampler2D uPanes; uniform float uFloors, uTop, uLean, uTime, uNight; uniform vec3 uHue[7]; uniform float uFill;
    const float TAU=6.2831853, TR=${R.toFixed(1)}, TH=${H.toFixed(1)}, TB=${BASE.toFixed(1)};
    float h11(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
    float h21(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*91.7); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
    vec3 skyBase(vec3 d){ float y=max(d.y,0.); float away=.5-.5*dot(d.xz,normalize(uSun.xz+1e-4)); vec3 hz=mix(uHor,mix(uHor,uZen,.30)*1.02,away*(1.-smoothstep(.3,.9,uSun.y))); vec3 c=mix(hz,uZen,1.-exp(-y*3.4)); float s=max(dot(d,uSun),0.);
      c=mix(c,uGlow,clamp(pow(s,10.)*.62*(1.-y),0.,1.)*(1.-smoothstep(.15,.9,uSun.y))); return c+uSunCol*pow(s,48.)*.22; }
    vec3 haze(vec3 c, vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); vec3 dir=v/d; vec3 sk=skyBase(vec3(dir.x,max(dir.y,.0),dir.z)); float k=1.-exp(-pow(max(d-80.,0.)*.0031,1.7)); return mix(c,sk,clamp(k,0.,1.)); }
    // One pane of glass: shards, each the colour of somebody who really looked at it.
    vec3 shard(vec2 uv, float id, int mask, out float lead){
      int n=0; for(int i=0;i<7;i++) if(((mask>>i)&1)==1) n++;
      float code=0.; lead=1.;
      for(int k=0;k<4;k++){ float a=h11(id*7.3+float(k)*2.1)*TAU, o=(h11(id*3.1+float(k)*5.7)-.5)*.75; float s=dot(uv-.5,vec2(cos(a),sin(a)))-o; code=code*2.+step(0.,s); lead=min(lead,abs(s)); }
      if(n==0) return vec3(.90,.94,.96);
      int pick=int(mod(code*5.+floor(h11(id+.5)*7.),float(n))); int j=0; vec3 c=vec3(1);
      for(int i=0;i<7;i++) if(((mask>>i)&1)==1){ if(j==pick) c=uHue[i]; j++; }
      float t=h11(code*13.7+id*1.9); c=mix(c,c*c,.55*t); return mix(c,vec3(1.,.97,.9),.16*h11(code*3.3+id)); }
    ivec4 paneAt(float idx,float f){ return ivec4(texelFetch(uPanes,ivec2(int(idx),int(f)),0)*255.+.5); }
    // Sunlight after it has come through the tower, for anything standing in its shadow.
    vec3 towerStain(vec3 p){
      vec2 o=p.xz,d=uSun.xz; float a=dot(d,d); if(a<1e-4) return vec3(1); float b=dot(o,d); if(b>0.) return vec3(1);
      float perp=abs(o.x*d.y-o.y*d.x)/sqrt(a); float pen=.25+length(o)*.006; if(perp>TR+pen) return vec3(1);
      float h=sqrt(max(a*TR*TR-perp*perp*a,0.)); float t=(-b-h)/a; vec3 q=p+uSun*t; float y=q.y-TB; float top=uFloors*TH;
      float edge=smoothstep(TR+pen,TR-pen,perp)*smoothstep(top+pen,top-pen,y); if(y<0.) return mix(vec3(1),vec3(.34,.37,.44),edge);
      float f=min(floor(y/TH),uFloors-1.),v=(y-f*TH)/TH; if(f<0.) return vec3(1); float g=atan(q.z,q.x)/TAU*12.; g=mod(g+12.,12.); float idx=floor(g);
      ivec4 pt=paneAt(idx,f); float lead; vec3 c=shard(vec2(g-idx,v),idx+f*12.,pt.r,lead); float bl=.02+length(o)*.0007;
      c*=mix(.35,1.,smoothstep(.0,.03+bl,lead)); c*=mix(.4,1.,smoothstep(0.,.05+bl,min(v,1.-v))); return mix(vec3(1),c*1.75+.05,edge); }
    vec3 plain(vec3 p){ return vec3(1); }
    // The same for the floor being built, under its open petals.
    vec3 petalStain(vec3 p){
      if(p.y<uTop-.4) return towerStain(p); float k=tan(uLean); float r0=${APO.toFixed(3)}+(p.y-uTop)*k; vec2 o=p.xz,d=uSun.xz; float kk=k*uSun.y;
      float a=dot(d,d)-kk*kk,b=dot(o,d)-r0*kk,c=dot(o,o)-r0*r0; float q=b*b-a*c; if(q<0.||abs(a)<1e-4) return vec3(1); q=sqrt(q); float t=(-b+q)/a; if(t<0.) return vec3(1);
      vec3 w=p+uSun*t; float v=(w.y-uTop)/(TH*cos(uLean)); if(v>1.||v<0.) return vec3(1); float g=mod(atan(w.z,w.x)/TAU*12.+12.,12.),idx=floor(g); float f=floor((uTop-TB)/TH+.5);
      ivec4 pt=paneAt(idx,f); if(pt.r==0) return vec3(.86,.9,.93); float lead; vec3 s=shard(vec2(g-idx,v),idx+f*12.,pt.r,lead); return mix(vec3(.86,.9,.93),s*1.2,float(pt.a)/255.); }
  `;
  // Give an ordinary lit material the coloured shadow and the haze.
  function dress(mat, { stain = 'towerStain', head = '', colour = '', end = '', bounce = 'reflectedLight.indirectDiffuse*=mix(vec3(1.),stn,.5);' } = {}) {
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN; varying float vSeed;').replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wP=vec4(transformed,1.); vec3 wN=objectNormal; vSeed=0.;
        #ifdef USE_INSTANCING
          wP=instanceMatrix*wP; wN=mat3(instanceMatrix)*wN; vSeed=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.311);
        #endif
        vW=(modelMatrix*wP).xyz; vWN=normalize(mat3(modelMatrix)*wN);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN; varying float vSeed;\n' + common + head)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + colour)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n vec3 stn=${stain}(vW+vWN*.05); reflectedLight.directDiffuse*=stn; ${bounce}`)
        .replace('#include <opaque_fragment>', end + '\noutgoingLight=haze(outgoingLight,vW);\n#include <opaque_fragment>');
    };
    return mat;
  }

  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#bcd6ff', '#d9c7ad', 1.2); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 520 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .25; sun.shadow.autoUpdate = false;

  // ---- sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: common + `varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d);
      if(d.y>.005){ vec2 q=d.xz/(d.y+.10)*1.1+vec2(uTime*.004,0.); float n=vn(q)*.5+vn(q*2.1+7.)*.26+vn(q*4.3+3.)*.15+vn(q*8.7)*.09; float m=smoothstep(.52,.78,n)*smoothstep(.0,.10,d.y); float lit=clamp(vn(q*2.1+uSun.xz*.35+7.)*1.1,0.,1.); vec3 cl=mix(mix(uZen,uHor,.7),uHor*.45+uSunCol*.62,.45+.55*lit); c=mix(c,cl,m*.78*(1.-uNight*.7)); }
      float s=dot(d,uSun); c+=uSunCol*smoothstep(.99925,.9996,s)*2.*(1.-uNight); c=mix(c,vec3(1.),0.);
      if(uNight>.2&&d.y>.02){ vec2 g=floor(d.xz/(d.y+.4)*130.); c+=vec3(.9,.95,1.)*step(.9965,h21(g))*(uNight-.2)*.9*smoothstep(.02,.4,d.y); }
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---- city. The river bends once round the tower; streets are the gaps between blocks.
  const riverX = z => -62 + 34 * Math.sin(z * .0125 + .6) + 12 * Math.sin(z * .031), RIVW = 17;
  const rnd = (() => { let s = 20261; return () => (s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6d2b79f5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296); })();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), dress(new THREE.MeshLambertMaterial({ color: '#d5ccbd' }), {
    head: `float rv(float z){ return -62.+34.*sin(z*.0125+.6)+12.*sin(z*.031); }`,
    colour: `float rd=abs(vW.x-rv(vW.z)); vec2 cell=mod(vW.xz+9.,18.)-9.; vec2 id=floor((vW.xz+9.)/18.); float road=min(9.-abs(cell.x),9.-abs(cell.y)); float far=length(vW.xz);
      vec3 g=mix(vec3(.50,.48,.47),vec3(.72,.67,.59),smoothstep(2.0,2.2,road)); g=mix(g,vec3(.85),.55*step(road,.09)*step(.5,fract((vW.x+vW.z)*.25)));
      float park=step(.90,h21(id+3.))*step(2.2,road); g=mix(g,vec3(.30,.42,.17)*(.8+.4*vn(vW.xz*.8)),park);
      g=mix(g,vec3(.62,.60,.50),smoothstep(230.,330.,far)); g=mix(g,vec3(.80,.74,.64),smoothstep(${(RIVW + 2.4).toFixed(1)},${(RIVW + 1.8).toFixed(1)},rd)); diffuseColor.rgb=g; bool wet=rd<${RIVW.toFixed(1)};`,
    end: `if(wet){ vec3 vd=normalize(vW-cameraPosition); vec3 n=normalize(vec3(vn(vW.xz*1.3+uTime*.5)-.5,7.,vn(vW.xz*1.1-uTime*.4+9.)-.5)); vec3 rf=reflect(vd,n); rf.y=abs(rf.y); vec3 st=towerStain(vW); float fr=.18+.7*pow(1.-abs(vd.y),3.);
      vec3 w=mix(vec3(.10,.27,.30)*(uHor*.6+uSunCol*.35),skyBase(rf),fr); w+=uSunCol*pow(max(dot(rf,uSun),0.),220.)*1.6; outgoingLight=w*mix(vec3(1),st,.8); }` }));
  ground.receiveShadow = true; scene.add(ground);

  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  const cityMat = dress(new THREE.MeshLambertMaterial({ color: '#fff' }), {
    colour: `vec3 an=abs(vWN); float isTop=step(.5,an.y); float along=an.x>an.z?vW.z:vW.x; vec2 wq=vec2(along*(.62+vSeed*.25),vW.y*.78); vec2 fw=fwidth(wq); vec2 wf=abs(fract(wq)-.5); vec2 e=.24+vec2(.10,.06)*sin(vSeed*40.);
      float win=smoothstep(e.x+fw.x,e.x-fw.x,wf.x)*smoothstep(e.y+.1+fw.y,e.y+.1-fw.y,wf.y); float blur=clamp(max(fw.x,fw.y)*1.3-.25,0.,1.); win=mix(win,.38,blur)*(1.-isTop);
      vec3 wall=diffuseColor.rgb; float wid=h21(floor(wq)+floor(vSeed*97.)); diffuseColor.rgb=mix(wall,vec3(.20,.27,.34)+.12*wid,win*.72);
      float rf=isTop*(.5+.5*vn(vW.xz*.7+vSeed*50.)); vec3 roof=vSeed<.42?vec3(.80,.40,.25):vSeed<.52?vec3(.36,.47,.22):vec3(.82,.79,.73); diffuseColor.rgb=mix(diffuseColor.rgb,roof*(.78+.35*rf),isTop); diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,9.,vW.y));`,
    end: `outgoingLight+=vec3(1.,.72,.36)*win*step(.52,wid)*uNight*.95*(1.-blur*.4);` });
  const blocks = [], trees = []; const wall = ['#efe3cd', '#f4ece0', '#e8d2b4', '#e6c7ad', '#dfdcd4', '#f2dcc6', '#d9d3c6', '#ecd9c9'];
  const hash2 = (x, y) => { const f = v => v - Math.floor(v); let a = f(x * .1031), b = f(y * .1130); const d = a * (b + 33.33) + b * (a + 33.33); a += d; b += d; return f((a + b) * a * 91.7); };
  for (let i = -17; i <= 17; i++) for (let j = -17; j <= 17; j++) {
    const cx = i * 18, cz = j * 18, d = Math.hypot(cx, cz); if (d > 310) continue; if (Math.abs(cx - riverX(cz)) < RIVW + 9) continue;
    if (hash2(i + 3, j + 3) >= .90) { for (let k = 0; k < 14; k++) trees.push([cx + (rnd() - .5) * 13, cz + (rnd() - .5) * 13, 1 + rnd() * .9]); continue; }
    if (d < 12) continue;
    const parts = rnd() < .35 ? [[0, 0, 13, 13]] : rnd() < .5 ? [[-3.4, 0, 6.2, 13], [3.4, 0, 6.2, 13]] : [[-3.4, -3.4, 6.3, 6.3], [3.4, -3.4, 6.3, 6.3], [-3.4, 3.4, 6.3, 6.3], [3.4, 3.4, 6.3, 6.3]];
    for (const [x, z, w, l] of parts) {
      const tall = Math.exp(-(((d - 95) / 70) ** 2)); let h = 7 + rnd() * 11 + (rnd() < .16 ? rnd() * 34 * tall : 0); if (d < 34) h = Math.min(h, 17); if (d > 200) h *= .75; const col = wall[rnd() * wall.length | 0];
      blocks.push([cx + x, 0, cz + z, w, h, l, col]);
      if (h > 26) blocks.push([cx + x, h, cz + z, w * .6, 3 + rnd() * 6, l * .6, col]); else if (rnd() < .6 && d < 230) blocks.push([cx + x + (rnd() - .5) * w * .5, h, cz + z + (rnd() - .5) * l * .5, 1.2 + rnd() * 1.6, 1 + rnd() * 1.4, 1.2 + rnd() * 1.6, '#e9e4da']);
      if (d < 150 && rnd() < .16) trees.push([cx + x + (rnd() - .5) * w * .6, cz + z + (rnd() - .5) * l * .6, .7, h]);
    }
    if (d < 170) for (let k = 0; k < 3; k++) if (rnd() < .6) trees.push([cx - 7.4 + k * 6, cz + 7.7, .8 + rnd() * .4]);
  }
  for (const z of [-150, -52, 34, 126, 214]) { const x = riverX(z); blocks.push([x, 1.6, z, 44, .7, 3.6, '#e8e0d0']); for (const q of [-9, 0, 9]) blocks.push([x + q, -1, z, 1.4, 3, 3.2, '#cfc6b6']); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const city = new THREE.InstancedMesh(box, cityMat, blocks.length); blocks.forEach((b, i) => { city.setMatrixAt(i, M.compose(P.set(b[0], b[1], b[2]), Q.identity(), S.set(b[3], b[4], b[5]))); city.setColorAt(i, C(b[6])); });
  city.castShadow = city.receiveShadow = true; city.frustumCulled = false; scene.add(city);
  const leaf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.25, 1).translate(0, 1.5, 0), dress(new THREE.MeshLambertMaterial({ color: '#fff' }), { colour: 'diffuseColor.rgb*=.72+.5*smoothstep(.2,2.6,vW.y)*step(vW.y,4.)+.2*vn(vW.xz*3.);' }), trees.length);
  trees.forEach((t, i) => { leaf.setMatrixAt(i, M.compose(P.set(t[0], t[3] || 0, t[1]), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i), S.set(t[2], t[2] * (1 + (i % 5) * .08), t[2]))); leaf.setColorAt(i, C(['#6d8a3c', '#587a37', '#87963f', '#4f7140'][i % 4])); }); leaf.castShadow = true; leaf.frustumCulled = false; scene.add(leaf);
  // hills on the horizon
  { const g = new THREE.BufferGeometry(), v = [], ix = []; const N = 160; for (let i = 0; i <= N; i++) { const a = i / N * TAU, h = 16 + 26 * Math.abs(Math.sin(a * 2.5 + 1) * Math.sin(a * 7.3)) + 8 * Math.sin(a * 19); v.push(Math.cos(a) * 560, -4, Math.sin(a) * 560, Math.cos(a) * 640, h, Math.sin(a) * 640); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, dress(new THREE.MeshLambertMaterial({ color: '#7f8f6d', side: THREE.DoubleSide })))); }
  // traffic: little lights and roofs moving down the avenues
  const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, .7, .75).translate(0, .4, 0), dress(new THREE.MeshLambertMaterial({ color: '#fff' }), { end: 'outgoingLight+=vec3(1.,.8,.5)*uNight*.9;' }), 170), carD = [];
  for (let i = 0; i < 170; i++) { const lane = (rnd() * 17 - 8 | 0) * 18 + 9, dir = rnd() < .5 ? 1 : -1; carD.push({ x: rnd() < .5, lane: lane + dir * .9, p: rnd() * 320, v: dir * (3 + rnd() * 5) }); cars.setColorAt(i, C(['#fff', '#e7412b', '#2d3a55', '#f5c33b', '#c9ccd0', '#fff'][i % 6])); } cars.frustumCulled = false; scene.add(cars);

  // ---- a tower: the plain fifty floors below, slabs, core, and the glass on top
  const gon = new THREE.CylinderGeometry(R + .16, R + .16, .34, PANES, 1).rotateY(Math.PI / 2).translate(0, -.17, 0);
  const paneGeo = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
  const paneAng = p => (p + .5) / PANES * TAU;
  const glassFrag = (own) => common + `
    varying vec2 vUv; varying vec3 vW,vN; flat varying float vF,vP; uniform sampler2D uExtra; uniform float uLit, uDots, uSee; uniform vec4 uHold;
    ${own ? 'uniform sampler2D uMine;' : ''}
    void main(){
      vec4 raw=texelFetch(${own ? 'uMine' : 'uPanes'},ivec2(int(vP),int(vF)),0)*255.+.5; ivec4 pt=ivec4(raw); ivec4 ex=ivec4(texelFetch(uExtra,ivec2(int(vP),int(vF)),0)*255.+.5);
      vec3 V=normalize(vW-cameraPosition); vec3 n=normalize(vN); if(dot(n,V)>0.) n=-n; float id=vP+vF*12.; float lead; float open=float(ex.g)/255.;
      int mask=pt.r; float fill=float(pt.a)/255.; vec2 wob=vUv-vec2(.5,.45); float swirl=length(wob)+.10*sin(atan(wob.y,wob.x)*5.+id);
      vec3 c=shard(vUv,id,mask,lead); int newest=ex.b; if(fill<.99&&newest>0){ float l2; vec3 prev=shard(vUv,id,mask&~(1<<(newest-1)),l2); c=mix(prev,c,smoothstep(fill*.95+.02,fill*.95-.10,swirl)); if(mask==(1<<(newest-1))) mask=swirl<fill*.95?mask:0; }
      float bare=mask==0?1.:0.; float back=max(dot(V,uSun),0.); float through=pow(back,3.);
      vec3 rf=reflect(V,n); rf.y=abs(rf.y); float ndv=abs(dot(n,V)); float fr=.05+.6*pow(1.-ndv,4.)*(1.-.7*uSee); vec3 env=skyBase(rf);
      float day=.35+.65*smoothstep(-.05,.25,uSun.y); float face=.62+.38*abs(dot(n,uSun));
      vec3 lit=c*(1.02*face*max(day,.8)+1.0*through*uSunCol+.14*uHor); lit=mix(lit,c*(1.15+.5*vUv.y),uLit*.85);
      float a=.86; if(bare>.5){ float pe=vn(vUv*vec2(9.,5.)+id)*.5+vn(vUv*31.+id)*.2; lit=mix(uHor*.55+uSunCol*.42,vec3(1),.35)*(.80+.2*pe)*day; a=mix(.24,.60,open)+.1*pe; lit=mix(lit,vec3(1.,.9,.7),uLit*.4); }
      float front=step(0.,dot(normalize(vec2(cos((vP+.5)/12.*TAU),sin((vP+.5)/12.*TAU))),cameraPosition.xz-vW.xz)); a=mix(a,min(a,.13),uSee*front); lit*=1.+.35*uSee*(1.-front);
      float ld=smoothstep(.012,.004,lead)*(1.-bare)*(1.-.75*uSee*front); lit=mix(lit,vec3(.10,.10,.14)*(1.+uLit),ld*.85); a=max(a,ld*.9);
      vec3 col=mix(lit,env,fr); a=mix(a,1.,fr*.8); col+=uSunCol*pow(max(dot(rf,uSun),0.),160.)*1.1*(1.-uNight);
      // someone has a doubt: the glass shivers
      if(ex.r>0){ float s=.5+.5*sin(uTime*13.+vUv.y*22.+vUv.x*9.); col=mix(col,vec3(1.),.45*s); a=max(a,.75); }
      // your own look
      if(uHold.x>=0.&&abs(uHold.x-vP)<.5&&abs(uHold.y-vF)<.5){ float s=uHold.z*1.3-.15; float g=exp(-pow((vUv.y*.7+vUv.x*.3-s)*9.,2.)); col=mix(col,vec3(1.,.99,.93),.35+.6*g); a=max(a,.8);
        if(uHold.w>.5){ float pth=.5+.17*sin(vUv.y*7.+id)+.05*sin(vUv.y*23.+id*2.)+.025*sin(vUv.y*61.); float dd=abs(vUv.x-pth); float br=abs(vUv.x-pth-(vUv.y-.45)*.55)+step(vUv.y,.45); float hl=max(smoothstep(.011,.003,dd),smoothstep(.009,.002,br))*smoothstep(s+.05,s-.05,vUv.y*.7+vUv.x*.3); col=mix(col,vec3(.12,.02,.04),hl); } }
      // six marks along the foot of the pane, one for each signature
      float dots=uDots*(uHold.x>=0.?1.:open); if(dots>.01){ vec2 q=vec2(vUv.x*8.-1.,(vUv.y-.10)*${(H / PW * 8).toFixed(2)}); float k=floor(q.x); if(k>=0.&&k<6.){ float r=length(vec2(fract(q.x)-.5,q.y)); int bit=(pt.g>>int(k))&1; float ring=smoothstep(.47,.41,r), core=smoothstep(.35,.29,r); vec3 dc=bit==1?mix(vec3(1.),uHue[int(k)],core):vec3(.55,.60,.66); float da=(bit==1?1.:.35)*ring*dots; col=mix(col,dc,da); a=max(a,da); } }
      // aluminium edge
      vec2 b=min(vUv,1.-vUv)*vec2(${PW.toFixed(2)},${H.toFixed(2)}); float ed=smoothstep(.13,.09,min(b.x,b.y)); float allS=ex.a>0?1.:0.; col=mix(col,mix(vec3(.80,.83,.86)*(.35+.65*day)*(.8+.3*dot(n,uSun)),vec3(.86,1.,.18),allS*open),ed); a=max(a,ed);
      gl_FragColor=vec4(haze(col,vW),a);\n#include <colorspace_fragment>\n }`;
  const glassVert = `attribute vec2 aId; varying vec2 vUv; varying vec3 vW,vN; flat varying float vF,vP; void main(){ vUv=uv; vP=aId.x; vF=aId.y; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*mat3(instanceMatrix)*vec3(0,0,1); gl_Position=projectionMatrix*viewMatrix*w; }`;

  class Tower {
    constructor(own) {
      this.group = new THREE.Group(); this.own = own; const n = PANES * (FLOORS + 1);
      this.tex = own ? paneTex() : U.uPanes.value; this.extra = paneTex(); this.lean = new Float32Array(FLOORS + 1); this.y = new Float32Array(FLOORS + 1); this.show = new Uint8Array(FLOORS + 1); this.pop = new Float32Array(n);
      const g = paneGeo.clone(); this.ids = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aId', this.ids);
      this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: glassVert, fragmentShader: glassFrag(own), uniforms: { ...U, uExtra: { value: this.extra }, uLit: { value: 0 }, uDots: { value: 1 }, uSee: { value: 0 }, uHold: { value: new THREE.Vector4(-1, -1, 0, 0) }, ...(own ? { uMine: { value: this.tex } } : {}) } });
      this.glass = new THREE.InstancedMesh(g, this.mat, n); this.glass.frustumCulled = false; this.glass.renderOrder = 5; this.group.add(this.glass);
      this.slabMat = dress(new THREE.MeshLambertMaterial({ color: '#f3efe6' }), { stain: own ? 'plain' : 'petalStain', bounce: '', colour: `float rr=length(vW.xz-vec2(${own ? 'vW.x,vW.z' : '0.,0.'})); if(vWN.y>.5){ diffuseColor.rgb*=.93+.09*vn(vW.xz*2.); } else diffuseColor.rgb*=1.02;`, end: 'outgoingLight+=vec3(1.,.80,.52)*uNight*(vWN.y<-.5?1.1:.28);' });
      this.slabs = new THREE.InstancedMesh(gon, this.slabMat, FLOORS + 2); this.slabs.frustumCulled = false; this.group.add(this.slabs);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(R, R, BASE, PANES, 1, true).rotateY(Math.PI / 2).translate(0, BASE / 2, 0), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vW,vN,vL; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader: common + `varying vec3 vW,vN,vL; void main(){ vec3 V=normalize(vW-cameraPosition); vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(n,V)>0.) n=-n; vec3 rf=reflect(V,n); vec3 env=skyBase(vec3(rf.x,abs(rf.y),rf.z)); float y=vW.y/TH; float f=fract(y); float day=.25+.75*smoothstep(-.05,.25,uSun.y);
          vec3 g=mix(vec3(.46,.60,.68)*day,env,.55+.35*pow(1.-abs(dot(n,V)),3.)); g*=.86+.2*h21(vec2(floor(y),floor(dot(n.xz,vec2(9.,4.))))); if(rf.y<0.) g=mix(g,vec3(.74,.69,.60)*day,.35); float an=atan(vL.z,vL.x)/TAU*12.; float fw=fwidth(y)+.0; float sl=smoothstep(.07+fw,.07,min(f,1.-f)); vec3 fr=vec3(.90,.89,.86)*(.4+.6*max(dot(n,uSun),0.))*day+uHor*.1; g=mix(g,fr,sl); vec3 sp=uSunCol*pow(max(dot(rf,uSun),0.),90.)*.9*(1.-uNight); g+=sp; g=mix(g,g*.35,uNight); g+=vec3(1.,.72,.38)*uNight*step(.56,h21(vec2(floor(y),floor(an*3.)+40.)))*(1.-sl)*.55; gl_FragColor=vec4(haze(g,vW),1.);\n#include <colorspace_fragment>\n }` }));
      this.group.add(stem);
      this.core = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 1, 24).translate(0, .5, 0), dress(new THREE.MeshLambertMaterial({ color: '#e7dfd0' }), { end: 'outgoingLight+=vec3(1.,.8,.5)*uNight*.35;' })); this.core.position.y = BASE; this.core.scale.y = .01; this.group.add(this.core);
      this.floors = 0; for (let i = 0; i <= FLOORS; i++) { this.y[i] = BASE + i * H; } this.slabY = Array.from({ length: FLOORS + 2 }, (_, i) => BASE + i * H); this.slabOn = new Uint8Array(FLOORS + 2); this.order = Array.from({ length: n }, (_, i) => i);
    }
    // write what the simulation knows about a floor into the glass
    paint(sim, nowFloor) {
      const d = this.tex.image.data, e = this.extra.image.data;
      for (const fl of sim.floors) for (const p of fl.panes) {
        const i = (fl.f * PANES + p.p) * 4; let m = 0, s = 0; for (const l of p.looks) m |= 1 << l.who; if (p.heldT != null) m |= 64; for (const k in p.signed) s |= 1 << k; if (p.swapped !== null) { m = 1 << p.swapped; s = 0; }
        if (d[i] !== m) { const add = m & ~d[i]; if (add) { e[i + 2] = 32 - Math.clz32(add); if (!this.own) p.fill = 0; } } d[i] = m; d[i + 1] = s;
        if (p.fill == null) p.fill = 1; d[i + 3] = Math.round(p.fill * 255);
        e[i] = fl.f === nowFloor && sim.crew.some(c => c.state === 'doubt' && c.target === p.p) ? 255 : 0; e[i + 3] = p.swapped !== null || s === 63 ? 255 : 0;
      }
      for (let f = 0; f <= FLOORS; f++) { const o = Math.round(Math.min(1, this.lean[f] / LEAN) * 255); for (let p = 0; p < PANES; p++) e[(f * PANES + p) * 4 + 1] = o; }
      this.tex.needsUpdate = this.extra.needsUpdate = true;
    }
    place(cam) {
      const n = PANES * (FLOORS + 1), gp = this.group.position; const cx = cam.x - gp.x, cz = cam.z - gp.z;
      const key = i => { const f = i / PANES | 0, a = paneAng(i % PANES); return (Math.cos(a) * cx + Math.sin(a) * cz) * .3 - Math.abs(this.y[f] + 2 - cam.y) * .02; };
      const ks = this.ks || (this.ks = new Float32Array(n)); for (let i = 0; i < n; i++) ks[i] = key(i); this.order.sort((a, b) => ks[a] - ks[b]);
      const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(); let c = 0;
      for (const i of this.order) { const f = i / PANES | 0, p = i % PANES; if (!this.show[f]) continue; const a = paneAng(p), L = this.lean[f] + (this.pop[i] || 0) * .25, ca = Math.cos(a), sa = Math.sin(a), out = (this.pop[i] || 0) * .5; const open = this.lean[f] / LEAN;
        X.set(-sa, 0, ca); Y.set(ca * Math.sin(L), Math.cos(L), sa * Math.sin(L)); Z.crossVectors(X, Y); M.makeBasis(X.multiplyScalar(PW - .04), Y.multiplyScalar(H - .34), Z); M.setPosition(ca * (APO + out), this.y[f] + .02, sa * (APO + out)); this.glass.setMatrixAt(c, M); this.ids.setXY(c, p, f); c++; }
      this.glass.count = c; this.glass.instanceMatrix.needsUpdate = this.ids.needsUpdate = true;
      let k = 0; for (let i = 0; i < FLOORS + 2; i++) if (this.slabOn[i]) this.slabs.setMatrixAt(k++, M.makeTranslation(0, this.slabY[i], 0)); this.slabs.count = k; this.slabs.instanceMatrix.needsUpdate = true;
    }
    // a finished tower, as it stood at the end
    finished(sim) { const n = sim.height(); for (let f = 0; f <= FLOORS; f++) { this.show[f] = f < n ? 1 : 0; this.lean[f] = 0; } for (let i = 0; i < FLOORS + 2; i++) this.slabOn[i] = i <= n ? 1 : 0; this.core.scale.y = Math.max(.01, n * H); for (const f of sim.floors) for (const p of f.panes) p.fill = 1; this.paint(sim, -1); this.paint(sim, -1); return n; }
  }

  // ---- cracks: a white line that wanders up and down the glass from the pane it began in
  function crackMesh(sim, pane, seed) {
    const r = k => window.BarnSim.roll(seed, pane.f * 12 + pane.p, k, 77, 1), pts = []; let k = 0; const line = (a, y, da, dy, n, w) => { for (let i = 0; i < n; i++) { const a2 = a + da * (.4 + r(k++)) + (r(k++) - .5) * .13, y2 = y + dy * (.4 + r(k++)) + (r(k++) - .5) * .5; pts.push([a, y, a2, y2, w * (1 - i / n * .75)]); if (w > .06 && r(k++) < .4) line(a2, y2, (r(k++) - .5) * .12, (r(k++) - .5) * .9, 3 + (r(k++) * 3 | 0), w * .55); a = a2; y = y2; } };
    const a0 = paneAng(pane.p) + (r(k++) - .5) * .2, y0 = BASE + pane.f * H + H * (.3 + r(k++) * .4); line(a0, y0, .02, .55, 9, .13); line(a0, y0, -.03, -.5, 7, .13); line(a0, y0, .07, .12, 4, .08); line(a0, y0, -.07, .1, 4, .08);
    const v = [], o = [], ix = [], top = BASE + sim.height() * H, on = (a, y) => { const g = ((a % TAU) + TAU) % TAU, seg = TAU / 12, m = (Math.floor(g / seg) + .5) * seg, rr = APO / Math.cos(g - m) + .07; return [Math.cos(g) * rr, Math.max(BASE + .1, Math.min(top, y)), Math.sin(g) * rr]; };
    for (const [a, y, b, z, w] of pts) { const dx = (b - a) * R, dy = z - y, l = Math.hypot(dx, dy) || 1, ux = -dy / l, uy = dx / l, i = v.length / 3; for (const [q, yy, e, wd] of [[a, y, 1, w], [a, y, -1, w], [b, z, 1, w * .85], [b, z, -1, w * .85]]) { v.push(...on(q, yy)); o.push(-Math.sin(q) * ux * e * wd, uy * e * wd, Math.cos(q) * ux * e * wd); } ix.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('off', new THREE.Float32BufferAttribute(o, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, transparent: true, vertexShader: 'attribute vec3 off; void main(){ vec4 w=modelMatrix*vec4(position,1.); w.xyz+=off*clamp(distance(w.xyz,cameraPosition)*.021,.12,3.2); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.,1.,1.,.96); }' })); m.renderOrder = 8; m.frustumCulled = false; m.userData = { n: ix.length, t: 0 }; return m;
  }

  // ---- string between two of them
  class Str {
    constructor() { const N = this.N = 22, g = new THREE.BufferGeometry(); this.v = new Float32Array(N * 2 * 3); g.setAttribute('position', new THREE.BufferAttribute(this.v, 3)); const ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: STRING, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.pts = Array.from({ length: N }, () => new THREE.Vector3()); this.pluck = 1; }
    set(a, b, cam, t, w = .062) { const n = this.N, d = new THREE.Vector3(), v = new THREE.Vector3(), side = new THREE.Vector3(), L = a.distanceTo(b); for (let i = 0; i < n; i++) { const k = i / (n - 1), p = this.pts[i]; p.lerpVectors(a, b, k); p.y -= 4 * k * (1 - k) * Math.min(.55, L * .06); p.y += Math.sin(k * Math.PI * 3) * Math.sin(t * 46) * .22 * this.pluck; } for (let i = 0; i < n; i++) { d.subVectors(this.pts[Math.min(n - 1, i + 1)], this.pts[Math.max(0, i - 1)]); v.subVectors(cam, this.pts[i]); side.crossVectors(d, v).normalize().multiplyScalar(w); const p = this.pts[i]; this.v.set([p.x + side.x, p.y + side.y, p.z + side.z, p.x - side.x, p.y - side.y, p.z - side.z], i * 6); } this.mesh.geometry.attributes.position.needsUpdate = true; }
  }

  // ---- the day. s: 0 dawn, 1 dusk, 1.3 night
  const KEYS = [
    [-.1, '#5b8ad6', '#ffc9bd', '#ffb98a', '#ffb07a', 1.6], [.04, '#4387dc', '#ffe6da', '#ffd09a', '#ffc894', 3.1], [.095, '#2f80de', '#e3eef6', '#ffe2b4', '#ffd9a4', 3.6], [.18, '#2f7fdc', '#d8ecf6', '#fff0d2', '#ffe6bd', 3.4], [.5, '#1f6fd0', '#c3e2f4', '#fffaf0', '#ffffff', 3.5],
    [.78, '#2f78cc', '#f6e8cd', '#ffe6b8', '#ffd68e', 3.4], [.93, '#4a74c4', '#ffd4ae', '#ffbe74', '#ff9d48', 3.0], [1.02, '#4f5cae', '#f3a48c', '#ff9a50', '#ff7a3a', 1.7], [1.12, '#2f3a78', '#c96a6e', '#b85a50', '#e0604a', .35], [1.3, '#0e1636', '#33386a', '#3a4680', '#3a3a70', .22]];
  function setDay(s, az0) {
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] < s) i++; const a = KEYS[i], b = KEYS[i + 1], t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))); const mixc = (u, k) => u.value.copy(C(a[k])).lerp(C(b[k]), t);
    mixc(U.uZen, 1); mixc(U.uHor, 2); mixc(U.uSunCol, 3); mixc(U.uGlow, 4); const I = a[5] + (b[5] - a[5]) * t;
    const k = Math.max(-.06, Math.min(1.12, s)), el = Math.sin(k * Math.PI) * 1.02 + .075 - Math.max(0, k - .9) * .30, az = az0 + (k - .5) * 3.5; U.uSun.value.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)); const night = U.uNight.value = Math.max(0, Math.min(1, (s - 1.02) / .22));
    sun.color.copy(U.uSunCol.value); sun.intensity = I * (night > .6 ? .5 : 1); const lp = U.uSun.value.clone(); if (lp.y < .06) lp.y = .06; if (night > .6) lp.set(.3, .7, .4); sun.position.copy(lp.normalize().multiplyScalar(260)); hemi.color.copy(U.uZen.value).lerp(U.uHor.value, .30); hemi.groundColor.set('#b9a88e').multiplyScalar(.8 - night * .68); hemi.intensity = 1.35 - night * .6;
  }
  let lastS = 9; const shadowStep = s => { if (Math.abs(s - lastS) > .004) { lastS = s; sun.shadow.needsUpdate = true; } };
  const moveCars = t => { for (let i = 0; i < carD.length; i++) { const c = carD[i], p = ((c.p + c.v * t) % 320 + 320) % 320 - 160; const x = c.x ? p : c.lane, z = c.x ? c.lane : p, wet = Math.abs(x - riverX(z)) < RIVW + 1; cars.setMatrixAt(i, M.compose(P.set(x, wet ? -9 : 0, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.x ? 0 : Math.PI / 2), S.set(1, 1, 1))); } cars.instanceMatrix.needsUpdate = true; };
  return { scene, sun, U, R, H, BASE, LEAN, APO, PW, HUES, STRING, dress, common, Tower, Str, crackMesh, setDay, shadowStep, moveCars, paneAng, gon };
};
