// <head> で同期的に読み込み、初回描画の前にテーマを決める（ちらつき防止）。
// theme-color の色は style.css の --surface と同じ値に揃える。
(function () {
  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  var theme = saved === 'light' || saved === 'dark'
    ? saved
    : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#202123' : '#EFEFF1');
})();
