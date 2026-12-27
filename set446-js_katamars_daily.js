/* Arabic-Indic digits for list numbers, same as the rest of the app. */
var zArNum = function (v) { try { return (typeof toArabicDigits === 'function') ? toArabicDigits(v) : String(v); } catch (e) { return String(v); } };
/* القطمارس اليومي — أيام السنة القبطية بترتيب المرجع: شهر، ثم يوم، ثم قراءات اليوم. */
(function () {
  'use strict';
  var P = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); };
  var URLS = ['content/packs/daily_1.json','content/packs/daily_2.json','content/packs/daily_3.json','content/packs/daily_4.json','content/packs/daily_5.json','content/packs/daily_6.json','content/packs/daily_7.json','content/packs/daily_8.json','content/packs/daily_9.json','content/packs/daily_10.json','content/packs/daily_11.json','content/packs/daily_12.json'];
  function j(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  var O = null;
  var OURLS = ['content/packs/kam_1.json','content/packs/kam_2.json','content/packs/yon_1.json','content/packs/a7ad_1.json','content/packs/a7ad_2.json','content/packs/soom_1.json'];
  function loadOcc() {
    if (O) return O;
    O = Promise.all(OURLS.map(j)).then(function (ps) {
      var kam = [], yon = [], a7 = [], soom = [], am = null;
      ps.forEach(function (p) { if (!p) return;
        if (p.kind === 'kamaseen' && p.sections) kam = kam.concat(p.sections);
        if (p.kind === 'younan' && p.sections) yon = p.sections;
        if (p.kind === 'soom' && p.sections) soom = soom.concat(p.sections);
        if (p.kind === 'a7ad' && p.sections) { a7 = a7.concat(p.sections); if (!am && p.months) am = p.months; } });
      return { kam: kam, yon: yon, a7: a7, soom: soom, am: am || [] };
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
  /* noNum: the row titles already carry the reference's own number (قطمارس الصوم الكبير numbers
     its days 1..57 with gaps), so an extra running index would double-number the list and imply a
     continuous run of days the reference does not have. */
  function listHtml(items, attr, noNum) {
    return items.map(function (t, i) {
      /* a title that already carries its own number (the reference numbers the lent days 1..57)
         must not get a running index as well: that prints «اليوم ١١» for day one. */
      var carries = /[٠-٩0-9]/.test(String(t));
      return '<div class="kt-it" role="button" ' + attr + '="' + i + '"><span>' + esc(t) + '</span>' + ((noNum || carries) ? '' : '<b>' + zArNum(i + 1) + '</b>') + '</div>';
    }).join('');
  }
  function bodyHtml(sec) {
    /* a ختام row closes the text above it; the reference prints no such heading. */
    var items = [], cur = null;
    (sec.rows || []).forEach(function (r) {
      var l = String(r.l || '').trim();
      if (/^ختام/.test(l)) { if (cur) { if (r.h) cur.x += ' ' + r.h; if (r.x) cur.x += ' ' + r.x; } return; }
      if (cur) items.push(cur);
      cur = { l: l, h: r.h || '', x: r.x || '' };
    });
    if (cur) items.push(cur);
    return items.map(function (it) {
      var out = '<div class="kt-l">' + esc(it.l) + '</div>';
      if (it.h) out += '<div class="kt-hd">' + esc(it.h) + '</div>';
      if (it.x) out += '<div class="kt-p">' + esc(it.x) + '</div>';
      return out;
    }).join('');
  }
  function bind(sel, fn) {
    var b = document.getElementById('readBody'); if (!b) return;
    b.querySelectorAll(sel).forEach(function (el) { el.onclick = function () { fn(el); }; });
  }
  /* one day's rows for the read screen (reference labels: مقدمة/مزمور/انجيل …) */
  window.zKdDay = function (m, d) {
    return load().then(function (D) {
      return (D.sections || []).filter(function (s) { return s.m === m && s.d === d; })[0] || null;
    });
  };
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
    var names = D.months.concat(['الخمسين المقدسة', 'صوم يونان', 'قطمارس الآحاد', 'قطمارس الصوم الكبير']);
    zxShowPage('القطمارس اليومي', '', 'اختر الشهر', listHtml(names, 'data-kdm'), 'home');
    bind('[data-kdm]', function (el) {
      var i = +el.getAttribute('data-kdm');
      if (i < D.months.length) { window.zOpenKatamarsDaily(i + 1); return; }
      window.zOpenKatamarsOcc(i - D.months.length);
    });
  };
  window.zOpenKatamarsOcc = async function (g, d, w) {
    css();
    var em = document.getElementById('emManj'); if (em) em.remove();
    var O2 = await loadOcc();
    if (g === 2) {
      var a7 = O2.a7 || [];
      var mons = [];
      a7.forEach(function (x) { if (mons.indexOf(x.m) < 0) mons.push(x.m); });
      mons.sort(function (a, b) { return a - b; });
      if (typeof d === 'number' && typeof w === 'number') {
        var one = a7.filter(function (x) { return x.m === d && x.w === w; })[0];
        if (one) { zxShowPage(one.t, '', O2.am[d - 1] || 'قطمارس الآحاد', bodyHtml(one), 'kymenu:occ2:' + d); return; }
      }
      if (typeof d === 'number') {
        var ws = a7.filter(function (x) { return x.m === d; });
        zxShowPage(O2.am[d - 1] || '', '', 'قطمارس الآحاد', listHtml(ws.map(function (x) { return x.t; }), 'data-koc'), 'kymenu:occ2');
        bind('[data-koc]', function (el) { var i = +el.getAttribute('data-koc'); window.zOpenKatamarsOcc(2, d, ws[i].w); });
        return;
      }
      zxShowPage('قطمارس الآحاد', '', 'القطمارس اليومي', listHtml(mons.map(function (m) { return O2.am[m - 1]; }), 'data-koc'), 'kymenu');
      bind('[data-koc]', function (el) { var i = +el.getAttribute('data-koc'); window.zOpenKatamarsOcc(2, mons[i]); });
      return;
    }
    var secs = (g === 0 ? O2.kam : (g === 1 ? O2.yon : O2.soom)) || [];
    var head = g === 0 ? 'الخمسين المقدسة' : (g === 1 ? 'صوم يونان' : 'قطمارس الصوم الكبير');
    if (!secs.length) { if (window.zxShowPage) zxShowPage(head, '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'home'); return; }
    if (typeof d === 'number' && secs[d]) {
      zxShowPage(secs[d].t, secs[d].sub || '', head, bodyHtml(secs[d]), 'kymenu:occ' + g);
      return;
    }
    zxShowPage(head, '', 'القطمارس اليومي', listHtml(secs.map(function (x) { return x.t; }), 'data-koc', g === 2), 'kymenu');
    bind('[data-koc]', function (el) { window.zOpenKatamarsOcc(g, +el.getAttribute('data-koc')); });
  };
})();
