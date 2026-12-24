import { THREE, mat, put, G, lite } from "./core.js?v=ae89bce7";
import { wu } from "./land.js?v=ae89bce7";
export const street = { value: 0 };
const E = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  V = new THREE.Vector3(),
  Sc = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  N3 = new THREE.Matrix3(),
  C = new THREE.Color();
export const L = {
  grass: 0,
  leaves: 1,
  rock: 2,
  sand: 3,
  moss: 4,
  path: 5,
  concrete: 6,
  wood: 7,
  brick: 8,
  rust: 9,
  plaster: 10,
  block: 11,
  bark: 12,
  cobble: 13,
  asphalt: 14,
  cliff: 15,
  none: 16,
};
export class Mass {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.l = [];
    this.base = new THREE.Matrix4();
    this.part = 0;
    this.b = [];
  }
  at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    this.base.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, "YXZ")), Sc.set(s, s, s));
    return this;
  }
  add(g, color, x = 0, y = 0, z = 0, o = {}) {
    g = g.index ? g.toNonIndexed() : g;
    const P = g.attributes.position,
      K = g.attributes.normal,
      r = o.r || [0, 0, 0],
      s = o.s ?? 1;
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(r[0], r[1], r[2], "YXZ")), Array.isArray(s) ? Sc.set(...s) : Sc.set(s, s, s)).premultiply(this.base);
    N3.getNormalMatrix(M);
    C.set(color);
    const l = o.l ?? L.none,
      e = o.e || 0;
    for (let i = 0; i < P.count; i++) {
      V.fromBufferAttribute(P, i).applyMatrix4(M);
      this.p.push(V.x, V.y, V.z);
      V.fromBufferAttribute(K, i).applyMatrix3(N3).normalize();
      this.n.push(V.x, V.y, V.z);
      this.c.push(C.r, C.g, C.b);
      this.l.push(l, e);
      this.b.push(this.part);
    }
    return this;
  }
  box(c, x, y, z, w, h, d, o) {
    return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, o);
  }
  cyl(c, x, y, z, r0, r1, h, o = {}) {
    return this.add(new THREE.CylinderGeometry(r1, r0, h, o.seg || 12, 1, !!o.open, 0, o.arc || Math.PI * 2), c, x, y, z, o);
  }
  ball(c, x, y, z, r, o = {}) {
    return this.add(new THREE.IcosahedronGeometry(r, o.d ?? 2), c, x, y, z, o);
  }
  ring(c, x, y, z, r, t, o = {}) {
    return this.add(new THREE.TorusGeometry(r, t, o.k || 6, o.seg || 40, o.arc || Math.PI * 2), c, x, y, z, o);
  }
  rod(c, a, b, r, o = {}) {
    const d = new THREE.Vector3(...b).sub(V.set(...a)),
      h = d.length(),
      q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
      g = new THREE.CylinderGeometry(o.r1 ?? r, r, h, o.seg || 7);
    g.applyQuaternion(q);
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.add(g, c, 0, 0, 0, o);
  }
  geo(parts) {
    const g = new THREE.BufferGeometry(),
      A = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    A("position", this.p, 3);
    A("normal", this.n, 3);
    A("color", this.c, 3);
    A("lay", this.l, 2);
    if (parts) A("part", this.b, 1);
    g.computeBoundingSphere();
    return g;
  }
}
const mean = [
  [0.592, 0.514, 0.348],
  [0.557, 0.441, 0.229],
  [0.656, 0.609, 0.551],
  [0.509, 0.449, 0.358],
  [0.425, 0.418, 0.34],
  [0.555, 0.505, 0.389],
  [0.555, 0.525, 0.44],
  [0.314, 0.265, 0.231],
  [0.558, 0.404, 0.315],
  [0.674, 0.563, 0.354],
  [0.672, 0.636, 0.627],
  [0.685, 0.609, 0.517],
  [0.372, 0.337, 0.25],
  [0.571, 0.547, 0.501],
  [0.354, 0.352, 0.332],
  [0.514, 0.411, 0.315],
].map((c) => c.map((v) => v * v * (v * 0.3 + 0.7)));
const SC = [0.3, 0.3, 0.16, 0.3, 0.2, 0.25, 0.18, 0.34, 0.3, 0.24, 0.16, 0.22, 0.5, 0.3, 0.22, 0.13];
export const SOLID = `vec3 surf(vec3 P,vec3 n,vec3 tint,float l,float k,out vec3 nn){const vec3 M[16]=vec3[16](${mean.map((m) => `vec3(${m.map((v) => v.toFixed(3))})`).join(",")});const float S[16]=float[16](${SC.map((v) => v.toFixed(2)).join(",")});if(l>15.5){nn=n;return tint*(.9+.2*n2(P.xz*3.+P.y*2.));}int i=int(l+.5);vec3 a=trip(P,n,l,S[i]*k,nn);return a/dot(M[i],vec3(.33))*tint*.9;}`;
const VY = "varying vec3 vC,vO;varying vec2 vL;",
  AT = "attribute vec3 color;attribute vec2 lay;";
export const solid = (o = {}) =>
  mat({
    cast: 1,
    side: o.side ?? 0,
    def: o.def,
    u: { ...(o.u || {}), tMir: wu.tMir, uRes: wu.uRes, uStreet: street },
    vary: VY + (o.vary || ""),
    vfn: AT + (o.vfn || ""),
    vs: (o.vs || "wp=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;") + "vC=color*color;vL=lay;vO=" + (o.local ? "position" : "wp") + ";" + (o.vend || ""),
    fn: SOLID + "uniform sampler2D tMir;uniform vec2 uRes;uniform float uStreet;" + (o.fn || ""),
    fs: `vec3 g0=normalize(vN),nn;${o.local ? "vec3 al=surf(vO,normalize(cross(dFdx(vO),dFdy(vO))),vC,vL.x," + (o.k || "1.") + ",nn);nn=g0;" : "vec3 al=surf(vP,g0,vC,vL.x," + (o.k || "1.") + ",nn);"}n=nn;${o.moss ? `float mo=smoothstep(.35,.85,n.y+(n2(vP.xz*.7)-.5)*.7+(n2(vP.xz*.13+vP.y*.1)-.5)*.6);al=mix(al,vec3(.05,.085,.022)*(.7+n2(vP.xz*4.)),mo*${o.moss});float st=n2(vec2(atan(vP.x-uCen.x,vP.z-uCen.z)*26.,vP.y*.05));al*=.72+.45*st;` : ""}${o.fs || ""}
  bool mt=vL.x>8.5&&vL.x<9.5;col=shade(al,n,vP,mt?.45:.82,${o.ao || "1."},0.,mt?.35:.025);col+=vC*vL.y*(1.+uNight*.6);${`if(uStreet>.004&&vL.x>13.5&&vL.x<14.5&&g0.y>.9){float pd=smoothstep(.38,.62,n2(vP.xz*.32)*.65+n2(vP.xz*1.4)*.35);vec2 rp=(vec2(n2(vP.xz*2.2),n2(vP.xz*2.2+9.))-.5)*mix(.016,.004,pd)+vec2(0.,0.);vec3 q=vec3(0.);vec2 s0=gl_FragCoord.xy/uRes;s0.y=1.-s0.y;for(int i=0;i<5;i++)q+=texture(tMir,clamp(s0+rp+vec2(0.,float(i-2)*mix(.018,.002,pd)),.002,.998)).rgb;float fr=.16+.84*pow(1.-max(dot(vec3(0,1,0),normalize(uCam-vP)),0.),3.);col=mix(col,col*(1.-fr*.4)+q*.2*fr*mix(.45,1.,pd),uStreet);}`}`,
  });
export const plain = solid();
