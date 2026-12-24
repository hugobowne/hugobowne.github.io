// Everyone in the building, drawn by hand in code. Units are centimetres: x to the right, y up from the floor.
// draw(ctx, id, opts) paints the whole figure; the same drawing is the cut-out in the room and the face on the card.
(function (root) {
  let c, F = 1, BL = 0, TALK = 0;                       // context, facing (+1 right), blink 0..1, talking 0..1
  const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const dark = (a, t = .3) => mix(a, '#2a1238', t), lite = (a, t = .3) => mix(a, '#fff2d8', t);

  // A smooth closed (or open) path through points; a third value of 1 makes that point a corner.
  function trace(p, open) {
    const n = p.length, T = .17;
    const tan = i => { const q = p[i]; if (q[2]) return [0, 0]; const a = p[(i - 1 + n) % n], b = p[(i + 1) % n];
      if (open && (i === 0 || i === n - 1)) return [0, 0]; return [(b[0] - a[0]) * T, (b[1] - a[1]) * T]; };
    c.moveTo(p[0][0], p[0][1]);
    for (let i = 0; i < (open ? n - 1 : n); i++) { const j = (i + 1) % n, a = tan(i), b = tan(j);
      c.bezierCurveTo(p[i][0] + a[0], p[i][1] + a[1], p[j][0] - b[0], p[j][1] - b[1], p[j][0], p[j][1]); }
    if (!open) c.closePath();
  }
  // Fill a shape, lay a crescent of shadow down its far side, and let extra detail draw inside it.
  function part(p, col, o = {}) {
    const path = typeof p === 'function' ? p : () => trace(p);
    c.save(); c.beginPath(); path(); c.fillStyle = col; c.fill(); c.clip();
    if (o.in) { c.save(); o.in(); c.restore(); }
    const s = o.sh === undefined ? 3.4 : o.sh;
    if (s) { c.save(); c.beginPath(); c.rect(-300, -300, 700, 700); c.translate(-F * s, s * .35); path(); c.fillStyle = o.shc || dark(col, .34); c.globalAlpha = o.sha || .62; c.fill('evenodd'); c.restore(); }
    if (o.hi) { c.save(); c.beginPath(); c.rect(-300, -300, 700, 700); c.translate(F * o.hi, -o.hi * .5); path(); c.fillStyle = lite(col, .5); c.globalAlpha = .55; c.fill('evenodd'); c.restore(); }
    c.restore();
  }
  const dot = (x, y, r, col, ry) => { c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, 7); c.fillStyle = col; c.fill(); };
  const line = (p, col, w = .6, a = 1) => { c.save(); c.globalAlpha *= a; c.beginPath(); trace(p, true); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); c.restore(); };
  const box = (x, y, w, h, r, col, o) => part(() => { c.roundRect(x, y, w, h, r); }, col, o);
  const stripes = (x0, x1, y0, y1, step, w, col, vert) => { c.fillStyle = col; if (vert) for (let x = x0; x < x1; x += step) c.fillRect(x, y0, w, y1 - y0); else for (let y = y0; y < y1; y += step) c.fillRect(x0, y, x1 - x0, w); };
  // Little fixed scatter, so a person looks the same every time.
  const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 1 | 0) >>> 0) / 4294967296;

  // A limb of changing width through three joints.
  function limb(a, b, d, w0, w1, w2, col, o) {
    const nrm = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
    const n0 = nrm(a, b), n2 = nrm(b, d), n1 = [(n0[0] + n2[0]) / 2, (n0[1] + n2[1]) / 2];
    const s = (p, n, w) => [p[0] + n[0] * w, p[1] + n[1] * w];
    const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, cap = [a[0] - (b[0] - a[0]) / l0 * w0 * .75, a[1] - (b[1] - a[1]) / l0 * w0 * .75], a1 = [a[0] + (b[0] - a[0]) * .22, a[1] + (b[1] - a[1]) * .22];
    part([cap, s(a, n0, w0 * .92), s(a1, n0, w0), s(b, n1, w1), [...s(d, n2, w2), 1], [...s(d, n2, -w2), 1], s(b, n1, -w1), s(a1, n0, -w0), s(a, n0, -w0 * .92)], col, { sh: 2.2, ...o });
  }
  function hand(p, ang, skin, grip, flip = 1) {
    c.save(); c.translate(p[0], p[1]); c.rotate(ang); c.scale(1, flip);
    if (grip) { part([[-1, 3], [4, 4], [8, 3], [9, 0], [8, -3], [3, -3.6], [-1, -2.6]], skin, { sh: 1.2 });
      for (const y of [1.6, 0, -1.5]) line([[5, y], [8.6, y]], dark(skin, .35), .4, .7); line([[1, 3], [4.5, 2.4], [5.8, .8]], dark(skin, .35), .5, .7); }
    else { part([[-1, 2.8], [3, 3.6], [6, 5.2], [7, 4.6], [6, 3], [10, 2.6], [12.4, .8], [12, -1], [9, -2.8], [3, -3.4], [-1, -2.6]], skin, { sh: 1.1 });
      line([[8, .9], [12, .3]], dark(skin, .35), .4, .7); line([[8, -.9], [11.4, -1]], dark(skin, .35), .4, .7); }
    c.restore();
  }
  const at = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  function arm(s, e, h, col, skin, o = {}) {
    const w = o.w || 5.2; if (!o.noHand) hand([h[0], h[1]], o.ang === undefined ? at(e, h) : o.ang, skin, o.grip, o.flip || 1);
    if (o.bare) { limb(e, [(e[0] + h[0]) / 2, (e[1] + h[1]) / 2], h, w * .72, w * .66, w * .46, skin); limb(s, [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2], [e[0] + (h[0] - e[0]) * .12, e[1] + (h[1] - e[1]) * .12], w, w, w * .95, col, o); }
    else limb(s, e, h, w, w * .86, w * .68, col, o);
  }
  function shoe(x, y, dir, col, len = 13, h = 5) { part([[x - 4 * dir, y, 1], [x - 4 * dir, y + h], [x + 2 * dir, y + h], [x + len * .55 * dir, y + h * .7], [x + (len - 4) * dir, y + 1.6], [x + (len - 4) * dir, y, 1]], col, { sh: 1 }); c.fillStyle = dark(col, .55); c.fillRect(Math.min(x - 4 * dir, x + (len - 4) * dir), y - .6, len, 1.2); }
  function legs(o) { // two trouser legs
    const { hip = 15, top = 92, col, gap = 1.5, cuff = 7.5, foot = 6, bow = 0 } = o;
    for (const s of [-F, F]) { shoe(s * (foot + hip * .3), 1, s === F ? F : F * .7 > 0 ? 1 : -1, o.shoe || '#2b2030');
      part([[s * gap * .2, top - 6, 1], [s * hip, top, 1], [s * (hip + bow), top * .55], [s * (foot + hip * .3 + cuff * .62), 5, 1], [s * (foot + hip * .3 - cuff * .62), 5, 1], [s * (gap + 1.5), top * .5]], s === F ? dark(col, .13) : col, { in: o.in, sh: 2.6 }); }
  }

  // ------------------------------------------------------------ the face
  // cx, cy: middle of the head. h: head height. Everything else describes one particular person.
  function head(o) {
    const { x: cx, y: cy, h = 26, w = 18.5, skin, jaw = .74, chin = .34, turn = 1.9, age = 0 } = o, sk2 = dark(skin, .28), ln = dark(skin, .62);
    c.save(); c.translate(cx, cy); c.scale(1, 1); c.rotate((o.tilt || 0));
    const hw = w / 2, hh = h / 2, t = turn * F;
    if (o.back) o.back(hw, hh, t);
    // neck
    const nw = o.neck || 5.2; c.save(); c.rotate(-(o.tilt || 0));
    part([[-nw, -hh * .5, 1], [nw, -hh * .5, 1], [nw, -hh - 3.6], [nw * 1.22, -hh - 6.6], [nw * .62, -hh - 9.4], [0, -hh - 10.2], [-nw * .62, -hh - 9.4], [-nw * 1.22, -hh - 6.6], [-nw, -hh - 3.6]], dark(skin, .16), { sh: 2.5 });
    c.restore();
    // ears
    const ear = o.ear || 1; if (!o.noEars) for (const s of [-1, 1]) { part([[s * hw * .9, 2.4], [s * (hw + 2.1 * ear), 3], [s * (hw + 1.9 * ear), -.4], [s * hw * .92, -3.2]], s === F ? sk2 : skin, { sh: .8 }); line([[s * (hw + .4), 1.6], [s * (hw + 1.1 * ear), .8], [s * (hw + .3), -1]], ln, .35, .5); }
    // skull
    const face = [[0, hh], [hw * .72, hh * .84], [hw, hh * .28], [hw * .96, -hh * .22], [hw * jaw, -hh * .68], [hw * chin, -hh * .97], [-hw * chin, -hh * .97], [-hw * jaw, -hh * .68], [-hw * .96, -hh * .22], [-hw, hh * .28], [-hw * .72, hh * .84]];
    part(face, skin, { sh: 3.1, in: () => {
      if (o.blush !== 0) { c.globalAlpha = o.blush || .3; for (const s of [-1, 1]) dot(s * hw * .6 + t * .6, -hh * .22, 3.1, o.blushc || '#e0543f', 2.3); c.globalAlpha = 1; }
      if (o.stubble) { c.globalAlpha = .34; part([[-hw, -1], [-hw * .55, -hh * .22], [t, -hh * .2], [hw * .55, -hh * .22], [hw, -1], [hw, -hh * 1.1], [-hw, -hh * 1.1]], o.stubble, { sh: 0 }); c.globalAlpha = 1; }
      if (o.freckles) { const r = rng(7); for (let i = 0; i < 26; i++) dot(t * .7 + (r() - .5) * w * .8, -hh * .1 + (r() - .5) * 6, .32, dark(skin, .35)); }
    } });
    const ey = o.ey === undefined ? hh * .1 : o.ey, ex = o.ex || hw * .43, es = o.es || 1;
    // nose: a plane of shadow down one side, and its underside
    const nl = o.nl || 7, nwid = o.nw || 2.5, ny = ey - nl;
    part([[t * .9 - F * .1, ey + 1.4, 1], [t * 1.15 + F * (nwid * .9), ny + 1.7], [t * 1.15 + F * nwid, ny + .3], [t * 1.1, ny - .5], [t * 1.1 - F * nwid * .8, ny + .3, 1]], o.nosec || mix(skin, sk2, .85), { sh: 0 });
    line([[t * 1.15 - F * nwid * .95, ny + 1], [t * 1.1 - F * nwid * .55, ny - .25], [t * 1.1 + F * .2, ny + .05], [t * 1.15 + F * nwid * .6, ny - .3], [t * 1.15 + F * nwid * 1.05, ny + 1.1]], ln, .5, .75);
    // eyes
    for (const s of [-1, 1]) {
      const x = s * ex + t, open = (1 - BL) * (o.lid === undefined ? 1 : o.lid), r = 2.25 * es, ti = (o.etilt || 0) * s;
      if (o.eyeshade) { c.globalAlpha = .55; part([[x - r - .8, ey + .4], [x, ey + 2.6 * es], [x + r + .8, ey + .4], [x, ey]], o.eyeshade, { sh: 0 }); c.globalAlpha = 1; }
      if (o.bags) { c.globalAlpha = o.bags; part([[x - r, ey - .8], [x, ey - 1.6 * es], [x + r, ey - .8], [x + r * .6, ey - 2.7], [x - r * .6, ey - 2.7]], '#5b2a55', { sh: 0 }); c.globalAlpha = 1; }
      if (open > .12) {
        c.save(); c.beginPath(); trace([[x - r, ey - ti, 1], [x, ey + 1.6 * es * open], [x + r, ey + ti, 1], [x, ey - 1.25 * es * open]]); c.fillStyle = '#fbf3e6'; c.fill(); c.clip();
        dot(x + F * .35, ey + .15, 1.35 * es, o.iris || '#4a2c1c'); dot(x + F * .35, ey + .15, .7 * es, '#160c16'); dot(x + F * .35 - .5, ey + .7, .38 * es, '#fff'); c.restore();
      }
      line([[x - r - .2, ey - ti, 1], [x, ey + 1.7 * es * open - (open < .12 ? .8 : 0)], [x + r + .25, ey + ti, 1]], o.lash || dark(skin, .8), o.lashw || .75);
      if (o.lashes) line([[x + s * r, ey + ti], [x + s * (r + 1.2), ey + ti + 1]], '#1c0f1c', .7);
      if (age > .3) { line([[x + s * (r + .8), ey + .3], [x + s * (r + 2.2), ey + .9]], ln, .35, .55); line([[x + s * (r + .8), ey - .5], [x + s * (r + 2.1), ey - 1]], ln, .35, .55); line([[x - r * .8, ey - 2.4], [x, ey - 3], [x + r * .9, ey - 2.3]], ln, .35, .5 * age); }
      // brow
      const bt = o.bt || 1, by = ey + (o.by || 4), ba = (o.ba || 0) * -s;
      part([[x - 2.9, by - .4 - ba * 1.1 * 1, 1], [x + .1, by + 1 * bt * .8], [x + 2.9, by - .4 + ba * 1.1, 1], [x + .1, by - .15 * bt]], o.brow || dark(skin, .7), { sh: 0 });
    }
    // mouth
    const my = -hh * (o.my || .56), mw = o.mw || 3.9, sm = o.smile || 0, mo = TALK * 1.5 + (o.open || 0), mx = t * .85;
    if (mo > .15) part([[mx - mw * .85, my + sm * .6, 1], [mx, my + .2 - sm * .2], [mx + mw * .85, my + sm * .6, 1], [mx, my - mo * 1.7]], '#4a1524', { sh: 0, in: () => { c.fillStyle = '#fff6ea'; c.fillRect(mx - mw * .55, my - .75, mw * (o.gap ? .42 : 1.1), 1.1); if (o.gap) c.fillRect(mx + mw * .2, my - .75, mw * .4, 1.1); } });
    if (o.lips) { part([[mx - mw, my + sm, 1], [mx - 1, my + .95], [mx, my + .6], [mx + 1, my + .95], [mx + mw, my + sm, 1], [mx, my + .05 - sm * .4]], o.lips, { sh: 0 }); part([[mx - mw * .9, my + sm * .7 - mo, 1], [mx, my - .1 - sm * .4 - mo], [mx + mw * .9, my + sm * .7 - mo, 1], [mx, my - 1.6 - sm * .3 - mo]], lite(o.lips, .16), { sh: 0 }); }
    if (mo <= .15) line([[mx - mw, my + sm], [mx, my - sm * .45], [mx + mw, my + sm]], ln, .62);
    if (!o.lips) line([[mx - 1.5, my - 2.1 - mo], [mx + 1.5, my - 2.1 - mo]], ln, .4, .4);
    if (age > .4) for (const s of [-1, 1]) line([[t + s * (nwid + .9), ny + .8], [t + s * (mw + 1.5), my + .8]], ln, .42, .55 * age);
    if (age > .7) { line([[t - 4, hh * .52], [t, hh * .56], [t + 4, hh * .52]], ln, .35, .45); line([[t - 3.2, hh * .64], [t + 3, hh * .65]], ln, .35, .35); }
    if (o.front) o.front(hw, hh, t, ey, ex, my, mx);
    c.restore();
  }
  function specs(t, ey, ex, r, col, o = {}) {
    for (const s of [-1, 1]) { const x = s * ex + t; c.beginPath(); if (o.sq) c.roundRect(x - r, ey - r * .8, r * 2, r * 1.6, r * .35); else c.ellipse(x, ey, r, r * (o.ry || 1), 0, 0, 7);
      c.fillStyle = o.glass || 'rgba(255,255,255,.16)'; c.fill(); c.strokeStyle = col; c.lineWidth = o.w || .9; c.stroke(); }
    line([[t - ex + r, ey + .5], [t, ey + 1.1], [t + ex - r, ey + .5]], col, o.w || .9);
    for (const s of [-1, 1]) line([[s * ex + t + s * r, ey + .6], [s * 9.4, ey + 1.2]], col, (o.w || .9) * .8);
  }
  const torso = (H, sh, wa, hi, bot, o = {}) => { const y = H - (o.neckY || 32); return [[-(o.nk || 6), y + 3, 1], [-sh * .72, y + .6], [-sh, y - 5], [-sh * .93, y - 20], [-wa, y - 34], [-hi, bot, 1], [hi, bot, 1], [wa, y - 34], [sh * .93, y - 20], [sh, y - 5], [sh * .72, y + .6], [o.nk || 6, y + 3, 1]]; };
  const buttons = (x, y0, y1, n, col, r = .8) => { for (let i = 0; i < n; i++) dot(x, y0 + (y1 - y0) * i / (n - 1), r, col); };
  const paper = (x, y, w, h, a, col = '#fdf6e8', lines = 6) => { c.save(); c.translate(x, y); c.rotate(a); box(-w / 2, -h / 2, w, h, .4, col, { sh: .8, sha: .3 }); for (let i = 0; i < lines; i++) { c.fillStyle = 'rgba(60,30,70,.4)'; c.fillRect(-w * .36, h * .32 - i * h * .11, w * (.7 - (i * 37 % 5) * .07), .5); } c.restore(); };

  // ------------------------------------------------------------ the people
  const WHO = {
    dario() { // baker
      const S = '#d79a6c', H = 169, sh = H - 32;
      legs({ hip: 19, top: 84, col: '#54617d', shoe: '#3a2a2a', foot: 7 });
      arm([20, sh - 6], [29, sh - 30], [26, sh - 52], '#a9cfe0', S, { bare: 1, w: 7 });
      part(torso(H, 23.5, 25, 24, 78), '#a9cfe0', { in: () => stripes(-40, 40, 60, 150, 3.6, .8, '#7fb0ca', 1) });
      part([[-12, sh - 6, 1], [12, sh - 6, 1], [15, sh - 26], [23, sh - 40, 1], [21, 48, 1], [-21, 48, 1], [-23, sh - 40, 1], [-15, sh - 26]], '#fbf1e0', { sh: 5, in: () => { const r = rng(3); c.globalAlpha = .5; for (let i = 0; i < 30; i++) dot((r() - .5) * 40, 50 + r() * 70, r() * 2.4, '#e9d3b4'); } });
      line([[-12, sh - 6], [-9, sh + 2]], '#fbf1e0', 1.6); line([[12, sh - 6], [9, sh + 2]], '#fbf1e0', 1.6);
      line([[-10, 88], [10, 88]], '#d9c3a4', .8); line([[-10, 88], [-10, 74], [10, 74], [10, 88]], '#d9c3a4', .8);
      head({ x: 0, y: H - 13, w: 21, h: 26, skin: S, jaw: .86, chin: .46, age: .5, nl: 7.4, nw: 3.3, brow: '#2c1a1c', bt: 1.9, smile: .8, my: .62, iris: '#3c2114', neck: 7,
        front(hw, hh, t, ey, ex, my, mx) {
          part([[mx - 7.6, my + 1, 1], [mx - 5, my + 3.4], [mx, my + 3], [mx + 5, my + 3.4], [mx + 7.6, my + 1, 1], [mx + 4, my + .4], [mx, my + 1.2], [mx - 4, my + .4]], '#2c1a1c', { sh: 1 });
          part([[-hw - .4, 2, 1], [-hw - .3, hh * .6], [-hw * .7, hh * .7], [-hw * .8, 1, 1]], '#3a2526', { sh: 0 }); part([[hw + .4, 2, 1], [hw + .3, hh * .6], [hw * .7, hh * .7], [hw * .8, 1, 1]], '#241519', { sh: 0 });
          part([[-hw - .8, hh * .46, 1], [hw + .8, hh * .46, 1], [hw + 1.6, hh * 1.2], [hw * .3, hh * 1.42], [-hw * .4, hh * 1.38], [-hw - 1.2, hh * 1.16]], '#fffaf0', { sh: 3, shc: '#c7b7c9' });
          line([[-hw - .4, hh * .62], [0, hh * .7], [hw + .4, hh * .62]], '#dccbd0', .6); } });
      // loaf under the arm
      c.save(); c.translate(-14, sh - 41); c.rotate(.42); part([[-25, 0], [-18, 6.5], [0, 8], [20, 6.5], [27, 0], [20, -5.5], [0, -6.5], [-18, -5.5]], '#c9803a', { sh: 3, hi: 1.4, in: () => { for (const x of [-14, -5, 4, 13]) line([[x, 6.4], [x + 6, -1]], '#f3cf92', 2); } }); c.restore();
      arm([-21, sh - 6], [-32, sh - 28], [-8, sh - 46], '#a9cfe0', S, { bare: 1, w: 7, ang: -.1 });
      c.globalAlpha = .6; const r = rng(9); for (let i = 0; i < 16; i++) dot(-24 + r() * 16, sh - 44 + r() * 12, .5 + r() * .8, '#fffaf0'); c.globalAlpha = 1;
    },
    bank() { // very tall, ninety pages up to his chin
      const S = '#f0c9ac', H = 193, sh = H - 33, su = '#26335f';
      legs({ hip: 13.5, top: 100, col: su, shoe: '#1b1424', foot: 5, in: () => stripes(-30, 30, 0, 110, 3, .35, '#5a6ba0', 1) });
      part(torso(H, 20.5, 15.5, 17.5, 78), su, { in: () => stripes(-30, 30, 60, 170, 3, .35, '#5a6ba0', 1), sh: 4 });
      part([[-5, sh + 4, 1], [5, sh + 4, 1], [1, sh - 24, 1], [-1, sh - 24, 1]], '#fbf7ef', { sh: 0 }); part([[-1.6, sh, 1], [1.6, sh, 1], [2.6, sh - 17], [0, sh - 23, 1], [-2.6, sh - 17]], '#d8432f', { sh: 1 });
      head({ x: 0, y: H - 13.5, w: 16.6, h: 28.5, skin: S, jaw: .72, chin: .36, age: .55, nl: 9.4, nw: 2.4, brow: '#b99a6d', bt: .8, by: 4.6, ba: -.5, smile: -.35, mw: 3.1, my: .6, iris: '#5c86a8', neck: 5, es: .86,
        front(hw, hh, t, ey, ex) { part([[-hw - .5, 3, 1], [-hw - .8, hh * .62], [-hw * .4, hh * 1.12], [hw * .5, hh * 1.1], [hw + .7, hh * .66], [hw + .4, 3, 1], [hw * .86, hh * .44], [hw * .3, hh * .74], [-hw * .5, hh * .5], [-hw * .84, hh * .34]], '#d9c08c', { sh: 2.4, in: () => { for (let i = 0; i < 6; i++) line([[-6 + i * .3, hh * .55 + i], [2, hh * .82 + i * .8], [8, hh * .5 + i]], '#b79a63', .35); } }); specs(t, ey, ex, 2.7, '#8a6b3d', { w: .5, ry: .8 }); } });
      const y0 = sh - 48; for (let i = 0; i < 19; i++) { const dx = Math.sin(i * 2.3) * 1.2; box(-12.5 + dx, y0 + i * 2.05, 26, 1.9, .3, i % 6 === 4 ? '#f3b63c' : '#fdf6e8', { sh: 2.4, sha: .35 }); }
      arm([-18, sh - 6], [-24, sh - 34], [-8, y0 + 1], su, S, { ang: 0, w: 4.8 }); arm([18, sh - 6], [24, sh - 34], [8, y0 + 1], dark(su, .16), S, { ang: Math.PI, flip: -1, w: 4.8 });
    },
    abara() {
      const S = '#6b3b28', H = 164, sh = H - 32;
      for (const s of [-1, 1]) shoe(s * 6, 1, s, '#241626', 12, 4);
      part([[-17, 96, 1], [17, 96, 1], [22, 50], [21, 8, 1], [-21, 8, 1], [-22, 50]], '#33224d', { sh: 6 });
      part(torso(H, 21, 17.5, 18.5, 86), '#33224d', { sh: 4 });
      head({ x: 0, y: H - 14, w: 18.4, h: 25.5, skin: S, jaw: .8, chin: .4, age: .6, nl: 6.6, nw: 3.2, brow: '#23120f', bt: 1, lips: '#9a3f3c', mw: 4, smile: .15, blushc: '#a83a2c', lid: .86, ba: .5, iris: '#2b1510', neck: 5.4,
        front(hw, hh, t, ey, ex) {
          part([[-hw - .9, hh * .34, 1], [-hw - 4.2, hh * .9], [-hw * .9, hh * 1.9], [hw * .1, hh * 2.06], [hw * 1.3, hh * 1.8], [hw + 4.4, hh * .98], [hw + .9, hh * .34, 1], [0, hh * .66]], '#2f55b5', { sh: 4, in: () => { const r = rng(5); for (let i = 0; i < 7; i++) line([[-18, hh * (.2 + i * .3)], [-3, hh * (.62 + i * .27)], [16, hh * (.24 + i * .3)]], i % 2 ? '#f0a52d' : '#1d3987', 1.5); for (let i = 0; i < 14; i++) dot((r() - .5) * 24, hh * (.7 + r() * 1.2), .9, '#ffd27a'); } });
          part([[hw * .5, hh * 1.2], [hw * 1.3, hh * 1.66], [hw * 2.2, hh * 1.84], [hw * 2, hh * 1.2], [hw * 1.3, hh * .8]], '#3f69cf', { sh: 2 }); 
          specs(t, ey, ex, 3.1, '#e3a53a', { w: .6 }); for (const s of [-1, 1]) dot(s * (hw + 1.6), -5, 1.3, '#f0b23a'); } });
      line([[-8.6, H - 13], [-11, H - 27], [-6, sh - 4]], '#e3a53a', .45); line([[8.6, H - 13], [11, H - 27], [6, sh - 4]], '#e3a53a', .45);
      part([[-7, sh + 3], [-19, sh - 1], [-24, sh - 18], [-20, sh - 40], [-9, sh - 48, 1], [-3, sh - 22], [5, sh - 48, 1], [18, sh - 40], [24, sh - 18], [19, sh - 1], [7, sh + 3], [0, sh - 6]], '#c8612e', { sh: 4, in: () => { for (let y = 70; y < 150; y += 6) for (let x = -28; x < 30; x += 7) { dot(x + (y / 6 % 2) * 3.5, y, 1.5, '#f3b64a'); dot(x + (y / 6 % 2) * 3.5, y, .7, '#7a2a28'); } } });
      box(-10, sh - 47, 20, 13, .5, '#fdf3df', { sh: 1.2, sha: .3 }); line([[-10, sh - 34.4], [0, sh - 41], [10, sh - 34.4]], '#cdb592', .5); dot(0, sh - 41, 1.4, '#c13b32');
      arm([-20, sh - 8], [-25, sh - 31], [-13, sh - 44], '#33224d', S, { ang: .2, w: 4.8 }); arm([20, sh - 8], [25, sh - 31], [13, sh - 44], '#291a40', S, { ang: Math.PI - .2, flip: -1, w: 4.8 });
    },
    joss() { // ferry
      const S = '#e2a07a', H = 172, sh = H - 32, or = '#f07a2a';
      for (const s of [-1, 1]) { part([[s * 5, 30, 1], [s * 17, 30, 1], [s * 16, 8], [s * 19, 1, 1], [s * 4, 1, 1]], '#1e5a55', { sh: 3, hi: 1 }); c.fillStyle = '#e9f0df'; c.fillRect(Math.min(s * 5, s * 17), 26, 12, 2.4); }
      part([[-19, 104, 1], [19, 104, 1], [20, 60], [18, 27, 1], [4.5, 27, 1], [1, 70, 1], [-1, 70, 1], [-4.5, 27, 1], [-18, 27, 1], [-20, 60]], or, { sh: 4 });
      arm([20, sh - 6], [31, sh - 26], [21, sh - 46], '#23365e', S, { w: 6.6, ang: 2.7, grip: 1 });
      part(torso(H, 23, 20, 20, 94), '#2c4274', { sh: 4, in: () => { for (let y = 90; y < 145; y += 2.6) line([[-30, y], [0, y - 1], [30, y]], '#22345e', .5); } });
      part([[-12, sh - 11, 1], [12, sh - 11, 1], [14, sh - 30], [21, sh - 42, 1], [20, 84, 1], [-20, 84, 1], [-21, sh - 42, 1], [-14, sh - 30]], or, { sh: 4 });
      line([[-10, sh - 12], [-12, sh + 1]], or, 3.4); line([[10, sh - 12], [12, sh + 1]], dark(or, .2), 3.4); dot(-10, sh - 14, 1.7, '#f6dd9a'); dot(10, sh - 14, 1.7, '#f6dd9a');
      part([[-8, sh + 6, 1], [8, sh + 6, 1], [9, sh - 1], [-9, sh - 1]], '#2c4274', { sh: 2 });
      head({ x: 0, y: H - 13, w: 19.6, h: 25, skin: S, jaw: .9, chin: .5, age: .55, nl: 6, nw: 2.9, brow: '#d9a35a', bt: 1.4, smile: .55, mw: 4.7, blush: .55, freckles: 1, iris: '#2f7f8a', neck: 7.2, ba: -.2,
        back(hw, hh) { part([[-hw - 1.6, 3], [-hw - 2, -4], [-hw + 2, -6], [hw - 2, -6], [hw + 2, -4], [hw + 1.6, 3]], '#e8bb66', { sh: 2 }); },
        front(hw, hh) { part([[-hw - 1.2, hh * .3, 1], [hw + 1.2, hh * .3, 1], [hw + 1, hh * .9], [hw * .4, hh * 1.34], [-hw * .4, hh * 1.34], [-hw - 1, hh * .9]], '#17968a', { sh: 3, in: () => { for (let x = -12; x < 13; x += 2.2) line([[x, hh * .3], [x * .8, hh * 1.4]], '#0f766f', .6); } }); part([[-hw - 1.5, hh * .24, 1], [hw + 1.5, hh * .24, 1], [hw + 1.4, hh * .56, 1], [-hw - 1.4, hh * .56, 1]], '#1fb0a0', { sh: 3 });
          part([[-hw * .8, hh * .28, 1], [-hw * .2, hh * .28, 1], [-hw * .55, hh * .04]], '#e8bb66', { sh: 0 }); } });
      line([[14, sh - 48], [12, sh - 62]], '#6b4a2c', .7); dot(12, sh - 64, 5, '#e6b56c'); dot(12, sh - 64, 3.4, '#cf9449'); c.fillStyle = '#8f98a8'; c.fillRect(15, sh - 62, 2, 11); c.fillRect(17, sh - 61, 3, 1.6); 
      arm([-20, sh - 6], [-31, sh - 30], [-21, sh - 50], '#2c4274', S, { w: 6.6, grip: 1 });
    },
    sefa() { // night matron
      const S = '#a9673f', H = 176, sh = H - 33, te = '#1f9a94';
      legs({ hip: 21, top: 88, col: te, shoe: '#f4efe4', foot: 8, cuff: 10 });
      part(torso(H, 25, 24, 24.5, 72), te, { sh: 5 }); part([[-6.5, sh + 4, 1], [6.5, sh + 4, 1], [0, sh - 12, 1]], dark(S, .18), { sh: 0 }); line([[-7, sh + 4], [0, sh - 12.6], [7, sh + 4]], '#157a77', 1.4);
      box(6, sh - 34, 11, 10, 1, '#25aba4', { sh: 1 }); c.fillStyle = '#f2c14b'; c.fillRect(8, sh - 26, 1, 5); c.fillStyle = '#e4503c'; c.fillRect(10.4, sh - 26, 1, 5);
      head({ x: 0, y: H - 14, w: 21, h: 26, skin: S, jaw: .88, chin: .48, age: .4, nl: 6.4, nw: 3.7, brow: '#20100f', bt: 1.5, lips: '#a8483d', smile: .95, mw: 4.8, iris: '#2b1510', neck: 7, bags: .22, lid: .9,
        back(hw, hh) { dot(2, hh * 1.36, 7.6, '#1d1122'); part([[-hw - 1.4, -2], [-hw - 1.6, hh * .7], [0, hh * 1.24], [hw + 1.6, hh * .7], [hw + 1.4, -2]], '#1d1122', { sh: 0 }); },
        front(hw, hh) { part([[-hw - .7, -.4, 1], [-hw - 1, hh * .7], [0, hh * 1.18], [hw + 1, hh * .7], [hw + .7, -.4, 1], [hw * .82, hh * .42], [hw * .1, hh * .74], [-hw * .72, hh * .46]], '#2a1830', { sh: 2.4 });
          c.save(); c.translate(-hw - .2, hh * .34); for (let i = 0; i < 5; i++) { c.rotate(1.257); part([[0, 0], [2.4, 1.9], [5.2, .4], [3, -1.7]], '#fff7ea', { sh: .8, shc: '#f3a85c', sha: .5 }); } dot(0, 0, 1.6, '#f6b32e'); c.restore(); } });
      line([[-7, sh + 3], [-3, sh - 18], [0, sh - 27]], '#f6c945', 1.1); line([[7, sh + 3], [3, sh - 18], [0, sh - 27]], '#f6c945', 1.1); box(-3.6, sh - 38, 7.2, 10, .8, '#fff', { sh: .6, sha: .3 }); dot(-.6, sh - 32, 1.8, S);
      arm([22, sh - 7], [32, sh - 31], [15, sh - 46], dark(te, .12), S, { bare: 1, w: 7.6, ang: 2.9, flip: -1 });
      c.save(); c.translate(-12, sh - 50); c.rotate(.16); box(-11, -15, 23, 30, 1, '#8a5a35', { sh: 1 }); paper(.5, -1.4, 20, 25, 0); box(-4, 12, 9, 3.6, 1, '#b7bcc8', { sh: 1 }); c.restore();
      arm([-22, sh - 7], [-33, sh - 32], [-15, sh - 56], te, S, { bare: 1, w: 7.6, grip: 1 });
    },
    milo() { // eleven
      const S = '#9a5f3c', H = 143, sh = H - 30;
      for (const s of [-1, 1]) { shoe(s * 8, 1, s, '#e8503a', 14, 5.4); part([[s * 4.6, 6, 1], [s * 11, 6, 1], [s * 11.6, 30], [s * 10, 48, 1], [s * 3, 48, 1]], S, { sh: 2 }); c.fillStyle = '#fdf6e8'; c.fillRect(Math.min(s * 4.6, s * 11), 6, 6.4, 8); }
      box(4.8, 31, 5.4, 2.6, 1, '#f3cf9a', { sh: 0 });
      part([[-13, 68, 1], [13, 68, 1], [15, 40, 1], [2, 40, 1], [0, 56, 1], [-2, 40, 1], [-15, 40, 1]], '#3a5fae', { sh: 3 });
      part(torso(H, 15.6, 13, 13.4, 62, { neckY: 29, nk: 5 }), '#fbe9c8', { sh: 3.4, in: () => stripes(-30, 30, 58, 120, 6.4, 3.2, '#e8503a') });
      head({ x: 0, y: H - 13.5, w: 18.4, h: 24, skin: S, jaw: .8, chin: .4, nl: 5, nw: 2.4, es: 1.22, brow: '#23120f', bt: .9, by: 4.6, ba: .5, smile: .9, mw: 4.4, open: .5, gap: 1, iris: '#3a1d10', neck: 3.9, ear: 1.25, ey: .4,
        back(hw, hh) { for (let i = 0; i < 9; i++) { const a = 3.5 + i * -.42 * -1; dot(Math.cos(a) * (hw + 1), Math.sin(a) * 6 + 1, 3.4, '#2a1518'); } },
        front(hw, hh) { for (const [x, y] of [[-7, 5.4], [-4, 6.4], [-.6, 6], [3, 6.6], [6.4, 5.6]]) dot(x, y, 2.5, '#2a1518'); part([[-hw - 2, hh * .46, 1], [hw + 2, hh * .46, 1], [hw + 2.4, hh * 1.05], [hw * .4, hh * 1.62], [-hw * .4, hh * 1.62], [-hw - 2.4, hh * 1.05]], '#f4c430', { sh: 3, hi: 1.2, in: () => { for (const x of [-7, 0, 7]) part([[x - 1.4, hh * .9], [x, hh * 1.4], [x + 1.4, hh * .9], [x, hh * .76]], '#8c5a16', { sh: 0 }); } });
          line([[-hw - .6, hh * .46], [-hw * .6, -hh * .9], [0, -hh * 1.04], [hw * .6, -hh * .9], [hw + .6, hh * .46]], '#32406a', .9); } });
      arm([14, sh - 5], [20, sh - 24], [15, sh - 42], '#fbe9c8', S, { bare: 1, w: 4.4 });
      // the bent wheel
      c.save(); c.translate(-23, 47); c.rotate(-.25); const ring = r => { const p = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, k = r * (1 - .34 * Math.exp(-((a - 2.1) ** 2) * 3)) * (1 + .06 * Math.sin(a * 2)); p.push([Math.cos(a) * k, Math.sin(a) * k]); } return p; };
      for (let i = 0; i < 14; i++) { const p = ring(20)[(i * 26 / 14) | 0]; line([[0, 0], p], '#c9cfdb', .4); } c.beginPath(); trace(ring(21)); c.strokeStyle = '#2b2030'; c.lineWidth = 3; c.stroke(); c.beginPath(); trace(ring(18.8)); c.strokeStyle = '#d5dae4'; c.lineWidth = 1.3; c.stroke(); dot(0, 0, 2.4, '#8f98a8'); c.restore();
      arm([-14, sh - 5], [-24, sh - 21], [-23, sh - 41], '#fbe9c8', S, { bare: 1, w: 4.4, grip: 1 });
    },
    pilar() { // wedding dresses
      const S = '#d9a27c', H = 173, sh = H - 32;
      for (const s of [-1, 1]) shoe(s * 6, 1, s, '#b8332e', 13, 6);
      for (const s of [-1, 1]) part([[s * 3, 22, 1], [s * 9, 22, 1], [s * 7.4, 5, 1], [s * 4, 5, 1]], S, { sh: 1.4 });
      part([[-12.5, 106, 1], [12.5, 106, 1], [22, 80], [31, 18, 1], [16, 21], [0, 17], [-16, 21], [-31, 18, 1], [-22, 80]], '#e2a01f', { sh: 7, in: () => { for (const x of [-18, -9, 1, 10, 19]) line([[x * .4, 106], [x, 60], [x * 1.4, 16]], '#b9790f', .9); } });
      part(torso(H, 18, 12.4, 13, 102), '#2b2138', { sh: 3 }); part([[-6, sh + 8, 1], [6, sh + 8, 1], [7, sh - 1], [-7, sh - 1]], '#352a45', { sh: 2 });
      head({ x: 0, y: H - 13, w: 17, h: 26, skin: S, jaw: .74, chin: .34, age: .1, nl: 8.6, nw: 2.6, brow: '#1b1019', bt: 1.4, ba: -.5, lips: '#c2262e', mw: 3.9, iris: '#2e170f', lashes: 1, lashw: .95, neck: 4.6, blush: .2, lid: .85,
        back(hw, hh) { dot(-F * 5, hh * .7, 8, '#1b1019'); part([[-hw - .8, -3], [-hw - 1, hh * .6], [0, hh * 1.12], [hw + 1, hh * .6], [hw + .8, -3]], '#1b1019', { sh: 0 }); },
        front(hw, hh, t) { part([[-hw - .5, -1, 1], [-hw - .8, hh * .7], [0, hh * 1.09], [hw + .8, hh * .7], [hw + .5, -1, 1], [hw * .86, hh * .36], [t * .6, hh * .8, 1], [-hw * .8, hh * .36]], '#1b1019', { sh: 0, in: () => { line([[t * .6, hh * .8], [t * .4, hh * 1.1]], '#6b4d63', .5); line([[-7, hh * .5], [-4, hh * .86]], '#59405a', .7); } });
          for (const s of [-1, 1]) { line([[s * (hw + 1), -3], [s * (hw + 1), -4.4]], '#f2b63a', .5); c.beginPath(); c.arc(s * (hw + 1), -7, 2.6, 0, 7); c.strokeStyle = '#f2b63a'; c.lineWidth = 1; c.stroke(); } } });
      line([[-6.4, sh + 3], [-9, sh - 14], [-7, sh - 34]], '#ffe27a', 2.3); line([[6.4, sh + 3], [9.4, sh - 16], [8, sh - 42]], '#ffe27a', 2.3); for (let i = 0; i < 9; i++) line([[6.8 + i * .2, sh - 4 - i * 4], [8.4 + i * .16, sh - 4 - i * 4]], '#7a4b18', .35);
      arm([16, sh - 5], [27, sh - 24], [16, sh - 40], '#2b2138', S, { ang: 3, w: 4.2, flip: -1 }); dot(20.4, sh - 37.6, 3.2, '#d8432f'); for (const a of [.3, 1, 1.7, 2.3]) { line([[20.4, sh - 37.6], [20.4 + Math.cos(a) * 6, sh - 37.6 + Math.sin(a) * 6]], '#dfe4ee', .3); dot(20.4 + Math.cos(a) * 6, sh - 37.6 + Math.sin(a) * 6, .55, '#fff'); }
      part([[-31, sh - 37], [-14, sh - 33], [2, sh - 35, 1], [3, sh - 50], [-2, sh - 78], [-6, 34, 1], [-14, 38], [-22, 33], [-34, 37, 1], [-33, sh - 70]], '#fffaf2', { sh: 5, shc: '#b7a6cf', in: () => { for (const x of [-28, -21, -14, -7]) line([[x + 3, sh - 36], [x + 1, 70], [x - 1, 34]], '#dccfe3', .8); const r = rng(4); for (let i = 0; i < 26; i++) dot(-32 + r() * 32, 38 + r() * 14, .6, '#cfbcdc'); } });
      arm([-16, sh - 5], [-29, sh - 27], [-6, sh - 38], '#2b2138', S, { ang: .05, w: 4.2 });
    },
    casimir() { // films
      const S = '#efc3a4', H = 184, sh = H - 32, co = '#c99355';
      legs({ hip: 11, top: 90, col: '#2f3550', shoe: '#6b2f27', foot: 6, cuff: 8 });
      arm([20, sh - 6], [28, sh - 32], [23, sh - 58], dark(co, .12), S, { w: 6.4 });
      part([[-7, sh + 4, 1], [-16, sh + 1], [-22, sh - 8], [-20, sh - 40], [-26, 30, 1], [-3, 28, 1], [-1, sh - 40, 1], [2, 28, 1], [26, 30, 1], [20, sh - 40], [22, sh - 8], [16, sh + 1], [7, sh + 4, 1]], co, { sh: 6 });
      part([[-7, sh + 4, 1], [7, sh + 4, 1], [3, sh - 38, 1], [-3, sh - 38, 1]], '#f3ead9', { sh: 0, in: () => stripes(-10, 10, 90, 170, 4, 1.8, '#35506e') });
      part([[-7, sh + 5, 1], [-13, sh - 4], [-11, sh - 20, 1], [-2.6, sh - 40, 1]], lite(co, .16), { sh: 1 }); part([[7, sh + 5, 1], [13, sh - 4], [11, sh - 20, 1], [2.6, sh - 40, 1]], dark(co, .16), { sh: 1 });
      head({ x: 0, y: H - 13, w: 17.6, h: 27, skin: S, jaw: .74, chin: .36, nl: 7.8, nw: 2.5, brow: '#7a3b22', bt: 1.2, stubble: '#8a4526', smile: .5, mw: 3.7, iris: '#567a4a', neck: 4.8, by: 5,
        back(hw, hh) { part([[-hw - 1.6, hh * .5], [-hw - 3, -hh * .7], [-hw * .5, -hh * .9], [hw * .5, -hh * .9], [hw + 3, -hh * .7], [hw + 1.6, hh * .5]], '#8a4526', { sh: 3 }); },
        front(hw, hh, t, ey, ex, my, mx) { part([[-hw * .9, -4, 1], [-hw * .6, my + 2.4], [mx - 4, my + 3], [mx, my + 2.2], [mx + 4, my + 3], [hw * .6, my + 2.4], [hw * .9, -4, 1], [hw * .72, -hh * .84], [0, -hh * 1.12], [-hw * .72, -hh * .84]], '#8a4526', { sh: 2, in: () => { part([[mx - 3.2, my + .9], [mx, my + .5], [mx + 3.2, my + .9], [mx, my - 1.5]], '#d98f7c', { sh: 0 }); } });
          line([[mx - 2.8, my + .4], [mx, my - .1], [mx + 2.8, my + .4]], '#4a2018', .5);
          part([[-hw - 1, hh * .34, 1], [hw + 1, hh * .34, 1], [hw + 1, hh], [0, hh * 1.36], [-hw - 1, hh]], '#c8372c', { sh: 3, in: () => { for (let x = -10; x < 11; x += 2) line([[x, hh * .3], [x * .7, hh * 1.4]], '#9c261f', .6); } });
          specs(t, ey, ex, 3.9, '#2a1a1a', { w: .7, glass: 'rgba(240,140,30,.72)' }); } });
      c.save(); c.translate(-19, sh - 52); dot(0, 0, 15, '#8f98a8'); part(() => c.arc(0, 0, 14.2, 0, 7), '#c6ccd8', { sh: 4 }); for (let i = 0; i < 5; i++) dot(Math.cos(i * 1.257 + .3) * 7.4, Math.sin(i * 1.257 + .3) * 7.4, 3.2, '#8a92a5'); dot(0, 0, 2, '#6b7388'); c.restore();
      arm([-20, sh - 6], [-31, sh - 32], [-22, sh - 60], co, S, { w: 6.4, ang: -.2 });
    },
    pruitt() { // and Duchess
      const S = '#f2c6ae', H = 165, sh = H - 33, tw = '#7c7a4a';
      legs({ hip: 14, top: 84, col: '#6b5542', shoe: '#5a2f1f', foot: 5.4 });
      part(torso(H, 19.5, 17.5, 18, 70), tw, { sh: 4, in: () => { for (let x = -30; x < 30; x += 5) { line([[x, 60], [x, 140]], '#5f5e36', .5); } for (let y = 62; y < 140; y += 5) line([[-30, y], [30, y]], '#94925e', .5); } });
      part([[-5.4, sh + 5, 1], [5.4, sh + 5, 1], [2, sh - 14, 1], [-2, sh - 14, 1]], '#fdf6e8', { sh: 0 }); part([[0, sh], [-6, sh + 3.6, 1], [-6.4, sh - 3.4, 1], [0, sh - 1], [6.4, sh - 3.4, 1], [6, sh + 3.6, 1]], '#c03a4c', { sh: .8 });
      head({ x: 0, y: H - 14, w: 18.2, h: 26, skin: S, jaw: .76, chin: .38, age: 1, nl: 8, nw: 3.3, brow: '#fbf6ee', bt: 2, by: 4.2, ba: .55, smile: .2, mw: 3.4, iris: '#5d8ab0', neck: 5, ear: 1.5, blush: .5, lid: .8, es: .95,
        back(hw, hh) { for (const s of [-1, 1]) part([[s * hw * .7, 6], [s * (hw + 4.6), 4.4], [s * (hw + 5.4), -.6], [s * (hw + 2), -4.6], [s * hw * .8, -2]], '#fbf6ee', { sh: 1.6, shc: '#c9bcd2' }); },
        front(hw, hh, t, ey, ex) { c.globalAlpha = .5; dot(-3, hh * .74, 2.6, '#fff', 1.4); c.globalAlpha = 1; for (const x of [-2, 0, 2.4]) line([[x, hh], [x * 1.6 + 1.4, hh + 2.6]], '#efe6da', .4); specs(t, ey - .8, ex, 2.6, '#c79a3a', { w: .45, ry: .72 }); } });
      // Duchess
      const G = '#f3ece6', D = '#8d8797', y = sh - 34; part([[-17, y - 12], [-20, y + 2], [-12, y + 13], [0, y + 14], [14, y + 10], [21, y - 4], [18, y - 18], [6, y - 24], [-8, y - 22]], G, { sh: 5, shc: '#a99cba', in: () => { part([[4, y + 16], [24, y + 14], [26, y - 14], [10, y - 6]], D, { sh: 0 }); const r = rng(8); for (let i = 0; i < 24; i++) { const x = -16 + r() * 34, q = y - 20 + r() * 32; line([[x, q], [x - 1, q - 4]], '#c9bfd0', .4); } } });
      part([[17, y - 10], [27, y - 22], [28, y - 40], [23, y - 48], [20, y - 38], [16, y - 24]], D, { sh: 3 });
      c.save(); c.translate(-5, y + 17); for (const s of [-1, 1]) { part([[s * 3, 6, 1], [s * 9.6, 14.6, 1], [s * 10.6, 3, 1]], s > 0 ? D : G, { sh: 1 }); part([[s * 5.2, 7, 1], [s * 8.8, 11.6, 1], [s * 9.2, 4.6, 1]], '#f0a39c', { sh: 0 }); }
      part([[0, 8.6], [8, 7], [11.6, 0], [8, -6.4], [0, -8], [-8, -6.4], [-11.6, 0], [-8, 7]], G, { sh: 3, shc: '#a99cba', in: () => { part([[1, 10], [13, 9], [13, -3], [6, -1], [3, 4]], D, { sh: 0 }); } });
      for (const s of [-1, 1]) { const o = 1 - BL; part([[s * 4.6 - 2.7, .8, 1], [s * 4.6, .8 + 2 * o], [s * 4.6 + 2.7, .8, 1], [s * 4.6, .8 - 1.4 * o]], '#e6b422', { sh: 0 }); dot(s * 4.6, 1, .8, '#1a1018', 1.5 * o + .1); line([[s * 4.6 - 2.9, .8, 1], [s * 4.6, .9 + 2 * o], [s * 4.6 + 2.9, .8, 1]], '#3a2c3c', .5); for (const k of [0, 1.2]) line([[s * 4, -3 - k], [s * 14, -2.2 - k * 2.4]], '#fff', .25); }
      part([[-1.4, -1.6, 1], [1.4, -1.6, 1], [0, -3]], '#e07f86', { sh: 0 }); line([[-2.6, -4.8], [-.4, -4.2], [0, -3], [.4, -4.2], [2.6, -4.8]], '#7a6272', .5); c.restore();
      arm([18, sh - 7], [26, sh - 32], [2, sh - 54], dark(tw, .14), S, { ang: Math.PI - .1, flip: -1, w: 5.4 }); arm([-18, sh - 7], [-27, sh - 30], [-6, sh - 45], tw, S, { ang: -.1, w: 5.4 });
    },
    mayor() {
      const S = '#f0bfa6', H = 168, sh = H - 32, ye = '#f6c21f';
      for (const s of [-1, 1]) part([[s * 3, 62, 1], [s * 17, 62, 1], [s * 16, 12], [s * 21, 1, 1], [s * 3, 1, 1]], '#5a6b46', { sh: 4, in: () => { c.fillStyle = '#6b4427'; c.beginPath(); trace([[-30, 0, 1], [30, 0, 1], [30, 24], [14, 30], [4, 22], [-8, 31], [-20, 23], [-30, 27]]); c.fill(); } });
      part([[-7, sh + 4, 1], [-16, sh + 1], [-22, sh - 9], [-21, sh - 34], [-27, 46, 1], [27, 46, 1], [21, sh - 34], [22, sh - 9], [16, sh + 1], [7, sh + 4, 1]], ye, { sh: 6, hi: 1.4 });
      line([[0, sh - 4], [0, 47]], '#c78d0c', .8); buttons(2.6, sh - 26, 62, 4, '#fff6d6', 1.4); const r = rng(12); for (let i = 0; i < 26; i++) dot(-26 + r() * 52, 46 + r() * r() * 40, .6 + r() * 1.7, '#8a5a34');
      part([[-9, sh + 9], [-16, sh + 3], [-12, sh - 4], [0, sh - 9], [12, sh - 4], [16, sh + 3], [9, sh + 9]], '#d9a312', { sh: 3 });
      head({ x: 0, y: H - 13, w: 18.4, h: 25.5, skin: S, jaw: .82, chin: .44, age: .75, nl: 7.4, nw: 2.6, brow: '#8c8494', bt: 1.3, ba: .6, smile: -.1, mw: 4, lips: '#b9574f', iris: '#3d6a8a', neck: 5.2, bags: .3, blush: .5,
        back(hw, hh) { part([[-hw - 2.4, hh * .6], [-hw - 3.4, -hh * .4], [-hw - 1.6, -hh * .92, 1], [hw + 1.6, -hh * .92, 1], [hw + 3.4, -hh * .4], [hw + 2.4, hh * .6]], '#a9a2b4', { sh: 3 }); },
        front(hw, hh, t) { part([[-hw - 2.4, -hh * .5, 1], [-hw - 2.6, hh * .6], [-hw * .3, hh * 1.18], [hw * .5, hh * 1.14], [hw + 2.6, hh * .6], [hw + 2.4, -hh * .5, 1], [hw * .8, -1], [hw * .74, hh * .42], [-hw * .1, hh * .66], [-hw * .74, hh * .3], [-hw * .84, -1]], '#c4bdcc', { sh: 2.6, in: () => { for (const x of [-6, -3, 0, 3, 6]) line([[t * .4, hh * 1.1], [x * 1.4, hh * .6], [x * 1.7, 0]], '#938ba0', .4); } }); for (const [x, y] of [[-10.6, -9], [10.2, -10]]) part([[x, y], [x - .9, y - 2.4], [x, y - 3.4], [x + .9, y - 2.4]], '#9fd4e6', { sh: 0 }); } });
      const ch = []; for (let i = 0; i <= 12; i++) { const a = i / 12; ch.push([-15 + 30 * a, sh + 1 - Math.sin(a * Math.PI) * 26]); } for (const p of ch) { dot(p[0], p[1], 2.1, '#a8690c'); dot(p[0], p[1], 1.5, '#ffd95a'); } dot(0, sh - 30, 5, '#a8690c'); dot(0, sh - 30, 4.1, '#ffd95a'); dot(0, sh - 30, 2.2, '#2f55b5');
      arm([20, sh - 7], [31, sh - 30], [22, sh - 52], '#dba80f', S, { w: 6.4 }); 
      c.save(); c.translate(-20, sh - 58); c.rotate(-.06); for (let i = 0; i < 7; i++) box(-13 + (i * 7 % 3), -11 + i * 3, 27, 2.8, .4, i % 3 === 1 ? '#f3b9a4' : '#fdf6e8', { sh: 1.6, sha: .35 }); line([[-1, -12], [-1, 11]], '#a33d2c', .8); line([[-13, -1], [14, -1]], '#a33d2c', .8); c.restore();
      arm([-20, sh - 7], [-33, sh - 31], [-24, sh - 54], ye, S, { w: 6.4, ang: -.3, grip: 1 });
    },
    twins() { // side by side, facing away from each other
      const S = '#f6cdb4', one = (ox, f, he) => { c.save(); c.translate(ox, 0); const keep = F; F = f; const H = 171, sh = H - 32, g = he ? '#2f7a55' : '#d9563a';
        legs({ hip: 10.5, top: 92, col: he ? '#3c2f4e' : '#3c2f4e', shoe: '#8a3f24', foot: 4, cuff: 7 });
        part([[-6, sh + 4, 1], [-13, sh + 1], [-17.5, sh - 7], [-15, sh - 34], [-19, 56, 1], [19, 56, 1], [15, sh - 34], [17.5, sh - 7], [13, sh + 1], [6, sh + 4, 1]], g, { sh: 4.6 }); line([[f * 3, sh - 2], [f * 3, 57]], dark(g, .3), .7); buttons(f * 5.6, sh - 14, 74, 4, '#f3d79a', 1.2);
        head({ x: f * 1.4, y: H - 13, w: 16.4, h: 26, skin: S, jaw: .72, chin: .34, turn: 2.9, nl: 7.4, nw: 2.3, brow: '#b0501f', bt: 1.1, by: 4.4, ba: -.7, smile: -.55, mw: 3, freckles: 1, iris: '#4f8f86', neck: 4.4, lid: .8, blush: .4,
          back(hw, hh) { if (!he) part([[-hw - 1.6, hh * .6], [-hw - 3, -hh * .8], [-hw - 1, -hh * 1.7, 1], [hw + 1, -hh * 1.7, 1], [hw + 3, -hh * .8], [hw + 1.6, hh * .6]], '#c4511c', { sh: 3 }); else part([[-hw - .8, 0], [-hw - .8, hh * .8], [hw + .8, hh * .8], [hw + .8, 0]], '#c4511c', { sh: 0 }); },
          front(hw, hh, t) { part([[-hw - .9, he ? 0 : -hh * .3, 1], [-hw - 1.3, hh * .7], [-hw * .3, hh * 1.2], [hw * .6, hh * 1.14], [hw + 1.3, hh * .66], [hw + .9, he ? 0 : -hh * .3, 1], [hw * .8, hh * .36], [f * hw * .3, hh * .6], [-hw * .8, hh * .36]], '#d9622a', { sh: 2.4, in: () => { for (let i = -3; i < 4; i++) line([[f * -3, hh * 1.1], [i * 2.6, hh * .5]], '#b0471a', .4); } }); } });
        // folded arms
        arm([f * 15, sh - 6], [f * 20, sh - 29], [-f * 4, sh - 28], dark(g, .1), S, { w: 4.8, ang: f > 0 ? Math.PI : 0, noHand: 1 }); arm([-f * 15, sh - 6], [-f * 19, sh - 26], [f * 8, sh - 24], g, S, { w: 4.8, ang: f > 0 ? 0 : Math.PI, flip: f });
        F = keep; c.restore(); };
      one(-25, -1, 0); one(25, 1, 1);
    },
    yusuf() { // eleven years of receipts
      const S = '#c98d62', H = 171, sh = H - 32;
      legs({ hip: 16, top: 88, col: '#4b5a78', shoe: '#2f2430', foot: 6 });
      part(torso(H, 21.5, 20, 19.5, 78), '#e9dcc0', { sh: 4, in: () => { stripes(-30, 30, 70, 145, 6, 1.6, '#c4553a'); stripes(-30, 30, 70, 145, 6, 1.4, 'rgba(40,90,110,.55)', 1); } });
      part([[-8, sh + 3, 1], [-17, sh + 1], [-19, sh - 14], [-21, sh - 34], [-20, 76, 1], [-6, 76, 1], [-4, sh - 26]], '#6a3a26', { sh: 3 }); part([[8, sh + 3, 1], [17, sh + 1], [19, sh - 14], [21, sh - 34], [20, 76, 1], [6, 76, 1], [4, sh - 26]], '#572e20', { sh: 3 });
      head({ x: 0, y: H - 13, w: 19, h: 25.6, skin: S, jaw: .84, chin: .44, age: .45, nl: 8.6, nw: 3.1, brow: '#241618', bt: 1.9, by: 4.2, ba: .3, smile: .35, mw: 4, stubble: '#3a2a35', iris: '#2f1a10', neck: 6.4, bags: .25, ear: 1.15,
        back(hw, hh) { part([[-hw - .9, -2], [-hw - 1, hh * .6], [hw + 1, hh * .6], [hw + .9, -2]], '#4b434e', { sh: 0 }); },
        front(hw, hh, t) { part([[-hw - 1.6, hh * .42, 1], [hw + 1.6, hh * .42, 1], [hw + 3, hh * .8], [hw * .8, hh * 1.2], [-hw * .7, hh * 1.22], [-hw - 3, hh * .84]], '#7f8a94', { sh: 3, in: () => { for (let x = -14; x < 14; x += 2.6) { line([[x, hh * .4], [x + 1.4, hh * 1.3]], '#687380', .4); line([[-14, hh * .3 + (x + 14) * .35], [14, hh * .3 + (x + 14) * .35]], '#98a3ac', .3); } } });
          part([[-hw - 1 + F * 2, hh * .46, 1], [hw + 1 + F * 2, hh * .46, 1], [hw * .8 + F * 3.4, hh * .2], [-hw * .5 + F * 3.4, hh * .2]], '#5b6670', { sh: 1 }); } });
      const y = sh - 52; for (let i = 0; i < 17; i++) { const r = rng(20 + i), x = -15 + r() * 30; paper(x, y + 19 + r() * 9, 4.6 + r() * 3, 14, (r() - .5) * 1.1, ['#fffaf0', '#fdeec9', '#f7d9d0', '#e6f0ea'][i % 4], 4); }
      box(-19, y - 2, 38, 19, .8, '#d8432f', { sh: 5 }); box(-20.4, y + 13, 41, 5, .8, '#e8604a', { sh: 5 }); c.fillStyle = '#fdf0d8'; c.fillRect(-11, y + 2, 18, 7); 
      arm([-20, sh - 7], [-29, sh - 32], [-15, y + 1], '#e2cfae', S, { w: 5.8, ang: -.2 }); arm([20, sh - 7], [29, sh - 32], [15, y + 1], '#cdb998', S, { w: 5.8, ang: Math.PI + .2, flip: -1 });
      line([[10, y + 22], [19, y + 8], [17, y - 16], [21, y - 34]], '#fffaf0', 3.6); for (let i = 0; i < 9; i++) line([[17.2, y + 4 - i * 3.6], [19, y + 4 - i * 3.6]], 'rgba(60,30,70,.5)', .4);
    },
    ren() { // the band broke up
      const S = '#edbd98', H = 170, sh = H - 31;
      c.save(); c.translate(15, sh - 20); c.rotate(-.42); box(-3, 10, 6, 48, 1, '#5b3320', { sh: 2 }); box(-4.4, 56, 8.8, 14, 1.4, '#3a2030', { sh: 2 }); for (const s of [-1, 1]) for (const y of [59, 63, 67]) dot(s * 5.6, y, 1.1, '#d5dae4'); part([[-12, 12], [0, 15], [12, 12], [11, -2], [17, -16], [10, -32], [-10, -32], [-17, -16], [-11, -2]], '#25b3c2', { sh: 4 }); c.restore();
      legs({ hip: 11.5, top: 86, col: '#2a2434', shoe: '#f4efe4', foot: 6, cuff: 6.4 }); part([[4, 44, 1], [11, 46], [12, 40], [5, 39]], S, { sh: 0 });
      part(torso(H, 15, 12, 12, 82), '#f7f0e2', { sh: 2 }); 
      const J = '#f05a8c'; for (const s of [-1, 1]) part([[s * 6, sh + 3, 1], [s * 18, sh + 1], [s * 25, sh - 14], [s * 24, sh - 40], [s * 18, sh - 47, 1], [s * 7, sh - 46, 1], [s * 4.4, sh - 20]], s === F ? dark(J, .14) : J, { sh: 4 }); for (const s of [-1, 1]) part([[s * 6.6, sh - 44, 1], [s * 19, sh - 45, 1], [s * 17.6, sh - 51, 1], [s * 7, sh - 50, 1]], '#2a2434', { sh: 1, in: () => stripes(-26, 26, sh - 52, sh - 44, 2.4, 1, '#f6c945') });
      head({ x: 0, y: H - 13, w: 17, h: 25.4, skin: S, jaw: .74, chin: .32, nl: 6, nw: 2.1, brow: '#4a2b22', bt: .8, ba: .8, smile: -.4, mw: 3.2, lips: '#c9685f', iris: '#3a2218', neck: 4.4, eyeshade: '#3a2348', lashw: 1.1, lid: .82, etilt: .25,
        back(hw, hh) { part([[-hw - 1.8, hh * .5], [-hw - 3, -hh * .7], [-hw - 4.4, -hh * 1.6, 1], [-hw * .4, -hh * 1.24], [hw * .4, -hh * 1.24], [hw + 4.4, -hh * 1.6, 1], [hw + 3, -hh * .7], [hw + 1.8, hh * .5]], '#e9d59a', { sh: 3 }); },
        front(hw, hh, t, ey, ex) { for (const s of [-1, 1]) { c.globalAlpha = .6; line([[s * ex + t, ey - 1.4], [s * ex + t + .5, ey - 5], [s * ex + t + .1, ey - 6.6]], '#3a2348', .8); c.globalAlpha = 1; } part([[-hw - 1, 0, 1], [-hw - 1.6, hh * .8], [-hw * .5, hh * 1.36, 1], [0, hh * 1.18], [hw * .7, hh * 1.4, 1], [hw + 1.8, hh * .7], [hw + 1, 0, 1], [hw * .8, hh * .3, 1], [hw * .5, hh * .5, 1], [hw * .22, hh * .26, 1], [-hw * .1, hh * .5, 1], [-hw * .4, hh * .28, 1], [-hw * .66, hh * .46, 1]], '#f4e3b0', { sh: 2, in: () => { part([[-12, hh * .9], [12, hh * .9], [10, hh * 1.5], [-10, hh * 1.5]], '#6b4630', { sh: 0 }); } }); dot(hw + 1.2, -3.4, .8, '#d5dae4'); dot(-hw - 1.2, -3.4, .8, '#d5dae4'); } });
      line([[-13, sh], [2, sh - 24], [14, sh - 40]], '#f6c945', 2.2);
      arm([21, sh - 9], [28, sh - 32], [16, sh - 50], dark(J, .16), S, { w: 7, ang: 3.5 }); arm([-21, sh - 9], [-29, sh - 32], [-17, sh - 51], J, S, { w: 7, ang: -.4 });
    },
    anand() { // comet
      const S = '#8d5635', H = 163, sh = H - 32, co = '#2b3f8f';
      legs({ hip: 15, top: 70, col: '#7a5a78', shoe: '#a85a2a', foot: 6 });
      part([[-7, sh + 5, 1], [-17, sh + 2], [-24, sh - 9], [-24, sh - 40], [-23, 58], [0, 55], [23, 58], [24, sh - 40], [24, sh - 9], [17, sh + 2], [7, sh + 5, 1]], co, { sh: 6, hi: 1, in: () => { for (let y = 66; y < 140; y += 13) line([[-28, y], [0, y - 3], [28, y]], '#1c2a69', 1.1); } }); line([[0, sh], [0, 56]], '#f3b63c', 1);
      head({ x: 0, y: H - 13, w: 18, h: 25.6, skin: S, jaw: .8, chin: .4, age: .5, nl: 7.4, nw: 2.9, brow: '#2a1518', bt: 1.4, ba: .5, by: 4.6, smile: 1, mw: 4.4, lips: '#a8504a', iris: '#2b1510', es: 1.12, neck: 5, blushc: '#c4402c',
        back(hw, hh) { part([[-hw - 1, -3], [-hw - 1.4, hh * .6], [0, hh * 1.14], [hw + 1.4, hh * .6], [hw + 1, -3]], '#2a1a26', { sh: 0 }); },
        front(hw, hh, t, ey, ex) { part([[-hw - .7, -2, 1], [-hw - 1.1, hh * .7], [0, hh * 1.13], [hw + 1.1, hh * .7], [hw + .7, -2, 1], [hw * .84, hh * .4], [t * .3, hh * .82, 1], [-hw * .8, hh * .4]], '#33222f', { sh: 0, in: () => { part([[t * .3, hh * 1.2], [t * .3 + 2.6, hh * 1.1], [8, hh * .5], [9.4, -2], [6, hh * .3]], '#d9d1dc', { sh: 0 }); } });
          part([[-hw - 1, hh * .5, 1], [hw + 1, hh * .5, 1], [hw + .8, hh * .74, 1], [-hw - .8, hh * .74, 1]], '#e4503c', { sh: 1 }); box(t - 4, hh * .44, 8, 5.4, 1.6, '#3a3646', { sh: 1 }); dot(t, hh * .65, 2.2, '#fff3b8'); specs(t, ey, ex, 3, '#7a3f8a', { w: .7, sq: 1 }); } });
      part([[-10, sh + 6], [-14, sh - 6], [-13, sh - 26], [-9, sh - 44], [-6, sh - 44], [-7, sh - 26], [-6, sh - 4]], '#33222f', { sh: 1.4, in: () => { for (let i = 0; i < 9; i++) line([[-15, sh - i * 5], [-10, sh - 4 - i * 5], [-5, sh - i * 5]], '#55404e', .7); } }); dot(-7.6, sh - 45, 1.8, '#e4503c');
      arm([21, sh - 9], [32, sh - 33], [14, sh - 44], dark(co, .14), S, { w: 7.4, ang: 2.9, flip: -1, grip: 1 }); c.save(); c.translate(8, sh - 44); c.rotate(.1); box(-4.6, -13, 9.2, 26, 2, '#d8432f', { sh: 2.4, hi: 1 }); box(-4.8, 11, 9.6, 5, 1.4, '#c6ccd8', { sh: 2 }); box(-4.6, -3, 9.2, 5, 0, '#fdf0d8', { sh: 2.4 }); c.restore();
      arm([-21, sh - 9], [-32, sh - 24], [-28, sh + 6], co, S, { w: 7.4, ang: 1.2 });
    },
    vera() { // ninety-two
      const S = '#f4cdb8', H = 149, sh = H - 31, m = '#c2267a';
      for (const s of [-1, 1]) { shoe(s * 5, 1, s, '#3a2030', 11, 4.6); part([[s * 3.2, 5, 1], [s * 7.4, 5, 1], [s * 7.6, 30, 1], [s * 2.6, 30, 1]], '#d8a98f', { sh: 1.2 }); }
      part([[-6, sh + 3, 1], [-14, sh], [-18.5, sh - 9], [-17, sh - 34], [-22, 24, 1], [22, 24, 1], [17, sh - 34], [18.5, sh - 9], [14, sh], [6, sh + 3, 1]], m, { sh: 5 }); line([[0, sh - 6], [0, 25]], dark(m, .3), .7); buttons(2.8, sh - 16, 46, 4, '#ffd95a', 1.6);
      part([[-7, sh + 7], [-15, sh], [-11, sh - 8], [0, sh - 12], [11, sh - 8], [15, sh], [7, sh + 7]], '#f3e4ee', { sh: 3, shc: '#a98cc4' });
      head({ x: F * 1.5, y: H - 14, w: 17.4, h: 24, skin: S, jaw: .74, chin: .34, age: 1, nl: 7.4, nw: 2.7, brow: '#cbb9c6', bt: .8, by: 4.6, ba: .3, smile: .7, mw: 3.6, lips: '#d2263f', iris: '#3c78b8', es: 1.02, lid: .86, neck: 3.8, blush: .6, blushc: '#ea5f7a', ear: 1.2,
        back(hw, hh) { for (let i = 0; i < 13; i++) { const a = -.5 + i * .345; dot(Math.cos(a) * (hw + 1.4), Math.sin(a) * (hh - .6) + 1.6, 4.2, '#efe8f4'); } },
        front(hw, hh, t) { for (const [x, y, r] of [[-8, 6, 3.2], [-5, 9, 3.6], [-.5, 10.4, 3.8], [4, 9.4, 3.6], [8, 6, 3.2], [-2.4, 7.8, 2.6], [2, 7.6, 2.6]]) { dot(x, y, r, '#fbf7fd'); line([[x - r * .5, y], [x, y + r * .5], [x + r * .4, y]], '#cbbcd8', .5); } for (const s of [-1, 1]) dot(s * (hw + 1.1), -3.4, 1.3, '#ffd95a'); part([[3, 12.4], [8, 15], [11, 11.6], [7, 10]], '#c2267a', { sh: 1 }); } });
      arm([16, sh - 8], [23, sh - 27], [24, sh - 46], dark(m, .14), S, { w: 5, grip: 1 }); line([[24, 2], [24.6, sh - 45], [22, sh - 41], [18, sh - 43]], '#6b3a1f', 2.2);
      line([[-17, sh - 38], [-20, sh - 48]], '#2a1a38', 1.2); line([[-25, sh - 38], [-24, sh - 48]], '#2a1a38', 1.2); box(-36, 38, 28, 26, 4, '#2f7f8a', { sh: 5, hi: 1 }); dot(-22, 61, 2.2, '#ffd95a'); line([[-35, 56], [-9, 56]], '#1f5f69', .8);
      arm([-16, sh - 8], [-26, sh - 24], [-21, sh - 38], m, S, { w: 5, grip: 1 });
    },
    kit() { // nineteen, his dad's jacket
      const S = '#e8b98e', H = 183, sh = H - 31, j = '#f2b41f';
      legs({ hip: 12, top: 94, col: '#4a5170', shoe: '#f4efe4', foot: 5, cuff: 6.6 });
      part(torso(H, 15, 12, 12, 86), '#fdf8ee', { sh: 2 });
      for (const s of [-1, 1]) part([[s * 5.6, sh + 4, 1], [s * 18, sh + 2], [s * 25, sh - 6], [s * 23, sh - 40], [s * 24, 72, 1], [s * 3, 74, 1], [s * 2.4, sh - 30, 1]], s === F ? dark(j, .1) : j, { sh: 4 }); for (const s of [-1, 1]) part([[s * 5.8, sh + 5, 1], [s * 12, sh - 6, 1], [s * 9.4, sh - 10, 1], [s * 2.4, sh - 32, 1]], lite(j, .22), { sh: 1 });
      dot(4, 92, 1.4, '#7a4b18'); part([[-1.7, sh - 2, 1], [1.7, sh - 2, 1], [2.2, sh - 30], [0, sh - 34, 1], [-2.2, sh - 30]], '#3c6fc4', { sh: .8 });
      head({ x: 0, y: H - 13, w: 16.6, h: 25.6, skin: S, jaw: .72, chin: .32, nl: 6.4, nw: 2.4, brow: '#1d1420', bt: .9, by: 4.8, ba: .9, smile: .25, mw: 3.4, iris: '#20120e', neck: 4, ear: 1.9, es: 1.05, etilt: .3,
        front(hw, hh, t) { part([[-hw - 1.2, .4, 1], [-hw - 2, hh * .8], [-hw * .2, hh * 1.3], [hw * .8, hh * 1.16], [hw + 1.8, hh * .6], [hw + 1.2, .4, 1], [hw * .88, hh * .34, 1], [hw * .3, hh * .44], [-hw * .3, hh * .38], [-hw * .86, hh * .32, 1]], '#1d1420', { sh: 0, in: () => { line([[-6, hh * .5], [-4, hh], [1, hh * 1.2]], '#5a4866', .9); line([[-3, hh * .5], [-1, hh], [4, hh * 1.1]], '#4a3a56', .7); } }); line([[2, hh * 1.2], [3.4, hh * 1.44]], '#1d1420', 1); for (const [x, y] of [[-5, -4.6], [4.6, -5.4], [-3.6, 6.4]]) dot(x + t * .4, y - (y > 0 ? 2.6 : 0), .5, '#d9664c'); } });
      line([[-5, sh + 2], [-2, sh - 24]], '#e4503c', 1); line([[5, sh + 2], [-1, sh - 24]], '#e4503c', 1); box(-6, sh - 36, 9, 12, .8, '#fff', { sh: .6, sha: .3 }); dot(-1.5, sh - 29, 2.4, '#f2b41f');
      arm([20, sh - 7], [27, sh - 33], [24, sh - 60], dark(j, .16), S, { w: 6.2 }); arm([-20, sh - 7], [-29, sh - 29], [-13, sh - 47], j, S, { w: 6.2, ang: .3 });
    },
    bram() { // claims, thirty-one years
      const S = '#5d3424', H = 177, sh = H - 33, k = '#a8623a';
      legs({ hip: 20, top: 88, col: '#4d4636', shoe: '#3a2018', foot: 7.4, cuff: 9 });
      part(torso(H, 24, 24.5, 23, 74), '#f0e0bd', { sh: 3 }); part([[-2, sh, 1], [2, sh, 1], [3.2, sh - 26], [0, sh - 32, 1], [-3.2, sh - 26]], '#2f7a55', { sh: 1 });
      for (const s of [-1, 1]) part([[s * 7, sh + 4, 1], [s * 17, sh + 1], [s * 24, sh - 7], [s * 26, sh - 36], [s * 25, 70, 1], [s * 1.4, 70, 1], [s * 2, sh - 38, 1]], s === F ? dark(k, .1) : k, { sh: 5, in: () => { for (let x = -30; x < 30; x += 2.4) line([[x, 72], [x, 80]], dark(k, .3), .5); for (let y = 84; y < 140; y += 3) line([[-30, y], [30, y]], dark(k, .16), .35); } });
      buttons(-3.4, sh - 44, 82, 3, '#5a2f1a', 1.5); box(9, sh - 30, 10, 10, 1, dark(k, .22), { sh: 0 }); for (const [x, q] of [[11, '#d8432f'], [13.4, '#2f55b5'], [15.8, '#1d1420']]) { c.fillStyle = q; c.fillRect(x, sh - 22, 1.3, 7); }
      head({ x: 0, y: H - 13.5, w: 20.4, h: 27, skin: S, jaw: .86, chin: .46, age: .6, nl: 7.2, nw: 3.8, brow: '#d5cdd2', bt: 1.6, by: 4.4, ba: .75, smile: .3, mw: 4.2, iris: '#23100c', neck: 7, blushc: '#8a2f22', bags: .3, lid: .86,
        front(hw, hh, t, ey, ex, my, mx) { part([[-hw - .3, 3, 1], [-hw - .4, hh * .6], [-hw * .4, hh * 1.05], [hw * .4, hh * 1.05], [hw + .4, hh * .6], [hw + .3, 3, 1], [hw * .84, hh * .5], [0, hh * .74], [-hw * .84, hh * .5]], '#cfc6cd', { sh: 1.6 });
          part([[-hw * .99, 0, 1], [-hw * .72, my + 2.4], [mx - 4.6, my + 3.2], [mx, my + 2.4], [mx + 4.6, my + 3.2], [hw * .72, my + 2.4], [hw * .99, 0, 1], [hw * .84, -hh * .78], [0, -hh * 1.16], [-hw * .84, -hh * .78]], '#d9d1d6', { sh: 2.6, in: () => { part([[mx - 3.6, my + 1], [mx, my + .8], [mx + 3.6, my + 1], [mx, my - 1.7]], '#8a4a3c', { sh: 0 }); } }); line([[mx - 3.2, my + .4], [mx, my - .1], [mx + 3.2, my + .4]], '#3a1a14', .6); specs(t, ey - .6, ex, 3.3, '#8a5a2a', { w: .8, ry: .8 }); } });
      arm([22, sh - 8], [33, sh - 34], [20, sh - 54], dark(k, .14), S, { w: 7.4, ang: 3.4 }); arm([-22, sh - 8], [-34, sh - 32], [-13, sh - 46], k, S, { w: 7.4, ang: .1, grip: 1 }); paper(-6, sh - 45, 15, 21, -.12, '#fdf6e8', 7); hand([-14, sh - 47], .1, S, 1);
    },
    odile() { // accounts
      const S = '#f3d0ba', H = 166, sh = H - 32;
      for (const s of [-1, 1]) { shoe(s * 5.4, 1, s, '#c21f3a', 12, 5.6); part([[s * 3, 5, 1], [s * 8, 5, 1], [s * 8.4, 40, 1], [s * 2.4, 40, 1]], '#2a1d2e', { sh: 1.4 }); }
      part([[-14.5, 100, 1], [14.5, 100, 1], [17, 74], [14, 34, 1], [-14, 34, 1], [-17, 74]], '#a3142f', { sh: 5 });
      part(torso(H, 18.6, 13.4, 14.6, 92), '#241a2e', { sh: 3 }); part([[-6, sh + 7, 1], [6, sh + 7, 1], [7.4, sh - 1], [-7.4, sh - 1]], '#2f2340', { sh: 2 });
      head({ x: 0, y: H - 13, w: 17.4, h: 26, skin: S, jaw: .76, chin: .36, age: .65, nl: 8.6, nw: 2.3, brow: '#7c7284', bt: .9, by: 5.2, ba: -.6, smile: -.2, mw: 3.5, lips: '#c21f3a', iris: '#4f6f5a', neck: 4.4, lid: .82, blush: .2, etilt: .1,
        back(hw, hh) { part([[-hw - 3, hh * .6], [-hw - 3.8, -hh * .3], [-hw - 3.4, -hh * .86, 1], [hw + 3.4, -hh * .86, 1], [hw + 3.8, -hh * .3], [hw + 3, hh * .6]], '#c5c3d2', { sh: 3 }); },
        front(hw, hh, t, ey, ex) { part([[-hw - 3.4, -hh * .86, 1], [-hw - 3.8, hh * .3], [-hw * .5, hh * 1.2], [hw * .5, hh * 1.2], [hw + 3.8, hh * .3], [hw + 3.4, -hh * .86, 1], [hw * .82, -hh * .7, 1], [hw * .86, hh * .36, 1], [-hw * .86, hh * .36, 1], [-hw * .82, -hh * .7, 1]], '#e6e4ee', { sh: 2.6, shc: '#8d87a8', in: () => { for (let x = -8; x < 9; x += 1.7) line([[x * .6, hh * 1.15], [x, hh * .4]], '#bdb9cd', .35); line([[-hw - 2, hh * .4], [-hw - 1.4, -hh * .8]], '#fff', .8); } }); specs(t, ey, ex, 3.7, '#e0243f', { w: 1.25, sq: 1 }); c.save(); c.translate(7, hh * .7); c.rotate(.5); box(-7, -.7, 15, 1.4, .3, '#f3b63c', { sh: 0 }); part([[8, -.7, 1], [8, .7, 1], [10.4, 0, 1]], '#f3dcc0', { sh: 0 }); c.restore(); } });
      for (let i = 0; i <= 10; i++) { const a = i / 10; dot(-9 + 18 * a, sh - Math.sin(a * Math.PI) * 13, 2.3, '#a3142f'); dot(-9 + 18 * a - .5, sh - Math.sin(a * Math.PI) * 13 + .5, 1.5, '#ea3b55'); }
      arm([17, sh - 6], [25, sh - 29], [6, sh - 40], '#1d1426', S, { w: 4.4, ang: 3, flip: -1 });
      c.save(); c.translate(-6, sh - 40); c.rotate(.12); box(-11, -14, 22, 28, 1.4, '#c21f3a', { sh: 3 }); box(-8, 2, 16, 7, .5, '#fbeedd', { sh: 0 }); line([[-6, 6.4], [5, 6.4]], '#7c4a58', .6); c.fillStyle = '#7d1026'; c.fillRect(-11, -14, 2.6, 28); c.restore();
      arm([-17, sh - 6], [-26, sh - 28], [-14, sh - 48], '#241a2e', S, { w: 4.4, ang: .1 });
    },
    teo() { // the kitchen
      const S = '#b9764c', H = 194, sh = H - 34;
      legs({ hip: 24, top: 92, col: '#5d5570', shoe: '#2a2030', foot: 10, cuff: 11, in: () => { stripes(-50, 50, 0, 110, 4, 2, 'rgba(255,255,255,.22)', 1); stripes(-50, 50, 0, 110, 4, 2, 'rgba(30,10,50,.2)'); } });
      part(torso(H, 31, 33, 31, 80), '#fffaf2', { sh: 7, shc: '#b9a4c8' }); for (const s of [-1, 1]) buttons(s * 7, sh - 16, 94, 5, '#ef6f8f', 1.7); line([[-14, sh - 2], [-11, sh - 30], [-11, 82]], '#d8c8de', .8);
      part([[-10, sh + 6], [-13, sh - 1], [-3, sh - 9], [2, sh - 18, 1], [5, sh - 9], [13, sh - 1], [10, sh + 6]], '#ef6f8f', { sh: 2.4 });
      head({ x: 0, y: H - 14.5, w: 22, h: 28, skin: S, jaw: .9, chin: .5, age: .3, nl: 7.6, nw: 3.5, brow: '#1d1016', bt: 2.1, by: 4.4, ba: .5, smile: .5, mw: 4.4, iris: '#2b1510', neck: 9, ear: 1.1,
        front(hw, hh, t, ey, ex, my, mx) { c.globalAlpha = .4; dot(-4, hh * .72, 3.4, '#ffe2c2', 1.8); c.globalAlpha = 1; part([[-hw * 1.01, 1, 1], [-hw * .74, my + 2.6], [mx - 5, my + 3.4], [mx, my + 2.6], [mx + 5, my + 3.4], [hw * .74, my + 2.6], [hw * 1.01, 1, 1], [hw * .98, -hh * .8], [hw * .3, -hh * 1.5], [-hw * .3, -hh * 1.5], [-hw * .98, -hh * .8]], '#231319', { sh: 3, shc: '#0f070c', in: () => { part([[mx - 4, my + 1.1], [mx, my + .8], [mx + 4, my + 1.1], [mx, my - 1.8]], '#b06a54', { sh: 0 }); for (let x = -8; x < 9; x += 2) line([[x, -hh * .8], [x * .7, -hh * 1.4]], '#4a333c', .5); } }); line([[mx - 3.4, my + .5], [mx, my], [mx + 3.4, my + .5]], '#3a1614', .6); } });
      arm([28, sh - 9], [42, sh - 36], [24, sh - 56], '#efe4ee', S, { bare: 1, w: 9.4, ang: 3.3, flip: -1 });
      arm([-28, sh - 9], [-43, sh - 36], [-31, sh - 18], '#fffaf2', S, { bare: 1, w: 9.4, ang: 1.2, grip: 1 }); line([[-38, sh - 32], [-35, sh - 29], [-37, sh - 26]], '#2f4a7a', 1);
      line([[-31, sh - 16], [-24, sh + 6]], '#c6ccd8', 1.3); part([[-28, sh + 5, 1], [-19, sh + 8, 1], [-20, sh + 1], [-26, sh]], '#dfe4ee', { sh: 1.2 });
    },
    ines() { // contracts
      const S = '#efc0a0', H = 170, sh = H - 32, v = '#7a48b8';
      for (const s of [-1, 1]) { shoe(s * 5.6, 1, s, '#f4efe4', 13, 4.6); part([[s * 3, 5, 1], [s * 8.4, 5, 1], [s * 9.4, 36, 1], [s * 2.4, 36, 1]], S, { sh: 1.8 }); }
      arm([17, sh - 6], [26, sh - 30], [19, sh - 53], '#5e339a', S, { w: 4.8, ang: 3.6 });
      part([[-6, sh + 3, 1], [-13, sh], [-18, sh - 7], [-15.5, sh - 24], [-16, sh - 40], [-21, 30, 1], [0, 28], [21, 30, 1], [21, sh - 60], [F * 24, sh - 47], [F * 21, sh - 33], [15.5, sh - 22], [18, sh - 7], [13, sh], [6, sh + 3, 1]], v, { sh: 5, in: () => { const r = rng(6); for (let i = 0; i < 80; i++) { const x = -26 + r() * 52, y = 28 + r() * 118; dot(x, y, 1.1, '#f3b9d8'); dot(x + 1.4, y + .8, .7, '#ffe27a'); } } });
      part([[-6, sh + 3, 1], [6, sh + 3, 1], [0, sh - 10, 1]], dark(S, .1), { sh: 0 });
      head({ x: 0, y: H - 13, w: 17.8, h: 25.6, skin: S, jaw: .78, chin: .36, nl: 6.6, nw: 2.3, brow: '#5a2a22', bt: 1.1, by: 4.7, ba: .8, smile: .45, mw: 4, lips: '#c9685f', iris: '#5a7a3a', neck: 4.6, bags: .4, freckles: 1, lashes: 1, lid: .88,
        back(hw, hh) { dot(3, hh * 1.25, 6.4, '#6b2f26'); dot(-1, hh * 1.4, 4.4, '#7d3a2c'); part([[-hw - 2, hh * .5], [-hw - 2.6, -hh * .3], [-hw - 1, -hh * .9], [hw + 1, -hh * .7], [hw + 2.2, hh * .5]], '#5a261f', { sh: 0 }); },
        front(hw, hh, t) { part([[-hw - 1.4, -hh * .2, 1], [-hw - 2, hh * .6], [-hw * .2, hh * 1.2], [hw * .7, hh * 1.1], [hw + 1.9, hh * .5], [hw + 1.2, -hh * .1, 1], [hw * .8, hh * .3], [hw * .2, hh * .76, 1], [-hw * .6, hh * .5], [-hw * .86, 0]], '#7d3a2c', { sh: 2.2, in: () => { for (let i = 0; i < 6; i++) line([[2, hh * 1.1], [-5 + i * 2, hh * .75], [-9 + i * 3.4, hh * .2]], '#a4553c', .4); } }); line([[-hw - 1, 1], [-hw - 2.2, -6], [-hw - .6, -12]], '#7d3a2c', .9); line([[hw + 1, 1], [hw + 1.8, -5], [hw + .4, -10]], '#5a261f', .8); } });
      arm([-17, sh - 6], [-27, sh - 31], [F * 4, sh - 42], v, S, { w: 4.8, ang: -.12 });
    },
    wen() { // looks after the machines
      const S = '#f0c79c', H = 159, sh = H - 31, b = '#2f62c9';
      for (const s of [-1, 1]) { shoe(s * 7.4, 1, s, '#f6c945', 12, 4.4); }
      part([[-15, 90, 1], [15, 90, 1], [17, 50], [13.4, 6, 1], [3.6, 6, 1], [.6, 60, 1], [-.6, 60, 1], [-3.6, 6, 1], [-13.4, 6, 1], [-17, 50]], b, { sh: 3.4 });
      arm([16, sh - 6], [24, sh - 28], [20, sh - 50], dark(b, .14), S, { w: 5.6 });
      part(torso(H, 18.5, 16, 16, 76), b, { sh: 4 }); line([[0, sh - 4], [0, 78]], '#f4efe4', .7); part([[-6, sh + 4, 1], [-12, sh - 1, 1], [-3, sh - 9, 1]], lite(b, .2), { sh: 0 }); part([[6, sh + 4, 1], [12, sh - 1, 1], [3, sh - 9, 1]], b, { sh: 0 }); part([[-4.6, sh + 4, 1], [4.6, sh + 4, 1], [0, sh - 6, 1]], '#fdf6e8', { sh: 0 });
      box(5, sh - 26, 9, 8, .8, dark(b, .25), { sh: 0 }); c.fillStyle = '#f3b63c'; c.fillRect(7, sh - 20, 1.3, 7); c.fillStyle = '#e4503c'; c.fillRect(10, sh - 20, 1.3, 6); part([[-15, 82, 1], [15, 82, 1], [15.4, 86, 1], [-15.4, 86, 1]], '#1f3f86', { sh: 0 });
      head({ x: 0, y: H - 13, w: 17.6, h: 24.6, skin: S, jaw: .8, chin: .36, nl: 5, nw: 2.2, brow: '#1a1220', bt: 1.1, by: 4.4, ba: .5, smile: -.1, mw: 3.3, iris: '#22130f', neck: 4.4, bags: .85, lid: .56, etilt: .3, es: 1.05,
        back(hw, hh) { part([[-hw * .6, hh * .9], [-4, hh * 1.7], [2, hh * 1.9], [7, hh * 1.5], [5, hh * .9]], '#241a30', { sh: 2 }); },
        front(hw, hh, t) { part([[-hw - .7, hh * .1, 1], [-hw - 1.2, hh * .7], [0, hh * 1.2], [hw + 1.2, hh * .7], [hw + .7, hh * .1, 1], [hw * .86, hh * .5, 1], [hw * .2, hh * .6], [-hw * .3, hh * .8, 1], [-hw * .84, hh * .4, 1]], '#241a30', { sh: 0, in: () => { line([[-5, hh * .7], [-2, hh * 1.14]], '#51456a', .8); line([[2, hh * .74], [2, hh * 1.18]], '#51456a', .7); } }); line([[-hw * .2, hh * .78], [-hw * .5, hh * .2]], '#241a30', .7); line([[4, hh * 1.1], [6, hh * 1.2]], '#ef6f8f', 2); } });
      line([[-10, sh + 5], [-11, sh - 2], [0, sh - 7], [11, sh - 2], [10, sh + 5]], '#2a2434', 2); for (const s of [-1, 1]) box(s * 11 - 3.2, sh - 3, 6.4, 9, 2.4, '#ef6f8f', { sh: 1.4 });
      arm([-16, sh - 6], [-26, sh - 26], [-9, sh - 26], b, S, { w: 5.6, ang: .3, grip: 1 }); box(-5, sh - 31, 11, 13, 1.6, '#fdf6e8', { sh: 2 }); c.beginPath(); c.arc(8, sh - 25, 3.6, -1.4, 1.4); c.strokeStyle = '#fdf6e8'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#e4503c'; c.fillRect(-5, sh - 27, 11, 2.4); hand([-10, sh - 26], .2, S, 1);
    },
    agents(o) { // a screen on a pole with wheels: how something with no body waits outside a door
      const lit = o.lit === undefined ? 1 : o.lit;
      part([[-17, 5], [-14, 9], [0, 11], [14, 9], [17, 5], [14, 3], [-14, 3]], '#3a3c56', { sh: 4 }); for (const x of [-13, 0, 13]) dot(x, 3, 3, '#1b1828');
      box(-1.6, 9, 3.2, 112, 1.4, '#c9cde0', { sh: 1.4 }); box(-3, 60, 6, 9, 1.4, '#7f86a8', { sh: 1.6 });
      box(-23, 108, 46, 58, 13, '#23233c', { sh: 3 }); box(-20.4, 110.6, 40.8, 52.8, 11, mix('#28355f', '#fff3cf', lit), { sh: 0 });
      c.globalAlpha = lit; const q = '#3a3260'; const n = o.text === undefined ? 3 : o.text; for (let i = 0; i < n; i++) { c.fillStyle = q; c.beginPath(); c.roundRect(-13, 147 - i * 7.4, [25, 19, 23, 14][i], 2.6, 1.3); c.fill(); }
      if (o.caret !== 0) { c.fillStyle = '#ff6a3d'; c.beginPath(); c.roundRect(-13, 121 + (3 - n) * 2 - 1, 3, 8, 1.2); c.fill(); } c.globalAlpha = 1;
    }
  };
  const TALL = { bank: 193, teo: 194, milo: 143, vera: 149, kit: 183, casimir: 184, anand: 163, wen: 159, abara: 171, agents: 166, sefa: 181, pruitt: 165, odile: 166, mayor: 168, ines: 173, dario: 174, bram: 177, joss: 176 };
  const FACES = { milo: -1, vera: -1, odile: -1, kit: 1, wen: -1, pilar: -1, sefa: -1, joss: 1 };

  // Paint one person. ox, oy: where their feet go in pixels. k: pixels per centimetre.
  function draw(ctx, id, ox, oy, k, o = {}) {
    c = ctx; F = o.face || FACES[id] || 1; BL = o.blink || 0; TALK = o.talk || 0;
    c.save(); c.translate(ox, oy); c.scale(k, -k); c.lineJoin = 'round'; WHO[id](o); c.restore();
  }
  // Head and shoulders, filling a w by h box.
  function bust(ctx, w, h, id, o = {}) {
    const H = TALL[id] || 171, span = id === 'agents' ? 74 : id === 'twins' ? 96 : 58, k = w / span;
    const top = id === 'agents' ? 174 : H + (id === 'abara' ? 10 : id === 'milo' ? 10 : 7);
    draw(ctx, id, w / 2, top * k, k, o);
  }
  root.PEOPLE = { draw, bust, TALL, ids: Object.keys(WHO), mix, dark, lite };
})(window);
