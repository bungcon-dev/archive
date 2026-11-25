/* Runs before rendering, preventing a bright flash when a dark theme is selected. */
(function () {
  var key = 'record-archive-theme';
  var mode = 'system';
  try { var saved = localStorage.getItem(key); if (['system', 'light', 'dark'].indexOf(saved) !== -1) mode = saved; } catch (_) {}
  var media = window.matchMedia('(prefers-color-scheme: dark)');
  function apply() {
    var dark = mode === 'dark' || (mode === 'system' && media.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.themeMode = mode;
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#141612' : '#ffffff';
    window.dispatchEvent(new Event('archive-theme-change'));
  }
  window.archiveTheme = {
    getMode: function () { return mode; },
    setMode: function (value) {
      if (['system', 'light', 'dark'].indexOf(value) === -1) return;
      mode = value;
      try { localStorage.setItem(key, value); } catch (_) {}
      apply();
    }
  };
  media.addEventListener('change', function () { if (mode === 'system') apply(); });
  window.addEventListener('storage', function (event) {
    if (event.key !== key && event.key !== null) return;
    mode = ['system', 'light', 'dark'].indexOf(event.newValue) !== -1 ? event.newValue : 'system';
    apply();
  });
  apply();
})();
