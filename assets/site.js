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

  /* ---------- ambient radar-noise field + cursor trail ---------- */
  var amb = document.getElementById('ambient');
  var mouse = { x: -1e4, y: -1e4, moved: 0 }, trail = [];
  window.addEventListener('pointermove', function (e) {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = performance.now();
    if (e.pointerType !== 'touch') trail.push({ x: e.clientX, y: e.clientY, t: performance.now(), j: Math.random() });
    if (trail.length > 60) trail.shift();
  }, { passive: true });
  if (amb) {
    var actx = amb.getContext('2d'), W = 0, H = 0, grid = [], GAP = 24, last = 0;
    function buildAmb() {
      var r = fit(amb); W = r.width; H = r.height; grid = [];
      for (var y = GAP / 2; y < H; y += GAP) for (var x = GAP / 2; x < W; x += GAP) grid.push({ x: x, y: y, p: Math.random() * 6.283, q: 0.6 + Math.random() * 0.8 });
    }
    buildAmb(); window.addEventListener('resize', buildAmb);
    function ambFrame(now) {
      requestAnimationFrame(ambFrame);
      if (now - last < 33) return; last = now;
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
      // cursor trail: dots that fade like a wake
      for (var k = trail.length - 1; k >= 0; k--) {
        var p = trail[k], age = (now - p.t) / 700;
        if (age > 1) { trail.splice(k, 1); continue; }
        actx.fillStyle = mix(1, 0.55 * (1 - age));
        actx.beginPath(); actx.arc(p.x + (p.j - 0.5) * 6 * age, p.y + age * 10, 1.8 * (1 - age) + 0.4, 0, 6.2832); actx.fill();
      }
    }
    requestAnimationFrame(ambFrame);
  }

  /* ---------- dot portrait (C5: glowing speckle in the hair, steady face) ---------- */
  var cv = document.getElementById('dots');
  if (cv && window.DOTS) {
    var ctx = cv.getContext('2d'), N = DOTS.n, raw = DOTS.d, dots = [], size = 0, start = performance.now(), running = false, visible = true;
    for (var k = 0; k < raw.length; k += 3) dots.push({ v: raw[k] / 9, i: raw[k + 1], j: raw[k + 2], sx: Math.random(), sy: Math.random(), ph: Math.random() * 6.283, ph2: Math.random() * 6.283, ox: 0, oy: 0 });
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
        // cursor: the face lights up like a scanner passes over it; only the hair scatters
        var mx = hx - pm.x, my = hy - pm.y, md = Math.hypot(mx, my), R = size * 0.13, tx = 0, ty = 0, lit = 0;
        if (md < R) {
          lit = Math.pow(1 - md / R, 2);
          var hair = ss(0.55, 0.85, amt);
          if (md > 0.01 && hair > 0) { var fo = (1 - md / R) * size * 0.05 * hair; tx = mx / md * fo; ty = my / md * fo; }
        }
        d.lit = (d.lit || 0) + (lit - (d.lit || 0)) * 0.18;
        d.ox += (tx - d.ox) * 0.12; d.oy += (ty - d.oy) * 0.12; x += d.ox; y += d.oy;
        var f = 0.5 + 0.5 * Math.sin(el * (1.4 + d.ph2 * 0.25) + d.ph);
        var r = d.v * cell * 0.56 * (1 - 0.3 * amt + 0.55 * amt * f);
        var hot = Math.pow(f, 6) * amt, a = (0.72 + 0.28 * f) * (reduce ? p : 0.35 + 0.65 * Math.min(1, p * 1.4));
        if (hot > 0.3 && amt > 0.5 && p >= 1) { ctx.fillStyle = mix(0.6, 0.14 * hot); ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, 6.2832); ctx.fill(); }
        if (d.lit > 0.02) { r *= 1 + 0.3 * d.lit; a = Math.min(1, a + 0.3 * d.lit); }
        ctx.fillStyle = mix(Math.min(1, hot * 0.35 + 0.75 * d.lit), a);
        ctx.beginPath(); ctx.arc(x, y, Math.max(0.35, r), 0, 6.2832); ctx.fill();
      }
    }
    function loop(now) { if (!running) return; draw(now); requestAnimationFrame(loop); }
    function setRunning(on) { if (on && !running) { running = true; requestAnimationFrame(loop); } else if (!on) running = false; }
    resizeP();
    window.addEventListener('resize', function () { resizeP(); if (!running) draw(performance.now()); });
    cv.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); pm.x = e.clientX - r.left; pm.y = e.clientY - r.top; });
    cv.addEventListener('pointerleave', function () { pm.x = pm.y = -1e4; });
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

  Array.prototype.forEach.call(document.querySelectorAll('.thumbwrap'), function (wrap) {
    var img = wrap.querySelector('img'), c = wrap.querySelector('canvas');
    ready(img, function () {
      var S = sampleImage(img, 34); if (!S) { document.documentElement.classList.add('no-dots'); return; }
      var x2 = c.getContext('2d'), list = [];
      for (var j = 0; j < S.h; j++) for (var i = 0; i < S.w; i++) {
        var o = (j * S.w + i) * 4, R = S.px[o], G = S.px[o + 1], B = S.px[o + 2], L = (0.3 * R + 0.59 * G + 0.11 * B) / 255;
        list.push({ i: i, j: j, L: L, fl: isFlood(R, G, B), p: Math.random() * 6.283, q: 1 + Math.random() });
      }
      var on = false;
      function paint(now) {
        var r = c.getBoundingClientRect(); if (c.width !== Math.round(r.width * DPR)) fit(c);
        var cell = r.width / S.w, t = now / 1000;
        x2.setTransform(DPR, 0, 0, DPR, 0, 0); x2.fillStyle = GROUND; x2.fillRect(0, 0, r.width, r.height);
        for (var n = 0; n < list.length; n++) {
          var d = list[n], f = 0.5 + 0.5 * Math.sin(t * d.q + d.p);
          var rad = cell * 0.5 * Math.min(1, (d.fl ? 0.8 : d.L * 1.25) * (0.8 + 0.35 * f));
          if (rad < 0.25) continue;
          x2.fillStyle = d.fl ? mix(1, 0.75 + 0.25 * f) : mix(0, 0.55 + 0.45 * f);
          x2.beginPath(); x2.arc((d.i + 0.5) * cell, (d.j + 0.5) * cell, rad, 0, 6.2832); x2.fill();
        }
        if (on) requestAnimationFrame(paint);
      }
      whenVisible(wrap, function (v) { if (v && !on) { on = true; requestAnimationFrame(paint); } else if (!v) on = false; });
    });
  });

  /* ---------- flood map in dots + satellite pass ---------- */
  var scene = document.getElementById('scene'), km = document.getElementById('km');
  if (scene) {
    var mapImg = scene.querySelector('.wet'), dm = scene.querySelector('.dotmap');
    ready(mapImg, function () {
      var S = dm && sampleImage(mapImg, 110); if (!S) { document.documentElement.classList.add('no-dots'); return; }
      var mctx = dm.getContext('2d'), land = [], wet = [];
      for (var j = 0; j < S.h; j++) for (var i = 0; i < S.w; i++) {
        var o = (j * S.w + i) * 4, R = S.px[o], G = S.px[o + 1], B = S.px[o + 2], L = (0.3 * R + 0.59 * G + 0.11 * B) / 255;
        if (isFlood(R, G, B)) wet.push({ i: i, j: j, p: Math.random() * 6.283, q: 1 + Math.random() * 1.2 });
        else land.push({ i: i, j: j, L: L });
      }
      var base = document.createElement('canvas'), bw = 0;
      function buildBase() {
        var r = fit(dm); bw = r.width; base.width = dm.width; base.height = dm.height;
        var b = base.getContext('2d'), cell = r.width / S.w; b.setTransform(DPR, 0, 0, DPR, 0, 0);
        b.fillStyle = GROUND; b.fillRect(0, 0, r.width, r.height);
        for (var n = 0; n < land.length; n++) {
          var d = land[n], rad = cell * 0.5 * Math.min(1, d.L * 1.35); if (rad < 0.2) continue;
          b.fillStyle = mix(0, 0.85); b.beginPath(); b.arc((d.i + 0.5) * cell, (d.j + 0.5) * cell, rad, 0, 6.2832); b.fill();
        }
      }
      buildBase(); window.addEventListener('resize', buildBase);
      var TOTAL = 3863, passMs = reduce ? 7000 : 4800, holdMs = reduce ? 6000 : 4200, t0 = null, active = false;
      function frame(now) {
        if (!active) return;
        if (t0 === null) t0 = now;
        var tt = (now - t0) % (passMs + holdMs), p = Math.min(1, tt / passMs);
        var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        scene.style.setProperty('--hide', (100 - e * 100).toFixed(2) + '%');
        scene.style.setProperty('--scan', p < 1 ? '1' : '0');
        scene.style.setProperty('--satx', (72 - e * 30).toFixed(1) + '%');
        if (km) km.textContent = Math.round(TOTAL * e).toLocaleString('en-US');
        var r = dm.getBoundingClientRect(); if (Math.abs(r.width - bw) > 1) buildBase();
        var cell = r.width / S.w, t = now / 1000, edge = e * S.h;
        mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.drawImage(base, 0, 0);
        mctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        for (var n = 0; n < wet.length; n++) {
          var d = wet[n]; if (d.j > edge) continue;
          var f = 0.5 + 0.5 * Math.sin(t * d.q * 1.6 + d.p), fresh = Math.max(0, 1 - (edge - d.j) / 6);
          var rad = cell * 0.5 * (0.7 + 0.35 * f + 0.5 * fresh);
          if (f > 0.9) { mctx.fillStyle = mix(1, 0.12); mctx.beginPath(); mctx.arc((d.i + 0.5) * cell, (d.j + 0.5) * cell, rad * 3, 0, 6.2832); mctx.fill(); }
          mctx.fillStyle = mix(1 - 0.6 * fresh, 0.7 + 0.3 * f);
          mctx.beginPath(); mctx.arc((d.i + 0.5) * cell, (d.j + 0.5) * cell, rad, 0, 6.2832); mctx.fill();
        }
        requestAnimationFrame(frame);
      }
      scene.addEventListener('click', function () { scene.classList.toggle('sharp'); });
      whenVisible(scene, function (v) { if (v && !active) { active = true; t0 = null; requestAnimationFrame(frame); } else if (!v) active = false; });
    });
  }

  /* ---------- interactive shell ---------- */
  var form = document.getElementById('shell-form'), input = document.getElementById('shell-in'), out = document.getElementById('shell-out');
  if (form && input && out) {
    var hist = [], hi = 0;
    var ROOT = (document.querySelector('link[rel=stylesheet]').getAttribute('href') || '').split('assets/')[0];
    var L = function (href, text) { return '<a href="' + href + '">' + text + '</a>'; };
    var cmdsMap = {
      help: function () { return 'commands:\n  whoami        who this is\n  ls            list the work\n  open &lt;name&gt;   open a project (floods, lakes)\n  cat about.txt a little more\n  contact       how to reach me\n  github        my code\n  date          time in Islamabad\n  cv            download my CV\n  now           what I\'m working on\n  writing       where I write\n  clear         clear the screen'; },
      whoami: function () { return 'Syed M. Abubakar. I map land and water in Pakistan from satellite radar, and check how far the maps can be trusted.'; },
      ls: function () { return L(ROOT + 'projects/sindh-floods-2022/', 'sindh-floods-2022/') + '   ' + L(ROOT + 'projects/mountain-lakes-2019-2025/', 'mountain-lakes-2019-2025/') + '   sindh-flood-labels/ (not public yet)'; },
      'cat about.txt': function () { return 'Floods, rivers and mountain lakes in Pakistan. Earth Engine and Python for the analysis, PyTorch for the models, and web apps so the results get used. I also edit The Forward Review and teach maths.'; },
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
      var m = { floods: ROOT + 'projects/sindh-floods-2022/', 'sindh-floods-2022': ROOT + 'projects/sindh-floods-2022/', lakes: ROOT + 'projects/mountain-lakes-2019-2025/', 'mountain-lakes-2019-2025': ROOT + 'projects/mountain-lakes-2019-2025/' };
      var k = (arg || '').replace(/\/$/, ''); if (m[k]) { setTimeout(function () { location.href = m[k]; }, 350); return 'opening ' + k + '…'; }
      return null;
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
      else if (parts[0] === 'open' || parts[0] === 'cd') res = opener(parts[1] && parts[1].replace(/^work\//, '')) || 'no such project. try: open floods, open lakes';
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
