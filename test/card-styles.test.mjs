// 카드 스타일 (2026-11-28): the styles a gift board can be drawn in. The keys, names and default (giftrules.js CARD_STYLES), the form's
// cs (giftFault: a known key, else the default), the views that carry it, the painters' registry (boards/index.js: each style's module
// copied in as it is, its fonts self-hosted with their licence), and giftart.js paintGift: the LED board until the style has come, then
// the style, drawn again for whoever listens (onBoards). The Worker's side is in test/gift-worker.test.mjs, the maker's in test/gift.test.mjs.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CARD_STYLES, STYLE_KEYS, STYLE_DEFAULT, styleOf, giftFault, giftView, publicView, teaserCard, OCCASIONS, kstDay } from '../giftrules.js';
import { BOARDS, styleList } from '../boards/index.js';
import { paintGift, paintLed, loadBoard, onBoards, cardReady } from '../giftart.js';

const root = new URL('../', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
// A 2D context that records the words; every other call does nothing (enough for the styles' paths).
function canvas(w = 1024, h = 576) {
  const words = [];
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return (s) => ({ width: String(s).length * 20, actualBoundingBoxAscent: 20 });
      if (k === 'fillText') return (s) => { words.push(String(s)); };
      if (/^create/.test(String(k))) return () => ({ addColorStop() {} });
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  return { width: w, height: h, words, getContext: () => ctx };
}
// pixel.js draws its words on scratch canvases (OffscreenCanvas where there is no document) and copies them up: they record here.
const scratch = [];
globalThis.OffscreenCanvas ??= class { constructor(w, h) { const c = canvas(w, h); this.width = w; this.height = h; this.getContext = () => { const g = c.getContext(); return new Proxy({}, { get: (t, k) => (k === 'fillText' ? (s) => scratch.push(String(s)) : k in t ? t[k] : g[k]), set: (t, k, v) => { t[k] = v; return true; } }); }; } };
globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} roundRect() {} addPath() {} }; // paper.js draws its edge with one
const BOARD = { id: 'abcd1234', to: '민지', from: '지수', occ: 'bday', msg: '생일 축하해', n: 0, day: '2026-12-01' };

// First, while no style has been asked for in this process.
describe('before a style has come', () => {
  it('paintGift draws the LED board meanwhile and asks for the style; onBoards hears it come; then the style', async () => {
    const heard = [], off = onBoards((k) => heard.push(k));
    const c = canvas(); paintGift(c, { ...BOARD, cs: 'poster' });
    assert.ok(c.words.includes('To. 민지') && c.words.includes('선물 전광판'), 'the LED board meanwhile: ' + c.words.join('|'));
    const led = canvas(); paintLed(led, { ...BOARD }); assert.deepEqual(c.words, led.words, 'exactly the LED board');
    await loadBoard('poster'); await new Promise((r) => setImmediate(r));
    assert.ok(heard.includes('poster'), 'told');
    const d = canvas(); paintGift(d, { ...BOARD, cs: 'poster' }); assert.equal(d.words.includes('선물 전광판'), false, 'now the poster');
    off();
  });
});

describe('the styles and a board\'s cs (giftrules.js)', () => {
  it('the styles, 친구들 first and the default, each with a Korean name', () => {
    assert.deepEqual([...STYLE_KEYS], ['friends', 'cake', 'ticket', 'paper', 'poster', 'pixel'], 'the picker order');
    assert.equal(STYLE_DEFAULT, 'friends');
    assert.deepEqual(STYLE_KEYS.map((k) => CARD_STYLES[k].name), ['친구들', '레터링 케이크', '티켓', '종이 카드', '광고 포스터', '레벨업 픽셀']);
    assert.ok(Object.isFrozen(CARD_STYLES) && STYLE_KEYS.every((k) => Object.isFrozen(CARD_STYLES[k])));
  });
  it('styleOf: a key there is, else the default (none, unknown, a prototype name, markup, a number)', () => {
    for (const k of STYLE_KEYS) assert.equal(styleOf({ cs: k }), k);
    for (const cs of [undefined, null, '', 'neon', 'constructor', '__proto__', '<b>', 7, 'Friends', ' paper']) assert.equal(styleOf({ cs }), 'friends', String(cs));
    assert.equal(styleOf(null), 'friends'); assert.equal(styleOf({}), 'friends');
  });
  it('the form keeps a known style and puts the default for anything else; a style is never a reason to refuse', () => {
    const now = Date.parse('2026-12-01T10:00:00+09:00'), b = { to: '민지', from: '지수', occ: 'bday', msg: '', day: kstDay(now), at: 'now' };
    assert.equal(giftFault({ ...b, cs: 'poster' }, now).v.cs, 'poster');
    assert.equal(giftFault({ ...b, cs: 'zzz' }, now).v.cs, 'friends');
    assert.equal(giftFault(b, now).v.cs, 'friends');
    assert.equal(giftFault({ ...b, occ: 'me', from: '', cs: 'paper' }, now).v.cs, 'paper', '내 전광판 too');
    assert.equal(giftFault({ ...b, cs: 'paper' }, now).v.th, 'party', 'th stays the day\'s own (the real video reads it)');
  });
  it('every view carries it (the owner\'s, the public one before and after the reveal, the teaser card\'s); an old board reads the default', () => {
    const g = { ...BOARD, st: 'live', a: Date.parse('2026-12-01T18:00:00+09:00'), b: Date.parse('2026-12-02T00:00:00+09:00'), th: 'party', cs: 'paper' };
    const v = giftView(g, g.a + 1000);
    assert.equal(v.cs, 'paper');
    assert.equal(publicView(giftView(g, g.a - 864e5), g.a - 864e5).cs, 'paper', 'before the reveal: the words go, the style stays');
    assert.equal(teaserCard(v, g.a - 1000).cs, 'paper');
    const old = { ...g }; delete old.cs;
    assert.equal(giftView(old, g.a + 1000).cs, 'friends');
  });
});

describe('the painters (boards/index.js)', () => {
  it('one entry a style, its module copied in with a drawBoard, its faces with a sheet and a licence', async () => {
    assert.deepEqual(Object.keys(BOARDS).sort(), [...STYLE_KEYS].sort());
    assert.deepEqual(styleList().map((s) => s.key), [...STYLE_KEYS]);
    for (const k of STYLE_KEYS) {
      const m = await loadBoard(k);
      assert.equal(typeof m.drawBoard, 'function', k);
      for (const [fam, w, st, dir] of BOARDS[k].faces) {
        assert.ok(['normal', 'italic'].includes(st) && w >= 100 && w <= 900, fam);
        const css = read(`assets/fonts/${dir}/font.css`);
        assert.match(read(`assets/fonts/${dir}/OFL.txt`), /SIL OPEN FONT LICENSE Version 1\.1/i, dir);
        assert.ok(new RegExp(`font-family: '${fam}';\\s*font-style: ${st};\\s*font-weight: ${w};`).test(css), `${dir}: ${fam} ${w} ${st}`);
      }
    }
  });
  it('the font sheets: Google\'s unicode-range slices, each a file that is there, same origin, nothing from another host', () => {
    let files = 0, bytes = 0;
    for (const dir of fs.readdirSync(new URL('assets/fonts/', root))) {
      const css = read(`assets/fonts/${dir}/font.css`), urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]);
      assert.ok(urls.length > 0, dir);
      assert.equal(/https?:|\/\//.test(urls.join(' ')), false, dir + ': relative, next to the sheet');
      assert.equal((css.match(/@font-face/g) || []).length, (css.match(/unicode-range:/g) || []).length, dir + ': every face is a slice');
      assert.equal(/\/\* (cyrillic|greek|vietnamese)/.test(css), false, dir + ': Korean and Latin only');
      for (const u of urls) { const st = fs.statSync(new URL(`assets/fonts/${dir}/${u}`, root)); assert.ok(st.size > 0 && st.size < 1e6, u); files++; bytes += st.size; }
      const all = fs.readdirSync(new URL(`assets/fonts/${dir}/`, root));
      assert.deepEqual(all.filter((f) => f.endsWith('.woff2')).sort(), [...new Set(urls)].sort(), dir + ': no file the sheet does not name');
    }
    assert.ok(files < 2000 && bytes < 22e6, `${files} files, ${bytes} bytes (Workers: 20,000 files, 25 MiB each)`);
    assert.equal(/(^|\n)\s*(assets\/?|assets\/fonts|\*\.woff2|\*\.css)\s*(\n|$)/.test(read('.assetsignore')), false, 'the fonts are published');
  });
  it('the style modules are the artists\' files as they are (Canvas 2D only: no network, no import, no element but a spare canvas)', () => {
    for (const f of STYLE_KEYS) {
      const src = read(`boards/${f}.js`).replace(/^\s*\/\/.*$/gm, '');
      assert.equal(/^\s*import\b|\bimport\(|fetch\(|XMLHttpRequest|new Image\(|innerHTML|appendChild/m.test(src), false, f);
      assert.deepEqual([...src.matchAll(/createElement\('([a-z]+)'\)/g)].map((x) => x[1]).filter((t) => t !== 'canvas'), [], f + ': a canvas to keep its ground in, nothing else');
      assert.match(src, /export function drawBoard\(canvas, g = \{\}/);
    }
  });
});

describe('paintGift (giftart.js): the LED board until the style has come, then the style', () => {
  it('each style draws the board\'s words; an unknown or missing style is 친구들', async () => {
    for (const k of STYLE_KEYS) await loadBoard(k);
    const words = (g, o) => { const c = canvas(); paintGift(c, g, o); return c.words; };
    const f = words({ ...BOARD, cs: 'friends' });
    assert.ok(f.includes('To.') && f.includes('민지') && f.includes('생일 축하해') && f.includes('From. 지수'), f.join('|'));
    assert.equal(f.includes('선물 전광판'), false, 'not the LED board');
    assert.deepEqual(words({ ...BOARD }), f, 'no cs: 친구들'); assert.deepEqual(words({ ...BOARD, cs: 'neon' }), f, 'unknown: 친구들');
    const p = words({ ...BOARD, cs: 'paper' });
    assert.ok(p.includes('민지') && p.includes('from. 지수'), p.join('|'));
    const c = words({ ...BOARD, cs: 'poster' });
    assert.ok(c.includes('민지') && c.some((w) => /지수/.test(w)), c.join('|'));
    assert.notDeepEqual(p, f); assert.notDeepEqual(c, f);
  });
  it('every style draws every day with that day\'s own words; 내 전광판 by the name, no sender', async () => {
    const words = (g) => { scratch.length = 0; const c = canvas(); paintGift(c, g); return c.words.concat(scratch); };
    for (const k of STYLE_KEYS) {
      const m = await loadBoard(k), table = m.PAPER || m.PALETTES || m.OCCASIONS || m.DAYS;
      for (const occ of Object.keys(OCCASIONS)) {
        const w = words({ ...BOARD, occ, msg: '', cs: k }), flat = w.join('').replace(/\s/g, '');
        assert.equal(w.includes('선물 전광판'), false, `${k} ${occ}: its own card, not the LED board meanwhile`);
        assert.ok(table[occ] && flat.includes(String(table[occ].hint).replace(/\s/g, '')), `${k} ${occ}: the empty line is the day's own hint in ${w.join('|')}`);
        if (k === 'friends' || k === 'paper') assert.ok(flat.includes(OCCASIONS[occ].head.replace(/\s/g, '')), `${k} ${occ}: ${OCCASIONS[occ].head}`); // the poster's Korean head shows only where it fits; the ticket names the day its own way
        if (occ !== 'bday') assert.equal(flat.includes('생일축하해요'), false, `${k} ${occ}: not the birthday's words`);
      }
      const me = words({ ...BOARD, occ: 'me', from: '지수', cs: k });
      assert.equal(me.some((x) => /지수/.test(x)), false, k + ': 내 전광판 has no sender');
    }
    assert.ok(words({ ...BOARD, occ: 'me', cs: 'friends' }).includes('by'));
  });
  it('a day a module has no entry for yet (a style added before every day is drawn): an empty line is that day\'s hint', () => {
    const fake = { PALETTES: { bday: {} } };
    for (const k of STYLE_KEYS) {
      const t = k === 'paper' ? { PAPER: { bday: {} } } : k === 'ticket' ? { OCCASIONS: { bday: {} } } : k === 'cake' || k === 'pixel' ? { DAYS: { bday: {} } } : fake;
      assert.equal(BOARDS[k].input(t, { occ: 'cheer', to: '민지', msg: '', from: '', n: 0, day: '' }, {})[0].msg, OCCASIONS.cheer.hint, k);
      assert.equal(BOARDS[k].input(t, { occ: 'bday', to: '민지', msg: '', from: '', n: 0, day: '' }, {})[0].msg, '', k + ': its own hint for a day it has');
      assert.deepEqual(BOARDS[k].input(t, { occ: 'bday', to: '', msg: '', from: '', n: 0, day: '' }, { brand: true })[1], { brand: true }, k + ': never share (it would resize the canvas)');
    }
  });
  it('the 티켓 copy says the count like the others (the one line changed from the mockup)', async () => {
    await loadBoard('ticket');
    const words = (g) => { const c = canvas(1200, 630); paintGift(c, g); return c.words.join('|'); };
    assert.match(words({ ...BOARD, cs: 'ticket', n: 3 }), /친구 메시지 3개/);
    assert.match(words({ ...BOARD, occ: 'me', cs: 'ticket', n: 2 }), /응원 메시지 2개/);
    assert.match(read('boards/ticket.js'), /\(me \? '응원 메시지 ' : '친구 메시지 '\) \+ \(n > 999 \? '999\+' : n\) \+ '개'/);
  });
  it('the link card size and brand; cardReady resolves without a document (nothing to wait for)', async () => {
    await loadBoard('friends');
    const c = canvas(1200, 630); paintGift(c, { ...BOARD }, { brand: true });
    assert.equal(c.width, 1200); assert.equal(c.height, 630);
    assert.ok(c.words.some((w) => /뉴욕 타임스퀘어 가상 광장/.test(w)));
    await cardReady({ ...BOARD, cs: 'poster' }); await cardReady({ cs: 'paper' }, 50);
  });
});

describe('the wiring: who paints again, the boot, the version', () => {
  it('every painter that keeps a board on screen paints it again when a style or its fonts come', () => {
    assert.match(read('ts3d/screens.js'), /onBoards\(\(\) => \{ for \(const b of boards\.values\(\)\) if \(b\.giftKey \|\| b\.towerE\) paint\(b\); \}\);/);
    const page = read('giftpage.js');
    assert.match(page, /repaintOn\(cv, repaint\)/); assert.match(page, /repaintOn\(scene, paint\)\(\)/); assert.match(page, /repaintOn\(prev, /);
    assert.match(read('giftfilm.js'), /cardReady\(gift\)\.then\(\(\) => paintGift\(board, gift\)\)/);
    assert.match(read('discoverpage.js'), /cardReady\(it\.art\)\.then\(paint\)/);
    assert.match(read('giftart.js'), /await cardReady\(g, 5000\);\r?\n\s*const cv = document\.createElement\('canvas'\); cv\.width = 1200/, 'the share card waits for its fonts');
  });
  it('a style module comes by import() under boards/index.js\'s own build query, never at boot by name', () => {
    const idx = read('boards/index.js');
    assert.match(idx, /import\(BOARDS\[k\]\.file \+ V\)/);
    assert.match(idx, /new URL\(import\.meta\.url\)\.search/);
    assert.equal(/import\(['"]/.test(idx), false, 'no literal import(): tools/load-budget.mjs would count it at boot');
    assert.match(read('giftart.js'), /from '\.\/boards\/index\.js\?v=\d+'/);
  });
});
