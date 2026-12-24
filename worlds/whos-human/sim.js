/* The night. Minutes run from 23:40 (t = 0) to 06:00 (t = 380).
   Each of the six rooms is given to a person or an agent by a fair coin. Both keep the same kind of
   night: the agents run the lamp, the television and the shower on the same sort of timetable, because
   the company asked that nobody should be able to tell. What differs:
     - a person can notice you, and only if awake;
     - only a person can put feet in the light, an eye behind the peephole, or a towel along the gap;
     - sounds in an agent's room tend to be more even than sounds in a person's, but the two overlap.
   Nothing here is adjusted to suit the ending. */
(function (root) {
  const END = 380, STEP = 0.5;
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const GUESTS = [
    { room: 401, name: 'Ines Carvalho', first: 'Ines', temper: 'bold', bed: 70, wakes: 2.2, likes: ['talk', 'pace', 'read'] },
    { room: 402, name: 'Dov Perlman', first: 'Dov', temper: 'counts', bed: 95, wakes: 1.4, likes: ['type', 'read', 'tv'] },
    { room: 403, name: 'Wren Adeyemi', first: 'Wren', temper: 'hides', bed: 110, wakes: 2.4, likes: ['type', 'tv', 'read'] },
    { room: 404, name: 'Tomasz Zielinski', first: 'Tomasz', temper: 'deaf', bed: 80, wakes: 1.0, likes: ['type', 'pace', 'read'] },
    { room: 405, name: 'Priya Raman', first: 'Priya', temper: 'talks', bed: 125, wakes: 1.6, likes: ['type', 'talk', 'tv'] },
    { room: 406, name: 'Hal Whitcombe', first: 'Hal', temper: 'slow', bed: 35, wakes: 2.8, likes: ['tv', 'pace', 'tv'] }
  ];
  function make(seed, force) {
    const R = rng(seed), gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += R(); return (s - 3) / 0.7071; };
    const pick = a => a[(R() * a.length) | 0];
    const guests = GUESTS.map((g, i) => {
      const coin = R() < 0.5;
      const human = force ? !!force[i] : coin;
      const even = Math.max(0.05, Math.min(0.97, (human ? 0.32 : 0.68) + gauss() * 0.16));
      // the evening, then sleep, then the times they wake
      const plan = []; let t = 0;
      const bed = Math.max(12, g.bed + gauss() * 22), shower = 5 + R() * Math.max(6, bed - 20);
      while (t < bed) {
        if (t >= shower && !plan.some(p => p.act === 'shower')) { plan.push({ t0: t, act: 'shower' }); t += 7 + R() * 5; }
        else { plan.push({ t0: t, act: pick(g.likes) }); t += 9 + R() * 16; }
      }
      const tvOn = R() < 0.18; // sleeps with the television on
      t = bed; plan.push({ t0: t, act: 'sleep', tv: tvOn });
      const up = 356 + R() * 40; let next = t + 25 + R() * (560 / (1 + g.wakes));
      while (next < up - 12) {
        plan.push({ t0: next, act: R() < 0.55 ? g.likes[(R() * 2) | 0] : 'read' });
        next += 9 + R() * 22; plan.push({ t0: next, act: 'sleep', tv: tvOn && R() < 0.5 });
        next += 35 + R() * (620 / (1 + g.wakes));
      }
      if (up < END) plan.push({ t0: up, act: 'read' });
      return Object.assign({ i, human, even: human && g.temper === 'slow' ? { sleep: 0.95, up: even } : { sleep: even, up: even }, plan, bed,
        wokenTill: -1, noticed: [], noticeUntil: -1, times: 0, react: null, dnd: false, towel: false, minutes: 0, minutesAwake: 0, knocks: 0, visits: 0, hellos: 0, lit: true }, g);
    });
    const S = { seed, t: 0, guests, visits: [], cur: null, tape: [], envelope: null, says: [], you: { at: 7, door: 6, pose: 'stand' }, over: false, R };
    return S;
  }
  const planAt = (g, t) => { let p = g.plan[0]; for (const q of g.plan) if (q.t0 <= t) p = q; return p; };
  // what the room is doing right now
  function state(S, g) {
    const p = planAt(g, S.t); let act = p.act, lamp = act !== 'sleep', tv = act === 'tv' || (act === 'sleep' && p.tv);
    if (act === 'sleep' && S.t < g.wokenTill) { act = 'listen'; lamp = false; }
    if (act === 'talk' && S.t > 85) act = 'read';
    let feet = false, eye = false, quiet = false; const r = g.react;
    if (r) {
      const s = S.t - r.t;
      if (g.human) {
        if (g.temper === 'bold') { if (s > 1.5) { feet = true; act = 'door'; quiet = true; } eye = s > 5 && (s % 11) < 7; }
        else if (g.temper === 'counts') { quiet = true; act = 'still'; }
        else if (g.temper === 'hides') { lamp = false; tv = false; quiet = true; act = 'hide'; }
        else if (g.temper === 'deaf') { if (s > 4) { feet = true; act = 'door'; quiet = true; } eye = s > 6 && s < 13; }
        else if (g.temper === 'talks') { quiet = true; act = 'still'; if (s > 6) { act = 'door'; feet = true; } }
        else if (g.temper === 'slow') { if (s > 5) { feet = true; act = 'door'; quiet = true; } eye = s > 9 && s < 15; }
      } else if (r.kind === 'dark') { lamp = false; tv = false; quiet = true; }
      else if (r.kind === 'hush') quiet = true;
    }
    if (g.towel) { feet = false; }
    const awake = g.human && act !== 'sleep';
    return { act, lamp, tv, feet, eye, quiet, awake, dnd: g.dnd, towel: g.towel,
      sound: quiet ? null : act === 'sleep' ? (tv ? 'tv' : 'breath') : act === 'shower' ? 'water' : act === 'type' ? 'keys' : act === 'pace' ? 'steps' : act === 'talk' ? 'voice' : act === 'tv' ? 'tv' : null,
      even: act === 'sleep' ? g.even.sleep : g.even.up };
  }
  function notice(S, g, how) {
    if (S.t < g.noticeUntil) { g.noticeUntil = S.t + 6; return; }
    g.noticeUntil = S.t + 8; g.times++; g.react = { t: S.t, how, said: 0 };
    if (g.human) {
      g.noticed.push({ t: S.t, how });
      if (g.temper === 'counts') { if (g.times === 2) g.dnd = true; if (g.times >= 3) g.towel = true; }
      if (g.temper === 'talks' && g.times >= 2) g.dnd = true;
      if (g.temper === 'hides' && g.times >= 3) g.towel = true;
    }
  }
  const say = (S, g, text) => S.says.push({ t: S.t, i: g.i, text });
  /* you = {door: 0..5 when you are stopped at a door, 6 at your own, -1 while walking; at: position; pose: stand|ear|low} */
  function tick(S, you) {
    if (S.over) return;
    S.you = you;
    const door = you.door;
    if (S.cur && S.cur.door !== door) { S.cur.t1 = S.t; S.cur = null; }
    if (door >= 0 && door < 6) {
      const g = S.guests[door];
      if (!S.cur) { S.cur = { door, t0: S.t, t1: S.t, knocks: 0, ear: 0, low: 0, feet: 0 }; S.visits.push(S.cur); g.visits++; g.sensed = S.R(); }
      S.cur.t1 = S.t + STEP; g.minutes += STEP; if (you.pose === 'ear') S.cur.ear += STEP; if (you.pose === 'low') S.cur.low += STEP;
      const st = state(S, g);
      if (st.awake) g.minutesAwake += STEP;
      if (st.feet) S.cur.feet += STEP;
      if (g.human) {
        if (st.awake) { let h = g.temper === 'deaf' ? 0.04 : 0.06; if (you.pose !== 'stand') h += 0.04; if (!st.lamp) h += 0.02; if (S.R() < h * STEP || S.t < g.noticeUntil) notice(S, g, 'light'); }
      } else if (!g.react && S.t - S.cur.t0 >= 6) {
        const u = g.sensed; g.react = { t: S.t, kind: u < 0.22 ? 'dark' : u < 0.44 ? 'hello' : u < 0.6 ? 'dnd' : u < 0.8 ? 'hush' : 'none', said: 0 }; g.noticeUntil = S.t + 12; if (g.react.kind === 'dnd') g.dnd = true;
      }
    }
    for (const g of S.guests) {
      const r = g.react; if (!r) continue; const s = S.t - r.t;
      if (door === g.i && S.t >= g.noticeUntil - 1) g.noticeUntil = S.t + 1 + STEP; // they wait until you have gone
      if (g.human) {
        if (g.temper === 'talks' && door === g.i) { if (r.said < 1 && s >= r.wait1) { r.said = 1; g.hellos++; say(S, g, 'Hello?'); } if (r.said < 2 && s >= r.wait1 + 5) { r.said = 2; g.hellos++; say(S, g, 'Is somebody there?'); } }
        if (r.wait1 === undefined) r.wait1 = 0.5 + S.R() * 3;
      } else if (r.kind === 'hello' && r.said < 1 && s >= 2 && door === g.i) { r.said = 1; say(S, g, 'Hello?'); }
      if (r.reply !== undefined && !r.replied && S.t >= r.reply && door === g.i) { r.replied = true; say(S, g, r.words); }
      if (S.t > g.noticeUntil) g.react = null;
    }
    if (((S.t / STEP) | 0) % 1 === 0) S.tape.push({ t: S.t, you: { at: you.at, door, pose: you.pose }, r: S.guests.map(g => { const s = state(S, g); return [s.act, s.lamp ? 1 : 0, s.tv ? 1 : 0, s.feet ? 1 : 0, s.towel ? 1 : 0, g.react && g.human ? 1 : 0]; }) });
    S.t += STEP; if (S.t >= END) { S.t = END; S.over = true; if (S.cur) S.cur.t1 = S.t; }
  }
  function knock(S) {
    if (!S.cur) return null; const g = S.guests[S.cur.door]; S.cur.knocks++; g.knocks++;
    const words = pick(S, { bold: ['Who is it?', 'Yes?'], counts: ['Yes?', 'I didn’t order anything.'], hides: ['Yes?'], deaf: ['Yes?'], talks: ['Who’s there?', 'Hello?'], slow: ['Hang on. Hang on.', 'Who’s that?'] }[g.temper]);
    if (g.human) {
      if (g.temper === 'deaf') return g;
      let st = state(S, g);
      if (!st.awake && S.R() < 0.5) { g.wokenTill = S.t + 25; st = state(S, g); }
      if (st.awake) { notice(S, g, 'knock'); const p = { bold: 0.6, counts: 0.35, hides: 0, talks: 0.95, slow: 0.7 }[g.temper]; if (S.R() < p) { g.react.reply = S.t + 0.5 + S.R() * 3; g.react.words = words; g.react.said = 1; } }
    } else {
      if (!g.react) g.react = { t: S.t, kind: 'none', said: 1 }; g.noticeUntil = S.t + 10;
      if (S.R() < 0.5) { g.react.reply = S.t + 2; g.react.replied = false; g.react.words = words; }
    }
    return g;
  }
  const pick = (S, a) => a[(S.R() * a.length) | 0];
  // returns 'blocked' if a towel is along the gap
  function slide(S, door) {
    if (door < 6 && S.guests[door].towel) return 'blocked';
    const g = door < 6 ? S.guests[door] : null, st = g && state(S, g);
    S.envelope = { door, t: S.t, how: door === 6 ? 'self' : 'you', awake: !!(st && st.awake) }; S.over = true; if (S.cur) S.cur.t1 = S.t; return 'gone';
  }
  // six o'clock and the envelope is still in your hand: the company goes by the corridor
  function company(S) {
    let best = -1, m = 0; S.guests.forEach(g => { if (g.minutes > m) { m = g.minutes; best = g.i; } });
    const drawn = best < 0; if (drawn) best = (S.R() * 6) | 0;
    S.envelope = { door: best, t: END, how: drawn ? 'drawn' : 'corridor', awake: state(S, S.guests[best]).awake }; return S.envelope;
  }
  const clock = t => { const m = (23 * 60 + 40 + Math.floor(t)) % 1440, h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0'); };
  root.SIM = { END, STEP, GUESTS, make, tick, knock, slide, company, state, clock, rng };
})(typeof window === 'undefined' ? globalThis : window);
