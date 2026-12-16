'use strict';
/* Twin Atlas — fourteen procedural scenes.
 *
 * Every scene is a painter function paint(ctx, D) drawing into a 560x420
 * picture. D is the set of difference ids that are "flipped" in the twin:
 * the Original is painted with an empty set, the Twin with every id in the
 * level's diff list. A difference is therefore never a sticker pasted on
 * top — the painter itself branches (an object vanishes, changes colour,
 * moves, flips, multiplies), so both pictures stay coherent drawings.
 *
 * Deterministic detail (grass, stars, bricks, bubbles) comes from a seeded
 * RNG re-created per paint, so the two panels match blade for blade except
 * where a difference says otherwise.
 */
(function () {
  const W = 560;
  const H = 420;

  /* ---------------- seeded rng + tiny drawing kit ---------------- */
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function circ(c, x, y, r, fill) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
  }
  function ell(c, x, y, rx, ry, fill, rot) {
    c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
  }
  function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  function tri(c, x1, y1, x2, y2, x3, y3, fill) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function line(c, x1, y1, x2, y2, stroke, width) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.strokeStyle = stroke; c.lineWidth = width || 2; c.lineCap = 'round'; c.stroke();
  }
  function sky(c, top, bottom, horizon) {
    const g = c.createLinearGradient(0, 0, 0, horizon || H);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, W, horizon || H);
  }
  function cloud(c, x, y, s, fill) {
    c.fillStyle = fill || 'rgba(255,255,255,.92)';
    ell(c, x, y, 34 * s, 15 * s, c.fillStyle);
    ell(c, x - 24 * s, y + 5 * s, 22 * s, 11 * s, c.fillStyle);
    ell(c, x + 26 * s, y + 5 * s, 24 * s, 12 * s, c.fillStyle);
    ell(c, x + 2 * s, y - 9 * s, 22 * s, 13 * s, c.fillStyle);
  }
  function sun(c, x, y, r, fill) {
    circ(c, x, y, r * 1.55, 'rgba(255,214,110,.35)');
    circ(c, x, y, r, fill || '#ffd166');
  }
  function moon(c, x, y, r, fill, bite) {
    circ(c, x, y, r, fill || '#f7ead1');
    circ(c, x + r * 0.45, y - r * 0.25, r * 0.82, bite);
  }
  function starField(c, seed, count, ymax, fill) {
    const r = rng(seed);
    for (let i = 0; i < count; i++) {
      const x = r() * W, y = r() * ymax, s = 0.8 + r() * 1.9;
      circ(c, x, y, s, fill || 'rgba(255,255,255,.9)');
      if (r() > 0.86) {
        line(c, x - s * 3, y, x + s * 3, y, 'rgba(255,255,255,.55)', 1);
        line(c, x, y - s * 3, x, y + s * 3, 'rgba(255,255,255,.55)', 1);
      }
    }
  }
  function bird(c, x, y, s, stroke) {
    c.beginPath();
    c.arc(x - 7 * s, y, 7 * s, Math.PI * 1.15, Math.PI * 1.95);
    c.arc(x + 7 * s, y, 7 * s, Math.PI * 1.05, Math.PI * 1.85);
    c.strokeStyle = stroke || '#33415e'; c.lineWidth = 2.2 * s; c.lineCap = 'round'; c.stroke();
  }
  function pine(c, x, y, s, green, trunk) {
    rect(c, x - 3 * s, y - 14 * s, 6 * s, 14 * s, trunk || '#7a4a2b');
    tri(c, x - 20 * s, y - 10 * s, x + 20 * s, y - 10 * s, x, y - 52 * s, green);
    tri(c, x - 15 * s, y - 34 * s, x + 15 * s, y - 34 * s, x, y - 70 * s, green);
    tri(c, x - 10 * s, y - 54 * s, x + 10 * s, y - 54 * s, x, y - 84 * s, green);
  }
  function leafTree(c, x, y, s, greens) {
    rect(c, x - 4 * s, y - 34 * s, 8 * s, 34 * s, '#7a4a2b');
    line(c, x, y - 30 * s, x - 16 * s, y - 48 * s, '#7a4a2b', 4 * s);
    line(c, x, y - 32 * s, x + 15 * s, y - 50 * s, '#7a4a2b', 4 * s);
    circ(c, x, y - 66 * s, 27 * s, greens[0]);
    circ(c, x - 22 * s, y - 50 * s, 19 * s, greens[1]);
    circ(c, x + 22 * s, y - 50 * s, 19 * s, greens[1]);
    circ(c, x - 8 * s, y - 78 * s, 16 * s, greens[2] || greens[0]);
    circ(c, x + 12 * s, y - 74 * s, 14 * s, greens[2] || greens[0]);
  }
  function flower(c, x, y, s, petal, center) {
    line(c, x, y, x, y - 12 * s, '#2e7d4f', 2 * s);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      circ(c, x + Math.cos(a) * 5 * s, y - 14 * s + Math.sin(a) * 5 * s, 4.2 * s, petal);
    }
    circ(c, x, y - 14 * s, 3.4 * s, center || '#ffd166');
  }
  function grassTufts(c, seed, y0, y1, count, color) {
    const r = rng(seed);
    c.strokeStyle = color; c.lineWidth = 1.8; c.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const x = r() * W, y = y0 + r() * (y1 - y0), h = 6 + r() * 8;
      c.beginPath();
      c.moveTo(x, y); c.lineTo(x - 3, y - h);
      c.moveTo(x + 3, y); c.lineTo(x + 3, y - h - 2);
      c.moveTo(x + 6, y); c.lineTo(x + 9, y - h);
      c.stroke();
    }
  }
  function house(c, x, y, w, h, wall, roof, door, litWindows) {
    rect(c, x, y - h, w, h, wall);
    tri(c, x - 8, y - h, x + w + 8, y - h, x + w / 2, y - h - h * 0.52, roof);
    rect(c, x + w / 2 - 10, y - 34, 20, 34, door);
    circ(c, x + w / 2 + 5, y - 17, 2.4, '#ffd166');
    const win = litWindows ? '#ffd98a' : '#bfe3ef';
    rect(c, x + 12, y - h + 16, 20, 20, win);
    rect(c, x + w - 32, y - h + 16, 20, 20, win);
    line(c, x + 22, y - h + 16, x + 22, y - h + 36, '#5b4a3a', 2);
    line(c, x + w - 22, y - h + 16, x + w - 22, y - h + 36, '#5b4a3a', 2);
  }
  function lampPost(c, x, y, s, lit) {
    line(c, x, y, x, y - 62 * s, '#2f3550', 4 * s);
    line(c, x - 9 * s, y, x + 9 * s, y, '#2f3550', 4 * s);
    if (lit) circ(c, x, y - 70 * s, 17 * s, 'rgba(255,209,102,.35)');
    circ(c, x, y - 70 * s, 8 * s, lit ? '#ffd166' : '#cfd6e4');
    tri(c, x - 11 * s, y - 76 * s, x + 11 * s, y - 76 * s, x, y - 88 * s, '#2f3550');
  }
  function person(c, x, y, s, shirt, pants, skin, hat) {
    circ(c, x, y - 44 * s, 8 * s, skin || '#f2c49b');
    if (hat) { ell(c, x, y - 50 * s, 11 * s, 3.4 * s, hat); rect(c, x - 7 * s, y - 58 * s, 14 * s, 8 * s, hat); }
    rr(c, x - 8 * s, y - 37 * s, 16 * s, 22 * s, 5 * s); c.fillStyle = shirt; c.fill();
    line(c, x - 8 * s, y - 32 * s, x - 15 * s, y - 16 * s, shirt, 5 * s);
    line(c, x + 8 * s, y - 32 * s, x + 15 * s, y - 16 * s, shirt, 5 * s);
    line(c, x - 4 * s, y - 15 * s, x - 6 * s, y, pants, 6 * s);
    line(c, x + 4 * s, y - 15 * s, x + 7 * s, y, pants, 6 * s);
  }
  function boat(c, x, y, s, hull, sail) {
    tri(c, x, y - 58 * s, x, y - 8 * s, x + 34 * s, y - 8 * s, sail);
    tri(c, x - 3 * s, y - 50 * s, x - 3 * s, y - 8 * s, x - 26 * s, y - 8 * s, sail);
    line(c, x, y - 62 * s, x, y, '#6b4a2f', 3.4 * s);
    c.beginPath();
    c.moveTo(x - 36 * s, y); c.lineTo(x + 40 * s, y);
    c.lineTo(x + 28 * s, y + 14 * s); c.lineTo(x - 24 * s, y + 14 * s);
    c.closePath(); c.fillStyle = hull; c.fill();
  }
  function fish(c, x, y, s, body, fin, flip) {
    const d = flip ? -1 : 1;
    ell(c, x, y, 20 * s, 10 * s, body);
    tri(c, x - 18 * s * d, y, x - 32 * s * d, y - 11 * s, x - 32 * s * d, y + 11 * s, fin);
    tri(c, x - 2 * s, y - 8 * s, x + 8 * s, y - 16 * s, x + 10 * s, y - 6 * s, fin);
    circ(c, x + 12 * s * d, y - 2 * s, 2.6 * s, '#1d2440');
    c.beginPath(); c.arc(x + 4 * s * d, y, 8 * s, -1.1, 1.1);
    c.strokeStyle = fin; c.lineWidth = 2 * s; c.stroke();
  }
  function bunting(c, x1, y1, x2, y2, sag, colors, seed) {
    const r = rng(seed || 7);
    c.beginPath(); c.moveTo(x1, y1);
    c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
    c.strokeStyle = 'rgba(40,44,70,.75)'; c.lineWidth = 2; c.stroke();
    const n = 9;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
      const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
      tri(c, x - 8, y, x + 8, y, x, y + 17, colors[Math.floor(r() * colors.length)]);
    }
  }
  function waveBand(c, seed, y, count, color, amp) {
    const r = rng(seed);
    c.strokeStyle = color; c.lineWidth = 2.4; c.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const x = r() * (W - 40), yy = y + r() * amp, w = 16 + r() * 26;
      c.beginPath(); c.arc(x + w / 2, yy, w / 2, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    }
  }
  function balloon(c, x, y, s, fill) {
    ell(c, x, y, 15 * s, 18 * s, fill);
    ell(c, x - 5 * s, y - 7 * s, 4.5 * s, 7 * s, 'rgba(255,255,255,.45)');
    tri(c, x - 4 * s, y + 17 * s, x + 4 * s, y + 17 * s, x, y + 23 * s, fill);
    c.beginPath(); c.moveTo(x, y + 23 * s);
    c.quadraticCurveTo(x + 6 * s, y + 38 * s, x, y + 54 * s);
    c.strokeStyle = 'rgba(40,44,70,.6)'; c.lineWidth = 1.6; c.stroke();
  }

  /* =====================================================================
     Scene 1 — Harbor Sunrise (5 differences) · the gentle opener
     ===================================================================== */
  function paintHarbor(c, D) {
    sky(c, '#7ec8e3', '#ffe3b3', 268);
    sun(c, 452, 84, 30);
    cloud(c, 110, 62, 1);
    cloud(c, 300, 44, 0.75);
    if (!D.has('cloud')) cloud(c, 196, 104, 0.6, 'rgba(255,255,255,.8)');
    bird(c, 150, 130, 1); bird(c, 196, 112, 0.8); bird(c, 392, 140, 0.9);
    // distant headland + lighthouse
    c.beginPath(); c.moveTo(0, 268); c.quadraticCurveTo(90, 196, 196, 268); c.closePath();
    c.fillStyle = '#5d8a7a'; c.fill();
    const lh = 96, ly = 214;
    rect(c, lh - 13, ly - 78, 26, 78, '#f4f1e6');
    rect(c, lh - 13, ly - 62, 26, 13, D.has('lighthouse') ? '#1b998b' : '#e4572e');
    rect(c, lh - 13, ly - 36, 26, 13, D.has('lighthouse') ? '#1b998b' : '#e4572e');
    rect(c, lh - 9, ly - 94, 18, 16, '#ffd166');
    tri(c, lh - 14, ly - 94, lh + 14, ly - 94, lh, ly - 110, '#33415e');
    rect(c, lh - 5, ly - 24, 10, 24, '#33415e');
    // sea
    const g = c.createLinearGradient(0, 268, 0, H);
    g.addColorStop(0, '#2a9d8f'); g.addColorStop(1, '#16697a');
    c.fillStyle = g; c.fillRect(0, 268, W, H - 268);
    // sun glitter path
    const r = rng(11);
    for (let i = 0; i < 46; i++) {
      const y = 276 + r() * 128, spread = 14 + (y - 268) * 0.55;
      const x = 452 + (r() - 0.5) * 2 * spread;
      line(c, x - 7 - r() * 12, y, x + 7 + r() * 12, y, 'rgba(255,220,140,.75)', 2.6);
    }
    waveBand(c, 12, 292, 26, 'rgba(255,255,255,.5)', 108);
    boat(c, 300, 322, 1.05, '#8a5a3b', '#fff6e0');
    if (!D.has('flag')) tri(c, 300, 257, 300, 272, 320, 264, '#e4572e');
    boat(c, 148, 352, 0.72, D.has('hull') ? '#7b5ea7' : '#c1443c', '#ffe9c4');
    if (!D.has('smallboat')) boat(c, 492, 356, 0.6, '#2a6f97', '#ffffff');
    // dock with crates, barrel, gull
    rect(c, 0, 384, 238, 12, '#8a5a3b');
    for (let x = 8; x < 238; x += 30) rect(c, x, 384, 3, 36, '#6b4a2f');
    rect(c, 26, 352, 34, 32, '#c98d54'); line(c, 26, 352, 60, 384, '#a06a38', 3); line(c, 60, 352, 26, 384, '#a06a38', 3);
    rect(c, 64, 362, 28, 22, '#b07a45'); line(c, 64, 373, 92, 373, '#8a5a3b', 3);
    ell(c, 196, 366, 15, 19, '#9c6642');
    line(c, 181, 358, 211, 358, '#6b4a2f', 3); line(c, 181, 374, 211, 374, '#6b4a2f', 3);
    // gull on a post
    rect(c, 128, 348, 7, 38, '#6b4a2f');
    ell(c, 132, 340, 15, 9, '#ffffff');
    circ(c, 145, 332, 7, '#ffffff');
    tri(c, 151, 332, 162, 335, 151, 338, '#f2b134');
    circ(c, 146, 331, 1.8, '#1d2440');
    if (!D.has('gullwing')) ell(c, 128, 340, 10, 5, '#cfd6e4', -0.3);
    person(c, 232, 384, 0.85, '#e4572e', '#33415e');
    line(c, 245, 356, 292, 322, '#6b4a2f', 2.4);
    line(c, 292, 322, 292, 352, 'rgba(255,255,255,.8)', 1.2);
  }

  /* =====================================================================
     Scene 2 — Bakery Window (6)
     ===================================================================== */
  function paintBakery(c, D) {
    sky(c, '#f7d9b0', '#fdeed3', 330);
    // street of shopfronts behind
    const shops = ['#e8b4a0', '#a8c3a0', '#f2d492', '#b5c7e8'];
    shops.forEach((col, i) => {
      const x = i * 140;
      rect(c, x + 4, 66, 132, 264, col);
      tri(c, x, 66, x + 140, 66, x + 70, 26, '#8a5a3b');
      rect(c, x + 18, 92, 30, 40, '#fff6e0'); rect(c, x + 92, 92, 30, 40, '#fff6e0');
      line(c, x + 33, 92, x + 33, 132, '#8a5a3b', 2); line(c, x + 107, 92, x + 107, 132, '#8a5a3b', 2);
    });
    // the bakery itself, centre stage
    rect(c, 150, 148, 260, 182, '#fff3dd');
    rect(c, 150, 148, 260, 14, '#c1443c');
    // awning stripes
    for (let i = 0; i < 10; i++) {
      const x = 158 + i * 24.4;
      c.beginPath();
      c.moveTo(x, 196); c.lineTo(x + 24.4, 196); c.lineTo(x + 20, 224); c.lineTo(x + 4, 224);
      c.closePath();
      c.fillStyle = i % 2 ? '#fff6e0' : (D.has('awning') ? '#1b998b' : '#e4572e');
      c.fill();
    }
    // sign
    rr(c, 196, 158, 168, 32, 9); c.fillStyle = '#7a4a2b'; c.fill();
    c.fillStyle = '#ffe9c4'; c.font = 'bold 21px Georgia, serif';
    c.textAlign = 'center'; c.fillText(D.has('sign') ? 'BAKERY!' : 'BAKERY', 280, 181);
    // big window with shelves of bread
    rect(c, 168, 232, 150, 84, '#bfe3ef');
    rect(c, 168, 232, 150, 84, 'rgba(255,255,255,.18)');
    line(c, 243, 232, 243, 316, '#7a4a2b', 4);
    rect(c, 168, 268, 150, 5, '#7a4a2b');
    rect(c, 168, 296, 150, 5, '#7a4a2b');
    const loaf = (x, y, s, col) => {
      ell(c, x, y, 15 * s, 9 * s, col);
      line(c, x - 7 * s, y - 5 * s, x - 3 * s, y - 1 * s, 'rgba(255,255,255,.65)', 2);
      line(c, x + 1 * s, y - 6 * s, x + 5 * s, y - 2 * s, 'rgba(255,255,255,.65)', 2);
    };
    loaf(192, 258, 1, '#e0a458'); loaf(228, 258, 1, '#c98d54');
    if (!D.has('loaf')) loaf(264, 258, 1, '#e8b06a');
    loaf(298, 258, 0.9, '#d99a4e');
    // croissants row
    [188, 216, 244, 272, 300].forEach((x, i) => {
      c.beginPath(); c.arc(x, 288, 10, Math.PI * 0.95, Math.PI * 2.05);
      c.strokeStyle = i === 2 && D.has('croissant') ? '#8a4b2a' : '#e0a458';
      c.lineWidth = 7; c.stroke();
    });
    // cakes bottom shelf
    const cake = (x, col) => {
      rect(c, x - 14, 306, 28, 10, col); rect(c, x - 11, 298, 22, 8, '#fff6e0');
      circ(c, x, 295, 4, '#c1443c');
    };
    cake(196, '#f2a7bb'); cake(243, D.has('cake') ? '#8ecae6' : '#f6c453'); cake(290, '#b5c7a0');
    // door with bell + cat in doorway
    rect(c, 336, 232, 56, 98, '#7a4a2b');
    rect(c, 344, 242, 40, 44, '#ffd98a');
    circ(c, 384, 300, 3.4, '#ffd166');
    if (!D.has('cat')) {
      ell(c, 364, 322, 13, 8, '#3a3f5c');
      circ(c, 376, 314, 7, '#3a3f5c');
      tri(c, 371, 309, 373, 301, 377, 308, '#3a3f5c');
      tri(c, 377, 308, 381, 301, 382, 309, '#3a3f5c');
      c.beginPath(); c.arc(352, 318, 9, Math.PI * 0.6, Math.PI * 1.5);
      c.strokeStyle = '#3a3f5c'; c.lineWidth = 4; c.stroke();
    }
    // pavement, planters, bicycle-ish hint, queue of customers
    rect(c, 0, 330, W, 90, '#d9c6a5');
    for (let x = 0; x < W; x += 56) line(c, x, 330, x - 18, 420, 'rgba(140,115,80,.4)', 2);
    [40, 478].forEach((x) => {
      rect(c, x, 344, 42, 26, '#a0522d');
      circ(c, x + 10, 338, 11, '#4c956c'); circ(c, x + 24, 332, 13, '#5da873'); circ(c, x + 34, 340, 10, '#4c956c');
      flower(c, x + 14, 340, 0.8, '#f2a7bb'); flower(c, x + 30, 336, 0.8, '#e4572e');
    });
    person(c, 96, 392, 1, '#1b998b', '#33415e');
    person(c, 448, 396, 1, D.has('coat') ? '#7b5ea7' : '#e4572e', '#5b4a3a', '#f2c49b', '#ffd166');
    lampPost(c, 524, 398, 0.95, false);
    bird(c, 70, 40, 0.9); bird(c, 492, 34, 0.75);
  }

  /* =====================================================================
     Scene 3 — Forest Camp (6)
     ===================================================================== */
  function paintCamp(c, D) {
    sky(c, '#2b3a67', '#7a6a9b', 300);
    starField(c, 21, 90, 210);
    moon(c, 478, 66, 26, '#f7ead1', '#3a4670');
    // far ridge + pine wall
    c.beginPath(); c.moveTo(0, 300);
    for (let x = 0; x <= W; x += 40) c.lineTo(x, 238 + Math.sin(x * 0.02) * 26);
    c.lineTo(W, 300); c.closePath(); c.fillStyle = '#31456b'; c.fill();
    const r = rng(22);
    for (let i = 0; i < 26; i++) {
      pine(c, r() * W, 262 + r() * 34, 0.55 + r() * 0.5, '#274156');
    }
    rect(c, 0, 292, W, 128, '#2e4a3a');
    grassTufts(c, 23, 330, 416, 60, '#3f6b4f');
    // big framing pines
    pine(c, 44, 356, 1.7, '#1f3d2c');
    pine(c, 522, 362, 1.85, '#1f3d2c');
    pine(c, 128, 322, 1.1, '#26503a');
    // tent
    const tx = 196, ty = 372;
    tri(c, tx - 84, ty, tx + 84, ty, tx, ty - 96, D.has('tent') ? '#e4572e' : '#f2b134');
    tri(c, tx - 30, ty, tx + 30, ty, tx, ty - 62, '#7a4a2b');
    tri(c, tx - 30, ty, tx, ty - 62, tx - 6, ty, '#5d3a20');
    line(c, tx, ty - 96, tx, ty - 118, '#d9c6a5', 3);
    if (!D.has('pennant')) tri(c, tx, ty - 118, tx, ty - 104, tx + 24, ty - 111, '#e4572e');
    line(c, tx - 84, ty, tx - 112, ty + 12, 'rgba(217,198,165,.8)', 2);
    line(c, tx + 84, ty, tx + 112, ty + 12, 'rgba(217,198,165,.8)', 2);
    // campfire with logs, stones, kettle
    const fx = 392, fy = 384;
    circ(c, fx, fy - 26, 52, 'rgba(255,170,80,.22)');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ell(c, fx + Math.cos(a) * 34, fy + Math.sin(a) * 9, 9, 6, '#8d99ae');
    }
    line(c, fx - 24, fy + 4, fx + 22, fy - 8, '#6b4a2f', 8);
    line(c, fx + 24, fy + 4, fx - 22, fy - 8, '#7a4a2b', 8);
    const flame = (x, y, s, col) => {
      c.beginPath();
      c.moveTo(x - 12 * s, y);
      c.quadraticCurveTo(x - 14 * s, y - 26 * s, x, y - 46 * s);
      c.quadraticCurveTo(x + 14 * s, y - 26 * s, x + 12 * s, y);
      c.quadraticCurveTo(x, y + 7 * s, x - 12 * s, y);
      c.fillStyle = col; c.fill();
    };
    flame(fx, fy - 4, 1, '#e4572e');
    flame(fx - 4, fy - 4, 0.68, '#f28c28');
    flame(fx + 3, fy - 4, 0.42, '#ffd166');
    const sparks = rng(24);
    for (let i = 0; i < 14; i++) {
      circ(c, fx + (sparks() - 0.5) * 56, fy - 44 - sparks() * 46, 1.8, 'rgba(255,209,102,.9)');
    }
    if (!D.has('kettle')) {
      line(c, fx - 40, fy - 2, fx - 40, fy - 62, '#5b4a3a', 4);
      line(c, fx - 40, fy - 62, fx - 6, fy - 62, '#5b4a3a', 4);
      line(c, fx - 12, fy - 62, fx - 12, fy - 44, '#5b4a3a', 2.4);
      ell(c, fx - 12, fy - 34, 13, 11, '#3a3f5c');
      tri(c, fx - 24, fy - 36, fx - 34, fy - 42, fx - 24, fy - 28, '#3a3f5c');
    }
    // log bench + mugs + guitar
    rect(c, 300, 398, 76, 13, '#7a4a2b');
    circ(c, 300, 404, 7, '#c98d54'); circ(c, 376, 404, 7, '#c98d54');
    rect(c, 316, 386, 11, 12, D.has('mug') ? '#1b998b' : '#e4572e');
    rect(c, 344, 386, 11, 12, '#f2b134');
    if (!D.has('guitar')) {
      c.save(); c.translate(452, 388); c.rotate(0.5);
      circ(c, 0, 8, 15, '#c98d54'); circ(c, 0, -6, 11, '#d9a05b');
      circ(c, 0, 0, 5.5, '#5d3a20');
      rect(c, -3.4, -42, 6.8, 34, '#7a4a2b');
      rect(c, -5, -52, 10, 12, '#5d3a20');
      c.restore();
    }
    // owl on branch, fireflies, mushrooms, backpack
    line(c, 452, 252, 540, 232, '#4a3220', 7);
    if (!D.has('owl')) {
      ell(c, 492, 228, 13, 16, '#8a6a4a');
      circ(c, 487, 220, 5.6, '#f7ead1'); circ(c, 498, 220, 5.6, '#f7ead1');
      circ(c, 487, 220, 2.4, '#1d2440'); circ(c, 498, 220, 2.4, '#1d2440');
      tri(c, 489, 226, 496, 226, 492.5, 231, '#f2b134');
    }
    const ff = rng(25);
    for (let i = 0; i < 18; i++) {
      const x = 30 + ff() * 500, y = 250 + ff() * 130;
      circ(c, x, y, 4.6, 'rgba(255,240,150,.28)');
      circ(c, x, y, 1.9, '#fff3a0');
    }
    [[86, 402], [104, 410], [486, 408]].forEach(([x, y]) => {
      rect(c, x - 3, y - 9, 6, 9, '#f7ead1');
      c.beginPath(); c.arc(x, y - 9, 10, Math.PI, 0); c.fillStyle = '#c1443c'; c.fill();
      circ(c, x - 4, y - 14, 2, '#fff'); circ(c, x + 4, y - 16, 1.7, '#fff');
    });
    rr(c, 96, 362, 34, 42, 9); c.fillStyle = '#2a6f97'; c.fill();
    rr(c, 103, 376, 20, 18, 5); c.fillStyle = '#1b998b'; c.fill();
    rect(c, 96, 356, 34, 10, '#f2b134');
  }

  /* =====================================================================
     Scene 4 — Night Market (7) · cover-shot scene: dense and colourful
     ===================================================================== */
  function paintMarket(c, D) {
    sky(c, '#232946', '#4a3a6b', 330);
    starField(c, 31, 70, 170);
    moon(c, 66, 58, 21, '#f7ead1', '#2c3157');
    // skyline
    const r = rng(32);
    for (let x = 0; x < W; x += 46) {
      const h = 90 + r() * 90;
      rect(c, x + 2, 330 - h, 42, h, '#1c2138');
      for (let wy = 330 - h + 12; wy < 318; wy += 20) {
        for (let wx = x + 9; wx < x + 38; wx += 15) {
          if (r() > 0.45) rect(c, wx, wy, 8, 11, r() > 0.3 ? '#ffd98a' : '#8ecae6');
        }
      }
    }
    rect(c, 0, 330, W, 90, '#3a3358');
    for (let x = 0; x < W; x += 64) line(c, x, 330, x - 22, 420, 'rgba(255,255,255,.08)', 2);
    // string lights across the street
    const bulbCols = ['#ffd166', '#f28c28', '#ef6f9c', '#7bd3c9'];
    const stringLights = (y, sag, seed) => {
      const rr2 = rng(seed);
      c.beginPath(); c.moveTo(-6, y);
      c.quadraticCurveTo(W / 2, y + sag * 2, W + 6, y - 8);
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2; c.stroke();
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const x = -6 + t * (W + 12);
        const yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * (y - 8);
        const col = bulbCols[Math.floor(rr2() * bulbCols.length)];
        circ(c, x, yy + 7, 9, 'rgba(255,209,102,.25)');
        circ(c, x, yy + 7, 4.4, col);
      }
    };
    stringLights(86, 26, 33);
    if (!D.has('lights')) stringLights(128, 20, 34);

    // one market stall; variant tweaks come from flags
    function stall(x, canopyA, canopyB, goods) {
      rect(c, x, 252, 148, 84, '#6b4a2f');
      rect(c, x - 4, 246, 156, 12, '#8a5a3b');
      line(c, x + 8, 252, x + 8, 196, '#5d3a20', 5);
      line(c, x + 140, 252, x + 140, 196, '#5d3a20', 5);
      for (let i = 0; i < 8; i++) {
        const sx = x - 8 + i * 20.5;
        c.beginPath();
        c.moveTo(sx, 196); c.lineTo(sx + 20.5, 196); c.lineTo(sx + 16, 222); c.lineTo(sx + 4, 222);
        c.closePath(); c.fillStyle = i % 2 ? canopyB : canopyA; c.fill();
        c.beginPath(); c.arc(sx + 10, 222, 6, 0, Math.PI); c.fill();
      }
      goods(x);
      // hanging lantern pair
      [x + 26, x + 122].forEach((lx) => {
        line(c, lx, 222, lx, 234, '#2f3550', 2);
        ell(c, lx, 246, 10, 12, '#e4572e');
        line(c, lx - 10, 246, lx + 10, 246, 'rgba(255,220,150,.8)', 2);
      });
    }
    // fruit stall (left)
    stall(18, '#e4572e', '#fff6e0', (x) => {
      const piles = [
        ['#f28c28', x + 30], ['#c1443c', x + 74], ['#f2d13c', x + 118],
      ];
      piles.forEach(([col, px], pi) => {
        const rows = pi === 1 && D.has('apples') ? 2 : 3;
        for (let row = 0; row < rows; row++) {
          for (let i = 0; i < 4 - row; i++) {
            circ(c, px - 18 + i * 13 + row * 6.5, 240 - row * 11, 7.4, col);
          }
        }
        rect(c, px - 27, 242, 54, 10, '#a06a38');
      });
      rect(c, x + 16, 282, 34, 26, '#8a5a3b');
      circ(c, x + 26, 280, 8, '#7bc950'); circ(c, x + 40, 280, 8, '#7bc950');
      rect(c, x + 98, 282, 34, 26, '#8a5a3b');
      circ(c, x + 108, 280, 8, '#ef6f9c'); circ(c, x + 122, 280, 8, '#ef6f9c');
    });
    // lantern stall (centre)
    stall(206, '#1b998b', '#fff6e0', (x) => {
      const cols = ['#e4572e', '#f2b134', '#ef6f9c', '#7bd3c9', '#f28c28'];
      for (let i = 0; i < 5; i++) {
        const lx = x + 24 + i * 26;
        if (i === 2 && D.has('lantern')) continue;
        line(c, lx, 224, lx, 238, '#2f3550', 2);
        ell(c, lx, 254, 12, 15, cols[i]);
        line(c, lx, 269, lx, 280, '#f2b134', 2.4);
        circ(c, lx, 254, 5, 'rgba(255,240,200,.75)');
      }
      [0, 1, 2, 3].forEach((i) => {
        const lx = x + 30 + i * 32;
        ell(c, lx, 306, 11, 13, cols[(i + 2) % cols.length]);
      });
      rect(c, x + 12, 318, 124, 8, '#5d3a20');
    });
    // noodle stall (right)
    stall(394, '#7b5ea7', '#fff6e0', (x) => {
      // big steaming pot
      ell(c, x + 44, 240, 27, 9, '#cfd6e4');
      c.beginPath(); c.moveTo(x + 17, 240); c.lineTo(x + 71, 240);
      c.lineTo(x + 64, 268); c.lineTo(x + 24, 268); c.closePath();
      c.fillStyle = '#8d99ae'; c.fill();
      ell(c, x + 44, 240, 23, 7, '#f6c453');
      if (!D.has('steam')) {
        c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.lineCap = 'round';
        [32, 46, 58].forEach((off) => {
          c.beginPath();
          c.moveTo(x + off, 228);
          c.quadraticCurveTo(x + off - 7, 214, x + off + 2, 202);
          c.stroke();
        });
      }
      // stacked bowls
      for (let i = 0; i < 4; i++) {
        c.beginPath(); c.arc(x + 104, 262 - i * 9, 15, 0.15 * Math.PI, 0.85 * Math.PI);
        c.strokeStyle = i === 3 && D.has('bowl') ? '#e4572e' : '#eef2f7';
        c.lineWidth = 5; c.stroke();
      }
      // menu board
      rect(c, x + 88, 282, 46, 40, '#2f3550');
      [290, 300, 310].forEach((y, i) => {
        line(c, x + 96, y, x + 126 - i * 6, y, '#ffd98a', 3);
      });
      person(c, x + 74, 322, 0.78, '#fff6e0', '#33415e', '#f2c49b', '#c1443c');
    });
    // shoppers + cat + signpost
    person(c, 182, 404, 1.02, '#f2b134', '#33415e');
    person(c, 372, 408, 1.02, D.has('jacket') ? '#1b998b' : '#ef6f9c', '#2f3550', '#c98d64');
    balloon(c, 196, 322, 0.85, '#ef6f9c');
    if (!D.has('balloon')) balloon(c, 352, 314, 0.8, '#7bd3c9');
    if (!D.has('cat')) {
      ell(c, 96, 402, 15, 9, '#e8e3d5');
      circ(c, 110, 394, 8, '#e8e3d5');
      tri(c, 104, 389, 106, 381, 110, 388, '#e8e3d5');
      tri(c, 111, 388, 115, 381, 116, 389, '#e8e3d5');
      circ(c, 112, 394, 1.7, '#1d2440');
      c.beginPath(); c.arc(82, 396, 10, Math.PI * 0.5, Math.PI * 1.4);
      c.strokeStyle = '#e8e3d5'; c.lineWidth = 4.4; c.stroke();
    }
    line(c, 540, 420, 540, 344, '#5d3a20', 6);
    rect(c, 500, 346, 44, 15, '#f2b134');
    tri(c, 544, 346, 544, 361, 556, 353.5, '#f2b134');
  }

  /* =====================================================================
     Scene 5 — Snowy Village (7)
     ===================================================================== */
  function paintSnow(c, D) {
    sky(c, '#a8c6e8', '#e8f0fa', 320);
    sun(c, 84, 72, 24, '#fff3c4');
    cloud(c, 300, 58, 0.9, 'rgba(255,255,255,.95)');
    cloud(c, 470, 96, 0.7, 'rgba(255,255,255,.9)');
    // mountains
    const peak = (x, w, h) => {
      tri(c, x, 320, x + w, 320, x + w / 2, 320 - h, '#7d9bbd');
      tri(c, x + w / 2 - w * 0.17, 320 - h * 0.68, x + w / 2 + w * 0.17, 320 - h * 0.68, x + w / 2, 320 - h, '#ffffff');
    };
    peak(-40, 300, 190); peak(180, 320, 230); peak(400, 280, 170);
    rect(c, 0, 312, W, 108, '#f4f8fd');
    ell(c, 120, 356, 190, 34, '#e6eff9');
    ell(c, 470, 388, 200, 40, '#e6eff9');
    // houses with snowy roofs + smoke
    const snowHouse = (x, y, w, h, wall, roof, smoke) => {
      house(c, x, y, w, h, wall, roof, '#5d3a20', true);
      tri(c, x - 8, y - h, x + w + 8, y - h, x + w / 2, y - h - h * 0.52, 'rgba(255,255,255,.0)');
      c.beginPath();
      c.moveTo(x - 8, y - h); c.lineTo(x + w / 2, y - h - h * 0.52); c.lineTo(x + w + 8, y - h);
      c.lineWidth = 7; c.strokeStyle = '#ffffff'; c.lineJoin = 'round'; c.stroke();
      rect(c, x + w - 26, y - h - h * 0.44, 13, 26, '#8d99ae');
      if (smoke) {
        circ(c, x + w - 18, y - h - h * 0.44 - 12, 7, 'rgba(255,255,255,.85)');
        circ(c, x + w - 12, y - h - h * 0.44 - 26, 9.5, 'rgba(255,255,255,.7)');
        circ(c, x + w - 3, y - h - h * 0.44 - 42, 12, 'rgba(255,255,255,.5)');
      }
    };
    snowHouse(36, 352, 118, 86, '#f2d492', '#c1443c', !D.has('smoke'));
    snowHouse(216, 366, 132, 96, '#f4f1e6', D.has('roof') ? '#1b998b' : '#7b5ea7', true);
    snowHouse(404, 350, 116, 82, '#e8b4a0', '#2a6f97', true);
    // pines with snow
    [[180, 368, 1.15], [380, 380, 1.3], [532, 366, 1.0], [16, 392, 1.25]].forEach(([x, y, s]) => {
      pine(c, x, y, s, '#2e5d4b');
      tri(c, x - 10 * s, y - 54 * s, x + 10 * s, y - 54 * s, x, y - 84 * s, 'rgba(255,255,255,.55)');
    });
    // snowman
    const sx = 316, sy = 402;
    circ(c, sx, sy - 16, 21, '#ffffff');
    circ(c, sx, sy - 46, 14.5, '#ffffff');
    circ(c, sx - 5, sy - 50, 2, '#1d2440'); circ(c, sx + 5, sy - 50, 2, '#1d2440');
    tri(c, sx, sy - 45, sx + (D.has('carrot') ? -19 : 19), sy - 42, sx, sy - 40, '#f28c28');
    line(c, sx - 14, sy - 38, sx - 32, sy - 54, '#7a4a2b', 3.4);
    line(c, sx + 14, sy - 38, sx + 31, sy - 50, '#7a4a2b', 3.4);
    rect(c, sx - 13, sy - 36, 26, 7, D.has('scarf') ? '#1b998b' : '#e4572e');
    rect(c, sx + 4, sy - 30, 8, 17, D.has('scarf') ? '#1b998b' : '#e4572e');
    circ(c, sx, sy - 22, 2.4, '#1d2440'); circ(c, sx, sy - 13, 2.4, '#1d2440');
    if (!D.has('hat')) {
      rect(c, sx - 14, sy - 62, 28, 5, '#2f3550');
      rect(c, sx - 9.5, sy - 78, 19, 17, '#2f3550');
      rect(c, sx - 9.5, sy - 66, 19, 4.4, '#e4572e');
    }
    // sled + kid + dog
    line(c, 96, 404, 152, 404, '#c1443c', 4.4);
    line(c, 104, 404, 104, 392, '#8a5a3b', 4); line(c, 142, 404, 142, 392, '#8a5a3b', 4);
    rect(c, 96, 386, 56, 7, '#c98d54');
    person(c, 124, 388, 0.82, '#e4572e', '#33415e', '#f2c49b', '#f2b134');
    if (!D.has('dog')) {
      ell(c, 428, 398, 16, 9, '#c98d54');
      circ(c, 443, 390, 8, '#c98d54');
      ell(c, 439, 385, 4, 7, '#8a5a3b');
      circ(c, 446, 389, 1.7, '#1d2440');
      line(c, 413, 394, 404, 384, '#c98d54', 4);
      line(c, 420, 405, 420, 414, '#a06a38', 4); line(c, 436, 405, 436, 414, '#a06a38', 4);
    }
    // falling snow + footprints
    const r = rng(41);
    for (let i = 0; i < 110; i++) {
      circ(c, r() * W, r() * H, 1.4 + r() * 2.2, 'rgba(255,255,255,.92)');
    }
    for (let i = 0; i < 7; i++) {
      ell(c, 210 + i * 17, 402 + (i % 2) * 7, 5, 3, 'rgba(160,185,215,.65)', 0.4);
    }
    lampPost(c, 196, 396, 0.9, true);
    lampPost(c, 500, 404, 0.9, !D.has('lamp'));
  }

  /* =====================================================================
     Scene 6 — Desert Caravan (8)
     ===================================================================== */
  function paintDesert(c, D) {
    sky(c, '#f7b267', '#fdeed3', 300);
    sun(c, 96, 78, 34, '#ffdf8e');
    cloud(c, 360, 60, 0.8, 'rgba(255,246,224,.9)');
    if (!D.has('cloud')) cloud(c, 478, 110, 0.55, 'rgba(255,246,224,.8)');
    bird(c, 250, 84, 1, '#8a5a3b'); bird(c, 300, 66, 0.8, '#8a5a3b');
    // dunes
    const dune = (y, amp, col, phase) => {
      c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) c.lineTo(x, y + Math.sin(x * 0.011 + phase) * amp);
      c.lineTo(W, H); c.closePath(); c.fillStyle = col; c.fill();
    };
    dune(268, 26, '#eec27f', 1.2);
    dune(316, 22, '#e5ac5e', 3.4);
    dune(368, 16, '#d99a4e', 5.1);
    // pyramid + ruins column
    tri(c, 356, 292, 540, 292, 448, 168, '#e8c184');
    tri(c, 448, 168, 540, 292, 448, 292, '#d9ab68');
    line(c, 398, 238, 500, 238, 'rgba(160,106,56,.5)', 2.4);
    line(c, 380, 264, 518, 264, 'rgba(160,106,56,.5)', 2.4);
    rect(c, 52, 238, 17, 62, '#e8dcc0');
    rect(c, 46, 230, 29, 10, '#d9c6a5');
    rect(c, 46, 298, 29, 9, '#d9c6a5');
    line(c, 60, 244, 60, 294, 'rgba(160,140,100,.6)', 2.4);
    // oasis pool + palms
    ell(c, 128, 386, 86, 21, '#57b8c9');
    ell(c, 128, 382, 74, 16, '#7fd1dd');
    waveBand(c, 51, 378, 7, 'rgba(255,255,255,.75)', 12);
    const palm = (x, y, s, lean) => {
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(x + lean * 14 * s, y - 52 * s, x + lean * 30 * s, y - 92 * s);
      c.strokeStyle = '#8a5a3b'; c.lineWidth = 8 * s; c.lineCap = 'round'; c.stroke();
      const tx = x + lean * 30 * s, ty = y - 92 * s;
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.08 + i * 0.14);
        c.beginPath(); c.moveTo(tx, ty);
        c.quadraticCurveTo(
          tx + Math.cos(a) * 40 * s, ty - Math.sin(a) * 34 * s - 8 * s,
          tx + Math.cos(a) * 58 * s, ty - Math.sin(a) * 30 * s + 18 * s);
        c.strokeStyle = '#2e8b57'; c.lineWidth = 5 * s; c.stroke();
      }
      circ(c, tx - 6 * s, ty + 7 * s, 5.4 * s, '#8a5a3b');
      circ(c, tx + 6 * s, ty + 7 * s, 5.4 * s, '#8a5a3b');
    };
    palm(48, 392, 1, 1);
    palm(216, 388, 0.88, -1);
    if (!D.has('palm')) palm(158, 374, 0.62, 1);
    // cacti
    const cactus = (x, y, s, flowerOn) => {
      rr(c, x - 9 * s, y - 62 * s, 18 * s, 62 * s, 9 * s); c.fillStyle = '#3d9970'; c.fill();
      rr(c, x - 26 * s, y - 46 * s, 11 * s, 26 * s, 5.5 * s); c.fill();
      rect(c, x - 26 * s, y - 30 * s, 17 * s, 10 * s, '#3d9970');
      rr(c, x + 15 * s, y - 54 * s, 11 * s, 30 * s, 5.5 * s); c.fill();
      rect(c, x + 9 * s, y - 34 * s, 17 * s, 10 * s, '#3d9970');
      if (flowerOn) flower(c, x, y - 62 * s, 0.9, '#ef6f9c');
    };
    cactus(516, 398, 0.95, !D.has('cactusflower'));
    cactus(300, 342, 0.55, false);
    // camels
    const camel = (x, y, s, blanket, rider) => {
      ell(c, x, y - 44 * s, 34 * s, 17 * s, '#d9a05b');
      circ(c, x - 12 * s, y - 60 * s, 13 * s, '#d9a05b');
      circ(c, x + 13 * s, y - 60 * s, 13 * s, '#d9a05b');
      rr(c, x - 20 * s, y - 66 * s, 40 * s, 16 * s, 5 * s); c.fillStyle = blanket; c.fill();
      // neck + head
      c.beginPath(); c.moveTo(x + 28 * s, y - 52 * s);
      c.quadraticCurveTo(x + 44 * s, y - 78 * s, x + 40 * s, y - 94 * s);
      c.strokeStyle = '#d9a05b'; c.lineWidth = 13 * s; c.lineCap = 'round'; c.stroke();
      ell(c, x + 46 * s, y - 96 * s, 13 * s, 8 * s, '#d9a05b');
      circ(c, x + 44 * s, y - 99 * s, 2 * s, '#1d2440');
      tri(c, x + 36 * s, y - 103 * s, x + 40 * s, y - 111 * s, x + 42 * s, y - 102 * s, '#c98d54');
      // legs + tail
      [[-24, 0], [-12, 4], [16, 4], [27, 0]].forEach(([off, lift]) => {
        line(c, x + off * s, y - 32 * s, x + (off + 2) * s, y - lift * s, '#c98d54', 7 * s);
      });
      c.beginPath(); c.moveTo(x - 34 * s, y - 50 * s);
      c.quadraticCurveTo(x - 44 * s, y - 34 * s, x - 40 * s, y - 20 * s);
      c.strokeStyle = '#c98d54'; c.lineWidth = 4.4 * s; c.stroke();
      if (rider) person(c, x, y - 58 * s, 0.8 * s, '#fff6e0', '#7b5ea7', '#c98d64', '#e4572e');
    };
    camel(330, 392, 1, D.has('blanket') ? '#1b998b' : '#c1443c', true);
    camel(452, 404, 0.82, '#2a6f97', false);
    if (!D.has('jug')) {
      ell(c, 420, 352, 10, 13, '#a0522d');
      rect(c, 415, 334, 10, 8, '#8a5a3b');
    }
    // tent + campfire pot + footprints + rocks
    tri(c, 236, 330, 316, 330, 276, 272, '#f4ead2');
    tri(c, 258, 330, 294, 330, 276, 292, '#7a4a2b');
    line(c, 276, 272, 276, 256, '#8a5a3b', 3);
    if (!D.has('tentflag')) tri(c, 276, 256, 276, 267, 294, 261.5, '#1b998b');
    const r = rng(52);
    for (let i = 0; i < 16; i++) {
      ell(c, r() * W, 330 + r() * 82, 4 + r() * 8, 3 + r() * 4, 'rgba(160,106,56,.55)');
    }
    for (let i = 0; i < 6; i++) {
      ell(c, 250 + i * 22, 408 + (i % 2) * 6, 6, 3.4, 'rgba(150,100,50,.6)', 0.3);
    }
    if (!D.has('scorpion')) {
      ell(c, 500, 352, 10, 6, '#5d3a20');
      c.beginPath(); c.arc(488, 344, 9, Math.PI * 0.9, Math.PI * 1.9);
      c.strokeStyle = '#5d3a20'; c.lineWidth = 3.6; c.stroke();
      circ(c, 512, 346, 4.6, '#5d3a20'); circ(c, 512, 358, 4.6, '#5d3a20');
    }
  }

  /* =====================================================================
     Scene 7 — Coral Reef (8)
     ===================================================================== */
  function paintReef(c, D) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#57b8c9'); g.addColorStop(0.55, '#1f7a9e'); g.addColorStop(1, '#14506e');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // god rays
    c.fillStyle = 'rgba(255,255,255,.13)';
    [[60, 90], [210, 70], [380, 100]].forEach(([x, w]) => {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0);
      c.lineTo(x + w + 90, H); c.lineTo(x + 40, H); c.closePath(); c.fill();
    });
    // sandy floor + rocks
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 28) c.lineTo(x, 372 + Math.sin(x * 0.02) * 10);
    c.lineTo(W, H); c.closePath(); c.fillStyle = '#e8d9ae'; c.fill();
    ell(c, 70, 392, 74, 30, '#5d7a8a');
    ell(c, 500, 396, 84, 34, '#52707f');
    ell(c, 300, 408, 90, 26, '#68879a');
    // corals
    const branchCoral = (x, y, s, col) => {
      c.strokeStyle = col; c.lineCap = 'round';
      const branch = (bx, by, ang, len, wdt, depth) => {
        if (depth === 0 || len < 6) { circ(c, bx, by, wdt * 0.7, col); return; }
        const nx = bx + Math.cos(ang) * len, ny = by + Math.sin(ang) * len;
        c.lineWidth = wdt;
        c.beginPath(); c.moveTo(bx, by); c.lineTo(nx, ny); c.stroke();
        branch(nx, ny, ang - 0.42, len * 0.74, wdt * 0.72, depth - 1);
        branch(nx, ny, ang + 0.38, len * 0.74, wdt * 0.72, depth - 1);
      };
      branch(x, y, -Math.PI / 2, 30 * s, 8 * s, 4);
    };
    branchCoral(66, 384, 1, D.has('coral') ? '#7b5ea7' : '#ef6f9c');
    branchCoral(512, 388, 0.85, '#f28c28');
    branchCoral(452, 404, 0.6, '#ef6f9c');
    // anemone + seaweed + starfish + shells
    const anemone = (x, y, col) => {
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * (0.08 + i * 0.07);
        c.beginPath(); c.moveTo(x, y);
        c.quadraticCurveTo(x + Math.cos(a) * 20, y - Math.sin(a) * 22, x + Math.cos(a) * 27, y - Math.sin(a) * 30);
        c.strokeStyle = col; c.lineWidth = 4.4; c.lineCap = 'round'; c.stroke();
        circ(c, x + Math.cos(a) * 27, y - Math.sin(a) * 30, 3, col);
      }
    };
    anemone(150, 396, '#b388eb');
    if (!D.has('anemone')) anemone(392, 402, '#7bd3c9');
    const weed = (x, y, h, col, phase) => {
      c.beginPath(); c.moveTo(x, y);
      c.bezierCurveTo(x + 14, y - h * 0.35, x - 14, y - h * 0.65, x + Math.sin(phase) * 12, y - h);
      c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
    };
    weed(24, 404, 120, '#2e8b57', 1); weed(42, 408, 92, '#3da873', 2.4);
    weed(536, 406, 132, '#2e8b57', 0.4); weed(518, 410, 96, '#3da873', 1.8);
    weed(248, 412, 74, '#2e8b57', 3);
    const starfish = (x, y, s, col) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rad = i % 2 ? 8 * s : 18 * s;
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath(); c.fillStyle = col; c.fill();
      circ(c, x, y, 3 * s, 'rgba(255,255,255,.7)');
    };
    starfish(210, 398, 1, '#f28c28');
    if (!D.has('starfish')) starfish(330, 406, 0.8, '#ef6f9c');
    // treasure chest
    rect(c, 262, 356, 58, 34, '#7a4a2b');
    c.beginPath(); c.arc(291, 356, 29, Math.PI, 0); c.fillStyle = '#8a5a3b'; c.fill();
    rect(c, 286, 330, 10, 60, '#f2b134');
    circ(c, 291, 362, 6, '#ffd166');
    if (!D.has('coins')) {
      circ(c, 246, 392, 7, '#ffd166'); circ(c, 262, 398, 7, '#f2b134');
      circ(c, 336, 394, 7, '#ffd166'); circ(c, 322, 400, 6, '#f2b134');
    }
    // turtle
    const tx = 408, ty = 128;
    ell(c, tx, ty, 42, 27, '#4c956c');
    ell(c, tx, ty - 3, 33, 20, '#5da873');
    [[-14, -8], [12, -10], [0, 8], [-20, 6], [20, 5]].forEach(([ox, oy]) => {
      circ(c, tx + ox, ty + oy, 7.5, '#3d7a56');
    });
    circ(c, tx + 48, ty - 6, 11, '#7bc950');
    circ(c, tx + 52, ty - 9, 2.2, '#1d2440');
    ell(c, tx - 34, ty + 22, 15, 7, '#7bc950', 0.7);
    ell(c, tx + 30, ty + 24, 15, 7, '#7bc950', -0.6);
    if (!D.has('flipper')) ell(c, tx - 40, ty - 16, 14, 6.4, '#7bc950', -0.8);
    // fish school + clownfish + angelfish + seahorse + octopus
    fish(c, 120, 110, 0.95, '#f6c453', '#e4572e', false);
    fish(c, 178, 142, 0.8, '#f6c453', '#e4572e', false);
    fish(c, 96, 164, 0.72, '#f6c453', '#e4572e', false);
    if (!D.has('school')) fish(c, 214, 96, 0.66, '#f6c453', '#e4572e', false);
    fish(c, 300, 196, 1.05, D.has('clown') ? '#57b8c9' : '#f28c28', '#ffffff', true);
    line(c, 306, 184, 306, 208, '#ffffff', 6);
    ell(c, 150, 252, 17, 24, '#7b5ea7');
    tri(c, 136, 252, 116, 232, 116, 272, '#5e4785');
    tri(c, 150, 228, 164, 210, 168, 234, '#b388eb');
    circ(c, 158, 246, 2.6, '#ffffff');
    if (!D.has('seahorse')) {
      c.beginPath();
      c.moveTo(474, 236);
      c.quadraticCurveTo(496, 258, 482, 282);
      c.quadraticCurveTo(470, 300, 486, 308);
      c.strokeStyle = '#f2b134'; c.lineWidth = 11; c.lineCap = 'round'; c.stroke();
      circ(c, 472, 230, 10, '#f2b134');
      tri(c, 464, 228, 448, 234, 464, 238, '#f2b134');
      tri(c, 478, 218, 486, 204, 490, 220, '#f28c28');
      circ(c, 470, 228, 2.2, '#1d2440');
    }
    // octopus peeking from rock
    circ(c, 96, 356, 21, '#ef6f9c');
    circ(c, 88, 352, 3.4, '#1d2440'); circ(c, 104, 352, 3.4, '#1d2440');
    c.beginPath(); c.arc(96, 360, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    c.strokeStyle = '#c24b78'; c.lineWidth = 2.6; c.stroke();
    [-24, -8, 10, 25].forEach((off) => {
      c.beginPath(); c.moveTo(96 + off, 372);
      c.quadraticCurveTo(96 + off * 1.5, 386, 96 + off * 1.25, 396);
      c.strokeStyle = '#ef6f9c'; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
    });
    // bubbles
    const r = rng(61);
    for (let i = 0; i < 34; i++) {
      const x = r() * W, y = r() * 340, rad = 2 + r() * 5;
      c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1.6; c.stroke();
      circ(c, x - rad * 0.35, y - rad * 0.35, rad * 0.28, 'rgba(255,255,255,.8)');
    }
    if (!D.has('jelly')) {
      c.beginPath(); c.arc(496, 84, 24, Math.PI, 0); c.fillStyle = 'rgba(239,111,156,.75)'; c.fill();
      [-16, -6, 5, 15].forEach((off) => {
        c.beginPath(); c.moveTo(496 + off, 84);
        c.quadraticCurveTo(496 + off + 7, 108, 496 + off - 3, 130);
        c.strokeStyle = 'rgba(239,111,156,.75)'; c.lineWidth = 4; c.stroke();
      });
    }
  }

  /* =====================================================================
     Scene 8 — Rooftop Garden (8)
     ===================================================================== */
  function paintRooftop(c, D) {
    sky(c, '#8ecae6', '#e8f6fb', 250);
    sun(c, 496, 62, 26);
    cloud(c, 120, 56, 0.9); cloud(c, 330, 40, 0.65);
    bird(c, 220, 92, 0.9); bird(c, 268, 76, 0.7);
    // city skyline
    const r = rng(71);
    for (let x = -6; x < W; x += 52) {
      const h = 70 + r() * 110;
      rect(c, x, 252 - h, 46, h, ['#b5c7e8', '#a8bfd8', '#c3d4ea'][Math.floor(r() * 3)]);
      for (let wy = 252 - h + 10; wy < 240; wy += 17) {
        for (let wx = x + 7; wx < x + 38; wx += 14) {
          if (r() > 0.4) rect(c, wx, wy, 8, 10, r() > 0.25 ? '#fff3c4' : '#7d9bbd');
        }
      }
    }
    // water tower on a neighbour roof
    rect(c, 452, 168, 54, 44, '#a0522d');
    tri(c, 446, 168, 512, 168, 479, 138, '#7a4a2b');
    line(c, 460, 212, 452, 252, '#6b4a2f', 5); line(c, 498, 212, 506, 252, '#6b4a2f', 5);
    // our roof deck
    rect(c, 0, 252, W, 168, '#c98d54');
    for (let y = 268; y < H; y += 22) line(c, 0, y, W, y, 'rgba(122,74,43,.45)', 2.4);
    rect(c, 0, 252, W, 12, '#a06a38');
    // railing
    for (let x = 10; x < W; x += 34) rect(c, x, 222, 4, 34, '#5d6b82');
    rect(c, 0, 220, W, 5, '#5d6b82');
    // planter boxes with vegetables
    const planter = (x, y, w, crop) => {
      rect(c, x, y, w, 30, '#8a5a3b');
      line(c, x, y + 10, x + w, y + 10, '#6b4a2f', 2.4);
      crop(x, y);
    };
    planter(26, 356, 150, (x, y) => {
      for (let i = 0; i < 4; i++) {
        const px = x + 22 + i * 36;
        line(c, px, y, px, y - 44, '#2e7d4f', 3.4);
        circ(c, px - 10, y - 30, 10, '#4c956c'); circ(c, px + 10, y - 38, 10, '#5da873');
        circ(c, px, y - 50, 11, '#4c956c');
        if (!(i === 2 && D.has('tomato'))) {
          circ(c, px - 8, y - 24, 6.4, '#e4572e');
          circ(c, px + 9, y - 34, 6.4, '#c1443c');
        }
      }
    });
    planter(384, 356, 150, (x, y) => {
      for (let i = 0; i < 5; i++) {
        const px = x + 18 + i * 30;
        flower(c, px, y + 2, 1.5, ['#ef6f9c', '#f2b134', '#b388eb', '#e4572e', '#7bd3c9'][i]);
      }
    });
    // potted lemon tree
    rect(c, 238, 344, 52, 42, '#a0522d');
    rect(c, 232, 336, 64, 12, '#8a4b2a');
    line(c, 264, 336, 264, 288, '#7a4a2b', 7);
    circ(c, 264, 258, 40, '#3d8b57');
    circ(c, 232, 278, 27, '#4c956c'); circ(c, 298, 278, 27, '#4c956c');
    [[246, 246], [282, 240], [264, 272], [238, 284], [292, 286], [256, 228]].forEach(([x, y], i) => {
      if (i === 3 && D.has('lemon')) return;
      circ(c, x, y, 7.4, '#f2d13c');
      circ(c, x - 2, y - 2, 2.2, 'rgba(255,255,255,.7)');
    });
    // beehive + bees
    rr(c, 96, 282, 46, 15, 6); c.fillStyle = '#f2b134'; c.fill();
    rr(c, 92, 296, 54, 15, 6); c.fill();
    rr(c, 96, 310, 46, 15, 6); c.fill();
    rect(c, 110, 318, 18, 7, '#7a4a2b');
    const bee = (x, y) => {
      ell(c, x, y, 7, 5, '#f6c453');
      line(c, x - 2, y - 4.4, x - 2, y + 4.4, '#1d2440', 2.6);
      line(c, x + 2.6, y - 4.4, x + 2.6, y + 4.4, '#1d2440', 2.6);
      ell(c, x, y - 7, 6, 3.4, 'rgba(255,255,255,.75)');
    };
    bee(168, 272); bee(196, 300);
    if (!D.has('bee')) bee(78, 258);
    // deck chair + parasol + lemonade
    line(c, 420, 300, 420, 222, '#8a5a3b', 5);
    c.beginPath(); c.arc(420, 226, 62, Math.PI, 0); c.closePath();
    c.fillStyle = D.has('parasol') ? '#1b998b' : '#ef6f9c'; c.fill();
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.moveTo(420, 226);
      c.arc(420, 226, 62, Math.PI + i * (Math.PI / 4), Math.PI + (i + 0.5) * (Math.PI / 4));
      c.closePath(); c.fillStyle = 'rgba(255,246,224,.85)'; c.fill();
    }
    c.beginPath();
    c.moveTo(392, 338); c.lineTo(438, 300); c.lineTo(452, 308); c.lineTo(414, 346);
    c.closePath(); c.fillStyle = '#7bd3c9'; c.fill();
    line(c, 396, 346, 388, 366, '#5d6b82', 4.4);
    line(c, 446, 330, 454, 366, '#5d6b82', 4.4);
    rect(c, 462, 330, 30, 6, '#8a5a3b');
    line(c, 468, 336, 468, 362, '#8a5a3b', 4); line(c, 486, 336, 486, 362, '#8a5a3b', 4);
    if (!D.has('lemonade')) {
      rect(c, 470, 312, 13, 18, 'rgba(255,240,180,.9)');
      line(c, 480, 312, 487, 300, '#e4572e', 2.6);
      circ(c, 476, 312, 4.6, '#f2d13c');
    }
    // watering can, cat asleep, string of flags, hose coil
    rr(c, 196, 368, 34, 24, 5); c.fillStyle = '#2a6f97'; c.fill();
    line(c, 196, 376, 176, 362, '#2a6f97', 6);
    circ(c, 174, 361, 6, '#57b8c9');
    c.beginPath(); c.arc(213, 368, 12, Math.PI, 0);
    c.strokeStyle = '#2a6f97'; c.lineWidth = 4.4; c.stroke();
    if (!D.has('cat')) {
      ell(c, 330, 384, 24, 11, '#e8a87c');
      circ(c, 352, 378, 10, '#e8a87c');
      tri(c, 345, 371, 347, 362, 352, 370, '#e8a87c');
      tri(c, 353, 370, 358, 362, 359, 371, '#e8a87c');
      line(c, 346, 379, 351, 379, '#7a4a2b', 2);
      c.beginPath(); c.arc(308, 380, 12, Math.PI * 0.4, Math.PI * 1.3);
      c.strokeStyle = '#e8a87c'; c.lineWidth = 5.4; c.stroke();
    }
    bunting(c, 8, 196, 250, 210, 30, ['#e4572e', '#f2b134', '#1b998b', '#ef6f9c'], 72);
    if (!D.has('bunting')) bunting(c, 310, 210, 552, 196, 30, ['#7bd3c9', '#f2b134', '#e4572e', '#b388eb'], 73);
    c.beginPath(); c.arc(52, 318, 17, 0, Math.PI * 2);
    c.strokeStyle = '#2e8b57'; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.arc(52, 318, 9, 0, Math.PI * 2); c.stroke();
    // gardener with hat
    person(c, 158, 352, 0.95, '#f2b134', '#2e7d4f', '#c98d64', D.has('hat') ? '#e4572e' : '#f7ead1');
  }

  /* =====================================================================
     Scene 9 — Library Nook (9)
     ===================================================================== */
  function paintLibrary(c, D) {
    rect(c, 0, 0, W, H, '#5d4a63');
    rect(c, 0, 348, W, 72, '#7a5a44');
    for (let x = 0; x < W; x += 70) line(c, x, 348, x - 26, 420, 'rgba(60,40,26,.5)', 2.4);
    // arched window with night sky
    c.beginPath();
    c.moveTo(228, 268); c.lineTo(228, 108);
    c.arc(280, 108, 52, Math.PI, 0);
    c.lineTo(332, 268); c.closePath();
    c.fillStyle = '#232946'; c.fill();
    c.save(); c.clip();
    starField(c, 81, 46, 250);
    moon(c, 306, 96, 17, '#f7ead1', '#232946');
    ell(c, 280, 292, 90, 34, '#31456b');
    c.restore();
    c.beginPath();
    c.moveTo(228, 268); c.lineTo(228, 108); c.arc(280, 108, 52, Math.PI, 0); c.lineTo(332, 268);
    c.strokeStyle = '#c98d54'; c.lineWidth = 7; c.stroke();
    line(c, 280, 58, 280, 268, '#c98d54', 5);
    line(c, 228, 176, 332, 176, '#c98d54', 5);
    // curtains
    const curtain = (x, flip) => {
      c.beginPath();
      c.moveTo(x, 52);
      c.quadraticCurveTo(x + flip * 34, 150, x + flip * 12, 262);
      c.lineTo(x - flip * 16, 262);
      c.quadraticCurveTo(x - flip * 6, 150, x - flip * 18, 52);
      c.closePath(); c.fillStyle = D.has('curtain') ? '#1b998b' : '#8e3b5c'; c.fill();
    };
    curtain(224, 1); curtain(336, -1);
    line(c, 196, 48, 364, 48, '#c98d54', 5);
    circ(c, 194, 48, 6, '#f2b134'); circ(c, 366, 48, 6, '#f2b134');
    // bookcases both sides
    const bookcase = (x, seed, special) => {
      rect(c, x, 44, 168, 304, '#6b4a2f');
      rect(c, x + 8, 52, 152, 288, '#54382a');
      const r = rng(seed);
      const cols = ['#c1443c', '#2a6f97', '#1b998b', '#f2b134', '#7b5ea7', '#e4572e', '#4c956c', '#ef6f9c'];
      for (let shelf = 0; shelf < 4; shelf++) {
        const sy = 120 + shelf * 72;
        rect(c, x + 8, sy, 152, 7, '#6b4a2f');
        let bx = x + 14;
        while (bx < x + 146) {
          const bw = 11 + r() * 9, bh = 42 + r() * 16;
          if (r() > 0.9) { bx += 14; continue; }
          rect(c, bx, sy - bh, bw, bh, cols[Math.floor(r() * cols.length)]);
          rect(c, bx + 2, sy - bh + 6, bw - 4, 3, 'rgba(255,240,200,.75)');
          bx += bw + 2.4;
        }
      }
      if (special) special(x);
    };
    bookcase(14, 82, (x) => {
      // globe on second shelf
      circ(c, x + 128, 168, 21, '#57b8c9');
      ell(c, x + 120, 160, 11, 7, '#4c956c', 0.5);
      ell(c, x + 138, 178, 9, 6, '#4c956c', -0.4);
      c.beginPath(); c.arc(x + 128, 168, 24, Math.PI * 0.15, Math.PI * 1.15);
      c.strokeStyle = '#c98d54'; c.lineWidth = 3.4; c.stroke();
      line(c, x + 128, 192, x + 128, 200, '#c98d54', 4.4);
      if (!D.has('owlbook')) {
        // owl bookend
        ell(c, x + 36, 318, 13, 17, '#8a6a4a');
        circ(c, x + 31, 310, 5.4, '#f7ead1'); circ(c, x + 41, 310, 5.4, '#f7ead1');
        circ(c, x + 31, 310, 2.3, '#1d2440'); circ(c, x + 41, 310, 2.3, '#1d2440');
      }
    });
    bookcase(378, 83, (x) => {
      // hourglass + plant + leaning ladder book
      if (!D.has('hourglass')) {
        rect(c, x + 116, 84, 26, 5, '#c98d54');
        rect(c, x + 116, 116, 26, 5, '#c98d54');
        tri(c, x + 119, 89, x + 139, 89, x + 129, 103, 'rgba(200,230,240,.85)');
        tri(c, x + 119, 116, x + 139, 116, x + 129, 103, 'rgba(200,230,240,.85)');
        tri(c, x + 122, 116, x + 136, 116, x + 129, 108, '#f2b134');
      }
      rect(c, x + 24, 176, 24, 20, '#a0522d');
      circ(c, x + 36, 162, 15, '#4c956c');
      circ(c, x + 24, 170, 10, '#5da873'); circ(c, x + 48, 170, 10, '#5da873');
      c.save(); c.translate(x + 128, 318); c.rotate(D.has('leanbook') ? 0 : -0.28);
      rect(c, -9, -52, 18, 52, '#c1443c');
      rect(c, -6, -46, 12, 4, 'rgba(255,240,200,.8)');
      c.restore();
    });
    // armchair + reader + lamp + rug + tea
    ell(c, 280, 392, 118, 24, '#8e3b5c');
    ell(c, 280, 392, 92, 17, '#a34a6e');
    rr(c, 222, 268, 116, 84, 22); c.fillStyle = D.has('chair') ? '#2a6f97' : '#b3543f'; c.fill();
    rr(c, 210, 300, 34, 56, 15); c.fillStyle = D.has('chair') ? '#22607f' : '#9c4834'; c.fill();
    rr(c, 316, 300, 34, 56, 15); c.fill();
    rr(c, 234, 322, 92, 30, 12); c.fillStyle = 'rgba(255,240,200,.28)'; c.fill();
    // reader with open book
    circ(c, 280, 282, 15, '#f2c49b');
    c.beginPath(); c.arc(280, 276, 15.5, Math.PI * 1.02, Math.PI * 2.02);
    c.fillStyle = '#4a3220'; c.fill();
    rr(c, 258, 296, 44, 40, 12); c.fillStyle = '#1b998b'; c.fill();
    c.beginPath();
    c.moveTo(280, 318); c.quadraticCurveTo(258, 308, 244, 316);
    c.lineTo(244, 338); c.quadraticCurveTo(262, 330, 280, 340);
    c.quadraticCurveTo(298, 330, 316, 338); c.lineTo(316, 316);
    c.quadraticCurveTo(302, 308, 280, 318);
    c.fillStyle = '#fff6e0'; c.fill();
    line(c, 280, 318, 280, 340, '#c9b896', 2);
    [322, 329].forEach((y) => {
      line(c, 252, y, 272, y - 3, '#b8a888', 2);
      line(c, 288, y - 3, 308, y, '#b8a888', 2);
    });
    if (!D.has('glasses')) {
      c.beginPath(); c.arc(274, 284, 6, 0, Math.PI * 2);
      c.strokeStyle = '#2f3550'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.arc(287, 284, 6, 0, Math.PI * 2); c.stroke();
    }
    // floor lamp
    line(c, 386, 392, 386, 292, '#2f3550', 5);
    ell(c, 386, 394, 20, 5, '#2f3550');
    circ(c, 386, 272, 30, 'rgba(255,209,102,.28)');
    tri(c, 364, 288, 408, 288, 396, 252, D.has('lampshade') ? '#ef6f9c' : '#f2b134');
    tri(c, 364, 288, 396, 252, 376, 252, 'rgba(255,255,255,.25)');
    // side table with teapot + cup + stacked books
    rect(c, 138, 340, 62, 8, '#6b4a2f');
    line(c, 146, 348, 146, 390, '#6b4a2f', 5); line(c, 192, 348, 192, 390, '#6b4a2f', 5);
    if (!D.has('teapot')) {
      ell(c, 160, 326, 17, 13, '#2a6f97');
      tri(c, 145, 322, 132, 314, 146, 332, '#2a6f97');
      c.beginPath(); c.arc(178, 324, 8, -1.2, 1.2);
      c.strokeStyle = '#2a6f97'; c.lineWidth = 4; c.stroke();
      circ(c, 160, 312, 4.4, '#f2b134');
    }
    rect(c, 182, 328, 14, 11, '#fff6e0');
    c.beginPath(); c.arc(198, 333, 5, -1.2, 1.2);
    c.strokeStyle = '#fff6e0'; c.lineWidth = 3; c.stroke();
    rect(c, 96, 372, 46, 11, '#7b5ea7');
    rect(c, 100, 361, 40, 11, '#c1443c');
    rect(c, 105, 350, 32, 11, '#1b998b');
    // sleeping cat on rug + wall clock
    if (!D.has('cat')) {
      ell(c, 392, 396, 22, 10, '#3a3f5c');
      circ(c, 412, 390, 9.5, '#3a3f5c');
      tri(c, 405, 384, 407, 375, 412, 383, '#3a3f5c');
      tri(c, 413, 383, 418, 375, 419, 384, '#3a3f5c');
    }
    circ(c, 280, 30, 0.1, 'rgba(0,0,0,0)');
    circ(c, 196, 84, 19, '#fff6e0');
    c.beginPath(); c.arc(196, 84, 19, 0, Math.PI * 2);
    c.strokeStyle = '#c98d54'; c.lineWidth = 4.4; c.stroke();
    line(c, 196, 84, 196, 72, '#2f3550', 3.4);
    line(c, 196, 84, 196 + (D.has('clock') ? -10 : 10), 90, '#2f3550', 3);
  }

  /* =====================================================================
     Scene 10 — Train Station (9)
     ===================================================================== */
  function paintStation(c, D) {
    sky(c, '#f7c59f', '#fdeed3', 300);
    sun(c, 84, 70, 27);
    cloud(c, 300, 54, 0.85); cloud(c, 478, 88, 0.65);
    // hills + signal gantry
    c.beginPath(); c.moveTo(0, 300);
    c.quadraticCurveTo(140, 216, 300, 282);
    c.quadraticCurveTo(430, 226, 560, 286);
    c.lineTo(560, 300); c.closePath(); c.fillStyle = '#7a9b76'; c.fill();
    // station building
    rect(c, 330, 168, 210, 132, '#f4ead2');
    tri(c, 318, 168, 552, 168, 435, 112, '#8a4b2a');
    rect(c, 330, 168, 210, 12, '#c1443c');
    rr(c, 378, 186, 114, 30, 7); c.fillStyle = '#2f3550'; c.fill();
    c.fillStyle = '#ffd98a'; c.font = 'bold 19px Georgia, serif'; c.textAlign = 'center';
    c.fillText(D.has('sign') ? 'STATION!' : 'STATION', 435, 207);
    [352, 402, 472].forEach((x) => {
      rect(c, x, 232, 34, 44, '#bfe3ef');
      line(c, x + 17, 232, x + 17, 276, '#8a5a3b', 3);
    });
    rect(c, 424, 248, 26, 52, '#7a4a2b');
    circ(c, 445, 276, 2.6, '#ffd166');
    // clock tower
    rect(c, 300, 128, 44, 172, '#e8dcc0');
    tri(c, 292, 128, 352, 128, 322, 88, '#2a6f97');
    circ(c, 322, 158, 17, '#fff6e0');
    c.beginPath(); c.arc(322, 158, 17, 0, Math.PI * 2);
    c.strokeStyle = '#2f3550'; c.lineWidth = 3.6; c.stroke();
    line(c, 322, 158, 322, 147, '#2f3550', 3.2);
    line(c, 322, 158, 322 + (D.has('clock') ? -9 : 9), 163, '#2f3550', 2.8);
    rect(c, 311, 196, 22, 34, '#bfe3ef');
    // train on the left track
    const ty = 322;
    rect(c, 18, ty - 74, 238, 62, D.has('train') ? '#1b998b' : '#c1443c');
    rect(c, 18, ty - 74, 238, 14, '#2f3550');
    rect(c, 18, ty - 26, 238, 8, '#f2b134');
    for (let i = 0; i < 5; i++) {
      const x = 34 + i * 44;
      rr(c, x, ty - 54, 32, 26, 5); c.fillStyle = '#bfe3ef'; c.fill();
      if (i === 2) { circ(c, x + 16, ty - 42, 7, '#f2c49b'); }
    }
    rect(c, 232, ty - 96, 30, 24, '#2f3550');
    if (!D.has('steam')) {
      circ(c, 247, ty - 108, 10, 'rgba(255,255,255,.9)');
      circ(c, 262, ty - 124, 14, 'rgba(255,255,255,.75)');
      circ(c, 284, ty - 140, 18, 'rgba(255,255,255,.55)');
    }
    circ(c, 262, ty - 40, 9, '#ffd166');
    [52, 104, 168, 224].forEach((x) => {
      circ(c, x, ty - 2, 15, '#2f3550');
      circ(c, x, ty - 2, 6, '#8d99ae');
    });
    line(c, 52, ty - 2, 224, ty - 2, '#8d99ae', 4);
    // second carriage hinted at right edge of train
    rect(c, 262, ty - 68, 34, 56, '#8e3b5c');
    rr(c, 268, ty - 52, 22, 22, 4); c.fillStyle = '#bfe3ef'; c.fill();
    // platform, tracks, sleepers
    rect(c, 0, 330, W, 26, '#b8a888');
    rect(c, 0, 356, W, 64, '#8d8578');
    for (let x = 6; x < W; x += 34) rect(c, x, 366, 22, 7, '#6b5a44');
    line(c, 0, 364, W, 364, '#cfd6e4', 4);
    line(c, 0, 382, W, 382, '#cfd6e4', 4);
    for (let x = 20; x < W; x += 34) rect(c, x, 396, 22, 7, '#6b5a44');
    line(c, 0, 394, W, 394, '#cfd6e4', 4);
    line(c, 0, 412, W, 412, '#cfd6e4', 4);
    // bench, luggage, travellers, signal, poster, pigeons
    rect(c, 356, 316, 84, 8, '#8a5a3b');
    rect(c, 356, 296, 84, 7, '#a06a38');
    line(c, 364, 324, 364, 340, '#5d3a20', 5); line(c, 432, 324, 432, 340, '#5d3a20', 5);
    person(c, 386, 318, 0.92, '#2a6f97', '#33415e');
    if (!D.has('suitcase')) {
      rr(c, 452, 306, 30, 36, 6); c.fillStyle = '#e4572e'; c.fill();
      line(c, 452, 324, 482, 324, '#b33f1c', 4);
      c.beginPath(); c.arc(467, 306, 8, Math.PI, 0);
      c.strokeStyle = '#7a4a2b'; c.lineWidth = 4; c.stroke();
      circ(c, 462, 316, 4.4, '#ffd166');
    }
    rr(c, 492, 318, 26, 24, 5); c.fillStyle = '#1b998b'; c.fill();
    person(c, 516, 342, 0.98, D.has('coat') ? '#f2b134' : '#7b5ea7', '#2f3550', '#c98d64', '#c1443c');
    // signal light
    line(c, 120, 356, 120, 268, '#2f3550', 5);
    rr(c, 108, 232, 24, 44, 7); c.fillStyle = '#2f3550'; c.fill();
    circ(c, 120, 245, 7, D.has('signal') ? '#3a3f5c' : '#e4572e');
    circ(c, 120, 263, 7, D.has('signal') ? '#57c96b' : '#3a3f5c');
    // poster board
    rect(c, 150, 252, 52, 70, '#fff6e0');
    rect(c, 150, 252, 52, 70, 'rgba(0,0,0,0)');
    c.strokeStyle = '#8a5a3b'; c.lineWidth = 4; c.strokeRect(150, 252, 52, 70);
    sun(c, 176, 278, 11);
    tri(c, 156, 312, 196, 312, 176, 288, '#4c956c');
    if (!D.has('poster')) {
      line(c, 160, 262, 192, 262, '#c1443c', 4.4);
    }
    line(c, 162, 322, 168, 340, '#5d3a20', 4.4); line(c, 190, 322, 184, 340, '#5d3a20', 4.4);
    const pigeon = (x, y) => {
      ell(c, x, y, 11, 7.4, '#8d99ae');
      circ(c, x + 10, y - 6, 5.4, '#6b7a90');
      tri(c, x + 15, y - 6, x + 21, y - 4, x + 15, y - 2, '#f2b134');
      tri(c, x - 10, y - 2, x - 20, y - 7, x - 18, y + 3, '#6b7a90');
    };
    pigeon(268, 344);
    if (!D.has('pigeon')) pigeon(300, 350);
    lampPost(c, 36, 344, 0.95, false);
  }

  /* =====================================================================
     Scene 11 — Farm Morning (10)
     ===================================================================== */
  function paintFarm(c, D) {
    sky(c, '#8ecae6', '#fdf3d8', 286);
    sun(c, 492, 66, 28);
    cloud(c, 130, 58, 0.95); cloud(c, 330, 42, 0.7);
    bird(c, 230, 96, 0.9); bird(c, 276, 80, 0.7);
    // rolling fields
    c.beginPath(); c.moveTo(0, 300);
    c.quadraticCurveTo(160, 240, 340, 288);
    c.quadraticCurveTo(470, 252, 560, 292);
    c.lineTo(560, 420); c.lineTo(0, 420); c.closePath();
    c.fillStyle = '#8fce6e'; c.fill();
    c.beginPath(); c.moveTo(0, 356);
    c.quadraticCurveTo(200, 316, 560, 356);
    c.lineTo(560, 420); c.lineTo(0, 420); c.closePath();
    c.fillStyle = '#6fbf57'; c.fill();
    // crop rows right
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.moveTo(392 + i * 24, 420);
      c.quadraticCurveTo(420 + i * 20, 366, 452 + i * 14, 330);
      c.strokeStyle = 'rgba(70,140,60,.55)'; c.lineWidth = 5; c.stroke();
    }
    // barn
    rect(c, 52, 196, 150, 112, '#c1443c');
    c.beginPath();
    c.moveTo(40, 196); c.lineTo(84, 150); c.lineTo(170, 150); c.lineTo(214, 196);
    c.closePath(); c.fillStyle = '#8a4b2a'; c.fill();
    rect(c, 96, 240, 62, 68, '#a53a34');
    line(c, 96, 240, 158, 308, '#f4ead2', 5); line(c, 158, 240, 96, 308, '#f4ead2', 5);
    rect(c, 96, 240, 62, 68, 'rgba(0,0,0,0)');
    c.strokeStyle = '#f4ead2'; c.lineWidth = 4; c.strokeRect(96, 240, 62, 68);
    rect(c, 112, 196, 30, 28, '#f4ead2');
    line(c, 112, 210, 142, 210, '#8a4b2a', 3.4); line(c, 127, 196, 127, 224, '#8a4b2a', 3.4);
    if (!D.has('weathervane')) {
      line(c, 127, 150, 127, 124, '#2f3550', 3.4);
      tri(c, 127, 124, 127, 134, 146, 129, '#2f3550');
      circ(c, 127, 120, 4.4, '#f2b134');
    }
    // silo
    rect(c, 216, 176, 44, 132, '#cfd6e4');
    c.beginPath(); c.arc(238, 176, 22, Math.PI, 0); c.fillStyle = '#8d99ae'; c.fill();
    [206, 240, 274].forEach((y) => line(c, 216, y, 260, y, 'rgba(110,125,150,.6)', 3));
    // windmill
    line(c, 330, 308, 316, 196, '#8a5a3b', 6);
    line(c, 330, 308, 348, 196, '#8a5a3b', 6);
    line(c, 322, 252, 342, 252, '#8a5a3b', 4.4);
    const wx = 332, wy = 182;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + (D.has('windmill') ? 0.4 : 0.78);
      c.save(); c.translate(wx, wy); c.rotate(a);
      tri(c, 0, 0, 13, -52, -13, -52, '#e8dcc0');
      line(c, 0, 0, 0, -52, '#8a5a3b', 3);
      c.restore();
    }
    circ(c, wx, wy, 7, '#8a4b2a');
    // fence across
    for (let x = 8; x < W; x += 46) rect(c, x, 322, 7, 40, '#a06a38');
    rect(c, 0, 330, W, 6, '#b07a45');
    rect(c, 0, 348, W, 6, '#b07a45');
    // cow
    const cow = (x, y, s, patch) => {
      ell(c, x, y - 34 * s, 42 * s, 24 * s, '#ffffff');
      circ(c, x - 16 * s, y - 42 * s, 13 * s, patch);
      circ(c, x + 18 * s, y - 26 * s, 10 * s, patch);
      ell(c, x + 48 * s, y - 48 * s, 16 * s, 14 * s, '#ffffff');
      ell(c, x + 56 * s, y - 40 * s, 11 * s, 8 * s, '#f2a7bb');
      circ(c, x + 52 * s, y - 40 * s, 2 * s, '#a34a6e');
      circ(c, x + 61 * s, y - 40 * s, 2 * s, '#a34a6e');
      circ(c, x + 44 * s, y - 54 * s, 2.6 * s, '#1d2440');
      ell(c, x + 34 * s, y - 58 * s, 8 * s, 4.4 * s, '#f2d8e0', -0.5);
      [[-30], [-14], [20], [34]].forEach(([off]) => {
        rect(c, x + off * s - 4 * s, y - 22 * s, 8 * s, 22 * s, '#f4f1e6');
        rect(c, x + off * s - 4 * s, y - 5 * s, 8 * s, 5 * s, '#5d4a3a');
      });
      ell(c, x + 4 * s, y - 12 * s, 13 * s, 8 * s, '#f2a7bb');
      c.beginPath(); c.moveTo(x - 42 * s, y - 44 * s);
      c.quadraticCurveTo(x - 52 * s, y - 26 * s, x - 48 * s, y - 10 * s);
      c.strokeStyle = '#e8e3d5'; c.lineWidth = 4.4 * s; c.stroke();
      circ(c, x - 48 * s, y - 8 * s, 5 * s, patch);
    };
    cow(140, 404, 1, D.has('cowpatch') ? '#8a5a3b' : '#3a3f5c');
    // pig + chickens + duck pond edge
    ell(c, 330, 392, 30, 19, '#f2a7bb');
    circ(c, 358, 384, 14, '#f2a7bb');
    ell(c, 368, 388, 8, 6.4, '#ef8fab');
    circ(c, 354, 380, 2.2, '#1d2440');
    tri(c, 348, 372, 352, 362, 358, 371, '#ef8fab');
    [[312], [344]].forEach(([x]) => rect(c, x, 404, 7, 12, '#ef8fab'));
    c.beginPath(); c.arc(298, 384, 8, Math.PI * 0.4, Math.PI * 1.7);
    c.strokeStyle = '#ef8fab'; c.lineWidth = 3.6; c.stroke();
    const chicken = (x, y, s, col) => {
      ell(c, x, y - 12 * s, 14 * s, 10 * s, col);
      circ(c, x + 13 * s, y - 22 * s, 7 * s, col);
      tri(c, x + 19 * s, y - 22 * s, x + 27 * s, y - 19 * s, x + 19 * s, y - 17 * s, '#f2b134');
      circ(c, x + 12 * s, y - 30 * s, 4 * s, '#e4572e');
      circ(c, x + 17 * s, y - 29 * s, 3.4 * s, '#e4572e');
      tri(c, x - 12 * s, y - 16 * s, x - 24 * s, y - 28 * s, x - 8 * s, y - 8 * s, col);
      line(c, x - 3 * s, y - 3 * s, x - 3 * s, y + 4 * s, '#f2b134', 2.6);
      line(c, x + 5 * s, y - 3 * s, x + 5 * s, y + 4 * s, '#f2b134', 2.6);
    };
    chicken(428, 398, 1, '#ffffff');
    chicken(472, 408, 0.85, '#e8dcc0');
    if (!D.has('chick')) {
      circ(c, 448, 404, 8, '#f6c453');
      circ(c, 455, 398, 5.4, '#f6c453');
      tri(c, 460, 398, 466, 400, 460, 402, '#f28c28');
    }
    // hay bales, tractor, sunflowers, scarecrow
    const bale = (x, y, s) => {
      circ(c, x, y, 19 * s, '#f2d13c');
      c.beginPath(); c.arc(x, y, 12 * s, 0, Math.PI * 2);
      c.strokeStyle = '#d9ab3c'; c.lineWidth = 3; c.stroke();
      c.beginPath(); c.arc(x, y, 5.4 * s, 0, Math.PI * 2); c.stroke();
    };
    bale(500, 330, 1);
    if (!D.has('haybale')) bale(452, 344, 0.78);
    // tractor
    rect(c, 36, 352, 62, 30, D.has('tractor') ? '#2a6f97' : '#3d9970');
    rect(c, 66, 322, 34, 34, '#2f6b4f');
    rect(c, 71, 327, 24, 20, '#bfe3ef');
    rect(c, 42, 334, 8, 20, '#2f3550');
    circ(c, 84, 388, 21, '#2f3550'); circ(c, 84, 388, 9, '#f2b134');
    circ(c, 44, 394, 13, '#2f3550'); circ(c, 44, 394, 5.4, '#f2b134');
    // sunflowers along fence
    [276, 300, 516].forEach((x, i) => {
      line(c, x, 368, x, 316, '#2e7d4f', 4);
      ell(c, x - 10, 342, 10, 5, '#4c956c', -0.6);
      for (let p = 0; p < 10; p++) {
        const a = (p / 10) * Math.PI * 2;
        ell(c, x + Math.cos(a) * 13, 308 + Math.sin(a) * 13, 7, 4.4, '#f6c453', a);
      }
      circ(c, x, 308, 10, i === 1 && D.has('sunflower') ? '#f28c28' : '#7a4a2b');
    });
    // scarecrow
    line(c, 388, 368, 388, 296, '#8a5a3b', 5.4);
    line(c, 356, 316, 420, 316, '#8a5a3b', 5);
    rr(c, 372, 306, 32, 40, 7); c.fillStyle = '#c1443c'; c.fill();
    circ(c, 388, 292, 13, '#f2d492');
    ell(c, 388, 282, 19, 5, '#e5c15e');
    rect(c, 378, 264, 20, 16, '#e5c15e');
    circ(c, 383, 291, 2, '#1d2440'); circ(c, 393, 291, 2, '#1d2440');
    c.beginPath(); c.arc(388, 295, 6, 0.2 * Math.PI, 0.8 * Math.PI);
    c.strokeStyle = '#7a4a2b'; c.lineWidth = 2.2; c.stroke();
    if (!D.has('crow')) {
      ell(c, 416, 306, 11, 7.4, '#2f3550');
      circ(c, 426, 300, 5.6, '#2f3550');
      tri(c, 431, 300, 438, 302, 431, 304, '#f2b134');
      tri(c, 406, 302, 396, 296, 398, 308, '#2f3550');
    }
    if (!D.has('bucket')) {
      c.beginPath();
      c.moveTo(212, 386); c.lineTo(240, 386); c.lineTo(236, 410); c.lineTo(216, 410);
      c.closePath(); c.fillStyle = '#8d99ae'; c.fill();
      ell(c, 226, 386, 14, 4.4, '#ffffff');
      c.beginPath(); c.arc(226, 386, 13, Math.PI, 0);
      c.strokeStyle = '#5d6b82'; c.lineWidth = 3; c.stroke();
    }
    if (!D.has('duck')) {
      ell(c, 262, 400, 17, 10, '#ffffff');
      circ(c, 277, 390, 8, '#ffffff');
      tri(c, 284, 390, 295, 393, 284, 396, '#f28c28');
      circ(c, 279, 388, 1.8, '#1d2440');
      ell(c, 258, 398, 9, 5.4, '#e8e3d5', -0.3);
      tri(c, 246, 396, 236, 388, 248, 404, '#e8e3d5');
    }
    grassTufts(c, 91, 372, 416, 46, '#4c9a4c');
    flower(c, 240, 410, 1, '#ef6f9c'); flower(c, 262, 414, 0.9, '#ffffff');
  }

  /* =====================================================================
     Scene 12 — Space Observatory (10)
     ===================================================================== */
  function paintObservatory(c, D) {
    sky(c, '#141a33', '#2c3a63', 340);
    starField(c, 101, 150, 300);
    // milky way band
    c.save();
    c.translate(280, 130); c.rotate(-0.42);
    const mw = c.createLinearGradient(0, -46, 0, 46);
    mw.addColorStop(0, 'rgba(200,215,255,0)');
    mw.addColorStop(0.5, 'rgba(200,215,255,.20)');
    mw.addColorStop(1, 'rgba(200,215,255,0)');
    c.fillStyle = mw; c.fillRect(-380, -46, 760, 92);
    c.restore();
    moon(c, 486, 70, 30, '#f7ead1', '#1d2748');
    // ringed planet
    circ(c, 104, 88, 26, '#e8b06a');
    ell(c, 96, 80, 16, 6, '#d99a4e', -0.25);
    ell(c, 112, 98, 13, 5, '#c98d54', -0.25);
    c.beginPath(); c.ellipse(104, 88, 46, 12, -0.28, 0, Math.PI * 2);
    c.strokeStyle = D.has('ring') ? 'rgba(123,211,201,.9)' : 'rgba(242,217,160,.9)';
    c.lineWidth = 6; c.stroke();
    // shooting star
    if (!D.has('shooting')) {
      line(c, 300, 52, 356, 88, 'rgba(255,255,255,.9)', 3);
      line(c, 300, 52, 340, 80, 'rgba(255,255,255,.45)', 6);
      circ(c, 358, 90, 3.4, '#ffffff');
    }
    // mountains + snow caps
    const peak = (x, w, h) => {
      tri(c, x, 348, x + w, 348, x + w / 2, 348 - h, '#2a3557');
      tri(c, x + w / 2 - w * 0.14, 348 - h * 0.74, x + w / 2 + w * 0.14, 348 - h * 0.74, x + w / 2, 348 - h, '#dfe9f7');
    };
    peak(-60, 280, 150); peak(360, 300, 170); peak(150, 260, 104);
    rect(c, 0, 340, W, 80, '#232c4a');
    ell(c, 280, 392, 320, 44, '#1c2440');
    // observatory dome + telescope slit
    rect(c, 196, 252, 168, 104, '#e8e3d5');
    rect(c, 196, 252, 168, 12, '#b8b0a0');
    c.beginPath(); c.arc(280, 252, 86, Math.PI, 0); c.closePath();
    c.fillStyle = D.has('dome') ? '#57b8c9' : '#cfd6e4'; c.fill();
    c.beginPath(); c.arc(280, 252, 86, Math.PI, 0);
    c.strokeStyle = 'rgba(90,105,135,.6)'; c.lineWidth = 3; c.stroke();
    [0.25, 0.5, 0.75].forEach((t) => {
      const a = Math.PI * (1 - t);
      line(c, 280, 252, 280 + Math.cos(a) * 86, 252 - Math.sin(a) * 86, 'rgba(90,105,135,.45)', 2.4);
    });
    // slit + telescope tube poking out
    c.save();
    c.beginPath(); c.arc(280, 252, 86, Math.PI, 0); c.closePath(); c.clip();
    rect(c, 296, 158, 30, 98, '#141a33');
    c.restore();
    c.save(); c.translate(311, 196); c.rotate(-0.62);
    rect(c, -13, -74, 26, 88, '#f4f1e6');
    rect(c, -16, -80, 32, 14, '#2a6f97');
    rect(c, -13, -30, 26, 8, '#c1443c');
    c.restore();
    // door, windows, path lights
    rect(c, 262, 300, 36, 56, '#5d3a20');
    circ(c, 291, 330, 3, '#ffd166');
    rect(c, 216, 288, 26, 30, '#ffd98a');
    rect(c, 318, 288, 26, 30, D.has('window') ? '#3a4668' : '#ffd98a');
    line(c, 229, 288, 229, 318, '#8a5a3b', 2.6); line(c, 331, 288, 331, 318, '#8a5a3b', 2.6);
    const pathLight = (x, y, on) => {
      line(c, x, y, x, y - 18, '#2f3550', 3.6);
      if (on) circ(c, x, y - 23, 11, 'rgba(255,209,102,.3)');
      circ(c, x, y - 23, 4.6, on ? '#ffd166' : '#5d6b82');
    };
    pathLight(238, 392, true); pathLight(322, 392, true);
    pathLight(206, 408, !D.has('pathlight')); pathLight(354, 408, true);
    // small telescope + astronomer + star chart table
    line(c, 112, 388, 96, 350, '#8d99ae', 4.4);
    line(c, 112, 388, 130, 350, '#8d99ae', 4.4);
    line(c, 112, 388, 112, 352, '#8d99ae', 4.4);
    c.save(); c.translate(112, 344); c.rotate(-0.7);
    rect(c, -8, -44, 16, 56, '#2a6f97');
    rect(c, -10, -50, 20, 10, '#f2b134');
    c.restore();
    person(c, 150, 398, 1, '#e4572e', '#2f3550', '#f2c49b', '#f2b134');
    rect(c, 414, 362, 66, 7, '#6b4a2f');
    line(c, 422, 369, 422, 396, '#6b4a2f', 4.4); line(c, 472, 369, 472, 396, '#6b4a2f', 4.4);
    rect(c, 420, 338, 54, 25, '#f4ead2');
    starField(c, 102, 0, 0);
    const chart = rng(103);
    for (let i = 0; i < 12; i++) circ(c, 426 + chart() * 42, 343 + chart() * 15, 1.7, '#2a6f97');
    line(c, 430, 356, 444, 346, 'rgba(42,111,151,.6)', 1.6);
    line(c, 444, 346, 460, 354, 'rgba(42,111,151,.6)', 1.6);
    if (!D.has('mug')) {
      rect(c, 486, 348, 13, 14, '#e4572e');
      c.beginPath(); c.arc(501, 355, 5, -1.2, 1.2);
      c.strokeStyle = '#e4572e'; c.lineWidth = 3; c.stroke();
    }
    // satellite dish, pine silhouettes, owl, rocket poster sign
    line(c, 478, 344, 478, 306, '#8d99ae', 6);
    c.beginPath(); c.arc(478, 288, 34, Math.PI * 0.62, Math.PI * 1.62);
    c.strokeStyle = '#cfd6e4'; c.lineWidth = 7; c.stroke();
    line(c, 478, 288, 452, 262, '#8d99ae', 3.4);
    circ(c, 450, 260, 5, '#e4572e');
    pine(c, 44, 392, 1.5, '#16203c');
    pine(c, 530, 398, 1.65, '#16203c');
    pine(c, 86, 372, 1.0, '#1a2748');
    if (!D.has('owl')) {
      ell(c, 44, 318, 11, 14, '#5d4a63');
      circ(c, 40, 311, 4.8, '#f7ead1'); circ(c, 48, 311, 4.8, '#f7ead1');
      circ(c, 40, 311, 2, '#1d2440'); circ(c, 48, 311, 2, '#1d2440');
    }
    // constellation with connecting lines (extra in twin: one star missing)
    const cons = [[196, 70], [228, 96], [262, 82], [292, 116], [326, 104]];
    cons.forEach(([x, y], i) => {
      if (i === 2 && D.has('constellation')) return;
      circ(c, x, y, 3.2, '#ffffff');
      circ(c, x, y, 7, 'rgba(255,255,255,.25)');
    });
    for (let i = 0; i < cons.length - 1; i++) {
      if (D.has('constellation') && (i === 1 || i === 2)) continue;
      line(c, cons[i][0], cons[i][1], cons[i + 1][0], cons[i + 1][1], 'rgba(160,190,255,.55)', 1.8);
    }
    // comet tail flag on dome + cat
    if (!D.has('flag')) {
      line(c, 280, 166, 280, 138, '#8d99ae', 3.4);
      tri(c, 280, 138, 280, 150, 302, 144, '#e4572e');
    }
    if (!D.has('cat')) {
      ell(c, 392, 402, 16, 8.6, '#e8e3d5');
      circ(c, 406, 396, 7.6, '#e8e3d5');
      tri(c, 400, 391, 402, 383, 406, 390, '#e8e3d5');
      tri(c, 407, 390, 411, 383, 412, 391, '#e8e3d5');
    }
  }

  /* =====================================================================
     Scene 13 — Aquarium Hall (11)
     ===================================================================== */
  function paintAquarium(c, D) {
    rect(c, 0, 0, W, H, '#173a52');
    // hall floor with reflections
    rect(c, 0, 352, W, 68, '#1f4a66');
    for (let x = 0; x < W; x += 56) line(c, x, 352, x - 20, 420, 'rgba(255,255,255,.09)', 2.4);
    ell(c, 280, 386, 240, 20, 'rgba(123,211,201,.14)');
    // giant tank
    rr(c, 36, 34, 488, 318, 26);
    const g = c.createLinearGradient(0, 34, 0, 352);
    g.addColorStop(0, '#2a7a9e'); g.addColorStop(1, '#14506e');
    c.fillStyle = g; c.fill();
    c.save();
    rr(c, 36, 34, 488, 318, 26); c.clip();
    c.fillStyle = 'rgba(255,255,255,.10)';
    [[90, 70], [280, 56], [440, 76]].forEach(([x, w]) => {
      c.beginPath(); c.moveTo(x, 34); c.lineTo(x + w, 34);
      c.lineTo(x + w + 70, 352); c.lineTo(x + 30, 352); c.closePath(); c.fill();
    });
    // inside: sand, rocks, corals, plants
    c.beginPath(); c.moveTo(36, 352);
    for (let x = 36; x <= 524; x += 28) c.lineTo(x, 322 + Math.sin(x * 0.03) * 8);
    c.lineTo(524, 352); c.closePath(); c.fillStyle = '#e8d9ae'; c.fill();
    ell(c, 110, 336, 66, 26, '#52707f');
    ell(c, 452, 340, 72, 28, '#5d7a8a');
    const weed = (x, h, col) => {
      c.beginPath(); c.moveTo(x, 340);
      c.bezierCurveTo(x + 13, 340 - h * 0.35, x - 13, 340 - h * 0.65, x + 8, 340 - h);
      c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
    };
    weed(64, 128, '#2e8b57'); weed(84, 96, '#3da873');
    weed(498, 140, '#2e8b57'); weed(478, 104, '#3da873');
    weed(250, 66, '#2e8b57');
    const coralFan = (x, y, col) => {
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.12 + i * 0.095);
        line(c, x, y, x + Math.cos(a) * 34, y - Math.sin(a) * 40, col, 4.4);
        circ(c, x + Math.cos(a) * 34, y - Math.sin(a) * 40, 3.4, col);
      }
    };
    coralFan(150, 338, '#ef6f9c');
    coralFan(416, 342, D.has('coral') ? '#7bd3c9' : '#f28c28');
    // shark silhouette cruising the back
    ell(c, 300, 108, 74, 21, 'rgba(23,58,82,.55)');
    tri(c, 228, 108, 196, 82, 200, 132, 'rgba(23,58,82,.55)');
    tri(c, 296, 90, 318, 62, 330, 92, 'rgba(23,58,82,.55)');
    circ(c, 360, 103, 3.4, 'rgba(255,255,255,.7)');
    // ray
    ell(c, 150, 196, 52, 15, '#7d9bbd');
    tri(c, 104, 196, 150, 172, 150, 220, '#6b8cae');
    tri(c, 196, 196, 150, 172, 150, 220, '#8daec9');
    c.beginPath(); c.moveTo(100, 200);
    c.quadraticCurveTo(66, 214, 52, 238);
    c.strokeStyle = '#6b8cae'; c.lineWidth = 4; c.stroke();
    circ(c, 176, 190, 2.8, '#1d2440');
    // turtle + fish groups
    ell(c, 420, 168, 38, 24, '#4c956c');
    ell(c, 420, 165, 29, 17, '#5da873');
    circ(c, 462, 162, 10, '#7bc950');
    circ(c, 466, 159, 2, '#1d2440');
    ell(c, 392, 188, 14, 6.4, '#7bc950', 0.7);
    if (!D.has('flipper')) ell(c, 448, 190, 14, 6.4, '#7bc950', -0.6);
    fish(c, 120, 120, 0.9, '#f6c453', '#e4572e', false);
    fish(c, 172, 148, 0.75, '#f6c453', '#e4572e', false);
    if (!D.has('school')) fish(c, 92, 156, 0.68, '#f6c453', '#e4572e', false);
    fish(c, 300, 216, 1.15, D.has('clown') ? '#b388eb' : '#f28c28', '#ffffff', true);
    line(c, 307, 203, 307, 229, '#ffffff', 6.4);
    fish(c, 368, 262, 0.95, '#57b8c9', '#2a6f97', false);
    fish(c, 210, 272, 0.85, '#ef6f9c', '#c24b78', true);
    // jellyfish pair
    const jelly = (x, y, col) => {
      c.beginPath(); c.arc(x, y, 19, Math.PI, 0); c.fillStyle = col; c.fill();
      [-12, -4, 5, 12].forEach((off) => {
        c.beginPath(); c.moveTo(x + off, y);
        c.quadraticCurveTo(x + off + 6, y + 22, x + off - 2, y + 42);
        c.strokeStyle = col; c.lineWidth = 3.6; c.stroke();
      });
    };
    jelly(478, 84, 'rgba(239,111,156,.8)');
    if (!D.has('jelly')) jelly(428, 64, 'rgba(179,136,235,.8)');
    // bubbles + starfish + chest + anchor
    const r = rng(111);
    for (let i = 0; i < 30; i++) {
      const x = 50 + r() * 460, y = 50 + r() * 280, rad = 2 + r() * 4.6;
      c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.6; c.stroke();
    }
    const starfish = (x, y, s, col) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rad = i % 2 ? 8 * s : 18 * s;
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath(); c.fillStyle = col; c.fill();
    };
    starfish(196, 332, 0.95, '#f28c28');
    if (!D.has('starfish')) starfish(338, 338, 0.8, '#ef6f9c');
    rect(c, 262, 302, 50, 30, '#7a4a2b');
    c.beginPath(); c.arc(287, 302, 25, Math.PI, 0); c.fillStyle = '#8a5a3b'; c.fill();
    rect(c, 283, 280, 8, 52, '#f2b134');
    if (!D.has('anchor')) {
      line(c, 112, 282, 112, 330, '#3a4668', 6);
      circ(c, 112, 276, 8, 'rgba(0,0,0,0)');
      c.beginPath(); c.arc(112, 276, 8, 0, Math.PI * 2);
      c.strokeStyle = '#3a4668'; c.lineWidth = 4.4; c.stroke();
      line(c, 92, 296, 132, 296, '#3a4668', 5);
      c.beginPath(); c.arc(112, 306, 24, Math.PI * 0.15, Math.PI * 0.85);
      c.strokeStyle = '#3a4668'; c.lineWidth = 6; c.stroke();
      tri(c, 88, 320, 98, 306, 104, 324, '#3a4668');
      tri(c, 136, 320, 126, 306, 120, 324, '#3a4668');
    }
    if (!D.has('seahorse')) {
      c.beginPath();
      c.moveTo(482, 222);
      c.quadraticCurveTo(502, 242, 490, 264);
      c.quadraticCurveTo(480, 280, 494, 288);
      c.strokeStyle = '#f2b134'; c.lineWidth = 10; c.lineCap = 'round'; c.stroke();
      circ(c, 480, 216, 9.4, '#f2b134');
      tri(c, 472, 214, 458, 220, 472, 224, '#f2b134');
      tri(c, 486, 205, 493, 192, 497, 207, '#f28c28');
      circ(c, 478, 214, 2, '#1d2440');
    }
    if (!D.has('crab')) {
      ell(c, 386, 338, 17, 10, '#e4572e');
      circ(c, 380, 328, 3.4, '#ffffff'); circ(c, 392, 328, 3.4, '#ffffff');
      circ(c, 380, 328, 1.7, '#1d2440'); circ(c, 392, 328, 1.7, '#1d2440');
      circ(c, 362, 328, 8, '#e4572e'); circ(c, 410, 328, 8, '#e4572e');
      [-14, -5, 6, 15].forEach((off) => {
        line(c, 386 + off, 344, 386 + off * 1.7, 354, '#c1443c', 3.6);
      });
    }
    c.restore();
    rr(c, 36, 34, 488, 318, 26);
    c.strokeStyle = '#0f2c40'; c.lineWidth = 8; c.stroke();
    // glass glare streaks
    c.beginPath(); c.moveTo(120, 352); c.lineTo(230, 34); c.lineTo(268, 34); c.lineTo(158, 352);
    c.closePath(); c.fillStyle = 'rgba(255,255,255,.07)'; c.fill();
    // visitors silhouettes + info plaque + bench
    const visitor = (x, s, col, point) => {
      circ(c, x, 356 - 52 * s, 11 * s, col);
      rr(c, x - 13 * s, 356 - 42 * s, 26 * s, 42 * s, 9 * s); c.fillStyle = col; c.fill();
      if (point) line(c, x + 10 * s, 356 - 34 * s, x + 34 * s, 356 - 56 * s, col, 7 * s);
    };
    visitor(150, 1.15, '#12293c', true);
    visitor(196, 0.8, '#1a3a52', false);
    visitor(430, 1.1, '#12293c', false);
    if (!D.has('kid')) visitor(472, 0.72, '#1a3a52', true);
    rect(c, 252, 366, 56, 30, '#0f2c40');
    line(c, 262, 376, 298, 376, '#7bd3c9', 3.4);
    line(c, 262, 386, 290, 386, 'rgba(255,255,255,.6)', 3);
    rect(c, 56, 392, 72, 8, '#0f2c40');
    line(c, 64, 400, 64, 414, '#0f2c40', 5); line(c, 120, 400, 120, 414, '#0f2c40', 5);
    if (!D.has('sign')) {
      rr(c, 212, 8, 136, 24, 8); c.fillStyle = '#0f2c40'; c.fill();
      c.fillStyle = '#7bd3c9'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'center';
      c.fillText('OCEAN HALL', 280, 25);
    }
    // wall sconces
    [18, 542].forEach((x) => {
      circ(c, x, 120, 16, 'rgba(255,209,102,.25)');
      circ(c, x, 120, 6, '#ffd166');
    });
  }

  /* =====================================================================
     Scene 14 — Festival Parade (12) · the finale
     ===================================================================== */
  function paintFestival(c, D) {
    sky(c, '#7ec8e3', '#fdf3d8', 320);
    sun(c, 70, 62, 27);
    cloud(c, 250, 48, 0.85); cloud(c, 470, 76, 0.7);
    // confetti in the air
    const r = rng(121);
    const confCols = ['#e4572e', '#f2b134', '#1b998b', '#ef6f9c', '#7b5ea7', '#57b8c9'];
    for (let i = 0; i < 90; i++) {
      c.save();
      c.translate(r() * W, r() * 300);
      c.rotate(r() * Math.PI);
      rect(c, -4, -2, 8, 4, confCols[Math.floor(r() * confCols.length)]);
      c.restore();
    }
    // buildings with banners
    const blocks = ['#f2d492', '#e8b4a0', '#a8c3a0', '#b5c7e8', '#f4ead2'];
    blocks.forEach((col, i) => {
      const x = i * 114 - 6;
      rect(c, x, 108, 108, 212, col);
      tri(c, x - 4, 108, x + 112, 108, x + 54, 76, '#8a4b2a');
      for (let wy = 130; wy < 300; wy += 42) {
        for (let wx = x + 14; wx < x + 88; wx += 34) {
          rect(c, wx, wy, 22, 28, '#fff6e0');
          line(c, wx + 11, wy, wx + 11, wy + 28, '#b8a888', 2.4);
        }
      }
    });
    // vertical banners
    [[64, '#e4572e'], [292, '#1b998b'], [478, '#7b5ea7']].forEach(([x, col], i) => {
      if (i === 1 && D.has('banner')) return;
      rect(c, x, 118, 26, 96, col);
      tri(c, x, 214, x + 26, 214, x + 13, 196, '#fdf3d8');
      circ(c, x + 13, 148, 8, '#fdf3d8');
      circ(c, x + 13, 178, 6, 'rgba(253,243,216,.75)');
    });
    bunting(c, 0, 96, 280, 84, 34, confCols, 122);
    bunting(c, 280, 84, 560, 96, 34, confCols, 123);
    if (!D.has('bunting')) bunting(c, 0, 150, 560, 138, 40, confCols, 124);
    rect(c, 0, 320, W, 100, '#d9c6a5');
    for (let x = 0; x < W; x += 64) line(c, x, 320, x - 24, 420, 'rgba(140,115,80,.4)', 2.4);
    ell(c, 280, 392, 300, 26, 'rgba(255,255,255,.22)');
    // dragon dancer (centrepiece)
    const segCols = ['#e4572e', '#f28c28', '#f2b134', '#57c96b', '#1b998b', '#2a6f97'];
    for (let i = 0; i < 6; i++) {
      const x = 150 + i * 46;
      const y = 292 - Math.sin(i * 1.05) * 26;
      circ(c, x, y, 25, segCols[i]);
      circ(c, x, y - 4, 17, 'rgba(255,255,255,.22)');
      tri(c, x - 10, y - 22, x + 10, y - 22, x, y - 40, segCols[(i + 2) % segCols.length]);
      line(c, x, y + 22, x, 344, '#8a5a3b', 4.4);
      person(c, x + 4, 386, 0.92, '#c1443c', '#2f3550');
    }
    // dragon head
    const hx = 438, hy = 252;
    ell(c, hx, hy, 34, 26, '#57c96b');
    ell(c, hx + 26, hy + 6, 20, 14, '#7bd88a');
    circ(c, hx + 10, hy - 14, 10, '#ffffff');
    circ(c, hx + 13, hy - 14, 4.6, '#1d2440');
    if (!D.has('horn')) {
      tri(c, hx - 18, hy - 20, hx - 30, hy - 48, hx - 4, hy - 26, '#f2b134');
      tri(c, hx + 2, hy - 24, hx - 2, hy - 52, hx + 16, hy - 28, '#f2b134');
    }
    // teeth + tongue
    for (let i = 0; i < 4; i++) {
      tri(c, hx + 16 + i * 9, hy + 14, hx + 23 + i * 9, hy + 14, hx + 19.5 + i * 9, hy + 23, '#ffffff');
    }
    ell(c, hx + 34, hy + 16, 11, 5.4, D.has('tongue') ? '#57b8c9' : '#ef6f9c', 0.3);
    circ(c, hx + 40, hy - 2, 4.4, '#2e7d4f');
    // whiskers
    c.beginPath(); c.moveTo(hx + 34, hy + 2);
    c.quadraticCurveTo(hx + 66, hy - 8, hx + 78, hy - 26);
    c.strokeStyle = '#f4ead2'; c.lineWidth = 3.6; c.stroke();
    // drummers + drum
    circ(c, 84, 344, 27, D.has('drum') ? '#1b998b' : '#c1443c');
    ell(c, 84, 322, 27, 9, '#f4ead2');
    line(c, 58, 330, 106, 330, '#f2b134', 4);
    person(c, 84, 398, 0.95, '#f2b134', '#c1443c');
    line(c, 96, 362, 112, 330, '#8a5a3b', 4);
    if (!D.has('drumstick')) line(c, 72, 362, 56, 330, '#8a5a3b', 4);
    // stilt walker
    line(c, 512, 420, 506, 330, '#8a5a3b', 5);
    line(c, 532, 420, 538, 330, '#8a5a3b', 5);
    person(c, 522, 338, 1.05, '#7b5ea7', '#ef6f9c', '#f2c49b', D.has('stilthat') ? '#1b998b' : '#f2b134');
    balloon(c, 548, 238, 0.8, '#e4572e');
    // crowd foreground heads + waving flags + balloons
    const crowd = rng(125);
    for (let x = 8; x < W; x += 34) {
      const y = 404 + crowd() * 12;
      circ(c, x + crowd() * 10, y, 13, ['#f2c49b', '#c98d64', '#8a5a3b'][Math.floor(crowd() * 3)]);
      c.beginPath(); c.arc(x + 5, y - 3, 13.4, Math.PI * 1.05, Math.PI * 1.95);
      c.fillStyle = ['#2f3550', '#4a3220', '#7a4a2b', '#8e3b5c'][Math.floor(crowd() * 4)];
      c.fill();
    }
    [[36, '#e4572e'], [196, '#1b998b'], [368, '#f2b134']].forEach(([x, col], i) => {
      line(c, x, 408, x + 8, 356, '#8a5a3b', 3.4);
      if (!(i === 1 && D.has('flag'))) {
        c.beginPath();
        c.moveTo(x + 8, 356);
        c.quadraticCurveTo(x + 26, 350, x + 40, 358);
        c.quadraticCurveTo(x + 26, 364, x + 8, 370);
        c.closePath(); c.fillStyle = col; c.fill();
      }
    });
    balloon(c, 30, 286, 0.95, '#ef6f9c');
    if (!D.has('balloon')) balloon(c, 66, 262, 0.8, '#57b8c9');
    if (!D.has('balloon2')) balloon(c, 470, 150, 0.85, '#f2b134');
    // lantern poles + cat on a crate + kite
    lampPost(c, 124, 352, 0.9, true);
    rect(c, 452, 366, 40, 34, '#c98d54');
    line(c, 452, 366, 492, 400, '#a06a38', 3); line(c, 492, 366, 452, 400, '#a06a38', 3);
    if (!D.has('cat')) {
      ell(c, 472, 358, 15, 8.6, '#3a3f5c');
      circ(c, 486, 351, 7.6, '#3a3f5c');
      tri(c, 480, 346, 482, 338, 486, 345, '#3a3f5c');
      tri(c, 487, 345, 491, 338, 492, 346, '#3a3f5c');
    }
    if (!D.has('kite')) {
      c.save(); c.translate(158, 118); c.rotate(0.3);
      tri(c, 0, -26, 18, 0, 0, 30, '#e4572e');
      tri(c, 0, -26, -18, 0, 0, 30, '#f2b134');
      c.restore();
      c.beginPath(); c.moveTo(166, 146);
      c.quadraticCurveTo(190, 186, 176, 224);
      c.strokeStyle = 'rgba(40,44,70,.6)'; c.lineWidth = 1.8; c.stroke();
      tri(c, 182, 176, 194, 182, 182, 188, '#1b998b');
      tri(c, 178, 204, 190, 210, 178, 216, '#ef6f9c');
    }
  }

  /* =====================================================================
     Registry — order is campaign order; par = par time in seconds.
     diff: [id, x, y, radius, label, optional extra hit zones [[x,y,r],...]]
     ===================================================================== */
  const LEVELS = [
    {
      name: 'Harbor Sunrise', paint: paintHarbor, par: 90,
      blurb: 'Gulls, sails and a lighthouse to warm up on.',
      diffs: [
        ['cloud', 196, 104, 34, 'A small cloud vanished'],
        ['lighthouse', 96, 176, 30, 'Lighthouse stripes turned teal'],
        ['flag', 310, 264, 24, 'The sail flag is gone'],
        ['hull', 148, 360, 34, 'The red hull turned purple'],
        ['smallboat', 492, 362, 32, 'A little boat sailed away', [[492,340,30],[492,362,32]]],
        ['gullwing', 130, 338, 24, 'The gull lost its grey wing'],
      ],
    },
    {
      name: 'Bakery Window', paint: paintBakery, par: 105,
      blurb: 'Bread, cakes and one very patient cat.',
      diffs: [
        ['awning', 280, 208, 40, 'Awning stripes turned teal', [[190,210,34],[250,210,34],[310,210,34],[360,210,30]]],
        ['sign', 336, 174, 26, 'The sign gained an exclamation'],
        ['loaf', 264, 258, 26, 'A loaf left the top shelf'],
        ['croissant', 244, 284, 24, 'One croissant over-baked'],
        ['cake', 243, 304, 26, 'The middle cake turned blue'],
        ['cat', 364, 318, 28, 'The doorway cat slipped away'],
        ['coat', 448, 362, 30, 'Her coat changed colour'],
      ],
    },
    {
      name: 'Forest Camp', paint: paintCamp, par: 100,
      blurb: 'Firelight, fireflies and something watching.',
      diffs: [
        ['tent', 196, 330, 46, 'The tent turned orange', [[160,330,44],[220,330,44],[196,300,40]]],
        ['pennant', 208, 262, 24, 'The tent pennant is missing'],
        ['kettle', 368, 346, 30, 'The kettle left the fire'],
        ['mug', 322, 392, 22, 'The red mug turned teal'],
        ['guitar', 452, 386, 34, 'The guitar went quiet', [[460,360,30],[452,390,32]]],
        ['owl', 492, 226, 28, 'The owl flew off'],
      ],
    },
    {
      name: 'Night Market', paint: paintMarket, par: 120,
      blurb: 'Lanterns, noodles and three busy stalls.',
      diffs: [
        ['lights', 280, 140, 44, 'A string of lights went dark', [[40,140,42],[120,145,42],[200,148,42],[280,140,44],[360,148,42],[440,145,42],[520,140,42]]],
        ['apples', 92, 226, 34, 'The apple pile shrank'],
        ['lantern', 280, 252, 28, 'A centre lantern is missing'],
        ['steam', 438, 214, 30, 'The noodle pot stopped steaming'],
        ['bowl', 498, 238, 26, 'The top bowl turned red'],
        ['jacket', 372, 372, 32, 'Her jacket changed colour'],
        ['balloon', 352, 314, 30, 'A balloon floated away'],
        ['cat', 96, 398, 30, 'The market cat wandered off'],
      ],
    },
    {
      name: 'Snowy Village', paint: paintSnow, par: 120,
      blurb: 'Smoke, sleds and a snowman with opinions.',
      diffs: [
        ['smoke', 132, 196, 34, 'Chimney smoke stopped'],
        ['roof', 282, 240, 42, 'The middle roof turned teal', [[235,247,34],[282,240,42],[330,247,32]]],
        ['carrot', 316, 358, 26, 'The carrot nose flipped'],
        ['scarf', 316, 370, 28, 'The scarf changed colour'],
        ['hat', 316, 330, 28, 'The snowman lost his hat'],
        ['dog', 428, 396, 32, 'The dog ran off'],
        ['lamp', 500, 338, 26, 'A street lamp went out'],
      ],
    },
    {
      name: 'Desert Caravan', paint: paintDesert, par: 135,
      blurb: 'Camels, an oasis and a very old pyramid.',
      diffs: [
        ['cloud', 478, 110, 34, 'A cloud evaporated'],
        ['palm', 168, 330, 38, 'A young palm vanished'],
        ['cactusflower', 516, 332, 26, 'The cactus flower closed'],
        ['blanket', 330, 330, 36, 'The saddle blanket turned teal'],
        ['jug', 420, 346, 26, 'The water jug is missing'],
        ['tentflag', 285, 262, 24, 'The tent flag is gone'],
        ['scorpion', 500, 350, 26, 'The scorpion scuttled off'],
      ],
    },
    {
      name: 'Coral Reef', paint: paintReef, par: 140,
      blurb: 'A turtle commute and one guarded chest.',
      diffs: [
        ['coral', 66, 340, 40, 'The pink coral turned purple'],
        ['anemone', 392, 380, 34, 'A sea anemone closed up'],
        ['starfish', 330, 406, 26, 'A starfish wandered off'],
        ['coins', 290, 394, 36, 'Spilled coins were gathered', [[254,395,20],[328,395,20]]],
        ['flipper', 368, 112, 28, 'The turtle tucked a flipper'],
        ['school', 214, 96, 28, 'One fish left the school'],
        ['clown', 300, 196, 32, 'The clownfish turned blue'],
        ['seahorse', 480, 266, 34, 'The seahorse drifted away', [[472,230,30],[480,266,34],[472,298,28]]],
        ['jelly', 496, 100, 36, 'The jellyfish pulsed off'],
      ],
    },
    {
      name: 'Rooftop Garden', paint: paintRooftop, par: 145,
      blurb: 'Tomatoes, bees and a cat in the sun.',
      diffs: [
        ['tomato', 118, 328, 30, 'Tomatoes vanished from a vine'],
        ['lemon', 238, 284, 26, 'A lemon dropped'],
        ['bee', 78, 258, 24, 'A bee buzzed off'],
        ['parasol', 420, 196, 44, 'The parasol turned teal', [[395,195,40],[445,195,40]]],
        ['lemonade', 476, 312, 26, 'The lemonade was finished'],
        ['cat', 336, 380, 34, 'The sunbathing cat moved'],
        ['bunting', 430, 222, 44, 'A bunting string came down', [[340,215,36],[410,222,40],[480,215,36],[535,205,30]]],
        ['hat', 158, 310, 26, 'The gardener swapped hats'],
      ],
    },
    {
      name: 'Library Nook', paint: paintLibrary, par: 155,
      blurb: 'Ten quiet changes among the shelves.',
      diffs: [
        ['curtain', 228, 160, 40, 'The curtains turned teal', [[228,90,38],[228,160,40],[228,230,38],[328,90,38],[328,160,38],[328,230,38]]],
        ['owlbook', 50, 316, 28, 'The owl bookend flew off'],
        ['hourglass', 507, 102, 28, 'The hourglass is missing'],
        ['leanbook', 506, 292, 30, 'The leaning book stood up'],
        ['chair', 280, 310, 44, 'The armchair turned blue', [[245,312,42],[315,312,42]]],
        ['glasses', 280, 284, 24, 'Her glasses came off'],
        ['lampshade', 386, 270, 34, 'The lampshade turned pink'],
        ['teapot', 160, 324, 30, 'The teapot was taken away'],
        ['cat', 398, 394, 32, 'The rug cat relocated'],
        ['clock', 196, 84, 28, 'The clock hands moved'],
      ],
    },
    {
      name: 'Train Station', paint: paintStation, par: 160,
      blurb: 'Steam, signals and a train about to leave.',
      diffs: [
        ['sign', 490, 198, 28, 'The station sign gained a shout'],
        ['clock', 322, 158, 28, 'The tower clock changed time'],
        ['train', 90, 262, 44, 'The train turned teal', [[60,285,40],[130,285,42],[200,285,40],[245,285,32]]],
        ['steam', 262, 196, 36, 'The steam cloud cleared'],
        ['suitcase', 467, 322, 30, 'A suitcase was claimed'],
        ['coat', 516, 306, 30, 'Her coat changed colour'],
        ['signal', 120, 254, 28, 'The signal flipped to green'],
        ['poster', 176, 262, 28, 'The poster headline vanished'],
        ['pigeon', 300, 348, 28, 'A pigeon took off'],
      ],
    },
    {
      name: 'Farm Morning', paint: paintFarm, par: 170,
      blurb: 'Ten changes before breakfast.',
      diffs: [
        ['weathervane', 136, 130, 28, 'The weathervane blew away'],
        ['windmill', 332, 182, 52, 'The windmill blades turned', [[332,155,42],[332,205,42]]],
        ['cowpatch', 140, 366, 40, 'The cow patches turned brown'],
        ['chick', 450, 402, 26, 'The chick hid behind the hens'],
        ['haybale', 452, 344, 30, 'A hay bale rolled away'],
        ['tractor', 66, 366, 38, 'The tractor turned blue'],
        ['sunflower', 300, 308, 28, 'A sunflower centre turned orange'],
        ['crow', 412, 304, 28, 'The crow left the scarecrow'],
        ['bucket', 226, 398, 26, 'The milk bucket was carried in'],
        ['duck', 262, 398, 28, 'The duck waddled off'],
      ],
    },
    {
      name: 'Space Observatory', paint: paintObservatory, par: 180,
      blurb: 'Star charts and a dome full of secrets.',
      diffs: [
        ['ring', 104, 88, 46, 'The planet ring turned teal'],
        ['shooting', 330, 70, 36, 'The shooting star faded'],
        ['dome', 250, 206, 44, 'The dome turned blue', [[230,215,44],[300,210,46],[345,225,36]]],
        ['window', 331, 303, 28, 'A window went dark'],
        ['pathlight', 206, 386, 26, 'A path light went out'],
        ['mug', 492, 354, 24, 'The cocoa mug vanished'],
        ['owl', 44, 312, 28, 'The owl left its pine'],
        ['constellation', 262, 82, 28, 'A constellation star went out'],
        ['flag', 291, 144, 26, 'The dome flag came down'],
        ['cat', 398, 398, 30, 'The observatory cat slipped off'],
      ],
    },
    {
      name: 'Aquarium Hall', paint: paintAquarium, par: 190,
      blurb: 'Eleven changes behind very thick glass.',
      diffs: [
        ['coral', 416, 316, 36, 'The orange coral turned teal'],
        ['flipper', 448, 190, 28, 'The turtle tucked a flipper'],
        ['school', 92, 156, 28, 'One fish left the school'],
        ['clown', 300, 216, 34, 'The clownfish turned purple'],
        ['jelly', 428, 84, 34, 'A jellyfish drifted away'],
        ['starfish', 338, 338, 28, 'A starfish moved on'],
        ['anchor', 112, 304, 38, 'The anchor was raised'],
        ['kid', 472, 330, 30, 'A young visitor wandered off'],
        ['sign', 280, 20, 40, 'The hall sign went dark', [[255,20,30],[305,20,30]]],
        ['seahorse', 486, 246, 32, 'The seahorse drifted behind the weed', [[480,215,28],[486,246,32],[480,278,26]]],
        ['crab', 386, 334, 28, 'The crab sidled away'],
      ],
    },
    {
      name: 'Festival Parade', paint: paintFestival, par: 205,
      blurb: 'The finale: a dragon, drummers and twelve changes.',
      diffs: [
        ['banner', 305, 166, 40, 'A street banner came down', [[305,140,32],[305,166,40],[305,195,30]]],
        ['bunting', 280, 162, 48, 'A bunting string vanished', [[40,160,44],[130,165,44],[220,162,44],[310,162,44],[400,165,44],[490,160,44]]],
        ['horn', 430, 216, 36, 'The dragon lost its horns'],
        ['tongue', 472, 268, 28, 'The dragon tongue turned blue'],
        ['drumstick', 64, 346, 28, 'A drumstick dropped'],
        ['stilthat', 522, 288, 28, 'The stilt walker swapped hats'],
        ['flag', 212, 362, 30, 'A crowd flag was lowered'],
        ['balloon', 66, 262, 30, 'A balloon escaped'],
        ['cat', 478, 356, 30, 'The crate cat jumped down'],
        ['kite', 158, 118, 36, 'The kite flew away', [[158,118,36],[170,170,30],[180,210,26]]],
        ['drum', 84, 336, 34, 'The festival drum turned teal'],
        ['balloon2', 470, 150, 30, 'The yellow balloon escaped'],
      ],
    },
  ];

  window.TwinScenes = { W, H, LEVELS };
})();
