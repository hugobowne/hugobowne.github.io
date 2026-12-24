// Every scene is { D length, build*() paints its layers once, draw(u, A) one frame }.
// u = seconds since the scene began, A = seconds since the film began.
const V = 30, PAD = 1.7;
let W = 1778, S = 1, cx = null;
const half = (p, D) => W / 2 + p * V * (D / 2 + PAD) + 24;
function layer(hw, y0, y1, draw, res = 1) {
  const c = document.createElement('canvas'), k = S * res; c.width = Math.ceil(hw * 2 * k); c.height = Math.ceil((y1 - y0) * k);
  const g = c.getContext('2d'); g.scale(k, k); g.translate(hw, -y0); draw(g, hw); return { c, hw, y0, w: hw * 2, h: y1 - y0 };
}
const put = (L, off = 0, y = 0, a = 1) => { if (a <= 0) return; cx.globalAlpha = a; cx.drawImage(L.c, -L.hw + off, L.y0 + y, L.w, L.h); cx.globalAlpha = 1; };
const glows = {};
function glow(x, y, r, c, a, sy = 1) {
  if (a <= .003) return; let s = glows[c];
  if (!s) { s = glows[c] = document.createElement('canvas'); s.width = s.height = 128; soft(s.getContext('2d'), 64, 64, 64, c, 1); }
  cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = Math.min(1, a); cx.drawImage(s, x - r, y - r * sy, r * 2, r * 2 * sy); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
}
const wrap = (x, w) => ((x % w) + w) % w;
const BAR = 2.75;

const scenes = [
// ------------------------------------------------------------------ setting out
{ id: 'dusk', D: 5 * BAR, amb: ['#2b2a55', .35], ink: '#f3e6e0', light: '#ffc27a',
  lines: [[1, 7, 'We set out at dusk,'], [7, 13, 'with one lantern between us.']],
  *build() {
    const D = this.D;
    this.sky = layer(W / 2 + 40, 0, 820, (g, hw) => {
      g.fillStyle = vgrad(g, 0, 800, '#1c2050', [.35, '#4a3f7d'], [.62, '#a8678f'], [.82, '#ee9f86'], '#ffd2a0'); g.fillRect(-hw, 0, hw * 2, 820);
      stars(g, hw, 0, 420, 170, 3, '#ffe9dc'); soft(g, 90, 720, 460, '#ffd9a0', .55, .6);
      cloud(g, 120, 470, 620, '#c9708c', .16, 5, '#ffb890'); cloud(g, -300, 560, 760, '#e08a80', .17, 9, '#ffd0a0'); cloud(g, 420, 610, 640, '#f0a184', .18, 12, '#ffe0b0'); cloud(g, -40, 350, 420, '#7d5a94', .17, 15);
    }); yield;
    this.a = layer(half(.12, D), 500, 860, (g, hw) => { hills(g, hw, 640, 46, 1.2, '#8c5f8e', '#d58f8d'); }); yield;
    this.b = layer(half(.28, D), 520, 880, (g, hw) => { hills(g, hw, 690, 40, 4.4, '#5d4a80', '#a56b84'); const r = rng(4); for (let i = 0; i < 90; i++) { const x = (r() * 2 - 1) * hw, y = 690 - wave(x, 4.4) * 40, h = 9 + r() * 17; g.fillStyle = '#54437a'; g.beginPath(); g.ellipse(x, y - h * .5, h * .22, h * .62, 0, 0, TAU); g.fill(); } }); yield;
    this.c = layer(half(.6, D), 480, 900, (g, hw) => {
      hills(g, hw, 752, 22, 2.2, '#3a3365', '#5a4573'); const r = rng(8), X = -232, Y = 752 - wave(X, 2.2) * 22 + 4;
      house(g, X - 46, Y, 74, 40, { wall: '#4a3b68', side: '#2f2852', roof: '#29234a', edge: '#e39a8b' }, r, null, 34);
      g.fillStyle = '#ffd08a'; g.fillRect(X - 34, Y - 28, 9, 13); g.fillRect(X - 17, Y - 28, 9, 13); soft(g, X - 24, Y - 22, 62, '#ffb35c', .5);
      g.strokeStyle = '#2f2852'; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = X + 40 + i * 13; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 760 - wave(x, 2.2) * 22); g.lineTo(x + r() * 2, 743 - wave(x, 2.2) * 22); g.stroke(); }
    }); yield;
    this.g = layer(half(1, D), 740, 1000, (g, hw) => ground(g, hw, 3, '#4a3a63', '#2a2248', '#120f28', '#c07f85', 1700, 13));
  },
  draw(u, A) {
    const o = p => -(u - this.D / 2) * V * p;
    put(this.sky); put(this.a, o(.12)); put(this.b, o(.28)); put(this.c, o(.6)); put(this.g, o(1));
    for (let i = 0; i < 26; i++) { const x = wrap(hash(i, 1) * W * 1.2 + A * 7 * (hash(i, 2) - .3) + o(.8), W * 1.1) - W * .55, y = 730 + hash(i, 3) * 90 + Math.sin(A * .8 + i) * 12; glow(x, y, 7, '#ffd98f', .55 * Math.pow(.5 + .5 * Math.sin(A * 1.3 + i * 2.1), 3)); }
  } },
// ------------------------------------------------------------------ Ilvane
{ id: 'ilvane', D: 6 * BAR, amb: ['#23294f', .34], ink: '#f6ead9', light: '#ffb347',
  lines: [[1.3, 8.4, 'In Ilvane they light a window for everyone who is still on the road.'], [8.6, 15.4, 'Two were already burning when we came over the hill.']],
  *build() {
    const D = this.D, wins = this.wins = [];
    this.sky = layer(W / 2 + 40, 0, 820, (g, hw) => {
      g.fillStyle = vgrad(g, 0, 800, '#0d1638', [.4, '#223a6b'], [.7, '#53668f'], '#b58a94'); g.fillRect(-hw, 0, hw * 2, 820);
      stars(g, hw, 0, 560, 320, 11, '#e8efff'); soft(g, 0, 560, 480, '#6f83b4', .4, .8);
      cloud(g, -330, 520, 640, '#3f5587', .2, 21); cloud(g, 360, 590, 720, '#6a739f', .2, 22, '#c795a0');
    }); yield;
    this.a = layer(half(.12, D), 460, 860, (g, hw) => { hills(g, hw, 640, 60, 7.2, '#344a78', '#66719a'); haze(g, hw, 640, 800, '#8f86a4', .5); }); yield;
    const hillW = clamp(W * .4, 300, 470);
    this.b = layer(half(.32, D), 120, 880, (g, hw) => {
      lampHill(g, 770, 470, hillW, 5, { rock: '#222c52', wall: '#4b5c8b', side: '#28335e', roof: '#8a4f5c', roof2: '#3a3f6e', edge: '#b9a5b8', air: '#5d709f' }, wins);
      lightTower(g, 4, 384, 44, 170, { wall: '#63749f', side: '#2b3661', roof: '#8a4f5c', edge: '#c9b3c0' }, wins);
      haze(g, hw, 640, 800, '#38446f', .6);
    }); yield;
    wins.forEach((w, i) => { w[5] = .2 + Math.pow(w[4], .8) * 12.4 + (770 - w[1]) * .002; w[6] = i % 3 === 0; });
    this.c = layer(half(.62, D), 640, 900, (g, hw) => { hills(g, hw, 764, 24, 5.1, '#1b2346', '#141a38'); const r = rng(6); for (let i = 0; i < 70; i++) { const x = (r() * 2 - 1) * hw, y = 768 - wave(x, 5.1) * 24, h = 20 + r() * 44; if (Math.abs(x) < 120) continue; g.fillStyle = '#161d3c'; g.beginPath(); g.ellipse(x, y - h * .5, h * .17, h * .62, 0, 0, TAU); g.fill(); } }); yield;
    this.g = layer(half(1, D), 740, 1000, (g, hw) => ground(g, hw, 9, '#27305a', '#171d3c', '#0a0d20', '#7a83ad', 1500, 9));
  },
  draw(u, A) {
    const o = p => -(u - this.D / 2) * V * p, b = o(.32);
    put(this.sky); put(this.a, o(.12)); put(this.b, b);
    let lit = 0;
    for (const w of this.wins) { const k = clamp((u - w[5]) / .5); if (k <= 0) continue; lit += k; const f = k * (.86 + .14 * Math.sin(A * 3 + w[4] * 40)); cx.globalAlpha = f; cx.fillStyle = '#ffd98a'; cx.fillRect(w[0] + b, w[1], w[2], w[3]); cx.globalAlpha = 1; if (w[6]) glow(w[0] + b + 2, w[1] + 2, 13, '#ff9d3c', .34 * f); }
    lit /= this.wins.length; glow(b, 560, 420, '#ff9a45', .34 * lit, .8);
    glow(4 + b, 384 - 184, 110, '#ffd28a', .5 + .1 * Math.sin(A * 2)); 
    for (const s of [-1, 1]) { const x = s * 13 - 34 + b; cx.fillStyle = '#fff1c4'; cx.fillRect(x - 4, 640, 8, 12); glow(x, 646, 32 + 3 * Math.sin(A * 2 + s), '#ffa03c', .6); }
    put(this.c, o(.62)); put(this.g, o(1));
  } },
// ------------------------------------------------------------------ Ondelle
{ id: 'ondelle', D: 6 * BAR, amb: ['#12474f', .36], ink: '#e9f7f0', light: '#7fe6d2',
  lines: [[1.3, 8.4, 'Ondelle floats. Each night the tide unties the houses, and by morning everyone has new neighbours.'], [8.6, 15.4, 'You held my sleeve all the way along the wall.']],
  *build() {
    const D = this.D, c = { hull: '#7a3f3a', hull2: '#2c2436', trim: '#f0c48c', wall: ['#e0a58c', '#d9c08e', '#7fa9a6', '#c97f72', '#a9b58a'], side: '#26414f', roof: ['#1f5260', '#7d3b46', '#2b3c5c'], edge: '#f7d9ac' };
    this.sky = layer(W / 2 + 40, 0, 620, (g, hw) => {
      g.fillStyle = vgrad(g, 0, 600, '#052431', [.45, '#0f5660'], [.8, '#3f9a92'], '#a5dcc0'); g.fillRect(-hw, 0, hw * 2, 620); stars(g, hw, 0, 380, 200, 31, '#e6fff4');
      soft(g, 70, 270, 340, '#c9ffe4', .42); soft(g, 70, 270, 130, '#f2ffe9', .3);
      g.fillStyle = '#f6fbe2'; g.beginPath(); g.arc(70, 270, 62, 0, TAU); g.fill(); const r = rng(2); g.save(); g.clip(); for (let i = 0; i < 9; i++) soft(g, 70 + (r() * 2 - 1) * 46, 270 + (r() * 2 - 1) * 46, 12 + r() * 18, '#a9cdb4', .4); g.restore();
      cloud(g, -250, 440, 640, '#2b7f80', .22, 33, '#bfeccf'); cloud(g, 330, 500, 700, '#5fb0a4', .2, 34, '#dff7d9');
    }); yield;
    this.sea = layer(W / 2 + 40, 580, 860, (g, hw) => { g.fillStyle = vgrad(g, 590, 860, '#8fd0ba', [.12, '#3f8f8d'], [.5, '#155460'], '#082c3a'); g.fillRect(-hw, 592, hw * 2, 268); g.fillStyle = 'rgba(230,255,235,.5)'; g.fillRect(-hw, 591.5, hw * 2, 1.4); }); yield;
    const mk = seed => layer(80, -110, 16, g => { boatHouse(g, seed, c); }, 1.1);
    this.kinds = [1, 2, 3, 4, 5, 6, 7].map(mk); yield;
    const r = rng(14), n = Math.round(clamp(W / 46, 13, 34)); this.boats = [];
    for (let i = 0; i < n; i++) { const d = i / (n - 1), spread = half(.3, D) * 1.05; this.boats.push({ d, k: i % 7, x: ((i * .618) % 1 * 2 - 1) * spread, y: 604 + d * d * 128, s: .34 + d * .92, w: (r() * 2 - 1) * 26, p: r() * 9 }); }
    this.g = layer(half(1, D), 740, 1000, (g, hw) => {
      ground(g, hw, 5, '#3b5a5c', '#173740', '#06171f'); const r = rng(9);
      for (let x = -hw; x < hw; x += 0) { const w = 26 + r() * 30; g.fillStyle = mix('#5e8079', '#274b50', r()); g.beginPath(); g.roundRect(x + 1, 790, w - 2, 15 + r() * 3, 4); g.fill(); g.fillStyle = 'rgba(214,250,226,.35)'; g.fillRect(x + 4, 790, w - 9, 1.5); x += w; }
      for (let x = -hw; x < hw; x += 0) { const w = 34 + r() * 38; g.fillStyle = mix('#2b4d50', '#123138', r()); g.beginPath(); g.roundRect(x + 1, 810, w - 2, 26, 5); g.fill(); x += w; }
      g.fillStyle = vgrad(g, 800, 900, 'rgba(6,23,31,0)', '#06171f'); g.fillRect(-hw, 800, hw * 2, 200);
    });
  },
  draw(u, A) {
    const o = p => -(u - this.D / 2) * V * p, m = 70;
    put(this.sky); put(this.sea);
    const bits = Math.round(clamp(W / 5, 110, 260));
    for (let i = 0; i < bits; i++) { // moonlight on the water
      const d = Math.pow(hash(i, 3), 1.6), y = 596 + d * 190, near = hash(i, 9) < .6, x = near ? m + (hash(i, 4) * 2 - 1) * (26 + d * 150) : (hash(i, 4) - .5) * W * 1.05, k = Math.pow(.5 + .5 * Math.sin(A * (1.2 + hash(i, 5)) + i * 1.7), 2), w = (6 + d * 34) * (.4 + k);
      cx.fillStyle = near ? '#f4ffe6' : '#a8e6d2'; cx.globalAlpha = k * (near ? .75 : .28); cx.fillRect(x - w / 2 + Math.sin(A + i) * 3, y, w, .9 + d * 1.4);
    }
    cx.globalAlpha = 1;
    for (const b of this.boats) {
      const L = this.kinds[b.k], x = b.x + o(.08 + b.d * .4) + b.w * (u / this.D), tide = Math.sin(A * .85 + b.p) * 5 * b.s, r = Math.sin(A * .7 + b.p * 2) * .035, y = b.y + tide;
      if (Math.abs(x) > W / 2 + 90 * b.s) continue;
      cx.save(); cx.translate(x, y + 9 * b.s); cx.scale(b.s, -b.s * .62); cx.rotate(-r); cx.globalAlpha = .3; cx.drawImage(L.c, -80, -110 - 10, 160, 126); cx.restore();
      for (let i = 0; i < 5; i++) { cx.globalAlpha = .34; cx.fillStyle = i % 2 ? '#1b5c66' : '#ffcf86'; const q = y + (13 + i * 9) * b.s; cx.fillRect(x - (30 - i * 4) * b.s + Math.sin(A * 1.6 + i * 2 + b.p) * 6 * b.s, q, (52 - i * 8) * b.s, 1.5 * b.s); }
      cx.globalAlpha = 1; cx.save(); cx.translate(x, y); cx.rotate(r); cx.scale(b.s, b.s); cx.drawImage(L.c, -80, -110, 160, 126); cx.restore();
      if (b.d < .75) { cx.globalAlpha = .34 * (1 - b.d); cx.globalAlpha = 1; }
    }
    glow(m, 270, 210, '#9fe8d0', .1); put(this.g, o(1));
  } },
// ------------------------------------------------------------------ Amarelle
{ id: 'amarelle', D: 6 * BAR, amb: ['#c9707f', .12], ink: '#5a1f36', light: '#ff9fb8',
  lines: [[1.3, 8.4, 'Amarelle flowers once in a lifetime.'], [8.6, 15.4, 'We walked as slowly as we could.']],
  *build() {
    const D = this.D, near = { deep: '#c4577a', mid: '#ee93aa', light: '#ffdbe0', bark: '#5b2c3e', barkLit: '#d98a80', wall: '#fff0dc', wallSide: '#d59a98', roof: '#b5485f', roof2: '#7f5a86', edge: '#fff4e4', win: '#ffbf63' };
    const far = k => Object.fromEntries(Object.entries(near).map(([a, b]) => [a, mix(b, '#ffd3c4', k)]));
    this.sky = layer(W / 2 + 40, 0, 820, (g, hw) => {
      g.fillStyle = vgrad(g, 0, 800, '#8fb7cf', [.32, '#e3cdd0'], [.62, '#ffd9c0'], '#fff0cf'); g.fillRect(-hw, 0, hw * 2, 820); soft(g, -120, 430, 520, '#fff6d8', .85); g.fillStyle = '#fffbe9'; g.beginPath(); g.arc(-120, 430, 46, 0, TAU); g.fill();
      cloud(g, 260, 250, 640, '#ffffff', .2, 41, '#ffffff'); cloud(g, -330, 330, 520, '#ffe6df', .24, 42); cloud(g, 120, 610, 900, '#ffd0c4', .26, 43, '#fff4e0');
    }); yield;
    this.a = layer(half(.14, D), 380, 880, (g, hw) => { hills(g, hw, 690, 40, 3.3, '#eab0b0', '#ffd9c4'); for (let i = -4; i <= 4; i++) blossomTree(g, i * 215 + 60, 700, 190 + hash(i, 1) * 70, 50 + i, far(.62), { n: 1100, homes: 5 }); haze(g, hw, 560, 760, '#ffe2cc', .55); }); yield;
    this.b = layer(half(.3, D), 240, 880, (g, hw) => { hills(g, hw, 738, 22, 6.3, '#d98d98', '#f3b8ac'); for (const [x, s, q] of [[-330, 390, 61], [335, 420, 62], [-690, 420, 63], [720, 380, 64], [1040, 400, 65], [-1050, 380, 66]]) if (Math.abs(x) < hw + 200) blossomTree(g, x, 748, s, q, far(.3), { n: 3000, homes: 10 }); haze(g, hw, 600, 790, '#ffd2bd', .5); }); yield;
    this.c = layer(Math.min(half(.42, D), 520), 90, 880, (g, hw) => { blossomTree(g, 0, 786, 640, 77, near, { n: 8600, homes: 20 }); }); yield;
    this.g = layer(half(1, D), 740, 1000, (g, hw) => { ground(g, hw, 12, '#f0a9ae', '#f6c0b8', '#ffdcd0', '#e07f95', 700, 8); const r = rng(7); for (let i = 0; i < hw * 3; i++) { const k = r(); g.fillStyle = rgba(['#fff0ee', '#f28fa8', '#ffcdd4'][r() * 3 | 0], .75); g.beginPath(); g.ellipse((r() * 2 - 1) * hw, 792 + k * k * 200, 2.4 + k * 2, 1.3 + k, r() * 3, 0, TAU); g.fill(); } });
  },
  draw(u, A) {
    const o = p => -(u - this.D / 2) * V * p;
    put(this.sky);  put(this.a, o(.14)); put(this.b, o(.3)); put(this.c, o(.42)); put(this.g, o(1));
    const n = Math.round(clamp(W / 4.4, 120, 330)), cols = ['#ffe3e6', '#f796ae', '#ffc2cd', '#fff6f2'];
    for (let i = 0; i < n; i++) { const d = .35 + hash(i, 1) * .9, sp = 26 + hash(i, 2) * 34, y = wrap(hash(i, 3) * 1000 + A * sp * d, 860) - 20, x = wrap(hash(i, 4) * W * 1.3 - A * 22 * d + o(d * .6) + Math.sin(A * .9 + i) * 26, W * 1.1) - W * .55, a = A * (1 + hash(i, 5) * 2) + i; cx.fillStyle = cols[i & 3]; cx.globalAlpha = .9; cx.beginPath(); cx.ellipse(x, y, 4.6 * d, 2.9 * d * Math.abs(Math.sin(a)) + .5, a * .6, 0, TAU); cx.fill(); }
    cx.globalAlpha = 1;
  } },
// ------------------------------------------------------------------ Quire
{ id: 'quire', D: 6 * BAR, amb: ['#5b6a86', .2], ink: '#2b3450', light: '#fff3d6',
  lines: [[1.3, 8.4, 'Quire is folded out of letters nobody sent.'], [8.6, 15.4, 'We read what we could before the roofs flew away.']],
  *build() {
    const D = this.D, c = { light: '#fffdf4', mid: '#f3ead8', half: '#d9d3cd', shade: '#9ba5b8', shade2: '#b9bfca', ink: '#3b4a74', win: '#ffc777' }, far = k => Object.fromEntries(Object.entries(c).map(([a, b]) => [a, mix(b, '#c3cddb', k)]));
    this.tops = [];
    this.sky = layer(W / 2 + 40, 0, 820, (g, hw) => { g.fillStyle = vgrad(g, 0, 800, '#6f8db3', [.4, '#a9bcd0'], [.75, '#dfe0de'], '#fbecd2'); g.fillRect(-hw, 0, hw * 2, 820); soft(g, 150, 640, 560, '#fff3d4', .75, .7); cloud(g, -210, 260, 700, '#eef3f7', .2, 51, '#ffffff'); cloud(g, 330, 400, 760, '#e8ecf0', .22, 52, '#ffffff'); cloud(g, 0, 620, 1000, '#f7efe2', .24, 53, '#ffffff'); }); yield;
    const row = (g, hw, base, n, w0, h0, h1, q, col, rec, p) => { const r = rng(q), step = hw * 2 / n; for (let i = 0; i < n; i++) { const x = -hw + step * (i + .5) + (r() - .5) * step * .4, mid = Math.exp(-Math.pow(x / 260, 2)), t = paperTower(g, x, base, w0 * (.7 + r() * .6), lerp(h0, h1, r() * .5 + mid * .6), q * 9 + i, col); if (rec) this.tops.push([t[0], t[1], p]); } };
    this.a = layer(half(.12, D), 300, 880, (g, hw) => { row(g, hw, 760, Math.round(hw / 27), 54, 90, 300, 3, far(.68)); haze(g, hw, 540, 780, '#eee6da', .75); }); yield;
    this.b = layer(half(.27, D), 160, 880, (g, hw) => { row(g, hw, 775, Math.round(hw / 42), 82, 120, 420, 5, far(.32), 1, .27); haze(g, hw, 600, 800, '#e8e4dc', .6); }); yield;
    this.c = layer(half(.5, D), 90, 880, (g, hw) => { const n = Math.ceil(hw / 330); for (let i = -n; i <= n; i++) { const x = i * 330 - 105, h = i === 0 ? 560 : 250 + hash(i, 5) * 210; this.tops.push([...paperTower(g, x, 792, 118, h, 80 + i, c), .5]); this.tops.push([...paperTower(g, x + 128 + hash(i, 2) * 30, 792, 84, h * .52, 90 + i, c), .5]); } haze(g, hw, 700, 800, '#d9d8d6', .4); }); yield;
    this.g = layer(half(1, D), 740, 1000, (g, hw) => {
      g.fillStyle = vgrad(g, 788, 1000, '#cfcdcb', [.3, '#e6e0d6'], '#f6efe2'); g.fillRect(-hw, 789, hw * 2, 211); const r = rng(3);
      for (let i = 0; i < hw / 9; i++) { const x = (r() * 2 - 1) * hw, k = r(), y = 794 + k * 190, w = 26 + k * 60, h = 5 + k * 14, a = (r() - .5) * 26; poly(g, [[x, y], [x + w, y + a * .2], [x + w + a, y + h], [x + a, y + h * 1.1]], rgba(mix('#ffffff', '#c3c8d2', r()), .75)); g.strokeStyle = 'rgba(59,74,116,.16)'; g.lineWidth = .8; for (let j = 1; j < 3; j++) { g.beginPath(); g.moveTo(x + 5 + a * j / 3, y + h * j / 3); g.lineTo(x + w * .8 + a * j / 3, y + h * j / 3 + a * .1); g.stroke(); } }
    });
  },
  draw(u, A) {
    const o = p => -(u - this.D / 2) * V * p; put(this.sky); put(this.a, o(.12)); put(this.b, o(.27));
    const birds = (from, to, front) => { for (let i = from; i < to; i++) {
      const t = this.tops[i * 7 % this.tops.length]; if ((t[2] > .4) !== front) continue; const go = u - (front ? 6.6 : 3.4) - hash(i, 1) * 6; if (go < 0) continue;
      const x = t[0] + o(t[2]) + go * (34 + hash(i, 2) * 46) + Math.sin(go * .9 + i) * 22, y = t[1] + 16 - go * (26 + hash(i, 3) * 40) - go * go * 2, s = (front ? 19 : 12) * (.6 + hash(i, 4) * .8) * ease(go * 2.2);
      if (y > -40 && Math.abs(x) < W / 2 + 40) paperBird(cx, x, y, s, Math.sin(A * (6 + hash(i, 5) * 3) + i), 1, front ? '#fffdf4' : '#eef0ef', front ? '#a3aec2' : '#b6c0cf'); } };
    const n = Math.round(clamp(W / 12, 60, 130)); birds(0, n, false); put(this.c, o(.5)); birds(0, n, true); glow(150, 640, 420, '#ffe2ac', .16, .7); put(this.g, o(1));
  } },
// ------------------------------------------------------------------ Tollen
{ id: 'tollen', D: 6 * BAR, amb: ['#7a2b2a', .26], ink: '#ffeccb', light: '#ffc14d',
  lines: [[1.3, 8.4, 'In Tollen a bell is rung for everyone who has ever been loved.'], [8.6, 15.4, 'They ring all day.']],
  *build() {
    const D = this.D, c = { wallTop: '#e8905a', wall: '#a8473f', sideTop: '#7d2f3c', side: '#4a1d33', edge: '#ffd08a', dark: '#5b2235', hole: '#3a1530', open: '#ffcf79', roofLit: '#e8a35c', roof: '#8f3b45', roofDark: '#43193a' }, far = k => Object.fromEntries(Object.entries(c).map(([a, b]) => [a, mix(b, '#ee8d5b', k)]));
    this.bells = [];
    this.sky = layer(W / 2 + 40, 0, 820, (g, hw) => { g.fillStyle = vgrad(g, 0, 800, '#5a2350', [.3, '#b0405a'], [.6, '#f0824f'], [.85, '#ffc263'], '#ffe4a0'); g.fillRect(-hw, 0, hw * 2, 820); soft(g, 40, 610, 560, '#fff0b0', .9); g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(40, 610, 60, 0, TAU); g.fill(); cloud(g, -260, 240, 760, '#8d3560', .22, 61, '#ff9d6a'); cloud(g, 340, 330, 760, '#d2585a', .22, 62, '#ffc27c'); cloud(g, 0, 470, 800, '#f59a5c', .22, 63, '#ffe6a4'); }); yield;
    const row = (g, hw, base, step, w, h0, h1, q, col, p) => { const r = rng(q); for (let x = -hw; x < hw; x += step * (.7 + r() * .6)) { const mid = Math.exp(-Math.pow(x / 280, 2)), b = bellTower(g, x, base, w * (.75 + r() * .5), lerp(h0, h1, r() * .55 + mid * .5), col, q + (x | 0)); this.bells.push([b[0], b[1], b[2], p, r() * 9]); } };
    this.a = layer(half(.12, D), 260, 880, (g, hw) => { row(g, hw, 770, 52, 30, 130, 330, 3, far(.66), .12); haze(g, hw, 560, 780, '#ffc877', .8); }); yield;
    this.b = layer(half(.28, D), 140, 880, (g, hw) => { row(g, hw, 780, 96, 50, 170, 460, 8, far(.3), .28); haze(g, hw, 620, 800, '#f59a58', .6); }); yield;
    this.c = layer(half(.5, D), 60, 880, (g, hw) => { const n = Math.ceil(hw / 380); for (let i = -n; i <= n; i++) for (const [dx, w, h] of [[-138, 84, i ? 330 + hash(i, 4) * 190 : 610], [148, 66, i ? 240 + hash(i, 6) * 160 : 380]]) { const x = i * 380 + dx, b = bellTower(g, x, 792, w, h, c, i * 3 + dx); this.bells.push([b[0], b[1], b[2], .5, hash(i, dx) * 9, 1]); } haze(g, hw, 690, 800, '#7a2a3a', .4); }); yield;
    this.g = layer(half(1, D), 740, 1000, (g, hw) => ground(g, hw, 15, '#9c4440', '#5a2136', '#260c20', '#ffb062', 1300, 9));
  },
  draw(u, A) {
    const o = p => -(u - this.D / 2) * V * p; put(this.sky); glow(40, 610, 300, '#ffd983', .3);
    const ring = f => { for (const b of this.bells) if (b[3] === f) { const x = b[0] + o(f); if (Math.abs(x) > W / 2 + 60) continue; const a = Math.sin(A * (Math.PI * 2 / BAR) * (b[5] ? 1 : 1.5) + b[4]) * .5; bell(cx, x, b[1], b[2], a); } };
    const rings = f => { cx.globalCompositeOperation = 'lighter'; for (const b of this.bells) if (b[3] === f && (b[5] || hash(b[0], 2) < .28)) { const x = b[0] + o(f); if (Math.abs(x) > W / 2 + 160) continue; for (let k = 0; k < 3; k++) { const q = ((A / (BAR * (b[5] ? 1 : 1.5)) + b[4] / 9 + k / 3) % 1), R = b[2] * 2 + q * (b[5] ? 250 : 110); cx.strokeStyle = '#ffdf98'; cx.globalAlpha = (1 - q) * (1 - q) * (b[5] ? .5 : .36) * span(u, -1, 3); cx.lineWidth = 2.4 * (1 - q) + .4; cx.beginPath(); cx.arc(x, b[1] + b[2], R, 0, TAU); cx.stroke(); } } cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; };
    put(this.a, o(.12)); ring(.12); put(this.b, o(.28)); ring(.28); rings(.28); put(this.c, o(.5)); ring(.5); rings(.5); put(this.g, o(1));
    for (let i = 0; i < 40; i++) { const x = wrap(hash(i, 1) * W * 1.2 + A * 9 + o(.7), W * 1.1) - W * .55, y = 780 - wrap(hash(i, 2) * 600 + A * 12, 600); glow(x, y, 5, '#ffe0a0', .4 * hash(i, 3)); }
  } },
// ------------------------------------------------------------------ Vey
{ id: 'vey', D: 6 * BAR, amb: ['#1b3350', .46], ink: '#dcebf7', light: '#a9d8ff',
  lines: [[1.3, 8.4, 'You can only see Vey when it rains.'], [8.6, 15.4, 'We stood there soaked, hoping it would go on.']],
  *build() {
    const D = this.D;
    this.sky = layer(W / 2 + 40, 0, 820, (g, hw) => { g.fillStyle = vgrad(g, 0, 800, '#0d1a2d', [.45, '#20405d'], [.8, '#3f6a83'], '#6f97a4'); g.fillRect(-hw, 0, hw * 2, 820); for (let i = 0; i < 7; i++) cloud(g, (hash(i, 1) - .5) * hw * 1.8, 60 + i * 34, 620, i % 2 ? '#16293f' : '#2a4a66', .26, 70 + i); soft(g, 0, 700, 520, '#93bcc4', .4, .5); }); yield;
    const R = [rainRow(3, half(.14, D), 780, 110, 250, 170), rainRow(9, half(.28, D), 786, 90, 260, 260), rainRow(21, half(.5, D), 792, 60, 190, 330)], P = this.P = [.14, .28, .5];
    this.rows = R; this.L = [];
    for (let i = 0; i < 3; i++) { this.L.push(layer(half(P[i], D), 60, 820, (g) => rainDraw(g, R[i], ['#7fb2d2', '#a2d3ee', '#d3efff'][i], [.42, .62, .95][i], i + 4))); yield; }
    this.lines2 = R.map((row, i) => { const hw = half(P[i], D), t = []; for (let x = -hw; x < hw; x += 3) t.push(roofLine([row], x)); return { hw, t }; }); yield;
    this.g = layer(half(1, D), 740, 1000, (g, hw) => { ground(g, hw, 19, '#2b4a5f', '#13263a', '#070f1c', '#6f9cb0', 500, 6); const r = rng(4); for (let i = 0; i < hw / 16; i++) { const k = r(), x = (r() * 2 - 1) * hw, y = 806 + k * 90; g.fillStyle = rgba('#9cc9da', .16); g.beginPath(); g.ellipse(x, y, 30 + k * 60, 2 + k * 5, 0, 0, TAU); g.fill(); } });
  },
  draw(u, A) {
    const o = p => -(u - this.D / 2) * V * p, wet = pulse(u, -1, 6, 16.2, 19), rain = span(u, -1.5, 3); put(this.sky);
    for (let i = 0; i < 3; i++) {
      const off = o(this.P[i]); put(this.L[i], off, 0, wet * (.86 + .14 * Math.sin(A * 1.7 + i))); const T = this.lines2[i], n = Math.round(clamp(W / 7, 70, 210)) * (.6 + i * .4); cx.fillStyle = '#ffffff';
      for (let j = 0; j < n; j++) { const c = A * 2.6 + hash(j, i) * 7, k = Math.floor(c), f = c - k, x = (hash(j + i * 300, k) - .5) * W * 1.04, y = T.t[clamp(Math.round((x - off + T.hw) / 3), 0, T.t.length - 1)]; if (y > 779) continue; const s = .8 + i * .55; cx.globalAlpha = (1 - f) * (.45 + i * .25) * rain; cx.fillRect(x - f * 7 * s, y - Math.sin(f * 3.1) * 9 * s, s, s); cx.fillRect(x + f * 6 * s, y - Math.sin(f * 3.1) * 7 * s, s, s); cx.fillRect(x, y - 1.5, s * 1.4, s * 1.4); }
      cx.globalAlpha = 1;
    }
    put(this.g, o(1)); cx.strokeStyle = '#cfe9f7'; cx.lineCap = 'round';
    for (let d = 0; d < 3; d++) { cx.beginPath(); const n = Math.round(clamp(W / 11, 45, 130)), len = 16 + d * 20, sp = 700 + d * 420; for (let i = 0; i < n; i++) { const y = wrap(hash(i, d + 1) * 1100 + A * sp, 1100) - 60, x = (hash(i, d + 5 + Math.floor((hash(i, d + 1) * 1100 + A * sp) / 1100)) - .5) * W * 1.15; cx.moveTo(x, y); cx.lineTo(x - len * .1, y + len); } cx.globalAlpha = (.16 + d * .08) * rain; cx.lineWidth = .7 + d * .5; cx.stroke(); }
    for (let i = 0; i < 46; i++) { const c = A * 1.8 + hash(i, 61) * 5, k = Math.floor(c), f = c - k, x = (hash(i + 90, k) - .5) * W, y = 800 + hash(i + 40, k) * 90; cx.globalAlpha = (1 - f) * .5 * rain; cx.lineWidth = .9; cx.beginPath(); cx.ellipse(x, y, f * 13, f * 3.6, 0, 0, TAU); cx.stroke(); } cx.globalAlpha = 1;
  } },
// ------------------------------------------------------------------ Osk
{ id: 'osk', D: 6 * BAR, amb: ['#8794bb', .24], ink: '#2c3560', light: '#e4ecff',
  lines: [[1.3, 8.4, 'In Osk the snow keeps every footprint.'], [8.6, 15.4, 'We looked back and could see the whole way we had come.']],
  *build() {
    const D = this.D, c = { wall: '#8f86ad', wallLow: '#b9aecb', side: '#4f5688', sideLow: '#7780ab', snow: '#fbfcff', snowShade: '#b4c3e6' }, far = k => Object.fromEntries(Object.entries(c).map(([a, b]) => [a, mix(b, '#ccd5ec', k)]));
    this.smoke = [];
    this.sky = layer(W / 2 + 40, 0, 820, (g, hw) => { g.fillStyle = vgrad(g, 0, 800, '#6b7cb4', [.42, '#a4b0d8'], [.75, '#dcd9ea'], '#fbe4de'); g.fillRect(-hw, 0, hw * 2, 820); soft(g, -90, 640, 460, '#ffe9dc', .7, .6); cloud(g, 200, 220, 860, '#c6cfe8', .28, 81, '#eef2ff'); cloud(g, -280, 380, 820, '#dfe2f0', .28, 82, '#ffffff'); }); yield;
    this.a = layer(half(.1, D), 380, 880, (g, hw) => { const r = rng(2); for (let i = -3; i < 5; i++) { const x = i * 250 + 40, h = 170 + r() * 120; poly(g, [[x - 230, 780], [x, 740 - h], [x + 240, 780]], '#b9c5e6'); poly(g, [[x, 740 - h], [x + 240, 780], [x + 40, 780], [x + 22, 740 - h * .55]], '#9eacd6'); } haze(g, hw, 480, 760, '#eee4ee', .85); }); yield;
    const row = (g, hw, base, step, w, h0, h1, q, col, p) => { const r = rng(q); for (let x = -hw; x < hw; x += step * (.75 + r() * .5)) { const m = Math.exp(-Math.pow(x / 240, 2)), s = snowHouse(g, x, base + r() * 8, w * (.8 + r() * .45), lerp(h0, h1, r() * .5 + m * .55), col, q + (x | 0)); if (s) this.smoke.push([s[0], s[1], p]); } };
    this.b = layer(half(.2, D), 380, 880, (g, hw) => { hills(g, hw, 730, 26, 2.6, '#dfe5f6', '#f4f0f6'); row(g, hw, 742, 60, 50, 40, 190, 4, far(.55), .2); haze(g, hw, 640, 780, '#eee9f4', .6); }); yield;
    this.c = layer(half(.34, D), 260, 880, (g, hw) => { hills(g, hw, 768, 14, 6.1, '#eef1fb', '#e3e8f8'); row(g, hw, 776, 92, 76, 50, 250, 11, far(.22), .34); haze(g, hw, 690, 800, '#e6e8f6', .5); }); yield;
    this.d = layer(half(.55, D), 200, 880, (g, hw) => { const n = Math.ceil(hw / 460); for (let i = -n; i <= n; i++) { const s = snowHouse(g, i * 460 + 150, 792, 128, i ? 110 + hash(i, 3) * 90 : 236, c, 31 + i * 2); if (s) this.smoke.push([s[0], s[1], .55]); const q = snowHouse(g, i * 460 - 172, 794, 104, 90 + hash(i, 8) * 60, c, 44 + i); if (q) this.smoke.push([q[0], q[1], .55]); } }); yield;
    this.g = layer(half(1, D), 740, 1000, (g, hw) => { g.beginPath(); g.moveTo(-hw, 1000); for (let x = -hw; x <= hw + 6; x += 6) g.lineTo(x, 787 - wave(x, 8) * 5); g.lineTo(hw + 6, 1000); g.fillStyle = vgrad(g, 782, 1000, '#cfd8f0', [.25, '#eef1fb'], '#ffffff'); g.fill(); const r = rng(5); for (let i = 0; i < hw / 5; i++) soft(g, (r() * 2 - 1) * hw, 800 + r() * 190, 20 + r() * 50, '#b9c7e8', .2, .12); });
  },
  draw(u, A) {
    const o = p => -(u - this.D / 2) * V * p; put(this.sky); put(this.a, o(.1));
    const puffs = p => { for (const s of this.smoke) if (s[2] === p) { const x = s[0] + o(p); if (Math.abs(x) > W / 2 + 80) continue; for (let k = 0; k < 7; k++) { const f = (A * .11 + k / 7 + hash(s[0], 1)) % 1; cx.globalAlpha = .3 * (1 - f) * Math.min(1, f * 6); cx.fillStyle = '#f7f4fb'; cx.beginPath(); cx.arc(x - f * f * 46 + Math.sin(f * 6 + s[0]) * 4, s[1] - f * 100 * (.5 + p), (2 + f * 15) * (.55 + p), 0, TAU); cx.fill(); } cx.globalAlpha = 1; } };
    put(this.b, o(.2)); puffs(.2); put(this.c, o(.34)); puffs(.34); put(this.d, o(.55)); puffs(.55); put(this.g, o(1));
    // footprints: two lines of them, all the way back
    const step = 21, m = V * u; cx.fillStyle = '#8f9fcb';
    for (let i = 0; i < W / step + 2; i++) for (const [q, dy] of [[-24, 0], [14, 3.5]]) { const x = q - wrap(m, step) - i * step; if (x < -W / 2 - 10) break; cx.globalAlpha = .75; cx.beginPath(); cx.ellipse(x, 802 + dy + ((i + Math.floor(m / step)) % 2 ? 2.6 : 0), 5, 1.8, 0, 0, TAU); cx.fill(); } cx.globalAlpha = 1;
    const n = Math.round(clamp(W / 3.6, 150, 420)); cx.fillStyle = '#ffffff';
    for (let i = 0; i < n; i++) { const d = .3 + hash(i, 1) * 1.1, y = wrap(hash(i, 2) * 1000 + A * 44 * d, 1020) - 10, x = wrap(hash(i, 3) * W * 1.2 - A * 9 * d + o(d * .7) + Math.sin(A * .6 + i) * 18, W * 1.08) - W * .54; cx.globalAlpha = .5 + .5 * hash(i, 4); cx.beginPath(); cx.arc(x, y, 1.1 + d * 1.7, 0, TAU); cx.fill(); } cx.globalAlpha = 1;
  } },
// ------------------------------------------------------------------ Ashere
{ id: 'ashere', D: 6 * BAR, amb: ['#8a4030', .26], ink: '#ffeeda', light: '#ff9a62',
  lines: [[1.3, 8.4, 'Ashere is made of sand, and the wind was already up.'], [8.6, 15.4, 'We stayed until the last tower.']],
  *build() {
    const D = this.D, c = { dark: '#8c4038', mid: '#c96f4c', light: '#eba566', lit: '#ffdc9c', hole: '#6b2a34' }, far = k => Object.fromEntries(Object.entries(c).map(([a, b]) => [a, mix(b, '#f0a98a', k)]));
    this.sky = layer(W / 2 + 40, 0, 820, (g, hw) => { g.fillStyle = vgrad(g, 0, 800, '#4d3a6b', [.35, '#a85a78'], [.65, '#ef9a7e'], '#ffd9a4'); g.fillRect(-hw, 0, hw * 2, 820); stars(g, hw, 0, 260, 80, 91, '#ffe6da'); soft(g, 175, 600, 480, '#fff0c0', .85); g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(175, 600, 50, 0, TAU); g.fill(); cloud(g, -200, 330, 900, '#c06a80', .2, 92, '#ffb893'); cloud(g, 260, 460, 800, '#f2a584', .22, 93, '#ffe0b0'); }); yield;
    const dunes = (g, hw, y, amp, q, a, b, l) => { hills(g, hw, y, amp, q, a, b); g.strokeStyle = l; g.lineWidth = 2; g.beginPath(); for (let x = -hw; x <= hw; x += 6) g.lineTo(x, y - wave(x, q) * amp); g.stroke(); };
    this.a = layer(half(.12, D), 560, 880, (g, hw) => { dunes(g, hw, 700, 40, 2.9, '#dc8a72', '#f7c096', '#ffe0b4'); }); yield;
    const city = (hw, base, step, w, h0, h1, q, col, sig) => layer(hw, 120, 830, g => { const r = rng(q); for (let x = -hw + 40; x < hw - 40; x += step * (.7 + r() * .6)) { const m = Math.exp(-Math.pow(x / sig, 2)); sandTower(g, x, base, w * (.75 + r() * .5), lerp(h0, h1, r() * .35 + m * .7), col, q + (x | 0)); } speckle(g, hw, 200, 830, 5200, q, '#6b2a34', '#fff0c8', .3); });
    this.cities = [[city(half(.24, D), 772, 62, 56, 60, 330, 5, far(.42), 330), .24], [city(half(.42, D), 792, 116, 92, 70, 520, 12, c, 250), .42]];
    for (const q of this.cities) { // which grains go, and when
      const L = q[0], cells = [], s = 15, g = L.c.getContext('2d'), k = L.c.width / L.w, img = g.getImageData(0, 0, L.c.width, L.c.height).data;
      q[2] = document.createElement('canvas'); q[2].width = L.c.width; q[2].height = L.c.height; q[2].getContext('2d').drawImage(L.c, 0, 0);
      for (let y = L.y0 + s / 2; y < 800; y += s) for (let x = -L.hw + s / 2; x < L.hw; x += s) { const i = (Math.floor((y - L.y0) * k) * L.c.width + Math.floor((x + L.hw) * k)) * 4; if (img[i + 3] < 40) continue; const t = 3 + (y - 220) / 580 * 9.6 - x / L.hw * 2.2 + (wave(x * 3 + y * 2, 5) + hash(x, y)) * 1.1; cells.push([t, x, y, `rgb(${img[i]},${img[i + 1]},${img[i + 2]})`]); }
      cells.sort((a, b) => a[0] - b[0]); q[3] = cells; q[4] = 0; yield;
    }
    this.c = layer(half(.7, D), 690, 900, (g, hw) => dunes(g, hw, 776, 16, 7.7, '#c4694f', '#a04c48', '#ffcf96')); yield;
    this.g = layer(half(1, D), 740, 1000, (g, hw) => { ground(g, hw, 23, '#c46a50', '#7c3440', '#34142a'); const r = rng(5); for (let i = 0; i < 60; i++) { const y = 800 + Math.pow(i / 60, 1.5) * 150; g.strokeStyle = rgba(i % 2 ? '#ffc890' : '#5b2238', .2 * (1 - i / 70)); g.lineWidth = 1.3; g.beginPath(); for (let x = -hw; x <= hw; x += 14) g.lineTo(x, y + wave(x * 2.4, i * .7) * 4); g.stroke(); } });
  },
  draw(u, A) {
    const o = p => -(u - this.D / 2) * V * p; put(this.sky); glow(175, 600, 320, '#ffd79a', .28); put(this.a, o(.12));
    for (const q of this.cities) {
      const [L, p, live, cells] = q, g = live.getContext('2d'), k = L.c.width / L.w, off = o(p);
      if (q[4] && cells[q[4] - 1][0] > u) { g.globalCompositeOperation = 'copy'; g.drawImage(L.c, 0, 0); q[4] = 0; }
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
      while (q[4] < cells.length && cells[q[4]][0] <= u) { const c = cells[q[4]++]; g.beginPath(); g.arc((c[1] + L.hw) * k, (c[2] - L.y0) * k, (11 + hash(c[1], c[2]) * 5) * k, 0, TAU); g.fill(); }
      cx.drawImage(live, -L.hw + off, L.y0, L.w, L.h);
      for (let i = q[4] - 1; i >= 0 && u - cells[i][0] < 2.6; i--) { const c = cells[i], a = u - c[0], f = a / 2.6; for (let j = 0; j < 3; j++) { const h = hash(i, j), x = c[1] + off + (h - .5) * 14 + a * a * (26 + h * 44) + a * 16, y = c[2] + (hash(j, i) - .5) * 14 - Math.sin(a * 1.4 + h * 6) * 12 + a * 8 * (h - .3); if (x > W / 2 + 10 || x < -W / 2) continue; cx.globalAlpha = (1 - f) * .85; cx.fillStyle = c[3]; cx.fillRect(x, y, 3.2 + a * 3, 1.7); } } cx.globalAlpha = 1;
    }
    put(this.c, o(.7)); put(this.g, o(1));
    cx.fillStyle = '#ffd9a6'; const n = Math.round(clamp(W / 6, 70, 200)); for (let i = 0; i < n; i++) { const sp = 150 + hash(i, 1) * 260, x = wrap(hash(i, 2) * W + A * sp, W * 1.1) - W * .55, y = 560 + Math.pow(hash(i, 3), .6) * 300 + Math.sin(A * 2 + i) * 7; cx.globalAlpha = .34 * hash(i, 4) * span(u, 0, 5); cx.fillRect(x, y, 10 + sp * .07, 1.2); } cx.globalAlpha = 1;
  } },
];
