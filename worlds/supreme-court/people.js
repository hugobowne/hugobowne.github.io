// Paints people and their rooms. Every one of the 2,400 can be painted from their file: twice, once by lamplight
// and once by whatever comes in through the window, so that the lamp can be turned up and down between the two.
(function (root) {
'use strict';
const W = 640, H = 760, TAU = Math.PI * 2;
const SKIN = [[250,214,190],[243,198,166],[232,180,142],[216,158,116],[193,130,90],[165,104,70],[134,80,54],[104,60,42],[78,45,34]];
const HAIR = { black:[34,26,34], brown:[82,50,38], chestnut:[122,64,40], ginger:[196,92,40], blond:[222,176,104], grey:[158,152,156], white:[226,220,214], pink:[224,104,130], blue:[70,110,170] };
const CLOTH = [[214,82,62],[236,168,58],[52,104,120],[88,64,128],[236,224,204],[44,56,92],[168,58,82],[96,132,92],[222,130,110],[60,58,66],[122,168,176],[150,96,58]];
const mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t), css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mul = (a, b) => [0, 1, 2].map(i => Math.min(255, a[i] * b[i]));
function rnd(s) { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// how each named person looks; anything left out is made up from their number
const FACES = {
  marta:{skin:3,hair:'bun',hc:'grey',jaw:1.05,wide:1.06,lip:1.1,brow:.8,top:'cardigan',c1:6,c2:4,ear:1,glass:0},
  dev:{skin:5,hair:'quiff',hc:'black',jaw:.94,beard:1,brow:1.5,top:'hoodie',c1:9,c2:1,glass:0,phones:0},
  ines:{skin:3,hair:'scarf',hc:'black',jaw:.9,lip:1.15,brow:1.2,top:'coat',c1:2,c2:8,glass:0,scarfc:1},
  oskar:{skin:0,hair:'side',hc:'white',jaw:1.02,wide:.94,long:1.06,brow:1.4,beard:0,top:'knit',c1:5,c2:4,glass:1,nose:1.25},
  sam:{skin:7,hair:'buzz',hc:'black',jaw:1.12,wide:1.04,beard:3,brow:1.2,lip:1.25,top:'shirt',c1:10,c2:5,glass:0,nose:1.15},
  bea:{skin:1,hair:'fringe',hc:'black',jaw:.88,brow:.9,top:'dungarees',c1:1,c2:0,glass:2,ear:1},
  colm:{skin:0,hair:'receding',hc:'ginger',jaw:1.1,wide:1.06,beard:4,brow:1.3,top:'shirt',c1:7,c2:9,glass:0,freck:1,nose:1.2},
  farida:{skin:4,hair:'long',hc:'black',jaw:.93,lip:1.1,brow:1.3,top:'blazer',c1:3,c2:4,glass:2,tired:1.5},
  lucas:{skin:3,hair:'curls',hc:'brown',jaw:.9,brow:1.1,top:'tie',c1:4,c2:0,glass:0,big:1.12,freck:1},
  ruth:{skin:7,hair:'wrap',hc:'black',jaw:1,wide:1.02,lip:1.25,brow:.9,top:'dress',c1:1,c2:3,ear:2,glass:0,wrapc:0},
  tomasz:{skin:1,hair:'crop',hc:'brown',jaw:1.14,beard:1,brow:1.2,top:'coat',c1:11,c2:2,glass:0,nose:1.1},
  hana:{skin:0,hair:'bob',hc:'pink',jaw:.92,brow:.8,top:'blazer',c1:5,c2:4,glass:0,ear:2,lipc:1},
  yuki:{skin:1,hair:'pony',hc:'black',jaw:.92,brow:.8,top:'turtle',c1:0,c2:0,glass:1},
  grace:{skin:8,hair:'braids',hc:'black',jaw:.97,lip:1.25,brow:1,top:'coat',c1:8,c2:4,ear:1,glass:0},
  pete:{skin:1,hair:'bald',hc:'grey',jaw:1.16,wide:1.08,beard:2,brow:1.5,top:'shirt',c1:4,c2:5,glass:0,nose:1.3},
  noor:{skin:4,hair:'hijab',hc:'black',jaw:.9,brow:1.2,top:'coat',c1:2,c2:6,scarfc:8,glass:0,big:1.1},
  viktor:{skin:0,hair:'swept',hc:'grey',jaw:1.12,long:1.05,brow:1.6,beard:1,top:'suit',c1:9,c2:4,glass:0,nose:1.15},
  amara:{skin:6,hair:'afro',hc:'black',jaw:.94,lip:1.2,brow:1,top:'knit',c1:1,c2:1,ear:2,glass:0},
  jo:{skin:1,hair:'undercut',hc:'blue',jaw:1,brow:1.2,top:'hoodie',c1:6,c2:4,glass:0,ear:1},
  kenji:{skin:2,hair:'thin',hc:'white',jaw:1,wide:.98,brow:1.1,top:'suit',c1:5,c2:4,glass:2,beard:0},
  lena:{skin:0,hair:'messy',hc:'blond',jaw:.92,brow:.9,top:'cardigan',c1:7,c2:4,glass:0,tired:1.6},
};
const AGE = { marta:58, dev:26, ines:34, oskar:66, sam:43, bea:29, colm:52, farida:39, lucas:22, ruth:47, tomasz:37, hana:29, yuki:33, grace:42, pete:58, noor:24, viktor:51, amara:33, jo:30, kenji:67, lena:36 };
const PROP = { marta:'photo', dev:'ticket', ines:'phone', oskar:'none', sam:'drawing', bea:'pan', colm:'phone', farida:'none', lucas:'plant', ruth:'form', tomasz:'drawing', hana:'envelope', yuki:'music', grace:'phone', pete:'keys', noor:'keys', viktor:'photo', amara:'phone', jo:'keys', kenji:'candle', lena:'phone' };
const F_HAIR = ['bob','long','bun','fringe','pony','curls','messy','pixie','braids','afro','long','bob'], M_HAIR = ['crop','quiff','side','buzz','curls','swept','undercut','thin','receding','bald','messy','afro'];
const TOPS = ['shirt','hoodie','knit','blazer','coat','cardigan','turtle','tie','suit','dress'];
function look(p) {
  const r = rnd(p.look), f = root.Words.FOLK[p.folk], [a, b] = f[2].split(' ').map(Number), old = Math.max(0, (p.age - 38) / 28), dark = p.folk === 1;
  let hair = (p.fem ? F_HAIR : M_HAIR)[Math.floor(r() * 12)];
  if (!p.fem && old < .15 && /thin|receding|bald/.test(hair)) hair = 'crop'; if (hair === 'afro' && !dark) hair = p.fem ? 'long' : 'messy'; if (hair === 'braids' && !dark) hair = 'pony'; if (dark && /quiff|side|swept|thin|messy|bob|fringe/.test(hair)) hair = p.fem ? (r() < .5 ? 'afro' : 'braids') : 'buzz';
  if (p.folk === 5 && p.fem && r() < .45) hair = 'hijab';
  const light = p.folk === 0 || p.folk === 6; let hc = light ? ['brown', 'chestnut', 'blond', 'ginger', 'black'][Math.floor(r() * 5)] : r() < .75 ? 'black' : 'brown';
  if (r() < old * 1.05) hc = r() < old * .6 ? 'white' : 'grey'; else if (r() < .06) hc = r() < .5 ? 'pink' : 'blue';
  const L = { skin: a + Math.round(r() * (b - a)), hair, hc, jaw: (p.fem ? .86 : .98) + r() * .16, wide: .94 + r() * .13, long: .97 + r() * .08, lip: .85 + r() * .4 + (dark ? .12 : 0), brow: (p.fem ? .7 : 1.1) + r() * .5, nose: .9 + r() * .35, big: .94 + r() * .16,
    beard: p.fem ? 0 : [0, 0, 1, 1, 2, 3, 4][Math.floor(r() * 7)], glass: r() < .34 ? 1 + Math.floor(r() * 2) : 0, top: TOPS[Math.floor(r() * (p.fem ? 10 : 9))], c1: Math.floor(r() * 12), c2: Math.floor(r() * 12), scarfc: Math.floor(r() * 12), wrapc: Math.floor(r() * 12), ear: p.fem ? Math.floor(r() * 3) : 0, freck: light && r() < .3 ? 1 : 0, tired: 1, lipc: p.fem && r() < .3 ? 1 : 0, turn: r() * 1.4 - .7, lean: r() * 2 - 1, age: p.age, old, seed: p.look, fem: p.fem,
    wall: Math.floor(r() * 7), item: Math.floor(r() * 8), pic: Math.floor(r() * 5) };
  if (p.id === 'you') Object.assign(L, { fem: false, hair: 'crop', hc: 'black', top: 'hoodie', c1: 9, skin: 4, beard: 0, glass: 0, ear: 0, old: 0, turn: 0, jaw: .98, wide: 1, long: 1, wall: 4, you: true });
  else if (p.id && FACES[p.id]) { const c = p.cast; L.fem = p.p === 'she'; L.beard = 0; L.lipc = 0; L.freck = 0; L.ear = 0; L.age = AGE[p.id]; L.old = Math.max(0, (L.age - 38) / 28); Object.assign(L, FACES[p.id]); L.prop = PROP[p.id]; } if (L.c1 === L.c2) L.c2 = (L.c1 + 4) % 12;
  const long = p.long || 10; L.tired *= Math.max(0, Math.min(1, (long - 7) / 8)); L.hours = long; L.jobs = p.t; L.known = !!p.id;
  return L;
}

// light: 'lamp' or 'night'
function light(mode) {
  const lamp = mode === 'lamp';
  return { lamp,
    lit: c => lamp ? mul(c, [1.05, .97, .84]) : mix(mul(c, [.30, .30, .46]), [46, 52, 104], .38),
    half: c => lamp ? mix(mul(c, [.86, .70, .62]), [150, 60, 66], .1) : mix(mul(c, [.2, .2, .34]), [34, 36, 82], .45),
    dark: c => lamp ? mix(mul(c, [.52, .36, .40]), [74, 22, 52], .32) : mix(mul(c, [.11, .1, .2]), [22, 20, 54], .6),
    line: lamp ? [70, 26, 40] : [14, 12, 36], rim: lamp ? [255, 224, 160] : [122, 190, 226] };
}
function P(c, pts, close = true) { // smooth closed curve through points
  const n = pts.length, at = i => pts[(i + n) % n]; c.beginPath();
  if (close) { c.moveTo((at(-1)[0] + pts[0][0]) / 2, (at(-1)[1] + pts[0][1]) / 2); for (let i = 0; i < n; i++) { const a = pts[i], b = at(i + 1); c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); }
  else { c.moveTo(...pts[0]); for (let i = 1; i < n - 1; i++) { const a = pts[i], b = pts[i + 1], l = i === n - 2; c.quadraticCurveTo(a[0], a[1], l ? b[0] : (a[0] + b[0]) / 2, l ? b[1] : (a[1] + b[1]) / 2); } }
}
const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); };

// ex: { mood -1 (worst) .. 1 (best), blink 0..1, gx, gy gaze, talk 0..1 }
function person(c, L, mode, ex = {}) {
  const mood = ex.mood || 0, blink = ex.blink || 0, gx = ex.gx || 0, gy = ex.gy || 0, talk = ex.talk || 0, T = light(mode), r = rnd(L.seed + 7);
  const sk = L.skin > 5 && mode === 'lamp' ? mul(SKIN[L.skin], [1.16, 1.14, 1.12]) : SKIN[L.skin], hc = HAIR[L.hc] || HAIR.black, c1 = CLOTH[L.c1], c2 = CLOTH[L.c2], old = L.old || Math.max(0, (L.age - 38) / 28);
  const cx = 320, turn = L.turn || 0, tx = turn * 13;
  const hw = 88 * L.wide, top = 150, chin = 366 * (1 + (L.long - 1) * .5) + 2, eyeY = 262, noseY = 308 + (L.nose - 1) * 16, mouthY = 334 + (L.long - 1) * 40, jw = 62 * L.jaw;
  const sag = old * 6, fill = (col, a) => { c.fillStyle = css(col, a); c.fill(); }, line = (col, w, a = 1) => { c.strokeStyle = css(col, a); c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
  c.clearRect(0, 0, W, H); c.save();
  const drop = Math.max(0, -mood) * 10 + L.tired * 5; // shoulders sink
  const hx = cx + tx * .35;
  const HEAD = [[hx, top], [hx + hw * .72, top + 10], [hx + hw * 1.03, top + 62], [hx + hw * 1.02, eyeY + 14], [hx + hw * .96, noseY + 6], [hx + jw * 1.12, mouthY + 14 + sag], [hx + jw * .62 + tx * .5, chin - 6 + sag * .3], [hx + tx * .6, chin + 5], [hx - jw * .62 + tx * .5, chin - 6 + sag * .3], [hx - jw * 1.12, mouthY + 14 + sag], [hx - hw * .96, noseY + 6], [hx - hw * 1.02, eyeY + 14], [hx - hw * 1.03, top + 62], [hx - hw * .72, top + 10]];
  const covered = L.hair === 'hijab' || L.hair === 'scarf';

  // --- hair behind the head
  const HB = { long: [[hx, 126], [hx + 104, 150], [hx + 122, 260], [hx + 128, 400], [hx + 112, 500], [hx + 60, 470], [hx, 440], [hx - 60, 470], [hx - 112, 505], [hx - 128, 400], [hx - 122, 260], [hx - 104, 150]],
    bob: [[hx, 124], [hx + 108, 150], [hx + 124, 260], [hx + 118, 372], [hx + 60, 380], [hx, 370], [hx - 60, 380], [hx - 118, 374], [hx - 124, 260], [hx - 108, 150]],
    messy: L.fem ? [[hx, 118], [hx + 108, 142], [hx + 130, 250], [hx + 112, 350], [hx + 134, 420], [hx + 70, 402], [hx, 390], [hx - 72, 420], [hx - 124, 398], [hx - 116, 330], [hx - 132, 240], [hx - 104, 142]] : null };
  HB.fringe = HB.long;
  const shoulders = () => {};
  if (HB[L.hair]) { P(c, HB[L.hair]); fill(T.dark(hc)); c.save(); c.clip(); P(c, HB[L.hair].map(q => [q[0] - 34, q[1] + 6])); fill(T.half(hc), .9); c.restore(); }
  if (L.hair === 'afro') { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; c.beginPath(); c.arc(hx + Math.cos(a) * 92, 212 + Math.sin(a) * 84, 46 + r() * 8, 0, TAU); fill(T.dark(hc)); } for (let i = 0; i < 12; i++) { const a = Math.PI * (.85 + i / 12 * .8); c.beginPath(); c.arc(hx - 6 + Math.cos(a) * 92, 212 + Math.sin(a) * 86, 34 + r() * 8, 0, TAU); fill(T.half(hc)); } }
  if (L.hair === 'braids') for (let i = 0; i < 9; i++) { const x = hx - 112 + i * 28, l = 500 + (i % 3) * 14; if (Math.abs(x - hx) < 40) continue; P(c, [[x + (hx - x) * .25, 190], [x + 6, 300], [x + 3, 420], [x - 3 * (i % 2 ? 1 : -1), l]], false); line(T.dark(hc), 17); for (let y = 240; y < l; y += 17) { c.beginPath(); c.ellipse(x + 3, y, 6, 6, 0, 0, TAU); fill(T.half(hc)); } c.beginPath(); c.arc(x, l + 4, 6, 0, TAU); fill(T.lit(CLOTH[L.c2])); }
  if (L.hair === 'pony') { P(c, [[hx + 70, 160], [hx + 128, 180], [hx + 142, 290], [hx + 118, 410], [hx + 104, 400], [hx + 100, 290], [hx + 60, 200]]); fill(T.dark(hc)); }
  if (L.hair === 'bun') { c.beginPath(); c.ellipse(hx + 8, 126, 48, 40, 0, 0, TAU); fill(T.dark(hc)); c.beginPath(); c.ellipse(hx - 6, 120, 34, 27, -.3, 0, TAU); fill(T.half(hc)); }

  // --- neck
  const nw = (L.fem ? 38 : 50) * (.9 + L.jaw * .12), sy = 424 + drop;
  poly(c, [[hx - nw, 330], [hx + nw, 330], [cx + nw * 1.12, sy + 30], [cx, sy + 60], [cx - nw * 1.12, sy + 30]]); fill(T.half(sk));
  P(c, [[hx - nw * .8, 340], [hx + nw * 1.2, 330], [cx + nw * 1.3, sy + 40], [cx + 6, sy + 30], [hx - nw * .1, 392]]); fill(T.dark(sk));

  // --- shoulders and clothes
  const sw = (L.fem ? 176 : 206) * (.94 + L.wide * .08), body = [[cx - nw * 1.15, sy - 6], [cx - sw * .62, sy + 24], [cx - sw * .98, sy + 62], [cx - sw * 1.1, sy + 170], [cx - sw * 1.16, H + 40], [cx + sw * 1.16, H + 40], [cx + sw * 1.1, sy + 170], [cx + sw * .98, sy + 62], [cx + sw * .62, sy + 24], [cx + nw * 1.15, sy - 6]];
  const shape = (pts, col, k = 'lit') => { P(c, pts); fill(T[k](col)); };
  const V = (d, w) => [[cx - w, sy - 12], [cx, sy + d], [cx + w, sy - 12]];
  const cloth = (col) => { P(c, body); fill(T.lit(col)); c.save(); c.clip();
    P(c, [[cx + 40, sy - 20], [cx + 260, sy - 20], [cx + 300, H + 60], [cx + 70, H + 60], [cx + 96, sy + 200], [cx + 118, sy + 90]]); fill(T.half(col));
    P(c, [[cx + sw * .74, sy], [cx + 300, sy], [cx + 300, H + 60], [cx + sw * .84, H + 60], [cx + sw * .8, sy + 170]]); fill(T.dark(col));
    // sleeves
    P(c, [[cx - sw * .78, sy + 120], [cx - sw * .72, sy + 230], [cx - sw * .74, H + 20]], false); line(T.dark(col), 6, .8); P(c, [[cx + sw * .78, sy + 120], [cx + sw * .72, sy + 230], [cx + sw * .74, H + 20]], false); line(T.dark(col), 6);
    P(c, [[cx - sw * .5, sy + 70], [cx - sw * .56, sy + 120], [cx - sw * .72, sy + 150]], false); line(T.half(col), 9, .8); };
  const lapels = (col, d, w) => { for (const s of [-1, 1]) { poly(c, [[cx + s * nw * 1.05, sy - 18], [cx + s * (w + 38), sy + 38], [cx + s * (w + 20), sy + 74], [cx + s * (w + 34), sy + 84], [cx + s * 6, sy + d]]); fill(T[s < 0 ? 'lit' : 'half'](mix(col, s < 0 ? [255, 255, 255] : [0, 0, 0], .09))); line(T.dark(col), 3, .75); } };
  const inner = (col, d = 230) => { poly(c, [[cx - nw - 6, sy - 14], [cx - 4, sy + d], [cx + 4, sy + d], [cx + nw + 6, sy - 14], [cx, sy + 40]]); fill(T.lit(col)); c.save(); c.clip(); poly(c, [[cx + 6, sy - 40], [cx + 90, sy - 40], [cx + 30, sy + d + 10], [cx + 10, sy + d]]); fill(T.dark(col), .8); c.restore(); };
  const collar = (col) => { for (const s of [-1, 1]) { poly(c, [[cx + s * nw * .98, sy - 28], [cx + s * nw * 1.24, sy - 4], [cx + s * 44, sy + 46], [cx + s * 2, sy + 16]]); fill(T[s < 0 ? 'lit' : 'half'](col)); line(T.dark(col), 2.5, .6); } };
  const buttons = (col, x, y, n, g) => { for (let i = 0; i < n; i++) { c.beginPath(); c.arc(x, y + i * g, 5.5, 0, TAU); fill(T.dark(col)); c.beginPath(); c.arc(x - 1, y + i * g - 1.5, 3.6, 0, TAU); fill(T.half(mix(col, [255, 240, 220], .5))); } };
  const skinV = d => { poly(c, [[cx - nw * 1.05, sy - 10], [cx, sy + d], [cx + nw * 1.05, sy - 10]]); fill(T.half(sk)); c.save(); c.clip(); P(c, [[cx - 6, sy - 20], [cx + 80, sy - 20], [cx + 60, sy + d], [cx, sy + d + 10]]); fill(T.dark(sk)); c.restore(); };
  cloth(c1);
  switch (L.top) {
    case 'shirt': skinV(46); buttons(c1, cx, sy + 74, 6, 46); P(c, [[cx + 9, sy + 40], [cx + 10, H]], false); poly(c, [[cx + 11, sy + 30], [cx + 13, H], [cx + 15, H], [cx + 14, sy + 30]]); fill(T.dark(c1), .7); collar(c1); break;
    case 'tie': skinV(30); collar(c1); poly(c, [[cx - 13, sy + 20], [cx + 13, sy + 20], [cx + 9, sy + 46], [cx + 21, H], [cx - 21, H], [cx - 9, sy + 46]]); fill(T.lit(c2)); poly(c, [[cx + 1, sy + 20], [cx + 13, sy + 20], [cx + 9, sy + 46], [cx + 21, H], [cx + 5, H]]); fill(T.half(c2)); break;
    case 'hoodie': for (const s of [-1, 1]) { P(c, [[cx + s * 20, sy + 60], [cx + s * 62, sy + 52], [cx + s * 104, sy + 18], [cx + s * 92, sy - 34], [cx + s * 56, sy - 44], [cx + s * 58, sy - 4]]); fill(T[s < 0 ? 'half' : 'dark'](c1)); } P(c, [[cx - 58, sy - 14], [cx, sy + 60], [cx + 58, sy - 14], [cx + 70, sy + 10], [cx, sy + 84], [cx - 70, sy + 10]]); fill(T.lit(mix(c1, [255, 255, 255], .12))); for (const s of [-1, 1]) { P(c, [[cx + s * 24, sy + 62], [cx + s * 28, sy + 110], [cx + s * 22, sy + 158 + s * 8]], false); line(T.lit([238, 228, 210]), 6); } break;
    case 'knit': P(c, [[cx - nw * 1.3, sy - 18], [cx, sy + 26], [cx + nw * 1.3, sy - 18], [cx + nw * 1.5, sy + 12], [cx, sy + 60], [cx - nw * 1.5, sy + 12]]); fill(T.lit(mix(c1, [255, 255, 255], .14))); for (let i = -4; i <= 4; i++) { P(c, [[cx + i * 14, sy + 8 + 20 * (1 - Math.abs(i) / 4)], [cx + i * 15, sy + 34 + 18 * (1 - Math.abs(i) / 4)]], false); c.beginPath(); c.moveTo(cx + i * 15, sy + 10 + 14 * (1 - Math.abs(i) / 5)); c.lineTo(cx + i * 17, sy + 38 + 12 * (1 - Math.abs(i) / 5)); line(T.dark(c1), 3, .5); } for (let y = sy + 100; y < H; y += 30) for (let x = -5; x < 6; x++) { c.beginPath(); c.moveTo(cx + x * 32 - 9, y); c.lineTo(cx + x * 32, y + 10); c.lineTo(cx + x * 32 + 9, y); line(T.dark(c1), 3.5, .3); } break;
    case 'turtle': poly(c, [[hx - nw * 1.02, 386], [hx + nw * 1.02, 386], [cx + nw * 1.22, sy + 18], [cx, sy + 34], [cx - nw * 1.22, sy + 18]]); fill(T.lit(c1)); poly(c, [[hx + nw * .2, 386], [hx + nw * 1.02, 386], [cx + nw * 1.22, sy + 18], [cx + nw * .4, sy + 32]]); fill(T.dark(c1)); P(c, [[cx - nw * 1.2, sy + 18], [cx, sy + 40], [cx + nw * 1.2, sy + 18]], false); line(T.dark(c1), 4, .6); break;
    case 'blazer': inner(c2, 210); if (L.fem) skinV(60); lapels(c1, 230, 40); buttons(c1, cx + 4, sy + 252, 2, 50); break;
    case 'suit': inner([238, 230, 214], 230); collar([238, 230, 214]); poly(c, [[cx - 12, sy + 22], [cx + 12, sy + 22], [cx + 8, sy + 44], [cx + 15, sy + 230], [cx - 15, sy + 230], [cx - 8, sy + 44]]); fill(T.lit(CLOTH[(L.c1 + 7) % 12])); lapels(c1, 240, 44); buttons(c1, cx + 4, sy + 262, 1, 1); break;
    case 'coat': inner(c2, 200); if (!covered) collar(c2); lapels(c1, 210, 60); buttons(c1, cx + 34, sy + 236, 2, 62); buttons(c1, cx - 30, sy + 236, 2, 62); break;
    case 'cardigan': inner(c2, 260); skinV(L.fem ? 34 : 24); for (const s of [-1, 1]) { P(c, [[cx + s * nw * 1.1, sy - 14], [cx + s * nw * 1.3, sy + 60], [cx + s * 16, sy + 230], [cx + s * 10, H]], false); line(T[s < 0 ? 'lit' : 'half'](mix(c1, [255, 255, 255], .2)), 16); } buttons(c1, cx + 10, sy + 236, 3, 44); break;
    case 'dungarees': P(c, body); fill(T.lit(c2)); P(c, [[cx + 60, sy - 20], [cx + 260, sy - 20], [cx + 300, H + 60], [cx + 80, H + 60]]); fill(T.half(c2)); for (let y = sy + 30; y < H; y += 26) { P(c, [[cx - 240, y - 6], [cx, y + 12], [cx + 240, y - 6]], false); line(T.lit([245, 236, 220]), 9, .85); } skinV(24); for (const s of [-1, 1]) { poly(c, [[cx + s * 74, sy - 4], [cx + s * 104, sy + 6], [cx + s * 88, sy + 170], [cx + s * 56, sy + 170]]); fill(T[s < 0 ? 'lit' : 'half'](c1)); } poly(c, [[cx - 96, sy + 146], [cx + 96, sy + 146], [cx + 120, H], [cx - 120, H]]); fill(T.lit(c1)); poly(c, [[cx + 40, sy + 146], [cx + 96, sy + 146], [cx + 120, H], [cx + 50, H]]); fill(T.half(c1)); for (const s of [-1, 1]) { c.beginPath(); c.arc(cx + s * 73, sy + 160, 8, 0, TAU); fill(T.lit([240, 214, 150])); } break;
    case 'dress': skinV(74); for (let i = 0; i < 26; i++) { const x = cx - 190 + r() * 380, y = sy + 50 + r() * 260; if (Math.abs(x - cx) < 50 && y < sy + 100) continue; c.beginPath(); c.ellipse(x, y, 13, 8, r() * 3, 0, TAU); fill(T[x > cx + 40 ? 'half' : 'lit'](c2)); c.beginPath(); c.arc(x, y, 4, 0, TAU); fill(T.lit([250, 236, 200])); } break;
  }
  c.restore();
  // pass on a string
  if (L.top !== 'coat' && L.seed % 3 && !covered && L.top !== 'suit') { poly(c, [[cx - nw * .9, sy + 4], [cx - nw * .8, sy + 2], [cx - 2, sy + 196], [cx - 12, sy + 196]]); fill(T.lit([70, 170, 170]), .95); poly(c, [[cx + nw * .8, sy + 2], [cx + nw * .9, sy + 4], [cx + 2, sy + 196], [cx - 8, sy + 196]]); fill(T.half([70, 170, 170]), .95); c.beginPath(); c.roundRect(cx - 38, sy + 194, 66, 84, 6); fill(T.lit([244, 238, 226])); c.beginPath(); c.rect(cx - 30, sy + 204, 26, 32); fill(T.half(sk)); c.beginPath(); c.rect(cx - 30, sy + 246, 50, 5); c.rect(cx - 30, sy + 258, 36, 5); fill(T.dark([120, 120, 130]), .6); }

  // --- a covered head goes round the face, so its back part comes first
  if (covered) { const sc = CLOTH[L.scarfc]; P(c, [[hx, 112], [hx + 100, 132], [hx + 124, 240], [hx + 110, 360], [cx + 130, sy + 40], [cx + 60, sy + 84], [cx - 70, sy + 88], [cx - 132, sy + 40], [hx - 110, 360], [hx - 124, 240], [hx - 100, 132]]); fill(T.lit(sc)); c.save(); c.clip(); P(c, [[hx + 40, 100], [hx + 160, 120], [hx + 170, sy + 120], [cx + 10, sy + 120], [hx + 60, 400], [hx + 90, 300], [hx + 84, 190]]); fill(T.dark(sc)); P(c, [[cx - 128, sy + 50], [cx - 40, 410], [cx + 60, 392], [cx + 130, 400]], false); line(T.dark(sc), 7, .5); P(c, [[cx - 100, sy + 76], [cx - 10, 436], [cx + 100, 420]], false); line(T.dark(sc), 6, .5); P(c, [[hx - 104, 300], [hx - 98, 190], [hx - 40, 130]], false); line(T.lit(mix(sc, [255, 255, 255], .35)), 8, .5); c.restore(); }
  else for (const s of [-1, 1]) { const ex2 = hx + s * hw * 1.0 - tx * .3; c.beginPath(); c.ellipse(ex2, eyeY + 22, 15, 27, s * -.12, 0, TAU); fill(T[s < 0 ? 'lit' : 'dark'](sk)); c.beginPath(); c.ellipse(ex2 + s * 2, eyeY + 22, 7, 16, s * -.12, 0, TAU); fill(T.dark(sk), .6); if (L.ear) { c.beginPath(); L.ear === 1 ? c.arc(ex2 + s * 2, eyeY + 52, 6, 0, TAU) : c.ellipse(ex2 + s * 3, eyeY + 66, 11, 18, 0, 0, TAU); fill(T.lit(L.ear === 1 ? [250, 220, 150] : [240, 186, 70])); if (L.ear === 2) { c.beginPath(); c.ellipse(ex2 + s * 3, eyeY + 64, 6, 11, 0, 0, TAU); fill(T.dark(sk)); } } }

  // --- the head
  P(c, HEAD); fill(T.lit(sk)); c.save(); c.clip();
  // the side away from the lamp
  P(c, [[hx + 34, top - 20], [hx + 58 + tx, top + 50], [hx + 66 + tx, eyeY - 20], [hx + 56 + tx, eyeY + 14], [hx + 66 + tx, eyeY + 40], [hx + 50 + tx, noseY + 22], [hx + 34 + tx, mouthY + 10], [hx + 26 + tx, chin + 20], [hx + 150, chin + 30], [hx + 170, top]]); fill(T.half(sk));
  P(c, [[hx + 74, top - 10], [hx + 78 + tx * .6, eyeY - 14], [hx + 74 + tx * .6, eyeY + 30], [hx + 62 + tx * .6, noseY + 34], [hx + 44 + tx * .6, chin + 20], [hx + 160, chin + 30], [hx + 170, top]]); fill(T.dark(sk));
  // cheeks
  const warm = T.lamp ? [232, 84, 66] : [90, 50, 110]; for (const s of [-1, 1]) { const g = c.createRadialGradient(hx + tx + s * 48, noseY + 2, 2, hx + tx + s * 48, noseY + 2, 34); g.addColorStop(0, css(warm, .28)); g.addColorStop(1, css(warm, 0)); c.fillStyle = g; c.fillRect(hx - 120, noseY - 50, 240, 100); }
  // under the brows
  const fx = hx + tx, ed = 38 * (.97 + L.wide * .05); for (const s of [-1, 1]) { P(c, [[fx + s * 14, eyeY - 18], [fx + s * 40, eyeY - 27], [fx + s * 66, eyeY - 14], [fx + s * 62, eyeY + 4], [fx + s * 40, eyeY - 4], [fx + s * 18, eyeY + 6]]); fill(T[s < 0 ? 'half' : 'dark'](sk), s < 0 ? .7 : .75); }
  // chin and jaw
  P(c, [[fx - 40, chin + 6], [fx, chin - 6], [fx + 44, chin - 10], [fx + 40, chin + 20], [fx - 40, chin + 20]]); fill(T.half(sk), .8);
  if (L.freck) for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(fx + (r() - .5) * 124, noseY - 16 + r() * 28, 1.4 + r() * 1.2, 0, TAU); fill(T.dark(sk), .45); }
  // stubble and beards
  const bc = L.hc === 'white' ? HAIR.white : L.hc === 'grey' ? HAIR.grey : hc;
  if (L.beard === 1) { P(c, [[fx - 74, noseY + 6], [fx - 44, noseY + 16], [fx, noseY + 8], [fx + 44, noseY + 16], [fx + 76, noseY + 6], [fx + 70, chin + 20], [fx - 70, chin + 20]]); fill(T.dark(bc), .26); }
  if (L.beard >= 3) { P(c, [[fx - 92, eyeY + 28], [fx - 72, noseY + 14], [fx - 46, noseY + 24], [fx - 26, noseY + 13], [fx, noseY + 17], [fx + 26, noseY + 13], [fx + 46, noseY + 24], [fx + 74, noseY + 14], [fx + 94, eyeY + 28], [fx + 92, chin + 30], [fx - 92, chin + 30]]); fill(T.half(bc)); P(c, [[fx + 20, noseY + 14], [fx + 50, noseY + 26], [fx + 94, eyeY + 28], [fx + 100, chin + 30], [fx + 16, chin + 30]]); fill(T.dark(bc)); }
  // lines that come with years, and with a long day
  const ln = (pts, w, a) => { P(c, pts, false); line(T.dark(sk), w, a); };
  if (old > .12) { for (const s of [-1, 1]) { ln([[fx + s * 25, noseY - 2], [fx + s * 38, noseY + 14], [fx + s * 38, mouthY + 6]], 3.6, .3 + old * .45); ln([[fx + s * 66, eyeY + 4], [fx + s * 78, eyeY - 3]], 2.6, old * .7); ln([[fx + s * 66, eyeY + 9], [fx + s * 78, eyeY + 12]], 2.4, old * .7); } for (let i = 0; i < 3; i++) if (old > .25 + i * .15) ln([[fx - 46 + i * 5, top + 58 + i * 13], [fx, top + 54 + i * 13], [fx + 44 - i * 5, top + 59 + i * 13]], 2.8, old * .42); }
  const bags = Math.min(1, L.tired * .8 + old * .4); for (const s of [-1, 1]) { P(c, [[fx + s * (ed - 20), eyeY + 11], [fx + s * ed, eyeY + 20], [fx + s * (ed + 20), eyeY + 9], [fx + s * (ed + 14), eyeY + 24], [fx + s * ed, eyeY + 28], [fx + s * (ed - 15), eyeY + 22]]); fill(T.lamp ? mix(T.dark(sk), [120, 60, 110], .35) : T.dark(sk), bags * .5); }
  c.restore();
  if (L.beard === 4) { P(c, [[fx - 72, mouthY + 8], [fx - 66, chin + 14], [fx - 34, chin + 44], [fx, chin + 54], [fx + 34, chin + 44], [fx + 68, chin + 12], [fx + 74, mouthY + 6], [fx + 20, chin - 8], [fx - 20, chin - 8]]); fill(T.half(bc)); P(c, [[fx + 14, chin - 6], [fx + 74, mouthY + 6], [fx + 68, chin + 12], [fx + 34, chin + 44], [fx + 8, chin + 52]]); fill(T.dark(bc)); }

  // --- eyes
  for (const s of [-1, 1]) {
    const x = fx + s * ed + (s * turn > 0 ? -2 * Math.abs(turn) : 0), ew = 21 * L.big, open = Math.max(.06, (1 - blink) * (1 - L.tired * .24 - Math.max(0, mood) * .12 + Math.max(0, -mood) * .05)), eh = 11.5 * L.big * open, tilt = -s * 1.2;
    const eye = () => { c.beginPath(); c.moveTo(x - ew, eyeY + (s > 0 ? 3 : tilt)); c.bezierCurveTo(x - ew * .5, eyeY - eh * 1.5, x + ew * .5, eyeY - eh * 1.5, x + ew, eyeY + (s < 0 ? 3 : -tilt)); c.bezierCurveTo(x + ew * .5, eyeY + eh * 1.05 + 1, x - ew * .5, eyeY + eh * 1.05 + 1, x - ew, eyeY + (s > 0 ? 3 : tilt)); c.closePath(); };
    if (open > .2) {
      eye(); fill(s < 0 ? T.lit([248, 238, 226]) : T.half([238, 226, 222])); c.save(); c.clip();
      const ix = x + gx * 6 + turn * 1.5, iy = eyeY + gy * 4 - .5, ic = L.skin > 4 || HAIR[L.hc] === HAIR.black ? [74, 42, 28] : [[86, 128, 140], [104, 110, 60], [120, 76, 40]][L.seed % 3];
      c.beginPath(); c.arc(ix, iy, 9.6 * L.big, 0, TAU); fill(T.lit(ic)); c.beginPath(); c.arc(ix, iy, 9.6 * L.big, 0, TAU); line(T.dark(ic), 2.4); c.beginPath(); c.arc(ix, iy, 4.9 * L.big, 0, TAU); fill([14, 8, 14]);
      P(c, [[x - ew, eyeY - eh * 1.6], [x, eyeY - eh * 1.4], [x + ew, eyeY - eh * 1.6], [x + ew, eyeY - eh * .5], [x, eyeY - eh * .75], [x - ew, eyeY - eh * .4]]); fill(T.dark(sk), .35);
      c.beginPath(); c.arc(ix - 3.4, iy - 3.6, 2.9, 0, TAU); fill(T.lamp ? [255, 244, 214] : [170, 220, 244]); c.beginPath(); c.arc(ix + 3.4, iy + 3.2, 1.5, 0, TAU); fill(T.lamp ? [255, 214, 160] : [120, 160, 210], .7); c.restore();
    }
    c.beginPath(); c.moveTo(x - ew - (s < 0 ? 3 : 0), eyeY + (s > 0 ? 3 : tilt)); c.bezierCurveTo(x - ew * .5, eyeY - eh * 1.55, x + ew * .5, eyeY - eh * 1.55, x + ew + (s > 0 ? 3 : 0), eyeY + (s < 0 ? 3 : -tilt)); line(T.line, L.fem ? 4.8 : 3.8);
    if (L.fem && open > .2) { c.beginPath(); c.moveTo(x + s * (ew - 1), eyeY - 1); c.lineTo(x + s * (ew + 7), eyeY - 6); line(T.line, 3); }
    P(c, [[x - ew * .85, eyeY - 9 * L.big], [x, eyeY - 17 * L.big - 1], [x + ew * .9, eyeY - 8 * L.big]], false); line(T.dark(sk), 2.4, .65);
    c.beginPath(); c.moveTo(x - ew * .6, eyeY + eh + 2); c.quadraticCurveTo(x, eyeY + eh * 1.2 + 3, x + ew * .7, eyeY + eh * .8 + 2); line(T.dark(sk), 1.8, .45);
    // brows say most of it
    const by = eyeY - 28 - L.big * 3, inn = by - Math.max(0, -mood) * 9 + Math.max(0, mood) * -2, out = by + 5 + Math.max(0, -mood) * 4 - Math.max(0, mood) * 5, bw = 8.4 * L.brow; const bcol = L.hc === 'pink' || L.hc === 'blue' ? HAIR.brown : covered || L.hair === 'wrap' ? HAIR.black : L.hc === 'white' ? [190, 180, 176] : mix(hc, [40, 20, 20], .25);
    P(c, [[fx + s * 15, inn + bw * .4], [fx + s * 17, inn - bw * .5], [fx + s * 40, by - 8 - bw * .4], [fx + s * 68, out - 1], [fx + s * 68, out + 1], [fx + s * 41, by - 6 + bw * .5]]); fill(T[s < 0 ? 'half' : 'dark'](bcol));
  }
  // --- nose
  const nq = 14 * L.nose; P(c, [[fx + 5, eyeY - 8], [fx + 9, eyeY + 20], [fx + 14 + turn * 3, noseY - 6], [fx + nq + 9, noseY + 2], [fx + nq + 4, noseY + 8], [fx + 5, noseY + 7], [fx + 24, eyeY + 18], [fx + 20, eyeY]].slice(0, 6).concat([[fx + 25, eyeY + 26], [fx + 17, eyeY + 2]])); fill(T.dark(sk), .55);
  P(c, [[fx - nq - 6, noseY + 1], [fx - nq * .5, noseY + 8], [fx, noseY + 10], [fx + nq * .5, noseY + 8], [fx + nq + 6, noseY + 1], [fx + nq * .5, noseY + 3], [fx, noseY + 5], [fx - nq * .5, noseY + 3]]); fill(T.dark(sk), .85);
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(fx + s * 8 * L.nose, noseY + 5, 4.4, 2.6, s * .3, 0, TAU); fill(T.line, .7); }
  P(c, [[fx - nq - 5, noseY - 7], [fx - nq - 9, noseY], [fx - nq - 4, noseY + 5]], false); line(T.dark(sk), 3, .6);
  P(c, [[fx - 6, eyeY + 10], [fx - 7, noseY - 14], [fx - 4, noseY - 5], [fx + 1, noseY - 9], [fx, eyeY + 10]]); fill(T.lamp ? mix(T.lit(sk), [255, 240, 214], .6) : T.rim, T.lamp ? .55 : .14);
  // --- mouth
  const mw = 29 * (.95 + L.lip * .08) + Math.max(0, mood) * 5, mo = mood > 0 ? -mood * 7 : -mood * 5, lh = 7.5 * L.lip, lc = L.lipc ? [206, 44, 60] : mix(sk, [186, 62, 66], L.skin > 5 ? .32 : .46), op = talk * 9;
  if (L.beard === 2 || L.beard >= 3) { P(c, [[fx - 38, mouthY + 2], [fx - 20, noseY + 13], [fx, noseY + 14], [fx + 20, noseY + 13], [fx + 38, mouthY + 2], [fx + 20, mouthY - 3], [fx, mouthY - 5], [fx - 20, mouthY - 3]]); fill(T.half(bc)); P(c, [[fx + 2, noseY + 14], [fx + 20, noseY + 13], [fx + 38, mouthY + 2], [fx + 20, mouthY - 3], [fx + 2, mouthY - 4]]); fill(T.dark(bc)); }
  else P(c, [[fx - 5, noseY + 13], [fx, noseY + 15], [fx + 6, noseY + 13], [fx + 7, mouthY - lh - 3], [fx, mouthY - lh - 1], [fx - 4, mouthY - lh - 3]]), fill(T.dark(sk), .3);
  if (op > 1) { P(c, [[fx - mw * .8, mouthY + mo * .7], [fx, mouthY - 3], [fx + mw * .8, mouthY + mo * .7], [fx + mw * .4, mouthY + op], [fx, mouthY + op + 3], [fx - mw * .4, mouthY + op]]); fill([70, 18, 30]); }
  if (!(L.beard === 2 || L.beard === 4)) { P(c, [[fx - mw, mouthY + mo], [fx - mw * .45, mouthY - lh * .7], [fx - 5, mouthY - lh], [fx, mouthY - lh * .7], [fx + 5, mouthY - lh], [fx + mw * .45, mouthY - lh * .7], [fx + mw, mouthY + mo], [fx + mw * .4, mouthY + 1], [fx, mouthY + 2], [fx - mw * .4, mouthY + 1]]); fill(T.half(lc)); }
  P(c, [[fx - mw * .8, mouthY + mo * .8 + op * .4], [fx - mw * .3, mouthY + 1 + op], [fx, mouthY + 2 + op], [fx + mw * .3, mouthY + 1 + op], [fx + mw * .8, mouthY + mo * .8 + op * .4], [fx + mw * .35, mouthY + lh * 1.35 + op], [fx, mouthY + lh * 1.5 + op], [fx - mw * .35, mouthY + lh * 1.35 + op]]); fill(T.lit(lc)); P(c, [[fx + 6, mouthY + 2 + op], [fx + mw * .8, mouthY + mo * .8], [fx + mw * .35, mouthY + lh * 1.35 + op], [fx + 6, mouthY + lh * 1.4 + op]]); fill(T.half(lc));
  if (op < 1) { P(c, [[fx - mw, mouthY + mo], [fx - mw * .45, mouthY + 1], [fx, mouthY + 1.5], [fx + mw * .45, mouthY + 1], [fx + mw, mouthY + mo]], false); line(T.line, 3.2, .85); }
  P(c, [[fx - 15, mouthY + lh * 1.6 + 6], [fx, mouthY + lh * 1.6 + 9], [fx + 17, mouthY + lh * 1.6 + 5]], false); line(T.dark(sk), 4, .35);

  // --- hair in front
  const hb = (pts, hi) => { P(c, pts); fill(T.half(hc)); c.save(); c.clip(); P(c, pts.map(q => [q[0] + 44, q[1] + 10])); fill(T.dark(hc), .85); if (hi) { for (let i = 0; i < 7; i++) { const x = hx - 78 + i * 13; P(c, [[x + 26, 128 + r() * 6], [x + 4, 156], [x - 8, 200 + r() * 16]], false); line(T.lamp ? mix(T.lit(hc), [255, 226, 170], .25) : T.rim, 4.5 - i * .4, T.lamp ? .5 : .2); } } c.restore(); };
  const L0 = hx - hw * 1.09, R0 = hx + hw * 1.09, cap = (y, k = 0) => [[hx, 118 - k], [hx + 74, 126 - k], [R0 + 6, 180], [R0 + 2, eyeY + 4], [R0 - 14, eyeY + 6], [R0 - 20, y + 10], [hx + 40, y - 6], [hx, y - 8], [hx - 40, y - 6], [L0 + 20, y + 10], [L0 + 14, eyeY + 6], [L0 - 2, eyeY + 4], [L0 - 6, 180], [hx - 74, 126 - k]];
  switch (L.hair) {
    case 'crop': hb(cap(196), 1); break;
    case 'buzz': P(c, cap(192, -12)); fill(T.dark(hc), .9); break;
    case 'side': hb([[hx - 30, 122], [hx + 60, 116], [R0 + 8, 176], [R0 + 2, eyeY], [R0 - 14, eyeY - 4], [R0 - 18, 206], [hx + 30, 184], [hx - 44, 178], [L0 + 18, 206], [L0 + 12, eyeY - 4], [L0 - 2, eyeY], [L0 - 6, 176]], 1); break;
    case 'quiff': hb([[hx - 60, 108], [hx + 10, 78], [hx + 84, 100], [R0 + 6, 180], [R0 + 1, eyeY], [R0 - 14, eyeY], [R0 - 16, 200], [hx + 50, 182], [hx, 190], [hx - 52, 184], [L0 + 18, 204], [L0 + 12, eyeY], [L0 - 1, eyeY], [L0 - 4, 176]], 1); break;
    case 'swept': hb([[hx - 20, 104], [hx + 74, 114], [R0 + 10, 180], [R0 + 6, eyeY + 18], [R0 - 12, eyeY + 8], [R0 - 22, 196], [hx + 20, 172], [hx - 54, 176], [L0 + 16, 200], [L0 + 10, eyeY + 8], [L0 - 6, eyeY + 18], [L0 - 10, 170], [hx - 76, 116]], 1); break;
    case 'thin': for (const s of [-1, 1]) { P(c, [[hx + s * hw * .82, 178], [hx + s * hw * 1.14, 200], [hx + s * hw * 1.12, eyeY + 14], [hx + s * hw * .98, eyeY + 6], [hx + s * hw * .92, 214]]); fill(T[s < 0 ? 'lit' : 'dark'](hc)); } for (let i = 0; i < 9; i++) { P(c, [[hx - 70 + i * 3, 178 - i * 4], [hx - 10 + i * 6, 146 - i * 1.5], [hx + 66 + i * 2, 172 - i * 2]], false); line(T.half(hc), 3.4, .8); } break;
    case 'receding': hb([[hx, 124], [hx + 70, 128], [R0 + 5, 182], [R0 + 2, eyeY + 10], [R0 - 14, eyeY + 10], [R0 - 18, 200], [hx + 56, 156], [hx + 20, 176], [hx - 20, 176], [hx - 56, 156], [L0 + 18, 200], [L0 + 14, eyeY + 10], [L0 - 2, eyeY + 10], [L0 - 5, 182], [hx - 70, 128]], 1); break;
    case 'bald': for (const s of [-1, 1]) { P(c, [[hx + s * hw * .96, 220], [hx + s * hw * 1.1, 228], [hx + s * hw * 1.1, eyeY + 16], [hx + s * hw * .98, eyeY + 8]]); fill(T[s < 0 ? 'half' : 'dark'](hc), .9); } P(c, [[hx - 56, 186], [hx - 36, 164], [hx - 6, 160], [hx - 26, 176], [hx - 46, 196]]); fill(T.lamp ? [255, 244, 224] : T.rim, T.lamp ? .5 : .2); break;
    case 'undercut': hb([[hx - 70, 112], [hx + 20, 92], [hx + 96, 122], [R0 + 16, 196], [R0 + 10, eyeY + 20], [R0 - 14, eyeY - 6], [hx + 48, 206], [hx - 10, 178], [hx - 70, 190], [L0 + 8, 190]], 1); P(c, [[L0 + 6, 186], [L0 + 24, 196], [L0 + 16, eyeY + 2], [L0 - 1, eyeY + 2]]); fill(T.dark(HAIR.brown), .7); break;
    case 'curls': case 'messy': { const g = L.hair === 'curls'; for (let i = 0; i < 24; i++) { const a = Math.PI * (.98 + i / 23 * 1.04), rr = 96 + r() * 10, x = hx + Math.cos(a) * rr * .98, y = 206 + Math.sin(a) * (rr - 14); c.beginPath(); c.arc(x, y, (g ? 22 : 19) + r() * 9, 0, TAU); fill(x < hx + 24 ? T.half(hc) : T.dark(hc)); } for (let i = 0; i < 13; i++) { const x = hx - 78 + i * 13; c.beginPath(); c.ellipse(x, 172 + Math.sin(i * 1.7) * 7 + Math.abs(x - hx) * .14, 17, g ? 17 : 24, r() - .5, 0, TAU); fill(x < hx + 16 ? T.half(hc) : T.dark(hc)); } for (let i = 0; i < 10; i++) { const x = hx - 82 + r() * 90, y = 126 + r() * 48; c.beginPath(); c.arc(x, y, 9, 2.6, 5); line(T.lamp ? mix(T.lit(hc), [255, 220, 160], .3) : T.rim, 3.6, T.lamp ? .6 : .22); } break; }
    case 'pixie': hb([[hx, 116], [hx + 78, 124], [R0 + 8, 182], [R0 + 4, eyeY + 26], [R0 - 12, eyeY + 16], [R0 - 20, 212], [hx + 30, 204], [hx - 30, 188], [hx - 60, 214], [L0 + 14, eyeY + 14], [L0 - 3, eyeY + 28], [L0 - 8, 180], [hx - 76, 124]], 1); break;
    case 'bob': case 'long': hb([[hx - 14, 114], [hx + 78, 124], [R0 + 18, 196], [R0 + 20, 330], [R0 - 6, 352], [R0 - 10, 270], [hx + 62, 204], [hx - 16, 158], [hx - 60, 206], [L0 + 12, 270], [L0 + 6, 354], [L0 - 20, 330], [L0 - 18, 196], [hx - 84, 126]], 1); break;
    case 'fringe': hb([[hx, 112], [hx + 80, 122], [R0 + 18, 196], [R0 + 20, 340], [R0 - 6, 352], [R0 - 10, 262], [hx + 74, 232], [hx, 238], [hx - 74, 232], [L0 + 10, 262], [L0 + 6, 354], [L0 - 20, 340], [L0 - 18, 196], [hx - 80, 122]], 1); break;
    case 'bun': case 'pony': hb([[hx, 118], [hx + 76, 126], [R0 + 5, 184], [R0 + 1, eyeY - 4], [R0 - 12, eyeY - 10], [hx + 64, 190], [hx + 10, 164], [hx - 58, 188], [L0 + 12, eyeY - 10], [L0 - 1, eyeY - 4], [L0 - 5, 184], [hx - 76, 126]], 1); break;
    case 'braids': P(c, [[hx, 116], [hx + 76, 124], [R0 + 8, 190], [R0 + 2, eyeY + 6], [R0 - 14, eyeY - 6], [hx + 58, 188], [hx, 172], [hx - 58, 188], [L0 + 14, eyeY - 6], [L0 - 2, eyeY + 6], [L0 - 8, 190], [hx - 76, 124]]); fill(T.dark(hc)); for (let i = -4; i <= 4; i++) { P(c, [[hx + i * 6, 120], [hx + i * 15, 146], [hx + i * 21, 184 + Math.abs(i) * 5]], false); line(T.half(hc), 4.5, .8); } break;
    case 'afro': P(c, [[hx, 140], [hx + 60, 144], [R0 + 2, 190], [R0 - 2, 236], [hx + 66, 196], [hx, 182], [hx - 66, 196], [L0 + 2, 236], [L0 - 2, 190], [hx - 60, 144]]); fill(T.dark(hc)); for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(hx - 120 + r() * 140, 124 + r() * 66, 4, 0, TAU); line(T.lamp ? mix(T.half(hc), [255, 190, 130], .25) : T.rim, 2, .3); } break;
    case 'wrap': { const wc = CLOTH[L.wrapc]; P(c, [[hx - 10, 62], [hx + 80, 74], [hx + 118, 140], [R0 + 6, 208], [hx + 50, 194], [hx, 186], [hx - 50, 194], [L0 - 6, 208], [hx - 118, 136], [hx - 84, 74]]); fill(T.lit(wc)); c.save(); c.clip(); P(c, [[hx + 30, 50], [hx + 150, 70], [hx + 130, 230], [hx + 40, 220], [hx + 66, 140]]); fill(T.dark(wc)); for (let i = 0; i < 5; i++) { P(c, [[hx - 124, 180 - i * 26], [hx - 10, 168 - i * 24], [hx + 124, 196 - i * 28]], false); line(i % 2 ? T.lit([246, 200, 90]) : T.half(wc), i % 2 ? 6 : 9, .85); } c.restore(); c.beginPath(); c.ellipse(hx + 34, 84, 40, 28, .5, 0, TAU); fill(T.half(wc)); c.beginPath(); c.ellipse(hx + 26, 78, 26, 17, .5, 0, TAU); fill(T.lit(wc)); break; }
  }
  if (covered) { const sc = CLOTH[L.scarfc]; c.beginPath(); P(c, [[hx, 118], [hx + 84, 132], [hx + 112, 240], [hx + 96, 340], [hx + 40 + tx * .5, chin + 22], [hx + tx * .5, chin + 28], [hx - 40 + tx * .5, chin + 22], [hx - 96, 340], [hx - 112, 240], [hx - 84, 132]]); const p2 = [[hx, 176], [hx - 62, 186], [hx - 85, 250], [hx - 72, 324], [hx - 36 + tx * .5, chin - 2], [hx + tx * .5, chin + 6], [hx + 36 + tx * .5, chin - 2], [hx + 72, 324], [hx + 85, 250], [hx + 62, 186]]; const n = p2.length, at = i => p2[(i + n) % n]; c.moveTo((at(-1)[0] + p2[0][0]) / 2, (at(-1)[1] + p2[0][1]) / 2); for (let i = 0; i < n; i++) { const a = p2[i], b = at(i + 1); c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); c.save(); c.fillStyle = css(T.lit(sc)); c.fill('evenodd'); c.clip('evenodd'); P(c, [[hx + 30, 100], [hx + 150, 110], [hx + 150, 440], [hx + 14, 430], [hx + 70, 340], [hx + 92, 240], [hx + 70, 170]]); fill(T.dark(sc)); P(c, [[hx - 100, 260], [hx - 92, 180], [hx - 30, 142], [hx + 30, 146]], false); line(T.half(sc), 6, .7); P(c, [[hx - 98, 320], [hx - 74, 372], [hx - 10, 398]], false); line(T.half(sc), 6, .7); c.restore(); }

  // --- glasses
  if (L.glass) { const gc = [[60, 34, 40], [180, 120, 40], [40, 44, 60]][L.seed % 3], gw = 27, gy2 = eyeY + 2; for (const s of [-1, 1]) { const x = fx + s * (ed + 1); c.beginPath(); L.glass === 1 ? c.arc(x, gy2, gw, 0, TAU) : c.roundRect(x - gw - 2, gy2 - 20, gw * 2 + 4, 42, 10); fill(T.lamp ? [255, 230, 180] : [110, 170, 210], .09); line(T.half(gc), 5.5); c.beginPath(); c.moveTo(x + s * gw, gy2 - 4); c.lineTo(hx + s * hw * 1.0, gy2 - 2); line(T.dark(gc), 5); c.beginPath(); c.moveTo(x - 15, gy2 + 9); c.lineTo(x - 3, gy2 - 14); line(T.lamp ? [255, 244, 214] : [170, 220, 244], 4, .45); } P(c, [[fx - ed + gw - 1, gy2 - 3], [fx, gy2 - 10], [fx + ed - gw + 1, gy2 - 3]], false); line(T.half(gc), 5.5); }

  // --- an edge of light, and the grain of the paint
  c.globalCompositeOperation = 'source-atop';
  if (!T.lamp) { const g = c.createLinearGradient(0, 100, 0, 520); g.addColorStop(0, css([120, 180, 230], .14)); g.addColorStop(1, css([120, 180, 230], 0)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  else { const g = c.createRadialGradient(150, 60, 40, 200, 160, 720); g.addColorStop(0, css([255, 214, 130], .22)); g.addColorStop(.5, css([255, 170, 90], .04)); g.addColorStop(1, css([60, 10, 50], .42)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  if (L.you) { c.fillStyle = T.lamp ? 'rgb(44,14,40)' : 'rgb(12,10,30)'; c.globalAlpha = .93; c.fillRect(0, 0, W, H); c.globalAlpha = 1; const g = c.createLinearGradient(170, 0, 330, 60); g.addColorStop(0, T.lamp ? 'rgba(255,190,110,.75)' : 'rgba(110,180,230,.35)'); g.addColorStop(.35, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  c.fillStyle = grain(c); c.globalAlpha = .17; c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.restore();
}
let GR = null; function grain(c) { if (!GR) { const q = document.createElement('canvas'); q.width = q.height = 256; const x = q.getContext('2d'), r = rnd(5); for (let i = 0; i < 2600; i++) { const a = r(), l = 6 + r() * 40, y = r() * 256, X = r() * 256; x.strokeStyle = a < .5 ? `rgba(255,240,220,${.03 + r() * .06})` : `rgba(40,10,40,${.03 + r() * .06})`; x.lineWidth = 1 + r() * 2.4; x.beginPath(); x.moveTo(X, y); x.lineTo(X + l, y + (r() - .5) * 8); x.stroke(); } GR = q; } return c.createPattern(GR, 'repeat'); }

// The room behind them. 900 x 900, the lamp hangs up on the left.
const WALLS = [[222, 116, 86], [66, 126, 134], [232, 176, 84], [122, 92, 148], [206, 92, 104], [104, 142, 100], [226, 200, 168]];
function room(c, L, mode) {
  const T = light(mode), S = 900, w = WALLS[L.wall], r = rnd(L.seed + 31), R = (x, y, a, b, col, k = 'lit', al = 1) => { c.fillStyle = css(T[k](col), al); c.fillRect(x, y, a, b); };
  R(0, 0, S, S, w, 'half');
  if (T.lamp) { const g = c.createRadialGradient(262, 190, 10, 300, 260, 640); g.addColorStop(0, css([255, 244, 200], .98)); g.addColorStop(.18, css(mul(w, [1.3, 1.16, .92]), .95)); g.addColorStop(.6, css(mul(w, [.9, .74, .66]), .5)); g.addColorStop(1, css([60, 14, 50], .7)); c.fillStyle = g; c.fillRect(0, 0, S, S); }
  else { const g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, css([16, 16, 44], .9)); g.addColorStop(.6, css([38, 44, 96], .55)); g.addColorStop(1, css([14, 12, 36], .95)); c.fillStyle = g; c.fillRect(0, 0, S, S); }
  // on the right: files on a shelf, a coat on its hook, a tall plant, or a board full of dates
  const kit = L.known ? (L.seed + L.c1) % 4 : L.item % 4, dk = [120, 70, 56]; let x;
  if (kit === 0) { const sy = 330; R(560, sy, 330, 16, dk, 'half'); x = 574; while (x < 860) { const bw = 14 + r() * 20, bh = 60 + r() * 60, col = CLOTH[Math.floor(r() * 12)]; if (r() < .8) { R(x, sy - bh, bw, bh, col, r() < .5 ? 'half' : 'dark'); R(x + 3, sy - bh + 12, bw - 6, 8, [240, 226, 200], 'half', .7); } x += bw + 3; }
    R(560, sy + 170, 330, 16, dk, 'dark'); x = 580; while (x < 860) { const bw = 40 + r() * 50; R(x, sy + 170 - 74, bw, 74, [214, 170, 120], r() < .5 ? 'half' : 'dark'); x += bw + 12; } }
  if (kit === 1) { const cc = CLOTH[(L.c1 + 5) % 12]; R(580, 250, 260, 14, dk, 'dark'); for (const hx of [630, 700, 790]) { c.beginPath(); c.arc(hx, 272, 9, 0, TAU); c.fillStyle = css(T.lit([220, 170, 100])); c.fill(); } P(c, [[690, 266], [730, 292], [752, 400], [760, 560], [640, 560], [650, 400], [668, 292]]); c.fillStyle = css(T.half(cc)); c.fill(); P(c, [[706, 280], [732, 296], [754, 400], [760, 560], [706, 560], [716, 420]]); c.fillStyle = css(T.dark(cc)); c.fill(); P(c, [[792, 268], [806, 300], [800, 470], [782, 470], [786, 330]]); c.fillStyle = css(T.half(CLOTH[(L.c2 + 3) % 12])); c.fill(); }
  if (kit === 2) { for (let i = 0; i < 13; i++) { const a = -Math.PI * (.06 + i / 13 * .9), l = 150 + r() * 120, X = 700, Y = 590; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.cos(a) * l * .4 - 22, Y + Math.sin(a) * l * .9, X + Math.cos(a) * l, Y + Math.sin(a) * l * 1.15); c.quadraticCurveTo(X + Math.cos(a) * l * .6 + 26, Y + Math.sin(a) * l * .5, X, Y); c.fillStyle = css(T[i % 3 ? 'half' : 'dark']([84, 146, 96])); c.fill(); } }
  if (kit === 3) { R(545, 210, 320, 290, [240, 236, 226], 'half'); R(545, 210, 320, 12, dk, 'dark'); for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { R(560 + i * 50, 240 + j * 50, 42, 40, r() < .3 ? CLOTH[Math.floor(r() * 8)] : [250, 246, 238], 'half'); if (j * 6 + i < 17) { c.beginPath(); c.moveTo(564 + i * 50, 276 + j * 50); c.lineTo(598 + i * 50, 244 + j * 50); c.strokeStyle = css(T.dark([214, 82, 62])); c.lineWidth = 4; c.stroke(); } } }
  // what's pinned up
  const px = 60, py = 330; if (L.pic === 0) { R(px, py, 150, 190, [244, 236, 220]); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(px + 30 + r() * 90, py + 40 + r() * 110, 14 + r() * 20, 0, TAU); c.fillStyle = css(T.lit(CLOTH[Math.floor(r() * 12)]), .85); c.fill(); } }
  else if (L.pic === 1) { for (let i = 0; i < 9; i++) R(px + (i % 3) * 62, py + Math.floor(i / 3) * 62 + r() * 6, 52, 50, [[250, 214, 96], [240, 140, 130], [140, 204, 196]][Math.floor(r() * 3)], 'lit'); }
  else if (L.pic === 2) { R(px, py, 170, 130, [90, 60, 50], 'dark'); R(px + 10, py + 10, 150, 110, [110, 180, 200]); c.beginPath(); c.moveTo(px + 10, py + 120); c.lineTo(px + 70, py + 50); c.lineTo(px + 110, py + 96); c.lineTo(px + 130, py + 74); c.lineTo(px + 160, py + 120); c.fillStyle = css(T.half([60, 90, 90])); c.fill(); }
  else if (L.pic === 3) { R(px, py, 160, 200, [244, 238, 226]); for (let i = 0; i < 30; i++) R(px + 12 + (i % 5) * 29, py + 40 + Math.floor(i / 5) * 25, 20, 16, i < 21 ? [214, 82, 62] : [210, 204, 196], 'half'); }
  // the screen they were working at
  c.save(); c.translate(690, 560); R(-120, -10, 250, 160, [40, 38, 50], 'dark'); c.fillStyle = T.lamp ? 'rgb(150,214,214)' : 'rgb(74,150,186)'; c.fillRect(-108, 2, 226, 134); c.fillStyle = T.lamp ? 'rgba(20,70,90,.6)' : 'rgba(10,30,70,.6)'; for (let i = 0; i < 8; i++) c.fillRect(-94, 16 + i * 14, 40 + r() * 140, 6); R(-10, 150, 30, 40, [40, 38, 50], 'dark'); c.restore();
  if (!T.lamp) { const g = c.createRadialGradient(690, 620, 20, 690, 620, 360); g.addColorStop(0, 'rgba(90,190,220,.5)'); g.addColorStop(1, 'rgba(90,190,220,0)'); c.fillStyle = g; c.fillRect(300, 250, 600, 650); }
  R(0, 742, S, 160, [150, 92, 62], 'half'); R(0, 742, S, 10, [230, 170, 110], 'half');
  // the lamp itself
  c.fillStyle = css(T.dark([60, 40, 50])); c.fillRect(256, 0, 7, 120); c.beginPath(); c.moveTo(214, 170); c.quadraticCurveTo(222, 112, 260, 108); c.quadraticCurveTo(298, 112, 306, 170); c.closePath(); c.fillStyle = css(T.lamp ? [255, 120, 70] : [58, 44, 90]); c.fill(); c.beginPath(); c.ellipse(260, 170, 46, 11, 0, 0, TAU); c.fillStyle = T.lamp ? '#fffbe6' : 'rgb(40,38,84)'; c.fill();
  if (T.lamp) { const g = c.createRadialGradient(260, 184, 4, 260, 190, 150); g.addColorStop(0, 'rgba(255,250,220,.95)'); g.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = g; c.fillRect(90, 60, 340, 300); }
  c.globalAlpha = .2; c.fillStyle = grain(c); c.fillRect(0, 0, S, S); c.globalAlpha = 1;
}
// The sill in front of them, 1000 x 300: a cup for every three hours, a sheet for every job left, and one thing of their own.
function sill(c, L, mode) {
  const T = light(mode), r = rnd(L.seed + 77), f = (col, k = 'lit') => { c.fillStyle = css(T[k](col)); c.fill(); }; c.clearRect(0, 0, 1000, 300);
  c.fillStyle = css(T.half([176, 104, 74])); c.fillRect(0, 232, 1000, 68); c.fillStyle = css(T.lit([226, 150, 104])); c.fillRect(0, 226, 1000, 12);
  let y = 228; for (let i = 0; i < Math.min(14, L.jobs); i++) { const dx = (r() - .5) * 16; c.save(); c.translate(292 + dx, y - 4); c.rotate((r() - .5) * .05); c.fillStyle = css(T.lit([246, 238, 222])); c.fillRect(-74, -4, 148, 8); c.fillStyle = css(T.dark([170, 150, 150])); c.fillRect(-74, 2.6, 148, 2); c.restore(); y -= 8; }
  const cups = Math.floor(L.hours / 3); for (let i = 0; i < cups; i++) { const x = 634 + i * 38 + (i % 2) * 5, by = 228 + (i % 2) * 5; c.beginPath(); c.moveTo(x - 19, by - 48); c.lineTo(x + 19, by - 48); c.lineTo(x + 14, by); c.lineTo(x - 14, by); c.closePath(); const cc = [[246, 238, 222], [214, 82, 62], [246, 238, 222], [52, 104, 120], [236, 168, 58]][(L.seed + i) % 5]; f(cc); c.beginPath(); c.moveTo(x + 2, by - 48); c.lineTo(x + 19, by - 48); c.lineTo(x + 14, by); c.lineTo(x + 3, by); c.closePath(); f(cc, 'half'); c.beginPath(); c.ellipse(x, by - 48, 19, 5, 0, 0, TAU); f([90, 50, 40], 'dark'); }
  const pr = L.prop || ['plant', 'phone', 'keys', 'flowers', 'none', 'photo', 'none', 'envelope'][L.item], X = 505, box = (x, y, w, h, col, k) => { c.fillStyle = css(T[k || 'lit'](col)); c.fillRect(x, y, w, h); };
  if (pr === 'phone') { c.save(); c.translate(X, 172); c.rotate(.08); c.beginPath(); c.roundRect(-28, -52, 56, 108, 9); f([44, 40, 54], 'dark'); c.beginPath(); c.roundRect(-23, -46, 46, 94, 5); c.fillStyle = T.lamp ? '#bfeee0' : '#5fd0d8'; c.fill(); c.beginPath(); c.arc(0, -10, 13, 0, TAU); c.fillStyle = '#e05a48'; c.fill(); c.restore(); }
  if (pr === 'ticket') { c.save(); c.translate(X, 190); c.rotate(-.1); box(-56, -30, 112, 62, [250, 206, 84]); box(20, -30, 4, 62, [200, 120, 50], 'half'); box(-46, -18, 54, 10, [200, 70, 60]); box(-46, 0, 40, 7, [120, 70, 60]); box(-46, 14, 48, 7, [120, 70, 60]); c.restore(); }
  if (pr === 'photo') { box(X - 44, 124, 92, 104, [120, 74, 50], 'half'); box(X - 36, 132, 76, 88, [150, 200, 204]); for (const [x, h, q] of [[-14, 0, 5], [16, 6, 3]]) { c.beginPath(); c.arc(X + x, 168 + h, 12, 0, TAU); f(SKIN[q]); c.beginPath(); c.ellipse(X + x, 204 + h, 19, 22, 0, Math.PI, 0); c.lineTo(X + x + 19, 220); c.lineTo(X + x - 19, 220); f(CLOTH[(L.seed + q) % 12]); } }
  if (pr === 'drawing') { box(X - 52, 112, 108, 116, [250, 244, 230]); c.lineWidth = 5; c.lineCap = 'round'; for (const [x, s, q] of [[-22, 1, 0], [20, .7, 2]]) { c.strokeStyle = css(T.lit(CLOTH[q])); c.beginPath(); c.arc(X + x, 148 + 16 * (1 - s), 13 * s, 0, TAU); c.moveTo(X + x, 162); c.lineTo(X + x, 196); c.lineTo(X + x - 11 * s, 216); c.moveTo(X + x, 196); c.lineTo(X + x + 11 * s, 216); c.moveTo(X + x - 15 * s, 176); c.lineTo(X + x + 15 * s, 176); c.stroke(); } c.beginPath(); c.arc(X + 38, 128, 9, 0, TAU); f([246, 190, 60]); }
  if (pr === 'pan') { c.beginPath(); c.ellipse(X, 206, 58, 20, 0, 0, TAU); f([70, 66, 78], 'half'); c.beginPath(); c.ellipse(X, 201, 50, 14, 0, 0, TAU); f([40, 36, 48], 'dark'); box(X + 50, 196, 74, 12, [180, 110, 60]); }
  if (pr === 'form') { for (let i = 0; i < 4; i++) { c.save(); c.translate(X + i * 5, 170 - i * 4); c.rotate(-.06 + i * .04); box(-44, -56, 88, 112, [250, 244, 232], i < 3 ? 'half' : 'lit'); if (i === 3) for (let j = 0; j < 6; j++) box(-34, -42 + j * 15, 30 + (j * 17) % 36, 5, [110, 110, 130]); c.restore(); } }
  if (pr === 'envelope') { box(X - 58, 160, 116, 68, [250, 240, 220]); c.beginPath(); c.moveTo(X - 58, 160); c.lineTo(X, 200); c.lineTo(X + 58, 160); c.strokeStyle = css(T.half([190, 150, 130])); c.lineWidth = 3; c.stroke(); }
  if (pr === 'music') { box(X - 54, 116, 108, 112, [250, 244, 230]); for (let j = 0; j < 3; j++) { for (let i = 0; i < 5; i++) box(X - 44, 132 + j * 32 + i * 4, 88, 1.4, [90, 70, 90]); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(X - 32 + i * 20, 140 + j * 32 + (i * 7 + j * 5) % 12, 5, 4, 0, 0, TAU); f([50, 30, 50], 'dark'); } } }
  if (pr === 'keys') { c.lineWidth = 5; c.strokeStyle = css(T.lit([236, 190, 90])); c.beginPath(); c.arc(X, 200, 18, 0, TAU); c.stroke(); for (const a of [.5, 1.1, 1.8]) { c.save(); c.translate(X + Math.cos(a) * 18, 200 + Math.sin(a) * 14); c.rotate(a - 1.2); box(-3, 0, 7, 28, [220, 214, 200], 'half'); c.restore(); } }
  if (pr === 'candle') { c.beginPath(); c.roundRect(X - 40, 180, 80, 48, 8); f([244, 170, 160]); box(X - 40, 196, 80, 8, [250, 240, 226]); for (const x of [-20, 0, 20]) { box(X + x - 2.5, 156, 5, 26, [120, 180, 190]); c.beginPath(); c.ellipse(X + x, 148, 4, 8, 0, 0, TAU); c.fillStyle = '#ffdf8a'; c.fill(); } }
  if (pr === 'plant' || pr === 'flowers') { c.beginPath(); c.moveTo(X - 28, 180); c.lineTo(X + 28, 180); c.lineTo(X + 20, 228); c.lineTo(X - 20, 228); c.closePath(); f(CLOTH[(L.seed + 3) % 12], 'half'); for (let i = 0; i < 9; i++) { const a = -Math.PI * (.12 + i / 9 * .8), l = 44 + r() * 34; c.beginPath(); c.moveTo(X, 182); c.quadraticCurveTo(X + Math.cos(a) * l * .5 - 8, 182 + Math.sin(a) * l * .7, X + Math.cos(a) * l, 182 + Math.sin(a) * l); c.quadraticCurveTo(X + Math.cos(a) * l * .5 + 12, 182 + Math.sin(a) * l * .5, X, 182); f(i % 2 ? [92, 140, 84] : [64, 112, 84], i > 5 ? 'half' : 'lit'); if (pr === 'flowers') { c.beginPath(); c.arc(X + Math.cos(a) * l, 182 + Math.sin(a) * l, 11, 0, TAU); f([[246, 190, 60], [230, 110, 120], [250, 240, 224]][i % 3]); } } }
}
root.People = { W, H, look, person, room, sill, FACES, AGE };
})(window);
