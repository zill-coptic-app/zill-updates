/* Settings: theme, optional reminders (OFF by default, user picks the time), hidden-by-default
   home customization (user 01:37: only inside settings, simple default home). */
const SET_KEY = 'zill.settings';
const REMINDERS = [
  { id: 1, name: 'آية اليوم', body: 'آية النهاردة مستنياك في ظِلّ.', fixed: '14:00', always: true },   // fixed time: verse at 2 pm
  { id: 2, name: 'نصيحة اليوم', body: 'نصيحة النهاردة مستنياك في ظِلّ.', fixed: '15:00', always: true },   // user 18:03: spiritual saying 3 pm
  { id: 3, name: 'وقت الصلاة', body: 'حان وقت الصلاة اللي اخترتها.' },
  { id: 4, name: 'منبّه', body: 'المنبّه بتاعك.', alarm: true }
];
const HIDEABLE = [['synax', 'السنكسار'], ['snake', 'الثعبان'], ['game', 'مين الشخصية؟'], ['fathers', 'أقوال وتأملات'], ['doctrine', 'العقيدة'], ['games2', 'ألعاب أكتر'], ['bios', 'السِّيَر'], ['suggest', 'اقتراحاتك']];
function setLoad() { try { return JSON.parse(localStorage.getItem(SET_KEY) || '{}'); } catch (e) { return {}; } }
function setSave(o) {
  try {
    const prev = JSON.parse(localStorage.getItem(SET_KEY) || '{}');
    const changed = Object.keys(o).filter(k => JSON.stringify(o[k]) !== JSON.stringify(prev[k]));
    if (changed.length && typeof window.zAdminLog === 'function') window.zAdminLog('تغيير إعدادات: ' + changed.join(', '));
  } catch (e) {}
  localStorage.setItem(SET_KEY, JSON.stringify(o));
}
function hiddenSections() { return setLoad().hidden || []; }

function remOn(r, t) { return !!(r.always || (t && t.on)); }
function remTimeOf(r, t) { return r.fixed || (t && t.time) || ''; }
function zillAlarmPlugin() {
  const C = window.Capacitor; if (!C) return null;
  try { return C.registerPlugin ? C.registerPlugin('ZillAlarm') : (C.Plugins && C.Plugins.ZillAlarm) || null; } catch (e) { return (C.Plugins && C.Plugins.ZillAlarm) || null; }
}
async function quotesLoad() {
  if (window.__quotes) return window.__quotes;
  try { window.__quotes = (await packLoadJson('quotes-ar', 'content/packs/quotes-ar.json')).verses || []; } catch (e) {}
  return window.__quotes || [];
}
/* the verse of a given date: the same pick the Home card uses (index into the baked verse list) */
function verseForDate(Q, d) { return Q.length ? Q[dayIndex(d) % Q.length] : null; }

async function remindersApply(st) {
  const code = await remindersApplyCore(st);
  try { const now = new Date(), s2 = setLoad(); s2.remState = { code, at: now.getTime(), until: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 29, 15, 0, 0).getTime() }; setSave(s2); } catch (e) {}
  return code;
}
function remStatusText() {
  const rs = setLoad().remState; if (!rs || rs.code === 'web-only') return '';
  const dt = new Date(rs.until), ds = toArabicDigits(String(dt.getDate())) + '/' + toArabicDigits(String(dt.getMonth() + 1));
  if (rs.until < Date.now()) return 'الجدولة خلصت. افتح التطبيق عشان تتجدد.';
  if (rs.code === 'denied') return 'التذكيرات مفعّلة في التطبيق، لكن إذن الإشعارات مقفول من إعدادات الموبايل، فمفيش تذكير هيوصلك لحد ما تفتحه.';
  if (rs.code === 'error') return 'حصلت مشكلة في جدولة التذكيرات. افتح التطبيق تاني.';
  if (rs.code === 'inexact') return 'اتجدولت لحد ' + ds + '، بس الموبايل مش مسمّح بالمنبّهات الدقيقة فممكن تتأخر.';
  return 'اتجدولت لحد ' + ds + ' (٣٠ يوم). بتتجدد تلقائيًا كل ما تفتح التطبيق، فلو ماتفتحتش هتقف بعد التاريخ ده.';
}
async function remindersApplyCore(st) {
  const LN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
  if (!LN) return 'web-only';           // no native plugin: preferences saved, nothing scheduled
  try {
    const ZA0 = zillAlarmPlugin();
    if (ZA0) { // the alarm itself needs no notification permission, so set or cancel it first
      for (const r of REMINDERS) if (r.alarm) { const t = (st.rem || {})[r.id], tm = remTimeOf(r, t);
        try { if (t && t.on && tm) { const [ah, am] = tm.split(':').map(Number); await ZA0.setAlarm({ hour: ah, minute: am }); } else await ZA0.cancelAlarm(); } catch (e) {} }
    }
    const perm = await LN.requestPermissions();
    if (perm.display !== 'granted') return 'denied';
    try { await LN.deleteChannel({ id: 'zill_remind' }); } catch (e) {}
    try { await LN.createChannel({ id: 'zill_remind2', name: 'تذكيرات ظِلّ', importance: 4, sound: 'zill_knock.ogg' }); } catch (e) {}
    const ZA = zillAlarmPlugin();
    const DAYS = 30, cancelIds = [];
    REMINDERS.forEach(r => { cancelIds.push({ id: r.id }); for (let i = 0; i < DAYS; i++) cancelIds.push({ id: r.id * 100 + i }); });
    await LN.cancel({ notifications: cancelIds });
    const list = [], now = new Date();
    const Q = await quotesLoad();
    const tash = st.tash !== '0';
    let alarmNative = false;
    for (const r of REMINDERS) { const t = (st.rem || {})[r.id]; const tm = remTimeOf(r, t);
      if (r.alarm && ZA) continue; // handled above
      if (!(remOn(r, t) && tm)) continue;
      const [h, m] = tm.split(':').map(Number);
      const base = { title: 'ظِلّ', channelId: 'zill_remind2', sound: 'zill_knock.ogg' };
      if (r.id === 1 || r.id === 2) {   // per-day content, scheduled for the next 30 days, refreshed whenever the app opens
        for (let i = 0; i < DAYS; i++) {
          const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m, 0);
          if (d <= now) continue;
          let body = r.body, extra = {};
          if (r.id === 2 && CONTENT.pack) { const a = adviceForToday(CONTENT.pack, d);
            if (a) {   /* full advice text, same shape as the verse reminder: headline + whole body */
              const full = String((a.daily && a.daily.a) || a.tip || '').replace(/\n/g, ' ، ');
              const cat = a.crisis || '';
              body = (cat ? cat + ': ' : '') + full;
              extra = { largeBody: (cat ? cat + '\n' : '') + full, summaryText: cat || 'نصيحة اليوم' };
            } }
          if (r.id === 1) { const v = verseForDate(Q, d);
            if (v) { const ref = v.r.replace(/^(.+?)\s*(\d+):(\d+)$/, (mm, n, c, vv) => n + ' ' + toArabicDigits(c) + ':' + toArabicDigits(vv)), txt = tash ? v.t : v.p;
              body = txt; extra = { largeBody: txt + '\n' + ref, summaryText: ref }; body = txt + ' (' + ref + ')'; } }
          list.push(Object.assign({ id: r.id * 100 + i, body, schedule: { at: d, allowWhileIdle: true } }, base, extra));
        }
      } else list.push(Object.assign({ id: r.id, body: r.body, schedule: { on: { hour: h, minute: m }, allowWhileIdle: true } }, base));
    }
    if (list.length) await LN.schedule({ notifications: list });
    try { if (list.length && LN.checkExactNotificationSetting) { const ex = await LN.checkExactNotificationSetting(); if (ex && ex.exact_alarm && ex.exact_alarm !== 'granted') return 'inexact'; } } catch (e) {}
    return 'scheduled';
  } catch (e) { return 'error'; }
}

function settingsHTML(mode) {
  const st = setLoad(), rem = st.rem || {}, hid = st.hidden || [];
  const escT = s => String(s == null ? '' : s).replace(/[<>&"]/g, '');
  const thList = (window.zThemes ? zThemes() : [{ id: 'dark', name: 'داكن' }, { id: 'light', name: 'فاتح' }]);
  const curTheme = localStorage.getItem('zill.theme') || 'dark';
  let h = '<h2 class="rd-sec-title">المظهر</h2><div class="game-actions">' + thList.map(t => '<span class="game-btn' + (curTheme === t.id ? ' sel' : '') + '" data-theme-set="' + escT(t.id) + '">' + escT(t.name) + '</span>').join('') + '</div>';
  const rs = st.rs || '1', ls = st.ls || '1';
  h += '<h2 class="rd-sec-title">حجم الخط</h2><div class="game-actions">' + [['1','عادي'],['1.15','كبير'],['1.3','أكبر']].map(([v,n]) => '<span class="game-btn' + (rs === v ? ' sel' : '') + '" data-rs="' + v + '">' + n + '</span>').join('') + '</div>';
  h += '<h2 class="rd-sec-title">المسافة بين السطور</h2><div class="game-actions">' + [['1','عادي'],['1.2','واسع']].map(([v,n]) => '<span class="game-btn' + (ls === v ? ' sel' : '') + '" data-ls="' + v + '">' + n + '</span>').join('') + '</div>';
  h += '<h2 class="rd-sec-title">التشكيل (الكتاب المقدس)</h2><div class="game-actions">' + [['1','بالتشكيل'],['0','بدون']].map(([v,n]) => '<span class="game-btn' + ((st.tash || '1') === v ? ' sel' : '') + '" data-tash="' + v + '">' + n + '</span>').join('') + '</div>';
  { const D = document.documentElement.dataset;
  h += '<h2 class="rd-sec-title">الحركة</h2><div class="game-actions">' + [['1','انتقالات ناعمة'],['0','بدون حركة (أخف)']].map(([v,n]) => '<span class="game-btn' + (D.motion === v ? ' sel' : '') + '" data-fx="' + v + '">' + n + '</span>').join('') + '</div>';
  h += '<h2 class="rd-sec-title">الشفافية والزجاج</h2><div class="game-actions">' + [['1','زجاج شفاف'],['0','بدون شفافية (أخف)']].map(([v,n]) => '<span class="game-btn' + (D.glass === v ? ' sel' : '') + '" data-fg="' + v + '">' + n + '</span>').join('') + '</div><p class="bible-src">لو موبايلك بطيء اختار «أخف». الاختيار بتاعك بيفضل محفوظ.</p>'; }
  const remStart = h.length;
  h += '<h2 class="rd-sec-title">التذكيرات</h2>';
  REMINDERS.forEach(r => { const t = rem[r.id] || {};
    /* Custom controls, not the browser's own: a native <input type=time> is drawn by the
       device in its own language (06:30 AM, Latin digits) and a native checkbox is blue.
       These match the rest of the screen everywhere. */
    var tv = String(t.time || '00:00').split(':');
    var hh = parseInt(tv[0] || '0', 10), mm = parseInt(tv[1] || '0', 10);
    var ampm = hh >= 12 ? 'م' : 'ص';
    var h12 = hh % 12; if (!h12) h12 = 12;
    var hOpts = '', mOpts = '';
    for (var i = 1; i <= 12; i++) hOpts += '<option value="' + i + '"' + (i === h12 ? ' selected' : '') + '>' + toArabicDigits(i) + '</option>';
    for (var j = 0; j < 60; j += 5) mOpts += '<option value="' + j + '"' + (j === mm ? ' selected' : '') + '>' + toArabicDigits(('0' + j).slice(-2)) + '</option>';
    h += '<div class="set-row"><label>' + (r.always
      ? '<span class="set-cb on" aria-hidden="true" style="opacity:.4;cursor:default"></span> ' + r.name + ' <span style="font-size:11px;font-weight:600;opacity:.7">مفعّل دايمًا</span>'
      : '<span class="set-cb' + (t.on ? ' on' : '') + '" role="checkbox" aria-checked="' + (t.on ? 'true' : 'false') + '" tabindex="0" data-rem-on="' + r.id + '"></span> ' + r.name) + '</label>' +
      (r.fixed ? '<span class="set-fixed">كل يوم ' + toArabicDigits(String(+r.fixed.split(':')[0] % 12 || 12)) + ':' + toArabicDigits(r.fixed.split(':')[1]) + ' م</span>'
        : '<span class="set-timewrap" data-rem-timebox="' + r.id + '"><select class="set-sel set-sel-h" data-rem-h="' + r.id + '">' + hOpts + '</select>' +
          '<span class="set-colon">:</span><select class="set-sel set-sel-m" data-rem-m="' + r.id + '">' + mOpts + '</select>' +
          '<span class="set-ampm" role="button" tabindex="0" data-rem-p="' + r.id + '">' + ampm + '</span></span>') + '</div>'; });
  h += '<p class="rd-concl" id="remStatus">' + (mode === 'rem' ? remStatusText() : '') + '</p>';
  const remEnd = h.length;
  h += '<h2 class="rd-sec-title">إخفاء من الرئيسية</h2>';
  HIDEABLE.forEach(([id, n]) => { const on = hid.includes(id);
    h += '<div class="set-row"><label><span class="set-cb' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + (on ? 'true' : 'false') + '" tabindex="0" data-hide="' + id + '"></span> ' + n + '</label></div>'; });
  h += '<p class="rd-concl">الأقسام المخفية تفضل موجودة، بس مش ظاهرة في الرئيسية.</p>';
  h += '<h2 class="rd-sec-title">نسخة من بياناتك</h2><p class="rd-concl">بتنسخ المفضلة والإعدادات ومكان القراءة كنص تحتفظ بيه، وترجّعه في أي وقت من هنا.</p><div class="game-actions"><span class="game-btn" id="zBkBtn" role="button">انسخ بياناتي</span><span class="game-btn" id="zAutoRsBtn" role="button">استرجع من النسخة المحفوظة</span></div><p class="rd-concl" id="zAutoRsSt"></p><textarea id="zBkBox" hidden readonly dir="ltr" rows="4" style="width:100%;margin-top:8px"></textarea><p class="rd-concl" id="zBkSt"></p><p class="rd-concl">عندك نص نسخة محفوظ؟ الصقه هنا، هنراجعه ونقولك إيه اللي جواه قبل ما يتكتب أي حاجة.</p><textarea id="zRsBox" dir="ltr" rows="4" style="width:100%" placeholder="الصق نص النسخة هنا"></textarea><div class="game-actions"><span class="game-btn" id="zRsChk" role="button">راجع النص</span><span class="game-btn" id="zRsGo" role="button" hidden>استرجع البيانات دي</span></div><p class="rd-concl" id="zRsSt"></p>';
  // Content updates row: rendered only when an update endpoint is configured
  // (UPDATER.endpoint is null in every current build, so this stays hidden).
  if (typeof UPDATER !== 'undefined' && UPDATER.endpoint) {
    h += zillIsAdmin()
      ? '<h2 class="rd-sec-title">معلومات التحديث</h2><p class="rd-concl" id="zUpdSt"></p><div id="zUpdNews"></div>'
      : '<h2 class="rd-sec-title">نسخة المحتوى</h2><p class="rd-concl" id="zUpdSt"></p>';
  }
  h += '<h2 class="rd-sec-title">المصادر والصور</h2><div id="creditsBox"><p class="rd-concl">صور الشخصيات من مصادر حرة الاستخدام.</p></div>';
  zFillCredits();
  setTimeout(() => { if (typeof updaterShowNews === 'function') { updaterShowStatus(); updaterShowNews(); } }, 0);
  if (mode === 'rem') return h.slice(remStart, remEnd).replace(/<h2 class="rd-sec-title">[^<]*<\/h2>/, '<p class="rd-intro">آية اليوم ونصيحة اليوم مفعّلين في التطبيق دايمًا. وصولهم لموبايلك بيعتمد على إذن الإشعارات. باقي التذكيرات فعّل اللي تحتاجه.</p>');
  return h.slice(0, remStart) + h.slice(remEnd);
}

function applyReading() { const st = setLoad(), r = document.documentElement.style; r.setProperty('--rs', st.rs || '1'); r.setProperty('--lhm', st.ls || '1'); }

async function zFillCredits() {
  try {
    if (!window.__imgcred) { try { window.__imgcred = await packLoadJson('image-credits', 'content/packs/image-credits.json'); } catch (e) { window.__imgcred = []; } }
    setTimeout(() => {
      const box = document.getElementById('creditsBox'); if (!box || box.dataset.done) return; box.dataset.done = '1';
      const esc = t => String(t || '').replace(/[<>&"]/g, '');
      const rows = window.__imgcred.map(v => '<li><b>' + esc(v.n) + '</b><div dir="ltr" class="cred-en">' + esc(v.t) + '<br>' + esc(v.l) + (v.a ? ' · ' + esc(v.a) : '') + '<br><a href="' + esc(v.u) + '" target="_blank" rel="noopener">' + esc(v.u) + '</a></div></li>').join('');
      box.insertAdjacentHTML('beforeend', '<p class="rd-concl">صور الشخصيات، المصدر Wikimedia Commons:</p><ul class="cred-list">' + rows + '</ul>');
      box.insertAdjacentHTML('beforeend', '<p class="rd-concl">السنكسار: بيانات من <bdi dir="ltr">Katameros API</bdi> — <bdi dir="ltr">MIT License</bdi>.</p><div class="game-actions"><span class="game-btn" id="zSynLicBtn" role="button">نص الترخيص</span></div>');
    }, 0);
    setTimeout(() => { const box = document.getElementById('creditsBox'); if (typeof ZGUIDE_ON !== 'undefined' && ZGUIDE_ON && box) box.insertAdjacentHTML('beforeend', '<p class="rd-concl">دليل سفر التكوين المصوّر:</p><ul class="cred-list"><li>رسومات تخيّلية بالذكاء الاصطناعي لتوضيح أحداث الأصحاحات، والشرح المكتوب من كتابة البرنامج. النص المقدّس في الأصحاح نفسه.</li></ul>'); }, 0);
    try {
      const lb = await packLoadJson('long-bios', 'content/packs/long-bios.json').catch(() => null);
      const SRC = { bio_anthony: 'سيرة القديس أنطونيوس: «حياة أنطونيوس» للبابا أثناسيوس، ترجمة إنجليزية لـ <bdi dir="ltr">H. Ellershaw</bdi> (سلسلة <bdi dir="ltr">Nicene and Post-Nicene Fathers</bdi>، نيويورك ١٨٩٢، ملكية عامة، عن موقع <bdi dir="ltr">CCEL</bdi>). النص العربي صياغة من كتابة التطبيق وهو سيرة غير كاملة (أجزاء من السيرة لم تُضمَّن). سنة ٢٥١م للميلاد من التقليد القبطي، ووفاته سنة ٣٥٦م من مقدمة محرر الطبعة.' };
      const hs = ((lb && lb.entries) || []).filter(e => e.ui_ready === true && SRC[e.id]).map(e => '<li>' + SRC[e.id] + '</li>').join('');
      if (hs) setTimeout(() => { const box = document.getElementById('creditsBox'); if (box) box.insertAdjacentHTML('beforeend', '<p class="rd-concl">المقروءات الطويلة:</p><ul class="cred-list">' + hs + '</ul>'); }, 0);
    } catch (e) {}
  } catch (e) {}
}

(function () {
  var MIT = [
  'MIT License',
  '',
  'Copyright (c) 2022 katameros',
  '',
  'Permission is hereby granted, free of charge, to any person obtaining a copy',
  'of this software and associated documentation files (the "Software"), to deal',
  'in the Software without restriction, including without limitation the rights',
  'to use, copy, modify, merge, publish, distribute, sublicense, and/or sell',
  'copies of the Software, and to permit persons to whom the Software is',
  'furnished to do so, subject to the following conditions:',
  '',
  'The above copyright notice and this permission notice shall be included in all',
  'copies or substantial portions of the Software.',
  '',
  'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR',
  'IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,',
  'FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE',
  'AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER',
  'LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,',
  'OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE',
  'SOFTWARE.'
  ].join('\n');
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#zSynLicBtn') : null;
    if (!b) return;
    e.preventDefault();
    var esc = function (t) { return String(t).replace(/[<>&]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]; }); };
    var html = '<p class="rd-intro">السنكسار في التطبيق مبني على بيانات <bdi dir="ltr">Katameros API</bdi> المنشورة بترخيص <bdi dir="ltr">MIT</bdi>. نص الترخيص كامل تحت.</p>' +
      '<pre dir="ltr" style="white-space:pre-wrap;font-size:12px;line-height:1.55;text-align:left;direction:ltr">' + esc(MIT) + '</pre>';
    if (typeof window.zxShowPage === 'function') window.zxShowPage('نص ترخيص السنكسار', 'Katameros API — MIT License', 'السنكسار', html);
  }, true);
})();

/* hidden console: seven taps on the update status line, then paste a manifest URL.
   Used to point a phone at a specific set and force a re-check without shipping anything. */
(function () {
  var n = 0, last = 0;
  document.addEventListener('click', function (e) {
    if (typeof zillIsAdmin === 'function' && !zillIsAdmin()) return;
    var el = e.target && e.target.closest ? e.target.closest('#zUpdSt') : null;
    if (!el) return;
    var now = Date.now();
    if (now - last > 2500) n = 0;
    last = now; n++;
    if (n < 7) return;
    n = 0;
    var cur = '';
    try { cur = localStorage.getItem('zill.upd.override') || ''; } catch (err) {}
    var v = window.prompt('رابط المانيفست (سيبه فاضي للافتراضي)', cur);
    if (v === null) return;
    try { if (v === '') localStorage.removeItem('zill.upd.override'); else localStorage.setItem('zill.upd.override', v.trim()); } catch (err) {}
    try { if (typeof window.zAdminLog === 'function') window.zAdminLog(v === '' ? 'مسح رابط التحديث' : 'تغيير رابط التحديث', v.trim().slice(0, 60)); } catch (err2) {}
    if (typeof updaterCheck === 'function') {
      updaterCheck().then(function (r) {
        try { alert('نتيجة الفحص: ' + JSON.stringify(r)); } catch (err) {}
      }).catch(function () {});
    }
  }, true);
})();
