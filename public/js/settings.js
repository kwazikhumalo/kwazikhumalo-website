/* KHUMALO — Settings page: appearance (automatic, light or dark) and refreshing the app. */
(function () {
  'use strict';
  var root = document.documentElement, radios = [].slice.call(document.querySelectorAll('input[name=theme]'));
  radios.forEach(function (r) {
    r.checked = r.value === (window.KHTheme ? KHTheme.get() : 'light');
    r.addEventListener('change', function () { if (window.KHTheme) KHTheme.set(r.value); });
  });
  var yr = document.getElementById('yr2'); if (yr) yr.textContent = new Date().getFullYear();
  var up = document.getElementById('appUpdate'), ver = document.getElementById('appVer');
  if (up) up.addEventListener('click', function () {
    ver.textContent = 'Checking…';
    var done = function () { location.reload(); };
    if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then(function (r) { return r ? r.update() : null; }).then(done, done);
    else done();
  });
})();
