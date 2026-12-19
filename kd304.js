/* القطمارس اليومي — أيام السنة القبطية بترتيب المرجع: شهر، ثم يوم، ثم قراءات اليوم. */
(function () {
  'use strict';
  var P = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); };
  var URLS = ['content/packs/daily_1.json','content/packs/daily_2.json','content/packs/daily_3.json','content/packs/daily_4.json','content/packs/daily_5.json','content/packs/daily_6.json','content/packs/daily_7.json','content/packs/daily_8.json','content/packs/daily_9.json','content/packs/daily_10.json','content/packs/daily_11.json','content/packs/daily_12.json'];
  function j(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  var O = null;
  var OURLS = ['content/packs/kam_1.json','content/packs/kam_2.json','content/packs/yon_1.json'];
  function loadOcc() {
    if (O) return O;
    O = Promise.all(OURLS.map(j)).then(function (ps) {
      var kam = [], yon = [];
      ps.forEach(function (p) { if (!p) return; if (p.kind === 'kamaseen' && p.sections) kam = kam.concat(p.sections); if (p.kind === 'younan' && p.sections) yon = p.sections; });
      return { kam: kam, yon: yon };
    });
    return O;
  }
  function load() {
    if (P) return P;
    P = Promise.all(URLS.map(j)).then(function (ps) {
      var secs = [], months = null;
      ps.forEach(function (p) { if (!p) return; if (!months && p.months) months = p.months; if (p.sections) secs = secs.concat(p.sections); });
      return { months: months || [], sections: secs };
    });
    return P;
  }
  function css() {
    if (document.getElementById('kdCSS')) return;
    var s = document.createElement('style'); s.id = 'kdCSS';
    s.textContent = '.kt-it{display:flex;gap:10px;align-items:flex-start;padding:12px 4px;border-bottom:1px solid rgba(255,255,255,.10);font-size:16px;color:#eef2f8}' +
      '.kt-it b{flex:0 0 30px;font-weight:600;color:#EE7429;font-size:13px;margin-top:4px;text-align:left}' +
      '.kt-it span{flex:1;min-width:0}' +
      '#readBody .kt-l{font-size:17px;font-weight:700;color:#EE7429;padding:16px 0 4px;direction:rtl;text-align:right}' +
      '#readBody .kt-hd{font-size:15px;font-weight:600;color:#dfe6f2;padding:6px 0 2px;direction:rtl;text-align:right}' +
      '#readBody .kt-p{font-size:15px;line-height:1.95;color:#eef2f8;padding:4px 0;direction:rtl;text-align:right;white-space:pre-wrap}';
    document.head.appendChild(s);
  }
  function listHtml(items, attr) {
    return items.map(function (t, i) {
      return '<div class="kt-it" role="button" ' + attr + '="' + i + '"><span>' + esc(t) + '</span><b>' + (i + 1) + '</b></div>';
    }).join('');
  }
  function bodyHtml(sec) {
    return (sec.rows || []).map(function (r) {
      var out = '<div class="kt-l">' + esc(r.l) + '</div>';
      if (r.h) out += '<div class="kt-hd">' + esc(r.h) + '</div>';
      if (r.x) out += '<div class="kt-p">' + esc(r.x) + '</div>';
      return out;
    }).join('');
  }
  function bind(sel, fn) {
    var b = document.getElementById('readBody'); if (!b) return;
    b.querySelectorAll(sel).forEach(function (el) { el.onclick = function () { fn(el); }; });
  }
  window.zOpenKatamarsDaily = async function (m, d) {
    css();
    var em = document.getElementById('emManj'); if (em) em.remove();
    var D = await load();
    if (!D || !D.sections.length) { if (window.zxShowPage) zxShowPage('القطمارس اليومي', '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'home'); return; }
    if (typeof m === 'number' && typeof d === 'number') {
      var sec = D.sections.filter(function (s) { return s.m === m && s.d === d; })[0];
      if (sec) { zxShowPage(sec.t, '', D.months[m - 1] || 'القطمارس اليومي', bodyHtml(sec), 'kymenu:' + m); return; }
    }
    if (typeof m === 'number') {
      var days = D.sections.filter(function (s) { return s.m === m; });
      zxShowPage(D.months[m - 1] || '', '', 'القطمارس اليومي', listHtml(days.map(function (s) { return s.t; }), 'data-kdd'), 'kymenu');
      bind('[data-kdd]', function (el) { var i = +el.getAttribute('data-kdd'); window.zOpenKatamarsDaily(m, days[i].d); });
      return;
    }
    var names = D.months.concat(['الخمسين المقدسة', 'صوم يونان']);
    zxShowPage('القطمارس اليومي', '', 'اختر الشهر', listHtml(names, 'data-kdm'), 'home');
    bind('[data-kdm]', function (el) {
      var i = +el.getAttribute('data-kdm');
      if (i < D.months.length) { window.zOpenKatamarsDaily(i + 1); return; }
      window.zOpenKatamarsOcc(i - D.months.length);
    });
  };
  window.zOpenKatamarsOcc = async function (g, d) {
    css();
    var em = document.getElementById('emManj'); if (em) em.remove();
    var O2 = await loadOcc();
    var secs = (g === 0 ? O2.kam : O2.yon) || [];
    var head = g === 0 ? 'الخمسين المقدسة' : 'صوم يونان';
    if (!secs.length) { if (window.zxShowPage) zxShowPage(head, '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'home'); return; }
    if (typeof d === 'number' && secs[d]) {
      zxShowPage(secs[d].t, secs[d].sub || '', head, bodyHtml(secs[d]), 'kymenu:occ' + g);
      return;
    }
    zxShowPage(head, '', 'القطمارس اليومي', listHtml(secs.map(function (x) { return x.t; }), 'data-koc'), 'kymenu');
    bind('[data-koc]', function (el) { window.zOpenKatamarsOcc(g, +el.getAttribute('data-koc')); });
  };
})();
