// 카드 스타일 (2026-11-28): the styles a gift board can be drawn in. The keys, names and default (giftrules.js CARD_STYLES), the form's
// cs (giftFault: a known key, else the default), the views that carry it, the painters' registry (boards/index.js: each style's module
// copied in as it is, its fonts self-hosted with their licence), and giftart.js paintGift: the LED board until the style has come, then
// the style, drawn again for whoever listens (onBoards). The Worker's side is in test/gift-worker.test.mjs, the maker's in test/gift.test.mjs.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CARD_STYLES, STYLE_KEYS, STYLE_DEFAULT, styleOf, giftFault, giftView, publicView, teaserCard, OCCASIONS, kstDay } from '../giftrules.js';
import { BOARDS, styleList } from '../boards/index.js';
// headline.js under the URL boards/index.js asks for it with (its build query), so LAY is the very object the adapter hands the styles
const HQ = (fs.readFileSync(new URL('../boards/index.js', import.meta.url), 'utf8').match(/from '\.\/headline\.js(\?v=[^']*)?'/) || [])[1] || '';
const { callOf, headline, secondLine, PHRASES, SOFT, HEAD_TEXT, LAY, fitText, candidates } = await import('../boards/headline.js' + HQ);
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
    assert.ok(f.join('').includes('민지야, 생일 축하해!') && f.includes('민지야,') && f.includes('From. 지수'), f.join('|')); // the call in the accent: its own run
    assert.equal(f.some((w) => /태어나/.test(w)), false, 'the line was only the day\'s words: no second line, not the hint either');
    assert.equal(f.includes('선물 전광판'), false, 'not the LED board');
    assert.deepEqual(words({ ...BOARD }), f, 'no cs: 친구들'); assert.deepEqual(words({ ...BOARD, cs: 'neon' }), f, 'unknown: 친구들');
    const p = words({ ...BOARD, cs: 'paper' });
    assert.ok(p.includes('민지야,') && p.includes('from. 지수'), p.join('|'));
    const c = words({ ...BOARD, cs: 'poster' });
    assert.ok(c.includes('민지야,') && c.some((w) => /지수/.test(w)), c.join('|'));
    assert.notDeepEqual(p, f); assert.notDeepEqual(c, f);
  });
  it('every style draws every day with that day\'s own words; 내 전광판 by the name, no sender', async () => {
    // the cake pipes each run twice (the sheen, then the fill) and the paper presses it twice (the light edge, then the ink): one of each
    const words = (g) => { scratch.length = 0; const c = canvas(); paintGift(c, g); return c.words.concat(scratch).filter((x, i, a) => x !== a[i - 1]); };
    for (const k of STYLE_KEYS) {
      await loadBoard(k);
      for (const occ of Object.keys(OCCASIONS)) {
        const w = words({ ...BOARD, occ, msg: '', cs: k }), flat = w.join('').replace(/\s/g, '');
        assert.equal(w.includes('선물 전광판'), false, `${k} ${occ}: its own card, not the LED board meanwhile`);
        assert.ok(flat.includes(SOFT[occ].replace(/\s/g, '')), `${k} ${occ}: the empty line is the day's soft line in ${w.join('|')}`);
        if (k === 'paper') assert.ok(flat.includes(OCCASIONS[occ].head.replace(/\s/g, '')), `${k} ${occ}: ${OCCASIONS[occ].head}`); // the poster's Korean head shows only where it fits; the ticket names the day its own way; 친구들 says it in the big line
        const h = headline('민지', occ), big = k === 'pixel' ? [...h.text].slice(h.b).join('') : h.text; // pixel.js keeps the masks it stamped: the call was recorded on its first day
        assert.ok(flat.includes(big.replace(/\s/g, '')), `${k} ${occ}: the big line ${h.text} in ${w.join('|')}`);
        if (occ !== 'bday') assert.equal(flat.includes('생일축하해요'), false, `${k} ${occ}: not the birthday's words`);
      }
      const me = words({ ...BOARD, occ: 'me', from: '지수', cs: k });
      assert.equal(me.some((x) => /지수/.test(x)), false, k + ': 내 전광판 has no sender');
    }
    assert.ok(words({ ...BOARD, occ: 'me', cs: 'friends' }).join('').includes('오늘은 민지의 날!'));
  });
  it('an empty line is the day\'s soft line (boards/headline.js SOFT), the same in every style, whatever days the module has', () => {
    const fake = { PALETTES: { bday: {} } };
    for (const k of STYLE_KEYS) {
      const t = k === 'paper' ? { PAPER: { bday: {} } } : k === 'ticket' ? { OCCASIONS: { bday: {} } } : k === 'cake' || k === 'pixel' ? { DAYS: { bday: {} } } : fake;
      assert.equal(BOARDS[k].input(t, { occ: 'cheer', to: '민지', msg: '', from: '', n: 0, day: '' }, {})[0].msg, SOFT.cheer, k);
      assert.equal(BOARDS[k].input(t, { occ: 'bday', to: '민지', msg: '', from: '', n: 0, day: '' }, {})[0].msg, SOFT.bday, k);
      const o = BOARDS[k].input(t, { occ: 'bday', to: '', msg: '', from: '', n: 0, day: '' }, { brand: true })[1];
      assert.deepEqual(Object.keys(o).sort(), ['brand', 'lay'], k + ': never share (it would resize the canvas)'); assert.equal(o.brand, true); assert.equal(o.lay, LAY, k + ': the line breaker');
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
    assert.match(read('giftfilm.js'), /cardReady\(gift\)\.then\(\(\) => \{ paintGift\(board, gift\); return true; \}/); // and ready() for a recording (test/film-ready.test.mjs)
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

// 큰 줄 (2026-11-29, the owner picked B of out/hierarchy-2026-11-29/): "지민아, 생일 축하해!" big, the sender's line under it.
describe('the big line (boards/headline.js)', () => {
  it('calls a name with 아 after a final consonant, 야 after none', () => {
    for (const [n, c] of [['지민', '지민아,'], ['민준', '민준아,'], ['하늘', '하늘아,'], ['하은', '하은아,'], ['도윤', '도윤아,'], ['수', '수야,'], ['민지', '민지야,'], ['예나', '예나야,'], ['하린', '하린아,'], ['아린이', '아린이야,']])
      assert.deepEqual(callOf(n), { call: c, polite: false }, n);
  });
  it('a comma only: a surname and a name, four syllables or more, a space, Latin or digits, a title or a family word', () => {
    for (const n of ['김지민', '박서연', '서진우', '귀염둥이막내', '귀염둥이 막내딸 지민이', 'Christina Ko', 'Jimin', '지민2', '엄마', '아빠', '할머니', '선배', '우리 팀장', '당신', '김대리'])
      assert.deepEqual(callOf(n), { call: n + ',', polite: false }, n);
  });
  it('a name ending in 님 is spoken to politely', () => {
    assert.deepEqual(callOf('김선생님'), { call: '김선생님,', polite: true });
    assert.equal(headline('김선생님', 'bday').text, '김선생님, 생일 축하드려요!');
    assert.equal(headline('부장님', 'thanks').text, '부장님, 정말 감사해요!');
    assert.equal(headline('어머님', 'love').text, '어머님, 사랑해요!');
  });
  it('the soft lines never say the big line\'s words again', () => {
    assert.deepEqual(Object.keys(SOFT).sort(), Object.keys(OCCASIONS).sort());
    for (const [occ, t] of Object.entries(SOFT)) assert.deepEqual(secondLine(t, occ, '지민'), { text: t, lone: false }, occ);
    assert.equal(/사랑해/.test(SOFT.love) || /고마워/.test(SOFT.thanks) || /축하/.test(SOFT.pass + SOFT.grad + SOFT.bday + SOFT.anniv), false);
  });
  it('every day has its words, casual and polite; the call is the accent range; 내 전광판 is "오늘은 {이름}의 날!"', () => {
    assert.deepEqual(Object.keys(PHRASES).sort(), Object.keys(OCCASIONS).filter((k) => k !== 'me').sort());
    assert.ok(Object.values(PHRASES).every((p) => p.length === 2 && p.every((t) => /[!]$/.test(t))));
    assert.deepEqual(headline('지민', 'bday'), { text: '지민아, 생일 축하해!', a: 0, b: 4 });
    assert.equal(headline('지민', 'pass').text, '지민아, 합격 축하해!');
    assert.equal(headline('지민', 'grad').text, '지민아, 새 출발 축하해!');
    assert.equal(headline('지민', 'zzz').text, '지민아, 생일 축하해!', 'an unknown day reads as a birthday, like the styles');
    assert.deepEqual(headline('하늘', 'me'), { text: '오늘은 하늘의 날!', a: 4, b: 6 });
    assert.equal(headline('', 'me').text, '오늘은 나의 날!');
    assert.equal(headline('', 'bday').text, '당신, 생일 축하해!');
    assert.equal(headline('가나다라마바사아자차카타파하', 'bday').text, '가나다라마바사아자차카타, 생일 축하해!', 'the name at its 12 characters');
    for (const ch of [...Object.values(PHRASES).flat().join(''), ...Object.values(SOFT).join(''), ...'오늘은의날아야,님']) assert.ok(HEAD_TEXT.includes(ch), 'HEAD_TEXT: ' + ch);
    assert.match(read('boards/index.js'), /const COMMON = [^\n]*\+ HEAD_TEXT \+/, 'the font slices for the big line are asked for with every board');
  });
  it('the second line drops the day\'s words it starts with (with the call, an ending and marks); nothing else left: no second line', () => {
    const t = (m, o = 'bday', to = '지민') => secondLine(m, o, to);
    assert.deepEqual(t('생일 축하해! 올해도 네 편이야'), { text: '올해도 네 편이야', lone: false });
    assert.deepEqual(t('지민아 생일 진짜 축하해!! 사랑해'), { text: '사랑해', lone: false });
    for (const m of ['생일 축하해', '생일 축하해요~', '생일 축하합니다!!', 'Happy birthday 지민!', '지민아, 생일 축하해 🎂', '생축!']) assert.deepEqual(t(m), { text: '', lone: true }, m);
    assert.deepEqual(t('생일날 뭐해?'), { text: '생일날 뭐해?', lone: false }, 'not the day\'s words');
    assert.deepEqual(t('올해도 생일 축하해'), { text: '올해도 생일 축하해', lone: false }, 'only at the start');
    assert.deepEqual(t('합격 축하합니다. 고생 많았어', 'pass'), { text: '고생 많았어', lone: false });
    assert.deepEqual(t('고생 많았어, 정말 축하해!', 'pass'), { text: '고생 많았어, 정말 축하해!', lone: false });
    assert.deepEqual(t('정말 고마워요 덕분이에요', 'thanks'), { text: '덕분이에요', lone: false });
    assert.deepEqual(t('사랑해 ♥', 'love'), { text: '', lone: true });
    assert.deepEqual(t('응원할게요! 넌 할 수 있어', 'cheer'), { text: '넌 할 수 있어', lone: false });
    assert.deepEqual(t('졸업 축하해! 새 출발 응원해', 'grad'), { text: '새 출발 응원해', lone: false });
    assert.deepEqual(t('', 'bday'), { text: '', lone: false }, 'empty: the style\'s own soft line');
    assert.deepEqual(t('오늘의 나를 응원해요', 'me'), { text: '오늘의 나를 응원해요', lone: false }, '내 전광판: the line as it is');
    assert.deepEqual(t('생일   축하해!   올해도'), { text: '올해도', lone: false }, 'spaces folded');
  });
  it('the line breaker: after a comma first, never inside a Latin word; the biggest size that fits; runs mark the call', () => {
    const w = (s) => [...s].length * 100;
    assert.deepEqual(candidates('지민아, 새 출발 축하해!', w, 2)[1].map((l) => l.t), ['지민아,', '새 출발 축하해!']);
    for (const ls of candidates('Christina Ko, 생일 축하해!', w, 3).filter(Boolean)) assert.ok(ls.every((l) => !/[A-Za-z]$/.test(l.t) || /(Christina|Ko)$/.test(l.t)), ls.map((l) => l.t).join('/'));
    const r = fitText('지민아, 생일 축하해!', w, 600, 400, 1.1, 120, 20);
    assert.ok(r.size <= 120 && r.size >= 20 && r.lines.length <= 3);
    assert.deepEqual(LAY.runs({ t: '지민아, 생일', i: 0, j: 7 }, 0, 4), [['지민아,', true], [' 생일', false]]);
    assert.deepEqual(LAY.runs({ t: '하늘의 날!', i: 4, j: 10 }, 4, 6), [['하늘', true], ['의 날!', false]]);
  });
  it('the adapter hands every style the big line, its call, the second line and lone', () => {
    const days = { bday: {}, love: {} };
    for (const k of STYLE_KEYS) {
      const m = k === 'paper' ? { PAPER: days } : k === 'ticket' ? { OCCASIONS: days } : k === 'cake' || k === 'pixel' ? { DAYS: days } : { PALETTES: days };
      const [g] = BOARDS[k].input(m, { occ: 'bday', to: '지민', msg: '생일 축하해! 올해도 네 편이야', from: '서연', n: 0, day: '' }, {});
      assert.equal(g.head, '지민아, 생일 축하해!', k); assert.deepEqual(g.ha, [0, 4], k); assert.equal(g.msg, '올해도 네 편이야', k); assert.equal(g.lone, undefined, k);
      const [h] = BOARDS[k].input(m, { occ: 'bday', to: '지민', msg: '생일 축하해요!', from: '', n: 0, day: '' }, {});
      assert.equal(h.msg, '', k); assert.equal(h.lone, true, k + ': only the day\'s words');
      const [e] = BOARDS[k].input(m, { occ: 'cheer', to: '지민', msg: '', from: '', n: 0, day: '' }, {});
      assert.equal(e.msg, SOFT.cheer, k + ': none typed: the soft line');
    }
  });
  it('every style draws the whole big line, a 12-character name and a 40-character line with no ellipsis, and no second line when lone', async () => {
    const words = (g) => { scratch.length = 0; const c = canvas(); paintGift(c, g); return c.words.concat(scratch).filter((x, i, a) => x !== a[i - 1]); };
    const long = { ...BOARD, to: '귀염둥이 막내딸 지민이', msg: '올해도 네 편이야! 힘들 땐 언제든 기대, 늘 응원하고 많이 사랑해 진짜', from: '엄마 아빠 오빠 언니가' };
    for (const k of STYLE_KEYS) {
      await loadBoard(k);
      const w = words({ ...long, cs: k }), flat = w.join('').replace(/\s/g, '');
      assert.ok(flat.includes('귀염둥이막내딸지민이,생일축하해!'), `${k}: the big line whole in ${w.join('|')}`);
      assert.ok(flat.includes(long.msg.replace(/\s/g, '')), `${k}: the 40-character line whole`);
      if (k !== 'ticket' && k !== 'poster') assert.equal(w.some((x) => x.includes('…')), false, k + ': no ellipsis'); // the ticket's stub and FROM cell and the poster's credit line shorten a long name, as before
      const lone = words({ ...BOARD, msg: '생일 축하해요~', cs: k }).join('');
      assert.equal(/축하해요~|태어나/.test(lone), false, `${k}: no second line when the line was only the day's words: ${lone}`);
    }
  });
});
