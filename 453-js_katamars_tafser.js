/* Arabic-Indic digits for list numbers, same as the rest of the app. */
var zArNum = function (v) { try { return (typeof toArabicDigits === 'function') ? toArabicDigits(v) : String(v); } catch (e) { return String(v); } };
/* قطمارس الصوم الكبير — اليوم بقراءاته كما في المرجع، وزر «التفسير» يفتح تفسير اليوم نفسه. */
(function () {
  'use strict';
  var L = null, T = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); };
  function j(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function loadLent() {
    if (L) return L;
    var urls = ['content/packs/lent_pack_1.json', 'content/packs/lent_pack_2.json', 'content/packs/lent_pack_3.json'];
    L = Promise.all(urls.map(j)).then(function (ps) {
      var secs = [];
      ps.forEach(function (p) { if (p && p.sections) secs = secs.concat(p.sections); });
      return secs;
    });
    return L;
  }
  function loadTafser() {
    if (T) return T;
    T = j('content/packs/katamars_tafser.json').then(function (p) { return (p && p.sections) || []; });
    return T;
  }
  function css() {
    if (document.getElementById('ktCSS')) return;
    var s = document.createElement('style'); s.id = 'ktCSS';
    s.textContent = '.kt-it{display:flex;gap:10px;align-items:flex-start;padding:12px 4px;border-bottom:1px solid rgba(255,255,255,.10);font-size:16px;color:#eef2f8}' +
      '.kt-it b{flex:0 0 30px;font-weight:600;color:#EE7429;font-size:13px;margin-top:4px;text-align:left}' +
      '.kt-it span{flex:1;min-width:0}' +
      '#readBody .kt-btn{display:block;margin:6px 0 14px;padding:11px 14px;border:1px solid #EE7429;border-radius:10px;color:#EE7429;font-size:16px;font-weight:600;text-align:center;direction:rtl}' +
      '#readBody .kt-l{font-size:17px;font-weight:700;color:#EE7429;padding:16px 0 4px;direction:rtl;text-align:right}' +
      '#readBody .kt-hd{font-size:15px;font-weight:600;color:#dfe6f2;padding:6px 0 2px;direction:rtl;text-align:right}' +
      '#readBody .kt-p{font-size:15px;line-height:1.95;color:#eef2f8;padding:4px 0;direction:rtl;text-align:right;white-space:pre-wrap}' +
      '#readBody .kt-sub{font-size:15px;color:#EE7429;padding:2px 0 10px;direction:rtl;text-align:right}' +
      '#readBody .kt-h{font-size:17px;font-weight:700;color:#EE7429;padding:16px 0 4px;direction:rtl;text-align:right}' +
      '#readBody .kt-s{font-size:16px;font-weight:600;color:#dfe6f2;padding:10px 0 2px;direction:rtl;text-align:right}';
    document.head.appendChild(s);
  }
  function listHtml(items) {
    return items.map(function (t, i) {
      return '<div class="kt-it" role="button" data-kt="' + i + '"><span>' + esc(t) + '</span><b>' + zArNum(i + 1) + '</b></div>';
    }).join('');
  }
  function readingsHtml(sec) {
    var h = '<div class="kt-btn" role="button" data-ktf="' + (sec.ti - 1) + '">التفسير</div>';
    return h + (sec.rows || []).map(function (r) {
      var out = '<div class="kt-l">' + esc(r.l) + '</div>';
      if (r.h) out += '<div class="kt-hd">' + esc(r.h) + '</div>';
      if (r.x) out += '<div class="kt-p">' + esc(r.x) + '</div>';
      return out;
    }).join('');
  }
  function tafserHtml(sec) {
    var h = sec.sub ? '<div class="kt-sub">' + esc(sec.sub) + '</div>' : '';
    return h + (sec.rows || []).map(function (r) {
      var k = r.k === 'h' ? 'kt-h' : (r.k === 's' ? 'kt-s' : 'kt-p');
      return '<div class="' + k + '">' + esc(r.x) + '</div>';
    }).join('');
  }
  function bindList() {
    var b = document.getElementById('readBody'); if (!b) return;
    b.querySelectorAll('[data-kt]').forEach(function (el) { el.onclick = function () { window.zOpenKatamarsTafser(+el.getAttribute('data-kt')); }; });
    b.querySelectorAll('[data-ktf]').forEach(function (el) {
      el.onclick = async function () {
        var i = +el.getAttribute('data-ktf');
        var t = await loadTafser();
        if (!t[i]) return;
        zxShowPage(t[i].t, '', 'قطمارس الصوم الكبير بالتفسير', tafserHtml(t[i]), 'ktmenu:' + i);
        var bb = document.getElementById('readBody');
        if (bb) bb.querySelectorAll('[data-ktb]').forEach(function (x) { x.onclick = function () { window.zOpenKatamarsTafser(i); }; });
      };
    });
  }
  window.zOpenKatamarsTafser = async function (s) {
    css();
    var em = document.getElementById('emManj'); if (em) em.remove();
    var secs = await loadLent();
    if (!secs || !secs.length) { if (window.zxShowPage) zxShowPage('قطمارس الصوم الكبير بالتفسير', '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'home'); return; }
    if (typeof s === 'number' && secs[s]) {
      zxShowPage(secs[s].t, '', 'قطمارس الصوم الكبير بالتفسير', readingsHtml(secs[s]), 'ktmenu');
      bindList();
      return;
    }
    zxShowPage('قطمارس الصوم الكبير بالتفسير', '', 'اختر اليوم', listHtml(secs.map(function (x) { return x.t; })), 'home');
    bindList();
  };
})();
