/* Arabic-Indic digits for list numbers, same as the rest of the app. */
var zArNum = function (v) { try { return (typeof toArabicDigits === 'function') ? toArabicDigits(v) : String(v); } catch (e) { return String(v); } };
/* الخولاجي */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  const TOG = [['ar', 'ع'], ['tr', 'م'], ['cp', 'ق'], ['en', 'E']];
  const MAIN = [['رفع بخور باكر', 'baker'], ['الحمل', 'hamal'], ['القداس الباسيلي', 'basil'], ['القداس الغريغوري', 'greg'], ['لغة الإشارة', null], ['ألحان المناسبات والأعياد', 'mon']];
  /* ترتيب وأسماء المواسم: من أسماء الملفات (يتراجع) */
  const BASE = [['sanawy', 'السنوي'], ['29', 'يوم ٢٩ من الشهر القبطي'], ['hatour', 'هاتور'], ['kiak', 'الكيهكي'], ['basic', 'الأعياد'], ['bashara', 'البشارة'], ['5etan', 'الختان'], ['khatam', 'الختام'], ['ghetas', 'الغطاس'], ['baramon', 'برمون'], ['milad', 'الميلاد'], ['khetan', 'الختان'], ['kana', 'عرس قانا الجليل'], ['younah', 'صوم يونان'], ['kabir', 'الصوم الكبير'], ['laazer', 'لعازر'], ['shaaneen', 'الشعانين'], ['el', 'خميس العهد'], ['sabt', 'سبت'], ['kyama', 'القيامة'], ['masr', 'مصر'], ['soud', 'الصعود'], ['helol', 'حلول الروح القدس'], ['rosol', 'صوم الرسل'], ['3id', 'عيد الرسل'], ['salib', 'الصليب'], ['nayrouz', 'النيروز'], ['tagali', 'التجلي'], ['hakal', 'الهيكل'], ['shaaneen', 'الشعانين'], ['mary', 'السيدة العذراء']];
  const TOK = { sanawy: 'السنوي', others: 'الأيام العادية', sat: 'السبت', sun: 'الأحد', days: 'أيام الأسبوع', ayam: 'أيام الأسبوع', week: 'أسبوع', refaa: 'الرفاع', hatour: 'هاتور', kyama: 'القيامة', rosol: 'صوم الرسل', '3id': 'عيد الرسل', helol: 'حلول الروح القدس', soud: 'الصعود', before: 'قبل', after: 'بعد', masr: 'مصر', kabir: 'الصوم الكبير', kiak: 'الكيهكي', younah: 'صوم يونان', thurs: 'الخميس', mon: 'الاثنين', tue: 'الثلاثاء', wed: 'الأربعاء', bashara: 'البشارة', basic: 'أساسي', baramon: 'برمون', ghetas: 'الغطاس', milad: 'الميلاد', khetan: 'الختان', '5etan': 'الختان', khatam: 'الختام', hakal: 'الهيكل', el: 'خميس', aahd: 'العهد', nayrouz: 'النيروز', salib: 'الصليب', shaaneen: 'الشعانين', sabt: 'سبت', farah: 'الفرح', laazer: 'لعازر', tagali: 'التجلي', kana: 'عرس قانا', elgalil: 'الجليل', mary: 'السيدة العذراء', '29': '٢٩ من الشهر', fatar: 'الإفطار', days2: '' };
  const NUM = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  function label(season) {
    const parts = (season || 'sanawy').split('_'); const out = [];
    for (const p of parts) { const k = p.toLowerCase(); if (/^\d+$/.test(p) && p !== '29' && p !== '3' && p !== '5') { out.push(NUM(p)); continue; } const t = TOK[k]; out.push(t === undefined ? '' : t); }
    return out.filter(Boolean).join(' ') || 'عام';
  }
  function order(season) { const f = (season || '').split('_').filter(x => x !== 'mary')[0] || 'sanawy'; const i = BASE.findIndex(b => b[0] === f.toLowerCase()); return (i < 0 ? 99 : i) * 2 + ((season || '').indexOf('mary_') === 0 ? 1 : 0); }
  let PACK = null;
  async function load() { if (PACK) return PACK; try { PACK = await packLoadJson('euchologion-app', 'content/packs/euchologion-app.json'); } catch (e) {} return PACK; }
  function rowHtml(r) {
    const [spk, ar, tr, cp, en] = r; let h = '';
    if (spk) h += '<div class="eu-spk">' + esc(spk) + '</div>';
    if (!(ar || tr || cp || en)) return h;
    const solo = ar && !tr && !cp && !en;
    h += '<div class="eu-row' + (solo ? ' eu-solo' : '') + '"><div class="eu-c eu-ar">' + esc(ar) + '</div><div class="eu-c eu-tr">' + esc(tr) + '</div><div class="eu-c eu-cp"><span class="cop" dir="ltr" lang="cop">' + esc(cp) + '</span></div><div class="eu-c eu-en" dir="ltr" lang="en">' + esc(en) + '</div></div>';
    return h;
  }
  function menuHtml(items) { return '<div class="eu-menu">' + items.map((m, i) => m[1] ? '<div class="eu-btn" role="button" data-eg="' + i + '">' + esc(m[0]) + '</div>' : '<div class="eu-btn off"><span>' + esc(m[0]) + '</span><i>قريبًا</i></div>').join('') + '</div>'; }
  function wire(items, fn) { document.querySelectorAll('#readBody [data-eg]').forEach(el => el.onclick = () => fn(items[+el.getAttribute('data-eg')])); }
  function show(title, html) { window.zxShowPage(title, '', 'الخولاجي', html, 'home'); return document.getElementById('readBody'); }
  async function openSections(title, keys) {
    const P = await load(); if (!P) return;
    const valid = keys.filter(k => P.secs[k]);
    const list = title === 'رفع بخور باكر' ? [...new Set(valid)] : valid;
    const titleOf = k => {
      const s = P.secs[k], title = String(s[0] || '').trim();
      if (title && title !== 'Field2') return title;
      const row = s[1].find(r => r[1] && String(r[1]).trim());
      const line = row ? String(row[1]).trim() : title;
      return line.length > 85 ? line.slice(0, 85).replace(/\s+\S*$/, '') + '…' : line;
    };
    const opts = list.map((k, i) => '<option value="' + i + '">' + esc(zArNum(i + 1) + '. ' + titleOf(k)) + '</option>').join('');
    const rb = show(title, '<div class="eu-tog" id="euTog">' + TOG.map(t => '<label><input type="checkbox"' + (t[0] === 'en' ? '' : ' checked') + ' data-c="' + t[0] + '"> ' + t[1] + '</label>').join('') + '</div>' +
      '<div class="eu-pick"><div class="eu-nav" id="euPrev">‹</div><select id="euSel" class="eu-sel">' + opts + '</select><div class="eu-nav" id="euNext">›</div></div><div id="euBody"></div>');
    rb.classList.add('eu-on'); rb.classList.add('eu-h-en');
    const sel = document.getElementById('euSel'), body = document.getElementById('euBody');
    const draw = () => { const s = P.secs[list[+sel.value]]; body.innerHTML = '<h2 class="rd-sec-title">' + esc(titleOf(list[+sel.value])) + '</h2><div class="eu-grid">' + s[1].map(rowHtml).join('') + '</div>'; };
    sel.onchange = () => { draw(); window.scrollTo && document.getElementById('readBody').scrollIntoView && 0; };
    document.getElementById('euPrev').onclick = () => { if (+sel.value > 0) { sel.value = String(+sel.value - 1); draw(); } };
    document.getElementById('euNext').onclick = () => { if (+sel.value < list.length - 1) { sel.value = String(+sel.value + 1); draw(); } };
    document.querySelectorAll('#euTog input').forEach(i => i.onchange = () => rb.classList.toggle('eu-h-' + i.dataset.c, !i.checked));
    sel.value = '0'; draw();
  }
  async function openSeasons(svc, title) {
    const P = await load(); if (!P) return;
    if (svc === 'baker') return openSections(title, P.menu.baker['']);
    const seasons = Object.keys(P.menu[svc] || {}).sort((a, b) => order(a) - order(b) || (a < b ? -1 : 1));
    const items = seasons.map(s => [label(s) + (s.indexOf('mary_') === 0 ? '' : ''), s]);
    show(title, menuHtml(items)); wire(items, it => openSections(title + ' - ' + it[0], P.menu[svc][it[1]]));
  }
  window.zxOpenEuch = async function () {
    await load(); const o = document.getElementById('emManj'); if (o) o.remove();
    show('الخولاجي المقدس', menuHtml(MAIN)); wire(MAIN, m => openSeasons(m[1], m[0]));
  };
})();
