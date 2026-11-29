// The plaza board's share page (/rt/card/<slot>, worker.js cardPage → loadCard → sharepage.js) in the board's own colours (2026-11-29):
// loadCard reads bg_theme in the same one request (one more column) and hands it to sharePage as th; an old row without it, an unknown
// value or a database without the column (PostgREST 400, read again the old way once) gives the gold sign. Nothing else about the page moves.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeEnv, harness } from './reinforce-harness.mjs';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const ROW = { slot_id: 'STREET_8', holder_id: 'guest:abc', holder_name: '힘킴', line1: '우리 가게 이름', line2: '오늘만 아메리카노 1+1', line3: '골목 안 2층', tier: 'C', updated_at: '2026-11-29T00:00:00Z' };
async function page(answer) {
  const orig = globalThis.fetch, origCaches = globalThis.caches, asked = [];
  globalThis.caches = { default: { async match() {}, async put() {}, async delete() { return true; } } };
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('/rest/v1/billboards')) { asked.push(decodeURIComponent(u)); return answer(u); }
    if (u.includes('/rpc/ensure_ref_code')) return json('');
    return json({}, 404);
  };
  try {
    const h = harness(makeEnv());
    const res = await h.call('/rt/card/STREET_8');
    return { status: res.status, html: await res.text(), asked };
  } finally { globalThis.fetch = orig; globalThis.caches = origCaches; }
}

describe('the plaza board share page in its own colours', () => {
  it('reads bg_theme in the same one request and paints the sign in it', async () => {
    const { status, html, asked } = await page(() => json([{ ...ROW, bg_theme: 'neon_pink' }]));
    assert.equal(status, 200);
    const reads = asked.filter((u) => /slot_id=eq\.STREET_8/.test(u));
    assert.equal(reads.length, 1, 'one request for the card: ' + reads.join(' | '));
    assert.match(reads[0], /select=slot_id,holder_id,holder_name,line1,line2,line3,tier,updated_at,bg_theme&/);
    assert.match(html, /<section class="card" aria-label="우리 가게 이름" style="--pa:#ff4fa3;--pb:#ffc2e0;--pg:#3a0d2b">/);
    assert.match(html, /<p class="by"><i>by<\/i> 힘킴<\/p>/);
  });
  it('an old row without it, an empty or unknown or hostile value: the gold sign', async () => {
    for (const bg of [undefined, null, '', 'zzz', '"><script>', 'constructor']) {
      const { html } = await page(() => json([{ ...ROW, ...(bg === undefined ? {} : { bg_theme: bg }) }]));
      assert.match(html, /style="--pa:#ffb020;--pb:#ffe2a8;--pg:#2e1f08"/, String(bg));
      assert.equal(html.includes('<script>"'), false);
    }
  });
  it('a database without the column (400): read once more the old way, the board still shows, in gold', async () => {
    const { html, asked } = await page((u) => (u.includes('bg_theme') ? json({ message: 'column billboards.bg_theme does not exist' }, 400) : json([ROW])));
    const reads = asked.filter((u) => /slot_id=eq\.STREET_8/.test(u));
    assert.equal(reads.length, 2); assert.equal(reads[1].includes('bg_theme'), false);
    assert.match(html, /aria-label="우리 가게 이름" style="--pa:#ffb020;/);
  });
  it('any other failure is not retried (no second request on a 500)', async () => {
    const { asked } = await page(() => json({ message: 'upstream' }, 500));
    assert.equal(asked.filter((u) => /slot_id=eq\.STREET_8/.test(u)).length, 1);
  });
});
