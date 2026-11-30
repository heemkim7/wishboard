// The gift funnel's events (2026-11-29, plaza-account.js FUNNEL): the names on the /rt/event list, their properties and bounds, the call
// sites (each step sent once, where it happens), the daily counts and splits the Meter keeps, and the ratios the operator screen shows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { makeEnv, harness, withClock, DAY } from './reinforce-harness.mjs';
import {
  EVENT_NAMES, FUNNEL, FUNNEL_RATIOS, funnelDay, EV_SPLIT, SPLIT_MAX, SPLIT_OTHER, splitAdd, inAppKind, isInAppWebView, landingFacts, LAND_SRC,
  utmSlug, paperProps, keptHow,
} from '../plaza-account.js';
import { inAppBrowser } from '../realrules.js';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const count = (s, re) => (s.match(re) || []).length;
const NOON = Date.parse('2027-05-03T03:00:00Z'); // 12:00 KST
const NEW = ['create_start', 'create_complete', 'rolling_paper_submit', 'post_sign_create_click', 'video_generate_complete', 'video_save_or_share', 'upgrade_fake_door_view', 'upgrade_fake_door_click', 'upgrade_waitlist_submit'];

// ---- the browser side, on stand-ins: sessionStorage, localStorage (a guest token, so nothing is held), fetch -------------------------
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear() }; };
globalThis.window = globalThis.window || {};
globalThis.sessionStorage = store();
globalThis.localStorage = store();
globalThis.location = { search: '?utm_source=Insta%20Story!&focus=STREET_3', host: 'studio.wishboard.workers.dev', origin: 'https://studio.wishboard.workers.dev' };
globalThis.document = { referrer: 'https://l.instagram.com/?u=x', addEventListener() {} };
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (iPhone) Instagram 300.0' }, configurable: true });
localStorage.setItem('masil_gt', JSON.stringify({ token: 'g1.guest.tok', sub: 'g-x', exp: Math.floor(Date.now() / 1000) + 3600 }));
const sent = [];
globalThis.fetch = async (url, init) => { sent.push({ url, auth: init?.headers?.authorization || '', body: JSON.parse(init.body) }); return new Response('{}'); };
const F = await import('../funnel.js');
const { landingProps } = await import('../analytics.js');
const last = () => sent[sent.length - 1]?.body;
const fakeForm = () => { const ls = new Map(); return { addEventListener: (k, f) => ls.set(k, f), removeEventListener: (k) => ls.delete(k), fire: (k) => ls.get(k)?.(), size: () => ls.size }; };

describe('the names', () => {
  it('are on the one list the Worker and analytics.js read, in the GA name shape', () => {
    for (const n of NEW) { assert.ok(EVENT_NAMES.includes(n), n); assert.match(n, /^[a-z][a-z0-9_]{0,39}$/); }
    for (const [n] of FUNNEL) assert.ok(EVENT_NAMES.includes(n), n);
    assert.deepEqual(FUNNEL.map((x) => x[0]), ['page_landing', 'create_start', 'create_complete', 'share_link', 'rolling_paper_submit', 'post_sign_create_click', 'video_generate_complete', 'video_save_or_share', 'upgrade_fake_door_view', 'upgrade_fake_door_click', 'upgrade_waitlist_submit']);
    assert.equal(new Set(EVENT_NAMES).size, EVENT_NAMES.length);
    for (const [, , a, b] of FUNNEL_RATIOS) { assert.ok(FUNNEL.some((x) => x[0] === a), a); assert.ok(FUNNEL.some((x) => x[0] === b), b); }
    for (const n of Object.keys(EV_SPLIT)) assert.ok(EVENT_NAMES.includes(n), n);
  });
  it('no new route and no table: the existing /rt/event pipe, its rate limit, test-traffic skip and budget-hard drop', () => {
    const w = read('worker.js');
    assert.doesNotMatch(w, /\/api\/events|funnel_events/);
    assert.doesNotMatch(read('schema.sql'), /funnel_events/);
    assert.match(w, /if \(!EVENT_NAMES\.includes\(name\)\) return J\(\{ err: 'event' \}, 400\);\n\s*if \(!\(await rateOk\(env\.EVENT_RL, req\)\)\) return J\(\{ err: 'rate' \}, 429\);\n\s*if \(testTraffic\(req\)\) return J\(\{ ok: true, kept: false \}\);[^\n]*\n\s*if \(await budgetHard\(env\)\) return J\(\{ ok: true, kept: false \}\);/);
  });
});

describe('properties and their bounds', () => {
  it('landing: src is one kind of a fixed set, inapp one app, utm a short slug; never the address or the referrer', () => {
    const ua = { kakao: 'Mozilla/5.0 (Linux; Android 14) KAKAOTALK 10.8.1', ig: 'Mozilla/5.0 (iPhone) Instagram 300.0', naver: 'Mozilla/5.0 NAVER(inapp; search; 2000; 12.1.0)', x: 'Mozilla/5.0 TwitterAndroid', th: 'Mozilla/5.0 Barcelona 289.0 Instagram', fb: 'Mozilla/5.0 [FBAN/FBIOS;FBAV/450.0]', chrome: 'Mozilla/5.0 (Windows NT 10.0) Chrome/130' };
    assert.deepEqual(landingFacts('', '', ua.kakao), { src: 'direct', inapp: 'kakao' });
    assert.deepEqual(landingFacts('?utm_source=Insta%20Story!&wish=abc', 'https://x.com/', ua.ig), { src: 'utm', inapp: 'instagram', utm: 'insta_story' });
    assert.deepEqual(landingFacts('?inv=AB12CD', '', ua.chrome), { src: 'inv', inapp: 'none' });
    assert.equal(landingFacts('?focus=STREET_3', '').src, 'board');
    assert.equal(landingFacts('?gb=abcd1234', '').src, 'gift');
    assert.equal(landingFacts('?tribe=abcd1234', '').src, 'team');
    assert.equal(landingFacts('', 'https://l.instagram.com/?u=secret').src, 'instagram');
    assert.equal(landingFacts('', 'https://m.search.naver.com/x').src, 'naver');
    assert.equal(landingFacts('', 'https://t.co/abc').src, 'x');
    assert.equal(landingFacts('', 'https://www.google.co.kr/').src, 'google');
    assert.equal(landingFacts('', 'https://studio.wishboard.workers.dev/g/abcd1234', '', 'studio.wishboard.workers.dev').src, 'self');
    assert.equal(landingFacts('', 'https://blog.example.org/post?id=7').src, 'web');
    assert.equal(landingFacts('', 'not a url').src, 'direct');
    assert.equal(inAppKind(ua.naver), 'naver'); assert.equal(inAppKind(ua.x), 'x'); assert.equal(inAppKind(ua.th), 'threads'); assert.equal(inAppKind(ua.fb), 'facebook');
    assert.equal(inAppKind('Mozilla/5.0 DaumApps/7'), 'daum'); assert.equal(inAppKind(ua.chrome), 'none');
    // every browser the page's own in-app checks know is named (not 'none')
    for (const u of [...Object.values(ua), 'Line/13.1', 'FB_IAB/FB4A', 'Threads 1', 'everytimeApp 1', 'DaumApps 1']) if (isInAppWebView(u) || inAppBrowser(u)) assert.notEqual(inAppKind(u), 'none', u);
    const long = utmSlug('A'.repeat(100) + '<script>'); assert.ok(long.length <= 24 && /^[a-z0-9_.-]*$/.test(long));
    for (const q of ['', '?inv=1', '?wish=1', '?focus=1', '?gb=1', '?team=1', '?ref=1', '?utm_source=k']) for (const r of ['', 'https://kakao.com/', 'https://a.b/', 'https://youtu.be/x', 'https://duckduckgo.com/']) {
      const f = landingFacts(q, r, ua.kakao); assert.ok(LAND_SRC.includes(f.src), q + r); assert.ok(Object.keys(f).length <= 3);
      for (const v of Object.values(f)) assert.ok(String(v).length <= 24 && !String(v).includes('/'), v);
    }
  });
  it('analytics.js landingProps reads the address as it was when the module first ran', () => {
    assert.deepEqual(landingProps(), { src: 'utm', inapp: 'instagram', utm: 'insta_story' });
  });
  it('the rolling paper: n from the answer; tier_upgraded only once the answer carries it (growth module 1)', () => {
    assert.deepEqual(paperProps({ ok: true, n: 4, id: 'x' }), { n: 4 });
    assert.deepEqual(paperProps({ ok: true, n: 5, tier_upgraded: true }), { n: 5, tier_upgraded: 1 });
    assert.deepEqual(paperProps({ ok: true, n: 5, tier_upgraded: false }), { n: 5, tier_upgraded: 0 });
    assert.deepEqual(paperProps({ ok: true }), {});
    assert.deepEqual(paperProps(null), {});
    assert.equal(keptHow('shared'), 'share'); assert.equal(keptHow('saved'), 'download'); assert.equal(keptHow('cancel'), '');
  });
  it('splitAdd: only the listed properties, a cap of values a day, nothing from the prototype', () => {
    const s = {};
    splitAdd(s, 'page_landing', JSON.stringify({ src: 'kakao', inapp: 'kakao', nick: 'never' }));
    splitAdd(s, 'page_landing', { src: 'kakao' });
    splitAdd(s, 'enter_square', { src: 'x' }); splitAdd(s, 'constructor', { src: 'x' }); splitAdd(s, 'page_landing', 'not json');
    assert.deepEqual(s, { 'page_landing.src': { kakao: 2 }, 'page_landing.inapp': { kakao: 1 } });
    splitAdd(s, 'page_landing', { src: '__proto__' }); splitAdd(s, 'page_landing', { src: { a: 1 } });
    assert.equal(Object.getPrototypeOf(s['page_landing.src']), Object.prototype);
    assert.equal(s['page_landing.src'][SPLIT_OTHER], 1);
    for (let i = 0; i < 40; i++) splitAdd(s, 'page_landing', { utm: 'u' + i });
    assert.equal(Object.keys(s['page_landing.utm']).length, SPLIT_MAX + 1);
    assert.equal(s['page_landing.utm'][SPLIT_OTHER], 40 - SPLIT_MAX);
  });
});

describe('the gift pages send each step once, where it happens (funnel.js)', () => {
  it('rides /rt/event with this tab\'s session id and the stored token; never asks for a guest', () => {
    const n = sent.length; F.videoMade('film');
    assert.equal(sent.length, n + 1);
    assert.equal(sent[n].url, '/rt/event'); assert.equal(sent[n].auth, 'Bearer g1.guest.tok');
    assert.deepEqual(last(), { name: 'video_generate_complete', sid: last().sid, p: { kind: 'film' } });
    assert.match(last().sid, /^[\w-]{8,40}$/);
    assert.doesNotMatch(read('funnel.js'), /\/rt\/guest|token\(true\)|mint/);
  });
  it('create_start: the first touch of the maker, once per page load, whatever is touched after or built again', () => {
    const a = fakeForm(), b = fakeForm(), n = sent.length;
    F.makerTouch(a, { me: true, re: false, ref: true });
    assert.equal(sent.length, n, 'shown is not a start');
    a.fire('pointerdown'); a.fire('input'); a.fire('keydown');
    assert.equal(sent.length, n + 1); assert.deepEqual(last().p, { me: 1, re: 0, ref: 1 }); assert.equal(last().name, 'create_start');
    assert.equal(a.size(), 0, 'its listeners go');
    F.makerTouch(b, {}); b.fire('pointerdown');
    assert.equal(sent.length, n + 1);
  });
  it('create_complete: occ (a key only), me, re, ref', () => {
    F.madeBoard({ occ: 'bday', me: false, re: true, ref: true });
    assert.deepEqual(last(), { name: 'create_complete', sid: last().sid, p: { occ: 'bday', me: 0, re: 1, ref: 1 } });
    F.madeBoard({ occ: '<b>민지</b>' }); assert.equal(last().p.occ, 'other');
  });
  it('share_link: where owner | recipient | paper | cer, via native | copy; paper once this tab left a line there', () => {
    F.linkShared('abcd1234', 'owner', 'native'); assert.deepEqual(last(), { name: 'share_link', sid: last().sid, p: { kind: 'gift', where: 'owner', via: 'native' } });
    F.linkShared('abcd1234', 'recipient', 'copy'); assert.equal(last().p.where, 'recipient');
    const n = sent.length; F.makeAfterSign('abcd1234', 'bar'); assert.equal(sent.length, n, 'no line left yet: not a post-sign click');
    F.paperSent('abcd1234', { ok: true, n: 3 }); assert.deepEqual(last(), { name: 'rolling_paper_submit', sid: last().sid, p: { n: 3 } });
    F.linkShared('abcd1234', 'recipient', 'native'); assert.equal(last().p.where, 'paper');
    F.linkShared('zzzz9999', 'recipient', 'native'); assert.equal(last().p.where, 'recipient', 'another board');
    F.linkShared('abcd1234', 'cer', 'copy'); assert.equal(last().p.where, 'cer');
    const m = sent.length; F.linkShared('abcd1234', 'elsewhere', 'copy'); F.linkShared('abcd1234', 'owner', 'kakao'); assert.equal(sent.length, m);
  });
  it('post_sign_create_click: a make-one press on a board this tab left a line on, every press', () => {
    F.makeAfterSign('abcd1234', 'bar'); assert.deepEqual(last(), { name: 'post_sign_create_click', sid: last().sid, p: { where: 'bar' } });
    F.makeAfterSign('abcd1234', 'card'); assert.equal(last().p.where, 'card');
    const n = sent.length; F.makeAfterSign('abcd1234', 'nowhere'); F.makeAfterSign('zzzz9999', 'bar'); assert.equal(sent.length, n);
    for (let i = 0; i < 30; i++) F.paperSent('b' + String(i).padStart(7, '0'), { n: 1 });
    assert.equal(JSON.parse(sessionStorage.getItem('kts_fpaper')).length, 20, 'the newest 20 boards only');
  });
  it('video: made (film | plaza | real) and kept (share | download | longpress); a cancelled save sends nothing', () => {
    F.videoKept('shared', 'film'); assert.deepEqual(last().p, { how: 'share', kind: 'film' });
    F.videoKept('saved', 'plaza'); assert.deepEqual(last().p, { how: 'download', kind: 'plaza' });
    F.videoKept('longpress', 'plaza'); assert.deepEqual(last().p, { how: 'longpress', kind: 'plaza' });
    const n = sent.length; F.videoKept('cancel', 'film'); F.videoKept('share', 'tv'); F.videoMade('gif'); assert.equal(sent.length, n);
  });
  it('the call sites: one line each in giftpage.js and gift.js, next to the beacon of the same moment', () => {
    const gp = read('giftpage.js'), g = read('gift.js'), build = /\?v=(\d{12})/.exec(gp)[1];
    assert.ok(gp.includes("import { makerTouch, madeBoard, paperSent, makeAfterSign, linkShared, videoMade, videoKept } from './funnel.js?v=" + build + "';"));
    assert.ok(g.includes("import { videoMade, videoKept } from './funnel.js?v=" + build + "';"));
    assert.equal(count(gp, /makerTouch\(form, \{ me: ME, re: !!re, ref: !!\(re \|\| keptRef\(ls\.get\('kts_gref'\), Date\.now\(\)\)\) \}\);/g), 1);
    assert.match(gp, /\n    addMine\(r\.id\);\n    madeBoard\(\{ occ: f\.occ, me: ME, re: !!re, ref: !!ref \}\);/);
    assert.match(gp, /if \(!r\.ok\) \{ say\(msg, r\.error \|\| '남기지 못했어요\.'\); return; \}\n    paperSent\(g\.id, r\);/);
    assert.equal(count(gp, /madeBoard\(/g), 1); assert.equal(count(gp, /paperSent\(/g), 1);
    // share: the owner's and the visitor's 공유하기 (sendLink, share sheet then clipboard), the owner's 링크 복사, the 점등식 invitation
    assert.equal(count(gp, /linkShared\(id, ev === 'share' \? 'owner' : 'recipient', '(native|copy)'\)/g), 2);
    assert.equal(count(gp, /linkShared\(g\.id, 'owner', 'copy'\)/g), 1);
    assert.equal(count(gp, /linkShared\(g\.id, 'cer', '(native|copy)'\)/g), 2);
    assert.equal(count(gp, /linkShared\(/g), 5);
    assert.deepEqual([...gp.matchAll(/makeAfterSign\(g\.id, '(\w+)'\)/g)].map((m) => m[1]).sort(), ['bar', 'card', 'me', 'paper', 'reply']); // paper: the sheet after a line (협동 승격, 2026-11-29)
    // video: the drawn film recorded, the 실사 one made; kept from the stored file, the recorded film, the 실사 save and share, a long press
    assert.deepEqual([...gp.matchAll(/videoMade\('(\w+)'\)/g)].map((m) => m[1]).sort(), ['film', 'film', 'real']);
    // 2026-11-29 (module 2): the share sheet gets the film's words; in an app's own browser the recorded film goes on the page instead
    // (keepHint: its <video>'s first long press is how=longpress, kind film)
    assert.match(gp, /videoMade\('film'\);\n    if \(inApp\) \{ keepHint\(st, blob\); say\(note, IN_APP_SAVE, true\); return; \}[^\n]*\n    const how = await saveBlob\(blob, fileName\(g, blob\), filmWords\(g, ed\)\); videoKept\(how, 'film'\);/);
    assert.match(gp, /const b = await r\.blob\(\); const how = await saveBlob\(b, fileName\(g, b\), filmWords\(g\)\); videoKept\(how, 'plaza'\);/);
    assert.match(gp, /v\.addEventListener\('contextmenu', \(\) => videoKept\('longpress', 'film'\), \{ once: true \}\);/);
    assert.match(gp, /beacon\(g\.id, 'real_made'\); videoMade\('real'\);/);
    assert.match(gp, /beacon\(g\.id, 'real_save'\); videoKept\('download', 'real'\);/);
    assert.match(gp, /beacon\(g\.id, 'real_share'\); videoKept\('share', 'real'\);/);
    assert.match(gp, /v\.addEventListener\('contextmenu', \(\) => videoKept\('longpress', 'plaza'\), \{ once: true \}\);/);
    assert.equal(count(gp, /videoKept\(/g), 7); // 2026-11-30: the take recorded on arrival saves too
    assert.match(g, /function done\(g, blob, d\) \{\n    videoMade\('plaza'\);/);
    assert.match(g, /const how = await saveBlob\(blob, fileName\(g, blob\), filmWords\(g\)\); videoKept\(how, 'plaza'\);/);
    // page_landing: still once per load on `/`, now with where it came from
    const ui = read('ui.js');
    assert.equal(count(ui, /trackEvent\('page_landing'/g), 1);
    assert.match(ui, /window\.__ktsLand = 1;\n\s*trackEvent\('page_landing', landingProps\(\)\);/);
    // the fake door (2026-11-29, test/fake-door.test.mjs): its three names only in funnel.js, called once each from giftpage.js doorCard / doorSheet
    for (const f of ['giftpage.js', 'gift.js', 'ui.js', 'main.js', 'landing.js']) assert.doesNotMatch(read(f), /upgrade_fake_door_view|upgrade_fake_door_click|upgrade_waitlist_submit/, f);
    assert.deepEqual([...gp.matchAll(/\b(doorSeen|doorClick|doorWaited)\(where, g\.ct\)/g)].map((m) => m[1]), ['doorClick', 'doorSeen', 'doorSeen', 'doorWaited']);
  });
  it('no contact data: no property carries an email, an Instagram id or anything written', () => {
    const f = read('funnel.js');
    assert.doesNotMatch(f, /email|insta(gram)?_?id|nick|txt|\.to\b|\.msg\b/i);
  });
});

describe('the Meter counts and splits them per KST day; the operator screen reads the ratios', () => {
  it('a day of the funnel through /rt/event, read back by /rt/admin/stats', async () => {
    await withClock(NOON, async (clock) => {
      const env = makeEnv(), h = harness(env), g = await h.guest();
      for (const [name, p] of [
        ['page_landing', { src: 'kakao', inapp: 'kakao' }], ['page_landing', { src: 'direct', inapp: 'none' }], ['page_landing', { src: 'utm', inapp: 'instagram', utm: 'story' }], ['page_landing', { src: 'direct', inapp: 'none' }],
        ['create_start', { me: 0, re: 0, ref: 0 }], ['create_complete', { occ: 'bday', me: 0, re: 0, ref: 0 }], ['create_complete', { occ: 'me', me: 1, re: 0, ref: 0 }],
        ['share_link', { kind: 'gift', where: 'owner', via: 'native' }], ['rolling_paper_submit', { n: 1 }], ['rolling_paper_submit', { n: 2 }], ['rolling_paper_submit', { n: 3 }],
        ['post_sign_create_click', { where: 'bar' }], ['video_generate_complete', { kind: 'film' }], ['video_generate_complete', { kind: 'real' }], ['video_save_or_share', { how: 'share', kind: 'film' }],
      ]) assert.equal((await h.ev(name, 'sid-funnel-1', g, p)).status, 200, name);
      // the Worker's own bounds on what a page sends (evProps): 6 short keys at most, strings cut to 40
      await h.ev('page_landing', 'sid-funnel-2', null, { src: 'x'.repeat(100), inapp: 'none', a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 });
      assert.equal((await h.ev('funnel_whatever', 'sid-funnel-1', g, {})).status, 400);
      const st = await h.stats('?days=3'), today = st.days[0];
      assert.equal(today.events.page_landing, 5); assert.equal(today.events.create_complete, 2); assert.equal(today.events.upgrade_fake_door_click, undefined);
      assert.deepEqual(today.split['page_landing.inapp'], { kakao: 1, none: 3, instagram: 1 });
      assert.deepEqual(today.split['page_landing.utm'], { story: 1 });
      assert.equal(today.split['page_landing.src']['x'.repeat(40)], 1);
      assert.deepEqual(today.split['create_complete.occ'], { bday: 1, me: 1 });
      assert.deepEqual(today.split['share_link.where'], { owner: 1 });
      assert.deepEqual(today.split['video_save_or_share.how'], { share: 1 });
      const f = funnelDay(today);
      assert.equal(f.known, true);
      assert.deepEqual(f.counts, { page_landing: 5, create_start: 1, create_complete: 2, share_link: 1, rolling_paper_submit: 3, post_sign_create_click: 1, video_generate_complete: 2, video_save_or_share: 1, upgrade_fake_door_view: 0, upgrade_fake_door_click: 0, upgrade_waitlist_submit: 0 });
      assert.deepEqual(f.ratios, { made_per_land: 40, paper_per_made: 150, make_per_paper: 33.3, kept_per_video: 50, door_per_view: null, door_per_made: 0, wait_per_door: null });
      // the next day's first event folds it into `daily` with its split, so the history keeps it after the raw rows go
      clock.add(DAY);
      await h.ev('page_landing', 'sid-funnel-3', null, { src: 'direct', inapp: 'none' });
      const next = await h.stats('?days=3');
      assert.equal(next.days.length, 2);
      assert.deepEqual(next.days[1].split, today.split);
      assert.deepEqual(funnelDay(next.days[1]), f);
      assert.equal(env.calls.filter((c) => c === 'ev.evAdd').length, 17, 'one Meter call per kept event (15 + the bounds check + the next day); the refused name made none');
    });
  });
  it('funnelDay: a day summed before this count began is unknown, not zero; a ratio is never capped', () => {
    const old = funnelDay({ day: '2026-11-20', events: { page_landing: 10, share_link: 2 } });
    assert.equal(old.known, false);
    assert.equal(old.counts.page_landing, 10); assert.equal(old.counts.share_link, 2); assert.equal(old.counts.create_complete, null);
    for (const v of Object.values(old.ratios)) assert.equal(v, null);
    const d = funnelDay({ day: '2026-11-30', events: { page_landing: 3, create_complete: 7, upgrade_fake_door_click: 1 }, split: {} });
    assert.equal(d.ratios.made_per_land, 233.3);
    assert.equal(d.ratios.paper_per_made, 0);
    assert.equal(d.ratios.wait_per_door, 0);
    assert.equal(d.ratios.kept_per_video, null);
    assert.deepEqual(funnelDay(null).counts.page_landing, 0);
    assert.deepEqual(funnelDay({ events: { page_landing: -3, create_start: 'x' }, split: {} }).counts.create_start, 0);
  });
  it('the 📊 퍼널 tab: the operator screen only (admin-ops.js behind admGate), the stats route it already had, no key in the page', () => {
    const ops = read('admin-ops.js');
    assert.match(ops, /\['funnel', '퍼널'\]/);
    assert.match(ops, /import \{ FUNNEL, FUNNEL_RATIOS, funnelDay \} from '\.\/plaza-account\.js';/);
    assert.match(ops, /await api\('\/rt\/admin\/stats\?days=14'\)/);
    assert.match(ops, /tab === 'funnel' \? loadFunnel\(\)/);
    assert.doesNotMatch(ops, /ADMIN_KEY|x-admin-key/);
    assert.match(read('wrangler.jsonc'), /"\/admin\*"/);
    // nothing public names the operator files
    for (const f of ['funnel.js', 'plaza-account.js', 'analytics.js']) assert.doesNotMatch(read(f), /admin-ops|\/rt\/admin\/stats/, f);
  });
  it('the privacy policy names what the landing adds (the way in, the app browser), and keeps no contact data', () => {
    const legal = read('legal.js');
    assert.match(legal, /서비스 이용 기록에는 쓴 기능의 이름, 그 탭에만 쓰는 임의 번호, 들어온 경로의 종류\(카카오톡·인스타그램 같은 사이트나 링크에 붙은 utm 표시\)와 앱 안 브라우저의 종류가 들어가며, 운영 서버에 14일 동안 두고 그 뒤에는 날짜별 합계만 남깁니다\./);
    assert.match(read('worker.js'), /EV_KEEP = 14/);
  });
});
