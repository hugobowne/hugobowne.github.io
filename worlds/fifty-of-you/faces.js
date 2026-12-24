// The faces. Forty-four different people and you: the shape of each head, a skin painted for it, lids that close over
// real eyes, a mouth that opens, and hair in locks. figures.js puts these heads on bodies.
(function (root) {
(root.PARTS = root.PARTS || []).push('(' + arguments.callee.toString() + ')(self);');   // near.js hands this same code to a worker
const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const g1 = (x, s) => Math.exp(-(x * x) / (2 * s * s));
const g2 = (x, y, sx, sy) => Math.exp(-(x * x) / (2 * sx * sx) - (y * y) / (2 * sy * sy));
const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const SKINHEX = ['#edc3a6', '#e3b38d', '#cd9d78', '#b38059', '#976545', '#724634', '#4f3127'], SKINS = SKINHEX.map(hex);
const HEAD = 2, JAW = 3, LIDS = 4, EYEL = 13, EYER = 14, BROW = 15, SMILE = 16, CHEST = 1;

// Each number runs roughly from -1 to 1 and pushes one feature away from the average.
// L length of face  W width  J jaw width  C chin forward  K cheekbones  H cheeks hollow(-)/full(+)
// G eyes apart  E eye size  O eyes open  T outer corners up  B brows high  BT brow thickness  BA brows worried(+)/stern(-)
// NL nose length  NW nose width  NB bump on the bridge  MW mouth width  U upper lip  LO lower lip  S smile
const FACES = {
  You:     { L: .5, W: -.3, J: -.2, C: .1, K: .7, H: -.3, G: .75, E: .5, O: .30, T: .25, B: -.3, BT: .5, BA: 0, NL: .1, NW: -.3, NB: .1, MW: .55, U: -.2, LO: .5, S: .42, iris: '#8ea89d', mole: [.0365, -.0265], mole2: [-.012, -.083] },
  Tomas:   { L: .6, W: -.2, J: .3, C: .5, K: 0, H: -.6, G: -.3, E: -.3, O: -.2, T: -.6, B: 0, BT: .2, BA: .9, NL: .8, NW: 0, NB: 1.1, MW: 0, U: -.6, LO: -.2, S: -.45, iris: '#6f8796', bags: .8, frown: .7 },
  Ines:    { L: .2, W: -.1, J: -.2, C: 0, K: .5, H: -.2, G: .2, E: .3, O: -.55, T: -.2, B: .2, BT: .5, BA: .7, NL: .1, NW: .2, NB: .2, MW: .2, U: .4, LO: .4, S: -.15, bags: 1, iris: '#3b2415' },
  Wen:     { L: -.2, W: .2, J: -.1, C: -.2, K: .8, H: -.7, G: .1, E: -.6, O: -.7, T: .1, B: .5, BT: .3, BA: .6, NL: -.1, NW: .4, NB: -.6, MW: .2, U: -.5, LO: -.1, S: .4, iris: '#2e1d12', spots: 1 },
  Dee:     { L: -.1, W: .1, J: 0, C: .2, K: .6, H: .2, G: .1, E: .5, O: .4, T: .5, B: .4, BT: .1, BA: -.2, NL: -.2, NW: .7, NB: -.4, MW: .5, U: .8, LO: .9, S: -.1, iris: '#2a170d' },
  Marcus:  { L: .4, W: -.4, J: -.1, C: -.1, K: .1, H: -.4, G: -.5, E: .2, O: .5, T: 0, B: .6, BT: .5, BA: .5, NL: .4, NW: .5, NB: .3, MW: -.2, U: .3, LO: .5, S: -.1, iris: '#3a2214', bags: .5 },
  Oksana:  { L: .8, W: -.6, J: -.6, C: .1, K: 1, H: -.7, G: .5, E: .4, O: .1, T: .5, B: .5, BT: -.5, BA: .2, NL: .6, NW: -.6, NB: .7, MW: -.4, U: -.1, LO: .2, S: -.2, iris: '#54788c', freckles: 1 },
  Grant:   { L: -.1, W: .8, J: .9, C: .3, K: -.2, H: 1, G: -.3, E: -.5, O: -.2, T: -.3, B: -.6, BT: .6, BA: -1, NL: .2, NW: .7, NB: .2, MW: .3, U: -.8, LO: -.4, S: -.7, iris: '#55707f', frown: 1 },
  Priya:   { L: .1, W: 0, J: -.3, C: -.1, K: .3, H: .4, G: 0, E: .5, O: .2, T: .3, B: .1, BT: .8, BA: .3, NL: .5, NW: .1, NB: .6, MW: 0, U: .3, LO: .6, S: .1, iris: '#2d1a0e', mole: [-.03, -.046] },
  Abel:    { L: 0, W: .5, J: .5, C: .3, K: .5, H: .4, G: .2, E: 0, O: -.2, T: -.4, B: .3, BT: .3, BA: .5, NL: .1, NW: 1, NB: -.2, MW: .5, U: .5, LO: .7, S: .5, iris: '#2a180e' },
  Hana:    { L: -.4, W: .2, J: -.4, C: -.4, K: .3, H: .7, G: .3, E: .2, O: .1, T: .5, B: .6, BT: 0, BA: .8, NL: -.6, NW: -.1, NB: -.8, MW: -.6, U: .4, LO: .3, S: -.05, iris: '#2b1b12' },
  Rolf:    { L: .7, W: .1, J: .7, C: .9, K: .4, H: -.5, G: -.1, E: -.3, O: -.3, T: -.5, B: -.2, BT: .3, BA: 0, NL: .4, NW: 0, NB: .5, MW: .3, U: -.7, LO: -.3, S: .15, iris: '#5f8aa5' },
  Bea:     { L: -.5, W: .3, J: 0, C: .2, K: .5, H: .6, G: 0, E: .3, O: .1, T: -.4, B: .7, BT: -.7, BA: .1, NL: .1, NW: .4, NB: .3, MW: .4, U: -.4, LO: -.1, S: .85, iris: '#5d86a8', spots: .7, lipstick: '#b4384e' },
  Lucia:   { L: .3, W: -.2, J: .2, C: .4, K: .6, H: -.3, G: -.1, E: .3, O: 0, T: .3, B: -.2, BT: .7, BA: -.6, NL: .6, NW: -.1, NB: 1, MW: .4, U: .2, LO: .5, S: -.3, iris: '#5a4a26', frown: .4 },
  Sefa:    { L: 0, W: .9, J: 1, C: .4, K: .5, H: .7, G: .5, E: -.1, O: -.2, T: .1, B: -.3, BT: 1, BA: .8, NL: -.1, NW: 1.2, NB: -.3, MW: .7, U: .5, LO: .6, S: .1, iris: '#2b190f' },
  Colette: { L: .4, W: -.3, J: -.1, C: .3, K: 1.1, H: -.6, G: .3, E: .3, O: -.1, T: .7, B: .5, BT: 0, BA: -.5, NL: .1, NW: .4, NB: 0, MW: .3, U: .7, LO: .8, S: -.2, iris: '#23140b', lipstick: '#6d1f2c' },
  Jun:     { L: -.1, W: .1, J: .2, C: -.1, K: .5, H: 0, G: .2, E: -.3, O: -.4, T: .6, B: .1, BT: .4, BA: 0, NL: -.3, NW: .2, NB: -.6, MW: .3, U: .2, LO: .3, S: .7, iris: '#26170e' },
  Noor:    { L: .2, W: -.1, J: -.3, C: .1, K: .3, H: 0, G: -.1, E: .8, O: .1, T: .2, B: -.1, BT: .9, BA: .1, NL: .6, NW: 0, NB: .7, MW: -.1, U: .3, LO: .4, S: -.2, iris: '#4d3a1c', bags: .9 },
  Pat:     { L: -.3, W: .5, J: .4, C: .2, K: .2, H: .8, G: -.1, E: -.3, O: -.4, T: -.5, B: .2, BT: -.4, BA: .5, NL: -.1, NW: .5, NB: .1, MW: .3, U: -.6, LO: -.1, S: .4, iris: '#6c8a78', bags: .8, freckles: .5 },
  Viktor:  { L: .5, W: .1, J: .1, C: .6, K: .1, H: -.4, G: -.7, E: -.4, O: .3, T: -.1, B: -.5, BT: .5, BA: -1.2, NL: .9, NW: .2, NB: .9, MW: -.3, U: -.8, LO: 0, S: -.6, iris: '#74807a', frown: 1.2 },
  Amara:   { L: -.1, W: 0, J: -.2, C: 0, K: .5, H: .4, G: .3, E: .7, O: .1, T: .3, B: .4, BT: .1, BA: .7, NL: -.3, NW: .7, NB: -.4, MW: .3, U: .9, LO: 1, S: 0, iris: '#22130a', bags: .8 },
  Eli:     { L: .7, W: -.5, J: -.2, C: -.2, K: -.1, H: -.6, G: -.1, E: .2, O: .1, T: -.5, B: .5, BT: .6, BA: .9, NL: .7, NW: -.1, NB: .6, MW: 0, U: -.2, LO: .3, S: .1, iris: '#6b7a45' },
  Petra:   { L: .3, W: .1, J: .5, C: .4, K: .7, H: -.2, G: .2, E: -.1, O: 0, T: 0, B: -.1, BT: -.3, BA: -.3, NL: .1, NW: -.2, NB: .2, MW: .7, U: -.4, LO: 0, S: .5, iris: '#5b93a8', freckles: .8 },
  Samir:   { L: .1, W: .3, J: .3, C: 0, K: .1, H: .3, G: -.2, E: .1, O: -.4, T: -.7, B: .3, BT: .8, BA: 1, NL: .7, NW: .6, NB: .8, MW: .1, U: -.2, LO: .3, S: .15, iris: '#3b2514', bags: 1 },
  Ffion:   { L: -.2, W: .1, J: -.1, C: .2, K: .4, H: .5, G: .1, E: .6, O: .8, T: 0, B: .8, BT: -.3, BA: .8, NL: -.4, NW: 0, NB: -.5, MW: .6, U: .1, LO: .4, S: .1, iris: '#5f9a78', freckles: .7, lipstick: '#c0473c' },
  Otto:    { L: .5, W: -.3, J: -.2, C: .4, K: .4, H: -1, G: -.2, E: -.2, O: -.3, T: -.8, B: .3, BT: .6, BA: 1.2, NL: 1, NW: .3, NB: .8, MW: 0, U: -.9, LO: -.4, S: -.15, iris: '#6a92ad', spots: 1, bags: .8 },
  Kezia:   { L: -.5, W: .1, J: -.4, C: -.4, K: .2, H: .7, G: .4, E: .8, O: .6, T: .3, B: .5, BT: .3, BA: .7, NL: -.5, NW: .5, NB: -.6, MW: .1, U: .6, LO: .7, S: -.2, iris: '#3a2413' },
  Bruno:   { L: .1, W: .4, J: .8, C: .6, K: .2, H: .2, G: -.2, E: -.1, O: -.4, T: -.3, B: -.5, BT: 1.2, BA: .2, NL: .5, NW: .7, NB: 1.1, MW: .5, U: 0, LO: .6, S: -.35, iris: '#3a2616', bags: .6 },
  Lin:     { L: .2, W: -.2, J: -.3, C: .1, K: .7, H: -.4, G: .1, E: -.2, O: -.5, T: .4, B: .1, BT: -.4, BA: .2, NL: 0, NW: -.2, NB: -.3, MW: -.2, U: -.1, LO: .1, S: -.25, iris: '#2a1a10', bags: .8 },
  Dov:     { L: 0, W: .1, J: 0, C: -.1, K: .2, H: .3, G: -.4, E: .4, O: .4, T: -.6, B: .9, BT: .9, BA: 1, NL: 1.1, NW: .6, NB: .5, MW: .9, U: -.2, LO: .6, S: .6, iris: '#4c5f6d' },
  Ruth:    { L: .1, W: .5, J: .5, C: .3, K: .6, H: .4, G: .1, E: -.4, O: -.5, T: -.2, B: 0, BT: -.2, BA: .1, NL: .2, NW: .3, NB: .3, MW: .2, U: -.8, LO: -.3, S: .3, iris: '#6f96a4', spots: .6, freckles: .4 },
  Nils:    { L: 1, W: -.5, J: .1, C: .3, K: .2, H: -.6, G: 0, E: 0, O: -.3, T: -.2, B: .1, BT: 0, BA: .3, NL: .7, NW: -.4, NB: .4, MW: .1, U: -.3, LO: .1, S: -.2, iris: '#6fa0bb', bags: 1 },
  Mei:     { L: -.6, W: .4, J: 0, C: 0, K: .8, H: .1, G: .3, E: -.6, O: -.7, T: .2, B: .5, BT: -.6, BA: .4, NL: -.3, NW: .4, NB: -.8, MW: .1, U: -.5, LO: -.1, S: .75, iris: '#23170f', spots: .8 },
  Joss:    { L: .2, W: 0, J: .2, C: 0, K: .1, H: -.2, G: .5, E: .2, O: .1, T: -.4, B: .4, BT: .3, BA: .9, NL: 0, NW: .1, NB: -.1, MW: .1, U: .1, LO: .4, S: .05, iris: '#7a8f6a', freckles: .5 },
  Caro:    { L: 0, W: -.2, J: -.3, C: 0, K: .4, H: .1, G: .2, E: .5, O: 0, T: -.1, B: .2, BT: .3, BA: .6, NL: .1, NW: -.2, NB: 0, MW: .3, U: .2, LO: .5, S: .4, iris: '#6b5a2a', mole: [.012, -.052] },
  Idris:   { L: .3, W: .3, J: .4, C: .4, K: .6, H: 0, G: .1, E: .1, O: -.1, T: 0, B: .4, BT: .4, BA: .3, NL: .2, NW: .9, NB: 0, MW: .6, U: .4, LO: .7, S: .45, iris: '#24150c' },
  Greta:   { L: .5, W: -.5, J: -.4, C: .3, K: .6, H: -.5, G: 0, E: .2, O: .2, T: .4, B: 0, BT: -.4, BA: -.6, NL: .2, NW: -.6, NB: .1, MW: -.3, U: -.3, LO: 0, S: -.4, iris: '#87a5b5', lipstick: '#a8525a' },
  Tobi:    { L: .2, W: .2, J: .5, C: .2, K: .5, H: 0, G: .2, E: .3, O: -.1, T: .1, B: .2, BT: .4, BA: .5, NL: 0, NW: .8, NB: -.2, MW: .2, U: .6, LO: .8, S: .1, iris: '#21130a' },
  Salome:  { L: 0, W: .2, J: 0, C: .1, K: .4, H: .6, G: .1, E: .5, O: .1, T: .3, B: .3, BT: .6, BA: .4, NL: .2, NW: .4, NB: .3, MW: .4, U: .5, LO: .7, S: .3, iris: '#33200f' },
  Henk:    { L: .1, W: .8, J: .8, C: .5, K: .4, H: .5, G: 0, E: -.5, O: -.5, T: -.5, B: -.3, BT: .7, BA: .5, NL: .3, NW: .9, NB: .3, MW: .2, U: -.4, LO: .1, S: .25, iris: '#7fa8bd', bags: .7 },
  Rosalind:{ L: .4, W: -.4, J: 0, C: .5, K: 1, H: -.8, G: .1, E: .1, O: 0, T: .3, B: .4, BT: -.5, BA: -.2, NL: .4, NW: -.3, NB: .5, MW: .3, U: -.5, LO: -.1, S: .1, iris: '#4f7684', spots: .3, lipstick: '#99434a' },
  Anton:   { L: .3, W: -.1, J: .2, C: .2, K: .2, H: -.3, G: .1, E: .5, O: .4, T: -.4, B: .6, BT: .8, BA: 1.1, NL: .5, NW: .1, NB: .6, MW: .1, U: .1, LO: .5, S: .15, iris: '#4a3019' },
  Yusuf:   { L: .2, W: 0, J: 0, C: .2, K: .7, H: -.8, G: -.1, E: -.1, O: -.3, T: -.5, B: .6, BT: .5, BA: .5, NL: .7, NW: .5, NB: .7, MW: .4, U: -.4, LO: 0, S: .8, iris: '#4a3320', spots: .8 },
  Cass:    { L: 0, W: .5, J: .4, C: .2, K: .5, H: .6, G: .1, E: .2, O: .2, T: .2, B: .2, BT: .3, BA: -.2, NL: -.1, NW: .7, NB: -.1, MW: .7, U: .6, LO: .8, S: .4, iris: '#2b190e', freckles: .6 },
  Theo:    { L: -.8, W: .3, J: -.2, C: -.5, K: 0, H: .9, G: .3, E: .5, O: .3, T: 0, B: .6, BT: -.5, BA: .8, NL: -1, NW: 0, NB: -.8, MW: -.3, U: .1, LO: .3, S: -.1, iris: '#7a8a55', freckles: 1.1 },
  kid:     { L: -.8, W: .3, J: -.2, C: -.5, K: 0, H: .9, G: .3, E: .7, O: .4, T: .2, B: .5, BT: -.3, BA: .3, NL: -1, NW: .6, NB: -.8, MW: -.2, U: .6, LO: .7, S: .5, iris: '#2a170d' }
};
const DEF = { L: 0, W: 0, J: 0, C: 0, K: 0, H: 0, G: 0, E: 0, O: 0, T: 0, B: 0, BT: 0, BA: 0, NL: 0, NW: 0, NB: 0, MW: 0, U: 0, LO: 0, S: 0, iris: '#3c2414', bags: 0, frown: 0, freckles: 0, spots: 0 };
const faceOf = s => s._f || (s._f = { ...DEF, ...(FACES[s.name] || {}) });
const isKid = s => !!(s.child || s.kidface);

const HY = 1.588, YTOP = .15, SPAN = .24;               // the painted skin covers 20 x 24 cm, from HY - .15 up
// where everything on the face sits
function plan(s) {
  if (s._p) return s._p; const k = faceOf(s), f = s.female ? 1 : 0, kid = isKid(s) ? 1 : 0, tired = s.tired ? 1 : 0;
  const p = { ex: .0318 + .0026 * k.G + kid * .0008, ey: .001 - kid * .008, hw: .0150 * (1 + .12 * k.E) * (kid ? 1.05 : 1), er: .0121 * (kid ? 1.04 : 1), tilt: .0020 * k.T };
  p.up = (.0045 + .0010 * k.O + .0008 * k.E + kid * .0010) - tired * .0007 - s.age * .0005; p.lo = .0056 + .0005 * k.O + .0004 * k.E; p.lr = p.er * 1.075;
  p.ny = -.0345 - .0048 * k.NL - kid * .0005; p.base = p.ny - .0085; p.my = p.base - .0205 - .0012 * k.L + kid * .004; p.mw = .0240 * (1 + .15 * k.MW) * (f ? .95 : 1.02) * (kid ? .82 : 1);
  p.by = p.ey + .0205 + .0028 * k.B - (f ? 0 : .0010); p.smile = .0050 * k.S + .0006; p.hu = .0072 * (1 + .34 * k.U) * (f ? 1.08 : 1); p.hl = .0092 * (1 + .30 * k.LO);
  s._p = p; const F = skull(s, true), z = under(F, p.ex, p.ey)[2]; p.cz = z + .0058 - p.lr; return p;
}
function skull(s, whole) {                              // whole: without the hollows behind the lids and the lips
  const k = faceOf(s), p = s._p || plan(s), f = s.female ? 1 : 0, age = s.age, kid = isKid(s) ? 1 : 0, big = s.w - 1, ns = .80 + (s.nose || 1) * .18, jawW = (f ? .71 : .82) + k.J * .085 + big * .22 + kid * .06;
  const W = (.0755 + .0032 * k.W + big * .010) * (kid ? 1.03 : 1), D = .096, Ht = .114, nw = 1 + .24 * k.NW, full = k.H + big * 1.2 + kid * .5;
  return (th, ph) => {
    const X = Math.sin(ph) * Math.sin(th), Y = Math.cos(ph), Z = Math.sin(ph) * Math.cos(th), round = 1 + .13 * sm(.15, .75, Y);
    let x = X * W * round, y = Y * (Y > 0 ? Ht * .97 : Ht * (1 + .045 * k.L)), z = Z * D * round; const low = sm(.08, -.95, Y), fr = sm(-.12, .5, Z);
    x *= 1 - low * (1 - jawW) * 1.02 - .030 * sm(-.1, .3, Y) * sm(.75, .3, Y) * fr; z *= 1 - low * (.06 + .30 * (1 - fr)); z += low * .009;
    if (Z < 0) z *= 1 + .09 * sm(-.45, .4, Y);
    if (Z > 0) {
      const ax = Math.abs(x), g = (cx, cy, sx, sy) => g2(x - cx, y - cy, sx, sy) * fr, two = (cx, cy, sx, sy) => g2(ax - cx, y - cy, sx, sy) * fr;
      z *= 1 - .085 * fr; z += g(0, .052, .045, .022) * .003;                     // flatter in front, a rounder forehead
      z += two(.020, p.by - .001, .020, .0070) * (f ? .0024 : .0056) * (1 - .5 * kid) - g(0, p.by - .004, .007, .008) * .0015;   // brow
      z -= two(p.ex, p.ey + .002, .0165, .0125) * .0098 + two(.0165, p.ey + .001, .0060, .0090) * .0052;                       // sockets, deepest beside the nose
      z += two(.046 + .001 * k.W, -.021, .015, .012) * (.0050 + .0042 * k.K + .003 * Math.max(0, full));                        // cheekbones
      z += two(.041, -.050, .017, .018) * (.0040 * full - .0008); x += Math.sign(x) * two(.052, -.046, .02, .022) * .0042 * full;
      // nose: a ridge that widens and rises to its tip, then turns under
      const t = (p.ey + .012 - y) / (p.ey + .012 - p.ny), tt = Math.max(0, Math.min(1.15, t)), wid = (.0043 + .0024 * tt) * (.7 + .3 * nw), rise = (.0068 + .0155 * Math.pow(tt, 1.3) * ns - kid * .004 * tt + .0030 * k.NB * g1(tt - .36, .17)) * sm(-.18, .22, t) * sm(p.base - .0012, p.ny + .0010, y);
      z += Math.exp(-Math.pow(Math.abs(x) / (wid * 1.65), 2.3)) * rise * fr; z += g(0, p.ny + .0004, .0062 * (.75 + .25 * nw), .0056) * .0050 * ns; z += two(.0118 * nw, p.base + .0062, .0043 * (.6 + .4 * nw), .0048) * .0098;
      z -= two(.0185 * (.6 + .4 * nw), p.base + .0055, .0030, .0060) * .0016;
      // round the mouth
      const my = p.my; z += g(0, my - .002, .027, .019) * .0056 + g(0, my + .0048, .0185, .0046) * .0030 + g(0, my - .0062, .0165, .0050) * .0036; z -= g(0, my + .0125, .0026, .0050) * .0014;
      z -= g(0, my - .0165, .018, .0042) * .0036; z += g(0, my - .0320, .0165, .0110) * (.0066 + .0036 * k.C) + two(.011, my - .034, .008, .009) * (f ? 0 : .0012);
      z -= two(p.mw + .0030, my + p.smile, .0045, .0055) * .0022;
      const fold = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, u = Math.max(0, Math.min(1, ((ax - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy))), d = Math.hypot(ax - x0 - dx * u, y - y0 - dy * u); return g1(d, w) * (.5 + .5 * Math.sin(Math.PI * Math.min(1, u + .25))) * fr; };
      z -= fold(.0175, p.base + .004, p.mw + .0075, my + .001, .0021) * (.0009 + .0030 * age + Math.max(0, k.S) * .0010) * (1 - kid);
      if (age > .45) { const a = age - .3; z -= (g1(y - .050, .0011) + g1(y - .0585, .0011) * .8 + g1(y - .0670, .0011) * .6) * sm(.046, .020, ax) * .0011 * a * fr; z -= fold(p.mw + .004, my - .004, p.mw + .006, my - .024, .0022) * .0026 * a; x *= 1 + sm(-.03, -.075, y) * sm(-.112, -.08, y) * .07 * a; z -= two(.040, -.052, .010, .012) * .0030 * a * (full > .2 ? 0 : 1); }
      z -= two(p.ex + .001, p.ey - .0165, .0120, .0018) * .0014 * (k.bags + age * .6); z += two(p.ex, p.ey - .0125, .0110, .0030) * .0013 * (k.bags + age * .5);
      if (k.frown) z -= two(.0048, p.by + .002, .0010, .0058) * .0016 * k.frown;
      if (!whole) { const r = Math.hypot((ax - p.ex) / (p.hw * .90), (y - p.ey) / .0080); z -= .0105 * sm(1.02, .62, r); const m = Math.hypot(x / (p.mw * .90), (y - my) / .0042); z -= .0080 * sm(1.05, .5, m); }
    }
    return [x, y + HY, z];
  };
}
function under(F, x, y) {                               // the point of the face straight behind (x, y)
  let th = Math.asin(Math.max(-.95, Math.min(.95, x / .074))), ph = Math.acos(Math.max(-.95, Math.min(.95, y / .112)));
  let p = F(th, ph); for (let k = 0; k < 12; k++) { const ex = x - p[0], ey = y - (p[1] - HY); if (ex * ex + ey * ey < 4e-9) break; th += ex / .078 * .95; ph -= ey / .108 * .95; p = F(th, ph); } return p;
}
const lidEdge = (p, up, t) => { const a = Math.min(1, Math.abs(t)), peak = up ? 1 - Math.pow(Math.abs(Math.min(1, Math.max(-1, t + .10))), 2.3) : 1 - Math.pow(Math.abs(Math.min(1, Math.max(-1, t - .14))), 2.4), c = 1 - Math.pow(a, 6); return p.ey + p.tilt * t + (up ? p.up : -p.lo) * Math.pow(Math.max(0, Math.min(peak, 1)), .80) * c; };
const crease = (s, p, x) => { const t = Math.min(1.1, Math.abs(x) / p.mw); return p.my + p.smile * t * t - .0008 * g1(t, .16) + .0005 * g1(t - .42, .16); };

// ------------------------------------------------------------------ skin, painted: what a camera would see, minus the light
function paintFace(s, size = 1024) {
  const c = typeof document === 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), k = faceOf(s), p = plan(s), f = s.female ? 1 : 0, kid = isKid(s) ? 1 : 0, age = s.age, tone = s.skin, deep = tone > 3, U = x => (x / .2 + .5) * size, V = y => (1 - (y + YTOP) / SPAN) * size, M = size / .2, MV = size / SPAN;
  let seed = (s.id || 0) * 7919 + (s.name || '').length * 31 + 17; const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rgb = (h, a = 1) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }, base = SKINHEX[tone];
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const glow = (x, y, rx, ry, col, a) => { g.save(); g.translate(U(x), V(y)); g.scale(rx * M, ry * MV); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, rgb(col, a)); r.addColorStop(.45, rgb(col, a * .62)); r.addColorStop(1, rgb(col, 0)); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); }, both = (x, ...a) => { glow(x, ...a); glow(-x, ...a); };
  const red = deep ? '#7a2a1c' : '#d2553f', shade = deep ? '#1d0d0a' : tone > 1 ? '#6a3a26' : '#a4664e', cool = deep ? '#2a1c1c' : '#8f8a86', light = deep ? '#c08a68' : '#fff0dc', flush = s.flush || 0;
  glow(0, .062, .07, .035, light, .16); both(.030, -.020, .020, .012, light, .10); glow(0, -.005, .007, .030, light, .22);
  both(.044, -.026, .026, .021, red, .24 + flush * .24 + kid * .08); glow(0, p.ny, .017, .012, red, .26 + flush * .30); both(.074, -.004, .016, .032, red, .28); glow(0, p.my - .031, .018, .012, red, .14);
  both(.050, p.my - .012, .034, .040, shade, .12); both(.069, .040, .022, .034, shade, .14); glow(0, p.my - .017, .017, .006, shade, .30);
  both(p.ex - .001, p.ey + .010, .020, .0095, shade, .30 + (s.tired ? .10 : 0)); both(.0150, p.ey + .002, .0075, .012, shade, .32); both(p.ex, p.ey - .0125, .017, .0080, deep ? '#1a0d10' : '#8a5a6a', .16 + .30 * k.bags + (s.tired ? .10 : 0)); both(.0150 * (1 + .15 * k.NW), p.base + .003, .0060, .010, shade, .34);
  if (!f && !kid) both(.040, p.my - .014, .040, .030, cool, tone < 3 ? .16 : .10), glow(0, p.my + .012, .024, .008, cool, .10);
  for (let i = 0; i < 1500; i++) { const x = (R() - .5) * .17, y = -.12 + R() * .20, r = (.0008 + R() * .0042) * M; g.fillStyle = rgb([red, light, shade, '#c8a24a', red][i % 5], .022 + R() * .030); g.beginPath(); g.ellipse(U(x), V(y), r, r * (.6 + R() * .7), R() * 3, 0, 7); g.fill(); }   // skin is never one colour
  for (let i = 0; i < 9000; i++) { const x = (R() - .5) * .15, y = -.115 + R() * .19; g.fillStyle = rgb(i & 1 ? shade : light, .05 + R() * .07); g.fillRect(U(x), V(y), size / 760, size / 760); }
  for (let i = 0; i < 150 * k.freckles; i++) { const q = R() < .5 ? -1 : 1, x = q * Math.pow(R(), .8) * .055, y = -.016 + (R() + R() - 1) * .026; g.fillStyle = rgb(deep ? '#2a130c' : '#a55a34', .22 + R() * .34); g.beginPath(); g.ellipse(U(x), V(y), (.0004 + R() * .0006) * M, (.0004 + R() * .0005) * M, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 26 * k.spots; i++) { const x = (R() - .5) * .13, y = R() < .6 ? .035 + R() * .04 : -.06 + R() * .05; g.fillStyle = rgb(deep ? '#23100a' : '#96653f', .14 + R() * .18); g.beginPath(); g.ellipse(U(x), V(y), (.0008 + R() * .0018) * M, (.0007 + R() * .0014) * M, R() * 3, 0, 7); g.fill(); }
  // lines: a dark stroke with a light one beneath it
  const line = (pts, w, a, col = shade) => { if (a < .02) return; for (const [dy, cc, aa] of [[.0007, light, a * .35], [0, col, a]]) { for (let q = 0; q < pts.length - 1; q++) { const t = (q + .5) / (pts.length - 1), e = Math.sin(Math.PI * Math.min(1, Math.max(.05, t))); g.strokeStyle = rgb(cc, aa * e); g.lineWidth = w * M * (.4 + .6 * e); g.lineCap = 'round'; g.beginPath(); g.moveTo(U(pts[q][0]), V(pts[q][1] - dy)); g.lineTo(U(pts[q + 1][0]), V(pts[q + 1][1] - dy)); g.stroke(); } } }, curve = (a, b, c2, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c2[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c2[1]]; }), pair = (a, b, c2, w, al, col) => { for (const q of [-1, 1]) line(curve([a[0] * q, a[1]], [b[0] * q, b[1]], [c2[0] * q, c2[1]]), w, al * (.85 + R() * .3), col); };
  const old = Math.max(0, age - .30);
  if (!kid) { for (let i = 0; i < 4; i++) line(curve([-.036 - R() * .006, .048 + i * .0082 + R() * .002], [0, .046 + i * .0082 + R() * .004 + Math.max(0, k.BA) * .003], [.036 + R() * .006, .048 + i * .0082 + R() * .002], 22), .0008, .40 * old + (k.BA > .7 ? .10 : 0) - i * .04);
    for (let i = 0; i < 4; i++) pair([p.ex + p.hw + .002, p.ey - .002 + i * .001], [p.ex + p.hw + .008, p.ey + .001 + (i - 1) * .004], [p.ex + p.hw + .015, p.ey + .004 + (i - 1.5) * .007], .0006, .52 * old + Math.max(0, k.S) * .10);
    pair([.0165, p.base + .006], [.0260, p.base - .004], [p.mw + .0078, p.my + .000], .0012, .10 + .42 * old + Math.max(0, k.S) * .16); pair([p.mw + .003, p.my - .004], [p.mw + .006, p.my - .012], [p.mw + .0055, p.my - .022], .0010, .40 * old);
    pair([p.ex - p.hw, p.ey - .008], [p.ex - .002, p.ey - .0185], [p.ex + p.hw * .8, p.ey - .0125], .0009, .16 + .26 * k.bags + .32 * old); for (const q of [-1, 1]) line(curve([q * .0045, p.by - .004], [q * .0056, p.by + .003], [q * .0040, p.by + .010]), .0010, .50 * k.frown + .16 * old); }
  // nostrils
  for (const q of [-1, 1]) { const nx = q * .0070 * (.7 + .3 * (1 + .24 * k.NW)); g.save(); g.translate(U(nx), V(p.base + .0022)); g.rotate(q * -.45); g.shadowColor = rgb(shade, .8); g.shadowBlur = size / 220; g.fillStyle = rgb(deep ? '#0c0403' : '#43190f', .80); g.beginPath(); g.ellipse(0, 0, .0030 * M, .0012 * M, 0, 0, 7); g.fill(); g.restore(); line(curve([q * .0165 * (.7 + .3 * (1 + .24 * k.NW)), p.base + .0105], [q * .0190 * (.7 + .3 * (1 + .24 * k.NW)), p.base + .004], [q * .0145, p.base + .0005]), .0010, .42); }
  // lips
  const lipC = k.lipstick || (deep ? '#6d3430' : ['#c06a62', '#b8655a', '#a9594e', '#974d43'][tone]), low = k.lipstick || (deep ? '#8e4a44' : ['#cf7a70', '#c67568', '#b9695c', '#a65c50'][tone]);
  const lipPath = up => { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 20 - 1, x = t * p.mw; g.lineTo(U(x), V(crease(s, p, x) + (up ? .0004 : -.0004) * 0)); } for (let i = 40; i >= 0; i--) { const t = i / 20 - 1, x = t * p.mw; g.lineTo(U(x), V(lipLine(p, up, t) + crease(s, p, x))); } g.closePath(); };
  g.save(); g.shadowColor = rgb(lipC, .9); g.shadowBlur = size / (k.lipstick ? 420 : 170); g.globalAlpha = k.lipstick ? .95 : f ? .82 : .62; g.fillStyle = lipC; lipPath(1); g.fill(); g.fillStyle = low; lipPath(0); g.fill(); g.restore();
  g.save(); lipPath(1); g.clip(); glow(0, p.my, .03, .004, '#2a0a08', .35); g.restore(); g.save(); lipPath(0); g.clip(); glow(0, p.my - .0045, .014, .0030, light, .20); g.restore();
  for (let i = 0; i < 70; i++) { const t = (R() - .5) * 1.8, x = t * p.mw, up = i & 1, y = crease(s, p, x), h = lipLine(p, up, t); g.strokeStyle = rgb(i % 3 ? '#4a1512' : light, .10 + R() * .12); g.lineWidth = size / 900; g.beginPath(); g.moveTo(U(x), V(y)); g.lineTo(U(x * (1 + .05 * R())), V(y + h * (.4 + R() * .5))); g.stroke(); }
  g.strokeStyle = rgb('#2b0908', .85); g.lineWidth = .0010 * M; g.beginPath(); for (let i = 0; i <= 40; i++) { const x = (i / 20 - 1) * p.mw * 1.02; g.lineTo(U(x), V(crease(s, p, x))); } g.stroke(); both(p.mw + .001, p.my + p.smile, .0032, .0030, '#3a120e', .45);
  // round the eyes: lash line, crease
  for (const q of [-1, 1]) { for (const up of [1, 0]) { g.strokeStyle = rgb('#170a08', up ? .92 : .34 + f * .12); g.lineWidth = (up ? .0013 + f * .0005 : .0007) * M; g.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 12 - 1; g.lineTo(U(q * (p.ex + t * p.hw)), V(lidEdge(p, up, t) + (up ? .0004 : -.0003))); } g.stroke(); }
    const lift = .0052 + .0016 * k.B - .0012 * (s.eyes ? (1 - s.eyes) * 3 : 0); line(Array.from({ length: 19 }, (_, i) => { const t = -.95 + i / 9 * .98; return [q * (p.ex + t * p.hw * 1.05), lidEdge(p, 1, t * .82) + lift * (1 - .35 * t * t)]; }), .0009, deep ? .7 : .55); }
  // brows, hair by hair
  const hc = s.hatC || s.hair === 'hijab' ? '#241812' : s.hairC || '#222222', grey = age > .8, bh = grey ? '#cfcac2' : hc, R0 = parseInt(hc.slice(1, 3), 16), B0 = parseInt(hc.slice(5, 7), 16), dk = grey ? '#8d8780' : R0 > 150 ? (R0 - B0 < 45 ? '#857c70' : '#8a5f38') : hc, th = (f ? .0026 : .0040) * (1 + .38 * k.BT), n = Math.round((f ? 190 : 270) * (1 + .35 * k.BT) * (kid ? .6 : 1) * (tone === 0 && k.BT < 0 ? .6 : 1));
  const arch = t => p.by + Math.sin(Math.pow(t, .85) * 2.7) * .0044 - t * .0014 + (k.BA - .45) * .0034 * (1 - t) - .0004;
  for (const q of [-1, 1]) { for (let i = 0; i < 5; i++) glow(q * (.0135 + i * .0072), arch(i / 5 + .05), .0085, .0036 * (1 + .3 * k.BT), dk, .20); for (let i = 0; i < n; i++) { const t = Math.pow(R(), .9), x = .0105 + k.frown * -.0015 + t * .0365, w = th * (1 - t * .62) * (t < .12 ? .7 + t * 2.5 : 1), y = arch(t) + (R() - .5) * 2 * w, a = (1.35 - t * 1.45) + (R() - .5) * .35, l = (.0036 + R() * .0032) * (grey ? 1.35 : 1); g.strokeStyle = rgb(R() < .7 ? dk : bh, .55 + R() * .4); g.lineWidth = size / 1024 * (1 + R() * .9); g.beginPath(); g.moveTo(U(q * x), V(y)); g.quadraticCurveTo(U(q * (x + Math.cos(a) * l * .5)), V(y + Math.sin(a) * l * .6), U(q * (x + Math.cos(a * .6) * l)), V(y + Math.sin(a * .6) * l * .8)); g.stroke(); } }
  // beard
  const bd = (x, y) => { const ax = Math.abs(x), l = Math.hypot(x / (p.mw * .98), (y - p.my) / (y > p.my ? p.hu : p.hl)); if (l < 1.05) return 0; const cheek = sm(-.036, -.050, y - ax * .42 + .004), tash = y > p.my && ax < .030 && y < p.base - .003 ? 1 : 0; return Math.max(cheek, tash) * (s.beard === 'goatee' ? (ax < .027 ? 1 : 0) : 1); };
  if (s.beard) { const N = { stubble: 9000, short: 12000, goatee: 6500, full: 6000, long: 6000 }[s.beard], len = { stubble: .0010, short: .0040, goatee: .0042, full: .004, long: .004 }[s.beard], bc = age > .8 ? '#e2ddd5' : s.hatC || s.hair === 'bald' && !s.hairC ? '#3a2a20' : hc;
    if (s.beard !== 'stubble') for (let i = 0; i < 500; i++) { const x = (R() - .5) * .15, y = -.115 + R() * .078; if (R() < bd(x, y)) glow(x, y, .008, .008, bc, .10); } else for (let i = 0; i < 260; i++) { const x = (R() - .5) * .15, y = -.115 + R() * .078; if (R() < bd(x, y)) glow(x, y, .010, .010, deep ? '#120807' : '#5f564f', .045); }
    for (let i = 0; i < N; i++) { const x = (R() - .5) * .16, y = -.120 + R() * .083; if (R() > bd(x, y) * .95) continue; const a = -1.57 + x * 9 + (R() - .5) * .7, l = len * (.6 + R() * .8); g.strokeStyle = rgb(R() < .22 ? (age > .4 ? '#b5aea5' : light) : bc, s.beard === 'stubble' ? .34 : .62); g.lineWidth = size / 1024 * (1 + R() * .6); g.beginPath(); g.moveTo(U(x), V(y)); g.lineTo(U(x + Math.cos(a) * l), V(y + Math.sin(a) * l)); g.stroke(); } }
  for (const m of [k.mole, k.mole2]) if (m) { g.fillStyle = rgb(deep ? '#120605' : '#4a2516', .92); g.beginPath(); g.ellipse(U(m[0]), V(m[1]), .0013 * M, .0012 * M, 0, 0, 7); g.fill(); }
  // hair throws a little shade on the skin at its edge
  if (!['bald'].includes(s.hair)) for (let i = 0; i < 9; i++) glow((i - 4) * .017, .074 - Math.pow(Math.abs(i - 4) * .017, 2) * 5, .020, .016, deep ? '#160907' : '#5b3524', .16);
  return c;
}
const lipLine = (p, up, t) => { const a = Math.min(1, Math.abs(t)), taper = Math.pow(Math.max(0, 1 - Math.pow(a, 2.1)), .75); return up ? p.hu * taper * (1 - .20 * g1(t, .10) + .10 * g1(a - .24, .10)) : -p.hl * Math.pow(Math.max(0, 1 - Math.pow(a, 2.4)), .85); };

// ------------------------------------------------------------------ the head you see from an arm's length away
function nearHead(S, s) {
  const p = plan(s), k = faceOf(s), F = skull(s), FW = skull(s, true), skin = SKINS[s.skin], f = s.female, kid = isKid(s), at = (x, y) => under(FW, x, y), uv = (x, y) => [x / .2 + .5, (y + YTOP) / SPAN], one = [1, 1, 1];
  const cols = 116, rows = 122, warp = t => Math.sign(t) * (Math.pow(Math.abs(t), 1.7) * .74 + Math.abs(t) * .26) * Math.PI, dens = [0]; for (let i = 0; i < 400; i++) dens.push(dens[i] + .42 + 1.5 * g1(i / 400 * Math.PI - 1.98, .46)); const vAt = v => { const q = v * dens[400]; let a = 0, b = 400; while (b - a > 1) { const m = a + b >> 1; if (dens[m] <= q) a = m; else b = m; } return (a + (q - dens[a]) / (dens[b] - dens[a])) / 400 * Math.PI; };
  S.mat = 1;
  S.grid(cols, rows, (u, v) => {
    const th = warp(u * 2 - 1), ph = Math.max(1e-3, Math.min(Math.PI - 1e-3, vAt(v))), q = F(th, ph), x = q[0], y = q[1] - HY, ax = Math.abs(x), z = q[2], shadeUnder = 1 - .30 * sm(-.095, -.113, y) - .16 * sm(-.02, -.09, y) * sm(.03, -.03, z), front = z > 0;
    let j = HEAD; if (front) { const jw = sm(p.my + .0002, p.my - .0030, y) * (1 - sm(p.mw * .80, p.mw * 1.35, ax) * sm(p.my - .030, p.my - .004, y)) * sm(-.01, .03, z), sw = .8 * g2(ax - p.mw * 1.02, y - p.my, .0085, .0085), bw = .95 * g2(ax - .026, y - p.by - .002, .022, .0095); j = jw > sw && jw > bw ? [HEAD, JAW, jw] : sw > bw ? [HEAD, SMILE, sw] : bw > .01 ? [HEAD, BROW, bw] : HEAD; }
    const inEye = front ? sm(.98, .7, Math.hypot((ax - p.ex) / (p.hw * .9), (y - p.ey) / .008)) : 0;
    return { p: q, c: mul(one, shadeUnder * (1 - .75 * inEye)), j, t: front || Math.abs(x) < .09 ? uv(x, y) : [-1, -1] };
  });
  for (const q of [-1, 1]) {
    // eyes. t carries the angle from the pupil and the angle round it; the iris itself is drawn by the light
    S.mat = 3; const rings = [0, .10, .16, .20, .28, .38, .46, .50, .56, .7, .9, 1.15, 1.45, 1.8];
    S.grid(28, rings.length - 1, (u, v) => { const A = rings[Math.round(v * (rings.length - 1))], a = u * Math.PI * 2, bulge = .0009 * sm(.56, .15, A), r = p.er + bulge; return { p: [q * p.ex + Math.sin(A) * Math.cos(a) * r, HY + p.ey + Math.sin(A) * Math.sin(a) * r, p.cz + Math.cos(A) * r], c: one, j: q > 0 ? EYEL : EYER, t: [A, u] }; }, true);
    S.mat = 1; S.ball(q * (p.ex - p.hw * .93), HY + p.ey - p.tilt - .0004, p.cz + p.lr * .60, .0020, .0017, .0026, mul(mix(skin, [.55, .12, .11], .65), .9), HEAD, 8);
    for (const up of [1, 0]) {
      const N = 30, rowsL = 11;
      S.grid(N, rowsL, (u, v) => {
        const t = (u * 2 - 1) * 1.16, r = Math.round(v * rowsL), rim = r === 0, w = rim ? 0 : (r - 1) / (rowsL - 1), ax = p.ex + t * p.hw, e = lidEdge(p, up, Math.max(-1, Math.min(1, t))) + (Math.abs(t) > 1 ? p.tilt * (t - Math.sign(t)) : 0), yo = up ? p.ey + p.tilt * t + .0135 - t * t * .0030 : p.ey + p.tilt * t - .0142 + t * t * .0034, y = e + (yo - e) * w;
        const dx = (ax - p.ex) * .90, dy = y - p.ey, zs = p.cz + Math.sqrt(Math.max(p.lr * p.lr - dx * dx - dy * dy, Math.pow(p.lr * .32, 2))), P = at(ax, y), corner = sm(.70, 1.08, Math.abs(t)), b = Math.max(sm(.30, 1, w), corner * .96);
        const heavy = up ? (s.age * .0016 + (s.eyes ? (1 - s.eyes) * .004 : 0) + .0006) : .0006 + k.bags * .0006; let z = zs + (P[2] - zs) * b + (1 - corner) * (heavy * g1(w - .52, .16) - (up ? .0013 : .0004) * g1(w - .30, .055)) - (w > .99 ? .0005 : 0) - (rim ? .0030 : 0);
        const lw = up ? Math.pow(1 - w, 1.15) * (1 - corner * .92) : 0;
        return { p: [q * ax, HY + y + (rim ? (up ? -.0001 : .0001) : 0), z], c: rim ? mul(mix(one, [.95, .55, .52], .6), .62) : mul(one, up ? 1 - .10 * g1(w - .30, .08) : 1), j: lw > .01 ? [HEAD, LIDS, lw] : HEAD, t: uv(q * ax, y) };
      }, up ? q > 0 : q < 0);
    }
    // lashes: a fringe of points along the upper lid
    S.mat = 2; const L = (f ? .0052 : .0032) * (kid ? 1.1 : 1); S.grid(52, 2, (u, v) => { const t = (u * 2 - 1) * .97, i = Math.round(u * 52), ax = p.ex + t * p.hw, y = lidEdge(p, 1, t) + .0003, dx = (ax - p.ex) * .9, dy = y - p.ey, z = p.cz + Math.sqrt(Math.max(p.lr * p.lr - dx * dx - dy * dy, Math.pow(p.lr * .34, 2))), out = v * L * (i & 1 ? .22 : 1) * (.55 + .45 * (t * .5 + .5) + (hash(i, 3) - .5) * .3); return { p: [q * (ax + t * out * .55), HY + y + out * .42 * v + .0001, z + out * .80], c: [.010, .007, .006], j: LIDS }; });
  }
  // mouth
  S.mat = 1; const mz = at(0, p.my)[2]; S.ball(0, HY + p.my - .001, mz - .0140, p.mw * .82, .0105, .0085, [.045, .008, .008], HEAD, 14);
  S.mat = 4; S.grid(18, 4, (u, v) => { const t = u * 2 - 1, x = t * p.mw * .72; return { p: [x, HY + p.my + .0052 - v * .0076 + (Math.abs(Math.sin(u * Math.PI * 5)) < .22 ? .0005 : 0), mz - .0046 - t * t * .0075], c: mul([.80, .74, .62], (Math.abs(Math.sin(u * Math.PI * 9)) < .25 ? .72 : 1) * (1 - .3 * Math.abs(t))), j: HEAD }; });
  S.mat = 7; for (const up of [1, 0]) S.grid(34, 8, (u, v) => {
    const t = u * 2 - 1, x = t * p.mw, y0 = crease(s, p, x), h = lipLine(p, up, t), full = Math.min(1, Math.abs(h) / (up ? p.hu : p.hl) * 1.1), y = y0 + h * v, P = at(x, y), bulge = (up ? .0034 : .0046) * full * Math.sin(Math.min(1, v * .86 + .14) * Math.PI) * (1 + (up ? k.U : k.LO) * .25), roll = v < .13 ? -.0026 * full : 0, cw = sm(.62, 1.02, Math.abs(t));
    return { p: [x, HY + y, P[2] + bulge + roll + .0002], c: mul(one, v < .13 ? .55 : up ? .94 : 1), j: up ? [HEAD, SMILE, cw * .9] : [JAW, SMILE, cw], t: uv(x, y) };
  }, !up);
  // ears
  if (!['hijab', 'long', 'bob', 'wavy', 'fringe'].includes(s.hair)) for (const q of [-1, 1]) {
    S.mat = 1; const side = y => F(Math.PI / 2 + .12, Math.acos(Math.max(-.9, Math.min(.9, y / .112))))[0], col = mix(skin, [.75, .20, .14], s.skin > 3 ? .10 : .22), P = (a, r, o) => { const y = -.002 + Math.cos(a) * .0265 * r, z = -.012 + Math.sin(a) * .0155 * r * (Math.cos(a) > 0 ? 1.12 : .80) - Math.cos(a) * .004 * r; return [q * (side(y * .6) - .0015 + o + Math.max(0, .5 - Math.sin(a) * r) * .0060), HY + y, z]; };
    S.grid(22, 6, (u, v) => { const a = u * Math.PI * 2, r = v; return { p: P(a, r, .0030 * v - .0065 * g1(v - .35, .18) + (v > .9 ? .001 : 0)), c: mul(col, .60 + .40 * v), j: HEAD }; });
    const c = Array.from({ length: 17 }, (_, i) => P(-2.55 + i / 16 * 4.4 + (q < 0 ? 0 : 0), .97, .0038)); S.along(c, i => .0030 * (1 - .35 * Math.abs(i - .4)), 7, mul(col, 1.03), HEAD); S.along(Array.from({ length: 9 }, (_, i) => P(-1.7 + i / 8 * 2.9, .56, .0030)), () => .0019, 6, mul(col, .92), HEAD); S.ball(q * (side(-.024) + .0010), HY - .0265, -.0065, .0042, .0068, .0060, col, HEAD, 10); S.ball(q * (side(-.006) + .0002), HY - .005, .0040, .0030, .0055, .0035, col, HEAD, 8);
    if (s.earrings) { S.mat = 4; S.ball(q * (side(-.024) + .0030), HY - .040, -.003, .0055, .0080, .0055, hex('#d9a63a'), HEAD, 12); }
  }
}

// ------------------------------------------------------------------ hair in locks
function tresses(S, s, F) {
  const st = s.hair, C = hex(s.hairC || '#222222'), id = (s.id || 0) + 3; S.mat = 2; let n = 0;
  // one lock: from its root over the head, then hanging if it is long enough
  const lock = (th0, ph0, th1, ph1, lift, w, o = {}) => { const { drop = 0, thick = .42, flare = 0, curl = 0, tip = .12, joint, wave = 0 } = o, seg = o.seg || (drop ? 13 : 8), pts = [], h = hash(id, n, 7); n++;
    for (let i = 0; i <= seg; i++) { const t = i / seg, over = drop ? Math.min(1, t * 1.7) : t, ph = ph0 + (ph1 - ph0) * over, th = th0 + (th1 - th0) * over, p = F(th, ph), l = 1 + (lift * (drop ? Math.sin(Math.min(1, .35 + over * .65) * Math.PI / 2) : Math.sin((.18 + .70 * t) * Math.PI)) + .0010) / .092, q = [p[0] * l, HY + (p[1] - HY) * l, p[2] * l]; if (drop && t * 1.7 > 1) { const d = (t * 1.7 - 1) / .7; q[1] -= drop * d * (.96 + h * .08); q[0] *= 1 + flare * d - curl * d * d * .16; q[2] *= 1 + flare * d - curl * d * d * .12; q[0] += Math.sin(d * 9 + h * 6) * wave; q[2] += Math.cos(d * 9 + h * 6) * wave * .7; } pts.push(q); }
    const col = mul(C, .72 + hash(id, n) * .55), prof = t => w * (drop ? Math.min(1, .55 + t * 1.6) * (t > .9 ? 1 - (t - .9) * 6 * (1 - tip) : 1) : Math.max(tip, Math.sin(Math.pow(1 - t, .70) * Math.PI * .92 + .16)));
    S.ribbon(pts, prof, thick, col, joint || HEAD, h * 40); };
  const cover = (line, rowsN, per, lift, w, o = {}) => { for (let r = 0; r < rowsN; r++) { const R = rowsN - 1 - r; for (let i = 0; i < per; i++) { const a = -Math.PI + (i + .5 * (r & 1) + (hash(i, r, id) - .5) * .5) / per * Math.PI * 2, A = Math.abs(a), end = line(A); if (end < .18) continue; const e = Math.min(end * (.42 + .62 * (R + 1) / rowsN), end + .02) + (R === rowsN - 1 ? (hash(i, 9, id) - .5) * (o.rough ?? .07) : 0), b = Math.max(.05, e - (o.len || .62)), sw = (o.sweep || 0) * (o.part ? (Math.sin(a - o.part) > 0 ? 1 : -1) : 1); lock(a - sw * .5, b, a + sw * .5, e, lift * (.75 + .5 * (1 - R / rowsN)) * (o.top ? 1 + o.top * sm(1.0, .3, b) : 1), w, o); } } };
  const front = (f, side = 1.9, back = 2.32) => a => a < .55 ? f : a < .95 ? f + (1.25 - f) * sm(.55, .95, a) : a < 1.30 ? 1.25 + (side - 1.25) * sm(.95, 1.2, a) : a < 1.75 ? side - (side - 1.42) * sm(1.28, 1.42, a) * sm(1.95, 1.72, a) : side + (back - side) * sm(1.75, 2.3, a);
  if (st === 'bob' || st === 'fringe') { const you = s.name === 'You', len = you ? .098 : st === 'bob' ? .110 : .150; for (let L = 0; L < 2; L++) for (let i = 0; i < 46; i++) { const u = (i + L * .5) / 46, a = .93 + u * (Math.PI * 2 - 1.86); lock(a * .96 + .1 * (a > Math.PI ? 1 : 0), .12 + L * .12, a, 1.36, .012 + L * .004, .0076, { drop: len - L * .004, flare: .05, curl: 1, tip: .7, thick: .5 }); }
    const cut = you ? .985 : st === 'fringe' ? 1.27 : 1.13; for (let L = 0; L < 2; L++) for (let i = 0; i < 24; i++) { const a = -1.0 + (i + L * .5) / 23.5 * 2; lock(a * .55, .10, a, cut + (you ? 0 : hash(i, L, id) * .05) + Math.max(0, Math.abs(a) - .75) * .7, .0135 + L * .002, .0078, { tip: .75, thick: .5 }); } }
  else if (st === 'long' || st === 'wavy') { const len = st === 'long' ? .27 : .21, wv = st === 'wavy' ? .007 : .0015; for (let L = 0; L < 2; L++) for (let i = 0; i < 44; i++) { const u = (i + L * .5) / 44, a = .74 + u * (Math.PI * 2 - 1.48), part = a > Math.PI ? Math.PI * 2 - .10 : .10; lock(part + (a - part) * .25, .16 + L * .10, a, 1.42, .013 + L * .005, .0088, { drop: len * (.86 + hash(i, L, id) * .18), flare: .07, curl: .4, wave: wv, tip: .35, joint: [HEAD, CHEST, .18] }); } cover(front(.95, 1.5, 1.6), 3, 34, .009, .0085, { sweep: .5, part: .25 }); }
  else if (st === 'side') cover(front(.93, s.female ? 1.8 : 1.74, 2.15), 4, 40, .010, .0084, { sweep: .75, part: .55, top: .7, len: .70 });
  else if (st === 'slick') cover(front(.88, 1.74, 2.15), 4, 44, .0075, .0070, { len: .8, sweep: 0, thick: .3 });
  else if (st === 'short') cover(front(.97, s.female ? 1.85 : 1.74, s.female ? 2.3 : 2.12), 5, 44, .010, .0074, { sweep: .35, rough: .12, top: .5, len: .5 });
  else if (st === 'undercut') { cover(a => a < 1.1 ? .98 : 1.02, 4, 36, .017, .0088, { sweep: .6, part: 1.2, top: .6, len: .6 }); }
  else if (st === 'receding') cover(a => a < .95 ? .74 - .26 * g1(a - .55, .22) + .2 * sm(.7, .95, a) : front(.95, 1.76, 2.15)(a), 4, 40, .0072, .0070, { sweep: .5, part: .5, rough: .12, thick: .32 });
  else if (st === 'thin') cover(a => a < 1.05 ? .1 : 1.86 * sm(1.0, 1.35, a) + .30 * sm(1.7, 2.3, a), 4, 46, .0062, .0056, { rough: .14, thick: .3, sweep: .2 });
  else if (['bun', 'lowbun', 'topknot', 'pony'].includes(st)) { const b = { bun: [0, .085, -.080], lowbun: [0, -.030, -.108], topknot: [0, .124, -.012], pony: [0, .045, -.100] }[st], line = front(st === 'topknot' ? .95 : .97, 1.74, 2.25); for (let i = 0; i < 92; i++) { const a = -Math.PI + (i + .5) / 92 * Math.PI * 2, e = line(Math.abs(a)), p0 = F(a, e + (hash(i, 1, id) - .5) * .05), pts = []; for (let q = 0; q <= 9; q++) { const t = q / 9, m = [p0[0] + (b[0] - p0[0]) * t, p0[1] + (HY + b[1] - p0[1]) * t, p0[2] + (b[2] - p0[2]) * t], d = Math.hypot(m[0], m[1] - HY - .004, m[2] + .004) || 1, r = surfaceR(F, m[0] / d, (m[1] - HY - .004) / d, (m[2] + .004) / d) + .0045 + .004 * Math.sin(t * Math.PI); pts.push([m[0] / d * r, HY + .004 + (m[1] - HY - .004) / d * r, -.004 + (m[2] + .004) / d * r]); } S.ribbon(pts, t => .0062 * (.45 + .55 * Math.sin(Math.min(1, t * 1.2 + .12) * Math.PI * .62)), .30, mul(C, .7 + hash(i, id) * .5), HEAD, i); } }
  else if (st === 'mop') { cover(a => a < .85 ? 1.22 : front(1.2, 1.95, 2.3)(a), 5, 34, .018, .0115, { sweep: .7, rough: .22, top: .6 }); }
  else if (st === 'curly' || st === 'curls') { const line = front(1.0, 1.82, 2.25), N = 240; for (let i = 0; i < N; i++) { const g = i / N, ph = Math.acos(1 - g * 1.60), a = (i * 2.39996) % (Math.PI * 2), A = a > Math.PI ? Math.PI * 2 - a : a; if (ph > line(A) + .04) continue; const p = F(a, ph), c = [p[0] * 1.115, HY + (p[1] - HY) * 1.115, p[2] * 1.115], r = .0058 + hash(i, 2, id) * .0034, tilt = hash(i, 4, id) * 6.28, pts = []; for (let q = 0; q <= 9; q++) { const t = q / 9 * 1.9 * Math.PI, rr = r * (1 - q / 9 * .35); const out = 1 + (q / 9 - .3) * .062; pts.push([c[0] * out + Math.cos(t + tilt) * rr, HY + (c[1] - HY) * out + Math.sin(t + tilt) * rr, c[2] * out + Math.sin(t * .5 + tilt) * rr * .8]); } S.along(pts, t => .0050 * (1.1 - .75 * t), 6, mul(C, .70 + hash(i, id) * .6), HEAD); } }
  // a beard with real length to it
  if (s.beard === 'full' || s.beard === 'long') { const p = plan(s), bc = s.age > .85 ? hex('#eae6df') : mix(C, [.40, .37, .35], s.age > .6 ? .45 : .06), long = s.beard === 'long', FW = skull(s, true); 
    S.grid(44, 18, (u, v) => { const th = (u - .5) * 3.3, ph = 1.72 + v * 1.34, q = FW(th, ph), x = q[0], y = q[1] - HY, ax = Math.abs(x), l = Math.hypot(x / (p.mw * 1.04), (y - p.my) / (y > p.my ? p.hu * 1.15 : p.hl * 1.2)), on = sm(-.036, -.052, y - ax * .42 + .004) * sm(.95, 1.25, l), o = 1 + (-.0040 + on * (.0125 + .0025 * hash(Math.round(u * 44), Math.round(v * 18)))) / .09, d = sm(-.07, -.115, y) * (long ? .050 : .006); return { p: [x * o, HY + y * o - d, q[2] * o + d * .16], c: mul(bc, .62), j: y < p.my ? [HEAD, JAW, .85] : HEAD }; });
    for (let i = 0; i < 560; i++) { const y = -.030 - Math.pow(hash(i, 1, id), .9) * .082, x = (hash(i, 2, id) - .5) * 2 * .074, ax = Math.abs(x), l = Math.hypot(x / (p.mw * 1.02), (y - p.my) / (y > p.my ? p.hu * 1.1 : p.hl * 1.15)), tash = y > p.my && ax < .028 && y < p.base - .004; if (l < 1 || ax > .060 || !(y - ax * .42 + .004 < -.044 || tash)) continue; const P = under(FW, x, y); if (Math.abs(P[1] - HY - y) > .004) continue; const len = (tash ? .013 : long ? .020 + .050 * sm(-.055, -.10, y) * (1 - ax / .09) : .009 + .007 * sm(-.06, -.10, y)) * (.8 + hash(i, 5, id) * .4), pts = []; for (let q = 0; q <= 5; q++) { const t = q / 5; pts.push([x * (1.05 + .05 * t) + (tash ? Math.sign(x || 1) * len * t * .85 : 0), P[1] - len * t * (tash ? .55 : .92), P[2] * (1 + .02 * t) + .0055 + .0050 * Math.sin(t * Math.PI * .8 + .3) + len * .10 * t]); } S.ribbon(pts, t => .0024 * Math.max(.15, Math.sin((1 - t) * 2.2 + .3)), .5, mul(bc, .72 + hash(i, id) * .5), y < p.my ? [HEAD, JAW, .85] : HEAD, i); } }
  if (s.moustache) { const p = plan(s), FW = skull(s, true), mc = mix(C, [.45, .42, .40], s.age > .6 ? .4 : 0); for (const q of [-1, 1]) for (let i = 0; i < 60; i++) { const x = hash(i, 1, q) * .024, y = p.base - .0055 - hash(i, 2, q) * .0075 - x * .10, P = under(FW, q * x, y), len = .011 + hash(i, 3, q) * .006, pts = []; for (let e = 0; e <= 5; e++) { const t = e / 5; pts.push([q * (x + len * t * .75), P[1] - len * t * (.45 + t * .35), P[2] + .0016 + .0040 * Math.sin(t * Math.PI * .85) - x * .06 * t]); } S.ribbon(pts, t => .0021 * Math.max(.15, Math.sin((1 - t) * 2.2 + .3)), .5, mul(mc, .7 + hash(i, 4, q) * .55), HEAD, i); } }
}
function surfaceR(F, dx, dy, dz) { const ph = Math.acos(Math.max(-1, Math.min(1, dy))), th = Math.atan2(dx, dz), p = F(th, ph); return Math.hypot(p[0], p[1] - HY, p[2]); }

root.FACES_KIT = { hex, mix, mul, sm, g2, hash, SKINS, SKINHEX, FACES, faceOf, plan, skull, under, paintFace, nearHead, tresses, crease, lipLine, HY };
if (typeof module !== 'undefined') module.exports = root.FACES_KIT;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
