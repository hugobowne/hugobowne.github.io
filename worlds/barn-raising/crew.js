// Barn Raising: the three people and the three inspection rigs the agents work through.
window.BarnCrew = function (THREE, W) {
  const { BASE, HUES } = W, UP = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const SIZE = 1.92;    // metres to world units
  const lit = o => W.dress(new THREE.MeshLambertMaterial({ vertexColors: true, ...o }), { stain: 'petalStain', end: 'outgoingLight+=diffuseColor.rgb*uNight*vec3(.62,.50,.36); outgoingLight+=diffuseColor.rgb*uFill*vec3(1.,.93,.84)*(.18+.62*pow(max(dot(normalize(vWN),normalize(cameraPosition+vec3(0.,7.,0.)-vW)),0.),1.3));' });

  function person(key) {
    const B = window.BarnPeople, d = B.people[key], bin = Uint8Array.from(atob(d.data), c => c.charCodeAt(0)), dv = new DataView(bin.buffer), n = d.n;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const o = i * 16; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = dv.getInt16(o + k * 2, true) / 15000; nor[i * 3 + k] = dv.getInt8(o + 6 + k) / 127; } c.setRGB(bin[o + 9] / 255, bin[o + 10] / 255, bin[o + 11] / 255, THREE.SRGBColorSpace); col.set([c.r, c.g, c.b], i * 3); si[i * 4] = bin[o + 12]; si[i * 4 + 1] = bin[o + 13]; sw[i * 4] = bin[o + 14] / 255; sw[i * 4 + 1] = 1 - sw[i * 4]; }
    const ix = new Uint16Array(d.tri); for (let i = 0; i < d.tri; i++) ix[i] = dv.getUint16(n * 16 + i * 2, true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const bones = d.joints.map((j, i) => { const b = new THREE.Bone(), p = B.parent[i]; b.position.set(...(p < 0 ? j : j.map((v, k) => v - d.joints[p][k]))); return b; }); bones.forEach((b, i) => { if (B.parent[i] >= 0) bones[B.parent[i]].add(b); });
    const m = new THREE.SkinnedMesh(g, lit()); m.add(bones[0]); m.bind(new THREE.Skeleton(bones)); m.frustumCulled = false; m.scale.setScalar(SIZE * d.h);
    const b = {}; B.bones.forEach((k, i) => b[k] = bones[i]); return { mesh: m, b, rest: bones[0].position.clone(), h: d.h, phase: Math.random() * 6 };
  }
  // Angles for each posture: [forward swing, outward swing] at the shoulder, bend at the elbow, and so on.
  const POSE = {
    stand: { lean: .02, head: [0, 0], L: [.05, .06, .22, .1], R: [.08, .06, .28, .1] },
    look:  { lean: .34, head: [.18, 0], L: [.35, .18, .75], R: [1.55, -.05, .25] },     // bent to the glass, fingertips on it
    doubt: { lean: .06, head: [.12, .22], L: [.25, .02, 1.62, 1.25], R: [.62, .02, 2.42, .42] },  // one hand to the chin
    swap:  { lean: .22, head: [-.1, 0], L: [1.55, .15, .3], R: [1.55, .15, .3] },
    clash: { lean: -.12, head: [-.05, 0], L: [.35, .3, 1.7, -.5], R: [.35, .3, 1.7, -.5] },
    read:  { lean: .08, head: [.42, 0], L: [.42, .02, 1.55, .75], R: [.42, .02, 1.5, .55] },
    fold:  { lean: -.03, head: [-.04, 0], L: [.40, .06, 1.50, 1.36], R: [.34, .06, 1.72, 1.42] },
    point: { lean: .04, head: [.05, .1], L: [.1, .1, .3], R: [1.35, -.25, .12] },
  };
  function animate(p, pose, walk, t, dt, seed) {
    const k = 1 - Math.exp(-dt * 9), s = p.cur || (p.cur = { lean: 0, h0: 0, h1: 0, L0: 0, L1: 0, L2: 0, L3: 0, R0: 0, R1: 0, R2: 0, R3: 0, w: 0 }), q = POSE[pose] || POSE.stand, go = (n, v) => s[n] += (v - s[n]) * k;
    go('lean', q.lean + walk * .06); go('h0', q.head[0]); go('h1', q.head[1]); for (let i = 0; i < 4; i++) { go('L' + i, q.L[i] || 0); go('R' + i, q.R[i] || 0); } go('w', walk);
    p.phase += dt * 8.6 * walk; const w = s.w, ph = p.phase, si = Math.sin(ph), br = Math.sin(t * 1.7 + seed * 2), b = p.b, idle = 1 - w;
    b.pelvis.position.copy(p.rest); b.pelvis.position.y += Math.abs(Math.cos(ph)) * .028 * w - (s.lean > .2 ? .03 : 0); b.pelvis.rotation.set(s.lean * .45, si * .10 * w, Math.sin(t * .55 + seed) * .018 * idle);
    b.spine.rotation.set(s.lean * .45 + br * .008, -si * .10 * w, 0); b.chest.rotation.set(s.lean * .30 - br * .012, -si * .10 * w, 0); b.neck.rotation.set(s.h0 * .4, 0, s.h1 * .3); b.head.rotation.set(s.h0 * .6, Math.sin(t * .37 + seed * 3) * .16 * idle, s.h1 * .7);
    const busy = Math.max(s.L0, s.R0) > .4 ? .25 : 1;
    for (const [n, d, a] of [['L', 1, -si], ['R', -1, si]]) { b['sh' + n].rotation.set(-(s[n + '0'] + a * .55 * w * busy), 0, -d * (.52 - s[n + '1'])); b['el' + n].rotation.set(-(s[n + '2'] + w * .35 * busy + br * .01), -d * s[n + '3'], d * .30, 'YXZ'); b['wr' + n].rotation.set(-.12, 0, d * .1); }
    for (const [n, a] of [['L', si], ['R', -si]]) { const hp = a * .62 * w; b['hp' + n].rotation.set(-hp - s.lean * .42, 0, 0); b['kn' + n].rotation.set(Math.max(0, (n === 'L' ? Math.cos(ph) : -Math.cos(ph))) * .95 * w + .05, 0, 0); b['an' + n].rotation.set(hp * .25, 0, 0); }
  }

  // ---- an agent's rig: a surveyor's instrument on three walking legs
  function merge(list) { const pos = [], nor = [], col = [], c = new THREE.Color(); for (const [g0, h, x = 0, y = 0, z = 0] of list) { const g = g0.toNonIndexed(); g.translate(x, y, z); const p = g.attributes.position.array, n = g.attributes.normal.array; c.set(h); for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; }
  const cyl = (a, b, h, s = 24) => new THREE.CylinderGeometry(a, b, h, s), rot = (g, x, z = 0) => { g.rotateX(x); if (z) g.rotateZ(z); return g; };
  function rounded(w, h, d, r) { const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), q = V(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z))); const m = v.clone().sub(q); if (m.length() > 1e-5) { m.normalize(); p.setXYZ(i, q.x + m.x * r, q.y + m.y * r, q.z + m.z * r); n.setXYZ(i, m.x, m.y, m.z); } } return g; }
  function agent(id) {
    const hue = HUES[id], w = '#f5f3ee', d = '#2c3038', g = new THREE.Group();
    const head = new THREE.Mesh(merge([
      [rounded(.86, 1.02, .66, .16), w, 0, .62, 0], [rounded(.90, .20, .70, .09), hue, 0, .30, 0], [rounded(.16, .74, .5, .07), w, .52, .58, 0], [rounded(.16, .74, .5, .07), w, -.52, .58, 0], [rot(cyl(.12, .12, 1.26), 0, Math.PI / 2), d, 0, .70, 0],
      [rot(cyl(.30, .34, .34, 32), Math.PI / 2), w, 0, .72, .42], [rot(cyl(.315, .315, .06, 32), Math.PI / 2), hue, 0, .72, .60], [rot(cyl(.25, .25, .05, 32), Math.PI / 2), '#0c0e14', 0, .72, .625],
      [rot(cyl(.055, .055, .74, 10), 0, Math.PI / 2), d, 0, 1.36, 0], [cyl(.045, .045, .26, 10), d, .33, 1.24, 0], [cyl(.045, .045, .26, 10), d, -.33, 1.24, 0],
      [rounded(.46, .26, .05, .03), '#11151c', 0, .74, -.335], [cyl(.05, .05, .05, 10), '#ff4b2b', .30, .40, .345], [cyl(.022, .022, .5, 6), d, .30, 1.5, -.2], [new THREE.SphereGeometry(.055, 10, 8), hue, .30, 1.76, -.2],
    ]), lit());
    const eye = new THREE.Mesh(new THREE.CircleGeometry(.20, 28), new THREE.ShaderMaterial({ uniforms: { h: { value: new THREE.Color(hue) }, l: { value: new THREE.Vector2() }, b: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 h; uniform vec2 l; uniform float b; void main(){ float r=length(u)*2.; vec2 q=u-l*.12; float i=length(q)*2.; vec3 c=mix(vec3(.03,.04,.07),h*.55,smoothstep(1.,.35,r)); c=mix(c,h*1.2+.25,smoothstep(.50,.42,i)*(.55+.45*b)); c=mix(c,vec3(.01),smoothstep(.27,.21,i)); c+=smoothstep(.13,.05,length(u-vec2(-.14,.17)))*.95; c+=smoothstep(.07,.03,length(u-vec2(.16,-.14)))*.4; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n }' })); eye.position.set(0, .72, .655); head.add(eye);
    const hub = new THREE.Mesh(merge([[cyl(.34, .40, .16), d, 0, 0, 0], [cyl(.10, .10, .40), '#c9ccd0', 0, .18, 0]]), lit()); g.add(hub, head);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 28, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { h: { value: new THREE.Color(hue) }, a: { value: 0 } }, vertexShader: 'varying float z; void main(){ z=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float z; uniform vec3 h; uniform float a; void main(){ gl_FragColor=vec4(h+.2,a*(.12+.5*pow(1.-z,2.))); }' })); beam.renderOrder = 7; head.add(beam); beam.position.set(0, .72, .66); beam.visible = false;
    const seg = new THREE.InstancedMesh(cyl(1, .74, 1, 10).translate(0, .5, 0), lit({ vertexColors: false, color: '#f1eee6' }), 6), joint = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), lit({ vertexColors: false, color: '#363b45' }), 6); seg.frustumCulled = joint.frustumCulled = false;
    return { g, head, hub, eye, beam, seg, joint, feet: [0, 1, 2].map(i => ({ a: i / 3 * Math.PI * 2 + .5, p: V(0, 0, 0), from: V(0, 0, 0), to: V(0, 0, 0), k: 1 })), started: false };
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(1, 1, 1);
  const strut = (im, i, a, b, r) => { const d = b.clone().sub(a), l = d.length(); Q.setFromUnitVectors(UP, d.divideScalar(l)); im.setMatrixAt(i, M.compose(a, Q, S.set(r, l, r))); };
  function legs(r, at, face, dt) {
    const hub = V(at.x, at.y + 1.72, at.z); let busy = r.feet.some(f => f.k < 1);
    r.feet.forEach((f, i) => {
      const want = V(at.x + Math.cos(f.a + face) * .92, at.y + .02, at.z + Math.sin(f.a + face) * .92); if (!r.started || Math.abs(f.p.y - want.y) > .3) { f.p.copy(want); f.k = 1; }
      if (f.k >= 1 && !busy && f.p.distanceTo(want) > .34) { f.from.copy(f.p); f.to.copy(want).add(want.clone().sub(f.p).multiplyScalar(.55)); f.k = 0; busy = true; }
      if (f.k < 1) { f.k = Math.min(1, f.k + dt * 8.5); f.p.lerpVectors(f.from, f.to, f.k); f.p.y = at.y + .02 + Math.sin(f.k * Math.PI) * .34; }
      const root = V(hub.x + Math.cos(f.a + face) * .30, hub.y - .05, hub.z + Math.sin(f.a + face) * .30), dir = V(f.p.x - at.x, 0, f.p.z - at.z).normalize(), knee = root.clone().lerp(f.p, .45).add(dir.multiplyScalar(.36)); knee.y += .12;
      strut(r.seg, i * 2, root, knee, .085); strut(r.seg, i * 2 + 1, knee, f.p, .068);
      r.joint.setMatrixAt(i * 2, M.compose(knee, Q.identity(), S.set(.115, .115, .115))); r.joint.setMatrixAt(i * 2 + 1, M.compose(f.p, Q.identity(), S.set(.12, .06, .12)));
    }); r.started = true; r.seg.instanceMatrix.needsUpdate = r.joint.instanceMatrix.needsUpdate = true; r.hub.position.copy(hub); return hub;
  }

  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  class Crew {
    constructor() {
      this.group = new THREE.Group(); this.m = [];
      ['bettina', 'teo', 'oluchi'].forEach((k, i) => { const p = person(k); this.group.add(p.mesh); this.m.push({ kind: 'person', id: i, p }); });
      for (let i = 3; i < 6; i++) { const a = agent(i); this.group.add(a.g, a.seg, a.joint); this.m.push({ kind: 'agent', id: i, a }); }
      for (const m of this.m) { m.pos = V(0, BASE, 0); m.face = 0; m.hand = V(0, 0, 0); m.top = V(0, 0, 0); m.v = 0; m.glance = 0; }
      // a soft dark patch under each pair of feet
      this.sh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv-.5; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ gl_FragColor=vec4(.12,.12,.20,.42*smoothstep(.5,.05,length(u))); }' }), 6); this.sh.frustumCulled = false; this.sh.renderOrder = 1; this.group.add(this.sh);
    }
    // each member: { x, y, z, face (direction they look, as an angle in the xz plane), pose, eye: 0..1 }
    update(want, t, dt) {
      want.forEach((w, i) => {
        const m = this.m[i], dx = w.x - m.pos.x, dz = w.z - m.pos.z, d = Math.hypot(dx, dz); if (w.snap || d > 9) { m.pos.set(w.x, w.y, w.z); m.face = w.face; if (m.a) m.a.started = false; } const k = 1 - Math.exp(-dt * 12); m.pos.x += dx * k; m.pos.z += dz * k; m.pos.y = w.y;
        const sp = dt > 0 ? Math.min(1, d * k / dt / 3.2) : 0; m.v += (sp - m.v) * (1 - Math.exp(-dt * 10)); const moving = m.v > .12, face = moving && d > .02 ? Math.atan2(dz, dx) : w.face; m.face += wrap(face - m.face) * (1 - Math.exp(-dt * 9));
        if (m.p) { m.p.mesh.position.copy(m.pos); m.p.mesh.rotation.y = Math.PI / 2 - m.face; animate(m.p, moving ? 'stand' : w.pose, m.v, t, dt, i); const h = SIZE * m.p.h; m.hand.set(m.pos.x + Math.cos(m.face) * .35, m.pos.y + h * .98, m.pos.z + Math.sin(m.face) * .35); m.top.set(m.pos.x, m.pos.y + h * 1.62, m.pos.z); }
        else { const r = m.a, hub = legs(r, m.pos, m.face, dt), bob = Math.sin(t * 2.1 + i) * .025; r.head.position.set(hub.x, hub.y + .34 + bob, hub.z); const tilt = w.pose === 'look' ? .16 + Math.sin(t * 2.6 + i) * .12 : w.pose === 'doubt' ? Math.sin(t * 3) * .1 : w.pose === 'read' ? .3 : .02; r.head.rotation.set(0, 0, 0); r.head.rotateY(Math.PI / 2 - m.face + (w.pose === 'look' ? Math.sin(t * 1.9 + i * 2) * .16 : w.pose === 'doubt' ? Math.sin(t * 1.4) * .5 : 0)); r.head.rotateX(tilt); if (w.pose === 'doubt') r.head.rotateZ(.22);
          const on = w.pose === 'look' && !moving; r.beam.visible = on; r.beam.scale.set(.75, 1.15, 1.75); r.beam.material.uniforms.a.value = .75; r.eye.material.uniforms.b.value = on ? 1 : .4; r.eye.material.uniforms.l.value.set(Math.sin(t * .7 + i) * .5, Math.sin(t * .9 + i) * .3); m.hand.set(hub.x, hub.y + .20, hub.z); m.top.set(hub.x, hub.y + 1.7, hub.z); }
        this.sh.setMatrixAt(i, M.compose(V(m.pos.x, m.pos.y + .03, m.pos.z), Q.identity(), S.set(m.p ? .85 : 1.2, 1, m.p ? .85 : 1.2)));
      }); this.sh.instanceMatrix.needsUpdate = true;
    }
  }
  return { Crew, SIZE };
};
