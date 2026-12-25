/* «اقتراحاتك» — replaces the body of the existing screen (home card id 'suggest').
   Same entry point, same place. The send now goes to our own endpoint instead of WhatsApp,
   so no phone number appears anywhere in the app, visible or in a link.
   Nothing identifying is collected, stored or sent: the request carries the text and nothing else.
   ENDPOINT and SEND_KEY are filled at build time (same pattern as ZillPushPlugin's ENDPOINT/SEND_KEY). */
(function () {
  'use strict';

  // Filled at build time. Until then the screen says it is not active.
  var ENDPOINT = 'https://zill-broadcast.11kirolos-sameh11.workers.dev';           // e.g. https://zill-broadcast.<account>.workers.dev
  var SEND_KEY = 'Tf08v8ZPA9T1MPj5jjbG3sbtSIgkaTN38MweQcCu';           // write-only key: it can post a suggestion and nothing else

  var TITLE = 'اقتراحاتك';      // the card's existing name; change here alone if he prefers «اقتراحاتي»
  var SUB = 'اكتب اللي محتاجه';

  var TXT_PROMISE = 'لن نعرف من أنت، ولن تصلنا أي تفصيلة عنك.';
  var TXT_SENT    = 'رسالتك وصلت، شكرًا لمساعدتك.';
  var TXT_FAILED  = 'لم تُرسل الرسالة. تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.';
  var TXT_OFF     = 'الاقتراحات غير متاحة في هذه النسخة.';
  var TXT_EMPTY   = 'اكتب اقتراحك أولًا.';
  var MAX = 1000;
  var STORE = 'zill.suggest';   // drafts kept on the phone only, exactly as before

  var lastSend = 0;             // device-side double-tap guard; nothing about it leaves the phone

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }

  function getDrafts() { try { return JSON.parse(localStorage.getItem(STORE) || '[]'); } catch (e) { return []; } }
  function setDrafts(l) { try { localStorage.setItem(STORE, JSON.stringify(l)); } catch (e) {} }

  function savedHtml() {
    var drafts = getDrafts();
    return drafts.length ? '<h2 class="rd-sec-title">محفوظ على تليفونك (' + arNum(drafts.length) + ')</h2>' +
      drafts.map(function (s, i) {
        return '<div class="synax-tx"><p>' + esc(s.t) + '</p>' +
          '<div class="bk-row" role="button" data-sgdel="' + i + '"><span class="bk-name">حذف</span></div></div>';
      }).join('') : '';
  }

  function body() {
    return '' +
      '<p class="advice-src">' + esc(TXT_PROMISE) + '</p>' +
      '<textarea id="sgText" rows="5" maxlength="' + MAX + '" placeholder="اكتب اقتراحك هنا" ' +
      '  style="width:100%;box-sizing:border-box;padding:12px;border-radius:12px;font:inherit"></textarea>' +
      '<div class="bk-list"><div class="bk-row" role="button" id="sgSend"><span class="bk-name">إرسال</span></div></div>' +
      '<p id="sgMsg" class="sug-msg" role="status" aria-live="polite"></p>' +
      '<div id="sgSaved">' + savedHtml() + '</div>';
  }

  function open() {
    if (typeof window.zxShow !== 'function') return false;
    window.zxShow(TITLE, SUB, 'اقتراح جديد', body(), 'home');
    var ta = document.getElementById('sgText');
    if (!ta) return false;
    var btn = document.getElementById('sgSend');
    var msg = document.getElementById('sgMsg');
    if (!ta || !btn) return;

    function bindDel() {
      document.querySelectorAll('[data-sgdel]').forEach(function (el) {
        el.onclick = function () {
          var l = getDrafts();
          l.splice(+el.getAttribute('data-sgdel'), 1);
          setDrafts(l);
          paintSaved();
        };
      });
    }
    function paintSaved() {
      var el = document.getElementById('sgSaved');
      if (el) { el.innerHTML = savedHtml(); bindDel(); }
    }
    bindDel();

    btn.onclick = function () {
      var text = String(ta.value || '').replace(/\s+/g, ' ').trim();
      if (msg) { msg.textContent = ''; msg.className = 'sug-msg'; }
      if (!text) { if (msg) msg.textContent = TXT_EMPTY; return; }
      if (!ENDPOINT || !SEND_KEY) { if (msg) msg.textContent = TXT_OFF; return; }
      var now = Date.now();
      if (now - lastSend < 3000) return;
      lastSend = now;

      btn.classList.add('sug-busy');
      fetch(ENDPOINT.replace(/\/+$/, '') + '/suggest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: SEND_KEY, text: text })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok && j && j.ok) {
            // sent: clear the box and say so. A draft copy stays on the phone only if it could not send.
            ta.value = '';
            if (msg) { msg.textContent = TXT_SENT; msg.className = 'sug-msg sug-ok'; }
          } else {
            var d = getDrafts(); d.push({ t: text, d: Date.now() }); setDrafts(d);
            paintSaved();
            if (msg) { msg.textContent = TXT_FAILED; msg.className = 'sug-msg sug-err'; }
          }
        });
      }).catch(function () {
        var d = getDrafts(); d.push({ t: text, d: Date.now() }); setDrafts(d);
        paintSaved();
        if (msg) { msg.textContent = TXT_FAILED; msg.className = 'sug-msg sug-err'; }
      }).then(function () {
        btn.classList.remove('sug-busy');
      });
    };
  }

  window.zillSuggest = { open: open, _endpoint: function () { return ENDPOINT; } };
})();
