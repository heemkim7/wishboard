// The 15-second film's words (2026-11-29, growth plan module 2): the headline that counts the friends, the bar of their 롤링페이퍼 lines along
// the foot (the 합본 에디션 from tier 2), the free film's watermark as that bar's channel plate inside the story apps' safe areas, the words
// of the mark from BRAND_WATERMARK_TEXT, the lines reaching the film only when the page may show them, and saving or sharing the film
// (the share sheet with its words, a download, or a video to long-press in an app's own browser) with the funnel counted once.
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fakeDom, GUEST } from './gift-fakedom.mjs';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'cloudflare:workers') return { url: new URL('./cf-stub.mjs', import.meta.url).href, shortCircuit: true };
    return next(specifier, context);
  },
});
globalThis.WebSocketRequestResponsePair ??= class { constructor(req, res) { this.req = req; this.res = res; } };

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const V = '?v=' + (read('index.html').match(/main\.js\?v=([^'"]+)/) || [])[1]; // the build query the pages import their modules under
const KST = (s) => Date.parse(s + '+09:00');

// A canvas whose context records every fillText with the state it was drawn in (fill, alpha, font), and every other call.
function canvas(w = 1024, h = 576) {
  const calls = [], words = [];
  const st = {};
  const ctx = new Proxy(st, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return (s) => ({ width: Array.from(String(s)).length * 0.9 * Number(/([\d.]+)px/.exec(t.font || '')?.[1] || 10), actualBoundingBoxAscent: 20 });
      if (k === 'fillText') return (s, x, y) => { words.push({ s: String(s), x, y, fill: t.fillStyle, alpha: t.globalAlpha ?? 1, font: t.font || '' }); calls.push(['fillText', String(s), x, y]); };
      if (/^create/.test(String(k))) return () => ({ addColorStop() {} });
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray([200, 60, 40, 255]) });
      return (...a) => { calls.push([String(k), ...a.map((x) => (typeof x === 'object' ? '[obj]' : x))]); };
    },
    set(t, k, v) { t[k] = v; calls.push(['=' + String(k), typeof v === 'object' ? '[obj]' : v]); return true; },
  });
  return { width: w, height: h, calls, words, isConnected: true, getContext: () => ctx };
}
globalThis.OffscreenCanvas ??= class { constructor(w, h) { const c = canvas(w, h); this.width = w; this.height = h; this.calls = c.calls; this.getContext = c.getContext; } };
globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} roundRect() {} addPath() {} };
const DOC = { createElement: () => canvas() };
globalThis.document = DOC;

const R = await import('../filmrules.js' + V);
const F = await import('../giftfilm.js' + V);
const CA = await import('../crowdart.js' + V);
const G = await import('../giftrules.js');
const A = await import('../plaza-account.js');
const { FILM_SAFE, FILM_TICKER, FILM_MARK } = R;

const DAY = '2026-11-25', WIN = { a: KST('2026-11-25T18:00:00'), b: KST('2026-11-26T18:00:00') };
const AFTER = KST('2026-11-25T19:00:00'), BEFORE = KST('2026-11-24T12:00:00');
const LINES = [{ id: 'm1', nick: '지수', txt: '민지야 생일 축하해!' }, { id: 'm2', nick: '하늘', txt: '오늘 하루 최고로 행복하길' }, { id: 'm3', nick: '준호', txt: '케이크 꼭 먹어' }];
// A board's view after its reveal as the Worker sends it (paper open), pn the maker and three friends: tier 2.
const board = (o = {}) => ({ id: 'abcd1234', to: '민지', from: '지수', occ: 'bday', msg: '생일 축하해!', th: 'party', day: DAY, ...WIN, phase: 'live', lk: 1, n: 3, vid: null, paper: LINES, open: true, takes: true, pn: 4, ct: 2, ...o });
const nicks = (words) => new Set(words.map((w) => w.s));

describe('the headline (filmrules.js filmHeadline)', () => {
  it('counts the friends besides the maker (pn - 1); the maker alone keeps the plain line; 내 전광판 never says 위해', () => {
    assert.equal(R.filmHeadline(board()), '민지님을 위해 친구 3명이 모였어요');
    assert.equal(R.filmHeadline(board({ pn: 2 })), '민지님을 위해 친구 1명이 모였어요');
    assert.equal(R.filmHeadline(board({ pn: 1 })), '민지님을 위한 전광판이 켜졌어요');
    assert.equal(R.filmHeadline(board({ pn: undefined })), '민지님을 위한 전광판이 켜졌어요', 'an old copy without pn: the maker alone');
    assert.equal(R.filmHeadline(board({ occ: 'me', pn: 5 })), '친구 4명이 민지님의 전광판을 밝혔어요');
    assert.equal(R.filmHeadline(board({ occ: 'me', pn: 1 })), '민지님의 전광판이 켜졌어요');
    assert.doesNotMatch(R.filmHeadline(board({ occ: 'me', pn: 3 })), /위해|위한/);
    assert.equal(R.filmHeadline(board({ to: '김선생님' })), '김선생님을 위해 친구 3명이 모였어요', 'a name ending in 님 gets no second 님');
    assert.equal(R.filmHeadline(board({ to: '' , pn: 1 })), '당신을 위한 전광판이 켜졌어요');
  });
});

describe('what the bar may show (filmrules.js filmLines, tickerOf)', () => {
  it('only lines the page may show: none before the reveal, none on a hidden view, none while the paper is closed or missing', () => {
    assert.deepEqual(R.filmLines(board(), AFTER).map((x) => x.nick), ['지수', '하늘', '준호']);
    assert.deepEqual(R.filmLines(board(), BEFORE), [], 'before the reveal, even if a copy carried lines');
    assert.deepEqual(R.filmLines(board({ hide: 1 }), AFTER), [], 'publicView hide');
    assert.deepEqual(R.filmLines(board({ open: false }), AFTER), []);
    assert.deepEqual(R.filmLines(board({ paper: null }), AFTER), []);
    assert.deepEqual(R.filmLines(null, AFTER), []);
    // a 점등식 board: its reveal is the lighting, not midnight
    const cer = board({ cer: 1, fx: 1, a: KST('2026-11-25T20:00:00') });
    if (G.cerStart(cer)) { assert.deepEqual(R.filmLines(cer, KST('2026-11-25T19:00:00')), []); assert.equal(R.filmLines(cer, KST('2026-11-25T20:30:00')).length, 3); }
  });
  it('the Worker\'s view is the source: a reported or deleted line is not in it, so it never reaches the film', () => {
    const v = G.giftView({ ...board(), paper: LINES.slice(0, 2), a: WIN.a, b: WIN.b, lk: 0 }, AFTER);
    assert.deepEqual(R.filmLines(v, AFTER).map((x) => x.id ?? x.nick), ['지수', '하늘']);
    const pub = G.publicView(G.giftView({ ...board(), lk: 1, day: '2026-11-30', a: KST('2026-11-30T18:00:00'), b: KST('2026-12-01T18:00:00') }, AFTER), AFTER);
    assert.equal(pub.hide, 1); assert.deepEqual(R.filmLines(pub, AFTER), [], 'a view before its day');
  });
  it('trimmed to the paper\'s limits, control and direction marks gone, markup kept as plain text (drawn with fillText only); 친구 for no name', () => {
    const odd = board({ paper: [{ nick: 'a‮b\u0007c', txt: '  <img src=x onerror=alert(1)>\n줄 ' }, { nick: '', txt: 'x'.repeat(90) }, { nick: 'n'.repeat(30), txt: '' }] });
    const got = R.filmLines(odd, AFTER);
    assert.deepEqual(got[0], { nick: 'abc', txt: '<img src=x onerror=alert(1)> 줄' });
    assert.equal(got[1].nick, '친구'); assert.equal(Array.from(got[1].txt).length, G.GIFT.paper.txtMax);
    assert.equal(got.length, 2, 'an empty line is no line');
    assert.equal(/\.fillText\(|getContext/.test(read('filmrules.js')), false, 'the rules draw nothing');
    assert.equal(/innerHTML|insertAdjacentHTML/.test(read('giftfilm.js') + read('filmrules.js')), false);
  });
  it('at most FILM_TICKER.max (6), one line per name first (more friends in the bar), in the page\'s order', () => {
    const many = [];
    for (let i = 0; i < 20; i++) many.push({ nick: i < 10 ? '같은이름' : '친구' + i, txt: '한 줄 ' + i });
    const got = R.filmLines(board({ paper: many }), AFTER);
    assert.equal(got.length, FILM_TICKER.max);
    assert.equal(got.filter((x) => x.nick === '같은이름').length, 1, 'the repeated name once: other names first');
    assert.ok(got.every((x, i) => i === 0 || many.findIndex((m) => m.txt === x.txt) > many.findIndex((m) => m.txt === got[i - 1].txt)), 'in order');
  });
  it('tier 2+ with lines: the 합본 에디션; tier 1: the board\'s own message first, the lines after it plainly; nothing to say: no bar', () => {
    const ed = R.tickerOf(board(), { now: AFTER });
    assert.equal(ed.edition, true); assert.equal(ed.label, '합본 에디션 · 친구 3명'); assert.deepEqual(ed.items.map((x) => x.nick), ['지수', '하늘', '준호']);
    const one = R.tickerOf(board({ pn: 2, ct: 1, paper: LINES.slice(0, 1) }), { now: AFTER });
    assert.equal(one.edition, false); assert.equal(one.label, '');
    assert.deepEqual(one.items, [{ nick: '지수', txt: '생일 축하해!', basic: true }, { nick: '지수', txt: '민지야 생일 축하해!' }]);
    assert.deepEqual(R.tickerOf(board({ pn: 1, ct: 1, paper: [] }), { now: AFTER }).items, [{ nick: '지수', txt: '생일 축하해!', basic: true }]);
    assert.equal(R.tickerOf(board({ occ: 'me', from: '', pn: 1, ct: 1, paper: [] }), { now: AFTER }).items[0].nick, '', '내 전광판: no sender');
    assert.equal(R.tickerOf(board({ msg: '', pn: 1, ct: 1, paper: [] }), { now: AFTER }), null);
    const early = R.tickerOf(board(), { now: BEFORE });
    assert.equal(early.edition, false, 'tier 2 before the reveal has no friends\' lines: the board\'s own line only'); assert.equal(early.items.length, 1);
    assert.equal(R.tickerOf(board({ ct: 1, pn: 1 }), { now: AFTER, tier: 3 }).edition, true, 'the painter\'s tier (a localhost ?ct=) decides');
  });
});

describe('where the bar and the plate go (fractions of the 9:16 frame)', () => {
  const sizes = [[720, 1280], [1080, 1920], [540, 960]];
  it('inside the story apps\' safe areas: below the top 15 %, above the bottom 18 %, under the outro\'s band', () => {
    for (const [W, H] of sizes) for (const ed of [false, true]) {
      const b = R.tickerBox(W, H, ed), top = ed ? b.tab.top : b.top;
      assert.ok(b.bottom <= H * (1 - FILM_SAFE.bottom), `${W} ${ed}: foot ${b.bottom / H}`);
      assert.ok(top >= H * FILM_SAFE.top, `${W} ${ed}: top ${top / H}`);
      assert.ok(top >= H * 0.695, `${W} ${ed}: under the outro band (56.5-69.5 %): ${top / H}`);
      assert.ok(b.h >= H * 0.05 && b.size >= 14, 'readable');
    }
    const t1 = R.tickerBox(720, 1280), t2 = R.tickerBox(720, 1280, true);
    assert.deepEqual([t1.top, t1.bottom, t2.top, t2.tab.top], [970, 1037, 955, 917]); // 75.8-81 %, 74.6-81 %, the tab from 71.6 %
    assert.ok(t2.h > t1.h && t2.size > t1.size, 'the 합본 에디션 is larger');
  });
  it('the plate: at the bar\'s left end, inside it, at most 42 % of the width; a long host is set smaller, never wider', () => {
    const meas = (s, px) => Array.from(String(s)).length * 0.6 * px;
    for (const [W, H] of sizes) {
      const b = R.tickerBox(W, H), p = R.plateOf(W, b, meas, 'Wish Board', 'studio.wishboard.workers.dev');
      assert.ok(p.w <= W * FILM_MARK.max + 1 && p.w >= W * FILM_MARK.min - 1);
      assert.ok(p.wordY - p.wordSize / 2 >= b.top && p.hostY + p.hostSize / 2 <= b.bottom, 'its words inside the bar');
      const long = R.plateOf(W, b, meas, 'Wish Board', 'a-very-long-preview-host-name.pages.example.com');
      assert.ok(long.hostSize < p.hostSize && meas(long.host, long.hostSize) <= W * FILM_MARK.max - 2 * b.pad + 1);
    }
    assert.ok(FILM_MARK.alpha >= 0.55 && FILM_MARK.alpha <= 0.65);
  });
  it('the scroll: every line goes by before the fade at a readable speed; long lines are shortened (never under minTxt); few lines go round again', () => {
    const W = 720, span = 520, size = 29, meas = (s) => Array.from(String(s)).length * size * 0.9;
    const dur = FILM_TICKER.t1 - FILM_TICKER.t0;
    const few = R.fitTicker([{ nick: '지수', txt: '생일 축하해' }], meas, { W, span, size });
    assert.equal(few.speed, W * FILM_TICKER.speed[0], 'the slowest speed');
    assert.ok(R.tickerRuns(few, 12, W - span, W).length >= 1, 'it comes round again');
    const full = Array.from({ length: 12 }, (_, i) => ({ nick: '친구열글자까지닉네' + i, txt: '가'.repeat(60) }));
    const fit = R.fitTicker(full, meas, { W, span, size });
    assert.ok(fit.lim < 60 && fit.lim >= FILM_TICKER.minTxt, 'shortened: ' + fit.lim);
    assert.ok(fit.speed <= W * FILM_TICKER.hard + 1e-6);
    assert.ok(fit.segs.every((s) => Array.from(s.txt).length <= fit.lim));
    if (fit.need <= W * FILM_TICKER.hard) { const end = W - fit.speed * dur + fit.L - fit.sep; assert.ok(end <= W - span + 1, 'the last line\'s end has passed the reading start by t1'); }
    const mid = R.fitTicker(full.slice(0, 5).map((x) => ({ ...x, txt: '가'.repeat(14) })), meas, { W, span, size });
    assert.ok(mid.speed <= W * FILM_TICKER.speed[1] + 1e-6 && mid.lim === 60, 'a handful of short lines need no cut');
    assert.deepEqual(R.tickerRuns(fit, FILM_TICKER.t0, W - span, W), [], 'nothing in sight when the bar comes up: they enter from the right');
    assert.ok(R.tickerRuns(fit, FILM_TICKER.t0 + 0.8, W - span, W).length >= 1);
  });
});

describe('the film draws it (giftfilm.js paintTicker, createFilm)', () => {
  const frame = (g, t, o = {}) => { const c = canvas(720, 1280); F.createFilm(c, g, { now: () => AFTER, ...o }).draw(t); return c; };
  const sweep = (g, o = {}) => { const c = canvas(720, 1280), f = F.createFilm(c, g, { now: () => AFTER, ...o }); for (let t = 0.2; t < 15; t += 0.1) f.draw(t); return c; };
  it('the headline at the top, below the top 15 %', () => {
    const c = frame(board(), 2);
    const head = c.words.find((w) => w.s === '민지님을 위해 친구 3명이 모였어요'); assert.ok(head);
    assert.equal(head.y, 1280 * F.HEAD_Y[1]);
    assert.ok(c.words.find((w) => w.s === '오늘 밤, 뉴욕 타임스퀘어').y - 20 >= 1280 * FILM_SAFE.top);
  });
  it('the 합본 에디션: the tab, every friend\'s name in the neon over the 15 s, their lines in white, nothing before the reveal', () => {
    const c = sweep(board());
    const tab = c.words.find((w) => w.s === '합본 에디션 · 친구 3명'); assert.ok(tab, 'the tab');
    const neon = CA.CROWD_NEON.bday;
    for (const n of ['지수', '하늘', '준호']) assert.ok(c.words.some((w) => w.s === n && w.fill === neon), n + ' in the neon');
    for (const l of LINES) assert.ok(c.words.some((w) => w.s === l.txt && w.fill === '#ffffff'), l.txt);
    for (const w of c.words.filter((x) => ['지수', '하늘', '준호'].includes(x.s))) assert.ok(w.y >= 1280 * FILM_SAFE.top && w.y <= 1280 * (1 - FILM_SAFE.bottom));
    const early = sweep(board(), { now: () => BEFORE });
    assert.equal([...nicks(early.words)].some((s) => LINES.some((l) => l.txt === s) || ['하늘', '준호'].includes(s)), false, 'no friend\'s line before the reveal');
    assert.equal(early.words.some((w) => /합본 에디션/.test(w.s)), false);
  });
  it('tier 1: the board\'s own message as the bar\'s line (its sender in the amber), then the lines plainly', () => {
    const c = sweep(board({ pn: 2, ct: 1, paper: LINES.slice(1, 2) }));
    assert.ok(c.words.some((w) => w.s === '생일 축하해!' && w.fill === '#ffffff'));
    assert.ok(c.words.some((w) => w.s === '지수' && w.fill === '#ffb020'));
    assert.ok(c.words.some((w) => w.s === '하늘' && w.fill === '#ffb020'));
    assert.equal(c.words.some((w) => /합본 에디션/.test(w.s)), false);
  });
  it('the watermark: six faint copies of the name across the picture, all through the film; not on a clean board', () => {
    const c = frame(board(), 0.3), marks = c.words.filter((w) => w.s === G.brandWord());
    assert.equal(marks.length, G.BRAND_WASH.n, 'even before the bar comes up');
    for (const p of marks) assert.ok(p.alpha <= 0.08 && p.alpha >= 0.04 && p.fill === '#ffffff', `${p.alpha} ${p.fill}`);
    assert.equal(c.words.some((w) => / · /.test(w.s) && w.s.startsWith(G.brandWord())), false, 'not the old centred pill');
    const late = frame(board(), 12.4); assert.equal(late.words.filter((w) => w.s === G.brandWord()).length, G.BRAND_WASH.n);
    assert.equal(sweep(board({ clean: 1 })).words.some((w) => w.s === G.brandWord()), false, 'a clean board: no mark');
    assert.ok(sweep(board({ clean: 1 })).words.some((w) => w.s === '지수'), 'the lines stay on a clean film');
    const bare = frame(board({ msg: '', pn: 1, ct: 1, paper: [] }), 6), b = R.tickerBox(720, 1280);
    assert.equal(bare.words.filter((w) => w.s === G.brandWord()).length, G.BRAND_WASH.n);
    assert.equal(bare.calls.some((x) => x[0] === 'fillRect' && x[1] === 0 && x[2] === b.top && x[3] === 720), false, 'no empty bar');
  });
  it('the mark\'s words: <meta name="wb-mark"> (BRAND_WATERMARK_TEXT) when it is plain English type, else Wish Board; the host stays brandHost', () => {
    const meta = (v) => ({ ...DOC, querySelector: (q) => (q === 'meta[name="wb-mark"]' ? { getAttribute: () => v } : q === 'meta[name="wb-brand"]' ? { getAttribute: () => 'wishboard.kr' } : null) });
    try {
      globalThis.document = meta('MY CHANNEL');
      assert.equal(G.brandWord(), 'MY CHANNEL'); assert.equal(G.brandText('x.example'), 'MY CHANNEL · x.example');
      const c = frame(board(), 3); assert.equal(c.words.filter((w) => w.s === 'MY CHANNEL').length, G.BRAND_WASH.n);
      globalThis.document = meta('<b>x</b>'); assert.equal(G.brandWord(), 'Wish Board');
    } finally { globalThis.document = DOC; }
    assert.equal(G.brandWord(), 'Wish Board');
  });
  it('a tier-1 film is the same frame for an old copy and ct 1, and the bar\'s lines are read again at each play', () => {
    for (const t of [2, 9.5, 12.4]) assert.deepEqual(frame({ ...board({ pn: 1, paper: [] }), ct: 1 }, t).calls, frame({ ...board({ pn: 1, paper: [] }), ct: undefined }, t).calls);
    const g = board({ paper: LINES.slice(0, 1), pn: 2, ct: 1 }), c = canvas(720, 1280), f = F.createFilm(c, g, { now: () => AFTER });
    assert.equal(f.edition, false);
    g.paper = LINES; g.pn = 4; g.ct = 2; // two more friends wrote while the page was open
    assert.equal(f.edition, true); assert.equal(f.ticker().edition, true);
  });
  it('the plaza\'s 15 s recording paints the same bar and plate, its clock from the recording\'s start', () => {
    const s = read('gift.js');
    assert.match(s, /const lines = tickerFor\(g, \{ now: nowMs\(\), mark: filmMark\(g\), host: brandHost\(\) \}\);/);
    assert.match(s, /words\(c, W, H, \(performance\.now\(\) - t0\) \/ 1000, g, O, lines, rec0 \? \(performance\.now\(\) - rec0\) \/ 1000 : -1\);/);
    assert.match(s, /rec0 = performance\.now\(\);\n      blob = await recordCanvas\(comp, 15200/);
    assert.match(s, /const line = filmHeadline\(g\);/);
    assert.equal(/paintBrand/.test(s), false);
    // a recording that has not started: the faint name, no bar yet (the host is not on the picture)
    const c = canvas(720, 1280), st = F.tickerFor(board(), { now: AFTER, mark: true, host: 'sq.example' });
    G.paintWash(c.getContext(), 720, 1280, st.word);
    F.paintTicker(c.getContext(), 720, 1280, -1, st);
    assert.deepEqual(c.words.map((w) => w.s), Array(G.BRAND_WASH.n).fill('Wish Board'));
    assert.equal(c.words.some((w) => w.s === 'sq.example'), false);
    F.paintTicker(c.getContext(), 720, 1280, 6, st);
    assert.ok(c.words.some((w) => w.s === '합본 에디션 · 친구 3명'));
  });
});

describe('the watermark words on the Worker (BRAND_WATERMARK_TEXT)', () => {
  it('plaza-account.js: the var when it is plain English type, else Wish Board (with or without the var)', () => {
    assert.equal(A.brandMark({}), 'Wish Board'); assert.equal(A.brandMark(undefined), 'Wish Board');
    assert.equal(A.brandMark({ BRAND_WATERMARK_TEXT: '  My   Channel ' }), 'My Channel');
    for (const bad of ['', '<b>x</b>', '위시보드', 'x', 'A'.repeat(25), 'javascript:alert(1)']) assert.equal(A.brandMark({ BRAND_WATERMARK_TEXT: bad }), 'Wish Board', bad);
    assert.equal(A.markText('Wish Board'), 'Wish Board');
  });
  it('wrangler.jsonc: the new var beside the old ones (none dropped), Wish Board, not a domain we do not own', () => {
    const w = JSON.parse(read('wrangler.jsonc').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n'));
    assert.deepEqual(Object.keys(w.vars), ['PUBLIC_SITE_URL', 'BRAND_DISPLAY_DOMAIN', 'BRAND_WATERMARK_TEXT']);
    assert.equal(w.vars.BRAND_WATERMARK_TEXT, 'Wish Board'); assert.equal(A.brandMark(w.vars), 'Wish Board');
  });
  it('the gift page carries <meta name="wb-mark">; /rt/config carries mark only when it is not the default; the plaza puts it in its head', async () => {
    assert.match(read('giftsrv.js'), /<meta name="wb-mark" content="' \+ esc\(brandMark\(env\)\) \+ '">'/);
    assert.match(read('net.js'), /markMeta\(j\?\.mark\);/);
    const W = (await import('../worker.js')).default, keep = globalThis.fetch;
    globalThis.fetch = async () => new Response('{}', { status: 404 }); // the config's background reads (starter slots, forget probe) go nowhere
    try {
      const env = (o) => ({ ...o, METER: { idFromName: (n) => n, get: () => new Proxy({}, { get: () => async () => ({ l: 0, lvl: 0 }) }) }, ROOM: { idFromName: (n) => n, get: () => ({}) } });
      const cfg = async (e) => (await W.fetch(new Request('https://sq.example/rt/config'), e, { waitUntil() {}, passThroughOnException() {} })).json();
      assert.equal('mark' in (await cfg(env({}))), false, 'no var: nothing new on the boot path');
      assert.equal('mark' in (await cfg(env({ BRAND_WATERMARK_TEXT: 'Wish Board' }))), false);
      assert.equal((await cfg(env({ BRAND_WATERMARK_TEXT: 'MY TV' }))).mark, 'MY TV');
      assert.equal('mark' in (await cfg(env({ BRAND_WATERMARK_TEXT: '<script>' }))), false);
    } finally { globalThis.fetch = keep; }
  });
});

describe('saving and sharing the film (giftpage.js saveVideo)', () => {
  const at = AFTER;
  const pageOf = (g, o = {}) => fakeDom({ path: '/g/' + g.id, data: { id: g.id, gift: g, now: at, media: o.media ?? false }, at, store: { masil_gt: GUEST() }, rec: true, ...o });
  const barFilm = (P) => P.controls(P.all('div').find((n) => /^actbar\b/.test(n.className)))[0]; // 2026-11-30: 영상 저장 is the bar's first button
  const recorder = () => class { constructor() { this.mimeType = 'video/webm'; } start() {} stop() { this.ondataavailable?.({ data: new Blob(['x'], { type: 'video/webm' }) }); this.onstop?.(); } };
  const stageCanvas = (P) => P.all('canvas').find((n) => /^stage/.test(n.parent?.className));
  const events = (P, name) => P.sent.filter((s) => s.url === '/rt/event' && s.body?.name === name).map((s) => s.body.p);
  const run = async (P) => { for (let i = 0; i < 4; i++) await P.timers(); };
  it('the rolling-paper form says the lines can be in the film', async () => {
    const P = pageOf(board());
    try { await P.load('giftpage.js'); assert.equal(P.says(/^남긴 닉네임과 한 줄은 축하 영상에도 나올 수 있어요\.$/), true); } finally { P.done(); }
    assert.match(read('legal.js'), /롤링페이퍼에 남긴 닉네임과 메시지는 그 선물 전광판의 15초 축하 영상에도 나올 수 있고/);
  });
  it('the share sheet first, with the file and the film\'s words; video_generate_complete and video_save_or_share how=share once', async () => {
    const P = pageOf(board());
    try {
      await P.load('giftpage.js');
      globalThis.MediaRecorder = recorder(); stageCanvas(P).captureStream = () => ({ getTracks: () => [] });
      const shared = []; navigator.canShare = (o) => Array.isArray(o?.files); navigator.share = async (o) => { shared.push(o); };
      await P.press(barFilm(P)); await run(P);
      assert.equal(shared.length, 1); assert.equal(shared[0].files.length, 1); assert.match(shared[0].files[0].name, /^wishboard-abcd1234\.webm$/);
      assert.equal(shared[0].title, '민지님을 위한 15초 축하 영상'); assert.match(shared[0].text, /^친구 3명의 이름이 함께 나오는/);
      assert.deepEqual(events(P, 'video_generate_complete'), [{ kind: 'film' }]);
      assert.deepEqual(events(P, 'video_save_or_share'), [{ how: 'share', kind: 'film' }]);
      assert.equal(P.says(/^친구들 이름이 들어간 합본 영상을 저장했어요/), true);
    } finally { P.done(); }
  });
  it('no share sheet with files: a download (how=download)', async () => {
    const P = pageOf(board({ pn: 1, ct: 1, paper: [] }));
    try {
      await P.load('giftpage.js');
      globalThis.MediaRecorder = recorder(); stageCanvas(P).captureStream = () => ({ getTracks: () => [] });
      const a = []; const make = P.doc.createElement; P.doc.createElement = (t) => { const n = make(t); if (t === 'a') { n.click = () => a.push(n.download); } return n; };
      URL.revokeObjectURL ??= () => {};
      await P.press(barFilm(P)); await run(P);
      assert.deepEqual(a, ['wishboard-abcd1234.webm']);
      assert.deepEqual(events(P, 'video_save_or_share'), [{ how: 'download', kind: 'film' }]);
    } finally { P.done(); }
  });
  it("in KakaoTalk the button moves the page to the phone browser (nothing recorded here); a browser with no way out keeps the guide and a video to long-press", async () => {
    let P = pageOf(board());
    try {
      await P.load('giftpage.js');
      navigator.userAgent = 'Mozilla/5.0 KAKAOTALK 10.4.5';
      globalThis.MediaRecorder = recorder(); stageCanvas(P).captureStream = () => ({ getTracks: () => [] });
      let shared = 0; navigator.canShare = () => true; navigator.share = async () => { shared++; };
      await P.press(barFilm(P)); await run(P);
      assert.equal(shared, 0, 'no share sheet in an app browser');
      assert.equal(P.says(/^브라우저로 옮겨 드릴게요/), true);
      assert.deepEqual(events(P, 'video_generate_complete'), []);
      assert.match(read('giftpage.js'), /externalRoutes\(navigator\.userAgent, location\.href\)\[0\]/);
    } finally { P.done(); }
    P = pageOf(board());
    try {
      await P.load('giftpage.js');
      navigator.userAgent = 'Mozilla/5.0 (iPhone) Instagram 300.0'; // no automatic way out
      globalThis.MediaRecorder = recorder(); stageCanvas(P).captureStream = () => ({ getTracks: () => [] });
      let shared = 0; navigator.canShare = () => true; navigator.share = async () => { shared++; };
      await P.press(barFilm(P)); await run(P);
      assert.equal(shared, 0);
      const keep = P.all('div').find((n) => n.className === 'keepbox'); assert.ok(keep, 'the video under the film');
      const v = keep.kids[0]; assert.equal(v.tag, 'video'); assert.equal(v.attrs.controls, ''); assert.equal(v.attrs.playsinline, ''); assert.match(v.src || v.attrs.src || '', /^blob:/);
      assert.match(keep.kids[1].textContent, /Safari\(또는 Chrome\)로 열어 다시 눌러 주세요$/);
      assert.deepEqual(events(P, 'video_save_or_share'), [], 'nothing kept yet');
      for (const f of v.on.contextmenu || []) f();
      assert.deepEqual(events(P, 'video_save_or_share'), [{ how: 'longpress', kind: 'film' }]);
    } finally { P.done(); }
  });
  it('a stored plaza video: kept as it is (fetched, or long-pressed in an app\'s browser); a 합본 에디션 records the drawn film instead', async () => {
    const withVideo = (g, o = {}) => { const P = pageOf({ ...g, vid: { t: 'mp4', at: 1 } }, { media: true, respond: (u) => (u === '/rt/gift/abcd1234/video' ? { ok: true } : null), ...o }); const make = P.doc.createElement; P.doc.createElement = (t) => { const n = make(t); if (t === 'video') n.canPlayType = () => 'maybe'; if (t === 'canvas') n.captureStream = () => ({ getTracks: () => [] }); return n; }; return P; };
    let P = withVideo(board({ pn: 2, ct: 1, paper: LINES.slice(0, 1) }));
    try {
      await P.load('giftpage.js');
      navigator.userAgent = 'Mozilla/5.0 Instagram 300.0';
      await P.press(barFilm(P)); await run(P);
      assert.equal(P.sent.some((s) => s.url === '/rt/gift/abcd1234/video'), false, 'nothing fetched: the video on the page is the one to long-press');
      assert.ok(P.all('p').some((n) => /keephint/.test(n.className) && /Safari\(또는 Chrome\)로 열어 다시 눌러 주세요$/.test(n.textContent)));
      assert.deepEqual(events(P, 'video_generate_complete'), []);
    } finally { P.done(); }
    P = withVideo(board());
    try {
      await P.load('giftpage.js');
      const vid = P.all('video')[0]; assert.ok(vid, 'the stored video plays first');
      // a recorder that holds until the fake document's 15 s timer runs (P.timers), so the page can be read while it records
      globalThis.MediaRecorder = recorder();
      const shared = []; navigator.canShare = () => true; navigator.share = async (o) => { shared.push(o); };
      // the film's canvas is not on the page while the stored video plays: it is put in its place while it records
      await P.press(barFilm(P));
      const inBox = P.all('canvas').find((n) => /^stage/.test(n.parent?.className)); assert.ok(inBox, 'the drawn film where the video was'); assert.equal(vid.hidden, true);
      await run(P);
      assert.equal(P.sent.some((s) => s.url === '/rt/gift/abcd1234/video'), false, 'the stored file is not what is saved');
      assert.deepEqual(events(P, 'video_generate_complete'), [{ kind: 'film' }]);
      assert.equal(shared.length, 1); assert.match(shared[0].text, /^친구 3명의 이름이/);
      assert.deepEqual(events(P, 'video_save_or_share'), [{ how: 'share', kind: 'film' }]);
      assert.equal(vid.hidden, false, 'the stored video back in its place');
      assert.equal(P.all('canvas').some((n) => /^stage/.test(n.parent?.className)), false);
    } finally { P.done(); }
  });
});

describe('2026-11-29 follow-up (owner "추천대로"): 6 lines a play, the pixel badge low', () => {
  it('at most 6 lines; each later play shows the next 6, so every friend comes round', () => {
    assert.equal(FILM_TICKER.max, 6);
    const many = Array.from({ length: 14 }, (_, i) => ({ nick: '친구' + i, txt: '한 줄 ' + i }));
    const g = board({ paper: many, pn: 15, ct: 3 });
    const seen = new Set();
    for (let r = 0; r < 3; r++) { const got = R.filmLines(g, AFTER, FILM_TICKER.max, r); assert.equal(got.length, 6); got.forEach((x) => seen.add(x.nick)); }
    assert.equal(seen.size, 14, 'three plays cover all 14');
    assert.deepEqual(R.filmLines(g, AFTER).map((x) => x.nick), R.filmLines(g, AFTER, 6, 0).map((x) => x.nick), 'the first play as before');
    assert.deepEqual(R.filmLines(board(), AFTER, 6, 5).map((x) => x.nick), ['지수', '하늘', '준호'], 'few lines never rotate');
    assert.equal(R.tickerOf(g, { now: AFTER, round: 1 }).items[0].nick, '친구6');
  });
  it('the ★ 메인 타워 badge sits bottom right on the pixel style only', () => {
    const top = CA.badgeRect(1024, 576, 100), px = CA.badgeRect(1024, 576, 100, 'pixel'), cake = CA.badgeRect(1024, 576, 100, 'cake');
    assert.equal(top.y, cake.y); assert.ok(top.y < 10);
    assert.equal(px.x, top.x); assert.ok(px.y > 576 / 2 && px.y + px.h <= 576 - 10, 'inside the frame at the foot');
  });
});
