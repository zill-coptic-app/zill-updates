/* Offline bible reader (Van Dyke 1865 for the 66 protocanonical books;
   deuterocanon 67-73 ships from the same katameros Arabic pack — exact
   translation provenance under verification, labeled honestly in the UI). */
function tashText(bookId, c, v, plain) {
  const o = BIBLE.tash && setLoad().tash !== '0' && BIBLE.tash[String(bookId)];
  const t = o && o[String(c)] && o[String(c)][String(v)];
  return t || plain;
}
const BIBLE = { pack: null, loading: null, book: null, chapter: null };

async function bibleLoad() {
  if (BIBLE.pack) return BIBLE.pack;
  if (!BIBLE.loading) {
    BIBLE.loading = packLoadJson('bible-ar', 'content/packs/bible-ar.json')
      .catch(() => null);
  }
  const pk = await BIBLE.loading;
  if (pk && BIBLE.tash === undefined) {   // optional vowel marks (eBible.org arb-vd), overlay per verse; plain text stays for search
    BIBLE.tash = null;
    try { BIBLE.extras = (await packLoadJson('bible-extras', 'content/packs/bible-extras.json')).books; } catch (e) {}
    if (setLoad().tash !== '0') { try { BIBLE.tash = (await packLoadJson('bible-ar-tashkeel', 'content/packs/bible-ar-tashkeel.json')).books; } catch (e) {} }
  }
  if (pk && !pk._ad) { pk.books.forEach(b => { b.name = toArabicDigits(b.name); }); pk._ad = 1; }
  BIBLE.pack = pk;
  return BIBLE.pack;
}

/* The books sit where the reference app puts them: the Deuterocanon in its canonical
   place inside the Old Testament, not appended at the end. Order is the reference's own
   directory order (Takwen … Malakhy, 46 books), mapped to this pack's ids. */
const BIBLE_OT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 68, 69, 17, 18, 19, 20, 21, 22, 72, 73, 23, 24, 25, 67, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 70, 71];
const BIBLE_GROUPS = [
  { name: 'العهد القديم', from: 1, to: 39, order: BIBLE_OT_ORDER },
  { name: 'العهد الجديد', from: 40, to: 66 }
];

function bibleGroupOf(id) { return (id >= 40 && id <= 66) ? 1 : 0; }

function bibleGroupsHTML(pack) {
  let h = '<div class="bk-list">';
  BIBLE_GROUPS.slice(0, 2).forEach((g, i) => {
    const n = pack.books.filter(b => b.id >= g.from && b.id <= g.to).length;
    if (!n) return;
    h += '<div class="bk-row" data-grp="' + i + '" role="button"><span class="bk-name">' + g.name + '</span></div>';
  });
  h += '</div>';
  return h;
}

function bibleBookRows(pack, g) {
  const sel = g.order
    ? g.order.map(id => pack.books.find(b => b.id === id)).filter(Boolean)
    : pack.books.filter(b => b.id >= g.from && b.id <= g.to);
  return sel.map(b => {
    const chCount = Object.keys(b.chapters).length;
    return '<div class="bk-row" data-book="' + b.id + '" role="button"><span class="bk-name">' + b.name +
      '</span><span class="bk-meta">' + (chCount === 1 ? 'أصحاح واحد' : chCount === 2 ? 'أصحاحان' : chCount <= 10 ? toArabicDigits(chCount) + ' أصحاحات' : toArabicDigits(chCount) + ' أصحاحًا') + '</span></div>';
  }).join('');
}

function bibleBooksHTML(pack, gi) {
  let h = '<div class="bk-list">' + bibleBookRows(pack, BIBLE_GROUPS[gi]) + '</div>';
  return h;
}

function bibleChaptersHTML(book) {
  const nums = Object.keys(book.chapters).map(Number).sort((a, b) => a - b);
  let h = (typeof zGuideCardHTML === 'function' ? zGuideCardHTML(book.id) : '') + '<div class="ch-grid">';
  nums.forEach(n => {
    h += '<span class="ch-chip" data-ch="' + n + '" role="button">' + toArabicDigits(n) + '</span>';
  });
  h += '</div>';
  return h;
}

function bibleExtraText(t) {   // source titles/subscriptions: vowelled like the pack, plain when vowels are off
  return (BIBLE.tash && setLoad().tash !== '0') ? t : t.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/\u0671/g, '\u0627');
}
function bibleChapterText(book, chapter) {
  const verses = book.chapters[String(chapter)] || {};
  const nums = Object.keys(verses).map(Number).sort((a, b) => a - b);
  const ex = (BIBLE.extras && BIBLE.extras[String(book.id)] && BIBLE.extras[String(book.id)][String(chapter)]) || {};
  return (ex.h ? '<p class="verse-extra verse-title">' + bibleExtraText(ex.h) + '</p>' : '') + nums.map(n => {
    const f = (ex.f || []).filter(x => x[0] === n).map(x => '<p class="verse-extra verse-sub">' + bibleExtraText(x[1]) + '</p>').join('');
    return '<p class="verse" data-v="' + n + '"><span class="vnum">' + toArabicDigits(n) + '</span>' + tashText(book.id, chapter, n, verses[String(n)]) + '</p>' + f;
  }).join('');
}
