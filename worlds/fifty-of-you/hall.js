// The airport: carpet, columns, benches, the glass end wall, and everything out in the snow.
window.makeHall = function (THREE, paint, scene) {
  const F = window.FIGURES, hex = F.hex, Shape = F.Shape, hash = F.hash, SIM = window.SIM;
  const mul = (a, k) => a.map(v => v * k), J = () => 0, S = new Shape(), out = new Shape();
  const box = (T, x, y, z, w, h, d, c) => {          // plain sharp box
    const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2];
    for (const [a, b, e, f, n] of [[[0,0,1],[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[1,0,0],[0,0,0],[0,1,0],[1,1,0],[0,0,-1]],[[1,0,1],[1,0,0],[1,1,0],[1,1,1],[1,0,0]],[[0,0,0],[0,0,1],[0,1,1],[0,1,0],[-1,0,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1],[0,-1,0]]]) {
      const s = T.p.length / 3; for (const q of [a, b, e, f]) { T.v(X[q[0]], Y[q[1]], Z[q[2]], c, 0); T.n.push(...n); } T.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };

  // ---- columns, like tall white mushrooms
  const white = hex('#eee7da');
  const col = (T, x, z, top = 14) => T.tube(Array.from({ length: 22 }, (_, k) => { const t = k / 21, y = t * top; return { y, x, z, rx: .40 + .10 * Math.exp(-y * 3) + Math.pow(t, 5.5) * 5.4, rz: .40 + .10 * Math.exp(-y * 3) + Math.pow(t, 5.5) * 5.4 }; }), 28, a => mul(white, .93 + .07 * Math.cos(a * 14)), J);
  for (const z of [-17, -10, -3, 4, 11]) for (const x of [-7.9, 7.9]) col(S, x, z);
  // side walls: ribbed oak, with round windows onto the snow
  const oak = hex('#a5714a');
  for (const q of [-1, 1]) { for (let k = 0; k < 74; k++) box(S, q * 12.6, 7, -20 + k * .5, .16, 14, .30, mul(oak, .55 + hash(k, q) * .22)); box(S, q * 12.75, 7, -1.5, .1, 14, 38, mul(oak, .22)); }
  // shutters, desks, a kitchen with its light on
  const cream = hex('#e8dcc4'), dark = hex('#23282b'), steel = hex('#8f999c'), coral = hex('#d96f55'), mint = hex('#8fc2ae');
  for (let k = 0; k < 4; k++) { const z = 9 - k * 3; box(S, 10.4, .55, z, 1.1, 1.1, 2.4, hex('#2f6f6b')); box(S, 10.3, 1.12, z, 1.4, .06, 2.5, cream); box(S, 10.7, 1.5, z + .5, .08, .5, .7, dark); box(S, 11.8, 3.1, z, .12, .8, 2.4, dark); }
  box(S, -11.2, 1.5, 6, 2.2, 3, 7, hex('#c9573f')); box(S, -10.0, 1.05, 6, .5, .1, 6.4, cream); box(S, -10.0, .5, 6, .34, 1, 6.2, hex('#7c3527')); box(S, -10.05, 2.55, 6, .5, .5, 6.8, cream);
  for (let k = 0; k < 9; k++) S.rod([-9.98, 1.1, 3 + k * .75], [-9.98, 2.4, 3 + k * .75], .02, steel, 0, 5);
  for (let k = 0; k < 5; k++) { S.tube([{ y: .75, rx: .20, rz: .20, x: -9.0, z: 3.4 + k * 1.3 }, { y: .70, rx: .22, rz: .22, x: -9.0, z: 3.4 + k * 1.3 }, { y: .68, rx: .04, rz: .04, x: -9.0, z: 3.4 + k * 1.3 }, { y: 0, rx: .05, rz: .05, x: -9.0, z: 3.4 + k * 1.3 }], 14, () => mint, J, { capA: .001 }); }
  // baggage belt, still turning
  const belt = [-10.4, -9.5]; S.grid(48, 6, (u, v) => { const a = u * Math.PI * 2, r = 1 + (v < .5 ? 0 : .34) * 1, e = [.0, .42, .48, .5, .5, .46, .2][Math.round(v * 6)]; const L = 3.6, X = Math.cos(a), Z = Math.sin(a); const w = [1.35, 1.32, 1.28, 1.22, .62, .58, .56][Math.round(v * 6)]; return { p: [belt[0] + X * w, e, belt[1] + Z * w + Math.sign(Z) * L * .55 * Math.min(1, Math.abs(Z) * 3)], c: Math.round(v * 6) < 3 ? steel : Math.round(v * 6) < 5 ? hex('#1d2022') : steel, j: 0 }; });
  // benches: oxblood leather on steel
  for (const [x, z, w, l] of SIM.BLOCKS) {
    for (const q of [-1, 1]) for (let k = 0; k < 5; k++) { const zz = z - l + .58 + k * 1.16; S.box(x + q * .37, .43, zz, .62, .13, 1.06, hex('#7b2c33'), 0); S.box(x + q * .09, .74, zz, .13, .56, 1.06, hex('#8a333a'), 0); }
    box(S, x, .30, z, .12, .10, l * 2, steel); for (const k of [-1, 0, 1]) { box(S, x, .15, z + k * (l - .5), 1.0, .05, .07, steel); box(S, x, .17, z + k * (l - .5), .07, .34, .07, steel); }
    for (const q of [-1, 1]) for (let k = 0; k < 6; k++) { const zz = z - l + k * 1.16; S.rod([x + q * .60, .62, zz], [x + q * .16, .62, zz], .022, steel, 0, 6); S.rod([x + q * .60, .62, zz], [x + q * .60, .42, zz], .018, steel, 0, 6); }
  }
  // big plants in tubs
  const plant = (x, z, s = 1, seed = 1) => { S.tube([{ y: .62 * s, rx: .40 * s, rz: .40 * s, x, z }, { y: .60 * s, rx: .43 * s, rz: .43 * s, x, z }, { y: 0, rx: .30 * s, rz: .30 * s, x, z }], 20, () => hex('#c96a4e'), J, { capA: -.05 }); const g = [hex('#2f7a54'), hex('#4b9460'), hex('#23604a')];
    for (let k = 0; k < 17; k++) { const a = k * 2.4 + seed, up = .7 + hash(k, seed) * 1.5, r = (.35 + hash(k, seed, 2) * .55) * s, L = [x + Math.sin(a) * r, (.6 + up) * s, z + Math.cos(a) * r]; S.rod([x, .5 * s, z], L, [.018, .010], g[2], 0, 4); S.grid(6, 5, (u, v) => { const t = v, w = Math.sin(Math.pow(t, .7) * Math.PI) * .17 * s, q = (u - .5) * 2, reach = r * .5 + t * .55 * s, dr = -t * t * .42 * s; return { p: [x + Math.sin(a) * (r * .55 + reach) + Math.cos(a) * q * w, L[1] + .10 * s + dr - Math.abs(q) * .05 * -1, z + Math.cos(a) * (r * .55 + reach) - Math.sin(a) * q * w], c: mul(g[k % 2], .8 + .35 * (1 - Math.abs(q))), j: 0 }; }); } };
  plant(-7.0, 7.2, 1.15, 1); plant(7.1, 6.2, 1.0, 4); plant(-7.0, -13.6, 1.2, 7); plant(7.0, -9.2, 1.1, 2); plant(7.1, -19, 1.25, 9); plant(-7.1, -19.2, 1.1, 5);
  // trolleys, bins
  for (let k = 0; k < 6; k++) { const x = 9.4, z = -13 - k * .55; S.rod([x - .3, .1, z], [x - .3, 1, z - .1], .02, steel, 0, 5); S.rod([x + .3, .1, z], [x + .3, 1, z - .1], .02, steel, 0, 5); S.rod([x - .3, 1, z - .1], [x + .3, 1, z - .1], .025, coral, 0, 6); box(S, x, .2, z + .3, .6, .04, .9, steel); }
  // the glass end wall
  const bar = hex('#22393f'); for (let k = -12; k <= 12; k += 2) if (Math.abs(k) > 1) box(S, k, 7, -20.5, .12, 14, .22, bar); for (const y of [3.1, 6.4, 9.8, 13.6]) box(S, 0, y, -20.5, 25, .12, .20, bar); for (const x of [-1.25, 1.25]) box(S, x, 1.5, -20.5, .14, 3.1, .3, bar); box(S, 0, .02, -20.5, 25, .05, .5, steel);
  box(S, 0, 3.25, -20.3, 2.7, .34, .5, coral);
  // ceiling with round openings and globe lamps
  const lampAt = []; for (let k = 0; k < 6; k++) for (const x of [-3.4, 0, 3.4]) lampAt.push([x, 11.2 + (x ? 0 : .8), -16.5 + k * 5.6]);
  box(S, 0, 14.6, -1.5, 25, .4, 38, mul(white, .62)); for (const [x, y, z] of lampAt) S.rod([x, y + .4, z], [x, 14.4, z], .025, dark, 0, 5);

  // ---- outside
  const snow = hex('#dfe6f2');
  out.grid(40, 30, (u, v) => { const x = (u - .5) * 170, z = -20.8 - v * v * 130, path = Math.exp(-x * x / 5) * (v < .30 ? 1 : 0); return { p: [x, -.05 + (hash(Math.round(u * 40), Math.round(v * 30)) * .5 + Math.sin(u * 30) * .12) * Math.min(1, v * 6) * (1 - path) + (z < -90 ? (-z - 90) * .16 * (.6 + .6 * Math.sin(u * 13 + 1)) : 0), z], c: snow, j: 0 }; });
  { const x = SIM.SHELTER.x, z = SIM.SHELTER.z - .55, c = hex('#2b4d55');     // the bus shelter
    for (const q of [-1, 1]) { box(out, x + q * 3.1, 1.25, z - .9, .1, 2.5, .1, c); box(out, x + q * 3.1, 1.25, z + 1.4, .1, 2.5, .1, c); } box(out, x, 2.55, z + .2, 6.7, .12, 2.8, c); out.box(x, 2.74, z + .2, 6.8, .34, 2.9, snow, 0); box(out, x, 1.3, z - .95, 6.2, 2.2, .04, hex('#7fa5ad')); box(out, x, .46, z - .5, 5.4, .08, .42, hex('#9b6a45')); for (const q of [-1, 0, 1]) box(out, x + q * 2.2, .22, z - .5, .08, .44, .36, c);
    box(out, x, 2.38, z + .5, 4.6, .06, .16, [2.2, 1.9, 1.3]); S.rod([x + 4.4, 0, z + 1], [x + 4.4, 2.9, z + 1], .05, c, 0, 8); box(out, x + 4.4, 2.8, z + 1, .75, .75, .07, coral); }
  for (const [x, z] of [[-9, -27], [9, -27], [-15, -40], [15, -40], [-22, -56], [24, -58]]) { out.rod([x, 0, z], [x, 6, z], .08, bar, 0, 6); out.box(x, 6.05, z, .9, .16, .4, [2.4, 1.5, .7], 0); out.box(x, 6.20, z, 1.0, .16, .5, snow, 0); }
  const carAt = (T, x, z, c, up = .16) => { T.box(x, .62, z, 1.9, .75, 4.4, c, 0); T.box(x, 1.18, z - .1, 1.6, .62, 2.3, mul(hex('#27343a'), 1), 0); T.box(x, 1.56, z - .1, 1.66, up + .06, 2.4, snow, 0); T.box(x, 1.02, z + 1.5, 1.8, up, 1.2, snow, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) T.ball(x + a * .85, .32, z + b * 1.4, .16, .33, .33, dark, 0, 10); };
  for (let k = 0; k < 6; k++) { carAt(out, -8.4 - (k % 3) * 3.2, -30 - Math.floor(k / 3) * 8, [hex('#4f6f86'), hex('#8c4a3f'), hex('#6a7a5a')][k % 3], .42); carAt(out, 10.4 + (k % 3) * 3.2, -31 - Math.floor(k / 3) * 9, [hex('#7a7f86'), hex('#3f5a6d'), hex('#a07a4a')][k % 3], .42); }
  // control tower
  out.tube([{ y: 22, rx: 1.2, rz: 1.2, x: -30, z: -92 }, { y: 20, rx: 3.4, rz: 3.4, x: -30, z: -92 }, { y: 17.6, rx: 2.8, rz: 2.8, x: -30, z: -92 }, { y: 16.5, rx: 1.3, rz: 1.3, x: -30, z: -92 }, { y: 0, rx: 1.6, rz: 1.6, x: -30, z: -92 }], 20, (a, k) => k === 1 ? [1.6, 1.5, 1.1] : k === 2 ? hex('#6f8087') : mul(snow, .7), J, { capA: .4 });

  const mat = paint.solid(), still = new THREE.Mesh(paint.geometry(S, true), mat), outside = new THREE.Mesh(paint.geometry(out, true), mat); still.frustumCulled = outside.frustumCulled = false; scene.add(still, outside);

  // aeroplanes, asleep under snow; the first one is the one that leaves
  const planeShape = () => { const T = new Shape(), body = hex('#cdd6de'), red = hex('#d2593f'); T.grid(20, 18, (u, v) => { const a = u * Math.PI * 2, z = (v - .5) * 30, r = 1.75 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v - .42) / .59, 3.2)), .5) + .02; return { p: [Math.sin(a) * r, 3.1 + Math.cos(a) * r + Math.max(0, v - .72) * 3.4, -z], c: Math.cos(a) > .55 ? snow : Math.abs(Math.cos(a) - .22) < .12 && Math.round(v * 60) % 2 ? [1.3, 1.15, .7] : body, j: 0 }; });
    const wing = (x0, z0, y0, x1, z1, y1, c0, c1, c) => { for (const q of [-1, 1]) T.grid(1, 1, (u, v) => ({ p: [q * (x0 + (x1 - x0) * v), y0 + (y1 - y0) * v, (z0 + (z1 - z0) * v) - u * (c0 + (c1 - c0) * v)], c, j: 0 })); }; wing(1.2, 2.6, 2.5, 14, -4.6, 3.6, 5.2, 1.6, snow); wing(.6, -10.6, 4.3, 5, -13.4, 4.9, 2.8, 1.2, snow);
    T.grid(1, 1, (u, v) => ({ p: [0, 4.2 + v * 5.2, -9.6 - v * 3.4 - u * (4 - v * 2)], c: red, j: 0 })); for (const q of [-1, 1]) T.box(q * 4.8, 1.75, .2, 1.4, 1.4, 3.2, mul(body, .7), 0, .3); return T; };
  const pg = paint.geometry(planeShape(), true), planes = [[17, -78, -.9], [-4, -96, 1.25], [44, -92, -1.2], [-52, -84, 1.0]].map(([x, z, r]) => { const m = new THREE.Mesh(pg, mat); m.position.set(x, 0, z); m.rotation.y = r; m.frustumCulled = false; scene.add(m); return m; });
  // the taxi
  const T2 = new Shape(); carAt(T2, 0, 0, hex('#e9e2d2'), .05); T2.box(0, 1.76, -.1, .6, .2, .26, [2.3, 1.7, .7], 0); for (const a of [-1, 1]) { T2.box(a * .7, .66, 2.2, .34, .16, .06, [2.4, 2.2, 1.7], 0); T2.box(a * .7, .70, -2.2, .34, .14, .06, [2.0, .2, .12], 0); }
  const taxi = new THREE.Mesh(paint.geometry(T2, true), mat); taxi.position.set(4.7, 0, -25.4); taxi.rotation.y = Math.PI / 2; taxi.frustumCulled = false; scene.add(taxi);

  // carpet
  const carpet = canvas(1024, 1024, (g, W) => {
    g.fillStyle = '#14494f'; g.fillRect(0, 0, W, W); const n = 4, s = W / n;
    for (let a = -1; a <= n; a++) for (let b = -1; b <= n; b++) { const x = a * s + (b & 1 ? s / 2 : 0), y = b * s; for (let r = 4; r > 0; r--) { g.beginPath(); g.arc(x + s / 2, y + s, r * s / 8.2, Math.PI, 0); g.closePath(); g.fillStyle = ['#113f46', '#1b5a60', '#113f46', '#1f656a'][r - 1]; g.fill(); } g.fillStyle = (a * 3 + b * 5 & 3) === 1 ? '#c46c54' : '#4f8f88'; g.beginPath(); g.arc(x + s / 2, y + s * .30, s * .035, 0, 7); g.fill(); }
    g.globalAlpha = .10; for (let k = 0; k < 26000; k++) { g.fillStyle = k & 1 ? '#0b3338' : '#6fb0b0'; g.fillRect(Math.random() * W, Math.random() * W, 2, 2); } });
  carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping;
  const fg = new THREE.PlaneGeometry(25.4, 38, 1, 1); fg.rotateX(-Math.PI / 2); fg.translate(0, 0, -1.5); fg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3));
  const floor = new THREE.Mesh(fg, paint.solid({ uMap: { value: carpet } }, `uniform sampler2D uMap; void main(){ vec3 a=texture2D(uMap,vP.xz/5.6).rgb; a=pow(a,vec3(2.2)); float edge=smoothstep(7.6,7.9,abs(vP.x)); a=mix(a,vec3(.50,.43,.34)*(.9+.1*step(.5,fract(vP.z*.5))),edge);
     vec3 c=lit(a*1.05,vec3(0.,1.,0.),vP,0.); c+=a*uKey*pool(vP.xz)*.55*uLamp; float dw=exp((-20.5-vP.z)*.16); c+=uWindow*dw*.22*(.7+.3*step(.12,abs(fract(vP.x*.5)-.5)*2.)); gl_FragColor=vec4(finish(c,vP),1.); }`));
  floor.renderOrder = -1; scene.add(floor);

  // lamps
  const lg = new THREE.InstancedMesh(new THREE.SphereGeometry(.34, 18, 12), new THREE.ShaderMaterial({ uniforms: { uKey: paint.u.uKey, uLamp: paint.u.uLamp }, vertexShader: 'varying vec3 n; void main(){ n=normal; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n; uniform vec3 uKey; uniform float uLamp; void main(){ gl_FragColor=vec4(mix(vec3(.75),vec3(1.,.93,.78),uLamp)*(.86+.14*-n.y),1.); }' }), lampAt.length);
  const m4 = new THREE.Matrix4(); lampAt.forEach((p, k) => lg.setMatrixAt(k, m4.makeTranslation(...p))); lg.frustumCulled = false; scene.add(lg);

  // sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(230, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTop: { value: paint.C('#22346b') }, uLow: { value: paint.C('#7f93c4') }, uGlow: { value: paint.C('#000000') } }, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; uniform vec3 uTop,uLow,uGlow; void main(){ float h=clamp(p.y*2.2+.05,0.,1.); vec3 c=mix(uLow,uTop,pow(h,.7)); c+=uGlow*exp(-pow((p.y-.06)*7.,2.))*exp(-pow(p.x*1.6-.35,2.)*1.4); gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }' }));
  sky.renderOrder = -5; sky.frustumCulled = false; scene.add(sky);

  // falling snow, outside only
  const N = 1500, sp = new Float32Array(N * 3); for (let k = 0; k < N; k++) { sp[k * 3] = (hash(k) - .5) * 56; sp[k * 3 + 1] = hash(k, 1) * 16; sp[k * 3 + 2] = -21.2 - hash(k, 2) * 34; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const flakes = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: paint.u.uTime, uWind: { value: 1 }, uPx: { value: 1 }, uAmt: { value: 1 } }, vertexShader: 'uniform float uTime,uWind,uPx,uAmt; varying float a; void main(){ vec3 p=position; float s=fract(p.x*7.31+p.z*3.1); p.y=mod(p.y-uTime*(1.1+s*1.3),16.); p.x=mod(p.x+28.+uTime*uWind*(1.+s)+sin(uTime*.8+p.z)*.6,56.)-28.; a=step(s,uAmt)*.9; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=uPx*(26.+s*34.)/-v.z; }', fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.95,.97,1.),a*smoothstep(.5,.1,d)); }' }));
  flakes.frustumCulled = false; flakes.renderOrder = 6; scene.add(flakes);

  // the departures board, hung in front of the glass
  const FL = [['OSLO', '18:25'], ['LISBON', '18:40'], ['CORK', '19:05'], ['TURIN', '19:20'], ['ACCRA', '20:10'], ['LEEDS', '20:35'], ['PORTO', '21:00']];
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 420; const bg = bc.getContext('2d'), bt = new THREE.CanvasTexture(bc); bt.anisotropy = 8;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.7), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false })); board.position.set(0, 9.3, -19.6); scene.add(board);
  const bk = new THREE.Mesh(new THREE.BoxGeometry(9.3, 4, .3), new THREE.MeshBasicMaterial({ color: '#0d1518' })); bk.position.set(0, 9.3, -19.8); scene.add(bk);
  function setBoard(clock, rows) { bg.fillStyle = '#10191c'; bg.fillRect(0, 0, 1024, 420); bg.textBaseline = 'middle'; bg.font = '700 46px Overpass,Arial,sans-serif'; bg.fillStyle = '#f5b711'; bg.textAlign = 'left'; bg.fillText('Departures', 34, 40); bg.textAlign = 'right'; bg.fillText(clock, 990, 40); (rows || FL.map(f => [...f, 'Cancelled'])).forEach((r, k) => { const y = 98 + k * 48; bg.fillStyle = k & 1 ? '#17242a' : '#10191c'; bg.fillRect(0, y - 24, 1024, 48); bg.fillStyle = '#eee7d8'; bg.textAlign = 'left'; bg.fillText(r[1], 34, y + 2); bg.fillText(r[0], 230, y + 2); bg.textAlign = 'right'; bg.fillStyle = r[2] === 'Cancelled' ? '#f08a6c' : '#a9e0c4'; bg.fillText(r[2], 990, y + 2); }); bt.needsUpdate = true; }

  // light through the night: 0 dusk, 1 night, 2 deep night, 3 storm, 4 before dawn, 5 dawn
  const C = h => paint.C(h), looks = [
    { top: '#2b4590', low: '#8fa6d6', glow: '#3a1a10', window: '#7d9be6', out: '#6d8bd0', fog: '#3e6473', sky: '#c4d0d6', ground: '#35504f', key: '#ffdca6', wind: 1.2 },
    { top: '#0e1c4a', low: '#3b539a', glow: '#000000', window: '#4a68bd', out: '#3f5aa6', fog: '#274a5c', sky: '#aebcc6', ground: '#2f4648', key: '#ffd796', wind: 2.0 },
    { top: '#0a1436', low: '#2e4180', glow: '#000000', window: '#3c56a4', out: '#334a92', fog: '#20404f', sky: '#a6b4c0', ground: '#2b4144', key: '#ffd28c', wind: 3.4 },
    { top: '#0c1538', low: '#34477f', glow: '#000000', window: '#3f58a0', out: '#354c90', fog: '#20404f', sky: '#a2b0bc', ground: '#2b4144', key: '#ffcf88', wind: 4.6 },
    { top: '#22356f', low: '#a08cc0', glow: '#5a2a30', window: '#8c86cf', out: '#7a80c4', fog: '#3f5a70', sky: '#c0c2cc', ground: '#38494e', key: '#ffd59a', wind: 1.4 },
    { top: '#6f9bd2', low: '#ffc9b0', glow: '#ff7a48', window: '#ffb79a', out: '#e3b4bd', fog: '#a78b93', sky: '#e8d8d2', ground: '#4f5c5c', key: '#ffdcb4', wind: .3 }].map(o => { const r = {}; for (const k in o) r[k] = typeof o[k] === 'string' ? C(o[k]) : o[k]; return r; });
  function setNight(v) { v = Math.max(0, Math.min(4.999, v)); const a = looks[Math.floor(v)], b = looks[Math.floor(v) + 1], t = v % 1, L = (o, k) => o.value.lerpVectors(a[k], b[k], t), U = paint.u, k = sky.material.uniforms; L(k.uTop, 'top'); L(k.uLow, 'low'); L(k.uGlow, 'glow'); L(U.uWindow, 'window'); L(U.uOut, 'out'); L(U.uFog, 'fog'); L(U.uSky, 'sky'); L(U.uGround, 'ground'); L(U.uKey, 'key'); flakes.material.uniforms.uWind.value = a.wind + (b.wind - a.wind) * t; flakes.material.uniforms.uAmt.value = v > 4 ? 1 - (v - 4) * .92 : 1; const day = Math.max(0, v - 4); U.uDay.value = day; U.uFogD.value = .010 - day * .0055; }
  setNight(0); setBoard('18:00');
  return { sign(v) { board.visible = bk.visible = v; }, setNight, setBoard, FL, planes, taxi, flakes, mat };
};
