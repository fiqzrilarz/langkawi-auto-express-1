/* Wheelhouse with its faceted brow, and the mast platform on the roof. */
'use strict';
{
  const { mix, add, sub, mul, unit } = LAE.V, { Bag, rect, circle, region, C, D } = LAE, both = fn => [1, -1].forEach(fn);
  /* half plan of the glass at sill level, port side, from aft to the centreline */
  const HALF = [[19.7, 3.55], [22.75, 3.55], [24.2, 2.85], [24.93, 1.82], [25.17, .62]];
  const ring = [...HALF, ...HALF.slice().reverse().map(p => [p[0], -p[1]])];
  const CEN = [21.6, 0];
  const grow = (p, d) => { const i = HALF.findIndex(q => q[0] === p[0] && q[1] === Math.abs(p[1])), n = [[0, 1], [.42, .9], [.72, .7], [.9, .44], [1, .16]][i]; return [p[0] + n[0] * d, p[1] + Math.sign(p[1]) * n[1] * d]; };
  const zf = 7.2, zs = 8.24, zg = 9.2;
  D.wheelhouse = { ring, zf, zs, zg };

  LAE.buildBridge = () => {
    const b = new Bag(), at = (d, z) => ring.map(p => [...grow(p, d), z]), n = ring.length;
    const band = (col, A, B, i0 = 0, i1 = n - 1) => { for (let i = i0; i < i1; i++) b.quad(col, A[i], A[i + 1], B[i + 1], B[i]); };
    /* wall under the windows; the port and starboard doors sit in the straight part */
    const lo = at(-.02, zf), hi = at(0, zs); band(C.white, lo, hi, 1, n - 2);
    both(s => {
      const w = (x0, x1, z0, z1, c, y = 3.55) => b.quad(c, [x0, y * s, z0], [x1, y * s, z0], [x1, (y + (z1 > zs ? (z1 - zs) * .33 : 0)) * s, z1], [x0, (y + (z1 > zs ? (z1 - zs) * .33 : 0)) * s, z1]);
      w(19.7, 20.35, zf, zs, C.white); w(19.7, 20.35, zs, zg, C.white); w(21.2, 22.75, zf, zs, C.white); w(21.2, 21.4, zs, zg, C.white);
      /* sliding door, blue as on the yard photo, half open */
      b.boxs(s, C.white, 20.33, 20.39, 3.5, 3.62, zf, zg); b.boxs(s, C.white, 21.16, 21.22, 3.5, 3.62, zf, zg); b.boxs(s, C.white, 20.33, 21.22, 3.5, 3.72, 9.08, zg);
      b.boxs(s, C.hull, 19.75, 20.45, 3.66, 3.7, zf + .05, 9.1); b.torus(C.steel, [20.1, 3.71 * s, 8.1], [0, 1, 0], .12, .012, 16, 4); b.use('glass', () => b.boxs(s, C.glass, 19.95, 20.25, 3.7, 3.71, 8.45, 8.95));
    });
    /* glass, leaning outward, one pane to each facet, with dark mullions */
    const g0 = at(0, zs), g1 = at(.34, zg), P = (i, t, k) => { const a = mul(add(mul(g0[i], 1 - k), mul(g1[i], k)), 1), c = add(mul(g0[i + 1], 1 - k), mul(g1[i + 1], k)); return add(mul(a, 1 - t), mul(c, t)); };
    b.use('glassBridge', () => { for (let i = 0; i < n - 1; i++) { let t0 = 0, t1 = 1; if (i === 0) t0 = .56; if (i === n - 2) t1 = .44; const q = P(i, .5, .5); b.pane(C.glass, [P(i, t0, 0), P(i, t1, 0), P(i, t1, 1), P(i, t0, 1)], [q[0] - 21.6, q[1], 0]); } });
    for (let i = 1; i < n - 1; i++) b.bar(0x1a1d20, g0[i], g1[i], .07, .07); both(s => b.bar(0x1a1d20, [21.4, 3.55 * s, zs], [21.4, 3.87 * s, zg], .07, .07));
    for (let i = 0; i < n - 1; i++) { if (i === 0 || i === n - 2) continue; b.bar(0x1a1d20, g0[i], g0[i + 1], .06, .05); b.bar(0x1a1d20, g1[i], g1[i + 1], .06, .05); }
    /* clear-view screens in the panes either side of the centre pane */
    both(s => { const i = s > 0 ? 3 : 5, c = P(i, .5, .5), nn = unit([.93, .3 * s, -.33]); b.torus(0xdfe3e5, add(c, mul(nn, .03)), nn, .26, .012, 28, 5); b.torus(0xb9bfc2, add(c, mul(nn, .03)), nn, .06, .02, 14, 5); });
    /* brow: shaded facet flaring out, light bevel on top, flat roof running aft */
    const r0 = at(.36, zg - .02), r1 = at(.62, 9.47), r2 = at(.38, 9.68); band(C.white, r0, r1); band(0xfaf9f5, r1, r2); region.fill([r2.map(p => [p[0], p[1]])]).forEach(t => b.tri(0xf4f3ee, ...t.map(p => [p[0], p[1], 9.68]))); region.fill([r0.map(p => [p[0], p[1]])]).forEach(t => b.tri(0xe6e4dc, ...t.map(p => [p[0], p[1], 9.19])));
    both(s => { b.quad(C.white, [19.7, 3.9 * s, 9.18], [19.7, 0, 9.18], [19.7, 0, 9.68], [19.7, 3.9 * s, 9.6]); });
    b.surf(0xf6f5f0, 1, 6, (u, v) => { const y = mix(-3.9, 3.9, v); return [mix(18.6, 20, u), y, mix(9.25 + .33 * (1 - Math.pow(Math.abs(y) / 6.86, 2.4)) + .04, 9.69, u)]; });
    /* floor, back wall and consoles */
    region.fill([lo.map(p => [p[0], p[1]])]).forEach(t => b.tri(C.floor, ...t.map(p => [p[0], p[1], 7.235])));
    b.plate(0xeceae3, rect(-3.55, 7.2, 3.55, 9.18), [rect(-.45, 7.2, .45, 9.0)], (y, z, d) => [19.75 - d, y, z], { th: .05 }); b.box(0x9a7b57, 19.66, 19.7, -.45, .45, 7.2, 9.0);
    b.hexa(0x3f464c, [[23.3, -2.1, 7.24], [24.35, -1.6, 7.24], [24.35, 1.6, 7.24], [23.3, 2.1, 7.24]], [[23.45, -2.1, 8.02], [24.45, -1.6, 8.22], [24.45, 1.6, 8.22], [23.45, 2.1, 8.02]]);
    b.use('decal', () => { [[-1.5, -.95], [-.8, -.25], [.25, .8], [.95, 1.5]].forEach(([a, c]) => b.quad(0x0b1a24, [23.62, a, 8.075], [24.15, a, 8.175], [24.15, c, 8.175], [23.62, c, 8.075])); });
    b.use('lamp', () => { [[-1.45, -1.0], [.3, .75]].forEach(([a, c]) => b.quad(0x2b6f5a, [23.68, a, 8.09], [24.1, a, 8.17], [24.1, c, 8.17], [23.68, c, 8.09])); });
    b.torus(0x22262a, [23.42, 0, 8.02], [-.8, 0, .6], .17, .018, 20, 6); b.tube(0x22262a, [23.5, 0, 7.95], [23.42, 0, 8.02], .03, 8);
    both(s => { b.tube(C.dark, [22.4, .95 * s, 7.24], [22.4, .95 * s, 7.7], .05, 8); b.box(0x2b2f36, 22.12, 22.66, .95 * s - .27, .95 * s + .27, 7.7, 7.84); b.hexa(0x2b2f36, [[22.06, .95 * s - .27, 7.8], [22.2, .95 * s - .27, 7.8], [22.2, .95 * s + .27, 7.8], [22.06, .95 * s + .27, 7.8]], [[21.96, .95 * s - .24, 8.5], [22.06, .95 * s - .24, 8.5], [22.06, .95 * s + .24, 8.5], [21.96, .95 * s + .24, 8.5]]); });
    b.box(0xd9d4c6, 19.9, 20.6, -3.3, -1.1, 7.24, 8.05); b.box(0x9a7b57, 19.88, 20.62, -3.32, -1.08, 8.05, 8.09); b.box(0xd9d4c6, 19.9, 20.4, 1.1, 3.2, 7.24, 8.6);
    return b.build('anjung', (x, y, z) => [x - .3, y, z]);
  };

  LAE.buildMast = () => {
    const b = new Bag(), zr = 9.68, zp = 10.98;
    /* two fins, long at the foot, leaning in to the platform */
    both(s => b.hexa(0xf7f6f1, [[20.0, 1.78 * s, zr - .05], [22.9, 1.78 * s, zr - .05], [22.9, 1.52 * s, zr - .05], [20.0, 1.52 * s, zr - .05]], [[20.75, 1.5 * s, zp], [22.55, 1.5 * s, zp], [22.55, 1.28 * s, zp], [20.75, 1.28 * s, zp]]));
    /* platform: flat on top, thin at the tips, deeper over the fins */
    const plan = [[20.15, 1.3], [23.15, 1.3]], tip = [[20.55, 2.36], [22.55, 2.36]], T = 11.12, c = .06;
    both(s => { const a = plan.map(p => [p[0], p[1] * s]), t = tip.map(p => [p[0], p[1] * s]); b.hexa(0xf7f6f1, [[a[0][0], a[0][1], T - .24], [a[1][0], a[1][1], T - .24], [t[1][0], t[1][1], T - c], [t[0][0], t[0][1], T - c]], [[a[0][0], a[0][1], T], [a[1][0], a[1][1], T], [t[1][0], t[1][1], T], [t[0][0], t[0][1], T]]); });
    b.box(0xf7f6f1, 20.15, 23.15, -1.3, 1.3, T - .24, T);
    /* T aerial with its stays, scanner dome, amber lamp, forward lantern, whips */
    b.tube(C.white, [21.2, -.72, T], [21.2, -.72, 13.12], .045, 8); b.bar(C.white, [21.2, -1.42, 13.12], [21.2, -.02, 13.12], .05, .04); [-1.35, -1.15, -.3, -.1].forEach(y => b.tube(C.steel, [21.2, y, 13.1], [21.2, y + (y < -.7 ? .06 : -.06), T + .02], .006, 3));
    b.tube(C.white, [22.35, .12, T], [22.35, .12, T + .14], .12, 12); b.surf(0xf9f9f6, 18, 6, (u, v) => { const a = u * 6.283185, r = [.0, .3, .345, .35, .33, .22, 0][Math.round(v * 6)], z = [0, 0, .05, .14, .22, .29, .31][Math.round(v * 6)]; return [22.35 + r * Math.cos(a), .12 + r * Math.sin(a), T + .14 + z]; }, { wrapU: true });
    b.tube(C.white, [21.9, -.18, T], [21.9, -.18, T + .32], .03, 6); b.tube(0xf0641e, [21.9, -.18, T + .32], [21.9, -.18, T + .52], .07, 12, .055, true);
    const lantern = (x, y, z) => { b.tube(C.black, [x, y, z], [x, y, z + .06], .115, 12, .115, true); b.tube(0x2a2d31, [x, y, z + .06], [x, y, z + .2], .075, 10); b.tube(C.black, [x, y, z + .2], [x, y, z + .28], .115, 12, .09, true); };
    b.tube(C.white, [22.2, 1.95, T], [22.2, 1.95, T + .46], .035, 7); lantern(22.2, 1.95, T + .46);
    b.tube(C.white, [22.6, 3.0, 9.6], [22.6, 3.0, 11.75], .045, 8); lantern(22.6, 3.0, 11.75); lantern(22.6, 3.0, 10.85);
    b.tube(C.white, [21.3, 3.25, 9.6], [21.3, 3.25, 12.35], .055, 8); lantern(21.3, 3.25, 12.35);
    [[20.7, -2.32, 1.7], [20.9, -2.05, .35], [20.7, 2.3, 1.6], [22.4, -2.3, .3]].forEach(([x, y, h]) => { b.tube(C.white, [x, y, T], [x, y, T + Math.min(h, .3)], .02, 5); b.tube(C.white, [x, y, T + .1], [x, y, T + h], .009, 4); });
    [[22.6, -3.4, 1.35], [20.6, -3.6, 1.3]].forEach(([x, y, h]) => b.tube(C.white, [x, y, 9.62], [x, y, 9.62 + h], .01, 4));
    /* searchlight, horn, covered light */
    const sx = 23.35, sz = 10.55; b.tube(C.white, [sx, 0, 9.66], [sx, 0, 10.2], .05, 8); b.bar(C.white, [sx, -.36, 10.22], [sx, .36, 10.22], .05, .05); both(s => b.bar(C.white, [sx, .36 * s, 10.2], [sx, .36 * s, sz], .04, .05));
    b.tube(C.white, [sx - .24, 0, sz], [sx + .24, 0, sz], .3, 20, .33); b.tube(C.white, [sx - .24, 0, sz], [sx - .34, 0, sz], .3, 20, .12, true); b.torus(C.white, [sx + .24, 0, sz], [1, 0, 0], .33, .025, 24, 6); b.use('decal', () => b.region(0x15181b, [circle(0, sz, .315, 22)], (y, z) => [sx + .23, y, z]));
    b.tube(C.dark, [23.5, -1.05, 9.68], [23.5, -1.05, 9.86], .03, 6); b.ball(0x34383c, [23.52, -1.05, 9.96], .13); b.tube(C.dark, [23.4, 1.05, 9.68], [23.4, 1.05, 9.86], .03, 6); b.tube(0x5f8f74, [23.3, 1.05, 9.98], [23.66, 1.05, 9.94], .12, 14, .19, true);
    return b.build('tiang', (x, y, z) => [x - .3, y, z]);
  };
}
