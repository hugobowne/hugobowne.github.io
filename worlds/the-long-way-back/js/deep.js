/* Deep time: first light, the Moon, the megaflood, the coal swamp */
'use strict';

/* ---------- 380,000 years after the Big Bang ---------- */
SCENES.light = {
  ago: 13.8e9, rail: '13.8 billion', sub: 'years ago', date: '13.8 billion years ago', place: 'Everywhere at once', dur: 27,
  hue: '#ffd9a0', says: 'The whole universe is a glowing fog. Touch it.',
  lines: [[.02, 'Your finger leaves a ripple in the plasma.'], [.2, 'The fog thins. For the first time, light can travel.'], [.44, 'Gravity gathers the gas into threads.'], [.66, 'The first stars catch fire.'], [.84, 'Your ripple has become a ring of galaxies.']],
  after: 'There’s a ring of galaxies in the sky where you touched the fog.',
  grade: { gain: [1.04, 1, .98], lift: [.0, .0, .006], sat: 1.1, bloom: .62, streak: .16, tint: [1, .8, .5], vig: .6 },
  sound: { root: 55, chord: [1, 1.5, 2.25, 3], noise: [240, .05], bright: 900 },
  build() {
    const S = new THREE.Scene(), O = { value: V3(0, 8, -62) }, r = rng(9);
    const sky = skyDome(`
      vec3 o=normalize(uO);float ang=acos(clamp(dot(d,o),-1.,1.));
      vec3 q=d*2.6;float w=fbm3(q+vec3(0.,uTime*.03,0.));float n=fbm3(q*1.7+w*2.2+vec3(uTime*.05,0.,-uTime*.03));float fine=fbm3(q*6.+n*3.-uTime*.06);
      vec3 hot=mix(vec3(1.05,.30,.07),vec3(2.1,1.35,.72),smoothstep(.25,.72,n));hot=mix(hot,vec3(2.9,2.5,2.),smoothstep(.55,.82,n*.6+fine*.5));hot*=(.16+.62*fine*fine+.25*n)*mix(1.,.55,smoothstep(.3,.6,w));
      float rip=0.;if(uE>.001){float k=uE*9.;rip=sin(ang*34.-k*16.)*exp(-sq((ang-k*.42)*2.2))*exp(-uE*4.)*smoothstep(0.,.01,uE);hot*=1.+.85*rip;hot+=vec3(1.6,1.1,.6)*pow(max(rip,0.),3.)+vec3(2.,1.5,.9)*exp(-ang*ang*50.)*exp(-uE*30.);}
      float front=(uE-.06)*7.5;float cl=smoothstep(front,front-1.1,ang+ (n-.5)*1.6)*smoothstep(.05,.12,uE);float cool=smoothstep(.1,.36,uE);
      vec3 dim=mix(hot,vec3(.45,.05,.02)*n,cool);
      vec3 deep=vec3(.006,.007,.018)+vec3(.05,.022,.06)*sq(fbm3(d*2.2+4.))*1.4+vec3(.9,.95,1.)*stars(d,60.,uTime)*smoothstep(.62,.8,uE)*.9;{vec3 wq=d*3.1+vec3(0.,0.,uTime*.004);float wr=ridge3(wq+.5*fbm3l(wq*1.4));float web=pow(wr*1.06,13.);float kn=pow(n3(d*9.+3.),3.);deep+=(vec3(.10,.13,.46)*web*1.3+vec3(.9,.42,.22)*web*web*kn*3.)*smoothstep(.34,.62,uE)*smoothstep(.04,.30,ang);}
      c=mix(dim*(1.-.93*cool),deep,cl);`, { uO: O }, 'uniform vec3 uO;');
    S.add(sky);
    // near fog: large soft clouds you drift through
    const n1 = 420, a1 = new Float32Array(n1 * 4); for (let i = 0; i < n1 * 4; i++) a1[i] = r();
    S.add(points(n1, { aS: [a1, 4] }, mat(`attribute vec4 aS;varying float vK;void main(){vec3 p=(fract(aS.xyz+vec3(0.,0.,uTime*.012)+vec3(sin(uTime*.05+aS.w*9.)*.02,0.,0.))-.5)*vec3(80.,60.,90.);vK=smoothstep(0.,14.,-p.z)*smoothstep(45.,30.,-p.z)*(1.-smoothstep(.04,.26,uE));vec4 m=viewMatrix*vec4(p+vec3(0.,0.,0.),1.);gl_Position=projectionMatrix*m;gl_PointSize=min(300.,uPx*(7000.+12000.*aS.w)/-m.z);}`,
      SOFT + `varying float vK;void main(){float a=soft();gl_FragColor=vec4(vec3(1.2,.62,.24)*a*.035*vK,1.);}`, {}, ADD), 3));
    // the cosmic web: particles displaced along the gradient of a random field (Zel'dovich approximation)
    const N = 90000, PT = innerWidth / innerHeight < .95, BX = PT ? [96, 150, 130] : [210, 120, 130], a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = r();
    let K = ''; for (let i = 0; i < 11; i++) { const m = .10 + r() * .20, th = Math.acos(2 * r() - 1), ph = r() * TAU, k = [m * Math.sin(th) * Math.cos(ph), m * Math.sin(th) * Math.sin(ph), m * Math.cos(th)]; const A = .86 / m / 3.4; K += `{vec3 k=vec3(${k.map(x => x.toFixed(4))});float f=dot(k,q)+${(r() * TAU).toFixed(3)};G+=k/${m.toFixed(4)}*cos(f)*${A.toFixed(3)};L+=sin(f)*${(A * m).toFixed(4)};}`; }
    S.add(points(N, { aS: [a, 4] }, mat(`attribute vec4 aS;uniform vec3 uO;varying vec3 vC;varying float vS;
      void main(){vec3 q=(aS.xyz-.5)*vec3(${BX.map(x => x.toFixed(1))})+vec3(0.,0.,-52.);vec3 G=vec3(0.);float L=0.;${K}
       float D=smoothstep(.2,.8,uE)*1.12;vec3 p=q-G*D*3.1;float rho=1./max(.16,1.-L*D*3.1*.33);
       vec3 v=p-uO;float R=${PT ? '10.5' : '14.'},l=length(v);float sh=smoothstep(R*2.1,R*1.1,l)*step(.12,aS.w);float wob=1.+.10*sin(atan(v.y,v.x)*5.+aS.x)+.05*sin(atan(v.y,v.x)*13.);vec3 tg=uO+vec3(normalize(v.xy+1e-3)*(R*wob+(aS.w-.56)*3.4*(.4+aS.y)),v.z*.12);p=mix(p,tg,sh*.97*smoothstep(.10,.75,uE));
       float ring=sh;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
       float star=step(.982,aS.w)*smoothstep(.58+.2*aS.x,.64+.2*aS.x,uE);float tw=.7+.3*sin(uTime*(2.+aS.y*3.)+aS.z*40.);
       vC=mix(vec3(.16,.22,.75),vec3(1.5,.80,.50),sat((rho-1.)*.42))*(.34+.42*rho);vC=mix(vC,mix(vec3(.6,.8,1.6),vec3(1.5,1.,.7),aS.x)*1.1,ring*smoothstep(.3,.8,uE));vC+=star*vec3(2.4,2.1,2.2)*tw;
       vC*=smoothstep(.12,.34,uE)*smoothstep(118.,55.,-m.z)*smoothstep(1.,8.,-m.z);vS=star;
       gl_PointSize=clamp(uPx*(mix(150.,120.+34.*rho,D)+star*700.+ring*70.)/-m.z,1.2,64.);}`,
      `varying vec3 vC;varying float vS;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);float a=exp(-r*r*18.)*smoothstep(.5,.3,r);if(vS>.5)a=exp(-r*r*140.)*2.+exp(-abs(q.x)*60.)*exp(-abs(q.y)*7.)*.5+exp(-abs(q.y)*60.)*exp(-abs(q.x)*7.)*.5;gl_FragColor=vec4(vC*a,1.);}`, { uO: O }, ADD), 4));
    return { scene: S, O,
      tap(ray) { O.value.copy(ray.direction).multiplyScalar(64); return [ray.direction.x, ray.direction.y]; },
      restore(d) { O.value.set(d[0], d[1], -Math.sqrt(Math.max(.1, 1 - d[0] * d[0] - d[1] * d[1]))).multiplyScalar(64); },
      cam(o, T, E) { o.pos.set(Math.sin(T * .06) * 3, Math.cos(T * .05) * 2, 6 - E * 14 + smooth(.8, 1, E) * 6); o.tgt.copy(V3(0, 0, -60)).lerp(O.value, smooth(.45, .85, E)); o.fov = o.p ? 74 : 56; o.roll = Math.sin(T * .04) * .05; } };
  }
};

/* ---------- The collision that made the Moon ---------- */
const PLANET_VS = `varying vec3 vP,vN,vW;uniform vec3 uHit;uniform float uBang;
 void main(){vec3 n=normalize(position);float a=acos(clamp(dot(n,uHit),-1.,1.));float k=uBang;float d=0.;if(k>0.&&k<1.){d=-.22*exp(-a*a*5.)*exp(-k*9.)+.10*sin(a*7.-k*26.)*exp(-sq(a-k*4.5)*2.)*exp(-k*3.);}
 vec3 p=position*(1.+d);vP=n;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
SCENES.moon = {
  ago: 4.5e9, rail: '4.5 billion', sub: 'years ago', date: '4.5 billion years ago', place: 'Above the young Earth', dur: 26,
  hue: '#ff8a5c', says: 'Earth is mostly lava and has no Moon. Touch the planet.',
  lines: [[.01, 'Something the size of Mars is coming.'], [.2, 'Impact.'], [.29, 'Molten rock is thrown into orbit.'], [.52, 'The pieces start to stick together.'], [.8, 'The Moon. Still hot, and very close.']],
  after: 'There are two moons tonight.',
  grade: { gain: [1.05, .98, .95], lift: [.004, .0, .004], sat: 1.12, bloom: .55, streak: .13, tint: [1.2, .55, .25], vig: .5 },
  sound: { root: 41.2, chord: [1, 1.189, 1.5, 2], noise: [90, .10], bright: 420 },
  build() {
    const S = new THREE.Scene(), sun = V3(-.72, .28, .62).normalize(), hit = { value: V3(.35, .45, .82).normalize() }, bang = { value: 0 }, heat = { value: .4 }, mp = { value: V3() }, r = rng(4);
    const SUN = `const vec3 SUN=vec3(${sun.toArray().map(x => x.toFixed(4))});`;
    S.add(skyDome(`float b=exp(-sq(dot(d,normalize(vec3(.3,.8,.35)))*3.2));float n=fbm3(d*5.);c=vec3(.004,.005,.012)+vec3(.8,.88,1.)*stars(d,55.,uTime)*1.2+b*(vec3(.09,.05,.06)*pow(n,1.6)+vec3(.02,.03,.07)*n)*.9;c+=b*vec3(1.,.85,.7)*stars(d.zxy,120.,uTime)*.6;
      float s=max(dot(d,SUN),0.);c+=vec3(1.,.85,.65)*(pow(s,900.)*9.+pow(s,40.)*.12);c+=vec3(.55,.12,.05)*pow(fbm3(d*2.5+3.),3.)*.5;`, {}, SUN));
    const earth = mesh(new THREE.SphereGeometry(10, 128, 96), mat(PLANET_VS, `varying vec3 vP,vN,vW;uniform vec3 uHit;uniform float uBang,uHeat;${SUN}
      void main(){vec3 q=vP*3.2;float w=fbm3(q+uTime*.012);float cr=ridge3(q*1.6+w*1.9);float cr2=ridge3(q*5.+w*2.);float plate=fbm3(q*2.6+w);
       float a=acos(clamp(dot(vP,uHit),-1.,1.));float local=uBang>0.?exp(-a*a*2.2)*exp(-max(uBang-.02,0.)*12.)*1.9+.5*exp(-sq((a-uBang*5.)*2.4))*exp(-uBang*3.):0.;
       float h=uHeat+local;float lava=smoothstep(.90-h*.30,1.02-h*.10,cr*.74+cr2*.26+plate*.10);float pool=smoothstep(.80-h*.36,.90-h*.34,plate);
       vec3 rock=mix(vec3(.030,.022,.024),vec3(.115,.062,.048),plate)*(.6+.8*cr2);float bump=(fbm3(q*9.)-.5);vec3 n=normalize(vN+bump*.55*vec3(1.,.3,-.6));
       float df=max(dot(n,SUN),0.);vec3 V=normalize(cameraPosition-vW);vec3 c=rock*(df*2.6+.02);
       c+=blackbody(sat(.16+.26*h+lava*.26))*lava*(.5+.45*h)*(1.-.5*pool);c+=blackbody(sat(.24+.24*h+.35*(cr2-.5)))*pool*(.55+h*.35)*(.7+.5*w);
       c+=vec3(3.,1.5,.6)*local*local*.30;float fr=pow(1.-max(dot(vN,V),0.),2.6);c+=vec3(.9,.28,.10)*fr*(.35+.8*df+.8*h);c*=1.-.52*smoothstep(.45,1.,uHeat);gl_FragColor=vec4(c,1.);}`, { uHit: hit, uBang: bang, uHeat: heat }));
    S.add(earth);
    S.add(mesh(new THREE.SphereGeometry(11.6, 64, 48), mat(`varying vec3 vN,vW;void main(){vN=normalize(position);vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      `varying vec3 vN,vW;uniform float uHeat;${SUN}void main(){vec3 V=normalize(cameraPosition-vW);float k=max(dot(-vN,V),0.);float a=pow(smoothstep(.0,.52,k),2.6);gl_FragColor=vec4(vec3(1.,.33,.12)*a*(.12+.75*max(dot(vN,SUN)+.35,0.)+uHeat*uHeat*.7),1.);}`, { uHeat: heat }, Object.assign({ side: THREE.BackSide }, ADD)), 1));
    const theiaM = { uDie: { value: 0 } };
    const theia = mesh(new THREE.SphereGeometry(5.2, 80, 60), mat(`varying vec3 vP,vN,vW;void main(){vP=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*vP);gl_Position=projectionMatrix*viewMatrix*w;}`,
      `varying vec3 vP,vN,vW;uniform float uDie;${SUN}void main(){vec3 q=vP*3.;float w=fbm3(q+5.);float n=fbm3(q*2.5+w*2.);float cr=ridge3(q*2.2+w);vec3 c=mix(vec3(.16,.10,.07),vec3(.42,.27,.19),n)*(.5+.7*cr);vec3 N=normalize(vN+(n-.5)*.7);c*=max(dot(N,SUN),0.)*2.4+.03;float l=smoothstep(.86-uDie*.38,.99,cr);c+=blackbody(.35+uDie*.3)*l*(.3+uDie*.55);float fr=pow(1.-max(dot(vN,normalize(cameraPosition-vW)),0.),3.);c+=vec3(.8,.35,.15)*fr*(.25+uDie*.5);gl_FragColor=vec4(c,1.);}`, theiaM));
    S.add(theia);
    const FA = V3(.24, .82, .5).normalize(), FB = V3(-.62, -.2, .75); FB.addScaledVector(FA, -FB.dot(FA)).normalize(); const FN = FA.clone().cross(FB);
    const vec = v => `vec3(${v.toArray().map(x => x.toFixed(4))})`;
    const N = 46000, a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = r();
    S.add(points(N, { aS: [a, 4] }, mat(`attribute vec4 aS;uniform vec3 uHit,uMoon;varying vec3 vC;varying float vR;const vec3 A=${vec(FA)},B=${vec(FB)},N=${vec(FN)};
      void main(){float t=max(uE-.2,0.);vec3 rd=normalize(aS.xyz-.5+1e-3);vec3 tg=normalize(cross(N,uHit));
       vec3 v=normalize(uHit*(.9+aS.y)+tg*(1.5*aS.x+.2)+rd*(.35+aS.w))*(18.+130.*aS.z*aS.z);vec3 bal=uHit*9.5+v*t*(1.-t*.9);
       float R=15.5+15.*pow(aS.x,1.3)+1.4*sin(aS.y*60.);float an=aS.y*TAU_+(uE*22.+uTime*.10)*pow(22./R,1.5);
       vec3 ring=(A*cos(an)+B*sin(an))*R+N*(aS.z-.5)*(1.6+7.*exp(-t*9.));float k=smoothstep(.02+.10*aS.w,.24+.10*aS.w,t);vec3 p=mix(bal,ring,k);
       float m=smoothstep(.52+.24*aS.w,.66+.26*aS.w,uE);p=mix(p,uMoon+rd*2.4*(1.-m*.3)+(ring-uMoon)*(1.-m)*(1.-m)*.4,m);
       float lr=length(p);if(lr<10.2)p*=10.2/lr*.2+.8;
       vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float T=sat(1.05-t*2.3-.25*aS.z);float lit=max(dot(normalize(p),${vec(sun)}),0.)*.5+.5;
       float shd=smoothstep(8.5,11.,length(cross(p,${vec(sun)})))+step(0.,dot(p,${vec(sun)}));shd=sat(shd);
       vC=blackbody(T)*smoothstep(.0,.35,T)*.9+(vec3(.85,.62,.48)*lit*(.25+.75*shd)+vec3(.5,.14,.04)*aS.y)*(1.-T)*.75;vC*=step(.2,uE)*(1.-.97*smoothstep(.9,1.,m));vR=T;
       float big=step(.97,aS.w);gl_PointSize=clamp(uPx*(70.+110.*aS.z*aS.z+big*230.)*(1.+2.2*exp(-t*16.))/-mv.z,1.,46.);}`.replace('TAU_', '6.28318'),
      `varying vec3 vC;varying float vR;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);float a=mix(smoothstep(.5,.34,r),exp(-r*r*16.)*smoothstep(.5,.3,r),sat(vR*1.5));vec3 n=vec3(q*2.,.6);gl_FragColor=vec4(vC*a*(.75+.5*dot(normalize(n),vec3(-.6,-.4,.6))*(1.-vR)),1.);}`, { uHit: hit, uMoon: mp }, ADD), 4));
    const moonU = { uAge: { value: 0 } }, moon = moonMesh(2.7, SUN, moonU); S.add(moon);
    const shell = mesh(new THREE.SphereGeometry(1, 48, 32), mat(`varying vec3 vN,vW;void main(){vN=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      `varying vec3 vN,vW;uniform float uA;void main(){float k=1.-abs(dot(vN,normalize(cameraPosition-vW)));gl_FragColor=vec4(mix(vec3(1.,.4,.15),vec3(1.,.85,.7),k)*pow(k,4.)*uA,1.);}`, { uA: { value: 0 } }, Object.assign({ side: THREE.DoubleSide }, ADD)), 6); S.add(shell);
    const fl = fireball(); fl.children[0].visible = fl.children[1].visible = false; S.add(fl);
    const from = V3();
    const place = () => from.copy(hit.value).multiplyScalar(16).add(V3(5, 21, 4)); place();
    return { scene: S,
      tap(ray) { const p = ray.intersectSphere(new THREE.Sphere(V3(), 10), V3()); if (p) hit.value.copy(p).normalize(); else { ray.closestPointToPoint(V3(), hit.value); hit.value.normalize(); } place(); return hit.value.toArray(); },
      restore(d) { hit.value.fromArray(d); place(); },
      update(T, E) {
        const ap = clamp(E / .2), t = Math.max(0, E - .2), u = Math.pow(ap, 1.25), v = 1 - u; theia.position.set(-16, 66, -120).multiplyScalar(v * v).addScaledVector(from, 2 * u * v).addScaledVector(hit.value, u * u * (14.2 - smooth(0, .035, t) * 8));
        theia.scale.setScalar(E > 0 ? 1 - smooth(.012, .045, t) * .98 : 1); theia.visible = E > 0 && t < .045; theia.rotation.y = T * .1; theiaM.uDie.value = smooth(.13, .2, E);
        bang.value = E > .2 ? clamp(t * 1.6, .0001, 1) : 0; heat.value = lerp(.36, 1, smooth(.2, .26, E)) - smooth(.4, 1, E) * .42; earth.rotation.y = 0;
        const an = -1.9 * (1 - E) * 3 + (T % 1e4) * 0; mp.value.copy(FA).multiplyScalar(Math.cos(an)).addScaledVector(FB, Math.sin(an)).multiplyScalar(22);
        moon.position.copy(mp.value); moon.visible = E > .5; moon.scale.setScalar(.15 + .85 * smooth(.54, .86, E)); moon.rotation.y = T * .03; moonU.uAge.value = smooth(.72, 1.25, E);
        shell.visible = t > 0 && t < .16; shell.scale.setScalar(10 + t * 420); shell.material.uniforms.uA.value = 2.2 * Math.exp(-t * 26); fl.visible = t > 0 && t < .2; fl.position.copy(hit.value).multiplyScalar(11); fl.scale.setScalar(90); fl.u.uI.value = .9 * Math.exp(-t * 55);
      },
      cam(o, T, E) { const k = smooth(.18, .4, E), e = smooth(.66, .96, E), z = lerp(lerp(o.p ? 60 : 38, o.p ? 88 : 56, k), o.p ? 58 : 42, e); o.pos.set(Math.sin(T * .05) * 3 + e * 3, 4 + k * 8 - e * 6, z); o.tgt.set(2.5 * e, (o.p ? 3.5 : 1) - k * 2.5 + 7 * e, 0); o.fov = o.p ? 48 : 46; o.roll = -.08 + Math.sin(T * .07) * .02; o.shake = .9 * Math.exp(-Math.max(0, E - .2) * 22) * (E > .2 ? 1 : 0) + smooth(.12, .2, E) * .06 * (E < .2 ? 1 : 0); o.flash = E > .2 ? .75 * Math.exp(-(E - .2) * 70) : 0; } };
  }
};
function moonMesh(R, SUN, u) {
  return mesh(new THREE.SphereGeometry(R, 72, 54), mat(`varying vec3 vP,vN,vW;void main(){vP=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*vP);gl_Position=projectionMatrix*viewMatrix*w;}`,
    `varying vec3 vP,vN,vW;uniform float uAge;${SUN}
     vec2 crater(vec3 p,float s){vec3 i=floor(p*s),f=fract(p*s);float h=0.,r=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 o=h33(i+g);float rad=.18+.32*h31(i+g+9.);float d=length(g+o-f)/rad;h+=smoothstep(1.,.55,d)*-.7+exp(-sq((d-1.)*5.))*.6;r+=exp(-d*d*.6)*step(.85,h31(i+g+3.));}return vec2(h,r);}
     void main(){vec2 a=crater(vP,3.),b=crater(vP+3.,8.);float h=a.x+b.x*.45;vec3 e=vec3(.012,0.,0.);vec3 t=normalize(cross(vP,vec3(.1,1.,.2))),bt=cross(vP,t);float hx=crater(vP+t*.012,3.).x+crater(vP+3.+t*.012,8.).x*.45,hy=crater(vP+bt*.012,3.).x+crater(vP+3.+bt*.012,8.).x*.45;
      vec3 n=normalize(vN-(t*(hx-h)+bt*(hy-h))*1.5);float mare=smoothstep(.46,.6,fbm3(vP*1.7+2.));vec3 c=mix(vec3(.62,.60,.57),vec3(.27,.27,.28),mare)*(.8+.4*fbm3(vP*9.))+.12*a.y;
      c*=max(dot(n,SUN),0.)*1.9+.012;float cr=ridge3(vP*3.6);float hot=(1.-uAge);c=mix(c,c*.5+blackbody(.25+.6*hot)*smoothstep(1.-hot*.62,1.,cr)*(.2+1.4*hot),hot);gl_FragColor=vec4(c,1.);}`, u));
}

/* ---------- The Mediterranean refills ---------- */
SCENES.flood = {
  ago: 5.33e6, rail: '5.3 million', sub: 'years ago', date: '5.33 million years ago', place: 'The dry bed of the Mediterranean', dur: 27,
  hue: '#9fe3e6', says: 'The Mediterranean has dried to salt. The Atlantic is behind that ridge. Touch it.',
  lines: [[.01, 'A trickle comes over the top.'], [.16, 'The water cuts its own channel.'], [.36, 'Now it carries as much as a thousand Amazons.'], [.6, 'The sea climbs up to ten metres a day.'], [.86, 'Spain and Morocco are on opposite shores again.']],
  after: 'The sea came up through the streets. Something large came with it.',
  grade: { gain: [1.05, 1.02, .96], lift: [.006, .010, .014], sat: 1.08, bloom: .34, streak: .10, tint: [.8, .95, 1], vig: .42 },
  sound: { root: 49, chord: [1, 1.5, 2, 2.67], noise: [700, .04], bright: 700 },
  build() {
    const S = new THREE.Scene(), bx = { value: 4 }, open = { value: 0 }, lev = { value: -4 }, front = { value: 0 };
    const H = (x, z) => { const ax = Math.abs(x + 14 * Math.sin(z * .02)); let h = 2.2 * fbm(x * .05, z * .05, 4) - 2.4;
      const mesa = smooth(.60, .66, noise2(x * .022 + 40, z * .026 + 3)) * smooth(22, 46, ax) * (12 + 8 * noise2(x * .05, z * .05)); h += mesa + mesa * .15 * fbm(x * .3, z * .3, 3);
      const side = smooth(64, 150, ax); h += side * (38 + 34 * ridged(x * .02, z * .02)); const rz = z + 96 + 9 * Math.sin(x * .035) + 7 * (fbm(x * .06, 3, 3) - .5); const rid = Math.exp(-Math.pow(Math.max(0, Math.abs(rz) - 7) / 12, 2)); h = Math.max(h, rid * (41.5 + 13 * ridged(x * .03 + 7, 1.7, 4) * smooth(.25, .8, fbm(x * .024 + 3.1, 8, 2) + .1) + 5 * fbm(x * .12, z * .12, 4)));
      if (z < -108) h = Math.min(h, lerp(h, 20, smooth(-108, -124, z))); return h; };
    const nx = 230, nz = 190, W = 340, D = 300, cz = -60; const tg = terrain(W, D, nx, nz, H, 0, cz);
    const hd = new Uint16Array((nx + 1) * (nz + 1) * 4); for (let i = 0; i < (nx + 1) * (nz + 1); i++) { hd[i * 4] = THREE.DataUtils.toHalfFloat(tg.attributes.position.getY(i)); }
    const ht = new THREE.DataTexture(hd, nx + 1, nz + 1, THREE.RGBAFormat, THREE.HalfFloatType); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true;
    const CH = `uniform float uBx,uOpen,uLev;float chan(float z){return mix(41.-15.*uOpen,max(uLev,.6),pow(smoothstep(-103.,-56.,z),.8));}float nw(){return 3.+17.*uOpen;}`;
    const AIR = `const vec3 SUN=vec3(-.6900,.4600,.5590);vec3 sky(vec3 d){float s=max(dot(d,SUN),0.);vec3 c=mix(vec3(.74,.66,.54),vec3(.07,.27,.56),pow(sat(d.y*1.5+.02),.55));c=mix(c,vec3(1.35,1.05,.72),pow(s,5.)*.55);return c;}
      vec3 air(vec3 c,vec3 w){float l=length(w-cameraPosition);vec3 d=(w-cameraPosition)/l;float f=1.-exp(-pow(l*.0024,1.5));return mix(c,sky(normalize(vec3(d.x,max(d.y,.02),d.z)))*.93,f);}`;
    S.add(skyDome(`c=sky(d);float s=max(dot(d,SUN),0.);c+=vec3(1.,.9,.7)*(pow(s,1400.)*14.+pow(s,60.)*.6);if(d.y>.0){vec2 q=d.xz/(d.y+.12);float n=fbm2(q*vec2(.7,2.1)+uTime*.006);float n2_=fbm2(q*vec2(2.6,6.)+n*2.);c=mix(c,vec3(1.05,.98,.90)*(.75+.4*pow(s,4.)),smoothstep(.50,.90,n*.65+n2_*.42)*.75*smoothstep(0.,.16,d.y));}`, {}, AIR));
    S.add(mesh(tg, mat(`${CH}varying vec3 vW,vN;varying float vCut;void main(){vec3 p=position;float nd=exp(-pow(abs(p.x-uBx-3.*sin(p.z*.15))/nw(),4.))*smoothstep(.0,.12,uOpen);float tgt=chan(p.z)-1.6;vCut=nd*smoothstep(0.,6.,p.y-tgt);p.y=mix(p.y,min(p.y,tgt),nd);vW=p;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `${CH}${AIR}varying vec3 vW,vN;varying float vCut;
      float poly(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=vec2(h21(i+g),h21(i+g+17.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
      void main(){vec3 n=normalize(vN);if(vCut>.05)n=normalize(mix(n,normalize(cross(dFdx(vW),dFdy(vW))),vCut));float bmp=fbm3(vW*.55);n=normalize(n+vec3(n3(vW*1.3)-.5,0.,n3(vW*1.3+9.)-.5)*.55);
       float sl=1.-n.y;float st=sin(vW.y*1.15+fbm2(vW.xz*.05)*9.+bmp*5.)*.6+sin(vW.y*3.1+bmp*6.)*.4;vec3 rock=mix(vec3(.42,.21,.12),vec3(.66,.44,.27),.5+.5*st);rock=mix(rock,vec3(.44,.24,.17),smoothstep(.5,1.,sin(vW.y*.55+1.))*.6);rock*=.62+.7*bmp;
       float dst=length(vW-cameraPosition);float cr=poly(vW.xz*.32);float cr2=poly(vW.xz*1.5);vec3 salt=vec3(.66,.62,.57)*(.78+.3*bmp);salt=mix(salt,vec3(1.02,1.,.97),smoothstep(.13,.0,cr+.05*(bmp-.5))*smoothstep(130.,30.,dst));salt*=1.-.22*smoothstep(.03,.0,cr2)*smoothstep(60.,14.,dst);salt=mix(salt,vec3(.93,.70,.62),smoothstep(.5,.75,fbm2(vW.xz*.045+3.))*.55);
       vec3 c=mix(salt,rock,smoothstep(.10,.30,sl)+smoothstep(3.,8.,vW.y)*.75*(1.-smoothstep(.1,.3,sl)));float wet=smoothstep(uLev+3.,uLev+.3,vW.y)*smoothstep(-2.,0.,uLev)+vCut*.8;c*=mix(1.,.45,sat(wet));
       float df=max(dot(n,SUN),0.);c*=vec3(1.85,1.45,1.0)*df+vec3(.20,.29,.42)*(.55+.45*n.y);gl_FragColor=vec4(air(c,vW),1.);}`, { uBx: bx, uOpen: open, uLev: lev })));
    // the Atlantic, high behind the ridge
    const og = new THREE.PlaneGeometry(1400, 800, 1, 1); og.rotateX(-Math.PI / 2); og.translate(0, 40, -503);
    S.add(mesh(og, mat(`varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `${AIR}varying vec3 vW;void main(){vec3 V=normalize(cameraPosition-vW);vec2 q=vW.xz*.25;vec3 n=normalize(vec3(n2(q+uTime*.8)-.5,3.2,n2(q.yx*1.3-uTime*.7)-.5));vec3 r=reflect(-V,n);float f=.04+.96*pow(1.-max(dot(n,V),0.),5.);vec3 c=mix(vec3(.02,.20,.27),sky(r),f);c+=vec3(1.4,1.2,.9)*pow(max(dot(r,SUN),0.),180.)*2.;gl_FragColor=vec4(air(c,vW),1.);}`)));
    // the torrent
    const pg = new THREE.PlaneGeometry(1, 1, 30, 150);
    S.add(mesh(pg, mat(`${CH}varying vec2 vU;varying vec3 vW;void main(){float v=1.-uv.y,u=uv.x-.5;float z=mix(-112.,-6.,v);float sp=smoothstep(.35,1.,v);float w=nw()*mix(1.75,5.2,sp);vec3 p=vec3(uBx+3.*sin(z*.15)*(1.-sp)+u*w,0.,z);float dome=(1.-4.*u*u);p.y=chan(z)-.3+dome*(1.+2.6*uOpen)*mix(.5,1.,smoothstep(.05,.4,v))*(1.-.75*sp);
        p.y+=(n2(vec2(u*9.,v*34.-uTime*3.4))-.5)*(1.+4.5*uOpen)*smoothstep(.1,.35,v)*(1.-.6*sp);vU=vec2(u,v);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `${CH}${AIR}uniform float uFront;varying vec2 vU;varying vec3 vW;void main(){float u=vU.x*2.,v=vU.y;float w=nw();float s1=fbm2(vec2(u*w*.36,v*22.-uTime*2.6)),s2=fbm2(vec2(u*w*1.1+s1*2.,v*58.-uTime*6.));
        float ed=1.-abs(u)-.28*(1.-s1);float a=smoothstep(0.,.14,ed)*smoothstep(uFront,uFront-.05,v+s1*.05)*smoothstep(1.,.62,v)*smoothstep(.02,.05,uOpen+.03);if(a<.01)discard;
        float foam=smoothstep(.34,.72,s1*.55+s2*.6+smoothstep(.12,.42,v)*.16-.06);vec3 c=mix(vec3(.05,.34,.36),vec3(.30,.30,.24),smoothstep(.3,.8,s1)*.5);c=mix(c,vec3(.98,1.,.98),foam);c*=.62+.65*s2;c*=vec3(1.18,1.1,1.);gl_FragColor=vec4(air(c,vW),a);}`, { uBx: bx, uOpen: open, uLev: lev, uFront: front }, { transparent: true, side: THREE.DoubleSide }), 2));
    // the new sea
    const wg = new THREE.PlaneGeometry(W, D, 1, 1); wg.rotateX(-Math.PI / 2); wg.translate(0, 0, cz);
    const water = new Water(wg, -4, `${AIR}uniform sampler2D uH;uniform float uBx,uOpen,uLev,uFr;void main(){vec2 hv=vec2((vW.x+${W / 2}.)/${W}.,(vW.z-(${cz - D / 2}.))/${D}.);float h=texture2D(uH,hv).r;float dep=uLev-h;vec2 q=vW.xz;float ds=length(q-vec2(uBx,-58.));float n=fbm2(q*.12+uTime*.15);float fr=uFr+(n-.5)*26.-ds;if(fr<0.||vW.z<-90.&&dep<0.)discard;
        vec2 e=vec2(.35,0.);float t=uTime*1.1;float a0=fbm2(q*.35+t*.4),a1=fbm2((q+e.xy)*.35+t*.4),a2=fbm2((q+e.yx)*.35+t*.4);float churn=exp(-ds*.018)*uOpen;vec3 N=normalize(vec3((a0-a1)*(1.6+5.*churn),1.,(a0-a2)*(1.6+5.*churn)));vec3 V=normalize(cameraPosition-vW);
        float f=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 body=mix(vec3(.10,.50,.48),vec3(.012,.17,.23),smoothstep(0.,14.,dep));body=mix(body,vec3(.34,.33,.26),exp(-dep*.4)*.4);vec3 c=mix(body,refl(N.xz*vec2(.09,.14)),sat(f*1.2));vec3 r=reflect(-V,N);c+=vec3(1.5,1.25,.9)*pow(max(dot(r,SUN),0.),140.)*1.6;
        float fm=smoothstep(1.7,.0,dep+(n-.5)*2.)+smoothstep(12.,0.,fr)+churn*smoothstep(.42,.75,fbm2(q*.22+vec2(0.,-uTime*.9))+churn*.22);c=mix(c,vec3(1.02,1.04,1.02)*(.72+.5*a0),sat(fm)*.92);gl_FragColor=vec4(air(c,vW),smoothstep(0.,2.,fr));}`, { uH: { value: ht }, uBx: bx, uOpen: open, uLev: lev, uFr: { value: 0 } }, .36);
    water.mesh.renderOrder = 2; S.add(water.mesh);
    // spray
    const r = rng(8), n = 5200, a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = r();
    S.add(points(n, { aS: [a, 4] }, mat(`${CH}attribute vec4 aS;varying float vA;void main(){float big=step(.88,aS.w);float l=fract(aS.w*7.+uTime*(big>.5?.09:.32)*(.6+aS.x));float z0=mix(-88.,-34.,pow(aS.y,.8));float w=nw()*(1.+smoothstep(-80.,-40.,z0)*1.6);vec3 p=vec3(uBx+(aS.x-.5)*w*1.6,chan(z0),z0);
       vec3 v=vec3((aS.x-.5)*16.,10.+22.*aS.z,10.+16.*aS.y)*(.35+.9*uOpen);p+=v*l*(big>.5?1.7:1.);p.y-=(big>.5?6.:26.)*l*l*(.4+uOpen);p.x+=l*6.;vA=sin(l*3.14)*smoothstep(.05,.45,uOpen)*(big>.5?.022:.55);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(big>.5?260.:14.,uPx*(big>.5?(6000.+12000.*l)*(.4+uOpen):170.)/-m.z);}`,
      SOFT + `varying float vA;void main(){gl_FragColor=vec4(1.12,1.12,1.10,soft()*vA*1.4);}`, { uBx: bx, uOpen: open, uLev: lev }, ALPHA), 6));
    // a flock leaving in a hurry
    const bn = 46, ba = new Float32Array(bn * 4); for (let i = 0; i < bn * 4; i++) ba[i] = r(); const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .5, 0, 0, -.5, -1.6, 0, -.3, 0, 0, .5, 1.6, 0, -.3, 0, 0, -.5]), 3));
    S.add(mesh(instanced(bg, bn, { iA: [ba, 4] }), mat(`attribute vec4 iA;void main(){vec3 p=position*.55;p.y+=abs(position.x)*.5*sin(uTime*(7.+iA.x*4.)+iA.y*20.);float t=uTime*.7;vec3 o=vec3(-34.+70.*iA.x+10.*sin(uTime*.12),19.+11.*iA.y+2.*sin(t+iA.z*9.),-46.+34.*iA.z+uE*190.);vec4 w=vec4(p+o,1.);gl_Position=projectionMatrix*viewMatrix*w;}`, `void main(){gl_FragColor=vec4(.10,.09,.10,1.);}`, {}, { side: THREE.DoubleSide }), 3));
    return { scene: S, water,
      tap(ray) { const k = (-92 - ray.origin.z) / Math.min(-.05, ray.direction.z); bx.value = clamp(ray.origin.x + ray.direction.x * k, -30, 30); return [bx.value]; }, restore(d) { bx.value = d[0]; },
      update(T, E) { open.value = smooth(.0, .42, E) * .92 + smooth(.42, .9, E) * .08; front.value = smooth(.0, .15, E) * 1.08; lev.value = lerp(-4, 25, smooth(.2, 1, E)); water.y = lev.value; water.mesh.visible = E > .1; water.mesh.material.uniforms.uFr.value = smooth(.1, .5, E) * 210; water.off = E < .1; },
      cam(o, T, E) { const k = smooth(.3, .95, E), l = lev.value; o.pos.set(Math.sin(T * .05) * 4 - k * 14, Math.max(4.2 + smooth(.12, .3, E) * 9, l + 9) + k * 20, lerp(34, 46, k)); o.tgt.set(bx.value * smooth(0, .15, E) * .8, lerp(o.p ? 25 : 19, 22, k), -92); o.fov = o.p ? 72 : 46; o.roll = 0; o.shake = smooth(.1, .4, E) * .16 * (1 - k * .8); } };
  }
};

/* ---------- The coal swamp ---------- */
SCENES.swamp = {
  ago: 3e8, rail: '300 million', sub: 'years ago', date: '300 million years ago', place: 'A swamp that will become coal', dur: 25,
  hue: '#cfe08a', says: 'The air is thick with oxygen. There are no birds and no flowers yet. Touch a tree.',
  lines: [[.01, 'Lightning.'], [.08, 'With this much oxygen, even wet wood burns.'], [.2, 'Griffinflies, wide as pigeons.'], [.5, 'One of them turns around.'], [.72, 'It has never seen a face before.']],
  after: 'Griffinflies are hunting between the towers.',
  grade: { gain: [1.0, 1.04, .9], lift: [.002, .006, .004], sat: 1.12, bloom: .5, streak: .14, tint: [1, .9, .5], vig: .6 },
  sound: { root: 65.4, chord: [1, 1.26, 1.5, 1.89], noise: [2600, .022], bright: 800, bugs: 1 },
  build() {
    const S = new THREE.Scene(), r = rng(21), fl = { value: 0 }, fp = { value: V3(-6, 0, -34) }, fi = { value: 0 };
    const AIR = `uniform float uFl,uFi;uniform vec3 uFp;const vec3 SUN=vec3(.30,.42,-.857);vec3 haze(vec3 d){float s=max(dot(d,SUN),0.);vec3 c=mix(vec3(.105,.125,.068),vec3(.045,.080,.070),sat(d.y*1.6));c+=vec3(.95,.74,.30)*(pow(s,7.)*.42+pow(s,40.)*.5);return c+vec3(.75,.85,1.1)*uFl*.55;}
      vec3 air(vec3 c,vec3 w){vec3 q=w-cameraPosition;float l=length(q);float f=1.-exp(-l*.0155*(1.+.9*exp(-max(w.y,0.)*.22)));float fd=length(w-uFp-vec3(0.,5.,0.));c+=c*vec3(3.4,1.2,.3)*uFi*exp(-fd*.12)*1.5;c+=c*vec3(1.4,1.6,2.)*uFl*2.;return mix(c,haze(q/l)+vec3(1.1,.34,.07)*uFi*exp(-fd*.11)*.26,f);}`;
    const A = () => ({ uFl: fl, uFp: fp, uFi: fi });
    S.add(skyDome(`c=haze(d);float n=fbm2(d.xz/(abs(d.y)+.25)*1.6+uTime*.01);c*=.82+.45*n;`, A(), AIR));
    // scale trees: bark of leaf scars, drooping crown
    const L = [{ g: new THREE.CylinderGeometry(.018, .038, 1, 10, 14, true), m: T4(0, .5, 0), p: 0 }];
    const strip = (len, w, droop, ang, y, out, part, k = 4) => { const g = new THREE.PlaneGeometry(1, 1, 1, k), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + .5, u = p.getX(i); p.setXYZ(i, u * w * (1 - v * .9), y + (v * .62 - v * v * droop) * len, out + v * len); } g.computeVertexNormals(); return { g, m: T4(0, 0, 0, 0, ang, 0), p: part }; };
    for (let i = 0; i < 64; i++) { const k = i / 64; L.push(strip(.10 + .11 * r(), .011, 1.1 + r() * 1.2, r() * TAU, .86 + .15 * k, .012, 1)); }
    for (let i = 0; i < 5; i++) L.push({ g: new THREE.CylinderGeometry(.004, .012, .15, 5, 1, true), m: T4(0, .9, 0, .55, i * 1.26, 0).multiply(T4(0, .07, 0)), p: 0 });
    const tg = merge(L), nT = 120, ta = new Float32Array(nT * 4), tb = new Float32Array(nT * 2); let k = 0;
    while (k < nT) { const z = 4 - Math.pow(r(), .75) * 84, x = (r() - .5) * (30 + Math.abs(z) * 1.35), gap = 4.2 + 2.2 * Math.sin(z * .12) + (z > -14 ? 1.2 : 0); if (Math.abs(x - 2.5 * Math.sin(z * .09)) < gap) continue; ta.set([x, z, r() * TAU, 17 + r() * 17], k * 4); tb.set([r(), r()], k * 2); k++; }
    S.add(mesh(instanced(tg, nT, { iA: [ta, 4], iB: [tb, 2] }), mat(`attribute float part;attribute vec4 iA;attribute vec2 iB;varying vec3 vN,vW,vL;varying vec2 vU;varying float vP;void main(){vec3 p=position,n=normal;vP=part;vU=uv;vL=p;p.xz=rot(iA.z)*p.xz;n.xz=rot(iA.z)*n.xz;float h=p.y;p.xz*=1.+.9*exp(-h*26.);p*=iA.w;p.xz+=h*h*(iB-.5)*3.;p.xz+=h*h*.25*vec2(sin(uTime*.6+iA.x),cos(uTime*.5+iA.y));if(part>.5)p.y+=sin(uTime*1.7+iA.x+position.x*40.)*.10;p.xz+=iA.xy;p.y-=.35;vN=n;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `${AIR}varying vec3 vN,vW,vL;varying vec2 vU;varying float vP;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c;float bl=max(dot(n,SUN),0.);if(vP<.5){vec2 q=vec2(vU.x*22.,vW.y*4.2);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float dia=smoothstep(.44,.30,f.x+f.y);float sc=smoothstep(.10,.0,length(fract(q)-.5));c=mix(vec3(.055,.045,.03),vec3(.20,.16,.10),dia)*(.6+.8*n3(vW*3.));c-=.06*sc;float moss=smoothstep(.45,.7,fbm3(vW*vec3(1.4,.35,1.4)))*smoothstep(13.,0.,vW.y);c=mix(c,vec3(.10,.17,.03),moss*.8);n=normalize(n+(dia-.5)*.3);c*=vec3(1.9,1.6,1.)*max(dot(n,SUN),0.)+vec3(.45,.55,.40);}
       else{c=mix(vec3(.035,.075,.025),vec3(.13,.18,.045),vU.y);c*=vec3(1.7,1.5,.8)*(bl+.5*pow(max(dot(normalize(vW-cameraPosition),SUN),0.),3.)*2.)+vec3(.5,.6,.45);}gl_FragColor=vec4(air(max(c,0.),vW),1.);}`, A(), { side: THREE.DoubleSide })));
    // banks, ferns, horsetails
    const bank = (x, z) => { const m = Math.abs(x - 2.5 * Math.sin(z * .09)) - (3.6 + 2 * Math.sin(z * .12)); return -.5 + 1.15 * smooth(0, 5, m) * (.5 + fbm(x * .3, z * .3, 3)) + 1.6 * smooth(6, 40, m) * fbm(x * .1, z * .1, 3); };
    S.add(mesh(terrain(150, 110, 110, 90, bank, 0, -38), mat(`varying vec3 vW,vN;void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `${AIR}varying vec3 vW,vN;void main(){float n=fbm2(vW.xz*1.7);vec3 c=mix(vec3(.035,.03,.018),vec3(.09,.13,.03),smoothstep(.35,.65,n));c*=(.6+.8*n2(vW.xz*9.));c*=vec3(1.5,1.3,.8)*max(normalize(vN).y*.5,0.)+.5;gl_FragColor=vec4(air(c,vW),1.);}`, A())));
    const F = []; for (let i = 0; i < 17; i++) F.push(strip(.7 + r() * .5, .17, .85 + r() * .5, i / 17 * TAU + r() * .3, 0, .03, 1, 7)); const fg = merge(F), nF = 330, fa = new Float32Array(nF * 4); k = 0;
    while (k < nF) { const z = 11 - r() * 62, x = (r() - .5) * 60, m = Math.abs(x - 2.5 * Math.sin(z * .09)) - (3.7 + 2 * Math.sin(z * .12)); if (m < 0 || m > 16) continue; fa.set([x, z, r() * TAU, (1 + r() * 1.5) * (z > 6 ? .8 : 1)], k * 4); k++; }
    S.add(mesh(instanced(fg, nF, { iA: [fa, 4] }), mat(`attribute vec4 iA;varying vec3 vN,vW;varying vec2 vU;void main(){vec3 p=position,n=normal;vU=uv;p.xz=rot(iA.z)*p.xz;n.xz=rot(iA.z)*n.xz;p*=iA.w;float l=length(p.xz);p.y+=sin(uTime*1.3+iA.x*2.+l*2.)*.05*l;p.xz+=iA.xy;p.y+=.12;vN=n;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `${AIR}varying vec3 vN,vW;varying vec2 vU;void main(){float u=abs(vU.x-.5)*2.,v=vU.y;float leaf=abs(fract(v*17.-u*.7)-.5)*2.;if(u>.08&&leaf>.72)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=mix(vec3(.03,.065,.018),vec3(.15,.21,.05),v*.6+.3*(1.-u));float tr=sq(max(dot(normalize(vW-cameraPosition),SUN),0.));c*=vec3(1.8,1.6,.8)*(max(dot(n,SUN),0.)*.8+tr*.8)+vec3(.42,.5,.4);gl_FragColor=vec4(air(c,vW),1.);}`, A(), { side: THREE.DoubleSide })));
    // shafts of sun
    const rn = 13, ra = new Float32Array(rn * 4); for (let i = 0; i < rn; i++) ra.set([(r() - .5) * 38, -8 - r() * 40, r(), 1.5 + r() * 3.5], i * 4);
    const pl = new THREE.PlaneGeometry(1, 1, 1, 1); S.add(mesh(instanced(pl, rn, { iA: [ra, 4] }), mat(`attribute vec4 iA;varying vec2 vU;varying float vS;void main(){vU=uv;vS=iA.z;vec3 p=vec3(uv.x-.5,0.,0.)*iA.w;float h=uv.y*42.;p+=vec3(iA.x,h-.5,iA.y)+vec3(.30,0.,-.3)*h*.9;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, `varying vec2 vU;varying float vS;uniform float uFl;void main(){float u=abs(vU.x-.5)*2.;float a=smoothstep(1.,0.,u)*smoothstep(0.,.12,vU.y)*smoothstep(1.,.5,vU.y);a*=.35+.8*n2(vec2(vU.x*5.+vS*30.,uTime*.12+vS*9.));a*=.6+.6*fbm2(vec2(vU.x*3.+vS*9.,vU.y*7.-uTime*.08));gl_FragColor=vec4(vec3(1.,.85,.42)*a*.17*(1.-uE*.5),1.);}`, { uFl: fl }, Object.assign({ side: THREE.DoubleSide }, ADD)), 6));
    const wg = new THREE.PlaneGeometry(150, 110); wg.rotateX(-Math.PI / 2); wg.translate(0, 0, -38);
    const water = new Water(wg, 0, `${AIR}void main(){vec2 q=vW.xz;vec3 V=normalize(cameraPosition-vW);float t=uTime*.35;vec2 e=vec2(.08,0.);float a0=fbm2(q*1.1+t),a1=fbm2((q+e.xy)*1.1+t),a2=fbm2((q+e.yx)*1.1+t);vec2 g=vec2(a0-a1,a0-a2)*2.2;float dr=length(q-uFp.xz);g+=normalize(q-uFp.xz)*sin(dr*1.4-uE*160.)*exp(-dr*.06)*exp(-uE*14.)*step(.005,uE)*.3;
      float f=.05+.95*pow(1.-max(V.y,0.),4.);vec3 c=mix(vec3(.018,.026,.010),refl(g*vec2(.16,.22)),sat(f+.12));float w=fbm2(q*.55+3.);float pad=smoothstep(.56,.60,w+.10*n2(q*6.));vec3 dw=mix(vec3(.10,.17,.03),vec3(.24,.32,.07),n2(q*16.))*(.8+vec3(.9,.8,.3)*uFi);c=mix(c,dw,pad*.9);gl_FragColor=vec4(air(c,vW)*1.,1.);}`, A(), .4);
    S.add(water.mesh);
    // the bolt
    const bolt = new THREE.Group(), boltU = { uB: { value: 0 } }; const makeBolt = seed => { bolt.children.forEach(c => c.geometry.dispose()); bolt.clear(); const q = rng(seed), P = []; const arm = (p, len, dir, w, dep) => { let a = p.clone(); const n = Math.ceil(len / 1.1); for (let i = 0; i < n; i++) { const b = a.clone().add(V3(dir.x + (q() - .5) * 1.7, dir.y, dir.z + (q() - .5) * .8).multiplyScalar(1.1)); const W = w * (dep ? 1 - i / n : 1); P.push(a.x - W, a.y, a.z, a.x + W, a.y, a.z, b.x - W, b.y, b.z, b.x - W, b.y, b.z, a.x + W, a.y, a.z, b.x + W, b.y, b.z); if (dep < 2 && q() < .11) arm(b, len * .28 * (1 - i / n * .6), V3((q() - .5) * 2.4, -.8, 0), w * .5, dep + 1); a = b; } };
      arm(V3(fp.value.x + 3, 44, fp.value.z), 48, V3(-.07, -1, 0), .11, 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); bolt.add(mesh(g, mat(`void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `uniform float uB;void main(){gl_FragColor=vec4(vec3(5.,6.,9.)*uB,1.);}`, boltU, Object.assign({ side: THREE.DoubleSide }, ADD)), 5)); };
    makeBolt(3); S.add(bolt);
    // fire in the struck tree
    const fireG = new THREE.PlaneGeometry(1, 1, 1, 1), fn = 9, ff = new Float32Array(fn * 4); for (let i = 0; i < fn; i++) ff.set([(r() - .5) * 3.4, r() * 1.4, r() * 50, .7 + r() * .7], i * 4);
    S.add(mesh(instanced(fireG, fn, { iA: [ff, 4] }), mat(`attribute vec4 iA;uniform vec3 uFp;varying vec2 vU;varying float vS;void main(){vU=uv;vS=iA.z;vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vec3 p=uFp+R*((uv.x-.5)*6.5*iA.w+iA.x)+vec3(0.,uv.y*15.*iA.w-.4,iA.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying vec2 vU;varying float vS;uniform float uFi;void main(){vec2 q=vec2((vU.x-.5)*2.,vU.y);float n=fbm2(vec2(q.x*2.+vS,q.y*2.6-uTime*1.7+vS));float n2_=fbm2(vec2(q.x*5.+n*2.+vS,q.y*6.-uTime*3.2));float w=(1.-q.y)*.75*sqrt(sat(q.y*6.));float f=w-abs(q.x+(n-.5)*1.1*q.y)-(n2_-.38)*.55;f=smoothstep(0.,.42,f)*uFi;gl_FragColor=vec4(blackbody(f*.72)*f*.42,1.);}`, { uFp: fp, uFi: fi }, ADD), 5));
    const en = 1500, ea = new Float32Array(en * 4); for (let i = 0; i < en * 4; i++) ea[i] = r();
    S.add(points(en, { aS: [ea, 4] }, mat(`attribute vec4 aS;uniform vec3 uFp;uniform float uFi;varying float vA;void main(){float l=fract(aS.w+uTime*(.10+.14*aS.x));vec3 p=uFp+vec3((aS.x-.5)*4.,l*26.*(.4+aS.y),(aS.z-.5)*4.);p.xz+=l*vec2(sin(uTime*.9+aS.y*30.)*4.+4.*(aS.x-.5)*6.,cos(uTime*.8+aS.z*20.)*3.+l*16.);vA=(1.-l)*uFi*(.5+.5*sin(uTime*9.+aS.x*60.));vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(uPx*70./-m.z,1.5,12.);}`, SOFT + `varying float vA;void main(){gl_FragColor=vec4(vec3(3.2,1.1,.22)*soft()*vA*1.4,1.);}`, { uFp: fp, uFi: fi }, ADD), 6));
    const mn = 900, ma = new Float32Array(mn * 4); for (let i = 0; i < mn * 4; i++) ma[i] = r();
    S.add(points(mn, { aS: [ma, 4] }, mat(`attribute vec4 aS;varying float vA;void main(){vec3 p=vec3((aS.x-.5)*26.,aS.y*9.,12.-aS.z*36.)+vec3(sin(uTime*.4+aS.w*30.),sin(uTime*.3+aS.x*30.)*.6,cos(uTime*.35+aS.y*30.));vA=.35+.65*sin(uTime*2.+aS.w*50.);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(uPx*24./-m.z,1.,7.)*step(.6,-m.z);}`, SOFT + `varying float vA;void main(){gl_FragColor=vec4(vec3(1.,.9,.45)*soft()*max(vA,0.)*.55,1.);}`, {}, ADD), 6));
    // the swarm
    const fU = { uKey: { value: V3(.30, .42, -.857).normalize() }, uKeyC: { value: V3(1.9, 1.55, .85) }, uAmb: { value: V3(.26, .32, .22) }, uAl: { value: 1 } };
    const sn = 120, sa = new Float32Array(sn * 4), sb = new Float32Array(sn * 4); for (let i = 0; i < sn; i++) { const w = innerWidth / innerHeight < .95 ? .55 : 1; sa.set([(r() - .5) * 17 * w, .7 + r() * 5, -7 - r() * 26, r()], i * 4); sb.set([(r() - .5) * 11 * w, .9 + r() * 4.4, r(), r()], i * 4); }
    S.add(mesh(instanced(flyGeo(false), sn, { iA: [sa, 4], iB: [sb, 4] }), mat(FLY_FLAP + `attribute vec4 iA,iB;
      vec3 path(float t,float e){vec3 h=iA.xyz+vec3(sin(t*.7+iA.w*40.)*2.4,sin(t*1.1+iA.w*70.)*.6,cos(t*.6+iA.w*30.)*2.4);float s=clamp((e-.12-iB.z*.22)/.24,0.,1.);float k=s*s*(3.-2.*s);vec3 x=vec3(iB.x,iB.y,19.);vec3 p=mix(h,x,k);p.x+=sin(k*7.+iA.w*20.)*2.4*k*(1.-k)*2.;p.y+=sin(k*9.+iB.w*20.)*1.3*k*(1.-k)*2.;if(iA.w>.72)p=h+vec3(0.,1.+e*1.5,4.);return p;}
      void main(){vec3 p=position,n=normal;flap(p,n,iA.w*50.,52.);float t=uTime;vec3 P=path(t,uE),Q=path(t+.12,uE+.0045*step(.12,uE));vec3 f=normalize(Q-P+vec3(0.,0.,1e-3)),s=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,s);float bank=clamp(dot(Q-P,s),-.3,.3);u=normalize(u-s*bank);s=cross(u,f);mat3 M=mat3(s,u,f);p=M*p*(.46+.24*iB.w)+P;n=M*n;vN=n;vC=col;vUv=uv;vPart=part;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      AIR + FLY_FS + `void main(){vec4 c=flyShade();gl_FragColor=vec4(air(c.rgb,vW),c.a);}`, Object.assign(A(), fU), { transparent: true, side: THREE.DoubleSide }), 4));
    const hero = mesh(flyGeo(true), mat(FLY_FLAP + `uniform float uSp;void main(){vec3 p=position,n=normal;flap(p,n,0.,uSp);if(part>5.5)p.y+=.004*sin(uTime*9.+position.z*30.);vec4 w=modelMatrix*vec4(p,1.);vN=mat3(modelMatrix)*n;vC=col;vUv=uv;vPart=part;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      AIR + FLY_FS + `void main(){vec4 c=flyShade();float l=length(vW-cameraPosition);gl_FragColor=vec4(mix(c.rgb,air(c.rgb,vW),smoothstep(2.5,8.,l)),c.a);}`, Object.assign(A(), fU, { uSp: { value: 34 } }), { transparent: true, side: THREE.DoubleSide }), 7); hero.scale.setScalar(.36); S.add(hero);
    const cp = V3();
    return { scene: S, water,
      tap(ray) { const kz = (-30 - ray.origin.z) / Math.min(-.2, ray.direction.z); fp.value.set(clamp(ray.origin.x + ray.direction.x * kz, -13, 13), 0, -30); makeBolt(fp.value.x * 100 | 0); return [fp.value.x]; }, restore(d) { fp.value.set(d[0], 0, -30); makeBolt(d[0] * 100 | 0); },
      update(T, E) { const b = E > .004 ? Math.exp(-Math.pow((E - .010) / .006, 2)) + .7 * Math.exp(-Math.pow((E - .034) / .009, 2)) : 0; boltU.uB.value = b; bolt.visible = b > .01; fl.value = b * .9; fi.value = smooth(.03, .2, E) * (.92 + .08 * Math.sin(T * 9) * Math.sin(T * 5.3));
        hero.visible = E > .46; const k = smooth(.47, .72, E), o9 = innerWidth / innerHeight < .95 ? 9.08 : 9.45; hero.position.set(lerp(-7, .03, k) + Math.sin(T * 1.3) * .035 * k + Math.sin(k * 5) * (1 - k) * 2, lerp(5, 1.98, k) + Math.sin(T * 2.1) * .03, lerp(-22, o9, k) + Math.sin(T * .9) * .05); hero.lookAt(cp.x + .2 + Math.sin(T * .8) * .4, cp.y + .12, cp.z); hero.rotateZ(Math.sin(T * 1.7) * .08 + (1 - k) * .7); },
      cam(o, T, E) { const c = smooth(.5, .74, E); o.pos.set(Math.sin(T * .11) * .5 * (1 - c), 1.9 + Math.sin(T * .17) * .12 * (1 - c), 11 - smooth(0, .4, E) * .3); cp.copy(o.pos); o.tgt.set(fp.value.x * smooth(.0, .06, E) * .35 * (1 - c), lerp(o.p ? 9.5 : 6.2, 2.1, smooth(.4, .72, E)), -20); if (c > 0) o.tgt.lerp(V3(0, 1.96, 9), c); o.fov = lerp(o.p ? 70 : 52, o.p ? 50 : 38, c); o.roll = Math.sin(T * .13) * .012; o.shake = E < .1 && E > .005 ? .12 * Math.exp(-E * 40) : 0; o.flash = fl.value * .16; } };
  }
};
