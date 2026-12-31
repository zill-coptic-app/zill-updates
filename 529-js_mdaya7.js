/* مدايح — القديسون، ثم مديح كل واحد كما في الصفحة: عمود قبطي معرب وعمود عربي. */
(function () {
  'use strict';
  var P = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); };
  /* The pack marks a blank spacer row with the literal text &nbsp;. Escaping turns it into
     &amp;nbsp;, which used to print on screen; a spacer row is a space, not a word. */
  var escN = function (s) { return esc(s).replace(/&amp;nbsp;/g, '\u00A0').replace(/&amp;quot;/g, '"'); };
  function load() {
    if (P) return P;
    var urls = ['content/packs/mdaya7-1.json', 'content/packs/mdaya7-2.json', 'content/packs/mdaya7-3.json'];
    P = Promise.all(urls.map(function (u) {
      return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    })).then(function (packs) {
      var secs = [];
      packs.forEach(function (p) { if (p && p.sections) secs = secs.concat(p.sections); });
      return { title: 'مدايح', sections: secs };
    });
    return P;
  }
  function css() {
    if (document.getElementById('mdCSS')) return;
    var s = document.createElement('style'); s.id = 'mdCSS';
    s.textContent = '.md-it{display:flex;gap:10px;align-items:flex-start;padding:12px 4px;border-bottom:1px solid rgba(255,255,255,.10);font-size:16px;color:#eef2f8}' +
      '.md-it b{flex:0 0 30px;font-weight:600;color:#EE7429;font-size:13px;margin-top:4px;text-align:left}' +
      '.md-it span{flex:1;min-width:0}' +
      '#readBody .md-r{display:flex;gap:10px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.06)}' +
      '#readBody .md-c1{flex:1;font-size:15px;line-height:1.95;color:#e8ecf5;direction:rtl;text-align:right}' +
      '#readBody .md-c2{flex:1;font-size:15px;line-height:1.95;color:#cfd6e6;direction:rtl;text-align:right}' +
      '#readBody .md-one{font-size:15px;line-height:1.95;color:#eef2f8;padding:6px 0;direction:rtl;text-align:right}';
    document.head.appendChild(s);
  }
  function listHtml(items, attr) {
    return items.map(function (t, i) {
      var label = String(t).replace(/\s+\(/g, '\u00A0(').replace(/\s+\)/g, '\u00A0)');
      return '<div class="md-it" role="button" ' + attr + '="' + i + '"><span>' + escN(label) + '</span><b>' + (typeof zArNum === 'function' ? zArNum(i + 1) : String(i + 1)) + '</b></div>';
    }).join('');
  }
  function bind(attr, fn) {
    var b = document.getElementById('readBody'); if (!b) return;
    b.querySelectorAll('[' + attr + ']').forEach(function (el) { el.onclick = function () { fn(+el.getAttribute(attr)); }; });
  }
  function bodyHtml(rows) {
    return rows.map(function (r) {
      if (r.length >= 2) return '<div class="md-r"><div class="md-c1">' + escN(r[0]) + '</div><div class="md-c2">' + escN(r[1]) + '</div></div>';
      return '<div class="md-one">' + escN(r[0] || '') + '</div>';
    }).join('');
  }
  window.zOpenMdaya7 = async function (s) {
    css();
    var d = await load();
    var em = document.getElementById('emManj'); if (em) em.remove();
    if (!d) { if (window.zxShowPage) zxShowPage('مدايح', '', '', '<p class="rd-intro">المحتوى غير متاح الآن.</p>', 'home'); return; }
    var secs = d.sections || [];
    if (typeof s === 'number' && secs[s]) {
      zxShowPage(secs[s].t, '', 'مدايح', bodyHtml(secs[s].rows || []), 'mdmenu');
      return;
    }
    zxShowPage('مدايح', '', 'اختر القديس', listHtml(secs.map(function (x) { return x.t; }), 'data-md'), 'home');
    bind('data-md', function (i) { window.zOpenMdaya7(i); });
  };
})();
