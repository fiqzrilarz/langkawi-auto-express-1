/* Forward deck: deck plate and lane marking, bulwarks with the ship's name, forecastle platforms, anchor, bow and stern ramps. */
'use strict';
{
  const { mix, clamp, add, sub, mul, unit } = LAE.V, { Bag, rect, rrect, circle, region, C, D } = LAE;
  const both = fn => [1, -1].forEach(fn), dy = D.deckY, INN = D.inn;

  /* plating above the deck edge forward: x stretches with height so that the bow front rakes */
  const X0 = 49.5, front = z => z < 2.07 ? 55.5 + z * .715 : 56.98 + (z - 2.07) * .15, lean = q => .12 * clamp((q - 50) / 5, 0, 1);
  const px = (q, z) => q < X0 ? q : X0 + (q - X0) * (front(Math.max(z, 0)) - X0) / (55.5 - X0);
  const qx = (x, z) => x < X0 ? x : X0 + (x - X0) * (55.5 - X0) / (front(z) - X0);
  const RC = .38, side = (q, z) => [px(q, z), dy(q) + lean(q) * z, z];
  LAE.sideAt = (x, z, out = 0) => { const p = side(qx(x, z), z); return [p[0], p[1] + out, p[2]]; };
  /* outline of the platform at one height, from the aft edge round to the ramp bay */
  const rim = (z, q0 = 50.4) => { const o = [], yE = dy(55.12); for (let i = 0; i <= 8; i++) o.push(side(mix(q0, 55.12, i / 8), z)); for (let i = 1; i <= 5; i++) { const a = i / 5 * Math.PI / 2; o.push([px(55.12 + .38 * Math.sin(a), z), yE - RC * (1 - Math.cos(a)) + lean(55.12) * z, z]); } o.push([px(55.5, z), INN, z]); return o; };

  /* paint must face up: a polygon drawn clockwise would be shadowed by the plate it lies on */
  const up2 = polys => polys.map(p => p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0) < 0 ? p.slice().reverse() : p);
  /* raised anti-skid bars, welded at a slant inside a convex outline; dir says which end leads. `at(h)` places a point h above the plate */
  const treads = (b, clip, dir, at) => {
    clip = up2([clip])[0]; const ys = clip.map(p => p[1]), xs = clip.map(p => p[0]), y0 = Math.min(...ys), y1 = Math.max(...ys), k = (y1 - y0) * .62 * dir, bars = [], lo = at(.001), hi = at(.014);
    for (let x = Math.floor((Math.min(...xs) - Math.abs(k)) * 5) / 5; x < Math.max(...xs) + Math.abs(k); x += .2) bars.push([[x, y0], [x + .042, y0], [x + .042 + k, y1], [x + k, y1]]);
    b.use('paint', () => region.and(up2(bars), clip).forEach(p => { b.poly(0x74b482, p.map(q => hi(...q))); p.forEach((q, i) => { const n = p[(i + 1) % p.length]; if (Math.hypot(n[0] - q[0], n[1] - q[1]) > .02) b.poly(0x3f8752, [lo(...q), lo(...n), hi(...n), hi(...q)]); }); }));
  };
  /* walkway between the edges ya (inboard) and yb: bars of one colour on the other, the outboard end leading by `lead` metres per metre */
  const walkway = (b, x0, x1, ya, yb, bar, ground, start, pitch, w, lead, at) => { const box = up2([rect(x0, Math.min(ya, yb), x1, Math.max(ya, yb))])[0], k = Math.abs(yb - ya) * lead, l = []; for (let x = start - Math.ceil((start + k + w) / pitch) * pitch; x < x1; x += pitch) l.push([[x, ya], [x + w, ya], [x + w + k, yb], [x + k, yb]]); b.region(ground, [box], at(.008)); b.region(bar, region.and(up2(l), box), at(.011)); };
  const lin = (x0, v0, x1, v1) => x => mix(v0, v1, (x - x0) / (x1 - x0));

  LAE.buildDeck = () => {
    const b = new Bag(), [xs, xh] = D.slope, us = []; for (let x = 0; x < 49.4; x += x < 36 ? 6 : 1.5) us.push(x); us.push(xs);
    b.surf(C.deck, 0, 0, (u, v) => [u, v * dy(u), 0], { us, vs: [-1, -.5, 0, .5, 1] });
    /* forward of that the wings stay level under the platforms, while the middle runs down to the ramp's hinge between green coamings */
    both(s => { region.fill([[[xs, INN * s], ...rim(0, xs).map(q => [q[0], q[1] * s])]]).forEach(t => b.tri(C.deck, ...t.map(q => [q[0], q[1], 0]))); b.poly(C.deck, [[xs, INN * s, 0], [xh, INN * s, D.slope[2]], [xh, INN * s, 0]]); });
    b.surf(C.deck, 4, 1, (u, v) => { const x = mix(xs, xh, u); return [x, mix(-INN, INN, v), D.well(x)]; });
    /* everything painted is laid out in final coordinates, as read off the upper-deck and foredeck clips */
    b.mat = 'decal';
    const XS = D.bow(xs), XH = D.bow(xh), on = lift => (X, y) => { const x = D.unbow(X); return [x, y, (Math.abs(y) < INN - .01 ? D.well(x) : 0) + lift]; }, put = (col, polys, lift = .007) => b.region(col, region.split(up2(polys), [30, 36, 42, 46, XS]), on(lift));
    const line = (ya, y, w, col, x1, tip = 0, x0 = 25.6) => put(col, [[[x0, ya - w / 2], [x1, y - w / 2], ...(tip ? [[x1 + tip, y]] : []), [x1, y + w / 2], [x0, ya + w / 2]]]);
    /* the lanes close in slightly toward the bow, along with the deck */
    line(-1.22, -1.4, .15, C.yellow, 50.6, .2); line(1.31, 1.29, .15, C.yellow, 50.44, .2); line(0, -.07, .045, C.stripe, 50.5);
    both(s => { line(3.75 * s, 3.45 * s, .13, C.yellow, 49.9); line(6.2 * s, 5.95 * s, .13, C.yellow, 49.6); line(5.98 * s, 5.74 * s, .045, C.stripe, 49.6); }); line(-3.22, -3.15, .03, C.stripe, 43, 0, 27);
    b.quad(0xd9e2c4, [25.5, -4.06, .006], [25.55, -4.06, .006], [25.55, 4.06, .006], [25.5, 4.06, .006]);
    /* side walkway along the starboard bulwark */
    const yo = X => -(dy(D.unbow(X)) - .59), yi = X => yo(X) + .6, side = []; for (let X = 26; X < 49.9; X += 1) { const e = Math.min(X + 1, 49.9); side.push([[X, yi(X)], [e, yi(e)], [e, yo(e)], [X, yo(X)]]); }
    put(C.black, side, .006); { const y = []; for (let X = 26.05; X < 49.3; X += 1) y.push([[X + .1, yi(X)], [X + .6, yi(X + .5)], [X + .5, yo(X + .5)], [X, yo(X)]]); put(C.yellow, y, .009); }
    /* it turns across the deck to the foot of the slope */
    const yE = yo(50.3); put(C.black, [[[50.76, -1.68], [50.16, -2.03], [49.9, -2.04], [49.9, yE], [50.85, yE], [50.85, -3.04], [50.76, -3.04]]], .006);
    { const y = [[[50.76, -2.32], [50.76, -2.76], [49.9, -2.36], [49.9, -2.04], [50.16, -2.03]]]; for (let v = -2.93; v - .97 > yE; v -= 1.05) y.push([[49.9, v], [49.9, v - .5], [50.85, v - .97], [50.85, v - .47]]); put(C.yellow, y, .009); }
    /* on the slope: three flush steel strips, the walkway with its bars, and the anti-skid bars between */
    const sI = lin(50.9, -1.68, 55.6, -1.48), sO = lin(50.9, -2.0, 55.6, -1.74), kb = lin(50.8, -3.0, 55.9, -2.76), cL = lin(50.78, .11, 55.8, .11), cR = lin(50.78, -.24, 55.8, -.14), pL = lin(50.7, 1.82, 55.8, 1.6), pR = lin(50.7, 1.48, 55.8, 1.33), quad = (x0, a, c) => [[x0, a(x0)], [XH, a(XH)], [XH, c(XH)], [x0, c(x0)]];
    put(C.track, [quad(50.78, cL, cR), quad(50.72, pL, pR), quad(50.76, sI, sO)]); put(C.black, [quad(50.76, sO, kb)], .006);
    put(C.yellow, [[[50.76, sO(50.76)], [51.06, sO(51)], [51.96, kb(52)], [51.6, kb(51.6)], [50.76, -2.33]], ...[[51.52, 52.08, 52.44, 52.96], [52.54, 53.08, 53.36, 53.88], [53.48, 54.04, 54.24, 54.8], [54.4, 54.92, 55.12, 55.64]].map(([a, c, d, e]) => [[a, sO(a)], [c, sO(c)], [e, kb(e)], [d, kb(d)]]), [[55.3, sO(55.3)], [55.7, sO(55.7)], [XH, -1.95], [XH, -2.42]]], .009);
    const out = () => lin(50, 2.96, 56, 2.96); treads(b, quad(XS, cR, sI), 1, on); treads(b, quad(XS, pR, cL), -1, on); treads(b, quad(XS, out(), pL), 1, on);
    b.mat = 'paint'; const oval = rrect(50.9, -.4, 51.52, .24, .28, 5); b.pipe(0x3c7d4e, [...oval, oval[0]].map(p => on(.004)(p[0], p[1])), .009, 5);
    [[-5.2, 25.8], [-2.6, 25.8], [-1.25, 47], [-.5, 25.8], [.46, 25.8], [2.6, 25.8], [5.2, 25.8]].forEach(([y, x0]) => b.box(0x4b8d57, x0, y < -1.5 ? 49.3 : 50.2, y - .007, y + .007, 0, .003)); for (let x = 31.2; x < 50; x += 6) b.box(0x4b8d57, x - .007, x + .007, -7.9, 8.2, 0, .003);
    return b.build('geladak', D.fit);
  };

  /* mooring opening with a rounded frame, and its bitts inboard */
  const openings = { '-1': [22.6, 37.7, 43.4, 46.3, 53.08], '1': [22.6, 37.7, 43.4, 46.3, 53.25] };
  LAE.openings = openings;
  const arch = (x, w, h) => [[x - w, 0], [x - w, h - .13], [x - w + .035, h - .04], [x - w + .13, h], [x + w - .13, h], [x + w - .035, h - .04], [x + w, h - .13], [x + w, 0]];

  LAE.buildBulwark = () => {
    const b = new Bag(), z0 = .17, z1 = 1.25;
    both(s => {
      const P = (x, z) => { const p = LAE.sideAt(x, z); return [p[0], p[1] * s, p[2]]; }, hole = x => rrect(x - .37, 0, x + .37, .57, [0, 0, .12, .12], 3);
      let R = region.split([rect(25.4, z0, X0, z1)], Array.from({ length: 24 }, (_, i) => 26 + i)); openings[s].forEach(x => { if (x < X0 && x > 25) R = region.minus(R, hole(x)); });
      b.region(C.white, R, (x, z) => P(x, z)); b.region(C.off, R, (x, z) => { const p = P(x, z); return [p[0], p[1] - .02 * s, p[2]]; });
      const xs = []; for (let x = 25.4; x <= X0 + .01; x += 1.004) xs.push(Math.min(x, X0));
      for (let i = 0; i < xs.length - 1; i++) {                                   /* capping rail */
        const a = P(xs[i], z1), c = P(xs[i + 1], z1), q = (p, d, z) => [p[0], p[1] - d * s, z];
        b.hexa(C.white, [q(a, -.03, z1), q(c, -.03, z1), q(c, .1, z1), q(a, .1, z1)], [q(a, -.03, z1 + .03), q(c, -.03, z1 + .03), q(c, .1, z1 + .03), q(a, .1, z1 + .03)]);
      }
      const clear = (x, w) => !openings[s].some(o => Math.abs(o - x) < w), I = (x, d, z) => { const p = P(x, z); return [p[0], p[1] - d * s, z]; };
      for (let x = 25.9; x < X0; x += .965) if (clear(x, .42)) b.hexa(C.white, [I(x - .007, .01, 0), I(x - .007, .12, 0), I(x - .007, .12, z1), I(x - .007, .01, z1)], [I(x + .007, .01, 0), I(x + .007, .12, 0), I(x + .007, .12, z1), I(x + .007, .01, z1)]);
      /* guard rail standing clear of the plating, tied to the capping at every post; it stops for the lockers */
      const post = []; for (let X = 25.71; X < 49.3; X += 1.93) post.push(D.unbow(X)); const gap = s > 0 ? [43.86, 45.94] : [44.98, 46.1], runs = [[...post.filter(x => x < gap[0] - .3), gap[0]], [gap[1], ...post.filter(x => x > gap[1] + .3)]];
      runs.forEach(R => { [[1.23, .042], [.64, .028]].forEach(([z, r]) => b.pipe(C.white, R.map(x => I(x, .37, z)), r, 8)); R.forEach(x => { b.tube(C.white, I(x, .37, 0), I(x, .37, 1.23), .036, 8); b.tube(C.white, I(x, .37, 1.24), I(x, .06, 1.255), .03, 7); }); });
      /* green lockers with dogged lids */
      const locker = (x0, x1, d0, d1) => { const p = (x, d, z) => I(x, d, z), box = (c, x0, x1, d0, d1, z0, z1, z2) => b.hexa(c, [p(x0, d0, z0), p(x1, d0, z0), p(x1, d1, z0), p(x0, d1, z0)], [p(x0, d0, z1), p(x1, d0, z1), p(x1, d1, z2), p(x0, d1, z2)]); box(0x2f6b43, x0, x1, d0, d1, 0, .98, .8); box(0x3f8a56, x0 - .03, x1 + .03, d0 - .02, d1 + .04, .98, 1.03, .85); b.region(0x4a9a62, [rrect(x0 + .1, d0 + .1, x1 - .1, d1 - .06, .1, 3)], (x, d) => p(x, d, mix(1.0, .82, (d - d0) / (d1 - d0)) + .08)); [.3, .7].forEach(k => b.bar(C.dark, p(mix(x0, x1, k), d1 - .12, .93), p(mix(x0, x1, k), d1 + .05, .87), .03, .03)); };
      if (s > 0) { locker(43.92, 44.86, .16, 1.02); locker(44.94, 45.88, .16, 1.02); } else locker(45.05, 46.03, .16, .95);
      openings[s].forEach(x => {
        const f = arch(x, .39, .59), y = LAE.sideAt(x, .5)[1];
        if (x < 26) return; b.pipe(C.white, f.map(p => [p[0], y * s, p[1]]), .035, 6);
        b.tube(C.steel, [x - .39, (y - .02) * s, .2], [x + .39, (y - .02) * s, .2], .035, 8);
        [-.28, .28].forEach(d => { b.tube(C.deckDark, [x + d, (y - .68) * s, 0], [x + d, (y - .68) * s, .5], .12, 12); b.tube(C.deckDark, [x + d, (y - .68) * s, .5], [x + d, (y - .68) * s, .55], .16, 12, .16, true); }); b.box(C.deckDark, x - .5, x + .5, ...[(y - .85) * s, (y - .51) * s].sort((p, q) => p - q), 0, .05);
      });
      /* red fire main along the inside */
      const fm = []; fm.push([20.25, 8.45 * s, 2.14], [25.3, 8.6 * s, 2.16], [25.52, 8.76 * s, 2.08], [25.53, 8.77 * s, 1.3], [25.62, 8.75 * s, 1.0]); for (let x = 27.3; x <= 49.4; x += 1.7) fm.push([x, (dy(x) - .25) * s, 1.0]); b.ball(C.stripe, [25.05, 8.6 * s, 2.16], .1); b.pipe(C.stripe, fm, .055, 7, true);
      [31, 41].forEach(x => { const y = (dy(x) - .27) * s; b.tube(C.stripe, [x, y, 1.0], [x, y - .2 * s, .92], .05, 8, .05, true); });
      if (s < 0) { const yp = []; for (let x = 25.8; x <= 49.4; x += 1.7) yp.push([x, (dy(x) - .16) * s, .9]); b.pipe(0xd9a520, yp, .032, 6); }
    });
    /* the ship's name on both bows */
    const word = [[0, .04], [2.98, 3.05], [3.29, 3.43], [4.81, 4.96], [5.13, 5.29], [7.69, 7.69], [8.25, 8.23]], gapped = u => { let i = 1; while (i < word.length - 1 && u > word[i][0]) i++; const [a, c] = [word[i - 1], word[i]]; return mix(a[1], c[1], (u - a[0]) / (c[0] - a[0])); };
    b.use('decal', () => both(s => b.text(C.ink, 'name', (u, v) => { const x = s > 0 ? 54.57 - gapped(u) : 46.3 + gapped(u), p = LAE.sideAt(x, .66 + v, .012); return [p[0], p[1] * s, p[2]]; }, .4, 8.25)));
    return b.build('bulwark', D.fit);
  };

  LAE.buildForecastle = () => {
    const b = new Bag(), zs = [.17, .7, 1.25, 2.07, 2.37];
    /* upper edge of the platform: a little higher inboard and aft, as five photos agree */
    const tz = (x, y) => 2.36 + .11 * clamp((55.5 - x) / 5, 0, 1) + .09 * clamp((7.4 - Math.abs(y)) / 2, 0, 1), warp = (z, x, y) => z > 2.07 ? 2.07 + (z - 2.07) * (tz(x, y) - 2.07) / .3 : z;
    both(s => {
      const P = (q, z) => { const p = side(q, warp(z, q, 8)); return [p[0], p[1] * s, p[2]]; }, win = [53.05, 1.47], open = openings[s][4], Q = p => [qx(p[0], p[1]), p[1]];
      /* side plating with the small window and the mooring opening */
      let R = region.split(region.split([rect(X0, .17, 55.12, 2.37)], [50.5, 51.5, 52.5, 53.5, 54.3, 54.8]), [1.25, 2.07], 1);
      R = R.flatMap(p => [...region.and([p], rect(X0, .17, 55.2, 1.25)), ...region.and([p], [[49.76, 1.25], [55.2, 1.25], [55.2, 2.5], [50.47, 2.5]])]);
      R = region.minus(R, rrect(win[0] - .32, 1.25, win[0] + .32, 1.69, .07, 2).map(Q)); R = region.minus(R, rrect(open - .33, 0, open + .33, .55, [0, 0, .11, .11], 3).map(Q));
      b.region(C.white, R, P); b.region(C.off, R, (q, z) => { const p = P(q, z); return [p[0], p[1] - .03 * s, p[2]]; });
      const wf = rrect(win[0] - .33, 1.24, win[0] + .33, 1.7, .08, 2).map(Q); b.pipe(C.white, [...wf, wf[0]].map(p => P(p[0], p[1])), .02, 5);
      b.pipe(C.white, arch(open, .35, .57).map(p => P(...Q(p))), .035, 6); b.pipe(C.steel, [[open - .35, .2], [open + .35, .2]].map(p => P(...Q(p))), .035, 8);
      /* corner and raked front, with the bevel at the top and freeing slots at the foot */
      const yE = dy(55.12), corner = (a, z) => [px(55.12 + .38 * Math.sin(a), z), (yE - RC * (1 - Math.cos(a)) + .12 * z) * s, z];
      for (let k = 0; k < zs.length - 1; k++) b.surf(C.white, 1, 7, (u, v) => corner(v * Math.PI / 2, mix(zs[k], zs[k + 1], u)));
      const yF = yE - RC, F = (y, z0) => { const z = warp(z0, 56.9, y); return [px(55.5, z), (y + .12 * z * (y - INN) / (yF - INN)) * s, z]; };
      let G = region.split(region.split([rect(INN, 0, yF, 2.37)], [.17, 2.07], 1), [5.4]);
      [3.42, 4.14, 4.86, 5.6, 6.3].slice(0, s > 0 ? 5 : 3).forEach(y => { G = region.minus(G, rrect(y - .26, .03, y + .26, .15, [.01, .01, .06, .06], 2)); }); if (s < 0) G = region.minus(G, rrect(5.4, -.05, 6.3, 1.02, [.01, .01, .16, .16], 3));
      b.region(C.white, G, F); b.region(C.off, G, (y, z) => add(F(y, z), [-.03, 0, 0]));
      const band = rim(2.07, X0 + .95).map(p => [p[0] + .004, p[1] * s, p[2]]); b.pipe(C.white, band.slice(0, -1).concat([F(INN, 2.07)]), .012, 4);
      /* platform: outline read from above (upper-deck clip) and from the deck; aft edge, bevel, long inner edge, then the head of the stair */
      const yA = dy(50.46) + lean(50.46) * 2.4, edge = [...(s > 0 ? [[50.44, yA], [50.13, 7.3], [50.73, 6.24], [51.63, 5.1], [52.6, 5.2]] : [[50.52, yA], [50.49, 7.36], [50.47, 6.68], [51.11, 6.15], [51.77, 5.47]]), [55.3, 5.42], [55.28, 4.36], [55.06, 4.3], [55.06, INN]], e = rim(2.4, 50.46).map(p => [p[0] - .02, p[1] - .02]);
      region.fill([[...e, ...edge.slice(1).reverse()]]).forEach(t => { b.tri(C.deck, ...t.map(p => [p[0], p[1] * s, tz(p[0], p[1]) - .03])); b.tri(C.off, ...t.map(p => [p[0], p[1] * s, tz(p[0], p[1]) - .1])); });
      for (let i = 0; i < edge.length - 1; i++) { const [p, q] = [edge[i], edge[i + 1]].map(v => [v[0], v[1] * s, tz(v[0], v[1]) - .15]); b.bar(C.white, p, q, .05, .3); }
      const inner = x => { for (let i = 1; i < 5; i++) { const [p, q] = [edge[i], edge[i + 1]]; if (x >= p[0] && x <= q[0]) return mix(p[1], q[1], (x - p[0]) / (q[0] - p[0])); } return x < 52 ? 7.3 : INN; };
      for (let x = 50.95; x < 56.5; x += .92) { const y0 = inner(x); b.bar(C.off, [x, y0 * s, tz(x, y0) - .15], [x, (dy(Math.min(x, 55)) - .08) * s, tz(x, 8) - .15], .02, .1); }
      { const y = LAE.sideAt(50.62, 1)[1]; b.region(C.white, [[[y - .03, 0], [y - .03, 2.2], [y - .66, 2.2], [y - .62, 0]]], (v, z) => [50.62, v * s, z]); }
      /* bulkhead below the forward part, its aft upper corner rounded into the beam */
      b.plate(C.white, [[55.42, 0], [55.46, 0], [56.88, 2.02], [56.9, 2.2], [55.0, 2.2], [55.2, 2.14], [55.35, 2.0], [55.42, 1.78]], [], (x, z, d) => [x, (5.38 + d) * s, z], { th: .05 });
      /* inner wall beside the ramp: full height forward, then sloping down along the stair to breast height; the two sides differ */
      const wall = s > 0 ? [[51.98, .15], [55.5, .15], [56.9, 2.07], [56.95, 2.46], [54.38, 2.46], [53.63, 1.38], [52.4, 1.4], [52.14, 1.34], [51.99, 1.18]] : [[51.98, .15], [55.5, .15], [56.9, 2.07], [56.95, 2.46], [54.98, 2.46], [54.24, 1.5], [52.45, 1.52], [52.16, 1.46], [51.99, 1.28]];
      b.plate(C.white, wall, s > 0 ? [[[53.93, 1.2], [54.16, 1.22], [54.88, 2.2], [54.55, 2.21]]] : [], (x, z, d) => [x, (INN + .005 + d) * s, z], { th: .05 }); b.pipe(C.white, wall.slice(2).concat([wall[0]]).map(p => [p[0], (INN + .03) * s, p[1]]), .03, 6);
      { const c = (x, d, z) => [x, (INN + d) * s, z], x1 = D.slope[1]; b.hexa(C.deck, [c(51.9, -.02, D.well(51.9)), c(x1, -.02, D.slope[2]), c(x1, .06, D.slope[2]), c(51.9, .06, D.well(51.9))], [c(51.9, -.02, .16), c(x1, -.02, .16), c(x1, .06, .16), c(51.9, .06, .16)]); }
      /* fittings on it: bracket of the lifting wire with its sheave, securing hook, hoses */
      const w = (x, z, o = .06) => [x, (INN - o) * s, z]; [.04, .15].forEach(o => b.hexa(C.off, [w(55.14, 1.68, o + .025), w(55.7, 1.66, o + .025), w(55.7, 1.66, o), w(55.14, 1.68, o)], [w(55.2, 2.3, o + .025), w(55.42, 2.3, o + .025), w(55.42, 2.3, o), w(55.2, 2.3, o)]));
      b.hexa(C.off, [w(55.13, 1.64, .19), w(55.71, 1.62, .19), w(55.71, 1.62, 0), w(55.13, 1.64, 0)], [w(55.13, 1.68, .19), w(55.71, 1.66, .19), w(55.71, 1.66, 0), w(55.13, 1.68, 0)]); b.tube(C.dark, w(55.31, 2.1, .14), w(55.31, 2.1, .065), .13, 16, .13, true);
      b.pipe(C.grey, [w(55.62, 1.52, .1), w(55.38, 1.5, .1), w(55.27, 1.36, .1), w(55.3, 1.2, .1), w(55.44, 1.17, .1)], .035, 6); b.bar(C.dark, w(55.55, 1.54, .1), w(56.42, 1.46, .1), .05, .06); b.tube(C.dark, w(55.55, 1.54, .16), w(55.55, 1.54, 0), .055, 10, .055, true);
      [0, .07].forEach(d => b.pipe(C.black, [w(53.5, 1.34 - d, .05), w(53.75, 1.1 - d, .1), w(54.2, .98 - d, .11), w(54.7, 1.22 - d, .1), w(55.0, 1.6 - d, .06), w(55.14, 1.9 - d, .03)], .014, 5)); b.tube(C.steel, w(54.93, .87, .1), w(54.93, .87, 0), .1, 14, .1, true);
      /* supports, stair */
      { const x = s > 0 ? 52.66 : 51.8; b.tube(C.white, [x, 5.4 * s, 0], [x, 5.4 * s, tz(x, 5.4) - .28], .035, 8); }
      b.stairs({ a: [53.2, 3.84 * s, 0], b: [55.0, 3.84 * s, 2.43], w: [0, .84, 0], hand: C.white, n: 11 });
      /* railings */
      const T = (x, y) => [x, y * s, tz(x, y) - .03], r = rim(2.4, 50.5).map(p => T(p[0] - .08, Math.max(p[1] - .08, INN + .08))); b.rail(C.white, [...r.slice(0, 9), r[11], r[14]], { h: 1.0, step: 1.25, r: .021 });
      b.rail(C.white, [T(56.84, INN + .08), T(55.16, INN + .08)], { h: 1.0, step: .85, r: .021 });
      b.rail(C.white, [T(edge[0][0] + .04, yA - .1), ...edge.slice(1, 5).map(([x, y]) => T(x + .05, y + .06)), T(55.36, 5.5), T(55.35, 4.36)], { h: 1.0, step: 1.2, r: .021 });
      /* lifebuoy, stowage */
      b.torus([C.life, C.life, C.life, C.white], [56.25, (INN + .02) * s, 3.05], [0, 1, 0], .3, .06, 24, 8);
      /* heavy yellow and black guard rail on either side of the slope: bent foot aft, two posts, braces to the deck behind */
      { const B = (X, z, y = 2.97) => D.back(X, y * s, z), seg = (p, q, r, first = 0, k = .42) => { const n = Math.max(1, Math.round(Math.hypot(...sub(q, p)) / k)); for (let i = 0; i < n; i++) b.tube((i + first) % 2 ? C.black : C.yellow, add(p, mul(sub(q, p), i / n)), add(p, mul(sub(q, p), (i + 1) / n)), r, 9); };
        b.pipe(C.yellow, [B(50.65, .05), B(50.65, 1.02), B(50.71, 1.17), B(50.87, 1.235)], .055, 9); seg(B(50.87, 1.235), B(52.85, 1.12), .055, 1); seg(B(52.85, 1.12), B(54.95, 1.01), .055, 1); seg(B(50.65, .61), B(52.85, .57), .05, 1); seg(B(52.85, .57), B(54.95, .47), .05, 1);
        seg(B(52.85, -.04), B(52.85, 1.12), .055, 1, .37); seg(B(54.65, -.17), B(54.65, 1.03), .055, 1, .37); b.tube(C.black, B(52.62, 1.08), B(51.55, .08, 3.6), .05, 8); b.tube(C.black, B(52.85, 1.0), B(52.45, .08, 3.42), .045, 7); b.tube(C.black, B(54.65, .92), B(54.2, .72, 3.05), .04, 7); }
      b.box(0x4b5158, 53.8, 54.8, ...[5.6 * s, 6.6 * s].sort((p, q) => p - q), 0, .75); b.box(C.deckDark, 52.6, 53.4, ...[6.5 * s, 7.3 * s].sort((p, q) => p - q), 0, .9);
    });
    /* port: pole with the forward light; starboard: floodlight on the rail, turned to the deck */
    const mx = 55.8, my = 3.42, top = tz(mx, my) - .03, M = z => [mx + .1 * (z - top) / 4, my - .14 * (z - top) / 4, z]; b.tube(C.white, [mx, my, top], M(6.48), .055, 10); b.tube(C.black, M(6.48), M(6.74), .1, 12, .1, true); b.tube(C.black, M(6.74), M(6.8), .13, 12, .1, true);
    b.box(C.white, mx - .1, mx + .1, my - .1, my + .1, top, top + .1);
    b.tube(C.white, [56.84, -3.26, top], [56.84, -3.26, 3.56], .025, 6); b.hexa(C.steel, [[56.74, -3.5, 3.52], [56.94, -3.5, 3.58], [56.94, -3.02, 3.58], [56.74, -3.02, 3.52]], [[56.7, -3.5, 3.84], [56.9, -3.5, 3.88], [56.9, -3.02, 3.88], [56.7, -3.02, 3.84]]);
    b.use('lamp', () => b.quad(0xfdf6da, [56.733, -3.46, 3.55], [56.733, -3.06, 3.55], [56.69, -3.06, 3.81], [56.69, -3.46, 3.81]));
    return b.build('haluan', D.fit);
  };

  /* anchor pocket on the starboard bow: lined opening, blue bracket, anchor hard up */
  LAE.buildAnchor = () => {
    const b = new Bag(), y0 = -6.22, y1 = -5.42, y = -5.82;
    b.box(C.off, 54.55, 55.45, y0 - .02, y0, 0, 1.03); b.box(C.off, 54.55, 55.45, y1, y1 + .02, 0, 1.03); b.box(C.off, 54.55, 55.8, y0, y1, 1.03, 1.05); b.box(C.shade, 54.53, 54.55, y0, y1, 0, 1.03);
    const f = rrect(5.4, -.02, 6.24, 1.05, [.01, .01, .18, .18], 3); b.pipe(C.white, f.slice(1).map(p => [55.52 + p[1] * .61, -p[0], p[1]]), .03, 6);
    [y0 + .1, y1 - .1].forEach(v => b.hexa(C.hull, [[55.2, v - .02, -.85], [55.75, v - .02, -.9], [56.05, v - .02, .05], [55.6, v - .02, .45], [55.2, v - .02, .45]], [[55.2, v + .02, -.85], [55.75, v + .02, -.9], [56.05, v + .02, .05], [55.6, v + .02, .45], [55.2, v + .02, .45]]));
    b.tube(C.hull, [55.62, y0 + .08, .12], [55.62, y1 - .08, .12], .15, 14, .15, true); b.box(C.hull, 55.15, 55.25, y0 + .06, y1 - .06, -.8, .5);
    b.hexa(C.dark, [[55.72, y - .06, -1.35], [55.86, y - .06, -1.35], [55.86, y + .06, -1.35], [55.72, y + .06, -1.35]], [[55.8, y - .05, .1], [55.92, y - .05, .1], [55.92, y + .05, .1], [55.8, y + .05, .1]]);
    b.tube(C.dark, [55.78, y - .42, -1.35], [55.78, y + .42, -1.35], .06, 8, .06, true);
    both(s => b.hexa(C.dark, [[55.7, y + .1 * s, -1.42], [55.86, y + .1 * s, -1.42], [55.86, y + .34 * s, -1.42], [55.7, y + .34 * s, -1.42]], [[55.98, y + .16 * s, -.42], [56.02, y + .16 * s, -.42], [56.02, y + .24 * s, -.42], [55.98, y + .24 * s, -.42]]));
    /* chain to the windlass on deck */
    for (let i = 0; i < 12; i++) b.torus(C.chain, [55.5 - i * .115, y, .3 + i * .02], i % 2 ? [0, 1, 0] : [0, .3, 1], .055, .018, 10, 5);
    b.box(C.deckDark, 53.2, 54.2, y - .45, y + .45, 0, .16); b.tube(C.deckDark, [53.7, y - .5, .5], [53.7, y + .5, .5], .22, 16, .22, true); b.tube(C.deckDark, [53.7, y - .75, .5], [53.7, y - .5, .5], .12, 12, .16, true); b.box(C.deckDark, 53.45, 53.95, y + .5, y + .75, .15, .8);
    return b.build('sauh', D.fit);
  };

  /* ---------- ramps ---------- built flat: hinge at the origin, panel along +x, driving side up */
  let W = 3.075;
  const rampPanel = (b, L, o) => {
    const h = o.h, h2 = o.h2, w2 = o.w2 || W, wy = x => mix(W, w2, x / L), dep = x => mix(h, h2, x / L), blue = o.blue;
    const m0 = o.bevel ? .23 : 0; b.surf(C.deck, 1, 1, (u, v) => { const x = mix(m0, L, u); return [x, mix(-1, 1, v) * wy(x), 0]; }); b.surf(blue, 1, 1, (u, v) => [u * L, mix(-1, 1, v) * wy(u * L), -.04]);
    both(s => b.hexa(blue, [[0, W * s, -h], [L, w2 * s, -h2], [L, (w2 - .1) * s, -h2], [0, (W - .1) * s, -h]], [[0, W * s, -.035], [L, w2 * s, -.006], [L, (w2 - .1) * s, -.006], [0, (W - .1) * s, -.035]]));
    o.webs.forEach(y => b.hexa(blue, [[0, y - .012, -h], [L, y - .012, -h2], [L, y + .012, -h2], [0, y + .012, -h]], [[0, y - .012, -.04], [L, y - .012, -.04], [L, y + .012, -.04], [0, y + .012, -.04]]));
    o.webs.concat([W - .06, -W + .06]).forEach(y => b.quad(blue, [0, y - .06, -h], [L, y - .06, -h2], [L, y + .06, -h2], [0, y + .06, -h]));
    o.cross.forEach(x => { const d = dep(x), w = wy(x); b.box(blue, x - .012, x + .012, -w, w, -d, -.04); b.box(blue, x - .06, x + .06, -w, w, -d - .01, -d); });
    for (let x = .27; x < L - .1; x += .27) if (!o.cross.some(c => Math.abs(c - x) < .1)) { b.box(blue, x - .005, x + .005, -wy(x) + .1, wy(x) - .1, -.12, -.04); b.box(blue, x - .016, x + .005, -wy(x) + .1, wy(x) - .1, -.124, -.12); }
  };
  const flapEdge = (b, L, w2, h2, blue) => { b.tube(blue, [L, -w2, -h2 / 2], [L, w2, -h2 / 2], h2 / 2 + .015, 8, h2 / 2 + .015, true); [-1.01, 1.07].forEach(y => { b.box(C.black, L - .16, L + .07, y - .1, y + .1, -h2 - .03, .05); b.quad(C.black, [.1, y - .015, .02], [L, y - .015, .02], [L, y + .015, .02], [.1, y + .015, .02]); }); };
  const rampRail = (b, L, s, bow) => {
    const y = (W - (bow ? .03 : .06)) * s, cA = bow ? C.yellow : C.orange, st = (p, q, r) => { const n = Math.max(2, Math.round(Math.hypot(...sub(q, p)) / .28)); for (let i = 0; i < n; i++) b.tube(i % 2 ? C.black : cA, add(p, mul(sub(q, p), i / n)), add(p, mul(sub(q, p), (i + 1) / n)), r, 6); };
    const x0 = .35, x1 = L - .12, n = bow ? 6 : 5;
    if (bow) {
      const e = 5.88, f = [4.92, 3.91, 2.92, 1.92, .93]; b.pipe(C.black, [[.02, y, .34], [.02, y, .87], [.1, y, .97], [e - .08, y, .97], [e, y, .92]], .024, 6); b.tube(cA, [e, y, .92], [e, y, .6], .024, 6); b.tube(cA, [e, y, .6], [4.95, y, .28], .022, 6); b.tube(C.black, [.02, y, .6], [e, y, .6], .016, 6);
      f.forEach(x => [[C.black, 0, .3], [cA, .3, .8], [C.black, .8, .97]].forEach(([c, z0, z1]) => b.tube(c, [x, y, z0], [x, y, z1], .026, 7))); return;
    }
    st([x0, y, 1.02], [x1, y, 1.02], .026); st([x0, y, .55], [x1, y, .55], .02);
    for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); st([x, y, 0], [x, y, 1.02], .024); }
  };
  const ramp = (o) => {
    W = o.w;
    const b = new Bag(), f = new Bag(), L = o.L, L2 = o.L2, w2 = o.w2, blue = C.hull;
    rampPanel(b, L, { bevel: true, h: .34, h2: .26, webs: [-1.54, 0, 1.54], cross: [.03, L / 3, L * 2 / 3, L - .03], blue }); rampPanel(f, L2, { h: .24, h2: .09, w2, webs: [-1.54, 0, 1.54], cross: [.03, L2 * .55], blue });
    [[b, L, W], [f, L2, w2]].forEach(([g, l, w]) => {
      g.use('decal', () => {
        /* markings read off the raised ramps in two clips and, for the flap, off the quay photo; local y runs to port at the bow and to starboard at the stern */
        const up = z => (u, v) => [u, v, z], main = g === b, m0 = main ? .25 : .2, m1 = main ? l - .14 : l - .08, out = w - .1, way = (ya, yb) => main ? walkway(g, .23, l, ya, yb, C.yellow, C.black, o.start, 1.145, .6, .815, up) : walkway(g, 0, l - .02, ya, yb, C.black, C.yellow, .02, 1, .3, .58, up);
        if (main) { g.quad(C.black, [.02, -out, -.042], [.23, -out, .002], [.23, out, .002], [.02, out, -.042]); const f = rect(.02, o.bow ? -1.6 : -out, .23, out), k = []; for (let v = -4; v < 3.6; v += .29) k.push([[.02, v + .09], [.02, v + .235], [.23, v + .145], [.23, v]]); g.region(C.yellow, region.and(up2(k), f), (u, v) => [u, v, mix(-.042, .002, (u - .02) / .21) + .004]); }
        const T = (a, c, d) => treads(g, rect(m0, a, m1, c), d, up), S = l => l.forEach(([a, c]) => g.region(C.track, [rect(main ? .23 : 0, a, l0, c)], up(.012))), l0 = l;
        if (o.bow) { way(-1.6, -out); S([[-1.6, -1.33], [-.13, .14], [1.38, 1.68]]); T(-1.33, -.13, 1); T(.14, 1.38, -1); T(1.68, out, 1); }
        else { way(1.82, out); way(-2.06, -out); S([[1.38, 1.62], [-.17, .07], [-1.73, -1.48]]); T(.07, 1.38, -1); T(-1.48, -.17, 1); T(1.62, 1.82, 1); T(-2.06, -1.73, -1); }
      });
    });
    flapEdge(f, L2, w2, .09, blue); both(s => rampRail(b, L, s, o.bow));
    [-2.7, -1.35, 0, 1.35, 2.7].forEach(y => { b.tube(blue, [0, y - .16, -.12], [0, y + .16, -.12], .1, 10, .1, true); f.tube(blue, [0, y - .16, -.08], [0, y + .16, -.08], .075, 10, .075, true); });
    both(s => { b.box(blue, L * .62, L * .62 + .2, ...[W * s, (W + .1) * s].sort((p, q) => p - q), -.2, .14); });
    const panel = b.build(o.name), flap = f.build(o.name + '2'), main = new THREE.Group(), root = new THREE.Group(); root.name = o.name; flap.position.x = L; panel.add(flap); panel.position.z = o.lift; main.add(panel); root.add(main); root.position.set(o.at[0], 0, o.at[1]); root.userData = { main, flap, L, L2, at: o.at, lift: o.lift }; return root;
  };
  LAE.buildBowRamp = () => ramp({ bow: true, L: 6, L2: 1.85, w: 2.95, w2: 3.1, name: 'ramHaluan', at: D.hinge, lift: .04, start: .64 });
  LAE.buildSternRamp = () => { const r = ramp({ bow: false, L: 6.15, L2: 1.8, w: 3.075, w2: 3.15, name: 'ramBuritan', at: [-.05, 0], lift: .045, start: 1.3 }); r.rotation.z = Math.PI; return r; };

  /* a link chain of unit length along +x, stretched between two points at run time */
  LAE.chainGeo = n => { const b = new Bag(); for (let i = 0; i < n; i++) b.torus(C.chain, [(i + .5) / n, 0, 0], i % 2 ? [0, 1, 0] : [0, 0, 1], .05, .017, 10, 5); return b.build('rantai'); };
  /* a chain that hangs: hang(a, c, len) lays links along the curve of that length between two points and folds the spare ones away */
  LAE.slackChain = most => {
    const PITCH = .15, n = Math.ceil(most / PITCH), b = new Bag(); for (let i = 0; i < n; i++) b.torus(C.chain, [i * 10, 0, 0], i % 2 ? [0, 1, 0] : [0, 0, 1], .05, .018, 12, 5);
    const o = b.build('rantai'), mesh = o.children[0], pos = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal, P0 = pos.array.slice(), N0 = nor.array.slice(); mesh.frustumCulled = false;
    o.userData.hang = (a, c, len) => {
      const pt = (t, s) => [mix(a[0], c[0], t), mix(a[1], c[1], t), mix(a[2], c[2], t) - 4 * s * t * (1 - t)], K = 48, run = s => { let l = 0, p = a; for (let i = 1; i <= K; i++) { const q = pt(i / K, s); l += Math.hypot(...sub(q, p)); p = q; } return l; };
      let lo = 0, hi = len; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (run(m) < len) lo = m; else hi = m; } const s = (lo + hi) / 2, F = []; let l = 0, p = a;
      for (let k = 1; k <= K; k++) { const q = pt(k / K, s), d = sub(q, p), h = Math.hypot(...d) || 1e-6; while (F.length < n && (F.length + .5) * PITCH <= l + h) { const t = unit(d), y = unit(sub([0, 1, 0], mul(t, t[1]))); F.push([add(p, mul(d, ((F.length + .5) * PITCH - l) / h)), t, y, [t[1] * y[2] - t[2] * y[1], t[2] * y[0] - t[0] * y[2], t[0] * y[1] - t[1] * y[0]]]); } l += h; p = q; }
      for (let v = 0; v < pos.count; v++) { const k = Math.round(P0[v * 3] / 10), f = F[k], x = (P0[v * 3] - k * 10) * 1.85, y = P0[v * 3 + 1], z = P0[v * 3 + 2], i = v * 3; for (let e = 0; e < 3; e++) { pos.array[i + e] = f ? f[0][e] + f[1][e] * x + f[2][e] * y + f[3][e] * z : c[e]; if (f) nor.array[i + e] = f[1][e] * N0[i] + f[2][e] * N0[i + 1] + f[3][e] * N0[i + 2]; } }
      pos.needsUpdate = nor.needsUpdate = true;
    };
    return o;
  };
  /* lifting gear of the bow ramp on one side, in final coordinates: a cylinder along the wall draws a travelling block aft; the wire runs from it
     over the sheave at the top of the wall and down to the ramp; a safety chain hangs beside it. set(wire end, chain end, 0 raised … 1 lowered) */
  LAE.bowGear = s => {
    const y = 2.955 * s, A = [52.9, y, 1.08], K = unit([1.6, 0, .46]), P = d => add(A, mul(K, d)), top = [56.11, y, 2.24], hung = [56.9, 2.99 * s, 2.56], b = new Bag(), g = new THREE.Group(), vx = new THREE.Vector3(1, 0, 0), t = new THREE.Vector3(); g.name = 'takal';
    b.tube(C.dark, P(0), P(.96), .058, 14, .058, true); [.03, .93].forEach(d => b.tube(C.steel, P(d - .03), P(d + .03), .068, 14, .068, true)); b.box(C.off, A[0] - .09, A[0] + .07, ...[y - .07 * s, 3.05 * s].sort((p, q) => p - q), A[2] - .12, A[2] + .1); b.tube(C.steel, [hung[0], 3.05 * s, hung[2]], [hung[0], 2.95 * s, hung[2]], .03, 8, .03, true); g.add(b.build('takal'));
    b.tube(0xc9ced1, [0, 0, 0], [1, 0, 0], .03, 10); const rod = b.build('takal'); b.tube(C.dark, [0, -.035, 0], [0, .035, 0], .105, 16, .105, true); [-.05, .05].forEach(o => b.hexa(0x3a3f43, [[-.17, o - .008, -.07], [.14, o - .008, -.07], [.14, o + .008, -.07], [-.17, o + .008, -.07]], [[-.17, o - .008, .07], [.14, o - .008, .07], [.14, o + .008, .07], [-.17, o + .008, .07]])); const block = b.build('takal');
    const wire = () => { b.tube(C.black, [0, 0, 0], [1, 0, 0], .011, 5); const o = b.build('takal'); g.add(o); return o; }, W1 = wire(), W2 = wire(), W3 = wire(), chain = LAE.slackChain(3.5), aim = (o, p, q, k = true) => { t.set(...sub(q, p)); const l = t.length(); o.position.set(...p); o.quaternion.setFromUnitVectors(vx, t.divideScalar(l)); if (k) o.scale.x = l; };
    g.add(rod, block, chain);
    g.userData.set = (end, link, k) => { const e = P(mix(1.1, 1.67, k)); aim(rod, P(.96), e); aim(block, e, top, false); aim(W1, add(e, [-.03, 0, .1]), add(top, [-.06, 0, .11])); aim(W2, add(e, [.03, 0, -.1]), add(top, [.05, 0, -.12])); aim(W3, add(top, [.12, 0, .03]), end); const d = Math.hypot(...sub(link, hung)); chain.userData.hang(hung, link, mix(3.45, d * 1.015, Math.sqrt(k))); };
    return g;
  };
}
