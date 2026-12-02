/* الخولاجي — نفس ترتيب وتدفق تطبيق القطمارس (قايمة -> أقسام -> شاشة قراءة) بثيم ظل، بدون أي ملاحظات.
   الرجوع خطوة بخطوة: قراءة -> قايمة الأقسام -> قايمة الخولاجي -> الرئيسية (سهم الشاشة وزر أندرويد). */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  let P = null;
  async function load() { if (P) return P; P = await (await fetch('content/packs/khol2-ar.json')).json(); return P; }

  const SPK = { 'الكاهن': 'يقول الكاهن', 'الشعب': 'يقول الشعب', 'الشماس': 'يقول الشماس', 'الأسبسمس': 'الأسبسمس', 'يقال': 'يُقال', 'الكاهن أو الشماس': 'يقول الكاهن أو الشماس', 'الشعب والشماس': 'يقول الشعب والشماس', 'الكاهن (متابعة)': '' };
    const clean = t => String(t == null ? '' : t);
  function partHtml(p) {
    if (p.s) return '<div class="kz-spk">' + esc(p.s) + '</div>';
    const role = p.role || '';
    if (role.indexOf('هامش') === 0) return '';
    if (role === 'عنوان') {
      let h = '<div class="kz-sub">';
      if (p.c) h += '<div class="kz-cop kz-sub-cop" dir="ltr" lang="cop">' + esc(clean(p.c)) + '</div>';
      h += '<div class="kz-sub-ar">' + esc(clean(p.a)) + '</div></div>';
      return h;
    }
    if (!role && typeof p.r === 'string') {
      const t = p.r.trim();
      if (t.indexOf('هامش') === 0) return '';
      if (/^يقول (الكاهن|الشعب|الشماس)$/.test(t)) return '';
      const c2 = clean(p.r).trim();
      return c2 ? '<div class="kz-rub">' + esc(c2) + '</div>' : '';
    }
    let h = '';
    const lab = SPK[role];
    if (lab) h += '<div class="kz-spk">' + lab + '</div>';
    const hasC = !!(p.c && String(p.c).trim());
    const hasM = !!(p.m && String(p.m).trim());
    const hasE = !!(p.e && String(p.e).trim());
    const aClean = clean(p.a).trim();
    if (!aClean && !hasC && !hasM && !hasE) return '';
    const nCols = 1 + (hasM ? 1 : 0) + (hasC ? 1 : 0) + (hasE ? 1 : 0);
    h += '<div class="kz-row kz-n' + nCols + '">';
    h += '<div class="kz-c kz-ar">' + esc(aClean) + '</div>';
    if (hasM) h += '<div class="kz-c kz-tr">' + esc(p.m) + '</div>';
    if (hasC) h += '<div class="kz-c kz-cop" dir="ltr" lang="cop">' + esc(clean(p.c)) + '</div>';
    if (hasE) h += '<div class="kz-c kz-en" dir="ltr" lang="en">' + esc(p.e) + '</div>';
    h += '</div>';
    return h;
  }
  function show(title, html, back) { window.zxShowPage(title, '', 'الخولاجي', html, back); return document.getElementById('readBody'); }
  function menuHtml(items) { return '<div class="kz-menu">' + items.map((m, i) => '<div class="kz-btn' + (m[1] ? '' : ' kz-off') + '" role="button" data-kz="' + i + '">' + esc(m[0]) + (m[1] ? '' : '<span class="kz-soon">قريبًا</span>') + '</div>').join('') + '</div>'; }
  const secsOf = (gi, ssi) => { const g = P.groups[gi]; return ssi == null ? g.secs : g.seasons[ssi].secs; };
  const bk = (gi, ssi) => 'kholsec:' + gi + (ssi == null ? '' : '.' + ssi);
  function secList(title, secs, gi, ssi, back) {
    const rb = show(title,
      '<div class="kz-menu">' + secs.map((s, i) => '<div class="kz-btn kz-sec" role="button" data-kz="' + i + '">' + (i + 1) + '. ' + esc(s.t) + '</div>').join('') + '</div>', back);
    rb.classList.add('kz-on');
    rb.querySelectorAll('[data-kz]').forEach(el => el.onclick = () => openRead(gi, ssi, +el.getAttribute('data-kz')));
  }
  async function openGroup(gi, ssi) {
    await load(); const g = P.groups[gi];
    if (g.seasons && ssi == null) {
      show(g.t, '<div class="kz-menu">' + g.seasons.map((s, i) => '<div class="kz-btn" role="button" data-kz="' + i + '">' + esc(s.t) + '</div>').join('') + '</div>', 'kholmenu')
        .classList.add('kz-on');
      document.querySelectorAll('#readBody [data-kz]').forEach(el => el.onclick = () => openGroup(gi, +el.getAttribute('data-kz')));
      return;
    }
    if (g.seasons) return secList(g.seasons[ssi].t, g.seasons[ssi].secs, gi, ssi, bk(gi, null));
    secList(g.t, g.secs, gi, null, 'kholmenu');
  }
  async function openRead(gi, ssi, si) {
    const PP = await load();
    const secs = secsOf(gi, ssi);
    if (si < 0) si = 0; if (si > secs.length - 1) si = secs.length - 1;
    const s = secs[si];
    const rb = show(s.t,
      '<div class="kz-tog"><label><input type="checkbox" checked data-c="ar"> ع</label><label><input type="checkbox" checked data-c="tr"> م</label><label><input type="checkbox" checked data-c="cop"> ق</label><label><input type="checkbox" data-c="en"> E</label></div>' +
      '<div class="kz-pick"><div class="kz-nav" id="kzPrev">‹</div><select id="kzSel" class="kz-sel">' +
      secs.map((x, i) => '<option value="' + i + '">' + (i + 1) + '. ' + esc(x.t) + '</option>').join('') +
      '</select><div class="kz-nav" id="kzNext">›</div></div>' +
      '<div id="kzBody"></div>', bk(gi, ssi));
    rb.classList.add('kz-on'); rb.classList.add('kz-h-en');
    const sel = document.getElementById('kzSel'), body = document.getElementById('kzBody');
    const draw = () => { body.innerHTML = secs[+sel.value].parts.map(partHtml).join(''); const rs = document.querySelector('#scr-read .read-scroll'); if (rs) rs.scrollTop = 0; };
    sel.value = String(si);
    sel.onchange = draw;
    document.getElementById('kzPrev').onclick = () => { if (+sel.value > 0) { sel.value = String(+sel.value - 1); draw(); } };
    document.getElementById('kzNext').onclick = () => { if (+sel.value < secs.length - 1) { sel.value = String(+sel.value + 1); draw(); } };
    document.querySelectorAll('.kz-tog input').forEach(i => i.onchange = () => rb.classList.toggle('kz-h-' + i.dataset.c, !i.checked));
    draw();
  }
  window.zOpenKholSec = ref => { const p = String(ref).split('.'); return openGroup(+p[0], p.length > 1 ? +p[1] : null); };
  window.zOpenKhol = async function () {
    const PP = await load(); const o = document.getElementById('emManj'); if (o) o.remove();
    const items = PP.groups.map(g => [g.t, g.secs || g.seasons]);
    show('الخولاجي المقدس', menuHtml(items), 'home');
    document.querySelectorAll('#readBody [data-kz]').forEach(el => {
      const m = items[+el.getAttribute('data-kz')];
      if (m[1] && m[1].length) el.onclick = () => openGroup(+el.getAttribute('data-kz'), null);
    });
  };
})();
