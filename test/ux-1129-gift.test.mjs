// 2026-11-29, the phone pass on the gift pages (out/ux-2026-11-29/audit.md; the owner: "각 팝업 별 입력하거나 볼 때 스크롤이나 버튼 위치가
// 불편한 부분이 많아… 모바일 위주로, 가로 세로 모두"): the maker's foot buttons held on a phone on its side too and the card's own foot (상1, 하8),
// the recipient bar in one slim row that steps aside for the 롤링페이퍼 form (상2, 중9), the film's recording with its progress and a 취소 (상7),
// the keyboard (상8: html.kb, --vvh), /discover with one gold button and one row of tabs (중4), 출시 예정 behind its switch on the owner page
// (중6), the 롤링페이퍼 fields' lengths as the Worker's (중7), step 1's chips (중12), the owner page's words (하1, 하2), the left column held on a
// phone on its side (하9). No browser here: the sheets' rules are read as text and the page script runs in the small fake document.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fakeDom, GUEST } from './gift-fakedom.mjs';
import { GIFT } from '../giftrules.js';
import { ENABLE_COMING_SOON } from '../soonrules.js';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = (f) => /<style>([\s\S]*?)<\/style>/.exec(read(f))[1].replace(/\/\*[\s\S]*?\*\//g, '');
const KST = (s) => Date.parse(s + '+09:00');
const DAY = '2026-11-25', WIN = { a: KST('2026-11-25T18:00:00'), b: KST('2026-11-26T00:00:00') };
const view = (o = {}) => ({ id: 'abcd1234', to: '민지', from: '지수', occ: 'bday', msg: '생일 축하해!', th: 'party', day: DAY, ...WIN, scr: 'STREET_31', phase: 'live', lk: 1, n: 0, v: 0, vid: null, paper: [], open: true, takes: true, ...o });
const pageOf = (g, at, o = {}) => fakeDom({ path: '/g/' + g.id, data: { id: g.id, gift: g, now: at, media: false }, at, store: { masil_gt: GUEST() }, ...o });
// A media block of gift.html by its exact query, and a rule in it by its exact selector list.
const block = (q, s = css('gift.html')) => { const i = s.indexOf('@media ' + q + ' {'); assert.ok(i >= 0, q); let d = 0, j = s.indexOf('{', i); for (let k = j; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(j + 1, k); } return ''; };
const blocks = (q, s = css('gift.html')) => { const out = []; let from = 0; for (;;) { const i = s.indexOf('@media ' + q + ' {', from); if (i < 0) return out; out.push(block(q, s.slice(i))); from = i + 1; } };
const rule = (sel, s) => { const m = new RegExp('(?:^|[}\\s])' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}').exec(s); return m ? m[1] : null; };
const flat = (P) => { const out = []; const walk = (n) => { out.push(n); for (const k of n.kids || []) walk(k); }; walk(P.app); return out; };
const CHECK = 'M5 12.5L10 17.5L19 7'; // uiicons.js check
const hasCheck = (n) => flat({ app: n }).some((k) => k.tag === 'path' && k.attrs?.d === CHECK);

describe('the maker on a phone (상1, 하8, 상8, 중12)', () => {
  it('the foot buttons are held at the foot on any phone (upright or on its side), the card\'s own foot; with the keyboard up they go with the form', () => {
    const phone = blocks('(max-width: 899px)');
    assert.equal(phone.length, 2, 'the step bar\'s block and the foot\'s');
    const nav = rule('.mk .nav', phone[1]);
    assert.match(nav, /position: sticky; bottom: 0;/); assert.match(nav, /border-radius: 0 0 var\(--r-sheet\) var\(--r-sheet\);/);
    assert.match(rule('html.kb .mk .nav', phone[1]), /position: static;/);
    assert.equal(rule('.mk .nav', block('(max-width: 899px) and (orientation: portrait)')), null, 'no longer upright only');
    const side = block('(orientation: landscape) and (max-height: 520px) and (min-width: 600px) and (max-width: 899px)');
    assert.match(rule('html.mkpage', side), /scroll-padding-top: 64px; scroll-padding-bottom: 96px;/, 'a field lands below the held step bar on its side too');
  });
  it('the keyboard: the held preview becomes a band (--vvh), its place line goes; the viewport meta stays the plaza\'s', () => {
    const up = block('(max-width: 899px) and (orientation: portrait)');
    assert.match(rule('html.kb .mk .pv .preview', up), /height: clamp\(48px, calc\(var\(--vvh, 430px\) \* 0\.16\), 72px\);/);
    assert.match(rule('html.kb .mk .pv .place', up), /display: none;/);
    const vp = (f) => /<meta name="viewport" content="([^"]*)"/.exec(read(f))[1];
    assert.equal(vp('gift.html'), vp('index.html'), 'no interactive-widget: both pages follow the keyboard themselves (visualViewport)');
    const s = read('giftpage.js');
    assert.match(s, /document\.documentElement\.classList\.toggle\('kb', keys \|\| \(typing && !FINE\)\)/);
    assert.match(s, /document\.documentElement\.style\.setProperty\('--vvh', Math\.round\(vv\.height\) \+ 'px'\)/);
  });
  it('html.kb follows a text field\'s cursor on a phone (never on a desk), and goes with it', async () => {
    for (const touch of [true, false]) {
      const P = fakeDom({ path: '/gift', at: KST('2026-11-25T12:00:00'), store: { masil_gt: GUEST() }, touch });
      try {
        await P.load('giftpage.js');
        const to = P.input('to'); to.matches = (q) => /input\[type=text\]/.test(q); P.doc.activeElement = to;
        for (const f of P.docOn.focusin) f();
        assert.equal(P.root.classes.has('kb'), touch, touch ? 'a phone: the keys are up' : 'a desk: no on-screen keys');
        P.doc.activeElement = null; for (const f of P.docOn.focusout) f(); await P.timers();
        assert.equal(P.root.classes.has('kb'), false);
      } finally { P.done(); }
    }
  });
  it('step 1 says a tap goes on, the chosen chip carries a check, the browse link sits under the card on step 1 only, the buttons are the form\'s last row', async () => {
    const P = fakeDom({ path: '/gift', at: KST('2026-11-25T12:00:00'), store: { masil_gt: GUEST() }, touch: true });
    try {
      await P.load('giftpage.js');
      assert.equal(P.says(/^고르면 바로 다음으로 넘어가요\.$/), true);
      const chip = (re) => P.all('button').find((n) => n.className === 'chip' && re.test(n.textContent));
      assert.equal(hasCheck(chip(/^생일$/)), true, 'the day chosen already'); assert.equal(hasCheck(chip(/^합격$/)), false);
      await P.press(chip(/^합격$/));
      assert.equal(hasCheck(chip(/^합격$/)), true, 'the one pressed'); assert.equal(hasCheck(chip(/^생일$/)), false);
      assert.equal(P.timeouts.at(-1).ms, 400, 'seen a moment before the names come up');
      const card = P.all('section').find((n) => /\bmkcard\b/.test(n.className)), link = P.btn(/다른 사람 전광판 둘러보기/);
      assert.ok(link, 'on step 1'); assert.equal(card.contains(link), false, 'not with the chips: under the card');
      assert.equal(link.parent.className, 'mkmore'); assert.equal(link.href, '/discover');
      const form = P.all('form')[0]; assert.equal(form.kids.at(-1).className, 'nav', 'the foot buttons are the card\'s last row (하8)');
      await P.timers();
      assert.equal(P.btn(/다른 사람 전광판 둘러보기/), null, 'step 2: gone');
    } finally { P.done(); }
    const M = fakeDom({ path: '/gift', search: '?me=1', at: KST('2026-11-25T12:00:00'), store: { masil_gt: GUEST() } });
    try { await M.load('giftpage.js'); assert.equal(M.says(/^고르면 한마디 예시를 채우고 다음으로 넘어가요\. 안 골라도 돼요\.$/), true); } finally { M.done(); }
  });
});

describe('the recipient page on a phone (상2, 중9, 상7, 중7, 하9)', () => {
  it('the bar: one row of three, 56px on its side, its height on the root, the room and the scroll stop from it, short words upright', () => {
    const s = css('gift.html');
    assert.match(rule('.actbar .in', s), /grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\) minmax\(0, 1\.25fr\);/);
    assert.equal(/grid-column: 1 \/ -1/.test(rule('.actbar .btn.gold', s)), false, 'the gold one in the same row');
    assert.match(rule('html.hasbar main', s), /padding-bottom: calc\(var\(--barh, calc\(64px \+ env\(safe-area-inset-bottom\)\)\) \+ 24px\);/);
    assert.match(rule('html.hasbar', s), /scroll-padding-bottom: calc\(var\(--barh, 64px\) \+ 8px\);/);
    assert.match(rule('.actbar .lw', block('(max-width: 899px) and (orientation: portrait)')), /clip-path: inset\(50%\);/, 'out of sight, still read out');
    const side = block('(orientation: landscape) and (max-height: 520px)');
    assert.match(rule('.actbar .btn', side), /min-height: 44px;/); assert.match(rule('.actbar', side), /padding-top: 6px;/);
    // 6 + 44 + 6 = 56px of a 375px screen on its side (it was 124); 8 + 48 + 8 = 64px of an 812px one upright (it was 124, 15%)
    assert.ok((6 + 44 + 6) / 375 < 0.16 && (8 + 48 + 8) / 812 <= 0.1);
    assert.match(read('giftpage.js'), /document\.documentElement\.style\.setProperty\('--barh', Math\.round\(bar\.getBoundingClientRect\(\)\.height\) \+ 'px'\)/);
  });
  it('on its side: the left column held (by its foot when taller: --lefth), the film beside 영상 건너뛰기, as tall as the room above the bar', () => {
    const side = block('(orientation: landscape) and (max-height: 520px) and (min-width: 600px) and (max-width: 899px)');
    assert.match(rule('.cols > .sticky', side), /position: sticky; top: 8px; top: min\(8px, calc\(100dvh - var\(--barh, 0px\) - var\(--lefth, 0px\) - 8px\)\);/);
    assert.match(rule('.filmbox', side), /display: flex; flex-wrap: wrap; align-items: flex-end;/);
    assert.match(rule('html.hasbar .stage', side), /calc\(\(100dvh - var\(--barh, 56px\) - 180px\) \* 9 \/ 16\)/);
    assert.match(read('giftpage.js'), /el\.style\.setProperty\('--lefth', Math\.round\(el\.getBoundingClientRect\(\)\.height\) \+ 'px'\)/);
  });
  it('the bar\'s words stay whole for a reader; the film and 영상 건너뛰기 share .filmbox; the bar is on the root (html.hasbar); the form is known to the bar', async () => {
    const P = pageOf(view(), KST('2026-11-25T19:00:00'));
    try {
      await P.load('giftpage.js');
      const bar = P.all('div').find((n) => /^actbar\b/.test(n.className)), btns = P.controls(bar);
      assert.deepEqual(btns.map((n) => n.textContent), ['영상 저장', '3D 광장에서 보기', '나도 선물하기']);
      const shortOf = (n) => flat({ app: n }).filter((k) => k.nodeType === 3 && !(k.parent?.className === 'lw')).map((k) => k.textContent).join('');
      assert.deepEqual(btns.map(shortOf), ['영상 저장', '3D 보기', '나도 선물하기'], 'what an upright phone shows');
      assert.equal(btns.filter((n) => /\bgold\b/.test(n.className)).length, 1);
      assert.equal(P.root.classes.has('hasbar'), true);
      const box = P.all('div').find((n) => n.className === 'filmbox');
      assert.ok(/^stage/.test(box.kids[0].className) && box.kids[1].textContent === '영상 건너뛰기' && /\bskip\b/.test(box.kids[1].className));
      // 중7: the fields stop where the Worker does (giftrules.js GIFT.paper, paperFault)
      const nick = P.all('input').find((n) => n.attrs['aria-label'] === '닉네임'), txt = P.all('textarea')[0];
      assert.equal(nick.attrs.maxlength, String(GIFT.paper.nickMax)); assert.equal(txt.attrs.maxlength, String(GIFT.paper.txtMax));
      assert.deepEqual([GIFT.paper.nickMax, GIFT.paper.txtMax], [10, 60]);
    } finally { P.done(); }
    const s = read('giftpage.js');
    assert.match(s, /box\.paperForm = form;/); assert.match(s, /PAPER_SEEN = !!e\?\.isIntersecting && matchMedia\(PHONE_Q\)\.matches; barAside\(\);/);
    assert.match(s, /BAR\.className = 'actbar' \+ \(typing \|\| keys \|\| PAPER_SEEN \? ' off' : ''\);/);
  });
  it('영상 저장·공유: 영상 만들기 취소 right after the film while it is made, which stops it with nothing saved and puts the button back', async () => {
    const P = pageOf(view(), KST('2026-11-25T19:00:00'), { rec: true });
    try {
      await P.load('giftpage.js');
      const bar = P.all('div').find((n) => /^actbar\b/.test(n.className)), film = P.controls(bar)[0];
      // a recorder that records until it is stopped (the 15 s wait is a timer of the fake document, never run here)
      globalThis.MediaRecorder = class { constructor() { this.mimeType = 'video/webm'; } start() {} stop() { this.onstop?.(); } };
      const cv = P.all('canvas').find((n) => /^stage/.test(n.parent?.className)); cv.captureStream = () => ({ getTracks: () => [] });
      P.doc.hidden = true; for (const f of P.docOn.visibilitychange || []) f(); P.doc.hidden = false; await P.timers(); // the arrival take (recorded in the background) is dropped: this test is the tap's own recording
      await P.press(film);
      assert.equal(film.disabled, true); assert.match(film.textContent, /^만드는 중 \d+초$/, 'the button says how far it is');
      assert.ok(P.all('div').some((n) => n.className === 'rec' && /^● 영상 만드는 중 \d+$/.test(n.textContent)), 'and the film');
      const stop = P.btn(/^영상 만들기 취소$/); assert.ok(stop, 'the 취소 is up'); assert.match(stop.className, /\brecstop\b/);
      const box = P.all('div').find((n) => n.className === 'filmbox'); assert.equal(box.kids[1], stop, 'right after the film');
      await P.press(stop);
      assert.equal(P.btn(/^영상 만들기 취소$/), null); assert.equal(P.all('div').some((n) => n.className === 'rec'), false);
      assert.equal(film.disabled, false); assert.equal(film.textContent, '영상 저장', 'the button as it was');
      assert.equal(P.says(/^영상 만들기를 멈췄어요\. 저장한 파일은 없어요\.$/), true);
    } finally { P.done(); }
    const s = read('giftpage.js');
    assert.match(s, /const stopBtn = h\('button', \{ class: 'btn sm recstop', type: 'button', hidden: true, onclick: \(\) => \{ stopped = true; REAL_RUN\?\.ctl\.abort\(\); \} \}, icon\('close'\), '영상 만들기 취소'\);/, 'the 실사 video too');
  });
});

describe('the owner page (중6, 하1, 하2)', () => {
  const own = (g, at) => pageOf(g, at, { store: { masil_gt: GUEST(), kts_gmine: JSON.stringify([g.id]) }, respond: (u) => (u === '/rt/gift/' + g.id ? { ok: true, gift: g, own: true, mine: { kids: 0, vd: 0, at: 1, lk: 1 } } : null) });
  it('before the board\'s day the opening is said once with its day; on the day they show as they come; 둘러보기 in Korean; 출시 예정 only behind its switch', async () => {
    const g = view();
    let P = own(g, KST('2026-11-23T12:00:00'));
    try {
      await P.load('giftpage.js');
      assert.equal(P.says(/메시지는 11월 25일 \(수\) 0시에 함께 열려요\.$/), true);
      assert.equal(P.says(/그날\(/), false, 'no brackets in brackets');
      assert.ok(P.btn(/^둘러보기에 보이기 · 꺼짐$/)); assert.equal(P.says(/DISCOVER/), false);
      assert.equal(P.says(/누가 그 자리에 전광판을 걸면 다른 빈 전광판으로 옮겨 가요$/), true);
      assert.equal(P.all('li').filter((n) => n.className === 'soon-card').length, ENABLE_COMING_SOON ? 4 : 0);
    } finally { P.done(); }
    P = own(g, KST('2026-11-25T19:00:00'));
    try { await P.load('giftpage.js'); assert.equal(P.says(/메시지는 남기는 대로 바로 보여요\.$/), true, 'the midnight is gone'); } finally { P.done(); }
  });
});

describe('/discover on a phone (중4, 하1, 하5)', () => {
  it('one gold button (선물하기); a card\'s 나도 만들기 is the amber word on a plain pill; the tabs one row that scrolls; 3D 광장 들어가기 44px', () => {
    const page = read('discoverpage.js'), s = css('discover.html');
    assert.equal((page.match(/class: 'btn gold'/g) || []).length, 1, 'only 선물하기 at the top');
    assert.equal((page.match(/class: 'btn make1', href: it\.make/g) || []).length, 0, '2026-11-30: no 나도 만들기 on a card or a sample; 소원 쓰기 sits at the top');
    assert.match(page, /href: '\/\?write=wish' \}, icon\('wish'\), '소원 쓰기'/);
    assert.match(rule('.acts .btn.make1', s), /color: var\(--accent\);/);
    assert.match(rule('.tabs', s), /flex-wrap: nowrap;/); assert.match(rule('.tabs', s), /overflow-x: auto;/); assert.match(rule('.tabs', s), /margin: 0 -16px;/);
    assert.match(page, /showTab\(tabs, keepX\);/, 'a paint keeps the row where it was and the chosen tab in view');
    assert.match(rule('.foot .go3d', s), /min-height: 44px;/);
    assert.equal(/DISCOVER에/.test(page), false); assert.match(page, /‘둘러보기에 보이기’/);
  });
});
