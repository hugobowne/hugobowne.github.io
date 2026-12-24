/* gen.js: whole schemes grown from a seed, plus the starter blocks */
let nextId = 1;
const mk = o => ({ id: nextId++, x: 0, z: 0, y: 0, rot: 0, nx: 6, nz: 4, nf: 6, lift: 0, on: 0, step: [0, 0, 0, 0], twist: 0, bend: 0, A: 'loggia', B: 'blank', E: 'blank', pat: 0, ov: {}, ox: 0, oz: 0, fin: 0, tone: 0, acc: 5, roof: 0, legs: 0, rail: 0, frame: 0, seed: Math.random(), ...o });
const BLOCKS = [
  ['Slab', () => ({ nx: 14, nz: 4, nf: 10, lift: 1, A: 'loggia', B: 'crate', pat: 1, acc: 0, roof: 1, E: 'spine' })],
  ['Tower', () => ({ nx: 6, nz: 5, nf: 22, A: 'ribbon', B: 'loggia', pat: 2, E: '-', roof: 4 })],
  ['Shaft', () => ({ nx: 1, nz: 2, nf: 14, A: 'slit', B: 'slit', E: 'blank', fin: 1, roof: 0 })],
  ['Podium', () => ({ nx: 12, nz: 8, nf: 1, A: 'hood', B: 'hood', E: '-', roof: 3 })],
  ['Terraces', () => ({ nx: 12, nz: 7, nf: 7, step: [2.1, 0, 0, 0], A: 'loggia', B: 'loggia', acc: 1, roof: 0 })],
  ['Overhang', () => ({ nx: 8, nz: 6, nf: 5, step: [-1.2, -1.2, -1.2, -1.2], A: 'fins', B: 'hood', pat: 4, E: '-', lift: 1, legs: 0, roof: 2 })],
  ['Crescent', () => ({ nx: 18, nz: 3, nf: 6, bend: -.035, A: 'crate', B: 'ribbon', pat: 4, lift: 0, roof: 0 })],
  ['Drum', () => ({ nx: 14, nz: 3, nf: 5, bend: .121, A: 'fins', B: 'fins', roof: 5 })],
  ['Pod', () => ({ nx: 4, nz: 2, nf: 2, A: 'punch', B: 'void', pat: 5, E: 'hood', fin: 2, roof: 3 })]];

const pick = (R, a) => a[R() * a.length | 0];
/* each scheme: a real brutalist way of putting a building together, with the numbers left to chance */
const SCHEMES = {
  estate: ['Estate slab', R => {
    const nx = 14 + (R() * 7 | 0), nf = 9 + (R() * 6 | 0), t = pick(R, [0, 1, 2]); const a = mk({ nx, nz: 4, nf, lift: 1 + (R() * 2 | 0), legs: pick(R, [0, 0, 1, 2]), A: 'loggia', B: pick(R, ['fins', 'crate']), pat: 1, E: 'spine', acc: pick(R, [0, 0, 1, 3]), roof: 1, rail: R() * 3 | 0, tone: t, fin: 0, z: -8 });
    const s = mk({ nx: 2, nz: 2, nf: nf + 3, A: 'slit', B: 'blank', pat: 2, E: 'blank', fin: 1, tone: t, x: nx * 1.8 + 7.2, z: -8 }), b = mk({ nx: 6, nz: 5, nf: 1, A: 'hood', B: 'hood', E: '-', tone: t, fin: 2, roof: 2, x: -nx * 1.8 + 9, z: 22 });
    return { v: [a, s, b], l: [3, 6, 9, 12].filter(f => f < nf).map(f => ({ a: a.id, sa: 1, ta: .5, b: s.id, sb: 3, tb: .5, f })) };
  }],
  twin: ['Tower and shaft', R => {
    const nf = 20 + (R() * 10 | 0), nx = 7 + (R() * 3 | 0), t = pick(R, [0, 2, 4]), a = mk({ nx, nz: 3, nf, A: pick(R, ['loggia', 'crate']), B: 'ribbon', pat: pick(R, [1, 2, 6]), E: 'blank', acc: pick(R, [5, 1, 3]), roof: 0, tone: t, z: -6, rail: R() * 3 | 0 }), s = mk({ nx: 2, nz: 2, nf: nf + 4, A: 'slit', B: 'slit', E: 'blank', fin: 1, tone: t, x: nx * 1.8 + 8.1, z: -6, roof: 0 });
    const c = mk({ nx: 9, nz: 4, nf: 6, A: 'loggia', B: 'loggia', tone: t, x: -nx * 1.8 - 23.4, z: -2, acc: a.acc, E: 'punch', roof: 3 }), p = mk({ nx: 8, nz: 3, nf: 1, A: 'ribbon', B: 'ribbon', E: '-', tone: t, x: 6, z: 18, roof: 2 });
    const l = []; for (let f = 2; f < nf; f += 3) l.push({ a: a.id, sa: 1, ta: .5, b: s.id, sb: 3, tb: .5, f }); return { v: [a, s, c, p], l };
  }],
  terraces: ['Terraces', R => {
    const nf = 7 + (R() * 3 | 0), t = pick(R, [0, 3, 5]), nx = 14 + (R() * 5 | 0), a = mk({ nx, nz: 8, nf, step: [2.4, 0, .6, 0], A: 'loggia', B: 'void', pat: pick(R, [0, 5]), E: 'punch', tone: t, acc: 5, roof: 5, rail: 0, z: -8, frame: 1 }), v = [a];
    const k = 3 + (R() * 2 | 0); for (let i = 0; i < k; i++) v.push(mk({ nx: 1, nz: 2, nf: nf + 3 + (R() * 3 | 0), A: 'blank', B: 'blank', E: 'slit', fin: 1, tone: t, roof: 5, x: lerp(-nx * 1.8 + 3.6, nx * 1.8 - 3.6, i / (k - 1)), z: -26.1 })); v.push(mk({ nx: 5, nz: 4, nf: 2, A: 'hood', B: 'hood', E: '-', tone: t, x: nx * 1.8 + 16, z: 8, roof: 2 })); return { v, l: [] };
  }],
  civic: ['Civic centre', R => {
    const t = pick(R, [0, 1, 2]), p = mk({ nx: 14, nz: 10, nf: 1, A: 'punch', B: 'blank', pat: 5, E: '-', fin: 1, tone: t, roof: 5, z: -4 }), a = mk({ nx: 9, nz: 6, nf: 3 + (R() * 3 | 0), step: [-1.5, -1.5, -1.5, -1.5], A: pick(R, ['fins', 'hood']), B: 'ribbon', pat: 4, E: '-', tone: t, on: p.id, z: -6, x: -1.8, roof: 2 }), s1 = mk({ nx: 2, nz: 2, nf: 9 + (R() * 4 | 0), A: 'blank', B: 'slit', pat: 2, fin: 1, tone: t, on: 0, x: 30.6, z: -16 }), s2 = mk({ nx: 2, nz: 1, nf: s1.nf - 3, A: 'blank', B: 'blank', fin: 1, tone: t, x: 34.2, z: -5, roof: 0 }); return { v: [p, a, s1, s2], l: [{ a: a.id, sa: 1, ta: .5, b: s1.id, sb: 3, tb: .5, f: 1 }] };
  }],
  stack: ['Stacked boxes', R => {
    const t = pick(R, [5, 2, 0]), v = [], cells = new Map(); let lay = []; for (let i = 0; i < 5; i++) lay.push([(i - 2) * 9.9 + (R() < .5 ? 1.8 : 0), (R() * 3 | 0) * 5.4 - 5.4]);
    const mkp = (x, z, on, r) => mk({ nx: 3 + (R() * 2 | 0), nz: 2, nf: R() < .25 ? 1 : 2, x, z, rot: r, on, A: pick(R, ['punch', 'void', 'ribbon', 'punch']), B: pick(R, ['void', 'blank']), pat: 5, E: pick(R, ['punch', 'void', 'hood']), fin: 2, tone: t, roof: pick(R, [3, 3, 5]), acc: 5 });
    let prev = lay.map(([x, z]) => mkp(x, z, 0, R() < .5 ? 0 : Math.PI / 2)); v.push(...prev); for (let L = 0; L < 4; L++) { const nxt = []; for (let i = 0; i < prev.length; i++) { if (R() < .16 + L * .06) continue; const q = prev[i]; nxt.push(mkp(clamp(q.x + pick(R, [-1.8, 0, 1.8]), -30, 30), q.z + pick(R, [-1.8, 0, 1.8]), q.id, q.rot ? 0 : Math.PI / 2)); } v.push(...nxt); prev = nxt; } return { v, l: [] };
  }],
  barbican: ['Towers on a podium', R => {
    const t = pick(R, [2, 0, 3]), p = mk({ nx: 20, nz: 11, nf: 1, A: 'ribbon', B: 'fins', pat: 2, E: '-', tone: t, roof: 3, fin: 1, z: -4 }), v = [p], n = 2 + (R() * 2 | 0); for (let i = 0; i < n; i++) v.push(mk({ nx: 5, nz: 5, nf: 17 + (R() * 14 | 0), A: 'loggia', B: 'loggia', E: '-', rail: 0, on: p.id, x: lerp(-24, 24, n > 1 ? i / (n - 1) : .5), z: -9 + (i & 1) * 7.2, rot: i & 1 ? Math.PI / 4 : 0, roof: 4, tone: t, fin: 1, acc: 5, frame: 1 })); v.push(mk({ nx: 12, nz: 3, nf: 5, A: 'loggia', B: 'loggia', E: 'blank', lift: 1, legs: 3, tone: t, x: 0, z: 29, roof: 3, fin: 1, frame: 1 })); return { v, l: [] };
  }],
  crescent: ['Crescent', R => {
    const nx = 20 + (R() * 5 | 0), k = -(2.0 + R() * .9) / (nx * BAY), t = pick(R, [0, 1, 5]), a = mk({ nx, nz: 3, nf: 6 + (R() * 3 | 0), bend: k, A: pick(R, ['loggia', 'crate']), B: 'ribbon', pat: 4, acc: pick(R, [5, 2, 0]), tone: t, z: -22, roof: 0, E: 'punch' }), b = mk({ nx: 12, nz: 3, nf: 3, bend: .1396, A: 'fins', B: 'fins', E: 'blank', tone: t, x: 0, z: 20, lift: 1, legs: 1, roof: 5 }); return { v: [a, b], l: [] };
  }],
  twisted: ['Twisted tower', R => {
    const t = pick(R, [1, 0, 5]), nf = 22 + (R() * 10 | 0), p = mk({ nx: 13, nz: 9, nf: 1, A: 'hood', B: 'hood', E: '-', tone: t, roof: 3, z: -2 }), a = mk({ nx: 6, nz: 6, nf, twist: pick(R, [60, 75, 90, 110]), A: pick(R, ['crate', 'ribbon', 'loggia']), B: 'crate', E: '-', tone: t, on: p.id, z: -4, x: -3.6, roof: 5 }), b = mk({ nx: 8, nz: 3, nf: 6, A: 'crate', B: 'ribbon', pat: 1, tone: t, x: 41.4, z: -4, roof: 0 }); return { v: [p, a, b], l: [] };
  }],
  hung: ['Cantilever', R => {
    const t = pick(R, [0, 2, 4]), nf = 5 + (R() * 4 | 0), a = mk({ nx: 2, nz: 3, nf, A: 'slit', B: 'blank', pat: 2, fin: 1, tone: t, x: -14.4, z: -4, roof: 5 }), b = mk({ nx: 2, nz: 3, nf, A: 'slit', B: 'blank', pat: 2, fin: 1, tone: t, x: 14.4, z: -4, roof: 5 }), c = mk({ nx: 17, nz: 5, nf: 3 + (R() * 3 | 0), A: pick(R, ['fins', 'hood', 'ribbon']), B: 'void', pat: 5, E: 'void', tone: t, on: a.id, z: -4, roof: 1 }), d = mk({ nx: 10, nz: 6, nf: 1, A: 'ribbon', B: 'ribbon', E: '-', tone: t, z: 21, x: -12, roof: 2 }); return { v: [a, b, c, d], l: [] };
  }]
};
