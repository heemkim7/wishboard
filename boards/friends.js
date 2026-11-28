// 선물 전광판, direction B (광장 친구들 일러스트): a flat illustrated card starring the plaza's own three friends, the mouse, the cat and
// the bear in hoodies (presence av 1, 2, 3). Canvas 2D only: paths and fillText, no images, no DOM, so the same call can paint the
// plaza texture (1024 x 576), the film's frames and the 1200 x 630 link card. Any size works: the art is laid out in a design space
// 576 high and as wide as the canvas's aspect asks (1024 for the board, ~1097 for the link card); the scene keeps to the right, the words
// to the left, and the words never cross into the scene (they shrink, then wrap to two lines, then end with an ellipsis).
//   drawBoard(canvas, { occ: 'bday' | 'pass' | 'thanks' | 'love', to, msg, from }, { brand: true on the link card })
// Fonts: Jua (the name, labels, From) and Gowun Dodum (the message), both SIL OFL. Load them before painting (boardFontsReady).

export const NAME_FONT = '"Jua", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
export const MSG_FONT = '"Gowun Dodum", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

const OL = '#3a2924'; // the one outline colour: warm dark brown, never black
const EYE = '#2b1d19';
const TAU = Math.PI * 2;

// Each day: the card's ground, its ink, its accent, and the friends' hoodies.
export const PALETTES = Object.freeze({
  bday: { label: '생일 축하해요', hint: '태어나 줘서 고마워!', bg: '#fde6d2', bg2: '#f9d2b6', hill: '#f3bd98', ink: '#4a2a25', msg: '#6a4239', acc: '#df5640',
    deco: ['#df5640', '#f2aa3c', '#5ea08a', '#f08da0', '#6f93c2'], hood: { mouse: '#f2aa3c', bear: '#df5640', cat: '#5ea08a' } },
  pass: { label: '합격 축하해요', hint: '고생 많았어, 정말 축하해!', bg: '#dcefe0', bg2: '#c4e4cd', hill: '#a6d2b5', ink: '#1f3a32', msg: '#3c5a50', acc: '#2f7d68',
    deco: ['#f3b73d', '#e8775c', '#2f7d68', '#f6d36b', '#7fb6d9'], hood: { mouse: '#f3b73d', bear: '#2f7d68', cat: '#e8775c' } },
  thanks: { label: '정말 고마워요', hint: '늘 고마워요, 덕분이에요', bg: '#fff0cb', bg2: '#fce0a6', hill: '#f2cb86', ink: '#4a3220', msg: '#6d4f36', acc: '#d4643a',
    deco: ['#d4643a', '#ef9fae', '#f2b93f', '#7fae6f', '#f7f0e2'], hood: { mouse: '#d4643a', bear: '#7fae6f', cat: '#ef9fae' } },
  love: { label: '많이 사랑해요', hint: '항상 고마워, 사랑해', bg: '#fde3e3', bg2: '#f9cbcd', hill: '#f2afb5', ink: '#58202f', msg: '#7a3b4a', acc: '#dd4760',
    deco: ['#dd4760', '#f3a0ae', '#f4c24e', '#ffffff'], hood: { mouse: '#7d9fd0', cat: '#f4c24e', bear: '#dd4760' } },
  anniv: { label: '기념일 축하해요', hint: '함께라서 행복해', bg: '#fbf3e4', bg2: '#f3e3c9', hill: '#e8d2ab', ink: '#4e2430', msg: '#7a4a52', acc: '#c9485b',
    deco: ['#c9485b', '#f2a07b', '#f6d36b', '#7fae6f', '#f3a0ae'], hood: { mouse: '#7fae6f', cat: '#f6d36b', bear: '#c9485b' } },
  grad: { label: '졸업·승진 축하해요', hint: '새 출발을 응원해!', bg: '#efe7da', bg2: '#e4d7c1', hill: '#d5c2a0', ink: '#22304a', msg: '#4a5670', acc: '#2d4a7a',
    deco: ['#f3b73d', '#e8775c', '#2d4a7a', '#7fb6d9', '#5ea08a'], hood: { mouse: '#2d4a7a', cat: '#e8775c', bear: '#f3b73d' } },
  cheer: { label: '언제나 응원해요', hint: '넌 할 수 있어!', bg: '#ffdeb2', bg2: '#ffcb8e', hill: '#f2b16a', ink: '#4a2a14', msg: '#6e4526', acc: '#e0532f',
    deco: ['#e0532f', '#2f8fb4', '#f7e36b', '#5ea08a', '#ffffff'], hood: { mouse: '#2f8fb4', cat: '#e0532f', bear: '#5ea08a' } },
  just: { label: '그냥 생각나서', hint: '오늘도 좋은 하루 보내', bg: '#dcedf5', bg2: '#ffffff', hill: '#b7d99d', ink: '#1f3a4a', msg: '#3f5a6a', acc: '#de7039',
    deco: ['#de7039', '#f6c453', '#f3a0ae', '#7fae6f', '#ffffff'], hood: { mouse: '#f6c453', cat: '#de7039', bear: '#f3a0ae' } },
  // 내 전광판: a little stage at night, the one friend under a flat star burst. Light words on the dark ground.
  me: { label: '오늘의 주인공', hint: '오늘의 나를 응원해요', bg: '#3a2b34', bg2: '#4a3743', hill: '#4a3743', ink: '#fff3df', msg: '#efd8be', acc: '#f6c453',
    line: '#6b5462', mark: '#a08a95', blob: '#433340',
    deco: ['#f6c453', '#e8775c', '#f3a0ae', '#7fd1b9', '#fff3df'], hood: { mouse: '#e8775c', cat: '#7fd1b9', bear: '#f6c453' } },
});

// The three friends: fur, a darker fur (patches, feet), the inside of the ears, the nose, the muzzle.
const SPECIES = {
  mouse: { fur: '#bac4d6', furD: '#9ba8bf', inner: '#f3a8b6', nose: '#e8798d', muzzle: '#ffffff' },
  cat: { fur: '#f2b273', furD: '#d98c4d', inner: '#f5aaa9', nose: '#e8798d', muzzle: '#fff8ef' },
  bear: { fur: '#e7cba3', furD: '#c9a67b', inner: '#eebaa2', nose: '#3a2924', muzzle: '#fff8ec' },
};

const arr = (s) => Array.from(String(s ?? ''));
function seeded(seed) { let h = 2166136261 >>> 0; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function shade(hex, f) { // f < 0 darker, > 0 lighter
  const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f));
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}
// fill the current path, then outline it
function ink(c, fill, lw = 4) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = OL; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); }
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
function starPath(c, x, y, r, rot = 0) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.48 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Sleeves. An arm is a quadratic curve from the shoulder pivot R (inside the hoodie's outline, a little under the hood) through a bend C
// to the paw H, drawn as a tapering band (wide at the shoulder, narrower at the cuff). The hoodie and both sleeves are outlined as one
// silhouette (all outlines first, then all fills), so nothing marks the joint; where an arm lies over the body its own edges come in
// softly from a third of the way down. Arms raised above the shoulders pass outside the head and are drawn under it.
const SHOULDER = [45, -122], RAISED = -168;
function armGeo(side, a, bend) {
  const R = [side * SHOULDER[0], SHOULDER[1]], H = [a[0], a[1]];
  let C;
  if (a.length >= 4) C = [a[2], a[3]];
  else if (H[1] < RAISED) C = [side * Math.max(Math.abs(H[0]) + 14 + bend, 82), -140]; // out from the shoulder, then up beside the head
  else {
    const dx = H[0] - R[0], dy = H[1] - R[1], L = Math.hypot(dx, dy) || 1;
    let nx = -dy / L, ny = dx / L; if (nx * side < 0) { nx = -nx; ny = -ny; }
    const k = 12 + bend; C = [(R[0] + H[0]) / 2 + nx * k, (R[1] + H[1]) / 2 + ny * k + 4];
  }
  return { R, C, H, side, back: H[1] < RAISED && a.length < 4 };
}
const qpt = (g, t) => { const u = 1 - t; return [u * u * g.R[0] + 2 * u * t * g.C[0] + t * t * g.H[0], u * u * g.R[1] + 2 * u * t * g.C[1] + t * t * g.H[1]]; };
const qdir = (g, t) => { const u = 1 - t, x = 2 * u * (g.C[0] - g.R[0]) + 2 * t * (g.H[0] - g.C[0]), y = 2 * u * (g.C[1] - g.R[1]) + 2 * t * (g.H[1] - g.C[1]), L = Math.hypot(x, y) || 1; return [x / L, y / L]; };
const sleeveW = (t) => 14.5 - 3.5 * t; // half width
function sleeveSides(g, t0, t1, n = 24) { // the two edges, from t0 to t1
  const A = [], B = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n, p = qpt(g, t), d = qdir(g, t), w = sleeveW(t);
    A.push([p[0] + d[1] * w, p[1] - d[0] * w]); B.push([p[0] - d[1] * w, p[1] + d[0] * w]);
  }
  return [A, B];
}
function sleevePath(c, g, t0 = 0, t1 = 1) {
  const [A, B] = sleeveSides(g, t0, t1), pe = qpt(g, t1), de = qdir(g, t1), ae = Math.atan2(de[1], de[0]);
  const ps = qpt(g, t0), ds = qdir(g, t0), as = Math.atan2(ds[1], ds[0]);
  c.beginPath(); c.moveTo(A[0][0], A[0][1]);
  for (const p of A) c.lineTo(p[0], p[1]);
  c.arc(pe[0], pe[1], sleeveW(t1), ae - Math.PI / 2, ae + Math.PI / 2);
  for (let i = B.length - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]);
  c.arc(ps[0], ps[1], sleeveW(t0), as + Math.PI / 2, as + Math.PI * 1.5);
  c.closePath();
}
// the arm's own edges, coming in from nothing at t0 to the full line by t0 + 0.3, and a soft fold where it bends
function sleeveDetail(c, g, hood) {
  const t0 = 0.3, n = 24, [A, B] = sleeveSides(g, t0, 1, n);
  c.strokeStyle = OL; c.lineCap = 'round';
  for (const E of [A, B]) for (let i = 1; i < E.length; i++) {
    const t = t0 + ((1 - t0) * i) / (E.length - 1), d = qdir(g, t);
    // on a tight bend the inner edge folds back on itself: leave those bits out
    if ((E[i][0] - E[i - 1][0]) * d[0] + (E[i][1] - E[i - 1][1]) * d[1] <= 0) continue;
    c.lineWidth = 0.6 + 3.4 * Math.min(1, (t - t0) / 0.3);
    c.beginPath(); c.moveTo(E[i - 1][0], E[i - 1][1]); c.lineTo(E[i][0], E[i][1]); c.stroke();
  }
  // the cuff: a darker rib band before the paw
  sleevePath(c, g, 0.84, 1); c.fillStyle = shade(hood, -0.14); c.fill();
  const [cA, cB] = sleeveSides(g, 0.84, 1, 4);
  c.beginPath(); c.moveTo(cA[0][0], cA[0][1]); c.lineTo(cB[0][0], cB[0][1]); c.lineWidth = 2.5; c.strokeStyle = 'rgba(58,41,36,0.55)'; c.stroke();
  c.beginPath(); c.moveTo(cA[0][0], cA[0][1]); for (const p of cA) c.lineTo(p[0], p[1]); c.moveTo(cB[0][0], cB[0][1]); for (const p of cB) c.lineTo(p[0], p[1]);
  c.lineWidth = 4; c.strokeStyle = OL; c.stroke();
  // a fold on the inside of the bend (only when the arm bends)
  const bendAmt = Math.abs((g.C[0] - (g.R[0] + g.H[0]) / 2) * (g.H[1] - g.R[1]) - (g.C[1] - (g.R[1] + g.H[1]) / 2) * (g.H[0] - g.R[0])) / (Math.hypot(g.H[0] - g.R[0], g.H[1] - g.R[1]) || 1);
  if (bendAmt > 9 && !g.back) {
    const p = qpt(g, 0.55), d = qdir(g, 0.55), w = sleeveW(0.55);
    // the inside of the bend is the side the chord lies on
    const mid = [(g.R[0] + g.H[0]) / 2, (g.R[1] + g.H[1]) / 2], sgn = Math.sign((mid[0] - p[0]) * d[1] - (mid[1] - p[1]) * d[0]) || 1;
    const nx = d[1] * sgn, ny = -d[0] * sgn;
    c.beginPath(); c.moveTo(p[0] + nx * w * 0.95, p[1] + ny * w * 0.95); c.quadraticCurveTo(p[0] + nx * w * 0.3 + d[0] * 5, p[1] + ny * w * 0.3 + d[1] * 5, p[0] + nx * w * 0.05 + d[0] * 2, p[1] + ny * w * 0.05 + d[1] * 2);
    c.lineWidth = 2.5; c.strokeStyle = shade(hood, -0.32); c.stroke();
  }
}
function paw(c, S, g) {
  const d = qdir(g, 1), a = Math.atan2(d[1], d[0]);
  c.save(); c.translate(g.H[0], g.H[1]); c.rotate(a);
  ell(c, 2, 0, 15.5, 14); ink(c, S.fur, 4);
  c.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// A friend, standing with its feet at (x, y), s the scale (1 = about 315 units from the feet to the ear tips).
// o: { hood, arms: [[hx, hy(, cx, cy)], ...] the left and right paw in the friend's own units (shoulder pivots at (-45,-122), (45,-122)),
//      an optional bend point (cx, cy) for an elbow folded in front; paws above y -168 are raised and go under the head,
//      holdBack(c) drawn with the raised paws (under the head),
//      elbow: [dx, dx] bend of each arm, tilt (radians, the head), eyes 'open' | 'happy' | 'wink', mouth 'smile' | 'open',
//      hat(c) drawn on the head, hold(c) drawn over the arms and under the paws, lift (a jump, units), front: hold drawn after paws }
function friend(c, kind, x, y, s, o = {}) {
  const S = SPECIES[kind], hood = o.hood || '#f2aa3c', hoodD = shade(hood, -0.16), lift = o.lift || 0;
  c.save(); c.translate(x, y); c.scale(s, s);
  // ground shadow
  ell(c, 0, 2, 66 - lift * 0.3, 11, 0); c.fillStyle = 'rgba(58,41,36,0.16)'; c.fill();
  c.translate(0, -lift);
  // tail, behind everything
  if (kind === 'mouse') {
    c.beginPath(); c.moveTo(40, -58); c.bezierCurveTo(98, -50, 104, -110, 78, -118); c.bezierCurveTo(62, -122, 60, -100, 76, -98);
    c.lineCap = 'round'; c.lineWidth = 11; c.strokeStyle = OL; c.stroke(); c.lineWidth = 5.5; c.strokeStyle = S.inner; c.stroke();
  } else if (kind === 'cat') {
    c.beginPath(); c.moveTo(42, -62); c.bezierCurveTo(108, -60, 112, -150, 84, -176);
    c.lineCap = 'round'; c.lineWidth = 25; c.strokeStyle = OL; c.stroke(); c.lineWidth = 17; c.strokeStyle = S.fur; c.stroke();
    c.beginPath(); c.moveTo(97, -150); c.bezierCurveTo(98, -162, 92, -172, 84, -176); c.lineWidth = 17; c.strokeStyle = S.furD; c.stroke();
  } else {
    circ(c, 52, -66, 15); ink(c, S.fur, 4);
  }
  // legs and feet
  for (const sx of [-1, 1]) {
    c.beginPath(); c.roundRect(sx * 21 - 13, -54, 26, 50, 10); ink(c, S.fur, 4);
    ell(c, sx * 24, -6, 21, 11.5); ink(c, S.fur, 4);
    ell(c, sx * 26, -4, 9, 4.5); c.fillStyle = S.inner; c.fill();
  }
  // The hoodie, its hood and both sleeves are one silhouette (every outline, then every fill): no seam at the shoulder or the hood.
  // The torso's top runs up under the jaw (the head sits down into it, no neck); the hood lies behind the head, framing its lower sides
  // and falling onto the shoulders. Both paths go clockwise so they can be joined into one clip.
  const body = (open = true) => {
    if (open) c.beginPath();
    c.moveTo(-44, -172); c.lineTo(44, -172); c.quadraticCurveTo(60, -166, 61, -128); c.lineTo(64, -56);
    c.quadraticCurveTo(66, -36, 48, -36); c.lineTo(-48, -36); c.quadraticCurveTo(-66, -36, -64, -56); c.lineTo(-61, -128); c.quadraticCurveTo(-60, -166, -44, -172);
    c.closePath();
  };
  const hoodBack = (open = true) => {
    if (open) c.beginPath();
    c.moveTo(54, -228); c.quadraticCurveTo(92, -222, 96, -190); c.quadraticCurveTo(98, -148, 61, -124);
    c.lineTo(-61, -124); c.quadraticCurveTo(-98, -148, -96, -190); c.quadraticCurveTo(-92, -222, -54, -228);
    c.closePath();
  };
  const [aL, aR] = o.arms || [[-72, -64], [72, -64]];
  const el = o.elbow || [0, 0];
  const arms = [[-1, aL, el[0]], [1, aR, el[1]]].filter(([, a]) => a).map(([sx, a, b]) => armGeo(sx, a, b));
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = OL; c.lineWidth = 8;
  hoodBack(); c.stroke(); body(); c.stroke();
  for (const g of arms) { sleevePath(c, g); c.stroke(); }
  hoodBack(); c.fillStyle = hood; c.fill();
  // the hood's lining: a darker rim just around the head
  c.save(); hoodBack(); c.clip(); c.translate(0, -160); c.rotate(o.tilt || 0); c.translate(0, 160);
  c.beginPath(); c.ellipse(0, -216, 93, 77, 0, 0, TAU); c.fillStyle = hoodD; c.fill(); c.restore();
  body(); c.fillStyle = hood; c.fill();
  c.save(); body(); c.clip();
  c.fillStyle = hoodD; c.fillRect(-70, -52, 140, 20); // hem
  c.beginPath(); c.moveTo(-70, -52); c.lineTo(70, -52); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
  c.restore();
  // the pocket (under the arms)
  c.beginPath(); c.moveTo(-30, -100); c.lineTo(30, -100); c.lineTo(40, -64); c.lineTo(-40, -64); c.closePath(); ink(c, hoodD, 3);
  // sleeves: fill, then their own edges where they leave the body, the cuff, a fold
  for (const g of arms) { sleevePath(c, g); c.fillStyle = hood; c.fill(); }
  for (const g of arms) sleeveDetail(c, g, hood);
  // the neckline: a small soft U under the chin, the drawstrings coming out of it
  c.beginPath(); c.moveTo(-24, -162); c.quadraticCurveTo(0, -118, 24, -162); c.closePath(); c.fillStyle = hoodD; c.fill();
  c.beginPath(); c.moveTo(-24, -162); c.quadraticCurveTo(0, -118, 24, -162); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
  for (const sx of [-1, 1]) {
    c.beginPath(); c.moveTo(sx * 9, -142); c.quadraticCurveTo(sx * 13, -124, sx * 12, -106); c.lineWidth = 3.4; c.strokeStyle = '#fffaf2'; c.stroke();
    c.lineWidth = 1.4; c.strokeStyle = OL; c.stroke();
    c.beginPath(); c.roundRect(sx * 12 - 3, -109, 6, 10, 2); ink(c, '#fffaf2', 2);
  }
  // the head's contact shadow on the hoodie and hood: the head's own lower edge, dropped a little, one flat shade
  c.save(); c.beginPath(); body(false); hoodBack(false); c.clip();
  c.translate(0, -160); c.rotate(o.tilt || 0); c.translate(0, 160);
  c.beginPath(); c.ellipse(0, -212, 84, 70, 0, 0, TAU); c.fillStyle = 'rgba(58,41,36,0.2)'; c.fill();
  c.restore();
  // raised arms: what they hold, then the paws, all under the head
  // (pawsFront: a raised paw reaching toward us, e.g. a toast: the sleeve stays under the head, the paw and its cup over it)
  if (o.pawsFront) for (const g of arms) g.back = false;
  if (o.holdBack && !o.pawsFront) o.holdBack(c);
  for (const g of arms) if (g.back) paw(c, S, g);
  // the head
  c.save(); c.translate(0, -160); c.rotate(o.tilt || 0); c.translate(0, 160);
  head(c, kind, S, o);
  if (o.hat) o.hat(c);
  c.restore();
  // arms in front: what they hold sits between the sleeve and the paw (front: over the paw, e.g. a pom-pom)
  if (o.holdBack && o.pawsFront) o.holdBack(c);
  if (o.hold && !o.front) o.hold(c);
  for (const g of arms) if (!g.back) paw(c, S, g);
  if (o.hold && o.front) o.hold(c);
  c.restore();
}

function head(c, kind, S, o) {
  const hy = -222;
  // ears (behind the head)
  if (kind === 'mouse') {
    for (const sx of [-1, 1]) { circ(c, sx * 70, hy - 52, 43); ink(c, S.fur, 4); circ(c, sx * 68, hy - 49, 28); c.fillStyle = S.inner; c.fill(); }
  } else if (kind === 'cat') {
    for (const sx of [-1, 1]) {
      c.beginPath(); c.moveTo(sx * 80, hy - 14); c.quadraticCurveTo(sx * 74, hy - 76, sx * 64, hy - 92); c.quadraticCurveTo(sx * 54, hy - 92, sx * 18, hy - 60); c.closePath(); ink(c, S.fur, 4);
      c.beginPath(); c.moveTo(sx * 70, hy - 30); c.quadraticCurveTo(sx * 66, hy - 68, sx * 61, hy - 78); c.quadraticCurveTo(sx * 52, hy - 74, sx * 34, hy - 58); c.closePath(); c.fillStyle = S.inner; c.fill();
    }
    // the patch on one ear (as on the model)
    c.save(); c.beginPath(); c.moveTo(80, hy - 14); c.quadraticCurveTo(74, hy - 76, 64, hy - 92); c.quadraticCurveTo(54, hy - 92, 18, hy - 60); c.closePath(); c.clip();
    circ(c, 66, hy - 86, 22); c.fillStyle = S.furD; c.fill(); c.restore();
    c.beginPath(); c.moveTo(80, hy - 14); c.quadraticCurveTo(74, hy - 76, 64, hy - 92); c.quadraticCurveTo(54, hy - 92, 18, hy - 60); ink(c, null, 4);
  } else {
    for (const sx of [-1, 1]) { circ(c, sx * 64, hy - 50, 27); ink(c, S.fur, 4); circ(c, sx * 63, hy - 48, 15); c.fillStyle = S.inner; c.fill(); }
  }
  // the head itself: a soft wide oval (the cat a touch wider at the cheeks)
  c.beginPath();
  if (kind === 'cat') {
    c.moveTo(0, hy - 72);
    c.bezierCurveTo(56, hy - 72, 88, hy - 40, 90, hy + 4); c.bezierCurveTo(92, hy + 46, 52, hy + 66, 0, hy + 66);
    c.bezierCurveTo(-52, hy + 66, -92, hy + 46, -90, hy + 4); c.bezierCurveTo(-88, hy - 40, -56, hy - 72, 0, hy - 72);
  } else c.ellipse(0, hy, kind === 'bear' ? 84 : 86, 70, 0, 0, TAU);
  ink(c, S.fur, 4);
  if (kind === 'cat') { // three stripes on the brow
    c.fillStyle = S.furD;
    for (const [dx, w, h] of [[-15, 7, 18], [0, 8, 22], [15, 7, 18]]) { c.beginPath(); c.ellipse(dx, hy - 62, w / 2, h / 2, 0, 0, TAU); c.fill(); }
  }
  // cheeks
  for (const sx of [-1, 1]) { ell(c, sx * 54, hy + 24, 13, 8); c.fillStyle = 'rgba(240,120,120,0.42)'; c.fill(); }
  // muzzle
  ell(c, 0, hy + 30, kind === 'bear' ? 32 : 29, kind === 'bear' ? 22 : 20); ink(c, S.muzzle, 3);
  // eyes
  const eyes = o.eyes || 'open';
  for (const sx of [-1, 1]) {
    const ex = sx * 32, ey = hy + 4, happy = eyes === 'happy' || (eyes === 'wink' && sx === 1);
    if (happy) { c.beginPath(); c.arc(ex, ey + 6, 10, Math.PI * 1.15, Math.PI * 1.85); c.lineWidth = 5.5; c.lineCap = 'round'; c.strokeStyle = EYE; c.stroke(); }
    else { ell(c, ex, ey, 9, 11.5); c.fillStyle = EYE; c.fill(); circ(c, ex + 3, ey - 4.5, 3.4); c.fillStyle = '#ffffff'; c.fill(); }
  }
  // nose and mouth
  c.beginPath(); c.moveTo(-8, hy + 19); c.quadraticCurveTo(0, hy + 15, 8, hy + 19); c.quadraticCurveTo(6, hy + 27, 0, hy + 28); c.quadraticCurveTo(-6, hy + 27, -8, hy + 19); c.closePath();
  c.fillStyle = S.nose; c.fill();
  if (o.mouth === 'open') {
    c.beginPath(); c.moveTo(-10, hy + 34); c.quadraticCurveTo(0, hy + 54, 10, hy + 34); c.closePath(); ink(c, '#8a3a3c', 2.5);
    c.save(); c.clip(); ell(c, 0, hy + 46, 7, 5); c.fillStyle = '#f28b96'; c.fill(); c.restore();
  } else {
    c.beginPath(); c.moveTo(0, hy + 28); c.lineTo(0, hy + 33);
    c.moveTo(-9, hy + 33); c.quadraticCurveTo(-4.5, hy + 39, 0, hy + 33); c.quadraticCurveTo(4.5, hy + 39, 9, hy + 33);
    c.lineWidth = 2.8; c.lineCap = 'round'; c.strokeStyle = OL; c.stroke();
  }
  if (kind === 'cat') { // whiskers
    c.lineWidth = 2.4; c.strokeStyle = 'rgba(58,41,36,0.7)'; c.beginPath();
    for (const sx of [-1, 1]) { c.moveTo(sx * 36, hy + 30); c.lineTo(sx * 64, hy + 24); c.moveTo(sx * 36, hy + 37); c.lineTo(sx * 63, hy + 40); }
    c.stroke();
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Props (in a friend's own units)
function partyHat(col, stripe, rot = 0.22, dx = 14) {
  return (c) => {
    c.save(); c.translate(dx, -284); c.rotate(rot);
    const cone = () => { c.beginPath(); c.moveTo(-28, 4); c.quadraticCurveTo(-6, -40, -2, -74); c.quadraticCurveTo(2, -74, 4, -74); c.quadraticCurveTo(8, -40, 28, 4); c.quadraticCurveTo(0, 12, -28, 4); c.closePath(); };
    cone(); c.fillStyle = col; c.fill();
    c.save(); cone(); c.clip(); c.fillStyle = stripe;
    for (let i = -2; i < 4; i++) { c.beginPath(); c.moveTo(-40, i * 24 - 14); c.lineTo(40, i * 24 - 34); c.lineTo(40, i * 24 - 24); c.lineTo(-40, i * 24 - 4); c.closePath(); c.fill(); }
    c.restore(); cone(); ink(c, null, 3.5);
    circ(c, 1, -78, 10); ink(c, '#fffaf2', 3.5);
    c.restore();
  };
}
function gradCap(rot = -0.1) {
  return (c) => {
    c.save(); c.translate(0, -282); c.rotate(rot);
    c.beginPath(); c.moveTo(-42, -6); c.lineTo(-40, 14); c.quadraticCurveTo(0, 26, 40, 14); c.lineTo(42, -6); c.closePath(); ink(c, '#2f3a3a', 4);
    c.beginPath(); c.moveTo(0, -36); c.lineTo(86, -10); c.lineTo(0, 14); c.lineTo(-86, -10); c.closePath(); ink(c, '#3b4848', 4);
    circ(c, 0, -11, 5); c.fillStyle = '#f3b73d'; c.fill();
    c.beginPath(); c.moveTo(0, -11); c.quadraticCurveTo(52, -6, 60, 30); c.lineWidth = 3.5; c.strokeStyle = '#f3b73d'; c.stroke();
    c.beginPath(); c.roundRect(54, 28, 12, 22, 4); ink(c, '#f3b73d', 2.5);
    c.restore();
  };
}
function flyingCap(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.translate(0, 282); gradCap(0)(c); c.restore();
}
function cake(P) {
  return (c) => {
    c.save(); c.translate(0, -48); c.scale(0.86, 0.86); c.translate(0, 98);
    const y = -98;
    ell(c, 0, y + 6, 78, 13); ink(c, '#fffaf2', 4); // the plate
    // lower tier
    c.beginPath(); c.roundRect(-60, y - 46, 120, 48, 10); ink(c, '#f6d7b4', 4);
    c.beginPath(); c.moveTo(-60, y - 34);
    for (let i = 0; i <= 6; i++) { const x = -60 + i * 20; c.quadraticCurveTo(x - 10, y - 18, x, y - 30); }
    c.lineTo(60, y - 46); c.lineTo(-60, y - 46); c.closePath(); c.fillStyle = '#fff6ec'; c.fill();
    c.beginPath(); c.roundRect(-60, y - 46, 120, 48, 10); ink(c, null, 4);
    // upper tier
    c.beginPath(); c.roundRect(-40, y - 84, 80, 40, 9); ink(c, P.deco[3], 4);
    c.beginPath(); c.moveTo(-40, y - 74);
    for (let i = 0; i <= 4; i++) { const x = -40 + i * 20; c.quadraticCurveTo(x - 10, y - 60, x, y - 70); }
    c.lineTo(40, y - 84); c.lineTo(-40, y - 84); c.closePath(); c.fillStyle = '#fff6ec'; c.fill();
    c.beginPath(); c.roundRect(-40, y - 84, 80, 40, 9); ink(c, null, 4);
    // dots on the lower tier
    for (const dx of [-42, -14, 14, 42]) { circ(c, dx, y - 10, 5); c.fillStyle = P.acc; c.fill(); }
    // candles and flames
    for (const [dx, col] of [[-22, P.deco[4]], [0, P.deco[1]], [22, P.deco[2]]]) {
      c.beginPath(); c.roundRect(dx - 5, y - 114, 10, 32, 3); ink(c, col, 3);
      c.save(); c.beginPath(); c.roundRect(dx - 5, y - 114, 10, 32, 3); c.clip(); c.fillStyle = '#fffaf2';
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(dx - 6, y - 104 + k * 9); c.lineTo(dx + 6, y - 110 + k * 9); c.lineTo(dx + 6, y - 106 + k * 9); c.lineTo(dx - 6, y - 100 + k * 9); c.fill(); }
      c.restore();
      c.beginPath(); c.moveTo(dx, y - 140); c.quadraticCurveTo(dx + 10, y - 124, dx + 6, y - 120); c.quadraticCurveTo(dx, y - 114, dx - 6, y - 120); c.quadraticCurveTo(dx - 10, y - 124, dx, y - 140); c.closePath();
      ink(c, '#f7c843', 3);
      ell(c, dx, y - 123, 3, 5); c.fillStyle = '#ef7d3c'; c.fill();
    }
    c.restore();
  };
}
function balloons(P, hx = 100, hy = -232) { // two round balloons on strings from the raised right paw
  return (c) => {
    const B = [[40, -476, 36, P.deco[4]], [108, -438, 31, P.deco[1]]];
    for (const [x, y, r] of B) { c.beginPath(); c.moveTo(hx, hy); c.bezierCurveTo(hx, hy - 66, x + 10, y + r + 60, x, y + r + 6); c.lineWidth = 2.5; c.strokeStyle = OL; c.stroke(); }
    for (const [x, y, r, col] of B) {
      c.beginPath(); c.ellipse(x, y, r * 0.92, r, 0, 0, TAU); ink(c, col, 4);
      c.beginPath(); c.moveTo(x - 6, y + r + 8); c.lineTo(x + 6, y + r + 8); c.lineTo(x, y + r - 1); c.closePath(); ink(c, col, 3);
      c.beginPath(); c.ellipse(x - r * 0.4, y - r * 0.38, r * 0.14, r * 0.26, 0.5, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fill();
    }
  };
}
function flag(P, px = -88) { // held in the raised left paw on the pole at x = px: the pole up, the flag to the right
  return (c) => {
    c.beginPath(); c.moveTo(px, -110); c.lineTo(px, -420); c.lineCap = 'round'; c.lineWidth = 10; c.strokeStyle = OL; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#c9925c'; c.stroke();
    circ(c, px, -424, 8); ink(c, '#f3b73d', 3);
    c.save(); c.translate(px + 4, -410);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(70, -14, 150, 4); c.lineTo(130, 44); c.lineTo(150, 84); c.quadraticCurveTo(70, 66, 0, 80); c.closePath(); ink(c, '#fffaf2', 4);
    c.fillStyle = P.acc; c.font = `44px ${NAME_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('합격', 62, 42);
    c.restore();
  };
}
function bouquet(P) { // a wide bouquet held in front of the belly, the flowers stopping under the chin; paws at (-30, -64), (30, -64)
  return (c) => {
    c.lineCap = 'round';
    for (const [x, r] of [[-66, -1.0], [66, 1.0]]) { ell(c, x, -128, 10, 30, r); ink(c, '#7fae6f', 3); }
    for (const [x, r] of [[-40, -0.5], [42, 0.55]]) { ell(c, x, -150, 8, 24, r); ink(c, '#6d9f5c', 3); }
    const tulip = (x, y, col, r) => {
      c.save(); c.translate(x, y); c.rotate(r);
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, 40); c.lineWidth = 8; c.strokeStyle = OL; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#6d9f5c'; c.stroke();
      c.beginPath(); c.moveTo(-16, 2); c.lineTo(-16, -20); c.lineTo(-8, -10); c.lineTo(0, -24); c.lineTo(8, -10); c.lineTo(16, -20); c.lineTo(16, 2); c.quadraticCurveTo(16, 18, 0, 18); c.quadraticCurveTo(-16, 18, -16, 2); c.closePath();
      ink(c, col, 3.5);
      c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 12); c.lineWidth = 2.5; c.strokeStyle = 'rgba(58,41,36,0.35)'; c.stroke();
      c.restore();
    };
    const dots = (x, y) => { for (const [dx, dy] of [[0, 0], [8, -6], [-7, -7], [2, -13]]) { circ(c, x + dx, y + dy, 4.5); ink(c, '#fffaf2', 2); } };
    tulip(-46, -140, P.deco[1], -0.35); tulip(-14, -154, P.deco[0], -0.1); tulip(20, -154, P.deco[1], 0.12); tulip(50, -138, P.deco[0], 0.38);
    dots(-30, -128); dots(36, -126);
    tulip(-28, -122, '#fffaf2', -0.2); tulip(6, -128, P.deco[0], 0.02); tulip(34, -118, P.deco[1], 0.25);
    // the paper: a wide cone, its back flap lighter
    c.beginPath(); c.moveTo(-62, -112); c.quadraticCurveTo(0, -100, 62, -112); c.lineTo(16, -26); c.lineTo(-16, -26); c.closePath(); ink(c, '#e8c79a', 4);
    c.beginPath(); c.moveTo(-62, -112); c.lineTo(-10, -84); c.lineTo(16, -26); c.lineTo(-16, -26); c.closePath(); c.fillStyle = '#d9b382'; c.fill(); ink(c, null, 3);
    // ribbon and bow
    c.beginPath(); c.moveTo(-26, -64); c.lineTo(26, -64); c.lineTo(23, -52); c.lineTo(-23, -52); c.closePath(); ink(c, P.acc, 3);
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(0, -58); c.quadraticCurveTo(sx * 30, -80, sx * 28, -50); c.closePath(); ink(c, P.acc, 3); }
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(0, -56); c.lineTo(sx * 12, -30); c.lineTo(sx * 4, -34); c.closePath(); ink(c, P.acc, 2.5); }
    circ(c, 0, -58, 6); ink(c, P.acc, 3);
  };
}
function envelope(P) { // held up in both paws at chest height
  return (c) => {
    c.save(); c.translate(0, -122); c.rotate(0.06);
    c.beginPath(); c.roundRect(-46, -30, 92, 60, 6); ink(c, '#fffaf2', 4);
    c.beginPath(); c.moveTo(-44, -28); c.lineTo(0, 6); c.lineTo(44, -28); ink(c, null, 3.5);
    heartPath(c, 0, -8, 24); ink(c, P.acc, 3);
    c.restore();
  };
}
function balloon(P, ax, ay, L = 210) { // the heart balloon above the pair, its string (L long) ending at (ax, ay) in board units
  return (c) => {
    c.beginPath(); c.moveTo(ax, ay - 4); c.bezierCurveTo(ax - 22, ay - L * 0.4, ax + 22, ay - L * 0.7, ax, ay - L);
    c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
    const top = ay - L - 146;
    heartPath(c, ax, top, 150); ink(c, P.acc, 5);
    c.beginPath(); c.ellipse(ax - 38, top + 52, 10, 20, -0.6, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill();
    c.beginPath(); c.moveTo(ax - 8, top + 146); c.lineTo(ax + 8, top + 146); c.lineTo(ax + 4, top + 155); c.lineTo(ax - 4, top + 155); c.closePath(); ink(c, P.acc, 3);
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The scene, right side. box: { x0, x1, cx, gy (ground), top }. The text's right edge is box.x0.
function confetti(c, P, box, seed, n, kinds) {
  const rnd = seeded(seed);
  for (let i = 0; i < n; i++) {
    const x = box.x0 + 20 + rnd() * (box.x1 - box.x0 - 40), y = box.top + 8 + rnd() * 190, col = P.deco[Math.floor(rnd() * P.deco.length)], r = rnd() * TAU, k = kinds[Math.floor(rnd() * kinds.length)];
    c.save(); c.translate(x, y); c.rotate(r);
    if (k === 'bit') { c.beginPath(); c.roundRect(-7, -3.5, 14, 7, 2); c.fillStyle = col; c.fill(); }
    else if (k === 'dot') { circ(c, 0, 0, 5); c.fillStyle = col; c.fill(); }
    else if (k === 'star') { starPath(c, 0, 0, 11); ink(c, col, 2.5); }
    else if (k === 'heart') { heartPath(c, 0, -9, 20); ink(c, col, 2.5); }
    else if (k === 'flower') { for (let p = 0; p < 5; p++) { const a = (p * TAU) / 5; circ(c, Math.cos(a) * 6, Math.sin(a) * 6, 5.5); c.fillStyle = col; c.fill(); } circ(c, 0, 0, 4); c.fillStyle = '#f2b93f'; c.fill(); }
    else if (k === 'squig') { c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-5, -7, 0, 0); c.quadraticCurveTo(5, 7, 10, 0); c.lineWidth = 3.5; c.lineCap = 'round'; c.strokeStyle = col; c.stroke(); }
    c.restore();
  }
}
function bunting(c, P, W, k) {
  const sag = 34, y0 = 18;
  const yAt = (x) => y0 + sag * Math.sin((x / W) * Math.PI) + 6 * Math.sin((x / W) * Math.PI * 4);
  c.beginPath(); for (let x = -10; x <= W + 10; x += 8) c[x < 0 ? 'moveTo' : 'lineTo'](x, yAt(x)); c.lineWidth = 2.5; c.strokeStyle = OL; c.stroke();
  const n = Math.round(W / 64);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (W / n), y = yAt(x), col = P.deco[i % P.deco.length], w = 21;
    c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x, y + 42); c.closePath(); ink(c, col, 3);
  }
}
function ground(c, P, box, disc = true) {
  if (disc) { c.beginPath(); c.arc(box.cx, box.gy - 170, 215, 0, TAU); c.fillStyle = P.bg2; c.fill(); }
  c.beginPath(); c.ellipse(box.cx + 20, box.gy + 170, 360, 196, 0, 0, TAU); c.fillStyle = P.hill; c.fill();
  // a few tufts on the hill
  c.strokeStyle = shade(P.hill, -0.14); c.lineWidth = 3; c.lineCap = 'round';
  for (const [dx, dy] of [[-240, 6], [-200, 14], [210, 10], [250, 2]]) { c.beginPath(); c.moveTo(box.cx + dx - 6, box.gy + dy); c.lineTo(box.cx + dx - 9, box.gy + dy - 9); c.moveTo(box.cx + dx, box.gy + dy); c.lineTo(box.cx + dx, box.gy + dy - 12); c.moveTo(box.cx + dx + 6, box.gy + dy); c.lineTo(box.cx + dx + 9, box.gy + dy - 9); c.stroke(); }
}

// anniv: a ring of leaves and small flowers behind the pair
function wreath(c, P, x, y, R) {
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.lineWidth = 9; c.strokeStyle = OL; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#6d9f5c'; c.stroke();
  const N = 30;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU, side = i % 2 ? 1 : -1;
    c.save(); c.translate(x + Math.cos(a) * R, y + Math.sin(a) * R); c.rotate(a + side * 0.75);
    ell(c, 0, -15, 8, 17); ink(c, i % 3 ? '#7fae6f' : '#5f9150', 2.5); c.restore();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2, fx = x + Math.cos(a) * R, fy = y + Math.sin(a) * R, col = P.deco[i % 3 === 2 ? 4 : i % 2];
    for (let p = 0; p < 5; p++) { const b = (p * TAU) / 5 + a; circ(c, fx + Math.cos(b) * 9, fy + Math.sin(b) * 9, 8); ink(c, col, 2.5); }
    circ(c, fx, fy, 6); ink(c, '#f6d36b', 2.5);
  }
}
// a juice glass standing on the paw at (hx, hy), leaning by r
function glass(hx, hy, juice, r) {
  return (c) => {
    c.save(); c.translate(hx, hy); c.rotate(r);
    c.beginPath(); c.moveTo(8, -52); c.lineTo(22, -78); c.lineWidth = 7; c.strokeStyle = OL; c.lineCap = 'round'; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#f3a0ae'; c.stroke();
    const body = () => { c.beginPath(); c.moveTo(-15, -58); c.lineTo(15, -58); c.lineTo(12, 4); c.quadraticCurveTo(0, 8, -12, 4); c.closePath(); };
    body(); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill();
    c.save(); body(); c.clip(); c.fillStyle = juice; c.fillRect(-20, -40, 40, 50); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(-10, -36, 4, 34); c.restore();
    body(); ink(c, null, 3.5);
    c.beginPath(); c.arc(-14, -58, 10, Math.PI, TAU); c.closePath(); ink(c, '#f6d36b', 2.5);
    c.restore();
  };
}
// grad: a rolled diploma in the raised paw, a briefcase hanging from the other, the podium
function diploma(P, hx, hy) {
  return (c) => {
    c.save(); c.translate(hx, hy); c.rotate(-0.7);
    c.beginPath(); c.roundRect(-44, -10, 88, 20, 9); ink(c, '#fffaf2', 3.5);
    ell(c, 44, 0, 6, 10); ink(c, '#efe3cc', 3);
    c.beginPath(); c.rect(-6, -11, 12, 22); ink(c, P.deco[1], 3);
    c.restore();
  };
}
function briefcase(hx, hy) {
  return (c) => {
    c.beginPath(); c.moveTo(hx - 14, hy + 10); c.lineTo(hx - 14, hy - 2); c.quadraticCurveTo(hx, hy - 12, hx + 14, hy - 2); c.lineTo(hx + 14, hy + 10);
    c.lineWidth = 9; c.strokeStyle = OL; c.lineCap = 'round'; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#8a5a3c'; c.stroke();
    c.beginPath(); c.roundRect(hx - 38, hy + 8, 76, 52, 8); ink(c, '#a86f45', 4);
    c.beginPath(); c.moveTo(hx - 38, hy + 26); c.lineTo(hx + 38, hy + 26); ink(c, null, 3);
    c.beginPath(); c.roundRect(hx - 8, hy + 20, 16, 12, 3); ink(c, '#f3b73d', 2.5);
  };
}
function podium(c, P, x0, x1, top, gy, star) {
  c.beginPath(); c.roundRect(x0, top, x1 - x0, gy - top + 6, [10, 10, 0, 0]); ink(c, '#fffaf2', 4);
  c.beginPath(); c.roundRect(x0, top, x1 - x0, 16, [10, 10, 0, 0]); ink(c, shade(P.bg2, -0.05), 4);
  if (star) { starPath(c, (x0 + x1) / 2, top + 50, 20); ink(c, '#f3b73d', 3.5); }
}
// cheer: pom-poms (drawn over the paw), a megaphone at the mouth, the banner on two poles
function pompom(P, hx, hy, a, b) {
  return (c) => {
    const rnd = seeded(hx + ':' + hy);
    for (let i = 0; i < 13; i++) { const t = (i / 13) * TAU, d = i % 2 ? 23 : 15; circ(c, hx + Math.cos(t) * d, hy + Math.sin(t) * d, 15 + rnd() * 4); ink(c, i % 2 ? a : b, 2.5); }
    circ(c, hx, hy, 15); ink(c, a, 2.5);
  };
}
function megaphone(P) { // held in the right paw, the narrow end at the mouth, the bell up and out
  return (c) => {
    c.save(); c.translate(16, -190); c.rotate(-0.55);
    c.beginPath(); c.moveTo(8, 6); c.lineTo(22, 34); c.lineWidth = 12; c.strokeStyle = OL; c.lineCap = 'round'; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#fffaf2'; c.stroke();
    const bell = () => { c.beginPath(); c.moveTo(0, -9); c.lineTo(84, -32); c.quadraticCurveTo(94, 0, 84, 32); c.lineTo(0, 9); c.closePath(); };
    bell(); c.fillStyle = P.acc; c.fill();
    c.save(); bell(); c.clip(); c.fillStyle = '#fffaf2'; c.fillRect(40, -40, 14, 80); c.restore();
    bell(); ink(c, null, 4);
    ell(c, 86, 0, 8, 32); ink(c, shade(P.acc, -0.2), 4);
    c.beginPath(); c.roundRect(-6, -9, 10, 18, 3); ink(c, '#fffaf2', 3);
    c.lineWidth = 4; c.strokeStyle = OL; c.lineCap = 'round';
    for (const [r, a] of [[112, -0.35], [130, 0], [112, 0.35]]) { c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + 18), Math.sin(a) * (r + 18)); c.stroke(); }
    c.restore();
  };
}
function banner(c, P, xl, xr, top, gy) {
  for (const x of [xl, xr]) { c.beginPath(); c.moveTo(x, gy - 40); c.lineTo(x, top - 14); c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = OL; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#c9925c'; c.stroke(); circ(c, x, top - 18, 9); ink(c, P.deco[2], 3); }
  const h = 78, path = () => {
    c.beginPath(); c.moveTo(xl, top); c.quadraticCurveTo((xl + xr) / 2, top + 14, xr, top); c.lineTo(xr, top + h);
    const n = 8, w = (xr - xl) / n; for (let i = n; i > 0; i--) c.quadraticCurveTo(xl + (i - 0.5) * w, top + h + 22, xl + (i - 1) * w, top + h);
    c.closePath();
  };
  path(); c.fillStyle = '#fffaf2'; c.fill();
  c.save(); path(); c.clip(); c.fillStyle = P.deco[2]; c.fillRect(xl, top, xr - xl, 14); c.restore(); path(); ink(c, null, 4);
  c.fillStyle = P.acc; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `58px ${NAME_FONT}`; c.fillText('파이팅!', (xl + xr) / 2, top + h / 2 + 12);
}
// just: a flat sun, clouds, a café table with a cup and a flower; a mug in a paw
function sun(c, x, y, r) {
  c.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * (r + 12), y + Math.sin(a) * (r + 12)); c.lineTo(x + Math.cos(a) * (r + 28), y + Math.sin(a) * (r + 28)); c.lineWidth = 9; c.strokeStyle = OL; c.stroke(); c.lineWidth = 4.5; c.strokeStyle = '#f6c453'; c.stroke(); }
  circ(c, x, y, r); ink(c, '#f6c453', 4);
  circ(c, x - r * 0.35, y - r * 0.35, r * 0.18); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fill();
}
function cloud(c, x, y, s) {
  c.beginPath(); c.moveTo(x - 60 * s, y);
  c.arc(x - 38 * s, y - 4 * s, 24 * s, Math.PI * 0.95, Math.PI * 1.6); c.arc(x, y - 18 * s, 32 * s, Math.PI * 1.15, Math.PI * 1.9); c.arc(x + 38 * s, y - 6 * s, 22 * s, Math.PI * 1.3, Math.PI * 0.1 + TAU);
  c.lineTo(x + 60 * s, y); c.closePath(); ink(c, '#ffffff', 3.5);
}
function cafeTable(c, P, x, gy) {
  const ty = gy - 112;
  c.beginPath(); c.roundRect(x - 7, ty, 14, 108, 3); ink(c, '#b07a4c', 4);
  ell(c, x, gy - 4, 34, 7); ink(c, '#b07a4c', 4);
  // the cup: a saucer, the cup, the steam
  ell(c, x - 26, ty - 4, 26, 6); ink(c, '#fffaf2', 3);
  c.beginPath(); c.moveTo(x - 44, ty - 34); c.lineTo(x - 8, ty - 34); c.lineTo(x - 12, ty - 6); c.quadraticCurveTo(x - 26, ty, x - 40, ty - 6); c.closePath(); ink(c, '#fffaf2', 3.5);
  c.beginPath(); c.arc(x - 6, ty - 22, 8, -Math.PI / 2, Math.PI / 2); ink(c, null, 3.5);
  c.beginPath(); c.ellipse(x - 26, ty - 34, 17, 4, 0, 0, TAU); ink(c, '#a8714a', 2.5);
  c.lineWidth = 3.5; c.strokeStyle = OL; c.lineCap = 'round';
  for (const dx of [-34, -22]) { c.beginPath(); c.moveTo(x + dx, ty - 44); c.quadraticCurveTo(x + dx - 8, ty - 54, x + dx, ty - 62); c.quadraticCurveTo(x + dx + 8, ty - 70, x + dx, ty - 80); c.stroke(); }
  // the vase and one flower
  c.beginPath(); c.moveTo(x + 30, ty - 80); c.quadraticCurveTo(x + 26, ty - 50, x + 30, ty - 30); c.lineWidth = 7; c.strokeStyle = OL; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#6d9f5c'; c.stroke();
  ell(c, x + 20, ty - 52, 6, 12, -0.8); ink(c, '#7fae6f', 2.5);
  for (let p = 0; p < 5; p++) { const a = (p * TAU) / 5; circ(c, x + 30 + Math.cos(a) * 9, ty - 84 + Math.sin(a) * 9, 8); ink(c, P.deco[2], 2.5); }
  circ(c, x + 30, ty - 84, 6); ink(c, '#f6c453', 2.5);
  c.beginPath(); c.moveTo(x + 20, ty - 36); c.lineTo(x + 40, ty - 36); c.quadraticCurveTo(x + 46, ty - 14, x + 40, ty - 2); c.lineTo(x + 20, ty - 2); c.quadraticCurveTo(x + 14, ty - 14, x + 20, ty - 36); c.closePath(); ink(c, '#7fb6d9', 3.5);
  // the table top over the cup's foot
  ell(c, x, ty + 2, 74, 13); ink(c, '#d9a066', 4);
  ell(c, x, ty - 1, 66, 8); c.fillStyle = '#e6b27a'; c.fill();
}
function mug(P, hx, hy) {
  return (c) => {
    c.beginPath(); c.arc(hx + 24, hy - 14, 11, -Math.PI / 2, Math.PI / 2); c.lineWidth = 9; c.strokeStyle = OL; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#fffaf2'; c.stroke();
    c.beginPath(); c.roundRect(hx - 18, hy - 34, 40, 42, 8); ink(c, '#fffaf2', 4);
    heartPath(c, hx + 2, hy - 22, 18); c.fillStyle = P.acc; c.fill();
    c.lineWidth = 3.5; c.strokeStyle = OL; c.lineCap = 'round';
    for (const dx of [-6, 8]) { c.beginPath(); c.moveTo(hx + dx, hy - 42); c.quadraticCurveTo(hx + dx - 7, hy - 51, hx + dx, hy - 60); c.stroke(); }
  };
}
// me: a crown, the stage (a flat star burst, curtains, a valance, the floor)
function crown() {
  return (c) => {
    c.save(); c.translate(6, -290); c.rotate(0.12);
    c.beginPath(); c.moveTo(-34, 8); c.lineTo(-38, -30); c.lineTo(-18, -12); c.lineTo(0, -40); c.lineTo(18, -12); c.lineTo(38, -30); c.lineTo(34, 8); c.quadraticCurveTo(0, 16, -34, 8); c.closePath(); ink(c, '#f6c453', 4);
    for (const [x, y, col] of [[-38, -34, '#e8775c'], [0, -44, '#7fd1b9'], [38, -34, '#e8775c']]) { circ(c, x, y, 6); ink(c, col, 2.5); }
    circ(c, 0, -2, 6); ink(c, '#e8775c', 2.5);
    c.restore();
  };
}
function stage(c, P, box, D) {
  const sx = box.cx, sy = box.gy - 250;
  c.save(); c.beginPath(); c.rect(box.x0, 0, D - box.x0, box.gy - 20); c.clip();
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, b = a + TAU / 36; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * 520, sy + Math.sin(a) * 520); c.lineTo(sx + Math.cos(b) * 520, sy + Math.sin(b) * 520); c.closePath(); c.fillStyle = '#47353f'; c.fill(); }
  circ(c, sx, sy, 150); c.fillStyle = '#55414c'; c.fill();
  c.restore();
  const curtain = (x0, x1, right) => {
    c.beginPath();
    if (!right) { c.moveTo(x0, 14); c.lineTo(x1, 14); c.quadraticCurveTo(x1 - 6, 300, x1 - 30, 470); c.quadraticCurveTo(x0 + 20, 520, x0, 548); }
    else { c.moveTo(x1, 14); c.lineTo(x0, 14); c.quadraticCurveTo(x0 + 6, 300, x0 + 30, 470); c.quadraticCurveTo(x1 - 20, 520, x1, 548); }
    c.closePath(); ink(c, '#c8443f', 4);
    c.lineWidth = 3; c.strokeStyle = '#9e2f2e';
    for (let i = 1; i < 3; i++) { const x = x0 + ((x1 - x0) * i) / 3, d = right ? 14 : -14; c.beginPath(); c.moveTo(x, 30); c.quadraticCurveTo(x + d * 0.4, 240, x + d, 420); c.stroke(); }
    circ(c, right ? x0 + 30 : x1 - 30, 470, 9); ink(c, '#f6c453', 3);
  };
  curtain(box.x0 + 14, box.x0 + 76, false); curtain(D - 90, D - 14, true);
  const vx0 = box.x0 + 14, vx1 = D - 14;
  c.beginPath(); c.moveTo(vx0, 14); c.lineTo(vx1, 14); c.lineTo(vx1, 50);
  const n = 7, w = (vx1 - vx0) / n; for (let i = n; i > 0; i--) c.quadraticCurveTo(vx0 + (i - 0.5) * w, 82, vx0 + (i - 1) * w, 50);
  c.closePath(); ink(c, '#c8443f', 4);
  c.fillStyle = '#f6c453'; c.fillRect(vx0 + 2, 16, vx1 - vx0 - 4, 10);
  c.beginPath(); c.roundRect(box.x0 + 70, box.gy - 34, D - box.x0 - 170, 60, 12); ink(c, '#b9824f', 4);
  c.beginPath(); c.roundRect(box.x0 + 70, box.gy - 34, D - box.x0 - 170, 14, [12, 12, 0, 0]); ink(c, '#d49b63', 4);
}

const SCENES = {
  bday(c, P, b) {
    ground(c, P, b);
    confetti(c, P, b, 'bday', 26, ['bit', 'dot', 'squig']);
    const H = P.hood;
    friend(c, 'mouse', b.cx - 150, b.gy - 6, 0.74, { hood: H.mouse, arms: [[-110, -214], [110, -216]], eyes: 'happy', mouth: 'open', tilt: -0.1, hat: partyHat(P.deco[2], '#fffaf2', -0.25, -12) });
    friend(c, 'cat', b.cx + 150, b.gy - 6, 0.74, { hood: H.cat, arms: [[-72, -64], [100, -232]], eyes: 'wink', mouth: 'open', tilt: 0.06, holdBack: balloons(P, 100, -232) });
    friend(c, 'bear', b.cx, b.gy + 10, 0.86, { hood: H.bear, arms: [[-60, -56], [60, -56]], elbow: [6, 6], eyes: 'open', mouth: 'open', hat: partyHat(P.deco[1], P.deco[0], 0.18, 16), hold: cake(P) });
  },
  pass(c, P, b) {
    ground(c, P, b);
    confetti(c, P, b, 'pass', 18, ['star', 'bit', 'dot']);
    flyingCap(c, b.cx + 128, b.top + 46, 0.52, 0.5);
    flyingCap(c, b.cx - 40, b.top + 22, 0.42, -0.4);
    const H = P.hood;
    friend(c, 'cat', b.cx - 140, b.gy - 6, 0.74, { hood: H.cat, arms: [[-88, -186], [72, -64]], eyes: 'open', mouth: 'smile', tilt: 0.06, holdBack: flag(P, -88) });
    friend(c, 'bear', b.cx + 150, b.gy - 6, 0.76, { hood: H.bear, arms: [[-102, -238], [102, -232]], eyes: 'happy', mouth: 'open', tilt: 0.08, lift: 26 });
    friend(c, 'mouse', b.cx + 8, b.gy + 10, 0.84, { hood: H.mouse, arms: [[-60, -76], [110, -214]], eyes: 'happy', mouth: 'open', tilt: -0.05, hat: gradCap(-0.12) });
  },
  thanks(c, P, b) {
    ground(c, P, b);
    confetti(c, P, b, 'thanks', 16, ['flower', 'dot', 'flower']);
    const H = P.hood;
    friend(c, 'mouse', b.cx - 150, b.gy - 6, 0.74, { hood: H.mouse, arms: [[-34, -116, -66, -92], [34, -118, 66, -92]], eyes: 'open', mouth: 'smile', tilt: -0.08, hold: envelope(P) });
    friend(c, 'cat', b.cx + 150, b.gy - 6, 0.74, { hood: H.cat, arms: [[-72, -64], [102, -228]], eyes: 'happy', mouth: 'open', tilt: 0.1 });
    friend(c, 'bear', b.cx, b.gy + 10, 0.86, { hood: H.bear, arms: [[-32, -70, -72, -84], [32, -70, 72, -84]], eyes: 'happy', mouth: 'smile', tilt: -0.04, hold: bouquet(P) });
  },
  love(c, P, b) {
    ground(c, P, b);
    confetti(c, P, b, 'love', 14, ['heart', 'dot', 'heart']);
    const H = P.hood, s = 0.82, d = 84, ax = b.cx, ay = b.gy - 120 * s;
    balloon(P, ax, ay)(c);
    friend(c, 'cat', b.cx - d, b.gy, s, { hood: H.cat, arms: [[-102, -222], [100, -114, 78, -100]], eyes: 'happy', mouth: 'smile', tilt: 0.1 });
    friend(c, 'mouse', b.cx + d, b.gy, s, { hood: H.mouse, arms: [[-100, -110, -78, -98], [72, -64]], eyes: 'happy', mouth: 'open', tilt: -0.1 });
  },
  anniv(c, P, b) {
    ground(c, P, b, false);
    wreath(c, P, b.cx, b.gy - 232, 176);
    confetti(c, P, b, 'anniv', 10, ['heart', 'dot']);
    const H = P.hood, s = 0.8;
    friend(c, 'cat', b.cx - 98, b.gy, s, { hood: H.cat, pawsFront: true, arms: [[-72, -64], [98, -200]], eyes: 'happy', mouth: 'open', tilt: 0.08, holdBack: glass(98, -200, '#f6a23c', 0.3) });
    friend(c, 'bear', b.cx + 98, b.gy, s, { hood: H.bear, pawsFront: true, arms: [[-98, -200], [72, -64]], eyes: 'happy', mouth: 'open', tilt: -0.08, holdBack: glass(-98, -200, '#f08da0', -0.3) });
    // the clink
    c.lineWidth = 4; c.strokeStyle = P.acc; c.lineCap = 'round';
    const kx = b.cx, ky = b.gy - 262 * s;
    for (const a of [-2.3, -1.57, -0.84]) { c.beginPath(); c.moveTo(kx + Math.cos(a) * 24, ky + Math.sin(a) * 24); c.lineTo(kx + Math.cos(a) * 42, ky + Math.sin(a) * 42); c.stroke(); }
  },
  grad(c, P, b) {
    ground(c, P, b);
    confetti(c, P, b, 'grad', 22, ['bit', 'star', 'squig', 'dot']);
    flyingCap(c, b.cx - 120, b.top + 40, 0.42, -0.35);
    flyingCap(c, b.cx + 150, b.top + 70, 0.36, 0.45);
    const H = P.hood, cTop = b.gy - 96, lTop = b.gy - 58, rTop = b.gy - 30;
    podium(c, P, b.cx - 215, b.cx - 72, lTop, b.gy, false);
    podium(c, P, b.cx + 72, b.cx + 215, rTop, b.gy, false);
    podium(c, P, b.cx - 74, b.cx + 74, cTop, b.gy, true);
    friend(c, 'cat', b.cx - 145, lTop + 2, 0.7, { hood: H.cat, arms: [[-64, -60], [72, -64]], eyes: 'wink', mouth: 'open', tilt: 0.06, hold: briefcase(-64, -60) });
    friend(c, 'bear', b.cx + 145, rTop + 2, 0.7, { hood: H.bear, arms: [[-100, -232], [100, -232]], eyes: 'happy', mouth: 'open', tilt: -0.05 });
    friend(c, 'mouse', b.cx, cTop + 2, 0.72, { hood: H.mouse, arms: [[-110, -214], [110, -214]], eyes: 'happy', mouth: 'open', hat: gradCap(-0.1), holdBack: diploma(P, 110, -214) });
  },
  cheer(c, P, b) {
    ground(c, P, b);
    confetti(c, P, { ...b, top: b.top + 130 }, 'cheer', 10, ['bit', 'dot', 'squig']);
    const H = P.hood, s = 0.74, lx = b.cx - 150, rx = b.cx + 150, px = 96;
    banner(c, P, lx - px * s, rx + px * s, b.top + 74, b.gy);
    friend(c, 'cat', lx, b.gy - 6, s, { hood: H.cat, arms: [[-px, -198], [62, -80]], eyes: 'happy', mouth: 'open', tilt: 0.06, hold: pompom(P, 62, -80, P.deco[0], P.deco[2]), front: true });
    friend(c, 'bear', rx, b.gy - 6, s, { hood: H.bear, arms: [[-62, -80], [px, -198]], eyes: 'happy', mouth: 'open', tilt: -0.06, hold: pompom(P, -62, -80, P.deco[1], P.deco[4]), front: true });
    friend(c, 'mouse', b.cx, b.gy + 10, 0.82, { hood: H.mouse, arms: [[-110, -214], [50, -166, 92, -114]], eyes: 'happy', mouth: 'open', hold: megaphone(P) });
  },
  just(c, P, b) {
    sun(c, b.x1 - 70, b.top + 70, 40);
    cloud(c, b.cx - 120, b.top + 110, 1);
    cloud(c, b.cx + 40, b.top + 176, 0.72);
    ground(c, P, b, false);
    const H = P.hood;
    cafeTable(c, P, b.cx, b.gy + 4);
    friend(c, 'mouse', b.cx - 150, b.gy - 4, 0.76, { hood: H.mouse, arms: [[-34, -116, -66, -92], [34, -118, 66, -92]], eyes: 'open', mouth: 'smile', tilt: 0.08, hold: envelope(P) });
    friend(c, 'cat', b.cx + 150, b.gy - 4, 0.76, { hood: H.cat, arms: [[-40, -100, -72, -90], [102, -228]], eyes: 'happy', mouth: 'open', tilt: -0.08, hold: mug(P, -40, -100) });
  },
  me(c, P, b, g, D) {
    stage(c, P, b, D);
    confetti(c, P, { ...b, x0: b.x0 + 90, x1: b.x1 - 90, top: b.top + 60 }, 'me', 12, ['star', 'dot', 'star']);
    const kind = ({ 1: 'mouse', 2: 'cat', 3: 'bear' })[Number(g.av)] || ['mouse', 'cat', 'bear'][Math.floor(seeded('me' + (g.to || ''))() * 3)];
    friend(c, kind, b.cx - 6, b.gy - 24, 0.92, { hood: P.hood[kind], arms: kind === 'mouse' ? [[-110, -214], [110, -214]] : [[-102, -236], [102, -236]], eyes: 'happy', mouth: 'open', hat: crown() });
  },
};

// For the character sheet (index.html renderSheet): one friend, its pose, at any scale.
export function drawFriend(c, kind, x, y, s, o) { friend(c, kind, x, y, s, o); }
export const PROPS = { envelope: (P) => envelope(P) };

// ---------------------------------------------------------------------------------------------------------------------------------
// Words. fit(text, font, max, min, maxW): the biggest size that fits.
function fit(c, text, fam, max, min, maxW) {
  let s = Math.round(max);
  for (; s > min; s -= 2) { c.font = `${s}px ${fam}`; if (c.measureText(text).width <= maxW) return s; }
  return Math.round(min);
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
    const w = Math.max(wl, wr) * (/[,!?.~]$/.test(l) ? 0.9 : 1);
    if (w < bw) { bw = w; best = [l, r]; }
  });
  return best;
}
// The name split in two at the place that makes the longer half shortest (a space when there is one).
function splitName(c, name, pre = 'To. ') {
  const a = arr(name); let best = [name, ''], bw = Infinity;
  for (let i = 1; i < a.length; i++) {
    const l = a.slice(0, i).join('').trim(), r = a.slice(i).join('').trim();
    let w = Math.max(c.measureText(pre + l).width, c.measureText(r).width);
    if (a[i - 1] === ' ' || a[i] === ' ') w *= 0.7; // a space is the best place
    else if (/[A-Za-z0-9]/.test(a[i - 1]) && /[A-Za-z0-9]/.test(a[i])) w *= 1.6; // never inside a Latin word if it can be helped
    if (w < bw) { bw = w; best = [l, r]; }
  }
  return best;
}

// me: a board of one's own reads "by name" and has no From line.
function words(c, P, g, x0, x1, top, bottom, me) {
  const maxW = x1 - x0, to = arr(g.to).slice(0, 12).join('').trim() || (me ? '나' : '당신'), from = me ? '' : arr(g.from).slice(0, 12).join('').trim();
  const pre = me ? 'by' : 'To.';
  const msg = String(g.msg || '').trim() || P.hint; // an empty message shows the day's own line
  // the name: "To." small in the accent, the name big. One line from 132 down to 88, else two lines.
  const toW = (s) => { c.font = `${Math.round(s * 0.42)}px ${NAME_FONT}`; const w = c.measureText(pre + ' ').width; c.font = `${s}px ${NAME_FONT}`; return w; };
  let ns = 132, nameLines;
  for (; ns >= 88; ns -= 4) { const w = toW(ns) + c.measureText(to).width; if (w <= maxW) break; }
  if (ns >= 88) nameLines = [to];
  else {
    c.font = `100px ${NAME_FONT}`; const [l, r] = splitName(c, to, pre + ' ');
    for (ns = 100; ns > 44; ns -= 2) { const w = Math.max(toW(ns) + c.measureText(l).width, c.measureText(r).width); if (w <= maxW) break; }
    nameLines = [l, r];
  }
  // the message: one line from 44 down to 38 px, else two lines balanced at a space (40 .. 32), else cut with an ellipsis
  let ms = 44, mLines = [];
  if (msg) {
    for (; ms > 38; ms -= 2) { c.font = `${ms}px ${MSG_FONT}`; if (c.measureText(msg).width <= maxW) break; }
    c.font = `${ms}px ${MSG_FONT}`;
    if (c.measureText(msg).width > maxW) {
      mLines = null;
      for (ms = 40; ms >= 32 && !mLines; ms -= 2) { c.font = `${ms}px ${MSG_FONT}`; mLines = balanced(msg, maxW, (t) => c.measureText(t).width); }
      if (mLines) ms += 2;
      else { // up to 40 characters still fit whole: three lines, 34 .. 28 px, the ellipsis only past that
        for (ms = 34; ms >= 28; ms -= 2) { c.font = `${ms}px ${MSG_FONT}`; mLines = wrap(msg, maxW, (t) => c.measureText(t).width, 99); if (mLines.length <= 3) break; }
        ms = Math.max(ms, 28); c.font = `${ms}px ${MSG_FONT}`; mLines = wrap(msg, maxW, (t) => c.measureText(t).width, 3);
      }
    } else mLines = [msg];
  }
  const labelS = 28, fromS = 36; let gapA = 20, gapB = 22, gapC = 28;
  const nameLH = ns * 1.08, msgLH = ms * 1.36;
  const hName = nameLines.length * nameLH, hMsg = mLines.length * msgLH;
  let total = labelS + gapA + hName + (mLines.length ? gapB + hMsg : 0) + (from ? gapC + fromS : 0);
  if (total > bottom - top) { const f = Math.max(0.3, 1 - (total - (bottom - top)) / (gapA + gapB + gapC)); gapA *= f; gapB *= f; gapC *= f; total = bottom - top; }
  let y = top + Math.max(0, (bottom - top - total) / 2);
  c.textAlign = 'left'; c.textBaseline = 'middle';
  // label: a short rule and the day's words
  c.font = `${labelS}px ${NAME_FONT}`; c.fillStyle = P.acc;
  c.fillText(P.label, x0, y + labelS / 2 + 1);
  const lw = c.measureText(P.label).width;
  c.beginPath(); c.moveTo(x0 + lw + 14, y + labelS / 2); c.lineTo(Math.min(x1, x0 + lw + 90), y + labelS / 2); c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = P.acc; c.stroke();
  y += labelS + gapA;
  nameLines.forEach((line, i) => {
    let x = x0; const cy = y + nameLH / 2 + ns * 0.04;
    if (i === 0) { c.font = `${Math.round(ns * 0.42)}px ${NAME_FONT}`; c.fillStyle = P.acc; c.fillText(pre, x, cy + ns * 0.16); x += c.measureText(pre + ' ').width; }
    c.font = `${ns}px ${NAME_FONT}`; c.fillStyle = P.ink; c.fillText(line, x, cy);
    y += nameLH;
  });
  if (mLines.length) {
    y += gapB; c.font = `${ms}px ${MSG_FONT}`; c.fillStyle = P.msg;
    mLines.forEach((l) => { c.fillText(l, x0, y + msgLH / 2); y += msgLH; });
  }
  if (from) {
    y += gapC; c.font = `${fromS}px ${NAME_FONT}`;
    heartPath(c, x0 + 12, y + fromS / 2 - 11, 24); c.fillStyle = P.acc; c.fill();
    c.fillStyle = P.ink; const t = 'From. ' + from, fw = maxW - 36;
    let s = fromS; while (s > 24 && (c.font = `${s}px ${NAME_FONT}`, c.measureText(t).width > fw)) s -= 2;
    c.fillText(t, x0 + 36, y + fromS / 2 + 1);
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// g: { occ, to, msg, from, n (friends' messages, shown as a small chip when > 0), av (me only: 1 mouse, 2 cat, 3 bear; else picked
// from the name) }. opts: { share: the 1200 x 630 link card (the canvas is set to that size) with the plaza's name, brand: the name only }.
export function drawBoard(canvas, g = {}, opts = {}) {
  if (opts.share && (canvas.width !== 1200 || canvas.height !== 630)) { canvas.width = 1200; canvas.height = 630; }
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const k = H / 576, D = W / k; // design units: 576 high, D wide
  const occ = Object.hasOwn(PALETTES, String(g.occ)) ? g.occ : 'bday', P = PALETTES[occ], me = occ === 'me';
  const n = Math.max(0, Math.floor(Number(g.n) || 0));
  c.save(); c.setTransform(k, 0, 0, k, 0, 0);
  c.fillStyle = P.bg; c.fillRect(0, 0, D, 576);
  // a soft round in the corner opposite the scene
  c.fillStyle = P.blob || shade(P.bg, 0.35); circ(c, -40, 600, 170); c.fill();
  const box = { x0: D - 500, x1: D - 10, cx: D - 262, gy: 548, top: occ === 'bday' ? 96 : 40 };
  if (me) { c.save(); c.beginPath(); c.roundRect(14, 14, D - 28, 548, 22); c.clip(); } // the stage stays inside the card's edge
  SCENES[occ](c, P, box, g, D);
  if (me) c.restore();
  if (occ === 'bday') bunting(c, P, D, k);
  // the card's edge: a frame line inside the board
  c.beginPath(); c.roundRect(14, 14, D - 28, 548, 22); c.lineWidth = 3; c.strokeStyle = P.line || shade(P.bg, -0.22); c.stroke();
  const x0 = 64, x1 = box.x0 - 26;
  words(c, P, g, x0, x1, occ === 'bday' ? 104 : 56, n ? 518 : 528, me);
  // the maker's mark, small, bottom left, and the count of friends' messages after it
  c.font = `18px ${NAME_FONT}`; c.fillStyle = P.mark || shade(P.bg, -0.38); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const mark = opts.share || opts.brand ? 'WISH BOARD · 뉴욕 타임스퀘어 가상 광장' : 'WISH BOARD';
  c.fillText(mark, x0, 546);
  if (n) {
    const t = (me ? '응원 메시지 ' : '친구 메시지 ') + (n > 999 ? '999+' : n) + '개';
    const cx = x0 + c.measureText(mark).width + 14;
    c.font = `17px ${NAME_FONT}`; const w = c.measureText(t).width + 44;
    c.beginPath(); c.roundRect(cx, 524, w, 28, 14); c.fillStyle = P.acc; c.fill();
    const ink2 = me ? P.bg : '#fffaf2';
    heartPath(c, cx + 18, 530, 16); c.fillStyle = ink2; c.fill();
    c.fillStyle = ink2; c.textBaseline = 'middle'; c.fillText(t, cx + 32, 539);
  }
  c.restore();
}

// The characters every board can draw (for a font subset): Korean is whatever the sender types, so this only lists the fixed words.
export const FIXED_TEXT = Object.values(PALETTES).map((p) => p.label + p.hint).join('') + 'To.by From.WISHBOARD·뉴욕타임스퀘어가상광장합격파이팅!친구응원메시지개0123456789+…나당신';

// Loads the two families for the given words (Google Fonts serves Korean in unicode-range slices, so ask with the actual text).
export async function boardFontsReady(text = '') {
  if (typeof document === 'undefined' || !document.fonts) return;
  const t = FIXED_TEXT + text;
  await Promise.all([document.fonts.load(`40px "Jua"`, t), document.fonts.load(`40px "Gowun Dodum"`, t)]);
}
