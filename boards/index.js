// 카드 스타일: how a gift board (선물 전광판, 내 전광판) is drawn. The keys, names and default are giftrules.js CARD_STYLES (the Worker checks a
// board's cs against them); the painters are here. Browser and node alike, no DOM needed to draw (the tests' recording canvas works).
//
// Each style began as the artists' mockup module copied in (Canvas 2D only: paths and fillText):
//   boards/friends.js  <- out/board-2026-11-28/B-friends/board.js   광장 친구들 (the default)
//   boards/paper.js    <- out/board-2026-11-28/A-paper/board.js     종이 카드
//   boards/poster.js   <- out/board-2026-11-28/C-poster/board.js    광고 포스터
//   boards/ticket.js   <- out/board-2026-11-28/D-ticket/board.js    티켓 (one line changed on the copy: its message chip says '친구 메시지 N개' /
//                         '응원 메시지 N개' like the others, where the mockup said '응원 N'; do it again on a re-copy)
//   boards/cake.js     <- out/board-2026-11-28/E-cake/board.js      레터링 케이크
//   boards/pixel.js    <- out/board-2026-11-28/F-pixel/board.js     레벨업 픽셀 (its titles are a bitmap font in the code; Do Hyeon for Korean)
// Since 2026-11-29 (the owner picked B of out/hierarchy-2026-11-29/) the six copies differ from those originals on purpose: their words
// are the big line "지민아, 생일 축하해!" built in boards/headline.js and the sender's line under it, in place of the name as the hero
// (each module's words function: friends words, cake planWords/drawWords, ticket bodyWords, paper words, poster bigWords, pixel words;
// the art is untouched). An artist's updated original is therefore merged, not copied over: take its art and keep these functions.
// BOARDS below is the thin adapter: which file, which font faces, and how a board's fields ({ occ, to, msg, from, n, day }) and the
// painter's options ({ brand: the link card }) become that module's drawBoard call (with head, ha, lone and opts.lay: adapt). A new style: its key and name in giftrules.js
// CARD_STYLES, its module in this folder, its entry here, its fonts in tools/fetch-fonts.mjs (then node tools/fetch-fonts.mjs).
//
// Loading: nothing here is fetched until a board is first drawn. A style's module comes by import() under this module's own ?v= query (the
// build stamp giftart.js imports it with), its fonts as self-hosted @font-face sheets (assets/fonts/<family>/font.css, Google's
// unicode-range slices, SIL OFL: OFL.txt beside them) asked for with the words being drawn, so only the slices those words need come.
// drawCard draws only once the module is here (false before: giftart.js draws the LED board meanwhile), at once with whatever fonts are
// here, and asks for the missing ones; onBoards tells every painter when a module or a font arrived, so it paints again.
// A drawn card is kept (CACHE_N of them, by style, size, words and what had loaded): a plaza screen turning between boards, the street
// preview and the film draw the same card again by copying it, never path by path.
import { CARD_STYLES, STYLE_KEYS, STYLE_DEFAULT, styleOf, OCCASIONS } from '../giftrules.js';
import { headline, secondLine, SOFT, HEAD_TEXT, LAY } from './headline.js?v=202611300040'; // the build's query, as giftpage.js asks for it (one module, one URL)

const V = (() => { try { return new URL(import.meta.url).search; } catch { return ''; } })();
const hasOwn = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
// Every word a board can draw apart from the sender's: the days' labels and hints, the marks, digits and Latin (font slices to ask for).
const COMMON = Object.values(OCCASIONS).map((o) => o.head + o.hint).join('') + HEAD_TEXT + 'To.by From.from WISH BOARD·뉴욕 타임스퀘어 가상 광장 친구 응원 메시지 개 나 당신 합격 파이팅!…'
  + ' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?+-&\'"';
// The modules share one call (2026-11-28): drawBoard(canvas, { occ, to, msg, from, n, av, day }, { brand, share }), every day of
// giftrules.js OCCASIONS (내 전광판 'me' by the name), a table of their days (table), FIXED_TEXT (their own words) and boardFontsReady
// (loads their faces and redraws what they keep: paper.js and poster.js keep their ground and art per day and size). share is never
// passed: it would set the canvas to 1200 x 630 by itself; brand puts the plaza's name on any size.
// 큰 줄 (2026-11-29, boards/headline.js): every style draws the big line head ("지민아, 생일 축하해!", the characters ha[0] .. ha[1] are the
// call, in the style's accent) with the sender's line msg under it, minus the day's words it starts with; lone: the line was only the
// day's words, so there is no second line (not a soft line either); none typed: the day's soft line (SOFT, the same in every style, never
// the big line's words again). A day a module has no scene for still gets its fallback scene. opts.lay is the line breaker the modules
// lay the words out with (they import nothing; their own copy of it is one line only).
const adapt = (m, g, o) => {
  const h = headline(g.to, g.occ), sec = secondLine(g.msg, g.occ, g.to);
  return [{ occ: g.occ, to: g.to, head: h.text, ha: [h.a, h.b], msg: sec.lone ? '' : sec.text || SOFT[g.occ] || SOFT.bday, ...(sec.lone ? { lone: true } : {}), from: g.from, n: g.n,
    ...(g.day ? { day: g.day } : {}) }, { brand: !!o.brand, lay: LAY }];
};
const own = (m) => String(m.FIXED_TEXT || '');

/** key -> { file, faces: [family, weight, style, font dir] (the sheets to put in the page), words(m) (its fixed words), input(m, g, opts) -> [g, opts] } */
export const BOARDS = Object.freeze({
  friends: Object.freeze({
    file: './friends.js',
    faces: [['Jua', 400, 'normal', 'jua'], ['Gowun Dodum', 400, 'normal', 'gowun-dodum']],
    words: own, input: adapt,
  }),
  paper: Object.freeze({
    file: './paper.js',
    faces: [['Gowun Batang', 400, 'normal', 'gowun-batang'], ['Gowun Batang', 700, 'normal', 'gowun-batang'], ['Nanum Pen Script', 400, 'normal', 'nanum-pen-script']],
    words: own, input: adapt,
  }),
  poster: Object.freeze({
    file: './poster.js',
    faces: [['Noto Serif KR', 900, 'normal', 'noto-serif-kr'], ['Gothic A1', 500, 'normal', 'gothic-a1'], ['Gothic A1', 700, 'normal', 'gothic-a1'], ['Gothic A1', 800, 'normal', 'gothic-a1'],
      ['Playfair Display', 700, 'italic', 'playfair-display'], ['Playfair Display', 900, 'italic', 'playfair-display']],
    words: own, input: adapt,
  }),
  ticket: Object.freeze({
    file: './ticket.js',
    faces: [['Black Han Sans', 400, 'normal', 'black-han-sans'], ['IBM Plex Sans KR', 500, 'normal', 'ibm-plex-sans-kr'], ['IBM Plex Sans KR', 700, 'normal', 'ibm-plex-sans-kr'],
      ['Nanum Gothic Coding', 400, 'normal', 'nanum-gothic-coding'], ['Nanum Gothic Coding', 700, 'normal', 'nanum-gothic-coding']], // the coding face: digits and Latin only (its Latin slices)
    words: own, input: adapt,
  }),
  cake: Object.freeze({
    file: './cake.js',
    faces: [['Jua', 400, 'normal', 'jua'], ['Gaegu', 700, 'normal', 'gaegu'], ['Nanum Pen Script', 400, 'normal', 'nanum-pen-script']],
    words: own, input: adapt,
  }),
  pixel: Object.freeze({
    file: './pixel.js',
    faces: [['Do Hyeon', 400, 'normal', 'do-hyeon']],
    words: own, input: adapt,
  }),
});
for (const k of STYLE_KEYS) if (!BOARDS[k]) throw new Error('boards: no painter for card style ' + k);
/** The maker's list: [{ key, name, note }] in giftrules.js CARD_STYLES order. */
export const styleList = () => STYLE_KEYS.map((key) => ({ key, ...CARD_STYLES[key] }));

// ---- loading -----------------------------------------------------------------------------------------------------------------
const MOD = new Map(), MODP = new Map(); // key -> the module / its import
const GEN = Object.fromEntries(STYLE_KEYS.map((k) => [k, 0])); // a style's loads so far (a kept card drawn before a load is not used after it)
const HAVE = new Map(); // key -> Set of the characters whose font slices have arrived
const CSS = new Map(); // font dir -> Promise<boolean> (its sheet is in the page)
const ASKED = new Map(); // key -> Promise of the load in flight
const MISS = new Map(); // key -> when its sheets last failed (offline): asked again only FONT_RETRY later, not on every paint
const FONT_RETRY = 30000;
const HEARS = new Set();
let told = 0;
function tell(key) {
  GEN[key] = (GEN[key] || 0) + 1;
  if (told) return;
  told = 1;
  Promise.resolve().then(() => { told = 0; for (const f of [...HEARS]) { try { f(key); } catch { /* one painter's trouble is its own */ } } }); // no timer: the pages' tests count them
}
/** cb(styleKey) after a style's module or fonts arrived (several at once: one call). -> a function that stops it. */
export function onBoards(cb) { HEARS.add(cb); return () => HEARS.delete(cb); }

/** The style's module (a Promise; null when it cannot be had, then giftart.js keeps the LED board). */
export function loadBoard(key) {
  const k = STYLE_KEYS.includes(key) ? key : STYLE_DEFAULT;
  if (!MODP.has(k)) {
    MODP.set(k, import(BOARDS[k].file + V).then((m) => { MOD.set(k, m); tell(k); return m; }, () => { MODP.delete(k); return null; }));
  }
  return MODP.get(k);
}
const hasDoc = () => typeof document !== 'undefined' && !!document.fonts && typeof document.createElement === 'function';
function sheet(dir) {
  if (!CSS.has(dir)) {
    CSS.set(dir, new Promise((res) => {
      try {
        const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/assets/fonts/' + dir + '/font.css' + V;
        l.onload = () => res(true); l.onerror = () => { CSS.delete(dir); res(false); };
        document.head.appendChild(l);
      } catch { res(false); }
    }));
  }
  return CSS.get(dir);
}
const chars = (t) => new Set(Array.from(String(t || '')).filter((ch) => ch.trim()));
/** Whether every character of text has its font slices here for the style (no document: always, nothing to wait for). */
export function fontsHave(key, text) {
  if (!hasDoc()) return true;
  const have = HAVE.get(key); if (!have) return false;
  for (const ch of chars(text)) if (!have.has(ch)) return false;
  return true;
}
/** Asks for the style's faces with text's characters (the style's fixed words with them). Resolves when they have come or failed. */
export function loadFonts(key, text = '') {
  const k = STYLE_KEYS.includes(key) ? key : STYLE_DEFAULT;
  if (!hasDoc()) return Promise.resolve();
  const prev = ASKED.get(k) || Promise.resolve();
  const run = prev.then(async () => {
    const m = MOD.get(k) || await loadBoard(k);
    const all = COMMON + (m ? BOARDS[k].words(m) : '') + String(text || '');
    if (fontsHave(k, all) || Date.now() - (MISS.get(k) || 0) < FONT_RETRY) return;
    const B = BOARDS[k];
    const ok = await Promise.all([...new Set(B.faces.map((f) => f[3]))].map(sheet));
    if (!ok.every(Boolean)) { MISS.set(k, Date.now()); return; } // offline or refused: the fallback faces stay; asked again later
    try { await Promise.all(B.faces.map(([fam, w, st]) => document.fonts.load(`${st === 'italic' ? 'italic ' : ''}${w} 40px "${fam}"`, all))); } catch { return; }
    try { if (m && typeof m.boardFontsReady === 'function') await m.boardFontsReady(all); } catch { /* its kept grounds stay as they are */ } // the module's own: what it keeps drawn is drawn again with the faces
    const have = HAVE.get(k) || new Set(); for (const ch of chars(all)) have.add(ch); HAVE.set(k, have);
    tell(k);
  });
  ASKED.set(k, run.catch(() => { }));
  return run.catch(() => { });
}

// ---- drawing ---------------------------------------------------------------------------------------------------------------
const CACHE_N = 8, CACHE = new Map(); // key -> a canvas holding a drawn card (the oldest goes first)
const wordsOf = (gg) => [gg.to, gg.msg, gg.from, gg.head].filter(Boolean).join('');
/** The fields of g a card is drawn from, cleaned (what the cache is keyed by too). */
function fieldsOf(g) {
  const occ = hasOwn(OCCASIONS, String(g?.occ)) ? String(g.occ) : 'bday';
  return { occ, to: String(g?.to ?? ''), msg: String(g?.msg ?? ''), from: occ === 'me' ? '' : String(g?.from ?? ''), n: Math.max(0, Math.floor(Number(g?.n) || 0)), day: String(g?.day || '') };
}
/** Draws board g in its style on canvas. -> true, or false while the style's module is not here yet (it is asked for) or when it could
 *  not draw here (a module that throws, say where Path2D is missing): giftart.js then draws the LED board. */
export function drawCard(canvas, g = {}, opts = {}) {
  const key = styleOf(g), m = MOD.get(key);
  if (!m) { loadBoard(key); return false; }
  const [gg, oo] = BOARDS[key].input(m, fieldsOf(g), opts || {});
  if (!fontsHave(key, wordsOf(gg))) loadFonts(key, wordsOf(gg));
  const W = canvas.width, H = canvas.height;
  if (!hasDoc()) { try { m.drawBoard(canvas, gg, oo); return true; } catch { return false; } }
  const ck = [key, GEN[key], W, H, JSON.stringify(gg), JSON.stringify(oo)].join('|');
  let kept = CACHE.get(ck);
  if (kept) { CACHE.delete(ck); CACHE.set(ck, kept); } else {
    kept = document.createElement('canvas'); kept.width = W; kept.height = H;
    try { m.drawBoard(kept, gg, oo); } catch { return false; }
    CACHE.set(ck, kept);
    while (CACHE.size > CACHE_N) CACHE.delete(CACHE.keys().next().value);
  }
  const c = canvas.getContext('2d');
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.drawImage(kept, 0, 0); c.restore();
  return true;
}
/** Resolves once board g's style and the fonts for its words are here; with ms, after ms at the latest (a slow font never holds the share
 *  card back). */
export async function cardReady(g = {}, ms = 0) {
  const key = styleOf(g);
  const work = (async () => {
    const m = await loadBoard(key); if (!m) return;
    const [gg] = BOARDS[key].input(m, fieldsOf(g), {});
    await loadFonts(key, wordsOf(gg));
  })();
  await (ms > 0 ? Promise.race([work, new Promise((r) => setTimeout(r, ms))]) : work);
}
