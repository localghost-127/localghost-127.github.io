(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* ---------- typed commands, then reveal their output ---------- */
  function outputsAfter(cmd) {
    var out = [], el = cmd.nextElementSibling;
    while (el && !el.classList.contains('cmd')) { if (el.classList.contains('reveal')) out.push(el); el = el.nextElementSibling; }
    return out;
  }
  var cmds = Array.prototype.slice.call(document.querySelectorAll('.cmd'));
  function showAll(cmd) { outputsAfter(cmd).forEach(function (e) { e.classList.add('on'); }); }
  if (false) {
    cmds.forEach(showAll);
  } else {
    cmds.forEach(function (cmd) {
      var t = cmd.querySelector('.typed');
      if (t) { t.dataset.full = t.textContent; t.textContent = ''; }
    });
    var pending = cmds.slice();
    function run(cmd, instant) {
      var t = cmd.querySelector('.typed');
      if (!t || instant) { if (t) t.textContent = t.dataset.full; showAll(cmd); return; }
      var full = t.dataset.full, i = 0;
      (function step() {
        i++; t.textContent = full.slice(0, i);
        if (i < full.length) setTimeout(step, 22 + Math.random() * 30);
        else setTimeout(function () { showAll(cmd); }, 140);
      })();
    }
    var ticking = false;
    function check() {
      ticking = false;
      var vh = window.innerHeight;
      pending = pending.filter(function (cmd) {
        var r = cmd.getBoundingClientRect();
        if (r.bottom < 0) { run(cmd, true); return false; }      // jumped past it: show at once
        if (r.top < vh * 0.94) { run(cmd, false); return false; } // on screen: type it
        return true;
      });
      if (!pending.length) { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); }
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(check); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('hashchange', onScroll);
    check();
  }

  /* ---------- dot portrait ---------- */
  var cv = document.getElementById('dots');
  if (cv && window.DOTS) {
    var ctx = cv.getContext('2d'), N = DOTS.n, raw = DOTS.d, dots = [], size = 0, dpr = 1;
    var ink = [214, 221, 219], flood = [56, 197, 236];
    for (var k = 0; k < raw.length; k += 3) dots.push({ v: raw[k] / 9, i: raw[k + 1], j: raw[k + 2], sx: Math.random(), sy: Math.random(), ox: 0, oy: 0 });
    var mouse = { x: -1e4, y: -1e4 }, start = performance.now(), running = false, visible = true;
    function resize() {
      var r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = r.width; cv.width = Math.round(size * dpr); cv.height = Math.round(size * dpr);
    }
    function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3); }
    function draw(now) {
      var cell = size / N, el = (now - start) / 1000, sweep = (el * 0.9) % (Math.PI * 2), c = size / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
      for (var n = 0; n < dots.length; n++) {
        var d = dots[n], hx = (d.i + 0.5) * cell, hy = (d.j + 0.5) * cell;
        var dist = Math.hypot(hx - c, hy - c) / c;
        var p = ease((el - 0.15 - dist * 0.7 - d.sx * 0.35) / 1.1);
        var x = reduce ? hx : hx + (d.sx * size - hx) * (1 - p), y = reduce ? hy : hy + (d.sy * size - hy) * (1 - p);
        if (true) {
          var mx = hx - mouse.x, my = hy - mouse.y, md = Math.hypot(mx, my), R = size * 0.16, tx = 0, ty = 0;
          if (md < R && md > 0.01) { var f = (1 - md / R) * size * 0.07; tx = mx / md * f; ty = my / md * f; }
          d.ox += (tx - d.ox) * 0.12; d.oy += (ty - d.oy) * 0.12; x += d.ox; y += d.oy;
        }
        var a = Math.atan2(hy - c, hx - c); if (a < 0) a += Math.PI * 2;
        var lag = sweep - a; if (lag < 0) lag += Math.PI * 2;
        var glow = p < 1 ? 0 : 0.55 * Math.max(0, 1 - lag / 0.7);
        var col = [0, 1, 2].map(function (q) { return Math.round(ink[q] + (flood[q] - ink[q]) * glow); });
        ctx.fillStyle = 'rgb(' + col.join(',') + ')';
        ctx.globalAlpha = reduce ? p : 0.35 + 0.65 * Math.min(1, p * 1.4);
        var r = Math.max(0.35, d.v * cell * 0.56 * (1 + glow * 0.25));
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function loop(now) { if (!running) return; draw(now); requestAnimationFrame(loop); }
    function setRunning(on) { if (on && !running) { running = true; requestAnimationFrame(loop); } else if (!on) running = false; }
    resize();
    window.addEventListener('resize', function () { resize(); if (!running) draw(performance.now()); });
    cv.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    cv.addEventListener('pointerleave', function () { mouse.x = mouse.y = -1e4; });
    if (hasIO) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; setRunning(visible); }).observe(cv);
    else setRunning(true);
    document.addEventListener('visibilitychange', function () { setRunning(!document.hidden && visible); });
  }

  /* ---------- satellite pass over the flood map ---------- */
  var scene = document.getElementById('scene'), km = document.getElementById('km');
  if (scene) {
    var TOTAL = 3863, passMs = reduce ? 7000 : 4800, holdMs = reduce ? 6000 : 4200, t0 = null, active = false;
    function fmt(v) { return Math.round(v).toLocaleString('en-US'); }
    function frame(now) {
      if (!active) return;
      if (t0 === null) t0 = now;
      var t = (now - t0) % (passMs + holdMs), p = Math.min(1, t / passMs);
      var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      scene.style.setProperty('--hide', (100 - e * 100).toFixed(2) + '%');
      scene.style.setProperty('--scan', p < 1 ? '1' : '0');
      scene.style.setProperty('--satx', (72 - e * 30).toFixed(1) + '%');
      if (km) km.textContent = fmt(TOTAL * e);
      requestAnimationFrame(frame);
    }
    if (hasIO) new IntersectionObserver(function (en) {
      var on = en[0].isIntersecting;
      if (on && !active) { active = true; t0 = null; requestAnimationFrame(frame); }
      else if (!on) active = false;
    }, { threshold: 0.25 }).observe(scene);
  }
})();
