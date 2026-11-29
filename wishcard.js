// 오늘의 소원 카드 (2026-11-29, after the plaza boards became marquee cards the wishes were the last plain black boxes on /discover): a wish
// drawn as a paper wish note hung on a cord in the night sky. A board is a lit sign (plazacard.js, the gift cards); a wish is a quiet
// handwritten note, so the two read apart at a glance. The note's header says 오늘의 소원, the wish is in the hand of the 종이 카드 style
// (Nanum Pen Script, Gowun Batang for the printed words: boards/index.js loadFonts('paper', words)), and the signature is the nick's line
// ('하늘님의 소원'). Canvas 2D only, fillText for words, no image, no emoji, the same call at any size; browser and node alike.
const SERIF = '"Gowun Batang", "Nanum Myeongjo", "Noto Serif KR", AppleMyungjo, Batang, serif';
const HAND = '"Nanum Pen Script", "Gaegu", "Nanum Myeongjo", cursive';
export const WISH_HEAD = '오늘의 소원';
export const WISH_FOOT = 'Wish Board · TIMES SQUARE';
const PAPER = '#fbf3e2', INK = '#2b2118', RED = '#b8502e', SIGN = '#7a4f33', AMBER = '#ffb020';
const chars = (s) => Array.from(String(s ?? ''));
function seeded(seed) { let h = 2166136261 >>> 0; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function wrap(text, maxW, measure, max) {
  const out = []; let cur = '';
  for (const ch of chars(text)) {
    const t = cur + ch;
    if (cur && measure(t) > maxW) {
      const sp = cur.lastIndexOf(' ');
      if (sp > 0 && ch !== ' ') { out.push(cur.slice(0, sp)); cur = cur.slice(sp + 1) + ch; } else { out.push(cur.trimEnd()); cur = ch === ' ' ? '' : ch; }
    } else cur = t;
  }
  if (cur) out.push(cur);
  if (out.length <= max) return out;
  const keep = out.slice(0, max); let last = chars(keep[max - 1]);
  while (last.length && measure(last.join('') + '…') > maxW) last.pop();
  keep[max - 1] = last.join('').trimEnd() + '…';
  return keep;
}
function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 4, q = i % 2 ? r * 0.32 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }

/** The words a card draws (the faces to ask for). */
export const wishWords = (p = {}) => [WISH_HEAD, WISH_FOOT, p.big, p.by, '—…'].filter(Boolean).join('');

/** Draws a wish. p: { big (the wish), by ('하늘님의 소원' or ''), id (seeds the stars) }. */
export function paintWish(canvas, p = {}) {
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, k = Math.min(W / 1024, H / 576), rnd = seeded('wish' + (p.id || p.big || ''));
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  // the night: deep blue at the top, the city's warm glow at the foot, a few stars
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c1024'); g.addColorStop(0.65, '#151229'); g.addColorStop(1, '#2a1a10');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(255,246,226,${0.25 + rnd() * 0.5})`; const s = (0.8 + rnd() * 1.6) * k; c.fillRect(rnd() * W, rnd() * H * 0.9, s, s); }
  c.save(); c.shadowColor = AMBER; c.shadowBlur = 10 * k; c.fillStyle = '#ffe2a8';
  for (const [x, y, r] of [[0.1, 0.2, 11], [0.88, 0.16, 14], [0.92, 0.72, 9], [0.07, 0.78, 8]]) star(c, W * x, H * y, r * k);
  c.restore();
  // the note: a paper card on a cord from the top, a hole with its ring, faint rules, a folded corner
  const nw = Math.round(W * 0.6), nh = Math.round(H * 0.72), nx = Math.round((W - nw) / 2), ny = Math.round(H * 0.17), hx = W / 2, hy = ny + 30 * k;
  c.strokeStyle = '#c9503a'; c.lineWidth = Math.max(1.5, 3 * k); c.lineCap = 'round';
  c.beginPath(); c.moveTo(hx - 70 * k, -4 * k); c.quadraticCurveTo(hx - 20 * k, hy - 40 * k, hx, hy); c.quadraticCurveTo(hx + 22 * k, hy - 42 * k, hx + 64 * k, -4 * k); c.stroke();
  const f = 34 * k; // the folded corner
  c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 28 * k; c.shadowOffsetY = 10 * k; c.fillStyle = PAPER;
  c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx + nw, ny); c.lineTo(nx + nw, ny + nh - f); c.lineTo(nx + nw - f, ny + nh); c.lineTo(nx, ny + nh); c.closePath(); c.fill();
  c.restore();
  c.fillStyle = '#e6d7b8'; c.beginPath(); c.moveTo(nx + nw, ny + nh - f); c.lineTo(nx + nw - f, ny + nh - f); c.lineTo(nx + nw - f, ny + nh); c.closePath(); c.fill();
  c.fillStyle = '#e9dcc0'; c.beginPath(); c.arc(hx, hy, 13 * k, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#151229'; c.beginPath(); c.arc(hx, hy, 6.5 * k, 0, Math.PI * 2); c.fill();
  // the header: 오늘의 소원 between two small stars
  c.textBaseline = 'alphabetic'; c.textAlign = 'center';
  c.font = `700 ${Math.round(26 * k)}px ${SERIF}`; c.fillStyle = RED;
  const hy2 = hy + 64 * k; c.fillText(WISH_HEAD, hx, hy2);
  const hw = c.measureText(WISH_HEAD).width; star(c, hx - hw / 2 - 22 * k, hy2 - 9 * k, 9 * k); star(c, hx + hw / 2 + 22 * k, hy2 - 9 * k, 9 * k);
  // the wish in hand, as big as it fits on two lines; the signature under it on the right
  const text = String(p.big || '').trim() || '소원을 빌어 보세요', maxW = nw - 110 * k;
  let size = 112 * k, lines = [text];
  for (; size > 50 * k; size -= 4 * k) { c.font = `400 ${Math.round(size)}px ${HAND}`; lines = wrap(text, maxW, (t) => c.measureText(t).width, 2); if (!lines.at(-1).endsWith('…') && (lines.length === 1 || size <= 76 * k)) break; }
  c.font = `400 ${Math.round(size)}px ${HAND}`; lines = wrap(text, maxW, (t) => c.measureText(t).width, 2);
  const by = String(p.by || '').trim(), lh = size * 1.08, room0 = hy2 + 20 * k, room1 = ny + nh - (by ? 70 * k : 30 * k);
  let y = room0 + Math.max(0, (room1 - room0 - lines.length * lh) / 2) + size * 0.82;
  c.fillStyle = 'rgba(122,79,51,0.16)'; // faint rules under the hand, on its baselines, over the note
  for (let r = y + 14 * k - lh * Math.floor((y - hy2) / lh); r < ny + nh - 24 * k; r += lh) if (r > hy2 + 24 * k) c.fillRect(nx + 40 * k, r, nw - 80 * k, Math.max(1, 1.5 * k));
  c.fillStyle = INK; for (const l of lines) { c.fillText(l, hx, y); y += lh; }
  if (by) {
    c.textAlign = 'right'; c.font = `400 ${Math.round(46 * k)}px ${HAND}`; c.fillStyle = SIGN;
    let n = '— ' + by; const mw = nw - 90 * k;
    if (c.measureText(n).width > mw) { const a = chars(n); while (a.length && c.measureText(a.join('') + '…').width > mw) a.pop(); n = a.join('') + '…'; }
    c.fillText(n, nx + nw - 52 * k, ny + nh - 34 * k);
  }
  // the plaza's name, small, under the note
  c.textAlign = 'center'; c.font = `700 ${Math.round(17 * k)}px ${SERIF}`; c.fillStyle = 'rgba(255,226,168,0.7)';
  if (ny + nh + 30 * k < H) c.fillText(WISH_FOOT, hx, Math.min(H - 10 * k, ny + nh + 34 * k));
  c.restore();
}
