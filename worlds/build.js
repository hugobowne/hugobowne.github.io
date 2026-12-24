import { THREE, G, mat, put, lite, ground, clamp, mix, ss, b64, S, scene, tex } from "./core.js?v=ae89bce7";
import { Mass, L, plain, solid, SOLID } from "./mass.js?v=ae89bce7";
import { extraRocks } from "./flora.js?v=ae89bce7";
import { wu } from "./land.js?v=ae89bce7";
import { PIECES, TRAIL, LAKE, LEAF } from "./data.js?v=ae89bce7";
import { MAN } from "./colossus.js?v=ae89bce7";
const TAU = Math.PI * 2;
let seed = 9;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  rr = (a, b) => a + rnd() * (b - a),
  pick = (a) => a[(rnd() * a.length) | 0];
export const LAMPS = [];
const lamp = (x, y, z, r, c, i = 1) => LAMPS.push([x, y, z, r, new THREE.Color(c), i]);
const byR = (r) => PIECES.filter((p) => p.r === r),
  U = "#d8d2c4",
  DK = "#4a3a2c",
  IRON = "#5b5f63";
const flush = (m, o) => put(m.geo(), o?.mat || plain, { cull: true, mirror: true, ...o });
const wob = (g, k, sd = 1) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.sin(x * 2.1 + z * 1.7 + sd) * Math.cos(y * 1.9 + sd * 3) * k,
      b = Math.sin(z * 2.7 + y * 1.3 + sd * 5) * k;
    p.setXYZ(i, x + a, y + b * 0.6, z + Math.sin(x * 1.3 + y * 2.3 + sd) * k);
  }
  g.computeVertexNormals();
  return g;
};
function frames() {
  const by = {},
    M = (r) => (by[r] ??= new Mass());
  for (const p of PIECES) {
    const [x, y, z] = p.at,
      w = p.w,
      h = p.h,
      m = M(p.r),
      g = ground(x, z),
      c = Math.cos(p.yaw),
      s = Math.sin(p.yaw),
      bot = -h / 2,
      foot = Math.min(ground(x + c * w * 0.45, z - s * w * 0.45), ground(x - c * w * 0.45, z + s * w * 0.45), g) - y - 0.8,
      at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
    m.at(x, y, z, p.yaw);
    const rim2 = (t, d, col, o, k = 0) => {
      m.box(col, 0, h / 2 + t / 2 + k, -d / 2 + 0.16, w + t * 2 + k * 2, t, d, o);
      m.box(col, 0, -h / 2 - t / 2 - k, -d / 2 + 0.16, w + t * 2 + k * 2, t, d, o);
      for (const a of [-1, 1]) m.box(col, a * (w / 2 + t / 2 + k), 0, -d / 2 + 0.16, t, h + k * 2, d, o);
    };
    const back = (d, col, o) => m.box(col, 0, 0, -d / 2 - 0.06, w + 0.1, h + 0.1, d, o),
      legs = (u, r, col, o, v = -0.35) => {
        for (const a of [-1, 1]) {
          m.cyl(col, a * u, (foot + bot) / 2, v, r * 1.12, r, bot - foot + 0.6, o);
        }
      };
    const st = p.s;
    if (st === "stone" || st === "cairn") {
      if (st === "cairn") {
        const o = { l: L.wood },
          k = "#6a4f37";
        back(0.3, "#4d3a29", o);
        rim2(0.42, 0.7, k, o);
        legs(w / 2 + 0.1, 0.34, k, o, -0.2);
        for (const a of [-1, 1]) m.rod(k, [a * w * 0.42, h * 0.1, -0.4], [a * w * 0.5, foot + 0.3, -h * 0.42], 0.24, o);
      } else {
        back(0.7, "#cfc6b4", { l: L.block });
        rim2(0.55, 1.1, "#e4dccb", { l: L.block });
        rim2(0.14, 1.16, "#8b8171", { l: L.block }, 0.56);
        for (const a of [-1, 1]) m.box("#d8cfbd", a * w * 0.36, (foot + bot) / 2 - 0.3, -0.4, w * 0.13, bot - foot + 0.8, 1.3, { l: L.block });
      }
      for (let i = 0; i < 9; i++) {
        const u = rr(-1, 1) * (w / 2 + 2.6),
          [a, b] = at(u, rr(-2.4, 1.1) * (Math.abs(u) > w / 2 ? 1 : 0.8) - 0.4);
        extraRocks.push([a, ground(a, b) - 0.35, b, rr(0.8, 2.5) * (Math.abs(u) > w * 0.42 ? 1.2 : 0.6), rnd()]);
      }
    } else if (st === "dark") {
      back(0.35, "#26282a", { l: L.rust });
      rim2(0.32, 0.7, "#7b5a34", { l: L.rust });
      for (const a of [-1, 1]) m.box("#ffca7a", a * (w / 2 + 0.55), 0, 0.1, 0.07, h * 0.9, 0.07, { e: 2.4 });
      lamp(x + s * 5, y, z + c * 5, 22, "#ffd9a0", 1.1);
    } else if (st === "sail") {
      const wd = { l: L.wood },
        H = h / 2 + 5;
      for (const a of [-1, 1]) m.rod("#8a6a48", [a * (w / 2 + 0.5), foot, -0.25], [a * (w / 2 + 0.35), H - 2, -0.25], 0.24, wd);
      m.rod("#8a6a48", [-w / 2 - 1.6, h / 2 + 0.45, -0.2], [w / 2 + 1.6, h / 2 + 0.45, -0.2], 0.17, wd);
      m.rod("#8a6a48", [-w / 2 - 1.2, -h / 2 - 0.35, -0.2], [w / 2 + 1.2, -h / 2 - 0.35, -0.2], 0.15, wd);
      back(0.05, "#efe7d6", { l: L.plaster });
      for (let i = 0; i <= 8; i++) {
        const u = -w / 2 + (i * w) / 8;
        for (const k of [1, -1]) m.ring("#e8dfc9", u, k * (h / 2 + 0.22), -0.12, 0.2, 0.03, { seg: 8, k: 4 });
      }
      m.rod("#d8ccb0", [-w / 2 - 0.4, H - 2, -0.2], [-w / 2 - 6, foot + 1, -5], 0.035);
      m.rod("#d8ccb0", [w / 2 + 0.4, H - 2, -0.2], [w / 2 + 6, foot + 1, -5], 0.035);
      m.add(new THREE.ConeGeometry(0.5, 1.6, 3), pick(["#d8472e", "#e2a53a", "#2d6f8f"]), -w / 2 - 0.35 + 0.8, H - 2.2, -0.25, { r: [0, 0, -1.57] });
    } else if (st === "brass") {
      const b = { l: L.rust };
      back(0.3, "#2e2a26", { l: L.concrete });
      rim2(0.35, 0.6, "#c79a4e", b);
      legs(w * 0.36, 0.32, "#c79a4e", b, -0.4);
      m.ring("#d9b066", 0, 0, -0.7, Math.hypot(w, h) / 2 + 1.1, 0.13, { seg: 60, l: L.rust });
      m.ring("#d9b066", 0, 0, -0.7, Math.hypot(w, h) / 2 + 1.8, 0.06, { seg: 60, l: L.rust });
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU,
          R = Math.hypot(w, h) / 2;
        m.rod(
          "#d9b066",
          [Math.cos(a) * (R + 1.1), Math.sin(a) * (R + 1.1), -0.7],
          [Math.cos(a) * (R + (i % 6 ? 1.5 : 2.5)), Math.sin(a) * (R + (i % 6 ? 1.5 : 2.5)), -0.7],
          0.05,
          b,
        );
      }
    } else if (st === "vine") {
      back(0.5, "#5d574e", { l: L.block });
      rim2(0.5, 1, "#a59a88", { l: L.block });
      m.cyl("#8c8273", 0, bot - 1, 0.4, w * 0.42, w * 0.5, 0.8, { l: L.block, seg: 20 });
      m.cyl("#7a7164", 0, bot - 3.2, -0.6, 0.4, w * 0.4, 3.6, { l: L.moss, seg: 14 });
      for (const a of [-1, 1]) m.rod("#4d5a2c", [a * w * 0.3, bot - 1.4, -0.5], [a * w * 0.1, bot - 3, -9], 0.28, { l: L.bark });
      lamp(x + s * 6, y - 2, z + c * 6, 24, "#ffe2a6", 0.8);
    } else if (st === "screen") {
      const b = { l: L.rust };
      back(0.5, "#1d1f22", { l: L.concrete });
      rim2(0.28, 0.8, "#2b2e33", { l: L.concrete });
      for (const a of [-1, 1]) {
        m.box("#3a3f45", a * w * 0.4, (foot + bot) / 2, -0.6, 0.5, bot - foot + 1, 0.5, { l: L.concrete });
        m.rod("#3a3f45", [a * w * 0.4, h * 0.2, -0.6], [a * w * 0.4, foot, -h * 0.5], 0.14, { l: L.concrete });
      }
      m.box("#fff2d8", 0, -h / 2 - 0.1, 0.25, w * 0.96, 0.06, 0.05, { e: 1.5 });
      lamp(x + s * 7, y - h * 0.2, z + c * 7, 26, "#cfe0ff", 0.9);
    } else if (st === "neon") {
      const big = w > 30,
        H = Math.max(big ? 34 : 15 + ((p.n * 7) % 9), h + 7.5),
        W = w + (big ? 10 : 3.2),
        D = big ? 14 : 15,
        col = pick(["#a8553c", "#5d6b78", "#c9b9a0", "#7b8b7a", "#8c5a4a", "#59627a"]),
        lay = pick([L.brick, L.plaster, L.brick, L.concrete]),
        y0 = foot + 0.4;
      m.box(col, 0, y0 + H / 2, -D / 2 - 0.3, W, H, D, { l: lay });
      m.box("#3a3b40", 0, y0 + H + 0.3, -D / 2 - 0.3, W + 0.8, 0.7, D + 0.8, { l: L.concrete });
      back(0.2, "#101114");
      const n1 = ["#ff3d9a", "#33e0ff", "#ffc22e", "#8d5bff", "#ff5a36", "#3dffb0"][p.n % 6],
        n2 = ["#33e0ff", "#ffc22e", "#ff3d9a", "#3dffb0", "#8d5bff", "#ff5a36"][p.n % 6];
      rim2(big ? 0.36 : 0.2, 0.16, n1, { e: 2.7 }, 0.3);
      rim2(big ? 0.24 : 0.14, 0.12, n2, { e: 2.2 }, big ? 0.84 : 0.72);
      m.box("#1b1c20", 0, 0, -0.18, w + 2.1, h + 2.1, 0.3, { l: L.concrete });
      for (let f = 0; f < (big ? 6 : 3); f++)
        for (let i = 0; i < Math.round(W / 2.6); i++) {
          const u = ((i + 0.5) / Math.round(W / 2.6)) * W - W / 2,
            v = y0 + H - 2 - f * 3.1;
          if (Math.abs(v) < h / 2 + 2.2 && Math.abs(u) < w / 2 + 1.6) continue;
          if (v < y0 + 4.4) continue;
          const on = rnd();
          m.box(on < 0.55 ? pick(["#ffd08a", "#ffe7bd", "#9fd8ff", "#ffb36b"]) : "#14181d", u, v, -0.28, 1.35, 1.7, 0.12, on < 0.55 ? { e: rr(0.5, 1.5) } : {});
          m.box("#23262b", u, v - 1, -0.2, 1.6, 0.16, 0.3, { l: L.concrete });
        }
      m.box("#17181c", 0, y0 + 2, -0.2, W * 0.82, 3.1, 0.3);
      m.box("#ffdca0", 0, y0 + 2, -0.03, W * 0.76, 2.5, 0.05, { e: 0.75 });
      for (let i = 0; i < 5; i++) m.box("#14151a", (i - 2) * W * 0.152, y0 + 2, 0.02, 0.12, 2.6, 0.1);
      for (let i = 0; i < 9; i++)
        m.box(i % 2 ? n1 : "#f3ead9", (i - 4) * W * 0.092, y0 + 4.05, 0.9, W * 0.092, 0.1, 2.2, { r: [0.42, 0, 0], l: L.plaster, e: i % 2 ? 0.12 : 0.05 });
      m.box("#2c2e33", W / 2 - 1.2, y0 + H + 2, -4, 1.7, 3, 1.7, { l: L.concrete });
      m.cyl("#5a4030", -W / 4, y0 + H + 2.6, -7, 1.3, 1.3, 2.6, { l: L.wood });
      m.add(new THREE.ConeGeometry(1.5, 1.2, 12), "#4a3a30", -W / 4, y0 + H + 4.5, -7, { l: L.wood });
      lamp(x + s * 6, y - 1, z + c * 6, big ? 46 : 22, n1, big ? 2.4 : 1.7);
    } else if (st === "drift") {
      const o = { l: L.wood },
        k = "#c9bda6";
      for (const a of [-1, 1]) m.rod(k, [a * (w / 2 + 0.35), foot - 0.3, -0.2], [a * (w / 2 + 0.3 + rr(-0.1, 0.1)), h / 2 + rr(0.8, 1.7), -0.2], 0.26, { ...o, r1: 0.2 });
      m.rod(k, [-w / 2 - 1, h / 2 + 0.4, -0.15], [w / 2 + 1, h / 2 + 0.52, -0.15], 0.19, o);
      m.rod(k, [-w / 2 - 0.7, -h / 2 - 0.4, -0.15], [w / 2 + 0.7, -h / 2 - 0.33, -0.15], 0.17, o);
      back(0.12, "#d9cfbb", o);
      for (const a of [-1, 1]) for (const b of [1, -1]) m.ring("#e6d9b8", a * (w / 2 + 0.32), b * (h / 2 + 0.4), -0.15, 0.3, 0.07, { seg: 10, k: 5, r: [0, 0.6, 0] });
    } else if (st === "trail") {
      const o = { l: L.wood },
        k = "#8f6d4b";
      legs(w / 2 + 0.2, 0.3, k, { ...o, seg: 8 }, -0.2);
      for (const a of [-1, 1]) m.cyl(k, a * (w / 2 + 0.2), 0.2, -0.2, 0.3, 0.27, h + 1.6, { ...o, seg: 8 });
      back(0.25, "#6b4d33", o);
      m.box(k, 0, -h / 2 - 0.22, -0.1, w + 0.3, 0.4, 0.5, o);
      for (const a of [-1, 1]) m.box("#7a5a3d", 0, h / 2 + 1.35, a * 0.85 - 0.2, w + 2.6, 0.16, 2.1, { ...o, r: [a * 0.55, 0, 0] });
      m.rod(k, [-w / 2 - 1.1, h / 2 + 1.75, -0.2], [w / 2 + 1.1, h / 2 + 1.75, -0.2], 0.15, o);
      m.box("#ffcf8a", w / 2 + 1, -h * 0.1, 0.1, 0.4, 0.6, 0.4, { e: 1.6 });
      m.box("#2a2622", w / 2 + 1, -h * 0.1 + 0.42, 0.1, 0.56, 0.12, 0.56);
      lamp(x + c * (w / 2 + 1) + s * 2, y, z - s * (w / 2 + 1) + c * 2, 17, "#ffb866", 0.9);
    } else if (st === "glow") {
      back(0.14, "#2a2f3a");
      rim2(0.08, 0.16, "#cfe0ff", { e: 1.1 });
      legs(w * 0.4, 0.09, "#3a4150", { l: L.rust }, -0.1);
      lamp(x + s * 4, y - 1, z + c * 4, 18, "#bcd2ff", 0.7);
    } else if (st === "shoji") {
      const o = { l: L.wood },
        k = "#4a3527";
      back(0.2, "#efe6d2", { l: L.plaster });
      rim2(0.32, 0.5, k, o);
      legs(w / 2 + 0.3, 0.22, k, o, -0.05);
      for (const a of [-1, 1]) {
        const u = a * (w / 2 + 2.7);
        m.box("#ffe9c4", u, 0, -0.08, 3.6, h, 0.06, { e: 0.8 });
        for (let i = 0; i < 4; i++) m.box(k, u - 1.8 + i * 1.2, 0, 0, 0.11, h, 0.12, o);
        for (let i = 0; i < 6; i++) m.box(k, u, -h / 2 + (i * h) / 5, 0, 3.7, 0.11, 0.12, o);
        m.cyl(k, a * (w / 2 + 4.7), (foot + h / 2) / 2, 0, 0.24, 0.24, h / 2 - foot + 1, o);
      }
      for (const a of [-1, 1]) m.box("#4b4f55", 0, h / 2 + 1.5, a * 1.3 - 0.1, w + 12, 0.2, 3.1, { r: [a * 0.5, 0, 0], l: L.concrete });
      m.box("#3d4046", 0, h / 2 + 2.25, -0.1, w + 12.4, 0.36, 0.7, { l: L.concrete });
      lamp(x + s * 5, y - 1, z + c * 5, 22, "#ffcf8f", 1.1);
    }
  }
  for (const r in by) flush(by[r], { cull: r !== "old" });
}
export const UB = { x: -575, z: -119, y: 33, yaw: 1.37 };
// how far up him the spray has reached: 0 at his feet, 1 at the crown
export const WAVE = `float wave(vec3 p){vec3 q=p-vec3(${UB.x}.,${UB.y}.,${UB.z}.);return q.y/121.+(n2(q.xz*.16+q.y*.05)-.5)*.10+(n2(vec2(atan(q.x,q.z)*5.,q.y*.22))-.5)*.07+(n2(q.xy*1.3+q.z)-.5)*.02;}`;
export const OLD = { uNew: { value: -1 }, uDrop: { value: 0 } };
function colossus() {
  const v = b64(MAN.p, Int16Array),
    P = new Float32Array(v.length),
    cs = Math.cos(UB.yaw),
    sn = Math.sin(UB.yaw);
  for (let i = 0; i < v.length; i += 3) {
    const x = (v[i] / 32767) * MAN.k,
      y = (v[i + 1] / 32767) * MAN.k,
      z = (v[i + 2] / 32767) * MAN.k;
    P[i] = UB.x + x * cs + z * sn;
    P[i + 1] = UB.y + y;
    P[i + 2] = UB.z - x * sn + z * cs;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setIndex(new THREE.BufferAttribute(b64(MAN.i, Uint16Array), 1));
  g.computeVertexNormals();
  const n = P.length / 3;
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.64), 3));
  const l = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) l[i * 2] = L.rock;
  g.setAttribute("lay", new THREE.BufferAttribute(l, 2));
  OLD.man = put(
    g,
    solid({
      side: 2,
      moss: ".8",
      u: { uCen: { value: new THREE.Vector3(UB.x, 0, UB.z) }, uNew: OLD.uNew },
      k: ".55",
      fn: "uniform vec3 uCen;uniform float uNew;" + WAVE,
      fs: `if(uNew>-.9&&wave(vP)<=uNew)discard;if(!gl_FrontFacing){n=-n;}vec2 e=vP.xz-uCen.xz;float in_=(1.-smoothstep(13.,16.,length(e)))*(1.-smoothstep(108.,112.,vP.y));al*=mix(1.,.8,in_);`,
      ao: "mix(1.,.55,in_)",
    }),
    { mirror: true, cull: true },
  );
  const W = (x, y, z) => [UB.x + x * cs + z * sn, UB.y + y, UB.z - x * sn + z * cs],
    m = new Mass();
  const bw = W(0, 113.7, 0.6),
    hb = W(0, 73, 1);
  const brain = new THREE.IcosahedronGeometry(6.4, 5),
    bp = brain.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i),
      y = bp.getY(i),
      z = bp.getZ(i),
      k2 =
        1 + 0.055 * Math.sin(x * 1.9 + 2 * Math.sin(z * 1.3)) + 0.055 * Math.sin(z * 2.3 + 2 * Math.sin(y * 1.6 + x)) - 0.14 * Math.exp(-x * x * 2.2) * (y > 0 ? 1 : 0);
    bp.setXYZ(i, x * k2 * 1, y * k2 * 0.8, z * k2 * 1.12);
  }
  brain.computeVertexNormals();
  const mb = new Mass();
  mb.add(brain, "#ff5a4a", bw[0], bw[1], bw[2], { r: [0, UB.yaw, 0], e: 1.15 });
  OLD.top = put(mb.geo(), solid({ u: { uNew: OLD.uNew }, fn: "uniform float uNew;" + WAVE, fs: "if(uNew>-.9&&wave(vP)<=uNew)discard;" }), { mirror: true });
  lamp(...bw, 40, "#ff6a50", 1.6);
  OLD.brain = LAMPS[LAMPS.length - 1];
  const hg = new THREE.IcosahedronGeometry(2.7, 3);
  m.add(wob(hg, 0.22, 4), "#ffb03a", ...hb, { e: 3 });
  lamp(...hb, 48, "#ffb45a", 2.6);
  lamp(...W(0, 26, 0), 40, "#ffcf8f", 1.9);
  lamp(...W(0, 5, 16), 22, "#ffd9a0", 1.2);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      r = 10.5;
    m.rod("#d8a04a", W(Math.cos(a) * r, 1, Math.sin(a) * r * 0.7), W(Math.cos(a) * 1.5, 71, Math.sin(a) * 1.5), 0.07, { e: 0.55 });
  }
  m.cyl("#8c8273", ...W(0, 0.6, 0), 15, 15, 1.4, { l: L.cobble, seg: 30, s: [1, 1, 0.8], r: [0, UB.yaw, 0] });
  for (let i = 0; i < 5; i++) {
    const q = W(0, 0, 21 + i * 1.6);
    m.box("#a59a88", q[0], ground(q[0], q[2]) + 0.1 - i * 0.02, q[2], 13 + i * 2, 0.8 + (4 - i) * 0.3, 1.8, { l: L.block, r: [0, UB.yaw, 0] });
  }
  flush(m, { cull: false });
  const V = [],
    T = 3.25,
    H = 97;
  const at = (t) => {
    const a = 1.9 + t * T * TAU,
      y = 1 + t * H,
      r = 25.5 - ss(0.1, 0.55, t) * 6 + ss(0.55, 0.8, t) * 9 - ss(0.88, 1, t) * 13;
    return W(Math.cos(a) * r, y, Math.sin(a) * r * 0.86);
  };
  for (let i = 0; i <= 260; i++) V.push(new THREE.Vector3(...at(i / 260)));
  const vm = new Mass(),
    cu = new THREE.CatmullRomCurve3(V);
  vm.add(new THREE.TubeGeometry(cu, lite ? 300 : 620, 0.62, 7), "#5d7030", 0, 0, 0, { l: L.bark });
  vm.add(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(V.map((p, i) => p.clone().add(new THREE.Vector3(Math.sin(i * 0.5) * 0.8, Math.cos(i * 0.5) * 0.8, Math.sin(i * 0.37) * 0.5)))),
      lite ? 300 : 560,
      0.27,
      5,
    ),
    "#7f8f3c",
    0,
    0,
    0,
    { l: L.bark },
  );
  const leaf = () => {
      const g2 = new THREE.PlaneGeometry(1, 1, 4, 6),
        p = g2.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) * 2,
          v2 = p.getY(i) + 0.5,
          w = Math.sin(Math.pow(v2, 0.72) * Math.PI) * 0.52;
        p.setXYZ(i, u * w, v2, Math.abs(u) * w * 0.35 - Math.sin(v2 * 2.6) * 0.24);
      }
      g2.computeVertexNormals();
      return g2;
    },
    lg = leaf();
  let k = 0;
  const N = LEAF.length,
    days = {};
  LEAF.forEach((d, i) => {
    const t = (i + 1.5) / (N + 2),
      q = cu.getPointAt(clamp(t)),
      out = new THREE.Vector3(q.x - UB.x, 0, q.z - UB.z).normalize(),
      yaw = Math.atan2(out.x, out.z),
      c = ["#2f8a45", "#3f9a3f", "#58aa3c", "#78b93e", "#9ac947", "#c0cf4d", "#e2c34d", "#eda54a", "#ee8a4c", "#ee6f55"][d] || "#7cae3c",
      s = rr(4.4, 6.4);
    vm.add(lg, c, q.x, q.y, q.z, { r: [rr(0.9, 1.25), yaw + (i % 2 ? 0.75 : -0.75), rr(-0.3, 0.3)], s: [s, s, s], e: 0.16 });
    days[d] ??= t;
  });
  for (const d in days) {
    const q = cu.getPointAt(clamp(days[d] - 0.008));
    vm.ball("#ffe6a0", q.x, q.y, q.z, 1.05, { e: 2.6, d: 1 });
  }
  // when he wakes, the vine lets go and drops round his feet
  put(
    vm.geo(),
    solid({
      side: 2,
      u: { uDrop: OLD.uDrop },
      vfn: "uniform float uDrop;",
      vs: `vec3 d=position-vec3(${UB.x}.,${UB.y}.,${UB.z}.);float k=clamp(uDrop*1.25-d.y/97.*.25,0.,1.);float r=length(d.xz),r1=26.3+d.y/97.*4.+(r-22.)*.08;d.xz*=mix(1.,r1/max(r,.1),k);d.y=mix(d.y,.55+fract(d.y*.31)*.9,k);wp=d+vec3(${UB.x}.,${UB.y}.,${UB.z}.);n=normalize(mix(normal,vec3(normal.x*.4,1.,normal.z*.4),k*.8));`,
    }),
    { mirror: true },
  );
}
function town() {
  const m = new Mass(),
    cx = 372,
    cz = -118,
    y = 8.5;
  m.box("#5d5f63", cx - 6, y - 0.35, cz, 134, 0.9, 27, { l: L.asphalt });
  for (const s of [-1, 1]) {
    m.box("#9b978c", cx - 6, y - 0.2, cz + s * 15.6, 134, 1, 5.4, { l: L.cobble });
    for (let i = 0; i < 7; i++) {
      const x = 426.2 - i * 20.5,
        z = cz + s * 13.4;
      m.cyl("#2c3034", x, y + 3.2, z, 0.14, 0.09, 6.6, { l: L.rust });
      m.ball("#ffd9a0", x, y + 6.8, z, 0.42, { e: 3.2, d: 1 });
      m.box("#2c3034", x, y + 6.25, z, 0.7, 0.14, 0.7);
      lamp(x, y + 6, z, 18, "#ffc583", 1.1);
    }
  }
  for (let i = 0; i < 11; i++) m.box("#d8d3c4", cx - 60 + i * 11, y + 0.12, cz, 4, 0.03, 0.22, { l: L.plaster });
  for (let k = 0; k < 6; k++) {
    const x = 405.7 - k * 20.5;
    for (let i = 0; i < 15; i++) {
      const u = i / 14,
        z = cz - 13.4 + u * 26.8,
        yy = y + 7.6 - Math.sin(u * Math.PI) * 1.7;
      m.ball(pick(["#ffcf7a", "#ff6fa8", "#7fe3ff", "#ffe9b8"]), x, yy, z, 0.19, { e: 3, d: 0 });
      if (i) m.rod("#1a1b1e", [x, y + 7.75 - Math.sin(((i - 1) / 14) * Math.PI) * 1.7, cz - 13.4 + ((i - 1) / 14) * 26.8], [x, yy + 0.15, z], 0.02, { seg: 3 });
    }
  }
  for (let i = 0; i < 8; i++)
    for (const s of [-1, 1]) {
      const x = cx - 40 + i * 11.4,
        z = cz + s * 2.6,
        c = pick(["#c2264f", "#2553b8", "#5d2bb0", "#1d7a68", "#c9791e"]),
        e = pick(["#7fe3ff", "#ff7fc0", "#ffe07a", "#9affc4"]);
      m.at(x, y + 0.1, z, s > 0 ? 0 : Math.PI);
      m.box(c, 0, 1.05, 0, 1.05, 2.1, 0.95);
      m.box("#0c0d10", 0, 1.5, 0.5, 0.86, 0.72, 0.06, { r: [-0.22, 0, 0] });
      m.box(e, 0, 1.5, 0.54, 0.74, 0.58, 0.04, { r: [-0.22, 0, 0], e: 1.7 });
      m.box("#1c1d22", 0, 1.02, 0.66, 0.95, 0.1, 0.42, { r: [0.18, 0, 0] });
      m.box(e, 0, 2, 0.5, 0.9, 0.22, 0.06, { e: 2.2 });
      m.ball("#e8342c", -0.22, 1.15, 0.68, 0.07, { d: 0, e: 0.5 });
      m.at();
    }
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const x = cx - 66 + i * 16 + rr(-2, 2),
        z = cz + s * rr(50, 56),
        h = rr(9, 26),
        w = rr(10, 15),
        d = rr(10, 14),
        g = ground(x, z);
      m.box(pick(["#8c5a4a", "#6d7480", "#b9aa93", "#59627a", "#9a7a5a"]), x, g + h / 2 - 0.6, z, w, h, d, { l: pick([L.brick, L.concrete, L.plaster]) });
      m.box("#33353b", x, g + h - 0.3, z, w + 0.6, 0.6, d + 0.6, { l: L.concrete });
      for (let f = 0; f < h / 3 - 1; f++)
        for (let k = 0; k < 4; k++)
          for (const q of [-1, 1]) {
            const on = rnd() < 0.5;
            m.box(
              on ? pick(["#ffd08a", "#ffe7bd", "#9fd8ff"]) : "#13161b",
              x - w / 2 + ((k + 0.5) * w) / 4,
              g + 2.4 + f * 3,
              z + q * (d / 2 + 0.02),
              1.3,
              1.5,
              0.1,
              on ? { e: rr(0.5, 1.4) } : {},
            );
          }
    }
  flush(m);
}
export const BEAM = {};
function coast() {
  const m = new Mass(),
    x = 292,
    z = 604,
    g = 38,
    w = { l: L.plaster };
  m.cyl("#a59a88", x, g + 0.6, z, 10, 9.4, 2, { l: L.block, seg: 28 });
  const R = (h) => mix(5.2, 3.1, h / 34);
  for (let i = 0; i < 6; i++) {
    const a = (i * 34) / 6,
      b = ((i + 1) * 34) / 6;
    m.cyl(i % 2 ? "#b8382c" : "#f0e9dc", x, g + 1.5 + (a + b) / 2, z, R(a), R(b), 34 / 6, { ...w, seg: 30 });
  }
  m.cyl("#33373c", x, g + 36, z, 4.6, 4.8, 0.7, { l: L.concrete, seg: 30 });
  m.cyl("#2b2e33", x, g + 37, z, 2.6, 2.6, 1.6, { seg: 20, l: L.concrete });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    m.rod("#2b2e33", [x + Math.cos(a) * 4.6, g + 36.3, z + Math.sin(a) * 4.6], [x + Math.cos(a) * 4.6, g + 37.6, z + Math.sin(a) * 4.6], 0.05);
  }
  m.ring("#2b2e33", x, g + 37.6, z, 4.6, 0.06, { r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    m.rod("#2b2e33", [x + Math.cos(a) * 2.4, g + 37.8, z + Math.sin(a) * 2.4], [x + Math.cos(a) * 2.4, g + 41, z + Math.sin(a) * 2.4], 0.08);
  }
  m.ball("#fff0c4", x, g + 39.4, z, 1.1, { e: 9 });
  m.add(new THREE.ConeGeometry(3.1, 2.2, 20), "#b8382c", x, g + 42.1, z, w);
  m.ball("#2b2e33", x, g + 43.5, z, 0.4);
  m.box("#5a3d2a", x - 5, g + 3, z - 0.2, 0.5, 3.4, 1.9, { l: L.wood });
  for (let i = 1; i < 6; i++) m.box("#ffd79a", x - R(i * 6) * 0.98, g + 2 + i * 5.6, z, 0.3, 1.5, 0.9, { e: 1.2 });
  lamp(x, g + 39, z, 60, "#ffe3ac", 2);
  for (let i = 0; i < 6; i++) {
    const a = -2.45 + i * 0.2,
      r = 30 + i * 3.4,
      X = x + Math.cos(a) * r,
      Z = z + Math.sin(a) * r,
      y = ground(X, Z);
    m.box(["#efe6d2", "#2c3f6b", "#b8ab97", "#e5d3b3", "#5f5a55", "#f4efe6"][i], X, y + 1.5, Z, 1.9, 4, 0.8, { l: L.plaster, r: [0, -a + 1.5, 0] });
  }
  flush(m);
  const cone = new THREE.CylinderGeometry(15, 0.9, 230, 24, 1, true);
  cone.rotateX(-Math.PI / 2);
  cone.translate(0, 0, -116);
  const bm = mat({
    blend: "add",
    zw: false,
    side: 2,
    noair: 1,
    vary: "varying float vZ;",
    vs: "wp=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;vZ=abs(position.z)/230.;",
    fs: "float f=pow(abs(dot(n,normalize(uCam-vP))),1.6);col=vec3(1.,.86,.6)*f*pow(clamp(1.-vZ,0.,1.),1.7)*(.05+uNight*.42);",
  });
  BEAM.a = put(cone, bm, { move: true, order: 8, pos: [x, g + 39.4, z] });
  const c2 = cone.clone().rotateY(Math.PI);
  BEAM.b = put(c2, bm, { move: true, order: 8, pos: [x, g + 39.4, z] });
}
function observatory() {
  const m = new Mass(),
    x = 31,
    z = -668,
    g = 41;
  m.cyl("#b7aea0", x, g + 0.1, z, 20, 19.6, 1, { l: L.cobble, seg: 40 });
  m.cyl("#e9e2d4", x, g + 4.4, z, 8.6, 8.4, 8, { l: L.plaster, seg: 36 });
  m.cyl("#c9b48a", x, g + 8.6, z, 9, 9, 0.7, { l: L.block, seg: 36 });
  const d = new THREE.SphereGeometry(8.5, 40, 14, 0.22, TAU - 0.44, 0, Math.PI / 2);
  m.add(d, "#5f8f80", x, g + 8.9, z, { l: L.rust, r: [0, 1.75, 0] });
  const d2 = new THREE.SphereGeometry(8.3, 40, 14, 0.22, TAU - 0.44, 0, Math.PI / 2);
  d2.scale(-1, 1, 1);
  m.add(d2, "#20252b", x, g + 8.9, z, { r: [0, Math.PI - 1.75 + 0, 0], l: L.concrete });
  for (let i = 0; i < 14; i++) m.ring("#4d7a6c", x, g + 8.9, z, 8.55, 0.07, { arc: Math.PI, r: [0, (i / 14) * Math.PI + 0.1, 0], seg: 20 });
  m.rod("#d9b066", [x, g + 9.5, z], [x - 2, g + 18.5, z + 9.6], 1.25, { r1: 1.5, l: L.rust, seg: 18 });
  m.rod("#b98a3e", [x - 1.9, g + 18.2, z + 9.3], [x - 2.2, g + 19.4, z + 10.6], 1.8, { l: L.rust, seg: 18 });
  m.ball("#bfe3ff", x - 2.25, g + 19.55, z + 10.75, 1.3, { e: 1.6 });
  m.cyl("#4b4238", x, g + 6, z, 1.6, 1.1, 8, { l: L.rust });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      q = 8.55;
    m.box("#ffdf9e", x + Math.cos(a) * q, g + 4.6, z + Math.sin(a) * q, 1.1, 2.6, 0.3, { e: 1.1, r: [0, -a + Math.PI / 2, 0] });
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    m.cyl("#cfc5b4", x + Math.cos(a) * 18.8, g + 1.2, z + Math.sin(a) * 18.8, 0.3, 0.24, 1.7, { l: L.block, seg: 8 });
    m.ball("#cfe4ff", x + Math.cos(a) * 18.8, g + 2.3, z + Math.sin(a) * 18.8, 0.22, { e: 2.6, d: 0 });
  }
  lamp(x, g + 6, z + 14, 34, "#cfe0ff", 1.3);
  flush(m);
}
function theatre() {
  const m = new Mass(),
    A = [372, -430],
    b = Math.atan2(-0.78, 0.62);
  for (let r = 0; r < 9; r++) {
    const R = 27 + r * 2.9,
      n = 26 + r * 3;
    for (let i = 0; i < n; i++) {
      const a = b + Math.PI + (i / (n - 1) - 0.5) * 2.3;
      const x = A[0] + Math.cos(a) * R,
        z = A[1] + Math.sin(a) * R;
      if (r > 5) continue;
      const y = ground(x, z);
      m.box("#b7ac99", x, y + 0.25 + r * 0.12, z, (((2.4 * R) / 27) * 1.02 * 27) / (27 + r * 2.6), 0.8, 1.5, { l: L.block, r: [0, -a + Math.PI / 2, 0] });
    }
  }
  m.cyl("#8a6a4a", A[0] + Math.cos(b) * 22, 13.5, A[1] + Math.sin(b) * 22, 17, 17, 1.2, { l: L.wood, seg: 36 });
  for (let i = 0; i < 15; i++) {
    const a = b + (i / 14 - 0.5) * 2.7,
      x = A[0] + Math.cos(b) * 22 + Math.cos(a) * -16.6,
      z = A[1] + Math.sin(b) * 22 + Math.sin(a) * -16.6;
    m.ball("#ffe0a8", x, 14.2, z, 0.26, { e: 3, d: 0 });
  }
  lamp(A[0], 20, A[1], 46, "#ffe2b6", 1.2);
  flush(m);
}
function boat(m, x, z, yaw, s, col, wy = 0) {
  const g = new THREE.SphereGeometry(1, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i),
      Y = p.getY(i),
      Z = p.getZ(i);
    p.setXYZ(i, X * 1.15 * (1 - 0.35 * Math.max(0, Z) ** 2), Y * 0.85 + Z * Z * 0.22, Z * 3.1);
  }
  g.computeVertexNormals();
  m.at(x, wy + 0.55 * s, z, yaw, 0, 0, s);
  m.add(g, col, 0, 0, 0, { l: L.wood });
  m.box("#a98a64", 0, -0.12, 0, 1.7, 0.08, 4.3, { l: L.wood });
  for (const k of [-1.1, 0.5]) m.box("#8f6d4b", 0, 0.02, k, 1.9, 0.09, 0.42, { l: L.wood });
  m.at();
}
function harbour() {
  const m = new Mass(),
    o = { l: L.wood };
  const jet = (x0, z0, x1, z1, w) => {
    const n = (Math.hypot(x1 - x0, z1 - z0) / 0.62) | 0,
      a = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      m.box(pick(["#a08b70", "#8f7b62", "#b09c80"]), mix(x0, x1, t), 1.5 + rr(-0.02, 0.02), mix(z0, z1, t), w, 0.12, 0.54, { ...o, r: [0, a, 0] });
    }
    for (let i = 0; i <= n; i += 9)
      for (const s of [-1, 1]) {
        const x = mix(x0, x1, i / n) + (Math.cos(a) * s * w) / 2,
          z = mix(z0, z1, i / n) - (Math.sin(a) * s * w) / 2;
        m.cyl("#6d5a45", x, -0.6, z, 0.2, 0.18, 5.6, { ...o, seg: 8 });
      }
  };
  jet(-190, -170, -166, -128, 3.4);
  jet(-166, -128, -142, -134, 3.4);
  jet(-216, -160, -210, -132, 2.8);
  [
    [-158, -140, 0.5, 1.25, "#2d6f8f"],
    [-176, -134, -0.4, 1.1, "#c9502f"],
    [-150, -122, 1.9, 1.5, "#e8e0cc"],
    [-203, -138, 0.2, 1.1, "#e2a53a"],
    [-124, -150, 2.4, 1.3, "#5d7a4a"],
  ].forEach((b) => boat(m, ...b));
  for (const [x, z] of [
    [-190, -170],
    [-166, -128],
    [-142, -134],
    [-210, -132],
  ]) {
    m.cyl("#3a3530", x + 1.6, 3, z, 0.1, 0.08, 3.4);
    m.box("#ffcf8a", x + 1.6, 4.8, z, 0.5, 0.7, 0.5, { e: 2 });
    lamp(x + 1.6, 4.6, z, 20, "#ffbd70", 1.1);
  }
  for (let i = 0; i < 9; i++) {
    const x = rr(-214, -178),
      z = rr(-206, -186),
      y = ground(x, z);
    if (i % 2) m.box("#9a7d58", x, y + 0.5, z, 1.1, 1.1, 1.1, { ...o, r: [0, rnd() * 3, 0] });
    else {
      m.cyl("#8a6440", x, y + 0.6, z, 0.46, 0.46, 1.3, { ...o, seg: 12 });
    }
  }
  flush(m);
}
function beach() {
  const m = new Mass(),
    o = { l: L.wood };
  for (let i = 0; i < 13; i++) {
    const z = 268 + i * 13.5 + rr(-3, 3),
      x = 372 + rr(-26, 22),
      y = ground(x, z);
    if (y < 1) continue;
    const c = pick(["#e2574c", "#f0b23e", "#2f8fa8", "#e98a9c", "#f3efe4"]);
    m.at(x, y, z, rnd() * 6, rr(-0.1, 0.1), rr(-0.12, 0.12));
    m.cyl("#efe8d8", 0, 1.5, 0, 0.05, 0.05, 3.2, o);
    for (let k = 0; k < 8; k++) {
      const g = new THREE.ConeGeometry(1.9, 0.75, 2, 1, true, (k * TAU) / 8, TAU / 8);
      m.add(g, k % 2 ? c : "#f7f1e4", 0, 3, 0, { l: L.plaster });
      const g2 = g.clone();
      g2.scale(-1, 1, 1);
      m.add(g2, k % 2 ? c : "#f7f1e4", 0, 2.99, 0, { l: L.plaster });
    }
    m.box(pick(["#f3efe4", c, "#7fb6c4"]), 1.7, 0.05, 0.5, 1, 0.05, 2.1, { l: L.plaster });
    m.at();
  }
  for (let i = 0; i < 6; i++) {
    const x = 402 + i * 1.5,
      z = 262 + i * 0.4,
      y = ground(x, z),
      g = new THREE.SphereGeometry(1, 14, 10);
    m.add(g, ["#f0b23e", "#e2574c", "#f3efe4", "#2f8fa8", "#e98a9c", "#7fb069"][i], x, y + 1.35, z, {
      s: [0.33, 1.5, 0.06],
      r: [0.16, 0.3 + i * 0.1, 0.05],
      l: L.plaster,
    });
  }
  m.box("#f3efe4", 398, ground(398, 440) + 4, 440, 3.4, 2.4, 3, { l: L.plaster });
  m.box("#e2574c", 398, ground(398, 440) + 5.4, 440, 4.4, 0.25, 4, { l: L.plaster });
  for (const a of [-1, 1])
    for (const b of [-1, 1]) m.rod("#d9cfbb", [398 + a * 1.9, ground(398, 440) - 0.5, 440 + b * 1.7], [398 + a * 1.3, ground(398, 440) + 3, 440 + b * 1.2], 0.13, o);
  flush(m, {});
}
function trail() {
  const m = new Mass(),
    o = { l: L.wood };
  for (let i = 2; i < TRAIL.length - 1; i += 2) {
    const [x, z] = TRAIL[i],
      [a, b] = TRAIL[i + 1],
      dx = a - x,
      dz = b - z,
      l = Math.hypot(dx, dz) || 1;
    for (const s of [-1]) {
      const X = x - (dz / l) * s * -3,
        Z = z + (dx / l) * s * -3,
        y = ground(X, Z),
        [q, w] = TRAIL[Math.min(i + 2, TRAIL.length - 1)],
        X2 = q - (dz / l) * s * -3,
        Z2 = w + (dx / l) * s * -3,
        y2 = ground(X2, Z2);
      m.cyl("#7a5f43", X, y + 0.5, Z, 0.12, 0.1, 1.5, { ...o, seg: 6 });
      m.rod("#8f7354", [X, y + 1.1, Z], [X2, y2 + 1.1, Z2], 0.06, { ...o, seg: 5 });
      m.rod("#8f7354", [X, y + 0.6, Z], [X2, y2 + 0.6, Z2], 0.05, { ...o, seg: 5 });
    }
  }
  flush(m);
}
function hollow() {
  const m = new Mass(),
    x = 582,
    z = -4,
    y = 9;
  m.cyl("#6d675e", x, y + 0.05, z, 3.4, 3.2, 0.5, { l: L.cobble, seg: 24 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    m.ball("#8d877d", x + Math.cos(a) * 1.5, y + 0.4, z + Math.sin(a) * 1.5, 0.42, { l: L.rock, d: 1 });
  }
  m.ball("#ffb04a", x, y + 0.8, z, 0.55, { e: 5, d: 1 });
  lamp(x, y + 2, z, 30, "#ffa85a", 1.7);
  for (let i = 0; i < 46; i++) {
    const a = rnd() * TAU,
      r = 10 + rnd() * 30,
      X = 594 + Math.cos(a) * r,
      Z = -4 + Math.sin(a) * r,
      g = ground(X, Z);
    if (g < 3 || (X > 570 && Math.hypot(X - 594, Z + 4) < 32)) continue;
    const h = g + rr(1.4, 9);
    m.ball(pick(["#ffd9a0", "#ffc98a", "#ffe7c0", "#ffd0b8"]), X, h, Z, 0.28, { e: rr(1.4, 2.6), d: 1, s: [1, 1.3, 1] });
  }
  flush(m);
}
function rim() {
  const m = new Mass();
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + rr(-0.05, 0.05),
      r = 27.4 + rr(-0.3, 0.9),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    extraRocks.push([x, ground(x, z) - 0.6 + 22 * 0, z, rr(1.3, 2.7), rnd()]);
  }
}
export const SPARKS = [];
export async function build() {
  frames();
  rim();
  colossus();
  town();
  coast();
  observatory();
  theatre();
  harbour();
  beach();
  trail();
  hollow();
  circle();
}
export function tick(T, cam) {
  if (BEAM.a)
    for (const k of [BEAM.a, BEAM.b]) {
      k.rotation.y = T * 0.32;
      k.updateMatrix();
      k.updateMatrixWorld(true);
    }
}
export const TERRACE = 22;
function circle() {
  const m = new Mass(),
    y = TERRACE;
  m.cyl("#b7aea0", 0, y - 0.6, 0, 27, 27.6, 1.2, { l: L.cobble, seg: 72 });
  m.cyl("#cfc6b4", 0, y + 0.08, 0, 9.4, 9.6, 0.3, { l: L.block, seg: 48 });
  m.ring("#8b8171", 0, y + 0.02, 0, 18, 0.22, { r: [Math.PI / 2, 0, 0], seg: 90 });
  flush(m);
}
