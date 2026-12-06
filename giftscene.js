// 어디에 걸리나 (2026-11-29, the owner: the slanted board on the street photo "깨져보이는데, 똑바로 전광판이 보이도록해주고, 타임스퀘어
// 높은곳에 멋지게 걸리는 것처럼 표시를 해줘"): a gift board as a billboard high on a tower in a night square like Times Square, all drawn on the
// 2D canvas. giftart.js paintStreet hands it the board (paintGift, the card exactly as a plaza screen shows it, every style and the LED board
// before a style has come) and this module sets it in the scene:
//   - the board: a front-facing 16:9 rectangle (heroRect: never warped), big and sharp, in a dark metal bezel with its own soft halo
//   - the tower it hangs on, its glass face lit by the board's light (a tiny copy of the board blown up soft), a red warning light on top
//   - the zipper: a ticker band round the tower under the board, amber words on black (HERO_TICKER)
//   - two neighbouring towers with smaller billboards of invented shapes (a ring, a wave, a star, stripes: no word, ad, brand or logo)
//   - a night sky with two searchlights crossing, far towers in a warm haze
//   - the crowd far below, near the camera: heads tipped up, a few phones raised showing the board
// The scene's light (gradients, glows) lives here, not in giftart.js: the boards themselves stay flat (test/style-tokens.test.mjs).
// Cheap: the sky, towers, ticker and crowd are drawn once per canvas size and kept; a paint copies them and draws the board, its glow and
// the phones' tiny copies. Browser and node (OffscreenCanvas, or the scene without the kept layers).
// 협동 승격 (2026-11-29): a board at tier 2 or 3 (its view's ct, crowdart.js) gets its halo and a neon line round the bezel in the day's
// neon (gold at 3), and fireworks in the sky beside and above it, never over it. Only those move: the composed scene is kept on one canvas
// per page canvas (ANIM) and each frame copies it and draws the bursts (crowdart.js paintBursts, a pure function of time), at most 30
// times a second, while the canvas is in the page and the page is shown. prefers-reduced-motion, or no requestAnimationFrame: no moving
// bursts (reduced motion: none at all), the neon stays. A tier-1 board is drawn as before and nothing runs.
import { crowdLook, paintBursts, paintNeonRect, calmNow } from './crowdart.js?v=202612062112';
const SANS = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
const AMBER = '#ffb020';
function seeded(seed) { let h = 2166136261 >>> 0; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const mkCanvas = (w, h) => {
  if (typeof document !== 'undefined' && document.createElement) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  return null;
};
const smooth = (c) => { c.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in c) c.imageSmoothingQuality = 'high'; };

export const HERO = Object.freeze({ w: 0.68, top: 0.1, maxH: 0.66 }); // the board: its width as a share of the scene's, its top, its tallest
export const BOARD_W = 1024, BOARD_H = 576; // the size the board is drawn at before it is set in the scene
/** The board's rectangle in a W x H scene: 16:9, axis-aligned, centred across, high up. -> { x, y, w, h } in whole pixels. */
export function heroRect(W, H) {
  let w = W * HERO.w;
  if (w * 9 / 16 > H * HERO.maxH) w = H * HERO.maxH * 16 / 9;
  w = Math.round(w); const h = Math.round(w * 9 / 16);
  return { x: Math.round((W - w) / 2), y: Math.round(H * HERO.top), w, h };
}
export const HERO_TICKER = 'Wish Board  ★  TIMES SQUARE  ★  NEW YORK  ★  오늘의 전광판  ★  ';

// The neighbours' billboards: invented shapes in a few colours, never words.
const SIGNS = [
  { a: '#ff4fa3', b: '#6a2bd6', art: 'ring' }, { a: '#22c7c9', b: '#0d4f8a', art: 'wave' }, { a: '#ffb020', b: '#e0452a', art: 'star' },
  { a: '#3ddc97', b: '#0f5c4a', art: 'stripes' },
];
function signArt(c, s, x, y, w, h, k) {
  c.save(); c.shadowColor = s.a; c.shadowBlur = 26 * k; c.fillStyle = s.a; c.fillRect(x, y, w, h); c.restore();
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, s.a); g.addColorStop(1, s.b);
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const m = Math.min(w, h), cx = x + w * 0.62, cy = y + h * 0.42;
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.strokeStyle = 'rgba(255,255,255,0.85)';
  if (s.art === 'ring') { c.lineWidth = m * 0.12; c.beginPath(); c.arc(cx, cy, m * 0.28, 0, Math.PI * 2); c.stroke(); }
  else if (s.art === 'star') {
    c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? m * 0.14 : m * 0.34, t = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(cx + r * Math.cos(t), cy + r * Math.sin(t)); } c.closePath(); c.fill();
  } else if (s.art === 'wave') {
    c.lineWidth = m * 0.08; for (let j = 0; j < 3; j++) { c.beginPath(); for (let i = 0; i <= 12; i++) { const px = x + (w * i) / 12, py = y + h * (0.3 + j * 0.16) + Math.sin(i * 0.9 + j) * m * 0.07; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }
  } else { c.lineWidth = m * 0.1; for (let i = -3; i < 8; i++) { c.beginPath(); c.moveTo(x + i * m * 0.32, y + h); c.lineTo(x + i * m * 0.32 + h * 0.8, y); c.stroke(); } }
  // two bars where words would be (a neighbour never competes with the board)
  c.fillStyle = 'rgba(255,255,255,0.92)'; c.fillRect(x + w * 0.1, y + h * 0.74, w * 0.46, Math.max(1.5, h * 0.07));
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(x + w * 0.1, y + h * 0.85, w * 0.3, Math.max(1, h * 0.045));
  c.restore();
  c.lineWidth = Math.max(1, 3 * k); c.strokeStyle = '#0a0908'; c.strokeRect(x, y, w, h);
}
// A tower face: dark glass between thin mullions, floor lines, a few lit windows (seeded), a parapet and a red warning light on top.
function towerFace(c, x, y, w, h, k, rnd, tone = 0) {
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, ['#0e0c0b', '#0b0a0a', '#100d0c'][tone]); g.addColorStop(1, ['#16120f', '#12100e', '#18130f'][tone]);
  c.fillStyle = g; c.fillRect(x, y, w, h);
  const fw = 16 * k, fh = 19 * k;
  c.fillStyle = 'rgba(255,255,255,0.035)';
  for (let xx = x + fw; xx < x + w; xx += fw) c.fillRect(xx, y, Math.max(1, k), h);
  c.fillStyle = 'rgba(0,0,0,0.45)';
  for (let yy = y + fh; yy < y + h; yy += fh) c.fillRect(x, yy, w, Math.max(1, 2 * k));
  for (let yy = y + 4 * k; yy < y + h; yy += fh) for (let xx = x + 3 * k; xx < x + w - fw * 0.6; xx += fw) {
    const r = rnd(); if (r > 0.06) continue;
    c.fillStyle = r < 0.04 ? 'rgba(255,190,110,0.5)' : 'rgba(170,200,255,0.3)';
    c.fillRect(xx, yy, fw - 6 * k, fh - 8 * k);
  }
  if (y > 0) {
    c.fillStyle = '#1d1915'; c.fillRect(x - 2 * k, y - 5 * k, w + 4 * k, 6 * k);
    const lx = x + w * (tone === 2 ? 0.2 : 0.8);
    c.save(); c.shadowColor = '#ff2a1a'; c.shadowBlur = 10 * k; c.fillStyle = '#ff4a3a'; c.beginPath(); c.arc(lx, y - 9 * k, 2.6 * k, 0, Math.PI * 2); c.fill(); c.restore();
  }
}

// The kept layers of a W x H scene: bg (everything behind the board) and fg (the crowd), and where the phones are.
function drawBack(c, W, H) {
  const k = Math.min(W / 1024, H / 576), R = heroRect(W, H), rnd = seeded('times-square-hero');
  // the sky: near black over a warm city haze
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#040407'); g.addColorStop(0.5, '#0c0a0e'); g.addColorStop(1, '#2b170b');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // searchlights from behind the towers on both sides, crossing high
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [bx, tx, tw] of [[W * 0.13, W * 0.34, W * 0.07], [W * 0.88, W * 0.6, W * 0.07]]) {
    g = c.createLinearGradient(0, H, 0, 0); g.addColorStop(0, 'rgba(255,226,180,0.26)'); g.addColorStop(1, 'rgba(255,226,180,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(bx - 3 * k, H * 0.7); c.lineTo(bx + 3 * k, H * 0.7); c.lineTo(tx + tw / 2, -H * 0.05); c.lineTo(tx - tw / 2, -H * 0.05); c.closePath(); c.fill();
  }
  c.restore();
  // far towers in the haze
  for (let i = 0; i < 14; i++) {
    const w = (40 + rnd() * 60) * k, x = (i / 14) * W - 10 * k + rnd() * 20 * k, top = H * (0.08 + rnd() * 0.3);
    c.fillStyle = '#0d0b0c'; c.fillRect(x, top, w, H - top);
    for (let yy = top + 6 * k; yy < H; yy += 11 * k) for (let xx = x + 4 * k; xx < x + w - 6 * k; xx += 9 * k) if (rnd() < 0.08) { c.fillStyle = 'rgba(255,190,110,0.32)'; c.fillRect(xx, yy, 4 * k, 5 * k); }
  }
  g = c.createLinearGradient(0, H * 0.2, 0, H); g.addColorStop(0, 'rgba(60,34,16,0)'); g.addColorStop(1, 'rgba(70,38,16,0.55)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // the neighbours, a tower each side with smaller billboards
  const gap = 18 * k, tx0 = R.x - 34 * k, tx1 = R.x + R.w + 34 * k, lw = tx0 - gap, rw = W - tx1 - gap;
  towerFace(c, -6 * k, H * 0.2, lw + 6 * k, H, k, rnd, 1);
  towerFace(c, tx1 + gap, H * 0.13, rw + 6 * k, H, k, rnd, 2);
  for (const [x, y, w, h, i] of [
    [lw * 0.12, H * 0.3, lw * 0.76, H * 0.3, 0], [lw * 0.06, H * 0.66, lw * 0.88, lw * 0.5, 1],
    [tx1 + gap + rw * 0.1, H * 0.2, rw * 0.84, rw * 0.5, 2], [tx1 + gap + rw * 0.14, H * 0.4, rw * 0.72, H * 0.28, 3],
  ]) signArt(c, SIGNS[i], x, y, w, h, k);
  // the tower the board hangs on
  const ty = Math.max(8 * k, R.y - 36 * k);
  towerFace(c, tx0, ty, tx1 - tx0, H, k, rnd, 0);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(tx0, ty, 3 * k, H); c.fillRect(tx1 - 3 * k, ty, 3 * k, H);
  // the zipper under the board
  const zy = R.y + R.h + 26 * k, zh = 28 * k;
  c.fillStyle = '#050403'; c.fillRect(tx0, zy, tx1 - tx0, zh);
  c.fillStyle = 'rgba(255,176,32,0.18)'; c.fillRect(tx0, zy, tx1 - tx0, 1.5 * k); c.fillRect(tx0, zy + zh - 1.5 * k, tx1 - tx0, 1.5 * k);
  c.save(); c.beginPath(); c.rect(tx0 + 4 * k, zy, tx1 - tx0 - 8 * k, zh); c.clip();
  c.font = `800 ${Math.round(16 * k)}px ${SANS}`; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.shadowColor = 'rgba(255,176,32,0.8)'; c.shadowBlur = 8 * k; c.fillStyle = AMBER;
  const tw = Math.max(1, c.measureText(HERO_TICKER).width);
  for (let x = tx0 - tw * 0.37; x < tx1; x += tw) c.fillText(HERO_TICKER, x, zy + zh / 2 + 1);
  c.restore();
  // the street's glow rising from below
  g = c.createLinearGradient(0, H * 0.72, 0, H); g.addColorStop(0, 'rgba(255,150,60,0)'); g.addColorStop(1, 'rgba(255,150,60,0.16)');
  c.fillStyle = g; c.fillRect(0, H * 0.72, W, H * 0.28);
  return rnd;
}
function drawCrowd(c, W, H, rnd) {
  const k = Math.min(W / 1024, H / 576), phones = [], people = [];
  for (let i = 0; i < 38; i++) { const near = rnd(); people.push({ x: rnd() * W, s: (0.55 + near * 0.75) * k, y: H + (8 - near * 18) * k * 1.2, near }); }
  people.sort((a, b) => a.near - b.near);
  for (const p of people) {
    const { s, x, y } = p, hr = 15 * s;
    c.fillStyle = p.near > 0.6 ? '#030202' : '#0a0706';
    c.beginPath(); c.ellipse(x, y - 4 * s, 34 * s, 22 * s, 0, Math.PI, 0); c.lineTo(x + 34 * s, H); c.lineTo(x - 34 * s, H); c.closePath(); c.fill(); // shoulders
    c.beginPath(); c.ellipse(x, y - 30 * s, hr * 0.92, hr, -0.12 + rnd() * 0.24, 0, Math.PI * 2); c.fill(); // a head tipped up
    c.strokeStyle = 'rgba(255,190,120,0.22)'; c.lineWidth = Math.max(1, 1.6 * s); c.beginPath(); c.ellipse(x, y - 30 * s, hr * 0.92, hr, 0, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); // rim light
    if (rnd() < 0.2 && phones.length < 4 && x > W * 0.08 && x < W * 0.92) {
      const pw = 15 * s, ph = 26 * s, px = x + (rnd() < 0.5 ? -1 : 1) * 22 * s - pw / 2, py = y - 70 * s;
      c.save(); c.strokeStyle = '#030202'; c.lineWidth = 7 * s; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + (px + pw / 2 > x ? 16 : -16) * s, y - 6 * s); c.lineTo(px + pw / 2, py + ph * 0.8); c.stroke(); c.restore(); // the arm
      c.fillStyle = '#020202'; c.fillRect(px - 1.5 * s, py - 1.5 * s, pw + 3 * s, ph + 3 * s);
      phones.push({ x: px, y: py, w: pw, h: ph });
    }
  }
  return phones;
}
let KEPT = null; // { W, H, bg, fg, phones }
function layers(W, H) {
  if (KEPT && KEPT.W === W && KEPT.H === H) return KEPT;
  const bg = mkCanvas(W, H), fg = mkCanvas(W, H);
  if (!bg || !fg) return null;
  const rnd = drawBack(bg.getContext('2d'), W, H), phones = drawCrowd(fg.getContext('2d'), W, H, rnd);
  KEPT = { W, H, bg, fg, phones };
  return KEPT;
}
// The bezel: a dark metal frame with a lit top edge and four bolts, three mounting brackets under it.
function bezel(c, R, b, k) {
  const g = c.createLinearGradient(0, R.y - b, 0, R.y + R.h + b); g.addColorStop(0, '#3a332b'); g.addColorStop(0.08, '#1c1915'); g.addColorStop(1, '#0c0b0a');
  c.fillStyle = g; c.fillRect(R.x - b, R.y - b, R.w + 2 * b, R.h + 2 * b);
  c.fillStyle = '#000000'; c.fillRect(R.x - 2 * k, R.y - 2 * k, R.w + 4 * k, R.h + 4 * k);
  c.fillStyle = 'rgba(255,255,255,0.18)';
  for (const [x, y] of [[R.x - b / 2, R.y - b / 2], [R.x + R.w + b / 2, R.y - b / 2], [R.x - b / 2, R.y + R.h + b / 2], [R.x + R.w + b / 2, R.y + R.h + b / 2]]) { c.beginPath(); c.arc(x, y, Math.max(1, 2 * k), 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#0b0a09';
  for (const f of [0.18, 0.5, 0.82]) c.fillRect(R.x + R.w * f - 5 * k, R.y + R.h + b, 10 * k, 12 * k);
}

let BOARD = null, GLOW = null, DOT = null;
// The page canvases whose board moves (tier 2+): canvas -> { snap: the composed scene, look, R, b, last, seen, miss }. One loop for all.
const ANIM = new Map();
let RAF = 0;
const FRAME_MS = 33;
const canAnimate = () => typeof requestAnimationFrame === 'function';
const coarse = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(pointer: coarse)').matches; } catch { return false; } };
function tick(now) {
  RAF = 0;
  const hidden = typeof document !== 'undefined' && !!document.hidden;
  for (const [cv, a] of ANIM) {
    // a canvas the page dropped is forgotten (one never put in the page is given about 4 s to get there)
    if (cv.isConnected === false) { if (a.seen || ++a.miss > 120) { ANIM.delete(cv); continue; } } else a.seen = true;
    if (hidden || now - a.last < FRAME_MS || cv.width !== a.snap.width || cv.height !== a.snap.height) continue;
    a.last = now;
    const c = cv.getContext('2d');
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.drawImage(a.snap, 0, 0); c.restore();
    paintBursts(c, now / 1000, a.R, a.look, cv.width, cv.height, a.b);
  }
  if (ANIM.size) RAF = requestAnimationFrame(tick);
}
// After a paint: keep the composed scene and let the loop draw the bursts over it (look.lanes > 0), or stop moving this canvas. -> moving
function keepMoving(canvas, look, R, b) {
  if (!look.lanes || !canAnimate()) { ANIM.delete(canvas); return false; }
  let a = ANIM.get(canvas);
  if (!a || a.snap.width !== canvas.width || a.snap.height !== canvas.height) {
    const snap = mkCanvas(canvas.width, canvas.height);
    if (!snap) { ANIM.delete(canvas); return false; }
    a = { snap, look, R, b, last: 0, seen: false, miss: 0 }; ANIM.set(canvas, a);
  }
  const s = a.snap.getContext('2d');
  s.save(); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'copy'; s.drawImage(canvas, 0, 0); s.restore();
  a.look = look; a.R = R; a.b = b;
  if (!RAF) RAF = requestAnimationFrame(tick);
  return true;
}
/** How many page canvases the scene is moving now (tests, a capture pass). */
export const movingScenes = () => ANIM.size;

/**
 * The scene on canvas, the board drawn by drawBoard(boardCanvas) on a BOARD_W x BOARD_H canvas first, then set in its rectangle (heroRect)
 * with one drawImage: never warped, never cut. g: the board's view, read for its co-op tier (ct) only (2026-11-29; none: tier 1).
 */
export function paintScene(canvas, drawBoard, g = null) {
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, R = heroRect(W, H), k = Math.min(W / 1024, H / 576);
  const look = crowdLook(g, { motion: true, calm: calmNow(), low: coarse() });
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  const L = layers(W, H);
  if (L) c.drawImage(L.bg, 0, 0); else { drawBack(c, W, H); }
  if (!BOARD) { BOARD = mkCanvas(BOARD_W, BOARD_H); GLOW = mkCanvas(48, 27); DOT = mkCanvas(1, 1); }
  const b = Math.max(4, Math.round(12 * k));
  if (BOARD) {
    drawBoard(BOARD);
    // the light it spills: a tiny copy of the board, blown up soft over the wall around it
    let ink = 'rgba(255,176,32,0.5)';
    try { const d = DOT.getContext('2d'); d.drawImage(BOARD, 0, 0, 1, 1); const p = d.getImageData(0, 0, 1, 1).data; if (p && p.length >= 3) ink = `rgba(${p[0]},${p[1]},${p[2]},0.85)`; } catch { /* the amber */ }
    const gl = GLOW.getContext('2d'), gw = GLOW.width, gh = GLOW.height, sx = gw / W, sy = gh / H, ex = R.w * 0.14, ey = R.h * 0.22;
    gl.save(); gl.clearRect(0, 0, gw, gh); smooth(gl);
    gl.drawImage(BOARD, (R.x - ex) * sx, (R.y - ey) * sy, (R.w + 2 * ex) * sx, (R.h + 2 * ey) * sy);
    gl.globalCompositeOperation = 'destination-in';
    const cy = (R.y + R.h / 2) * sy, rg = gl.createRadialGradient(gw / 2, cy, 0, gw / 2, cy, gw * 0.5);
    rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.6, 'rgba(0,0,0,0.5)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    gl.fillStyle = rg; gl.fillRect(0, 0, gw, gh); gl.restore();
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.34; smooth(c); c.drawImage(GLOW, 0, 0, W, H); c.restore();
    // the halo, the bezel, then the board: a flat, front-facing rectangle
    c.save(); c.shadowColor = look.frame ? look.hex : ink; c.shadowBlur = (look.frame ? 64 : 46) * k; c.fillStyle = '#0a0908'; c.fillRect(R.x - b, R.y - b, R.w + 2 * b, R.h + 2 * b); c.restore();
    bezel(c, R, b, k);
    if (look.frame) paintNeonRect(c, R.x - b, R.y - b, R.w + 2 * b, R.h + 2 * b, look.hex, Math.max(1.5, 4 * k)); // the tier's neon round the bezel
    smooth(c); c.drawImage(BOARD, R.x, R.y, R.w, R.h);
    const sh = c.createLinearGradient(0, R.y, 0, R.y + R.h * 0.45); sh.addColorStop(0, 'rgba(255,255,255,0.06)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); // a faint glass sheen
    c.fillStyle = sh; c.fillRect(R.x, R.y, R.w, R.h * 0.45);
  } else { bezel(c, R, b, k); c.fillStyle = '#000000'; c.fillRect(R.x, R.y, R.w, R.h); }
  if (L) {
    c.drawImage(L.fg, 0, 0);
    if (BOARD) for (const p of L.phones) { const ph = p.w * 9 / 16; c.fillStyle = '#111111'; c.fillRect(p.x, p.y, p.w, p.h); c.drawImage(BOARD, p.x, p.y + (p.h - ph) / 2, p.w, ph); } // the phones show the board too
  }
  c.restore();
  // the tier's fireworks, never over the board and its neon: moved by the loop, or one still frame of them where nothing can move (no
  // requestAnimationFrame: a test, a capture); none under prefers-reduced-motion (look.lanes 0)
  const bb = b + Math.max(3, 8 * k);
  if (!keepMoving(canvas, look, R, bb) && look.lanes) paintBursts(c, 0.5, R, look, W, H, bb);
}
