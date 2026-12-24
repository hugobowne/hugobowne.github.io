// Barn Raising: the rules. No drawing in here, so the same code can raise a tower on screen
// or a hundred in the background. Time is in seconds of play.
(function (root) {
  const PANES = 12, FLOORS = 10, DAY = 270;
  const LANDING = 3.4;            // seconds for a new floor to land and the crew to ride up

  // How each of them works. `look` is seconds on one pane, `miss` the chance a bad pane gets past them.
  // The three agents run the same mind: what one of them can't see, none of them can.
  const CREW = [
    { id: 0, kind: 'person', name: 'Bettina', look: 3.6, miss: .10, doubt: .55, speed: 5.0 },
    { id: 1, kind: 'person', name: 'Teo',     look: 2.6, miss: .36, doubt: .6, speed: 6.4 },
    { id: 2, kind: 'person', name: 'Oluchi',  look: 3.2, miss: .18, doubt: .5, speed: 5.6 },
    { id: 3, kind: 'agent',  name: 'Agent One',   look: 2.0, miss: .04, doubt: .15, speed: 6.4 },
    { id: 4, kind: 'agent',  name: 'Agent Two',   look: 2.0, miss: .04, doubt: .15, speed: 6.4 },
    { id: 5, kind: 'agent',  name: 'Agent Three', look: 2.0, miss: .04, doubt: .15, speed: 6.4 },
  ];
  const P = {
    flawed: .27,        // chance that a pane is bad glass
    blind: .42,         // chance that a bad pane is of the sort no agent can see
    falseAlarm: .03,    // good glass thrown out by mistake
    idleDoubt: .05,     // a doubt about good glass
    reassure: .4,      // chance that one tied neighbour talks a doubter round
    note: .42,          // seconds between notes on one string
    noteFlight: .55, swap: 2.4, clash: 1.5, ask: 2.2,
  };

  // A fixed roll for any (seed, a, b, c, d): the same morning, glass and eyes can be replayed under other strings.
  function roll(seed, a, b, c, d) {
    let h = seed | 0;
    for (const v of [a | 0, b | 0, c | 0, d | 0]) { h = Math.imul(h ^ (v + 0x9e3779b9 | 0), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; }
    return (h >>> 0) / 4294967296;
  }
  const key = (a, b) => a < b ? a * 6 + b : b * 6 + a;
  const TAU = Math.PI * 2;
  const paneAngle = p => (p + .5) / PANES * TAU;
  const STAND = 5.2;    // how far from the middle someone stands to look at a pane

  function makeFloor(seed, f) {
    const panes = [];
    for (let p = 0; p < PANES; p++) {
      const flawed = roll(seed, f, p, 1, 0) < P.flawed;
      panes.push({
        f, p, flawed, blind: roll(seed, f, p, 2, 0) < P.blind, holds: 2 + Math.floor(roll(seed, f, p, 3, 0) * 6),
        pull: roll(seed, f, p, 4, 0) * 4, signed: {}, looks: [], swapped: null, cracked: false, held: false, doubts: [],
      });
    }
    return { f, panes, t0: 0, t1: null };
  }

  class Sim {
    constructor(seed) {
      this.seed = seed | 0; this.t = 0; this.clock = 0; this.waiting = false; this.links = new Map(); this.floors = []; this.events = []; this.log = [];
      this.over = false; this.landing = 0; this.notes = []; this.clashes = 0; this.held = 0;
      this.crew = CREW.map((c, i) => ({ ...c, a: i / 6 * TAU + .3, r: 3, state: 'idle', timer: 0, target: -1, second: false, avoid: {}, tally: { looked: 0, read: 0 } }));
      this.addFloor();
    }
    get floor() { return this.floors[this.floors.length - 1]; }
    emit(type, d) { const e = { type, t: this.t, ...d }; this.events.push(e); this.log.push(e); }
    addFloor() {
      const fl = makeFloor(this.seed, this.floors.length); fl.t0 = this.t; this.floors.push(fl); this.notes.length = 0;
      for (const c of this.crew) { c.state = 'idle'; c.target = -1; c.timer = .1; c.second = false; c.avoid = {}; }
    }
    tied(a, b) { return this.links.has(key(a, b)); }
    neighbours(a) { const o = []; for (const l of this.links.values()) { if (l.a === a) o.push(l.b); else if (l.b === a) o.push(l.a); } return o; }
    tie(a, b) { if (a === b || this.tied(a, b)) return false; this.links.set(key(a, b), { a: Math.min(a, b), b: Math.max(a, b), t: this.t, next: this.t + .25 }); this.emit('tie', { a, b }); return true; }
    cut(a, b) { if (!this.links.delete(key(a, b))) return false; this.notes = this.notes.filter(n => key(n.from, n.to) !== key(a, b)); this.emit('cut', { a, b }); return true; }

    // Signing. how: 'look' or 'read'. A pane somebody signed is a pane they won't go and look at.
    sign(c, pane, how, from) {
      if (pane.signed[c.id]) return;
      pane.signed[c.id] = { how, from: from == null ? null : from, t: this.t };
      c.tally[how === 'look' ? 'looked' : 'read']++;
      this.emit('sign', { who: c.id, how, from, f: pane.f, p: pane.p });
    }
    done(pane) { return pane.swapped !== null || Object.keys(pane.signed).length; }
    allSigned() { return this.floor.panes.every(p => p.swapped !== null || Object.keys(p.signed).length === 6); }
    anySigned() { return this.floor.panes.every(p => this.done(p)); }

    pick(c) {
      let best = null, bs = 1e9; const mates = this.neighbours(c.id).map(i => this.crew[i].target);
      for (const p of this.floor.panes) {
        if (p.swapped !== null || p.signed[c.id] || mates.includes(p.p) || p.held) continue;
        let da = Math.abs(((paneAngle(p.p) - c.a) % TAU + TAU + Math.PI) % TAU - Math.PI);
        const s = da * STAND * .6 + p.pull + roll(this.seed, p.f, p.p, 60 + c.id, 0) * 2 + ((c.avoid[p.p] || 0) > this.t ? 12 : 0);
        if (s < bs) { bs = s; best = p; }
      }
      return best;
    }
    finishLook(c) {
      const pane = this.floor.panes[c.target], n = c.second ? 1 : 0;
      if (pane.swapped !== null) return this.free(c);
      const r = roll(this.seed, pane.f, pane.p, 10 + c.id, n), r2 = roll(this.seed, pane.f, pane.p, 20 + c.id, n);
      let miss = c.kind === 'agent' ? (pane.blind ? .97 : c.miss) : c.miss;
      if (n && c.kind === 'person') miss *= .3;
      const flagged = pane.flawed ? r > miss : r < P.falseAlarm * (n ? .4 : 1);
      pane.looks.push({ who: c.id, t: this.t, second: !!n, flagged });
      if (flagged) { c.state = 'swap'; c.timer = P.swap; this.emit('flag', { who: c.id, f: pane.f, p: pane.p, bad: pane.flawed }); return; }
      if (!n && r2 < (pane.flawed ? c.doubt : P.idleDoubt)) {
        c.state = 'doubt'; c.timer = P.ask; this.emit('doubt', { who: c.id, f: pane.f, p: pane.p }); return;
      }
      this.sign(c, pane, 'look'); this.free(c);
    }
    // Someone with a doubt asks whoever they are tied to. Alone, they look again.
    finishDoubt(c) {
      const pane = this.floor.panes[c.target], ask = this.neighbours(c.id);
      if (pane.swapped !== null) return this.free(c);
      const fine = ask.filter(i => roll(this.seed, pane.f, pane.p, 40 + c.id, i) < P.reassure);
      if (fine.length) {
        const looked = fine.filter(i => pane.looks.some(l => l.who === i)).length;
        const d = { who: c.id, by: fine, looked, t: this.t }; pane.doubts.push(d);
        this.emit('dropped', { ...d, f: pane.f, p: pane.p }); this.sign(c, pane, 'look'); this.free(c);
      } else { c.second = true; c.state = 'look'; c.timer = c.look; this.emit('again', { who: c.id, f: pane.f, p: pane.p }); }
    }
    free(c) { c.state = 'idle'; c.target = -1; c.timer = .15; c.second = false; }
    swap(pane, who) {
      pane.swapped = who; pane.swapT = this.t; this.emit('swap', { who, f: pane.f, p: pane.p, bad: pane.flawed });
      pane.wasFlawed = pane.flawed; pane.flawed = false; pane.cracked = false;
      for (const c of this.crew) if (pane.f === this.floor.f && c.target === pane.p && c.state !== 'swap') this.free(c);
    }

    // The player's own eyes, always right. Returns true if the pane was bad.
    hold(f, p) {
      const pane = this.floors[f].panes[p]; this.held++; pane.held = false; pane.heldT = this.t;
      this.emit('held', { f, p, bad: pane.flawed });
      if (pane.flawed && !pane.cracked) { this.swap(pane, 6); return true; }
      return pane.flawed;
    }

    land() {     // the next floor goes on, whatever state this one is in
      if (this.landing || this.over) return false;
      this.floor.t1 = this.t; this.floor.links = [...this.links.values()].map(l => [l.a, l.b]);
      this.landing = LANDING; for (const c of this.crew) { c.state = 'ride'; c.target = -1; }
      this.notes.length = 0; this.emit('land', { f: this.floor.f }); return true;
    }
    stress(final) {
      const n = this.floors.length - 1;
      for (const fl of this.floors) if (fl.t1 != null) for (const p of fl.panes) if (p.flawed && !p.cracked && (final || n - fl.f >= p.holds)) {
        p.cracked = true; p.crackT = this.t; this.emit('crack', { f: fl.f, p: p.p, final: !!final });
      }
    }
    finish() { if (this.over) return; this.over = true; this.notes.length = 0; for (const c of this.crew) c.state = 'idle'; this.stress(true); this.emit('end', {}); }

    step(dt) {
      if (this.over) return;
      this.t += dt; if (!this.waiting) this.clock += dt;
      if (this.landing) {
        this.landing -= dt;
        if (this.landing <= 0) {
          this.landing = 0;
          if (this.floors.length >= FLOORS) { this.topped = true; return this.finish(); }
          this.addFloor(); this.emit('floor', { f: this.floor.f }); this.stress(false);
        }
        return;
      }
      if (this.clock >= DAY) return this.finish();
      const panes = this.floor.panes;
      // Notes along the strings, one at a time each way.
      for (const l of this.links.values()) if (this.t >= l.next) {
        l.next = this.t + P.note;
        for (const [x, y] of [[l.a, l.b], [l.b, l.a]]) {
          const p = panes.find(p => p.swapped === null && p.signed[x] && !p.signed[y] && !this.notes.some(n => n.to === y && n.p === p.p) && !(this.crew[y].target === p.p && this.crew[y].state !== 'walk'));
          if (p) { this.notes.push({ from: x, to: y, p: p.p, t: this.t, at: this.t + P.noteFlight }); this.emit('note', { from: x, to: y, f: p.f, p: p.p }); }
        }
      }
      for (let i = this.notes.length - 1; i >= 0; i--) if (this.t >= this.notes[i].at) {
        const n = this.notes.splice(i, 1)[0], pane = panes[n.p], c = this.crew[n.to];
        if (pane.swapped === null && !pane.signed[n.to]) {
          if (c.target === n.p) { if (c.state !== 'walk') continue; this.free(c); }
          this.sign(c, pane, 'read', n.from);
        }
      }
      for (const c of this.crew) {
        c.timer -= dt;
        if (c.state === 'idle') { if (c.timer <= 0) { const p = this.pick(c); if (p && (c.avoid[p.p] || 0) <= this.t) { c.target = p.p; c.state = 'walk'; } else c.timer = .4; } }
        else if (c.state === 'walk') {
          const pane = panes[c.target]; if (pane.swapped !== null || pane.held) { this.free(c); continue; }
          let da = ((paneAngle(c.target) - c.a) % TAU + TAU + Math.PI) % TAU - Math.PI, step = c.speed * dt / STAND;
          c.r += Math.max(-dt * 5, Math.min(dt * 5, STAND - c.r));
          if (Math.abs(da) > step) { c.a += Math.sign(da) * step; continue; }
          c.a = paneAngle(c.target);
          const other = this.crew.find(o => o !== c && o.target === c.target && o.state !== 'walk' && o.state !== 'idle');
          if (other) {   // two people, one job
            this.clashes++; this.emit('clash', { a: c.id, b: other.id, f: this.floor.f, p: c.target });
            if (other.state === 'look') other.timer += .5; c.avoid[c.target] = this.t + 8; c.state = 'clash'; c.timer = P.clash;
          } else { c.state = 'look'; c.timer = c.look; c.second = false; this.emit('look', { who: c.id, f: this.floor.f, p: c.target }); }
        }
        else if (c.timer <= 0) {
          if (c.state === 'look') this.finishLook(c);
          else if (c.state === 'doubt') this.finishDoubt(c);
          else if (c.state === 'swap') { const p = panes[c.target]; if (p.swapped === null) this.swap(p, c.id); this.free(c); }
          else if (c.state === 'clash') this.free(c);
        }
      }
    }
    // Who read whom, back to whoever really looked at this pane.
    chain(pane, who) { const out = []; let id = who; while (id != null && pane.signed[id] && out.length < 7) { out.push({ who: id, ...pane.signed[id] }); if (pane.signed[id].how === 'look') break; id = pane.signed[id].from; } return out; }
    cracks() { const o = []; for (const f of this.floors) for (const p of f.panes) if (p.cracked) o.push(p); return o; }
    height() { return this.floors.filter(f => f.t1 != null).length; }
  }

  // Raise a whole tower with one arrangement of strings and no player. ready(sim) says when the next floor goes on.
  function raise(seed, links, ready) {
    const s = new Sim(seed); for (const [a, b] of links) s.tie(a, b);
    let g = 0; while (!s.over && g++ < 6000) { if (!s.landing && (ready ? ready(s) : s.allSigned())) s.land(); s.step(.1); s.events.length = 0; }
    return s;
  }
  root.BarnSim = { Sim, raise, roll, CREW, PANES, FLOORS, DAY, LANDING, STAND, P, paneAngle, key };
})(typeof window === 'undefined' ? module.exports : window);
