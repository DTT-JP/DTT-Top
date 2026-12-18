// テーマ切り替えと、ID のコピーだけ。
(function () {
  'use strict';

  var root = document.documentElement;
  var meta = document.querySelector('meta[name="theme-color"]');

  // ---------- テーマ ----------
  // 初期テーマは theme.js が設定済み。ここでは切り替えだけ行う。
  // theme-color は style.css の --surface と同じ値に揃える。
  function applyTheme(theme, save) {
    root.setAttribute('data-theme', theme);
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#202123' : '#EFEFF1');
    if (save) {
      try { localStorage.setItem('theme', theme); } catch (e) {}
    }
  }

  var toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    });
  }

  // 保存された設定が無いときだけ、OS の設定変更に追従する
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
    var saved = null;
    try { saved = localStorage.getItem('theme'); } catch (err) {}
    if (!saved) applyTheme(e.matches ? 'dark' : 'light', false);
  });

  // ---------- ID のコピー（data-copy を持つボタン） ----------
  var toast = document.getElementById('toast');
  var timer;

  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(function () {
      toast.classList.remove('show');
      toast.textContent = '';
    }, 2000);
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (!btn) return;
    var value = btn.getAttribute('data-copy');
    navigator.clipboard.writeText(value).then(
      function () { showToast(value + ' をコピーしました'); },
      function () { showToast('コピーできませんでした。ID: ' + value); }
    );
  });
})();
