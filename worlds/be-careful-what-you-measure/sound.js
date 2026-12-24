/* Everything you hear is made here, from sine waves and filtered noise. Silent until Sound.toggle(). */
window.Sound = (function () {
  let ac, out, wet, noiseBuf, windGain, drone, on = false, last = {}, night = 0, wrong = 0;
  const VOLUME = 0.5, WIND = 0.05, DRONE = 0.05;            // change these to taste
  const DAY = [0, 2, 4, 7, 9, 12, 14, 16], SOUR = [0, 1, 5, 6, 8, 12, 13, 17];
  const hz = n => 220 * Math.pow(2, n / 12);
  function start() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createGain(); out.gain.value = 0; const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const imp = ac.createBuffer(2, ac.sampleRate * 2.6, ac.sampleRate); for (let c = 0; c < 2; c++) { const b = imp.getChannelData(c); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 2.6); }
    const rev = ac.createConvolver(); rev.buffer = imp; wet = ac.createGain(); wet.gain.value = .5; wet.connect(rev); rev.connect(out);
    const w = ac.createBufferSource(); w.buffer = noiseBuf; w.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6;
    const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .07; lg.gain.value = 220; l.connect(lg); lg.connect(f.frequency); l.start();
    windGain = ac.createGain(); windGain.gain.value = WIND; w.connect(f); f.connect(windGain); windGain.connect(out); w.start();
    drone = ac.createGain(); drone.gain.value = 0; for (const [n, a] of [[-24, 1], [-17, .5], [-12, .35], [-23.9, .8]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = hz(n); g.gain.value = a * .5; o.connect(g); g.connect(drone); o.start(); } drone.connect(out); drone.connect(wet);
  }
  function ok(k, gap) { if (!on || !ac) return false; const t = ac.currentTime; if (last[k] && t - last[k] < gap) return false; last[k] = t; return true; }
  function tone(f, v, len, type, bend) { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + len * .8); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + len + .05); }
  function hiss(f, v, len, q) { const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q || 1; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 2, len + .05); }
  const note = () => { const s = Math.random() < wrong ? SOUR : DAY; return s[(Math.random() * s.length) | 0]; };
  return {
    get on() { return on; },
    toggle() { if (!ac) start(); ac.resume(); on = !on; out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(on ? VOLUME : 0, ac.currentTime, on ? .5 : .08); return on; },
    hush(h) { if (ac) (h ? ac.suspend() : ac.resume()); },
    mood(n, w) { night = n; wrong = w; if (ac) { drone.gain.setTargetAtTime(DRONE * (n + w * .4), ac.currentTime, 1.5); windGain.gain.setTargetAtTime(WIND * (1 - n * .5), ac.currentTime, 1.5); } },
    count() { if (ok('c', .07)) { const n = note(); tone(hz(n + 12), .12, 1.4); tone(hz(n + 24) * 1.003, .04, .7); } },
    solved() { if (ok('s', .1)) { [0, 4, 7, 12].forEach((n, i) => setTimeout(() => on && tone(hz(n + 12), .1, 2.2, 'triangle'), i * 70)); hiss(2600, .06, .25, .7); } },
    stamp() { if (ok('p', .08)) { tone(130, .4, .16, 'sine', 48); hiss(900, .12, .06, .8); } },
    grumble() { if (ok('g', .12)) tone(hz(-14 + Math.random() * 3), .07, .3, 'sawtooth', hz(-19)); },
    blink() { if (ok('b', .2)) { tone(hz(19), .035, .25); hiss(4000, .03, .05); } },
    tick() { if (ok('t', .16)) hiss(3400, .03, .025, 6); },
    dream() { if (ok('d', .05)) tone(hz([0, 3, 7, 10, 14, 15][(Math.random() * 6) | 0] + 24), .022, .3); },
    found() { if (ok('f', .1)) tone(hz(31), .07, 2.4); },
    block() { if (ok('k', .08)) { tone(90, .3, .3, 'sine', 40); hiss(500, .16, .22, .7); } },
    step() { if (ok('w', .2)) hiss(1500 + Math.random() * 700, .07, .09, .9); },
    pick() { if (ok('i', .05)) tone(hz(12), .09, .5, 'triangle'); },
    drop() { if (ok('o', .05)) { tone(hz(0), .16, 1.4, 'triangle'); tone(hz(7), .1, 1.6); } }
  };
})();
