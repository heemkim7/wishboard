// 2026-11-29 after-pass of the phone audit (out/ux-2026-11-29/after.md): what the headless phone screens found still wrong after
// e561110, 9296692 and e35c5e5. No browser here: the rules are read as text.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const styleOf = (f) => { const s = read(f); return s.slice(s.indexOf('<style>') + 7, s.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, ''); };
// the body of the first @media block with this exact query that contains `has`
function media(css, query, has) {
  let at = 0;
  for (;;) {
    const i = css.indexOf('@media ' + query + ' {', at);
    assert.ok(i >= 0, 'no @media ' + query + ' with ' + has);
    let d = 0, j = css.indexOf('{', i);
    const start = j + 1;
    for (; j < css.length; j++) { if (css[j] === '{') d++; else if (css[j] === '}' && --d === 0) break; }
    const body = css.slice(start, j);
    if (body.includes(has)) return body;
    at = j;
  }
}
const rule = (scope, sel) => { const m = new RegExp('(?:^|[}\\s])' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}').exec(scope); assert.ok(m, 'no rule ' + sel); return m[1]; };

describe('the recipient film on a phone on its side', () => {
  it('영상 만들기 취소 next to the film never squeezes it (it was 33px wide while recording): the film keeps its size, a button that does not fit wraps', () => {
    const side = media(styleOf('gift.html'), '(orientation: landscape) and (max-height: 520px) and (min-width: 600px) and (max-width: 899px)', '.filmbox');
    assert.match(rule(side, '.filmbox'), /flex-wrap: wrap/);
    assert.match(rule(side, '.filmbox > .stage'), /flex: none/);
  });
});

describe('sheet feet', () => {
  it('the held foot of a sheet and of the wizard is solid: what scrolls under 저장하기 / 다음 does not show through', () => {
    assert.match(styleOf('index.html'), /\.sheet > :is\(\.sheet-foot, \.wiz-foot\) \{ background: var\(--mat-solid\); \}/);
  });
});

describe('the ⋯ menu on a phone', () => {
  it('the stick, 동작, the jump and the 걸기 prompt are not drawn under the open menu, upright or on its side (they showed through it, the prompt over 닫기)', () => {
    const css = styleOf('index.html');
    const top = css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, ''); // the rules outside any @media
    assert.match(top, /html\.touch #ui:has\(\.tools\.open\) > :is\(\.joy, \.acts, \.dock, \.reacts, \.prompt, \.waypill, \.stay-focus\) \{ visibility: hidden !important; \}/);
  });
});

describe('the billboard sheet held rows', () => {
  it('the held 걸기 row and the held preview strip are solid (the 배경 chips under 걸기 showed through 보유 · 건 뒤)', () => {
    const css = styleOf('index.html');
    assert.match(rule(css, '.sheet.bill .bb-go'), /position: sticky;[^}]*background: var\(--mat-solid\)/);
    assert.doesNotMatch(css, /\.sheet\.bill \.bb-look \{ padding-bottom: 8px; background: var\(--mat-thick\); \}/);
    assert.match(media(css, '(max-width: 900px) and (min-height: 521px)', '.bb-look'), /\.sheet\.bill \.bb-look \{ padding-bottom: 8px; background: var\(--mat-solid\); \}/);
  });
});

describe('a sheet footer on a short screen', () => {
  it('two buttons share one row on a 355px sheet (로그인 · 처음이면 가입 were two rows, 121px over the field the keyboard brought up)', () => {
    const short = media(styleOf('index.html'), '(max-height: 520px)', '.sheet-foot');
    assert.match(rule(short, '.sheet > .sheet-foot > .btn'), /flex-basis: 100px/);
    assert.match(rule(short, '.sheet > .sheet-foot > .btn:is(.gold, .primary)'), /flex-basis: 140px/);
    // 355px sheet, 18px side padding each side, 8-12px gap: 100 + 140 + 12 fits in 319
    assert.ok(100 + 140 + 12 <= 355 - 36);
  });
});
