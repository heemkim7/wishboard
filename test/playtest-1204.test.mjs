// 2026-12-04 2인 실전 테스트 리포트에서 고친 것: 지도 위 전광판(내 것 · 켜진 남의 것)과 길안내, 소원 하트의 실시간 알림,
// 응원 수가 다시 열었을 때 0으로 돌아가지 않게, 손님 문구. docs/playtest-fixes-2026-12-05.md.
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'cloudflare:workers') return { url: new URL('./cf-stub.mjs', import.meta.url).href, shortCircuit: true };
    return next(specifier, context);
  },
});
globalThis.WebSocketRequestResponsePair = class { constructor(req, res) { this.req = req; this.res = res; } };

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { applyInboxPush } = await import('../inbox.js');
const { Room } = await import('../worker.js');

describe('소원 하트 알림 (live only)', () => {
  it('reads as a line in 받은 소식, with the count from the second heart on', () => {
    assert.equal(applyInboxPush({ kind: 'heart', from_name: '브로드웨이곰2', n: 1 }), '브로드웨이곰2님이 내 소원에 하트를 보냈어요 ❤️');
    assert.equal(applyInboxPush({ kind: 'heart', from_name: '', n: 3 }), '누군가님이 내 소원에 하트를 보냈어요 ❤️ · 하트 3개');
  });
  it('the room tells only the author\'s sockets, and stores nothing', async () => {
    const sent = [];
    const room = Object.create(Room.prototype);
    const socks = new Map([[{ id: 'a' }, { q: 1, k: 'guest:author' }], [{ id: 'b' }, { q: 1, k: 'guest:other' }], [{ id: 'c' }, { q: 0, k: 'guest:author' }]]);
    room.socks = () => socks;
    room.tx = (w, o) => sent.push([w.id, o]);
    room.ibPut = () => { throw new Error('a heart is not stored'); };
    const res = await room.httpHeart(new Request('https://room.internal/heart', { method: 'POST', body: JSON.stringify({ to: 'guest:author', n: 2, from_name: '곰' }) }));
    assert.deepEqual(await res.json(), { ok: true, sent: 1 });
    assert.deepEqual(sent, [['a', { t: 'INBOX', kind: 'heart', n: 2, from_name: '곰' }]]);
    const bad = await room.httpHeart(new Request('https://room.internal/heart', { method: 'POST', body: JSON.stringify({ n: 2 }) }));
    assert.equal(bad.status, 400);
  });
  it('the Worker hands a heart to the live rooms at budget level 0 only, never for my own wish', () => {
    const w = read('worker.js');
    assert.match(w, /if \(u\.pathname === '\/heart'\) return this\.httpHeart\(req\);/);
    assert.match(w, /if \(lv < 1 && r\.au && r\.au !== actor\.id\) \{[^\n]*\n[^\n]*\n\s*ctx\.waitUntil\(wishRooms\(env, topic\)/);
    assert.match(read('net.js'), /heartWish\(id\) \{ return this\._wishPost\('\/rt\/wish\/heart', \{ id: String\(id \|\| ''\), nick: /);
    // The author's card and the boards get the new count at once.
    assert.match(read('main.js'), /if \(m\.kind === 'heart' && state\.wish\.mine\) \{/);
  });
});

describe('지도 위 전광판과 길안내', () => {
  const ui = read('ui.js');
  it('the big map draws lit street boards, mine as a labelled pin; the towers are left out', () => {
    assert.match(ui, /if \(!boardActive\(b\) \|\| isPrimeSlot\(b\.slot_id\)\) continue;/);
    assert.match(ui, /drawOverlay\(g, cv\.width, cv\.height, view, d, \{ taxis: true, ui, boards \}\);/);
    assert.match(ui, /const at = pin\(b, MAP_MINE, '📺'\);/);
    assert.match(ui, /'켜진 전광판 · 누르면 길안내'/);
  });
  it('a guide to a board ends in front of it (slotFront), where walking arrives', () => {
    assert.match(ui, /const at = hooks\.slotFront\?\.\(slot\) \|\| \{ x: c\.x, z: c\.z \};/);
    assert.match(read('timesSquare3d.js'), /slotFront\(id\) \{ const pose = slotPose\(id, 18\);/);
  });
  it('the guide is offered where people looked: the news line, my boards, the board sheet and right after putting one up', () => {
    assert.match(ui, /function newsLook\(slot\) \{\s+hooks\.focusShot\?\.\(slot\);\s+if \(!isPrimeSlot\(slot\) && !slot\.startsWith\('PLOT_'\)\) guideBoard\(slot\);/);
    assert.match(ui, /text: '길안내', onclick: \(\) => \{ if \(guideBoard\(b\.slot_id, \{ mine: true \}\)\) closeSheet\(\); \}/);
    assert.match(ui, /if \(slot && guideBoard\(slot, \{ quiet: true, mine: true \}\)\) note\(/);
  });
});

// 2026-12-05 (the owner): the cheer quest's guide stops where the board is seen whole, the camera looks at it, and a 응원하기 bar comes up.
describe('응원 길안내의 도착', () => {
  const ui = read('ui.js'), w = read('timesSquare3d.js'), main = read('main.js');
  it('the stand spot is 15 m out on the face line (nearer only when that is in a building or off the street, 9 m at the nearest)', () => {
    assert.match(w, /slotView\(id\) \{/);
    assert.match(w, /for \(const d of \[15, 13, 11, 9\]\) \{/);
    assert.match(main, /slotView: \(id\) => world\?\.slotView\?\.\(id\) \|\| null,/);
  });
  it('arriving at a guide with a board looks at the board and tells the HUD; the HUD shows the bar only for the trip it started', () => {
    assert.match(main, /onArrive: \(slot\) => ui\.cheerArrive\?\.\(slot\),/);
    assert.match(ui, /cheerArrive, \/\/ main\.js onArrive/);
    assert.match(ui, /function cheerArrive\(slot\) \{\s+const trip = cheerTrip;\s+if \(!trip \|\| trip\.slot !== slot\) return;/);
  });
  it('the bar: one filled 응원하기 (the board\'s own cheer), then 다음 전광판으로 while the quest has another board; 닫기; gone 40 m away', () => {
    assert.match(ui, /if \(trip\.gift\) hooks\.cheerGift\?\.\(trip\.gift, trip\.slot, 1\); else hooks\.cheer\?\.\(trip\.slot, 1\);/);
    assert.match(ui, /if \(more\) \{ go\.dataset\.next = '1'; go\.textContent = '다음 전광판으로'; \}/);
    assert.match(ui, /if \(go\.dataset\.next\) \{ hideCheerBar\(\); guideQuest\('cheer'\); return; \}/);
    assert.match(ui, /Math\.hypot\(me\.x - c\.x, me\.z - c\.z\) > 40\) hideCheerBar\(\);/);
    assert.match(read('index.html'), /\.farcard\.cheerbar \.far-acts button\.go \{ background: var\(--accent\);/);
  });
  it('the faceless capsule walkers are gone from the plaza', () => {
    assert.doesNotMatch(w, /walkerMesh|stepWalkers|walkerPoints/);
  });
});

describe('응원 수와 손님 문구', () => {
  it('a board row from the server keeps the room\'s cheer count', () => {
    assert.match(read('main.js'), /if \(row && state\.cheers\[row\.slot_id\]\) row\.cheers = Math\.max\(/);
  });
  it('the guest line says where the record is, not that something is lost on closing', () => {
    const ui = read('ui.js');
    assert.doesNotMatch(ui, /닫으면 응원 포인트가 사라질 수 있어요'/);
    assert.doesNotMatch(ui, /'창을 닫기 전에/);
    assert.match(ui, /h\('p', \{ text: '손님 기록은 이 기기에만 남아요' \}\)/);
  });
});

// The owner's decision (2026-12-05, "서로 다른 전광판만"): 전광판 3곳 응원 counts different boards. The room counts it (worker.js cheerLand
// 'qb:', test/inbox-room.test.mjs); the page keeps the same count so the row does not run ahead of the pay.
describe('전광판 3곳 응원: different boards only, on the page', () => {
  const ui = read('ui.js'), main = read('main.js');
  // A function's text from its first line to the closing brace at the same indent (CRLF or LF).
  const fnOf = (src, head) => {
    const i = src.indexOf(head);
    assert.ok(i >= 0, head);
    const pad = head.match(/^\s*/)[0];
    const end = src.slice(i).search(new RegExp('\\r?\\n' + pad + '\\}'));
    return src.slice(i, i + end).replace(/\r/g, '') + '\n' + pad + '}';
  };
  function bump() {
    const day = {}, notes = [], claims = [];
    const ctx = { today: () => day, saveDay() {}, note: (t, k, tap, o) => notes.push(o?.key), hooks: { claimQuest: (k) => (claims.push(k), true) }, todoQuestSent() {}, renderTodo() {} };
    runInNewContext(`${ui.match(/  const cheeredToday = [^\r\n]*/)[0]}\n${fnOf(ui, "  function questBump(key, board = '') {")}\nthis.bump = questBump;`, ctx);
    return { go: (b) => ctx.bump('cheer', b), day, notes, claims };
  }
  it('the same board again is not counted, and says so; three different ones claim the pay once', () => {
    const q = bump();
    q.go('STREET_1'); q.go('STREET_1'); q.go('STREET_1');
    assert.equal(q.day.cheer, 1);
    assert.deepEqual(q.notes, ['cheer-same', 'cheer-same']);
    assert.deepEqual(q.claims, []);
    q.go('g:ab12cd34'); q.go('STREET_2');
    assert.equal(q.day.cheer, 3);
    assert.deepEqual([...q.day.cb], ['STREET_1', 'g:ab12cd34', 'STREET_2']);
    assert.deepEqual(q.claims, ['cheer']);
  });
  it('a cheer answer is matched to the board it was sent for: lit boards in order, a gift board by its id', () => {
    const ctx = { Date };
    runInNewContext(`const cheerSent = [];\n${fnOf(main, 'function cheerTake(m) {')}\nthis.take = cheerTake; this.sent = cheerSent;`, ctx);
    const at = Date.now();
    ctx.sent.push({ key: 'STREET_1', at }, { key: 'g:ab12cd34', at }, { key: 'STREET_2', at }, { key: 'STREET_9', at: at - 30000 });
    ctx.sent.sort((a, b) => a.at - b.at);
    assert.equal(ctx.take({ kind: 'cheer', amount: 4, g: 'ab12cd34' }), 'g:ab12cd34');
    assert.equal(ctx.take({ kind: 'cheer', amount: 4 }), 'STREET_1', 'an old entry with no answer is dropped');
    assert.equal(ctx.take({ kind: 'cheer', amount: 0, why: 'full' }), 'STREET_2');
    assert.equal(ctx.take({ kind: 'cheer', amount: 4 }), '');
  });
  it('every cheer answer takes its entry; the counting ones pass the board on', () => {
    assert.match(main, /if \(m\?\.kind === 'cheer' && m\.why && m\.why !== 'full'\) cheerTake\(m\);/);
    assert.match(main, /ui\.quest\?\.\('cheer', cheerTake\(m\)\)/);
    assert.match(read('worker.js'), /const qb = 'qb:' \+ String\(gate\)\.split\('\|cheer:'\)\.pop\(\);/);
    assert.match(read('todo.js'), /'전광판 3곳 응원'/);
  });
});
