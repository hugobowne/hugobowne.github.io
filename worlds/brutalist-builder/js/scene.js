/* scene.js: light, materials and the site around the buildings */
const U = { uN: { value: null }, uW: { value: .5 }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uCloud: { value: .45 }, uLit: { value: 0 }, uMask: { value: null }, uFogD: { value: .0016 }, uAmb: { value: 1 }, uNight: { value: 0 }, uCam: { value: new THREE.Vector3() }, uFogS: { value: 0 } };
const SITE = 110;

/* tiling noise: r soft blotches, g grain, b vertical rain streaks, a mid-size blotches */
function noiseTex() {
  const N = 256, d = new Uint8Array(N * N * 4), R = rng(.37);
  const layer = (cx, cy) => { const g = new Float32Array(cx * cy).map(() => R()); return (x, y) => { const u = x / N * cx, v = y / N * cy, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const G = (p, q) => g[(q % cy) * cx + p % cx]; return lerp(lerp(G(i, j), G(i + 1, j), a), lerp(G(i, j + 1), G(i + 1, j + 1), a), b); }; };
  const a = [layer(5, 5), layer(11, 11), layer(23, 23), layer(47, 47)], s = [layer(37, 2), layer(83, 3), layer(171, 5)], m = [layer(16, 16), layer(37, 37), layer(80, 80)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4; d[o] = 255 * (a[0](x, y) * .45 + a[1](x, y) * .28 + a[2](x, y) * .17 + a[3](x, y) * .1); d[o + 1] = 255 * R(); d[o + 2] = 255 * (s[0](x, y) * .45 + s[1](x, y) * .35 + s[2](x, y) * .2); d[o + 3] = 255 * (m[0](x, y) * .5 + m[1](x, y) * .3 + m[2](x, y) * .2); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const SKY = `
uniform vec3 uZen,uHor,uSunC,uSunD; uniform float uCloud,uNight; uniform sampler2D uN;
vec3 skyCol(vec3 d){
  float y=max(d.y,0.); vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.75,y),.6));
  float s=max(dot(d,uSunD),0.); c+=uSunC*(pow(s,6.)*.10+pow(s,60.)*.25)*(1.-uCloud*.6);
  vec2 p=d.xz/(y+.16); float n=texture2D(uN,p*.045+.1).r*.62+texture2D(uN,p*.16+.4).a*.38;
  float k=smoothstep(.62-uCloud*.34,.86-uCloud*.22,n)*smoothstep(0.,.14,y); float th=smoothstep(.5,.85,n);
  vec3 cc=mix(uHor*1.12+uSunC*.10,uHor*.66+uZen*.12,th); c=mix(c,cc,k*(.35+.6*uCloud)); c+=uSunC*pow(s,1400.)*14.*(1.-k)*(1.-uCloud);
  c+=uNight*step(.9965,texture2D(uN,d.xz/(y+.3)*1.7).g)*.35*(1.-k)*smoothstep(.1,.4,y);
  return c; }`;
const FOGF = `
  { float fd=max(0.,length(vWP-uCam)-uFogS); float ff=1.-exp(-pow(fd*uFogD,1.35)); gl_FragColor.rgb=mix(gl_FragColor.rgb,uHor,clamp(ff,0.,1.)); }`;

function concreteMat() {
  const m = new THREE.MeshLambertMaterial({ side: THREE.FrontSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uN: U.uN, uW: U.uW, uHor: U.uHor, uCam: U.uCam, uFogD: U.uFogD, uFogS: U.uFogS, uNight: U.uNight, uLit: U.uLit });
    s.vertexShader = 'attribute vec3 aS;attribute vec4 aC;varying vec3 vS;varying vec4 vC;varying vec3 vWP;varying vec3 vWN;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vS=aS;vC=aC;vWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = `varying vec3 vS;varying vec4 vC;varying vec3 vWP;varying vec3 vWN;uniform sampler2D uN;uniform float uW,uFogD,uFogS,uNight,uLit;uniform vec3 uCam;uniform vec3 uHor;
      float h1(float n){return fract(sin(n*127.1)*43758.5453);} float ln(float x,float w,float f){return 1.-smoothstep(w,w+f,abs(x));}\n` + s.fragmentShader
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec2 st=vS.xy; float kd=floor(vS.z+.5); vec2 fw=fwidth(st)+1e-4; float w=max(fw.x,fw.y); float up=step(.6,vWN.y);
        vec4 nA=texture2D(uN,st*.023),nB=texture2D(uN,st*.19); vec3 base=pow(vC.rgb,vec3(2.2)); float ht=0.,tn=1.;
        if(kd!=3.&&kd!=6.){
          tn=.66+.60*nA.r+.10*(nB.a-.5)+.09*(texture2D(uN,st*1.3).g-.5)*(1.-smoothstep(.01,.06,w));
          if(kd==0.){ float bw=.17,x=st.x/bw,bi=floor(x),fx=fract(x)-.5; float bf=1.-smoothstep(.35,1.1,fw.x/bw); float r=h1(bi+floor((st.y+h1(bi)*3.)/3.2)*31.);
            tn*=1.+(r-.5)*.34*bf; float j=smoothstep(.40,.49,abs(fx)); tn*=1.-.30*j*bf; ht=(r*.6-j)*bf; }
          if(kd==1.){ float p=fract(st.x/.36); float bf=1.-smoothstep(.22,.8,fw.x/.36); float rb=smoothstep(.0,.1,p)-smoothstep(.55,.65,p); rb=mix(.55,rb,bf); tn*=mix(.60,1.08,rb)*(1.+.16*(nB.g-.5)*rb*bf); ht=rb*2.2*bf; }
          if(kd==2.){ tn*=1.02+.12*(texture2D(uN,st*2.3).g-.5)*(1.-smoothstep(.01,.05,w)); float jx=ln(mod(st.x+1.8,3.6)-1.8,.018,fw.x*1.2)*min(1.,.05/fw.x),jy=ln(mod(st.y+.4,3.2)-1.6,.018,fw.y*1.2)*min(1.,.05/fw.y); float j=max(jx,jy); tn*=1.-.46*j; ht=-j*.35; float pr=h1(floor((st.x+3.6)/3.6)+floor((st.y+2.)/3.2)*17.); tn*=.96+.08*pr; }
          if(kd<2.||kd==5.){ float jy=ln(mod(st.y+1.6,3.2)-1.6,.012,fw.y*1.1)*min(1.,.03/fw.y); tn*=1.-.28*jy*(1.-up); }
          if(kd==0.){ vec2 q=mod(st+vec2(.3,.5),vec2(1.2,1.6))-vec2(.6,.8); float hf=1.-smoothstep(.03,.09,w); tn*=1.-.5*(1.-smoothstep(.028,.028+w,length(q)))*hf; }
          if(kd==4.){ tn*=.82+.25*(texture2D(uN,st*.9).g-.5); }
          float sk=texture2D(uN,vec2(st.x*.075,st.y*.0052+.3)).b, sf=texture2D(uN,vec2(st.x*.31,st.y*.012)).b, ms=texture2D(uN,st*.011+.5).r;
          float run=(smoothstep(.50,.72,sk)*.55+smoothstep(.55,.78,sf)*.5)*(.35+.65*fract((st.y-.02)/3.2))*(.4+ms*1.1); float lime=smoothstep(.62,.80,texture2D(uN,vec2(st.x*.16+.5,st.y*.009)).b);
          float d=uW*(1.-up); base*=tn; base*=mix(vec3(1.),vec3(.40,.375,.345),clamp(run*d*1.9,0.,.9)); base=mix(base,base*1.22+.012,lime*d*.35);
          base*=1.-.34*d*(1.-smoothstep(0.,2.6,vWP.y))*(.5+nA.r); vec3 moss=vec3(.075,.085,.04); base=mix(base,moss,uW*.42*smoothstep(.50,.72,nA.a)*(up*.75+(1.-up)*(1.-smoothstep(0.,1.6,vWP.y))*.8)); base*=mix(1.,.80,up*uW);
        } else base*=.94+.12*nA.r;
        diffuseColor.rgb=base; float ao=vC.a;
        { vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition); float hx=dFdx(ht)*.012,hy=dFdy(ht)*.012; vec3 r1=cross(dy,normal),r2=cross(normal,dx); float dt=dot(dx,r1); vec3 g=sign(dt)*(hx*r1+hy*r2); normal=normalize(abs(dt)*normal+g); }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ao; reflectedLight.directDiffuse*=mix(1.,ao,.35); reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.60,.30)*uLit*exp(-max(0.,vWP.y)*.11)*.42*ao*step(length(vWP.xz),125.);')
      .replace('#include <tonemapping_fragment>', FOGF + '\n#include <tonemapping_fragment>');
  };
  return m;
}
function glassMat() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U }, extensions: { derivatives: true },
    vertexShader: `attribute vec3 aS;attribute vec4 aC;varying vec3 vS;varying float vA;varying vec3 vWP,vWN;void main(){vS=aS;vA=aC.a;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vWN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: SKY + `varying vec3 vS;varying float vA;varying vec3 vWP,vWN;uniform float uLit,uFogD,uFogS;uniform vec3 uCam;
      float hh(float n){return fract(sin(n*91.7)*47453.545);}
      void main(){ vec3 N=normalize(vWN),V=normalize(vWP-cameraPosition),T=normalize(cross(vec3(0.,1.,0.),N)); float rn=floor(vS.z*509.+.5); vec3 dm=vec3(3.6,3.2,5.); vec3 o=vec3(clamp(vS.xy,0.,1.4)*dm.xy,0.),d=vec3(dot(V,T),V.y,max(-dot(V,N),.02));
        vec3 t=vec3((d.x>0.?dm.x-o.x:-o.x)/(abs(d.x)<1e-4?1e-4:d.x),(d.y>0.?dm.y-o.y:-o.y)/(abs(d.y)<1e-4?1e-4:d.y),dm.z/d.z); float tm=min(t.x,min(t.y,t.z)); vec3 p=o+d*tm;
        float a=hh(rn*.131),b=hh(rn*.257+3.),c=hh(rn*.383+7.),e=hh(rn*.413+11.); vec3 wl=mix(vec3(.62,.56,.46),mix(vec3(.55,.33,.2),vec3(.40,.47,.48),step(.5,a)),step(.62,b)); vec3 rm=wl;
        if(tm==t.y) rm=d.y>0.?vec3(.7,.68,.64):vec3(.30,.22,.16); else if(tm==t.z){ float q=step(abs(p.x-1.2-a*1.2),.45)*step(p.y,2.1); rm=mix(wl*1.05,vec3(.18,.13,.1),q*.8); rm=mix(rm,vec3(.2,.17,.15),step(p.y,.85)*step(.5,c)); } 
        rm*=.45+.55*exp(-p.z*.25);
        float on=step(1.-uLit*.62,e); float gl=exp(-length(p-vec3(1.8,2.9,2.4))*.42); vec3 lamp=mix(vec3(1.,.66,.34),vec3(.95,.88,.74),step(.72,c)); vec3 day=rm*(uZen+uHor)*.16*exp(-p.z*.32);
        vec3 col=day+rm*lamp*on*(.35+2.1*gl)*1.15;
        float cv=a<.34?step(vS.x,.12+b*.55):(a<.5?step(1.-vS.x,.18+b*.4):0.); float bl=step(.80,b)*step(1.-vS.y,.2+c*.6); float fold=.78+.22*sin(vS.x*92.); vec3 fab=mix(vec3(.72,.68,.6),mix(vec3(.56,.34,.22),vec3(.52,.55,.5),step(.5,c)),step(.66,e)); float cu=max(cv,bl);
        vec3 cc=fab*mix(fold,.85+.15*step(.5,fract(vS.y*26.)),bl); col=mix(col,cc*(uHor*.30+uZen*.12)+cc*lamp*on*.75,cu);
        vec3 n2=normalize(N+T*(a-.5)*.035+vec3(0.,(b-.5)*.03,0.)); vec3 r=reflect(V,n2); float F=.055+.945*pow(1.-max(dot(-V,N),0.),4.2); vec3 sk=r.y>0.?skyCol(normalize(r)):uHor*.35;
        float city=smoothstep(.10,.02,r.y+.05*hh(floor(r.x*22.))); sk=mix(sk,uHor*.42,city*.8); col=col*(1.-F)*.9+sk*(F*1.0+.15)*mix(.45,1.,vA);
        gl_FragColor=vec4(col*mix(.55,1.,vA),1.);${FOGF}
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
}

/* the ground is one disc; a small painted map tells it where grass, building shade and lamplight fall */
const mask = document.createElement('canvas'); mask.width = mask.height = 1024; const mc = mask.getContext('2d');
let lawns = [], trees = [], lamps = [];
function groundMat() {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uN: U.uN, uW: U.uW, uHor: U.uHor, uCam: U.uCam, uFogD: U.uFogD, uFogS: U.uFogS, uMask: U.uMask, uLit: U.uLit });
    s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `varying vec3 vWP;uniform vec3 uCam;uniform sampler2D uN,uMask;uniform vec3 uHor;uniform float uFogD,uFogS,uW,uLit; float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n` + s.fragmentShader
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec2 p=vWP.xz; vec2 mu=p/${(SITE * 2).toFixed(1)}+.5; vec4 mk=vec4(0.); if(mu.x>0.&&mu.x<1.&&mu.y>0.&&mu.y<1.) mk=texture2D(uMask,vec2(mu.x,1.-mu.y));
        float w=max(fwidth(p.x),fwidth(p.y))+1e-4; vec4 a=texture2D(uN,p*.013),b=texture2D(uN,p*.11),g=texture2D(uN,p*.9);
        vec2 q=p/vec2(1.8,.9); q.x+=step(1.,mod(q.y,2.))*.5; vec2 c=floor(q),f=fract(q); float lf=1.-smoothstep(.12,.7,w); float jt=max(step(.985,f.x)+step(f.x,.015),step(.97,f.y)+step(f.y,.03)); 
        vec3 pave=vec3(.335,.325,.30)*(.72+.5*a.r+.12*(b.a-.5))*(1.+(h2(c)-.5)*.16*lf)*(1.-.35*min(jt,1.)*lf); pave=mix(pave,vec3(.10,.105,.06),uW*.35*smoothstep(.55,.78,a.a)); pave*=1.+.12*(g.g-.5)*(1.-smoothstep(.02,.1,w));
        float ed=smoothstep(.42,.58,mk.g+(b.a-.5)*.08); vec3 grass=mix(vec3(.115,.150,.045),vec3(.20,.205,.075),a.r*b.a*2.2)*(.75+.5*b.r)*(1.+.5*(g.g-.5)*(1.-smoothstep(.04,.3,w)));
        float kerb=smoothstep(.22,.32,mk.g)*(1.-smoothstep(.42,.5,mk.g)); vec3 col=mix(pave,vec3(.46,.45,.42)*(.8+.3*b.a),kerb*.8); col=mix(col,grass,ed);
        float rz=p.y-74.; float road=1.-smoothstep(5.4,5.5,abs(rz)); vec3 asph=vec3(.085,.085,.088)*(.8+.5*a.r)+.02*(g.g-.5); asph=mix(asph,vec3(.55),(1.-smoothstep(.06,.06+w,abs(rz)))*step(.5,fract(p.x/6.))*min(1.,.2/w)); col=mix(col,vec3(.42,.41,.39),(1.-smoothstep(5.8,5.9,abs(rz)))*.7); col=mix(col,asph,road);
        float far=smoothstep(${(SITE - 14).toFixed(1)},${(SITE + 30).toFixed(1)},length(p)); col=mix(col,mix(vec3(.13,.145,.085),vec3(.20,.195,.18),smoothstep(.25,.8,a.a*.6+a.r*.4)),far*(1.-road)); diffuseColor.rgb=col; float ao=1.-mk.r*.72; float pool=mk.b;`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ao; reflectedLight.directDiffuse*=mix(1.,ao,.3); reflectedLight.indirectDiffuse+=diffuseColor.rgb*pool*uLit*vec3(1.,.62,.3)*2.2;')
      .replace('#include <tonemapping_fragment>', FOGF + '\n#include <tonemapping_fragment>');
  };
  return m;
}
function leafTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), R = rng(.61);
  for (let i = 0; i < 190; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 52, px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r, l = 62 + R() * 40 - r * .1; x.fillStyle = `hsl(${72 + R() * 26},${26 + R() * 18}%,${l * .55}%)`; x.beginPath(); x.ellipse(px, py, 3 + R() * 4.5, 2 + R() * 2.2, R() * 3.14, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 2; return t;
}
const withFog = (m, sph, near = 6) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { uHor: U.uHor, uCam: U.uCam, uFogD: U.uFogD, uFogS: U.uFogS }); s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n#endif\n vWP=(modelMatrix*wq).xyz;\n#ifdef USE_INSTANCING\n if(distance(instanceMatrix[3].xyz,uCam)<' + (sph ? '20.' : near + '.') + ') gl_Position=vec4(9.,9.,9.,1.);\n#endif'); s.vertexShader = 'uniform vec3 uCam;\n' + s.vertexShader; s.fragmentShader = 'varying vec3 vWP;uniform vec3 uHor,uCam;uniform float uFogD,uFogS;\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', FOGF + '\n#include <tonemapping_fragment>'); if (sph) { s.vertexShader = 'attribute vec3 iN;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalize((viewMatrix*vec4(iN,0.)).xyz);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;'); } }; return m; };

const S = {}; const LEAVES = 9000;
function initScene(canvas) {
  const R = S.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  const sc = S.s = new THREE.Scene(); S.cam = new THREE.PerspectiveCamera(32, 1, 1, 1800); U.uN.value = noiseTex();
  S.con = concreteMat(); S.gls = glassMat();
  S.sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY + 'varying vec3 vD;void main(){vec3 d=normalize(vD);gl_FragColor=vec4(d.y<0.?uHor:skyCol(d),1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' })); S.sky.frustumCulled = false; sc.add(S.sky);
  S.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); sc.add(S.hemi);
  const L = S.sun = new THREE.DirectionalLight(0xffffff, 3); L.castShadow = true; const big = R.capabilities.maxTextureSize >= 4096 && Math.min(screen.width, screen.height) > 700; L.shadow.mapSize.set(big ? 4096 : 2048, big ? 4096 : 2048); L.shadow.bias = -.0004; L.shadow.normalBias = .12; L.shadow.radius = 1.6; sc.add(L, L.target);
  U.uMask.value = new THREE.CanvasTexture(mask); U.uMask.value.anisotropy = 4;
  const g = new THREE.Mesh(new THREE.CircleGeometry(1400, 64), groundMat()); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; S.ground = g; sc.add(g);
  S.vols = new THREE.Group(); S.joints = new THREE.Group(); sc.add(S.vols, S.joints); props();
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/* small helper: coloured boxes joined into one mesh, for people, cars, lamps */
function kit(parts) { const g = new THREE.BufferGeometry(), p = [], n = [], c = [], ix = []; for (const [x, y, z, w, h, d, cl, tw = 1, td = 1] of parts) { const b = new THREE.BoxGeometry(w, h, d), P = b.attributes.position, N = b.attributes.normal, o = p.length / 3, k = new THREE.Color(cl).convertSRGBToLinear(); for (let i = 0; i < P.count; i++) { const t = P.getY(i) > 0; p.push(P.getX(i) * (t ? tw : 1) + x, P.getY(i) + y, P.getZ(i) * (t ? td : 1) + z); n.push(N.getX(i), N.getY(i), N.getZ(i)); c.push(k.r, k.g, k.b); } for (const i of b.index.array) ix.push(i + o); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; }
function inst(geo, mat, n, cast = true) { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = cast; m.receiveShadow = false; m.frustumCulled = false; S.s.add(m); return m; }
function props() {
  const vc = withFog(new THREE.MeshLambertMaterial({ vertexColors: true })), vb0 = vc.onBeforeCompile; vc.onBeforeCompile = s => { vb0(s); s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor=vec3(color);\n#ifdef USE_INSTANCING_COLOR\n if(min(color.r,min(color.g,color.b))>.99) vColor=instanceColor;\n#endif'); }; vc.customProgramCacheKey = () => 'vc';
  const card = new THREE.PlaneGeometry(1, 1), lm = withFog(new THREE.MeshLambertMaterial({ map: leafTex(), alphaTest: .45, side: THREE.DoubleSide }), true);
  S.leaf = inst(card, lm, LEAVES); S.leafN = new THREE.InstancedBufferAttribute(new Float32Array(LEAVES * 3), 3); card.setAttribute('iN', S.leafN); S.leaf.setColorAt(0, new THREE.Color(1, 1, 1));
  const br = []; { const R = rng(.3); const cyl = (a, b, r0, r1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 6, 1, true); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); br.push(g); }; const t = V(.1, 3.4, 0); cyl(V(), t, .24, .17); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R(), e = V(Math.cos(a) * (1.2 + R()), 5 + R() * 1.8, Math.sin(a) * (1.2 + R())); cyl(t.clone().lerp(V(0, 2.8, 0), R() * .5), e, .11, .05); } }
  const tg = new THREE.BufferGeometry(), p = [], n = [], ix = []; for (const g of br) { const o = p.length / 3; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (const i of g.index.array) ix.push(i + o); } tg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); tg.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); tg.setIndex(ix);
  S.trunk = inst(tg, withFog(new THREE.MeshLambertMaterial({ color: new THREE.Color(.10, .075, .055) }), false, 21), 90);
  const W = '#ffffff', sk = '#a9785a', dk = '#3a3d46'; S.folk = inst(kit([[-.09, .42, 0, .14, .84, .17, dk], [.1, .42, .1, .14, .84, .17, dk], [0, 1.13, .03, .44, .62, .26, W, .85], [-.27, 1.12, .02, .1, .58, .13, W], [.27, 1.12, .06, .1, .58, .13, W], [0, 1.58, .04, .2, .26, .22, sk], [0, 1.70, -.01, .21, .09, .23, '#3a2a20']]), vc, 90);
  S.car = inst(kit([[0, .62, 0, 4.3, .62, 1.72, W], [-.15, 1.18, 0, 2.5, .56, 1.55, '#15191d', .72, .86], [-.15, 1.47, 0, 1.8, .05, 1.34, W], [-1.35, .33, 0, .66, .62, 1.76, '#141414'], [1.35, .33, 0, .66, .62, 1.76, '#141414'], [2.13, .7, 0, .06, .16, 1.4, '#e9e3cf'], [-2.13, .7, 0, .06, .16, 1.4, '#7a1712']]), vc, 26);
  S.post = inst(kit([[0, 2.6, 0, .13, 5.2, .13, '#3a3b3c'], [0, 5.22, 0, .5, .08, .5, '#3a3b3c']]), vc, 40); S.bulb = new THREE.MeshBasicMaterial({ color: 0xffffff }); S.head = inst(new THREE.SphereGeometry(.24, 10, 8), S.bulb, 40, false);
  S.bench = inst(kit([[0, .42, 0, 2.4, .16, .6, '#a39e92'], [-.8, .18, 0, .3, .36, .5, '#8d897f'], [.8, .18, 0, .3, .36, .5, '#8d897f']]), vc, 30);
  /* hazy city on the skyline */
  CB.reset(); bk = 0; twist(0); place(0, 0, 0, 0); const R = rng(.812), ct = []; aoM = 1; for (let i = 0; i < 520; i++) { const a = R() * TAU, d = 142 + Math.pow(R(), .75) * 640, w = 12 + R() * 30, dd = 9 + R() * 13, tall = d > 230 && R() < .13, h = tall ? 36 + R() * 60 : 6 + R() * R() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(z - 74) < 20) continue; place(x, 0, z, Math.round(R() * 6) * .52); use(TONES[R() * 5 | 0].map(q => q * .92), K.plain); for (let s = 0; s < 4; s++) { face(s, { x0: -w / 2, x1: w / 2, z0: -dd / 2, z1: dd / 2 }); aoD = false; const [p, q] = range(s, { x0: -w / 2, x1: w / 2, z0: -dd / 2, z1: dd / 2 }); wall(p, 0, q, h, 0); if (s & 1 && R() < .6) continue; const c = col; for (let y = 2.6; y < h - 2; y += 3.3) { use([88, 90, 92], K.metal); wall(p + 1, y, q - 1, y + 1.5, .08); } col = c; kind = K.plain; } plan(); use(TONES[4], K.gravel); deck(-w / 2, -dd / 2, w / 2, dd / 2, h); while (ct.length < CB.n * 2) ct.push(x, z); }
  /* anything between the viewer and the site sinks out of the way */
  place(0, 0, 0, 0); const cg = CB.geom(); cg.setAttribute('aCt', new THREE.Float32BufferAttribute(ct, 2)); const cityM = concreteMat(), obc = cityM.onBeforeCompile; cityM.onBeforeCompile = s => { obc(s); s.vertexShader = 'attribute vec2 aCt;uniform vec3 uCam;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec2 cp=uCam.xz; float t=clamp(dot(aCt,cp)/max(1.,dot(cp,cp)),0.,1.3); float d=length(aCt-cp*t); transformed.y*=smoothstep(85.,125.,d); if(d<86.) transformed.y=-5.; }'); }; cityM.customProgramCacheKey = () => 'city'; const city = new THREE.Mesh(cg, cityM); city.receiveShadow = false; S.s.add(city); S.city = city;
  const el = S.lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: new THREE.Color(0xff3c0c).convertSRGBToLinear(), depthTest: false, transparent: true, toneMapped: false })); el.renderOrder = 9; el.frustumCulled = false; S.s.add(el);
}
/* planting, people and lamps are scattered from the scheme's seed, then anything a building stands on steps aside */
let siteSeed = .5;
function seedSite(seed) {
  siteSeed = seed; const R = rng(hash(seed * 1e5, 5)); lawns = []; trees = []; lamps = [];
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + R() * .4, d = 36 + R() * 48; lawns.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, w: 16 + R() * 26, h: 12 + R() * 18, r: Math.round(R() * 4) * Math.PI / 8, c: R() < .3 }); }
  lawns = lawns.filter(l => l.z < 52); for (const l of lawns) for (let k = 0, n = 3 + R() * 4 | 0; k < n; k++) { const u = (R() - .5) * l.w * .8, v = (R() - .5) * l.h * .8, c = Math.cos(l.r), s = Math.sin(l.r); trees.push({ x: l.x + u * c - v * s, z: l.z + u * s + v * c, h: .85 + R() * .75, a: R() * 9, t: R() }); }
  for (let x = -88; x <= 88; x += 14.5) trees.push({ x: x + R() * 2, z: 65.5, h: 1 + R() * .3, a: R() * 9, t: R() }); for (let x = -84; x <= 84; x += 24) { lamps.push([x + 5, 67.2]); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .2, d = 26 + R() * 34; lamps.push([Math.cos(a) * d, Math.min(60, Math.sin(a) * d)]); }
}
function dressSite(vols, vb) {
  const F = vols.filter(v => v.y < 4).map(v => footprint(v, 0)), over = vols.map(v => [v, footprint(v, 0)]), near = (x, z, m) => F.some(p => polyDist(x, z, p) < m), R = rng(hash(siteSeed * 1e5, 9));
  /* painted map */
  const k = 1024 / (SITE * 2), tx = v => (v + SITE) * k; mc.globalCompositeOperation = 'source-over'; mc.fillStyle = '#000'; mc.fillRect(0, 0, 1024, 1024); mc.lineJoin = 'round';
  const rr = (l, g) => { mc.save(); mc.translate(tx(l.x), tx(l.z)); mc.rotate(l.r); const w = (l.w + g) * k, h = (l.h + g) * k, q = l.c ? Math.min(w, h) / 2 : 6 * k * .25; mc.beginPath(); mc.moveTo(-w / 2 + q, -h / 2); mc.arcTo(w / 2, -h / 2, w / 2, h / 2, q); mc.arcTo(w / 2, h / 2, -w / 2, h / 2, q); mc.arcTo(-w / 2, h / 2, -w / 2, -h / 2, q); mc.arcTo(-w / 2, -h / 2, w / 2, -h / 2, q); mc.closePath(); mc.fill(); mc.restore(); };
  mc.fillStyle = 'rgb(0,95,0)'; for (const l of lawns) rr(l, .9); mc.fillStyle = 'rgb(0,255,0)'; for (const l of lawns) rr(l, 0);
  const path = p => { mc.beginPath(); p.forEach((q, i) => i ? mc.lineTo(tx(q[0]), tx(q[1])) : mc.moveTo(tx(q[0]), tx(q[1]))); mc.closePath(); };
  mc.fillStyle = mc.strokeStyle = '#000'; for (const p of F) { path(p); mc.lineWidth = 11 * k; mc.stroke(); mc.fill(); }
  for (const p of F.slice(0, 6)) { const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cz = p.reduce((a, q) => a + q[1], 0) / p.length; mc.lineWidth = 3.2 * k; mc.beginPath(); mc.moveTo(tx(cx), tx(cz)); mc.lineTo(tx(cx + (cx > 0 ? 8 : -8)), tx(66)); mc.stroke(); }
  mc.globalCompositeOperation = 'lighter'; for (const [v, p] of over) { const h = v.y + (v.lift && !v.on ? baseH(v) : 0), s = h < 1 ? 1 : clamp(1 - h / 30, .15, .7); path(p); mc.fillStyle = `rgb(${200 * s | 0},0,0)`; mc.fill(); mc.strokeStyle = `rgba(${255 * s | 0},0,0,.14)`; for (const w of [2, 4, 7, 11, 16, 24]) { mc.lineWidth = w * k; mc.stroke(); } }
  const lp = lamps.filter(l => !near(l[0], l[1], 3)); for (const l of lp) { const g = mc.createRadialGradient(tx(l[0]), tx(l[1]), 0, tx(l[0]), tx(l[1]), 10 * k); g.addColorStop(0, 'rgb(0,0,230)'); g.addColorStop(.35, 'rgb(0,0,90)'); g.addColorStop(1, 'rgb(0,0,0)'); mc.fillStyle = g; mc.fillRect(tx(l[0]) - 10 * k, tx(l[1]) - 10 * k, 20 * k, 20 * k); } U.uMask.value.needsUpdate = true;
  /* trees and planters share one set of leaf cards */
  let n = 0; const c = new THREE.Color(), sc = V(), ps = V(), N = S.leafN.array; const leaf = (x, y, z, s, nx, ny, nz, h, l) => { if (n >= LEAVES) return; E3.set(R() * 6.3, R() * 6.3, R() * 6.3); Q.setFromEuler(E3); M4.compose(ps.set(x, y, z), Q, sc.set(s, s, s)); S.leaf.setMatrixAt(n, M4); c.setRGB(l * (.62 + h * .26), l * .72, l * (.60 - h * .1)); S.leaf.setColorAt(n, c); const L = Math.hypot(nx, ny, nz) || 1; N[n * 3] = nx / L; N[n * 3 + 1] = ny / L; N[n * 3 + 2] = nz / L; n++; };
  let t = 0; for (const T of trees) { if (near(T.x, T.z, 6)) continue; const s = T.h; E3.set(0, T.a, 0); M4.compose(ps.set(T.x, 0, T.z), Q.setFromEuler(E3), sc.set(s, s, s)); S.trunk.setMatrixAt(t++, M4); const r = rng(hash(T.a * 1e3, 3)); for (let i = 0; i < 46; i++) { const a = r() * TAU, e = Math.acos(1 - 1.75 * r()), q = 1.1 + 1.75 * Math.cbrt(r()), lob = 1 + .22 * Math.sin(a * 3 + T.a), dx = Math.sin(e) * Math.cos(a) * q * lob, dy = Math.cos(e) * q * 1.05, dz = Math.sin(e) * Math.sin(a) * q * lob; leaf(T.x + dx * s, (6 + dy) * s, T.z + dz * s, (1.7 + r() * .9) * s, dx, dy + .7, dz, T.t, .55 + .34 * clamp((dy + 2.4) / 4.8, 0, 1) + r() * .1); } }
  S.trunk.count = t; S.trunk.instanceMatrix.needsUpdate = true; for (const b of vb) for (let i = 0; i < 3; i++) leaf(b[0] + (R() - .5) * b[3] * .7, b[1] + (R() - .25) * b[3] * .45, b[2] + (R() - .5) * b[3] * .6, b[3] * (.9 + R() * .5), R() - .5, 1, R() - .5, R(), .6 + R() * .25);
  S.leaf.count = n; S.leaf.instanceMatrix.needsUpdate = S.leaf.instanceColor.needsUpdate = S.leafN.needsUpdate = true;
  /* people, cars, benches, lamps */
  const put = (m, i, x, y, z, a, s = 1) => { E3.set(0, a, 0); M4.compose(ps.set(x, y, z), Q.setFromEuler(E3), sc.set(s, s, s)); m.setMatrixAt(i, M4); }, done = (m, k) => { m.count = k; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  const coats = ['#a8412f', '#33475b', '#c7b48e', '#3c3f41', '#6d7a52', '#c98b2c', '#d8d4ca', '#5a3240']; let f = 0; for (let i = 0; i < 80; i++) { const a = R() * TAU, d = 12 + R() * 56, x = Math.cos(a) * d, z = clamp(Math.sin(a) * d + 8, -80, 63), g = R() < .4 ? 2 : 1, h = R() * TAU, cc = R(), c2 = R(); if (near(x, z, .8)) continue; for (let j = 0; j < g && f < 90; j++) { put(S.folk, f, x + j * .6, 0, z + j * .1, h, .94 + R() * .12); S.folk.setColorAt(f++, c.set(coats[(j ? c2 : cc) * 8 | 0]).convertSRGBToLinear()); } } done(S.folk, f);
  const paint = ['#8e2f22', '#c9c4b4', '#2e4a5c', '#b7822d', '#5c6a4c', '#222426', '#8c959a']; f = 0; for (let i = 0; i < 26; i++) { const l = i & 1, x = -100 + i * 8 + R() * 3; if (R() < .35) continue; put(S.car, f, x, 0, l ? 70.4 : 77.6, l ? Math.PI : 0); S.car.setColorAt(f++, c.set(paint[R() * 7 | 0]).convertSRGBToLinear()); } done(S.car, f);
  f = 0; for (const l of lp) { put(S.post, f, l[0], 0, l[1], 0); put(S.head, f++, l[0], 5, l[1], 0); } done(S.post, f); done(S.head, f); f = 0; for (const l of lawns) { const c0 = Math.cos(l.r), s0 = Math.sin(l.r), v = l.h / 2 + 1.6, x = l.x - v * s0, z = l.z + v * c0; if (!l.c && !near(x, z, 2)) put(S.bench, f++, x, 0, z, -l.r); } done(S.bench, f);
}

/* time of day: hour, zenith, horizon, sunlight, sun strength, sky fill, ground fill, fill strength, lit windows, exposure */
const TOD = [[4.5, '#0a1226', '#1b2740', '#8fa6d8', .30, '#33456e', '#20242c', .55, 1, 1.15], [6.2, '#3d5a86', '#e0a383', '#ffae78', 1.5, '#8fa3c4', '#6b5c50', .85, .55, 1], [8.5, '#4d80b8', '#c5d4dd', '#ffe3bd', 3.6, '#a9c4e2', '#8a8072', .95, .08, .86], [13, '#3f78b6', '#bfd2df', '#fff3e0', 4.3, '#a9c6e6', '#958c7e', 1, 0, .8], [17, '#4a7db4', '#d3d6d0', '#ffe4c2', 3.7, '#a8bfdc', '#92836f', .95, .06, .86], [19.2, '#4a5f8c', '#dba588', '#ffa263', 2.3, '#8d95bb', '#75604f', .85, .6, .98], [20.4, '#1d2c4e', '#6e6474', '#a08bc0', .4, '#5a668f', '#3f3a40', 1, .95, 1.15], [22.5, '#0a1226', '#1b2740', '#8fa6d8', .75, '#3f5480', '#2a2c33', 1.05, .8, 1.25]];
const env = { hour: 16.4, sky: 0, wear: .5 };
const SKIES = ['Cloudy', 'Clear', 'Overcast', 'Mist'];
function setSun() {
  const h = env.hour; let i = 0; while (i < TOD.length - 2 && h > TOD[i + 1][0]) i++; const a = TOD[i], b = TOD[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), C = k => new THREE.Color(a[k]).convertSRGBToLinear().lerp(new THREE.Color(b[k]).convertSRGBToLinear(), t), N = k => lerp(a[k], b[k], t);
  let zen = C(1), hor = C(2), sun = C(3), I = N(4), fill = N(7); const oc = [0, 0, 1, .85][env.sky], g = (c, m) => { const l = c.r * .3 + c.g * .5 + c.b * .2; c.lerp(new THREE.Color(l, l * 1.01, l * 1.04), m); };
  if (oc) { zen.lerp(hor, .72); g(zen, .75); g(hor, .7); zen.multiplyScalar(.95); I *= env.sky == 2 ? .10 : .22; fill *= 1.35; } U.uCloud.value = [.5, .12, 1, .8][env.sky]; U.uFogD.value = [.0026, .0019, .0045, .0125][env.sky];
  U.uZen.value.copy(zen); U.uHor.value.copy(hor); U.uSunC.value.copy(sun).multiplyScalar(Math.min(1, I * .35)); U.uLit.value = N(8); U.uNight.value = h > 21 || h < 5 ? 1 : 0;
  const nt = h < 5.4 || h > 20.1, q = nt ? .3 : clamp((h - 5.6) / 14.3, .02, .98), el = nt ? .75 : Math.sin(q * Math.PI) * .95 + .045, az = nt ? 2.2 : lerp(2.35, -1.05, q); /* swings round the front so walls are raked by light */
  const d = U.uSunD.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize(); S.sun.color.copy(sun); S.sun.intensity = I * .56; S.hemi.color.copy(C(5)); S.hemi.groundColor.copy(C(6)); if (oc) { g(S.hemi.color, .8); } S.hemi.intensity = fill * .78; S.r.toneMappingExposure = N(9); S.sunDir = d; S.bulb.color.setRGB(1, .8, .52).multiplyScalar(.35 + U.uLit.value * 2.2); U.uW.value = env.wear;
  S.s.fog = null; fitShadow();
}
function fitShadow(c = S.shC || V(0, 15, 0), r = S.shR || 80) { S.shC = c; S.shR = r; const L = S.sun, k = L.shadow.camera; L.target.position.copy(c); L.position.copy(c).addScaledVector(S.sunDir || V(0, 1, 0), 320); k.left = k.bottom = -r; k.right = k.top = r; k.near = 40; k.far = 620; k.updateProjectionMatrix(); L.target.updateMatrixWorld(); S.r.shadowMap.needsUpdate = true; }
