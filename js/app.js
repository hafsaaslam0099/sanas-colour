/* Sana's Colour â€” app engine */
(function () {
  'use strict';
  const W = SanaArt.W, H = SanaArt.H, N = W * H, TAU = Math.PI * 2;
  const scenes = SanaArt.scenes;
  const $ = s => document.querySelector(s);
  const frame = () => new Promise(r => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(go); setTimeout(go, 60); });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };

  /* ================= colours ================= */
  const PALETTES = [
    { name: 'Candy', c: ['#FF4F8B', '#FF85B3', '#FFC2D9', '#FF5E5E', '#FF9F45', '#FFC93C', '#FFE66D', '#B5E655', '#4CD7A0', '#2EC4B6', '#48BFE3', '#5E81F4', '#8E6CEF', '#C77DFF', '#F15BB5', '#9B5DE5', '#FF7AA2', '#FFD6A5'] },
    { name: 'Pastel', c: ['#FFD1DC', '#FFB7C5', '#FDE2E4', '#FAD2E1', '#E2ECE9', '#BEE1E6', '#CDDAFD', '#DFE7FD', '#C7CEEA', '#B5EAD7', '#E2F0CB', '#FFDAC1', '#FFF1C1', '#F6EAC2', '#D7C0F7', '#A0E7E5', '#FFC8DD', '#BDE0FE'] },
    { name: 'Sunset', c: ['#FF4E50', '#FC913A', '#F9D423', '#EDE574', '#FF7B54', '#FFB26B', '#FFD56F', '#E84A5F', '#FF847C', '#FECEA8', '#C06C84', '#6C5B7B', '#355C7D', '#F67280', '#F8B195', '#9E2A2B', '#FF6F91', '#FFC75F'] },
    { name: 'Ocean', c: ['#03045E', '#023E8A', '#0077B6', '#0096C7', '#00B4D8', '#48CAE4', '#90E0EF', '#ADE8F4', '#CAF0F8', '#06D6A0', '#1B9AAA', '#4ECDC4', '#2A9D8F', '#8AC6D1', '#5FA8D3', '#62B6CB', '#00F5D4', '#7BDFF2'] },
    { name: 'Garden', c: ['#1B4332', '#2D6A4F', '#40916C', '#52B788', '#74C69D', '#95D5B2', '#B7E4C7', '#80B918', '#AACC00', '#D4D700', '#606C38', '#283618', '#8AB17D', '#A7C957', '#6A994E', '#386641', '#CCFF99', '#E9F5DB'] },
    { name: 'Jewels', c: ['#7400B8', '#6930C3', '#5E60CE', '#5390D9', '#4EA8DE', '#56CFE1', '#64DFDF', '#72EFDD', '#80FFDB', '#B5179E', '#7209B7', '#560BAD', '#3A0CA3', '#F72585', '#E0115F', '#0F52BA', '#50C878', '#9966CC'] },
    { name: 'Neon', c: ['#FF0080', '#FF00FF', '#BF00FF', '#7F00FF', '#0040FF', '#00BFFF', '#00FFFF', '#00FF80', '#39FF14', '#CCFF00', '#FFFF00', '#FFBF00', '#FF8000', '#FF4000', '#FF0040', '#FF66CC', '#FE53BB', '#08F7FE'] },
    { name: 'Rainbow', c: ['#E81416', '#FFA500', '#FAEB36', '#79C314', '#487DE7', '#4B369D', '#70369D', '#FF6F61', '#FFD166', '#06D6A0', '#118AB2', '#073B4C', '#EF476F', '#FFC6FF', '#BDB2FF', '#A0C4FF', '#9BF6FF', '#CAFFBF'] },
    { name: 'Cosy', c: ['#6F4E37', '#8B5A2B', '#A0522D', '#C68642', '#D2A679', '#E6C9A8', '#F3E5AB', '#B5651D', '#7B3F00', '#CB997E', '#DDBEA9', '#FFE8D6', '#B7B7A4', '#A5A58D', '#6B705C', '#3F4238', '#E07A5F', '#F2CC8F'] },
    { name: 'Royal', c: ['#D4AF37', '#FFD700', '#E6BE8A', '#B76E79', '#C0C0C0', '#A8A9AD', '#CD7F32', '#B08D57', '#E5E4E2', '#DAA520', '#F4C430', '#E0BFB8', '#AA6C39', '#800020', '#4B0082', '#002366', '#9B111E', '#FAFAD2'] },
    { name: 'Snow & Night', c: ['#FFFFFF', '#F8F9FA', '#E9ECEF', '#DEE2E6', '#CED4DA', '#ADB5BD', '#6C757D', '#495057', '#343A40', '#212529', '#0B132B', '#1C2541', '#3A506B', '#5BC0BE', '#C9ADA7', '#F2E9E4', '#22223B', '#4A4E69'] }
  ];
  const FILLS = [
    ['solid', 'Solid'], ['gradient', 'Soft shade'], ['glow', 'Glow'], ['shine', 'Shiny'], ['glitter', 'Glitter'],
    ['rainbow', 'Rainbow'], ['dots', 'Dots'], ['stripes', 'Stripes'], ['hearts', 'Hearts'], ['stars', 'Stars']
  ];
  const BRUSHES = [['marker', 'Marker'], ['crayon', 'Crayon'], ['spray', 'Spray'], ['glitter', 'Glitter'], ['rainbow', 'Rainbow']];
  const LINE_COLORS = { black: '#15101d', plum: '#4b2a6b', cocoa: '#4a2e22' };
  const RAINBOW = ['#ff4d6d', '#ff9f1c', '#ffd23f', '#5ee35e', '#2ec5ff', '#6a6bff', '#c86bff'];

  function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgbHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase(); }
  function mix(a, b, t) { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); }
  const tint = (c, t) => mix(c, '#FFFFFF', t), shade = (c, t) => mix(c, '#000000', t);
  const lum = c => { const [r, g, b] = hexRgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const contrast = c => lum(c) > 0.72 ? shade(c, 0.22) : tint(c, 0.5);

  /* ================= storage ================= */
  const DB = (() => {
    let p = null;
    const open = () => p || (p = new Promise((res, rej) => {
      const r = indexedDB.open('sanas-colour', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('pages', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    }));
    const tx = (mode, fn) => Promise.race([tx0(mode, fn), new Promise((_, rej) => setTimeout(() => rej(new Error('db timeout')), 4000))]);
    const tx0 = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('pages', mode); const rq = fn(t.objectStore('pages')); t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); }); };
    return {
      get: id => tx('readonly', s => s.get(id)).catch(() => null),
      put: rec => tx('readwrite', s => s.put(rec)).catch(() => null),
      all: () => tx('readonly', s => s.getAll()).catch(() => [])
    };
  })();

  /* ================= state ================= */
  const S = {
    page: Math.min(scenes.length - 1, +(localStorage.getItem('sc_page') || 0)),
    tool: 'fill', prevTool: 'fill',
    color: localStorage.getItem('sc_color') || '#FF4F8B',
    fill: 'solid', brush: 'marker', size: 28,
    pal: +(localStorage.getItem('sc_pal') || 0),
    custom: JSON.parse(localStorage.getItem('sc_custom') || '[]'),
    line: localStorage.getItem('sc_line') || 'black'
  };
  let PD = null;               // current page data
  let session = { styles: new Set(), magic: false };
  let undoStack = [], redoStack = [], undoBytes = 0;
  const MAX_UNDO_BYTES = 90e6;
  const maskCache = new Map();
  let busy = false, anim = null, saveTimer = null, dirty = false;

  const cvFill = $('#cvFill'), cvLine = $('#cvLine'), cvFx = $('#cvFx');
  const fctx = cvFill.getContext('2d');
  const lctx = cvLine.getContext('2d');
  const xctx = cvFx.getContext('2d');
  const cvB = newCanvas(W, H), bctx = cvB.getContext('2d');
  const pageEl = $('#page'), board = $('#board'), bookEl = $('#book');

  /* ================= page loading & region detection ================= */
  let loadToken = 0;
  async function loadPage(i) {
    const tok = ++loadToken;
    finishAnim();
    $('#loader').classList.remove('hide');
    await frame(); await frame();
    const off = newCanvas(W, H), octx = off.getContext('2d', { willReadFrequently: true });
    SanaArt.render(octx, i, 1);
    const src = octx.getImageData(0, 0, W, H).data;
    const isLine = new Uint8Array(N), alpha = new Uint8Array(N);
    for (let p = 0, j = 0; p < N; p++, j += 4) { const v = src[j]; alpha[p] = 255 - v; if (v < 170) isLine[p] = 1; }
    // connected regions (4-neighbour flood)
    const lab = new Int32Array(N).fill(-1), stack = new Int32Array(N);
    let n = 0;
    for (let s = 0; s < N; s++) {
      if (isLine[s] || lab[s] !== -1) continue;
      let sp = 0; stack[sp++] = s; lab[s] = n;
      while (sp) {
        const p = stack[--sp], x = p % W;
        if (x > 0 && !isLine[p - 1] && lab[p - 1] === -1) { lab[p - 1] = n; stack[sp++] = p - 1; }
        if (x < W - 1 && !isLine[p + 1] && lab[p + 1] === -1) { lab[p + 1] = n; stack[sp++] = p + 1; }
        if (p >= W && !isLine[p - W] && lab[p - W] === -1) { lab[p - W] = n; stack[sp++] = p - W; }
        if (p < N - W && !isLine[p + W] && lab[p + W] === -1) { lab[p + W] = n; stack[sp++] = p + W; }
      }
      n++;
    }
    // grow regions under the lines so colour tucks neatly beneath them
    for (let pass = 0; pass < 2; pass++) {
      const prev = lab.slice();
      for (let p = 0; p < N; p++) {
        if (prev[p] >= 0) continue;
        const x = p % W; let v = -1;
        if (x > 0 && prev[p - 1] >= 0) v = prev[p - 1];
        else if (x < W - 1 && prev[p + 1] >= 0) v = prev[p + 1];
        else if (p >= W && prev[p - W] >= 0) v = prev[p - W];
        else if (p < N - W && prev[p + W] >= 0) v = prev[p + W];
        if (v >= 0) lab[p] = v;
      }
    }
    const x0 = new Int32Array(n).fill(W), y0 = new Int32Array(n).fill(H), x1 = new Int32Array(n).fill(-1), y1 = new Int32Array(n).fill(-1), area = new Int32Array(n);
    for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) {
      const L = lab[p]; if (L < 0) continue;
      if (x < x0[L]) x0[L] = x; if (x > x1[L]) x1[L] = x; if (y < y0[L]) y0[L] = y; y1[L] = y;
      if (!isLine[p]) area[L]++;
    }
    const dis = new Uint8Array(n);
    const outside = lab[3 * W + 3]; if (outside >= 0) dis[outside] = 1;
    if (tok !== loadToken) return;
    PD = { i, lab, isLine, alpha, n, x0, y0, x1, y1, area, dis };
    drawLines();
    fctx.globalCompositeOperation = 'source-over';
    fctx.fillStyle = '#fff'; fctx.fillRect(0, 0, W, H);
    const rec = await DB.get(scenes[i].id);
    if (tok !== loadToken) return;
    if (rec && rec.fill) { try { const bmp = await createImageBitmap(rec.fill); fctx.drawImage(bmp, 0, 0, W, H); } catch (e) { } }
    undoStack = []; redoStack = []; undoBytes = 0; maskCache.clear();
    session = { styles: new Set(rec && rec.styles || []), magic: !!(rec && rec.magic) };
    xctx.clearRect(0, 0, W, H);
    S.page = i; localStorage.setItem('sc_page', i);
    $('#pageName').textContent = scenes[i].title;
    $('#pageNo').textContent = `${i + 1} / ${scenes.length}`;
    $('#btnPrev').disabled = i === 0; $('#btnNext').disabled = i === scenes.length - 1;
    updateUndoUI(); updateProgress();
    $('#loader').classList.add('hide');
  }
  function drawLines() {
    if (!PD) return;
    const [r, g, b] = hexRgb(LINE_COLORS[S.line] || LINE_COLORS.black);
    const id = lctx.createImageData(W, H), d = id.data, a = PD.alpha;
    for (let p = 0, j = 0; p < N; p++, j += 4) { d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = a[p]; }
    lctx.putImageData(id, 0, 0);
  }
  function regionAt(x, y) {
    if (!PD) return -1;
    x = Math.round(x); y = Math.round(y);
    const ok = (xx, yy) => { if (xx < 0 || yy < 0 || xx >= W || yy >= H) return -1; const L = PD.lab[yy * W + xx]; return L >= 0 && !PD.dis[L] && !PD.isLine[yy * W + xx] ? L : -1; };
    let L = ok(x, y); if (L >= 0) return L;
    for (let r = 1; r <= 12; r++) for (let k = -r; k <= r; k++) {
      for (const [xx, yy] of [[x + k, y - r], [x + k, y + r], [x - r, y + k], [x + r, y + k]]) { L = ok(xx, yy); if (L >= 0) return L; }
    }
    return -1;
  }
  function maskFor(L) {
    if (maskCache.has(L)) { const m = maskCache.get(L); maskCache.delete(L); maskCache.set(L, m); return m; }
    const x0 = PD.x0[L], y0 = PD.y0[L], w = PD.x1[L] - x0 + 1, h = PD.y1[L] - y0 + 1;
    const c = newCanvas(w, h), cx = c.getContext('2d');
    const id = cx.createImageData(w, h), u = new Uint32Array(id.data.buffer), lab = PD.lab;
    for (let y = 0; y < h; y++) { const p = (y0 + y) * W + x0, q = y * w; for (let x = 0; x < w; x++) if (lab[p + x] === L) u[q + x] = 0xff000000; }
    cx.putImageData(id, 0, 0);
    const m = { c, x0, y0, w, h };
    maskCache.set(L, m);
    if (maskCache.size > 14) maskCache.delete(maskCache.keys().next().value);
    return m;
  }

  /* ================= fill styles ================= */
  function heartPath(c, x, y, s) { c.moveTo(x, y + s * 0.35); c.bezierCurveTo(x - s * 1.2, y - s * 0.4, x - s * 0.5, y - s * 1.2, x, y - s * 0.45); c.bezierCurveTo(x + s * 0.5, y - s * 1.2, x + s * 1.2, y - s * 0.4, x, y + s * 0.35); }
  function starPath(c, x, y, r, pts, inner) { for (let i = 0; i < pts * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pts, rr = i % 2 ? r * inner : r; i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
  function tile(kind, color) {
    const T = { dots: 36, stripes: 32, hearts: 48, stars: 54 }[kind];
    const t = newCanvas(T, T), k = t.getContext('2d');
    k.fillStyle = k.strokeStyle = contrast(color);
    k.beginPath();
    if (kind === 'dots') { k.arc(T / 4, T / 4, 5.5, 0, TAU); k.moveTo(T * 0.75 + 5.5, T * 0.75); k.arc(T * 0.75, T * 0.75, 5.5, 0, TAU); k.fill(); }
    else if (kind === 'stripes') { k.lineWidth = 9; for (const o of [-T, 0, T]) { k.moveTo(o, T); k.lineTo(o + T, 0); } k.stroke(); }
    else if (kind === 'hearts') { heartPath(k, T * 0.27, T * 0.32, 9); heartPath(k, T * 0.77, T * 0.82, 9); k.fill(); }
    else if (kind === 'stars') { starPath(k, T * 0.25, T * 0.27, 9, 5, 0.45); starPath(k, T * 0.75, T * 0.77, 7, 5, 0.45); k.fill(); }
    return t;
  }
  function sparkle(c, x, y, r) { c.beginPath(); starPath(c, x, y, r, 4, 0.28); c.fill(); }
  /* paints style into c over [0,bw]x[0,bh]; (bx,by) = absolute origin, (px,py) = tap point */
  function paintStyle(c, style, color, bx, by, bw, bh, px, py) {
    let g;
    switch (style) {
      case 'gradient':
        g = c.createLinearGradient(0, 0, 0, bh);
        g.addColorStop(0, tint(color, 0.5)); g.addColorStop(0.5, color); g.addColorStop(1, shade(color, 0.28));
        c.fillStyle = g; break;
      case 'glow': {
        const r = Math.max(bw, bh) * 0.85;
        g = c.createRadialGradient(px - bx, py - by, 0, px - bx, py - by, r);
        g.addColorStop(0, tint(color, 0.75)); g.addColorStop(0.45, color); g.addColorStop(1, shade(color, 0.3));
        c.fillStyle = g; break;
      }
      case 'shine':
        g = c.createLinearGradient(0, 0, bw, bh);
        g.addColorStop(0, shade(color, 0.35)); g.addColorStop(0.3, tint(color, 0.6)); g.addColorStop(0.45, color);
        g.addColorStop(0.62, tint(color, 0.75)); g.addColorStop(0.8, color); g.addColorStop(1, shade(color, 0.35));
        c.fillStyle = g; break;
      case 'rainbow':
        g = c.createLinearGradient(0, 0, Math.max(bw, 60), 0);
        RAINBOW.forEach((col, i) => g.addColorStop(i / (RAINBOW.length - 1), col));
        c.fillStyle = g; break;
      default: c.fillStyle = color;
    }
    c.fillRect(0, 0, bw, bh);
    if (['dots', 'stripes', 'hearts', 'stars'].includes(style)) {
      const pat = c.createPattern(tile(style, color), 'repeat');
      if (pat.setTransform && window.DOMMatrix) pat.setTransform(new DOMMatrix([1, 0, 0, 1, -bx, -by]));
      c.fillStyle = pat; c.fillRect(0, 0, bw, bh);
    }
    if (style === 'glitter') {
      const n = Math.min(12000, (bw * bh / 110) | 0), cols = [tint(color, 0.6), shade(color, 0.3), '#FFFFFF', '#FFF3B0'];
      for (let i = 0; i < n; i++) { c.globalAlpha = 0.45 + Math.random() * 0.55; c.fillStyle = cols[(Math.random() * 4) | 0]; const s = 0.8 + Math.random() * 1.8; c.fillRect(Math.random() * bw, Math.random() * bh, s, s); }
      c.globalAlpha = 1; c.fillStyle = '#FFFFFF';
      for (let i = 0; i < n / 35; i++) sparkle(c, Math.random() * bw, Math.random() * bh, 3 + Math.random() * 6);
    }
  }

  /* ================= undo ================= */
  function pushUndo(x, y, w, h) {
    const data = fctx.getImageData(x, y, w, h);
    undoStack.push({ x, y, data }); undoBytes += data.data.length;
    while (undoBytes > MAX_UNDO_BYTES && undoStack.length > 1) undoBytes -= undoStack.shift().data.data.length;
    redoStack = []; updateUndoUI();
  }
  function popUndoRestore() { const e = undoStack.pop(); if (!e) return; undoBytes -= e.data.data.length; fctx.putImageData(e.data, e.x, e.y); updateUndoUI(); }
  function undo() {
    finishAnim(); const e = undoStack.pop();
    if (!e) { Sound.tap(); return; }
    undoBytes -= e.data.data.length;
    redoStack.push({ x: e.x, y: e.y, data: fctx.getImageData(e.x, e.y, e.data.width, e.data.height) });
    fctx.putImageData(e.data, e.x, e.y); Sound.undo(); changed(); updateUndoUI();
  }
  function redo() {
    finishAnim(); const e = redoStack.pop();
    if (!e) { Sound.tap(); return; }
    const before = fctx.getImageData(e.x, e.y, e.data.width, e.data.height);
    undoStack.push({ x: e.x, y: e.y, data: before }); undoBytes += before.data.length;
    fctx.putImageData(e.data, e.x, e.y); Sound.redo(); changed(); updateUndoUI();
  }
  function updateUndoUI() { $('#btnUndo').disabled = !undoStack.length; $('#btnRedo').disabled = !redoStack.length; }

  /* ================= fill with a ripple ================= */
  function fillRegion(L, color, style, px, py) {
    finishAnim();
    const m = maskFor(L);
    pushUndo(m.x0, m.y0, m.w, m.h);
    const sc = newCanvas(m.w, m.h), c = sc.getContext('2d');
    paintStyle(c, style, color, m.x0, m.y0, m.w, m.h, px, py);
    c.globalCompositeOperation = 'destination-in'; c.drawImage(m.c, 0, 0);
    ripple(sc, m.x0, m.y0, px, py);
  }
  function ripple(sc, ox, oy, px, py) {
    const maxR = Math.max(Math.hypot(ox - px, oy - py), Math.hypot(ox + sc.width - px, oy - py), Math.hypot(ox - px, oy + sc.height - py), Math.hypot(ox + sc.width - px, oy + sc.height - py)) + 4;
    const dur = Math.min(520, 160 + maxR * 0.45), t0 = performance.now();
    anim = { sc, ox, oy, raf: 0 };
    const step = now => {
      if (!anim || anim.sc !== sc) return;
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
      fctx.save(); fctx.beginPath(); fctx.arc(px, py, Math.max(2, maxR * e), 0, TAU); fctx.clip();
      fctx.drawImage(sc, ox, oy); fctx.restore();
      if (t < 1) anim.raf = requestAnimationFrame(step); else { anim = null; changed(); }
    };
    anim.raf = requestAnimationFrame(step);
  }
  function finishAnim() {
    if (!anim) return;
    cancelAnimationFrame(anim.raf); fctx.drawImage(anim.sc, anim.ox, anim.oy); anim = null; changed();
  }

  /* ================= brush inside the lines ================= */
  let stroke = null;
  function strokeStart(x, y) {
    const L = regionAt(x, y); if (L < 0) return false;
    finishAnim();
    const m = maskFor(L);
    pushUndo(m.x0, m.y0, m.w, m.h);
    stroke = { L, m, erase: S.tool === 'eraser', dist: 0, x, y };
    strokeSeg(x, y, x, y);
    if (stroke.erase) Sound.erase(); else Sound.brush();
    return true;
  }
  function drawBrush(c, x0, y0, x1, y1) {
    const sz = S.size, col = stroke.erase ? '#FFFFFF' : S.color, type = stroke.erase ? 'marker' : S.brush;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (type === 'marker' || type === 'rainbow' || type === 'glitter') {
      c.lineWidth = sz; c.strokeStyle = type === 'rainbow' ? `hsl(${(stroke.dist * 0.45) % 360},95%,60%)` : col;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 + 0.01, y1); c.stroke();
      if (type === 'glitter') {
        const n = Math.max(2, dist * sz / 50), cols = ['#FFFFFF', '#FFF3B0', tint(col, 0.6)];
        for (let i = 0; i < n; i++) {
          const t = Math.random(), a = Math.random() * TAU, r = Math.sqrt(Math.random()) * sz / 2;
          c.fillStyle = cols[(Math.random() * 3) | 0];
          if (Math.random() < 0.12) sparkle(c, x0 + (x1 - x0) * t + Math.cos(a) * r, y0 + (y1 - y0) * t + Math.sin(a) * r, 2 + Math.random() * 4);
          else c.fillRect(x0 + (x1 - x0) * t + Math.cos(a) * r, y0 + (y1 - y0) * t + Math.sin(a) * r, 1.6, 1.6);
        }
      }
    } else if (type === 'crayon') {
      const steps = Math.max(1, Math.ceil(dist / 2)), dark = shade(col, 0.18);
      for (let s = 0; s <= steps; s++) {
        const x = x0 + (x1 - x0) * s / steps, y = y0 + (y1 - y0) * s / steps;
        for (let k = 0; k < sz * 0.9; k++) {
          const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * sz / 2;
          c.globalAlpha = 0.3 + Math.random() * 0.45; c.fillStyle = Math.random() < 0.2 ? dark : col;
          c.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 2.4, 2.4);
        }
      }
      c.globalAlpha = 1;
    } else if (type === 'spray') {
      const steps = Math.max(1, Math.ceil(dist / 3));
      c.fillStyle = col;
      for (let s = 0; s <= steps; s++) {
        const x = x0 + (x1 - x0) * s / steps, y = y0 + (y1 - y0) * s / steps;
        for (let k = 0; k < sz * 1.3; k++) {
          const a = Math.random() * TAU, r = Math.random() * Math.random() * sz * 0.75;
          c.globalAlpha = 0.18 + Math.random() * 0.3;
          c.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.8, 1.8);
        }
      }
      c.globalAlpha = 1;
    }
    stroke.dist += dist;
  }
  function strokeSeg(x0, y0, x1, y1) {
    if (!stroke) return;
    const m = stroke.m, r = S.size * 0.8 + 6;
    const sx = Math.max(m.x0, Math.floor(Math.min(x0, x1) - r)), sy = Math.max(m.y0, Math.floor(Math.min(y0, y1) - r));
    const ex = Math.min(m.x0 + m.w, Math.ceil(Math.max(x0, x1) + r)), ey = Math.min(m.y0 + m.h, Math.ceil(Math.max(y0, y1) + r));
    const w = ex - sx, h = ey - sy;
    stroke.x = x1; stroke.y = y1;
    if (w <= 0 || h <= 0) return;
    bctx.globalCompositeOperation = 'source-over';
    bctx.clearRect(sx, sy, w, h);
    bctx.save(); bctx.beginPath(); bctx.rect(sx, sy, w, h); bctx.clip();
    drawBrush(bctx, x0, y0, x1, y1);
    bctx.restore();
    bctx.globalCompositeOperation = 'destination-in';
    bctx.drawImage(m.c, sx - m.x0, sy - m.y0, w, h, sx, sy, w, h);
    bctx.globalCompositeOperation = 'source-over';
    fctx.drawImage(cvB, sx, sy, w, h, sx, sy, w, h);
  }
  function strokeEnd() { if (!stroke) return; if (!stroke.erase) session.styles.add('brush-' + S.brush); stroke = null; changed(); }
  function strokeCancel() { if (!stroke) return; stroke = null; popUndoRestore(); }

  /* ================= actions ================= */
  function tapAt(x, y) {
    if (S.tool === 'picker') {
      const d = fctx.getImageData(Math.round(x), Math.round(y), 1, 1).data;
      setColor(rgbHex(d[0], d[1], d[2])); Sound.pick(); toast('Colour picked! ðŸ’§'); setTool(S.prevTool === 'picker' ? 'fill' : S.prevTool);
      return;
    }
    const L = regionAt(x, y);
    if (L < 0) { Sound.tap(); return; }
    if (S.tool === 'eraser') { fillRegion(L, '#FFFFFF', 'solid', x, y); Sound.erase(); return; }
    fillRegion(L, S.color, S.fill, x, y);
    if (S.fill !== 'solid') session.styles.add(S.fill);
    Sound.fill();
  }
  function emptyRegions() {
    const d = fctx.getImageData(0, 0, W, H).data, white = new Int32Array(PD.n), lab = PD.lab, isLine = PD.isLine;
    for (let p = 0, j = 0; p < N; p++, j += 4) { if (isLine[p]) continue; const L = lab[p]; if (L >= 0 && d[j] > 250 && d[j + 1] > 250 && d[j + 2] > 250) white[L]++; }
    const out = [];
    for (let L = 0; L < PD.n; L++) if (!PD.dis[L] && PD.area[L] >= 25 && white[L] > PD.area[L] * 0.85) out.push(L);
    return { list: out, data: d };
  }
  function magic() {
    if (!PD || busy) return;
    finishAnim();
    const { list } = emptyRegions();
    if (!list.length) { toast('Everything is already coloured! âœ¨'); Sound.hint(); return; }
    pushUndo(0, 0, W, H);
    const pal = PALETTES[S.pal].c, pick = new Map();
    list.forEach(L => pick.set(L, hexRgb(pal[(Math.random() * pal.length) | 0])));
    const img = fctx.getImageData(0, 0, W, H), d = img.data, lab = PD.lab;
    for (let p = 0, j = 0; p < N; p++, j += 4) { const c = pick.get(lab[p]); if (c) { d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255; } }
    const sc = newCanvas(W, H); sc.getContext('2d').putImageData(img, 0, 0);
    ripple(sc, 0, 0, W / 2, H / 2);
    session.magic = true;
    Sound.magic(); toast(`Magic! ${list.length} spaces coloured âœ¨`);
  }
  function hint() {
    if (!PD) return;
    const { list } = emptyRegions();
    Sound.hint();
    if (!list.length) { toast('No missed spots â€” wonderful! ðŸŒŸ'); return; }
    const set = new Uint8Array(PD.n); list.forEach(L => set[L] = 1);
    const id = xctx.createImageData(W, H), d = id.data, lab = PD.lab, isLine = PD.isLine;
    for (let p = 0, j = 0; p < N; p++, j += 4) { const L = lab[p]; if (L >= 0 && set[L] && !isLine[p]) { d[j] = 255; d[j + 1] = 80; d[j + 2] = 170; d[j + 3] = 150; } }
    xctx.putImageData(id, 0, 0);
    cvFx.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }, { opacity: 0 }], { duration: 2600, easing: 'ease-in-out' }).onfinish = () => xctx.clearRect(0, 0, W, H);
    toast(`${list.length} empty spot${list.length > 1 ? 's' : ''} left to colour ðŸ”`);
  }
  function clearPage() {
    if (!confirm('Start this page over? (You can still undo)')) return;
    finishAnim(); pushUndo(0, 0, W, H);
    fctx.fillStyle = '#fff'; fctx.fillRect(0, 0, W, H);
    session = { styles: new Set(), magic: false };
    Sound.erase(); changed();
  }

  /* ================= saving & stats ================= */
  function changed() { dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 1200); }
  async function saveNow() {
    clearTimeout(saveTimer);
    if (!PD || !dirty) return;
    dirty = false;
    const i = PD.i, id = scenes[i].id;
    const st = stats();
    const blob = await new Promise(r => cvFill.toBlob(r, 'image/png'));
    const rec = (await DB.get(id)) || { id, stars: 0 };
    rec.fill = blob; rec.progress = st.pct; rec.styles = [...session.styles]; rec.magic = session.magic; rec.t = Date.now();
    await DB.put(rec);
    if (PD && PD.i === i) setProgress(st.pct);
  }
  function stats() {
    const d = fctx.getImageData(0, 0, W, H).data, lab = PD.lab, isLine = PD.isLine, dis = PD.dis;
    let total = 0, col = 0; const hues = new Int32Array(26);
    for (let p = 0; p < N; p += 3) {
      if (isLine[p]) continue; const L = lab[p]; if (L < 0 || dis[L]) continue;
      total++;
      const j = p * 4, r = d[j], g = d[j + 1], b = d[j + 2];
      if (r > 248 && g > 248 && b > 248) continue;
      col++;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn;
      if (dl < 28) { hues[24 + (mx > 128 ? 1 : 0)]++; continue; }
      let h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4;
      hues[((h * 4 + 24) % 24) | 0]++;
    }
    let colors = 0; for (const v of hues) if (v > col * 0.006 && v > 30) colors++;
    return { pct: total ? col / total : 0, colors };
  }
  function updateProgress() { setProgress(stats().pct); }
  function setProgress(p) {
    $('#progBar').style.strokeDashoffset = (94.2 * (1 - p)).toFixed(1);
    $('#progTxt').textContent = Math.round(p * 100) + '%';
  }

  /* ================= images / export ================= */
  function composeCurrent(w) {
    const h = Math.round(w * H / W), c = newCanvas(w, h), x = c.getContext('2d');
    x.drawImage(cvFill, 0, 0, w, h); x.drawImage(cvLine, 0, 0, w, h); return c;
  }
  const lineThumbs = {};
  function lineThumb(i, w) {
    const k = i + '_' + w; if (lineThumbs[k]) return lineThumbs[k];
    const c = newCanvas(w, Math.round(w * H / W)); SanaArt.render(c.getContext('2d'), i, w / W); return (lineThumbs[k] = c);
  }
  async function pageImage(i, w, rec) {
    if (PD && PD.i === i) return composeCurrent(w);
    const c = newCanvas(w, Math.round(w * H / W)), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    if (rec && rec.fill) { try { x.drawImage(await createImageBitmap(rec.fill), 0, 0, c.width, c.height); } catch (e) { } }
    x.globalCompositeOperation = 'multiply'; x.drawImage(lineThumb(i, w), 0, 0);
    return c;
  }
  async function exportBlob() { finishAnim(); const c = composeCurrent(W); return new Promise(r => c.toBlob(r, 'image/png')); }
  const fileName = () => `sanas-colour-${scenes[S.page].id}.png`;
  async function blobToBase64(b) { return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(b); }); }
  async function nativeShare(blob) {
    const cap = window.Capacitor;
    if (!cap || !cap.isNativePlatform || !cap.isNativePlatform() || !cap.Plugins || !cap.Plugins.Filesystem) return false;
    const r = await cap.Plugins.Filesystem.writeFile({ path: fileName(), data: await blobToBase64(blob), directory: 'CACHE' });
    if (cap.Plugins.Share) await cap.Plugins.Share.share({ title: "Sana's Colour", text: 'Look what I coloured! ðŸŽ¨', files: [r.uri], url: r.uri, dialogTitle: 'Save or share your picture' });
    return true;
  }
  async function savePicture() {
    const blob = await exportBlob();
    try { if (await nativeShare(blob)) return; } catch (e) { }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Picture saved! ðŸ–¼ï¸'); Sound.redo();
  }
  async function sharePicture() {
    const blob = await exportBlob();
    try { if (await nativeShare(blob)) return; } catch (e) { }
    const file = new File([blob], fileName(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "Sana's Colour", text: 'Look what I coloured! ðŸŽ¨' }); return; } catch (e) { return; } }
    savePicture();
  }

  /* ================= zoom & gestures ================= */
  const Z = { s: 1, x: 0, y: 0 };
  function applyZoom() { board.style.transform = `translate(${Z.x}px,${Z.y}px) scale(${Z.s})`; const ch = $('#zoomChip'); ch.hidden = Z.s < 1.05; ch.textContent = Z.s.toFixed(1) + 'Ã— âŸ²'; }
  function clampZoom() { const pw = pageEl.clientWidth, ph = pageEl.clientHeight; Z.s = Math.min(8, Math.max(1, Z.s)); Z.x = Math.min(0, Math.max(pw - pw * Z.s, Z.x)); Z.y = Math.min(0, Math.max(ph - ph * Z.s, Z.y)); }
  function resetZoom() { Z.s = 1; Z.x = 0; Z.y = 0; applyZoom(); }
  function toCanvas(cx, cy) { const r = cvFill.getBoundingClientRect(); return [(cx - r.left) / r.width * W, (cy - r.top) / r.height * H]; }
  const ptrs = new Map(); let G = null;
  const pinchInfo = () => { const p = [...ptrs.values()]; return { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1, m: [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] }; };
  pageEl.addEventListener('pointerdown', e => {
    if (busy || !PD) return;
    Sound.unlock();
    try { pageEl.setPointerCapture(e.pointerId); } catch (_) { }
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 1) {
      G = { type: 'pending', sx: e.clientX, sy: e.clientY, moved: false };
      if (S.tool === 'brush' || S.tool === 'eraser') { const [x, y] = toCanvas(e.clientX, e.clientY); if (strokeStart(x, y)) G.type = 'stroke'; }
    } else if (ptrs.size === 2) {
      if (G && G.type === 'stroke') strokeCancel();
      const pi = pinchInfo();
      G = { type: 'pinch', d0: pi.d, m0: pi.m, s0: Z.s, x0: Z.x, y0: Z.y };
    }
  });
  pageEl.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId) || !G) return;
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    const moved = Math.hypot(e.clientX - G.sx, e.clientY - G.sy) > 9;
    if (G.type === 'pinch') {
      if (ptrs.size < 2) return;
      const pi = pinchInfo(), r = pageEl.getBoundingClientRect();
      const cx = (G.m0[0] - r.left - G.x0) / G.s0, cy = (G.m0[1] - r.top - G.y0) / G.s0;
      Z.s = Math.min(8, Math.max(1, G.s0 * pi.d / G.d0));
      Z.x = pi.m[0] - r.left - cx * Z.s; Z.y = pi.m[1] - r.top - cy * Z.s;
      clampZoom(); applyZoom();
    } else if (G.type === 'stroke') {
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) { const [x, y] = toCanvas(ev.clientX, ev.clientY); strokeSeg(stroke.x, stroke.y, x, y); }
      if (moved) G.moved = true;
    } else if (G.type === 'pending') {
      if (moved) { G.moved = true; if (Z.s > 1.01) { G.type = 'pan'; G.zx = Z.x; G.zy = Z.y; } }
    } else if (G.type === 'pan') {
      Z.x = G.zx + (e.clientX - G.sx); Z.y = G.zy + (e.clientY - G.sy); clampZoom(); applyZoom();
    }
  });
  const endPtr = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (!G) return;
    if (G.type === 'pinch') { if (!ptrs.size) G = null; return; }
    if (e.type === 'pointercancel') { if (G.type === 'stroke') strokeEnd(); G = null; return; }
    if (G.type === 'pending' && !G.moved) { const [x, y] = toCanvas(e.clientX, e.clientY); tapAt(x, y); }
    else if (G.type === 'stroke') {
      if (!G.moved && S.tool === 'eraser') { const L = stroke.L; strokeCancel(); const [x, y] = toCanvas(e.clientX, e.clientY); fillRegion(L, '#FFFFFF', 'solid', x, y); }
      else strokeEnd();
    }
    G = null;
  };
  pageEl.addEventListener('pointerup', endPtr);
  pageEl.addEventListener('pointercancel', endPtr);
  pageEl.addEventListener('wheel', e => {
    e.preventDefault();
    const r = pageEl.getBoundingClientRect(), cx = (e.clientX - r.left - Z.x) / Z.s, cy = (e.clientY - r.top - Z.y) / Z.s;
    Z.s = Math.min(8, Math.max(1, Z.s * Math.exp(-e.deltaY * 0.0015)));
    Z.x = e.clientX - r.left - cx * Z.s; Z.y = e.clientY - r.top - cy * Z.s; clampZoom(); applyZoom();
  }, { passive: false });
  $('#zoomChip').onclick = () => { resetZoom(); Sound.tap(); };

  /* ================= layout ================= */
  function layout() {
    const st = $('#stage'), cs = getComputedStyle(st);
    const aw = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 22;
    const ah = st.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 26;
    const w = Math.max(120, Math.min(aw, ah * W / H));
    bookEl.style.width = w + 'px'; bookEl.style.height = (w * H / W) + 'px';
    resetZoom();
  }
  window.addEventListener('resize', () => requestAnimationFrame(layout));

  /* ================= book: page flips ================= */
  async function goTo(i, dir) {
    if (busy || i < 0 || i >= scenes.length || (PD && i === PD.i)) return;
    busy = true;
    try {
      finishAnim(); await saveNow(); resetZoom(); Sound.flip();
      dir = dir || (PD && i < PD.i ? -1 : 1);
      const fl = document.createElement('div'); fl.className = 'flipper';
      fl.innerHTML = '<div class="face front"><div class="shade"></div></div><div class="face back"></div>';
      const front = fl.querySelector('.front');
      if (dir > 0) {
        front.prepend(composeCurrent(540));
        fl.style.transform = 'rotateY(0deg)'; bookEl.appendChild(fl);
        await loadPage(i);
        await frame();
        fl.style.transition = 'transform .85s cubic-bezier(.45,.05,.25,1)'; fl.classList.add('go');
        fl.style.transform = 'rotateY(-178deg)';
        await wait(870);
      } else {
        const rec = await DB.get(scenes[i].id);
        front.prepend(await pageImage(i, 540, rec));
        fl.style.transform = 'rotateY(-178deg)'; fl.classList.add('go'); bookEl.appendChild(fl);
        fl.getBoundingClientRect(); await frame();
        fl.style.transition = 'transform .85s cubic-bezier(.45,.05,.25,1)'; fl.classList.remove('go');
        fl.style.transform = 'rotateY(0deg)';
        await wait(870);
        await loadPage(i);
      }
      fl.remove();
    } finally { busy = false; }
  }
  $('#btnPrev').onclick = () => PD && goTo(PD.i - 1, -1);
  $('#btnNext').onclick = () => PD && goTo(PD.i + 1, 1);

  /* ================= UI: tools, palettes ================= */
  function setTool(t) {
    if (t !== S.tool) S.prevTool = S.tool;
    S.tool = t;
    document.querySelectorAll('.tool[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === t));
    $('#optFill').hidden = !(t === 'fill');
    $('#optBrush').hidden = !(t === 'brush' || t === 'eraser');
    $('#brushTypes').style.visibility = t === 'eraser' ? 'hidden' : 'visible';
    pageEl.style.cursor = t === 'picker' ? 'copy' : 'crosshair';
  }
  document.querySelectorAll('.tool[data-tool]').forEach(b => b.onclick = () => {
    setTool(b.dataset.tool); Sound.tap();
    if (b.dataset.tool === 'eraser') toast('Tap a space to clean it, or rub to erase ðŸ§½');
    if (b.dataset.tool === 'picker') toast('Tap your picture to pick a colour ðŸ’§');
  });
  $('#btnUndo').onclick = undo; $('#btnRedo').onclick = redo;
  $('#btnMagic').onclick = magic; $('#btnHint').onclick = hint;

  function setColor(hex, fromSwatch) {
    S.color = hex.toUpperCase(); localStorage.setItem('sc_color', S.color);
    document.documentElement.style.setProperty('--cur', S.color);
    $('#customColor').value = S.color.toLowerCase().slice(0, 7);
    document.querySelectorAll('.sw').forEach(s => s.classList.toggle('active', s.dataset.c === S.color));
    if (!fromSwatch) renderShades(S.color);
    else document.querySelectorAll('.shade-strip button').forEach(b => b.classList.toggle('active', b.dataset.c === S.color));
    renderPreviews();
  }
  function renderTabs() {
    const tabs = $('#palTabs'); tabs.innerHTML = '';
    const all = PALETTES.concat(S.custom.length ? [{ name: 'My colours', c: S.custom }] : []);
    all.forEach((p, i) => {
      const b = document.createElement('button'); b.className = 'pal-tab' + (i === S.pal ? ' active' : '');
      b.innerHTML = `<b>${p.c.slice(0, 3).map(c => `<em style="background:${c}"></em>`).join('')}</b>${p.name}`;
      b.onclick = () => { S.pal = i; localStorage.setItem('sc_pal', i); renderTabs(); renderSwatches(); Sound.tap(); };
      tabs.appendChild(b);
    });
  }
  function currentPalette() { return S.pal < PALETTES.length ? PALETTES[S.pal].c : S.custom; }
  function renderSwatches() {
    const box = $('#swatches'); box.innerHTML = '';
    currentPalette().forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'sw' + (c.toUpperCase() === S.color ? ' active' : '');
      b.style.background = c; b.dataset.c = c.toUpperCase(); b.setAttribute('aria-label', c);
      b.onclick = () => { setColor(c, false); Sound.color(i); };
      box.appendChild(b);
    });
  }
  function renderShades(base) {
    const tones = [tint(base, 0.78), tint(base, 0.58), tint(base, 0.38), tint(base, 0.18), base.toUpperCase(), shade(base, 0.15), shade(base, 0.3), shade(base, 0.45), shade(base, 0.6)];
    const box = $('#shades'); box.innerHTML = '';
    tones.forEach((c, i) => {
      const b = document.createElement('button'); b.style.background = c; b.dataset.c = c; b.className = c === S.color ? 'active' : '';
      b.setAttribute('aria-label', 'shade');
      b.onclick = () => { setColor(c, true); Sound.color(i); };
      box.appendChild(b);
    });
  }
  function renderOpts() {
    const of = $('#optFill'); of.innerHTML = '';
    FILLS.forEach(([id, name]) => {
      const b = document.createElement('button'); b.className = 'chip' + (S.fill === id ? ' active' : ''); b.dataset.id = id;
      b.innerHTML = `<i></i>${name}`;
      b.onclick = () => { S.fill = id; of.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c.dataset.id === id)); Sound.tap(); };
      of.appendChild(b);
    });
    const bt = $('#brushTypes'); bt.innerHTML = '';
    BRUSHES.forEach(([id, name]) => {
      const b = document.createElement('button'); b.className = 'chip' + (S.brush === id ? ' active' : ''); b.dataset.id = id;
      b.innerHTML = `<i></i>${name}`;
      b.onclick = () => { S.brush = id; bt.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c.dataset.id === id)); Sound.tap(); };
      bt.appendChild(b);
    });
    renderPreviews();
  }
  function renderPreviews() {
    document.querySelectorAll('#optFill .chip').forEach(ch => {
      const c = newCanvas(48, 48), x = c.getContext('2d');
      paintStyle(x, ch.dataset.id, S.color, 0, 0, 48, 48, 16, 14);
      ch.querySelector('i').style.backgroundImage = `url(${c.toDataURL()})`;
    });
    document.querySelectorAll('#brushTypes .chip').forEach(ch => {
      const c = newCanvas(48, 48), x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, 48, 48);
      const saved = { size: S.size, brush: S.brush }; S.size = 12; S.brush = ch.dataset.id;
      stroke = stroke || null; const tmp = stroke; stroke = { erase: false, dist: 0 };
      const pts = [[8, 34], [16, 18], [26, 30], [34, 14], [42, 26]];
      for (let k = 1; k < pts.length; k++) drawBrush(x, pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1]);
      stroke = tmp; S.size = saved.size; S.brush = saved.brush;
      ch.querySelector('i').style.backgroundImage = `url(${c.toDataURL()})`;
    });
  }
  const sizeIn = $('#size');
  sizeIn.oninput = () => { S.size = +sizeIn.value; $('#sizeDot').style.setProperty('--d', Math.max(4, S.size * 0.3) + 'px'); };
  sizeIn.oninput();
  $('#customColor').addEventListener('input', e => setColor(e.target.value));
  $('#customColor').addEventListener('change', e => {
    const c = e.target.value.toUpperCase();
    S.custom = [c].concat(S.custom.filter(x => x !== c)).slice(0, 24);
    localStorage.setItem('sc_custom', JSON.stringify(S.custom));
    renderTabs(); if (S.pal >= PALETTES.length) renderSwatches(); Sound.pick();
  });

  /* ================= menu ================= */
  const menu = $('#menuPop');
  function syncMenu() { $('#talkLbl').textContent = 'Talking judge: ' + (Sound.talk ? 'on' : 'off'); $('#lineLbl').textContent = 'Line colour: ' + S.line; $('#btnSound').classList.toggle('off', !Sound.on); }
  $('#btnMenu').onclick = e => { e.stopPropagation(); menu.hidden = !menu.hidden; syncMenu(); Sound.tap(); };
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && e.target !== $('#btnMenu')) menu.hidden = true; });
  menu.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const act = b.dataset.act; Sound.tap();
    if (act !== 'talk' && act !== 'lines') menu.hidden = true;
    if (act === 'save') savePicture();
    else if (act === 'share') sharePicture();
    else if (act === 'talk') Sound.talk = !Sound.talk;
    else if (act === 'lines') { const ks = Object.keys(LINE_COLORS); S.line = ks[(ks.indexOf(S.line) + 1) % ks.length]; localStorage.setItem('sc_line', S.line); drawLines(); }
    else if (act === 'zoomreset') resetZoom();
    else if (act === 'fullscreen') { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (_) { } }
    else if (act === 'clear') clearPage();
    syncMenu();
  };
  $('#btnSound').onclick = () => { Sound.on = !Sound.on; syncMenu(); Sound.tap(); toast(Sound.on ? 'Cute sounds on ðŸ”Š' : 'Sounds off ðŸ”‡'); };

  /* ================= contents (table of contents) ================= */
  async function openContents() {
    finishAnim(); await saveNow();
    const modal = $('#contents'), toc = $('#toc');
    modal.hidden = false; toc.innerHTML = '';
    const recs = {}; (await DB.all()).forEach(r => recs[r.id] = r);
    let starsTotal = 0, done = 0;
    const cards = scenes.map((s, i) => {
      const r = recs[s.id] || {}; starsTotal += r.stars || 0; if ((r.progress || 0) > 0.95) done++;
      const card = document.createElement('button'); card.className = 'card' + (PD && PD.i === i ? ' here' : '');
      const stars = r.stars ? 'â˜…'.repeat(r.stars) + `<span class="off">${'â˜…'.repeat(5 - r.stars)}</span>` : '<span class="off">â˜…â˜…â˜…â˜…â˜…</span>';
      card.innerHTML = `<span class="num">${i + 1}</span>${r.progress ? `<span class="pct">${Math.round(r.progress * 100)}%</span>` : ''}<div class="thumb"></div><div class="ct">${s.title}</div><div class="cs">${stars}</div>`;
      card.onclick = () => { Sound.tap(); modal.hidden = true; if (!PD || PD.i !== i) goTo(i); };
      toc.appendChild(card);
      return { card, i, r };
    });
    $('#bookStats').textContent = `${starsTotal} â˜… collected Â· ${done} of ${scenes.length} pages finished`;
    for (const c of cards) { if (modal.hidden) break; await frame(); c.card.querySelector('.thumb').replaceWith(await pageImage(c.i, 240, c.r)); }
  }
  $('#btnContents').onclick = () => { Sound.flip(); openContents(); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { b.closest('.modal').hidden = true; Sound.tap(); });
  $('#contents').addEventListener('click', e => { if (e.target.id === 'contents') e.target.hidden = true; });

  /* ================= the judge & rating ================= */
  function judgeSVG(mood) {
    const ink = '#4a3560';
    const eyes = {
      wow: `<path d="${starD(78, 118, 13)}" fill="#ffc93c" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/><path d="${starD(122, 118, 13)}" fill="#ffc93c" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>`,
      happy: `<path d="M66 122 Q78 104 90 122M110 122 Q122 104 134 122" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`,
      smile: `<circle cx="78" cy="118" r="9" fill="${ink}"/><circle cx="122" cy="118" r="9" fill="${ink}"/><circle cx="81" cy="114" r="3.4" fill="#fff"/><circle cx="125" cy="114" r="3.4" fill="#fff"/>`,
      curious: `<circle cx="78" cy="118" r="10" fill="${ink}"/><circle cx="122" cy="118" r="10" fill="${ink}"/><circle cx="82" cy="113" r="4" fill="#fff"/><circle cx="126" cy="113" r="4" fill="#fff"/>`
    }[mood];
    const mouth = {
      wow: `<path d="M86 141 Q100 166 114 141Z" fill="#ff6b8b" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>`,
      happy: `<path d="M86 142 Q93 152 100 143 Q107 152 114 142" fill="none" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>`,
      smile: `<path d="M89 144 Q100 154 111 144" fill="none" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>`,
      curious: `<ellipse cx="100" cy="148" rx="6" ry="7" fill="#ff6b8b" stroke="${ink}" stroke-width="3.5"/>`
    }[mood];
    return `<svg viewBox="0 0 200 210"><g class="bob">
      <g fill="#fff" stroke="${ink}" stroke-width="5"><ellipse cx="70" cy="52" rx="20" ry="46" transform="rotate(-14 70 52)"/><ellipse cx="130" cy="52" rx="20" ry="46" transform="rotate(14 130 52)"/></g>
      <ellipse cx="70" cy="58" rx="9" ry="30" transform="rotate(-14 70 58)" fill="#ffb3d1"/><ellipse cx="130" cy="58" rx="9" ry="30" transform="rotate(14 130 58)" fill="#ffb3d1"/>
      <ellipse cx="100" cy="186" rx="50" ry="22" fill="#fff" stroke="${ink}" stroke-width="5"/>
      <circle cx="100" cy="122" r="62" fill="#fff" stroke="${ink}" stroke-width="5"/>
      <path d="M48 90 Q56 50 104 55 Q152 60 150 88 Q118 76 48 90Z" fill="#a46cff" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="104" cy="50" r="7" fill="#a46cff" stroke="${ink}" stroke-width="4"/>
      <ellipse cx="60" cy="138" rx="12" ry="7.5" fill="#ffb3d1"/><ellipse cx="140" cy="138" rx="12" ry="7.5" fill="#ffb3d1"/>
      ${eyes}<ellipse cx="100" cy="133" rx="6" ry="4" fill="#ff8fb1"/>${mouth}
      <g transform="rotate(28 160 168)"><rect x="155" y="112" width="10" height="58" rx="4" fill="#ffcf6b" stroke="${ink}" stroke-width="4"/><path d="M152 115 Q160 84 168 115Z" fill="${S.color}" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/></g>
      <circle cx="157" cy="170" r="14" fill="#fff" stroke="${ink}" stroke-width="5"/>
      <circle cx="42" cy="172" r="14" fill="#fff" stroke="${ink}" stroke-width="5"/>
    </g></svg>`;
  }
  function starD(cx, cy, r) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; }
  const pickOne = a => a[(Math.random() * a.length) | 0];
  const LINES = {
    0: ['Ooh, a fresh new page! Colour a little more and show me again!', 'Hmm, I see lots of white. Let\'s add some colours together!'],
    1: ['A lovely start! Keep going, I can\'t wait to see more colours!', 'Nice beginning! Fill a few more spaces and it will sparkle!'],
    2: ['Pretty! Add some more colours and it will look magical!', 'You\'re doing great! A few more spaces to go!'],
    3: ['Wow, this looks really lovely! Your colours are so pretty!', 'Beautiful work! I love the colours you picked!'],
    4: ['Amazing! This is so colourful and dreamy!', 'Wonderful! You\'re a real colouring star!'],
    5: ['WOW! A true masterpiece! This belongs in a royal palace!', 'Absolutely magical! You are the queen of colours!', 'Perfect! I\'m so proud of you, this is gorgeous!']
  };
  let typeTimer = null;
  async function openRating() {
    if (!PD) return;
    finishAnim(); dirty = true; await saveNow();
    const st = stats(), styles = session.styles.size;
    const score = st.pct * 0.62 + Math.min(st.colors, 10) / 10 * 0.24 + Math.min(styles, 3) / 3 * 0.14;
    let stars = score >= 0.86 ? 5 : score >= 0.68 ? 4 : score >= 0.48 ? 3 : score >= 0.25 ? 2 : 1;
    if (st.pct < 0.04) stars = 0;
    if (st.pct < 0.6) stars = Math.min(stars, 3);
    const mood = stars >= 5 ? 'wow' : stars >= 3 ? 'happy' : stars >= 1 ? 'smile' : 'curious';
    let badge = ['Getting started ðŸŒ±', 'Little Artist ðŸ–ï¸', 'Colour Explorer ðŸŽ¨', 'Bright Painter ðŸŒ¸', 'Colouring Star â­', 'Masterpiece ðŸ‘‘'][stars];
    if (stars >= 4 && st.colors >= 10) badge = 'Rainbow Master ðŸŒˆ';
    if (stars >= 4 && (session.styles.has('glitter') || session.styles.has('brush-glitter'))) badge = 'Sparkle Queen âœ¨';
    if (st.pct >= 0.995 && stars >= 4) badge = 'Perfect Finish ðŸ’¯';
    let msg = pickOne(LINES[stars]);
    if (session.magic && stars >= 3) msg += ' A little magic helped too! âœ¨';
    const id = scenes[PD.i].id, rec = (await DB.get(id)) || { id };
    rec.stars = Math.max(rec.stars || 0, stars); await DB.put(rec);

    $('#judge').innerHTML = judgeSVG(mood);
    const starBox = $('#stars'); starBox.innerHTML = '';
    for (let i = 0; i < 5; i++) starBox.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24" class="${i < stars ? 'on' : ''}" style="animation-delay:${0.35 + i * 0.16}s"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2L7 14.2 2 9.3l6.9-1z"/></svg>`);
    $('#badge').textContent = badge;
    $('#artPreview').src = composeCurrent(460).toDataURL('image/jpeg', 0.85);
    $('#statRow').innerHTML = `<div class="stat"><b>${Math.round(st.pct * 100)}%</b>coloured</div><div class="stat"><b>${st.colors}</b>colour families</div><div class="stat"><b>${styles}</b>special effects</div>`;
    $('#rtNext').hidden = PD.i >= scenes.length - 1;
    $('#rating').hidden = false;
    const bub = $('#bubble'); bub.textContent = ''; clearInterval(typeTimer);
    let k = 0; typeTimer = setInterval(() => { bub.textContent = msg.slice(0, ++k); if (k >= msg.length) clearInterval(typeTimer); }, 28);
    Sound.babble(6);
    setTimeout(() => Sound.cheer(stars), 450);
    setTimeout(() => Sound.speak(msg), 1300);
    if (stars >= 3) confetti(stars * 40);
  }
  $('#btnDone').onclick = openRating;
  $('#rtKeep').onclick = () => { $('#rating').hidden = true; Sound.tap(); if (window.speechSynthesis) speechSynthesis.cancel(); };
  $('#rtSave').onclick = savePicture;
  $('#rtNext').onclick = () => { $('#rating').hidden = true; if (window.speechSynthesis) speechSynthesis.cancel(); goTo(PD.i + 1, 1); };

  function confetti(n) {
    const c = $('#confetti'), x = c.getContext('2d');
    c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio;
    const cols = ['#ff5fa2', '#ffc93c', '#8b5cf6', '#39c6f0', '#5ee35e', '#ff9f1c', '#ffffff'];
    const ps = Array.from({ length: n }, () => ({ x: c.width / 2 + (Math.random() - 0.5) * c.width * 0.3, y: c.height * 0.35, vx: (Math.random() - 0.5) * 22, vy: -Math.random() * 22 - 6, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 0.4, s: (5 + Math.random() * 7) * devicePixelRatio, c: cols[(Math.random() * cols.length) | 0], k: Math.random() < 0.3 }));
    const t0 = performance.now();
    const step = now => {
      x.clearRect(0, 0, c.width, c.height);
      for (const p of ps) {
        p.vy += 0.55; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c;
        if (p.k) { x.beginPath(); starPath(x, 0, 0, p.s, 5, 0.45); x.fill(); } else x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        x.restore();
      }
      if (now - t0 < 3200) requestAnimationFrame(step); else x.clearRect(0, 0, c.width, c.height);
    };
    requestAnimationFrame(step);
  }

  /* ================= toast ================= */
  let toastT = null;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; t.style.animation = 'none'; t.offsetHeight; t.style.animation = ''; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2200); }

  /* ================= keyboard ================= */
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    else if (e.key === 'ArrowRight' && PD) goTo(PD.i + 1, 1);
    else if (e.key === 'ArrowLeft' && PD) goTo(PD.i - 1, -1);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
  window.addEventListener('pagehide', () => saveNow());

  /* ================= cover ================= */
  function drawCover() {
    const c = $('#coverArt'), x = c.getContext('2d', { willReadFrequently: true });
    SanaArt.render(x, 0, c.width / W);
    const id = x.getImageData(0, 0, c.width, c.height), d = id.data;
    for (let j = 0; j < d.length; j += 4) { const a = 255 - d[j]; d[j] = 255; d[j + 1] = 217; d[j + 2] = 142; d[j + 3] = a; }
    x.putImageData(id, 0, 0);
  }
  $('#btnOpen').onclick = async () => {
    Sound.unlock(); Sound.flip();
    $('#coverFront').classList.add('open');
    await wait(950);
    $('#cover').hidden = true;
    if (!localStorage.getItem('sc_seen')) { localStorage.setItem('sc_seen', '1'); openContents(); setTimeout(() => toast('Pick a page, then tap any space to colour it âœ¨'), 600); }
    else toast('Welcome back! Pinch to zoom in on tiny spaces ðŸ”');
  };

  /* ================= boot ================= */
  async function boot() {
    const q0 = new URLSearchParams(location.search);
    if (q0.has('page')) S.page = Math.max(0, Math.min(scenes.length - 1, +q0.get('page')));
    renderTabs(); renderSwatches(); renderOpts(); setColor(S.color); setTool('fill'); syncMenu();
    $('#app').hidden = false;
    layout();
    drawCover();
    await loadPage(S.page);
    const q = new URLSearchParams(location.search);
    if (q.has('probe')) {
      const out = q.get('probe').split(';').map(s => { const [x, y] = s.split(',').map(Number); const L = regionAt(x, y); return `${x},${y}:L=${L},area=${L >= 0 ? PD.area[L] : '-'},dis=${L >= 0 ? PD.dis[L] : '-'},bbox=${L >= 0 ? [PD.x0[L], PD.y0[L], PD.x1[L], PD.y1[L]].join('/') : '-'}`; });
      document.body.setAttribute('data-probe', out.join(' | ') + ' | regions=' + PD.n);
    }
    if (q.has('skipcover')) { localStorage.setItem('sc_seen', '1'); $('#btnOpen').click(); }
    if (q.has('demo')) {
      await wait(1200);
      S.fill = q.get('demo') || 'solid'; magic(); await wait(800); finishAnim();
      const fl = ['glitter', 'hearts', 'stripes', 'glow', 'rainbow', 'dots', 'shine', 'stars'];
      [[100, 120], [540, 1300], [180, 700], [900, 190], [540, 420], [960, 1100], [540, 600], [880, 1420]].forEach((p, k) => { S.fill = fl[k]; setColor(PALETTES[0].c[k * 2]); tapAt(p[0], p[1]); finishAnim(); });
      S.tool = 'brush'; S.brush = 'crayon'; strokeStart(540, 700); for (let k = 0; k < 20; k++) strokeSeg(stroke.x, stroke.y, 540 + k * 10, 700 + Math.sin(k) * 20); strokeEnd();
      if (q.has('rate')) openRating();
      if (q.has('toc')) openContents();
    }
  }
  boot();
  window.SanaApp = { goTo, openRating, openContents, tapAt, magic, get PD() { return PD; }, S };

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
  }
})();
