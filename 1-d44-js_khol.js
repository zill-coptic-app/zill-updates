/* «الخولاجي» inside المنجلية: only the sections listed in content/packs/khol-ar.json. Each section carries its own source line and what is still missing. */
(function () {
  const esc = s => String(s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  let PACK = null;
  async function load() {
    if (PACK) return PACK;
    try { const r = await fetch('content/packs/khol-ar.json'); PACK = await r.json(); } catch (e) {}
    return PACK;
  }
  window.zOpenKhol = async function () {
    const P = await load();
    if (!window.zxShowPage) return;
    if (!P) { window.zxShowPage('الخولاجي', 'المنجلية', 'تعذّر التحميل', '<p class="rd-intro">جرّب مرة تانية.</p>', 'home'); return; }
    let h = '<p class="rd-intro">' + esc(P.note) + '</p><p class="rd-intro" style="color:var(--gold,#e6b450)">القسم ده لسه ناقص: دي الأجزاء اللي اتضافت لحد دلوقتي بس، وباقي الخولاجي هيتضاف على دفعات.</p>';
    P.sections.forEach(s => {
      h += '<h2 class="rd-sec-title">' + esc(s.t) + '</h2><p class="rd-ref-line">' + esc(s.src) + '</p>';
      h += '<div class="synax-tx">' + s.parts.map(p => p.r ? '<p><em>' + esc(p.r) + '</em></p>' : '<p><b>' + esc(p.role) + ':</b> ' + esc(p.a) + '</p>' + (p.c ? '<p dir="ltr" lang="cop" class="khol-cop" style="text-align:left;opacity:.85;font-size:.92em;line-height:1.7;margin-top:-4px">' + esc(p.c) + '</p>' : '')).join('') + '</div>';
      h += '<p class="rd-intro">' + esc(s.cmp) + '</p><p class="rd-intro" style="color:var(--gold,#e6b450)">' + esc(s.gap) + '</p>';
    });
    window.zxShowPage('الخولاجي', 'المنجلية', 'اختار الجزء', h, 'home');
  };
})();
