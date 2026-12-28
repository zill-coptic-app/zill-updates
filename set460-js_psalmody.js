/* Arabic-Indic digits for list numbers, same as the rest of the app. */
var zArNum = function (v) { try { return (typeof toArabicDigits === 'function') ? toArabicDigits(v) : String(v); } catch (e) { return String(v); } };
/* الإبصلمودية السنوية — أقسامها، ثم مناسبات كل قسم، ثم النص.
   القبطي كما هو في المرجع، وتحته الترجمة العربية، وبجانبه النقل العربي (قبطي معرب).
   لا ملاحظات ولا مصادر على الشاشة. */
(function () {
  'use strict';
  var P = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); };
  function load() {
    if (P) return P;
    P = fetch('content/packs/psalmody_sa.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return P;
  }
  function css() {
    if (document.getElementById('psmCSS')) return;
    var s = document.createElement('style'); s.id = 'psmCSS';
    s.textContent = '.psm-r{padding:10px 2px;border-bottom:1px solid rgba(255,255,255,.10)}' +
      '.psm-r:last-child{border-bottom:0}' +
      '.psm-cp{font-family:"Noto Sans Coptic","CSAvvaShenouda",serif;font-size:19px;line-height:1.9;direction:ltr;text-align:left;color:#EE7429;word-spacing:.06em}' +
      '.psm-tr{font-size:14px;line-height:1.85;color:#cfd6e6;margin-top:2px}' +
      '.psm-arf{font-size:14px;line-height:1.9;color:#e8ecf5;margin-top:6px}' +
      '.psm-it{display:flex;justify-content:space-between;align-items:center;padding:12px 4px;border-bottom:1px solid rgba(255,255,255,.10);font-size:16px;color:#eef2f8}' +
      '.psm-it b{font-weight:600;color:#EE7429;font-size:13px;min-width:26px}';
    document.head.appendChild(s);
  }
  function rowsHtml(rows) {
    return rows.map(function (r) {
      return '<div class="psm-r">' + (r.coptic ? '<div class="psm-cp">' + esc(r.coptic) + '</div>' : '') +
        (r.translit ? '<div class="psm-tr">' + esc(r.translit) + '</div>' : '') +
        (r.translation ? '<div class="psm-arf">' + esc(r.translation) + '</div>' : '') + '</div>';
    }).join('');
  }
  function listHtml(items, attr) {
    return items.map(function (t, i) {
      return '<div class="psm-it" role="button" ' + attr + '="' + i + '"><span>' + esc(t) + '</span><b>' + zArNum(i + 1) + '</b></div>';
    }).join('');
  }
  function bind(attr, fn) {
    var b = document.getElementById('readBody'); if (!b) return;
    b.querySelectorAll('[' + attr + ']').forEach(function (el) { el.onclick = function () { fn(+el.getAttribute(attr)); }; });
  }
  var PACKS = {};
  function loadPack(url) {
    if (!PACKS[url]) PACKS[url] = fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return PACKS[url];
  }
  window.zOpenPsalmody = async function (s, o) {
    css();
    var d = await load();
    var em = document.getElementById('emManj'); if (em) em.remove();
    if (!d) { if (window.zxShowPage) zxShowPage('الإبصلمودية السنوية', '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'home'); return; }
    var secs = d.sections || [{ id: 'all', title: d.title, occasions: d.occasions || [] }];
    if (!window.__kiahkDays) {
      try { var kd = await fetch('content/packs/kiahk-days.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }); window.__kiahkDays = (kd && kd.days) || []; } catch (e) { window.__kiahkDays = []; }
    }
    var baseLen = secs.length;                 /* sections before the Kiahk days */
    secs = secs.concat(window.__kiahkDays);
    /* The Kiahk psalmody is its own book in the reference; a section that came from the
       Kiahk days must not be titled «الإبصلمودية السنوية». */
    var titleOf = function (i) { return (typeof i === 'number' && i >= baseLen) ? 'الإبصلمودية الكيهكية' : 'الإبصلمودية السنوية'; };
    if (typeof s === 'number' && secs[s] && secs[s].parts && !secs[s].occasions) {
      var acc = [];
      for (var pi = 0; pi < secs[s].parts.length; pi++) {
        var part = await loadPack(secs[s].parts[pi]);
        if (!part || !part.occasions) { if (window.zxShowPage) zxShowPage(secs[s].title, '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'psmsec'); return; }
        acc = acc.concat(part.occasions);
      }
      secs[s].occasions = acc;
    }
    if (typeof s === 'number' && secs[s] && secs[s].pack && !secs[s].occasions) {
      var pk = await loadPack(secs[s].pack);
      if (!pk) { if (window.zxShowPage) zxShowPage(secs[s].title, '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'psmsec'); return; }
      secs[s].occasions = (pk.sections && pk.sections[0] && pk.sections[0].occasions) || pk.occasions || [];
    }
    if (typeof s === 'number' && typeof o === 'number' && secs[s] && secs[s].occasions[o]) {
      var oc = secs[s].occasions[o];
      zxShowPage(oc.title, '', secs[s].title, rowsHtml(oc.rows), 'psmmenu:' + s);
      return;
    }
    if (typeof s === 'number' && secs[s]) {
      var sec = secs[s];
      zxShowPage(sec.title, '', (sec.parent || titleOf(s)), listHtml(sec.occasions.map(function (x) { return x.title; }), 'data-psm'), 'psmsec');
      bind('data-psm', function (i) { window.zOpenPsalmody(s, i); });
      return;
    }
    var annual = secs.slice(0, baseLen), kiahk = secs.slice(baseLen);
    /* set 460: مدخلان مباشران من المنجلية — «السنوية» تفتح الأقسام على طول، و«الكيهكية» تفتح الأيام السبعة
       على طول. الشاشة العامة «اختر القسم» تفضل للمسار الداخلي فقط. */
    var showAnnual = function () {
      zxShowPage('الإبصلمودية السنوية', '', 'اختر القسم', listHtml(annual.map(function (x) { return x.title; }), 'data-psma'), 'home');
      bind('data-psma', function (i) { window.zOpenPsalmody(i); });
    };
    var showKiahk = function () {
      var days = kiahk.map(function (x) { return String(x.title || '').replace('الإبصلمودية الكيهكية — ', ''); });
      zxShowPage('الإبصلمودية الكيهكية', '', 'اختر اليوم', listHtml(days, 'data-psmk'), 'psmsec');
      bind('data-psmk', function (j) { window.zOpenPsalmody(baseLen + j); });
    };
    if (s === 'kiahk') return showKiahk();
    if (s === 'annual') return showAnnual();
    var items = annual.map(function (x) { return x.title; });
    if (kiahk.length) items.push('الإبصلمودية الكيهكية');
    zxShowPage('الإبصلمودية', '', 'اختر القسم', listHtml(items, 'data-psms'), 'home');
    bind('data-psms', function (i) {
      if (kiahk.length && i === annual.length) {
        /* The Kiahk psalmody is its own book in the reference: its days live under a
           «الإبصلمودية الكيهكية» page, never under the annual one. */
        var days = kiahk.map(function (x) { return String(x.title || '').replace('الإبصلمودية الكيهكية — ', ''); });
        zxShowPage('الإبصلمودية الكيهكية', '', 'اختر اليوم', listHtml(days, 'data-psmk'), 'psmsec');
        bind('data-psmk', function (j) { window.zOpenPsalmody(baseLen + j); });
        return;
      }
      window.zOpenPsalmody(i);
    });
  };
  window.zPsalmodyBack = function (v) {
    if (typeof v === 'string' && v.indexOf('psmmenu:') === 0) { window.zOpenPsalmody(+v.slice(8)); return true; }
    if (v === 'psmsec') { window.zOpenPsalmody(); return true; }
    if (v === 'psmmenu:k') { window.zOpenPsalmody('kiahk'); return true; }
    if (v === 'psmmenu') { window.zOpenPsalmody('annual'); return true; }
    return false;
  };
})();
