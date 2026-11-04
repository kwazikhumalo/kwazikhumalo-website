/* KHUMALO — calm piano in the background (assets/audio/piano.mp3).
   Browsers only allow sound after the visitor has tapped, clicked or pressed a key, so the
   piano fades in on the first one. The Music button turns it off or on, and the choice is
   remembered (kh.music). Between pages it carries on from where it was (kh.musicAt). */
(function () {
  'use strict';
  var btn = document.getElementById('musicBtn'); if (!btn) return;
  var store = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  var sess = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };
  var VOL = 0.32, audio = new Audio('assets/audio/piano.mp3'), playing = false, fadeT = 0;
  audio.loop = true; audio.preload = 'none'; audio.volume = 0;

  function fade(to, ms, done) {
    cancelAnimationFrame(fadeT);
    var from = audio.volume, t0 = performance.now();
    (function step(now) {
      var k = Math.min(1, (now - t0) / ms);
      audio.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k < 1) fadeT = requestAnimationFrame(step); else if (done) done();
    })(t0);
  }
  function show() { btn.setAttribute('aria-pressed', playing ? 'true' : 'false'); btn.classList.toggle('on', playing); }
  function start() {
    if (playing) return Promise.resolve();
    var at = parseFloat(sess('kh.musicAt') || '0');
    if (at && !audio.currentTime) { try { audio.currentTime = at; } catch (e) {} }
    return audio.play().then(function () { playing = true; show(); fade(VOL, at ? 1500 : 3500); });
  }
  function stop() { playing = false; show(); fade(0, 700, function () { audio.pause(); }); }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (playing) { stop(); store('kh.music', 'off'); } else { store('kh.music', 'on'); start().catch(function () {}); }
  });

  if (store('kh.music') !== 'off') {
    // carrying on from the last page: try straight away (allowed once the visitor has interacted with the site)
    if (sess('kh.musicAt')) start().catch(function () {});
    var first = function (e) {
      if (e.target && e.target.closest && e.target.closest('#musicBtn')) return;
      off(); if (store('kh.music') !== 'off') start().catch(function () {});
    };
    var off = function () { ['pointerdown', 'keydown'].forEach(function (t) { removeEventListener(t, first, true); }); };
    ['pointerdown', 'keydown'].forEach(function (t) { addEventListener(t, first, true); });
  }
  addEventListener('pagehide', function () { if (playing) sess('kh.musicAt', String(audio.currentTime)); else sess('kh.musicAt', ''); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing) audio.pause(); else if (!document.hidden && playing) audio.play().catch(function () {}); });
  show();
})();
