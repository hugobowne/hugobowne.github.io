// Drawing helpers and the builders for each city's architecture.
// World units: 1000 tall, x = 0 is the middle of the screen, y grows downwards.
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const span = (t, a, b) => ease((t - a) / (b - a));           // 0 → 1 between a and b
const pulse = (t, a, b, c, d) => span(t, a, b) * (1 - span(t, c, d));
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (a, b, k) => { a = rgb(a); b = rgb(b); return hex(a.map((v, i) => lerp(v, b[i], k))); };
const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const wave = (x, s) => Math.sin(x * .011 + s) * .5 + Math.sin(x * .027 + s * 2.3) * .3 + Math.sin(x * .061 + s * 4.1) * .2;

function poly(g, pts, fill) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } }
function vgrad(g, y0, y1, ...stops) { const d = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => Array.isArray(c) ? d.addColorStop(c[0], c[1]) : d.addColorStop(i / (stops.length - 1), c)); return d; }
function hgrad(g, x0, x1, ...stops) { const d = g.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => d.addColorStop(i / (stops.length - 1), c)); return d; }
function soft(g, x, y, r, c, a, sy = 1) {
  g.save(); g.translate(x, y); g.scale(1, sy);
  const d = g.createRadialGradient(0, 0, 0, 0, 0, r);
  d.addColorStop(0, rgba(c, a)); d.addColorStop(.35, rgba(c, a * .55)); d.addColorStop(.7, rgba(c, a * .14)); d.addColorStop(1, rgba(c, 0));
  g.fillStyle = d; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
}
function cloud(g, x, y, w, c, a, seed, lit) {
  const r = rng(seed);
  for (let i = 0; i < 26; i++) {
    const k = r() * 2 - 1, q = 1 - k * k;
    soft(g, x + k * w * .5, y - r() * w * .07 * q, w * (.07 + .13 * r() * q), c, a, .42);
  }
  if (lit) for (let i = 0; i < 12; i++) { const k = r() * 2 - 1, q = 1 - k * k; soft(g, x + k * w * .4, y - w * .06 * q, w * .08 * q + 4, lit, a * .7, .32); }
}
function stars(g, hw, y0, y1, n, seed, c = '#ffffff') {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = (r() * 2 - 1) * hw, y = y0 + Math.pow(r(), 1.4) * (y1 - y0), s = .5 + r() * r() * 1.5;
    g.fillStyle = rgba(c, .25 + .7 * r()); g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
    if (s > 1.7) soft(g, x, y, s * 6, c, .28);
  }
}
function hills(g, hw, y, amp, seed, c0, c1, y1 = 1100, freq = 1) {
  g.beginPath(); g.moveTo(-hw, y1);
  for (let x = -hw; x <= hw + 6; x += 6) g.lineTo(x, y - wave(x * freq, seed) * amp);
  g.lineTo(hw + 6, y1); g.closePath(); g.fillStyle = vgrad(g, y - amp, Math.min(y1, y + 260), c0, c1); g.fill();
}
// lets the far parts of a layer sink into the air
function haze(g, hw, y0, y1, c, a) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = vgrad(g, y0, y1, rgba(c, 0), rgba(c, a)); g.fillRect(-hw, y0, hw * 2, 1200 - y0); g.restore(); }
function tint(g, hw, c, a) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(c, a); g.fillRect(-hw, -400, hw * 2, 1600); g.restore(); }
function speckle(g, hw, y0, y1, n, seed, dark, light, a = .1) {
  const r = rng(seed); g.save(); g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < n; i++) { g.fillStyle = rgba(r() < .5 ? dark : light, a * r()); const w = 1 + r() * 5; g.fillRect((r() * 2 - 1) * hw, lerp(y0, y1, r()), w, w * .4 + .4); }
  g.restore();
}
function ground(g, hw, seed, c0, c1, c2, blade, n = 900, bh = 9) {
  const r = rng(seed);
  g.beginPath(); g.moveTo(-hw, 1100);
  for (let x = -hw; x <= hw + 5; x += 5) g.lineTo(x, 789 - wave(x * 1.7, seed) * 4);
  g.lineTo(hw + 5, 1100); g.closePath(); g.fillStyle = vgrad(g, 785, 1000, c0, [.35, c1], c2); g.fill();
  if (blade) {
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = (r() * 2 - 1) * hw, k = r(), y = 789 + k * k * 120, h = bh * (.5 + r()) * (1 + k * 1.2);
      if (y > 797 && y < 818 && r() < .8) continue;
      g.strokeStyle = rgba(mix(blade, c2, k), .25 + .5 * r()); g.lineWidth = .8 + k;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 1, y - h * .6, x + 3 + r() * 5, y - h); g.stroke();
    }
  }
}

// ---- Ilvane: small lit houses --------------------------------------------
function house(g, x, y, w, h, p, r, wins, rh = h * (.45 + r() * .5)) {
  const a = w * .6, m = x + a / 2, e = 1.5;
  g.fillStyle = p.wall; g.fillRect(x, y - h, a + .4, h + 6);
  g.fillStyle = p.side; g.fillRect(x + a, y - h, w - a, h + 6);
  poly(g, [[x, y - h], [m, y - h - rh], [x + a, y - h]], p.wall);
  poly(g, [[m, y - h - rh], [m + w - a, y - h - rh], [x + w + e, y - h + 1], [x + a + e * .4, y - h + 1]], p.roof);
  g.strokeStyle = p.edge; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x - e, y - h + 1.5); g.lineTo(m, y - h - rh); g.lineTo(x + a + e * .4, y - h + 1.5); g.stroke();
  g.strokeStyle = rgba(p.edge, .35); g.lineWidth = .5; for (let i = 1; i < 4; i++) { const k = i / 4; g.beginPath(); g.moveTo(lerp(m, x + a, k), y - h - rh * (1 - k)); g.lineTo(lerp(m + w - a, x + w, k), y - h - rh * (1 - k)); g.stroke(); }
  if (r() < .35) { g.fillStyle = p.side; g.fillRect(m + (w - a) * .6, y - h - rh - 5, 3, 8); }
  if (wins) {
    const ww = Math.max(2, w * .1), wh = ww * 1.5;
    for (let q = y - h + 3; q < y - wh - 1; q += wh + 4.5) for (const k of [.2, .6]) if (r() < .72) wins.push([x + a * k, q, ww, wh, r()]);
    if (w - a > 7 && r() < .6) wins.push([x + a + (w - a) * .4, y - h + 4, ww * .8, wh, r()]);
  }
}
function lampHill(g, base, top, hw, seed, cols, wins, rows = 11) {
  const r = rng(seed);
  poly(g, [[-hw * 1.15, base + 40], [-hw * .75, base - top * .2], [-hw * .3, base - top * .62], [0, base - top * .8], [hw * .3, base - top * .62], [hw * .75, base - top * .2], [hw * 1.15, base + 40]], cols.rock);
  for (let k = 0; k <= rows; k++) {
    const f = k / rows, y = base - top * Math.pow(1 - f, 1.25) * .84, half = hw * (.08 + .92 * Math.pow(f, .9));
    const far = 1 - f, p = { wall: mix(cols.wall, cols.air, far * .45), side: mix(cols.side, cols.air, far * .35), roof: mix(r() < .5 ? cols.roof : cols.roof2, cols.air, far * .35), edge: mix(cols.edge, cols.air, far * .3) };
    let x = -half + (r() - .5) * 12;
    while (x < half) {
      const w = 15 + r() * 16 + f * 6, c = 1 - Math.abs(x / (half + 1)), h = 15 + r() * 22 + c * 16 * r();
      const q = { ...p, roof: mix(r() < .5 ? cols.roof : cols.roof2, cols.air, far * .35) };
      house(g, x, y + Math.pow(Math.abs(x / half), 2) * 22 * (k ? 1 : 0) + (r() - .5) * 6, w, h, q, r, wins);
      x += w * (.72 + r() * .3);
    }
  }
}
function lightTower(g, x, y, w, h, c, wins) {
  g.fillStyle = hgrad(g, x - w / 2, x + w / 2, c.wall, c.wall, c.side); 
  g.beginPath(); g.moveTo(x - w * .5, y); g.lineTo(x - w * .34, y - h); g.lineTo(x + w * .34, y - h); g.lineTo(x + w * .5, y); g.fill();
  g.fillStyle = c.edge; g.fillRect(x - w * .48, y - h - 2, w * .96, 3);
  g.fillStyle = '#ffdf9c'; g.fillRect(x - w * .24, y - h - w * .62, w * .48, w * .6);
  g.strokeStyle = c.side; g.lineWidth = 1.2; for (const k of [-.24, 0, .24]) { g.beginPath(); g.moveTo(x + w * k, y - h); g.lineTo(x + w * k, y - h - w * .62); g.stroke(); }
  poly(g, [[x - w * .4, y - h - w * .6], [x, y - h - w * 1.35], [x + w * .4, y - h - w * .6]], c.roof);
  g.fillRect(x - .7, y - h - w * 1.6, 1.4, w * .3);
  if (wins) for (let i = 1; i < 6; i++) wins.push([x - 2 + (i % 2 ? -w * .12 : w * .1), y - h * i / 6.4, 3.2, 5.4, hash(i, 7)]);
}

// ---- Ondelle: houses on hulls ---------------------------------------------
function boatHouse(g, seed, c) {
  const r = rng(seed), w = 56 + r() * 30;
  g.beginPath(); g.moveTo(-w * .78, -13); g.quadraticCurveTo(-w * .6, 11, -w * .3, 12); g.lineTo(w * .34, 12); g.quadraticCurveTo(w * .66, 10, w * .84, -17); g.quadraticCurveTo(w * .3, -7, -w * .78, -13);
  g.fillStyle = vgrad(g, -16, 12, c.hull, c.hull2); g.fill();
  g.strokeStyle = c.trim; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-w * .78, -13); g.quadraticCurveTo(w * .3, -7, w * .84, -17); g.stroke();
  const p = { wall: c.wall[seed % c.wall.length], side: c.side, roof: c.roof[seed % c.roof.length], edge: c.edge }, wins = [];
  const two = r() < .6, h = 34 + r() * 22;
  if (two) house(g, w * .02, -10, w * .5, h * .72, { ...p, wall: c.wall[(seed + 1) % c.wall.length] }, r, wins);
  house(g, -w * .5, -9, w * .62, h, p, r, wins, h * .6);
  wins.forEach(q => { soft(g, q[0] + q[2] / 2, q[1] + q[3] / 2, 11, '#ffc46b', .42); g.fillStyle = '#ffe2a0'; g.fillRect(q[0], q[1], q[2] * 1.1, q[3]); });
  g.strokeStyle = c.side; g.lineWidth = 1.4; g.beginPath(); g.moveTo(w * .72, -14); g.lineTo(w * .72, -60); g.stroke();
  soft(g, w * .72, -58, 20, '#ffb55c', .6); g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(w * .72, -57, 2.6, 0, TAU); g.fill();
}

// ---- Amarelle: a tree big enough to live in -------------------------------
function blossomTree(g, x, y, size, seed, c, opt = {}) {
  const r = rng(seed), tips = [], nodes = [], segs = [];
  (function grow(x, y, a, len, wd, d) {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, bx = (r() - .5) * len * .3;
    segs.push([x, y, x + (x2 - x) * .5 + bx, y + (y2 - y) * .5, x2, y2, wd, wd * .68]);
    if (d >= 2) tips.push([x2, y2, d]);
    if (d >= 1 && d <= 3) nodes.push([x2, y2, d]);
    if (d > 5) return;
    const n = d === 0 ? 4 : r() < .4 ? 3 : 2;
    for (let i = 0; i < n; i++) { let q = a + (n > 1 ? (i / (n - 1) - .5) : 0) * (d === 0 ? 1.9 : 1.15) + (r() - .5) * .35; q = lerp(q, -Math.PI / 2, d < 2 ? .05 : .02); grow(x2, y2, q, len * (d === 0 ? .62 : .74) * (.85 + r() * .3), wd * .62, d + 1); }
  })(x, y, -Math.PI / 2, size * .3, size * .085, 0);
  const puff = (n, col, dx, dy, R, a) => { for (let i = 0; i < n; i++) { const t = tips[r() * tips.length | 0], q = r() * TAU, m = Math.sqrt(r()) * R; g.fillStyle = rgba(col, a * (.5 + r() * .5)); g.beginPath(); g.arc(t[0] + Math.cos(q) * m + dx, t[1] + Math.sin(q) * m * .72 + dy, size * (.004 + r() * .006), 0, TAU); g.fill(); } };
  const n = opt.n || 5200;
  tips.forEach((t, i) => { if (i % 2) soft(g, t[0], t[1], size * .1, c.deep, .16, .8); });
  puff(n * .3, c.deep, 0, size * .02, size * .085, .8);
  g.lineCap = 'round';
  for (const s of segs) for (let i = 0; i < 8; i++) {
    const k = i / 8, k2 = (i + 1.2) / 8, B = (k, a, b, c) => (1 - k) * (1 - k) * a + 2 * k * (1 - k) * b + k * k * c, w = lerp(s[6], s[7], k);
    const p = [B(k, s[0], s[2], s[4]), B(k, s[1], s[3], s[5]), B(k2, s[0], s[2], s[4]), B(k2, s[1], s[3], s[5])];
    g.strokeStyle = c.bark; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke();
    if (w > 2) { g.strokeStyle = rgba(c.barkLit, .55); g.lineWidth = w * .28; g.beginPath(); g.moveTo(p[0] + w * .26, p[1]); g.lineTo(p[2] + w * .24, p[3]); g.stroke(); }
  }
  // roots
  for (let i = -2; i <= 2; i++) { g.strokeStyle = c.bark; g.lineWidth = size * .028; g.beginPath(); g.moveTo(x + i * size * .012, y - size * .05); g.quadraticCurveTo(x + i * size * .03, y - 2, x + i * size * .07, y + 5); g.stroke(); }
  if (opt.homes !== 0) {
    const pick = nodes.filter(q => q[2] < 3 || r() < .35).slice(0, opt.homes || 14);
    for (const q of pick) {
      const w = size * (.052 + r() * .025), wins = [];
      g.fillStyle = c.bark; g.fillRect(q[0] - w * .75, q[1] - 2, w * 1.5, 2.6);
      house(g, q[0] - w / 2, q[1] - 2, w, w * (.75 + r() * .4), { wall: c.wall, side: c.wallSide, roof: r() < .5 ? c.roof : c.roof2, edge: c.edge }, r, wins, w * .7);
      wins.forEach(z => { g.fillStyle = c.win; g.fillRect(z[0], z[1], z[2], z[3]); soft(g, z[0] + 1, z[1] + 2, 9, '#ffcf7a', .4); });
    }
  }
  puff(n * .45, c.mid, 0, 0, size * .088, .9);
  puff(n * .38, c.light, size * .012, -size * .022, size * .075, .95);
}

// ---- Quire: folded paper ----------------------------------------------------
function paperTower(g, x, y, w, h, seed, c) {
  const r = rng(seed), seg = Math.max(2, Math.round(h / (w * .85))), roofs = [];
  let cw = w, cy = y;
  const face = (pts, col, col2) => {
    poly(g, pts); const ys = pts.map(p => p[1]); g.fillStyle = vgrad(g, Math.min(...ys), Math.max(...ys), col, col2); g.fill();
  };
  const script = (x0, x1, y0, y1) => { // unreadable handwriting
    g.strokeStyle = rgba(c.ink, .3); g.lineWidth = .6;
    for (let q = y0 + 5; q < y1 - 3; q += 4.6) { let px = x0 + 3; const end = x1 - 3 - r() * (x1 - x0) * .4; g.beginPath(); g.moveTo(px, q); while (px < end) { const s = 1.4 + r() * 1.6; if (r() < .16) { px += 2.5; g.moveTo(px, q); } g.quadraticCurveTo(px + s * .3, q - 2.4 * r(), px + s, q + (r() - .5)); px += s; } g.stroke(); }
  };
  for (let i = 0; i < seg; i++) {
    const sh = h / seg * (.85 + r() * .3), nw = cw * (.8 + r() * .1), a = cw / 2, b = nw / 2, f = (r() - .5) * .4, ty = cy - sh;
    // three folds: shade, light, half light, with a crease line pushed in or out
    const m0 = x + a * (-.38 + f), m1 = x + a * (.34 + f), t0 = x + b * (-.38 - f), t1 = x + b * (.34 - f);
    face([[x - a, cy], [m0, cy + 3], [t0, ty + 2], [x - b, ty]], c.shade, c.shade2);
    face([[m0, cy + 3], [m1, cy - 1], [t1, ty - 1], [t0, ty + 2]], c.light, c.mid);
    face([[m1, cy - 1], [x + a, cy], [x + b, ty], [t1, ty - 1]], c.half, c.shade);
    g.save(); poly(g, [[m0, cy + 3], [m1, cy - 1], [t1, ty - 1], [t0, ty + 2]]); g.clip(); script(Math.min(m0, t0), Math.max(m1, t1), ty, cy); g.restore();
    if (r() < .75) { const k = Math.max(5, nw * .13), wx = (t0 + t1) / 2 - k / 2, wy = cy - sh * .5; g.fillStyle = c.win; g.fillRect(wx, wy, k, k * 1.45); poly(g, [[wx + k, wy], [wx + k * 1.7, wy + 2], [wx + k * 1.7, wy + k * 1.45 + 2], [wx + k, wy + k * 1.45]], c.half); }
    if (i < seg - 1 && r() < .6) { const e = b * 1.32; face([[x - e, ty + 5], [x, ty + 9], [x + b * .2, ty - 5], [x - b, ty - 3]], c.light, c.half); face([[x, ty + 9], [x + e, ty + 4], [x + b, ty - 3], [x + b * .2, ty - 5]], c.half, c.shade); }
    cw = nw; cy = ty;
  }
  const a = cw * .72, ph = cw * (1.1 + r() * .7), ax = x + (r() - .5) * 6;
  face([[x - a, cy + 3], [x - a * .1, cy + 8], [ax, cy - ph]], c.half, c.shade);
  face([[x - a * .1, cy + 8], [x + a, cy + 1], [ax, cy - ph]], c.light, c.mid);
  return [ax, cy - ph];
}
function paperBird(g, x, y, s, f, dir, lit, sh) { // f = wing position −1…1
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  poly(g, [[-1, .1], [.2, .28], [1.25, -.32], [.35, -.02]], sh);
  poly(g, [[-.35, .1], [.45, .06], [-.25, -1.15 * f]], lit);
  poly(g, [[-.35, .1], [.1, .1], [-.75, -.85 * f]], sh);
  poly(g, [[-1, .1], [-1.55, -.35], [-.7, .16]], lit);
  g.restore();
}

// ---- Tollen: bell towers -----------------------------------------------------
function bellTower(g, x, y, w, h, c, seed = 1) {
  const r = rng(seed), a = w * .64, L = x - w / 2, oh = w * 1.15, top = y - h, bands = Math.max(2, Math.round(h / (w * 1.5)));
  const wall = vgrad(g, top, y, c.wallTop, c.wall), side = vgrad(g, top, y, c.sideTop, c.side);
  g.fillStyle = wall; g.fillRect(L, top, a, h + 8); g.fillStyle = side; g.fillRect(L + a, top, w - a, h + 8);
  for (let i = 0; i <= bands; i++) { const q = lerp(top + oh * 1.35, y, i / (bands + .4)); g.fillStyle = c.edge; g.fillRect(L - 2, q, a + 2, 2.2); g.fillStyle = c.dark; g.fillRect(L - 1, q + 2.2, w + 2, 1.6); if (i < bands) { const wx = L + a * .5, wy = q + w * .45; arch(g, wx, wy + w * .4, w * .13, w * .4, c.hole); if (r() < .6) arch(g, L + a + (w - a) * .5, wy + w * .4, w * .07, w * .36, c.hole); } }
  // open belfry
  const by = top + oh * 1.18; arch(g, L + a * .5, by, a * .56, oh * .98, c.open); arch(g, L + a + (w - a) * .5, by, (w - a) * .5, oh * .94, c.open);
  g.fillStyle = c.edge; g.fillRect(L - 4, top - 3, a + 5, 4); g.fillStyle = c.dark; g.fillRect(L + a, top - 3, w - a + 4, 4);
  g.beginPath(); g.moveTo(L - 2, top - 3); g.quadraticCurveTo(L + w * .06, top - w * .55, x, top - w * .85); g.quadraticCurveTo(L + w * .94, top - w * .55, L + w + 2, top - 3); g.closePath(); g.fillStyle = hgrad(g, L, L + w, c.roofLit, c.roof, c.roofDark); g.fill();
  g.fillStyle = c.edge; g.fillRect(x - .9, top - w * 1.2, 1.8, w * .4); g.beginPath(); g.arc(x, top - w * 1.2, 2.4, 0, TAU); g.fill();
  return [L + a * .5, top + oh * .42, a * .25];
}
function arch(g, x, y, w, h, c) { g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y); g.closePath(); g.fillStyle = c; g.fill(); }
function bell(g, x, y, s, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.fillStyle = '#6b2a12'; g.beginPath(); g.arc(Math.sin(-a * 1.8) * .5, 1.95, .24, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(-.28, .1); g.quadraticCurveTo(-.72, .2, -.76, 1.05); g.quadraticCurveTo(-.8, 1.5, -1.1, 1.78); g.lineTo(1.1, 1.78); g.quadraticCurveTo(.8, 1.5, .76, 1.05); g.quadraticCurveTo(.72, .2, .28, .1); g.closePath();
  g.fillStyle = hgrad(g, -1, 1, '#ffe7a3', '#e29a3c', '#8c4218'); g.fill(); g.restore();
}

// ---- Vey: roofs only the rain can find --------------------------------------
function rainRow(seed, hw, base, hMin, hMax, tall = 0) {
  const r = rng(seed), out = []; let x = -hw;
  while (x < hw) {
    const w = 34 + r() * 46, mid = Math.exp(-Math.pow((x + w / 2) / 210, 2)), h = lerp(hMin, hMax, r()) + mid * tall * (.5 + r() * .6), k = r(), y = base - h;
    let top;
    if (k < .34) top = [[x, y], [x + w * .5, y - w * .55], [x + w, y]];
    else if (k < .6) top = [[x, y], [x + w * .28, y], [x + w * .5, y - w * 1.5], [x + w * .72, y], [x + w, y]];
    else if (k < .84) { top = []; for (let i = 0; i <= 12; i++) { const q = Math.PI * (1 - i / 12); top.push([x + w / 2 + Math.cos(q) * w / 2, y - Math.sin(q) * w * .5]); } }
    else top = [[x, y], [x, y - 8], [x + w * .5, y - 8], [x + w * .5, y - 26], [x + w * .78, y - 26], [x + w * .78, y], [x + w, y]];
    out.push({ x, w, base, y, top }); x += w + (r() < .3 ? 6 + r() * 20 : 0);
  }
  return out;
}
function rainDraw(g, row, c, a, seed) {
  const r = rng(seed); g.lineJoin = 'round';
  for (const b of row) {
    g.beginPath(); b.top.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.lineTo(b.x + b.w, b.base); g.lineTo(b.x, b.base); g.closePath();
    g.fillStyle = vgrad(g, b.y - 40, b.base, rgba(c, a * .2), rgba(c, a * .02)); g.fill();
    g.beginPath(); b.top.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p));
    g.strokeStyle = rgba(c, a * .22); g.lineWidth = 6; g.stroke(); g.strokeStyle = rgba(c, a * .3); g.lineWidth = 3; g.stroke();
    g.setLineDash([1.4, 2.2]); g.strokeStyle = rgba('#ffffff', a); g.lineWidth = 1.5; g.stroke(); g.setLineDash([]);
    for (let i = 0; i < b.w / 3.2; i++) { // water running down the walls
      const x = b.x + r() * b.w, l = 20 + r() * (b.base - b.y) * .75; g.strokeStyle = vgrad(g, b.y, b.y + l, rgba(c, a * .55 * r()), rgba(c, 0)); g.lineWidth = .7; g.beginPath(); g.moveTo(x, b.y + 1); g.lineTo(x, b.y + l); g.stroke();
    }
    for (const x of [b.x, b.x + b.w]) { g.strokeStyle = vgrad(g, b.y, b.base, rgba(c, a * .6), rgba(c, 0)); g.lineWidth = 1; g.beginPath(); g.moveTo(x, b.y); g.lineTo(x, b.base); g.stroke(); }
    for (let q = b.y + 14; q < b.base - 30; q += 22) for (const k of [.28, .66]) if (r() < .45) { g.strokeStyle = rgba(c, a * .55); g.lineWidth = .8; g.strokeRect(b.x + b.w * k - 3, q, 6, 9); g.fillStyle = rgba(c, a * .18); g.fillRect(b.x + b.w * k - 3, q, 6, 9); }
  }
}
const roofLine = (rows, x) => { let y = 800; for (const row of rows) for (const b of row) if (x >= b.x && x <= b.x + b.w) for (let i = 1; i < b.top.length; i++) { const p = b.top[i - 1], q = b.top[i]; if (x >= p[0] && x <= q[0] && q[0] > p[0]) y = Math.min(y, lerp(p[1], q[1], (x - p[0]) / (q[0] - p[0]))); } return y; };

// ---- Osk: deep snow ------------------------------------------------------------
function snowHouse(g, x, y, w, h, c, seed) {
  const r = rng(seed), a = w * .62, L = x - w / 2, rh = w * (.42 + r() * .3), m = L + a / 2, top = y - h, dome = r() < .3;
  g.fillStyle = vgrad(g, top, y, c.wall, c.wallLow); g.fillRect(L, top, a, h + 6); g.fillStyle = vgrad(g, top, y, c.side, c.sideLow); g.fillRect(L + a, top, w - a, h + 6);
  const smoke = [];
  if (dome) {
    g.beginPath(); g.moveTo(L - 5, top + 5); g.bezierCurveTo(L - 4, top - w * .62, L + w + 4, top - w * .62, L + w + 5, top + 5); g.quadraticCurveTo(x, top - 4, L - 5, top + 5); g.fillStyle = hgrad(g, L, L + w, c.snow, c.snow, c.snowShade); g.fill();
    g.fillStyle = c.snowShade; g.fillRect(x - 1.5, top - w * .62, 3, w * .2); g.fillStyle = c.snow; g.beginPath(); g.arc(x, top - w * .62, 3.4, 0, TAU); g.fill();
  } else {
    poly(g, [[L, top], [m, top - rh], [L + a, top]], c.wall);
    g.fillStyle = c.side; g.fillRect(m + (w - a) * .55, top - rh - 12, 7, 16); g.fillStyle = c.snow; g.beginPath(); g.ellipse(m + (w - a) * .55 + 3.5, top - rh - 12, 5, 3.2, 0, 0, TAU); g.fill(); smoke.push([m + (w - a) * .55 + 3.5, top - rh - 15]);
    g.beginPath(); g.moveTo(m, top - rh - 5); g.quadraticCurveTo(m + (w - a) * .5, top - rh - 8, m + w - a, top - rh - 4); g.quadraticCurveTo(L + w, top - rh * .3, L + w + 6, top + 5); g.quadraticCurveTo(L + w - 4, top + 9, L + a + 6, top + 5); g.quadraticCurveTo(L + a * .8, top - rh * .4, m, top - rh - 5); g.fillStyle = vgrad(g, top - rh, top + 6, c.snow, c.snowShade); g.fill();
    g.strokeStyle = c.snow; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 6; g.beginPath(); g.moveTo(L - 4, top + 3); g.lineTo(m, top - rh - 2); g.lineTo(L + a + 3, top + 3); g.stroke();
  }
  for (let q = top + 10; q < y - 12; q += 24) for (const k of [.27, .7]) if (r() < .75) { const wx = L + a * k - 3.5; soft(g, wx + 3.5, q + 5, 17, '#ffb45e', .45); g.fillStyle = '#ffd98f'; g.fillRect(wx, q, 7, 10); g.fillStyle = c.side; g.fillRect(wx + 3, q, 1, 10); g.fillStyle = c.snow; g.fillRect(wx - 1.5, q + 10, 10, 2.4); }
  g.fillStyle = c.snow; g.beginPath(); g.ellipse(x, y + 4, w * .62, 8, 0, Math.PI, 0); g.fill();
  return smoke[0];
}

// ---- Ashere: towers of sand -----------------------------------------------------
function sandTower(g, x, y, w, h, c, seed) {
  const r = rng(seed), n = 1 + (h > 130) + (h > 230) + (h > 330); let cw = w, cy = y;
  for (let i = 0; i < n; i++) {
    const sh = h / n * (1.15 - i * .12), L = cx0(cw), t = cy - sh, slope = cw * .05;
    poly(g, [[L, cy + 5], [L + slope, t], [L + cw - slope, t], [L + cw, cy + 5]]); g.fillStyle = hgrad(g, L, L + cw, c.dark, c.mid, c.light, c.lit); g.fill();
    for (let k = 0; k < sh / 7; k++) { g.strokeStyle = rgba(c.dark, .1 + r() * .16); g.lineWidth = .7; const q = t + k * 7 + r() * 3; g.beginPath(); g.moveTo(L + slope, q); g.lineTo(L + cw - slope, q + r() * 1.5); g.stroke(); }
    g.fillStyle = c.lit; g.fillRect(L + slope - 3, t - 2, cw - slope * 2 + 6, 3.5); g.fillStyle = rgba(c.dark, .5); g.fillRect(L + slope - 2, t + 1.5, cw - slope * 2 + 4, 2.5);
    const m = Math.max(1, Math.round(cw / 19)); for (let k = 0; k < m; k++) { const wx = L + cw * (k + 1) / (m + 1); arch(g, wx, t + sh * .42, Math.min(8, cw * .13), Math.min(20, sh * .26), c.hole); if (sh > 90) arch(g, wx, t + sh * .8, Math.min(8, cw * .13), 18, c.hole); }
    cw *= .68; cy = t;
  }
  function cx0(q) { return x - q / 2; }
  const k = r(); cw /= .68;
  if (k < .55) { cw *= .84; g.beginPath(); g.moveTo(x - cw / 2, cy - 1); g.bezierCurveTo(x - cw * .68, cy - cw * .55, x - cw * .16, cy - cw * .72, x, cy - cw * 1.05); g.bezierCurveTo(x + cw * .16, cy - cw * .72, x + cw * .68, cy - cw * .55, x + cw / 2, cy - 1); g.fillStyle = hgrad(g, x - cw / 2, x + cw / 2, c.dark, c.mid, c.lit); g.fill(); g.fillStyle = c.lit; g.fillRect(x - .8, cy - cw * 1.28, 1.6, cw * .25); }
  else { const q = cw * .82; for (let i = 0; i < 4; i++) { g.fillStyle = i > 1 ? c.lit : c.mid; g.fillRect(x - q / 2 + i * q * .27, cy - 9, q * .17, 10); } }
}

// ---- The two travellers -----------------------------------------------------------
function knee(hx, hy, fx, fy, l) { const dx = fx - hx, dy = fy - hy, d = Math.min(Math.hypot(dx, dy), l * 1.998), a = Math.atan2(dy, dx) - Math.acos(d / (2 * l)); return [hx + Math.cos(a) * l, hy + Math.sin(a) * l]; }
/* o: ph walking phase, step stride 0–1, age 0–1, sit 0–1, coat, lit, dark, skin, hair, hat, wind time */
function person(g, o) {
  const { ph, step, age, sit } = o, st = .05 + age * .24 + sit * .1, hipY = lerp(-45 + age * 2.5, -11, sit) - Math.abs(Math.cos(ph)) * 1.6 * step, hipX = -sit * 4;
  const T = (x, y) => { const s = Math.sin(st), c = Math.cos(st), dy = y; return [hipX + x * c - dy * s * 1, hipY + x * s + dy * c]; }; // torso space, 0,0 at the hip
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const k of [1, 0]) {
    const q = ph + k * Math.PI, fx = lerp(Math.sin(q) * 15 * step, 25 + k * 7, sit), fy = -Math.max(0, Math.cos(q)) * 6.5 * step * (1 - sit) - 2, kn = knee(hipX, hipY, fx, fy, 23.2);
    g.strokeStyle = k ? o.dark : mix(o.dark, o.coat, .25); g.lineWidth = 6; g.beginPath(); g.moveTo(hipX, hipY); g.lineTo(...kn); g.lineTo(fx - 1, fy - 1); g.stroke();
    g.fillStyle = o.boot; g.beginPath(); g.ellipse(fx + 2, fy, 5.6, 2.9, -Math.max(0, -Math.sin(q)) * .3 * step * (1 - sit), 0, TAU); g.fill();
  }
  const sw = Math.sin(ph) * 2.2 * step, hem = lerp(17, 5, sit);
  const nk = T(0, -35), sl = T(-7.5, -32), sr = T(7, -32);
  g.beginPath(); g.moveTo(nk[0], nk[1]); g.quadraticCurveTo(sr[0], sr[1] - 2, sr[0] + 1, sr[1] + 4);
  g.quadraticCurveTo(hipX + 9, hipY - 8, hipX + 11 + sw + sit * 8, hipY + hem); g.quadraticCurveTo(hipX, hipY + hem + 3, hipX - 13 + sw * .6 - o.flap, hipY + hem - 1);
  g.quadraticCurveTo(hipX - 9, hipY - 8, sl[0] - 1, sl[1] + 4); g.quadraticCurveTo(sl[0], sl[1] - 2, nk[0], nk[1]); g.closePath();
  g.fillStyle = hgrad(g, hipX - 12, hipX + 14, o.dark, o.coat, o.lit); g.fill();
  const hd = T(3 + age * 3, -44);
  g.fillStyle = o.skin; g.fillRect(nk[0] - 1.5, nk[1] - 4, 4.5, 6); g.beginPath(); g.arc(hd[0], hd[1], 7.4, 0, TAU); g.fill(); g.beginPath(); g.arc(hd[0] + 7.2, hd[1] + 1, 1.5, 0, TAU); g.fill();
  g.fillStyle = o.hair;
  if (o.hat) {
    g.beginPath(); g.arc(hd[0] - 1, hd[1], 7.8, Math.PI * .72, Math.PI * 1.75); g.fill();
    g.fillStyle = o.hat; g.save(); g.translate(hd[0], hd[1] - 4); g.rotate(-.06 + age * .16); g.beginPath(); g.ellipse(0, 0, 13, 2.6, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-7.5, 0); g.quadraticCurveTo(-7, -10, -1, -9); g.quadraticCurveTo(6, -11, 7.3, 0); g.fill(); g.restore();
  } else {
    g.beginPath(); g.arc(hd[0] - .8, hd[1] - .8, 8.4, Math.PI * .62, Math.PI * 1.86); g.quadraticCurveTo(hd[0] + 1, hd[1] - 2, hd[0] - 2, hd[1] + 3); g.fill();
    g.beginPath(); g.arc(hd[0] - 8, hd[1] - 5.5, 4.2, 0, TAU); g.fill();
  }
  return { neck: nk, head: hd, sl: T(-3, -29), sr: T(4, -29) };
}
function arm(g, a, b, c, w = 5) { const mx = (a[0] + b[0]) / 2 - 2, my = (a[1] + b[1]) / 2 + 4; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(mx, my, b[0], b[1]); g.stroke(); }
function scarf(g, n, A, wind, c, c2, len = 44) {
  g.lineCap = 'round'; g.strokeStyle = c; g.lineWidth = 6.4; g.beginPath(); g.moveTo(n[0] - 4, n[1] - .5); g.quadraticCurveTo(n[0] + 1, n[1] + 3.5, n[0] + 6, n[1] - 1); g.stroke();
  for (const k of [1, 0]) {
    g.beginPath(); const pts = [], L = len * (k ? .72 : 1);
    for (let i = 0; i <= 14; i++) { const f = i / 14; pts.push([n[0] - 4 - f * L * lerp(.35, 1, wind), n[1] + f * L * lerp(.85, .12, wind) + Math.sin(f * 5 - A * 5 + k) * f * 7 * wind + k * 3 * f]); }
    pts.forEach((p, i) => i ? g.lineTo(p[0], p[1] - 2.4) : g.moveTo(p[0], p[1] - 2.2)); pts.reverse().forEach(p => g.lineTo(p[0], p[1] + 2.6)); g.closePath(); g.fillStyle = k ? c2 : c; g.fill();
  }
}
