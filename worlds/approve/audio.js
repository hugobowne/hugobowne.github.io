/* All sound is made here, live. Nothing plays until Sound.on() is called from a tap. */
(function () {
'use strict';
let ac = null, master, wet, dry, on = false, amb = {}, noiseBuf;
const SCALE = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880];
const CHORDS = [[73.42, 146.83, 220, 329.63], [87.31, 174.61, 261.63, 392], [98, 196, 293.66, 440], [58.27, 116.54, 220, 349.23]];
function start() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
  ac = new C(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ac.destination);
  master = ac.createGain(); master.gain.value = 0; master.connect(comp); dry = ac.createGain(); dry.connect(master);
  const sr = ac.sampleRate, ir = ac.createBuffer(2, sr * 3.2, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; l += ((Math.random() * 2 - 1) - l) * (0.7 - 0.55 * t); d[i] = l * Math.pow(1 - t, 3.2); } }
  const conv = ac.createConvolver(); conv.buffer = ir; wet = ac.createGain(); wet.gain.value = .55; wet.connect(conv); conv.connect(master);
  noiseBuf = ac.createBuffer(1, sr * 4, sr); const n = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < n.length; i++) { b = b * .96 + (Math.random() * 2 - 1) * .2; n[i] = b + (Math.random() * 2 - 1) * .12; }
  // wind
  const w = ac.createBufferSource(); w.buffer = noiseBuf; w.loop = true; const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = .5; const wg = ac.createGain(); wg.gain.value = .16; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .07; lg.gain.value = .07; l.connect(lg); lg.connect(wg.gain); l.start(); w.connect(wf); wf.connect(wg); wg.connect(dry); w.start(); amb.wind = wg;
  // water behind you, coming from the pond
  const q = ac.createBufferSource(); q.buffer = noiseBuf; q.loop = true; q.playbackRate.value = 1.7; const qf = ac.createBiquadFilter(); qf.type = 'bandpass'; qf.frequency.value = 1500; qf.Q.value = 1.1; amb.water = ac.createGain(); amb.water.gain.value = .0; const qp = pan(-11, 5, 40); q.connect(qf); qf.connect(amb.water); amb.water.connect(qp); qp.connect(dry); q.start();
  // a slow chord
  amb.pad = []; const pg = ac.createGain(); pg.gain.value = .05; const pf = ac.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 700; pf.connect(pg); pg.connect(dry); pg.connect(wet); amb.pf = pf;
  for (let i = 0; i < 4; i++) for (const det of [-5, 5]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = i ? 'triangle' : 'sine'; o.detune.value = det; o.frequency.value = CHORDS[0][i]; g.gain.value = [.9, .5, .4, .25][i]; o.connect(g); g.connect(pf); o.start(); amb.pad.push([o, i]); }
  return true;
}
function pan(x, y, z) { const p = ac.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 14; p.rolloffFactor = .9; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); return p; }
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f, o) { const t = ac.currentTime + (o.at || 0), os = ac.createOscillator(), g = ac.createGain(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + o.d * .5); env(g, t, o.a || .006, o.v, o.d); os.connect(g); const out = o.pos ? pan(...o.pos) : null; if (out) { g.connect(out); out.connect(dry); out.connect(wet); } else { g.connect(dry); if (o.wet !== 0) g.connect(wet); } os.start(t); os.stop(t + o.d + .1); }
function hiss(f, o) { const t = ac.currentTime + (o.at || 0), s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = o.rate || 1; const b = ac.createBiquadFilter(); b.type = o.type || 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + o.d); b.Q.value = o.q || 1; const g = ac.createGain(); env(g, t, o.a || .004, o.v, o.d); s.connect(b); b.connect(g); const out = o.pos ? pan(...o.pos) : null; if (out) { g.connect(out); out.connect(dry); out.connect(wet); } else { g.connect(dry); g.connect(wet); } s.start(t, Math.random() * 3); s.stop(t + o.d + .1); }
function bar(f, v, d, at, pos) { tone(f, { v, d, at, pos }); tone(f * 2.76, { v: v * .32, d: d * .4, at, pos }); tone(f * 5.4, { v: v * .12, d: d * .16, at, pos }); }
let birdAt = 0, lastChord = -1;
const Sound = {
  get isOn() { return on; },
  toggle() { if (!ac && !start()) return false; on = !on; ac.resume(); master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(on ? .85 : 0, ac.currentTime, on ? .5 : .08); return on; },
  hush(h) { if (ac) h ? ac.suspend() : ac.resume(); },
  press(n) { if (!on) return; tone(150, { to: 62, v: .5, d: .22, wet: 0 }); hiss(900, { to: 260, v: .28, d: .16, q: .8 }); bar(SCALE[n % 10] , .13, 1.5, .05); },
  arrive() { if (!on) return; hiss(2400, { v: .05, d: .09, q: 2 }); tone(310, { to: 240, v: .07, d: .08 }); },
  toss() { if (!on) return; hiss(500, { to: 2600, v: .2, d: .3, a: .06 }); [0, .03, .07, .13].forEach((t, i) => tone(1300 + Math.random() * 1500, { v: .07, d: .12, at: .42 + t })); hiss(3000, { v: .16, d: .16, at: .42 }); },
  take(p, mat) { if (!on) return; const pos = [p.x, p.y, p.z]; if (mat === 'wood') { tone(230 + Math.random() * 60, { to: 150, v: .5, d: .12, pos }); hiss(1100, { v: .3, d: .1, pos }); } else if (mat === 'clay') bar(900 + Math.random() * 700, .16, .3, 0, pos); else { tone(120 + Math.random() * 40, { to: 70, v: .7, d: .16, pos }); hiss(700, { v: .4, d: .14, pos }); } },
  brick(n, tab) { if (!on) return; bar(SCALE[(tab * 5 + (tab >> 1)) % SCALE.length] * (n > 90 ? 2 : 1), .1, 1.9, 0, [3, 6 + n * .06, -36]); hiss(1800, { v: .1, d: .05, pos: [3, 6, -36] }); },
  seen(i) { if (!on) return; const f = [293.66, 349.23, 392, 440, 523.25, 587.33, 698.46][i]; [1, 2.01, 2.98, 4.1].forEach((m, k) => tone(f * m, { v: .16 / (k + 1), d: 4.5 / (k * .6 + 1), a: .01 })); },
  wake() { if (!on) return; hiss(1500, { to: 3400, v: .2, d: .7, a: .25, q: .7 }); hiss(1900, { to: 900, v: .16, d: .6, a: .2, at: .5 }); },
  lamp() { if (!on) return; hiss(200, { to: 1200, v: .4, d: 1.6, a: .4, q: .5 }); [146.83, 220, 293.66, 440, 587.33].forEach((f, i) => tone(f, { v: .1, d: 6, a: .5, at: i * .18 })); },
  home() { if (!on) return;[392, 523.25, 659.25].forEach((f, i) => bar(f, .1, 2.6, i * .13)); },
  lost() { if (!on) return; tone(146.83, { v: .16, d: 3.4, a: .2 }); tone(155.56, { v: .1, d: 3.4, a: .3 }); },
  tick(o) { // called every frame
    if (!on || !ac) return; const t = ac.currentTime, L = ac.listener, fx = -Math.sin(o.yaw), fz = -Math.cos(o.yaw);
    if (L.positionX) { L.positionX.value = o.x; L.positionY.value = o.y; L.positionZ.value = o.z; L.forwardX.value = fx; L.forwardZ.value = fz; L.forwardY.value = 0; L.upY.value = 1; } else { L.setPosition(o.x, o.y, o.z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
    amb.water.gain.setTargetAtTime(o.pour > 0 ? .9 : o.pond ? .16 : 0, t, .6);
    amb.pf.frequency.setTargetAtTime(o.night ? 420 : 520 + o.crew * 60, t, 2);
    const c = o.night ? 3 : Math.min(2, Math.floor(o.day * 3)); if (c !== lastChord) { lastChord = c; amb.pad.forEach(([os, i]) => os.frequency.setTargetAtTime(CHORDS[c][i], t, 2.5)); }
    if (t > birdAt) { birdAt = t + 1.2 + Math.random() * 4; if (o.trees > 0 && !o.night && Math.random() < o.trees) { const f = 2300 + Math.random() * 1500, pos = [-20 + Math.random() * 8, 11, 6 + Math.random() * 6], k = 2 + (Math.random() * 3 | 0); for (let i = 0; i < k; i++) tone(f * (1 + i * .06), { to: f * (1.25 + i * .05), v: .09, d: .11, at: i * .13, pos }); }
      else if (o.night) { const f = 4100 + Math.random() * 300; for (let i = 0; i < 5; i++) tone(f, { v: .012, d: .05, at: i * .07, pos: [Math.random() * 30 - 15, 4, 20] }); } }
  },
};
window.Sound = Sound;
})();
