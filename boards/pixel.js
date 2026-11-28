// 선물 전광판, direction F (레벨업 픽셀): a retro dot-graphics card. Everything is drawn on a small internal canvas (256 x 144 for the
// 1024 x 576 board, 300 x 158 for the 1200 x 630 link card: the canvas size over a whole number, 4 here) and then blown up with
// imageSmoothingEnabled = false, so every dot is a square and what reads at 256 x 144 reads the same from across the plaza.
//   drawBoard(canvas, { occ, to, msg, from, n, av }, { share, brand })
// The titles are a 5 x 7 bitmap font defined below (no font file). The Korean words (name, message, From) are Do Hyeon (SIL OFL 1.1),
// painted at the internal size and cut at an alpha threshold so they come out as hard dots too. Load it first (boardFontsReady).
// The plaza's three friends (mouse, cat, bear in hoodies, presence av 1/2/3) are 24 x 24 sprites built in code from a few shapes.
// Our own characters and art only. Canvas 2D, no images, no DOM beyond scratch canvases, deterministic (no Math.random, no clock).

export const KO_FONT = '"Do Hyeon", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';

// The eight colours. o night, n navy, s sky, p pink, y yellow, g green, w white, r grey-violet.
export const COLORS = Object.freeze({ o: '#1A1A3A', n: '#2D2A6E', s: '#3EC6E0', p: '#FF5C8A', y: '#FFD23F', g: '#4CD964', w: '#F4F4F4', r: '#5B5F7A' });
// The friends' own fur (from the plaza models; the only colours outside the eight): fur, dark fur, inner ear, muzzle, nose.
const FUR = {
  mouse: { f: '#C9CEE4', d: '#9AA1C4', i: '#FF9DB8', m: '#F4F4F4', k: '#FF5C8A' },
  cat: { f: '#F6A95E', d: '#D27A33', i: '#FF9DB8', m: '#FFF3E2', k: '#FF5C8A' },
  bear: { f: '#E0BD8E', d: '#B78C5C', i: '#F2A59A', m: '#FFF3E2', k: '#1A1A3A' },
};
const KINDS = ['mouse', 'cat', 'bear']; // av 1, 2, 3

// Each day: the pixel title, the Korean tab on the dialogue box, the empty-message line (giftrules OCCASIONS hint), the accent,
// the prop over the friends, the friends' hoodies (mouse, bear, cat) and what the bottom bar shows.
export const DAYS = Object.freeze({
  bday: { title: 'LEVEL UP!', head: '생일 축하해요', hint: '태어나 줘서 고마워!', acc: 'y', prop: 'cake', hood: 'psg', bar: 'max' },
  anniv: { title: 'SAVE POINT', head: '기념일 축하해요', hint: '함께라서 행복해', acc: 'p', prop: 'floppy', hood: 'ysg' },
  love: { title: '♥ GET!', head: '많이 사랑해요', hint: '항상 고마워, 사랑해', acc: 'p', prop: 'heart', hood: 'syp' },
  pass: { title: 'STAGE CLEAR', head: '합격 축하해요', hint: '고생 많았어, 정말 축하해!', acc: 'g', prop: 'trophy', hood: 'ygs' },
  grad: { title: 'NEW CHAPTER', head: '전직 완료! 졸업·승진', hint: '새 출발을 응원해!', acc: 's', prop: 'book', hood: 'gsy' },
  cheer: { title: 'POWER UP', head: '언제나 응원해요', hint: '넌 할 수 있어!', acc: 'g', prop: 'battery', hood: 'pys', bar: 'hp' },
  just: { title: 'NEW QUEST', head: '그냥 생각나서', hint: '오늘도 좋은 하루 보내', acc: 's', prop: 'letter', hood: 'ypg' },
  thanks: { title: 'ITEM GET', head: '아이템 획득: 고마움', hint: '덕분에 행복했어, 고마워!', acc: 'y', prop: 'gift', hood: 'gps' },
  me: { title: 'PLAYER 1', head: '오늘의 주인공', hint: '오늘의 나를 응원해요', acc: 'y', prop: null, hood: 'psg' },
});

const arr = (s) => Array.from(String(s ?? ''));
function seeded(seed) { let h = 2166136261 >>> 0; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function canvasOf(w, h) {
  w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h); // a worker
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d', { willReadFrequently: true }); return cv;
}
const rect = (c, x, y, w, h, col) => { c.fillStyle = COLORS[col] || col; c.fillRect(x, y, w, h); };

// A small cache with a cap (static layers, glyph masks, tinted copies).
function lru(max) {
  const m = new Map();
  return (key, make) => { let v = m.get(key); if (v) { m.delete(key); m.set(key, v); return v; } v = make(); m.set(key, v); if (m.size > max) m.delete(m.keys().next().value); return v; };
}
const cacheStatic = lru(24), cacheMask = lru(400), cacheTint = lru(600);

// ---------------------------------------------------------------------------------------------------------------------------------
// The bitmap font: 7 rows, most glyphs 5 wide, a few narrower. One dot of space between glyphs.
const G = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'], D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'], H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'], J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'], L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'], N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'], X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'], Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'], 1: ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'], 3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'], 5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'], 7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'], 9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '!': ['#', '#', '#', '#', '#', '.', '#'], '.': ['.', '.', '.', '.', '.', '.', '#'], ':': ['.', '#', '.', '.', '.', '#', '.'],
  ',': ['..', '..', '..', '..', '..', '.#', '#.'], '-': ['...', '...', '...', '###', '...', '...', '...'], '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'], '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  "'": ['#', '#', '.', '.', '.', '.', '.'], ' ': ['..', '..', '..', '..', '..', '..', '..'], '·': ['.', '.', '.', '#', '.', '.', '.'],
  '♥': ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'],
  '★': ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '#.....#'],
};
const glyph = (ch) => G[ch] || G[String(ch).toUpperCase()] || G['?'];
// width in internal pixels of `text` at dot scale s
function bitW(text, s) { let w = 0; const a = arr(text); a.forEach((ch, i) => { w += glyph(ch)[0].length * s + (i < a.length - 1 ? s : 0); }); return w; }
// a white mask of the text (alpha 0 / 255)
function bitMask(text, s) {
  return cacheMask('b|' + s + '|' + text, () => {
    const cv = canvasOf(bitW(text, s), 7 * s), c = cv.getContext('2d'); c.fillStyle = '#fff';
    let x = 0;
    for (const ch of arr(text)) { const gl = glyph(ch); gl.forEach((row, y) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') c.fillRect(x + i * s, y * s, s, s); }); x += gl[0].length * s + s; }
    return cv;
  });
}

// Korean (or any) text as hard dots: painted at the internal size, then every pixel at or over the threshold is kept whole.
// Returned mask is white; its height is round(px * 1.5) with the text's middle on the canvas's middle.
let measureCtx = null, fontEpoch = 0; // fontEpoch moves on when boardFontsReady has loaded more faces, so cached words are redrawn
function ctxM() { if (!measureCtx) measureCtx = canvasOf(8, 8).getContext('2d'); return measureCtx; }
function koW(text, px) { const c = ctxM(); c.font = `${px}px ${KO_FONT}`; return Math.ceil(c.measureText(text).width); }
function koMask(text, px) {
  return cacheMask('k|' + fontEpoch + '|' + px + '|' + text, () => {
    const w = koW(text, px) + 4, h = Math.round(px * 1.5), cv = canvasOf(w, h), c = cv.getContext('2d', { willReadFrequently: true });
    c.font = `${px}px ${KO_FONT}`; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(text, 2, Math.round(h / 2));
    const im = c.getImageData(0, 0, cv.width, cv.height), d = im.data;
    for (let i = 3; i < d.length; i += 4) { const on = d[i] >= 104; d[i - 3] = d[i - 2] = d[i - 1] = 255; d[i] = on ? 255 : 0; }
    c.putImageData(im, 0, 0);
    // trim the empty columns at both ends so a placed word starts at its first dot
    let x0 = 0, x1 = cv.width - 1;
    const colOn = (x) => { for (let y = 0; y < cv.height; y++) if (d[(y * cv.width + x) * 4 + 3]) return true; return false; };
    while (x0 < x1 && !colOn(x0)) x0++;
    while (x1 > x0 && !colOn(x1)) x1--;
    const out = canvasOf(x1 - x0 + 1, h); out.getContext('2d').drawImage(cv, -x0, 0);
    return out;
  });
}
const ids = new WeakMap(); let nextId = 1;
function tint(mask, col) {
  if (!ids.has(mask)) ids.set(mask, nextId++);
  return cacheTint(ids.get(mask) + '|' + col, () => {
    const cv = canvasOf(mask.width, mask.height), c = cv.getContext('2d');
    c.drawImage(mask, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = COLORS[col] || col; c.fillRect(0, 0, cv.width, cv.height);
    return cv;
  });
}
// stamp a mask: an outline ring (4-neighbour, 1 dot), a drop shadow, then the fill
function stamp(c, mask, x, y, col, o = {}) {
  x = Math.round(x); y = Math.round(y);
  if (o.shadow) { const [dx, dy, sc] = o.shadow; c.drawImage(tint(mask, sc), x + dx, y + dy); if (o.outline) for (const [ax, ay] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) c.drawImage(tint(mask, sc), x + dx + ax, y + dy + ay); }
  if (o.outline) { const t = tint(mask, o.outline); for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.drawImage(t, x + ax, y + ay); }
  c.drawImage(tint(mask, col), x, y);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Sprites. A grid of characters; a palette maps each character to a colour ('.' is empty).
function gridCanvas(rows, pal) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length)), cv = canvasOf(w, h), c = cv.getContext('2d');
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const col = pal[row[x]]; if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); } } });
  return cv;
}
function blit(c, cv, x, y, s = 1) { c.imageSmoothingEnabled = false; c.drawImage(cv, Math.round(x), Math.round(y), cv.width * s, cv.height * s); }

// The friends, built from shapes on a 24 x 24 grid, each part outlined where it meets what is behind it.
function friendGrid(kind, pose, eyes) {
  const W = 24, H = 24, g = Array.from({ length: H }, () => Array(W).fill('.'));
  const paint = (tests, ch, outline = true) => {
    const m = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (tests.some((t) => t(x + 0.5, y + 0.5))) m[y * W + x] = 1;
    if (outline) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (m[i]) continue;
      if ((x > 0 && m[i - 1]) || (x < W - 1 && m[i + 1]) || (y > 0 && m[i - W]) || (y < H - 1 && m[i + W])) g[y][x] = 'o';
    }
    for (let i = 0; i < W * H; i++) if (m[i]) g[(i / W) | 0][i % W] = ch;
  };
  const E = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const R = (x0, y0, x1, y1) => (x, y) => x > x0 && x < x1 + 1 && y > y0 && y < y1 + 1;
  const S = (pts, r) => (x, y) => { for (let k = 1; k < pts.length; k++) { const [ax, ay] = pts[k - 1], [bx, by] = pts[k], dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - ax - t * dx, y - ay - t * dy) <= r) return true; } return false; };
  const T = (a, b, cc) => (x, y) => { const s1 = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]), s2 = (cc[0] - b[0]) * (y - b[1]) - (cc[1] - b[1]) * (x - b[0]), s3 = (a[0] - cc[0]) * (y - cc[1]) - (a[1] - cc[1]) * (x - cc[0]); return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0); };
  const M = (t) => [t, (x, y) => t(24 - x, y)];
  const set = (pts, ch) => { for (const [x, y] of pts) if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; };
  const mset = (pts, ch) => set(pts.concat(pts.map(([x, y]) => [23 - x, y])), ch);
  // pose: 'yay' both paws up beside the head, 'waveL' / 'waveR' one paw up on that side (the other down), 'down' both down
  const upL = S([[8.6, 16.4], [4.6, 13.2], [3.0, 11.2]], 1.2), dnL = S([[8.4, 16.6], [6.6, 19.2]], 1.2);
  const pawUpL = E(2.7, 10.4, 1.65, 1.65), pawDnL = E(6.2, 19.8, 1.55, 1.45);
  const mx = (t) => (x, y) => t(24 - x, y);
  const left = pose === 'yay' || pose === 'waveL' ? 'up' : 'down', right = pose === 'yay' || pose === 'waveR' ? 'up' : 'down';
  const armL = left === 'up' ? upL : dnL, armR = mx(right === 'up' ? upL : dnL);
  const pawL = left === 'up' ? pawUpL : pawDnL, pawR = mx(right === 'up' ? pawUpL : pawDnL);
  // tail
  if (kind === 'mouse') paint([S([[15.5, 20.2], [19.2, 20.4], [21.0, 18.2], [20.4, 15.8]], 0.62)], 'i');
  if (kind === 'cat') { paint([S([[15, 19.6], [19.4, 18.8], [20.8, 15.4], [20.4, 12.6]], 1.1)], 'f'); paint([E(20.4, 12.4, 1.2, 1.4)], 'd', false); }
  if (kind === 'bear') paint([E(16.6, 19.4, 1.7, 1.7)], 'f');
  // ears
  if (kind === 'mouse') { paint(M(E(5.5, 4.6, 3.5, 3.5)), 'f'); paint(M(E(5.4, 4.5, 2.0, 2.0)), 'i', false); }
  if (kind === 'cat') { paint(M(T([5.0, 9.4], [5.6, 2.0], [11.2, 5.6])), 'f'); paint(M(T([6.4, 7.6], [6.6, 4.2], [9.4, 6.0])), 'i', false); }
  if (kind === 'bear') { paint(M(E(6.4, 5.6, 2.6, 2.6)), 'f'); paint(M(E(6.4, 5.7, 1.3, 1.3)), 'i', false); }
  // legs
  paint([R(9, 20, 10, 22), R(13, 20, 14, 22)], 'f');
  // arms, body and the hood's collar as one hoodie
  paint([armL, armR, R(8, 15, 15, 20), E(12, 15.6, 5.4, 1.7)], 'h');
  paint([pawL, pawR], 'f');
  // head
  paint([E(12, 10.5, 7.3, 5.9)], 'f');
  if (kind === 'cat') set([[11, 5], [12, 5], [11, 6], [12, 6], [8, 6], [15, 6]], 'd');
  // muzzle, nose, mouth
  paint([E(12, 13.1, kind === 'bear' ? 2.9 : 2.4, kind === 'bear' ? 1.8 : 1.5)], 'm', false);
  set([[11, 12], [12, 12]], 'k');
  set([[11, 13], [12, 13]], kind === 'bear' ? 'o' : 'm');
  if (kind !== 'bear') set([[11, 14], [12, 14]], 'o');
  // eyes and cheeks
  if (eyes === 'happy') mset([[8, 11], [9, 10], [10, 11]], 'o');
  else if (eyes === 'wink') { set([[9, 10], [9, 11]], 'o'); set([[13, 11], [14, 10], [15, 11]], 'o'); }
  else mset([[9, 10], [9, 11]], 'o');
  mset([[6, 12], [7, 12]], 'c');
  // drawstrings
  mset([[10, 16], [10, 17]], 'w');
  return g.map((r) => r.join(''));
}
function friendCanvas(kind, hood, pose = 'yay', eyes = 'happy') {
  return cacheMask('f|' + kind + hood + pose + eyes, () => {
    const F = FUR[kind];
    return gridCanvas(friendGrid(kind, pose, eyes), { o: COLORS.o, f: F.f, d: F.d, i: F.i, m: F.m, k: F.k, h: COLORS[hood], c: COLORS.p, w: COLORS.w });
  });
}

// Props, 16 x 16, drawn at 3 dots per sprite pixel.
const PROPS = {
  cake: [
    '....w..ww..w....',
    '....y..yy..y....',
    '....s..pp..s....',
    '....s..pp..s....',
    '..oooooooooooo..',
    '.owwwwwwwwwwwwo.',
    '.owpwwpwwpwwpwo.',
    '.oppppppppppppo.',
    '.oppyppyyppyppo.',
    '.oppppppppppppo.',
    '.oooooooooooooo.',
    'orrrrrrrrrrrrrro',
    '.oooooooooooooo.',
  ],
  trophy: [
    '...oooooooooo...',
    '.ooowyyyyyyyooo.',
    'o..owyyyyyyyo..o',
    'o..owyyywyyyo..o',
    '.o.oyyywwwyyo.o.',
    '..ooyyyywyyyoo..',
    '...oyyyyyyyyo...',
    '....oyyyyyyo....',
    '.....ooyyoo.....',
    '......oyyo......',
    '......oyyo......',
    '.....ooyyoo.....',
    '....oyyyyyyo....',
    '...onnnnnnnno...',
    '...onnwwwwnno...',
    '...oooooooooo...',
  ],
  heart: [
    '..oooo....oooo..',
    '.oppppo..oppppo.',
    'oppwwppooppppppo',
    'oppwpppppppppppo',
    'oppppppppppppppo',
    'oppppppppppppppo',
    '.oppppppppppppo.',
    '..oppppppppppo..',
    '...oppppppppo...',
    '....oppppppo....',
    '.....oppppo.....',
    '......oppo......',
    '.......oo.......',
  ],
  book: [
    '.oooo......oooo.',
    'owwwwoo..oowwwwo',
    'owwwwwwoowwwwwwo',
    'owrrrrwoowrrrrwo',
    'owwwwwwoowwwwwwo',
    'owrrrrwoowrrrwwo',
    'owwwwwwoowwwwwwo',
    'owrrrwwoowrrrrwo',
    'owwwwwwoowwwwwwo',
    'osssssssssssssso',
    '.oooooooooooooo.',
  ],
  floppy: [
    '.oooooooooooo...',
    '.ossrrrrrrssso..',
    '.ossrrnnrrsssso.',
    '.ossrrnnrrsssso.',
    '.ossrrrrrrsssso.',
    '.osssssssssssso.',
    '.osswwwwwwwwsso.',
    '.osswppwwppwsso.',
    '.osswppppppwsso.',
    '.osswwppppwwsso.',
    '.osswwwppwwwsso.',
    '.osswwwwwwwwsso.',
    '.osssssssssssso.',
    '.oooooooooooooo.',
  ],
  battery: [
    '......wwww......',
    '...wwwwwwwwww...',
    '...wnnnnnnnnw...',
    '...wnyyyyyynw...',
    '...wnyyyyyynw...',
    '...wnnnnnnnnw...',
    '...wnggggggnw...',
    '...wnggggggnw...',
    '...wnnnnnnnnw...',
    '...wnggggggnw...',
    '...wnggggggnw...',
    '...wnnnnnnnnw...',
    '...wnggggggnw...',
    '...wnggggggnw...',
    '...wnnnnnnnnw...',
    '...wwwwwwwwww...',
  ],
  letter: [
    'oooooooooooooooo',
    'oowwwwwwwwwwwwoo',
    'owowwwwwwwwwwowo',
    'owwowwwwwwwwowwo',
    'owwwowwwwwwowwwo',
    'owwwwowwwwowwwwo',
    'owwwwwoppowwwwwo',
    'owwwwwppppwwwwwo',
    'owwwwwwppwwwwwwo',
    'owwwwwwwwwwwwwwo',
    'oooooooooooooooo',
  ],
  gift: [
    '..ooo......ooo..',
    '.oyyyo....oyyyo.',
    '.oyyyyooooyyyyo.',
    '..oooyyyyyyooo..',
    'oooooooyyooooooo',
    'oppppppyyppppppo',
    'oooooooyyooooooo',
    '.osssssyyssssso.',
    '.osssssyyssssso.',
    '.osssssyyssssso.',
    '.osssssyyssssso.',
    '.osssssyyssssso.',
    '.osssssyyssssso.',
    '.oooooooooooooo.',
  ],
};
const PAL8 = { ...COLORS };
// little icons: coin, star, heart, sparkle, up arrow
const ICONS = {
  coin: ['..ooo..', '.oyyyo.', 'oywyyyo', 'oywyyyo', 'oyyyyyo', '.oyyyo.', '..ooo..'],
  star: ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '.yy.yy.', 'y.....y'],
  heart: ['.pp.pp.', 'pwppppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...'],
  spark: ['..w..', '..w..', 'ww.ww', '..w..', '..w..'],
  dot: ['w'],
  up: ['..g..', '.ggg.', 'ggggg', '.ggg.', '.ggg.'],
};
const spriteOf = (name, rows) => cacheMask('s|' + name, () => gridCanvas(rows, PAL8));


// ---------------------------------------------------------------------------------------------------------------------------------
// Korean words. 20 dots and up go on the dot grid itself; smaller ones go on a grid twice as fine (half a dot), where Hangul keeps
// its strokes apart (a 15-dot 축 on the dot grid closes up into a block).
const FINE_AT = 20;
function koWidth(text, px) { return px >= FINE_AT ? koW(text, px) : koW(text, Math.round(px * 2)) / 2; }
function koPut(c, f, text, px, x, cy, col, o = {}) {
  if (px >= FINE_AT) { const m = koMask(text, px); stamp(c, m, x, Math.round(cy - m.height / 2), col, o); return m.width; }
  const m = koMask(text, Math.round(px * 2)); stamp(f, m, Math.round(x * 2), Math.round(cy * 2 - m.height / 2), col, o); return m.width / 2;
}

// Layout, from the internal size (IW x IH: 256 x 144 for the board, 300 x 158 for the link card).
function layout(IW, IH) {
  const colW = IW >= 290 ? 118 : 108, M = 6;
  const box = { x0: M, x1: IW - colW - 2, y0: 33, y1: IH - 30 };
  const col = { x0: IW - colW, x1: IW - 4, cx: Math.round(IW - colW / 2 - 2) };
  return { IW, IH, colW, M, titleY: 5, box, col, foot: IH - 3, strip: { y0: box.y1 + 3, y1: IH - 3 } };
}
const tabOf = (D) => ({ w: Math.ceil(koWidth(D.head, 11)) + 12 });

// The fixed layers (dot grid and fine grid): sky, skyline, frame bulbs, title, box and its tab, the prop with its burst, the friends.
// Cached per day, size and (for me) the friend.
function fixedLayer(occ, IW, IH, av) {
  return cacheStatic(occ + '|' + IW + 'x' + IH + '|' + av + '|' + fontEpoch, () => {
    const D = DAYS[occ], L = layout(IW, IH), cv = canvasOf(IW, IH), c = cv.getContext('2d'), fv = canvasOf(IW * 2, IH * 2), f = fv.getContext('2d');
    const rnd = seeded('F|' + occ + IW), acc = D.acc, me = occ === 'me', b = L.box;
    c.imageSmoothingEnabled = false;
    // night sky and stars
    rect(c, 0, 0, IW, IH, 'o');
    for (let i = 0; i < 80; i++) { const x = (rnd() * IW) | 0, y = (rnd() * (IH - 20)) | 0; rect(c, x, y, 1, 1, rnd() < 0.3 ? 'w' : 'r'); }
    for (let i = 0; i < 3; i++) { const x = (b.x1 + 6 + rnd() * (L.colW - 16)) | 0, y = (34 + rnd() * 40) | 0; blit(c, spriteOf('spark', ICONS.spark), x, y); }
    // a skyline behind the friends: navy blocks with a few lit windows
    let x = L.col.x0 - 10;
    while (x < IW) {
      const w = 9 + ((rnd() * 14) | 0), h = 12 + ((rnd() * 26) | 0);
      rect(c, x, IH - h, w - 1, h, 'n');
      for (let wy = IH - h + 3; wy < IH - 4; wy += 4) for (let wx = x + 2; wx < x + w - 3; wx += 3) if (rnd() < 0.25) rect(c, wx, wy, 1, 2, rnd() < 0.4 ? 'y' : 'r');
      x += w;
    }
    // the frame: a navy edge with marquee bulbs, accent and white by turns
    rect(c, 0, 0, IW, 2, 'n'); rect(c, 0, IH - 2, IW, 2, 'n'); rect(c, 0, 0, 2, IH, 'n'); rect(c, IW - 2, 0, 2, IH, 'n');
    let k = 0;
    for (let bx = 4; bx < IW - 3; bx += 6, k++) { const bc = k % 2 ? 'w' : acc; rect(c, bx, 0, 2, 2, bc); rect(c, bx, IH - 2, 2, 2, bc); }
    for (let by = 6; by < IH - 5; by += 6, k++) { const bc = k % 2 ? 'w' : acc; rect(c, 0, by, 2, 2, bc); rect(c, IW - 2, by, 2, 2, bc); }

    const cx = L.col.cx;
    if (!me) {
      // a ray burst, the day's prop at 3 dots a pixel, pickups around it
      const cy = Math.round((L.box.y0 + L.foot - 44) / 2) - 1, R0 = 31;
      for (let y = cy - R0; y <= cy + R0; y++) for (let xx = cx - R0; xx <= cx + R0; xx++) {
        const dx = xx + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy); if (d > R0) continue;
        const a = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2);
        if (Math.floor(a * 16) % 2 === 0 || d < 14) rect(c, xx, y, 1, 1, 'n');
      }
      const P = spriteOf(D.prop, PROPS[D.prop]);
      blit(c, P, cx - (P.width * 3) / 2, cy - Math.round((P.height * 3) / 2), 3);
      const deco = { bday: ['star', 'coin', 'spark', 'up'], anniv: ['heart', 'spark', 'star', 'heart'], love: ['heart', 'spark', 'spark', 'heart'], pass: ['star', 'coin', 'spark', 'star'],
        grad: ['star', 'spark', 'up', 'spark'], cheer: ['up', 'spark', 'spark', 'up'], just: ['spark', 'star', 'heart', 'spark'], thanks: ['coin', 'heart', 'spark', 'coin'] }[occ];
      const spots = [[-R0 - 6, -R0 + 8], [R0 - 2, -R0 + 4], [-R0 - 8, 6], [R0, 4]];
      deco.forEach((nm, i) => { const s = spriteOf(nm, ICONS[nm]); blit(c, s, cx + spots[i][0], cy + spots[i][1]); });
      if (occ === 'just') { const ex = bitMask('!', 2); stamp(c, ex, cx - 1, cy - 17 - 18, 'y', { outline: 'o' }); }
      if (occ === 'cheer') { const pl = bitMask('+', 1); stamp(c, pl, cx + 19, cy - 20, 'y', { outline: 'o' }); stamp(c, pl, cx - 26, cy - 14, 'g', { outline: 'o' }); }
      // the three friends at 2 dots a pixel: the mouse and the cat a step back, the bear in front
      const hoods = arr(D.hood);
      blit(c, friendCanvas('mouse', hoods[0], 'waveL', 'happy'), cx - 30 - 24, L.foot - 53, 2);
      blit(c, friendCanvas('cat', hoods[2], 'waveR', 'wink'), cx + 30 - 24, L.foot - 53, 2);
      blit(c, friendCanvas('bear', hoods[1], 'yay', 'open'), cx - 24, L.foot - 45, 2);
    } else {
      // the player card: the chosen friend at 3 dots a pixel under a spotlight, 1P on top, three hearts below
      const kind = KINDS[av - 1] || 'mouse', x0 = L.col.x0, x1 = L.col.x1, y0 = b.y0, y1 = L.foot;
      rect(c, x0, y0, x1 - x0, y1 - y0, 'w'); rect(c, x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, 'o');
      for (const [px, py] of [[x0, y0], [x1 - 1, y0], [x0, y1 - 1], [x1 - 1, y1 - 1]]) rect(c, px, py, 1, 1, 'o');
      const mid = (x0 + x1) / 2;
      for (let y = y0 + 3; y < y1 - 3; y++) {
        const hw = Math.round(8 + (y - y0) * 0.34);
        for (let xx = Math.round(mid - hw); xx < Math.round(mid + hw); xx++) if (xx > x0 + 2 && xx < x1 - 2) rect(c, xx, y, 1, 1, 'n');
      }
      rect(c, x0 + 2, y1 - 14, x1 - x0 - 4, 1, acc);
      const tag = bitMask('1P', 1); rect(c, x0 + 5, y0 + 10, tag.width + 6, 11, acc); stamp(c, tag, x0 + 8, y0 + 12, 'o');
      blit(c, friendCanvas(kind, 'p', 'waveR', 'open'), mid - 36, y1 - 14 - 70, 3);
      const hs = spriteOf('heart', ICONS.heart);
      for (let i = 0; i < 3; i++) blit(c, hs, mid - 14 + i * 10, y1 - 10);
      blit(c, spriteOf('star', ICONS.star), x1 - 14, y0 + 12);
      blit(c, spriteOf('spark', ICONS.spark), x0 + 8, y0 + 30); blit(c, spriteOf('spark', ICONS.spark), x1 - 16, y0 + 42);
    }

    // the title: big dots in the accent, a night outline, a navy shadow, a white glint on the top row
    let ts = 3; while (ts > 1 && bitW(D.title, ts) > IW - 24) ts--;
    const tm = bitMask(D.title, ts), tx = Math.round((IW - tm.width) / 2), ty = L.titleY;
    stamp(c, tm, tx, ty, acc, { outline: 'o', shadow: [0, 2, 'n'] });
    c.save(); c.beginPath(); c.rect(tx, ty, tm.width, ts); c.clip(); c.drawImage(tint(tm, 'w'), tx, ty); c.restore();
    { const sp = spriteOf('spark', ICONS.spark); blit(c, sp, tx - 11, ty + 3); blit(c, sp, tx + tm.width + 6, ty + 11); }

    // the dialogue box: navy with a 2-dot white border, a dot cut at each corner, a night line inside the top
    rect(c, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, 'w');
    rect(c, b.x0 + 2, b.y0 + 2, b.x1 - b.x0 - 4, b.y1 - b.y0 - 4, 'n');
    for (const [px, py] of [[b.x0, b.y0], [b.x1 - 1, b.y0], [b.x0, b.y1 - 1], [b.x1 - 1, b.y1 - 1]]) rect(c, px, py, 1, 1, 'o');
    rect(c, b.x0 + 2, b.y0 + 2, b.x1 - b.x0 - 4, 1, 'o');
    // the day's tab on the top border
    const tw = tabOf(D).w;
    rect(c, b.x0 + 6, b.y0 - 6, tw, 13, 'o'); rect(c, b.x0 + 7, b.y0 - 5, tw - 2, 11, acc);
    koPut(c, f, D.head, 11, b.x0 + 13, b.y0 + 0.5, 'o');
    return { coarse: cv, fine: fv };
  });
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Line breaks: at the space that balances two lines best; else character by character with … past the last line.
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
function wrap(text, maxW, measure, lines) {
  const out = []; let cur = '';
  for (const ch of arr(text)) {
    const t = cur + ch;
    if (cur && measure(t) > maxW) {
      const sp = cur.lastIndexOf(' ');
      if (sp > 0 && ch !== ' ' && measure(cur.slice(sp + 1) + ch) <= maxW) { out.push(cur.slice(0, sp)); cur = cur.slice(sp + 1) + ch; } else { out.push(cur.trimEnd()); cur = ch === ' ' ? '' : ch; }
    } else cur = t;
  }
  if (cur) out.push(cur);
  if (out.length <= lines) return out;
  const keep = out.slice(0, lines); let last = arr(keep[lines - 1]);
  while (last.length && measure(last.join('') + '…') > maxW) last.pop();
  keep[lines - 1] = last.join('').trimEnd() + '…';
  return keep;
}
function splitName(name, measure, preW) {
  const a = arr(name); let best = [name, ''], bw = Infinity;
  for (let i = 1; i < a.length; i++) {
    const l = a.slice(0, i).join('').trim(), r = a.slice(i).join('').trim();
    if (!l || !r) continue;
    let w = Math.max(preW + measure(l), measure(r));
    if (a[i - 1] === ' ' || a[i] === ' ') w *= 0.75;
    else if (/[A-Za-z0-9]/.test(a[i - 1]) && /[A-Za-z0-9]/.test(a[i])) w *= 1.6;
    if (w < bw) { bw = w; best = [l, r]; }
  }
  return best;
}

// Inside the box: TO. (or BY) and the name, big; the message under it with a ▶ after its last line.
function words(c, f, L, D, g, me) {
  const b = L.box, ix0 = b.x0 + 9, ix1 = b.x1 - 8, maxW = ix1 - ix0, top = b.y0 + 9, bottom = b.y1 - 5, room = bottom - top;
  const name = arr(g.to).slice(0, 12).join('').trim() || (me ? '나' : '당신');
  const msg = String(g.msg ?? '').replace(/\s+/g, ' ').trim() || D.hint;
  const pre = bitMask(me ? 'BY' : 'TO.', 2), preW = pre.width + 5;
  const mw = (px) => (t) => koWidth(t, px);
  // the name: one line 32 .. 20 dots, then two lines 22 .. 12
  const names = [];
  for (let s = 32; s >= 20; s--) if (preW + koWidth(name, s) <= maxW) names.push({ lines: [name], s });
  for (let s = 22; s >= 12; s--) { const [l, r] = splitName(name, mw(s), preW); if (r && preW + koWidth(l, s) <= maxW && koWidth(r, s) <= maxW) names.push({ lines: [l, r], s }); }
  if (!names.length) names.push({ lines: wrap(name, maxW - preW, mw(12), 2), s: 12 });
  names.forEach((nn) => { nn.lh = Math.round(nn.s * (nn.s >= FINE_AT ? 1.02 : 1.08)); nn.h = nn.lines.length * nn.lh; });
  // the message (fine grid, half-dot steps): one line 16 .. 11, two lines 15 .. 10, three lines 13 .. 9
  const msgs = [], room2 = maxW - 7;
  for (let s = 16; s >= 11; s -= 0.5) if (koWidth(msg, s) <= room2) msgs.push({ lines: [msg], s });
  for (let s = 15; s >= 10; s -= 0.5) { const two = balanced(msg, room2, mw(s)) || (() => { const w = wrap(msg, room2, mw(s), 99); return w.length === 2 ? w : null; })(); if (two) msgs.push({ lines: two, s }); }
  for (let s = 13; s >= 9; s -= 0.5) { const w = wrap(msg, room2, mw(s), 99); if (w.length <= 3) msgs.push({ lines: w, s }); }
  msgs.push({ lines: wrap(msg, room2, mw(9), 3), s: 9 });
  msgs.forEach((m) => { m.lh = Math.round(m.s * 1.25 * 2) / 2; m.h = m.lines.length * m.lh; });
  // the first pair that fits, the message kept at 12 if it can be, then 11, 10, 9
  const gap = 5;
  let pick = null;
  for (const minM of [12, 11, 10, 9]) {
    for (const nm of names) { const m = msgs.find((mm) => mm.s >= minM && nm.h + gap + mm.h <= room); if (m) { pick = [nm, m]; break; } }
    if (pick) break;
  }
  if (!pick) pick = [names[names.length - 1], msgs[msgs.length - 1]];
  const [nm, ms] = pick;
  let y = top + Math.max(0, Math.floor((room - nm.h - gap - ms.h) / 2));
  nm.lines.forEach((line, i) => {
    const cy = y + nm.lh / 2;
    if (i === 0) stamp(c, pre, ix0, Math.max(top - 1, Math.round(cy + Math.min(nm.s, 26) * 0.34 - pre.height)), D.acc, { shadow: [1, 1, 'o'] });
    koPut(c, f, line, nm.s, ix0 + preW, cy, 'w', { shadow: nm.s >= FINE_AT ? [1, 1, 'o'] : [2, 2, 'o'] });
    y += nm.lh;
  });
  y += gap;
  ms.lines.forEach((line, i) => {
    const cy = y + ms.lh / 2, w = koPut(c, f, line, ms.s, ix0, cy, 's');
    if (i === ms.lines.length - 1) {
      const cx = Math.min(ix1 - 3, Math.ceil(ix0 + w + 3)), ty = Math.round(cy - 3);
      for (let kk = 0; kk < 4; kk++) rect(c, cx + kk, ty + kk, 1, 7 - 2 * kk, D.acc);
    }
    y += ms.lh;
  });
}

// A pill: the friends' message count. Returns its width.
function chip(c, f, D, x, y, text) {
  const w = Math.ceil(koWidth(text, 11)) + 18;
  rect(c, x, y, w, 13, 'o'); rect(c, x + 1, y + 1, w - 2, 11, D.acc);
  stamp(c, bitMask('♥', 1), x + 4, y + 3, 'o');
  koPut(c, f, text, 11, x + 13, y + 6.5, 'o');
  return w;
}

// Under the box: From (or the player's hearts) and the EXP bar; below that the maker's mark and, if the top had no room, the count.
function bottomStrip(c, f, L, D, g, me, n, opts) {
  const s = L.strip, b = L.box, x0 = L.M + 3, rowA = s.y0 + 1;
  let x = x0;
  if (!me) {
    const from = arr(g.from).slice(0, 12).join('').trim();
    if (from) {
      const lab = bitMask('FROM.', 1); stamp(c, lab, x, rowA + 3, D.acc, { shadow: [1, 1, 'o'] }); x += lab.width + 4;
      let px = 13; while (px > 9 && koWidth(from, px) > 74) px -= 0.5;
      x += koPut(c, f, from, px, x, rowA + 6.5, 'w', { shadow: [2, 2, 'o'] }) + 7;
    }
  } else {
    const lab = bitMask('HP', 1); stamp(c, lab, x, rowA + 3, D.acc, { shadow: [1, 1, 'o'] }); x += lab.width + 4;
    const hs = spriteOf('heart', ICONS.heart); for (let i = 0; i < 5; i++) blit(c, hs, x + i * 9, rowA + 3); x += 50;
  }
  // the bar: EXP nearly full; a birthday's is full (LV UP), a cheer day's is HP filling up. In row A when the From leaves room, else row B.
  const label = D.bar === 'hp' ? 'HP' : D.bar === 'max' ? 'LV UP' : 'EXP', lab = bitMask(label, 1);
  const bar = (bx, y, xEnd) => {
    const bw = Math.min(56, xEnd - bx - lab.width - 5); if (bw < 20) return false;
    bx = xEnd - bw - lab.width - 5;
    stamp(c, lab, bx, y, 'w', { shadow: [1, 1, 'o'] });
    const X = bx + lab.width + 5, Y = y, H = 7;
    rect(c, X - 1, Y - 1, bw + 2, H + 2, 'w'); rect(c, X, Y, bw, H, 'o');
    const full = D.bar === 'max' ? 1 : D.bar === 'hp' ? 0.7 : 0.84, fw = Math.round(bw * full), fc = D.bar === 'hp' ? 'g' : D.acc;
    rect(c, X, Y, fw, H, fc); rect(c, X, Y, fw, 1, 'w');
    for (let kk = X + 5; kk < X + fw - 1; kk += 5) rect(c, kk, Y + 2, 1, H - 2, 'o');
    if (D.bar === 'hp') for (let kk = X + fw + 1; kk < X + bw - 1; kk += 3) rect(c, kk, Y + 3, 2, 1, 'g');
    return true;
  };
  const barA = x + 4 + lab.width + 5 + 30 <= b.x1 && bar(x + 4, rowA + 3, b.x1);
  // row B: the maker's mark (and the bar, if row A had no room)
  const rowB = s.y1 - 9;
  let mx = x0;
  if (opts.brand !== false || opts.share) {
    const wm = bitMask('WISH BOARD', 1); stamp(c, wm, mx, rowB + 1, 'r'); mx += wm.width + 6;
    if (opts.share) mx += koPut(c, f, '뉴욕 타임스퀘어 가상 광장', 9.5, mx, rowB + 4.5, 'r') + 8;
  }
  if (!barA) bar(mx, rowB + 1, b.x1);
  // the count of friends' messages: a pill on the top edge of the right-hand panel
  if (n) {
    const t = (me ? '응원 메시지 ' : '친구 메시지 ') + (n > 999 ? '999+' : n) + '개', w = Math.ceil(koWidth(t, 11)) + 18;
    chip(c, f, D, L.col.x1 - w - (me ? 4 : 1), me ? b.y0 - 6 : b.y0 - 4, t);
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// g: { occ, to, msg, from, n (friends' messages: a chip when > 0), av (me: 1 mouse, 2 cat, 3 bear; else from the name) }.
// opts: { share: the 1200 x 630 link card (the canvas is set to that size), brand: false hides the small WISH BOARD }.
const cacheBoard = lru(16); // whole boards (both grids) by their words, so a board drawn again is two scaled copies
export function drawBoard(canvas, g = {}, opts = {}) {
  if (opts.share && (canvas.width !== 1200 || canvas.height !== 630)) { canvas.width = 1200; canvas.height = 630; }
  const W = canvas.width, H = canvas.height, k = Math.max(1, Math.floor(H / 144)), IW = Math.ceil(W / k), IH = Math.ceil(H / k);
  const occ = Object.hasOwn(DAYS, String(g.occ)) ? String(g.occ) : 'bday', D = DAYS[occ], me = occ === 'me';
  const n = Math.max(0, Math.floor(Number(g.n) || 0));
  const av = !me ? 0 : [1, 2, 3].includes(Number(g.av)) ? Number(g.av) : 1 + Math.floor(seeded('av|' + String(g.to || ''))() * 3);
  const key = [occ, IW, IH, av, n, g.to ?? '', g.msg ?? '', me ? '' : g.from ?? '', opts.brand !== false ? 1 : 0, opts.share ? 1 : 0, fontEpoch].join('\u0001');
  const B = cacheBoard(key, () => {
    const work = canvasOf(IW, IH), fine = canvasOf(IW * 2, IH * 2), c = work.getContext('2d'), f = fine.getContext('2d'), L = layout(IW, IH);
    c.imageSmoothingEnabled = false; f.imageSmoothingEnabled = false;
    const fx = fixedLayer(occ, IW, IH, av);
    c.drawImage(fx.coarse, 0, 0); f.drawImage(fx.fine, 0, 0);
    words(c, f, L, D, g, me);
    bottomStrip(c, f, L, D, g, me, n, opts);
    return { work, fine };
  });
  const out = canvas.getContext('2d');
  out.save(); out.setTransform(1, 0, 0, 1, 0, 0);
  out.imageSmoothingEnabled = false; out.drawImage(B.work, 0, 0, IW * k, IH * k);
  out.imageSmoothingEnabled = k % 2 === 1; out.drawImage(B.fine, 0, 0, IW * k, IH * k); // half dots land on whole pixels when k is even
  out.restore();
}

// The fixed Korean words every board can draw (for a font subset); the rest is whatever the sender types.
export const FIXED_TEXT = Object.values(DAYS).map((d) => d.head + d.hint).join('') + '친구응원메시지개0123456789+…나당신뉴욕타임스퀘어가상광장';

// Loads Do Hyeon for the given words (Google Fonts serves Korean in unicode-range slices, so ask with the actual text).
export async function boardFontsReady(text = '') {
  if (typeof document === 'undefined' || !document.fonts) return;
  const loaded = () => { let k = 0; document.fonts.forEach((x) => { if (x.status === 'loaded') k++; }); return k; };
  const before = loaded();
  await document.fonts.load(`20px "Do Hyeon"`, FIXED_TEXT + text);
  if (loaded() !== before) fontEpoch++;
}
