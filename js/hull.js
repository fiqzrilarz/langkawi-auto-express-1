/* Twin hull: plating, bulbs, bow front, transom plating, deck plate, hull marks, thruster, propellers.
   Heights: deck edge 0, paint boundary -2.3 (the 2.2 m draft mark), waterline -2.7, baseline -4.5. */
'use strict';
{
  const { curve, mix, clamp, smooth, add, mul, sub, unit, cross } = LAE.V, { Bag, rect, rrect, circle, region } = LAE;
  const C = LAE.C = {
    white: 0xf3f3ee, off: 0xe4e4dd, shade: 0xc9cbc8, hull: 0x2564b4, hullDark: 0x173f82, red: 0x8e3d34, deck: 0x52985f, deckDark: 0x3a774b,
    blue: 0x276eb8, orange: 0xf2aa2c, stripe: 0xc6253e, yellow: 0xf4c21a, black: 0x17181a, dark: 0x23262a, grey: 0x8c9296, steel: 0xb9bec0, track: 0x5a6168,
    navy: 0x23307a, ink: 0x23252b, glass: 0x11161b, life: 0xe5432d, rubber: 0x1e1f21, wood: 0x6d4c33, seat: 0xc3202b, seatDark: 0x3c3f44, floor: 0x5d6a6e, chain: 0x2c2d2f
  };
  const D = LAE.D = {
    L: 57, B: 9, base: -4.5, wl: -2.7, paint: -2.3, wet: -1.1, yc: 6.7, deck2: 4.8, deck3: 7.1, roof: 9.25, front: 25.4, cas: 5.3,
    /* between the inner walls forward the deck slopes down to the hinge of the bow ramp: drawing x where it starts and ends, drawing height at its end;
       the hinge itself is given in final coordinates (joint fit of five photos) */
    slope: [50.23, 55.08, -.41], hinge: [55.92, -.26],
    /* the bow was first drawn to 57 m over everything; fitting four photos together puts it 3.6 % further forward of x = 33 */
    bow: x => x > 33 ? x + .036 * (x - 33) : x, unbow: X => X > 33 ? (X + 1.188) / 1.036 : X,
    well: x => D.slope[2] * clamp((x - D.slope[0]) / (D.slope[1] - D.slope[0]), 0, 1),
    deckY: curve([[0, 9], [37, 9], [42, 8.94], [46, 8.74], [50.5, 8.3], [52, 8.0], [53.5, 7.62], [55.4, 7.1]]), inn: 3.05,
    /* the deck edge rises a little towards the bow */
    sheer: X => .13 * Math.pow(clamp((X - 44) / 12, 0, 1), 1.5),
    fit: (x, y, z) => { const X = D.bow(x); return [X, y, z + D.sheer(X) * smooth(-2.3, -.6, z)]; },
    /* height of the main deck at a final position, sloping part included; and the way back from final to drawing coordinates */
    deckZ: (X, y) => D.sheer(X) + (Math.abs(y) < D.inn ? D.well(D.unbow(X)) : 0), back: (X, y, z = 0) => [D.unbow(X), y, z - D.sheer(X)]
  };
  const yc = D.yc, zp = D.paint;

  /* waterline shape: full aft, fining to the stem */
  const entry = x => x < 33 ? 1 : Math.max(0, 1 - Math.pow((x - 33) / 20.4, 2.3));
  const keel = curve([[0, -3.25], [5, -3.7], [11, -4.38], [15, -4.5], [57, -4.5]]);
  const stem = curve([[-4.5, 53.9], [-3.2, 54.28], [-3.0, 54.02], [-2.75, 53.83], [-2.4, 53.71], [-2.0, 53.78], [-1.5, 54.12], [-1.05, 54.46], [-.45, 54.98], [0, 55.12]]);
  const face = curve([[-1.05, 54.48], [-.67, 55.35], [-.66, 55.36], [0, 55.5]]);
  /* half-breadths outside and inside the demihull centreline, u = fraction of the waterline length */
  const wOut = (u, z) => { const w0 = 2.3 * entry(u * 53.4) + .05, wd = D.deckY(u * stem(0)) - yc, s = clamp((z - zp) / -zp, 0, 1); return mix(w0, wd, Math.pow(s, 1.9)); };
  const wIn = u => 2.32 * entry(u * 53.4) + .04;
  const outer = (x, z) => { const u = clamp(x / stem(z), 0, 1); return yc + wOut(u, z); };     /* y of the outer plating */
  const lower = (u, a) => {                                                                        /* under the paint line: a 0 outer edge … 1 inner edge */
    const t = a * Math.PI, e = 2 / mix(5.2, 2.6, smooth(.6, 1, u)), c = Math.cos(t), s = Math.sin(t), w = c > 0 ? wOut(u, zp) : wIn(u);
    let x = u * 53.4; const zk = keel(x), z = zp + (zk - zp) * Math.pow(Math.abs(s), e); x = u * stem(Math.max(z, -3.2));
    return [x, yc + Math.sign(c) * w * Math.pow(Math.abs(c), e), z];
  };
  LAE.hullOuter = outer;

  const mirror = fn => [1, -1].forEach(fn);
  const at = (s, p) => [p[0], p[1] * s, p[2]];
  const US = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return t < .5 ? t * 1.24 : .62 + (t - .5) * .76; });

  LAE.buildHull = () => {
    const b = new Bag();
    const zs = [zp, -2.1, -1.85, -1.6, -1.35, -1.1, -.85, -.6, -.4, -.2, 0];
    mirror(s => {
      const F = f => (u, v) => at(s, f(u, v));
      /* outer side above the paint line */
      b.surf(C.hull, 0, 10, F((u, v) => { const z = mix(zp, 0, v); return [u * stem(z), yc + wOut(u, z), z]; }), { us: US });
      /* antifouling: both sides and the bottom of each hull */
      b.surf(C.red, 0, 26, F((u, a) => lower(u, a)), { us: US });
      /* inner side, haunch and wet deck to the centreline */
      const hw = curve([[0, 1.1], [.8, 1.15], [1, .8]]);
      b.surf(C.hull, 0, 0, F((u, v) => {
        const y0 = yc - wIn(u), h = hw(u);
        if (v < .3) { const z = mix(zp, -2.1, v / .3); return [u * stem(z), y0, z]; }
        if (v < .8) { const a = (v - .3) / .5 * Math.PI / 2, z = -2.1 + 1.0 * Math.sin(a); return [u * Math.min(stem(z), 54.42), y0 - h * (1 - Math.cos(a)), z]; }
        return [u * 54.42, mix(y0 - h, 0, (v - .8) / .2), D.wet + .0];
      }), { us: US, vs: [0, .15, .3, .38, .46, .54, .62, .7, .8, 1] });
      /* forward face between haunch, stem and chamfer */
      const web = [[yc - wIn(1), -2.1]]; for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; web.push([yc - wIn(1) - .8 * (1 - Math.cos(a)), -2.1 + Math.sin(a)]); } web.push([yc - wIn(1), -1.05]);
      region.fill([web]).forEach(t => b.tri(C.hull, ...t.map(p => [Math.min(stem(p[1]), 54.42), p[0] * s, p[1]])));
      b.quad(C.hull, [54.42, 5.9 * s, -1.1], [54.42, 0, -1.1], [54.42, 0, -1.05], [54.42, 5.9 * s, -1.05]);
      /* nose of the stem below the front plating */
      b.surf(C.hull, 10, 4, F((u, v) => { const z = mix(zp, -1.05, u), a = v * Math.PI, o = wOut(1, z), i = wIn(1), r = (o + i) / 2; return [stem(z) + .06 * Math.sin(a), yc + (o - i) / 2 + r * Math.cos(a), z]; }));
      b.surf(C.red, 8, 4, F((u, v) => { const z = mix(-3.3, zp, u), a = v * Math.PI; return [stem(z) + .05 * Math.sin(a), yc + .05 * Math.cos(a), z]; }));
      /* rounded corner from the side to the bow front, then the front itself: chamfer under, band over */
      const rc = z => mix(.04, .38, smooth(-1.05, -.2, z)), yEnd = z => yc + wOut(1, z);
      b.surf(C.hull, 0, 8, F((u, v) => { const z = mix(-1.05, 0, u), a = v * Math.PI / 2, r = rc(z); return [mix(stem(z), face(z), Math.sin(a)), yEnd(z) - r * (1 - Math.cos(a)), z]; }), { us: [0, .18, .36, .37, .6, .8, 1] });
      const inn = D.inn, strip = (zs, col) => b.surf(col, 0, 6, F((z, v) => [face(z), mix(yEnd(z) - rc(z), inn, v), z]), { us: zs });
      strip([-1.05, -.861, -.672, -.6615], C.hull); strip([-.6615, -.42, -.21, 0], C.hull);
      /* under the bow ramp's hinge the front stands back a little: cheek, face with its hinge plates, and the same chamfer to the wet deck */
      const [, X, zh] = D.slope, zc = mix(-1.05, -.67, (X - 54.48) / .87);
      b.poly(C.hull, [[X, inn, 0], [55.5, inn, 0], [55.36, inn, -.66], [X, inn, zc]].map(p => at(s, p)));
      b.poly(C.hull, [[X, 0, zc], [X, inn, zc], [X, inn, zh], [X, 0, zh]].map(p => at(s, p)));
      b.poly(C.hull, [[54.42, 0, -1.05], [54.42, inn, -1.05], [X, inn, zc], [X, 0, zc]].map(p => at(s, p)));
      [-.05, .05, 1.4, 1.5, 2.55, 2.65].forEach(y => { if (y > 0) b.hexa(C.hull, [[X, (y - .012) * s, zc + .1], [X + .05, (y - .012) * s, zc + .1], [X + .05, (y + .012) * s, zc + .1], [X, (y + .012) * s, zc + .1]], [[X, (y - .012) * s, zh - .02], [X + .16, (y - .012) * s, zh - .06], [X + .16, (y + .012) * s, zh - .06], [X, (y + .012) * s, zh - .02]]); });
      /* transom plating */
      const top = [[9, 0], [9, zp], [yc - wIn(0), zp], [yc - wIn(0), -2.1]]; for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; top.push([yc - wIn(0) - 1.1 * (1 - Math.cos(a)), -2.1 + Math.sin(a)]); }
      top.push([0, D.wet], [0, 0]); region.fill([top]).forEach(t => b.tri(C.hull, ...t.map(p => [0, p[0] * s, p[1]])));
      const low = Array.from({ length: 27 }, (_, i) => { const p = lower(0, i / 26); return [p[1], p[2]]; }); region.fill([low]).forEach(t => b.tri(C.red, ...t.map(p => [0, p[0] * s, p[1]])));
      /* dark recesses on the transom above the tunnel corners */
      b.use('decal', () => { region.fill([circle(4.02, -.68, .15, 14)]).forEach(t => b.tri(C.dark, ...t.map(p => [-.012, p[0] * s, p[1]]))); });
      b.torus(C.hullDark, [-.01, 4.02 * s, -.68], [1, 0, 0], .17, .025, 16, 5);
      /* half-round rubbing strake along the deck edge and across the bow */
      const edge = []; for (let x = 0; x <= 54.9; x += x < 36 ? 6 : 1.2) edge.push([x, D.deckY(x) + .01, -.11]);
      edge.push([55.12, yEnd(0) + .0, -.11], [55.36, yEnd(0) - .1, -.11], [55.48, yEnd(0) - .36, -.11], [55.5, D.inn + .02, -.11]);
      b.pipe(C.hull, edge.map(p => at(s, p)), .1, 8, true);
      b.pipe(C.hull, [[0, 9.02, -.11], [-.04, 8.9, -.11], [-.04, 3.1, -.11]].map(p => at(s, p)), .06, 6);
    });
    return b.build('badan', D.fit);
  };

  /* bulbous bows; their shoulders grow out of the hull skin instead of piercing it */
  const skin = (x, z, out) => { const zk = keel(x), u = x / stem(Math.max(z, -3.2)); if (u >= 1 || z <= zk) return 0; const e = 2 / mix(5.2, 2.6, smooth(.6, 1, u)), s = Math.pow(clamp((zp - z) / (zp - zk), 0, 1), 1 / e); return (out ? wOut(u, zp) : wIn(u)) * Math.pow(Math.max(0, 1 - s * s), e / 2); };
  LAE.buildBulbs = () => {
    const b = new Bag(), K = .42;
    mirror(s => b.surf(C.red, 52, 40, (u, v) => {
      const L0 = 45.5, tip = 55.67, x = mix(L0, tip, 1 - Math.pow(1 - u, 2.2)), a = v * 6.283185;
      const n = clamp((tip - x) / 1.15, 0, 1), nose = Math.sqrt(Math.max(0, 1 - Math.pow(1 - n, 2.2))), w = mix(.75, 1, smooth(L0, 48, x)) * mix(1.0, .56, smooth(46.5, 53, x)) * nose, h = .66 * nose, zc = mix(-3.84, -3.76, smooth(53.5, tip, x));
      const e = .86, cy = Math.cos(a), cz = Math.sin(a), z = zc + Math.sign(cz) * h * Math.pow(Math.abs(cz), e), Y = w * Math.pow(Math.abs(cy), e), H = skin(x, z, cy > 0), d = Math.abs(Y - H);
      const o = Math.max(Y, H) + (d < K ? (K - d) * (K - d) / (4 * K) : 0) - (H > Y ? .03 * smooth(0, K, d) : 0);
      return [x, (yc + Math.sign(cy) * (Math.abs(cy) < 1e-6 && H < .02 ? 0 : o)) * s, z];
    }, { wrapV: true }));
    return b.build('bebuli', D.fit);
  };

  /* bow thruster tunnel, seen on the yard photo; screen details follow the thruster clip */
  LAE.buildThruster = () => {
    const b = new Bag(), x = 47.9, z = -3.55, R = .42;
    mirror(s => {
      const yo = 8.15, yi = 5.35, disc = (y, col, r) => region.fill([circle(x, z, r, 24)]).forEach(t => b.tri(col, ...t.map(p => [p[0], y * s, p[1]])));
      b.torus(C.red, [x, yo * s, z], [0, 1, 0], R + .05, .06, 28, 6); b.torus(C.red, [x, yi * s, z], [0, 1, 0], R + .05, .06, 28, 6);
      disc(yo - .02, 0x0c0d0f, R + .02); disc(yi + .02, 0x0c0d0f, R + .02);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .5; b.hexa(0x9a8f78, [[x, .02], [x + .1, .02], [x + .1, -.02], [x, -.02]].map(p => rot(p[0] - x, .1, a, x, z, (yo + p[1]) * s)), [[-.1, .02], [.16, .05], [.16, .01], [-.1, -.02]].map(p => rot(p[0], R - .03, a, x, z, (yo + p[1]) * s))); }
      b.ball(C.red, [x, (yo + .02) * s, z], .13, .1, .13, 12); b.bar(C.red, [x, (yo + .0) * s, z], [x, (yo + .0) * s, z + R], .12, .1, [0, 1, 0]);
    });
    return b.build('tujah', D.fit);
  };
  const rot = (u, r, a, x, z, y) => [x + u * Math.cos(a) - r * Math.sin(a), y, z + u * Math.sin(a) + r * Math.cos(a)];

  /* propellers and rudders: no photo shows them, so this is a plain generic set */
  LAE.buildDrive = () => {
    const b = new Bag();
    mirror(s => {
      const y = yc * s, z = -3.9, x = 1.75;
      b.tube(C.steel, [7.5, y, -3.55], [x - .1, y, z], .07, 10); b.tube(C.red, [x + .16, y, z], [x + .7, y, z + .03], .14, 10, .1, true);
      b.hexa(C.red, [[x + .3, y - .05, z], [x + .6, y - .05, z], [x + .6, y + .05, z], [x + .3, y + .05, z]], [[x + .55, y - .05, -3.3], [x + 1.0, y - .05, -3.3], [x + 1.0, y + .05, -3.3], [x + .55, y + .05, -3.3]]);
      b.tube(0xb08a3e, [x + .16, y, z], [x - .18, y, z], .13, 12, .06, true);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        b.surf(0xb98f45, 6, 6, (u, v) => { const r = mix(.1, .57, u), w = .26 * Math.sin(Math.PI * clamp(.18 + .8 * u, 0, 1)), k = (v - .5) * 2 * w, tw = mix(1.0, .42, u) * s, th = a + k * Math.cos(tw) / Math.max(r, .2); return [x + k * Math.sin(tw), y + r * Math.sin(th), z + r * Math.cos(th)]; });
      }
      b.hexa(C.red, [[.25, y - .015, -4.42], [.55, y - .05, -4.42], [1.0, y - .02, -4.42], [1.0, y + .02, -4.42], [.55, y + .05, -4.42], [.25, y + .015, -4.42]], [[.25, y - .015, -3.36], [.55, y - .06, -3.36], [1.05, y - .02, -3.36], [1.05, y + .02, -3.36], [.55, y + .06, -3.36], [.25, y + .015, -3.36]]);
      b.tube(C.red, [.72, y, -3.36], [.72, y, -3.0], .08, 8);
    });
    return b.build('kipas');
  };

  /* painted marks: draft numerals, bulb and thruster symbols, side marks */
  LAE.buildMarks = () => {
    const b = new Bag(); b.mat = 'decal';
    mirror(s => {
      const P = (x, z) => [x, (outer(x, z) + .012) * s, z], w = 0xe9ecec, line = (pts, t = .016) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * t, nz = (x1 - x0) / l * t; b.quad(w, P(x0 + nx, z0 + nz), P(x1 + nx, z1 + nz), P(x1 - nx, z1 - nz), P(x0 - nx, z0 - nz)); } };
      const X = 52.65, dir = s > 0 ? -1 : 1;                 /* text reads left to right on each side */
      [['m22', 2.2], ['m20M', 2.0], ['m18', 1.8], ['m16', 1.6], ['m14', 1.4]].forEach(([k, d]) => b.text(w, k, (u, v) => P(X + (s > 0 ? .12 : -.12) + dir * u, D.base + d + v), .1));
      const o = X + .66, Z = -2.03; line([[o - .22, Z - .12], [o + .1, Z - .12], [o + .18, Z - .06], [o + .16, Z + .02], [o + .02, Z + .04], [o - .06, Z + .02], [o + .04, Z + .2]]);
      const cx = 47.98, cz = -2.03; line(circle(cx, cz, .15, 20).concat([[cx + .15, cz]])); line([[cx - .11, cz - .11], [cx + .11, cz + .11]], .03); line([[cx - .11, cz + .11], [cx + .11, cz - .11]], .03);
      line([[26.7, -2.0], [27.0, -2.0]], .02); line([[26.85, -2.15], [26.85, -1.85]], .02); line(circle(26.85, -2.0, .1, 14).concat([[26.95, -2.0]]), .012);
      line([[1.0, -2.05], [1.2, -2.05], [1.2, -1.9], [1.3, -1.9]], .02);
    });
    return b.build('tanda', D.fit);
  };
}
