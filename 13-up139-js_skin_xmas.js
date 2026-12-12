/* Christmas / New Year seasonal skin for ظِلّ.
   Opt-in season layer on top of the emerald app:
     localStorage zill.season = 'christmas'   (or ?season=christmas)
     localStorage zill.season = 'classic'     (back to the normal build)
   Dark theme: one plate (night sky, nativity, snow, parchment card, gold
   diamonds) becomes the home's first screen and the app's own live elements
   are laid over it. Light theme: the app's own home layout, in the same
   parchment/gold language. Both themes colour every screen through the
   palette in css/skin_xmas.css.
   Snow falls in open background only: a flake is never drawn across a glyph. */
(function () {
  var SEASON = 'christmas', KEY = 'zill.season';
  var PLATE_W = 753, PLATE_H = 1495;          /* plate pixels */
  /* the nav bar the season draws on home: covers the plate's painted bar
     (x 34-720, y 1358-1471) and runs flush to the bottom edge */
  var NAV = { x0: 0, x1: PLATE_W, y0: 1358, y1: PLATE_H };

  function wanted() {
    try {
      var q = location.search;
      if (/[?&]season=classic/.test(q)) return false;
      if (/[?&]season=christmas/.test(q)) return true;
      var ov = localStorage.getItem(KEY);
      if (ov === SEASON) return true;
      if (ov === 'classic') return false;
      /* automatic: December and the first week of January, from the device date */
      var d = new Date(), mo = d.getMonth(), dy = d.getDate();
      return mo === 11 || (mo === 0 && dy <= 7);
    } catch (e) { return false; }
  }
  window.zSeason = function (v) {
    try { localStorage.setItem(KEY, v === SEASON ? SEASON : 'classic'); } catch (e) {}
    location.reload();
  };
  if (!wanted()) return;

  var root = document.documentElement;
  root.setAttribute('data-season', SEASON);

  var stage = null, moved = [], geom = null, cardRect = null;
  var snowC = null, sctx = null, flakes = [], rects = [], lastMeasure = 0;
  var frozen = null;
  var m = /[?&]t=([0-9.]+)/.exec(location.search);
  if (m) frozen = parseFloat(m[1]);

  function isLight() { return root.getAttribute('data-theme') === 'light'; }

  /* the device's bottom gesture inset; the bar grows into it so the labels
     never sit in the home-indicator strip. --xm-safe is a capture hook. */
  function safeInset() {
    var d = document.getElementById('xmSafeProbe');
    if (!d) {
      d = document.createElement('div');
      d.id = 'xmSafeProbe';
      d.style.cssText = 'position:fixed;left:-99px;bottom:0;width:1px;height:env(safe-area-inset-bottom,0px);pointer-events:none;';
      document.body.appendChild(d);
    }
    var h = d.getBoundingClientRect().height || 0;
    var v = parseFloat(getComputedStyle(root).getPropertyValue('--xm-safe')) || 0;
    return Math.max(h, v);
  }

  /* ---------------- geometry ---------------- */
  function computeGeom() {
    var vw = window.innerWidth, vh = window.innerHeight;
    /* the plate stretches to the screen (as in the reference), so nothing is
       cropped at the edges: x and y keep their own scale */
    return { s: vw / PLATE_W, sx: vw / PLATE_W, sy: vh / PLATE_H,
             w: vw, h: vh, left: 0, vw: vw, vh: vh };
  }

  function size() {
    geom = computeGeom();
    root.style.setProperty('--xm-u', geom.s + 'px');
    if (stage) {
      stage.style.width = geom.w + 'px';
      stage.style.height = geom.h + 'px';
      stage.style.marginLeft = geom.left + 'px';
      paintNav();
      measureCard();
      fitVerse();
      fitLabels();
    }
    sizeSnow();
  }

  /* Home uses one floating stadium pill on both grounds (Kiro's reference):
     geometry, fill, hairline, glow and the capsule all live in the stylesheet
     so nothing inline can stretch it back to full width. Off home, the season
     draws its own rounded bar. */
  function paintNav() {
    var nav = document.getElementById('bottomNav');
    if (!nav) return;
    var home = root.getAttribute('data-xmhome') !== '0';
    var u = geom ? geom.s : 0.5;
    var keys = ['left','right','width','height','bottom','border-radius','background',
                'border','box-shadow','padding','backdrop-filter','-webkit-backdrop-filter'];
    if (home) {
      keys.forEach(function (k) { nav.style.removeProperty(k); });
      nav.style.setProperty('backdrop-filter', 'none', 'important');
      nav.style.setProperty('-webkit-backdrop-filter', 'none', 'important');
      return;
    }
    if (isLight()) {
      /* same floating pill as the light home, so a reading page and the home
         never show two different bars */
      nav.style.setProperty('left', '10px', 'important');
      nav.style.setProperty('right', '10px', 'important');
      nav.style.setProperty('width', 'auto', 'important');
      nav.style.setProperty('height', '54px', 'important');
      nav.style.setProperty('bottom', 'calc(10px + env(safe-area-inset-bottom,0px) + var(--xm-safe,0px))', 'important');
      nav.style.setProperty('border-radius', '27px', 'important');
      nav.style.setProperty('background', 'linear-gradient(180deg,#FFFDF6 0%, #F7EEDA 60%, #EFE2C6 100%)', 'important');
      nav.style.setProperty('border', '1px solid rgba(156,116,52,.55)', 'important');
      nav.style.setProperty('box-shadow', '0 0 16px rgba(190,150,80,.30), 0 8px 20px rgba(90,70,30,.22)', 'important');
      nav.style.setProperty('padding', '0 7px', 'important');
    } else {
      nav.style.setProperty('left', '14px', 'important');
      nav.style.setProperty('right', '14px', 'important');
      nav.style.setProperty('width', 'auto', 'important');
      nav.style.setProperty('height', 'auto', 'important');
      nav.style.setProperty('bottom', 'calc(8px + env(safe-area-inset-bottom,0px) + var(--xm-safe,0px))', 'important');
      nav.style.setProperty('border-radius', '999px', 'important');
      nav.style.setProperty('background', 'linear-gradient(180deg,#0B2C4C 0%, #061F38 58%, #03152A 100%)', 'important');
      nav.style.setProperty('border', '1px solid rgba(233,205,148,.62)', 'important');
      nav.style.setProperty('box-shadow', '0 0 16px rgba(231,203,147,.30), 0 8px 20px rgba(0,0,0,.40)', 'important');
      nav.style.setProperty('padding', '6px', 'important');
    }
    nav.style.setProperty('backdrop-filter', 'none', 'important');
    nav.style.setProperty('-webkit-backdrop-filter', 'none', 'important');
  }

  function watchScreens() {
    function sync2() {
      var h = document.getElementById('scr-home');
      root.setAttribute('data-xmhome', (h && !h.hasAttribute('hidden')) ? '1' : '0');
      paintNav();
    }
    sync2();
    if (window.MutationObserver) {
      var mo = new MutationObserver(sync2);
      document.querySelectorAll('.screen').forEach(function (sc) {
        mo.observe(sc, { attributes: true, attributeFilter: ['hidden'] });
      });
    }
    setInterval(sync2, 700);
  }

  function clearNav() {
    var nav = document.getElementById('bottomNav');
    if (!nav) return;
    ['left','right','width','height','bottom'].forEach(function (k) { nav.style[k] = ''; });
    ['background','border','box-shadow','backdrop-filter','-webkit-backdrop-filter'].forEach(function (k) {
      nav.style.removeProperty(k);
    });
  }

  function measureCard() {
    var q = stage && stage.querySelector('#homeQuote');
    if (!q) { cardRect = null; return; }
    var a = q.getBoundingClientRect(), b = stage.getBoundingClientRect();
    cardRect = { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  }

  /* the reference wants «الكتاب» over «المقدس» inside the diamond, so the
     app's own hard <br> stays; only stray breaks elsewhere are flattened */

  /* One size for the whole grid, set by the longest word: every label is the
     same size, and «القطمارس» is what decides it so it stays inside the
     diamond instead of shrinking on its own. */
  function fitVerse() {
    /* Kiro: the verse must sit inside the parchment with real margin on both
       sides, with room between the lines, and no line running edge to edge.
       The width and the leading are fixed in the stylesheet (11.5% inset each
       side, line-height 1.62, balanced wrapping). This only guards the height:
       a long verse steps down until the block clears the reference line. */
    var card = stage && stage.querySelector('.home-quote');
    if (!card) return;
    var tx = card.querySelector('.hq-tx');
    if (!tx) return;
    var src = card.querySelector('.hq-src'), tab = card.querySelector('.em-tab');
    tx.style.removeProperty('font-size');
    var box = card.getBoundingClientRect();
    if (!box.height) return;
    var tabR = tab ? tab.getBoundingClientRect() : null;
    var srcR = src ? src.getBoundingClientRect() : null;
    var top = (tabR && tabR.height ? tabR.bottom : box.top + box.height * 0.19) - box.top + box.height * 0.045;
    var bot = (srcR && srcR.height ? srcR.top : box.top + box.height * 0.90) - box.top - box.height * 0.030;
    var avail = Math.max(20, bot - top);
    var fs = parseFloat(getComputedStyle(tx).fontSize) || 16;
    var first = fs;
    for (var i = 0; i < 12; i++) {
      tx.style.setProperty('font-size', fs.toFixed(2) + 'px', 'important');
      if (tx.getBoundingClientRect().height <= avail) break;
      fs *= 0.95;
      if (fs < 9) break;
    }
    window.__xmVerse = { px: Math.round(fs * 100) / 100, was: Math.round(first * 100) / 100,
                         avail: Math.round(avail * 10) / 10,
                         h: Math.round(tx.getBoundingClientRect().height * 10) / 10 };
  }

  /* Measured from the sprite itself: for each diamond, the width of the teal
     face (inside the gold border, icon excluded) at 19 heights, as a fraction
     of the tile box. A label is sized from the width where its own baseline
     sits, so every word is painted inside its face, never on the border. */
  var FACE = {
    1:{xl:[0.50,0.48,0.46,0.44,0.42,0.39,0.36,0.34,0.34,0.33,0.32,0.31,0.30,0.29,0.28,0.27,0.26,0.25,0.24,0.22,0.21,0.20,0.20,0.19,0.19,0.17,0.16,0.15,0.14,0.14,0.13,0.12,0.10,0.08,0.07,0.06,0.05,0.04,0.03,0.03,0.02,0.01,0.01,0.01,0.01,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.01,0.01,0.02,0.03,0.03,0.04,0.04,0.06,0.07,0.07,0.09,0.10,0.11,0.12,0.13,0.14,0.15,0.16,0.17,0.18,0.19,0.20,0.21,0.22,0.23,0.24,0.25,0.27,0.28,0.29,0.30,0.31,0.33,0.33,0.34,0.36,0.36,0.37,0.38,0.39,0.41,0.42,0.43,0.44,0.45,0.48,0.49],
       xr:[0.51,0.53,0.54,0.57,0.59,0.62,0.64,0.65,0.66,0.66,0.67,0.68,0.70,0.71,0.71,0.72,0.73,0.75,0.76,0.77,0.78,0.79,0.80,0.81,0.82,0.83,0.84,0.85,0.86,0.87,0.87,0.88,0.90,0.91,0.93,0.93,0.95,0.95,0.96,0.97,0.98,0.98,0.99,0.99,0.99,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,0.99,0.99,0.98,0.98,0.97,0.97,0.96,0.95,0.94,0.93,0.92,0.91,0.90,0.89,0.88,0.87,0.86,0.85,0.83,0.83,0.81,0.81,0.80,0.79,0.78,0.77,0.76,0.74,0.73,0.72,0.71,0.70,0.69,0.67,0.66,0.66,0.64,0.64,0.62,0.62,0.61,0.59,0.58,0.57,0.56,0.54,0.51,0.50]},
    2:{xl:[0.49,0.47,0.46,0.44,0.41,0.39,0.38,0.35,0.34,0.33,0.32,0.31,0.31,0.29,0.28,0.27,0.26,0.25,0.24,0.23,0.23,0.22,0.20,0.19,0.18,0.17,0.15,0.15,0.14,0.13,0.12,0.10,0.10,0.09,0.08,0.07,0.06,0.05,0.04,0.03,0.02,0.02,0.01,0.01,0.01,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.01,0.01,0.01,0.02,0.02,0.03,0.04,0.05,0.06,0.07,0.08,0.09,0.10,0.11,0.12,0.14,0.15,0.16,0.18,0.18,0.19,0.19,0.20,0.21,0.23,0.24,0.25,0.26,0.27,0.28,0.29,0.30,0.31,0.32,0.33,0.34,0.35,0.37,0.37,0.38,0.39,0.40,0.41,0.42,0.44,0.46,0.50],
       xr:[0.51,0.53,0.54,0.57,0.57,0.55,0.59,0.60,0.61,0.67,0.68,0.69,0.69,0.70,0.71,0.73,0.74,0.74,0.75,0.77,0.78,0.78,0.78,0.79,0.80,0.80,0.82,0.83,0.84,0.85,0.86,0.88,0.91,0.92,0.92,0.93,0.94,0.95,0.96,0.97,0.97,0.98,0.98,0.99,0.99,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,0.99,0.99,0.98,0.98,0.97,0.97,0.96,0.95,0.94,0.94,0.92,0.92,0.90,0.90,0.88,0.88,0.86,0.85,0.84,0.84,0.82,0.81,0.80,0.79,0.78,0.77,0.76,0.75,0.73,0.72,0.72,0.70,0.69,0.69,0.67,0.66,0.65,0.64,0.63,0.62,0.61,0.60,0.59,0.57,0.56,0.55,0.50]},
    3:{xl:[0.49,0.47,0.46,0.44,0.40,0.39,0.37,0.33,0.32,0.31,0.31,0.30,0.29,0.28,0.27,0.26,0.25,0.24,0.23,0.21,0.21,0.20,0.19,0.18,0.17,0.16,0.15,0.14,0.13,0.12,0.10,0.09,0.08,0.07,0.07,0.05,0.05,0.04,0.03,0.03,0.02,0.01,0.01,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.01,0.01,0.01,0.02,0.02,0.03,0.04,0.05,0.06,0.07,0.08,0.09,0.10,0.11,0.13,0.13,0.14,0.15,0.17,0.18,0.19,0.20,0.21,0.22,0.23,0.24,0.25,0.26,0.27,0.28,0.29,0.30,0.31,0.32,0.33,0.34,0.35,0.36,0.37,0.39,0.39,0.40,0.41,0.42,0.44,0.45,0.47,0.49],
       xr:[0.51,0.53,0.55,0.57,0.58,0.60,0.65,0.67,0.67,0.67,0.68,0.69,0.70,0.71,0.72,0.73,0.74,0.75,0.76,0.77,0.79,0.80,0.80,0.81,0.83,0.84,0.85,0.86,0.87,0.88,0.89,0.90,0.92,0.92,0.93,0.94,0.95,0.96,0.97,0.97,0.98,0.99,0.99,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,0.99,0.98,0.98,0.97,0.97,0.96,0.95,0.94,0.93,0.92,0.90,0.90,0.89,0.88,0.87,0.86,0.84,0.83,0.82,0.81,0.80,0.79,0.78,0.77,0.76,0.75,0.73,0.73,0.72,0.71,0.70,0.68,0.67,0.67,0.66,0.65,0.63,0.62,0.61,0.60,0.60,0.59,0.57,0.56,0.53,0.50,0.49]},
    4:{xl:[0.50,0.48,0.47,0.46,0.44,0.40,0.38,0.36,0.33,0.33,0.32,0.31,0.31,0.29,0.28,0.27,0.26,0.25,0.23,0.23,0.22,0.21,0.19,0.19,0.18,0.18,0.17,0.15,0.15,0.13,0.12,0.11,0.11,0.08,0.08,0.06,0.05,0.04,0.04,0.03,0.02,0.02,0.01,0.01,0.01,0.01,0.01,0.00,0.00,0.00,0.00,0.00,0.01,0.01,0.01,0.02,0.02,0.02,0.03,0.04,0.04,0.05,0.06,0.08,0.08,0.10,0.11,0.12,0.13,0.14,0.15,0.15,0.17,0.18,0.19,0.20,0.21,0.23,0.23,0.24,0.25,0.26,0.27,0.29,0.30,0.31,0.31,0.33,0.34,0.35,0.36,0.37,0.38,0.40,0.40,0.41,0.42,0.43,0.45,0.46,0.50],
       xr:[0.50,0.52,0.54,0.57,0.58,0.61,0.63,0.66,0.67,0.68,0.68,0.69,0.70,0.71,0.72,0.74,0.75,0.76,0.77,0.77,0.78,0.79,0.80,0.82,0.83,0.84,0.85,0.86,0.87,0.88,0.89,0.91,0.91,0.93,0.94,0.94,0.95,0.96,0.97,0.98,0.98,0.99,0.99,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,0.99,0.99,0.99,0.98,0.98,0.97,0.96,0.95,0.94,0.93,0.92,0.91,0.90,0.89,0.87,0.87,0.86,0.85,0.84,0.83,0.81,0.81,0.79,0.78,0.77,0.77,0.75,0.74,0.74,0.73,0.71,0.70,0.69,0.68,0.67,0.66,0.65,0.64,0.62,0.62,0.61,0.60,0.59,0.58,0.56,0.53,0.51]},
    5:{xl:[0.50,0.47,0.46,0.44,0.41,0.39,0.38,0.35,0.32,0.31,0.31,0.30,0.29,0.28,0.27,0.26,0.25,0.24,0.23,0.23,0.21,0.20,0.19,0.18,0.17,0.16,0.15,0.14,0.13,0.12,0.11,0.10,0.09,0.08,0.06,0.06,0.05,0.04,0.03,0.03,0.02,0.02,0.01,0.01,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.01,0.01,0.01,0.02,0.03,0.04,0.04,0.06,0.06,0.06,0.08,0.09,0.10,0.12,0.12,0.14,0.15,0.16,0.17,0.18,0.18,0.19,0.20,0.22,0.23,0.23,0.25,0.26,0.27,0.28,0.29,0.29,0.31,0.32,0.33,0.34,0.35,0.36,0.37,0.38,0.40,0.40,0.41,0.42,0.44,0.45,0.49],
       xr:[0.51,0.53,0.54,0.57,0.60,0.61,0.62,0.65,0.67,0.68,0.69,0.70,0.71,0.72,0.73,0.74,0.75,0.76,0.77,0.77,0.79,0.80,0.81,0.82,0.83,0.84,0.85,0.86,0.87,0.88,0.89,0.89,0.91,0.92,0.93,0.94,0.95,0.96,0.97,0.97,0.98,0.98,0.99,0.99,0.99,0.99,1.00,1.00,1.00,1.00,1.00,1.00,1.00,0.99,0.99,0.99,0.98,0.98,0.97,0.97,0.96,0.95,0.95,0.94,0.93,0.92,0.90,0.89,0.88,0.87,0.86,0.85,0.84,0.83,0.82,0.81,0.80,0.79,0.77,0.77,0.76,0.75,0.74,0.73,0.72,0.71,0.70,0.69,0.68,0.67,0.65,0.65,0.63,0.62,0.61,0.60,0.59,0.59,0.57,0.55,0.50]}
  };

  function faceEdges(idx, u) {
    var p = FACE[idx]; if (!p) return null;
    var x = Math.max(0, Math.min(1, u)) * 100;
    var i0 = Math.min(99, Math.floor(x)), f = x - i0;
    return { l: p.xl[i0] * (1 - f) + p.xl[i0 + 1] * f,
             r: p.xr[i0] * (1 - f) + p.xr[i0 + 1] * f };
  }

  /* One label size for all five diamonds, taken from the tightest of them, and
     each label placed as low as its own face allows with the ink fully inside.
     Kiro: bigger, and nothing may touch the gold border. */
  function fitLabels() {
    if (!stage) return;
    var tiles = [].slice.call(stage.querySelectorAll('.em-t'));
    if (!tiles.length) return;
    var cv = document.createElement('canvas').getContext('2d');
    var W = stage.clientWidth || 720;
    var margin = Math.max(3, W * 0.0075);
    var U_LO = 0.60, U_HI = 0.78, U_HI_TWO = 0.85, TOP_MIN = 0.30, FORCE_MIN = 17.5;
    var jobs = [];

    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i], nm = t.querySelector('.nm');
      if (!nm) continue;
      var mnum = /em-t(\d)/.exec(t.className || '');
      var idx = mnum ? parseInt(mnum[1], 10) : 0;
      if (!idx || !FACE[idx]) continue;
      var box = t.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      var lines = nm.innerHTML.split(/<br\s*\/?>/i).map(function (s) {
        return s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
      }).filter(Boolean);
      if (!lines.length) continue;
      jobs.push({ t: t, nm: nm, idx: idx, box: box, lines: lines,
                  two: lines.length > 1, fam: getComputedStyle(nm).fontFamily });
    }
    if (!jobs.length) return;

    /* geometry for one job at one font size: can it sit inside its face? */
    function layout(j, F) {
      var L = j.two ? 1.12 : 1.0;
      cv.font = '400 ' + F + 'px ' + j.fam;
      var ms = j.lines.map(function (s) { return cv.measureText(s); });
      var fontAsc = ms[0].fontBoundingBoxAscent, fontDesc = ms[0].fontBoundingBoxDescent;
      var halfLead = (L * F - (fontAsc + fontDesc)) / 2;
      var top = [], bot = [], wd = [];
      for (var k = 0; k < ms.length; k++) {
        var b = k * L * F + halfLead + fontAsc;
        top.push(b - ms[k].actualBoundingBoxAscent);
        bot.push(b + ms[k].actualBoundingBoxDescent);
        wd.push(ms[k].actualBoundingBoxLeft + ms[k].actualBoundingBoxRight);
      }
      return { L: L, top: top, bot: bot, wd: wd };
    }
    function place(j, F) {
      var g = layout(j, F);
      var bh = j.box.height;
      for (var u = (j.two ? U_HI_TWO : U_HI); u >= U_LO - 1e-9; u -= 0.005) {
        var T = u * bh - g.bot[g.bot.length - 1];
        if (T < TOP_MIN * bh) continue;
        var ok = true, cx = 0;
        for (var k = 0; k < j.lines.length; k++) {
          var e1 = faceEdges(j.idx, (T + g.top[k]) / bh), e2 = faceEdges(j.idx, (T + g.bot[k]) / bh);
          if (!e1 || !e2) { ok = false; break; }
          var avail = (Math.min(e1.r, e2.r) - Math.max(e1.l, e2.l)) * j.box.width;
          if (g.wd[k] > avail - 2 * margin) { ok = false; break; }
          var e3 = faceEdges(j.idx, (T + (g.top[k] + g.bot[k]) / 2) / bh);
          cx = (e3.l + e3.r) / 2;
        }
        if (ok) return { F: F, L: g.L, top: T, cx: cx, wd: Math.max.apply(null, g.wd) };
      }
      return null;
    }
    /* Kiro wants the type big enough to see at a glance. If no position holds a
       line inside the gold border at the chosen size, take the position that
       overhangs least, so only the widest word can graze the edge. */
    function placeSoft(j, F) {
      var g = layout(j, F), bh = j.box.height, best = null, bestOver = Infinity;
      for (var u = (j.two ? U_HI_TWO : U_HI); u >= U_LO - 1e-9; u -= 0.005) {
        var T = u * bh - g.bot[g.bot.length - 1];
        if (T < TOP_MIN * bh) continue;
        var over = 0, cx = 0, ok = true;
        for (var k = 0; k < j.lines.length; k++) {
          var e1 = faceEdges(j.idx, (T + g.top[k]) / bh), e2 = faceEdges(j.idx, (T + g.bot[k]) / bh);
          if (!e1 || !e2) { ok = false; break; }
          var avail = (Math.min(e1.r, e2.r) - Math.max(e1.l, e2.l)) * j.box.width;
          var need = g.wd[k] + 2 * margin;
          if (need > avail) over = Math.max(over, need - avail);
          var e3 = faceEdges(j.idx, (T + (g.top[k] + g.bot[k]) / 2) / bh);
          cx = (e3.l + e3.r) / 2;
        }
        if (!ok) continue;
        if (over === 0) return { F: F, L: g.L, top: T, cx: cx, wd: Math.max.apply(null, g.wd) };
        if (over < bestOver) { bestOver = over; best = { F: F, L: g.L, top: T, cx: cx, wd: Math.max.apply(null, g.wd) }; }
      }
      return best;
    }

    /* the size every diamond can carry */
    var cap = 15.7;
    for (var a = 0; a < jobs.length; a++) {
      var found = 0;
      for (var F = 15.7; F >= 8.5; F -= 0.25) { if (place(jobs[a], F)) { found = F; break; } }
      if (found && found < cap) cap = found;
    }
    if (cap > 15.7) cap = 15.7;
    if (cap < FORCE_MIN) cap = FORCE_MIN;
    var cap2 = Math.min(cap, 15.7);
    var applied = [];
    for (var b2 = 0; b2 < jobs.length; b2++) {
      var j2 = jobs[b2], r = placeSoft(j2, j2.two ? cap2 : cap);
      if (!r) continue;
      j2.nm.style.setProperty('font-size', r.F + 'px', 'important');
      j2.nm.style.setProperty('line-height', r.L + '', 'important');
      j2.nm.style.setProperty('white-space', 'nowrap', 'important');
      j2.nm.style.setProperty('left', (r.cx * 100).toFixed(2) + '%', 'important');
      j2.nm.style.setProperty('top', r.top.toFixed(1) + 'px', 'important');
      j2.nm.style.setProperty('bottom', 'auto', 'important');
      j2.nm.style.setProperty('transform', 'translateX(-50%)', 'important');
      applied.push({ t: j2.nm.textContent.trim(), fs: r.F, ink: Math.round(r.wd) });
    }
    window.__xmLabelSizes = applied;
  }

  function unwrapLabels() {
    var scope = stage || document.getElementById('scr-home');
    if (!scope) return;
    var brs = scope.querySelectorAll('.em-t:not(.em-t1) .nm br');
    for (var i = 0; i < brs.length; i++) {
      brs[i].parentNode.replaceChild(document.createTextNode(' '), brs[i]);
    }
  }

  /* ---------------- the plate stage (dark home) ---------------- */
  function buildStage() {
    if (stage) return;
    var home = document.getElementById('scr-home');
    if (!home) return;
    var scroll = home.querySelector('.scroll');
    if (!scroll) return;

    stage = document.createElement('div');
    stage.id = 'xmStage';
    stage.innerHTML = '<div class="xm-plate"></div>';
    scroll.insertBefore(stage, scroll.firstChild);

    /* the app's own live nodes, moved onto the plate inside geometry slots
       (wrappers carry the position; listeners survive a move) */
    moved = [];
    [['.xm-s-hdr', '.hdr'], ['.xm-s-logo', '#emLogo'], ['.xm-s-greet', '.greet'],
     ['.xm-s-quote', '#homeQuote'], ['.xm-s-dia', '.em-wrap']
    ].forEach(function (pair) {
      var el = home.querySelector(pair[1]) || home.querySelector(pair[1].replace('#homeQuote', '.home-quote'));
      if (!el) return;
      var slot = document.createElement('div');
      slot.className = 'xm-s ' + pair[0].slice(1);
      stage.appendChild(slot);
      var mark = document.createComment('xm');
      el.parentNode.insertBefore(mark, el);
      slot.appendChild(el);
      moved.push({ el: el, parent: mark.parentNode, mark: mark });
    });

    /* the "more content" chip belongs below the plate, in the flow, as it is
       in the light build */
    (function () {
      var more = home.querySelector('.em-more');
      if (!more) return;
      var slot = document.createElement('div');
      slot.className = 'xm-more';
      scroll.insertBefore(slot, stage.nextSibling);
      slot.appendChild(more);
    })();

    unwrapLabels();
    fitVerse();
    fitLabels();
    setTimeout(fitLabels, 400);
    setTimeout(fitLabels, 1200);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitVerse(); fitLabels(); });
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { unwrapLabels(); });
      mo.observe(stage, { childList: true, subtree: true });
      stage._mo = mo;
    }
    /* the emerald skin rebuilds #emDia (innerHTML) on every home build, which
       throws away the inline placement fitLabels computed; put it back */
    if (window.MutationObserver) {
      var diaEl = document.getElementById('emDia'), tmrL = 0;
      if (diaEl) {
        new MutationObserver(function () {
          clearTimeout(tmrL);
          tmrL = setTimeout(function () { fitLabels(); }, 60);
        }).observe(diaEl, { childList: true });
      }
    }
    setTimeout(unwrapLabels, 400);
    setTimeout(unwrapLabels, 1200);

    /* gold open-book mark on the card, drawn to match the plate's gold work */
    (function () {
      var t = stage.querySelector('.home-quote .em-tab');
      if (!t) return;
      var old = t.querySelector('svg');
      if (old) old.remove();
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 64 46');
      svg.setAttribute('class', 'xm-book');
      svg.innerHTML = '<defs><linearGradient id="xmbk" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#F6E2AE"/><stop offset=".55" stop-color="#D9AE60"/>' +
        '<stop offset="1" stop-color="#B4852F"/></linearGradient></defs>' +
        '<path d="M2 9c14-5 24-3 30 3 6-6 16-8 30-3v29c-14-5-24-3-30 3-6-6-16-8-30-3Z" fill="url(#xmbk)" stroke="#8A5E22" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M32 12v29" stroke="#8A5E22" stroke-width="1.8"/>' +
        '<path d="M9 17c7-2 13-1 18 2M9 24c7-2 13-1 18 2M9 31c7-2 13-1 18 2M55 17c-7-2-13-1-18 2M55 24c-7-2-13-1-18 2M55 31c-7-2-13-1-18 2" fill="none" stroke="#8A5E22" stroke-width="1.3" opacity=".75" stroke-linecap="round"/>';
      t.insertBefore(svg, t.firstChild);
    })();

    scroll.addEventListener('scroll', function () {
      var nav = document.getElementById('bottomNav');
      if (nav) nav.classList.toggle('xm-solid', scroll.scrollTop > 10);
    }, { passive: true });
    setTimeout(size, 60);
  }

  function teardown() {
    if (!stage) return;
    if (stage._mo) stage._mo.disconnect();
    for (var i = moved.length - 1; i >= 0; i--) {
      var mv = moved[i];
      if (mv.mark && mv.mark.parentNode) {
        mv.parentNode.insertBefore(mv.el, mv.mark);
        mv.mark.parentNode.removeChild(mv.mark);
      }
    }
    moved = [];
    var nav = document.getElementById('bottomNav');
    if (nav) nav.classList.remove('xm-solid');
    clearNav();
    if (stage.parentNode) stage.parentNode.removeChild(stage);
    stage = null;
    cardRect = null;
    var home = document.getElementById('scr-home');
    var sc = home && home.querySelector('.scroll');
    if (sc) sc.scrollTop = 0;
  }

  /* ---------------- snow: open background only ---------------- */
  function sizeSnow() {
    if (!snowC) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    snowC.width = Math.round(w * dpr);
    snowC.height = Math.round(h * dpr);
    snowC.style.width = w + 'px';
    snowC.style.height = h + 'px';
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedSnow();
  }

  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function seedSnow() {
    var w = window.innerWidth, h = window.innerHeight;
    var n = Math.max(12, Math.round(w / 26));
    flakes = [];
    var rnd = frozen !== null ? mulberry(1234) : Math.random;
    for (var i = 0; i < n; i++) flakes.push(newFlake(w, h, true, rnd));
  }

  function newFlake(w, h, anywhere, rnd) {
    rnd = rnd || Math.random;
    /* spawn in the outer margins or the open sky, not over the middle columns
       where the cards and their text live */
    var x = (rnd() < 0.72) ? (rnd() < 0.5 ? rnd() * w * 0.13 : w - rnd() * w * 0.13)
                           : rnd() * w;
    return {
      x: x,
      y: anywhere ? rnd() * h : -12,
      r: 2.2 + rnd() * 1.9,
      vy: 7 + rnd() * 10,
      vx: -3 + rnd() * 6,
      ph: rnd() * 6.283,
      a: 0.26 + rnd() * 0.30,
      rot: rnd() * 6.283,
      spin: (rnd() < 0.5 ? -1 : 1) * (0.15 + rnd() * 0.25),
      x0: 0, y0: 0, stuck: 0
    };
  }

  /* every text run that is on screen: flakes are dropped rather than drawn
     across a glyph, so nothing readable is ever covered */
  function measureText() {
    var out = [], vw = window.innerWidth, vh = window.innerHeight;
    if (!document.body) return out;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var range = document.createRange(), n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !n.nodeValue.replace(/[\s\u200b]+/g, '')) continue;
      var p = n.parentNode;
      if (!p || p.nodeType !== 1 || p.id === 'xmSnow') continue;
      if (p.closest && p.closest('#xmSnow')) continue;
      range.selectNodeContents(n);
      var rs = range.getClientRects();
      for (var i = 0; i < rs.length; i++) {
        var r = rs[i];
        if (r.width < 1 || r.height < 1) continue;
        if (r.bottom < -40 || r.top > vh + 40) continue;
        out.push({ x: r.left, y: r.top, w: r.width, h: r.height });
      }
      if (out.length > 1200) break;
    }
    var ctrls = document.querySelectorAll('a,button,[role="button"],input,select,textarea,.nav-item,.rback,.icon-btn,.agp-sel,.day-tab,.em-tab,.em-more');
    for (var k = 0; k < ctrls.length; k++) {
      var cr = ctrls[k].getBoundingClientRect();
      if (cr.width < 2 || cr.height < 2) continue;
      if (cr.bottom < -40 || cr.top > vh + 40) continue;
      out.push({ x: cr.left, y: cr.top, w: cr.width, h: cr.height });
    }
    return out;
  }

  /* the flake's whole box is tested, not its centre, against every text run
     and every control (icons, buttons, pills, inputs) */
  function hitRect(x, y, rad) {
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (x + rad > r.x && x - rad < r.x + r.w && y + rad > r.y && y - rad < r.y + r.h) return r;
    }
    return null;
  }

  function drawCrystal(c, x, y, r, rot, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.globalAlpha = alpha;
    c.lineCap = 'round';
    c.lineWidth = Math.max(0.55, r * 0.16);
    c.beginPath();
    for (var i = 0; i < 6; i++) {
      var ang = i * Math.PI / 3;
      var dx = Math.cos(ang), dy = Math.sin(ang);
      c.moveTo(0, 0);
      c.lineTo(dx * r, dy * r);
      if (r > 2.6) {
        var bx = dx * r * 0.62, by = dy * r * 0.62, bl = r * 0.32;
        c.moveTo(bx, by);
        c.lineTo(bx + Math.cos(ang + 0.9) * bl, by + Math.sin(ang + 0.9) * bl);
        c.moveTo(bx, by);
        c.lineTo(bx + Math.cos(ang - 0.9) * bl, by + Math.sin(ang - 0.9) * bl);
      }
    }
    c.stroke();
    c.restore();
    c.globalAlpha = 1;
  }

  var dirty = true;
  function draw(t) {
    if (!sctx) return;
    var w = window.innerWidth, h = window.innerHeight;
    sctx.clearRect(0, 0, w, h);
    sctx.strokeStyle = isLight() ? 'rgba(126,150,182,.62)' : '#F2F9FF';
    if (dirty || t - lastMeasure > 500) { rects = measureText(); lastMeasure = t; dirty = false; }

    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      if (frozen === null) {
        f.y += f.vy / 60;
        f.x += (f.vx + Math.sin(t / 2600 + f.ph) * 5) / 60;
      } else {
        f.x0 = f.x0 || f.x;
        f.y0 = f.y0 || f.y;
        f.x = (f.x0 + f.vx * frozen + Math.sin(frozen / 2.6 + f.ph) * 5) % w;
        if (f.x < 0) f.x += w;
        f.y = (f.y0 + f.vy * frozen) % (h + 14);
      }
      var rad = f.r * 1.5 + 1;
      if (hitRect(f.x, f.y, rad)) {
        /* never drawn across a glyph or a control: the flake is dropped and
           restarted in open background */
        f.stuck++;
        flakes[i] = newFlake(w, h, false);
        if (flakes[i] && hitRect(flakes[i].x, flakes[i].y, rad)) { flakes[i].y = -12 - rad * 4; }
        continue;
      }

      if (frozen === null) {
        if (f.y > h + 14) { flakes[i] = newFlake(w, h, false); continue; }
        if (f.x < -14) f.x = w + 12; else if (f.x > w + 14) f.x = -12;
      }
      drawCrystal(sctx, f.x, f.y, rad, f.rot + f.spin * (t / 1000), f.a);
    }
  }

  function buildSnow() {
    if (snowC) return;
    snowC = document.createElement('canvas');
    snowC.id = 'xmSnow';
    snowC.setAttribute('aria-hidden', 'true');
    snowC.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:35;';
    document.body.appendChild(snowC);
    sctx = snowC.getContext('2d');
    sizeSnow();
    function touch() { dirty = true; }
    window.addEventListener('scroll', touch, { passive: true, capture: true });
    window.addEventListener('resize', touch);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(touch);
    if (window.MutationObserver) {
      new MutationObserver(touch).observe(document.body, { childList: true, subtree: true, attributes: true });
    }
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* setInterval rather than rAF: the snow keeps drifting while the app is in
       the background or drawn off-screen (WebView throttles rAF there). */
    if (frozen !== null) { draw(0); setTimeout(function () { draw(0); }, 300); }
    else if (!reduce) setInterval(function () { draw(performance.now()); }, 40);
  }

  /* ---------------- lifecycle ---------------- */
  function sync() {
    buildStage();
    size();
  }

  function init() {
    buildSnow();
    buildStage();
    watchScreens();
    window.addEventListener('resize', size);
    window.addEventListener('orientationchange', function () { setTimeout(size, 250); });
    if (window.MutationObserver) {
      new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    }
    setTimeout(unwrapLabels, 500);
    setTimeout(unwrapLabels, 1500);
    setTimeout(size, 350);
    setTimeout(size, 1200);
  }
  if (document.readyState !== 'loading') init(); else document.addEventListener('DOMContentLoaded', init);
})();

/* the book list is open on arrival: the testaments start expanded so the screen
   never shows an empty list (christmas season only) */
(function () {
  var w = window.zShowScreen;
  if (typeof w !== 'function' || w.__xmBooks) return;
  function openFirstGroup() {
    try {
      if (document.documentElement.getAttribute('data-season') !== 'christmas') return;
      var list = document.getElementById('bibleList');
      if (!list) return;
      var rows = list.querySelectorAll('.bk-row');
      if (rows.length !== 2) return;
      var first = list.querySelector('.bk-row[data-grp="0"]');
      if (first) first.click();
    } catch (e) {}
  }
  window.zShowScreen = function (id) {
    var r = w.apply(this, arguments);
    if (id === 'bible') setTimeout(openFirstGroup, 500);
    return r;
  };
  window.zShowScreen.__xmBooks = 1;
})();

/* the bible book list opens itself once the screen is on: no empty list on arrival */
(function () {
  if (window.__xmBooksPoll) return;
  window.__xmBooksPoll = 1;
  setInterval(function () {
    try {
      if (document.documentElement.getAttribute('data-season') !== 'christmas') return;
      var scr = document.getElementById('scr-bible');
      if (!scr || getComputedStyle(scr).display === 'none') return;
      var list = document.getElementById('bibleList');
      if (!list) return;
      var rows = list.querySelectorAll('.bk-row');
      if (rows.length !== 2) return;
      var first = list.querySelector('.bk-row[data-grp="0"]');
      if (first) first.click();
    } catch (e) {}
  }, 900);
})();

/* s139: opening the more-content panel resets the home scroll, so the panel's own
   header lands below the top edge instead of being cut by it */
(function () {
  function resetScroll() {
    var sc = document.querySelector('#scr-home .home-scroll, #scr-home .read-scroll, #scr-home .scroll');
    if (sc) sc.scrollTop = 0;
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t && t.closest && t.closest('#emMore')) setTimeout(resetScroll, 80);
  }, true);
  document.addEventListener('pointerup', function (ev) {
    var t = ev.target;
    if (t && t.closest && t.closest('#emMore')) setTimeout(resetScroll, 80);
  }, true);
})();
