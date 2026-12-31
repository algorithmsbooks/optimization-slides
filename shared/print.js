/* print.js: a Print button for the decks, with a white version for paper.

   The deck on screen is never changed. Printing loads a second, hidden copy of the page with ?print=white or
   ?print=dark in its address. That copy shows every step of every slide, draws every demo, runs it once, and prints itself.
   Ctrl+P (Cmd+P) prints the white version. The browser's own File > Print prints the screen version as it is.

   Load this file before deck-stage.js and before the deck's own script, which must set window.deckLogic.

   Running a demo means: press its first button with a ▶, and wait until the picture stands still. So a table is full and a path
   is complete on paper. A demo can choose other buttons, on its <div data-demo>:
     data-paper-press="b b r"          press data-dm-b twice, then data-dm-r ("" presses nothing)

   In the white version, colors are converted by paperColor(): black and white swap, and the other colors keep their hue
   but become dark enough to read on white. Pictures drawn from pixels (maps) and color gradients keep their colors. For what
   the script cannot recognize, a slide can say so:
     data-paper="keep"                 on an element: it and everything in it keep their colors
     data-paper="hide"                 on an element: it is not printed
     data-paper-keep="x,y,w,h; ..."    on <div data-demo>: these areas of its canvas (in CSS pixels) keep their colors
     data-paper-words="keep"           on anything in a slide: do not swap the words "white" and "black" on that slide
     data-paper-show                   on a button: print it although it is not selected

   For testing, add &hold to the address: the copy is prepared, but the print dialog does not open. */
(() => {
  if (window.__deckPrintLoaded) return; window.__deckPrintLoaded = true;
  const mode = new URLSearchParams(location.search).get('print');
  if (mode === 'white' || mode === 'dark') copy(mode === 'white'); else live();

  // ------------------------------------------------------------------ the deck on screen: button, menu, Ctrl+P
  function live() {
    let frame = null, note = null, noteT = 0;
    const FONT = (window.DeckInkConfig || {}).font || "'Gill Sans','Gill Sans MT',Cabin,sans-serif";
    const box = document.createElement('div'), btn = document.createElement('button'), menu = document.createElement('div');
    box.setAttribute('data-print-ui', '');
    box.style.cssText = 'position:fixed;top:14px;right:140px;z-index:2147483600;opacity:0;transition:opacity .25s';
    btn.type = 'button'; btn.title = 'Print (Ctrl+P)'; btn.setAttribute('aria-haspopup', 'menu'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z"/></svg><span>Print</span><svg viewBox="0 0 10 6" width="9" height="6" aria-hidden="true"><path d="M0 0h10L5 6z" fill="currentColor"/></svg>';
    btn.style.cssText = `display:flex;align-items:center;gap:7px;padding:8px 13px 8px 11px;border-radius:999px;border:1px solid #333;background:rgba(18,18,18,.9);color:#eee;font:14px/1 ${FONT};letter-spacing:.12em;text-transform:uppercase;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent`;
    menu.setAttribute('role', 'menu'); menu.hidden = true;
    menu.style.cssText = `position:absolute;top:46px;right:0;min-width:230px;padding:6px;border-radius:14px;border:1px solid #333;background:#121212;box-shadow:0 10px 40px rgba(0,0,0,.6);font:15px/1.3 ${FONT};letter-spacing:.03em`;
    [['white', 'White, for paper'], ['dark', 'Dark, as on screen']].forEach(([kind, label]) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = label;
      b.style.cssText = 'display:block;width:100%;padding:11px 14px;border:0;border-radius:9px;background:transparent;color:#eee;font:inherit;letter-spacing:inherit;text-align:left;cursor:pointer';
      const on = v => () => { b.style.background = v ? '#2a2a2a' : 'transparent'; };
      b.addEventListener('mouseenter', on(true)); b.addEventListener('focus', on(true)); b.addEventListener('mouseleave', on(false)); b.addEventListener('blur', on(false));
      b.addEventListener('click', e => { e.stopPropagation(); open(false); print(kind); });
      menu.appendChild(b);
    });
    box.append(btn, menu);

    const open = v => { menu.hidden = !v; btn.setAttribute('aria-expanded', String(v)); if (v) menu.firstChild.focus({ preventScroll: true }); else if (box.contains(document.activeElement)) document.activeElement.blur(); show(); };
    btn.addEventListener('click', e => { e.stopPropagation(); open(menu.hidden); });
    window.addEventListener('pointerdown', e => { if (!menu.hidden && !box.contains(e.target)) open(false); }, true);

    // It appears and disappears together with the Present button, and is never there while presenting.
    let present = null;
    const show = () => {
      const presenting = document.documentElement.classList.contains('deck-presenting');
      box.style.display = presenting ? 'none' : '';
      const on = !presenting && (!menu.hidden || box.matches(':hover') || !present || present.style.opacity === '1');
      box.style.opacity = on ? '1' : '0'; box.style.pointerEvents = on ? '' : 'none';
      if (present && present.offsetWidth) box.style.right = 14 + present.offsetWidth + 10 + 'px';
    };
    box.addEventListener('mouseleave', () => setTimeout(show, 900));
    const mount = () => {
      document.body.appendChild(box);
      present = [...document.body.children].find(e => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === 'Present') || null;
      if (present) new MutationObserver(show).observe(present, { attributes: true, attributeFilter: ['style'] });
      new MutationObserver(show).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      const css = document.createElement('style');
      css.textContent = '@media print{[data-print-ui],[data-ink-ui],body>button[aria-label="Present"]{display:none!important}}';
      document.head.appendChild(css); show();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); e.stopImmediatePropagation(); open(false); return; }
      if (!menu.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); e.stopImmediatePropagation(); const I = [...menu.children], i = I.indexOf(document.activeElement); I[(i + (e.key === 'ArrowDown' ? 1 : I.length - 1)) % I.length].focus(); return; }
      if (!menu.hidden && (e.key === 'Enter' || e.key === ' ')) { e.stopImmediatePropagation(); return; }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'p' || e.key === 'P')) { e.preventDefault(); e.stopImmediatePropagation(); print('white'); }
    }, true);

    const say = (html, ms) => {
      if (!note) { note = document.createElement('div'); note.setAttribute('data-print-ui', ''); note.style.cssText = `position:fixed;left:50%;top:22px;transform:translateX(-50%);z-index:2147483601;padding:10px 18px;border-radius:12px;border:1px solid #333;background:#161616;color:#fff;font:15px/1.3 ${FONT};letter-spacing:.04em`; document.body.appendChild(note); }
      clearTimeout(noteT); note.innerHTML = html; note.style.display = html ? '' : 'none'; if (ms) noteT = setTimeout(() => say(''), ms);
    };
    const drop = () => { if (frame) { frame.remove(); frame = null; } };

    function print(kind) {
      const url = location.href.split(/[?#]/)[0] + '?print=' + kind;
      // iPads and iPhones can only print a whole tab, not a frame inside one
      if (/iP(ad|hone|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)) { window.open(url, '_blank'); return; }
      drop(); say('Preparing the slides for printing…');
      const f = frame = document.createElement('iframe');
      f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.title = 'Print version';
      f.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;border:0;opacity:0;pointer-events:none;z-index:-1';
      f.src = url; document.body.appendChild(f);
      const late = setTimeout(() => { if (frame === f) say(`Printing did not start. <a href="${url}" target="_blank" style="color:#80b9ff">Open the print version</a>`, 20000); }, 30000);
      const hear = e => {
        if (e.source !== f.contentWindow || !e.data || !e.data.deckPrint) return;
        clearTimeout(late); say('');
        if (e.data.deckPrint === 'done') { window.removeEventListener('message', hear); window.focus(); setTimeout(() => { if (frame === f) drop(); }, 1500); }
      };
      window.addEventListener('message', hear);
    }
  }

  // ------------------------------------------------------------------ the hidden copy
  function copy(white) {
    window.__deckPresentLoaded = true;                       // no Present button here
    const stage = document.querySelector('deck-stage'); if (stage) stage.setAttribute('no-rail', '');
    const css = document.createElement('style');
    css.textContent = '[data-ink-ui]{display:none!important}' + (white ? 'html,body,deck-stage{background:#fff!important}deck-stage a{color:#0b57a4!important}' : '');
    document.head.appendChild(css);

    // every animation is over at once
    let moved = 0; const still = async (ms, most) => { const t = performance.now(); do await wait(50); while (performance.now() - Math.max(t, moved) < ms && performance.now() - t < most); };
    window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 0); window.cancelAnimationFrame = clearTimeout;
    const Q = CanvasRenderingContext2D.prototype, clear = Q.clearRect; Q.clearRect = function (...a) { if (this.canvas.closest && this.canvas.closest('section')) moved = performance.now(); return clear.apply(this, a); };
    const mm = window.matchMedia.bind(window);
    window.matchMedia = q => /prefers-reduced-motion/.test(q) ? { matches: /reduce/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q);
    // published ink arrives by fetch: wait for it
    const pending = [], fetch0 = window.fetch; if (fetch0) window.fetch = (...a) => { const p = fetch0.apply(window, a); pending.push(p.then(() => 0, () => 0)); return p; };
    const wait = ms => new Promise(r => setTimeout(r, ms)), cap = (p, ms) => Promise.race([p, wait(ms)]);

    if (white) watchCanvases();
    window.addEventListener('load', async () => {
      try {
        const deck = window.deckLogic, S = [...document.querySelectorAll('deck-stage > section')];
        await cap(document.fonts ? document.fonts.ready : 0, 4000);
        await cap(Promise.all(pending), 4000); await wait(50);
        for (const s of S) {
          deck.setBuild(s, +(s.dataset.builds || 0), false);
          s.querySelectorAll('[data-demo]').forEach(e => e._api && e._api.enter && e._api.enter());
        }
        await still(300, 5000);
        const runs = S.flatMap(s => [...s.querySelectorAll('[data-demo]')].map(e => {
          if (e.dataset.paperPress !== undefined) return e.dataset.paperPress.split(' ').filter(Boolean).map(k => s.querySelector(`[data-dm-${k}]`));
          const b = [...s.querySelectorAll('button:not([data-dm-pad])')].find(b => b.textContent.trim().startsWith('▶')); return b ? [b] : [];
        }));
        for (let i = 0; runs.some(r => r[i]); i++) { runs.forEach(r => { if (r[i]) { r[i]._pressed = !/^data-dm-[a-z]\d+$/m.test([...r[i].attributes].map(a => a.name).join('\n')); r[i].click(); } }); await still(400, 15000); }
        if (white) for (const s of S) paper(s);
        await wait(50);
      } catch (e) { console.error(e); }
      window.deckPrintReady = true;
      if (new URLSearchParams(location.search).has('hold')) return;
      const tell = v => { if (window.parent !== window) window.parent.postMessage({ deckPrint: v }, '*'); };
      window.addEventListener('afterprint', () => tell('done'));
      tell('ready'); window.print();
    });
  }

  // which areas of a canvas are pictures: pixels put there directly, or gradients
  function watchCanvases() {
    const Q = CanvasRenderingContext2D.prototype, { putImageData, drawImage, fillRect, clearRect, fillText, strokeText } = Q;
    const add = (c, x, y, w, h, solid) => {
      const m = c.getTransform(), r = [m.a * x + m.e, m.d * y + m.f, m.a * (x + w) + m.e, m.d * (y + h) + m.f].map(Math.round), P = c.canvas._pics = c.canvas._pics || []; r.push(solid);
      if (!P.some(p => p.every((v, i) => v === r[i]))) P.push(r);
    };
    const picture = im => { const d = im.data, n = d.length / 4, seen = new Set(); for (let k = 0; k < 400; k++) { const i = 4 * Math.floor(k * .6180339887 % 1 * n); if (d[i + 3] < 250) return false; seen.add(d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3); } return seen.size > 2; };
    Q.putImageData = function (im, ...a) { if (picture(im)) this.canvas._pic = true; return putImageData.call(this, im, ...a); };
    Q.drawImage = function (src, ...a) {
      if (src && src._pic) add(this, ...(a.length === 2 ? [a[0], a[1], src.width, src.height] : a.slice(-4)), 1);
      return drawImage.call(this, src, ...a);
    };
    Q.fillRect = function (x, y, w, h) { if (this.fillStyle instanceof CanvasGradient) add(this, x, y, w, h, 0); return fillRect.call(this, x, y, w, h); };
    Q.clearRect = function (x, y, w, h) { const m = this.getTransform(), c = this.canvas; if (x <= 0 && y <= 0 && w * m.a >= c.width - 2 && h * m.d >= c.height - 2) c._pics = []; return clearRect.call(this, x, y, w, h); };
    const words = c => { if (c._words === undefined) { const s = c.closest && c.closest('section'); c._words = !(s && s.querySelector('[data-paper-words]')); } return c._words; };
    Q.fillText = function (t, ...a) { return fillText.call(this, words(this.canvas) ? swap(String(t)) : t, ...a); };
    Q.strokeText = function (t, ...a) { return strokeText.call(this, words(this.canvas) ? swap(String(t)) : t, ...a); };
  }

  const WORDS = { white: 'black', White: 'Black', black: 'white', Black: 'White' };
  const swap = t => t.replace(/\b([Ww]hite|[Bb]lack)\b(?!\s*box)/g, w => WORDS[w]);

  // one slide in the colors for paper
  function paper(sec) {
    const words = !sec.querySelector('[data-paper-words]');
    for (const b of sec.querySelectorAll('button:not([data-dm-pad])')) if (b._pressed || b.getAttribute('aria-pressed') !== 'true' && !b.hasAttribute('data-paper-show') && !b.textContent.includes('●')) b.style.visibility = 'hidden';
    for (const e of sec.querySelectorAll('[data-paper="hide"]')) e.style.visibility = 'hidden';
    for (const e of [sec, ...sec.querySelectorAll('*')]) {
      if (e.closest('[data-paper="keep"]')) continue;
      const st = e.getAttribute('style'); if (st && /#|rgb|white|black/i.test(st)) e.setAttribute('style', convert(st));
      for (const a of ['fill', 'stroke', 'stop-color', 'color']) { const v = e.getAttribute(a); if (v && v !== 'none' && !v.startsWith('url')) e.setAttribute(a, convert(v)); }
      if (words) for (const t of e.childNodes) if (t.nodeType === 3 && /white|black/i.test(t.nodeValue)) t.nodeValue = swap(t.nodeValue);
    }
    for (const cv of sec.querySelectorAll('canvas')) if (cv.width && cv.height && !cv.closest('[data-paper="keep"]')) repaint(cv, ((sec.querySelector('[data-paper-keep]') || {}).dataset || {}).paperKeep || '');
  }

  function repaint(cv, keep) {
    const W = cv.width, H = cv.height, x = cv.getContext('2d'), im = x.getImageData(0, 0, W, H), d = im.data, s = W / (parseFloat(cv.style.width) || cv.clientWidth || W);
    const P = (cv._pics || []).concat(keep.split(';').filter(q => q.trim()).map(q => { const [a, b, w, h] = q.split(',').map(Number); return [a * s, b * s, (a + w) * s, (b + h) * s, 1]; }));
    for (let y = 0; y < H; y++) {
      const R = P.filter(r => y >= r[1] && y < r[3]);
      for (let c = 0, i = y * W * 4; c < W; c++, i += 4) {
        const a = d[i + 3]; if (!a) continue;
        if (R.length) {                                      // a picture that is a little transparent was made for the dark slide: keep the dark behind it
          let k = 0; for (const r of R) if (c >= r[0] && c < r[2]) k |= 1 + r[4];
          if (k) { if (k > 1 && a < 255) { for (let j = 0; j < 3; j++) d[i + j] = (d[i + j] * a + 4 * (255 - a)) / 255; d[i + 3] = 255; } continue; }
        }
        const v = table(d[i], d[i + 1], d[i + 2]); d[i] = v >> 16; d[i + 1] = v >> 8 & 255; d[i + 2] = v & 255;
      }
    }
    x.putImageData(im, 0, 0);
  }
  const LUT = new Int32Array(1 << 18).fill(-1);
  const table = (r, g, b) => { const k = r >> 2 << 12 | g >> 2 << 6 | b >> 2; let v = LUT[k]; if (v < 0) { const c = paperColor(...[r, g, b].map(u => (u >> 2) * 255 / 63)); v = LUT[k] = c[0] << 16 | c[1] << 8 | c[2]; } return v; };

  function convert(css) {
    return css.replace(/(?<!url\(["']?)#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|rgba?\(([^)]*)\)|\b(white|black)\b(?!-)/gi, (all, hex, rgb, name) => {
      let v, a = 1;
      if (name) v = name.toLowerCase() === 'white' ? [255, 255, 255] : [0, 0, 0];
      else if (hex) { if (hex.length < 5) hex = [...hex].map(c => c + c).join(''); v = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)); if (hex.length > 6) a = parseInt(hex.slice(6), 16) / 255; }
      else { const q = rgb.split(/[\s,/]+/).filter(Boolean).map(parseFloat); v = q.slice(0, 3); if (q.length > 3) a = q[3]; }
      const c = paperColor(...v); return a < 1 ? `rgba(${c},${a})` : `rgb(${c})`;
    });
  }

  // A color on the dark slide -> the color for white paper. Works in OKLCH: the hue stays, the lightness follows GRAY for
  // grays and HUED for colors, and the colors become stronger, as far as the screen can show them.
  function paperColor(r, g, b) {
    const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);
    const line = (P, x) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [a, c] = P[i - 1], [e, f] = P[i]; return c + (f - c) * (x - a) / (e - a); } return P[P.length - 1][1]; };
    const GRAY = [[0, 1], [.13, 1], [.2, .97], [.35, .87], [.46, .74], [.6, .58], [.7, .47], [.8, .39], [.9, .27], [1, .1]];
    const HUED = [[0, 1], [.13, 1], [.25, .94], [.5, .78], [.65, .56], [.77, .47], [.84, .5], [.88, .64], [1, .66]];
    r = lin(r); g = lin(g); b = lin(b);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    let C = Math.hypot(A, B), h = Math.atan2(B, A);
    const t = Math.min(1, Math.max(0, (C - .02) / .06)), w = t * t * (3 - 2 * t), L2 = line(GRAY, L) * (1 - w) + line(HUED, L) * w;
    C *= 1.4 + .9 * Math.max(0, Math.cos(h - .35)) ** 4;                                   // rose becomes red
    if (L > .85 && h < 1.7) h -= .13 * Math.max(0, Math.cos(h - 1.5)) ** 6;                // yellow becomes gold, not olive
    let v; for (let i = 0; i < 40; i++, C *= .95) {
      const a2 = C * Math.cos(h), b2 = C * Math.sin(h), l2 = (L2 + .3963377774 * a2 + .2158037573 * b2) ** 3, m2 = (L2 - .1055613458 * a2 - .0638541728 * b2) ** 3, s2 = (L2 - .0894841775 * a2 - 1.291485548 * b2) ** 3;
      v = [4.0767416621 * l2 - 3.3077115913 * m2 + .2309699292 * s2, -1.2684380046 * l2 + 2.6097574011 * m2 - .3413193965 * s2, -.0041960863 * l2 - .7034186147 * m2 + 1.707614701 * s2];
      if (v.every(q => q > -.002 && q < 1.002)) break;
    }
    return v.map(q => Math.round(gam(Math.min(1, Math.max(0, q)))));
  }
})();
