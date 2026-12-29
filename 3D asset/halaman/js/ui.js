/* Page controls: fills the panel, connects it to the scene, keeps markers and labels in place. */
'use strict';
{
  const $ = id => document.getElementById(id), el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const k in o) k in e && k !== 'list' ? e[k] = o[k] : e.setAttribute(k, o[k]); e.append(...kids); return e; };
  const { PARTS, DIMS, FACTS, UNKNOWN, ERROR, SOURCES, VIEWS, WALKS, STATUS, PHOTOS } = LAE, tag = s => el('span', { className: 'tag ' + s, textContent: STATUS[s] });
  const TABS = ['kawal', 'bahagian', 'ukuran', 'rujukan'];

  /* ---------- fixed content ---------- */
  const views = VIEWS.map(v => el('button', { type: 'button', id: 'v-' + v.id, textContent: v.name, ariaPressed: 'false' })); $('views').append(...views);
  const walks = WALKS.map(w => el('button', { type: 'button', className: 'btn', id: 'w-' + w.id, textContent: w.name })); $('g-walk').append(...walks);
  const cards = {}, marks = {};
  { const box = $('bahagian'); box.append(el('p', { className: 'p', style: 'margin-top:16px', textContent: 'Pilih bahagian di sini atau klik terus pada kapal.' })); let g = '';
    PARTS.forEach(p => { if (p.g !== g) box.append(el('h2', { textContent: g = p.g })); const go = el('button', { type: 'button', className: 'btn', textContent: 'Lihat dekat', id: 'go-' + p.id }), d = el('details', { id: 'part-' + p.id, name: 'bahagian' }, el('summary', {}, el('span', { textContent: p.name }), tag(p.s)), el('p', { textContent: p.d }), go); cards[p.id] = d; box.append(d);
      const m = el('button', { type: 'button', id: 'm-' + p.id, ariaLabel: p.name }, el('span', { textContent: p.name })); marks[p.id] = m; $('marks').append(m); }); }
  { const box = $('ukuran'), t = el('table', { className: 'num' }); DIMS.forEach(([n, v, s, note]) => t.append(el('tr', {}, el('td', {}, n, ...(note ? [el('div', { className: 's', style: 'margin:0', textContent: note })] : [])), el('td', { textContent: v }), el('td', {}, tag(s)))));
    const f = el('table'); FACTS.forEach(([n, v, u]) => f.append(el('tr', {}, el('td', { textContent: n, style: 'width:38%' }), el('td', {}, u ? el('a', { href: u, target: '_blank', rel: 'noopener', textContent: v }) : v))));
    box.append(el('div', { className: 'big' }, el('div', {}, el('b', { textContent: '57 m' }), el('span', { textContent: 'panjang' })), el('div', {}, el('b', { textContent: '18 m' }), el('span', { textContent: 'lebar' }))), el('button', { type: 'button', className: 'btn', id: 'b-dims', textContent: 'Tunjukkan garis ukuran pada model' }), el('h2', { textContent: 'Ukuran utama' }), t, el('p', { className: 's', textContent: ERROR }), el('h2', { textContent: 'Tentang kapal' }), f, el('p', { className: 's', textContent: UNKNOWN })); }
  { const box = $('rujukan'); box.append(el('h2', { textContent: 'Bandingkan dengan foto' }), el('p', { className: 'p', textContent: 'Kamera diletakkan di tempat jurugambar berdiri. Buka sumbernya untuk melihat foto asal di sebelah.' }), el('ul', {}, ...PHOTOS.map(p => el('li', { className: 'ref' }, el('span', { textContent: p.name }), el('a', { href: p.url, target: '_blank', rel: 'noopener', textContent: p.src }), el('button', { type: 'button', className: 'btn', id: 'ph-' + p.id, textContent: 'Lihat', ariaLabel: 'Lihat dari sudut ' + p.name })))));
    SOURCES.forEach(g => box.append(el('h2', { textContent: g.h }), el('ul', {}, ...g.l.map(([n, u]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener', textContent: n })))))); box.append(el('p', { className: 's', textContent: 'Model ini tidak rasmi dan tiada kaitan dengan pengendali atau limbungan. Foto dan video milik pembuat masing-masing dan tidak disalin ke halaman ini. Kenderaan dalam model ialah reka bentuk umum tanpa jenama.' })); }

  /* ---------- tabs ---------- */
  const tab = (id, focus) => { TABS.forEach(t => { const on = t === id, b = $('tab-' + t); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $(t).hidden = !on; if (on && focus) b.focus(); }); };
  TABS.forEach((t, i) => { const b = $('tab-' + t); b.onclick = () => tab(t); b.onkeydown = e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); tab(TABS[(i + k + 4) % 4], true); } }; });
  const full = v => { document.body.classList.toggle('full', v); const b = $('t-full'), n = v ? 'Tunjukkan panel' : 'Besarkan paparan'; b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', n); b.title = n; };
  $('t-full').onclick = () => full(!document.body.classList.contains('full'));

  const start = async kept => {
    let app; try { app = await LAE.start($('cv'), (k, t) => PROGRESS(.55 + k * .45, t)); } catch (e) { console.error(e); $('loadt').textContent = 'Pelayar ini tidak dapat memaparkan grafik 3D (WebGL). Cuba pelayar lain atau hidupkan pecutan perkakasan.'; $('bar').hidden = true; return; }
    const S = app.S, showMarks = $('c-marks'); let part = null, auto = { cut: false, dry: null, cars: null }, view = 'utama', dimEls = [];
    const pct = (v, a, b) => v < .01 ? a : v > .99 ? b : Math.round(v * 100) + '%';

    /* ---------- one place that writes state back into the controls ---------- */
    const sync = () => {
      $('r-bow').value = S.bow * 100; $('o-bow').textContent = pct(S.bow, 'Dinaikkan', 'Diturunkan'); $('r-stern').value = S.stern * 100; $('o-stern').textContent = pct(S.stern, 'Dinaikkan', 'Diturunkan');
      $('r-apart').value = S.apart * 100; $('o-apart').textContent = pct(S.apart, 'Rapat', 'Penuh'); $('c-cars').checked = S.cars; $('c-dims').checked = S.dims; $('c-spin').checked = S.spin;
      ['cut', 'place', 'time', 'cap'].forEach(n => { const i = document.querySelector(`input[name=${n}][value=${S[n]}]`); if (i) i.checked = true; });
      const c = app.CUT[S.cut]; $('w-at').hidden = !c; if (c) { const r = $('r-at'); r.min = c.min; r.max = c.max; r.value = S.at; $('o-at').textContent = { mem: v => Math.abs(v) < .05 ? 'garis tengah' : Math.abs(v).toFixed(1) + ' m ke ' + (v > 0 ? 'kiri' : 'kanan'), lin: v => v.toFixed(1) + ' m dari buritan', dat: v => v.toFixed(1) + ' m dari geladak' }[S.cut](S.at); }
      views.forEach((b, i) => b.setAttribute('aria-pressed', !S.walk && VIEWS[i].id === view)); walks.forEach((b, i) => { b.classList.toggle('main', S.walk === WALKS[i].id); });
      $('b-naik').disabled = $('b-turun').disabled = S.driving; for (const k in marks) marks[k].setAttribute('aria-current', part === k); PHOTOS.forEach(p => $('ph-' + p.id).classList.toggle('main', !S.walk && view === 'ph-' + p.id));
      const n = $('note'), msg = S.walk ? [app.coarse ? 'Seret untuk memandang, gunakan bulatan untuk berjalan.' : 'Kekunci W A S D untuk berjalan, seret untuk memandang, Shift untuk lebih laju.', 'Berhenti berjalan'] : S.driving ? [S.side > 0 ? 'Kenderaan sedang naik melalui ram haluan.' : 'Kenderaan sedang turun melalui ram buritan.', 'Langkau'] : null; n.hidden = !msg; if (msg) { n.firstElementChild.textContent = msg[0]; n.lastElementChild.textContent = msg[1]; }
      $('stick').hidden = !(S.walk && app.coarse); $('views').hidden = !!S.walk && app.coarse; $('dims').hidden = !S.dims; place();
    };
    $('note').lastElementChild.onclick = () => { if (S.walk) app.leave(); else app.skipDrive(); };

    /* ---------- markers and size labels follow the picture ---------- */
    dimEls = app.DIMS.map(d => { const m = d[2].match(/^(.*? m) (.*)$/); return el('span', {}, m[1], el('i', { textContent: ' ' + m[2] })); }); $('dims').append(...dimEls);
    const place = () => {
      const on = showMarks.checked && !S.walk && !S.driving && !S.dims; $('marks').hidden = !on;
      if (on) PARTS.forEach(p => { const q = app.project(p.ramp ? app.rampPoint(p.ramp) : p.p, S.apart > .02 ? null : p.n), show = q.on && !(p.dry && S.place !== 'limbungan'), m = marks[p.id]; m.hidden = !show; if (show) m.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; });
      if (S.dims) app.DIMS.forEach((d, i) => { const q = app.project(d[3] || d[0].map((v, k) => (v + d[1][k]) / 2)), e = dimEls[i]; e.hidden = !q.on; if (q.on) { const h = e.offsetWidth / 2 + 6, w = $('stage').clientWidth; e.style.transform = `translate(${Math.min(w - h, Math.max(h, q.x)).toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-50%)`; } });
    };
    app.on('frame', place); app.on('state', sync); app.on('arrive', place);

    /* ---------- going somewhere ---------- */
    const dry = need => { if (need && S.place !== 'limbungan') { auto.dry = S.place; app.setPlace('limbungan'); } else if (!need && auto.dry) { app.setPlace(auto.dry, S.side); auto.dry = null; } };
    /* photo views may empty the deck; it is filled again on the way to anywhere else */
    const refill = () => { if (auto.cars) { app.setCars(true); } auto.cars = null; };
    const uncut = () => { if (auto.cut) { auto.cut = false; app.setCut('tiada'); } };
    const goView = v => { view = v.id; part = null; refill(); uncut(); dry(!!v.dry); app.setSpin(false); app.fly(v); sync(); };
    const goPart = (p, move = true) => { part = p.id; view = ''; if (S.apart > .02) app.apartTo(0); if (move) { refill(); dry(!!p.dry); if (p.cars === false && S.cars) { auto.cars = true; app.setCars(false); } if (p.cut) { app.setCut(...p.cut); auto.cut = true; } else uncut(); app.setSpin(false); app.fly(p); if (p.build.length) app.flash(p.build); } sync(); };
    const openPart = (p, move) => { full(false); tab('bahagian'); PARTS.forEach(q => { cards[q.id].open = q === p; }); cards[p.id].scrollIntoView({ block: 'nearest', behavior: app.calm ? 'auto' : 'smooth' }); goPart(p, move); };
    views.forEach((b, i) => { b.onclick = () => goView(VIEWS[i]); });
    PARTS.forEach(p => { $('go-' + p.id).onclick = () => goPart(p); cards[p.id].querySelector('summary').onclick = () => { if (!cards[p.id].open) goPart(p); }; marks[p.id].onclick = () => openPart(p, true); });
    app.on('tap', h => { if (!h || S.driving) return; const p = PARTS.find(q => q.build.some(b => h.names.includes(b)) && (q.build.length < 3 || q.id !== 'x')); if (p) { openPart(p, false); app.flash(p.build); } });
    PHOTOS.forEach(p => { $('ph-' + p.id).onclick = () => { view = 'ph-' + p.id; part = null; uncut(); auto.dry = null; app.skipDrive(); app.setPlace(p.place, p.side || 1); app.setCap(p.cap || 'hitam'); if (p.cars !== undefined && p.cars !== S.cars) { if (!p.cars) auto.cars = true; else auto.cars = null; app.setCars(p.cars); } app.rampTo('bow', p.bow || 0); app.rampTo('stern', p.stern || 0); if (S.apart > .02) app.apartTo(0); app.setSpin(false); app.fly(p); sync(); }; });
    walks.forEach((b, i) => { b.onclick = () => { refill(); auto.cut = false; app.enter(WALKS[i].id); $('cv').focus({ preventScroll: true }); sync(); }; });

    /* ---------- controls ---------- */
    $('r-bow').oninput = e => { app.setRamp('bow', e.target.value / 100); sync(); }; $('r-stern').oninput = e => { app.setRamp('stern', e.target.value / 100); sync(); };
    $('b-naik').onclick = () => { auto = { cut: false, dry: null, cars: null }; part = null; view = ''; app.leave(); app.startDrive('naik'); app.fly({ e: [88, -36, 17], t: [47, 0, .6], f: 34 }); sync(); };
    $('b-turun').onclick = () => { auto = { cut: false, dry: null, cars: null }; part = null; view = ''; app.leave(); app.startDrive('turun'); app.fly({ e: [-38, -32, 17], t: [4, 0, 1], f: 34 }); sync(); };
    $('c-cars').onchange = e => { auto.cars = null; app.skipDrive(); app.setCars(e.target.checked); };
    document.querySelectorAll('input[name=cut]').forEach(i => { i.onchange = () => { auto.cut = false; if (!S.walk) view = ''; app.setCut(i.value); if (i.value === 'mem' && !S.walk) app.fly({ e: [30, 66, 17], t: [28, 0, 1.6], f: 40 }); if (i.value === 'lin' && !S.walk) app.fly({ e: [52, -20, 10], t: [12, 0, 3], f: 32 }); if (i.value === 'dat' && !S.walk) app.fly({ e: [30, -38, 48], t: [25, 0, 3], f: 38 }); sync(); }; });
    $('r-at').oninput = e => { app.setCut(S.cut, +e.target.value); }; $('r-apart').oninput = e => { auto.cut = false; if (S.apart < .02 && !S.walk) { view = ''; app.fly({ e: [92, -82, 44], t: [27, 0, 11.5], f: 36 }); } app.setApart(e.target.value / 100); sync(); };
    document.querySelectorAll('input[name=place]').forEach(i => { i.onchange = () => { auto.dry = null; refill(); app.skipDrive(); app.setPlace(i.value, 1); app.rampTo('bow', i.value === 'jeti' ? 1 : 0); app.rampTo('stern', 0); if (!S.walk) { view = ''; app.fly(i.value === 'jeti' ? { e: [98, -46, 18], t: [44, 0, 1], f: 34 } : i.value === 'limbungan' ? { e: [90, -50, 3], t: [28, 0, 0], f: 32 } : VIEWS[0]); if (i.value === 'laut') view = 'utama'; } sync(); }; });
    document.querySelectorAll('input[name=time]').forEach(i => { i.onchange = () => app.setTime(i.value); }); document.querySelectorAll('input[name=cap]').forEach(i => { i.onchange = () => app.setCap(i.value); });
    showMarks.onchange = place; const dims = v => { app.setDims(v); if (v) { refill(); uncut(); if (S.apart > .02) app.apartTo(0); if (!S.walk) app.fly({ e: [84, -70, 24], t: [27, -1, 1], f: 32 }); view = ''; } sync(); }; $('c-dims').onchange = e => dims(e.target.checked); $('b-dims').onclick = () => dims(true); $('c-spin').onchange = e => { app.leave(); app.setSpin(e.target.checked); sync(); };
    const zoom = k => { if (!S.walk) app.zoom(k); }; $('t-in').onclick = () => zoom(.75); $('t-out').onclick = () => zoom(1 / .75);
    $('cv').addEventListener('keydown', e => { if (S.walk) return; const k = { ArrowLeft: [-.09, 0], ArrowRight: [.09, 0], ArrowUp: [0, -.07], ArrowDown: [0, .07] }[e.key]; if (k) { e.preventDefault(); app.orbit(...k); } else if (e.key === '+' || e.key === '=') zoom(.87); else if (e.key === '-') zoom(1.15); });
    /* touch stick for walking */
    { const st = $('stick'), nub = st.firstElementChild; let id = null; const mv = e => { const b = st.getBoundingClientRect(); let x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1; const n = Math.max(1, Math.hypot(x, y)); x /= n; y /= n; app.stick[0] = x; app.stick[1] = -y; nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; }, up = () => { id = null; app.stick[0] = app.stick[1] = 0; nub.style.transform = ''; };
      st.onpointerdown = e => { id = e.pointerId; st.setPointerCapture(id); mv(e); }; st.onpointermove = e => { if (e.pointerId === id) mv(e); }; st.onpointerup = st.onpointercancel = up; }

    /* ---------- saving files, where the viewer allows it ---------- */
    const uses = window.claude && window.claude.use; if (uses) uses.call(window.claude, 'downloads').then(d => { if (!d) return; $('s-save').hidden = false; const say = t => { $('save-msg').textContent = t; }, run = (b, wait, make) => { b.onclick = async () => { b.disabled = true; say(wait); try { const f = await make(); await d.save(f); say('Fail ' + f.filename + ' sudah dihantar untuk disimpan.'); } catch (e) { say('Fail tidak disimpan. Cuba sekali lagi.'); } b.disabled = false; }; };
      run($('b-png'), 'Menyediakan gambar…', async () => ({ filename: 'langkawi-auto-express-1.png', data: await app.shot() })); run($('b-glb'), 'Menyediakan model, beberapa saat…', async () => ({ filename: 'langkawi-auto-express-1.glb', data: await app.glb() })); }).catch(() => {});

    /* ---------- start ---------- */
    if (kept && kept.S) { const k = kept.S; app.setPlace(k.place, k.side); app.setTime(k.time); app.setRamp('bow', k.bow); app.setRamp('stern', k.stern); app.setCap(k.cap); app.setCars(k.cars); app.setCut(k.cut, k.at); if (k.apart) app.setApart(k.apart); app.setDims(k.dims); showMarks.checked = kept.marks; app.view(kept.cam); view = kept.view; part = kept.part; tab(kept.tab || 'kawal'); if (kept.full) full(true); if (k.walk) app.enter(k.walk); }
    window.claude?.hot?.snapshot?.(() => ({ S: { ...S }, marks: showMarks.checked, cam: app.view(), view, part, tab: TABS.find(t => !$(t).hidden), full: document.body.classList.contains('full') }));
    const route = () => { const h = location.hash.slice(1), p = PARTS.find(q => q.id === h); if (p) openPart(p, true); else if (TABS.includes(h)) tab(h); }; addEventListener('hashchange', route); if (location.hash) route();
    sync(); const l = $('load'); l.classList.add('done'); setTimeout(() => l.remove(), app.calm ? 0 : 600); window.READY = true;
  };
  if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
}
