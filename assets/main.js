/* 个人站交互 · v4.1 丝滑性能重制版
   - 统一 rAF 驱动所有指针交互（磁吸光标 / 卡片微倾 / 聚光 / 视差），彻底消除强制回流与卡顿
   - 卡片 3D 倾角按尺寸克制收敛（大面板仅 ~1.2° 呼吸感，小卡片 ~2.6°），阻尼平滑回正
   - 保留全部彩蛋：终端启动 / QQ 暗号 / NOTE-003 切换 / 跨年遥测与等高线脉冲 */

(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= 时钟 ================= */
  var clock = document.getElementById('clock');
  function tick() {
    if (!clock) return;
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, '0'); };
    clock.textContent = p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  tick();
  setInterval(tick, 1000);

  /* ================= 逐字浮现 ================= */
  var splitEls = [].slice.call(document.querySelectorAll('[data-split]'));

  splitEls.forEach(function (el) {
    var text = el.textContent.trim();
    el.textContent = '';
    Array.prototype.forEach.call(text, function (ch, i) {
      var s = document.createElement('span');
      s.textContent = ch;
      s.style.animationDelay = (i * 0.032).toFixed(3) + 's';
      el.appendChild(s);
    });
  });

  function playSplit() {
    splitEls.forEach(function (el) { el.classList.add('play'); });
  }

  /* ================= 卡片入场 ================= */
  var panels = [].slice.call(
    document.querySelectorAll('.panel, .footer, .work-card, .contact-card')
  );

  if (!('IntersectionObserver' in window) || reduce) {
    panels.forEach(function (p) { p.classList.add('in'); });
    window.__revealOK = true;
  } else {
    var seq = 0;
    var resetSeqTimer = null;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var delay = Math.min(seq++, 4) * 35;
        io.unobserve(el);
        setTimeout(function () { el.classList.add('in'); }, delay);
      });
      clearTimeout(resetSeqTimer);
      resetSeqTimer = setTimeout(function () { seq = 0; }, 140);
    }, { rootMargin: '0px 0px 90px 0px', threshold: 0.01 });

    panels.forEach(function (p) { io.observe(p); });
    window.__revealOK = true;
  }

  /* ================= 悬停扫描线 & 取景标 ================= */
  Array.prototype.forEach.call(
    document.querySelectorAll('.shot, .updates li, .work-card, .contact-card'),
    function (el) {
      var s = document.createElement('i');
      s.className = 'scan';
      el.appendChild(s);
    }
  );

  Array.prototype.forEach.call(document.querySelectorAll('.work-thumb'), function (t) {
    var a = document.createElement('span');
    a.className = 'aim';
    t.appendChild(a);
  });

  /* ================= 滚动进度 ================= */
  var bar = document.getElementById('scrollBar');
  var scrollTicking = false;

  function updateBar() {
    scrollTicking = false;
    if (!bar) return;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(window.scrollY / h, 1) : 0;
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }
  window.addEventListener('scroll', function () {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(updateBar);
  }, { passive: true });
  window.addEventListener('resize', updateBar);
  updateBar();

  /* ================= 启动遮罩 ================= */
  var boot = document.getElementById('boot');
  var bootLog = document.getElementById('bootLog');
  var bootDone = false;
  var bootReady = false;
  var bootTimer = null;

  var BOOT_LINES = [
    ['INIT', 'survey protocol v4.0 // 2026 → 2027'],
    ['OK',   'host migrated · lnsn-up.github.io'],
    ['OK',   'grid calibrated · 40px'],
    ['OK',   'contour flow mounted · epoch pulse ready'],
    ['OK',   'offline work modules · 07 verified'],
    ['INFO', 'indexing cards & note-003 ...'],
    ['OK',   'renderer ready'],
    ['DONE', '2027 handover standby · waiting for operator']
  ];

  function finishBoot(fast) {
    if (bootDone) return;
    bootDone = true;
    try { sessionStorage.setItem('boot-seen', '1'); } catch (e) {}
    if (boot) {
      boot.classList.add('is-out');
      setTimeout(function () {
        if (boot && boot.parentNode) boot.parentNode.removeChild(boot);
      }, fast ? 60 : 480);
    }
    setTimeout(function () {
      playSplit();
      initPointerSystem();
    }, fast ? 0 : 220);
  }

  function renderLine(animate) {
    var line = BOOT_LINES[bootLog.childElementCount];
    if (!line) return;
    var span = document.createElement('span');
    span.className = 'ln';
    if (!animate) {
      span.style.animation = 'none';
      span.style.opacity = '1';
    }
    span.innerHTML = '<b>[' + line[0] + ']</b>   ' + line[1];
    bootLog.appendChild(span);
  }

  function flushLines() {
    if (bootTimer) { clearInterval(bootTimer); bootTimer = null; }
    while (bootLog.childElementCount < BOOT_LINES.length) renderLine(false);
  }

  function showReady() {
    if (bootReady || !boot) return;
    bootReady = true;
    var el = document.createElement('div');
    el.className = 'boot-ready';
    el.innerHTML = '<span class="k">ENTER</span> PRESS TO CONTINUE';
    boot.appendChild(el);
  }

  function advance() {
    if (bootDone) return;
    if (!bootReady) { flushLines(); showReady(); return; }
    finishBoot(false);
  }

  var bootSeen = false;
  try {
    var _r = document.referrer || '';
    bootSeen = (!!_r && _r.indexOf(location.host) !== -1) ||
               sessionStorage.getItem('boot-seen') === '1';
  } catch (e) {}

  if (!boot || reduce || bootSeen) {
    bootDone = true;
    window.__bootOK = true;
    if (boot && boot.parentNode) boot.parentNode.removeChild(boot);
    playSplit();
    initPointerSystem();
  } else {
    window.__bootOK = true;
    bootTimer = setInterval(function () {
      if (bootLog.childElementCount >= BOOT_LINES.length) {
        clearInterval(bootTimer);
        bootTimer = null;
        setTimeout(showReady, 280);
        return;
      }
      renderLine(true);
    }, 72);

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.keyCode === 13) {
        e.preventDefault();
        advance();
      }
    });

    boot.addEventListener('click', function () { advance(); });
  }

  /* ================= 统一指针与动效系统（零布局抖动） =================
     把磁吸光标、卡片克制微倾、聚光与头图视差合并进同一个 rAF 循环：
     - pointermove 阶段只记录坐标，不做任何 getBoundingClientRect() 或 DOM 写入
     - 矩形仅在 pointerenter / scroll / resize 时缓存一次
     - 大卡片微倾按对角线尺寸自动压低（±1.2° 级别），小卡片 ±2.6°，阻尼插值丝滑回正 */
  function initPointerSystem() {
    if (window.__pointerSystemReady) return;
    if (reduce) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    window.__pointerSystemReady = true;

    /* 1. 磁吸准星光标 */
    var frame = document.createElement('div');
    frame.className = 'cursor-frame';
    frame.innerHTML = '<i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i>';

    var dot = document.createElement('div');
    dot.className = 'cursor-dot';

    document.body.appendChild(frame);
    document.body.appendChild(dot);
    root.classList.add('has-cursor');

    var IDLE = 24;
    var mx = window.innerWidth * 0.5;
    var my = window.innerHeight * 0.5;
    var fx = mx, fy = my;
    var fw = IDLE, fh = IDLE;
    var cursorVisible = false;

    var curTarget = null;
    var curRect = null;

    var CURSOR_SEL = [
      '[data-magnetic-cursor]',
      'a[href]',
      'button',
      '[role="button"]',
      'input:not([type="hidden"])',
      'textarea',
      'select',
      'summary',
      '[tabindex]:not([tabindex="-1"])'
    ].join(',');

    function measureTarget() {
      if (!curTarget) { curRect = null; return; }
      var r = curTarget.getBoundingClientRect();
      curRect = {
        cx: r.left + r.width * 0.5,
        cy: r.top + r.height * 0.5,
        w: Math.round(r.width + 10),
        h: Math.round(r.height + 8)
      };
    }

    /* 2. 卡片微倾与聚光状态池 */
    var cardStates = [];
    var activeCards = [];
    var cardMap = new WeakMap();

    Array.prototype.forEach.call(
      document.querySelectorAll('.panel, .work-card, .contact-card'),
      function (el) {
        var isCompact = el.classList.contains('work-card') || el.classList.contains('contact-card');
        var st = {
          el: el,
          isCompact: isCompact,
          hover: false,
          rect: null,
          maxDeg: isCompact ? 2.6 : 1.15,
          rx: 0, ry: 0,
          trx: 0, try: 0,
          spotX: 0, spotY: 0,
          active: false
        };
        cardStates.push(st);
        cardMap.set(el, st);

        el.addEventListener('pointerenter', function (e) {
          if (e.pointerType && e.pointerType !== 'mouse') return;
          st.hover = true;
          var r = el.getBoundingClientRect();
          /* 用当前未大角度旋转的尺寸估算微倾上限，按卡片最大边反比收敛，确保大卡片绝不歪斜 */
          var maxDim = Math.max(r.width || 300, r.height || 200);
          st.maxDeg = isCompact
            ? Math.min(2.8, 900 / maxDim)
            : Math.min(1.25, 520 / maxDim);
          st.rect = { left: r.left, top: r.top, width: r.width || 1, height: r.height || 1 };
          if (!st.active) {
            st.active = true;
            activeCards.push(st);
          }
          wake();
        }, { passive: true });

        el.addEventListener('pointerleave', function () {
          st.hover = false;
          st.trx = 0;
          st.try = 0;
          wake();
        }, { passive: true });
      }
    );

    /* 3. 顶部氛围图轻量视差 */
    var banner = document.querySelector('.banner');
    var bannerRect = null;
    var bannerHover = false;
    var bx = 0, by = 0, tbx = 0, tby = 0;

    if (banner) {
      banner.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        bannerHover = true;
        var r = banner.getBoundingClientRect();
        bannerRect = { left: r.left, top: r.top, width: r.width || 1, height: r.height || 1 };
        wake();
      }, { passive: true });

      banner.addEventListener('pointerleave', function () {
        bannerHover = false;
        tbx = 0;
        tby = 0;
        wake();
      }, { passive: true });
    }

    /* 4. 统一 rAF 循环（空闲时自动休眠，零空转） */
    var rafId = null;
    function wake() {
      if (rafId == null) rafId = requestAnimationFrame(step);
    }

    function step() {
      rafId = null;
      var keepGoing = false;

      /* 光标点（紧跟）与外框（顺滑阻尼） */
      if (cursorVisible) {
        dot.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px,0)';

        var tx = curRect ? curRect.cx : mx;
        var ty = curRect ? curRect.cy : my;
        var tw = curRect ? curRect.w : IDLE;
        var th = curRect ? curRect.h : IDLE;

        var easePos = curRect ? 0.28 : 0.36;
        fx += (tx - fx) * easePos;
        fy += (ty - fy) * easePos;
        fw += (tw - fw) * 0.26;
        fh += (th - fh) * 0.26;

        frame.style.transform =
          'translate3d(' + (fx - fw * 0.5).toFixed(1) + 'px,' + (fy - fh * 0.5).toFixed(1) + 'px,0)';
        frame.style.width = fw.toFixed(1) + 'px';
        frame.style.height = fh.toFixed(1) + 'px';

        if (
          Math.abs(tx - fx) > 0.15 ||
          Math.abs(ty - fy) > 0.15 ||
          Math.abs(tw - fw) > 0.2 ||
          Math.abs(th - fh) > 0.2
        ) {
          keepGoing = true;
        }
      }

      /* 卡片克制微倾 + 聚光 */
      for (var i = activeCards.length - 1; i >= 0; i--) {
        var st = activeCards[i];
        if (st.hover && st.rect) {
          var relX = mx - st.rect.left;
          var relY = my - st.rect.top;
          var nx = Math.max(-1, Math.min(1, (relX / st.rect.width) * 2 - 1));
          var ny = Math.max(-1, Math.min(1, (relY / st.rect.height) * 2 - 1));
          st.try = nx * st.maxDeg;
          st.trx = -ny * st.maxDeg;
          st.el.style.setProperty('--mx', relX.toFixed(0) + 'px');
          st.el.style.setProperty('--my', relY.toFixed(0) + 'px');
        }

        st.rx += (st.trx - st.rx) * 0.16;
        st.ry += (st.try - st.ry) * 0.16;

        if (!st.hover && Math.abs(st.rx) < 0.015 && Math.abs(st.ry) < 0.015) {
          st.rx = 0;
          st.ry = 0;
          st.el.style.setProperty('--rx', '0deg');
          st.el.style.setProperty('--ry', '0deg');
          st.active = false;
          activeCards.splice(i, 1);
        } else {
          st.el.style.setProperty('--rx', st.rx.toFixed(3) + 'deg');
          st.el.style.setProperty('--ry', st.ry.toFixed(3) + 'deg');
          keepGoing = true;
        }
      }

      /* 头图视差 */
      if (banner) {
        if (bannerHover && bannerRect) {
          var bdx = (mx - (bannerRect.left + bannerRect.width * 0.5)) / bannerRect.width;
          var bdy = (my - (bannerRect.top + bannerRect.height * 0.5)) / bannerRect.height;
          tbx = Math.max(-1, Math.min(1, bdx)) * 9;
          tby = Math.max(-1, Math.min(1, bdy)) * 5;
        }
        bx += (tbx - bx) * 0.14;
        by += (tby - by) * 0.14;
        if (bannerHover || Math.abs(tbx - bx) > 0.05 || Math.abs(tby - by) > 0.05) {
          banner.style.setProperty('--bx', bx.toFixed(2) + 'px');
          banner.style.setProperty('--by', by.toFixed(2) + 'px');
          keepGoing = true;
        }
      }

      if (keepGoing) rafId = requestAnimationFrame(step);
    }

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
      if (!cursorVisible) {
        cursorVisible = true;
        fx = mx;
        fy = my;
        root.classList.add('cursor-in');
      }
      wake();
    }, { passive: true });

    document.addEventListener('pointerover', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var node = e.target;
      if (!(node instanceof Element)) return;
      var hit = node.closest(CURSOR_SEL);
      if (hit !== curTarget) {
        curTarget = hit;
        measureTarget();
        wake();
      }
    }, true);

    document.addEventListener('pointerout', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!curTarget) return;
      var next = e.relatedTarget;
      if (next instanceof Node && curTarget.contains(next)) return;
      curTarget = null;
      curRect = null;
      wake();
    }, true);

    function invalidateRects() {
      if (curTarget) measureTarget();
      for (var i = 0; i < activeCards.length; i++) {
        if (activeCards[i].hover) {
          var r = activeCards[i].el.getBoundingClientRect();
          activeCards[i].rect = { left: r.left, top: r.top, width: r.width || 1, height: r.height || 1 };
        }
      }
      if (banner && bannerHover) {
        var br = banner.getBoundingClientRect();
        bannerRect = { left: br.left, top: br.top, width: br.width || 1, height: br.height || 1 };
      }
      wake();
    }

    var invTicking = false;
    window.addEventListener('scroll', function () {
      if (invTicking) return;
      invTicking = true;
      requestAnimationFrame(function () {
        invTicking = false;
        invalidateRects();
      });
    }, { passive: true });
    window.addEventListener('resize', invalidateRects);

    document.addEventListener('mouseleave', function () {
      cursorVisible = false;
      curTarget = null;
      curRect = null;
      root.classList.remove('cursor-in');
    });
  }

  /* ================= 导航高亮 ================= */
  var here = location.pathname.split('/').pop();
  if (!here || here.indexOf('.') === -1) here = 'index.html';

  Array.prototype.forEach.call(document.querySelectorAll('#tabs a'), function (a) {
    a.classList.toggle('active', a.getAttribute('href') === here);
  });

  /* ================= QQ 解锁 ================= */
  var qqEntry = document.getElementById('qqEntry');
  var qqLock = document.getElementById('qqLock');

  if (qqEntry && qqLock) {
    /* 只存哈希，源码里没有明文：'透明人' → 91e17de */
    var ANSWER_HASH = '91e17de';
    var QQ_UIN = (function () { try { return atob('Mzk1MDI0ODE4Ng=='); } catch (e) { return ''; } })();

    var qqForm = document.getElementById('qqForm');
    var qqInput = document.getElementById('qqInput');
    var qqMsg = document.getElementById('qqMsg');
    var qqClose = document.getElementById('qqClose');

    function hashAnswer(str) {
      var h = 5381;
      for (var i = 0; i < str.length; i++) {
        h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
      }
      return h.toString(16);
    }

    function alreadyOpen() {
      try { return sessionStorage.getItem('qq-open') === '1'; } catch (e) { return false; }
    }

    function openLock() {
      qqLock.hidden = false;
      document.body.style.overflow = 'hidden';
      setTimeout(function () { if (qqInput) qqInput.focus(); }, 60);
    }

    function closeLock() {
      qqLock.hidden = true;
      document.body.style.overflow = '';
    }

    function unlockSuccess() {
      var box = qqLock.querySelector('.lock-box');
      box.innerHTML =
        '<div class="lock-head"><span>ACCESS GRANTED</span><span>QC-01</span></div>' +
        '<p class="lock-q">解锁成功。</p>' +
        '<p class="lock-result"><span>QQ</span>' + (QQ_UIN || '—') + '</p>' +
        '<a class="lock-open" href="https://wpa.qq.com/msgrd?v=3&uin=' + QQ_UIN + '&site=qq&menu=yes" target="_blank" rel="noopener">打开 QQ 对话</a>' +
        '<button class="lock-close" id="qqClose2" type="button">关闭</button>';
      box.querySelector('#qqClose2').addEventListener('click', closeLock);
      try { sessionStorage.setItem('qq-open', '1'); } catch (e) {}
    }

    qqEntry.addEventListener('click', function (e) {
      e.preventDefault();
      openLock();
      if (alreadyOpen()) unlockSuccess();
    });

    qqForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = qqInput.value.trim();
      if (!val) {
        qqMsg.textContent = '先输入答案';
        qqMsg.className = 'lock-msg err';
        return;
      }
      if (hashAnswer(val) === ANSWER_HASH) {
        qqMsg.textContent = '';
        unlockSuccess();
      } else {
        qqMsg.textContent = '答案不对，再想想';
        qqMsg.className = 'lock-msg err';
        qqLock.classList.add('shake');
        setTimeout(function () { qqLock.classList.remove('shake'); }, 380);
        qqInput.select();
      }
    });

    qqClose.addEventListener('click', closeLock);
    qqLock.addEventListener('click', function (e) {
      if (e.target === qqLock) closeLock();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !qqLock.hidden) closeLock();
    });
  }

  /* ================= NOTE-003 / NOTE-001 切换 ================= */
  (function initNoteSwitcher() {
    var quotePanel = document.getElementById('notePanel');
    var quoteText = document.getElementById('noteText');
    var quoteDate = document.getElementById('noteDate');
    var quoteId = document.getElementById('noteId');
    var quoteKicker = document.getElementById('noteKicker');
    if (!quotePanel || !quoteText) return;

    var NOTES = {
      '003': {
        text: '上学是服从性测试，高考是筛选，既然无论如何都是要经过筛选的，那服从性测试恕我不奉陪了。',
        date: '2026.12.31 → 2027',
        id: '/ NOTE-003',
        kicker: 'NYE MANIFESTO · 2026 → 2027',
        nye: true
      },
      '001': {
        text: '本质从现象内化而来，行为从现象外化而来。',
        date: '2026.10.21',
        id: '/ NOTE-001',
        kicker: '',
        nye: false
      }
    };

    var btns = quotePanel.querySelectorAll('.quote-switch button[data-note]');
    function renderNote(key) {
      var item = NOTES[key];
      if (!item) return;
      quotePanel.classList.toggle('is-nye', !!item.nye);
      if (quoteKicker) quoteKicker.hidden = !item.kicker;
      if (quoteDate) quoteDate.textContent = item.date;
      if (quoteId) quoteId.textContent = item.id;

      quoteText.classList.remove('play');
      quoteText.textContent = '';
      Array.prototype.forEach.call(item.text, function (ch, i) {
        var s = document.createElement('span');
        s.textContent = ch;
        s.style.animationDelay = (i * 0.02).toFixed(3) + 's';
        quoteText.appendChild(s);
      });
      requestAnimationFrame(function () {
        quoteText.classList.add('play');
      });

      Array.prototype.forEach.call(btns, function (b) {
        var on = b.getAttribute('data-note') === key;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }

    Array.prototype.forEach.call(btns, function (btn) {
      btn.addEventListener('click', function () {
        renderNote(btn.getAttribute('data-note'));
      });
    });
  })();

  /* ================= 2026 → 2027 跨年遥测与等高线脉冲 ================= */
  (function initEpoch2027() {
    var clockEl = document.getElementById('epochClock');
    var badgeEl = document.getElementById('epochBadge');
    var pctEl = document.getElementById('epochPct');
    var fillEl = document.getElementById('epochFill');
    var labelEl = document.getElementById('epochLabel');
    var statusEl = document.getElementById('epochStatus');
    var pingBtn = document.getElementById('epochPing');
    var bannerTag = document.getElementById('bannerEpoch');

    var TARGET_2027 = Date.parse('2027-01-01T00:00:00+08:00');
    var START_2026 = Date.parse('2026-01-01T00:00:00+08:00');
    var END_2027 = Date.parse('2028-01-01T00:00:00+08:00');
    var crossedOnce = false;

    function pad(n) { return String(n).padStart(2, '0'); }

    function updateEpoch() {
      var now = Date.now();
      var diff = TARGET_2027 - now;

      if (diff > 0) {
        var totalSec = Math.floor(diff / 1000);
        var d = Math.floor(totalSec / 86400);
        var h = Math.floor((totalSec % 86400) / 3600);
        var m = Math.floor((totalSec % 3600) / 60);
        var s = totalSec % 60;
        var str = d > 0
          ? 'T-' + d + 'D ' + pad(h) + ':' + pad(m) + ':' + pad(s)
          : 'T-' + pad(h) + ':' + pad(m) + ':' + pad(s);
        var pct = Math.min(99.99, Math.max(0, ((now - START_2026) / (TARGET_2027 - START_2026)) * 100));

        if (clockEl) clockEl.textContent = str;
        if (badgeEl) badgeEl.textContent = '2026 → 2027';
        if (labelEl) labelEl.textContent = '2026 ELAPSED';
        if (pctEl) pctEl.textContent = pct.toFixed(2) + '%';
        if (fillEl) fillEl.style.width = pct.toFixed(2) + '%';
      } else {
        if (!crossedOnce) {
          crossedOnce = true;
          if (typeof window.triggerEpochPulse === 'function') window.triggerEpochPulse();
        }
        var elapsed = Math.floor((now - TARGET_2027) / 1000);
        var ed = Math.floor(elapsed / 86400);
        var eh = Math.floor((elapsed % 86400) / 3600);
        var em = Math.floor((elapsed % 3600) / 60);
        var es = elapsed % 60;
        var eStr = 'T+' + ed + 'D ' + pad(eh) + ':' + pad(em) + ':' + pad(es);
        var pct27 = Math.min(100, Math.max(0, ((now - TARGET_2027) / (END_2027 - TARGET_2027)) * 100));

        if (clockEl) clockEl.textContent = eStr;
        if (badgeEl) badgeEl.textContent = 'EPOCH 2027';
        if (labelEl) labelEl.textContent = '2027 PROGRESS';
        if (pctEl) pctEl.textContent = pct27.toFixed(2) + '%';
        if (fillEl) fillEl.style.width = Math.max(2, pct27).toFixed(2) + '%';
      }
    }

    function firePulse(ev) {
      var x = ev && typeof ev.clientX === 'number' ? ev.clientX : window.innerWidth * 0.5;
      var y = ev && typeof ev.clientY === 'number' ? ev.clientY : window.innerHeight * 0.35;
      if (typeof window.triggerEpochPulse === 'function') window.triggerEpochPulse(x, y);
      if (statusEl) {
        var prev = statusEl.getAttribute('data-default') || statusEl.textContent;
        statusEl.setAttribute('data-default', prev);
        statusEl.textContent = 'PULSE SENT · HELLO 2027';
        statusEl.style.color = 'var(--accent)';
        clearTimeout(statusEl._t);
        statusEl._t = setTimeout(function () {
          statusEl.textContent = prev;
          statusEl.style.color = '';
        }, 2200);
      }
    }

    if (clockEl || bannerTag) {
      updateEpoch();
      setInterval(updateEpoch, 1000);
    }
    if (pingBtn) pingBtn.addEventListener('click', firePulse);
    if (bannerTag) bannerTag.addEventListener('click', firePulse);
  })();

})();
