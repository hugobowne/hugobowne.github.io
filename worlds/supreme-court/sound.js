// The building's hum, a light switch, thousands of light switches, rain. Silent until asked.
(function (root) {
'use strict';
let C = null, out, hall, on = false, hum, humG, rainG, lampO, lampG, last = 0, mood = 0;
const SC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], hz = n => 146.83 * Math.pow(2, n / 12);
function boot() {
  C = new (root.AudioContext || root.webkitAudioContext)(); out = C.createGain(); out.gain.value = 0; const k = C.createDynamicsCompressor(); out.connect(k); k.connect(C.destination);
  const len = C.sampleRate * 3.6 | 0, ir = C.createBuffer(2, len, C.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4) * (i < 900 ? i / 900 : 1); }
  hall = C.createConvolver(); hall.buffer = ir; const hg = C.createGain(); hg.gain.value = .42; hall.connect(hg); hg.connect(out);
  const nb = C.createBuffer(1, C.sampleRate * 3, C.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; root.__hiss = nb;
  humG = C.createGain(); humG.gain.value = 0; humG.connect(out); for (const [f, v] of [[73.4, .5], [110, .22], [146.8, .12], [220.4, .05]]) { const o = C.createOscillator(), g = C.createGain(), l = C.createOscillator(), lg = C.createGain(); o.frequency.value = f; g.gain.value = v; l.frequency.value = .05 + Math.random() * .1; lg.gain.value = v * .5; l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(humG); o.start(); l.start(); }
  const rs = C.createBufferSource(), rf = C.createBiquadFilter(); rs.buffer = nb; rs.loop = true; rf.type = 'bandpass'; rf.frequency.value = 2600; rf.Q.value = .4; rainG = C.createGain(); rainG.gain.value = 0; rs.connect(rf); rf.connect(rainG); rainG.connect(out); rs.start();
  lampO = C.createOscillator(); lampO.type = 'triangle'; lampO.frequency.value = 220; lampG = C.createGain(); lampG.gain.value = 0; lampO.connect(lampG); lampG.connect(out); lampG.connect(hall); lampO.start(); chords();
}
function note(f, { at = 0, len = 2, vol = .1, type = 'sine', wet = .8, attack = .008 } = {}) { if (!on || !C) return; const t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(), w = C.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); w.gain.value = wet; o.connect(g); g.connect(out); g.connect(w); w.connect(hall); o.start(t); o.stop(t + len + .05); }
function click(vol = .2, f = 2400, at = 0) { if (!on || !C) return; const t = C.currentTime + at, s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = root.__hiss; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 3; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05); s.connect(b); b.connect(g); g.connect(out); const w = C.createGain(); w.gain.value = .3; g.connect(w); w.connect(hall); s.start(t, Math.random() * 2, .07); }
// Slow far-off chords; the later in the week, the lower and sparer they get.
function chords() { if (on && C) { const sets = [[0, 7, 14, 16], [-3, 4, 9, 16], [-5, 2, 9, 12], [-8, -1, 7, 11]], c = sets[Math.floor(Math.random() * 4)]; c.forEach((n, i) => { if (Math.random() < .85 - mood * .25) note(hz(n - (mood > .6 ? 12 : 0)), { at: i * (.5 + mood * .5), len: 7, vol: .035, attack: 1.2 }); }); } setTimeout(chords, 6500 + Math.random() * 3000); }
root.Sound = {
  get on() { return on; },
  toggle() { if (!C) boot(); on = !on; C.resume(); out.gain.cancelScheduledValues(C.currentTime); out.gain.setTargetAtTime(on ? .9 : 0, C.currentTime, on ? .5 : .1); if (on) { note(hz(12), { vol: .07, len: 4 }); note(hz(19), { at: .18, vol: .05, len: 4 }); } return on; },
  hidden(h) { if (C) h ? C.suspend() : on && C.resume(); },
  air(lit, rain, m) { mood = m; if (C) { humG.gain.setTargetAtTime(.02 + lit * .1, C.currentTime, 1); rainG.gain.setTargetAtTime(rain * .05, C.currentTime, 1); } },
  lamp(v, held) { if (C) { lampO.frequency.setTargetAtTime(110 + v * 260, C.currentTime, .03); lampG.gain.setTargetAtTime(held && on ? .035 + v * .03 : 0, C.currentTime, .05); } },
  off() { click(.5, 1500); click(.25, 700, .02); note(hz(0), { len: 3, vol: .1 }); note(hz(7), { at: .1, len: 4, vol: .07 }); },
  stay() { click(.5, 3200); note(hz(-7), { len: 2.6, vol: .11, type: 'triangle' }); note(hz(-6), { at: .05, len: 2.2, vol: .05 }); },
  tick(go) { const n = performance.now(); if (n - last < 34) return; last = n; click(.07 + Math.random() * .1, go ? 1500 : 3200); if (Math.random() < .35) note(hz(SC[Math.floor(Math.random() * SC.length)] + (go ? 0 : -12)), { len: 1.6, vol: .03 }); },
  move() { if (!on || !C) return; const t = C.currentTime, s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = root.__hiss; s.loop = true; b.type = 'lowpass'; b.frequency.setValueAtTime(160, t); b.frequency.linearRampToValueAtTime(620, t + .7); b.frequency.linearRampToValueAtTime(140, t + 1.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.11, t + .6); g.gain.linearRampToValueAtTime(0, t + 1.6); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t + 1.7); },
  strike() { note(55, { len: 5, vol: .22 }); note(82.4, { at: .04, len: 4, vol: .1, type: 'triangle' }); },
};
})(window);
