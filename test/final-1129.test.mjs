// 2026-11-29, the last phone-screen pass of the growth plan (modules 2, 3 and 4-2, out/final-2026-11-29/final.md): what it found and fixed.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { subscribePush } from '../push.js';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('push.js calls the browser\'s fetch through the window', () => {
  it('with no env.fetch, a first subscription reaches /rt/push/key and /rt/push (an unbound window.fetch is "Illegal invocation")', async () => {
    const sent = [];
    // a fetch that behaves like the browser's: any `this` but the global object (or none) throws
    function strictFetch(url, opt = {}) {
      if (this !== undefined && this !== globalThis) throw new TypeError("Failed to execute 'fetch' on 'Window': Illegal invocation");
      sent.push({ url, method: opt.method || 'GET' });
      if (url === '/rt/push/key') return Promise.resolve({ ok: true, json: async () => ({ k: 'BKEY' }) });
      return Promise.resolve({ ok: true, status: 200, json: async () => ({ ok: true }) });
    }
    function strictTimeout(f, ms) {
      if (this !== undefined && this !== globalThis) throw new TypeError('Illegal invocation');
      return setTimeout(f, ms);
    }
    const sub = { endpoint: 'https://push.example/new', toJSON: () => ({ endpoint: 'https://push.example/new', keys: { p256dh: 'p'.repeat(20), auth: 'a'.repeat(12) } }) };
    const reg = { active: {}, pushManager: { getSubscription: async () => null, subscribe: async () => sub }, showNotification: async () => {} };
    const N = { permission: 'default', requestPermission: async () => (N.permission = 'granted') };
    const had = { fetch: globalThis.fetch, setTimeout: globalThis.setTimeout };
    globalThis.fetch = strictFetch;
    try {
      // no fetch and no setTimeout in env: push.js takes the global ones (the gift page's pushOn and the plaza's 알림 켜기 do the same)
      const r = await subscribePush({ navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/131', serviceWorker: { getRegistration: async () => reg, register: async () => reg, ready: Promise.resolve(reg) } },
        Notification: N, window: { PushManager: function PushManager() {}, matchMedia: () => ({ matches: false }) }, token: () => 'tok-1' });
      assert.equal(r.ok, true, 'ended on, not at "key": ' + r.code);
      assert.deepEqual(sent.map((s) => s.method + ' ' + s.url), ['GET /rt/push/key', 'POST /rt/push']);
    } finally { globalThis.fetch = had.fetch; }
    // the timer goes through the window too
    const src = read('push.js');
    assert.match(src, /send: env\.fetch \|\| \(\(\.\.\.a\) => g\.fetch\(\.\.\.a\)\)/);
    assert.match(src, /later: env\.setTimeout \|\| \(\(f, ms\) => g\.setTimeout\(f, ms\)\)/);
    assert.equal(typeof strictTimeout, 'function');
  });
});

describe('the upgrade sheet never stays busy for good (giftpage.js doorSheet)', () => {
  it('the sign-up races a DOOR_MS timer and then says DOOR.fail with the button back', () => {
    const src = read('giftpage.js');
    assert.match(src, /const DOOR_MS = 10000;/);
    assert.match(src, /const s = await Promise\.race\(\[post\('\/rt\/gift\/' \+ g\.id \+ '\/interest', \{ act: 'door', consent: true \}\), new Promise\(\(r\) => setTimeout\(\(\) => r\(\{ ok: false \}\), DOOR_MS\)\)\]\);\n    if \(!s\.ok\) return again\(s\.error \|\| DOOR\.fail\);/);
  });
  it('the card\'s outline is --muted (4.5:1 and more on the card), its fine line balanced', () => {
    const html = read('gift.html');
    assert.match(html, /\.btn\.door-go \{ min-height: 48px; background: transparent; box-shadow: inset 0 0 0 1px var\(--muted\); color: var\(--text\); \}/);
    assert.match(html, /\.card\.door \.dnote \{ margin-top: 8px; text-align: center; text-wrap: balance; \}/);
    assert.match(html, /\.btn\[aria-busy=true\]:disabled \{ opacity: \.85; cursor: progress; \}/, 'the busy words are read');
  });
});

describe('the film\'s headline sits on a flat band (giftfilm.js)', async () => {
  const { HEAD_Y, HEAD_BAND } = await import('../giftfilm.js');
  const { FILM_SAFE } = await import('../filmrules.js');
  it('from the safe line to below the headline, drawn under the two lines', () => {
    assert.equal(HEAD_BAND[0], FILM_SAFE.top);
    assert.ok(HEAD_BAND[0] < HEAD_Y[0] - 0.015 && HEAD_BAND[1] > HEAD_Y[1] + 0.02, 'covers both lines');
    assert.ok(HEAD_BAND[1] < 0.565, 'above the outro band');
    const src = read('giftfilm.js');
    assert.ok(src.indexOf('g.fillRect(0, H * HEAD_BAND[0]') > 0);
    assert.ok(src.indexOf('g.fillRect(0, H * HEAD_BAND[0]') < src.indexOf("g.fillText('오늘 밤, 뉴욕 타임스퀘어'"));
  });
});

describe('the link card pill keeps off each style\'s own words (crowdart.js JOIN_AT)', async () => {
  const { joinRect, badgeRect, JOIN_AT, joinFont } = await import('../crowdart.js');
  const W = 1200, H = 630, tw = (g) => 7 * joinFont(g) * 1.094; // about "친구 11명 참여" in the pill's type (5 Hangul at 1 em, 2 digits and 2 spaces; 186 px measured at 1200)
  it('friends, paper, poster and the LED board: the top left; poster a little higher', () => {
    for (const cs of ['friends', 'paper', undefined, 'nope']) { const J = joinRect(W, H, 170, { cs, pn: 4 }); assert.ok(J.x < 40 && J.y <= 6, String(cs)); }
    assert.ok(joinRect(W, H, 170, { cs: 'poster' }).y < joinRect(W, H, 170, { cs: 'friends' }).y);
  });
  it('cake: the top right (its ribbon banner is top left), under the ★ 메인 타워 badge at tier 3', () => {
    const g2 = { cs: 'cake', pn: 4, ct: 2 }, g3 = { cs: 'cake', pn: 12, ct: 3 };
    const J2 = joinRect(W, H, tw(g2), g2), J3 = joinRect(W, H, tw(g3), g3), Bd = badgeRect(W, H, 5 * 22);
    assert.ok(J2.x > W / 2 && J2.x + J2.w < W && J2.y < 10);
    assert.ok(J3.y >= Bd.y + Bd.h + 4, 'below the badge');
  });
  it('ticket: under the band, right of "PASSENGER / To.", left of the route', () => {
    const J = joinRect(W, H, 170, { cs: 'ticket', pn: 4 });
    assert.ok(J.y > 90 && J.y + J.h < 175 && J.x > 240 && J.x + J.w < 585, JSON.stringify(J));
  });
  it('pixel: compact at the top left, ending before an 11-letter title starts (x 228 on the card)', () => {
    const g = { cs: 'pixel', pn: 12, ct: 3 };
    assert.equal(JOIN_AT.pixel.compact, true); assert.ok(joinFont(g) < joinFont({ cs: 'friends' }));
    const J = joinRect(W, H, tw(g), g);
    assert.ok(J.x + J.w + 2 < 228, 'clear of STAGE CLEAR / NEW CHAPTER: ' + (J.x + J.w));
  });
});

describe('the 2D way never promises the film before the reveal (ui.js plazaFail, main.js readGb)', () => {
  it('the film\'s words only for a board known to be revealed; else the page alone', () => {
    const ui = read('ui.js'), fail = ui.slice(ui.indexOf('function plazaFail(kind, info = {}) {'), ui.indexOf('function plazaUnfail(only) {'));
    assert.match(fail, /const gbOpen = !!info\.gb && info\.gbOpen === true;/);
    assert.match(fail, /'이 선물 전광판은 아직 공개 전이에요\. 선물 페이지에서 공개까지 남은 시간을 볼 수 있어요\.'/);
    assert.match(fail, /'선물 페이지는 3D 없이 바로 열려요\.'/);
  });
  it('main.js: a board on the plaza list is revealed; the ?gb= board\'s view is read once, only after a failure, never under the hard budget', () => {
    const main = read('main.js');
    assert.match(main, /gbOpen: gb \? \(listedGift\(gb\) \|\| gbOpen\) : undefined/);
    assert.match(main, /if \(!DEEP_GB \|\| gbRead \|\| listedGift\(DEEP_GB\) \|\| net\.budgetHard\) return;/);
    assert.match(main, /gbOpen = !g\.hide && Date\.now\(\) >= revealAt\(g\);\n    ui\.boot\.failInfo\?\.\(failInfo\(\)\);/);
    assert.equal((main.match(/ui\.boot\.fail\(/g) || []).length, 1, 'every failure through bootFail');
  });
});

describe('the landing notes hang off the board\'s corners (index.html)', () => {
  it('p1 under the board left of the caption, p2 over the top edge only', () => {
    const html = read('index.html');
    assert.match(html, /#boot \.hero:has\(\.hpapers\) \{ padding-bottom: 18px; \}/);
    assert.match(html, /#boot \.hpaper\.p1 \{ left: -6px; bottom: 0; transform: rotate\(-3deg\); \}/);
    assert.match(html, /#boot \.hpaper\.p2 \{ right: -6px; top: -28px; transform: rotate\(2\.5deg\); animation-delay: -2\.3s; \}/);
  });
});
