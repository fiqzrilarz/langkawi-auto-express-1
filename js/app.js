/* The scene itself: materials, assembly, camera, ramps, cutaway, separate decks, vehicles, walking. No page elements here. */
'use strict';
{
  const { mix, clamp, smooth } = LAE.V, { Bag, C, D } = LAE, T = THREE, both = fn => [1, -1].forEach(fn);
  const W = (x, y, z, o = new T.Vector3()) => o.set(x, z, -y);                    /* ship axes -> scene axes */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tick = () => new Promise(r => setTimeout(r, 0));
  const RAMP = { bow: { up: [-.857, .8], down: [.02, .11] }, stern: { up: [-.92, .92], down: [.045, .19] } };

  LAE.start = async (cv, report = () => {}) => {
    const coarse = matchMedia('(pointer: coarse)').matches, r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.localClippingEnabled = true;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .5, 8000), ship = new T.Group(); ship.rotation.x = -Math.PI / 2; scene.add(ship);

    /* ---------- materials ---------- */
    const plane = new T.Plane(new T.Vector3(0, 0, 1), 0), uGlow = { value: 0 }, uIn = { value: .3 }, uOpen = { value: 0 };
    /* daylight that reaches covered spaces, worked out from where a point lies in the ship: car deck, tunnel between the hulls, promenade, bays, forecastle rooms */
    const shaded = s => {
      s.uniforms.uOpen = uOpen; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vShip;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wq=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wq=instanceMatrix*wq;
        #endif
        wq=modelMatrix*wq;vShip=vec3(wq.x,-wq.z,wq.y);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vShip;uniform float uOpen;
        float cover(vec3 p,vec3 n){float a=abs(p.y),o=1.;
          if(p.x>.1&&p.x<25.6&&a<8.95&&p.z>-.1&&p.z<4.78){float f=max(25.4-p.x,0.),k=1.-smoothstep(3.,5.6,a);o=.1+.6*exp(-f/7.)*(.62+.5*max(n.x,0.)+.14*n.z)+.34*exp(-p.x/4.5)*k*(.6+.5*max(-n.x,0.));}
          else if(p.z<-.02&&p.x>.05&&p.x<56.2&&a<6.78-2.32*max(0.,1.-pow(max(p.x-33.,0.)/21.6,2.3))){float d=max(56.1-p.x,0.);o=.07+.93*exp(-d/2.3)+.3*exp(-p.x/3.);}
          else if(p.x>20.32&&p.x<25.3&&a<8.9&&p.z>4.84&&p.z<7.08)o=.28+.36*smoothstep(6.,8.9,a);
          else if(p.x>-.92&&p.x<8.1&&a>5.7&&a<8.9&&p.z>4.84&&p.z<7.1)o=.33+.36*smoothstep(6.4,8.9,a);
          else if(p.x>50.9&&p.x<56.26+.741*p.z&&a>3.12&&a<8.44-.235*(p.x-51.2)&&p.z<2.46&&p.z>-.05){
            /* under the forecastle platforms; the outside of the plating and the anchor pocket stay in the open */
            bool ext=(n.x>.3&&p.x>56.06+.741*p.z)||(n.y*sign(p.y)>.3&&a>8.19-.235*(p.x-51.2));
            if(p.y<-5.415&&p.y>-6.225&&p.x>55.335&&p.z<1.16)o=.62;else if(!ext)o=p.x>55.86?.05+.2*exp(-(p.x-55.86)/.3):a>5.25?.09+.5*exp(-max(p.x-51.5,0.)/1.5):.3+.5*exp(-(p.x-51.2)/2.);}
          else if(p.x>19.4&&p.x<24.6&&a<3.5&&p.z>7.2&&p.z<9.2)o=.55;
          return mix(min(o,1.),1.,uOpen);}`)
        .replace('#include <aomap_fragment>', 'vec3 nw=inverseTransformDirection(normal,viewMatrix);float cv=cover(vShip,vec3(nw.x,-nw.z,nw.y));reflectedLight.indirectDiffuse*=cv;reflectedLight.indirectSpecular*=cv*cv;');
    }, cover = m => { m.onBeforeCompile = shaded; return m; };
    const finish = (m, fill) => { m.onBeforeCompile = s => {
      s.uniforms.uFill = fill; shaded(s);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uFill;
        float sh1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float sn1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh1(i),sh1(i+vec2(1,0)),f.x),mix(sh1(i+vec2(0,1)),sh1(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nfloat wx=vShip.x+vShip.y*.7;diffuseColor.rgb*=1.-.055*smoothstep(.45,.95,sn1(vec2(wx*2.3,vShip.z*.22)))-.05*sn1(vec2(wx*.21,vShip.z*.4+vShip.y*.3));
vec3 gn=normalize(cross(dFdx(vShip),dFdy(vShip)));if(abs(gn.z)>.98&&diffuseColor.g>diffuseColor.r*1.5&&diffuseColor.g>diffuseColor.b*1.15){float st=sn1(vShip.xy*vec2(.9,1.5))*.6+sn1(vShip.xy*4.3)*.28+sn1(vShip.xy*13.)*.12;diffuseColor.rgb*=1.-.2*smoothstep(.56,.66,st)-.07*smoothstep(.3,.5,1.-st);}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uFill;');
    }; return m; };
    const base = { vertexColors: true, side: T.DoubleSide, clippingPlanes: [] }, zero = { value: 0 }, std = o => new T.MeshStandardMaterial({ ...base, ...o });
    const M = LAE.MAT = {
      paint: finish(std({ roughness: .52 }), zero), indoor: finish(std({ roughness: .62 }), uIn), decal: cover(std({ roughness: .5, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 })),
      glass: std({ side: T.FrontSide, roughness: .06, metalness: .25, transparent: true, opacity: .87, emissive: 0xffd9a0, emissiveIntensity: 0 }), glassBridge: std({ side: T.FrontSide, roughness: .05, metalness: .25, transparent: true, opacity: .66, emissive: 0xbfe0d0, emissiveIntensity: 0 }),
      lamp: new T.MeshBasicMaterial({ ...base }), cap: std({ roughness: .55, vertexColors: false, color: 0x17181a }), body: cover(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .3, metalness: .05 })), detail: cover(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .22 })),
      cloth: std({ roughness: .8 })
    };
    const cutMats = [M.paint, M.indoor, M.decal, M.glass, M.glassBridge, M.lamp, M.cap, M.cloth];

    /* ---------- assembly: five storeys that can be pulled apart ---------- */
    const L = {}; ['badan', 'dek1', 'dek2', 'dek3', 'atas'].forEach(k => { L[k] = new T.Group(); L[k].name = 'aras:' + k; ship.add(L[k]); });
    const steps = [['badan kembar', L.badan, ['buildHull', 'buildBulbs', 'buildThruster', 'buildDrive', 'buildMarks']], ['geladak kereta', L.dek1, ['buildDeck', 'buildBulwark', 'buildForecastle', 'buildAnchor', 'buildBowRamp', 'buildSternRamp']], ['dinding sisi dan buritan', L.dek1, ['buildShell', 'buildLivery', 'buildTransom', 'buildCasing']],
      ['dek 2', L.dek2, ['buildDeck2', 'buildRafts', 'buildSaloon2', 'buildFront', 'buildCheek', 'buildFunnels', 'buildStaff', 'buildLounge2', 'buildSeats2']], ['dek 3', L.dek3, ['buildDeck3', 'buildSaloon3', 'buildLounge3', 'buildSeats3']], ['anjung dan tiang', L.atas, ['buildRoof', 'buildBridge', 'buildMast']], ['kenderaan', L.dek1, ['buildVehicles']]];
    const G = {}; let done = 0; for (const [label, to, fns] of steps) { report(done / (steps.length + 1), 'Membina ' + label); await tick(); fns.forEach(f => { const o = LAE[f](f === 'buildFunnels' ? 'cap' : undefined); G[f] = o; to.add(o); }); done++; }
    report(done / (steps.length + 1), 'Menyediakan cahaya dan laut'); await tick();
    const bow = G.buildBowRamp, stern = G.buildSternRamp, cars = G.buildVehicles.userData.list;

    /* a point on the driving side of a ramp, m metres from its heel (drop: below that side): [along the ship, height] */
    const DIR = { bow: 1, stern: -1 }, RO = { bow: bow.userData, stern: stern.userData }, onRamp = (k, m, drop = 0) => { const o = RO[k], a = o.main.rotation.y, u = m, v = o.lift - drop; return [o.at[0] + DIR[k] * (u * Math.cos(a) + v * Math.sin(a)), o.at[1] - u * Math.sin(a) + v * Math.cos(a)]; };
    /* gear that follows the ramps: wires, block and slack chain at the bow; chains and lifting cylinders at the stern */
    const gear = {}; both(s => { L.dek1.add(gear[s] = LAE.bowGear(s)); });
    const links = []; both(s => { const ch = LAE.chainGeo(38), b = new Bag(); b.tube(C.dark, [0, 0, 0], [1.75, 0, 0], .075, 10, .075, true); const barrel = b.build('silinder'); b.tube(0xc3c8cb, [0, 0, 0], [1, 0, 0], .036, 8); const rod = b.build('silinder'); L.dek1.add(ch, barrel, rod); links.push({ s, ch, barrel, rod, a: [.35, 3.28 * s, 4.1], base: [.55, 3.2 * s, 1.55] }); });
    const vx = new T.Vector3(1, 0, 0), t1 = new T.Vector3(), t2 = new T.Vector3(), aim = (o, p, q, len) => { t1.set(...p); t2.set(...q).sub(t1); o.position.copy(t1); const l = t2.length(); o.quaternion.setFromUnitVectors(vx, t2.divideScalar(l)); if (len) o.scale.x = l / len; return l; };
    /* the ensign, a strip that ripples */
    const flag = (() => { const g = new T.PlaneGeometry(1.7, .95, 18, 8), c = document.createElement('canvas'); c.width = 340; c.height = 190; const x = c.getContext('2d'); x.fillStyle = '#c8202a'; x.fillRect(0, 0, 340, 190); for (let i = 0; i < 14; i++) { x.fillStyle = i % 2 ? '#f6f6f2' : '#cc0001'; x.fillRect(0, i * 95 / 14, 170, 95 / 14 + .5); } x.fillStyle = '#10226b'; x.fillRect(0, 0, 90, 54); x.fillStyle = '#ffcc00'; x.beginPath(); x.arc(33, 27, 18, 0, 7); x.fill(); x.fillStyle = '#10226b'; x.beginPath(); x.arc(39, 27, 16, 0, 7); x.fill(); x.fillStyle = '#ffcc00'; x.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283 - 1.571, q = i % 2 ? 7 : 14; x.lineTo(58 + Math.cos(a) * q, 27 + Math.sin(a) * q); } x.fill();
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .85 })); m.name = 'bendera'; m.castShadow = true; m.rotation.x = Math.PI / 2; m.position.set(-1.58, 0, 7.45); g.translate(-.85, 0, 0); g.scale(1, 1, 1); g.userData.p = g.attributes.position.array.slice(); L.dek2.add(m); return m; })();
    const wave = t => { const p = flag.geometry.attributes.position, o = flag.geometry.userData.p; for (let i = 0; i < p.count; i++) { const x = o[i * 3], k = -x / 1.7; p.setXYZ(i, x, o[i * 3 + 1] - k * k * .12, Math.sin(x * 4.2 + t * 5) * .11 * k); } p.needsUpdate = true; };

    /* navigation lights: position by the collision rules, seen only at dusk and night */
    const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.75)'); g.addColorStop(.45, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    const nav = new T.Group(); [[0xff2a22, 23.0, 4.55, 9.35, 1.1], [0x25ff66, 23.0, -4.55, 9.35, 1.1], [0xffffff, 21.3, 3.25, 12.5, 1.0], [0xffffff, D.bow(55.8), 3.42, 6.74, .9], [0xffffff, .35, 0, 9.92, .9], [0xfff1cf, 25.75, 4.55, 4.72, 1.3], [0xfff1cf, 25.75, -4.55, 4.72, 1.3], [0xfff1cf, D.bow(56.68), -3.26, 3.82, .9]].forEach(([c, x, y, z, k]) => { const o = new T.Sprite(new T.SpriteMaterial({ map: glow, color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); o.position.set(x, y, z); o.scale.setScalar(k); nav.add(o); }); ship.add(nav);
    const lamps = new T.Group(); [[27.6, 0, 6.2, 0xffe6bf, 90, 24], [15, 0, 3.9, 0xeef4ff, 34, 16], [5, 0, 3.9, 0xeef4ff, 34, 16], [2.5, -7.6, 6.6, 0xeef4ff, 9, 9], [2.5, 7.6, 6.6, 0xeef4ff, 9, 9], [54, 0, 5.5, 0xffe6bf, 40, 16]].forEach(([x, y, z, c, i, d]) => { const o = new T.PointLight(c, i, d, 1.7); o.position.set(x, y, z); lamps.add(o); }); lamps.visible = false; ship.add(lamps);

    /* ---------- surroundings ---------- */
    const env = LAE.env.init(r, scene); env.shadowSize(coarse ? 2048 : 4096); env.level(D.wl);

    /* ---------- state ---------- */
    const S = { place: 'laut', side: 1, time: 'siang', bow: 0, stern: 0, cars: true, cut: 'tiada', at: 0, apart: 0, dims: false, cap: 'hitam', spin: false, walk: null, driving: false };
    let shade = 2, dirty = true; const redraw = (n = 1) => { shade = Math.max(shade, n); dirty = true; };
    const fns = {}, on = (k, f) => (fns[k] = fns[k] || []).push(f), emit = (k, v) => (fns[k] || []).forEach(f => f(v));

    const setRamp = (k, t) => { S[k] = t = clamp(t, 0, 1); const o = RO[k], q = RAMP[k]; o.main.rotation.y = mix(q.up[0], q.down[0], t); o.flap.rotation.y = mix(q.up[1], q.down[1], smooth(.1, .95, t));
      if (k === 'bow') both(s => { const w = onRamp(k, 2.1, -.05), c = onRamp(k, 1.9, -.04); gear[s].userData.set([w[0], 2.955 * s, w[1]], [c[0], 2.99 * s, c[1]], t); });
      else links.forEach(l => { const at = m => { const p = onRamp(k, m); return [p[0], 3.13 * l.s, p[1]]; }, end = at(o.L * .3); aim(l.ch, l.a, at(o.L * .6), 1); const n = aim(l.barrel, l.base, end), u = end.map((v, i) => (v - l.base[i]) / n), j = Math.min(1.7, n * .72), jp = l.base.map((v, i) => v + u[i] * j); l.barrel.scale.x = j / 1.75; aim(l.rod, jp, end, 1); }); redraw(); };
    /* height of the roadway along the ship, with whatever ramp is down */
    const road = (x, y = 0) => { for (const k in DIR) { const d = DIR[k]; if ((x - (d > 0 ? D.hinge[0] : -.05)) * d <= 0) continue; const o = RO[k], a = o.main.rotation.y, f = a + o.flap.rotation.y, p = onRamp(k, 0), q = onRamp(k, o.L); if ((x - q[0]) * d < 0) return p[1] - (x - p[0]) * d * Math.tan(a); if ((x - q[0]) * d < o.L2 * Math.cos(f)) return q[1] - (x - q[0]) * d * Math.tan(f); return LAE.QUAY; } return D.deckZ(x, y); };

    const setPlace = (p, side = 1) => { S.place = p; S.side = side; env.place(p, side, ship); water(); if (p !== 'jeti') stopDrive(); redraw(); emit('state'); };
    const setTime = t => { S.time = t; const m = env.time(t), g = m.glow; uGlow.value = g; uIn.value = t === 'siang' ? .34 : t === 'senja' ? .42 : .5; M.glass.emissiveIntensity = t === 'malam' ? .6 : g * .34; M.glassBridge.emissiveIntensity = g * .1; M.lamp.color.setScalar(t === 'siang' ? .96 : 1.35); nav.visible = g > 0; lamps.visible = t === 'malam'; zero.value = t === 'malam' ? .012 : 0; redraw(); emit('state'); };
    const setCap = c => { S.cap = c; M.cap.color.set(c === 'hitam' ? 0x17181a : 0xf3f3ee); dirty = true; };
    const setCars = v => { S.cars = v; G.buildVehicles.visible = v; redraw(); };
    const hideCut = () => cars.forEach(v => { const a = S.cut === 'mem' ? v.y < S.at + .9 : S.cut === 'lin' ? v.x < S.at : S.cut === 'dat' ? S.at > 1.2 : true; if (v.cutOn !== a) { v.cutOn = a; v.put(); } });
    const CUT = { mem: { min: -8.8, max: 8.8, def: 0, n: [0, 0, 1], sign: 1 }, lin: { min: 1, max: 56, def: 14, n: [-1, 0, 0], sign: 1 }, dat: { min: -4, max: 12.5, def: 9, n: [0, -1, 0], sign: 1 } };
    const water = () => env.cut(S.cut === 'lin' ? S.at : 99, S.cut === 'mem' ? S.at : 99, S.cut !== 'tiada', !S.apart);
    const setCut = (k, at) => { S.cut = k; const c = CUT[k]; if (!c) { cutMats.forEach(m => { m.clippingPlanes = []; m.clipShadows = false; }); uOpen.value = S.apart; } else { uOpen.value = k === 'dat' ? .85 : .45; if (S.apart) setApart(0); S.at = clamp(at ?? c.def, c.min, c.max); plane.normal.set(...c.n); plane.constant = S.at; cutMats.forEach(m => { if (!m.clippingPlanes.length) m.clippingPlanes = [plane]; m.clipShadows = true; }); } nav.visible = !c && env.U.uGlow.value > 0; hideCut(); water(); redraw(); emit('state'); };
    const moves = {}, move = (k, to, ms, set, from) => { moves[k] = { t0: performance.now(), ms: calm ? 1 : ms, from, to, set }; dirty = true; }, stepMoves = now => { for (const k in moves) { const m = moves[k], t = clamp((now - m.t0) / m.ms, 0, 1); if (t >= 1) delete moves[k]; m.set(mix(m.from, m.to, t * t * (3 - 2 * t))); emit('state'); } };
    const rampTo = (k, to) => { if (Math.abs(S[k] - to) > .001) move(k, to, 1700, v => setRamp(k, v), S[k]); }, apartTo = to => { if (Math.abs(S.apart - to) > .001) move('apart', to, 900, v => setApart(v), S.apart); };
    const GAP = { badan: 0, dek1: 4.2, dek2: 9.7, dek3: 15.2, atas: 20.7 };
    const setApart = t => { S.apart = t; if (t && S.cut !== 'tiada') setCut('tiada'); uOpen.value = S.cut === 'tiada' ? Math.min(1, t * 1.6) : uOpen.value; for (const k in GAP) L[k].position.z = GAP[k] * t; nav.visible = !t && env.U.uGlow.value > 0; water(); redraw(); };

    /* ---------- moving the camera ---------- */
    const ctl = new T.OrbitControls(cam, cv); ctl.enableDamping = !calm; ctl.dampingFactor = .07; ctl.rotateSpeed = .62; ctl.zoomSpeed = .8; ctl.panSpeed = .7; ctl.minDistance = 2.2; ctl.maxDistance = 330; ctl.zoomToCursor = true; ctl.maxPolarAngle = Math.PI * .94; ctl.autoRotateSpeed = .55;
    let fov = 30, tween = null, size = [1, 1]; const wide = f => 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.max(1, 1.42 / cam.aspect)) * 180 / Math.PI;
    const lens = f => { fov = f; cam.fov = Math.min(wide(f), 96); cam.updateProjectionMatrix(); };
    const fly = (v, ms = 1500) => { if (S.walk) leave(false); const e = W(...v.e), t = W(...v.t); let f = v.f || 30; if (v.ar) f = 360 / Math.PI * Math.atan(Math.tan(f * Math.PI / 360) * Math.max(1, v.ar / cam.aspect) / Math.max(1, 1.42 / cam.aspect));      /* a photo's own frame, fitted inside the stage */
      tween = { t0: performance.now(), ms: calm ? 1 : ms, p0: cam.position.clone(), p1: e, q0: ctl.target.clone(), q1: t, f0: fov, f1: f }; dirty = true; };
    const stepTween = now => { if (!tween) return; const k = clamp((now - tween.t0) / tween.ms, 0, 1), e = k < .5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2; ctl.target.lerpVectors(tween.q0, tween.q1, e);
      /* swing round the target rather than cutting through the ship */
      const a = tween.p0.clone().sub(tween.q0), b = tween.p1.clone().sub(tween.q1), sa = new T.Spherical().setFromVector3(a), sb = new T.Spherical().setFromVector3(b); let dth = sb.theta - sa.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth)); cam.position.setFromSpherical(new T.Spherical(mix(sa.radius, sb.radius, e), mix(sa.phi, sb.phi, e), sa.theta + dth * e)).add(ctl.target); lens(mix(tween.f0, tween.f1, e)); if (k >= 1) { tween = null; emit('arrive'); } };
    ctl.addEventListener('start', () => { tween = null; if (S.spin) { S.spin = false; emit('state'); } });

    /* ---------- vehicles driving on and off ---------- */
    let drive = null; const stopDrive = () => { if (drive) { drive = null; S.driving = false; emit('state'); } };
    const smoothPath = P => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / .8)); for (let k = 0; k < n; k++) { const t = k / n, q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([q(0), q(1)]); } } o.push(P[P.length - 1]); const s = [0]; for (let i = 1; i < o.length; i++) s.push(s[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1])); return { o, s, len: s[s.length - 1] }; };
    const along = (p, d) => { d = clamp(d, 0, p.len); let i = 1; while (i < p.s.length - 1 && p.s[i] < d) i++; const t = (d - p.s[i - 1]) / (p.s[i] - p.s[i - 1] || 1), a = p.o[i - 1], b = p.o[i]; return [mix(a[0], b[0], t), mix(a[1], b[1], t), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    const lane = y => Math.abs(y) < .6 ? 0 : Math.sign(y) * 1.45;
    const pathOn = v => { const [x, y] = v.home, l = lane(y); if (v.k === 'motor') return smoothPath([[112, l], [64, l], [55, l], [50, 2.1 * Math.sign(y)], [47.6, 3.6 * Math.sign(y)], [48.6, y - .3 * Math.sign(y)], [x, y]]); return smoothPath([[112, l], [64, l], [56, l], [Math.max(x + 3, 52), mix(l, y, .22)], [Math.max(x + 1.5, 47), mix(l, y, .85)], ...(x < 42 ? [[Math.max(x + 1, 43), y]] : []), [x, y]].filter((p, i, a) => !i || p[0] < a[i - 1][0] - .4)); };
    const pathOff = v => { const [x, y] = v.home, l = lane(y), P = [[x, y]]; if (v.k === 'motor') P.push([49, y], [47, mix(y, 0, .5)], [43, l], [26, l]); else if (x > 26) { const wing = Math.abs(y) > 3.6, inner = wing ? 4.22 * Math.sign(y) : l; P.push([Math.max(x - 4, 26.5), mix(y, inner, wing ? .35 : .8)], [Math.max(x - 8, 21.4), inner]); if (inner !== l) P.push([7, inner]); } else if (Math.abs(y) > 6) P.push([20.8, 4.5 * Math.sign(y)], [17, 4.22 * Math.sign(y)], [7, 4.22 * Math.sign(y)]); else if (x > 8 && Math.abs(y) > 3) P.push([7, y]); P.push([.4, l], [-9, l], [-60, l]); return smoothPath(P.filter((p, i, a) => !i || v.k === 'motor' || p[0] < a[i - 1][0] - .4)); };
    const place = (v, x, y, yaw) => { const h = v.L * .3, c = Math.cos(yaw), zf = road(x + c * h, y), zr = road(x - c * h, y); v.x = x; v.y = y; v.yaw = yaw; v.z = (zf + zr) / 2; v.pitch = -Math.atan2(zf - zr, 2 * h); v.put(); };
    const restCars = full => cars.forEach(v => { v.on = full; [v.x, v.y] = v.home; v.z = 0; v.pitch = 0; v.yaw = v.k === 'motor' ? 0 : Math.PI; v.put(); });
    const startDrive = way => { setPlace('jeti', way === 'naik' ? 1 : -1); setCars(true); if (S.cut !== 'tiada') setCut('tiada'); if (S.apart) setApart(0); const k = way === 'naik' ? 'bow' : 'stern', order = cars.slice().sort((a, b) => a.home[0] - b.home[0] || a.home[1] - b.home[1]); if (way === 'turun') restCars(true); else restCars(false); let at = 1.9, before = 0; order.forEach(v => { v.path = way === 'naik' ? pathOn(v) : pathOff(v); at += (before / 2 + v.L / 2 + 1.6) / 9.5; before = v.L; v.t0 = at; v.end = null; }); drive = { way, order, t: 0, k, other: k === 'bow' ? 'stern' : 'bow', from: S[k], from2: S[k === 'bow' ? 'stern' : 'bow'] }; S.driving = true; emit('state'); };
    const stepDrive = dt => { if (!drive) return; drive.t += dt; const e = smooth(0, 1.7, drive.t); if (drive.t < 2) { setRamp(drive.k, mix(drive.from, 1, e)); setRamp(drive.other, mix(drive.from2, 0, e)); emit('state'); } let left = 0; drive.order.forEach(v => { const u = drive.t - v.t0; if (u < 0) { left++; return; } if (v.end === drive) return; const len = v.path.len, V = 9.5, brake = 7, run = len - brake; let d = drive.way === 'naik' ? V * u : u < 1.5 ? V * u * u / 3 : V * (u - .75); if (drive.way === 'naik' && d > run) { const w = (d - run) / brake; d = run + brake * (1 - Math.exp(-w)); if (w > 5) d = len; } if (d >= len) { d = len; v.end = drive; if (drive.way === 'turun') v.on = false; } else left++; const [x, y, a] = along(v.path, d); if (drive.way === 'naik') v.on = true; place(v, x, y, a); }); redraw(); if (!left && drive.t > 3) { const way = drive.way; drive = null; S.driving = false; if (way === 'naik') restCars(true); emit('state'); emit('driven', way); } };
    const skipDrive = () => { if (!drive) return; const w = drive.way; setRamp(drive.k, 1); setRamp(drive.other, 0); drive = null; S.driving = false; restCars(w === 'naik'); redraw(); emit('state'); emit('driven', w); };
    cars.forEach(v => { const put = v.put; v.cutOn = true; v.put = () => { const o = v.on; v.on = o && v.cutOn; put(); v.on = o; }; }); restCars(true);

    /* ---------- walking: floors as rectangles, sloping where there are stairs ---------- */
    const Z = []; const add = (a, b, y0, y1, z0, z1 = z0, side = 0) => { const x0 = D.bow(a), x1 = D.bow(b); if (side >= 0) Z.push([x0, x1, y0, y1, z0, z1]); if (side <= 0) Z.push([x0, x1, -y1, -y0, z0, z1]); }, D2 = 4.85, F2 = 4.865, F3 = 7.135;
    add(.35, 25.4, -5.0, 5.0, 0, 0, 1); add(20.4, 25.4, 0, 8.3, 0); add(25.2, 46, 0, 8.35, 0); add(46, 50.3, 0, 7.85, 0); add(50.2, D.slope[1], 0, 2.6, 0, D.slope[2]); add(50.2, 53.1, 3.35, 7.3, 0); add(53.0, 54.7, 4.55, 7.2, 0); add(53.15, 55.12, 3.56, 4.12, 0, 2.42); add(55.0, 56.6, 3.4, 6.5, 2.4); add(50.75, 55.2, 5.75, 7.1, 2.42); add(50.75, 51.2, 6.9, 7.6, 2.42);
    add(.35, 6.15, 4.9, 7.4, 0); add(5.65, 6.15, 7.3, 8.6, 0); add(1.7, 5.75, 7.65, 8.45, 2.45, 0); add(.3, 1.8, 5.9, 8.6, 2.45); add(1.7, 5.05, 6.15, 6.85, 2.45, D2);
    add(-.75, -.12, 0, 8.55, D2); add(-.75, 4.0, 7.15, 8.6, D2); add(3.9, 8.0, 7.15, 8.05, D2); add(4.98, 8.0, 6.0, 8.05, D2); add(7.9, 10.35, 6.0, 7.8, D2); add(10.2, 11.2, 7.0, 8.05, D2); add(11.1, 16.4, 7.45, 8.05, D2); add(16.3, 19.65, 7.6, 8.25, D2, 7.16); add(10.1, 11.0, 6.0, 6.6, F2);
    add(3.45, 18.3, 1.35, 2.62, F2); add(3.45, 4.1, 0, 2.62, F2); add(9.8, 11.0, 1.35, 6.5, F2); add(10.7, 18.3, 6.05, 6.5, F2); add(17.2, 18.35, 0, 6.5, F2); add(18.2, 20.7, 2.42, 3.08, F2); add(20.45, 25.0, 0, 8.4, F2);
    add(19.55, 23.7, 4.3, 8.3, 7.16); add(23.6, 24.6, 4.3, 6.7, 7.16); add(20.0, 20.8, 5.85, 6.45, F3); add(17.2, 20.3, 5.65, 6.5, F3); add(16.85, 17.35, 0, 6.5, F3); add(.85, 17.35, 1.35, 2.62, F3); add(.85, 1.2, 0, 2.62, F3); add(3.6, 17.35, 6.05, 6.5, F3); add(20.55, 21.1, 3.1, 4.5, 7.2); add(20.75, 21.9, 0, 3.25, 7.24); add(21.8, 23.1, 1.4, 3.1, 7.24); add(21.8, 23.1, 0, .5, 7.24);
    const zOf = (q, x) => mix(q[4], q[5], (x - q[0]) / (q[1] - q[0])) + (x > 44 ? D.sheer(x) : 0);
    const floor = (x, y, z) => { let best = null, g = .5; for (const q of Z) if (x >= q[0] && x <= q[1] && y >= q[2] && y <= q[3]) { const h = zOf(q, x), e = Math.abs(h - z); if (e < g) { g = e; best = h; } } if (best === null && S.place === 'jeti' && Math.abs(y) < 2.85 && ((x > D.hinge[0] - .2 && S.side > 0 && S.bow > .95) || (x < .4 && S.side < 0 && S.stern > .95))) { const h = road(x); if (Math.abs(h - z) < .5 && (S.side > 0 ? x < 70 : x > -14)) best = h; } if (best !== null && best < 1.2) { if (Math.abs(Math.abs(y) - 3.07) < .27 && [25.2, 20.2, 15.1, 10, 5].some(p => Math.abs(p - x) < .27)) return null; if (S.cars) for (const v of cars) if (v.on && Math.abs(v.z - best) < 1.5) { const c = Math.cos(v.yaw), s = Math.sin(v.yaw), dx = x - v.x, dy = y - v.y, w = v.k === 'motor' ? .45 : /lori|bas/.test(v.k) ? 1.2 : .92; if (Math.abs(dx * c + dy * s) < v.L / 2 + .16 && Math.abs(dy * c - dx * s) < w + .08) return null; } } return best; };
    const keys = {}, stick = [0, 0]; let me = null, saved = null;
    const enter = id => { const w = LAE.WALKS.find(q => q.id === id); if (!S.walk) saved = { p: cam.position.clone(), t: ctl.target.clone(), f: fov }; tween = null; S.spin = false; if (S.cut !== 'tiada') setCut('tiada'); if (S.apart) setApart(0); S.walk = id; const [x, y, z, h] = w.at; me = { x, y, z, h: h * Math.PI / 180, v: -.04, eye: z + 1.62 }; ctl.enabled = false; lens(58); look(); emit('state'); dirty = true; };
    const leave = (back = true) => { if (!S.walk) return; S.walk = null; me = null; ctl.enabled = true; stick[0] = stick[1] = 0; if (saved) { if (back) { cam.position.copy(saved.p); ctl.target.copy(saved.t); lens(saved.f); } else { const d = new T.Vector3(); cam.getWorldDirection(d); ctl.target.copy(cam.position).addScaledVector(d, 8); } } saved = null; emit('state'); dirty = true; };
    const look = () => { W(me.x, me.y, me.eye, cam.position); const c = Math.cos(me.v); cam.up.set(0, 1, 0); cam.lookAt(W(me.x + Math.cos(me.h) * c, me.y + Math.sin(me.h) * c, me.eye + Math.sin(me.v), t1)); };
    const stepWalk = dt => { if (!me) return; const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + stick[1], s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick[0], tr = (keys.ArrowLeft || keys.KeyQ ? 1 : 0) - (keys.ArrowRight || keys.KeyE ? 1 : 0); if (tr) { me.h += tr * dt * 1.7; dirty = true; } if (f || s) { const n = Math.max(1, Math.hypot(f, s)), v = (keys.ShiftLeft || keys.ShiftRight ? 4.6 : 2.5) * dt / n, dx = (Math.cos(me.h) * f + Math.sin(me.h) * s) * v, dy = (Math.sin(me.h) * f - Math.cos(me.h) * s) * v; for (const [a, b] of [[dx, dy], [dx, 0], [0, dy]]) { const z = floor(me.x + a, me.y + b, me.z); if (z !== null) { me.x += a; me.y += b; me.z = z; break; } } dirty = true; } const e = me.z + 1.62; if (Math.abs(me.eye - e) > .002) { me.eye += (e - me.eye) * Math.min(1, dt * 9); dirty = true; } look(); };
    addEventListener('keydown', e => { if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range') return; if (me && /^(Key[WASDQE]|Arrow|Shift)/.test(e.code)) { if (e.code.startsWith('Arrow')) e.preventDefault(); keys[e.code] = 1; } if (e.code === 'Escape' && me) leave(); }); addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

    /* ---------- picking ---------- */
    const ray = new T.Raycaster(), ndc = new T.Vector2(); let down = null;
    const pick = (px, py) => { ndc.set(px / size[0] * 2 - 1, 1 - py / size[1] * 2); ray.setFromCamera(ndc, cam); const hits = ray.intersectObjects([L.badan, L.dek1, L.dek2, L.dek3, L.atas], true); for (const h of hits) { if (!h.object.visible || h.object.isSprite) continue; if (S.cut !== 'tiada' && plane.distanceToPoint(h.point) < 0) continue; let o = h.object, n = []; while (o && o !== ship) { n.push(o.name.split(':')[0]); o = o.parent; } return { names: n, point: ship.worldToLocal(h.point.clone()) }; } return null; };
    cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: e.timeStamp, h: me && me.h, v: me && me.v, id: e.pointerId, moved: false }; if (me) cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 6) down.moved = true; if (me && down.h !== null) { const k = .0042; me.h = down.h + dx * k; me.v = clamp(down.v + dy * k, -1.3, 1.3); dirty = true; } });
    cv.addEventListener('pointerup', e => { if (down && !down.moved && e.timeStamp - down.t < 500) { const b = cv.getBoundingClientRect(); emit('tap', pick(e.clientX - b.left, e.clientY - b.top)); } down = null; }); cv.addEventListener('pointercancel', () => { down = null; });
    /* a short tint over the chosen part */
    const tint = new T.MeshBasicMaterial({ color: 0xffb23e, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3, side: T.DoubleSide, clippingPlanes: [] }), tinted = []; let tintT = 0;
    const flash = names => { tinted.splice(0).forEach(o => o.parent && o.parent.remove(o)); const list = []; [L.badan, L.dek1, L.dek2, L.dek3, L.atas].forEach(g => g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && names.includes(o.name.split(':')[0])) list.push(o); })); list.forEach(o => { const m = new T.Mesh(o.geometry, tint); m.name = 'sorot'; m.renderOrder = 5; o.add(m); tinted.push(m); }); tint.clippingPlanes = S.cut === 'tiada' ? [] : [plane]; tintT = 1.7; dirty = true; };

    /* ---------- drawing ---------- */
    let ratio = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2), slow = 0, last = performance.now(), hidden = false, time = 0, shadeWait = 0;
    const resize = () => { const b = cv.parentElement.getBoundingClientRect(), w = Math.max(1, Math.round(b.width)), h = Math.max(1, Math.round(b.height)); if (w === size[0] && h === size[1] && r.getPixelRatio() === ratio) return; size = [w, h]; r.setPixelRatio(ratio); r.setSize(w, h, false); cam.aspect = w / h; lens(fov); dirty = true; };
    const ro = new ResizeObserver(resize); ro.observe(cv.parentElement);
    const draw = () => { const d = me ? 1 : cam.position.distanceTo(ctl.target); cam.near = me ? .08 : clamp(d * .02, .06, 3); cam.far = 8000; cam.updateProjectionMatrix(); if (shade > 0 && (!drive || ++shadeWait % (coarse ? 5 : 2) === 0)) { r.shadowMap.needsUpdate = true; shade--; } r.render(scene, cam); };
    const frame = now => {
      requestAnimationFrame(frame); if (hidden || api.hold) return; const dt = Math.min(.05, (now - last) / 1000), real = now - last; last = now; stepTween(now); stepMoves(now); stepDrive(dt); if (me) stepWalk(dt); else { ctl.autoRotate = S.spin; if (ctl.update(dt)) dirty = true; const lo = S.place === 'limbungan' ? -5.2 : D.wl + .35; if (cam.position.y < lo) { cam.position.y = lo; cam.lookAt(ctl.target); } }
      if (tintT > 0) { tintT -= dt; tint.opacity = clamp(tintT / 1.7, 0, 1) * (.3 + .18 * Math.sin(tintT * 9)); dirty = true; if (tintT <= 0) tinted.splice(0).forEach(o => o.parent && o.parent.remove(o)); }
      const alive = !calm && S.place !== 'limbungan'; if (alive) { time += dt; wave(time); } if (alive || dirty || shade || tween || drive) { env.update(alive ? dt : 0, cam, size[1]); draw(); dirty = false; emit('frame'); }
      /* drop resolution on slow machines, step by step */
      if (real > 45 && real < 400) slow++; else slow = Math.max(0, slow - .5); if (slow > 40 && ratio > .8) { ratio = Math.max(.8, ratio * .8); slow = 0; resize(); }
    };
    document.addEventListener('visibilitychange', () => { hidden = document.hidden; last = performance.now(); });
    const spot = new T.Vector3(), eye = new T.Vector3(), project = (p, n) => { let k = 'dek1'; const z = p[2]; if (S.apart) k = z < -.6 ? 'badan' : z < 4.7 ? 'dek1' : z < 7.05 || (Math.abs(p[1]) > 8 && z < 9.9 && p[0] < 11) ? 'dek2' : z < 9.2 && !(p[0] > 19.5) ? 'dek3' : 'atas'; W(p[0], p[1], z + L[k].position.z, spot); let seen = true; if (n) { eye.copy(cam.position).sub(spot).normalize(); seen = eye.x * n[0] + eye.z * -n[1] + eye.y * n[2] > .06; } if (S.cut !== 'tiada' && plane.distanceToPoint(spot) < -.05) seen = false; spot.project(cam); return { x: (spot.x + 1) / 2 * size[0], y: (1 - spot.y) / 2 * size[1], on: seen && spot.z < 1 && Math.abs(spot.x) < 1.02 && Math.abs(spot.y) < 1.02 }; };

    /* measuring lines */
    const dims = new T.Group(), DIMS = [[[0, -11.6, -2.7], [57.8, -11.6, -2.7], '57 m panjang'], [[61, -9, -2.7], [61, 9, -2.7], '18 m lebar'], [[-3.4, -10.4, -2.7], [-3.4, -10.4, 9.6], '± 12.1 m garis air ke bumbung'], [[25.4, 0, .15], [51, 0, .15], '± 25 m geladak terbuka'], [[25.6, -3.07, 3.7], [25.6, 3.07, 3.7], '± 6 m antara tiang', [25.6, 3.07, 3.9]], [[25.6, -7.4, 0], [25.6, -7.4, 4.4], '± 4.3 m tinggi', [25.6, -7.4, .5]]];
    { const p = [], l = (a, b) => p.push(...a, ...b); DIMS.forEach(([a, b]) => { l(a, b); const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], up = Math.abs(d[2]) > .1 ? [0, .45, 0] : [0, 0, .45]; [a, b].forEach(q => l(q.map((v, i) => v - up[i]), q.map((v, i) => v + up[i]))); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true })); m.renderOrder = 9; dims.add(m); dims.visible = false; ship.add(dims); }
    /* middle of a ramp's main panel, wherever it stands */
    const rampPoint = k => { const p = onRamp(k, RO[k].L * .55, .3); return [p[0], 0, p[1]]; };
    const setDims = v => { S.dims = v; dims.visible = v; dirty = true; };

    const orbit = (a, b) => { tween = null; S.spin = false; const o = cam.position.clone().sub(ctl.target), q = new T.Spherical().setFromVector3(o); q.theta += a; q.phi = clamp(q.phi + b, .02, ctl.maxPolarAngle); cam.position.copy(ctl.target).add(o.setFromSpherical(q)); dirty = true; }, zoom = k => { tween = null; const o = cam.position.clone().sub(ctl.target), n = clamp(o.length() * k, ctl.minDistance, ctl.maxDistance); cam.position.copy(ctl.target).add(o.setLength(n)); dirty = true; };
    /* read or restore the free camera */
    const view = v => { if (!v) { const q = saved || { p: cam.position, t: ctl.target, f: fov }; return { p: q.p.toArray(), t: q.t.toArray(), f: q.f }; } tween = null; cam.position.fromArray(v.p); ctl.target.fromArray(v.t); lens(v.f); ctl.update(); dirty = true; };
    const shot = () => new Promise(ok => { draw(); cv.toBlob(ok, 'image/png'); });
    /* the ship alone as a binary glTF, vertices merged and colours stored as bytes */
    const glb = async () => { const out = new T.Group(); out.name = 'Langkawi Auto Express 1'; out.rotation.x = -Math.PI / 2; out.scale.setScalar(LAE.SCALE); const mats = {}; for (const k in M) { const m = M[k]; mats[m.uuid] = new T.MeshStandardMaterial({ name: k, vertexColors: m.vertexColors, color: m.color.clone(), roughness: m.roughness ?? 1, metalness: 0, side: T.DoubleSide, transparent: m.transparent, opacity: m.opacity }); }
      ship.updateMatrixWorld(true); const inv = new T.Matrix4().copy(ship.matrixWorld).invert(), im = new T.Matrix4(), ic = new T.Color(); const put = (o, mx, tone) => { let g = o.geometry.clone().applyMatrix4(mx); if (tone) { const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * tone.r, c.getY(i) * tone.g, c.getZ(i) * tone.b); } g = T.mergeVertices(g, 1e-4); if (g.attributes.color) { const c = g.attributes.color, a = new Uint8Array(c.count * 4); for (let i = 0; i < c.count; i++) { a[i * 4] = Math.round(c.getX(i) * 255); a[i * 4 + 1] = Math.round(c.getY(i) * 255); a[i * 4 + 2] = Math.round(c.getZ(i) * 255); a[i * 4 + 3] = 255; } g.setAttribute('color', new T.BufferAttribute(a, 4, true)); } return g; };
      for (const k in L) { const lv = new T.Group(); lv.name = k; out.add(lv); const list = []; L[k].traverse(o => { if (o.isMesh && o.name !== 'sorot' && o.name !== 'bendera' && o.visible) list.push(o); }); for (const o of list) { if (!mats[o.material.uuid]) continue; const mx = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { if (!o.parent.visible) continue; const gs = []; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); if (Math.abs(im.determinant()) < .5) continue; if (o.instanceColor) o.getColorAt(i, ic); gs.push(put(o, new T.Matrix4().multiplyMatrices(mx, im), o.instanceColor ? ic : null)); } if (gs.length) { const m = new T.Mesh(T.mergeGeometries(gs), mats[o.material.uuid]); m.name = o.name; lv.add(m); } } else { const m = new T.Mesh(put(o, mx), mats[o.material.uuid]); m.name = o.name; lv.add(m); } } await tick(); }
      return new Promise((ok, no) => new T.GLTFExporter().parse(out, a => ok(new Blob([a], { type: 'model/gltf-binary' })), no, { binary: true })); };

    const api = LAE.app = { S, CUT, on, fly, enter, leave, stick, project, flash, setPlace, setTime, setRamp, setCap, setCars, setCut, setApart, setDims, DIMS, startDrive, skipDrive, rampPoint, rampTo, apartTo, orbit, zoom, view, shot, glb, pick, floor, advance(s) { for (; s > 0 && drive; s -= .05) stepDrive(.05); }, redraw, resize, ship, cam, ctl, scene, r, env, L, G, calm, coarse, hold: false, lens, get me() { return me; }, setSpin(v) { S.spin = v; dirty = true; },
      still(v) { api.hold = true; tween = null; W(...v.e, cam.position); W(...v.t, ctl.target); cam.up.set(...(v.up ? [v.up[0], v.up[2], -v.up[1]] : [0, 1, 0])); fov = v.f; cam.fov = v.raw ? v.f : Math.min(wide(v.f), 96); cam.updateProjectionMatrix(); cam.lookAt(ctl.target); if (v.off) cam.setViewOffset(...v.off); else cam.clearViewOffset(); env.update(0, cam, size[1]); r.shadowMap.needsUpdate = true; draw(); emit('frame'); }, stats: () => ({ calls: r.info.render.calls, tris: r.info.render.triangles, ratio, size }) };
    setRamp('bow', 0); setRamp('stern', 0); env.place('laut', 1, ship); setTime('siang'); wave(0); resize(); const v0 = LAE.VIEWS[0]; W(...v0.e, cam.position); W(...v0.t, ctl.target); lens(v0.f); ctl.update(); report(1, 'Siap'); draw(); requestAnimationFrame(frame); return api;
  };
}
