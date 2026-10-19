/* KHUMALO — events calendar: filter by kind, and hide events that have finished since the page was built. */
(function () {
  'use strict';
  var list = document.getElementById('evList');
  if (!list) return;
  var items = [].slice.call(list.querySelectorAll('.ev')), today = new Date().toISOString().slice(0, 10);
  var count = document.getElementById('evCount'), none = document.getElementById('evNone');
  var btns = [].slice.call(document.querySelectorAll('.ev-f'));
  items.forEach(function (li) { if (li.getAttribute('data-last') < today) li.remove(); });
  items = items.filter(function (li) { return li.isConnected; });
  function show(f) {
    var n = 0;
    items.forEach(function (li) { var on = f === 'all' || li.getAttribute('data-cat').split(' ').indexOf(f) >= 0; li.hidden = !on; if (on) n++; });
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === f)); });
    count.textContent = n + (n === 1 ? ' upcoming event' : ' upcoming events');
    none.hidden = n > 0;
    try { sessionStorage.setItem('kh.evf', f); } catch (e) {}
  }
  btns.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-f')); }); });
  var start = 'all'; try { start = sessionStorage.getItem('kh.evf') || 'all'; } catch (e) {}
  if (/^#(intl|local|motorsport)$/.test(location.hash)) start = location.hash.slice(1);
  show(start);
})();
