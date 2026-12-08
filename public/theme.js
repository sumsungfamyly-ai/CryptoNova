// Тема применяется до отрисовки, чтобы не мигал тёмный фон
try {
  var t = localStorage.getItem('cs_theme') || 'dark';
  if (t === 'auto') {
    var w = window.Telegram && window.Telegram.WebApp;
    t = (w && w.colorScheme) || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  }
  document.documentElement.dataset.theme = t === 'light' ? 'light' : 'dark';
} catch (e) { /* без темы */ }
// Слабые устройства: включаем «лёгкий» режим (меньше размытий и бесконечных анимаций)
try {
  var nav = navigator;
  if ((nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4)) document.documentElement.classList.add('lite');
} catch (e) { /* без лёгкого режима */ }
