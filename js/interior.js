/* Passenger decks inside: floors, ceilings, benches, tables, café, toilets.
   The furniture follows the passengers' clips; its arrangement on the two decks is an estimate. */
'use strict';
{
  const { mix, add, mul, sub } = LAE.V, { Bag, rect, rrect, circle, region, C, D } = LAE, both = fn => [1, -1].forEach(fn), PX = D.PX;
  const F2 = D.Z2 + .015, T2 = 6.96, F3 = 7.135, T3 = 9.12, WALL = 0xeef0ee, PANEL = 0xe3e3dd;

  /* one seat: red cushions, dark shell behind, black arm loops, aluminium floor strip. Faces +x, origin on the floor under the backrest */
  LAE.seat = () => {
    const b = new Bag('indoor'), hw = .245, tilt = z => -.02 - (z - .42) * .24;
    const pad = (col, x0, x1, z0, z1, w, r) => b.surf(col, 0, 0, (u, v) => { const a = u * 6.283185, c = Math.cos(a), s = Math.sin(a), e = .45, q = (t, k) => Math.sign(t) * Math.pow(Math.abs(t), k), k = Math.sin(v * Math.PI) ** .45; return [mix(x0, x1, .5) + (x1 - x0) / 2 * q(c, e) * k, (v - .5) * 2 * w, mix(z0, z1, .5) + (z1 - z0) / 2 * q(s, e) * k]; }, { us: Array.from({ length: 11 }, (_, i) => i / 10), vs: [0, .06, .5, .94, 1], wrapU: true });
    pad(C.seat, .02, .5, .38, .5, hw);
    /* backrest and headrest: rounded slab leaning back */
    const back = (col, z0, z1, d0, d1, w) => { const P = (y, z, d) => [tilt(z) - d, y, z]; b.hexa(col, [P(-w, z0, d0), P(w, z0, d0), P(w, z0, d1), P(-w, z0, d1)], [P(-w * .96, z1, d0 + .02), P(w * .96, z1, d0 + .02), P(w * .96, z1, d1), P(-w * .96, z1, d1)]); };
    back(C.seat, .46, .98, -.05, .02, hw - .01); back(C.seat, 1.0, 1.2, -.06, .05, hw - .035); back(0x26292d, .36, 1.14, .02, .055, hw);
    /* arms and legs */
    [-1, 1].forEach(s => b.pipe(0x1d1f22, [[-.12, hw * s, .5], [-.05, hw * s, .64], [.1, hw * s, .68], [.36, hw * s, .67], [.44, hw * s, .6], [.38, hw * s, .48]], .018, 5));
    b.box(0x26292d, .06, .4, -.03, .03, .05, .38); b.box(0xc6cbce, -.12, .56, -.045, .045, 0, .05);
    return b;
  };
  LAE.table = () => {
    const b = new Bag('indoor'), o = rrect(-.36, -1.05, .36, 1.05, .16, 4);
    b.plate(0x1c1d20, o, [], (x, y, d) => [x, y, .75 - d], { th: .035 }); [-.72, .72].forEach(y => { b.hexa(0x1a1b1d, [[-.1, y - .04, .05], [.1, y - .04, .05], [.1, y + .04, .05], [-.1, y + .04, .05]], [[-.05, y - .04, .72], [.05, y - .04, .72], [.05, y + .04, .72], [-.05, y + .04, .72]]); b.box(0xc6cbce, -.3, .3, y - .05, y + .05, 0, .05); });
    return b;
  };

  /* seat and table places: [x, y, z, facing] */
  const places = z => {
    const S = [], T = [], two = z < 7, x1 = two ? 16.6 : 16.9, x0 = two ? 4.4 : 1.3;
    for (let x = x0; x < x1 - 1.6; x += 2.46) { T.push([x + 1.05, 0, z, 0]); for (let k = -2; k < 2; k++) { S.push([x + .16, (k + .5) * .52, z, 0]); S.push([x + 1.94, (k + .5) * .52, z, Math.PI]); } }
    both(s => { for (let x = two ? 1.2 : .9; x < x1; x += .94) { const wide = two ? x > 10.9 : x > 3.3, n = wide ? 5 : 4; if (two && x > 9.6 && x < 11.2) continue; for (let k = 0; k < n; k++) S.push([x, (wide ? 3.45 : 3.1) * s + k * .52 * s, z, 0]); } });
    return { S, T };
  };
  const field = (geo, list, name) => {
    const tmp = geo.build(name).children[0], im = new THREE.InstancedMesh(tmp.geometry, LAE.MAT.indoor, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 0, 1);
    list.forEach(([x, y, z, a], i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, a), one))); im.name = name; im.castShadow = false; im.receiveShadow = true; return im;
  };
  LAE.buildSeats2 = () => { const g = new THREE.Group(), p = places(F2); g.name = 'kerusi2'; g.add(field(LAE.seat(), p.S, 'kerusi2'), field(LAE.table(), p.T, 'meja2')); return g; };
  LAE.buildSeats3 = () => { const g = new THREE.Group(), p = places(F3); g.name = 'kerusi3'; g.add(field(LAE.seat(), p.S, 'kerusi3'), field(LAE.table(), p.T, 'meja3')); return g; };

  const ceiling = (b, poly, z, x0, x1, w) => {
    region.fill([poly]).forEach(t => b.tri(PANEL, ...t.map(p => [p[0], p[1], z])));
    for (let x = x0 + 1.2; x < x1; x += 1.2) b.box(0xb9bab4, x - .008, x + .008, -w(x), w(x), z - .004, z); for (let y = -4.8; y <= 4.81; y += 1.6) b.box(0xb9bab4, x0, x1, y - .008, y + .008, z - .004, z);
    for (let x = x0 + 1.8; x < x1; x += 2.4) { b.use('lamp', () => b.box(0xf5f9ff, x - .05, x + .05, -w(x) + .3, w(x) - .3, z - .022, z - .006)); b.box(0xd9dcd9, x - .08, x + .08, -w(x) + .25, w(x) - .25, z - .006, z - .001); }
    for (let x = x0 + 3; x < x1; x += 4.8) both(s => b.tube(0xf2f1ea, [x, 2.4 * s, z - .035], [x, 2.4 * s, z], .13, 16, .15, true));
  };
  const pillars = (b, xs, z0, z1) => xs.forEach(x => both(s => { b.tube(C.white, [x, 2.75 * s, z0], [x, 2.75 * s, z1], .08, 12); b.tube(C.white, [x, 2.75 * s, z1 - .06], [x, 2.75 * s, z1], .15, 14, .15, true); }));
  /* door with a steel frame; at(u, v, d) gives the wall plane */
  const door = (b, at, u, z, w = .78, h = 1.98, col = 0xdfe4e4) => { const q = (c, a, e, d0, v0, v1) => b.quad(c, at(a, v0, d0), at(e, v0, d0), at(e, v1, d0), at(a, v1, d0)); q(col, u + .05, u + w - .05, .012, z + .06, z + h - .05); [[u, u + .05], [u + w - .05, u + w]].forEach(([a, e]) => q(0xb4babc, a, e, .02, z, z + h)); q(0xb4babc, u, u + w, .02, z + h - .05, z + h); b.ball(0x43484c, at(u + w - .14, z + 1.0, .05), .03); };
  const sign = (b, at, u, z, w, h, cols) => cols.forEach(([c, a, e, v0, v1]) => b.quad(c, at(u + a * w, z + v0 * h, .022), at(u + e * w, z + v0 * h, .022), at(u + e * w, z + v1 * h, .022), at(u + a * w, z + v1 * h, .022)));

  LAE.buildLounge2 = () => {
    const b = new Bag('indoor'), W = x => x < PX.step ? PX.aft - .08 : PX.fwd - .08, x0 = PX.back + .08, x1 = PX.front - .08;
    const plan = [[x0, -W(0)], [PX.step, -W(0)], [PX.step, -W(12)], [x1, -W(12)], [x1, W(12)], [PX.step, W(12)], [PX.step, W(0)], [x0, W(0)]];
    region.fill([plan]).forEach(t => b.tri(C.floor, ...t.map(p => [p[0], p[1], F2]))); ceiling(b, plan, T2, x0, x1, W); pillars(b, [4.1, 9.0, 13.9], F2, T2);
    /* toilet block between the two forward doors */
    const tx = 18.55; b.box(WALL, tx, x1, -2.1, 2.1, F2, T2, '-z+z+x'); const at = (u, v, d) => [tx - d, u, v];
    [-2.0, -1.0, .22, 1.22].forEach(u => door(b, at, u, F2)); [-1.6, -.6, .62, 1.62].forEach(u => sign(b, at, u - .16, F2 + 1.62, .32, .15, [[0xf5f7f7, 0, 1, .5, 1], [0x2a7fc4, 0, 1, 0, .5]])); sign(b, at, -.2, F2 + 1.45, .4, .36, [[0xf8f8f6, 0, 1, 0, 1], [0xc8202a, .06, .32, .62, .92], [0xc8202a, .37, .63, .62, .92], [0xc8202a, .68, .94, .62, .92], [0x22262b, .08, .92, .12, .46]]);
    both(s => { b.torus(C.stripe, [x1 - .03, 3.36 * s, F2 + 1.92], [1, 0, 0], .1, .03, 18, 6); b.box(C.stripe, x1 - .06, x1 - .01, 3.36 * s - .07, 3.36 * s + .07, F2 + 1.45, F2 + 1.62); b.use('lamp', () => b.box(0x2fae66, x1 - .05, x1 - .01, 2.5 * s - .17, 2.5 * s + .17, F2 + 2.0, F2 + 2.08)); });
    /* café: counter, back shelves, menu boards, string of small flags */
    const cx = 3.2; b.box(0x7c5a3c, cx - .55, cx, -2.4, 2.4, F2, F2 + 1.02); b.box(0x23262a, cx - .6, cx + .08, -2.48, 2.48, F2 + 1.02, F2 + 1.07); b.box(0xf1f1ec, cx, cx + .015, -2.3, 2.3, F2 + .18, F2 + .86);
    b.box(WALL, x0 + .02, x0 + .5, -2.6, 2.6, F2, F2 + .92); b.box(0x9a7b57, x0 + .02, x0 + .54, -2.62, 2.62, F2 + .92, F2 + .96); [1.35, 1.72].forEach(z => b.box(0x9a7b57, x0 + .02, x0 + .34, -2.5, -.6, F2 + z, F2 + z + .025)); [1.35, 1.72].forEach(z => b.box(0x9a7b57, x0 + .02, x0 + .34, .6, 2.5, F2 + z, F2 + z + .025));
    const cups = [0xc8202a, 0xf4c21a, 0x2a7fc4, 0x3f8f57, 0xf0efe8]; for (let i = 0; i < 26; i++) { const y = -2.4 + (i % 13) * .14 + (i % 13 > 6 ? .0 : 0), z = i < 13 ? 1.375 : 1.745; both(s => b.tube(cups[(i * 7) % 5], [x0 + .18, (y + .0) * s, F2 + z], [x0 + .18, y * s, F2 + z + .17], .045, 7, .045, true)); }
    b.box(0xd4d8da, cx - .5, cx - .12, 1.2, 1.7, F2 + 1.07, F2 + 1.5); b.box(0x33383d, cx - .5, cx - .1, .35, .8, F2 + 1.07, F2 + 1.35); b.box(0xe8e4da, cx - .45, cx - .15, -1.9, -1.2, F2 + 1.07, F2 + 1.3); b.tube(0xc3c8cb, [cx - .3, -.6, F2 + 1.07], [cx - .3, -.6, F2 + 1.46], .13, 14, .13, true);
    for (let i = 0; i < 4; i++) { const y = -2.1 + i * 1.08; b.box(0x23303a, cx - .02, cx, y, y + .95, F2 + 1.72, F2 + 2.05); for (let k = 0; k < 3; k++) b.box([0xf4f1e6, 0xf4c21a, 0xf4f1e6][k], cx, cx + .004, y + .08, y + .85 - k * .16, F2 + 1.95 - k * .08, F2 + 1.975 - k * .08); }
    for (let i = 0; i < 30; i++) { const y = -3.6 + i * .25, z = T2 - .1 - .09 * Math.sin((i % 10) / 10 * Math.PI); b.tri([0xc8202a, 0x1b4f9c, 0xf4c21a, 0xf4f4f0, 0x2f8a4c][i % 5], [cx + .35, y, z], [cx + .35, y + .18, z], [cx + .35, y + .09, z - .2]); }
    /* television, bins, rails under the windows */
    b.box(0x15181b, tx - .1, tx - .02, -.02, .2, 6.6, 6.7); b.box(0x101214, 9.86, 9.94, -.62, .62, 6.2, 6.86); b.use('lamp', () => b.quad(0x3d7fa8, [9.85, -.58, 6.24], [9.85, .58, 6.24], [9.85, .58, 6.82], [9.85, -.58, 6.82]));
    both(s => { b.box(0xd9dbd6, .4, 9.9, ...[5.6 * s, 5.67 * s].sort((p, q) => p - q), F2, F2 + .12); b.box(0x3a7d53, 10.0, 10.3, ...[4.9 * s, 5.3 * s].sort((p, q) => p - q), F2, F2 + .75); });
    return b.build('salunDalam2');
  };

  LAE.buildLounge3 = () => {
    const b = new Bag('indoor'), W = x => x < 2 ? 5.58 : 6.72, x0 = .18, x1 = 17.55, plan = [[x0, -5.58], [1.0, -5.58], [1.0, -6.72], [20.3, -6.72], [20.3, 6.72], [1.0, 6.72], [1.0, 5.58], [x0, 5.58]];
    region.fill([plan]).forEach(t => b.tri(C.floor, ...t.map(p => [p[0], p[1], F3]))); const c = [[x0, -5.58], [2.7, -5.58], [2.7, -6.72], [20.3, -6.72], [20.3, 6.72], [2.7, 6.72], [2.7, 5.58], [x0, 5.58]]; ceiling(b, c, T3, x0, x1, x => x < 2.8 ? 5.5 : 6.7); pillars(b, [3.0, 7.9, 12.8], F3, T3);
    /* partition to the crew's space abaft the wheelhouse, with passages at both sides to the fore deck doors */
    b.box(WALL, x1, x1 + .06, -5.4, 5.4, F3, T3); both(s => b.box(WALL, x1, 20.34, ...[5.4 * s, 5.46 * s].sort((p, q) => p - q), F3, T3)); const at = (u, v, d) => [x1 - d, u, v];
    [-1.2, .42].forEach(u => door(b, at, u, F3)); [-4.6, 3.8].forEach(u => door(b, at, u, F3)); sign(b, at, -.18, F3 + 1.4, .36, .4, [[0xf8f8f6, 0, 1, 0, 1], [0xc8202a, .06, .32, .62, .92], [0xc8202a, .37, .63, .62, .92], [0xc8202a, .68, .94, .62, .92], [0x22262b, .08, .92, .12, .46]]);
    both(s => { b.torus(C.stripe, [x1 - .03, 2.6 * s, F3 + 1.85], [1, 0, 0], .1, .03, 18, 6); b.use('lamp', () => b.box(0x2fae66, x1 - .04, x1 - .005, 6.05 * s - .17, 6.05 * s + .17, F3 + 1.86, F3 + 1.94)); b.box(0xe9e9e4, x1 - .28, x1, 5.0 * s - .5, 5.0 * s + .3, F3 + 1.55, F3 + 1.85); });
    b.box(0x101214, x1 - .1, x1 - .02, 1.75, 3.05, F3 + 1.0, F3 + 1.72); b.use('lamp', () => b.quad(0x3d7fa8, [x1 - .105, 1.79, F3 + 1.04], [x1 - .105, 3.01, F3 + 1.04], [x1 - .105, 3.01, F3 + 1.68], [x1 - .105, 1.79, F3 + 1.68]));
    /* lifejacket lockers along the after wall */
    b.box(0xe8782a, x0 + .04, x0 + .5, -4.2, 4.2, F3, F3 + .62); for (let y = -4.2; y <= 4.21; y += 1.05) b.box(0xb95b1d, x0 + .5, x0 + .506, y - .01, y + .01, F3, F3 + .62); b.box(0xf4f4f0, x0 + .02, x0 + .54, -4.24, 4.24, F3 + .62, F3 + .66);
    return b.build('salunDalam3');
  };
}
