/* 主页入场迷雾（rAF 节流版，避免高频 pointermove 引起掉帧）
   ------------------------------------------------------------
   进入主页时整页盖一层薄雾，鼠标（或手指）划过的地方雾散开，
   像用袖子擦掉起雾的玻璃。只在本标签页第一次进主页时出现。
   ------------------------------------------------------------ */

(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  if (!document.body) return;

  var KEY = 'fog-seen';
  try {
    if (sessionStorage.getItem(KEY) === '1') return;
    sessionStorage.setItem(KEY, '1');
  } catch (e) {}

  var W = 0, H = 0;
  var RADIUS = 145;
  var IDLE_MS = 5500;
  var HARD_MS = 20000;

  var layer = document.createElement('canvas');
  layer.className = 'fog-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  var ctx = layer.getContext('2d');
  if (!ctx) { layer.remove(); return; }

  var mask = document.createElement('canvas');
  var mctx = mask.getContext('2d');

  var fog = document.createElement('canvas');
  var fctx = fog.getContext('2d');

  var cellsX = 0, cellsY = 0, cells = null, cellW = 56, cellH = 56;
  var clearedCells = 0;
  var last = null;
  var pending = null;
  var rafId = null;
  var done = false;
  var idleTimer = null;
  var hardTimer = null;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function buildFog() {
    fog.width = W;
    fog.height = H;
    fctx.clearRect(0, 0, W, H);

    fctx.fillStyle = 'rgba(130, 138, 152, 0.40)';
    fctx.fillRect(0, 0, W, H);

    var big = Math.max(W, H);
    for (var i = 0; i < 38; i++) {
      var x = rand(-0.15, 1.15) * W;
      var y = rand(-0.15, 1.15) * H;
      var r = rand(0.10, 0.34) * big;
      var ang = rand(0, Math.PI * 2);
      var sx = rand(0.55, 1.65);
      var sy = rand(0.55, 1.65);
      var light = Math.random() > 0.42;
      var a = rand(0.045, 0.14);
      var g = fctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, light
        ? 'rgba(245, 248, 255, ' + a.toFixed(3) + ')'
        : 'rgba(56, 62, 74, ' + a.toFixed(3) + ')');
      g.addColorStop(0.55, light
        ? 'rgba(245, 248, 255, ' + (a * 0.48).toFixed(3) + ')'
        : 'rgba(56, 62, 74, ' + (a * 0.48).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');

      fctx.save();
      fctx.translate(x, y);
      fctx.rotate(ang);
      fctx.scale(sx, sy);
      fctx.fillStyle = g;
      fctx.beginPath();
      fctx.arc(0, 0, r, 0, Math.PI * 2);
      fctx.fill();
      fctx.restore();
    }

    var edge = fctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.26, W / 2, H / 2, Math.max(W, H) * 0.72);
    edge.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edge.addColorStop(1, 'rgba(92, 98, 112, 0.16)');
    fctx.fillStyle = edge;
    fctx.fillRect(0, 0, W, H);
  }

  function size() {
    W = window.innerWidth;
    H = window.innerHeight;
    layer.width = W;
    layer.height = H;
    mask.width = W;
    mask.height = H;

    cellsX = Math.ceil(W / cellW);
    cellsY = Math.ceil(H / cellH);
    cells = new Uint8Array(cellsX * cellsY);
    clearedCells = 0;

    buildFog();
    render();
  }

  function render() {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(fog, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  function markCells(x, y) {
    var x0 = Math.max(0, Math.floor((x - RADIUS * 0.6) / cellW));
    var x1 = Math.min(cellsX - 1, Math.floor((x + RADIUS * 0.6) / cellW));
    var y0 = Math.max(0, Math.floor((y - RADIUS * 0.6) / cellH));
    var y1 = Math.min(cellsY - 1, Math.floor((y + RADIUS * 0.6) / cellH));
    for (var j = y0; j <= y1; j++) {
      for (var i = x0; i <= x1; i++) {
        var k = j * cellsX + i;
        if (!cells[k]) { cells[k] = 1; clearedCells++; }
      }
    }
  }

  function erase(x, y) {
    var g = mctx.createRadialGradient(x, y, 0, x, y, RADIUS);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.52, 'rgba(255, 255, 255, 0.94)');
    g.addColorStop(0.8, 'rgba(255, 255, 255, 0.42)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    mctx.fillStyle = g;
    mctx.beginPath();
    mctx.arc(x, y, RADIUS, 0, Math.PI * 2);
    mctx.fill();
    markCells(x, y);
  }

  function dismiss() {
    if (done) return;
    done = true;
    clearTimeout(idleTimer);
    clearTimeout(hardTimer);
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('touchmove', onMove);
    layer.style.opacity = '0';
    setTimeout(function () {
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }, 1150);
  }

  function bumpIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(dismiss, IDLE_MS);
  }

  function flushErase() {
    rafId = null;
    if (done || !pending) return;
    var x = pending.x;
    var y = pending.y;
    pending = null;

    if (last) {
      var dx = x - last.x, dy = y - last.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var steps = Math.min(18, Math.max(1, Math.ceil(dist / (RADIUS * 0.34))));
      for (var i = 1; i <= steps; i++) {
        erase(last.x + dx * i / steps, last.y + dy * i / steps);
      }
    } else {
      erase(x, y);
    }

    last = { x: x, y: y };
    render();
    bumpIdle();

    var total = cellsX * cellsY;
    if (total > 0 && clearedCells / total > 0.65) dismiss();
  }

  function onMove(e) {
    if (done) return;
    var touch = e.touches && e.touches[0];
    var x = touch ? touch.clientX : e.clientX;
    var y = touch ? touch.clientY : e.clientY;
    if (x == null) return;
    pending = { x: x, y: y };
    if (!rafId) rafId = requestAnimationFrame(flushErase);
  }

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('touchmove', onMove, { passive: true });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (done) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(size, 200);
  });

  size();
  bumpIdle();
  hardTimer = setTimeout(dismiss, HARD_MS);

  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      if (!done) layer.style.opacity = '1';
    });
  });
})();
