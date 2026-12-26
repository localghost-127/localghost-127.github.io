(async () => {
  'use strict';
  const $ = id => document.getElementById(id), cv = $('map'), ctx = cv.getContext('2d'), say = $('say');
  const fmt = v => Math.round(v).toLocaleString('en-GB'), about = v => fmt(v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 1000) * 1000);
  const TOWNS = [['Karachi', 24.86, 67.01], ['Hyderabad', 25.396, 68.377], ['Sukkur', 27.705, 68.857], ['Larkana', 27.559, 68.212], ['Dadu', 26.73, 67.775], ['Mithi', 24.74, 69.8],
    ['Thatta', 24.747, 67.923], ['Nawabshah', 26.244, 68.41], ['Mirpur Khas', 25.527, 69.011], ['Umerkot', 25.361, 69.736], ['Badin', 24.656, 68.837], ['Jacobabad', 28.281, 68.438]];
  const FIND = [['Edge of the Thar', 25.02, 70.53], ['Near Nagarparkar', 24.42, 70.72], ['Indus delta', 24.1, 67.72], ['Central Karachi', 24.88, 67.05]];
  let meta, base, districts, far, people, ready = false, mode = 'find', view = { x: 0, y: 0, k: 1 }, fitK = 1, W = 0, H = 0, id = 0, busy = false;
  let found = null, sites = [], anim = 0;
  const worker = new Worker('worker.js?v=1');

  function text(...rows) { say.replaceChildren(...rows.map(([t, c]) => { const p = document.createElement('p'); p.textContent = t; if (c) p.className = c; return p; })); }
  const toCell = (lat, lon) => Math.floor((meta.north - lat) / meta.res) * meta.cols + Math.floor((lon - meta.west) / meta.res);
  const xy = c => [(c % meta.cols + 0.5) * view.k + view.x, (Math.floor(c / meta.cols) + 0.5) * view.k + view.y];
  function districtOf(c) {
    const cc = Math.ceil(meta.cols / 8), d = districts[(Math.floor(c / meta.cols) >> 3) * cc + ((c % meta.cols) >> 3)];
    return d ? meta.names[d - 1] : '';
  }
  function hours(m) { m = Math.max(1, Math.round(m)); if (m < 60) return m + (m === 1 ? ' minute' : ' minutes'); const h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + r + ' min' : ''); }

  function fit() {
    const r = cv.getBoundingClientRect(), D = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * D; cv.height = H * D; ctx.setTransform(D, 0, 0, D, 0, 0);
    fitK = Math.min(W / meta.cols, H / meta.rows) * 0.96;
  }
  function whole() { view = { k: fitK, x: (W - meta.cols * fitK) / 2, y: (H - meta.rows * fitK) / 2 }; draw(); }
  function zoom(f, x = W / 2, y = H / 2) { const k = Math.min(1.6, Math.max(fitK * 0.8, view.k * f)); view.x = x - (x - view.x) * k / view.k; view.y = y - (y - view.y) * k / view.k; view.k = k; draw(); }
  function dot(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }
  let queued = false;
  function draw() { if (!queued) { queued = true; requestAnimationFrame(paint); } }
  function paint(now) {
    queued = false; ctx.fillStyle = '#12181b'; ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = view.k < 0.5; ctx.globalAlpha = mode === 'build' ? 0.45 : 1;
    ctx.drawImage(base, view.x, view.y, meta.cols * view.k, meta.rows * view.k); ctx.globalAlpha = 1;
    if (view.k > fitK * 2.2) for (const h of meta.hospitals) { const [x, y] = xy(h[0]); if (x > -5 && y > -5 && x < W + 5 && y < H + 5) { dot(x, y, 4, '#12181b'); dot(x, y, 2.6, '#fff'); } }
    if (mode === 'build' && far) {
      const reached = new Set(sites.flatMap(s => s.hit));
      for (let i = 0; i < far.length; i++) { const [x, y] = xy(far[i]); if (x < 0 || y < 0 || x > W || y > H) continue; dot(x, y, Math.min(5, 0.8 + Math.sqrt(people[i]) * 0.13 * Math.max(1, Math.sqrt(view.k / fitK) * 0.7)), reached.has(i) ? '#fff' : '#f0a63a'); }
      sites.forEach((s, i) => { const [x, y] = xy(s.start); dot(x, y, 12, '#12181b'); dot(x, y, 10, '#38c5ec'); ctx.fillStyle = '#0b1417'; ctx.font = '600 13px Plex,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, x, y + 1); });
    }
    ctx.font = '13px Plex,monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    TOWNS.forEach(([t, a, b], i) => { if (W < 500 && i > 5 && view.k < fitK * 2) return; const [x, y] = xy(toCell(a, b)); dot(x, y, 3.4, '#12181b'); dot(x, y, 2, '#fff'); ctx.strokeStyle = '#12181b'; ctx.lineWidth = 4; ctx.strokeText(t, x + 8, y); ctx.fillStyle = '#fff'; ctx.fillText(t, x + 8, y); });
    if (mode === 'find' && found) {
      const [sx, sy] = xy(found.start);
      if (found.path) {
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches, p = still ? 1 : Math.min(1, (now - anim) / 900), L = found.path, stop = L.length * (1 - p); let px = 1e9, py = 1e9;
        for (let i = L.length - 1; i >= stop; i--) { const [x, y] = xy(L[i]); if (Math.hypot(x - px, y - py) < 7) continue; px = x; py = y; dot(x, y, 4.2, '#12181b'); dot(x, y, 2.7, '#ffb84d'); }
        const [ex, ey] = xy(found.end); dot(ex, ey, 9, '#12181b'); dot(ex, ey, 7, '#fff'); ctx.fillStyle = '#c62f2f'; ctx.fillRect(ex - 1.5, ey - 4.5, 3, 9); ctx.fillRect(ex - 4.5, ey - 1.5, 9, 3);
        if (p < 1) draw();
      }
      dot(sx, sy, 8, '#12181b'); dot(sx, sy, 6, '#ffb84d');
    }
  }
  /* bring the whole route into view */
  function frame(cellsList) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const v of cellsList) { const x = v % meta.cols, y = Math.floor(v / meta.cols); a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); }
    const k = Math.min(1.1, Math.max(fitK, Math.min(W / (c - a + 1), H / (d - b + 1)) * 0.55)); view = { k, x: W / 2 - (a + c) / 2 * k, y: H / 2 - (b + d) / 2 * k };
  }
  function total() { const s = new Set(sites.flatMap(v => v.hit)); let t = 0; s.forEach(i => { t += people[i]; }); return t; }
  function buildText(note) {
    const k = sites.length;
    if (!k) return text(['Each orange dot is a place where people live more than an hour from a hospital. 915,000 people altogether.'], ['Tap the map to build up to five hospitals. Can you reach more people than my best five?', 'dim'], ...(note ? [[note, 'dim']] : []));
    const t = total(), best = meta.best[k - 1], rows = [[about(t), 'big'], [`more people within an hour, with ${k} new ${k === 1 ? 'hospital' : 'hospitals'}.`]];
    const mine = k === 1 ? 'spot I found reaches' : k + ' spots I found reach', gap = t - best;
    rows.push([gap > 500 ? `That beats mine: the best ${mine} ${about(best)}.` : gap > -500 ? 'That’s as good as the best I found.' : `The best ${mine} ${about(best)}. You’re at ${Math.min(99, Math.round(100 * t / best))}% of that.`, 'dim']);
    if (note) rows.push([note, 'dim']); text(...rows);
  }
  function buttons() {
    const box = $('try'), list = mode === 'find' ? FIND.map(([t, a, b]) => [t, () => (ask(toCell(a, b), true), scrollTo({ top: 0, behavior: 'smooth' }))]) : sites.length ? [['Undo', () => { sites.pop(); buildText(); buttons(); draw(); }], ['Start again', () => { sites = []; buildText(); buttons(); whole(); }]] : [];
    box.replaceChildren(...list.map(([t, f]) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; return b; }));
  }
  function ask(cell, move) {
    if (!ready || busy) return;
    if (!districtOf(cell)) { const m = 'That’s outside Sindh. Try somewhere inside the coloured area.'; return mode === 'find' ? text([m]) : buildText(m); }
    if (mode === 'build' && sites.length === 5) return buildText('That’s all five. Undo one to try another spot.');
    busy = true; cv.style.cursor = 'progress'; if (mode === 'find') text(['Finding the quickest way…', 'dim']);
    worker.postMessage({ type: mode === 'find' ? 'nearest' : 'build', id: ++id, cell }); ask.move = move;
  }
  worker.onmessage = e => {
    const r = e.data;
    if (r.type === 'failed') return text(['The map didn’t load. Check your connection and refresh the page.']);
    if (r.type === 'ready') { far = r.far; people = r.people; ready = true; intro(); draw(); return; }
    busy = false; cv.style.cursor = '';
    if (r.id !== id || (r.type === 'nearest') !== (mode === 'find')) return;
    if (r.water) return mode === 'find' ? text(['That’s water. Tap somewhere on land.']) : buildText('That’s water. Tap somewhere on land.');
    if (r.type === 'nearest') {
      found = r; anim = performance.now();
      if (r.none) { text(['No way through from here. Water or the border blocks every route on my map.']); return draw(); }
      const h = meta.hospitals.find(v => v[0] === r.end), where = districtOf(r.start);
      text([hours(r.minutes), 'big'],
        [h[2] ? `to a hospital in ${h[1]}. It isn’t on the free map, so I placed it in the town and its exact spot is a guess.` : h[1] ? `to ${h[1]}.` : 'to a hospital with no name on the map.'],
        [`${where} district. ${r.foot >= 1 ? `About ${hours(r.foot)} of it is walking to and from the road.` : 'It’s by road the whole way.'}`, 'dim']);
      if (ask.move || r.path.length > 40) frame(r.path);
    } else { sites.push(r); buildText(r.hit.length ? '' : 'Nobody new: everyone within an hour of this spot already had a hospital that close.'); buttons(); }
    draw();
  };
  function intro() { if (mode === 'find') text(['Tap anywhere in Sindh to see the quickest way to a hospital.'], ['Lighter means closer. Or try one of these:', 'dim']); else buildText(); buttons(); }
  function setMode(m) { mode = m; document.querySelector('.key').hidden = m === 'build'; scrollTo({ top: 0, behavior: 'smooth' }); found = null; id++; $('m-find').setAttribute('aria-pressed', m === 'find'); $('m-build').setAttribute('aria-pressed', m === 'build'); if (ready) { intro(); whole(); } }
  $('m-find').onclick = () => setMode('find'); $('m-build').onclick = () => setMode('build');
  $('in').onclick = () => zoom(1.7); $('out').onclick = () => zoom(1 / 1.7); $('home').onclick = whole;

  if (location.hash === '#build') setMode('build');

  const P = new Map(); let moved = 0, spread = 0;
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, at(e)); if (P.size === 1) moved = 0; else moved = 99; spread = 0; });
  cv.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId) || !meta) return; const q = at(e), p = P.get(e.pointerId);
    if (P.size === 1) { moved += Math.hypot(q[0] - p[0], q[1] - p[1]); if (moved > 6) { view.x += q[0] - p[0]; view.y += q[1] - p[1]; draw(); } P.set(e.pointerId, q); }
    else { P.set(e.pointerId, q); const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) zoom(d / spread, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); spread = d; }
  });
  const up = e => {
    if (P.size === 1 && moved <= 6 && e.type === 'pointerup' && meta) { const [x, y] = at(e), c = Math.floor((x - view.x) / view.k), r = Math.floor((y - view.y) / view.k); ask(c >= 0 && r >= 0 && c < meta.cols && r < meta.rows ? r * meta.cols + c : 0); }
    P.delete(e.pointerId); spread = 0;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (meta) zoom(Math.exp(-e.deltaY * 0.0015), ...at(e)); }, { passive: false });

  try {
    meta = await (await fetch('data/meta.json')).json();
    base = new Image(); base.src = 'data/base.png'; await base.decode();
    districts = new Uint8Array(await new Response((await fetch('data/district.bin')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    fit(); whole(); new ResizeObserver(() => { const f = fitK, k = view.k; fit(); if (Math.abs(k - f) < 1e-6) whole(); else draw(); }).observe(cv);
  } catch (e) { text(['The map didn’t load. Check your connection and refresh the page.']); }
})();
