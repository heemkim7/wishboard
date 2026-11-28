// 선물 전광판, direction D (티켓 · 탑승권): the board as a printed boarding pass / admission ticket lying on a night-sky table. The body
// (left) carries the name big, the message and the info cells (FROM, DATE, GATE, SEAT); the stub (right, past a perforated line with
// two half-round notches) carries the name small, a rubber stamp and a barcode drawn from the name. Canvas 2D only: paths and fillText,
// no images, no DOM, deterministic (every "random" thing is seeded from the day and the name), so the same call can paint the plaza
// texture (1024 x 576), the film's frames and the 1200 x 630 link card. Layout is done in a design space 576 high and as wide as the
// canvas's aspect asks (1024 for the board, ~1097 for the link card); the stub keeps its width and the body takes the rest.
//   drawBoard(canvas, { occ, to, msg, from, n }, { share, brand })
// Fonts (all SIL OFL, Google Fonts): Black Han Sans (the name, the destination, the stamp), IBM Plex Sans KR (labels, message, cells),
// Nanum Gothic Coding (ticket numbers, the seat). Load them before painting (boardFontsReady); without them the stacks fall back.

export const NAME_FONT = '"Black Han Sans", "Do Hyeon", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
export const BODY_FONT = '"IBM Plex Sans KR", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
export const NUM_FONT = '"Nanum Gothic Coding", ui-monospace, Consolas, "Malgun Gothic", monospace';

const PAPER = '#F5EFE3', INK = '#1E2A44', RULE = '#9AA3B5', LABEL = '#6A7389', STAMP = '#D6453D', MSG = '#3A4560';
const TAU = Math.PI * 2;
const STUB = 254; // the stub's width in design units

// Per day: the accent, the gate (the day's name), the pun destination, the stamp's middle, the default message.
// admit: an admission ticket (ADMIT ONE · 입장권) instead of a boarding pass. heart: the punch hole is a heart.
export const OCCASIONS = Object.freeze({
  bday: { acc: '#E8505B', gate: '생일', dest: '행복행', stamp: ['HAPPY', 'DAY'], hint: '태어나 줘서 고마워!' },
  anniv: { acc: '#7E57C2', gate: '기념일', dest: '영원행', stamp: 'heart', hint: '함께라서 행복해', heart: true },
  love: { acc: '#E2688F', gate: '사랑', dest: '설렘행', stamp: 'heart', hint: '항상 고마워, 사랑해', heart: true },
  pass: { acc: '#2E8B57', gate: '합격', dest: '합격행', stamp: ['합격'], hint: '고생 많았어, 정말 축하해!', admit: true },
  grad: { acc: '#1F4E9C', gate: '졸업·승진', dest: '꽃길행', stamp: ['축하'], hint: '새 출발을 응원해!' },
  cheer: { acc: '#F2A12B', gate: '응원', dest: '성공행', stamp: ['파이팅'], hint: '넌 할 수 있어!', admit: true },
  just: { acc: '#5F7A8A', gate: '그냥', dest: '좋은날행', stamp: ['GOOD', 'DAY'], hint: '오늘도 좋은 하루 보내' },
  thanks: { acc: '#C98A3A', gate: '감사', dest: '감동행', stamp: ['THANK', 'YOU'], hint: '늘 고마워요, 덕분이에요' },
  // 내 전광판: a VIP pass about oneself, black band with gold words, "by name", no From.
  me: { acc: '#111111', gate: '나의 날', dest: '갓생행', stamp: ['MVP'], hint: '오늘의 나를 응원해요', gold: '#E2B653' },
});

const arr = (s) => Array.from(String(s ?? ''));
function seeded(seed) { let h = 2166136261 >>> 0; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const rgb = (hex) => { const v = parseInt(hex.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
const hex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// The accent as text on paper (darkened until it reads), and the band's text colour (white or ink, whichever reads better).
const TONES = {};
for (const [k, o] of Object.entries(OCCASIONS)) {
  let deep = o.acc; for (let i = 0; i < 12 && contrast(deep, PAPER) < 4; i++) deep = mix(deep, INK, 0.12);
  TONES[k] = { deep, onBand: o.gold || (contrast('#FFFFFF', o.acc) >= 3 ? '#FFFFFF' : INK), deco: o.gold || o.acc,
    night: mix(INK, o.acc === '#111111' ? '#000000' : o.acc, 0.2) };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Shapes
function heartPath(c, x, y, s) { // top notch at (x, y + 0.28 s), point at (x, y + s)
  c.beginPath();
  c.moveTo(x, y + s * 0.28);
  c.bezierCurveTo(x - s * 0.04, y + s * 0.02, x - s * 0.52, y - s * 0.02, x - s * 0.52, y + s * 0.32);
  c.bezierCurveTo(x - s * 0.52, y + s * 0.6, x - s * 0.18, y + s * 0.76, x, y + s);
  c.bezierCurveTo(x + s * 0.18, y + s * 0.76, x + s * 0.52, y + s * 0.6, x + s * 0.52, y + s * 0.32);
  c.bezierCurveTo(x + s * 0.52, y - s * 0.02, x + s * 0.04, y + s * 0.02, x, y + s * 0.28);
  c.closePath();
}
function sparkle(c, x, y, r) { // a four-point twinkle
  c.beginPath(); c.moveTo(x, y - r);
  c.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y); c.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
  c.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y); c.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
  c.closePath();
}
function starPath(c, x, y, r, rot = 0) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath();
}
// A top-down airliner, nose to +x, s = half its length (the wingspan is about the same).
function planePath(c, x, y, s, rot = 0) {
  const P = [[0.84, 0.1], [0.22, 0.1], [-0.2, 0.92], [-0.38, 0.92], [-0.16, 0.1], [-0.62, 0.1], [-0.82, 0.42], [-0.95, 0.42], [-0.86, 0.06], [-0.98, 0.04]];
  const cs = Math.cos(rot), sn = Math.sin(rot), at = (px, py) => [x + (px * cs - py * sn) * s, y + (px * sn + py * cs) * s];
  c.beginPath(); c.moveTo(...at(1, 0));
  c.quadraticCurveTo(...at(1, 0.1), ...at(P[0][0], P[0][1]));
  for (const [px, py] of P.slice(1)) c.lineTo(...at(px, py));
  for (const [px, py] of P.slice().reverse()) c.lineTo(...at(px, -py));
  c.quadraticCurveTo(...at(1, -0.1), ...at(1, 0));
  c.closePath();
}
// Text with tracking (canvas letterSpacing is not everywhere yet): drawn a character at a time. align 'left' | 'right' | 'center'.
function spaced(c, text, x, y, sp, align = 'left') {
  const ch = arr(text), w = ch.reduce((a, t) => a + c.measureText(t).width, 0) + sp * Math.max(0, ch.length - 1);
  let cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  const a0 = c.textAlign; c.textAlign = 'left';
  for (const t of ch) { c.fillText(t, cx, y); cx += c.measureText(t).width + sp; }
  c.textAlign = a0;
  return w;
}
const spacedW = (c, text, sp) => { const ch = arr(text); return ch.reduce((a, t) => a + c.measureText(t).width, 0) + sp * Math.max(0, ch.length - 1); };

// The ticket's outline: a rounded rectangle with a half-round notch at the top and bottom of the perforation.
function ticketPath(c, T) {
  const { x0, y0, x1, y1, px, r, nr } = T;
  c.beginPath();
  c.moveTo(x0 + r, y0); c.lineTo(px - nr, y0); c.arc(px, y0, nr, Math.PI, 0, true);
  c.lineTo(x1 - r, y0); c.arcTo(x1, y0, x1, y0 + r, r); c.lineTo(x1, y1 - r); c.arcTo(x1, y1, x1 - r, y1, r);
  c.lineTo(px + nr, y1); c.arc(px, y1, nr, 0, Math.PI, true);
  c.lineTo(x0 + r, y1); c.arcTo(x0, y1, x0, y1 - r, r); c.lineTo(x0, y0 + r); c.arcTo(x0, y0, x0 + r, y0, r);
  c.closePath();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Words
function fitSize(c, text, font, max, min, maxW, step = 2) {
  let s = max; for (; s > min; s -= step) { c.font = font(s); if (c.measureText(text).width <= maxW) return s; }
  c.font = font(min); return min;
}
function ellipsize(c, text, maxW) {
  if (c.measureText(text).width <= maxW) return text;
  const a = arr(text); while (a.length && c.measureText(a.join('') + '…').width > maxW) a.pop();
  return a.join('').trimEnd() + '…';
}
function wrap(text, maxW, measure, lines) {
  const out = []; let cur = '';
  for (const ch of arr(text)) {
    const t = cur + ch;
    if (cur && measure(t) > maxW) {
      const sp = cur.lastIndexOf(' ');
      if (sp > 0 && ch !== ' ') { out.push(cur.slice(0, sp)); cur = cur.slice(sp + 1) + ch; } else { out.push(cur); cur = ch === ' ' ? '' : ch; }
    } else cur = t;
  }
  if (cur) out.push(cur);
  if (out.length <= lines) return out;
  const keep = out.slice(0, lines); let last = arr(keep[lines - 1]);
  while (last.length && measure(last.join('') + '…') > maxW) last.pop();
  keep[lines - 1] = last.join('').trimEnd() + '…';
  return keep;
}
// Two lines broken at the space that makes the longer line shortest (a break after , ! ? . counts a little shorter). null if none fits.
function balanced(text, maxW, measure) {
  const a = arr(text); let best = null, bw = Infinity;
  a.forEach((ch, i) => {
    if (ch !== ' ') return;
    const l = a.slice(0, i).join('').trim(), r = a.slice(i + 1).join('').trim();
    if (!l || !r) return;
    const wl = measure(l), wr = measure(r); if (wl > maxW || wr > maxW) return;
    const w = Math.max(wl, wr) * (/[,!?.~]$/.test(l) ? 0.88 : 1);
    if (w < bw) { bw = w; best = [l, r]; }
  });
  return best;
}
// The name split in two where the longer half is shortest (a space is preferred; never inside a Latin word if it can be helped).
function splitName(c, name, preW) {
  const a = arr(name); let best = [name, ''], bw = Infinity;
  for (let i = 1; i < a.length; i++) {
    const l = a.slice(0, i).join('').trim(), r = a.slice(i).join('').trim();
    if (!l || !r) continue;
    let w = Math.max(preW + c.measureText(l).width, c.measureText(r).width);
    if (a[i - 1] === ' ' || a[i] === ' ') w *= 0.75;
    else if (/[A-Za-z0-9]/.test(a[i - 1]) && /[A-Za-z0-9]/.test(a[i])) w *= 1.6;
    if (w < bw) { bw = w; best = [l, r]; }
  }
  return best;
}
const nameFont = (s) => `${s}px ${NAME_FONT}`;
const msgFont = (s) => `500 ${s}px ${BODY_FONT}`;

// The name and the message, laid out together in [top, bottom]: the name as big as it can be while the message still fits.
function layoutWords(c, name, msg, maxW, avail, me) {
  const preFont = (s) => `700 ${Math.round(s * 0.24)}px ${BODY_FONT}`;
  const preW = (s) => { if (!me) return 0; c.font = preFont(s); return c.measureText('by').width + s * 0.12; };
  const gap = (ns) => Math.max(10, ns * 0.12);
  const msgOptions = (room) => { // the biggest message that fits `room` high: one line 36..30, two lines 34..26, else two lines cut
    for (let ms = 36; ms >= 30; ms -= 2) { c.font = msgFont(ms); if (c.measureText(msg).width <= maxW && ms * 1.34 <= room) return { ms, lines: [msg] }; }
    for (let ms = 34; ms >= 26; ms -= 2) {
      if (2 * ms * 1.34 > room) continue;
      c.font = msgFont(ms); const m = (t) => c.measureText(t).width;
      if (m(msg) <= maxW) return { ms, lines: [msg] };
      const b = balanced(msg, maxW, m); if (b) return { ms, lines: b };
      const w = wrap(msg, maxW, m, 99); if (w.length <= 2) return { ms, lines: w };
    }
    const ms = 26; c.font = msgFont(ms); return { ms, lines: wrap(msg, maxW, (t) => c.measureText(t).width, 2 * 26 * 1.34 <= room ? 2 : 1) };
  };
  // one line, 148 .. 88
  for (let ns = 148; ns >= 88; ns -= 4) {
    c.font = nameFont(ns); const w = preW(ns) + (c.font = nameFont(ns), c.measureText(name).width);
    if (w > maxW) continue;
    const nh = ns * 1.02, room = avail - nh - gap(ns), m = msgOptions(room);
    if (m.lines.length * m.ms * 1.34 <= room + 0.5 && (m.ms >= 28 || ns <= 104)) return { ns, nameLines: [name], ...m, gap: gap(ns), preW: preW(ns), preFont };
  }
  // two lines, 116 .. 52
  c.font = nameFont(100); const [l, r] = splitName(c, name, preW(100));
  for (let ns = 116; ns >= 52; ns -= 4) {
    c.font = nameFont(ns); const pw = preW(ns); c.font = nameFont(ns);
    if (Math.max(pw + c.measureText(l).width, c.measureText(r).width) > maxW) continue;
    const nh = 2 * ns * 0.98, room = avail - nh - gap(ns), m = msgOptions(room);
    if ((m.lines.length * m.ms * 1.34 <= room + 0.5 && (m.ms >= 30 || ns <= 72)) || ns <= 56) return { ns, nameLines: [l, r], ...m, gap: gap(ns), preW: pw, preFont, two: true };
  }
  c.font = nameFont(52); return { ns: 52, nameLines: [l, r], ...msgOptions(avail - 110), gap: 10, preW: preW(52), preFont, two: true };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The rubber stamp: a double ring with words round it, the day's word (or a heart) in the middle, a little crooked, the ink broken.
function rubberStamp(c, cx, cy, r, rot, O, rnd, admit) {
  c.save(); c.translate(cx, cy); c.rotate(rot);
  c.globalAlpha = 0.9; c.strokeStyle = STAMP; c.fillStyle = STAMP;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.lineWidth = 5; c.stroke();
  c.beginPath(); c.arc(0, 0, r - 8, 0, TAU); c.lineWidth = 1.6; c.stroke();
  c.beginPath(); c.arc(0, 0, r - 30, 0, TAU); c.lineWidth = 2.4; c.stroke();
  // words round the ring: the top reads left to right over the top, the bottom left to right under the bottom
  const ring = (text, top) => {
    c.font = `700 13px ${BODY_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const rr = r - 19, sp = 2.2, ch = arr(text), ws = ch.map((t) => c.measureText(t).width), total = ws.reduce((a, b) => a + b, 0) + sp * (ch.length - 1);
    let a = (top ? -Math.PI / 2 : Math.PI / 2) + (top ? -1 : 1) * (total / 2) / rr;
    ch.forEach((t, i) => {
      const half = ws[i] / 2 / rr; a += (top ? 1 : -1) * half;
      c.save(); c.rotate(a); c.translate(rr, 0); c.rotate(top ? Math.PI / 2 : -Math.PI / 2); c.fillText(t, 0, 0); c.restore();
      a += (top ? 1 : -1) * (half + sp / rr);
    });
  };
  ring('WISH BOARD', true);
  ring(admit ? 'ADMITTED' : 'APPROVED', false);
  for (const sx of [-1, 1]) { starPath(c, sx * (r - 19), 0, 6); c.fill(); }
  // the middle
  const inner = (r - 34) * 2;
  if (O.stamp === 'heart') { heartPath(c, 0, -inner * 0.36, inner * 0.68); c.fill(); }
  else {
    const lines = O.stamp; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (lines.length === 1) {
      const s = fitSize(c, lines[0], nameFont, 52, 20, inner * 0.86);
      c.font = nameFont(s); c.fillText(lines[0], 0, s * 0.04);
      c.fillRect(-inner * 0.36, -s * 0.62, inner * 0.72, 2.2); c.fillRect(-inner * 0.36, s * 0.62, inner * 0.72, 2.2);
    } else {
      const s = Math.min(...lines.map((t) => fitSize(c, t, nameFont, 34, 14, inner * 0.84)));
      c.font = nameFont(s); lines.forEach((t, i) => c.fillText(t, 0, (i - (lines.length - 1) / 2) * s * 1.02 + s * 0.04));
    }
  }
  // broken ink: specks and scuffs of paper over the stamp
  c.globalAlpha = 1; c.fillStyle = PAPER;
  c.save(); c.beginPath(); c.arc(0, 0, r + 4, 0, TAU); c.clip();
  c.beginPath();
  for (let i = 0; i < 150; i++) {
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * (r + 2), sz = 0.5 + rnd() * rnd() * 1.9, ex = Math.cos(a) * d, ey = Math.sin(a) * d, rx = sz * (1 + rnd()), ro = rnd() * TAU;
    c.moveTo(ex + Math.cos(ro) * rx, ey + Math.sin(ro) * rx); c.ellipse(ex, ey, rx, sz, ro, 0, TAU);
  }
  c.fill();
  // one worn patch where the stamp was pressed lighter
  const wa = rnd() * TAU; c.globalAlpha = 0.3;
  c.beginPath(); c.ellipse(Math.cos(wa) * r * 0.42, Math.sin(wa) * r * 0.42, r * 0.3, r * 0.15, wa + Math.PI / 2, 0, TAU); c.fill();
  c.restore();
  c.restore();
}

function barcode(c, x, y0, y1, w, rnd) { // a vertical barcode: bars run across, stacked down the strip
  c.fillStyle = INK; let y = y0;
  const L = (k) => Math.max(1.2, k * 1.7);
  c.fillRect(x, y, w, L(1)); y += L(2); c.fillRect(x, y, w, L(1)); y += L(2); // guard
  while (y < y1 - 12) { const b = L(1 + Math.floor(rnd() * 4)), g = L(1 + Math.floor(rnd() * 3)); if (y + b > y1 - 8) break; c.fillRect(x, y, w, b); y += b + g; }
  y = Math.max(y, y1 - 8); c.fillRect(x, y1 - 7, w, L(1)); c.fillRect(x, y1 - 1.7, w, L(1));
}

// ---------------------------------------------------------------------------------------------------------------------------------
// g: { occ, to, msg, from, n (friends' messages, shown as a small chip when > 0), date (optional, shown in the DATE cell; else 오늘) }.
// opts: { share: the 1200 x 630 link card (the canvas is set to that size) with the plaza's name, brand: the WISH BOARD mark (default on) }.
export function drawBoard(canvas, g = {}, opts = {}) {
  if (opts.share && (canvas.width !== 1200 || canvas.height !== 630)) { canvas.width = 1200; canvas.height = 630; }
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const k = H / 576, D = W / k; // design units: 576 high, D wide
  const occ = Object.hasOwn(OCCASIONS, String(g.occ)) ? String(g.occ) : 'bday', O = OCCASIONS[occ], Tn = TONES[occ], me = occ === 'me';
  const n = Math.max(0, Math.floor(Number(g.n) || 0));
  const name = arr(g.to).slice(0, 12).join('').trim() || (me ? '나' : '당신');
  const from = me ? '' : arr(g.from).slice(0, 12).join('').trim();
  const msg = arr(String(g.msg ?? '').replace(/\s+/g, ' ').trim()).slice(0, 60).join('') || O.hint;
  const brand = opts.brand !== false || opts.share;
  const seed = seeded(occ + '|' + name), hash = Math.floor(seeded('no|' + name + '|' + from)() * 1e9);
  c.save(); c.setTransform(k, 0, 0, k, 0, 0);
  c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineCap = 'butt'; c.setLineDash([]);

  // the table: a night sky in the day's colour
  c.fillStyle = Tn.night; c.fillRect(0, 0, D, 576);
  { const rs = seeded('sky' + occ); c.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 70; i++) { const x = rs() * D, y = rs() * 576, r = 0.5 + rs() * 1.1; c.fillRect(x, y, r, r); } }

  const T = { x0: 14, y0: 14, x1: D - 14, y1: 562, px: D - STUB, r: 18, nr: 18 };
  // the ticket with its shadow (a few offset fills: a blur costs several ms on the GPU)
  c.save(); c.fillStyle = 'rgba(5,10,25,0.16)';
  for (const [dx, dy] of [[0, 6], [0, 4], [1, 3]]) { c.translate(dx, dy); ticketPath(c, T); c.fill(); c.translate(-dx, -dy); }
  c.restore();
  ticketPath(c, T); c.fillStyle = PAPER; c.fill();

  c.save(); ticketPath(c, T); c.clip();
  // paper: a soft light in the middle, darker toward the edges, grain and a few fibres
  const pg = c.createRadialGradient(D * 0.42, 260, 60, D * 0.42, 260, D * 0.75);
  pg.addColorStop(0, 'rgba(255,255,255,0.40)'); pg.addColorStop(1, 'rgba(140,110,60,0.10)'); c.fillStyle = pg; c.fillRect(0, 0, D, 576);
  { const rg = seeded('grain'), dark = new Path2D(), light = new Path2D();
    for (let i = 0; i < 700; i++) { const x = rg() * D, y = 90 + rg() * 480, s = 0.6 + rg() * 1.3; (i & 1 ? dark : light).rect(x, y, s, s); }
    c.fillStyle = 'rgba(90,70,40,0.07)'; c.fill(dark); c.fillStyle = 'rgba(255,255,255,0.16)'; c.fill(light);
    c.beginPath(); for (let i = 0; i < 40; i++) { const x = rg() * D, y = 92 + rg() * 470, a = rg() * TAU, l = 6 + rg() * 14; c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.6, y + Math.sin(a + 0.6) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l); }
    c.lineWidth = 0.8; c.strokeStyle = 'rgba(110,90,60,0.07)'; c.stroke(); }
  // the band, with a guilloche of fine waves
  const BH = 78;
  c.fillStyle = O.acc; c.fillRect(0, 0, D, T.y0 + BH);
  c.lineWidth = 1; c.strokeStyle = me ? 'rgba(226,182,83,0.16)' : 'rgba(255,255,255,0.13)';
  for (let j = 0; j < 7; j++) { c.beginPath(); for (let x = 0; x <= D; x += 8) { const y = T.y0 + 8 + j * 10 + 5 * Math.sin(x / 38 + j * 0.9) + 3 * Math.sin(x / 13 - j); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  c.fillStyle = 'rgba(0,0,0,0.10)'; c.fillRect(0, T.y0 + BH - 3, D, 3);
  // the watermark: a big faint plane climbing over the body, its dotted path behind it
  c.fillStyle = mix(PAPER, Tn.deco, 0.09);
  planePath(c, T.px - 120, 326, 120, -0.42); c.fill();
  c.restore();

  // the perforation: a dashed rule and a column of punched dots
  c.save(); c.strokeStyle = RULE; c.lineWidth = 1.6; c.setLineDash([2, 9]); c.lineCap = 'round';
  c.beginPath(); c.moveTo(T.px, T.y0 + T.nr + 8); c.lineTo(T.px, T.y1 - T.nr - 8); c.stroke(); c.restore();
  c.fillStyle = 'rgba(30,42,68,0.16)';
  c.beginPath(); for (let y = T.y0 + T.nr + 14; y < T.y1 - T.nr - 8; y += 11) { c.moveTo(T.px + 1.9, y); c.arc(T.px, y, 1.9, 0, TAU); } c.fill();
  // the band over the perforation stays solid: redraw its strip there
  c.save(); ticketPath(c, T); c.clip(); c.fillStyle = O.acc; c.fillRect(T.px - 3, 0, 6, T.y0 + BH - 3); c.restore();

  // ---- the band's words
  const bx0 = 50, bodyR = T.px - 30, bandY = T.y0 + BH / 2;
  c.fillStyle = Tn.onBand;
  planePath(c, bx0 + 16, bandY, 17, -Math.PI / 4); c.fill();
  c.font = `700 24px ${BODY_FONT}`;
  const [en, ko] = me ? ['VIP PASS', '오늘의 주인공'] : O.admit ? ['ADMIT ONE', '입장권'] : ['BOARDING PASS', '탑승권'];
  let bx = bx0 + 44 + spaced(c, en, bx0 + 44, bandY + 1, 2.6) + 14;
  c.globalAlpha = 0.7; c.beginPath(); c.arc(bx, bandY + 1, 2.6, 0, TAU); c.fill(); c.globalAlpha = 1; bx += 14;
  c.font = `700 23px ${BODY_FONT}`; c.fillText(ko, bx, bandY + 1); bx += c.measureText(ko).width;
  // right of the band: the mark, then the friends' messages chip
  let rx = bodyR;
  const chipT = n ? (me ? '응원 메시지 ' : '친구 메시지 ') + (n > 999 ? '999+' : n) + '개' : ''; // boards/ticket.js: the words of the other styles' chip (out/ had '응원 N')
  c.font = `700 17px ${BODY_FONT}`; const chipW = n ? c.measureText(chipT).width + 46 + 18 : 0;
  if (brand) { // the long mark on the link card, the short one when the chip needs the room
    c.font = `700 14px ${BODY_FONT}`; c.globalAlpha = 0.85;
    let mk = opts.share ? 'WISH BOARD · 타임스퀘어 가상 광장' : 'WISH BOARD';
    if (rx - spacedW(c, mk, 2.4) - chipW < bx + 30) mk = 'WISH BOARD';
    if (rx - spacedW(c, mk, 2.4) - chipW > bx + 30) rx -= spaced(c, mk, rx, bandY + 1, 2.4, 'right') + 18;
    c.globalAlpha = 1;
  }
  if (n) {
    const t = chipT; c.font = `700 17px ${BODY_FONT}`;
    const w = chipW - 18;
    if (rx - w > bx + 20) {
      c.beginPath(); c.roundRect(rx - w, bandY - 16, w, 32, 16); c.fillStyle = PAPER; c.fill();
      heartPath(c, rx - w + 20, bandY - 7, 15); c.fillStyle = me ? STAMP : O.acc; c.fill();
      c.fillStyle = me ? INK : Tn.deep; c.fillText(t, rx - w + 33, bandY + 1);
    }
  }
  // stub band: the ticket number
  c.fillStyle = Tn.onBand; c.font = `700 20px ${NUM_FONT}`; c.textAlign = 'left';
  c.globalAlpha = 0.75; c.font = `700 13px ${BODY_FONT}`; spaced(c, 'NO.', T.px + 26, bandY + 1, 1.6); c.globalAlpha = 1;
  c.font = `700 24px ${NUM_FONT}`; c.fillText(String(hash % 10000).padStart(4, '0') + '-' + String(Math.floor(hash / 1e4) % 100).padStart(2, '0'), T.px + 62, bandY + 2);

  // ---- body: the label row (PASSENGER / To. on the left, the route on the right)
  const X0 = 54, X1 = T.px - 34, maxW = X1 - X0, rowY = 122;
  c.textAlign = 'left'; c.fillStyle = LABEL; c.font = `700 15px ${BODY_FONT}`;
  let lx = X0 + spaced(c, me ? 'PLAYER' : O.admit ? 'GUEST' : 'PASSENGER', X0, rowY, 2.4);
  c.font = `700 17px ${BODY_FONT}`; c.fillStyle = RULE; c.fillText('/', lx + 9, rowY); lx += 22;
  c.fillStyle = Tn.deep; c.fillText(me ? '주인공' : 'To.', lx, rowY); lx += c.measureText(me ? '주인공' : 'To.').width;
  // the route: ICN · · ✈ · · 행복행
  c.font = nameFont(27); const dW = c.measureText(O.dest).width;
  c.font = `700 22px ${NUM_FONT}`; const oW = c.measureText('ICN').width;
  const lineW = Math.min(150, Math.max(60, X1 - lx - 40 - dW - oW - 24));
  let qx = X1 - dW; c.font = nameFont(27); c.fillStyle = Tn.deep; c.fillText(O.dest, qx, rowY + 1);
  const l1 = qx - 12, l0 = l1 - lineW;
  c.fillStyle = RULE; c.beginPath(); for (let x = l0 + 3; x <= l1; x += 8) { if (Math.abs(x - (l0 + l1) / 2) > 15) { c.moveTo(x + 1.7, rowY + 1); c.arc(x, rowY + 1, 1.7, 0, TAU); } } c.fill();
  c.fillStyle = me ? Tn.deco : O.acc; planePath(c, (l0 + l1) / 2, rowY + 1, 13); c.fill();
  c.fillStyle = INK; c.font = `700 22px ${NUM_FONT}`; c.fillText('ICN', l0 - 10 - oW, rowY + 2);

  // ---- the name and the message
  const top = 146, bottom = 424, L = layoutWords(c, name, msg, maxW, bottom - top, me);
  const nameLH = L.two ? L.ns * 0.98 : L.ns * 1.02, msgLH = L.ms * 1.34;
  const total = L.nameLines.length * nameLH + L.gap + L.lines.length * msgLH;
  let y = top + Math.max(0, (bottom - top - total) * 0.42);
  let lastNameEnd = X0, lastNameY = y;
  L.nameLines.forEach((line, i) => {
    let x = X0; const cy = y + nameLH / 2 + L.ns * 0.03;
    if (i === 0 && me) { c.font = L.preFont(L.ns); c.fillStyle = Tn.deep; c.textBaseline = 'alphabetic'; c.fillText('by', x, cy + L.ns * 0.31); c.textBaseline = 'middle'; x += L.preW; }
    c.font = nameFont(L.ns); c.fillStyle = INK; c.fillText(line, x, cy);
    lastNameEnd = x + c.measureText(line).width; lastNameY = cy; y += nameLH;
  });
  // twinkles (hearts on love days) after the name, where there is room
  if (X1 - lastNameEnd > 70) {
    const sx = lastNameEnd + 26, sy = lastNameY - L.ns * 0.28;
    c.fillStyle = Tn.deco;
    if (O.heart) { heartPath(c, sx + 4, sy - 14, 30); c.fill(); heartPath(c, sx + 30, sy + 20, 17); c.globalAlpha = 0.6; c.fill(); c.globalAlpha = 1; }
    else { sparkle(c, sx + 6, sy, 17); c.fill(); sparkle(c, sx + 32, sy + 26, 9); c.globalAlpha = 0.6; c.fill(); c.globalAlpha = 1; }
  }
  y += L.gap; c.font = msgFont(L.ms); c.fillStyle = MSG;
  for (const line of L.lines) { c.fillText(line, X0, y + msgLH / 2); y += msgLH; }

  // ---- the info cells
  const cy0 = 440;
  c.fillStyle = RULE; c.fillRect(X0, cy0, maxW, 1.6);
  const date = g.date ? String(g.date).slice(0, 10) : '오늘';
  const cells = me ? [['CLASS', 'VIP', 0.34], ['DATE', date, 0.22], ['GATE', O.gate, 0.27], ['SEAT', '1A', 0.17]]
    : [['FROM', from || '익명', 0.38], ['DATE', date, 0.2], ['GATE', O.gate, 0.27], ['SEAT', '1A', 0.15]];
  let cx = X0;
  cells.forEach(([lab, val, f], i) => {
    const w = maxW * f, pad = i ? 18 : 0;
    if (i) { c.save(); c.strokeStyle = RULE; c.lineWidth = 1.4; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(cx, cy0 + 16); c.lineTo(cx, 536); c.stroke(); c.restore(); }
    c.fillStyle = LABEL; c.font = `700 13px ${BODY_FONT}`; spaced(c, lab, cx + pad, cy0 + 30, 2.2);
    const vw = w - pad - 12, num = lab === 'SEAT';
    const font = num ? (s) => `700 ${s}px ${NUM_FONT}` : (s) => `700 ${s}px ${BODY_FONT}`;
    const s = fitSize(c, val, font, num ? 34 : 29, 18, vw);
    c.font = font(s); c.fillStyle = lab === 'GATE' ? Tn.deep : INK; c.fillText(ellipsize(c, val, vw), cx + pad, cy0 + 70);
    cx += w;
  });

  // ---- the stub
  const S0 = T.px + 26, BCW = 26, BX = T.x1 - 22 - BCW, S1 = BX - 16, SW = S1 - S0, SC = (S0 + S1) / 2;
  c.fillStyle = LABEL; c.font = `700 12px ${BODY_FONT}`; spaced(c, me ? 'PLAYER' : O.admit ? 'GUEST' : 'PASSENGER', S0, 118, 2);
  { const s = fitSize(c, name, nameFont, 40, 22, SW); c.font = nameFont(s); c.fillStyle = INK; c.fillText(ellipsize(c, name, SW), S0, 152); }
  // the little route
  c.font = `700 15px ${NUM_FONT}`; c.fillStyle = INK; c.fillText('ICN', S0, 190);
  const iw = c.measureText('ICN').width;
  c.font = `700 16px ${BODY_FONT}`; c.fillStyle = Tn.deep; c.textAlign = 'right'; c.fillText(O.dest, S1, 190); c.textAlign = 'left';
  const dw = c.measureText(O.dest).width, mx0 = S0 + iw + 10, mx1 = S1 - dw - 10;
  c.fillStyle = me ? Tn.deco : O.acc; planePath(c, (mx0 + mx1) / 2, 190, 9); c.fill();
  c.fillStyle = RULE; for (let x = mx0; x <= mx1; x += 6) if (Math.abs(x - (mx0 + mx1) / 2) > 11) c.fillRect(x - 1, 189, 2, 2);
  c.fillStyle = RULE; c.fillRect(S0, 210, SW, 1.4);
  // the stamp, crooked, leaning over the perforation a little
  rubberStamp(c, SC - 6, 318, 82, -0.2 + (seed() - 0.5) * 0.14, O, seed, O.admit);
  // seat and the punch hole
  c.fillStyle = RULE; c.fillRect(S0, 428, SW, 1.4);
  c.fillStyle = LABEL; c.font = `700 12px ${BODY_FONT}`; spaced(c, 'SEAT', S0, 452, 2); spaced(c, 'GATE', S0 + 76, 452, 2);
  c.fillStyle = INK; c.font = `700 40px ${NUM_FONT}`; c.fillText('1A', S0 - 1, 494);
  { const gv = O.gate; const s = fitSize(c, gv, (z) => `700 ${z}px ${BODY_FONT}`, 24, 14, SW - 76); c.fillStyle = Tn.deep; c.fillText(gv, S0 + 76, 494); }
  // the punch: through the paper to the table
  const hx = S1 - 14, hy = 532;
  c.fillStyle = Tn.night;
  if (O.heart) heartPath(c, hx, hy - 11, 22); else { c.beginPath(); c.arc(hx, hy, 9, 0, TAU); }
  c.fill(); c.strokeStyle = 'rgba(30,42,68,0.25)'; c.lineWidth = 1.2; c.stroke();
  // the barcode down the right edge, its digits beside it
  barcode(c, BX, 108, 548, BCW, seeded('bar|' + name + '|' + occ));
  c.save(); c.translate(BX - 6, 328); c.rotate(-Math.PI / 2); c.fillStyle = LABEL; c.font = `400 11px ${NUM_FONT}`; c.textAlign = 'center';
  c.fillText(String(hash).padStart(9, '0').replace(/(\d{3})(?=\d)/g, '$1 ') + ' ' + String(n).padStart(3, '0'), 0, 0); c.restore();

  c.restore();
}

// The characters every board can draw (for a font subset): Korean is whatever the sender types, so this only lists the fixed words.
export const FIXED_TEXT = Object.values(OCCASIONS).map((o) => o.gate + o.dest + o.hint + (Array.isArray(o.stamp) ? o.stamp.join('') : '')).join('')
  + 'BOARDINGPASSADMITONEVIPPASSPASSENGERGUESTPLAYERTo./주인공탑승권입장권오늘의FROMDATEGATESEATCLASSICN익명오늘WISHBOARDAPPROVEDADMITTEDNO.응원친구메시지개999+·타임스퀘어가상광장…나당신by0123456789-';

// Loads the three families for the given words (Google Fonts serves Korean in unicode-range slices, so ask with the actual text).
export async function boardFontsReady(text = '') {
  if (typeof document === 'undefined' || !document.fonts) return;
  const t = FIXED_TEXT + text;
  await Promise.all([
    document.fonts.load(`40px "Black Han Sans"`, t),
    document.fonts.load(`500 30px "IBM Plex Sans KR"`, t),
    document.fonts.load(`700 20px "IBM Plex Sans KR"`, t),
    document.fonts.load(`700 20px "Nanum Gothic Coding"`, '0123456789-ICN1A '),
    document.fonts.load(`400 11px "Nanum Gothic Coding"`, '0123456789 '),
  ]);
}
