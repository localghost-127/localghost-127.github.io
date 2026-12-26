(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var INK = [214, 221, 219], FLOOD = [56, 197, 236], GROUND = '#12181b';
  function mix(g, a) { return 'rgba(' + Math.round(INK[0] + (FLOOD[0] - INK[0]) * g) + ',' + Math.round(INK[1] + (FLOOD[1] - INK[1]) * g) + ',' + Math.round(INK[2] + (FLOOD[2] - INK[2]) * g) + ',' + (a == null ? 1 : a) + ')'; }
  function ss(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  function fit(cv) { var r = cv.getBoundingClientRect(); cv.width = Math.max(1, Math.round(r.width * DPR)); cv.height = Math.max(1, Math.round(r.height * DPR)); return r; }
  function whenVisible(el, cb) { if (!hasIO) { cb(true); return; } new IntersectionObserver(function (e) { cb(e[0].isIntersecting); }).observe(el); }

  /* ---------- typed commands: characters land bright, then settle ---------- */
  var cmds = Array.prototype.slice.call(document.querySelectorAll('.cmd'));
  function outputsAfter(cmd) {
    var out = [], el = cmd.nextElementSibling;
    while (el && !el.classList.contains('cmd')) { if (el.classList.contains('reveal')) out.push(el); el = el.nextElementSibling; }
    return out;
  }
  function showAll(cmd) { outputsAfter(cmd).forEach(function (e) { e.classList.add('on'); }); }
  cmds.forEach(function (cmd) { var t = cmd.querySelector('.typed'); if (t) { t.dataset.full = t.textContent; t.textContent = ''; } });
  function run(cmd, instant) {
    var t = cmd.querySelector('.typed');
    if (!t || instant) { if (t) t.textContent = t.dataset.full; showAll(cmd); return; }
    var full = t.dataset.full, i = 0;
    (function step() {
      var s = document.createElement('span'); s.className = 'ch'; s.textContent = full.charAt(i); t.appendChild(s); i++;
      if (i < full.length) setTimeout(step, 24 + Math.random() * 34);
      else setTimeout(function () { showAll(cmd); }, 150);
    })();
  }
  var pending = cmds.slice(), ticking = false;
  function check() {
    ticking = false; var vh = window.innerHeight;
    pending = pending.filter(function (cmd) {
      var r = cmd.getBoundingClientRect();
      if (r.bottom < 0) { run(cmd, true); return false; }
      if (r.top < vh * 0.94) { run(cmd, false); return false; }
      return true;
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(check); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('hashchange', onScroll);
  check();

  /* ---------- ambient radar-noise field ---------- */
  var amb = document.getElementById('ambient');
  if (amb) {
    var actx = amb.getContext('2d'), W = 0, H = 0, grid = [], GAP = 24, last = 0, small = window.innerWidth < 700;
    function buildAmb() {
      var r = fit(amb); W = r.width; H = r.height; grid = []; small = W < 700; GAP = small ? 34 : 24;
      for (var y = GAP / 2; y < H; y += GAP) for (var x = GAP / 2; x < W; x += GAP) grid.push({ x: x, y: y, p: Math.random() * 6.283, q: 0.6 + Math.random() * 0.8 });
    }
    buildAmb(); window.addEventListener('resize', buildAmb);
    function ambFrame(now) {
      requestAnimationFrame(ambFrame);
      if (now - last < (small ? 55 : 33)) return; last = now;
      var t = now / 1000;
      actx.setTransform(DPR, 0, 0, DPR, 0, 0); actx.clearRect(0, 0, W, H);
      for (var i = 0; i < grid.length; i++) {
        var d = grid[i];
        // slow drifting patches of "signal", like speckle in a radar scene
        var patch = 0.5 + 0.5 * Math.sin(d.x * 0.006 + t * 0.21) * Math.sin(d.y * 0.008 - t * 0.17 + d.x * 0.002);
        var f = 0.5 + 0.5 * Math.sin(t * d.q + d.p);
        var a = 0.05 + 0.16 * patch * patch * f;
        var hot = patch > 0.82 && f > 0.93;
        actx.fillStyle = hot ? mix(1, 0.5) : mix(0, a);
        actx.beginPath(); actx.arc(d.x, d.y, hot ? 1.3 : 0.9, 0, 6.2832); actx.fill();
      }
    }
    requestAnimationFrame(ambFrame);
  }

  /* ---------- dot portrait (C5: glowing speckle in the hair, dots stay put) ---------- */
  var cv = document.getElementById('dots');
  if (cv && window.DOTS) {
    var ctx = cv.getContext('2d'), N = DOTS.n, raw = DOTS.d, dots = [], size = 0, start = performance.now(), running = false, visible = true;
    for (var k = 0; k < raw.length; k += 3) dots.push({ v: raw[k] / 9, i: raw[k + 1], j: raw[k + 2], sx: Math.random(), sy: Math.random(), ph: Math.random() * 6.283, ph2: Math.random() * 6.283 });
    function resizeP() { size = fit(cv).width; }
    function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3); }
    var pm = { x: -1e4, y: -1e4 };
    function draw(now) {
      var cell = size / N, el = (now - start) / 1000, c = size / 2;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, size, size);
      for (var n = 0; n < dots.length; n++) {
        var d = dots[n], hx = (d.i + 0.5) * cell, hy = (d.j + 0.5) * cell, dist = Math.hypot(hx - c, hy - c) / c;
        var p = ease((el - 0.15 - dist * 0.7 - d.sx * 0.35) / 1.1);
        var x = reduce ? hx : hx + (d.sx * size - hx) * (1 - p), y = reduce ? hy : hy + (d.sy * size - hy) * (1 - p);
        var amt = 0.12 + 0.88 * Math.min(1, ss(0.38, 0.8, dist) + 0.5 * (1 - d.v) * ss(0.25, 0.55, dist));
        // cursor: dots light up like a scanner passes over them, without moving
        var md = Math.hypot(hx - pm.x, hy - pm.y), R = size * 0.13, lit = md < R ? Math.pow(1 - md / R, 2) : 0;
        d.lit = (d.lit || 0) + (lit - (d.lit || 0)) * 0.18;
        var f = 0.5 + 0.5 * Math.sin(el * (1.4 + d.ph2 * 0.25) + d.ph);
        var r = d.v * cell * 0.56 * (1 - 0.3 * amt + 0.55 * amt * f);
        var hot = Math.pow(f, 6) * amt, a = (0.72 + 0.28 * f) * (reduce ? p : 0.35 + 0.65 * Math.min(1, p * 1.4));
        if (d.lit > 0.02) { r *= 1 + 0.3 * d.lit; a = Math.min(1, a + 0.3 * d.lit); }
        ctx.fillStyle = mix(Math.min(1, hot * 0.08 + 0.3 * d.lit), a);
        ctx.beginPath(); ctx.arc(x, y, Math.max(0.35, r), 0, 6.2832); ctx.fill();
      }
    }
    function loop(now) { if (!running) return; draw(now); requestAnimationFrame(loop); }
    function setRunning(on) { if (on && !running) { running = true; requestAnimationFrame(loop); } else if (!on) running = false; }
    resizeP();
    window.addEventListener('resize', function () { resizeP(); if (!running) draw(performance.now()); });
    cv.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); pm.x = e.clientX - r.left; pm.y = e.clientY - r.top; });
    cv.addEventListener('pointerleave', function () { pm.x = pm.y = -1e4; });
    cv.addEventListener('pointerdown', function (e) { var r = cv.getBoundingClientRect(); pm.x = e.clientX - r.left; pm.y = e.clientY - r.top; });
    cv.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') setTimeout(function () { pm.x = pm.y = -1e4; }, 500); });
    whenVisible(cv, function (v) { visible = v; setRunning(v && !document.hidden); });
    document.addEventListener('visibilitychange', function () { setRunning(!document.hidden && visible); });
  }

  /* ---------- pictures drawn in dots (sharp on hover) ---------- */
  function sampleImage(img, cols) {
    var w = cols, h = Math.round(cols * img.naturalHeight / img.naturalWidth);
    var oc = document.createElement('canvas'); oc.width = w; oc.height = h;
    var o = oc.getContext('2d'); o.drawImage(img, 0, 0, w, h);
    try { return { w: w, h: h, px: o.getImageData(0, 0, w, h).data }; } catch (e) { return null; }
  }
    function isFlood(r, g, b) { return b > 150 && g > 120 && r < 140 && b - r > 70; }
  function ready(img, cb) { if (img.complete && img.naturalWidth) cb(); else img.addEventListener('load', cb); }

  /* ---------- project pictures: a short preview in dots, then the real picture; hovering plays it again ---------- */
  var MONTHS = ['1 Jul', '13 Jul', '25 Jul', '6 Aug', '18 Aug', '30 Aug', '11 Sep', '23 Sep', '5 Oct'];
  var PREVIEW = {
    // the flood, one 12-day radar pass at a time
    flood: { time: 4600, sprite: 'assets/img/flood_windows.png', label: function (p) { return MONTHS[Math.min(8, Math.floor(p * 9))] + ' 2022'; },
      dot: function (d, p, S) {
        var k = Math.min(8, Math.floor(p * 9)), rows = S.sprite.h / 16, r = Math.min(rows - 1, Math.floor((270 + d.y * 400) / 790 * rows)), x = Math.min(S.sprite.w - 1, Math.floor(d.x * S.sprite.w));
        if (S.sprite.px[(((k + 1) * rows + r) * S.sprite.w + x) * 4] > 90) return ['rgb(56,197,236)', 1];
        return [d.cyan ? 'rgb(120,126,127)' : d.c, 1];
      } },
    // spreading out from every hospital
    help: { time: 3600, label: function (p) { return ['15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours', '4 hours'][Math.min(5, Math.floor(p * 6))]; },
      dot: function (d, p) { if (d.L < 0.12) return null; var k = d.L > 0.79 ? 0 : d.L > 0.62 ? 1 : d.L > 0.47 ? 2 : d.L > 0.32 ? 3 : d.L > 0.2 ? 4 : 5; return [d.c, 0.12 + 0.88 * ss(0, 0.05, p - (k + d.j * 0.5) / 6)]; } },
    // the unsure places can't make up their mind
    uncertainty: { time: 3800, label: function (p) { return p < 0.72 ? 'water or land?' : 'orange: not sure'; },
      dot: function (d, p, S, now) { if (!d.orange || p > 0.72 + d.j * 0.15) return [d.c, 1]; return [Math.sin(now / 1000 * (4 + d.j * 5) + d.p) > 0 ? 'rgb(56,197,236)' : 'rgb(64,68,78)', 1]; } },
    // built in 2017, then what the yearly map adds
    concrete: { time: 3400, label: function (p) { return p < 0.3 ? 'built by 2017' : 'added by 2022'; },
      dot: function (d, p) { return d.cyan ? [d.c, ss(0, 0.1, p - 0.3 - d.j * 0.5)] : [d.c, 1]; } },
    lakes: { time: 3200, dot: function (d, p) { return [d.c, d.L < 0.12 ? 0 : ss(0, 0.05, p - d.x * 0.62 - (1 - d.y) * 0.2)]; } },
    // typed out, line by line
    proofs: { time: 3600, typed: true }
  };
  Array.prototype.forEach.call(document.querySelectorAll('.thumbwrap'), function (wrap) {
    var img = wrap.querySelector('img'), c = wrap.querySelector('canvas'), P = PREVIEW[img.src.split('/').pop().split('.')[0]];
    if (!P || reduce) { wrap.classList.add('shown'); return; }
    ready(img, function () {
      var S = sampleImage(img, 104); if (!S) { wrap.classList.add('shown'); return; }
      var g = c.getContext('2d'), list = [], playing = false, start = 0, seen = false, inView = false;
      for (var n = 0; n < S.w * S.h; n++) {
        var o = n * 4, R = S.px[o], G = S.px[o + 1], B = S.px[o + 2];
        list.push({ i: n % S.w, j0: n / S.w | 0, x: (n % S.w) / S.w, y: (n / S.w | 0) / S.h, L: (0.3 * R + 0.59 * G + 0.11 * B) / 255, c: 'rgb(' + Math.min(255, R * 1.1 + 8 | 0) + ',' + Math.min(255, G * 1.1 + 8 | 0) + ',' + Math.min(255, B * 1.1 + 8 | 0) + ')',
          cyan: B - R > 42 && G - R > 25, orange: R > 170 && B < 110, j: Math.random(), p: Math.random() * 6.283 });
      }
      function paint(now) {
        if (!playing) return;
        var r = c.getBoundingClientRect(), p = Math.min(1, (now - start) / P.time); if (c.width !== Math.round(r.width * DPR)) fit(c);
        g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalAlpha = 1;
        if (P.typed) {
          // 6 lines in the middle of the picture; cover what hasn't been typed yet
          g.clearRect(0, 0, r.width, r.height); g.fillStyle = GROUND;
          var top = r.height * 0.207, lh = r.height * 0.0975, at = Math.min(6, p * 6.6), l = Math.floor(at), xx = r.width * (0.09 + 0.6 * (at - l));
          if (l < 6) { g.fillRect(0, top + (l + 1) * lh, r.width, r.height); g.fillRect(xx, top + l * lh, r.width, lh); g.fillStyle = 'rgb(56,197,236)'; g.fillRect(xx, top + (l + 0.18) * lh, r.width * 0.012, lh * 0.64); }
        } else {
          g.fillStyle = GROUND; g.fillRect(0, 0, r.width, r.height); var cell = r.width / S.w;
          for (var n = 0; n < list.length; n++) {
            var d = list[n], q = P.dot(d, p, S, now); if (!q || q[1] <= 0) continue;
            g.globalAlpha = q[1]; g.fillStyle = q[0]; g.beginPath(); g.arc((d.i + 0.5) * cell, (d.j0 + 0.5) * cell, cell * (0.26 + 0.24 * Math.min(1, d.L * 1.5)), 0, 6.2832); g.fill();
          }
          g.globalAlpha = 1;
          if (P.label) { g.font = '500 14px Plex,monospace'; var t = P.label(p), w = g.measureText(t).width; g.fillStyle = 'rgba(18,24,27,.88)'; g.fillRect(10, r.height - 38, w + 20, 28); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, 20, r.height - 23); }
        }
        if (p < 1) requestAnimationFrame(paint); else { playing = false; wrap.classList.add('shown'); }
      }
      function play() { if (playing) return; playing = true; start = performance.now(); wrap.classList.remove('shown'); requestAnimationFrame(paint); }
      function begin() {
        // plays once most of the picture is on screen
        if (hasIO) new IntersectionObserver(function (e) { inView = e[0].isIntersecting; if (inView && !seen) { seen = true; play(); } }, { threshold: 0.5 }).observe(wrap); else play();
        wrap.parentNode.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && seen) play(); });
        playing = true; start = performance.now(); paint(start); playing = false;
      }
      if (P.sprite) { var sp = new Image(); sp.src = P.sprite; ready(sp, function () { S.sprite = sampleImage(sp, sp.naturalWidth); if (S.sprite) begin(); else wrap.classList.add('shown'); }); } else begin();
    });
  });

  /* ---------- Sindh in dots: lighter is closer to a hospital, orange is over an hour away ---------- */
  var sindh = document.getElementById('sindh');
  if (sindh) {
    var si = new Image(); si.src = 'assets/img/sindh_dots.png';
    ready(si, function () {
      var S = sampleImage(si, si.naturalWidth); if (!S) return;
      var g = sindh.getContext('2d'), pts = [], live = false, t0 = 0, t1 = 0;
      for (var n = 0; n < S.w * S.h; n++) if (S.px[n * 4]) pts.push({ site: Math.round(S.px[n * 4 + 2] / 40), x: n % S.w, y: n / S.w | 0, l: S.px[n * 4] / 255, far: S.px[n * 4 + 1] / 255, p: Math.random() * 6.283, q: 1 + Math.random() });
      var SITES = [[90.3, 80.9], [95.3, 92], [53.2, 31.8], [31.7, 99.5], [20.3, 19.6]], REACH = [0, 130322, 219650, 283738, 336544, 365358], count = document.getElementById('count');
      function drop(i) { return 0.8 + i * 1.15; } // seconds after half the map is on screen
      pts.forEach(function (d) { if (d.site) { var s = SITES[d.site - 1]; d.at = drop(d.site - 1) + 0.25 + Math.hypot(d.x - s[0], d.y - s[1]) * 0.035; } });
      function paintS(now) {
        var r = sindh.getBoundingClientRect(); if (sindh.width !== Math.round(r.width * DPR)) fit(sindh);
        var cell = r.width / S.w, t = (now - t0) / 1000, u = t1 ? (now - t1) / 1000 : -1, pass, d, k, f;
        g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, r.width, r.height);
        for (pass = 0; pass < 2; pass++) for (n = 0; n < pts.length; n++) {
          d = pts[n]; if (!!d.far !== !!pass) continue;
          k = reduce ? 1 : ss(0, 0.5, t - (pass ? 0.9 + d.p * 0.15 : d.y / S.h * 0.8)); f = 0.5 + 0.5 * Math.sin(now / 1000 * d.q + d.p);
          var got = d.at && (reduce || u > d.at);
          g.fillStyle = pass ? (got ? 'rgba(255,255,255,' : 'rgba(240,166,58,') + k * (0.8 + 0.2 * f) + ')' : mix(1 - d.l * 0.75, k * (0.16 + 0.5 * d.l * d.l));
          g.beginPath(); g.arc((d.x + 0.5) * cell, (d.y + 0.5) * cell, cell * (pass ? (0.34 + 0.42 * d.far) * (reduce ? 1 : 0.92 + 0.14 * f) : 0.2 + 0.22 * d.l), 0, 6.2832); g.fill();
        }
        var sum = 0;
        for (n = 0; n < 5; n++) {
          k = reduce ? 1 : ss(0, 0.28, u - drop(n)); if (!k) continue;
          var X = (SITES[n][0] + 0.5) * cell, Y = (SITES[n][1] + 0.5) * cell - (1 - k) * 26, big = Math.max(11, cell * 2.5);
          sum += (REACH[n + 1] - REACH[n]) * (reduce ? 1 : ss(0, 0.9, u - drop(n) - 0.2));
          if (k === 1 && !reduce && u - drop(n) < 1.4) { g.strokeStyle = 'rgba(56,197,236,' + (1 - (u - drop(n)) / 1.4) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, big + (u - drop(n)) * 34, 0, 6.2832); g.stroke(); }
          g.globalAlpha = k; g.fillStyle = GROUND; g.beginPath(); g.arc(X, Y, big + 2.5, 0, 6.2832); g.fill(); g.fillStyle = 'rgb(56,197,236)'; g.beginPath(); g.arc(X, Y, big, 0, 6.2832); g.fill();
          g.fillStyle = GROUND; g.fillRect(X - big * 0.6, Y - big * 0.2, big * 1.2, big * 0.4); g.fillRect(X - big * 0.2, Y - big * 0.6, big * 0.4, big * 1.2); g.globalAlpha = 1;
        }
        if (count) { count.parentNode.style.opacity = sum ? 1 : 0; count.textContent = '+' + (Math.round(sum / 1000) * 1000).toLocaleString('en-GB'); }
        if (live && !reduce) requestAnimationFrame(paintS);
      }
      sindh.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && t1 && performance.now() - t1 > 8000) t1 = performance.now(); });
      if (hasIO) new IntersectionObserver(function (e) { if (e[0].isIntersecting && !t1) t1 = performance.now(); }, { threshold: 0.55 }).observe(sindh); else t1 = performance.now();
      whenVisible(sindh, function (v) { if (v && !live) { live = true; t0 = t0 || performance.now(); requestAnimationFrame(paintS); } else if (!v) live = false; });
      window.addEventListener('resize', function () { if (!live || reduce) requestAnimationFrame(paintS); });
    });
  }

  /* ---------- scroll-driven flood: 15 twelve-day windows, Jul to Dec 2022 ---------- */
  var scrolly = document.getElementById('scrolly');
  if (scrolly) {
    var AREAS = [49.8, 221.5, 918.0, 842.7, 1124.7, 3862.8, 3787.7, 2710.1, 2270.9, 2009.3, 1822.6, 1562.1, 1376.1, 1134.4, 967.1];
    var PTS = [[0,98.9],[21.4,95],[42.9,79.3],[64.3,81],[85.7,74.7],[107.1,13.1],[128.6,14.8],[150,39],[171.4,48.9],[192.9,54.8],[214.3,59],[235.7,64.9],[257.1,69],[278.6,74.5],[300,78.2]];
    var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    function day(k, add) { var d = new Date(Date.UTC(2022, 6, 1 + 12 * k + (add || 0))); return [d.getUTCDate(), MON[d.getUTCMonth()]]; }
    var sc = document.getElementById('scene'), dm2 = sc.querySelector('.dotmap'), km2 = document.getElementById('km'), win = document.getElementById('win'),
        hint = document.getElementById('hint'),
        sx = document.getElementById('sparkx'), sdot = document.getElementById('sparkdot');
    var sprite = new Image(); sprite.src = (document.querySelector('link[rel=stylesheet]').getAttribute('href') || '').split('assets/')[0] + 'assets/img/flood_windows.png';
    ready(sprite, function () {
      var SP = sampleImage(sprite, sprite.naturalWidth); if (!SP) { document.documentElement.classList.add('no-dots'); return; }
      var C = SP.w, R = Math.round(SP.h / 16), N = C * R;
      function tile(k, i, j) { return SP.px[((k * R + j) * C + i) * 4] / 255; }
      var land = [], cells = [];
      for (var j = 0; j < R; j++) for (var i = 0; i < C; i++) {
        land.push(tile(0, i, j));
        var m = []; for (var k = 0; k < 15; k++) m.push(tile(k + 1, i, j));
        cells.push({ i: i, j: j, m: m, p: Math.random() * 6.283, q: 1 + Math.random() * 1.2 });
      }
      var wetCells = cells.filter(function (c) { return Math.max.apply(null, c.m) > 0.35; });
      var ctx3 = dm2.getContext('2d'), base = document.createElement('canvas'), bw = 0;
      function buildBase() {
        var r = fit(dm2); bw = r.width; base.width = dm2.width; base.height = dm2.height;
        var b = base.getContext('2d'), cell = r.width / C; b.setTransform(DPR, 0, 0, DPR, 0, 0);
        b.fillStyle = GROUND; b.fillRect(0, 0, r.width, r.height);
        for (var n = 0; n < N; n++) {
          var L0 = land[n], rad = cell * 0.46 * Math.min(1, L0 * 1.25); if (rad < 0.25) continue;
          b.fillStyle = mix(0, 0.5); b.beginPath(); b.arc((n % C + 0.5) * cell, ((n / C | 0) + 0.5) * cell, rad, 0, 6.2832); b.fill();
        }
      }
      buildBase(); window.addEventListener('resize', buildBase);
      var w = 0, target = 0, last = -1, visibleS = false;
      // starts while the panel is still arriving, so the section itself can stay short
      function progress() {
        var r = scrolly.getBoundingClientRect(), vh = window.innerHeight, early = vh * 0.35, span = r.height - vh + early;
        return span > 0 ? Math.min(1, Math.max(0, (early - r.top) / span)) : 0;
      }
      function frame(now) {
        if (!visibleS) return;
        target = progress() * 14; w += (target - w) * 0.28;
        if (Math.abs(target - w) < 0.002) w = target;
        var k0 = Math.floor(w), k1 = Math.min(14, k0 + 1), f = w - k0;
        var r = dm2.getBoundingClientRect(); if (Math.abs(r.width - bw) > 1) buildBase();
        var cell = r.width / C, t = now / 1000;
        ctx3.setTransform(1, 0, 0, 1, 0, 0); ctx3.drawImage(base, 0, 0); ctx3.setTransform(DPR, 0, 0, DPR, 0, 0);
        for (var n = 0; n < wetCells.length; n++) {
          var c = wetCells[n], v = c.m[k0] * (1 - f) + c.m[k1] * f; if (v < 0.12) continue;
          var sh = 0.5 + 0.5 * Math.sin(t * c.q * 1.6 + c.p), rad = cell * 0.5 * Math.min(1.15, (0.45 + 0.65 * v) * (0.88 + 0.22 * sh));
          var x = (c.i + 0.5) * cell, y = (c.j + 0.5) * cell;
          if (sh > 0.9 && v > 0.6) { ctx3.fillStyle = mix(1, 0.12); ctx3.beginPath(); ctx3.arc(x, y, rad * 3, 0, 6.2832); ctx3.fill(); }
          ctx3.fillStyle = mix(1, Math.min(1, v * (0.75 + 0.25 * sh)));
          ctx3.beginPath(); ctx3.arc(x, y, rad, 0, 6.2832); ctx3.fill();
        }
        var k = Math.round(w);
        if (km2) km2.textContent = Math.round(AREAS[k0] * (1 - f) + AREAS[k1] * f).toLocaleString('en-US');
        var px = PTS[k0][0] + (PTS[k1][0] - PTS[k0][0]) * f, py = PTS[k0][1] + (PTS[k1][1] - PTS[k0][1]) * f;
        if (sx) { sx.setAttribute('x1', px); sx.setAttribute('x2', px); }
        if (sdot) { sdot.setAttribute('cx', px); sdot.setAttribute('cy', py); }
        if (k !== last) {
          last = k; var a = day(k), b = day(k, 11);
          if (win) win.textContent = a[0] + ' ' + a[1] + ' \u2013 ' + b[0] + ' ' + b[1] + ' 2022';
        }
        if (hint) hint.style.opacity = w > 0.3 ? 0 : 1;
        requestAnimationFrame(frame);
      }
      whenVisible(scrolly, function (v) { var was = visibleS; visibleS = v; if (v && !was) requestAnimationFrame(frame); });
    });
  }

  /* ---------- interactive shell ---------- */
  var form = document.getElementById('shell-form'), input = document.getElementById('shell-in'), out = document.getElementById('shell-out');
  if (form && input && out) {
    var hist = [], hi = 0;
    var ROOT = (document.querySelector('link[rel=stylesheet]').getAttribute('href') || '').split('assets/')[0];
    var L = function (href, text) { return '<a href="' + href + '">' + text + '</a>'; };
    var cmdsMap = {
      help: function () { return 'commands:\n  whoami        who this is\n  ls            list the work\n  open &lt;name&gt;   open a project (floods, help, uncertainty, concrete, lakes, proofs)\n  cat about.txt a little more\n  contact       how to reach me\n  github        my code\n  date          time in Islamabad\n  cv            download my CV\n  now           what I\'m working on\n  writing       where I write\n  clear         clear the screen'; },
      whoami: function () { setTimeout(miniPortrait, 0); return '<canvas class="mini" width="1" height="1" aria-hidden="true"></canvas>Syed M. Abubakar. I use satellites, code and maths to study land, water and cities in Pakistan: what floods, what gets built over, and who lives too far from a hospital. I also build web apps, write and teach.'; },
      ls: function () { return L(ROOT + 'projects/sindh-floods-2022/', 'sindh-floods-2022/') + '   ' + L(ROOT + 'projects/how-far-is-help/', 'how-far-is-help/') + '   ' + L(ROOT + 'projects/flood-uncertainty/', 'flood-uncertainty/') + '   ' + L(ROOT + 'projects/concrete-frontier/', 'concrete-frontier/') + '   ' + L(ROOT + 'projects/mountain-lakes-2019-2025/', 'mountain-lakes-2019-2025/') + '   ' + L(ROOT + 'projects/checked-guarantees/', 'checked-guarantees/') + '   sindh-flood-labels/ (not public yet)'; },
      'cat about.txt': function () { return 'Floods, lakes, cities and access to hospitals in Pakistan. Earth Engine and Python for the analysis, PyTorch for the models, and web apps so the results get used. I also edit The Forward Review and teach maths.'; },
      contact: function () { return L('mailto:syedmabubakar0@gmail.com', 'syedmabubakar0@gmail.com') + '   ' + L('https://www.linkedin.com/in/syed-m-abubakar-7aa453246/', 'linkedin'); },
      cv: function () { return 'download: ' + L(ROOT + 'assets/Syed_M_Abubakar_CV.pdf', 'Syed_M_Abubakar_CV.pdf'); },
      now: function () { return 'hand-labelling 93 Sentinel-1 flood chips for Sindh, to measure (and fix) why global flood models fail in Pakistan.'; },
      writing: function () { return 'editor at The Forward Review (essays, reporting and poetry on Pakistan)\nwriter for Naked Punch Review'; },
      exit: function () { return 'there is no exit. only more maps.'; },
      'rm -rf /': function () { return 'permission denied. the floods are not going anywhere.'; },
      github: function () { return L('https://github.com/localghost-127', 'github.com/localghost-127'); },
      date: function () { try { return new Date().toLocaleString('en-GB', { timeZone: 'Asia/Karachi', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' PKT, Islamabad'; } catch (e) { return new Date().toString(); } },
      sudo: function () { return 'nice try.'; },
      pwd: function () { return '/home/syed'; }
    };
    function opener(arg) {
      var m = { help: ROOT + 'projects/how-far-is-help/', 'how-far-is-help': ROOT + 'projects/how-far-is-help/', proofs: ROOT + 'projects/checked-guarantees/', 'checked-guarantees': ROOT + 'projects/checked-guarantees/', concrete: ROOT + 'projects/concrete-frontier/', 'concrete-frontier': ROOT + 'projects/concrete-frontier/', floods: ROOT + 'projects/sindh-floods-2022/', 'sindh-floods-2022': ROOT + 'projects/sindh-floods-2022/', lakes: ROOT + 'projects/mountain-lakes-2019-2025/', uncertainty: ROOT + 'projects/flood-uncertainty/', 'flood-uncertainty': ROOT + 'projects/flood-uncertainty/', 'mountain-lakes-2019-2025': ROOT + 'projects/mountain-lakes-2019-2025/' };
      var k = (arg || '').replace(/\/$/, ''); if (m[k]) { setTimeout(function () { location.href = m[k]; }, 350); return 'opening ' + k + '…'; }
      return null;
    }
    function miniPortrait() {
      var cs = out.querySelectorAll('canvas.mini'), mc = cs[cs.length - 1];
      if (!mc || !window.DOTS) { if (mc) mc.remove(); return; }
      var r = fit(mc), S = r.width, x4 = mc.getContext('2d'), Nn = DOTS.n, dd = DOTS.d, t0 = performance.now(), pts = [];
      for (var k = 0; k < dd.length; k += 3) pts.push([dd[k] / 9, dd[k + 1], dd[k + 2], Math.random(), Math.random()]);
      (function step(now) {
        var e = Math.min(1, (now - t0) / 1400), cell = S / Nn;
        x4.setTransform(DPR, 0, 0, DPR, 0, 0); x4.clearRect(0, 0, S, S);
        for (var n = 0; n < pts.length; n++) {
          var q = pts[n], pe = Math.min(1, Math.max(0, (e - q[3] * 0.4) / 0.6)), ee = 1 - Math.pow(1 - pe, 3);
          var hx = (q[1] + 0.5) * cell, hy = (q[2] + 0.5) * cell, x = hx + (q[4] * S - hx) * (1 - ee), y = hy + (q[3] * S - hy) * (1 - ee);
          x4.fillStyle = mix(1 - ee, 0.4 + 0.6 * ee); x4.beginPath(); x4.arc(x, y, Math.max(0.3, q[0] * cell * 0.58), 0, 6.2832); x4.fill();
        }
        if (e < 1) requestAnimationFrame(step);
      })(t0);
    }
    function print(cmd, html, isErr) {
      var e = document.createElement('div'); e.className = 'echo'; e.innerHTML = '<b>~ $</b> <span></span>'; e.querySelector('span').textContent = cmd;
      out.appendChild(e);
      if (html) { var r = document.createElement('div'); r.className = 'res' + (isErr ? ' err' : ''); r.innerHTML = html; out.appendChild(r); }
    }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var raw = input.value.trim(); input.value = ''; if (!raw) return;
      hist.push(raw); hi = hist.length;
      var low = raw.toLowerCase();
      if (low === 'clear') { out.innerHTML = ''; return; }
      var parts = low.split(/\s+/), res = null;
      if (cmdsMap[low]) res = cmdsMap[low]();
      else if (parts[0] === 'open' || parts[0] === 'cd') res = opener(parts[1] && parts[1].replace(/^work\//, '')) || 'no such project. try: open floods, open help, open uncertainty, open concrete, open lakes, open proofs';
      else if (parts[0] === 'cat') res = 'cat: ' + (parts[1] || '') + ': try cat about.txt';
      else if (parts[0] === 'echo') res = raw.slice(5).replace(/[<>&]/g, '');
      else if (cmdsMap[parts[0]]) res = cmdsMap[parts[0]]();
      if (res === null) print(raw, parts[0].replace(/[<>&]/g, '') + ': command not found. type help', true);
      else print(raw, res);
      input.scrollIntoView({ block: 'nearest' });
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' && hi > 0) { hi--; input.value = hist[hi]; e.preventDefault(); }
      if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; e.preventDefault(); }
    });
  }
})();
