// The game: building on the star chart, and flying through what you built.
(() => {
const $ = id => document.getElementById(id), canvas = $('view'), hintEl = $('hint');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (r, dt) => 1 - Math.exp(-r * dt);
let gl;
try { gl = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'}); } catch (e) { hintEl.textContent = 'This browser can’t draw 3D. Try another browser or device.'; return; }
gl.outputColorSpace = T.LinearSRGBColorSpace;
const coarse = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let ratio = Math.min(devicePixelRatio || 1, 2);

const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .2, 5000), REACH = 300, LOOP = 640, INK_U = {uInk:LIGHT.uInk, uPaper:LIGHT.uPaper, uInv:LIGHT.uInv}, space = new T.Group(), chart = new T.Group();
scene.add(space, chart);

/* ---------- paper sky, ink stars, passing specks ---------- */
const sky = new T.Mesh(new T.SphereGeometry(3500, 48, 32), sh(`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, NOISE + INK + `varying vec3 d;void main(){vec3 n=normalize(d);vec3 q=n*2.2+vec3(3.,1.,7.);float a=fb3(q+fb3(q*1.3)*1.4),t=smoothstep(.45,.74,a);
  float c=ln(n.y*9.+a*3.2,t*.5);float s=mod(floor((n.y*9.+a*3.2)*1.5),2.);vec3 p=uPaper*(1.-.05*t-.03*s*t);gl_FragColor=vec4(neg(mix(p,uInk,c*.42*smoothstep(.0,.35,t))),1.);}`, {}, {side:T.BackSide, depthWrite:false, depthTest:false}));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
const stars = (() => {
  const r = rng(5), n = 900, p = [], c = [];
  for (let i = 0; i < n; i++) { const z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z); p.push(Math.cos(a) * s * 3000, z * 3000, Math.sin(a) * s * 3000); const k = r(); c.push(k > .94 ? 15 + r() * 9 : 1.6 + r() * 2.2, k); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('b', new T.Float32BufferAttribute(c, 2));
  const m = new T.Points(g, sh(`attribute vec2 b;uniform float uR;varying float v;void main(){v=b.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=b.x*uR;}`, INK + `varying float v;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float a=v>.94?smoothstep(1.05,.9,sqrt(p.x)+sqrt(p.y)):smoothstep(1.,.6,length(p));if(a<.02)discard;gl_FragColor=vec4(neg(uInk),a*.9);}`, {uR:{value:1}}, {transparent:true, depthWrite:false, depthTest:false}));
  m.renderOrder = -9; m.frustumCulled = false; scene.add(m); return m;
})();
const dust = (() => {
  const r = rng(9), n = 200, p = [], e = []; for (let i = 0; i < n; i++) { const a = [r(), r(), r()]; p.push(...a, ...a); e.push(0, 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('e', new T.Float32BufferAttribute(e, 1));
  const m = new T.LineSegments(g, sh(`attribute float e;uniform vec3 uV;varying float a;void main(){vec3 q=(fract(position-cameraPosition/90.)-.5)*90.;a=smoothstep(45.,20.,length(q))*smoothstep(2.,8.,length(q))*(1.-e*.7);gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+q+uV*e,1.);}`, INK + `varying float a;void main(){gl_FragColor=vec4(neg(uInk),a*.7);}`, {uV:{value:V()}}, {transparent:true, depthWrite:false}));
  m.frustumCulled = false; m.visible = false; scene.add(m); return m;
})();

/* ---------- the chart you build on ---------- */
const grid = new T.Mesh(new T.PlaneGeometry(REACH * 2.1, REACH * 2.1).rotateX(-Math.PI / 2), sh(`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  INK + `varying vec2 p;float gr(float x){return 1.-smoothstep(0.,1.5,abs(fract(x-.5)-.5)/fwidth(x));}void main(){float r=length(p),a=atan(p.y,p.x)/6.2831853*16.;float k=gr(r/30.)*.5+gr(a)*.32*smoothstep(20.,60.,r);k*=1.-smoothstep(120.,${REACH}.,r);gl_FragColor=vec4(neg(uInk),k*.55);}`, {}, {transparent:true, depthWrite:false, side:T.DoubleSide}));
const SEG = 40, stems = new T.LineSegments(new T.BufferGeometry(), sh(`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, INK + `void main(){gl_FragColor=vec4(neg(uInk),.6);}`, {}, {transparent:true, depthWrite:false}));
stems.frustumCulled = false;
const halo = new T.Mesh(new T.PlaneGeometry(2, 2), sh(BILL_V, `varying vec2 vP;uniform float uTime;void main(){float r=length(vP),a=atan(vP.y,vP.x);float k=smoothstep(.022,.008,abs(r-.95))*step(.3,fract(a/6.2831853*24.+uTime*.15));gl_FragColor=vec4(.8,.22,.1,k);}`, {}, {transparent:true, depthWrite:false, depthTest:false}));
halo.renderOrder = 9; chart.add(grid, stems, halo);

/* ---------- state ---------- */
const KEY = 'impossible-universe-v1', store = {get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }, set(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }};
let U = {sky:0, worlds:[]}, live = new Map(), past = [], sel = null, arm = null, mode = 'build', muted = false;
const A1 = ['Ama','Bel','Cor','Dru','Eno','Fia','Gal','Hux','Ivo','Jun','Kes','Lum','Mar','Nim','Oro','Pell','Quo','Rho','Sol','Tam','Umi','Vex','Wyn','Zel'], A2 = ['bara','dine','fax','gora','lia','mir','nova','pax','rune','ssa','tide','thea','vane','wick','zar','dell'];
const newName = () => { const t = new Set(U.worlds.map(w => w.name)); let n; do n = A1[Math.random() * A1.length | 0] + A2[Math.random() * A2.length | 0]; while (t.has(n)); return n; };
const desc = (t, x = 0, y = 0, z = 0, o = {}) => ({id:Math.random().toString(36).slice(2, 9), t, x, y, z, r:KINDS[t].r, seed:1 + Math.random() * 1e6 | 0, pal:KINDS[t].pal, ring:false, moons:0, name:newName(), ...o});
const starter = () => ({sky:0, worlds:[
  ['klein', 0, 6, 44, {name:'Outenside', seed:31}], ['tri', 74, 10, -26, {name:'Trinever', seed:7}], ['sun', -6, 34, -74, {name:'Solrune', seed:3}], ['mobius', -72, 0, 16, {name:'Onefold', seed:12}],
  ['infinity', 62, -14, 84, {name:'Evermore', seed:21}], ['stairs', -50, 26, -120, {name:'Upwick', seed:9}], ['gyroid', -84, -10, 112, {name:'Mazelia', seed:4}], ['rooms', 34, -8, 158, {name:'Tumblehall', seed:15}], ['zoom', 120, 24, 40, {name:'Smallgate', seed:8}],
  ['hole', 140, 20, -92, {name:'Gulp', seed:5}], ['tesser', -150, 20, -40, {name:'Fourfax', seed:2, moons:1}]
].map(([t, x, y, z, o]) => ({id:o.name, t, x, y, z, r:KINDS[t].r, seed:o.seed, pal:KINDS[t].pal, ring:false, moons:o.moons || 0, name:o.name}))});
const clean = s => s && Array.isArray(s.worlds) ? {sky:clamp(s.sky | 0, 0, SKIES.length - 1), worlds:s.worlds.filter(w => w && Object.hasOwn(KINDS, w.t) && [w.x, w.y, w.z, w.r, w.seed].every(Number.isFinite)).slice(0, 60).map(w => ({id:String(w.id), t:w.t, x:w.x, y:w.y, z:w.z, r:clamp(w.r, 10, 60), seed:w.seed, pal:w.pal | 0, ring:!!w.ring, moons:clamp(w.moons | 0, 0, 3), name:String(w.name || '').slice(0, 22)}))} : null;

const look = d => [d.t, d.seed, d.pal, d.ring, d.moons].join();
function sync() { // make the scene match the list of worlds, rebuilding only what looks different
  const keep = new Set();
  for (const d of U.worlds) {
    keep.add(d.id); let w = live.get(d.id);
    if (!w || w.look !== look(d)) { const old = w; w = makeWorld(d); w.look = look(d); space.add(w.group); live.set(d.id, w); if (old) old.dispose(); addOrbs(w); }
    w.d = d; w.place();
  }
  for (const [id, w] of live) if (!keep.has(id)) { w.dispose(); live.delete(id); }
  if (sel && !live.has(sel)) sel = null;
  suns(); drawStems();
}
function suns() {
  const s = [...live.values()].filter(w => w.d.t === 'sun').sort((a, b) => b.d.r - a.d.r).slice(0, 4);
  for (let i = 0; i < 4; i++) { const w = s[i], c = LIGHT.uSunC.value[i]; if (w) { LIGHT.uSunP.value[i].copy(w.group.position); c.setScalar(.6 + w.d.r / 40); } else c.set(0, 0, 0); }
}
function drawStems() {
  const p = [];
  for (const d of U.worlds) { p.push(d.x, d.y, d.z, d.x, 0, d.z); const r = d.r * .55; for (let i = 0; i < SEG; i++) for (const k of [i, i + 1]) p.push(d.x + Math.cos(k / SEG * 6.2832) * r, 0, d.z + Math.sin(k / SEG * 6.2832) * r); }
  stems.geometry.dispose(); stems.geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3));
}
const remember = () => { past.push(JSON.stringify(U)); if (past.length > 60) past.shift(); $('undo').disabled = false; };
let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => store.set(U), 250); };
let flip = false; const setSky = () => { LIGHT.uPaper.value.set(SKIES[U.sky][0]); LIGHT.uInk.value.set(SKIES[U.sky][1]); };
function change(fn) { remember(); fn(); sync(); save(); panel(); }
let hintT; const hint = (t, ms) => { hintEl.textContent = t; clearTimeout(hintT); if (ms) hintT = setTimeout(() => hintEl.textContent = '', ms); };

/* ---------- building: camera, taps and drags ---------- */
const view = {t:V(-4, 0, 4), yaw:.35, pitch:.62, dist:250, off:0}, now = {t:V(-4, 0, 4), yaw:.05, pitch:.5, dist:420, off:0};
let W = 1, H = 1;
function size() { W = innerWidth; H = innerHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); stars.material.uniforms.uR.value = ratio; LIGHT.uGap.value = 4.6 * ratio; }
addEventListener('resize', size);
const ray = new T.Raycaster(), ptr = new T.Vector2();
const aim = e => { ptr.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(ptr, cam); return ray.ray; };
const onPlane = (r, y) => { const o = V(); return r.intersectPlane(new T.Plane(V(0, 1, 0), -y), o); };
function pick(r) { let best = null, bd = 1e9; for (const d of U.worlds) { const c = V(d.x, d.y, d.z), t = c.clone().sub(r.origin).dot(r.direction), m = r.distanceToPoint(c), pad = Math.max(d.r, t * .035); if (t > 0 && m < pad && t - d.r < bd) { bd = t - d.r; best = d; } } return best; }
function free(d) { for (let n = 0; n < 40; n++) { let moved = false; for (const o of U.worlds) { if (o === d) continue; const q = V(d.x - o.x, d.y - o.y, d.z - o.z), need = (d.r + o.r) * 1.25 + 4, l = q.length(); if (l < need) { if (l < .1) q.set(1, 0, 0); q.y = 0; q.normalize().multiplyScalar(need - l + 1); d.x += q.x; d.z += q.z; moved = true; } } if (!moved) break; } const l = Math.hypot(d.x, d.z); if (l > REACH) { d.x *= REACH / l; d.z *= REACH / l; } }

const down = new Map(); let g0 = null, dragW = null, moved = 0, stick = null;
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture?.(e.pointerId); $('menu').hidden = true; $('more').setAttribute('aria-expanded', false);
  document.activeElement?.blur?.();
  if (mode === 'fly') { if (!stick) { stick = {id:e.pointerId, x:e.clientX, y:e.clientY, dx:0, dy:0}; const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; } return; }
  down.set(e.pointerId, {x:e.clientX, y:e.clientY}); g0 = null;
  if (down.size === 1) { moved = 0; dragW = null; const d = pick(aim(e)); if (d && d.id === sel && !arm) { const p = onPlane(aim(e), d.y); if (p) dragW = {d, ox:d.x - p.x, oz:d.z - p.z, saved:false}; } } else { moved = 99; dragW = null; }
});
canvas.addEventListener('pointermove', e => {
  if (mode === 'fly') { if (stick && stick.id === e.pointerId) { let x = (e.clientX - stick.x) / 52, y = (e.clientY - stick.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.dx = x; stick.dy = y; if (l > .25) auto = autoId = null; $('stick').firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; } return; }
  const p = down.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (down.size === 1) {
    moved += Math.abs(dx) + Math.abs(dy); if (moved < 8) return;
    if (dragW) { const q = onPlane(aim(e), dragW.d.y); if (!dragW.saved) { remember(); dragW.saved = true; } if (q) { let x = q.x + dragW.ox, z = q.z + dragW.oz; const l = Math.hypot(x, z), k = l > REACH ? REACH / l : 1; dragW.d.x = x * k; dragW.d.z = z * k; live.get(dragW.d.id).place(); suns(); drawStems(); } }
    else if (e.shiftKey || e.buttons & 2) pan(dx, dy); else { view.yaw -= dx * .006; view.pitch = clamp(view.pitch + dy * .005, -.5, 1.5); }
  } else if (down.size === 2) {
    const [a, b] = [...down.values()], s = {d:Math.hypot(a.x - b.x, a.y - b.y), x:(a.x + b.x) / 2, y:(a.y + b.y) / 2, a:Math.atan2(b.y - a.y, b.x - a.x)};
    if (g0) { view.dist = clamp(view.dist * g0.d / Math.max(s.d, 1), 25, 700); pan(s.x - g0.x, s.y - g0.y); let t = s.a - g0.a; t = Math.atan2(Math.sin(t), Math.cos(t)); view.yaw -= t; } g0 = s;
  }
});
function pan(dx, dy) { const k = view.dist / H * 1.1, c = Math.cos(view.yaw), s = Math.sin(view.yaw); view.t.x -= (dx * c + dy * s) * k; view.t.z -= (-dx * s + dy * c) * k; const l = Math.hypot(view.t.x, view.t.z); if (l > REACH) { view.t.x *= REACH / l; view.t.z *= REACH / l; } }
const up = e => {
  if (stick && stick.id === e.pointerId) { stick = null; $('stick').hidden = true; }
  const had = down.delete(e.pointerId); g0 = null; if (mode !== 'build' || !had) return;
  if (dragW?.saved) { free(dragW.d); sync(); save(); dragW = null; return; } dragW = null;
  if (e.type === 'pointerup' && moved < 8 && !down.size) tap(aim(e));
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'build') view.dist = clamp(view.dist * Math.exp(e.deltaY * .0012), 25, 700); }, {passive:false});

function tap(r) {
  const hit = pick(r);
  if (arm && !hit) {
    const p = onPlane(r, 0) || view.t.clone(); if (Math.hypot(p.x, p.z) > REACH * 1.6) p.copy(view.t);
    if (U.worlds.length >= 40) { hint('That’s 40 worlds, the most this universe can hold.', 3500); return; }
    const d = desc(arm, p.x, 0, p.z); arm = null;
    change(() => { free(d); U.worlds.push(d); sel = d.id; }); blip(330, 1); live.get(d.id).born = 0; hint('Drag it to move it. Change it below.', 4000); return;
  }
  arm = null; sel = hit ? hit.id : null; if (hit) { blip(260, .5); view.t.set(hit.x, hit.y * .6, hit.z); view.dist = clamp(view.dist, hit.r * 4, Math.max(hit.r * 9, 130)); }
  hint(''); panel();
}

/* ---------- building: the panels ---------- */
const tray = $('tray'), kinds = Object.keys(KINDS);
for (const t of kinds) { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 152; b.dataset.t = t; b.setAttribute('aria-pressed', false); b.append(c, KINDS[t].label); b.onclick = () => { arm = arm === t ? null : t; hint(arm ? `Tap anywhere in space to place it.` : ''); panel(); }; tray.append(b); }
const cur = () => U.worlds.find(d => d.id === sel);
function panel() {
  const d = cur(); $('tray').hidden = !!d; $('edit').hidden = !d; $('undo').disabled = !past.length;
  tray.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === arm));
  if (d) {
    const K = KINDS[d.t]; if (document.activeElement !== $('name')) $('name').value = d.name; $('size').value = d.r; $('high').value = d.y;
    $('cols').innerHTML = K.pals.map((p, i) => `<button aria-label="Colours ${i + 1}" aria-pressed="${d.pal === i}" data-i="${i}"><i style="background:conic-gradient(${p[0]} 0 33.3%,${p[1]} 0 66.6%,${p[2]} 0)"></i></button>`).join('');
    $('ring').hidden = d.t === 'hole'; $('ring').setAttribute('aria-pressed', d.ring); $('moon').textContent = 'Moons ' + d.moons;
  }
  view.off = $('dock').offsetHeight / 2; $('fly').disabled = false;
}
$('cols').onclick = e => { const b = e.target.closest('button'); if (b) change(() => cur().pal = +b.dataset.i); };
$('ring').onclick = () => change(() => cur().ring = !cur().ring);
$('moon').onclick = () => change(() => cur().moons = (cur().moons + 1) % 4);
$('shuffle').onclick = () => change(() => cur().seed = 1 + Math.random() * 1e6 | 0);
$('copy').onclick = () => { if (U.worlds.length >= 40) return hint('That’s 40 worlds, the most this universe can hold.', 3500); change(() => { const c = cur(), d = {...c, id:Math.random().toString(36).slice(2, 9), name:newName(), x:c.x + c.r * 2.6}; free(d); U.worlds.push(d); sel = d.id; view.t.set(d.x, d.y * .6, d.z); }); };
const remove = () => { change(() => { U.worlds = U.worlds.filter(d => d.id !== sel); sel = null; }); hint('Removed. Undo brings it back.', 3000); };
$('del').onclick = remove; $('done').onclick = () => { sel = null; panel(); };
$('here').onclick = () => fly(sel);
let sliding = false;
for (const [id, k] of [['size', 'r'], ['high', 'y']]) { const s = $(id); s.oninput = () => { const d = cur(); if (!d) return; if (!sliding) { remember(); sliding = true; } d[k] = +s.value; live.get(d.id).place(); suns(); drawStems(); }; s.onchange = () => { sliding = false; const d = cur(); if (d && k === 'r') { free(d); sync(); } save(); panel(); }; }
$('name').onfocus = () => remember(); $('name').oninput = () => { const d = cur(); if (d) { d.name = $('name').value; save(); } }; $('name').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
const undo = () => { if (!past.length) return; U = JSON.parse(past.pop()); const s = sel; sync(); if (!U.worlds.some(d => d.id === s)) sel = null; setSky(); save(); panel(); };
$('undo').onclick = undo;
const menu = o => { $('menu').hidden = !o; $('more').setAttribute('aria-expanded', o); };
$('more').onclick = () => menu($('menu').hidden);
$('empty').onclick = () => { menu(false); change(() => { U.worlds = []; sel = null; }); hint('Empty space. Pick a world below to begin.', 5000); };
$('sky').onclick = () => { change(() => U.sky = (U.sky + 1) % SKIES.length); setSky(); };
$('mute').onclick = () => { muted = !muted; $('mute').textContent = 'Sound: ' + (muted ? 'off' : 'on'); if (snd) snd.out.gain.value = muted ? 0 : .5; };
$('surprise').onclick = () => { menu(false); change(() => {
  U.worlds = []; sel = null; U.sky = Math.random() * SKIES.length | 0; const bag = kinds.filter(k => k !== 'sun').sort(() => Math.random() - .5).slice(0, 9); bag.unshift('sun');
  bag.forEach((t, i) => { const a = i * 2.4 + Math.random(), R = i ? 60 + i * 17 : 0, d = desc(t, Math.cos(a) * R, i ? (Math.random() - .5) * 60 : 12, Math.sin(a) * R, {pal:Math.random() * 4 | 0}); d.r *= .9 + Math.random() * .35; d.moons = t !== 'hole' && t !== 'sun' && Math.random() < .3 ? 1 : 0; free(d); U.worlds.push(d); });
  }); setSky(); view.t.set(0, 0, 0); view.dist = 290; view.yaw += 1; };

/* ---------- pictures of each design for the tray ---------- */
let shots = 0;
function shoot() {
  const t = kinds[shots++]; if (!t) return; const cv = tray.children[shots - 1].firstChild, N = 152;
  const w = makeWorld({t, x:0, y:0, z:0, r:1, seed:{klein:31, mobius:12}[t] || 7, pal:KINDS[t].pal, ring:false, moons:0}), s = new T.Scene(); s.add(w.group);
  const c = new T.PerspectiveCamera(30, 1, .1, 20), z = {hole:4.6, infinity:4.4, sun:5.4, klein:4.7, star:4.4, sponge:5}[t] || 4.4; c.position.set(0, z * (t === 'mobius' || t === 'knot' ? .55 : .36), z * .92); c.lookAt(0, 0, 0); c.updateMatrixWorld(); if (w.trick) trick(w, c, 1);
  const rt = new T.WebGLRenderTarget(N, N, {samples:4}), L = LIGHT, keep = [L.uSunC.value, L.uInv.value, L.uSee.value, L.uGap.value, L.uPaper.value, L.uInk.value]; L.uSunC.value = [V(), V(), V(), V()]; L.uInv.value = 0; L.uSee.value = 0; L.uGap.value = 4; L.uPaper.value = col(SKIES[0][0]); L.uInk.value = col(SKIES[0][1]);
  gl.setRenderTarget(rt); gl.setClearColor(0xe6e3d6, 1); gl.clear(); gl.render(s, c); const b = new Uint8Array(N * N * 4); gl.readRenderTargetPixels(rt, 0, 0, N, N, b); gl.setRenderTarget(null);
  [L.uSunC.value, L.uInv.value, L.uSee.value, L.uGap.value, L.uPaper.value, L.uInk.value] = keep; rt.dispose(); w.dispose();
  const im = new ImageData(N, N); for (let y = 0; y < N; y++) im.data.set(b.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; cv.getContext('2d').putImageData(im, 0, 0);
}

/* ---------- stardust, strung along the way through each world ---------- */
const ORBS = 14, orbMat = sh(`attribute float on;varying float a;uniform float uR;uniform float uTimeV;void main(){a=on;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=on*uR*clamp(900./-m.z,5.,46.)*(1.+.12*sin(uTimeV*4.+position.x*9.));}`, `varying float a;void main(){if(a<.5)discard;vec2 p=abs(gl_PointCoord-.5)*2.;float s=pow(p.x,.62)+pow(p.y,.62);if(s>1.)discard;gl_FragColor=vec4(s>.72?vec3(.1,.09,.1):vec3(.95,.68,.16),1.);}`, {uR:stars.material.uniforms.uR, uTimeV:LIGHT.uTime}, {});
function addOrbs(w) {
  if (!w.path) return; const p = [], on = []; for (let i = 0; i < ORBS; i++) { p.push(...w.path[Math.floor((i + .5) / ORBS * w.path.length)].toArray()); on.push(1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('on', new T.Float32BufferAttribute(on, 1));
  w.orbs = new T.Points(g, orbMat.clone()); w.orbs.material.uniforms = orbMat.uniforms; w.orbs.visible = mode === 'fly'; w.orbs.frustumCulled = false; w.orbs.renderOrder = 3; w.frame.add(w.orbs);
}

let shipK = 1, wantK = 1;
/* ---------- the ship ---------- */
const ship = {p:V(), q:new T.Quaternion(), v:0, sx:0, sy:0, bank:0, g:new T.Group()}, fwd = V(), upv = V();
{
  const lathe = (pts, c, gl0) => paint(new T.LatheGeometry(pts.map(a => new T.Vector2(...a)), 20).rotateX(-Math.PI / 2), c, gl0);
  const wing = (pts, th, c, f) => { const s = new T.Shape(pts.map(a => new T.Vector2(...a))); const g = new T.ExtrudeGeometry(s, {depth:th, bevelEnabled:false}).translate(0, 0, -th / 2).rotateX(Math.PI / 2); if (f) f(g); return paint(flat(g), c); };
  const L = [[0,.05],[.32,-.02],[1.25,.62],[1.25,.98],[.3,.72]], S2 = [[.86,.36],[1.25,.62],[1.25,.98],[.86,.87]], m = a => a.map(([x, y]) => [-x, y]);
  const g = merge([lathe([[.001,1.35],[.05,1.28],[.14,1],[.2,.72]], '#b83f2a'), lathe([[.2,.72],[.27,.3],[.29,0]], '#f4efe1'), lathe([[.29,0],[.295,-.14]], '#2b2a2c'), lathe([[.295,-.14],[.27,-.5],[.2,-.78]], '#f4efe1'), lathe([[.2,-.78],[.24,-.95],[.17,-.93],[.12,-.8]], '#77736a'),
    lathe([[.17,-.9],[.001,-.86]], '#ffd9a0', 1), paint(new T.SphereGeometry(.17, 16, 12).scale(.85, .75, 2).translate(0, .19, -.32), '#2b2a2c'), wing(L, .06, '#f4efe1'), wing(m(L), .06, '#f4efe1'), wing(S2, .075, '#b83f2a'), wing(m(S2), .075, '#b83f2a'),
    wing([[0,.35],[.62,.8],[.62,1.02],[0,.8]], .05, '#2b2a2c', q => q.rotateZ(Math.PI / 2)), ...[-1, 1].map(s => paint(new T.CylinderGeometry(.06, .07, .8, 10).rotateX(Math.PI / 2).translate(s * 1.27, 0, .75), '#77736a')), ...[-1, 1].map(s => paint(new T.SphereGeometry(.055, 8, 6).translate(s * 1.27, 0, 1.15), '#ffc58a', 1))]);
  ship.body = new T.Group(); ship.body.add(new T.Mesh(g, inkMat(BOXH.replace('*6.', '*7.') + `edge=smoothstep(.12,.05,abs(dot(N,E)));`)));
  ship.fire = new T.Mesh(new T.ConeGeometry(.16, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), sh(`varying float z;void main(){z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, INK + `varying float z;void main(){gl_FragColor=vec4(neg(mix(vec3(.96,.75,.25),vec3(.72,.25,.16),step(.35,z))),1.);}`, {}, {side:T.DoubleSide}));
  ship.fire.position.z = .9; ship.body.add(ship.fire); ship.g.add(ship.body); ship.g.visible = false; scene.add(ship.g);
}
const TR = 46, trails = [-1, 1].map(s => { const g = new T.BufferGeometry(), a = new Float32Array(TR * 6), k = new Float32Array(TR * 2), ix = []; for (let i = 0; i < TR; i++) { k[i * 2] = k[i * 2 + 1] = 1 - i / (TR - 1); if (i < TR - 1) ix.push(i*2, i*2+1, i*2+2, i*2+1, i*2+3, i*2+2); } g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('k', new T.BufferAttribute(k, 1)); g.setIndex(ix); const m = new T.Mesh(g, sh(`attribute float k;varying float a;void main(){a=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, INK + `varying float a;void main(){gl_FragColor=vec4(neg(uInk),a*a*.8);}`, {}, {side:T.DoubleSide, transparent:true, depthWrite:false})); m.frustumCulled = false; m.visible = false; scene.add(m); return {m, a, s, t:0}; });
function trail(reset) { for (const t of trails) { const c = V(t.s * 1.27 * shipK, 0, 1.1 * shipK).applyQuaternion(ship.body.getWorldQuaternion(new T.Quaternion())).add(ship.p), n = V(0, .045 * shipK, 0).applyQuaternion(ship.q), a = t.a; if (reset) for (let i = 0; i < TR; i++) a.set([c.x, c.y, c.z, c.x, c.y, c.z], i * 6); else a.copyWithin(6, 0, (TR - 1) * 6); a.set([c.x + n.x, c.y + n.y, c.z + n.z, c.x - n.x, c.y - n.y, c.z - n.z], 0); t.m.geometry.attributes.position.needsUpdate = true; } }

/* ---------- flying ---------- */
let tip = 0, auto = null, autoI = -1, autoId = null, visited = new Set(), dustGot = 0, dustAll = 0, boost = false, brake = false, warpT = 0, gateT = 0, flyT = 0, nearNow = null, noteT = 0, looped = false; const keys = new Set(), camQ = new T.Quaternion(), camP = V(), prev = V();
const pos = d => live.get(d.id)?.group.position || V(d.x, d.y, d.z);
// Space joins up with itself: each world is drawn at whichever of its repeats is nearest to you.
function wrap() { for (const w of live.values()) { const g = w.group.position; for (const a of ['x', 'y', 'z']) g[a] = w.d[a] + LOOP * Math.round((ship.p[a] - w.d[a]) / LOOP); } suns(); }
function fly(id) {
  if (mode === 'fly' || !U.worlds.length) { if (!U.worlds.length) hint('Place a world first, then fly to it.', 3500); return; }
  mode = 'fly'; hintEl.className = 'low'; arm = null; menu(false); $('top').hidden = $('dock').hidden = true; $('hud').hidden = false; chart.visible = false; LIGHT.uSee.value = 1;
  visited = new Set(); dustGot = 0; dustAll = 0; for (const w of live.values()) if (w.orbs) { w.orbs.visible = true; const o = w.orbs.geometry.attributes.on; o.array.fill(1); o.needsUpdate = true; dustAll += ORBS; }
  const d = U.worlds.find(x => x.id === id) || cur() || nearestTo(cam.position), c = V(d.x, d.y, d.z), away = cam.position.clone().sub(c).setY(0).normalize(); if (away.lengthSq() < .1) away.set(0, 0, 1);
  ship.p.copy(c).addScaledVector(away, d.r * 2.6 + 22).add(V(0, d.r * .35, 0)); for (const o of U.worlds) if (o !== d) { const q = ship.p.clone().sub(V(o.x, o.y, o.z)), l = q.length(); if (l < o.r * 1.5) ship.p.addScaledVector(q.normalize(), o.r * 1.5 - l); }
  ship.q.setFromRotationMatrix(new T.Matrix4().lookAt(ship.p, c, V(0, 1, 0))); ship.v = 18; ship.sx = ship.sy = 0; flyT = 0; auto = autoId = null; nearNow = null; warpT = gateT = 0; shipK = wantK = 1; flip = false; prev.copy(ship.p);
  camQ.copy(cam.quaternion); camP.copy(cam.position); ship.g.visible = dust.visible = true; trails.forEach(t => t.m.visible = true); trail(true);
  hint(coarse ? 'Drag to steer. Tap a name to be taken through it.' : 'Drag or use the arrow keys to steer. Click a name to be taken through it.', 7000); labels(); score(); audio();
}
function land() {
  mode = 'build'; hintEl.className = ''; $('top').hidden = $('dock').hidden = false; $('hud').hidden = true; chart.visible = true; ship.g.visible = dust.visible = false; trails.forEach(t => t.m.visible = false); boost = brake = false; stick = null; $('stick').hidden = true; keys.clear(); flip = false;
  for (const w of live.values()) { if (w.orbs) w.orbs.visible = false; w.place(); } suns(); for (const a of ['x', 'y', 'z']) ship.p[a] -= LOOP * Math.round(ship.p[a] / LOOP); now.t.copy(ship.p); now.dist = 20; now.yaw = view.yaw; hint(''); engine(0, 0); panel();
}
$('fly').onclick = () => fly(); $('back').onclick = land;
const nearestTo = p => U.worlds.reduce((b, d) => { const l = p.distanceTo(pos(d)) - d.r; return !b || l < b.l ? {l, d} : b; }, null)?.d;
$('next').onclick = () => { const list = U.worlds.filter(d => !visited.has(d.id) && d.id !== auto), b = (list.length ? list : U.worlds.filter(d => d.id !== auto && d.id !== nearNow)).sort((a, c) => ship.p.distanceTo(pos(a)) - ship.p.distanceTo(pos(c))); if (b[0]) { auto = b[0].id; blip(392, .6); } };
const hold = (el, f) => { const on = e => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); el.classList.add('on'); f(true); }, off = () => { el.classList.remove('on'); f(false); }; el.addEventListener('pointerdown', on); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, off); };
hold($('boost'), v => boost = v); hold($('brake'), v => brake = v);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase();
  if (mode === 'fly') { keys.add(k); if (k === 'escape') land(); if (k === 'n') $('next').click(); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); return; }
  if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); undo(); } else if ((k === 'delete' || k === 'backspace') && sel) remove(); else if (k === 'escape') { arm = sel = null; menu(false); hint(''); panel(); }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); boost = brake = false; });

const lab = new Map();
function labels() { $('labels').textContent = ''; lab.clear(); for (const d of U.worlds) { const b = document.createElement('button'); b.className = 'lab'; b.append(d.name || KINDS[d.t].label, document.createElement('span')); b.onclick = () => { auto = d.id; blip(392, .6); }; $('labels').append(b); lab.set(d.id, b); } }
function score() { const s = $('score'); s.textContent = ''; const b = document.createElement('b'); b.textContent = `${visited.size} of ${U.worlds.length} worlds`; s.append(b, `${dustGot} of ${dustAll} stardust`); }
const tmp = V(), qa = new T.Quaternion(), qi = new T.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const unit = v => { const l = v.length(); return l > 1e-6 ? v.divideScalar(l) : v; };
function surface(w, p) { // distance to a world's nearest wall, and which way is away from it
  const l = w.frame.worldToLocal(p.clone()), e = .006, a = w.sdf(l), n = unit(V(w.sdf(l.clone().add(V(e, 0, 0))) - a, w.sdf(l.clone().add(V(0, e, 0))) - a, w.sdf(l.clone().add(V(0, 0, e))) - a));
  return {d:a * w.d.r, n:n.applyQuaternion(w.frame.getWorldQuaternion(new T.Quaternion()))};
}
function course(w) { // follow the thread through a world, keeping a little ahead of the ship
  const c = w.group.position, r = w.d.r, out = c.clone().sub(ship.p); if (!w.path) return unit(out);
  const P = w.path, n = P.length, at = i => w.frame.localToWorld(tmp.copy(P[i % n])), dist = out.length();
  if (autoId !== w.d.id) { autoId = w.d.id; autoI = -1; }
  if (autoI < 0 || (dist > r * 2.6 && w.d.t !== 'klein')) { if (autoI < 0 && dist < r * 2 || w.K.hug) { let b = 1e9; for (let i = 0; i < n; i += 2) { const l = at(i).distanceTo(ship.p); if (l < b) { b = l; autoI = i; } } } else autoI = 0; }
  const look = clamp(ship.v * .3, r * .1, r * .42); for (let k = 0; k < n && at(autoI).distanceTo(ship.p) < look; k++) autoI = (autoI + 1) % n;
  const D = at(autoI).clone().sub(ship.p), L = D.length(); D.divideScalar(L || 1); const t = out.dot(D);
  if (dist > r * 1.5 && t > 0 && t < L) { const side = out.clone().addScaledVector(D, -t), m = side.length(), want = r * 1.35; if (m < want) { if (m < .5) side.set(0, -1, 0); D.addScaledVector(unit(side), -(want - m) / Math.max(t, r * .6)); } }
  return unit(D);
}
function gate(w) { // the places where something odd happens to you
  const G = w.gate; if (!G || gateT > 0) return; const a = w.frame.worldToLocal(prev.clone()).sub(G.p), b = w.frame.worldToLocal(ship.p.clone()).sub(G.p), x = a.dot(G.n), y = b.dot(G.n); if (x * y > 0 || x === y) return;
  if (a.lerp(b, x / (x - y)).length() > G.R) return; gateT = 1.2;
  if (G.does === 'flip') { flip = !flip; hint(flip ? 'The outside is now the inside. Everything has turned negative.' : 'Right way out again.', 4500); blip(196, 1); blip(277, .9, .12); blip(370, .8, .24); }
  else { wantK = wantK < 1 ? 1 : .38; hint(wantK < 1 ? 'You shrank. Every world is now huge.' : 'Back to your usual size.', 4000); [0, 1, 2, 3].forEach(i => blip(wantK < 1 ? 660 + i * 160 : 880 - i * 160, .5, i * .07)); }
}
function flight(dt) {
  flyT += dt; wrap(); space.updateMatrixWorld(); prev.copy(ship.p); let ix = 0, iy = 0;
  if (stick) { ix = stick.dx; iy = -stick.dy; }
  const K = (...a) => a.some(k => keys.has(k)); if (K('arrowleft', 'a')) ix = -1; if (K('arrowright', 'd')) ix = 1; if (K('arrowup', 'w')) iy = 1; if (K('arrowdown', 's')) iy = -1; if (keys.size && (ix || iy)) auto = autoId = null;
  shipK += (wantK - shipK) * ease(2.2, dt); const kv = Math.pow(shipK, .75), steering = Math.hypot(ix, iy) > .08; let goal = (boost || K(' ')) ? 100 : (brake || K('shift')) ? 6 : 22;
  let W0 = null, sd = 1e9; for (const w of live.values()) { const l = ship.p.distanceTo(w.group.position) - w.d.r; if (l < sd) { sd = l; W0 = w; } }
  const a = auto && live.get(auto); let turn = 1.45;
  if (a) { const D = course(a), l = D.clone().applyQuaternion(qi.copy(ship.q).invert()), far = ship.p.distanceTo(a.group.position) - a.d.r * 1.8, pace = a.K.pace * Math.sqrt(a.d.r / a.K.r); ix = clamp(l.x * 3.2, -1, 1); iy = clamp(l.y * 3.2, -1, 1); if (l.z > 0 && Math.abs(l.x) + Math.abs(l.y) < 1) ix = l.x < 0 ? -1 : 1; if (!brake) goal = clamp(far * 1.1, pace, 120) * (l.z > -.5 ? .6 : 1); if (sd < 12 && W0 !== a) goal = Math.min(goal, 45); turn = 2.6; }
  ship.sx += (ix - ship.sx) * ease(a ? 10 : 6, dt); ship.sy += (iy - ship.sy) * ease(a ? 10 : 6, dt); ship.v += (goal * kv - ship.v) * ease(goal * kv > ship.v ? 1.8 : 2.8, dt);
  ship.q.multiply(qa.setFromAxisAngle(Y, -ship.sx * turn * dt)).multiply(qa.setFromAxisAngle(X, ship.sy * turn * .95 * dt)).normalize();
  fwd.set(0, 0, -1).applyQuaternion(ship.q);
  let up = Y.clone(), S = null, lean = 0, inside = false;
  if (W0) {
    S = surface(W0, ship.p); const r = W0.d.r, hug = W0.K.hug, close = 1 - clamp(S.d / (r * 1.1), 0, 1); inside = !hug && sd < r * .05;
    if (!W0.path) { const q = W0.group.position.clone().sub(ship.p), l = q.length(); if (l < r * 2.6) ship.p.addScaledVector(q.normalize(), dt * 16 * (1 - l / (r * 2.6))); if (l < r * .42 && warpT <= 0) warp(W0); }
    else {
      const floor = Math.min(hug ? 2.2 : 1.35, r * .1) * shipK, f = fwd.dot(S.n), h = 1 - clamp((S.d - floor) / (r * .28), 0, 1);
      if (hug) { lean = clamp(close * 1.7, 0, 1); up.lerp(S.n, clamp(close * 2.4, 0, 1)).normalize(); if (!a && !steering && h > 0 && Math.abs(f) < .4) turnTo(fwd.clone().addScaledVector(S.n, -f).normalize(), h * 2.2 * dt); }
      if (S.d < floor + 1.2 * shipK && f < 0) turnTo(fwd.clone().addScaledVector(S.n, -f * 1.05).normalize(), clamp((a ? 5 : 12) * dt, 0, 1));
      if (S.d < floor) ship.p.addScaledVector(S.n, Math.min(floor - S.d, 1.2));
    }
  }
  fwd.set(0, 0, -1).applyQuaternion(ship.q); ship.p.addScaledVector(fwd, ship.v * dt);
  if (S && W0.path) for (let i = 0; i < 4; i++) { const c = surface(W0, ship.p), m = Math.min(1, W0.d.r * .05) * shipK; if (c.d >= m) break; ship.p.addScaledVector(c.n, m - c.d + .05); }
  if (S && W0.path && S.d > 0 && surface(W0, ship.p).d < 0) { ship.p.copy(prev).addScaledVector(S.n, .15 * shipK); ship.v *= .3; } // a hard bump: back off
  // near the curious worlds there is no "up", so the ship keeps whichever way it was
  const level = inside ? 0 : 1; if (level && Math.abs(fwd.dot(up)) < .94) { const l = up.clone().applyQuaternion(qi.copy(ship.q).invert()); ship.q.multiply(qa.setFromAxisAngle(Z, Math.atan2(-l.x, l.y) * ease(1.1 + lean * 2.6, dt))); }
  warpT -= dt; gateT -= dt; if (W0) gate(W0);
  if (!looped && Math.max(...['x', 'y', 'z'].map(a => Math.abs(ship.p[a]))) > LOOP * .5) { looped = true; hint('You flew out of one side of the universe and in at the other.', 5000); }
  ship.bank += (-ship.sx * .75 - ship.bank) * ease(5, dt); ship.g.position.copy(ship.p); ship.g.quaternion.copy(ship.q); ship.g.scale.setScalar(shipK); ship.body.rotation.set(ship.sy * .22, -ship.sx * .12, ship.bank); ship.g.updateMatrixWorld(true);
  ship.fire.scale.set(1, 1, .5 + ship.v / 45 + Math.random() * .2);
  for (const w of live.values()) {
    const d = w.d, l = ship.p.distanceTo(w.group.position); if (l < d.r * 1.7 + 3 && !visited.has(d.id)) { visited.add(d.id); lab.get(d.id)?.classList.add('got'); score(); [0, 1, 2].forEach(i => blip([392, 466, 622][i], .7, i * .11)); if (visited.size === U.worlds.length && U.worlds.length > 1) hint('You’ve visited every world in your universe.', 5000); }
    if (w.orbs && l < d.r * 2.2 + 8) { const o = w.orbs.geometry.attributes, reach = 2.6 + d.r * .05; for (let i = 0; i < ORBS; i++) if (o.on.array[i] && w.orbs.localToWorld(tmp.fromBufferAttribute(o.position, i)).distanceTo(ship.p) < reach) { o.on.array[i] = 0; o.on.needsUpdate = true; dustGot++; blip([523, 587, 659, 740, 831, 932][noteT++ % 6], .55); score(); if (!o.on.array.includes(1)) hint(`All the stardust at ${d.name || KINDS[d.t].label}.`, 2600); } }
  }
  const nn = W0 && sd < W0.d.r * .8 ? W0.d.id : null; if (nn !== nearNow) { nearNow = nn; const e = $('near'); if (nn) { e.textContent = ''; const b = document.createElement('b'); b.textContent = W0.d.name || KINDS[W0.d.t].label; e.append(b, W0.d.name ? KINDS[W0.d.t].label : ''); e.style.opacity = 1; } else e.style.opacity = 0; }
  trail(); $('speed').textContent = auto && live.get(auto) ? 'On course for ' + (live.get(auto).d.name || KINDS[live.get(auto).d.t].label) : '';
  engine(ship.v, 1);
  // camera behind the ship, closer in when there are walls about
  camQ.slerp(ship.q, ease(flyT < 2 ? 2.6 : inside ? 6.5 : 4.6, dt)); tip += (lean * .5 * (1 - .6 * Math.abs(fwd.dot(up))) - tip) * ease(1.8, dt); tight += ((inside ? .72 : 1) - tight) * ease(2, dt);
  const tall = H > W, b = calm ? 0 : clamp((ship.v - 30) / 75, 0, 1), want = V(0, 1.6 * tight, 7.2 * tight + b * 1.6).multiplyScalar(shipK).applyAxisAngle(X, -tip).applyQuaternion(camQ).add(ship.p);
  camP.lerp(want, flyT < 2.2 ? ease(1.5 + flyT * flyT * 6, dt) : 1); if (W0 && W0.path) for (let i = 0; i < 2; i++) { const c = surface(W0, camP), m = .55 * shipK; if (c.d < m) camP.addScaledVector(c.n, m - c.d); }
  cam.position.copy(camP); cam.quaternion.copy(camQ).multiply(qa.setFromAxisAngle(X, -.07 - tip)); const fv = (tall ? 78 : 64) + b * 16; cam.fov += (fv - cam.fov) * ease(3, dt); cam.near = .12;
  dust.material.uniforms.uV.value.copy(fwd).multiplyScalar(-.15 - Math.max(0, ship.v - 12) * .085);
}
let tight = 1;
function turnTo(D, k) { const c = V(0, 0, -1).applyQuaternion(ship.q); ship.q.premultiply(qi.setFromUnitVectors(c, c.clone().lerp(D, clamp(k, 0, 1)).normalize())); }
function warp(h) {
  const holes = [...live.values()].filter(w => w.d.t === 'hole' && w !== h), other = holes[Math.random() * holes.length | 0] || [...live.values()].filter(w => w !== h).sort(() => Math.random() - .5)[0]; warpT = 4; auto = null;
  const f = $('flash'); f.style.transition = 'none'; f.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity 1.4s'; f.style.opacity = 0; })); wantK = 1; blip(110, 1.4); blip(165, 1.2, .1);
  const o = other || h, a = Math.random() * 6.28, dir = V(Math.cos(a), .2, Math.sin(a)).normalize(); ship.p.copy(o.group.position).addScaledVector(dir, o.d.r * 2.6 + 14); const look = o.d.t === 'hole' ? ship.p.clone().add(dir) : o.group.position.clone();
  ship.q.setFromRotationMatrix(new T.Matrix4().lookAt(ship.p, look, Y)); camQ.copy(ship.q); ship.v = 60; prev.copy(ship.p); autoId = null; ship.g.position.copy(ship.p); ship.g.quaternion.copy(ship.q); ship.g.updateMatrixWorld(true); trail(true); hint(other ? `The whirlpool dropped you near ${o.d.name || KINDS[o.d.t].label}.` : 'The whirlpool spat you back out.', 3500);
}
const hidden = (p, me) => { const d = p.clone().sub(cam.position), L = d.length(); d.divideScalar(L); for (const w of live.values()) { if (w === me || !w.K.hug || w.d.t === 'mobius') continue; const c = w.group.position.clone().sub(cam.position), t = c.dot(d); if (t > 0 && t < L && c.addScaledVector(d, -t).length() < w.d.r) return true; } return false; };
function drawLabels() {
  const L = []; for (const w of live.values()) { const d = w.d, b = lab.get(d.id); if (!b) continue; const l = ship.p.distanceTo(w.group.position) - d.r; tmp.set(0, d.r * 1.15, 0).applyQuaternion(cam.quaternion).add(w.group.position).project(cam); L.push({b, l, d, x:(tmp.x * .5 + .5) * W, y:(.5 - tmp.y * .5) * H, ok:tmp.z < 1 && l > d.r * .8 && l < 270 && Math.abs(tmp.x) < .95 && tmp.y > -.7 && (.5 - tmp.y * .5) * H > 242 && !hidden(w.group.position, w)}); }
  L.sort((a, b) => a.l - b.l); const used = []; for (const o of L) { if (o.ok && used.length < 7 && !used.some(u => Math.abs(u.x - o.x) < 104 && Math.abs(u.y - o.y) < 40)) { used.push(o); o.b.hidden = false; o.b.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-100%)`; const t = Math.round(o.l) + ' away', s = o.b.lastChild; if (s.textContent !== t) s.textContent = t; o.b.classList.toggle('on', auto === o.d.id); } else o.b.hidden = true; }
}

/* ---------- sound ---------- */
let snd;
function audio() { if (snd) { snd.c.resume?.(); return; } try { const c = new (window.AudioContext || window.webkitAudioContext)(), out = c.createGain(); out.gain.value = muted ? 0 : .5; out.connect(c.destination); const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), x = b.getChannelData(0); let l = 0; for (let i = 0; i < x.length; i++) { l = (l + (Math.random() * 2 - 1) * .03) / 1.02; x[i] = l * 3; } const n = c.createBufferSource(); n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; const g = c.createGain(); g.gain.value = 0; n.connect(f).connect(g).connect(out); n.start(); const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; og.gain.value = 0; o.connect(og).connect(out); o.start(); snd = {c, out, f, g, o, og}; } catch (e) {} }
function engine(v, on) { if (!snd) return; const t = snd.c.currentTime; snd.g.gain.setTargetAtTime(on * (.12 + v * .0035), t, .15); snd.f.frequency.setTargetAtTime(180 + v * 13, t, .15); snd.og.gain.setTargetAtTime(on * .045, t, .15); snd.o.frequency.setTargetAtTime(48 + v * .75, t, .15); }
function blip(f, v = 1, at = 0) { audio(); if (!snd) return; const t = snd.c.currentTime + at, o = snd.c.createOscillator(), g = snd.c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22 * v, t + .012); g.gain.exponentialRampToValueAtTime(.0006, t + .7); o.connect(g).connect(snd.out); o.start(t); o.stop(t + .75); }

/* ---------- every frame ---------- */
function step(dt) {
  LIGHT.uTime.value += dt; for (const w of live.values()) { for (const f of w.tick) f(dt); if (w.born !== undefined) { w.born += dt * 2.4; const k = Math.min(w.born, 1), s = calm ? 1 : 1 - Math.pow(1 - k, 3) + Math.sin(k * 3.14) * .12; w.group.scale.setScalar(w.d.r * Math.max(s, .01)); if (k >= 1) { delete w.born; w.place(); } } }
  if (mode === 'fly') { if (cam.view?.enabled) cam.clearViewOffset(); flight(dt); }
  else {
    LIGHT.uSee.value = .16; const e = ease(4.5, dt), far = W < H ? clamp(H / W * .72, 1, 1.5) : 1; now.t.lerp(view.t, e); now.yaw += (view.yaw - now.yaw) * e; now.pitch += (view.pitch - now.pitch) * e; now.dist += (view.dist - now.dist) * e; now.off += (view.off - now.off) * ease(9, dt); if (!sel && !arm && !down.size && !calm) view.yaw += dt * .012;
    const D = now.dist * far, c = Math.cos(now.pitch); cam.position.set(now.t.x + Math.sin(now.yaw) * c * D, now.t.y + Math.sin(now.pitch) * D, now.t.z + Math.cos(now.yaw) * c * D); cam.up.set(0, 1, 0); cam.lookAt(now.t); cam.fov += (46 - cam.fov) * e; cam.near = 1; cam.setViewOffset(W, H, 0, now.off, W, H);
    const d = cur(); halo.visible = !!d; if (d) { halo.position.set(d.x, d.y, d.z); halo.scale.setScalar(d.r * (1.25)); } if (sel || arm) { grid.material.opacity = 1; }
  }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); for (const w of live.values()) if (w.trick) trick(w, cam, dt); const nv = (flip ? 1 : 0) ^ SKIES[U.sky][2]; LIGHT.uInv.value += clamp(nv - LIGHT.uInv.value, -dt * 1.7, dt * 1.7); document.body.classList.toggle('neg', LIGHT.uInv.value > .5); sky.position.copy(cam.position); stars.position.copy(cam.position); if (mode === 'fly') drawLabels();
}
let last = 0, run = true, slow = 0, cnt = 0;
function frame(t) {
  if (!run) return; requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; if (raw > .5) return;
  step(Math.min(raw, .05)); if (shots < kinds.length) shoot(); else { slow += raw; if (++cnt === 50) { if (slow / cnt > .027 && ratio > .85) { ratio = Math.max(.85, ratio * .82); size(); } slow = cnt = 0; } }
  gl.render(scene, cam);
}
function start(d) {
  U = clean(d && d.U) || clean(store.get()) || starter(); size(); setSky(); sync(); panel(); hint(U.worlds.length ? 'Pick a world below, or tap Fly.' : 'Pick a world below to begin.', 6000); requestAnimationFrame(frame);
}
window.game = {step, draw:() => gl.render(scene, cam), stop:() => run = false, shoot, surface, get state() { return {U, mode, ship, visited, dustGot, auto, view, now, cam, live, shots}; }, set auto(v) { auto = v; }};
const hot = window.claude?.hot; hot?.snapshot?.(() => ({U})); hot?.ready ? hot.ready(start) : start(hot?.data);
})();
