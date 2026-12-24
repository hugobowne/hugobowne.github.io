/* All the sound, made here. Off until asked for. */
window.makeSound = function () {
  let ac = null, on = false, out, wall, room, night, dawn, noiseB, nextNote = 0, scene = 'night', whirr;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function boot() {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 6; out.connect(lim); lim.connect(ac.destination);
    noiseB = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const d = noiseB.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + .03 * w) / 1.03; d[i] = w * .35 + b * 6; }
    const ir = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); } room = ac.createConvolver(); room.buffer = ir; const rg = ac.createGain(); rg.gain.value = .5; room.connect(rg); rg.connect(out);
    wall = ac.createBiquadFilter(); wall.type = 'lowpass'; wall.frequency.value = 520; wall.Q.value = .4; const wg = ac.createGain(); wg.gain.value = 1.9; wall.connect(wg); wg.connect(out); wg.connect(room); wall.level = wg;
    night = ac.createGain(); night.gain.value = 0; night.connect(out); dawn = ac.createGain(); dawn.gain.value = 0; dawn.connect(out);
    const hum = noise(night, 'lowpass', 190, .5, .10); const road = noise(night, 'bandpass', 420, .6, .035), l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .07; lg.gain.value = .03; l.connect(lg); lg.connect(road.g.gain); l.start();
    for (const f of [55, 82.5, 110.3]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = .018; o.connect(g); g.connect(night); o.start(); }
    noise(dawn, 'lowpass', 340, .4, .06); whirr = ac.createGain(); whirr.gain.value = 0; whirr.connect(out); const w1 = ac.createOscillator(), wf = ac.createBiquadFilter(); w1.type = 'sawtooth'; w1.frequency.value = 118; wf.type = 'lowpass'; wf.frequency.value = 480; w1.connect(wf); wf.connect(whirr); w1.start(); noise(whirr, 'bandpass', 900, 1, .3);
  }
  function noise(to, type, f, q, v) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseB; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = v; s.connect(b); b.connect(g); g.connect(to); s.start(0, Math.random() * 3); return { s, b, g }; }
  function puff(to, type, f, q, v, a, d, at = 0) { const t = ac.currentTime + at, n = noise(to, type, f, q, 0); n.g.gain.setValueAtTime(0, t); n.g.gain.linearRampToValueAtTime(v, t + a); n.g.gain.exponentialRampToValueAtTime(.0004, t + a + d); n.s.stop(t + a + d + .05); return n; }
  function tone(to, f, v, a, d, type = 'sine', at = 0, bend) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + a + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0003, t + a + d); o.connect(g); g.connect(to); o.start(t); o.stop(t + a + d + .05); }
  const bell = (f, v, at = 0) => { tone(out, f, v, .008, 3.2, 'sine', at); tone(room, f, v * .8, .01, 3, 'sine', at); tone(out, f * 2.76, v * .16, .004, .7, 'sine', at); tone(out, f * 5.4, v * .05, .002, .25, 'sine', at); };
  const scales = { night: [110, 164.8, 196, 246.9, 293.7, 370], dawn: [196, 246.9, 293.7, 329.6, 392, 493.9, 587.3], lid: [130.8, 196, 233.1, 293.7, 349.2, 440] };
  const api = {
    get on() { return on; },
    toggle() { if (!ac) { try { boot(); } catch (e) { return false; } } on = !on; ac.resume && ac.resume(); out.gain.setTargetAtTime(on ? 1.3 : 0, ac.currentTime, on ? .7 : .12); api.scene(scene); return on; },
    hidden(h) { if (ac) h ? ac.suspend() : on && ac.resume(); },
    scene(s) { scene = s; if (!ac) return; night.gain.setTargetAtTime(s === 'dawn' ? 0 : s === 'lid' ? .6 : 1, ac.currentTime, .8); dawn.gain.setTargetAtTime(s === 'dawn' ? 1 : 0, ac.currentTime, .8); },
    tick() { if (!on) return; const t = ac.currentTime; if (t > nextNote) { const s = scales[scene] || scales.night, f = s[(Math.random() * s.length) | 0]; bell(f, scene === 'dawn' ? .05 : .035); if (Math.random() < .4) bell(s[(Math.random() * s.length) | 0], .025, rnd(.3, .8)); nextNote = t + (scene === 'dawn' ? rnd(1.6, 3.6) : rnd(3.5, 8)); } },
    robot(d) { if (ac) whirr.gain.setTargetAtTime(on ? .05 * Math.max(0, 1 - d / 9) : 0, ac.currentTime, .2); },
    step() { if (!on) return; puff(out, 'lowpass', rnd(170, 240), 1, .34, .012, .16); puff(room, 'lowpass', 300, 1, .12, .01, .1); },
    knock() { if (!on) return; for (let i = 0; i < 3; i++) { tone(out, 168, .5, .002, .09, 'triangle', i * .17, 92); puff(out, 'bandpass', 900, 1.5, .4, .001, .035, i * .17); tone(room, 150, .22, .002, .1, 'triangle', i * .17, 90); } },
    paper(v = 1) { if (!on) return; puff(out, 'highpass', 2600, .5, .10 * v, .05, .3); },
    cup() { if (!on) return; bell(rnd(1500, 1900), .03); bell(rnd(2300, 2600), .015, .04); },
    // one thing heard through a door. near: 0..1
    through(kind, near) { if (!on) return; night.gain.setTargetAtTime(near > .5 ? .35 : 1, ac.currentTime, .3); wall.frequency.setTargetAtTime(300 + 620 * near, ac.currentTime, .1); const v = .18 + near * .9;
      if (kind === 'keys') { puff(wall, 'bandpass', rnd(900, 1700), 2, .9 * v, .001, .03); tone(wall, rnd(150, 200), .10 * v, .001, .03, 'square'); }
      else if (kind === 'steps') { puff(wall, 'lowpass', 160, 1, 1.3 * v, .01, .15); }
      else if (kind === 'breath') { puff(wall, 'bandpass', 480, .8, .55 * v, 1.0, .5); puff(wall, 'bandpass', 330, .8, .6 * v, .5, 1.0, 1.55); }
      else if (kind === 'water') puff(wall, 'bandpass', rnd(600, 1100), .6, .5 * v, .15, .5);
      else if (kind === 'voice') { const f = rnd(115, 175); tone(wall, f, .30 * v, .04, rnd(.1, .26), 'sawtooth', 0, f * rnd(.82, 1.12)); }
      else if (kind === 'tv') { if (Math.random() < .5) tone(wall, rnd(180, 420), .16 * v, .05, .3, 'sawtooth'); else puff(wall, 'bandpass', rnd(400, 900), .8, .4 * v, .05, .5); } },
    hello() { if (!on) return; const f = 170; tone(wall, f, .5, .03, .16, 'sawtooth', 0, f * 1.12); tone(wall, f * 1.15, .5, .03, .28, 'sawtooth', .2, f * .85); },
    chord() { if (!on) return; [196, 293.7, 392, 493.9].forEach((f, i) => bell(f, .05, i * .14)); }, low() { if (!on) return; tone(out, 55, .4, .4, 3, 'sine'); tone(out, 82.4, .16, .6, 3, 'sine'); }
  };
  return api;
};
