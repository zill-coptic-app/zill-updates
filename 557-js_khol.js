/* Arabic-Indic digits for list numbers, same as the rest of the app. */
var zArNum = function (v) { try { return (typeof toArabicDigits === 'function') ? toArabicDigits(v) : String(v); } catch (e) { return String(v); } };
/* الخولاجي — نفس ترتيب وتدفق تطبيق القطمارس بثيم ظل، بدون أي ملاحظات.
   الأقسام الأربعة (رفع بخور باكر، الحمل، الباسيلي، الغريغوري) تفتح مباشرة على أول قسم، والتنقل بين الأقسام من القايمة المنسدلة؛ الرجوع للخولاجي. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  let P = null;
  async function load() {
    if (P) return P;
    P = await (await fetch('content/packs/khol2-ar.json')).json();
    /* an entry may point at a section that already lives elsewhere in the pack, so the same text
       opens from two places without a second copy: {"ref":"s.<season>.<section>"} or "g.<group>.<section>". */
    try {
      const deref = r => {
        const m = String(r).split('.');
        if (m[0] === 's') { const se = ((P.groups[5] || {}).seasons || [])[+m[1]]; return se && se.secs ? se.secs[+m[2]] : null; }
        if (m[0] === 'g') { const g = P.groups[+m[1]]; return g && g.secs ? g.secs[+m[2]] : null; }
        return null;
      };
      (P.groups || []).forEach(g => { if (Array.isArray(g.secs)) g.secs = g.secs.map(s => (s && s.ref) ? (deref(s.ref) || s) : s); });
    } catch (e) {}
    return P;
  }

  /* القراءات بتيجي أجزاء. التبديل بيحصل بس لما كل الأجزاء توصل سليمة والـsha256 المدمج يطابق الفهرس؛
     لو أي جزء ناقص أو من نسخة تانية، التطبيق يفضل على آخر نسخة كاملة متحقق منها (أو نسخة الأجزاء القديمة). */
  const RD_PARTS = 'content/packs/khol_rd_parts.json', RD_ST = 'zill_khol_rd_';
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  async function fetchJson(url, tries) {
    for (let i = 0; i < (tries || 3); i++) {
      try { const r = await fetch(url, { cache: 'no-store' }); if (r.ok) return await r.json(); } catch (e) {}
      await new Promise(z => setTimeout(z, 350 * (i + 1)));
    }
    return null;
  }
  async function sha256Hex(txt) {
    if (!(window.crypto && crypto.subtle && crypto.subtle.digest)) return null;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    return Array.from(new Uint8Array(buf)).map(b => ('0' + b.toString(16)).slice(-2)).join('');
  }
  const canon = obj => JSON.stringify(Object.keys(obj).sort().reduce((o, k) => (o[k] = obj[k], o), {}));
  /* النسخة المدمجة أكبر من مساحة localStorage (١٣٠٠ يوم)، فالكتابة فيه كانت تفشل بصمت وتبقى
     النسخة مكتوبة بلا جسم: بعدها الشرط القديم كان يتخطى الدمج ويرجع للنسخة القديمة بلا أقسام
     الخدمات، فيترسم يوم البصخة كيوم عادي. الحفظ بقى في IndexedDB (مساحته تكفي)، والمفتاح
     لا يُكتب إلا بعد نجاح كتابة الجسم فعلاً. أي فشل في الكتابة يُسجَّل، ولا يُسكت عنه. */
  const IDB_NAME = 'zill-khol-rd', IDB_STORE = 'body';
  let idbP = null;
  function idb() {
    if (idbP) return idbP;
    idbP = new Promise((res, rej) => {
      try {
        if (!window.indexedDB) return rej(new Error('no indexedDB'));
        const r = indexedDB.open(IDB_NAME, 1);
        r.onupgradeneeded = () => { try { r.result.createObjectStore(IDB_STORE); } catch (e) {} };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error || new Error('indexedDB open failed'));
      } catch (e) { rej(e); }
    });
    return idbP;
  }
  function idbGet(k) {
    return idb().then(db => new Promise((res, rej) => {
      const t = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(k);
      t.onsuccess = () => res(t.result == null ? null : t.result);
      t.onerror = () => rej(t.error);
    })).catch(e => { console.warn('khol rd: read failed', e); return null; });
  }
  function idbPut(k, v) {
    return idb().then(db => new Promise((res, rej) => {
      const t = db.transaction(IDB_STORE, 'readwrite').objectStore(IDB_STORE).put(v, k);
      t.onsuccess = () => res(true);
      t.onerror = () => rej(t.error);
    })).catch(e => { console.warn('khol rd: write failed', e); return false; });
  }
  let RD = null;
  async function loadRd() {
    if (RD) return RD;
    /* نسخة محفوظة: الفهرس الحيّ هو الحكم على صلاحيتها؛ نسخة بلا جسم لا تُستخدم أبداً. */
    const storedV = lsGet(RD_ST + 'ver');
    let storedBody = await idbGet('body');
    let storedVer = await idbGet('ver');
    if (!storedBody) {
      const lsBody = lsGet(RD_ST + 'body');
      if (lsBody) { storedBody = lsBody; storedVer = storedV; }
    }
    if (storedBody && storedVer) { try { RD = JSON.parse(storedBody); } catch (e) { RD = null; } }
    try {
      const idx = await fetchJson(RD_PARTS, 2);
      if (RD && idx && idx.version && idx.version === storedVer) return RD;
      if (idx && idx.parts && idx.parts.length && idx.version) {
        const got = await Promise.all(idx.parts.map(p => fetchJson('content/packs/' + p.name, 3)));
        if (got.every(Boolean)) {
          const merged = {}; for (const g of got) Object.assign(merged, g);
          const body = canon(merged);
          const sha = await sha256Hex(body);
          if (sha && sha === idx.sha256) {
            RD = merged;
            const ok = await idbPut('body', body);
            if (ok) await idbPut('ver', idx.version);
            else { try { localStorage.removeItem(RD_ST + 'ver'); } catch (e) {} }
          }
        }
      }
    } catch (e) { console.warn('khol rd: merge failed', e); }
    if (!RD) { try { RD = await (await fetch('content/packs/khol_rd.json')).json(); } catch (e) { RD = {}; } }
    return RD;
  }
  /* التحميل بقى بالجزء: الفهرس فيه خريطة (يوم → جزء)، فالقارئ بيجيب جزء اليوم المطلوب بس
     بدل ما ينزّل ١٢٢ جزء (٢٣ ميجا) قبل ما يعرض حاجة. كل جزء بيتحقق بالـsha256 بتاعه
     وبيتخزن لوحده في IndexedDB، فالفتح التاني بيقرأ من الجهاز. */
  let RD_IDX = null;
  const rdKeyOf = d => d.getFullYear() + '-' + ((d.getMonth() + 1) < 10 ? '0' : '') + (d.getMonth() + 1) + '-' + (d.getDate() < 10 ? '0' : '') + d.getDate();
  async function loadRdIndex() {
    if (RD_IDX) return RD_IDX;
    const idx = await fetchJson(RD_PARTS, 2);
    if (idx && idx.parts && idx.parts.length) RD_IDX = idx;
    return RD_IDX;
  }
  async function loadRdDay(dateKey) {
    if (RD && RD[dateKey]) return 'ok';
    const idx = await loadRdIndex();
    if (!idx) { if (!RD) { try { RD = await (await fetch('content/packs/khol_rd.json')).json(); } catch (e) { RD = {}; } } return (RD && RD[dateKey]) ? 'ok' : 'nodata'; }
    const name = (idx.days && idx.days[dateKey]) || null;
    if (!name) return 'nodata';
    const meta = (idx.parts.filter(p => p.name === name)[0]) || {};
    let body = await idbGet('p:' + name);
    if (!body) {
      /* الـsha في الفهرس محسوب على بايتات الملف المنشور نفسه، فنتحقق من النص قبل ما نحوّله JSON. */
      let txt = null;
      for (let i = 0; i < 3 && txt == null; i++) {
        try { const r = await fetch('content/packs/' + name, { cache: 'no-store' }); if (r.ok) txt = await r.text(); } catch (e) {}
        if (txt == null) await new Promise(z => setTimeout(z, 350 * (i + 1)));
      }
      if (txt == null) { console.warn('khol rd: part not loaded', name); return 'failed'; }
      if (meta.sha256) { const sha = await sha256Hex(txt); if (sha !== meta.sha256) { console.warn('khol rd: part sha mismatch', name); return 'failed'; } }
      body = txt;
      await idbPut('p:' + name, body);
    }
    let obj = null; try { obj = JSON.parse(body); } catch (e) { obj = null; }
    if (!obj) { console.warn('khol rd: part unreadable', name); return 'failed'; }
    RD = RD || {}; Object.assign(RD, obj);
    return (RD && RD[dateKey]) ? 'ok' : 'failed';
  }
  let KD = null;
  async function loadDates() { if (KD) return KD; try { KD = await (await fetch('content/packs/khol_dates.json')).json(); } catch (e) { KD = null; } return KD; }

  /* صلوات تَبريك opens on the book's own title page (folio ٩١٧), and its أبانا rubric keeps the
     Coptic incipit printed with it. The big pack is not touched: the title screen ships on its own. */
  /* folio ٩١٧, the book's own title page for صلوات تَبريك */
  const TAB_HEAD = {"t": "صلوات تبريك أو بركة", "parts": [{"a": "وهي"}, {"a": "صلاة على خبز البركة، ثم خمس صلوات على المائدة فإحداها قبل الأكل وأربع بعده، ثم صلاة على الزيت، وصلاة على الماء وصلاة على المسافر."}]};
  let TAB_SECS = null;
  const ABANA_COP = ' \u2ca0\u2c89\u2c93\u2c93\u2c93\u2ca7 \u2c89\u2ca7\u2c93\u2c89\u2c93 \u2c9b\u2c93\u2ca8\u2c8f\u2c9f\u2c93';
  async function loadTab() {
    if (TAB_SECS) return TAB_SECS;
    await load();
    const g = P && P.groups && P.groups[7];
    if (!g || !g.secs) return null;
    const head = TAB_HEAD;
    const secs = g.secs.map(function (sec) {
      if (sec.t !== 'صلاة لأجل المسافر' || !sec.parts) return sec;
      const parts = sec.parts.map(function (p) {
        const a = String((p && p.a) || '');
        if (!p || !p.rubric || a.indexOf('أبانا') < 0 || /[\u2C80-\u2CFF]/.test(a)) return p;
        return Object.assign({}, p, { a: a.replace(/\s+$/, '') + ABANA_COP });
      });
      return Object.assign({}, sec, { parts: parts });
    });
    TAB_SECS = (head && head.t) ? [head].concat(secs) : secs;
    return TAB_SECS;
  }
  const SVCKEY = { 1: 'hamal', 2: 'basil', 3: 'greg' };
  const DAYSECS = {};
  /* The daily readings (Paul, Catholicon, Praxis, Psalm, Gospel and what goes with them) change by date: each stays hidden until its exact text for that date is in khol_rd.json. */
  const isReadingTitle = t => {
    const n = String(t || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/[^\u0600-\u06FF\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
    return /(^| )(ال)?(انجيل|بولس|كاثوليكون|ابركسيس|مزمور|مزمورعربي)( |$)/.test(n);
  };
  function daySecs(gi) {
    const key = SVCKEY[gi]; if (!KD || !KD[key]) return null;
    const D = KD[key];
    const kd = (typeof katDate === 'function') ? katDate() : new Date();
    const d0 = new Date(2026, 0, 1);
    let n = Math.round((Date.UTC(kd.getFullYear(), kd.getMonth(), kd.getDate()) - Date.UTC(2026, 0, 1)) / 86400000);
    if (n < 0) n = 0; if (n > 1460) n = 1460;
    const li = D.days[n]; const ridx = D.lists[li]; if (!ridx) return null;
    const out = [];
    const pad = x => (x < 10 ? '0' : '') + x;
    const rdDay = (gi === 1 && RD) ? RD[kd.getFullYear() + '-' + pad(kd.getMonth() + 1) + '-' + pad(kd.getDate())] : null;
    /* A day the reference lays out as services (البصخة: الساعة الأولى … الحادية عشر عشية ثلاثاء البصخة)
       is not five readings. It opens on the reference's own service names, in its order, and each service
       carries its readings in order. No label is invented: the only line above a reading is the reading's
       own book and reference, and the only headings are the reference's own service and part names. */
    if (rdDay && Array.isArray(rdDay.groups) && rdDay.groups.length) {
      return rdDay.groups.map((g, gi2) => {
        const parts = [];
        if (gi2 === 0 && rdDay.title) parts.push({ role: 'عنوان', a: String(rdDay.title) });
        (g.subs || []).forEach(sub => {
          const st = String(sub.t == null ? '' : sub.t).trim();
          Object.keys(sub.slots || {}).forEach(k => {
            if (st) parts.push({ role: 'عنوان', a: st });
            (sub.slots[k] || []).forEach(x => parts.push(x));
          });
        });
        return { t: String(g.t == null ? '' : g.t), parts: parts };
      });
    }
    for (const j of ridx) {
      const r = D.refs[j];
      const s = r[0] === 'g' ? P.groups[gi].secs[r[1]] : (r[0] === 's' ? P.groups[5].seasons[r[1]].secs[r[2]] : P.groups[0].secs[r[2]]);
      if (!s) continue;
      /* A section the reference lists for the day but carries no text for must still appear in the order: it opens on a one-line note instead of a blank page. A section we removed from the menu on purpose (KH_HIDDEN) stays out. */
      if (!isReadingTitle(s.t)) {
        if (!(r[0] === 'g' && khHidden(gi, r[1]))) out.push(hasText(s) ? s : Object.assign({}, s, { noText: true }));
      }
      else if (rdDay && rdDay[String(s.t).trim()]) out.push({ t: s.t, parts: rdDay[String(s.t).trim()] });
      else if (r[0] === 'g' && (KH_SHOW_TEXT[gi] || []).indexOf(r[1]) !== -1 && hasText(s)) out.push(s);
      else if (khNoText(s.t)) out.push({ t: s.t, noText: true });
    }
    return out.length ? out : null;
  }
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
    h += '<div class="kz-c kz-ar" data-kzv="1">' + esc(aClean) + '</div>';
    if (hasM) h += '<div class="kz-c kz-tr">' + esc(p.m) + '</div>';
    if (hasC) h += '<div class="kz-c kz-cop" dir="ltr" lang="cop">' + esc(clean(p.c)) + '</div>';
    if (hasE) h += '<div class="kz-c kz-en" dir="ltr" lang="en">' + esc(p.e) + '</div>';
    h += '</div>';
    return h;
  }
  /* s83: date box in the reading header — Gregorian large, Coptic small underneath. */
  function dateChip() {
    const top = document.querySelector('#scr-read .rtop'); if (!top) return;
    let el = document.getElementById('kzDateChip');
    if (!el) { el = document.createElement('div'); el.id = 'kzDateChip'; el.className = 'kz-datechip'; top.appendChild(el); }
    let d; try { d = (typeof katDate === 'function') ? katDate() : new Date(); } catch (e) { d = new Date(); }
    let greg = '';
    try { if (typeof formatGregorianAr === 'function') greg = formatGregorianAr(d); } catch (e) {}
    if (!greg) {
      const M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
      const ad = x => (typeof toArabicDigits === 'function') ? toArabicDigits(x) : String(x);
      greg = ad(d.getDate()) + ' ' + M[d.getMonth()] + ' ' + ad(d.getFullYear());
    }
    let cop = '';
    try {
      if (typeof toCoptic === 'function') {
        const c = toCoptic(d), ad = x => (typeof toArabicDigits === 'function') ? toArabicDigits(x) : String(x);
        cop = ad(c.day) + ' ' + c.monthName + ' ' + ad(c.year);
      }
    } catch (e) {}
    let rolled = false;
    try { rolled = d.toDateString() !== new Date().toDateString(); } catch (e) {}
    el.dataset.rolled = rolled ? '1' : '';
    el.innerHTML = '<div class="kz-dc-g">' + esc(greg) + '</div>' + (cop ? '<div class="kz-dc-c">' + esc(cop) + '</div>' : '');
  }
  const _zxShowPage = window.zxShowPage;
  window.zxShowPage = function () {
    const c = document.getElementById('kzDateChip'); if (c) c.remove();
    return _zxShowPage.apply(this, arguments);
  };
  function show(title, html, back) { window.zxShowPage(title, '', 'الخولاجى المقدس', html, back); return document.getElementById('readBody'); }
  function menuHtml(items) { return '<div class="kz-menu">' + items.map((m, i) => m[1] ? '<div class="kz-btn" role="button" data-kz="' + (m[2] != null ? m[2] : i) + '">' + esc(m[0]) + '</div>' : '').join('') + '</div>'; }
  /* The six ذكصولوجيات the reference files under its psalmody (إبصلمودية سنوي 332 مارمرقس، 356 مارينا، 312 السمائيين، 330 الآباء الرسل، وأحد القديسين وحضور البابا من فهرسه) and not in الخولاجي. They are out of this menu and live in «التسبحة» instead; they stay in the pack so no other section moves. Matched by title, because رفع بخور باكر lists either the pack's own order or that day's reading list, and the two number the same sections differently. */
  const KH_MOVED = ["ذكصولوجية السمائيين", "ذكصولوجية الاباء الرسل", "ذكصولوجية مارمرقس", "ذكصولوجية مارينا", "ذكصولوجية احد القديسين", "ذكصولوجية في حضور البابا"];
  const khKey = t => String(t || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/\s+/g, ' ').trim();
  const KH_MOVED_N = KH_MOVED.map(khKey);
  const khKeep = s => KH_MOVED_N.indexOf(khKey(s && s.t)) < 0;
  /* An empty section is a blank page the user cannot tell from a broken one. The pack keeps it
     (the reference has the heading with no text, or the text is still missing); the menus skip it. */
  /* Sections whose text is known wrong (the print text has not arrived yet) stay in the pack but
     must not open: index numbers are 0-based inside their group. */
  /* Three الحمل entries the reference lists but carries no text for: مقدمة السنكسار (its text changes by day), المزمور قبطي and الانجيل قبطي (the reference prints the gospel frame, not the reading). They keep their title and open on a note, never on a blank page and never with text we invent. */
  const KH_NOTEXT = ['مقدمة السنكسار', 'المزمور قبطي', 'الانجيل قبطي', 'الانجيل العربي',
                     'المزمور القبطي', 'مرد إنجيل ثاني'];
  const khNrm = t => String(t == null ? '' : t).replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064A').replace(/[^\u0600-\u06FF\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const khNoText = t => KH_NOTEXT.some(x => khNrm(x) === khNrm(t));
  /* The note line says why the page is empty. «الانجيل العربي» is empty because the Khulagi never prints the gospel reading — it is read from the القطمارس — so it gets its own line, not the generic one. */
  const KH_NOTE = { 'مقدمة السنكسار': 'تُقرأ مقدمة السنكسار من السنكسار',
                    'الانجيل العربي': 'الإنجيل يُقرأ من القطمارس',
                    'المزمور قبطي': 'المزمور يُقرأ من القطمارس',
                    'الانجيل قبطي': 'الإنجيل يُقرأ من القطمارس' };
  const khNote = t => { const k = Object.keys(KH_NOTE).find(x => khNrm(x) === khNrm(t)); return k ? KH_NOTE[k] : 'لا يوجد نص لهذه الصلاة في المرجع'; };
  /* «مزمور القداس» (الحمل #٦١) is a reading-titled slot but it now carries the print's psalm for Sundays and feasts: it shows on every day with that text, not only when the day's readings table happens to have an entry. */
  const KH_SHOW_TEXT = { 1: [60] };
  const KH_HIDDEN = { 1: [74], 2: [51, 52, 53, 62, 78, 80], 3: [62, 63, 66] };   /* nothing is hidden in الحمل any more: «الانجيل العربي» is empty and opens on the note line, «مزمور القداس» carries the print's four psalm variants */
  const khHidden = (gi, idx) => (KH_HIDDEN[gi] || []).indexOf(idx) !== -1;
  const hasText = s => {
    if (!s) return false;
    if (typeof s.a === 'string' && s.a.trim()) return true;                 /* readings rows: {t, parts} */
    if (Array.isArray(s.parts)) return s.parts.some(p => p && ['a', 'm', 'c', 's'].some(k => typeof p[k] === 'string' && p[k].trim()));
    return false;
  };
  const secsOf = (gi, ssi) => {
    if (gi === 7 && TAB_SECS) return TAB_SECS;
    const out = (ssi == null && DAYSECS[gi]) ? DAYSECS[gi] : (ssi == null ? P.groups[gi].secs : P.groups[gi].seasons[ssi].secs);
    return (gi === 0 && ssi == null) ? out.filter(khKeep) : out;
  };
  const bk = (gi, ssi) => 'kholsec:' + gi + (ssi == null ? '' : '.' + ssi);
  function secList(title, secs, gi, ssi, back) {
    const shown = secs.map((s, i) => ({ s, i })).filter(o => (hasText(o.s) || o.s.noText) && !khHidden(gi, o.i));
    const rb = show(title,
      '<div class="kz-menu">' + shown.map((o, n) => '<div class="kz-btn kz-sec" role="button" data-kz="' + o.i + '">' + zArNum(n + 1) + '. ' + esc(o.s.t) + '</div>').join('') + '</div>', back);
    rb.classList.add('kz-on');
    rb.querySelectorAll('[data-kz]').forEach(el => el.onclick = () => openRead(gi, ssi, +el.getAttribute('data-kz'), bk(gi, ssi)));
  }
  async function openGroup(gi, ssi) {
    if (gi === 7) await loadTab();
    await load(); const g = P.groups[gi];
    if (ssi == null && SVCKEY[gi]) {
      await loadDates();
      let _kd; try { _kd = (typeof katDate === 'function') ? katDate() : new Date(); } catch (e) { _kd = new Date(); }
      const _st = await loadRdDay(rdKeyOf(_kd));
      /* جزء القراءات مش موجود أو ناقص: نقولها للمستخدم صريحة بدل شاشة فاضية أو يوم عادي غلط. */
      if (_st === 'failed') {
        show('الخولاجى المقدس', '<div class="kz-note" style="padding:18px 14px;line-height:1.9">قراءات النهاردة مش موجودة على الجهاز ومش قادر أحمّلها دلوقتي. اتأكد من الاتصال بالإنترنت وجرّب تاني.</div>', 'kholmenu');
        return;
      }
      const ds = daySecs(gi);
      if (ds) { DAYSECS[gi] = ds; return openRead(gi, null, 0, 'kholmenu'); }
      if (g.secs) { const rest = g.secs.filter(s => !isReadingTitle(s.t)); if (rest.length) { DAYSECS[gi] = rest; return openRead(gi, null, 0, 'kholmenu'); } }
    }
    if (g.seasons && ssi == null) {
      show(g.t, '<div class="kz-menu">' + g.seasons.map((s, i) => '<div class="kz-btn" role="button" data-kz="' + i + '">' + esc(s.t) + '</div>').join('') + '</div>', 'kholmenu')
        .classList.add('kz-on');
      document.querySelectorAll('#readBody [data-kz]').forEach(el => el.onclick = () => openGroup(gi, +el.getAttribute('data-kz')));
      return;
    }
    if (g.seasons) return secList(g.seasons[ssi].t, g.seasons[ssi].secs, gi, ssi, bk(gi, null));
    openRead(gi, null, 0, 'kholmenu');
  }
  async function openRead(gi, ssi, si, back) {
    const PP = await load();
    const secs = secsOf(gi, ssi);
    if (si < 0) si = 0; if (si > secs.length - 1) si = secs.length - 1;
    let cur = si;
    /* which liturgy is this? the reader must never leave the user guessing between الباسيلي and الغريغوري */
    const gObj = PP.groups[gi] || {};
    const seasonName = (ssi != null && gObj.seasons && gObj.seasons[ssi]) ? gObj.seasons[ssi].t : '';
    const headOf = (t) => {
      const parts = [];
      if (gObj.t) parts.push(gObj.t);
      if (seasonName) parts.push(seasonName);
      parts.push(t);
      return parts.join(' — ');
    };
    const rb = show(secs[cur].t,
      '<div class="kz-tog"><label><input type="checkbox" checked data-c="ar"> ع</label><label><input type="checkbox" checked data-c="tr"> م</label><label><input type="checkbox" checked data-c="cop"> ق</label><label><input type="checkbox" data-c="en"> E</label></div>' +
      '<div class="kz-pick"><div class="kz-nav" id="kzPrev">‹</div>' +
      '<div class="kz-drop-wrap"><div class="kz-selbtn" id="kzSelBtn" role="button"></div><div class="kz-drop" id="kzDrop"></div></div>' +
      '<div class="kz-nav" id="kzNext">›</div></div>' +
      '<div id="kzBody"></div>', back);
    rb.classList.add('kz-on'); rb.classList.add('kz-h-en');
    dateChip();
    /* the liturgy name sits with the date, not in the title: the reader must know which mass this is
       without the header growing to four lines. */
    try {
      const chip = document.getElementById('kzDateChip');
      if (chip) {
        let lit = document.getElementById('kzLit');
        if (!lit) { lit = document.createElement('div'); lit.id = 'kzLit'; lit.className = 'kz-lit'; chip.appendChild(lit); }
        const rolledNow = !!(document.getElementById('kzDateChip') || {}).dataset && document.getElementById('kzDateChip').dataset.rolled === '1';
        lit.textContent = [rolledNow ? 'خدمة بعد العشية' : '', gObj.t || '', seasonName].filter(Boolean).join(' · ');
      }
    } catch (e) {}
    const btn = document.getElementById('kzSelBtn'), drop = document.getElementById('kzDrop'), body = document.getElementById('kzBody');
    const titleEl = document.getElementById('readTitle');
    const closeDrop = () => drop.classList.remove('kz-open');
    const draw = () => {
      const x = secs[cur];
      btn.innerHTML = '<span class="kz-selbtn-t">' + zArNum(cur + 1) + '. ' + esc(x.t) + '</span><svg class="kz-chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      if (titleEl && titleEl.firstChild) titleEl.firstChild.textContent = x.t;
      if (window.zClearVerseSheet) window.zClearVerseSheet();
      const ph = (x.parts || []).map(partHtml).join('');
      body.innerHTML = ph.trim() ? ph : '<div class="kz-empty">' + esc(khNote(x.t)) + '</div>';
      const tg = rb.querySelector('.kz-tog'); if (tg) tg.style.display = (gi === 7 && cur === 0) ? 'none' : '';
      /* a section the reference carries with no Coptic must not show ق lit and empty */
      const copBox = rb.querySelector('.kz-tog input[data-c="cop"]');
      if (copBox) {
        const anyCop = (x.parts || []).some(p => p && typeof p.c === 'string' && p.c.trim());
        copBox.disabled = !anyCop;
        const lbl = copBox.parentElement; if (lbl) lbl.classList.toggle('kz-off', !anyCop);
        rb.classList.toggle('kz-h-cop', !anyCop || !copBox.checked);
      }
      body.querySelectorAll('[data-kzv]').forEach(el => el.onclick = ev => {
        ev.stopPropagation();
        if (window.getSelection && String(window.getSelection()).length > 0) return;
        body.querySelectorAll('[data-kzv].vsel').forEach(o => o.classList.remove('vsel'));
        el.classList.add('vsel');
        const txt = el.textContent.trim();
        if (!txt || !window.zShowVerseSheet) return;
        window.zShowVerseSheet(() => ({ text: txt, ref: x.t, expl: true }));
      });
      const rs = document.querySelector('#scr-read .read-scroll'); if (rs) rs.scrollTop = 0;
    };
    const drawDrop = () => {
      drop.innerHTML = secs.map((x, i) => '<div class="kz-drop-it' + (i === cur ? ' kz-cur' : '') + '" data-i="' + i + '">' + zArNum(i + 1) + '. ' + esc(x.t) + '</div>').join('');
      drop.querySelectorAll('[data-i]').forEach(el => el.onclick = ev => { ev.stopPropagation(); cur = +el.getAttribute('data-i'); closeDrop(); draw(); });
      const c = drop.querySelector('.kz-cur'); if (c) drop.scrollTop = Math.max(0, c.offsetTop - 80);
    };
    btn.onclick = ev => {
      ev.stopPropagation();
      if (drop.classList.contains('kz-open')) return closeDrop();
      drawDrop();
      const r = btn.getBoundingClientRect();
      drop.style.top = (r.bottom + 6) + 'px';
      drop.style.left = r.left + 'px';
      drop.style.width = r.width + 'px';
      drop.classList.add('kz-open');
    };
    document.addEventListener('click', closeDrop);
    document.getElementById('kzPrev').onclick = () => { if (cur > 0) { cur--; draw(); } };
    document.getElementById('kzNext').onclick = () => { if (cur < secs.length - 1) { cur++; draw(); } };
    document.querySelectorAll('.kz-tog input').forEach(i => i.onchange = () => rb.classList.toggle('kz-h-' + i.dataset.c, !i.checked));
    draw();
  }
  window.zOpenKholSec = ref => { const p = String(ref).split('.'); return openGroup(+p[0], p.length > 1 ? +p[1] : null); };
  window.zOpenKhol = async function () {
    const PP = await load(); const o = document.getElementById('emManj'); if (o) o.remove();
    Object.keys(DAYSECS).forEach(k => delete DAYSECS[k]); await loadDates();
    /* The reference lists رفع بخور باكر، الحمل، الباسيلي، الغريغوري، لغة الإشارة، ألحان المناسبات و الأعياد in that order; لغة الإشارة stays hidden until the book itself is built, and the parts the reference does not carry follow in their existing order. The badge carries the PACK index, never the display position, so every stored route still lands on the same text. */
    /* صلوات القِسَم is not in this list: the reference carries it as its own المنجلية entry (a numbered flat text), which is where it opens from, so showing it here too would be a second copy. Its group stays in the pack untouched, only out of this menu. */
    const KH_ORDER = [0, 1, 2, 3, 5, 4, 6, 8, 7, 9, 10];
    const khOrder = KH_ORDER.concat(PP.groups.map((g, i) => i).filter(i => KH_ORDER.indexOf(i) < 0 && i !== 6));
    const items = khOrder.filter(i => PP.groups[i]).map(i => [PP.groups[i].t, PP.groups[i].secs || PP.groups[i].seasons, i]);
    show('الخولاجى المقدس', menuHtml(items), 'home');
    document.querySelectorAll('#readBody [data-kz]').forEach(el => {
      const gi = +el.getAttribute('data-kz'); const g = PP.groups[gi]; const ss = g && (g.secs || g.seasons);
      if (ss && ss.length) el.onclick = () => openGroup(gi, null);
    });
  };
})();
