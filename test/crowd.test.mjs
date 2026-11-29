// 협동 승격 (co-op escalation, 2026-11-29, the owner: "추천대로 구현진행"): the pure rules (crowdrules.js, towerrules.js towerFirst, giftrules.js
// crowdOf) and the Worker half: the participants of a board (its maker and the distinct networks that left a 롤링페이퍼 line, giftsrv.js
// pnOf) in every gift view, ct in /rt/world's gift list, the paper answer's pn / ct / tier_upgraded / tw, the main tower minute booked by
// itself at the 10th participant (and only the gold badge when no minute is free), the friends path counting the same number, and old
// boards read the same way. The real Worker, Meter and Room on in-memory SQLite (test/reinforce-harness.mjs); the network is faked.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { worker, makeEnv } from './reinforce-harness.mjs';
import { CROWD, crowdTier, crowdProgress, crowdUp, crowdLine } from '../crowdrules.js';
import { TOWER, towerFirst, towerMinutes, towerFault } from '../towerrules.js';
import { giftView, publicView, crowdOf, kstDay, addDays } from '../giftrules.js';

const KST = (s) => Date.parse(s + '+09:00');
const KMIN = (day, hm) => Date.parse(day + 'T' + hm + ':00+09:00');
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });

describe('the rules', () => {
  it('a board starts at 1 of 3 (the maker), tier 2 at 3, tier 3 at 10; the 레벨업 is the crossing', () => {
    assert.deepEqual([0, 1, 2, 3, 9, 10, 40].map(crowdTier), [1, 1, 1, 2, 2, 3, 3]);
    assert.deepEqual(crowdProgress(1), { n: 1, tier: 1, goal: 3, left: 2, pct: 33 });
    assert.deepEqual(crowdProgress(0), crowdProgress(1), 'never 0/3');
    assert.deepEqual(crowdProgress(4), { n: 4, tier: 2, goal: 10, left: 6, pct: 40 });
    assert.equal(crowdProgress(12).pct, 100);
    assert.deepEqual([crowdUp(1, 2), crowdUp(2, 3), crowdUp(9, 10), crowdUp(3, 3), crowdUp(2, 10)], [0, 2, 3, 0, 3]);
    assert.equal(crowdLine(1), '친구 2명만 더 참여하면 불꽃놀이 연출과 친구 이름 합본 15초 영상이 열려요!');
    assert.equal(TOWER.friends, CROWD.t3, 'the main tower\'s friends path and tier 3 are one number');
  });
  it('the view carries pn and ct (1 for a row read without pn), before the reveal too, and never the lines', () => {
    const g = { id: 'abcd1234', to: '민지', from: '지수', occ: 'bday', msg: '축하해', day: '2027-01-05', a: KST('2027-01-05T18:00:00'), b: KST('2027-01-06T18:00:00'), lk: 1, paper: [{ id: 'aaaaaa', nick: 'x', txt: 'y' }] };
    assert.deepEqual(crowdOf({}), { pn: 1, ct: 1 });
    assert.deepEqual(crowdOf({ pn: '4' }), { pn: 4, ct: 2 });
    const before = publicView(giftView({ ...g, pn: 10 }, KST('2027-01-01T12:00:00')), KST('2027-01-01T12:00:00'));
    assert.deepEqual([before.pn, before.ct, before.msg, before.paper], [10, 3, '', null], 'the count at once; the lines and the line stay hidden');
    assert.deepEqual([giftView(g, KST('2027-01-01T12:00:00')).pn, giftView(g, KST('2027-01-01T12:00:00')).ct], [1, 1], 'an old cached row');
  });
  it('towerFirst: the first minute that may be picked, after the reveal, on a day with a place and no minute of this maker', () => {
    const day = '2027-01-05', g = { a: KMIN(day, '12:00'), b: KMIN(day, '18:00') }, now = KMIN(day, '12:00');
    assert.equal(towerFirst(g, now), KMIN(day, '12:05'), 'five minutes ahead, never on the hour');
    assert.equal(towerFirst(g, now, [KMIN(day, '12:05'), KMIN(day, '12:06')]), KMIN(day, '12:07'), 'taken ones skipped');
    assert.equal(towerFirst(g, now, [], {}, KMIN(day, '15:00')), KMIN(day, '15:01'), 'not before the reveal (15:00 is on the hour)');
    assert.equal(towerFirst(g, now, [], { [day]: { left: 0, mine: false } }), 0, 'the day is sold out');
    assert.equal(towerFirst(g, now, [], { [day]: { left: 3, mine: true } }), 0, 'this maker has that day\'s minute');
    const two = { a: KMIN(day, '23:50'), b: KMIN(addDays(day, 1), '23:50') };
    assert.equal(towerFirst(two, KMIN(day, '23:50'), [], { [day]: { left: 0, mine: false }, [addDays(day, 1)]: { left: 1, mine: false } }), KMIN(addDays(day, 1), '00:01'), 'the next day of a 24-hour window');
    assert.equal(towerFirst(g, KMIN(day, '17:56')), 0, 'too late in the window');
    const m = towerFirst(g, now);
    assert.equal(towerMinutes(g, now).find((x) => x.m === m).why, '');
    assert.equal(towerFault({ g: { ...g, uid: 'u', day, st: 'live' }, uid: 'u', how: 'friends', m, now, friends: CROWD.t3 }), '', 'a minute the friends path takes');
    assert.equal(towerFault({ g: { ...g, uid: 'u', day, st: 'live' }, uid: 'u', how: 'friends', m, now, friends: CROWD.t3 - 1 }), 'friends');
  });
});

// ---- the Worker -----------------------------------------------------------------------------------------------------------------
let clockBase = Date.parse('2031-03-03T03:00:00Z'); // 12:00 KST
function setup() {
  clockBase += 30 * 864e5; let t = clockBase; const orig = Date.now; Date.now = () => t;
  const prevFetch = globalThis.fetch, prevCaches = globalThis.caches, state = { rpc: [], pushes: [] };
  globalThis.fetch = async (url, opt = {}) => { // nothing leaves the machine: Supabase, push and Turnstile are answered here
    const u = String(url);
    if (u.includes('/rest/v1/rpc/')) { state.rpc.push(u.split('/rpc/')[1]); return json({ ok: true, coins: 1 }); }
    if (u.includes('/rest/v1/')) return json([]);
    if (u.includes('/.well-known/jwks.json')) return json({ keys: [] });
    if (u.startsWith('https://fcm.googleapis.com/')) { state.pushes.push(u); return new Response('', { status: 201 }); }
    return new Response('missing', { status: 404 });
  };
  globalThis.caches = { default: { async match() {}, async put() {}, async delete() { return true; } } };
  return { clock: { add: (ms) => { t += ms; } }, state, done: () => { globalThis.fetch = prevFetch; globalThis.caches = prevCaches; Date.now = orig; } };
}
function harness(env) {
  const waits = [], ctx = { waitUntil(p) { waits.push(Promise.resolve(p)); } };
  const call = async (p, opt = {}) => { const res = await worker.fetch(new Request('https://sq.example' + p, opt), env, ctx); while (waits.length) await Promise.all(waits.splice(0)); return res; };
  const post = (p, body, token, ip = '1.1.1.1') => call(p, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
  const get = (p, token) => call(p, { headers: { 'cf-connecting-ip': '1.1.1.1', ...(token ? { authorization: 'Bearer ' + token } : {}) } });
  const guest = async (ip) => { const t = (await (await post('/rt/guest', {}, null, ip)).json()).token; return { token: t, ip, id: 'guest:' + JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).s }; };
  return { call, post, get, guest };
}
const NET = (i) => '10.9.' + Math.floor(i / 250) + '.' + (1 + (i % 250));
const today = () => kstDay(Date.now());
const FORM = (o = {}) => ({ to: '민지', from: '친구들', occ: 'bday', msg: '생일 축하해!', day: today(), at: 'now', ...o });
const db = (env) => env.meter('gift').sql.db;
const line = (H, id, W, txt = '축하해!') => H.post('/rt/gift/' + id + '/paper', { nick: '친구', txt }, W.token, W.ip);
// n lines through the route, each from a new guest on a new network (base keeps two boards apart). -> the last answer.
async function writers(H, id, n, base = 0) { let last = null; for (let i = 0; i < n; i++) { const W = await H.guest(NET(base + i)); last = await (await line(H, id, W)).json(); assert.equal(last.ok, true, JSON.stringify(last)); } return last; }

describe('participants on the Worker', { concurrency: false }, () => {
  it('a new board is 1 (the maker); every view has pn and ct; a line from another network adds one, the same network once, the maker never', async () => {
    const { done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1');
      const made = await (await H.post('/rt/gift', FORM(), A.token, '1.1.1.1')).json();
      assert.deepEqual([made.gift.pn, made.gift.ct], [1, 1], 'the make answer');
      const pub = (await (await H.get('/rt/gift/' + made.id)).json()).gift; assert.deepEqual([pub.pn, pub.ct], [1, 1], 'the public read');
      const own = (await (await H.get('/rt/gift/' + made.id, A.token)).json()); assert.deepEqual([own.gift.pn, own.gift.ct, own.own], [1, 1, true], 'the owner read');
      const B = await H.guest('2.2.2.2'), B2 = await H.guest('2.2.2.2');
      let r = await (await line(H, made.id, B)).json();
      assert.deepEqual(r, { ok: true, n: 1, id: r.id, pn: 2, ct: 1, tier_upgraded: 0 }, 'the answer\'s fields (no tw without a minute)');
      r = await (await line(H, made.id, B, '한 번 더')).json(); assert.deepEqual([r.n, r.pn, r.tier_upgraded], [2, 2, 0], 'the same writer again');
      r = await (await line(H, made.id, B2, '같은 와이파이')).json(); assert.deepEqual([r.n, r.pn], [3, 2], 'another person on the same network: once');
      r = await (await H.post('/rt/gift/' + made.id + '/paper', { nick: '나', txt: '내가 씀' }, A.token, '7.7.7.7').then((x) => x.json())); assert.deepEqual([r.n, r.pn], [4, 2], 'the maker from another network: still the maker\'s 1');
      const M2 = await H.guest('1.1.1.1'); r = await (await line(H, made.id, M2, '집에서')).json(); assert.deepEqual([r.n, r.pn], [5, 2], 'someone on the maker\'s own network counts as the maker');
      const C = await H.guest('3.3.3.3'); r = await (await line(H, made.id, C)).json();
      assert.deepEqual([r.pn, r.ct, r.tier_upgraded], [3, 2, 1], 'the third participant: tier 2, the 레벨업');
      const D = await H.guest('4.4.4.4'); r = await (await line(H, made.id, D)).json(); assert.deepEqual([r.pn, r.ct, r.tier_upgraded], [4, 2, 0]);
      const g = (await (await H.get('/rt/gift/' + made.id, A.token)).json()).gift; assert.deepEqual([g.pn, g.ct], [4, 2], 'the read follows the line');
      assert.equal(db(env).prepare("select n from gd where d = ? and k = 'crowd2'").get(today()).n, 1, 'the boards that reached tier 2 today');
    } finally { done(); }
  });
  it('before the reveal the count shows at once and the lines stay hidden', async () => {
    const { done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1');
      const made = await (await H.post('/rt/gift', FORM({ day: addDays(today(), 3), at: 18 }), A.token, '1.1.1.1')).json();
      await writers(H, made.id, 2, 10);
      const g = (await (await H.get('/rt/gift/' + made.id)).json()).gift;
      assert.deepEqual([g.pn, g.ct, g.hide, g.msg, g.paper], [3, 2, 1, '', null]);
      const page = await (await H.get('/g/' + made.id)).text();
      assert.match(page, /"pn":3,"ct":2/, 'the page data has them too');
      assert.equal(page.includes('축하해!'), false, 'no line in the page');
    } finally { done(); }
  });
  it('an old board reads from its stored lines; a hidden line leaves the count', async () => {
    const { clock, done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1');
      const made = await (await H.post('/rt/gift', FORM(), A.token, '1.1.1.1')).json();
      const ins = db(env).prepare('insert into gm(g, id, at, uid, nick, txt, ip, st) values(?, ?, ?, ?, ?, ?, ?, ?)');
      ins.run(made.id, 'old001', 1, 'guest:o1', 'a', 'b', 'aaaaaaaaaaaaaaa1', 'live'); ins.run(made.id, 'old002', 1, 'guest:o2', 'a', 'b', 'aaaaaaaaaaaaaaa1', 'live');
      ins.run(made.id, 'old003', 1, 'guest:o3', 'a', 'b', 'aaaaaaaaaaaaaaa2', 'live'); ins.run(made.id, 'old004', 1, 'guest:o4', 'a', 'b', 'aaaaaaaaaaaaaaa3', 'hidden');
      clock.add(21000); // past the isolate's 20 s copy of the board
      const g = (await (await H.get('/rt/gift/' + made.id, A.token)).json()).gift;
      assert.deepEqual([g.pn, g.ct], [3, 2], 'two networks with a live line and the maker');
    } finally { done(); }
  });
  it('/rt/world: each gift board carries ct (counted in the same DO call), nothing else new', async () => {
    const { clock, done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1'), Z = await H.guest('5.5.5.5');
      const a = await (await H.post('/rt/gift', FORM(), A.token, '1.1.1.1')).json(), z = await (await H.post('/rt/gift', FORM({ to: '수아' }), Z.token, '5.5.5.5')).json();
      await writers(H, a.id, 2, 40);
      clock.add(121000);
      const n0 = env.calls.length;
      const w = await (await H.get('/rt/world')).json();
      assert.deepEqual(env.calls.slice(n0).filter((c) => c.startsWith('gift.')), ['gift.giftWorldRead'], 'one gift call for the world, as before');
      const ct = Object.fromEntries(w.gifts.map((g) => [g.id, g.ct]));
      assert.deepEqual([ct[a.id], ct[z.id]], [2, 1]);
      assert.deepEqual(Object.keys(w.gifts.find((g) => g.id === a.id)).sort(), ['a', 'b', 'cs', 'ct', 'from', 'id', 'msg', 'n', 'occ', 'scr', 'th', 'to']);
    } finally { done(); }
  });
});

describe('tier 3: the main tower minute by itself', { concurrency: false }, () => {
  it('the line that makes the 10th participant books the first free minute (the friends path), answers tw, and the rooms hear of it', async () => {
    const { clock, done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1');
      const made = await (await H.post('/rt/gift', FORM(), A.token, '1.1.1.1')).json(); // today 12:00 to tomorrow 12:00, revealed now
      let r = await writers(H, made.id, 8, 100);
      assert.deepEqual([r.pn, r.ct, 'tw' in r], [9, 2, false]);
      const W = await H.guest(NET(200)); r = await (await line(H, made.id, W)).json();
      const m = KMIN(today(), '12:05');
      assert.deepEqual(r, { ok: true, n: 9, id: r.id, pn: 10, ct: 3, tier_upgraded: 1, tw: m }, 'five minutes ahead, the first that may be picked');
      assert.deepEqual(db(env).prepare('select m, how, uid, hold from gt where g = ?').all(made.id).map((x) => ({ ...x })), [{ m, how: 'friends', uid: A.id, hold: 0 }]);
      assert.deepEqual((await (await H.get('/rt/gift/' + made.id, A.token)).json()).mine.tw, { m, how: 'friends' }, 'the owner read has it');
      assert.equal((await (await H.get('/rt/gift/' + made.id)).json()).gift.tw, m, 'the public read has the minute (never how)');
      assert.ok(env.calls.some((c) => /^chapel:/.test(c)), 'the rooms were told (towerOn)');
      const d = db(env).prepare("select k, n from gd where d = ? and k in ('crowd3', 'crowd_tower', 'tower:friends')").all(today()).map((x) => [x.k, x.n]).sort();
      assert.deepEqual(d, [['crowd3', 1], ['crowd_tower', 1], ['tower:friends', 1]]);
      const X = await H.guest(NET(201)); r = await (await line(H, made.id, X)).json();
      assert.deepEqual([r.pn, r.ct, r.tier_upgraded, 'tw' in r], [11, 3, 0, false], 'one minute a board: the next line books nothing');
      clock.add(121000);
      const w = await (await H.get('/rt/world')).json();
      assert.deepEqual(w.tower.map((e) => [e.id, e.m]), [[made.id, m]], 'on the plaza\'s main tower list');
      assert.equal(w.gifts.find((g) => g.id === made.id).ct, 3);
    } finally { done(); }
  });
  it('no minute free (the day sold out): the gold badge only, counted; a later line books one once a place is free again', async () => {
    const { done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1'), d0 = today();
      const made = await (await H.post('/rt/gift', FORM({ day: addDays(d0, 1), at: 18 }), A.token, '1.1.1.1')).json(); // tomorrow 18:00 to the day after's 18:00
      const day1 = addDays(d0, 1), day2 = addDays(d0, 2), ins = db(env).prepare('insert into gt(m, day, g, how, uid, at, hold) values(?, ?, ?, ?, ?, ?, 0)');
      for (const day of [day1, day2]) for (let i = 0; i < TOWER.perDay; i++) ins.run(KMIN(day, '10:' + String(1 + i).padStart(2, '0')), day, 'z' + day.slice(-2) + String(i).padStart(5, '0'), 'friends', 'guest:x' + day + i, 1);
      let r = await writers(H, made.id, 9, 300);
      assert.deepEqual([r.pn, r.ct, r.tier_upgraded, 'tw' in r], [10, 3, 1, false], 'tier 3 and its badge, no minute');
      assert.equal(db(env).prepare('select count(*) n from gt where g = ?').get(made.id).n, 0);
      assert.equal(db(env).prepare("select n from gd where d = ? and k = 'crowd_tower_none'").get(today()).n, 1);
      const own = await (await H.get('/rt/gift/' + made.id, A.token)).json();
      assert.deepEqual([own.gift.ct, 'tw' in own.mine], [3, false], 'the owner page has ct 3 and no minute: it says only the badge');
      db(env).prepare('delete from gt where g = ?').run('z' + day2.slice(-2) + '00000'); // a place comes free on the second day
      const W = await H.guest(NET(399)); r = await (await line(H, made.id, W)).json();
      assert.equal(r.tw, KMIN(day2, '00:01'), 'the next line books the first free minute');
      assert.equal(r.tier_upgraded, 0);
    } finally { done(); }
  });
  it('a maker with that day\'s minute already (another board), or a points booking being held: nothing is booked over it', async () => {
    const { done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1');
      const made = await (await H.post('/rt/gift', FORM({ day: addDays(today(), 1), at: 18 }), A.token, '1.1.1.1')).json();
      const day1 = addDays(today(), 1), day2 = addDays(today(), 2);
      for (const day of [day1, day2]) db(env).prepare('insert into ga(uid, day, how, at, g) values(?, ?, ?, ?, ?)').run(A.id, day, 'points', 1, 'other001');
      const r = await writers(H, made.id, 9, 500);
      assert.deepEqual([r.ct, 'tw' in r], [3, false], 'one a day per maker holds');
      const held = await (await H.post('/rt/gift', FORM({ to: '둘째', day: addDays(today(), 1), at: 18 }), A.token, '1.1.1.1')).json();
      db(env).prepare('delete from ga where uid = ?').run(A.id);
      db(env).prepare('insert into gt(m, day, g, how, uid, at, hold) values(?, ?, ?, ?, ?, ?, ?)').run(KMIN(day1, '20:30'), day1, held.id, 'points', A.id, 1, Date.now() + 25000);
      const r2 = await writers(H, held.id, 9, 600);
      assert.deepEqual([r2.ct, 'tw' in r2], [3, false], 'the points hold is left to finish');
      assert.deepEqual(db(env).prepare('select how, hold > 0 h from gt where g = ?').all(held.id).map((x) => [x.how, x.h]), [['points', 1]]);
    } finally { done(); }
  });
  it('the friends path counts the participants: the owner\'s card says so, a board with 10 hearts and no lines is refused', async () => {
    const { done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1');
      const made = await (await H.post('/rt/gift', FORM({ day: addDays(today(), 1), at: 18 }), A.token, '1.1.1.1')).json();
      for (let i = 0; i < 10; i++) db(env).prepare('insert into gn(g, net, at) values(?, ?, ?)').run(made.id, 'h' + String(i).padStart(15, '0'), 1); // the old count: networks that reacted
      await writers(H, made.id, 2, 700);
      const t = await (await H.get('/rt/gift/' + made.id + '/tower', A.token)).json();
      assert.deepEqual([t.friends, t.need], [3, TOWER.friends]);
      const res = await H.post('/rt/gift/' + made.id + '/tower', { m: KMIN(addDays(today(), 1), '20:30'), how: 'friends' }, A.token, '1.1.1.1');
      assert.equal(res.status, 409); assert.equal((await res.json()).code, 'friends');
      assert.equal((await (await H.get('/rt/gift/' + made.id, A.token)).json()).mine.friends, 12, '"친구 N명이 응원했어요" still reads the reactions (the ten and the two writers)');
    } finally { done(); }
  });
  it('a minute booked the old way stays', async () => {
    const { done } = setup();
    try {
      const env = makeEnv(), H = harness(env), A = await H.guest('1.1.1.1');
      const made = await (await H.post('/rt/gift', FORM(), A.token, '1.1.1.1')).json(), m = KMIN(today(), '15:30');
      db(env).prepare('insert into gt(m, day, g, how, uid, at, hold) values(?, ?, ?, ?, ?, ?, 0)').run(m, today(), made.id, 'friends', A.id, 1);
      const r = await writers(H, made.id, 9, 800);
      assert.deepEqual([r.ct, 'tw' in r], [3, false]);
      assert.deepEqual(db(env).prepare('select m from gt where g = ?').all(made.id).map((x) => x.m), [m]);
    } finally { done(); }
  });
});
