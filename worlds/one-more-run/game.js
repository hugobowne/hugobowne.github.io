/* One More Run: puts the simulation, the house, the people and your finger together. */
window.startGame = function (THREE, X) {
  const $ = id => document.getElementById(id), T = window.WORDS, SND = window.SOUND, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = $('c'); let R; try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('sorry').hidden = false; return; }
  const touch = matchMedia('(pointer: coarse)').matches; R.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 2 : 1.75)); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
  let sim = window.makeSim(); let S = sim.S; const H = sim.H, CFG = sim.CFG;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 900); scene.add(cam);
  // something for brass and paint to reflect: a warm lamp, a cool window, a dark floor
  { const e = new THREE.Scene(), box = (c, i, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); e.add(m); }; box('#2a3a6e', .5, 0, 0, 0, 20, 20, 20); box('#ffd9a0', 7, 0, 8, 2, 7, .4, 3); box('#9fc4ff', 3, -8, 2, 4, .4, 6, 5); box('#ffb27a', 2.2, 8, 0, 5, .4, 5, 4); box('#fff4dc', 3.5, 2, 3, 9, 5, 1.2, .4); box('#141830', 1, 0, -9, 0, 20, .4, 20); const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(e, .03).texture; scene.environmentIntensity = .5; }
  const W = window.makeHouse(THREE, X, sim); scene.add(W.group); const U = W.U, C3 = h => new THREE.Color(h);
  const sun = new THREE.DirectionalLight('#9db8ff', .6); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 1536, touch ? 1024 : 1536); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 60; scene.add(sun, sun.target);
  const PP = window.makePeople(THREE, W), you = PP.person('you'), inez = PP.person('inez'); scene.add(you.root, inez.root);

  // blankets, for whoever is in bed
  function blanket(color, stripe) { const g = new THREE.PlaneGeometry(1.42, 2, 26, 16), p = g.attributes.position, c = new Float32Array(p.count * 3), a = C3(color), b = C3(stripe); for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i), an = v * Math.PI / 2, u = (x + .71) / 1.42, h = .36 - .13 * u + .03 * Math.sin(u * 9 + v * 3) + (u > .93 ? -.1 * (u - .93) / .07 : 0); p.setXYZ(i, x, Math.pow(Math.max(0, Math.cos(an)), .7) * h + .008 * Math.sin(x * 21 + v * 6), Math.sin(an) * .485); const s = Math.abs((u * 5.2) % 1 - .5) < .14 ? b : a; c.set([s.r, s.g, s.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, W.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide }), { key: 'blanket' })); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); return m; }
  const blanketYou = blanket('#ff9a3c', '#fbeed3'), blanketInez = blanket('#dd6fd6', '#fbeed3'); blanketYou.position.set(2.74, H.B + .44, -1.11); blanketInez.position.set(5.94, H.B + .44, -1.11);

  // ---------- the mandarin in your hand, and the ones in the bowl ----------
  const held = new THREE.Group(); cam.add(held); const TURNS = CFG.turns, TH = 1.72;
  const mandMat = W.lit(new THREE.MeshStandardMaterial({ roughness: .5, envMapIntensity: .5 }), { key: 'mand', uniforms: { mu: { value: new THREE.Vector4(0, 0, 1, 0) } }, vhead: 'varying vec3 vP;', vert: 'vP = position;', fhead: 'varying vec3 vP; uniform vec4 mu; float hh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    color: `{ vec3 d = normalize(vP); float th = acos(clamp(d.z, -1., 1.)), ph = atan(d.y, d.x) * mu.z - mu.y; ph = fract(ph / 6.28318); float arm = floor(th / ${TH} * ${TURNS}. + 1. - ph) + ph; float left = arm - mu.x * ${TURNS}.; float peeled = smoothstep(.0, -.012, left);
      vec2 g = vec2(atan(d.y, d.x) * 13., th * 17.); vec2 i = floor(g), f = fract(g) - .5; float pore = smoothstep(.22, .05, length(f + (hh(i) - .5) * .5)); vec3 skin = mix(vec3(1., .36, .035), vec3(1., .47, .06), hh(floor(g * .4))) * (1. - .28 * pore);
      float sg = abs(fract(atan(d.y, d.x) / 6.28318 * 10.) - .5) * 2.; vec3 pith = mix(vec3(1., .50, .10), vec3(1., .80, .50), smoothstep(.80, .97, sg) * .9 + .25 * smoothstep(.5, .8, hh(floor(vec2(atan(d.y, d.x) * 30., th * 9.))))); pith = mix(pith, vec3(1., .86, .62), smoothstep(.22, .0, th) * .8);
      float edge = smoothstep(.10, .0, abs(left)) * step(left, .02) + smoothstep(.03, 0., abs(fract(th / ${TH} * ${TURNS}. + 1. - ph) - .5) - .47) * 0.; diffuseColor.rgb = mix(skin, pith, peeled); if (peeled > .5) diffuseColor.rgb *= 1. - .35 * smoothstep(.16, .0, -left) ; if (left > 0. && left < .035) diffuseColor.rgb = vec3(1., .88, .66); }`, emit: 'totalEmissiveRadiance += diffuseColor.rgb * .30;' });
  const mu = new THREE.Vector4(0, 0, 1, 0); { const ob = mandMat.onBeforeCompile; mandMat.onBeforeCompile = s => { ob(s); s.uniforms.mu = { value: mu }; }; }
  const mand = new THREE.Mesh(new THREE.SphereGeometry(.036, 48, 32), mandMat); mand.scale.set(1.04, .98, .92); held.add(mand);
  const RB = 150, ribbonG = new THREE.BufferGeometry(); ribbonG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RB + 1) * 6), 3)); ribbonG.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((RB + 1) * 6), 3)); { const ix = []; for (let i = 0; i < RB; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } ribbonG.setIndex(ix); }
  const ribbon = new THREE.Mesh(ribbonG, W.lit(new THREE.MeshStandardMaterial({ color: '#ff7a14', roughness: .6, side: THREE.DoubleSide }), { key: 'rib', color: 'if (gl_FrontFacing) diffuseColor.rgb = vec3(1., .86, .62);', emit: 'totalEmissiveRadiance += diffuseColor.rgb * .42;' })); ribbon.frustumCulled = false; held.add(ribbon);
  function peelRibbon(u, phi0, dir) { const P = ribbonG.attributes.position, N = ribbonG.attributes.normal, r = .0365, e = u * TURNS, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i <= RB; i++) { const v = e * i / RB, back = e - v, w = .5; const at = (arm, o) => { const th = Math.max(.02, TH * arm / TURNS), ph = dir * (phi0 + v * Math.PI * 2), s = Math.sin(th) * r * (1 + Math.min(.35, back * .5)), droop = Math.min(.078, .021 * Math.pow(back, 1.25)); return o.set(Math.cos(ph) * s, Math.sin(ph) * s * (1 - Math.min(.45, back * .25)) - droop, Math.cos(th) * r + Math.min(.02, back * .035) + .0012); }; at(Math.max(0, v - w), a); at(v + w * .45, b); P.setXYZ(i * 2, a.x, a.y, a.z); P.setXYZ(i * 2 + 1, b.x, b.y, b.z); } P.needsUpdate = true; ribbonG.computeVertexNormals(); }
  const palm = new THREE.Mesh(PP.G.hand, you.handM); held.add(palm); palm.scale.setScalar(.80); palm.position.set(.030, -.066, -.004); palm.rotation.set(.0, 0, -1.86);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.036, .046, .2, 20), W.lit(new THREE.MeshStandardMaterial({ color: '#8d86b8', roughness: .9 }))); held.add(cuff); cuff.scale.set(.85, 1, .85); cuff.position.set(.150, -.102, -.004); cuff.rotation.z = -1.86 + Math.PI;
  const bowl = new THREE.Group(); { const q = W.bag(); q.add(new THREE.LatheGeometry([[.02, 0], [.09, .004], [.17, .05], [.185, .085], [.175, .085], [.16, .055], [.08, .014], [.0, .012]].map(p => new THREE.Vector2(...p)), 36), '#58a0ff'); bowl.add(new THREE.Mesh(q.geo(), W.gloss)); bowl.position.set(4.62, H.K + .752, -.46); scene.add(bowl); }
  const fruit = [[-.06, .055, .03], [.06, .055, .04], [0, .055, -.07], [.0, .11, .01], [-.09, .10, -.05]].map(p => { const q = W.bag(); q.ball('#ff7a14', 0, 0, 0, .052, [1.04, .92, 1]).cyl('#3f7a3a', 0, .047, 0, .008, .006, .01); const m = new THREE.Mesh(q.geo(), W.gloss); m.position.set(...p); bowl.add(m); return m; });

  // ---------- where the camera can be ----------
  let VW = 1, VH = 1, pan = 0; const view = { x: 3.45, y: 5.2, z: 0, h: 16, cx: 3.45, cy: 5.8, cz: 30, get d() { return this.cz - this.z; } }; let mode = 'house', shot = null;
  const E = { on: false, t: 0, dawn: 0, inCar: false, dx: 0, dy: 0 };
  const portrait = () => VW / VH < .8;
  function houseShot() { const a = VW / VH; if (portrait()) { const h = Math.max(15.6, 7.86 / a), foot = Math.min(.27, 200 / VH); return { x: 3.46, y: h * (.5 - foot), z: 0, h, d: 30, px: .9, py: 1.6 }; }
    if (VH < 520) { const h = 9.4; return { x: h * a / 2 - 2.6, y: 2.75 + pan, z: 0, h, d: 30, px: 1.2, py: .8 }; } const h = 14.2; return { x: Math.max(3.5, h * a / 2 - 3.6), y: 4.75, z: 0, h, d: 30, px: 1.6, py: 1.4 }; }
  const ASIDE = .14; // on a wide screen she sits a little to the left, clear of the words
  function tableShot() { const a = VW / VH, w = .74, h = Math.max(.98, w / a); return { x: 3.9 + (portrait() ? 0 : h * a * ASIDE), y: H.K + 1.10 - h * (portrait() && h > 1.2 ? .155 : .10), z: -1.05, h, d: 2.36, px: 0, py: .05 }; }
  const want = () => shot || (mode === 'table' ? tableShot() : houseShot());
  function aim(dt, snap) { const w = want(), k = snap || (calm && !w.follow) ? 1 : 1 - Math.exp(-dt * (w.k || 3.2)), c = w.cam || [w.x + w.px, w.y + w.py, w.z + w.d];
    if (w.follow && E.dx) { view.x += E.dx; view.cx += E.dx; view.y += E.dy; view.cy += E.dy; } E.dx = E.dy = 0;
    for (const p of ['x', 'y', 'z']) view[p] += (w[p] - view[p]) * k; view.cx += (c[0] - view.cx) * k; view.cy += (c[1] - view.cy) * k; view.cz += (c[2] - view.cz) * k; view.h = Math.exp(Math.log(view.h) + (Math.log(w.h) - Math.log(view.h)) * k);
    cam.position.set(view.cx, view.cy, view.cz); cam.lookAt(view.x, view.y, view.z); const D = Math.hypot(view.cx - view.x, view.cy - view.y, view.cz - view.z); cam.fov = 2 * Math.atan(view.h / 2 / D) * 180 / Math.PI; cam.near = Math.min(.1, D * .012); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  function size() { VW = innerWidth; VH = innerHeight; R.setSize(VW, VH, false); cam.aspect = VW / VH; document.body.classList.toggle('tall', portrait()); aim(0, true); }
  addEventListener('resize', size);
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), hit = new THREE.Vector3();
  function at(px, py, z = .3) { nd.set(px / VW * 2 - 1, 1 - py / VH * 2); ray.setFromCamera(nd, cam); const o = ray.ray.origin, d = ray.ray.direction, t = (z - o.z) / d.z; return hit.copy(o).addScaledVector(d, t); }
  function toScreen(v) { const q = v.clone().project(cam); return [(q.x + 1) / 2 * VW, (1 - q.y) / 2 * VH]; }

  // ---------- words on the page ----------
  let capHold = 0, capPrio = 0; const cap = $('cap'), who = $('who'), txt = $('txt');
  function tell(name, text, o = {}) { const p = o.p || 0; if (capHold > 0 && p < capPrio) return false; who.textContent = name || ''; who.style.color = o.color || ''; who.hidden = !name; txt.innerHTML = text; cap.className = (o.cls || '') + ' in'; void cap.offsetWidth; capHold = o.hold || 3.2; capPrio = p; return true; }
  const agentSays = (i, text, o = {}) => mode === 'table' && (o.p || 0) < 3 ? false : tell('Agent ' + (i + 1), text, { color: W.COLORS[i], ...o }), inezSays = (text, o = {}) => tell('Inez', text, { color: '#ff9d85', p: 3, hold: 5, ...o });
  const clockText = t => { const m = Math.floor(t + 1e-6) + 22 * 60, h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0'); }, ampm = t => t < 120 ? 'pm' : 'am';
  const once = {}; const first = k => once[k] ? false : (once[k] = true);
  let later = []; const after = (s, f) => later.push({ s, f });

  // ---------- touch ----------
  let P = null, hintAt = null, held_ = 0; const press = new Array(12).fill(0);
  function bayAt(px, py) { const p = at(px, py, H.back + .08); let b = -1, bd = .5; for (let i = 0; i < 12; i++) { const m = sim.mouth(i), d = Math.hypot(m.x - p.x, m.y - p.y); if (d < bd) { bd = d; b = i; } } return b; }
  canvas.addEventListener('pointerdown', e => { if (P) return; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); P = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; if (S.phase !== 'night') return;
    if (S.asleep) { P.sleep = true; return; }
    if (mode === 'table') { const [mx, my] = heldScreen(); P.zone = 'peel'; P.ang = Math.atan2(-(e.clientY - my), e.clientX - mx); return; }
    P.bay = bayAt(e.clientX, e.clientY); const p = at(e.clientX, e.clientY); const part = S.bodies.find(b => b.part !== undefined && Math.hypot(b.x - p.x, b.y - p.y) < .5); if (part) { sim.grabAt(p.x, p.y, .6); P.drag = true; P.bay = -1; } else if (P.bay < 0) startDrag(P); });
  canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // so that a long hold stays ours
  function startDrag(P) { const p = at(P.x, P.y); P.drag = true; P.wx = p.x; P.wy = p.y; sim.grabAt(p.x, p.y, .5); P.empty = !S.grab && !S.bodies.some(b => Math.hypot(b.x - p.x, b.y - p.y) < 1.1); }
  canvas.addEventListener('pointermove', e => { if (!P || e.pointerId !== P.id) return; const dx = e.clientX - P.x, dy = e.clientY - P.y; P.x = e.clientX; P.y = e.clientY; if (Math.hypot(P.x - P.x0, P.y - P.y0) > 9) P.moved = true; if (S.phase !== 'night') return;
    if (P.zone === 'peel') { const [mx, my] = heldScreen(), a = Math.atan2(-(P.y - my), P.x - mx); let d = a - P.ang; while (d > Math.PI) d -= 6.28318; while (d < -Math.PI) d += 6.28318; P.ang = a; if (Math.abs(d) < 1.2) turn(d, a); return; }
    if (!P.drag && P.moved) startDrag(P);
    if (P.drag) { const p = at(P.x, P.y); const vx = p.x - P.wx, vy = p.y - P.wy; if (S.grab) { sim.moveTo(p.x, p.y); if (!S.grab) { P.drag = false; P.spent = true; } } if (P.drag && P.moved && vx === vx) sim.shove(p.x, p.y, Math.max(-.5, Math.min(.5, vx)), Math.max(-.5, Math.min(.5, vy))); if (P.empty && mode === 'house' && VH < 520 && !portrait()) pan = Math.max(0, Math.min(4.6, pan + dy / VH * view.h)); P.wx = p.x; P.wy = p.y; } });
  const up = e => { if (!P || e.pointerId !== P.id) return; const Q = P, quick = !Q.moved && performance.now() - Q.t < 600; P = null; sim.drop(); if (S.phase !== 'night') { if (S.phase === 'over') return; return; } if (Q.sleep) { if (quick) sim.wake(), sim.go('garage'); return; } if (Q.longed || Q.spent) return;
    if (mode === 'table') return;
    if (quick) { if (Q.bay >= 0 && tapBay(Q.bay)) return; const p = at(Q.x, Q.y, -.8).clone();
      if (p.y > H.K && p.y < H.B - .2 && p.x > 2.2 && p.x < 5.4) { if (S.inez.at === 'table') { sim.go('table'); once.inezHint = true; hintAt = null; } else if (S.you.at !== 'garage') sim.go('garage'); }
      else if (p.y > H.B && p.y < H.R && p.x > 1.3 && p.x < 4.1) sim.go('bed'); else if (p.y < H.K && p.y > 0 && (S.you.goal !== 'garage')) sim.go('garage'); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', e => { if (P && e.pointerId === P.id) { P = null; sim.drop(); } });
  function tapBay(i) { const a = S.agents[i]; if (a.auto) { sim.setAuto(i, false); agentSays(i, T.autoOff, { hold: 1.8, p: 3 }); return true; } if (a.state !== 'ask') { return a.state === 'run'; } press[i] = 1; reach = 1; if (sim.yes(i)) { SND.yes(i); if (hintAt === 'bay') hintAt = null; } return true; }
  let reach = 0, peelDir = 0, peelPhi = 0, lastTurn = -9, clk = 0, fruitIn = 1, storyLine = -1, storyN = 0;
  function turn(d, a) { if (S.oranges >= 5 || S.inez.at !== 'table' || S.you.at !== 'table' || fruitIn < .8) return; if (S.peel === 0) { peelDir += d; if (Math.abs(peelDir) < .12) return; peelDir = Math.sign(peelDir); peelPhi = a * peelDir; mu.y = peelPhi; mu.z = peelDir; storyN = S.oranges; storyLine = -1; hintAt = null; $('hint').classList.remove('in'); } const f = d * peelDir; if (f > 0) { sim.peel(f); lastTurn = clk; SND.peel(Math.min(.5, f * 1.5)); const L = T.stories[storyN], k = S.heard.includes(storyN) ? L.length - 1 : Math.min(L.length - 1, Math.floor(S.peel * L.length)); if (k > storyLine) { storyLine = k; inezSays(L[k], { hold: 9, p: 5, cls: 'talk' }); } } }
  function heldScreen() { if (!held.visible) return [VW * (portrait() ? .5 : .5 - ASIDE), VH * .66]; return toScreen(held.getWorldPosition(new THREE.Vector3())); }
  function heldR() { if (!held.visible) return VW * .19; const p = held.getWorldPosition(new THREE.Vector3()), a = toScreen(p), b = toScreen(p.clone().add(new THREE.Vector3(.036 * held.scale.x, 0, 0))); return Math.abs(b[0] - a[0]); }
  $('back').addEventListener('click', () => { if (S.phase === 'night') { sim.go('garage'); SND.yes(0); } });
  $('snd').addEventListener('click', () => { const on = SND.toggle(); $('snd').setAttribute('aria-pressed', on); $('snd').setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); });
  $('again').addEventListener('click', restart);
  addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'table') sim.go('garage'); });
  document.addEventListener('visibilitychange', () => { SND.hush(document.hidden); last = 0; });

  // ---------- things the simulation tells us ----------
  let yesTop = 7;
  function hear(e) {
    const a = e.agent;
    switch (e.type) {
      case 'yes': if (capPrio === 1 && capHold > 1e6) capHold = .01; $('hint').classList.contains('in') && hintAt === null && !once.firstTyres && $('hint').classList.remove('in'); break;
      case 'report': SND[e.failed ? 'fail' : 'report'](a, e.brass); if (e.brass) { agentSays(a, e.text, { p: 2, hold: 3.6 }); if (first('brass')) after(1.4, () => { hint(T.brass, 9); hintAt = 'part'; }); } else agentSays(a, e.text, { p: e.extra ? 1 : 0, hold: e.failed ? 2.4 : 2 }); if (e.brass && S.parts.every(p => p.state === 'loose' || p.state === 'on') && S.parts.filter(p => p.state === 'loose').length > 1 && S.doneAt === null && first('allMade')) after(4.2, () => tell('', T.allMade, { p: 2, hold: 4.5 }));
        if (first('firstTyres')) after(1.6, () => { hint(T.dragTyre); hintAt = 'tyre'; }); break;
      case 'wheel': SND.wheel(); if (S.onCar <= 4) hint(T.moreTyres[S.onCar], S.onCar === 4 ? 6 : 0); if (S.onCar === 1 && hintAt === 'tyre') hintAt = null; if (S.onCar === 4) after(7, () => { hint(T.gear, 6.5); }); if (S.onCar === 4) after(16, () => { if (S.inez.at === 'table' && !once.inezHint && S.you.at !== 'table') { hint(T.inezHint, 7); hintAt = 'inez'; } }); break;
      case 'fit': SND.fit(S.parts.filter(p => p.state === 'on').length); flash = 1; if (hintAt === 'part') { hintAt = null; $('hint').classList.remove('in'); } { const n = S.parts.filter(p => p.state === 'on').length; if (n < 5) tell('', ['', 'One piece of five.', 'Two pieces of five.', 'Three pieces of five.', 'Four pieces of five.'][n], { p: 2, hold: 2.4 }); } break;
      case 'done': SND.done(); tell('', '<b>' + clockText(S.t) + '. ' + T.done + '</b>', { p: 4, hold: 5 }); after(5.2, () => { if (S.phase === 'night' && !S.asleep) { hint(T.doneHint, 7); hintAt = 'bed'; } }); break;
      case 'floor': agentSays(a, T.floors[e.floor], { p: 3, hold: 5 }); if (e.floor === 'bedroom' && S.inez.at === 'bed') after(7, () => inezSays(T.inezFeet)); break;
      case 'autoOffer': { let best = S.agents[0]; for (const b of S.agents) if (b.tyreRuns > best.tyreRuns && !b.auto) best = b; offer = best.i; agentSays(best.i, T.auto, { p: 3, hold: 6.5 }); break; }
      case 'auto': SND.yes(a); if (e.on) agentSays(a, T.autoOn, { p: 3, hold: 4 }); break;
      case 'blocked': hint(T.blocked, 5); break;
      case 'arrive': if (e.at === 'table') { mode = 'table'; $('hint').classList.remove('in'); hintAt = null; fruitIn = 0; peelDir = 0; if (first('peelHint')) after(1.6, () => { if (mode === 'table') { hint(T.peelHint, 60); hintAt = 'peel'; } }); capHold = 0; cap.className = ''; txt.innerHTML = ''; who.hidden = true; } break;
      case 'peeled': mu.x = 1; fruitIn = -1.2; break;
      case 'inezBed': inezSays(T.inezBed); if (mode === 'table') sim.go('garage'); after(6, () => { if (!S.asleep && S.you.at !== 'bed' && first('bedHint') && S.phase === 'night') { hint(T.bedHint, 6); } }); break;
      case 'inezShut': inezSays(T.inezShut, { hold: 6, p: 4 }); break; case 'inezNight': inezSays(T.inezNight, { hold: 7, p: 4 }); if (S.oranges < 5) hintAt = 'inez'; break;
      case 'sleep': mode = 'house'; tell('', T.asleep, { p: 4, hold: 99 }); hintAt = null; $('hint').classList.remove('in'); break;
      case 'wake': capHold = 0; cap.className = ''; break;
      case 'alarm': case 'morning': SND.alarm(); tell('', T.alarm + (S.doneAt === null ? ' ' + missing() : ''), { p: 4, hold: 5 }); if (mode === 'table' || S.you.at === 'bed' || S.you.goal !== 'garage') sim.go('garage'); break;
      case 'thud': SND.thud(e.v); break; case 'splash': SND.splash(); break; case 'door': SND.door(); break;
      case 'leave': leave(e.ready); break;
    }
  }
  let flash = 0, offer = -1, hintLeft = 0; function hint(t, s = 0) { if (!t) return; $('hint').innerHTML = t; $('hint').classList.add('in'); hintLeft = s || 9e9; }
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], a_ = n => (n === 'pistons' ? '' : n === 'engine block' ? 'an ' : 'a ') + n;
  function missing() { let m = S.parts.filter(p => p.state !== 'on').map(p => a_(p.name)); if (m.length === 5) m = ['an engine']; const w = 4 - S.onCar; if (w) m.push(w === 1 ? 'one tyre' : ['', '', 'two', 'three', 'four'][w] + ' tyres'); return m.length ? 'The car still needs ' + list(m) + '.' : ''; }

  // ---------- moving the people ----------
  const dress = (m, seen) => { m.root.visible = seen; };
  const iz = { x: 3.9, y: H.K, tx: null, place: 'table', path: null };
  function walkInez(dt) { const goal = S.inez.at === 'table' ? [3.9, H.K] : S.inez.at === 'bed' ? [5.8, H.B] : S.inez.at === 'car' ? [5.5, H.K] : null; if (iz.place === S.inez.at) return false; if (S.asleep) { iz.x = goal[0]; iz.y = goal[1]; iz.place = S.inez.at; return false; } let l = dt * 2.4; if (Math.abs(iz.y - goal[1]) > .01) { if (Math.abs(iz.x - .62) > .01) { const d = .62 - iz.x, m = Math.min(l, Math.abs(d)); iz.x += Math.sign(d) * m; iz.dir = Math.sign(d); } else { iz.y += Math.sign(goal[1] - iz.y) * Math.min(l * .8, Math.abs(goal[1] - iz.y)); iz.dir = 0; } } else { const d = goal[0] - iz.x, m = Math.min(l, Math.abs(d)); iz.x += Math.sign(d) * m; iz.dir = Math.sign(d); if (Math.abs(d) < .03) { iz.place = S.inez.at; return false; } } return true; }
  let nextBlink = [2, 3], talkT = 0;
  function face(m, k, dt, talk, tx, ty, smile) { nextBlink[k] -= dt; if (nextBlink[k] < 0) { nextBlink[k] = 1.8 + Math.random() * 3.5; m.bl = .16; } m.bl = Math.max(0, (m.bl || 0) - dt); m.blink = m.bl > 0 ? Math.sin(Math.min(1, m.bl / .16) * Math.PI) : 0; m.look.x += (tx - m.look.x) * Math.min(1, dt * 9); m.look.y += (ty - m.look.y) * Math.min(1, dt * 9); const j = talk ? Math.max(0, .45 + .55 * Math.sin(clk * 17 + Math.sin(clk * 7.3) * 2)) * (.55 + .45 * Math.sin(clk * 5.1)) : 0; m.jaw += (j - m.jaw) * Math.min(1, dt * 16); m.smile += (smile - m.smile) * Math.min(1, dt * 3); }
  function people(dt) {
    reach = Math.max(0, reach - dt * 2.2); const Y = S.you, inCar = E.on && E.inCar;
    blanketYou.visible = Y.at === 'bed' && S.asleep; blanketInez.visible = S.inez.at === 'bed' && iz.place === 'bed';
    if (!inCar && !E.on) {
      dress(you, !(mode === 'table' && view.d < 9));
      if (Y.going) { const up = Math.abs(Y.x - .62) < .02 && Y.dir === 0; you.root.position.set(Y.x, Y.y, up ? -.42 : -.5); you.root.rotation.set(0, up ? Math.PI : Y.dir * Math.PI / 2, 0); you.pose(up ? 'climb' : 'walk', clk * (Y.block > 2 ? .5 : 1), { y: Y.y, wade: Y.block > 2 }); }
      else if (Y.at === 'garage') { you.root.position.set(2.0 + 0, 0, -.72); you.root.rotation.set(0, Math.PI - .35, 0); you.pose('stand', clk, { y: 0, reach: Math.min(1, reach * 1.6) }); you.neck.rotation.x = -.12; }
      else if (Y.at === 'table') { you.root.position.set(2.34, 0, -.47); you.root.rotation.set(0, Math.PI / 2, 0); you.pose('sit', clk, { y: H.K, table: 1 }); }
      else if (Y.at === 'bed') { if (S.asleep) { you.root.position.set(2.62, 0, -1.02); you.root.rotation.set(0, 0, Math.PI / 2); you.pose('lie', clk, { y: H.B + .645 }); } else { you.root.position.set(2.7, 0, -.75); you.root.rotation.set(0, 0, 0); you.pose('sit', clk, { y: H.B }); } }
      you.sleepy = S.asleep ? 1 : 0; face(you, 1, dt, false, 0, -.05, .2);
      const moving = walkInez(dt); if (moving) { const up = iz.dir === 0; inez.root.position.set(iz.x, 0, -.45); inez.root.rotation.set(0, up ? Math.PI : iz.dir * Math.PI / 2, 0); inez.pose(up ? 'climb' : 'walk', clk, { y: iz.y }); inez.sleepy = 0; }
      else if (S.inez.at === 'table') { const near = mode === 'table', talking = near && clk - lastTurn < .5 && S.peel > 0 || talkT > 0; inez.root.position.set(3.9, 0, -1.10); inez.root.rotation.set(0, 0, 0); inez.pose('sit', clk, { y: H.K, table: 1 }); const g = Math.sin(clk * .31) + .5 * Math.sin(clk * .83), lookYou = near || Y.at === 'table'; inez.neck.rotation.set(.02 + .03 * Math.sin(clk * .9) + (talking ? .025 * Math.sin(clk * 3.1) : 0) - (near ? .02 : 0), near ? .10 * g : -.45 + .1 * g, .05 * Math.sin(clk * .47) - .03); inez.torso.rotation.z = .02 * Math.sin(clk * .4); inez.sleepy = S.inez.night ? .22 : 0; const away = near && Math.sin(clk * .7 + 1) > .82; face(inez, 0, dt, talking, away ? .32 : -.10 * g * .8, away ? .05 : -.05, talking ? .5 : .75); if (talking && Math.random() < dt * 7) SND.talk(); }
      else if (S.inez.at === 'bed') { inez.root.position.set(5.82, 0, -1.02); inez.root.rotation.set(0, 0, Math.PI / 2); inez.pose('lie', clk, { y: H.B + .645 }); inez.sleepy = 1; face(inez, 0, dt, false, 0, 0, .3); }
      else if (S.inez.at === 'car') { inez.root.position.set(5.1, 0, -.5); inez.root.rotation.set(0, -.25, 0); inez.pose('stand', clk, { y: H.K }); inez.sleepy = 0; face(inez, 0, dt, false, 0, -.05, .4); }
    }
    talkT = Math.max(0, talkT - dt); you.apply(); inez.apply();
    const lum = mode === 'table' ? 1 : .95; you.eM.uniforms.lum.value = inez.eM.uniforms.lum.value = E.on ? .95 : lum;
  }

  // ---------- light through the night ----------
  const mixC = (o, a, b, k) => o.copy(a).lerp(b, k), c1 = { moon: C3('#8fb0ff'), sun: C3('#ffb27e'), skyN: C3('#2a3f96'), skyD: C3('#c99ab8'), hzN: C3('#1d2b6c'), hzD: C3('#e8a394'), g0: C3('#ffeccb'), k0: C3('#ffdcab'), b0: C3('#e2a676'), dim: C3('#2c3566'), winN: C3('#26408e'), winD: C3('#ffb489') };
  let dawn = 0; const lampK = [1, 1, .55];
  function light(dt) {
    const t = S.t, d = THREE.MathUtils.smoothstep(t, 405, 540); dawn += ((E.on ? Math.max(d, E.dawn) : d) - dawn) * Math.min(1, dt * 3); const D = dawn, u = W.sky.material.uniforms; u.dawn.value = D; u.sunAt.value = E.on ? (portrait() ? 1.585 : 1.13) : .36; u.clock.value = Math.min(1, t / 480); u.eye.value.copy(cam.position); u.inv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
    mixC(sun.color, c1.moon, c1.sun, Math.min(1, D * 1.6)); sun.intensity = 1.0 * (1 - Math.min(1, D * 3)) + 4.4 * Math.max(0, D - .22); const big = shot && shot.far, f = big ? 45 : shot && shot.follow ? view.x : 4.5, fy = big ? -8 : shot && shot.follow ? view.y : 4.2; sun.target.position.set(f, fy, 0); if (D < .3) sun.position.set(f - 9 + t * .02, fy + 17, 20); else if (big) sun.position.set(f + 40, fy + 13, 14); else sun.position.set(f + 17, fy + 8 + D * 3, 21); const bb = big ? 46 : 9.5; if (sc.right !== bb) { sc.left = -bb; sc.right = bb; sc.top = bb; sc.bottom = -bb; sc.updateProjectionMatrix(); }
    mixC(U.uSky.value, c1.skyN, c1.skyD, D); U.uSky.value.multiplyScalar(.62 + D * .32); mixC(U.uHaze.value, c1.hzN, c1.hzD, D);
    const target = [S.asleep ? .42 : 1, S.asleep ? .16 : S.inez.at === 'table' || S.you.at === 'table' ? 1 : .55, S.asleep || S.inez.at === 'bed' ? .20 : .55]; const out = E.on ? .35 : 1; for (let i = 0; i < 3; i++) { lampK[i] += (target[i] * (1 - D * .45) * (E.on ? .75 : 1) - lampK[i]) * Math.min(1, dt * 2.5); U.uLampCol.value[i].copy([c1.g0, c1.k0, c1.b0][i]).multiplyScalar(lampK[i] * [1.02, 1.22, 1.1][i]); }
    W.halos[0].material.opacity = .5 * lampK[1]; W.halos[1].material.opacity = .5 * lampK[2]; const sl = 1 - THREE.MathUtils.smoothstep(D, .55, .9); W.streetHalos.forEach(h => h.material.opacity = .6 * sl); mixC(U.uStreetCol.value, C3('#000'), C3('#ffb469'), sl); W.bulbMesh.material.color.setScalar(.35 + .65 * sl); scene.environmentIntensity = .38 + D * .35; U.uAmb.value = 1 + D * 2.6;
  }

  // ---------- the sim, made visible ----------
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), AC = W.COLORS.map(c => C3(c)), KID = { plain: 0, up: 1, down: 2, wide: 3, stripe: 4, stud: 5, tiny: 6, huge: 7 };
  // While you sit with Inez the heap parts like a curtain: whatever would stand between you and her is drawn round the edge
  // of an oval that holds her, her hands and the mandarin. Only the drawing moves; the pile itself stays as it is.
  const buried = new Array(12).fill(0); let part = 0; const oval = [0, 1, 2].map(() => ({})), off = { x: 0, y: 0, z: 0 };
  function openCurtain(dt) { // it opens as you come off the stairs, so by the time you sit down she is there
    const Y = S.you, near = mode === 'table' || (S.phase === 'night' && Y.goal === 'table' && Y.y > H.K - .05 && S.inez.at === 'table'); part += ((near ? 1 : 0) - part) * Math.min(1, dt * (near ? 7 : 3)); if (part < .004) { part = 0; return; }
    const w = tableShot(), cy = w.y + w.py, cz = w.z + w.d, tall = portrait(); for (let l = 0; l < 3; l++) { const z = l * .10, k = (cz - z) / w.d, vh = w.h * k, o = oval[l]; o.x = w.x + (3.9 - w.x) * k; o.y = cy + (w.y - cy) * k + (tall ? .09 : .04) * vh; o.z = z; o.ey = vh * (tall ? .365 : .45); o.ex = tall ? vh * cam.aspect * .405 : .43 * k; } }
  function curtain(b) { off.x = b.x; off.y = b.y; off.z = b.z; if (!part) return off; const o = oval[b.lane]; let dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy); if (d < .001) { dx = d = .001; dy = 0; } const rim = d / Math.hypot(dx / o.ex, dy / o.ey) + b.r * (portrait() ? .94 : .98), to = Math.max(d, rim + d * (portrait() ? .05 : .12)); if (to > d) { const n = to / d - 1; off.x += dx * n * part; off.y += dy * n * part; } off.z += (o.z + (b.id * 29 % 13) * .022 - b.z) * part; return off; }
  function putTyre(i, x, y, z, a, r, w, agent, kind, shade, tilt = 0, sq = 0, face = 0) { Eu.set(tilt * .13, tilt * .17, a, 'XYZ'); if (face) { const dz = Math.max(.3, view.cz - z); Eu.x -= Math.atan2(view.cy - y, dz) * .85 * face; Eu.y += Math.atan2(view.cx - x, dz) * .85 * face; /* round the table they turn to look in */ shade += (1.15 - shade) * face * .8; } Q.setFromEuler(Eu); sv.set(r * (1 + sq * .1), r * (1 - sq * .12), r * w); M.compose(pv.set(x, y - sq * r * .1, z), Q, sv); W.tyres.setMatrixAt(i, M); const c = AC[agent]; W.tyres.instanceColor.setXYZ(i, c.r, c.g, c.b); W.info.setXYZW(i, KID[kind] || 0, shade, 0, 0); }
  function draw(dt) {
    let n = 0; for (const p of W.parts) p.loose.visible = false;
    for (const b of S.bodies) {
      if (b.part !== undefined) { const m = W.parts[b.part].loose; const q = curtain(b); m.visible = true; m.position.set(q.x, q.y, q.z + .12); m.rotation.set(.25, .3 + Math.sin(b.age * 1.3) * .25, b.a * .5); m.scale.setScalar((b.r / .27) * (S.grab && S.grab.body === b ? 1.2 : 1.05)); continue; }
      if (n >= 812) continue; if (b.boing) b.boing = Math.max(0, b.boing - dt * 5); const t = ((b.id * 73) % 17) / 8 - 1; b.sh = (b.sh === undefined ? 1 : b.sh) + ((1 - Math.min(.5, b.crowd * .075) * (b.lane === 2 ? .55 : 1)) * (.80 + b.lane * .1) - (b.sh === undefined ? 1 : b.sh)) * Math.min(1, dt * 5);
      const q = curtain(b); putTyre(n++, q.x, q.y, q.z + ((b.id * 37) % 11) * .008, b.a, b.r, b.w * (b.r1 > .5 ? .5 : 1), b.agent, b.kind, b.sh * (S.grab && S.grab.body === b ? 1.35 : 1), t, b.boing ? Math.sin(b.boing * 6) * b.boing : 0, part);
    }
    const cx = W.car.position, ca = W.car.rotation.z, roll = E.on ? -(cx.x - H.carX) / .33 : 0; S.wheels.forEach((w, k) => { const h = W.hubs[k]; h.visible = !!w; if (!w) return; const lx = k % 2 ? 2.72 : .72, z = k < 2 ? .60 : -.62, x = cx.x + Math.cos(ca) * lx - Math.sin(ca) * .33, y = cx.y + Math.sin(ca) * lx + Math.cos(ca) * .33; putTyre(n++, x, y, z, roll, .33, .9, w.agent, w.kind.id || w.kind, 1); h.position.set(x, y, z + .06 * (k < 2 ? 1 : -1)); h.rotation.set(0, 0, roll); });
    W.tyres.count = n; W.tyres.instanceMatrix.needsUpdate = W.tyres.instanceColor.needsUpdate = W.info.needsUpdate = true;
    flash = Math.max(0, flash - dt * 1.6); W.brass.emissiveIntensity = .55 + flash * 1.5 + (hintAt === 'part' ? .35 + .35 * Math.sin(clk * 5) : 0); const lack = S.parts.some(p => p.state !== 'on'); W.ghostMat.opacity = .13 + .07 * Math.sin(clk * 2.2) + (S.grab && S.grab.body && S.grab.body.part !== undefined ? .25 : 0);
    W.parts.forEach((p, i) => { const on = S.parts[i].state === 'on'; p.solid.visible = on; p.ghost.visible = !on && !E.on; }); W.bricks.visible = S.onCar < 4; W.wheelGhost.forEach((g, k) => { g.visible = !E.on && (S.wheels[k] === null || S.wheels[k + 2] === null); g.material.opacity = .28 + .22 * Math.sin(clk * 3.2) + (hintAt === 'tyre' ? .2 : 0); g.scale.setScalar(S.wheels[k] ? 1.12 : 1); });
    for (const e of S.extras) W.ex[e.name].visible = e.state === 'on'; fruit.forEach((f, i) => f.visible = i < 5 - S.oranges - (mode === 'table' && fruitIn > 0 && S.oranges < 5 ? 1 : 0));
    for (let i = 0; i < 12; i++) { const m = sim.mouth(i); let n = 0; for (const b of S.bodies) if (Math.hypot(b.x - m.x, b.y - m.y) < b.r + .22) n++; buried[i] += (Math.max(0, Math.min(1, (n - 1) / 2)) - buried[i]) * Math.min(1, dt * 4); }
    const st = W.bays.stA, wt = W.bays.wtA; for (let i = 0; i < 12; i++) { press[i] = Math.max(0, press[i] - dt * 3.5); const a = S.agents[i], run = a.state === 'run', w = run ? a.doing : a.ask && a.ask.want; const len = w === 'tyre' ? CFG.tyreRun : CFG.partRun; const hold = P && P.bay === i && !P.moved && S.autoOffered ? Math.min(1, held_ / .7) : 0; st.setXYZW(i, a.state === 'asleep' ? 0 : E.on ? .35 : 1, run ? Math.max(0, Math.min(1, 1 - (a.until - S.t) / len)) : -1, Math.max(press[i], hold), a.auto ? 1 : 0); const kd = run ? a.kind : a.ask && a.ask.kind; wt.setXYZW(i, w === 'part' ? 1 : w === 'extra' ? 2 : 0, w === 'tyre' && kd ? Math.min(1.55, Math.max(.55, kd.r / .33)) : 1, i * 1.7, buried[i]); } st.needsUpdate = wt.needsUpdate = true;
    // the mandarin
    held.visible = mode === 'table' && view.d < 6; if (held.visible) { const f = fruitIn < 0 ? 1 - (-(-1.2 - fruitIn)) / 1.2 : fruitIn, left = S.oranges < 5; if (fruitIn >= 0 && S.peel === 0) { mu.x = 0; } else if (S.peel > 0) mu.x = S.peel; const gone = fruitIn < 0; const vh = 2 * Math.tan(cam.fov * Math.PI / 360) * .6, e = f * f * (3 - 2 * f); const near = .22; held.position.set(portrait() ? 0 : -vh * cam.aspect * ASIDE, -vh * (portrait() ? (vh < .33 ? .20 : .165) : .20) - (1 - e) * .16, -.6).multiplyScalar(near); if (!left && !gone) held.position.y = -.4 * near; held.scale.setScalar((portrait() ? Math.min(1, vh * cam.aspect / .185, vh / .33) : .9) * near); mand.rotation.z = 0; mand.visible = true; ribbon.visible = mu.x > .01; if (ribbon.visible) peelRibbon(mu.x, mu.y, mu.z); }
  }
  // a soft ring that says "here"
  const here = $('here'); function beckon() { let p = null; if (S.phase === 'night' && !S.asleep) { if (hintAt === 'bay') { const m = sim.mouth(7); p = toScreen(pv.set(m.x, m.y, H.back)); } else if (hintAt === 'tyre') { const b = S.bodies.find(b => b.part === undefined && b.lane === 2) || S.bodies[0]; if (b) p = toScreen(pv.set(b.x, b.y, b.z)); } else if (hintAt === 'part') { const b = S.bodies.find(b => b.part !== undefined); if (b) p = toScreen(pv.set(b.x, b.y, b.z)); } else if (hintAt === 'inez' && mode === 'house' && S.inez.at === 'table') p = toScreen(pv.set(3.9, H.K + 1.15, -1)); else if (hintAt === 'bed') p = toScreen(pv.set(2.6, H.B + .6, -1)); } here.hidden = !p; if (p) here.style.transform = `translate(${p[0]}px,${p[1]}px)`; }

  // ---------- morning ----------
  function leave(ready) { E.on = true; E.t = 0; E.ready = ready; E.step = 0; E.x = H.carX; E.v = 0; E.driver = sim.driver(); E.loose = S.parts.filter(p => p.state === 'loose').map(p => p.name); mode = 'house'; pan = 0; hintAt = null; later = []; $('hint').classList.remove('in'); $('back').hidden = true; document.body.classList.add('morning'); capHold = 0; script = ready ? drive : kerb; blanketInez.visible = blanketYou.visible = false; }
  let script = null; const cue = (n, t) => E.step === n && E.t >= t ? (E.step++, true) : false; const shade = v => $('shade').style.opacity = v;
  const doorUp = dt => { if (S.doorOpen) W.door.position.y = Math.min(2.5, W.door.position.y + dt * 1.6), W.door.scale.y = Math.max(.06, 1 - W.door.position.y / 2.45); };
  const houseWide = () => { const a = VW / VH, h = Math.max(portrait() ? 15 : 9, 12.5 / a); return { x: 9.0, y: 3.2 - (portrait() ? h * .02 : 0), z: 0, h, d: 34, px: 2.2, py: 1.2, k: 1.6 }; };
  // from above the house, looking all the way down the street to the water
  function farShot() { return portrait() ? { cam: [8.8, 8.6, 3.6], x: 62, y: 8.6 + (Math.min(.64 * VH, Math.max(.5 * VH, 462)) - VH / 2) * 84 / VH, z: -.2, h: 84, k: .62, far: 1 } : { cam: [8.0, 11.0, 6.5], x: 60, y: -1, z: -4.4, h: 43, k: .62, far: 1 }; }
  function seat(m, front) { W.car.add(m.root); m.root.visible = true; m.root.position.set(front ? 1.10 : 1.33, 0, front ? .30 : -.30); m.root.rotation.set(0, Math.PI / 2, 0); }
  function drive(dt) {
    E.dawn = Math.min(1, .5 + E.t * .034); const youDrive = E.driver === 'you', D = youDrive ? you : inez, G = youDrive ? inez : you;
    if (cue(0, 0)) { shade(1); }
    if (cue(1, .7)) { E.inCar = true; seat(D, true); seat(G, false); W.suitcase.position.set(H.carX + .45, .98, 0); shade(0); inezSays(youDrive ? T.carSlept : T.carYou, { hold: 4, p: 9 }); W.headlights.material.color.set('#ffffff'); SND.engine(); shot = houseWide(); W.car.add(W.suitcase); W.suitcase.position.set(.42, .62, .1); W.suitcase.rotation.set(0, 0, 1.45); W.suitcase.scale.setScalar(.8); }
    if (cue(2, 3.4)) { sim.openDoor(); }
    if (E.inCar) { D.root.position.y = G.root.position.y = 0; D.pose('drive', clk, { y: .56, wheel: 1 }); G.pose('drive', clk, { y: .56 }); }
    const go = E.t > 5.2; if (go) { const lim = E.step < 9 ? 4.1 : 7.5; E.v = Math.min(lim, E.v + dt * 1.5); E.x = Math.min(88, E.x + E.v * dt); if (E.x > 84) E.v = Math.max(.0, E.v - dt * 6); }
    const c = go ? sim.driveTo(E.x) : { x: H.carX, y: 0, ang: 0 }; W.car.rotation.z = c.ang; const ox = W.car.position.x, oy = W.car.position.y; W.car.position.set(c.x + (go ? .72 - .72 * Math.cos(c.ang) : 0), c.y - (go ? Math.sin(c.ang) * 1.72 : 0), .02); E.dx += W.car.position.x - ox; E.dy += W.car.position.y - oy; if (go) { const jig = Math.sin(clk * 23) * .004; W.car.position.y += jig; }
    const lines = youDrive ? (S.oranges >= 5 ? T.carQuiet : T.stories[4]) : T.carAsleep, start = 9.2, gap = youDrive ? 3.7 : 3.9;
    if (cue(3, 8)) { cap.className = ''; capHold = 0; }
    if (E.t > 7.6 && E.step < 9) { const a = VW / VH, w = .76, h = Math.max(.74, w / a), p = W.car.position, ang = W.car.rotation.z, hx = p.x + Math.cos(ang) * 1.20 - Math.sin(ang) * 1.2, hy = p.y + Math.sin(ang) * 1.20 + Math.cos(ang) * 1.24; shot = { x: hx + (portrait() ? -.01 : h * a * .17), y: hy + .03 - h * (portrait() ? .10 : .05), z: 0, h, d: 5.2, px: 1.7, py: .22, k: 2.6, follow: 1 }; }
    let k = Math.floor((E.t - start) / gap); if (k >= 0 && k < lines.length && E.line !== k) { E.line = k; if (youDrive) inezSays(lines[k], { hold: gap + 1, p: 9, cls: 'talk' }); else tell('', lines[k], { hold: gap + 1, p: 9 }); }
    const talking = E.t > start - .6 && E.t < start + lines.length * gap - 1.2 && ((E.t - start) % gap) < gap - 1.1; // when you are asleep her mouth still moves
    if (E.inCar) { inez.neck.rotation.y = youDrive ? -(.95 + .14 * Math.sin(clk * .6)) : -.42 + .62 * Math.max(0, Math.sin(clk * .55)) ** 3; inez.neck.rotation.x = .03 * Math.sin(clk * 2.7) * (talking ? 1 : .3); inez.neck.rotation.z = .03 * Math.sin(clk * .8); inez.sleepy = 0; face(inez, 0, dt, talking, youDrive ? 0 : -.1, 0, .8); if (youDrive) { you.sleepy = 0; you.neck.rotation.y = -.30 + .34 * Math.max(0, Math.sin(clk * .5)); face(you, 1, dt, false, .1, 0, .8); } else { you.sleepy = 1; you.neck.rotation.set(.20, -.62, .20 + .02 * Math.sin(clk * 1.4)); you.torso.rotation.z = -.05; face(you, 1, dt, false, 0, 0, .1); } }
    if (talking && Math.random() < dt * 6) SND.talk();
    if (E.step === 4 && E.t > start + lines.length * gap + .6) { E.step = 9; E.tEnd = E.t; cap.className = ''; capHold = 0; shot = farShot(); W.seaWall.visible = true; SND.evening(); }
    if (E.step === 9 && E.t > E.tEnd + 4) { E.step = 10; ledger(); }
  }
  function kerb(dt) {
    E.dawn = Math.min(1, .55 + E.t * .03); const many = S.made > 60, lines = many ? T.taxi : T.taxiShort; const tx = 13.2;
    if (cue(0, 0)) { shade(1); tell('', 'Seven o\'clock. ' + missing(), { hold: 5, p: 9 }); }
    if (cue(1, .8)) { you.root.visible = true; scene.attach(W.suitcase); W.suitcase.position.set(10.0, sim.hillY(10) + .02, .35); W.suitcase.rotation.set(0, -.3, 0); W.taxi.visible = true; W.taxi.position.set(tx, sim.hillY(tx) - .02, -1.35); W.taxi.rotation.z = -.253; shade(0); shot = houseWide(); E.out = true; }
    if (cue(2, 2.6)) sim.openDoor();
    if (E.out) { const gone = E.step > 7; inez.root.visible = !gone; W.suitcase.visible = !gone; inez.root.position.set(9.55, 0, -.55); inez.root.rotation.set(0, -.12, 0); inez.pose('stand', clk, { y: sim.hillY(9.55) }); inez.neck.rotation.set(.04, -.10 + .08 * Math.sin(clk * .6), .04 * Math.sin(clk * .5)); you.root.position.set(8.55, 0, -.75); you.root.rotation.set(0, gone ? 1.1 : .85, 0); you.pose('stand', clk, { y: 0 }); you.neck.rotation.set(.16, .15, 0); you.sleepy = S.slept < 120 ? .35 : .1; }
    const st = 7.2, gap = 4.2; if (E.t > 5.2 && E.step < 7) { const a = VW / VH, w = 1.02, h = Math.max(1.02, w / a); shot = { x: 9.45 + (portrait() ? 0 : h * a * .16), y: sim.hillY(9.5) + 1.60 - h * (portrait() ? .13 : .07), z: -.55, h, d: 5.5, px: .25, py: -.05, k: 2.4, follow: 1 }; }
    let k = Math.floor((E.t - st) / gap); if (k >= 0 && k < 3 && E.line !== k) { E.line = k; inezSays(lines[k], { hold: gap + 1, p: 9, cls: 'talk' }); }
    const talking = k >= 0 && k < 3 && (E.t - st) % gap < gap - 1.4; face(inez, 0, dt, talking, 0, -.03, .7); face(you, 1, dt, false, .2, -.05, .1); if (talking && Math.random() < dt * 6) SND.talk();
    if (E.step === 3 && E.t > st + 3 * gap + .4) { E.step = 7; E.tEnd = E.t; cap.className = ''; capHold = 0; shot = houseWide(); shot.k = 1.4; shade(1); }
    if (E.step === 7 && E.t > E.tEnd + .7) { E.step = 8; shade(0); if (E.loose.length) tell('', (E.loose.length === 1 ? 'The ' + E.loose[0] + (E.loose[0] === 'pistons' ? ' were' : ' was') : 'The ' + list(E.loose) + ' were') + ' under the tyres the whole time.', { hold: 6, p: 9 }); }
    if (E.step >= 8) { E.tx = (E.tx || 0) + Math.min(7, (E.t - E.tEnd) * 1.4) * dt; const x = Math.min(86, tx + E.tx * 1.0); W.taxi.position.set(x, sim.hillY(x) - .02, -1.35); W.taxi.rotation.z = Math.atan2(sim.hillY(x + 2) - sim.hillY(x), 2); }
    if (E.step === 8 && E.t > E.tEnd + (E.loose.length ? 6.5 : 3)) { E.step = 9; E.tEnd = E.t; cap.className = ''; capHold = 0; shot = farShot(); W.seaWall.visible = true; SND.evening(); }
    if (E.step === 9 && E.t > E.tEnd + 4) { E.step = 10; ledger(); }
  }
  const num = n => n.toLocaleString('en-AU'), hrs = m => { const h = Math.floor(m / 60), r = Math.round(m % 60 / 5) * 5; return h === 0 ? r + ' minutes' : h + (h === 1 ? ' hour' : ' hours') + (r && r < 60 ? ' ' + r : ''); };
  function ledger() {
    S.phase = 'over'; const W5 = ['No', 'One', 'Two', 'Three', 'Four', 'Five'], L = []; const left = 5 - S.oranges;
    L.push(['big', 'The car needed four tyres.<br>You made <b>' + num(S.made) + '</b>.']);
    if (S.doneAt !== null) L.push(['', 'It was ready at ' + clockText(S.doneAt) + '.' + (S.yesAfterDone > 0 ? ' There ' + (S.yesAfterDone === 1 ? 'was one more run' : 'were ' + num(S.yesAfterDone) + ' more runs') + ' after that.' : ' You left it alone after that.')]); else L.push(['', missing().replace('still needs', 'never got')]);
    L.push(['', S.slept < 5 ? 'You didn\'t sleep.' : 'You slept ' + hrs(S.slept) + '.']);
    L.push(['', S.oranges === 0 ? 'Inez had five mandarins. You didn\'t peel one.' : left === 0 ? 'Inez had five mandarins. You peeled them all.' : 'Inez had five mandarins. You peeled ' + W5[S.oranges].toLowerCase() + '.']);
    $('lines').innerHTML = L.map((l, i) => `<p class="${l[0]}" style="animation-delay:${i * 1.5 + .2}s">${l[1]}</p>`).join(''); $('end').hidden = false; $('again').style.animationDelay = L.length * 1.5 + .4 + 's';
    try { localStorage.setItem('one-more-run', JSON.stringify({ made: S.made, done: S.doneAt })); } catch (e) {}
  }
  function restart() { $('end').hidden = true; document.body.classList.remove('morning'); sim = window.makeSim(); S = sim.S; Object.assign(E, { on: false, t: 0, dawn: 0, inCar: false, out: false, step: 0, line: -1, tx: 0 }); script = null; shot = null; mode = 'house'; for (const m of [you, inez]) { scene.add(m.root); m.root.visible = true; m.torso.rotation.set(0, 0, 0); } scene.attach(W.suitcase); W.suitcase.visible = true; W.suitcase.scale.setScalar(1); W.suitcase.position.set(5.5, H.K, -.55); W.suitcase.rotation.set(0, -.35, 0); W.car.position.set(H.carX, 0, .02); W.car.rotation.z = 0; W.door.position.y = 0; W.door.scale.y = 1; W.taxi.visible = W.seaWall.visible = false; W.headlights.material.color.set('#554c44'); iz.x = 3.9; iz.y = H.K; iz.place = 'table'; for (const k in once) delete once[k]; later = []; dawn = 0; offer = -1; U.uStuff.value = 0; begin(); }
  function begin() { capHold = 0; tell('', T.intro, { hold: 9e9, p: 1, cls: 'intro' }); hint(T.tap); hintAt = 'bay'; $('back').hidden = true; shade(0); }

  // ---------- the loop ----------
  let last = 0, frame = 0, nodT = 0, nextNod = 14; const lidsEl = $('lids');
  function tick(dt) {
    clk += dt; openCurtain(dt); if (mode === 'table' && view.d < 6) fruitIn = Math.min(1, fruitIn + dt * 1.7); for (let i = later.length - 1; i >= 0; i--) { later[i].s -= dt; if (later[i].s <= 0) later.splice(i, 1)[0].f(); }
    if (P && P.bay >= 0 && !P.moved && mode === 'house' && S.phase === 'night') { held_ = (performance.now() - P.t) / 1000; if (held_ > .7 && !P.longed && S.autoOffered && S.agents[P.bay].state !== 'asleep' && !S.agents[P.bay].auto) { P.longed = true; press[P.bay] = 1; sim.setAuto(P.bay, true); } } else held_ = 0;
    if (P && P.drag && S.grab && S.phase === 'night') { const p = at(P.x, P.y); sim.moveTo(p.x, p.y); if (!S.grab) { P.drag = false; P.spent = true; } }
    // very late, with no sleep, your eyes shut on their own
    if (S.phase === 'night' && !S.asleep && S.t > 330 && S.t < 495 && S.slept < 60) { nextNod -= dt; if (nextNod < 0 && nodT <= 0 && !S.grab) { nodT = 1.7; nextNod = 17 + Math.random() * 12; lidsEl.classList.add('shut'); } } 
    if (nodT > 0) { nodT -= dt; const m = 9 * dt; if (S.t < 500) S.t += m; if (nodT <= 0) { lidsEl.classList.remove('shut'); tell('', T.nod + clockText(S.t) + '.', { p: 2, hold: 3 }); } }
    let left = dt; while (left > 1e-4) { const h = Math.min(left, 1 / 40); sim.step(h); left -= h; } if (S.events.length) { const ev = S.events; S.events = []; ev.forEach(hear); }
    if (E.on) { E.t += dt; doorUp(dt); if (script && S.phase !== 'over') script(dt); else if (S.phase === 'over' && E.ready && E.inCar) { drive(dt); } else if (S.phase === 'over') kerb(dt); U.uStuff.value = Math.min(1, Math.min(1, S.made / 260) * Math.max(0, (E.t - 5) / 6)); }
    if (mode === 'table' && (S.you.at !== 'table')) { mode = 'house'; capHold = 0; cap.className = ''; $('hint').classList.remove('in'); }
    if (capHold > 0) { capHold -= dt; if (capHold <= 0) { cap.className = ''; capPrio = 0; } } if (hintLeft > 0) { hintLeft -= dt; if (hintLeft <= 0) $('hint').classList.remove('in'); }
    $('clock').firstChild.data = clockText(S.t); $('ap').textContent = ampm(S.t); document.body.classList.toggle('words', capHold > 0 || $('hint').classList.contains('in')); document.body.classList.toggle('wash', mode === 'table' || E.on && E.step < 9 && (capHold > 0 || E.ready)); U.uTime.value = clk; W.ferry.position.x = 70 - (clk * 1.2) % 160;
    const b = $('back'); if (S.phase === 'night') { const show = mode === 'table'; if (b.hidden === show) b.hidden = !show; if (show) { const n = S.agents.filter(a => a.state === 'ask').length, t = T.back(n); if (b.textContent !== t) b.textContent = t; } }
    SND.mood({ running: S.agents.filter(a => a.state === 'run').map(a => a.i), view: E.on && E.t > 7 ? 'car' : mode, dawn, asleep: S.asleep });
  }
  function render(dt) { aim(dt); people(dt); light(dt); draw(dt); beckon(); if (frame++ % 2 === 0 || dt > .06) R.shadowMap.needsUpdate = true; R.render(scene, cam); }
  let auto = true, slow = 0, ease = 0; // if a phone struggles, draw fewer pixels, then drop the tyres' shadows
  function lighten(ms) { slow += ((ms > 27 ? 1 : 0) - slow) * .02; if (slow > .7 && ease < 3) { ease++; slow = 0; if (ease < 3) R.setPixelRatio(ease === 1 ? 1.5 : 1.15), size(); else W.tyres.castShadow = false; } }
  function loop(now) { if (auto) requestAnimationFrame(loop); if (document.hidden) return; if (last && now - last < 400) lighten(now - last); const dt = last ? Math.min(.066, (now - last) / 1000) : .016; last = now; tick(dt); render(dt); }
  size(); begin(); aim(0, true); tick(.016); render(.016); document.body.classList.add('ready'); requestAnimationFrame(loop);

  // for trying it out by hand from a test: step(seconds) runs the clock without waiting, frame() draws once
  window.__test = { get sim() { return sim; }, get S() { return S; }, E, view, W, you, inez, held, THREE, cam, scene, R,
    manual(on = true) { auto = !on; if (!on) { last = 0; requestAnimationFrame(loop); } }, step(s, dt = 1 / 30, k = 0) { for (let t = 0; t < s; t += dt) { tick(dt); aim(dt); if (E.on) light(dt); if (S.phase === 'over' && !k) break; } }, frame(dt = .03) { render(dt); }, settle() { aim(0, true); for (let i = 0; i < 12; i++) light(.2); people(.03); render(.03); }, screen: (x, y, z = .3) => toScreen(new THREE.Vector3(x, y, z)), bay: i => { const m = sim.mouth(i); return toScreen(new THREE.Vector3(m.x, m.y, H.back + .08)); }, heldScreen, heldR, set shot(s) { shot = s; }, get mode() { return mode; } };
};
