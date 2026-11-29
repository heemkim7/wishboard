// 2026-11-29 (the owner's review): the free films carry 'Wish Board · <host>' just above the bottom fifth of the 9:16 frame, where
// Instagram's and TikTok's own captions and buttons do not cover it; a clean board (a published paid order) has no mark.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BRAND_SAFE, brandText, brandBox, paintBrand, filmMark, brandHost } from '../giftrules.js';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
// A 2D context that keeps what was drawn; a character is 0.6 of the font size wide.
function ctx() {
  const calls = [], g = { font: '', fillStyle: '', textAlign: '', textBaseline: '', calls };
  for (const k of ['save', 'restore', 'beginPath', 'moveTo', 'lineTo', 'arc', 'closePath', 'fill', 'translate']) g[k] = (...a) => calls.push([k, ...a]);
  g.measureText = (t) => ({ width: String(t).length * 0.6 * Number(/(\d+)px/.exec(g.font)[1]) });
  g.fillText = (t, x, y) => calls.push(['fillText', t, x, y, g.font, g.fillStyle]);
  return g;
}

describe('the brand mark on the films', () => {
  it('the words: Wish Board and the host the film is drawn on (www. dropped), or Wish Board alone', () => {
    assert.equal(brandText('studio.wishboard.workers.dev'), 'Wish Board · studio.wishboard.workers.dev');
    assert.equal(brandText('WWW.WishBoard.kr'), 'Wish Board · wishboard.kr');
    assert.equal(brandText(''), 'Wish Board'); assert.equal(brandText(undefined), 'Wish Board');
  });
  it('at 720 x 1280 and 1080 x 1920: clear of the apps\' bottom fifth and top tenth, readable, the same place in both', () => {
    const at = {};
    for (const [W, H] of [[720, 1280], [1080, 1920]]) {
      const b = brandBox(W, H);
      assert.ok(b.bottom <= H * (1 - BRAND_SAFE.bottom), `${W}: its foot ${b.bottom} is above the bottom fifth (${H * 0.8})`);
      assert.ok(b.bottom >= H * 0.75, `${W}: just above it, not up in the picture`);
      assert.ok(b.top >= H * BRAND_SAFE.top);
      assert.ok(b.size >= 18, `${W}: ${b.size}px`); assert.ok(b.size <= W * 0.03, 'small: a mark, not a title');
      assert.equal(b.cx, W / 2, 'centred: the side buttons (right) and the caption (bottom left) leave the middle free');
      at[W] = [b.top / H, b.bottom / H, b.size / W];
    }
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(at[720][i] - at[1080][i]) < 0.003, 'scales with the frame');
    assert.deepEqual([brandBox(720, 1280).size, brandBox(1080, 1920).size], [20, 30]);
  });
  it('paints a dark pill and the words on it; a long host is made smaller to stay inside 90 % of the width', () => {
    const g = ctx(), pill = paintBrand(g, 1080, 1920, 'studio.wishboard.workers.dev', 'Pretendard');
    const t = g.calls.find((c) => c[0] === 'fillText');
    assert.deepEqual(t.slice(1, 3), ['Wish Board · studio.wishboard.workers.dev', 540]); assert.match(t[4], /^700 30px Pretendard$/); assert.equal(t[5], 'rgba(255,255,255,0.88)');
    assert.ok(pill.w <= 1080 * 0.9); assert.ok(pill.y + pill.h <= 1920 * 0.8); assert.ok(g.calls.some((c) => c[0] === 'fill'));
    const long = ctx(), p2 = paintBrand(long, 720, 1280, 'a-very-long-preview-host-name.pages.example.com', 'x');
    assert.ok(p2.w <= 720 * 0.9 + 1, String(p2.w)); assert.match(long.calls.find((c) => c[0] === 'fillText')[4], /^700 1\dpx x$/, 'smaller than 20px');
  });
  it('names the page\'s wb-brand meta (the Worker\'s BRAND_DISPLAY_DOMAIN) when there is one, else location.host', () => {
    const keep = { document: globalThis.document, location: globalThis.location };
    const page = (content) => ({ querySelector: (q) => (q === 'meta[name="wb-brand"]' && content != null ? { getAttribute: () => content } : null) });
    try {
      globalThis.location = { host: 'studio.wishboard.workers.dev' };
      globalThis.document = page(null); assert.equal(brandHost(), 'studio.wishboard.workers.dev');
      globalThis.document = page(''); assert.equal(brandHost(), 'studio.wishboard.workers.dev', 'an empty meta is no brand');
      globalThis.document = page(' WishBoard.KR '); assert.equal(brandHost(), 'wishboard.kr');
      globalThis.document = page('<b>x</b>'); assert.equal(brandHost(), 'studio.wishboard.workers.dev', 'not a host name');
      delete globalThis.document; delete globalThis.location; assert.equal(brandHost(), '');
    } finally { for (const [k, v] of Object.entries(keep)) if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
  });
  it('only on a free film; the drawn film, the plaza video and the real video all draw it from brandHost()', () => {
    assert.equal(filmMark({}), true); assert.equal(filmMark({ clean: 1 }), false);
    // 2026-11-29 (growth plan module 2): the drawn film and the plaza video carry the mark as the channel plate of their bar of lines
    // (giftfilm.js paintTicker, test/film-ticker.test.mjs); the real video keeps the pill
    assert.match(read('giftfilm.js'), /tickerFor\(gift, \{ now: nowOf\(\), look: crowdLook\(gift, \{ motion: true \}\), mark: opts\.watermark !== false && filmMark\(gift\)(, round: plays)? \}\)/);
    assert.match(read('giftfilm.js'), /export function tickerFor\(g, \{ now = Date\.now\(\), look = crowdLook\(g, \{ motion: true \}\), mark = filmMark\(g\), host = brandHost\(\), word = brandWord\(\)(, round = 0)? \} = \{\}\)/);
    assert.match(read('gift.js'), /tickerFor\(g, \{ now: nowMs\(\), mark: filmMark\(g\), host: brandHost\(\) \}\)/);
    const real = read('realvideo.js');
    assert.match(real, /if \(full\) paintWash\(g, W, H\)/);
    assert.match(real, /captionCanvas\(W \/ plate\.w, filmMark\(gift\), W, H\)/);
    assert.match(read('giftfilm.js'), /if \(tick\.mark\) paintWash\(g, W, H, tick\.word\)/);
    assert.match(read('gift.js'), /if \(lines\?\.mark\) paintWash\(c, W, H, lines\.word\)/);
    assert.match(real, /g\.fillText\('AI 합성', x, y\)/, 'AI 합성 stays bottom right on every real video');
    assert.equal(/fillText\('Wish Board'/.test(read('giftfilm.js') + read('gift.js') + real), false, 'no bare mark left');
    // the plaza video's closing words left the bottom fifth too, where the drawn film has them
    assert.match(read('gift.js'), /c\.fillRect\(0, H \* 0\.565, W, H \* 0\.13\)/);
  });
});
