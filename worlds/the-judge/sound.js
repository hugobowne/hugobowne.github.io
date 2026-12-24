// Everything you hear, made from noise and sine waves. Silent until asked.
(function (root) {
'use strict';
let C = null, out, wind, windF, hush, on = false, wantWind = .5, busy = 0;
const NOTES = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22]; // a minor pentatonic, from A
const hz = n => 220 * Math.pow(2, n / 12);
function boot() {
  C = new (root.AudioContext || root.webkitAudioContext)();
  out = C.createGain(); out.gain.value = 0;
  const comp = C.createDynamicsCompressor(); out.connect(comp); comp.connect(C.destination);
  // a long cold echo, shared
  const len = C.sampleRate * 3.2, ir = C.createBuffer(2, len, C.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  hush = C.createConvolver(); hush.buffer = ir; const hg = C.createGain(); hg.gain.value = .5; hush.connect(hg); hg.connect(out);
  const nb = C.createBuffer(1, C.sampleRate * 4, C.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = b * 6; } root.__noise = nb;
  const src = C.createBufferSource(); src.buffer = nb; src.loop = true; windF = C.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 420; windF.Q.value = .8; wind = C.createGain(); wind.gain.value = 0; src.connect(windF); windF.connect(wind); wind.connect(out); src.start();
  loop();
}
function tone(f, { at = 0, len = 2.4, vol = .1, type = 'sine', attack = .006, wet = .7, bend = 0, ratio = 2.76 } = {}) {
  if (!on || !C) return; const t = C.currentTime + at, g = C.createGain(), o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, t + len * .6);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g);
  if (ratio) { const p = C.createOscillator(), pg = C.createGain(); p.frequency.value = f * ratio; pg.gain.setValueAtTime(0, t); pg.gain.linearRampToValueAtTime(vol * .28, t + .004); pg.gain.exponentialRampToValueAtTime(.0001, t + len * .25); p.connect(pg); pg.connect(g.gain ? out : out); pg.connect(hush); p.start(t); p.stop(t + len); }
  g.connect(out); const w = C.createGain(); w.gain.value = wet; g.connect(w); w.connect(hush); o.start(t); o.stop(t + len + .05);
}
function breath({ at = 0, len = .5, vol = .2, from = 800, to = 2400, q = 1.2 } = {}) {
  if (!on || !C) return; const t = C.currentTime + at, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = root.__noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .25); g.gain.linearRampToValueAtTime(0, t + len); s.connect(f); f.connect(g); g.connect(out); const w = C.createGain(); w.gain.value = .3; g.connect(w); w.connect(hush); s.start(t, Math.random() * 2, len + .1);
}
// Now and then, far off, a few notes on ice.
function loop() {
  if (on && C) {
    const T = C.currentTime; wind.gain.setTargetAtTime(.05 + wantWind * .5, T, 1.5); windF.frequency.setTargetAtTime(260 + wantWind * 420 + Math.random() * 180, T, 2);
    if (Math.random() < .55) { const i = Math.floor(Math.random() * 7), n = 1 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) tone(hz(NOTES[(i + k * 2) % NOTES.length]), { at: k * (.28 + Math.random() * .3), vol: .035 + Math.random() * .03, len: 3.6 }); }
    if (Math.random() < .22) tone(hz(-12 + (Math.random() < .5 ? 0 : 7)), { vol: .05, len: 6, attack: 1.5, ratio: 0 });
  }
  setTimeout(loop, 2300 + Math.random() * 2600);
}
root.Sound = {
  get on() { return on; },
  toggle() { if (!C) boot(); on = !on; C.resume(); out.gain.cancelScheduledValues(C.currentTime); out.gain.setTargetAtTime(on ? .85 : 0, C.currentTime, on ? .7 : .12); if (on) tone(hz(12), { at: .15, vol: .06, len: 4 }); return on; },
  hidden(h) { if (C) h ? C.suspend() : on && C.resume(); },
  wind(v) { wantWind = v; },
  lift() { breath({ len: .22, vol: .12, from: 2200, to: 3600, q: .8 }); },
  water() { tone(330, { len: .5, vol: .16, bend: .42, ratio: 0 }); tone(180, { at: .07, len: .7, vol: .13, bend: .5, ratio: 0 }); breath({ len: .5, vol: .12, from: 1600, to: 420 }); tone(hz(NOTES[Math.floor(Math.random() * 6)]), { at: .25, vol: .08, len: 4 }); },
  away() { breath({ len: 1.1, vol: .32, from: 500, to: 2900, q: .9 }); breath({ at: .1, len: .5, vol: .12, from: 3000, to: 5200 }); },
  hoot(yes) { const f = yes ? 294 : 392; for (const [a, l] of [[0, .26], [.36, .5]]) { tone(f, { at: a, len: l, vol: .07, attack: .06, bend: yes ? .9 : 1.08, ratio: 0 }); breath({ at: a, len: l, vol: .03, from: f * 2, to: f * 2 }); } },
  papers(rate) { const now = performance.now(); if (now - busy < 70) return; busy = now; breath({ len: .09, vol: Math.min(.12, .03 + rate * .02), from: 2400 + Math.random() * 2600, to: 3400, q: 2 }); },
  land(right) { tone(hz(right ? NOTES[2 + Math.floor(Math.random() * 5)] : NOTES[2 + Math.floor(Math.random() * 5)] + 1), { vol: .07, len: 3.4 }); },
  // The morning chord: one voice for each thing in the water. The wrong ones are out of tune.
  morning(right, total) { const n = 12; for (let i = 0; i < n; i++) { const ok = i < Math.round(right / Math.max(1, total) * n), f = hz(NOTES[i % 10] - (i > 9 ? 12 : 0)); tone(ok ? f : f * (1.03 + .035 * Math.random()), { at: i * .16, vol: .05, len: 7, attack: .05 }); } },
  flick() { tone(hz(24), { len: .5, vol: .04 }); breath({ len: .15, vol: .1, from: 2000, to: 3200 }); },
};
})(window);
