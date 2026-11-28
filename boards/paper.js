// 선물 전광판, direction A "종이 카드": a premium stationery greeting card painted with Canvas 2D only (paths and fillText; no images,
// no imports), so the same call can feed the plaza texture (1024 x 576), the gift page's live preview, the film and the 1200 x 630 link card.
//   drawBoard(canvas, g, opts)   g: { occ, to, msg, from, n, av }   opts: { share, brand }   (the same call as direction B's board.js)
// occ: bday anniv love pass grad cheer just thanks me (anything else is bday). Layout is done in a 1024 x 576 virtual space scaled by
// min(W/1024, H/576); a wider canvas (the link card) gets the extra width between the words and the art.
// The paper, the art, the grain, the rule and the postmark do not depend on the words: they are painted once per (occ, size, fonts loaded)
// into an offscreen canvas and copied, so a redraw on each keystroke only lays the words on top.
// Fonts: Gowun Batang (serif, the printed words) and Nanum Pen Script (the handwritten To. / by / from.), both SIL OFL. Load them with
// boardFontsReady before painting; without them the stack falls back to the system serif / cursive and nothing moves.

export const SERIF = '"Gowun Batang", "Nanum Myeongjo", "Noto Serif KR", AppleMyungjo, Batang, serif';
export const HAND = '"Nanum Pen Script", "Gaegu", "Nanum Myeongjo", cursive';
const BASE_W = 1024, BASE_H = 576;
const arr = (s) => Array.from(String(s ?? ''));
const TAU = Math.PI * 2;

// Per occasion: the paper, the table under it, the inks, the head label and the default line (giftrules.js OCCASIONS head / hint).
export const PAPER = Object.freeze({
  bday: { head: '생일 축하해요', hint: '태어나 줘서 고마워!', table: '#2f221c', paper: '#f4ecdf', ink: '#3a241d', acc: '#bf4f39', mute: '#8a6c5c', rule: 'rgba(150,110,80,0.42)', fleck: [60, 40, 25], light: false },
  anniv: { head: '기념일 축하해요', hint: '함께라서 행복해', table: '#2c1a1c', paper: '#ecd6cc', ink: '#4a2430', acc: '#a8404f', mute: '#8c6460', rule: 'rgba(150,80,90,0.40)', fleck: [90, 40, 50], light: false },
  love: { head: '많이 사랑해요', hint: '항상 고마워, 사랑해', table: '#220c10', paper: '#7a2431', ink: '#f7e7da', acc: '#f1b4a6', mute: '#dba79e', rule: 'rgba(241,180,166,0.45)', fleck: [255, 225, 215], light: true },
  pass: { head: '합격 축하해요', hint: '고생 많았어, 정말 축하해!', table: '#111a16', paper: '#24443a', ink: '#f3e8d2', acc: '#d8b160', mute: '#a8bea6', rule: 'rgba(216,177,96,0.50)', fleck: [240, 230, 200], light: true },
  grad: { head: '졸업·승진 축하해요', hint: '새 출발을 응원해!', table: '#0f141c', paper: '#26344a', ink: '#f2e9d8', acc: '#d9ae5c', mute: '#a9b3c2', rule: 'rgba(217,174,92,0.50)', fleck: [235, 225, 205], light: true },
  cheer: { head: '언제나 응원해요', hint: '넌 할 수 있어!', table: '#2e2210', paper: '#f1c75e', ink: '#36220f', acc: '#b23a26', mute: '#7a5826', rule: 'rgba(120,80,20,0.42)', fleck: [110, 70, 20], light: false },
  just: { head: '그냥 생각나서', hint: '오늘도 좋은 하루 보내', table: '#1b241f', paper: '#d6e2d0', ink: '#24362d', acc: '#c0603a', mute: '#687c6c', rule: 'rgba(70,100,80,0.40)', fleck: [40, 70, 50], light: false },
  thanks: { head: '정말 고마워요', hint: '덕분에 행복했어, 고마워!', table: '#2b1e15', paper: '#cfab80', ink: '#3a2517', acc: '#962c31', mute: '#6b4c35', rule: 'rgba(90,60,35,0.45)', fleck: [70, 45, 25], light: false },
  me: { head: '오늘의 주인공', hint: '오늘의 나를 응원해요', table: '#121010', paper: '#2c2826', ink: '#f5ead6', acc: '#e0b45a', mute: '#b3a69a', rule: 'rgba(224,180,90,0.45)', fleck: [240, 225, 200], light: true },
});

export function seeded(seed) { let h = 2166136261 >>> 0; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

// ---------- text helpers ----------
// At most `lines` lines that fit maxW (words kept whole when they can be), the last cut with an ellipsis. -> { lines, cut }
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
  if (out.length <= lines) return { lines: out, cut: false };
  const keep = out.slice(0, lines); let last = arr(keep[lines - 1]);
  while (last.length && measure(last.join('') + '…') > maxW) last.pop();
  keep[lines - 1] = last.join('').trimEnd() + '…';
  return { lines: keep, cut: true };
}
// Two lines of about equal width, broken at a space, when a greedy wrap gave two lines.
function balance(text, maxW, measure, got) {
  if (got.cut || got.lines.length !== 2) return got;
  let best = null, bw = Infinity;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== ' ') continue;
    const a = text.slice(0, i).trim(), b = text.slice(i + 1).trim(), w = Math.max(measure(a), measure(b));
    if (a && b && w <= maxW && w < bw) { bw = w; best = [a, b]; }
  }
  return best ? { lines: best, cut: false } : got;
}
// A name in two balanced halves (at a space when there is one near the middle).
function splitName(name) {
  const a = arr(name), sp = name.indexOf(' ');
  if (sp > 0 && Math.abs(sp - a.length / 2) <= 3) return [name.slice(0, sp), name.slice(sp + 1)];
  const h = Math.ceil(a.length / 2); return [a.slice(0, h).join(''), a.slice(h).join('')];
}
// Printed (letterpress) words: a faint light edge under the ink, as if pressed into the paper.
function press(c, P, text, x, y, fill, alpha = 1) {
  c.save();
  c.globalAlpha = alpha * (P.light ? 0.22 : 0.55);
  c.fillStyle = P.light ? '#000000' : '#ffffff';
  c.fillText(text, x, y + 1.6);
  c.restore();
  c.save(); c.globalAlpha = alpha; c.fillStyle = fill; c.fillText(text, x, y); c.restore();
}
function spacing(c, px) { if ('letterSpacing' in c) c.letterSpacing = px + 'px'; }

// ---------- paper helpers ----------
let SH = 1; // device pixels per art unit, for shadows (shadow offsets ignore the transform)
// One cut-paper layer: the path drawn by fn, filled, with a small offset shadow under it.
function layer(c, fn, fill, d = 1, alpha = 0.26) {
  c.save();
  c.shadowColor = `rgba(30,15,8,${alpha})`; c.shadowBlur = 2.6 * d * SH; c.shadowOffsetX = 1.2 * d * SH; c.shadowOffsetY = 2.4 * d * SH;
  c.fillStyle = fill; c.beginPath(); fn(c); c.fill();
  c.restore();
}
function flat(c, fn, fill) { c.fillStyle = fill; c.beginPath(); fn(c); c.fill(); }
function line(c, fn, stroke, w, cap = 'round') { c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); fn(c); c.stroke(); }
const rr = (x, y, w, h, r) => (c) => { if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
const circ = (x, y, r) => (c) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
const ell = (x, y, rx, ry, rot = 0) => (c) => { c.ellipse(x, y, rx, ry, rot, 0, TAU); };
const poly = (...p) => (c) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
// A wobbly circle (hand-cut).
const wob = (x, y, r, rnd, amt = 1.2, n = 28) => { const pts = []; for (let i = 0; i < n; i++) pts.push(r + (rnd() - 0.5) * 2 * amt); return (c) => { for (let i = 0; i <= n; i++) { const a = (i % n) / n * TAU, rr2 = pts[i % n]; const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath(); }; };
// A heart: the point at (x, y + s*0.9), the two lobes above.
const heart = (x, y, s) => (c) => {
  c.moveTo(x, y + s * 0.92);
  c.bezierCurveTo(x - s * 0.18, y + s * 0.7, x - s, y + s * 0.25, x - s, y - s * 0.22);
  c.bezierCurveTo(x - s, y - s * 0.72, x - s * 0.42, y - s * 0.92, x, y - s * 0.45);
  c.bezierCurveTo(x + s * 0.42, y - s * 0.92, x + s, y - s * 0.72, x + s, y - s * 0.22);
  c.bezierCurveTo(x + s, y + s * 0.25, x + s * 0.18, y + s * 0.7, x, y + s * 0.92);
  c.closePath();
};
// A leaf from (0,0) pointing up (-y) of length L and half-width w.
const leaf = (L, w) => (c) => { c.moveTo(0, 0); c.bezierCurveTo(w * 1.1, -L * 0.25, w * 0.9, -L * 0.75, 0, -L); c.bezierCurveTo(-w * 0.9, -L * 0.75, -w * 1.1, -L * 0.25, 0, 0); c.closePath(); };
// A four-point star (a paper sparkle).
const spark = (x, y, r) => (c) => { c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y); c.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r); c.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y); c.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r); c.closePath(); };

// A five-point star.
const star5 = (x, y, r, ri = r * 0.45, rot = 0) => (c) => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + rot + i * Math.PI / 5, q = i % 2 ? ri : r; if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
// A stroked path with the same small shadow as a paper layer.
function strokeLayer(c, fn, stroke, w, d = 0.8) { c.save(); c.shadowColor = 'rgba(30,15,8,0.24)'; c.shadowBlur = 2.2 * d * SH; c.shadowOffsetX = 1 * d * SH; c.shadowOffsetY = 2 * d * SH; line(c, fn, stroke, w); c.restore(); }

// The card: the table under it, the card with a deckled edge and a soft shadow, its grain, a double letterpress rule. -> the card path.
function paintCard(c, VW, VH, P, rnd) {
  c.fillStyle = P.table; c.fillRect(0, 0, VW, VH);
  // a faint weave on the table so it is not a dead black
  c.save(); c.globalAlpha = 0.05; c.strokeStyle = '#ffffff'; c.lineWidth = 0.6;
  for (let y = 2; y < VH; y += 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(VW, y + (rnd() - 0.5) * 2); c.stroke(); }
  c.restore();
  const m = 13, x0 = m, y0 = m, x1 = VW - m, y1 = VH - m;
  const edge = new Path2D(), step = 5, j = () => (rnd() - 0.5) * 2.2;
  edge.moveTo(x0, y0);
  for (let x = x0 + step; x < x1; x += step) edge.lineTo(x, y0 + j());
  for (let y = y0; y < y1; y += step) edge.lineTo(x1 + j(), y);
  for (let x = x1; x > x0; x -= step) edge.lineTo(x, y1 + j());
  for (let y = y1; y > y0; y -= step) edge.lineTo(x0 + j(), y);
  edge.closePath();
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 14 * SH; c.shadowOffsetY = 4 * SH;
  c.fillStyle = P.paper; c.fill(edge);
  c.restore();
  return edge;
}
// Paper grain over everything inside the card (speckles and fibres), so the art and the words sit in the same paper.
function paintGrain(c, VW, VH, P, rnd) {
  const [r, g, b] = P.fleck;
  c.save();
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * VW, y = rnd() * VH, s = 0.5 + rnd() * 1.3;
    c.fillStyle = `rgba(${r},${g},${b},${(0.04 + rnd() * 0.08).toFixed(3)})`; c.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 900; i++) { // light flecks
    const x = rnd() * VW, y = rnd() * VH, s = 0.6 + rnd();
    c.fillStyle = `rgba(255,255,255,${(P.light ? 0.03 : 0.12) + rnd() * 0.06})`; c.fillRect(x, y, s, s);
  }
  c.lineWidth = 0.7;
  for (let i = 0; i < 220; i++) {
    const x = rnd() * VW, y = rnd() * VH, a = rnd() * TAU, L = 4 + rnd() * 12;
    c.strokeStyle = `rgba(${r},${g},${b},${(0.05 + rnd() * 0.07).toFixed(3)})`;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + 0.6) * L * 0.6, y + Math.sin(a + 0.6) * L * 0.6, x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke();
  }
  c.restore();
}
function paintRule(c, VW, VH, P) {
  c.save(); c.strokeStyle = P.rule;
  c.lineWidth = 1.4; c.strokeRect(30, 30, VW - 60, VH - 60);
  c.lineWidth = 0.7; c.strokeRect(36, 36, VW - 72, VH - 72);
  // small corner diamonds
  c.fillStyle = P.rule;
  for (const [x, y] of [[33, 33], [VW - 33, 33], [33, VH - 33], [VW - 33, VH - 33]]) { c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 5, y); c.lineTo(x, y + 5); c.lineTo(x - 5, y); c.closePath(); c.fill(); }
  c.restore();
}

// A round postmark in thin ink: TIMES SQUARE over the top of the ring, NEW YORK under it, a small star in the middle.
function paintPostmark(c, P, x, y) {
  c.save(); c.translate(x, y); c.rotate(-0.18); c.globalAlpha = 0.6;
  c.strokeStyle = P.acc; c.fillStyle = P.acc;
  c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 36, 0, TAU); c.stroke();
  c.lineWidth = 0.8; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 8px ${SERIF}`;
  const arcText = (text, r, top) => {
    const ch = Array.from(text), ws = ch.map((t) => c.measureText(t).width + 1.4), tot = ws.reduce((a, b) => a + b, 0);
    let a = (top ? -Math.PI / 2 : Math.PI / 2) + (top ? -1 : 1) * tot / r / 2;
    ch.forEach((t, i) => { const da = ws[i] / r, m = a + (top ? da / 2 : -da / 2); c.save(); c.rotate(m + (top ? Math.PI / 2 : -Math.PI / 2)); c.fillText(t, 0, top ? -r : r); c.restore(); a += top ? da : -da; });
  };
  arcText('TIMES SQUARE', 30, true); arcText('NEW YORK', 30, false);
  for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 30, 0, 1.6, 0, TAU); c.fill(); }
  c.beginPath(); star5(0, 0, 11, 4.6)(c); c.fill();
  c.restore();
}

// ---------- the art, one per occasion ----------
// Each draws around (0, 0) = the bottom middle of its picture, about 400 wide and 440 tall.

function artBday(c, rnd) {
  const cream = '#f8eedd', coral = '#d4624a', coralD = '#b44c39', peach = '#eea58c', mustard = '#e5ad48', sage = '#8fa889', brown = '#3a241d';
  // confetti behind
  const conf = [[-172, -330, 'c', mustard, 8], [160, -378, 'r', coral, 0.5], [-140, -420, 't', sage, 0.3], [150, -282, 'c', sage, 6], [-186, -225, 'r', peach, -0.6],
    [186, -180, 't', mustard, 1.1], [-176, -120, 'c', coral, 5.5], [96, -440, 'c', peach, 7], [-52, -450, 'r', mustard, 0.9], [188, -66, 'c', peach, 5]];
  for (const [x, y, k, col, v] of conf) {
    if (k === 'c') layer(c, circ(x, y, v), col, 0.7);
    else if (k === 't') { c.save(); c.translate(x, y); c.rotate(v); layer(c, poly(0, -11, 10, 8, -10, 8), col, 0.7); c.restore(); }
    else { c.save(); c.translate(x, y); c.rotate(v); layer(c, rr(-9, -3.5, 18, 7, 1.5), col, 0.7); c.restore(); }
  }
  // cake stand: foot, neck, plate
  layer(c, ell(0, -6, 74, 11), '#e9dcc6', 1);
  layer(c, (g) => { g.moveTo(-58, -8); g.bezierCurveTo(-20, -20, -16, -44, -14, -58); g.lineTo(14, -58); g.bezierCurveTo(16, -44, 20, -20, 58, -8); g.closePath(); }, '#efe3cf', 1);
  layer(c, rr(-178, -74, 356, 18, 9), '#f6ecdc', 1.3);
  line(c, (g) => { g.moveTo(-170, -60); g.lineTo(170, -60); }, 'rgba(120,90,60,0.25)', 1.2);
  // bottom tier
  const B = -74;
  layer(c, rr(-138, B - 140, 276, 140, [6, 6, 4, 4]), coral, 1.4);
  flat(c, rr(-138, B - 58, 276, 14, 0), mustard); // ribbon band
  flat(c, rr(-138, B - 44, 276, 3, 0), coralD);
  for (let x = -126; x <= 126; x += 21) layer(c, circ(x, B - 8, 8.5), cream, 0.6); // piped beads
  // bottom frosting with drips
  const drips = (y, x0, x1, lens) => (g) => {
    if (g.roundRect) g.roundRect(x0 - 4, y - 4, x1 - x0 + 8, 24, 10); else g.rect(x0 - 4, y - 4, x1 - x0 + 8, 24);
    const n = lens.length, w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const cx = x0 + w * (i + 0.5), dw = w * 0.62, L = lens[i]; if (g.roundRect) g.roundRect(cx - dw / 2, y + 4, dw, L, dw / 2); else g.rect(cx - dw / 2, y + 4, dw, L); }
  };
  layer(c, drips(B - 140, -138, 138, [30, 48, 26, 40, 56, 28, 44, 32, 50, 24, 38]), cream, 1);
  // top tier
  const T = B - 140;
  layer(c, rr(-94, T - 112, 188, 112, [6, 6, 2, 2]), peach, 1.3);
  for (let x = -76; x <= 76; x += 19) layer(c, circ(x, T - 26, 4.5), x % 38 === 0 ? coral : cream, 0.5);
  layer(c, drips(T - 112, -94, 94, [26, 40, 22, 36, 46, 24, 34]), cream, 1);
  // sprinkles on top
  for (const [x, y, a, col] of [[-60, T - 106, 0.5, coral], [-28, T - 104, -0.7, sage], [6, T - 107, 0.2, mustard], [38, T - 104, 1.1, coral], [66, T - 106, -0.3, sage]]) {
    c.save(); c.translate(x, y); c.rotate(a); flat(c, rr(-6, -2, 12, 4, 2), col); c.restore();
  }
  // candles
  const top = T - 112;
  for (const x of [-46, 0, 46]) {
    const h = x === 0 ? 74 : 62, y = top - h;
    layer(c, rr(x - 7.5, y, 15, h, 3), '#fbf4e8', 0.8);
    c.save(); c.beginPath(); c.rect(x - 7.5, y, 15, h); c.clip();
    for (let k = -20; k < h + 20; k += 14) line(c, (g) => { g.moveTo(x - 10, y + k); g.lineTo(x + 10, y + k - 10); }, x === 0 ? mustard : coral, 4, 'butt');
    c.restore();
    line(c, (g) => { g.moveTo(x, y); g.lineTo(x, y - 9); }, brown, 2);
    const f = (s) => (g) => { g.moveTo(x, y - 9 - 34 * s); g.bezierCurveTo(x + 4 * s, y - 9 - 22 * s, x + 12 * s, y - 9 - 14 * s, x + 11 * s, y - 9 - 6 * s); g.bezierCurveTo(x + 10 * s, y - 9 + 2 * s, x - 10 * s, y - 9 + 2 * s, x - 11 * s, y - 9 - 6 * s); g.bezierCurveTo(x - 12 * s, y - 9 - 14 * s, x - 4 * s, y - 9 - 22 * s, x, y - 9 - 34 * s); g.closePath(); };
    layer(c, f(1), '#ec9638', 0.7);
    flat(c, f(0.55), '#fbd77c');
  }
}

function artPass(c, rnd) {
  const greens = ['#8db07e', '#6f9868', '#a9c495', '#5e8659'], gold = '#d8b160', goldD = '#b18c3f', red = '#b8432f', redD = '#8f3121', cream = '#f3e8d2';
  const cx = 0, cy = -232, R = 162;
  // sparkles
  for (const [x, y, r] of [[-196, -420, 13], [178, -400, 9], [205, -250, 11], [-210, -160, 8], [150, -60, 8], [-150, -40, 10]]) layer(c, spark(x, y, r), gold, 0.6);
  // ribbon tails under the wreath
  const tail = (s) => (g) => { g.moveTo(s * 6, -82); g.lineTo(s * 30, -82); g.lineTo(s * 92, 10); g.lineTo(s * 70, 0); g.lineTo(s * 62, 24); g.closePath(); };
  layer(c, tail(-1), redD, 1); layer(c, tail(1), red, 1);
  // two branches
  for (const s of [-1, 1]) {
    const a0 = Math.PI * 0.58, a1 = Math.PI * 1.43;
    const pt = (a) => [cx - s * Math.cos(a) * R, cy + Math.sin(a) * R]; // s -1: the left branch
    // stem
    line(c, (g) => { for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40, [x, y] = pt(a); if (i) g.lineTo(x, y); else g.moveTo(x, y); } }, goldD, 3.2);
    const N = 12;
    for (let i = 0; i < N; i++) {
      const t = (i + 0.4) / N, a = a0 + (a1 - a0) * t, [x, y] = pt(a), [x2, y2] = pt(a + 0.01);
      const dir = Math.atan2(y2 - y, x2 - x) + Math.PI / 2; // leaf "up" along the growth
      const L = 46 - t * 16, w = 12 - t * 3.5;
      for (const side of [-1, 1]) {
        c.save(); c.translate(x, y); c.rotate(dir + side * 0.62);
        const col = (i + (side > 0 ? 1 : 0)) % 7 === 3 ? gold : greens[(i * 2 + (side > 0 ? 1 : 0)) % 4];
        layer(c, leaf(L, w), col, 0.8);
        line(c, (g) => { g.moveTo(0, -3); g.quadraticCurveTo(w * 0.15, -L * 0.5, 0, -L * 0.85); }, 'rgba(20,40,25,0.28)', 1);
        c.restore();
      }
      if (i % 3 === 1) { const [bx, by] = pt(a + 0.05); layer(c, circ(bx + (s < 0 ? -10 : 10), by, 5), gold, 0.5); }
    }
    const [tx, ty] = pt(a1), [tx2, ty2] = pt(a1 + 0.01);
    c.save(); c.translate(tx, ty); c.rotate(Math.atan2(ty2 - ty, tx2 - tx) + Math.PI / 2); layer(c, leaf(34, 9), greens[2], 0.8); c.restore();
  }
  // knot
  layer(c, rr(-20, -96, 40, 26, 8), red, 1.2);
  // the seal
  layer(c, wob(cx, cy, 96, rnd, 1.4), red, 1.6, 0.34);
  line(c, circ(cx, cy, 82), cream, 2.6);
  line(c, circ(cx, cy, 75), 'rgba(243,232,210,0.7)', 1);
  // a tiny scallop of dots on the ring
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; flat(c, circ(cx + Math.cos(a) * 88.5, cy + Math.sin(a) * 88.5, 1.6), 'rgba(243,232,210,0.75)'); }
  c.save();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 64px ${SERIF}`;
  c.fillStyle = 'rgba(60,15,8,0.35)'; c.fillText('합격', cx + 1, cy - 4 + 2);
  c.fillStyle = cream; c.fillText('합격', cx, cy - 4);
  c.font = `700 15px ${SERIF}`; spacing(c, 3);
  c.fillStyle = 'rgba(243,232,210,0.88)'; c.fillText('축하합니다', cx + 1.5, cy + 44);
  c.restore();
  for (const a of [-0.5, 0.5]) layer(c, spark(cx + Math.sin(a) * 50 - (a > 0 ? 6 : -6), cy - 52, 6), gold, 0.4);
}

function artThanks(c, rnd) {
  const wrapF = '#f6efe2', wrapF2 = '#ece1cc', wrapB = '#e3d6bd', red = '#962c31', sage = '#7f9a6e', sageD = '#5f7b53';
  const reds = ['#9e2c37', '#c2434c', '#db6a68', '#ef9e92'];
  // back wrap (a fan behind the flowers)
  layer(c, (g) => { g.moveTo(0, -60); g.lineTo(-170, -330); g.quadraticCurveTo(-120, -372, -70, -350); g.lineTo(0, -380); g.lineTo(70, -352); g.quadraticCurveTo(120, -374, 172, -326); g.closePath(); }, wrapB, 1.2);
  // leaves
  for (const [x, y, a, L, col] of [[-30, -200, -0.75, 150, sage], [30, -200, 0.8, 145, sageD], [-10, -210, -0.35, 165, sageD], [14, -210, 0.32, 160, sage], [0, -220, 0.02, 120, sage]]) {
    c.save(); c.translate(x, y); c.rotate(a); layer(c, leaf(L, 15), col, 0.9); line(c, (g) => { g.moveTo(0, -4); g.lineTo(0, -L * 0.85); }, 'rgba(25,40,20,0.3)', 1); c.restore();
  }
  // baby's breath
  const bb = (x, y, n) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = 4 + rnd() * 16; line(c, (g) => { g.moveTo(x, y + 10); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }, 'rgba(95,123,83,0.7)', 1); layer(c, circ(x + Math.cos(a) * d, y + Math.sin(a) * d, 3.2 + rnd() * 2), '#fbf6ec', 0.4); } };
  bb(-128, -352, 9); bb(120, -380, 9); bb(-40, -455, 7); bb(150, -300, 6);
  // carnations: layered ruffled discs
  const carn = (x, y, r, seed) => {
    const rn = seeded(seed);
    for (let l = 0; l < 4; l++) {
      const rad = r * (1 - l * 0.21), n = 30 - l * 4, oy = -l * r * 0.06, pts = [];
      for (let i = 0; i < n * 2; i++) pts.push(rad * (i % 2 ? 0.8 + rn() * 0.08 : 0.92 + rn() * 0.12));
      layer(c, (g) => { for (let i = 0; i <= n * 2; i++) { const a = (i % (n * 2)) / (n * 2) * TAU + l * 0.3, q = pts[i % (n * 2)]; const px = x + Math.cos(a) * q, py = y + oy + Math.sin(a) * q * 0.92; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); }, reds[l], 0.9);
    }
    // a few petal creases
    for (let i = 0; i < 5; i++) { const a = rn() * TAU; line(c, (g) => { g.moveTo(x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.2); g.lineTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.5); }, 'rgba(110,20,30,0.35)', 1.2); }
  };
  carn(-66, -330, 60, 'a'); carn(70, -318, 56, 'b'); carn(2, -402, 62, 'c');
  // front wrap: two sheets
  layer(c, (g) => { g.moveTo(0, 8); g.lineTo(-150, -262); g.quadraticCurveTo(-60, -238, 46, -224); g.closePath(); }, wrapF, 1.4);
  layer(c, (g) => { g.moveTo(0, 8); g.lineTo(150, -268); g.quadraticCurveTo(70, -236, -26, -212); g.closePath(); }, wrapF2, 1.4);
  line(c, (g) => { g.moveTo(-6, -4); g.lineTo(-60, -150); }, 'rgba(120,95,60,0.18)', 1.2);
  // ribbon: band, two loops, tails
  const by = -96;
  layer(c, (g) => { g.moveTo(-10, by + 34); g.quadraticCurveTo(-30, by + 70, -46, by + 96); g.lineTo(-34, by + 92); g.lineTo(-28, by + 106); g.quadraticCurveTo(-14, by + 74, -2, by + 36); g.closePath(); }, '#7d2228', 0.8);
  layer(c, (g) => { g.moveTo(8, by + 34); g.quadraticCurveTo(34, by + 64, 54, by + 88); g.lineTo(42, by + 88); g.lineTo(40, by + 102); g.quadraticCurveTo(22, by + 72, 2, by + 36); g.closePath(); }, red, 0.8);
  layer(c, (g) => { g.moveTo(-6, by + 24); g.bezierCurveTo(-40, by - 10, -72, by + 6, -62, by + 30); g.bezierCurveTo(-54, by + 50, -22, by + 40, -6, by + 30); g.closePath(); }, red, 1);
  layer(c, (g) => { g.moveTo(6, by + 24); g.bezierCurveTo(40, by - 12, 74, by + 4, 64, by + 30); g.bezierCurveTo(56, by + 50, 22, by + 40, 6, by + 30); g.closePath(); }, '#a8363b', 1);
  line(c, (g) => { g.moveTo(-14, by + 26); g.bezierCurveTo(-36, by + 14, -50, by + 18, -50, by + 28); }, 'rgba(60,10,15,0.35)', 1.4);
  layer(c, rr(-11, by + 18, 22, 20, 6), '#842429', 1);
  // a tag on a string
  line(c, (g) => { g.moveTo(10, by + 34); g.quadraticCurveTo(50, by + 44, 78, by + 50); }, 'rgba(70,45,25,0.7)', 1.3);
  c.save(); c.translate(84, by + 74); c.rotate(-0.22);
  layer(c, (g) => { g.moveTo(-18, -26); g.lineTo(18, -26); g.lineTo(18, 26); g.lineTo(-18, 26); g.lineTo(-18, -26); g.closePath(); }, '#f9f3e7', 0.9);
  flat(c, circ(0, -17, 3.4), '#cfab80');
  layer(c, heart(0, 3, 9), red, 0.4);
  c.restore();
}

function artLove(c, rnd) {
  const cream = '#f6e9d6', cream2 = '#efdec6', inside = '#e3cfb4', blush = '#f0b0a3', rose = '#e2837c', red = '#a42a35', paper = '#fffaf2';
  // hearts floating up (behind and around)
  const fh = (x, y, s, a, col, colD) => {
    c.save(); c.translate(x, y); c.rotate(a);
    layer(c, heart(0, 0, s), col, 0.9);
    c.save(); c.beginPath(); heart(0, 0, s)(c); c.clip(); flat(c, (g) => g.rect(0, -s * 2, s * 2, s * 4), colD); c.restore(); // folded: one half in shade
    line(c, (g) => { g.moveTo(0, -s * 0.45); g.lineTo(0, s * 0.9); }, 'rgba(90,20,25,0.25)', 1);
    c.restore();
  };
  fh(-128, -398, 28, -0.25, blush, '#e49c90'); fh(78, -424, 38, 0.18, rose, '#cf6f69'); fh(158, -322, 20, 0.35, cream, '#ead6bd'); fh(-180, -300, 16, -0.4, rose, '#cf6f69'); fh(-24, -452, 13, 0.05, cream, '#ead6bd');
  c.save(); c.rotate(-0.07);
  const W = 330, H = 206, L = -W / 2, R = W / 2, T = -H, B = 0;
  // envelope inside back, open flap with a liner of dots
  layer(c, rr(L, T, W, H, 4), inside, 1.4);
  const flap = (g) => { g.moveTo(L + 2, T + 2); g.lineTo(0, T - 136); g.lineTo(R - 2, T + 2); g.closePath(); };
  layer(c, flap, cream2, 1.2);
  c.save(); c.beginPath(); (poly(L + 22, T, 0, T - 116, R - 22, T))(c); c.clip();
  flat(c, (g) => g.rect(L, T - 140, W, 142), blush);
  for (let y = T - 130, r = 0; y < T + 4; y += 14, r++) for (let x = L + (r % 2 ? 7 : 0); x < R; x += 14) flat(c, circ(x, y, 2.4), '#fbe6dc');
  c.restore();
  // the letter, half out
  layer(c, rr(L + 26, T - 92, W - 52, 200, 3), paper, 1.3);
  c.save(); c.strokeStyle = 'rgba(122,36,49,0.5)'; c.lineWidth = 2.2; c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const y = T - 58 + i * 26, x0 = L + 58, x1 = R - 58 - (i === 3 ? 90 : rnd() * 30);
    c.beginPath(); c.moveTo(x0, y); for (let x = x0; x < x1; x += 12) c.quadraticCurveTo(x + 3, y - 5 - rnd() * 3, x + 6, y); c.stroke();
  }
  c.restore();
  layer(c, heart(R - 76, T + 16, 11), rose, 0.5);
  // front pocket
  const pocket = (g) => { g.moveTo(L, T + 4); g.lineTo(0, T + 112); g.lineTo(R, T + 4); g.lineTo(R, B); g.lineTo(L, B); g.closePath(); };
  layer(c, pocket, cream, 1.6, 0.3);
  // fold lines
  c.save(); c.beginPath(); pocket(c); c.clip();
  layer(c, (g) => { g.moveTo(L, B); g.lineTo(0, T + 112); g.lineTo(R, B); g.closePath(); }, '#f2e3cd', 1.2, 0.18);
  c.restore();
  line(c, (g) => { g.moveTo(L + 6, T + 10); g.lineTo(0, T + 112); g.lineTo(R - 6, T + 10); }, 'rgba(120,80,50,0.22)', 1.2);
  // wax seal
  const sx = 0, sy = T + 112;
  layer(c, wob(sx, sy, 34, rnd, 2.6, 18), red, 1.4, 0.35);
  flat(c, circ(sx, sy, 25), '#b8353f');
  line(c, circ(sx, sy, 25), 'rgba(70,10,15,0.35)', 1.4);
  flat(c, heart(sx, sy - 3, 13), '#8f222c');
  flat(c, heart(sx - 0.8, sy - 4.2, 12), '#c94a52');
  c.restore();
}


function artAnniv(c, rnd) {
  const glass = '#fbf5ec', glassD = '#e9dccb', gold = '#e3b65c', goldL = '#f4dc9c', red = '#a8404f', roses = ['#b84a5c', '#d9767f', '#f0b3ad'], green = '#7f9a6e', greenD = '#62805a';
  for (const [x, y, r] of [[-152, -418, 13], [146, -432, 9], [186, -300, 8], [-192, -268, 7], [24, -452, 7]]) layer(c, spark(x, y, r), gold, 0.6);
  // bubbles rising from the clink
  for (const [x, y, r] of [[-40, -392, 4.5], [-18, -420, 3.2], [30, -404, 4], [8, -440, 2.8], [52, -432, 3], [-58, -430, 2.6]]) layer(c, circ(x, y, r), '#fffaf0', 0.35);
  const flute = (sx, ang, bow) => {
    c.save(); c.translate(sx, 0); c.rotate(ang);
    layer(c, ell(0, -5, 42, 8), glassD, 1);
    layer(c, rr(-4, -124, 8, 120, 3), glass, 0.8);
    const bowl = (g) => { g.moveTo(-32, -334); g.bezierCurveTo(-36, -262, -30, -172, -6, -128); g.quadraticCurveTo(0, -120, 6, -128); g.bezierCurveTo(30, -172, 36, -262, 32, -334); g.closePath(); };
    layer(c, bowl, glass, 1.3);
    c.save(); c.beginPath(); bowl(c); c.clip();
    flat(c, (g) => g.rect(-40, -292, 80, 300), gold);
    flat(c, (g) => g.rect(-40, -296, 80, 7), goldL);
    for (const [x, y, r] of [[-10, -250, 2.6], [8, -214, 2.2], [-4, -180, 2], [12, -268, 1.8]]) flat(c, circ(x, y, r), goldL);
    flat(c, (g) => g.rect(14, -340, 30, 340), 'rgba(160,120,80,0.10)'); // the far side in shade
    c.restore();
    line(c, (g) => { g.moveTo(-21, -318); g.quadraticCurveTo(-24, -250, -16, -196); }, 'rgba(255,255,255,0.85)', 4);
    line(c, ell(0, -334, 32, 4.5), glassD, 1.6);
    if (bow) {
      const y = -108;
      layer(c, (g) => { g.moveTo(0, y); g.bezierCurveTo(-30, y - 26, -44, y - 2, -30, y + 10); g.bezierCurveTo(-20, y + 16, -8, y + 8, 0, y); g.closePath(); }, red, 0.7);
      layer(c, (g) => { g.moveTo(0, y); g.bezierCurveTo(30, y - 26, 44, y - 2, 30, y + 10); g.bezierCurveTo(20, y + 16, 8, y + 8, 0, y); g.closePath(); }, '#bd5262', 0.7);
      layer(c, (g) => { g.moveTo(-3, y + 2); g.lineTo(-20, y + 40); g.lineTo(-12, y + 36); g.lineTo(-8, y + 44); g.lineTo(3, y + 4); g.closePath(); }, '#8d3341', 0.6);
      layer(c, (g) => { g.moveTo(3, y + 2); g.lineTo(16, y + 44); g.lineTo(20, y + 36); g.lineTo(26, y + 40); g.lineTo(6, y + 2); g.closePath(); }, red, 0.6);
      layer(c, circ(0, y + 1, 6), '#8d3341', 0.4);
    }
    c.restore();
  };
  flute(100, -0.21, false); flute(-100, 0.21, true);
  // the splash where they touch
  for (const [x, y, r] of [[-14, -358, 5], [10, -372, 4.2], [-2, -390, 3.4], [22, -352, 3], [-28, -350, 3]]) layer(c, circ(x, y, r), gold, 0.4);
  // small roses at the foot
  for (const [x, y, a] of [[-70, -8, -0.6], [74, -6, 0.6], [-30, -14, -0.2], [36, -12, 0.3]]) { c.save(); c.translate(x, y); c.rotate(a * 2.2); layer(c, leaf(34, 10), a < 0 ? greenD : green, 0.6); c.restore(); }
  const rose = (x, y, r, i) => {
    layer(c, circ(x, y, r), roses[i % 2], 1);
    flat(c, circ(x + r * 0.08, y - r * 0.08, r * 0.7), roses[(i + 1) % 2]);
    c.save(); c.strokeStyle = 'rgba(90,20,35,0.45)'; c.lineWidth = 1.6; c.lineCap = 'round';
    for (let q = 0; q < 3; q++) { c.beginPath(); c.arc(x + r * 0.08, y - r * 0.08, r * (0.62 - q * 0.18), 0.4 + q * 1.7, 0.4 + q * 1.7 + 3.6); c.stroke(); }
    c.restore();
  };
  rose(-36, -24, 21, 0); rose(30, -26, 19, 1); rose(-2, -10, 16, 2);
}

function artGrad(c, rnd) {
  const gold = '#d9ae5c', goldD = '#b58b3e', goldL = '#ecd08e', cream = '#f3ead8', creamD = '#ddcfb2', red = '#a8423a', redD = '#84302a', coral = '#e38a6c';
  // paper fireworks behind
  const burst = (x, y, r, cols, n = 14) => {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + 0.2, col = cols[i % cols.length];
      c.save(); c.translate(x, y); c.rotate(a);
      layer(c, rr(r * 0.36, -2.4, r * 0.5, 4.8, 2.4), col, 0.4);
      layer(c, circ(r * 0.98, 0, 3.6), col, 0.4);
      c.restore();
    }
    layer(c, circ(x, y, 4), cols[0], 0.4);
  };
  burst(-136, -404, 58, [gold, cream]); burst(142, -420, 44, [cream, coral], 12); burst(172, -236, 30, [gold, coral], 10);
  // the diploma, rolled, behind the rosette
  c.save(); c.translate(-6, -112); c.rotate(-0.3);
  layer(c, rr(-178, -27, 356, 54, 27), cream, 1.4);
  flat(c, (g) => g.rect(-150, -27, 300, 10), 'rgba(255,255,255,0.45)');
  flat(c, (g) => g.rect(-150, 13, 300, 14), 'rgba(150,120,80,0.16)');
  layer(c, ell(174, 0, 12, 27), creamD, 0.6);
  line(c, (g) => { g.ellipse(174, 0, 6, 15, 0, 0, TAU * 0.8); }, goldD, 1.3);
  layer(c, rr(-48, -29, 24, 58, 2), red, 0.7);
  layer(c, (g) => { g.moveTo(-40, 26); g.lineTo(-58, 70); g.lineTo(-48, 64); g.lineTo(-42, 74); g.lineTo(-30, 28); g.closePath(); }, redD, 0.5);
  c.restore();
  // the rosette: tails, scalloped gold, pleated cream, a red centre with a gold star
  const cx = 26, cy = -278;
  layer(c, (g) => { g.moveTo(cx - 36, cy + 40); g.lineTo(cx - 8, cy + 40); g.lineTo(cx - 30, cy + 168); g.lineTo(cx - 44, cy + 150); g.lineTo(cx - 62, cy + 172); g.closePath(); }, red, 1);
  layer(c, (g) => { g.moveTo(cx + 8, cy + 40); g.lineTo(cx + 36, cy + 40); g.lineTo(cx + 62, cy + 164); g.lineTo(cx + 44, cy + 146); g.lineTo(cx + 30, cy + 166); g.closePath(); }, redD, 1);
  layer(c, (g) => { const n = 24; for (let j = 0; j <= n; j++) { const a0 = j / n * TAU, am = (j - 0.5) / n * TAU; if (!j) g.moveTo(cx + Math.cos(a0) * 86, cy + Math.sin(a0) * 86); else g.quadraticCurveTo(cx + Math.cos(am) * 104, cy + Math.sin(am) * 104, cx + Math.cos(a0) * 86, cy + Math.sin(a0) * 86); } g.closePath(); }, gold, 1.5, 0.32);
  const pts = []; for (let j = 0; j < 44; j++) { const a = j / 44 * TAU, q = j % 2 ? 66 : 78; pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
  layer(c, (g) => { pts.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }, cream, 1);
  c.save(); c.strokeStyle = 'rgba(150,120,70,0.35)'; c.lineWidth = 1; for (let j = 0; j < 44; j += 2) { c.beginPath(); c.moveTo(cx + (pts[j][0] - cx) * 0.78, cy + (pts[j][1] - cy) * 0.78); c.lineTo(pts[j][0], pts[j][1]); c.stroke(); } c.restore();
  layer(c, wob(cx, cy, 52, rnd, 0.8), red, 1.1);
  line(c, circ(cx, cy, 44), goldL, 1.6);
  layer(c, star5(cx, cy + 2, 27, 11.5), gold, 0.7);
}

function artCheer(c, rnd) {
  const red = '#bf412b', redD = '#93301f', cream = '#fdf4e2', teal = '#2f7c80', navy = '#2c3550';
  // stars and dots
  for (const [x, y, r, col, a] of [[146, -432, 17, teal, 0.2], [-130, -250, 11, cream, -0.3], [178, -96, 14, red, 0.4], [-58, -446, 10, teal, 0], [190, -300, 9, cream, 0.1], [-40, -330, 8, red, 0.3]]) layer(c, star5(x, y, r, r * 0.45, a), col, 0.6);
  for (const [x, y, r, col] of [[-120, -90, 5, teal], [96, -440, 5, red], [-196, -330, 4, teal], [150, -170, 4.5, cream]]) layer(c, circ(x, y, r), col, 0.4);
  // the pennant on its stick
  const px = -176;
  layer(c, rr(px - 3.5, -432, 7, 400, 3.5), '#8a6236', 0.8);
  layer(c, circ(px, -436, 7), red, 0.5);
  const flag = (g) => { g.moveTo(px + 3, -424); g.bezierCurveTo(px + 50, -436, px + 110, -410, px + 168, -404); g.bezierCurveTo(px + 110, -382, px + 50, -360, px + 3, -336); g.closePath(); };
  layer(c, flag, cream, 1.1);
  c.save(); c.beginPath(); flag(c); c.clip(); flat(c, (g) => g.rect(px, -440, 26, 120), red); c.restore();
  layer(c, star5(px + 70, -388, 15, 6.5, 0.15), teal, 0.5);
  // the megaphone, tilted up and away from the words
  c.save(); c.translate(-14, -176); c.rotate(-0.42);
  layer(c, rr(-72, 14, 22, 64, 7), navy, 1);
  const body = (g) => { g.moveTo(-122, -20); g.lineTo(80, -76); g.lineTo(80, 76); g.lineTo(-122, 20); g.closePath(); };
  layer(c, body, red, 1.5, 0.3);
  c.save(); c.beginPath(); body(c); c.clip(); flat(c, (g) => g.rect(-46, -90, 18, 180), cream); flat(c, (g) => g.rect(22, -90, 14, 180), cream); flat(c, (g) => g.rect(-130, 6, 220, 80), 'rgba(80,15,5,0.14)'); c.restore();
  layer(c, rr(-138, -24, 22, 48, 7), navy, 0.8);
  layer(c, ell(82, 0, 22, 80), redD, 1);
  flat(c, ell(85, 0, 15, 68), '#5f1e12');
  // sound: three arcs from the mouth
  for (const [r, w] of [[54, 9], [80, 8], [106, 7]]) strokeLayer(c, (g) => { g.arc(96, 0, r, -0.55, 0.55); }, cream, w);
  c.restore();
}

function artJust(c, rnd) {
  const sun = '#e7b04a', cloud = '#fbfaf4', cloudD = '#eef2ea', plane = '#fffdf7', planeS = '#e9e6da', planeD = '#d2ccba', acc = '#c0603a';
  // the sun with paper rays
  const sx = 118, sy = -392;
  for (let i = 0; i < 12; i++) { c.save(); c.translate(sx, sy); c.rotate(i / 12 * TAU); layer(c, rr(46, -4, 16, 8, 4), sun, 0.4); c.restore(); }
  layer(c, circ(sx, sy, 38), sun, 1);
  flat(c, circ(sx - 6, sy - 6, 26), '#efc265');
  const cloudAt = (x, y, s, col) => layer(c, (g) => { rr(x - 62 * s, y - 14 * s, 124 * s, 30 * s, 15 * s)(g); circ(x - 30 * s, y - 16 * s, 24 * s)(g); circ(x + 6 * s, y - 28 * s, 32 * s)(g); circ(x + 40 * s, y - 12 * s, 20 * s)(g); }, col, 1.1);
  cloudAt(150, -320, 0.85, cloud);
  cloudAt(-128, -400, 0.62, cloudD);
  cloudAt(110, -54, 1.1, cloud);
  // the dashed trail with one loop, from a small heart to the plane
  c.save(); c.setLineDash([10, 11]);
  line(c, (g) => { g.moveTo(-178, -46); g.bezierCurveTo(-110, -70, -50, -190, -100, -230); g.bezierCurveTo(-150, -268, -168, -168, -84, -186); g.bezierCurveTo(-36, -198, -8, -236, 22, -262); }, acc, 3);
  c.restore();
  layer(c, heart(-190, -42, 13), acc, 0.5);
  // the paper plane: far wing, keel, near wing, a crease
  c.save(); c.translate(64, -296); c.rotate(-0.34);
  layer(c, poly(96, 0, -70, -58, -36, -6), planeS, 1);
  layer(c, poly(96, 0, -36, 8, -52, 34), planeD, 0.9);
  layer(c, poly(96, 0, -98, -14, -36, 8), plane, 1.3);
  line(c, (g) => { g.moveTo(92, 0); g.lineTo(-36, 7); }, 'rgba(120,110,90,0.35)', 1.2);
  c.restore();
}

function artMe(c, rnd) {
  const gold = '#e0b45a', goldD = '#b88a3a', goldL = '#f2d58f', red = '#a8343c', teal = '#3f8f8a', cream = '#f5ead6', cushion = '#8e2b36', cushionL = '#a63a45';
  for (const [x, y, r] of [[-168, -332, 17], [160, -372, 12], [-118, -432, 9], [186, -210, 10], [-192, -160, 8], [70, -452, 7]]) layer(c, spark(x, y, r), gold, 0.6);
  for (const [x, y, r] of [[104, -436, 8], [-46, -408, 6], [-196, -250, 5], [150, -120, 6]]) layer(c, star5(x, y, r), cream, 0.4);
  // the cushion with tassels
  for (const s of [-1, 1]) { layer(c, rr(s * 150 - 5, -60, 10, 34, 4), gold, 0.5); layer(c, circ(s * 150, -62, 8), goldD, 0.5); }
  layer(c, (g) => { g.moveTo(-150, -62); g.bezierCurveTo(-160, -110, -120, -116, 0, -112); g.bezierCurveTo(120, -116, 160, -110, 150, -62); g.bezierCurveTo(160, -14, 120, -8, 0, -12); g.bezierCurveTo(-120, -8, -160, -14, -150, -62); g.closePath(); }, cushion, 1.5, 0.34);
  flat(c, (g) => { g.moveTo(-136, -86); g.bezierCurveTo(-120, -106, 120, -106, 136, -86); g.bezierCurveTo(100, -96, -100, -96, -136, -86); g.closePath(); }, cushionL);
  for (const x of [-90, -30, 30, 90]) { flat(c, circ(x, -52, 3.2), '#6e1f28'); flat(c, circ(x - 0.8, -53, 1.2), 'rgba(255,255,255,0.25)'); }
  line(c, (g) => { g.moveTo(-142, -40); g.bezierCurveTo(-60, -30, 60, -30, 142, -40); }, 'rgba(240,200,120,0.55)', 2.2); // a gold cord along the front
  // the crown
  const crown = (g) => { g.moveTo(-108, -104); g.lineTo(-122, -262); g.lineTo(-60, -186); g.lineTo(0, -294); g.lineTo(60, -186); g.lineTo(122, -262); g.lineTo(108, -104); g.closePath(); };
  layer(c, crown, gold, 1.6, 0.36);
  c.save(); c.beginPath(); crown(c); c.clip(); flat(c, (g) => g.rect(0, -300, 140, 200), 'rgba(120,70,10,0.16)'); c.restore();
  layer(c, rr(-112, -152, 224, 50, 5), goldD, 1);
  flat(c, (g) => g.rect(-112, -152, 224, 6), goldL);
  for (let x = -100; x <= 100; x += 14) flat(c, circ(x, -110, 2.4), goldL);
  layer(c, ell(-60, -128, 13, 10), red, 0.5); layer(c, ell(60, -128, 13, 10), red, 0.5);
  layer(c, (g) => { g.moveTo(0, -144); g.lineTo(14, -128); g.lineTo(0, -112); g.lineTo(-14, -128); g.closePath(); }, teal, 0.5);
  for (const [x, y, r] of [[-122, -266, 10], [0, -298, 12], [122, -266, 10]]) layer(c, circ(x, y, r), goldL, 0.6);
  layer(c, heart(0, -214, 15), red, 0.6);
  flat(c, circ(-4, -216, 3), 'rgba(255,255,255,0.45)');
}

const ART = { bday: artBday, anniv: artAnniv, love: artLove, pass: artPass, grad: artGrad, cheer: artCheer, just: artJust, thanks: artThanks, me: artMe };

// ---------- the board ----------
const ART_CX = 222, ART_BASE = 62; // the art's bottom middle: (VW - 222, VH - 62)
// The words' column: x0 .. x1 in the virtual space.
const column = (VW) => [80, Math.min(VW - 454, 600) + (VW - BASE_W) * 0.35];

// Everything that does not depend on the words: table, card, art, grain, rule, postmark. Painted into c (already scaled by k).
function paintStatic(c, occ, VW, VH, k) {
  const P = PAPER[occ], rnd = seeded('paper|' + occ);
  SH = k;
  const edge = paintCard(c, VW, VH, P, rnd);
  c.save(); c.clip(edge);
  c.save(); c.translate(VW - ART_CX, VH - ART_BASE); c.scale(0.98, 0.98); SH = k * 0.98;
  ART[occ](c, seeded(occ + 'art'));
  c.restore(); SH = k;
  paintPostmark(c, P, column(VW)[1] - 40, VH - 92);
  paintGrain(c, VW, VH, P, rnd);
  paintRule(c, VW, VH, P);
  c.restore();
}
// A small cache of painted grounds: occ | width | height | fonts loaded (the seal and the postmark hold words, so a ground painted
// before the fonts came is painted again once they have).
const GROUNDS = new Map();
function fontsIn() { try { return typeof document !== 'undefined' && document.fonts ? (document.fonts.check('700 20px "Gowun Batang"', '합격축하합니다TIMES') ? 1 : 0) : 0; } catch { return 0; } }
function ground(occ, W, H, k) {
  const key = occ + '|' + W + '|' + H + '|' + fontsIn();
  if (GROUNDS.has(key)) return GROUNDS.get(key);
  let cv = null;
  if (typeof OffscreenCanvas === 'function') cv = new OffscreenCanvas(W, H);
  else if (typeof document !== 'undefined' && document.createElement) { cv = document.createElement('canvas'); cv.width = W; cv.height = H; }
  if (!cv) return null;
  const c = cv.getContext('2d');
  if (!c) return null;
  c.setTransform(k, 0, 0, k, 0, 0);
  paintStatic(c, occ, W / k, H / k, k);
  if (GROUNDS.size >= 12) GROUNDS.delete(GROUNDS.keys().next().value);
  GROUNDS.set(key, cv);
  return cv;
}

// g: { occ, to, msg, from, n (friends' messages: a small chip when > 0), av (unused here: the paper card has no avatar) }.
// opts: { share: the 1200 x 630 link card (the canvas is set to that size) with the plaza's name, brand: the plaza's name only }.
export function drawBoard(canvas, g = {}, opts = {}) {
  if (opts.share && (canvas.width !== 1200 || canvas.height !== 630)) { canvas.width = 1200; canvas.height = 630; }
  const occ = Object.hasOwn(PAPER, String(g.occ)) ? String(g.occ) : 'bday', P = PAPER[occ], me = occ === 'me';
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, k = Math.min(W / BASE_W, H / BASE_H), VW = W / k, VH = H / k;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  const gr = ground(occ, W, H, k);
  if (gr) c.drawImage(gr, 0, 0);
  c.setTransform(k, 0, 0, k, 0, 0);
  if (!gr) paintStatic(c, occ, VW, VH, k);

  const [x0, x1] = column(VW);
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  // head label + rule
  c.font = `700 21px ${SERIF}`; spacing(c, 5);
  press(c, P, P.head, x0, 92, P.acc);
  const hw = c.measureText(P.head).width; spacing(c, 0);
  c.save(); c.strokeStyle = P.rule; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0 + hw + 14, 85); c.lineTo(Math.max(x0 + hw + 14, Math.min(x0 + hw + 90, x1)), 85); c.stroke(); c.restore();

  // To. name (by name on one's own board): one line as big as it fits (to 118), two balanced lines when one would go under 76
  const name = String(g.to || '').trim() || (me ? '나' : '당신'), colW = x1 - x0;
  const toTag = me ? 'by' : 'To.';
  const fitName = (lines) => {
    for (let s = 118; s >= 48; s -= 2) {
      c.font = `700 ${s}px ${SERIF}`; const w0 = c.measureText(lines[0]).width, wN = Math.max(...lines.map((l) => c.measureText(l).width));
      c.font = `400 ${s * 0.56}px ${HAND}`; const tw = c.measureText(toTag).width + s * 0.16;
      if (w0 + tw <= colW && wN <= colW) return { s, tw };
    }
    c.font = `400 ${48 * 0.56}px ${HAND}`; return { s: 48, tw: c.measureText(toTag).width + 48 * 0.16 };
  };
  let nameLines = [name], nf = fitName(nameLines);
  if (nf.s < 76 && arr(name).length > 3) { const two = splitName(name), f2 = fitName(two); if (f2.s > nf.s) { nameLines = two; nf = f2; } }
  // a name that still does not fit at the smallest size ends with an ellipsis
  c.font = `700 ${nf.s}px ${SERIF}`;
  nameLines = nameLines.map((l, i) => { const room = colW - (i === 0 ? nf.tw : 0); if (c.measureText(l).width <= room) return l; const a = arr(l); while (a.length && c.measureText(a.join('') + '…').width > room) a.pop(); return a.join('') + '…'; });
  // the message: as big as it fits in two lines (42 down to 27)
  const msg = String(g.msg || '').trim() || P.hint;
  let ms = 42, ml;
  for (; ms >= 27; ms -= 1) { c.font = `400 ${ms}px ${SERIF}`; ml = wrap(msg, colW, (t) => c.measureText(t).width, 2); if (!ml.cut) break; }
  if (ms < 27) { ms = 27; c.font = `400 ${ms}px ${SERIF}`; ml = wrap(msg, colW, (t) => c.measureText(t).width, 2); }
  ml = balance(msg, colW, (t) => c.measureText(t).width, ml);
  const from = me ? '' : String(g.from || '').trim();
  // vertical flow, centred between the head (y 116) and the foot (y VH-84)
  const nameLH = nf.s * 1.06, msgLH = ms * 1.5, fromS = 46;
  const blockH = nameLH * nameLines.length + 22 + msgLH * ml.lines.length + (from ? 18 + fromS : 0);
  let y = 116 + Math.max(0, (VH - 84 - 116 - blockH) / 2) + nf.s * 0.86;
  c.font = `400 ${nf.s * 0.56}px ${HAND}`; press(c, P, toTag, x0, y, P.acc);
  c.font = `700 ${nf.s}px ${SERIF}`;
  nameLines.forEach((l, i) => press(c, P, l, x0 + (i === 0 ? nf.tw : 0), y + i * nameLH, P.ink));
  y += nameLH * (nameLines.length - 1) + 22 + ms * 1.18;
  c.font = `400 ${ms}px ${SERIF}`;
  ml.lines.forEach((l, i) => press(c, P, l, x0, y + i * msgLH, P.ink, 0.92));
  y += msgLH * (ml.lines.length - 1);
  if (from) {
    y += 18 + fromS * 0.9;
    const ft = 'from. ' + from;
    let fs = fromS; c.font = `400 ${fs}px ${HAND}`;
    while (fs > 28 && c.measureText(ft).width > colW - 80) { fs -= 2; c.font = `400 ${fs}px ${HAND}`; }
    press(c, P, ft, x0, y, P.acc);
  }
  // the foot: WISH BOARD (and the plaza's name on the link card), then the count of friends' messages as a small paper tag
  const n = Math.max(0, Math.floor(Number(g.n) || 0));
  const foot = (opts.share || opts.brand) ? 'WISH BOARD   ·   뉴욕 타임스퀘어 가상 광장' : 'WISH BOARD';
  c.font = `700 13px ${SERIF}`; spacing(c, 3);
  press(c, P, foot, x0, VH - 54, P.mute, 0.9);
  const fw = c.measureText(foot).width; spacing(c, 0);
  if (n) {
    const t = (me ? '응원 메시지 ' : '친구 메시지 ') + (n > 999 ? '999+' : n) + '개';
    c.font = `700 14px ${SERIF}`;
    const tx = x0 + fw + 18, tw = c.measureText(t).width + 40, ty = VH - 73;
    c.save(); c.shadowColor = 'rgba(30,15,8,0.25)'; c.shadowBlur = 2 * k; c.shadowOffsetY = 1.5 * k;
    c.fillStyle = P.acc; c.beginPath(); rr(tx, ty, tw, 26, 13)(c); c.fill(); c.restore();
    c.fillStyle = P.paper; c.beginPath(); heart(tx + 17, ty + 12.5, 6)(c); c.fill();
    c.fillText(t, tx + 29, ty + 18);
  }
  c.restore();
}

// The words every board can draw (for a font subset and for boardFontsReady); the sender's own words are added by the caller.
export const FIXED_TEXT = Object.values(PAPER).map((p) => p.head + p.hint).join('') + 'To.by from.WISHBOARD TIMES SQUARE NEW YORK·뉴욕타임스퀘어가상광장합격축하합니다친구응원메시지개0123456789+…나당신';

// Resolves once Gowun Batang (400, 700) and Nanum Pen Script hold every glyph of the fixed words and `text` (Google Fonts serves
// Korean in unicode-range slices, so ask with the actual words). Never rejects.
export async function boardFontsReady(text = '') {
  if (typeof document === 'undefined' || !document.fonts) return;
  const t = FIXED_TEXT + String(text ?? '');
  try { await Promise.all(['400 40px "Gowun Batang"', '700 40px "Gowun Batang"', '400 40px "Nanum Pen Script"'].map((f) => document.fonts.load(f, t))); } catch { /* the fallback stack still draws */ }
}
