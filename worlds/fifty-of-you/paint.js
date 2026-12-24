// One set of lights for everything: people, columns, carpet, snow. Each kind of surface shares the same light() below.
window.makePaint = function (THREE) {
  const F = window.FIGURES, W = F.JOINTS * 3, ROWS = 128;
  const data = new Float32Array(W * ROWS * 4), pose = new THREE.DataTexture(data, W, ROWS, THREE.RGBAFormat, THREE.FloatType);
  pose.magFilter = pose.minFilter = THREE.NearestFilter;
  const C = h => new THREE.Vector3(...F.hex(h));
  const u = {
    uPose: { value: pose }, uTime: { value: 0 },
    uSky: { value: C('#cfd9dc') }, uGround: { value: C('#3d5250') }, uKey: { value: C('#ffe2b8') }, uKeyDir: { value: new THREE.Vector3(.45, .8, .5).normalize() },
    uWindow: { value: C('#6f93d8') }, uFog: { value: C('#33505f') }, uFogD: { value: .010 }, uLamp: { value: 1 }, uOut: { value: C('#5a7bbd') }, uExpo: { value: 1 }, uDay: { value: 0 }
  };
  const light = `
    uniform vec3 uSky,uGround,uKey,uKeyDir,uWindow,uFog,uOut; uniform float uFogD,uLamp,uTime,uExpo,uDay;
    // rings of warm lamps hang down the middle and the sides of the hall
    float pool(vec2 p){ vec2 q=vec2(p.x/7.4,(p.y+3.)/7.); float a=exp(-pow((fract(q.y)-.5)*2.,2.)*1.6)*exp(-p.x*p.x*.020); return a*smoothstep(-21.,-19.,p.y); }
    vec3 lit(vec3 alb, vec3 N, vec3 P, float skin){
      vec3 V=normalize(cameraPosition-P); alb*=mix(vec3(1.),vec3(1.10,.98,.90),skin); float inside=smoothstep(-21.4,-20.2,P.z);
      float hemi=N.y*.5+.5; vec3 amb=mix(uGround,uSky,hemi)*mix(.42,.62,inside);
      float k=dot(N,uKeyDir), wrap=max(0.,(k+.35)/1.35); vec3 key=uKey*wrap*wrap*(.35+pool(P.xz)*.95*uLamp)*inside;
      key*=mix(vec3(1.),vec3(1.08,.96,.88),skin*(1.-wrap));
      float w=max(0.,dot(N,normalize(vec3(0.,.35,-1.)))*.65+.35); vec3 win=uWindow*w*w*(.15+1.15*exp((-20.-min(P.z,20.))*.055*step(-20.5,P.z)))*inside;
      float sn=max(0.,(dot(N,vec3(-.60,.42,.68))+.2)/1.2); vec3 o=(uOut*(.55+.45*hemi)*mix(1.,.62,uDay)+vec3(1.25,.80,.52)*sn*sn*uDay)*(1.-inside);
      float rim=pow(1.-max(0.,dot(N,V)),3.)*(.4+.6*max(0.,N.y+.3)); vec3 r=(uWindow*.55+uKey*.22)*rim*inside;
      return alb*(amb+key+win+o)+r*(.25+alb*.6);
    }
    vec3 finish(vec3 c, vec3 P){
      float d=distance(cameraPosition,P); c=mix(c,uFog,1.-exp(-d*uFogD*(P.z<-20.5?2.2:1.))); c*=uExpo;
      c=c*(2.35*c+.10)/(c*(2.25*c+.62)+.10); return pow(clamp(c,0.,1.),vec3(1./2.2));
    }`;
  const skinV = `
    uniform sampler2D uPose; attribute vec2 joints; attribute float weight; attribute vec3 color; varying vec3 vC,vN,vP;
    mat4 bone(float row,float j){ int x=int(j)*3,y=int(row); vec4 a=texelFetch(uPose,ivec2(x,y),0),b=texelFetch(uPose,ivec2(x+1,y),0),c=texelFetch(uPose,ivec2(x+2,y),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
    #ifdef MANY
      attribute vec4 who;  // row, number on the back, width, brightness
      #define ROW who.x
    #else
      uniform float uRow;
      #define ROW uRow
    #endif
    `;
  const skinned = (many = false, extra = {}) => new THREE.ShaderMaterial({ defines: many ? { MANY: 1 } : {}, uniforms: { ...u, uRow: { value: 0 }, uShow: { value: 1 }, ...extra }, side: THREE.DoubleSide,
    vertexShader: skinV + `
      void main(){ mat4 A=bone(ROW,joints.x),B=bone(ROW,joints.y); vec3 q=position;
      #ifdef WIDE
        q.xz*=who.z;
      #endif
      vec4 p=mix(A*vec4(q,1.),B*vec4(q,1.),weight); vN=mix(mat3(A)*normal,mat3(B)*normal,weight); vP=p.xyz; vC=color; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; varying vec3 vC,vN,vP;` + light + `
      void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 a=vC; if(a.r>1.5){ gl_FragColor=vec4(1.); return; }
      float skin=step(a.b*1.25,a.r)*step(a.g,a.r); vec3 c=lit(a,N,vP,skin); gl_FragColor=vec4(finish(c,vP),1.); }` });
  // ---- close to. One lamp that throws real shadows, light through skin, wet eyes, hair and cloth with a grain
  const port = { uLamp1: { value: new THREE.Vector3(.5, .5, .7).normalize() }, uLampC: { value: C('#ffe2c0') }, uFill: { value: C('#8fa4b4') }, uBack: { value: new THREE.Vector3(-.5, .3, -.8).normalize() }, uBackC: { value: C('#7d9be6') }, uShade: { value: null }, uShadeM: { value: new THREE.Matrix4() }, uShadeOn: { value: 0 } };
  const nearSkin = (many = false) => new THREE.ShaderMaterial({ defines: many ? { MANY: 1 } : {}, uniforms: { ...u, ...port, uRow: { value: 0 }, uFace: { value: null }, uIris: { value: C('#3c2414') } }, side: THREE.DoubleSide,
    vertexShader: skinV + `attribute vec2 tuv; attribute float mat; varying vec3 vO; varying vec2 vT; varying float vM;
      void main(){ mat4 A=bone(ROW,joints.x),B=bone(ROW,joints.y); vec3 q=position;
      #ifdef MANY
        q.xz*=who.z;
      #endif
      vec4 p=mix(A*vec4(q,1.),B*vec4(q,1.),weight); vN=mix(mat3(A)*normal,mat3(B)*normal,weight); vP=p.xyz; vC=color; vO=position; vT=tuv; vM=mat; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; precision highp sampler2D; varying vec3 vC,vN,vP,vO; varying vec2 vT; varying float vM; uniform sampler2D uFace,uShade; uniform mat4 uShadeM; uniform float uShadeOn; uniform vec3 uLamp1,uLampC,uFill,uBack,uBackC,uIris;` + light + `
      float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
      float shade(vec3 N){ if(uShadeOn<.5) return 1.; vec4 q=uShadeM*vec4(vP+N*.0035,1.); vec3 p=q.xyz/q.w*.5+.5; if(p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.) return 1.; float s=0.,r=h1(gl_FragCoord.xy)*6.28; vec2 o=vec2(cos(r),sin(r))/1024.;
        for(int i=0;i<9;i++){ float a=float(i)*2.4,d=sqrt(float(i)+.5)*1.15; vec2 e=vec2(cos(a),sin(a))*d; e=vec2(e.x*o.x-e.y*o.y,e.x*o.y+e.y*o.x); s+=step(p.z-.0012,texture2D(uShade,p.xy+e).r); } return s/9.; }
      vec3 bump(vec3 N,float h,float k){ vec3 a=dFdx(vP),b=dFdy(vP),r1=cross(b,N),r2=cross(N,a); float d=dot(a,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g*k); }
      void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); if(!gl_FrontFacing) N=-N; vec3 a=vC; float m=floor(vM+.5), rough=30., spec=.02, wrap=.12; vec3 sss=vec3(0.); float eyeShade=1.,hairS=0.;
      if(m==1.||m==7.){ if(vT.x>=0.){ vec3 t=texture2D(uFace,vT).rgb; a=pow(t,vec3(2.2))*vC; N=bump(N,dot(t,vec3(.4,.5,.1)),m==7.?.0011:.0009); }
        wrap=.30; spec=m==7.?.13:.045; rough=m==7.?46.:15.; sss=vec3(1.,.26,.13)*dot(a,vec3(.5))*1.1; }
      else if(m==2.){ vec2 q=vT.x>=0.?vec2(vT.x*7.,vT.y*2.2):vec2(atan(vO.x,vO.z)*46.,vO.y*13.); float n=ns(q*vec2(1.,1.))*.55+ns(q*vec2(3.1,1.6)+7.)*.45; a*=.52+n*.98; hairS=.7+n*.6; spec=0.; wrap=.2; }
      else if(m==3.){ float A=vT.x,w=vT.y*6.2832; float fib=ns(vec2(w*9.,A*16.))*.6+ns(vec2(w*24.,A*9.))*.4; vec3 ir=uIris*(.50+fib*.95)*(1.+.55*smoothstep(.32,.19,A)); ir=mix(ir,uIris*.10,smoothstep(.385,.475,A)); ir=mix(vec3(.003),ir,smoothstep(.165,.200,A)); vec3 wh=mix(vec3(.74,.70,.66),vec3(.55,.24,.19),smoothstep(.75,1.35,A)*.55)*(1.-.10*ns(vec2(w*14.,A*20.))); a=mix(ir,wh,smoothstep(.465,.505,A)); eyeShade=mix(1.,.42,smoothstep(.10,.52,sin(w)*sin(min(A,1.5)))); spec=0.; wrap=.35; }
      else if(m==4.){ spec=.30; rough=60.; }
      else if(m==5.){ float r=sin(vO.x*430.+sin(vO.y*620.)*.7)*.5+.5; a*=.72+.40*r; N=bump(N,r,.0010); a*=.92+.16*ns(vO.xy*900.); }
      else if(m==6.){ float w=ns(vec2(vO.x*30.+vO.z*20.,vO.y*13.))*.7+ns(vec2(vO.x*70.,vO.y*36.))*.3; N=bump(N,w,.0022); spec=.07; rough=14.; }
      else { float w=(sin((vO.x+vO.y)*2100.)+sin((vO.x-vO.y)*2100.))*.25+.5; float f=ns(vec2(vO.x*11.+vO.z*7.,vO.y*6.)); a*=.90+.10*w+.10*(f-.5); N=bump(N,f,.018); a*=.95+.1*ns(vO.xy*1400.); }
      vec3 L=uLamp1; float nl=dot(N,L), s=shade(normalize(vN)*(gl_FrontFacing?1.:-1.)), d=max(0.,(nl+wrap)/(1.+wrap)); d*=mix(d,1.,.35); float lit1=d*mix(m==1.||m==7.?.10:.05,1.,s);
      float hemi=N.y*.5+.5, face=max(0.,dot(N,V)); vec3 amb=uFill*mix(.46,1.05,hemi)*(.72+.38*face);
      vec3 c=a*(uLampC*lit1*1.9+amb)*eyeShade; c+=sss*uLampC*exp(-pow((nl-.02)*4.2,2.))*(.25+.75*s)*.16;
      vec3 H=normalize(L+V); float fr=pow(1.-face,4.); c+=uLampC*(pow(max(0.,dot(N,H)),rough)*spec*3.*s+fr*spec*.9*(.4+.6*s))*1.6;
      if(m==2.){ vec3 T=normalize(cross(N,cross(vec3(0.,1.,0.),N))+vec3(0.,.001,0.)); float t1=dot(T,H)+.10*(hairS-1.),t2=t1+.16; c+=(uLampC*pow(sqrt(max(0.,1.-t1*t1)),90.)*.085+a*uLampC*pow(sqrt(max(0.,1.-t2*t2)),24.)*.9)*hairS*(.25+.75*s)*smoothstep(-.3,.5,nl); }
      if(m==3.){ c+=vec3(1.)*(pow(max(0.,dot(N,H)),420.)*2.6*s+pow(max(0.,dot(N,normalize(L+V+vec3(0.,-.55,0.)))),60.)*.05); vec3 r=reflect(-V,N); c+=uBackC*smoothstep(.05,.9,r.y)*.07; }
      float back=max(0.,dot(N,uBack)); c+=(uBackC*back*back*.75+uBackC*pow(1.-face,3.)*max(0.,dot(N,uBack)+.45)*.9)*(a*.75+.045);
      gl_FragColor=vec4(finish(c,vP),1.); }` });
  // what the lamp can see, for those shadows
  const depth = () => new THREE.ShaderMaterial({ uniforms: { ...u, uRow: { value: 0 } }, side: THREE.DoubleSide, colorWrite: false, vertexShader: skinV + `void main(){ mat4 A=bone(ROW,joints.x),B=bone(ROW,joints.y); vC=color; vN=normal; vec4 p=mix(A*vec4(position,1.),B*vec4(position,1.),weight); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`, fragmentShader: `precision highp float; void main(){ gl_FragColor=vec4(1.); }` });
  // flat dark copies of the figures lying on the carpet: their shadows
  const shadow = (many = false) => new THREE.ShaderMaterial({ defines: many ? { MANY: 1 } : {}, uniforms: { ...u, uRow: { value: 0 }, uCast: { value: new THREE.Vector2(.30, .55) }, uDark: { value: .34 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp,
    vertexShader: skinV + `uniform vec2 uCast; varying float vH; void main(){ mat4 A=bone(ROW,joints.x),B=bone(ROW,joints.y); vec4 p=mix(A*vec4(position,1.),B*vec4(position,1.),weight); float h=max(0.,p.y); vH=h; p.xz+=uCast*h; p.y=.012; vP=p.xyz; vC=color; vN=normal; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; varying float vH; varying vec3 vP; uniform float uDark; void main(){ gl_FragColor=vec4(.015,.05,.07,uDark*exp(-vH*.55)); }` });
  const solid = (extra = {}, glsl = '') => new THREE.ShaderMaterial({ uniforms: { ...u, ...extra }, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 color; varying vec3 vC,vN,vP; varying vec2 vUv; void main(){ mat4 M=modelMatrix;
      #ifdef USE_INSTANCING
        M=modelMatrix*instanceMatrix;
      #endif
      vec4 p=M*vec4(position,1.); vP=p.xyz; vN=mat3(M)*normal; vC=color; vUv=uv; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; varying vec3 vC,vN,vP; varying vec2 vUv;` + light + (glsl || `void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 c=lit(vC,N,vP,0.); gl_FragColor=vec4(finish(c,vP),1.); }`) });
  const geometry = (S, still = false) => {
    const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k));
    A('position', S.p, 3); A('normal', S.n, 3); A('color', S.c, 3); g.setIndex(new THREE.BufferAttribute(S.i instanceof Uint32Array ? S.i : new Uint32Array(S.i), 1));
    if (still) A('uv', new Array(S.p.length / 3 * 2).fill(0), 2); else { A('joints', S.j, 2); A('weight', S.w, 1); if (S.near) { A('tuv', S.t, 2); A('mat', S.m, 1); } }
    if (S.uv) { A('uv', S.uv, 2); A('slot', S.slot, 1); }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 1.4);
    return g;
  };
  return { port, nearSkin, depth, u, data, pose, W, ROWS, light, skinV, skinned, shadow, solid, geometry, C };
};
