// 2026-11-29 (the owner): a free 선물 전광판 hangs on its plaza screen 24 hours (FREE_EXPOSURE_HOURS), not 6, so a board sent at midnight
// is still up the next day while the friends come by. 오래 걸기 is three times that (3 days). A board made under 6 hours keeps the window it
// was booked with (gb.a, gb.b are stored), through a paid perk and its refund. The recipient page and its 롤링페이퍼 keep their 7 days.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  FREE_EXPOSURE_HOURS, PAID_EXPOSURE_HOURS, GIFT, GIFT_SCREENS, GIFT_ERR, TIERS, spanText, timesText, windowFor, windowText, hourText, giftFault,
  pickScreen, screenLoad, nextFree, keepUntil, giftPhase, paperTakes, kstDay, addDays, dayStart, longEnd, perksOf, giftShareText, publicView, revealAt,
} from '../giftrules.js';
import { giftDb, freeEndOf } from '../giftsrv.js';
import { towerDays, towerMinutes, towerBands, towerBandOf } from '../towerrules.js';
import { PAY_ERR } from '../payrules.js';

const H = 36e5;
const KST = (s) => Date.parse(s + '+09:00');
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
function sqliteStorage(db = new DatabaseSync(':memory:')) {
  return {
    db,
    exec(query, ...args) {
      const q = String(query).trim();
      if (!args.length && /^(create|alter)\b/i.test(q)) { db.exec(q); return { rowsWritten: 0, toArray() { return []; }, one() { return {}; }, [Symbol.iterator]() { return [][Symbol.iterator](); } }; }
      const stmt = db.prepare(q);
      if (/^select\b/i.test(q)) { const rows = stmt.all(...args); return { rowsWritten: 0, toArray: () => rows, one: () => { if (rows.length !== 1) throw new Error('expected one row for ' + q); return rows[0]; }, [Symbol.iterator]: () => rows[Symbol.iterator]() }; }
      const info = stmt.run(...args);
      return { rowsWritten: info.changes, toArray: () => [], one() { throw new Error('one on write'); }, [Symbol.iterator]() { return [][Symbol.iterator](); } };
    },
  };
}
const J = JSON.stringify({ to: '민지', from: '지수', occ: 'bday', msg: '생일 축하해!', th: 'party' });
const put = (q, id, a, b, { scr = GIFT_SCREENS[0], uid = 'user:a', at = a - 864e5 } = {}) =>
  q.db.prepare("insert into gb(id, at, uid, ip, day, a, b, scr, st, j) values(?, ?, ?, ?, ?, ?, ?, ?, 'live', ?)").run(id, at, uid, 'n'.repeat(16), kstDay(a), a, b, scr, J);
const rowOf = (q, id) => q.db.prepare('select a, b, scr, pk from gb where id = ?').get(id);

describe('one constant drives the free window', () => {
  it('24 hours free, three times that for 오래 걸기; GIFT reads the constants', () => {
    assert.equal(FREE_EXPOSURE_HOURS, 24); assert.equal(GIFT.hours, FREE_EXPOSURE_HOURS);
    assert.equal(PAID_EXPOSURE_HOURS, 72); assert.equal(GIFT.paidHours, PAID_EXPOSURE_HOURS);
    assert.equal(GIFT.keepDays, 7, 'the recipient page and the 롤링페이퍼 keep their 7 days');
    assert.deepEqual([spanText(24), spanText(6), spanText(72), spanText(36), spanText(48)], ['24시간', '6시간', '3일', '36시간', '2일']);
    assert.deepEqual([timesText(2), timesText(3)], ['두 배', '세 배']);
  });
  it('the ladder, the refusals and the pages say the code\'s numbers', () => {
    assert.equal(TIERS[0].items[0], `광장 화면에 ${spanText(GIFT.hours)} (메인거리·건물 앞 화면)`);
    assert.equal(TIERS[1].items[0], `광장 화면에 ${spanText(GIFT.paidHours)} (무료의 ${timesText(GIFT.paidHours / GIFT.hours)})`);
    assert.equal(TIERS[1].items[0], '광장 화면에 3일 (무료의 세 배)');
    assert.ok(GIFT_ERR.full.includes(spanText(GIFT.hours) + ' 동안'), GIFT_ERR.full);
    assert.match(GIFT_ERR.fullWeek, /일주일/);
    assert.ok(PAY_ERR.full.includes(spanText(GIFT.paidHours)), PAY_ERR.full);
    // the page's lines read the constant (no number typed in)
    const page = read('giftpage.js');
    assert.equal(/6시간|12시간/.test(page), false, 'giftpage.js names no hours of its own');
    assert.match(page, /const PLACE_LINE = '가상 타임스퀘어 거리 전광판 ' \+ GIFT_SCREENS\.length \+ '곳 중 한 곳에 ' \+ spanText\(GIFT\.hours\) \+ '/, 'the screens and the hours: both the code\'s');
    assert.match(page, /windowText\(w\.a, w\.b\) \+ ' · ' \+ spanText\(GIFT\.hours\)/);
    assert.match(page, /전광판을 ' \+ spanText\(GIFT\.hours\) \+ ' 무료로 걸어 줄 수 있어요/);
    const code = (f) => read(f).split('\n').filter((l) => !/^\s*(\/\/|\/\*\*|\*)/.test(l)).join('\n'); // comments may give examples
    for (const f of ['giftrules.js', 'giftsrv.js', 'payrules.js', 'giftpage.js']) assert.equal(/[0-9]+시간/.test(code(f)), false, f + ' types no hours of a window');
    // gift.html is static HTML (crawlers read it before any script): its two descriptions say the constant's words, checked here
    const html = read('gift.html');
    assert.equal(html.split(spanText(GIFT.hours) + ' 무료로').length - 1, 2, 'description and og:description');
    assert.equal(html.includes('6시간'), false);
    // the link-preview source fills its words from giftrules.js when og.jpg is built
    const og = read('tools/og/og.html');
    assert.match(og, /import \{ GIFT, GIFT_SCREENS, OCCASIONS, CARD_STYLES, spanText \} from '\/giftrules\.js'/);
    assert.equal(og.split('class="free-h"').length - 1, 2); assert.equal(og.includes('6시간'), false);
    // 2026-11-29: the landing's headline and first board, in its card style (the build fails rather than bake the LED board).
    // Growth plan module 3: the made-together headline, and the ticker says value words, no screen count (test/module3.test.mjs).
    assert.match(og, /<h1>친구들과 함께<br \/><em>타임스퀘어 전광판<\/em>을<br \/>선물하세요<\/h1>/);
    assert.match(read('index.html'), /<h1>친구들과 함께 타임스퀘어 전광판을 무료로 선물하세요<\/h1>/, 'the landing says the gift is free');
    assert.match(og, /const G = HERO\[0\];/); assert.match(og, /if \(!drawCard\(document\.getElementById\('c1'\), G\)\) throw/);
    assert.equal(/class="screens"|68곳|24시간 한정/.test(og), false);
  });
  it('no old words left on any page a visitor reads (2026-11-29 copy pass)', () => {
    const files = fs.readdirSync(new URL('../', import.meta.url)).filter((f) => /\.(js|html|txt|xml|webmanifest)$/.test(f) && f !== 'worker.js').concat('tools/og/og.html');
    const code = (f) => read(f).split('\n').filter((l) => !/^\s*(\/\/|\/\*\*|\*|<!--)/.test(l)).join('\n'); // comments may give examples
    for (const f of files) {
      const t = code(f);
      assert.equal(/[^0-9]6시간|12시간 무료|24시간 한정|한정 공개|3D 광장 둘러보기/.test(t), false, f);
      assert.equal(/(전광판|화면) ?68 ?곳|68곳/.test(t), false, f + ': the screens are GIFT_SCREENS.length');
    }
    // the landing says making and hanging are free, without framing the 24 hours as a free trial
    assert.ok(read('index.html').includes('메인 타워에 올라가요.</p>'));
    // /discover's way into the plaza is the landing's own words and link
    assert.match(read('discoverpage.js'), /h\('a', \{ class: 'go3d', href: '\/\?plaza=1' \}, '3D 광장 들어가기'\)/); // 2026-11-29: 44px to press (discover.html .foot .go3d)
    assert.match(read('index.html'), /<a class="boot3d" id="boot3d" href="\/\?plaza=1"><svg class="ico"[\s\S]*?<\/svg><span class="lab">3D 광장 들어가기<\/span><\/a>/);
  });
  it('/rt/world can carry every board the screens hold at once', () => {
    assert.ok(GIFT.liveMax >= GIFT_SCREENS.length * GIFT.perScreen, 'a board taken is a board shown');
  });
});

describe('a 24-hour window crosses midnight', () => {
  it('every start hour ends the next day at the same hour; the sender\'s day stays the day', () => {
    for (const h of GIFT.starts) {
      const w = windowFor('2026-12-24', h);
      assert.equal(w.b - w.a, FREE_EXPOSURE_HOURS * H);
      assert.equal(kstDay(w.a), '2026-12-24'); assert.equal(kstDay(w.b), '2026-12-25');
      assert.equal(windowText(w.a, w.b), `12월 24일 (목) ${hourText(h)} ~ 다음 날 ${hourText(h)}`);
    }
    const now = KST('2026-12-24T23:55:00'), r = giftFault({ to: '민지', occ: 'bday', day: '2026-12-24', at: 'now' }, now);
    assert.equal(r.ok, true); assert.equal(r.v.day, '2026-12-24');
    assert.equal(r.v.a, KST('2026-12-24T23:50:00')); assert.equal(r.v.b, KST('2026-12-25T23:50:00'), 'sent at midnight: up all the next day');
  });
  it('the paper takes lines until the window ends; the page still lives 7 days after the day', () => {
    const w = windowFor('2026-12-24', 18), g = { st: 'live', day: '2026-12-24', a: w.a, b: w.b };
    assert.equal(giftPhase(g, KST('2026-12-25T12:00:00')), 'live'); assert.equal(paperTakes(g, KST('2026-12-25T17:59:00')), true);
    assert.equal(giftPhase(g, w.b), 'after'); assert.equal(paperTakes(g, w.b), false);
    assert.equal(keepUntil(g), dayStart('2027-01-01'), 'unchanged: 7 days after the day is over');
    assert.ok(keepUntil(g) - w.b >= 6 * 864e5);
    assert.equal(giftPhase(g, keepUntil(g)), 'gone');
  });
  it('the main tower picker knows every day a window touches', () => {
    const a = KST('2026-12-24T18:00:00');
    assert.deepEqual(towerDays({ a, b: a + 6 * H }), ['2026-12-24']);
    assert.deepEqual(towerDays({ a, b: a + GIFT.hours * H }), ['2026-12-24', '2026-12-25']);
    assert.deepEqual(towerDays({ a, b: longEnd({ a }) }), ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']);
    assert.deepEqual(towerDays({ a: KST('2026-12-24T00:00:00'), b: KST('2026-12-25T00:00:00') }), ['2026-12-24'], 'an end at midnight is not the next day');
  });
  it('the picker\'s bands: 오래 걸기\'s 4,320 minutes come as 4 days of hours of at most 60 minutes', () => {
    const a = KST('2026-12-24T18:00:00'), now = a - 864e5, g = { a, b: longEnd({ a }) };
    const mins = towerMinutes(g, now), bands = towerBands(mins);
    assert.equal(mins.length, GIFT.paidHours * 60);
    assert.deepEqual(bands.map((d) => [d.day, d.hours.length]), [['2026-12-24', 6], ['2026-12-25', 24], ['2026-12-26', 24], ['2026-12-27', 18]]);
    assert.ok(bands.every((d) => d.hours.every((x) => x.list.length <= 60)));
    const nine = bands[0].hours.find((x) => x.h === 21); assert.equal(nine.free, 0, 'the 9 pm hour is the team\'s');
    assert.equal(bands[1].hours[0].free, 59, 'every hour but its on-the-hour minute');
    assert.deepEqual(towerBandOf(bands, KST('2026-12-26T09:15:00')), { d: 2, i: 9 });
    assert.deepEqual(towerBandOf(bands, 0), { d: 0, i: 0 });
    assert.deepEqual(towerBandOf([{ day: 'x', hours: [{ h: 21, list: [{ m: 1, why: 'gold' }], free: 0 }, { h: 22, list: [{ m: 2, why: '' }], free: 1 }] }]), { d: 0, i: 1 }, 'the first hour with a free minute');
  });
});

describe('the link preview words (giftShareText, /g/<id>)', () => {
  const a = KST('2026-12-24T18:00:00'), g = { to: '민지', occ: 'bday', day: '2026-12-24', a, b: a + GIFT.hours * H, msg: '비밀 문구', from: '지수', fx: 0 }; // fx 0: made after its start, no 점등식
  it('before the reveal: the name and the day, never the line or the sender; the plaza hours and the page\'s 7 days', () => {
    const w = giftShareText(publicView(g, a - 3 * 864e5), a - 3 * 864e5);
    assert.equal(w.title, '민지님, 타임스퀘어 전광판에 축하 메시지가 도착했어요 ✨');
    // 2026-11-29 (growth plan module 3): while it takes lines, the invitation (one more line, 10 people, the board's own free hours)
    assert.equal(w.text, '12월 24일 (목)에 친구들의 롤링페이퍼와 15초 축하 영상이 함께 열려요. 지금 축하 한 줄을 더하면 전광판이 더 화려해지고, 10명이 모이면 메인 타워에 올라가요! (24시간 무료 공개)');
    assert.equal(/비밀 문구|지수|한정/.test(w.title + w.text), false);
  });
  it('live, after the window, a 내 전광판, an old 6-hour board, a 점등식 board before its lighting', () => {
    assert.equal(giftShareText(g, a + H).text, '지금 축하 한 줄을 더하면 전광판이 더 화려해지고, 10명이 모이면 메인 타워에 올라가요! (24시간 무료 공개)');
    assert.equal(giftShareText(g, g.b).text, '친구들이 남긴 롤링페이퍼와 15초 축하 영상을 지금 확인해 보세요. 광장 전광판에서는 내려왔고, 페이지와 롤링페이퍼는 12월 31일 (목)까지 남아요.');
    const me = { ...g, occ: 'me' };
    assert.equal(giftShareText(me, a - H).title, '민지님의 전광판이 타임스퀘어에 걸려요 ✨'); assert.equal(giftShareText(me, a + H).title, '민지님의 전광판이 타임스퀘어에 걸렸어요 ✨');
    assert.equal(/선물|롤링페이퍼/.test(giftShareText(me, a + H).text), false);
    assert.match(giftShareText({ ...g, b: a + 6 * H }, a - H).text, /\(6시간 무료 공개\)$/, 'the board\'s own window');
    assert.match(giftShareText({ ...g, b: a + 72 * H }, a + H).text, /\(3일 공개\)$/, 'a longer (paid) window is not called free');
    const cer = { ...g, fx: 1 }; // a fixed start booked ahead: a 점등식 board, revealed at its lighting
    assert.equal(revealAt(cer), a); assert.match(giftShareText(publicView(cer, a - H), a - H).text, /^12월 24일 \(목\) 저녁 6시에 친구들의/);
  });
});

describe('capacity: a screen held a whole day', () => {
  // As many boards as fit, start by start over ten days (the fixed starts, in order), and the boards made on the last day.
  function steady(hours, pool) {
    const rows = []; let last = 0;
    for (let d = 0; d < 10; d++) {
      const day = addDays('2027-03-01', d); let n = 0;
      for (const h of GIFT.starts) {
        const a = KST(day + 'T' + String(h).padStart(2, '0') + ':00:00'), b = a + hours * H;
        for (let s = pickScreen(rows, a, b, pool); s; s = pickScreen(rows, a, b, pool)) { rows.push({ scr: s, a, b }); n++; }
      }
      last = n;
    }
    return { perDay: last, rows };
  }
  it('boards per screen per day: 8 under 6 hours, 4 under 24 hours; the 68 screens take 272 a day, 272 at once', () => {
    assert.equal(steady(6, [GIFT_SCREENS[0]]).perDay, 8);
    assert.equal(steady(GIFT.hours, [GIFT_SCREENS[0]]).perDay, GIFT.perScreen);
    const all = steady(GIFT.hours, GIFT_SCREENS);
    assert.equal(all.perDay, GIFT_SCREENS.length * GIFT.perScreen); assert.equal(all.perDay, 272);
    const t = KST('2027-03-10T10:00:00');
    assert.equal(all.rows.filter((r) => r.a <= t && t < r.b).length, 272);
  });
  it('all screens taken: the sender gets the next start that has room, or none in the week', () => {
    const a = KST('2027-03-01T09:00:00'), now = KST('2027-03-01T08:00:00'), rows = [];
    for (const s of GIFT_SCREENS) for (let i = 0; i < GIFT.perScreen; i++) rows.push({ scr: s, a, b: a + GIFT.hours * H });
    for (const h of [12, 15, 18]) { const w = windowFor('2027-03-01', h, now); assert.equal(pickScreen(rows, w.a, w.b), '', h + ':00 is full'); }
    assert.equal(screenLoad(rows, GIFT_SCREENS[0], a, a + GIFT.hours * H), GIFT.perScreen);
    assert.deepEqual(nextFree(rows, '2027-03-01', now), { day: '2027-03-02', at: 9 }, 'tomorrow 09:00, when today\'s boards come down');
    const week = [];
    for (const s of GIFT_SCREENS) for (let i = 0; i < GIFT.perScreen; i++) week.push({ scr: s, a: dayStart('2027-03-01'), b: dayStart('2027-03-10') });
    assert.equal(nextFree(week, '2027-03-01', now), null);
  });
  it('the store refuses a full window with the suggestion (giftDb.make full, next)', () => {
    const q = sqliteStorage(), now = KST('2027-03-01T08:00:00');
    giftDb.tables(q);
    const a = KST('2027-03-01T09:00:00');
    GIFT_SCREENS.forEach((s, j) => { for (let i = 0; i < GIFT.perScreen; i++) put(q, ('f' + j).padEnd(7, 'x') + i, a, a + GIFT.hours * H, { scr: s, uid: 'user:x', at: now - H }); });
    const v = giftFault({ to: '민지', occ: 'bday', day: '2027-03-01', at: 18 }, now).v;
    const r = giftDb.make(q, { uid: 'user:a', ip: 'i'.repeat(16), v, ref: '', re: false, split: false }, now);
    assert.equal(r.ok, false); assert.equal(r.code, 'full'); assert.deepEqual(r.next, { day: '2027-03-02', at: 9 });
  });
});

describe('boards made under 6 hours keep their window', () => {
  it('read, listed, scheduled around and refunded as 6 hours, never stretched to today\'s 24', () => {
    const q = sqliteStorage(), a = KST('2027-04-01T18:00:00'), old = a + 6 * H;
    giftDb.tables(q);
    for (let i = 0; i < GIFT.perScreen; i++) put(q, 'old0000' + i, a, old); // the whole first screen, booked under the 6-hour rule
    assert.equal(giftDb.get(q, 'old00000', a + H, false).b, old);
    assert.equal(giftDb.live(q, a + H).find((g) => g.id === 'old00000').b, old);
    assert.equal(giftDb.live(q, old + H).length, 0, 'down at hour 6 as booked, though a new board would still hang');
    assert.equal(giftPhase({ ...giftDb.get(q, 'old00000', old + H, false) }, old + H), 'after');
    // a new board right after them takes the first screen: the old boards end where they were booked
    const v = giftFault({ to: '수아', occ: 'bday', day: '2027-04-02', at: 'now' }, old).v;
    const made = giftDb.make(q, { uid: 'user:b', ip: 'j'.repeat(16), v, ref: '', re: false, split: false }, old);
    assert.equal(made.ok, true); assert.equal(made.row.scr, GIFT_SCREENS[0]); assert.equal(made.row.b - made.row.a, GIFT.hours * H);
    // 오래 걸기 on an old board (payment closed today; the code path still works): 3 days from its start, and a refund gives back 6 hours
    const t = a + H, ord = 'o_' + 'a'.repeat(20);
    const on = giftDb.perkOn(q, 'old00000', 'user:a', ord, ['long'], t);
    assert.equal(on.ok, true); assert.equal(on.b, a + GIFT.paidHours * H);
    const pk = JSON.parse(rowOf(q, 'old00000').pk); assert.equal(pk.f, old, 'the window it was booked with is kept'); assert.deepEqual(perksOf(pk), ['long']);
    assert.equal(giftDb.perkOff(q, 'old00000', ord, t).b, old, 'refunded: back to its own 6 hours, not to a + 24 h');
    assert.equal(rowOf(q, 'old00000').pk, '');
  });
  it('a board made under 24 hours goes back to 24 after a refund; one stretched with nothing kept falls back to GIFT.hours', () => {
    const q = sqliteStorage(), a = KST('2027-04-05T12:00:00');
    giftDb.tables(q);
    put(q, 'new00001', a, a + GIFT.hours * H);
    const ord = 'o_' + 'b'.repeat(20);
    assert.equal(giftDb.perkOn(q, 'new00001', 'user:a', ord, ['long'], a + H).b, a + GIFT.paidHours * H);
    assert.equal(giftDb.perkOff(q, 'new00001', ord, a + 2 * H).b, a + GIFT.hours * H);
    assert.equal(freeEndOf({ a }, { o: {} }), a + GIFT.hours * H);
    assert.equal(freeEndOf({ a }, { o: {}, f: a + 6 * H }), a + 6 * H);
  });
});
