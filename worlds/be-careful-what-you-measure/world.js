/* The place: lake, sky, salt, travellers, instruments and the machine. Built entirely from code.
   One unit is one floor cell (two metres). Floor cell (x,z) sits at world (x-5, 0, z-7). */
window.makeWorld = function (THREE, lib, canvas, opts) {
  const { mergeGeometries, RoundedBoxGeometry, Reflector } = lib, S = window.Sim;
  const V3 = THREE.Vector3, C = h => new THREE.Color(h), TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const cellX = i => i % S.W - 5, cellZ = i => ((i / S.W) | 0) - 7;
  const R = S.rng(20);                                   // scenery only
  const LOW = -0.36;                                     // lake level

  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1;
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .05, 1400);
  scene.fog = new THREE.FogExp2(0xffffff, .0052);

  // ---------- one small tiling texture: r = crack, g = plate tint, b = soft noise ----------
  const noiseTex = (() => {
    const n = 256, cells = 9, d = new Uint8Array(n * n * 4), px = [], r = S.rng(3);
    for (let i = 0; i < cells * cells; i++) px.push([r(), r(), r()]);
    const grid = f => { const g = []; for (let i = 0; i < f * f; i++) g.push(r()); return (x, y) => { x *= f; y *= f; const X = Math.floor(x), Y = Math.floor(y), u = sm(x - X), v = sm(y - Y), q = (a, b) => g[((b + f) % f) * f + ((a + f) % f)]; return lerp(lerp(q(X, Y), q(X + 1, Y), u), lerp(q(X, Y + 1), q(X + 1, Y + 1), u), v); }; };
    const o = [grid(4), grid(8), grid(16), grid(32), grid(64)];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n, wob = (o[2](u, v) - .5) * .5, cx = u * cells + wob, cy = v * cells + (o[2](v, u) - .5) * .5; let a = 9, b = 9, id = 0; const X = Math.floor(cx), Y = Math.floor(cy);
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = px[((Y + j + cells) % cells) * cells + (X + i + cells) % cells], dx = X + i + p[0] - cx, dy = Y + j + p[1] - cy, e = Math.sqrt(dx * dx + dy * dy); if (e < a) { b = a; a = e; id = p[2]; } else if (e < b) b = e; }
      const k = (y * n + x) * 4; d[k] = clamp((b - a) * 3.2, 0, 1) * 255; d[k + 1] = id * 255; d[k + 2] = (o[0](u, v) * .4 + o[1](u, v) * .27 + o[2](u, v) * .16 + o[3](u, v) * .1 + o[4](u, v) * .07) * 255; d[k + 3] = 255;
    }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();

  // ---------- light through the day ----------  t: 0 sunrise, .5 noon, 1 sunset, 1.5 deep night, 2 sunrise
  const KEYS = [
    [0,    '#8fa6dc', '#ffcdb9', '#ffb488', 2.5, '#b7b2e8', '#f3b3a9', 1.55, 1.0, 0],
    [.22,  '#5fb2d6', '#fdeadd', '#ffe3c0', 3.3, '#b7c0f6', '#f6bfba', 1.45, 1.05, 0],
    [.5,   '#45a7cf', '#f4f1ea', '#fff0d6', 3.35, '#b9c6fa', '#f7c6c0', 1.5, 1.08, 0],
    [.8,   '#5a9fce', '#ffe3c0', '#ffd395', 3.3, '#aeb0f0', '#f5b2a4', 1.4, 1.02, 0],
    [1,    '#6660b0', '#ff9d72', '#ff8a4e', 2.7, '#a894dc', '#e98a84', 1.4, .92, .1],
    [1.16, '#2b2a72', '#c06a92', '#8f7be0', .9, '#6a62bd', '#8d5486', 1.35, .5, .6],
    [1.32, '#0d1242', '#3f3d86', '#a9bcff', 1.15, '#5560bb', '#5d4688', 1.3, .3, 1],
    [1.72, '#0d1242', '#3f3d86', '#a9bcff', 1.15, '#5560bb', '#5d4688', 1.3, .3, 1],
    [1.88, '#45509f', '#d79bb0', '#c4a4e8', .9, '#8f8ad4', '#c08aa0', 1.4, .62, .4],
    [2,    '#8fa6dc', '#ffcdb9', '#ffb488', 2.5, '#b7b2e8', '#f3b3a9', 1.55, 1.0, 0]
  ].map(k => ({ t: k[0], top: C(k[1]), hor: C(k[2]), sun: C(k[3]), si: k[4], up: C(k[5]), dn: C(k[6]), hi: k[7], lit: k[8], star: k[9] }));
  const U = { uTime: { value: 0 }, uSun: { value: new V3(0, 1, 0) }, uSunCol: { value: C('#fff') }, uTop: { value: C('#fff') }, uHor: { value: C('#fff') }, uLit: { value: 1 }, uStar: { value: 0 }, uNoise: { value: noiseTex }, uRefl: { value: 0 }, uFog: { value: .0052 }, uNight: { value: 0 } };
  const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(opts.small ? 1536 : 2048, opts.small ? 1536 : 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 2.2;
  scene.add(sun, sun.target, hemi);
  let tod = 0;
  function setTime(t) {
    tod = ((t % 2) + 2) % 2; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].t <= tod) i++;
    const a = KEYS[i], b = KEYS[i + 1], f = (tod - a.t) / (b.t - a.t);
    U.uTop.value.lerpColors(a.top, b.top, f); U.uHor.value.lerpColors(a.hor, b.hor, f); sun.color.lerpColors(a.sun, b.sun, f); sun.intensity = lerp(a.si, b.si, f);
    hemi.color.lerpColors(a.up, b.up, f); hemi.groundColor.lerpColors(a.dn, b.dn, f); hemi.intensity = lerp(a.hi, b.hi, f);
    U.uLit.value = lerp(a.lit, b.lit, f); U.uStar.value = lerp(a.star, b.star, f); U.uSunCol.value.copy(sun.color); scene.fog.color.copy(U.uHor.value);
    const day = tod <= 1.16, th = day ? lerp(.17, Math.PI - .17, clamp(tod, 0, 1)) : lerp(.5, 2.2, (tod - 1.16) / .84);
    U.uNight.value = sm((tod - 1.02) / .22) * (1 - sm((tod - 1.76) / .22));
    U.uSun.value.set(-Math.cos(th) * .95 - .22 * Math.sin(th), Math.sin(th) * .74 + .07, .50).normalize();
    if (!day) U.uSun.value.set(-Math.cos(th) * .5, .8, -.35).normalize();
  }

  const SKY = `
    uniform vec3 uTop,uHor,uSun,uSunCol; uniform float uStar,uTime,uNight; uniform sampler2D uNoise;
    vec3 skyAt(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uHor,uTop,1.-pow(1.-min(y,1.),3.2)); float s=max(dot(d,uSun),0.);
      c+=uSunCol*(pow(s,7.)*.16+pow(s,60.)*.3)*(1.-uNight*.6);
      vec2 q=d.xz/(y+.13); float n=texture2D(uNoise,q*.055+vec2(uTime*.0006,0.)).b, m=texture2D(uNoise,q*vec2(.16,.05)+n*.2).b; float cl=smoothstep(.5,.72,n*.55+m*.5)*smoothstep(.02,.2,y);
      return mix(c,mix(uHor,vec3(1.),.45*(1.-uNight))+uSunCol*.12,cl*(.55-uNight*.42)); }`;

  // ---------- sky ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; ${SKY}
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec3 d=normalize(vD); vec3 c=skyAt(d); float s=dot(d,uSun);
        c=mix(c,uSunCol*mix(2.2,1.1,uNight)+.1,smoothstep(mix(.99925,.9996,uNight),mix(.99955,.99972,uNight),s));
        if(uStar>.01&&d.y>.0){ vec2 q=vec2(atan(d.z,d.x)*90.,asin(d.y)*110.); vec2 id=floor(q); float r=h2(id); vec2 f=fract(q)-.5-(vec2(h2(id+3.),h2(id+7.))-.5)*.6; float tw=.7+.3*sin(uTime*(1.+r*2.)+r*40.); c+=step(.86,r)*smoothstep(.13*(.4+h2(id+1.)),.0,length(f*vec2(max(cos(asin(d.y)),.2),1.)))*tw*uStar*smoothstep(0.,.25,d.y); }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  // ---------- lake and evaporation pans ----------
  const lake = new Reflector(new THREE.PlaneGeometry(1600, 1600), { textureWidth: opts.small ? 420 : 760, textureHeight: opts.small ? 700 : 520, clipBias: .002, multisample: 0,
    shader: { name: 'Lake', uniforms: Object.assign({ color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, {}),
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vT; varying vec3 vP; void main(){ vT=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uRefl,uLit,uFog; varying vec4 vT; varying vec3 vP; ${SKY}
        float h1(float p){ return fract(sin(p*127.1)*43758.5453); }
        float box(vec2 p,vec2 c,vec2 b){ vec2 d=abs(p-c)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
        float land(vec2 p){ return min(box(p,vec2(0.,-.5),vec2(5.95,7.45)),box(p,vec2(0.,60.),vec2(2.95,60.))); }
        vec3 pan(float r){ return r<.2?vec3(.86,.31,.40):r<.36?vec3(.93,.50,.52):r<.5?vec3(.95,.66,.66):r<.61?vec3(.90,.56,.30):r<.71?vec3(.47,.76,.68):r<.84?vec3(.93,.86,.82):r<.93?vec3(.72,.17,.30):vec3(.93,.74,.45); }
        void main(){
          vec2 p=vP.xz; float dist=length(cameraPosition-vP); vec3 V=normalize(vP-cameraPosition);
          vec2 q=mat2(.978,-.208,.208,.978)*(p+vec2(6.,3.)); float wob=(texture2D(uNoise,p*.013).b-.5)*2.4;
          float hR=9.5; float row=floor((q.y+wob)/hR), fy=fract((q.y+wob)/hR); float wd=mix(8.,19.,h1(row+3.)); float cx=(q.x+wob*.6+h1(row)*40.)/wd; float col=floor(cx), fx=fract(cx);
          float r=h1(row*17.3+col*5.71); vec3 c=pan(r); float e=min(min(fx,1.-fx)*wd,min(fy,1.-fy)*hR);
          float home=smoothstep(15.6,14.6,length(p*vec2(1.15,.68)-vec2(0.,4.))+wob*1.2); c=mix(c,vec3(.95,.40,.49),home); e=mix(e,9.,home); float he=abs(length(p*vec2(1.15,.68)-vec2(0.,4.))+wob*1.2-15.1); e=min(e,he);
          float n=texture2D(uNoise,p*.021+vec2(uTime*.0012,0.)).b, n2=texture2D(uNoise,p*.17).b; float L0=land(p);
          c*=.74+n*.52; { float dp=smoothstep(.2,6.,L0); c=mix(mix(vec3(.60,.88,.82),c,.18+.3*n),c,smoothstep(.15,2.7,L0+(n-.5)*2.)); c=mix(c,c*vec3(.86,.72,.86),smoothstep(5.,12.,L0)*home*.7); float ca=texture2D(uNoise,p*.21+vec2(uTime*.006,-uTime*.004)).b+texture2D(uNoise,p*.23-vec2(uTime*.005,uTime*.003)).b; c+=vec3(.16,.13,.11)*smoothstep(.10,.0,abs(ca-1.02))*(1.-dp*.55); } c=mix(c,vec3(.97,.70,.70),smoothstep(.5,.75,n)*.35);
          float L=land(p), aa=max(fwidth(e),.02);
          float dyke=1.-smoothstep(.42,.42+aa+.12,e+(n2-.5)*.35);
          float crust=(1.-smoothstep(0.,1.5,e+(n2-.5)*1.2))*.35+(1.-smoothstep(.0,1.25,L+(n2-.5)*1.1))*.9+(1.-smoothstep(.4,3.4,L+(n-.5)*3.))*.3; crust=clamp(crust,0.,1.);
          vec3 salt=vec3(.98,.945,.925)*(.88+n2*.2);
          vec2 rip=(vec2(texture2D(uNoise,p*.11+vec2(uTime*.012,uTime*.007)).b,texture2D(uNoise,p*.12-vec2(uTime*.009,uTime*.013)+.4).b)-.5);
          vec3 N=normalize(vec3(rip.x*.16,1.,rip.y*.16)); vec3 Rf=reflect(V,N); Rf.y=abs(Rf.y);
          float fr=.09+.91*pow(1.-max(dot(-V,N),0.),4.); fr=clamp(fr,0.,.86);
          vec3 refl=skyAt(Rf); if(uRefl>.01){ vec4 t=vT; t.xy+=rip*.05*t.w; refl=mix(refl,texture2DProj(tDiffuse,t).rgb,uRefl); }
          vec3 amb=mix(uHor,uTop,.35); vec3 lit=(uSunCol*.62+amb*.42)*uLit;
          vec3 w=c*lit; w=mix(w,refl,fr); float sp=pow(max(dot(Rf,uSun),0.),220.)*smoothstep(.45,.8,texture2D(uNoise,p*.6+uTime*.02).b+.12); w+=uSunCol*sp*1.6*(1.-uNight*.6);
          vec3 g=salt*lit*1.08; vec3 o=mix(w,g,max(dyke,crust*.8));
          float sh=0.; for(int i=1;i<4;i++){ float h=float(i)*.11; sh=max(sh,1.-smoothstep(-.05,.12+h*.4,land(p+uSun.xz/max(uSun.y,.2)*h))); } o*=mix(vec3(1.),vec3(.66,.60,.86),sh*.62*(1.-uNight*.5));
          o*=1.-.13*smoothstep(.5,.66,texture2D(uNoise,p*.0085+uTime*.0011).b)*(1.-uNight); float f=1.-exp(-pow(dist*uFog,2.)); o=mix(o,uHor,f);
          gl_FragColor=vec4(o,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` } });
  for (const k in U) lake.material.uniforms[k] = U[k];
  lake.rotation.x = -Math.PI / 2; lake.position.y = LOW; scene.add(lake);
  { const draw = lake.onBeforeRender; lake.onBeforeRender = function (r, s, c) { if (U.uRefl.value > .01 && !lake.off) { sky.position.copy(c.position); draw.call(lake, r, s, c); } }; }

  // ---------- salt: every white thing, with trails worn into the floor and light on whatever the instrument takes in ----------
  const trailCv = document.createElement('canvas'); trailCv.width = 352; trailCv.height = 480; const tc = trailCv.getContext('2d'); tc.fillStyle = '#000'; tc.fillRect(0, 0, 352, 480);
  const trailTex = new THREE.CanvasTexture(trailCv); trailTex.flipY = false; trailTex.generateMipmaps = false; trailTex.minFilter = THREE.LinearFilter;
  const sightData = new Uint8Array(S.N * 4), sightTex = new THREE.DataTexture(sightData, S.W, S.H); sightTex.magFilter = sightTex.minFilter = THREE.LinearFilter; sightTex.needsUpdate = true;
  const UF = { uTrail: { value: trailTex }, uSight: { value: sightTex }, uGlow: { value: 0 }, uPick: { value: new THREE.Vector4(0, 0, 0, 0) } };
  function saltMaterial(bricks) {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, UF, { uNoise: U.uNoise, uNight: U.uNight, uTime: U.uTime, uSunCol: U.uSunCol, uTop: U.uTop, uHor: U.uHor, uSun: U.uSun });
      s.vertexShader = (bricks ? 'attribute float tone; varying float vTone;' : '') + 'varying vec3 vW,vG;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
 ${bricks ? 'vTone=tone+fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.61);' : ''}
        { vec4 w=vec4(transformed,1.); vec3 g=objectNormal;
        #ifdef USE_INSTANCING
          w=instanceMatrix*w; g=mat3(instanceMatrix)*g;
        #endif
        vW=(modelMatrix*w).xyz; vG=normalize(mat3(modelMatrix)*g); }`);
      s.fragmentShader = (bricks ? 'varying float vTone;' : '') + 'float vWet=0.; vec3 vSk=vec3(0.); varying vec3 vW,vG; uniform vec3 uSunCol,uTop,uHor,uSun; uniform sampler2D uNoise,uTrail,uSight; uniform float uNight,uGlow,uTime; uniform vec4 uPick;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 a=abs(vG); vec2 q=a.y>.6?vW.xz:(a.x>a.z?vW.zy:vW.xy); float n=texture2D(uNoise,q*.13).b, f=texture2D(uNoise,q*.71+.3).b, ff=texture2D(uNoise,q*2.7).b;
          vec3 c=mix(vec3(1.,.975,.94),vec3(.96,.86,.85),smoothstep(.42,.72,n)); c*=.88+f*.16+ff*.08;
          ${bricks ? `{ float t=fract(vTone*1.7); vec3 b=t<.38?vec3(1.,.955,.90):t<.64?vec3(.985,.73,.68):t<.82?vec3(.99,.83,.62):vec3(.92,.54,.53); float vein=smoothstep(.055,.0,abs(texture2D(uNoise,q*.33+vTone).b-.52)); c=b*(.84+f*.22+ff*.10); c=mix(c,vec3(.86,.45,.44),vein*.32); c=mix(c,vec3(1.,.98,.95),smoothstep(.55,.8,ff)*.35); c*=mix(.66,1.,smoothstep(.0,.30,vW.y)); }` : ''}
          if(a.y<.6){ float y=vW.y+(n-.5)*.35; float b=smoothstep(.45,.9,texture2D(uNoise,vec2(.31,y*.42)).b*1.25)*.55; ${bricks ? '' : 'c=mix(c,vec3(.93,.62,.60),b*.65); c*=mix(.84,1.,smoothstep(-.3,.5,vW.y));'} }
          ${bricks ? '' : `else if(vW.y<.02&&vW.y>-.02){ vec2 X=vW.xz; vec4 k=texture2D(uNoise,X*.095); float cr=1.-smoothstep(.0,.24,k.r), rim=smoothstep(.16,.34,k.r)*(1.-smoothstep(.34,.72,k.r));
            float inPlaza=step(X.y,6.7); vec3 plate=k.g<.22?vec3(.985,.83,.80):k.g<.36?vec3(.86,.93,.88):k.g<.52?vec3(1.,.93,.82):k.g<.64?vec3(.95,.88,.94):vec3(1.,.97,.94); c*=mix(vec3(1.),plate,.95); c=mix(c,vec3(.70,.52,.66),cr*.62); c+=rim*.05;
            vec2 e=abs(fract(X+.5)-.5); float g=smoothstep(.0,.035,min(e.x,e.y));
            // a frieze of small tiles round the court and along the road
            vec2 b0=vec2(5.66-abs(X.x),min(X.y+7.8,6.62-X.y)); float ed=inPlaza>.5?(X.y>5.9&&abs(X.x)<2.62?9.:min(b0.x,b0.y)):2.62-abs(X.x); float run=inPlaza>.5&&b0.y<b0.x?X.x:X.y;
            if(ed>.02&&ed<.46){ float v=(ed-.02)/.44, u=run*3.4; float z=abs(fract(u)-.5)*2.; vec3 t=vec3(.985,.95,.90); float m=step(abs(v-.5),.34); vec3 co=mod(floor(u),2.)<.5?vec3(.90,.36,.31):vec3(.17,.50,.52); t=mix(t,co,m*step(z,1.-abs(v-.5)*2.2)); t=mix(t,vec3(.17,.15,.36),step(abs(v-.05),.045)+step(abs(v-.95),.045)); float gr=smoothstep(.0,.05,min(fract(u),1.-fract(u))); t*=mix(.86,1.,gr)*(.82+f*.3); c=mix(c,t,.82-.34*smoothstep(.45,.7,n)); }
            // a rose of tiles where you stand to be seen
            { vec2 d=X-vec2(0.,-4.72); float r=length(d), th=atan(d.y,d.x)*2.5465; if(r<1.28){ float z=abs(fract(th)-.5)*2.; vec3 t=vec3(.985,.95,.90); t=mix(t,vec3(.95,.66,.22),step(r,1.12-.42*z)*step(.3,r)); t=mix(t,vec3(.90,.36,.31),step(r,.82-.34*z)*step(.3,r)); t=mix(t,vec3(.17,.50,.52),step(r,.30)); t=mix(t,vec3(.985,.95,.90),step(abs(r-.31),.03)); t=mix(t,vec3(.17,.15,.36),step(abs(r-1.2),.045)); float gr=min(fract(r*7.),1.-fract(r*7.)); t*=mix(.9,1.,smoothstep(0.,.12,gr))*(.82+f*.3); c=mix(c,t,.86); } }
            float wet=smoothstep(.628,.648,texture2D(uNoise,X*.047+.21).b+(k.b-.5)*.12)*(1.-smoothstep(0.,.5,.5-ed)*0.); wet*=1.-cr*.2; vec3 V=normalize(vW-cameraPosition); vec3 Rf=reflect(V,normalize(vec3((f-.5)*.05,1.,(ff-.5)*.05))); vec3 sk=mix(uHor,uTop,1.-pow(1.-clamp(Rf.y,0.,1.),2.2)); vWet=wet; vSk=sk*(.45+.55*pow(1.-clamp(-V.y,0.,1.),2.))+uSunCol*pow(max(dot(Rf,uSun),0.),90.)*1.6; c=mix(c,vec3(.72,.94,.90),wet*.5); c+=.10*smoothstep(.612,.628,texture2D(uNoise,X*.047+.21).b+(k.b-.5)*.12)*(1.-wet);
            vec2 u=vec2((X.x+5.5)/11.,(X.y+7.5)/15.); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float tr=texture2D(uTrail,u).r; tr=smoothstep(.0,.95,tr*(.72+f*.6))*(1.-smoothstep(5.9,7.4,X.y)); c=mix(c,vec3(.80,.40,.38),tr*.74); vWet*=1.-tr;
              float s=texture2D(uSight,u).r; s=smoothstep(.35,.65,s)*uGlow; c=mix(c,vec3(1.,.78,.36),s*(.46+.2*(1.-g))); c*=1.-(1.-g)*.05*(.4+uGlow);
              vec2 d=abs(X-uPick.xy); float bx=max(d.x,d.y); c=mix(c,mix(vec3(1.,.72,.25),vec3(.9,.25,.3),uPick.w),uPick.z*(smoothstep(.5,.47,bx)*.35+smoothstep(.5,.48,bx)*smoothstep(.42,.45,bx)*.65)); } }`}
          diffuseColor.rgb*=c; }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.80,.80)*.07*(1.-uNight*.7);').replace('#include <opaque_fragment>', `outgoingLight=mix(outgoingLight,outgoingLight*.62+vSk*(.52-uNight*.2),vWet*.8);\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => bricks ? 'bricks' : 'salt'; return m;
  }
  const salt = saltMaterial();
  function chunk(w, h, d, r, seg) { const g = new RoundedBoxGeometry(w, h, d, seg || 2, r), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (Math.sin(x * 9 + y * 5) + Math.sin(z * 8 - y * 7) + Math.sin(y * 11 + x * 3 - z * 4)) * .008; p.setXYZ(i, x + k, y + k * .6, z - k); } g.computeVertexNormals(); return g; }
  const slab = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, .06), salt); m.position.set(x, y - h / 2, z); m.receiveShadow = true; scene.add(m); return m; };
  slab(11.5, .7, 14.6, 0, 0, -.6); slab(12.2, .5, 15.3, 0, -.17, -.6);
  slab(5.3, .7, 110, 0, -.001, 61); slab(5.95, .5, 110, 0, -.17, 61.2);

  // salt heaps, far hills, old posts, flamingos
  let world_shrubs;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new V3(), SC = new V3(), E = new THREE.Euler();
  const setM = (mesh, i, x, y, z, ry, sx, sy, sz, rx, rz) => { Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0, 'YXZ')); mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q, SC.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz))); };
  { const g = new THREE.ConeGeometry(1, .62, 40, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .05 * Math.sin(a * 5) + .03 * Math.sin(a * 11 + y * 6); p.setXYZ(i, x * k, y > .28 ? .27 : y, z * k); } g.computeVertexNormals();
    const pts = [[-13, -19, 4.2], [-19, -25, 6], [12.5, -22, 5], [21, -31, 8.5], [17, -12, 2.6], [-30, -46, 10], [36, -52, 12], [-19, 9, 3.2], [22, 14, 4.4], [5, -40, 6], [-8, -60, 9], [60, -90, 17], [-70, -85, 18], [-52, -8, 8], [58, 2, 9], [0, -120, 16], [30, -140, 20], [-45, -150, 22], [-40, 40, 7], [44, 46, 8], [-14.5, 26, 3], [14, 33, 3.4]];
    const m = new THREE.InstancedMesh(g, salt, pts.length); pts.forEach(([x, z, s], i) => setM(m, i, x, LOW + s * .3, z, x, s, s * (.9 + (i % 3) * .12), s)); m.frustumCulled = false; scene.add(m); }
  { const n = 160, v = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, h = 9 + 26 * Math.pow(Math.abs(Math.sin(a * 3 + 1) * Math.sin(a * 7.3) * .8 + .25 * Math.sin(a * 23)), 1.3), r = 640; v.push(Math.cos(a) * r, LOW - 2, Math.sin(a) * r, Math.cos(a) * r, h, Math.sin(a) * r); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying float y; void main(){ y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 uTop,uHor; varying float y; void main(){ gl_FragColor=vec4(mix(uHor,mix(uTop,vec3(.62,.42,.62),.45),.13+.2*smoothstep(0.,30.,y)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; scene.add(m); }
  { const g = new THREE.CylinderGeometry(.06, .08, 1.5, 6); g.translate(0, .55, 0); const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0x5d4550 }), 70); let i = 0; for (const [x0, z0, dx, dz, n] of [[-9, -3, -1.1, 2.6, 18], [10, -8, 2.7, .7, 16], [9, 11, 2.4, 1.6, 16], [-8, -14, -1.3, -3, 20]]) for (let k = 0; k < n; k++) setM(m, i++, x0 + dx * k, LOW, z0 + dz * k, k, 1, .7 + R() * .5, 1, (R() - .5) * .2, (R() - .5) * .2); m.frustumCulled = false; scene.add(m); }
  const parts = (list) => mergeGeometries(list.map(([g, part]) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('part', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(part), 1)); return g; }));
  const tube = (pts, r, seg, rad) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), seg || 10, r, rad || 6);
  let birds, birdPos = [];
  { const body = new THREE.SphereGeometry(.13, 10, 8); body.scale(.75, .8, 1.35); body.translate(0, .62, 0); const tail = new THREE.ConeGeometry(.07, .2, 6); tail.rotateX(-1.9); tail.translate(0, .6, -.2); const beak = new THREE.ConeGeometry(.025, .1, 5); beak.rotateX(2.4); beak.translate(0, .83, .36);
    const g = parts([[body, 0], [tail, 0], [tube([[0, .64, .14], [0, .74, .24], [0, .92, .17], [0, 1.02, .22], [0, .97, .3], [0, .88, .33]], .022, 14, 5), 0], [beak, 2], [new THREE.CylinderGeometry(.009, .009, .62, 4).translate(.03, .28, 0), 1], [tube([[-.03, .56, 0], [-.03, .3, .1], [-.03, .42, -.08]], .009, 6, 4), 1]]);
    birds = new THREE.InstancedMesh(g, tinted({ 0: [.98, .62, .60], 1: [.85, .35, .36], 2: [.15, .1, .16] }), 22); birds.frustumCulled = false;
    for (let i = 0; i < 22; i++) { const c = [[-10.5, 1], [11, 4], [9.5, -13], [-8, 17], [7.5, 21]][i % 5]; birdPos.push([c[0] + (R() - .5) * 5, c[1] + (R() - .5) * 5, R() * 7, .8 + R() * .35]); } scene.add(birds); }

  // A Lambert material whose colour comes from a "part" number: fixed colours, or colours carried by each instance.
  function tinted(table, extra) {
    extra = extra || {}; const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: extra.double ? THREE.DoubleSide : THREE.FrontSide });
    const conv = c => { const k = new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
    m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.uniforms.uNight = U.uNight; let pick = 'vec3 T=vec3(1.);'; for (const k in table) pick += `if(abs(part-${k}.)<.5)T=${typeof table[k] === 'string' ? table[k] : conv(table[k])};`;
      s.vertexShader = `attribute float part; varying vec3 vTint; varying float vPart; uniform float uTime; ${extra.head || ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vPart=part; ${pick} vTint=T; ${extra.move || ''}`);
      s.fragmentShader = 'varying vec3 vTint; varying float vPart; uniform float uNight;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=vTint;').replace('#include <opaque_fragment>', `{ float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2); outgoingLight+=mix(diffuseColor.rgb,vec3(1.,.9,.95),.22)*rim*.42*(1.-uNight*.75); } ${extra.frag || ''}\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => JSON.stringify([table, extra]); return m;
  }
  function shadowOf(extra) { // the same bending, for the shadow
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = `attribute float part; vec3 vTint; uniform float uTime; ${extra.head}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vTint=vec3(1.); ${extra.move}`); }; m.customProgramCacheKey = () => 'shadow' + extra.head; return m; }
  const inst = (mesh, name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count * size), size); a.setUsage(THREE.DynamicDrawUsage); mesh.geometry.setAttribute(name, a); return a; };

  // ---------- life round the edges ----------
  const put = (g, mat, list, shadow) => { const m = new THREE.InstancedMesh(g, mat, list.length); list.forEach((a, i) => setM(m, i, ...a)); m.castShadow = !!shadow; m.frustumCulled = false; scene.add(m); return m; };
  { // glasswort: the red and green plant that grows in salt
    const L = []; for (let i = 0; i < 20; i++) { const a = i * 2.4, r = .05 + .2 * Math.sqrt(i / 20), h = .11 + ((i * 7) % 10) * .013, g = new THREE.CylinderGeometry(.007, .016, h, 4, 1); g.translate(0, h / 2, 0); g.rotateZ(-Math.cos(a) * r * 2.1); g.rotateX(Math.sin(a) * r * 2.1); g.translate(Math.cos(a) * r, 0, Math.sin(a) * r); L.push([g, i % 5 === 0 ? 1 : i % 3 === 0 ? 2 : 0]); }
    const shrub = parts(L), mat = tinted({ 0: [.80, .20, .27], 1: [.45, .60, .32], 2: [.93, .42, .33] }, { move: 'transformed.x+=sin(uTime*1.4+instanceMatrix[3].x*3.+instanceMatrix[3].z)*.03*position.y; vTint*=.55+position.y*3.2;' }), A = [];
    const near = (x, z, n, sx, sz, y) => { for (let i = 0; i < n; i++) A.push([x + (R() - .5) * sx, y === undefined ? LOW - .02 : y, z + (R() - .5) * sz, R() * 6, .7 + R() * .9]); };
    for (const x of [-1, 1]) { near(x * 6.35, -6, 7, .5, 3); near(x * 6.45, .6, 5, .5, 2); near(x * 6.3, 5.8, 8, .5, 1.6); near(x * 4.2, 7.4, 9, 2.6, .5); near(x * 3.25, 12.4, 6, .5, 2.2); near(x * 3.3, 19, 7, .5, 4); near(x * 3.3, 28, 6, .5, 5); near(x * 5.35, -7.55, 4, .5, .4, 0); near(x * 5.4, 6.3, 3, .3, .5, 0); }
    for (const [x, z] of [[-9, -10], [8.6, -9.4], [-7.8, 14], [8.4, 15.5], [-10.5, 6], [10.6, -2]]) near(x, z, 9, 2, 1.4); near(0, -9.1, 12, 9, .5);
    put(shrub, mat, A, true); const m = new THREE.InstancedMesh(shrub, mat, 24); m.frustumCulled = false; m.castShadow = true; m.count = 0; scene.add(m); world_shrubs = m;
  }
  let bobbing, sails; const lampAt = [];
  { // salt boats
    const hull = (() => { const n = 14, rows = [], g = new THREE.BufferGeometry(), v = [], ix = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, w = .36 * Math.pow(1 - Math.pow(Math.abs(u), 2.6), .8) + .015, k = .10 * u * u; for (const [a, y] of [[-1, .26 + k * 1.8], [-.72, .02 + k], [.72, .02 + k], [1, .26 + k * 1.8], [.86, .25 + k * 1.8], [.6, .07 + k], [-.6, .07 + k], [-.86, .25 + k * 1.8]]) v.push(a * w, y, u * 1.15); } for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const a = i * 8 + j, b = i * 8 + (j + 1) % 8; ix.push(a, b, a + 8, b, b + 8, a + 8); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
    const heap = z => { const g = new THREE.ConeGeometry(.21, .2, 9, 2); g.translate(0, .2, z); return g; }, L = [[hull, 0], [heap(-.42), 2], [heap(.02), 2], [new THREE.BoxGeometry(.5, .03, .16).translate(0, .24, .52), 1], [new THREE.CylinderGeometry(.013, .013, 1.9, 5).rotateX(1.45).rotateY(.25).translate(.16, .36, .1), 1], [new THREE.CylinderGeometry(.018, .018, .62, 5).translate(0, .5, .95), 1], [new THREE.SphereGeometry(.06, 8, 6).translate(0, .84, .95), 3]];
    const list = [[-7.1, -3.2, .06, 0], [7.2, -.5, 3.0, 1], [-7.2, 3.6, -.1, 2], [7.15, 4.6, .12, 3], [-4.15, 11.6, .1, 1], [4.3, 13.4, 3.3, 0], [-4.4, 16.6, .3, 3], [-3.6, -10.6, 1.4, 2], [4.6, -10.4, 1.8, 0], [9.6, 8.6, .8, 2], [-10.4, -6.6, .5, 3], [4.4, 22, .2, 2], [-4.4, 25, 3, 0]];
    const g = parts(L); const m = new THREE.InstancedMesh(g, tinted({ 0: 'iCol', 1: [.50, .32, .28], 2: [1, .96, .93], 3: [1, .80, .42] }, { double: true, head: 'attribute vec3 iCol;' }), list.length); const a = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3); const pal = ['#1f7f86', '#d8492f', '#f0b23a', '#34408f'].map(C); list.forEach((b, i) => { const c = pal[b[3]]; a.setXYZ(i, c.r, c.g, c.b); lampAt.push([b[0] + Math.sin(b[2]) * .95, .5, b[1] + Math.cos(b[2]) * .95, .7]); }); g.setAttribute('iCol', a); m.frustumCulled = false; m.castShadow = true; scene.add(m); bobbing = { m, list };
  }
  { // wind pumps lifting brine
    const L = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; const g = new THREE.CylinderGeometry(.03, .045, 2.5, 5); g.rotateZ(Math.cos(a) * .2); g.rotateX(-Math.sin(a) * .2); g.translate(Math.cos(a) * .3, 1.2, Math.sin(a) * .3); L.push([g, 0]); } for (const y of [.5, 1.2, 1.8]) { const k = .52 - y * .2; for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(k * 2, .035, .035); g.translate(0, y, k); g.rotateY(i * Math.PI / 2); L.push([g, 0]); } } L.push([new THREE.SphereGeometry(.14, 10, 8).translate(0, 2.5, 0), 1], [new THREE.BoxGeometry(.03, .34, .5).translate(0, 2.55, -.55), 1]);
    const at = [[-5.6, -11.8, .35, 1], [6.4, -13, -.4, 1.15], [-11.5, -1, .9, 1], [11.8, 6.5, -.8, 1.1], [-8.6, 20, .7, 1.2], [13, -8, -.5, .9]]; put(parts(L), tinted({ 0: [.46, .30, .30], 1: [.17, .16, .35] }), at.map(([x, z, r, k]) => [x, LOW, z, r, k]), true);
    const F = [[new THREE.SphereGeometry(.07, 8, 6), 1]]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = a + .62, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([Math.cos(a) * .12, Math.sin(a) * .12, 0, Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0, Math.cos(b) * .74, Math.sin(b) * .74, .12], 3)); g.computeVertexNormals(); F.push([g, i % 2 ? 2 : 0]); const q = new THREE.CylinderGeometry(.011, .011, 1.02, 4); q.translate(0, .51, 0); q.rotateZ(a - Math.PI / 2); F.push([q, 1]); }
    sails = { at, m: new THREE.InstancedMesh(parts(F), tinted({ 0: [.99, .93, .84], 1: [.40, .26, .28], 2: [.90, .40, .33] }, { double: true }), at.length) }; sails.m.castShadow = true; sails.m.frustumCulled = false; scene.add(sails.m); }
  { // lantern posts along the court with small flags strung between them
    const posts = []; for (const s of [-1, 1]) for (const z of [-7.4, -3.9, -.4, 3.1, 6.35]) posts.push([s * 5.95, z]); for (const s of [-1, 1]) for (const z of [14, 20, 26, 32]) posts.push([s * 2.85, z]);
    const g = parts([[new THREE.CylinderGeometry(.022, .034, 1.75, 7).translate(0, .85, 0), 0], [new THREE.BoxGeometry(.02, .02, .2).translate(0, 1.7, 0), 0], [new THREE.CylinderGeometry(.055, .045, .15, 6).translate(0, 1.79, 0), 1], [new THREE.ConeGeometry(.085, .07, 6).translate(0, 1.9, 0), 0]]); put(g, tinted({ 0: [.17, .16, .35], 1: [1, .84, .52] }, { frag: 'if(vPart>.5) outgoingLight+=vec3(1.,.70,.32)*uNight*1.6;' }), posts.map(([x, z]) => [x, -.16, z, 0, 1]), true); posts.forEach(([x, z]) => lampAt.push([x, 1.62, z, 1]));
    const F = []; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const z0 = [-7.4, -3.9, -.4, 3.1][k], z1 = [-3.9, -.4, 3.1, 6.35][k], n = 9; for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = 1.55 - Math.sin(u * Math.PI) * .32, z = lerp(z0, z1, u), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([s * 5.95, y, z - .12, s * 5.95, y, z + .12, s * 5.95, y - .25, z], 3)); g.computeVertexNormals(); F.push([g, (i + k) % 3]); } }
    const m = new THREE.Mesh(parts(F), tinted({ 0: [.99, .94, .86], 1: [.90, .42, .36], 2: [.20, .48, .52] }, { double: true, move: 'transformed.x+=sin(uTime*2.6+position.z*3.)*.09*step(position.y,1.5)*fract(position.y*3.+.4);' })); m.castShadow = true; scene.add(m);
  }
  { // brine jars and baskets of salt by the desk
    const jar = new THREE.LatheGeometry([[0, 0], [.09, 0], [.14, .1], [.13, .22], [.07, .29], [.085, .33]].map(p => new THREE.Vector2(...p)), 14), bas = new THREE.LatheGeometry([[0, 0], [.13, 0], [.17, .15], [.16, .16], [0, .13]].map(p => new THREE.Vector2(...p)), 14), cone = new THREE.ConeGeometry(.145, .13, 12).translate(0, .2, 0);
    put(parts([[jar, 0]]), tinted({ 0: [.12, .42, .46] }, { double: true }), [[-3.9, 0, -7.2, 0, 1.2], [-4.25, 0, -6.9, 0, .9], [-3.6, 0, -7.45, 1, .8], [4.9, 0, -6.6, 0, 1.1]], true); put(parts([[bas, 0], [cone, 1]]), tinted({ 0: [.80, .52, .30], 1: [1, .97, .94] }), [[3.7, 0, -7.2, 0, 1.2], [4.1, 0, -7.4, 0, 1], [4.2, 0, -6.95, 0, .8], [-4.8, 0, -7.3, 0, 1.1]], true); }
  // lamplight: one soft point for each lantern
  const glow = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lampAt.flatMap(a => a.slice(0, 3)), 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(lampAt.map(a => a[3]), 1)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: U.uNight, uTime: U.uTime, uH: { value: 800 } }, vertexShader: 'attribute float k; uniform float uH,uTime; varying float a; void main(){ a=k*(.85+.15*sin(uTime*3.+position.x*7.+position.z*3.)); vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(uH*2.1*projectionMatrix[1][1]/-v.z*.5,240.); }', fragmentShader: 'uniform float uNight; varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.)discard; float g=pow(1.-r,2.4)*.55+pow(1.-r,9.)*.9; gl_FragColor=vec4(vec3(1.,.62,.27)*g*a*uNight,1.); }' })); m.frustumCulled = false; scene.add(m); return m; })();
  const flock = (() => { const w = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .13, s * .30, 0, .08, 0, 0, -.12, s * .30, 0, .08, s * .62, 0, -.10, 0, 0, -.12].concat([]), 3)); if (s > 0) g.setIndex([0, 2, 1, 3, 5, 4]); else g.setIndex([0, 1, 2, 3, 4, 5]); g.computeVertexNormals(); return g; }; const body = new THREE.SphereGeometry(.07, 8, 6); body.scale(.8, .8, 2); const g = parts([[body, 0], [tube([[0, 0, .1], [0, .02, .3], [0, 0, .5]], .02, 6, 4), 0], [tube([[0, 0, -.1], [0, -.01, -.55]], .012, 4, 4), 1], [w(-1), 2], [w(1), 2]]); const m = new THREE.InstancedMesh(g, tinted({ 0: [.99, .70, .68], 1: [.85, .35, .36], 2: [.95, .40, .42] }, { double: true, move: 'if(part>1.5) transformed.y+=abs(position.x)*sin(uTime*7.+instanceMatrix[3].x*2.)*.8;' }), 9); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; })();

  // ---------- travellers ----------
  const MAXP = 40, folk = window.makeFolk(THREE);
  const srgb = h => { const c = C(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
  const FOLK_HEAD = 'attribute float part,ao; attribute vec3 iCol,iCol2,iSkin,iHair; attribute vec4 iAux; uniform float uTime; varying vec3 vTint,vTint2,vL; varying float vAo,vPat;'; // iAux: pattern, step, walking, blink
  const FOLK_MOVE = `{ float w=sin(iAux.y)*iAux.z, c=cos(iAux.y); float foot=(abs(part-4.)<.5||abs(part-14.)<.5)?1.:(abs(part-5.)<.5||abs(part-15.)<.5)?-1.:0.;
      if(foot!=0.){ float k=clamp(1.-position.y/.42,0.,1.); transformed.z+=foot*w*.085*k; transformed.y+=max(foot*c,0.)*.03*iAux.z*step(position.y,.2); }
      else if(part<2.5||part>15.5){ float h=clamp(1.-position.y/.6,0.,1.); transformed.z+=h*(w*sign(position.x)*.04-.03*iAux.z); transformed.x+=h*sin(iAux.y+position.y*9.)*.012*iAux.z+h*sin(uTime*1.3+position.y*6.+iAux.w)*.005; }
      if(part>7.5&&part<9.5){ float b=fract(uTime*.21+iAux.w); transformed.y=mix(transformed.y,ao,1.-smoothstep(.0,.012,abs(b-.5)-.004)); }
      if(position.y>.7) transformed.z+=sin(uTime*.8+iAux.w*6.)*.0025; }`;
  function folkMaterial(hi) {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: U.uTime, uNight: U.uNight, uNoise: U.uNoise, uSunCol: U.uSunCol });
      s.vertexShader = FOLK_HEAD + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vL=position; vAo=(part>7.5&&part<9.5)?1.:ao; vPat=-1.; vTint2=iCol2; vec3 T=iCol;
        if(part<.5)vPat=iAux.x; else if(part<1.5)T=iSkin; else if(part<2.5){T=iCol2;vPat=10.+iAux.x;vTint2=iCol;} else if(part<5.5)T=${srgb('#4a2f33')}; else if(part<6.5)T=${srgb('#ecc877')}; else if(part<7.5)T=iHair; else if(part<8.5)T=${srgb('#fff8ee')}; else if(part<9.5)T=${srgb('#1d1420')}; else if(part<10.5)T=mix(iSkin*vec3(.80,.52,.50),${srgb('#a83a3e')},.22); else if(part<11.5)T=${srgb('#8a4a2e')}; else if(part<12.5)T=${srgb('#fff3dc')}; else if(part<13.5)T=${srgb('#d9a441')}; else if(part<15.5)T=mix(iCol2,${srgb('#4b4668')},.6); else T=mix(iCol2,vec3(.93,.84,.72),.72);
        vTint=T; ${FOLK_MOVE}`);
      s.fragmentShader = 'varying vec3 vTint,vTint2,vL; varying float vAo,vPat; uniform float uNight; uniform vec3 uSunCol; uniform sampler2D uNoise;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 c=vTint; if(vPat>-.5){ float over=step(9.5,vPat), id=floor(vPat-10.*over+.5); float th=atan(vL.x,vL.z)*1.9099, y=vL.y; // twelve repeats round the body
          float aa=max(fwidth(y)*30.,.02), ab=max(fwidth(th)*1.2,.02), k=0.; vec3 cream=vec3(.95,.86,.70);
          #define BAND(v,w) (1.-smoothstep((w)-aa*.5,(w)+aa*.5,abs(v)))
          if(id<.5) k=BAND(fract(y*21.)-.5,.20);
          else if(id<1.5){ float z=fract(y*17.+abs(fract(th)-.5)*1.1)-.5; k=BAND(z,.17); }
          else if(id<2.5){ vec2 q=vec2(fract(th*1.+step(.5,fract(y*13.))*.5)-.5,fract(y*26.)-.5); k=1.-smoothstep(.20,.20+aa+ab,length(q*vec2(1.,.9))); }
          else if(id<3.5){ k=max(1.-smoothstep(.06,.06+ab,abs(fract(th*1.)-.5)),BAND(fract(y*20.)-.5,.07))*.85; }
          else if(id<4.5){ k=1.-smoothstep(.20,.20+ab,abs(fract(th*1.)-.5)); }
          else { vec2 q=abs(vec2(fract(th)-.5,fract(y*18.)-.5)); k=1.-smoothstep(.0,aa+ab,abs(q.x+q.y-.36)-.07); }
          if(over>.5) k*=.55; c=mix(c,vTint2,k*(over>.5?.6:.86));
          if(over<.5&&y<.215&&y>.055){ float b=(y-.055)/.16; float e=smoothstep(0.,.03,b)*(1.-smoothstep(.94,1.,b)); vec3 h=vTint2; float z=abs(fract(th*1.)-.5); h=mix(h,cream,1.-smoothstep(.0,.10,abs(b-.5+(z-.25)*1.1)-.10)); h=mix(h,cream,step(abs(b-.06),.045)+step(abs(b-.94),.045)); c=mix(c,h,e*(abs(vL.x)+abs(vL.z)>.09?1.:0.)); }
          float wv=texture2D(uNoise,vec2(th*.33,y*5.)).b; c*=.86+wv*.28; }
          diffuseColor.rgb*=c*mix(vec3(.55,.42,.60),vec3(1.),vAo); }`).replace('#include <opaque_fragment>', `{
          vec3 vd=normalize(vViewPosition); float rim=pow(1.-max(dot(vd,normal),0.),2.6);
          #if NUM_DIR_LIGHTS > 0
            float wl=dot(normal,directionalLights[0].direction)*.5+.5; outgoingLight+=diffuseColor.rgb*uSunCol*(wl*wl*.42)*(1.-uNight*.7);
          #endif
          outgoingLight+=mix(diffuseColor.rgb,vec3(1.,.9,.95),.25)*rim*.34*(1.-uNight*.75); }\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'folk'; return m;
  }
  const folkShadow = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); folkShadow.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = FOLK_HEAD.replace(/varying[^;]*;/g, '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n ${FOLK_MOVE}`); }; folkShadow.customProgramCacheKey = () => 'folkshadow';
  const people = [], folkMat = folkMaterial(); // people[kind][0] from afar, [1] close to
  for (let k = 0; k < folk.KINDS; k++) people.push([0, 1].map(hi => { const n = hi ? 7 : MAXP, m = new THREE.InstancedMesh(folk.person(k, !!hi), folkMat, n); m.castShadow = true; m.frustumCulled = false; m.customDepthMaterial = folkShadow; m.a = { col: inst(m, 'iCol', 3), col2: inst(m, 'iCol2', 3), skin: inst(m, 'iSkin', 3), hair: inst(m, 'iHair', 3), aux: inst(m, 'iAux', 4) }; m.count = 0; m.max = n; m.visible = false; scene.add(m); return m; }));

  // ---------- parasols: carried, planted by the machine, or left behind on the road ----------
  const MAXC = 260;
  const canopyG = (() => {
    const pos = [], part = [], n = 8, sub = 4, rings = [0, .3, .62, .86, 1], Y = (r, m) => 1.2 - .2 * r * r - (r > .9 ? .012 : 0) + .03 * m * r, rad = (r, m) => r * .47 * (1 - .085 * m * r);
    const at = (r, j) => { const a = j / (n * sub) * TAU, f = (j % sub) / sub, m = 4 * f * (1 - f), k = rad(r, m); return [Math.cos(a) * k, Y(r, m), Math.sin(a) * k]; };
    for (let j = 0; j < n * sub; j++) for (let i = 0; i < rings.length - 1; i++) { const a = at(rings[i], j), b = at(rings[i + 1], j), c = at(rings[i + 1], j + 1), d = at(rings[i], j + 1); pos.push(...a, ...c, ...b, ...(i ? [...a, ...d, ...c] : [])); const p = i === 3 ? 1 : (Math.floor(j / sub) % 2 ? 3 : 0); for (let k = 0; k < (i ? 6 : 3); k++) part.push(p); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 1));
    const rest = parts([[new THREE.CylinderGeometry(.009, .009, 1.24, 6).translate(0, .62, 0), 2], [new THREE.SphereGeometry(.018, 8, 6).translate(0, 1.245, 0), 2]]); return mergeGeometries([g, rest]);
  })();
  const CM = { double: true, head: 'attribute vec3 iCol; attribute float iOpen;', move: '{ if(part<1.5||part>2.5){ float o=iOpen; transformed.xz*=mix(.115,1.,o); transformed.y=1.2-(1.2-position.y)*mix(3.2,1.,o)+sin(uTime*2.+position.x*8.+iCol.r*30.)*.008*o*step(.3,length(position.xz)); vTint*=mix(.62,1.,o); } }', frag: 'if(!gl_FrontFacing&&vPart<1.5||!gl_FrontFacing&&vPart>2.5) outgoingLight+=diffuseColor.rgb*mix(.62,.12,uNight);' };
  const parasols = new THREE.InstancedMesh(canopyG, tinted({ 0: 'iCol', 1: [.99, .95, .88], 2: [.36, .22, .2], 3: 'mix(iCol,vec3(1.,.93,.84),.22)' }, CM), MAXC); parasols.castShadow = true; parasols.receiveShadow = false; parasols.frustumCulled = false; parasols.count = 0;
  parasols.customDepthMaterial = shadowOf(CM); parasols.a = { col: inst(parasols, 'iCol', 3), open: inst(parasols, 'iOpen', 1) }; scene.add(parasols);

  // ---------- salt blocks and floor marks ----------
  const brickG = (() => { const r = S.rng(11), list = [], H = .385; for (let c = 0; c < 3; c++) for (let b = 0; b < 2; b++) { const along = c % 2, L = .5 + (r() - .5) * .16, len = (b ? 1 - L : L) * .985 - .016, off = (b ? .5 - (1 - L) / 2 : -.5 + L / 2) * .985; const g = new RoundedBoxGeometry(along ? .965 + r() * .03 : len, H - .014, along ? len : .965 + r() * .03, 2, .035); g.translate(along ? (r() - .5) * .02 : off, -.58 + H * (c + .5), along ? off : (r() - .5) * .02); g.rotateY((r() - .5) * .035);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.sin(x * 23 + z * 17 + c * 5) * Math.sin(y * 19 + x * 11 - z * 7) * .012; p.setXYZ(i, x + k, y + k * .5, z - k); } g.computeVertexNormals(); g.setAttribute('tone', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(r()), 1)); list.push(g); } return mergeGeometries(list); })();
  const brick = saltMaterial(true); const blocks = new THREE.InstancedMesh(brickG, brick, 150); blocks.castShadow = blocks.receiveShadow = true; blocks.frustumCulled = false; blocks.count = 0; scene.add(blocks);
  const inkMat = new THREE.MeshPhongMaterial({ color: 0x23214a, specular: 0x8c88c8, shininess: 38 }), brass = new THREE.MeshPhongMaterial({ color: 0xd9a441, specular: 0xffe6a8, shininess: 60, emissive: 0x3a2206 }), enamel = new THREE.MeshPhongMaterial({ color: 0xfffaf2, specular: 0x666666, shininess: 50 });
  const marks = new THREE.InstancedMesh(mergeGeometries([new THREE.TorusGeometry(.33, .035, 8, 32).rotateX(Math.PI / 2).toNonIndexed(), new THREE.SphereGeometry(.05, 8, 5).scale(.8, .3, 1.7).translate(-.08, .015, 0).toNonIndexed(), new THREE.SphereGeometry(.05, 8, 5).scale(.8, .3, 1.7).translate(.08, .015, 0).toNonIndexed()]), brass, 60); marks.receiveShadow = true; marks.frustumCulled = false; marks.count = 0; scene.add(marks);

  // ---------- desk ----------
  const desk = new THREE.Group(); { const b = new THREE.Mesh(chunk(1.5, .46, .5, .06, 2), salt); b.position.y = .23; const t = new THREE.Mesh(new RoundedBoxGeometry(1.7, .06, .62, 2, .025), inkMat); t.position.y = .49; const st = new THREE.Mesh(new THREE.CylinderGeometry(.1, .13, .16, 20), brass); st.position.set(.42, .6, .05); desk.stamp = st; const hd = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), inkMat); hd.position.y = .14; st.add(hd); desk.add(b, t, st); desk.position.set(0, 0, -6); desk.traverse(o => { o.castShadow = o.receiveShadow = true; }); scene.add(desk); }

  // ---------- the four instruments ----------
  const shadowy = g => { g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; };
  const mesh = (g, m, x, y, z) => { const k = new THREE.Mesh(g, m); k.position.set(x || 0, y || 0, z || 0); return k; };
  const lathe = (pts, n) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n || 28);
  const plinth = () => mesh(lathe([[0, .1], [.2, .1], [.22, .06], [.27, .05], [.28, 0]], 24), inkMat);
  const tools = {};
  { const g = new THREE.Group(); for (const s of [-1, 1]) g.add(mesh(lathe([[.09, 0], [.09, .06], [.05, .1], [.042, 1.0], [.07, 1.04], [.07, 1.1], [0, 1.1]], 16), brass, s * .44)); const arc = mesh(new THREE.TorusGeometry(.44, .045, 10, 40, Math.PI), brass, 0, 1.08); g.add(arc, mesh(new THREE.TorusGeometry(.56, .018, 8, 40, Math.PI), inkMat, 0, 1.08)); const bell = new THREE.Group(); bell.position.y = 1.46; bell.add(mesh(lathe([[.13, -.24], [.105, -.2], [.085, -.08], [.05, -.02], [0, 0]], 20), brass), mesh(new THREE.SphereGeometry(.035, 10, 8), inkMat, 0, -.25)); g.add(bell); g.move = (t, hit) => { bell.rotation.x = Math.sin(t * 9) * hit * .7; }; g.top = 1.95; tools.arch = g; }
  { const g = new THREE.Group(); g.add(plinth(), mesh(lathe([[.05, .1], [.035, .3], [.03, 1.1], [.05, 1.18]], 14), brass)); const h = new THREE.Group(); h.position.y = 1.4; h.add(mesh(new THREE.TorusGeometry(.4, .05, 12, 48), brass), mesh(new THREE.CylinderGeometry(.39, .39, .07, 48).rotateX(Math.PI / 2), enamel)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; for (const s of [-1, 1]) h.add(mesh(new THREE.BoxGeometry(i % 3 ? .018 : .034, i % 3 ? .05 : .085, .01).translate(0, .31, 0).rotateZ(a), inkMat, 0, 0, s * .037)); } const hands = []; for (const s of [-1, 1]) { const a = mesh(new THREE.BoxGeometry(.03, .28, .012).translate(0, .12, 0), inkMat, 0, 0, s * .045), b = mesh(new THREE.BoxGeometry(.034, .18, .012).translate(0, .07, 0), new THREE.MeshPhongMaterial({ color: 0xd8432f }), 0, 0, s * .05); h.add(a, b); hands.push([a, b]); } h.rotation.x = -.5; g.add(h); g.move = (t, hit, v) => { for (const [a, b] of hands) { a.rotation.z = -v * TAU / 60; b.rotation.z = -v * TAU / 720; } }; g.top = 2.12; tools.clock = g; }
  { const g = new THREE.Group(); g.add(plinth()); const h = new THREE.Group(); h.add(mesh(tube([[0, .1, 0], [0, .55, 0], [0, .95, -.06], [0, 1.12, .02], [0, 1.2, .14]], .045, 24, 12), brass)); const horn = mesh(lathe([[.045, 0], [.06, .1], [.1, .22], [.18, .34], [.32, .44], [.47, .49], [.475, .505], [.31, .47], [.16, .37], [.08, .24], [.03, .1]], 40), new THREE.MeshPhongMaterial({ color: 0xd9a441, specular: 0xffe6a8, shininess: 60, emissive: 0x3a2206, side: THREE.DoubleSide })); horn.position.set(0, 1.18, .1); horn.rotation.x = .95; h.add(horn, mesh(new THREE.SphereGeometry(.05, 12, 10), inkMat, 0, 1.24, .19)); g.add(h); g.move = (t, hit) => { h.rotation.y = Math.sin(t * .5) * .5; horn.scale.setScalar(1 + hit * .1); }; g.top = 1.95; tools.ear = g; }
  { const g = new THREE.Group(); g.add(plinth(), mesh(lathe([[.05, .1], [.03, .3], [.03, 1.0], [.12, 1.1], [.16, 1.16]], 16), brass)); const h = new THREE.Group(); h.position.y = 1.42; const ball = new THREE.Group(); ball.add(mesh(new THREE.SphereGeometry(.3, 32, 24), enamel)); const iris = mesh(new THREE.SphereGeometry(.302, 32, 12, 0, TAU, 0, .52).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0x2f8f8a, specular: 0xffffff, shininess: 90 })), pup = mesh(new THREE.SphereGeometry(.306, 24, 8, 0, TAU, 0, .26).rotateX(Math.PI / 2), inkMat); ball.add(iris, pup); h.add(ball, mesh(new THREE.TorusGeometry(.35, .03, 10, 44).rotateX(Math.PI / 2), brass)); const lids = [-1, 1].map(s => { const l = mesh(new THREE.SphereGeometry(.325, 32, 12, 0, TAU, 0, Math.PI / 2), brass); if (s < 0) l.scale.y = -1; h.add(l); return l; }); lids[1].material = new THREE.MeshPhongMaterial({ color: 0xd9a441, specular: 0xffe6a8, shininess: 60, emissive: 0x3a2206, side: THREE.DoubleSide }); lids[0].material = lids[1].material; g.add(h); g.move = (t, hit) => { h.rotation.y = t * .35; ball.rotation.x = .25; const o = 1 - sm(hit * 1.6); lids[1].rotation.x = -1.0 * o; lids[0].rotation.x = .85 * o; }; g.top = 1.98; tools.eye = g; }
  for (const k in tools) { const g = shadowy(tools[k]); g.hit = 0; scene.add(g); const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(1.7, .85, 1); s.renderOrder = 5; s.visible = false; g.plate = s; g.cv = cv; g.tx = tx; g.shown = null; scene.add(s); }
  function plate(kind, v) { const g = tools[kind]; if (g.shown === v) return; g.shown = v; const c = g.cv.getContext('2d'); c.clearRect(0, 0, 256, 128); const s = String(v); c.font = '104px Forum, Georgia, serif'; const w = Math.max(92, c.measureText(s).width + 44); c.fillStyle = '#fffaf2'; c.beginPath(); c.roundRect(128 - w / 2, 12, w, 104, 30); c.fill(); c.lineWidth = 6; c.strokeStyle = '#23214a'; c.stroke(); c.fillStyle = '#23214a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 128, 70, 236); g.tx.needsUpdate = true; }

  // ---------- the machine: four long legs that find their own footing, a neck, one eye ----------
  const mac = { x: 0, z: -7.6, y: 4.3, yaw: 0, tx: 0, tz: -7.6, head: new V3(0, 3.6, -4.4), headTo: new V3(0, 3.6, -4.4), look: new V3(0, 0, 8), lookTo: new V3(0, 0, 8), lamp: 0, lampTo: 0, crouch: 0 };
  { const g = new THREE.Group(); scene.add(g); mac.g = g;
    const bone = new THREE.CylinderGeometry(.045, .085, 1, 10); bone.translate(0, .5, 0); mac.bones = new THREE.InstancedMesh(bone, inkMat, 8); mac.joints = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), brass, 12); const vert = lathe([[.05, -.5], [.8, -.42], [1, -.1], [1, .1], [.8, .42], [.05, .5]], 14); mac.neck = new THREE.InstancedMesh(vert, inkMat, 20);
    for (const m of [mac.bones, mac.joints, mac.neck]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }
    const b = new THREE.Group(); b.add(mesh(lathe([[0, -.62], [.3, -.55], [.62, -.25], [.7, .05], [.55, .34], [.28, .5], [.18, .72], [0, .78]], 32), inkMat), mesh(new THREE.TorusGeometry(.7, .045, 10, 48).rotateX(Math.PI / 2), brass, 0, .04), mesh(new THREE.TorusGeometry(.4, .03, 10, 40).rotateX(Math.PI / 2), brass, 0, .43)); shadowy(b); scene.add(b); mac.body = b;
    const h = new THREE.Group(); h.add(mesh(lathe([[0, -.62], [.12, -.58], [.3, -.42], [.44, -.16], [.5, .06], [.52, .1], [.46, .1], [.42, 0], [0, -.1]], 36).rotateX(Math.PI / 2), inkMat), mesh(new THREE.TorusGeometry(.5, .05, 12, 48), brass, 0, 0, .1));
    const eyeM = new THREE.ShaderMaterial({ uniforms: { uL: { value: 0 }, uP: { value: .4 }, uN: U.uNight }, vertexShader: 'varying vec2 p; varying vec3 n; void main(){ p=position.xy; n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 p; varying vec3 n; uniform float uL,uP,uN; void main(){ float r=length(p)/.42, a=atan(p.y,p.x); vec3 w=mix(vec3(.93,.90,.84),vec3(1.,.90,.62)*1.5,uL); vec3 c=mix(w,vec3(.95,.52,.16)*(.75+.25*sin(a*24.))*(.8+uL*.8),smoothstep(.74,.70,r)); c=mix(c,vec3(.05,.04,.12),smoothstep(uP+.03,uP-.01,r)); c=mix(c,vec3(.12,.1,.25),smoothstep(.93,1.,r)); c*=mix(1.,.55+uL*.6,uN); c+=smoothstep(.13,.09,length(p-vec2(-.13,.15)))*.9; gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const lens = new THREE.Mesh(new THREE.SphereGeometry(.62, 40, 14, 0, TAU, 0, .75).rotateX(Math.PI / 2).translate(0, 0, -.36), eyeM); h.add(lens); mac.eye = eyeM.uniforms;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(.42, 2.3, 7, 40, 1, true).translate(0, -3.5, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uL: mac.eye.uL, uN: U.uNight }, vertexShader: 'varying float d; void main(){ d=position.z/7.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float d; uniform float uL,uN; void main(){ gl_FragColor=vec4(vec3(1.,.82,.5)*pow(1.-d,1.6)*.2*uL*uN,1.); }' })); h.add(cone); shadowy(h); cone.castShadow = lens.castShadow = false; scene.add(h); mac.hd = h;
    mac.spot = new THREE.SpotLight(0xffd596, 0, 22, .42, .7, 1.1); scene.add(mac.spot, mac.spot.target);
    mac.feet = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => ({ a, b, p: footAt(a, b, 0, -7.6, 0), from: null, to: null, k: 1, i })); }
  function footAt(a, b, x, z, yaw) { const X = a * 2.15, Z = b * 1.1 + .3, c = Math.cos(yaw), s = Math.sin(yaw); return new V3(x + X * c + Z * s, 0, z - X * s + Z * c); }
  const v1 = new V3(), v2 = new V3(), v3 = new V3(), up = new V3(0, 1, 0), q1 = new THREE.Quaternion();
  const bar = (m, i, a, b, w) => { v3.subVectors(b, a); const l = v3.length(); q1.setFromUnitVectors(up, v3.divideScalar(l || 1)); m.setMatrixAt(i, M.compose(a, q1, SC.set(w, l, w))); };
  const curve = new THREE.CubicBezierCurve3(new V3(), new V3(), new V3(), new V3()), CP = new V3(), CT = new V3(), hip = new V3(), knee = new V3();
  function moveMachine(dt, t) {
    const dx = mac.tx - mac.x, dz = mac.tz - mac.z, d = Math.hypot(dx, dz), v = Math.min(d, dt * Math.min(9, 1.2 + d * 2.6)); if (d > .001) { mac.x += dx / d * v; mac.z += dz / d * v; }
    const speed = dt > 0 ? v / dt : 0; mac.y = lerp(mac.y, 4.3 + Math.sin(t * .9) * .07 - mac.crouch, 1 - Math.exp(-dt * 4));
    let moving = mac.feet.some(f => f.k < 1);
    const order = mac.feet.map(f => ({ f, want: footAt(f.a, f.b, mac.x + dx * .12, mac.z + dz * .12, mac.yaw) })).map(o => (o.e = o.want.distanceTo(o.f.p), o)).sort((a, b) => b.e - a.e);
    let lifting = mac.feet.filter(f => f.k < 1).length;
    for (const o of order) if (o.f.k >= 1 && o.e > .55 && lifting < 2) { o.f.from = o.f.p.clone(); o.f.to = o.want; o.f.k = 0; lifting++; }
    for (const f of mac.feet) if (f.k < 1) { f.k = Math.min(1, f.k + dt * (2.6 + speed * .55)); const e = sm(f.k); f.p.lerpVectors(f.from, f.to, e); f.p.y = Math.sin(e * Math.PI) * .9; if (f.k >= 1) api.onFoot && api.onFoot(); }
    mac.feet.forEach((f, i) => { hip.set(mac.x + f.a * .55, mac.y - .1, mac.z + f.b * .4); const L1 = 3.3, L2 = 4.4, D = Math.min(hip.distanceTo(f.p), L1 + L2 - .02), a = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)); v1.subVectors(f.p, hip).normalize(); v2.set(f.a * 1, .0, f.b * .5).normalize(); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); v2.lerp(up, .55); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); knee.copy(hip).addScaledVector(v1, Math.cos(a) * L1).addScaledVector(v2, Math.sin(a) * L1); bar(mac.bones, i * 2, hip, knee, 1.15); bar(mac.bones, i * 2 + 1, f.p, knee, .8); mac.joints.setMatrixAt(i * 3, M.compose(hip, q1.identity(), SC.setScalar(.15))); mac.joints.setMatrixAt(i * 3 + 1, M.compose(knee, q1, SC.setScalar(.12))); mac.joints.setMatrixAt(i * 3 + 2, M.compose(v3.copy(f.p).setY(f.p.y + .05), q1, SC.set(.14, .06, .14))); });
    const k = 1 - Math.exp(-dt * 3.4); mac.head.lerp(mac.headTo, k); mac.look.lerp(mac.lookTo, 1 - Math.exp(-dt * 5)); mac.lamp = lerp(mac.lamp, mac.lampTo, k);
    mac.body.position.set(mac.x, mac.y, mac.z); mac.body.rotation.z = Math.sin(t * .7) * .02;
    const hb = v1.copy(mac.head); hb.y += Math.sin(t * 1.1) * .04; mac.hd.position.copy(hb); mac.hd.up.set(0, 1, 0); mac.hd.lookAt(mac.look); // +z of a Group faces the target
    const fw = v2.set(0, 0, 1).applyQuaternion(mac.hd.quaternion); curve.v0.set(mac.x, mac.y + .7, mac.z); curve.v1.set(mac.x, mac.y + 2.6, mac.z + .2); curve.v3.copy(hb).addScaledVector(fw, -.55); curve.v2.copy(curve.v3).addScaledVector(fw, -1.5); curve.v2.y += .9;
    for (let i = 0; i < 20; i++) { const u = i / 19; curve.getPoint(u, CP); curve.getTangent(u, CT); q1.setFromUnitVectors(up, CT); const w = lerp(.17, .09, u); mac.neck.setMatrixAt(i, M.compose(CP, q1, SC.set(w, .3, w))); }
    mac.bones.instanceMatrix.needsUpdate = mac.joints.instanceMatrix.needsUpdate = mac.neck.instanceMatrix.needsUpdate = true;
    mac.eye.uL.value = mac.lamp; mac.spot.position.copy(hb); mac.spot.target.position.copy(mac.look); mac.spot.target.updateMatrixWorld(); mac.spot.intensity = mac.lamp * U.uNight.value * 60;
  }

  // ---------- the versions of tomorrow it imagines at night ----------
  const ghostM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; uniform float uA; void main(){ vec3 a=abs(p)/vec3(.47,.55,.47); float m=max(a.x,max(a.y,a.z)), n=min(a.x,min(a.y,a.z)), e=a.x+a.y+a.z-m-n; gl_FragColor=vec4(vec3(.62,.86,1.)*(.10+.95*smoothstep(.86,1.,e))*uA,1.); }' });
  const ghostB = new THREE.InstancedMesh(new THREE.BoxGeometry(.94, 1.1, .94), ghostM, 60), ghostD = new THREE.InstancedMesh(new THREE.ConeGeometry(.47, .22, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffa6c0, transparent: true, opacity: .42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 60), ghostR = new THREE.InstancedMesh(new THREE.TorusGeometry(.33, .04, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }), 60);
  for (const m of [ghostB, ghostD, ghostR]) { m.frustumCulled = false; m.count = 0; scene.add(m); }
  function ghosts(from, to, a) { ghostM.uniforms.uA.value = a; let b = 0, d = 0, r = 0; if (to) for (let i = 0; i < S.N; i++) { const c = to[i]; if (c === from[i]) continue; const x = cellX(i), z = cellZ(i); if (c === S.WALL && b < 60) setM(ghostB, b++, x, .58, z, 0, 1); else if (c === S.POLE && d < 60) setM(ghostD, d++, x, 1.1, z, 0, 1); else if (c === S.MAT && r < 60) setM(ghostR, r++, x, .05, z, 0, 1); } ghostB.count = b; ghostD.count = d; ghostR.count = r; for (const m of [ghostB, ghostD, ghostR]) m.instanceMatrix.needsUpdate = true; }

  // ---------- small signals: rings on the floor, sight lines, salt dust ----------
  const rip = new THREE.InstancedMesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .9 }), 40); rip.frustumCulled = false; rip.count = 0; rip.setColorAt(0, C('#fff')); scene.add(rip); const rips = [];
  const ring = (x, z, col, size, life, y) => { if (rips.length < 40) rips.push({ x, z, c: C(col), s: size || .8, l: life || .8, t: 0, y: y || .03 }); };
  const lineG = new THREE.BufferGeometry(); lineG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(600), 3)); const lines = new THREE.LineSegments(lineG, new THREE.LineBasicMaterial({ color: 0xf0b23c, transparent: true, opacity: 0, depthWrite: false })); lines.frustumCulled = false; scene.add(lines);
  function sightLines(from, to) { const p = lineG.attributes.position; let n = 0; for (const b of to) { if (n >= 198) break; p.setXYZ(n++, from.x, from.y, from.z); p.setXYZ(n++, b.x, b.y, b.z); } p.needsUpdate = true; lineG.setDrawRange(0, n); lines.material.opacity = .9; }
  const DN = 160, dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.05, 0), new THREE.MeshLambertMaterial({ color: 0xfff4ee }), DN); dust.frustumCulled = false; const motes = []; for (let i = 0; i < DN; i++) motes.push({ l: 0, p: new V3(), v: new V3() }); let mote = 0; scene.add(dust);
  function puff(x, y, z, n, f) { for (let i = 0; i < n; i++) { const m = motes[mote = (mote + 1) % DN], a = Math.random() * TAU; m.l = .5 + Math.random() * .5; m.p.set(x + Math.cos(a) * .4, y, z + Math.sin(a) * .4); m.v.set(Math.cos(a) * f, .6 + Math.random() * f, Math.sin(a) * f); } }

  // ---------- trails ----------
  let trailDirty = false, trailT = 0;
  function wear(a, b, w) { tc.strokeStyle = `rgba(255,255,255,${w || .05})`; tc.lineWidth = 11; tc.lineCap = 'round'; const j = () => (Math.random() - .5) * 11; tc.beginPath(); tc.moveTo((a.x + 5.5) * 32 + j(), (a.z + 7.5) * 32 + j()); tc.lineTo((b.x + 5.5) * 32 + j(), (b.z + 7.5) * 32 + j()); tc.stroke(); trailDirty = true; }
  function fadeTrails(k) { tc.fillStyle = `rgba(0,0,0,${k})`; tc.fillRect(0, 0, 352, 480); trailDirty = true; }
  function setSight(map) { for (let i = 0; i < S.N; i++) sightData[i * 4] = map && map[i] ? 255 : 0; sightTex.needsUpdate = true; }

  // ---------- frame ----------
  let W = 0, H = 0, ratio = 1;
  function size(w, h, r) { W = w; H = h; ratio = r; gl.setPixelRatio(r); gl.setSize(w, h, false); cam.aspect = w / h; }
  function tick(dt, t) {
    U.uTime.value = t; moveMachine(dt, t);
    birdPos.forEach(([x, z, r, s], i) => setM(birds, i, x, LOW - .02, z, r + Math.sin(t * .2 + i) * .3, s, s, s, Math.sin(t * .6 + i * 2) > .75 ? .16 : 0)); birds.instanceMatrix.needsUpdate = true;
    bobbing.list.forEach(([x, z, r], i) => setM(bobbing.m, i, x, LOW - .04 + Math.sin(t * .9 + i) * .02, z, r + Math.sin(t * .3 + i * 2) * .04, 1, 1, 1, Math.sin(t * .7 + i) * .02, Math.sin(t * .8 + i * 3) * .04)); bobbing.m.instanceMatrix.needsUpdate = true;
    sails.at.forEach(([x, z, r, k], i) => setM(sails.m, i, x + Math.sin(r) * .22 * k, LOW + 2.5 * k, z + Math.cos(r) * .22 * k, r, k, k, k, 0, t * (.7 + i * .13))); sails.m.instanceMatrix.needsUpdate = true;
    { const c = (t + 18) % 46, a = .55, dx = Math.sin(a), dz = -Math.cos(a); for (let i = 0; i < 9; i++) { const b = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .75, q = -Math.ceil(i / 2) * .7, d = c * 1.9 - 26 + q; setM(flock, i, dx * d - dz * b - 6, 3.4 + Math.sin(t + i) * .12, dz * d + dx * b, Math.PI - a, c < 30 ? .8 : 0); } flock.instanceMatrix.needsUpdate = true; } glow.material.uniforms.uH.value = H * ratio;
    for (let i = rips.length; i--;) { const p = rips[i]; p.t += dt; if (p.t > p.l) rips.splice(i, 1); }
    rips.forEach((p, i) => { const k = p.t / p.l; setM(rip, i, p.x, p.y, p.z, 0, p.s * (.15 + .85 * (1 - (1 - k) * (1 - k)))); rip.setColorAt(i, p.c); }); rip.count = rips.length; rip.instanceMatrix.needsUpdate = true; if (rip.instanceColor) rip.instanceColor.needsUpdate = true;
    lines.material.opacity = Math.max(0, lines.material.opacity - dt * 2.4); lines.visible = lines.material.opacity > .01;
    motes.forEach((m, i) => { if (m.l > 0) { m.l -= dt; m.v.y -= dt * 3; m.p.addScaledVector(m.v, dt); if (m.p.y < .02) m.p.y = .02; } setM(dust, i, m.p.x, m.p.y, m.p.z, 0, m.l > 0 ? Math.min(1, m.l * 2) : 0); }); dust.instanceMatrix.needsUpdate = true;
    if (desk.hit > 0) { desk.hit = Math.max(0, desk.hit - dt * 4); } desk.stamp.position.y = .6 + (desk.hit > .5 ? (1 - desk.hit) * 1.2 : desk.hit * 1.2) * .6;
    if (trailDirty && (trailT += dt) > .3) { trailT = 0; trailDirty = false; trailTex.needsUpdate = true; }
    sun.target.position.set(focus.x, 0, focus.z); sun.position.copy(U.uSun.value).multiplyScalar(30).add(sun.target.position);
  }
  desk.hit = 0;
  const focus = { x: 0, z: 0, r: 0 }; function shade(x, z, r) { focus.x = x; focus.z = z; if (Math.abs(focus.r - r) > .01) { focus.r = r; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); sun.shadow.camera.updateProjectionMatrix(); } }
  function render() { sky.position.copy(cam.position); gl.render(scene, cam); }

  const api = { shade, shrubs: world_shrubs, folk, THREE, gl, scene, cam, U, UF, setTime, get tod() { return tod; }, size, tick, render, people, parasols, blocks, marks, tools, plate, mac, desk, setM, ghosts, ring, sightLines, puff, wear, fadeTrails, setSight, cellX, cellZ, sun, lake, get w() { return W; }, get h() { return H; }, clearTrails: () => fadeTrails(1), LOW };
  return api;
};
