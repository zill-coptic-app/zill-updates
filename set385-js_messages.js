/* «الرسائل» — the admin app's inbox for what users send from «اقتراحاتك».
   Reads the same Worker with the admin-only key. Nothing here is ever rendered as markup:
   every message is inserted with textContent, so a message can never become HTML, a link,
   or anything that acts on a tap. The list is capped, and the request carries only the key. */
(function () {
  'use strict';

  var ENDPOINT = 'https://zill-broadcast.11kirolos-sameh11.workers.dev';      // same Worker as the user side, filled at build time
  var LIST_KEY = '';      // admin-only read key; never ships in a user build

  var TITLE = 'الرسائل';
  var MAX_SHOW = 200;
  var TXT_OFF = 'الرسائل غير متاحة في هذه النسخة.';
  var TXT_FAIL = 'تعذّر تحميل الرسائل. تأكد من الاتصال وحاول مرة أخرى.';
  var TXT_EMPTY = 'لا توجد رسائل بعد.';

  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }

  function when(iso) {
    try {
      var d = new Date(iso);
      var p = function (x) { return (x < 10 ? '0' : '') + x; };
      return arNum(d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()));
    } catch (e) { return ''; }
  }

  function shell(inner) {
    return '<div class="card"><div id="msgList">' + inner + '</div></div>';
  }

  function open() {
    if (typeof window.zxShow !== 'function') return;
    window.zxShow(TITLE, '', 'الرئيسية', shell('<p class="adm-empty">بجيب الرسائل…</p>'), 'home');
    var box = document.getElementById('msgList');
    if (!box) return;

    if (!ENDPOINT || !LIST_KEY) { box.innerHTML = ''; box.appendChild(line(TXT_OFF, true)); return; }

    fetch(ENDPOINT.replace(/\/+$/, '') + '/list?key=' + encodeURIComponent(LIST_KEY) + '&n=' + MAX_SHOW, {
      method: 'GET', headers: { 'accept': 'application/json' }
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j || !j.ok || !Array.isArray(j.items)) throw new Error('bad');
        box.innerHTML = '';
        if (!j.items.length) { box.appendChild(line(TXT_EMPTY, true)); return; }
        j.items.slice(0, MAX_SHOW).forEach(function (it) { box.appendChild(item(it)); });
      });
    }).catch(function () {
      box.innerHTML = '';
      box.appendChild(line(TXT_FAIL, true));
    });
  }

  function line(text, muted) {
    var p = document.createElement('p');
    p.className = muted ? 'adm-empty' : '';
    p.textContent = text;            // inert by construction
    return p;
  }

  function item(it) {
    var wrap = document.createElement('div');
    wrap.className = 'synax-tx';
    var body = document.createElement('p');
    body.textContent = String((it && it.text) || '');   // inert: never innerHTML
    var meta = document.createElement('div');
    meta.className = 'adm-log';
    var t = document.createElement('span');
    t.className = 'adm-lt';
    t.textContent = when((it && it.at) || '');
    meta.appendChild(t);
    wrap.appendChild(body);
    wrap.appendChild(meta);
    return wrap;
  }

  window.zillMessages = { open: open };
})();
