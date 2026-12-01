/* الخولاجي — قارئ المطبعة على طريقة القطمارس: قايمة خدمات، اختيار الجزء، أعمدة عربي/قبطي، بدون أي ملاحظات */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  let P = null;
  async function load() { if (P) return P; P = await (await fetch('content/packs/khol-ar.json')).json(); return P; }
  const GROUPS = [
    ['تقديم الحمل', id => id.indexOf('OFFER') === 0],
    ['القداس الباسيلي', id => id.indexOf('BASIL') === 0],
    ['الصلوات السرية والأواشي', id => /^(ABS|PAUL|CATH|GOSPEL|TRISAGION|CATECH|VEIL|PEACE|FATHERS|ASSEMBLIES|OBLATIONS|PEOPLE)/.test(id)],
    ['أواشي وبركات رفع البخور', id => id.indexOf('INC') === 0],
    ['من القداس الغريغوري', id => id.indexOf('GREG') === 0],
    ['صلوات متنوعة', id => id.indexOf('MUT') === 0]
  ];
  const SPK = { 'الكاهن': 'يقول الكاهن', 'الشعب': 'يقول الشعب', 'الشماس': 'يقول الشماس', 'الأسبسمس': 'الأسبسمس', 'يقال': 'يُقال', 'الكاهن أو الشماس': 'يقول الكاهن أو الشماس', 'الشعب والشماس': 'يقول الشعب والشماس', 'الكاهن (متابعة)': '' };
  const HAMISH = /\s*\([^()]*هامش[^()]*\)\s*\.?/g;
  const clean = t => String(t == null ? '' : t).replace(HAMISH, '');
  function partHtml(p) {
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
    const aClean = clean(p.a).trim();
    if (!aClean && !hasC) return '';
    h += '<div class="kz-row' + (hasC ? '' : ' kz-solo') + '">';
    if (hasC) h += '<div class="kz-c kz-cop" dir="ltr" lang="cop">' + esc(clean(p.c)) + '</div>';
    h += '<div class="kz-c kz-ar">' + esc(aClean) + '</div></div>';
    return h;
  }
  function menuHtml(items) { return '<div class="kz-menu">' + items.map((m, i) => '<div class="kz-btn" role="button" data-kz="' + i + '">' + esc(m[0]) + '</div>').join('') + '</div>'; }
  function wire(items, fn) { document.querySelectorAll('#readBody [data-kz]').forEach(el => el.onclick = () => fn(items[+el.getAttribute('data-kz')])); }
  function show(title, html) { window.zxShowPage(title, '', 'الخولاجي', html, 'home'); return document.getElementById('readBody'); }
  async function openGroup(title, secs) {
    const opts = secs.map((s, i) => '<option value="' + i + '">' + esc((i + 1) + '. ' + s.t) + '</option>').join('');
    const rb = show(title,
      '<div class="kz-tog"><label><input type="checkbox" checked data-c="ar"> ع</label><label><input type="checkbox" checked data-c="cop"> ق</label></div>' +
      '<div class="kz-pick"><div class="kz-nav" id="kzPrev">‹</div><select id="kzSel" class="kz-sel">' + opts + '</select><div class="kz-nav" id="kzNext">›</div></div>' +
      '<div id="kzBody"></div>');
    rb.classList.add('kz-on');
    const sel = document.getElementById('kzSel'), body = document.getElementById('kzBody');
    const draw = () => { body.innerHTML = secs[+sel.value].parts.map(partHtml).join(''); const rs = document.querySelector('#scr-read .read-scroll'); if (rs) rs.scrollTop = 0; };
    sel.onchange = draw;
    document.getElementById('kzPrev').onclick = () => { if (+sel.value > 0) { sel.value = String(+sel.value - 1); draw(); } };
    document.getElementById('kzNext').onclick = () => { if (+sel.value < secs.length - 1) { sel.value = String(+sel.value + 1); draw(); } };
    document.querySelectorAll('.kz-tog input').forEach(i => i.onchange = () => rb.classList.toggle('kz-h-' + i.dataset.c, !i.checked));
    sel.value = '0'; draw();
  }
  window.zOpenKhol = async function () {
    const PP = await load(); const o = document.getElementById('emManj'); if (o) o.remove();
    const items = GROUPS.map(g => [g[0], PP.sections.filter(s => g[1](s.id))]).filter(m => m[1].length);
    show('الخولاجي المقدس', menuHtml(items));
    wire(items, m => openGroup(m[0], m[1]));
  };
})();
