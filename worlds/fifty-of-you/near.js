// People at arm's length. Their detailed heads are heavy to make, so a worker makes them while you walk over;
// only the last few are kept. This also casts the one real shadow, from a lamp beside whoever you're with.
window.makeNear = function (THREE, paint, scene, gl) {
  const F = window.FIGURES, K = window.FACES_KIT, KEEP = 7, store = new Map(), waiting = new Map(); let worker = null, tick = 0;
  const KEYS = ['p', 'n', 'c', 'j', 'w', 't', 'm'];
  try {
    const src = window.PARTS.join('\n') + `
      onmessage = e => { const { key, spec } = e.data, S = FIGURES.figure(spec, true), out = { key, near: 1 }, move = [];
        for (const k of ${JSON.stringify(KEYS)}) { out[k] = new Float32Array(S[k]); move.push(out[k].buffer); } out.i = new Uint32Array(S.i); move.push(out.i.buffer);
        if (typeof OffscreenCanvas !== 'undefined') try { const c = FACES_KIT.paintFace(spec), f = new OffscreenCanvas(c.width, c.height), g = f.getContext('2d'); g.scale(1, -1); g.drawImage(c, 0, -c.height); out.skin = f.transferToImageBitmap(); move.push(out.skin); } catch (x) {}
        postMessage(out, move); };`;
    worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    worker.onmessage = e => { const spec = waiting.get(e.data.key); waiting.delete(e.data.key); if (spec) finish(e.data.key, spec, e.data, e.data.skin); };
    worker.onerror = () => { worker = null; const w = [...waiting]; waiting.clear(); for (const [k, s] of w) make(k, s); };
  } catch (e) { worker = null; }
  function finish(key, spec, S, skin) {
    const g = paint.geometry(S); let t; if (skin) { t = new THREE.Texture(skin); t.flipY = false; } else t = new THREE.CanvasTexture(K.paintFace(spec)); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
    store.set(key, { g, t, iris: paint.C(K.faceOf({ name: spec.name }).iris), used: tick }); trim();
  }
  function make(key, spec) { const S = F.figure(spec, true); S.near = 1; finish(key, spec, S); }
  function trim() { while (store.size > KEEP) { let old = null; for (const [k, v] of store) if (k !== 'you' && (!old || v.used < old[1].used)) old = [k, v]; if (!old || old[1].used >= tick - 2) return; old[1].g.dispose(); old[1].t.dispose(); store.delete(old[0]); } }
  const plain = spec => { const o = {}; for (const k in spec) if (k[0] !== '_' && k !== 'kid') o[k] = spec[k]; return o; };
  function ask(key, spec) { if (store.has(key) || waiting.has(key)) return; const s = plain(spec); if (worker) { waiting.set(key, s); worker.postMessage({ key, spec: s }); } else make(key, s); }

  // a few reusable bodies to put them on
  const slots = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), paint.nearSkin()), d = new THREE.Mesh(m.geometry, paint.depth()); for (const o of [m, d]) { o.frustumCulled = false; o.visible = false; } scene.add(m); return { m, d }; });
  const dark = new THREE.Scene(); slots.forEach(s => dark.add(s.d)); let n = 0;
  const target = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: new THREE.DepthTexture(1024, 1024) }), lamp = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 6), L = new THREE.Vector3(), side = new THREE.Vector3(), P = paint.port; P.uShade.value = target.depthTexture;
  return {
    begin() { tick++; n = 0; for (const s of slots) s.m.visible = s.d.visible = false; },
    ask, warm() { gl.compile(dark, lamp); },
    // show this person in detail this frame, if their figure is ready
    show(key, spec, row) { const it = store.get(key); if (!it) { ask(key, spec); return false; } it.used = tick; if (n >= slots.length) return false; const s = slots[n++]; s.m.geometry = s.d.geometry = it.g; const u = s.m.material.uniforms; u.uFace.value = it.t; u.uIris.value = it.iris; u.uRow.value = s.d.material.uniforms.uRow.value = row; s.m.visible = s.d.visible = true; return true; },
    get busy() { return waiting.size; }, ready: key => store.has(key),
    // hang the lamp up and to one side of the camera, and find out what it can't reach
    light(c, radius, cam, day, out) {
      if (!n) { P.uShadeOn.value = 0; return; }
      side.set(1, 0, 0).applyQuaternion(cam.quaternion); L.set(cam.position.x - c[0], 0, cam.position.z - c[2]).normalize(); L.multiplyScalar(.62).addScaledVector(side, .66); L.y = .62; L.normalize(); P.uLamp1.value.copy(L);
      P.uBack.value.set(c[0] - cam.position.x, 0, c[2] - cam.position.z).normalize().multiplyScalar(.75).addScaledVector(side, -.55).setY(.28).normalize();
      const U = paint.u; P.uLampC.value.copy(U.uKey.value).lerp(new THREE.Vector3(1, .86, .70), .45).multiplyScalar(out ? 1.05 : .92); P.uFill.value.copy(U.uSky.value).lerp(out ? U.uOut.value : U.uWindow.value, .42).multiplyScalar(out ? .85 : .62); P.uBackC.value.copy(U.uWindow.value).multiplyScalar(1.15);
      lamp.left = lamp.bottom = -radius; lamp.right = lamp.top = radius; lamp.position.set(...c).addScaledVector(L, 3); lamp.lookAt(...c); lamp.updateMatrixWorld(); lamp.updateProjectionMatrix();
      const s = gl.autoClear; gl.setRenderTarget(target); gl.autoClear = true; gl.render(dark, lamp); gl.setRenderTarget(null); gl.autoClear = s; P.uShadeOn.value = 1; P.uShadeM.value.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse);
    }
  };
};
