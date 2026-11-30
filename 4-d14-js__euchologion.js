/* الخولاجي */
(function () {
  'use strict';
  /* قائمة الخولاجي */
  const MAIN = [['رفع بخور باكر', 'G-BAKER-'], ['الحمل', null], ['القداس الباسيلي', 'BASSEC-'], ['القداس الغريغوري', 'GREGSEC-'], ['لغة الإشارة', null], ['ألحان المناسبات والأعياد', 'sub']];
  const FEAST = [['الكيهكي', 'G-KIAHK-'], ['الميلاد', 'G-MILAD-'], ['برمون الميلاد', 'G-BARMOON-MILAD-'], ['الختان', 'G-KHETAN-'], ['الغطاس', 'G-GHETAS-'], ['برمون الغطاس', 'G-BARMOON-GHETAS-'], ['عرس قانا', 'G-CANA-'], ['الصوم', 'G-SOUM-'], ['لعازر', 'G-LAZARUS-'], ['الصليب', 'G-SALIB-'], ['النيروز', 'G-NAIROUZ-'], ['السنوي', 'G-SANAWY-'], ['يونان', 'G-YOUNAN-'], ['الهيكل', 'G-HEKAL-']];
  const esc = s => String(s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  const CLET = '\\u2C80-\\u2CFF\\u03E2-\\u03EF';
  const RUN = new RegExp('[' + CLET + '][' + CLET + '\\u0300-\\u036F\\u0483\\u00B7\\u2E31\\u2CF9-\\u2CFF:;.,\\s]*', 'g');
  function seg(t) { return esc(t).replace(LAT, x => '<span class="lat" dir="ltr" lang="en">' + x + '</span>'); }
  function lineHtml(l) {
    l = l.replace(/[\u200e\u200f\u202a-\u202e]/g, '');
    let out = '', last = 0, m; RUN.lastIndex = 0;
    while ((m = RUN.exec(l))) { const t = m[0].replace(/\s+$/, ''); out += seg(l.slice(last, m.index)) + '<span class="cop" dir="ltr" lang="cop">' + esc(t) + '</span>'; last = m.index + t.length; RUN.lastIndex = last; }
    return out + seg(l.slice(last));
  }
  let PACK = null;
  async function load() { if (PACK) return PACK; try { PACK = await packLoadJson('euchologion-app', 'content/packs/euchologion-app.json'); } catch (e) {} return PACK; }
  const CL = new RegExp('[' + CLET + ']'), CLG = new RegExp('[' + CLET + ']', 'g'), MK = /[\u064b-\u0652]/, HDR = /^(غوريغورى|غريغورى|باسيلى|باسيليوس|غوريغوري)$/;
  function splitAr(ar, n) {
    const w = ar.split(/\s+/).filter(Boolean), W = w.length; if (!n || !W) return [ar.trim(), ''];
    const m = w.map(x => MK.test(x) ? 1 : 0), anym = m.some(x => x); let best = -1e9, bi = W;
    for (let i = 0; i <= W; i++) {
      let sc = 0; if (anym) for (let j = 0; j < W; j++) sc += j < i ? m[j] : (m[j] ? -2 : 1);
      if (i > 0 && /[.:؟!]$/.test(w[i - 1])) sc += 0.8;
      sc -= (anym ? 1.5 : 3) * Math.abs((W - i) - n) / Math.max(n, 1);
      if (sc > best) { best = sc; bi = i; }
    }
    return [w.slice(0, bi).join(' '), w.slice(bi).join(' ')];
  }
  function rowHtml(l) {
    l = l.replace(/[\u200e\u200f]/g, ''); if (!l.trim()) return '';
    const idx = l.indexOf('\u202a');
    if (idx < 0) { const t = l.trim(); return /^(يقول|يرد|الكاهن|الشماس|الشعب|ثم يقول)/.test(t) && t.length < 60 ? '<div class="eu-spk">' + esc(t) + '</div>' : '<div class="eu-rub">' + esc(t) + '</div>'; }
    const blocks = (l.match(/\u202a[^\u202c]*\u202c?/g) || []).map(x => x.replace(/[\u202a-\u202c]/g, '').trim());
    let cop = '', en = [];
    blocks.forEach(b => { if (CL.test(b) && !cop) cop = b; else if (CL.test(b)) cop += ' ' + b; else en.push(b); });
    const n = (cop.match(/\S+/g) || []).filter(x => CL.test(x)).length;
    const [ar, tr] = splitAr(l.slice(0, idx), n);
    return '<div class="eu-row"><div class="eu-c eu-ar">' + esc(ar) + '</div><div class="eu-c eu-tr">' + esc(tr) + '</div><div class="eu-c eu-cp"><span class="cop" dir="ltr" lang="cop">' + esc(cop) + '</span></div><div class="eu-c eu-en" dir="ltr" lang="en">' + esc(en.join(' ')) + '</div></div>';
  }
  const TOG = [['ar', 'ع'], ['tr', 'م'], ['cp', 'ق'], ['en', 'E']];
  async function openGroup(g) {
    const P = await load();
    if (!P) { window.zxShowPage('الخولاجي', '', 'تعذّر التحميل', '<p class="rd-intro">جرّب مرة تانية.</p>', 'home'); return; }
    const secs = P.sections.filter(s => s.id.indexOf(g[0]) === 0);
    const html = '' +
      '<div class="eu-tog" id="euTog">' + TOG.map(t => '<label><input type="checkbox"' + (t[0] === 'en' ? '' : ' checked') + ' data-c="' + t[0] + '"> ' + t[1] + '</label>').join('') + '</div>' +
      secs.map(s => {
        const lines = String(s.text || '').split('\n').slice(2).filter(x => x.trim()); if (lines.length && HDR.test(lines[0].trim())) lines.shift();
        const fl = '';
        return '<h2 class="rd-sec-title">' + esc(s.t || s.id) + '</h2>' + fl + '<div class="eu-grid">' + lines.map(rowHtml).join('') + '</div>';
      }).join('');
    window.zxShowPage(g[1], '', 'الخولاجي', html, 'home');
    const rb = document.getElementById('readBody'); rb.classList.add('eu-on'); rb.classList.add('eu-h-en');
    document.querySelectorAll('#euTog input').forEach(i => i.onchange = () => rb.classList.toggle('eu-h-' + i.dataset.c, !i.checked));
  }
  function menuHtml(items) { return '<div class="eu-menu">' + items.map((m, i) => m[1] ? '<div class="eu-btn" role="button" data-eg="' + i + '">' + m[0] + '</div>' : '<div class="eu-btn off"><span>' + m[0] + '</span><i>قريبًا</i></div>').join('') + '</div>'; }
  function wire(items, back) {
    const rb = document.getElementById('readBody');
    rb.querySelectorAll('[data-eg]').forEach(el => el.onclick = () => { const m = items[+el.getAttribute('data-eg')]; if (m[1] === 'sub') openFeast(); else openGroup([m[1], m[0]], back); });
  }
  async function openFeast() { await load(); window.zxShowPage('ألحان المناسبات والأعياد', '', 'الخولاجي', menuHtml(FEAST), 'home'); const rb = document.getElementById('readBody'); rb.querySelectorAll('[data-eg]').forEach(el => el.onclick = () => { const m = FEAST[+el.getAttribute('data-eg')]; openGroup([m[1], m[0]]); }); }
  window.zxOpenEuch = async function () {
    await load(); let o = document.getElementById('emManj'); if (o) o.remove();
    window.zxShowPage('الخولاجي المقدس', '', 'الخولاجي', menuHtml(MAIN), 'home'); wire(MAIN);
  };
})();
