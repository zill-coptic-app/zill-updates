/* Phone back button: step back inside the app instead of closing it.
   Android's back key asks the WebView to go back in history. Each time the user leaves
   the home screen we keep one extra history entry; when back pops it, we press the visible
   screen's own back arrow (same path as tapping it). On home there is no extra entry, so back closes the app as usual. */
(function () {
  var ids = ['home', 'read', 'bible', 'favs', 'game', 'hymns', 'snake', 'settings'];
  var backId = { read: 'readBack', bible: 'bibleBack', favs: 'favsBack', game: 'gameBack', hymns: 'hpBack', snake: 'snakeBack', settings: 'setBack' };
  var depth = 0, ignore = false;
  function cur() {
    for (var i = 0; i < ids.length; i++) { var e = document.getElementById('scr-' + ids[i]); if (e && !e.hidden && !e.dataset.ghost) return ids[i]; }
    return 'home';
  }
  function guard() {
    var c = cur();
    if (c !== 'home' && depth === 0) { try { history.pushState({ zback: 1 }, ''); depth = 1; } catch (e) {} }
    else if (c === 'home' && depth > 0) { var n = depth; depth = 0; ignore = true; try { history.go(-n); } catch (e) { ignore = false; } }
  }
  window.addEventListener('popstate', function () {
    if (ignore) { ignore = false; return; }
    depth = 0;
    var c = cur();
    if (c === 'home') return;
    var b = document.getElementById(backId[c]);
    if (b) b.click();
    setTimeout(function () { guard(); }, 150);
  });
  var mo = new MutationObserver(function () { guard(); });
  function start() {
    ids.forEach(function (s) { var e = document.getElementById('scr-' + s); if (e) mo.observe(e, { attributes: true, attributeFilter: ['hidden'] }); });
    guard();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
