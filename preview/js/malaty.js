/* تفسير الأب تادرس يعقوب ملطي: سفرا أخبار الأيام الأول والثاني، بالأصحاحات، بدون إنترنت. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  let D = null;
  async function load() { if (D) return D; D = await (await fetch('content/packs/malaty-chron.json')).json(); return D; }
  const H = 'تفسير الأب تادرس يعقوب';
  function show(title, html, back) { window.zxShowPage(title, '', H, html, back); const rb = document.getElementById('readBody'); rb.classList.add('kz-on'); return rb; }
  async function openBooks() {
    await load();
    const rb = show(H, '<div class="kz-menu">' + D.books.map((b, i) => '<div class="kz-btn" role="button" data-mb="' + i + '">' + esc(b.t) + '</div>').join('') + '</div>', 'home');
    rb.querySelectorAll('[data-mb]').forEach(el => el.onclick = () => openBook(+el.getAttribute('data-mb')));
  }
  async function openBook(bi) {
    await load(); const b = D.books[bi];
    const rb = show(b.t, '<div class="kz-menu">' + b.ch.map((c, i) => '<div class="kz-btn kz-sec" role="button" data-mc="' + i + '">' + esc(c.t) + '</div>').join('') + '</div>', 'malatymenu');
    rb.querySelectorAll('[data-mc]').forEach(el => el.onclick = () => openCh(bi, +el.getAttribute('data-mc')));
  }
  async function openCh(bi, ci) {
    await load(); const b = D.books[bi];
    if (ci < 0) ci = 0; if (ci > b.ch.length - 1) ci = b.ch.length - 1;
    const c = b.ch[ci];
    const body = c.b.map(x => x.k === 'h' ? '<div class="ml-h">' + esc(x.t) + '</div>' : '<div class="ml-p">' + esc(x.t) + '</div>').join('');
    const rb = show(b.t + ' - ' + c.t,
      '<div class="kz-pick"><div class="kz-nav" id="mlPrev">‹</div><div class="kz-selbtn" style="flex:1;text-align:center">' + esc(c.t) + '</div><div class="kz-nav" id="mlNext">›</div></div>' + body +
      '<div class="kz-pick"><div class="kz-nav" id="mlPrev2">‹</div><div class="kz-selbtn" style="flex:1;text-align:center">' + esc(c.t) + '</div><div class="kz-nav" id="mlNext2">›</div></div>', 'malatybook:' + bi);
    const go = d => () => { openCh(bi, ci + d); const s = document.getElementById('readBody'); if (s && s.scrollTo) s.scrollTo(0, 0); window.scrollTo(0, 0); };
    [['mlPrev', -1], ['mlPrev2', -1], ['mlNext', 1], ['mlNext2', 1]].forEach(x => { const e = document.getElementById(x[0]); if (e) e.onclick = go(x[1]); });
  }
  window.zOpenMalaty = function (t) {
    if (t && t.indexOf('malatybook:') === 0) return openBook(+t.slice(11));
    if (t === 'malatymenu') return openBooks();
    return openBooks();
  };
})();
