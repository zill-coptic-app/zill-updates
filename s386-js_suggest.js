/* «اقتراحاتك» — one writing area, no thread. He writes, the send circle carries the message away,
   and the in-app confirmation is what stays on screen. Nothing identifying is collected, stored or
   sent: the request carries the text and nothing else. ENDPOINT and SEND_KEY are filled at build time. */
(function () {
  'use strict';

  var ENDPOINT = 'https://zill-broadcast.11kirolos-sameh11.workers.dev';
  var SEND_KEY = 'Tf08v8ZPA9T1MPj5jjbG3sbtSIgkaTN38MweQcCu';           // write-only key

  var TITLE = 'اقتراحاتك';
  var SUB = 'اكتب اللي محتاجه';

  var TXT_PROMISE = 'لن نعرف من أنت، ولن تصلنا أي تفصيلة عنك.';
  var TXT_SENT    = 'رسالتك وصلت، شكرًا لمساعدتك.';
  var TXT_FAILED  = 'لم تُرسل الرسالة. تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.';
  var TXT_OFF     = 'الاقتراحات غير متاحة في هذه النسخة.';
  var TXT_EMPTY   = 'اكتب رسالتك أولًا.';
  var TXT_KEPT    = 'محفوظ على تليفونك';
  var MAX = 1000;
  var STORE = 'zill.suggest';   // drafts that failed to send, phone only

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

  function body() {
    return '' +
      '<style>#sgText::placeholder{color:rgba(214,222,218,.5);opacity:1}' +
      '#sgText::-webkit-input-placeholder{color:rgba(214,222,218,.5)}' +
      '#sgNotice{opacity:0;transform:translateY(14px) scale(.97);' +
      'transition:opacity .5s ease,transform .5s cubic-bezier(.22,.8,.24,1)}' +
      '#sgNotice.on{opacity:1;transform:none}</style>' +
      '<div id="sgWrap" style="display:flex;flex-direction:column;box-sizing:border-box">' +
      '<p class="advice-src" style="margin:0 0 12px">' + esc(TXT_PROMISE) + '</p>' +
      '<div id="sgCard" style="box-sizing:border-box;width:100%;background:rgba(12,66,50,.90);' +
      'border:1px solid rgba(227,178,87,.34);border-radius:16px;padding:10px 14px">' +
      '<textarea id="sgText" rows="1" maxlength="' + MAX + '" placeholder="اكتب رسالتك" ' +
      'style="display:block;width:100%;box-sizing:border-box;background:transparent;border:0;outline:0;' +
      'resize:none;overflow:hidden;font:inherit;font-size:16px;color:#F3E9C8;padding:0;line-height:1.9;' +
      'min-height:30px;transition:height .22s ease"></textarea>' +
      '</div>' +
      '<div id="sgRow" style="display:flex;direction:ltr;justify-content:flex-end;margin-top:10px">' +
      '<button id="sgSend" aria-label="إرسال" ' +
      'style="width:46px;height:46px;border-radius:50%;border:0;background:' + GOLD + ';color:' + DEEP + ';' +
      'display:none;align-items:center;justify-content:center;cursor:pointer;padding:0;' +
      'box-shadow:0 3px 10px rgba(0,0,0,.28)">' +
      '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" style="transform:scaleX(-1)">' +
      '<path d="M22 2 11 13"/><path d="M22 2 15 22 11 13 2 9z"/></svg></button>' +
      '</div>' +
      '<div id="sgNotice" style="display:none;margin-top:12px;box-sizing:border-box;width:100%;' +
      'background:rgba(12,66,50,.95);border:1px solid rgba(227,178,87,.55);border-radius:14px;' +
      'padding:11px 14px;text-align:center;font-size:15px;color:#F3E9C8"></div>' +
      '<div id="sgDrafts" style="display:flex;flex-direction:column;gap:8px;margin-top:10px"></div>' +
      '<p id="sgMsg" class="sug-msg" role="status" aria-live="polite" style="margin:8px 0 0"></p>' +
      '</div>';
  }

  function open() {
    if (typeof window.zxShow !== 'function') return false;
    window.zxShow(TITLE, SUB, 'اقتراح جديد', body(), 'home');
    var ta = document.getElementById('sgText');
    var btn = document.getElementById('sgSend');
    var card = document.getElementById('sgCard');
    var row = document.getElementById('sgRow');
    var noticeEl = document.getElementById('sgNotice');
    var msg = document.getElementById('sgMsg');
    var draftsEl = document.getElementById('sgDrafts');
    if (!ta || !btn || !card || !draftsEl) return false;

    function typed() { return String(ta.value || '').replace(/\s+/g, ' ').trim(); }
    function grow() {                       // the card is the message: one line per line of text
      ta.style.height = 'auto';
      ta.style.height = Math.max(30, ta.scrollHeight) + 'px';
    }
    function syncBtn() { btn.style.display = typed() ? 'flex' : 'none'; }

    function paintDrafts() {
      var l = getDrafts();
      draftsEl.innerHTML = '';
      l.forEach(function (s, i) {
        var b = document.createElement('div');
        b.style.cssText = 'max-width:88%;align-self:flex-start;padding:9px 12px;border-radius:14px;' +
          'font-size:14px;line-height:1.75;background:rgba(12,66,50,.88);color:#F3E9C8;' +
          'border:1px dashed rgba(227,178,87,.75);cursor:pointer';
        var txt = document.createElement('div');
        txt.textContent = String(s.t || '');
        var meta = document.createElement('div');
        meta.style.cssText = 'font-size:10.5px;color:' + GOLD + ';opacity:.9;margin-top:3px';
        meta.textContent = TXT_KEPT + ' · ' + clock(s.d);
        var del = document.createElement('div');
        del.setAttribute('role', 'button');
        del.style.cssText = 'font-size:11.5px;font-weight:700;color:' + GOLD + ';padding:3px 0 0;cursor:pointer';
        del.textContent = 'حذف';
        del.onclick = function (ev) {
          ev.stopPropagation();
          var cur = getDrafts(); cur.splice(i, 1); setDrafts(cur);
          paintDrafts();
        };
        b.onclick = function () {
          var cur = getDrafts(); cur.splice(i, 1); setDrafts(cur);
          paintDrafts();
          ta.value = String(s.t || ''); grow(); syncBtn(); ta.focus();
          say('');
        };
        b.appendChild(txt); b.appendChild(meta); b.appendChild(del);
        draftsEl.appendChild(b);
      });
    }

    function say(text, cls) { if (!msg) return; msg.textContent = text; msg.className = cls || 'sug-msg'; }

    function showNotice() {                 // its own card: comes in, waits, goes out
      noticeEl.textContent = TXT_SENT;
      noticeEl.style.display = 'block';
      void noticeEl.offsetWidth;            // let the starting state land before the transition
      noticeEl.classList.add('on');
      setTimeout(function () {
        noticeEl.classList.remove('on');
        setTimeout(function () {
          noticeEl.textContent = '';
          noticeEl.style.display = 'none';
        }, 520);
      }, 2000);
    }

    function keep(text) {
      var d = getDrafts(); d.push({ t: text, d: Date.now() }); setDrafts(d);
      paintDrafts();
      say(TXT_FAILED, 'sug-msg sug-err');
    }

    function carryAway(then) {
      // the circle rises across the message from right to left, the message goes behind it
      var cr = card.getBoundingClientRect(), br = btn.getBoundingClientRect();
      var dx = Math.max(0, card.clientWidth - 46);
      var dy = Math.max(0, br.top - cr.top - 20);
      btn.style.transition = 'transform 1s cubic-bezier(.33,0,.2,1), opacity .9s ease';
      btn.style.transform = 'translate(-' + dx + 'px,-' + dy + 'px) scale(.8)';
      btn.style.opacity = '0';
      ta.style.transition = 'opacity .5s ease .55s';
      ta.style.opacity = '0';
      setTimeout(function () {
        btn.style.transition = 'none';
        btn.style.transform = 'none';
        btn.style.opacity = '1';
        ta.style.transition = '';
        ta.style.opacity = '1';
        ta.value = '';
        grow(); syncBtn();
        if (then) then();
      }, 1100);
    }

    paintDrafts();
    grow();
    syncBtn();
    ta.oninput = function () { grow(); syncBtn(); };

    btn.onclick = function () {
      var text = typed();
      say('');
      if (!text) { say(TXT_EMPTY); return; }
      if (!ENDPOINT || !SEND_KEY) { say(TXT_OFF); return; }
      var now = Date.now();
      if (now - lastSend < 3000) return;
      lastSend = now;

      fetch(ENDPOINT.replace(/\/+$/, '') + '/suggest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: SEND_KEY, text: text })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok && j && j.ok) { carryAway(showNotice); } else { keep(text); }
        });
      }).catch(function () { keep(text); });
    };
  }

  window.zillSuggest = { open: open, _endpoint: function () { return ENDPOINT; } };
})();
