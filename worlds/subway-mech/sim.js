// Whole-body motion plan. Lengths are in units of 27.5 m; time runs in units of 3.55 s,
// which makes gravity here exactly 9.81 m/s2 for a robot half a kilometre tall.
// No key-framed body path: footsteps are planned,
// then the centre of mass is solved so the ground can actually hold the machine up.
function planMech(THREE, DATA) {
  const S = 1.105, G = 4.5;            // G: gravity in scene units, 27.5 m / (3.55 s)^2 * 4.5 = 9.81 m/s2
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = THREE.Quaternion;
  const L1 = 3.45 * S, L2 = 3.95 * S, SOLE = 1.235 * S, HIP = [1.65 * S, -.35 * S], LAT = 1.72 * S;
  const FPS = 60, dt = 1 / FPS;
  const time = { peel: 1.5, crouched: 9.0, stand0: 9.1, stand1: 11.4, walk: 11.5 };
  const N = DATA.parts, pi = Object.fromEntries(N.map((n, i) => [n, i]));
  // ---- mass and centre of each part, counted from the real cars bolted to it
  const mass = N.map(() => 0), cen = N.map(() => V(0, 0, 0));
  for (const c of DATA.cars) if (c[6] >= 0) { mass[c[6]]++; cen[c[6]].add(V(c[7], c[8], c[9])); }
  cen.forEach((c, i) => c.multiplyScalar(1 / mass[i]));
  const M = mass.reduce((a, b) => a + b);

  const mj = u => { u = Math.min(1, Math.max(0, u)); return u * u * u * (10 - 15 * u + 6 * u * u); };
  const lerp = (a, b, u) => a + (b - a) * u;
  // ---- footsteps
  const steps = [], feet = [{ x: 0, z: 0, yaw: 0 }, { x: 0, z: 0, yaw: 0 }];   // 0 right, 1 left
  const start = { x: -.30, z: .5 };
  let px = start.x, pz = start.z, yaw = 0, t = time.walk;
  const place = f => { const s = f ? 1 : -1; return { x: px + Math.cos(yaw) * s * LAT, z: pz - Math.sin(yaw) * s * LAT, yaw }; };
  feet[0] = place(0); feet[1] = place(1);
  const first = [{ ...feet[0] }, { ...feet[1] }];
  const seq = [[0, 0, 2.2], [3.1, 0, 2.0], [3.3, 0, 2.0], [3.3, 0, 2.0], [3.3, 0, 2.0], [2.6, -.22, 1.9], [1.0, -.34, 1.9], [0, -.30, 3.0]];
  let foot = 0; const DS = .5;
  for (const [d, dy, h] of seq) {
    yaw += dy; px += Math.sin(yaw) * d; pz += Math.cos(yaw) * d;
    const drop = Math.sqrt(2 * h / (1.5 * G)), sw = drop + .5 + h * .2;
    const s = { foot, h, t0: t + DS, t1: t + DS + sw, drop, v: 1.5 * G * drop, from: { ...feet[foot] }, to: place(foot) };
    feet[foot] = s.to; steps.push(s); t = s.t1; foot = 1 - foot;
  }
  time.pose = t + .5; time.sit0 = 1e3; time.sit1 = 1e3 + 1; time.fall = 1e3; time.end = t + 5.2;
  const n = Math.ceil(time.end * FPS) + 2;
  const footAt = (f, t) => {
    let p = first[f], out = { x: p.x, z: p.z, yaw: p.yaw, y: 0, pitch: 0, sw: 0 };
    for (const s of steps) {
      if (s.foot !== f || t < s.t0) continue;
      if (t >= s.t1) { out = { x: s.to.x, z: s.to.z, yaw: s.to.yaw, y: 0, pitch: 0, sw: 0 }; continue; }
      const a = t - s.t0, D = s.t1 - s.t0, up = D - s.drop, h = mj((a - .04) / (D * .86));
      const y = a < up ? s.h * mj(a / up) : s.h - .5 * 1.5 * G * (a - up) ** 2;   // powered drop at 1.5 g, not eased
      out = { x: lerp(s.from.x, s.to.x, h), z: lerp(s.from.z, s.to.z, h), yaw: lerp(s.from.yaw, s.to.yaw, h), y: Math.max(0, y), pitch: .34 * Math.sin(Math.PI * Math.min(1, a / (D * .8))) , sw: Math.sin(Math.PI * a / D) };
    }
    return out;
  };
  // ---- where the ground should push (the pressure point), always inside the planted feet
  const mid = (p) => { const o = .5 * S; return [p.x + Math.sin(p.yaw) * o, p.z + Math.cos(p.yaw) * o]; };
  const inner = (f, p) => { const m = mid(p), s = f ? -1 : 1, k = .30 * S; return [m[0] + Math.cos(p.yaw) * s * k, m[1] - Math.sin(p.yaw) * s * k]; };
  const ref = [new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i++) {
    const t = i * dt; let a = mid(footAt(0, t)), b = mid(footAt(1, t)), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = c;
    for (let k = 0; k < steps.length; k++) {
      const s = steps[k], st = 1 - s.foot, sup = inner(st, footAt(st, s.t0));
      const prev = k ? inner(steps[k - 1].foot === 0 ? 0 : 1, steps[k - 1].to) : null;
      const from = k ? inner(1 - steps[k - 1].foot, footAt(1 - steps[k - 1].foot, steps[k - 1].t0)) : (() => { const a = mid(first[0]), b = mid(first[1]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; })();
      const ts = s.t0 - DS;
      if (t >= ts && t < s.t0) { const u = mj((t - ts) / DS); r = [lerp(from[0], sup[0], u), lerp(from[1], sup[1], u)]; }
      else if (t >= s.t0 && t <= s.t1) r = sup;
    }
    const l = steps[steps.length - 1];
    if (t > l.t1) { const st = 1 - l.foot, sup = inner(st, footAt(st, l.t0)), u = mj((t - l.t1) / 1.0); r = [lerp(sup[0], c[0], u), lerp(sup[1], c[1], u)]; }
    ref[0][i] = r[0]; ref[1][i] = r[1];
  }
  // ---- knees and spine give on each landing: spring + damper hit by a short force pulse
  const sag = new Float64Array(n), nod = new Float64Array(n), jolt = new Float64Array(n);
  { let q = 0, v = 0, a = 0, w = 0; const sub = 8, h = dt / sub;
    for (let i = 0; i < n; i++) { sag[i] = q; nod[i] = a;
      for (let k = 0; k < sub; k++) { const t = i * dt + k * h; let f = 0;
        for (const s of steps) { const u = (t - s.t1 + .08) / .5; if (u > 0 && u < 1) f += s.v * .20 / .5 * 2 * Math.sin(Math.PI * u) ** 2; }
        if (!k) jolt[i] = f;
        v += (-f - 17 * q - 2 * .4 * 4.1 * v) * h; q += v * h;
        w += (f * .075 - 34 * a - 2 * .3 * 5.8 * w) * h; a += w * h; } } }
  const pelvisY = t => {
    const lo = 5.7 * S, hi = 7.9 * S;
    return t < time.sit0 ? lerp(lo, hi, mj((t - time.stand0) / (time.stand1 - time.stand0))) : lerp(hi, lo, mj((t - time.sit0) / (time.sit1 - time.sit0)));
  };
  // ---- pose from pelvis position
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
  const rot = (ax, a) => new Q().setFromAxisAngle(ax, a);
  const pose = (i, cx, cz, arm) => {
    const t = i * dt, F = [footAt(0, t), footAt(1, t)];
    const up = t < time.sit0 ? mj((t - time.stand0) / (time.stand1 - time.stand0)) : 1 - mj((t - time.sit0) / (time.sit1 - time.sit0));
    const roar = mj((t - time.pose) / 1.5) * (1 - mj((t - time.sit0 + .6) / 1.8));
    const y = pelvisY(t) + sag[i], yaw = (F[0].yaw + F[1].yaw) / 2, lift = F[1].sw - F[0].sw;
    const P = [], R = [];
    const set = (nm, p, q) => { P[pi[nm]] = p; R[pi[nm]] = q; };
    const qy = rot(Y, yaw + arm.twist * -.35), qp = qy.clone().multiply(rot(Z, .05 * lift)).multiply(rot(X, .12 + .3 * (1 - up)));
    const pp = V(cx, y, cz); set('pelvis', pp, qp);
    const lean = .02 + .42 * (1 - up) + nod[i] - .14 * roar;
    const qc = rot(Y, yaw + arm.twist).multiply(rot(Z, -.045 * lift)).multiply(rot(X, lean));
    const cp = V(0, 1.1 * S, 0).applyQuaternion(qp).add(pp); set('chest', cp, qc);
    const qh = rot(Y, yaw + arm.twist * .3).multiply(rot(X, lean * .35 + nod[i] * 1.6 - .1 * roar));
    set('head', V(0, 4.22 * S, 0).applyQuaternion(qc).add(cp), qh);
    let reach = 0;
    for (const f of [0, 1]) {
      const s = f ? 1 : -1, n = f ? 'L' : 'R', g = F[f];
      const qf = rot(Y, g.yaw).multiply(rot(X, g.pitch));
      const an = V(g.x, SOLE + g.y + Math.sin(g.pitch) * .9, g.z), hp = V(s * HIP[0], HIP[1], 0).applyQuaternion(qp).add(pp);
      const d = an.clone().sub(hp), D = d.length(), DD = Math.min(D, (L1 + L2) * .9985); reach = Math.max(reach, D / (L1 + L2));
      d.divideScalar(D);
      const kd = V(Math.sin(g.yaw + s * .10), 0, Math.cos(g.yaw + s * .10)); kd.addScaledVector(d, -kd.dot(d)).normalize();
      const ca = (L1 * L1 + DD * DD - L2 * L2) / (2 * L1 * DD), k = hp.clone().addScaledVector(d, L1 * ca).addScaledVector(kd, L1 * Math.sqrt(Math.max(0, 1 - ca * ca)));
      const limb = (a, b) => { const yy = a.clone().sub(b).normalize(), xx = V(0, 0, 0).crossVectors(yy, kd).normalize(), zz = V(0, 0, 0).crossVectors(xx, yy); return new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, yy, zz)); };
      set('thigh' + n, hp, limb(hp, k)); set('shin' + n, k, limb(k, an)); set('foot' + n, an, qf);
      const sh = V(s * 2.78 * S, 3.3 * S, 0).applyQuaternion(qc).add(cp);
      const qa = qc.clone().multiply(rot(Z, s * (lerp(.10, 1.45, roar) + arm.out))).multiply(rot(X, -arm.a[f] * (1 - roar))).multiply(rot(Y, s * 1.5 * roar));
      set('armU' + n, sh, qa);
      const el = V(s * .95 * S, -2.78 * S, 0).applyQuaternion(qa).add(sh), qe = qa.clone().multiply(rot(X, -arm.e[f]));
      set('armF' + n, el, qe); set('fist' + n, el, qe);
    }
    return { P, R, reach };
  };
  const comOf = o => { const c = V(0, 0, 0); N.forEach((_, k) => c.addScaledVector(cen[k].clone().applyQuaternion(o.R[k]).add(o.P[k]), mass[k] / M)); return c; };
  // centre-of-mass path from pressure point: c - (h/g) c'' = p  (tridiagonal solve over the whole performance)
  const solve = (p, K) => { const c = new Float64Array(n), d = new Float64Array(n), k = K / (dt * dt); c[0] = 0; d[0] = p[0];
    for (let i = 1; i < n - 1; i++) { const m = 1 + 2 * k - k * c[i - 1]; c[i] = k / m; d[i] = (p[i] + k * d[i - 1]) / m; }
    const x = new Float64Array(n); x[n - 1] = p[n - 1]; for (let i = n - 2; i >= 0; i--) x[i] = d[i] + c[i] * x[i + 1]; return x; };
  const p = [ref[0].slice(), ref[1].slice()], frames = new Float32Array(n * N.length * 7); let zmp, com, stats = {}, load;
  for (let pass = 0; pass < 5; pass++) {
    const cx = solve(p[0], 9.3 / G), cz = solve(p[1], 9.3 / G);
    // arms: driven pendulums with motor torque, dragged about by the body
    const arm = { a: [.3, .3], e: [.9, .9], va: [0, 0], ve: [0, 0], twist: 0, vt: 0, out: 0, vo: 0 };
    let off = [0, 0]; const pts = []; stats = { reach: 0 }; com = [];
    for (let i = 0; i < n; i++) {
      const t = i * dt; let o;
      for (let k = 0; k < 3; k++) { o = pose(i, cx[i] + off[0], cz[i] + off[1], arm); const c = comOf(o); off[0] += cx[i] - c.x; off[1] += cz[i] - c.z; }
      o = pose(i, cx[i] + off[0], cz[i] + off[1], arm); com.push(comOf(o)); stats.reach = Math.max(stats.reach, o.reach);
      pts.push(N.map((_, k) => cen[k].clone().applyQuaternion(o.R[k]).add(o.P[k])));
      N.forEach((_, k) => frames.set([o.P[k].x, o.P[k].y, o.P[k].z, o.R[k].x, o.R[k].y, o.R[k].z, o.R[k].w], (i * N.length + k) * 7));
      const F = [footAt(0, t), footAt(1, t)], yw = (F[0].yaw + F[1].yaw) / 2, j = Math.min(n - 2, Math.max(1, i));
      const ax = (cx[j + 1] - 2 * cx[j] + cx[j - 1]) / dt / dt, az = (cz[j + 1] - 2 * cz[j] + cz[j - 1]) / dt / dt, af = ax * Math.sin(yw) + az * Math.cos(yw);
      const fw = F.map(f => (f.x - cx[i]) * Math.sin(yw) + (f.z - cz[i]) * Math.cos(yw)), up = mj((t - time.stand0) / 3) * (1 - mj((t - time.sit0) / 3));
      const sub = 4, h = dt / sub, jl = jolt[i];
      for (let q = 0; q < sub; q++) {
        for (const f of [0, 1]) {
          const g = 1 - f, ta = lerp(.75, .12 + .22 * (fw[g] - fw[f]) / 2 + .35 * (F[g].sw), up), te = lerp(.75, .95 + .35 * F[g].sw, up);
          arm.va[f] += (11 * (ta - arm.a[f]) - 2 * .5 * 3.3 * arm.va[f] - af / (3.4 * S)) * h; arm.a[f] += arm.va[f] * h;
          arm.ve[f] += (26 * (te - arm.e[f]) - 2 * .32 * 5.1 * arm.ve[f] - jl * .3) * h; arm.e[f] += arm.ve[f] * h;
        }
        arm.vt += (14 * (.09 * (fw[0] - fw[1]) / 2 * up + .10 * (F[0].sw - F[1].sw) * up - arm.twist) - 2 * .6 * 3.7 * arm.vt) * h; arm.twist += arm.vt * h;
        arm.vo += (-24 * arm.out - 2 * .3 * 4.9 * arm.vo + jl * .09) * h; arm.out += arm.vo * h;
      }
    }
    // true pressure point from every part's acceleration, then feed the error back
    zmp = [new Float64Array(n), new Float64Array(n)]; load = new Float64Array(n).fill(1);
    for (let i = 0; i < n; i++) { const j = Math.min(n - 3, Math.max(2, i)); let a = 0, b = 0, w = 0;
      N.forEach((_, k) => { const A = pts[j - 2][k], B = pts[j][k], C = pts[j + 2][k], q = 4 * dt * dt, m = mass[k], X = (A.x - 2 * B.x + C.x) / q, YY = (A.y - 2 * B.y + C.y) / q + G, Zz = (A.z - 2 * B.z + C.z) / q;
        a += m * (B.x * YY - B.y * X); b += m * (B.z * YY - B.y * Zz); w += m * YY; });
      zmp[0][i] = a / w; zmp[1][i] = b / w; load[i] = w / M / G; }
    if (pass < 4) for (const a of [0, 1]) { const e = new Float64Array(n); for (let i = 0; i < n; i++) e[i] = ref[a][i] - zmp[a][i];
      for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = -7; k <= 7; k++) { const j = i + k; if (j >= 0 && j < n) { const g = Math.exp(-k * k / 18); s += Math.max(-1.5, Math.min(1.5, e[j])) * g; w += g; } } p[a][i] += .7 * s / w; } }
  }
  const K = N.length, qa = new Q(), qb = new Q();
  const sample = (t, P, R) => { const f = Math.min(n - 2, Math.max(0, t * FPS)), i = f | 0, u = f - i;
    for (let k = 0; k < K; k++) { const a = (i * K + k) * 7, b = a + K * 7, A = frames;
      P[k].set(lerp(A[a], A[b], u), lerp(A[a + 1], A[b + 1], u), lerp(A[a + 2], A[b + 2], u));
      qa.set(A[a + 3], A[a + 4], A[a + 5], A[a + 6]); qb.set(A[b + 3], A[b + 4], A[b + 5], A[b + 6]); R[k].copy(qa).slerp(qb, u); } };
  return { S, G, SOLE, time, steps, start, sample, footAt, zmp, ref, com, load, stats, mass, M, n, dt, mj, lerp };
}
if (typeof module !== 'undefined') module.exports = planMech;
