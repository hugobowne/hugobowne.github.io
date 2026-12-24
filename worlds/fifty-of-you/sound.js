// All the sound, made on the spot. Off until somebody turns it on.
window.makeSound = function () {
  let ac = null, master, wind, windG, hum, on = false, wet; const S = {};
  const now = () => ac.currentTime;
  function noise(sec = 2) { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 9; } return b; }
  function boot() {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    const ir = ac.createBuffer(2, ac.sampleRate * 3.2, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    const conv = ac.createConvolver(); conv.buffer = ir; const cg = ac.createGain(); cg.gain.value = .5; wet = ac.createGain(); wet.connect(conv); conv.connect(cg); cg.connect(master); wet.connect(master);
    wind = ac.createBufferSource(); wind.buffer = noise(4); wind.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .7; windG = ac.createGain(); windG.gain.value = .10; wind.connect(f); f.connect(windG); windG.connect(master); wind.start(); S.f = f;
    hum = ac.createGain(); hum.gain.value = .05; for (const q of [98, 147.2, 196.4]) { const o = ac.createOscillator(); o.frequency.value = q; o.type = 'sine'; const g = ac.createGain(); g.gain.value = .25; o.connect(g); g.connect(hum); o.start(); } hum.connect(wet);
  }
  function tone(f, t, d, v, type = 'triangle', slide = 0) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.04, d * .3)); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g); g.connect(wet); o.start(t); o.stop(t + d + .05); }
  const SC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], P = k => 220 * Math.pow(2, SC[((k % 11) + 11) % 11] / 12);
  const ok = f => (...a) => { if (on && ac) f(...a); };
  return {
    toggle() { if (!ac) boot(); on = !on; ac.resume(); master.gain.cancelScheduledValues(now()); master.gain.linearRampToValueAtTime(on ? .8 : 0, now() + .5); return on; },
    hush(v) { if (ac) master.gain.linearRampToValueAtTime(v || !on ? 0 : .8, now() + .3); },
    storm: ok(v => { windG.gain.linearRampToValueAtTime(.05 + v * .16, now() + 2); S.f.frequency.linearRampToValueAtTime(300 + v * 380, now() + 2); }),
    step: ok(v => { const b = ac.createBufferSource(); b.buffer = S.n || (S.n = noise(.2)); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + Math.random() * 200; const g = ac.createGain(); g.gain.setValueAtTime(.12 * v, now()); g.gain.exponentialRampToValueAtTime(.001, now() + .11); b.connect(f); f.connect(g); g.connect(master); b.start(); b.stop(now() + .13); }),
    // somebody talking: a few soft syllables at their own pitch
    say: ok((pitch, n = 5) => { let t = now(); for (let k = 0; k < n; k++) { tone(pitch * (1 + (Math.random() - .4) * .22), t, .13 + Math.random() * .1, .045, 'triangle', .93); t += .12 + Math.random() * .09; } }),
    call: ok(pitch => { tone(pitch * 1.5, now(), .22, .05, 'sawtooth', 1.12); }),
    settled: ok(mine => { const t = now(); [0, 2, 4].forEach((k, i) => tone(P(k + (mine ? 3 : 1)), t + i * .09, 1.6, mine ? .10 : .035)); }),
    copy: ok(k => { const t = now(); tone(P(k) * (1 + (k > 10 ? .003 * (k % 5) : 0)), t, 1.8, .07); tone(P(k) * 2.004, t, .5, .025, 'sine'); }),
    chime: ok(() => { const t = now(); [392, 329.6, 261.6].forEach((f, i) => tone(f, t + i * .42, 1.9, .10, 'sine')); }),
    crowd: ok(n => { const t = now(); for (let k = 0; k < Math.min(14, n); k++) tone(P(k) / 2 * (1 + Math.random() * .012), t + k * .03, 3.2, .028, 'sine'); }),
    leave: ok(() => { tone(196, now(), 1.4, .07, 'sine', .75); }),
    dawn: ok(() => { const t = now(); [0, 3, 5, 7, 8].forEach((k, i) => tone(P(k), t + i * .8, 5, .05, 'sine')); }),
    get on() { return on; }
  };
};
