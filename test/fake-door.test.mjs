// 업그레이드 카드 (성장 계획 모듈 4-2, a fake door, 2026-11-29, the owner approved it): doorrules.js, the Worker switch FAKE_DOOR_ON
// (/rt/config door, POST /rt/gift/<id>/interest act 'door'), the owner page's card and sheet (giftpage.js doorCard / doorSheet in the
// small fake document, no browser), its three funnel steps, the admin funnel ratio, the privacy sentence and the card's sheet in gift.html.
// Off (the default): no card, no event, no route. On: one quiet card, a press counts and opens a sheet that takes no money, and 열리면 알림
// 받기 is the ladder's push path with the advertising consent; with pay on the real ladder shows and not the door.
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fakeDom, GUEST } from './gift-fakedom.mjs';
import { DOOR, fakeDoorOn, doorShows, doorProps, DOOR_WHERE } from '../doorrules.js';
import { GIFT, spanText, TIERS, PERK } from '../giftrules.js';
import { TOWER } from '../towerrules.js';
import { EVENT_NAMES, FUNNEL, FUNNEL_RATIOS, funnelDay, EV_SPLIT } from '../plaza-account.js';
import { pushFail } from '../push.js';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'cloudflare:workers') return { url: new URL('./cf-stub.mjs', import.meta.url).href, shortCircuit: true };
    return next(specifier, context);
  },
});
globalThis.WebSocketRequestResponsePair = globalThis.WebSocketRequestResponsePair || class { constructor(req, res) { this.req = req; this.res = res; } };
const { Meter, Room } = await import('../worker.js');
const worker = (await import('../worker.js')).default;
const { kstDay } = await import('../giftrules.js');

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const KST = (s) => Date.parse(s + '+09:00');
const DAY = '2026-11-25', WIN = { a: KST('2026-11-25T18:00:00'), b: KST('2026-11-26T18:00:00') }, AT = KST('2026-11-25T19:00:00');
const view = (o = {}) => ({ id: 'abcd1234', to: '민지', from: '지수', occ: 'bday', msg: '생일 축하해!', th: 'party', day: DAY, ...WIN, scr: 'STREET_31', phase: 'live', lk: 1, n: 0, v: 0, vid: null, paper: [], open: true, takes: true, pn: 1, ct: 1, ...o });
const MINE = { kids: 0, vd: 0, at: 1, lk: 1 };
const walk = (n, out = []) => { if (n?.nodeType === 1) { out.push(n); for (const k of n.kids) walk(k, out); } return out; };
const byClass = (root, c) => walk(root).filter((n) => String(n.className).split(' ').includes(c));
const DOOR_EVENTS = ['upgrade_fake_door_view', 'upgrade_fake_door_click', 'upgrade_waitlist_submit'];
const events = (P) => P.sent.filter((s) => s.url === '/rt/event').map((s) => [s.body.name, s.body.p]);
const doorEvents = (P) => events(P).filter((e) => DOOR_EVENTS.includes(e[0]));
// funnel.js and analytics.js keep the tab's session in sessionStorage, which the fake document has none of.
function withSession(fn) {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage'), m = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', { value: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }, configurable: true, writable: true });
  return Promise.resolve().then(fn).finally(() => { if (was) Object.defineProperty(globalThis, 'sessionStorage', was); else delete globalThis.sessionStorage; });
}
// The owner's page of g. cfg: what /rt/config answers (null: the route is not there). more(u, opt): other answers (the interest, the push).
const owner = (g, { cfg = { door: true }, mine = MINE, more = () => undefined, store = {} } = {}) => fakeDom({ path: '/g/' + g.id, data: { id: g.id, gift: g, now: AT, media: false }, at: AT,
  store: { masil_gt: GUEST(), kts_gmine: JSON.stringify([g.id]), ...store },
  respond: (u, opt) => { const m = more(u, opt); if (m !== undefined) return m; return u === '/rt/gift/' + g.id && !opt.method ? { ok: true, own: true, gift: g, mine, media: false } : u === '/rt/config' ? cfg : u.endsWith('/tower') ? { ok: false } : null; } });
const doorOf = (P) => byClass(P.app, 'door')[0] || null;
const sheetOf = (P) => byClass(P.app, 'dsheet')[0] || null;
// A browser that can take a push subscription (push.js envOf reads these globals): allowed, a service worker, a subscription already there.
function pushable(P) {
  const reg = { active: {}, pushManager: { getSubscription: async () => ({ endpoint: 'https://push.example/1', toJSON: () => ({ endpoint: 'https://push.example/1', keys: { p256dh: 'p'.repeat(20), auth: 'a'.repeat(12) } }) }) },
    showNotification: async (title) => { (P.notes ||= []).push(title); } };
  Object.assign(globalThis.navigator.serviceWorker, { getRegistration: async () => reg, register: async () => reg, ready: Promise.resolve(reg) });
  globalThis.window.PushManager = function PushManager() {};
  globalThis.window.matchMedia = () => ({ matches: false });
  Object.defineProperty(globalThis, 'Notification', { value: { permission: 'granted', requestPermission: async () => 'granted' }, configurable: true, writable: true });
}
const unpush = () => { delete globalThis.Notification; };
async function tick(P, ok) { ok.checked = true; for (const f of ok.on.change || []) f(); await P.settle(); }

describe('doorrules.js: the switch, when the card shows, and words that are true', () => {
  it('FAKE_DOOR_ON is on only when it is exactly "1"; nothing in wrangler.jsonc turns it on', () => {
    assert.equal(fakeDoorOn({ FAKE_DOOR_ON: '1' }), true);
    for (const v of [undefined, '', '0', 'true', 'on', ' 1', '1 ', 1, true]) assert.equal(fakeDoorOn({ FAKE_DOOR_ON: v }), false, String(v));
    assert.equal(fakeDoorOn(undefined), false); assert.equal(fakeDoorOn(null), false);
    assert.doesNotMatch(read('wrangler.jsonc'), /FAKE_DOOR_ON/, 'off until the owner sets it');
  });
  it('doorShows: only with door on and pay off, a board still inside its window, no paid perk on it', () => {
    const g = view(), t = AT;
    assert.equal(doorShows({ door: true }, g, t), true);
    assert.equal(doorShows(null, g, t), false, 'no config');
    assert.equal(doorShows({}, g, t), false, 'switch off: no field');
    assert.equal(doorShows({ door: 1 }, g, t), false, 'only true');
    assert.equal(doorShows({ door: true, pay: { on: true } }, g, t), false, 'pay on: the real ladder instead');
    assert.equal(doorShows({ door: true, pay: { on: false } }, g, t), true);
    assert.equal(doorShows({ door: true }, view({ clean: 1 }), t), false, 'a paid clean board');
    assert.equal(doorShows({ door: true }, g, t, ['long']), false, 'a board with a published perk');
    assert.equal(doorShows({ door: true }, g, WIN.b), false, 'the free window is over');
    assert.equal(doorShows({ door: true }, g, WIN.a - 864e5), true, 'before its window');
    assert.equal(doorShows({ door: true }, null, t), false);
  });
  it('the words: the owner\'s title, three perks the code gives a paid order, the price on the button, no money promise, no contact', () => {
    assert.equal(DOOR.title, '기다리지 않고 바로 타임스퀘어 메인 타워로 올릴까요?');
    assert.deepEqual(DOOR.items.map((x) => x.big), [`친구 ${TOWER.friends}명을 기다리지 않고 메인 타워 1분을 원하는 시각에`, `광장 전광판에 ${spanText(GIFT.paidHours)} 동안`, '워터마크 없는 15초 축하 영상']);
    assert.equal(DOOR.items[1].big, '광장 전광판에 3일 동안', 'GIFT.paidHours is 72: 3일');
    assert.match(DOOR.items[1].small, new RegExp('^무료 ' + spanText(GIFT.hours) + '의 세 배$'));
    assert.match(DOOR.items[0].small, new RegExp(TOWER.perDay + '자리'));
    // each line is a perk a published order puts on the board (TIERS 3 gives all three)
    assert.deepEqual(TIERS[3].gives, [PERK.long, PERK.clean, PERK.tower]);
    assert.equal(DOOR.button, '3,900원으로 업그레이드'); assert.equal(DOOR.price, 3900);
    assert.match(DOOR.disclose, /^결제는 아직 열리지 않았어요/);
    assert.equal(DOOR.ask, '정식 업그레이드는 준비 중이에요. 열리면 알려 드릴까요?');
    assert.match(DOOR.askSub, /돈이 나가지 않아요/);
    assert.match(DOOR.consent, /광고성 정보 수신에 동의/); assert.match(DOOR.consent, /\(광고\)/); assert.match(DOOR.consent, /밤 9시부터 아침 8시/); assert.match(DOOR.consent, /이메일이나 연락처는 받지 않아요/);
    assert.equal(DOOR.go, '열리면 알림 받기'); assert.equal(DOOR.no, '괜찮아요'); assert.equal(DOOR.done, '알림을 신청했어요');
    const all = JSON.stringify(DOOR);
    for (const bad of ['7일', '영구', '소장', '쿠폰', '할인', '특별 패키지', '이메일 주소', '인스타그램', '즉시 배정', '대형']) assert.equal(all.includes(bad), false, bad);
    assert.equal(DOOR.t, 9); assert.ok(!TIERS.some((t) => t.t === DOOR.t), 'apart from the ladder\'s tiers');
  });
  it('doorProps: where is fresh | owner, ct 1..3', () => {
    assert.deepEqual(DOOR_WHERE, ['fresh', 'owner']);
    assert.deepEqual(doorProps('fresh', 2), { where: 'fresh', ct: 2 });
    assert.deepEqual(doorProps('recipient', 7), { where: 'owner', ct: 1 });
    assert.deepEqual(doorProps(undefined, '3'), { where: 'owner', ct: 3 });
  });
});

describe('the funnel names and the operator\'s ratio', () => {
  it('view, click and waitlist are on the /rt/event list; the 📊 퍼널 table has the view column and click/view', () => {
    for (const n of DOOR_EVENTS) assert.ok(EVENT_NAMES.includes(n), n);
    const keys = FUNNEL.map((x) => x[0]);
    assert.deepEqual(keys.slice(-3), DOOR_EVENTS);
    assert.deepEqual(FUNNEL_RATIOS.find((r) => r[0] === 'door_per_view'), ['door_per_view', '업그레이드/카드 봄', 'upgrade_fake_door_click', 'upgrade_fake_door_view']);
    const d = funnelDay({ day: '2026-12-01', events: { upgrade_fake_door_view: 40, upgrade_fake_door_click: 6, upgrade_waitlist_submit: 2, create_complete: 20 }, split: {} });
    assert.equal(d.ratios.door_per_view, 15); assert.equal(d.ratios.wait_per_door, 33.3); assert.equal(d.ratios.door_per_made, 30);
    assert.deepEqual(EV_SPLIT.upgrade_fake_door_view, ['where', 'ct']); assert.deepEqual(EV_SPLIT.upgrade_fake_door_click, ['where', 'ct']);
  });
});

describe('the owner\'s page with the switch off', () => {
  it('no card, no door event, no door sign-up: /rt/config without door, or no answer at all', async () => {
    for (const cfg of [{}, null, { door: false }]) {
      await withSession(async () => {
        const P = owner(view(), { cfg });
        try {
          await P.load('giftpage.js'); await P.settle();
          const d = doorOf(P);
          assert.ok(!d || !P.shown(d), 'the card is not on screen');
          assert.equal(P.btn(/업그레이드/), null);
          assert.deepEqual(doorEvents(P), []);
          assert.equal(P.sent.some((s) => s.body?.act === 'door'), false);
        } finally { P.done(); }
      });
    }
  });
  it('pay on: the real ladder, never the fake door (even with door on)', async () => {
    await withSession(async () => {
      const P = owner(view(), { cfg: { door: true, pay: { on: true } }, more: (u) => (u.endsWith('/interest') ? { ok: true } : undefined) });
      try {
        await P.load('giftpage.js'); await P.settle();
        assert.ok(P.heads().includes('결제가 열리면 고를 수 있는 것'), 'the ladder');
        const d = doorOf(P); assert.ok(!d || !P.shown(d));
        assert.equal(P.btn(/3,900원으로 업그레이드/), null);
        assert.deepEqual(doorEvents(P), []);
      } finally { P.done(); }
    });
  });
});

describe('the owner\'s page with the switch on', () => {
  it('one quiet card right under the 링크 보내기 card: the title, three perks, an outline button, the not-open line in sight; seen once', async () => {
    await withSession(async () => {
      const P = owner(view({ pn: 4, ct: 2 }));
      try {
        await P.load('giftpage.js'); await P.settle();
        const d = doorOf(P); assert.ok(d && P.shown(d), 'the card');
        const col = d.parent.kids, share = col[col.indexOf(d) - 1];
        assert.equal(share.kids[0].textContent, '링크 보내기', 'right after the share card (its progress and gold 공유하기)');
        assert.equal(byClass(share, 'crowd').length, 1, 'the crowd progress is above, in the share card');
        assert.equal(d.kids[0].tag, 'h2'); assert.equal(d.kids[0].textContent, DOOR.title);
        const lis = walk(d).filter((n) => n.tag === 'li');
        assert.deepEqual(lis.map((n) => walk(n).find((x) => x.tag === 'b').textContent), DOOR.items.map((x) => x.big));
        const btn = P.btn(/^3,900원으로 업그레이드$/, d);
        assert.ok(btn); assert.equal(btn.className, 'btn door-go', 'outline, not gold');
        assert.equal(byClass(d, 'gold').length, 0, 'no gold on the card');
        const note = byClass(d, 'dnote')[0];
        assert.ok(note && P.shown(note)); assert.equal(note.textContent, DOOR.disclose); assert.equal(btn.attrs['aria-describedby'], note.attrs.id);
        assert.deepEqual(doorEvents(P), [['upgrade_fake_door_view', { where: 'owner', ct: 2 }]], 'seen once (no IntersectionObserver here: shown is seen)');
        // the page built again in the same view (a 지우기 refused and read again, back and forward): no second view
        P.loc.search = ''; for (const f of P.winOn.popstate || []) f(); await P.settle();
        assert.equal(doorEvents(P).filter((e) => e[0] === 'upgrade_fake_door_view').length, 1);
        assert.equal(P.sent.filter((s) => s.url === '/rt/config').length >= 1, true);
      } finally { P.done(); }
    });
  });
  it('right after making: where fresh; the recipient\'s page never has it', async () => {
    await withSession(async () => {
      const made = view({ id: 'nnnnnnnn', to: '수아', from: '' });
      const P = fakeDom({ path: '/gift', at: AT, store: { masil_gt: GUEST() }, respond: (u, opt) => (u === '/rt/gift' && opt.method === 'POST' ? { ok: true, id: made.id, gift: made, mine: MINE, media: false } : u === '/rt/config' ? { door: true } : null) });
      try {
        await P.load('giftpage.js'); P.input('to').value = '수아'; for (const f of P.input('to').on.input) f();
        await P.submit(); await P.settle();
        assert.deepEqual(P.heads('h1'), ['걸었어요']);
        assert.ok(doorOf(P) && P.shown(doorOf(P)));
        assert.deepEqual(doorEvents(P), [['upgrade_fake_door_view', { where: 'fresh', ct: 1 }]]);
        await P.press(P.btn(/^3,900원으로 업그레이드$/));
        assert.deepEqual(doorEvents(P).at(-1), ['upgrade_fake_door_click', { where: 'fresh', ct: 1 }]);
      } finally { P.done(); }
    });
    await withSession(async () => {
      const g = view();
      const P = fakeDom({ path: '/g/' + g.id, data: { id: g.id, gift: g, now: AT, media: false }, at: AT, store: { masil_gt: GUEST() }, respond: (u) => (u === '/rt/config' ? { door: true } : null) });
      try {
        await P.load('giftpage.js'); await P.settle();
        assert.equal(doorOf(P), null); assert.equal(P.btn(/업그레이드/), null); assert.deepEqual(doorEvents(P), []);
        assert.equal(P.sent.some((s) => s.url === '/rt/config'), false, 'the recipient page does not even ask');
      } finally { P.done(); }
    });
  });
  it('a board whose window is over, or a paid clean one, has no card', async () => {
    for (const g of [view({ a: AT - 2 * 864e5, b: AT - 864e5, phase: 'after' }), view({ clean: 1 })]) {
      await withSession(async () => {
        const P = owner(g);
        try { await P.load('giftpage.js'); await P.settle(); const d = doorOf(P); assert.ok(!d || !P.shown(d)); assert.deepEqual(doorEvents(P), []); } finally { P.done(); }
      });
    }
  });
  it('a press counts every time and opens the sheet: the question, no money, the consent box, 열리면 알림 받기 off until ticked; ✕, outside, Escape, 괜찮아요 close it', async () => {
    await withSession(async () => {
      const P = owner(view());
      try {
        await P.load('giftpage.js'); await P.settle();
        const btn = P.btn(/^3,900원으로 업그레이드$/);
        await P.press(btn);
        let s = sheetOf(P); assert.ok(s, 'the sheet');
        assert.equal(s.attrs.role, 'dialog'); assert.equal(s.attrs['aria-modal'], 'true');
        const head = walk(s).find((n) => n.attrs.id === s.attrs['aria-labelledby']);
        assert.equal(head.textContent, DOOR.ask); assert.equal(P.doc.activeElement, head, 'the focus on its title');
        assert.ok(P.says(/돈이 나가지 않아요/));
        assert.ok(walk(s).some((n) => n.tag === 'label' && n.textContent.includes('(광고)')));
        const go = P.btn(/열리면 알림 받기/, s), no = P.btn(/^괜찮아요$/, s), x = walk(s).find((n) => n.attrs['aria-label'] === '닫기');
        assert.equal(go.disabled, true, 'not before the consent'); assert.match(go.className, /gold/, 'the sheet\'s one action');
        assert.ok(x); assert.match(x.className, /\bcx\b/);
        // ✕
        await P.press(x); assert.equal(sheetOf(P), null); assert.equal(P.doc.activeElement, btn, 'the focus back on the card\'s button');
        // outside it closes; inside it does not
        await P.press(btn); s = sheetOf(P); const bg = s.parent;
        await P.press(bg, { target: s }); assert.ok(sheetOf(P), 'a tap inside');
        await P.press(bg, { target: bg }); assert.equal(sheetOf(P), null, 'a tap outside');
        // Escape (never the plaza frame's: stopped there)
        await P.press(btn); s = sheetOf(P);
        const e = await P.key(s.on, 'Escape'); assert.equal(e.stopped, true); assert.equal(e.defaultPrevented, true); assert.equal(sheetOf(P), null);
        // 괜찮아요
        await P.press(btn); await P.press(P.btn(/^괜찮아요$/, sheetOf(P))); assert.equal(sheetOf(P), null);
        // Tab goes round inside it
        await P.press(btn); s = sheetOf(P);
        const xs = walk(s).find((n) => n.attrs['aria-label'] === '닫기'), last = P.btn(/^괜찮아요$/, s);
        P.doc.activeElement = last; await P.key(s.on, 'Tab'); assert.equal(P.doc.activeElement, xs);
        await P.key(s.on, 'Tab', { shiftKey: true }); assert.equal(P.doc.activeElement, last);
        assert.deepEqual(doorEvents(P).filter((e2) => e2[0] === 'upgrade_fake_door_click').length, 5, 'every press');
        assert.equal(P.sent.some((x2) => x2.body?.act === 'door'), false, 'nothing signed up by opening it');
        assert.equal(P.sent.some((x2) => /\/rt\/order|\/pay\b/.test(x2.url)), false, 'no order, no payment');
      } finally { P.done(); }
    });
  });
  it('열리면 알림 받기: busy at once, push on with its test notification, the opt-in kept, "알림을 신청했어요" and upgrade_waitlist_submit', async () => {
    await withSession(async () => {
      let during = null;
      const P = owner(view({ ct: 3, pn: 11 }), { more: (u, opt) => {
        if (u === '/rt/push') { const b = P.btn(/알림 켜는 중/); during = b ? [b.attrs['aria-busy'], b.disabled] : null; return { ok: true }; }
        if (u.endsWith('/interest')) return { ok: true };
        return undefined;
      } });
      try {
        pushable(P);
        await P.load('giftpage.js'); await P.settle();
        await P.press(P.btn(/^3,900원으로 업그레이드$/));
        const s = sheetOf(P); await tick(P, P.input('door-ok'));
        const go = P.btn(/열리면 알림 받기/, s); assert.equal(go.disabled, false);
        await P.press(go);
        assert.deepEqual(during, ['true', true], '"알림 켜는 중…", not pressable, while it works');
        const door = P.sent.filter((x) => x.body?.act === 'door');
        assert.deepEqual(door.map((x) => [x.url, x.body, x.auth]), [['/rt/gift/abcd1234/interest', { act: 'door', consent: true }, 'Bearer g1.test.token']]);
        assert.ok(P.sent.some((x) => x.url === '/rt/push' && x.method === 'POST'), 'the plaza\'s own push route');
        assert.deepEqual(P.notes, ['알림이 켜졌어요'], 'the test notification');
        const done = byClass(s, 'clevel')[0]; assert.ok(done); assert.equal(done.textContent, DOOR.done); assert.equal(done.attrs.role, 'status');
        assert.ok(P.says(new RegExp(DOOR.doneLine + ' 방금 시험 알림을 보냈어요\\.')));
        assert.equal(P.btn(/열리면 알림 받기/, s), null, 'the button is gone');
        assert.equal(P.doc.activeElement, P.btn(/^닫기$/, s));
        assert.deepEqual(doorEvents(P).at(-1), ['upgrade_waitlist_submit', { where: 'owner', ct: 3 }]);
        assert.equal(JSON.parse(P.store.kts_gint).door, 1);
        // the next open says it is done, with nothing to press but 닫기
        await P.press(P.btn(/^닫기$/, s));
        await P.press(P.btn(/^3,900원으로 업그레이드$/));
        assert.ok(P.says(/이미 알림을 신청했어요/)); assert.equal(P.btn(/열리면 알림 받기/, sheetOf(P)), null);
        assert.equal(doorEvents(P).filter((e) => e[0] === 'upgrade_waitlist_submit').length, 1);
      } finally { P.done(); unpush(); }
    });
  });
  it('honest failures: no push here, push allowed but not registered, the opt-in refused; the button is back and nothing is counted as a sign-up', async () => {
    // (1) a browser without push: push.js's line, no opt-in sent
    await withSession(async () => {
      const P = owner(view(), { more: (u) => (u.endsWith('/interest') ? { ok: true } : undefined) });
      try {
        await P.load('giftpage.js'); await P.settle();
        await P.press(P.btn(/^3,900원으로 업그레이드$/)); const s = sheetOf(P); await tick(P, P.input('door-ok'));
        await P.press(P.btn(/열리면 알림 받기/, s));
        assert.ok(P.says(new RegExp(pushFail('unsupported').slice(0, 20))));
        const go = P.btn(/열리면 알림 받기/, s); assert.ok(go); assert.equal(go.disabled, false); assert.equal(go.attrs['aria-busy'], 'false');
        assert.equal(P.sent.some((x) => x.body?.act === 'door'), false);
        assert.equal(doorEvents(P).some((e) => e[0] === 'upgrade_waitlist_submit'), false);
        assert.equal(P.store.kts_gint, undefined);
      } finally { P.done(); }
    });
    // (2) the browser allowed it but /rt/push did not take it: "허용됐지만 서버에 등록하지 못했어요"
    await withSession(async () => {
      const P = owner(view(), { more: (u) => (u === '/rt/push' ? null : u.endsWith('/interest') ? { ok: true } : undefined) });
      try {
        pushable(P);
        await P.load('giftpage.js'); await P.settle();
        await P.press(P.btn(/^3,900원으로 업그레이드$/)); const s = sheetOf(P); await tick(P, P.input('door-ok'));
        await P.press(P.btn(/열리면 알림 받기/, s));
        assert.ok(P.says(/허용됐지만 서버에 등록하지 못했어요/));
        assert.equal(P.sent.some((x) => x.body?.act === 'door'), false);
        assert.equal(doorEvents(P).some((e) => e[0] === 'upgrade_waitlist_submit'), false);
      } finally { P.done(); unpush(); }
    });
    // (3) push on, the opt-in refused (budget hard: the Worker's own words), then lost (no answer): the page's line
    for (const [answer, line] of [[{ ok: false, code: 'busy', error: '지금은 광장이 붐벼요. 잠시 뒤에 다시 해 주세요.' }, /광장이 붐벼요/], [null, new RegExp(DOOR.fail)]]) {
      await withSession(async () => {
        const P = owner(view(), { more: (u) => (u === '/rt/push' ? { ok: true } : u.endsWith('/interest') ? answer : undefined) });
        try {
          pushable(P);
          await P.load('giftpage.js'); await P.settle();
          await P.press(P.btn(/^3,900원으로 업그레이드$/)); const s = sheetOf(P); await tick(P, P.input('door-ok'));
          await P.press(P.btn(/열리면 알림 받기/, s));
          assert.ok(P.says(line));
          assert.ok(P.btn(/열리면 알림 받기/, s), 'to press again');
          assert.equal(byClass(s, 'clevel').length, 0, 'never "알림을 신청했어요"');
          assert.equal(doorEvents(P).some((e) => e[0] === 'upgrade_waitlist_submit'), false);
        } finally { P.done(); unpush(); }
      });
    }
  });
});

// ---- the Worker -------------------------------------------------------------------------------------------------------------------
function sqliteStorage(db = new DatabaseSync(':memory:')) {
  return {
    db,
    exec(query, ...args) {
      const q = String(query).trim();
      if (!args.length && /^create\b/i.test(q)) { db.exec(q); return { rowsWritten: 0, toArray() { return []; }, one() { return {}; }, [Symbol.iterator]() { return [][Symbol.iterator](); } }; }
      const stmt = db.prepare(q);
      if (/^select\b/i.test(q)) { const rows = stmt.all(...args); return { rowsWritten: 0, toArray: () => rows, one: () => { if (rows.length !== 1) throw new Error('expected one row for ' + q); return rows[0]; }, [Symbol.iterator]: () => rows[Symbol.iterator]() }; }
      const info = stmt.run(...args);
      return { rowsWritten: info.changes, toArray: () => [], one() { throw new Error('one on write'); }, [Symbol.iterator]() { return [][Symbol.iterator](); } };
    },
  };
}
const makeCtx = (sql) => ({ storage: { sql, async getAlarm() { return null; }, async setAlarm() {}, async deleteAlarm() {}, transactionSync(fn) { return fn(); } }, setWebSocketAutoResponse() {}, getWebSockets() { return []; }, getWebSocketAutoResponseTimestamp() { return new Date(); }, acceptWebSocket() {} });
const stub = (obj) => new Proxy(obj, { get: (t, k) => k === 'fetch' ? (req) => t.fetch(req) : typeof t[k] === 'function' ? async (...a) => structuredClone(await t[k](...structuredClone(a))) : t[k] });
function makeEnv(extra = {}) {
  const meters = new Map(), rooms = new Map(), calls = [];
  const env = { GUEST_KEY: 'guest-test-key', FLUSH_KEY: 'flush-test-key', ADMIN_KEY: 'admin-test-key-123', ASSETS: { fetch: () => new Response('asset') }, calls, ...extra };
  env.meter = (name) => { if (!meters.has(name)) { const sql = sqliteStorage(); meters.set(name, { sql, do: new Meter(makeCtx(sql), env) }); } return meters.get(name); };
  env.room = (topic) => { if (!rooms.has(topic)) { const sql = sqliteStorage(); rooms.set(topic, { sql, do: new Room(makeCtx(sql), env) }); } return rooms.get(topic); };
  env.METER = { idFromName: (name) => name, get: (name) => { const s = stub(env.meter(name).do); return new Proxy(s, { get: (t, k) => { if (typeof t[k] === 'function' && k !== 'fetch') calls.push(name + '.' + String(k)); return t[k]; } }); } };
  env.ROOM = { idFromName: (topic) => topic, get: (topic) => stub(env.room(topic).do) };
  return env;
}
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const fakeNet = (state) => async (url) => {
  const u = String(url);
  if (u.includes('/.well-known/jwks.json')) return json({ keys: state.jwks || [] });
  if (u.includes('/rest/v1/') || u.includes('/rpc/')) return json(u.includes('/rpc/') ? { ok: true } : []);
  return new Response('missing', { status: 404 });
};
function harness(env) {
  const waits = [], ctx = { waitUntil(p) { waits.push(Promise.resolve(p)); }, passThroughOnException() {} };
  const call = async (p, opt = {}) => { const res = await worker.fetch(new Request('https://sq.example' + p, opt), env, ctx); while (waits.length) await Promise.all(waits.splice(0)); return res; };
  const guest = async (ip = '1.1.1.1') => { const t = (await (await call('/rt/guest', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: '{}' })).json()).token; return { token: t, id: 'guest:' + JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).s }; };
  const post = (p, body, token, ip = '1.1.1.1') => call(p, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
  const admin = (p) => call(p, { headers: { 'x-admin-key': env.ADMIN_KEY } });
  return { call, guest, post, admin };
}
let clockBase = Date.parse('2027-08-01T03:00:00Z'); // 12:00 KST
function setup() {
  clockBase += 60 * 864e5; let t = clockBase; const orig = Date.now; Date.now = () => t;
  const prevFetch = globalThis.fetch, state = {};
  globalThis.fetch = fakeNet(state); globalThis.caches = { default: { async match() {}, async put() {}, async delete() { return true; } } };
  return { clock: { add: (ms) => { t += ms; }, now: () => t }, state, done: () => { globalThis.fetch = prevFetch; Date.now = orig; } };
}
async function userToken(state, clock, sub) {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  state.jwks = [{ ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'door-kid' }];
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), head = enc({ alg: 'ES256', kid: 'door-kid' });
  const claims = enc({ sub, exp: Math.floor(clock.now() / 1000) + 3600, iss: 'https://yxddhpacuyaffaoutxjn.supabase.co/auth/v1', aud: 'authenticated' });
  return { token: head + '.' + claims + '.' + Buffer.from(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, Buffer.from(head + '.' + claims))).toString('base64url'), id: 'user:' + sub };
}
const today = () => kstDay(Date.now());
const FORM = () => ({ to: '민지', from: '친구들', occ: 'bday', msg: '생일 축하해!', day: today(), at: 'now' });
const gdb = (env) => env.meter('gift').sql.db;

describe('the Worker: /rt/config door and the card\'s sign-up', () => {
  it('/rt/config carries door: true only while FAKE_DOOR_ON is "1" (no field otherwise)', async () => {
    const { done } = setup();
    try {
      for (const [v, want] of [[undefined, false], ['0', false], ['true', false], ['1', true]]) {
        const env = makeEnv(v === undefined ? {} : { FAKE_DOOR_ON: v }), H = harness(env);
        const c = await (await H.call('/rt/config')).json();
        assert.equal('door' in c, want, String(v)); if (want) assert.equal(c.door, true);
      }
    } finally { done(); }
  });
  it('off: act door is refused (404 off) before any DO call and keeps nothing', async () => {
    const { done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest();
      const r = await (await H.post('/rt/gift', FORM(), A.token)).json();
      const n0 = env.calls.filter((c) => c === 'gift.giftInterest').length;
      const res = await H.post('/rt/gift/' + r.id + '/interest', { act: 'door', consent: true }, A.token);
      assert.equal(res.status, 404); assert.equal((await res.json()).code, 'off');
      assert.equal(env.calls.filter((c) => c === 'gift.giftInterest').length, n0, 'no DO call');
      assert.equal(gdb(env).prepare('select count(*) n from gi').get().n, 0);
    } finally { done(); }
  });
  it('on: the owner only, the advertising consent needed, kept as gi t 9 against the guest or the account, counted once a person; the opening notice reaches it', async () => {
    const { state, clock, done } = setup();
    try {
      const env = makeEnv({ FAKE_DOOR_ON: '1' }), H = harness(env), A = await H.guest(), B = await H.guest('4.4.4.4');
      const r = await (await H.post('/rt/gift', FORM(), A.token)).json(), p = '/rt/gift/' + r.id + '/interest';
      assert.equal((await H.post(p, { act: 'door', consent: true }, B.token, '4.4.4.4')).status, 403, 'not the owner');
      const no = await H.post(p, { act: 'door' }, A.token); assert.equal(no.status, 400); assert.equal((await no.json()).code, 'consent');
      assert.equal((await H.post(p, { act: 'door', consent: true }, A.token)).status, 200);
      assert.equal((await H.post(p, { act: 'door', consent: true }, A.token)).status, 200, 'again renews');
      assert.deepEqual(gdb(env).prepare('select uid, t, sent from gi').all().map((x) => ({ ...x })), [{ uid: A.id, t: DOOR.t, sent: 0 }]);
      const d = Object.fromEntries(gdb(env).prepare('select k, n from gd where d = ?').all(today()).map((x) => [x.k, x.n]));
      assert.equal(d.door_notify, 1); assert.equal(d['door_notify:g'], 1); assert.equal(d['notify:9'], undefined, 'not a ladder tier');
      const st = await (await H.admin('/rt/admin/gift/stats')).json();
      assert.deepEqual(st.optins, [{ t: DOOR.t, n: 1, sent: 0 }]);
      // an account's own board: the sign-up is the account's
      const U = await userToken(state, clock, '99999999-2222-3333-4444-555555555555');
      const m = await (await H.post('/rt/gift', FORM(), U.token)).json();
      assert.equal((await H.post('/rt/gift/' + m.id + '/interest', { act: 'door', consent: true }, U.token)).status, 200);
      assert.equal(gdb(env).prepare('select count(*) n from gi where uid = ? and t = ?').get(U.id, DOOR.t).n, 1);
      // the ladder's own tiers are untouched: t 9 is not a ladder pick
      assert.equal((await H.post(p, { act: 'notify', t: 9, consent: true }, A.token)).status, 400);
      // the opening notice (admin 'notify') takes every consented account, the card's sign-ups too
      const pick = await env.METER.get('gift').giftAdmin('notify', {}, Date.now());
      assert.deepEqual(pick.uids.sort(), [A.id, U.id].sort());
    } finally { done(); }
  });
});

describe('what the pages and the policy say', () => {
  it('the privacy policy\'s push section names the card\'s 열리면 알림 (EFFECTIVE unchanged)', () => {
    const L = read('legal.js');
    assert.match(L, /유료 상품 안내에서 ‘열리면 알림’을 누르면[^']*선물 전광판 관리 화면의 업그레이드 안내에서 ‘열리면 알림 받기’를 누를 때도 같습니다\./);
    assert.match(L, /const EFFECTIVE = '2026년 11월 27일부터 적용합니다/);
  });
  it('the admin gift view names tier 9 as the card; the landing, the plaza and the recipient code never load it', () => {
    assert.match(read('admin-gift.js'), /o\.t === DOOR\.t \? DOOR\.admin : TIERS\[o\.t\]\?\.name/);
    for (const f of ['landing.js', 'index.html', 'main.js', 'ui.js', 'discoverpage.js', 'gift.js']) assert.doesNotMatch(read(f), /doorrules|doorCard|FAKE_DOOR/, f);
    const gp = read('giftpage.js');
    assert.equal((gp.match(/doorCard\(/g) || []).length, 2, 'the function and its one call');
    assert.match(gp, /replyCard, shareCard, doorCard\(g, \{ fresh, perks: extra\?\.perks \}\), videoCard\(g\)/);
  });
  it('gift.html: the card\'s own third <style>; no gold on the card, places to press of 44px+, no text under 12px', () => {
    const html = read('gift.html'), blocks = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, ''));
    const css = blocks.find((b) => b.includes('.btn.door-go'));
    assert.ok(css && blocks.indexOf(css) === 2, 'the third block');
    const rule = (sel) => new RegExp('\\n\\s*' + sel.replace(/[.*]/g, '\\$&') + ' \\{([^}]*)\\}').exec(css)?.[1] || '';
    assert.match(rule('.btn.door-go'), /background: transparent/); assert.doesNotMatch(css, /--accent\)?;\s*color: var\(--on-accent\)|background: var\(--accent\)/, 'no amber fill');
    assert.match(rule('.btn.door-go'), /min-height: 48px/);
    for (const m of css.matchAll(/font-size: (\d+)px/g)) assert.ok(Number(m[1]) >= 12, m[0]);
    for (const m of css.matchAll(/color: (var\(--[\w-]+\)|#[0-9a-f]+)/gi)) assert.ok(['var(--text)', 'var(--muted)', 'var(--accent)', 'var(--dim)'].includes(m[1]), m[0]);
    assert.doesNotMatch(css, /gradient|backdrop-filter|text-shadow/);
    // the sheet is the 협동 승격 one: ✕ 44px, its own scroll
    assert.match(html, /\.csheet \.cx \{ position: absolute; top: 8px; right: 8px; width: 44px;/);
  });
});
