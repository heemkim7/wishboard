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
