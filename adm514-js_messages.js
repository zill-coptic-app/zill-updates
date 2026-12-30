/* «الرسائل» — the admin app's inbox, as a list of chats then one chat at a time.
   Reads the same Worker with the admin-only key. Nothing here is ever rendered as markup:
   every message is inserted with textContent, so a message can never become HTML, a link,
   or anything that acts on a tap. The list is capped, and the request carries only the key. */
(function () {
  'use strict';

  var ENDPOINT = 'https://zill-broadcast.11kirolos-sameh11.workers.dev';
  var LIST_KEY = 'IelAgqLXDkn0nzjHHCxIT271hpMrLEAOd1LSg8uB';      // admin-only read key; never ships in a user build

  var TITLE = 'الرسائل';
  var MAX_SHOW = 2000;
  var TXT_OFF = 'الرسائل غير متاحة في هذه النسخة.';
  var TXT_FAIL = 'تعذّر تحميل الرسائل. تأكد من الاتصال وحاول مرة أخرى.';
  var TXT_EMPTY = 'لا توجد رسائل بعد.';
  var TXT_WHO = 'مستخدم';

  var GOLD = '#E3B257';
  var CARD_BG = 'rgba(12,66,50,.90)';
  var CARD_BD = '1px solid rgba(227,178,87,.34)';
  var TEXT = '#F3E9C8';

  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function p2(x) { return (x < 10 ? '0' : '') + x; }
  function when(iso) {
    try { var d = new Date(iso); return arNum(p2(d.getHours()) + ':' + p2(d.getMinutes())); } catch (e) { return ''; }
  }
  function day(iso) {
    try { var d = new Date(iso); return arNum(d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())); } catch (e) { return ''; }
  }
  function stamp(iso) { var w = when(iso), d = day(iso); return d ? (w ? d + ' · ' + w : d) : ''; }

  var DATA = [];

  function open() {
    if (typeof window.zxShow !== 'function') return;
    window.zxShow(TITLE, '', '', '<div id="msgWrap" style="display:flex;flex-direction:column;box-sizing:border-box">' +
      '<div id="msgList" style="flex:1;overflow-y:auto;padding:2px"></div></div>', 'home');
    var wrap = document.getElementById('msgWrap');
    var box = document.getElementById('msgList');
    if (wrap) wrap.style.height = Math.max(340, Math.round(window.innerHeight * 0.74)) + 'px';
    if (!box) return;

    if (!ENDPOINT || !LIST_KEY) { box.innerHTML = ''; box.appendChild(line(TXT_OFF)); return; }

    fetch(ENDPOINT.replace(/\/+$/, '') + '/list?key=' + encodeURIComponent(LIST_KEY) + '&n=' + MAX_SHOW, {
      method: 'GET', headers: { 'accept': 'application/json' }
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j || !j.ok || !Array.isArray(j.items)) throw new Error('bad');
        DATA = j.items.slice(0, MAX_SHOW).sort(function (a, b) {
          return (new Date((a && a.at) || 0) - new Date((b && b.at) || 0));
        });
        showList();
      });
    }).catch(function () {
      box.innerHTML = '';
      box.appendChild(line(TXT_FAIL));
    });

    /* ---------- the list of messages ---------- */

    /* One wide card per message, oldest at the top and newest at the bottom.
       There is no grouping and no sender field: the store never records who sent a message,
       so every card carries the same name and nothing else. */
    function showList() {
      box.innerHTML = '';
      if (!DATA.length) { box.appendChild(line(TXT_EMPTY)); return; }
      var rows = DATA.slice().sort(function (a, b) {
        return new Date((a && a.at) || 0) - new Date((b && b.at) || 0);
      });
      rows.forEach(function (it) {
        var card = document.createElement('div');
        card.style.cssText = 'display:block;width:100%;box-sizing:border-box;text-align:start;padding:13px 15px;' +
          'margin-bottom:10px;border-radius:16px;background:' + CARD_BG + ';border:' + CARD_BD;

        var top = document.createElement('div');
        top.style.cssText = 'display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:5px';
        var who = document.createElement('div');
        who.style.cssText = 'font-size:14.5px;font-weight:800;color:' + GOLD;
        who.textContent = TXT_WHO;
        var dt = document.createElement('div');
        dt.style.cssText = 'font-size:11px;color:' + GOLD + ';opacity:.8;white-space:nowrap';
        dt.textContent = stamp(it && it.at);
        top.appendChild(who); top.appendChild(dt);

        var body = document.createElement('div');
        body.style.cssText = 'font-size:15px;line-height:1.75;color:' + TEXT + ';white-space:pre-wrap;word-break:break-word';
        body.textContent = String((it && it.text) || '');     // inert: never innerHTML

        card.appendChild(top);
        card.appendChild(body);
        box.appendChild(card);
      });
      box.scrollTop = box.scrollHeight;      // newest at the bottom, in view
    }
  }

  function line(text) {
    var p = document.createElement('p');
    p.className = 'adm-empty';
    p.textContent = text;
    return p;
  }

  window.zillMessages = { open: open };
})();
