/* KHUMALO — thank-you page: show the enquiry reference passed in the address (#ref-KH-XXXX). */
(function () {
  var m = (location.hash || '').match(/^#ref-([A-Za-z0-9-]{4,40})$/), el = document.getElementById('thanksRef');
  if (m && el) { el.querySelector('span').textContent = m[1]; el.hidden = false; }
})();
