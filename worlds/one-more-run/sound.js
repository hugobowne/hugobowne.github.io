/* Sound for One More Run, all made here with WebAudio, silent until SOUND.toggle().
   Every agent that is working adds its own part to one slow groove, so the house gets busier as you say yes.
   Numbers worth turning: LEVEL (overall), BPM (the groove), DUCK (how muffled the garage gets when you sit with Inez). */
window.SOUND = (() => {
  const LEVEL = .75, BPM = 104, DUCK = 420;
  let ctx, out, music, musicLP, wet, noise, on = false, step = 0, next = 0, mood = { running: [], view: 'house', dawn: 0, asleep: false }, pad, padG, lastThud = 0;
  const F = n => 440 * Math.pow(2, (n - 69) / 12), SC = [45, 48, 52, 55, 57, 60, 62, 64, 67, 69, 72, 76];
  function boot() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC(); out = ctx.createGain(); out.gain.value = 0;
    const c = ctx.createDynamicsCompressor(); c.threshold.value = -18; c.ratio.value = 5; out.connect(c).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let k = 0; k < 2; k++) { const b = ir.getChannelData(k); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += (.5 * (1 - t) + .04) * (Math.random() * 2 - 1 - lp); b[i] = lp * Math.pow(1 - t, 3); } }
    const rv = ctx.createConvolver(); rv.buffer = ir; wet = ctx.createGain(); wet.gain.value = .7; wet.connect(rv).connect(out);
    music = ctx.createGain(); music.gain.value = .8; musicLP = ctx.createBiquadFilter(); musicLP.type = 'lowpass'; musicLP.frequency.value = 9000; music.connect(musicLP).connect(out); const ms = ctx.createGain(); ms.gain.value = .35; musicLP.connect(ms).connect(wet);
    padG = ctx.createGain(); padG.gain.value = .05; const pl = ctx.createBiquadFilter(); pl.type = 'lowpass'; pl.frequency.value = 520; [[33, 1], [45, 1.004], [52, .997], [57, 1.002]].forEach(([n, k]) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = F(n) * k; const g = ctx.createGain(); g.gain.value = .3; o.connect(g).connect(pl); o.start(); }); pl.connect(padG).connect(out); padG.connect(wet); pad = pl;
    return true;
  }
  const live = () => on && ctx && ctx.state === 'running';
  function tone(f, peak, a, d, type = 'sine', to = out, t = ctx.currentTime, bend = 0, send = .4) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, t + a + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); o.connect(g).connect(to); if (send) { const s = ctx.createGain(); s.gain.value = send; g.connect(s).connect(wet); } o.start(t); o.stop(t + a + d + .05); }
  function hiss(f, q, peak, a, d, type = 'bandpass', to = out, t = ctx.currentTime, end) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (end) b.frequency.exponentialRampToValueAtTime(end, t + a + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); s.connect(b).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + a + d + .05); }
  // twelve little parts that lock together
  const PAT = [[0, 6, 12], [2, 10], [0, 3, 6, 9, 12, 15], [4, 12], [0, 8], [7, 14], [1, 5, 9, 13], [0, 10], [3, 11], [2, 6, 14], [5, 8, 13], [0, 4, 8, 12]];
  function play(i, t) { const n = SC[i]; if (i === 11) { tone(70, .34, .003, .16, 'sine', music, t, .55, 0); return; } if (i === 3) { hiss(1900, .8, .13, .002, .10, 'bandpass', music, t); return; } if (i === 2) { hiss(8200, 1.5, .035, .001, .035, 'highpass', music, t); return; }
    if (i < 5) tone(F(n - 12), .16, .006, .24, 'triangle', music, t, 0, .1); else tone(F(n + (Math.random() < .12 ? 12 : 0)), .055, .004, .28 + i * .02, i % 2 ? 'triangle' : 'square', music, t, 0, .5); }
  function tick() {
    if (!live()) return; const s16 = 60 / BPM / 4; if (next < ctx.currentTime) next = ctx.currentTime + .05;
    while (next < ctx.currentTime + .18) { const k = step % 16; for (const i of mood.running) if (PAT[i].includes(k)) play(i, next + (k % 2 ? s16 * .12 : 0)); step++; next += s16; }
    const T = ctx.currentTime, table = mood.view === 'table', end = mood.view === 'car'; musicLP.frequency.setTargetAtTime(table ? DUCK : mood.asleep ? 700 : end ? 200 : 9000, T, .5); music.gain.setTargetAtTime(end ? 0 : table ? .5 : mood.asleep ? .55 : .8, T, .5); padG.gain.setTargetAtTime(table || end ? .085 : .045, T, 1.5); pad.frequency.setTargetAtTime(420 + mood.dawn * 900 + (table ? 200 : 0), T, 1.5);
  }
  setInterval(tick, 60);
  const when = f => (...a) => { if (live()) f(...a); };
  return {
    get on() { return on; },
    toggle() { if (!ctx && !boot()) return false; on = !on; ctx.resume(); out.gain.setTargetAtTime(on ? LEVEL : 0, ctx.currentTime, .12); return on; },
    mood(m) { Object.assign(mood, m); }, hush(h) { if (ctx) h ? ctx.suspend() : on && ctx.resume(); },
    yes: when(i => { tone(F(SC[i] + 12), .13, .004, .35, 'triangle'); tone(F(SC[i] + 24), .05, .004, .5); hiss(500, 2, .1, .01, .3, 'bandpass', out, ctx.currentTime, 1500); }),
    report: when((i, brass) => { const n = SC[i] + 12; [0, 7].forEach((k, j) => tone(F(n + k), .05, .005, .5, 'sine', out, ctx.currentTime + j * .09)); if (brass) [0, 4, 7, 12, 16].forEach((k, j) => tone(F(69 + k), .09, .003, 1.4, 'triangle', out, ctx.currentTime + j * .06, 0, .8)); }),
    fail: when(() => { tone(150, .16, .004, .3, 'sawtooth', out, ctx.currentTime, .6); hiss(2500, 1, .12, .002, .15); }),
    thud: when(v => { const T = ctx.currentTime; if (T - lastThud < .05) return; lastThud = T; const k = Math.min(1, v / 9); tone(92 + Math.random() * 40, .26 * k, .004, .16, 'sine', out, T, .62, .15); hiss(420, 1.2, .10 * k, .002, .06); }),
    fit: when(n => { hiss(3200, 3, .2, .001, .05); tone(220, .2, .002, .2, 'square', out, ctx.currentTime, .5); [0, 5, 7].forEach((k, j) => tone(F(57 + n * 2 + k), .1, .004, 1.1, 'triangle', out, ctx.currentTime + .06 + j * .07, 0, .7)); }),
    wheel: when(() => { hiss(2600, 2, .16, .001, .05); [0, .09, .18].forEach(d => hiss(3400, 6, .10, .001, .03, 'bandpass', out, ctx.currentTime + .08 + d)); tone(130, .2, .003, .2); }),
    done: when(() => { tone(55, .25, .2, 2.2, 'sawtooth', out, ctx.currentTime, 1.25); [57, 61, 64, 69, 73].forEach((n, j) => tone(F(n), .09, .01, 2.4, 'triangle', out, ctx.currentTime + .3 + j * .1, 0, .8)); }),
    peel: when(v => { if (Math.random() < v) hiss(2600 + Math.random() * 1800, 2.2, .045, .008, .06); }),
    talk: when(() => { tone(190 + Math.random() * 60, .018, .03, .12, 'triangle', out, ctx.currentTime, .9 + Math.random() * .2, .2); }),
    alarm: when(() => { [0, .16, .32, .9, 1.06, 1.22].forEach(d => tone(1180, .07, .004, .1, 'square', out, ctx.currentTime + d)); }),
    door: when(() => { hiss(260, .8, .4, .3, 1.8, 'lowpass', out, ctx.currentTime, 900); }),
    splash: when(() => hiss(900, .7, .06, .01, .5, 'bandpass', out, ctx.currentTime, 300)),
    engine: when(() => { for (let i = 0; i < 40; i++) tone(48 + Math.min(i, 18) * 1.6, .11 * Math.min(1, i / 6) * Math.max(0, 1 - i / 42), .01, .13, 'sawtooth', out, ctx.currentTime + i * (.13 - Math.min(i, 18) * .0035), .8, .1); }),
    evening: when(() => { [45, 57, 64, 69, 73, 76].forEach((n, j) => tone(F(n), .07, .6, 6, 'triangle', out, ctx.currentTime + j * .5, 0, 1)); })
  };
})();
