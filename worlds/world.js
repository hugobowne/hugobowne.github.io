import {
  THREE,
  G,
  useGL,
  scene,
  shadowScene,
  loadCore,
  firstSky,
  light,
  setMood,
  mood,
  lite,
  phone,
  ground,
  clamp,
  mix,
  ss,
  loading,
  exposure,
  MOODS,
  skyTex,
} from "./core.js?v=ae89bce7";
import { land, sea, lake, sky, wu } from "./land.js?v=ae89bce7";
import { flora, trunks } from "./flora.js?v=ae89bce7";
import { pipe } from "./pipe.js?v=ae89bce7";
import { boards } from "./boards.js?v=ae89bce7";
import * as B from "./build.js?v=ae89bce7";
import { giants, at as GA } from "./giants.js?v=ae89bce7";
import { life } from "./life.js?v=ae89bce7";
import { street } from "./mass.js?v=ae89bce7";
import { PIECES } from "./data.js?v=ae89bce7";
import * as snd from "./sound.js?v=ae89bce7";
const spot = () => null;
const $ = (s) => document.querySelector(s),
  el = (t, c, h) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (h != null) e.textContent = h;
    return e;
  },
  still = location.hash.includes("still"),
  store = {
    get: (k) => {
      try {
        return JSON.parse(localStorage.getItem("worlds." + k));
      } catch {
        return null;
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem("worlds." + k, JSON.stringify(v));
      } catch {}
    },
  };
export const REG = {
  meadow: ["The meadow", 0, 30, 30, "gold"],
  lake: ["The lake", 2, 34, -130, "gold"],
  giants: ["The giants", -325, 110, 385, "gold"],
  hills: ["The mountains", -300, 150, -430, "storm"],
  frontier: ["The observatory", 31, 78, -668, "night"],
  talks: ["The theatre", 372, 60, -430, "dusk"],
  arcade: ["The arcade", 372, 52, -118, "night"],
  valley: ["The quiet hollow", 594, 44, -4, "night"],
  light: ["The lighthouse", 292, 90, 600, "dusk"],
  old: ["The old giant", -575, 164, -119, "storm"],
};
const ORDER = ["meadow", "lake", "giants", "hills", "frontier", "talks", "arcade", "valley", "light"],
  LIST = ORDER.flatMap((r) => PIECES.filter((p) => p.r === r));
const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
gl.setClearColor(0, 1);
useGL(gl);
$("#stage").append(gl.domElement);
const cam = new THREE.PerspectiveCamera(68, 1, 0.15, 4200);
cam.rotation.order = "YXZ";
const P = pipe(gl);
export const me = { p: new THREE.Vector3(6, 39, 88), v: new THREE.Vector3(), yaw: 0.19, pitch: -0.1, seen: new Set(store.get("seen") || []) };
const start = (tall) => {
  const [x, y, z, a, b] = tall ? [40, 23.6, -30, 0.45, 0.03] : [40, 24, -26, 0.42, 0];
  me.p.set(x, y, z);
  me.yaw = a;
  me.pitch = b;
};
start(innerWidth < innerHeight);
let T = 0,
  trip = null,
  at = null,
  ticks = [],
  under = 0,
  ready = false;
export { cam, gl, LIST, P };
const DPR = Math.min(devicePixelRatio || 1, 2),
  LOW = lite ? 0.5 : 0.45;
P.scale = Math.min(1, 1.6 / DPR);
let vw = 0,
  vh = 0;
function size() {
  const w = innerWidth,
    h = innerHeight;
  if (!w || !h || game) return;
  if (w !== vw || h !== vh) {
    vw = w;
    vh = h;
    gl.setPixelRatio(DPR);
    gl.setSize(w, h);
    cam.aspect = w / h;
    cam.fov = w < h ? 74 : 64;
    cam.updateProjectionMatrix();
    if (ready) draw();
  }
  if (at) {
    const v = at.view ? at.view() : viewOf(at);
    me.p.copy(v.p);
    me.yaw = v.yaw;
    me.pitch = v.pitch;
    if (ready) draw();
    if (!at.view) layPage();
  }
}
addEventListener("resize", size);
const keys = new Set(),
  stick = { x: 0, y: 0, id: null },
  look = { id: null, x: 0, y: 0, sx: 0, sy: 0, t: 0 };
let vyaw = 0,
  pendY = 0,
  pendP = 0,
  velY = 0,
  velP = 0,
  moved = false;
const cave = () => false,
  land0 = (x, z) => (Math.hypot(x, z) < 27 ? Math.max(ground(x, z), B.TERRACE) : ground(x, z));
const inShaft = () => false;
const floorAt = (x, y, z) => {
  const r = Math.hypot(x, z);
  if (cave(x, y, z)) {
    const s = spot(x, z, y - 1.3);
    return s ? s.f : null;
  }
  return Math.max(land0(x, z), 0);
};
export const dirOf = (yaw, pitch) => new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
const OB = PIECES.map((p) => {
  const s = Math.sin(p.yaw),
    k = Math.cos(p.yaw),
    n = p.s === "neon",
    big = p.w > 30,
    W = n ? p.w + (big ? 10 : 3.2) : 0;
  return { p, x: p.at[0], y: p.at[1], z: p.at[2], s, k, w: p.w / 2, h: p.h / 2, n, W: W / 2, D: big ? 14.6 : 15.6, H: big ? 34 : 15 + ((p.n * 7) % 9), top: 0 };
});
function roofs() {
  for (const o of OB) {
    const f = (u) => ground(o.x + o.k * o.p.w * u, o.z - o.s * o.p.w * u);
    o.top = o.n ? Math.min(f(0.45), f(-0.45), ground(o.x, o.z)) + 0.3 + Math.max(o.H, o.p.h + 7.5) + 1.6 : o.y + o.h + 1;
  }
}
const local = (o, m) => {
  const dx = m.x - o.x,
    dz = m.z - o.z;
  return [dx * o.k - dz * o.s, m.y - o.y, dx * o.s + dz * o.k];
};
function solidWalls(n, was) {
  if (under) return;
  for (const o of OB) {
    if (Math.abs(o.x - n.x) > 40 || Math.abs(o.z - n.z) > 40) continue;
    const q = local(o, n);
    let u = q[0],
      w = q[2],
      hit = false;
    if (o.n && Math.abs(u) < o.W + 0.6 && w < 0.9 && w > -o.D - 0.6 && n.y < o.top) {
      const a = 0.9 - w,
        b = w + o.D + 0.6,
        c = o.W + 0.6 - Math.abs(u),
        d = o.top - n.y,
        m = Math.min(a, b, c, d);
      if (m === d) n.y = o.top;
      else if (m === a) w = 0.9;
      else if (m === b) w = -o.D - 0.6;
      else u = Math.sign(u) * (o.W + 0.6);
      hit = true;
    } else if (!o.n && Math.abs(u) < o.w + 0.7 && Math.abs(q[1]) < o.h + 0.7) {
      const p = local(o, was)[2];
      if (Math.abs(w) < 1 || p * w < 0) {
        w = Math.sign(p || 1) * 1;
        hit = true;
      }
    }
    if (hit) {
      n.x = o.x + u * o.k + w * o.s;
      n.z = o.z - u * o.s + w * o.k;
    }
  }
}
const OLD = B.UB,
  inOld = (m) => Math.hypot(m.x - OLD.x, m.z - OLD.z) < 19 && m.y > OLD.y - 2 && m.y < OLD.y + 122;
function fouls(c, skipU, low) {
  let hits = 0,
    a = null;
  for (let i = 0; i <= 110; i++) {
    const m = c.getPointAt(i / 110);
    if (!low && Math.hypot(m.x, m.z) > 27 && m.y < Math.max(ground(m.x, m.z), 0) + 1.2 && i > 3 && i < 107) hits++;
    if (!skipU && inOld(m)) hits += 2;
    if (a)
      for (const o of OB) {
        if (Math.abs(o.x - m.x) > 60 || Math.abs(o.z - m.z) > 60) continue;
        const q = local(o, m),
          p = local(o, a);
        if (p[2] * q[2] < 0) {
          const t = p[2] / (p[2] - q[2]),
            u = mix(p[0], q[0], t),
            v = mix(p[1], q[1], t);
          if (Math.abs(u) < o.w + 1.2 && Math.abs(v) < o.h + 1.2) hits += 2;
        }
        if (o.n && Math.abs(q[0]) < o.W + 0.4 && q[2] < -0.2 && q[2] > -o.D && m.y < o.top) hits++;
      }
    a = m;
  }
  return hits;
}
function fly(dt) {
  let f = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - stick.y,
    s = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0) + stick.x,
    u = (keys.has(" ") || keys.has("e") ? 1 : 0) - (keys.has("c") || keys.has("q") ? 1 : 0);
  const tn = (keys.has("arrowleft") ? 1 : 0) - (keys.has("arrowright") ? 1 : 0);
  vyaw += tn * dt * 7;
  f = clamp(f, -1, 1);
  s = clamp(s, -1, 1);
  if (f || s || u || tn) {
    moved = true;
    if (at) leave();
  }
  const below_ = cave(me.p.x, me.p.y, me.p.z),
    fl = floorAt(me.p.x, me.p.y, me.p.z) ?? 0,
    alt = below_ ? 4 : me.p.y - fl,
    sp = clamp(13 + alt * 0.75, 13, 82) * (keys.has("shift") ? 2.2 : 1) * (below_ ? 0.8 : 1),
    d = dirOf(me.yaw, me.pitch),
    r = new THREE.Vector3(Math.cos(me.yaw), 0, -Math.sin(me.yaw)),
    want = d.multiplyScalar(f * sp).addScaledVector(r, s * sp * 0.75);
  want.y += u * sp * 0.7;
  me.v.lerp(want, 1 - Math.exp(-dt * 3.2));
  const n = me.p.clone().addScaledVector(me.v, dt);
  n.x = clamp(n.x, -900, 900);
  n.z = clamp(n.z, -900, 900);
  n.y = Math.min(n.y, 460);
  solidWalls(n, me.p);
  for (const [x, z, q2, top] of trunks) {
    const dx = n.x - x,
      dz = n.z - z,
      L = Math.hypot(dx, dz);
    if (L < q2 + 0.7 && n.y < top) {
      n.x = x + (dx / (L || 1)) * (q2 + 0.7);
      n.z = z + (dz / (L || 1)) * (q2 + 0.7);
    }
  }
  if (below_ && n.y < 21.5) {
    const try_ = (x, y, z) => {
      const s3 = spot(x, z, y - 1.3);
      return s3 && y < (s3.c ?? 1e9) - 0.35 ? s3 : null;
    };
    let s2 =
      try_(n.x, n.y, n.z) ||
      ((n.x = me.p.x), try_(n.x, n.y, n.z)) ||
      ((n.x = me.p.x + me.v.x * dt), (n.z = me.p.z), try_(n.x, n.y, n.z)) ||
      ((n.x = me.p.x), (n.y = me.p.y), try_(n.x, n.y, n.z));
    if (!s2) {
      if (Math.hypot(n.x, n.z) < 25) s2 = { f: -61.8 };
      else {
        n.copy(me.p);
        n.y += dt * 6;
      }
    }
    if (s2) n.y = Math.max(n.y, s2.f + 1.6);
  } else {
    const h = Math.max(land0(n.x, n.z) + 1.7, 0.9);
    if (n.y < h) {
      n.y = h;
      if (me.v.y < 0) me.v.y = 0;
    }
  }
  me.p.copy(n);
  const q = 1 - Math.exp(-dt * (look.id !== null ? 26 : 7));
  me.yaw += vyaw * dt + pendY * q;
  me.pitch = clamp(me.pitch + pendP * q, -1.45, 1.45);
  pendY *= 1 - q;
  pendP *= 1 - q;
  vyaw *= Math.exp(-dt * 7);
}
const tallNow = () => innerWidth < innerHeight,
  lowNow = () => !tallNow() && innerHeight < 480;
const fr = (p) => {
  const t = Math.tan((cam.fov * Math.PI) / 360);
  return tallNow()
    ? Math.max(p.w / 2 / (t * cam.aspect) / 0.94, p.h / 2 / t / 0.5)
    : Math.max(p.h / 2 / t / (lowNow() ? 0.62 : 0.69), p.w / 2 / (t * cam.aspect) / 0.8);
};
export function viewOf(p) {
  const d = fr(p),
    n = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)),
    q = new THREE.Vector3(...p.at).addScaledVector(n, d),
    up = 2 * Math.tan((cam.fov * Math.PI) / 360) * d * (tallNow() ? 0.1 : lowNow() ? 0.09 : 0.075);
  q.y = Math.max(q.y - up, ground(q.x, q.z) + 2.01, 2.01);
  return { p: q, yaw: p.yaw, pitch: Math.atan2(p.at[1] - up - q.y, d) };
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function route(a, b, piece) {
  const dn = inShaft(b),
    up = inShaft(a),
    D = a.distanceTo(b);
  let bestC = null,
    bestH = 1e9;
  const from = OB.map((o) => [local(o, a), o])
      .filter(([q, o]) => !up && Math.abs(q[0]) < o.w + 6 && q[2] > 0 && q[2] < 60 && Math.abs(q[1]) < o.h + 12)
      .sort((x, y) => x[0][2] - y[0][2])[0]?.[1],
    over = (m, o, q) => V3(m.x + o.s * q, Math.max(m.y, o.top) + 6, m.z + o.k * q),
    po = piece && !dn ? OB.find((o) => o.p === piece) : null;
  const nearU = (m) => Math.hypot(m.x - OLD.x, m.z - OLD.z) < 76,
    skipU = false;
  for (const [ov, oe, hi, ring] of [
    [0, 0, 1, 0],
    [1, 0, 1, 0],
    [0, 1, 1, 0],
    [1, 1, 1, 0],
    [1, 1, 1.8, 0],
    [0, 0, 1.8, 1],
    [1, 0, 1.3, 1],
    [0, 1, 1.3, 1],
    [1, 1, 1.3, 1],
    [1, 1, 2.6, 1],
    [1, 1, 2.6, 0],
  ]) {
    if ((ov && !from) || (oe && !po)) continue;
    const pts = [a.clone()];
    if (up && !(dn && Math.abs(a.y - b.y) < 90 && D < 60)) pts.push(V3(0, 40, 0));
    if (ov) pts.push(over(a, from, 3));
    const s = pts[pts.length - 1].clone(),
      e = dn && !up ? V3(0, 44, 0) : oe ? over(b, po, 3) : b,
      L = Math.hypot(e.x - s.x, e.z - s.z);
    if (!(dn && up)) {
      let lift = L * 0.12 * hi;
      for (let i = 1; i < 18; i++) {
        const t = i / 18,
          x = mix(s.x, e.x, t),
          z = mix(s.z, e.z, t),
          y = mix(s.y, e.y, t);
        lift = Math.max(lift, (Math.max(ground(x, z), 0) + 13 * hi - y) / Math.max(Math.sin(t * Math.PI), 0.16));
      }
      if (ring && (nearU(s) || nearU(e))) {
        const A = (q) => Math.atan2(q.z - OLD.z, q.x - OLD.x),
          R = 46;
        let a0 = A(s),
          d = Math.atan2(Math.sin(A(e) - a0), Math.cos(A(e) - a0));
        const rs = Math.max(R, Math.hypot(s.x - OLD.x, s.z - OLD.z)),
          re = Math.max(R, Math.hypot(e.x - OLD.x, e.z - OLD.z)),
          both = nearU(s) && nearU(e);
        if (both)
          for (let i = 1; i < 6; i++) {
            const t = i / 6,
              w = a0 + d * t,
              q = mix(rs, re, t) + Math.sin(t * Math.PI) * 6;
            pts.push(V3(OLD.x + Math.cos(w) * q, mix(s.y, e.y, t) + Math.sin(t * Math.PI) * 5 * hi, OLD.z + Math.sin(w) * q));
          }
        else {
          const S = nearU(s),
            n = S ? s : e,
            f = S ? e : s,
            an = A(n),
            df = Math.atan2(Math.sin(A(f) - an), Math.cos(A(f) - an)),
            mid = [];
          for (const t of [0.35, 0.7]) mid.push(V3(OLD.x + Math.cos(an + df * t) * 58, n.y + 10 * hi, OLD.z + Math.sin(an + df * t) * 58));
          const l = mid[1];
          const far = [];
          for (let i = 1; i < 6; i++) {
            const t = i / 6;
            far.push(
              V3(
                mix(l.x, f.x, t),
                Math.max(mix(l.y, f.y, t) + Math.sin(t * Math.PI) * Math.min(lift, 190), Math.max(ground(mix(l.x, f.x, t), mix(l.z, f.z, t)), 0) + 10),
                mix(l.z, f.z, t),
              ),
            );
          }
          pts.push(...(S ? [...mid, ...far] : [...far.reverse(), ...mid.reverse()]));
        }
      } else if (L > 12)
        for (let i = 1; i < 8; i++) {
          const t = i / 8;
          pts.push(V3(mix(s.x, e.x, t), mix(s.y, e.y, t) + Math.sin(t * Math.PI) * Math.min(lift, 230), mix(s.z, e.z, t)));
        }
      if (e !== b) pts.push(e.clone());
    }
    pts.push(b.clone());
    const c = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    c.arcLengthDivisions = 160;
    const h = fouls(c, skipU, up || dn);
    if (h < bestH) {
      bestH = h;
      bestC = c;
    }
    if (!h || (up && dn)) break;
  }
  return bestC;
}
// round the old man's island people pass in front of him, never through him
const nearOld = (p) => Math.hypot(p.x - OLD.x, p.z - OLD.z) < 230;
function round(a, b) {
  const c = Math.cos(OLD.yaw),
    s = Math.sin(OLD.yaw),
    loc = (p) => {
      const x = p.x - OLD.x,
        z = p.z - OLD.z;
      return [x * c - z * s, p.y - OLD.y, x * s + z * c];
    },
    A = loc(a),
    E = loc(b),
    d = Math.hypot(A[0] - E[0], A[2] - E[2]),
    pts = [a.clone()];
  if (d > 26) {
    const out = Math.max(A[2], E[2], 0) + Math.min(46, d * 0.42);
    for (const t of [0.3, 0.7]) {
      const x = mix(A[0], E[0], t),
        z = Math.max(mix(A[2], E[2], t), mix(mix(A[2], E[2], t), out, 0.8)),
        p = oldAt(x, 0, z);
      p.y = Math.max(mix(a.y, b.y, t) + Math.min(9, d * 0.09), ground(p.x, p.z) + 5);
      pts.push(p);
    }
  }
  pts.push(b.clone());
  const q = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  q.arcLengthDivisions = 160;
  // over the roof of the reading room, if it is in the way: up, across, and down again
  const roof = (k) => k.getPoints(60).some((p) => { const l = loc(p); return Math.abs(l[0] + 34) < 17 && l[2] > 36 && l[2] < 60 && l[1] < 14; });
  if (pts.length > 2 && roof(q)) {
    const top = OLD.y + 25,
      up = (p, k) => {
        const l = loc(p);
        return l[1] > 22 ? null : oldAt(l[0] + (l[0] - -34) * 0.12, Math.max(l[1] + 13, 17), l[2] + k);
      },
      m = pts.slice(1, -1).map((p) => p.setY(Math.max(p.y, top)));
    const n = new THREE.CatmullRomCurve3([a.clone(), up(a, A[2] > 58 ? 6 : -3), ...m, up(b, E[2] > 58 ? 6 : -3), b.clone()].filter(Boolean), false, "centripetal");
    n.arcLengthDivisions = 200;
    return n;
  }
  return q;
}
export function go(to, piece, then) {
  leave(true);
  const a = me.p.clone(),
    b = to.p,
    D = a.distanceTo(b),
    near_ = nearOld(a) && nearOld(b),
    c = near_ ? round(a, b) : route(a, b, piece),
    len = c.getLength(),
    L = Math.hypot(b.x - a.x, b.z - a.z);
  let y0 = me.yaw,
    y1 = to.yaw;
  const w = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  const hx = Math.atan2(-(b.x - a.x), -(b.z - a.z));
  trip = {
    c,
    t: 0,
    T: len < 1 ? 0.35 : clamp(1.15 + Math.sqrt(len) * 0.155, 1.3, 6.4),
    y0,
    yh: y0 + w(hx - y0),
    y1: 0,
    p0: me.pitch,
    p1: to.pitch,
    far: L > 60 && !near_,
    piece,
    then,
    mood: to.mood,
  };
  trip.y1 = trip.yh + w(y1 - trip.yh);
  if (!trip.far) trip.y1 = y0 + w(y1 - y0);
  const m = to.mood || (piece?.r && REG[piece.r][4]);
  if (m) setMood(m);
  me.v.set(0, 0, 0);
  pendY = pendP = vyaw = 0;
  snd.level("rush", 0.12);
  $("#hint").classList.remove("on");
  $("#where").classList.remove("on");
  big = null;
}
function travel(dt) {
  const r = trip;
  r.t = Math.min(1, r.t + dt / r.T);
  const t = r.t,
    a_ = 0.3,
    b_ = 0.38,
    v_ = 1 / (1 - (a_ + b_) / 2),
    I_ = (x, w) => w * (x * x * x - (x * x * x * x) / 2),
    k = t < a_ ? v_ * I_(t / a_, a_) : t > 1 - b_ ? 1 - v_ * I_((1 - t) / b_, b_) : v_ * (t - a_ / 2);
  r.c.getPointAt(clamp(k), me.p);
  if (Math.hypot(me.p.x, me.p.z) > 27 && me.p.y > ground(me.p.x, me.p.z) - 1) {
    const g = Math.max(ground(me.p.x, me.p.z), 0) + 2,
      e = me.p.y - g;
    if (e < 6) me.p.y = mix(g + 6 * Math.exp((e - 6) / 6), me.p.y, ss(0.86, 1, t));
  }
  if (r.far) {
    const a = ss(0, 0.28, t),
      b = ss(0.5, 0.97, t);
    me.yaw = mix(mix(r.y0, r.yh, a), r.y1, b);
    me.pitch = mix(mix(r.p0, -0.13, a), r.p1, b);
  } else {
    me.yaw = mix(r.y0, r.y1, k);
    me.pitch = mix(r.p0, r.p1, k);
  }
  if (t >= 1) {
    const q = r;
    trip = null;
    snd.level("rush", 0);
    if (q.piece) arrive(q.piece);
    q.then?.();
  }
}
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
// lays a flat box exactly over the board, whatever angle it is seen from
function layPage() {
  const q = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ].map(([a, b]) => {
    const v = new THREE.Vector3(at.at[0] + (Math.cos(at.yaw) * a * at.w) / 2, at.at[1] + (b * at.h) / 2, at.at[2] - (Math.sin(at.yaw) * a * at.w) / 2).project(cam);
    return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
  });
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q,
    w = Math.round(Math.hypot(x1 - x0, y1 - y0)),
    h = Math.round((w * at.h) / at.w),
    dx1 = x1 - x2,
    dx2 = x3 - x2,
    dx3 = x0 - x1 + x2 - x3,
    dy1 = y1 - y2,
    dy2 = y3 - y2,
    dy3 = y0 - y1 + y2 - y3,
    k = dx1 * dy2 - dx2 * dy1,
    g = (dx3 * dy2 - dx2 * dy3) / k,
    l = (dx1 * dy3 - dx3 * dy1) / k,
    m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + l * x3) / h, (y3 - y0 + l * y3) / h, 0, l / h, 0, 0, 1, 0, x0, y0, 0, 1];
  Object.assign($("#page").style, { width: w + "px", height: h + "px", transform: `matrix3d(${m.map((v) => +v.toFixed(9)).join()})` });
}
const home = () => location.pathname + location.search;
function arrive(p) {
  at = p;
  if (!p.view) {
    me.seen.add(p.n);
    store.set("seen", [...me.seen]);
  }
  $("#bar b").textContent = p.t;
  $("#bar p").textContent = p.l;
  $("#play").textContent = p.v;
  $("#play").setAttribute("aria-label", `${p.v} ${p.t}`);
  $("#bar").classList.add("on");
  document.body.classList.add("reading");
  document.body.classList.toggle("spot", !!p.view);
  if (p.view) {
    if (p.dial != null) U.tune(p.dial);
    snd.note(392, 0.05, 1.8);
    snd.note(587, 0.04, 2.2);
    return;
  }
  cam.position.copy(me.p);
  cam.rotation.set(me.pitch, me.yaw, 0);
  cam.updateMatrixWorld();
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  layPage();
  const im = new Image();
  im.src = `p/${p.n}.webp`;
  im.alt = "";
  const pic = $("#pic");
  pic.replaceChildren(im);
  $("#page").classList.add("on");
  if (!reduced.matches && !navigator.connection?.saveData) {
    const v = el("video");
    v.muted = v.loop = v.playsInline = v.autoplay = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.onplaying = () => v.classList.add("on");
    v.src = `c/${p.id}.mp4`;
    pic.append(v);
    v.play()?.catch(() => {});
  }
  snd.note(392, 0.05, 1.8);
  snd.note(587, 0.04, 2.2);
  mark();
  if (!still) history.replaceState(null, "", "#" + p.id);
}
export function leave(quiet) {
  if (!at) return;
  at = null;
  $("#page").classList.remove("on");
  setTimeout(() => {
    if (!at) $("#pic").replaceChildren();
  }, 300);
  $("#bar").classList.remove("on");
  document.body.classList.remove("reading", "spot");
  if (!still) history.replaceState(null, "", home());
}
let game = null,
  lost = false;
const TITLE = document.title;
export function play(back) {
  if (!at || game) return;
  if (at.url) return void open(at.url, "_blank", "noopener");
  const p = at,
    f = el("iframe"),
    hold = $("#hold");
  f.allow = "autoplay; fullscreen; gamepad; accelerometer; gyroscope; clipboard-write";
  f.title = p.t;
  f.onload = () => {
    f.classList.add("on");
    try {
      f.contentWindow.focus();
      // Escape leaves, except in the games that use it themselves
      if (!ESC.includes(p.id)) f.contentWindow.addEventListener("keydown", (e) => e.key === "Escape" && !e.defaultPrevented && home_());
    } catch {}
  };
  f.src = p.id + "/app.html";
  hold.style.backgroundImage = `url(m/${p.id}.webp)`;
  hold.replaceChildren(el("i"), f);
  $("#game b").textContent = document.title = p.t;
  document.body.classList.add("playing");
  game = { p, f };
  keys.clear();
  snd.rest();
  $("#pic video")?.pause();
  if (!back) history.pushState({ play: p.id }, "");
  // the world lets go of its big pictures while nobody is looking at it
  setTimeout(() => {
    if (!game) return;
    gl.setSize(2, 2, false);
    P.rest();
    vw = 0;
  }, 600);
}
export function quit() {
  if (!game) return;
  const id = game.p.id;
  game.f.remove();
  game = null;
  document.title = TITLE;
  if (lost) {
    location.replace(home() + "#" + id);
    location.reload();
    return;
  }
  vw = 0;
  size();
  document.body.classList.remove("playing");
  setTimeout(() => {
    if (!game) $("#hold").replaceChildren();
  }, 400);
  snd.wake();
  $("#pic video")
    ?.play()
    ?.catch(() => {});
  $("#play").focus({ preventScroll: true });
}
const home_ = () => {
  quit();
  if (history.state?.play) history.back();
};
$("#home").onclick = home_;
$("#play").onclick = () => play();
$("#page").onclick = () => play();
addEventListener("popstate", () => {
  if (game) quit();
  else if (at && history.state?.play === at.id) play(true);
});
gl.domElement.addEventListener("webglcontextlost", () => {
  lost = true;
  if (!game && Date.now() - (store.get("again") || 0) > 6e4) {
    store.set("again", Date.now());
    location.reload();
  }
});
document.addEventListener("visibilitychange", () => (document.hidden ? snd.rest() : game || snd.wake()));
const ESC = ["approve", "drowned-moons", "inbox", "last-crumb", "moonwader", "one-more-run", "stillwater-vigil", "ship-it", "subway-mech", "the-judge"];
export const visit = (p) => go(p.view ? p.view() : viewOf(p), p);
const next = (d) => {
  const c = at || trip?.piece || near[0]?.p || LIST[0];
  if (c.view) return visit(spots[(spots.indexOf(c) + d + spots.length) % spots.length]);
  visit(LIST[(LIST.indexOf(c) + d + LIST.length) % LIST.length]);
};
const tallA = innerWidth < innerHeight;
const PLACES = {
  hills: [-118, 96, -236, 0.62, 0.02],
  frontier: tallA ? [17, 58, -566, -0.176, -0.02] : [21, 56, -582, -0.16, 0],
  talks: [298, 48, -352, -0.72, -0.08],
  arcade: [262, 19, -118, -1.571, 0.03],
  giants: tallA ? [-176, 84, 150, 2.56, -0.02] : [-182, 72, 168, 2.55, 0.02],
  valley: [552, 27, -4, -1.571, -0.16],
  light: [212, 52, 500, -2.4, 0.03],
  lake: [6, 27, -44, 0.02, -0.06],
  meadow: tallA ? [-6, 34, 96, 0.02, -0.06] : [6, 34, 84, 0.19, -0.08],
};
export const place = (r) => {
  if (r === "old") return go({ ...from(whole()), mood: REG.old[4] }, null, () => arrived(r));
  const [x, y, z, yaw, pitch] = PLACES[r];
  go({ p: new THREE.Vector3(x, y, z), yaw, pitch, mood: REG[r][4] }, null, () => arrived(r));
};
const st = $("#stage"),
  ray = new THREE.Raycaster();
function hitPiece(x, y) {
  ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), cam);
  let best = null,
    bd2 = 1e9;
  const o = ray.ray.origin,
    d = ray.ray.direction;
  for (const p of PIECES) {
    const n = [Math.sin(p.yaw), 0, Math.cos(p.yaw)],
      dn = d.x * n[0] + d.z * n[2];
    const to = [p.at[0] - o.x, p.at[1] - o.y, p.at[2] - o.z];
    if (Math.abs(dn) < 1e-4) continue;
    const t = (to[0] * n[0] + to[2] * n[2]) / dn;
    if (t < 0 || t > bd2) continue;
    const u = (o.x + d.x * t - p.at[0]) * n[2] - (o.z + d.z * t - p.at[2]) * n[0],
      v = o.y + d.y * t - p.at[1],
      pad = Math.max(0.6, t * (phone ? 0.022 : 0.008));
    if (Math.abs(u) > p.w / 2 + pad || Math.abs(v) > p.h / 2 + pad) continue;
    if ((p.r === "dark") !== !!under && (p.r !== "dark" || t > 90)) continue;
    let ok = true;
    for (let i = 1; i < 26 && ok; i++) {
      const k = (t * i) / 26.5,
        X = o.x + d.x * k,
        Z = o.z + d.z * k,
        Y = o.y + d.y * k;
      if (Math.hypot(X, Z) > 26 && Y > 0 && ground(X, Z) > Y + 1.2) ok = false;
    }
    if (ok) {
      best = p;
      bd2 = t;
    }
  }
  return best;
}
function hitSpark(x, y) {
  let b = null,
    bd2 = phone ? 34 : 22;
  const v = new THREE.Vector3();
  for (const s of B.SPARKS) {
    const D = Math.hypot(s.x - cam.position.x, s.y - cam.position.y, s.z - cam.position.z);
    if (D > (s.k[0] === "A" && s.k[2] === "s" ? 420 : 85)) continue;
    v.set(s.x, s.y, s.z).project(cam);
    if (v.z > 1) continue;
    const d = Math.hypot(((v.x + 1) / 2) * innerWidth - x, ((1 - v.y) / 2) * innerHeight - y);
    if (d < bd2) {
      bd2 = d;
      b = s;
    }
  }
  return b;
}
st.addEventListener("pointerdown", (e) => {
  if (!ready) return;
  snd.start();
  snd.set(sound);
  const half = phone && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.5;
  if (half && stick.id === null) {
    stick.id = e.pointerId;
    stick.ox = e.clientX;
    stick.oy = e.clientY;
    const s = $("#stick").style;
    s.left = e.clientX - 55 + "px";
    s.top = e.clientY - 55 + "px";
  } else if (look.id === null) {
    Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
  }
  try {
    st.setPointerCapture(e.pointerId);
  } catch {}
});
st.addEventListener("pointermove", (e) => {
  if (e.pointerId === stick.id) {
    const x = (e.clientX - stick.ox) / 46,
      y = (e.clientY - stick.oy) / 46,
      l = Math.hypot(x, y);
    if (l > 0.18) $("#stick").classList.add("on");
    const k = l > 1 ? 1 / l : 1;
    stick.x = l > 0.18 ? x * k : 0;
    stick.y = l > 0.18 ? y * k : 0;
    $("#stick i").style.transform = `translate(${x * k * 36}px,${y * k * 36}px)`;
    if (l > 0.3) moved = true;
  } else if (e.pointerId === look.id) {
    const dx = e.clientX - look.x,
      dy = e.clientY - look.y;
    look.x = e.clientX;
    look.y = e.clientY;
    if (trip) return;
    if (Math.hypot(look.x - look.sx, look.y - look.sy) > 7 && at) leave();
    if (!at) {
      const k = ((cam.fov * Math.PI) / 180 / innerHeight) * (phone ? 1.5 : 1.7),
        nw = performance.now(),
        g = Math.max(8, nw - (look.last || 0));
      look.last = nw;
      pendY += dx * k;
      pendP += dy * k;
      velY = velY * 0.6 + ((dx * k) / g) * 400;
      velP = velP * 0.6 + ((dy * k) / g) * 400;
    }
  } else if (!phone) {
    hov = [e.clientX, e.clientY];
  }
});
const upH = (e) => {
  const quick = (p) => Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 9;
  if (e.pointerId === stick.id) {
    const tap = quick([stick.ox, stick.oy]);
    stick.id = null;
    stick.x = stick.y = 0;
    $("#stick").classList.remove("on");
    $("#stick i").style.transform = "";
    if (tap) poke(e.clientX, e.clientY);
  } else if (e.pointerId === look.id) {
    look.id = null;
    if (performance.now() - (look.last || 0) < 60) {
      pendY += clamp(velY * 0.16, -0.8, 0.8);
      pendP += clamp(velP * 0.1, -0.3, 0.3);
    }
    velY = velP = 0;
    if (quick([look.sx, look.sy]) && performance.now() - look.t < 450) poke(e.clientX, e.clientY);
  }
};
st.addEventListener("pointerup", upH);
st.addEventListener("pointercancel", (e) => {
  if (e.pointerId === stick.id) {
    stick.id = null;
    stick.x = stick.y = 0;
    $("#stick").classList.remove("on");
  }
  if (e.pointerId === look.id) look.id = null;
});
function poke(x, y) {
  if (at?.view) {
    const h = tapOld(x, y),
      o = spots.find((q) => q.id === (h === "radio" && at.dial != null ? at.id : h));
    if (o) return o === at ? play() : visit(o);
  }
  if (at) {
    leave();
    return;
  }
  if (trip) return;
  const nm = hitName(x, y);
  if (nm) return nm.b.click();
  const o = tapOld(x, y);
  if (o) return touchOld(o);
  const s = hitSpark(x, y),
    p = hitPiece(x, y);
  if (p) visit(p);
}
/* ---- the old man's island: fetched once everything else is up */
let U = null,
  spots = [],
  rail = null;
const farOld = () => Math.hypot(me.p.x - OLD.x, me.p.z - OLD.z);
const whole = () => {
  // all of him, with the workshop beside him
  const t = Math.tan((cam.fov * Math.PI) / 360),
    d = Math.max(84 / t, 68 / (t * cam.aspect));
  return { d: d * 1.03, x: 5, y: 53, h: 16 };
};
const bust = () => {
  const t = Math.tan((cam.fov * Math.PI) / 360),
    d = Math.max(51 / t, 49 / (t * cam.aspect));
  return { d, x: 0, y: 102, h: 4 };
};
const oldAt = (x, y, z) => {
  const c = Math.cos(OLD.yaw),
    s = Math.sin(OLD.yaw);
  return new THREE.Vector3(OLD.x + x * c + z * s, OLD.y + y, OLD.z - x * s + z * c);
};
const from = (f) => {
  const p = oldAt(f.x * 0.6 + 2, f.y + f.h, f.d),
    q = oldAt(f.x, f.y, 0),
    dx = q.x - p.x,
    dz = q.z - p.z;
  p.y = Math.max(p.y, ground(p.x, p.z) + 4);
  return { p, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(q.y - p.y, Math.hypot(dx, dz)) };
};
let bringing = null;
export function island() {
  return (bringing ??= (async () => {
    const [m, now] = await Promise.all([import("./ubik.js?v=ae89bce7"), fetch("now.json?d="+Math.floor(Date.now()/6e5)).then((r) => r.json())]);
    now.next = now.coming.find((q) => Date.now() < Date.parse(q.until)) || { ...now.shop, when: ["Dates and details inside"] };
    const a = await m.ubik({ snd, setMood, now, store });
    a.W = m.W;
    const spot = (id, k, q) => {
      const o = { id, ...k, at: q.at, yaw: q.yaw, w: q.w, h: q.h, view: () => viewOf(o) };
      return o;
    };
    const P = (o, x, y, z, w, h) => ({ at: o.at(x, y, z).toArray(), yaw: o.ry, w, h }),
      shop = { at: a.shopAt, ry: OLD.yaw + m.SHOP.yaw };
    spots = [
      spot("shop", now.shop, P(shop, 0, 10.5, 1, 41, 23)),
      spot("poster", now.next, P(shop, -14.4, 5.2, 0.7, 9, 8.6)),
      ...now.episodes.map((q, i) => spot(i ? "radio" + i : "radio", { ...q, v: "Listen", dial: i }, P(m.RADIO, 0, 8.6, 1, 30, 20))),
      ...now.essays.map((q, i) => spot("essay" + i, { ...q, v: "Read" }, P(m.ROOM, (i - 1) * 6.4, 3.7, 1.3, 8.4, 8))),
    ];
    U = a;
    if (!still && gl.compileAsync)
      try {
        await Promise.all([gl.compileAsync(scene, cam), gl.compileAsync(shadowScene, cam)]);
      } catch {}
    return a;
  })().catch((e) => {
    bringing = null;
    throw e;
  }));
}
function tapOld(x, y) {
  if (!U || farOld() > 420) return null;
  ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), cam);
  return U.hit(ray.ray.origin, ray.ray.direction);
}
const say = (t, ms = 6e3) => {
  const h = $("#hint");
  h.textContent = t;
  h.classList.add("on");
  clearTimeout(say.t);
  say.t = setTimeout(() => h.classList.remove("on"), ms);
};
function touchOld(o) {
  const st = U.S.state;
  if (o === "can") {
    if (st === 2) return U.greet(T);
    if (st === 0) {
      const v = from(whole()),
        start_ = () => {
          whereR = "old";
          whereD = farOld() + 60;
          if (U.wake()) rail = { k: 0, t: 0 };
        };
      if (me.p.distanceTo(v.p) < 14) {
        $("#hint").classList.remove("on");
        $("#where").classList.remove("on");
        start_();
      } else go(v, null, start_);
    }
    return;
  }
  if (st === 1) return;
  if (o === "man") {
    if (st === 2) return U.greet(T);
    if (farOld() > 200) return place("old");
    return say("He's fast asleep. There's a can by his door.");
  }
  if (st === 0) return say(`${o === "shop" || o === "poster" ? "The workshop's shut" : o === "radio" ? "The radio's off" : "The lights are off"} while he's asleep.`);
  if (o === "room") o = "essay1";
  visit(spots.find((q) => q.id === o));
}
// while he wakes, the view drifts in for his face and out again for the lights. Any touch hands it back
function drift(dt) {
  const t = U.S.t,
    a = from(whole()),
    b = from(bust()),
    k = ss(6.2, 8.2, t) * (1 - ss(12.5, 14.6, t));
  const p = a.p.clone().lerp(b.p, k);
  const e = 1 - Math.exp(-dt * 5);
  me.p.lerp(p, e);
  me.yaw += Math.atan2(Math.sin(mix(a.yaw, b.yaw, k) - me.yaw), Math.cos(mix(a.yaw, b.yaw, k) - me.yaw)) * e;
  me.pitch += (mix(a.pitch, b.pitch, k) - me.pitch) * e;
  if (U.S.state === 2) {
    rail = null;
    say("The workshop's open. Have a look inside.");
  }
}
let hov = null;
st.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (at) leave();
    if (trip) return;
    me.v.addScaledVector(dirOf(me.yaw, me.pitch), -Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) * 0.32);
    moved = true;
  },
  { passive: false },
);
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if ($("#list").classList.contains("on")) {
    if (k === "escape" || k === "m") list(false);
    return;
  }
  if (game) return k === "escape" && home_();
  if (k === "escape") return leave();
  if (at && k === "enter" && !e.target.closest?.("button,a")) return play();
  if (k === "m") {
    leave();
    return list(true);
  }
  if (at && (k === "arrowright" || k === "n")) return next(1);
  if (at && k === "arrowleft") return next(-1);
  if (e.target.closest?.("button,a,input") && (k === " " || k === "enter")) return;
  if (["w", "a", "s", "d", "q", "e", "c", " ", "shift", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
    e.preventDefault();
    keys.add(k);
    snd.start();
    snd.set(sound);
  }
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());
let near = [];
const tags = $("#tags"),
  NAMES = [];
for (const r in REG) {
  const b = el("button", "rt", REG[r][0]);
  b.onclick = () => {
    place(r);
  };
  tags.append(b);
  NAMES.push({ b, r, x: REG[r][1], y: REG[r][2], z: REG[r][3], on: false, hw: 0, X: 0, Y: 0 });
}
for (let i = 0; i < 0; i++) {
  const b = el("button", "pt");
  b.tabIndex = -1;
  tags.append(b);
  const k = { b, p: null, x: 0, y: 0, z: 0, on: false, hw: 0, X: 0, Y: 0 };
  NAMES.push(k);
  b.onclick = () => k.p && visit(k.p);
}
const V = new THREE.Vector3(),
  PT = NAMES.filter((k) => !k.r);
let tagT = 0,
  hn = "";
const locate = (k) => {
  V.set(k.x, k.y, k.z).applyMatrix4(cam.matrixWorldInverse);
  if (V.z > -1) return (k.ok = false);
  const d = -V.z;
  V.applyMatrix4(cam.projectionMatrix);
  k.X = ((V.x + 1) / 2) * innerWidth;
  k.Y = ((1 - V.y) / 2) * innerHeight + (k.r ? 0 : 26);
  k.d = d;
  return (k.ok = true);
};
const flag = (k, on) => {
  if (k.on !== on) {
    k.on = on;
    k.b.style.opacity = on ? 1 : 0;
    k.b.tabIndex = on && k.r ? 0 : -1;
  }
};
const covered = (k) =>
  [0, -k.hw, k.hw].some((o) =>
    [2, -12].some((q) => {
      const p = hitPiece(k.X + o, k.Y + q);
      return p && Math.hypot(p.at[0] - me.p.x, p.at[2] - me.p.z) < k.d;
    }),
  );
function choose() {
  if (mood() !== hn) {
    hn = mood();
    $("#sky").innerHTML = svg(SKYI[hn]);
    $("#sky").setAttribute("aria-label", HN[hn] + ". Change the time of day");
  }
  whereabouts();
  const W = innerWidth,
    H = innerHeight,
    busy = at || trip || rail || !ready;
  near = PIECES.map((p) => {
    const dx = me.p.x - p.at[0],
      dy = me.p.y - p.at[1],
      dz = me.p.z - p.at[2];
    return { p, d: Math.hypot(dx, dy, dz), f: dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) };
  })
    .filter((k) => k.f > 0 && k.d < (phone ? 80 : 110) && (k.p.r === "dark" ? under || (k.d < 60 && Math.hypot(me.p.x, me.p.z) < 40) : !under))
    .sort((a, b) => a.d - b.d);
  const want = near.slice(0, PT.length).map((k) => k.p);
  for (const k of PT)
    if (k.p && !want.includes(k.p)) {
      flag(k, false);
      if (!k.gone) k.gone = 1;
      else {
        k.p = null;
        k.gone = 0;
      }
    } else k.gone = 0;
  for (const p of want) {
    if (PT.some((k2) => k2.p === p)) continue;
    const k = PT.find((k2) => !k2.p);
    if (!k) break;
    k.p = p;
    k.b.textContent = p.t;
    k.hw = 0;
    k.x = p.at[0];
    k.y = p.at[1] - p.h / 2 - 0.5;
    k.z = p.at[2];
  }
  const used = [],
    room = (k, m) => !used.some((u) => Math.abs(u.X - k.X) < u.hw + k.hw + m && Math.abs(u.Y - k.Y) < 20 + m);
  const cand = NAMES.filter((k) => {
    if (busy || (!k.r && (!k.p || k.gone)) || !locate(k)) return false;
    if (!k.hw) k.hw = k.b.offsetWidth / 2 + 4;
    const D = Math.hypot(k.x - me.p.x, k.z - me.p.z);
    if (big && performance.now() < big.end) {
      if (k.r && REG[k.r][0] === big.s) return false;
      if (k.X + k.hw > big.l && k.X - k.hw < big.r && k.Y > big.t && k.Y - 36 < big.b) return false;
    }
    if (k.r && k.r === whereR && Math.hypot(me.p.x - REG[k.r][1], me.p.z - REG[k.r][3]) < whereD) return false;
    if (k.r === "meadow" || k.r === "lake") {
      if (under || D < 260) return false;
    } else if (k.r === "dark") {
      if (under || D < 30 || D > 200) return false;
    } else if (k.r && (under || D < 170 || P.kind === 1)) return false;
    if (k.r && covered(k)) return false;
    return k.X > k.hw + 6 && k.X < W - k.hw - 6 && k.Y > 76 && k.Y < H - 40;
  }).sort((a, b) => (b.on - a.on) * 1e4 + (a.r ? a.d : a.d + 2e3) - (b.r ? b.d : b.d + 2e3));
  const show = new Set();
  for (const k of cand)
    if (used.length < (phone ? 5 : 11) && room(k, k.on ? 2 : 14)) {
      used.push(k);
      show.add(k);
    }
  for (const k of NAMES) flag(k, show.has(k));
}
function words(dt = 1) {
  if ((tagT -= dt) <= 0 || ((at || trip) && NAMES.some((k) => k.on))) {
    tagT = 0.25;
    choose();
  }
  for (const k of NAMES)
    if ((k.on || k.fade > 0) && locate(k)) {
      k.fade = k.on ? 0.4 : k.fade - dt;
      k.b.style.transform = `translate3d(${k.X.toFixed(1)}px,${k.Y.toFixed(1)}px,0) translate(-50%,-100%)`;
    }
  if (!phone) st.style.cursor = !(at || trip) && hov && (hitPiece(...hov) || (U && !(U.S.state === 1) && tapOld(...hov))) ? "pointer" : look.id !== null ? "grabbing" : "grab";
}
const hitName = (x, y) => NAMES.find((k) => k.on && Math.abs(x - k.X) < k.hw + 6 && y < k.Y + 8 && y > k.Y - 34);
const MX = (x) => (x + 800) / 15.6 + "%",
  MZ = (z) => (z + 780) / 15.1 + "%",
  NAMEAT = {
    meadow: [0, 62],
    lake: [30, -188],
    giants: [-318, 392],
    hills: [-300, -430],
    frontier: [50, -590],
    talks: [372, -500],
    arcade: [340, -8],
    valley: [515, 78],
    light: [292, 672],
  },
  rows = new Map(),
  dots = new Map(),
  secs = {},
  lit = {};
export function list(on) {
  $("#list").classList.toggle("on", on);
  document.body.classList.toggle("mapping", on);
  if (!on) return;
  mark();
  const y = $("#you");
  y.style.left = MX(me.p.x);
  y.style.top = MZ(me.p.z);
  y.style.transform = `rotate(${-me.yaw}rad)`;
  let r = null,
    d = 1e9;
  for (const p of PIECES) {
    const q = Math.hypot(p.at[0] - me.p.x, p.at[2] - me.p.z);
    if (q < d) {
      d = q;
      r = p.r;
    }
  }
  light1(r);
  requestAnimationFrame(() => {
    $("#rows").scrollTop = secs[r].offsetTop - $("#rows").offsetTop;
    $("#shut").focus({ preventScroll: true });
  });
}
const light1 = (r) => {
  for (const k in lit) lit[k].classList.toggle("on", k === r);
};
for (const p of PIECES) {
  const i = el("i");
  i.style.left = MX(p.at[0]);
  i.style.top = MZ(p.at[2]);
  $("#land").prepend(i);
  dots.set(p, i);
}
for (const r of ORDER) {
  const b = el("button", "", REG[r][0]);
  b.style.left = MX(NAMEAT[r][0]);
  b.style.top = MZ(NAMEAT[r][1]);
  b.onclick = () => {
    light1(r);
    $("#rows").scrollTo({ top: secs[r].offsetTop - $("#rows").offsetTop, behavior: "smooth" });
    hold = performance.now() + 900;
  };
  $("#land").append(b);
  lit[r] = b;
  const s = el("section"),
    h = el("h3", "", REG[r][0]),
    g = el("button", "go", "Go there"),
    w = el("div", "g");
  g.setAttribute("aria-label", "Go to " + REG[r][0].toLowerCase());
  g.onclick = () => {
    list(false);
    place(r);
  };
  h.append(g);
  s.append(h, w);
  secs[r] = s;
  const own = PIECES.filter((p) => p.r === r);
  for (const p of own) {
    const wide = own.length % 2 && p === own[0],
      k = el("button", wide ? "row wide" : "row"),
      i = el("span"),
      [u, v, a, c] = p.uv;
    if (wide) {
      i.style.background = `url(p/${p.n}.webp) center/cover`;
    } else i.style.backgroundPosition = `${(u / (1 - a)) * 100}% ${((1 - v - c) / (1 - c)) * 100}%`;
    k.append(i, p.t);
    k.onclick = () => {
      list(false);
      visit(p);
    };
    const d = dots.get(p);
    k.onpointerenter = k.onfocus = () => d.classList.add("at");
    k.onpointerleave = k.onblur = () => d.classList.remove("at");
    w.append(k);
    rows.set(p, k);
  }
  $("#rows").append(s);
}
let hold = 0;
$("#rows").addEventListener(
  "scroll",
  () => {
    if (performance.now() < hold) return;
    const t = $("#rows").getBoundingClientRect().top + 90;
    let c = ORDER[0];
    for (const r of ORDER) if (secs[r].getBoundingClientRect().top < t) c = r;
    light1(c);
  },
  { passive: true },
);
const mark = () => {
  for (const [p, d] of dots) d.classList.toggle("seen", me.seen.has(p.n));
};
let whereT = 0,
  whereR = null,
  whereD = 0,
  big = null;
function called(s, t = 2600) {
  const w = $("#where"),
    g = document.createRange();
  w.textContent = s;
  g.selectNodeContents(w);
  const q = g.getBoundingClientRect();
  big = { s, end: performance.now() + t + 1100, l: q.left - 14, r: q.right + 14, t: q.top - 6, b: q.bottom + 6 };
  tagT = 0;
  w.classList.add("on");
  clearTimeout(whereT);
  whereT = setTimeout(() => w.classList.remove("on"), t);
}
function arrived(r) {
  called(REG[r][0]);
  if (r === "old")
    island().then((u) => {
      clearTimeout(arrived.t);
      arrived.t = setTimeout(() => u.S.state === 0 && farOld() < 190 && !at && !trip && say("There's a can by his door."), 5200);
    }, () => {});
  whereR = r;
  whereD = Math.hypot(me.p.x - REG[r][1], me.p.z - REG[r][3]) + 60;
}
const RAD = { meadow: 85, lake: 75, giants: 190, hills: 190, frontier: 60, talks: 95, arcade: 85, valley: 60, light: 90, old: 150 };
function whereabouts() {
  if (at || trip || !ready) return;
  let c = null,
    b = 1;
  for (const r in RAD) {
    const q = Math.hypot(me.p.x - REG[r][1], me.p.z - REG[r][3]) / RAD[r];
    if (q < b) {
      b = q;
      c = r;
    }
  }
  if (c && c !== whereR) {
    if (whereR || moved) arrived(c);
    else whereR = c;
  }
}
$("#all").onclick = () => {
  leave();
  list(true);
};
$("#shut").onclick = () => list(false);
$("#back").onclick = () => {
  const p = at;
  leave();
  if (p) {
    const n = dirOf(p.yaw, 0);
    me.v.copy(n).multiplyScalar(-16);
  }
};
$("#nx").onclick = () => next(1);
$("#pv").onclick = () => next(-1);
const svg = (d) => `<svg viewBox="0 0 28 28" aria-hidden="true">${d}</svg>`,
  RAY = (n, a0, a1, r0, r1, y) =>
    Array.from({ length: n }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / (n - (a1 - a0 > 6 ? 0 : 1)),
        c = Math.cos(a),
        s = Math.sin(a);
      return `M${(14 + c * r0).toFixed(1)} ${(y - s * r0).toFixed(1)}L${(14 + c * r1).toFixed(1)} ${(y - s * r1).toFixed(1)}`;
    }).join(""),
  PI = Math.PI;
const SKYI = {
  day: `<circle cx="14" cy="14" r="5"/><path d="${RAY(8, 0, 2 * PI, 8.2, 10.8, 14)}"/>`,
  storm: `<path d="M8.500 19a5.500 5.500 0 0 1 11 0M4 19h20M8 23h12M14 10V6M11.800 8.200 14 6l2.200 2.200"/>`,
  gold: `<circle cx="14" cy="12.500" r="4.500"/><path d="${RAY(5, 0, PI, 7.6, 10, 12.5)}M4 22h20"/>`,
  eve: `<path d="M8.500 19a5.500 5.500 0 0 1 11 0M4 19h20M8 23h12M14 6v4M11.800 7.800 14 10l2.200-2.200"/>`,
  dusk: `<path d="M18.500 16.500a7 7 0 0 1-8-9.300 7.200 7.200 0 1 0 8 9.300zM4 24h20"/>`,
  night: `<path d="M22 16.500A8.600 8.600 0 0 1 11.500 6 8.600 8.600 0 1 0 22 16.500zM19.500 5.500v4M17.500 7.500h4"/>`,
};
let sound = store.get("sound") !== false;
const sb = () => {
  $("#snd").innerHTML = svg(
    `<path d="M5 11v6h4l6 4.500v-15L9 11z"/><path d="${sound ? "M18.500 10.500a5 5 0 0 1 0 7M21.300 7.700a9 9 0 0 1 0 12.600" : "M19 11l5.500 6M24.500 11 19 17"}"/>`,
  );
  $("#snd").setAttribute("aria-label", sound ? "Turn the sound off" : "Turn the sound on");
};
sb();
$("#snd").onclick = () => {
  sound = !sound;
  store.set("sound", sound);
  snd.start();
  snd.set(sound);
  sb();
};
var HR = ["gold", "eve", "dusk", "night", "storm", "day"],
  HN = { gold: "Late afternoon", eve: "Sunset", dusk: "Dusk", night: "Night", storm: "Morning", day: "Midday" };
$("#sky").onclick = () => {
  const n = HR[(HR.indexOf(mood()) + 1) % 6];
  setMood(n);
  choose();
  called(HN[n], 1500);
};
export function step(dt) {
  T += dt;
  if (trip) travel(dt);
  else if (rail && !keys.size && !stick.x && !stick.y && look.id === null) drift(dt);
  else if (!at) {
    if (rail && (keys.size || stick.x || stick.y || Math.hypot(look.x - look.sx, look.y - look.sy) > 7)) rail = null;
    fly(dt);
  }
  light(dt);
}
export function draw() {
  cam.position.copy(me.p);
  cam.rotation.set(me.pitch, me.yaw, 0);
  cam.updateMatrixWorld();
  G.uCam.value.copy(me.p);
  G.uT.value = T;
  const dk = cave(me.p.x, me.p.y - (Math.hypot(me.p.x, me.p.z) < 25.6 ? 1.5 : 0), me.p.z);
  under = dk ? 1 : 0;
  const inR = dk && Math.hypot(me.p.x, me.p.z) > 27;
  for (const f of ticks) f();
  const k0 = 0.14 + G.uNight.value * 1.5,
    LN = B.LAMPS.length;
  bi.fill(-1);
  bd.fill(1e9);
  for (let i = 0; i < LN; i++) {
    const l = B.LAMPS[i],
      d = Math.hypot(l[0] - me.p.x, l[1] - me.p.y, l[2] - me.p.z) - l[3] * 0.6;
    if (d >= bd[6]) continue;
    let j = 6;
    while (j > 0 && bd[j - 1] > d) {
      bd[j] = bd[j - 1];
      bi[j] = bi[j - 1];
      j--;
    }
    bd[j] = d;
    bi[j] = i;
  }
  for (let i = 0; i < 6; i++) {
    const l = B.LAMPS[Math.max(bi[i], 0)],
      k = bi[i] < 0 ? 0 : l[5] * (l[1] < 21 && Math.hypot(l[0], l[2]) < 30 ? 1.4 : k0) * ss(0, 9, bd[6] - bd[i]);
    G.uLp.value[i].set(l[0], l[1], l[2], l[3]);
    G.uLc.value[i].set(l[4].r * k, l[4].g * k, l[4].b * k);
  }
  const ex = 92 - Math.abs(me.p.x - 362),
    ez = 36 - Math.abs(me.p.z + 118),
    kT = ss(0, 12, Math.min(ex, ez)) * ss(60, 46, me.p.y) * ss(8.7, 9.4, me.p.y),
    kL = ss(158, 126, Math.hypot((me.p.x - 26) / 1.2, me.p.z + 96)) * ss(78, 62, me.p.y) * ss(17.1, 17.6, me.p.y),
    kS = lite ? 0 : ss(190, 150, me.p.y) * ss(0.1, 0.8, me.p.y),
    wk = kT > 0 ? 1 : kL > 0 ? 2 : 0;
  mirK += ((wk === P.kind && !inR && !(trip && lite) ? [kS, kT, kL][wk] : 0) - mirK) * 0.2;
  if (wk !== P.kind && mirK < 0.02) {
    P.kind = wk;
  }
  P.street = street;
  P.plane = [0, 8.6, 17][P.kind];
  P.mir = noMir ? 0 : mirK;
  const nr_ = dk ? 0.12 : 0.4;
  if (cam.near !== nr_) {
    cam.near = nr_;
    cam.updateProjectionMatrix();
  }
  P.draw(cam, T);
}
let mirK = 0,
  noMir = false;
const bi = new Int16Array(7),
  bd = new Float32Array(7);
let last = 0,
  avg = 1 / 60,
  slow = 0,
  fr_ = 0,
  drops = 0,
  FT = null;
const frozen = () => !!game;
export function frame(now) {
  let d = (now - last) / 1e3;
  last = now;
  if (document.hidden) return;
  if (!(d > 0) || d > 0.5) d = avg;
  d = clamp(d, 0.004, 0.07);
  avg += (d - avg) * 0.12;
  if (frozen()) return;
  const dt = Math.abs(d - avg) < 0.007 ? avg : d;
  step(dt);
  draw();
  words(dt);
  fr_++;
  if (d > 0.046) slow++;
  if (fr_ > 90) {
    if (slow > 60 && drops < 4) {
      drops++;
      if (P.scale > LOW + 0.02) P.scale = Math.max(LOW, P.scale * 0.82);
      else {
        noMir = true;
        FT?.density(0.5);
      }
    }
    fr_ = slow = 0;
  }
  if (now - sndT > 140) {
    sndT = now;
    sounds();
  }
}
let sndT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  frame(now);
}
async function tune(say) {
  const g = gl.getContext(),
    px = new Uint8Array(4),
    keep = [me.p.clone(), me.yaw, me.pitch],
    run = (n) => {
      const t = performance.now();
      for (let i2 = 0; i2 < n; i2++) draw();
      g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
      return (performance.now() - t) / n;
    },
    ks = Object.keys(PLACES),
    s0 = P.scale;
  P.scale = 0.3;
  const t0 = performance.now();
  let i = 0;
  for (const r of ks) {
    if (performance.now() - t0 > 4e3) break;
    const [x, y, z, a, b] = PLACES[r];
    me.p.set(x, y, z);
    me.yaw = a;
    me.pitch = b;
    run(1);
    say(++i / ks.length);
    await new Promise((r2) => setTimeout(r2));
  }
  me.p.copy(keep[0]);
  me.yaw = keep[1];
  me.pitch = keep[2];
  P.scale = s0;
  P.fresh = 1;
  if (run(1) > 400) {
    P.scale = LOW;
    noMir = true;
    FT?.density(0.45);
    window.tuned = { ms: "very slow", scale: LOW };
    return;
  }
  run(2);
  let ms = Math.min(run(4), run(4));
  const goal = lite ? 13 : 12;
  if (ms < goal * 0.55 && s0 < 1) {
    P.scale = Math.min(1, s0 * 1.25);
    run(2);
    ms = run(4);
    if (ms > goal) P.scale = s0;
  } else if (ms > goal) {
    P.scale = Math.max(LOW, s0 * Math.sqrt(goal / ms));
    run(2);
    ms = run(4);
    if (ms > goal * 1.5) {
      noMir = true;
      FT?.density(ms > goal * 3 ? 0.45 : 0.7);
    }
  }
  window.tuned = { ms, scale: P.scale };
  P.fresh = 1;
}
function sounds() {
  const w = me.p.y > 0 ? Math.max(0, 1 - Math.max(0, me.p.y - Math.max(0, ground(me.p.x, me.p.z))) / 60) : 0,
    sd = clamp(1 - ground(me.p.x, me.p.z) / 14) * clamp(1 - me.p.y / 70);
  snd.level("wind", under ? 0.01 : 0.03 + clamp(me.v.length() / 90) * 0.11 + clamp(me.p.y / 260) * 0.05);
  snd.level("sea", under ? 0 : sd * 0.17);
  snd.level("fall", under ? 0.06 * clamp(1 - Math.hypot(me.p.x, me.p.z) / 60) : 0);
  if (U) {
    const r = Math.hypot(me.p.x - U.radio.x, me.p.y - U.radio.y, me.p.z - U.radio.z);
    snd.voice("m/voice.mp3", U.S.state === 2 ? 0.75 * Math.pow(clamp(1 - (r - 24) / 95), 2) : 0);
  }
  snd.level("cave", under ? 0.12 : 0);
  snd.level("hum", under ? 0.03 : G.uNight.value * 0.012);
  if (!under && Math.random() < 0.02 && w > 0.3 && G.uNight.value < 0.4) snd.chirp(2100 + Math.random() * 1800);
  if (Math.random() < 0.004) snd.phrase(under ? 0.8 : G.uNight.value * 0.5);
}
export const test = {
  set: (o) => {
    if (o.p) me.p.set(...o.p);
    if (o.yaw != null) me.yaw = o.yaw;
    if (o.pitch != null) me.pitch = o.pitch;
    trip = null;
  },
  get at() {
    return at;
  },
  get trip() {
    return trip;
  },
  words,
  sky: firstSky,
  T: (v) => {
    T = v;
  },
  size,
  island,
  touchOld,
  sounds,
  whole: () => from(whole()),
  bust: () => from(bust()),
  get U() {
    return U;
  },
  get spots() {
    return spots;
  },
  arrive,
  tune,
  setScale: (v) => {
    P.scale = v;
  },
};
const first = LIST.find((p) => location.hash === "#" + p.id);
async function begin() {
  history.replaceState(null, "");
  const bar = $("#load i"),
    say_ = $("#load p"),
    iv = setInterval(() => {
      bar.style.transform = `scaleX(${clamp(loading.n / Math.max(loading.of, 14))})`;
    }, 80);
  size();
  try {
    await loadCore();
    await firstSky(first ? REG[first.r][4] : location.hash === "#old-man" ? "storm" : "gold");
    sky();
    land();
    sea();
    lake();
    life();
    await B.build();
    const bt = await boards(),
      ft = (FT = await flora()),
      gt = await giants();
    roofs();
    ticks = [
      () => ft(me.p),
      () => bt(cam, 0.016),
      () => {
        if (Math.hypot(me.p.x + 325, me.p.z - 390) < 900) gt(T);
      },
      () => B.tick(T, me.p),
      () => U && U.tick(T, me.p, farOld() < 760),
    ];
  } catch (e) {
    console.error(e?.stack || e);
    clearInterval(iv);
    location.replace("all/");
    return;
  }
  clearInterval(iv);
  bar.style.transform = "scaleX(.8)";
  size();
  if (first) {
    const v = viewOf(first);
    me.p.copy(v.p);
    me.yaw = v.yaw;
    me.pitch = v.pitch;
  } else if (location.hash === "#old-man") {
    const v = from(whole());
    me.p.copy(v.p);
    me.yaw = v.yaw;
    me.pitch = v.pitch;
  } else start(tallNow());
  if (!still && gl.compileAsync) {
    try {
      await Promise.race([Promise.all([gl.compileAsync(scene, cam), gl.compileAsync(shadowScene, cam)]), new Promise((r) => setTimeout(r, 15e3))]);
    } catch {}
  }
  if (!still || location.hash.includes("tune"))
    await tune((k) => {
      bar.style.transform = `scaleX(${0.8 + k * 0.2})`;
    });
  draw();
  ready = true;
  choose();
  words(0);
  document.body.classList.add("in");
  $("#hint").textContent = phone ? "Tap a picture to go to it. Drag to look around." : "Click a picture to go to it. Drag to look around, and use W A S D to move.";
  $("#hint").classList.toggle("on", !first && location.hash !== "#old-man");
  say.t = setTimeout(() => $("#hint").classList.remove("on"), 9e3);
  window.ready = 1;
  if (!still) requestAnimationFrame(loop);
  if (first) arrive(first);
  if (!still) setTimeout(() => island().catch(() => {}), location.hash === "#old-man" ? 0 : 3500);
  if (location.hash === "#old-man") arrived("old");
  if (!lite) setTimeout(() => ["storm", "night"].forEach(skyTex), 6e3);
}
begin();
