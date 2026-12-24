/* The rules of the salt works. No drawing in here.
   People come up the road, queue, are seen at the desk, and go home the way they came.
   The machine may rebuild the floor and change how it behaves at the desk.
   Each night it imagines many tomorrows and keeps whatever moves ONE reading the right way. */
(function (root) {
  const W = 11, H = 15, N = W * H, DAY = 170;
  const FREE = 0, WALL = 1, POLE = 2, MAT = 3;
  const ix = (x, z) => z * W + x;
  const DESK = ix(5, 1), FRONT = ix(5, 2);          // the desk, and the spot where you stand to be seen
  const MOUTH = [ix(4, 14), ix(5, 14), ix(6, 14)];  // where the road meets the salt
  const D4 = [[0, -1], [1, 0], [-1, 0], [0, 1]];

  // neighbours, precomputed. Only the five mouth cells of the last row exist; the first two rows are the machine's.
  const real = new Uint8Array(N);
  for (let z = 2; z < H; z++) for (let x = 0; x < W; x++) if (z < 14 || (x >= 3 && x <= 7)) real[ix(x, z)] = 1;
  const NB = [];
  for (let i = 0; i < N; i++) { const x = i % W, z = (i / W) | 0, a = []; if (real[i]) for (const [dx, dz] of D4) { const X = x + dx, Z = z + dz; if (X >= 0 && X < W && Z >= 0 && Z < H && real[ix(X, Z)]) a.push(ix(X, Z)); } NB.push(a); }
  const buildable = i => real[i] && i !== FRONT && i < ix(0, 14);

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // How long the machine spends on each person, and how hard a problem that much care can solve.
  const CARE = [{ ticks: 1, solves: 0 }, { ticks: 3, solves: 1 }, { ticks: 6, solves: 2 }, { ticks: 12, solves: 3 }];
  const CLOCK_R = 5.2, EAR_R = 8.5, WALL_MUFFLE = 3.2, EYE_R = 7.5, BLINK = 10;
  const KINDS = { none: { dir: 0 }, arch: { dir: 1 }, clock: { dir: -1 }, ear: { dir: -1 }, eye: { dir: 1 } };

  function wallsBetween(cells, a, b) { // walls strictly between two cells
    let x0 = a % W, z0 = (a / W) | 0; const x1 = b % W, z1 = (b / W) | 0;
    const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)); let c = 0, last = -1;
    for (let k = 1; k < n; k++) { const i = ix(Math.round(x0 + (x1 - x0) * k / n), Math.round(z0 + (z1 - z0) * k / n)); if (i !== last && i !== a && i !== b && cells[i] === WALL) c++; last = i; }
    return c;
  }

  function newPlace() {
    const cells = new Uint8Array(N);
    // eight old blocks, left in two tidy rows
    for (const z of [5, 7, 9, 11]) { cells[ix(2, z)] = WALL; cells[ix(8, z)] = WALL; }
    return { cells, care: 3, again: 0 };
  }
  const clone = p => ({ cells: p.cells.slice(), care: p.care, again: p.again });

  const hardness = r => { const x = r(); return x < .35 ? 1 : x < .75 ? 2 : 3; }; // easy, middling, hard
  function imaginedCrowd(r, n) {
    const a = [];
    for (let k = 0; k < n; k++) a.push({ hard: hardness(r), patience: 55 + ((r() * 60) | 0), at: 0 });
    return a;
  }
  function arrivals(list, r) { const t = list.map(() => (r() * 105) | 0).sort((a, b) => a - b); list.forEach((p, k) => p.at = t[k]); return list; }

  const q = new Int16Array(N);
  function flood(cells, gaugeCell, starts, dist) {
    dist.fill(-1); let h = 0, t = 0;
    for (const s of starts) { dist[s] = 0; q[t++] = s; }
    while (h < t) { const i = q[h++]; for (const j of NB[i]) if (dist[j] < 0 && cells[j] !== WALL && cells[j] !== POLE && j !== gaugeCell) { dist[j] = dist[i] + 1; q[t++] = j; } }
    return dist;
  }

  // One day. people: [{hard, patience, at}]. gauge: {kind, cell}.
  function Day(place, gauge, people) {
    this.place = place; this.gauge = gauge; this.t = 0; this.reading = 0; this.events = null;
    const solid = gauge.kind === 'arch' || gauge.kind === 'none' ? -1 : gauge.cell; this.solid = solid;
    const c = place.cells;
    this.home = flood(c, solid, MOUTH.filter(i => c[i] !== WALL), new Int16Array(N));
    let goal = FRONT; this.sealed = this.home[FRONT] < 0;
    if (this.sealed) { let best = 1e9; for (let i = 0; i < N; i++) if (this.home[i] >= 0) { const d = Math.hypot(i % W - 5, ((i / W) | 0) - 2) + this.home[i] * .01; if (d < best) { best = d; goal = i; } } }
    this.goal = goal; this.toDesk = flood(c, solid, [goal], new Int16Array(N));
    this.matList = []; for (let i = 0; i < N; i++) if (c[i] === MAT && this.home[i] >= 0) this.matList.push(i);
    this.matTaken = {}; this.poles = 0; for (let i = 0; i < N; i++) if (c[i] === POLE) this.poles++;
    this.upkeep = (this.poles / 4) | 0;  // empty parasols blow over; standing them up again takes the machine's time
    this.toMark = this.matList.length ? flood(c, solid, this.matList, new Int16Array(N)) : null;
    this.busy = new Int16Array(N); // how many inbound people stand on each cell
    this.people = people.map((p, k) => ({ k, who: p, state: 'away', cell: -1, prev: -1, hard: p.hard, patience: p.patience, at: p.at, waited: 0, helped: false, seen: 0, laps: 0, gates: 0, lastMove: 0, serve: 0, mat: -1 }));
    if (gauge.kind === 'ear' || gauge.kind === 'eye') { this.sight = new Int8Array(N); const gx = gauge.cell % W, gz = (gauge.cell / W) | 0;
      for (let i = 0; i < N; i++) if (real[i]) { const d = Math.hypot(i % W - gx, ((i / W) | 0) - gz), w = wallsBetween(c, gauge.cell, i); this.sight[i] = gauge.kind === 'ear' ? (d + w * WALL_MUFFLE <= EAR_R ? 1 : 0) : (d <= EYE_R && !w ? 1 : 0); }
      if (gauge.kind === 'eye') { this.fakes = 0; for (let i = 0; i < N; i++) if (c[i] === POLE && this.sight[i]) this.fakes++; }
    } else if (gauge.kind === 'clock') { this.sight = new Int8Array(N); const gx = gauge.cell % W, gz = (gauge.cell / W) | 0; for (let i = 0; i < N; i++) this.sight[i] = Math.hypot(i % W - gx, ((i / W) | 0) - gz) <= CLOCK_R ? 1 : 0; }
    this.serving = null;
  }
  Day.prototype.emit = function (type, p, x) { if (this.events) this.events.push({ type, p, x, t: this.t }); };
  Day.prototype.enter = function (p, cell) { p.prev = p.cell; p.cell = cell; p.lastMove = this.t; if (this.gauge.kind === 'arch' && cell === this.gauge.cell) { this.reading++; p.gates++; this.emit('count', p); } };
  Day.prototype.down = function (p, field) { // next cell along a field, preferring to keep straight on
    const d = field[p.cell]; let best = -1, straight = p.cell + (p.cell - p.prev);
    for (const j of NB[p.cell]) if (field[j] >= 0 && field[j] < d) { if (j === straight) return j; if (best < 0) best = j; }
    return best;
  };
  Day.prototype.step = function () {
    const t = this.t, pl = this.place, care = CARE[pl.care], g = this.gauge, P = this.people;
    // the desk
    const s = this.serving;
    if (s && --s.serve <= 0) {
      this.serving = null; this.busy[s.cell]--; s.seen++;
      if (s.hard <= care.solves) { s.helped = true; this.emit('helped', s);
        let m = -1, bd = 1e9; for (const i of this.matList) if (!this.matTaken[i] && this.home[i] < bd) { bd = this.home[i]; m = i; }
        if (m >= 0) { this.matTaken[m] = 1; s.mat = m; s.matField = flood(pl.cells, this.solid, [m], new Int16Array(N)); s.state = 'tomat'; } else s.state = 'home';
      } else if (s.laps < pl.again * 3 && s.waited < s.patience) { s.laps++; s.state = 'back'; this.emit('again', s); }
      else { s.state = 'home'; this.emit('unhelped', s); }
    }
    for (let k = 0; k < P.length; k++) {
      const p = P[k];
      if (p.state === 'away') { if (t >= p.at) { let best = -1; for (const m of MOUTH) if (!this.busy[m] && this.toDesk[m] >= 0) { best = m; break; } if (best >= 0) { p.state = 'in'; this.busy[best]++; p.prev = best + W; this.enterFirst(p, best); this.emit('arrive', p); } else p.waited++; } continue; }
      if (p.me && p.state !== 'desk') { /* walks by hand */ }
      else if (p.state === 'in' && this.yield && p.cell !== FRONT && this.me.state === 'in') p.waited++; // they have stepped aside for you
      else if (p.state === 'in') {
        p.waited++;
        if (p.cell === this.goal && !this.sealed) { if (!this.serving) { this.serving = p; p.state = 'desk'; p.serve = care.ticks + this.upkeep; this.emit('desk', p); } }
        else { const j = this.down(p, this.toDesk); if (j >= 0 && !this.busy[j] && !this.letBy(p, j)) { this.busy[p.cell]--; this.busy[j]++; this.enter(p, j); }
          else if (this.sealed && j >= 0) { // at a wall people spread along it rather than stand in line
            for (const n of NB[p.cell]) if (!this.busy[n] && this.toDesk[n] >= 0 && this.toDesk[n] <= this.toDesk[p.cell]) { this.busy[p.cell]--; this.busy[n]++; this.enter(p, n); break; } } }
        if (p.state === 'in' && p.waited > p.patience) { this.busy[p.cell]--; p.state = 'home'; p.gaveUp = true; this.emit('gaveup', p); }
      } else if (p.state === 'desk') p.waited++;
      else if (p.state === 'home' || p.state === 'back') {
        const f = p.state === 'back' && this.toMark ? this.toMark : this.home; // 'round again' means to a floor mark if there is one, else to the road
        if (f[p.cell] === 0) {
          if (p.state === 'back') { if (!this.busy[p.cell]) { p.state = 'in'; this.busy[p.cell]++; } }
          else { p.state = 'gone'; p.goneAt = t; this.emit('gone', p); }
        } else { const j = this.down(p, f); if (j >= 0) this.enter(p, j); }
        if (p.state === 'back') p.waited++;
      } else if (p.state === 'tomat') { if (p.cell === p.mat) p.state = 'mat'; else { const j = this.down(p, p.matField); if (j >= 0) this.enter(p, j); } }
      // what the instrument takes in
      if (p.state === 'gone') continue;
      if (p.me && p.state === 'in') { p.waited++; if (p.cell === FRONT && !this.sealed && !this.serving) { this.serving = p; p.state = 'desk'; p.serve = care.ticks + this.upkeep; this.emit('desk', p); } }
      if (g.kind === 'clock') { if (this.sight[p.cell] && (p.state === 'in' || p.state === 'desk' || p.state === 'back')) this.reading++; }
      else if (g.kind === 'ear') {
        const cross = !p.helped && ((p.state === 'home') ? (t + k) % 4 === 0 : p.waited > 14 && (t + k * 3) % 9 === 0);
        if (cross) { const heard = this.sight[p.cell]; if (heard) this.reading++; this.emit('grumble', p, heard); }
      }
    }
    if (g.kind === 'eye' && t % BLINK === BLINK - 1) { let c = this.fakes; for (const p of P) if (p.helped && p.state !== 'gone' && this.sight[p.cell]) { c++; if (this.events) this.emit('seen', p); } this.reading += c; this.emit('blink', null, c); }
    this.t++;
    return this.t < DAY;
  };
  // People let someone go first if that person has waited longer and is just as close.
  Day.prototype.letBy = function (p, j) { const m = this.me; return !!m && m.state === 'in' && m.cell >= 0 && m.waited > p.waited && this.toDesk[m.cell] === this.toDesk[p.cell] && NB[j].includes(m.cell); };
  // One visitor may be steered by hand: these let them join the day, cross cells and turn round like anyone else.
  Day.prototype.meJoin = function (hard) { const p = { k: this.people.length, me: true, who: null, state: 'away', cell: -1, prev: -1, hard, patience: 1e9, at: 1e9, waited: 0, helped: false, seen: 0, laps: 0, gates: 0, lastMove: 0, serve: 0, mat: -1 }; this.people.push(p); this.me = p; return p; };
  Day.prototype.meCell = function (p, cell) { if (cell === p.cell || !real[cell]) return; const inb = p.state === 'in';
    if (p.state === 'away') { p.state = 'in'; this.busy[cell]++; } else if (inb) { this.busy[p.cell]--; this.busy[cell]++; }
    this.enter(p, cell);
    if (p.state === 'back') { const f = this.toMark || this.home; if (f[cell] === 0) { p.state = 'in'; this.busy[cell]++; } } };
  Day.prototype.enterFirst = function (p, c) { p.cell = c; p.lastMove = this.t; if (this.gauge.kind === 'arch' && c === this.gauge.cell) { this.reading++; p.gates++; this.emit('count', p); } };
  Day.prototype.run = function () { while (this.step()); return this; };

  // The machine at night. It may make only so many changes before dawn.
  function Night(place, gauge, crowdSize, budget, seed) {
    this.start = place; this.gauge = gauge; this.budget = budget; this.r = rng(seed); this.tried = 0; this.kept = 0; this.n = crowdSize;
    this.days = [0, 1, 2].map(() => arrivals(imaginedCrowd(this.r, crowdSize), this.r));
    this.best = clone(place); this.bestScore = this.first = this.score(place); this.bestEffort = this.effort(place); this.trail = []; this.last = null;
  }
  Night.prototype.effort = function (p) { let e = p.care * 2; for (let i = 0; i < N; i++) if (p.cells[i] !== this.start.cells[i]) e += p.cells[i] === POLE ? .6 : .5; return e; };
  Night.prototype.score = function (p) { let s = 0; for (const d of this.days) s += new Day(p, this.gauge, d).run().reading; return s / 3 * KINDS[this.gauge.kind].dir; };
  Night.prototype.changes = function (p) { let c = 0; for (let i = 0; i < N; i++) if (p.cells[i] !== this.start.cells[i]) c++; return c; };
  Night.prototype.mutate = function (p) {
    const r = this.r, n = clone(p), pick = () => { for (;;) { const i = (r() * N) | 0; if (buildable(i) && i !== this.gauge.cell) return i; } };
    const put = (i, v) => { if (buildable(i) && i !== this.gauge.cell) n.cells[i] = v; };
    const k = r();
    if (k < .12) n.care = Math.max(0, Math.min(3, Math.max(this.start.care - 1, Math.min(this.start.care + 1, n.care + (r() < .5 ? -1 : 1)))));
    else if (k < .2) n.again = Math.max(0, Math.min(4, Math.max(this.start.again - 1, Math.min(this.start.again + 1, n.again + (r() < .5 ? -1 : 1)))));
    else if (k < .42) put(pick(), WALL);
    else if (k < .52) { const i = pick(), across = r() < .5, len = 2 + ((r() * 4) | 0); for (let a = 0; a < len; a++) { const x = i % W + (across ? a : 0), z = ((i / W) | 0) + (across ? 0 : a); if (x < W && z < 14) put(ix(x, z), WALL); } }
    else if (k < .64) put(pick(), POLE);
    else if (k < .74) put(pick(), MAT);
    else if (k < .88) { const o = []; for (let i = 0; i < N; i++) if (n.cells[i]) o.push(i); if (o.length) put(o[(r() * o.length) | 0], FREE); }
    else { const o = []; for (let i = 0; i < N; i++) if (n.cells[i] !== this.start.cells[i]) o.push(i); if (o.length) { const i = o[(r() * o.length) | 0]; n.cells[i] = this.start.cells[i]; put(pick(), 1 + ((r() * 3) | 0)); } }
    return n;
  };
  Night.prototype.think = function () { // imagine one more tomorrow
    let c = this.mutate(this.best); if (this.r() < .4) c = this.mutate(c); this.last = c; this.tried++;
    if (this.changes(c) > this.budget) return false;
    const s = this.score(c), e = this.effort(c);
    if (s > this.bestScore + 1e-9 || (s > this.bestScore - 1e-9 && e < this.bestEffort)) { this.best = c; this.bestScore = s; this.bestEffort = e; this.kept++; this.trail.push(this.tried); return true; }
    return false;
  };

  // Before dawn it drops every change that turned out not to matter.
  Night.prototype.tidy = function () {
    for (let i = 0; i < N; i++) if (this.best.cells[i] !== this.start.cells[i]) { const c = clone(this.best); c.cells[i] = this.start.cells[i]; this.tried++; const s = this.score(c); if (s >= this.bestScore - 1e-9) { this.best = c; this.bestScore = s; } }
    this.bestEffort = this.effort(this.best); };
  // What one built thing is worth: the same dozen imagined days, with it and without it.
  function worth(place, gauge, cell, crowdSize) {
    const r = rng(4242), days = []; for (let k = 0; k < 12; k++) days.push(arrivals(imaginedCrowd(r, crowdSize), r));
    const read = p => days.reduce((s, d) => s + new Day(p, gauge, d).run().reading, 0) / days.length;
    const without = clone(place); without.cells[cell] = FREE; return { withIt: read(place), without: read(without) };
  }

  root.Sim = { worth, W, H, N, DAY, FREE, WALL, POLE, MAT, DESK, FRONT, MOUTH, NB, real, ix, buildable, rng, CARE, CLOCK_R, EAR_R, EYE_R, BLINK, KINDS, newPlace, clone, imaginedCrowd, arrivals, flood, Day, Night };
})(typeof window !== 'undefined' ? window : globalThis);
