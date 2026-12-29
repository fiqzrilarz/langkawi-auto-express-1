/* Superstructure: side shell and livery, casings, transom, passenger decks, front face, saloons, funnels, rafts, outside stairs. */
'use strict';
{
  const { mix, clamp, add, sub, mul, unit } = LAE.V, { Bag, rect, rrect, circle, region, C, D, corr, folds, pin } = LAE;
  const both = fn => [1, -1].forEach(fn), Z2 = 4.85, Z3 = 7.15, XF = D.front, camb = y => 1 - (y / 9) ** 2;
  Object.assign(D, { Z2, Z3 });

  /* ---------- openings read off the profile photos (x0, x1, z0, z1) ---------- */
  const cheekX = [[20.45, 21.25], [21.45, 22.25], [22.5, 23.25], [23.5, 24.25], [24.5, 25.22]];
  const OPEN = {
    '-1': { mid: [[11.25, 12], [12.3, 13], [13.3, 14], [14.35, 15.05], [15.35, 16.05], [16.3, 17.05], [17.4, 18.1], [18.4, 19.1]].map(a => [...a, 3.3, 4.05]), door: [18.4, 19.2, .03, 2.0], low: [[1, 1.8, 1.2, 1.65], [1.1, 1.8, .1, .55], [4.1, 4.85, 1.3, 1.95], [12.3, 13, 1.3, 1.95], [11.35, 12.1, .1, .55]] },
    '1': { mid: [[11.5, 12.15], [13.5, 14.2], [16.6, 17.25], [18.65, 19.3]].map(a => [...a, 3.3, 4.05]), door: [12.45, 13.15, .03, 1.9], low: [[1.1, 1.85, 1.2, 1.75], [1.15, 1.85, .1, .55], [4.1, 4.85, 1.3, 1.95], [18.6, 19.25, 1.3, 1.95], [11.35, 12.1, .1, .55]] }
  };
  const rr4 = ([a, b, c, d], r = .07) => rrect(a, c, b, d, r, 2);
  const shellHoles = s => { const o = OPEN[s]; return [...o.mid.map(w => rr4(w, .05)), rr4(o.door, .04), ...o.low.map(w => rr4(w)), ...cheekX.flatMap(c => [rr4([...c, 1.3, 2.03], .05), rr4([...c, 3.32, 4.1], .05)]), rrect(22.24, .24, 22.96, .74, .1, 2), [[20.7, .03], [22.0, .03], [22.0, .14], [20.7, .14]], [[23.2, .03], [25.2, .03], [25.2, .14], [23.2, .14]]]; };

  LAE.buildShell = () => {
    const b = new Bag();
    both(s => {
      const at = (x, z, d) => [x, (9 - d) * s, z];
      b.plate(C.white, [[0, .02], [XF, .02], [XF, 4.8], [-1, 4.8], [-1, 4.35], [0, 3.7]], shellHoles(s), at, { th: .09, back: C.off });
      /* frames inside the open bay behind the front face */
      for (let x = 21.35; x < 25; x += 1.02) { b.boxs(s, C.off, x - .01, x + .01, 8.52, 8.92, .05, 4.6); b.boxs(s, C.white, x - .05, x + .05, 8.5, 8.52, .05, 4.6); } [1.1, 2.55, 4.25].forEach(z => b.boxs(s, C.off, 20.3, 25.3, 8.78, 8.92, z, z + .015));
      b.boxs(s, C.white, XF - .25, XF, 8.72, 9, .02, 4.75);
      /* window glass in the closed row and the dark doorway */
      b.use('glass', () => OPEN[s].mid.forEach(w => b.pane(C.glass, [at(w[0], w[2], .06), at(w[1], w[2], .06), at(w[1], w[3], .06), at(w[0], w[3], .06)], [0, s, 0])));
      const d = OPEN[s].door; b.boxs(s, 0x5a6066, d[0] + .02, d[1] - .02, 8.55, 8.6, .05, d[3]); b.boxs(s, C.white, d[0], d[0] + .03, 8.6, 8.92, .03, d[3]); b.boxs(s, C.white, d[1] - .03, d[1], 8.6, 8.92, .03, d[3]);
      OPEN[s].low.forEach(w => { const f = rr4([w[0] - .015, w[1] + .015, w[2] - .015, w[3] + .015], .08); b.pipe(C.white, [...f, f[0]].map(p => at(p[0], p[1], -.01)), .018, 5); });
      const f = rrect(22.23, .22, 22.97, .75, .12, 3); b.pipe(C.white, [...f, f[0]].map(p => at(p[0], p[1], 0)), .035, 6);
      /* ladder rungs below the funnel casing */
      for (let z = .6; z < 4.6; z += .3) b.tube(C.white, [8.0, 9.06 * s, z], [8.0 + .34, 9.06 * s, z], .012, 4);
    });
    return b.build('sisi');
  };

  /* slanting stripes, web address, slogans */
  LAE.buildLivery = () => {
    const b = new Bag(); b.mat = 'decal';
    both(s => {
      const holes = shellHoles(s).slice(0, 14), at = (x, z) => [x, 9.012 * s, z];
      [[C.blue, 8.47, 9.95, 12.86, 14.4], [C.orange, 10.05, 11.65, 14.55, 16.05], [C.stripe, 11.75, 13.3, 16.17, 17.75]].forEach(([c, a, d, e, f]) => { let R = [[[a, .03], [d, .03], [f, 4.79], [e, 4.79]]]; holes.forEach(h => { R = region.minus(R, h); }); b.region(c, R, at); });
      const T = (x0, z0, w, h, key, col, ang = 0) => { const L = LAE.letters[key], c = Math.cos(ang), n = Math.sin(ang), dir = s > 0 ? -1 : 1; b.text(col, key, (u, v) => at(x0 + dir * (u * c - v * n), z0 + u * n + v * c), h, w); };
      if (s < 0) { T(1.3, 2.93, 3.62, .74, 'langkawi', C.navy); T(5.08, 2.93, 1.98, .74, 'auto', C.stripe); T(7.08, 2.93, 1.7, .74, 'com', C.navy); T(.62, 3.52, 2.15, .4, 'book', C.ink, .4); T(6.15, 2.36, 3.35, .39, 'cruise', C.ink); }
      else { T(9.4, 2.93, 3.6, .74, 'langkawi', C.navy); T(5.64, 2.93, 1.96, .74, 'auto', C.stripe); T(3.66, 2.93, 1.68, .74, 'com', C.navy); T(10.2, 3.42, 2.15, .4, 'book', C.ink, .42); T(4.25, 2.36, 3.45, .39, 'cruise', C.ink); }
    });
    return b.build('livery');
  };

  /* stern above the main deck: portals, mooring windows, brackets under the overhang */
  LAE.buildTransom = () => {
    const b = new Bag();
    both(s => {
      const holes = [rrect(3.42, 1.25, 5.58, 4.5, [.35, .35, .12, .12], 4), rrect(5.95, 1.15, 8.8, 1.95, .3, 4), rrect(5.95, 3.6, 8.8, 4.45, [.3, .3, .06, .06], 4)];
      [[.02, .15], [2.3, 2.44]].forEach(([a, c]) => [[5.95, 6.75], [6.95, 7.75], [7.95, 8.75]].forEach(([p, q]) => holes.push(rect(p, a, q, c))));
      b.plate(C.white, [[3.05, .02], [8.95, .02], [8.95, 4.8], [0, 4.8], [0, 4.5], [3.05, 4.5]], holes, (y, z, d) => [d, y * s, z], { th: .1, back: C.off });
      [holes[1], holes[0]].forEach(h => b.pipe(C.white, [...h, h[0]].map(p => [-.01, p[0] * s, p[1]]), .03, 6));
      b.boxs(s, C.white, .1, .75, 3.05, 3.4, .02, 4.45); b.boxs(s, C.white, .1, .75, 5.6, 5.75, .02, 4.45);
      [3.22, 5.72].forEach(y => b.hexa(C.white, [[0, (y - .02) * s, 3.7], [-1, (y - .02) * s, 4.35], [-1, (y - .02) * s, 4.75], [0, (y - .02) * s, 4.75]], [[0, (y + .02) * s, 3.7], [-1, (y + .02) * s, 4.35], [-1, (y + .02) * s, 4.75], [0, (y + .02) * s, 4.75]]));
      /* bitts and rollers in the mooring corners */
      [[1.4, 7.6, 0], [1.4, 7.4, 2.5]].forEach(([x, y, z]) => { [-.3, .3].forEach(d => { b.tube(C.deckDark, [x, (y + d) * s, z], [x, (y + d) * s, z + .5], .11, 12); b.tube(C.deckDark, [x, (y + d) * s, z + .5], [x, (y + d) * s, z + .55], .15, 12, .15, true); }); b.boxs(s, C.deckDark, x - .2, x + .2, y - .5, y + .5, z, z + .05); });
      b.tube(C.steel, [.2, 6.1 * s, 1.2], [.2, 8.7 * s, 1.2], .05, 8); b.tube(C.steel, [.2, 6.1 * s, 3.66], [.2, 8.7 * s, 3.66], .05, 8);
      b.pipe(0xd8c48e, [[1.4, 7.3 * s, .35], [.6, 7.5 * s, 1.2], [.2, 7.6 * s, 1.27], [-.08, 7.6 * s, 1.1], [-.12, 7.62 * s, .5]], .03, 6);
    });
    return b.build('buritan');
  };

  /* ---------- corrugated walls ---------- */
  const cwall = (b, col, u0, u1, lo, hi, at, holes = []) => {
    const f = typeof lo === 'function' ? lo : () => lo, g = typeof hi === 'function' ? hi : () => hi, U = [u0, ...folds(u0, u1), u1]; let R = [];
    for (let i = 0; i < U.length - 1; i++) if (g(U[i]) - f(U[i]) > .001 || g(U[i + 1]) - f(U[i + 1]) > .001) R.push([[U[i], f(U[i])], [U[i + 1], f(U[i + 1])], [U[i + 1], g(U[i + 1])], [U[i], g(U[i])]]);
    holes.forEach(h => { R = region.minus(R, h); }); b.region(col, R, (u, v) => at(u, v, corr(u))); return b;
  };
  LAE.cwall = cwall;

  /* car deck: side casings with the mezzanine, pillars, deck beams overhead */
  LAE.buildCasing = () => {
    const b = new Bag(), W = D.cas, XA = 6.3, XB = 20.2, seam = [2.06, 2.18];
    both(s => {
      const doors = [[8.4, 9.2], [15.4, 16.2]].map(([a, c]) => rect(a, 0, c, 2.0)), aft = rrect(6.9, .1, 7.7, 2.02, .1, 3), fwd = rrect(8.02, .1, 8.84, 2.02, .12, 3), side = (x, z, d) => [x, (W + d) * s, z], front = (y, z, d) => [XB - d, y * s, z];
      /* long wall: lower and upper sheets with the flat strip between them, open at the after end below the mezzanine */
      cwall(b, C.white, XA, XB, .02, seam[0], side, doors); cwall(b, C.white, .75, XB, seam[1], 4.45, side); b.boxs(s, C.white, .75, XB, W - .02, W + .07, seam[0], seam[1]);
      b.plate(C.off, rect(XA, .02, XB, seam[0]), doors.map(d => d.map(p => p.slice())), (x, z, d) => [x, (W + .07 + d) * s, z], { th: 0 }); b.quad(C.off, side(.75, seam[1], .07), side(XB, seam[1], .07), side(XB, 4.45, .07), side(.75, 4.45, .07));
      b.plate(C.white, rect(W, .02, 8.92, 2.37), [aft], (y, z, d) => [XA + d, y * s, z], { th: .05, back: C.off });
      [1.0, 3.6].forEach(x => b.boxs(s, C.white, x - .06, x + .06, W, W + .12, 0, 2.37));
      /* front wall facing the open deck: corrugated inboard, flat with a doorway outboard */
      cwall(b, C.white, W, 7.55, .02, seam[0], front); cwall(b, C.white, W, 7.55, seam[1], 4.45, front); b.boxs(s, C.white, XB - .07, XB + .02, W, 7.55, seam[0], seam[1]);
      b.plate(C.white, rect(7.55, .02, 8.92, 4.45), [fwd], (y, z, d) => [XB + .005 - d, y * s, z], { th: .05, back: C.off }); b.pipe(C.steel, [...fwd, fwd[0]].map(p => [XB + .01, p[0] * s, p[1]]), .02, 5);
      b.quad(C.off, [XB - .08, W * s, .02], [XB - .08, 7.55 * s, .02], [XB - .08, 7.55 * s, 4.45], [XB - .08, W * s, 4.45]);
      b.boxs(s, C.grey, XB, XB + .07, 8.08, 8.78, 2.42, 2.52);
      [5.36, 5.47, 5.58].forEach(y => b.pipe(0xdadcd8, [[XB + .1, y * s, 2.16], [XB + .1, y * s, 4.12], [XB + .1, (y - .16) * s, 4.24]], .04, 6));
      doors.forEach(d => { b.boxs(s, 0x8d9498, d[0][0], d[1][0], W + .08, W + .11, .02, 2.0); b.boxs(s, C.white, d[0][0] - .06, d[0][0], W - .02, W + .08, .02, 2.06); b.boxs(s, C.white, d[1][0], d[1][0] + .06, W - .02, W + .08, .02, 2.06); b.tube(C.dark, [d[0][0] + .1, (W + .04) * s, 1.0], [d[0][0] + .1, (W + .04) * s, 1.12], .02, 5); });
      /* mezzanine, and the passengers' stairs in the after corner */
      let R = region.minus(region.minus([rect(.1, W + .08, XB - .06, 8.9)], rect(1.75, 7.35, 5.9, 8.75)), rect(1.75, 6.05, 4.6, 7.0)); b.region(C.deck, R, (x, y) => [x, y * s, 2.45]); b.region(C.off, R, (x, y) => [x, y * s, 2.37]);
      b.stairs({ a: [5.7, 8.05 * s, 0], b: [1.75, 8.05 * s, 2.45], w: [0, .95, 0] }); b.stairs({ a: [1.75, 6.5 * s, 2.45], b: [5.0, 6.5 * s, Z2], w: [0, .85, 0] });
      b.rail(C.white, [[1.75, 7.35 * s, 2.45], [5.9, 7.35 * s, 2.45], [5.9, 8.75 * s, 2.45]], { h: 1 });
      for (let i = 0; i < 7; i++) b.quad(i % 2 ? C.black : C.yellow, [5.91, (7.35 + i * .2) * s, 2.33], [5.91, (7.55 + i * .2) * s, 2.33], [5.91, (7.55 + i * .2) * s, 2.48], [5.91, (7.35 + i * .2) * s, 2.48]);
      b.torus([C.life, C.life, C.life, C.white], [.13, 5.85 * s, 1.0], [1, 0, 0], .3, .055, 24, 8);
      /* pillars with hazard bands */
      [25.2, 20.2, 15.1, 10, 5].forEach(x => { b.tube(C.white, [x, 3.07 * s, 1.15], [x, 3.07 * s, 4.45], .1, 12); for (let i = 0; i < 11; i++) b.tube(i % 2 ? C.black : C.yellow, [x, 3.07 * s, i * .105], [x, 3.07 * s, (i + 1) * .105], .125, 12); });
      b.boxs(s, C.off, .1, 25.25, 2.97, 3.17, 4.4, 4.72); b.boxs(s, C.off, .1, XB, W - .1, W + .1, 4.45, 4.72);
      /* lights, pipes, loudspeakers overhead */
      for (let x = 2.5; x < 25; x += 3.2) { b.boxs(s, C.white, x, x + 1.2, 4.35, 4.5, 4.44, 4.52); b.use('lamp', () => b.boxs(s, 0xfafcf4, x + .03, x + 1.17, 4.37, 4.48, 4.42, 4.44)); }
      b.pipe(0xdadcd8, [[.9, 5.05 * s, 4.32], [XB + .1, 5.05 * s, 4.32]], .045, 6); b.tube(C.black, [25.0, 3.5 * s, 4.16], [25.0, 3.5 * s, 4.42], .13, 14, .1, true);
      /* gusset and post at the front corners */
      b.boxs(s, C.white, XF - .1, XF, 8.3, 8.74, 4.36, 4.42); [XF - .09, XF - .01].forEach(x => b.poly(C.white, [[x, 8.3 * s, 4.42], [x, 8.74 * s, 4.42], [x, 8.74 * s, 3.98]])); b.quad(C.white, [XF - .09, 8.3 * s, 4.42], [XF - .01, 8.3 * s, 4.42], [XF - .01, 8.74 * s, 3.98], [XF - .09, 8.74 * s, 3.98]);
    });
    b.pipe(0xdadcd8, [[XB + .16, -5.4, 4.2], [XB + .16, 5.4, 4.2]], .035, 6);
    b.pipe(C.orange, [[XF + .05, -3.2, 4.35], [XF + .05, -8.45, 4.34], [XF + .05, -8.66, 4.27], [XF + .05, -8.76, 4.08], [XF + .05, -8.78, .2]], .035, 6);
    /* air conditioner on the starboard front wall */
    b.box(C.white, XB + .06, XB + .38, -8.55, -7.62, 2.86, 3.6); b.torus(C.dark, [XB + .385, -8.22, 3.23], [1, 0, 0], .27, .02, 24, 5); b.use('decal', () => b.region(0x6a7175, [circle(-8.22, 3.23, .26, 24)], (y, z) => [XB + .386, y, z])); b.box(C.grey, XB, XB + .4, -8.5, -8.44, 2.8, 2.86); b.box(C.grey, XB, XB + .4, -7.73, -7.67, 2.8, 2.86); b.pipe(C.dark, [[XB + .2, -7.62, 3.1], [XB + .2, -7.45, 3.05], [XB + .06, -7.42, 2.9]], .03, 5);
    for (let x = 1.4; x < 25; x += 1.28) { const y = 8.9; b.box(C.off, x - .012, x + .012, -y, y, 4.52, 4.74); b.box(C.off, x - .07, x + .07, -y, y, 4.5, 4.52); }
    return b.build('selongsong');
  };

  /* ---------- deck 2 ---------- */
  const PX = { aft: 5.75, fwd: 6.8, step: 10.3, front: 20.3, back: .1 };       /* lower saloon plan */
  D.PX = PX;
  const promOut = s => { const o = [[4.13, 9]]; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; o.push([-.6 - .4 * Math.sin(a), 8.6 + .4 * Math.cos(a)]); } return o.map(p => [p[0], p[1] * s]); };

  LAE.buildDeck2 = () => {
    const b = new Bag();
    /* plating with the stair openings, dark green walkway */
    let R = [rect(-1, -8.98, 25.35, 8.98)]; both(s => { R = region.minus(R, s > 0 ? rect(1.9, 6.05, 4.9, 6.95) : rect(1.9, -6.95, 4.9, -6.05)); });
    b.region(C.deck, R, (x, y) => [x, y, Z2]); b.region(C.off, R, (x, y) => [x, y, 4.74]);
    b.box(C.white, -1.02, -.97, -9, 9, 4.4, Z2); both(s => { b.boxs(s, C.white, -1, 25.3, 8.96, 9, 4.74, Z2); });
    for (let y = -7.2; y < 8; y += 1.44) b.box(C.off, -.97, 0, y - .01, y + .01, 4.5, 4.74);
    /* bulwark round the stern with a slit at its foot */
    const path = [...promOut(1), ...promOut(-1).reverse()], n = path.length, nrm = path.map((p, i) => { const a = path[Math.max(0, i - 1)], c = path[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; });
    const S = (d, z) => i => [path[i][0] + nrm[i][0] * d, path[i][1] + nrm[i][1] * d, z], strip = (col, A, B) => { for (let i = 0; i < n - 1; i++) b.quad(col, A(i), A(i + 1), B(i + 1), B(i)); };
    strip(C.white, S(0, 4.98), S(0, 5.93)); strip(C.off, S(.05, 4.98), S(.05, 5.93)); strip(C.white, S(-.02, 5.93), S(.12, 5.93)); strip(C.white, S(-.02, 5.93), S(-.02, 5.89)); strip(C.white, S(0, 4.98), S(.05, 4.98));
    for (let i = 0; i < n - 1; i++) { const a = S(.03, Z2)(i), c = S(.03, Z2)(i + 1), k = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / .62)); for (let j = 0; j < k; j++) { const p = add(a, mul(sub(c, a), j / k)); b.box(C.off, p[0] - .02, p[0] + .02, p[1] - .02, p[1] + .02, Z2, 5.0); } }
    both(s => {
      b.boxs(s, C.white, 4.09, 4.15, 8.88, 9, Z2, 6.72);
      [-.9, .1, 1.08, 2.08, 3.09].forEach(x => b.boxs(s, C.white, x - .035, x + .035, 8.88, 8.96, 5.9, 6.72)); [7.6, 6.5].forEach(y => b.boxs(s, C.white, -.95, -.88, y - .035, y + .035, 5.9, 6.72));
      /* rails and raft cradles along the open edge */
      b.rail(C.white, [[4.2, 8.25 * s, Z2], [8.1, 8.25 * s, Z2]], { h: 1.05, step: 1, heights: [1.05, .72, .38] }); b.rail(C.white, [[10.5, 8.25 * s, Z2], [17.95, 8.25 * s, Z2]], { h: 1.05, step: 1.05, heights: [1.05, .72, .38] });
      for (let z = 5.0; z < 6.0; z += .2) b.tube(C.white, [4.28, 8.95 * s, z], [4.62, 8.95 * s, z], .014, 5); b.tube(C.white, [4.62, 8.95 * s, Z2], [4.62, 8.95 * s, 6.0], .018, 5);
      /* rail round the stair opening */
      b.rail(C.white, [[4.95, 6.98 * s, Z2], [1.85, 6.98 * s, Z2], [1.85, 6.05 * s, Z2]], { h: 1, step: 1 });
      /* promenade benches */
      [[-.2, 3.4], [11.4, 14.6], [15, 18]].forEach(([a, c]) => { if (a > 0) { b.boxs(s, C.deckDark, a, c, 6.95, 7.35, Z2 + .38, Z2 + .44); for (let x = a + .2; x < c; x += 1) b.boxs(s, C.dark, x, x + .05, 7.0, 7.3, Z2, Z2 + .38); } });
      b.torus([C.life, C.life, C.life, C.white], [2.6, 8.92 * s, 5.45], [0, 1, 0], .3, .055, 24, 8); b.torus([C.life, C.life, C.life, C.white], [16.9, 8.2 * s, 5.55], [0, 1, 0], .3, .055, 24, 8);
    });
    return b.build('dek2');
  };

  LAE.buildRafts = () => {
    const b = new Bag();
    const raft = (x, y, z, s) => {
      const L = 1.42, R = .345; b.surf(0xf0f1ee, 16, 18, (u, v) => { const t = Math.abs(u - .5) * 2, r = R * (t > .86 ? Math.sqrt(Math.max(0, 1 - ((t - .86) / .14) ** 2)) * .35 + (t > .999 ? 0 : .65) * (1 - (t - .86) * 1.2) : 1) * (1 - .05 * (Math.abs((u * 6) % 1 - .5) < .07 ? 1 : 0)), a = v * 6.283185; return [x + (u - .5) * L, y + r * Math.cos(a), z + r * Math.sin(a)]; }, { wrapV: true });
      [-.36, 0, .36].forEach(d => b.torus(C.grey, [x + d, y, z], [1, 0, 0], R + .004, .012, 20, 4));
      [-.42, .42].forEach(d => { b.boxs(s, C.white, x + d - .03, x + d + .03, Math.abs(y) - .3, Math.abs(y) + .3, z - .42, z - .33); b.tube(C.white, [x + d, y - .26, z - .75], [x + d, y - .26, z - .33], .025, 5); b.tube(C.white, [x + d, y + .26, z - .75], [x + d, y + .26, z - .33], .025, 5); });
      b.box(C.dark, x - .13, x + .13, y - .06, y + .06, z + R - .01, z + R + .012);
    };
    both(s => { [5.55, 7.1].forEach(x => raft(x, 8.64 * s, 5.4, s)); [11.6, 13.15, 14.7, 16.25].forEach(x => raft(x, 8.64 * s, 5.4, s)); if (s < 0) raft(5.45, 8.64 * s, 6.3, s); });
    return b.build('rakit');
  };

  /* walls with real window openings and dark glass */
  const wall = (b, outline, wins, at, o = {}) => { b.plate(o.col ?? C.white, outline, wins, at, { th: o.th ?? .07, back: o.back ?? 0xeceae3 }); b.use('glass', () => wins.forEach((w, i) => { if (o.clear && o.clear.includes(i)) return; const out = sub(at(w[0][0], w[0][1], 0), at(w[0][0], w[0][1], 1)); region.fill([w]).forEach(t => b.pane(C.glass, t.map(p => at(p[0], p[1], .02)), out)); })); };
  LAE.glazedWall = wall;

  LAE.buildSaloon2 = () => {
    const b = new Bag(), z0 = Z2, z1 = 7.03, split = (a, c, w, g) => { const n = Math.max(1, Math.round((c - a) / w)), o = []; for (let i = 0; i < n; i++) o.push([mix(a, c, i / n) + g / 2, mix(a, c, (i + 1) / n) - g / 2]); return o; };
    both(s => {
      const aft = split(.7, 9.9, 1.15, .05).map(([a, c]) => rect(a, 5.75, c, 6.62)), fw = split(10.9, 19.9, 1.12, .05).map(([a, c]) => rect(a, 5.75, c, 6.62));
      wall(b, rect(PX.back, z0, PX.step, z1), aft, (x, z, d) => [x, (PX.aft - d) * s, z]);
      wall(b, rect(PX.step, z0, PX.front, z1), fw, (x, z, d) => [x, (PX.fwd - d) * s, z]);
      b.plate(C.white, rect(PX.aft, z0, PX.fwd, z1), [rrect(5.86, z0 + .06, 6.7, 6.86, .06, 2)], (y, z, d) => [PX.step + d, y * s, z], { th: .06 }); b.boxs(s, 0xdfe3e2, PX.step + .1, PX.step + .13, 5.0, 5.78, z0 + .05, 6.86);
      const f = [rrect(3.5, 5.75, 4.7, 6.62, .1, 3), rrect(4.95, 5.75, 6.3, 6.62, .1, 3), rrect(2.35, z0 + .06, 3.15, 6.86, .06, 2)]; wall(b, [[0, z0], [PX.fwd, z0], [PX.fwd, z1], [0, z1]], f, (y, z, d) => [PX.front - d, y * s, z], { clear: [2] });
      b.boxs(s, 0xdfe3e2, PX.front + .02, PX.front + .82, 3.15, 3.19, z0 + .06, 6.86);
    });
    wall(b, rect(-PX.aft, z0, PX.aft, z1), [rect(-4.72, 6.08, -.05, 6.55), rect(.05, 6.08, 4.72, 6.55)], (y, z, d) => [PX.back + d, y, z]);
    return b.build('salun2');
  };

  /* front face of deck 2: beam, painted bands, emblem, corner openings */
  LAE.buildFront = () => {
    const b = new Bag(), at = (y, z, d) => [XF - d, y, z], hole = s => { const h = s > 0 ? rrect(6.85, 5.985, 8.78, 6.93, [.24, .05, .22, .17], 5) : rrect(-8.78, 5.985, -6.85, 6.93, [.05, .24, .17, .22], 5); return h; }, H = [hole(1), hole(-1)], disc = circle(0, 6.02, 1.03, 40);
    const band = (c, a, d) => cwall(b, c, -9, 9, a, d, at, [...H, disc]);
    band(C.stripe, y => 4.73 + .2 * camb(y), 5.24); band(C.white, 5.24, 5.32); band(C.orange, 5.32, 5.63); band(C.white, 5.63, 5.72); band(C.blue, 5.72, 6.02); band(C.white, 6.02, y => 7.1 + .16 * camb(y));
    const U = [-9]; for (let y = -8; y <= 9; y++) U.push(y);
    for (let i = 0; i < U.length - 1; i++) { const a = U[i], c = U[i + 1], lo = y => 4.4 + .07 * camb(y), hi = y => 4.73 + .2 * camb(y), top = y => 7.1 + .16 * camb(y); b.quad(C.white, [XF + .02, a, lo(a)], [XF + .02, c, lo(c)], [XF + .02, c, hi(c)], [XF + .02, a, hi(a)]); b.quad(C.off, [XF + .02, a, lo(a)], [XF + .02, c, lo(c)], [XF - .3, c, lo(c)], [XF - .3, a, lo(a)]); b.quad(C.white, [XF + .02, a, hi(a)], [XF + .02, c, hi(c)], [XF - .05, c, hi(c)], [XF - .05, a, hi(a)]); b.quad(C.white, [XF + .04, a, top(a)], [XF + .04, c, top(c)], [XF - .5, c, top(c)], [XF - .5, a, top(a)]); b.quad(C.white, [XF + .04, a, top(a)], [XF + .04, c, top(c)], [XF + .04, c, top(c) - .06], [XF + .04, a, top(a) - .06]); }
    /* inside lining */
    let R = [rect(-8.95, 4.73, 8.95, 7.05)]; H.forEach(h => { R = region.minus(R, h); }); b.region(C.off, R, (y, z) => [XF - .09, y, z]); H.forEach(h => h.forEach((p, i) => { const q = h[(i + 1) % h.length]; b.quad(C.white, [XF + .01, p[0], p[1]], [XF + .01, q[0], q[1]], [XF - .1, q[0], q[1]], [XF - .1, p[0], p[1]]); }));
    /* emblem painted across the corrugations */
    b.use('decal', () => {
      const f = folds(-1.2, 1.2), on = o => (y, z) => [XF - corr(y) + o, y, z]; b.use('paint', () => b.region(C.white, region.split([disc], f), on(0)));
      pin.forEach(p => b.region({ blue: C.blue, red: C.stripe, yellow: C.orange }[p.c], region.split(p.tris.map(t => t.map(q => [.03 + q[0] * 1.638, 5.84 + q[1] * 1.638])), f), on(.007)));
    });
    /* beam floodlights and corner floodlights */
    both(s => { const y = 4.55 * s; b.tube(C.steel, [XF + .02, y, 4.7], [XF + .3, y, 4.72], .02, 5); b.hexa(C.steel, [[XF + .16, y - .17, 4.62], [XF + .3, y - .17, 4.6], [XF + .3, y + .17, 4.6], [XF + .16, y + .17, 4.62]], [[XF + .22, y - .17, 4.84], [XF + .42, y - .17, 4.8], [XF + .42, y + .17, 4.8], [XF + .22, y + .17, 4.84]]); b.use('lamp', () => b.quad(0xfdf6da, [XF + .305, y - .14, 4.61], [XF + .305, y + .14, 4.61], [XF + .42, y + .14, 4.785], [XF + .42, y - .14, 4.785])); b.box(C.black, XF - .24, XF - .08, ...[8.8 * s, 8.97 * s].sort((p, q) => p - q), 7.2, 7.5); b.tube(C.steel, [XF - .16, 8.88 * s, 7.08], [XF - .16, 8.88 * s, 7.2], .025, 6); });
    return b.build('muka');
  };

  /* side plating of the bay beside the front face, up to the deck-3 bulwark */
  LAE.buildCheek = () => {
    const b = new Bag();
    both(s => {
      const at = (x, z, d) => [x, (9 - d) * s, z], out = [[17.75, 4.8], [XF, 4.8], [XF, 7.1], [24.25, 7.1], [24.15, 8.35], [20.9, 8.35], [20.3, 7.1]];
      b.plate(C.white, out, [...cheekX.map(c => rr4([...c, 5.98, 6.77], .05)), rect(21.2, 7.27, 24.0, 7.37)], at, { th: .09, back: C.off });
      b.boxs(s, C.white, XF - .25, XF - .08, 8.72, 9, 4.75, 7.1);
      /* stiffened edge along the slope */
      [[17.75, 4.8, 20.3, 7.1], [20.3, 7.1, 20.9, 8.35], [20.9, 8.35, 24.15, 8.35]].forEach(([a, c, d, e]) => b.bar(C.white, [a, 8.93 * s, c], [d, 8.93 * s, e], .14, .02, [0, 0, 1]));
      for (let x = 21.35; x < 25; x += 1.02) {
        b.boxs(s, C.off, x - .01, x + .01, 8.74, 8.92, Z2, 7.03); b.boxs(s, C.white, x - .07, x + .07, 8.72, 8.75, Z2, 6.9);
        b.poly(C.off, [[8.74, 7.02], [8.1, 7.02], [8.12, 6.95], [8.32, 6.9], [8.52, 6.77], [8.66, 6.56], [8.74, 6.28]].map(p => [x, p[0] * s, p[1]]));
      }
    });
    return b.build('pipi');
  };

  /* ---------- deck 3 ---------- */
  LAE.buildDeck3 = () => {
    const b = new Bag(), zt = 7.12, YB = 7.8;
    /* fore deck behind the corrugated bulwark */
    b.surf(C.deck, 1, 8, (u, v) => { const y = mix(-8.95, 8.95, v); return [mix(19.6, 25.1, u), y, 7.12 + .1 * camb(y)]; }); b.surf(C.off, 1, 8, (u, v) => { const y = mix(-8.95, 8.95, v); return [mix(19.6, 25.3, u), y, 7.0 + .06 * camb(y)]; });
    b.box(C.white, 19.58, 19.62, -8.95, 8.95, 6.98, 7.18);
    for (let x = 20.6; x < 25; x += 1.28) b.box(C.off, x - .012, x + .012, -8.9, 8.9, 6.82, 7.04);
    b.box(C.off, PX.back, 20.3, -PX.fwd, PX.fwd, 7.03, 7.12, '+z');
    both(s => {
      /* canopy over the promenade: deep fascia aft, narrower by the rafts */
      const rim = [[8.12, 8.2], [4.5, 8.2], [4.5, 9]]; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; rim.push([-.55 - .4 * Math.sin(a), 8.6 + .4 * Math.cos(a)]); } rim.push([-.95, 5.65]);
      const poly = [...rim, [.1, 5.65], [8.12, 5.65]], T = region.fill([poly]); T.forEach(t => { b.tri(0xece8dc, ...t.map(p => [p[0], p[1] * s, 7.1])); b.tri(C.off, ...t.map(p => [p[0], p[1] * s, 6.98])); });
      for (let i = 0; i < rim.length - 1; i++) { const a = rim[i], c = rim[i + 1], lo = i === 0 ? 6.9 : 6.7; b.quad(C.white, [a[0], a[1] * s, lo], [c[0], c[1] * s, lo], [c[0], c[1] * s, 7.13], [a[0], a[1] * s, 7.13]); b.quad(C.off, [a[0], (a[1] - .04) * s, lo], [c[0], (c[1] - .04) * s, lo], [c[0], (c[1] - .04) * s, 7.0], [a[0], (a[1] - .04) * s, 7.0]); }
      for (let x = .1; x < 8; x += .99) b.boxs(s, C.off, x - .01, x + .01, 5.7, x < 4.5 ? 8.95 : 8.16, 6.82, 6.98); b.boxs(s, C.off, -.9, 8.1, 7.45, 7.6, 6.78, 6.98); [1, 3.4, 6].forEach(x => { b.boxs(s, C.white, x, x + 1.2, 7.9, 8.03, 6.9, 6.96); b.use('lamp', () => b.boxs(s, 0xfafcf4, x + .03, x + 1.17, 7.92, 8.01, 6.885, 6.9)); });
      [4.6, 6.2, 7.6].forEach(x => b.boxs(s, C.white, x - .04, x + .04, 8.1, 8.18, Z2, 6.95));
      /* narrow ledge forward of the funnel */
      b.boxs(s, C.white, 10.45, 19.6, 6.8, 7.42, 6.86, 7.12); [12.2, 14.5, 17].forEach(x => { b.boxs(s, C.white, x, x + 1.2, 7.05, 7.18, 6.8, 6.86); b.use('lamp', () => b.boxs(s, 0xfafcf4, x + .03, x + 1.17, 7.07, 7.16, 6.785, 6.8)); });
      b.pipe(C.white, [[10.5, 7.36 * s, 7.24], [19.4, 7.36 * s, 7.24]], .02, 5); b.boxs(s, C.steel, 11.0, 11.25, 7.42, 7.6, 6.9, 7.05);
      /* condensers on the canopy */
      const ac = (x, y) => { b.boxs(s, 0xe9e7df, x - .45, x + .45, y - .17, y + .17, 7.2, 8.0); [-1, 1].forEach(k => b.boxs(s, C.dark, x + k * .3 - .03, x + k * .3 + .03, y - .17, y + .17, 7.1, 7.2)); const f = (y + .172) * s; b.torus(C.grey, [x - .1, f, 7.62], [0, 1, 0], .27, .02, 20, 4); b.use('decal', () => b.region(0x33373a, [circle(x - .1, 7.62, .26, 20)], (p, z) => [p, f + .002 * s, z])); };
      if (s > 0) { ac(6.8, 7.3); ac(1.6, 7.9); ac(-.35, 7.9); } else { ac(6.6, 7.3); ac(3.2, 7.9); ac(-.35, 6.9); }
      /* outside stair from the promenade up to the fore deck */
      const yS = 7.92, a = [16.35, yS * s, Z2], c = [19.6, yS * s, 7.16]; b.stairs({ a, b: c, w: [0, .82, 0], rails: false });
      [-1, 1].forEach(k => { const y = (yS + k * .43) * s, lift = z => [[a[0], y, a[2] + z], [c[0], y, c[2] + z], [c[0] + 1.0, y, c[2] + z]]; [1.02, .82, .62, .42].forEach((z, i) => b.pipe(C.white, lift(z), i ? .014 : .024, 5)); for (let i = 0; i <= 4; i++) { const x = mix(a[0], c[0], i / 4), z = mix(a[2], c[2], i / 4); b.tube(C.white, [x, y, z], [x, y, z + 1.02], .02, 5); } b.tube(C.white, [c[0] + 1, y, c[2]], [c[0] + 1, y, c[2] + 1.02], .02, 5); });
      b.rail(C.white, [[19.62, 7.42 * s, 7.18], [19.62, 6.85 * s, 7.18]], { h: 1 }); b.rail(C.white, [[19.62, 8.4 * s, 7.18], [19.62, 8.85 * s, 7.18], [20.6, 8.85 * s, 7.18]], { h: 1 });
      b.torus([C.life, C.life, C.life, C.white], [19.9, 8.42 * s, 7.75], [0, 1, 0], .3, .055, 24, 8);
      /* corner between front bulwark and side bulwark */
      b.quad(C.white, [25.11, YB * s, 7.1], [24.22, 8.96 * s, 7.12], [24.16, 8.96 * s, 8.2], [24.92, YB * s, 8.14]); b.quad(C.off, [25.04, YB * s, 7.1], [24.16, 8.92 * s, 7.12], [24.1, 8.92 * s, 8.2], [24.85, YB * s, 8.14]);
      /* white lockers */
      b.boxs(s, C.white, 23.5, 24.2, 6.7, 8.1, 7.16, 7.72); b.boxs(s, C.off, 23.48, 24.22, 6.68, 8.12, 7.72, 7.76);
    });
    /* corrugated bulwark with a handrail */
    const lean = z => mix(25.12, 24.92, (z - 7.12) / 1.1), lo = y => 7.1 + .16 * camb(y), hi = y => 8.12 + .14 * camb(y);
    cwall(b, C.white, -YB, YB, lo, hi, (y, z, d) => [lean(z) - d, y, z]); b.surf(C.off, 1, 10, (u, v) => { const y = mix(-YB, YB, v), z = mix(lo(y), hi(y), u); return [lean(z) - .07, y, z]; });
    const top = [[24.18, -8.92, 8.2]]; for (let i = 0; i <= 12; i++) { const y = mix(-YB, YB, i / 12); top.push([24.9, y, hi(y)]); } top.push([24.18, 8.92, 8.2]);
    b.pipe(C.white, top, .03, 6); const hand = top.map((p, i) => [p[0] - .05, p[1], p[2] + (i && i < top.length - 1 ? .3 : .2)]); b.pipe(0x2c3033, hand, .024, 6); top.forEach((p, i) => b.tube(C.white, p, hand[i], .016, 5));
    for (let y = -7.2; y <= 7.21; y += 1.6) b.hexa(C.off, [[lean(7.2) - .08, y - .008, 7.15], [lean(7.2) - .42, y - .008, 7.15], [lean(8.1) - .14, y - .008, 8.1], [lean(8.1) - .08, y - .008, 8.1]], [[lean(7.2) - .08, y + .008, 7.15], [lean(7.2) - .42, y + .008, 7.15], [lean(8.1) - .14, y + .008, 8.1], [lean(8.1) - .08, y + .008, 8.1]]);
    return b.build('dek3');
  };

  /* upper saloon: wide forward part, sloped step, narrow after part */
  const slopeX = z => 1.5 + 1.02 * (z - 8.0);                                     /* after edge of the wide part */
  LAE.buildSaloon3 = () => {
    const b = new Bag(), z0 = 7.1, zr = 9.25, n = Math.round((20.3 - 7.25) / 1.2);
    both(s => {
      const wins = [[[2.2, 8.12], [4.0, 8.12], [4.0, 8.95], [3.02, 8.95]], rect(4.22, 8.12, 5.05, 8.95)]; for (let i = 0; i < n; i++) wins.push(rect(mix(7.25, 20.3, i / n) + .02, 8.1, mix(7.25, 20.3, (i + 1) / n) - .02, 8.92));
      wall(b, [[slopeX(z0), z0], [20.4, z0], [20.4, zr], [slopeX(zr), zr]], wins, (x, z, d) => [x, (6.8 - d) * s, z]);
      /* sloped after face with a dark light in it */
      const A = (t, y) => { const z = mix(z0, zr, t); return [slopeX(z), y * s, z]; }, q = [[.08, 5.85], [.42, 5.85], [.42, 6.6], [.08, 6.6]];
      b.plate(C.white, [[0, 5.65], [1, 5.65], [1, 6.8], [0, 6.8]], [q], (t, y, d) => add(A(t, y), [d * .7, 0, -d * .7]), { th: .06 }); b.use('glass', () => b.pane(C.glass, q.map(p => add(A(p[0], p[1]), [.02, 0, -.02])), [-1, 0, 1]));
      wall(b, [[.1, z0], [slopeX(z0) + .2, z0], [slopeX(zr) + .2, zr], [.1, zr]], [[[1.15, 8.15], [1.45, 8.15], [2.3, 8.98], [1.15, 8.98]]], (x, z, d) => [x, (5.65 - d) * s, z]);
      [[8.95, 6.86], [5.6, 6.86], [13.8, 6.86], [19.6, 6.86]].forEach(([x, y]) => b.boxs(s, C.steel, x, x + .16, y - .05, y + .05, 9.02, 9.12));
    });
    /* after wall: window band, name, port of registry */
    const aw = []; for (let i = 0; i < 6; i++) aw.push(rect(mix(-4.58, 4.58, i / 6) + .02, 8.12, mix(-4.58, 4.58, (i + 1) / 6) - .02, 9.04));
    wall(b, [[-5.65, z0], [5.65, z0], [5.65, zr + .06], [3, zr + .24], [0, zr + .3], [-3, zr + .24], [-5.65, zr + .06]], aw, (y, z, d) => [.1 + d, y, z]);
    b.use('decal', () => { b.text(C.ink, 'name', (u, v) => [.088, 4.42 - u, 7.56 + v], .41, 8.86); b.text(C.ink, 'port', (u, v) => [.088, 1.05 - u, 7.16 + v], .28, 2.1); });
    /* front wall beside the wheelhouse, with ladder rungs */
    both(s => { b.plate(C.white, [[3.8, z0], [6.8, z0], [6.8, zr], [3.8, zr + .2]], [rrect(5.75, z0 + .1, 6.55, 9.02, .06, 2)], (y, z, d) => [20.4 - d, y * s, z], { th: .06 }); b.boxs(s, 0xdfe3e2, 20.42, 20.46, 4.92, 5.74, z0 + .1, 9.0); for (let z = 7.5; z < 9.5; z += .3) b.tube(C.white, [20.5, 4.25 * s, z], [20.5, 4.65 * s, z], .012, 4); });
    /* passengers' side of the partition is dressed in interior.js */
    return b.build('salun3');
  };

  LAE.buildRoof = () => {
    const b = new Bag(), hw = x => x < slopeX(9.25) ? 5.65 : 6.8, z = (y, w) => 9.25 + .33 * (1 - Math.pow(Math.abs(y) / w, 2.4)), vs = [-1, -.97, -.9, -.75, -.5, -.25, 0, .25, .5, .75, .9, .97, 1];
    const top = (x0, x1, w) => b.surf(0xf6f5f0, 1, 0, (u, v) => [mix(x0, x1, u), v * w, z(v * w, w) + .05], { us: [0, .5, 1], vs }), low = (x0, x1, w) => b.surf(0xe9e7e0, 1, 0, (u, v) => [mix(x0, x1, u), v * (w - .08), 9.16], { us: [0, 1], vs: [-1, 1] });
    const xs = slopeX(9.25); top(.02, xs + .02, 5.7); top(xs - .02, 20.45, 6.86); low(.14, xs + .3, 5.65); low(xs, 20.4, 6.8);
    both(s => { b.quad(C.white, [xs - .02, 5.5 * s, 9.18], [xs - .02, 6.86 * s, 9.18], [xs - .02, 6.86 * s, 9.3], [xs - .02, 5.5 * s, 9.36]); b.boxs(s, C.white, xs - .02, 20.45, 6.8, 6.86, 9.14, 9.3); b.boxs(s, C.white, .02, xs, 5.65, 5.7, 9.14, 9.3); });
    for (let i = 0; i < 10; i++) { const a = -5.7 + i * 1.14, c = a + 1.14; b.quad(C.white, [.02, a, 9.16], [.02, c, 9.16], [.02, c, z(c, 5.7) + .05], [.02, a, z(a, 5.7) + .05]); }
    b.tube(C.white, [.35, 0, 9.55], [.35, 0, 9.82], .05, 8); b.tube(C.black, [.35, 0, 9.82], [.35, 0, 10], .09, 10, .09, true);
    [[6, 2.5], [12, -2.2], [16.5, 2.4]].forEach(([x, y]) => { b.tube(C.white, [x, y, 9.5], [x, y, 9.8], .11, 12); b.tube(C.white, [x, y, 9.8], [x, y, 9.92], .2, 14, .16, true); });
    b.tube(C.white, [18.4, 6.2, 9.3], [18.4, 6.2, 11.6], .012, 5); b.tube(C.white, [18.4, -6.2, 9.3], [18.4, -6.2, 11.2], .012, 5);
    return b.build('bumbung');
  };

  LAE.buildFunnels = cap => {
    const b = new Bag(), x0 = 8.15, x1 = 10.45, y0 = 8.05, y1 = 9.1, zt = 9.72, zc = 8.8;
    both(s => {
      const face = (col, a, c) => { cwall(b, col, y0, y1, a, c, (y, z, d) => [x0 + d, y * s, z]); cwall(b, col, y0, y1, a, Math.min(c, 9.35), (y, z, d) => [x1 - d, y * s, z]); const t = x => x > x1 - .42 ? 9.72 - (x - (x1 - .42)) / .42 * .37 : zt; [y0, y1].forEach(y => { const top = Math.min(c, zt), poly = c > 9.4 ? [[x0, a], [x1, a], [x1, 9.35], [x1 - .42, zt], [x0, zt]] : [[x0, a], [x1, a], [x1, top], [x0, top]]; b.poly(col, poly.map(p => [p[0], y * s, p[1]])); }); };
      face(C.white, 4.8, zc); b.mat = cap; face(C.white, zc, zt); b.poly(C.white, [[x1, y0], [x1, y1], [x1 - .42, y1], [x1 - .42, y0]].map((p, i) => [p[0], p[1] * s, i < 2 ? 9.35 : zt])); b.poly(C.white, [[x0, y0], [x0, y1], [x1 - .42, y1], [x1 - .42, y0]].map(p => [p[0], p[1] * s, zt])); b.mat = 'paint';
      /* twin exhausts turned aft */
      [8.36, 8.79].forEach(y => { b.pipe(C.black, [[9.0, y * s, zt], [9.0, y * s, zt + .16], [8.93, y * s, zt + .27], [8.8, y * s, zt + .32], [8.55, y * s, zt + .33]], .12, 10); b.use('decal', () => b.region(0x050505, [circle(y * s, zt + .33, .105, 14)], (p, z) => [8.548, p, z])); });
      /* louvres */
      const lv = (x, d) => { b.boxs(s, C.off, x - .02, x + .02, 8.2, 8.95, 5.0, 6.4); for (let z = 5.08; z < 6.38; z += .11) b.hexa(C.shade, [[x + d * .02, 8.24 * s, z], [x + d * .07, 8.24 * s, z - .05], [x + d * .07, 8.91 * s, z - .05], [x + d * .02, 8.91 * s, z]], [[x + d * .02, 8.24 * s, z + .012], [x + d * .07, 8.24 * s, z - .038], [x + d * .07, 8.91 * s, z - .038], [x + d * .02, 8.91 * s, z + .012]]); };
      lv(x1 + .02, 1); lv(x0 - .02, -1);
      b.use('decal', () => { const dir = s > 0 ? -1 : 1; b.emblem((u, v) => [9.1 + dir * u, (y1 + .012) * s, 7.45 + v], 1.55, { blue: C.blue, red: C.stripe, yellow: C.orange }); });
      for (let z = 5.0; z < 9.4; z += .3) b.tube(C.white, [9.2, (y0 - .07) * s, z], [9.55, (y0 - .07) * s, z], .012, 4);
    });
    return b.build('corong');
  };

  /* staff for the ensign at the stern rail */
  LAE.buildStaff = () => { const b = new Bag(); b.tube(C.white, [-1.0, 0, 5.6], [-1.62, 0, 8.05], .035, 8, .022); b.ball(C.white, [-1.63, 0, 8.08], .05); b.box(C.white, -1.06, -.98, -.06, .06, 5.55, 5.95); return b.build('tiangBendera'); };
}
