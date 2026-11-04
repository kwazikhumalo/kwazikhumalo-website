/* KHUMALO — Our first car: show the chosen paint, large, with its suggested pairing. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  document.querySelectorAll('input[name="paint"]').forEach(function (r) {
    r.addEventListener('change', function () {
      var d = r.dataset;
      $('palBig').style.setProperty('--c', d.hex);
      $('palName').textContent = d.name;
      $('palSub').textContent = d.sub;
      $('palL').style.setProperty('--c', d.lhex); $('palLn').textContent = d.leather + ' leather';
      $('palM').style.setProperty('--c', d.mhex); $('palMn').textContent = d.metal + ' accents';
    });
  });
})();
