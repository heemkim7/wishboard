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
    assert.match(ui, /if \(gift\) hooks\.cheerGift\?\.\(gift\.id, slot, 1\); else hooks\.cheer\?\.\(slot, 1\);/);
    assert.match(ui, /if \(more\) \{ go\.dataset\.next = '1'; go\.textContent = '다음 전광판으로'; \}/);
    assert.match(ui, /if \(go\.dataset\.next\) \{ hideCheerBar\(\); guideQuest\('cheer'\); return; \}/);
    assert.match(ui, /Math\.hypot\(me2\.x - c\.x, me2\.z - c\.z\) > 40\) hideCheerBar\(\);/);
    assert.match(read('index.html'), /\.farcard\.cheerbar \.far-acts button\.go \{ background: var\(--accent\);/);
  });
});

// 2026-12-06 (the owner, "1단계 추천대로": docs/gemini-gpt-ui-review-2026-12-05.md): the same bar in front of every board, the phone's tab
// bar redrawn, and an empty screen that says what to do in its biggest line.
describe('1단계: 전광판 앞의 바, 휴대폰 탭바, 빈 칸 문구', () => {
  const ui = read('ui.js'), html = read('index.html').replace(/\r\n/g, '\n');
  it('a board in front of me shows the bar instead of the tag and the round button; a prime or soon board keeps its prompt', () => {
    assert.match(ui, /const barOn = show && entered && near\.kind === 'board' && barFits\(near\.id\);[^\n]*\s+promptEl\.classList\.toggle\('show', show && !barOn\);\s+actBtn\.hidden = driving \? false : !\(show && coarse && !barOn\);\s+nearBoardBar\(barOn \? near\.id : ''\);/);
    assert.match(ui, /const barFits = \(slot\) => !!slot && slotOpen\(world\.billboards, slot\) && !isPrimeSlot\(slot\);/);
  });
  it('its one filled button is the board\'s own action: 응원하기 on someone\'s or a gift board, 여기 걸기 on an empty one, 수정 on mine; 자세히 opens the sheet', () => {
    assert.match(ui, /if \(state === 'other' \|\| \(state === 'gift' && !giftMine\(gift\.id\)\)\) \{\s+go\.textContent = `응원하기 \+\$\{PAY\.cheer\.base\}`;/);
    assert.match(ui, /else if \(state === 'mine'\) \{ go\.textContent = '수정'; go\.onclick = \(\) => \{ hideBoardBar\(true\); openAd\(slot\); \}; \}/);
    assert.match(ui, /else if \(state === 'free'\) \{ go\.textContent = '여기 걸기'; go\.onclick = \(\) => \{ hideBoardBar\(true\); openBillboard\(slot\); \}; \}/);
    assert.match(ui, /h\('button', \{ type: 'button', class: 'more', onclick: \(\) => \{ hideBoardBar\(true\); openAd\(slot\); \} \}, \.\.\.\(coarse \? \[\] : \[h\('span', \{ class: 'keycap', text: 'E' \}\)\]\), '자세히'\)/);
  });
  it('닫기 keeps it away from that board until I stand at another; the proximity bar goes when I leave, the guide\'s bar stays', () => {
    assert.match(ui, /if \(shut && barSlot\) barShut = barSlot;/);
    assert.match(ui, /if \(!slot\) \{ barShut = ''; if \(barEl && !barTrip\) hideBoardBar\(\); return; \}/);
    assert.match(ui, /if \(slot === barShut \|\| \(barEl && barSlot === slot\)\) return;/);
  });
  it('upright phone: the bar sits over the stick, left of the round buttons; the tab bar is a rounded bar with each icon over its name', () => {
    const i = html.indexOf("/* 10. The upright phone's tab bar");
    assert.ok(i > 0);
    const blk = html.slice(i, html.indexOf('\n  }\n', i));
    assert.match(blk, /html\.touch \.toasts > \.farcard\.boardbar \{ position: fixed; top: auto; left: calc\(10px \+ var\(--safe-l\)\); right: calc\(76px \+ var\(--safe-r\)\); bottom: calc\(208px/);
    assert.match(blk, /html\.touch \.hud-r \.bar \{ left: calc\(10px \+ var\(--safe-l\)\); right: calc\(10px \+ var\(--safe-r\)\); bottom: calc\(8px \+ var\(--safe-b\)\);[^}]*border-radius: 22px; \}/);
    assert.match(blk, /html\.touch \.tools:not\(\.open\) > \.btn::after \{ position: static; inset: auto;/);
    assert.match(blk, /html\.touch \.tools:not\(\.open\) > \.tool-board svg\.ico \{[^}]*background: var\(--accent\);/);
    assert.doesNotMatch(blk, /backdrop-filter/);
    assert.match(blk, /html\.touch \.joy \{ bottom: calc\(78px \+ var\(--safe-b\)\); \}/);
  });
  it('an empty street or building screen says 여기에 내 전광판 걸기 in its biggest line', () => {
    const sc = read('ts3d/screens.js');
    assert.match(sc, /line1: VACANT_CALL, line2: `\$\{n\}번 건물 앞 큰 화면`, line3: price,/);
  });
  it('the faceless capsule walkers are gone from the plaza', () => {
    assert.doesNotMatch(read('timesSquare3d.js'), /walkerMesh|stepWalkers|walkerPoints/);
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

// 2026-12-06: what was taken from the retest report of the 12-05 build (the owner: "보고 판단해줘. 고칠 부분만").
describe('재테스트 리포트에서 고친 것', () => {
  it('이번 주 코드 says which letters it takes (P1-4: 123456 was refused as not six)', () => {
    assert.match(read('main.js'), /const CODE_RULE = '코드는 영문 대문자와 숫자 2~9로 된 6자리예요 \(0, 1은 쓰지 않아요\)';/);
    assert.match(read('ui.js'), /placeholder: '영문·숫자 6자리 \(예: K7WB3Q\)', autocapitalize: 'characters'/);
  });
  it('the gift maker\'s count says how many letters to cut past the limit (P2-17)', () => {
    assert.match(read('giftpage.js'), /c\.textContent = n > max \? n \+ '\/' \+ max \+ ' · ' \+ \(n - max\) \+ '자 줄여 주세요' : n \+ '\/' \+ max;/);
  });
  it('a failed person check says what to do next and that the form is kept (P0-1)', () => {
    const g = read('giftpage.js');
    assert.match(g, /const HUMAN_FAIL = '이 브라우저에서 사람 확인이 되지 않았어요\. ' \+ HUMAN_NEXT;/);
    assert.match(g, /if \(!ts\) return \{ ok: false, code: 'human', error: HUMAN_FAIL \};/);
  });
  it('the key help says 5 opens 리액션 (P2-12)', () => {
    assert.match(read('ui.js'), /h\('kbd', \{ text: '1-5' \}\)\), h\('span', \{ text: '감정 표현 · 5 리액션' \}\)/);
  });
});
