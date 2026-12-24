/* app.js: camera, touch, handles, tools */
{
const $ = i => document.getElementById(i), cv = $('view'), hs = $('hs'), tray = $('tray'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let vols = [], links = [], sel = 0, tab = 'schemes', scheme = 'estate', brush = 'loggia', size = 'bay', bridging = false, schemeSeed = .5;
const meshes = new Map(), by = id => vols.find(v => v.id == id);
initScene(cv); S.con.shadowSide = THREE.DoubleSide;
const pickMat = new THREE.MeshBasicMaterial();

/* ---- drawing on demand ---- */
let need = true, W = 1, H = 1, dpr = Math.min(devicePixelRatio || 1, 2), slow = 0; const anims = [];
const cam = { t: V(0, 14, 0), th: .62, ph: 1.2, d: 120, T: null }, inset = { top: 54, bot: 0 };
function resize() { W = innerWidth; H = Math.max(120, innerHeight - $('dock').offsetHeight); cv.style.height = H + 'px'; S.r.setPixelRatio(dpr); S.r.setSize(W, H, false); need = true; }
function lens() {
  const c = S.cam; c.fov = W < H ? 38 : 30; c.aspect = W / H; c.setViewOffset(W, H, 0, (inset.bot - inset.top) / 2, W, H); const maxPh = Math.acos(clamp((1.7 - cam.t.y) / cam.d, -1, 1)); cam.ph = clamp(cam.ph, .12, maxPh);
  c.position.set(cam.t.x + cam.d * Math.sin(cam.ph) * Math.sin(cam.th), cam.t.y + cam.d * Math.cos(cam.ph), cam.t.z + cam.d * Math.sin(cam.ph) * Math.cos(cam.th)); c.lookAt(cam.t); c.updateProjectionMatrix(); c.updateMatrixWorld(); S.sky.position.copy(c.position); U.uCam.value.copy(c.position); U.uFogS.value = cam.d * (env.sky == 3 ? .72 : .92);
}
function bounds() { const b = new THREE.Box3(); for (const v of vols) for (const f of [0, v.nf - 1]) for (const p of footprint(v, f)) { b.expandByPoint(V(p[0], v.y, p[1])); b.expandByPoint(V(p[0], v.y + topH(v) + 3, p[1])); } if (b.isEmpty()) b.set(V(-15, 0, -15), V(15, 15, 15)); return b; }
function frame(th, ph, jump) {
  const b = bounds(), c = b.getCenter(V()), s = b.getSize(V()); c.y = s.y * .46; const fov = (W < H ? 38 : 30) * Math.PI / 180, vh = Math.max(200, H - inset.bot - inset.top), t = Math.tan(fov / 2), rh = Math.hypot(s.x, s.z) / 2 * (W < H ? .92 : .95), d = Math.max(rh / (t * W / H), (s.y * .56 + rh * .32) / (t * vh / H)) * 1.05 + rh * .35;
  const to = { t: c, th: th ?? cam.th, ph: ph ?? cam.ph, d: Math.min(d, 420) }; if (jump || calm) { Object.assign(cam, { th: to.th, ph: to.ph, d: to.d }); cam.t.copy(c); need = true; } else fly(to);
}
function fly(to, ms = 700) { const a = { t: cam.t.clone(), th: cam.th, ph: cam.ph, d: cam.d }; anims.push({ s: performance.now(), ms, k: 'cam', f: e => { const q = e * e * (3 - 2 * e); cam.t.lerpVectors(a.t, to.t, q); cam.th = lerp(a.th, to.th, q); cam.ph = lerp(a.ph, to.ph, q); cam.d = lerp(a.d, to.d, q); } }); }
let last = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (anims.length) { for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i], e = clamp((now - a.s) / a.ms, 0, 1); if (now >= a.s) a.f(e); if (e >= 1) { anims.splice(i, 1); a.end && a.end(); } } need = true; }
  if (!need) { last = 0; return; } need = false; draw();
  if (last) { const dt = now - last; slow = slow * .9 + (dt > 30 ? 1 : 0) * .1; if (slow > .75 && dpr > 1.2) { dpr = Math.max(1.2, dpr - .3); slow = 0; resize(); } } last = now;
}
function draw() { lens(); S.r.render(S.s, S.cam); placeHandles(); }

/* ---- building the scene from the list of blocks ---- */
function rebuild(v) {
  let m = meshes.get(v.id); const o = buildVolume(v); if (!m) { m = { g: new THREE.Group() }; meshes.set(v.id, m); S.vols.add(m.g); }
  for (const k of ['con', 'gls', 'pick']) if (m[k]) { m[k].geometry.dispose(); m.g.remove(m[k]); m[k] = null; }
  m.con = new THREE.Mesh(o.con, S.con); m.con.castShadow = m.con.receiveShadow = true; m.g.add(m.con); if (o.gls) { m.gls = new THREE.Mesh(o.gls, S.gls); m.g.add(m.gls); }
  m.pick = new THREE.Mesh(o.pick, pickMat); m.pick.visible = false; m.pick.userData = { id: v.id, info: o.info }; m.g.add(m.pick); m.bush = o.bush; m.on = !!v.on; seat(v);
}
function seat(v) { const m = meshes.get(v.id); m.g.position.set(v.x, v.y, v.z); m.g.rotation.y = v.rot; m.g.updateMatrixWorld(true); }
let jm = [], dressT = 0;
function layout(full = true) {
  const done = new Set(), go = v => { if (done.has(v.id)) return; done.add(v.id); const p = v.on && by(v.on); if (p) { go(p); v.y = p.y + topH(p); } else { v.on = 0; v.y = 0; } }; vols.forEach(go);
  for (const [id, m] of meshes) if (!by(id)) { S.vols.remove(m.g); m.con.geometry.dispose(); m.gls && m.gls.geometry.dispose(); m.pick.geometry.dispose(); meshes.delete(id); }
  for (const v of vols) { const m = meshes.get(v.id); if (!m || m.on != !!v.on) rebuild(v); else seat(v); }
  const j = buildJoints(vols, links); for (const m of jm) { m.geometry.dispose(); S.joints.remove(m); } jm = []; if (j.con) { const m = new THREE.Mesh(j.con, S.con); m.castShadow = m.receiveShadow = true; S.joints.add(m); jm.push(m); } if (j.gls) { const m = new THREE.Mesh(j.gls, S.gls); S.joints.add(m); jm.push(m); }
  const now = performance.now(); if (full || now - dressT > 160) { dressT = now; const vb = j.bush.slice(); for (const v of vols) { const m = meshes.get(v.id), c = Math.cos(v.rot), s = Math.sin(v.rot); for (const b of m.bush) vb.push([b[0] * c + b[2] * s + v.x, b[1] + v.y, -b[0] * s + b[2] * c + v.z, b[3]]); } dressSite(vols, vb); }
  const b = bounds(), c = b.getCenter(V()), r = b.getSize(V()).length() / 2; fitShadow(c, clamp(r + 14, 40, 130)); outline(); S.r.shadowMap.needsUpdate = true; need = true;
}
function outline(ghost) {
  const v = by(sel), p = [], L = (a, b) => p.push(a.x, a.y, a.z, b.x, b.y, b.z);
  if (v && !bridging && tab != 'schemes') { const g = ghost || v, ring = (f, y) => footprint(g, f).map(q => V(q[0], g.y + y, q[1])), lo = ring(0, 0), hi = ring(g.nf - 1, g.topY ?? topH(g)); for (const r of [lo, hi]) r.forEach((a, i) => L(a, r[(i + 1) % r.length])); const n = lo.length / 2, cs = [0, n - 1, n, lo.length - 1]; let prev = cs.map(i => lo[i]); const st = g.twist ? Math.min(g.nf, 12) : 1; for (let k = 1; k <= st; k++) { const f = Math.round((g.nf - 1) * k / st), r = k == st ? hi : ring(f, baseH(g) + f * FLR); cs.forEach((i, j) => { L(prev[j], r[i]); }); prev = cs.map(i => r[i]); } }
  S.lines.geometry.dispose(); S.lines.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); S.lines.visible = p.length > 0; need = true;
}

/* ---- undo, saving ---- */
const pack = () => JSON.stringify({ v: vols.map(v => { const o = {}; for (const k in v) if (k[0] != '_') o[k] = v[k]; return o; }), l: links, s: siteSeed, k: scheme });
let hist = [], at = -1; const KEY = 'brutalist-builder-1';
function store() { try { localStorage.setItem(KEY, JSON.stringify({ w: hist[at], env })); } catch (e) { } }
function commit() { const s = pack(); if (s != hist[at]) { hist = hist.slice(Math.max(0, at - 60), at + 1); hist.push(s); at = hist.length - 1; } store(); tools(); }
function load(s, keep) { const o = JSON.parse(s); vols = o.v; links = o.l; scheme = o.k; nextId = Math.max(nextId, ...vols.map(v => v.id + 1), 1); if (o.s != siteSeed || !lawns.length) seedSite(o.s); if (!by(sel)) sel = 0; for (const v of vols) { v.on && !by(v.on) && (v.on = 0); if (v.on) v.y = 1; rebuild(v); } layout(); }
function step(d) { if (at + d < 0 || at + d >= hist.length) return; at += d; load(hist[at]); store(); ui(); }
const tools = () => { $('undo').disabled = at <= 0; $('redo').disabled = at >= hist.length - 1; };

/* ---- growing a scheme ---- */
function make(key, seed) { const R = rng(seed), o = SCHEMES[key][1](R); o.v.forEach((v, i) => v.seed = hash(seed * 1e6, i)); return o; }
function grow(key, seed = Math.random(), first) {
  scheme = key; schemeSeed = seed; const o = make(key, seed); vols = o.v; links = o.l; sel = 0; bridging = false; seedSite(hash(seed * 1e6, 99)); for (const v of vols) if (v.on) v.y = 1; layout(); commit(); ui();
  frame(cam.th, clamp(cam.ph, 1.2, 1.42), first); rise(vols);
}
function rise(list) {
  if (calm) return; const top = Math.max(1, ...list.map(v => v.y)); S.joints.visible = list.length < 2; const now = performance.now(); let endAt = 0;
  list.forEach((v, i) => { const m = meshes.get(v.id); if (!m) return; const dl = list.length > 1 ? v.y / top * 420 + i * 28 : 0, ms = list.length > 1 ? 520 : 380; m.g.scale.y = .001; endAt = Math.max(endAt, dl + ms); anims.push({ s: now + dl, ms, k: 'rise', f: e => { const q = 1 - Math.pow(1 - e, 3); m.g.scale.y = Math.max(.001, q + Math.sin(e * Math.PI) * .035); S.r.shadowMap.needsUpdate = true; }, end: () => { m.g.scale.y = 1; S.r.shadowMap.needsUpdate = true; } }); });
  anims.push({ s: now + endAt, ms: 1, k: 'rise', f() { }, end: () => { S.joints.visible = true; S.r.shadowMap.needsUpdate = true; } });
}
const stopRise = () => { for (let i = anims.length - 1; i >= 0; i--) if (anims[i].k == 'rise') anims.splice(i, 1); for (const m of meshes.values()) m.g.scale.y = 1; S.joints.visible = true; S.r.shadowMap.needsUpdate = true; need = true; };

/* ---- picking ---- */
const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
function aim(x, y) { lens(); nd.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(nd, S.cam); }
function pickAt(x, y, skip) { aim(x, y); const list = []; for (const [id, m] of meshes) if (!skip || !skip.has(id)) list.push(m.pick); const h = ray.intersectObjects(list, false)[0]; if (!h) return null; const u = h.object.userData, q = u.info[h.faceIndex >> 1]; return { id: u.id, s: q[0], f: q[1], i: q[2], p: h.point, d: h.distance }; }
function onPlane(x, y, h) { aim(x, y); const o = ray.ray.origin, d = ray.ray.direction; if (Math.abs(d.y) < 1e-4) return null; const t = (h - o.y) / d.y; return t > 0 && t < 900 ? o.clone().addScaledVector(d, t) : null; }
const proj = p => { const q = p.clone().project(S.cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, z: q.z }; };
/* how far a finger move goes along a direction in the scene, in metres */
function axis(p, dir) { lens(); const a = proj(p), b = proj(p.clone().add(dir)); let x = b.x - a.x, y = b.y - a.y; const per = H / (2 * Math.tan(S.cam.fov * Math.PI / 360) * S.cam.position.distanceTo(p)), len = Math.hypot(x, y); if (len < per * .3) { const to = dir.dot(S.cam.position.clone().sub(p)) > 0 ? 1 : -1; x = 0; y = to * per * .5; } const l2 = x * x + y * y; return (dx, dy) => (dx * x + dy * y) / l2; }

/* ---- edits ---- */
const say = t => { $('read').textContent = t; $('read').classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => $('read').classList.remove('on'), 1100); };
const plural = (n, w) => n + ' ' + w + (n == 1 ? '' : 's'), dims = v => `${plural(v.nf, 'floor')} · ${Math.round(v.nx * BAY)} × ${Math.round(v.nz * BAY)} m · ${Math.round(v.y + topH(v))} m high`;
const kids = id => { const s = new Set([id]); let n; do { n = s.size; for (const v of vols) if (v.on && s.has(v.on)) s.add(v.id); } while (s.size > n); return s; };
const copy = v => ({ ...v, step: v.step.slice(), ov: v.ov });
const budget = v => (v.nx + v.nz) * 2 * v.nf;
function pull(v, z, s, n) { /* z is the block as it was when the drag began */
  if (s == 4) { let nf = clamp(z.nf + n, 1, 60); while (nf > z.nf && (z.nx + z.nz) * 2 * nf > 2400) nf--; v.nf = nf; return; }
  const ax = s & 1 ? 'nx' : 'nz', ox = s & 1 ? 'ox' : 'oz'; let t = clamp(z[ax] + n, 1, ax == 'nx' ? 40 : 24); if (ax == 'nx' && z.bend) t = Math.min(t, Math.floor(6.12 / Math.abs(z.bend) / BAY)); if (ax == 'nz' && z.bend) t = Math.min(t, Math.max(1, Math.floor((1 / Math.abs(z.bend) - 2.4) * 2 / BAY))); while (t > z[ax] && ((s & 1 ? t + z.nz : z.nx + t) * 2 * z.nf > 2400)) t--;
  const k = t - z[ax], sg = s < 2 ? 1 : -1; v[ax] = t; v[ox] = z[ox] - (sg < 0 ? k : 0); const c = wpPlan(z, s & 1 ? sg * k * BAY / 2 : 0, 0, s & 1 ? 0 : sg * k * BAY / 2, 0); v.x = c.x; v.z = c.z; v.rot = z.rot + (s & 1 ? sg * k * BAY / 2 * (z.bend || 0) : 0);
}
let drag = null; /* {move(x,y), end(), cancel()} */
function startPull(v, s, x, y, p) {
  const z = copy(v), dir = s == 4 ? V(0, 1, 0) : wp(v, s, 0, 0, 1).sub(wp(v, s, 0, 0, 0)).normalize(), ax = axis(p, dir), u = s == 4 ? FLR : BAY; let n0 = 0, was = '';
  return { move(X, Y) { const m = ax(X - x, Y - y) / u, n = Math.round(m); if (n != n0) { n0 = n; pull(v, z, s, n); const k = v.nx + ',' + v.nz + ',' + v.nf; if (k != was) { was = k; rebuild(v); layout(false); say(dims(v)); } } const g = copy(z), lim = pullLimit(z, v, s, m); if (s == 4) g.topY = topH({ ...z, nf: 0 }) + lim * FLR; else { pullGhost(g, z, s, lim); } outline(g); }, end() { layout(); commit(); }, cancel() { Object.assign(v, z); rebuild(v); layout(); } };
}
const pullLimit = (z, v, s, m) => { const a = s == 4 ? 'nf' : s & 1 ? 'nx' : 'nz'; return clamp(z[a] + m, v[a] - .6, v[a] + .6); };
function pullGhost(g, z, s, t) { const ax = s & 1 ? 'nx' : 'nz', k = t - z[ax], sg = s < 2 ? 1 : -1; g[ax] = t; const c = wpPlan(z, s & 1 ? sg * k * BAY / 2 : 0, 0, s & 1 ? 0 : sg * k * BAY / 2, 0); g.x = c.x; g.z = c.z; g.rot = z.rot + (s & 1 ? sg * k * BAY / 2 * (z.bend || 0) : 0); }

/* move: over the ground it slides and clicks to its neighbours, over a roof it stacks, over a wall it parks alongside */
function startMove(v, x, y, fresh) {
  const set = kids(v.id), z = new Map([...set].map(i => [i, copy(by(i))])), o = copy(v), h = onPlane(x, y, v.y), off = fresh || !h ? V() : h.sub(V(v.x, v.y, v.z)); let lastK = '';
  return {
    move(X, Y) {
      const q = pickAt(X, Y - (fresh ? 30 : 0), set); let nx, nz, on = 0, w = q && by(q.id);
      if (w && q.s == 4) { on = w.id; nx = q.p.x; nz = q.p.z; const c = Math.cos(w.rot), s = Math.sin(w.rot), dx = nx - w.x, dz = nz - w.z, g = BAY / 2, a = Math.round((dx * c - dz * s) / g) * g, b = Math.round((dx * s + dz * c) / g) * g; nx = w.x + a * c + b * s; nz = w.z - a * s + b * c; }
      else { const p = onPlane(X, Y - (fresh ? 30 : 0), 0); if (!p) return; nx = clamp(p.x - off.x, -95, 95); nz = clamp(p.z - off.z, -95, 66); [nx, nz] = snapTo(v, nx, nz, set); }
      const k = nx.toFixed(2) + nz.toFixed(2) + on; if (k == lastK) return; lastK = k; const chg = v.on != on; if (chg && on) say('Stacked on top'); v.on = on; for (const i of set) if (i != v.id) { const a = by(i), b = z.get(i); a.x = b.x + nx - o.x; a.z = b.z + nz - o.z; } v.x = nx; v.z = nz; if (chg) v.y = on ? 1 : 0; layout(false);
    }, end() { layout(); if (!calm) { const m = meshes.get(v.id); anims.push({ s: performance.now(), ms: 260, k: 'rise', f: e => { m.g.scale.y = 1 - Math.sin(e * Math.PI) * .03; S.r.shadowMap.needsUpdate = true; }, end: () => { m.g.scale.y = 1; } }); } commit(); }, cancel() { if (fresh) { vols = vols.filter(a => a != v); sel = 0; } else for (const [i, b] of z) Object.assign(by(i), b); for (const i of set) by(i) && rebuild(by(i)); layout(); ui(); }
  };
}
function snapTo(v, x, z, set) {
  const g = BAY / 4; let rx = Math.round(x / g) * g, rz = Math.round(z / g) * g; const q = Math.PI / 2;
  for (const w of vols) { if (set.has(w.id) || w.on || w.bend || v.bend) continue; const t = (v.rot - w.rot) / q; if (Math.abs(t - Math.round(t)) > .01) continue; const sw = Math.round(t) & 1, hw = w.nx * BAY / 2, hd = w.nz * BAY / 2, vw = (sw ? v.nz : v.nx) * BAY / 2, vd = (sw ? v.nx : v.nz) * BAY / 2, c = Math.cos(w.rot), s = Math.sin(w.rot), dx = x - w.x, dz = z - w.z; let a = dx * c - dz * s, b = dx * s + dz * c; if (Math.abs(a) > hw + vw + 2 || Math.abs(b) > hd + vd + 2) continue; const near = (p, L) => { let m = null; for (const l of L) if (Math.abs(p - l) < 1.7 && (m === null || Math.abs(p - l) < Math.abs(p - m))) m = l; return m; }; const na = near(a, [hw + vw, -hw - vw, hw - vw, vw - hw, 0]), nb = near(b, [hd + vd, -hd - vd, hd - vd, vd - hd, 0]); if (na === null && nb === null) continue; if (na !== null) a = na; if (nb !== null) b = nb; return [w.x + a * c + b * s, w.z - a * s + b * c]; }
  return [rx, rz];
}
function startTurn(v, x, y) { const set = kids(v.id), z = new Map([...set].map(i => [i, copy(by(i))])), c = proj(V(v.x, v.y, v.z)), a0 = Math.atan2(y - c.y, x - c.x); let was = 0; return { move(X, Y) { const a = Math.atan2(Y - c.y, X - c.x), st = Math.PI / 12, r = Math.round(-(a - a0) / st) * st; if (r == was) return; was = r; for (const [i, b] of z) { const w = by(i), dx = b.x - v.x, dz = b.z - v.z, C = Math.cos(r), s = Math.sin(r); w.rot = b.rot + r; if (w != v) { w.x = v.x + dx * C + dz * s; w.z = v.z - dx * s + dz * C; } } layout(false); say('Turned ' + Math.round(((v.rot * 180 / Math.PI) % 360 + 360) % 360) + '°'); }, end() { layout(); commit(); }, cancel() { for (const [i, b] of z) Object.assign(by(i), b); layout(); } }; }
function startSculpt(v, kindOf, s, x, y, p) {
  const z = copy(v), un = { cancel() { Object.assign(v, z); rebuild(v); layout(); }, end() { layout(); commit(); } }; let was = ''; const go = (k, t) => { if (k == was) return; was = k; rebuild(v); layout(false); say(t); };
  if (kindOf == 'step') { const ax = axis(p, wp(v, s, 0, 0, 1).sub(wp(v, s, 0, 0, 0)).normalize()), n = Math.max(1, v.nf - 1); return { ...un, move(X, Y) { const t = clamp(Math.round((z.step[s] - ax(X - x, Y - y) / n) / .3) * .3, -1.8, 3); v.step = z.step.slice(); v.step[s] = Math.abs(t) < .05 ? 0 : t; go('' + v.step, t > .05 ? `Steps back ${t.toFixed(1)} m a floor` : t < -.05 ? `Leans out ${(-t).toFixed(1)} m a floor` : 'Straight up'); } }; }
  if (kindOf == 'twist') return { ...un, move(X) { const t = clamp(Math.round((z.twist + (X - x) * .7) / 5) * 5, -270, 270); v.twist = t; go('' + t, `Twist ${t}°`); } };
  if (kindOf == 'bend') { const L = v.nx * BAY, ax = axis(p, wp(v, 0, 0, 0, 1).sub(wp(v, 0, 0, 0, 0)).normalize()), lim = Math.min(6.12 / L, 1 / (v.nz * BAY / 2 + 2.4)); return { ...un, move(X, Y) { let a = z.bend * L + ax(X - x, Y - y) * 8 / L * 1.1; a = Math.round(a / .1) * .1; if (Math.abs(a) < .15) a = 0; const k = clamp(a / L, -lim, lim); v.bend = k; go(k.toFixed(4), k ? `Curve ${Math.abs(Math.round(k * L * 180 / Math.PI))}°` : 'Straight'); } }; }
  const ax = axis(p, V(0, 1, 0)); return { ...un, move(X, Y) { const t = clamp(Math.round(z.lift + ax(X - x, Y - y) / 2.6), 0, 6); v.lift = t; go('' + t, t ? `Raised on legs, ${baseH(v).toFixed(1)} m clear` : 'Sits on the ground'); } };
}
function paint(v, s, f, i) {
  if (i < -90 || f < 0) return false; const set = (F, I) => { const k = s + '|' + F + '|' + I; if (ov[k] == brush) return; ov[k] = brush; ch = true; }; let ov = { ...v.ov }, ch = false; const n = s & 1 ? v.nz : v.nx, o = (s & 1 ? v.oz : v.ox) || 0;
  if (size == 'all') { if (v.A == brush && v.B == brush && !Object.keys(ov).length && (v.E == '-' || v.E == brush)) return true; v.A = v.B = brush; v.E = '-'; v.ov = {}; return 'new'; }
  if (size == 'bay') set(f, i); if (size == 'floor') for (let q = -4; q < n + 4; q++) set(f, q + o); if (size == 'column') for (let q = 0; q < v.nf; q++) set(q, i); if (size == 'wall') for (let q = 0; q < v.nf; q++) for (let j = 0; j < n; j++) set(q, j + o); v.ov = ov; return ch ? 'new' : true;
}
function startPaint(h) { const before = pack(); const go = h => { const v = by(h.id); if (paint(v, h.s, h.f, h.i) == 'new') { rebuild(v); S.r.shadowMap.needsUpdate = true; need = true; } }; go(h); return { move(X, Y) { const q = pickAt(X, Y); if (q && q.s < 4) go(q); }, end() { layout(); commit(); }, cancel() { load(before); } }; }
function startBridge(h) {
  const a = by(h.id), side = q => { const v = by(q.id), n = q.s & 1 ? v.nz : v.nx, o = (q.s & 1 ? v.oz : v.ox) || 0, c = q.i < -90 ? .5 : (q.i - o + .5) / n; return [q.s, q.s == 0 || q.s == 3 ? c : 1 - c]; }, [sa, ta] = side(h), from = h.p.clone(); let L = null;
  return { move(X, Y) { const q = pickAt(X, Y, new Set([a.id])); links = links.filter(l => l != L); L = null; let to; if (q && q.s < 4) { const [sb, tb] = side(q); L = { a: a.id, sa, ta, b: q.id, sb, tb, f: Math.max(0, h.f) }; links.push(L); to = q.p; } else { aim(X, Y); to = ray.ray.at(from.distanceTo(S.cam.position), V()); } layout(false); S.lines.geometry.dispose(); S.lines.geometry = new THREE.BufferGeometry().setFromPoints([from, to]); S.lines.visible = !L; need = true; }, end() { S.lines.visible = false; layout(); if (L) { say('Bridge built'); commit(); } }, cancel() { links = links.filter(l => l != L); layout(); } };
}

/* ---- handles ---- */
const IC = { arrow: 'M4 10h12M11 5l5 5-5 5', move: 'M10 2v16M2 10h16M7.5 4.5 10 2l2.5 2.5M7.5 15.5 10 18l2.5-2.5M4.5 7.5 2 10l2.5 2.5M15.5 7.5 18 10l-2.5 2.5', turn: 'M16 10a6 6 0 1 1-2-4.5M14.5 2v4h-4', step: 'M3 17h4v-4h4V9h4V4', twist: 'M3 7c4-4 10-4 14 0M17 3v4h-4M17 13c-4 4-10 4-14 0M3 17v-4h4', bend: 'M3 14C5 5 15 5 17 14M10 3v5' };
let hl = [];
function handles() {
  const v = by(sel); hs.innerHTML = ''; hl = []; if (!v || bridging) return; const add = (k, ic, pos, dir, on, name, cls, spin) => { const b = document.createElement('button'); b.setAttribute('aria-label', name); if (cls) b.className = cls; b.innerHTML = `<svg width="20" height="20" viewBox="0 0 20 20"><path d="${IC[ic]}"/></svg>`; hs.append(b); const h = { k, b, pos, dir, spin }; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (pts.size) return; stopRise(); const p = pos(); drag = on(e.clientX, e.clientY, p); begin(e, drag, b); }; hl.push(h); };
  const N = s => wp(v, s, 0, 0, 1).sub(wp(v, s, 0, 0, 0)).normalize(), up = () => V(0, 1, 0), tp = () => v.y + topH(v);
  if (tab == 'shape' || tab == 'add') {
    for (let s = 0; s < 4; s++) add('p' + s, 'arrow', () => wp(v, s, 0, baseH(v) + v.nf * FLR * .5, 0, v.nf >> 1), () => N(s), (x, y, p) => startPull(v, s, x, y, p), 'Pull this wall', '', 1);
    add('top', 'arrow', () => { const p = wpPlan(v, 0, 0, 0, v.nf - 1); p.y = tp() + 1; return p; }, up, (x, y, p) => startPull(v, 4, x, y, p), 'Pull the roof', '', 1);
    add('move', 'move', () => base(v, 0), () => V(0, -1, 0), (x, y) => startMove(v, x, y), 'Move or stack', 'dark'); add('turn', 'turn', () => base(v, 1), () => V(0, -1, 0), (x, y) => startTurn(v, x, y), 'Turn', 'dark');
  }
  if (tab == 'sculpt') {
    if (v.nf > 1) { for (let s = 0; s < 4; s++) add('s' + s, 'step', () => wp(v, s, 0, topH(v), 0, v.nf - 1), () => N(s), (x, y, p) => startSculpt(v, 'step', s, x, y, p), 'Step or lean this wall'); add('tw', 'twist', () => { const p = wpPlan(v, 0, 0, 0, v.nf - 1); p.y = tp() + 5; return p; }, up, (x, y, p) => startSculpt(v, 'twist', 0, x, y, p), 'Twist', 'dark'); }
    if (v.nx > 3) add('bend', 'bend', () => wp(v, 0, 0, baseH(v) + v.nf * FLR * .3, 0, 0), () => N(0), (x, y, p) => startSculpt(v, 'bend', 0, x, y, p), 'Bend', 'dark');
    if (!v.on) add('lift', 'arrow', () => { const p = base(v, 1); p.y += baseH(v); return p; }, up, (x, y, p) => startSculpt(v, 'lift', 0, x, y, p), 'Raise on legs', '', 1);
  }
}
/* the base corner nearest the viewer, or the middle of the nearest wall */
function base(v, corner) { let best = null, bd = 1e9; const c = S.cam.position, r = rect(v, 0); if (corner) { let k = null; for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]]) { const p = wpPlan(v, x, 0, z), d = p.distanceTo(c); if (d < bd) { bd = d; best = p; } } return best; } for (let s = 0; s < 4; s++) { const p = wp(v, s, 0, 0, 0), d = p.distanceTo(c) - wp(v, s, 0, 0, 1).sub(p).dot(c.clone().sub(p).normalize()) * 12; if (d < bd) { bd = d; best = p; } } return best; }
function placeHandles() {
  const placed = []; for (const h of hl) {
    const p = h.pos(), d = h.dir(), to = S.cam.position.clone().sub(p).normalize(), a = proj(p), b = proj(p.clone().addScaledVector(d, 2)); let x = b.x - a.x, y = b.y - a.y; const l = Math.hypot(x, y) || 1; x /= l; y /= l; const face = d.dot(to), side = h.k[0] == 'p' || (h.k[0] == 's' && h.k != 'sculpt') || h.k == 'bend'; let show = a.z < 1 && !(side && face < .06); if (h.b.classList.contains('act')) show = true;
    const off = side ? 14 + 16 * Math.min(1, l / 40) : 30; let X = a.x + x * off, Y = a.y + y * off; for (let t = 0; t < 4; t++) for (const q of placed) { const dx = X - q[0], dy = Y - q[1], m = Math.hypot(dx, dy); if (m < 46) { const g = (46 - m) || 46; X += (m ? dx / m : 1) * g; Y += (m ? dy / m : 0) * g; } }
    if (show) { X = clamp(X, 28, W - 28); Y = clamp(Y, 84, H - inset.bot - 28); placed.push([X, Y]); } h.b.style.display = show ? '' : 'none'; h.b.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; if (h.spin) h.b.firstChild.style.transform = `rotate(${(Math.atan2(y, x) * 57.3).toFixed(1)}deg)`;
  }
}

/* ---- touch and mouse ---- */
const pts = new Map(); let g0 = null, press = null;
function begin(e, d, el) { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); press = { id: e.pointerId, live: true }; drag = d; if (el) el.classList.add('act'); hs.classList.add('drag'); }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); stopRise(); try { cv.setPointerCapture(e.pointerId); } catch (q) { } pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size == 2) { if (drag) { drag.cancel(); drag = null; endDrag(); } press = null; g0 = null; return; } if (pts.size > 2) return;
  for (let i = anims.length - 1; i >= 0; i--) if (anims[i].k == 'cam') anims.splice(i, 1);
  const h = pickAt(e.clientX, e.clientY), pan = e.button == 2 || e.button == 1 || e.shiftKey; press = { id: e.pointerId, x: e.clientX, y: e.clientY, h, go: false, pan };
  if (pan) press.act = 'pan'; else if (tab == 'facade' && !bridging && h && h.s < 4 && h.i > -90) press.act = 'paint'; else if (bridging && h && h.s < 4) press.act = 'bridge'; else if (h && h.id == sel && (tab == 'shape' || tab == 'sculpt' || tab == 'add')) press.act = 'pull'; else press.act = 'orbit';
});
addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pts.size == 2) { const [a, b] = [...pts.values()], c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), r: Math.atan2(a.y - b.y, a.x - b.x) }; if (g0) { zoom(g0.d / Math.max(20, c.d)); panBy(c.x - g0.x, c.y - g0.y); let r = c.r - g0.r; if (r > 3) r -= TAU; if (r < -3) r += TAU; cam.th += r; } g0 = c; need = true; return; }
  if (!press || press.id != e.pointerId) return; if (drag) { drag.move(e.clientX, e.clientY); need = true; return; }
  if (!press.go) { if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < (e.pointerType == 'mouse' ? 3 : 7)) return; press.go = true; const v = press.h && by(press.h.id); if (press.act == 'pull') { drag = startPull(v, press.h.s, press.x, press.y, press.h.p); hs.classList.add('drag'); } if (press.act == 'paint') { if (sel != v.id) { sel = v.id; outline(); handles(); } drag = startPaint(press.h); } if (press.act == 'bridge') drag = startBridge(press.h); if (drag) { drag.move(e.clientX, e.clientY); return; } }
  if (press.act == 'pan') panBy(dx, dy); else { cam.th -= dx * .0075; cam.ph -= dy * .006; } need = true;
});
function lift(e) {
  if (!pts.delete(e.pointerId)) return; g0 = null; if (drag && press && press.id == e.pointerId) { const d = drag; drag = null; e.type == 'pointercancel' ? d.cancel() : d.end(); endDrag(); press = null; return; }
  if (press && press.id == e.pointerId && !press.go && !press.live && e.type == 'pointerup') tap(press.h); press = null;
}
addEventListener('pointerup', lift); addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
function endDrag() { hs.classList.remove('drag'); for (const h of hl) h.b.classList.remove('act'); outline(); ui(); }
function tap(h) { if (!$('light').hidden || !$('out').hidden) return closePanels(); if (bridging) { if (!h) { bridging = false; ui(); } return; } if (tab == 'facade' && h && h.s < 4 && h.i > -90) { sel = h.id; startPaint(h).end(); ui(); return; } sel = h ? h.id : 0; if (sel && (tab == 'schemes' || tab == 'add')) tab = 'shape'; if (sel) say(dims(by(sel))); ui(); }
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0016)); need = true; }, { passive: false });
function zoom(k) { cam.d = clamp(cam.d * k, 14, 480); }
function panBy(dx, dy) { const k = 2 * Math.tan(S.cam.fov * Math.PI / 360) * cam.d / H, c = Math.cos(cam.th), s = Math.sin(cam.th); cam.t.x = clamp(cam.t.x - dx * k * c, -110, 110); cam.t.z = clamp(cam.t.z + dx * k * s, -110, 110); const g = Math.cos(cam.ph); cam.t.x -= dy * k * s * g; cam.t.z -= dy * k * c * g; cam.t.y = clamp(cam.t.y + dy * k * Math.sin(cam.ph), 1, 130); }
addEventListener('keydown', e => { if (e.target.tagName == 'INPUT') return; const k = e.key.toLowerCase(); if ((e.metaKey || e.ctrlKey) && k == 'z') { e.preventDefault(); step(e.shiftKey ? 1 : -1); } else if (sel && (k == 'delete' || k == 'backspace')) { e.preventDefault(); remove(); } else if (sel && k == 'd') dup(); else if (k == 'escape') { sel = 0; bridging = false; ui(); } });

/* ---- blocks ---- */
function freeSpot(v) { const P = vols.filter(w => !w.on).map(w => footprint(w, 0)); for (let r = 0; r < 90; r += 6) for (let k = 0; k < Math.max(1, r / 3); k++) { const a = Math.PI / 2 + (k & 1 ? 1 : -1) * k / Math.max(1, r / 3) * Math.PI; v.x = Math.round(Math.cos(a) * r / .9) * .9; v.z = clamp(Math.round(Math.sin(a) * r / .9) * .9, -90, 50); const f = footprint(v, 0); if (f.every(q => P.every(p => polyDist(q[0], q[1], p) > 5)) && P.every(p => p.every(q => !inPoly(q[0], q[1], f)))) return; } }
function add(i) { const near = by(sel) || vols[0], v = mk(BLOCKS[i][1]()); if (near) { v.tone = near.tone; } vols.push(v); sel = v.id; return v; }
function remove() { const v = by(sel); if (!v) return; for (const w of vols) if (w.on == v.id) { w.on = v.on; } vols = vols.filter(w => w != v); links = links.filter(l => l.a != v.id && l.b != v.id); sel = 0; layout(); commit(); ui(); }
function dup() { const v = by(sel); if (!v) return; const n = { ...JSON.parse(JSON.stringify({ ...v, _tone: 0, _acc: 0, _vd: 0 })), id: nextId++, seed: Math.random(), on: 0, y: 0 }; vols.push(n); freeSpot(n); sel = n.id; layout(); commit(); rise([n]); ui(); }
function restyle(k, val) { const v = by(sel), list = v ? [v] : vols; for (const w of list) { w[k] = val; rebuild(w); } layout(); commit(); ui(); }
function shuffle() { const v = by(sel), R = Math.random, list = v ? [v] : vols, types = ['loggia', 'crate', 'ribbon', 'hood', 'fins', 'punch', 'loggia', 'crate'], alt = [...types, 'blank', 'void', 'pod']; for (const w of list) { if (!v && (SOLID[w.A] || w.nx < 4)) { w.seed = R(); rebuild(w); continue; } w.A = types[R() * types.length | 0]; do w.B = alt[R() * alt.length | 0]; while (w.B == w.A); w.pat = 1 + (R() * 7 | 0); w.E = ['-', 'spine', 'blank', 'punch'][R() * 4 | 0]; w.rail = R() * 3 | 0; w.seed = R(); w.ov = {}; rebuild(w); } layout(); commit(); }

/* ---- trays ---- */
const TABS = [['schemes', 'Grow'], ['add', 'Add'], ['shape', 'Shape'], ['sculpt', 'Sculpt'], ['facade', 'Facade'], ['finish', 'Finish']];
const HINT = { schemes: () => 'Pick a type. Tap it again for a different one', add: () => 'Tap to add, or drag one up onto a roof', shape: v => v ? 'Pull any wall or the roof. Black handles move and turn' : 'Tap a building to pick it up', sculpt: v => v ? 'Drag a handle to step, twist, bend or raise it' : 'Tap a building to sculpt it', facade: () => 'Choose a bay, then draw it across a wall', finish: v => v ? 'Changes the selected building' : 'Changes every building. Tap one to change just that' };
const thumbs = {};
function thumb(key, list, view) { const c = document.createElement('canvas'); c.width = 164; c.height = 140; thumbs[key] = c; queue.push([c, list, view]); return c; }
const queue = [];
/* small pictures for the trays are rendered with the same engine, before the next real frame */
function shoot(max = 99) {
  if (!queue.length) return; const e = { ...env }, R = S.r, hide = [S.sky, S.vols, S.joints, S.lines, S.city, S.leaf, S.trunk, S.folk, S.car, S.post, S.head, S.bench, S.ground], vis = hide.map(o => o.visible), sh = [S.shC, S.shR], ex = [nextId]; hide.forEach(o => o.visible = false); Object.assign(env, { hour: 15.2, sky: 1, wear: .35 }); setSun(); const fd = U.uFogD.value; U.uFogD.value = 0; R.setPixelRatio(1); R.setSize(328, 280, false); R.setClearColor(0xb4c0c4); const c = new THREE.PerspectiveCamera(26, 328 / 280, 1, 900), g = new THREE.Group(); S.s.add(g);
  while (queue.length && max--) {
    const [cn, fn, view] = queue.shift(), o = fn(), geos = []; const q = new Map(o.v.map(v => [v.id, v])); const y = v => v.on ? y(q.get(v.on)) + topH(q.get(v.on)) : 0; for (const v of o.v) { v.y = y(v); const b = buildVolume(v), m = new THREE.Group(); m.position.set(v.x, v.y, v.z); m.rotation.y = v.rot; const k = new THREE.Mesh(b.con, S.con); k.castShadow = k.receiveShadow = true; m.add(k); if (b.gls) m.add(new THREE.Mesh(b.gls, S.gls)); g.add(m); geos.push(b.con, b.gls, b.pick); }
    const j = buildJoints(o.v, o.l || []); if (j.con) { const k = new THREE.Mesh(j.con, S.con); k.castShadow = k.receiveShadow = true; g.add(k); geos.push(j.con); } if (j.gls) { g.add(new THREE.Mesh(j.gls, S.gls)); geos.push(j.gls); }
    if (view) { c.fov = 24; c.position.set(8, 9.6, 27); c.lookAt(0, 7.6, 1); fitShadow(V(0, 5, 0), 14); } else { const b = new THREE.Box3().setFromObject(g), s = b.getSize(V()), m = b.getCenter(V()), r = s.length() / 2; c.fov = 26; c.position.set(m.x + r * 2.3, m.y + r * 1.5, m.z + r * 3.9); c.lookAt(m); fitShadow(m, r + 4); }
    c.updateProjectionMatrix(); U.uCam.value.copy(c.position); R.shadowMap.needsUpdate = true; R.render(S.s, c); cn.getContext('2d').drawImage(R.domElement, 0, 0, 164, 140); g.clear(); geos.forEach(x => x && x.dispose());
  }
  S.s.remove(g); hide.forEach((o, i) => o.visible = vis[i]); Object.assign(env, e); setSun(); fitShadow(sh[0], sh[1]); nextId = ex[0]; resize(); draw();
}
function card(key, name, cv2, on, fn) { const b = document.createElement('button'); b.className = 'card' + (on ? ' on' : ''); b.append(cv2); const s = document.createElement('span'); s.textContent = name; b.append(s); b.dataset.k = key; if (fn) b.onclick = fn; return b; }
const doBtn = (name, path, fn, off, on) => { const b = document.createElement('button'); b.className = 'do' + (on ? ' on' : ''); b.innerHTML = `<svg width="24" height="24" viewBox="0 0 20 20"><path d="${path}"/></svg>`; b.append(name); b.disabled = !!off; b.onclick = fn; return b; };
const grp = (name, items) => { const d = document.createElement('div'); d.className = 'grp'; const t = document.createElement('b'); t.textContent = name; const r = document.createElement('div'); r.className = 'row'; for (const [lab, on, fn, sw] of items) { const b = document.createElement('button'); b.className = (on ? 'on' : '') + (sw ? ' sw' : ''); if (sw) { b.style.background = sw; b.setAttribute('aria-label', lab); } else b.textContent = lab; b.setAttribute('aria-pressed', !!on); b.onclick = fn; r.append(b); } d.append(t, r); return d; };
let shown = '';
function ui() {
  const v = by(sel), x = shown == tab ? tray.scrollLeft : 0; shown = tab; { const h = document.createElement('span'); h.textContent = bridging ? 'Drag from one building to another' : HINT[tab](v); $('hint').replaceChildren(h); if (tab == 'facade') { h.textContent = 'Draw a'; for (const [n, k] of [['Bay', 'bay'], ['Floor', 'floor'], ['Column', 'column'], ['Wall', 'wall'], ['Whole', 'all']]) { const b = document.createElement('button'); b.textContent = n; b.className = size == k ? 'on' : ''; b.setAttribute('aria-pressed', size == k); b.onclick = () => { size = k; ui(); }; $('hint').append(b); } } } $('tabs').innerHTML = ''; for (const [k, n] of TABS) { const b = document.createElement('button'); b.textContent = n; b.className = k == tab ? 'on' : ''; b.onclick = () => { tab = k; bridging = false; if ((k == 'shape' || k == 'sculpt') && !by(sel) && vols.length) sel = vols.reduce((a, b) => budget(b) > budget(a) ? b : a).id; ui(); }; $('tabs').append(b); }
  const T = []; const D = '#c9c5ba';
  if (tab == 'schemes') for (const k in SCHEMES) T.push(card(k, SCHEMES[k][0].replace('Towers on a podium', 'Podium').replace('Tower and shaft', 'Twin tower').replace('Twisted tower', 'Twisted').replace('Stacked boxes', 'Stacked').replace('Civic centre', 'Civic').replace('Estate slab', 'Estate'), thumbs['s' + k] || thumb('s' + k, () => make(k, .42)), k == scheme, () => grow(k)));
  if (tab == 'add') { BLOCKS.forEach((b, i) => { const c = card(i, b[0], thumbs['b' + i] || thumb('b' + i, () => ({ v: [mk({ ...b[1](), seed: .3 })] })), false); trayDrag(c, i); T.push(c); }); T.splice(4, 0, doBtn('Bridge', 'M2 7h16v5H2zM5 7v5M8.5 7v5M12 7v5M15 7v5', () => { bridging = !bridging; ui(); }, vols.length < 2, bridging)); }
  if (tab == 'shape') T.push(doBtn('Copy', 'M7 7h10v10H7zM13 7V3H3v10h4', dup, !v), doBtn('Delete', 'M4 6h12M8 6V3h4v3M6 6l1 11h6l1-11', remove, !v), doBtn('Quarter turn', IC.turn, () => { const a = kids(sel); for (const i of a) { const w = by(i); if (w != v) { const dx = w.x - v.x, dz = w.z - v.z; w.x = v.x + dz; w.z = v.z - dx; } w.rot += Math.PI / 2; } layout(); commit(); ui(); }, !v), doBtn('Bridge', 'M2 7h16v5H2zM5 7v5M8.5 7v5M12 7v5M15 7v5', () => { bridging = !bridging; ui(); }, vols.length < 2, bridging), doBtn('Clear bridges', 'M2 7h5v5H2zM13 7h5v5h-5zM9 4l2 11', () => { links = links.filter(l => sel && l.a != sel && l.b != sel); layout(); commit(); ui(); }, !links.length), doBtn('Clear site', 'M3 17h14M5 14l10-10M5 4l10 10', () => { vols = []; links = []; sel = 0; tab = 'add'; layout(); commit(); ui(); }, !vols.length));
  if (tab == 'sculpt') { const pre = (n, p, o) => doBtn(n, p, () => { Object.assign(v, JSON.parse(JSON.stringify(o))); if (v.bend) v.bend = clamp(v.bend * 14 / v.nx, -6.12 / (v.nx * BAY), 6.12 / (v.nx * BAY)), v.bend = clamp(v.bend, -1 / (v.nz * BAY / 2 + 2.4), 1 / (v.nz * BAY / 2 + 2.4)); rebuild(v); layout(); commit(); }, !v); T.push(pre('Straight', 'M5 17V3h10v14z', { step: [0, 0, 0, 0], twist: 0, bend: 0 }), pre('Terraced', 'M3 17v-4h4V9h4V5h6v12z', { step: [2.1, 0, 0, 0] }), pre('Top-heavy', 'M7 17V13H5V9H3V4h14v5h-2v4h-2v4z', { step: [-.9, -.9, -.9, -.9] }), pre('Pyramid', 'M3 17v-4h2V9h2V5h6v4h2v4h2v4z', { step: [1.2, 1.2, 1.2, 1.2] }), pre('Twist', IC.twist, { twist: 90 }), pre('Crescent', 'M2 6c3 9 13 9 16 0l-3-2c-2 5-8 5-10 0z', { bend: -.045 }), pre('Ring', 'M10 2a8 8 0 1 0 .1 0zM10 7a3 3 0 1 0 .1 0z', { bend: .1214 })); }
  if (tab == 'facade') { for (const [k, n] of CELLS) T.push(card(k, n, thumbs['c' + k] || thumb('c' + k, () => ({ v: [mk({ nx: 3, nz: 2, nf: 3, y: 0, A: k, B: k, E: 'blank', seed: .31, roof: 5, acc: k == 'loggia' ? 0 : 5, fin: k == 'blank' ? 1 : 0, ox: 0 })] }), 1), k == brush, () => { brush = k; ui(); })); T.unshift(doBtn('Remix facade', 'M2 6h4l8 8h4M15 11l3 3-3 3M2 14h4l2-2M12 8l2-2h4M15 3l3 3-3 3', shuffle, !vols.length)); }
  if (tab == 'finish') { const c = v || vols[0] || {}, rg = t => `rgb(${t})`; T.push(grp('Concrete', ['Board-marked', 'Ribbed', 'Precast'].map((n, i) => [n, c.fin == i, () => restyle('fin', i)])), grp('Colour', TONES.map((t, i) => [TONE_NAMES[i], c.tone == i, () => restyle('tone', i), rg(t)])), grp('Balcony walls', ACCENTS.map((a, i) => [ACC_NAMES[i], c.acc == i, () => restyle('acc', i), a ? (a.length > 3 ? `linear-gradient(135deg,${a[0]} 25%,${a[1]} 25% 50%,${a[2]} 50% 75%,${a[3]} 75%)` : a[0]) : D])), grp('Balcony fronts', ['Panel', 'Slats', 'Rail'].map((n, i) => [n, c.rail == i, () => restyle('rail', i)])), grp('Roof', ROOFS.map((n, i) => [n, c.roof == i, () => restyle('roof', i)])), grp('Legs', ['Tapered', 'V-shaped', 'Walls', 'Round'].map((n, i) => [n, c.legs == i, () => restyle('legs', i)])), grp('Window frames', ['White', 'Timber', 'Dark'].map((n, i) => [n, c.frame == i, () => restyle('frame', i)]))); }
  tray.replaceChildren(...T); tray.scrollLeft = x; handles(); outline(); tools(); need = true; if (queue.length) setTimeout(shootSome, 30);
}
function shootSome() { if (drag || pts.size || anims.length) return setTimeout(shootSome, 120); shoot(3); if (queue.length) setTimeout(shootSome, 16); }
function trayDrag(c, i) {
  let s = null; c.addEventListener('pointerdown', e => { s = { x: e.clientX, y: e.clientY, id: e.pointerId }; }); c.addEventListener('dragstart', e => e.preventDefault());
  c.addEventListener('pointermove', e => { if (!s || drag || e.pointerId != s.id) return; const dy = s.y - e.clientY; if (dy > 16 && dy > Math.abs(e.clientX - s.x) * .8) { s = null; stopRise(); const v = add(i), p = onPlane(e.clientX, e.clientY - 30, 0); if (p) { v.x = p.x; v.z = p.z; } layout(false); try { c.setPointerCapture(e.pointerId); } catch (q) { } begin(e, startMove(v, e.clientX, e.clientY, true)); handles(); } });
  c.addEventListener('pointerup', () => { if (!s) return; s = null; stopRise(); const v = add(i); freeSpot(v); layout(); commit(); rise([v]); frame(); say(BLOCKS[i][0] + ' added'); ui(); }); c.addEventListener('pointercancel', () => { s = null; });
}

/* ---- buttons and panels ---- */
function closePanels() { for (const [p, b] of [['light', 'sunb'], ['out', 'save']]) { $(p).hidden = true; $(b).classList.remove('on'); } }
const flip = (p, b) => { const o = $(p).hidden; closePanels(); $(p).hidden = !o; $(p).style.minHeight = innerWidth < 760 ? $('dock').offsetHeight + 'px' : ''; $(b).classList.toggle('on', o); }; $('sunb').onclick = () => flip('light', 'sunb'); $('save').onclick = () => flip('out', 'save'); $('undo').onclick = () => { stopRise(); step(-1); }; $('redo').onclick = () => { stopRise(); step(1); };
$('roll').onclick = () => { closePanels(); stopRise(); const k = Object.keys(SCHEMES).filter(k => k != scheme); tab = 'schemes'; grow(k[Math.random() * k.length | 0]); };
$('eye').onclick = () => { closePanels(); const b = bounds(), s = b.getSize(V()), low = S.cam.position.y < 4; if (low) { frame(cam.th, 1.15); return; } const c = b.getCenter(V()); c.y = Math.max(5, s.y * .40); const d = clamp(Math.hypot(s.x, s.z) * .62 + s.y * .55, 34, 150); fly({ t: c, th: cam.th, d, ph: Math.acos((1.72 - c.y) / d) }); };
function envUi() { const h = env.hour, m = Math.round((h % 1) * 60 / 10) * 10; $('hour').value = h; $('wear').value = env.wear; $('hourt').textContent = `${Math.floor(h) + (m == 60)}:${String(m % 60).padStart(2, '0')}`; $('weart').textContent = env.wear < .1 ? 'New' : env.wear < .4 ? 'Settled' : env.wear < .75 ? 'Stained' : 'Neglected'; $('skies').innerHTML = ''; SKIES.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.className = env.sky == i ? 'on' : ''; b.onclick = () => { env.sky = i; light(); }; $('skies').append(b); }); }
function light() { setSun(); envUi(); store(); need = true; } $('hour').oninput = e => { env.hour = +e.target.value; light(); }; $('wear').oninput = e => { env.wear = +e.target.value; light(); };
let dl = null; window.claude?.use?.('downloads').then(d => { dl = d; $('save').hidden = !d; });
const give = async (filename, data) => { closePanels(); try { await dl.save({ filename, data }); } catch (e) { say('Not saved'); } };
function picture() { const l = S.lines.visible, r = Math.min(3, 4096 / Math.max(W, H)); S.lines.visible = false; S.r.setPixelRatio(r); S.r.setSize(W, H, false); const b = inset.bot, t = inset.top; inset.bot = inset.top = 0; lens(); S.r.render(S.s, S.cam); const c = document.createElement('canvas'); c.width = S.r.domElement.width; c.height = S.r.domElement.height; c.getContext('2d').drawImage(S.r.domElement, 0, 0); inset.bot = b; inset.top = t; S.lines.visible = l; resize(); draw(); return new Promise(q => c.toBlob(q, 'image/png')); }
$('png').onclick = async () => give('brutalist-building.png', await picture());
function model() { /* plain meshes with colours, so any 3D program can open it */
  const g = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), gm = new THREE.MeshStandardMaterial({ color: 0x1c2428, roughness: .12, metalness: .3 }); const put = (o, gl) => { const a = o.geometry, n = a.attributes.position.count, b = new THREE.BufferGeometry(), N = new Float32Array(n * 3), C = new Float32Array(n * 3), k = new THREE.Color(); for (let i = 0; i < n; i++) { const v = V(a.attributes.normal.getX(i), a.attributes.normal.getY(i), a.attributes.normal.getZ(i)).normalize(); N.set([v.x, v.y, v.z], i * 3); k.setRGB(a.attributes.aC.getX(i), a.attributes.aC.getY(i), a.attributes.aC.getZ(i)); if (a.attributes.aC.normalized && k.r > 1) k.multiplyScalar(1 / 255); k.convertSRGBToLinear(); C.set([k.r, k.g, k.b], i * 3); } b.setAttribute('position', a.attributes.position); b.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (!gl) b.setAttribute('color', new THREE.BufferAttribute(C, 3)); b.setIndex(a.index); const m = new THREE.Mesh(b, gl ? gm : cm); o.updateWorldMatrix(true, false); m.applyMatrix4(o.matrixWorld); g.add(m); }; for (const m of meshes.values()) { put(m.con); m.gls && put(m.gls, 1); } for (const m of jm) put(m, m.material == S.gls); return g;
}
$('glb').onclick = async () => { say('Preparing the model'); if (!THREE.GLTFExporter) await new Promise((q, x) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/exporters/GLTFExporter.js'; s.onload = q; s.onerror = x; document.head.append(s); }).catch(() => say('Could not load the exporter')); if (THREE.GLTFExporter) new THREE.GLTFExporter().parse(model(), b => give('brutalist-building.glb', new Blob([b], { type: 'model/gltf-binary' })), () => say('Export failed'), { binary: true }); };
addEventListener('resize', () => { resize(); }); new ResizeObserver(() => resize()).observe($('dock'));

/* ---- start ---- */
function start(d) {
  let s = null; try { s = d && d.w ? d : JSON.parse(localStorage.getItem(KEY)); } catch (e) { } if (s && s.env) Object.assign(env, s.env); setSun(); envUi(); ui(); resize(); cam.th = .5; cam.ph = 1.4; let ok = false;
  if (s && s.w) try { load(s.w); hist = [s.w]; at = 0; ok = vols.length > 0; frame(cam.th, cam.ph, true); ui(); } catch (e) { vols = []; links = []; meshes.forEach(m => S.vols.remove(m.g)); meshes.clear(); }
  if (!ok) grow('estate', .137, true); draw(); requestAnimationFrame(tick); $('wait').classList.add('gone');
}
window.BB = { get vols() { return vols; }, get links() { return links; }, cam, env, S, grow, layout, rebuild, draw, frame, light, shoot, stopRise, by, model, picture, U, queue, set sel(i) { sel = i; ui(); }, get sel() { return sel; }, set tab(t) { tab = t; ui(); }, proj: p => { lens(); return proj(p); } };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ w: pack(), env })); hot?.ready ? hot.ready(start) : start(hot?.data);
}
