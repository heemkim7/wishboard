// 2026-11-30 UX review: the to-do count must not jump before every signal is in; the wallet shows no 0 before its first answer; touch has a how-to.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { todoList, todoSettled, pillPlan } from '../todo.js';
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('to-do count before the signals are in', () => {
  const early = { attendPts: 50, cheer: 0, cheerOpen: null, wish: null, heart: null, team: null };
  const late = { ...early, cheerOpen: true, wish: false, heart: false, team: { has: false, done: false } };
  it('settled only when every signal is in', () => { assert.equal(todoSettled(early), false); assert.equal(todoSettled(late), true); });
  it('the pill shows no n/N until settled, then n/N', () => {
    const base = { known: true, held: 1, freeOpen: false, goal: '', streak: 1 };
    const a = pillPlan({ ...base, list: todoList(early), settled: false }), b = pillPlan({ ...base, list: todoList(late), settled: true });
    assert.equal(a.kind, 'todo'); assert.doesNotMatch(a.text, /\d+\/\d+/); assert.match(b.text, /^할 일 \d+\/\d+ · /);
  });
  it('the default keeps the old behaviour (settled)', () => {
    const p = pillPlan({ known: true, held: 1, list: todoList(late) }); assert.match(p.text, /\d+\/\d+/);
  });
});
describe('wallet and touch how-to (source)', () => {
  const ui = read('ui.js');
  it('the wallet is "…" until the first answer, and the first answer does not bump', () => {
    assert.match(ui, /let walletKnown = false;/); assert.match(ui, /walletKnown \? money\(wallet\.confirmed \+ wallet\.pending\) : '…'/);
    assert.match(ui, /if \(!walletKnown\) \{ walletKnown = true; bump = false; \}/);
  });
  it('touch screens get their own 조작법 line and a hint shown at most three times', () => {
    assert.match(ui, /왼쪽 아래 조이스틱: 이동/); assert.doesNotMatch(ui, /coarse \? null : h\('div', \{ class: 'callout'/);
    assert.match(ui, /kts_touchhint/); assert.match(ui, /hintLeft\(seen\) > 0/);
  });
  it('the todo card and sheet hide the count until settled', () => {
    assert.match(ui, /settled \? h\('span', \{ class: 'n tnum', text: `\$\{p\.n\} \/ \$\{p\.N\}` \}\)/);
    assert.match(ui, /settled: todoSettled\(todoSignals\(d\)\)/);
  });
});

describe('2026-11-30 owner requests (source)', () => {
  const gp = read('giftpage.js');
  it('the schedule is one row of two choices (지금 바로, 예약); no 내일 / 모레 chips', () => {
    assert.doesNotMatch(gp, /\[addDays\(today, 1\), '내일'\]/);
    assert.match(gp, /\[icon\('bolt'\), '지금 바로'\]/); assert.match(gp, /rsv \? '예약 · ' \+ dayText\(f\.day\) : '예약'/);
  });
  it('the format picker has no percentage bar while the scene downloads (the button says it)', () => {
    assert.doesNotMatch(gp, /장면 받는 중' \+ \(p >= 0/); assert.match(gp, /장면 받는 중…/);
  });
  it('/discover loads no web font; the write-a-wish deep link exists', () => {
    assert.doesNotMatch(read('discover.html'), /<link[^>]*jsdelivr|font: 15px\/1\.55 "Pretendard/);
    assert.match(read('main.js'), /get\('write'\) === 'wish'/);
  });
});

describe('2026-11-30 film: brighter street, the card art\'s friends cheer (source)', () => {
  const gf = read('giftfilm.js');
  it('the crowd is drawn with boards/friends.js drawFriend once loaded, the blobs only before', () => {
    assert.match(gf, /loadBoard\('friends'\)/); assert.match(gf, /fm\.drawFriend\(g, KINDS\[m\.sp\]/);
    assert.match(gf, /if \(fm\?\.drawFriend\) \{ drawFriends\(g, fm, crowd, t, W, H, rise\); return; \}/);
  });
  it('the night is no longer black: a lit sky, lighter buildings, every building wears screens', () => {
    assert.doesNotMatch(gf, /sky\.addColorStop\(0, '#000000'\)/); assert.match(gf, /tint: 0\.17 \+ r\(\) \* 0\.12/); assert.match(gf, /const nb = 1 \+ /);
  });
});
