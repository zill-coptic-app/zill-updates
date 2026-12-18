/* الإبصلمودية السنوية — ذكصولوجيات المناسبات والأعياد.
   النص من المرجع نفسه: القبطي كما هو، وتحته الترجمة العربية، وبجانبه النقل العربي (قبطي معرب) كما في المرجع.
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
      '.psm-h{font-size:15px;color:#9fb0cc;margin:14px 0 4px}' +
      '.psm-it{display:flex;justify-content:space-between;align-items:center;padding:12px 4px;border-bottom:1px solid rgba(255,255,255,.10);font-size:16px;color:#eef2f8}' +
      '.psm-it b{font-weight:600;color:#EE7429;font-size:13px;min-width:26px}';
    document.head.appendChild(s);
  }
  function rowsHtml(rows) {
    return rows.map(function (r) {
      return '<div class="psm-r">' +
        '<div class="psm-cp">' + esc(r.coptic) + '</div>' +
        (r.translit ? '<div class="psm-tr">' + esc(r.translit) + '</div>' : '') +
        (r.translation ? '<div class="psm-arf">' + esc(r.translation) + '</div>' : '') +
        '</div>';
    }).join('');
  }
  function menuHtml(occ) {
    return occ.map(function (o, i) {
      return '<div class="psm-it" role="button" data-psm="' + i + '"><span>' + esc(o.title) + '</span><b>' + (i + 1) + '</b></div>';
    }).join('');
  }
  window.zOpenPsalmody = async function (idx) {
    css();
    var d = await load();
    if (!d || !d.occasions || !d.occasions.length) {
      if (window.zxShowPage) zxShowPage('الإبصلمودية السنوية', '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'home');
      return;
    }
    var o = document.getElementById('emManj'); if (o) o.remove();
    if (typeof idx === 'number' && d.occasions[idx]) {
      var oc = d.occasions[idx];
      zxShowPage(oc.title, '', 'الإبصلمودية السنوية', rowsHtml(oc.rows), 'psmmenu');
      window.READ_BACK = 'psmmenu';
      return;
    }
    zxShowPage('الإبصلمودية السنوية', '', 'ذكصولوجيات المناسبات والأعياد', menuHtml(d.occasions), 'home');
    var body = document.getElementById('readBody');
    if (body) body.querySelectorAll('[data-psm]').forEach(function (el) {
      el.onclick = function () { window.zOpenPsalmody(+el.getAttribute('data-psm')); };
    });
  };
  window.zPsalmodyBack = function () { window.zOpenPsalmody(); };
})();
