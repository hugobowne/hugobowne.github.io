/* Sound for Inbox, all made here with WebAudio. Silent until SOUND.toggle() is called.
   Numbers worth turning: MASTER (overall level), PLUCK_GAP (seconds between the slow notes). */
window.SOUND = (() => {
  const MASTER = 0.8, PLUCK_GAP = [2.6, 6.5];
  let ctx, out, wet, on = false, noiseBuf, wind, windGain, other = 0, dusk = 0, nextNote = 0, drone;
  const N = (t, f) => 440 * Math.pow(2, (t - 69) / 12) * (f || 1);
  const SCALE = [50, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78];      // D, open and warm
  const EVE   = [50, 57, 58, 62, 64, 65, 69, 70, 74, 76, 77];      // the same, clouded over

  function boot() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    out.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a canyon's echo: long, darkening, a little uneven
    const len = ctx.sampleRate * 4.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++) { const t = i / len, k = 0.55 * (1 - t) + 0.03;
        lp += k * ((Math.random() * 2 - 1) - lp);
        b[i] = lp * Math.pow(1 - t, 2.6) * (1 + 0.7 * Math.exp(-Math.pow((t - 0.17 - c * .03) * 40, 2))); } }
    const rev = ctx.createConvolver(); rev.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.9; wet.connect(rev).connect(out);
    // wind
    wind = ctx.createBufferSource(); wind.buffer = noiseBuf; wind.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 340; bp.Q.value = 0.7;
    windGain = ctx.createGain(); windGain.gain.value = 0.05;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 190; lfo.connect(lg).connect(bp.frequency); lfo.start();
    const lfo2 = ctx.createOscillator(), lg2 = ctx.createGain(); lfo2.frequency.value = 0.113; lg2.gain.value = 0.03; lfo2.connect(lg2).connect(windGain.gain); lfo2.start();
    wind.connect(bp).connect(windGain).connect(out); wind.start();
    // two soft held notes
    drone = ctx.createGain(); drone.gain.value = 0.028; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    [[38, 1], [45, 1.003], [50, .998]].forEach(([n, f]) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = N(n, f); o.connect(lp); o.start(); });
    lp.connect(drone).connect(out); drone.connect(wet);
    return true;
  }
  const live = () => on && ctx && ctx.state === 'running';
  function env(peak, a, d, t = ctx.currentTime) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); return g; }
  function string(note, peak = .16, dur = 2.6, bright = 1, t = ctx.currentTime, det = 1) {
    const f = N(note, det), g = env(peak, 0.012, dur, t);
    [[1, 1], [2, .34 * bright], [3, .16 * bright], [4.02, .07 * bright]].forEach(([m, a]) => {
      const o = ctx.createOscillator(), q = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m; q.gain.setValueAtTime(a, t); q.gain.exponentialRampToValueAtTime(a * .02 + .0001, t + dur / m);
      o.connect(q).connect(g); o.start(t); o.stop(t + dur + .2); });
    g.connect(out); const s = ctx.createGain(); s.gain.value = .55; g.connect(s).connect(wet);
  }
  function hiss(freq, q, peak, a, d, type = 'bandpass', to) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    const t = ctx.currentTime; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + a + d);
    const g = env(peak * 1.9, a, d); s.connect(f).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 2); s.stop(t + a + d + .1);
  }
  const fx = {
    paper() { for (let i = 0; i < 5; i++) setTimeout(() => live() && hiss(2200 + Math.random() * 2600, 1.2, .05 + Math.random() * .05, .008, .07 + Math.random() * .08), i * 55 + Math.random() * 30); },
    fold()  { hiss(1800, 1, .07, .01, .12); setTimeout(() => live() && hiss(3000, 1.5, .05, .01, .09), 90); },
    lift()  { string(74, .05, .5, .4); },
    set()   { hiss(500, 2, .16, .003, .07); string(45, .10, .25, .2); },
    drop()  { hiss(900, 1.4, .12, .004, .1); string(57, .09, .6, .3); },
    scrape(){ hiss(1300 + Math.random() * 500, 5, .10, .05, .2); },
    whoosh(){ hiss(300, .8, .16, .5, 1.6, 'bandpass', 900); },
    burner(){ hiss(700, .6, .10, .15, .9, 'lowpass', 300); },
    hum()   { string(69, .10, 3, 1.2); string(76, .05, 3, 1.2, ctx.currentTime + .08); },
    falsehum() { string(69, .10, 3, 1.6, undefined, 1.012); string(75, .06, 3, 1.4, ctx.currentTime + .08); },
    word()  { string(81 + [0, 2, 5][Math.random() * 3 | 0], .022, .6, .5); },
    snap()  { hiss(4200, 1, .22, .002, .09); string(86, .12, .5, 1.6); setTimeout(() => live() && string(62, .1, 2.4, 1), 120); },
    found() { [62, 63, 69, 75].forEach((n, i) => string(n, .08, 3.2, 1.3, ctx.currentTime + i * .13)); },
    gift()  { [62, 66, 69, 74, 78].forEach((n, i) => string(n, .08, 2.6, .8, ctx.currentTime + i * .1)); },
    lamp()  { [57, 64, 69].forEach((n, i) => string(n, .08, 3.6, .5, ctx.currentTime + i * .2)); },
    taken() { string(51, .15, 3.4, 1); string(57, .1, 3.4, 1, ctx.currentTime + .3); },
    knock() { hiss(260, 3, .5, .002, .09); setTimeout(() => live() && hiss(240, 3, .4, .002, .09), 240); },
    home()  { [50, 57, 62, 66, 69, 74].forEach((n, i) => string(n, .1, 5, .7, ctx.currentTime + i * .22)); },
    wrong() { [50, 51, 57, 63].forEach((n, i) => string(n, .12, 6, 1.2, ctx.currentTime + i * .34)); },
  };
  return {
    get on() { return on; },
    toggle() {
      if (!ctx && !boot()) return false;
      on = !on; ctx.resume && ctx.resume();
      out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(on ? MASTER : 0, ctx.currentTime, on ? .7 : .12);
      nextNote = ctx.currentTime + 1; return on;
    },
    play(name) { if (live() && fx[name]) try { fx[name](); } catch (e) {} },
    mood(o, d) { other = o; dusk = d; },                 // o: things on the bare rock, d: 0 morning .. 1 dusk
    tick() {
      if (!live() || ctx.currentTime < nextNote) return;
      const s = dusk > .8 ? EVE : SCALE, i = Math.random() * s.length | 0;
      string(s[i], .06, 4, .5); if (Math.random() < .4) string(s[(i + 2) % s.length], .04, 4, .4, ctx.currentTime + .28);
      if (Math.random() < other * .16) string(s[i] + 6, .035, 5, 1.2, ctx.currentTime + .9, 1.01);   // its own note, a little off
      nextNote = ctx.currentTime + PLUCK_GAP[0] + Math.random() * (PLUCK_GAP[1] - PLUCK_GAP[0]);
    },
    hidden(h) { if (ctx) h ? ctx.suspend() : on && ctx.resume(); },
  };
})();
