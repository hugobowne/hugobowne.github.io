// The last scene: the blank plain, the lantern opened, and the city it had been holding.
const ZOOM = .84;
const HOME = [ // which city each piece came from, where it lands, how it is drawn
  { x: 10, y: 700, w: 130, h: 470, draw(g) { const wins = []; lampHill(g, 0, 150, 105, 17, { rock: '#1d2850', wall: '#566a9c', side: '#2a3663', roof: '#8a4f5c', roof2: '#3a3f6e', edge: '#c9b3c0', air: '#5d709f' }, wins, 5); lightTower(g, 0, -100, 40, 265, { wall: '#6d80ad', side: '#2f3b68', roof: '#a45a62', edge: '#dcc6cc' }, wins); wins.forEach(w => { g.fillStyle = '#ffd98a'; g.fillRect(w[0], w[1], w[2], w[3]); soft(g, w[0] + 2, w[1] + 2, 10, '#ff9d3c', .3); }); soft(g, 0, -380, 90, '#ffd28a', .7); }, c: '#ffb347', peak: [10, 330] },
  { x: 128, y: 768, w: 110, h: 130, draw(g) { const c = { hull: '#7a3f3a', hull2: '#2c2436', trim: '#f0c48c', wall: ['#e0a58c', '#d9c08e', '#7fa9a6'], side: '#26414f', roof: ['#1f5260', '#7d3b46', '#2b3c5c'], edge: '#f7d9ac' }; soft(g, 0, 12, 100, '#5fd3c4', .5, .16); for (let i = 0; i < 16; i++) { g.fillStyle = rgba('#c9fff0', .5 * hash(i, 1)); g.fillRect((hash(i, 2) - .5) * 160, 5 + hash(i, 3) * 13, 10 + hash(i, 4) * 26, 1.2); } for (const [x, y, s, q] of [[-46, -4, .62, 3], [50, -2, .7, 5], [2, 6, .82, 1]]) { g.save(); g.translate(x, y); g.scale(s, s); boatHouse(g, q, c); g.restore(); } }, c: '#7fe6d2', peak: [128, 730] },
  { x: -140, y: 742, w: 180, h: 290, draw(g) { blossomTree(g, 0, 0, 246, 77, { deep: '#a84a70', mid: '#ee8fa9', light: '#ffdbe2', bark: '#4b2438', barkLit: '#d98a80', wall: '#fff0dc', wallSide: '#c58a90', roof: '#b5485f', roof2: '#7f5a86', edge: '#fff4e4', win: '#ffcf7a' }, { n: 3600, homes: 9 }); }, c: '#ff9fb8', peak: [-140, 590] },
  { x: 88, y: 724, w: 70, h: 400, draw(g) { const c = { light: '#fffdf4', mid: '#e9deca', half: '#b9b6c4', shade: '#68749a', shade2: '#8f98b4', ink: '#3b4a74', win: '#ffc777' }; paperTower(g, 24, 0, 46, 180, 15, c); paperTower(g, -10, 4, 66, 290, 82, c); }, c: '#fff3d6', peak: [80, 440] },
  { x: -62, y: 722, w: 70, h: 440, draw(g) { const c = { wallTop: '#f0a068', wall: '#a8473f', sideTop: '#7d2f3c', side: '#3f1a35', edge: '#ffd08a', dark: '#5b2235', hole: '#3a1530', open: '#ffcf79', roofLit: '#f0b06a', roof: '#8f3b45', roofDark: '#43193a' }; let b = bellTower(g, 26, 0, 32, 190, c, 4); bell(g, b[0], b[1], b[2], .2); b = bellTower(g, -12, 4, 46, 292, c, 7); bell(g, b[0], b[1], b[2], -.25); soft(g, b[0], b[1] + 8, 60, '#ffc96a', .4); }, c: '#ffc14d', peak: [-74, 460] },
  { x: 176, y: 730, w: 100, h: 330, draw(g) { const rows = [{ x: -44, w: 40, base: 0, y: -150, top: [[-44, -150], [-24, -190], [-4, -150]] }, { x: -8, w: 46, base: 0, y: -200, top: [[-8, -200], [5, -200], [15, -262], [25, -200], [38, -200]] }, { x: 34, w: 34, base: 0, y: -110, top: Array.from({ length: 13 }, (_, i) => [51 - Math.cos(Math.PI * i / 12) * 17, -110 - Math.sin(Math.PI * i / 12) * 17]) }]; rainDraw(g, rows, '#a9d8ff', .95, 3); }, c: '#a9d8ff', peak: [190, 560] },
  { x: -108, y: 764, w: 110, h: 180, draw(g) { const c = { wall: '#8f86ad', wallLow: '#b0a6c6', side: '#4a5184', sideLow: '#6d76a3', snow: '#f7f9ff', snowShade: '#a5b5de' }; soft(g, 0, 4, 100, '#e4ecff', .5, .14); snowHouse(g, 36, -2, 50, 54, c, 44); snowHouse(g, -44, 0, 48, 40, c, 47); snowHouse(g, -4, 3, 60, 78, c, 31); }, c: '#e4ecff', peak: [-108, 690] },
  { x: 178, y: 752, w: 90, h: 210, draw(g) { const c = { dark: '#8c4038', mid: '#c96f4c', light: '#eba566', lit: '#ffdc9c', hole: '#5b2434' }; sandTower(g, 30, 0, 40, 74, c, 4); sandTower(g, -28, 1, 38, 58, c, 9); sandTower(g, 2, 3, 50, 128, c, 22); }, c: '#ff9a62', peak: [178, 660] },
  { x: 0, y: 766, w: 80, h: 150, draw(g) { const r = rng(3); g.save(); g.scale(1.1, 1.1);
      g.fillStyle = '#6a5a86'; g.fillRect(-38, -44, 76, 48); g.fillStyle = vgrad(g, -44, 4, 'rgba(255,190,130,.05)', 'rgba(255,180,110,.3)'); g.fillRect(-38, -44, 76, 48);
      g.beginPath(); g.moveTo(-46, -41); g.lineTo(-27, -84); g.quadraticCurveTo(0, -88, 27, -84); g.lineTo(46, -41); g.quadraticCurveTo(0, -46, -46, -41); g.fillStyle = vgrad(g, -86, -40, '#7d4a63', '#4a2b4c'); g.fill();
      g.strokeStyle = 'rgba(255,200,160,.28)'; g.lineWidth = .8; for (let j = 1; j < 6; j++) { const y = -84 + j * 7.4; g.beginPath(); g.moveTo(-28 - j * 3, y); g.quadraticCurveTo(0, y - 4, 28 + j * 3, y); g.stroke(); }
      g.fillStyle = '#4a3358'; g.fillRect(17, -100, 9, 22); g.fillStyle = '#5c4169'; poly(g, [[-13, -56], [0, -76], [13, -56]], '#5c4169'); g.fillRect(-10, -58, 20, 13); g.strokeStyle = '#e0a59a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-14, -55.5); g.lineTo(0, -76.5); g.lineTo(14, -55.5); g.stroke();
      g.fillStyle = '#2c1c3c'; g.beginPath(); g.arc(0, -58, 5.6, 0, TAU); g.fill(); arch(g, 0, 3, 14, 27, '#2c1c3c');
      for (const x of [-25, 25]) { g.fillStyle = '#2c1c3c'; g.fillRect(x - 7, -33, 14, 17); g.fillStyle = '#e0a59a'; g.fillRect(x - 9, -15, 18, 2); }
      for (let i = 0; i < 60; i++) { g.fillStyle = rgba(['#e98fa6', '#ffd9a0', '#7a9a86'][r() * 3 | 0], .9); const x = (r() * 2 - 1) * 44; if (Math.abs(x) > 9) { g.beginPath(); g.arc(x, 1 - r() * 5, 1.3, 0, TAU); g.fill(); } } g.restore(); }, c: '#ffc27a', peak: [0, 730] },
];
const FREE = i => i < 8 ? 11.2 + i * 1.95 : 28.4, FLY = 2.6;   // when each light leaves, and how long it flies
const walked = f => V * (f < 1.5 ? f : 1.5 + (1 - Math.exp(-(f - 1.5) * .9)) / .9), STOP = walked(99);
const spread = () => clamp(W / 462, 1, 1.42);
const homeX = i => HOME[i].x * (i === 8 ? 1 : spread());

scenes.push({ id: 'home', D: 21 * BAR, amb: ['#20254f', .42], ink: '#f7ebe0', light: '#ffc27a',
  lines: [[1.2, 5, 'After Ashere the maps were blank.'], [5.3, 8, 'You were tired. So was I.'], [8.2, 12.2, 'We sat down and opened the lantern.'], [15, 22.5, 'Everything we had walked through was still in there.'], [31, 36.4, 'Two windows were already burning.'], [40, 45.6, 'We went in,'], [47, 55.6, 'and lit another, for someone still on the road.']],
  *build() {
    const hw = W / 2 / ZOOM + 40, wide = p => hw + p * (V * 5 + 100);
    this.sky = layer(hw, -170, 830, (g, hw) => {
      g.fillStyle = vgrad(g, -170, 800, '#050818', [.4, '#0c1434'], [.75, '#1e2a58'], '#3b3f70'); g.fillRect(-hw, -170, hw * 2, 1000);
      g.save(); g.translate(-40, 260); g.rotate(-.62); for (let i = 0; i < 70; i++) soft(g, (hash(i, 1) - .5) * 1700, (hash(i, 2) - .5) * 120, 60 + hash(i, 3) * 110, ['#5a6bb5', '#8b6fae', '#4b86a8'][i % 3], .1, .6); stars(g, 900, -80, 80, 900, 6, '#dfe6ff'); g.restore();
      stars(g, hw, -170, 700, 620, 77, '#fff4e6');
    }, .9); yield;
    this.a = layer(wide(.1), 560, 900, (g, hw) => { hills(g, hw, 690, 34, 9.2, '#232c5a', '#333a68'); haze(g, hw, 660, 800, '#4a4f80', .4); }); yield;
    this.b = layer(wide(.3), 600, 960, (g, hw) => { // the rise the city will stand on
      g.beginPath(); g.moveTo(-hw, 960); for (let x = -hw; x <= hw + 6; x += 6) g.lineTo(x, 752 - Math.exp(-Math.pow(x / (150 * spread()), 2)) * 34 - wave(x, 3) * 5 - Math.exp(-Math.pow((x + W * .47) / 90, 2)) * 26); g.lineTo(hw + 6, 960); g.fillStyle = vgrad(g, 700, 830, '#1c2450', '#141a3c'); g.fill(); }); yield;
    this.g = layer(wide(1), 740, 1090, (g, hw) => { ground(g, hw, 27, '#1b2248', '#10152f', '#070a18', '#5c6698', 1700, 10); }); yield;
    this.path = layer(110, 740, 830, g => { g.beginPath(); g.moveTo(-6, 766); g.bezierCurveTo(-4, 780, -60, 782, -104, 806); g.lineTo(-70, 812); g.bezierCurveTo(-30, 790, 14, 784, 7, 766); g.closePath(); g.fillStyle = vgrad(g, 764, 812, 'rgba(255,205,150,.65)', 'rgba(255,190,140,0)'); g.fill(); });
    this.bits = []; for (const [i, h] of HOME.entries()) { this.bits.push(layer(h.w, -h.h, 34, g => { h.draw(g); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = vgrad(g, -h.h, 30, 'rgba(20,26,70,.12)', i === 8 ? 'rgba(20,26,70,.1)' : 'rgba(20,26,70,.42)'); g.fillRect(-h.w, -h.h, h.w * 2, h.h + 34); g.restore(); }, 1.15)); yield; }
  },
  zoom: f => lerp(1 + (W > 900 ? .2 : 0) * span(f, 9, 30), ZOOM, span(f, 43, 57)),
  up: (f, i) => span(f, FREE(i) + FLY - .25, FREE(i) + FLY + 2.1),
  draw(f, A) {
    const d = STOP - walked(f), pan = 95 * span(f, 1.5, 5), o = p => (d + 95 - pan) * p;
    put(this.sky);
    for (let i = 0; i < 60; i++) { const x = (hash(i, 1) - .5) * W / ZOOM, y = -120 + Math.pow(hash(i, 2), 1.3) * 760, k = Math.pow(.5 + .5 * Math.sin(A * (1 + hash(i, 3)) + i), 4); glow(x, y, 7, '#dfe8ff', .8 * k); }
    const sh = (f - 52.4) / 1.3; if (sh > 0 && sh < 1) { const x = W * .3 - sh * 190, y = 110 + sh * 84; cx.strokeStyle = '#fff'; for (let i = 0; i < 12; i++) { cx.globalAlpha = (1 - i / 12) * Math.sin(sh * Math.PI); cx.lineWidth = 2 - i * .14; cx.beginPath(); cx.moveTo(x + i * 7, y - i * 3.1); cx.lineTo(x + i * 7 + 7, y - i * 3.1 - 3.1); cx.stroke(); } cx.globalAlpha = 1; }
    put(this.a, o(.1));
    let all = 0; for (let i = 0; i < 9; i++) all += this.up(f, i) / 9;
    glow(0, 640, 430 * spread(), '#ff9a62', .34 * all, .8); glow(0, 540, 330 * spread(), '#8f7bff', .18 * all, 1.1);
    const back = [5, 0, 4, 3], front = [2, 7, 6, 1, 8];
    const piece = i => { const k = this.up(f, i); if (k <= 0) return; const h = HOME[i], x = homeX(i) + o(.3), bob = i === 1 ? Math.sin(A * .9) * 1.6 : 0; cx.save(); cx.globalAlpha = k; cx.translate(x, h.y + (1 - k) * 34 + bob); cx.scale(1, .82 + .18 * k); const L = this.bits[i]; cx.drawImage(L.c, -L.hw, L.y0, L.w, L.h); cx.restore(); cx.globalAlpha = 1; glow(x, h.y - h.h * .3, h.h * .62, h.c, .5 * k * (1 - span(f, FREE(i) + FLY + 1, FREE(i) + FLY + 5)) + .08 * k); };
    back.forEach(piece); put(this.b, o(.3));
    // the new travellers, far off on the left
    const nt = span(f, 48.4, 50.4); if (nt > 0) { const x = -W * (W > 900 ? .4 : .5) / ZOOM + 12 + (f - 48.4) * 5.2, y = 753 - wave(x, 3) * 5 - Math.exp(-Math.pow((x + W * .47) / 90, 2)) * 26 - Math.exp(-Math.pow(x / (150 * spread()), 2)) * 34; cx.globalAlpha = nt; duo(x, y, .34, { ph: f * 5, step: 1, age: 0, gap: 1, hold: 0, amb: ['#0d1230', .55], lamp: 1.2 * nt, scarfOn: 0, A }); cx.globalAlpha = 1; }
    front.forEach(piece); put(this.path, o(.3), 0, this.up(f, 8));
    // windows
    const X = o(.3), Y = 766, win = (x, y, w, h, k, r) => { if (k <= 0) return; cx.globalAlpha = k; cx.fillStyle = '#ffe3a1'; if (r) { cx.beginPath(); cx.arc(x, y, w, 0, TAU); cx.fill(); } else { cx.fillRect(x - w / 2, y - h / 2, w, h); cx.fillStyle = '#7a4a52'; cx.fillRect(x - .6, y - h / 2, 1.2, h); cx.fillRect(x - w / 2, y - 1, w, 1.2); } cx.globalAlpha = 1; glow(x, y, 27 + 2 * Math.sin(A * 2 + x), '#ff9a3c', .5 * k); };
    const two = span(f, 31.4, 33.2); win(X - 27.5, Y - 27, 13, 16, two); win(X + 27.5, Y - 27, 13, 16, two);
    const door = pulse(f, 43, 44.3, 45.7, 46.8); if (door > 0) { cx.globalAlpha = door; arch(cx, X, Y + 3, 14.5, 29, '#ffd692'); cx.globalAlpha = 1; glow(X, Y - 10, 70, '#ffb35c', door); }
    const last = span(f, 47.6, 49.2); win(X, Y - 64, 5.4, 0, last, 1); glow(X, Y - 64, 80, '#ffb35c', .4 * last * (1 + .2 * Math.sin(A * 1.6)));
    put(this.g, o(1));
    glow(0, 800, 330 * spread(), '#ffb070', .2 * all, .16);
  } });
