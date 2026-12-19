/* قطمارس الصوم الكبير بالتفسير — الأيام التسعة والأربعون كما في المرجع: عنوان اليوم، ثم أقسام اليوم (النبوات، باكر، القراءات، القداس) وكل قسم بآياته وشرحه. */
(function () {
  'use strict';
  var P = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); };
  function load() {
    if (P) return P;
    P = fetch('content/packs/katamars_tafser.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return P;
  }
  function css() {
    if (document.getElementById('ktCSS')) return;
    var s = document.createElement('style'); s.id = 'ktCSS';
    s.textContent = '.kt-it{display:flex;gap:10px;align-items:flex-start;padding:12px 4px;border-bottom:1px solid rgba(255,255,255,.10);font-size:16px;color:#eef2f8}' +
      '.kt-it b{flex:0 0 30px;font-weight:600;color:#EE7429;font-size:13px;margin-top:4px;text-align:left}' +
      '.kt-it span{flex:1;min-width:0}' +
      '#readBody .kt-sub{font-size:15px;color:#EE7429;padding:2px 0 10px;direction:rtl;text-align:right}' +
      '#readBody .kt-h{font-size:17px;font-weight:700;color:#EE7429;padding:16px 0 4px;direction:rtl;text-align:right}' +
      '#readBody .kt-s{font-size:16px;font-weight:600;color:#dfe6f2;padding:10px 0 2px;direction:rtl;text-align:right}' +
      '#readBody .kt-p{font-size:15px;line-height:1.95;color:#eef2f8;padding:4px 0;direction:rtl;text-align:right}';
    document.head.appendChild(s);
  }
  function listHtml(items) {
    return items.map(function (t, i) {
      return '<div class="kt-it" role="button" data-kt="' + i + '"><span>' + esc(t) + '</span><b>' + (i + 1) + '</b></div>';
    }).join('');
  }
  function bodyHtml(sec) {
    var h = sec.sub ? '<div class="kt-sub">' + esc(sec.sub) + '</div>' : '';
    return h + (sec.rows || []).map(function (r) {
      var k = r.k === 'h' ? 'kt-h' : (r.k === 's' ? 'kt-s' : 'kt-p');
      return '<div class="' + k + '">' + esc(r.x) + '</div>';
    }).join('');
  }
  window.zOpenKatamarsTafser = async function (s) {
    css();
    var d = await load();
    var em = document.getElementById('emManj'); if (em) em.remove();
    if (!d || !d.sections || !d.sections.length) { if (window.zxShowPage) zxShowPage('قطمارس الصوم الكبير بالتفسير', '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'home'); return; }
    var secs = d.sections;
    if (typeof s === 'number' && secs[s]) {
      zxShowPage(secs[s].t, '', 'قطمارس الصوم الكبير بالتفسير', bodyHtml(secs[s]), 'ktmenu');
      return;
    }
    zxShowPage('قطمارس الصوم الكبير بالتفسير', '', 'اختر اليوم', listHtml(secs.map(function (x) { return x.t; })), 'home');
    var b = document.getElementById('readBody');
    if (b) b.querySelectorAll('[data-kt]').forEach(function (el) { el.onclick = function () { window.zOpenKatamarsTafser(+el.getAttribute('data-kt')); }; });
  };
})();
