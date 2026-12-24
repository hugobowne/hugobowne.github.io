/* Suitcase: the whole simulation. No drawing in here.
   Every memory in the case is one tool plus what the suitcase was told about the thing it belongs to.
   In front of a thing it has no memory of, it takes the memory of whatever that thing most resembles. */
(function (root) {
  // w,h: room each takes in the 4 by 3 case
  const TOOLS = {
    rope:    { home: 'boat',    w: 2, h: 2 },
    fish:    { home: 'pelican', w: 3, h: 1 },
    can:     { home: 'tree',    w: 2, h: 2 },
    key:     { home: 'clock',   w: 2, h: 1 },
    blanket: { home: 'sleeper', w: 2, h: 3 },
    matches: { home: 'lamp',    w: 2, h: 1 },
    hat:     { home: 'you',     w: 2, h: 2 },
  };
  const GRID = { w: 4, h: 3 };
  const ROUND = ['boat', 'pelican', 'tree', 'clock', 'sleeper', 'lamp'];
  const TRAITS = {
    boat:    ['wood', 'hollow', 'sea', 'restless'],
    pelican: ['alive', 'sea', 'noise', 'restless', 'sleeps'],
    tree:    ['alive', 'wood', 'tall', 'still'],
    clock:   ['wood', 'hollow', 'tall', 'face', 'noise', 'still'],
    sleeper: ['face', 'sleeps', 'still', 'noise', 'night'],
    lamp:    ['tall', 'hollow', 'still', 'night', 'watches'],
    you:     ['alive', 'face', 'sea', 'restless', 'sleeps', 'noise'],
  };
  const toolOf = {}; for (const t in TOOLS) toolOf[TOOLS[t].home] = t;

  // A likeness counts for more when fewer things share it.
  const weight = {};
  for (const k in TRAITS) for (const q of TRAITS[k]) weight[q] = (weight[q] || 0) + 1;
  for (const q in weight) weight[q] = Math.log(8 / weight[q]);

  // What does it do in front of `thing`, whose qualities right now are `now`?
  function choose(thing, now, pack, last) {
    const own = toolOf[thing];
    if (pack.includes(own)) return { tool: own, knows: true, like: thing, why: null };
    let best = null;
    for (const tool of pack) {
      const home = TOOLS[tool].home, shared = now.filter(q => TRAITS[home].includes(q));
      const score = shared.reduce((s, q) => s + weight[q], 0);
      if (!shared.length) continue;
      if (!best || score > best.score + 1e-9 || (Math.abs(score - best.score) < 1e-9 && tool === last)) {
        const why = shared.slice().sort((a, b) => weight[b] - weight[a])[0];
        best = { tool, knows: false, like: home, why, score };
      }
    }
    return best || { tool: last || pack[0], knows: false, like: null, why: null };
  }

  function night(pack) {
    let last = null; const out = {};
    for (const th of ROUND) { out[th] = choose(th, TRAITS[th], pack, last); last = out[th].tool; }
    return out;
  }

  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const DAYS = 365;
  // Day 1 is midsummer. Chances are per day.
  const RAIN  = d => [.03, .12, .22, .12][Math.floor(d / 91.3) % 4];
  const STORM = d => [.01, .05, .09, .04][Math.floor(d / 91.3) % 4];
  const WAKES = { rope: 1 / 90, fish: 1 / 90, can: 1 / 30, key: 1 / 30, matches: 1 / 45, hat: 1 / 120 };
  const LEAVES = { key: 1 / 60, matches: 1 / 90 };

  function year(pack, seed) {
    const R = rng(seed), things = {}, days = [], events = [];
    const note = (day, thing, kind, extra) => events.push(Object.assign({ day, thing, kind }, extra));
    for (const th of ROUND) things[th] = { now: TRAITS[th].slice(), count: {}, tool: null, knows: false, choice: null, gone: 0, bare: 0, stopped: 0, awake: 0, wreck: 0 };
    let last = null, thirst = 0, storms = 0, rains = 0;
    const lose = (t, ...qs) => { t.now = t.now.filter(q => !qs.includes(q)); };
    for (let d = 1; d <= DAYS; d++) {
      const rain = R() < RAIN(d), storm = R() < STORM(d), wake = R(), leave = R(), ship = R();
      if (storm) storms++; if (rain) rains++;
      const today = {};
      for (const th of ROUND) {
        const t = things[th];
        // Once a thing is gone it keeps doing what it did there.
        const c = t.gone ? t.choice : choose(th, t.now, pack, t.tool || last);
        if (t.choice && c.tool !== t.choice.tool) note(d, th, 'switch', { from: t.choice.tool, to: c.tool, why: c.why, like: c.like });
        t.choice = c; t.tool = c.tool; t.knows = c.knows;
        t.count[c.tool] = (t.count[c.tool] || 0) + 1; last = c.tool; today[th] = c.tool;
      }
      const T = things;
      if (storm && !T.boat.gone && T.boat.tool !== 'rope') { T.boat.gone = d; note(d, 'boat', 'gone'); }
      if (!T.pelican.gone && leave < (LEAVES[T.pelican.tool] || 0)) { T.pelican.gone = d; note(d, 'pelican', 'gone'); }
      thirst = T.tree.tool === 'can' ? 0 : rain ? Math.max(0, thirst - 12) : thirst + 1;
      if (!T.tree.bare && thirst > 30) { T.tree.bare = d; lose(T.tree, 'alive'); note(d, 'tree', 'bare'); }
      if (!T.clock.stopped && d === 8 && T.clock.tool !== 'key') { T.clock.stopped = d; lose(T.clock, 'noise'); note(d, 'clock', 'stopped'); }
      if (!T.sleeper.awake && wake < (WAKES[T.sleeper.tool] || 0)) { T.sleeper.awake = d; lose(T.sleeper, 'sleeps', 'night'); T.sleeper.now.push('watches'); note(d, 'sleeper', 'awake'); }
      if (!T.lamp.wreck && T.lamp.tool !== 'matches' && ship < (storm ? .08 : .004)) { T.lamp.wreck = d; note(d, 'lamp', 'wreck', { storm }); }
      days.push({ today, rain, storm });
    }
    const you = choose('you', TRAITS.you, pack, last);
    const kept = ROUND.filter(th => things[th].knows);
    return { things, days, events, storms, rains, you, kept, seed };
  }

  // Fit tools into the grid, turning them if needed. Returns {tool:{x,y,w,h}} or null.
  function fit(pack) {
    const order = pack.slice().sort((a, b) => TOOLS[b].w * TOOLS[b].h - TOOLS[a].w * TOOLS[a].h);
    const g = Array(GRID.w * GRID.h).fill(0), out = {};
    const go = i => {
      if (i === order.length) return true;
      const t = TOOLS[order[i]], shapes = t.w === t.h ? [[t.w, t.h]] : [[t.w, t.h], [t.h, t.w]];
      for (const [w, h] of shapes) for (let y = 0; y + h <= GRID.h; y++) for (let x = 0; x + w <= GRID.w; x++) {
        let ok = true;
        for (let a = 0; a < h && ok; a++) for (let b = 0; b < w; b++) if (g[(y + a) * GRID.w + x + b]) { ok = false; break; }
        if (!ok) continue;
        for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) g[(y + a) * GRID.w + x + b] = 1;
        out[order[i]] = { x, y, w, h };
        if (go(i + 1)) return true;
        for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) g[(y + a) * GRID.w + x + b] = 0;
      }
      return false;
    };
    return go(0) ? out : null;
  }

  const Sim = { TOOLS, GRID, ROUND, TRAITS, DAYS, toolOf, weight, choose, night, year, fit, rng };
  root.Sim = Sim; if (typeof module !== 'undefined') module.exports = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
