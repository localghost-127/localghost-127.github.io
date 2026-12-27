(async () => {
  'use strict';
  const $ = id => document.getElementById(id), cv = $('map'), ctx = cv.getContext('2d'), say = $('say');
  const fmt = v => Math.round(v).toLocaleString('en-GB'), round = v => v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 1000) * 1000, about = v => fmt(round(v));
  const TOWNS = [['Karachi', 24.86, 67.01], ['Hyderabad', 25.396, 68.377], ['Sukkur', 27.705, 68.857], ['Larkana', 27.559, 68.212], ['Dadu', 26.73, 67.775], ['Mithi', 24.74, 69.8],
    ['Thatta', 24.747, 67.923], ['Nawabshah', 26.244, 68.41], ['Mirpur Khas', 25.527, 69.011], ['Umerkot', 25.361, 69.736], ['Badin', 24.656, 68.837], ['Jacobabad', 28.281, 68.438]];
  const FIND = [['Edge of the Thar', 25.02, 70.53], ['Indus delta', 24.1, 67.72], ['Central Karachi', 24.88, 67.05]];
  /* sites 1574, 1774, 1007, 1855 and 884 in the how-far-is-help repo */
  const BEST = [[25.0183, 70.5258], [24.545, 70.7392], [27.1167, 68.9425], [24.225, 68.0217], [27.6367, 67.5358]];
  const MAX = 5, WAVE = 2000, ROUTE = 1300, GROUND = '#12181b', still = matchMedia('(prefers-reduced-motion: reduce)');
  let meta, base, quiet, districts, far, people, ready = false, mode = 'find', view = { x: 0, y: 0, k: 1 }, fitK = 1, W = 0, H = 0, id = 0, busy = false;
  let found = null, sites = [], pending = -1, drag = null, hover = -1, showBest = false, friend = 0, live = null, cross = null, fly = null, saved = 0;
  try { saved = +localStorage.getItem('hospital-best') || 0; } catch (e) { /* private window */ }
  const worker = new Worker('worker.js?v=2');

  /* ---------- text ---------- */
  function row(t, c) { const p = document.createElement('p'); p.textContent = t; if (c) p.className = c; return p; }
  function text(...rows) { live = null; say.replaceChildren(...rows.map(r => r instanceof Node ? r : row(...r))); }
  /* a number that counts up on screen, but is read out once, finished */
  function counter(final) {
    const p = document.createElement('p'), a = document.createElement('span'), b = document.createElement('span');
    p.className = 'big'; a.setAttribute('aria-hidden', 'true'); b.className = 'heard'; b.textContent = final; p.append(a, b); return [p, a];
  }
  const toCell = (lat, lon) => Math.floor((meta.north - lat) / meta.res) * meta.cols + Math.floor((lon - meta.west) / meta.res);
  const xy = c => [(c % meta.cols + 0.5) * view.k + view.x, (Math.floor(c / meta.cols) + 0.5) * view.k + view.y];
  const cellAt = (x, y) => { const c = Math.floor((x - view.x) / view.k), r = Math.floor((y - view.y) / view.k); return c >= 0 && r >= 0 && c < meta.cols && r < meta.rows ? r * meta.cols + c : 0; };
  function districtOf(c) {
    const cc = Math.ceil(meta.cols / 8), d = districts[(Math.floor(c / meta.cols) >> 3) * cc + ((c % meta.cols) >> 3)];
    return d ? meta.names[d - 1] : '';
  }
  function hours(m) { m = Math.max(1, Math.round(m)); if (m < 60) return m + (m === 1 ? ' minute' : ' minutes'); const h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + r + ' min' : ''); }

  /* ---------- view ---------- */
  function fit() {
    const r = cv.getBoundingClientRect(), D = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * D; cv.height = H * D; ctx.setTransform(D, 0, 0, D, 0, 0);
    fitK = Math.min(W / meta.cols, H / meta.rows) * 0.95;
  }
  const home = () => ({ k: fitK, x: (W - meta.cols * fitK) / 2, y: (H - meta.rows * fitK) / 2 });
  function go(to) { fly = still.matches ? null : { a: { ...view }, b: to, t: performance.now() }; if (!fly) view = to; draw(); }
  function zoomed(f, x, y) { const v = fly ? fly.b : view, k = Math.min(1.6, Math.max(fitK * 0.8, v.k * f)); return { k, x: x - (x - v.x) * k / v.k, y: y - (y - v.y) * k / v.k }; }
  function zoom(f, x = W / 2, y = H / 2) { view = zoomed(f, x, y); fly = null; draw(); }
  function frame(list) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const v of list) { const x = v % meta.cols, y = Math.floor(v / meta.cols); a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); }
    const k = Math.min(1.1, Math.max(fitK, Math.min(W / (c - a + 1), H / (d - b + 1)) * 0.55)); go({ k, x: W / 2 - (a + c) / 2 * k, y: H / 2 - (b + d) / 2 * k });
  }

  /* ---------- drawing ---------- */
  function dot(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }
  function ring(x, y, r, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.stroke(); }
  /* the travel-time map in dark greys, so the orange and the reach stand out while building */
  function quieten() {
    const c = document.createElement('canvas'); c.width = base.naturalWidth >> 1; c.height = base.naturalHeight >> 1;
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(base, 0, 0, c.width, c.height);
    const im = g.getImageData(0, 0, c.width, c.height), p = im.data;
    for (let i = 0; i < p.length; i += 4) { const l = (p[i] + p[i + 1] + p[i + 2]) / 765; if (l < 0.1) continue; p[i] = 23 + 34 * l; p[i + 1] = 31 + 42 * l; p[i + 2] = 35 + 46 * l; }
    g.putImageData(im, 0, 0); return c;
  }
  /* how many minutes out from a new hospital the drawing has got to */
  const out = (s, now) => still.matches ? 60 : 60 * Math.min(1, Math.max(0, (now - s.t0) / WAVE));
  function reach(s, m) {
    if (!s.cv) { s.cv = document.createElement('canvas'); s.cv.width = s.area.w; s.cv.height = s.area.h; s.g = s.cv.getContext('2d'); s.im = s.g.createImageData(s.area.w, s.area.h); s.drawn = -1; }
    if (s.drawn !== m) {
      const p = s.im.data, a = s.area.mins;
      for (let i = 0, j = 0; i < a.length; i++, j += 4) {
        const t = a[i] - 1; if (t < 0 || t > m) { p[j + 3] = 0; continue; }
        const edge = m < 60 ? Math.max(0, 1 - (m - t) / 5) : 0;
        p[j] = 56 + 150 * edge; p[j + 1] = 197 + 45 * edge; p[j + 2] = 236 + 15 * edge; p[j + 3] = 190 - 95 * t / 60 + 65 * edge;
      }
      s.g.putImageData(s.im, 0, 0); s.drawn = m;
    }
    const z = s.area.size * view.k; ctx.drawImage(s.cv, s.area.x * view.k + view.x, s.area.y * view.k + view.y, s.area.w * z, s.area.h * z);
  }
  function badge(x, y, label, held) {
    const r = held ? 14 : 11; dot(x, y, r + 2.5, GROUND); dot(x, y, r, '#38c5ec'); ctx.fillStyle = '#0b1417'; ctx.font = '600 13px Plex,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y + 1);
  }
  function words(t, x, y, c, font) { ctx.font = font || '13px Plex,monospace'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = GROUND; ctx.lineWidth = 4; ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y); }

  let queued = false;
  function draw() { if (!queued) { queued = true; requestAnimationFrame(paint); } }
  function paint(now) {
    queued = false; if (!W) return; let more = false; const build = mode === 'build';
    if (fly) {
      const u = Math.min(1, (now - fly.t) / 650), e = 1 - (1 - Math.max(0, u)) ** 3, { a, b } = fly, k = a.k * (b.k / a.k) ** e, ox = W / 2, oy = H / 2;
      const cx = (ox - a.x) / a.k + ((ox - b.x) / b.k - (ox - a.x) / a.k) * e, cy = (oy - a.y) / a.k + ((oy - b.y) / b.k - (oy - a.y) / a.k) * e;
      view = { k, x: ox - cx * k, y: oy - cy * k }; if (u < 1) more = true; else { view = b; fly = null; }
    }
    ctx.fillStyle = GROUND; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingEnabled = view.k < 0.5;
    if (build && !quiet) quiet = quieten();
    ctx.drawImage(build ? quiet : base, view.x, view.y, meta.cols * view.k, meta.rows * view.k);

    if (build && far) {
      ctx.imageSmoothingEnabled = true; const got = new Set();
      sites.forEach((s, n) => {
        if (drag && drag.on && drag.n === n || pending === n) return; const m = out(s, now); if (m < 60) more = true;
        reach(s, m); for (let i = 0; i < s.hit.length; i++) if (s.mins[i] <= m) got.add(s.hit[i]);
      });
      const big = Math.max(1, Math.sqrt(view.k / fitK) * 0.7);
      for (let i = 0; i < far.length; i++) { const [x, y] = xy(far[i]); if (x < 0 || y < 0 || x > W || y > H) continue; dot(x, y, Math.min(5, 0.8 + Math.sqrt(people[i]) * 0.13 * big), got.has(i) ? '#fff' : '#f0a63a'); }
      let sum = 0; got.forEach(i => { sum += people[i]; }); if (live) live(sum, more, now);
    }
    if (view.k > fitK * 2.2) for (const h of meta.hospitals) { const [x, y] = xy(h[0]); if (x > -5 && y > -5 && x < W + 5 && y < H + 5) { dot(x, y, 4, GROUND); dot(x, y, 2.6, build ? '#93a0a3' : '#fff'); } }
    ctx.textAlign = 'left';
    TOWNS.forEach(([t, a, b], i) => { if (W < 500 && i > 5 && view.k < fitK * 2) return; const [x, y] = xy(toCell(a, b)), c = build ? '#aab5b7' : '#fff'; dot(x, y, 3.4, GROUND); dot(x, y, 2, c); words(t, x + 8, y, c); });
    if (build) {
      if (showBest) BEST.forEach(([a, b], i) => { const [x, y] = xy(toCell(a, b)); ring(x, y, 17, GROUND, 6); ring(x, y, 17, '#fff', 2.5); });
      sites.forEach((s, i) => {
        const held = drag && drag.on && drag.n === i, [x, y] = held ? drag.at : xy(s.start); badge(x, y, i + 1, held || hover === i);
        const age = now - s.t0; if (!held && !still.matches && s.gain > 0 && age < WAVE + 1200) { more = true; ctx.globalAlpha = Math.min(1, (WAVE + 1200 - age) / 500); ctx.textAlign = 'center'; words('+' + about(s.gain), x, y - 27, '#fff', '600 16px Plex,monospace'); ctx.globalAlpha = 1; }
      });
    } else if (found) {
      const [sx, sy] = xy(found.start);
      if (found.path) {
        const p = still.matches ? 1 : Math.min(1, Math.max(0, (now - found.t0) / ROUTE)), L = found.path, stop = L.length * (1 - p); let px = 1e9, py = 1e9;
        for (let i = L.length - 1; i >= stop; i--) { const [x, y] = xy(L[i]); if (Math.hypot(x - px, y - py) < 7) continue; px = x; py = y; dot(x, y, 4.2, GROUND); dot(x, y, 2.7, '#ffb84d'); }
        if (p < 1) { more = true; if (px < 1e9) { dot(px, py, 7, GROUND); dot(px, py, 5, '#fff'); } }
        const [ex, ey] = xy(found.end); dot(ex, ey, 11, GROUND); dot(ex, ey, 9, '#fff'); ctx.fillStyle = '#c62f2f'; ctx.fillRect(ex - 1.8, ey - 5.5, 3.6, 11); ctx.fillRect(ex - 5.5, ey - 1.8, 11, 3.6);
        if (live) live(found.minutes * p);
      }
      dot(sx, sy, 8, GROUND); dot(sx, sy, 6, '#ffb84d');
    }
    if (cross) { const [x, y] = cross; ring(x, y, 12, GROUND, 5); ring(x, y, 12, '#fff', 2); dot(x, y, 2, '#fff'); }
    if (more) draw();
  }

  /* ---------- building ---------- */
  function tally() { const s = new Set(); let t = 0; for (const v of sites) { v.gain = 0; for (const i of v.hit) if (!s.has(i)) { s.add(i); v.gain += people[i]; } t += v.gain; } return t; }
  function bar(t) {
    const goal = meta.best[MAX - 1], end = Math.max(goal, friend, t) * 1.06, box = document.createElement('div'), fill = document.createElement('i'); box.className = 'score'; box.setAttribute('aria-hidden', 'true');
    fill.style.width = 100 * t / end + '%'; box.append(fill);
    for (const [v, n] of friend ? [[friend, 'friend']] : [[goal, 'my five']]) { const m = document.createElement('b'); m.style.left = 100 * v / end + '%'; const l = document.createElement('span'); l.textContent = n; m.append(l); box.append(m); }
    return [box, v => { fill.style.width = 100 * v / end + '%'; }];
  }
  function slots() {
    const ol = document.createElement('ol'); ol.className = 'slots';
    for (let i = 0; i < MAX; i++) { const s = sites[i], li = document.createElement('li'); if (s) { const a = document.createElement('span'), b = document.createElement('b'); a.textContent = districtOf(s.start); b.textContent = s.gain ? '+' + about(s.gain) : 'nobody new'; li.append(a, b); } else li.className = 'empty'; ol.append(li); }
    return ol;
  }
  function verdict(t) {
    if (showBest) return 'The white rings are my five.';
    const k = sites.length, best = meta.best[k - 1], gap = t - best, pct = Math.min(99, Math.round(100 * t / best));
    if (friend && k === MAX) return Math.abs(t - friend) < 1 ? 'A dead heat with your friend.' : t > friend ? `You beat your friend by ${about(t - friend)} people.` : `Your friend is still ahead by ${about(friend - t)}. Drag a hospital to move it.`;
    if (k < MAX) return t ? `The best ${k === 1 ? 'spot I found reaches' : k + ' spots I found reach'} ${about(best)}. ${MAX - k} left to build.` : 'Everyone near there already has a hospital within an hour. Drag it towards the orange.';
    return gap > 500 ? 'You beat my best five.' : gap > -500 ? 'That matches my best five.' : pct >= 90 ? `${pct}% of my best five. So close: drag one to improve it.` : `${pct}% of my best five. Drag any hospital to move it.`;
  }
  function buildText(note) {
    live = null; const k = sites.length;
    if (!k) {
      const rows = [['Each orange dot is a place where people live more than an hour from a hospital. 915,000 people altogether.'],
        [friend ? `Your friend reached ${about(friend)} of them with five new hospitals. Tap the map to beat that.` : 'Tap the map to build five hospitals and reach as many of them as you can.', 'dim']];
      if (saved) rows.push([`Your best so far: ${about(saved)}.`, 'dim']); if (note) rows.push([note, 'note']); return text(...rows);
    }
    const t = tally(), [big, num] = counter(about(t)), [box, set] = bar(t), v = row('', 'dim'), done = () => {
      v.removeAttribute('aria-hidden'); v.textContent = note || verdict(t); v.className = note ? 'note' : k === MAX ? 'verdict' : 'dim';
      if (k === MAX && t > saved) { saved = t; try { localStorage.setItem('hospital-best', String(t)); } catch (e) { /* private window */ } }
    };
    text(big, [`more people within an hour of a hospital`], box, v, slots()); v.setAttribute('aria-hidden', 'true');
    let over = false;
    live = (sum, moving, now) => {
      num.textContent = about(moving ? sum : t); set(moving ? sum : t);
      const m = Math.min(60, ...sites.map(s => out(s, now)));
      if (m < 60) v.textContent = `${Math.round(m)} minutes out by road…`; else if (!over) { over = true; done(); }
    };
    draw();
  }
  async function challenge(b) {
    const t = tally(), url = location.origin + location.pathname + '#beat=' + sites.map(s => s.start.toString(36)).join('-'), msg = `I got ${about(t)} more people in Sindh within an hour of a hospital by building five new ones. Beat that:`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: msg, url }); } catch (e) { /* closed the sheet */ } return; }
    try { await navigator.clipboard.writeText(msg + ' ' + url); b.textContent = 'Copied, now send it'; } catch (e) { prompt('Copy this link:', url); }
  }
  let retry = 0; // some far places have no road out at all, so try another
  function surprise() {
    let t = 0, i = 0; for (const p of people) t += p; let r = Math.random() * t; while (i < people.length - 1 && (r -= people[i]) > 0) i++; ask(far[i]);
  }
  const toTop = () => scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' });
  function buttons() {
    const list = [];
    if (mode === 'find') { list.push(['Somewhere far away', () => { toTop(); retry = 8; surprise(); }]); FIND.forEach(([t, a, b]) => list.push([t, () => { toTop(); ask(toCell(a, b)); }])); }
    else if (sites.length) {
      if (sites.length === MAX) list.push(['Challenge a friend', challenge, 'main'], [showBest ? 'Hide my best five' : 'Show my best five', () => { showBest = !showBest; if (showBest) { toTop(); go(home()); } buildText(); buttons(); draw(); }]);
      list.push(['Undo', () => { id++; pending = -1; sites.pop(); showBest = false; buildText(); buttons(); draw(); }], ['Start again', () => { id++; pending = -1; sites = []; showBest = false; toTop(); buildText(); buttons(); go(home()); }]);
    }
    $('try').replaceChildren(...list.map(([t, f, c]) => { const b = document.createElement('button'); b.textContent = t; if (c) b.className = c; b.onclick = () => f(b); return b; }));
  }

  /* ---------- asking the worker ---------- */
  function ask(cell, slot = -1) {
    if (!ready || busy) return; const build = mode === 'build';
    if (!districtOf(cell)) { const m = 'That’s outside Sindh. Try inside the shaded area.'; return build ? buildText(m) : text([m]); }
    if (build && slot < 0 && sites.length === MAX) return buildText('That’s all five. Drag one to move it, or undo.');
    busy = true; cv.style.cursor = 'progress'; if (build) pending = slot; else text(['Finding the quickest way…', 'dim']);
    worker.postMessage({ type: build ? 'build' : 'nearest', id: ++id, cell });
  }
  worker.onmessage = e => {
    const r = e.data;
    if (r.type === 'failed') return text(['The map didn’t load. Check your connection and refresh the page.']);
    if (r.type === 'ready') { far = r.far; people = r.people; ready = true; intro(); readHash(); draw(); return; }
    if (r.type === 'score') { friend = r.total; if (mode === 'build') buildText(); return; }
    busy = false; cv.style.cursor = '';
    if (r.id !== id || (r.type === 'nearest') !== (mode === 'find')) return;
    const slot = pending; pending = -1; const wet = 'That’s water. Try somewhere on land.';
    if (r.water) { draw(); return mode === 'find' ? text([wet]) : buildText(wet); }
    if (r.type === 'nearest') {
      found = r; r.t0 = performance.now();
      if (r.none && retry-- > 0) { found = null; return surprise(); } retry = 0;
      if (r.none) { text(['No way through from here. Water or the border blocks every route on my map.']); return draw(); }
      const h = meta.hospitals.find(v => v[0] === r.end), [big, num] = counter(hours(r.minutes));
      text(big, [h[2] ? `to a hospital in ${h[1]}. It isn’t on the free map, so I placed it in the town and its exact spot is a guess.` : h[1] ? `to ${h[1]}.` : 'to a hospital with no name on the map.'],
        [`${districtOf(r.start)} district. ${r.foot >= 1 ? `About ${hours(r.foot)} of it is walking to and from the road.` : 'It’s by road the whole way.'}`, 'dim']);
      live = m => { num.textContent = hours(m); }; frame(r.path);
    } else {
      showBest = false; r.t0 = performance.now(); if (slot >= 0 && slot < sites.length) sites[slot] = r; else sites.push(r);
      buildText(); buttons();
    }
    draw();
  };
  function intro() { if (mode === 'find') text(['Tap anywhere in Sindh to see the quickest way to a hospital.'], ['Lighter means closer. Or try one of these:', 'dim']); else buildText(); buttons(); }
  function setMode(m) {
    mode = m; id++; pending = -1; found = null; drag = null; hover = -1; document.querySelector('.key').hidden = m === 'build'; document.body.classList.toggle('building', m === 'build');
    $('title').textContent = m === 'build' ? 'Where would you build five hospitals?' : 'How far is the nearest hospital?';
    $('m-find').setAttribute('aria-pressed', m === 'find'); $('m-build').setAttribute('aria-pressed', m === 'build'); if (ready) { intro(); go(home()); }
  }
  $('m-find').onclick = () => setMode('find'); $('m-build').onclick = () => setMode('build');
  $('in').onclick = () => go(zoomed(1.7, W / 2, H / 2)); $('out').onclick = () => go(zoomed(1 / 1.7, W / 2, H / 2)); $('home').onclick = () => go(home());

  /* #build opens the game; #beat=… is a friend's five hospitals, scored here rather than trusted */
  function readHash() {
    const m = /^#beat=([0-9a-z]+(?:-[0-9a-z]+){0,4})$/.exec(location.hash); if (!m) return;
    const cells = m[1].split('-').map(v => parseInt(v, 36)).filter(c => c > 0 && c < meta.rows * meta.cols && districtOf(c)); if (cells.length) worker.postMessage({ type: 'score', cells });
  }
  if (/^#(build|beat=)/.test(location.hash)) setMode('build');
  addEventListener('hashchange', () => { if (/^#(build|beat=)/.test(location.hash)) { setMode('build'); if (ready) readHash(); } });

  /* ---------- fingers, mouse, keys ---------- */
  const P = new Map(); let moved = 0, spread = 0;
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const over = (x, y, d) => { if (mode !== 'build') return -1; let b = -1; sites.forEach((s, i) => { const [a, c] = xy(s.start), q = Math.hypot(a - x, c - y); if (q < d) { d = q; b = i; } }); return b; };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); cross = null; if (fly) { view = fly.b; fly = null; } P.set(e.pointerId, at(e)); spread = 0;
    if (P.size === 1) { moved = 0; const n = busy ? -1 : over(...at(e), e.pointerType === 'mouse' ? 15 : 24); drag = n < 0 ? null : { n, at: at(e), on: false }; } else { moved = 99; drag = null; draw(); }
  });
  cv.addEventListener('pointermove', e => {
    if (!meta) return; const q = at(e), p = P.get(e.pointerId);
    if (!p) { const h = over(...q, 15); if (h !== hover) { hover = h; cv.style.cursor = h < 0 ? '' : 'grab'; draw(); } return; }
    if (P.size === 1) {
      moved += Math.hypot(q[0] - p[0], q[1] - p[1]); P.set(e.pointerId, q); if (moved <= 6) return;
      if (drag) { drag.on = true; drag.at = q; cv.style.cursor = 'grabbing'; } else { view.x += q[0] - p[0]; view.y += q[1] - p[1]; } draw();
    } else { P.set(e.pointerId, q); const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) zoom(d / spread, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); spread = d; }
  });
  const up = e => {
    const ok = P.size === 1 && e.type === 'pointerup' && meta, [x, y] = at(e), d = drag; drag = null; P.delete(e.pointerId); spread = 0; cv.style.cursor = '';
    if (ok && d && d.on) ask(cellAt(x, y), d.n); else if (ok && moved <= 6) { if (d) buildText('Drag it to move it.'); else ask(cellAt(x, y)); } draw();
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (meta) zoom(Math.exp(-e.deltaY * 0.0015), ...at(e)); }, { passive: false });
  cv.addEventListener('keydown', e => {
    if (!meta) return; const s = e.shiftKey ? 40 : 10, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (d) { cross = cross || [W / 2, H / 2]; cross = [Math.min(W, Math.max(0, cross[0] + d[0])), Math.min(H, Math.max(0, cross[1] + d[1]))]; }
    else if ((e.key === 'Enter' || e.key === ' ') && cross) ask(cellAt(...cross)); else if (e.key === '+' || e.key === '=') zoom(1.4, ...(cross || [])); else if (e.key === '-') zoom(1 / 1.4, ...(cross || [])); else return;
    e.preventDefault(); draw();
  });
  cv.addEventListener('blur', () => { if (cross) { cross = null; draw(); } });

  try {
    meta = await (await fetch('data/meta.json')).json();
    base = new Image(); base.src = 'data/base.png'; await base.decode();
    districts = new Uint8Array(await new Response((await fetch('data/district.bin')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    fit(); view = home(); draw(); if (ready) readHash();
    new ResizeObserver(() => { const f = fitK, k = view.k; fit(); if (Math.abs(k - f) < 1e-6) { fly = null; view = home(); } draw(); }).observe(cv);
  } catch (e) { text(['The map didn’t load. Check your connection and refresh the page.']); }
})();
