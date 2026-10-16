/* KHUMALO — eSports garage. */
(function () {
  'use strict';
  var KH = window.KH, $ = KH.$, $$ = KH.$$;
  var IMG = {
    'studio-gr86': 'assets/esports/studio-gr86.webp', 'studio-vantage': 'assets/esports/studio-vantage.webp', 'studio-m4': 'assets/esports/studio-m4.webp',
    'gr86-pair': 'assets/esports/gr86-pair.webp', 'gr86-pair-t': 'assets/esports/gr86-pair-t.webp',
    'gr86-battle': 'assets/esports/gr86-battle.webp', 'gr86-battle-t': 'assets/esports/gr86-battle-t.webp',
    'gr86-cones': 'assets/esports/gr86-cones.webp', 'gr86-cones-t': 'assets/esports/gr86-cones-t.webp',
    'gr86-hairpin': 'assets/esports/gr86-hairpin.webp', 'gr86-hairpin-t': 'assets/esports/gr86-hairpin-t.webp',
    'vantage-jump': 'assets/esports/vantage-jump.webp', 'vantage-jump-t': 'assets/esports/vantage-jump-t.webp',
    'vantage-crest': 'assets/esports/vantage-crest.webp', 'vantage-crest-t': 'assets/esports/vantage-crest-t.webp',
    'vantage-gantry': 'assets/esports/vantage-gantry.webp', 'vantage-gantry-t': 'assets/esports/vantage-gantry-t.webp',
    'vantage-front': 'assets/esports/vantage-front.webp', 'vantage-front-t': 'assets/esports/vantage-front-t.webp',
    'm4-track': 'assets/esports/m4-track.webp', 'm4-track-t': 'assets/esports/m4-track-t.webp',
    'ferrari-pass': 'assets/esports/ferrari-pass.webp', 'ferrari-pass-t': 'assets/esports/ferrari-pass-t.webp',
    'ferrari-head': 'assets/esports/ferrari-head.webp', 'ferrari-head-t': 'assets/esports/ferrari-head-t.webp',
    'ferrari-kerb': 'assets/esports/ferrari-kerb.webp', 'ferrari-kerb-t': 'assets/esports/ferrari-kerb-t.webp',
    'z4-grid': 'assets/esports/z4-grid.webp', 'z4-grid-t': 'assets/esports/z4-grid-t.webp',
    'kart': 'assets/esports/kart.webp', 'kart-t': 'assets/esports/kart-t.webp'
  };
  var cars = [
    { name: 'GR86', cls: 'Cup car', note: 'Identical cars and close, wheel-to-wheel racing. This is where racecraft is learned.', studio: 'studio-gr86', shots: ['gr86-pair', 'gr86-battle', 'gr86-cones', 'gr86-hairpin'] },
    { name: 'Vantage GT4', cls: 'GT4 · No. 64', note: 'Our Nordschleife car, in pink and teal, flying over the kerbs of the Green Hell.', studio: 'studio-vantage', shots: ['vantage-jump', 'vantage-crest', 'vantage-gantry', 'vantage-front'] },
    { name: 'M4 GT3', cls: 'GT3 · No. 64', note: 'Full GT3 machinery, number 64, in the team livery.', studio: 'studio-m4', shots: ['m4-track'] },
    { name: '296 GT3', cls: 'GT3', note: 'Stealth black, with RACERS across the windscreen.', studio: null, shots: ['ferrari-pass', 'ferrari-head', 'ferrari-kerb'] },
    { name: 'Z4 GT3', cls: 'GT3 · No. 28', note: 'Number 28 on the grid, carrying the South African flag.', studio: null, shots: ['z4-grid'] },
    { name: 'Kart', cls: 'Karting · No. 1', note: 'Where every champion starts. Number 1, in the black, sand and white Khumalo kart livery.', studio: null, shots: ['kart'] }
  ];
  var chips = $$('.rc-chip'), stage = $('#rcStage'), main = $('#rcMain'), thumbs = $('#rcThumbs'); if (!stage) return;
  var car = 0;
  function setMain(key) {
    var studio = key.indexOf('studio') === 0; stage.classList.add('swap');
    var next = new Image(); next.src = IMG[key];
    var apply = function () { main.src = next.src; stage.classList.toggle('studio', studio); main.alt = 'Khumalo eSports ' + cars[car].name + (studio ? ' livery' : ' on track'); requestAnimationFrame(function () { stage.classList.remove('swap'); }); };
    if (next.complete) apply(); else { next.onload = apply; next.onerror = apply; }
    $$('button', thumbs).forEach(function (b) { b.setAttribute('aria-current', b.dataset.k === key ? 'true' : 'false'); });
  }
  function pick(i) {
    car = i; var c = cars[i];
    chips.forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    $('#rcName').textContent = c.name; $('#rcClass').textContent = c.cls; $('#rcNote').textContent = c.note;
    var list = (c.studio ? [c.studio] : []).concat(c.shots);
    thumbs.innerHTML = '';
    list.forEach(function (k) {
      var st = k.indexOf('studio') === 0, b = document.createElement('button');
      b.type = 'button'; b.className = st ? 'studio' : ''; b.dataset.k = k; b.setAttribute('aria-label', st ? 'Show livery' : 'Show track shot');
      b.innerHTML = '<img src="' + IMG[st ? k : k + '-t'] + '" alt="" loading="lazy">';
      b.addEventListener('click', function () { setMain(k); }); thumbs.appendChild(b);
    });
    setMain(list[0]);
  }
  chips.forEach(function (b, i) { b.addEventListener('click', function () { pick(i); }); });
  $('.rc-chips').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var n = (car + (e.key === 'ArrowRight' ? 1 : -1) + chips.length) % chips.length; pick(n); chips[n].focus();
  });
  stage.addEventListener('click', function () { KH.lightbox(main.src, main.alt, 'Khumalo eSports · ' + cars[car].name); });
  pick(0);
})();
