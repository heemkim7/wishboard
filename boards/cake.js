// 선물 전광판, direction E (레터링 케이크): the board is a lettering cake on a gingham tablecloth, the name piped in cream on its top,
// the way Korean friends order a "레터링 케이크" for a birthday. One round cake seen from a little above (a heart for love, two tiers for
// an anniversary, a mini cake in its kraft lunch box for "just because"), a scalloped piped border, candles on the back rim, cherries,
// a satin ribbon with a bow, a topper for the day (mortarboard, "파이팅" flag, crown, piped flowers), and a gift tag "From. 이름".
// Canvas 2D only (paths and fillText; no images, no DOM, no imports) and deterministic (the sprinkles are seeded from the name), so the
// same call can paint the plaza texture (1024 x 576), the film's frames and the 1200 x 630 link card. The art is laid out in a design
// space 576 high and as wide as the canvas's aspect asks (1024 for the board, ~1097 for the link card), the cake in the middle.
//   drawBoard(canvas, { occ, to, msg, from, n }, { share, brand })
// The words go on the cake's top: they shrink, then wrap (the name to two lines, the message to two or three), and only past that end
// with an ellipsis; they never cross the piped border, the candles or the topper.
// Fonts (all SIL OFL, Google Fonts): Jua (the name, labels), Gaegu Bold (the message), Nanum Pen Script (To. / by / From.).

export const NAME_FONT = '"Jua", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
export const MSG_FONT = '"Gaegu", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; // weight 700
export const PEN_FONT = '"Nanum Pen Script", "Gaegu", "Apple SD Gothic Neo", "Malgun Gothic", cursive';

const TAU = Math.PI * 2;
const CREAM = '#FFF7EE', CREAM_SH = '#EAD9C8', OL = '#a07a66', BROWN = '#5A3A2E';
const CLOTH = { pink: { bg: '#FFE4EA', gh: '#F7B9C6' }, sky: { bg: '#E3EEFF', gh: '#B9CFF7' } };
const PIPE = { pink: '#F4A3B6', mint: '#9FD8C4', butter: '#FFDC85', lav: '#C7B3E6' };
// the lettering: fill, the piped outline, the sheen on the top edges (all >= 4.5:1 on the cream)
const INK = { rose: { ink: '#C2185B', out: '#7a0d38', hi: '#f07ea8' }, choc: { ink: '#5A3A2E', out: '#33201a', hi: '#a87a64' } };

// Each day: the words, the cloth, the piping, the lettering, the satin ribbon, the cake's shape, candles (angles on the rim, 270 = the
// back), cherries (angles), the topper.
export const DAYS = Object.freeze({
  bday: { label: '생일 축하해요', hint: '태어나 줘서 고마워!', cloth: 'pink', pipe: 'pink', ink: 'rose', ribbon: '#E5607F', shape: 'round',
    candles: [212, 240, 270, 300, 328], candle: ['#F27A96', '#7CC8B0', '#F7B733', '#9C82CF', '#F27A96'], cherries: [160, 20, 90] },
  anniv: { label: '기념일 축하해요', hint: '함께라서 행복해', cloth: 'pink', pipe: 'lav', ink: 'choc', ribbon: '#9C7FD0', shape: 'tier',
    candles: [236, 304], candle: ['#B39DDB', '#F27A96'], cherries: [150, 30, 90] },
  love: { label: '많이 사랑해요', hint: '항상 고마워, 사랑해', cloth: 'pink', pipe: 'pink', ink: 'rose', ribbon: '#D7263D', shape: 'heart',
    candles: [], cherries: [158, 22], topper: 'hearts' },
  pass: { label: '합격 축하해요', hint: '고생 많았어, 정말 축하해!', cloth: 'sky', pipe: 'mint', ink: 'choc', ribbon: '#3F9C7E', shape: 'round',
    candles: [296, 326], candle: ['#7CC8B0', '#F7B733'], cherries: [160, 20, 90], topper: 'cap' },
  grad: { label: '졸업·승진 축하해요', hint: '새 출발을 응원해!', cloth: 'sky', pipe: 'butter', ink: 'choc', ribbon: '#3E5C9A', shape: 'round',
    candles: [296, 326], candle: ['#6F93C2', '#F7B733'], cherries: [160, 20], topper: 'cap' },
  cheer: { label: '언제나 응원해요', hint: '넌 할 수 있어!', cloth: 'sky', pipe: 'butter', ink: 'rose', ribbon: '#EF7A45', shape: 'round',
    candles: [214, 244, 274], candle: ['#F27A96', '#F7B733', '#6F93C2'], cherries: [160, 20], topper: 'flag' },
  just: { label: '그냥 생각나서', hint: '오늘도 좋은 하루 보내', cloth: 'sky', pipe: 'mint', ink: 'choc', ribbon: '#EC8FA6', shape: 'box',
    candles: [270], candle: ['#F27A96'], cherries: [162, 18] },
  thanks: { label: '정말 고마워요', hint: '늘 고마워요, 덕분이에요', cloth: 'pink', pipe: 'butter', ink: 'choc', ribbon: '#E5607F', shape: 'round',
    candles: [], cherries: [], topper: 'flowers' },
  me: { label: '오늘의 주인공', hint: '오늘의 나를 응원해요', cloth: 'sky', pipe: 'lav', ink: 'rose', ribbon: '#9C7FD0', shape: 'round',
    candles: [210, 234, 306, 330], candle: ['#F27A96', '#F7B733', '#7CC8B0', '#9C82CF'], cherries: [160, 20], topper: 'crown' },
});

const arr = (s) => Array.from(String(s ?? ''));
function seeded(seed) { let h = 2166136261 >>> 0; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function shade(hex, f) { // f < 0 darker, > 0 lighter
  const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f));
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}
function mix(a, b, t) { const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
function heartPath(c, x, y, s) { // top notch at (x, y + 0.28 s), point at (x, y + s)
  c.beginPath();
  c.moveTo(x, y + s * 0.28);
  c.bezierCurveTo(x - s * 0.04, y + s * 0.02, x - s * 0.52, y - s * 0.02, x - s * 0.52, y + s * 0.32);
  c.bezierCurveTo(x - s * 0.52, y + s * 0.6, x - s * 0.18, y + s * 0.76, x, y + s);
  c.bezierCurveTo(x + s * 0.18, y + s * 0.76, x + s * 0.52, y + s * 0.6, x + s * 0.52, y + s * 0.32);
  c.bezierCurveTo(x + s * 0.52, y - s * 0.02, x + s * 0.04, y + s * 0.02, x, y + s * 0.28);
  c.closePath();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Shapes. A cake layer is the outline of its top as a closed polygon (clockwise on screen), pushed down by its height H.
function ellipsePts(cx, cy, rx, ry, n = 96) { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return p; }
function boxPts(cx, cy, a, b, e = 5, n = 96) { // a rounded square seen from above (a superellipse)
  const p = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * TAU, co = Math.cos(t), si = Math.sin(t); p.push([cx + a * Math.sign(co) * Math.abs(co) ** (2 / e), cy + b * Math.sign(si) * Math.abs(si) ** (2 / e)]); }
  return p;
}
function heartPts(cx, top, half, depth, k = 22) { // a chubby heart seen from above: lobes at the back, the point toward the viewer
  // the right half in unit space (x 0..1, y 0 top of the lobes .. 1 the point) as cubic segments from the notch; the left half mirrors it
  const R = [[[0, 0.13], [0.05, 0.02], [0.26, -0.01], [0.52, 0]], [[0.52, 0], [0.82, 0.01], [1, 0.14], [1, 0.38]], [[1, 0.38], [1, 0.68], [0.56, 0.86], [0, 1]]];
  const bez = (a, b, c2, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c2 + t * t * t * d; };
  const right = [];
  for (const [a, b, c2, d] of R) for (let i = 0; i < k; i++) { const t = i / k; right.push([bez(a[0], b[0], c2[0], d[0], t), bez(a[1], b[1], c2[1], d[1], t)]); }
  const left = right.slice(1).reverse().map(([x, y]) => [-x, y]);
  return right.concat([[0, 1]], left).map(([x, y]) => [cx + x * half, top + y * depth]);
}
function bbox(pts) { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; }
function normals(pts) { // outward (the polygon runs clockwise on screen)
  const n = pts.length;
  return pts.map((_, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [ty / l, -tx / l]; });
}
function polyPath(p, pts, dx = 0, dy = 0) { p.moveTo(pts[0][0] + dx, pts[0][1] + dy); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0] + dx, pts[i][1] + dy); p.closePath(); }
// the runs of the outline that face the viewer (their side is seen), as open polylines
function frontRuns(pts, ns, lim = 0.02) {
  const n = pts.length, f = ns.map((v) => v[1] > lim);
  let s = f.findIndex((v, i) => v && !f[(i + n - 1) % n]);
  if (s < 0) return f[0] ? [pts.concat([pts[0]])] : [];
  const runs = []; let cur = null;
  for (let k = 0; k < n; k++) { const i = (s + k) % n; if (f[i]) { if (!cur) cur = []; cur.push(pts[i]); } else if (cur) { runs.push(cur); cur = null; } }
  if (cur) runs.push(cur);
  return runs;
}
function resample(pts, step, closed) { // points every `step` along the polyline
  const src = closed ? pts.concat([pts[0]]) : pts, out = [];
  let need = 0;
  for (let i = 0; i + 1 < src.length; i++) {
    const [ax, ay] = src[i], [bx, by] = src[i + 1], l = Math.hypot(bx - ax, by - ay);
    let t = need;
    while (t <= l) { out.push([ax + ((bx - ax) * t) / l, ay + ((by - ay) * t) / l]); t += step; }
    need = t - l;
  }
  return out;
}
function length(pts, closed) { let s = 0; const n = pts.length; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const a = pts[i], b = pts[(i + 1) % n]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; }
// the rim point in a direction from the centre (deg: 0 right, 90 toward the viewer, 270 the back)
function rimAt(pts, cx, cy, deg) {
  const want = (deg * Math.PI) / 180; let best = pts[0], bd = Infinity;
  for (const p of pts) { let d = Math.abs(Math.atan2(p[1] - cy, p[0] - cx) - want) % TAU; if (d > Math.PI) d = TAU - d; if (d < bd) { bd = d; best = p; } }
  return best;
}
// half the width inside the polygon at height y, around x = cx (0 when cx is outside there)
function halfAt(pts, cx, y) {
  const xs = [];
  for (let i = 0, n = pts.length; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); }
  xs.sort((p, q) => p - q);
  for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i] <= cx && cx <= xs[i + 1]) return Math.min(cx - xs[i], xs[i + 1] - cx);
  return 0;
}

// A layer: { pts (top outline), H, b (bbox), ns (normals), side (Path2D of the whole silhouette) }
function layer(pts, H) { // side: the whole silhouette, the top's outline at the back and the bottom's at the front
  const ns = normals(pts), side = new Path2D();
  polyPath(side, pts.map((p, i) => (ns[i][1] > 0.02 ? [p[0], p[1] + H] : p)));
  return { pts, H, b: bbox(pts), ns, side };
}
// the cake for a shape, centred on cx: the layers bottom first, the plate, the board's text surface is the last layer's top
function cakeFor(shape, cx) {
  if (shape === 'heart') {
    const pts = heartPts(cx, 108, 368, 312);
    return { layers: [layer(pts, 104)], plate: true };
  }
  if (shape === 'tier') return { layers: [layer(ellipsePts(cx, 306, 380, 154), 62), layer(ellipsePts(cx, 220, 316, 128), 58)], plate: true };
  if (shape === 'box') return { layers: [layer(ellipsePts(cx, 292, 330, 132), 66)], box: layer(boxPts(cx, 304, 372, 150), 52) };
  return { layers: [layer(ellipsePts(cx, 260, 352, 150), 112)], plate: true };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The tablecloth: gingham, a soft light behind the cake, a seeded scatter of sprinkles.
function cloth(c, P, D, cx) {
  const C = CLOTH[P.cloth], cell = 32, ox = ((cx % (2 * cell)) + 2 * cell) % (2 * cell);
  // one 64 x 64 tile (two bands each way, a thin lighter thread through each), repeated
  const tile = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(2 * cell, 2 * cell) : null, t = tile && tile.getContext('2d');
  const paint = (q, w, h, off) => { // the bands start at x = off
    q.fillStyle = C.bg; q.fillRect(0, 0, w, h);
    q.fillStyle = C.gh; q.globalAlpha = 0.5;
    q.beginPath(); for (let x = off - 2 * cell; x < w; x += 2 * cell) q.rect(x, 0, cell, h); q.fill();
    q.beginPath(); for (let y = 0; y < h; y += 2 * cell) q.rect(0, y, w, cell); q.fill();
    q.globalAlpha = 1; q.strokeStyle = 'rgba(255,255,255,0.22)'; q.lineWidth = 1; q.beginPath();
    for (let x = off - 2 * cell; x < w; x += cell) { q.moveTo(x + cell / 2, 0); q.lineTo(x + cell / 2, h); }
    for (let y = 0; y < h; y += cell) { q.moveTo(0, y + cell / 2); q.lineTo(w, y + cell / 2); }
    q.stroke();
  };
  if (t && typeof DOMMatrix !== 'undefined') {
    paint(t, 2 * cell, 2 * cell, 0);
    const pat = c.createPattern(tile, 'repeat'); pat.setTransform(new DOMMatrix([1, 0, 0, 1, ox, 0])); c.fillStyle = pat; c.fillRect(0, 0, D, 576);
  } else paint(c, D, 576, ox);
  const g = c.createRadialGradient(cx, 300, 60, cx, 300, D * 0.62);
  g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.55, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(120,70,70,0.10)');
  c.fillStyle = g; c.fillRect(0, 0, D, 576);
}
function sprinkles(c, rnd, D, avoid, cols) {
  const paths = cols.map(() => new Path2D());
  for (let i = 0; i < 90; i++) {
    const x = 14 + rnd() * (D - 28), y = 14 + rnd() * 548, a = rnd() * Math.PI, k = Math.floor(rnd() * cols.length), round = rnd() < 0.25;
    if (avoid.some((f) => f(x, y))) continue;
    const dx = Math.cos(a) * 6, dy = Math.sin(a) * 6;
    if (round) { paths[k].moveTo(x + 3.5, y); paths[k].arc(x, y, 3.5, 0, TAU); } else { paths[k].moveTo(x - dx, y - dy); paths[k].lineTo(x + dx, y + dy); }
  }
  c.lineCap = 'round'; c.lineWidth = 5;
  paths.forEach((p, k) => { c.strokeStyle = cols[k]; c.fillStyle = cols[k]; c.stroke(p); c.fill(p); });
}

// The plate under the cake: a soft shadow, then a scalloped paper doily.
function plate(c, L, P) {
  const b = L.b, cx = b.cx, cy = b.cy + L.H + 6, rx = (b.x1 - b.x0) / 2 + 30, ry = (b.y1 - b.y0) / 2 + 18;
  c.fillStyle = 'rgba(110,60,60,0.16)'; c.beginPath(); c.ellipse(cx + 8, cy + 14, rx + 16, ry + 12, 0, 0, TAU); c.fill();
  const lace = new Path2D(), n = 52;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, r = 11 + 4 * Math.max(0, Math.sin(a)); lace.moveTo(x + r, y); lace.arc(x, y, r, 0, TAU); }
  lace.moveTo(cx + rx, cy); lace.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  c.lineWidth = 3; c.strokeStyle = shade(CLOTH[P.cloth].gh, -0.12); c.stroke(lace);
  c.fillStyle = '#FFFFFF'; c.fill(lace);
  // the lace's holes, a ring of small dots
  c.fillStyle = CLOTH[P.cloth].bg; c.beginPath();
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, x = cx + Math.cos(a) * (rx - 4), y = cy + Math.sin(a) * (ry - 3), r = 2.6 + 1.2 * Math.max(0, Math.sin(a)); c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
  c.fill();
}

// The cake's side: outlined silhouette, shaded like a cylinder.
function sideFill(c, L, base) {
  const b = L.b, g = c.createLinearGradient(b.x0, 0, b.x1, 0);
  g.addColorStop(0, shade(base, -0.1)); g.addColorStop(0.16, shade(base, -0.02)); g.addColorStop(0.36, base);
  g.addColorStop(0.72, shade(base, -0.03)); g.addColorStop(1, shade(base, -0.12));
  c.fillStyle = g; c.fill(L.side); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = OL; c.stroke(L.side);
}
function topFill(c, L, base) {
  const b = L.b, g = c.createRadialGradient(b.cx - (b.x1 - b.x0) * 0.12, b.cy - (b.y1 - b.y0) * 0.2, 10, b.cx, b.cy, (b.x1 - b.x0) * 0.56);
  g.addColorStop(0, shade(base, 0.5)); g.addColorStop(0.7, base); g.addColorStop(1, shade(base, -0.04));
  const p = new Path2D(); polyPath(p, L.pts);
  c.fillStyle = g; c.fill(p); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(p);
  // a soft sheen on the smoothed cream, back left
  const rx = (b.x1 - b.x0) / 2, ry = (b.y1 - b.y0) / 2;
  c.beginPath(); c.ellipse(b.cx, b.cy, rx * 0.84, ry * 0.7, 0, Math.PI * 1.08, Math.PI * 1.32); c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,0.75)'; c.stroke();
  c.beginPath(); c.ellipse(b.cx, b.cy, rx * 0.84, ry * 0.7, 0, Math.PI * 1.36, Math.PI * 1.4); c.stroke();
}
function polyline(c, pts, dy = 0) { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y + dy)); }
// On the side: draped piped swags under the rim, the satin ribbon band, a row of shells along the bottom.
function sideDecor(c, L, P, o) {
  const runs = frontRuns(L.pts, L.ns), pipe = PIPE[P.pipe], dk = shade(pipe, -0.3);
  c.save(); c.clip(L.side);
  // a soft shadow under the top border
  c.lineCap = 'butt'; c.lineJoin = 'round';
  for (const r of runs) { polyline(c, r, 10); c.lineWidth = 16; c.strokeStyle = 'rgba(150,100,80,0.10)'; c.stroke(); }
  if (o.swags) {
    for (const r of runs) {
      const pts = resample(r, o.swags, false), d = 14;
      c.beginPath();
      for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; c.moveTo(ax, ay + d); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + d + 26, bx, by + d); }
      c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = dk; c.stroke(); c.lineWidth = 5.5; c.strokeStyle = pipe; c.stroke();
      c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.save(); c.translate(-0.5, -1.4); c.stroke(); c.restore();
      c.beginPath(); for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i]; c.moveTo(x + 6, y + d + 1); c.arc(x, y + d + 1, 6, 0, TAU); }
      c.fillStyle = pipe; c.fill(); c.lineWidth = 1.8; c.strokeStyle = dk; c.stroke();
    }
  }
  if (o.ribbon) {
    const d = L.H - o.ribbon, hw = 11;
    for (const r of runs) {
      const band = new Path2D(); r.forEach(([x, y], i) => band[i ? 'lineTo' : 'moveTo'](x, y + d - hw)); for (let i = r.length - 1; i >= 0; i--) band.lineTo(r[i][0], r[i][1] + d + hw); band.closePath();
      c.fillStyle = P.ribbon; c.fill(band); c.lineWidth = 2.5; c.strokeStyle = shade(P.ribbon, -0.35); c.stroke(band);
      polyline(c, r, d - hw + 4); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.4)'; c.stroke();
    }
  }
  c.restore();
  if (o.shells) {
    for (const r of runs) {
      const pts = resample(r, 19, false);
      c.beginPath(); for (const [x, y] of pts) { c.moveTo(x + 11, y + L.H - 2); c.ellipse(x, y + L.H - 2, 11, 9, 0, 0, TAU); }
      c.fillStyle = pipe; c.fill(); c.lineWidth = 2; c.strokeStyle = dk; c.stroke();
      c.beginPath(); for (const [x, y] of pts) { c.moveTo(x - 6, y + L.H - 5); c.arc(x - 1, y + L.H - 3, 5, Math.PI * 1.05, Math.PI * 1.6); }
      c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.75)'; c.stroke();
    }
  }
}
// The scalloped border piped along the top's rim: joined round blobs, the far ones smaller.
function rimRadius(L, k) { const b = L.b; return (y) => k * (15 + 6 * ((y - b.y0) / (b.y1 - b.y0 || 1))); }
function border(c, L, P, k = 1) {
  const pipe = PIPE[P.pipe], dk = shade(pipe, -0.3), ns = L.ns;
  const inner = L.pts.map((p, i) => [p[0] - ns[i][0] * 5, p[1] - ns[i][1] * 5]);
  const per = length(inner, true), n = Math.max(24, Math.round(per / (36 * k)));
  const pts = resample(inner, per / n, true).slice(0, n);
  const rOf = rimRadius(L, k);
  // one outline under all, the cream over it (so the blobs join), then each blob's swirl and sheen
  const blobs = new Path2D(), swirl = new Path2D(), sheen = new Path2D();
  for (const [x, y] of pts) {
    const r = rOf(y);
    blobs.moveTo(x + r, y); blobs.ellipse(x, y, r, r * 0.8, 0, 0, TAU);
    swirl.moveTo(x + r * 0.05 + Math.cos(Math.PI * 0.15) * r * 0.5, y + Math.sin(Math.PI * 0.15) * r * 0.38); swirl.ellipse(x + r * 0.05, y, r * 0.5, r * 0.38, 0, Math.PI * 0.15, Math.PI * 1.25);
    sheen.moveTo(x - r * 0.08 + Math.cos(Math.PI * 1.1) * r * 0.62, y - r * 0.1 + Math.sin(Math.PI * 1.1) * r * 0.48); sheen.ellipse(x - r * 0.08, y - r * 0.1, r * 0.62, r * 0.48, 0, Math.PI * 1.1, Math.PI * 1.62);
  }
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.lineWidth = 4.4; c.strokeStyle = dk; c.stroke(blobs);
  c.fillStyle = pipe; c.fill(blobs);
  c.lineWidth = 1.8; c.strokeStyle = shade(pipe, -0.2); c.stroke(swirl);
  c.lineWidth = 2.4; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.stroke(sheen);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Things on the cake.
function candle(c, x, y, s, col) {
  const w = 14 * s, h = 56 * s, x0 = x - w / 2, y0 = y - h;
  c.beginPath(); c.roundRect(x0, y0, w, h, 3 * s); c.fillStyle = '#FFFFFF'; c.fill();
  c.save(); c.clip();
  c.beginPath();
  for (let k = -2; k < 7; k++) { const yy = y0 + k * 13 * s; c.moveTo(x0 - 2, yy + 9 * s); c.lineTo(x0 + w + 2, yy); c.lineTo(x0 + w + 2, yy + 6 * s); c.lineTo(x0 - 2, yy + 15 * s); c.closePath(); }
  c.fillStyle = col; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x0 + 2 * s, y0, 3 * s, h);
  c.restore();
  c.beginPath(); c.roundRect(x0, y0, w, h, 3 * s); c.lineWidth = 2; c.strokeStyle = shade(col, -0.45); c.stroke();
  c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + 1, y0 - 4 * s, x, y0 - 8 * s); c.lineWidth = 2.2; c.strokeStyle = BROWN; c.stroke();
  const fy = y0 - 18 * s;
  let g = c.createRadialGradient(x, fy, 2, x, fy, 36 * s);
  g.addColorStop(0, 'rgba(255,220,130,0.6)'); g.addColorStop(1, 'rgba(255,220,130,0)');
  c.fillStyle = g; circ(c, x, fy, 36 * s); c.fill();
  c.beginPath(); c.moveTo(x, fy - 17 * s); c.bezierCurveTo(x + 9 * s, fy - 4 * s, x + 9 * s, fy + 10 * s, x, fy + 10 * s); c.bezierCurveTo(x - 9 * s, fy + 10 * s, x - 9 * s, fy - 4 * s, x, fy - 17 * s);
  g = c.createRadialGradient(x, fy + 4 * s, 1, x, fy + 1 * s, 15 * s);
  g.addColorStop(0, '#FFFFF2'); g.addColorStop(0.4, '#FFE066'); g.addColorStop(1, '#FF8F3A');
  c.fillStyle = g; c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(230,110,40,0.7)'; c.stroke();
}
// a candle's holder: a small piped rosette where it goes in
function rosette(c, x, y, r, col) {
  c.beginPath(); c.ellipse(x, y, r, r * 0.72, 0, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = 2; c.strokeStyle = shade(col, -0.3); c.stroke();
  c.beginPath(); c.ellipse(x, y - 1, r * 0.5, r * 0.34, 0, Math.PI * 1.05, Math.PI * 1.85); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.stroke();
}
function cherry(c, x, y, r, lean = 1) {
  c.beginPath(); c.moveTo(x, y - r * 0.75); c.quadraticCurveTo(x + lean * r * 0.2, y - r * 1.8, x + lean * r * 0.95, y - r * 2.3);
  c.lineCap = 'round'; c.lineWidth = r * 0.36; c.strokeStyle = '#3f5a24'; c.stroke(); c.lineWidth = r * 0.2; c.strokeStyle = '#6f8f3a'; c.stroke();
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  g.addColorStop(0, '#FF6F80'); g.addColorStop(0.45, '#D7263D'); g.addColorStop(1, '#8E1224');
  c.beginPath(); c.moveTo(x, y - r * 0.72);
  c.bezierCurveTo(x + r * 0.6, y - r * 1.15, x + r * 1.1, y - r * 0.45, x + r, y + r * 0.1);
  c.bezierCurveTo(x + r * 0.9, y + r * 0.85, x + r * 0.35, y + r, x, y + r);
  c.bezierCurveTo(x - r * 0.35, y + r, x - r * 0.9, y + r * 0.85, x - r, y + r * 0.1);
  c.bezierCurveTo(x - r * 1.1, y - r * 0.45, x - r * 0.6, y - r * 1.15, x, y - r * 0.72);
  c.fillStyle = g; c.fill(); c.lineWidth = 2; c.strokeStyle = '#6e0d1c'; c.stroke();
  c.beginPath(); c.ellipse(x - r * 0.42, y - r * 0.28, r * 0.22, r * 0.14, -0.7, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fill();
}
function stick(c, x0, y0, x1, y1) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineCap = 'round';
  c.lineWidth = 6.5; c.strokeStyle = '#a5845c'; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#ecd6ad'; c.stroke();
}
function gradCap(c, x, y, s) { // a mortarboard on a pick, its base at (x, y)
  stick(c, x, y, x, y - 64 * s);
  const by = y - 96 * s;
  // the skull under the board
  c.beginPath(); c.moveTo(x - 30 * s, by + 2 * s); c.lineTo(x - 27 * s, by + 26 * s); c.quadraticCurveTo(x, by + 36 * s, x + 27 * s, by + 26 * s); c.lineTo(x + 30 * s, by + 2 * s); c.closePath();
  c.fillStyle = '#2E3A59'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#141b2e'; c.stroke();
  // the board
  c.beginPath(); c.moveTo(x - 58 * s, by); c.lineTo(x + 2 * s, by - 20 * s); c.lineTo(x + 58 * s, by - 2 * s); c.lineTo(x - 2 * s, by + 18 * s); c.closePath();
  c.fillStyle = '#3a4a72'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#141b2e'; c.stroke();
  c.beginPath(); c.moveTo(x - 44 * s, by - 2 * s); c.lineTo(x + 2 * s, by - 16 * s); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.3)'; c.stroke();
  // the tassel
  c.beginPath(); c.moveTo(x, by - 1 * s); c.quadraticCurveTo(x + 30 * s, by + 2 * s, x + 40 * s, by + 8 * s); c.lineTo(x + 40 * s, by + 32 * s);
  c.lineWidth = 3; c.strokeStyle = '#F2B33D'; c.stroke();
  c.beginPath(); c.moveTo(x + 35 * s, by + 30 * s); c.lineTo(x + 45 * s, by + 30 * s); c.lineTo(x + 47 * s, by + 46 * s); c.lineTo(x + 33 * s, by + 46 * s); c.closePath();
  c.fillStyle = '#FFC94D'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#a8761b'; c.stroke();
  circ(c, x, by - 1 * s, 4 * s); c.fillStyle = '#FFC94D'; c.fill();
}
function flagPick(c, x, y, s, col) { // a "파이팅" flag on a pick, its base at (x, y), the flag waving to the right
  stick(c, x, y, x, y - 128 * s);
  const t = y - 124 * s, w = 132 * s, h = 50 * s, x0 = x + w;
  c.beginPath(); c.moveTo(x, t); c.bezierCurveTo(x + w * 0.35, t - 10 * s, x + w * 0.65, t + 10 * s, x0, t); c.lineTo(x0 - 14 * s, t + h / 2);
  c.lineTo(x0, t + h); c.bezierCurveTo(x + w * 0.65, t + h + 10 * s, x + w * 0.35, t + h - 10 * s, x, t + h); c.closePath();
  c.fillStyle = col; c.fill(); c.lineJoin = 'round'; c.lineWidth = 2.5; c.strokeStyle = shade(col, -0.4); c.stroke();
  c.font = `${Math.round(28 * s)}px ${NAME_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#FFFFFF';
  c.fillText('파이팅', x + w * 0.47, t + h / 2 + 1);
  circ(c, x, y - 130 * s, 5 * s); c.fillStyle = '#FFC94D'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#a8761b'; c.stroke();
}
function crownPick(c, x, y, s) {
  stick(c, x - 16 * s, y, x - 16 * s, y - 34 * s); stick(c, x + 16 * s, y, x + 16 * s, y - 34 * s);
  const b = y - 30 * s, w = 56 * s, h = 58 * s;
  c.beginPath(); c.moveTo(x - w, b); c.lineTo(x - w - 6 * s, b - h); c.lineTo(x - w * 0.5, b - h * 0.5); c.lineTo(x, b - h - 12 * s); c.lineTo(x + w * 0.5, b - h * 0.5); c.lineTo(x + w + 6 * s, b - h); c.lineTo(x + w, b); c.closePath();
  const g = c.createLinearGradient(0, b - h, 0, b); g.addColorStop(0, '#FFE38A'); g.addColorStop(1, '#F2B33D');
  c.fillStyle = g; c.fill(); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#a8761b'; c.stroke();
  c.beginPath(); c.roundRect(x - w - 2 * s, b - 14 * s, 2 * w + 4 * s, 16 * s, 5 * s); c.fillStyle = '#F2B33D'; c.fill(); c.stroke();
  [[x - w - 6 * s, b - h, '#F27A96'], [x, b - h - 12 * s, '#7CC8B0'], [x + w + 6 * s, b - h, '#F27A96']].forEach(([px, py, col]) => { circ(c, px, py, 7 * s); c.fillStyle = col; c.fill(); c.lineWidth = 2; c.strokeStyle = '#a8761b'; c.stroke(); });
  [[-28, '#9C82CF'], [0, '#D7263D'], [28, '#7CC8B0']].forEach(([dx, col]) => { circ(c, x + dx * s, b - 6 * s, 4.5 * s); c.fillStyle = col; c.fill(); });
}
function heartPick(c, x, y, s, col, lean) {
  const tx = x + lean * 18 * s, ty = y - 96 * s;
  stick(c, x, y, tx, ty + 30 * s);
  heartPath(c, tx, ty - 22 * s, 64 * s); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = shade(col, -0.45); c.stroke();
  c.beginPath(); c.ellipse(tx - 16 * s, ty - 8 * s, 7 * s, 4 * s, -0.7, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill();
}
function flower(c, x, y, r, col) { // a piped five-petal flower
  const dk = shade(col, -0.28);
  c.beginPath();
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5, px = x + Math.cos(a) * r * 0.55, py = y + Math.sin(a) * r * 0.45; c.moveTo(px + r * 0.5, py); c.ellipse(px, py, r * 0.5, r * 0.42, 0, 0, TAU); }
  c.lineWidth = 2; c.strokeStyle = dk; c.stroke(); c.fillStyle = col; c.fill();
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5, px = x + Math.cos(a) * r * 0.62, py = y + Math.sin(a) * r * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(px, py); c.lineWidth = 1.4; c.strokeStyle = dk; c.stroke(); }
  circ(c, x, y, r * 0.24); c.fillStyle = '#FFD45C'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#c99a2a'; c.stroke();
}
function leaf(c, x, y, r, a) {
  const ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r * 0.7, nx = -Math.sin(a) * r * 0.36, ny = Math.cos(a) * r * 0.26;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + nx, (y + ey) / 2 + ny, ex, ey); c.quadraticCurveTo((x + ex) / 2 - nx, (y + ey) / 2 - ny, x, y);
  c.fillStyle = '#8CCB9B'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = '#4f8f62'; c.stroke();
}
function bouquet(c, x, y, s, cols) {
  leaf(c, x - 18 * s, y + 4 * s, 34 * s, Math.PI * 0.95); leaf(c, x + 18 * s, y + 4 * s, 34 * s, Math.PI * 0.05); leaf(c, x + 4 * s, y + 10 * s, 28 * s, Math.PI * 0.45);
  flower(c, x - 24 * s, y - 2 * s, 30 * s, cols[0]); flower(c, x + 24 * s, y + 2 * s, 30 * s, cols[1]); flower(c, x, y - 16 * s, 34 * s, cols[2]);
}
function bow(c, x, y, s, col) {
  const dk = shade(col, -0.35), lt = shade(col, 0.25);
  c.lineJoin = 'round';
  // tails
  for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(x + k * 4 * s, y + 4 * s); c.lineTo(x + k * 30 * s, y + 50 * s); c.lineTo(x + k * 19 * s, y + 44 * s); c.lineTo(x + k * 14 * s, y + 56 * s); c.lineTo(x - k * 8 * s, y + 8 * s); c.closePath();
    c.fillStyle = shade(col, -0.08); c.fill(); c.lineWidth = 2.5; c.strokeStyle = dk; c.stroke();
  }
  // loops
  for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + k * 20 * s, y - 36 * s, x + k * 64 * s, y - 34 * s, x + k * 60 * s, y - 4 * s);
    c.bezierCurveTo(x + k * 58 * s, y + 22 * s, x + k * 24 * s, y + 20 * s, x, y); c.fillStyle = col; c.fill(); c.lineWidth = 2.5; c.strokeStyle = dk; c.stroke();
    c.beginPath(); c.moveTo(x + k * 6 * s, y - 2 * s); c.bezierCurveTo(x + k * 22 * s, y - 20 * s, x + k * 44 * s, y - 18 * s, x + k * 46 * s, y - 4 * s);
    c.bezierCurveTo(x + k * 34 * s, y + 2 * s, x + k * 18 * s, y + 4 * s, x + k * 6 * s, y - 2 * s); c.fillStyle = dk; c.globalAlpha = 0.45; c.fill(); c.globalAlpha = 1;
    c.beginPath(); c.moveTo(x + k * 18 * s, y - 20 * s); c.quadraticCurveTo(x + k * 40 * s, y - 30 * s, x + k * 54 * s, y - 14 * s); c.lineWidth = 3 * s; c.strokeStyle = lt; c.stroke();
  }
  c.beginPath(); c.roundRect(x - 11 * s, y - 13 * s, 22 * s, 26 * s, 8 * s); c.fillStyle = col; c.fill(); c.lineWidth = 2.5; c.strokeStyle = dk; c.stroke();
  c.beginPath(); c.moveTo(x - 5 * s, y - 8 * s); c.lineTo(x - 5 * s, y + 6 * s); c.lineWidth = 2.5 * s; c.strokeStyle = lt; c.stroke();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Words. Widths come from per-character advances measured once per draw at 100 px and scaled (Korean has no kerning to speak of); a
// text's breaks are found on prefix sums, so trying many sizes stays cheap.
function measurer(c) {
  const m = new Map(); let cur = ''; // setting c.font parses CSS each time, so only when the family changes
  const adv = (fam, ch) => {
    let f = m.get(fam); if (!f) m.set(fam, (f = new Map()));
    let v = f.get(ch);
    if (v === undefined) { if (cur !== fam) { c.font = `${fam === MSG_FONT ? '700 ' : ''}100px ${fam}`; cur = fam; } v = c.measureText(ch).width; f.set(ch, v); }
    return v;
  };
  const W = (fam, text, size) => { let s = 0; for (const ch of arr(text)) s += adv(fam, ch); return (s * size) / 100; };
  // a text as chars and prefix widths at 100 px
  W.prep = (fam, text) => { const a = arr(text), P = [0]; for (const ch of a) P.push(P[P.length - 1] + adv(fam, ch)); return { a, P }; };
  return W;
}
// Greedy lines no wider than maxW (in 100 px units), broken at a space when the line has one; [start, end) pairs, spaces trimmed.
function breaks({ a, P }, maxW) {
  const n = a.length, out = []; let s = 0;
  while (s < n) {
    while (s < n && a[s] === ' ') s++;
    if (s >= n) break;
    let j = s + 1; while (j < n && P[j + 1] - P[s] <= maxW) j++;
    if (j >= n) { out.push([s, n]); break; }
    let sp = -1; for (let i = j; i > s; i--) if (a[i] === ' ') { sp = i; break; }
    if (sp > s) { out.push([s, sp]); s = sp + 1; } else { out.push([s, j]); s = j; }
  }
  return out.map(([i, j]) => { while (j > i && a[j - 1] === ' ') j--; return [i, j]; });
}
const seg = (T, [i, j]) => T.a.slice(i, j).join('');
const segW = (T, [i, j]) => T.P[j] - T.P[i];
// two lines broken at the space that makes the longer line shortest (after , ! ? . a little shorter); at a character when there is no space
function balanced(T) {
  const { a } = T, n = a.length; let best = null, bw = Infinity;
  const spaces = a.some((ch, i) => ch === ' ' && i > 0 && i < n - 1);
  for (let i = 1; i < n; i++) {
    if (spaces && a[i] !== ' ') continue;
    const L = [0, i], R = [spaces ? i + 1 : i, n];
    const m = Math.max(segW(T, L), segW(T, R)) * (/[,!?.~]$/.test(a[i - 1]) ? 0.92 : 1);
    if (m < bw) { bw = m; best = [L, R]; }
  }
  return best && best.map((s) => seg(T, s).trim());
}
function even(T, n) { // n lines of about the same width, or null
  const total = T.P[T.a.length];
  for (let f = 1 / n; f < 2 / n + 0.05; f += 0.02) { const l = breaks(T, total * f); if (l.length <= n) return l.length === n ? l.map((s) => seg(T, s)) : null; }
  return null;
}
function splitName(name, w) {
  const a = arr(name); let best = [name, ''], bw = Infinity;
  for (let i = 1; i < a.length; i++) {
    const l = a.slice(0, i).join('').trim(), r = a.slice(i).join('').trim();
    if (!l || !r) continue;
    let m = Math.max(w(l) + 60, w(r));
    if (a[i - 1] === ' ' || a[i] === ' ') m *= 0.7; else if (/[A-Za-z0-9]/.test(a[i - 1]) && /[A-Za-z0-9]/.test(a[i])) m *= 1.6;
    if (m < bw) { bw = m; best = [l, r]; }
  }
  return best;
}
// Lays the name and the message out on the cake's top: area { pts (the inner polygon), cx, top, bot, block: [[x0, y0, x1, y1]] }.
// Tries the name big and the message whole first, then lets both shrink, the message wrap, the name go to two lines.
function planWords(c, area, name, pre, msg) {
  const W = measurer(c), hc = new Map();
  const half = (y) => { const k = Math.round(y); let v = hc.get(k); if (v === undefined) { v = halfAt(area.pts, area.cx, k); hc.set(k, v); } return v; };
  const room = (y0, y1, w) => {
    for (let i = 0; i <= 4; i++) if (2 * half(y0 + ((y1 - y0) * i) / 4) < w) return false;
    const x0 = area.cx - w / 2, x1 = area.cx + w / 2;
    return !area.block.some(([bx0, by0, bx1, by1]) => bx0 < x1 && x0 < bx1 && by0 < y1 && y0 < by1);
  };
  const preW = (ns) => W(PEN_FONT, pre, Math.round(ns * 0.5)) + ns * 0.1;
  const names = [];
  for (let s = 128; s >= 84; s -= 4) names.push({ ns: s, lines: [name] });
  if (arr(name).length > 1) { const sp = splitName(name, (t) => W(NAME_FONT, t, 100)); for (let s = 100; s >= 44; s -= 4) names.push({ ns: s, lines: sp }); }
  else for (let s = 80; s >= 44; s -= 4) names.push({ ns: s, lines: [name] });
  const T = W.prep(MSG_FONT, msg), one = [msg], two = balanced(T), tri = even(T, 3), four = even(T, 4), msgs = [];
  for (let s = 46; s >= 24; s -= 2) {
    msgs.push({ ms: s, lines: one }); if (two) msgs.push({ ms: s, lines: two });
    if (tri && s <= 38) msgs.push({ ms: s, lines: tri }); if (four && s <= 30) msgs.push({ ms: s, lines: four });
  }
  const tryIt = (N, M, shift) => {
    const nLH = N.ns * 0.98, mLH = M.ms * 1.16, gap = M.lines.length ? Math.max(8, N.ns * 0.1) : 0;
    const total = N.lines.length * nLH + gap + M.lines.length * mLH;
    if (total > area.bot - area.top) return null;
    let y = area.top + (area.bot - area.top - total) / 2 + shift;
    if (y < area.top || y + total > area.bot) return null;
    const rows = [];
    for (let i = 0; i < N.lines.length; i++) {
      const yc = y + nLH / 2, pw = i === 0 ? preW(N.ns) : 0, w = pw + W(NAME_FONT, N.lines[i], N.ns) * 1.02 + 12, a = N.ns * 0.43 + 5;
      if (!room(yc - a, yc + a, w)) return null;
      rows.push({ kind: 'name', text: N.lines[i], size: N.ns, y: yc, w, pw }); y += nLH;
    }
    y += gap;
    for (const l of M.lines) {
      const yc = y + mLH / 2, w = W(MSG_FONT, l, M.ms) * 1.02 + 8, a = M.ms * 0.46 + 3;
      if (!room(yc - a, yc + a, w)) return null;
      rows.push({ kind: 'msg', text: l, size: M.ms, y: yc, w }); y += mLH;
    }
    return rows;
  };
  // passes: [the smallest name, the smallest message]
  for (const [nf, mf] of [[104, 36], [96, 32], [84, 30], [0, 24]]) {
    // for each message size the biggest name that fits with it; the pair with the most name + 2 x message wins (ties: the bigger name)
    const ms = msgs.filter((m) => m.ms >= mf).sort((p, q) => q.ms - p.ms || p.lines.length - q.lines.length), top = names[0].ns;
    let best = null, bs = -1;
    for (const M of ms) {
      if (top + 2 * M.ms < bs) break;
      find: for (const N of names) {
        if (N.ns < nf || N.ns + 2 * M.ms < bs) break;
        for (const sh of [0, -14, 14, -28]) { const r = tryIt(N, M, sh); if (r) { const s = N.ns + 2 * M.ms + N.ns * 0.01; if (s > bs) { bs = s; best = r; } break find; } }
      }
    }
    if (best) return best;
  }
  // past everything: the smallest name at the top of the area, and under it as many lines of the message as the narrowest part of the
  // space left can hold, the last one ending with an ellipsis
  const N = names[names.length - 1], s = 24, mLH = s * 1.16, nLH = N.ns * 0.98, gap = 8;
  const nameW = (l, i) => (i ? 0 : preW(N.ns)) + W(NAME_FONT, l, N.ns) * 1.02 + 12, a = N.ns * 0.43 + 5;
  let top = area.top; // the first height where the name clears the candles and the topper
  while (top < area.bot - 60 && !N.lines.every((l, i) => room(top + i * nLH + nLH / 2 - a, top + i * nLH + nLH / 2 + a, nameW(l, i)))) top += 4;
  const y0 = top + N.lines.length * nLH + gap, k = Math.max(0, Math.min(5, Math.floor((area.bot - y0) / mLH)));
  const rows = [];
  let y = top;
  N.lines.forEach((l, i) => { rows.push({ kind: 'name', text: l, size: N.ns, y: y + nLH / 2, w: nameW(l, i), pw: i ? 0 : preW(N.ns) }); y += nLH; });
  y += gap;
  // each line as wide as its own height allows, broken at a space when it can be; the last one cut with an ellipsis
  const dots = W(MSG_FONT, '…', 100), n = T.a.length;
  let s0 = 0;
  for (let i = 0; i < k && s0 < n; i++) {
    while (s0 < n && T.a[s0] === ' ') s0++;
    let w = Infinity; for (let yy = y + 2; yy <= y + mLH - 2; yy += 3) w = Math.min(w, 2 * half(yy));
    for (const [bx0, by0, bx1, by1] of area.block) if (by0 < y + mLH && y < by1) w = Math.min(w, 2 * (bx0 > area.cx ? bx0 - area.cx : bx1 < area.cx ? area.cx - bx1 : 0));
    const max = ((w - 12) * 100) / s, last = i === k - 1;
    let j = s0; while (j < n && T.P[j + 1] - T.P[s0] <= max) j++;
    if (j >= n) { const l = seg(T, [s0, n]).trim(); rows.push({ kind: 'msg', text: l, size: s, y: y + mLH / 2, w: W(MSG_FONT, l, s) * 1.02 + 8 }); break; }
    let e = j;
    if (last) { while (e > s0 && T.P[e] - T.P[s0] + dots > max) e--; }
    else { for (let q = j; q > s0; q--) if (T.a[q] === ' ') { e = q; break; } }
    if (e <= s0) break;
    const l = seg(T, [s0, e]).trimEnd() + (last ? '…' : '');
    rows.push({ kind: 'msg', text: l, size: s, y: y + mLH / 2, w: W(MSG_FONT, l, s) * 1.02 + 8 });
    y += mLH; s0 = e;
  }
  return rows;
}
// piped lettering: a soft shadow on the cream, the dark outline, a sheen on the top edges, the fill
function piped(c, text, x, y, font, K, lw) {
  c.font = font; c.lineJoin = 'round'; c.lineCap = 'round';
  c.lineWidth = lw; c.strokeStyle = 'rgba(150,100,80,0.22)'; c.strokeText(text, x + lw * 0.15, y + lw * 0.4);
  c.strokeStyle = K.out; c.strokeText(text, x, y);
  c.fillStyle = K.hi; c.fillText(text, x, y - Math.max(1.4, lw * 0.22));
  c.fillStyle = K.ink; c.fillText(text, x, y + lw * 0.05);
}
function drawWords(c, rows, cx, pre, K) {
  c.textAlign = 'left'; c.textBaseline = 'middle';
  for (const r of rows) {
    let x = cx - r.w / 2 + (r.kind === 'name' ? 6 : 4);
    if (r.kind === 'name') {
      if (r.pw) { const ps = Math.round(r.size * 0.5); piped(c, pre, x, r.y + r.size * 0.13, `${ps}px ${PEN_FONT}`, K, Math.max(4, ps * 0.12)); x += r.pw; }
      piped(c, r.text, x, r.y + r.size * 0.03, `${r.size}px ${NAME_FONT}`, K, Math.max(5, r.size * 0.08));
    } else piped(c, r.text, x, r.y + r.size * 0.04, `700 ${r.size}px ${MSG_FONT}`, K, Math.max(3, r.size * 0.12));
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Around the cake: the day's label on a ribbon banner (top left), the gift tag (bottom right), the mark and the count (bottom left).
function banner(c, P, x, y) {
  const s = 26; c.font = `${s}px ${NAME_FONT}`;
  const tw = c.measureText(P.label).width, w = tw + 48, h = 46, col = P.ribbon, dk = shade(col, -0.35);
  c.lineJoin = 'round';
  for (const [ex, k] of [[x, -1], [x + w, 1]]) { // the swallowtail ends behind
    c.beginPath(); c.moveTo(ex - k * 6, y + 10); c.lineTo(ex + k * 26, y + 10); c.lineTo(ex + k * 16, y + h / 2 + 10); c.lineTo(ex + k * 26, y + h + 10); c.lineTo(ex - k * 6, y + h + 10); c.closePath();
    c.fillStyle = shade(col, -0.15); c.fill(); c.lineWidth = 2.5; c.strokeStyle = dk; c.stroke();
  }
  c.beginPath(); c.roundRect(x, y, w, h, 6); c.fillStyle = col; c.fill(); c.lineWidth = 2.5; c.strokeStyle = dk; c.stroke();
  c.beginPath(); c.setLineDash([5, 5]); c.roundRect(x + 5, y + 5, w - 10, h - 10, 4); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.stroke(); c.setLineDash([]);
  c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(P.label, x + w / 2, y + h / 2 + 1);
}
function tagShape(c, x, y, w, h) { // pointed left end, the hole there
  c.beginPath(); c.moveTo(x + 22, y); c.lineTo(x + w - 8, y); c.quadraticCurveTo(x + w, y, x + w, y + 8); c.lineTo(x + w, y + h - 8); c.quadraticCurveTo(x + w, y + h, x + w - 8, y + h);
  c.lineTo(x + 22, y + h); c.lineTo(x, y + h / 2); c.closePath();
}
function giftTag(c, P, from, x1, yc, only) { // right edge at x1, centred on yc; returns the hole (only: draws nothing)
  const s = 40, w0 = 250; let fs = s;
  const t = 'From. ' + from;
  for (; fs > 24; fs -= 2) { c.font = `${fs}px ${PEN_FONT}`; if (c.measureText(t).width <= w0 - 64) break; }
  c.font = `${fs}px ${PEN_FONT}`;
  const w = Math.min(w0, c.measureText(t).width + 66), h = 62, x = x1 - w, y = yc - h / 2;
  if (only) return [x + 16, yc + (w / 2 - 16) * 0.05];
  c.save(); c.translate(x + w / 2, yc); c.rotate(-0.05); c.translate(-(x + w / 2), -yc);
  tagShape(c, x + 3, y + 5, w, h); c.fillStyle = 'rgba(110,60,60,0.16)'; c.fill();
  tagShape(c, x, y, w, h); c.fillStyle = '#FFFDF8'; c.fill(); c.lineJoin = 'round'; c.lineWidth = 2.5; c.strokeStyle = shade(P.ribbon, -0.3); c.stroke();
  c.beginPath(); c.setLineDash([4, 4]); c.moveTo(x + 26, y + 6); c.lineTo(x + w - 7, y + 6); c.moveTo(x + 26, y + h - 6); c.lineTo(x + w - 7, y + h - 6); c.lineWidth = 1.5; c.strokeStyle = PIPE[P.pipe]; c.stroke(); c.setLineDash([]);
  circ(c, x + 16, yc, 5); c.fillStyle = CLOTH[P.cloth].gh; c.fill(); c.lineWidth = 2; c.strokeStyle = shade(P.ribbon, -0.3); c.stroke();
  c.fillStyle = BROWN; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, x + 30, yc + 2);
  c.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The day's scene in design units: the cake, where the candles and the topper stand (they block the words) and how to paint them.
function scene(occ, D) {
  const P = DAYS[occ], cx = D / 2, pipe = PIPE[P.pipe], cake = cakeFor(P.shape, cx), T = cake.layers[cake.layers.length - 1], tb = T.b;
  const tcx = tb.cx, tcy = P.shape === 'heart' ? tb.y0 + (tb.y1 - tb.y0) * 0.42 : tb.cy, kB = cake.box ? 0.85 : 1;
  const at = (d, f) => { const [x, y] = rimAt(T.pts, tcx, tcy, d); return [tcx + (x - tcx) * f, tcy + (y - tcy) * f]; };
  const block = [], things = [];
  if (cake.layers.length === 1) for (const d of P.cherries) {
    const [x, y] = rimAt(T.pts, tcx, tb.cy, d), r = d === 90 ? 18 : 17, lean = d > 90 && d < 270 ? -1 : 1;
    block.push([x - r - 4 + Math.min(0, lean * 20), y - 14 - r * 2.4, x + r + 4 + Math.max(0, lean * 20), y]);
    things.push((c) => cherry(c, x, y - 14, r, lean));
  }
  P.candles.forEach((d, i) => { const [x, y] = at(d, 0.8); block.push([x - 16, y - 70, x + 16, y + 10]); things.push((c) => { rosette(c, x, y + 2, 12, pipe); candle(c, x, y, 1, P.candle[i % P.candle.length]); }); });
  if (P.topper === 'cap') { const [x, y] = at(236, 0.74); block.push([x - 64, y - 130, x + 64, y + 10]); things.push((c) => { rosette(c, x, y + 2, 13, pipe); gradCap(c, x, y, 1.1); }); }
  if (P.topper === 'flag') { const [x, y] = at(306, 0.76); block.push([x - 10, y - 140, x + 140, y + 10]); things.push((c) => { rosette(c, x, y + 2, 13, pipe); flagPick(c, x, y, 1, P.ribbon); }); }
  if (P.topper === 'crown') { const [x, y] = at(270, 0.78); block.push([x - 70, y - 110, x + 70, y + 8]); things.push((c) => { rosette(c, x - 16, y + 2, 10, pipe); rosette(c, x + 16, y + 2, 10, pipe); crownPick(c, x, y, 1); }); }
  if (P.topper === 'hearts') {
    for (const [d, col, lean] of [[218, '#F27A96', -1], [322, '#D7263D', 1]]) { const [x, y] = at(d, 0.8); block.push([x - 50 + lean * 18, y - 150, x + 50 + lean * 18, y + 8]); things.push((c) => { rosette(c, x, y + 2, 12, pipe); heartPick(c, x, y, 1, col, lean); }); }
  }
  if (P.topper === 'flowers') {
    const cols = ['#F4A3B6', '#C7B3E6', '#FFFFFF'];
    for (const [d, s] of [[214, 1], [326, 0.9], [180, 0.8], [0, 0.8]]) { const [x, y] = at(d, 0.97); block.push([x - 60 * s, y - 50 * s, x + 60 * s, y + 40 * s]); things.push((c) => bouquet(c, x, y - 6, s, [cols[0], cols[1], d % 2 ? cols[2] : cols[0]])); }
  }
  // the words' surface: the top inside the piped border
  const rOf = rimRadius(T, kB), inner = T.pts.map((p, i) => { const m = 2 * rOf(p[1]) + 8; return [p[0] - T.ns[i][0] * m, p[1] - T.ns[i][1] * m * 0.9]; });
  const ib = bbox(inner);
  // the bow on the ribbon, at the front right
  const B = cake.box || cake.layers[0], rib = cake.box ? 30 : cake.layers.length > 1 ? 28 : 34, want = B.b.cx + (B.b.x1 - B.b.cx) * 0.5;
  let bx = want, by = 0, best = Infinity;
  for (const r of frontRuns(B.pts, B.ns)) for (const [x, y] of r) if (Math.abs(x - want) < best) { best = Math.abs(x - want); by = y + B.H - rib; bx = x; }
  return { P, cx, cake, T, kB, things, area: { pts: inner, cx: tcx, top: ib.y0 + 2, bot: ib.y1 - 2, block }, bow: [bx, by] };
}
// Everything that only depends on the day and the size: the cloth, the plate, the cake, its border, cherries, candles, topper, banner.
function paintStatic(c, S, D) {
  const { P, cx, cake } = S, pipe = PIPE[P.pipe], base = cake.layers[0];
  cloth(c, P, D, cx);
  if (cake.plate) plate(c, base, P);
  if (cake.box) { // the kraft lunch box: its lid open behind, the inside, then the cake, then its front walls over the cake's foot
    const B = cake.box, b = B.b, kraft = '#E3C29A', kd = '#B98E62';
    c.fillStyle = 'rgba(110,60,60,0.16)'; c.beginPath(); c.ellipse(b.cx + 10, b.y1 + B.H - 4, (b.x1 - b.x0) / 2 + 10, 40, 0, 0, TAU); c.fill();
    const lid = new Path2D(); const ly = b.y0 + 4, lt = 40;
    lid.moveTo(b.x0 + 26, ly); lid.lineTo(b.x0 + 54, lt + 10); lid.quadraticCurveTo(b.x0 + 58, lt, b.x0 + 72, lt); lid.lineTo(b.x1 - 72, lt); lid.quadraticCurveTo(b.x1 - 58, lt, b.x1 - 54, lt + 10); lid.lineTo(b.x1 - 26, ly); lid.closePath();
    c.lineJoin = 'round'; c.fillStyle = shade(kraft, -0.06); c.fill(lid); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(lid);
    // the lid's stitched edge and a round sticker with a heart
    c.beginPath(); c.moveTo(b.x0 + 50, ly - 6); c.lineTo(b.x0 + 70, lt + 18); c.lineTo(b.x1 - 70, lt + 18); c.lineTo(b.x1 - 50, ly - 6); c.lineWidth = 2; c.setLineDash([7, 6]); c.strokeStyle = kd; c.stroke(); c.setLineDash([]);
    const sx = b.cx + 210, sy = (lt + ly) / 2 + 2;
    circ(c, sx, sy, 34); c.fillStyle = pipe; c.fill(); c.lineWidth = 2.5; c.strokeStyle = shade(pipe, -0.35); c.stroke();
    c.beginPath(); c.setLineDash([3, 4]); c.arc(sx, sy, 27, 0, TAU); c.lineWidth = 1.6; c.strokeStyle = '#FFFFFF'; c.stroke(); c.setLineDash([]);
    heartPath(c, sx, sy - 15, 32); c.fillStyle = '#FFFFFF'; c.fill();
    sideFill(c, B, kraft);
    const inside = new Path2D(); polyPath(inside, B.pts);
    const ig = c.createLinearGradient(0, b.y0, 0, b.y1); ig.addColorStop(0, shade(kraft, -0.24)); ig.addColorStop(1, shade(kraft, -0.06));
    c.fillStyle = ig; c.fill(inside);
    sideFill(c, base, CREAM);
    c.save(); const out = new Path2D(); out.rect(-10, -10, D + 20, 600); polyPath(out, B.pts); c.clip(out, 'evenodd');
    const wg = c.createLinearGradient(b.x0, 0, b.x1, 0); wg.addColorStop(0, shade(kraft, -0.14)); wg.addColorStop(0.35, kraft); wg.addColorStop(1, shade(kraft, -0.16));
    c.fillStyle = wg; c.fill(B.side); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(B.side);
    c.restore();
    sideDecor(c, B, P, { ribbon: 30 });
    c.lineWidth = 3; c.strokeStyle = OL; c.stroke(inside);
    const rim = new Path2D(); polyPath(rim, B.pts.map((p, i) => [p[0] - B.ns[i][0] * 7, p[1] - B.ns[i][1] * 4]));
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,0.45)'; c.stroke(rim);
    topFill(c, base, CREAM);
  } else {
    cake.layers.forEach((L, i) => {
      const last = i === cake.layers.length - 1, body = last ? CREAM : mix(CREAM, pipe, 0.32);
      sideFill(c, L, body);
      sideDecor(c, L, P, { swags: last ? 64 : 0, ribbon: i === 0 ? (last ? 34 : 28) : 0, shells: true });
      topFill(c, L, body);
      if (!last) { // the lower tier's border and cherries before the upper tier sits on it
        border(c, L, P, 0.9);
        for (const d of P.cherries) { const [x, y] = rimAt(L.pts, L.b.cx, L.b.cy, d); cherry(c, x, y - 12, 15, d > 90 ? -1 : 1); }
      }
    });
  }
  border(c, S.T, P, S.kB);
  S.things.forEach((f) => f(c));
  banner(c, P, 40, 26);
}
// A few painted backgrounds, so a redraw on each keystroke only sets the words (C's boards do the same). clearBoardCache drops them.
const CACHE = new Map();
export function clearBoardCache() { CACHE.clear(); }
function cached(W, H, k, occ, S, D) {
  const key = occ + '|' + W + 'x' + H;
  let cv = CACHE.get(key);
  if (cv) { CACHE.delete(key); CACHE.set(key, cv); return cv; }
  // only once the banner's font is in: a background painted with a fallback face would stay that way
  if (typeof document !== 'undefined' && document.fonts && !document.fonts.check(`26px "Jua"`, S.P.label + '파이팅')) return null;
  cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : null;
  if (!cv) return null;
  const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); paintStatic(c, S, D);
  CACHE.set(key, cv);
  while (CACHE.size > 6) CACHE.delete(CACHE.keys().next().value);
  return cv;
}

// g: { occ, to, msg, from, n (friends' messages, a small chip when > 0) }. opts: { share: the 1200 x 630 link card (the canvas is set to
// that size) with the plaza's name; brand: the "WISH BOARD" mark (default on); cache: false paints the background afresh }.
export function drawBoard(canvas, g = {}, opts = {}) {
  if (opts.share && (canvas.width !== 1200 || canvas.height !== 630)) { canvas.width = 1200; canvas.height = 630; }
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, k = H / 576, D = W / k;
  const occ = Object.hasOwn(DAYS, String(g.occ)) ? String(g.occ) : 'bday', me = occ === 'me';
  const n = Math.max(0, Math.floor(Number(g.n) || 0));
  const name = arr(g.to).slice(0, 12).join('').trim() || (me ? '나' : '당신'), from = me ? '' : arr(g.from).slice(0, 12).join('').trim();
  const S = scene(occ, D), P = S.P, pre = me ? 'by' : 'To.';
  const msg = arr(String(g.msg ?? '').trim()).slice(0, 60).join('') || P.hint;
  const K = INK[P.ink], pipe = PIPE[P.pipe];
  c.save();
  const bg = opts.cache === false ? null : cached(W, H, k, occ, S, D);
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.setLineDash([]);
  if (bg) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); }
  c.setTransform(k, 0, 0, k, 0, 0);
  if (!bg) paintStatic(c, S, D);

  // sprinkles on the cloth, seeded from the name, clear of the cake, the banner, the tag and the mark
  const cake = S.cake, fp = cake.box || cake.layers[0], pb = fp.b, prx = (pb.x1 - pb.x0) / 2 + 60, pry = (pb.y1 - pb.y0) / 2 + 46, pcy = pb.cy + fp.H * 0.7;
  const avoid = [(x, y) => ((x - pb.cx) / prx) ** 2 + ((y - pcy) / pry) ** 2 < 1 || (y < pcy && Math.abs(x - pb.cx) < prx - 10 && y > pb.y0 - 150),
    (x, y) => x < 330 && y < 100, (x, y) => x < 420 && y > 505];
  if (from) avoid.push((x, y) => x > D - 290 && y > 460);
  sprinkles(c, seeded(occ + '|' + name), D, avoid, [pipe, P.ribbon, '#FFFFFF', '#FFC94D', shade(CLOTH[P.cloth].gh, -0.25)]);

  drawWords(c, planWords(c, S.area, name, pre, msg), S.area.cx, pre, K);

  // the gift tag on a string from the bow (none on a board of one's own)
  const [bx, by] = S.bow;
  if (from) {
    const hole = giftTag(c, P, from, D - 26, 514, true);
    c.beginPath(); c.moveTo(bx + 4, by + 8); c.bezierCurveTo(bx + 30, by + 60, hole[0] - 40, hole[1] + 30, hole[0], hole[1]);
    c.lineWidth = 2.5; c.strokeStyle = shade(P.ribbon, -0.25); c.lineCap = 'round'; c.stroke();
    giftTag(c, P, from, D - 26, 514);
  }
  bow(c, bx, by, 0.9, P.ribbon);

  // the maker's mark, small, bottom left, and the count of friends' messages after it
  let mx = 28;
  if (opts.brand !== false || opts.share) {
    const mark = opts.share ? 'WISH BOARD · 뉴욕 타임스퀘어 가상 광장' : 'WISH BOARD';
    c.font = `17px ${NAME_FONT}`; const w = c.measureText(mark).width + 24;
    c.beginPath(); c.roundRect(mx, 528, w, 28, 14); c.fillStyle = 'rgba(255,253,248,0.9)'; c.fill();
    c.fillStyle = shade(K.ink, 0.15); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(mark, mx + 12, 543);
    mx += w + 8;
  }
  if (n) {
    const t = (me ? '응원 메시지 ' : '친구 메시지 ') + (n > 999 ? '999+' : n) + '개';
    c.font = `17px ${NAME_FONT}`; const w = c.measureText(t).width + 44;
    c.beginPath(); c.roundRect(mx, 528, w, 28, 14); c.fillStyle = P.ribbon; c.fill();
    heartPath(c, mx + 18, 534, 16); c.fillStyle = '#FFFFFF'; c.fill();
    c.fillStyle = '#FFFFFF'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, mx + 32, 543);
  }
  c.restore();
}

// The characters every board can draw (for a font subset): Korean is whatever the sender types, so this only lists the fixed words.
export const FIXED_TEXT = Object.values(DAYS).map((p) => p.label + p.hint).join('') + 'To.by From.WISHBOARD·뉴욕타임스퀘어가상광장파이팅친구응원메시지개0123456789+…나당신';

// Loads the three families for the given words (Google Fonts serves Korean in unicode-range slices, so ask with the actual text).
export async function boardFontsReady(text = '') {
  if (typeof document === 'undefined' || !document.fonts) return;
  const t = FIXED_TEXT + text;
  await Promise.all([document.fonts.load(`40px "Jua"`, t), document.fonts.load(`700 40px "Gaegu"`, t), document.fonts.load(`40px "Nanum Pen Script"`, t)]);
}
