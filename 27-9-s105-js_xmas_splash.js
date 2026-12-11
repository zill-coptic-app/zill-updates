/* Opening screen behaviour for the Christmas season layer.
   The artwork is cover-fit; this keeps the protected band of the picture
   (cross, wordmark, line, lantern, nativity) on screen at every aspect
   ratio by cropping sky above it and snow below it, never the subject.
   ?splash=hold keeps it up (captures), ?splash=off skips it. */
(function () {
  var el = document.getElementById('xmSplash');
  if (!el) return;

  var IW = 719, IH = 1599;          /* the artwork's pixel size */
  var SAFE_TOP = 300;               /* first row of the cross */
  var SAFE_BOT = 1460;              /* the lamb's feet / last row of the nativity */
  var SKY = 60;                     /* image rows of sky we like to keep above the cross */

  function fit() {
    var W = window.innerWidth, H = window.innerHeight;
    var s = Math.max(W / IW, H / IH);       /* cover scale */
    var oy = IH * s - H;                    /* vertical overflow in px */
    if (oy <= 1) { el.style.backgroundPosition = '50% 50%'; return; }
    var want = (SAFE_TOP - SKY) * s;
    var lo = Math.max(0, SAFE_BOT * s - H); /* never let the nativity fall off */
    var off = Math.min(Math.max(want, lo), SAFE_TOP * s);
    off = Math.max(0, Math.min(off, oy));
    el.style.backgroundPosition = '50% ' + (-Math.round(off)) + 'px';
  }

  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);

  var q = location.search;
  if (/[?&]splash=hold/.test(q)) return;
  if (/[?&]splash=off/.test(q)) { if (el.parentNode) el.parentNode.removeChild(el); return; }

  setTimeout(function () {
    el.className = 'xm-splash-out';
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 700);
  }, 2000);
})();
