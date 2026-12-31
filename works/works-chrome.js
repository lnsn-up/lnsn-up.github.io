/* Shared TALOS Work Subpage Chrome:
   1. Dark/Light theme controller (defaults to dark to match SITE NO.001)
   2. Unified "返回作品页" navigation + theme toggle button in header */
(function () {
  'use strict';

  var STORAGE_KEY = 'talos-work-theme';
  var root = document.documentElement;

  function readTheme() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) {}
    return 'dark';
  }

  function applyTheme(theme, persist) {
    var mode = theme === 'light' ? 'light' : 'dark';
    root.setAttribute('data-work-theme', mode);
    root.setAttribute('data-theme', mode);
    if (document.body) {
      document.body.classList.toggle('dark-mode', mode === 'dark');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#08090a' : '#f8f9fa');
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, mode); } catch (e) {}
    }
    updateToggleButtons(mode);
    window.dispatchEvent(new CustomEvent('talos-theme-change', {
      detail: { theme: mode, dark: mode === 'dark' }
    }));
  }

  function updateToggleButtons(mode) {
    var btns = document.querySelectorAll('[data-talos-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      var isDark = mode === 'dark';
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('title', isDark ? '切换为浅色蓝图模式' : '切换为暗黑工业模式');
      var icon = isDark
        ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
        : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
      var label = isDark ? '浅色' : '暗黑';
      btn.innerHTML = icon + '<span>' + label + '</span>';
    }
  }

  window.isWorkDark = function () {
    return root.getAttribute('data-work-theme') !== 'light';
  };
  window.setWorkTheme = function (theme) {
    applyTheme(theme, true);
  };
  window.toggleWorkTheme = function () {
    applyTheme(window.isWorkDark() ? 'light' : 'dark', true);
  };

  function buildBackLink() {
    var a = document.createElement('a');
    a.href = '../work.html';
    a.className = 'talos-back-btn';
    a.setAttribute('title', '返回江虎个人站 · 作品页');
    a.innerHTML =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
      '<span>返回作品页</span>';
    return a;
  }

  function buildThemeBtn() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'talos-theme-btn';
    btn.setAttribute('data-talos-theme-toggle', '1');
    btn.addEventListener('click', window.toggleWorkTheme);
    return btn;
  }

  function mountChrome() {
    var current = root.getAttribute('data-work-theme') || readTheme();
    applyTheme(current, false);

    if (document.querySelector('.talos-back-btn')) {
      updateToggleButtons(current);
      return;
    }

    var header = document.querySelector('header');
    if (header) {
      /* Support both direct flex header (TALOS apps) and inner-container header (EPUB studio) */
      var row = header;
      if (header.children.length === 1 && header.firstElementChild.tagName === 'DIV') {
        row = header.firstElementChild;
      }

      var leftSlot = row.firstElementChild;
      var rightSlot = row.lastElementChild;

      if (leftSlot) {
        var back = buildBackLink();
        var sep = document.createElement('span');
        sep.className = 'talos-header-sep';
        sep.setAttribute('aria-hidden', 'true');
        leftSlot.insertBefore(sep, leftSlot.firstChild);
        leftSlot.insertBefore(back, sep);
      }

      if (rightSlot && rightSlot !== leftSlot) {
        rightSlot.appendChild(buildThemeBtn());
      } else {
        row.appendChild(buildThemeBtn());
      }
    } else {
      /* Standalone widget page (e.g. chem-equilibrium.html): prepend cohesive TALOS top bar */
      var bar = document.createElement('header');
      bar.className = 'talos-standalone-bar';
      var inner = document.createElement('div');
      inner.className = 'talos-standalone-inner';

      var left = document.createElement('div');
      left.className = 'talos-standalone-left';
      left.appendChild(buildBackLink());

      var sep2 = document.createElement('span');
      sep2.className = 'talos-header-sep';
      left.appendChild(sep2);

      var title = document.createElement('span');
      title.className = 'talos-standalone-title';
      title.textContent = document.body.getAttribute('data-work-code') || 'SITE NO.001 // WORK';
      left.appendChild(title);

      var right = document.createElement('div');
      right.className = 'talos-standalone-right';
      right.appendChild(buildThemeBtn());

      inner.appendChild(left);
      inner.appendChild(right);
      bar.appendChild(inner);
      document.body.insertBefore(bar, document.body.firstChild);
    }

    updateToggleButtons(current);
  }

  /* Apply immediately before first paint */
  applyTheme(readTheme(), false);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountChrome);
  } else {
    mountChrome();
  }
})();
