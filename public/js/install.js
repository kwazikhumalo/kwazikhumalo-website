/* KHUMALO — install page: offer the browser's install prompt where it exists (Android, desktop
   Chrome and Edge), show the right steps for the visitor's device, and say so when already installed. */
(function () {
  'use strict';
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  var ua = navigator.userAgent || '', ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var done = document.getElementById('installDone'), ready = document.getElementById('installReady'), btn = document.getElementById('installBtn'), msg = document.getElementById('installMsg');
  if (standalone) { done.hidden = false; return; }
  var first = document.getElementById(ios ? 'stepsIos' : 'stepsAndroid');
  if (first && first.parentNode.firstElementChild !== first) first.parentNode.insertBefore(first, first.parentNode.firstElementChild);
  var deferred = window.KH && window.KH.installPrompt;
  var show = function (e) { deferred = e; ready.hidden = false; };
  if (deferred) show(deferred);
  document.addEventListener('kh:installable', function (e) { show(e.detail); });
  btn.addEventListener('click', function () {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.then(function (c) { msg.textContent = c.outcome === 'accepted' ? 'Installing. Look for the Khumalo crest on your home screen.' : 'No problem. You can install it any time from this page.'; deferred = null; if (c.outcome === 'accepted') ready.hidden = true; });
  });
  window.addEventListener('appinstalled', function () { ready.hidden = true; done.hidden = false; });
})();
