/* Seven o'clock: a long white table, seen from your chair. Drawn flat in one canvas; the words sit on the cloth as real text. */
window.makeBreakfast = function (canvas) {
  const g = canvas.getContext('2d'), TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const hash = n => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
  let W = 1, H = 1, D = 1, t = 0, cam = 2.5, zoom = 0, look = 0, down = 0, P = [], beat = null, S = null, camTo = 2.5, zoomTo = 0, drift = 0, still = false, sinceBeat = 0, fade = 0;
  const PITCH = 4.75;
  function resize(w, h, d) { W = w; H = h; D = d; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); P.forEach(p => p.key = p.bkey = ''); }
  const tall = () => W < H * .8;
  const metrics = () => { const close = tall() ? Math.min(W * .198, H * .086) : Math.min(H * .098, W * .085), wide = tall() ? Math.min(W / 11.5, close) : Math.min(W / (PITCH * 6.3), close); const s = lerp(wide, close, zoom), ty = H * (tall() ? .60 : .615); return { s, ty, close, wide }; };
  function begin(sim) { S = sim; P = sim.guests.map((q, i) => ({ i, human: q.human, seated: 0, walk: 0, here: false, coat: false, yaw: 0, pitch: 0, gx: 0, gy: 0, blink: 0, brow: 0, smile: 0, talk: 0, worry: 0, to: {}, next: 1 + hash(i) * 3, lit: 0, litTo: 0, letter: false, talkFor: 0, key: '', bkey: '', delay: 0, gone: false })); cam = camTo = 2.5; zoom = zoomTo = 0; down = look = 0; t = 0; fade = 1; }
  function play(b) {
    beat = b; sinceBeat = 0; drift = 0; const seat = typeof b.cam === 'number' ? b.cam : 2.5; camTo = seat; zoomTo = typeof b.cam === 'number' ? 1 : 0; look = 0;
    for (const p of P) { p.talkFor = 0; p.delay = 0; }
    const p = P[seat | 0], real = typeof b.cam === 'number';
    if (real && (b.act === 'arrive' || b.act === 'last')) { p.here = true; p.walk = 1; p.letter = b.act === 'last'; }
    if (real && b.act === 'phone') p.litTo = 1;
    if (real && b.act === 'gone') p.gone = true;
    if (b.act === 'phones') P.forEach((q, i) => { q.litTo = 1; q.delay = i * .35; });
    if (real && p.here && (b.act === 'arrive' || b.act === 'talk' || b.act === 'letter') && p.i !== 3) p.talkFor = Math.min(5, (b.say || '').length * .055), p.talkWait = b.act === 'arrive' ? 1.7 : .25;
  }
  const focus = p => { // where a person looks: at whoever is speaking, or at you
    if (!beat) return { yaw: 0, gx: 0, gy: 0 };
    const at = typeof beat.cam === 'number' ? beat.cam : null;
    if (beat.act === 'stare' || at === p.i || at === null) { const d = clamp((cam - p.i), -2.5, 2.5); return { yaw: d * .10, gx: d * .12, gy: down * 1.2, brow: beat.act === 'stare' ? .35 : 0 }; }
    const d = clamp(at - p.i, -2, 2); return { yaw: d * .24, gx: d * .45, gy: 0, brow: .1 };
  };
  function step(dt) {
    t += dt; sinceBeat += dt; fade = Math.max(0, fade - dt * .8); const k = r => still ? 1 : 1 - Math.exp(-dt * r);
    if (beat && beat.cam === 'all' && tall()) drift = Math.sin(Math.min(1, sinceBeat / 7) * Math.PI * 2) * -1.35 * (sinceBeat < 7 ? 1 : 0);
    cam = lerp(cam, clamp(camTo + drift + look, -.3, 5.3), k(2.6)); zoom = lerp(zoom, zoomTo, k(2.4)); down = lerp(down, api.downTo, k(5));
    for (const p of P) {
      if (p.delay > 0) { p.delay -= dt; continue; } p.lit = lerp(p.lit, p.litTo, k(3)); if (!p.here) continue;
      p.walk = still ? 0 : Math.max(0, p.walk - dt / 1.7);
      const f = focus(p), staring = beat && beat.act === 'stare', wait = staring ? .25 + Math.abs(p.i - 2.4) * .28 : 0;
      if (!staring || sinceBeat > wait) { const r = staring ? 5 : 3.2, w = p.walk > .12; p.yaw = lerp(p.yaw, w ? -.42 : f.yaw + (p.drift || 0), k(r)); p.gx = lerp(p.gx, w ? -.6 : f.gx + (p.gaze || 0), k(r * 2)); p.gy = lerp(p.gy, w ? .2 : (f.gy || 0), k(6)); p.brow = lerp(p.brow, f.brow || 0, k(4)); }
      p.pitch = lerp(p.pitch, p.i === 3 && beat && beat.cam === 3 && beat.act !== 'last' && sinceBeat < 1.6 && p.walk < .1 ? .34 : beat && beat.act === 'letter' && beat.cam === p.i && sinceBeat < 1.4 ? .3 : 0, k(5));
      p.worry = lerp(p.worry, p.letter ? .8 : beat && beat.act === 'stare' ? .35 : 0, k(3)); p.smile = lerp(p.smile, p.letter ? (p.i === 5 ? .35 : 0) : staring ? 0 : beat && beat.cam === p.i && beat.act === 'arrive' ? .55 : .12, k(2));
      if (p.talkFor > 0) { if (p.talkWait > 0) p.talkWait -= dt; else { p.talkFor -= dt; const w = Math.sin(t * 17 + p.i) * .5 + Math.sin(t * 10.3) * .5; p.talk = lerp(p.talk, clamp(.42 + w * .5, .02, 1), k(16)); } } else p.talk = lerp(p.talk, 0, k(12));
      p.next -= dt; if (p.next < 0) { p.next = 2 + Math.random() * 3.4; p.bl = .16; if (Math.random() < .4 && !staring) { p.drift = (Math.random() - .5) * .16; p.gaze = (Math.random() - .5) * .3; } else { p.drift = 0; p.gaze = 0; } }
      if (p.bl > 0) { p.bl -= dt; p.blink = p.bl > .09 ? 1 : .5; } else p.blink = 0;
    }
  }
  // people are redrawn only when their face has moved
  function person(p, s, x, chin) {
    const id = p.i, q = (v, n) => Math.round(v * n) / n, m = 4.4, px = s * D, w = Math.ceil(px * m), h = Math.ceil(px * 7.6);
    const o = { yaw: q(p.yaw, 70), pitch: q(p.pitch, 50), gx: q(p.gx, 16), gy: q(p.gy, 10), blink: p.blink, brow: q(p.brow, 10), smile: q(p.smile, 14), talk: q(p.talk, 12), worry: q(p.worry, 8), sun: 1 };
    const key = JSON.stringify(o) + '|' + px.toFixed(1); if (!p.cv) { p.cv = document.createElement('canvas'); }
    if (key !== p.key) { if (p.cv.width !== w || p.cv.height !== h) { p.cv.width = w; p.cv.height = h; } const c = p.cv.getContext('2d'); c.clearRect(0, 0, w, h); Object.assign(o, { x: w / 2, y: px * 3.85, s: px }); PEOPLE.draw(c, id, o); p.key = key; }
    g.drawImage(p.cv, x - w / 2 / D, chin - 3.85 * s, w / D, h / D);
  }
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  function outside(x0, x1, y0, y1, s, px) { // dawn over the motorway
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
    const sk = g.createLinearGradient(0, y0, 0, y1); sk.addColorStop(0, '#7fa3bd'); sk.addColorStop(.42, '#f0c9a2'); sk.addColorStop(.68, '#ffb877'); sk.addColorStop(.74, '#e9a486'); sk.addColorStop(1, '#a98d92'); g.fillStyle = sk; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    const h = y1 - y0, hz = y0 + h * .70, sx = W * .16 - px * .10, sy = hz - h * .13, R = h * .055, gl = g.createRadialGradient(sx, sy, 0, sx, sy, h * .95); gl.addColorStop(0, 'rgba(255,238,190,.95)'); gl.addColorStop(.12, 'rgba(255,214,140,.55)'); gl.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = gl; g.fillRect(x0, y0, x1 - x0, h); g.fillStyle = '#fff6da'; g.beginPath(); g.arc(sx, sy, R, 0, TAU); g.fill();
    const hills = (yy, amp, col, f, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(x0, y1); for (let x = x0; x <= x1 + 6; x += 6) { const u = (x + px * f) / h; g.lineTo(x, yy - amp * h * (.5 + .5 * Math.sin(u * 2.1 + seed)) * (.6 + .4 * Math.sin(u * 5.3 + seed * 2))); } g.lineTo(x1, y1); g.fill(); };
    hills(hz + h * .02, .07, 'rgba(196,142,138,.75)', .16, 1); // pylons, lamp standards
    g.strokeStyle = 'rgba(120,84,96,.55)'; g.lineWidth = Math.max(1, h * .004); for (let i = -3; i < 9; i++) { const x = i * h * .62 - px * .2 % (h * .62), b = hz + h * .02, q = h * .17; if (x < x0 - q || x > x1 + q) continue; g.beginPath(); g.moveTo(x - q * .16, b); g.lineTo(x, b - q); g.lineTo(x + q * .16, b); g.moveTo(x - q * .2, b - q * .72); g.lineTo(x + q * .2, b - q * .72); g.moveTo(x - q * .15, b - q * .54); g.lineTo(x + q * .15, b - q * .54); g.stroke(); }
    const ry = hz + h * .10; g.fillStyle = '#8d707c'; g.fillRect(x0, ry - h * .012, x1 - x0, h * .06);
    for (let i = 0; i < 7; i++) { const dir = i % 2 ? 1 : -1, sp = h * (.16 + .1 * hash(i)), L = W + h * 2, L0 = h * (.20 + .12 * hash(i + 4)), x = ((((hash(i * 3) * L + dir * sp * t) - px * .3) % L) + L) % L - h * .6, y = ry + (dir > 0 ? h * .028 : 0), hh = h * (i % 3 ? .055 : .028), col = ['#e7d8c8', '#4f6f8a', '#b84a3a', '#e3b04a', '#dcd6d0', '#3c4a66', '#7f8f6a'][i]; g.fillStyle = col; rr(x, y - hh, L0, hh, h * .004); g.fill(); g.fillStyle = 'rgba(70,40,66,.38)'; g.fillRect(x + L0 * .1, y - hh, L0 * .9, hh); const cx = dir > 0 ? x + L0 + h * .006 : x - h * .04; if (i % 3) { g.fillStyle = col; rr(cx, y - hh * .72, h * .035, hh * .72, h * .006); g.fill(); } g.fillStyle = dir > 0 ? 'rgba(255,90,60,.8)' : 'rgba(255,244,200,.95)'; g.beginPath(); g.arc(dir > 0 ? x : x - (i % 3 ? h * .04 : 0), y - h * .008, h * .006, 0, TAU); g.fill(); }
    const mist = g.createLinearGradient(0, hz - h * .06, 0, y1); mist.addColorStop(0, 'rgba(255,214,176,0)'); mist.addColorStop(.35, 'rgba(255,214,184,.62)'); mist.addColorStop(1, 'rgba(236,196,186,.92)'); g.fillStyle = mist; g.fillRect(x0, hz - h * .06, x1 - x0, h);
    const reeds = (n, col, hh, f) => { g.strokeStyle = col; g.lineWidth = Math.max(1, h * .004); g.beginPath(); const gap = W / n, off = px * f, i0 = Math.floor(off / gap); for (let i = i0; i < i0 + n + 2; i++) { const x = i * gap - off + hash(i) * gap, q = h * hh * (.4 + .6 * hash(i * 3)) * (.6 + .4 * Math.sin(i * .23)); g.moveTo(x, y1); g.quadraticCurveTo(x, y1 - q * .6, x + q * .25 * (hash(i * 7) - .3), y1 - q); } g.stroke(); }; reeds(150, 'rgba(150,104,112,.55)', .13, .42); reeds(90, 'rgba(104,70,92,.6)', .10, .5); g.restore();
  }
  function draw() {
    if (!S) return; const { s, ty, close } = metrics(), pitch = PITCH * s; g.setTransform(D, 0, 0, D, 0, 0);
    const lift = down * H * .46; g.translate(0, -lift);
    const px = cam * pitch * .55 + 400, wy = ty - s * .55, bg = lerp(close * .72, close, zoom);
    // wall and windows
    g.fillStyle = '#17584a'; g.fillRect(0, 0, W, ty + 4); const pw = bg * 6.6, top = -H * .03, sill = ty - bg * .75;
    outside(0, W, top, sill, bg, px);
    const start = -((px * .9) % pw) - pw; for (let x = start; x < W + pw; x += pw) {
      g.fillStyle = '#d9a45a'; g.fillRect(x + pw * .5 - bg * .05, top, bg * .10, sill - top); g.fillStyle = 'rgba(80,40,50,.4)'; g.fillRect(x + pw * .5 + bg * .01, top, bg * .04, sill - top);
      // curtains, pulled back, with the sun in them
      const cw = bg * 1.7, n = 7; for (let i = 0; i < n; i++) { const a = x - cw / 2 + cw * i / n, b = cw / n + 1, lg = g.createLinearGradient(a, 0, a + b, 0); lg.addColorStop(0, '#8a2c33'); lg.addColorStop(.35, i < 3 ? '#f58a64' : '#e0604f'); lg.addColorStop(.7, '#c94a45'); lg.addColorStop(1, '#7c2632'); g.fillStyle = lg; g.beginPath(); g.moveTo(a, top); g.lineTo(a + b, top); g.lineTo(a + b, sill + bg * .2); g.lineTo(a, sill + bg * .2); g.fill(); }
    }
    g.fillStyle = '#efc27c'; g.fillRect(0, sill, W, bg * .07); g.fillStyle = '#b57f3f'; g.fillRect(0, sill + bg * .07, W, bg * .035); g.fillStyle = '#16564a'; g.fillRect(0, sill + bg * .105, W, ty - sill); g.fillStyle = 'rgba(255,190,110,.10)'; g.fillRect(0, sill + bg * .105, W, ty - sill);
    const seatX = i => W / 2 + (i - cam) * pitch;
    // chairs
    for (let i = 0; i < 6; i++) { const x = seatX(i); if (x < -pitch || x > W + pitch) continue; const p = P[i], out = p.here ? 0 : 0, cy = ty - s * 2.25 + out; g.fillStyle = '#6d2a33'; rr(x - s * 1.22, cy, s * 2.5, s * 2.8, s * 1.1); g.fill(); const lg = g.createLinearGradient(x - s, 0, x + s, 0); lg.addColorStop(0, '#f08a5e'); lg.addColorStop(.45, '#d95b4c'); lg.addColorStop(1, '#8f3540'); g.fillStyle = lg; rr(x - s * 1.12, cy + s * .1, s * 2.24, s * 2.8, s * 1.0); g.fill(); g.strokeStyle = 'rgba(110,34,48,.45)'; g.lineWidth = s * .045; for (let k = -2; k < 3; k++) { g.beginPath(); g.moveTo(x + k * s * .38, cy + s * (.24 + Math.abs(k) * .12)); g.lineTo(x + k * s * .38, ty); g.stroke(); } g.strokeStyle = '#f5cf8e'; g.lineWidth = s * .05; g.beginPath(); g.arc(x - s * .15, cy + s * 1.08, s * 1.0, Math.PI * 1.02, Math.PI * 1.45); g.stroke(); }
    // people, walkers last
    for (const p of P.filter(p => p.here).sort((a, b) => a.walk - b.walk)) { const w = p.walk, e = w * w * (3 - 2 * w), x = seatX(p.i) + e * Math.max(W * .62, pitch * 1.6), br = Math.sin(t * 1.5 + p.i * 2) * s * .012; if (x < -pitch || x > W + pitch * 1.2) continue; person(p, s, x, ty - s * 2.28 - e * s * .5 + br + (w > 0 && w < 1 ? Math.abs(Math.sin(w * 13)) * s * .09 : 0)); }
    // the cloth
    const cl = g.createLinearGradient(0, ty, 0, ty + H * .5); cl.addColorStop(0, '#fff3e0'); cl.addColorStop(.18, '#fbf1e6'); cl.addColorStop(1, '#efe3de'); g.fillStyle = cl; g.fillRect(0, ty, W, H * 1.2); g.fillStyle = '#d9b9a8'; g.fillRect(0, ty, W, Math.max(1.5, s * .03)); g.fillStyle = 'rgba(255,200,130,.20)'; g.beginPath(); g.moveTo(0, ty); g.lineTo(W * .55, ty); g.lineTo(-W * .12, ty + H * .96); g.lineTo(0, ty + H); g.fill();
    for (let i = 0; i < 6; i++) { const x = seatX(i); if (x < -pitch || x > W + pitch) continue; place(P[i], x, ty, s); }
    // your own plate, further down the cloth
    { const y = ty + H * .60, r = Math.min(W * .30, H * .17), x = W / 2; g.fillStyle = 'rgba(120,84,120,.28)'; g.beginPath(); g.ellipse(x + r * .10, y + r * .06, r * 1.02, r * .86, 0, 0, TAU); g.fill(); g.fillStyle = '#fffaf2'; g.beginPath(); g.ellipse(x, y, r, r * .84, 0, 0, TAU); g.fill(); g.strokeStyle = '#17584a'; g.lineWidth = r * .03; g.beginPath(); g.ellipse(x, y, r * .93, r * .77, 0, 0, TAU); g.stroke(); g.fillStyle = 'rgba(150,120,150,.16)'; g.beginPath(); g.ellipse(x + r * .03, y + r * .02, r * .66, r * .54, 0, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, k = r * (.43 + .05 * Math.sin(a * 3 + 1) + .035 * Math.sin(a * 5)); g.lineTo(x - r * .05 + Math.cos(a) * k, y + Math.sin(a) * k * .82); } g.fill(); const yg = g.createRadialGradient(x - r * .14, y - r * .10, 0, x - r * .06, y, r * .2); yg.addColorStop(0, '#ffd45e'); yg.addColorStop(1, '#f29a1f'); g.fillStyle = yg; g.beginPath(); g.ellipse(x - r * .06, y, r * .19, r * .165, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(x - r * .13, y - r * .06, r * .04, r * .025, -.5, 0, TAU); g.fill();
      for (const k of [-1, 1]) { g.fillStyle = 'rgba(120,84,120,.28)'; rr(x + k * r * 1.27 + r * .02, y - r * .68, r * .06, r * 1.4, r * .03); g.fill(); g.fillStyle = '#b9b3b8'; rr(x + k * r * 1.25 - r * .03, y - r * .7, r * .06, r * 1.4, r * .03); g.fill(); g.fillStyle = '#f4f0ec'; rr(x + k * r * 1.25 - r * .03, y - r * .7, r * .025, r * 1.4, r * .02); g.fill(); } }
    g.setTransform(D, 0, 0, D, 0, 0); if (fade > 0) { g.fillStyle = `rgba(8,6,16,${fade})`; g.fillRect(0, 0, W, H); }
  }
  function place(p, x, y, s) {
    // plate
    const py = y + s * .40; g.fillStyle = 'rgba(120,84,120,.26)'; g.beginPath(); g.ellipse(x + s * .14, py + s * .05, s * .86, s * .20, 0, 0, TAU); g.fill(); g.fillStyle = '#fffaf2'; g.beginPath(); g.ellipse(x, py, s * .84, s * .20, 0, 0, TAU); g.fill(); g.strokeStyle = '#17584a'; g.lineWidth = Math.max(1, s * .026); g.beginPath(); g.ellipse(x, py - s * .005, s * .76, s * .17, 0, 0, TAU); g.stroke(); g.fillStyle = 'rgba(150,120,150,.18)'; g.beginPath(); g.ellipse(x + s * .03, py + s * .01, s * .52, s * .11, 0, 0, TAU); g.fill();
    // cup, with steam while it is hot
    const cx = x + s * 1.18, cy = y + s * .34; g.fillStyle = 'rgba(120,84,120,.26)'; g.beginPath(); g.ellipse(cx + s * .12, cy + s * .05, s * .38, s * .10, 0, 0, TAU); g.fill(); g.fillStyle = '#f6eee6'; g.beginPath(); g.ellipse(cx, cy, s * .36, s * .095, 0, 0, TAU); g.fill(); g.fillStyle = '#17584a'; g.beginPath(); g.moveTo(cx - s * .22, cy - s * .33); g.quadraticCurveTo(cx - s * .20, cy, cx, cy + s * .01); g.quadraticCurveTo(cx + s * .20, cy, cx + s * .22, cy - s * .33); g.fill(); g.fillStyle = 'rgba(255,220,150,.30)'; g.beginPath(); g.moveTo(cx - s * .19, cy - s * .30); g.quadraticCurveTo(cx - s * .17, cy - s * .04, cx - s * .04, cy); g.quadraticCurveTo(cx - s * .11, cy - s * .1, cx - s * .10, cy - s * .30); g.fill(); g.strokeStyle = '#17584a'; g.lineWidth = s * .05; g.beginPath(); g.arc(cx + s * .24, cy - s * .17, s * .085, -1.4, 1.5); g.stroke(); g.fillStyle = '#2f1a14'; g.beginPath(); g.ellipse(cx, cy - s * .33, s * .22, s * .055, 0, 0, TAU); g.fill(); g.strokeStyle = '#e9d7b8'; g.lineWidth = s * .018; g.stroke();
    if (!still) for (let k = 0; k < 2; k++) { g.strokeStyle = `rgba(255,250,240,${.34 - k * .1})`; g.lineWidth = s * .05; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 9; i++) { const v = i / 8; g.lineTo(cx + (k - .5) * s * .14 + Math.sin(v * 5 + t * 1.6 + k * 2 + p.i) * s * .07 * v, cy - s * .40 - v * s * .75); } g.stroke(); }
    // name card
    const nx = x - s * 1.46, ny = y + s * .10, nw = s * 1.16, nh = s * .50; g.fillStyle = 'rgba(120,84,120,.26)'; g.beginPath(); g.moveTo(nx - nw / 2, ny + nh); g.lineTo(nx + nw / 2, ny + nh); g.lineTo(nx + nw / 2 + s * .25, ny + nh * .75); g.lineTo(nx + nw / 2, ny + nh * .4); g.fill(); g.fillStyle = '#fffdf6'; g.beginPath(); g.moveTo(nx - nw * .46, ny); g.lineTo(nx + nw * .46, ny); g.lineTo(nx + nw / 2, ny + nh); g.lineTo(nx - nw / 2, ny + nh); g.fill(); g.fillStyle = '#e2d4c4'; g.fillRect(nx - nw * .46, ny, nw * .92, Math.max(1, s * .02)); g.fillStyle = '#2a2340'; g.font = `${s * .27}px Gloock, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(S.guests[p.i].first, nx, ny + nh * .56);
    if (!p.human && (p.lit > .02 || p.gone)) { g.globalAlpha = p.gone ? 1 : Math.min(1, p.lit * 3); // a phone, propped against nothing much
      const hx = x - s * .02, hy = y + s * .42, w = s * .44, h = s * .80; if (p.lit > .02) { const gl = g.createRadialGradient(hx, hy - h * .5, 0, hx, hy - h * .5, s * 1.7); gl.addColorStop(0, `rgba(190,230,255,${.55 * p.lit})`); gl.addColorStop(1, 'rgba(190,230,255,0)'); g.fillStyle = gl; g.fillRect(hx - s * 2, hy - s * 2.4, s * 4, s * 3.4); } g.fillStyle = 'rgba(120,84,120,.3)'; g.beginPath(); g.ellipse(hx + s * .1, hy + s * .02, w * .75, s * .07, 0, 0, TAU); g.fill(); g.fillStyle = '#15131f'; rr(hx - w / 2, hy - h, w, h, s * .07); g.fill(); g.fillStyle = `rgb(${lerp(28, 226, p.lit) | 0},${lerp(28, 240, p.lit) | 0},${lerp(42, 250, p.lit) | 0})`; rr(hx - w / 2 + s * .025, hy - h + s * .025, w - s * .05, h - s * .05, s * .05); g.fill(); if (p.lit > .3) { g.globalAlpha = p.lit; g.fillStyle = '#17584a'; rr(hx - w * .36, hy - h * .72, w * .62, s * .055, s * .03); g.fill(); rr(hx - w * .36, hy - h * .60, w * .70, s * .055, s * .03); g.fill(); rr(hx - w * .36, hy - h * .48, w * .40, s * .055, s * .03); g.fill(); g.globalAlpha = 1; } g.globalAlpha = 1; }
    if (p.letter && p.walk < .15) { const a = 1 - p.walk / .15; g.globalAlpha = a; g.save(); g.translate(x - s * .1, y + s * .60); g.rotate(-.05); g.fillStyle = 'rgba(120,84,120,.32)'; g.fillRect(-s * .55 + s * .08, -s * .14 + s * .05, s * 1.2, s * .36); g.fillStyle = '#ead9b8'; g.fillRect(-s * .6, -s * .18, s * 1.2, s * .38); g.strokeStyle = 'rgba(120,90,50,.6)'; g.lineWidth = Math.max(1, s * .016); g.beginPath(); g.moveTo(-s * .6, -s * .18); g.lineTo(0, s * .06); g.lineTo(s * .6, -s * .18); g.stroke(); g.restore(); g.globalAlpha = 1; }
  }
  const api = { resize, begin, play, step, draw, downTo: 0, set still(v) { still = v; }, look(d) { const { s } = metrics(); look = clamp(look - d / (PITCH * s), -5, 5); }, get dip() { return down * H * .46; }, clothTop: () => { const { ty, close } = metrics(); return ty + close * .86; }, settle() { still = true; step(.05); step(.05); P.forEach(p => { p.walk = 0; p.blink = 0; }); still = false; }, get P() { return P; } };
  return api;
};
