/* All sound is made here, with WebAudio. Off until asked for. Numbers worth changing are at the top. */
window.Sound = (function () {
  const LOUD = .55, SEA = .30, MUSIC = .5;
  // one voice and one note per tool; D, with a raised fourth
  const NOTE = { rope: 146.8, fish: 185.0, can: 220.0, key: 277.2, blanket: 164.8, matches: 329.6, hat: 246.9 };
  let an, ac, out, wet, sea, seaF, breath, on = false, lastTick = 0;
  const now = () => ac.currentTime;
  function start() {
    if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination); an = ac.createAnalyser(); an.fftSize = 2048; comp.connect(an);
    const len = 3.2 * ac.sampleRate, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); } wet = ac.createConvolver(); wet.buffer = ir; const wg = ac.createGain(); wg.gain.value = .5; wet.connect(wg); wg.connect(out);
    const n = noise(); sea = ac.createGain(); sea.gain.value = SEA * .5; seaF = ac.createBiquadFilter(); seaF.type = 'lowpass'; seaF.frequency.value = 520; n.connect(seaF); seaF.connect(sea); sea.connect(out);
    const sw = ac.createOscillator(), sg = ac.createGain(); sw.frequency.value = .11; sg.gain.value = 260; sw.connect(sg); sg.connect(seaF.frequency); sw.start(); const s2 = ac.createOscillator(), g2 = ac.createGain(); s2.frequency.value = .083; g2.gain.value = SEA * .28; s2.connect(g2); g2.connect(sea.gain); s2.start();
    const b = noise(), bf = ac.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 210; bf.Q.value = 1.2; breath = ac.createGain(); breath.gain.value = 0; const bm = ac.createGain(); bm.gain.value = .5; const bo = ac.createOscillator(), bg = ac.createGain(); bo.frequency.value = .19; bg.gain.value = .5; bo.connect(bg); bg.connect(bm.gain); bo.start(); b.connect(bf); bf.connect(bm); bm.connect(breath); breath.connect(out);
  }
  let buf; function noise() { if (!buf) { buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const d = buf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .16; d[i] = l + (Math.random() * 2 - 1) * .12; } } const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 3); return s; }
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(f, { type = 'sine', a = .008, d = 1.2, v = .2, at = 0, to, send = .7 } = {}) { if (!on) return; const t = now() + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d * .8); env(g, t, a, v, d); o.connect(g); g.connect(out); const s = ac.createGain(); s.gain.value = send; g.connect(s); s.connect(wet); o.start(t); o.stop(t + a + d + .05); }
  function hiss({ f = 1200, q = 1, d = .2, v = .2, at = 0, a = .004, to } = {}) { if (!on) return; const t = now() + at, s = noise(), b = ac.createBiquadFilter(), g = ac.createGain(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; env(g, t, a, v, d); s.connect(b); b.connect(g); g.connect(out); g.connect(wet); s.stop(t + d + a + .1); }
  // a wooden bar with a soft mallet
  const bar = (f, v = .22, at = 0) => { tone(f, { v: v, d: 1.5, at }); tone(f * 3.98, { v: v * .22, d: .35, at }); tone(f * 9.2, { v: v * .06, d: .09, at }); };
  const VOICE = {
    rope(v, at) { tone(NOTE.rope, { type: 'triangle', v: v * 1.1, d: .9, at }); hiss({ f: 420, q: 6, d: .16, v: v * .5, at }); },
    fish(v, at) { tone(NOTE.fish * 2, { v, d: .5, at, to: NOTE.fish * 1.94 }); hiss({ f: 900, q: 2, d: .07, v: v * .8, at }); },
    can(v, at) { for (let i = 0; i < 4; i++) tone(NOTE.can * [2, 3, 2.5, 4][i], { v: v * .5, d: .3, at: at + i * .055, to: NOTE.can * [2.2, 3.3, 2.8, 4.4][i] }); },
    key(v, at) { for (let i = 0; i < 3; i++) hiss({ f: 3200, q: 9, d: .03, v: v * 1.1, at: at + i * .05 }); bar(NOTE.key * 2, v, at + .1); },
    blanket(v, at) { hiss({ f: 500, to: 200, q: .8, d: .5, v: v * .7, a: .1, at }); tone(NOTE.blanket, { v: v * 1.1, a: .12, d: 1.6, at }); tone(NOTE.blanket * 1.5, { v: v * .5, a: .16, d: 1.4, at }); },
    matches(v, at) { hiss({ f: 2600, to: 5200, q: 1.4, d: .22, v: v * .6, a: .03, at }); bar(NOTE.matches * 2, v * .8, at + .12); },
    hat(v, at) { bar(NOTE.hat, v, at); bar(NOTE.hat * 1.5, v * .7, at + .09); },
  };
  const api = {
    get on() { return on; },
    toggle() { start(); if (ac.state === 'suspended') ac.resume(); on = !on; out.gain.cancelScheduledValues(now()); out.gain.setTargetAtTime(on ? LOUD : 0, now(), on ? .5 : .08); return on; },
    level() { const d = new Float32Array(2048); an.getFloatTimeDomainData(d); return d.reduce((m, x) => Math.max(m, Math.abs(x)), 0); },
    hide(h) { if (ac && on) out.gain.setTargetAtTime(h ? 0 : LOUD, now(), .15); },
    tool(name, v = .22, at = 0) { if (on && name) VOICE[name](v * MUSIC * 1.6, at); },
    step(k) { hiss({ f: 260 + 90 * (k % 2), q: 3, d: .055, v: .30 }); hiss({ f: 1500, q: 2, d: .02, v: .05 }); },
    pick() { bar(587.3, .10); }, drop() { hiss({ f: 340, q: 2, d: .1, v: .4 }); bar(293.7, .14, .02); }, nope() { tone(155, { type: 'triangle', v: .16, d: .22 }); tone(146, { type: 'triangle', v: .16, d: .3, at: .13 }); },
    creak(v = .1) { tone(170, { type: 'sawtooth', v: v * .18, d: .35, to: 260, a: .05, send: .3 }); hiss({ f: 700, q: 8, d: .3, v: v * .8, a: .05 }); },
    shut() { hiss({ f: 180, q: 1, d: .16, v: .9 }); hiss({ f: 2800, q: 7, d: .03, v: .35, at: .22 }); hiss({ f: 3100, q: 7, d: .03, v: .35, at: .31 }); },
    rise() { [146.8, 220, 277.2, 329.6, 440].forEach((f, i) => bar(f, .16, i * .13)); },
    good() { bar(440, .09); bar(554.4, .08, .1); }, odd() { bar(311.1, .09); bar(293.7, .09, .13); },
    row() { hiss({ f: 500, to: 1100, q: .8, d: .5, v: .28, a: .16 }); tone(130, { type: 'triangle', v: .04, d: .2, to: 105 }); },
    bad() { tone(73.4, { v: .4, d: 2.6, a: .05 }); tone(77.8, { v: .22, d: 2.4, a: .1 }); hiss({ f: 300, to: 120, d: 1.6, v: .5, a: .1 }); },
    end(right) { (right ? [146.8, 220, 293.7, 370, 440, 554.4] : [146.8, 207.7, 293.7, 349.2, 415.3]).forEach((f, i) => { tone(f, { v: .13, a: .5, d: 5, at: i * .32 }); }); },
    // the clock ticks while it is wound; the sleeper breathes while she sleeps
    air(t, { tick = 0, breathe = 0, chop = 0 }) { if (!on) return; if (tick > .02 && t - lastTick >= 1 || t < lastTick) { lastTick = t; const s = Math.floor(t) % 2; hiss({ f: s ? 1700 : 2100, q: 11, d: .03, v: .35 * tick }); } breath.gain.setTargetAtTime(.55 * breathe, now(), .3); seaF.Q.value = .5 + chop; },
  };
  return api;
})();
