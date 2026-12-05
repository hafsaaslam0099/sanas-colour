/* Sana's Colour — line-art library.
   Every page is generated from vector paths: closed shapes are filled white and
   outlined in black (painter's order), so every area is a sealed colouring region. */
(function () {
  'use strict';
  const W = 1080, H = 1440, PI = Math.PI, TAU = PI * 2;
  const f = n => Math.round(n * 10) / 10;
  const cos = Math.cos, sin = Math.sin;

  function rng(seed) {
    let s = (seed * 2654435761) >>> 0 || 7;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  /* ---------- tiny path helpers (return SVG path strings) ---------- */
  const R = (x, y, w, h) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
  const P = pts => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z';
  const PL = pts => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L');
  const E = (cx, cy, rx, ry) => `M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)}Z`;
  const C = (cx, cy, r) => E(cx, cy, r, r);
  const ARCH = (x, y, w, h) => { const r = w / 2; return `M${f(x)} ${f(y + h)}V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h)}Z`; };
  const GOTH = (x, y, w, h) => { const s = y + w * 0.62; return `M${f(x)} ${f(y + h)}V${f(s)}Q${f(x)} ${f(y + w * 0.15)} ${f(x + w / 2)} ${f(y)}Q${f(x + w)} ${f(y + w * 0.15)} ${f(x + w)} ${f(s)}V${f(y + h)}Z`; };
  const RR = (x, y, w, h, r) => `M${f(x + r)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + h - r)}Q${f(x + w)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)}H${f(x + r)}Q${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - r)}V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Z`;

  function smooth(pts, closed) {
    const n = pts.length;
    const g = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    let d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    }
    return closed ? d + 'Z' : d;
  }
  const toBottom = d => d + `L${W + 60} ${H + 60}L-60 ${H + 60}Z`;

  function bez(p0, p1, p2, p3, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
                u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
    }
    return out;
  }
  function ribbon(pts, wf) {
    const L = [], Rr = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l, w = (typeof wf === 'function' ? wf(i / (n - 1)) : wf) / 2;
      L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
      Rr.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    return P(L.concat(Rr.reverse()));
  }
  function petal(cx, cy, a, len, wid, off, bend) {
    off = off || 0; bend = bend || 0;
    const dx = cos(a), dy = sin(a), px = -dy, py = dx;
    const sx = cx + dx * off, sy = cy + dy * off;
    const tx = sx + dx * len + px * bend, ty = sy + dy * len + py * bend;
    const q = (k, s) => [sx + dx * len * k + px * (wid * s + bend * k * k), sy + dy * len * k + py * (wid * s + bend * k * k)];
    const a1 = q(0.2, 1), a2 = q(0.85, 0.9), b2 = q(0.85, -0.9), b1 = q(0.2, -1);
    return `M${f(sx)} ${f(sy)}C${f(a1[0])} ${f(a1[1])} ${f(a2[0])} ${f(a2[1])} ${f(tx)} ${f(ty)}C${f(b2[0])} ${f(b2[1])} ${f(b1[0])} ${f(b1[1])} ${f(sx)} ${f(sy)}Z`;
  }
  function starPts(cx, cy, r1, r2, n, rot) {
    rot = rot === undefined ? -PI / 2 : rot;
    const pts = [];
    for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * PI / n; pts.push([cx + cos(a) * r, cy + sin(a) * r]); }
    return pts;
  }
  const STAR = (cx, cy, r1, r2, n, rot) => P(starPts(cx, cy, r1, r2, n || 5, rot));
  function bumpy(cx, cy, rx, ry, n, amp, rot, rand) {
    rot = rot || 0;
    const pts = [];
    for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, j = rand ? 1 + (rand() - 0.5) * 0.12 : 1; pts.push([cx + cos(a) * rx * j, cy + sin(a) * ry * j]); }
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const p = pts[(i + 1) % n], am = rot + (i + 0.5) / n * TAU, k = 1 + amp * 2 * (rand ? 0.75 + rand() * 0.5 : 1);
      d += `Q${f(cx + cos(am) * rx * k)} ${f(cy + sin(am) * ry * k)} ${f(p[0])} ${f(p[1])}`;
    }
    return d + 'Z';
  }
  function cloudPath(cx, cy, w, n, rand) {
    const rx = w / 2, ry = w * 0.2, pts = [];
    for (let i = 0; i <= n; i++) {
      const j = (i === 0 || i === n) ? 0 : (rand ? (rand() - 0.5) * 0.35 : 0);
      const a = PI + (i + j) / n * PI;
      pts.push([cx + cos(a) * rx, cy + sin(a) * ry]);
    }
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[i + 1], r = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
      d += `A${f(r)} ${f(r)} 0 0 1 ${f(q[0])} ${f(q[1])}`;
    }
    d += `Q${f(cx)} ${f(cy + ry * 0.55)} ${f(pts[0][0])} ${f(pts[0][1])}Z`;
    return d;
  }
  function waveLine(x0, x1, y, amp, len) {
    let d = `M${f(x0)} ${f(y)}Q${f(x0 + len / 4)} ${f(y - amp)} ${f(x0 + len / 2)} ${f(y)}`;
    for (let x = x0 + len; x <= x1 + len; x += len / 2) d += `T${f(x)} ${f(y)}`;
    return d;
  }
  function scallopRow(x0, x1, y, r) {
    let d = `M${f(x0)} ${f(y)}`;
    for (let x = x0; x < x1; x += 2 * r) d += `a${f(r)} ${f(r)} 0 0 0 ${f(2 * r)} 0`;
    return d;
  }

  /* ---------- the Art builder ---------- */
  class Art {
    constructor(seed) { this.ops = []; this.w = 3.2; this.r = rng(seed || 1); }
    S(d, w) { this.ops.push({ d, f: 1, w: w || this.w }); return this; }
    L(d, w) { this.ops.push({ d, f: 0, w: w || this.w }); return this; }
    clip(d, fn) { const g = { clip: d, ops: [] }; this.ops.push(g); const prev = this.ops; this.ops = g.ops; fn(); this.ops = prev; return this; }
    rn(a, b) { return a + (b - a) * this.r(); }
  }

  /* ================= components ================= */
  function bricks(A, x, y, w, h, dens, bw, bh) {
    dens = dens === undefined ? 0.3 : dens; bw = bw || 34; bh = bh || 17;
    A.clip(R(x, y, w, h), () => {
      let row = 0;
      for (let yy = y + 8; yy < y + h - bh * 0.5; yy += bh, row++) {
        const off = row % 2 ? bw / 2 : 0;
        for (let xx = x - off; xx < x + w; xx += bw) if (A.r() < dens) A.S(RR(xx + 2.5, yy + 2.5, bw - 5, bh - 5, 3), 2);
      }
    });
  }
  function archWindow(A, x, y, w, h, gothic) {
    const shape = gothic ? GOTH : ARCH;
    A.S(shape(x - 6, y - 6, w + 12, h + 12), 2.8);
    A.S(shape(x, y, w, h), 2.6);
    A.clip(shape(x, y, w, h), () => {
      A.L(`M${f(x + w / 2)} ${f(y - 6)}V${f(y + h + 6)}`, 2.2);
      A.L(`M${f(x - 6)} ${f(y + h * 0.58)}H${f(x + w + 6)}`, 2.2);
    });
    A.S(R(x - 10, y + h + 4, w + 20, 9), 2.4);
  }
  function roseWindow(A, cx, cy, r) {
    A.S(C(cx, cy, r + 7), 2.8);
    A.S(C(cx, cy, r), 2.4);
    for (let i = 0; i < 8; i++) A.S(petal(cx, cy, i / 8 * TAU, r * 0.92, r * 0.36, r * 0.05), 2);
    A.S(C(cx, cy, r * 0.25), 2.2);
  }
  function flag(A, x, y, len, d) {
    d = d || 1; const y0 = y - len;
    A.L(`M${f(x)} ${f(y)}V${f(y0 - 4)}`, 3);
    A.S(`M${f(x)} ${f(y0)}Q${f(x + 20 * d)} ${f(y0 - 10)} ${f(x + 40 * d)} ${f(y0)}Q${f(x + 56 * d)} ${f(y0 + 8)} ${f(x + 74 * d)} ${f(y0 + 9)}Q${f(x + 56 * d)} ${f(y0 + 17)} ${f(x + 40 * d)} ${f(y0 + 24)}Q${f(x + 20 * d)} ${f(y0 + 20)} ${f(x)} ${f(y0 + 28)}Z`, 2.6);
    A.S(C(x, y0 - 6, 5), 2.2);
  }
  function battlements(A, x, top, w) {
    const bx = x - 10, bw = w + 20;
    const m = Math.max(2, Math.round(bw / 30)), seg = bw / (2 * m - 1);
    for (let i = 0; i < m; i++) A.S(R(bx + i * 2 * seg, top - 16 - 24, seg, 26), 2.8);
    A.S(R(bx, top - 16, bw, 18), 2.8);
    A.clip(R(bx, top - 16, bw, 18), () => { for (let xx = bx + 14; xx < bx + bw; xx += 28) A.L(`M${f(xx)} ${top - 20}v24`, 2); });
  }
  function coneRoof(A, x, top, w, rh, opts) {
    opts = opts || {};
    const ov = w * 0.17, cx = x + w / 2, by = top - 10;
    A.S(R(x - ov * 0.55, top - 14, w + ov * 1.1, 16), 2.8);
    const d = `M${f(x - ov)} ${f(by)}Q${f(cx - w * 0.22)} ${f(by - rh * 0.3)} ${f(cx)} ${f(by - rh)}Q${f(cx + w * 0.22)} ${f(by - rh * 0.3)} ${f(x + w + ov)} ${f(by)}Z`;
    A.S(d);
    const sr = Math.max(8, w * 0.07);
    A.clip(d, () => {
      let k = 0;
      for (let y = by - sr * 1.2; y > by - rh + sr; y -= sr * 1.7, k++) A.L(scallopRow(x - ov - 40 - (k % 2) * sr, x + w + ov + 40, y, sr), 2);
    });
    if (opts.flag !== false) flag(A, cx, by - rh, 60, opts.dir || 1);
    else A.S(C(cx, by - rh - 7, 7), 2.4);
  }
  function onionDome(A, cx, base, w, h, spire) {
    const x = cx - w / 2;
    const d = `M${f(x)} ${f(base)}C${f(x - w * 0.28)} ${f(base - h * 0.38)} ${f(cx - w * 0.12)} ${f(base - h * 0.62)} ${f(cx)} ${f(base - h)}C${f(cx + w * 0.12)} ${f(base - h * 0.62)} ${f(x + w + w * 0.28)} ${f(base - h * 0.38)} ${f(x + w)} ${f(base)}Z`;
    A.S(d);
    A.clip(d, () => {
      for (let k = -2; k <= 2; k++) A.L(`M${f(cx)} ${f(base - h)}Q${f(cx + k * w * 0.32)} ${f(base - h * 0.4)} ${f(cx + k * w * 0.22)} ${f(base + 4)}`, 2);
      A.L(`M${f(x - 40)} ${f(base - h * 0.2)}Q${f(cx)} ${f(base - h * 0.1)} ${f(x + w + 40)} ${f(base - h * 0.2)}`, 2);
    });
    A.S(R(x - 8, base - 2, w + 16, 12), 2.6);
    if (spire !== false) {
      A.L(`M${f(cx)} ${f(base - h)}v${-40}`, 3);
      A.S(C(cx, base - h - 14, 6), 2.2);
      A.S(STAR(cx, base - h - 60, 16, 5, 4), 2.2);
    }
  }
  function tower(A, o) {
    const x = o.x, base = o.base, w = o.w, h = o.h, top = base - h, cx = x + w / 2;
    A.S(R(x, top, w, h));
    if (o.bricks !== false) bricks(A, x, top, w, h, o.bd === undefined ? 0.28 : o.bd);
    const nw = o.win === undefined ? Math.max(1, Math.floor(h / 170)) : o.win;
    const ww = Math.min(w * 0.36, 44), wh = ww * 1.75;
    for (let i = 0; i < nw; i++) {
      const wy = top + 40 + (h - 80) * (i + 0.5) / nw - wh / 2;
      if (wy + wh > base - 24) continue;
      if (o.rose && i === 0) roseWindow(A, cx, wy + wh / 2, ww * 0.75); else archWindow(A, cx - ww / 2, wy, ww, wh, o.gothic);
    }
    const roof = o.roof || 'cone';
    if (roof === 'cone') coneRoof(A, x, top, w, o.rh || w * 1.5, { flag: o.flag, dir: o.dir });
    else if (roof === 'battle') battlements(A, x, top, w);
    else if (roof === 'onion') { A.S(R(x - 6, top - 22, w + 12, 24), 2.8); onionDome(A, cx, top - 22, w * 0.95, o.rh || w * 1.2); }
    else if (roof === 'spire') {
      A.S(R(x - 8, top - 14, w + 16, 16), 2.8);
      const d = P([[x - 4, top - 12], [cx, top - 12 - (o.rh || w * 2.4)], [x + w + 4, top - 12]]);
      A.S(d);
      A.clip(d, () => { for (let k = 1; k < 4; k++) A.L(`M${f(cx)} ${f(top - 12 - (o.rh || w * 2.4))}L${f(x - 4 + (w + 8) * k / 4)} ${f(top)}`, 2); });
      if (o.flag !== false) flag(A, cx, top - 12 - (o.rh || w * 2.4), 50, o.dir || 1);
    }
  }
  function wall(A, x, base, w, h, gate) {
    A.S(R(x, base - h, w, h));
    bricks(A, x, base - h, w, h, 0.35);
    battlements(A, x, base - h, w);
  }
  function gate(A, cx, base, w, h) {
    A.S(ARCH(cx - w / 2 - 16, base - h - 16, w + 32, h + 16));
    A.clip(ARCH(cx - w / 2 - 16, base - h - 16, w + 32, h + 16), () => {
      for (let i = 0; i < 9; i++) { const a = PI + i / 8 * PI; A.L(`M${f(cx + cos(a) * w / 2)} ${f(base - h + w / 2 + sin(a) * w / 2)}L${f(cx + cos(a) * (w / 2 + 30))} ${f(base - h + w / 2 + sin(a) * (w / 2 + 30))}`, 2.2); }
    });
    A.S(ARCH(cx - w / 2, base - h, w, h));
    A.clip(ARCH(cx - w / 2, base - h, w, h), () => {
      for (let xx = cx - w / 2 + w / 5; xx < cx + w / 2; xx += w / 5) A.L(`M${f(xx)} ${base - h}V${base}`, 2.2);
      for (let yy = base - h + 30; yy < base; yy += 32) A.L(`M${f(cx - w)} ${f(yy)}H${f(cx + w)}`, 2.2);
    });
  }

  function sun(A, cx, cy, r, n) {
    n = n || 12;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, a1 = a - PI / n * 0.5, a2 = a + PI / n * 0.5, L = i % 2 ? r * 1.42 : r * 1.72;
      A.S(P([[cx + cos(a1) * r * 0.92, cy + sin(a1) * r * 0.92], [cx + cos(a) * L, cy + sin(a) * L], [cx + cos(a2) * r * 0.92, cy + sin(a2) * r * 0.92]]), 2.6);
    }
    A.S(C(cx, cy, r)); A.S(C(cx, cy, r * 0.7), 2.4);
  }
  function moon(A, cx, cy, r) {
    A.S(`M${f(cx)} ${f(cy - r)}A${f(r)} ${f(r)} 0 1 0 ${f(cx)} ${f(cy + r)}A${f(r * 0.72)} ${f(r)} 0 0 1 ${f(cx)} ${f(cy - r)}Z`);
    A.S(C(cx - r * 0.55, cy - r * 0.2, r * 0.1), 2); A.S(C(cx - r * 0.45, cy + r * 0.35, r * 0.07), 2);
  }
  const cloud = (A, cx, cy, w, n) => A.S(cloudPath(cx, cy, w, n || 5, A.r), 3);
  const bird = (A, x, y, s) => { s = s || 1; A.L(`M${f(x - 16 * s)} ${f(y - 6 * s)}Q${f(x - 8 * s)} ${f(y - 12 * s)} ${f(x)} ${f(y)}Q${f(x + 8 * s)} ${f(y - 12 * s)} ${f(x + 16 * s)} ${f(y - 6 * s)}`, 2.6); };
  const sparkle = (A, cx, cy, r) => A.S(STAR(cx, cy, r, r * 0.3, 4), 2.2);
  const twinkle = (A, cx, cy, r) => A.S(STAR(cx, cy, r, r * 0.45, 5), 2.2);

  function rainbow(A, cx, cy, R0, band, n) {
    for (let i = 0; i < n; i++) {
      const ro = R0 - i * band, ri = ro - band;
      A.S(`M${f(cx - ro)} ${f(cy)}A${f(ro)} ${f(ro)} 0 0 1 ${f(cx + ro)} ${f(cy)}L${f(cx + ri)} ${f(cy)}A${f(ri)} ${f(ri)} 0 0 0 ${f(cx - ri)} ${f(cy)}Z`, 2.8);
    }
  }
  const hill = (A, pts, w) => A.S(toBottom(smooth(pts)), w);
  function mountain(A, cx, base, w, h, snow) {
    const pts = [[cx - w / 2, base], [cx - w * 0.28, base - h * 0.45], [cx - w * 0.12, base - h * 0.78], [cx, base - h], [cx + w * 0.15, base - h * 0.72], [cx + w * 0.3, base - h * 0.5], [cx + w / 2, base]];
    const d = P(pts);
    A.S(d);
    A.clip(d, () => {
      A.L(PL([[cx, base - h], [cx + w * 0.04, base - h * 0.7], [cx - w * 0.03, base - h * 0.45], [cx + w * 0.05, base + 10]]), 2.4);
      if (snow) {
        const t = 0.36, sy = base - h + h * t;
        A.L(PL([[cx - w * 0.3, sy + 8], [cx - w * 0.12, sy - 14], [cx - w * 0.06, sy + 18], [cx + w * 0.02, sy - 6], [cx + w * 0.09, sy + 22], [cx + w * 0.18, sy - 8], [cx + w * 0.32, sy + 12]]), 2.8);
      }
    });
  }

  function roundTree(A, x, base, s) {
    const th = s * 1.15;
    A.S(ribbon(bez([x, base], [x - s * 0.06, base - th * 0.4], [x + s * 0.06, base - th * 0.7], [x, base - th - s * 0.3], 14), t => s * 0.34 * (1 - t * 0.5) + (t < 0.1 ? (0.1 - t) * s * 1.6 : 0)));
    const cy = base - th - s * 0.55;
    A.S(bumpy(x - s * 0.52, cy + s * 0.18, s * 0.6, s * 0.52, 8, 0.12, 0.3, A.r), 3);
    A.S(bumpy(x + s * 0.52, cy + s * 0.18, s * 0.6, s * 0.52, 8, 0.12, 0.1, A.r), 3);
    A.S(bumpy(x, cy - s * 0.28, s * 0.74, s * 0.62, 10, 0.12, 0, A.r), 3);
    for (let i = 0; i < 6; i++) { const a = A.rn(0, TAU), rr = A.rn(0.1, 0.6); A.S(C(x + cos(a) * s * rr, cy - s * 0.15 + sin(a) * s * rr * 0.7, s * 0.075), 2); }
    A.L(`M${f(x - s * 0.6)} ${f(cy + s * 0.05)}q${f(s * 0.12)} ${f(-s * 0.2)} ${f(s * 0.3)} ${f(-s * 0.12)}`, 2.2);
    A.L(`M${f(x + s * 0.25)} ${f(cy - s * 0.55)}q${f(s * 0.15)} ${f(-s * 0.1)} ${f(s * 0.3)} ${f(s * 0.05)}`, 2.2);
  }
  function pine(A, x, base, h, w, snow) {
    A.S(R(x - w * 0.07, base - h * 0.16, w * 0.14, h * 0.16 + 2), 2.8);
    for (let i = 0; i < 4; i++) {
      const tb = base - h * 0.12 - i * h * 0.2, tw = w * (1 - i * 0.2) / 2, tt = tb - h * 0.36 - (i === 3 ? h * 0.06 : 0);
      const pts = [[x, tt], [x + tw, tb]]; const z = 6;
      for (let k = 1; k < z; k++) pts.push([x + tw - 2 * tw * k / z, tb - (k % 2 ? h * 0.045 : 0)]);
      pts.push([x - tw, tb]);
      const d = P(pts); A.S(d, 2.8);
      if (snow) A.clip(d, () => A.L(waveLine(x - tw, x + tw, tt + (tb - tt) * 0.42, 6, 26), 2.4));
    }
  }
  function cypress(A, x, base, h, w) {
    A.S(R(x - 6, base - 20, 12, 22), 2.6);
    const d = smooth([[x, base - h], [x + w * 0.42, base - h * 0.55], [x + w * 0.48, base - h * 0.2], [x, base - h * 0.05 - 10], [x - w * 0.48, base - h * 0.2], [x - w * 0.42, base - h * 0.55]], true);
    A.S(d);
    A.clip(d, () => { for (let k = 0; k < 5; k++) { const yy = base - h * (0.2 + k * 0.15); A.L(`M${f(x - w)} ${f(yy + 20)}Q${f(x)} ${f(yy - 14)} ${f(x + w)} ${f(yy + 20)}`, 2); } });
  }
  function palm(A, x, base, h, lean) {
    const pts = bez([x, base], [x + lean * 0.15, base - h * 0.4], [x + lean * 0.6, base - h * 0.8], [x + lean, base - h], 18);
    const td = ribbon(pts, t => 30 - 14 * t);
    A.S(td);
    A.clip(td, () => { for (let y = base - 14; y > base - h; y -= 18) A.L(`M${f(x - 60)} ${f(y)}Q${f(x + lean / 2)} ${f(y + 8)} ${f(x + lean + 60)} ${f(y)}`, 2); });
    const T = [x + lean, base - h];
    const angs = [-170, -140, -112, -80, -48, -18, 12];
    for (const g of angs) {
      const a = g * PI / 180, len = h * 0.42, bend = len * 0.32 * Math.sign(cos(a) || 1);
      const d = petal(T[0], T[1], a, len, 26, 0, bend);
      A.S(d, 2.6);
      A.clip(d, () => A.L(`M${f(T[0])} ${f(T[1])}Q${f(T[0] + cos(a) * len * 0.5 - sin(a) * bend * 0.3)} ${f(T[1] + sin(a) * len * 0.5 + cos(a) * bend * 0.3)} ${f(T[0] + cos(a) * len - sin(a) * bend)} ${f(T[1] + sin(a) * len + cos(a) * bend)}`, 2));
    }
    A.S(C(T[0] - 12, T[1] + 14, 11), 2.4); A.S(C(T[0] + 10, T[1] + 16, 11), 2.4); A.S(C(T[0], T[1] + 26, 10), 2.4);
  }
  function blossomTree(A, x, base, s, petals) {
    const trunk = ribbon(bez([x, base], [x + s * 0.15, base - s * 0.5], [x - s * 0.2, base - s * 0.9], [x + s * 0.05, base - s * 1.45], 16), t => s * 0.3 * (1 - t * 0.6) + (t < 0.1 ? (0.1 - t) * s * 1.4 : 0));
    A.S(trunk);
    A.S(ribbon(bez([x - s * 0.05, base - s * 0.85], [x - s * 0.3, base - s * 1.0], [x - s * 0.55, base - s * 1.1], [x - s * 0.75, base - s * 1.3], 10), t => s * 0.12 * (1 - t * 0.6)), 2.6);
    A.S(ribbon(bez([x, base - s * 1.0], [x + s * 0.3, base - s * 1.1], [x + s * 0.55, base - s * 1.2], [x + s * 0.8, base - s * 1.42], 10), t => s * 0.12 * (1 - t * 0.6)), 2.6);
    const blobs = [[-0.8, -1.45, 0.42], [0.82, -1.55, 0.42], [-0.35, -1.75, 0.5], [0.35, -1.8, 0.5], [0, -2.05, 0.45]];
    for (const b of blobs) A.S(bumpy(x + b[0] * s, base + b[1] * s, b[2] * s * 1.15, b[2] * s * 0.85, 11, 0.1, A.r() * 2, A.r), 3);
    for (let i = 0; i < 14; i++) { const b = blobs[i % 5]; const a = A.rn(0, TAU), rr = A.rn(0, 0.7); flower(A, x + b[0] * s + cos(a) * b[2] * s * rr, base + b[1] * s + sin(a) * b[2] * s * rr * 0.7, s * 0.075, 5, false, A.r()); }
    if (petals) for (let i = 0; i < petals; i++) A.S(petal(x + A.rn(-s * 1.6, s * 1.6), base - A.rn(0, s * 1.2), A.rn(0, TAU), 16, 9), 2);
  }
  function bush(A, cx, base, w, h, berries) {
    A.S(bumpy(cx, base - h * 0.45, w / 2, h / 2, 9, 0.13, A.r(), A.r), 3);
    if (berries) for (let i = 0; i < berries; i++) A.S(C(cx + A.rn(-w * 0.3, w * 0.3), base - h * A.rn(0.25, 0.75), 7), 2);
  }
  function flower(A, cx, cy, r, n, inner, rot) {
    n = n || 6; rot = rot || 0;
    const lw = r > 16 ? 2.4 : 2;
    for (let i = 0; i < n; i++) A.S(petal(cx, cy, rot + i / n * TAU, r, r * 0.6, r * 0.15), lw);
    if (inner && r > 16) for (let i = 0; i < n; i++) A.S(petal(cx, cy, rot + (i + 0.5) / n * TAU, r * 0.66, r * 0.42, r * 0.12), 2.2);
    A.S(C(cx, cy, r * 0.3), lw);
    if (r > 22) A.S(C(cx, cy, r * 0.14), 2);
  }
  function tulip(A, x, y, r) {
    A.S(`M${f(x - r * 0.75)} ${f(y - r * 0.8)}Q${f(x - r * 0.85)} ${f(y + r * 0.4)} ${f(x)} ${f(y + r * 0.4)}Q${f(x + r * 0.85)} ${f(y + r * 0.4)} ${f(x + r * 0.75)} ${f(y - r * 0.8)}L${f(x + r * 0.35)} ${f(y - r * 0.35)}L${f(x)} ${f(y - r * 0.95)}L${f(x - r * 0.35)} ${f(y - r * 0.35)}Z`, 2.6);
    A.L(`M${f(x - r * 0.35)} ${f(y - r * 0.35)}Q${f(x)} ${f(y)} ${f(x + r * 0.35)} ${f(y - r * 0.35)}`, 2.2);
  }
  function stemFlower(A, x, base, h, r, kind, lean) {
    lean = lean || 0;
    A.S(ribbon(bez([x, base + 10], [x, base - h * 0.4], [x + lean, base - h * 0.7], [x + lean, base - h], 10), 7), 2.4);
    A.S(petal(x, base - h * 0.3, -PI / 2 + 0.9, h * 0.28, h * 0.08, 2), 2.4);
    A.S(petal(x, base - h * 0.45, -PI / 2 - 0.9, h * 0.24, h * 0.07, 2), 2.4);
    if (kind === 'tulip') tulip(A, x + lean, base - h, r);
    else if (kind === 'daisy') flower(A, x + lean, base - h, r, 12, false);
    else flower(A, x + lean, base - h, r, 6, true);
  }
  function grass(A, x, y, s) {
    s = s || 18;
    A.L(`M${f(x - s * 0.4)} ${f(y)}q${f(-s * 0.1)} ${f(-s * 0.6)} ${f(-s * 0.5)} ${f(-s)}M${f(x)} ${f(y)}q${f(s * 0.05)} ${f(-s * 0.8)} ${f(s * 0.1)} ${f(-s * 1.25)}M${f(x + s * 0.4)} ${f(y)}q${f(s * 0.15)} ${f(-s * 0.6)} ${f(s * 0.55)} ${f(-s * 0.9)}`, 2.2);
  }
  function butterfly(A, cx, cy, s, ang) {
    ang = ang || 0;
    const up = -PI / 2 + ang;
    const wings = [[up - 0.85, s, s * 0.78], [up + 0.85, s, s * 0.78], [up - 2.3, s * 0.72, s * 0.55], [up + 2.3, s * 0.72, s * 0.55]];
    for (const w of wings) {
      const d = petal(cx, cy, w[0], w[1], w[2], 2);
      A.S(d, 2.6);
      A.S(C(cx + cos(w[0]) * w[1] * 0.58, cy + sin(w[0]) * w[1] * 0.58, w[2] * 0.26), 2);
      A.clip(d, () => A.L(`M${f(cx)} ${f(cy)}L${f(cx + cos(w[0] + 0.25) * w[1] * 1.2)} ${f(cy + sin(w[0] + 0.25) * w[1] * 1.2)}`, 1.8));
    }
    A.S(petal(cx - cos(up) * s * 0.45, cy - sin(up) * s * 0.45, up, s * 0.95, s * 0.1), 2.4);
    for (const k of [-1, 1]) {
      const bx = cx + cos(up) * s * 0.48, by = cy + sin(up) * s * 0.48;
      const tx = bx + cos(up + k * 0.45) * s * 0.55, ty = by + sin(up + k * 0.45) * s * 0.55;
      A.L(`M${f(bx)} ${f(by)}Q${f(bx + cos(up + k * 0.15) * s * 0.35)} ${f(by + sin(up + k * 0.15) * s * 0.35)} ${f(tx)} ${f(ty)}`, 2.2);
      A.S(C(tx, ty, 4.5), 2);
    }
  }
  function waves(A, x0, x1, y0, y1, gap, amp, len) {
    for (let y = y0; y < y1; y += gap) A.L(waveLine(x0 - len - A.r() * len, x1 + len, y, amp, len), 2.4);
  }
  function sailboat(A, x, wl, s) {
    A.L(`M${f(x)} ${f(wl - s * 0.25)}V${f(wl - s * 2.05)}`, 3.4);
    const main = `M${f(x + 6)} ${f(wl - s * 1.95)}Q${f(x + s * 0.55)} ${f(wl - s * 1.1)} ${f(x + s * 0.85)} ${f(wl - s * 0.42)}L${f(x + 6)} ${f(wl - s * 0.42)}Z`;
    A.S(main); A.clip(main, () => { for (let k = 1; k < 5; k++) A.L(`M${f(x)} ${f(wl - s * 0.42 - k * s * 0.3)}h${f(s)}`, 2); });
    const jib = `M${f(x - 6)} ${f(wl - s * 1.75)}Q${f(x - s * 0.45)} ${f(wl - s * 1.0)} ${f(x - s * 0.72)} ${f(wl - s * 0.45)}L${f(x - 6)} ${f(wl - s * 0.45)}Z`;
    A.S(jib);
    A.S(`M${f(x)} ${f(wl - s * 2.05)}l${f(s * 0.32)} ${f(s * 0.08)}l${f(-s * 0.32)} ${f(s * 0.08)}Z`, 2.4);
    const hull = P([[x - s * 1.05, wl - s * 0.28], [x + s * 1.05, wl - s * 0.28], [x + s * 0.72, wl + s * 0.14], [x - s * 0.68, wl + s * 0.14]]);
    A.S(hull); A.clip(hull, () => A.L(`M${f(x - s * 1.2)} ${f(wl - s * 0.12)}H${f(x + s * 1.2)}`, 2.4));
    for (let k = -1; k <= 1; k++) A.S(C(x + k * s * 0.45, wl - s * 0.2 + s * 0.06, s * 0.05), 2);
  }
  function balloon(A, cx, cy, r, style) {
    const bot = cy + r * 1.22;
    A.L(`M${f(cx - r * 0.3)} ${f(bot)}L${f(cx - r * 0.24)} ${f(bot + r * 0.4)}M${f(cx + r * 0.3)} ${f(bot)}L${f(cx + r * 0.24)} ${f(bot + r * 0.4)}`, 2.4);
    const env = `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(cy)}C${f(cx + r)} ${f(cy + r * 0.55)} ${f(cx + r * 0.38)} ${f(cy + r * 0.95)} ${f(cx + r * 0.3)} ${f(bot)}L${f(cx - r * 0.3)} ${f(bot)}C${f(cx - r * 0.38)} ${f(cy + r * 0.95)} ${f(cx - r)} ${f(cy + r * 0.55)} ${f(cx - r)} ${f(cy)}Z`;
    A.S(env);
    A.clip(env, () => {
      for (let k = -3; k <= 3; k++) if (k) A.L(`M${f(cx)} ${f(cy - r - 2)}C${f(cx + k * r * 0.36)} ${f(cy - r * 0.6)} ${f(cx + k * r * 0.4)} ${f(cy + r * 0.5)} ${f(cx + k * r * 0.1)} ${f(bot + 4)}`, 2.2);
      A.L(`M${f(cx)} ${f(cy - r - 2)}V${f(bot + 4)}`, 2.2);
      if (style === 1) A.L(PL(Array.from({ length: 17 }, (_, i) => [cx - r * 1.1 + i * r * 0.1375 * 1, cy + r * 0.25 + (i % 2 ? -r * 0.16 : 0)])), 2.2);
      else A.L(`M${f(cx - r * 1.2)} ${f(cy + r * 0.15)}Q${f(cx)} ${f(cy + r * 0.32)} ${f(cx + r * 1.2)} ${f(cy + r * 0.15)}`, 2.2);
      A.L(`M${f(cx - r * 1.2)} ${f(cy - r * 0.45)}Q${f(cx)} ${f(cy - r * 0.32)} ${f(cx + r * 1.2)} ${f(cy - r * 0.45)}`, 2.2);
    });
    A.S(R(cx - r * 0.34, bot - 4, r * 0.68, r * 0.1), 2.4);
    const bk = RR(cx - r * 0.26, bot + r * 0.38, r * 0.52, r * 0.36, 5);
    A.S(bk);
    A.clip(bk, () => { for (let k = 1; k < 5; k++) A.L(`M${f(cx - r * 0.26 + k * r * 0.104)} ${f(bot)}v${f(r)}`, 1.8); A.L(`M${f(cx - r)} ${f(bot + r * 0.5)}h${f(r * 2)}`, 1.8); });
  }
  function bubble(A, cx, cy, r) { A.S(C(cx, cy, r), 2.4); A.L(`M${f(cx - r * 0.55)} ${f(cy - r * 0.1)}A${f(r * 0.6)} ${f(r * 0.6)} 0 0 1 ${f(cx - r * 0.1)} ${f(cy - r * 0.55)}`, 2); }
  function shell(A, cx, cy, s) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const a = PI + i / 8 * PI; pts.push([cx + cos(a) * s, cy - s * 0.15 + sin(a) * s * 0.9]); }
    let d = `M${f(cx)} ${f(cy + s * 0.45)}L${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 1; i <= 8; i++) { const a = PI + (i - 0.5) / 8 * PI; d += `Q${f(cx + cos(a) * s * 1.15)} ${f(cy - s * 0.15 + sin(a) * s * 1.05)} ${f(pts[i][0])} ${f(pts[i][1])}`; }
    d += 'Z';
    A.S(P([[cx - s * 0.32, cy + s * 0.32], [cx - s * 0.12, cy + s * 0.62], [cx + s * 0.12, cy + s * 0.62], [cx + s * 0.32, cy + s * 0.32]]), 2.4);
    A.S(d, 2.6);
    A.clip(d, () => { for (let i = 1; i < 8; i++) A.L(`M${f(cx)} ${f(cy + s * 0.45)}L${f(pts[i][0])} ${f(pts[i][1])}`, 2); });
  }
  function starfish(A, cx, cy, s, rot) {
    const d = smooth(starPts(cx, cy, s, s * 0.45, 5, (rot || 0) - PI / 2), true);
    A.S(d, 2.6);
    for (let i = 0; i < 5; i++) { const a = (rot || 0) - PI / 2 + i * TAU / 5; A.S(C(cx + cos(a) * s * 0.5, cy + sin(a) * s * 0.5, s * 0.08), 1.8); }
    A.S(C(cx, cy, s * 0.13), 2);
  }
  function snowflake(A, cx, cy, r) {
    A.S(STAR(cx, cy, r, r * 0.42, 6), 2.4);
    A.S(STAR(cx, cy, r * 0.42, r * 0.25, 6, 0), 2);
  }
  function lantern(A, cx, top, s) {
    A.L(`M${f(cx)} ${f(top - s * 0.4)}V${f(top)}`, 2.2);
    A.S(R(cx - s * 0.3, top, s * 0.6, s * 0.15), 2.2);
    const body = `M${f(cx - s * 0.3)} ${f(top + s * 0.15)}Q${f(cx - s * 0.62)} ${f(top + s * 0.6)} ${f(cx - s * 0.3)} ${f(top + s * 1.05)}H${f(cx + s * 0.3)}Q${f(cx + s * 0.62)} ${f(top + s * 0.6)} ${f(cx + s * 0.3)} ${f(top + s * 0.15)}Z`;
    A.S(body, 2.4);
    A.clip(body, () => { for (let k = 1; k < 4; k++) A.L(`M${f(cx - s)} ${f(top + s * 0.15 + k * s * 0.225)}h${f(s * 2)}`, 1.8); });
    A.S(R(cx - s * 0.3, top + s * 1.05, s * 0.6, s * 0.15), 2.2);
    A.L(`M${f(cx)} ${f(top + s * 1.2)}v${f(s * 0.3)}`, 2.2);
  }
  function house(A, x, base, w, h, o) {
    o = o || {};
    const top = base - h, cx = x + w / 2, rh = o.rh || w * 0.5;
    if (o.chimney) { A.S(R(x + w * 0.68, top - rh * 0.85, w * 0.12, rh * 0.7), 2.8); A.S(R(x + w * 0.66, top - rh * 0.9, w * 0.16, 12), 2.6); }
    A.S(R(x, top, w, h));
    if (o.timber) A.clip(R(x, top, w, h), () => { A.L(`M${x} ${f(top + h * 0.48)}h${w}`, 2.6); A.L(`M${x} ${top}l${f(w * 0.3)} ${f(h * 0.48)}M${x + w} ${top}l${f(-w * 0.3)} ${f(h * 0.48)}`, 2.4); });
    else bricks(A, x, top, w, h, 0.15, 30, 16);
    const roof = P([[x - 18, top + 4], [cx, top - rh], [x + w + 18, top + 4]]);
    A.S(roof);
    A.clip(roof, () => {
      let k = 0;
      for (let y = top - 8; y > top - rh; y -= 20, k++) A.L(scallopRow(x - 40 - (k % 2) * 10, x + w + 40, y, 10), 1.9);
    });
    A.S(C(cx, top - rh * 0.45, Math.min(18, w * 0.09)), 2.4);
    A.clip(C(cx, top - rh * 0.45, Math.min(18, w * 0.09)), () => A.L(`M${f(cx - 30)} ${f(top - rh * 0.45)}h60M${f(cx)} ${f(top - rh * 0.45 - 30)}v60`, 1.8));
    // door
    const dw = Math.min(64, w * 0.28), dh = Math.min(h * 0.5, dw * 1.7), dx = o.doorLeft ? x + w * 0.12 : cx - dw / 2;
    A.S(ARCH(dx, base - dh, dw, dh));
    A.clip(ARCH(dx, base - dh, dw, dh), () => { A.L(`M${f(dx + dw / 2)} ${f(base - dh)}V${base}`, 2); A.S(RR(dx + 6, base - dh * 0.45, dw / 2 - 12, dh * 0.3, 3), 1.8); A.S(RR(dx + dw / 2 + 6, base - dh * 0.45, dw / 2 - 12, dh * 0.3, 3), 1.8); });
    A.S(C(dx + dw * 0.4, base - dh * 0.5, 3.5), 1.8);
    A.S(R(dx - 8, base - 8, dw + 16, 10), 2.4);
    // windows
    const ww = Math.min(60, w * 0.24), wh = ww * 1.05;
    const spots = o.doorLeft ? [[x + w * 0.62, top + h * 0.2], [x + w * 0.62, top + h * 0.58]] : [[x + w * 0.1, top + h * 0.15], [x + w * 0.9 - ww, top + h * 0.15]];
    if (h > 240 && !o.doorLeft) spots.push([x + w * 0.1, top + h * 0.5], [x + w * 0.9 - ww, top + h * 0.5]);
    for (const s of spots) {
      A.S(R(s[0] - 12, s[1], 12, wh), 2.2); A.S(R(s[0] + ww, s[1], 12, wh), 2.2);
      A.clip(R(s[0] - 12, s[1], ww + 24, wh), () => { for (let yy = s[1] + 8; yy < s[1] + wh; yy += 10) { A.L(`M${f(s[0] - 12)} ${f(yy)}h12M${f(s[0] + ww)} ${f(yy)}h12`, 1.6); } });
      A.S(R(s[0], s[1], ww, wh), 2.6);
      A.clip(R(s[0], s[1], ww, wh), () => A.L(`M${f(s[0] + ww / 2)} ${s[1]}v${f(wh)}M${s[0]} ${f(s[1] + wh / 2)}h${f(ww)}`, 2));
      A.S(R(s[0] - 6, s[1] + wh, ww + 12, 16), 2.4);
      for (let k = 0; k < 4; k++) A.S(C(s[0] + 6 + k * (ww - 12) / 3, s[1] + wh - 4, 7), 1.8);
    }
    if (o.awning) {
      const ay = base - dh - 30, ax0 = x - 6, ax1 = x + w + 6;
      let d = `M${f(ax0 + 14)} ${f(ay - 30)}H${f(ax1 - 14)}L${f(ax1)} ${f(ay)}`;
      const n = 7, seg = (ax1 - ax0) / n;
      for (let i = n; i > 0; i--) d += `A${f(seg / 2)} ${f(seg / 2.4)} 0 0 1 ${f(ax0 + (i - 1) * seg)} ${f(ay)}`;
      d += 'Z';
      A.S(d);
      A.clip(d, () => { for (let i = 1; i < n; i++) A.L(`M${f(ax0 + i * seg)} ${f(ay + 30)}L${f(ax0 + 14 + i * (ax1 - ax0 - 28) / n)} ${f(ay - 30)}`, 2.2); });
    }
  }
  function lampPost(A, x, base, h) {
    A.S(R(x - 14, base - 18, 28, 18), 2.4);
    A.S(R(x - 5, base - h, 10, h - 18), 2.4);
    A.S(R(x - 22, base - h - 8, 44, 8), 2.4);
    const lamp = P([[x - 20, base - h - 8], [x - 26, base - h - 56], [x + 26, base - h - 56], [x + 20, base - h - 8]]);
    A.S(lamp, 2.4);
    A.clip(lamp, () => A.L(`M${x} ${base - h - 60}v60`, 1.8));
    A.S(P([[x - 32, base - h - 56], [x, base - h - 82], [x + 32, base - h - 56]]), 2.4);
    A.S(C(x, base - h - 88, 6), 2);
  }
  function bunting(A, x0, x1, y, sag, n) {
    const pt = t => [x0 + (x1 - x0) * t, y + sag * 4 * t * (1 - t)];
    A.L(`M${x0} ${y}Q${f((x0 + x1) / 2)} ${f(y + sag * 2)} ${x1} ${y}`, 2.4);
    for (let i = 0; i < n; i++) {
      const a = pt((i + 0.15) / n), b = pt((i + 0.85) / n), m = pt((i + 0.5) / n);
      A.S(P([a, b, [m[0], m[1] + 46]]), 2.4);
    }
  }
  function fence(A, x0, x1, base, h) {
    A.S(R(x0, base - h * 0.75, x1 - x0, 12), 2.4);
    A.S(R(x0, base - h * 0.35, x1 - x0, 12), 2.4);
    for (let x = x0 + 6; x < x1 - 20; x += 40) A.S(P([[x, base], [x, base - h + 12], [x + 13, base - h], [x + 26, base - h + 12], [x + 26, base]]), 2.4);
  }
  function rock(A, cx, cy, w, h) {
    const pts = [];
    for (let i = 0; i < 9; i++) { const a = PI + i / 8 * PI; pts.push([cx + cos(a) * w / 2 * A.rn(0.85, 1.1), cy + sin(a) * h * A.rn(0.8, 1.1)]); }
    pts.push([cx + w * 0.45, cy + h * 0.2], [cx - w * 0.45, cy + h * 0.2]);
    const d = smooth(pts, true); A.S(d);
    A.clip(d, () => A.L(`M${f(cx - w * 0.1)} ${f(cy - h)}q${f(w * 0.1)} ${f(h * 0.5)} ${f(w * 0.3)} ${f(h * 0.6)}`, 2.2));
  }

  /* ================= frame ================= */
  function frame(A) {
    A.frame = true;
  }

  /* ================= SCENES ================= */
  const scenes = [];
  const add = (id, title, seed, fn) => scenes.push({ id, title, seed, fn });

  // 1 — Princess castle on the hill
  add('castle', 'Rainbow Castle', 11, A => {
    sun(A, 900, 190, 66);
    cloud(A, 190, 210, 250, 5); cloud(A, 610, 140, 190, 4); cloud(A, 1000, 470, 200, 4);
    bird(A, 420, 220); bird(A, 470, 250, 0.8); bird(A, 760, 330, 0.9);
    rainbow(A, 540, 820, 520, 22, 6);
    mountain(A, 160, 760, 420, 300, true); mountain(A, 960, 760, 380, 250, true);
    hill(A, [[-40, 760], [160, 700], [380, 735], [600, 705], [820, 730], [1120, 690]]);
    // castle
    wall(A, 250, 890, 580, 170);
    tower(A, { x: 180, base: 900, w: 110, h: 270, roof: 'cone', rh: 170, dir: -1 });
    tower(A, { x: 790, base: 900, w: 110, h: 270, roof: 'cone', rh: 170 });
    tower(A, { x: 318, base: 900, w: 124, h: 360, roof: 'cone', rh: 210, dir: -1 });
    tower(A, { x: 638, base: 900, w: 124, h: 360, roof: 'cone', rh: 210 });
    tower(A, { x: 432, base: 900, w: 216, h: 470, roof: 'cone', rh: 260, win: 2, rose: true });
    gate(A, 540, 900, 110, 150);
    hill(A, [[-40, 980], [180, 900], [540, 885], [880, 905], [1120, 960]]);
    // path
    const path = ribbon(bez([540, 890], [520, 1020], [700, 1150], [560, 1460], 24), t => 120 + t * 260);
    A.S(path);
    A.clip(path, () => { for (let i = 0; i < 46; i++) { const t = i / 46, p = bez([540, 890], [520, 1020], [700, 1150], [560, 1460], 46)[i]; const w = 120 + t * 260; A.S(E(p[0] + A.rn(-w * 0.3, w * 0.3), p[1] + A.rn(-8, 8), 14 + t * 22, 8 + t * 12), 2); } });
    pine(A, 110, 1000, 230, 130); pine(A, 980, 1010, 240, 140);
    roundTree(A, 250, 1110, 100); roundTree(A, 880, 1130, 105);
    bush(A, 380, 1010, 130, 80, 4); bush(A, 720, 1010, 130, 80, 4);
    const fl = [[90, 1300, 34, 'r'], [200, 1380, 30, 'tulip'], [330, 1290, 26, 'daisy'], [790, 1300, 30, 'tulip'], [920, 1330, 36, 'r'], [1010, 1250, 26, 'daisy']];
    for (const q of fl) stemFlower(A, q[0], q[1] + 60, 120, q[2], q[3]);
    for (let i = 0; i < 9; i++) grass(A, A.rn(40, 1040), A.rn(1180, 1420), 20);
    butterfly(A, 330, 1180, 40, 0.3); butterfly(A, 820, 1190, 34, -0.3);
  });

  // 2 — Castle in the clouds
  add('sky', 'Castle in the Clouds', 22, A => {
    for (let i = 0; i < 14; i++) sparkle(A, A.rn(60, 1020), A.rn(60, 380), A.rn(10, 20));
    balloon(A, 170, 260, 80, 1); balloon(A, 920, 330, 66, 0);
    cloud(A, 560, 150, 260, 6);
    // floating island
    const isl = smooth([[150, 860], [330, 830], [540, 820], [760, 830], [930, 860], [860, 950], [760, 1040], [640, 1170], [560, 1300], [470, 1160], [330, 1020], [220, 940]], true);
    A.S(isl);
    A.clip(isl, () => {
      A.L(smooth([[100, 900], [300, 905], [540, 890], [800, 905], [990, 890]]), 2.6);
      for (let k = 0; k < 6; k++) A.L(smooth([[100, 960 + k * 45], [350, 975 + k * 45 + A.rn(-20, 20)], [600, 950 + k * 45], [1000, 970 + k * 45]]), 2.2);
      for (let i = 0; i < 18; i++) A.S(E(A.rn(250, 850), A.rn(960, 1200), A.rn(14, 26), A.rn(9, 15)), 2);
    });
    // waterfall
    const wf = R(760, 880, 70, 430);
    A.S(wf); A.clip(wf, () => { for (let x = 772; x < 830; x += 15) A.L(`M${x} 880Q${x + 8} 1000 ${x} 1100T${x} 1320`, 2); });
    cloud(A, 790, 1330, 260, 5);
    // castle on island
    wall(A, 330, 860, 420, 130);
    tower(A, { x: 260, base: 870, w: 100, h: 250, roof: 'onion', rh: 120 });
    tower(A, { x: 720, base: 870, w: 100, h: 250, roof: 'onion', rh: 120 });
    tower(A, { x: 380, base: 870, w: 100, h: 340, roof: 'spire', rh: 190, dir: -1 });
    tower(A, { x: 600, base: 870, w: 100, h: 340, roof: 'spire', rh: 190 });
    tower(A, { x: 470, base: 870, w: 140, h: 440, roof: 'cone', rh: 220, win: 2 });
    gate(A, 540, 870, 80, 110);
    for (const x of [200, 300, 790, 880]) bush(A, x, 880, 110, 70, 3);
    // small islands
    const s1 = smooth([[60, 640], [130, 620], [230, 630], [210, 680], [150, 760], [100, 690]], true);
    A.S(s1); A.clip(s1, () => A.L(smooth([[40, 660], [140, 665], [260, 650]]), 2.2));
    roundTree(A, 145, 630, 40);
    const s2 = smooth([[880, 580], [960, 565], [1050, 580], [1020, 630], [970, 700], [920, 630]], true);
    A.S(s2); A.clip(s2, () => A.L(smooth([[860, 600], [970, 610], [1070, 595]]), 2.2));
    pine(A, 965, 575, 110, 70);
    cloud(A, 180, 1290, 300, 6); cloud(A, 330, 1400, 300, 6); cloud(A, 880, 1430, 360, 7);
    bird(A, 380, 470); bird(A, 430, 500, 0.8); bird(A, 700, 560, 0.9);
    for (let i = 0; i < 6; i++) sparkle(A, A.rn(60, 1020), A.rn(1100, 1250), A.rn(10, 18));
  });

  // 3 — Moonlit palace
  add('palace', 'Moonlit Palace', 33, A => {
    moon(A, 860, 200, 90);
    for (let i = 0; i < 26; i++) { const x = A.rn(50, 1030), y = A.rn(50, 520); if (Math.hypot(x - 860, y - 200) < 130) continue; (i % 3 ? twinkle : sparkle)(A, x, y, A.rn(9, 18)); }
    cloud(A, 230, 250, 220, 5);
    // minarets
    const minaret = (x, base, h) => {
      A.S(R(x - 26, base - h, 52, h));
      A.clip(R(x - 26, base - h, 52, h), () => { for (let y = base - h + 50; y < base; y += 60) A.L(`M${x - 30} ${y}h60`, 2.2); });
      archWindow(A, x - 11, base - h * 0.55, 22, 40, true);
      A.S(R(x - 40, base - h * 0.72, 80, 16), 2.6); A.S(R(x - 34, base - h * 0.72 - 26, 68, 26), 2.4);
      A.clip(R(x - 34, base - h * 0.72 - 26, 68, 26), () => { for (let k = -30; k < 34; k += 12) A.L(`M${x + k} ${f(base - h * 0.72 - 30)}v34`, 1.8); });
      A.S(R(x - 36, base - h - 12, 72, 14), 2.6);
      onionDome(A, x, base - h - 12, 58, 80);
    };
    minaret(110, 900, 470); minaret(970, 900, 470);
    // main building
    A.S(R(200, 640, 680, 260));
    A.clip(R(200, 640, 680, 260), () => { for (let x = 230; x < 880; x += 54) A.L(`M${x} 640v260`, 1.6); });
    A.S(R(190, 626, 700, 18), 2.8);
    for (const x of [250, 330, 750, 830]) archWindow(A, x - 22, 720, 44, 90, true);
    // central iwan
    A.S(R(390, 560, 300, 340));
    A.S(GOTH(430, 610, 220, 290));
    A.clip(GOTH(430, 610, 220, 290), () => { for (let k = 0; k < 7; k++) { const a = PI + k / 6 * PI; A.L(`M540 760L${f(540 + cos(a) * 200)} ${f(760 + sin(a) * 200)}`, 1.8); } });
    A.S(GOTH(470, 680, 140, 220), 2.6);
    A.clip(GOTH(470, 680, 140, 220), () => { A.L('M540 680V900', 2); A.L('M470 790H610', 2); });
    A.S(R(380, 548, 320, 16), 2.8);
    // domes
    A.S(R(440, 480, 200, 70), 2.8);
    A.clip(R(440, 480, 200, 70), () => { for (let x = 460; x < 640; x += 30) A.S(ARCH(x, 495, 16, 40), 1.8); });
    onionDome(A, 540, 480, 230, 250);
    A.S(R(260, 580, 70, 46), 2.6); onionDome(A, 295, 580, 80, 90);
    A.S(R(750, 580, 70, 46), 2.6); onionDome(A, 785, 580, 80, 90);
    // garden and lake
    hill(A, [[-40, 900], [540, 898], [1120, 900]]);
    A.clip(R(0, 902, 1080, 110), () => { for (let x = -200; x < 1200; x += 60) { A.L(`M${x} 902l120 120`, 2); A.L(`M${x} 902l-120 120`, 2); } });
    const lake = `M60 1000Q540 960 1020 1000L1060 1180Q540 1240 20 1180Z`;
    A.S(lake);
    A.clip(lake, () => { waves(A, 0, 1080, 1030, 1200, 34, 7, 90); });
    for (const p of [[200, 1080], [420, 1140], [700, 1070], [880, 1150]]) { A.S(`M${p[0]} ${p[1]}m-36 0a36 14 0 1 0 72 0a36 14 0 1 0 -72 0Z`, 2.4); flower(A, p[0], p[1] - 10, 22, 8, false, -PI / 2); }
    cypress(A, 40, 990, 260, 80); cypress(A, 1040, 990, 260, 80);
    cypress(A, 330, 960, 170, 60); cypress(A, 750, 960, 170, 60);
    for (const x of [150, 300, 450, 630, 780, 930]) lantern(A, x, 1270, 52);
    A.L('M20 1240Q300 1290 540 1250Q780 1290 1060 1240', 2.4);
    for (let i = 0; i < 9; i++) { const x = 60 + i * 120; stemFlower(A, x, 1450, 70 + A.rn(0, 30), 22, i % 2 ? 'tulip' : 'daisy'); }
  });

  // 4 — Ice palace
  add('ice', 'Snow Queen Palace', 44, A => {
    for (let k = 0; k < 4; k++) {
      const pts = [];
      for (let i = 0; i <= 30; i++) { const x = -60 + i * 40; pts.push([x, 150 + k * 52 + Math.sin(x / 170 + k * 0.6) * 45]); }
      A.S(ribbon(pts, 46), 2.6);
    }
    for (let i = 0; i < 12; i++) snowflake(A, A.rn(50, 1030), A.rn(50, 560), A.rn(14, 26));
    mountain(A, 200, 820, 560, 420, true); mountain(A, 900, 820, 520, 380, true); mountain(A, 540, 820, 420, 300, true);
    hill(A, [[-40, 820], [300, 800], [700, 815], [1120, 790]]);
    // ice towers
    const ice = (x, base, w, h, rh) => {
      const body = P([[x, base], [x + w * 0.08, base - h], [x + w * 0.92, base - h], [x + w, base]]);
      A.S(body);
      A.clip(body, () => { for (let k = 0; k < 6; k++) A.L(`M${f(x + A.rn(0, w))} ${f(base - A.rn(0, h))}l${f(A.rn(-30, 30))} ${f(A.rn(30, 80))}`, 2); });
      archWindow(A, x + w / 2 - 18, base - h * 0.62, 36, 64, true);
      const top = base - h;
      const icic = [[x - 10, top - 4], [x + w + 10, top - 4]];
      for (let i = 10; i >= 0; i--) icic.push([x - 10 + (w + 20) * i / 10, top + 10 + (i % 2 ? 18 + A.rn(0, 10) : 0)]);
      A.S(P(icic), 2.6);
      const rd = `M${f(x - 6)} ${f(top - 4)}Q${f(x + w * 0.35)} ${f(top - rh * 0.4)} ${f(x + w / 2)} ${f(top - rh)}Q${f(x + w * 0.65)} ${f(top - rh * 0.4)} ${f(x + w + 6)} ${f(top - 4)}Z`;
      A.S(rd);
      A.clip(rd, () => { for (let k = 1; k < 5; k++) A.L(`M${f(x + w / 2)} ${f(top - rh)}L${f(x - 6 + (w + 12) * k / 5)} ${top}`, 2); });
      snowflake(A, x + w / 2, top - rh - 16, 14);
    };
    ice(170, 960, 120, 330, 260); ice(790, 960, 120, 330, 260);
    ice(300, 960, 130, 430, 300); ice(650, 960, 130, 430, 300);
    ice(420, 960, 240, 520, 360);
    A.S(GOTH(480, 790, 120, 170));
    A.clip(GOTH(480, 790, 120, 170), () => { A.L('M540 790V960', 2.2); for (let y = 830; y < 960; y += 30) A.L(`M470 ${y}h140`, 2); });
    // steps
    for (let k = 0; k < 4; k++) A.S(R(450 - k * 20, 960 + k * 18, 180 + k * 40, 18), 2.6);
    hill(A, [[-40, 1010], [250, 960], [430, 1030], [650, 1030], [840, 965], [1120, 1000]]);
    pine(A, 90, 1120, 260, 150, true); pine(A, 990, 1120, 260, 150, true);
    pine(A, 230, 1220, 200, 120, true); pine(A, 860, 1230, 200, 120, true);
    hill(A, [[-40, 1300], [300, 1260], [540, 1290], [800, 1255], [1120, 1300]]);
    for (let i = 0; i < 10; i++) snowflake(A, A.rn(60, 1020), A.rn(1080, 1400), A.rn(14, 22));
    // gifts
    const gift = (x, y, w, h) => { A.S(R(x, y, w, h), 2.6); A.clip(R(x, y, w, h), () => A.L(`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`, 6)); A.S(petal(x + w / 2, y, -PI / 2 - 0.7, 26, 14), 2.2); A.S(petal(x + w / 2, y, -PI / 2 + 0.7, 26, 14), 2.2); };
    gift(420, 1330, 90, 70); gift(530, 1350, 70, 54); gift(620, 1325, 90, 76);
  });

  // 5 — Secret garden
  add('garden', 'Secret Rose Garden', 55, A => {
    sun(A, 160, 170, 60);
    cloud(A, 520, 150, 240, 5); cloud(A, 900, 230, 230, 5);
    bird(A, 700, 300); bird(A, 750, 330, 0.8);
    hill(A, [[-40, 600], [300, 560], [700, 590], [1120, 550]]);
    // hedges
    const hedge = (x, y, w, h) => { const d = RR(x, y, w, h, 30); A.S(d); A.clip(d, () => { for (let i = 0; i < 14; i++) A.L(`M${f(x + A.rn(10, w - 10))} ${f(y + A.rn(10, h - 10))}q8 -8 16 0`, 2); }); };
    hedge(20, 560, 260, 200); hedge(800, 560, 260, 200);
    // rose arch
    const arch = `M330 980V560A210 210 0 0 1 750 560V980H700V560A160 160 0 0 0 380 560V980Z`;
    A.S(arch);
    A.clip(arch, () => { for (let k = 0; k < 14; k++) { const a = PI + k / 13 * PI; A.L(`M${f(540 + cos(a) * 150)} ${f(560 + sin(a) * 150)}L${f(540 + cos(a) * 220)} ${f(560 + sin(a) * 220)}`, 2); } for (let y = 600; y < 980; y += 40) A.L(`M320 ${y}h80M690 ${y}h80`, 2); });
    for (let k = 0; k < 9; k++) { const a = PI + 0.1 + k / 8 * (PI - 0.2); const x = 540 + cos(a) * 186, y = 560 + sin(a) * 186; A.S(petal(x, y, a + PI / 2, 34, 14), 2.2); flower(A, x, y, k % 2 ? 26 : 32, 5, true, a); }
    for (let y = 640; y < 960; y += 90) { flower(A, 355, y, 24, 5, true, y); flower(A, 725, y + 40, 24, 5, true, y); }
    // gate behind arch
    const gt = `M380 980V700Q540 620 700 700V980Z`;
    A.S(gt);
    A.clip(gt, () => { for (let x = 400; x < 700; x += 30) A.L(`M${x} 600V980`, 2.4); A.L('M370 800H710M370 900H710', 3); for (let x = 415; x < 700; x += 60) A.S(C(x, 850, 12), 2); });
    // fountain
    const fx = 540;
    A.S(`M300 1170Q300 1120 540 1115Q780 1120 780 1170L760 1240Q540 1265 320 1240Z`);
    A.S(E(fx, 1150, 230, 36), 2.6);
    A.clip(E(fx, 1150, 230, 36), () => waves(A, 280, 800, 1140, 1190, 18, 4, 50));
    A.S(R(fx - 22, 1030, 44, 110), 2.6);
    A.S(`M${fx - 120} 1030Q${fx} 1090 ${fx + 120} 1030Z`, 2.8);
    A.S(E(fx, 1030, 120, 18), 2.4);
    A.S(R(fx - 12, 950, 24, 80), 2.4);
    A.S(`M${fx - 60} 950Q${fx} 990 ${fx + 60} 950Z`, 2.6);
    A.S(C(fx, 930, 18), 2.4);
    for (const s of [-1, 1]) { A.L(`M${fx} 915Q${fx + s * 90} 860 ${fx + s * 100} 1030`, 2.4); A.L(`M${fx + s * 110} 1035Q${fx + s * 200} 1000 ${fx + s * 210} 1140`, 2.4); }
    for (let i = 0; i < 8; i++) A.S(petal(fx + A.rn(-200, 200), 1085 + A.rn(-20, 20), PI / 2, 16, 8), 1.8);
    // path stones
    for (let k = 0; k < 6; k++) A.S(E(540 + (k % 2 ? 40 : -40), 1290 + k * 30, 60 + k * 10, 16 + k * 2), 2.4);
    // flower beds
    stemFlower(A, 80, 1100, 220, 38, 'r'); stemFlower(A, 170, 1100, 170, 30, 'tulip', 10); stemFlower(A, 250, 1100, 240, 34, 'daisy', -10);
    stemFlower(A, 1000, 1100, 220, 38, 'r'); stemFlower(A, 910, 1100, 170, 30, 'tulip', -10); stemFlower(A, 830, 1100, 240, 34, 'daisy', 10);
    bush(A, 150, 1300, 300, 200, 6); bush(A, 930, 1300, 300, 200, 6);
    for (let i = 0; i < 8; i++) flower(A, A.rn(30, 260) + (i % 2 ? 780 : 0), A.rn(1180, 1260), 18, 5, false, A.r());
    hill(A, [[-40, 1400], [540, 1370], [1120, 1400]]);
    butterfly(A, 220, 860, 46, 0.2); butterfly(A, 880, 830, 40, -0.4); butterfly(A, 540, 400, 36, 0);
  });

  // 6 — Lighthouse by the sea
  add('lighthouse', 'Lighthouse Bay', 66, A => {
    sun(A, 230, 520, 90, 16);
    cloud(A, 560, 170, 280, 6); cloud(A, 180, 260, 200, 4);
    // light beams
    A.S(P([[760, 330], [1120, 230], [1120, 380]]), 2.6); A.S(P([[740, 330], [380, 240], [400, 380]]), 2.6);
    for (const b of [[430, 160], [480, 190], [960, 140], [320, 380]]) bird(A, b[0], b[1], 0.9);
    // sea
    A.S(R(-20, 640, 1120, 520));
    A.clip(R(-20, 640, 1120, 520), () => waves(A, 0, 1080, 670, 1160, 34, 8, 80));
    sailboat(A, 230, 770, 90); sailboat(A, 520, 700, 50);
    // cliff
    const cliff = smooth([[580, 1170], [600, 920], [650, 760], [760, 700], [900, 690], [1000, 710], [1120, 700], [1120, 1170]], true);
    A.S(cliff);
    A.clip(cliff, () => { for (let k = 0; k < 7; k++) A.L(smooth([[580, 790 + k * 55], [760, 770 + k * 58 + A.rn(-20, 20)], [940, 800 + k * 55], [1120, 780 + k * 55]]), 2.2); for (let i = 0; i < 14; i++) A.S(E(A.rn(640, 1060), A.rn(800, 1120), A.rn(12, 22), A.rn(8, 12)), 1.8); });
    A.S(smooth([[620, 740], [700, 690], [800, 680], [900, 665], [1000, 690], [1120, 670], [1120, 735], [700, 760]], true), 2.6);
    // cottage
    house(A, 900, 700, 160, 150, { rh: 90, doorLeft: true, timber: true, chimney: true });
    // lighthouse
    const lb = 700, lh = 330, cx = 760;
    const body = P([[cx - 70, lb], [cx - 42, lb - lh], [cx + 42, lb - lh], [cx + 70, lb]]);
    A.S(body);
    A.clip(body, () => { for (let y = lb - 60; y > lb - lh; y -= 60) A.L(`M${cx - 90} ${y}Q${cx} ${y + 14} ${cx + 90} ${y}`, 2.6); });
    A.S(ARCH(cx - 22, lb - 70, 44, 70), 2.6);
    A.S(C(cx, lb - 160, 14), 2.2); A.S(C(cx, lb - 250, 12), 2.2);
    A.S(R(cx - 64, lb - lh - 14, 128, 16), 2.6);
    A.S(R(cx - 56, lb - lh - 44, 112, 30), 2.4);
    A.clip(R(cx - 56, lb - lh - 44, 112, 30), () => { for (let x = cx - 48; x < cx + 56; x += 14) A.L(`M${x} ${lb - lh - 44}v30`, 1.8); });
    A.S(R(cx - 36, lb - lh - 104, 72, 60), 2.6);
    A.clip(R(cx - 36, lb - lh - 104, 72, 60), () => A.L(`M${cx - 12} ${lb - lh - 104}v60M${cx + 12} ${lb - lh - 104}v60`, 2));
    A.S(`M${cx - 46} ${lb - lh - 104}Q${cx - 40} ${lb - lh - 160} ${cx} ${lb - lh - 164}Q${cx + 40} ${lb - lh - 160} ${cx + 46} ${lb - lh - 104}Z`);
    A.S(C(cx, lb - lh - 174, 10), 2.4);
    // beach
    A.S(toBottom(smooth([[-40, 1160], [300, 1120], [600, 1150], [900, 1130], [1120, 1170]])));
    A.L(waveLine(-40, 1120, 1165, 10, 90), 2.4);
    // sandcastle
    A.S(R(380, 1290, 240, 90), 2.8); battlements(A, 380, 1290, 240);
    tower(A, { x: 340, base: 1380, w: 70, h: 150, roof: 'battle', bricks: false, win: 0 });
    tower(A, { x: 590, base: 1380, w: 70, h: 150, roof: 'battle', bricks: false, win: 0 });
    tower(A, { x: 465, base: 1380, w: 70, h: 210, roof: 'cone', rh: 80, bricks: false, win: 0 });
    A.S(ARCH(480, 1320, 40, 60), 2.4);
    shell(A, 160, 1260, 46); shell(A, 840, 1300, 40); starfish(A, 250, 1360, 50, 0.3); starfish(A, 960, 1380, 42, 0.1);
    // bucket
    A.S(P([[720, 1250], [800, 1250], [790, 1340], [730, 1340]]), 2.6); A.L('M722 1252Q760 1190 798 1252', 2.4);
    A.clip(P([[720, 1250], [800, 1250], [790, 1340], [730, 1340]]), () => A.L('M700 1290h120', 2.2));
    for (let i = 0; i < 5; i++) A.S(C(A.rn(60, 1020), A.rn(1200, 1420), 5), 1.8);
  });

  // 7 — Cherry blossom pagoda
  add('pagoda', 'Blossom Pagoda', 77, A => {
    A.S(C(780, 260, 120), 3);
    A.clip(C(780, 260, 120), () => { for (let k = 0; k < 5; k++) A.L(`M640 ${200 + k * 26}h300`, 2.2); });
    cloud(A, 200, 220, 260, 5);
    // fuji
    const fj = P([[180, 760], [470, 330], [600, 330], [900, 760]]);
    A.S(fj);
    A.clip(fj, () => A.L(PL([[380, 470], [430, 500], [470, 450], [510, 510], [560, 440], [600, 500], [650, 470], [700, 510]]), 2.6));
    hill(A, [[-40, 720], [260, 690], [600, 730], [1120, 680]]);
    // pagoda
    const pc = 300; let base = 1000;
    A.S(R(pc - 140, base - 30, 280, 30), 2.8);
    base -= 30;
    const tiers = [[220, 130, 300], [180, 110, 250], [150, 100, 210], [120, 90, 170]];
    for (const tr of tiers) {
      const bw = tr[0], bh = tr[1], rw = tr[2] / 1;
      A.S(R(pc - bw / 2, base - bh, bw, bh));
      A.clip(R(pc - bw / 2, base - bh, bw, bh), () => { for (let x = pc - bw / 2 + 20; x < pc + bw / 2; x += 34) A.L(`M${x} ${base - bh}v${bh}`, 1.8); A.L(`M${pc - bw} ${base - bh * 0.35}h${bw * 2}`, 2); });
      A.S(R(pc - bw * 0.18, base - bh * 0.75, bw * 0.36, bh * 0.75 - 4), 2.4);
      const y = base - bh, rh = 60;
      const roof = `M${pc - rw} ${y - 26}Q${pc - rw * 0.8} ${y + 6} ${pc - rw * 0.62} ${y + 4}H${pc + rw * 0.62}Q${pc + rw * 0.8} ${y + 6} ${pc + rw} ${y - 26}Q${pc + rw * 0.6} ${y - 18} ${pc + rw * 0.42} ${y - rh}H${pc - rw * 0.42}Q${pc - rw * 0.6} ${y - 18} ${pc - rw} ${y - 26}Z`;
      A.S(roof);
      A.clip(roof, () => { for (let x = pc - rw; x < pc + rw; x += 22) A.L(`M${x} ${y - rh}L${f(pc + (x - pc) * 1.25)} ${y + 10}`, 1.8); });
      base = y - rh + 4;
    }
    A.S(R(pc - 8, base - 120, 16, 120), 2.4);
    for (let k = 0; k < 5; k++) A.S(E(pc, base - 20 - k * 20, 22 - k * 2, 6), 2);
    A.S(C(pc, base - 130, 10), 2.4);
    // pond & bridge
    const pond = smooth([[400, 1080], [700, 1020], [1060, 1060], [1100, 1240], [700, 1280], [380, 1230]], true);
    A.S(pond);
    A.clip(pond, () => waves(A, 360, 1100, 1060, 1270, 36, 6, 80));
    for (const p of [[520, 1200], [880, 1210], [980, 1120]]) { A.S(`M${p[0]} ${p[1]}m-40 0a40 16 0 1 0 80 0a40 16 0 1 0 -80 0Z`, 2.4); A.L(`M${p[0]} ${p[1]}l30 -10`, 2); }
    flower(A, 880, 1195, 22, 8, false, -PI / 2);
    const br = ribbon(bez([520, 1110], [620, 980], [800, 980], [900, 1110], 24), 24);
    A.S(br);
    A.clip(br, () => { for (let k = 1; k < 12; k++) { const p = bez([520, 1110], [620, 980], [800, 980], [900, 1110], 12)[k]; A.L(`M${f(p[0])} ${f(p[1] - 30)}v60`, 2); } });
    const rail = bez([520, 1060], [620, 930], [800, 930], [900, 1060], 10);
    A.S(ribbon(rail, 10), 2.4);
    for (let k = 0; k <= 10; k += 2) { const p = rail[k], q = bez([520, 1110], [620, 980], [800, 980], [900, 1110], 10)[k]; A.S(R(p[0] - 6, p[1] - 10, 12, q[1] - p[1]), 2.2); }
    // stone lantern
    const tl = (x, b) => { A.S(R(x - 40, b - 20, 80, 20), 2.6); A.S(R(x - 14, b - 90, 28, 70), 2.6); A.S(R(x - 36, b - 104, 72, 14), 2.6); A.S(R(x - 28, b - 160, 56, 56), 2.6); A.S(R(x - 12, b - 146, 24, 30), 2.2); A.S(`M${x - 50} ${b - 160}Q${x} ${b - 175} ${x + 50} ${b - 160}L${x + 10} ${b - 200}H${x - 10}Z`, 2.6); A.S(C(x, b - 210, 12), 2.4); };
    tl(1000, 1060); tl(80, 1360);
    blossomTree(A, 860, 760, 170, 0);
    hill(A, [[-40, 1290], [300, 1310], [700, 1300], [1120, 1280]]);
    for (let i = 0; i < 14; i++) A.S(petal(A.rn(60, 1020), A.rn(380, 1400), A.rn(0, TAU), 18, 10), 2);
    for (let i = 0; i < 7; i++) stemFlower(A, 200 + i * 130, 1450, 70 + A.rn(0, 40), 20, i % 2 ? 'daisy' : 'tulip');
  });

  // 8 — Mushroom fairy village
  add('mushroom', 'Fairy Mushroom Village', 88, A => {
    moon(A, 180, 170, 70);
    for (let i = 0; i < 18; i++) sparkle(A, A.rn(60, 1020), A.rn(60, 420), A.rn(8, 16));
    pine(A, 80, 700, 330, 180); pine(A, 1000, 680, 360, 190); pine(A, 820, 640, 250, 140); pine(A, 260, 640, 260, 150);
    hill(A, [[-40, 640], [320, 600], [760, 630], [1120, 590]]);
    const shroom = (cx, base, w, h, capH, door) => {
      const sw = w * 0.55, cy = base - h;
      const stem = `M${f(cx - sw * 0.42)} ${f(cy)}Q${f(cx - sw * 0.62)} ${f(base - h * 0.4)} ${f(cx - sw * 0.5)} ${base}H${f(cx + sw * 0.5)}Q${f(cx + sw * 0.62)} ${f(base - h * 0.4)} ${f(cx + sw * 0.42)} ${f(cy)}Z`;
      A.S(stem);
      A.clip(stem, () => { for (let i = 0; i < 6; i++) A.L(`M${f(cx + A.rn(-sw * 0.4, sw * 0.4))} ${f(base - A.rn(10, h - 10))}q8 6 16 0`, 1.8); });
      if (door) {
        const dw = sw * 0.36, dh = h * 0.46;
        A.S(ARCH(cx - dw / 2, base - dh, dw, dh));
        A.clip(ARCH(cx - dw / 2, base - dh, dw, dh), () => { for (let x = cx - dw / 2 + dw / 4; x < cx + dw / 2; x += dw / 4) A.L(`M${f(x)} ${f(base - dh)}V${base}`, 1.8); });
        A.S(C(cx + dw * 0.25, base - dh * 0.45, 4), 1.8);
        A.S(C(cx - sw * 0.28, base - h * 0.68, sw * 0.1), 2.4); A.clip(C(cx - sw * 0.28, base - h * 0.68, sw * 0.1), () => A.L(`M${f(cx - sw * 0.5)} ${f(base - h * 0.68)}h${f(sw * 0.5)}M${f(cx - sw * 0.28)} ${f(base - h)}v${f(h)}`, 1.8));
        A.S(C(cx + sw * 0.28, base - h * 0.68, sw * 0.1), 2.4); A.clip(C(cx + sw * 0.28, base - h * 0.68, sw * 0.1), () => A.L(`M${f(cx)} ${f(base - h * 0.68)}h${f(sw * 0.5)}M${f(cx + sw * 0.28)} ${f(base - h)}v${f(h)}`, 1.8));
        for (let k = 0; k < 3; k++) A.S(E(cx, base + 12 + k * 22, dw * 0.6 + k * 10, 8), 2);
      }
      const cap = `M${f(cx - w / 2)} ${f(cy + 10)}C${f(cx - w / 2)} ${f(cy - capH * 1.2)} ${f(cx + w / 2)} ${f(cy - capH * 1.2)} ${f(cx + w / 2)} ${f(cy + 10)}Q${f(cx)} ${f(cy - 14)} ${f(cx - w / 2)} ${f(cy + 10)}Z`;
      A.S(cap);
      A.clip(cap, () => { const n = Math.round(w / 45); for (let i = 0; i < n; i++) A.S(E(cx + A.rn(-w * 0.4, w * 0.4), cy - A.rn(capH * 0.15, capH * 0.75), A.rn(w * 0.04, w * 0.08), A.rn(w * 0.03, w * 0.06)), 2.2); });
      A.L(`M${f(cx - w / 2 + 6)} ${f(cy + 8)}Q${f(cx)} ${f(cy + 26)} ${f(cx + w / 2 - 6)} ${f(cy + 8)}`, 2);
    };
    shroom(230, 900, 300, 220, 170, true);
    shroom(800, 920, 340, 260, 190, true);
    shroom(520, 760, 200, 150, 120, true);
    hill(A, [[-40, 960], [260, 930], [540, 960], [860, 935], [1120, 960]]);
    // path
    const pth = ribbon(bez([520, 770], [560, 900], [380, 1100], [520, 1460], 20), t => 80 + t * 220);
    A.S(pth);
    A.clip(pth, () => { const pp = bez([520, 770], [560, 900], [380, 1100], [520, 1460], 30); pp.forEach((p, i) => A.S(E(p[0] + A.rn(-40, 40), p[1], 16 + i, 9 + i * 0.4), 2)); });
    fence(A, 40, 360, 1080, 90); fence(A, 700, 1040, 1080, 90);
    shroom(140, 1260, 140, 110, 80, false); shroom(260, 1300, 90, 70, 50, false); shroom(900, 1270, 160, 120, 90, false); shroom(1010, 1320, 80, 60, 45, false);
    for (let i = 0; i < 6; i++) stemFlower(A, [80, 330, 620, 700, 780, 980][i], 1440, 90 + A.rn(0, 40), 22, ['r', 'tulip', 'daisy'][i % 3]);
    lampPost(A, 660, 1150, 170);
    for (let i = 0; i < 12; i++) twinkle(A, A.rn(60, 1020), A.rn(700, 1250), A.rn(8, 13));
    butterfly(A, 430, 1180, 36, 0.4);
    for (let i = 0; i < 8; i++) grass(A, A.rn(40, 1040), A.rn(1150, 1420), 18);
  });

  // 9 — Mandala
  add('mandala', 'Dreamy Mandala', 99, A => {
    const cx = 540, cy = 720;
    for (let i = 0; i < 4; i++) { const x = i % 2 ? 960 : 120, y = i < 2 ? 130 : 1310; flower(A, x, y, 70, 8, true, PI / 8); A.S(C(x, y, 22), 2); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; A.S(petal(cx, cy, a, 110, 50, 400), 2.6); }
    A.S(bumpy(cx, cy, 420, 420, 36, 0.04), 3);
    A.S(C(cx, cy, 395), 2.6);
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; A.S(C(cx + cos(a) * 372, cy + sin(a) * 372, 11), 2); }
    A.S(C(cx, cy, 350), 2.6);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; A.S(petal(cx, cy, a, 160, 80, 180), 2.6); A.S(petal(cx, cy, a, 110, 46, 200), 2.2); A.S(C(cx + cos(a) * 280, cy + sin(a) * 280, 12), 2); }
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; A.S(petal(cx, cy, a, 120, 34, 210), 2.2); }
    A.S(bumpy(cx, cy, 215, 215, 32, 0.05), 2.8);
    A.S(C(cx, cy, 200), 2.6);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; A.S(petal(cx, cy, a, 120, 64, 70), 2.6); A.S(petal(cx, cy, a, 70, 30, 90), 2.2); }
    A.S(C(cx, cy, 96), 2.6);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; A.S(petal(cx, cy, a, 64, 34, 22), 2.4); }
    A.S(STAR(cx, cy, 40, 22, 8), 2.4);
    A.S(C(cx, cy, 14), 2.2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sparkle(A, cx + cos(a) * 470 * 1.06, cy + sin(a) * 470 * 1.06 + (i === 0 || i === 3 ? 0 : 0), 24); }
    for (let i = 0; i < 10; i++) { const x = 70 + i * 104; A.S(petal(x, 1400, -PI / 2, 60, 26), 2.4); A.S(petal(x, 40, PI / 2, 60, 26), 2.4); }
  });

  // 10 — Underwater coral kingdom
  add('ocean', 'Coral Kingdom', 110, A => {
    for (let k = 0; k < 6; k++) A.L(`M${80 + k * 190} 30L${f(-40 + k * 230)} 760`, 2);
    waves(A, 0, 1080, 70, 120, 40, 8, 100);
    // castle of shells
    const cx = 540;
    A.S(R(330, 760, 420, 200));
    A.clip(R(330, 760, 420, 200), () => { for (let i = 0; i < 16; i++) A.S(C(A.rn(340, 740), A.rn(770, 950), A.rn(10, 20)), 2); });
    A.S(`M320 770Q540 700 760 770L760 790Q540 730 320 790Z`, 2.6);
    const spiralT = (x, base, w, h, rh) => {
      A.S(R(x, base - h, w, h));
      A.clip(R(x, base - h, w, h), () => { for (let y = base - 20; y > base - h; y -= 26) A.L(`M${x - 10} ${y}Q${x + w / 2} ${y - 16} ${x + w + 10} ${y - 32}`, 2); });
      archWindow(A, x + w / 2 - 14, base - h * 0.6, 28, 50);
      const top = base - h;
      const sp = `M${x - 10} ${top}Q${x + w / 2} ${top - rh * 0.6} ${x + w / 2} ${top - rh}Q${x + w / 2} ${top - rh * 0.6} ${x + w + 10} ${top}Z`;
      A.S(sp);
      A.clip(sp, () => { for (let k = 0; k < 9; k++) { const y = top - k * rh / 9; A.L(`M${x - 20} ${f(y)}L${x + w + 20} ${f(y - rh / 7)}`, 2); } });
      A.S(C(x + w / 2, top - rh - 10, 10), 2.4);
    };
    spiralT(300, 960, 80, 300, 230); spiralT(700, 960, 80, 300, 230);
    spiralT(400, 960, 90, 420, 260); spiralT(590, 960, 90, 420, 260);
    spiralT(485, 960, 110, 520, 300);
    A.S(ARCH(cx - 50, 860, 100, 100));
    A.clip(ARCH(cx - 50, 860, 100, 100), () => { A.L(`M${cx} 860v100`, 2); });
    shell(A, cx, 800, 46);
    // seabed
    A.S(toBottom(smooth([[-40, 1000], [250, 960], [540, 990], [820, 955], [1120, 990]])));
    for (let i = 0; i < 26; i++) A.S(C(A.rn(30, 1050), A.rn(1010, 1430), A.rn(4, 8)), 1.8);
    // seaweed
    const weed = (x, base, h, sway) => { const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([x + Math.sin(t * PI * 3) * sway, base - t * h]); } A.S(ribbon(pts, t => 26 * (1 - t * 0.7)), 2.6); for (let k = 1; k < 4; k++) { const p = pts[k * 5]; A.S(petal(p[0], p[1], k % 2 ? -0.6 : PI + 0.6, 40, 16), 2.2); } };
    weed(60, 1100, 500, 26); weed(140, 1060, 380, 20); weed(1000, 1100, 520, 28); weed(920, 1050, 360, 22);
    // coral
    const coral = (x, base, s) => {
      const br = [[0, 0, 0, -1], [-0.5, -0.4, -0.55, -0.95], [0.5, -0.35, 0.6, -0.9], [-0.25, -0.65, -0.35, -1.05], [0.25, -0.6, 0.3, -1.1]];
      for (const b of br) { const s0 = [x + b[0] * s * 0.4, base + b[1] * s * 0.6], e = [x + b[2] * s, base + b[3] * s]; A.S(ribbon(bez(s0, [s0[0], (s0[1] + e[1]) / 2], [e[0], (s0[1] + e[1]) / 2], e, 10), t => s * 0.16 * (1 - t * 0.4)), 2.6); A.S(C(e[0], e[1], s * 0.08), 2.2); }
    };
    coral(260, 1090, 200); coral(820, 1080, 220);
    // treasure chest
    A.S(R(440, 1180, 200, 110)); A.clip(R(440, 1180, 200, 110), () => A.L('M470 1180v110M610 1180v110M440 1230h200', 3));
    A.S(`M440 1180V1150Q540 1080 640 1150V1180Z`); A.clip(`M440 1180V1150Q540 1080 640 1150V1180Z`, () => A.L('M470 1080v100M610 1080v100', 3));
    A.S(R(522, 1170, 36, 40), 2.4); A.S(C(540, 1188, 6), 2);
    for (let i = 0; i < 7; i++) A.S(E(420 + i * 35 + A.rn(-8, 8), 1310 + A.rn(-10, 10), 18, 9), 2.2);
    starfish(A, 170, 1330, 60, 0.2); starfish(A, 900, 1350, 52, 0.6); shell(A, 720, 1360, 44); shell(A, 340, 1380, 38);
    // jellyfish
    const jelly = (cx, cy, s) => { const d = `M${cx - s} ${cy}A${s} ${s * 0.85} 0 0 1 ${cx + s} ${cy}` + Array.from({ length: 5 }, (_, i) => `A${s / 5} ${s / 6} 0 0 1 ${f(cx + s - (i + 1) * s * 0.4)} ${cy}`).join('') + 'Z'; for (let k = 0; k < 4; k++) { const x0 = cx - s * 0.6 + k * s * 0.4; const pts = []; for (let i = 0; i <= 14; i++) pts.push([x0 + Math.sin(i * 0.8 + k) * 10, cy + i * s * 0.12]); A.S(ribbon(pts, 10), 2.2); } A.S(d, 2.6); A.clip(d, () => A.L(`M${cx - s * 0.7} ${cy - 6}Q${cx} ${cy - s * 0.7} ${cx + s * 0.7} ${cy - 6}`, 2)); };
    jelly(180, 360, 70); jelly(900, 470, 60); jelly(800, 250, 40);
    for (let i = 0; i < 16; i++) bubble(A, A.rn(60, 1020), A.rn(150, 900), A.rn(10, 26));
  });

  // 11 — Village street
  add('village', 'Cosy Village Street', 121, A => {
    cloud(A, 260, 150, 240, 5); cloud(A, 820, 200, 260, 6);
    sun(A, 560, 130, 48, 12);
    bird(A, 420, 260); bird(A, 650, 280, 0.8);
    hill(A, [[-40, 520], [300, 470], [700, 510], [1120, 460]]);
    house(A, 20, 900, 230, 330, { rh: 140, chimney: true, awning: true });
    house(A, 270, 900, 260, 400, { rh: 150, timber: true });
    house(A, 550, 900, 230, 300, { rh: 130, chimney: true, awning: true });
    house(A, 800, 900, 260, 380, { rh: 160, timber: true, chimney: true });
    bunting(A, 0, 540, 470, 60, 9); bunting(A, 540, 1080, 450, 60, 9);
    // pavement + street
    A.S(R(-20, 900, 1120, 70)); A.clip(R(-20, 900, 1120, 70), () => { for (let x = 0; x < 1080; x += 80) A.L(`M${x} 900v70`, 2); });
    const st = R(-20, 970, 1120, 500);
    A.S(st);
    A.clip(st, () => { let r = 0; for (let y = 975; y < 1450; y += 34, r++) for (let x = -40 + (r % 2) * 28; x < 1100; x += 56) A.S(RR(x + 3, y + 3, 50, 28, 9), 1.8); });
    lampPost(A, 260, 960, 220); lampPost(A, 800, 960, 220);
    // planters
    const pot = (x, y) => { A.S(P([[x - 40, y - 60], [x + 40, y - 60], [x + 30, y], [x - 30, y]]), 2.6); A.S(R(x - 46, y - 72, 92, 14), 2.4); bush(A, x, y - 66, 110, 100, 3); };
    pot(150, 960); pot(930, 960); pot(540, 960);
    // bicycle-free: flower cart
    const cart = `M330 1240H750L720 1330H360Z`;
    A.S(cart); A.clip(cart, () => { for (let x = 360; x < 750; x += 40) A.L(`M${x} 1240v100`, 2); });
    for (let i = 0; i < 8; i++) flower(A, 360 + i * 50, 1225 + (i % 2) * 10, 26, 6, true, i);
    for (const x of [410, 670]) { A.S(C(x, 1360, 50), 3); A.S(C(x, 1360, 14), 2.4); A.clip(C(x, 1360, 50), () => { for (let k = 0; k < 8; k++) A.L(`M${x} 1360l${f(cos(k * PI / 4) * 60)} ${f(sin(k * PI / 4) * 60)}`, 2); }); }
    A.L('M750 1250l60 -30', 4);
  });

  // 12 — Balloon festival
  add('balloons', 'Balloon Festival', 132, A => {
    sun(A, 880, 170, 64);
    cloud(A, 220, 140, 260, 6); cloud(A, 700, 380, 220, 5); cloud(A, 120, 560, 200, 4);
    balloon(A, 300, 330, 120, 1); balloon(A, 610, 560, 88, 0); balloon(A, 930, 420, 64, 1); balloon(A, 150, 690, 62, 0); balloon(A, 600, 170, 52, 1);
    for (const b of [[470, 470], [510, 500], [790, 300]]) bird(A, b[0], b[1], 0.9);
    // windmill
    hill(A, [[-40, 980], [200, 930], [480, 960], [760, 905], [1120, 940]]);
    const wx = 860, hy = 800, bl = 150;
    A.S(P([[wx - 58, 1000], [wx - 34, hy + 24], [wx + 34, hy + 24], [wx + 58, 1000]]));
    A.clip(P([[wx - 58, 1000], [wx - 34, hy + 24], [wx + 34, hy + 24], [wx + 58, 1000]]), () => { for (let y = hy + 60; y < 1000; y += 36) A.L(`M${wx - 70} ${y}h140`, 1.8); });
    A.S(ARCH(wx - 20, 940, 40, 60), 2.4); A.S(ARCH(wx - 12, 880, 24, 36), 2.2);
    A.S(`M${wx - 48} ${hy + 30}Q${wx} ${hy - 60} ${wx + 48} ${hy + 30}Z`);
    for (let k = 0; k < 4; k++) {
      const a = k * PI / 2 + 0.4, ca = cos(a), sa = sin(a), px = -sa, py = ca;
      const p0 = [wx + ca * 26, hy + sa * 26], p1 = [wx + ca * bl, hy + sa * bl];
      const bd = P([[p0[0], p0[1]], [p1[0], p1[1]], [p1[0] + px * 40, p1[1] + py * 40], [p0[0] + px * 26, p0[1] + py * 26]]);
      A.S(bd, 2.6);
      A.clip(bd, () => { for (let t = 0.25; t < 1; t += 0.15) A.L(`M${f(wx + ca * bl * t - px * 10)} ${f(hy + sa * bl * t - py * 10)}l${f(px * 60)} ${f(py * 60)}`, 1.8); A.L(`M${f(p0[0] + px * 13)} ${f(p0[1] + py * 13)}L${f(p1[0] + px * 20)} ${f(p1[1] + py * 20)}`, 1.8); });
    }
    A.S(C(wx, hy, 16), 2.6);
    // patchwork fields
    const fld = toBottom(smooth([[-40, 1010], [300, 980], [600, 1000], [1120, 975]]));
    A.S(fld);
    A.clip(fld, () => {
      A.L('M-20 1120Q400 1080 1100 1140', 2.8); A.L('M-20 1260Q500 1220 1100 1300', 2.8);
      A.L('M300 980Q280 1200 360 1460', 2.8); A.L('M720 990Q760 1200 700 1460', 2.8);
      for (let k = 0; k < 6; k++) A.L(`M${330 + k * 60} 1010Q${340 + k * 60} 1100 ${370 + k * 60} 1240`, 2);
      for (let k = 0; k < 4; k++) A.L(`M-20 ${1290 + k * 36}Q150 ${1280 + k * 36} 330 ${1300 + k * 36}`, 2);
      for (let i = 0; i < 9; i++) bush(A, 800 + (i % 3) * 90, 1200 + Math.floor(i / 3) * 80 - 40, 70, 54);
    });
    roundTree(A, 120, 1000, 70); roundTree(A, 560, 1010, 60);
    fence(A, 380, 700, 1450, 80);
    for (let i = 0; i < 5; i++) stemFlower(A, 60 + i * 60, 1450, 80 + A.rn(0, 40), 20, i % 2 ? 'daisy' : 'tulip');
  });

  /* ================= renderer ================= */
  const FRAME_OUT = 14, FRAME_IN = 34;
  function drawOps(ctx, ops) {
    for (const o of ops) {
      if (o.clip) { ctx.save(); ctx.clip(o.cp || (o.cp = new Path2D(o.clip))); drawOps(ctx, o.ops); ctx.restore(); continue; }
      const p = o.p || (o.p = new Path2D(o.d));
      if (o.f) ctx.fill(p);
      ctx.lineWidth = o.w;
      ctx.stroke(p);
    }
  }
  const built = {};
  function build(i) {
    if (built[i]) return built[i];
    const s = scenes[i]; const A = new Art(s.seed); s.fn(A); built[i] = A.ops; return A.ops;
  }
  /* Draws page i in black on white into ctx (canvas sized W*scale x H*scale). */
  function render(ctx, i, scale) {
    const ops = build(i);
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
    ctx.save();
    ctx.clip(new Path2D(RR(FRAME_IN, FRAME_IN, W - FRAME_IN * 2, H - FRAME_IN * 2, 22)));
    ctx.fillStyle = '#fff';
    drawOps(ctx, ops);
    ctx.restore();
    // decorative double frame
    ctx.lineWidth = 3.4;
    ctx.stroke(new Path2D(RR(FRAME_IN, FRAME_IN, W - FRAME_IN * 2, H - FRAME_IN * 2, 22)));
    ctx.stroke(new Path2D(RR(FRAME_OUT, FRAME_OUT, W - FRAME_OUT * 2, H - FRAME_OUT * 2, 30)));
    ctx.lineWidth = 2.4;
    for (let x = 90; x < W - 60; x += 75) ctx.stroke(new Path2D(`M${x} ${FRAME_OUT}V${FRAME_IN}M${x} ${H - FRAME_OUT}V${H - FRAME_IN}`));
    for (let y = 90; y < H - 60; y += 75) ctx.stroke(new Path2D(`M${FRAME_OUT} ${y}H${FRAME_IN}M${W - FRAME_OUT} ${y}H${W - FRAME_IN}`));
    ctx.restore();
  }

  window.SanaArt = { W, H, scenes, render, count: scenes.length };
})();
