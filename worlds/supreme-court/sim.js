// The building, the rulings, and the rules the agents make of them. No pictures in here; it runs in node too.
(function (root) {
'use strict';
const W = root.Words;
const AROUND = 120, FLOORS = 20, N = AROUND * FLOORS, ROW = 8;       // 2,400 people; eight to a team, side by side
const KEYS = ['h', 'y', 't', 'e', 'm'];
// h when they got in today, in half hours after midnight; y years here; t jobs left to do; e early nights this month; m minutes from home.
// Which way counts in your favour: in earlier, more years, fewer jobs left, fewer early nights, further from home.
const EVE = [18, 19.5, 23.5, 21, 20];
const FAVOUR = { h: -1, y: 1, t: -1, e: -1, m: 1 };
const OPEN = 0, GONE = 1, STAY = 2, CLOSE = 3;                          // tonight, for each person
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

class Week {
  constructor(seed) {
    this.seed = seed; const r = this.r = rng(seed); this.night = -1; this.rules = []; this.log = []; this.people = [];
    for (let i = 0; i < N; i++) {
      const y = Math.min(38, Math.floor(-Math.log(1 - r()) * 7)), age = Math.min(66, Math.max(20 + Math.floor(r() * 8), 21 + y + Math.floor(r() * r() * 26)));
      const g = Math.floor(r() * W.FOLK.length), f = W.FOLK[g], fn = f[0].split(' '), ln = f[1].split(' '), fi = Math.floor(r() * fn.length), wq = r();
      this.people.push({ i, name: fn[fi] + ' ' + ln[Math.floor(r() * ln.length)], fem: fi % 2 === 0, folk: g, age, p: 'they', y, m: 5 + 5 * Math.floor(r() * r() * 19 + r() * 3), e: Math.floor(r() * r() * 7), t: 0, carry: 0, h: 0, up: 13 + Math.floor((r() + r()) * 4.6),
        w: wq < .09 ? 2 : wq < .42 ? 1 : 0, look: Math.floor(r() * 1e9), days: [], extra: [], line: null });
    }
    // the ones we know by name each have a window of their own, spread round the ring, away from top and bottom
    this.cast = W.CAST.map((c, k) => { const col = (k * 37 + 11) % AROUND, fl = 5 + (k * 7) % 11, i = fl * AROUND + col; const q = this.people[i]; Object.assign(q, { id: c.id, name: c.name, p: c.p, y: c.y, m: c.m, w: c.w, cast: c }); return q; });
  }
  // a new evening: everyone still has yesterday's leftovers, and everyone asks
  begin(night) {
    this.night = night; const r = this.r;
    for (const p of this.people) {
      p.h = Math.max(11, p.up + Math.floor(r() * 3) - 1); p.long = EVE[night] - p.h / 2; p.t = Math.min(12, Math.min(6, p.carry) + Math.floor(-Math.log(1 - r()) * 3.2)); p.state = OPEN; p.by = null; p.when = null; p.extra[night] = 0;
      p.held = !!p.cast && p.cast.night === night;                       // the agents put these aside for you
    }
    this.settle();
  }
  fits(rule, p) { return rule.tests.every(q => q.up ? p[q.k] >= q.v : p[q.k] <= q.v); }
  // what the rulings so far say about this person
  read(p) {
    const f = this.rules.filter(q => q.live && this.fits(q, p)); const go = f.filter(q => q.go), stay = f.filter(q => !q.go), newest = f[f.length - 1] || null;
    // clear when every ruling that fits agrees, or when you have already heard this very disagreement and settled it
    return { go: go[go.length - 1] || null, stay: stay[stay.length - 1] || null, newest, close: !newest || (newest.go ? stay : go).some(q => !newest.over.has(q)) };
  }
  // agents answer everybody whose answer is clear; returns who changed
  settle() {
    const ch = [];
    for (const p of this.people) {
      if (p.state === GONE || p.own === this.night || p.slept === this.night || p.held) continue;
      const q = this.read(p), was = p.state;
      if (q.close) { p.state = CLOSE; p.by = null; } else { p.state = q.newest.go ? GONE : STAY; p.by = q.newest; }
      if (p.state !== was) ch.push(p.i);
    }
    return ch;
  }
  count() { const c = [0, 0, 0, 0]; for (const p of this.people) c[p.state]++; return { gone: c[GONE], stay: c[STAY], close: c[CLOSE] + c[OPEN] }; }
  // Who comes to you next: one the rulings so far leave unsettled. Of all the people who might say these words tonight,
  // it is one whose file is a close call. If your rulings leave nobody unsettled, they check one with you anyway.
  next() {
    const can = this.cast.filter(p => p.cast.night === this.night && !p.seen); if (!can.length) return null;
    const found = [];
    for (const p of can) {
      const c = Object.assign({}, p.cast, { h: Math.round((EVE[this.night] - p.cast.h) * 2) }), fix = c.fix || '', near = (k, lo, hi, step) => { const a = [c[k]]; if (!fix.includes(k)) for (let v = lo; v <= hi; v += step) if (v !== c[k]) a.push(v); return a; };
      const opts = [];
      for (const h of near('h', Math.max(11, c.h - 2), c.h + 3, 1)) for (const t of near('t', Math.max(1, c.t - 3), c.t + 4, 1)) for (const e of near('e', Math.max(0, c.e - 2), c.e + 3, 1)) for (const m of near('m', Math.max(10, c.m - 20), c.m + 25, 5))
        for (const y of near('y', Math.max(1, c.y - 2), c.y + 3, 1)) opts.push({ h, y, t, e, m });
      const rank = o => { const q = this.read(o); return q.newest ? q.close ? 2 : q.newest.go === (p.w > 0) ? 0 : .5 : 1; }; // failing a close call: one where the rules may well be wrong
      let best = null, bs = -1; for (const o of opts) { const s = rank(o) * 100 - Math.abs(o.h - c.h) * 2 - Math.abs(o.t - c.t) - Math.abs(o.e - c.e) - Math.abs(o.m - c.m) / 10 - Math.abs(o.y - c.y); if (s > bs || !best) { best = o; bs = s; } }
      found.push({ p, o: best, rank: rank(best) });
    }
    const top = Math.max(...found.map(f => Math.min(1, f.rank))), a = found.filter(f => Math.min(1, f.rank) === top), f = a[Math.floor(this.r() * a.length)], p = f.p;
    for (const k of KEYS) p[k] = f.o[k]; p.long = EVE[this.night] - p.h / 2; p.seen = true; p.held = false; p.state = CLOSE; const q = this.read(p);
    return { p, why: !q.newest ? 'none' : q.close ? 'both' : 'check', q };
  }
  // Every rule the agents could write from this ruling that agrees with every ruling still standing.
  write(p, go) {
    const against = this.log.filter(c => c.go !== go && c.live), dir = k => (FAVOUR[k] > 0) === go;
    const ok = tests => against.every(c => !tests.every(q => q.up ? c.f[q.k] >= q.v : c.f[q.k] <= q.v));
    const count = (tests, f) => { let n = 0; for (const x of this.people) if (f(x) && tests.every(q => q.up ? x[q.k] >= q.v : x[q.k] <= q.v)) n++; return n; };
    const old = q => this.rules.some(x => x.live && x.go === go && x.tests.length === 1 && x.tests[0].k === q.k && (q.up ? x.tests[0].v <= q.v : x.tests[0].v >= q.v)); // you've already given them that one
    const one = KEYS.map(k => [{ k, up: dir(k), v: p[k] }]), two = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) two.push([one[i][0], one[j][0]]);
    // Plain rules before fussy ones, new ones before old ones, and of those the one that clears the most people still waiting tonight.
    for (const set of [one.filter(t => !old(t[0])), two.filter(t => !t.some(old)), one, two]) {
      const c = set.filter(ok).map(tests => ({ tests, n: count(tests, () => true), clears: count(tests, x => x.state === CLOSE || x.state === OPEN) })).filter(x => x.n <= N * .85 && x.n > 0).sort((a, b) => b.clears - a.clears || b.n - a.n);
      if (c.length) return { tests: c[0].tests, reach: c[0].n };
    }
    return null;
  }
  // You answer one person. Your answer becomes a rule; the rule goes round the building.
  rule(p, go, secs, clock) {
    const f = {}; for (const k of KEYS) f[k] = p[k];
    const c = { n: this.log.length + 1, who: p.i, name: p.name, p: p.p, go, f, night: this.night, clock, secs, live: true, used: 0 };
    let w = this.write(p, go); const struck = [];
    while (!w) { // nothing on file separates this one from an older ruling that went the other way: the older one falls
      const dom = this.log.filter(q => q.live && q.go !== go).sort((a, b) => this.alike(b.f, f, go) - this.alike(a.f, f, go))[0];
      if (!dom) { w = { tests: KEYS.map(k => ({ k, up: (FAVOUR[k] > 0) === go, v: p[k] })) }; break; }
      dom.live = false; if (!dom.said) dom.rule.live = false; struck.push(dom); w = this.write(p, go);
    }
    const q = this.read(p), same = !struck.length && !q.close && q.newest.go === go;
    c.rule = { case: c, go, tests: w.tests, reach: w.reach, live: true, used: 0, over: new Set(this.rules.filter(x => x.live && x.go !== go && this.fits(x, p))) };
    this.log.push(c);
    if (same) { c.said = q.newest; c.rule = q.newest; } else this.rules.push(c.rule);  // you only said again what an older ruling says
    p.state = go ? GONE : STAY; p.own = this.night; p.by = c.rule;
    const before = this.count(); const changed = this.settle(), after = this.count();
    return { case: c, rule: c.rule, same, struck, changed, before, after };
  }
  // You fell asleep on this one: the newest ruling that fits decides, and nothing new is learned.
  sleep(p) { const q = this.read(p); p.slept = this.night; p.by = q.newest; p.state = q.newest && q.newest.go ? GONE : STAY; return q.newest; }
  alike(a, b, go) { let s = 0; for (const k of KEYS) { const d = (FAVOUR[k] > 0) === go ? a[k] >= b[k] : a[k] <= b[k]; s += d ? 1 : 0; } return s; }
  // You ran out of evening. The newest ruling that fits decides; where none fits, nobody answers and they stay.
  end() {
    const out = { late: 0, lateGo: 0, never: 0 }; for (const p of this.people) if (p.held) { p.held = false; p.state = OPEN; }
    for (const p of this.people) if (p.state === CLOSE || p.state === OPEN) { const q = this.read(p); if (q.newest) { p.by = q.newest; p.state = q.newest.go ? GONE : STAY; out.late++; if (q.newest.go) out.lateGo++; } else { p.by = null; p.state = STAY; out.never++; } }
    for (const p of this.people) { if (p.by && p.own !== this.night) p.by.used++; p.days[this.night] = { go: p.state === GONE, by: p.by, own: p.own === this.night, t: p.t }; }
    // the work of the ones who went falls to whoever is left in their team
    for (let a = 0; a < N; a += ROW) {
      const team = this.people.slice(a, a + ROW), left = team.filter(p => p.state !== GONE); let k = 0;
      for (const p of team) { p.carry = 0; if (p.state === GONE) { p.e++; if (left.length) for (let j = 0; j < p.t; j++) left[k++ % left.length].extra[this.night]++; else p.carry = p.t; } }
      for (const p of left) { const all = p.t + p.extra[this.night]; if (all > 16) p.carry = all - 16; }
    }
    const c = this.count(); return Object.assign(out, c);
  }
  // how tonight would come out if it ended now: true for everyone who would go
  verdicts() { return this.people.map(p => { const q = this.read(p); return !!q.newest && q.newest.go; }); }
  strike(rule) { const a = this.verdicts(); rule.live = false; rule.case.live = false; for (const c of this.log) if (c.said === rule) c.live = false; const b = this.verdicts(); const ch = []; for (let i = 0; i < N; i++) if (a[i] !== b[i]) ch.push(i); return { changed: ch, go: ch.filter(i => b[i]).length }; }
  // Everyone with something to say about this week: told to stay when it mattered, or left holding everybody else's work.
  appeals(want = 4) {
    const all = []; for (const p of this.people) {
      let told = null, extra = null;
      p.days.forEach((d, n) => { if (n > 3) return; if (!d.go && d.by && p.w > 0 && (!p.cast || d.own) && (!told || d.own)) told = { p, n, kind: 'told', rule: d.by, own: d.own, w: p.w }; if (p.extra[n] >= 8 && (!extra || p.extra[n] > extra.x)) extra = { p, n, kind: 'extra', x: p.extra[n], w: 1 }; });
      if (extra) { const a = p.i - p.i % ROW, by = new Map(); let gone = 0; for (let i = a; i < a + ROW; i++) { const d = this.people[i].days[extra.n]; if (d.go) { gone++; if (d.by) by.set(d.by, (by.get(d.by) || 0) + 1); } } extra.gone = gone; extra.rule = [...by].sort((x, y) => y[1] - x[1])[0]?.[0] || null; extra.of = by.get(extra.rule) || 0; if (!extra.rule) extra = null; }
      if (told || extra) all.push(!told ? extra : !extra ? told : extra.x >= 12 && !told.own && told.w < 2 ? extra : told);
    }
    const out = [], usedRule = new Set(), take = (f, sort) => { const c = all.filter(a => !out.includes(a) && a.rule.live && !usedRule.has(a.rule) && f(a)); if (!c.length) return; let b; if (sort) { const m = Math.max(...c.map(sort)); const t = c.filter(a => sort(a) === m); b = t[Math.floor(this.r() * t.length)]; } else b = c[Math.floor(this.r() * c.length)]; out.push(b); usedRule.add(b.rule); };
    const stranger = a => a.kind === 'told' && !a.p.cast;
    take(a => stranger(a) && a.w === 2, a => a.rule.used);                 // the ruling that kept the most people
    take(a => a.kind === 'extra', a => a.x);                               // whoever did the most of other people's work
    take(a => stranger(a) && a.rule.case.night === 2, a => a.w * 1e5 + a.rule.used); // the tired ruling
    take(a => a.own, a => a.w * 10 + a.n);                                 // someone you told to your face
    while (out.length < want) { const n = out.length; take(a => a.kind === 'told', a => a.w * 1e5 + a.rule.used); if (out.length === n) take(() => true, a => a.rule.used); if (out.length === n) break; }
    return { total: all.length, hear: out.slice(0, want) };
  }
  static hour(v) { const h = Math.floor(v / 2); return `${(h + 11) % 12 + 1}${v % 2 ? ':30' : ''} ${h < 12 ? 'am' : 'pm'}`; }
  static text(rule) {
    const T = { 
      y: v => v.up ? `worked here ${v.v} year${v.v === 1 ? '' : 's'} or more` : v.v === 0 ? 'worked here less than a year' : `worked here ${v.v} year${v.v === 1 ? '' : 's'} or less`,
      t: v => v.up ? `got ${v.v} or more tasks left` : v.v === 0 ? 'got no tasks left' : v.v === 1 ? 'got one task left or none' : `got ${v.v} tasks or fewer left`,
      e: v => v.up ? (v.v === 1 ? 'had an early night this month' : `had ${v.v} or more early nights this month`) : v.v === 0 ? 'had no early nights this month' : `had ${v.v} early night${v.v === 1 ? '' : 's'} or fewer this month`,
      };
    const homes = v => v.up ? `lives ${v.v} minutes away or more` : `lives ${v.v} minutes away or less`, came = v => v.up ? `got in at ${Week.hour(v.v)} or later today` : `got in at ${Week.hour(v.v)} or earlier today`;
    const s = 'Anyone who ' + rule.tests.map(q => q.k === 'm' ? homes(q) : q.k === 'h' ? came(q) : 'has ' + T[q.k](q)).join(', and ') + (rule.tests.length > 1 && !rule.go ? ',' : '');
    return s + (rule.go ? ' can go home.' : ' stays.');
  }
}
root.Sim = { Week, EVE, N, AROUND, FLOORS, ROW, KEYS, OPEN, GONE, STAY, CLOSE, rng };
})(typeof window === 'undefined' ? globalThis : window);
