// The tower: geometry, light and air. makeWorld(THREE, extras) builds everything and hands back what the game moves.
(function () {
  window.makeWorld = function (THREE, { RoundedBoxGeometry, mergeGeometries }) {
    const FH = 3.3, RW = 9, RD = 6, SHX = -1.95;             // storey height, room width and depth, left edge of the lift shaft
    const C = h => new THREE.Color(h);
    const L = h => { const c = C(h); return [c.r, c.g, c.b]; };  // linear

    // ---------------------------------------------------------------- shared light
    const sky = { uSun: { value: new THREE.Vector3(0, .4, -1) }, uSunCol: { value: C('#ffd9a0') }, uTop: { value: C('#7fb6e6') }, uHor: { value: C('#ffe6c4') },
      uAmb: { value: C('#ffffff') }, uDay: { value: 1 }, uTime: { value: 0 }, uRays: { value: 1 } };
    const NOISE = `float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}`;
    const TONE = `vec3 tone(vec3 c){c=max(c,0.)*1.12;c=c*(1.+c*.16)/(1.+c*.32);float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,1.1),0.);return pow(c,vec3(1./2.2));}`;
    const SKYF = `uniform vec3 uSun,uSunCol,uTop,uHor,uAmb;uniform float uDay,uTime,uRays;
      vec3 skyCol(vec3 d){float h=clamp(d.y*1.7+.06,0.,1.);float k=pow(h,.7);vec3 c=mix(uHor,uTop,smoothstep(0.,1.,k));c+=(vec3(.10,.16,.14)*uDay+vec3(.02,.0,.05))*4.*k*(1.-k);float s=max(dot(d,uSun),0.);
        c+=uSunCol*(pow(s,9.)*.24+pow(s,70.)*.5);return c;}`;
    const WIN = `uniform vec4 uWin;uniform vec4 uWin2;
      float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
      float sdWin(vec2 p){ // signed distance to the window holes; negative is open air
        float k=uWin.x;vec2 q=p;
        if(k<1.5){q.x=mod(p.x-uWin2.x+uWin.z*.5,uWin.z)-uWin.z*.5;q.y-=uWin.w;return length(q)-uWin.y;}
        if(k<2.5){q.x=mod(p.x-uWin2.x+uWin.z*.5,uWin.z)-uWin.z*.5;q.y-=uWin2.y;return rbox(q,vec2(uWin.y,uWin.w),uWin.y);}
        if(k<3.5){q=mod(p-uWin2.xy+uWin.z*.5,uWin.z)-uWin.z*.5;float d=length(q)-uWin.y;return max(d,rbox(p-vec2(4.5,1.5),vec2(4.2,1.22),.3));}
        if(k<4.5){return min(length(p-uWin2.xy)-uWin.y,length(p-uWin2.zw)-uWin.z);}
        if(k<5.5){q.y+=sin(p.x*1.1+uWin2.x)*.2;return min(rbox(q-vec2(4.5,uWin.w),vec2(4.15,uWin.y),uWin.y),rbox(q-vec2(4.5,uWin.w-uWin.z),vec2(4.15,uWin.y*.55),uWin.y*.55));}
        if(k<6.5){q.x=mod(p.x-uWin2.x+uWin.z*.5,uWin.z)-uWin.z*.5;float a=rbox(q-vec2(0.,uWin.w*.5-.3),vec2(uWin.y,uWin.w*.5+.3),uWin.y);return max(a,.06-p.y);}
        q=mod(p-uWin2.xy+vec2(uWin.z,uWin.w)*.5,vec2(uWin.z,uWin.w))-vec2(uWin.z,uWin.w)*.5;return max(rbox(q,vec2(uWin.y,uWin2.z),.24),rbox(p-vec2(4.5,1.5),vec2(4.3,1.3),.3));}`;

    // One shader lights every room: box shading, globe lamps, sun through that room's own windows, light shafts, polished floors.
    const VERT = `attribute vec3 color;attribute vec4 aux;varying vec3 vP,vN,vC;varying vec4 vA;
      void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=color;vA=aux;gl_Position=projectionMatrix*viewMatrix*w;}`;
    const FRAG = `precision highp float;varying vec3 vP,vN,vC;varying vec4 vA;
      uniform vec3 uO,uSize;uniform vec4 uLamp[6];uniform vec3 uLampCol;uniform float uOn[6];uniform float uLit,uOpen,uGlow;uniform vec3 uBounce;
      ${SKYF}${NOISE}${TONE}${WIN}
      float sunThrough(vec3 p){float t=(-uSize.z-p.z)/min(uSun.z,-.05);if(t<0.)return 0.;vec2 q=p.xy+uSun.xy*t;if(q.x<0.||q.x>uSize.x||q.y>uSize.y)return 0.;
        float e=.018+t*.012;return 1.-smoothstep(-e,e,sdWin(q));}
      void main(){vec3 n=normalize(vN),p=vP-uO,V=normalize(cameraPosition-vP),alb=vC;float reveal=0.;
        if(vA.w>.5&&vA.w<1.5){float d=sdWin(p.xy);if(d<0.){vec3 r=-V;vec2 q=p.xy+r.xy*(.42/max(-r.z,.05));float d2=sdWin(q);if(d2<0.)discard;
            reveal=1.;vec2 g=vec2(sdWin(p.xy+vec2(.01,0.))-d,sdWin(p.xy+vec2(0.,.01))-d);n=normalize(vec3(-g,.001));alb*=1.12;}
          else{float f=smoothstep(.085,.075,d);alb=mix(alb,alb*1.22+.03,f);alb*=1.-.25*smoothstep(.03,.0,abs(d-.09));}}
        vec3 lo=p,hi=uSize-p;float zb=p.z+uSize.z;
        #define AO(dist,m) (1.-.34*exp(-max(dist,0.)*2.1)*(1.-max(dot(n,m),0.)))
        float ao=AO(lo.y,vec3(0,1,0))*AO(hi.y,vec3(0,-1,0))*AO(zb,vec3(0,0,1))*AO(lo.x,vec3(1,0,0))*AO(hi.x,vec3(-1,0,0))*vA.y;
        float deep=smoothstep(0.,uSize.z,-p.z);
        vec3 amb=uAmb*(.30+.34*max(n.z,0.)+.24*max(n.y,0.)+.1)*mix(1.,.66,min(deep,1.));
        amb+=uHor*uDay*.16*(.5-.5*n.z)*deep;
        amb*=1.-uOpen*.8;vec3 lam=vec3(0.),spec=vec3(0.);vec3 R=reflect(-V,n);
        for(int i=0;i<6;i++){vec3 d=uLamp[i].xyz-p;float r2=dot(d,d);vec3 l=d/sqrt(r2+.0001);float a=uLamp[i].w*uOn[i]/(1.+r2*.62);lam+=a*(.42+.58*max(dot(n,l),0.));
          if(vA.z>0.)spec+=vA.z*a*pow(max(dot(R,l),0.),60.)*5.;}
        lam*=uLampCol*uLit;spec*=uLampCol*uLit;
        float s=reveal>.5?smoothstep(-.1,.5,dot(n,uSun))*.9:sunThrough(p+n*.02)*smoothstep(.0,.2,dot(n,uSun));
        vec3 sun=uSunCol*s*uDay*2.1*(1.-uOpen*.85);
        vec3 li=(amb+lam)*ao+sun;
        vec3 col=alb*li+alb*alb*uBounce*(.55*(amb+lam)+vec3(.12)*uDay)*mix(1.,ao,.6);
        if(vA.z>0.&&n.y>.9){float f=vA.z*(.06+.94*pow(1.-max(dot(n,V),0.),4.));float t=(-uSize.z-p.z)/min(R.z,-.01);vec2 q=p.xy+R.xy*t;
          float d=sdWin(q);vec3 rc=mix(uBounce*.5*(amb+lam)+alb*amb*.2,skyCol(R)*1.1,(1.-smoothstep(-.05,.05,d))*step(0.,q.x)*step(q.x,uSize.x));col=mix(col,rc,clamp(f,0.,.7));}
        col+=spec;
        if(vA.x>0.){float e=1.-max(dot(n,V),0.);vec3 g=mix(alb,alb*vec3(1.,.62,.26),e*e*step(1.,vA.x));col=mix(col,g*(1.5+uGlow*.4),min(uLit,1.)*min(vA.x,1.));}
        if(uRays>0.){vec3 r=-V;vec3 c=cameraPosition-uO;float t0=max((0.-c.z)/r.z,0.);if(c.z<0.)t0=0.;vec3 a=c+r*t0;float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));float g=0.;
          for(int i=0;i<5;i++)g+=sunThrough(mix(a,p,(float(i)+j)/5.));
          g/=5.;float ln=min(length(p-a),14.);col+=uSunCol*uDay*g*ln*.040*uRays;}
        col*=1.+(h12(gl_FragCoord.xy)-.5)*.045;
        gl_FragColor=vec4(tone(col),1.);}`;

    // ---------------------------------------------------------------- building blocks
    function Bag() { const list = [];
      const put = (g, col, o = {}) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
        if (o.s) g.scale(...o.s); if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); if (o.at) g.translate(...o.at);
        const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new Float32Array(n * 4), l = L(col);
        for (let i = 0; i < n; i++) { c.set(l, i * 3); a[i * 4] = o.emit || 0; a[i * 4 + 1] = 1; a[i * 4 + 2] = o.gloss || 0; a[i * 4 + 3] = o.kind || 0; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aux', new THREE.BufferAttribute(a, 4)); list.push(g); return g; };
      return { list, put,
        box: (x, y, z, w, h, d, col, o) => put(new THREE.BoxGeometry(w, h, d), col, { at: [x, y, z], ...o }),
        rbox: (x, y, z, w, h, d, r, col, o) => put(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)), col, { at: [x, y, z], ...o }),
        ball: (x, y, z, r, col, o) => put(new THREE.SphereGeometry(r, 20, 14), col, { at: [x, y, z], ...o }),
        cyl: (x, y, z, r0, r1, h, col, o) => put(new THREE.CylinderGeometry(r0, r1, h, o && o.seg || 20), col, { at: [x, y, z], ...o }),
        tor: (x, y, z, R, r, col, o) => put(new THREE.TorusGeometry(R, r, 10, o && o.seg || 36, o && o.arc || Math.PI * 2), col, { at: [x, y, z], ...o }),
        lathe: (x, y, z, pts, col, o) => put(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), 22), col, { at: [x, y, z], ...o }),
        tube: (pts, r, col, o) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), o && o.n || 24, r, 8), col, o),
        mesh: m => { const g = mergeGeometries(list); list.forEach(x => x.dispose()); return new THREE.Mesh(g, m); } }; }

    const mats = [];
    function roomMat(o) {
      const u = { ...sky, uO: { value: new THREE.Vector3(...o.origin) }, uSize: { value: new THREE.Vector3(o.w || RW, o.h || 3, o.d || RD) }, uWin: { value: new THREE.Vector4(...o.win) }, uWin2: { value: new THREE.Vector4(...(o.win2 || [0, 0, 0, 0])) },
        uLamp: { value: Array.from({ length: 6 }, (_, i) => new THREE.Vector4(...(o.lamps[i] || [0, 0, 0, 0]))) }, uOn: { value: [1, 1, 1, 1, 1, 1] }, uLampCol: { value: C(o.lampCol || '#ffe2b0') }, uLit: { value: 1 }, uOpen: { value: 0 }, uGlow: { value: 0 }, uBounce: { value: C(o.bounce) } };
      const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: THREE.DoubleSide }); mats.push(m); return m;
    }
    // Floor with contact shadow baked from the furniture standing on it.
    function slab(b, w, d, col, gloss, occ, y = 0) {
      const g = new THREE.PlaneGeometry(w, d, Math.round(w * 7), Math.round(d * 7)); g.rotateX(-Math.PI / 2); const r = b.put(g, col, { at: [w / 2, y, -d / 2], gloss }), p = r.attributes.position, a = r.attributes.aux;
      for (let i = 0; i < p.count; i++) { let k = 1; for (const o of occ) { const dx = Math.max(Math.abs(p.getX(i) - o[0]) - o[2], 0), dz = Math.max(Math.abs(p.getZ(i) - o[1]) - o[3], 0); k *= 1 - (o[4] || .5) * Math.exp(-(dx * dx + dz * dz) * (o[5] || 9)); } a.setY(i, k); }
    }
    const shell = (b, w, d, h, wall, ceil) => {
      b.put(new THREE.PlaneGeometry(w, h), wall, { at: [w / 2, h / 2, -d], kind: 1 });
      b.put(new THREE.PlaneGeometry(d, h), wall, { ry: -Math.PI / 2, at: [w, h / 2, -d / 2] });
      b.put(new THREE.PlaneGeometry(w, d), ceil, { rx: Math.PI / 2, at: [w / 2, h, -d / 2] });
    };
    // An agent's place: a desk nobody sits at, a lit screen, a globe lamp, an empty chair.
    function station(b, occ, lamps, x, z, p, dir = 1, o = {}) {
      const c = p.furn, y = 0;
      b.lathe(x, y, z, [[.36, 0], [.34, .03], [.07, .1], [.05, .4], [.08, .66], [.2, .71]], c, { gloss: .3 }); b.rbox(x, .735, z, 1.18, .055, .66, .027, p.pale, { gloss: .5 });
      b.rbox(x - .1 * dir, 1.03, z - .14, .54, .4, .05, .02, '#241d3a', { ry: .12 * dir }); b.rbox(x - .1 * dir + .004 * dir, 1.03, z - .108, .47, .33, .01, .004, o.screen || '#bfe3ff', { ry: .12 * dir, emit: .75 }); b.cyl(x - .1 * dir, .8, z - .15, .03, .08, .12, '#241d3a');
      for (let i = 0; i < 4; i++) b.box(x - .1 * dir - .1 + (i % 2) * .03, 1.12 - i * .055, z - .098, [.22, .14, .27, .1][i], .016, .004, '#2b4a86', { ry: .12 * dir });
      const lx = x + .43 * dir; b.cyl(lx, .92, z, .012, .012, .34, p.metal || '#f3d79a'); b.cyl(lx, .77, z, .08, .09, .02, p.metal || '#f3d79a'); b.ball(lx, 1.17, z, .13, '#fff0c8', { emit: 1.1 }); if (lamps.length < 6) lamps.push([lx, 1.3, z + .1, o.power || .8]);
      if (!o.noChair) { const cz = z + .62, cx = x - .05 * dir; b.lathe(cx, 0, cz, [[.25, 0], [.23, .025], [.035, .07], [.03, .36], [.16, .42]], p.pale); b.lathe(cx, .4, cz, [[.0, 0], [.2, .02], [.27, .09], [.28, .17]], c); b.put(new THREE.SphereGeometry(.31, 18, 10, 0, Math.PI, .5, 1.15), c, { s: [1, 1.25, .55], at: [cx, .5, cz + .12] }); occ.push([cx, cz, .12, .12, .5, 14]); }
      occ.push([x, z, .28, .12, .45, 7]);
    }
    const plant = (b, occ, x, z, h, pot, leaf, seed = 1, y = 0) => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; b.lathe(x, y, z, [[.12, 0], [.2, .04], [.24, .34], [.2, .36], [.17, .3]], pot); occ && occ.push([x, z, .1, .1, .55, 11]);
      for (let i = 0; i < 9; i++) { const a = r() * 6.28, l = h * (.55 + r() * .5), out = .18 + r() * .45, tx = x + Math.cos(a) * out, tz = z + Math.sin(a) * out * .7, ty = y + .3 + l; b.tube([[x, y + .3, z], [x + (tx - x) * .25, y + .3 + l * .6, z + (tz - z) * .25], [tx, ty, tz]], .012, leaf[1], { n: 6 });
        const g = new THREE.SphereGeometry(1, 10, 6); b.put(g, i % 3 ? leaf[0] : leaf[1], { s: [.05 + h * .06, .17 + h * .1, .02], rz: (Math.cos(a)) * -.9, ry: a * .3, at: [tx, ty, tz] }); } };
    const globes = (b, lamps, pts, r, pow, H = 3, metal = '#f3d79a') => { for (const [x, y, z, k] of pts) { b.cyl(x, (H + y) / 2, z, .012, .012, H - y, metal, { seg: 6 }); b.ball(x, y, z, r * (k || 1), '#fff2cf', { emit: 1.15 }); if (lamps.length < 6) lamps.push([x, y - .1, z, pow]); } };

    const PAL = [
      { wall: '#f9b916', floor: '#f3a407', ceil: '#ffd350', furn: '#ef8a00', pale: '#fff0c0', dark: '#c96a00', key: '#f7b51a' },
      { wall: '#f27a1f', floor: '#e2600f', ceil: '#ff9a45', furn: '#c9430c', pale: '#ffe0bd', dark: '#a33208', key: '#f07a22' },
      { wall: '#d92e2b', floor: '#bd1a20', ceil: '#ef4e43', furn: '#8f0f1d', pale: '#ffd2c4', dark: '#6e0a18', key: '#dd3530' },
      { wall: '#f28aa5', floor: '#ea6c8f', ceil: '#ffb0c1', furn: '#d63a70', pale: '#fff0ee', dark: '#b52a5c', key: '#f183a2' },
      { wall: '#8a5bd0', floor: '#6f40b8', ceil: '#ab82e6', furn: '#4f2796', pale: '#f0e2ff', dark: '#3e1d7c', key: '#8c5fd2' },
      { wall: '#2d63cf', floor: '#1f4cb0', ceil: '#4d86ea', furn: '#17337f', pale: '#dceaff', dark: '#122a6b', key: '#3a72dc' },
      { wall: '#2f9d6a', floor: '#1f8154', ceil: '#54bd86', furn: '#12613f', pale: '#e6f8dd', dark: '#0d4d33', key: '#34a270' }
    ];
    const POS = [0, 1, 2, 3, 5, 6, 7];
    const WINS = [ [[6, .82, 2.25, 2.35], [1.55, 0, 0, 0]], [[7, .5, 1.34, 1.24], [1.0, .95, .44, 0]], [[2, .27, .9, 1.08], [.9, 1.55, 0, 0]], [[1, .72, 1.85, 1.62], [1.25, 0, 0, 0]], [[5, .5, 1.08, 2.0], [.4, 0, 0, 0]], [[3, .2, .62, 0], [.72, .62, 0, 0]], [[4, 1.22, 1.0, 0], [2.25, 1.62, 6.3, 1.55]] ];

    const DECOR = [
      (b, o, l, p) => { // front door
        for (let i = 0; i < 4; i++) b.tor(6.6, 1.5, -.02 - RD + .03, .0 + .32 + i * .3, .07, i % 2 ? p.ceil : p.furn, { seg: 44 });
        b.lathe(5.2, 0, -2.4, [[.95, 0], [1.02, .06], [.86, .5], [1.0, 1.0], [1.06, 1.05], [0, 1.06]], p.furn, { gloss: .3 }); b.cyl(5.2, 1.08, -2.4, 1.1, 1.1, .05, p.pale, { gloss: .5, seg: 40 }); o.push([5.2, -2.4, .8, .6, .55, 6]);
        b.rbox(4.9, 1.34, -2.5, .5, .36, .05, .02, '#241d3a'); b.rbox(4.9, 1.34, -2.47, .43, .29, .01, .004, '#bfe3ff', { emit: .7 }); b.cyl(5.75, 1.2, -2.4, .012, .012, .26, '#f3d79a'); b.ball(5.75, 1.43, -2.4, .14, '#fff0c8', { emit: 1.1 }); l.push([5.75, 1.5, -2.3, .8]);
        const s = []; for (let i = 0; i <= 10; i++) s.push([2 + i * .2 + 0, .27, -4.6 + Math.sin(i * .75) * .42]); b.tube(s, .27, p.furn, { n: 50 }); const s2 = s.map(q => [q[0], .62, q[2] - .26]); b.tube(s2, .17, p.dark, { n: 50 }); for (const q of s) o.push([q[0], q[2], .1, .1, .22, 6]);
        globes(b, l, [[1.3, 2.25, -2.2], [2.1, 2.52, -3.4, .8], [3.2, 2.2, -2.3, 1.15], [4.3, 2.5, -3.7, .8], [7.4, 2.3, -2.6]], .23, .85); plant(b, o, 8.3, -1.4, 1.3, p.pale, ['#e89a00', '#c97a00'], 5); plant(b, o, .55, -5.2, 1.2, p.pale, ['#e89a00', '#c97a00'], 9);
        b.rbox(4.5, .012, -1.2, 8.4, .02, 1.5, .01, p.pale, { gloss: .35 }); b.rbox(4.5, .016, -1.2, 8.1, .02, 1.2, .01, p.wall, { gloss: .5 }); },
      (b, o, l, p) => { // claims: drawers to the ceiling
        for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const z = -.5 - i * .6, y = .26 + j * .4; b.rbox(8.86, y, z, .24, .34, .52, .06, (i * 5 + j * 3) % 7 === 0 ? p.pale : (i + j) % 2 ? p.furn : p.wall); b.ball(8.72, y, z, .035, '#ffe2a8'); }
        station(b, o, l, 3.0, -3.5, p, 1); station(b, o, l, 5.0, -2.5, p, 1); station(b, o, l, 6.7, -4.0, p, -1);
        b.cyl(1.05, .5, -4.6, .5, .5, 1.0, p.furn, { seg: 28 }); for (let j = 0; j < 3; j++) b.cyl(1.05, 1.06 + j * .4, -4.6, .56 - j * .07, .56 - j * .07, .05, p.pale, { seg: 28 }); b.cyl(1.05, 1.4, -4.6, .05, .05, .9, p.dark); for (let i = 0; i < 24; i++) { const a = i / 8 * 6.28, j = (i / 8) | 0; b.box(1.05 + Math.cos(a) * (.46 - j * .07), 1.2 + j * .4, -4.6 + Math.sin(a) * (.46 - j * .07), .05, .24, .2, ['#ffe0bd', p.wall, '#fff6e4'][i % 3], { ry: -a }); } o.push([1.05, -4.6, .35, .35, .5, 7]);
        globes(b, l, [[1.8, 2.35, -2.2], [4.0, 2.35, -2.2], [6.2, 2.35, -2.2]], .2, .75); for (let i = 0; i < 5; i++) b.tor(1.8 + i * 1.8, 2.98, -3, .62, .09, p.furn, { rx: Math.PI / 2, seg: 30 }); },
      (b, o, l, p) => { // accounts: red columns, ledgers
        for (const x of [1.2, 4.1, 7]) { b.lathe(x, 0, -4.4, [[.42, 0], [.22, .22], [.19, 1.5], [.22, 2.6], [.7, 3.0]], p.furn, { gloss: .3 }); o.push([x, -4.4, .15, .15, .6, 7]); }
        for (let j = 0; j < 5; j++) { b.rbox(7.9, .35 + j * .56, -5.55, 2.1, .05, .5, .02, p.dark); for (let i = 0; i < 15; i++) { const h = .3 + ((i * 7 + j * 5) % 5) * .035; b.box(6.98 + i * .132, .38 + j * .56 + h / 2, -5.52, .1, h, .34, ['#8f0f1d', '#ffd2c4', '#d92e2b', '#f3b63c', '#6e0a18'][(i * 3 + j * 2) % 5]); } }
        b.rbox(4.6, .5, -1.9, 3.0, 1.0, .5, .22, p.furn, { gloss: .3 }); b.rbox(4.6, 1.03, -1.9, 3.2, .06, .66, .03, p.pale, { gloss: .5 }); o.push([4.6, -1.9, 1.4, .2, .6, 7]);
        for (let k = 0; k < 3; k++) { const x = 3.6 + k * 1.0; b.tube([[x - .3, 1.1, -1.9], [x - .3, 1.5, -1.9], [x + .3, 1.5, -1.9], [x + .3, 1.1, -1.9]], .02, '#f3d79a', { n: 12 }); for (let j = 0; j < 3; j++) { b.cyl(x, 1.17 + j * .12, -1.9, .008, .008, .6, '#f3d79a', { rz: Math.PI / 2, seg: 6 }); for (let i = 0; i < 5; i++) b.ball(x - .22 + i * .085 + (j * k % 2) * .04, 1.17 + j * .12, -1.9, .04, i % 2 ? p.wall : '#fff0e4'); } }
        station(b, o, l, 2.5, -3.3, p, 1); station(b, o, l, 5.7, -3.6, p, -1); globes(b, l, [[1.5, 2.3, -1.9], [3.2, 2.3, -1.9], [5.9, 2.3, -1.9], [7.6, 2.3, -1.9]], .19, .8); },
      (b, o, l, p) => { // kitchen
        for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) b.put(new THREE.SphereGeometry(.42, 18, 8, 0, 6.29, 0, 1.4), (i + j) % 2 ? p.ceil : p.pale, { s: [1, .5, 1], rx: Math.PI, at: [.5 + i, 3.02, -.6 - j * 1.1] });
        b.rbox(4.1, .74, -2.7, 4.2, .09, .95, .045, p.pale, { gloss: .5 }); for (const x of [2.6, 5.6]) b.lathe(x, 0, -2.7, [[.42, 0], [.38, .04], [.09, .16], [.09, .55], [.34, .7]], p.furn); o.push([4.1, -2.7, 1.8, .25, .4, 5]);
        for (let i = 0; i < 5; i++) { const x = 2.4 + i * .85; b.lathe(x, 0, -1.86, [[.17, 0], [.05, .06], [.05, .4], [.2, .46], [.19, .54], [0, .55]], i % 2 ? p.furn : '#e4503c'); o.push([x, -1.86, .06, .06, .5, 20]); b.lathe(x, .79, -2.5, [[0, .01], [.07, .01], [.15, .07], [.16, .08], [.07, .03], [0, .03]], i % 2 ? '#ffd350' : '#fff6e8'); }
        b.rbox(7.9, .48, -4.7, 2.0, .96, .9, .1, p.furn, { gloss: .3 }); b.rbox(7.9, .98, -4.7, 2.06, .05, .96, .02, '#fff0ee', { gloss: .4 }); o.push([7.9, -4.7, .9, .4, .6, 7]); b.lathe(7.5, 1.0, -4.7, [[.34, 0], [.36, .05], [.36, .44], [.39, .46], [.33, .45], [.3, .4], [0, .4]], '#c9cde0', { gloss: .3 }); b.lathe(8.35, 1.0, -4.7, [[.22, 0], [.24, .24], [.0, .24]], '#e4503c');
        b.cyl(4.2, 2.3, -4.6, .02, .02, 4.4, '#f3d79a', { rz: Math.PI / 2 }); for (let i = 0; i < 8; i++) { const x = 2.3 + i * .55, r = .13 + (i * 5 % 4) * .035; b.cyl(x, 2.15, -4.6, .008, .008, .3, '#f3d79a', { seg: 5 }); b.lathe(x, 1.72, -4.6, [[0, 0], [r, .01], [r * 1.05, .22], [r * .98, .22], [r * .9, .03], [0, .03]], ['#e4503c', '#ffd350', '#d63a70', '#c9cde0'][i % 4], { gloss: .3 }); }
        globes(b, l, [[1.5, 2.1, -2.7, 1.1], [2.9, 1.95, -2.7, 1.3], [4.3, 2.1, -2.7, 1.1], [5.7, 1.95, -2.7, 1.3]], .2, .85); plant(b, o, .6, -4.9, 1.1, '#fff6e8', ['#d63a70', '#b52a5c'], 3); },
      (b, o, l, p) => { // contracts: one page, forty metres long
        for (let i = 0; i < 16; i++) { const x = .3 + i * .56; b.rbox(x, 2.82 - Math.sin(i * .62) * .16, -3, .3, .34, 5.7, .14, i % 2 ? p.furn : p.wall); }
        const g = new THREE.PlaneGeometry(1, 1, 90, 1), P = g.attributes.position; const path = t => { const a = t * 6.6; return t < .82 ? [1.6 + t * 6.6, .93 + Math.sin(a * 2.1) * .035, 0] : [1.6 + .82 * 6.6 + Math.sin((t - .82) * 14) * .42, .93 - (t - .82) * 4.6, .1 + (t - .82) * 1.4]; };
        for (let i = 0; i < P.count; i++) { const t = P.getX(i) + .5, v = P.getY(i), q = path(t); P.setXYZ(i, q[0], q[1] + .02, -2.7 + v * .62 + q[2]); } g.computeVertexNormals(); b.put(g, '#fffaf0');
        for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) if ((i * 7 + j * 3) % 9) b.box(1.8 + i * .2, .975, -2.92 + j * .13, .14, .004, .028, '#6b4a9c');
        b.rbox(4.3, .86, -2.7, 5.7, .09, .86, .045, p.furn, { gloss: .4 }); for (const x of [2.1, 4.3, 6.5]) { b.rbox(x, .42, -2.7, .12, .8, .7, .05, p.dark); o.push([x, -2.7, .05, .35, .45, 8]); } o.push([4.3, -2.7, 2.6, .3, .32, 4]);
        b.cyl(1.35, 1.02, -2.7, .17, .17, .74, '#fffaf0', { rx: Math.PI / 2 }); for (let i = 0; i < 6; i++) { b.cyl(8.2, .3 + (i / 3 | 0) * .38, -4.2 + (i % 3) * .42 + (i / 3 | 0) * .2, .19, .19, 1.0, ['#fffaf0', '#f0e2ff'][i % 2], { rz: Math.PI / 2 }); } o.push([8.2, -3.8, .5, .6, .5, 7]);
        station(b, o, l, 3.1, -4.6, p, 1); station(b, o, l, 5.6, -4.7, p, -1); for (const [x, z] of [[2.2, -2.75], [4.4, -2.75], [6.4, -2.75]]) { b.cyl(x, 1.12, z - .3, .014, .014, .42, '#f3d79a'); b.ball(x, 1.42, z - .3, .16, '#fff0c8', { emit: 1.1 }); l.push([x, 1.5, z - .15, .85]); } plant(b, o, .6, -4.9, 1.25, p.pale, ['#6a3fc0', '#4f2796'], 11); },
      (b, o, l, p) => { // the agents
        for (let k = 0; k < 6; k++) { const x = 6.1 + k * .52; b.rbox(x, 1.32, -5.3, .46, 2.6, .8, .05, p.dark, { gloss: .3 }); for (let j = 0; j < 14; j++) { b.box(x, .28 + j * .165, -4.89, .36, .1, .02, '#1d3a8c'); for (let i = 0; i < 4; i++) if ((k * 5 + j * 3 + i * 7) % 5) b.box(x - .12 + i * .065, .28 + j * .165, -4.875, .022, .022, .01, ['#8ff0d0', '#ffd98a', '#8ff0d0', '#ff9a7a'][(k + j + i) % 4], { emit: 1.5 }); } } o.push([7.4, -5.3, 1.5, .4, .6, 7]);
        for (const [x, z, d] of [[2.6, -1.95, 1], [4.4, -1.95, 1], [6.2, -1.95, 1], [1.7, -3.6, 1], [3.5, -3.6, 1], [5.3, -3.6, 1], [8.0, -1.95, -1], [7.1, -3.6, 1]]) station(b, o, l, x, z, p, d, { power: 1 });
        for (let i = 0; i < 9; i++) b.tube([[.4 + i, 3, -.4], [.4 + i, 2.88, -1.2], [.4 + i + .2, 2.86, -3], [.4 + i, 2.9, -5.9]], .05, i % 2 ? p.furn : p.ceil, { n: 14 }); },
      (b, o, l, p) => { // you
        b.rbox(4.5, .012, -2.8, 6.4, .024, 3.2, .012, p.furn); for (let i = 0; i < 3; i++) b.tor(4.4, .03, -2.8, .5 + i * .38, .05, i % 2 ? p.pale : p.ceil, { rx: Math.PI / 2, s: [1, 1, 1], seg: 44 });
        b.rbox(4.6, .76, -3.0, 2.3, .09, 1.0, .045, p.pale, { gloss: .5 }); b.lathe(4.6, 0, -3.0, [[.6, 0], [.55, .05], [.12, .2], [.12, .5], [.6, .72]], p.dark, { gloss: .3 }); o.push([4.6, -3.0, .6, .3, .5, 6]);
        b.lathe(4.7, 0, -4.1, [[.34, 0], [.3, .03], [.05, .1], [.05, .4], [.2, .46]], p.pale); b.put(new THREE.SphereGeometry(.6, 24, 16, 0, 6.3, .0, 1.9), p.furn, { rx: 1.25, at: [4.7, 1.0, -4.0] }); b.ball(4.7, .62, -3.95, .34, '#f3b63c', { s: [1, .4, 1] , at: [4.7, .62, -3.95] }); o.push([4.7, -4.1, .2, .2, .5, 8]);
        for (let i = 0; i < 3; i++) b.rbox(5.2 + (i % 2) * .03, .82 + i * .035, -2.9, .34, .03, .44, .01, '#fffaf0'); b.cyl(3.8, 1.0, -3.0, .014, .014, .4, '#f3d79a'); b.ball(3.8, 1.3, -3.0, .18, '#fff0c8', { emit: 1.1 }); l.push([3.8, 1.4, -2.8, 1]);
        globes(b, l, [[1.6, 2.3, -2.2], [6.8, 2.2, -2.4, 1.3]], .24, .9); const lf = ['#7ed08a', '#1c6e48']; plant(b, o, .7, -4.8, 1.7, '#e6f8dd', lf, 21); plant(b, o, 1.3, -5.3, 1.2, '#f3b63c', lf, 4); plant(b, o, 7.4, -4.9, 1.8, '#e6f8dd', lf, 8); plant(b, o, 8.3, -3.8, 1.4, '#f3b63c', lf, 13); plant(b, o, 8.4, -1.6, 1.1, '#e6f8dd', lf, 17); plant(b, o, 6.5, -5.4, 1.1, '#e4503c', lf, 6); }
    ];

    const scene = new THREE.Scene(), rooms = [], halo = [];
    for (let f = 0; f < 7; f++) {
      const p = PAL[f], b = Bag(), occ = [], lamps = [], y = POS[f] * FH; DECOR[f](b, occ, lamps, p); shell(b, RW, RD, 3, p.wall, p.ceil); slab(b, RW, RD, p.floor, f === 6 ? .55 : .8, occ);
      const m = roomMat({ origin: [0, y, 0], win: WINS[f][0], win2: WINS[f][1], lamps, bounce: p.wall, lampCol: f === 5 ? '#ffe9c4' : '#ffdca4' }), me = b.mesh(m); me.position.y = y; scene.add(me); rooms.push({ mesh: me, mat: m, y, pal: p }); for (const q of lamps) halo.push([q[0], q[1] + y, q[2] + .15, f, 1.5]);
    }

    // ---------------------------------------------------------------- outside: frame, shaft, street, city, sky
    const EXV = `attribute vec3 color;attribute vec4 aux;varying vec3 vP,vN,vC;varying vec4 vA;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=color;vA=aux;gl_Position=projectionMatrix*viewMatrix*w;}`;
    const EXF = `precision highp float;varying vec3 vP,vN,vC;varying vec4 vA;uniform float uLit;${SKYF}${NOISE}${TONE}
      void main(){vec3 n=normalize(vN);vec3 V=normalize(cameraPosition-vP);float s=smoothstep(.0,.35,dot(n,uSun));
        vec3 l=uAmb*(.52+.3*max(n.z,0.)+.34*max(n.y,0.))+uSunCol*uDay*s*1.5;vec3 c=vC*l*vA.y;c*=.97+.06*vn(vP.xy*9.+vP.z*7.);
        float f=pow(1.-max(dot(n,V),0.),3.);c+=uSunCol*uDay*f*.1;c+=vA.x*vC*uLit*1.4;c*=1.+(h12(gl_FragCoord.xy)-.5)*.04;gl_FragColor=vec4(tone(c),1.);}`;
    const exLit = { value: 1 }, exMat = new THREE.ShaderMaterial({ vertexShader: EXV, fragmentShader: EXF, uniforms: { ...sky, uLit: exLit }, side: THREE.DoubleSide });
    { const b = Bag(), cream = '#f6e7d0', T = 8 * FH;
      for (let k = 0; k <= 8; k++) b.rbox((RW + SHX - .3) / 2 + 0, k * FH - .155, -RD / 2, RW - SHX + .6, .27, RD + .1, .04, cream);
      for (const x of [SHX - .16, RW + .16]) b.box(x, T / 2, -RD / 2, .32, T, RD + .06, cream);
      b.box(SHX / 2 + .0, T / 2, -2.75, -SHX, T, .1, '#efd9ba'); // back of the shaft
      for (let k = 0; k < 8; k++) if (k !== 4) { b.rbox(-.04, k * FH + 2.86, -1.2, .08, .22, 2.6, .02, cream); }
      for (const z of [-.42, -2.3]) b.cyl(-1.86, T / 2, z, .025, .025, T, '#b9913f', { seg: 8 });
      // roof
      b.rbox(3.5, T + .5, .04, RW - SHX + .6, .7, .14, .05, cream); b.cyl(1.4, T + 2.1, -3.6, 1.05, 1.05, 1.9, '#e4683c', { seg: 32 }); b.lathe(1.4, T + 3.05, -3.6, [[1.12, 0], [.6, .45], [0, .62]], '#c94f2a'); for (const [x, z] of [[.7, -3], [2.1, -3], [.7, -4.2], [2.1, -4.2]]) b.cyl(x, T + .6, z, .06, .06, 1.2, '#6b3a4a');
      for (let i = 0; i < 6; i++) { const x = 4.2 + i * .85, r = .5 + (i * 7 % 4) * .12; b.ball(x, T + .7 + r * .7, -2.6 - (i % 2) * .7, r, ['#4f9a5a', '#6fb35a', '#3b7f56'][i % 3], { s: [1, 1, 1], at: [x, T + .7 + r * .7, -2.6 - (i % 2) * .7] }); } b.cyl(8.5, T + 2.4, -2, .03, .05, 4.4, '#8a5a6a'); b.ball(8.5, T + 4.6, -2, .1, '#ff6a4d', { emit: 1.6 });
      // street
      b.box(3.5, -.42, 24, 160, .3, 60, '#d9b9a6'); b.box(3.5, -.3, 1.2, 13, .1, 2.4, '#f3dfc6'); b.box(3.5, -.36, -18, 200, .3, 26, '#c9a69a'); b.box(3.5, -.27, 5.2, 90, .02, 4.6, '#8a6f86'); for (let i = -14; i < 22; i++) b.box(i * 2.2, -.255, 5.2, 1.1, .02, .1, '#f3dfc6'); for (const z of [2.75, 7.7]) b.box(3.5, -.25, z, 90, .1, .16, '#f6e7d0');
      b.box(3.5, -.24, 1.1, 1.8 + 9, .06, 1.7, '#f9ecd6'); for (let i = 0; i < 5; i++) b.rbox(12.6 + i * .62, .12, 1.5, .5, .06, 1.3, .02, ['#e4503c', '#f3b63c', '#2f8f86'][i % 3]);
      for (const x of [-5.4, 12.6]) { b.cyl(x, 1.3, .8, .05, .08, 3.4, '#3f2d50'); b.ball(x, 3.15, .8, .28, '#fff0c8', { emit: 1.2 }); } for (const [x, s] of [[-8, 1.5], [-11.5, 1.9], [15.5, 1.7], [19, 1.4]]) { b.cyl(x, .8, -1, .12, .17, 2.4, '#7a4a3c'); for (const [a, c, r] of [[0, 2.4, 1], [-.7, 1.9, .75], [.7, 2, .8], [.1, 3.1, .7]]) b.ball(x + a * s * .7, c * s * .75 + .6, -1, r * s * .62, a ? '#5a9a58' : '#78b45e'); }
      scene.add(b.mesh(exMat)); }

    // The painted numerals in the shaft
    function textPlane(w, h, px, paint) { const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const redo = () => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.save(); paint(x, c.width, c.height); x.restore(); t.needsUpdate = true; }; redo(); return { t, redo, g: new THREE.PlaneGeometry(w, h) }; }
    const flat = (t, o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...sky, t: { value: t }, uE: { value: o.e || 0 }, uA: { value: 1 } }, vertexShader: `varying vec2 v;varying vec3 vP;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `precision highp float;varying vec2 v;varying vec3 vP;uniform sampler2D t;uniform float uE,uA;${SKYF}${TONE}void main(){vec4 c=texture2D(t,v);vec3 k=pow(c.rgb,vec3(2.2));k*=mix(uAmb*1.06,vec3(1.35),uE);gl_FragColor=vec4(tone(k),c.a*uA);}` });
    const numerals = [];
    for (let f = 0; f < 7; f++) { const tp = textPlane(1.9, 3, 130, (x, w, h) => { x.fillStyle = PAL[f].key; x.fillRect(0, 0, w, h); x.fillStyle = PAL[f].dark; x.globalAlpha = .28; x.fillRect(0, h * .9, w, h * .1); x.globalAlpha = 1; x.fillStyle = '#fff3dc'; x.font = `900 ${h * .78}px Gabarito, "Arial Rounded MT Bold", Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(String(f), w * .5, h * .76); }); const m = new THREE.Mesh(tp.g, flat(tp.t)); m.position.set(SHX / 2, POS[f] * FH + 1.5, -2.68); scene.add(m); numerals.push(tp); }

    // City and sky
    const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { ...sky, uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uNight: { value: 0 } },
      vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `precision highp float;varying vec2 v;uniform mat4 uInv;uniform vec3 uCam;uniform float uNight;${SKYF}${NOISE}${TONE}
        void main(){vec4 p=uInv*vec4(v,1.,1.);vec3 d=normalize(p.xyz/p.w-uCam);vec3 c=skyCol(vec3(d.x,d.y*1.5,d.z));float s=dot(d,uSun);c+=uSunCol*smoothstep(.99955,.99975,s)*2.4*max(uDay,.0);
          vec2 q=d.xy/max(-d.z,.2);float b=vn(vec2(q.x*2.2+uTime*.004,q.y*11.))*.6+vn(vec2(q.x*5.+9.-uTime*.006,q.y*26.))*.4;c=mix(c,uHor*1.12+uSunCol*.08*uDay,smoothstep(.5,.86,b)*.5*smoothstep(-.1,.25,d.y+.12));
          vec2 g=floor(q*90.),gf=fract(q*90.)-.5;float st=step(.988,h12(g))*(1.-smoothstep(.02,.09,length(gf)));c+=st*uNight*.55*smoothstep(.02,.2,d.y);gl_FragColor=vec4(tone(c),1.);}` })); skyMesh.frustumCulled = false; skyMesh.renderOrder = -10; scene.add(skyMesh);
    const cityU = { uNight: { value: 0 } }; { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); const N = 170, im = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { ...sky, uNight: cityU.uNight }, vertexShader: `varying vec3 vP,vN;varying float vS;varying vec3 vL;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vS=fract(instanceMatrix[3].x*3.17+instanceMatrix[3].z*1.31);vP=w.xyz;vN=normal;vL=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: `precision highp float;varying vec3 vP,vN,vL;varying float vS;uniform float uNight;${SKYF}${NOISE}${TONE}void main(){vec3 n=normalize(vN);vec3 base=mix(vec3(.82,.5,.42),vec3(.52,.42,.68),vS);base=mix(base,vec3(.9,.72,.5),step(.72,vS));
          vec3 c=base*(uAmb*(.42+.25*n.z+.3*max(n.y,0.))+uSunCol*uDay*smoothstep(0.,.4,dot(n,uSun))*.9);float far=smoothstep(26.,170.,-vP.z);
          vec2 w=vec2(vL.x+vL.z,vL.y);vec2 id=floor(w/vec2(1.25,1.5)),q=fract(w/vec2(1.25,1.5));float in_=step(.24,q.x)*step(q.x,.76)*step(.22,q.y)*step(q.y,.74)*step(abs(n.y),.5);float on=step(.62,h12(id+vS*70.));
          c=mix(c,c*.72+uHor*.1,in_*.6);c+=in_*on*uNight*vec3(1.,.66,.3)*1.2;vec3 d=normalize(vP-cameraPosition);c=mix(c,mix(uHor,skyCol(vec3(d.x,max(d.y,0.),d.z)),.5),far*.9);gl_FragColor=vec4(tone(c),1.);}` }), N);
      let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, M = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const z = -24 - Math.pow(r(), 1.3) * 140, x = (r() - .5) * (70 + -z * 1.5), h = (4 + r() * r() * 22) * (1 + -z * .006); M.makeScale(3 + r() * 6, h, 3 + r() * 6).setPosition(x + 3, -.6, z); im.setMatrixAt(i, M); } im.frustumCulled = false; scene.add(im); cityU.mesh = im; }

    // ---------------------------------------------------------------- the lift
    const lift = new THREE.Group(); const liftMat = new THREE.ShaderMaterial({ vertexShader: EXV, fragmentShader: EXF, uniforms: { ...sky, uLit: { value: 1 } }, side: THREE.DoubleSide });
    { const b = Bag(), br = '#d99a2b', x0 = -1.8, x1 = -.12, z0 = -.32, z1 = -2.2, h = 2.62; b.rbox((x0 + x1) / 2, .03, (z0 + z1) / 2, x1 - x0, .1, z0 - z1, .04, '#5a2440'); b.rbox((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0 + .04, .14, z0 - z1 + .04, .06, br); b.rbox((x0 + x1) / 2, h - .08, (z0 + z1) / 2, 1.1, .05, 1.1, .02, '#fff2cf', { emit: 1.2 });
      for (const x of [x0 + .02, x1 - .02]) for (const z of [z0 - .02, z1 + .02]) b.cyl(x, h / 2, z, .035, .035, h, br, { seg: 10 }); for (const y of [.95, 1.02]) { b.cyl((x0 + x1) / 2, y, z1 + .03, .018, .018, x1 - x0, br, { rz: Math.PI / 2, seg: 8 }); b.cyl(x0 + .03, y, (z0 + z1) / 2, .018, .018, z0 - z1, br, { rx: Math.PI / 2, seg: 8 }); }
      b.rbox(x0 + .12, 1.15, z0 - .1, .1, .34, .06, .03, br); b.ball(x0 + .12, 1.22, z0 - .06, .03, '#ff6a4d', { emit: 1.2 }); b.ball(x0 + .12, 1.1, z0 - .06, .03, '#fff2cf', { emit: .8 });
      for (const x of [-1.05, -.87]) b.cyl(x, h + 15, -1.25, .014, .014, 30, '#4a3a4a', { seg: 6 }); lift.add(b.mesh(liftMat)); scene.add(lift);
      const gm = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 2.5), new THREE.MeshBasicMaterial({ color: '#cfe8f2', transparent: true, opacity: .13, depthWrite: false })); gm.position.set(-.96, 1.32, z1); lift.add(gm); }

    // ---------------------------------------------------------------- the wall between 3 and 4
    const gapU = { uStage: { value: 0 }, uOpen: { value: 0 }, uPulse: { value: 0 } };
    const gapWall = new THREE.Mesh(new THREE.PlaneGeometry(RW, 3, 1, 1), new THREE.ShaderMaterial({ transparent: true, uniforms: { ...sky, ...gapU }, vertexShader: `varying vec2 v;varying vec3 vP;void main(){v=position.xy+vec2(4.5,1.5);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `precision highp float;varying vec2 v;varying vec3 vP;uniform float uStage,uOpen,uPulse;${SKYF}${NOISE}${TONE}
        float rb(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
        void main(){vec2 p=v;if(p.x<uOpen*9.4+(vn(vec2(p.y*2.,3.))-.5)*.0)discard;
          vec2 bs=vec2(.46,.17);float row=floor(p.y/bs.y);vec2 q=vec2(p.x+mod(row,2.)*.23,p.y);vec2 id=floor(q/bs),f=fract(q/bs)*bs;float m=min(min(f.x,bs.x-f.x),min(f.y,bs.y-f.y));
          vec3 brick=mix(vec3(.62,.42,.36),vec3(.74,.54,.44),h12(id))*(.86+.2*vn(p*14.));vec3 c=mix(vec3(.66,.56,.5),brick,smoothstep(.006,.02,m));c*=.9+.2*vn(p*2.3);
          float hole=rb(p-vec2(1.35,1.12),vec2(.78,1.12),.06);float lit=0.;vec3 warm=vec3(1.,.66,.28);
          vec3 li=uAmb*.78*(.72+.28*smoothstep(0.,.5,min(p.y,3.-p.y)));
          if(uStage>.5&&hole<0.){ if(uStage<1.5){float w=vn(vec2(p.x*5.+sin(uTime*.7+p.y*2.)*.5,p.y*1.4+uTime*.18));c=vec3(.78,.82,.86)*(.7+.5*w);lit=.32+.5*w*(1.-abs(p.y-1.)*.4);lit*=.9+.25*sin(uTime*.9);float sh=smoothstep(.34,.2,length((p-vec2(1.35+.4*sin(uTime*.33),.75))*vec2(1.,.5)));lit*=1.-.62*sh;}
            else{float dr=rb(p-vec2(1.35,1.1),vec2(.7,1.06),.05);c=mix(vec3(.93,.84,.7),vec3(.88,.76,.6),step(.0,sin(p.x*22.)))*.8;lit=smoothstep(-.0,.05,dr)*(uStage>2.5?3.2:1.6);float pane=length(p-vec2(1.35,1.62))-.24;if(pane<0.){c=vec3(.95,.7,.4);lit=1.1+.25*sin(uTime*1.7);}c*=mix(1.,.55,step(abs(pane),.035));float kn=length(p-vec2(1.88,1.05))-.05;if(kn<0.)c=vec3(.9,.65,.2);}}
          float halo=exp(-max(hole,0.)*1.7)*step(.5,uStage)*(uStage<1.5?.16:uStage<2.5?.3:.75);
          if(uStage>2.5){float seam=min(min(p.y,3.-p.y),9.);lit+=exp(-seam*20.)*2.;halo+=exp(-seam*3.)*.5;for(int i=0;i<5;i++){float cx=2.9+float(i)*1.25;lit+=smoothstep(.02,.0,abs(p.x-cx-(vn(vec2(p.y*3.,float(i)*7.))-.5)*.3))*1.6;}}
          c=c*li+c*warm*halo*(1.6+uPulse)+warm*lit*(1.5-.45*min(uDay,1.));gl_FragColor=vec4(tone(c),1.);}` })); gapWall.position.set(4.5, 4 * FH + 1.5, -.02); scene.add(gapWall);
    { const b = Bag(), y = 4 * FH; for (let i = 0; i < 3; i++) b.cyl(5.8, y + 2.55 - i * .2, .07, .055, .055, 6.4, ['#c9785a', '#d9a05a', '#9a6a6a'][i], { rz: Math.PI / 2, seg: 10 }); b.tube([[8.4, y + 2.15, .07], [8.4, y + 1.2, .07], [8.4, y + .1, .07]], .055, '#9a6a6a', { n: 8 }); b.rbox(6.4, y + 1.1, .06, .9, .62, .1, .03, '#a9988f'); for (let i = 0; i < 5; i++) b.box(6.4, y + .9 + i * .1, .12, .74, .035, .02, '#6b5a5a'); const m = b.mesh(exMat); scene.add(m); gapWall.userData.pipes = m; }

    // ---------------------------------------------------------------- behind it
    const HALL = { d: 34, w: 9, h: 3 }; let hall;
    { const b = Bag(), occ = [], lamps = [], y = 4 * FH, D = HALL.d, con = '#fdf3ec', all = PAL; let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      shell(b, 9, D, 3, '#fbf0ea', '#f4e6e6'); b.put(new THREE.PlaneGeometry(D, 3), '#fbf0ea', { ry: Math.PI / 2, at: [0, 1.5, -D / 2] });
      for (let i = 0; i < 8; i++) { const z = -2 - i * 4; for (const x of [1.0, 8.0]) { b.lathe(x, 0, z, [[.34, 0], [.2, .14], [.18, 1.7], [.24, 2.4], [.95, 3.0]], con); occ.push([x, z, .12, .12, .55, 6]); } b.box(4.5, 2.93, z, 9, .16, .22, con); }
      // everything the floors above and below have been missing
      for (let i = 0; i < 14; i++) { const z = -3.2 - i * 1.98, side = i % 2 ? 1 : -1, p = all[(i * 3 + (i / 7 | 0)) % 7]; station(b, occ, [], 4.5 + side * (2.35 + r() * .55), z, { ...p, metal: '#e0b45a' }, -side, { noChair: i % 5 === 3 }); if (i % 3 === 0) plant(b, occ, 4.5 - side * 3.1, z - .6, 1 + r() * .7, all[(i + 2) % 7].key, ['#6fb35a', '#2f7a50'], 30 + i); if (i % 4 === 1) { const q = all[(i + 4) % 7]; b.rbox(4.5 - side * 3.0, .3, z - .4, .95, .42, 1.7, .2, q.furn); b.rbox(4.5 - side * 3.42, .66, z - .4, .26, .7, 1.7, .13, q.wall); occ.push([4.5 - side * 3, z - .4, .4, .7, .5, 7]); }
        if (i % 5 === 2) { const q = all[(i + 1) % 7]; b.rbox(4.5 + side * .1, .014, z, 3.0, .02, 1.7, .01, q.wall); b.rbox(4.5 + side * .1, .018, z, 2.5, .022, 1.2, .01, q.pale); } }
      for (let i = 0; i < 24; i++) { const z = -1.4 - i * 1.28, x = 4.5 + (r() - .5) * 5.4, yy = 2.2 + r() * .4; b.cyl(x, (3 + yy) / 2, z, .008, .008, 3 - yy, '#5a4a4a', { seg: 5 }); b.ball(x, yy, z, .09 + r() * .1, '#fff0c8', { emit: 1.2 }); }
      // washing lines of letters
      for (let k = 0; k < 5; k++) { const z = -5 - k * 5.6, pts = []; for (let i = 0; i <= 8; i++) pts.push([1 + i * .875, 2.62 - Math.sin(i / 8 * Math.PI) * .3, z]); b.tube(pts, .006, '#6b5a5a', { n: 16 }); for (let i = 1; i < 14; i++) if (r() > .2) { const t = i / 14, x = 1 + t * 7, yy = 2.62 - Math.sin(t * Math.PI) * .3; b.box(x, yy - .15, z, .2, .28, .004, ['#fffaf0', '#fdeec9', '#ffe0e4', '#e2f0ea'][i % 4], { ry: (r() - .5) * .5 }); } }
      slab(b, 9, D, '#ecd8d4', .9, occ);
      const m = roomMat({ origin: [0, y, 0], w: 9, h: 3, d: D, win: [4, 1.4, .001, 0], win2: [4.5, 1.54, -20, 0], lamps: [], bounce: '#c9a0c0', lampCol: '#ffd49a' }); hall = { mesh: b.mesh(m), mat: m, y }; hall.mesh.position.y = y; hall.mesh.visible = false; scene.add(hall.mesh); }

    // ---------------------------------------------------------------- people: flat drawings, standing in the light
    const PW = 1.1, PH = 2.1, texes = {}; function personTex(id) { if (texes[id]) return texes[id]; const c = document.createElement('canvas'); c.width = 536; c.height = 1024; const k = 1024 / 210; PEOPLE.draw(c.getContext('2d'), id, 268, 1024 - 4 * k, k); const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return texes[id] = t; }
    const pg = new THREE.PlaneGeometry(PW, PH); pg.translate(0, PH / 2 - .04, 0);
    function person(id) {
      const u = { ...sky, t: { value: personTex(id) }, uTint: { value: new THREE.Color(1, 1, 1) }, uRim: { value: 1 }, uA: { value: 1 }, uBob: { value: 0 }, uSeed: { value: Math.random() * 9 }, uShade: { value: 0 } }, g = new THREE.Group();
      const m = new THREE.Mesh(pg, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: u, vertexShader: `varying vec2 v;uniform float uTime,uSeed;void main(){v=uv;vec3 p=position;float h=max(p.y,0.);p.x+=sin(uTime*.9+uSeed*7.)*.006*h;p.y*=1.+sin(uTime*1.7+uSeed*5.)*.0022;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec3 uTint;uniform float uRim,uA,uShade;${SKYF}${TONE}void main(){vec4 c=texture2D(t,v);if(c.a*uA<.35)discard;vec3 k=pow(c.rgb/max(c.a,.01),vec3(2.2));float s=sign(uSun.x+.001);float e=c.a-texture2D(t,v+vec2(s*.013,.006)).a;
          k=k*uTint*1.32+uSunCol*max(e,0.)*uRim*uDay*.85;k*=1.-.22*smoothstep(.35,0.,v.y);gl_FragColor=vec4(tone(k),1.);}` })); g.add(m);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...sky, uA: u.uA }, vertexShader: `varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `precision highp float;varying vec2 v;uniform float uA;void main(){float d=length(v)*2.;gl_FragColor=vec4(.13,.03,.12,(1.-smoothstep(.1,1.,d))*.5*uA);}` })); sh.rotation.x = -Math.PI / 2; sh.scale.set(id === 'twins' ? 1.3 : .8, .5, 1); sh.position.y = .03; g.add(sh);
      const cast = new THREE.Mesh(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...sky, t: u.t, uA: u.uA }, vertexShader: `varying vec2 v;varying float vz;uniform vec3 uSun;void main(){v=uv;vec4 w=modelMatrix*vec4(position.x,.035,0.,1.);float L=min(1./max(uSun.y,.12),3.2);w.x-=uSun.x/max(-uSun.z,.3)*position.y*L*.5;w.z+=position.y*L*.5;vz=w.z;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `precision highp float;varying vec2 v;varying float vz;uniform sampler2D t;uniform float uA,uDay;void main(){if(vz>.02)discard;float a=texture2D(t,v).a;gl_FragColor=vec4(.18,.02,.12,a*.26*uA*uDay*(1.-v.y*.6));}` })); g.add(cast);
      g.userData = { id, u, body: m }; scene.add(g); return g;
    }
    const drop = g => { scene.remove(g); g.children.forEach(m => m.material.dispose()); };

    // Halos
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(halo.flatMap(h => h.slice(0, 3)), 3)); hg.setAttribute('floor', new THREE.Float32BufferAttribute(halo.map(h => h[3]), 1));
    const haloU = { uH: { value: 800 }, uOnF: { value: [1, 1, 1, 1, 1, 1, 1] } }; const halos = new THREE.Points(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: haloU, vertexShader: `attribute float floor;varying float vO;uniform float uH;uniform float uOnF[7];void main(){vO=0.;for(int i=0;i<7;i++)if(abs(float(i)-floor)<.5)vO=uOnF[i];vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=uH*projectionMatrix[1][1]*.95/gl_Position.w;}`, fragmentShader: `precision highp float;varying float vO;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),2.6);gl_FragColor=vec4(vec3(1.,.72,.36)*a*.42*vO,1.);}` })); halos.frustumCulled = false; scene.add(halos);

    // The sign, for the end
    const sign = textPlane(3.4, .82, 220, (x, w, h) => { x.font = `800 ${h * .74}px Gabarito, "Arial Rounded MT Bold", Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff4a1c'; for (const [b, l, c] of [[h * .3, 10, '#ff6a2a'], [h * .12, 6, '#ff9a5a']]) { x.shadowBlur = b; x.lineWidth = l; x.strokeStyle = c; x.strokeText('NOT TODAY', w / 2, h * .54, w * .92); } x.shadowBlur = 0; x.fillStyle = '#fff1d6'; x.fillText('NOT TODAY', w / 2, h * .54, w * .92); });
    return { THREE, scene, haloU, sky, rooms, lift, liftMat, gapWall, gapU, hall, HALL, PAL, POS, FH, person, drop, personTex, sign, flat, exLit, cityU, skyMesh, numerals, Bag, roomMat, exMat, EXV, EXF, textPlane, RoundedBoxGeometry };
  };
})();
