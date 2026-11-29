// 어디에 걸리나 (2026-11-29): the maker's preview and a board page's head show the board as a billboard high on a tower in a night square
// (giftscene.js, through giftart.js paintStreet), a front-facing rectangle where it used to be laid slanted on a street photo (the owner: it
// read as broken). /discover draws a plaza board as a marquee card (plazacard.js) where it was a flat red block, the share page of a plaza
// board is the same marquee in HTML, and the coming-soon block is off for visitors (soonrules.js ENABLE_COMING_SOON).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
// A canvas whose 2D context records drawImage (source size and where it went), fillText and transforms; every other call does nothing.
function canvas(w = 1024, h = 576) {
  const log = { draws: [], words: [], transforms: [] };
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return (s) => ({ width: Array.from(String(s)).length * 0.9 * Number(/([\d.]+)px/.exec(t.font || '')?.[1] || 10) });
      if (k === 'fillText') return (s, x, y) => { log.words.push(String(s)); };
      if (k === 'drawImage') return (img, ...a) => { log.draws.push({ src: img, w: img?.width, h: img?.height, a }); };
      if (k === 'transform' || k === 'setTransform') return (...a) => { log.transforms.push(a); };
      if (/^create/.test(String(k))) return () => ({ addColorStop() {} });
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray([200, 60, 40, 255]) });
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  return { width: w, height: h, log, getContext: () => ctx };
}
globalThis.OffscreenCanvas ??= class { constructor(w, h) { const c = canvas(w, h); this.width = w; this.height = h; this.log = c.log; this.getContext = c.getContext; } };
globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} roundRect() {} addPath() {} };

const { paintStreet, paintGift } = await import('../giftart.js');
const { paintScene, heroRect, HERO, HERO_TICKER, BOARD_W, BOARD_H, movingScenes } = await import('../giftscene.js');
const { paintPlaza, plazaTheme, plazaWords, PLAZA_THEMES, PLAZA_DEFAULT } = await import('../plazacard.js');
const BOARD = { id: 'abcd1234', to: '민지', from: '지수', occ: 'bday', msg: '생일 축하해', n: 0, day: '2026-12-01' };

describe('the board high on a tower (giftscene.js, giftart.js paintStreet)', () => {
  it('heroRect: a 16:9 rectangle, centred across, high up, inside the scene, at every size the pages use', () => {
    for (const [W, H] of [[1024, 576], [343, 193], [1200, 630], [720, 1280], [2048, 1152]]) {
      const R = heroRect(W, H);
      assert.ok(Math.abs(R.w / R.h - 16 / 9) < 0.02, `${W}x${H} ${R.w}x${R.h}`);
      assert.ok(R.x >= 0 && R.y >= 0 && R.x + R.w <= W && R.y + R.h <= H, `${W}x${H} inside`);
      assert.ok(Math.abs(R.x + R.w / 2 - W / 2) <= 1, 'centred');
      assert.ok(R.y <= H * 0.12, 'high: its top in the upper eighth');
      assert.ok(R.h <= H * HERO.maxH + 1);
      for (const v of Object.values(R)) assert.equal(v, Math.round(v), 'whole pixels: a sharp edge');
    }
    const R = heroRect(1024, 576); assert.ok(R.w >= 1024 * 0.65, 'big: two thirds of the width');
  });
  it('the board is drawn once at its own size and set in its rectangle with one straight drawImage: no strips, no warp, no transform', () => {
    const c = canvas(); paintStreet(c, BOARD);
    const R = heroRect(1024, 576);
    const board = c.log.draws.filter((d) => d.w === BOARD_W && d.h === BOARD_H && d.a.length === 4);
    const main = board.filter((d) => d.a[2] === R.w && d.a[3] === R.h);
    assert.equal(main.length, 1, 'one drawImage of the whole board: ' + JSON.stringify(board.map((d) => d.a)));
    assert.deepEqual(main[0].a, [R.x, R.y, R.w, R.h]);
    assert.equal(c.log.draws.some((d) => d.a.length === 8), false, 'no source-rect slices (the old 96 strips)');
    assert.deepEqual(c.log.transforms, [[1, 0, 0, 1, 0, 0]], 'only the identity');
  });
  it('the board is paintGift\'s card: the LED board\'s words until the style has come (all the same call)', () => {
    let drawn = null; const c = canvas();
    paintScene(c, (cv) => { drawn = cv; paintGift(cv, { ...BOARD, cs: 'paper' }); });
    assert.equal(drawn.width, BOARD_W); assert.equal(drawn.height, BOARD_H);
    assert.ok(drawn.log.words.includes('To. 민지'), drawn.log.words.join('|'));
  });
  it('no photo: the street picture is not read (img is kept in the signature only), the old slanted quad is gone', () => {
    const img = { width: 640, height: 360, photo: true }, c = canvas(); paintStreet(c, BOARD, img);
    assert.equal(c.log.draws.some((d) => d.src === img), false);
    const art = read('giftart.js'), scene = read('giftscene.js');
    assert.equal(/STREET_QUAD/.test(art + scene), false);
    assert.equal(/street\.jpg/.test(scene), false);
    assert.match(art, /export function paintStreet\(canvas, g = \{\}, img = null, opts = \{\}\) \{ paintScene\(canvas, \(cv\) => paintGift\(cv, g, opts\), g\); \}/); // g: its co-op tier (2026-11-29)
  });
  it('the ticker under the board says the plaza\'s own words; the neighbours\' billboards carry no words at all', () => {
    const c = canvas(); paintStreet(c, BOARD);
    assert.ok(c.log.words.length === 0, 'the scene\'s words are on its kept layer, not on the page canvas');
    assert.match(HERO_TICKER, /WISH BOARD/); assert.match(HERO_TICKER, /TIMES SQUARE/);
    const scene = read('giftscene.js');
    assert.equal((scene.match(/fillText\(/g) || []).length, 1, 'the one fillText is the ticker');
  });
  it('drawn once per size: the sky, towers and crowd are kept and copied (a keystroke repaints only the board)', () => {
    const a = canvas(); paintStreet(a, BOARD); const first = a.log.draws[0].src;
    const b = canvas(); paintStreet(b, { ...BOARD, msg: '또 다른 말' }); assert.equal(b.log.draws[0].src, first, 'the same kept layer');
    const scene = read('giftscene.js');
    // 2026-11-29 (협동 승격): only a tier-2+ board's fireworks move, on requestAnimationFrame (test/crowd-visual.test.mjs); no timers ever
    assert.equal(/setInterval|setTimeout/.test(scene), false, 'no timers');
    assert.equal(movingScenes(), 0, 'a tier-1 board starts no loop');
  });
  it('the boards stay flat: the scene\'s light lives in giftscene.js, never in giftart.js', () => {
    assert.equal(/createLinearGradient|createRadialGradient|shadowBlur/.test(read('giftart.js')), false);
    assert.match(read('giftart.js'), /import \{ paintScene \} from '\.\/giftscene\.js\?v=\d+';/);
  });
});

describe('a plaza board on /discover (plazacard.js)', () => {
  it('draws the first line big, the others as the message and the holder as the signature', () => {
    const c = canvas(640, 360);
    paintPlaza(c, { big: '우리 가게 이름', line: '오늘만 아메리카노 1+1 · 골목 안 2층', by: 'by 힘킴', th: 'sunset_red' });
    const w = c.log.words;
    for (const s of ['우리 가게 이름', '오늘만 아메리카노 1+1 · 골목 안 2층', 'by', '힘킴', '광장 전광판']) assert.ok(w.includes(s), s + ' in ' + w.join('|'));
    assert.equal(w.includes('by 힘킴'), false, '"by" and the name are drawn apart (two faces)');
  });
  it('a long line goes to two lines (the last cut), a long name is cut; nothing is drawn past the card', () => {
    const c = canvas(640, 360);
    paintPlaza(c, { big: '가'.repeat(40), line: '나'.repeat(80), by: 'by ' + '다'.repeat(30) });
    const big = c.log.words.filter((s) => /^가+…?$/.test(s));
    assert.ok(big.length === 2 && big[1].endsWith('…'), big.join('|'));
    assert.ok(c.log.words.some((s) => /^다+…$/.test(s)), 'the name cut');
  });
  it('the board\'s theme picks the colours; an unknown one is gold; no words at all still draws a card', () => {
    assert.equal(plazaTheme('neon_pink'), PLAZA_THEMES.neon_pink);
    for (const th of [undefined, '', 'zzz', '__proto__', 'constructor']) assert.equal(plazaTheme(th), PLAZA_THEMES[PLAZA_DEFAULT], String(th));
    const c = canvas(640, 360); paintPlaza(c, {}); assert.ok(c.log.words.includes('빈 전광판'));
    assert.match(plazaWords({ big: 'A', line: 'B', by: 'by C' }), /ABby C/);
  });
  it('the page draws a board on a canvas in the poster faces, with the same three buttons; the wish keeps its HTML card', () => {
    const page = read('discoverpage.js');
    assert.match(page, /if \(it\.kind === 'board'\) \{/);
    assert.match(page, /paintPlaza\(cv, p\)/); assert.match(page, /loadFonts\('poster', plazaWords\(p\)\)\.then\(paint/);
    assert.match(page, /h\('a', \{ class: 'btn', href: it\.view \}, '3D에서 보기'\), h\('a', \{ class: 'btn make1', href: it\.make \}, '나도 만들기'\)/); // 2026-11-29: not gold (one gold button a screen: 선물하기)
    assert.match(page, /onclick: \(\) => share\(it, note\) \}, icon\('share'\), '공유'\)/);
  });
  it('a board item carries its theme (bg_theme) from the world read', async () => {
    const { discoverItems } = await import('../discoverrules.js');
    const now = Date.parse('2026-12-01T12:00:00Z');
    const b = { slot_id: 'STREET_9', holder_id: 'guest:abc', holder_name: '하늘', line1: '첫 줄', line2: '둘째', line3: '', bg_theme: 'neon_pink', lit_until: new Date(now + 864e5).toISOString() };
    assert.equal(discoverItems({ world: { billboards: [b] }, now })[0].th, 'neon_pink');
    assert.equal(discoverItems({ world: { billboards: [{ ...b, bg_theme: undefined }] }, now })[0].th, '');
  });
});

describe('a wish on /discover (wishcard.js): a paper note, not a lit sign', () => {
  it('draws the header, the wish in hand and the signature; a long wish goes to two lines, cut; no wish still draws a note', async () => {
    const { paintWish, wishWords, WISH_HEAD } = await import('../wishcard.js');
    let c = canvas(640, 360); paintWish(c, { big: '이번 겨울엔 가족 모두 건강하게', by: '하늘님의 소원', id: 'abcdefghij' });
    for (const s of [WISH_HEAD, '— 하늘님의 소원']) assert.ok(c.log.words.includes(s), s + ' in ' + c.log.words.join('|'));
    assert.ok(c.log.words.some((s) => s.includes('이번')));
    c = canvas(640, 360); paintWish(c, { big: '가'.repeat(60), by: '다'.repeat(40) + '님의 소원' });
    const lines = c.log.words.filter((s) => /^가+…?$/.test(s)); assert.ok(lines.length === 2 && lines[1].endsWith('…'), lines.join('|'));
    assert.ok(c.log.words.some((s) => /^— 다+…$/.test(s)), 'the signature cut');
    c = canvas(640, 360); paintWish(c, {}); assert.match(c.log.words.join(' '), /소원을 빌어 보세요/);
    assert.equal(c.log.words.includes('— '), false, 'no signature without a nick');
    assert.match(wishWords({ big: 'A', by: 'B' }), /AB/);
    assert.equal(/fillText\([^)]*'(?:WISH BOARD · TIMES SQUARE|광장 전광판)'/.test(read('wishcard.js')), false, 'never the board\'s masthead');
  });
  it('the page draws a wish on a canvas in the paper faces, with the heart, 공유, 3D에서 보기 and 나도 만들기', () => {
    const page = read('discoverpage.js');
    assert.match(page, /if \(it\.kind === 'wish'\) \{/);
    assert.match(page, /paintWish\(cv, p\)/); assert.match(page, /loadFonts\('paper', wishWords\(p\)\)\.then\(paint/);
    assert.match(page, /it\.heart \? heartBtn\(it, note\) : null/);
  });
  it('the wish share page is the same note in flat CSS (a hole and a cord, the hand\'s face, the signature on the right)', async () => {
    const { sharePage } = await import('../sharepage.js');
    const html = sharePage({ title: 't', kind: 'wish', chip: '오늘의 소원', big: '합격', by: '하늘님의 소원' });
    const css = /<style>([\s\S]*?)<\/style>/.exec(html)[1];
    assert.match(css, /\.card\.wish\{background:#fbf3e2;/); assert.match(css, /\.card\.wish::before\{content:"";[^}]*border-radius:50%/);
    assert.match(css, /\.card\.wish \.big\{font-family:"Nanum Pen Script"/); assert.match(css, /\.card\.wish \.by::before\{content:"— "\}/);
    assert.match(html, /<section class="card wish" aria-label="합격"><span class="chip">오늘의 소원<\/span>/);
  });
});

describe('the plaza board\'s share page (sharepage.js)', () => {
  it('a marquee sign in flat HTML: a dotted ring of bulbs, the words centred, the theme\'s colours; the wish stays black and amber', async () => {
    const { sharePage } = await import('../sharepage.js');
    const html = sharePage({ title: 't', kind: 'card', chip: '가상 타임스퀘어 전광판', big: '우리 가게 이름', line: '오늘만', by: 'by 힘킴', th: 'neon_pink' });
    const css = /<style>([\s\S]*?)<\/style>/.exec(html)[1];
    assert.match(css, /\.card::before\{[^}]*border:5px dotted var\(--pb/); assert.match(css, /\.card\{[^}]*text-align:center/);
    assert.match(html, /<section class="card" aria-label="우리 가게 이름" style="--pa:#ff4fa3;--pb:#ffc2e0;--pg:#3a0d2b">/);
    assert.match(html, /<p class="by"><i>by<\/i> 힘킴<\/p>/);
    assert.match(sharePage({ title: 't', kind: 'card', big: 'x' }), /style="--pa:#ffb020;--pb:#ffe2a8;--pg:#2e1f08"/, 'gold without a theme');
    assert.match(sharePage({ title: 't', kind: 'card', big: 'x', th: '"><b>' }), /style="--pa:#ffb020;/, 'only a known theme');
    const wish = sharePage({ title: 't', kind: 'wish', big: '소원', by: '하늘님의 소원' });
    assert.match(wish, /<section class="card wish" aria-label="소원">/); assert.match(css, /\.card\.wish\{background:#fbf3e2;/, 'the wish: a paper note (below)');
  });
});

describe('coming soon is off for visitors (soonrules.js ENABLE_COMING_SOON)', () => {
  it('one switch, off; /discover makes no block while it is off, /soon and the counting stay', async () => {
    const { ENABLE_COMING_SOON } = await import('../soonrules.js');
    assert.equal(ENABLE_COMING_SOON, false);
    const page = read('discoverpage.js');
    assert.match(page, /import \{ ENABLE_COMING_SOON \} from '\.\/soonrules\.js';/);
    assert.match(page, /const SOON_BOX = ENABLE_COMING_SOON \? soonBlock\(\{ src: 'soon', id: 'soon' \}\) : null;/);
    assert.match(page, /let SOON_STICK = !!SOON_BOX && location\.hash === '#soon';/);
    assert.match(page, /\.\.\.\(SOON_BOX \? \[SOON_BOX\] : \[\]\)/, 'replaceChildren gets nothing, never a null it would print');
    assert.ok(fs.existsSync(new URL('../soon.js', import.meta.url)));
  });
});
