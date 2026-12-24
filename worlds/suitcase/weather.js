/* Sky, sea, sun and moon, and the palettes they move through. */
window.makeWeather = function (THREE, scene, I) {
  const C = h => new THREE.Color(h);
  // zenith, horizon, near sea, far sea, sunlight, strength, ambient sky, ambient ground, strength, sun azimuth (turns), sun height, stars, ink
  const P = {
    noon:   { zen: C(0x3f8fd6), hor: C(0xd9eef2), near: C(0xb9f0de), mid: C(0x4fc3c4), far: C(0x2f8fc0), sun: C(0xfff3dc), si: 3.7, as: C(0x8fb4ff), ag: C(0xcfe6dd), ai: 1.55, h: .95, stars: 0 },
    autumn: { zen: C(0x5b93c4), hor: C(0xf7e6c6), near: C(0xc4ebd2), mid: C(0x58b3b4), far: C(0x4484ab), sun: C(0xffdca4), si: 3.0, as: C(0x9db2ee), ag: C(0xe0d9c4), ai: 1.5, h: .62, stars: 0 },
    winter: { zen: C(0x8fa9c4), hor: C(0xe9eef0), near: C(0xbfdfd9), mid: C(0x78aeb8), far: C(0x55839c), sun: C(0xf3f1ee), si: 2.1, as: C(0xb4c6ea), ag: C(0xd6e0e2), ai: 1.75, h: .5, stars: 0 },
    spring: { zen: C(0x58a6dd), hor: C(0xf3eef0), near: C(0xc6f3dc), mid: C(0x5ccbbf), far: C(0x3c98c2), sun: C(0xfff0dc), si: 3.0, as: C(0x9fbcff), ag: C(0xdbe8d8), ai: 1.55, h: .8, stars: 0 },
    gold:   { zen: C(0x5f86c9), hor: C(0xffd9b0), near: C(0xcfeadb), mid: C(0x74c4cc), far: C(0x5a93cc), sun: C(0xffc894), si: 3.1, as: C(0xa3b2f6), ag: C(0xe6d3c6), ai: 1.5, h: .30, stars: 0 },
    dusk:   { zen: C(0x34498f), hor: C(0xf3aa98), near: C(0xa2adc4), mid: C(0x5872a8), far: C(0x3f5490), sun: C(0xffb39a), si: 1.7, as: C(0x8b9cec), ag: C(0xb4a2bc), ai: 1.45, h: .16, stars: .25 },
    night:  { zen: C(0x101c4a), hor: C(0x3f5c9c), near: C(0x4f78a6), mid: C(0x2c4c86), far: C(0x1d3468), sun: C(0xa9c4ff), si: 1.5, as: C(0x5670d0), ag: C(0x3c4c86), ai: 1.25, h: .62, stars: 1 },
    dawn:   { zen: C(0x6c8fd0), hor: C(0xffd3c4), near: C(0xc9dccf), mid: C(0x78b0bd), far: C(0x5583b0), sun: C(0xffcfae), si: 2.6, as: C(0xa0b2f4), ag: C(0xe2cfca), ai: 1.4, h: .28, stars: 0 },
  };
  const now = {}; for (const k in P.noon) now[k] = P.noon[k].isColor ? P.noon[k].clone() : P.noon[k];
  const mix = (a, b, k) => { for (const q in now) now[q].isColor ? now[q].copy(a[q]).lerp(b[q], k) : now[q] = a[q] + (b[q] - a[q]) * k; };

  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 90; sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 2.2;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(sun, sun.target, hemi);
  scene.fog = new THREE.Fog(0xffffff, 60, 320);

  const U = { time: { value: 0 }, zen: { value: now.zen }, hor: { value: now.hor }, sunC: { value: now.sun }, sunD: { value: new THREE.Vector3(0, 1, 0) }, stars: { value: 0 }, near: { value: now.near }, mid: { value: now.mid }, far: { value: now.far }, chop: { value: 0 } };
  const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 d; void main(){d=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww;}',
    fragmentShader: `precision highp float; varying vec3 d; uniform vec3 zen,hor,sunC,sunD; uniform float time,stars; ${NOISE}
void main(){ vec3 v=normalize(d); float h=max(v.y,0.); vec3 c=mix(hor,zen,1.-exp(-h*2.6));
 float s=max(dot(v,sunD),0.); c+=sunC*(pow(s,700.)*2.+pow(s,24.)*.16+pow(s,5.)*.07)*(1.-stars*.35);
 float a=atan(v.z,v.x); 
 vec2 q=v.xz/(h+.22)*2.1+vec2(time*.006,11.); float n=n2(q*vec2(1.,1.))*.5+n2(q*2.3+7.)*.28+n2(q*5.1+3.)*.15+n2(q*10.7)*.07;
 float band=smoothstep(.0,.06,h)*smoothstep(.75,.15,h); float cl=smoothstep(.50,.66,n*(.72+.4*band))*band;
 float under=n2(q*2.3+vec2(7.12,7.2)); vec3 cc=mix(mix(hor,zen,.35),vec3(1.)*mix(vec3(1.),sunC,.35),.55+.45*under); cc=mix(cc,hor*.8+zen*.2,stars*.9); c=mix(c,cc,cl*.8);
 if(stars>.01){ vec2 g=vec2(a*46.,asin(v.y)*52.); vec2 id=floor(g); vec2 f=fract(g)-.5; float r=h2(id); float tw=.6+.4*sin(time*2.+r*60.); c+=vec3(.9,.95,1.)*smoothstep(.16*r,.0,length(f-(vec2(h2(id+3.),h2(id+9.))-.5)*.6))*step(.80,r)*tw*stars*smoothstep(.05,.3,h)*(1.-cl);}
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}` })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  const sm = new THREE.MeshLambertMaterial({ color: 0xffffff });
  sm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: U.time, uNear: U.near, uMid: U.mid, uFar: U.far, uHor: U.hor, uZen: U.zen, uSunD: U.sunD, uSunC: U.sunC, uChop: U.chop });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP; uniform float uT,uChop; uniform vec3 uNear,uMid,uFar,uHor,uZen,uSunD,uSunC; ${NOISE}
float isle(vec2 p){ float a=atan(-p.y,p.x)/6.2831853; a=a<0.?a+1.:a; float r=9.75-3.15*a; r=mix(r,9.75,smoothstep(.90,1.,a)*.85); r=mix(r,8.7,0.); return length(p)-r-.35*sin(a*50.)*.5; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 vec2 p=vP.xz; float dI=isle(p); float dist=length(cameraPosition.xz-p);
 float w1=n2(p*.55+vec2(uT*.22,uT*.13)), w2=n2(p*1.3-vec2(uT*.31,-uT*.2)), w3=n2(p*3.1+vec2(-uT*.4,uT*.5));
 float wob=(w1*.55+w2*.3+w3*.15)-.5;
 float dd=dI+wob*2.4; vec3 sea=mix(uNear,uMid,smoothstep(.2,11.,dd)); sea=mix(sea,uFar,smoothstep(7.,46.,dd));
 float detail=exp(-dist*.018);
 vec2 cp=p*.9+vec2(w1,w2)*1.3; float ca=abs(n2(cp+uT*.18)-n2(cp*1.07-uT*.16+5.)); sea+=vec3(.20,.24,.2)*smoothstep(.10,.0,ca)*smoothstep(13.,1.,dI)*detail*.55*dot(uSunC,vec3(.33));
 sea*=.62*(1.+wob*.22*(1.+uChop*2.)); diffuseColor.rgb=vec3(.62); vec3 seaC=sea/.62;`)
      .replace('#include <opaque_fragment>', `
 outgoingLight=seaC*dot(outgoingLight,vec3(.3,.5,.2)); vec3 V=normalize(cameraPosition-vP); vec3 nn=normalize(vec3((w2-.5)*.35+(w3-.5)*.28,1.,(w1-.5)*.35+(n2(p*2.7+uT*.45)-.5)*.3));
 float fr=pow(1.-max(dot(V,vec3(0.,1.,0.)),0.),5.); outgoingLight=mix(outgoingLight,mix(uHor,uZen,.25),fr*.55);
 vec3 H=normalize(V+uSunD); float gl=pow(max(dot(nn,H),0.),180.); outgoingLight+=uSunC*gl*(.7+uChop*.5)*smoothstep(.45,.75,n2(p*7.+uT));
 float ring=.5+.5*sin(dI*4.2-uT*.9+wob*5.); float foam=smoothstep(.55,.0,abs(dI-.15-wob*.8))*.95+smoothstep(.86,1.,ring)*smoothstep(3.4,.4,dI)*.55*step(.42,w3);
 foam+=smoothstep(.50,.72,w1*w2*1.1+uChop*.10)*smoothstep(.62,.8,n2(p*vec2(1.6,5.)+uT*.4))*uChop*.6*detail;
 outgoingLight=mix(outgoingLight,mix(uHor,vec3(1.),.6)*(.25+.75*clamp(dot(uSunC,vec3(.33))*uSunD.y*2.,0.,1.)),clamp(foam,0.,1.));
 #include <opaque_fragment>`);
  };
  const sea = new THREE.Mesh(new THREE.CircleGeometry(380, 96).rotateX(-Math.PI / 2), sm); sea.receiveShadow = true; scene.add(sea);

  const dir = new THREE.Vector3();
  // az is relative to the camera so that the light always rakes across what you are looking at
  function set(a, b, k, az, focus, span) {
    mix(P[a], P[b], k); U.stars.value = now.stars;
    sun.color.copy(now.sun); sun.intensity = now.si; hemi.color.copy(now.as); hemi.groundColor.copy(now.ag); hemi.intensity = now.ai;
    const el = now.h; dir.set(Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)); U.sunD.value.copy(dir);
    sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(dir, 45);
    sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.updateProjectionMatrix();
    scene.fog.color.copy(now.hor);
  }
  return { P, now, set, sun, hemi, sky, sea, U, update(t) { U.time.value = t; } };
};
