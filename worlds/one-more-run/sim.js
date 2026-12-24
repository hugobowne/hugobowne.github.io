/* One More Run: everything that is true in the game happens here. No drawing.
   Time is in minutes after 10pm (0 = 22:00, 540 = 07:00). Lengths are metres.
   Numbers worth turning are all in CFG. */
(function (root) {
  const CFG = {
    minutesPerSecond: 1.5,      // how fast the night goes by while you are up
    sleepMinutesPerSecond: 34,  // and while you are asleep
    tyreRun: 25, partRun: 27,   // minutes a run takes
    partWorks: .62,             // chance that an attempt at an engine part works
    rethink: [22, 40],          // an unanswered agent thinks of something else after this many minutes
    startLean: [.07, .22],      // how much each agent leans towards engine parts at first
    perRun: [3, 4, 4, 5, 5, 6, 7, 8, 9, 10, 12, 14],
    maxLoose: 760,              // tyres drawn at once; older ones on the hill reach the harbour first
    night: 540, inezToBed: 180, inezUp: 300, inezBack: 372, alarm: 500, ready: 512,
    turns: 5                    // turns of the finger to peel one mandarin
  };
  const H = { W: 7, shaft: 1.25, G: 0, K: 3.75, B: 6.5, R: 9, slab: .2, lanes: [-.05, .3, .65], back: -1.7,
    carX: 3.2, doorTop: 2.35 };
  const PARTS = ['engine block', 'crankshaft', 'pistons', 'flywheel', 'cylinder head'];
  const EXTRAS = ['roof rack', 'spoiler', 'horn', 'bonnet star'];
  const KINDS = [
    { id: 'plain',  r: .33, ask: 'More of those?' },
    { id: 'up',     r: .42, ask: 'Next size up?' },
    { id: 'down',   r: .23, ask: 'A smaller one?' },
    { id: 'wide',   r: .33, ask: 'A wider one?' },
    { id: 'stripe', r: .34, ask: 'One with stripes?' },
    { id: 'stud',   r: .35, ask: 'One with studs, for snow?' },
    { id: 'tiny',   r: .14, ask: 'Very small ones?' },
    { id: 'huge',   r: .92, ask: 'One really big one?' }
  ];
  // the hill: starts at the garage door and runs down to the water
  const HILL = [[7.2, 0], [9.2, 0], [22, -3.3], [23.4, -3.3], [38, -7.6], [39.4, -7.5], [56, -13], [57.5, -12.9], [74, -18.6], [84, -20], [90, -20.2], [96, -21.4], [140, -24]];
  function hillY(x) { if (x < HILL[0][0]) return 0; for (let i = 1; i < HILL.length; i++) if (x < HILL[i][0]) { const a = HILL[i - 1], b = HILL[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return HILL[HILL.length - 1][1]; }

  function makeSim(opts = {}) {
    const rnd = opts.random || Math.random, between = (a, b) => a + (b - a) * rnd();
    const S = {
      t: 0, phase: 'night', bodies: [], made: 0, runs: 0, yeses: 0, yesAfterDone: 0, harbour: 0, onCar: 0,
      wheels: [null, null, null, null], parts: PARTS.map(n => ({ name: n, state: 'none', body: null })),
      extras: EXTRAS.map(n => ({ name: n, state: 'none' })),
      agents: [], events: [], doneAt: null, slept: 0, asleep: false, firstBed: null, autoOffered: false, autos: 0,
      you: { x: 2.0, y: 0, goal: 'garage', at: 'garage', stuck: 0, going: false },
      inez: { at: 'table', awake: true, tyreOnBed: false }, oranges: 0, peel: 0, heard: [], peeling: false,
      grab: null, doorOpen: false, car: null, floorsUsed: { kitchen: false, bedroom: false, roof: false }, id: 0, byAgent: new Array(12).fill(0), clockHold: false
    };
    for (let i = 0; i < 12; i++) S.agents.push({ i, state: 'asleep', lean: between(...CFG.startLean), ask: null, since: 0, until: 0, tyreRuns: 0, auto: false, queue: 0, nextOut: 0, kind: KINDS[0], wakeAt: null });
    const first = S.agents[7]; first.state = 'ask'; first.ask = { want: 'tyre', kind: KINDS[0] }; first.since = 1e9;
    const say = (type, o = {}) => S.events.push(Object.assign({ type, t: S.t }, o));

    // ---------- agents ----------
    const unmade = () => S.parts.find(p => p.state === 'none');
    function propose(a) {
      const extra = !unmade() && S.parts.every(p => p.state !== 'making') && S.extras.find(e => e.state === 'none');
      if (unmade() && rnd() < a.lean) return { want: 'part' };
      if (extra && S.doneAt !== null && rnd() < .16) return { want: 'extra', extra };
      let k; if (a.tyreRuns === 0) k = KINDS[0];
      else { const pool = KINDS.filter(k => k !== a.kind && (k.id !== 'huge' || a.tyreRuns > 2) && (k.id !== 'tiny' || a.tyreRuns > 1)); k = pool[Math.floor(rnd() * pool.length)]; }
      return { want: 'tyre', kind: k };
    }
    function askText(a) { const q = a.ask; return q.want === 'part' ? (q.again ? 'Try again?' : 'I could try an engine part.') : q.want === 'extra' ? 'A ' + q.extra.name + '?' : a.tyreRuns === 0 ? 'I can do tyres.' : q.kind.ask; }
    function setAsk(a, ask) { a.state = 'ask'; a.ask = ask; a.since = S.t; a.think = between(...CFG.rethink); if (a.auto) yes(a.i, true); }
    function yes(i, auto) {
      const a = S.agents[i]; if (a.state !== 'ask') return false;
      const q = a.ask; S.runs++; if (!auto) S.yeses++; if (S.doneAt !== null) S.yesAfterDone++;
      if (q.want === 'part') {
        const p = unmade(); if (!p) { a.ask = propose(a); a.since = S.t; say('swap', { agent: i }); return false; }
        p.state = 'making'; a.part = p; a.state = 'run'; a.start = S.t; a.until = S.t + CFG.partRun; a.lean += (1 - a.lean) * .25;
      } else if (q.want === 'extra') {
        if (q.extra.state !== 'none') { a.ask = propose(a); return false; }
        q.extra.state = 'making'; a.extra = q.extra; a.state = 'run'; a.start = S.t; a.until = S.t + CFG.partRun;
      } else {
        a.kind = q.kind; a.state = 'run'; a.start = S.t; a.until = S.t + CFG.tyreRun;
        // they do more of whatever gets a yes, and they compare notes
        a.lean *= .8; for (const b of S.agents) if (b !== a) b.lean *= .975;
      }
      a.doing = q.want; say('yes', { agent: i, want: q.want, auto: !!auto });
      return true;
    }
    function finish(a) {
      let text;
      if (a.doing === 'part') {
        const p = a.part; a.part = null;
        if (rnd() < CFG.partWorks) { p.state = 'loose'; emitPart(a, p); setAsk(a, propose(a)); text = p.name[0].toUpperCase() + p.name.slice(1) + (p.name === 'pistons' ? '. They work. ' : '. It works. ') + askText(a); say('report', { agent: a.i, text, brass: true, part: p.name }); }
        else { p.state = 'none'; setAsk(a, { want: 'part', again: true }); text = 'The ' + p.name + ' cracked. Try again?'; say('report', { agent: a.i, text, failed: true }); }
        return;
      }
      if (a.doing === 'extra') { a.extra.state = 'on'; const n = a.extra.name; setAsk(a, propose(a)); say('report', { agent: a.i, text: 'One ' + n + ', fitted. ' + askText(a), extra: n }); return; }
      const base = CFG.perRun[Math.min(a.tyreRuns, CFG.perRun.length - 1)];
      const n = a.kind.id === 'huge' ? 1 : a.kind.id === 'tiny' ? base * 2 : a.i === 7 && a.tyreRuns === 0 ? 6 : base;
      a.tyreRuns++; a.queue += n; S.made += n; S.byAgent[a.i] += n; const was = a.kind; a.outKind = was;
      setAsk(a, propose(a));
      say('report', { agent: a.i, text: (n === 1 ? 'One tyre. It passes. ' : n + ' tyres, all pass. ') + askText(a), n });
    }
    function setAuto(i, on) { const a = S.agents[i]; if (a.auto === on) return; a.auto = on; S.autos += on ? 1 : -1; say('auto', { agent: i, on }); if (on && a.state === 'ask') yes(i, true); }

    // ---------- things that roll ----------
    const area = [0, 0, 0], cap = [H.W * (H.K - .2) - 3.6, (H.W) * (H.B - H.K - .2), H.W * (H.R - H.B)];
    function measure() { area[0] = area[1] = area[2] = 0; for (const b of S.bodies) { if (b.x > H.W) continue; const f = b.y < H.K - .1 ? 0 : b.y < H.B - .1 ? 1 : 2; area[f] += Math.PI * b.r1 * b.r1 / 3; } }
    const full = f => area[f] / cap[f];
    function mouth(i) { return { x: 1.72 + (i % 6) * .93, y: i < 6 ? 2.86 : 1.86 }; }
    function add(b) { b.id = S.id++; b.px = b.x; b.py = b.y; b.vx = b.vx || 0; b.vy = b.vy || 0; b.a = rnd() * 6.28; b.age = 0; S.bodies.push(b); return b; }
    function emitPart(a, p) { const m = mouth(a.i); p.body = add({ part: S.parts.indexOf(p), x: m.x, y: m.y, r: .1, r1: .27, lane: 1, z: H.back + .1, agent: a.i, vx: between(-1, 1), vy: .5 }); }
    function outlet() { if (full(0) < .74) return 0; if (full(1) < .72) return 1; if (full(2) < .70) return 2; return 3; }
    const minLane = (x, y) => { const c = [0, 0, 0]; for (const b of S.bodies) if (Math.abs(b.x - x) < 1 && Math.abs(b.y - y) < 1) c[b.lane]++; let k = Math.floor(rnd() * 3); for (let i = 0; i < 3; i++) if (c[i] < c[k]) k = i; return k; };
    function emitTyre(a) {
      const o = outlet(); let x, y, vx = between(-1.2, 1.2), vy = .4;
      if (o === 0) { const m = mouth(a.i); x = m.x; y = m.y; }
      else if (o === 1) { x = 6.45; y = H.K + 2.15; vx = -between(1, 4); if (!S.floorsUsed.kitchen) { S.floorsUsed.kitchen = true; say('floor', { agent: a.i, floor: 'kitchen' }); } }
      else if (o === 2) { x = 6.45; y = H.B + 2.0; vx = -between(1, 4); if (!S.floorsUsed.bedroom) { S.floorsUsed.bedroom = true; say('floor', { agent: a.i, floor: 'bedroom' }); } }
      else { x = 4.6; y = 10.7; vx = between(.5, 3); vy = 3; if (!S.floorsUsed.roof) { S.floorsUsed.roof = true; say('floor', { agent: a.i, floor: 'roof' }); } }
      const k = a.outKind;
      const b = add({ kind: k.id, agent: a.i, r: .1, r1: k.r * (k.id === 'huge' ? 1 : between(.96, 1.04)), x, y, vx, vy, lane: minLane(x, y), z: o === 0 ? H.back + .1 : .3 });
      b.w = k.id === 'wide' ? 1.45 : k.id === 'huge' ? 1.5 : k.id === 'tiny' ? .55 : 1; say('out', { agent: a.i, where: o, r: b.r1 });
    }

    // walls and floors as boxes, sloping things as segments
    const boxes = [
      [-.4, -.5, 0, 12], [H.W, H.doorTop, H.W + .2, 9.6], // left wall, right wall above the door
      [-1, -1, H.W + .2, 0],
      [H.shaft, H.K - H.slab, H.W, H.K], [H.shaft, H.B - H.slab, H.W, H.B]
    ];
    const door = [H.W, 0, H.W + .2, H.doorTop];
    const cx = H.carX;
    const carSegs = [[cx + .05, .55, cx + .1, .98], [cx + .1, .98, cx + .55, 1.45], [cx + .55, 1.45, cx + 1.75, 1.45], [cx + 1.75, 1.45, cx + 2.3, .98], [cx + 2.3, .98, cx + 3.35, .86], [cx + 3.35, .86, cx + 3.42, .4], [cx + 3.42, .4, cx + .05, .4], [cx + .05, .4, cx + .05, .55]];
    const roof = [[-.4, 9.95, 7.75, 9.1], [-.4, 9.95, -.4, 12]];
    const hill = []; for (let i = 1; i < HILL.length; i++) hill.push([...HILL[i - 1], ...HILL[i]]); hill.push([95.4, -22, 95.6, -19.9]); // a low sea wall at the bottom
    function hitBox(b, q) {
      const nx = b.x < q[0] ? q[0] : b.x > q[2] ? q[2] : b.x, ny = b.y < q[1] ? q[1] : b.y > q[3] ? q[3] : b.y;
      let dx = b.x - nx, dy = b.y - ny, d2 = dx * dx + dy * dy;
      if (d2 > b.r * b.r) return;
      if (d2 < 1e-9) { const l = b.x - q[0], r = q[2] - b.x, u = q[3] - b.y, dn = b.y - q[1], m = Math.min(l, r, u, dn); if (m === u) b.y = q[3] + b.r; else if (m === dn) b.y = q[1] - b.r; else if (m === l) b.x = q[0] - b.r; else b.x = q[2] + b.r; return; }
      const d = Math.sqrt(d2), k = (b.r - d) / d; b.x += dx * k; b.y += dy * k; touch(b, dx / d, dy / d);
    }
    function hitSeg(b, s) {
      const ex = s[2] - s[0], ey = s[3] - s[1]; let u = ((b.x - s[0]) * ex + (b.y - s[1]) * ey) / (ex * ex + ey * ey); u = u < 0 ? 0 : u > 1 ? 1 : u;
      const dx = b.x - s[0] - ex * u, dy = b.y - s[1] - ey * u, d2 = dx * dx + dy * dy; if (d2 > b.r * b.r || d2 < 1e-9) return;
      const d = Math.sqrt(d2), k = (b.r - d) / d; b.x += dx * k; b.y += dy * k; touch(b, dx / d, dy / d);
    }
    function touch(b, nx, ny) { b.on = 1; b.nx = nx; b.ny = ny; }
    const CELL = .9, GW = 128, GH = 64, HEAD = new Int32Array(GW * GH * 3), NEXT = new Int32Array(4096), cellOf = (cx, cy, l) => (((cx + 12) & 127) * GH + ((cy + 34) & 63)) * 3 + l;
    let thud = 0;
    function physics(dt) {
      const sub = 3, h = dt / sub, B = S.bodies, n = B.length; thud = 0;
      for (const b of B) { b.age += dt; if (b.r < b.r1) b.r = Math.min(b.r1, b.r + dt * b.r1 * 2.6); const tz = H.lanes[b.lane]; b.z += (tz - b.z) * Math.min(1, dt * 5); b.crowd = 0; }
      const g = S.grab;
      for (let s = 0; s < sub; s++) {
        HEAD.fill(-1);
        for (let i = 0; i < n; i++) {
          const b = B[i]; b.vy -= 9.8 * h; const v = Math.hypot(b.vx, b.vy), m = 13; if (v > m) { b.vx *= m / v; b.vy *= m / v; }
          b.px = b.x; b.py = b.y; b.x += b.vx * h; b.y += b.vy * h; b.on = 0;
          if (b === (g && g.body)) { let dx = g.x - b.x, dy = g.y - b.y; const d = Math.hypot(dx, dy), step = Math.min(d, (b.part !== undefined ? 7 : 6) * h); if (d > 1e-4) { b.x = b.px + dx / d * step; b.y = b.py + dy / d * step; } }
          b.cxi = Math.floor(b.x / CELL); b.cyi = Math.floor(b.y / CELL);
          const key = cellOf(b.cxi, b.cyi, b.lane); NEXT[i] = HEAD[key]; HEAD[key] = i;
        }
        for (let i = 0; i < n; i++) {
          const a = B[i], R = a.r1 > .5 ? 2 : 1;
          for (let gx = -R; gx <= R; gx++) for (let gy = -R; gy <= R; gy++) {
            for (let j = HEAD[cellOf(a.cxi + gx, a.cyi + gy, a.lane)]; j >= 0; j = NEXT[j]) { const b = B[j]; if (j === i || (b.r1 > .5 ? (a.r1 > .5 && j < i) : (a.r1 <= .5 && j < i))) continue;
              const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= rr * rr || d2 < 1e-9) continue;
              const d = Math.sqrt(d2), pen = (rr - d) * .92, wa = (g && g.body === a) ? .12 : 1 / (a.r * a.r * 9), wb = (g && g.body === b) ? .12 : 1 / (b.r * b.r * 9), k = pen / d / (wa + wb);
              a.x -= dx * k * wa; a.y -= dy * k * wa; b.x += dx * k * wb; b.y += dy * k * wb; a.on = a.on || 2; b.on = b.on || 2;
              if (dy > .1) a.crowd++; else if (dy < -.1) b.crowd++;
            }
          }
        }
        for (const b of B) {
          if (b.x < H.W + 1.2 && b.y > -1) {
            for (const q of boxes) hitBox(b, q);
            if (!S.doorOpen) hitBox(b, door);
            if (!S.car && b.x > cx - .6 && b.y < 2.6 && !(g && g.body === b)) { if (b.x > cx + .2 && b.x < cx + 3.3 && b.y > .42 && b.y < (b.x < cx + 2.1 ? 1.4 : .9)) b.y += 2.5 * h; else for (const q of carSegs) hitSeg(b, q); } // whatever is in your hand passes in front of the car
          }
          if (b.y > 8.6) for (const q of roof) hitSeg(b, q);
          if (b.x > H.W) for (const q of hill) if (b.x > q[0] - 1 && b.x < q[2] + 1) { hitSeg(b, q); const y = hillY(b.x); if (b.y < y + b.r * .4) { b.y = y + b.r; b.on = 1; } }
          if (S.car) for (const c of S.car.circles) { const dx = b.x - c[0], dy = b.y - c[1], rr = b.r + c[2], d2 = dx * dx + dy * dy; if (d2 < rr * rr && d2 > 1e-9) { const d = Math.sqrt(d2), k = (rr - d) / d; b.x += dx * k; b.y += dy * k; b.on = 2; } }
          // your body shoulders them a little as you climb
          if (S.you.going && b.y < 9) { const dx = b.x - S.you.x, dy = b.y - S.you.y - .8; if (dx * dx + dy * dy * .4 < .2) b.x += (dx >= 0 ? 1 : -1) * .35 * h; }
        }
        const inv = 1 / h, inWater = [];
        for (const b of B) {
          let vx = (b.x - b.px) * inv, vy = (b.y - b.py) * inv;
          if (b.on === 1) { const vn0 = b.vx * b.nx + b.vy * b.ny; if (vn0 < -1.1) { const e = b.part !== undefined ? .2 : .42, vn = vx * b.nx + vy * b.ny; vx += b.nx * (-e * vn0 - vn); vy += b.ny * (-e * vn0 - vn); if (-vn0 > thud) thud = -vn0; if (-vn0 > 3) b.boing = Math.min(1, -vn0 / 9); } }
          const drag = b.on ? (b.x > H.W ? .45 : 1.1) : .05; const k = Math.max(0, 1 - drag * h); vx *= k; if (b.on) vy *= b.x > H.W ? k : Math.max(0, 1 - 2.2 * h); 
          if (b.on && b.x < H.W && vx * vx + vy * vy < .003) { b.x = b.px + (b.x - b.px) * .3; b.y = b.py + (b.y - b.py) * .3; vx *= .3; vy *= .3; }
          b.a -= (b.x - b.px) / Math.max(.1, b.r); b.vx = vx; b.vy = vy;
        }
      }
      for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; if (b.x < -.3) { b.x = b.px = .4; b.y = b.py = 9.2; b.vx = b.vy = 0; } if (b.x > 97 || b.y < -30) { if (b.part === undefined) { S.harbour++; say('splash', { x: b.x, big: b.r1 > .5 }); } else { S.parts[b.part].lost = true; } B.splice(i, 1); } }
      if (thud > 2) say('thud', { v: thud });
      // if there are too many to draw, the ones furthest down the hill go into the water first
      if (B.length > CFG.maxLoose) { let k = -1, mx = H.W + 1; B.forEach((b, i) => { if (b.part === undefined && b.x > mx) { mx = b.x; k = i; } }); if (k >= 0) { B.splice(k, 1); S.harbour++; } }
    }

    // ---------- your hands ----------
    const sockets = { wheel: [[cx + .72, .33], [cx + 2.72, .33]], engine: [cx + 2.72, 1.02] };
    function grabAt(x, y, reach = .55) {
      let best = null, bd = 1e9; // brass first, then the nearest tyre
      for (const b of S.bodies) { const d = Math.hypot(b.x - x, b.y - y); if (b.part !== undefined && d < reach && d < bd) { best = b; bd = d; } }
      if (!best) for (const b of S.bodies) { const d = Math.hypot(b.x - x, b.y - y) - b.r + (2 - b.lane) * .05; if (b.part === undefined && d < .12 && d < bd) { best = b; bd = d; } }
      S.grab = best ? { body: best, x, y } : null; return best;
    }
    function moveTo(x, y) {
      const g = S.grab; if (!g) return null; g.x = x; g.y = Math.max(.1, y); const b = g.body;
      if (S.car) return null;
      if (b.part !== undefined && Math.hypot(b.x - sockets.engine[0], b.y - sockets.engine[1]) < .5) { const p = S.parts[b.part]; p.state = 'on'; p.body = null; S.bodies.splice(S.bodies.indexOf(b), 1); S.grab = null; say('fit', { part: b.part, x: b.x, y: b.y }); check(); return 'part'; }
      if (b.part === undefined && Math.abs(b.r1 - .33) < .1) for (let k = 0; k < 2; k++) { const s = sockets.wheel[k], slot = S.wheels[k] === null ? k : S.wheels[k + 2] === null ? k + 2 : -1; if (slot >= 0 && Math.hypot(b.x - s[0], b.y - s[1]) < .42) { S.wheels[slot] = { agent: b.agent, kind: b.kind }; S.onCar++; S.bodies.splice(S.bodies.indexOf(b), 1); S.grab = null; say('wheel', { slot }); if (S.onCar === 1) wakeAll(); check(); return 'wheel'; } }
      return null;
    }
    // a finger moving through the heap shoves everything near it, in every lane
    function shove(x, y, dx, dy, r = .42) { for (const b of S.bodies) { if (S.grab && S.grab.body === b) continue; const ex = b.x - x, ey = b.y - y, d = Math.hypot(ex, ey); if (d < r + b.r * .5) { const k = 1 - d / (r + b.r * .5); b.vx += dx * 7 * k + ex * 1.2 * k; b.vy += dy * 7 * k + ey * 1.2 * k + .6 * k; } } }
    function drop() { S.grab = null; }
    function check() { if (S.doneAt === null && S.wheels.every(w => w) && S.parts.every(p => p.state === 'on')) { S.doneAt = S.t; say('done'); } }
    function wakeAll() { const order = S.agents.filter(a => a.state === 'asleep').sort(() => rnd() - .5); order.forEach((a, k) => a.wakeAt = S.t + 3 + k * 2.2); }

    // ---------- you, on the stairs ----------
    const PLACES = { garage: [2.0, H.G], table: [2.35, H.K], bed: [2.6, H.B] };
    function go(where) { if (S.phase !== 'night' || !PLACES[where]) return; const Y = S.you; Y.goal = where; if (Y.at !== where) { Y.going = true; Y.at = null; } if (S.asleep && where !== 'bed') wake(); }
    function inTheWay(x, y) { let n = 0; for (const b of S.bodies) if (Math.abs(b.x - x) < .32 + b.r * .7 && b.y > y - .1 && b.y < y + 1.75) n += b.r1 < .2 ? .3 : b.r1 > .5 ? 3 : 1; return n; }
    function walk(dt) {
      const Y = S.you; if (!Y.going) return; const [gx, gy] = PLACES[Y.goal]; const sx = .62;
      const n = inTheWay(Y.x, Y.y), v = 2.1 / (1 + n * .5); let left = v * dt; Y.block = n;
      const step = (k, to) => { const d = to - Y[k], m = Math.min(Math.abs(d), left); Y[k] += Math.sign(d) * m; left -= m; };
      if (Math.abs(Y.y - gy) > .01) { if (Math.abs(Y.x - sx) > .01) { Y.dir = Math.sign(sx - Y.x); step('x', sx); } else { Y.dir = 0; step('y', gy); } } else { Y.dir = Math.sign(gx - Y.x); step('x', gx); }
      if (n > 3) { Y.stuck += dt; if (Y.stuck > 2 && !Y.told) { Y.told = true; say('blocked'); } }
      if (Math.abs(Y.x - gx) < .02 && Math.abs(Y.y - gy) < .02) { Y.going = false; Y.at = Y.goal; Y.stuck = 0; say('arrive', { at: Y.at }); if (Y.at === 'bed' && S.t < CFG.alarm) sleep(); }
    }
    function sleep() { S.asleep = true; if (S.firstBed === null) S.firstBed = S.t; S.lastBed = S.t; say('sleep'); }
    function wake() { if (!S.asleep) return; S.asleep = false; say('wake'); }

    // ---------- Inez ----------
    function peel(dAngle) {
      if (S.oranges >= 5 || S.inez.at !== 'table') return; S.peeling = true; S.peel = Math.min(1, S.peel + dAngle / (CFG.turns * Math.PI * 2));
      if (S.peel >= 1) { S.heard.push(S.oranges); S.oranges++; S.peel = 0; S.peeling = false; say('peeled', { n: S.oranges }); }
    }
    function shaftBlocked() { let n = 0; for (const b of S.bodies) if (b.x < 1.3 && b.y > H.K - .2 && b.y < H.B + 1.4) n += b.r1 < .2 ? .3 : 1; return n > 8; }
    function inez() {
      const I = S.inez, t = S.t, busy = S.you.at === 'table' && S.peel > 0;
      if (I.at === 'table' && t >= CFG.inezToBed && t < CFG.inezUp && !busy) { I.at = 'bed'; I.awake = false; say('inezBed'); }
      if (I.at === 'bed' && t >= CFG.inezUp && t < CFG.inezBack && !I.came && !S.asleep) { I.came = true; if (shaftBlocked()) { I.shut = true; say('inezShut'); } else { I.at = 'table'; I.awake = true; I.night = true; say('inezNight'); } }
      if (I.at === 'table' && t >= CFG.inezBack && t < CFG.alarm && !busy && I.night) { I.at = 'bed'; I.awake = false; I.night = false; }
      if (t >= CFG.alarm && I.at !== 'car') { I.at = 'car'; I.awake = true; say('inezCar'); }
    }

    // ---------- the night ----------
    let acc = 0, mt = 0;
    function step(dt) {
      dt = Math.min(dt, .05);
      if (S.phase === 'night') {
        const rate = S.asleep ? CFG.sleepMinutesPerSecond : S.onCar === 0 || S.clockHold ? 0 : CFG.minutesPerSecond * (S.you.at === 'table' ? .85 : 1);
        const before = S.t; S.t = Math.min(CFG.night, S.t + rate * dt); if (S.asleep) S.slept += S.t - before;
        const early = S.onCar === 0; // the first run is outside the clock, so nobody is rushed while learning
        for (const a of S.agents) {
          if (a.state === 'asleep' && a.wakeAt !== null && S.t >= a.wakeAt) { setAsk(a, propose(a)); say('wakeAgent', { agent: a.i }); }
          if (a.state === 'run' && early) { a.until -= dt * 4; }
          if (a.state === 'run' && S.t >= a.until) finish(a);
          if (a.state === 'ask' && a.since < 1e8 && S.t - a.since > a.think) { a.lean = Math.min(.5, a.lean * 1.15 + .012); a.ask = propose(a); a.since = S.t; a.think = between(...CFG.rethink); say('rethink', { agent: a.i }); }
          a.nextOut -= dt;
          if (a.queue > 0 && a.nextOut <= 0) { let burst = S.asleep ? 2 : 1; while (burst-- && a.queue > 0) { a.queue--; emitTyre(a); } a.nextOut = S.asleep ? .07 : Math.max(.1, .34 - a.queue * .012);
            // asleep, they come faster than anyone could watch: past a point they are simply off down the hill
            if (S.asleep && a.queue > 30) { S.harbour += a.queue - 30; a.queue = 30; } }
        }
        if (!S.autoOffered && S.yeses >= 22) { S.autoOffered = true; say('autoOffer'); }
        if (S.you.goal !== 'garage' && false) acc = 0;
        walk(dt); inez();
        if (S.asleep && S.t >= CFG.alarm) { wake(); say('alarm'); }
        else if (!S.alarmed && S.t >= CFG.alarm) { S.alarmed = true; say('morning'); }
        if (S.t >= CFG.alarm) S.alarmed = true;
        if ((S.t >= CFG.ready && S.doneAt !== null && S.you.at !== 'bed') || S.t >= CFG.night) { S.phase = 'leaving'; S.grab = null; S.you.going = false; say('leave', { ready: S.doneAt !== null }); }
      }
      physics(dt); mt -= dt; if (mt <= 0) { mt = .2; measure(); }
    }
    function openDoor() { S.doorOpen = true; for (const b of S.bodies) { b.vx += .4; } say('door'); }
    // the car, once it moves: three discs along its length, following the hill
    function driveTo(x) { const f = hillAt(x + 2.72), r = hillAt(x + .72), ang = Math.atan2(f - r, 2); S.car = { x, y: (f + r) / 2, ang, circles: [[x + .6, r + .75, .62], [x + 1.3, (r + f) / 2 + .9, .66], [x + 2.1, (r + f) / 2 + .75, .62], [x + 2.9, f + .62, .56]] }; return S.car; }
    function hillAt(x) { return x < 7.2 ? 0 : hillY(x); }
    measure();
    return { S, CFG, H, KINDS, PARTS, HILL, hillY, step, yes: i => yes(i, false), setAuto, grabAt, moveTo, shove, drop, go, wake, peel, openDoor, driveTo, mouth, askText, full, sockets, inTheWay, shaftBlocked,
      ready: () => S.doneAt !== null, driver: () => S.slept >= 180 ? 'you' : 'inez', looseParts: () => S.parts.filter(p => p.state === 'loose').length };
  }
  root.makeSim = makeSim; if (typeof module !== 'undefined') module.exports = makeSim;
})(typeof window !== 'undefined' ? window : globalThis);
