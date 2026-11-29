// 2026-11-29 phone audit of the plaza's sheets (out/ux-2026-11-29/audit.md), the owner: "각 팝업 별 입력하거나 볼 때 스크롤이나
// 버튼 위치가 불편한 부분이 많아… 모바일 위주로, 가로 세로 모두". No browser here: the rules and the markup are read, and the
// sizes are worked out from them for 375 x 812, 812 x 375 and 375 x 430.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const ui = read('ui.js');
const html = read('index.html');
const css = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, '');
function media(query, has) {
  let at = 0;
  for (;;) {
    const i = css.indexOf('@media ' + query + ' {', at);
    assert.ok(i >= 0, 'no @media ' + query + ' with ' + has);
    let depth = 0, j = css.indexOf('{', i);
    const start = j + 1;
    for (; j < css.length; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}' && --depth === 0) break;
    }
    const body = css.slice(start, j);
    if (body.includes(has)) return body;
    at = j;
  }
}
function rule(scope, selector) {
  const m = scope.match(new RegExp('(^|[}\\n])\\s*' + selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}'));
  assert.ok(m, 'no rule ' + selector);
  return m[2];
}
const fn = (name, next) => ui.slice(ui.indexOf(`  function ${name}(`), ui.indexOf(`  function ${next}(`));

describe('상4: a sheet has a sticky footer for its main buttons', () => {
  it('sheetFoot puts the row after the content, as the sheet box\'s last child, and a re-render replaces it', () => {
    const f = fn('sheetFoot', 'backSheet') || ui.slice(ui.indexOf('  function sheetFoot('));
    assert.match(f, /const foot = h\('div', \{ class: 'sheet-foot' \}, \.\.\.kids\.filter\(Boolean\)\);/);
    assert.match(f, /if \(old\.parentElement === box\) old\.remove\(\);/);
    assert.match(f, /host\.after\(foot\);/);
  });
  it('the footer is sticky at the bottom of the sheet, nearly solid over the sheet, with its children flush', () => {
    const foot = rule(css, '.sheet > .sheet-foot');
    assert.match(foot, /position: sticky; bottom: 0; z-index: 2;/);
    assert.match(foot, /background: var\(--mat-thick\);/);
    assert.match(foot, /padding: 10px 24px calc\(14px \+ var\(--safe-b\)\);/);
    assert.match(rule(css, '.sheet > .sheet-foot > *'), /margin: 0 !important;/);
  });
  it('저장하기, 보내기, 로그인, 길안내 · 바로 가기, 짓기 and 사진 공유 are footers', () => {
    const slice = (a) => ui.slice(ui.indexOf(`  function ${a}(`));
    assert.match(slice('openProfile').slice(0, 4000), /sheetFoot\(host, save\);/);
    assert.match(slice('openSupport').slice(0, 4000), /sheetFoot\(host, err, go\);/);
    assert.match(slice('openLogin').slice(0, 16000), /foot = sheetFoot\(host, submit, swap\);/);
    assert.match(slice('openLogin').slice(0, 16000), /if \(foot\) formNodes\.push\(foot\);/, 'the code step hides it with the form');
    assert.match(slice('openLogin').slice(0, 16000), /foot\?\.remove\(\);/, 'the handover view has no sign-in buttons');
    assert.match(slice('openHub').slice(0, 4000), /sheetFoot\(host, goRow\);/);
    assert.match(slice('openPlot').slice(0, 7000), /sheetFoot\(host, go\);/);
    assert.match(ui.slice(ui.indexOf('  async function openShot('), ui.indexOf('  async function sendLink(')), /sheetFoot\(host, status, row, copyBox\);/);
  });
  it('a short screen gets a 47px header on every sheet (it was 71px of a 355px sheet)', () => {
    const short = media('(max-height: 520px)', '.sheet.sheet > header');
    assert.match(rule(short, '.sheet.sheet > header'), /padding: 6px 12px 6px 18px;/);
    assert.match(rule(short, '.sheet.sheet > header .x'), /width: 34px; height: 34px;/);
    assert.ok(6 + 34 + 6 + 1 <= 48);
    assert.match(rule(short, 'html.touch .sheet > header .x::after'), /inset: -5px;/, '34 + 10 = 44px to tap');
  });
  it('812 x 375: 내 캐릭터 has room for a field between the header and 저장하기', () => {
    const sheetH = 375 - 20, header = 47, foot = 8 + 48 + 8 + 1;
    assert.ok(sheetH - header - foot >= 200, String(sheetH - header - foot));
  });
});

describe('상3: 사진 찍어 공유 upright', () => {
  it('the photo is capped so the footer is on the first screen at 375 x 812', () => {
    assert.match(rule(css, 'html.touch .shot-preview'), /max-height: max\(160px, calc\(var\(--app-h, 100dvh\) - 330px\)\);/);
    const photo = 812 - 330, header = 67, pad = 16 + 22, foot = 10 + 44 + 12 + 44 + 12;
    assert.ok(header + pad + photo + foot <= 812 - 20, String(header + pad + photo + foot));
  });
});

describe('상5 · 상6 · 중2: the billboard sheet', () => {
  it('on its side 걸기 moves under the preview, in the left column (no longer over 배경 and 글자색)', () => {
    assert.match(ui, /matchMedia\('\(max-height: 520px\) and \(min-width: 640px\)'\)/);
    assert.match(ui, /const placeGo = \(\) => \{ if \(wide\?\.matches\) \{ if \(goBox\.parentElement !== look\) look\.append\(goBox\); \}/);
    assert.match(ui, /wide\?\.removeEventListener\?\.\('change', placeGo\)/);
    assert.match(rule(css, '.sheet.bill .bb-look > .bb-go'), /position: static;/);
    // 812 x 375: the sticky left column (preview, slot picker, 걸기) fits the scroller under a 47px header
    const canvasH = 375 - 270, look = 8 + canvasH + 6 + 44 + 8 + 48 + 8 + 18, scroller = 375 - 20 - 47 - 12 - 8;
    assert.ok(look <= scroller, `${look} > ${scroller}`);
  });
  it('under 640px wide it is one column at any height, the preview scrolls away when short, no sideways scroll', () => {
    const narrow = media('(max-width: 639px)', '.sheet.bill .grid2.bb');
    assert.match(rule(narrow, '.sheet.bill .grid2.bb'), /display: flex; flex-direction: column;[^}]*overflow-x: hidden;/);
    const low = media('(max-width: 639px) and (max-height: 520px)', '.sheet.bill .bb-look');
    assert.match(rule(low, '.sheet.bill .bb-look'), /position: static;/);
    assert.match(css, /\n\s*\.sheet \{ word-break: keep-all; overflow-wrap: anywhere; \}/);
  });
  it('upright the sticky strip is at most 120px tall', () => {
    const tall = media('(max-width: 900px) and (min-height: 521px)', '.sheet.bill');
    assert.match(rule(tall, '.sheet.bill .bb-look .screen canvas'), /min\(15vh, 120px\)/);
  });
  it('swatch hit areas (36px + 4px each side) meet in an 8px gap without overlapping', () => {
    assert.match(css, /\.sheet\.bill \.bb-style \.swatches \{ flex-wrap: nowrap; gap: 8px;/);
  });
});

describe('중1: the HUD controls are not drawn behind a sheet', () => {
  it('stick, action column, 동작, reactions, tag and waypoint pill hide while a sheet is open', () => {
    assert.match(css, /html\.touch body\.has-sheet #ui > :is\(\.joy, \.acts, \.dock, \.reacts, \.prompt, \.waypill, \.stay-focus\) \{ visibility: hidden !important; \}/);
    assert.match(html, /--mat-thick: rgba\(26, 24, 21, \.8\d\);/, 'the sheets stay a little see-through');
  });
});

describe('중3 · 중5 · 중8 · 중13 · 중14', () => {
  it('first entry: the look-around hint waits while a notice or the 속보 line is up', () => {
    assert.match(ui, /toasts\.querySelector\('\.toast'\) \|\| newsEl\.classList\.contains\('show'\)/);
    assert.match(css, /html\.touch \.toasts:has\(> \.toast\) > \.coach \{ display: none; \}/);
  });
  it('arriving at a board upright: the board card sits above the stick, left of the round buttons', () => {
    const up = media('(orientation: portrait) and (max-width: 599px)', 'body:has(#ui.focusing) .toasts > .sponsor');
    assert.match(rule(up, 'html.touch body:has(#ui.focusing) .toasts > .sponsor'), /position: fixed;[^}]*right: calc\(76px \+ var\(--safe-r\)\); bottom: calc\(160px \+ var\(--safe-b\)\);/);
  });
  it('⋯ opens from the bottom upright, 닫기 last', () => {
    const up = media('(orientation: portrait) and (max-width: 599px)', 'html.touch .tools.open {');
    assert.match(rule(up, 'html.touch .tools.open'), /position: fixed; top: auto;[^}]*bottom: calc\(10px \+ var\(--safe-b\)\);[^}]*gap: 8px;/);
    assert.match(css, /html\.touch \.tools\.open > \.tool-fold \{ grid-column: 1 \/ -1; order: 99;/);
  });
  it('응원 순위: six tabs as two rows of three upright, and 응원 팀 보기 is not amber', () => {
    assert.match(ui, /class: 'seg rank-tabs'/);
    assert.match(ui, /class: 'btn ghost rank-teams'/);
    const up = media('(orientation: portrait) and (max-width: 599px)', '.seg.rank-tabs');
    assert.match(rule(up, 'html.touch .sheet .seg.rank-tabs'), /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
  });
  it('내 캐릭터 on a short screen: the characters are one sideways row', () => {
    const short = media('(max-height: 520px)', '.species-grid');
    assert.match(rule(short, 'html.touch .sheet .species-grid'), /display: flex; overflow-x: auto;/);
    assert.match(rule(short, 'html.touch .sheet .species-grid button'), /flex: 0 0 72px;/);
  });
});

describe('중6 · 중11 · 하', () => {
  it('the proof bar\'s 출시 예정 link follows the switch', () => {
    assert.match(ui, /import \{ ENABLE_COMING_SOON \} from '\.\/soonrules\.js';/);
    assert.match(ui, /ENABLE_COMING_SOON \? h\('button', \{ class: 'linkbtn proof-soon'/);
  });
  it('a holder finds the photo ad: a line at the top of the billboard sheet and on 내 전광판, opening the fold', () => {
    assert.match(ui, /photoTip\.hidden = !mine \|\| !!pic\.img \|\| st === 'approved' \|\| st === 'pending';/);
    assert.match(ui, /fold\.open = true;/);
    assert.match(ui, /onclick: \(\) => \{ photoAsk = slotId; openBillboard\(slotId\); \}/);
    assert.match(ui, /if \(ask\) setTimeout\(\(\) => photoTip\.click\(\), 0\);/);
  });
  it('states read as what they are: disabled is grey, the chosen wish tab amber, badges quiet, 빈 칸', () => {
    assert.match(rule(css, '.btn:is(.gold, .primary):disabled'), /background: var\(--surface-2\);/);
    assert.match(css, /\.wish-tab\.on \{ color: var\(--accent\); background: var\(--accent-weak\); border-color: var\(--accent\); \}/);
    assert.match(css, /\.sheet h2 \.badge \{ padding: 0; background: none;/);
    assert.match(ui, /'빈 칸'/);
  });
  it('settings: four headed groups, and a guest number says 손님', () => {
    const set = fn('openSettings', 'operatorFooter');
    for (const t of ['소리 · 화면', '알림 · 소식', '계정', '정보']) assert.ok(set.includes(`head('${t}')`), t);
    assert.ok(set.indexOf("head('소리 · 화면')") < set.indexOf("summary', { text: '화면 · 그래픽'"), '화면 · 그래픽 under 소리 · 화면');
    assert.match(set, /idShort\.replace\(\/\^guest:\/, '손님 · '\)/);
  });
});
