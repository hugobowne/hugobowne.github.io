// Clock, travellers, captions and controls.
let t0 = 0; for (const s of scenes) { s.at = t0; t0 += s.D; } const TOTAL = t0;
const cv = document.getElementById('view'), main = cv.getContext('2d'), buf = document.createElement('canvas'), bx = buf.getContext('2d');
let grain, vig, cw = 0, ch = 0;
const scarfRed = ['#d9402f', '#9f2430'];

function umbrella(x, y, k, amb) { // shared
  cx.save(); cx.translate(x, y); cx.strokeStyle = mix('#3a2a33', amb[0], amb[1]); cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(1, -84); cx.stroke(); cx.translate(1, -80); cx.scale(k, 1);
  const R = 58; cx.beginPath(); cx.moveTo(-R, 6); cx.quadraticCurveTo(-R * .8, -36, 0, -40); cx.quadraticCurveTo(R * .8, -36, R, 6); for (let i = 3; i >= -4; i--) cx.quadraticCurveTo((i + .5) * R / 4, -4, i * R / 4, 6); cx.closePath(); cx.fillStyle = hgrad(cx, -R, R, mix('#8e2f3a', amb[0], .4), mix('#d9564a', amb[0], .15), mix('#a33a40', amb[0], .3)); cx.fill();
  cx.strokeStyle = 'rgba(255,220,200,.3)'; cx.lineWidth = 1; for (const q of [-.5, 0, .5]) { cx.beginPath(); cx.moveTo(0, -40); cx.quadraticCurveTo(q * R * 1.1, -28, q * R, 5); cx.stroke(); } cx.restore();
}
function lantern(x, y, sw, k, amb) {
  cx.save(); cx.translate(x, y); cx.rotate(sw); cx.strokeStyle = mix('#2a2030', amb[0], amb[1] * .5); cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(0, 5); cx.stroke(); cx.beginPath(); cx.arc(0, 8, 3.4, Math.PI, 0); cx.stroke();
  cx.fillStyle = k > .3 ? '#ffe9b0' : mix('#6b5a5a', '#ffe9b0', k); cx.fillRect(-4.4, 9, 8.8, 11); cx.fillStyle = mix('#33253a', amb[0], amb[1] * .5); cx.fillRect(-5.6, 7.5, 11.2, 2.4); cx.fillRect(-5.6, 19.4, 11.2, 2.4); cx.fillRect(-.6, 9, 1.2, 11);
  cx.restore();
}
/* the pair of them, drawn at a place and size */
function duo(x, y, s, q) {
  const m = (c, k = 1) => mix(c, q.amb[0], clamp(q.amb[1] * k)), grey = (a, b) => mix(a, b, ease((q.age - .15) * 1.25)), sit = q.sit || 0, wind = q.wind ?? .6, A = q.A;
  const gA = -21 - q.gap * 5 + q.hold * 5, gB = 19 + q.gap * 5 - q.hold * 4;
  cx.save(); cx.translate(x, y); cx.scale(s, s);
  cx.fillStyle = 'rgba(10,8,30,.28)'; cx.beginPath(); cx.ellipse(-4 + sit * 8, 1.5, 48, 4.2, 0, 0, TAU); cx.fill();
  const flap = 3 * wind + Math.sin(A * 3) * 1.6 * wind;
  const a = { ph: q.ph, step: q.step, age: q.age, sit, flap, coat: m('#2f6272'), lit: m('#79a9a6', .8), dark: m('#173540'), skin: m('#e2ab8c'), hair: m(grey('#3b2230', '#e9e4ea')), boot: m('#2a1c28') };
  const b = { ph: q.ph + 1.1, step: q.step, age: q.age * .9, sit, flap: flap * .8, coat: m('#c98a35'), lit: m('#f3c878', .8), dark: m('#7d4c26'), skin: m('#c98d6c'), hair: m(grey('#2b1d24', '#dcd8e2')), hat: m('#4a3340'), boot: m('#2a1c28') };
  const red = scarfRed.map(c => m(c, .5));
  // back arms and cane
  const sway = Math.sin(q.ph) * q.step;
  cx.save(); cx.translate(gA, 0); const pA = person(cx, a), cane = ease((q.age - .55) * 4) * (1 - sit);
  if (cane > 0) { const hx = -13 + sway * 4, hy = -36; cx.globalAlpha *= cane; cx.strokeStyle = m('#4b3128'); cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(hx + 3, hy - 3); cx.quadraticCurveTo(hx - 3, hy - 6, hx - 2, hy); cx.lineTo(hx - 5 - sway * 4, -1); cx.stroke(); cx.globalAlpha /= cane; }
  arm(cx, pA.sl, lerp2([-9 - sway * 9, -37 + Math.abs(sway) * 1.5], [15, -22], sit), a.dark); cx.restore();
  cx.save(); cx.translate(gB, 0); const pB = person(cx, b); cx.restore();
  // joined or swinging inner hands
  const hand = [(gA + gB) / 2, lerp(-40 + Math.abs(sway) * 1.2, -20, sit)], um = q.um || 0;
  if (um) { hand[1] = lerp(hand[1], -58, um); umbrella(hand[0], hand[1] + 4, um, q.amb); }
  const A1 = [gA + pA.sr[0], pA.sr[1]], B1 = [gB + pB.sl[0], pB.sl[1]];
  arm(cx, B1, lerp2([gB - 9 + sway * 9, -37], hand, q.hold), b.dark, 4.8);
  arm(cx, A1, lerp2([gA + 9 - sway * 9, -37], hand, q.hold), a.coat, 5);
  if (q.hold > .5) { cx.fillStyle = a.skin; cx.beginPath(); cx.arc(hand[0], hand[1], 2.7, 0, TAU); cx.fill(); }
  // scarf: worn by one, given to the other in the snow, shared at the end
  const give = q.give || 0, sc = q.scarfOn ?? 1, nA = [gA + pA.neck[0] + 1, pA.neck[1] + 1], nB = [gB + pB.neck[0] + 1, pB.neck[1] + 1];
  if (sc) { const g0 = cx.globalAlpha, mid = Math.sin(give * Math.PI); if (give < .02 || give > .98 ) scarf(cx, give < .5 ? nA : nB, A, wind, red[0], red[1]); else scarf(cx, [lerp(nA[0], nB[0], give), lerp(nA[1], nB[1], give) - mid * 13], A, wind, red[0], red[1], 44 - mid * 8); cx.globalAlpha = g0;
    if (q.share) { cx.globalAlpha = g0 * q.share; cx.strokeStyle = red[0]; cx.lineWidth = 6; cx.beginPath(); cx.moveTo(nA[0] - 4, nA[1]); cx.quadraticCurveTo(nA[0] + 2, nA[1] + 4, nA[0] + 6, nA[1]); cx.quadraticCurveTo((nA[0] + nB[0]) / 2, nA[1] + 13, nB[0] - 4, nB[1]); cx.stroke(); cx.globalAlpha = g0; } }
  // the lantern hand
  const lh = lerp2([gB + 19 + sway * 2, -46], [gB + 40, -27], sit); arm(cx, [gB + pB.sr[0], pB.sr[1]], lh, b.coat, 5); cx.fillStyle = b.skin; cx.beginPath(); cx.arc(lh[0], lh[1], 2.6, 0, TAU); cx.fill();
  if (!q.noLamp) lantern(lh[0], lh[1], Math.sin(q.ph * .98 + .6) * .12 * q.step, q.lamp, q.amb);
  cx.restore();
  const lx = x + lh[0] * s, ly = y + (lh[1] + 14) * s, fl = 1 + .06 * Math.sin(A * 9) + .04 * Math.sin(A * 23);
  if (!q.noLamp) { const g0 = cx.globalAlpha; glow(lx, ly, 120 * s * fl, '#ff9d45', .3 * q.lamp); glow(lx, ly, 24 * s * fl, '#ffd994', .75 * q.lamp); glow(lx, y + 2 * s, 90 * s, '#ffb060', .3 * q.lamp, .12); cx.globalAlpha = g0; }
  return [lx, ly];
}
const lerp2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

const S_ = id => scenes.find(s => s.id === id), FIN = S_('home'), OSK = S_('osk'), VEY = S_('vey'), TOL = S_('tollen');
function travellers(t, A, amb) {
  const f = t - FIN.at, q = { A, amb };
  q.age = Math.pow(clamp((t - S_('amarelle').at) / (OSK.at + 12 - S_('amarelle').at)), 1.15); q.hold = span(t, TOL.at + 5, TOL.at + 7.5); q.gap = 1 - span(t, 0, TOL.at);
  q.um = pulse(t, VEY.at - .6, VEY.at + .8, VEY.at + VEY.D - .2, VEY.at + VEY.D + 1.2); q.give = span(t, OSK.at + 4.2, OSK.at + 6.8);
  q.wind = lerp(.55, 1, pulse(t, FIN.at - 18, FIN.at - 13, FIN.at - 2, FIN.at + 2)) - .4 * span(f, 0, 5);
  let dist = V * t, x = -8, y = 800, s = 1.12; q.step = lerp(1, .8, q.age); q.sit = 0; q.lamp = 1;
  if (f > -1.5) {
    dist = V * FIN.at + walked(f); q.step *= 1 - span(f, 2, 4.6); x -= 95 * span(f, 1.5, 5); q.sit = pulse(f, 5.6, 8, 36.6, 38.6); q.share = pulse(f, 7, 8.6, 36.4, 37.6);
    q.lamp = lerp(1, 1.5, span(f, 9.4, 11)) * (1 - .97 * span(f, FREE(8) - .2, FREE(8) + .8));
    const w = clamp((f - 38.6) / 6.9), e = w * w * (3 - 2 * w) * .35 + w * .65; if (w > 0) { x = lerp(-103, 0, Math.pow(e, 1.25)); y = lerp(800, 768, Math.pow(e, .8)); s = lerp(1.12, .27, Math.pow(e, .72)); dist += w * 260; q.step = .8 * Math.min(1, w * 8) * (1 - span(f, 45, 45.5)); }
    const gone = span(f, 45.1, 45.9); if (gone >= 1) return null; cx.globalAlpha = 1 - gone;
  }
  q.ph = dist * TAU / 60; const L = duo(x, y, s, q); cx.globalAlpha = 1; return { x, y, s, L, sit: q.sit };
}
function lights(t, A, w) { // what each city gave them
  const f = t - FIN.at;
  for (let i = 0; i < 9; i++) {
    const own = i === 8, from = own ? FIN.at + FREE(8) : scenes[i + 1].at + 12.2; if (t < from) continue;
    const c = HOME[i].c, an = A * .55 + i * TAU / 8; let sx, sy;
    if (own) { sx = -103 + 58; sy = 800 - 13; } else { const wx = w ? w.x : 0, sit = w ? w.sit : 0; sx = wx + Math.sin(an) * (52 + (i % 3) * 7); sy = 800 - 132 + sit * 34 + Math.cos(an) * 13 - (i % 3) * 9 + Math.sin(A * 1.4 + i * 2) * 3; const k = ease((t - from) / 2.8); sx = lerp(0, sx, k); sy = lerp(470, sy, k) - Math.sin(k * Math.PI) * 50; }
    let a = ease((t - from) / .8), k = (f - FREE(i)) / FLY;
    if (k >= 1.12) continue;
    const at = q => { const e = q * q * (3 - 2 * q), p = HOME[i].peak, tx = homeX(i) + p[0] - HOME[i].x; return [(1 - e) * (1 - e) * sx + 2 * e * (1 - e) * (tx * 1.5 + (i % 2 ? 60 : -60)) + e * e * tx, (1 - e) * (1 - e) * sy + 2 * e * (1 - e) * 210 + e * e * p[1]]; };
    if (k > 0) { for (let j = 1; j < 16; j++) { const p = at(clamp(k - j * .016)); glow(p[0], p[1], 15 - j * .7, c, .4 * (1 - j / 16)); } [sx, sy] = at(clamp(k)); if (k > .92) a *= 1 - (k - .92) / .2; }
    const r = k > 0 ? 1.7 : 1; glow(sx, sy, 20 * r, c, .6 * a); cx.globalAlpha = a; cx.fillStyle = mix(c, '#ffffff', .55); cx.beginPath(); cx.arc(sx, sy, 2.5 * r, 0, TAU); cx.fill(); cx.globalAlpha = 1;
  }
}

// ---- layers are painted a little at a time, just ahead of need ----
let job = null; const ready = new Set();
function free(s) { if (!ready.has(s)) return; for (const k of Object.keys(s)) if (k !== 'lines' && k !== 'amb' && typeof s[k] === 'object') { const kill = v => { if (!v) return; if (v.c && v.c.getContext) v.c.width = v.c.height = 0; else if (v.getContext) v.width = v.height = 0; else if (Array.isArray(v) && v.length < 40) v.forEach(kill); }; kill(s[k]); delete s[k]; } ready.delete(s); }
function finish(s) { if (ready.has(s)) return; const it = job && job.s === s ? job.it : s.build(); while (!it.next().done); ready.add(s); if (job && job.s === s) job = null; }
function ahead(t) { const i = scenes.findIndex(s => t < s.at + s.D), n = scenes[i + 1]; scenes.forEach((s, j) => { if (j < i - 1 || (j === i - 1 && t > s.at + s.D + 1.8) || j > i + 1) free(s); }); if (!job && n && !ready.has(n) && t > scenes[i].at + 2) job = { s: n, it: n.build() }; if (job && ready.has(job.s)) job = null; if (job && job.it.next().done) { ready.add(job.s); job = null; } }

function size() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2), k = Math.min(d, 1500 / h, 2300 / w); if (w === cw && h === ch) return false;
  cw = w; ch = h; cv.width = Math.round(w * k); cv.height = Math.round(h * k); buf.width = cv.width; buf.height = cv.height; S = cv.height / 1000; W = cv.width / S; scenes.forEach(free); job = null;
  vig = document.createElement('canvas'); vig.width = 256; vig.height = 256; let g = vig.getContext('2d'), r = g.createRadialGradient(128, 118, 70, 128, 128, 190); r.addColorStop(0, 'rgba(10,6,30,0)'); r.addColorStop(1, 'rgba(10,6,30,.42)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  grain = document.createElement('canvas'); grain.width = grain.height = 256; g = grain.getContext('2d'); const im = g.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 7; } g.putImageData(im, 0, 0); return true;
}
function stage(ctx, s, t, A) { cx = ctx; ctx.setTransform(1, 0, 0, 1, 0, 0); const u = t - s.at, z = s.zoom ? s.zoom(u) : 1 + .035 * ease((u + 1.5) / (s.D + 3)), py = s.zoom ? 640 : 800; ctx.setTransform(S * z, 0, 0, S * z, cv.width / 2, S * (py - py * z)); s.draw(u, A); }
function frame(t, A) {
  t = clamp(t, 0, TOTAL); const live = scenes.filter(s => t >= s.at - 1.5 && t < s.at + s.D + 1.5); live.forEach(finish);
  const a = live[0], b = live[1]; stage(main, a, t, A); let amb = a.amb;
  if (b) {
    const k = clamp((t - b.at + 1.5) / 3); bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, buf.width, buf.height); stage(bx, b, t, A);
    bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'destination-in'; const so = .5, e = lerp(1 + so, -so, ease(k) * .5 + k * .5), g = bx.createLinearGradient((e - so) * buf.width, 0, (e + so) * buf.width, buf.height * .12); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `rgba(0,0,0,${ease(i / 6)})`); bx.fillStyle = g; bx.fillRect(0, 0, buf.width, buf.height); bx.globalCompositeOperation = 'source-over';
    main.setTransform(1, 0, 0, 1, 0, 0); main.drawImage(buf, 0, 0); amb = [mix(a.amb[0], b.amb[0], k), lerp(a.amb[1], b.amb[1], k)];
  }
  cx = main; const z = t > FIN.at ? FIN.zoom(t - FIN.at) : 1; main.setTransform(S * z, 0, 0, S * z, cv.width / 2, S * (640 - 640 * z)); if (z === 1) main.setTransform(S, 0, 0, S, cv.width / 2, 0);
  const w = travellers(t, A, amb); lights(t, A, w);
  main.setTransform(1, 0, 0, 1, 0, 0); main.drawImage(vig, 0, 0, cv.width, cv.height); const gx = (A * 12 | 0) * 97 % 256, gy = (A * 12 | 0) * 53 % 256; main.save(); main.translate(-gx, -gy); main.fillStyle = main.createPattern(grain, 'repeat'); main.fillRect(gx, gy, cv.width, cv.height); main.restore();
}

// ---- words ----
const cap = document.getElementById('cap'); let shown = '';
function words(t) { let txt = '', ink = '#fff'; for (const s of scenes) for (const l of s.lines) if (t >= s.at + l[0] && t < s.at + l[1]) { txt = l[2]; ink = s.ink; } if (txt === shown) return; shown = txt; cap.classList.remove('on'); clearTimeout(words.t); if (txt) words.t = setTimeout(() => { cap.textContent = txt; cap.style.color = ink; cap.classList.toggle('dark', parseInt(ink.slice(1, 3), 16) < 120); cap.classList.add('on'); }, cap.textContent ? 420 : 0); }

// ---- playing ----
const el = id => document.getElementById(id), song = el('song'), body = document.body; let now = 0, playing = false, last = 0, over = false, drag = false, idle = 0;
const icon = { play: 'M8 5v14l11-7z', pause: 'M7 5h4v14H7zM13 5h4v14h-4z' };
function state() { el('pp').setAttribute('d', playing ? icon.pause : icon.play); el('play').setAttribute('aria-label', playing ? 'Pause' : 'Play'); body.classList.toggle('playing', playing); }
function go(t) { now = t; over = false; body.classList.remove('over'); body.classList.add('begun'); playing = true; try { song.currentTime = t; } catch (e) {} const p = song.play(); if (p) p.catch(() => {}); wake(); state(); }
function halt() { playing = false; song.pause(); state(); wake(); }
function wake() { body.classList.add('awake'); clearTimeout(wake.t); wake.t = setTimeout(() => playing && !drag && body.classList.remove('awake'), 2600); }
function tick(ms) {
  requestAnimationFrame(tick); const dt = Math.min(.1, (ms - last) / 1000); last = ms; if (window.__hold) return; size();
  if (playing) { now += dt; const d = song.currentTime - now; if (!song.paused && song.currentTime > 0) { if (Math.abs(d) < .35) now += d * .04; else if (ms - (tick.fix || -9e3) > 3000) { tick.fix = ms; song.currentTime = now; } } if (now >= TOTAL - .05) { now = TOTAL - .05; playing = false; over = true; body.classList.add('over', 'awake'); state(); } }
  else idle += dt; 
  frame(now, now + idle); if (playing) ahead(now); words(body.classList.contains('begun') ? now : -1); if (!drag) el('seek').value = now;
}
el('seek').max = TOTAL; el('begin').onclick = () => go(0); el('again').onclick = () => go(0); el('play').onclick = e => { e.stopPropagation(); over ? go(0) : playing ? halt() : go(now); };
el('sound').onclick = e => { e.stopPropagation(); song.muted = !song.muted; el('waves').style.opacity = song.muted ? 0 : 1; el('sound').setAttribute('aria-label', song.muted ? 'Turn sound on' : 'Turn sound off'); };
el('seek').oninput = e => { drag = true; now = +e.target.value; over = false; body.classList.remove('over'); body.classList.add('begun'); wake(); }; el('seek').onchange = e => { drag = false; const was = playing; now = +e.target.value; try { song.currentTime = now; } catch (x) {} if (was) go(now); };
addEventListener('pointermove', wake); cv.onclick = () => { if (!body.classList.contains('begun') || over) return; if (body.classList.contains('awake') && playing && wake.seen) halt(); else if (!playing) go(now); wake.seen = 1; wake(); };
addEventListener('keydown', e => { if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); over || !body.classList.contains('begun') ? go(0) : playing ? halt() : go(now); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) halt(); });
// hold the whole track in memory, so that jumping around always works
fetch('music.mp3').then(r => r.ok ? r.blob() : Promise.reject()).then(b => { const was = playing; song.src = URL.createObjectURL(b.type ? b : new Blob([b], { type: 'audio/mpeg' })); if (was) { song.currentTime = now; song.play().catch(() => {}); } }).catch(() => {});
size(); state(); body.classList.add('awake'); requestAnimationFrame(tick);
