// Growth plan module 3 (2026-11-29, owner-approved): the landing says the gift is made together, the 2D way forward of a gift board's
// visit is its own page, and a link preview of /g/<id> counts the friends and shows the board's tier (the owner's page draws the card
// again when the board climbs; the picture's address carries the card's tier). Only true words: no "10초 만에", no "영구 소장", no prices.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { worker, makeEnv } from './reinforce-harness.mjs';
import { CROWD, crowdFriends, crowdJoinText } from '../crowdrules.js';
import { GIFT, giftShareText, publicView, giftView, kstDay, spanText } from '../giftrules.js';
import { HERO } from '../landingrules.js';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const KST = (s) => Date.parse(s + '+09:00');
const H1 = 36e5;
const PICT = /\p{Extended_Pictographic}/u;

describe('the landing (index.html #boot)', () => {
  const html = read('index.html'), boot = /<div id="boot"[\s\S]*?\n<\/div>\n/.exec(html)[0];
  it('the headline, the sub copy (true now), one gold button, the owner\'s link words', () => {
    assert.equal(/<h1>([\s\S]*?)<\/h1>/.exec(boot)[1], '친구들과 함께 타임스퀘어 전광판을 무료로 선물하세요');
    const tag = /<p class="tag">([\s\S]*?)<\/p>/.exec(boot)[1];
    assert.equal(tag, '축하가 모일수록 전광판이 화려해지고, 10명이 모이면 메인 타워에 올라가요.');
    // two lines on a 375px phone: the card's text is 315px wide there at 15px; a Hangul syllable about 0.93em, the rest about half
    const plain = tag.replace(/<[^>]+>/g, '');
    const wide = [...plain].reduce((w, ch) => w + (/[가-힣]/.test(ch) ? 0.93 : /\s/.test(ch) ? 0.26 : 0.55) * 15, 0);
    assert.ok(wide <= 2 * 315 * 0.92, 'two short lines on a 375px phone: ' + Math.round(wide) + 'px');
    assert.match(boot, /<a class="bootbtn gift" href="\/gift"><svg class="ico"[\s\S]*?<\/svg><span class="lab">전광판 선물하기<\/span><\/a>/);
    assert.match(boot, /<a class="bootbtn me" href="\/gift\?me=1"><svg class="ico"[\s\S]*?<\/svg><span class="lab">내 전광판 만들기<\/span><\/a>/);
    assert.match(boot, /<a class="bootdisc" href="\/discover">다른 사람들 전광판 둘러보기<\/a>/);
    assert.equal((boot.match(/class="bootbtn gift"/g) || []).length, 1, 'one gold button');
    assert.equal(/10초|영구|소장|[0-9],[0-9]{3}원|결제|유료/.test(boot), false, 'no untrue promise, no price');
  });
  it('the buttons keep their addresses, so the funnel keeps its steps (page_landing on /, create_start on /gift)', () => {
    assert.match(read('ui.js'), /trackEvent\('page_landing', landingProps\(\)\);/);
    assert.match(read('funnel.js'), /create_start/);
  });
  it('two rolling-paper notes by the hero board: in the markup for the first paint, turned with the boards, still under reduced motion', () => {
    const notes = /<div class="hpapers" aria-hidden="true">([\s\S]*?)<\/div>/.exec(boot)?.[1] || '';
    const [p1, p2] = HERO[0].notes;
    assert.equal(notes, `<p class="hpaper p1" id="heroP1"><b>${p1.nick}</b>${p1.txt}</p><p class="hpaper p2" id="heroP2"><b>${p2.nick}</b>${p2.txt}</p>`, 'the first board\'s notes');
    assert.ok(boot.indexOf('class="screen"') < boot.indexOf('class="hpapers"') && boot.indexOf('class="hpapers"') < boot.indexOf('id="heroCap"'));
    for (const g of HERO) {
      assert.equal(g.notes.length, 2);
      for (const n of g.notes) { assert.ok([...n.nick].length <= GIFT.paper.nickMax && [...n.txt].length <= 20, n.txt); assert.equal(PICT.test(n.nick + n.txt), false); }
    }
    assert.match(html, /@media \(prefers-reduced-motion: reduce\) \{ #boot \.hpaper \{ animation: none; transition: none; \} \}/);
    assert.match(html, /#boot \.hpapers \{ position: absolute; inset: 0; pointer-events: none; \}/);
    const L = read('landing.js');
    assert.match(L, /const papers = \[document\.getElementById\('heroP1'\), document\.getElementById\('heroP2'\)\];/);
    assert.match(L, /if \(cap\) cap\.textContent = caption\(g\);\n  notesOf\(g\);/);
    assert.match(L, /b\.textContent = p\.nick; el\.replaceChildren\(b, p\.txt\);/, 'text only, never markup');
  });
  it('the link-preview picture\'s source says the same, and its ticker says value words (no screen count)', () => {
    const og = read('tools/og/og.html');
    assert.match(og, /<h1>친구들과 함께<br \/><em>타임스퀘어 전광판<\/em>을<br \/>선물하세요<\/h1>/);
    assert.match(og, /<div class="ticker"><span>가상 타임스퀘어 전광판 · <span class="free-h">24시간<\/span> 무료 · 친구와 함께 만드는 15초 축하 영상 · Wish Board<\/span><\/div>/);
    assert.equal(/곳 ·|class="screens"/.test(og), false);
  });
});

describe('the friends a link preview counts (crowdrules.js)', () => {
  it('crowdFriends is pn − 1 (the maker is not a friend); the card\'s pill only once a friend joined', () => {
    assert.deepEqual([0, 1, 2, 3, 10, '4', 'x'].map(crowdFriends), [0, 0, 1, 2, 9, 3, 0]);
    assert.deepEqual([1, 2, 10].map(crowdJoinText), ['', '친구 1명 참여', '친구 9명 참여']);
  });
});

describe('/g/<id>\'s og:title and og:description (giftShareText)', () => {
  const a = KST('2026-12-24T18:00:00'), g = { to: '민지', occ: 'bday', day: '2026-12-24', a, b: a + GIFT.hours * H1, msg: '비밀 문구', from: '지수', fx: 0 };
  const ASK = `지금 축하 한 줄을 더하면 전광판이 더 화려해지고, ${CROWD.t3}명이 모이면 메인 타워에 올라가요! (24시간 무료 공개)`;
  it('the title counts the friends from one; alone it is the board\'s own title', () => {
    assert.equal(giftShareText({ ...g, pn: 1 }, a + H1).title, '민지님, 타임스퀘어 전광판에 축하 메시지가 도착했어요 ✨');
    assert.equal(giftShareText({ ...g, pn: 4 }, a + H1).title, '민지님, 타임스퀘어 전광판에 친구 3명의 축하가 도착했어요 ✨');
    assert.equal(giftShareText({ ...g, occ: 'me', pn: 2 }, a + H1).title, '민지님의 타임스퀘어 전광판에 친구 1명의 응원이 도착했어요 ✨');
    assert.equal(giftShareText({ ...g, occ: 'me', pn: 1 }, a + H1).title, '민지님의 전광판이 타임스퀘어에 걸렸어요 ✨');
  });
  it('while it takes lines: the invitation (tier 1 and 2), the main tower words at tier 3, the board\'s own hours, 무료 only when free', () => {
    assert.equal(giftShareText({ ...g, pn: 1 }, a + H1).text, ASK);
    assert.equal(giftShareText({ ...g, pn: 5 }, a + H1).text, ASK);
    assert.equal(giftShareText({ ...g, pn: CROWD.t3 }, a + H1).text, '친구들이 모여 메인 타워 주인공이 된 전광판이에요! 지금 축하 한 줄을 더해 주세요. (24시간 무료 공개)');
    assert.equal(giftShareText({ ...g, occ: 'me', pn: 3 }, a + H1).text, ASK.replace('축하 한 줄', '응원 한 줄'));
    assert.match(giftShareText({ ...g, clean: 1 }, a + H1).text, /\(24시간 공개\)$/, 'a clean (paid) board is not called free');
    assert.match(giftShareText({ ...g, b: a + 72 * H1 }, a + H1).text, /\(3일 공개\)$/);
    assert.equal(/10초|영구|소장|원\b/.test(giftShareText({ ...g, pn: 4 }, a + H1).text), false);
  });
  it('before the reveal: the day it opens first and the count, never the line or the sender', () => {
    const t = a - 2 * 864e5, v = publicView(giftView({ id: 'abcd1234', ...g, pn: 6 }, t), t), w = giftShareText(v, t);
    assert.equal(w.title, '민지님, 타임스퀘어 전광판에 친구 5명의 축하가 도착했어요 ✨');
    assert.equal(w.text, '12월 24일 (목)에 친구들의 롤링페이퍼와 15초 축하 영상이 함께 열려요. ' + ASK);
    assert.equal(/비밀 문구|지수/.test(w.title + w.text), false);
  });
  it('after the window: as before (the page and its 롤링페이퍼 until the 7th day), no invitation', () => {
    const w = giftShareText({ ...g, pn: 4 }, g.b);
    assert.equal(w.text, '친구들이 남긴 롤링페이퍼와 15초 축하 영상을 지금 확인해 보세요. 광장 전광판에서는 내려왔고, 페이지와 롤링페이퍼는 12월 31일 (목)까지 남아요.');
  });
});

// A canvas that records what is drawn on it.
function recCanvas(W = 1200, H = 630) {
  const log = [];
  const ctx = new Proxy({ font: '', fillStyle: '' }, {
    get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: [...String(s)].length * 20 }) : (...a) => { log.push([k, ...a]); }),
    set: (t, k, v) => { t[k] = v; if (k === 'fillStyle') log.push(['fillStyle', v]); return true; },
  });
  return { width: W, height: H, getContext: () => ctx, log };
}

describe('the card\'s "친구 N명 참여" pill (crowdart.js paintJoin, the link card only)', async () => {
  const { paintJoin, joinRect, badgeRect, CROWD_NEON, CROWD_GOLD } = await import('../crowdart.js');
  it('nothing while no friend joined; the words in white on a dark pill, rimmed in the day\'s neon (gold at tier 3)', () => {
    const c0 = recCanvas(); assert.equal(paintJoin(c0, { pn: 1, ct: 1 }), ''); assert.equal(c0.log.length, 0);
    const c = recCanvas(); assert.equal(paintJoin(c, { occ: 'bday', pn: 4, ct: 2 }), '친구 3명 참여');
    assert.ok(c.log.some((x) => x[0] === 'fillText' && x[1] === '친구 3명 참여'));
    assert.ok(c.log.some((x) => x[0] === 'fillStyle' && x[1] === CROWD_NEON.bday));
    assert.ok(c.log.some((x) => x[0] === 'fillStyle' && x[1] === '#ffffff'));
    const g3 = recCanvas(); paintJoin(g3, { occ: 'bday', pn: 10, ct: 3 }); assert.ok(g3.log.some((x) => x[0] === 'fillStyle' && x[1] === CROWD_GOLD));
  });
  it('the top left corner, apart from the tier-3 badge on the right, inside the card', () => {
    const J = joinRect(1200, 630, 8 * 22), B = badgeRect(1200, 630, 5 * 22);
    assert.ok(J.x > 0 && J.y >= 0 && J.y + J.h < 630 * 0.12);
    assert.ok(J.x + J.w < B.x, 'no overlap with ★ 메인 타워');
  });
  it('giftCardJpeg draws it after the board (and only there: not paintGift, not the film, not the plaza)', () => {
    const art = read('giftart.js');
    assert.match(art, /paintGift\(cv, g, \{ brand: true \}\);\n  paintJoin\(cv, g\);/);
    assert.equal((art.match(/paintJoin\(/g) || []).length, 1);
    for (const f of ['giftfilm.js', 'giftscene.js', 'ts3d/screens.js', 'giftpage.js']) assert.equal(read(f).includes('paintJoin'), false, f);
  });
});

describe('the owner\'s page draws the card again when the board climbs (cardsync.js)', async () => {
  const { cardDue, cardSync, CARD_KEY } = await import('../cardsync.js');
  const a = KST('2026-12-24T18:00:00'), g = { id: 'abcd1234', to: '민지', occ: 'bday', day: '2026-12-24', a, b: a + 24 * H1, fx: 0, pn: 4, ct: 2 };
  const mem = (o = {}) => { const m = { ...o }; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };
  it('cardDue: both right after making; later only above the uploaded tier, the teaser only before the reveal; an older Worker: nothing', () => {
    assert.deepEqual(cardDue({ ...g, pn: 1 }, null, 0, a, true), { full: true, teaser: true, ct: 1 });
    assert.deepEqual(cardDue(g, undefined, 0, a + H1), { full: false, teaser: false, ct: 2 }, 'no mine.card (an older Worker)');
    assert.deepEqual(cardDue(g, { c: 1, t: 1 }, 0, a + H1), { full: true, teaser: false, ct: 2 }, 'revealed: the full card');
    assert.deepEqual(cardDue(g, { c: 1, t: 1 }, 0, a - 864e5), { full: true, teaser: true, ct: 2 }, 'before the reveal: the teaser too');
    assert.deepEqual(cardDue(g, { c: 2, t: 2 }, 0, a - 864e5), { full: false, teaser: false, ct: 2 }, 'already at this tier');
    assert.deepEqual(cardDue(g, { c: 1, t: 1 }, 2, a + H1), { full: false, teaser: false, ct: 2 }, 'this browser tried this tier already');
    assert.deepEqual(cardDue({ ...g, pn: 1, ct: 1 }, { c: 0, t: 0 }, 0, a + H1), { full: true, teaser: false, ct: 1 }, 'no card at all yet');
  });
  it('cardSync draws at the board\'s tier and posts ?c= (the teaser ?t=1&c=), remembers the tier tried, never mints a guest', async () => {
    const sent = [], drawn = [], ls = mem(), asked = [];
    const token = async (mint) => { asked.push(mint); return 'tok'; };
    const due = cardSync(g, { c: 1, t: 1 }, { token, now: a - 864e5, ls, draw: async (x) => { drawn.push(x); return 'JPG'; }, send: async (u, o) => { sent.push([u, o.headers.authorization, o.body]); } });
    assert.deepEqual(due, { full: true, teaser: true, ct: 2 });
    await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(sent.map((x) => x[0]).sort(), ['/rt/gift/abcd1234/card?c=2', '/rt/gift/abcd1234/card?t=1&c=2']);
    assert.ok(sent.every((x) => x[1] === 'Bearer tok' && x[2] === 'JPG'));
    assert.equal(drawn.length, 2);
    assert.equal(drawn.find((x) => x !== g).from, '', 'the teaser has no sender');
    assert.ok(drawn.every((x) => x.pn === 4), 'both carry the count for the pill');
    assert.deepEqual(asked, [false, false]);
    assert.deepEqual(JSON.parse(ls.m[CARD_KEY]), { abcd1234: 2 });
    sent.length = 0;
    cardSync(g, { c: 1, t: 1 }, { token, now: a - 864e5, ls, draw: async () => 'JPG', send: async (u) => { sent.push(u); } });
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(sent.length, 0, 'not again on the next visit while the Worker still says 1');
  });
  it('the page: the make path uploads through it (fresh), the owner\'s later read hands it mine.card', () => {
    const P = read('giftpage.js');
    assert.match(P, /^import \{ cardSync \} from '\.\/cardsync\.js\?v=\d+';/m);
    assert.match(P, /cardSync\(r\.gift, null, \{ token, now: now\(\), fresh: true \}\);/);
    assert.match(P, /if \(r\?\.own\) \{ if \(asked\) addMine\(g\.id\); cardSync\(r\.gift, r\.mine\?\.card, \{ token, now: now\(\) \}\); return owner\(/);
    assert.equal(/fetch\('\/rt\/gift\/' \+ r\.id \+ '\/card/.test(P), false, 'no second upload path left in the page');
  });
});

// ---- the Worker -----------------------------------------------------------------------------------------------------------------
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
let clockBase = Date.parse('2033-04-04T03:00:00Z'); // 12:00 KST
function setup() {
  clockBase += 30 * 864e5; let t = clockBase; const orig = Date.now; Date.now = () => t;
  const prevFetch = globalThis.fetch, prevCaches = globalThis.caches;
  globalThis.fetch = async (url) => { const u = String(url); if (u.includes('/rest/v1/rpc/')) return json({ ok: true, coins: 1 }); if (u.includes('/rest/v1/')) return json([]); if (u.includes('/.well-known/jwks.json')) return json({ keys: [] }); return new Response('missing', { status: 404 }); };
  globalThis.caches = { default: { async match() {}, async put() {}, async delete() { return true; } } };
  return { clock: { add: (ms) => { t += ms; } }, done: () => { globalThis.fetch = prevFetch; globalThis.caches = prevCaches; Date.now = orig; } };
}
function harness(env) {
  const waits = [], ctx = { waitUntil(p) { waits.push(Promise.resolve(p)); } };
  const call = async (p, opt = {}) => { const res = await worker.fetch(new Request('https://sq.example' + p, opt), env, ctx); while (waits.length) await Promise.all(waits.splice(0)); return res; };
  const post = (p, body, token, ip = '1.1.1.1') => call(p, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
  const get = (p, token, h = {}) => call(p, { headers: { 'cf-connecting-ip': '1.1.1.1', ...(token ? { authorization: 'Bearer ' + token } : {}), ...h } });
  const guest = async (ip) => { const t = (await (await post('/rt/guest', {}, null, ip)).json()).token; return { token: t, ip }; };
  const card = (id, q, token) => call('/rt/gift/' + id + '/card' + q, { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'image/jpeg' }, body: JPEG() });
  return { call, post, get, guest, card };
}
const JPEG = () => { const u8 = new Uint8Array(5000); u8[0] = 0xff; u8[1] = 0xd8; return u8; };
const FORM = (o = {}) => ({ to: '민지', from: '친구들', occ: 'bday', msg: '생일 축하해!', day: kstDay(Date.now()), at: 'now', ...o });
const NET = (i) => '10.7.0.' + (1 + i);
const meta = (html, p) => new RegExp('(?:property|name)="' + p + '" content="([^"]*)"').exec(html)?.[1];

describe('the Worker: the card\'s tier, the owner\'s read, the preview\'s address and words', { concurrency: false }, () => {
  it('a card is kept with the tier it was drawn at (never above the board\'s), the owner reads it, /g/<id> names it', async () => {
    const { done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1');
      const made = await (await H.post('/rt/gift', FORM(), A.token, '1.1.1.1')).json();
      assert.equal(made.ok, true);
      const own = async () => (await (await H.get('/rt/gift/' + made.id, A.token)).json()).mine.card;
      assert.deepEqual(made.mine.card, { c: 0, t: 0 }, 'the make answer: no card yet');
      assert.deepEqual(await own(), { c: 0, t: 0 });
      assert.deepEqual(await (await H.card(made.id, '?c=3', A.token)).json(), { ok: true, ct: 1 }, 'a claim above the board\'s tier is cut to it');
      assert.equal((await H.card(made.id, '?t=1&c=1', A.token)).status, 200);
      assert.deepEqual(await own(), { c: 1, t: 1 });
      const pub = await (await H.get('/rt/gift/' + made.id)).json();
      assert.equal('card' in (pub.mine || {}), false); assert.equal(pub.gift.cd, undefined, 'the public view never carries it');
      let page = await (await H.get('/g/' + made.id)).text();
      assert.equal(meta(page, 'og:image'), 'https://sq.example/rt/gift/' + made.id + '/card.jpg', 'tier 1: the address as before');
      assert.equal(meta(page, 'og:title'), '민지님, 타임스퀘어 전광판에 축하 메시지가 도착했어요 ✨');
      // two friends on two networks: tier 2
      for (let i = 0; i < 2; i++) { const W = await H.guest(NET(i)); assert.equal((await (await H.post('/rt/gift/' + made.id + '/paper', { nick: '친구' + i, txt: '축하해!' }, W.token, W.ip)).json()).ok, true); }
      page = await (await H.get('/g/' + made.id)).text();
      assert.equal(meta(page, 'og:title'), '민지님, 타임스퀘어 전광판에 친구 2명의 축하가 도착했어요 ✨');
      assert.equal(meta(page, 'og:description'), `지금 축하 한 줄을 더하면 전광판이 더 화려해지고, ${CROWD.t3}명이 모이면 메인 타워에 올라가요! (24시간 무료 공개)`);
      assert.equal(meta(page, 'twitter:title'), meta(page, 'og:title'));
      assert.equal(meta(page, 'og:image'), 'https://sq.example/rt/gift/' + made.id + '/card.jpg', 'the card is still the tier-1 one: the old address');
      assert.deepEqual(await own(), { c: 1, t: 1 }, 'the owner\'s page sees the board (ct 2) above its card');
      assert.deepEqual(await (await H.card(made.id, '?c=2', A.token)).json(), { ok: true, ct: 2 });
      assert.deepEqual(await own(), { c: 2, t: 1 });
      page = await (await H.get('/g/' + made.id)).text();
      assert.equal(meta(page, 'og:image'), 'https://sq.example/rt/gift/' + made.id + '/card.jpg?c=2', 'a new picture, a new address');
      const pic = await H.get('/rt/gift/' + made.id + '/card.jpg?c=2');
      assert.equal(pic.status, 200); assert.equal(pic.headers.get('content-type'), 'image/jpeg');
    } finally { done(); }
  });
  it('before the reveal the teaser\'s tier names the teaser (?t=1&c=), and the line stays out of the words', async () => {
    const { done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1');
      const day = (() => { const d = new Date(Date.now() + 9 * H1 + 3 * 864e5); return d.toISOString().slice(0, 10); })();
      const made = await (await H.post('/rt/gift', FORM({ day, at: 18, msg: '비밀 메시지', from: '지수' }), A.token, '1.1.1.1')).json();
      assert.equal(made.ok, true, JSON.stringify(made));
      for (let i = 0; i < 2; i++) { const W = await H.guest(NET(10 + i)); assert.equal((await (await H.post('/rt/gift/' + made.id + '/paper', { nick: '친구' + i, txt: '축하해!' }, W.token, W.ip)).json()).ok, true); }
      assert.equal((await H.card(made.id, '?t=1&c=2', A.token)).status, 200);
      const page = await (await H.get('/g/' + made.id)).text();
      assert.equal(meta(page, 'og:image'), 'https://sq.example/rt/gift/' + made.id + '/card.jpg?t=1&amp;c=2');
      assert.equal(meta(page, 'og:title'), '민지님, 타임스퀘어 전광판에 친구 2명의 축하가 도착했어요 ✨');
      assert.match(meta(page, 'og:description'), /에 친구들의 롤링페이퍼와 15초 축하 영상이 함께 열려요\. 지금 축하 한 줄을 더하면/);
      assert.equal(/비밀 메시지|지수/.test(meta(page, 'og:title') + meta(page, 'og:description')), false);
    } finally { done(); }
  });
  it('a crawler\'s GET of /g/<id> costs the one board read it did before (the card tiers come in that read)', async () => {
    const { done, clock } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1');
      const made = await (await H.post('/rt/gift', FORM(), A.token, '1.1.1.1')).json();
      clock.add(60000); // past the isolate's copy of the board
      env.calls.length = 0;
      const page = await (await H.get('/g/' + made.id, null, { 'user-agent': 'facebookexternalhit/1.1' })).text();
      assert.match(page, /og:image/);
      assert.equal(env.calls.filter((c) => c === 'gift.giftGet').length, 1, JSON.stringify(env.calls));
      assert.equal(env.calls.some((c) => /card/i.test(c)), false, 'no card read of its own');
    } finally { done(); }
  });
});

describe('the 2D way forward (ui.js plazaFail, main.js failInfo)', () => {
  const ui = read('ui.js'), main = read('main.js');
  const fail = ui.slice(ui.indexOf('function plazaFail(kind, info = {}) {'), ui.indexOf('function plazaUnfail(only) {'));
  it('a gift board\'s visit: its page as the one gold way (the film and the 2D scene), no second gold button', () => {
    assert.match(fail, /info\.gb \? a\('gift', '\/g\/' \+ info\.gb, gbOpen \? '15초 축하 영상 바로 보기' : '선물 페이지에서 보기'\) : a\('gift', '\/gift', '무료로 전광판 선물하기'\),/);
    assert.match(fail, /'선물 페이지에서는 3D 없이 전광판과 15초 축하 영상을 바로 볼 수 있어요\.'/);
    assert.equal((fail.match(/a\('gift'/g) || []).length, 2, 'one of the two, never both');
    assert.match(fail, /a\('me', '\/discover', info\.deep \? '둘러보기로 돌아가기' : '다른 사람들 전광판 둘러보기'\)/);
  });
  it('a ?focus= screen holding a gift board names it; the box is drawn again when the world read comes after the failure', () => {
    assert.match(main, /const gb = DEEP_GB \|\| focusGift\(\);/);
    assert.match(main, /lastGifts\.find\(\(x\) => x && x\.scr === FOCUS && GIFT_ID\.test\(String\(x\.id \|\| ''\)\) && !\(Number\(x\.b\) <= t\)\)/);
    assert.match(main, /lastGifts = remote\.gifts;\n  if \(FOCUS && !DEEP_GB\) ui\.boot\.failInfo\?\.\(failInfo\(\)\);/);
    assert.match(ui, /function plazaFailInfo\(info = \{\}\) \{\n    if \(!failEl \|\| !failKind \|\| !info\.gb\) return;/);
    assert.match(ui, /      fail: plazaFail,\n      failInfo: plazaFailInfo,/);
  });
});
