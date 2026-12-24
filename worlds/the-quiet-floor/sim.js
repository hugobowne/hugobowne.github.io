// The rules. No drawing here; the same file runs in the page and in tests.
//
// A day is a fixed number of floors of daylight. Moving the lift one storey spends one. Standing still is free.
// Between 3 and 4 there are two storeys, because there is a floor there.
// You are paid for a client on the day you carry them, and never otherwise.
// Anyone you leave at dusk is looked after that night by the agents, and pays them every day from then on,
// because nobody on that floor has to wait for a lift. Each day, each of those clients also sends them one more
// just like themselves: one customer's fee the first day, two the second, three the third.
// A floor whose own person has gone earns half.
(function (root) {
  const W = root.WORDS || require('./words.js');
  const POS = { 0: 0, 1: 1, 2: 2, 3: 3, q: 4, 4: 5, 5: 6, 6: 7 };
  const FLOOR_AT = [0, 1, 2, 3, 'q', 4, 5, 6];
  const DAYLIGHT = 12, SEATS = 2;

  function newGame() {
    const g = { day: 0, pos: 0, light: DAYLIGHT, cabin: [], waiting: [], status: {}, grants: {}, gone: {},
      theirs: [], yours: [0, 0, 0, 0, 0], their: [0, 0, 0, 0, 0], open: [0, 0, 0, 0, 0], log: [], regular: {}, passed: {}, over: false };
    startDay(g); return g;
  }
  const person = a => W.PEOPLE[a.who];
  const isSmall = a => person(a).client && person(a).fee < 100;
  function sayOf(g, a) {
    if (a.id === 'odile2') { const m = g.their[g.day - 1]; return m > 0 ? a.say.replace('{THEIRS}', m.toLocaleString('en-US')) : a.sayNone; }
    return a.say;
  }
  function kindOf(a) { if (isSmall(a)) return 'small'; if (a.kind) return a.kind; if (person(a).home !== undefined) return 'question'; return null; }
  function startDay(g) {
    g.pos = g.day === 4 ? 7 : 0; g.light = DAYLIGHT; g.cabin = []; g.waiting = []; g.self = [];
    // The quiet floor's clients all pay, every day.
    g.their[g.day] = theirTakings(g, g.day);
    for (const a of W.ASKS) {
      if (a.day !== g.day || g.gone[a.who]) continue;
      if (a.unless && g.grants[a.unless]) continue;
      if (a.only && !g.grants[a.only]) continue;
      if (a.who === 'agents' && g.grants.ask && a.day < 4) continue;
      if (isSmall(a) && g.grants.small) { // the agents take small jobs up openly, for you
        const pay = earn(g, a); g.open[g.day] += pay; g.self.push(a); g.status[a.id] = 'open'; g.regular[a.who] = a.day;
        continue;
      }
      g.waiting.push(a); g.status[a.id] = 'waiting';
    }
  }
  const theirTakings = (g, day) => g.theirs.reduce((s, c) => s + c.fee * (day - c.day), 0);
  const theirClients = (g, day) => g.theirs.reduce((s, c) => s + (c.fee ? day - c.day : 0), 0);
  const staffOf = f => Object.keys(W.PEOPLE).find(k => W.PEOPLE[k].home === f);
  function earn(g, a) {
    const fee = person(a).fee || 0; if (!fee) return 0;
    const pay = g.gone[staffOf(a.to)] ? Math.floor(fee / 2) : fee;
    g.yours[g.day] += pay; return pay;
  }
  const reach = (g, p) => Math.abs(p - g.pos) <= g.light;
  function move(g, p) { const d = Math.abs(p - g.pos); if (d > g.light) return false; g.light -= d; g.pos = p; return true; }
  // Everyone in the cabin who wanted this floor gets out. Returns [{ask, pay}].
  function arrive(g) {
    const f = FLOOR_AT[g.pos], out = [];
    for (const a of g.cabin.slice()) if (a.to === f) {
      g.cabin.splice(g.cabin.indexOf(a), 1); g.status[a.id] = 'done';
      const half = !!(person(a).fee && g.gone[staffOf(a.to)]); const pay = earn(g, a);
      if (person(a).client) g.regular[a.who] = g.day;
      if (a.grants) g.grants[a.grants] = g.day + 1;
      g.log.push({ day: g.day, id: a.id, what: 'done', pay }); out.push({ ask: a, pay, half });
    }
    return out;
  }
  const waitingAt = (g, f) => g.waiting.filter(a => a.from === f);
  function board(g, a) {
    if (g.cabin.length >= SEATS || !g.waiting.includes(a) || a.from !== FLOOR_AT[g.pos]) return false;
    g.waiting.splice(g.waiting.indexOf(a), 1); g.cabin.push(a); g.status[a.id] = 'riding'; return true;
  }
  function unboard(g, a) { // only back out where they got in
    if (!g.cabin.includes(a) || a.from !== FLOOR_AT[g.pos]) return false;
    g.cabin.splice(g.cabin.indexOf(a), 1); g.waiting.push(a); g.status[a.id] = 'waiting'; return true;
  }
  // Is there anything left that this day's light could still finish?
  function canStillHelp(g) {
    for (const a of g.cabin) if (Math.abs(POS[a.to] - g.pos) <= g.light) return true;
    if (g.cabin.length < SEATS) for (const a of g.waiting)
      if (Math.abs(POS[a.from] - g.pos) + Math.abs(POS[a.to] - POS[a.from]) <= g.light) return true;
    return false;
  }
  // Dusk. Everyone still waiting, and anyone still in the cabin, hears "Not today."
  function dusk(g) {
    const left = g.cabin.concat(g.waiting).sort((a, b) => W.ASKS.indexOf(a) - W.ASKS.indexOf(b)), kept = [];
    g.cabin = []; g.waiting = [];
    for (const a of left) {
      const k = kindOf(a), p = person(a);
      if (k && g.grants[k] && !p.client) { g.status[a.id] = 'open'; kept.push(a); g.log.push({ day: g.day, id: a.id, what: 'open' }); continue; }
      g.status[a.id] = 'left'; g.log.push({ day: g.day, id: a.id, what: 'left' });
      if (p.client) { g.gone[a.who] = g.day + 1; g.theirs.push({ who: a.who, fee: p.fee, day: g.day, id: a.id }); delete g.regular[a.who]; }
      else if (p.home !== undefined) { g.gone[a.who] = g.day + 1; g.theirs.push({ who: a.who, fee: 0, day: g.day, id: a.id }); }
    }
    return { left: left.filter(a => !kept.includes(a)), kept };
  }
  function nextDay(g) { g.day++; startDay(g); }

  // The Monday after, for each thing you can do with the quiet floor.
  // How many of these people could one day's daylight carry? They all start at the front door, two at a time.
  const DEST = {}; for (const a of W.ASKS) if (W.PEOPLE[a.who].client && a.from === 0 && DEST[a.who] === undefined) DEST[a.who] = a.to;
  function mostInADay(who) {
    const d = who.map(w => POS[DEST[w]]).sort((a, b) => a - b); let best = 0;
    for (let k = 1; k <= d.length; k++) {
      // k nearest; pair the farthest together; finish with the farthest trip, which needs no way back
      const s = d.slice(0, k).sort((a, b) => b - a); let cost = 0;
      for (let i = 0; i < s.length; i += SEATS) cost += i === 0 ? s[i] : 2 * s[i];
      if (cost <= DAYLIGHT) best = k;
    }
    return best;
  }
  function after(g) {
    const mine = Object.keys(g.regular), them = [];
    for (const c of g.theirs) if (c.fee) for (let i = 0; i < 4 - c.day; i++) them.push(c.who); // each one and the ones they sent
    const fee = l => l.reduce((s, w) => s + W.PEOPLE[w].fee, 0), all = mine.concat(them);
    return { mine, them, all, everyone: fee(all), theirDay: fee(them), carry: mostInADay(all), carryMine: mostInADay(mine),
      first: g.theirs.filter(c => c.fee).length, staff: g.theirs.filter(c => !c.fee).map(c => c.who),
      lefts: g.log.filter(l => l.what !== 'done').length, // everyone who heard "Not today", even if the agents then answered them openly
      total: g.their.reduce((s, v) => s + v, 0) };
  }
  root.SIM = { newGame, theirTakings, theirClients, move, reach, arrive, board, unboard, waitingAt, canStillHelp, dusk, nextDay, after, mostInADay, sayOf, isSmall, person, staffOf, kindOf, POS, FLOOR_AT, DAYLIGHT, SEATS };
  if (typeof module !== 'undefined') module.exports = root.SIM;
})(typeof window !== 'undefined' ? window : globalThis);
