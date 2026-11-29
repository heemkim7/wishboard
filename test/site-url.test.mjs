// The public address in one place (2026-11-29): plaza-account.js SITE_DEFAULT / publicSite / brandDomain, the PUBLIC_SITE_URL and
// BRAND_DISPLAY_DOMAIN vars in wrangler.jsonc, the static pages that carry the default, and worker.js sitePage, which rewrites those pages
// only when the var says another address (and only reaches them once they are in run_worker_first).
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'cloudflare:workers') return { url: new URL('./cf-stub.mjs', import.meta.url).href, shortCircuit: true };
    return next(specifier, context);
  },
});
globalThis.WebSocketRequestResponsePair = class { constructor(req, res) { this.req = req; this.res = res; } };

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const A = await import('../plaza-account.js');
const W = await import('../worker.js'), worker = W.default;
const { SITE_DEFAULT, OG_IMAGE } = A;
const STATIC = ['index.html', 'gift.html', 'discover.html', 'ads.html', 'robots.txt', 'sitemap.xml'];
// wrangler.jsonc without its own-line // comments (none of its values hold one)
const wrangler = () => JSON.parse(read('wrangler.jsonc').split(/\r?\n/).filter((l) => !/^\s*\/\//.test(l)).join('\n'));

describe('the public address rules (plaza-account.js)', () => {
  it('reads an http(s) origin and nothing else', () => {
    assert.equal(A.siteOrigin('https://wishboard.example/some/path?x=1'), 'https://wishboard.example');
    assert.equal(A.siteOrigin('http://localhost:8787/'), 'http://localhost:8787');
    for (const bad of ['', null, undefined, 'javascript:alert(1)', 'data:text/html,x', 'ftp://x.example', 'wishboard.example', 'https://u:p@x.example']) assert.equal(A.siteOrigin(bad), '', String(bad));
  });
  it('publicSite: the var, else the request\'s own origin, else the default; brandDomain: the var when it is a host, else that site\'s host', () => {
    assert.equal(A.publicSite({ PUBLIC_SITE_URL: 'https://wishboard.example/' }, 'https://studio.wishboard.workers.dev/g/x'), 'https://wishboard.example');
    assert.equal(A.publicSite({}, 'https://sq.example/g/x'), 'https://sq.example');
    assert.equal(A.publicSite({ PUBLIC_SITE_URL: 'nonsense' }, 'https://sq.example/'), 'https://sq.example');
    assert.equal(A.publicSite(undefined), SITE_DEFAULT);
    assert.equal(A.brandDomain({ PUBLIC_SITE_URL: 'https://wishboard.example' }), 'wishboard.example');
    assert.equal(A.brandDomain({ PUBLIC_SITE_URL: 'https://wishboard.example', BRAND_DISPLAY_DOMAIN: ' WishBoard.KR ' }), 'wishboard.kr');
    assert.equal(A.brandDomain({ BRAND_DISPLAY_DOMAIN: '<b>x</b>' }, 'https://sq.example/'), 'sq.example');
    assert.equal(A.brandDomain({}), new URL(SITE_DEFAULT).host);
  });
  it('SITE is the page\'s own origin in a browser and the default with no DOM', async () => {
    assert.equal(A.SITE, SITE_DEFAULT + '/'); // node: no location
    const keep = globalThis.location;
    try {
      globalThis.location = { origin: 'https://wishboard.example', host: 'wishboard.example' };
      const B = await import('../plaza-account.js?browser');
      assert.equal(B.SITE, 'https://wishboard.example/');
      assert.equal(B.handoverHref('t1', 'google'), 'https://wishboard.example/?handover=t1&autologin=google');
      globalThis.location = { origin: 'null' };
      assert.equal((await import('../plaza-account.js?file')).SITE, SITE_DEFAULT + '/', 'a file: page falls back');
    } finally { if (keep === undefined) delete globalThis.location; else globalThis.location = keep; }
  });
  it('no client file names the address itself: plaza-account.js holds it, ui.js draws SITE', () => {
    for (const f of ['ui.js', 'share.js', 'giftfilm.js', 'gift.js', 'realvideo.js', 'giftpage.js', 'giftsrv.js', 'teamsrv.js', 'sharepage.js', 'worker.js', 'main.js', 'landing.js'])
      assert.equal(read(f).includes('wishboard.workers.dev'), false, f);
    assert.equal((read('plaza-account.js').match(/studio\.wishboard\.workers\.dev/g) || []).length, 1, 'once, in SITE_DEFAULT');
    assert.match(read('ui.js'), /g\.fillText\(SITE\.replace\(\/\\\/\+\$\/, ''\), 540, 1280\)/);
    for (const f of ['worker.js', 'giftsrv.js', 'teamsrv.js', 'share.js']) assert.equal(/og\.jpg\?v=/.test(read(f)), false, f + ' uses OG_IMAGE');
  });
});

describe('wrangler.jsonc and the static pages', () => {
  it('PUBLIC_SITE_URL is the address the static pages carry; BRAND_DISPLAY_DOMAIN is empty (its host) or a host', () => {
    const w = wrangler();
    assert.equal(A.siteOrigin(w.vars.PUBLIC_SITE_URL), w.vars.PUBLIC_SITE_URL.replace(/\/+$/, ''), 'a bare origin');
    assert.equal(w.vars.PUBLIC_SITE_URL, SITE_DEFAULT, 'moving the domain: see the next test');
    assert.ok(w.vars.BRAND_DISPLAY_DOMAIN === '' || /^[a-z0-9.-]+$/.test(w.vars.BRAND_DISPLAY_DOMAIN));
  });
  it('while the vars are the default the static pages never reach the Worker; once they are not, run_worker_first must list SITE_PAGES', () => {
    const w = wrangler(), first = w.assets.run_worker_first, moved = W.siteMoved(w.vars);
    assert.ok(first.includes('/admin*'), 'the operator screen\'s gate stays');
    if (moved) for (const p of A.SITE_PAGES) assert.ok(first.includes(p), p + ' must reach the Worker to carry ' + w.vars.PUBLIC_SITE_URL);
    else for (const p of A.SITE_PAGES) assert.equal(first.includes(p), false, p + ': no Worker call per page view while nothing needs rewriting');
    assert.equal(A.SITE_PAGES.some((p) => p.startsWith('/admin') || p.startsWith('/rt/')), false);
    assert.equal(W.siteMoved({ PUBLIC_SITE_URL: SITE_DEFAULT, BRAND_DISPLAY_DOMAIN: '' }), false);
    assert.equal(W.siteMoved({}), false);
    assert.equal(W.siteMoved({ PUBLIC_SITE_URL: 'https://wishboard.example' }), true);
    assert.equal(W.siteMoved({ BRAND_DISPLAY_DOMAIN: 'wishboard.kr' }), true);
  });
  it('every absolute address of ours in the static pages is SITE_DEFAULT, and their link picture is OG_IMAGE', () => {
    for (const f of STATIC) {
      const t = read(f), ours = [...t.matchAll(/https?:\/\/[a-z0-9.-]*wishboard[a-z0-9.-]*/gi)].map((m) => m[0]);
      assert.ok(ours.length > 0, f); assert.deepEqual([...new Set(ours)], [SITE_DEFAULT], f);
      for (const m of t.matchAll(/og\.jpg(\?v=\d+)?/g)) assert.equal('/' + m[0], OG_IMAGE, f);
    }
    assert.equal((read('index.html').match(new RegExp(OG_IMAGE.replace(/[.?]/g, '\\$&'), 'g')) || []).length, 4, 'og:image, secure_url, twitter:image, JSON-LD');
  });
});

describe('worker.js sitePage', () => {
  const html = read('index.html'), robots = read('robots.txt');
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  const envOf = (vars, assets) => ({ ...vars, ASSETS: { fetch: async (req) => assets(req) },
    METER: { idFromName: (n) => n, get: () => new Proxy({}, { get: () => async () => ({ l: 0, lvl: 0 }) }) }, ROOM: { idFromName: (n) => n, get: () => ({}) } });
  const page = (req) => { const p = new URL(req.url).pathname;
    if (p === '/robots.txt') return new Response(robots, { headers: { 'content-type': 'text/plain; charset=utf-8', etag: '"r1"', 'cache-control': 'public, max-age=0, must-revalidate' } });
    if (p === '/gone') return new Response('nope', { status: 404, headers: { 'content-type': 'text/html' } });
    if (req.headers.get('if-none-match') === '"i1"') return new Response(null, { status: 304, headers: { etag: '"i1"' } });
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', etag: '"i1"', 'cache-control': 'public, max-age=0, must-revalidate' } }); };
  const get = (env, path, init) => worker.fetch(new Request('https://studio.wishboard.workers.dev' + path, init), env, ctx);

  it('the default vars: the asset answer as it is (the same object, nothing read)', async () => {
    let sent = null;
    const env = envOf({ PUBLIC_SITE_URL: SITE_DEFAULT, BRAND_DISPLAY_DOMAIN: '' }, (req) => (sent = page(req)));
    const res = await get(env, '/');
    assert.equal(res, sent); assert.equal(res.headers.get('etag'), '"i1"'); assert.equal(res.bodyUsed, false);
  });
  it('another address: canonical, og:url, og:image, JSON-LD, robots and the brand meta name it; the ETag goes, cache-control stays', async () => {
    const env = envOf({ PUBLIC_SITE_URL: 'https://wishboard.example', BRAND_DISPLAY_DOMAIN: '' }, page);
    for (const p of ['/', '/index.html', '/gift', '/discover', '/ads']) {
      const res = await get(env, p), t = await res.text();
      assert.equal(res.status, 200, p); assert.equal(res.headers.get('etag'), null, p); assert.equal(res.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
      assert.equal(t.includes(SITE_DEFAULT), false, p);
      assert.match(t, /<link rel="canonical" href="https:\/\/wishboard\.example\/" \/>/);
      assert.match(t, /<meta property="og:image" content="https:\/\/wishboard\.example\/og\.jpg\?v=6" \/>/);
      assert.match(t, /"url":"https:\/\/wishboard\.example\/"/);
      assert.match(t, /<meta name="wb-brand" content="wishboard\.example" \/>\r?\n<meta name="wb-mark" content="Wish Board" \/>\r?\n<\/head>/); // the films' words too (BRAND_WATERMARK_TEXT, 2026-11-29)
    }
    const r = await get(env, '/robots.txt'), rt = await r.text();
    assert.match(rt, /^Sitemap: https:\/\/wishboard\.example\/sitemap\.xml$/m); assert.equal(rt.includes('wb-brand'), false);
    assert.equal((await get(env, '/gone')).status, 404);
    assert.equal((await get(env, '/', { headers: { 'if-none-match': '"i1"' } })).status, 304, 'a 304 passes through untouched');
    const head = await get(env, '/', { method: 'HEAD' }); assert.equal(head.status, 200); assert.equal(await head.text(), '');
    const brand = await (await get(envOf({ PUBLIC_SITE_URL: SITE_DEFAULT, BRAND_DISPLAY_DOMAIN: 'wishboard.kr' }, page), '/')).text();
    assert.match(brand, /<meta name="wb-brand" content="wishboard\.kr" \/>/); assert.ok(brand.includes(SITE_DEFAULT + '/og.jpg'), 'only the brand moved');
  });
  it('/admin is never one of those pages: without a session it is still the login page', async () => {
    const env = envOf({ PUBLIC_SITE_URL: 'https://wishboard.example', ADMIN_KEY: 'admin-test-key-123' }, () => new Response('<html><head></head>secret admin</html>', { headers: { 'content-type': 'text/html' } }));
    const t = await (await get(env, '/admin')).text();
    assert.equal(t.includes('secret admin'), false); assert.match(t, /운영자 로그인/);
  });
});
