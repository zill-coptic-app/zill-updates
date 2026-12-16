/* OT chapter commentary reader. Data in js/otc/b<bookId>.js, loaded on demand. */
const ZOTC_NOTE = 'هذا الشرح مجمَّع من المفسّرين المذكورين في مصادر كل أصحاح، وليس بيانًا كنسيًّا رسميًّا، ويحتاج مراجعة كنسية. أقوال الآباء منقولة عبر هذه الشروح ولم تُراجع على أصولها.';
function zOtcLoad(book) {
  return new Promise(res => {
    if (window.ZOTC && ZOTC[book]) return res();
    const s = document.createElement('script'); s.src = 'js/otc/b' + book + '.js'; s.onload = () => res(); s.onerror = () => res(); document.head.appendChild(s);
  });
}
function zOtcRange(v) {
  return String(v).split(/([،,\-\u2013])/).map(x => /^[،,\-\u2013]$/.test(x) ? (x === '-' || x === '\u2013' ? '\u2013' : '\u060C ') : toArabicDigits(x.trim())).join('');
}
function zOtcBuild(book, ch) {
  const B = window.ZOTC && ZOTC[book], c = B && B.ch[ch]; if (!c) return null;
  const el = (t, cls, x) => { const e = document.createElement(t); if (cls) e.className = cls; if (x !== undefined) e.textContent = x; return e; };
  const paras = (p, t) => String(t).split(/\n{2,}/).forEach(x => { x = x.trim(); if (x) p.appendChild(el('p', 'otc-p', x)); });
  const sec = (title, text, parent) => { if (!text) return; parent.appendChild(el('h4', '', title)); paras(parent, text); };
  const d = el('details', 'chfacts otc');
  d.appendChild(el('summary', '', 'تفسير الأصحاح'));
  const first = Math.min.apply(null, Object.keys(B.ch).map(Number)), last = Math.max.apply(null, Object.keys(B.ch).map(Number));
  if (ch === first) {
    if (B.intro) { d.appendChild(el('h4', '', 'مدخل إلى السفر')); paras(d, B.intro); }
    sec('الكاتب والتاريخ', B.authdate, d); sec('موضوع السفر وغايته', B.theme, d); sec('الخلفية التاريخية', B.hist, d);
    if (B.outline && B.outline.length) { d.appendChild(el('h4', '', 'تقسيم السفر')); const ul = el('ul'); B.outline.forEach(x => ul.appendChild(el('li', '', x))); d.appendChild(ul); }
    if (B.bsrc && B.bsrc.length) { d.appendChild(el('h4', '', 'مراجع السفر')); B.bsrc.forEach(x => d.appendChild(el('p', 'otc-lbl otc-src', x))); }
  }
  if (c.t) d.appendChild(el('h4', 'otc-title', c.t));
  if (c.i) paras(d, c.i);
  (c.s || []).forEach(s => {
    const h = el('h4', 'otc-rng'); h.appendChild(document.createTextNode('الآيات ')); const b = el('bdi', '', zOtcRange(s[0])); h.appendChild(b);
    if (s[1]) h.appendChild(document.createTextNode('، ' + s[1])); d.appendChild(h);
    if (s[3]) d.appendChild(el('p', 'otc-lbl', s[3]));
    if (s[4]) d.appendChild(el('p', 'otc-lbl', s[4]));
    const LBL = 'من تفسير القمص تادرس يعقوب ملطي:'; const parts = String(s[2]).split(LBL);
    if (parts.length === 1) paras(d, s[2]);
    else { paras(d, parts[0]); parts.slice(1).forEach(q => { const bq = el('blockquote', 'otc-q'); bq.appendChild(el('div', 'otc-qs', 'نص منقول من تفسير القمص تادرس يعقوب ملطي')); paras(bq, q); d.appendChild(bq); }); }
  });
  sec('المعاني اللاهوتية', c.m, d); sec('الأشخاص والأحداث', c.p, d); sec('رموز ونبوات', c.y, d);
  if (c.r && c.r.length) { d.appendChild(el('h4', '', 'إشارات في الكتاب')); const ul = el('ul'); c.r.forEach(r => { const li = el('li'); li.appendChild(el('b', '', r[0] ? r[0] + (r[1] ? ': ' : '') : '')); li.appendChild(document.createTextNode(r[1] || '')); ul.appendChild(li); }); d.appendChild(ul); }
  if ((c.f && c.f.length) || c.fn) {
    d.appendChild(el('h4', '', 'أقوال الآباء'));
    (c.f || []).forEach(f => { const q = el('p', 'otc-p'); q.appendChild(el('b', '', f[0] ? f[0] + ': ' : '')); q.appendChild(document.createTextNode(f[1] + (f[2] ? ' (' + f[2] + ')' : ''))); d.appendChild(q); });
    if (c.fn) d.appendChild(el('p', 'otc-lbl', c.fn));
  }
  sec('تطبيق روحي', c.a, d); sec('الخلاصة', c.u, d);
  if (c.src && c.src.length) { d.appendChild(el('h4', '', 'المصادر')); c.src.forEach(i => d.appendChild(el('p', 'otc-lbl otc-src', (B.srcs || [])[i]))); }
  if (ch === last && B.conclusion) { d.appendChild(el('h4', '', 'خاتمة السفر')); paras(d, B.conclusion); }
  const rn = (c.rn || []).concat(ch === first ? (B.brn || []) : []);
  if (rn.length) { const q = el('details', 'otc-rn'); q.appendChild(el('summary', '', 'ملاحظات المراجعة')); rn.forEach(x => q.appendChild(el('p', 'otc-lbl', x))); d.appendChild(q); }
  d.appendChild(el('p', 'otc-lbl', ZOTC_NOTE));
  return d;
}
function zOtcMount(book, ch) {
  zOtcLoad(book.id).then(() => {
    const rb = document.getElementById('readBody');
    if (!rb || !(BIBLE.book === book && BIBLE.chapter === ch) || rb.querySelector('.otc')) return;
    const d = zOtcBuild(book.id, ch); if (d) rb.appendChild(d);
  });
}
