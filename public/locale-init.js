/* Resolve language before React renders. Content and DB values remain untouched. */
(function () {
  var key = 'record-archive-locale', supported = ['ko', 'ja', 'en'];
  function valid(value) { return supported.indexOf(value) !== -1; }
  function browserLocale() {
    var languages = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    for (var i = 0; i < languages.length; i++) {
      var code = String(languages[i]).toLowerCase().split(/[-_]/)[0];
      if (valid(code)) return code;
    }
    return 'en';
  }
  var saved = null;
  try { saved = localStorage.getItem(key); } catch (_) {}
  var explicit = valid(saved), locale = explicit ? saved : browserLocale();
  function apply() {
    document.documentElement.lang = locale;
    document.documentElement.dataset.locale = locale;
    window.dispatchEvent(new Event('archive-locale-change'));
  }
  window.archiveLocale = {
    getLocale: function () { return locale; },
    setLocale: function (value) {
      if (!valid(value)) return;
      locale = value; explicit = true;
      try { localStorage.setItem(key, value); } catch (_) {}
      apply();
    }
  };
  window.addEventListener('storage', function (event) {
    if (event.key !== key && event.key !== null) return;
    explicit = valid(event.newValue); locale = explicit ? event.newValue : browserLocale(); apply();
  });
  window.addEventListener('languagechange', function () {
    if (!explicit) { locale = browserLocale(); apply(); }
  });
  apply();
})();
