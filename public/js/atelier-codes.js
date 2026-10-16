/* KHUMALO — atelier build codes, shared by the atelier and the enquiry page.
   A code is KHA28- followed by one base-36 character per option group, in this order:
   paint, metal, leather, carbon, stitch, wood. */
(function () {
  'use strict';
  var KH = window.KH, A = KH.data.atelier, G = A.groups;
  function opt(gid, id) { var g = G.filter(function (x) { return x.id === gid; })[0]; return g.options.filter(function (o) { return o.id === id; })[0] || g.options[0]; }
  KH.atOpt = opt;
  KH.buildCode = function (s) { return 'KHA28-' + G.map(function (g) { return Math.max(0, g.options.map(function (o) { return o.id; }).indexOf(s[g.id])).toString(36); }).join(''); };
  KH.parseBuild = function (code) {
    var m = /^KHA28-([0-9a-z]{6})$/i.exec(code || ''); if (!m) return null; var s = {};
    for (var i = 0; i < G.length; i++) { var k = parseInt(m[1][i], 36); if (!G[i].options[k]) return null; s[G[i].id] = G[i].options[k].id; }
    return s;
  };
  KH.describeBuild = function (s) {
    return G.map(function (g) {
      var o = opt(g.id, s[g.id]), v = o.name;
      if (g.id === 'stitch' && o.id === 'contrast-metal') v = 'Matched to ' + opt('metal', s.metal).name.toLowerCase();
      return [g.name, v];
    });
  };
})();
