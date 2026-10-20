/* KHUMALO — Settings page: appearance (automatic, light or dark) and refreshing the app. */
(function () {
  'use strict';
  var root = document.documentElement, radios = [].slice.call(document.querySelectorAll('input[name=theme]'));
  var saved = null; try { saved = localStorage.getItem('kh.theme'); } catch (e) {}
  radios.forEach(function (r) {
    r.checked = r.value === (saved === 'light' || saved === 'dark' ? saved : 'auto');
    r.addEventListener('change', function () {
      if (r.value === 'auto') { root.removeAttribute('data-theme'); try { localStorage.removeItem('kh.theme'); } catch (e) {} }
      else { root.setAttribute('data-theme', r.value); try { localStorage.setItem('kh.theme', r.value); } catch (e) {} }
    });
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
