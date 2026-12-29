/* Geometry and material toolkit.
   Ship axes, in metres: x forward from the transom, y to port, z up from the main-deck edge. */
'use strict';
var LAE = window.LAE = window.LAE || {};
{
  /* ---------- small vector helpers on plain [x,y,z] arrays ---------- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mix = (a, b, t) => a + (b - a) * t;
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* smooth curve through points (monotone cubic), clamped at both ends */
  const curve = pts => {
    const n = pts.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return x => {
      if (x <= pts[0][0]) return pts[0][1];
      if (x >= pts[n - 1][0]) return pts[n - 1][1];
      let i = 0; while (x > pts[i + 1][0]) i++;
      const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  };

  /* ---------- 2-D regions kept as lists of convex polygons ---------- */
  const cut = (poly, a, b, c) => {                       /* keep the side where a*u + b*v <= c */
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c;
      if (dp <= 1e-9) out.push(p);
      if ((dp < -1e-9 && dq > 1e-9) || (dp > 1e-9 && dq < -1e-9)) { const t = dp / (dp - dq); out.push([mix(p[0], q[0], t), mix(p[1], q[1], t)]); }
    }
    return out.length > 2 && Math.abs(area(out)) > 1e-7 ? out : null;
  };
  const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const ccw = p => area(p) < 0 ? p.slice().reverse() : p;
  const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  /* rectangle with rounded corners; r may be one radius or [bottom-left, bottom-right, top-right, top-left] */
  const rrect = (u0, v0, u1, v1, r = .1, n = 3) => {
    const R = Array.isArray(r) ? r : [r, r, r, r], c = [[u0, v0, 1, 1], [u1, v0, -1, 1], [u1, v1, -1, -1], [u0, v1, 1, -1]], out = [];
    c.forEach(([u, v, su, sv], i) => {
      if (R[i] < .005) return out.push([u, v]);
      const cu = u + su * R[i], cv = v + sv * R[i], a0 = Math.PI * (1 + i / 2);
      for (let k = 0; k <= n; k++) { const a = a0 + k / n * Math.PI / 2; out.push([cu + R[i] * Math.cos(a), cv + R[i] * Math.sin(a)]); }
    });
    return out;
  };
  const circle = (u, v, r, n = 24) => Array.from({ length: n }, (_, i) => [u + r * Math.cos(i / n * 6.283185), v + r * Math.sin(i / n * 6.283185)]);
  const region = {
    split(list, breaks, k = 0) {                         /* split along u = b (k 0) or v = b (k 1) */
      let cur = list; const A = k ? 0 : 1, B = k ? 1 : 0;
      const out = [];
      cur.forEach(p => {
        const lo = Math.min(...p.map(q => q[k])), hi = Math.max(...p.map(q => q[k]));
        const bs = breaks.filter(b => b > lo + 1e-6 && b < hi - 1e-6); let rest = p;
        bs.forEach(b => { if (!rest) return; const l = cut(rest, A, B, b); if (l) out.push(l); rest = cut(rest, -A, -B, -b); });
        if (rest) out.push(rest);
      });
      return out;
    },
    minus(list, hole) {                                  /* remove one convex hole */
      const h = ccw(hole), us = h.map(p => p[0]), vs = h.map(p => p[1]);
      const U0 = Math.min(...us), U1 = Math.max(...us), V0 = Math.min(...vs), V1 = Math.max(...vs), out = [];
      list.forEach(p => {
        if (p.every(q => q[0] <= U0) || p.every(q => q[0] >= U1) || p.every(q => q[1] <= V0) || p.every(q => q[1] >= V1)) return out.push(p);
        let rest = p;
        for (let i = 0; i < h.length && rest; i++) {
          const a = h[i], b = h[(i + 1) % h.length], nx = b[1] - a[1], ny = a[0] - b[0], c = nx * a[0] + ny * a[1];
          const o = cut(rest, -nx, -ny, -c); if (o) out.push(o);
          rest = cut(rest, nx, ny, c);
        }
      });
      return out;
    },
    and(list, hole) {
      const h = ccw(hole);
      return list.map(p => { let r = p; for (let i = 0; i < h.length && r; i++) { const a = h[i], b = h[(i + 1) % h.length], nx = b[1] - a[1], ny = a[0] - b[0]; r = cut(r, nx, ny, nx * a[0] + ny * a[1]); } return r; }).filter(Boolean);
    },
    /* rings [outer, hole, …] of [u,v] points -> triangles */
    fill(rings) {
      const V = rings.map(r => r.map(p => new THREE.Vector2(p[0], p[1]))), all = rings.flat();
      return THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)).map(t => t.map(i => all[i]));
    }
  };

  /* ---------- colours ---------- */
  const lin = {};
  const rgb = hex => lin[hex] || (lin[hex] = (c => [c.r, c.g, c.b])(new THREE.Color(hex)));

  /* ---------- Bag: collects coloured triangles, one mesh per material ---------- */
  class Bag {
    constructor(mat = 'paint') { this.m = {}; this.mat = mat; }
    use(mat, fn) { const o = this.mat; this.mat = mat; fn(this); this.mat = o; return this; }
    buf() { return this.m[this.mat] || (this.m[this.mat] = { p: [], n: [], c: [] }); }
    v(b, p, n, c) { b.p.push(p[0], p[1], p[2]); b.n.push(n[0], n[1], n[2]); b.c.push(c[0], c[1], c[2]); }
    tri(col, a, b, c, na, nb, nc) {
      const k = rgb(col), B = this.buf();
      if (!na) { const n = cross(sub(b, a), sub(c, a)), l = len(n); if (l < 1e-10) return this; na = nb = nc = mul(n, 1 / l); }
      this.v(B, a, na, k); this.v(B, b, nb, k); this.v(B, c, nc, k); return this;
    }
    quad(col, a, b, c, d) { return this.tri(col, a, b, c).tri(col, a, c, d); }
    poly(col, pts) { for (let i = 1; i < pts.length - 1; i++) this.tri(col, pts[0], pts[i], pts[i + 1]); return this; }

    /* axis-aligned box; skip lists faces to leave out, e.g. '-z+x' */
    box(col, x0, x1, y0, y1, z0, z1, skip = '') {
      const P = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0], q = (s, a, b, c, d) => skip.includes(s) || this.quad(col, a, b, c, d);
      q('-x', P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0)); q('+x', P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1));
      q('-y', P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)); q('+y', P(0, 1, 0), P(0, 1, 1), P(1, 1, 1), P(1, 1, 0));
      q('-z', P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), P(1, 0, 0)); q('+z', P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1));
      return this;
    }
    /* box given for the port side, mirrored when s = -1 */
    boxs(s, col, x0, x1, y0, y1, z0, z1, skip) { return s > 0 ? this.box(col, x0, x1, y0, y1, z0, z1, skip) : this.box(col, x0, x1, -y1, -y0, z0, z1, skip); }
    /* box with eight free corners: bottom ring then top ring */
    hexa(col, b, t) {
      const n = b.length; this.poly(col, b.slice().reverse()); this.poly(col, t);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(col, b[i], b[j], t[j], t[i]); }
      return this;
    }
    /* rectangular bar from p to q: w across, h along 'up' */
    bar(col, p, q, w, h, up = [0, 0, 1]) {
      const d = unit(sub(q, p)); let s = cross(d, up); if (len(s) < 1e-4) s = cross(d, [1, 0, 0]); s = unit(s);
      const u = unit(cross(s, d)), a = mul(s, w / 2), b = mul(u, h / 2);
      const R = c => [add(add(c, a), b), add(sub(c, a), b), sub(sub(c, a), b), sub(add(c, a), b)];
      return this.hexa(col, R(p), R(q));
    }
    /* flat pane whose front looks towards 'out' (glass is drawn from outside only) */
    pane(col, pts, out) { const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])); return this.poly(col, dot(n, out) < 0 ? pts.slice().reverse() : pts); }
    /* round bar from p to q */
    tube(col, p, q, r, n = 6, r2 = r, caps = false) {
      const d = unit(sub(q, p)), s = unit(Math.abs(d[2]) > .9 ? cross(d, [1, 0, 0]) : cross(d, [0, 0, 1])), u = cross(s, d), slope = (r - r2) / (len(sub(q, p)) || 1);
      let A, B, N;
      for (let i = 0; i <= n; i++) {
        const a = i / n * 6.283185, k = add(mul(s, Math.cos(a)), mul(u, Math.sin(a))), nn = unit(add(k, mul(d, slope))), A1 = add(p, mul(k, r)), B1 = add(q, mul(k, r2));
        if (i) {
          this.tri(col, A, B1, A1, N, nn, nn); this.tri(col, A, B, B1, N, N, nn);
          if (caps) { this.tri(col, q, B1, B); this.tri(col, p, A, A1); }
        }
        A = A1; B = B1; N = nn;
      }
      return this;
    }
    pipe(col, pts, r, n = 6, caps = false) {             /* bent pipe */
      const rings = [], norms = []; let s0 = null;
      pts.forEach((p, i) => {
        const a = i ? unit(sub(p, pts[i - 1])) : null, b = i < pts.length - 1 ? unit(sub(pts[i + 1], p)) : null, t = unit(a && b ? add(a, b) : a || b);
        let s = s0 ? sub(s0, mul(t, dot(s0, t))) : cross(t, Math.abs(t[2]) > .9 ? [1, 0, 0] : [0, 0, 1]); s = unit(s); s0 = s;
        const u = cross(s, t), nr = [], ps = [];
        for (let k = 0; k <= n; k++) { const g = k / n * 6.283185, e = add(mul(s, Math.cos(g)), mul(u, Math.sin(g))); nr.push(e); ps.push(add(p, mul(e, r))); }
        rings.push(ps); norms.push(nr);
      });
      for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) {
        const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k], N = norms[i], M = norms[i + 1];
        this.tri(col, a, c, b, N[k], M[k + 1], N[k + 1]); this.tri(col, a, d, c, N[k], M[k], M[k + 1]);
      }
      if (caps) [[0, 0], [pts.length - 1, 1]].forEach(([i, e]) => { for (let k = 0; k < n; k++) e ? this.tri(col, pts[i], rings[i][k + 1], rings[i][k]) : this.tri(col, pts[i], rings[i][k], rings[i][k + 1]); });
      return this;
    }
    /* parametric surface, f(u,v) with u,v in 0..1, smooth normals */
    surf(col, nu, nv, f, o = {}) {
      const G = [], N = [], us = o.us || Array.from({ length: nu + 1 }, (_, i) => i / nu), vs = o.vs || Array.from({ length: nv + 1 }, (_, i) => i / nv);
      nu = us.length - 1; nv = vs.length - 1;
      for (let i = 0; i <= nu; i++) { G.push(vs.map(v => f(us[i], v))); N.push(vs.map(() => [0, 0, 0])); }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = G[i][j], b = G[i + 1][j], c = G[i + 1][j + 1], d = G[i][j + 1], n = cross(sub(c, a), sub(d, b));
        [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].forEach(([p, q]) => { N[p][q] = add(N[p][q], n); });
      }
      if (o.wrapV) for (let i = 0; i <= nu; i++) { const s = add(N[i][0], N[i][nv]); N[i][0] = N[i][nv] = s; }
      if (o.wrapU) for (let j = 0; j <= nv; j++) { const s = add(N[0][j], N[nu][j]); N[0][j] = N[nu][j] = s; }
      for (let i = 0; i <= nu; i++) if (len(sub(G[i][0], G[i][nv >> 1])) < 1e-4 && len(sub(G[i][0], G[i][nv >> 2])) < 1e-4) { const m = N[i].reduce(add); for (let j = 0; j <= nv; j++) N[i][j] = m; }
      for (const r of N) for (let j = 0; j <= nv; j++) r[j] = unit(r[j]);
      const pick = typeof col === 'function' ? col : () => col;
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const c = pick(us[i], vs[j]);
        this.tri(c, G[i][j], G[i + 1][j], G[i + 1][j + 1], N[i][j], N[i + 1][j], N[i + 1][j + 1]);
        this.tri(c, G[i][j], G[i + 1][j + 1], G[i][j + 1], N[i][j], N[i + 1][j + 1], N[i][j + 1]);
      }
      return this;
    }
    ball(col, c, rx, ry = rx, rz = rx, n = 10) {
      return this.surf(col, n, Math.max(4, n >> 1), (u, v) => { const a = u * 6.283185, b = (v - .5) * Math.PI; return [c[0] + rx * Math.cos(a) * Math.cos(b), c[1] + ry * Math.sin(a) * Math.cos(b), c[2] + rz * Math.sin(b)]; }, { wrapU: true });
    }
    /* ring around an axis; cols may alternate, as on a lifebuoy */
    torus(cols, c, axis, R, r, n = 20, m = 6) {
      const d = unit(axis), s = unit(Math.abs(d[2]) > .9 ? cross(d, [1, 0, 0]) : cross(d, [0, 0, 1])), u = cross(s, d), C = Array.isArray(cols) ? cols : [cols];
      return this.surf(t => C[Math.floor(t * C.length * 4 + .5) % C.length], n, m, (a, b) => { const A = a * 6.283185, B = b * 6.283185, e = add(mul(s, Math.cos(A)), mul(u, Math.sin(A))); return add(add(c, mul(e, R + r * Math.cos(B))), mul(d, r * Math.sin(B))); }, { wrapU: true, wrapV: true });
    }
    /* flat region -> 3-D through at(u,v) */
    region(col, list, at) { list.forEach(p => this.poly(col, p.map(q => at(q[0], q[1])))); return this; }
    /* plate with holes. at(u,v,d): d = depth behind the outer face. o: th, back, edge, rim */
    plate(col, outline, holes, at, o = {}) {
      const th = o.th ?? .08, rings = [outline, ...holes], T = region.fill(rings);
      T.forEach(t => this.tri(col, ...t.map(p => at(p[0], p[1], 0))));
      if (th) {
        T.forEach(t => this.tri(o.back ?? col, ...t.slice().reverse().map(p => at(p[0], p[1], th))));
        rings.forEach((r, k) => { if (k === 0 && o.open) return; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; this.quad(o.edge ?? col, at(p[0], p[1], 0), at(q[0], q[1], 0), at(q[0], q[1], th), at(p[0], p[1], th)); }); });
      }
      return this;
    }
    /* livery lettering. at(u,v) with u along the text, v up, both in metres */
    text(col, key, at, h, w) {
      const L = LAE.letters[key], k = w ? w / L.w : h;
      L.s.forEach(sh => region.fill(sh.map(r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] * k, r[i + 1] * h]); return o; })).forEach(t => this.tri(col, ...t.map(p => at(p[0], p[1])))));
      return this;
    }
    /* handrail along a deck-level polyline */
    rail(col, pts, o = {}) {
      const h = o.h ?? 1, n = o.n ?? 3, r = o.r ?? .022, step = o.step ?? 1.35, R = o.heights || Array.from({ length: n }, (_, i) => h * (1 - i / n));
      const seg = o.closed ? [...pts, pts[0]] : pts, up = z => p => [p[0], p[1], p[2] + z];
      R.forEach((z, i) => this.pipe(i ? (o.low ?? col) : col, seg.map(up(z)), i ? r * .8 : r * 1.15, 5));
      for (let i = 0; i < seg.length - 1; i++) {
        const a = seg[i], b = seg[i + 1], k = Math.max(1, Math.round(len(sub(b, a)) / step));
        for (let j = 0; j <= k; j++) { if (j === 0 && i) continue; const p = mix3(a, b, j / k); this.tube(o.post ?? col, p, up(h)(p), r * 1.05, 5); }
      }
      return this;
    }
    /* straight flight of steps from a (foot) to b (head), width along w */
    stairs(o) {
      const { a, b, w, tread = 0x2c6b45, side = 0xf1f1ec } = o, half = mul(w, .5), rise = b[2] - a[2], n = o.n || Math.round(rise / .22), run = [b[0] - a[0], b[1] - a[1], 0], dir = unit(run), d = len(run) / n;
      for (let i = 0; i < n; i++) {
        const c = add(a, [run[0] * (i + .5) / n, run[1] * (i + .5) / n, rise * (i + 1) / n - .02]), e = mul(dir, d * .62);
        const P = (s, t, z) => add(add(add(c, mul(half, s)), mul(e, t)), [0, 0, z]);
        this.hexa(tread, [P(-1, -1, -.03), P(1, -1, -.03), P(1, 1, -.03), P(-1, 1, -.03)], [P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0)]);
        this.quad(0xe8e8e0, P(-1, -1, .004), P(1, -1, .004), P(1, -.75, .004), P(-1, -.75, .004));
      }
      [-1, 1].forEach(s => {
        const p = add(a, mul(half, s)), q = add(b, mul(half, s)); this.bar(side, p, q, .035, .24);
        if (o.rails !== false) {
          const lift = z => v => add(v, [0, 0, z]); this.pipe(o.hand ?? 0x1c1e20, [p, q].map(lift(.95)), .024, 5); this.pipe(side, [p, q].map(lift(.5)), .017, 5);
          const k = Math.max(1, Math.round(len(sub(q, p)) / 1.2)); for (let i = 0; i <= k; i++) { const m = mix3(p, q, i / k); this.tube(side, m, lift(.95)(m), .02, 5); }
        }
      });
      return this;
    }
    count() { return Object.values(this.m).reduce((s, b) => s + b.p.length / 9, 0); }
    /* map(x, y, z) may move every vertex while the mesh is made; the forward hull uses it for its final fit */
    build(name, map) {
      const g = new THREE.Group(); g.name = name || '';
      for (const k in this.m) {
        const b = this.m[k], geo = new THREE.BufferGeometry(); if (map) for (let i = 0; i < b.p.length; i += 3) { const q = map(b.p[i], b.p[i + 1], b.p[i + 2]); b.p[i] = q[0]; b.p[i + 1] = q[1]; b.p[i + 2] = q[2]; }
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.n), 3));
        geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3));
        const mesh = new THREE.Mesh(geo, LAE.MAT[k]); mesh.name = (name || '') + ':' + k;
        mesh.castShadow = k !== 'glass' && k !== 'lamp' && k !== 'decal'; mesh.receiveShadow = k !== 'lamp';
        g.add(mesh);
      }
      this.m = {}; return g;
    }
  }

  /* corrugated sheet: depth of the trapezoid profile at u, and the fold lines */
  const CORR = { pitch: .29, deep: .045 };
  const corr = u => { const t = ((u / CORR.pitch) % 1 + 1) % 1; return CORR.deep * (t < .36 ? 0 : t < .5 ? (t - .36) / .14 : t < .86 ? 1 : (1 - t) / .14); };
  const folds = (u0, u1) => { const o = []; for (let k = Math.floor(u0 / CORR.pitch); k <= Math.ceil(u1 / CORR.pitch); k++) [0, .36, .5, .86].forEach(t => { const u = (k + t) * CORR.pitch; if (u > u0 && u < u1) o.push(u); }); return o; };

  /* pinwheel emblem traced from the one painted on the front wall (photos rectified to 10 cm grid):
     five blades, each three corners with a point on the edge between them; y to port, z up, in metres; unit = overall height */
  const pin = (() => {
    const O = [.03, 5.84], K = 1.638, B = [
      ['blue', [-.035, 6.723], [.073, 6.585], [.15, 6.396], [-.042, 6.25], [-.223, 5.98], [-.165, 6.423]],
      ['red', [.092, 6.077], [.45, 6.197], [.773, 6.146], [.715, 5.98], [.6, 5.835], [.362, 6.022]],
      ['blue', [.215, 5.892], [.42, 5.615], [.535, 5.2], [.36, 5.223], [.219, 5.288], [.265, 5.56]],
      ['yellow', [.073, 5.627], [-.042, 5.29], [-.331, 5.085], [-.396, 5.25], [-.415, 5.442], [-.12, 5.488]],
      ['red', [-.769, 6.038], [-.638, 6.135], [-.473, 6.185], [-.388, 5.904], [-.177, 5.673], [-.562, 5.8]]
    ];
    return B.map(([c, ...p]) => {
      const q = p.map(a => [(a[0] - O[0]) / K, (a[1] - O[1]) / K]), out = [];
      for (let i = 0; i < 6; i += 2) { const a = q[i], b = q[(i + 2) % 6], m = [2 * q[i + 1][0] - (a[0] + b[0]) / 2, 2 * q[i + 1][1] - (a[1] + b[1]) / 2]; for (let k = 0; k < 7; k++) { const t = k / 7, s = 1 - t; out.push([s * s * a[0] + 2 * s * t * m[0] + t * t * b[0], s * s * a[1] + 2 * s * t * m[1] + t * t * b[1]]); } }
      return { c, tris: region.fill([out]) };
    });
  })();
  Bag.prototype.emblem = function (at, h, cols) { pin.forEach(b => b.tris.forEach(t => this.tri(cols[b.c], ...t.map(p => at(p[0] * h, p[1] * h))))); return this; };

  Object.assign(LAE, { V: { add, sub, mul, dot, cross, len, unit, mix, mix3, clamp, smooth, curve }, rect, rrect, circle, region, rgb, Bag, corr, folds, CORR, pin });
}
