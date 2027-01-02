/* «اقتراحاتك» — chat-style screen. Same entry point and same place as the old card.
   The send goes to our own endpoint (never WhatsApp), so no phone number appears anywhere.
   Nothing identifying is collected, stored or sent: the request carries the text and nothing else.
   ENDPOINT and SEND_KEY are filled at build time (same pattern as ZillPushPlugin's ENDPOINT/SEND_KEY). */
(function () {
  'use strict';

  var ENDPOINT = 'https://zill-broadcast.11kirolos-sameh11.workers.dev';
  var SEND_KEY = 'Tf08v8ZPA9T1MPj5jjbG3sbtSIgkaTN38MweQcCu';           // write-only key: it can post a suggestion and nothing else

  var TITLE = 'اقتراحاتك';
  var SUB = 'اكتب اللي محتاجه';

  var TXT_PROMISE = 'لن نعرف من أنت، ولن تصلنا أي تفصيلة عنك.';
  var TXT_SENT    = 'رسالتك وصلت، شكرًا لمساعدتك.';
  var TXT_FAILED  = 'لم تُرسل الرسالة. تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.';
  var TXT_OFF     = 'الاقتراحات غير متاحة في هذه النسخة.';
  var TXT_EMPTY   = 'اكتب اقتراحك أولًا.';
  var MAX = 2000;
  var STORE = 'zill.suggest';         // pending drafts, phone only
  var THREAD = 'zill.suggest.thread'; // what this phone sent, phone only (text + time)
  var MAX_THREAD = 50;

  var lastSend = 0;

  var GOLD = '#E3B257';
  var DEEP = '#0c4232';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function clock(d) {
    try {
      var t = new Date(d), p = function (x) { return (x < 10 ? '0' : '') + x; };
      return arNum(p(t.getHours()) + ':' + p(t.getMinutes()));
    } catch (e) { return ''; }
  }
  function getDrafts() { try { return JSON.parse(localStorage.getItem(STORE) || '[]'); } catch (e) { return []; } }
  function setDrafts(l) { try { localStorage.setItem(STORE, JSON.stringify(l)); } catch (e) {} }
  function getThread() { try { return JSON.parse(localStorage.getItem(THREAD) || '[]'); } catch (e) { return []; } }
  function pushThread(t) {
    var l = getThread(), now = Date.now();
    var last = l[l.length - 1];
    if (last && last.t === t && (now - (last.d || 0)) < 15000) return;   // one bubble per send, never two
    l.push({ t: t, d: now, id: 'm' + now + Math.floor(Math.random() * 1000) });
    if (l.length > MAX_THREAD) l = l.slice(l.length - MAX_THREAD);
    try { localStorage.setItem(THREAD, JSON.stringify(l)); } catch (e) {}
  }

  /* one bubble. side 'me' = what this phone sent, 'draft' = kept on the phone after a failed send */
  function bubble(text, when, side) {
    var mine = side === 'me' || side === 'draft';
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;align-items:' + (mine ? 'flex-end' : 'flex-start') + ';gap:2px';
    if (side === 'draft') wrap.setAttribute('data-draft', '1');

    var b = document.createElement('div');
    b.style.cssText = 'max-width:86%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.75;' +
      'background:rgba(12,66,50,.88);color:#F3E9C8;border:1px solid ' +
      (side === 'draft' ? 'rgba(227,178,87,.75)' : 'rgba(227,178,87,.32)') + ';' +
      (side === 'draft' ? 'border-style:dashed;' : '') +
      (mine ? 'border-start-end-radius:4px;' : 'border-start-start-radius:4px;');
    b.textContent = String(text == null ? '' : text);     // inert by construction
    wrap.appendChild(b);

    var meta = document.createElement('div');
    meta.style.cssText = 'font-size:10.5px;color:' + GOLD + ';opacity:.85;padding:0 4px';
    meta.textContent = when || '';
    wrap.appendChild(meta);
    return wrap;
  }

  function body() {
    return '' +
      '<div id="sgWrap" style="display:flex;flex-direction:column;box-sizing:border-box">' +
      '<p class="advice-src" style="margin:0 0 10px">' + esc(TXT_PROMISE) + '</p>' +
      '<div id="sgThread" style="flex:1;display:flex;flex-direction:column;gap:10px;overflow-y:auto;padding:2px 0 8px"></div>' +
      '<div style="display:flex;align-items:flex-end;gap:8px;margin-top:6px;background:rgba(12,66,50,.9);' +
      'border:1px solid rgba(227,178,87,.4);border-radius:22px;padding:5px 6px 5px 14px">' +
      '<textarea id="sgText" rows="1" maxlength="' + MAX + '" placeholder="اكتب اقتراحك هنا" ' +
      'style="flex:1;background:transparent;border:0;outline:0;resize:none;font:inherit;font-size:14px;' +
      'color:#F3E9C8;padding:9px 2px;max-height:110px;line-height:1.6"></textarea>' +
      '<button id="sgSend" aria-label="إرسال" ' +
      'style="width:40px;height:40px;flex:0 0 auto;border-radius:50%;border:0;background:' + GOLD + ';color:' + DEEP + ';' +
      'display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0">' +
      '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" style="transform:scaleX(-1)">' +
      '<path d="M22 2 11 13"/><path d="M22 2 15 22 11 13 2 9z"/></svg></button>' +
      '</div>' +
      '<p id="sgMsg" class="sug-msg" role="status" aria-live="polite" style="margin:6px 0 0"></p>' +
      '</div>';
  }

  function open() {
    if (typeof window.zxShow !== 'function') return false;
    window.zxShow(TITLE, SUB, 'اقتراح جديد', body(), 'home');
    var ta = document.getElementById('sgText');
    var btn = document.getElementById('sgSend');
    var msg = document.getElementById('sgMsg');
    var thread = document.getElementById('sgThread');
    var wrap = document.getElementById('sgWrap');
    if (wrap) wrap.style.height = Math.max(340, Math.round(window.innerHeight * 0.74)) + 'px';
    if (!ta || !btn || !thread) return false;

    function paint() {
      thread.innerHTML = '';
      getThread().slice().sort(function (a, b) { return (a.d || 0) - (b.d || 0); })
        .forEach(function (s) { thread.appendChild(bubble(s.t, clock(s.d), 'me')); });
      var drafts = getDrafts();
      drafts.forEach(function (s, i) {
        var w = bubble(s.t, 'محفوظ على تليفونك · ' + clock(s.d), 'draft');
        var del = document.createElement('div');
        del.setAttribute('role', 'button');
        del.style.cssText = 'font-size:11.5px;font-weight:700;color:' + GOLD + ';padding:2px 4px;cursor:pointer';
        del.textContent = 'حذف';
        del.onclick = function () {
          var l = getDrafts(); l.splice(i, 1); setDrafts(l);
          if (!l.length && msg && msg.className.indexOf('sug-err') >= 0) { msg.textContent = ''; msg.className = 'sug-msg'; }
          paint();
        };
        w.appendChild(del);
        thread.appendChild(w);
      });
      thread.scrollTop = thread.scrollHeight;
    }
    paint();

    function fail(text) {
      var d = getDrafts(); d.push({ t: text, d: Date.now() }); setDrafts(d);
      paint();
      if (msg) { msg.textContent = TXT_FAILED; msg.className = 'sug-msg sug-err'; }
    }

    btn.onclick = function () {
      var text = String(ta.value || '').replace(/\s+/g, ' ').trim();
      if (msg) { msg.textContent = ''; msg.className = 'sug-msg'; }
      if (!text) { if (msg) msg.textContent = TXT_EMPTY; return; }
      if (!ENDPOINT || !SEND_KEY) { if (msg) msg.textContent = TXT_OFF; return; }
      var now = Date.now();
      if (now - lastSend < 3000) return;
      lastSend = now;

      btn.style.opacity = '.6';
      fetch(ENDPOINT.replace(/\/+$/, '') + '/suggest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: SEND_KEY, text: text })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok && j && j.ok) {
            ta.value = ''; ta.style.height = 'auto';
            pushThread(text);
            paint();
            if (msg) { msg.textContent = TXT_SENT; msg.className = 'sug-msg sug-ok'; }
          } else { fail(text); }
        });
      }).catch(function () { fail(text); }).then(function () { btn.style.opacity = '1'; });
    };
  }

  window.zillSuggest = { open: open, _endpoint: function () { return ENDPOINT; } };
})();
