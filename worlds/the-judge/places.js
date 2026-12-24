// Every thing that stands on the shore, built from whatever the facts say about it.
// A fact may be missing (null): nothing has been let in about it, so a count is none and a colour is bare wood.
// Plain script: call Places(THREE, tools, ground) where ground(x, z) is the height of the snow.
window.Places = function (THREE, tools) {
'use strict';
const { Kit, dice } = tools;
const PAINT = { red: '#c9341c', blue: '#1d57ad', yellow: '#eeb01e', green: '#2a8456', white: '#f8efd9', black: '#20222b' };
const paint = c => PAINT[c] || '#a39a8c';
const STONE = '#8d8a88', STONE2 = '#75757a', WOOD = '#5b4336', DARK = '#33292a', WALL = '#e3d3b8', WALL2 = '#d9bfa0', GLASS = '#3c4653', IRON = '#2b2d35';

// x: where along the shore. part name -> builder(facts, ground) -> {still: Kit, moving: [{kit, at, tick}]}
const LENGTH = 156;
const SITE = { hand: 0, tower: 11.5, steps: 11.5, boats: 23, boathouse: 28.6, cottages: 37.5, washing: 47.5, door: 56, ladder: 60.6, bridge: 71, lamps: 71,
  mill: 82, goats: 87.4, house: 97, table: 103.4, stones: 112.5, cypress: 112.5, light: 122, ship: 132, kites: 132, orchard: 142, crows: 150 };
// Flat ground cut into the hillside: centre x, z, half width, half depth, height.
const LEDGES = [
  [0, -2.6, 3, 2.2, .35], [11.5, -7.2, 3.2, 2.6, 3.1], [28.6, -3.6, 2.3, 1.8, .5], [37.5, -5, 5, 1.8, 1], [47.5, -3.6, 4, 1.6, .9],
  [56, -3.6, 1.8, 1.4, 1.3], [60.6, -3.8, 1.7, 1.4, 1.1], [82, -6.4, 2.6, 2.2, 2.2], [97, -5.4, 2.8, 2, 1.1], [103.4, -3.8, 3, 1.5, 1],
  [112.5, -4.2, 4.6, 1.6, 1.3], [112.5, -9.4, 5, 1.6, 2.2], [122, -3.2, 2, 1.7, 1.2], [142, -4.6, 4.2, 1.8, 1.1], [150, -1.4, 4.3, .7, .3],
];

const B = {
  hand(f) {
    const k = new Kit(), n = f['hand.fingers'], c = '#b3aaa6';
    if (!n) return { still: k };
    // Sculpted as one piece of stone: a wrist, a cupped palm, and however many fingers there are.
    const cap = (p, a, b, r0, r1) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y + (p[2] - a[2]) * z) / (x * x + y * y + z * z))); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t, p[2] - a[2] - z * t) - r0 - (r1 - r0) * t; };
    const smin = (a, b, q) => { const h = Math.max(q - Math.abs(a - b), 0) / q; return Math.min(a, b) - h * h * q * .25; };
    const spread = Math.min(1, .3 + n * .11), r = Math.min(.44, 1.72 / Math.max(3.4, n)), fingers = [];
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : i / (n - 1) * 2 - 1, a = u * spread * .8, len = (2.75 - Math.pow(Math.abs(u + .1), 1.7) * .95) * (r < .3 ? .92 : 1);
      const b = [u * (1.42 - r * .55), 4.05 - Math.pow(Math.abs(u), 2.2) * .8, 0], at = (t, z) => [b[0] + Math.sin(a * (.75 + .3 * t)) * len * t, b[1] + Math.cos(a * (.75 + .3 * t)) * len * t, z], w = ((i * 5) % 3) * .06;
      fingers.push([b, at(.45, .06 + w), at(.76, .24 + w), at(1, .56 + w)]);
    }
    const crease = (x, y, z) => { if (z < 0) return 0; const g = v => .05 * Math.exp(-v * v * 420); return g(y - 3.55 - .16 * Math.sin(x * 2 + .5)) * (x > -1.1 ? 1 : 0) + g(y - 3.05 - .3 * Math.sin(x * 1.5 - .6)) * (x < 1 ? 1 : 0) + g(x + .62 - .5 * Math.pow(y - 2.2, 2) * .5) * (y > 1.9 && y < 3.2 ? 1 : 0); };
    const d = (x, y, z) => {
      const p = [x, y, z], q = [Math.abs(x) - (1.02 + (y - 3) * .13), Math.abs(y - 3) - .78, Math.abs(z) - .08];
      let v = Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0) - .5;
      v = smin(v, cap(p, [.06, -1.2, -.05], [0, 2, 0], .98, .74), .7);
      v = smin(v, cap(p, [-1.0, 2.35, .16], [-.75, 3, .2], .42, .34), .4); v = smin(v, cap(p, [1.02, 2.5, .14], [.95, 3.1, .16], .32, .28), .4);
      const cup = Math.hypot(x * .72, y - 3.05, (z - 1.12) * 1.1) - .78; v = -smin(-v, cup, .35);
      if (y > 2.6) { let f = 9; for (const c of fingers) { const near = Math.hypot(x - c[1][0], y - c[1][1]); if (near > 2.6) continue; const e = Math.min(smin(cap(p, c[0], c[1], r * 1.02, r * .94), cap(p, c[1], c[2], r * .97, r * .86), .12), 9); f = Math.min(f, smin(e, cap(p, c[2], c[3], r * .88, r * .7), .1)); } v = smin(v, f, .28); }
      return v + crease(x, y, z);
    };
    k.sculpt(d, [-3.7, -.7, -1.15], [3.7, 7.6, 1.5], .115, c, { x: 0, z: -2.6, snow: .22 });
    return { still: k };
  },

  steps(f) {
    const k = new Kit(), n = f['steps.n']; if (!n) return { still: k };
    const top = 3.1, run = 4.9, z0 = .35;
    for (let i = 0; i < n; i++) { const h = top * (i + 1) / n; k.box(2.5, h + .4, run / n + .02, i % 2 ? '#99959a' : '#a8a4a6', { y: -.4, z: z0 - run * (i + .5) / n, r: .03, snow: .12 }); }
    for (const s of [-1, 1]) k.limb([[s * 1.5, .1, z0 + .1], [s * 1.5, top + .35, z0 - run]], .17, STONE2, { n: 6, s: 2, snow: .6 });
    return { still: k };
  },

  tower(f) {
    const k = new Kit(), n = f['tower.floors'], roof = paint(f['tower.roof']), z = -7.2, y0 = 3.05;
    if (!n && !f['tower.roof'] && !f['tower.flag']) return { still: k };
    k.box(3.5, .4, 3.3, STONE, { y: y0 - .1, z });
    const N = n || 1, h = Math.min(1.45, 5.5 / N), sh = N > 1 ? (2.7 - 1.35) / Math.max(4, N) : 0; let y = y0 + .3, w = 2.7;
    for (let i = 0; i < N; i++) {
      k.box(w, h, w, i % 2 ? WALL2 : WALL, { y, z, r: .04, snow: 0 });
      const m = Math.max(1, Math.round(w / .8)); for (let j = 0; j < m; j++) k.box(.22, h * .42, .06, GLASS, { x: (j - (m - 1) / 2) * w / m, y: y + h * .2, z: z + w / 2, r: 0, glow: 1, snow: 0 });
      y += h; const e = w / 2 + .42, t = Math.min(.42, h * .36);
      k.add(new THREE.CylinderGeometry(w / 2 * Math.SQRT2 * .8, e * Math.SQRT2, t, 4, 1), roof, { y: y - t * .35, z, ry: Math.PI / 4, snow: .14 });
      w -= sh;
    }
    k.add(new THREE.ConeGeometry((w / 2 + .3) * Math.SQRT2, 1.5, 4, 1), roof, { y: y + .7, z, ry: Math.PI / 4, snow: .05 });
    k.cyl(.035, .025, 1.5, IRON, { y: y + 1.3, z });
    const out = { still: k, moving: [] };
    if (f['tower.flag']) {
      const fk = new Kit(), g = new THREE.PlaneGeometry(1.25, .62, 10, 1), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin((P.getX(i) + .6) * 5) * .1);
      g.computeVertexNormals(); fk.add(g, paint(f['tower.flag']), { x: .64, snow: 0 });
      out.moving.push({ kit: fk, at: [0, y + 2.44, z], tick: (m, t) => { m.rotation.y = Math.sin(t * 1.1) * .3 - .15; } });
    }
    return out;
  },

  boats(f) {
    const n = f['boats.n'] || 0, k = new Kit(), out = { still: k, moving: [] };
    if (!n && !f['boats.hull']) return out;
    k.box(9.2, .16, 1, WOOD, { y: .42, z: .1, r: .03, snow: .75 });
    for (let i = 0; i < 9; i++) for (const zz of [-.3, .5]) k.cyl(.07, .06, 1.2, DARK, { x: -4.3 + i * 1.075, y: -.4, z: zz, n: 7, snow: .8 });
    const c = paint(f['boats.hull']);
    for (let i = 0; i < n; i++) {
      const b = new Kit(), S = 12, R = 8, pos = [], idx = [];
      for (let s = 0; s <= S; s++) { // hull: a row of U-shaped ribs, narrowing to the bow
        const u = s / S, w = .4 * Math.pow(Math.sin(Math.PI * (.16 + .84 * (1 - u) * .62 + .0)), .7) * (u > .97 ? .08 : 1 - Math.pow(u, 4) * .85), rise = .1 * u * u + .03 * (1 - u) + .16 * Math.pow(u, 5);
        for (let r = 0; r <= R; r++) { const a = Math.PI * r / R; pos.push(-Math.cos(a) * w, .36 + rise - Math.pow(Math.sin(a), .6) * .42, -.9 + u * 1.9); }
      }
      for (let s = 0; s < S; s++) for (let r = 0; r < R; r++) { const a = s * (R + 1) + r, d = a + R + 1; idx.push(a, a + 1, d, a + 1, d + 1, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      b.add(g, c, { snow: 0 }); const big = Math.min(1.3, 8.8 / n / 1.25);
      b.box(.62, .05, .16, WALL2, { y: .3, z: -.35, r: 0, snow: .5 }); b.box(.62, .05, .16, WALL2, { y: .3, z: .15, r: 0, snow: .5 });
      const gap = Math.min(1.7, 8.8 / n), ph = i * 1.7;
      for (let q = 0; q < b.p.length; q++) b.p[q] *= big;
      out.moving.push({ kit: b, at: [(i - (n - 1) / 2) * gap, -.06, 2.1], turn: .16 + (i % 2) * .1, tick: (m, t) => { m.rotation.z = Math.sin(t * .9 + ph) * .035; m.position.y = -.06 + Math.sin(t * .7 + ph) * .02; } });
      k.limb([[(i - (n - 1) / 2) * gap, .5, .55], [(i - (n - 1) / 2) * gap + .03, .36, 1.05]], .018, '#c9b48c', { n: 5, s: 3, snow: 0 });
    }
    return out;
  },

  boathouse(f) {
    const k = new Kit(); if (!f['boathouse.roof']) return { still: k };
    const y = .45, z = -3.4;
    k.box(3.6, 1.35, 2.3, '#7a5a44', { y, z, r: .03, snow: 0 });
    for (let i = 0; i < 12; i++) k.box(.03, 1.3, .03, WOOD, { x: -1.65 + i * .3, y, z: z + 1.16, r: 0, snow: 0 });
    k.gable(3.6, 1.5, 2.3, paint(f['boathouse.roof']), '#7a5a44', { y: y + 1.35, z, snow: .1 });
    for (const s of [-1, 1]) k.box(.72, 1.1, .06, DARK, { x: s * .38, y, z: z + 1.18, r: .01, snow: 0 });
    return { still: k };
  },

  cottages(f) {
    const n = f['cottages.n'], k = new Kit(), out = { still: k, moving: [] };
    if (!n && !f['cottages.roof']) return out;
    const N = n || 0, w = Math.min(1.7, 9 / Math.max(1, N)), roof = paint(f['cottages.roof']), z = -5, y = .95, walls = [WALL, WALL2, '#d5c8b4', '#cfae8f'];
    for (let i = 0; i < N; i++) {
      const x = (i - (N - 1) / 2) * (w + .04), h = 1.35 + [0, .32, .1, .42, .2][i % 5];
      k.box(w, h, 1.9, walls[i % 4], { x, y, z, r: .03, snow: 0 });
      k.gable(w - .06, .95, 1.9, roof, walls[i % 4], { x, y: y + h, z, over: .06, snow: .1 });
      k.box(.36, .8, .05, DARK, { x: x - w * .2, y, z: z + .96, r: .01, snow: 0 });
      k.box(.34, .36, .05, GLASS, { x: x + w * .2, y: y + .5, z: z + .96, r: 0, glow: 1, snow: 0 });
      k.box(.42, .05, .09, WALL, { x: x + w * .2, y: y + .44, z: z + .97, r: 0, snow: .8 });
      k.box(.26, .7, .26, '#8c5b48', { x: x + w * .24, y: y + h + .6, z: z - .1, r: .02, snow: .7 });
    }
    return out;
  },

  washing(f) {
    const n = f['washing.sheets'] || 0, k = new Kit(), out = { still: k, moving: [] };
    if (!n && !f['washing.colour']) return out;
    const y = .85, z = -3.2, W = 7.6, sag = u => 3 - .35 * (1 - (u * 2 - 1) ** 2);
    for (const s of [-1, 1]) k.limb([[s * W / 2, y - .3, z], [s * (W / 2 + .1), y + 3.05, z]], .075, WOOD, { n: 7, s: 3, snow: .6 });
    k.limb([0, .25, .5, .75, 1].map(u => [(u - .5) * W, y + sag(u), z]), .02, '#cdbf9f', { n: 5, s: 14, snow: 0 });
    const step = Math.min(1.4, 7 / Math.max(1, n)), w = step * .8;
    for (let i = 0; i < n; i++) {
      const s = new Kit(), g = new THREE.PlaneGeometry(w, 1.7, 8, 10), P = g.attributes.position;
      for (let j = 0; j < P.count; j++) { const d = (.85 - P.getY(j)) / 1.7; P.setZ(j, (Math.sin(P.getX(j) * 5.5 + i) * .09 + .1) * d + d * d * .14); P.setY(j, P.getY(j) - .85); }
      g.computeVertexNormals(); s.add(g, paint(f['washing.colour']), { snow: 0 });
      const x = (i - (n - 1) / 2) * step, ph = i * .8;
      out.moving.push({ kit: s, at: [x, y + sag(x / W + .5), z], tick: (m, t) => { m.rotation.x = -.05 + Math.sin(t * 1.3 + ph) * .09; } });
    }
    return out;
  },

  door(f) {
    const k = new Kit(); if (!f['door.colour']) return { still: k };
    const y = 1.25, z = -3.6;
    k.box(2.2, .16, 1.1, STONE, { y: y - .06, z, snow: .6 });
    for (const s of [-1, 1]) k.box(.2, 2.9, .3, '#d8cdb9', { x: s * .78, y, z, r: .03, snow: .2 });
    k.box(2, .24, .38, '#d8cdb9', { y: y + 2.86, z, r: .03, snow: 1 });
    k.box(1.36, 2.8, .12, paint(f['door.colour']), { y: y + .05, z, r: .02, snow: 0 });
    for (const s of [-1, 1]) for (const v of [.3, 1.5]) k.box(.46, v > 1 ? 1.05 : .95, .06, paint(f['door.colour']), { x: s * .3, y: y + v, z: z + .07, r: .025, snow: .1 });
    k.ball(.065, '#d9a441', { x: .53, y: y + 1.36, z: z + .14, snow: 0 });
    return { still: k };
  },

  ladder(f) {
    const n = f['ladder.rungs'], k = new Kit(); if (!n) return { still: k };
    const H = 6, y = 1.05, z = -3.2, lean = .16, at = t => [y + H * t * Math.cos(lean), z - H * t * Math.sin(lean)];
    for (const s of [-1, 1]) k.limb([[s * .58, ...at(-.03)], [s * .46, ...at(1)]], .075, '#b08a58', { n: 7, s: 3, snow: .1 });
    for (let i = 0; i < n; i++) { const t = (i + .7) / (n + .4), w = .58 - .12 * t; k.limb([[-w, ...at(t)], [w, ...at(t)]], .055, '#8d6a42', { n: 7, s: 1, snow: .85 }); }
    return { still: k };
  },

  bridge(f) {
    const n = f['bridge.arches'], k = new Kit(); if (!n) return { still: k };
    const W = 9.4, half = W / 2, deck = x => 2.35 + .55 * Math.cos(x / half * Math.PI / 2), s = new THREE.Shape();
    s.moveTo(-half, -.6); for (let i = 0; i <= 24; i++) { const x = -half + W * i / 24; s.lineTo(x, deck(x)); } s.lineTo(half, -.6);
    const span = 7.7 / n, pier = Math.min(.55, span * .24), aw = span - pier;
    for (let i = 0; i < n; i++) {
      const cx = (i - (n - 1) / 2) * span, top = Math.min(deck(cx) - .5, .25 + aw * .75), h = new THREE.Path(), sy = Math.max(0, top - aw / 2);
      h.moveTo(cx - aw / 2, -.55); h.lineTo(cx - aw / 2, sy); h.absellipse(cx, sy, aw / 2, top - sy, Math.PI, 0, true); h.lineTo(cx + aw / 2, -.55); h.closePath(); s.holes.push(h);
    }
    k.add(new THREE.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: false, curveSegments: 18 }), '#b09a84', { z: -5.2, snow: 0 });
    for (const zz of [-3.25, -5.25]) k.limb([-1, -.5, 0, .5, 1].map(u => [u * half, deck(u * half) + .22, zz]), .17, '#9a8875', { n: 6, s: 22, snow: .95 });
    return { still: k };
  },
  lamps(f) {
    const n = f['lamps.n'], k = new Kit(); if (!n) return { still: k };
    const half = 4.7, deck = x => 2.35 + .55 * Math.cos(x / half * Math.PI / 2);
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : (i / (n - 1) - .5) * 8, y = deck(x) + .2;
      k.cyl(.05, .035, 1.35, IRON, { x, y, z: -3.25, n: 8, snow: 0 });
      k.ball(.17, '#f3d58a', { x, y: y + 1.5, z: -3.25, n: 12, glow: 1.6, snow: 0 });
      k.cyl(.2, .03, .15, IRON, { x, y: y + 1.63, z: -3.25, n: 10, snow: .9 });
    }
    return { still: k };
  },

  mill(f) {
    const n = f['mill.sails'] || 0, k = new Kit(), out = { still: k, moving: [] };
    if (!n && !f['mill.cap']) return out;
    const y = 2.15, z = -6.6;
    k.cyl(1.55, 1.05, 3.5, '#dcd0bc', { y: y - .1, z, n: 28, snow: 0 });
    k.cyl(1.62, 1.6, .3, STONE, { y: y - .1, z, n: 28, snow: .7 });
    k.lathe([[0, 1.55], [.25, 1.35], [.8, .75], [1.2, .12], [1.28, 0], [0, 0]], paint(f['mill.cap']), { y: y + 3.38, z, n: 28, snow: .03 });
    k.box(.55, 1.15, .1, DARK, { y: y + .15, z: z + 1.47, r: .02, snow: 0 });
    k.box(.36, .42, .1, GLASS, { y: y + 1.95, z: z + 1.23, r: 0, glow: 1, snow: 0 });
    k.limb([[0, y + 3.15, z + .6], [0, y + 3.15, z + 1.75]], .14, DARK, { n: 10, s: 2, snow: 0 });
    const s = new Kit(), wd = Math.min(.62, 5.2 / Math.max(4, n));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, r = new THREE.Matrix4().makeRotationZ(-a), put = (g, c, x, yy, zz, o = {}) => s.add(g, c, { m: r.clone().multiply(new THREE.Matrix4().makeTranslation(x, yy, zz)), snow: 0, ...o });
      put(new THREE.BoxGeometry(.09, 2.95, .09), DARK, 0, 1.47, 0);
      put(new THREE.BoxGeometry(wd, 2, .025), '#efe6d2', wd / 2 + .05, 1.9, .02);
      for (let j = 0; j <= 5; j++) put(new THREE.BoxGeometry(wd + .06, .035, .06), WOOD, wd / 2 + .05, .9 + j * .4, .02);
    }
    if (n) { s.ball(.2, '#d9a441', { z: .08, snow: 0 }); out.moving.push({ kit: s, at: [0, y + 3.15, z + 1.85], tick: (m, t) => { m.rotation.z = -t * .09; } }); }
    return out;
  },

  goats(f, ground) {
    const n = f['goats.n'] || 0, k = new Kit(), coat = paint(f['goats.coat']), d = dice(41), out = { still: k, moving: [] };
    const spots = [[-.9, -2.4], [1.1, -2.6], [2.9, -2.3], [.1, -4.8], [2.1, -5], [-2.7, -2.2], [3.9, -4.7], [-1.7, -4.4], [-.1, -.9], [1.9, -1]];
    for (let i = 0; i < n; i++) {
      const [x, z] = spots[i], y = ground(x, z) - .02, flip = d() < .5 ? -1 : 1, s = 1.12, fur = ['#7b6a5c', '#94806c', '#645650'][i % 3];
      k.base.makeRotationY(flip > 0 ? .35 : Math.PI - .35).setPosition(x, y, z).multiply(new THREE.Matrix4().makeScale(s, s, s));
      for (const lx of [-.24, .22]) for (const lz of [-.1, .1]) k.limb([[lx, 0, lz], [lx, .36, lz]], .038, '#4a3d38', { n: 6, s: 2, snow: 0 });
      k.ball(.2, fur, { y: .47, sx: 1.75, sy: 1, sz: .95, n: 14, snow: 0 });
      k.ball(.225, coat, { x: -.04, y: .49, sx: 1.25, sy: 1.02, sz: 1.02, n: 16, snow: 0 });
      k.limb([[.3, .54, 0], [.42, .76, 0]], .085, fur, { n: 8, s: 3, snow: 0 });
      k.limb([[.38, .82, 0], [.6, .72, 0]], t => .095 - .035 * t, fur, { n: 8, s: 4, snow: 0 });
      for (const e of [-1, 1]) { k.limb([[.38, .88, e * .05], [.32, 1.03, e * .07], [.2, 1.08, e * .09]], t => .025 * (1 - t * .6), '#d8c9a8', { n: 5, s: 5, snow: 0 }); k.limb([[.36, .84, e * .08], [.31, .8, e * .2]], .025, fur, { n: 5, s: 2, snow: 0 }); }
      k.limb([[-.36, .56, 0], [-.45, .66, 0]], .03, '#efe8da', { n: 5, s: 2, snow: 0 });
      k.base.identity();
    }
    return out;
  },

  house(f) {
    const n = f['house.windows'] || 0, k = new Kit();
    if (!n && !f['house.roof'] && !f['house.door']) return { still: k };
    const y = 1.05, z = -5.6, w = 3.7, h = 5.6, d = 2.6;
    k.box(w + .3, .3, d + .3, STONE, { y: y - .12, z, snow: .6 });
    k.box(w, h, d, '#d9a78c', { y, z, r: .04, snow: 0 });
    for (const s of [-1, 1]) k.box(.16, h, .1, WALL, { x: s * (w / 2 - .06), y, z: z + d / 2, r: 0, snow: 0 });
    k.box(w + .2, .14, d + .2, WALL, { y: y + h - .08, z, r: .02, snow: .6 });
    k.add(new THREE.CylinderGeometry(.55, (w / 2 + .32) * Math.SQRT2, 1.95, 4, 1), paint(f['house.roof']), { y: y + h + .98, z, ry: Math.PI / 4, sz: .8, snow: .05 });
    for (const s of [-1, 1]) k.box(.34, 1.1, .34, '#8c5b48', { x: s * 1.15, y: y + h + .8, z: z - .2, r: .03, snow: .9 });
    // the door
    k.box(.98, 1.62, .1, WALL, { y, z: z + d / 2 + .02, r: .02, snow: 0 });
    k.box(.76, 1.46, .1, paint(f['house.door']), { y, z: z + d / 2 + .06, r: .02, snow: 0 });
    k.ball(.05, '#d9a441', { x: .25, y: y + .72, z: z + d / 2 + .13, snow: 0 });
    k.box(1.3, .14, .5, STONE, { y: y - .04, z: z + d / 2 + .25, snow: .7 });
    if (n) { // windows fill the wall above the door, in rows
      const cols = n <= 2 ? n : n <= 8 ? 2 : 3, rows = Math.ceil(n / cols), H = 3.6, rh = Math.min(1.2, H / rows), wh = rh * .68, ww = cols === 3 ? .56 : .66; let left = n;
      for (let r = 0; r < rows; r++) { const m = Math.min(cols, left); left -= m;
        for (let c = 0; c < m; c++) { const x = (c - (m - 1) / 2) * (w - .5) / cols, yy = y + h - .3 - rh * (r + 1) + (rh - wh) / 2 - (H - rows * rh) / 2;
          k.box(ww + .16, wh + .14, .07, WALL, { x, y: yy - .07, z: z + d / 2 + .02, r: .01, snow: 0 });
          k.box(ww, wh, .07, GLASS, { x, y: yy, z: z + d / 2 + .04, r: 0, glow: 1, snow: 0 });
          k.box(.04, wh, .05, WALL, { x, y: yy, z: z + d / 2 + .07, r: 0, snow: 0 });
          k.box(ww + .22, .06, .14, WALL, { x, y: yy - .1, z: z + d / 2 + .06, r: 0, snow: .85 }); } }
    }
    return { still: k };
  },

  table(f) {
    const n = f['table.chairs'] || 0, k = new Kit(); if (!n && !f['table.parasol']) return { still: k };
    const y = .95, z = -3.6, W = Math.max(3, n * .56 + .3);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * Math.min(.95, (W - .3) / n), zz = z - .55;
      for (const s of [-1, 1]) k.limb([[x + s * .17, y - .05, zz], [x + s * .17, y + 1.48, zz - .06]], .03, '#7d4b2c', { n: 6, s: 2, snow: 0 });
      for (const v of [.98, 1.18, 1.38]) k.box(.36, .1, .04, '#a4683c', { x, y: y + v, z: zz - .04, r: 0, snow: .5 });
      k.box(.4, .06, .4, '#a4683c', { x, y: y + .45, z: zz + .15, r: .01, snow: .6 }); }
    k.box(W, .08, .85, '#efe9dc', { y: y + .74, z, r: .02, snow: .3 }); k.box(W - .02, .34, .83, '#dcd6ca', { y: y + .42, z, r: .01, snow: 0 });
    for (const s of [-1, 1]) for (const q of [-1, 1]) k.cyl(.05, .05, .7, WOOD, { x: s * (W / 2 - .15), y, z: z + q * .3, n: 7, snow: 0 });
    k.ball(.17, '#4d6d8a', { y: y + .92, x: -.35, z: z + .05, sy: .7, snow: .4 }); k.cyl(.06, .05, .22, '#caa25a', { y: y + .82, x: .3, z, n: 10 });
    k.cyl(.05, .05, 3.35, '#d8cdb9', { y, z: z - .15, n: 8, snow: 0 });
    const c = paint(f['table.parasol']), R = Math.max(2.15, W / 2 + .3), g = new THREE.ConeGeometry(R, .95, 12, 1, true); k.add(g, c, { y: y + 3.1, z: z - .15, sz: .8, snow: .0 });
    k.ball(.08, '#d9a441', { y: y + 3.62, z: z - .15 });
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2; k.ball(.13, c, { x: Math.cos(a) * R * .96, y: y + 2.6, z: z - .15 + Math.sin(a) * R * .77, n: 8, sy: 1.3, snow: 0 }); }
    return { still: k };
  },

  stones(f, ground) {
    const n = f['stones.n'], k = new Kit(), d = dice(9); if (!n) return { still: k };
    const W = Math.min(8.4, n * 1.35);
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? .5 : i / (n - 1), x = (u - .5) * (W - 1), h = 1.55 + d() * .75, w = Math.min(.95, W / n * .68), z = -3.7 - Math.sin(u * Math.PI) * .7;
      const g = new THREE.SphereGeometry(1, 14, 12), P = g.attributes.position, v = new THREE.Vector3(), a = d() * 9;
      for (let j = 0; j < P.count; j++) { v.fromBufferAttribute(P, j); const q = Math.pow(Math.abs(v.x) ** 4 + Math.abs(v.y) ** 4 + Math.abs(v.z) ** 4, -.25) * (1 + .07 * Math.sin(v.x * 3 + a + v.y * 4)); P.setXYZ(j, v.x * q * w / 2 * (1 - .22 * v.y), v.y * q * h / 2 * (1 + .12 * v.x * Math.sin(a)), v.z * q * .3); }
      g.computeVertexNormals(); k.add(g, ['#7f8088', '#8c8a8c', '#73767f'][i % 3], { x, y: ground(x, z) + h / 2 - .15, z, rz: (d() - .5) * .16, ry: (d() - .5) * .6, snow: .55 });
    }
    return { still: k };
  },
  cypress(f, ground) {
    const n = f['cypress.n'], k = new Kit(), d = dice(77); if (!n) return { still: k };
    const W = Math.min(9.6, n * 1.6);
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? .5 : i / (n - 1), x = (u - .5) * (W - 1), z = -9.2 - (i % 2) * .5, h = 4.3 + d() * 1.1, y = ground(x, z), r = Math.min(.5, W / n * .4);
      k.cyl(.09, .08, .6, WOOD, { x, y: y - .1, z, n: 7, snow: 0 });
      const prof = []; for (let j = 0; j <= 12; j++) { const t = j / 12; prof.push([Math.max(.001, r * Math.pow(Math.sin(Math.PI * Math.pow(t, .55)), .8) * (1 + .09 * Math.sin(j * 2.6 + i))), t * h]); }
      k.lathe(prof, '#1f4a41', { x, y: y + .3, z, n: 12, snow: .16 });
    }
    return { still: k };
  },

  light(f) {
    const n = f['light.stripes'], k = new Kit(); if (!n && !f['light.paint']) return { still: k };
    const y = 1.05, z = -3.4, H = 6, bands = (n || 0) * 2 + 1, r = t => 1.12 - .42 * t, d = dice(5), out = { still: k, moving: [] };
    for (let i = 0; i < 7; i++) k.ball(.9, STONE2, { x: (d() - .5) * 3.4, y: .3 + d() * .4, z: z + (d() - .3) * 2, sx: .8 + d() * .6, sy: .7, n: 9, snow: .6 });
    k.cyl(1.4, 1.35, .3, STONE, { y: y - .05, z, n: 28, snow: .8 });
    for (let i = 0; i < bands; i++) k.cyl(r(i / bands), r((i + 1) / bands), H / bands, i % 2 ? paint(f['light.paint']) : '#f1ece0', { y: y + .2 + H * i / bands, z, n: 32, snow: 0, open: true });
    const t = y + .2 + H;
    k.cyl(.98, 1, .14, IRON, { y: t, z, n: 26, snow: .8 }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; k.cyl(.02, .02, .34, IRON, { x: Math.cos(a) * .93, y: t + .12, z: z + Math.sin(a) * .93, n: 5, snow: 0 }); }
    k.add(new THREE.TorusGeometry(.93, .025, 5, 26), IRON, { y: t + .47, z, rx: Math.PI / 2, snow: 1 });
    k.cyl(.48, .48, .85, '#f6dfa0', { y: t + .12, z, n: 18, glow: 1.6, snow: 0 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.cyl(.025, .025, .85, IRON, { x: Math.cos(a) * .5, y: t + .12, z: z + Math.sin(a) * .5, n: 5, snow: 0 }); }
    k.lathe([[0, .72], [.09, .6], [.12, .5], [.42, .34], [.66, 0], [0, 0]], IRON, { y: t + .95, z, n: 24, snow: .32 });
    return out;
  },

  ship(f) {
    const n = f['ship.masts'] || 0, k = new Kit(), out = { still: new Kit(), moving: [] }; if (!n && !f['ship.sails']) return out;
    const L = 8.2, S = 26, R = 10, pos = [], idx = [], c = paint(f['ship.sails']);
    for (let s = 0; s <= S; s++) { const u = s / S, w = .95 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - .9), 2.6) * .82), .8) * (u > .985 ? .1 : 1), top = 1.05 + 1.1 * Math.pow(Math.abs(u - .42) * 1.65, 2.4);
      for (let r = 0; r <= R; r++) { const a = Math.PI * r / R; pos.push((u - .5) * L * (1 + .06 * Math.abs(Math.cos(a))), top - Math.pow(Math.sin(a), .45) * (top + .5), -Math.cos(a) * w); } }
    for (let s = 0; s < S; s++) for (let r = 0; r < R; r++) { const a = s * (R + 1) + r, d = a + R + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.add(g, '#4a322b', { snow: 0 });
    k.box(L * .82, .06, 1.5, '#a58a68', { y: .92, r: 0, snow: .8 });
    for (const v of [.62, .84]) k.limb([0, .2, .42, .65, 1].map(u => [(u - .5) * L * 1.03, v + 1.1 * Math.pow(Math.abs(u - .42) * 1.65, 2.4), .95 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - .9), 2.6) * .82), .8)]), .035, '#d9a441', { n: 5, s: 24, snow: .3 });
    k.limb([[L / 2 - .1, 1.75, 0], [L / 2 + 1.1, 2.5, 0]], t => .08 - .04 * t, WOOD, { n: 7, s: 3 });
    for (let i = 0; i < n; i++) {
      const sp = Math.min(2.5, 7 / Math.max(1, n)), x = (i - (n - 1) / 2) * sp - .1, h = 5.7 - Math.abs(i - (n - 1) / 2) / Math.max(1, n) * 1.1, sw = Math.min(1.9, sp * .8);
      k.limb([[x, .6, 0], [x, h + .9, 0]], t => .085 - .045 * t, '#6b4a35', { n: 8, s: 3, snow: .3 });
      for (const [v, hh] of [[1.55, 2.05], [3.75, 1.65]]) {
        const top = v + hh, ww = sw * (v > 2 ? .82 : 1); if (top > h + .3) continue;
        k.limb([[x - ww / 2 - .08, top, .1], [x + ww / 2 + .08, top, .1]], .035, WOOD, { n: 6, s: 1, snow: .9 });
        const p = new THREE.PlaneGeometry(ww, hh, 8, 8), P = p.attributes.position; for (let j = 0; j < P.count; j++) { const a = P.getX(j) / ww * 2, b = P.getY(j) / hh + .5; P.setZ(j, .34 * (1 - a * a) * Math.sin(b * Math.PI * .92 + .1)); P.setX(j, P.getX(j) * (1.06 - .1 * b)); }
        p.computeVertexNormals(); k.add(p, c, { x, y: v + hh / 2, z: .14, snow: 0 });
      }
    }
    out.moving.push({ kit: k, at: [0, 0, 1.7], tick: (m, t) => { m.rotation.z = Math.sin(t * .4) * .008; m.position.y = Math.sin(t * .5) * .03; } });
    return out;
  },
  kites(f) {
    const n = f['kites.n'] || 0, out = { still: new Kit(), moving: [] }, c = paint(f['kites.colour']);
    const spots = [[-1.9, 8.9], [1.6, 9.6], [3.6, 8.3], [-4, 9.7], [.1, 7.7], [-3.4, 7.6], [4.6, 9.8], [2.5, 7.4], [-.3, 10.2]];
    for (let i = 0; i < n; i++) {
      const k = new Kit(), s = new THREE.Shape([[0, .72], [.5, .12], [0, -.78], [-.5, .12]].map(p => new THREE.Vector2(...p)));
      k.add(new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }), c, { snow: 0 });
      k.limb([[0, .72, .04], [0, -.78, .04]], .02, DARK, { n: 5, s: 1, snow: 0 }); k.limb([[-.5, .12, .04], [.5, .12, .04]], .02, DARK, { n: 5, s: 1, snow: 0 });
      k.limb([[0, -.78, 0], [.14, -1.15, 0], [-.1, -1.5, 0], [.1, -1.9, 0]], .018, DARK, { n: 5, s: 10, snow: 0 });
      for (const v of [1.12, 1.48, 1.84]) k.ball(.08, c, { x: v === 1.48 ? -.08 : .1, y: -v, sx: 1.7, n: 8, snow: 0 });
      const ph = i * 2.1, [x, y] = spots[i];
      out.moving.push({ kit: k, at: [x, y, -1.5 - (i % 3) * .8], tick: (m, t) => { m.rotation.z = -.25 + Math.sin(t * .6 + ph) * .16; m.rotation.y = Math.sin(t * .5 + ph) * .3; m.position.y = y + Math.sin(t * .45 + ph) * .18; } });
    }
    return out;
  },

  orchard(f, ground) {
    const n = f['orchard.trees'] || 0, k = new Kit(), d = dice(23), c = paint(f['orchard.fruit']); const W = Math.min(9.4, n * 2.7);
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : (i / (n - 1) - .5) * (W - 1.7), z = -4.6 - (i % 2) * .35, y = ground(x, z) - .1, w = Math.min(1.15, W / n * .5), tips = [];
      k.limb([[x, y, z], [x + .08, y + .7, z], [x - .04, y + 1.35, z]], t => .17 - .05 * t, '#54443f', { n: 9, s: 6, snow: .3 });
      const B2 = 7; for (let b = 0; b < B2; b++) { const a = (b / (B2 - 1) - .5) * 2.5, q = (b * 2.4) % 1.6 - .8, len = 1.35 + d() * .35, ex = x + Math.sin(a) * w * 1.05, ey = y + 1.35 + Math.cos(a) * len, ez = z + q * w * .6;
        k.limb([[x - .02, y + 1.15 + b % 2 * .15, z], [(x + ex) / 2 + .05, (y + 1.3 + ey) / 2 - .06, (z + ez) / 2], [ex, ey, ez]], t => .075 - .055 * t, '#5d4c46', { n: 6, s: 6, snow: .75 }); tips.push([ex, ey, ez], [(x + ex * 1.6) / 2.6 + .1, (y + 1.3 + ey * 1.5) / 2.5, (z + ez) / 2 + .12]); }
      if (f['orchard.fruit']) for (const [a, b, e] of tips) k.ball(.155, c, { x: a, y: b - .16, z: e + .05, n: 10, snow: .2 });
    }
    return { still: k };
  },

  crows(f) {
    const n = f['crows.n'], k = new Kit(), d = dice(3); if (!n) return { still: k };
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) k.box(1.02, .46, .7, ['#7d7b80', '#8a868a', '#716f76'][(i * 5 + r * 3) % 3], { x: -4.1 + i * 1 + (r % 2) * .3 - .1, y: -.3 + r * .47, z: -1.1, r: .07, snow: r === 3 ? .8 : 0 });
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * Math.min(1.12, 8.2 / n), s = Math.min(1.1, 8.2 / n / .95), a = n * 7 % 2 ? 0 : Math.PI;
      k.base.makeRotationY(a + (d() - .5) * .8).setPosition(x, 1.62, -1.05).multiply(new THREE.Matrix4().makeScale(s, s, s));
      k.limb([[-.24, .14, 0], [-.05, .24, 0], [.12, .36, 0]], t => .07 + .08 * Math.sin(t * 2.4 + .3), '#1b1c26', { n: 10, s: 8, snow: 0 });
      k.ball(.105, '#1b1c26', { x: .19, y: .47, n: 10, snow: 0 }); k.limb([[.27, .47, 0], [.43, .43, 0]], t => .04 * (1 - t * .8), '#3a3a42', { n: 6, s: 3, snow: 0 });
      k.limb([[-.2, .15, 0], [-.46, .06, 0]], t => .06 - .02 * t, '#15161e', { n: 6, s: 2, snow: 0 });
      for (const e of [-1, 1]) k.limb([[0, .12, e * .04], [0, -.04, e * .05]], .014, '#3a3a42', { n: 4, s: 1, snow: 0 });
      k.base.identity();
    }
    return { still: k };
  },
};
return { B, SITE, LEDGES, LENGTH, PAINT };
};
