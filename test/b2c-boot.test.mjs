// The boot card (index.html): since 2026-11-29 the landing of `/`, gift first. The two makers are plain links in the static page, there before
// any script and without the 3D plaza; one accent button; the headline names the gift; the 3D plaza is a quiet link that loads nothing until it
// is tapped (test/landing.test.mjs has the loading rules); no "…하는 중" lines and no photo of the 3D scene on the first paint.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const html = read('index.html'), boot = /<div id="boot"[\s\S]*?\n<\/div>\n/.exec(html)[0];

describe('the boot card (the landing)', () => {
  it('offers 무료로 전광판 선물하기 and 내 전광판 만들기 as links in the static page, before the scripts', () => {
    const cta = /<nav class="bootcta"[\s\S]*?<\/nav>/.exec(boot)?.[0] || '';
    // The same icon column on all three, so the words start on one line (2026-11-30).
    assert.match(cta, /<a class="bootbtn gift" href="\/gift"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">[\s\S]*?<\/svg><span class="lab">전광판 선물하기<\/span><\/a>/);
    assert.match(cta, /<a class="bootbtn me" href="\/gift\?me=1"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">[\s\S]*?<\/svg><span class="lab">내 전광판 만들기<\/span><\/a>/);
    assert.equal(/\p{Extended_Pictographic}/u.test(cta), false, 'no emoji');
    assert.match(cta, /<a class="bootdisc" href="\/discover">다른 사람들 전광판 둘러보기<\/a>/); // the owner's words (2026-11-29, growth plan module 3)
    assert.ok(html.indexOf('class="bootcta"') < html.indexOf('src="./main.js'), 'in the markup, not built by a script');
    assert.ok(boot.indexOf('class="bootcta"') < boot.indexOf('id="bootEnter"'), 'above the 3D entry');
    assert.equal((boot.match(/class="bootbtn gift"/g) || []).length, 1, 'one accent button');
    assert.equal(/누군가에게 선물하기|다른 사람들의 전광판/.test(boot), false, 'the old competing labels are gone');
  });
  it('the 3D plaza is a quiet link that works without scripts (?plaza=1) and is the last of the row', () => {
    assert.match(boot, /<a class="boot3d" id="boot3d" href="\/\?plaza=1"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">[\s\S]*?<\/svg><span class="lab">3D 광장 들어가기<\/span><\/a>/);
    assert.ok(boot.indexOf('class="bootdisc"') < boot.indexOf('id="boot3d"'));
    assert.match(html, /#boot \.boot3d, #boot \.bootsoon \{ color: var\(--muted\); \}/);
  });
  // 2026-11-29 (growth plan module 3, owner-approved): the gift made together. The sub copy says what is true now: more friends make the
  // board richer (crowdrules.js CROWD.t2) and CROWD.t3 people put it on the main tower; the free hours last.
  it('says the gift first: made with friends, what grows with them, for how long; no price or pay word', () => {
    const h1 = /<h1>([\s\S]*?)<\/h1>/.exec(boot)?.[1] || '';
    assert.equal(h1, '친구들과 함께 타임스퀘어 전광판을 무료로 선물하세요');
    assert.ok(boot.indexOf('<h1>') < boot.indexOf('class="bootcta"'), 'the headline comes before the buttons');
    const tag = /<p class="tag">([\s\S]*?)<\/p>/.exec(boot)[1];
    assert.equal(tag, '축하가 모일수록 전광판이 화려해지고, 10명이 모이면 메인 타워에 올라가요.');
    assert.equal(/10초|6시간|당신|영구|소장|24시간 무료/.test(boot), false, 'the landing does not sell a free trial or a forever keep');
    assert.equal(/출시 예정|관심 있어요|[0-9],[0-9]{3}원|결제|구매|유료/.test(boot), false, 'no card, price or pay word on the boot card');
  });
  it('the coming-soon entry stays out (landingrules.js ENABLE_COMING_SOON) but its link is kept for when it is on', () => {
    assert.match(boot, /<a class="bootsoon" href="\/discover#soon" hidden>준비 중인 기능<\/a>/);
    assert.match(read('landingrules.js'), /^export \{ ENABLE_COMING_SOON \} from '\.\/soonrules\.js';$/m); // one switch for the landing and /discover
    assert.match(read('soonrules.js'), /^export const ENABLE_COMING_SOON = false;$/m);
    assert.match(read('landing.js'), /if \(ENABLE_COMING_SOON\) \{ const soon = boot\?\.querySelector\('\.bootsoon'\); if \(soon\) soon\.hidden = false; \}/);
  });
  it('no loading lines, no photo of the 3D scene, no counts of empty places on the first paint', () => {
    assert.equal(/불러오는 중|세는 중|이동하는 중|고르는 중/.test(boot), false);
    assert.equal(/icons\/boot\.jpg|icons\/street\.jpg/.test(html), false, 'the night street is CSS');
    assert.match(boot, /<div class="bootlive" id="bootLive" hidden>/);
    assert.match(boot, /<div class="prog" aria-hidden="true" hidden>/);
    assert.doesNotMatch(boot, /id="bootMsg"/, 'no loading line under the buttons (2026-12-05): the bar runs inside the 3D button');
    const ui = read('ui.js');
    assert.equal(/타임스퀘어 전광판에 불을 켜는 중|오늘의 명당을 고르는 중|tipTimer/.test(ui), false, 'no rotating tips');
    assert.equal(/지금 걸 수 있는 빈 자리|빈 자리가 없어요/.test(read('main.js')), false, 'the door does not sell empty screens');
  });
  it('the hero: two canvases on a 16:9 screen, a caption, a CSS frame until the first board is drawn', () => {
    assert.match(boot, /<figure class="hero" aria-label="선물 전광판 미리보기">\s*<div class="screen"><canvas id="heroA" width="1024" height="576" aria-hidden="true"><\/canvas><canvas id="heroB" width="1024" height="576" aria-hidden="true"><\/canvas><\/div>/);
    assert.ok(boot.indexOf('class="hero"') < boot.indexOf('<h1>'));
    assert.match(html, /#boot \.screen \{ position: relative; width: 100%; aspect-ratio: 16 \/ 9;/);
    assert.match(html, /#boot \.screen::after \{[^}]*animation: heroSheen/);
    assert.match(html, /@media \(prefers-reduced-motion: reduce\) \{ #boot \.screen::after \{ animation: none; \}/);
    assert.match(html, /<script type="module" async src="\.\/landing\.js\?v=\d+"><\/script>\s*<script type="module" src="\.\/legal\.js/);
  });
  it('names the 3D entry 광장에 들어가기 once the plaza is made (a shared wish still relabels it)', () => {
    const ui = read('ui.js');
    assert.match(ui, /const BOOT_GO = '광장에 들어가기';/);
    assert.equal(/bootLabel \|\| '입장하기'/.test(ui), false);
  });
  it('a short screen tightens the title; no app mark or English badge on the card', () => {
    assert.match(html, /@media \(max-height: 760px\) \{ #boot h1 \{ font-size: 22px; margin: 12px 0 4px; \}/);
    assert.match(html, /#boot \.bootbtn \{[^}]*min-height: 52px/);
    assert.equal(/bootmark|NEW YORK WISH SQUARE/.test(boot), false);
  });
});
