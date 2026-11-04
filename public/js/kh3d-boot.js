/* KHUMALO — loads the 3D (js/kh3d.js, ~150 KB compressed) only on pages that have a 3D element,
   only when the device has WebGL 2, and only after the page has finished loading.
   Without it, the flat wordmark and paint swatch stay in place. */
(function () {
  'use strict';
  if (!document.querySelector('[data-kh3d]')) return;
  try {
    var c = document.createElement('canvas');
    if (!c.getContext('webgl2')) return;
  } catch (e) { return; }
  if (navigator.connection && navigator.connection.saveData) return;
  function load() {
    var s = document.createElement('script'); s.src = 'js/kh3d.js'; s.async = true; document.head.appendChild(s);
  }
  var root = document.documentElement;
  function ready() {  // after the page has loaded and the app's welcome screen has finished
    if (root.classList.contains('app-launch')) {
      var mo = new MutationObserver(function () { if (!root.classList.contains('app-launch')) { mo.disconnect(); setTimeout(load, 120); } });
      mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    } else setTimeout(load, 60);
  }
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
