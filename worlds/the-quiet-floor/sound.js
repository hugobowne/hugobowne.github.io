// The building as an instrument: every floor holds a chord, and moving the lift plays them.
// The floor between 3 and 4 is where the music stops.
(function () {
  let A = null, out, wet, on = false, floors = [], hum, humG, airG, hallG;
  const CH = [[110, 164.8, 246.9], [123.5, 185, 277.2], [138.6, 207.7, 277.2], [146.8, 220, 370], [164.8, 246.9, 415.3], [185, 277.2, 440], [220, 329.6, 554.4]];
  const PENTA = [440, 493.9, 554.4, 659.3, 740, 880];
  function init() {
    A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = 0; const lim = A.createDynamicsCompressor(); lim.threshold.value = -14; out.connect(lim); lim.connect(A.destination);
    const len = A.sampleRate * 2.6, ir = A.createBuffer(2, len, A.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } const rv = A.createConvolver(); rv.buffer = ir; wet = A.createGain(); wet.gain.value = .5; wet.connect(rv); rv.connect(out);
    CH.forEach((ch, f) => { const g = A.createGain(); g.gain.value = 0; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520 + f * 130; g.connect(lp); lp.connect(out); lp.connect(wet);
      ch.forEach((hz, i) => { for (const d of [-3, 3.5]) { const o = A.createOscillator(); o.type = i === 2 ? 'triangle' : 'sawtooth'; o.frequency.value = hz; o.detune.value = d * (1 + i * .4); const v = A.createGain(); v.gain.value = [.05, .032, .04][i]; o.connect(v); v.connect(g); o.start(); } }); floors.push(g); });
    hum = A.createOscillator(); hum.type = 'triangle'; hum.frequency.value = 60; humG = A.createGain(); humG.gain.value = 0; const hl = A.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 340; hum.connect(hl); hl.connect(humG); humG.connect(out); hum.start();
    const nb = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; const n = A.createBufferSource(); n.buffer = nb; n.loop = true; const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = .5; airG = A.createGain(); airG.gain.value = .012; n.connect(bp); bp.connect(airG); airG.connect(out); n.start(); SND.noise = nb;
  }
  function tone(hz, t = 0, len = 1.2, vol = .12, type = 'sine', dry = 1) { if (!on) return; const w = A.currentTime + t, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(vol, w + .012); g.gain.exponentialRampToValueAtTime(.0004, w + len); o.connect(g); if (dry) g.connect(out); g.connect(wet); o.start(w); o.stop(w + len + .05); }
  function tick(hz, vol, len = .07, t = 0) { if (!on) return; const w = A.currentTime + t, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = SND.noise; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 1.4; g.gain.setValueAtTime(vol, w); g.gain.exponentialRampToValueAtTime(.0005, w + len); s.connect(f); f.connect(g); g.connect(out); g.connect(wet); s.start(w, Math.random()); s.stop(w + len); }
  let last = 0, arp = 0;
  const SND = window.SND = {
    get on() { return on; },
    toggle() { if (!A) init(); on = !on; A.resume(); out.gain.setTargetAtTime(on ? .85 : 0, A.currentTime, .25); return on; },
    hush(h) { if (A) out.gain.setTargetAtTime(on && !h ? .85 : 0, A.currentTime, .12); },
    // pos: 0..7 (4 is the quiet one); vel: storeys a second; night: 0..1; hall: 0..1
    update(pos, vel, night, hall) { if (!on) return; const t = A.currentTime; const at = [0, 1, 2, 3, 5, 6, 7];
      floors.forEach((g, f) => { const d = Math.abs(pos - at[f]); let v = Math.max(0, 1 - d) * (1 - night * .85); v = v * v * .8; if (hall) v = .14 + .1 * Math.sin(t * .23 + f * 1.7); g.gain.setTargetAtTime(v, t, .09); });
      humG.gain.setTargetAtTime(Math.min(.12, Math.abs(vel) * .03), t, .06); hum.frequency.setTargetAtTime(52 + pos * 7 + Math.abs(vel) * 5, t, .05); airG.gain.setTargetAtTime(Math.abs(pos - 4) < .5 && !hall ? .002 : .012, t, .1);
      if (hall && t > arp) { arp = t + .42 + Math.random() * .5; tone(PENTA[Math.random() * 6 | 0] * (Math.random() < .3 ? 2 : 1), 0, 2.2, .035, 'sine', 0); } },
    ding(f) { const h = f === 'q' ? 0 : CH[f][2] * 2; if (h) { tone(h, 0, 1.6, .11); tone(h * 2.01, 0, .8, .03); tone(h * .75, .14, 1.6, .07); } else tick(180, .1, .25); },
    step() { const t = A ? A.currentTime : 0; if (on && t - last > .09) { last = t; tick(700 + Math.random() * 300, .06, .05); } },
    pay() { [0, 4, 7].forEach((s, i) => tone(880 * Math.pow(2, s / 12), i * .07, .7, .06, 'triangle')); },
    kind() { [0, 3, 7, 10].forEach((s, i) => tone(330 * Math.pow(2, s / 12), i * .12, 1.8, .05)); },
    pick() { tone(660, 0, .25, .06, 'triangle'); },
    no() { tone(196, 0, 2.4, .14, 'triangle'); tone(146.8, .28, 3, .15, 'triangle'); },
    off(f) { tick(240, .22, .12); tone(CH[f][0], 0, .6, .06, 'triangle'); },
    knock() { tick(190, .4, .1); tick(190, .4, .1, .22); tick(190, .34, .1, .44); },
    open() { [0, 4, 7, 11, 14].forEach((s, i) => tone(220 * Math.pow(2, s / 12), i * .16, 4, .07)); },
    lever() { tick(130, .7, .3); [0, -3, -7, -12].forEach((s, i) => tone(330 * Math.pow(2, s / 12), .1 + i * .14, 1.4, .09, 'triangle')); }
  };
})();
