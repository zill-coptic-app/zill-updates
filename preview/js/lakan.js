/* صلوات اللقان — العنوان، ثم الأقسام كما يسميها الملف، ثم النص كما هو. */
(function () {
  'use strict';
  var P = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); };
  function load() {
    if (P) return P;
    P = fetch('content/packs/lakan.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return P;
  }
  function css() {
    if (document.getElementById('lqCSS')) return;
    var s = document.createElement('style'); s.id = 'lqCSS';
    s.textContent = '.lq-it{display:flex;justify-content:space-between;align-items:center;padding:12px 4px;border-bottom:1px solid rgba(255,255,255,.10);font-size:16px;color:#eef2f8}' +
      '.lq-it b{font-weight:600;color:#EE7429;font-size:13px;min-width:26px}' +
      '#readBody .lq-p{font-size:16px;line-height:2;color:#e8ecf5;margin:0 0 12px;direction:rtl;text-align:right !important;display:block;width:100%;box-sizing:border-box}' +
      '#readBody .lq-h{font-size:16px;line-height:2;color:#eef2f8;font-weight:600;margin:0 0 12px;direction:rtl;text-align:right !important;display:block;width:100%;box-sizing:border-box}';
    document.head.appendChild(s);
  }
  function listHtml(items, attr) {
    return items.map(function (t, i) {
      return '<div class="lq-it" role="button" ' + attr + '="' + i + '"><span>' + esc(t) + '</span><b>' + (typeof zArNum === 'function' ? zArNum(i + 1) : String(i + 1)) + '</b></div>';
    }).join('');
  }
  function bind(attr, fn) {
    var b = document.getElementById('readBody'); if (!b) return;
    b.querySelectorAll('[' + attr + ']').forEach(function (el) { el.onclick = function () { fn(+el.getAttribute(attr)); }; });
  }
  window.zOpenLakan = async function (s) {
    css();
    var d = await load();
    var em = document.getElementById('emManj'); if (em) em.remove();
    if (!d) { if (window.zxShowPage) zxShowPage('صلوات اللقان', '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'home'); return; }
    var secs = d.sections || [];
    if (typeof s === 'number' && secs[s]) {
      var sec = secs[s];
      var html = (sec.paras || []).map(function (p) {
        var cls = p.trim().charAt(0) === '†' ? 'lq-h' : 'lq-p';
        return '<p class="' + cls + '">' + esc(p.trim()).replace(/\n/g,'<br>') + '</p>';
      }).join('');
      zxShowPage(sec.title, '', 'صلوات اللقان', html, 'lqmenu');
      return;
    }
    zxShowPage('صلوات اللقان', '', 'اختر القسم', listHtml(secs.map(function (x) { return x.title; }), 'data-lq'), 'home');
    bind('data-lq', function (i) { window.zOpenLakan(i); });
  };
})();
