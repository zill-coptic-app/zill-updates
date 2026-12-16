/* One chosen date for the whole app, held as BOTH Gregorian and Coptic.
   Every date-driven screen reads it: القطمارس and السنكسار today, anything
   added later inherits it. Two popups, same idiom as the app's .tsel modals. */
(function () {
  var MONTHS = (typeof COPTIC_MONTHS !== 'undefined') ? COPTIC_MONTHS
    : ['توت', 'بابه', 'هاتور', 'كيهك', 'طوبه', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونه', 'أبيب', 'مسرى', 'النسيء'];
  var WEEK = (typeof WEEKDAYS_AR !== 'undefined') ? WEEKDAYS_AR
    : ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var GMONTHS = (typeof GREG_MONTHS_AR !== 'undefined') ? GREG_MONTHS_AR
    : ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function digits(n) { return (typeof toArabicDigits === 'function') ? toArabicDigits(n) : String(n); }

  /* styles live with the module so the release is index.html + app.js + this file */
  (function injectCss() {
    if (document.getElementById('dpCss')) return;
    var css = ''
      + '.dp-box{max-width:420px;padding:10px 12px 12px;direction:rtl}'
      + '.dp-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 2px 10px}'
      + '.dp-title{font-weight:700;font-size:16px;color:var(--text,#eee)}'
      + '.dp-body{padding:2px 2px 6px}'
      + '.dp-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 2px 10px}'
      + '.dp-bar-lbl{flex:1;text-align:center;font-weight:700;font-size:15px;color:var(--text,#eee)}'
      + '.dp-nav{width:38px;height:38px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:transparent;color:inherit;font-size:20px;line-height:1;cursor:pointer}'
      + '.dp-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}'
      + '.dp-wd{font-size:11px;opacity:.65;text-align:center;padding:4px 0}'
      + '.dp-cell{height:38px;border:0;border-radius:12px;background:transparent;color:inherit;font-size:14px;cursor:pointer}'
      + '.dp-cell.dp-empty{cursor:default}'
      + '.dp-cell.on{background:#2f7fd6;color:#fff;font-weight:700}'
      + '.dp-row{display:flex;align-items:center;gap:10px;padding:8px 2px}'
      + '.dp-row-lbl{order:4;flex:1;text-align:right;font-size:14px;opacity:.8}'
      + '.dp-row-val{order:2;min-width:96px;text-align:center;font-size:16px;font-weight:700;color:#4aa3ff}'
      + '.dp-hint{margin-top:8px;text-align:center;font-size:12px;opacity:.65}'
      + '.dp-foot{display:flex;justify-content:flex-end;gap:8px;padding-top:10px;border-top:1px solid rgba(255,255,255,.1)}'
      + '.dp-btn{border:0;background:transparent;color:#4aa3ff;font-size:14px;font-weight:700;padding:10px 14px;border-radius:12px;cursor:pointer}'
      + '.dp-ok{background:rgba(74,163,255,.14)}';
    var st = document.createElement('style'); st.id = 'dpCss'; st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  })();

  /* Coptic new year (1 Tout) in the Gregorian calendar: Sep 11, or Sep 12 in
     the year after a Coptic leap year. Same rule the app's coptic.js uses. */
  function copticNewYear(y) { return new Date(y + 283, 8, (y % 4 === 0) ? 12 : 11); }

  function toCopticSafe(d) {
    if (typeof toCoptic === 'function') return toCoptic(d);
    var y = d.getFullYear() - 284, ny = copticNewYear(y);
    var U = function (x) { return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()); };
    var day = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()); };
    if (day(d) >= copticNewYear(y + 1)) { y += 1; ny = copticNewYear(y); }
    else if (day(d) < ny) { y -= 1; ny = copticNewYear(y); }
    var n = Math.round((U(d) - U(ny)) / 86400000) + 1;
    var m = Math.min(13, Math.ceil(n / 30));
    return { year: y, month: m, day: n - (m - 1) * 30, monthName: MONTHS[m - 1] };
  }

  function gregFromCoptic(y, m, d) {
    var base = copticNewYear(y);
    return new Date(base.getFullYear(), base.getMonth(), base.getDate() + (m - 1) * 30 + (d - 1));
  }

  var CHOSEN = null;               /* null = follow today, live */

  function chosenDate() { return CHOSEN ? new Date(CHOSEN.getFullYear(), CHOSEN.getMonth(), CHOSEN.getDate()) : new Date(); }
  function chosenCoptic() { return toCopticSafe(chosenDate()); }
  function isToday() { var a = chosenDate(), b = new Date(); return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }

  function announce() {
    try { document.dispatchEvent(new CustomEvent('zdatechange', { detail: { greg: chosenDate(), coptic: chosenCoptic(), today: isToday() } })); } catch (e) {}
  }
  function setGreg(d) { CHOSEN = new Date(d.getFullYear(), d.getMonth(), d.getDate()); announce(); }
  function setCoptic(y, m, d) { CHOSEN = gregFromCoptic(y, m, d); announce(); }
  function resetToday() { CHOSEN = null; announce(); }

  /* ---------- shared modal shell (same classes as the app's themed select) ---------- */
  var openBox = null;
  function closeModal() { if (openBox) { openBox.remove(); openBox = null; document.removeEventListener('keydown', onKey, true); } }
  function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); closeModal(); } }
  function shell(title) {
    closeModal();
    var back = document.createElement('div'); back.className = 'tsel-back dp-back'; back.setAttribute('data-noswipe', '');
    var box = document.createElement('div'); box.className = 'tsel-box dp-box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title);
    var hd = document.createElement('div'); hd.className = 'tsel-hd dp-hd';
    var h = document.createElement('div'); h.className = 'dp-title'; h.textContent = title;
    var x = document.createElement('button'); x.type = 'button'; x.className = 'tsel-x'; x.textContent = 'إغلاق'; x.addEventListener('click', closeModal);
    hd.appendChild(h); hd.appendChild(x);
    box.appendChild(hd);
    var body = document.createElement('div'); body.className = 'dp-body'; box.appendChild(body);
    var foot = document.createElement('div'); foot.className = 'dp-foot'; box.appendChild(foot);
    back.appendChild(box);
    back.addEventListener('click', function (e) { if (e.target === back) closeModal(); });
    document.body.appendChild(back); openBox = back;
    document.addEventListener('keydown', onKey, true);
    return { back: back, box: box, body: body, foot: foot };
  }
  function btn(label, cls, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'dp-btn ' + (cls || ''); b.textContent = label; b.addEventListener('click', fn); return b; }

  /* ---------- Gregorian popup ---------- */
  function openGregorian() {
    var cur = chosenDate(), view = new Date(cur.getFullYear(), cur.getMonth(), 1);
    var s = shell('اختر التاريخ');
    function draw() {
      s.body.innerHTML = '';
      var bar = document.createElement('div'); bar.className = 'dp-bar';
      var prev = btn('‹', 'dp-nav', function () { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); draw(); });
      var lbl = document.createElement('div'); lbl.className = 'dp-bar-lbl'; lbl.textContent = GMONTHS[view.getMonth()] + ' ' + digits(view.getFullYear());
      var next = btn('›', 'dp-nav', function () { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); draw(); });
      bar.appendChild(next); bar.appendChild(lbl); bar.appendChild(prev); s.body.appendChild(bar);

      var grid = document.createElement('div'); grid.className = 'dp-grid';
      WEEK.forEach(function (w) { var c = document.createElement('div'); c.className = 'dp-wd'; c.textContent = w; grid.appendChild(c); });
      var first = new Date(view.getFullYear(), view.getMonth(), 1);
      var lead = first.getDay();
      var days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      for (var i = 0; i < lead; i++) { var e = document.createElement('div'); e.className = 'dp-cell dp-empty'; grid.appendChild(e); }
      for (var d = 1; d <= days; d++) {
        (function (d) {
          var cell = document.createElement('button'); cell.type = 'button'; cell.className = 'dp-cell';
          cell.textContent = digits(d);
          var cd = new Date(view.getFullYear(), view.getMonth(), d);
          if (cd.getFullYear() === cur.getFullYear() && cd.getMonth() === cur.getMonth() && cd.getDate() === cur.getDate()) cell.classList.add('on');
          cell.addEventListener('click', function () { setGreg(cd); closeModal(); });
          grid.appendChild(cell);
        })(d);
      }
      s.body.appendChild(grid);
    }
    draw();
    s.foot.appendChild(btn('اليوم', 'dp-ghost', function () { resetToday(); closeModal(); }));
    s.foot.appendChild(btn('إلغاء', 'dp-ghost', closeModal));
    return s;
  }

  /* ---------- Coptic popup ---------- */
  function openCoptic() {
    var c = chosenCoptic();
    var st = { y: c.year, m: c.month, d: c.day };
    var s = shell('اختر التاريخ القبطي');
    function maxDay() { return st.m === 13 ? 6 : 30; }
    function row(label, value, onPrev, onNext) {
      var r = document.createElement('div'); r.className = 'dp-row';
      var l = document.createElement('div'); l.className = 'dp-row-lbl'; l.textContent = label;
      var n = btn('‹', 'dp-nav', onPrev);
      var v = document.createElement('div'); v.className = 'dp-row-val'; v.textContent = value;
      var p = btn('›', 'dp-nav', onNext);
      r.appendChild(n); r.appendChild(v); r.appendChild(p); r.appendChild(l);
      return r;
    }
    function draw() {
      s.body.innerHTML = '';
      if (st.d > maxDay()) st.d = maxDay();
      s.body.appendChild(row('شهر', MONTHS[st.m - 1],
        function () { st.m = st.m === 1 ? 13 : st.m - 1; draw(); },
        function () { st.m = st.m === 13 ? 1 : st.m + 1; draw(); }));
      s.body.appendChild(row('يوم', digits(st.d),
        function () { st.d = st.d <= 1 ? maxDay() : st.d - 1; draw(); },
        function () { st.d = st.d >= maxDay() ? 1 : st.d + 1; draw(); }));
      s.body.appendChild(row('سنة', digits(st.y),
        function () { st.y -= 1; draw(); },
        function () { st.y += 1; draw(); }));
      var g = gregFromCoptic(st.y, st.m, st.d);
      var hint = document.createElement('div'); hint.className = 'dp-hint';
      hint.textContent = 'الموافق ' + (typeof formatGregorianAr === 'function' ? formatGregorianAr(g) : g.toLocaleDateString('ar-EG'));
      s.body.appendChild(hint);
    }
    draw();
    s.foot.appendChild(btn('حفظ', 'dp-ok', function () { setCoptic(st.y, st.m, st.d); closeModal(); }));
    s.foot.appendChild(btn('إلغاء', 'dp-ghost', closeModal));
    return s;
  }

  window.zDateChosen = chosenDate;
  window.zDateCoptic = chosenCoptic;
  window.zDateIsToday = isToday;
  window.zDateSetGregorian = setGreg;
  window.zDateSetCoptic = setCoptic;
  window.zDateResetToday = resetToday;
  window.zOpenGregPicker = openGregorian;
  window.zOpenCopticPicker = openCoptic;

  /* chips on the readings screen open the two popups */
  document.addEventListener('DOMContentLoaded', function () {
    var chip = document.getElementById('copticChip');
    var greg = document.getElementById('gregDate');
    if (chip) { chip.style.cursor = 'pointer'; chip.title = 'اختيار التاريخ القبطي'; chip.addEventListener('click', function () { openCoptic(); }); }
    if (greg) { greg.style.cursor = 'pointer'; greg.title = 'اختيار التاريخ الميلادي'; greg.addEventListener('click', function () { openGregorian(); }); }
  });
})();
