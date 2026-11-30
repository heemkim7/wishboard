// 협동 승격 on the gift pages (giftpage.js, gift.html; 2026-11-29, the owner: "추천대로 구현진행"), in the small fake document (no browser):
// the owner's progress over the 링크 보내기 card's 공유하기 (fresh and later), the recipient's small progress under the 롤링페이퍼 title, the
// first-open intro (once per board in this browser, never in the owner's preview or before the reveal), the sheet after a line (its words,
// the 레벨업 line, one gold button, the share and make-one funnel steps, closing), and the sheet's colours read from gift.html.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fakeDom, GUEST } from './gift-fakedom.mjs';
import { CROWD } from '../crowdrules.js';

const KST = (s) => Date.parse(s + '+09:00');
const DAY = '2026-11-25', WIN = { a: KST('2026-11-25T18:00:00'), b: KST('2026-11-26T18:00:00') }, AT = KST('2026-11-25T19:00:00');
const view = (o = {}) => ({ id: 'abcd1234', to: '민지', from: '지수', occ: 'bday', msg: '생일 축하해!', th: 'party', day: DAY, ...WIN, scr: 'STREET_31', phase: 'live', lk: 1, n: 0, v: 0, vid: null, paper: [], open: true, takes: true, pn: 1, ct: 1, ...o });
const MINE = { kids: 0, vd: 0, at: 1, lk: 1 };
const walk = (n, out = []) => { if (n?.nodeType === 1) { out.push(n); for (const k of n.kids) walk(k, out); } return out; };
const byClass = (root, c) => walk(root).filter((n) => String(n.className).split(' ').includes(c));
// funnel.js keeps "this tab left a line here" in sessionStorage, which the fake document has none of: one for the test, gone after.
function withSession(fn) {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage'), m = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', { value: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }, configurable: true, writable: true });
  return Promise.resolve().then(fn).finally(() => { if (was) Object.defineProperty(globalThis, 'sessionStorage', was); else delete globalThis.sessionStorage; });
}
const events = (P) => P.sent.filter((s) => s.url === '/rt/event').map((s) => [s.body.name, s.body.p]);
const recipient = (g, { store = {}, ...o } = {}) => fakeDom({ path: '/g/' + g.id, data: { id: g.id, gift: g, now: o.at || AT, media: false }, at: o.at || AT, store: Object.assign(store, { masil_gt: store.masil_gt || GUEST() }), ...o });
const owner = (g, mine = MINE, o = {}) => fakeDom({ path: '/g/' + g.id, data: { id: g.id, gift: g, now: AT, media: false }, at: AT, store: { masil_gt: GUEST(), kts_gmine: JSON.stringify([g.id]) },
  respond: (u, opt) => (u === '/rt/gift/' + g.id && !opt.method ? { ok: true, own: true, gift: g, mine, media: false } : u.endsWith('/tower') ? { ok: false } : null), ...o });
const progressOf = (P) => byClass(P.app, 'crowd')[0];

describe('the owner\'s progress', () => {
  it('right after making: 1 of 3 (33%), the crowdLine words, three steps (only the first open), over the card\'s gold 공유하기, which shares as the owner', async () => {
    const made = view({ id: 'nnnnnnnn', to: '수아', from: '' });
    const P = fakeDom({ path: '/gift', at: AT, store: { masil_gt: GUEST() }, respond: (u, opt) => (u === '/rt/gift' && opt.method === 'POST' ? { ok: true, id: made.id, gift: made, mine: MINE, media: false } : null) });
    try {
      await P.load('giftpage.js'); P.input('to').value = '수아'; for (const f of P.input('to').on.input) f();
      await P.submit();
      assert.deepEqual(P.heads('h1'), ['걸었어요']);
      const c = progressOf(P), share = c.parent;
      assert.equal(share.kids[0].textContent, '링크 보내기'); assert.equal(share.kids[1], c, 'right under the card\'s title');
      assert.deepEqual(share.kids[2].kids.map((n) => [n.textContent, n.className]), [['공유하기', 'btn gold'], ['링크 복사', 'btn']], 'its share button right under it');
      assert.equal(byClass(c, 'chead')[0].textContent, '1명 참여다음 단계까지 2명');
      const bar = byClass(c, 'cbar')[0];
      assert.deepEqual([bar.attrs.role, bar.attrs['aria-valuenow'], bar.kids[0].style.width], ['progressbar', '33', '33%']);
      assert.equal(byClass(c, 'cline')[0].textContent, '친구 2명만 더 참여하면 불꽃놀이 연출과 친구 이름 합본 15초 영상이 열려요!');
      const steps = byClass(c, 'cstep');
      assert.deepEqual(steps.map((n) => [n.className, n.kids[0].attrs['data-icon'] || n.kids[0].className, byClass(n, 'cst')[0].textContent]).map((x) => [x[0], x[2]]), [['cstep on', '열림'], ['cstep off', '잠김'], ['cstep off', '잠김']]);
      assert.match(byClass(steps[0], 'cname')[0].textContent, /^혼자서도 · 받는 사람 페이지의 전광판과 15초 영상$/, 'tier 1 works alone');
      assert.match(byClass(steps[1], 'cname')[0].textContent, new RegExp('^' + CROWD.t2 + '명 · 불꽃놀이'));
      assert.match(byClass(steps[2], 'cname')[0].textContent, new RegExp('^' + CROWD.t3 + '명 · 메인 타워 1분 \\(빈자리가 있으면\\)'));
      assert.equal(walk(c).filter((n) => n.tag === 'button' || n.tag === 'a').length, 0, 'no button of its own: the card\'s 공유하기 is the one');
      await P.press(P.btn(/^공유하기$/));
      assert.equal(P.copied.length, 1);
      assert.deepEqual(events(P).find((e) => e[0] === 'share_link')?.[1], { kind: 'gift', where: 'owner', via: 'copy' });
    } finally { P.done(); }
  });
  it('later, at tier 2 and tier 3 (the minute it got, or only the badge)', async () => {
    let P = owner(view({ pn: 4, ct: 2 }));
    try {
      await P.load('giftpage.js');
      const c = progressOf(P);
      assert.equal(byClass(c, 'chead')[0].textContent, '4명 참여다음 단계까지 6명');
      assert.equal(byClass(c, 'cbar')[0].attrs['aria-valuenow'], '40');
      assert.equal(byClass(c, 'cline')[0].textContent, '친구 6명이 더 모이면 타임스퀘어 메인 타워에 올라가요!');
      assert.deepEqual(byClass(c, 'cst').map((n) => n.textContent), ['열림', '열림', '잠김']);
    } finally { P.done(); }
    const m = KST('2026-11-25T20:31:00');
    P = owner(view({ pn: 10, ct: 3, tw: m }), { ...MINE, tw: { m, how: 'friends' } });
    try {
      await P.load('giftpage.js');
      const c = progressOf(P);
      assert.equal(byClass(c, 'chead')[0].textContent, '10명 참여최고 단계');
      assert.equal(byClass(c, 'cline')[0].textContent, '메인 타워 주인공이 됐어요!');
      assert.match(byClass(c, 'ctower')[0].textContent, /^메인 타워 1분: .*20:31$/);
      assert.deepEqual(byClass(c, 'cst').map((n) => n.textContent), ['열림', '열림', '열림']);
    } finally { P.done(); }
    P = owner(view({ pn: 12, ct: 3 }));
    try { await P.load('giftpage.js'); assert.equal(byClass(progressOf(P), 'ctower')[0].textContent, '지금은 메인 타워에 잡을 수 있는 1분이 없어 금색 배지만 달렸어요.'); } finally { P.done(); }
    P = owner(view({ pn: 0 })); // an older Worker's view without pn
    try { await P.load('giftpage.js'); assert.equal(byClass(progressOf(P), 'chead')[0].textContent, '1명 참여다음 단계까지 2명'); } finally { P.done(); }
  });
});

describe('the recipient\'s small progress', () => {
  it('under the 롤링페이퍼 title (after the film), n명 참여 · the next goal; the same before the reveal; no intro then', async () => {
    let P = recipient(view({ pn: 2 }));
    try {
      await P.load('giftpage.js');
      const mini = byClass(P.app, 'mini')[0], paper = mini.parent;
      assert.equal(paper.kids[0].textContent, '롤링페이퍼'); assert.equal(paper.kids[1], mini);
      assert.equal(byClass(mini, 'chead')[0].textContent, '2명 참여1명 더 모이면 불꽃놀이와 합본 영상');
      const all = walk(P.app), stage = all.find((n) => /^stage/.test(n.className));
      assert.ok(all.indexOf(stage) < all.indexOf(mini), 'never above the film');
    } finally { P.done(); }
    P = recipient(view({ pn: 5, phase: 'before', msg: '', from: '', hide: 1, open: false, paper: null }), { at: KST('2026-11-25T12:00:00') });
    try {
      await P.load('giftpage.js');
      assert.equal(byClass(byClass(P.app, 'mini')[0], 'chead')[0].textContent, '5명 참여5명 더 모이면 메인 타워', 'the count at once');
      assert.equal(byClass(P.doc.body, 'cintro').length, 0, 'no intro over the countdown');
      assert.equal('kts_gintro' in P.store, false, 'and none spent');
    } finally { P.done(); }
    P = recipient(view({ pn: 10, ct: 3, takes: false }));
    try { await P.load('giftpage.js'); assert.equal(byClass(byClass(P.app, 'mini')[0], 'chead')[0].textContent, '10명 참여메인 타워 주인공이에요', 'a closed 롤링페이퍼 still says it'); } finally { P.done(); }
  });
});

describe('the intro on the first open', () => {
  const introOf = (P) => byClass(P.doc.body, 'cintro')[0] || null;
  it('once per board in this browser: the words with N = pn, the button, gone by a tap, by itself, or by Escape; the drawn film starts again under it', async () => {
    const store = { masil_gt: GUEST() };
    let P = recipient(view({ pn: 4 }), { store });
    try {
      await P.load('giftpage.js');
      const box = introOf(P);
      assert.ok(box, 'shown');
      assert.deepEqual([box.attrs.role, box.attrs['aria-modal']], ['dialog', 'true']);
      assert.equal(byClass(box, 'ct')[0].textContent, '민지님을 위해 친구 4명이 타임스퀘어 전광판을 밝혔어요 ✨');
      const go = walk(box).find((n) => n.tag === 'button');
      assert.equal(go.textContent, '전광판 불 켜기'); assert.equal(go.className, 'btn gold'); assert.equal(P.doc.activeElement, go);
      assert.deepEqual(JSON.parse(P.store.kts_gintro), { abcd1234: 1 });
      assert.ok(P.timeouts.some((t) => t.ms === 1800), 'it goes by itself in under two seconds');
      assert.ok(walk(P.app).some((n) => /^stage/.test(n.className)), 'the page is there under it, as it is');
      await P.press(go);
      assert.equal(introOf(P), null, 'a tap: gone');
    } finally { P.done(); }
    P = recipient(view({ pn: 4 }), { store });
    try { await P.load('giftpage.js'); assert.equal(introOf(P), null, 'the second open: none'); } finally { P.done(); }
    P = recipient(view({ id: 'other123', pn: 1 }), { store });
    try {
      await P.load('giftpage.js');
      assert.equal(byClass(introOf(P), 'ct')[0].textContent, '민지님을 위해 타임스퀘어 전광판에 불이 켜졌어요 ✨', 'another board: its own; one person alone, a natural line');
      await P.timers(); assert.equal(introOf(P), null, 'by itself');
    } finally { P.done(); }
    P = recipient(view({ id: 'third123', pn: 3 }), { store });
    try { await P.load('giftpage.js'); assert.ok(introOf(P)); await P.key(P.docOn, 'Escape'); assert.equal(introOf(P), null, 'Escape'); } finally { P.done(); }
    P = recipient(view({ id: 'mine1234', occ: 'me', from: '', pn: 6 }), { store });
    try { await P.load('giftpage.js'); assert.equal(byClass(introOf(P), 'ct')[0].textContent, '친구 6명이 민지님의 타임스퀘어 전광판을 밝혔어요 ✨', '내 전광판'); } finally { P.done(); }
  });
  it('less motion: no animation (calm) and shorter; never in the owner\'s preview; never in the plaza\'s frame', async () => {
    let P = recipient(view({ pn: 2 }));
    const mm = globalThis.matchMedia; globalThis.matchMedia = (q) => ({ matches: /prefers-reduced-motion/.test(q) });
    try { await P.load('giftpage.js'); const box = introOf(P); assert.equal(box.className, 'cintro calm'); assert.ok(P.timeouts.some((t) => t.ms === 1200) && !P.timeouts.some((t) => t.ms === 1800)); } finally { globalThis.matchMedia = mm; P.done(); }
    P = owner(view({ pn: 2 }));
    try {
      await P.load('giftpage.js');
      await P.press(P.btn(/받는 사람이 열어 볼 화면 미리 보기/));
      assert.equal(introOf(P), null, 'the owner looking at the preview');
      assert.equal('kts_gintro' in P.store, false);
    } finally { P.done(); }
    P = recipient(view({ pn: 2 }), { search: '?in=1', embed: true });
    try { await P.load('giftpage.js'); assert.equal(introOf(P), null, 'the plaza\'s frame'); } finally { P.done(); }
  });
});

describe('the sheet after a line', () => {
  const seenIntro = { kts_gintro: JSON.stringify({ abcd1234: 1 }) };
  const paperPage = (g, answer) => recipient(g, { store: seenIntro, respond: (u, opt) => (u === '/rt/gift/' + g.id + '/paper' && opt.method === 'POST' ? answer : null) });
  const write = async (P) => { const t = P.all('textarea')[0]; t.value = '생일 축하해!'; P.doc.activeElement = t; await P.submit(); };
  const sheetOf = (P) => byClass(P.app, 'csheet')[0] || null;
  it('the dopamine moment: the words with the count, the 레벨업 line, the progress, one gold share button and the make-one link; the page\'s copy follows', async () => {
    await withSession(async () => {
      const P = paperPage(view({ pn: 2 }), { ok: true, n: 1, id: 'aaaaaa', pn: 3, ct: 2, tier_upgraded: 1 });
      try {
        await P.load('giftpage.js');
        await write(P);
        const s = sheetOf(P);
        assert.ok(s, 'shown');
        assert.deepEqual([s.attrs.role, s.attrs['aria-modal'], s.attrs['aria-labelledby']], ['dialog', 'true', 'csheet-t']);
        assert.equal(byClass(s, 'ctitle')[0].textContent, '내 한 줄로 민지님의 전광판이 더 밝아졌어요! (현재 3명 참여)');
        assert.equal(byClass(s, 'clevel')[0].textContent, '불꽃놀이와 합본 영상이 열렸어요!');
        assert.equal(byClass(s, 'cline')[0].textContent, '친구 7명이 더 모이면 타임스퀘어 메인 타워에 올라가요!');
        assert.equal(P.doc.activeElement, byClass(s, 'ctitle')[0], 'the cursor left the message field (the keyboard goes)');
        const ctl = P.controls(s);
        assert.deepEqual(ctl.map((n) => [n.textContent, n.className]), [['', 'btn sm cx'], ['단톡방에 공유해서 메인 타워 올리기', 'btn gold'], ['다른 친구 전광판도 무료로 만들기', 'btn']]);
        assert.equal(ctl[0].attrs['aria-label'], '닫기');
        assert.equal(ctl.filter((n) => /\bgold\b/.test(n.className)).length, 1, 'one gold button');
        assert.equal(ctl[2].href, '/gift?ref=abcd1234');
        assert.doesNotMatch(walk(s).map((n) => n.textContent).join(' '), /10초 만에/, 'no promise the page cannot keep');
        assert.equal(byClass(byClass(P.app, 'mini')[0], 'chead')[0].textContent, '3명 참여7명 더 모이면 메인 타워', 'the small progress follows the line');
        assert.deepEqual(events(P).find((e) => e[0] === 'rolling_paper_submit')[1], { n: 1, tier_upgraded: 1 });
        await P.press(ctl[1]);
        assert.equal(P.copied.length, 1); assert.match(P.copied[0], /https:\/\/sq\.example\/g\/abcd1234$/);
        assert.deepEqual(events(P).filter((e) => e[0] === 'share_link').at(-1)[1], { kind: 'gift', where: 'paper', via: 'copy' });
        await P.press(ctl[2]);
        assert.deepEqual(events(P).filter((e) => e[0] === 'post_sign_create_click').at(-1)[1], { where: 'paper' });
        await P.press(ctl[0]);
        assert.equal(sheetOf(P), null, '✕ closes it');
        assert.equal(byClass(P.app, 'nudge')[0].hidden, false, 'the account nudge still shows on the page (under the film, as before)');
      } finally { P.done(); }
    });
  });
  it('tier 3: the minute it got (or only the badge), and 단톡방에 공유하기; the same network again says it was added, not brighter; Escape and a tap outside close it', async () => {
    const m = KST('2026-11-25T20:31:00');
    let P = paperPage(view({ pn: 9, ct: 2 }), { ok: true, n: 9, id: 'aaaaaa', pn: 10, ct: 3, tier_upgraded: 1, tw: m });
    try {
      await P.load('giftpage.js'); await write(P);
      const s = sheetOf(P);
      assert.match(byClass(s, 'clevel')[0].textContent, /^메인 타워에 올라가요! .*20:31$/);
      assert.equal(P.controls(s)[1].textContent, '단톡방에 공유하기');
      assert.deepEqual(events(P).find((e) => e[0] === 'rolling_paper_submit')[1], { n: 9, tier_upgraded: 1 });
      await P.key(s.on, 'Escape'); assert.equal(sheetOf(P), null, 'Escape');
    } finally { P.done(); }
    P = paperPage(view({ pn: 9, ct: 2 }), { ok: true, n: 9, id: 'aaaaaa', pn: 10, ct: 3, tier_upgraded: 1 });
    try { await P.load('giftpage.js'); await write(P); assert.equal(byClass(sheetOf(P), 'clevel')[0].textContent, '메인 타워 주인공이 됐어요! 금색 배지가 달렸어요.', 'no minute free: never "올라가요"'); assert.equal(byClass(sheetOf(P), 'cline').length, 0, 'the progress line would say the same words again (phone check 2026-11-29)'); } finally { P.done(); }
    P = paperPage(view({ pn: 4, ct: 2 }), { ok: true, n: 5, id: 'aaaaaa', pn: 4, ct: 2, tier_upgraded: 0 });
    try {
      await P.load('giftpage.js'); await write(P);
      const s = sheetOf(P);
      assert.equal(byClass(s, 'ctitle')[0].textContent, '내 한 줄이 민지님의 전광판에 더해졌어요. (현재 4명 참여)');
      assert.equal(byClass(s, 'clevel').length, 0, 'no 레벨업 line');
      const bg = s.parent; for (const f of bg.on.click) f({ target: s }); assert.ok(sheetOf(P), 'a tap inside stays');
      for (const f of bg.on.click) f({ target: bg }); assert.equal(sheetOf(P), null, 'a tap outside closes it');
    } finally { P.done(); }
    P = paperPage(view({ pn: 2 }), { ok: true, n: 1, id: 'aaaaaa' }); // an older Worker's answer: no pn
    try { await P.load('giftpage.js'); await write(P); assert.equal(byClass(sheetOf(P), 'ctitle')[0].textContent, '내 한 줄이 민지님의 전광판에 더해졌어요. (현재 2명 참여)'); } finally { P.done(); }
  });
  it('none in the owner\'s preview', async () => {
    const g = view({ pn: 2 });
    const P = owner(g, MINE, { respond: (u, opt) => (u === '/rt/gift/' + g.id && !opt.method ? { ok: true, own: true, gift: g, mine: MINE, media: false } : u.endsWith('/paper') ? { ok: true, n: 1, id: 'aaaaaa', pn: 2, ct: 1, tier_upgraded: 0 } : null) });
    try {
      await P.load('giftpage.js'); await P.press(P.btn(/받는 사람이 열어 볼 화면 미리 보기/));
      const t = P.all('textarea')[0]; t.value = '축하'; await P.submit();
      assert.equal(sheetOf(P), null);
    } finally { P.done(); }
  });
});

// ---- gift.html's 협동 승격 sheet -------------------------------------------------------------------------------------------------
const html = fs.readFileSync(new URL('../gift.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const blocks = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, ''));
const crowdCss = blocks.find((b) => b.includes('.csheet'));
const vars = Object.fromEntries([...blocks[0].match(/:root \{([^}]*)\}/)[1].matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const flatRules = (css) => [...css.replace(/@media[^{]+\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sels: m[1].split(',').map((s) => s.trim()), decl: Object.fromEntries(m[2].split(';').map((d) => d.trim()).filter(Boolean).map((d) => { const k = d.indexOf(':'); return [d.slice(0, k).trim(), d.slice(k + 1).trim()]; })) }));
const get = (sel, prop) => { let out; for (const r of flatRules(crowdCss)) if (r.sels.includes(sel) && prop in r.decl) out = r.decl[prop]; return out === undefined ? undefined : out.replace(/var\((--[\w-]+)\)/g, (_, k) => vars[k]); };
const getBase = (sel, prop) => { let out; for (const r of flatRules(blocks[0])) if (r.sels.includes(sel) && prop in r.decl) out = r.decl[prop]; return out === undefined ? undefined : out.replace(/var\((--[\w-]+)\)/g, (_, k) => vars[k]); };
const rgb = (c) => { const s = String(c).trim(); let m = /^#([0-9a-f]{6})$/i.exec(s); if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1); m = /^rgba?\(([^)]+)\)$/i.exec(s); assert.ok(m, 'a colour: ' + c); const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; };
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const lay = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);

describe('gift.html: the 협동 승격 sheet', () => {
  it('its own block after the page\'s sheet, only the page\'s tokens, no gradient, no blur', () => {
    assert.ok(crowdCss && blocks.indexOf(crowdCss) === 1, 'the second <style>, so the page\'s own passes merge apart');
    assert.equal(/gradient\(|text-shadow|backdrop-filter|#[0-9a-f]{3,6}\b/i.test(crowdCss.replace(/rgba\([^)]*\)/g, '')), false, 'tokens and two plain dims only');
    assert.match(html, /<link rel="modulepreload" href="\/crowdrules\.js" \/>/);
  });
  it('every text colour is 4.5:1 or more on what it sits on (the card over the brightest point of the ground photo, the sheet, the intro)', () => {
    const page = rgb(vars['--ground-hi']), card = lay(rgb(vars['--mat-thick']), page), fill = (u) => lay(rgb(vars['--fill']), u), weak = (u) => lay(rgb(vars['--accent-weak']), u);
    const sheet = rgb(vars['--mat-solid']), intro = lay(rgb(get('.cintro', 'background')), rgb('#ffffff')); // the intro over the brightest thing the page can show
    const pairs = [
      ['.crowd .chead', [card, fill(card), sheet]], ['.crowd .chead b', [card, fill(card), sheet]], ['.crowd .cline', [card, sheet]],
      ['.cstep', [fill(card)]], ['.cstep.on', [weak(card)]], ['.cstep.on .ico, .cstep.on .cst', [weak(card)]],
      ['.csheet', [sheet]], ['.csheet .clevel', [weak(sheet)]], ['.csheet .clevel .ico', [weak(sheet)]], ['.cintro .ct', [intro]],
    ];
    for (const [sel, under] of pairs) {
      const c = get(sel.split(', ')[0], 'color'); assert.ok(c, sel + ' has a colour');
      for (const u of under) { const v = ratio(rgb(c), u); assert.ok(v >= 4.5, `${sel}: ${v.toFixed(2)}:1`); }
    }
    const coloured = flatRules(crowdCss).filter((r) => 'color' in r.decl).map((r) => r.sels.join(', ')).sort();
    assert.deepEqual(coloured, pairs.map((p) => p[0]).sort(), 'every coloured rule is in the list');
    assert.ok(ratio(rgb(getBase('.btn.gold', 'color')), rgb(vars['--accent'])) >= 4.5, 'the gold buttons keep the page\'s dark words');
  });
  it('a phone first: places to press of 44px, no text under 12px, the sheet scrolls inside itself, two buttons side by side on a phone on its side, less motion honoured', () => {
    assert.equal(get('.cstep', 'min-height'), '44px'); assert.equal(get('.csheet .cx', 'width'), '44px'); assert.equal(getBase('.btn.sm', 'min-height'), '44px');
    for (const r of flatRules(crowdCss)) { const s = r.decl['font-size']; if (s) assert.ok(parseFloat(s) >= 12, r.sels.join(', ') + ': ' + s); }
    assert.equal(get('.csheet', 'overflow-y'), 'auto'); assert.equal(get('.csheet', 'overscroll-behavior'), 'contain');
    assert.match(crowdCss, /\.csheet \{[^}]*max-height: calc\(100dvh - 12px\)/);
    assert.match(crowdCss, /padding: 18px 18px calc\(16px \+ env\(safe-area-inset-bottom\)\)/, 'clear of the home bar');
    assert.ok(Number(get('.cintro', 'z-index')) > Number(get('.csheet-bg', 'z-index')) && Number(get('.csheet-bg', 'z-index')) > 2, 'over the page\'s held bars');
    assert.match(crowdCss, /@media \(orientation: landscape\) and \(max-height: 520px\) \{[\s\S]*?\.cacts \{ grid-template-columns: 1fr 1fr; \}/);
    assert.match(crowdCss, /@media \(prefers-reduced-motion: reduce\) \{ \.cintro, \.cintro \.lamp \{ animation: none; \} \.cbar > i \{ transition: none; \} \}/);
  });
});
