// The old man on the far island. He is asleep and worn away until somebody finds the can by his door.
import { THREE, G, mat, put, show, lite, phone, ground, clamp, mix, ss, b64 } from "./core.js?v=ae89bce7";
import { Mass, L, solid, SOLID } from "./mass.js?v=ae89bce7";
import { UB, WAVE, OLD, LAMPS } from "./build.js?v=ae89bce7";
import { M } from "./ubik_data.js?v=ae89bce7";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  TAU = Math.PI * 2,
  FONT = "Federo,Georgia,serif";
const cs = Math.cos(UB.yaw),
  sn = Math.sin(UB.yaw);
export const W = (x, y, z) => V(UB.x + x * cs + z * sn, UB.y + y, UB.z - x * sn + z * cs);
const floor = (x, z) => {
  const p = W(x, 0, z);
  return ground(p.x, p.z) - UB.y;
};
const uOn = { value: 0 },
  lights = [];
const lamp = (p, r, c, i) => {
  const l = [p.x, p.y, p.z, r, new THREE.Color(c), 0];
  LAMPS.push(l);
  lights.push([l, i]);
  return l;
};
/* ---------------------------------------------------------------- the man */
const EYE = [3.78, 109.2, 8.3],
  RB = 10;
function man() {
  const P = [],
    I = [],
    B = [],
    K = [],
    N = [];
  const add = (geo, bone, f = {}) => {
    const p = geo.attributes.position,
      o = P.length / 3;
    geo.computeVertexNormals();
    const n = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        [a, b, w] = f.w ? f.w(x, y, z) : [bone, bone, 0];
      P.push(x, y, z);
      N.push(n.getX(i), n.getY(i), n.getZ(i));
      B.push(a, b, w);
      K.push(f.k);
    }
    for (let i = 0; i < geo.index.count; i++) I.push(geo.index.getX(i) + o);
  };
  const un = (m, sx = 1) => {
    const q = b64(m.p, Int16Array),
      g = new THREE.BufferGeometry(),
      p = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) p[i] = ((q[i] / 32767) * m.k + m.c[i % 3]) * (i % 3 ? 1 : sx);
    const ix = b64(m.i, Uint16Array);
    if (sx < 0)
      for (let i = 0; i < ix.length; i += 3) {
        const t = ix[i];
        ix[i] = ix[i + 1];
        ix[i + 1] = t;
      }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    return g;
  };
  add(un(M.robe), 0, { k: 0, w: (x, y) => [0, 9, ss(20, 74, y)] });
  const sl = (a, b) => (x, y) => [a, b, ss(-21, -31.5, y)];
  add(un(M.sleeve), 1, { k: 1, w: sl(1, 2) });
  add(un(M.sleeve), 3, { k: 1, w: sl(3, 4) });
  add(un(M.head), 5, { k: 2 });
  add(un(M.hand), 6, { k: 3 });
  add(un(M.hand, -1), 7, { k: 3 });
  add(un(M.brain), 5, { k: 4 });
  for (const s of [-1, 1]) {
    const e = new THREE.SphereGeometry(2.12, 28, 20);
    e.translate(s * EYE[0], EYE[1], EYE[2]);
    add(e, 5, { k: 5 });
    for (const up of [1, 0]) {
      const h = new THREE.SphereGeometry(2.3, 28, 12, 0, TAU, 0, Math.PI / 2);
      if (!up) h.rotateX(Math.PI);
      h.translate(s * EYE[0], EYE[1], EYE[2]);
      add(h, 5, { k: up ? 6 : 7 });
    }
  }
  const d = new THREE.CircleGeometry(9.2, 32);
  d.rotateX(-Math.PI / 2);
  d.translate(0, 95.4, -0.2);
  add(d, 9, { k: 8 });
  const g = new THREE.BufferGeometry(),
    F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
  F("position", P, 3);
  F("normal", N, 3);
  F("bn", B, 3);
  F("kd", K, 1);
  g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  const u = {
    uM: { value: Array.from({ length: RB }, () => new THREE.Matrix4()) },
    uLid: { value: new THREE.Vector2(0.75, 0.75) },
    uLook: { value: V(0, 0, 1) },
    uGlow: { value: 0 },
    uNew: OLD.uNew,
  };
  const k = put(
    g,
    mat({
      cast: 1,
      side: 2,
      def: { NB: RB },
      u,
      vary: "varying vec3 vR,vNr;varying float vK;",
      vfn: "attribute vec3 bn;attribute float kd;uniform mat4 uM[NB];uniform vec2 uLid;",
      vs: `vec3 p=position,m=normal;vR=p;vNr=m;vK=kd;if(kd>5.5&&kd<7.5){vec3 c=vec3(sign(p.x)*${EYE[0]},${EYE[1]},${EYE[2]});float q=p.x<0.?uLid.x:uLid.y,an=kd<6.5?mix(-.62,.42,q):mix(.5,.24,q),s=sin(an),o=cos(an);p-=c;p=vec3(p.x,p.y*o-p.z*s,p.y*s+p.z*o)+c;m=vec3(m.x,m.y*o-m.z*s,m.y*s+m.z*o);}mat4 q=uM[int(bn.x+.5)]*(1.-bn.z)+uM[int(bn.y+.5)]*bn.z;wp=(q*vec4(p,1.)).xyz;n=mat3(q)*m;`,
      fn: SOLID + WAVE + `uniform vec3 uLook;uniform float uNew,uGlow;
float px=.05;
float seg(float d,float w){return 1.-smoothstep(w-px,w+px,d);}`,
      fs: `float fr=wave(vP);if(fr>uNew)discard;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 P=vR,nn;px=clamp(length(fwidth(P))*.6,.012,.7);float ro=.62,sp=.05,ao=1.,em=0.;vec3 lit=vec3(0.);
const vec3 COB=vec3(.018,.050,.34),GOLD=vec3(.80,.36,.028),COR=vec3(.80,.085,.04),SKIN=vec3(.66,.36,.185),NAVY=vec3(.012,.028,.10);vec3 al=SKIN;
if(vK<.5){float r=length(P.xz),th=atan(P.x,P.z);bool in_=dot(normalize(vNr).xz,P.xz)<-.12*r&&P.y<99.;al=mix(COB,COB*1.9,smoothstep(-.4,.9,sin(th*15.+.35*sin(P.y*.06)))*.45*smoothstep(58.,40.,P.y));
 float g=seg(P.y,3.0);g=max(g,seg(abs(abs(P.y-57.5)-2.75),.55));float c=seg(abs(P.y-57.5),2.3);c=max(c,seg(abs(P.y-5.1),.55));
 float dm=abs(fract(th*30./6.2832*1.+.5)-.5)*2.+abs(P.y-9.3)/2.1;g=max(g,seg(dm,.62)*step(P.y,14.));g=max(g,seg(abs(P.y-13.),.32));
 vec2 q=vec2(th*(P.y<56.?26.:20.)/2.7,P.y/4.6);q.x+=.5*mod(floor(q.y),2.);vec2 f=(fract(q)-.5)*vec2(2.7,4.6);if(P.y>15.&&P.y<88.&&abs(P.y-57.5)>5.)g=max(g,seg(abs(f.x)+abs(f.y),.5));
 g=max(g,smoothstep(97.2,97.4,P.y+2.6*smoothstep(6.,12.,P.z)-1.6*smoothstep(-4.,-12.,P.z)));
 if(P.z>5.){float ar=length(vec2(P.x,max(P.y-13.,0.)))-5.6;g=max(g,seg(abs(ar-.8),1.05));float wn=length(vec2(abs(P.x)-7.6,max(abs(P.y-32.)-3.6,0.)))-2.1;g=max(g,seg(abs(wn-.45),.75));float h=length(P.xy-vec2(0.,73.5))-5.2;g=max(g,seg(abs(h-.4),1.35));}
 al=mix(al,COR,c);al=mix(al,GOLD,g);if(g>.5){ro=.42;sp=.16;}if(in_){al=NAVY*2.;ro=.9;sp=.02;ao=.6;lit=vec3(1.,.50,.16)*uGlow*(.18+.5*smoothstep(80.,98.,P.y)+.35*smoothstep(44.,10.,P.y));}}
else if(vK<1.5){al=mix(COB,COB*1.7,smoothstep(-.3,1.,sin(P.y*.95+atan(P.z,P.x)))*.3);float g=max(seg(abs(P.y+47.3),2.3),seg(abs(P.y+42.6),.3));float c=seg(abs(P.y+44.1),.55);float e=smoothstep(-3.6,-3.4,P.y);al=mix(al,COR,c);al=mix(al,GOLD,max(g,e));if(max(g,e)>.5){ro=.42;sp=.16;}if(P.y<-45.&&dot(normalize(vNr).xz,P.xz)<0.){al=NAVY;ro=.9;sp=.02;}}
else if(vK<2.5){vec3 h=(P-vec3(0.,96.,-.5))/1.18+vec3(0.,96.,-.5);float x=abs(h.x);al=mix(al,COR,.30*exp(-dot((vec2(x,h.y)-vec2(4.4,103.9))/vec2(1.7,1.25),(vec2(x,h.y)-vec2(4.4,103.9))/vec2(1.7,1.25)))*step(2.,h.z));
 al=mix(al,COR,.22*exp(-dot((h-vec3(0.,104.6,12.2))/1.5,(h-vec3(0.,104.6,12.2))/1.5)));
 float ly=100.95+.13*x*x*smoothstep(4.6,2.4,x)+.55*smoothstep(1.6,4.,x);float lip=seg(abs(h.y-ly)-.92*sqrt(max(1.-x/3.95,0.)),0.)*step(6.8,h.z);al=mix(al,vec3(.46,.12,.07),lip);al=mix(al,vec3(.05,.012,.012),seg(abs(h.y-ly-.06),.16)*smoothstep(4.2,3.9,x)*step(6.6,h.z));
 vec2 pt=vec2(x,h.y),bs[4]=vec2[4](vec2(1.55,110.75),vec2(3.3,111.),vec2(4.9,110.55),vec2(5.9,109.6));float s1=9.;for(int i=0;i<3;i++){vec2 a1=bs[i+1]-bs[i];s1=min(s1,length(pt-bs[i]-a1*clamp(dot(pt-bs[i],a1)/dot(a1,a1),0.,1.)));}al=mix(al,NAVY*1.2,seg(s1,.5)*step(4.,h.z));
 float rim=h.y-(112.7+.1*h.z);if(rim>-.85){al=GOLD;ro=.42;sp=.16;}if(h.y>105.5&&length(vec2(h.x/7.,(h.z+.4)/8.))<.985&&rim<-.1&&dot(normalize(vNr).xz,h.xz)<0.){al=NAVY*1.5;}}
else if(vK<3.5){al=SKIN;float nl=0.;if(P.y<-1.)al=mix(al,SKIN*.8,.3);}
else if(vK<4.5){al=mix(COR*.62,COR*1.12,smoothstep(.2,1.,ao))*1.05;em=.30;ro=.38;sp=.12;}
else if(vK<5.5){vec3 c=vec3(sign(P.x)*${EYE[0]},${EYE[1]},${EYE[2]}),d=normalize(P-c);float t=acos(clamp(dot(d,normalize(uLook)),-1.,1.));al=vec3(.92,.89,.82);em=.10;al=mix(al,vec3(.02,.34,.36),seg(t,.60));al=mix(al,GOLD,seg(abs(t-.36),.055));al=mix(al,vec3(.006),seg(t,.30));vec3 hl=normalize(normalize(uLook)+vec3(-.22,.26,0.));if(dot(d,hl)>.991){al=vec3(1.);em=.9;}ro=.12;sp=.05;}
else if(vK<7.5){al=SKIN*(vK<6.5?.82:.9);}
else{al=vec3(1.,.72,.3);em=(.25+uGlow*2.6)*(1.-.5*smoothstep(3.,9.,length(P.xz)));}
if(vK<4.5&&vK!=8.){vec3 tx=surf(P*1.,normalize(vNr),al,10.,.55,nn);al=mix(al,tx,.55);N=normalize(N+(nn-normalize(vNr))*.35);}
col=shade(al,N,vP,ro,ao,vK>3.5&&vK<4.5?.35:0.,sp);if(vK>7.5)col=vec3(0.);col+=lit*(.35+uNight);col+=al*em*(1.+uNight*.8);float eg=smoothstep(.035,0.,uNew-fr);col+=vec3(2.6,1.7,.7)*eg*eg;`,
    }),
    { mirror: true, cull: false },
  );
  return { k, u };
}
/* ---- posing him: where his hands and head go, moment by moment */
const SH = 85,
  SX = 20.2,
  L1 = 28,
  L2 = 25.5;
const track = (keys) => (t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++)
    if (t < keys[i][0]) {
      const a = keys[i - 1],
        b = keys[i],
        u = (t - a[0]) / (b[0] - a[0]),
        k = b[2] === "in" ? u * u : b[2] === "out" ? 1 - (1 - u) * (1 - u) : u * u * (3 - 2 * u);
      return Array.isArray(a[1]) ? a[1].map((v, j) => mix(v, b[1][j], k)) : mix(a[1], b[1], k);
    }
  return keys[keys.length - 1][1];
};
// the hand on his crown, seen from his head
const GRIP = [-9.2, 28.6, 0.5];
const T = {
  spray: [1.4, 6.3],
  open: 6.9,
  pop: 11.35,
  seat: 14.4,
  lights: 14.7,
  wave: [15.2, 18.6],
  end: 19.4,
};
const RESTR = [-21.6, 36.2, 8.3],
  RESTL = [24.6, 60.6, 19.5],
  WAVE_ = [-37, 107, 14],
  HIP = [-31.5, 55, 9];
const rw = track([[7.7, RESTR], [8.9, [-41, 112, -2]], [9.5, [-42, 113, -3]], [10.3, [-33, 84, 16]], [11.15, [GRIP[0], 96 + GRIP[1], GRIP[2]]], [T.pop, [GRIP[0], 96 + GRIP[1], GRIP[2]]]]),
  rf = track([[7.7, [0.06, -1, 0.05]], [8.9, [-0.35, 1, 0]], [9.5, [-0.35, 1, 0]], [10.4, [0.3, 0.8, 0.3]], [11.15, [1, -0.12, 0.1]]]),
  rn = track([[7.7, [1, 0, 0]], [8.9, [0.2, 0.1, 1]], [10.4, [0.6, -0.3, 0.6]], [11.15, [0, -1, 0.1]]]),
  lw = track([[7.7, RESTL], [8.9, [41, 111, -2]], [9.5, [42, 112, -3]], [11, RESTL]]),
  lf = track([[7.7, [-0.12, 0, 1]], [8.9, [0.35, 1, 0]], [9.5, [0.35, 1, 0]], [11, [-0.12, 0, 1]]]),
  ln = track([[7.7, [0, 1, 0]], [8.9, [-0.2, 0.1, 1]], [9.5, [-0.2, 0.1, 1]], [11, [0, 1, 0]]]),
  lean = track([[7.7, 0], [9, -0.075], [9.5, -0.075], [10.6, 0.02], [11.9, 0], [12.7, 0.17], [13.2, 0.17], [14.4, 0.02]]),
  hp = track([[T.pop, [0, 96, -0.5]], [T.pop + 0.16, [0, 98.6, -0.5], "out"], [12.05, [-1, 105, 1]], [12.7, [-6, 103, 12]], [13.2, [-6, 103, 12]], [13.85, [8, 90, 29]], [T.seat, [22.6, 65.6, 29.5]]]),
  hr = track([[7.2, [0, 0.1, 0]], [7.6, [0, 0, 0]], [8.9, [0, -0.2, 0.06]], [9.6, [0, -0.2, -0.06]], [10.4, [0, 0, 0]], [T.pop, [0, 0, 0]], [12.05, [0, 0, 0.1]], [12.7, [0.1, 0.1, 0.2]], [13.2, [0.1, 0.1, 0.2]], [T.seat, [0.12, 0, 0]]]);
const m1 = new THREE.Matrix4(),
  m2 = new THREE.Matrix4(),
  base = new THREE.Matrix4().makeRotationY(UB.yaw).setPosition(UB.x, UB.y, UB.z);
const basis = (x, y, z, p, s = 1, sy = s) => new THREE.Matrix4().makeBasis(x.clone().multiplyScalar(s), y.clone().multiplyScalar(sy), z.clone().multiplyScalar(s)).setPosition(p);
function arm(side, w, pole) {
  const S = V(side * SX, SH, 0),
    d = V(...w).sub(S);
  let len = d.length();
  const dir = d.clone().multiplyScalar(1 / len);
  len = Math.min(len, L1 + L2 - 0.15);
  const ca = clamp((L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), -1, 1),
    pp = V(...pole);
  pp.addScaledVector(dir, -pp.dot(dir)).normalize();
  const E = S.clone().addScaledVector(dir, L1 * ca).addScaledVector(pp, L1 * Math.sqrt(1 - ca * ca)),
    H = S.clone().addScaledVector(dir, len),
    x = V().crossVectors(pp, dir).normalize(),
    y1 = S.clone().sub(E).normalize(),
    y2 = E.clone().sub(H).normalize();
  const up = basis(x, y1, V().crossVectors(x, y1), S, 1, L1 / 26.2),
    lo = basis(x, y2, V().crossVectors(x, y2), E, 1, L2 / 23.8).multiply(m2.makeTranslation(0, 26.2, 0));
  return [up, lo, H];
}
function hand(side, at, f, n) {
  const y = V(...f).normalize(),
    z = V(...n);
  z.addScaledVector(y, -z.dot(y)).normalize();
  return basis(V().crossVectors(y, z), y, z, at, 1.28);
}
/* ---------------------------------------------------------------- pictures drawn with letters */
const canvas = (w, h, f) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.flipY = true;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
};
const star = (g, x, y, r, n = 4, k = 0.32) => {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / n) * Math.PI - Math.PI / 2,
      q = i % 2 ? r * k : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.fill();
};
const label = () =>
  canvas(1024, 512, (g, w, h) => {
    for (const o of [0, 512]) {
      g.save();
      g.beginPath();
      g.rect(o, 0, 512, h);
      g.clip();
      g.fillStyle = "#fbeecf";
      g.fillRect(o, 0, 512, h);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = i % 2 ? "#ff5a4a" : "#ffb53a";
        g.beginPath();
        g.moveTo(o + 256, 520);
        g.arc(o + 256, 520, 700, (-i * Math.PI) / 40, (-(i + 1) * Math.PI) / 40, true);
        g.fill();
      }
      g.fillStyle = "#1c2f86";
      g.beginPath();
      g.ellipse(o + 256, 226, 186, 128, 0, 0, TAU);
      g.fill();
      g.lineWidth = 9;
      g.strokeStyle = "#fbeecf";
      g.stroke();
      g.fillStyle = "#fff4d8";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "150px " + FONT;
      g.fillText("Ubik", o + 256, 238, 300);
      g.fillStyle = "#1c2f86";
      g.fillRect(o, 440, 512, 72);
      g.fillStyle = "#fff4d8";
      g.font = "44px " + FONT;
      g.fillText("Good as new", o + 256, 480);
      g.restore();
    }
  });
const sign = (s) =>
  canvas(1024, 192, (g, w, h) => {
    g.fillStyle = "#10205e";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#f2b63c";
    g.lineWidth = 8;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = "#ffdc8c";
    star(g, 86, 96, 40);
    star(g, w - 86, 96, 40);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "128px " + FONT;
    g.fillText(s, w / 2, 104, w - 280);
  });
const ring = (g, x, y, R, n, big) => {
  g.lineWidth = big * 0.12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU - Math.PI / 2,
      X = x + Math.cos(a) * R,
      Y = y + Math.sin(a) * R;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.stroke();
    if (i % 2) {
      g.fillRect(X - big * 0.8, Y - big * 0.8, big * 1.6, big * 1.6);
    } else {
      g.beginPath();
      g.arc(X, Y, big, 0, TAU);
      g.fill();
    }
  }
};
export const wrap = (g, s, x, y, w, lh) => {
  let l = "";
  for (const q of s.split(" ")) {
    if (l && g.measureText(l + " " + q).width > w) {
      g.fillText(l, x, y);
      y += lh;
      l = q;
    } else l = l ? l + " " + q : q;
  }
  g.fillText(l, x, y);
  return y + lh;
};
const poster = (d) =>
  canvas(720, 1000, (g, w, h) => {
    g.fillStyle = "#e8432f";
    g.fillRect(0, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(0, 0, w, 470);
    g.clip();
    g.fillStyle = "#1c2f86";
    g.fillRect(0, 0, w, 470);
    g.fillStyle = "#ffb53a";
    g.beginPath();
    g.arc(w / 2, 236, 92, 0, TAU);
    g.fill();
    g.strokeStyle = "#ffdc8c";
    g.fillStyle = "#fff4d8";
    ring(g, w / 2, 236, 178, 10, 25);
    g.fillStyle = "#ffb53a";
    g.beginPath();
    g.arc(w / 2, 236, 80, 0, TAU);
    g.fill();
    g.restore();
    g.fillStyle = "#fff4d8";
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
    g.font = "74px " + FONT;
    let y = wrap(g, d.t, 48, 562, w - 90, 78);
    g.font = "41px " + FONT;
    g.fillStyle = "#3a0b0a";
    y += 4;
    for (const s of d.when) {
      g.fillText(s, 48, y, w - 96);
      y += 50;
    }
  });
const chalk = () =>
  canvas(1024, 512, (g, w, h) => {
    g.fillStyle = "#1d3a35";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = "#e9f2e4";
    g.lineWidth = 5;
    const N = [[210, 170], [210, 350], [420, 110], [420, 260], [420, 410], [690, 260]];
    for (const [a, b] of [[0, 2], [0, 3], [1, 3], [1, 4], [2, 5], [3, 5], [4, 5]]) {
      g.beginPath();
      g.moveTo(...N[a]);
      g.lineTo(...N[b]);
      g.stroke();
    }
    N.forEach(([x, y], i) => {
      g.fillStyle = i < 2 ? "#ffdc8c" : i === 5 ? "#ff8a72" : "#9fd8d0";
      g.beginPath();
      if (i < 2) g.arc(x, y, 34, 0, TAU);
      else if (i === 5) g.arc(x, y, 62, 0, TAU);
      else g.rect(x - 30, y - 30, 60, 60);
      g.fill();
    });
    g.strokeStyle = "#e9f2e4";
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(820, 130 + i * 58);
      g.lineTo(820 + [150, 110, 160, 90, 130][i], 130 + i * 58);
      g.stroke();
    }
  });
// a flat printed thing in the world: lit by the sun, and lit up once he is awake
const print = (t, e = 0.55) =>
  mat({
    side: 2,
    u: { tP: { value: t }, uOn },
    vary: "varying vec2 vU;",
    vs: "wp=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;vU=uv;",
    fn: "uniform sampler2D tP;uniform float uOn;",
    fs: `if(!gl_FrontFacing)n=-n;vec3 t=lin(texture2D(tP,vU).rgb);col=shade(t,n,vP,.6,1.,0.,.03)+t*uOn*${e.toFixed(2)}*(.35+uNight);`,
  });
const glow = () => solid({ u: { uOn }, vfn: "uniform float uOn;", vend: "vL.y*=uOn;" });
/* ---------------------------------------------------------------- the workshop */
export const SHOP = { x: 47, z: 18, yaw: -0.42, w: 36 };
function shopAt(x, y, z) {
  const c = Math.cos(SHOP.yaw),
    s = Math.sin(SHOP.yaw);
  return W(SHOP.x + x * c + z * s, SHOP.g + y, SHOP.z - x * s + z * c);
}
function bot(m, x, y, z, ry, c, s = 1) {
  const o = shopAt(x, y, z);
  m.part++;
  m.at(o.x, o.y, o.z, UB.yaw + SHOP.yaw + ry, 0, 0, s);
  m.cyl("#33383f", 0, 0.12, 0, 0.62, 0.62, 0.24, { seg: 16 });
  m.cyl(c, 0, 0.95, 0, 0.72, 0.6, 1.4, { seg: 18, l: L.plaster });
  m.cyl("#f2b63c", 0, 1.66, 0, 0.62, 0.62, 0.1, { seg: 18 });
  m.box(c, 0, 2.28, 0, 1.5, 1.08, 1.16, { l: L.plaster });
  m.box("#0d1220", 0, 2.3, 0.56, 1.22, 0.74, 0.12);
  for (const a of [-1, 1]) {
    m.ball("#8ff0e0", a * 0.3, 2.34, 0.62, 0.15, { e: 2.6, d: 2 });
    m.rod(c, [a * 0.7, 1.35, 0], [a * 1.12, 0.9, 0.5], 0.13, { l: L.plaster });
    m.ball("#f2b63c", a * 1.14, 0.86, 0.55, 0.2, { d: 1 });
  }
  m.rod("#33383f", [0, 2.8, 0], [0, 3.25, 0], 0.05);
  m.ball("#ff5a4a", 0, 3.32, 0, 0.14, { d: 1, e: 1.6 });
  m.at();
}
function shop(next) {
  SHOP.g = floor(SHOP.x, SHOP.z);
  const m = new Mass(),
    e = new Mass(),
    o = shopAt(0, 0, 0),
    ry = UB.yaw + SHOP.yaw,
    H = 12.5,
    wd = { l: L.wood },
    pl = { l: L.plaster };
  for (const q of [m, e]) q.at(o.x, o.y, o.z, ry);
  const Wd = 36,
    D = 20,
    x0 = Wd / 2,
    cream = "#efe0c2",
    oak = "#6b4527";
  m.box("#b3a48c", 0, -1.6, -D / 2 + 1, Wd + 3, 3.9, D + 5, { l: L.block });
  m.box("#a59a88", 0, -0.1, 4.6, 24, 0.7, 3.2, { l: L.block });
  m.box("#8f6d4b", 0, 0.38, -D / 2, Wd - 1, 0.12, D - 1, wd);
  // walls: back, sides, and the front either side of the doors
  m.box(cream, 0, H / 2, -D, Wd, H, 0.7, pl);
  for (const a of [-1, 1]) {
    m.box(cream, a * x0, H / 2, -D / 2, 0.7, H, D, pl);
    m.box(cream, a * (x0 - 3.6), H / 2, 0, 7.2, H, 0.7, pl);
    for (const u of [0, 7.2]) m.box(oak, a * (x0 - u), H / 2, 0.06, 0.75, H, 0.95, wd);
    m.box(oak, a * x0, H / 2, -D, 0.9, H, 0.9, wd);
    m.rod(oak, [a * (x0 - 0.3), 7.6, 0.42], [a * (x0 - 7), 0.6, 0.42], 0.2, wd);
  }
  m.box(cream, 0, H - 1.1, 0, Wd - 14, 2.2, 0.7, pl);
  m.box(oak, 0, H, 0.06, Wd + 1.2, 0.8, 1.1, wd);
  m.box(oak, 0, H - 2.3, 0.1, Wd - 13.6, 0.55, 1, wd);
  // saw-tooth roof, glass facing the sun
  for (let i = 0; i < 3; i++) {
    const w = Wd / 3,
      x = -x0 + w * i;
    const tri = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(w, 0), new THREE.Vector2(0.25, 5.4), new THREE.Vector2(0, 5.4)]),
      g = new THREE.ExtrudeGeometry(tri, { depth: D - 0.2, bevelEnabled: false });
    m.add(g, cream, x, H + 0.3, -D + 0.1, pl);
    const l = Math.hypot(w, 5.4);
    m.box("#c4583a", x + w / 2 + 0.25, H + 3.25, -D / 2, l + 0.7, 0.35, D + 1.8, { l: L.brick, r: [0, 0, -Math.atan2(5.4, w)] });
    m.box("#2c3138", x - 0.12, H + 3, -D / 2, 0.24, 5.2, D - 1, { l: L.concrete });
    for (let k = 0; k < 6; k++) e.box("#ffd694", x - 0.28, H + 3, -D + 2.4 + k * 3.05, 0.1, 4.1, 2.5, { e: 1.15 });
  }
  m.cyl("#8c5a4a", x0 - 5, H + 5, -D + 4, 1.1, 0.95, 9, { l: L.brick, seg: 10 });
  // windows by the doors
  for (const a of [1]) {
    const x = a * (x0 - 3.6);
    m.box(oak, x, 6.6, 0.4, 4.6, 5.2, 0.25, wd);
    e.box("#ffd694", x, 6.6, 0.5, 4, 4.6, 0.14, { e: 1 });
    for (const u of [0]) m.box(oak, x + u, 6.6, 0.6, 0.18, 4.6, 0.12, wd);
    m.box(oak, x, 6.6, 0.6, 4, 0.18, 0.12, wd);
    m.box("#4f8a4a", x, 3.7, 1, 4.6, 0.8, 1.1, wd);
    for (let i = 0; i < 7; i++) m.ball(["#ff5a4a", "#ffdc8c", "#ff9a7a"][i % 3], x - 2 + i * 0.66, 4.3 + (i % 2) * 0.25, 1.1, 0.36, { d: 1 });
  }
  // inside
  m.box(oak, 0, 3, -13, 24, 0.45, 4.2, wd);
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(oak, a * 11, 1.6, -13 + b * 1.6, 0.5, 2.6, 0.5, wd);
  for (let i = 0; i < 5; i++) {
    const x = -9 + i * 4.5;
    m.box("#2c3138", x, 3.4, -12.4, 1.9, 0.14, 1.3);
    m.box("#2c3138", x, 4.1, -13.1, 1.9, 1.3, 0.12, { r: [-0.22, 0, 0] });
    e.box("#bfe9ff", x, 4.1, -13.02, 1.66, 1.08, 0.1, { e: 1.5, r: [-0.22, 0, 0] });
  }
  for (let r = 0; r < 2; r++) {
    m.box(oak, 12.6, 4.2 + r * 3, -D + 1.1, 7.4, 0.25, 1.5, wd);
    for (let i = 0; i < 6; i++) {
      m.cyl(["#ff5a4a", "#ffb53a", "#2a49b8", "#fbeecf", "#4f8a4a", "#8fd0c8"][(i + r * 2) % 6], 9.6 + i * 1.18, 5.15 + r * 3, -D + 1.1, 0.4, 0.4, 1.6, { seg: 12 });
      m.cyl("#dfe3e6", 9.6 + i * 1.18, 6.1 + r * 3, -D + 1.1, 0.2, 0.16, 0.35, { seg: 8 });
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 8;
    m.rod("#2c3138", [x, H - 1, -9], [x, 9.2, -9], 0.06);
    m.add(new THREE.ConeGeometry(1.35, 1.1, 18, 1, true), "#2a49b8", x, 9, -9, { l: L.plaster });
    e.ball("#ffe2a6", x, 8.55, -9, 0.46, { e: 5, d: 1 });
  }
  // outside: a gooseneck lamp over the poster, crates, a bench
  m.rod("#2c3138", [-x0 + 3.6, 11, 0.4], [-x0 + 3.6, 11.4, 2.2], 0.09);
  m.add(new THREE.ConeGeometry(0.8, 0.7, 14, 1, true), "#2a49b8", -x0 + 3.6, 11.1, 2.3);
  e.ball("#ffe2a6", -x0 + 3.6, 10.85, 2.3, 0.3, { e: 5, d: 1 });
  m.box("#a98a64", x0 + 2.6, 0.9, 1.2, 2.2, 2.2, 2.2, { ...wd, r: [0, 0.3, 0] });
  m.box("#8f6d4b", x0 + 5, 0.6, 0.2, 1.7, 1.7, 1.7, { ...wd, r: [0, -0.2, 0] });
  m.box("#a98a64", x0 + 2.8, 2.7, 1.1, 1.6, 1.6, 1.6, { ...wd, r: [0, 0.7, 0] });
  put(m.geo(), solid(), { cull: true, mirror: true });
  put(e.geo(), glow(), { cull: true, mirror: true });
  // the crew
  const b = new Mass();
  bot(b, -6.4, 0.45, -7, 0.35, "#ff7a5c", 1.25);
  bot(b, 0.6, 0.45, -5.6, -0.1, "#6fc7bb", 1.45);
  bot(b, 6.8, 0.45, -7.4, -0.45, "#ffc95a", 1.2);
  bot(b, 13.4, 0.25, 4.4, -0.3, "#f4ead6", 1.3);
  bot(b, -12, 3.25 - 3.0 + 3.0, -13, 0.6, "#8fa8ff", 0.8);
  put(b.geo(true), solid({ u: { uOn }, vfn: "attribute float part;uniform float uOn;", vs: "wp=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;wp.y+=abs(sin(uT*2.6+part*1.7))*.22*uOn;", vend: "vL.y*=uOn;" }), { cull: true });
  // the doors sink into the floor
  const d = new Mass();
  for (const a of [-1, 1]) {
    d.box("#2443a8", a * 5.55, 0, 0, 10.9, 9.6, 0.4, wd);
    for (const y of [-4.5, 0, 4.5]) d.box("#f2b63c", a * 5.55, y, 0.24, 10.7, 0.35, 0.1);
    d.rod("#f2b63c", [a * 0.4, -4.3, 0.26], [a * 10.7, 0, 0.26], 0.16);
    d.rod("#f2b63c", [a * 0.4, 4.3, 0.26], [a * 10.7, 0, 0.26], 0.16);
    d.cyl("#2c3138", a * 0.8, 0.6, 0.34, 0.12, 0.12, 1.8);
  }
  const dk = put(d.geo(), solid(), { move: true, cull: true }),
    doors = [
      (t) => {
        dk.position.copy(shopAt(0, 5.1 - 9.75 * t, -0.65));
        dk.rotation.y = ry;
        dk.updateMatrix();
        dk.updateMatrixWorld(true);
      },
    ];
  const flat = (t, w, h, x, y, z, e2, rx = 0) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateX(rx);
    g.rotateY(ry);
    const q = shopAt(x, y, z);
    g.translate(q.x, q.y, q.z);
    return put(g, print(t, e2), { cull: true });
  };
  flat(sign("Workshops"), 18, 3.4, 0, H + 2.5, 1.0, 1.3);
  const sb = new Mass();
  sb.at(o.x, o.y, o.z, ry);
  sb.box("#10205e", 0, H + 2.5, 0.75, 18.4, 3.8, 0.4);
  for (const a of [-1, 1]) sb.rod("#2c3138", [a * 7, H - 0.2, 0.6], [a * 7, H + 1.4, 0.75], 0.14);
  sb.box("#f2b63c", -x0 + 3.6, 6.1, 0.5, 5.5, 7.6, 0.3);
  put(sb.geo(), solid(), { cull: true });
  flat(poster(next), 5.1, 7.1, -x0 + 3.6, 6.1, 0.68, 0.3);
  flat(chalk(), 11, 5.5, -3.5, 7.8, -D + 0.5, 0.75);
  lamp(shopAt(0, 8, 3), 34, "#ffc36e", 3.4);
  lamp(shopAt(0, 8, -8), 26, "#ffcf8a", 4.2);
  lamp(shopAt(-x0 + 3.6, 9, 5), 14, "#ffd9a0", 1.8);
  return doors;
}
/* ---- a place to put things: its own ground, its own front */
const stand = (o) => {
  const c = Math.cos(o.yaw),
    s = Math.sin(o.yaw);
  o.ry = UB.yaw + o.yaw;
  o.at = (x, y, z) => W(o.x + x * c + z * s, o.g + y, o.z - x * s + z * c);
  o.flat = (t, w, h, x, y, z, e2, rx = 0, turn = 0) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateX(rx);
    g.rotateY(o.ry + turn);
    const q = o.at(x, y, z);
    g.translate(q.x, q.y, q.z);
    return put(g, print(t, e2), { cull: true });
  };
  return o;
};
/* ---------------------------------------------------------------- the radio, with its mast */
export const RADIO = stand({ x: -51, z: -4, yaw: 0.44, g: 1.1 });
function radio(eps) {
  const m = new Mass(),
    e = new Mass(),
    o = RADIO.at(0, 0, 0);
  for (const q of [m, e]) q.at(o.x, o.y, o.z, RADIO.ry);
  const w = 24,
    h = 13.5,
    d = 8,
    wood = { l: L.wood },
    brass = { l: L.rust };
  m.box("#b3a48c", 0, -1.5, -d / 2, w + 5, 3, d + 6, { l: L.block });
  const r = 2.6,
    sh = new THREE.Shape();
  sh.moveTo(-w / 2 + r, 0);
  sh.lineTo(w / 2 - r, 0);
  sh.quadraticCurveTo(w / 2, 0, w / 2, r);
  sh.lineTo(w / 2, h - r);
  sh.quadraticCurveTo(w / 2, h, w / 2 - r, h);
  sh.lineTo(-w / 2 + r, h);
  sh.quadraticCurveTo(-w / 2, h, -w / 2, h - r);
  sh.lineTo(-w / 2, r);
  sh.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
  const body = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.45, bevelThickness: 0.45, bevelSegments: 3, curveSegments: 8 });
  m.add(body, "#a5552c", 0, 0.9, -d, wood);
  for (const a of [-1, 1]) m.box("#33231a", a * (w / 2 - 3), 0.3, -d / 2, 2.4, 1, d * 0.8, wood);
  m.box("#f4e6c8", 0, 0.9 + h / 2, 0.42, w - 2.4, h - 2.4, 0.3, { l: L.plaster });
  // speaker
  m.cyl("#c78a2c", -5.6, 0.9 + h / 2, 0.62, 4.75, 4.75, 0.35, { seg: 48, r: [Math.PI / 2, 0, 0], ...brass });
  m.cyl("#2b1c16", -5.6, 0.9 + h / 2, 0.72, 4.3, 4.3, 0.3, { seg: 48, r: [Math.PI / 2, 0, 0] });
  for (let i = 1; i < 6; i++) m.ring("#c78a2c", -5.6, 0.9 + h / 2, 0.9, i * 0.82, 0.1, { seg: 44, ...brass });
  m.ball("#f2b63c", -5.6, 0.9 + h / 2, 0.95, 0.5, { d: 2, ...brass });
  // the dial and its knobs
  m.box("#c78a2c", 5.1, 0.9 + h - 4.5, 0.62, 9.7, 4.9, 0.3, brass);
  for (const [x, q] of [[2, 1.25], [5.1, 0.95], [8.2, 1.25]]) {
    m.cyl("#c78a2c", x, 4, 0.95, q, q, 0.75, { seg: 28, r: [Math.PI / 2, 0, 0], ...brass });
    m.cyl("#2b1c16", x, 4, 1.36, q * 0.72, q * 0.66, 0.35, { seg: 28, r: [Math.PI / 2, 0, 0] });
    m.box("#f4e6c8", x, 4 + q * 0.42, 1.56, 0.12, q * 0.5, 0.06);
  }
  // the handle, and a red light for when he is awake
  m.ring("#c78a2c", 0, h + 1.2, -d / 2, 5, 0.42, { arc: Math.PI, seg: 30, ...brass });
  m.box("#2b1c16", w / 2 - 4, h + 2.3, -1.6, 4.4, 1.7, 1.1);
  e.box("#ff3a26", w / 2 - 4, h + 2.3, -0.98, 3.9, 1.2, 0.12, { e: 1.7 });
  // the mast
  const top = 66,
    bz = -d - 5.5,
    B = (y) => mix(3.6, 0.6, y / top);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
    for (let i = 0; i < 6; i++) m.rod(i % 2 ? "#f4e6c8" : "#d8402c", [a * B((i * top) / 6), (i * top) / 6 - (i ? 0 : 3), bz + b * B((i * top) / 6)], [a * B(((i + 1) * top) / 6), ((i + 1) * top) / 6, bz + b * B(((i + 1) * top) / 6)], 0.2, { seg: 5, l: L.rust });
  for (let i = 0; i < 15; i++) {
    const y0 = (i * top) / 15,
      y1 = ((i + 1) * top) / 15,
      c = Math.floor((y0 / top) * 6) % 2 ? "#f4e6c8" : "#d8402c",
      a = B(y0),
      b = B(y1);
    for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
      m.rod(c, [p[0] * a, y0, bz + p[1] * a], [q[0] * b, y1, bz + q[1] * b], 0.09, { seg: 4 });
      m.rod(c, [q[0] * b, y1, bz + q[1] * b], [p[0] * b, y1, bz + p[1] * b], 0.09, { seg: 4 });
    }
  }
  m.rod("#dfe3e6", [0, top, bz], [0, top + 7, bz], 0.13);
  e.ball("#ff4a34", 0, top + 7.2, bz, 0.75, { e: 6, d: 2 });
  for (let i = 1; i < 5; i++) for (const a of [-1, 1]) e.ball("#ffd694", a * B(i * 14), i * 14, bz + B(i * 14), 0.34, { e: 3.4, d: 1 });
  put(m.geo(), solid(), { cull: true, mirror: true });
  put(e.geo(), glow(), { cull: true, mirror: true });
  // rings of signal going out from the top
  const g = new THREE.BufferGeometry(),
    P = [],
    H = [],
    I = [];
  for (let k = 0; k < 4; k++)
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * TAU,
        n = P.length / 3;
      for (const j of [0, 1]) {
        P.push(Math.cos(a), j, Math.sin(a));
        H.push(k / 4);
      }
      if (i < 64) I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("ph", new THREE.Float32BufferAttribute(H, 1));
  g.setIndex(I);
  const t = RADIO.at(0, top + 7.2, bz);
  put(
    g,
    mat({
      blend: "add",
      zw: false,
      side: 2,
      noair: 1,
      u: { uOn },
      vary: "varying float vA,vY;",
      vfn: "attribute float ph;",
      vs: `float k=fract(uT*.16+ph),r=1.5+k*30.;vA=(1.-k)*smoothstep(0.,.12,k);vY=position.y;wp=vec3(${t.x.toFixed(2)},${t.y.toFixed(2)},${t.z.toFixed(2)})+vec3(position.x*r,(position.y-.5)*2.6,position.z*r);n=vec3(position.x,0.,position.z);`,
      fn: "uniform float uOn;",
      fs: "float b=1.-abs(vY-.5)*2.;col=mix(vec3(1.,.42,.2),vec3(1.,.8,.45),vA)*b*vA*uOn*(.5+uNight*1.5);",
    }),
    { order: 8 },
  );
  // what is on: one dial for each episode, and a needle that moves along it
  const faces = eps.map((q, i) => {
    const f = RADIO.flat(
      canvas(1024, 512, (c, cw, ch) => {
        const gr = c.createLinearGradient(0, 0, 0, ch);
        gr.addColorStop(0, "#ffd27a");
        gr.addColorStop(1, "#ff9d3c");
        c.fillStyle = gr;
        c.fillRect(0, 0, cw, ch);
        c.fillStyle = "#4a1608";
        c.textAlign = "left";
        c.font = "72px " + FONT;
        wrap(c, q.t, 50, 96, cw - 100, 76);
        for (let k = 0; k <= 48; k++) c.fillRect(50 + (k * (cw - 104)) / 48, k % 6 ? 446 : 420, 4, k % 6 ? 26 : 52);
        c.fillStyle = "#d8261a";
        c.fillRect(60 + ((i + 0.5) * (cw - 120)) / eps.length, 392, 12, 92);
      }),
      9.2,
      4.4,
      5.1,
      0.9 + h - 4.5,
      0.82,
      1.15,
    );
    f.visible = !i;
    return f;
  });
  lamp(RADIO.at(0, 8, 9), 26, "#ffb765", 1.9);
  lamp(RADIO.at(0, top + 4, bz), 34, "#ff5a3a", 1.4);
  return (i) => faces.forEach((f, k) => (f.visible = k === i));
}
/* ---------------------------------------------------------------- the reading room: a book left open, face down */
export const ROOM = stand({ x: -34, z: 55, yaw: 0.24, g: -3.6 });
function room(books) {
  const m = new Mass(),
    e = new Mass(),
    o = ROOM.at(0, 0, 0),
    wd = { l: L.wood },
    pl = { l: L.plaster },
    C = ["#2a49b8", "#ff5a4a", "#f2b63c", "#fbeecf", "#3f8f86", "#7a3f8f", "#c4583a", "#10205e"];
  for (const q of [m, e]) q.at(o.x, o.y, o.z, ROOM.ry);
  let k = 7;
  const rn = () => (k = (k * 16807) % 2147483647) / 2147483647;
  m.box("#b3a48c", 0, -4.6, -6.5, 25, 9.6, 17, { l: L.block });
  m.box("#8f6d4b", 0, 0.25, -6.5, 24, 0.16, 16, wd);
  for (let i = 0; i < 9; i++) m.box("#a59a88", 0, -0.4 - i * 0.75, 2.8 + i * 1.3, 11 + i * 0.7, 0.9, 1.6, { l: L.block });
  // pillars of books
  for (const x of [-10.4, 10.4])
    for (const z of [0.4, -13]) {
      let y = 0.3;
      while (y < 8.2) {
        const t = 0.45 + rn() * 0.5,
          a = (rn() - 0.5) * 0.7,
          w = 2.1 + rn() * 0.7,
          c = C[(rn() * 8) | 0];
        m.box(c, x, y + t / 2, z, w, t, 1.75, { r: [0, a, 0], ...pl });
        m.box("#f7edd6", x + Math.cos(a) * 0.12, y + t / 2, z - Math.sin(a) * 0.12, w, t * 0.72, 1.6, { r: [0, a, 0], ...pl });
        y += t;
      }
    }
  // the roof
  const S = 13.4,
    a = 0.44,
    ry = 14.2;
  for (const s of [-1, 1]) {
    const cx = (s * Math.cos(a) * S) / 2,
      cy = ry - (Math.sin(a) * S) / 2;
    m.box("#d8402c", cx, cy, -6.4, S + 0.6, 0.42, 18, { r: [0, 0, -s * a], ...pl });
    m.box("#f2b63c", cx + Math.sin(a) * s * 0.05, cy + 0.24, -6.4, S - 1.6, 0.06, 15.6, { r: [0, 0, -s * a], ...pl });
    m.box("#d8402c", cx + Math.sin(a) * s * 0.06, cy + 0.28, -6.4, S - 2.3, 0.07, 14.9, { r: [0, 0, -s * a], ...pl });
    for (let i = 0; i < 9; i++) m.box(i % 2 ? "#fff8e6" : "#e6d8b8", cx * 0.985 - s * Math.sin(a) * (0.3 + i * 0.13), cy - Math.cos(a) * (0.3 + i * 0.13), -6.4, S - 0.5 - i * 0.12, 0.13, 17, { r: [0, 0, -s * (a - i * 0.012)], ...pl });
  }
  m.cyl("#a82a1c", 0, ry + 0.08, -6.4, 0.75, 0.75, 18.1, { r: [Math.PI / 2, 0, 0], seg: 18, ...pl });
  for (const z of [-12, -9.5, -3.3, -0.8]) m.cyl("#f2b63c", 0, ry + 0.09, z, 0.79, 0.79, 0.4, { r: [Math.PI / 2, 0, 0], seg: 18, ...pl });
  // shelves along the back
  m.box("#6b4527", 0, 4.4, -14, 19, 8.6, 0.4, wd);
  for (let r = 0; r < 4; r++) {
    m.box("#6b4527", 0, 0.5 + r * 2.1, -13.2, 19, 0.24, 1.7, wd);
    for (let x = -9.1; x < 9; ) {
      const w = 0.26 + rn() * 0.36,
        h = 1.15 + rn() * 0.6;
      m.box(C[(rn() * 8) | 0], x + w / 2, 0.64 + r * 2.1 + h / 2, -13.1, w * 0.93, h, 1.15, pl);
      x += w + (rn() < 0.06 ? 0.7 : 0);
    }
  }
  // a rug, a chair, a lamp
  m.cyl("#c4583a", 0, 0.36, -6.6, 5, 5, 0.06, { seg: 40, ...pl });
  m.cyl("#f7edd6", 0, 0.38, -6.6, 4.3, 4.3, 0.06, { seg: 40, ...pl });
  m.cyl("#2a49b8", 0, 0.4, -6.6, 3.8, 3.8, 0.06, { seg: 40, ...pl });
  for (const s of [-1, 1]) {
    const x = s * 6,
      t = -s * 0.75;
    m.at(...ROOM.at(x, 0.3, -7).toArray(), ROOM.ry + t);
    m.box("#3f8f86", 0, 1.1, 0, 3, 1, 2.9, pl);
    m.box("#3f8f86", 0, 2.6, -1.3, 3, 3.2, 0.7, { r: [-0.14, 0, 0], ...pl });
    for (const u of [-1, 1]) m.box("#37807a", u * 1.6, 1.6, 0, 0.6, 1.7, 2.9, pl);
    for (const u of [-1, 1]) for (const v of [-1, 1]) m.box("#6b4527", u * 1.2, 0.3, v * 1.1, 0.25, 0.6, 0.25, wd);
  }
  m.at(o.x, o.y, o.z, ROOM.ry);
  m.rod("#2c3138", [2.9, 0.3, -9.6], [2.9, 6.6, -9.6], 0.09);
  m.add(new THREE.CylinderGeometry(0.75, 1.35, 1.3, 20, 1, true), "#f2b63c", 2.9, 6.8, -9.6, pl);
  e.ball("#ffe2a6", 2.9, 6.6, -9.6, 0.5, { e: 4, d: 1 });
  for (const s of [-1, 1]) {
    m.rod("#2c3138", [s * 7.9, 9.6, 0.8], [s * 7.9, 8.2, 0.8], 0.05);
    e.ball("#ffd694", s * 7.9, 7.8, 0.8, 0.5, { e: 3.6, d: 2 });
  }
  // the newest three, set out at the front
  books.forEach((q, i) => {
    const x = (i - 1) * 6.4;
    m.box("#6b4527", x, 1.2, 1.4, 0.35, 2.2, 0.35, wd);
    m.box("#6b4527", x, 2.2, 1.5, 4.5, 0.25, 0.9, wd);
    m.box(["#1c2f86", "#d8402c", "#2f7f76"][i % 3], x, 4.6, 1.1, 4.1, 5.3, 0.6, { r: [-0.16, 0, 0], ...pl });
    m.box("#fbf2dc", x + 0.12, 4.6, 1.02, 4.1, 5.1, 0.42, { r: [-0.16, 0, 0], ...pl });
    ROOM.flat(
      canvas(620, 800, (c, w, h) => {
        const [bg, fg, ac] = [
          ["#1c2f86", "#fff4d8", "#ffb53a"],
          ["#d8402c", "#fff4d8", "#ffdc8c"],
          ["#2f7f76", "#fff4d8", "#ffb53a"],
        ][i % 3];
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = ac;
        c.lineWidth = 6;
        c.strokeRect(26, 26, w - 52, h - 52);
        c.fillStyle = fg;
        c.textAlign = "left";
        let f = 76;
        const n = (z) => {
          c.font = z + "px " + FONT;
          let l = "",
            r = 1,
            mx = 0;
          for (const p of q.t.split(" ")) {
            mx = Math.max(mx, c.measureText(p).width);
            if (l && c.measureText(l + " " + p).width > w - 120) {
              r++;
              l = p;
            } else l = l ? l + " " + p : p;
          }
          return [r * z * 1.08, mx];
        };
        while (f > 44 && (n(f)[0] > 480 || n(f)[1] > w - 120)) f -= 4;
        c.font = f + "px " + FONT;
        wrap(c, q.t, 60, 70 + f, w - 116, f * 1.08);
        c.fillStyle = ac;
        c.strokeStyle = ac;
        if (i % 3 === 0) ring(c, w / 2, 655, 62, 8, 9);
        else if (i % 3 === 1) for (let j = 0; j < 5; j++) star(c, 100 + j * 105, 675, 40 - Math.abs(j - 2) * 9);
        else for (let j = 0; j < 4; j++) c.strokeRect(w / 2 - 150 + j * 38, 600 + j * 18, 186, 74);
      }),
      3.9,
      5.0,
      x,
      4.64,
      1.42,
      0.32,
      -0.16,
    );
  });
  ROOM.flat(sign("Reading room"), 9.6, 1.8, 0, 9.35, 1.4, 1.2);
  const sb = new Mass();
  sb.at(o.x, o.y, o.z, ROOM.ry);
  sb.box("#10205e", 0, 9.35, 1.2, 9.9, 2.1, 0.3);
  for (const s of [-1, 1]) sb.rod("#2c3138", [s * 3, 10.2, 1.2], [s * 3, 12, 1.2], 0.07);
  put(sb.geo(), solid(), { cull: true });
  put(m.geo(), solid({ side: 2 }), { cull: true, mirror: true });
  put(e.geo(), glow(), { cull: true, mirror: true });
  const b = new Mass();
  const p = ROOM.at(-5.7, 1.75, -6.7);
  b.part = 3;
  b.at(p.x, p.y, p.z, ROOM.ry + 0.75, 0, 0, 1);
  b.cyl("#ff9a5c", 0, 0.6, 0, 0.7, 0.6, 1.2, { seg: 18, ...pl });
  b.box("#ff9a5c", 0, 1.86, 0.05, 1.5, 1.08, 1.16, { r: [0.22, 0, 0], ...pl });
  b.box("#0d1220", 0, 1.8, 0.62, 1.22, 0.74, 0.12, { r: [0.22, 0, 0] });
  for (const s of [-1, 1]) {
    b.ball("#8ff0e0", s * 0.3, 1.8, 0.7, 0.15, { e: 2.6, d: 2 });
    b.rod("#ff9a5c", [s * 0.7, 0.9, 0], [s * 0.6, 0.75, 1.1], 0.13, pl);
    b.box("#fff8e6", s * 0.42, 0.98, 1.3, 0.86, 0.06, 1.1, { r: [0.5, 0, s * 0.18], ...pl });
    b.rod("#ff9a5c", [s * 0.35, 0.1, 0.4], [s * 0.4, -0.2, 1.8], 0.16, pl);
  }
  put(b.geo(true), solid({ u: { uOn }, vfn: "attribute float part;uniform float uOn;", vs: "wp=position;n=normal;wp.y+=sin(uT*1.1+part)*.05*uOn;", vend: "vL.y*=uOn;" }), { cull: true });
  lamp(ROOM.at(0, 7.5, -5), 24, "#ffcf8a", 3.4);
  lamp(ROOM.at(0, 7, 8), 26, "#ffc878", 2.2);
}
/* ---- lamps along a path, and garlands of bulbs from his windows */
function village() {
  const m = new Mass(),
    e = new Mass(),
    c = ["#ffcf7a", "#ff8f7a", "#ffe9b8", "#8fe0d4"];
  const post = (x, z) => {
    const g = floor(x, z),
      p = W(x, g, z);
    m.cyl("#1c2f86", p.x, p.y + 3.4, p.z, 0.2, 0.13, 7.2, { l: L.rust });
    m.cyl("#f2b63c", p.x, p.y + 0.3, p.z, 0.5, 0.36, 0.7, { seg: 10 });
    m.box("#1c2f86", p.x, p.y + 7.2, p.z, 1, 0.18, 1);
    e.ball("#ffdc9a", p.x, p.y + 7.9, p.z, 0.62, { e: 3.4, d: 2 });
    return W(x, g + 7.3, z);
  };
  const pts = [
    [-36, 17],
    [-32, 31],
    [-20, 41],
    [-3, 43.5],
    [13, 40],
    [25, 30],
  ].map((q) => post(...q));
  pts.forEach((p, i) => i % 2 && lamp(p, 28, "#ffc878", 1.6));
  // footlights, so he can be seen after dark
  for (const a of [-1, 1]) {
    const x = a * 27,
      z = 37,
      g = floor(x, z),
      p = W(x, g, z);
    m.at(p.x, p.y, p.z, UB.yaw - a * 0.6);
    m.box("#1c2f86", 0, 0.7, 0, 2.6, 1.4, 1.8, { r: [0.35, 0, 0] });
    m.at();
    e.at(p.x, p.y, p.z, UB.yaw - a * 0.6);
    e.box("#ffe2a6", 0, 1.05, -0.95, 2.2, 0.9, 0.12, { e: 4, r: [0.35, 0, 0] });
    e.at();
    lamp(W(a * 34, 34, 52), 105, "#ffc98a", 9);
  }
  const line = (a, b, n, sag) => {
    let l = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      m.rod("#1a1b1e", [l.x, l.y, l.z], [p.x, p.y, p.z], 0.035, { seg: 3 });
      if (i < n) e.ball(c[i % 4], p.x, p.y - 0.32, p.z, 0.34, { e: 3.2, d: 1 });
      l = p;
    }
  };
  for (let i = 1; i < pts.length; i++) line(pts[i - 1], pts[i], 9, 1.5);
  line(pts[5], shopAt(-18, 12, 1), 8, 1.4);
  line(W(-9, 27.5, 16.5), pts[2], 15, 4);
  line(W(9, 27.5, 16.5), pts[4], 15, 4);
  put(m.geo(), solid(), { cull: true });
  put(e.geo(), glow(), { cull: true });
}
/* ---- flowers that open where the vine comes to rest */
function flowers(u) {
  const m = new Mass(),
    C = [],
    N = lite ? 30 : 46,
    cols = ["#ff5a4a", "#ffb53a", "#fff0cc", "#ff8f9a"];
  for (let i = 0; i < N; i++) {
    const a = (i * 2.39996) % TAU,
      r = 26.4 + ((i * 7) % 10) * 0.5,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r * 0.9;
    if (z > 14 && Math.abs(x) < 11) continue;
    const g = floor(x, z),
      p = W(x, g + 0.5, z),
      s = 0.9 + ((i * 13) % 7) * 0.12,
      n0 = m.p.length / 3;
    m.at(p.x, p.y, p.z, i, 0.25, 0, s);
    m.rod("#4d7a34", [0, -0.8, 0], [0, 0.9, 0], 0.08);
    for (let k = 0; k < 6; k++) {
      const b = (k / 6) * TAU;
      m.ball(cols[i % 4], Math.cos(b) * 0.72, 1, Math.sin(b) * 0.72, 0.5, { s: [1, 0.36, 1], d: 1, e: 0.08 });
    }
    m.ball("#ffe08a", 0, 1.12, 0, 0.34, { d: 1, e: 0.35 });
    for (let k = n0; k < m.p.length / 3; k++) C.push(p.x, p.y - 0.6, p.z, (i * 0.37) % 1);
  }
  const g = m.geo();
  g.setAttribute("cen", new THREE.Float32BufferAttribute(C, 4));
  put(g, solid({ u: { uBl: u }, vfn: "attribute vec4 cen;uniform float uBl;", vs: "float k=clamp(uBl*2.-cen.w,0.,1.);k=k*(1.+sin(k*3.1416)*.35);wp=cen.xyz+(position-cen.xyz)*k;n=normal;" }), { cull: false });
}
/* ---------------------------------------------------------------- the can */
const CAN = { x: 13.5, z: 25.5 };
function can() {
  const g = new THREE.Group(),
    m = new Mass(),
    lb = new THREE.CylinderGeometry(3, 3, 8.6, 40, 1, true);
  m.cyl("#c9ced2", 0, 0.25, 0, 3.12, 3.12, 0.5, { seg: 40 });
  m.cyl("#c9ced2", 0, 9.35, 0, 3.12, 3.05, 0.4, { seg: 40 });
  const dome = new THREE.SphereGeometry(2.95, 36, 10, 0, TAU, 0, Math.PI / 2);
  m.add(dome, "#e4e8ea", 0, 9.4, 0, { s: [1, 0.55, 1] });
  m.cyl("#ff5a4a", 0, 11.6, 0, 1.15, 1.05, 1.5, { seg: 24, l: L.plaster });
  m.cyl("#fbeecf", 0, 12.6, 0, 0.8, 0.72, 0.8, { seg: 20, l: L.plaster });
  m.cyl("#10205e", 0, 12.65, 0.72, 0.2, 0.2, 0.3, { seg: 12, r: [Math.PI / 2, 0, 0] });
  const a = put(m.geo(), solid({ u: { uHi }, vfn: "uniform float uHi;" }), { move: true });
  lb.translate(0, 4.8, 0);
  const t = label();
  t.wrapS = THREE.RepeatWrapping;
  t.offset.x = 0.25;
  const b = put(
    lb,
    mat({
      cast: 1,
      u: { tP: { value: t }, uHi },
      vary: "varying vec2 vU;",
      vs: "wp=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;vU=vec2(uv.x+.25,uv.y);",
      fn: "uniform sampler2D tP;uniform float uHi;",
      fs: "vec3 t=lin(texture2D(tP,vU).rgb);col=shade(t,n,vP,.3,1.,0.,.14)+t*uHi*(.3+uNight*.4);",
    }),
    { move: true },
  );
  return (p, q, s) => {
    for (const k of [a, b]) {
      k.position.copy(p);
      k.quaternion.copy(q);
      k.scale.setScalar(s);
      k.updateMatrix();
      k.updateMatrixWorld(true);
    }
  };
}
const uHi = { value: 0 };
/* ---- the spray itself */
function mist() {
  const N = lite ? 90 : 170,
    g = new THREE.InstancedBufferGeometry(),
    p = new THREE.PlaneGeometry(1, 1);
  g.index = p.index;
  for (const k in p.attributes) g.setAttribute(k, p.attributes[k]);
  const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-99), 4),
    b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  a.setUsage(THREE.DynamicDrawUsage);
  b.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("iA", a);
  g.setAttribute("iB", b);
  g.instanceCount = N;
  const uS = { value: 0 };
  const k = put(
    g,
    mat({
      side: 2,
      blend: 1,
      zw: false,
      u: { uS },
      vary: "varying vec2 vU;varying float vA,vS;",
      vfn: "attribute vec4 iA,iB;uniform float uS;",
      vs: "float g=uS-iA.w,k=clamp(g/1.7,0.,1.);vec3 c=iA.xyz+iB.xyz*(1.-exp(-g*2.4))/2.4;c.y+=g*g*.5;float z=(3.+k*15.)*(.7+.6*iB.w);float r=iB.w*6.+g*.6,o=cos(r),s=sin(r);vec2 q=mat2(o,s,-s,o)*position.xy;vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);wp=c+(R*q.x+U*q.y)*z*step(g,1.7)*step(0.,g);n=vec3(0.,1.,0.);vU=position.xy;vA=k;vS=iB.w;",
      fs: "float r=length(vU)*2.;float f=n2(vU*5.+vS*40.)*.6+.5;a=(1.-smoothstep(.1,1.,r+f*.35))*(1.-vA)*smoothstep(0.,.05,vA)*.8;if(a<.004)discard;vec3 t=vS<.34?vec3(1.,.30,.18):vS<.68?vec3(1.,.62,.16):vec3(1.,.93,.8);col=t*(uSunC*.22+uAmbU*.75)+t*.12;",
    }),
    { order: 7 },
  );
  k.visible = false;
  let i = 0;
  return {
    k,
    uS,
    emit(p2, v, t) {
      a.setXYZW(i, p2.x, p2.y, p2.z, t);
      b.setXYZW(i, v.x, v.y, v.z, Math.random());
      i = (i + 1) % N;
      a.needsUpdate = b.needsUpdate = true;
    },
  };
}
/* ---- light out of his collar */
function beam() {
  const g = new THREE.CylinderGeometry(25, 7.4, 84, 40, 1, true);
  g.translate(0, 42, 0);
  const uB = { value: 0 },
    k = put(
      g,
      mat({
        blend: "add",
        zw: false,
        side: 2,
        noair: 1,
        u: { uBe: uB },
        vary: "varying float vH,vT;",
        vs: "wp=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;vH=position.y/84.;vT=atan(position.x,position.z);",
        fn: "uniform float uBe;",
        fs: "float f=pow(abs(dot(normalize(n),normalize(uCam-vP))),1.5),s=.6+.4*sin(vT*9.+uT*.5+sin(vT*4.-uT*.3)*2.);col=vec3(1.,.74,.36)*f*s*pow(1.-vH,1.6)*uBe*(.3+uNight*.9);",
      }),
      { move: true, order: 8 },
    );
  k.visible = false;
  k.matrixAutoUpdate = false;
  return { k, uB };
}
/* ---------------------------------------------------------------- putting it together */
export async function ubik({ snd, setMood, now, store }) {
  try {
    await document.fonts.load("40px Federo");
  } catch {}
  const him = man(),
    bl = { value: 0 },
    doors = shop(now.next),
    tune = radio(now.episodes),
    setCan = can(),
    fog = mist(),
    lt = beam(),
    neck = lamp(W(0, 104, 0), 52, "#ffc060", 0);
  lights.pop();
  room(now.essays);
  village();
  flowers(bl);
  show(him.k, false);
  const cy = floor(CAN.x, CAN.z),
    q0 = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), UB.yaw + 0.12),
    q1 = new THREE.Quaternion(),
    eu = new THREE.Euler(),
    pc = V(),
    pn = V();
  const S = {
    state: store.get("awake") ? 2 : 0, // 0 asleep, 1 waking, 2 awake
    t: 0,
    on: 0,
    waveAt: -99,
    hop: 0,
  };
  let last = null,
    fired = new Set(),
    drip = 0,
    lastT = 0;
  const once = (k, t, f) => {
    if (S.state === 1 && S.t >= t && !fired.has(k)) {
      fired.add(k);
      f();
    }
  };
  const a0 = Math.atan2(CAN.z, CAN.x);
  const orbit = (u) => {
    const y = mix(6, 124, u),
      r = mix(38, 27, ss(0.55, 1, u)) + 7 * Math.exp(-(((u - 0.48) / 0.16) ** 2)),
      a = a0 - 0.1 + u * TAU * 2.1;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  function canTo(T0) {
    let s = 1.12;
    if (S.state === 1 && S.t < 7.9) {
      const t = S.t,
        home = [CAN.x, cy, CAN.z];
      if (t < 1.1) {
        const k = Math.sin(clamp(t / 1.1) * Math.PI);
        eu.set(Math.sin(t * 34) * 0.16 * k, UB.yaw + 0.12, Math.cos(t * 29) * 0.22 * k);
        pc.copy(W(home[0], cy + Math.abs(Math.sin(t * 11)) * 2.4 * k, home[2]));
        q1.setFromEuler(eu);
      } else {
        const u = clamp((t - 1.1) / 5.2),
          back = ss(6.35, 7.7, t),
          o = orbit(u),
          j = ss(1.1, 1.75, t);
        let l = o.map((v, i) => mix(home[i], v, j));
        if (back > 0) {
          l = l.map((v, i) => mix(v, home[i], back));
          const g = Math.max(0, 1 - back) * back * 4 * 16,
            d = Math.hypot(l[0], l[2]) || 1;
          l[0] += (l[0] / d) * g;
          l[2] += (l[2] / d) * g;
        }
        pc.copy(W(...l));
        // turned so the nozzle faces him
        const yaw = Math.atan2(-l[0], -l[2]),
          w = j * (1 - ss(0.5, 1, back));
        eu.set(0.42 * w, 0, 0, "YXZ");
        q1.setFromEuler(eu);
        q1.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), UB.yaw + yaw));
        q1.slerp(q0, 1 - w);
      }
      setCan(pc, q1, s);
      last = pc;
      return;
    }
    const c = (T0 % 4.6) / 4.6,
      k = S.state === 0 && c > 0.8 ? Math.sin(((c - 0.8) / 0.2) * Math.PI) : S.hop > 0 ? S.hop : 0;
    eu.set(0, UB.yaw + 0.12, Math.sin(T0 * 38) * 0.09 * k);
    q1.setFromEuler(eu);
    pc.copy(W(CAN.x, cy + Math.abs(Math.sin(T0 * 12)) * 0.9 * k, CAN.z));
    setCan(pc, q1, s);
    S.hop = Math.max(0, S.hop - 0.03);
  }
  const hm = new THREE.Matrix4(),
    qh = new THREE.Quaternion(),
    one = V(1, 1, 1);
  function pose(cam, T0) {
    const awake = S.state === 2,
      t = awake ? 60 : S.t,
      U = him.u,
      br = Math.sin(T0 * 1.15);
    const live = awake ? 1 : ss(7.4, 9, t);
    // his body
    const ln = lean(t) + br * 0.008 * live,
      tw = awake ? Math.sin(T0 * 0.31) * 0.03 : 0;
    eu.set(ln, tw, Math.sin(T0 * 0.47) * 0.012 * live, "XYZ");
    const chest = new THREE.Matrix4().makeRotationFromEuler(eu);
    chest.premultiply(m1.makeTranslation(0, 24, 0)).multiply(m2.makeTranslation(0, -24, 0));
    const w = T0 - S.waveAt,
      waving = S.state === 1 ? ss(T.wave[0] - 0.9, T.wave[0], t) * (1 - ss(T.wave[1], T.wave[1] + 0.9, t)) : ss(0, 0.8, w) * (1 - ss(3.4, 4.3, w));
    // his head: on, then off, then in his palm
    let hP = hp(t),
      hR = hr(t).slice();
    let lW = lw(t).slice();
    const palm = t > T.seat ? 1 : 0;
    if (palm) {
      const bob = Math.sin(T0 * 1.4) * 0.7;
      lW[1] += bob;
      hP = [hP[0], hP[1] + bob, hP[2]];
      const c = cam ? W(0, 0, 0).sub(cam) : V(0, 0, -1),
        l = V(-c.x * cs + c.z * sn, 0, -c.x * sn - c.z * cs);
      const a = clamp(Math.atan2(l.x - 22, l.z - 29), -0.75, 0.75);
      hR = [0.1 + Math.sin(T0 * 0.8) * 0.04, a * 0.85, Math.sin(T0 * 0.63) * 0.09 + waving * Math.sin(T0 * 3) * 0.05];
    }
    qh.setFromEuler(eu.set(hR[0], hR[1], hR[2], "YXZ"));
    hm.compose(V(...hP), qh, one);
    // his right hand: resting, stretching, on his crown, waving, on his hip
    let rW, rF, rN;
    if (t < T.pop) {
      rW = rw(t);
      rF = rf(t);
      rN = rn(t);
    } else {
      const g = V(...GRIP).applyQuaternion(qh).add(V(...hP)),
        off = ss(T.seat + 0.15, T.seat + 1, t),
        gf = V(1, -0.12, 0.1).applyQuaternion(qh),
        gn = V(0, -1, 0.1).applyQuaternion(qh),
        s = Math.sin(T0 * 5.2),
        up = [WAVE_[0] + s * 4.6, WAVE_[1] + Math.abs(s) * -0.8, WAVE_[2]],
        uf = [s * 0.38 - 0.1, 1, 0],
        hf = [0.85, -0.45, 0.35],
        A = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
      const r2 = A(HIP, up, waving),
        f2 = A(hf, uf, waving),
        n2 = A([0.35, 0.1, -1], [0, 0.05, 1], waving);
      if (waving > 0 && waving < 1) r2[2] += Math.sin(waving * Math.PI) * 12;
      rW = A([g.x, g.y, g.z], r2, off);
      rF = A([gf.x, gf.y, gf.z], f2, off);
      rN = A([gn.x, gn.y, gn.z], n2, off);
      if (off > 0 && off < 1) {
        rW[2] += Math.sin(off * Math.PI) * 9;
        rW[1] += Math.sin(off * Math.PI) * 6;
      }
    }
    const [ru, rl, rh] = arm(-1, rW, rW[1] > 70 ? [-1, -0.55, 0.1] : [-1, -0.1, -0.55]),
      [lu, ll, lh] = arm(1, lW, lW[1] > 80 ? [1, -0.5, 0.1] : [0.75, -0.5, -0.6]);
    const u = U.uM.value,
      F = (i, m) => u[i].copy(base).multiply(m);
    F(0, m1.identity());
    F(9, chest);
    const C = (i, m) => F(i, m.premultiply(chest));
    C(1, ru);
    C(2, rl);
    C(3, lu);
    C(4, ll);
    C(6, hand(-1, rh, rF, rN));
    C(7, hand(1, lh, lf(t), ln_(t)));
    hm.multiply(m2.makeTranslation(0, -96, 0.5));
    C(5, hm);
    // eyes: shut, a blink or two, then on whoever is watching
    const bk = (c, w2 = 0.13) => Math.max(0, 1 - Math.abs(t - c) / w2);
    let lid = 1 - ss(T.open, T.open + 0.35, t);
    lid = Math.max(lid, bk(7.5), bk(7.85), bk(T.pop, 0.22), bk(T.seat + 0.1));
    if (t > T.seat) {
      const c = T0 % 5.3;
      lid = Math.max(lid, 1 - Math.abs(c - 0.2) / 0.13);
    }
    const wink = awake ? Math.max(0, 1 - Math.abs(w - 1.9) / 0.32) : bk(16.9, 0.36);
    U.uLid.value.set(clamp(lid), clamp(Math.max(lid, wink * 1.4)));
    if (cam) {
      const l = cam.clone().applyMatrix4(m1.copy(u[5]).invert()).sub(V(0, EYE[1], EYE[2])).normalize();
      l.x = clamp(l.x, -0.5, 0.5);
      l.y = clamp(l.y, -0.3, 0.3);
      l.z = Math.max(l.z, 0.7);
      U.uLook.value.lerp(l.normalize(), 0.12);
    }
    // the light he gives off with his head out of the way
    const o = ss(T.pop, T.pop + 0.7, t) * (1 + 0.06 * Math.sin(T0 * 2.1));
    U.uGlow.value = o;
    lt.uB.value = o;
    lt.k.visible = o > 0.004;
    lt.k.matrix.copy(u[9]).multiply(m2.makeTranslation(0, 95.6, -0.2));
    lt.k.matrixWorld.copy(lt.k.matrix);
    neck[5] = o * 2.4;
    const b = V(0, 114, 0).applyMatrix4(u[5]);
    OLD.brain[0] = b.x;
    OLD.brain[1] = b.y;
    OLD.brain[2] = b.z;
  }
  const ln_ = ln;
  const settle = () => {
    OLD.uNew.value = 9;
    show(OLD.man, false);
    show(OLD.top, false);
    show(him.k, true);
    OLD.uDrop.value = 1;
    bl.value = 1;
    S.on = 1;
  };
  if (S.state === 2) settle();
  doors.forEach((f) => f(S.on));
  pose(null, 0);
  const api = {
    S,
    T,
    shopAt,
    tune,
    radio: RADIO.at(-5, 8, 2),
    wake() {
      if (S.state) return false;
      S.state = 1;
      S.t = 0;
      fired = new Set();
      him.k.visible = true; // his shadow waits until the old stone's has gone
      fog.k.visible = true;
      return true;
    },
    greet(T0) {
      if (S.state !== 2 || T0 - S.waveAt < 4) return;
      S.waveAt = T0;
      S.hop = 1;
      [523, 659, 784].forEach((f, i) => setTimeout(() => snd.note(f, 0.05, 1.6), i * 90));
    },
    tick(T0, cam, near) {
      const dt = clamp(T0 - lastT, 0, 0.1);
      lastT = T0;
      if (!near) return;
      if (S.state === 1) {
        S.t += dt;
        const t = S.t,
          u = clamp((t - T.spray[0]) / (T.spray[1] - T.spray[0]));
        OLD.uNew.value = t < T.spray[0] ? -1 : mix(-0.1, 1.16, u);
        once("rattle", 0.05, () => {
          for (let i = 0; i < 9; i++) setTimeout(() => snd.puff(2600 + (i % 2) * 900, 0.42, 0.05, 3), i * 105);
        });
        once("spray", 1.35, () => {
          snd.puff(5200, 0.3, 5.4, 0.5, "highpass");
          snd.puff(1500, 0.15, 5.2, 0.6);
        });
        once("rise", 2, () => [220, 277, 330, 415, 494, 554, 659].forEach((f, i) => setTimeout(() => snd.note(f, 0.04, 2.6, "sine", 1.2), i * 620)));
        if (t > 1.45 && t < 6.35) {
          drip += dt * (lite ? 50 : 92);
          while (drip > 1) {
            drip--;
            const o = orbit(clamp((t - 1.1) / 5.2)),
              c = W(0, o[1] + 6, 0),
              p = last.clone();
            p.y += 12;
            pn.copy(c).sub(p).normalize().multiplyScalar(34 + Math.random() * 26);
            pn.x += (Math.random() - 0.5) * 17;
            pn.y += (Math.random() - 0.5) * 17;
            pn.z += (Math.random() - 0.5) * 17;
            fog.emit(p, pn, T0);
          }
        }
        once("hide", 6.45, () => {
          show(OLD.man, false);
          show(OLD.top, false);
          show(him.k, true);
          OLD.uNew.value = 9;
        });
        if (fired.has("hide")) OLD.uNew.value = 9;
        const d = clamp((t - 5.7) / 1.0);
        OLD.uDrop.value = d < 1 ? d * d : 1;
        once("thud", 6.68, () => {
          snd.puff(160, 0.4, 0.35, 0.7, "lowpass");
          snd.note(65, 0.16, 1.2, "sine", 0.4);
        });
        bl.value = ss(6.6, 8.2, t);
        once("open", T.open, () => [880, 1174].forEach((f, i) => setTimeout(() => snd.note(f, 0.05, 1.4, "sine"), i * 120)));
        once("stretch", 8, () => {
          snd.note(82, 0.12, 2.6, "triangle", 0.6);
          snd.puff(220, 0.12, 1.6, 0.8, "lowpass");
        });
        once("pop", T.pop, () => {
          snd.puff(700, 0.5, 0.07, 1.4);
          snd.note(392, 0.16, 0.25, "sine", 0.3);
          setTimeout(() => snd.note(784, 0.12, 0.5, "sine", 0.7), 70);
        });
        once("seat", T.seat, () => {
          snd.puff(260, 0.3, 0.12, 0.8, "lowpass");
          setMood("night");
        });
        once("lights", T.lights, () => {
          snd.found();
          snd.puff(300, 0.16, 1.1, 0.9);
        });
        S.on = ss(T.lights, T.lights + 1.5, t);
        if (t > T.end) {
          S.state = 2;
          S.waveAt = -99;
          fog.k.visible = false;
          store.set("awake", 1);
          settle();
        }
      }
      fog.uS.value = T0;
      uOn.value = S.on * (0.94 + 0.06 * Math.sin(T0 * 7) * Math.sin(T0 * 3.1));
      for (const [l, i] of lights) l[5] = i * S.on;
      uHi.value = S.state === 0 ? 0.35 + 0.35 * Math.sin(T0 * 2.4) : 0;
      doors.forEach((f) => f(S.on));
      canTo(T0);
      if (S.state) pose(cam, T0);
    },
    // what a tap lands on
    hit(o, d) {
      const ball = (c, r) => {
        const v = c.clone().sub(o),
          t = v.dot(d);
        return t > 0 && v.lengthSq() - t * t < r * r ? t : 0;
      };
      const D = o.distanceTo(W(0, 40, 0)),
        pad = phone ? D * 0.022 : D * 0.008;
      const A = [
        ["can", ball(W(CAN.x, cy + 6.5, CAN.z), 7 + pad)],
        ["poster", ball(shopAt(-14.4, 6.1, 1), 4.2 + pad * 0.5)],
        ["shop", Math.max(ball(shopAt(-9, 8, -4), 11), ball(shopAt(5, 9, -4), 13), ball(shopAt(12, 8, -4), 9))],
        ...now.essays.map((q, i) => ["essay" + i, ball(ROOM.at((i - 1) * 6.4, 4.6, 1.4), 3 + pad * 0.4)]),
        ["room", Math.max(ball(ROOM.at(-5, 7, -5), 10), ball(ROOM.at(5, 7, -5), 10))],
        ["radio", Math.max(ball(RADIO.at(-5, 7.5, -3), 9.5), ball(RADIO.at(5, 7.5, -3), 9.5), ...[20, 32, 44, 56, 68].map((y) => ball(RADIO.at(0, y, -13.5), 6.5)))],
        ["man", Math.max(...[12, 34, 56, 78, 100].map((y) => ball(W(0, y, 0), y < 50 ? 23 : y < 90 ? 20 : 13)))],
      ].filter((k) => k[1]);
      if (!A.length) return null;
      if (A[0][0] === "can") return "can";
      // a small thing in front of a big one wins
      const small = A.filter((k) => k[0] === "poster" || k[0].startsWith("essay")).sort((a, b) => a[1] - b[1])[0],
        big = A.filter((k) => k !== small).sort((a, b) => a[1] - b[1])[0];
      return small && (!big || small[1] < big[1] + 26) && small[1] < 90 ? small[0] : (big || small)[0];
    },
  };
  return api;
}
