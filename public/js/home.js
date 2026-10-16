/* KHUMALO — home page: the opening film and the atelier preview. */
(function () {
  'use strict';
  var KH = window.KH;

  /* Opening: the light-line silhouette glows, then the studio film dissolves in. */
  var film = document.getElementById('film'), v = document.getElementById('filmVideo'), tog = document.getElementById('filmToggle');
  if (film && v) {
    var pauseIcon = tog.innerHTML, playIcon = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z"/></svg>';
    var setBtn = function (playing) { tog.innerHTML = playing ? pauseIcon : playIcon; tog.setAttribute('aria-label', playing ? 'Pause film' : 'Play film'); };
    var started = false, wantPlay = !KH.reduce;
    v.addEventListener('playing', function () { if (!started) { started = true; setTimeout(function () { film.classList.add('playing'); }, 1300); } });
    setTimeout(function () { film.classList.add('playing'); }, KH.reduce ? 0 : 3800); /* poster takes over if the film can't play */
    var saveData = navigator.connection && navigator.connection.saveData;
    v.src = (window.innerWidth < 900 || saveData) ? v.dataset.srcSmall : v.dataset.src;
    if (saveData) wantPlay = false;
    if (wantPlay) { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () { wantPlay = false; setBtn(false); }); } else setBtn(false);
    tog.addEventListener('click', function () {
      if (v.paused) { wantPlay = true; v.play().catch(function () {}); film.classList.add('playing'); setBtn(true); }
      else { wantPlay = false; v.pause(); setBtn(false); }
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) v.pause(); else if (wantPlay) v.play().catch(function () {}); });
    }, { threshold: 0.1 }).observe(film);
  }

  /* Atelier preview: real render, recoloured live. */
  var cv = document.getElementById('miniCanvas'), wrap = document.getElementById('miniPaints');
  if (cv && wrap && KH.data) {
    var paints = KH.data.atelier.groups[0].options, metals = KH.data.atelier.groups[1].options, leathers = KH.data.atelier.groups[2].options;
    var find = function (list, id) { return list.filter(function (x) { return x.id === id; })[0]; };
    var name = document.getElementById('miniName'), src = null, sel = 'studio';
    var paint = function () {
      if (!src) return; var pr = KH.data.atelier.pairings[sel] || {};
      KH.paintCar(cv, src, { paint: find(paints, sel).hex, metal: find(metals, pr.metal || 'gold').hex, leather: find(leathers, pr.leather || 'tan').hex });
    };
    paints.forEach(function (o, i) {
      var l = document.createElement('label'); l.title = o.name;
      l.innerHTML = '<input type="radio" name="miniPaint" value="' + o.id + '"' + (i ? '' : ' checked') + '><span><i style="display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:10px;border:1px solid rgba(233,228,218,.3);background:' + (o.hex || '#0d0d0d') + '"></i>' + o.name + '</span>';
      l.querySelector('input').addEventListener('change', function () { sel = o.id; name.textContent = o.name; paint(); });
      wrap.appendChild(l);
    });
    var ctx = cv.getContext('2d');
    var start = function () { KH.loadPaint().then(function (s) { src = s; paint(); }).catch(function () {}); };
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '400px' }); io.observe(cv); } else start();
  }
})();
