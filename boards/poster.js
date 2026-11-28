// 선물 전광판, direction C (타임스퀘어 광고 캠페인 포스터): a gift board drawn as a billboard campaign made for one friend, the way fans
// buy a birthday ad. Words in the left column (masthead, the day's Latin headline, To. and the name huge, the message, from, the
// "이 광고는 … 선물했습니다" credit), the day's art on the right. Canvas 2D only (paths and fillText; no images, no DOM, no imports) and
// deterministic, so the same call can paint the plaza texture (1024 x 576), the film's frames and the 1200 x 630 link card.
//   drawBoard(canvas, g = { occ, to, msg, from, n, av, day? }, opts = { share, brand, date? })
// The ground and the art (with its halftone and paper grain) are drawn once per day and size into an offscreen canvas and reused, so a
// redraw on each keystroke only sets the words (clearBoardCache drops it). Fonts: Noto Serif KR (the name), Gothic A1 (message and small
// print), Playfair Display (Latin headline, To./by/from, numerals), all SIL OFL. Load them first (boardFontsReady); the stacks fall back to
// the system's Korean serif and sans.

export const FONT = Object.freeze({
  serif: '"Noto Serif KR", "Nanum Myeongjo", AppleMyungjo, "Batang", serif', // the name
  sans: '"Gothic A1", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif', // message, small print
  latin: '"Playfair Display", "Noto Serif KR", Georgia, serif', // headline, To. / by / from, numerals
});
// The faces drawBoard names (family, weight, style): what boardFontsReady loads and what a self-hosted subset must hold.
export const FONT_FACES = Object.freeze([
  ['Noto Serif KR', 900, 'normal'],
  ['Gothic A1', 500, 'normal'], ['Gothic A1', 700, 'normal'], ['Gothic A1', 800, 'normal'],
  ['Playfair Display', 700, 'italic'], ['Playfair Display', 900, 'normal'], ['Playfair Display', 900, 'italic'],
]);

// Each day: g ground, p the art's paper, n the name's ink, t the other words' ink, a accent, d a deep shade of the ground, x an extra
// art colour; head the Latin headline, kr the Korean head (giftrules.js OCCASIONS head), hint the message when none is typed
// (OCCASIONS hint), cap the campaign's line at the foot.
export const PALETTES = Object.freeze({
  bday: { g: '#E85C45', p: '#F8EEDF', n: '#FFF6EA', t: '#2B1915', a: '#F6B94A', d: '#C9432F',
    head: 'Happy Birthday', kr: '생일 축하해요', hint: '태어나 줘서 고마워!', cap: 'THE BIRTHDAY CAMPAIGN' },
  anniv: { g: '#EEDCC4', p: '#FBF4EA', n: '#5A1F2B', t: '#5A1F2B', a: '#C8963E', d: '#E2CCAE', x: '#B9606C',
    head: 'Happy Anniversary', kr: '기념일 축하해요', hint: '함께라서 행복해', cap: 'THE ANNIVERSARY EDITION' },
  love: { g: '#6B1631', p: '#F9EDE6', n: '#F6C9C3', t: '#F9EDE6', a: '#F6C9C3', d: '#55102A',
    head: 'With Love', kr: '많이 사랑해요', hint: '항상 고마워, 사랑해', cap: 'A LOVE LETTER' },
  pass: { g: '#0F3A2C', p: '#F2E8D2', n: '#F4EBD7', t: '#D4AF5E', a: '#D4AF5E', d: '#0A2C21',
    head: 'Congratulations', kr: '합격 축하해요', hint: '고생 많았어, 정말 축하해!', cap: 'THE NEW CHAPTER' },
  grad: { g: '#1F2B45', p: '#F4EBDA', n: '#F4EBDA', t: '#E3B95E', a: '#E3B95E', d: '#18223A', x: '#C9503D',
    head: 'Well Deserved', kr: '졸업·승진 축하해요', hint: '새 출발을 응원해!', cap: 'THE NEXT STEP' },
  cheer: { g: '#F2BE2E', p: '#FFF6E2', n: '#1F1A14', t: '#1F1A14', a: '#D9432B', d: '#E2AA1C',
    head: "You've Got This", kr: '언제나 응원해요', hint: '넌 할 수 있어!', cap: 'ALWAYS IN YOUR CORNER' },
  just: { g: '#BED6CC', p: '#FBF6EC', n: '#203B33', t: '#203B33', a: '#E0775A', d: '#AECABE',
    head: 'Thinking of You', kr: '그냥 생각나서', hint: '오늘도 좋은 하루 보내', cap: 'JUST BECAUSE' },
  thanks: { g: '#A9BA9C', p: '#F6F1E6', n: '#1F3328', t: '#1F3328', a: '#D9835F', d: '#93A686',
    head: 'Thank you', kr: '정말 고마워요', hint: '덕분에 행복했어, 고마워!', cap: 'WITH GRATITUDE' },
  // 내 전광판: a board about oneself. "by 이름", no sender, no gift credit; a night stage with a gold star.
  me: { g: '#17151C', p: '#F7ECD9', n: '#F7ECD9', t: '#F7ECD9', a: '#E9B949', d: '#221F29', x: '#8A2635',
    head: 'Star of the Day', kr: '오늘의 주인공', hint: '오늘의 나를 응원해요', cap: 'STARRING YOU' },
});

const chars = (s) => Array.from(String(s ?? ''));
const r1 = (n) => Math.round(n * 10) / 10;
function setFont(c, weight, size, fam, italic = false) { c.font = `${italic ? 'italic ' : ''}${weight} ${r1(size)}px ${fam}`; }
function seeded(seed) { let h = 2166136261 >>> 0; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

// Letter-spaced text drawn glyph by glyph (canvas letterSpacing is not everywhere). -> its width.
function tracked(c, text, x, y, tr, align = 'left') {
  const cs = chars(text), ws = cs.map((ch) => c.measureText(ch).width), w = ws.reduce((a, b) => a + b, 0) + tr * Math.max(0, cs.length - 1);
  let px = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  const keep = c.textAlign; c.textAlign = 'left';
  cs.forEach((ch, i) => { c.fillText(ch, px, y); px += ws[i] + tr; });
  c.textAlign = keep;
  return w;
}
const trackedW = (c, text, tr) => chars(text).reduce((a, ch) => a + c.measureText(ch).width, 0) + tr * Math.max(0, chars(text).length - 1);

// Lines that fit maxW (words whole when they can be), at most `max`, the last cut with an ellipsis.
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
  if (out.length <= max) return { lines: out, cut: false };
  const keep = out.slice(0, max); let last = chars(keep[max - 1]);
  while (last.length && measure(last.join('') + '…') > maxW) last.pop();
  keep[max - 1] = last.join('').trimEnd() + '…';
  return { lines: keep, cut: true };
}
// A name in two lines: at the space nearest the middle, else in the middle of its letters.
function splitName(s) {
  const cs = chars(s), mid = cs.length / 2; let best = -1;
  cs.forEach((ch, i) => { if (ch === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i; });
  if (best > 0) return [cs.slice(0, best).join(''), cs.slice(best + 1).join('')];
  const h = Math.ceil(mid); return [cs.slice(0, h).join(''), cs.slice(h).join('')];
}

// ---------- shared print texture ----------
// Fine paper grain over the whole board: tiny light and dark specks, seeded so a board always looks the same.
function grain(c, W, H, k, rnd) {
  const n = Math.round((W * H) / 260);
  for (let i = 0; i < n; i++) {
    const x = rnd() * W, y = rnd() * H, s = (0.6 + rnd() * 1.1) * k;
    c.fillStyle = rnd() < 0.5 ? 'rgba(255,250,240,0.07)' : 'rgba(30,10,5,0.06)';
    c.fillRect(x, y, s, s);
  }
}
// A halftone field inside the current clip: dots on a 45° grid whose size follows f(x, y) in 0..1.
function halftone(c, x0, y0, w, h, step, color, f) {
  c.fillStyle = color;
  const cos = Math.SQRT1_2;
  for (let v = -w - h; v < w + h; v += step) {
    for (let u = -w - h; u < w + h; u += step) {
      const x = x0 + w / 2 + (u - v) * cos, y = y0 + h / 2 + (u + v) * cos;
      if (x < x0 - step || x > x0 + w + step || y < y0 - step || y > y0 + h + step) continue;
      const r = f(x, y) * step * 0.48; if (r < 0.35) continue;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  }
}
// Confetti as exact shapes: dot, square, bar, triangle, ring, squiggle. Placed by rejection: never inside `avoid` (rects / circles).
function confetti(c, rnd, k, n, box, colors, avoid) {
  const ok = (x, y, pad) => avoid.every((a) => (a.r ? Math.hypot(x - a.x, y - a.y) > a.r + pad : (x < a.x - pad || x > a.x + a.w + pad || y < a.y - pad || y > a.y + a.h + pad)));
  const placed = [];
  for (let tries = 0; placed.length < n && tries < n * 60; tries++) {
    const x = box.x + rnd() * box.w, y = box.y + rnd() * box.h, s = (7 + rnd() * 9) * k;
    if (!ok(x, y, s * 1.2) || placed.some((p) => Math.hypot(p.x - x, p.y - y) < 34 * k)) continue;
    placed.push({ x, y, s, kind: Math.floor(rnd() * 6), rot: rnd() * Math.PI, col: colors[Math.floor(rnd() * colors.length)] });
  }
  for (const p of placed) {
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.strokeStyle = p.col; c.lineCap = 'round';
    c.beginPath();
    if (p.kind === 0) { c.arc(0, 0, p.s * 0.42, 0, Math.PI * 2); c.fill(); }
    else if (p.kind === 1) { c.fillRect(-p.s * 0.4, -p.s * 0.4, p.s * 0.8, p.s * 0.8); }
    else if (p.kind === 2) { c.fillRect(-p.s * 0.9, -p.s * 0.17, p.s * 1.8, p.s * 0.34); }
    else if (p.kind === 3) { c.moveTo(0, -p.s * 0.6); c.lineTo(p.s * 0.55, p.s * 0.4); c.lineTo(-p.s * 0.55, p.s * 0.4); c.closePath(); c.fill(); }
    else if (p.kind === 4) { c.lineWidth = p.s * 0.22; c.arc(0, 0, p.s * 0.45, 0, Math.PI * 2); c.stroke(); }
    else { c.lineWidth = p.s * 0.22; c.moveTo(-p.s, 0); for (let i = 1; i <= 8; i++) c.lineTo(-p.s + (i * p.s) / 4, Math.sin(i * Math.PI / 2) * p.s * 0.3); c.stroke(); }
    c.restore();
  }
}
// A five-pointed star (outer radius r).
function star(c, x, y, r, rot = -Math.PI / 2, inner = 0.45) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot + (i * Math.PI) / 5, rr = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath();
}
// A heart whose widest half-width is s, centred on x, y.
function heart(c, x, y, s) {
  c.beginPath();
  c.moveTo(x, y + s * 0.92);
  c.bezierCurveTo(x - s * 0.3, y + s * 0.62, x - s * 1.02, y + s * 0.2, x - s, y - s * 0.32);
  c.bezierCurveTo(x - s * 0.98, y - s * 0.8, x - s * 0.5, y - s * 1.02, x - s * 0.06, y - s * 0.62);
  c.quadraticCurveTo(x, y - s * 0.56, x + s * 0.06, y - s * 0.62);
  c.bezierCurveTo(x + s * 0.5, y - s * 1.02, x + s * 0.98, y - s * 0.8, x + s, y - s * 0.32);
  c.bezierCurveTo(x + s * 1.02, y + s * 0.2, x + s * 0.3, y + s * 0.62, x, y + s * 0.92);
  c.closePath();
}
// Text around a circle, centred at angle `at` (radians, 0 = right, -PI/2 = top), reading clockwise.
// bottom: the letters stand upright under the centre, reading left to right (counter-clockwise).
function ringText(c, text, cx, cy, r, at, tr, bottom = false) {
  const cs = chars(text), ws = cs.map((ch) => c.measureText(ch).width), total = ws.reduce((a, b) => a + b, 0) + tr * (cs.length - 1);
  const dir = bottom ? -1 : 1;
  let a = at - dir * total / r / 2;
  c.textAlign = 'center';
  cs.forEach((ch, i) => {
    const mid = a + dir * ws[i] / 2 / r;
    c.save(); c.translate(cx + Math.cos(mid) * r, cy + Math.sin(mid) * r); c.rotate(mid + dir * Math.PI / 2); c.fillText(ch, 0, 0); c.restore();
    a += dir * (ws[i] + tr) / r;
  });
  c.textAlign = 'left';
}

// ---------- the art, one per day (A: the art's box { x, y, w, h }, k scale) ----------
// 생일: a cream disc with a halftone sun, a two-tier cake on a stand, three striped candles; the date as a tone-on-tone numeral behind.
function artBday(c, A, k, P, rnd, D) {
  const cx = A.x + A.w * 0.5, cy = A.y + A.h * 0.53, R = Math.min(A.w * 0.5, A.h * 0.4);
  // disc and its halftone
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fillStyle = P.p; c.fill(); c.clip();
  halftone(c, cx - R, cy - R, R * 2, R * 2, 11 * k, 'rgba(232,92,69,0.38)', (x, y) => Math.max(0, Math.min(1, ((y - (cy - R * 0.1)) / (R * 1.1)) * 0.9 + (x - cx) / R * 0.15)));
  c.restore();
  // stand
  const base = cy + R * 0.66, w1 = R * 1.18, h1 = R * 0.42, w2 = R * 0.8, h2 = R * 0.34;
  c.fillStyle = P.t;
  c.beginPath(); c.moveTo(cx - R * 0.16, base + R * 0.22); c.lineTo(cx + R * 0.16, base + R * 0.22); c.lineTo(cx + R * 0.07, base + R * 0.05); c.lineTo(cx - R * 0.07, base + R * 0.05); c.closePath(); c.fill();
  c.fillRect(cx - R * 0.3, base + R * 0.2, R * 0.6, R * 0.05);
  c.beginPath(); c.ellipse(cx, base + R * 0.03, w1 * 0.6, R * 0.05, 0, 0, Math.PI * 2); c.fill();
  // tiers: bottom ink with coral drip, top coral with cream drip
  const tier = (w, h, yb, body, drip, dots, seed) => {
    const x = cx - w / 2, y = yb - h;
    c.fillStyle = body; c.fillRect(x, y, w, h);
    c.fillStyle = drip; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y);
    const n = 7, dw = w / n, rr = seeded(seed);
    c.lineTo(x + w, y + h * 0.2);
    for (let i = n - 1; i >= 0; i--) {
      const L = h * (0.22 + rr() * 0.38), xm = x + dw * (i + 0.5);
      c.lineTo(x + dw * (i + 1) - dw * 0.08, y + h * 0.2);
      c.lineTo(x + dw * (i + 1) - dw * 0.08, y + L);
      c.arc(xm, y + L, dw * 0.42, 0, Math.PI, false);
      c.lineTo(x + dw * i + dw * 0.08, y + h * 0.2);
    }
    c.lineTo(x, y + h * 0.2); c.closePath(); c.fill();
    c.fillStyle = dots; const m = 11; for (let i = 0; i < m; i++) { c.beginPath(); c.arc(x + (w / m) * (i + 0.5), yb - h * 0.12, h * 0.065, 0, Math.PI * 2); c.fill(); }
    return y;
  };
  const y1 = tier(w1, h1, base, P.t, P.g, P.p, 'b1');
  const y2 = tier(w2, h2, y1, P.g, P.t, P.p, 'b2');
  // candles
  const ch = R * 0.36, cw = R * 0.075;
  [-0.24, 0, 0.24].forEach((f, i) => {
    const x = cx + f * w2 - cw / 2, y = y2 - ch;
    c.save(); c.beginPath(); c.rect(x, y, cw, ch); c.clip();
    c.fillStyle = P.p; c.fillRect(x, y, cw, ch);
    c.fillStyle = P.t; for (let s = -2; s < 8; s++) { c.beginPath(); c.moveTo(x, y + s * cw * 1.1); c.lineTo(x + cw, y + s * cw * 1.1 - cw * 0.7); c.lineTo(x + cw, y + s * cw * 1.1 - cw * 0.25); c.lineTo(x, y + s * cw * 1.1 + cw * 0.45); c.closePath(); c.fill(); }
    c.restore();
    c.strokeStyle = P.t; c.lineWidth = 2.2 * k; c.beginPath(); c.moveTo(x + cw / 2, y); c.lineTo(x + cw / 2, y - R * 0.04); c.stroke();
    const fx = x + cw / 2, fy = y - R * 0.12, fs = R * 0.07 * (i === 1 ? 1.15 : 1);
    c.fillStyle = P.a; c.beginPath(); c.moveTo(fx, fy - fs * 1.9); c.bezierCurveTo(fx + fs * 1.1, fy - fs * 0.5, fx + fs, fy + fs, fx, fy + fs); c.bezierCurveTo(fx - fs, fy + fs, fx - fs * 1.1, fy - fs * 0.5, fx, fy - fs * 1.9); c.fill();
    c.fillStyle = P.g; c.beginPath(); c.ellipse(fx, fy + fs * 0.25, fs * 0.38, fs * 0.6, 0, 0, Math.PI * 2); c.fill();
  });
  // bunting: a sagging string of pennants across the top, in front of the disc
  const gx0 = A.x - 4 * k, gx1 = A.x + A.w + 30 * k, gy = A.y + 8 * k, sag = 58 * k, nF = 9;
  const at = (t) => ({ x: gx0 + (gx1 - gx0) * t, y: gy + sag * 4 * t * (1 - t) });
  c.strokeStyle = P.t; c.lineWidth = 1.6 * k; c.beginPath(); for (let i = 0; i <= 40; i++) { const p = at(i / 40); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.stroke();
  const flagC = [P.p, P.t, P.a];
  for (let i = 0; i < nF; i++) {
    const a = at((i + 0.18) / nF), b = at((i + 0.82) / nF), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, len = 40 * k;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    c.fillStyle = flagC[i % 3]; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y);
    c.lineTo(mx - Math.sin(ang) * len * -1, my + Math.cos(ang) * len); c.closePath(); c.fill();
  }
  // confetti outside the disc (cream, ink, gold), a few gold stars on it
  confetti(c, rnd, k, 12, { x: A.x, y: A.y + 90 * k, w: A.w - 8 * k, h: A.h - 90 * k }, [P.p, P.t, P.a], [{ x: cx, y: cy, r: R + 4 * k }]);
  c.fillStyle = P.a; star(c, cx - R * 0.62, cy - R * 0.42, 15 * k); c.fill(); star(c, cx + R * 0.6, cy - R * 0.5, 10 * k); c.fill();
  c.fillStyle = P.t; star(c, cx + R * 0.72, cy - R * 0.12, 7 * k); c.fill();
}

// 합격: a gold laurel around a cream medallion with '합격' and ring lettering, two ribbon tails, a few gold stars.
function artPass(c, A, k, P, rnd, D) {
  const cx = A.x + A.w * 0.5, cy = A.y + A.h * 0.45, R = Math.min(A.w * 0.36, A.h * 0.3);
  // ribbon tails
  const tail = (dir, col) => {
    c.fillStyle = col; c.beginPath();
    const x0 = cx + dir * R * 0.18, y0 = cy + R * 0.55, x1 = cx + dir * R * 0.75, y1 = cy + R * 1.75, wv = R * 0.36;
    c.moveTo(x0 - wv / 2, y0); c.lineTo(x0 + wv / 2, y0); c.lineTo(x1 + wv / 2, y1); c.lineTo(x1, y1 - wv * 0.45); c.lineTo(x1 - wv / 2, y1); c.closePath(); c.fill();
  };
  tail(-1, P.d === '#0A2C21' ? '#B8913F' : P.a); tail(1, P.a);
  // laurel: leaves along two arcs
  const laurel = (side) => {
    const Rr = R * 1.32, a0 = Math.PI / 2 + side * 0.32, a1 = Math.PI / 2 + side * (Math.PI - 0.28), n = 11;
    c.strokeStyle = P.a; c.lineWidth = 3 * k; c.beginPath(); c.arc(cx, cy, Rr, Math.min(a0, a1), Math.max(a0, a1)); c.stroke();
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = a0 + (a1 - a0) * t, sz = R * (0.26 - t * 0.08);
      for (const off of [-1, 1]) {
        const px = cx + Math.cos(a) * Rr, py = cy + Math.sin(a) * Rr, tang = a + side * Math.PI / 2;
        const ang = tang + off * 0.62 * side;
        c.save(); c.translate(px, py); c.rotate(ang);
        c.fillStyle = off > 0 ? P.a : '#E4C47E';
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sz * 0.5, -sz * 0.32, sz, 0); c.quadraticCurveTo(sz * 0.5, sz * 0.32, 0, 0); c.fill();
        c.restore();
      }
    }
    const tip = cx + Math.cos(a1) * Rr, tipy = cy + Math.sin(a1) * Rr; c.fillStyle = P.a; c.beginPath(); c.arc(tip, tipy, 4 * k, 0, Math.PI * 2); c.fill();
  };
  laurel(1); laurel(-1);
  // medallion
  c.fillStyle = P.p; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.g; c.lineWidth = 2 * k; c.beginPath(); c.arc(cx, cy, R * 0.9, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1 * k; c.beginPath(); c.arc(cx, cy, R * 0.62, 0, Math.PI * 2); c.stroke();
  setFont(c, 700, 13 * k, FONT.sans); c.fillStyle = P.g; c.textBaseline = 'middle';
  ringText(c, 'CONGRATULATIONS', cx, cy, R * 0.76, -Math.PI / 2, 3.2 * k);
  ringText(c, D.y ? '★  ' + D.y + '  ★' : '★  PASSED  ★', cx, cy, R * 0.76, Math.PI / 2, 3 * k, true);
  c.textBaseline = 'alphabetic';
  setFont(c, 900, R * 0.5, FONT.serif); c.fillStyle = P.g; c.textAlign = 'center';
  const m = c.measureText('합격'); c.fillText('합격', cx, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  c.textAlign = 'left';
  // stars and thin gold bars around
  [[-1.55, -0.95, 13], [1.6, -1.05, 10], [1.75, 0.55, 8], [-1.7, 0.75, 9], [0.1, -1.7, 7]].forEach(([fx, fy, s]) => { c.fillStyle = P.a; star(c, cx + fx * R, cy + fy * R, s * k); c.fill(); });
  confetti(c, rnd, k, 8, { x: A.x, y: A.y, w: A.w, h: A.h }, [P.a, P.n], [{ x: cx, y: cy + R * 0.3, r: R * 1.6 }]);
}

// 고마워: a bouquet in cream wrapping paper with an ink bow; tulips and daisies in cream, terracotta and ink, stems in ink.
function artThanks(c, A, k, P, rnd) {
  const cx = A.x + A.w * 0.5, top = A.y + A.h * 0.16, R = Math.min(A.w, A.h) * 0.5;
  const wy = A.y + A.h * 0.5; // where the wrap opens
  // a soft disc behind
  c.fillStyle = P.d; c.beginPath(); c.arc(cx, A.y + A.h * 0.44, R * 0.86, 0, Math.PI * 2); c.fill();
  c.save(); c.beginPath(); c.arc(cx, A.y + A.h * 0.44, R * 0.86, 0, Math.PI * 2); c.clip();
  halftone(c, cx - R, A.y, R * 2, A.h, 10 * k, 'rgba(244,239,227,0.35)', (x, y) => Math.max(0, Math.min(1, (y - A.y - A.h * 0.1) / (A.h * 0.9))));
  c.restore();
  // the wrap's back sheet, rising behind the flowers
  const ww0 = R * 0.9;
  c.fillStyle = '#E7DFCD'; c.beginPath(); c.moveTo(cx - ww0, wy - R * 0.05); c.lineTo(cx - ww0 * 0.78, top + R * 0.2); c.lineTo(cx - ww0 * 0.1, wy - R * 0.3);
  c.lineTo(cx + ww0 * 0.62, top + R * 0.16); c.lineTo(cx + ww0 * 0.86, wy + R * 0.04); c.closePath(); c.fill();
  // stems
  const heads = [[0.02, 0.0, 'daisy', P.p], [-0.3, 0.12, 'tulip', P.p], [0.34, 0.1, 'tulip', P.a], [-0.58, 0.4, 'daisy', P.p], [0.6, 0.38, 'daisy', P.p], [-0.12, 0.32, 'tulip', P.a], [0.16, 0.36, 'daisy', P.p], [-0.36, 0.5, 'tulip', P.p], [0.4, 0.52, 'tulip', P.p]];
  c.strokeStyle = P.n; c.lineWidth = 4 * k; c.lineCap = 'round';
  const hx = (f) => cx + f * R * 0.9, hy = (f) => top + (f + 0.12) * R * 0.9;
  for (const [fx, fy] of heads) { c.beginPath(); c.moveTo(cx + fx * R * 0.12, wy + R * 0.4); c.quadraticCurveTo(hx(fx) * 0.5 + cx * 0.5, hy(fy) + R * 0.3, hx(fx), hy(fy)); c.stroke(); }
  // leaves
  c.fillStyle = P.n;
  [[-0.62, 0.62, -1.15], [0.62, 0.62, 1.15], [-0.25, 0.3, -0.5], [0.3, 0.3, 0.55]].forEach(([fx, fy, rot]) => {
    c.save(); c.translate(hx(fx * 0.55), hy(fy) + R * 0.12); c.rotate(rot - Math.PI / 2); const s = R * 0.34;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.45, -s * 0.3, s, 0); c.quadraticCurveTo(s * 0.45, s * 0.3, 0, 0); c.fill(); c.restore();
  });
  // heads
  for (const [fx, fy, kind, col] of heads) {
    const x = hx(fx), y = hy(fy), s = R * 0.165;
    if (kind === 'tulip') {
      c.fillStyle = col; c.beginPath(); c.moveTo(x - s, y - s * 0.7); c.lineTo(x - s * 0.45, y - s * 0.2); c.lineTo(x, y - s * 1.0); c.lineTo(x + s * 0.45, y - s * 0.2); c.lineTo(x + s, y - s * 0.7);
      c.bezierCurveTo(x + s * 1.05, y + s * 0.6, x + s * 0.5, y + s, x, y + s); c.bezierCurveTo(x - s * 0.5, y + s, x - s * 1.05, y + s * 0.6, x - s, y - s * 0.7); c.fill();
      c.strokeStyle = P.d; c.lineWidth = 1.6 * k; c.beginPath(); c.moveTo(x, y - s * 0.5); c.lineTo(x, y + s * 0.85); c.stroke();
    } else if (kind === 'daisy') {
      c.fillStyle = col; for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; c.beginPath(); c.ellipse(x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.46, s * 0.2, a, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = P.n; c.beginPath(); c.arc(x, y, s * 0.3, 0, Math.PI * 2); c.fill();
    } else {
      c.save(); c.translate(x, y); c.rotate(-0.6); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s * 0.35, s * 0.9, 0, 0, Math.PI * 2); c.fill(); c.restore();
    }
  }
  // wrap: a cone with a folded flap
  const ww = R * 0.9, wb = A.y + A.h * 0.93;
  c.fillStyle = P.p; c.beginPath(); c.moveTo(cx - ww, wy - R * 0.05); c.lineTo(cx + ww * 0.86, wy + R * 0.04); c.lineTo(cx + R * 0.1, wb); c.lineTo(cx - R * 0.1, wb); c.closePath(); c.fill();
  c.fillStyle = '#E7DFCD'; c.beginPath(); c.moveTo(cx + ww * 0.86, wy + R * 0.04); c.lineTo(cx + R * 0.1, wb); c.lineTo(cx + R * 0.02, wy + R * 0.3); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(31,51,40,0.25)'; c.lineWidth = 1.2 * k; c.beginPath(); c.moveTo(cx - ww * 0.55, wy + R * 0.02); c.lineTo(cx - R * 0.02, wb - R * 0.08); c.stroke();
  // bow
  const by = wy + R * 0.52; c.fillStyle = P.n;
  c.beginPath(); c.moveTo(cx, by); c.bezierCurveTo(cx - R * 0.4, by - R * 0.32, cx - R * 0.46, by + R * 0.18, cx, by); c.fill();
  c.beginPath(); c.moveTo(cx, by); c.bezierCurveTo(cx + R * 0.4, by - R * 0.32, cx + R * 0.46, by + R * 0.18, cx, by); c.fill();
  c.lineWidth = 5 * k; c.strokeStyle = P.n; c.beginPath(); c.moveTo(cx, by); c.quadraticCurveTo(cx - R * 0.12, by + R * 0.2, cx - R * 0.2, by + R * 0.36); c.moveTo(cx, by); c.quadraticCurveTo(cx + R * 0.1, by + R * 0.22, cx + R * 0.24, by + R * 0.32); c.stroke();
  c.beginPath(); c.arc(cx, by, R * 0.05, 0, Math.PI * 2); c.fill();
  confetti(c, rnd, k, 6, { x: A.x, y: A.y, w: A.w, h: A.h * 0.6 }, [P.p, P.a], [{ x: cx, y: A.y + A.h * 0.44, r: R * 0.9 }]);
}

// 사랑: a big blush heart with an offset print shadow and halftone, a cream banner across it (the days when the message has them).
function artLove(c, A, k, P, rnd, D) {
  const cx = A.x + A.w * 0.5, cy = A.y + A.h * 0.46, s = Math.min(A.w * 0.36, A.h * 0.4);
  heart(c, cx + 12 * k, cy + 12 * k, s); c.fillStyle = P.d; c.fill();
  heart(c, cx, cy, s); c.fillStyle = P.a; c.fill();
  c.save(); heart(c, cx, cy, s); c.clip();
  halftone(c, cx - s * 1.1, cy - s * 1.1, s * 2.2, s * 2.2, 10 * k, 'rgba(107,22,49,0.32)', (x, y) => Math.max(0, Math.min(1, (x - cx + y - cy) / (s * 1.6) + 0.15)));
  c.restore();
  // banner
  const bw = Math.min(s * 2.3, A.w - 110 * k), bh = 62 * k, by = cy + s * 0.18, bx = cx - bw / 2, tailW = 48 * k, drop = 16 * k;
  const end = (dir) => {
    const x = dir < 0 ? bx : bx + bw;
    c.fillStyle = '#D9C9BD'; c.beginPath(); c.moveTo(x, by + drop); c.lineTo(x - dir * tailW, by + drop); c.lineTo(x - dir * tailW * 0.62, by + drop + bh / 2); c.lineTo(x - dir * tailW, by + drop + bh); c.lineTo(x, by + drop + bh); c.closePath(); c.fill();
    c.fillStyle = '#B9A598'; c.beginPath(); c.moveTo(x, by + bh); c.lineTo(x, by + bh + drop); c.lineTo(x + dir * 18 * k, by + bh); c.closePath(); c.fill();
  };
  end(-1); end(1);
  c.fillStyle = P.p; c.fillRect(bx, by, bw, bh);
  c.strokeStyle = P.g; c.lineWidth = 1.2 * k; c.strokeRect(bx + 6 * k, by + 6 * k, bw - 12 * k, bh - 12 * k);
  const word = D.days ? D.days + ' DAYS' : 'FOREVER';
  setFont(c, 900, 36 * k, FONT.latin, true); c.fillStyle = P.g; c.textBaseline = 'middle';
  tracked(c, word, cx, by + bh / 2 + 2 * k, 3 * k, 'center');
  c.textBaseline = 'alphabetic';
  // small hearts and dots
  const ph = [[-1.0, -0.98, 0.12], [1.02, -0.9, 0.09], [0.98, 0.98, 0.07], [-1.0, 0.98, 0.08]];
  ph.forEach(([fx, fy, f]) => { heart(c, cx + fx * s, cy + fy * s, s * f * 1.4); c.fillStyle = P.p; c.fill(); });
  confetti(c, rnd, k, 6, { x: A.x, y: A.y, w: A.w, h: A.h }, [P.a, P.p], [{ x: cx, y: cy, r: s * 1.12 }, { x: bx - tailW, y: by, w: bw + tailW * 2, h: bh + drop }]);
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ordinal = (n) => { const v = Number(n), t = v % 100; return v + (t >= 11 && t <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[v % 10] || 'th'); };
// A four-pointed sparkle (outer radius r).
function sparkle(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 4, rr = i % 2 ? r * 0.24 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath();
}
// A firework: rays with a dot at the tip.
function burst(c, x, y, r, col, n, k, rot = 0) {
  c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; c.lineWidth = 3 * k;
  for (let i = 0; i < n; i++) {
    const a = rot + (i * Math.PI * 2) / n, l0 = r * (i % 2 ? 0.42 : 0.3), l1 = r * (i % 2 ? 0.78 : 0.9);
    c.beginPath(); c.moveTo(x + Math.cos(a) * l0, y + Math.sin(a) * l0); c.lineTo(x + Math.cos(a) * l1, y + Math.sin(a) * l1); c.stroke();
    c.beginPath(); c.arc(x + Math.cos(a) * (l1 + 7 * k), y + Math.sin(a) * (l1 + 7 * k), 2.8 * k, 0, Math.PI * 2); c.fill();
  }
}
// A paper disc with a halftone of `dot` growing towards its foot.
function disc(c, cx, cy, R, paper, dot, step, from = 0.15) {
  c.fillStyle = paper; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
  halftone(c, cx - R, cy - R, R * 2, R * 2, step, dot, (x, y) => clamp01((y - (cy + R * from)) / (R * (1 - from))));
  c.restore();
}

// 기념일: two interlocked gold rings, one set with a stone, on a paper disc; "1st Anniversary" when the message counts the years.
function artAnniv(c, A, k, P, rnd, D) {
  const cx = A.x + A.w * 0.5, cy = A.y + A.h * 0.48, R = Math.min(A.w * 0.47, A.h * 0.4);
  disc(c, cx, cy, R, P.p, 'rgba(200,150,62,0.28)', 10 * k);
  c.strokeStyle = P.a; c.lineWidth = 1.4 * k; c.beginPath(); c.arc(cx, cy, R * 0.93, 0, Math.PI * 2); c.stroke();
  const rr = R * 0.32, lw = R * 0.085, y = cy - R * 0.06, xa = cx - rr * 0.58, xb = cx + rr * 0.58;
  const ring = (x, a0, a1) => {
    c.lineCap = 'butt';
    c.beginPath(); c.arc(x, y, rr, a0, a1); c.strokeStyle = P.a; c.lineWidth = lw; c.stroke();
    c.beginPath(); c.arc(x, y, rr - lw * 0.32, a0, a1); c.strokeStyle = '#A57A2C'; c.lineWidth = 2 * k; c.stroke();
    c.beginPath(); c.arc(x, y, rr + lw * 0.22, Math.max(a0, -2.5), Math.min(a1, -1.5)); c.strokeStyle = '#F3DFAE'; c.lineWidth = 2.4 * k; c.stroke();
  };
  ring(xa, 0, Math.PI * 2); ring(xb, 0, Math.PI * 2);
  ring(xa, 0.55, 1.35); // the left ring passes over the right one at the lower crossing
  // the stone on the right ring
  const gw = R * 0.22, gx = xb, g0 = y - rr - lw * 0.45 - gw * 0.62;
  c.fillStyle = P.a; c.fillRect(gx - gw * 0.16, g0 + gw * 0.5, gw * 0.32, gw * 0.3);
  c.beginPath(); c.moveTo(gx - gw / 2, g0 + gw * 0.22); c.lineTo(gx - gw * 0.28, g0); c.lineTo(gx + gw * 0.28, g0); c.lineTo(gx + gw / 2, g0 + gw * 0.22); c.lineTo(gx, g0 + gw * 0.8); c.closePath();
  c.fillStyle = '#FFFFFF'; c.fill(); c.strokeStyle = P.n; c.lineWidth = 1.8 * k; c.lineJoin = 'round'; c.stroke();
  c.lineWidth = 1.2 * k; c.beginPath(); c.moveTo(gx - gw / 2, g0 + gw * 0.22); c.lineTo(gx + gw / 2, g0 + gw * 0.22);
  c.moveTo(gx - gw * 0.28, g0); c.lineTo(gx - gw * 0.12, g0 + gw * 0.22); c.lineTo(gx, g0 + gw * 0.8); c.lineTo(gx + gw * 0.12, g0 + gw * 0.22); c.lineTo(gx + gw * 0.28, g0); c.stroke();
  c.fillStyle = P.a; sparkle(c, gx + gw * 0.95, g0 - gw * 0.1, 13 * k); c.fill(); sparkle(c, gx - gw * 1.0, g0 + gw * 0.05, 8 * k); c.fill();
  // the line under the rings
  const word = D.years ? ordinal(D.years) + ' Anniversary' : 'Anniversary', ly = cy + R * 0.56;
  setFont(c, 900, 28 * k, FONT.latin, true); c.fillStyle = P.n; c.textAlign = 'center'; c.textBaseline = 'middle';
  const ww = c.measureText(word).width; c.fillText(word, cx, ly);
  c.fillRect(cx - ww / 2 - 40 * k, ly, 26 * k, 1.4 * k); c.fillRect(cx + ww / 2 + 14 * k, ly, 26 * k, 1.4 * k);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  // petals around: little hearts and leaves in the rose and the gold
  confetti(c, rnd, k, 11, { x: A.x, y: A.y, w: A.w - 8 * k, h: A.h }, [P.a, P.x, P.n], [{ x: cx, y: cy, r: R + 6 * k }]);
  [[-0.98, -0.82, 0.11], [0.95, -0.9, 0.08], [1.0, 0.8, 0.07]].forEach(([fx, fy, f]) => { heart(c, cx + fx * R, cy + fy * R, R * f); c.fillStyle = P.x; c.fill(); });
}

// 졸업·승진: a mortarboard and a tied diploma on a paper disc, gold and cream fireworks above.
function artGrad(c, A, k, P, rnd) {
  const cx = A.x + A.w * 0.5, cy = A.y + A.h * 0.57, R = Math.min(A.w * 0.45, A.h * 0.37);
  burst(c, cx + R * 0.72, A.y + A.h * 0.16, R * 0.42, P.a, 16, k, 0.1);
  burst(c, cx - R * 0.78, A.y + A.h * 0.19, R * 0.3, P.p, 12, k, 0.3);
  burst(c, cx - R * 0.02, A.y + A.h * 0.05, R * 0.17, P.x, 10, k);
  disc(c, cx, cy, R, P.p, 'rgba(31,43,69,0.16)', 10 * k, 0.25);
  // diploma
  c.save(); c.translate(cx + R * 0.12, cy + R * 0.42); c.rotate(-0.28);
  const L = R * 1.3, r = R * 0.105;
  c.fillStyle = '#EADFC8'; c.strokeStyle = P.g; c.lineWidth = 2.2 * k; c.lineJoin = 'round';
  c.beginPath(); c.rect(-L / 2, -r, L, r * 2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(L / 2, 0, r * 0.42, r, 0, 0, Math.PI * 2); c.fillStyle = P.p; c.fill(); c.stroke();
  c.beginPath(); c.ellipse(L / 2, 0, r * 0.16, r * 0.42, 0, 0, Math.PI * 2); c.stroke();
  c.fillStyle = P.x; c.fillRect(-L * 0.08, -r - 1 * k, r * 0.55, r * 2 + 2 * k);
  c.beginPath(); c.moveTo(-L * 0.08 + r * 0.1, r); c.lineTo(-L * 0.08 - r * 0.5, r * 2.6); c.lineTo(-L * 0.08 - r * 0.1, r * 2.3); c.lineTo(-L * 0.08 + r * 0.05, r * 2.8); c.lineTo(-L * 0.08 + r * 0.45, r); c.closePath(); c.fill();
  c.restore();
  // mortarboard
  c.save(); c.translate(cx - R * 0.06, cy - R * 0.14); c.rotate(-0.12);
  c.fillStyle = P.d; c.beginPath(); c.moveTo(-R * 0.4, 0); c.lineTo(-R * 0.38, R * 0.34); c.quadraticCurveTo(0, R * 0.48, R * 0.38, R * 0.34); c.lineTo(R * 0.4, 0); c.closePath(); c.fill();
  c.fillStyle = P.g; c.beginPath(); c.moveTo(-R * 0.86, -R * 0.02); c.lineTo(0, -R * 0.33); c.lineTo(R * 0.86, -R * 0.02); c.lineTo(0, R * 0.27); c.closePath(); c.fill();
  c.strokeStyle = '#3A4A70'; c.lineWidth = 1.6 * k; c.beginPath(); c.moveTo(-R * 0.86, -R * 0.02); c.lineTo(0, -R * 0.33); c.lineTo(R * 0.86, -R * 0.02); c.stroke();
  c.strokeStyle = P.a; c.lineWidth = 3 * k; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -R * 0.04); c.quadraticCurveTo(R * 0.4, -R * 0.06, R * 0.64, R * 0.04); c.lineTo(R * 0.66, R * 0.3); c.stroke();
  c.fillStyle = P.a; c.beginPath(); c.arc(0, -R * 0.04, R * 0.045, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(R * 0.63, R * 0.28); c.lineTo(R * 0.69, R * 0.28); c.lineTo(R * 0.73, R * 0.5); c.lineTo(R * 0.59, R * 0.5); c.closePath(); c.fill();
  c.restore();
  confetti(c, rnd, k, 9, { x: A.x, y: A.y + A.h * 0.36, w: A.w - 8 * k, h: A.h * 0.64 }, [P.a, P.p, P.x], [{ x: cx, y: cy, r: R + 6 * k }]);
}

// 응원: a megaphone with sound lines on a red starburst, a "FIGHTING!" pennant.
function artCheer(c, A, k, P, rnd) {
  const cx = A.x + A.w * 0.52, cy = A.y + A.h * 0.45, R = Math.min(A.w * 0.47, A.h * 0.4);
  c.beginPath(); for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 20, rr = i % 2 ? R * 0.86 : R; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath();
  c.fillStyle = P.a; c.fill();
  c.save(); c.clip(); halftone(c, cx - R, cy - R, R * 2, R * 2, 10 * k, 'rgba(255,246,226,0.28)', (x, y) => clamp01(((cy - y) + (cx - x)) / (R * 1.6) + 0.1)); c.restore();
  // megaphone
  c.save(); c.translate(cx - R * 0.06, cy + R * 0.06); c.rotate(-0.42);
  c.fillStyle = P.t;
  c.beginPath(); c.moveTo(-R * 0.2, R * 0.1); c.lineTo(-R * 0.08, R * 0.1); c.lineTo(-R * 0.1, R * 0.44); c.lineTo(-R * 0.22, R * 0.44); c.closePath(); c.fill(); // handle
  c.fillRect(-R * 0.66, -R * 0.075, R * 0.16, R * 0.15); // mouthpiece
  c.fillStyle = P.p; c.beginPath(); c.moveTo(-R * 0.52, -R * 0.11); c.lineTo(R * 0.36, -R * 0.36); c.lineTo(R * 0.36, R * 0.36); c.lineTo(-R * 0.52, R * 0.11); c.closePath(); c.fill();
  c.fillStyle = P.a; c.beginPath(); c.moveTo(-R * 0.3, -R * 0.17); c.lineTo(-R * 0.18, -R * 0.2); c.lineTo(-R * 0.18, R * 0.2); c.lineTo(-R * 0.3, R * 0.17); c.closePath(); c.fill();
  c.fillStyle = P.t; c.beginPath(); c.ellipse(R * 0.36, 0, R * 0.085, R * 0.36, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#4A3B2C'; c.beginPath(); c.ellipse(R * 0.37, 0, R * 0.05, R * 0.29, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.t; c.lineWidth = 6 * k; c.lineCap = 'round';
  [0.6, 0.78, 0.96].forEach((f, i) => { const sp = 0.42 - i * 0.06; c.beginPath(); c.arc(R * 0.3, 0, R * f, -sp, sp); c.stroke(); });
  c.restore();
  // pennant
  c.save(); c.translate(A.x + R * 0.16, A.y + A.h - 6 * k); c.rotate(-0.3);
  const s = R * 0.72;
  c.strokeStyle = P.t; c.lineWidth = 5 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 1.05); c.stroke();
  c.fillStyle = P.p; c.beginPath(); c.moveTo(0, -s * 1.02); c.lineTo(s * 1.05, -s * 0.82); c.lineTo(0, -s * 0.62); c.closePath(); c.fill();
  let fs = s * 0.12; setFont(c, 900, fs, FONT.latin, true);
  while (c.measureText('FIGHTING!').width > s * 0.56 && fs > 6 * k) { fs -= 0.5 * k; setFont(c, 900, fs, FONT.latin, true); }
  c.fillStyle = P.a; c.textBaseline = 'middle'; c.fillText('FIGHTING!', s * 0.07, -s * 0.815);
  c.textBaseline = 'alphabetic';
  c.restore();
  confetti(c, rnd, k, 9, { x: A.x + A.w * 0.3, y: A.y, w: A.w * 0.7 - 8 * k, h: A.h }, [P.a, P.t, P.p], [{ x: cx, y: cy, r: R + 6 * k }]);
}

// 그냥: an airmail envelope with a wax seal, a stamp of a little sunny hill and a TIMES SQ postmark.
function artJust(c, A, k, P, rnd) {
  const cx = A.x + A.w * 0.5, cy = A.y + A.h * 0.5, R = Math.min(A.w * 0.48, A.h * 0.42);
  c.save(); c.beginPath(); c.arc(cx, cy - R * 0.08, R * 0.98, 0, Math.PI * 2); c.fillStyle = P.d; c.fill(); c.clip();
  halftone(c, cx - R, cy - R * 1.1, R * 2, R * 2, 10 * k, 'rgba(251,246,236,0.4)', (x, y) => clamp01((y - cy + R * 0.2) / R));
  c.restore();
  c.save(); c.translate(cx, cy + R * 0.06); c.rotate(-0.08);
  const ew = R * 0.98, eh = R * 0.62, bw = R * 0.065;
  c.fillStyle = P.p; c.fillRect(-ew, -eh, ew * 2, eh * 2);
  // airmail stripes round the edge
  c.save(); c.beginPath(); c.rect(-ew, -eh, ew * 2, eh * 2); c.rect(-ew + bw, eh - bw, ew * 2 - bw * 2, -(eh * 2 - bw * 2)); c.clip('evenodd');
  const st = bw * 1.5; let i = 0;
  for (let u = -ew - eh * 2; u < ew + eh * 2; u += st, i++) {
    if (i % 2) continue; c.fillStyle = i % 4 ? P.n : P.a;
    c.beginPath(); c.moveTo(u, -eh); c.lineTo(u + st, -eh); c.lineTo(u + st + eh * 2, eh); c.lineTo(u + eh * 2, eh); c.closePath(); c.fill();
  }
  c.restore();
  c.strokeStyle = 'rgba(32,59,51,0.32)'; c.lineWidth = 1.6 * k; c.beginPath(); c.moveTo(-ew + bw, -eh + bw); c.lineTo(0, eh * 0.14); c.lineTo(ew - bw, -eh + bw); c.stroke();
  // wax seal
  const sx = 0, sy = eh * 0.14, sr = R * 0.14;
  c.beginPath(); for (let j = 0; j <= 64; j++) { const a = (j / 64) * Math.PI * 2, rr = sr * (1 + 0.07 * Math.sin(a * 9)); c.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } c.closePath(); c.fillStyle = P.a; c.fill();
  c.strokeStyle = '#B9563C'; c.lineWidth = 2 * k; c.beginPath(); c.arc(sx, sy, sr * 0.72, 0, Math.PI * 2); c.stroke();
  heart(c, sx, sy + sr * 0.04, sr * 0.36); c.fillStyle = '#B9563C'; c.fill();
  // stamp
  c.save(); c.translate(ew * 0.66, -eh * 0.5); c.rotate(0.1);
  const pw = R * 0.17, ph = R * 0.21;
  c.fillStyle = '#FFFFFF'; c.fillRect(-pw, -ph, pw * 2, ph * 2);
  c.fillStyle = P.p; const pr = pw * 0.07;
  for (let x = -pw; x <= pw + 0.1; x += pw / 5) { c.beginPath(); c.arc(x, -ph, pr, 0, Math.PI * 2); c.arc(x, ph, pr, 0, Math.PI * 2); c.fill(); }
  for (let y = -ph; y <= ph + 0.1; y += ph / 6) { c.beginPath(); c.arc(-pw, y, pr, 0, Math.PI * 2); c.arc(pw, y, pr, 0, Math.PI * 2); c.fill(); }
  c.save(); c.beginPath(); c.rect(-pw * 0.78, -ph * 0.8, pw * 1.56, ph * 1.6); c.clip();
  c.fillStyle = P.g; c.fillRect(-pw, -ph, pw * 2, ph * 2);
  c.fillStyle = P.a; c.beginPath(); c.arc(pw * 0.3, -ph * 0.2, pw * 0.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.n; c.beginPath(); c.ellipse(-pw * 0.3, ph * 0.95, pw * 1.1, ph * 0.55, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3E6B5E'; c.beginPath(); c.ellipse(pw * 0.7, ph * 1.05, pw * 0.9, ph * 0.5, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  setFont(c, 800, pw * 0.3, FONT.sans); c.fillStyle = P.p; c.fillText('520', -pw * 0.68, -ph * 0.5);
  c.restore();
  // postmark over the stamp's corner
  const mx = ew * 0.3, my = -eh * 0.46, mr = R * 0.16;
  c.strokeStyle = 'rgba(32,59,51,0.6)'; c.fillStyle = 'rgba(32,59,51,0.6)'; c.lineWidth = 1.6 * k;
  c.beginPath(); c.arc(mx, my, mr, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(mx, my, mr * 0.62, 0, Math.PI * 2); c.stroke();
  setFont(c, 800, 9 * k, FONT.sans); c.textBaseline = 'middle';
  ringText(c, 'TIMES SQ', mx, my, mr * 0.81, -Math.PI / 2, 1.5 * k); ringText(c, 'NEW YORK', mx, my, mr * 0.81, Math.PI / 2, 1.5 * k, true);
  c.textBaseline = 'alphabetic';
  c.beginPath(); for (let w = 0; w < 3; w++) { const yy = my - mr * 0.3 + w * mr * 0.3; c.moveTo(mx + mr * 1.15, yy); for (let x = 0; x <= 12; x++) c.lineTo(mx + mr * 1.15 + x * mr * 0.12, yy + Math.sin(x * 1.2) * 2.4 * k); } c.stroke();
  c.restore();
  // hearts drifting up from the seal side
  [[-0.78, -0.86, 0.09], [-0.56, -1.04, 0.06], [0.84, 0.88, 0.07]].forEach(([fx, fy, f]) => { heart(c, cx + fx * R, cy + fy * R, R * f); c.fillStyle = P.a; c.fill(); });
  confetti(c, rnd, k, 6, { x: A.x, y: A.y, w: A.w - 8 * k, h: A.h }, [P.p, P.a, P.n], [{ x: cx, y: cy - R * 0.08, r: R + 6 * k }]);
}

// 내 전광판: a night stage: wine curtains, a gold bevelled star with a sunburst behind, the stage's floor with a gold rim.
function artMe(c, A, k, P, rnd) {
  const cx = A.x + A.w * 0.5, cy = A.y + A.h * 0.47, R = Math.min(A.w * 0.47, A.h * 0.4);
  // floor
  const fy = A.y + A.h * 0.9;
  c.fillStyle = P.d; c.beginPath(); c.ellipse(cx, fy, A.w * 0.5, R * 0.16, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.a; c.lineWidth = 2 * k; c.beginPath(); c.ellipse(cx, fy, A.w * 0.5, R * 0.16, 0, Math.PI, Math.PI * 2); c.stroke();
  // sunburst wedges (flat, two tones)
  c.save(); c.beginPath(); c.arc(cx, cy, R * 1.02, 0, Math.PI * 2); c.clip();
  for (let i = 0; i < 28; i++) { const a0 = (i * Math.PI * 2) / 28, a1 = a0 + Math.PI / 28; c.fillStyle = i % 2 ? '#2A2530' : '#241F2A'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R * 1.02, a0, a1); c.closePath(); c.fill(); }
  c.restore();
  c.strokeStyle = P.a; c.lineWidth = 1.6 * k; c.beginPath(); c.arc(cx, cy, R * 0.8, 0, Math.PI * 2); c.stroke();
  c.fillStyle = P.a; for (let i = 0; i < 36; i++) { const a = (i * Math.PI * 2) / 36; c.beginPath(); c.arc(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9, 2.2 * k, 0, Math.PI * 2); c.fill(); }
  // bevelled star: ten facets in two golds
  const so = R * 0.6, si = so * 0.46, pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? si : so; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  for (let i = 0; i < 10; i++) {
    const p0 = pts[i], p1 = pts[(i + 1) % 10];
    c.fillStyle = i % 2 ? '#C9962F' : P.a; c.beginPath(); c.moveTo(cx, cy); c.lineTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.closePath(); c.fill();
  }
  c.save(); star(c, cx, cy, so, -Math.PI / 2, 0.46); c.clip();
  halftone(c, cx, cy - so, so, so * 2, 9 * k, 'rgba(120,80,20,0.35)', (x) => clamp01((x - cx) / so));
  c.restore();
  // curtains: a scalloped valance and two drapes tied back
  const vx0 = A.x - 6 * k, vx1 = A.x + A.w + 18 * k, vy = A.y - 40 * k, vh = 58 * k, ns = 7, sw = (vx1 - vx0) / ns;
  c.fillStyle = P.x; c.beginPath(); c.moveTo(vx0, vy); c.lineTo(vx1, vy); c.lineTo(vx1, vy + vh);
  for (let i = ns - 1; i >= 0; i--) c.quadraticCurveTo(vx0 + sw * (i + 0.5), vy + vh + 26 * k, vx0 + sw * i, vy + vh);
  c.closePath(); c.fill();
  const drape = (x, dir) => {
    const top = vy + vh - 6 * k, tie = A.y + A.h * 0.56, w = A.w * 0.17;
    c.fillStyle = P.x; c.beginPath(); c.moveTo(x, top); c.lineTo(x + dir * w, top);
    c.quadraticCurveTo(x + dir * w * 0.55, tie - A.h * 0.12, x + dir * w * 0.42, tie);
    c.quadraticCurveTo(x + dir * w * 0.7, tie + A.h * 0.2, x + dir * w * 0.95, fy - 4 * k);
    c.lineTo(x, fy - 4 * k); c.closePath(); c.fill();
    c.strokeStyle = '#6A1C29'; c.lineWidth = 2 * k;
    for (const f of [0.3, 0.6]) { c.beginPath(); c.moveTo(x + dir * w * f, top + 8 * k); c.quadraticCurveTo(x + dir * w * f * 0.7, tie - A.h * 0.1, x + dir * w * f * 0.5, tie); c.stroke(); }
    c.fillStyle = P.a; c.fillRect(Math.min(x, x + dir * w * 0.48), tie - 5 * k, w * 0.48, 10 * k);
  };
  drape(A.x - 6 * k, 1); drape(A.x + A.w + 18 * k, -1);
  c.fillStyle = P.p; sparkle(c, cx - R * 0.66, cy - R * 0.5, 12 * k); c.fill(); sparkle(c, cx + R * 0.7, cy - R * 0.36, 9 * k); c.fill();
  c.fillStyle = P.a; sparkle(c, cx + R * 0.56, cy + R * 0.66, 8 * k); c.fill();
}

const ART = { bday: artBday, anniv: artAnniv, love: artLove, pass: artPass, grad: artGrad, cheer: artCheer, just: artJust, thanks: artThanks, me: artMe };

// ---------- the board ----------
const LIMIT = Object.freeze({ to: 12, msg: 40, from: 12 }); // code points, as the gift maker allows
const clip = (s, n) => chars(String(s ?? '').trim()).slice(0, n).join('').trim();
// 'YYYY.MM.DD' from a Date, a 'YYYY-MM-DD' / 'YYYY.MM.DD' string or a time in ms; '' when there is none.
function dateOf(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'number' || v instanceof Date) { const d = new Date(v); if (isNaN(d)) return ''; return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; }
  const m = /(\d{4})\D(\d{1,2})\D(\d{1,2})/.exec(String(v)); return m ? `${m[1]}.${m[2].padStart(2, '0')}.${m[3].padStart(2, '0')}` : '';
}
// The grid for a canvas of W x H: k the scale (1 on 1024 x 576), A the art's box, x0..x1 the words' column.
function grid(W, H) {
  const k = Math.min(W / 1024, H / 576), artW = 392 * k, ax = W - artW - 18 * k;
  return { k, A: { x: ax, y: 40 * k, w: artW, h: H - 80 * k }, x0: 56 * k, x1: ax - 30 * k };
}

// The ground, the art and the paper grain, drawn once per (day, size, art words, fonts) into an offscreen canvas.
let FONT_GEN = 0;
const CACHE = new Map();
export function clearBoardCache() { CACHE.clear(); }
function paintBack(c, W, H, occ, P, D) {
  const { k, A } = grid(W, H);
  c.fillStyle = P.g; c.fillRect(0, 0, W, H);
  c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; ART[occ](c, A, k, P, seeded('art|' + occ), D); c.restore();
  grain(c, W, H, k, seeded('grain|' + occ));
}
function offscreen(canvas, W, H) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(W, H);
  const doc = canvas && canvas.ownerDocument;
  if (doc && typeof doc.createElement === 'function') { const cv = doc.createElement('canvas'); cv.width = W; cv.height = H; return cv; }
  return null;
}
function drawBack(canvas, c, W, H, occ, P, D) {
  const key = [occ, W, H, D.y, D.days, D.years, FONT_GEN].join('|');
  let layer = CACHE.get(key);
  if (!layer) {
    layer = offscreen(canvas, W, H);
    if (!layer) { paintBack(c, W, H, occ, P, D); return; } // no offscreen canvas (a test's fake): draw straight
    paintBack(layer.getContext('2d'), W, H, occ, P, D);
    if (CACHE.size >= 12) CACHE.delete(CACHE.keys().next().value);
    CACHE.set(key, layer);
  }
  c.drawImage(layer, 0, 0);
}

// g: { occ, to, msg, from, n (friends' messages: a small chip when > 0), av (not drawn in this style), day (the board's date) }.
// opts: { share: the 1200 x 630 link card (the canvas is set to that size) with the plaza's name, brand: the plaza's name on any size,
// date: the date for the masthead (else g.day; with neither, no date is shown) }.
export function drawBoard(canvas, g = {}, opts = {}) {
  if (opts.share && (canvas.width !== 1200 || canvas.height !== 630)) { canvas.width = 1200; canvas.height = 630; }
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const occ = Object.hasOwn(PALETTES, String(g.occ)) ? String(g.occ) : 'bday', P = PALETTES[occ], me = occ === 'me';
  const to = clip(g.to, LIMIT.to) || (me ? '나' : '당신'), from = me ? '' : clip(g.from, LIMIT.from);
  const msg = clip(g.msg, LIMIT.msg) || P.hint;
  const n = Math.max(0, Math.floor(Number(g.n) || 0));
  const date = dateOf(opts.date ?? g.day);
  const D = { y: date.slice(0, 4), days: (/(\d{2,5})\s*일/.exec(msg) || [])[1] || '', years: occ === 'anniv' ? (/(\d{1,3})\s*(?:주년|년)/.exec(msg) || [])[1] || '' : '' };
  const { k, A, x0, x1 } = grid(W, H), colW = x1 - x0;

  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  drawBack(canvas, c, W, H, occ, P, D);

  // masthead: WISH BOARD PRESENTS ............ (date) TIMES SQ.
  const capY = 62 * k;
  setFont(c, 800, 12.5 * k, FONT.sans); c.fillStyle = P.t;
  tracked(c, 'WISH BOARD PRESENTS', x0, capY, 3.2 * k);
  tracked(c, date ? `${date}  TIMES SQ.` : 'TIMES SQUARE, NY', x1, capY, 2.4 * k, 'right');
  c.fillRect(x0, capY + 12 * k, colW, Math.max(1, 1.3 * k));
  // headline in the Latin display italic, the Korean head small at the right when there is room
  const headY = 142 * k;
  let hs = 62 * k; setFont(c, 700, hs, FONT.latin, true);
  while (c.measureText(P.head).width > colW * 0.8 && hs > 34 * k) { hs -= 2 * k; setFont(c, 700, hs, FONT.latin, true); }
  c.fillText(P.head, x0 - 2 * k, headY);
  const hw = c.measureText(P.head).width;
  setFont(c, 700, 15 * k, FONT.sans);
  if (hw + 24 * k + trackedW(c, P.kr, 1.5 * k) < colW) tracked(c, P.kr, x1, headY - 6 * k, 1.5 * k, 'right');

  // foot: the credit line (a fan ad's "이 광고는 …") and the campaign's line
  const creditY = H - 34 * k, fromY = H - 78 * k;
  c.fillRect(x0, creditY - 22 * k, colW, Math.max(1, 1 * k));
  c.globalAlpha = 0.85;
  setFont(c, 800, 11.5 * k, FONT.sans); const capW = tracked(c, P.cap, x1, creditY, 2.4 * k, 'right');
  const credits = me ? [`이 광고의 주인공은 ${to} 님입니다`, '이 광고의 주인공은 바로 나']
    : from ? [`이 광고는 ${from} 님이 ${to} 님께 선물했습니다`, `이 광고는 ${from} 님의 선물입니다`] : [`이 광고는 ${to} 님을 위해 걸렸습니다`, '이 광고는 당신을 위해 걸렸습니다'];
  const cMax = colW - capW - 28 * k; setFont(c, 500, 12 * k, FONT.sans);
  const credit = credits.find((t) => trackedW(c, t, 1.2 * k) <= cMax) || credits[credits.length - 1];
  fitTracked(c, credit, x0, creditY, 1.2 * k, cMax, 500, 12 * k, 10 * k, FONT.sans);
  c.globalAlpha = 1;

  // the friends' count: a small outlined chip, at the right of the from line (on its left on 내 전광판, which has no from)
  let chipW = 0;
  if (n) {
    const t = (me ? '응원 메시지 ' : '친구 메시지 ') + (n > 999 ? '999+' : n) + '개';
    setFont(c, 800, 13.5 * k, FONT.sans);
    const ch = 30 * k; chipW = c.measureText(t).width + 50 * k;
    const cx0 = me ? x0 : x1 - chipW, cy0 = fromY - 10 * k - ch / 2;
    c.beginPath(); if (c.roundRect) c.roundRect(cx0, cy0, chipW, ch, ch / 2); else c.rect(cx0, cy0, chipW, ch);
    c.strokeStyle = P.t; c.lineWidth = Math.max(1, 1.5 * k); c.stroke();
    heart(c, cx0 + 21 * k, cy0 + ch / 2 - 0.5 * k, 7 * k); c.fillStyle = P.t; c.fill();
    c.textBaseline = 'middle'; c.fillText(t, cx0 + 35 * k, cy0 + ch / 2 + 0.5 * k); c.textBaseline = 'alphabetic';
  }
  if (from) {
    setFont(c, 700, 30 * k, FONT.latin, true); c.fillStyle = P.t; c.fillText('from', x0, fromY);
    const fw = c.measureText('from').width + 12 * k, room = colW - fw - (chipW ? chipW + 16 * k : 0);
    let fs = 26 * k; setFont(c, 800, fs, FONT.sans);
    while (c.measureText(from).width > room && fs > 18 * k) { fs -= 1 * k; setFont(c, 800, fs, FONT.sans); }
    let f = from; while (c.measureText(f + (f === from ? '' : '…')).width > room && chars(f).length > 1) f = chars(f).slice(0, -1).join('');
    c.fillText(f === from ? f : f + '…', x0 + fw, fromY);
  }

  // message: one or two lines, set just above the from line
  const msgBottom = from || (me && n) ? fromY - 50 * k : H - 92 * k;
  let ms = 31 * k, wr;
  for (;;) { setFont(c, 700, ms, FONT.sans); wr = wrap(msg, colW, (t) => c.measureText(t).width, 2); if (!wr.cut || ms <= 21 * k) break; ms -= 1.5 * k; }
  if (wr.lines.length === 1) { ms = Math.min(34 * k, fitSize(c, msg, colW, 34 * k, ms, (s) => setFont(c, 700, s, FONT.sans))); setFont(c, 700, ms, FONT.sans); }
  const lh = ms * 1.42, msgTop = msgBottom - (wr.lines.length - 1) * lh - ms * 0.78;
  c.fillStyle = P.t; wr.lines.forEach((l, i) => c.fillText(l, x0, msgBottom - (wr.lines.length - 1 - i) * lh));

  // To. (by) and the name: the biggest thing on the board, in the space between the headline and the message
  const areaTop = headY + 26 * k, areaBot = msgTop - 30 * k, toLabelH = 44 * k, nameH = areaBot - areaTop - toLabelH;
  const widthAt = (s, t) => { setFont(c, 900, s, FONT.serif); return c.measureText(t).width; };
  let lines = [to], ns = Math.min(168 * k, nameH / 0.95);
  const w0 = widthAt(ns, to); if (w0 > colW) ns = Math.max(60 * k, Math.floor((ns * colW) / w0)); // width is linear in size
  while (ns > 60 * k && widthAt(ns, to) > colW) ns -= 1 * k;
  if (widthAt(ns, to) > colW || ns < 92 * k) { // two lines read better than a tiny one
    const two = splitName(to); let s2 = Math.min(150 * k, nameH / (0.95 + 1.04));
    const w2 = Math.max(widthAt(s2, two[0]), widthAt(s2, two[1])); if (w2 > colW) s2 = Math.floor((s2 * colW) / w2);
    while (s2 > 30 * k && Math.max(widthAt(s2, two[0]), widthAt(s2, two[1])) > colW) s2 -= 1 * k;
    if (s2 > ns) { lines = two; ns = s2; }
  }
  setFont(c, 900, ns, FONT.serif);
  const mt = c.measureText(lines[0]), asc = mt.actualBoundingBoxAscent || ns * 0.82;
  const blockH = toLabelH + asc + (lines.length - 1) * ns * 1.04 + ns * 0.08;
  const by0 = areaTop + Math.max(0, (areaBot - areaTop - blockH) / 2);
  setFont(c, 700, 30 * k, FONT.latin, true); c.fillStyle = P.t; c.fillText(me ? 'by' : 'To.', x0, by0 + 26 * k);
  setFont(c, 900, ns, FONT.serif); c.fillStyle = P.n;
  lines.forEach((l, i) => c.fillText(l, x0 - ns * 0.04, by0 + toLabelH + asc + i * ns * 1.04));

  if (opts.share || opts.brand) { // the plaza's name under the art
    setFont(c, 700, 13 * k, FONT.sans); c.fillStyle = P.t; c.globalAlpha = 0.85;
    tracked(c, '뉴욕 타임스퀘어 가상 광장 · ' + (me ? '내 전광판' : '선물 전광판'), A.x + A.w / 2, H - 14 * k, 1.4 * k, 'center'); c.globalAlpha = 1;
  }
  c.restore();
}

function fitSize(c, text, maxW, size, min, set) { let s = size; for (; s > min; s -= 1) { set(s); if (c.measureText(text).width <= maxW) return s; } return min; }
function fitTracked(c, text, x, y, tr, maxW, w, size, min, fam) {
  let s = size; setFont(c, w, s, fam);
  while (trackedW(c, text, tr) > maxW && s > min) { s -= 0.5; setFont(c, w, s, fam); }
  let t = text; while (trackedW(c, t, tr) > maxW && chars(t).length > 2) t = chars(t).slice(0, -2).join('') + '…';
  tracked(c, t, x, y, tr);
}

// The fixed words every board can draw (for a font subset): what the sender types comes on top.
export const FIXED_TEXT = Object.values(PALETTES).map((p) => p.head + p.kr + p.hint + p.cap).join('')
  + 'WISH BOARD PRESENTS TIMES SQUARE, NY. To. by from 0123456789 st nd rd th Anniversary FIGHTING! CONGRATULATIONS PASSED NEW YORK 520 ★'
  + '이 광고는 님이 님께 선물했습니다 님의 선물입니다 님을 위해 걸렸습니다 당신 이 광고의 주인공은 님입니다 바로 나 친구 응원 메시지 개 999+ 뉴욕 타임스퀘어 가상 광장 · 선물 전광판 내 합격 …';

// Loads the faces drawBoard names for the given words (Google Fonts serves Korean in unicode-range slices, so ask with the actual text).
// Resolves when they are ready; the cached art is redrawn with them.
export async function boardFontsReady(text = '') {
  if (typeof document === 'undefined' || !document.fonts) return;
  const t = FIXED_TEXT + text;
  await Promise.all(FONT_FACES.map(([fam, w, st]) => document.fonts.load(`${st === 'italic' ? 'italic ' : ''}${w} 40px "${fam}"`, t).catch(() => null)));
  FONT_GEN++; CACHE.clear();
}
export const loadBoardFonts = boardFontsReady;
