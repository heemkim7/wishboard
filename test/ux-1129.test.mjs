// 2026-11-29, three of the owner's asks (the gift maker's step bar is tested with the maker in test/gift.test.mjs):
// "알림 켜기 하면 뭔가 반응이 아무것도 없는데 켜진 게 맞는지 확인하고 싶어" — push.js: every tap ends within its budget with a line, a test
// notification once it is on, the state in words for 설정 › 알림, 끄기 through the Worker's existing DELETE /rt/push.
// "소원 무료로 건 거는 화면 어디서 볼 수 있는 거야?" — 광장에서 내 소원 보기: the pin says which boards show it (nearest first) and the camera
// turns to the nearest; the card says where wishes show and links /discover's 소원 tab.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { subscribePush, readPush, testPush, unsubscribePush, pushState, pushView, pushFail, keyBytes, PUSH_DONE, PUSH_MS, PUSH_TEST, SW_URL } from '../push.js';
import { wishPinPick, wishPinPlan, cleanWishes } from '../ts3d/art.js';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

// A browser for push.js: what it was asked and sent is kept. o.reg: the registration getRegistration finds (null: none yet); o.ready:
// false = serviceWorker.ready never settles; o.sub: a subscription already there; o.subscribe: 'hang' | 'throw' | undefined; o.post: the
// POST's status; o.perm: the permission now, o.ask: what requestPermission answers.
function browser(o = {}) {
  const log = { sent: [], shown: [], registered: [], asked: 0, unsub: 0 };
  const sub = (endpoint) => ({ endpoint, toJSON: () => ({ endpoint, keys: { p256dh: 'p'.repeat(20), auth: 'a'.repeat(12) } }), unsubscribe: async () => { log.unsub++; return true; } });
  const pm = { getSubscription: async () => (o.sub ? sub('https://push.example/old') : null),
    subscribe: (opt) => (o.subscribe === 'hang' ? new Promise(() => {}) : o.subscribe === 'throw' ? Promise.reject(Object.assign(new Error('push service'), { code: 20 })) : (log.key = opt.applicationServerKey, Promise.resolve(sub('https://push.example/new')))) };
  const reg = { active: {}, pushManager: pm, showNotification: async (title, opt) => { log.shown.push({ title, ...opt }); } };
  const N = { permission: o.perm || 'default', requestPermission: async () => { log.asked++; N.permission = o.ask || 'granted'; return N.permission; } };
  const env = {
    navigator: { userAgent: o.ua || 'Mozilla/5.0 (Linux; Android 14) Chrome/131', serviceWorker: o.noSw ? undefined : {
      getRegistration: async () => (o.reg === null ? undefined : reg),
      register: async (url) => { log.registered.push(url); return reg; },
      ready: o.ready === false ? new Promise(() => {}) : Promise.resolve(reg) } },
    Notification: o.noN ? undefined : N,
    window: { PushManager: function PushManager() {}, matchMedia: (q) => ({ matches: !!o.standalone && /standalone/.test(q) }) },
    fetch: async (url, opt = {}) => { log.sent.push({ url, method: opt.method || 'GET', auth: opt.headers?.authorization || '', body: opt.body ? JSON.parse(opt.body) : null });
      if (url === '/rt/push/key') return { ok: true, json: async () => ({ k: 'BKEY' }) };
      const st = o.post ?? 200; return { ok: st >= 200 && st < 300, status: st, json: async () => ({ ok: st < 300 }) }; },
    token: () => 'tok-1',
  };
  if (o.reg === null) env.navigator.serviceWorker.getRegistration = async () => undefined;
  return { env, log, N };
}

describe('push.js: what this device can do, in words', () => {
  it('pushState: an iPhone tab, no support, blocked, on (allowed and subscribed), else off', () => {
    assert.equal(pushState({ ios: true, standalone: false, supported: true, permission: 'granted', subscribed: true }), 'install');
    assert.equal(pushState({ ios: true, standalone: true, supported: true, permission: 'granted', subscribed: true }), 'on');
    assert.equal(pushState({ supported: false, permission: 'granted' }), 'unsupported');
    assert.equal(pushState({ supported: true, permission: 'denied', subscribed: true }), 'blocked');
    assert.equal(pushState({ supported: true, permission: 'granted', subscribed: false }), 'off', 'allowed but not subscribed is still off');
    assert.equal(pushState({ supported: true, permission: 'default' }), 'off');
    assert.equal(pushState(), 'unsupported');
  });
  it('pushView: the 설정 row\'s word, the line and the one thing to press', () => {
    assert.deepEqual(['on', 'off', 'blocked', 'unsupported', 'install'].map((s) => pushView(s).label), ['켜짐', '꺼짐', '차단됨', '이 브라우저는 안 돼요', '홈 화면 앱에서만']);
    assert.equal(pushView('on').act, 'test'); assert.equal(pushView('on').btn, '시험 알림 보내기'); assert.equal(pushView('on').off, true, '끄기 only while on');
    assert.equal(pushView('off').act, 'on'); assert.equal(pushView('off').btn, '알림 켜기');
    assert.equal(pushView('blocked').act, 'check'); assert.match(pushView('blocked').line, /자물쇠/);
    assert.equal(pushView('unsupported').act, ''); assert.equal(pushView('install').act, ''); assert.match(pushView('install').line, /홈 화면에 추가/);
    assert.equal(pushView('nonsense').label, '꺼짐');
    for (const s of ['on', 'off', 'blocked', 'unsupported', 'install']) assert.doesNotMatch(pushView(s).line, /[A-Za-z]{4,}/, 'Korean, no browser English');
  });
  it('pushFail: one line per way it can end, each saying what to do; after the browser allowed it, honest about the server', () => {
    for (const c of ['ios', 'unsupported', 'denied', 'dismissed', 'sw', 'key', 'subscribe', 'timeout', 'auth', 'server']) assert.ok(pushFail(c).length > 10, c);
    assert.match(pushFail('server'), /허용됐지만 서버에 등록하지 못했어요/); assert.match(pushFail('auth'), /허용됐지만/);
    assert.match(pushFail('dismissed'), /허용/); assert.match(pushFail('sw'), /새로 고친/);
    assert.equal(pushFail('what'), pushFail('subscribe'));
    assert.equal(PUSH_MS, 8000); assert.equal(SW_URL, '/sw.js?v=11', 'the same worker URL index.html registers');
    assert.match(read('index.html'), /navigator\.serviceWorker\.register\('\/sw\.js\?v=11'\)/);
  });
});

describe('push.js subscribePush: a tap always ends, with a line', () => {
  it('on: registers nothing new when the page has its worker, subscribes with the key, posts it with the token, shows the test notification', async () => {
    const { env, log } = browser();
    const r = await subscribePush({ ...env, test: true, url: '/g/abcd1234' });
    assert.deepEqual(r, { ok: true, code: 'on', hint: PUSH_DONE, granted: true, tested: true });
    assert.equal(log.asked, 1); assert.deepEqual(log.registered, []); assert.deepEqual(log.key, keyBytes('BKEY'));
    const post = log.sent.find((s) => s.method === 'POST');
    assert.equal(post.url, '/rt/push'); assert.equal(post.auth, 'Bearer tok-1'); assert.equal(post.body.s.endpoint, 'https://push.example/new');
    assert.deepEqual(log.shown, [{ title: '알림이 켜졌어요', body: PUSH_TEST.body, icon: PUSH_TEST.icon, tag: 'push-on', data: { url: '/g/abcd1234' } }]);
  });
  it('a page with no worker yet (the gift pages, a lazy landing) registers sw.js and waits for it to be active', async () => {
    const { env, log } = browser({ reg: null });
    const r = await subscribePush(env);
    assert.equal(r.ok, true); assert.deepEqual(log.registered, ['/sw.js?v=11']); assert.equal(r.tested, false, 'no test notification unless asked');
  });
  it('a worker that never becomes ready ends within the budget with a line, never hangs', async () => {
    const { env } = browser({ reg: null, ready: false });
    const t0 = Date.now(); const r = await subscribePush({ ...env, ms: 60 });
    assert.ok(Date.now() - t0 < 1000, 'ended');
    assert.equal(r.ok, false); assert.equal(r.code, 'sw'); assert.equal(r.granted, true); assert.equal(r.hint, pushFail('sw'));
  });
  it('a push service that does not answer is a timeout; a refusal with the browser\'s own error is "subscribe"', async () => {
    let { env } = browser({ subscribe: 'hang' });
    let r = await subscribePush({ ...env, ms: 60 }); assert.equal(r.code, 'timeout'); assert.equal(r.granted, true);
    ({ env } = browser({ subscribe: 'throw' }));
    r = await subscribePush(env); assert.equal(r.code, 'subscribe', 'a DOMException\'s number code is not taken for ours');
  });
  it('the server refusing after the browser allowed it is said so; 401 says to enter first', async () => {
    let { env } = browser({ post: 502 });
    let r = await subscribePush(env); assert.equal(r.ok, false); assert.equal(r.code, 'server'); assert.equal(r.granted, true); assert.match(r.hint, /허용됐지만/);
    ({ env } = browser({ post: 401 }));
    r = await subscribePush(env); assert.equal(r.code, 'auth');
    ({ env } = browser());
    r = await subscribePush({ ...env, token: () => '' }); assert.equal(r.code, 'auth', 'no token: nothing posted');
  });
  it('an existing subscription is posted again without a new subscribe', async () => {
    const { env, log } = browser({ sub: true, perm: 'granted' });
    const r = await subscribePush(env);
    assert.equal(r.ok, true); assert.equal(log.asked, 0, 'already allowed: no question'); assert.equal(log.key, undefined);
    assert.equal(log.sent.find((s) => s.method === 'POST').body.s.endpoint, 'https://push.example/old');
  });
  it('before the steps: an iPhone tab, no support, blocked, a quiet permission prompt (still default), a no', async () => {
    let r = await subscribePush(browser({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)' }).env); assert.equal(r.code, 'ios'); assert.equal(r.granted, false);
    r = await subscribePush(browser({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', standalone: true }).env); assert.equal(r.ok, true, 'the home-screen app can');
    r = await subscribePush(browser({ noSw: true }).env); assert.equal(r.code, 'unsupported');
    r = await subscribePush(browser({ noN: true }).env); assert.equal(r.code, 'unsupported');
    const blocked = browser({ perm: 'denied' }); r = await subscribePush(blocked.env); assert.equal(r.code, 'denied'); assert.equal(blocked.log.asked, 0);
    r = await subscribePush(browser({ ask: 'default' }).env); assert.equal(r.code, 'dismissed');
    r = await subscribePush(browser({ ask: 'denied' }).env); assert.equal(r.code, 'denied');
    for (const c of ['ios', 'unsupported', 'denied', 'dismissed']) assert.ok(pushFail(c));
  });
});

describe('push.js: reading the state, the test notification, turning it off', () => {
  it('readPush: on only with permission and a subscription', async () => {
    assert.equal(await readPush(browser({ perm: 'granted', sub: true }).env), 'on');
    assert.equal(await readPush(browser({ perm: 'granted' }).env), 'off');
    assert.equal(await readPush(browser({ perm: 'denied', sub: true }).env), 'blocked');
    assert.equal(await readPush(browser({ noSw: true }).env), 'unsupported');
    assert.equal(await readPush(browser({ ua: 'iPhone' }).env), 'install');
  });
  it('testPush shows the same card as the first one; false when there is no worker', async () => {
    const b = browser({ perm: 'granted' });
    assert.equal(await testPush(b.env), true); assert.equal(b.log.shown[0].tag, 'push-on'); assert.equal(b.log.shown[0].data.url, '/');
    assert.equal(await testPush(browser({ reg: null }).env), false);
  });
  it('unsubscribePush: DELETE /rt/push with the endpoint (the Worker\'s own route), then the browser drops it', async () => {
    const b = browser({ perm: 'granted', sub: true });
    assert.equal(await unsubscribePush(b.env), true);
    const del = b.log.sent.find((s) => s.method === 'DELETE');
    assert.deepEqual(del && { url: del.url, auth: del.auth, body: del.body }, { url: '/rt/push', auth: 'Bearer tok-1', body: { e: 'https://push.example/old' } });
    assert.equal(b.log.unsub, 1);
    assert.match(read('worker.js'), /const endpoint = req\.method === 'DELETE' \? b\?\.e : b\?\.s\?\.endpoint;/, 'the route was there already');
    assert.equal(await unsubscribePush(browser({ perm: 'granted' }).env), true, 'nothing to drop');
  });
});

describe('the plaza and the gift pages use the one flow', () => {
  const ui = read('ui.js'), gp = read('giftpage.js');
  it('every 알림 button says 알림 켜는 중… at once, busy, and turns into 알림 켜짐 (not a button) with a toast and the test notification', () => {
    const tap = ui.slice(ui.indexOf('async function pushTap(btn)'), ui.indexOf('// 설정 › 알림: the row'));
    assert.match(tap, /btn\.disabled = true; btn\.setAttribute\('aria-busy', 'true'\); btn\.replaceChildren\(\.\.\.withIcon\('bell', '알림 켜는 중…'\)\);/);
    assert.match(tap, /subscribePush\(\{ test: true, busy: mark \}\)/);
    assert.match(tap, /note\(r\.tested \? '알림을 켰어요\. 시험 알림을 보냈어요' : '알림을 켰어요', 'ok'\)/);
    assert.match(ui, /h\('p', \{ class: 'push-on' \}, icon\('check'\), h\('b', \{ text: '알림 켜짐' \}\)\)/);
    assert.equal((ui.match(/await pushTap\(/g) || []).length, 3, 'the sheet, the wish card and the proof bar');
    assert.equal((ui.match(/await subscribePush\(/g) || []).length, 1, 'only pushTap calls the flow (nothing goes around the busy face)');
  });
  it('설정 › 알림 says the state and the sheet offers what fits it (켜기, 시험 알림, 끄기, 다시 확인)', () => {
    assert.match(ui, /pushSetRow\(\), \/\/ 2026-11-29/);
    assert.match(ui, /em\.textContent = pushView\(s\)\.label/);
    const sheet = ui.slice(ui.indexOf('function openPushSheet('), ui.indexOf('function maybeOfferPush()'));
    for (const re of [/'알림 받기'/, /'시험 알림 보내기'/, /text: '알림 끄기'/, /await unsubscribePush\(\)/, /await testPush\(\)/, /state === 'blocked'/]) assert.match(sheet, re);
  });
  it('giftpage.js loads push.js only when 열리면 알림 is pressed, under the one URL, with its own token; the button says it is busy', () => {
    assert.match(gp, /await import\('\.\/push\.js\?v=\d+'\)/);
    assert.match(gp, /m\.subscribePush\(\{ token: \(\) => tok, test: true, url: location\.pathname \}\)/);
    assert.equal(/navigator\.serviceWorker\.register/.test(gp), false, 'no second copy of the flow');
    assert.match(gp, /go\.replaceChildren\(icon\('bell'\), '알림 켜는 중…'\)/);
    const q = /push\.js\?v=(\d+)/.exec(gp)[1]; assert.equal(/push\.js\?v=(\d+)/.exec(ui)[1], q, 'the plaza and the page ask for the same URL');
    assert.equal(/^import /m.test(read('push.js')), false, 'push.js has no static imports (a light page can load it)');
  });
});

describe('광장에서 내 소원 보기', () => {
  it('wishPinPick / wishPinPlan say which candidates show the wish, nearest first, already pinned ones too', () => {
    const now = 1000, c = (ok, pinId = null, pinUntil = 0) => ({ ok, pinId, pinUntil });
    assert.deepEqual(wishPinPick([c(false), c(true), c(true, 'w1', 9000), c(false), c(true)], 'w1', now).at, [1, 2, 4]);
    assert.deepEqual(wishPinPick([c(true), c(true), c(true), c(true), c(true), c(true)], 'w1', now).at, [0, 1, 2, 3], 'at most 4');
    assert.deepEqual(wishPinPick([c(false)], 'w1', now).at, []);
    const list = cleanWishes([{ id: 'w1', nick: 'a', txt: '합격' }]);
    assert.deepEqual(wishPinPlan(list, 'w1', [c(false), c(true)], now).at, [1]);
    assert.equal(wishPinPlan(list, 'nope', [c(true)], now), null);
  });
  it('the boards return the slots (nearest first), the world turns the camera to the first, main.js passes it on', () => {
    const screens = read('ts3d/screens.js'), world = read('timesSquare3d.js'), main = read('main.js');
    assert.match(screens, /if \(!plan\) return \[\];/);
    assert.match(screens, /return plan\.at\.map\(\(i\) => near\[i\]\.b\.slotId\);/);
    const show = world.slice(world.indexOf('    showWish(id) {'), world.indexOf('    showWish(id) {') + 400);
    assert.match(show, /const slots = boards\.pinWish\(id\) \|\| \[\];/);
    assert.match(show, /!drive && !!focusSlot\(slots\[0\], \{ hold: 8000, celebrate: false, free: true \}\)/, 'the board camera that ?focus= and the welcome card use');
    assert.match(main, /showWish: \(id\) => \{ const r = world\?\.showWish\?\.\(id\) \|\| null; if \(r\?\.cam\) focusedSlot = String\(r\.slots\[0\] \|\| ''\); return r; \}/);
    // the hold ends before the pinned card does (WISH_CYCLE.wish, 9 s; 15 s on the low tier)
    assert.match(read('ts3d/art.js'), /export const WISH_CYCLE = Object\.freeze\(\{ wish: 9000,/);
  });
  it('my wish is always in this device\'s board list (so it can be pinned), unless it was hidden', () => {
    const main = read('main.js');
    const fn = main.slice(main.indexOf('function wishBoardList('), main.indexOf('function paintWish()'));
    // run it on its own: the list stays as it is when mine is in it or hidden, mine goes first otherwise, never past boardMax
    const run = new Function('WISH_RE', 'WISH', 'state', fn + '\nreturn wishBoardList;')(/^[0-9a-z]{6,12}$/i, { boardMax: 3 }, { wish: {} });
    const a = { id: 'aaaaaaaa' }, b = { id: 'bbbbbbbb' }, c = { id: 'cccccccc' }, me = { id: 'mmmmmmmm', txt: '합격' };
    assert.deepEqual(run({ mine: null, board: [a, b] }), [a, b]);
    assert.deepEqual(run({ mine: me, board: [a, b, c] }).map((x) => x.id), ['mmmmmmmm', 'aaaaaaaa', 'bbbbbbbb']);
    assert.deepEqual(run({ mine: { ...me, hidden: true }, board: [a] }), [a]);
    assert.deepEqual(run({ mine: me, board: [a, me] }).map((x) => x.id), ['aaaaaaaa', 'mmmmmmmm']);
    assert.match(main, /world\?\.setWishes\?\.\(wishBoardList\(\)\.map\(/);
  });
  it('the my-wish card: the button, the line saying where wishes show with /discover\'s 소원 tab, and one line for each outcome', () => {
    const ui = read('ui.js');
    assert.match(ui, /withIcon\('pin', '광장에서 내 소원 보기'\)/);
    assert.match(ui, /'불 꺼진 전광판에 돌아가며 떠요 · ', h\('a', \{ class: 'linkbtn', href: '\/discover\?tab=wish', target: '_blank', rel: 'noopener', text: '오늘의 소원 모두 보기' \}\)/);
    const fn = ui.slice(ui.indexOf('function seeMine(m)'), ui.indexOf('async function shareMine('));
    assert.ok(fn.indexOf('closeSheet()') < fn.indexOf('hooks.showWish?.(m.id)'), 'the sheet goes first, then the camera');
    for (const t of ['3D 광장에 들어가면', '지금 가까이에 불 꺼진 전광판이 없어요', '가까운 전광판에 내 소원이 떴어요']) assert.ok(fn.includes(t), t);
    assert.match(read('discoverrules.js'), /k: 'wish', name: '소원'/, '/discover has the tab');
    assert.match(read('discoverpage.js'), /new URLSearchParams\(location\.search\)\.get\('tab'\)/, 'and opens on ?tab=');
  });
});
