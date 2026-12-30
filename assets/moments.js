/* Below the opening: Sindh's dots become the portrait, three findings to try, and an ending that floods.
   Real data (moments-data.js): the 25 places checked around Islamabad, the 363 lakes tested for a trend,
   and the 95% flood sets next to the UN's map. Made from the public project repositories. */
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, D = window.MOMENTS, GROUND = '#12181b', FLOOD = '#38c5ec', SUN = '#f0a63a', INK = '#d6dddb', TAU = 6.2832;
  const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, $ = (s, r = document) => r.querySelector(s);
  const DPR = () => Math.min(devicePixelRatio || 1, 2);
  function size(cv) { const w = cv.clientWidth, h = cv.clientHeight, d = DPR(); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, w, h]; }
  // draws while it is on screen, and calls first() the first time most of it is
  function live(el, draw, first) {
    let on = false, seen = false, t0 = 0; const loop = t => { if (!on) return; draw((t - t0) / 1000); requestAnimationFrame(loop); };
    new IntersectionObserver(e => { const was = on; on = e[0].isIntersecting; if (on && !was) { if (!t0) t0 = performance.now(); if (still) draw(99); else requestAnimationFrame(loop); } }).observe(el);
    if (first) new IntersectionObserver(e => { if (e[0].isIntersecting && !seen) { seen = true; first(); } }, { threshold: .5 }).observe(el);
    const again = () => draw(still ? 99 : (performance.now() - t0) / 1000); addEventListener('resize', () => { if (on) again(); }); return () => { if (still) again(); };
  }
  const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  // a still layer of dots, drawn once for each size
  function layer(paint) { let c = null, key = ''; return (g, w, h, k = '') => { const now = w + 'x' + h + k; if (key !== now) { key = now; const d = DPR(); c = document.createElement('canvas'); c.width = w * d; c.height = h * d; const q = c.getContext('2d'); q.setTransform(d, 0, 0, d, 0, 0); paint(q, w, h); } g.drawImage(c, 0, 0, w, h); }; }
  const town = (g, name, x, y) => { g.font = '500 12px Plex,monospace'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = GROUND; g.lineJoin = 'round'; g.strokeText(name, x, y); g.fillStyle = '#fff'; g.fillText(name, x, y); };
  const at = (cv, e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  /* ---------- Islamabad: check the 25 places yourself ---------- */
  const city = $('#toy-city'); if (city && D) {
    const cv = $('canvas', city), say = $('.t-say', city), one = $('[data-one]', city), all = $('[data-all]', city), M = D.city, open = []; let last = -1, when = [];
    const place = (w, h) => { const side = w > 440 ? Math.min(150, w * .26) : 0, k = Math.min((w - side - 16) / M.w, (h - 14) / M.h); return [side + (w - side - k * M.w) / 2, (h - k * M.h) / 2, k, side]; };
    const base = layer((g, w, h) => { const [X, Y, k] = place(w, h); for (let i = 0; i < M.g.length; i++) { const v = M.g[i]; if (v === '0') continue; g.fillStyle = v === '2' ? 'rgba(56,197,236,.62)' : 'rgba(150,164,168,.42)'; dot(g, X + (i % M.w + .5) * k, Y + ((i / M.w | 0) + .5) * k, k * .42); } });
    const spot = (i, w, h) => { const [X, Y, k] = place(w, h), p = M.pins[i]; return [X + p[0] * M.w * k, Y + p[1] * M.h * k]; };
    const mark = (g, x, y, kind, r, a) => { g.globalAlpha = a; g.lineWidth = 2; if (kind === 1) { g.fillStyle = SUN; dot(g, x, y, r); g.strokeStyle = GROUND; g.stroke(); } else { g.fillStyle = GROUND; dot(g, x, y, r); g.strokeStyle = kind ? '#93a0a3' : '#fff'; g.stroke(); if (!kind) { g.beginPath(); const q = r * .42; g.moveTo(x - q, y - q); g.lineTo(x + q, y + q); g.moveTo(x + q, y - q); g.lineTo(x - q, y + q); g.stroke(); } } g.globalAlpha = 1; };
    const draw = t => {
      const [g, w, h] = size(cv); g.clearRect(0, 0, w, h); base(g, w, h); M.towns.forEach(q => { const [X, Y, k] = place(w, h); town(g, q[0], X + q[1] * M.w * k, Y + q[2] * M.h * k - (/Mur|Guj/.test(q[0]) ? 17 : 0)); }); const side = place(w, h)[3];
      M.pins.forEach((p, i) => { const [x, y] = spot(i, w, h); if (open.includes(i)) { const u = still ? 1 : ss(0, .35, t - when[i]); mark(g, x, y, p[2], 6.5 * (.6 + .4 * u) + (i === last ? 1.5 : 0), 1); if (i === last && !still && t - when[i] < 1) { g.strokeStyle = `rgba(255,255,255,${1 - (t - when[i])})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 8 + (t - when[i]) * 26, 0, TAU); g.stroke(); } } else { const b = still ? .5 : .5 + .5 * Math.sin(t * 2.4 + i); g.fillStyle = GROUND; dot(g, x, y, 6.5); g.fillStyle = FLOOD; dot(g, x, y, 4.2 + b); } });
      // the tally: one mark for each place, in the order they were checked
      if (side) { const q = Math.min(24, (side - 12) / 5); for (let n = 0; n < 25; n++) { const x = 22 + n % 5 * q, y = h / 2 - q * 2 + (n / 5 | 0) * q; if (n < open.length) mark(g, x, y, M.pins[open[n]][2], 6.5, 1); else { g.fillStyle = 'rgba(56,197,236,.35)'; dot(g, x, y, 3); } } }
    };
    let clock = 0; const redraw = live(city, t => { clock = t; draw(t); });
    const count = () => open.filter(i => M.pins[i][2] === 1).length;
    const tell = () => { const n = open.length; if (n === 25) { say.innerHTML = '<b>Only 5 of 25 had really gone from open land to settled.</b> 15 were still fields, trees or open ground, and 5 were already built or laid out in 2017.'; } else { const p = M.pins[last], c = s => s.charAt(0).toUpperCase() + s.slice(1); say.innerHTML = `<b>${p[2] === 1 ? 'This one really changed.' : p[2] ? 'Already built or laid out in 2017.' : 'Still open land.'}</b> ${p[2] ? `2017: ${p[3]}. 2021: ${p[4]}.` : `${c(p[3])} in 2017. In 2021: ${p[4]}.`} <span>${n} checked, ${count()} really changed.</span>`; } one.hidden = n === 25; all.textContent = n === 25 ? 'Start again' : 'Check all 25'; redraw(); };
    const check = i => { if (i < 0 || open.includes(i)) return; open.push(i); when[i] = clock; last = i; tell(); };
    one.onclick = () => { const left = M.pins.map((_, i) => i).filter(i => !open.includes(i)); check(left[Math.random() * left.length | 0]); };
    let timer = 0; all.onclick = () => { clearInterval(timer); if (open.length === 25) { open.length = 0; last = -1; say.textContent = 'The satellite map says all 25 of these places were newly built on. Tap one to see what dated photos show.'; one.hidden = false; all.textContent = 'Check all 25'; redraw(); return; } const go = () => { const i = M.pins.findIndex((_, i) => !open.includes(i)); if (i < 0) { clearInterval(timer); return; } check(i); }; if (still) while (open.length < 25) go(); else timer = setInterval(go, 90); };
    cv.onclick = e => { const [x, y] = at(cv, e), w = cv.clientWidth, h = cv.clientHeight; let b = -1, d = 34; M.pins.forEach((_, i) => { if (open.includes(i)) return; const [a, c] = spot(i, w, h), q = Math.hypot(a - x, c - y); if (q < d) { d = q; b = i; } }); check(b); };
  }

  /* ---------- lakes: from noise to the few that hold up ---------- */
  const lakes = $('#toy-lakes'); if (lakes && D) {
    const cv = $('canvas', lakes), say = $('.t-say', lakes), tabs = [...lakes.querySelectorAll('[data-step]')], M = D.lakes, big = Math.sqrt(Math.max(...M.l.map(l => Math.max(...l.slice(3))))); let step = 0, now = -9, clock = 0;
    const SAY = ['Each dot is one of 363 lakes, sized by its area each summer. <b>Plenty of them seem to grow or shrink.</b>', '<b>At first, 41 look like they’re growing and 12 shrinking.</b> But with 363 lakes, about 18 would look that way by luck.', '<b>After correcting for luck, 7 grow and 1 shrinks.</b> 4 of these 8 are within 2 km of a glacier.'];
    const place = (w, h) => { const k = Math.min(w / M.w, h / M.h); return [(w - k * M.w) / 2, (h - k * M.h) / 2, k]; };
    const base = layer((g, w, h) => { const [X, Y, k] = place(w, h); for (let i = 0; i < M.ice.length; i++) { const v = +M.ice[i]; g.fillStyle = v ? `rgba(200,212,214,${.07 + v * .028})` : 'rgba(147,160,163,.10)'; dot(g, X + (i % M.w + .5) * k, Y + ((i / M.w | 0) + .5) * k, k * (v ? .34 : .16)); } });
    const draw = t => {
      clock = t; const [g, w, h] = size(cv), [X, Y, k] = place(w, h); g.clearRect(0, 0, w, h); base(g, w, h); const y7 = still ? 6 : Math.min(6, t * .8 % 8.2), a = Math.floor(y7), f = y7 - a, u = still ? 1 : ss(0, .7, t - now), unit = Math.max(w, 420) / 620;
      for (const pass of [0, 1]) for (const l of M.l) {
        const keep = step === 0 || (step === 1 ? l[2] !== 0 : Math.abs(l[2]) === 2), hot = step === 0 ? false : keep; if (hot !== !!pass) continue;
        const m = l[3 + a] + (l[3 + Math.min(6, a + 1)] - l[3 + a]) * f, r = (1.5 + Math.sqrt(m) / big * 13) * unit, x = X + l[0] * M.w * k, y = Y + l[1] * M.h * k;
        g.globalAlpha = keep ? .85 : .85 - .70 * u; g.fillStyle = hot ? (l[2] > 0 ? FLOOD : SUN) : keep ? 'rgb(120,190,208)' : 'rgb(147,160,163)'; dot(g, x, y, hot ? r + 1.6 * u : r); if (hot && step === 2) { g.globalAlpha = .5 * u; g.strokeStyle = g.fillStyle; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r + 6 + (still ? 0 : 1.5 * Math.sin(t * 2.2)), 0, TAU); g.stroke(); }
      }
      g.globalAlpha = 1; M.towns.forEach(q => { if (q[1] > 0) town(g, q[0], X + q[1] * M.w * k, Y + q[2] * M.h * k); });
      const text = 'summer ' + (2019 + Math.round(y7)); g.font = '500 14px Plex,monospace'; g.textAlign = 'left'; const tw = g.measureText(text).width; g.fillStyle = 'rgba(18,24,27,.88)'; g.fillRect(10, h - 38, tw + 20, 28); g.fillStyle = '#fff'; g.fillText(text, 20, h - 23);
    };
    const redraw = live(lakes, draw); tabs.forEach((b, i) => { b.onclick = () => { step = i; now = clock; say.innerHTML = SAY[i]; tabs.forEach((q, j) => q.setAttribute('aria-pressed', j === i)); redraw(); }; });
  }

  /* ---------- the flood map that is sometimes unsure ---------- */
  const doubt = $('#toy-doubt'); if (doubt && D) {
    const cv = $('canvas', doubt), say = $('.t-say', doubt), yes = $('[data-yes]', doubt), no = $('[data-no]', doubt), nxt = $('[data-next]', doubt), M = D.doubt; let round = [], n = 0, got = 0, shown = false, state = 'ask', since = 0, clock = 0;
    const deal = () => { const all = M.spots.filter(s => s[0] > .14 && s[0] < .86), good = all.filter(s => (s[2] === 1) === (s[3] === 1)), bad = all.filter(s => (s[2] === 1) !== (s[3] === 1)), take = (L, k) => { L = L.slice(); const o = []; while (o.length < k) o.push(L.splice(Math.random() * L.length | 0, 1)[0]); return o; }; round = [...take(good, 2), ...take(bad, 2)].map(s => [Math.random(), s]).sort((a, b) => a[0] - b[0]).map(q => q[1]); if (round[0] === round[1]) deal(); };
    const place = (w, h) => { const k = Math.max(w / M.w, h / M.h); return [(w - k * M.w) / 2, (h - k * M.h) / 2, k]; };
    const paint = orange => layer((g, w, h) => { const [X, Y, k] = place(w, h); for (let i = 0; i < M.g.length; i++) { const v = +M.g[i]; g.fillStyle = v === 1 ? 'rgb(44,150,182)' : v === 3 ? (orange ? SUN : 'rgb(74,108,120)') : v === 4 ? 'rgb(30,74,120)' : 'rgb(62,72,76)'; dot(g, X + (i % M.w + .5) * k, Y + ((i / M.w | 0) + .5) * k, k * (v === 3 && orange ? .46 : v === 1 ? .43 : .32)); } });
    const plain = paint(false), full = paint(true);
    const draw = t => {
      clock = t; const [g, w, h] = size(cv), [X, Y, k] = place(w, h); g.clearRect(0, 0, w, h); plain(g, w, h); if (shown) { g.globalAlpha = still ? 1 : ss(0, 1.2, t - since); full(g, w, h); g.globalAlpha = 1; }
      round.slice(0, n + 1).forEach((s, i) => { if (state === 'end' ? false : i !== n) return; const x = X + s[0] * M.w * k, y = Y + s[1] * M.h * k, b = still ? 0 : Math.sin(t * 3) * 1.5; g.lineWidth = 6; g.strokeStyle = GROUND; g.beginPath(); g.arc(x, y, 13 + b, 0, TAU); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); });
      if (state === 'end') round.forEach(s => { const x = X + s[0] * M.w * k, y = Y + s[1] * M.h * k, ok = (s[2] === 1) === (s[3] === 1); g.fillStyle = ok ? '#fff' : GROUND; dot(g, x, y, 8); g.lineWidth = 2.5; g.strokeStyle = ok ? GROUND : '#fff'; g.stroke(); if (!ok) { g.beginPath(); g.moveTo(x - 3.5, y - 3.5); g.lineTo(x + 3.5, y + 3.5); g.moveTo(x + 3.5, y - 3.5); g.lineTo(x - 3.5, y + 3.5); g.stroke(); } });
    };
    const redraw = live(doubt, draw), show = (a, b) => { yes.hidden = no.hidden = !a; nxt.hidden = a; if (b) nxt.textContent = b; };
    const ask = () => { state = 'ask'; say.innerHTML = `<b>The map is sure this spot is ${round[n][2] === 1 ? 'under water' : 'dry'}.</b> Do you believe it? <span>${n + 1} of 4</span>`; show(true); redraw(); };
    const answer = trust => { const s = round[n], right = (s[2] === 1) === (s[3] === 1), hit = trust === right; if (hit) got++; state = 'told'; say.innerHTML = `<b>${hit ? 'Good call.' : right ? 'It was right this time.' : 'It fooled you.'}</b> The UN’s map from 31 August has it ${s[3] ? 'under water' : 'dry'}${right ? ' too' : ', so mine was probably wrong'}.`; show(false, n < 3 ? 'Next spot' : 'Show where it’s unsure'); nxt.focus({ preventScroll: true }); redraw(); };
    yes.onclick = () => answer(true); no.onclick = () => answer(false);
    nxt.onclick = () => { if (state === 'end') { n = got = 0; shown = false; deal(); ask(); return; } if (n < 3) { n++; ask(); return; } state = 'end'; shown = true; since = clock; say.innerHTML = `<b>You called ${got} of 4.</b> Orange is where the map admits it isn’t sure. It was still sure about the two that don’t match the UN’s map, so doubt helps, but it doesn’t catch everything.`; show(false, 'Play again'); redraw(); };
    deal(); ask();
  }

  /* ---------- proofs: which line is wrong? ---------- */
  const proof = $('#toy-proof'); if (proof) {
    const say = $('.t-say', proof), lines = [...proof.querySelectorAll('.p-line')], back = $('[data-again]', proof), bad = 3, first = say.textContent;
    const reset = () => { lines.forEach(l => { l.disabled = false; l.className = 'p-line'; }); say.textContent = first; back.hidden = true; };
    lines.forEach((l, i) => { l.onclick = () => { lines.forEach(q => { q.disabled = true; }); l.classList.add('mine'); say.textContent = 'Checking line by line…'; const go = k => { lines[k].classList.add(k === bad ? 'bad' : 'ok'); if (k < bad) { setTimeout(go, still ? 0 : 520, k + 1); return; } say.innerHTML = `<b>${i === bad ? 'You found it.' : 'It was the last one.'}</b> Shuffling doesn’t change my examples, but they still aren’t independent. I had mixed those up, and fixed the notes.`; back.hidden = false; }; setTimeout(go, still ? 0 : 380, 0); }; });
    back.onclick = () => { reset(); lines[0].focus({ preventScroll: true }); };
  }

  /* ---------- Sindh's dots fly over and become the portrait ---------- */
  const orbit = $('#orbit'), face = $('#dots'); if (orbit && face && window.DOTS && !still) {
    const cv = document.createElement('canvas'); cv.className = 'fly'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); const N = DOTS.n, F = []; for (let i = 0; i < DOTS.d.length; i += 3) F.push({ v: DOTS.d[i] / 9, x: (DOTS.d[i + 1] + .5) / N, y: (DOTS.d[i + 2] + .5) / N, r: Math.random(), s: Math.random() * 2 - 1 });
    // left goes to left and top to top, so that the shape flows instead of scattering
    const sorted = (L, x, y) => { L = L.slice().sort((a, b) => a[x] - b[x]); const c = Math.ceil(Math.sqrt(L.length)), o = []; for (let i = 0; i < L.length; i += c) o.push(...L.slice(i, i + c).sort((a, b) => a[y] - b[y])); return o; };
    const faces = sorted(F, 'x', 'y'); let from = null, key = '', on = false, was = -1;
    const map = orbit.querySelector('canvas'), frame = () => {
      requestAnimationFrame(frame); if (document.hidden) return; const o = orbit.getBoundingClientRect(), p = face.getBoundingClientRect(), H = innerHeight;
      const ready = orbit.classList.contains('ready') && !orbit.classList.contains('flat') && window.orbitDots; if (!ready) return;
      const gap = p.top + p.height / 2 - o.bottom, endTop = Math.min(H * .5, H - p.height * .5 - 10) - gap - o.height, q = Math.max(0, Math.min(1, (-o.top - H * .04) / Math.max(1, -endTop - H * .04))); orbit.away = q > .7;
      if (q === was && (q === 0 || q === 1)) return; was = q; map.style.transition = q > 0 ? 'none' : ''; face.style.opacity = q >= .985 ? 1 : 0; map.style.opacity = 1 - ss(.02, .55, q); orbit.style.setProperty('--stay', (1 - ss(.02, .22, q)).toFixed(3));
      if (q <= 0 || q >= 1) { if (on) { on = false; cv.style.display = 'none'; } return; } if (!on) { on = true; cv.style.display = 'block'; }
      const k = o.width + 'x' + o.height; if (key !== k) { key = k; from = sorted(window.orbitDots(F.length), 0, 1); } if (!from.length) return;
      const [g, w, h] = size(cv); g.clearRect(0, 0, w, h); const cell = p.width / N, fade = ss(0, .10, q), T = performance.now() / 1000;
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i], a = from[i % from.length], e = ss(f.r * .30, .66 + f.r * .30, q), arc = Math.sin(e * 3.1416), x0 = o.left + a[0], y0 = o.top + a[1], x1 = p.left + f.x * p.width, y1 = p.top + f.y * p.height;
        const x = x0 + (x1 - x0) * e + arc * (f.s * 46 + Math.sin(T * .8 + f.r * 9) * 7), y = y0 + (y1 - y0) * e + arc * (f.s * -30 + Math.cos(T * .7 + f.r * 7) * 7); if (y < -9 || y > h + 9) continue;
        const r = a[3] * (1 - e) + Math.max(.35, f.v * cell * .56) * e, c = a[2]; g.globalAlpha = fade * (.85 + .15 * e); g.fillStyle = `rgb(${c[0] + (214 - c[0]) * e | 0},${c[1] + (221 - c[1]) * e | 0},${c[2] + (219 - c[2]) * e | 0})`; dot(g, x, y, r);
      } g.globalAlpha = 1;
    }; requestAnimationFrame(frame);
  }

  /* ---------- the ending rises like water ---------- */
  const end = $('.end'); if (end) {
    const cv = document.createElement('canvas'); cv.className = 'tide'; cv.setAttribute('aria-hidden', 'true'); end.prepend(cv); const c = 9;
    live(cv, t => { const [g, w, h] = size(cv), r = cv.getBoundingClientRect(), up = still ? 1 : ss(innerHeight * 1.02, innerHeight * .45, r.top + h * .4); g.clearRect(0, 0, w, h); g.fillStyle = SUN; for (let y = 0; y * c < h + c; y++) for (let x = 0; x * c < w + c; x++) { const X = x * c, wave = Math.sin(X * .011 + t * .9) * .09 + Math.sin(X * .027 - t * .6) * .05 + Math.sin(X * .005 - t * .35 + y * .2) * .07, v = y * c / h - (1 - up * .92) - wave * (1 - y * c / h) + .02, s = Math.max(0, Math.min(1.5, v * 1.9)); if (s > .06) dot(g, X + (y % 2) * c / 2, y * c, s * c * .5); } });
  }
})();
