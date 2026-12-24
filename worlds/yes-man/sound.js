// All sound is made here, from nothing. Off until asked for.
window.Sound = (() => {
  let ac, out, wet, on = false, noise, river, drone = [];
  const now = () => ac.currentTime;
  function start() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createGain(); out.gain.value = 0;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; out.connect(lim); lim.connect(ac.destination);
    // canyon echo
    const len = ac.sampleRate * 3.4, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .42 * t); d[i] = lp * Math.pow(1 - t, 3.2); } }
    const rev = ac.createConvolver(); rev.buffer = ir; wet = ac.createGain(); wet.gain.value = .5; wet.connect(rev); rev.connect(out);
    const nb = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; noise = nb;
    // the river: thick, low, slow
    river = ac.createGain(); river.gain.value = .10; river.connect(out);
    const r = src(noise, true), f = filt('lowpass', 210, .8); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .11; lg.gain.value = 90; l.connect(lg); lg.connect(f.frequency); l.start(); r.connect(f); f.connect(river); r.start();
    const w = src(noise, true), wf = filt('bandpass', 620, .6), wg = ac.createGain(); wg.gain.value = .10; const wl = ac.createOscillator(), wlg = ac.createGain(); wl.frequency.value = .07; wlg.gain.value = .07; wl.connect(wlg); wlg.connect(wg.gain); wl.start(); w.connect(wf); wf.connect(wg); wg.connect(river); w.start();
    // a held chord that sweetens as he does
    [73.4, 110, 146.8, 185, 220, 277.2].forEach((hz, i) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = i < 2 ? 'sine' : 'triangle'; o.frequency.value = hz; o.detune.value = (i % 2 ? 4 : -4); g.gain.value = 0; o.connect(g); g.connect(out); g.connect(wet); o.start(); drone.push(g);
    });
    mood(0);
  }
  const src = (b, loop) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = !!loop; return s; };
  const filt = (t, f, q) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q || 1; return b; };
  function env(g, a, peak, d, t) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(hz, a, d, peak, type, t, bend) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(hz, t); if (bend) o.frequency.exponentialRampToValueAtTime(hz * bend, t + a + d); env(g, a, peak, d, t); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + a + d + .05); }
  function puff(type, f0, f1, q, a, d, peak, t) { const s = src(noise), f = filt(type, f0, q), g = ac.createGain(); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, a, peak, d, t); s.connect(f); f.connect(g); g.connect(out); g.connect(wet); s.start(t, Math.random() * 2); s.stop(t + a + d + .05); }
  function mood(p) { // p: -5..6
    if (!ac) return; const s = Math.max(0, Math.min(1, p / 5)), sour = Math.max(0, Math.min(1, -p / 5));
    const lv = [.045, .030, .012 + .018 * s, .022 * s, .010 + .014 * s, .012 * s]; drone.forEach((g, i) => g.gain.setTargetAtTime(lv[i] * (1 - sour * (i > 1 ? .8 : 0)), now(), 1.5));
  }
  const api = {
    get on() { return on; },
    toggle() { if (!ac) start(); on = !on; ac.resume && ac.resume(); out.gain.cancelScheduledValues(now()); out.gain.setTargetAtTime(on ? .9 : 0, now(), on ? .8 : .08); return on; },
    hush(h) { if (ac && on) out.gain.setTargetAtTime(h ? 0 : .9, now(), .2); },
    mood,
    thud() { const t = now(); tone(74, .004, .35, .7, 'sine', t, .55); puff('lowpass', 900, 120, .7, .003, .22, .5, t); },
    // a sound stone rings; a cracked one buzzes and dies
    knock(cracked) {
      const t = now(); puff('bandpass', 1900, 1200, 2, .001, .03, .35, t);
      if (cracked) { [212, 331, 487].forEach((f, i) => tone(f, .002, .10 - .02 * i, .22, 'triangle', t, .94)); puff('bandpass', 420, 300, 5, .004, .14, .35, t + .012); }
      else [523, 1187, 1981, 2890].forEach((f, i) => tone(f, .002, 1.9 / (1 + i * .8), .24 / (1 + i * 1.1), 'sine', t));
    },
    squelch(v) { const t = now(); puff('bandpass', 260 + 300 * v, 130, 3.5, .02, .12, .10 + .25 * v, t); },
    pop() { const t = now(); tone(180, .003, .12, .25, 'sine', t, 2.2); },
    // his voice: a big chest and a moving mouth
    talk(n, please) {
      const t0 = now() + .03, base = 62 + 7 * Math.max(0, please) + 2 * Math.min(0, please);
      for (let i = 0; i < n; i++) {
        const t = t0 + i * .17 + Math.random() * .02, d = .15 + Math.random() * .07, hz = base * (1 + (Math.random() - .5) * .10 + (please > 2 ? .10 * Math.sin(i * 1.3) : -.05 * i / n));
        const o = ac.createOscillator(), o2 = ac.createOscillator(); o.type = 'sawtooth'; o2.type = 'sine'; o.frequency.setValueAtTime(hz, t); o.frequency.linearRampToValueAtTime(hz * (.94), t + d); o2.frequency.value = hz;
        const g = ac.createGain(); env(g, .035, .30, d, t); const v = [[320, 780], [520, 1050], [420, 1900], [300, 640], [640, 1180]][Math.random() * 5 | 0];
        v.forEach((f, k) => { const b = filt('bandpass', f, 6); o.connect(b); const bg = ac.createGain(); bg.gain.value = k ? .55 : 1; b.connect(bg); bg.connect(g); }); const lo = ac.createGain(); lo.gain.value = .5; o2.connect(lo); lo.connect(g);
        g.connect(out); g.connect(wet); o.start(t); o2.start(t); o.stop(t + d + .1); o2.stop(t + d + .1);
      }
    },
    purr(p) { const t = now(); [146.8, 220, 277.2, 370].slice(0, 2 + Math.max(0, Math.min(2, p | 0))).forEach((f, i) => tone(f, .12 + .05 * i, 1.4, .10, 'triangle', t + i * .07)); },
    hurt() { const t = now(); tone(98, .06, .9, .22, 'triangle', t, .72); tone(116.5, .08, .8, .12, 'triangle', t, .72); },
    splash(big) { const t = now(); puff('lowpass', 1400, 130, .8, .02, .9, big ? .7 : .35, t); tone(90, .01, .5, big ? .5 : .2, 'sine', t + .03, .5); for (let i = 0; i < 6; i++) tone(200 + Math.random() * 400, .005, .08, .06, 'sine', t + .25 + Math.random() * .7, 1.8); },
    rise() { const t = now(); puff('lowpass', 90, 700, 1, 1.4, 2.2, .6, t); tone(36.7, .9, 2.8, .5, 'sine', t, 1.1); tone(55, 1.1, 2.6, .25, 'triangle', t); },
    creak() { const t = now(); for (let i = 0; i < 5; i++) puff('bandpass', 300 + Math.random() * 500, 180, 9, .004, .05, .4, t + i * .05 + Math.random() * .03); },
    snap() { const t = now(); puff('highpass', 1800, 300, .7, .001, .12, .9, t); tone(58, .003, 1.1, .8, 'sine', t, .5); puff('lowpass', 700, 70, .7, .01, 1.3, .8, t + .04); },
    step() { const t = now(); puff('bandpass', 700 + Math.random() * 300, 300, 2, .002, .05, .07, t); },
    birds() { const t = now(); for (let i = 0; i < 12; i++) { const a = t + Math.random() * 3; tone(1500 + Math.random() * 1300, .01, .09, .035, 'sine', a, 1.3); tone(1900 + Math.random() * 900, .01, .07, .025, 'sine', a + .11, .8); } },
    chord(good) { const t = now(); (good ? [146.8, 220, 293.7, 370, 440, 587.3] : [73.4, 110, 116.5, 174.6]).forEach((f, i) => tone(f, .5 + .15 * i, 5, .11, 'triangle', t + i * (good ? .16 : .3))); },
  };
  // every effect is silent (and free) until sound has been switched on
  for (const k of Object.keys(api)) if (typeof api[k] === 'function' && !['toggle', 'hush', 'mood'].includes(k)) { const f = api[k]; api[k] = (...a) => { if (on) try { f(...a); } catch (e) {} }; }
  return api;
})();
