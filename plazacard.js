// 광장 전광판 카드 (2026-11-29, the owner: a plaza board on /discover was "a flat red rectangle" beside the gift cards): a board a person
// keeps lit in the 3D plaza (이름 걸기: three lines and the holder's name), drawn on a 2D canvas as a theatre-marquee poster in the gift cards'
// print look. The first line is the big one (the name of a shop, a wish), the other two the message, the holder the signature (by 이름);
// the board's own theme (bg_theme, the accent the 3D plaza lights it in, ts3d/art.js THEMES) colours the bulbs, the rays and the small words.
// The faces are the 광고 포스터 style's (Noto Serif KR 900, Gothic A1, Playfair Display italic; boards/index.js loadFonts('poster', words)),
// with system fallbacks until they come. Canvas 2D only, fillText for words, no image, no emoji; the same call draws any size.
// Browser and node alike (the tests' recording canvas works): discoverpage.js draws it, nothing in the 3D plaza does.
const SERIF = '"Noto Serif KR", "Nanum Myeongjo", AppleMyungjo, "Batang", serif';
const SANS = '"Gothic A1", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const LATIN = '"Playfair Display", "Noto Serif KR", Georgia, serif';
// a: the accent (bulb glow, rays, masthead), b: the second accent (the message), m and d: the ground's middle and its deep edge.
// a and b are ts3d/art.js THEMES' accents.
export const PLAZA_THEMES = Object.freeze({
  plain: Object.freeze({ a: '#ffb020', b: '#ffe2a8', d: '#1a120a', m: '#3a2a12' }),
  cyber_navy: Object.freeze({ a: '#48d6f0', b: '#bdf1fb', d: '#081626', m: '#0e3550' }),
  neon_pink: Object.freeze({ a: '#ff4fa3', b: '#ffc2e0', d: '#24081a', m: '#4a1036' }),
  gold_luxury: Object.freeze({ a: '#ffb020', b: '#ffe2a8', d: '#1d1306', m: '#4a300a' }),
  matrix_green: Object.freeze({ a: '#3ddc97', b: '#c8f7e1', d: '#06190f', m: '#0d3a26' }),
  sunset_red: Object.freeze({ a: '#ff7a45', b: '#ffd0b0', d: '#240c06', m: '#4f1a0c' }),
  bday_party: Object.freeze({ a: '#ff4fa3', b: '#ffd27a', d: '#22081a', m: '#4a1036' }),
  cheer_exam: Object.freeze({ a: '#3ddc97', b: '#ffd27a', d: '#06190f', m: '#0d3a26' }),
  love_anniv: Object.freeze({ a: '#ff6fb5', b: '#e2cfff', d: '#1f0a1e', m: '#46143c' }),
  vip_wreath: Object.freeze({ a: '#ff5d6c', b: '#ffd27a', d: '#220a0c', m: '#4a1418' }),
});
export const PLAZA_DEFAULT = 'gold_luxury';
export const plazaTheme = (th) => PLAZA_THEMES[Object.prototype.hasOwnProperty.call(PLAZA_THEMES, String(th)) ? String(th) : PLAZA_DEFAULT];
export const PLAZA_HEAD = 'Wish Board · TIMES SQUARE';
export const PLAZA_TAG = '광장 전광판';
const CREAM = '#fff6ea';
const chars = (s) => Array.from(String(s ?? ''));

function tracked(c, text, x, y, tr, align = 'left') {
  const cs = chars(text), ws = cs.map((ch) => c.measureText(ch).width), w = ws.reduce((a, b) => a + b, 0) + tr * Math.max(0, cs.length - 1);
  let px = align === 'right' ? x - w : x;
  const keep = c.textAlign; c.textAlign = 'left';
  cs.forEach((ch, i) => { c.fillText(ch, px, y); px += ws[i] + tr; });
  c.textAlign = keep;
  return w;
}
// Lines that fit maxW (words whole when they can be), at most max, the last cut with an ellipsis.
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

/** The words a card draws (the faces to ask for). */
export const plazaWords = (p = {}) => [PLAZA_HEAD, PLAZA_TAG, 'by', p.big, p.line, p.by].filter(Boolean).join('');

/**
 * Draws a plaza board. p: { big (the first line), line (the others, joined with ' · '), by ('by 이름' or ''), th (the board's bg_theme) }.
 * The words are drawn as they are given (the caller cuts them: discoverrules.js).
 */
export function paintPlaza(canvas, p = {}) {
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, k = Math.min(W / 1024, H / 576), T = plazaTheme(p.th);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  // the ground: the theme's colour deep in the middle going to near black at the edges, rays rising from under the words like a premiere poster
  c.fillStyle = '#0b0908'; c.fillRect(0, 0, W, H);
  const ox = W / 2, oy = H * 1.08;
  let g = c.createRadialGradient(ox, H * 0.62, 0, ox, H * 0.62, W * 0.62); g.addColorStop(0, T.m); g.addColorStop(0.7, T.d); g.addColorStop(1, '#0b0908');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.11; c.fillStyle = T.a;
  for (let i = 0; i < 24; i++) { const a0 = Math.PI + (i / 24) * Math.PI, a1 = a0 + Math.PI / 48; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(a0) * W, oy + Math.sin(a0) * W); c.lineTo(ox + Math.cos(a1) * W, oy + Math.sin(a1) * W); c.closePath(); c.fill(); }
  c.restore();
  // the marquee: a line of bulbs all round and a hairline inside it, the theatre sign's frame
  const inset = 22 * k, step = 30 * k, r = 4.6 * k, fr = inset + 14 * k;
  c.strokeStyle = T.a + '88'; c.lineWidth = Math.max(1, 2 * k); c.strokeRect(fr, fr, W - 2 * fr, H - 2 * fr);
  const bulbs = [];
  const nx = Math.max(2, Math.round((W - 2 * inset) / step)), ny = Math.max(2, Math.round((H - 2 * inset) / step));
  for (let i = 0; i <= nx; i++) { const x = inset + (i * (W - 2 * inset)) / nx; bulbs.push([x, inset], [x, H - inset]); }
  for (let j = 1; j < ny; j++) { const y = inset + (j * (H - 2 * inset)) / ny; bulbs.push([inset, y], [W - inset, y]); }
  c.save(); c.shadowColor = T.a; c.shadowBlur = 12 * k; c.fillStyle = T.b;
  for (const [x, y] of bulbs) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  c.restore();
  c.fillStyle = '#ffffff'; for (const [x, y] of bulbs) { c.beginPath(); c.arc(x - r * 0.25, y - r * 0.25, r * 0.4, 0, Math.PI * 2); c.fill(); }
  // the masthead: tracked small caps on the left, the tag on the right, a hairline under them
  const x0 = 78 * k, x1 = W - 78 * k, cx = W / 2, top = 94 * k, maxW = x1 - x0;
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.font = `800 ${Math.round(20 * k)}px ${SANS}`; c.fillStyle = T.a; tracked(c, PLAZA_HEAD, x0, top, 4 * k);
  c.font = `700 ${Math.round(22 * k)}px ${SANS}`; c.fillStyle = CREAM + 'cc'; c.textAlign = 'right'; c.fillText(PLAZA_TAG, x1, top);
  c.fillStyle = T.a + '88'; c.fillRect(x0, top + 16 * k, maxW, Math.max(1, 1.5 * k));
  // the big line, centred: one line as big as it fits, else two
  c.textAlign = 'center';
  const big = String(p.big || '').trim() || '빈 전광판';
  const fit = (t, from, min) => { let s = from; for (; s > min; s -= Math.max(1, s * 0.05)) { c.font = `900 ${Math.round(s)}px ${SERIF}`; if (c.measureText(t).width <= maxW) return s; } return min; };
  let bs = fit(big, 144 * k, 76 * k), lines = [big];
  c.font = `900 ${Math.round(bs)}px ${SERIF}`;
  if (c.measureText(big).width > maxW) { bs = 76 * k; c.font = `900 ${Math.round(bs)}px ${SERIF}`; lines = wrap(big, maxW, (t) => c.measureText(t).width, 2); }
  const msg = String(p.line || '').trim(), by = String(p.by || '').trim(), ms = 38 * k;
  c.font = `700 ${Math.round(ms)}px ${SANS}`;
  const mlines = msg ? wrap(msg, maxW, (t) => c.measureText(t).width, lines.length > 1 ? 1 : 2) : [];
  // the stack (big lines, the message, the signature) in the middle of the room between the masthead and the bulbs
  const lh = bs * 1.14, mh = ms * 1.34, gap1 = 22 * k, sig = by ? 62 * k : 0, room0 = top + 30 * k, room1 = H - 62 * k;
  const total = lines.length * lh + (mlines.length ? gap1 + mlines.length * mh : 0) + sig;
  let y = room0 + Math.max(0, (room1 - room0 - total) / 2);
  c.font = `900 ${Math.round(bs)}px ${SERIF}`; c.fillStyle = CREAM;
  c.save(); c.shadowColor = T.a + 'aa'; c.shadowBlur = 26 * k;
  for (const l of lines) { c.fillText(l, cx, y + bs * 0.9); y += lh; }
  c.restore();
  if (mlines.length) { y += gap1; c.font = `700 ${Math.round(ms)}px ${SANS}`; c.fillStyle = T.b; for (const l of mlines) { c.fillText(l, cx, y + ms * 0.95); y += mh; } }
  if (by) { // "by" in the poster's Latin italic, the name in the sans, the two centred as one
    const name = by.replace(/^by\s+/, ''), bf = `italic 700 ${Math.round(34 * k)}px ${LATIN}`, nf = `800 ${Math.round(32 * k)}px ${SANS}`;
    c.font = bf; const bw = c.measureText('by ').width;
    c.font = nf; let n = name;
    if (bw + c.measureText(n).width > maxW) { const a = chars(n); while (a.length && bw + c.measureText(a.join('') + '…').width > maxW) a.pop(); n = a.join('') + '…'; }
    const nw = c.measureText(n).width, sx = cx - (bw + nw) / 2, sy = y + 44 * k;
    c.textAlign = 'left';
    c.fillStyle = T.a + '66'; c.fillRect(cx - 30 * k, y + 8 * k, 60 * k, Math.max(1, 1.5 * k)); // a short rule above the signature
    c.font = bf; c.fillStyle = T.a; c.fillText('by', sx, sy);
    c.font = nf; c.fillStyle = CREAM; c.fillText(n, sx + bw, sy);
  }
  c.restore();
}
