/* Offline katameros reader: baked per-Coptic-month reading packs + Arabic
   synaxarium (source: katameros-api, MIT). No network needed at runtime. */
const READINGS = { months: {}, synax: null, synaxFailed: false };

/* Katameros/Synaxarium day turns over at 17:00 (user, 18:05): from 5 pm the app shows the next liturgical day (the eve). */
const KAT_ROLL_HOUR = 17;
function katDate(now) { const d = new Date(now || Date.now()); if (d.getHours() >= KAT_ROLL_HOUR) d.setDate(d.getDate() + 1); return d; }

function pad2(n) { return String(n).padStart(2, '0'); }

async function loadMonthPack(year, month) {
  const key = year + '-' + pad2(month);
  if (READINGS.months[key]) return READINGS.months[key];
  try {
    const pack = await packLoadJson('readings-' + key, 'content/readings/month-' + key + '.json');
    READINGS.months[key] = pack;
    return pack;
  } catch (e) { return null; }
}

/* -> { coptic, day } where day = { gregorian, title, sections[] } | null */
async function readingsForDate(date) {
  const c = toCoptic(date);
  const pack = await loadMonthPack(c.year, c.month);
  const day = pack && pack.days ? (pack.days[String(c.day)] || null) : null;
  return { coptic: c, day };
}

async function synaxEntries(cm, cd) {
  if (!READINGS.synax && !READINGS.synaxFailed) {
    try {
      READINGS.synax = await packLoadJson('synax-ar', 'content/packs/synax-ar.json');
      if (!READINGS.synax) READINGS.synaxFailed = true;
    } catch (e) { READINGS.synaxFailed = true; }
  }
  const days = (READINGS.synax && READINGS.synax.days) || {};
  return { entries: days[cm + '-' + cd] || [] };
}

/* -> { coptic, entries: [{title, text(html)}] } */
async function synaxForDate(date) {
  const c = toCoptic(date);
  const { entries } = await synaxEntries(c.month, c.day);
  return { coptic: c, entries };
}

/* Numeric refs (chapter:verse-range) get LTR isolation so RTL layout can't scramble them. */
function numRef(s) { // LRM around every separator so digit groups keep left-to-right order (Arabic digits + a dash otherwise reorder)
  const M = '\u200E', t = packText(toArabicDigits(s).replace(/\u200E/g, '').replace(/,/g, '،').replace(/-/g, ' – '));
  return '<bdi dir="ltr" class="n">' + '\u2066' + t.replace(/([^٠-٩\s])/g, M + '$1' + M).replace(/\s+/g, ' ') + '\u2069' + '</bdi>'; }

/* Home rows: one per sub-reading that actually carries passages.
   -> [{ tag, label, secIdx, subIdx }] */
function readingRowsForDay(day) {
  const rows = [];
  if (!day || !day.sections) return rows;
  day.sections.forEach((sec, si) => {
    (sec.subs || []).forEach((sub, ui) => {
      const refs = [];
      (sub.readings || []).forEach(r => (r.passages || []).forEach(p => refs.push(toArabicDigits(packText(p.book)) + (p.ref ? ' ' + numRef(p.ref) : ''))));
      if (!refs.length) return; // e.g. synax sub inside liturgy: shown via the synax section instead
      rows.push({ tag: sec.title, label: (String(sub.title || '').trim() ? String(sub.title).trim() + ': ' : '') + refs.join(' ، '), secIdx: si, subIdx: ui });
    });
  });
  return rows;
}

function passageHTML(p) {
  /* The reference sometimes prints a reading with no citation at all; then no citation line is drawn. */
  /* Psalms are shown in the reference's Septuagint numbering (display only; the pack keeps Hebrew). */
  const isPs = (p.bookId === 19) || /مزامير/.test(String(p.book || ''));
  /* Both numbers, like a printed Coptic lectionary: our own (Hebrew) numbering is what the
     Bible inside the app uses, and the Septuagint chapter is what the reference prints. The
     verse mapping between the two is not uniform, so only the chapter is shown for the LXX. */
  const lxxCh = isPs ? lxxPsalm(p.chapter).ch : null;
  const refShown = p.ref;
  const hasRef = !!(p.ref && String(p.ref).trim());
  if (p.plain || p.plainRef) {
    var _o = '';
    if (p.plainIntro) _o += '<p class="rd-ref-line">' + packText(p.plainIntro) + '</p>';
    if (p.plainRef) _o += '<p class="rd-ref-line">' + packText(p.plainRef) + '</p>';
    if (p.plain) _o += '<p class="rd-plain">' + packText(p.plain) + '</p>';
    if (p.plainIntro2) _o += '<p class="rd-ref-line">' + packText(p.plainIntro2) + '</p>';
    if (p.plainRef2) _o += '<p class="rd-ref-line">' + packText(p.plainRef2) + '</p>';
    if (p.plain2) _o += '<p class="rd-plain">' + packText(p.plain2) + '</p>';
    return _o;
  }
  let h = hasRef ? '<p class="rd-ref-line">' + packText(p.book) + ' ' + numRef(refShown) + (isPs && lxxCh && lxxCh !== p.chapter ? ' <span class="rd-lxx">(' + toArabicDigits(lxxCh) + ' سبعينية)</span>' : '') + '</p>' : '';
  (p.verses || []).forEach(v => {
    /* plain-text reference for the verse sheet (numRef returns markup, which must not be stored in an attribute) */
    const chPart = String(refShown == null ? '' : refShown).split(':')[0];
    const vref = (packText(p.book) + ' ' + toArabicDigits(chPart && v.n != null ? chPart + ':' + v.n : String(refShown == null ? '' : refShown))).replace(/"/g, '&quot;');
    /* the number stays in the data (data-v, and the verse sheet reads it) but is never drawn on the
       reading screen: the reference prints no verse numbers, and half the days would show them (user, 1 Jan 2027) */
    h += '<p class="verse" data-v="' + (v.n == null ? '' : v.n) + '" data-ref="' + vref + '">' + packText(v.t) + '</p>';
  });
  return h;
}


/* Psalm numbering: the reference (and the printed book) number the Psalms by the
   Septuagint; our packs carry the Hebrew numbers. Convert for display only, never in
   the data. Split chapters follow the standard LXX table:
   Heb 9/10 -> LXX 9 (Heb 10 verse n = LXX 9 verse n+20)
   Heb 11-113 -> LXX chapter-1
   Heb 114/115 -> LXX 113 (Heb 115 verse n = LXX 113 verse n+8)
   Heb 116 -> LXX 114 (vv1-9) / 115 (vv10-19, verse n -> n-9)
   Heb 117-146 -> LXX chapter-1
   Heb 147 -> LXX 146 (vv1-11) / 147 (vv12-20, verse n -> n-11)
   Heb 148-150 -> unchanged */
function lxxPsalm(ch, v) {
  if (!ch) return { ch: ch, v: v };
  if (ch >= 1 && ch <= 9) return { ch: ch, v: v };
  if (ch === 10) return { ch: 9, v: (v == null ? v : v + 20) };
  if (ch >= 11 && ch <= 113) return { ch: ch - 1, v: v };
  if (ch === 114) return { ch: 113, v: v };
  if (ch === 115) return { ch: 113, v: (v == null ? v : v + 8) };
  if (ch === 116) return (v != null && v >= 10) ? { ch: 115, v: v - 9 } : { ch: 114, v: v };
  if (ch >= 117 && ch <= 146) return { ch: ch - 1, v: v };
  if (ch === 147) return (v != null && v >= 12) ? { ch: 147, v: v - 11 } : { ch: 146, v: v };
  return { ch: ch, v: v };
}
/* rewrite "132:13-15" style refs into the LXX numbering; returns the ref string only */
function lxxPsalmRef(ch, ref) {
  const s = String(ref == null ? '' : ref);
  const m = s.match(/^\s*(\d+)\s*:\s*(\d+)\s*(?:[-\u2013]\s*(\d+))?\s*$/);
  if (!m) return s;
  const a = lxxPsalm(ch, parseInt(m[2], 10));
  const b = m[3] ? lxxPsalm(ch, parseInt(m[3], 10)) : null;
  let out = a.ch + ':' + a.v;
  if (b) out += '-' + b.v;
  return out;
}

function subHTML(sub) {
  const labelled = (sub.readings || []).length > 1 && (sub.readings || []).every(r => (r.passages || []).length);
  let h = labelled ? '' : '<h3 class="rd-sub-title">' + packText(sub.title) + '</h3>';
  (sub.readings || []).forEach(r => {
    if (r.intro) h += '<p class="rd-intro">' + packText(r.intro) + '</p>';
    const b0 = (r.passages || [])[0] && r.passages[0].book, many = (sub.readings || []).length > 1;
    if (many && b0) h += '<h4 class="rd-part">' + (b0 === 'مزامير' ? 'المزمور' : (['متى', 'مرقس', 'لوقا', 'يوحنا'].includes(b0) ? 'الإنجيل' : packText(b0))) + '</h4>';
    (r.passages || []).forEach(p => { h += passageHTML(p); });
    if (r.concl) h += '<p class="rd-concl">' + packText(r.concl) + '</p>';
  });
  return h;
}


/* s61: reference-shaped day page — one continuous scroll, one item per reading */
/* The reference prints each slot's fixed liturgical framing in red and the scripture in
   white. The framing is the opening sentence up to and including its citation, taken from
   the reference's own page for that slot. A slot whose opening cannot be told apart stays
   white and is recorded in RD_FRAME_MISSES for review instead of being guessed. */
const RD_FRAME_MISSES = [];
function rdSplitFrame(title, body) {
  let s = String(body || '').trim();
  const t = String(title || '').trim();
  if (t) {
    const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    s = s.replace(new RegExp('^\\s*' + esc + '\\s*[:\uFF1A]?\\s*'), '');
  }
  const pats = [
    /^(\u0642\u0641\u0648\u0627 \u0628\u062e\u0648\u0641[\s\S]{0,260}?\u062c\u0645\u064a\u0639\u0646\u0627)/,
    /^(\u0645\u0646 \u0645\u0632\u0627\u0645\u064a\u0631[\s\S]{0,220}?\))/,
    /^(\u0645\u0628\u0627\u0631\u0643[\s\S]{0,340}?\))/,
    /^((?:\u0627\u0644\u0628\u0648\u0644\u0633|\u0627\u0644\u0643\u0627\u062b\u0648\u0644\u064a\u0643\u0648\u0646|\u0627\u0644\u0625\u0628\u0631\u0643\u0633\u064a\u0633|\u0627\u0644\u0627\u0628\u0631\u0643\u0633\u064a\u0633)\s*[:\uFF1A]?[\s\S]{0,320}?\))/,
    /^(\u0641\u0635\u0644[\u064c\u064b]? \u0645\u0646 [\s\S]{0,320}?\))/
  ];
  for (const re of pats) {
    const m = s.match(re);
    if (m && m[1].length > 12) return { frame: m[1].trim(), rest: s.slice(m[0].length).trim() };
  }
  return { frame: '', rest: s };
}

function katamerosHTML(day) {
  if (!day || !day.items) return '';
  /* citations keep the reference's digits in the reference's order: isolate each numeric
     run so RTL layout cannot reorder them (their app does not, and its screen scrambles). */
  const iso = t => t.replace(/\(([^()]{1,40})\)/g, (m, inner) =>
    /[0-9\u0660-\u0669]/.test(inner) && !/[\u0600-\u06FF]/.test(inner.replace(/[\u0640\u060c]/g, ''))
      ? '<bdi dir="ltr">\u2066(' + inner + ')\u2069</bdi>' : m);
  let h = '';
  if (day.season) h += '<div class="rd-season">' + packText(day.season) + '</div>';
  const dt = new Date(day.gregorian + 'T12:00:00');
  h += '<div class="rd-tabs"><button type="button" class="rd-tab" data-tab="c">قبطى</button>' +
       '<button type="button" class="rd-tab is-on" data-tab="g">ميلادى</button></div>';
  h += '<div class="rd-dates" id="rdDates"><div class="rd-g">' + formatGregorianAr(dt) +
       ' ' + toArabicDigits(dt.getFullYear()) + '</div>' +
       '<div class="rd-c">' + (day.copticLine || '') + '</div></div>';
  day.items.forEach(it => {
    const body = packText(it.body);
    const sp = rdSplitFrame(it.t, body);
    if (!sp.frame) { try { RD_FRAME_MISSES.push((day.gregorian || '') + ' / ' + packText(it.t)); } catch (e) {} }
    h += '<div class="rd-item"><h2 class="rd-item-h">' + packText(it.t) + '</h2>' +
         (sp.frame ? '<p class="rd-frame">' + iso(sp.frame) + '</p>' : '') +
         '<p class="rd-item-b">' + iso(sp.rest) + '</p></div>';
  });
  setTimeout(() => {
    const box = document.getElementById('rdDates'); if (!box) return;
    document.querySelectorAll('.rd-tab').forEach(b => b.onclick = () => {
      document.querySelectorAll('.rd-tab').forEach(x => x.classList.toggle('is-on', x === b));
      box.classList.toggle('rd-coptic-first', b.dataset.tab === 'c');
    });
  }, 0);
  return h;
}

/* Full day or one sub-reading as read-screen body HTML. */
function dayReadingsHTML(day, onlySec, onlySub) {
  if (!day) return '';
  let h = '';
  day.sections.forEach((sec, si) => {
    if (onlySec !== undefined && si !== onlySec) return;
    const subs = (sec.subs || []).filter((sub, ui) =>
      (onlySub === undefined || ui === onlySub) &&
      (sub.readings || []).some(r => (r.passages || []).length));
    if (!subs.length) return;
    h += '<h2 class="rd-sec-title">' + packText(sec.title) + '</h2>';
    subs.forEach(sub => { h += subHTML(sub); });
  });
  return h;
}


/* Full day split into its parts (عشية / باكر / قداس) so the three never run together. */
function daySectionsList(day) {
  const out = [];
  (day && day.sections || []).forEach((sec, si) => {
    if ((sec.subs || []).some(sub => (sub.readings || []).some(r => (r.passages || []).length))) out.push({ si, title: sec.title });
  });
  return out;
}
