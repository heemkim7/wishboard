// 협동 승격의 그림 (2026-11-29): what a gift board's co-op tier (its view's ct) looks like. crowdart.js decides and paints the overlay (the
// neon frame at 2, the gold 메인 타워 badge at 3) that giftart.js paintGift draws over every card style and the LED board; giftscene.js moves
// fireworks beside the page's tower scene; giftfilm.js adds bursts in the board's colours; the plaza (ts3d/screens.js, timesSquare3d.js)
// carries ct to the screens and sparkles by the nearest such board. A tier-1 board must come out exactly as before.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const V = '?v=' + (read('index.html').match(/main\.js\?v=([^'"]+)/) || [])[1]; // the build query giftart.js imports its modules under

// A canvas whose context records every call (name and arguments) and the words; measureText from the font's px.
function canvas(w = 1024, h = 576) {
  const calls = [], words = [];
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return (s) => ({ width: Array.from(String(s)).length * 0.9 * Number(/([\d.]+)px/.exec(t.font || '')?.[1] || 10), actualBoundingBoxAscent: 20 });
      if (k === 'fillText') return (s, ...a) => { words.push(String(s)); calls.push(['fillText', String(s), ...a]); };
      if (/^create/.test(String(k))) return () => ({ addColorStop() {} });
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray([200, 60, 40, 255]) });
      return (...a) => { calls.push([String(k), ...a.map((x) => (typeof x === 'object' ? '[obj]' : x))]); };
    },
    set(t, k, v) { t[k] = v; calls.push(['=' + String(k), typeof v === 'object' ? '[obj]' : v]); return true; },
  });
  return { width: w, height: h, calls, words, isConnected: true, getContext: () => ctx };
}
globalThis.OffscreenCanvas ??= class { constructor(w, h) { const c = canvas(w, h); this.width = w; this.height = h; this.calls = c.calls; this.getContext = c.getContext; } };
globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} roundRect() {} addPath() {} };

// the film makes its board canvas with document.createElement (no document.fonts: the styles draw at once, as in test/film-ready)
globalThis.document = { createElement: () => canvas() };
const CA = await import('../crowdart.js' + V);
const F = await import('../giftfilm.js' + V);
const { paintGift, paintTierPreview, loadBoard } = await import('../giftart.js');
const { STYLE_KEYS } = await import('../giftrules.js');
const BOARD = { id: 'abcd1234', to: '민지', from: '지수', occ: 'bday', msg: '생일 축하해', n: 2, day: '2026-12-01' };
const strokes = (c) => c.calls.filter((x) => x[0] === 'stroke' || x[0] === 'strokeRect').length;

describe('the tier and the look (crowdart.js)', () => {
  it('crowdTierOf: ct as it comes, 1..3; missing, odd or 0 reads 1', () => {
    for (const [g, t] of [[{}, 1], [null, 1], [{ ct: 0 }, 1], [{ ct: 1 }, 1], [{ ct: 2 }, 2], [{ ct: '3' }, 3], [{ ct: 9 }, 3], [{ ct: 'x' }, 1], [{ ct: 2.7 }, 2]]) assert.equal(CA.crowdTierOf(g), t, JSON.stringify(g));
  });
  it('crowdLook: frame from 2, badge at 3, particles only where the painter moves, never under reduced motion, fewer on a phone', () => {
    const one = CA.crowdLook({ ct: 1 }, { motion: true });
    assert.equal(one.frame, false); assert.equal(one.badge, false); assert.equal(one.lanes, 0);
    const two = CA.crowdLook({ ct: 2, occ: 'cheer' }, { motion: true });
    assert.equal(two.frame, true); assert.equal(two.badge, false); assert.equal(two.hex, CA.CROWD_NEON.cheer); assert.equal(two.lanes, CA.SCENE_FX.high.lanes);
    assert.equal(CA.crowdLook({ ct: 2 }, { motion: false }).lanes, 0, 'a static painter: the frame alone');
    const calm = CA.crowdLook({ ct: 3 }, { motion: true, calm: true });
    assert.equal(calm.frame, true); assert.equal(calm.badge, true); assert.equal(calm.lanes, 0, 'reduced motion: frame and badge only');
    const phone = CA.crowdLook({ ct: 2 }, { motion: true, low: true });
    assert.ok(phone.lanes < two.lanes && phone.sparks < two.sparks);
    const three = CA.crowdLook({ ct: 3, occ: 'love' }, { motion: true });
    assert.equal(three.hex, CA.CROWD_GOLD); assert.equal(three.alt, CA.CROWD_NEON.love, 'tier 3: gold, with the day\'s neon among the bursts');
  });
  it('every day has a neon, none of them the badge\'s gold', async () => {
    const { OCCASIONS } = await import('../giftrules.js');
    for (const k of Object.keys(OCCASIONS)) { assert.match(CA.CROWD_NEON[k] || '', /^#[0-9a-f]{6}$/, k); assert.notEqual(CA.CROWD_NEON[k], CA.CROWD_GOLD, k); }
    assert.equal(CA.neonOf({ occ: 'nope' }), CA.CROWD_NEON.bday);
  });
  it('the particle caps: the page scene at most 3 x 30 sparks a frame, the plaza a few sparks seldom on a phone, none when calm', () => {
    assert.ok(CA.SCENE_FX.high.lanes * CA.SCENE_FX.high.sparks <= 90);
    assert.ok(CA.SCENE_FX.low.lanes * CA.SCENE_FX.low.sparks <= 40);
    assert.equal(CA.crowdSparks('high', true), null);
    const low = CA.crowdSparks('low'), high = CA.crowdSparks('high'), med = CA.crowdSparks('medium');
    assert.ok(low.n <= 16 && low.every >= 12, 'a phone: a handful, seldom');
    assert.ok(high.n <= 40 && high.every >= 5 && med.n <= high.n && med.every >= high.every);
    assert.equal(CA.crowdSparks('ultra'), CA.PLAZA_FX.low, 'an unknown tier is treated as a phone');
    assert.equal(CA.crowdSparks('high'), CA.crowdSparks('high'), 'a fixed table: nothing made per call');
  });
  it('burstAt: lanes evenly apart, each lit for its life then dark, the same at the same time', () => {
    const o = {};
    const a = CA.burstAt(3.3, 0, 3, o); assert.equal(a, o, 'written into the object it is given');
    for (let t = 0; t < 10; t += 0.37) for (let i = 0; i < 3; i++) {
      const b = CA.burstAt(t, i, 3); assert.ok(b.age >= 0 && b.age < CA.SCENE_FX.period); assert.equal(b.on, b.age < CA.SCENE_FX.life);
      assert.deepEqual(CA.burstAt(t, i, 3), b);
    }
    const ages = [0, 1, 2].map((i) => CA.burstAt(5, i, 3).age);
    assert.ok(new Set(ages.map((x) => x.toFixed(3))).size === 3, 'apart');
  });
  it('the localhost ?ct= switch: raises every board on localhost only, never on the public site', async () => {
    const was = globalThis.location;
    try {
      globalThis.location = { hostname: 'localhost', search: '?ct=3' };
      assert.equal((await import('../crowdart.js?force=local')).crowdTierOf({}), 3);
      globalThis.location = { hostname: 'studio.wishboard.workers.dev', search: '?ct=3' };
      assert.equal((await import('../crowdart.js?force=public')).crowdTierOf({}), 1);
      globalThis.location = { hostname: '127.0.0.1', search: '?ct=7' };
      assert.equal((await import('../crowdart.js?force=odd')).crowdTierOf({ ct: 2 }), 2, 'only 2 or 3');
    } finally { if (was === undefined) delete globalThis.location; else globalThis.location = was; }
  });
});

describe('the overlay on every board (giftart.js paintGift)', () => {
  it('tier 1 draws exactly what it drew before: the same calls with ct missing, 1, or 0', () => {
    const a = canvas(), b = canvas(), c = canvas();
    paintGift(a, BOARD); paintGift(b, { ...BOARD, ct: 1 }); paintGift(c, { ...BOARD, ct: 0 });
    assert.deepEqual(b.calls, a.calls); assert.deepEqual(c.calls, a.calls);
    assert.equal(CA.paintCrowd(canvas(), BOARD), 1);
  });
  it('tier 2: the neon frame (strokes in the day\'s neon), no badge; tier 3: the gold frame and the 메인 타워 badge', () => {
    const one = canvas(), two = canvas(), three = canvas();
    paintGift(one, BOARD); paintGift(two, { ...BOARD, ct: 2 }); paintGift(three, { ...BOARD, ct: 3 });
    assert.ok(strokes(two) >= strokes(one) + 4, 'four strokes of the tube');
    assert.ok(two.calls.some((x) => x[0] === '=strokeStyle' && x[1] === CA.CROWD_NEON.bday));
    assert.equal(two.words.includes(CA.BADGE_TEXT), false);
    assert.ok(three.words.includes(CA.BADGE_TEXT));
    assert.ok(three.calls.some((x) => x[0] === '=strokeStyle' && x[1] === CA.CROWD_GOLD));
    assert.equal(two.calls.some((x) => x[0] === '=shadowBlur'), false, 'flat strokes, no blur (cheap on 68 screens)');
  });
  it('the frame and the badge on all six styles and every size the board is drawn at', async () => {
    for (const k of STYLE_KEYS) {
      assert.ok(await loadBoard(k), k);
      for (const [W, H] of [[1024, 576], [512, 288], [384, 216], [1200, 630]]) {
        const c = canvas(W, H); paintGift(c, { ...BOARD, cs: k, ct: 3 });
        assert.ok(c.words.includes(CA.BADGE_TEXT), `${k} ${W}x${H}`);
        assert.ok(c.words.filter((w) => w === CA.BADGE_TEXT).length === 1);
        // the overlay comes last: after the style's own drawing
        const last = c.calls.map((x) => x[1]).lastIndexOf(CA.BADGE_TEXT), lastOther = c.calls.findLastIndex((x) => x[0] === 'fillText' && x[1] !== CA.BADGE_TEXT);
        assert.ok(last > lastOther, k + ': over the style');
      }
    }
  });
  it('the frame keeps to the outer edge (the styles\' margin) and the badge stays inside the board, top right', () => {
    for (const [W, H] of [[1024, 576], [512, 288], [384, 216], [1200, 630]]) {
      const k = Math.min(W / 1024, H / 576), t = Math.max(2, CA.FRAME.t * k), e = t * 0.5 + Math.max(1, 2 * k), inner = e + t * 1.3;
      assert.ok(inner <= Math.min(W, H) * 0.04, `${W}x${H}: the glow reaches ${inner.toFixed(1)} px in`);
      const B = CA.badgeRect(W, H, 4 * 0.9 * 24 * k);
      assert.ok(B.x > W / 2 && B.x + B.w <= W && B.y >= 0 && B.y + B.h <= H * 0.12, `${W}x${H} badge ${JSON.stringify(B)}`);
      // phone check 2026-11-29: it ends above the LED board's day label (its top about 51 at 1024) and the ticket style's number
      assert.ok(B.y + B.h <= 42 * k + 1, `${W}x${H}: the badge ends at ${B.y + B.h}`);
    }
  });
  it('paintTierPreview: the board at that tier, a veil and a padlock when locked, none when open', () => {
    const shut = canvas(), open = canvas();
    paintTierPreview(shut, BOARD, 3); paintTierPreview(open, BOARD, 3, { locked: false });
    assert.ok(shut.words.includes(CA.BADGE_TEXT) && open.words.includes(CA.BADGE_TEXT));
    assert.ok(shut.calls.some((x) => x[0] === '=fillStyle' && /rgba\(0,0,0,0\.5/.test(x[1])), 'the veil');
    assert.equal(open.calls.some((x) => x[0] === '=fillStyle' && /rgba\(0,0,0,0\.5/.test(x[1])), false);
    const two = canvas(); paintTierPreview(two, BOARD, 2); assert.equal(two.words.includes(CA.BADGE_TEXT), false);
    assert.match(read('giftart.js'), /export function paintTierPreview\(/);
    assert.equal(/paintTierPreview/.test(read('giftpage.js')), false, 'not wired into the page here (module 1a builds the progress card)');
  });
});

describe('fireworks beside the page\'s tower scene (giftscene.js)', () => {
  it('paintBursts draws outside the board (an even-odd clip round it) and at most lanes x sparks squares a frame', () => {
    const c = canvas(), R = { x: 100, y: 60, w: 600, h: 338 }, look = CA.crowdLook({ ct: 2 }, { motion: true });
    let most = 0;
    for (let t = 0; t < 6; t += 0.21) {
      c.calls.length = 0;
      CA.paintBursts(c.getContext(), t, R, look, 1024, 576, 12);
      const clip = c.calls.find((x) => x[0] === 'clip'); assert.deepEqual(clip, ['clip', 'evenodd']);
      assert.ok(c.calls.some((x) => x[0] === 'rect' && x[1] === R.x - 12 && x[2] === R.y - 12 && x[3] === R.w + 24 && x[4] === R.h + 24), 'the board is cut out');
      const sq = c.calls.filter((x) => x[0] === 'fillRect').length; most = Math.max(most, sq);
      assert.ok(sq <= look.lanes * look.sparks);
      if (sq) assert.ok(c.calls.some((x) => x[0] === 'stroke'), 'each lit burst has its streaks (phone check: 1 px specks read as nothing)');
    }
    assert.ok(most > 0, 'something is lit');
    assert.equal(CA.paintBursts(c.getContext(), 1, R, CA.crowdLook({ ct: 1 }, { motion: true }), 1024, 576), 0, 'tier 1: none');
  });
  it('a tier-2 board moves on requestAnimationFrame; tier 1, a dropped canvas and reduced motion stop it', async () => {
    const queue = []; let calm = false;
    globalThis.requestAnimationFrame = (f) => { queue.push(f); return queue.length; };
    globalThis.matchMedia = (q) => ({ matches: /reduced-motion/.test(q) ? calm : false });
    try {
      const S = await import('../giftscene.js' + V); // the module giftart.js uses
      const { paintStreet } = await import('../giftart.js');
      const page = canvas();
      paintStreet(page, { ...BOARD, ct: 2 });
      assert.equal(S.movingScenes(), 1); assert.equal(queue.length, 1, 'one loop');
      paintStreet(page, { ...BOARD, ct: 2 }); assert.equal(queue.length, 1, 'a repaint does not start a second loop');
      page.calls.length = 0; queue.shift()(1000);
      assert.ok(page.calls.some((x) => x[0] === '=globalCompositeOperation' && x[1] === 'copy'), 'the kept scene is copied back');
      assert.ok(page.calls.some((x) => x[0] === 'fillRect'), 'and the bursts drawn over it');
      assert.equal(page.words.length, 0, 'no words on the page canvas');
      assert.equal(queue.length, 1, 'the next frame is asked for');
      paintStreet(page, BOARD); assert.equal(S.movingScenes(), 0, 'tier 1 again: stopped');
      queue.shift()(1100); assert.equal(queue.length, 0, 'nothing left to move: the loop ends');
      const gone = canvas(); paintStreet(gone, { ...BOARD, ct: 3 }); queue.shift()(1200); gone.isConnected = false; queue.shift()(1300);
      assert.equal(S.movingScenes(), 0, 'a canvas the page dropped is forgotten'); assert.equal(queue.length, 0);
      calm = true; const still = canvas(); paintStreet(still, { ...BOARD, ct: 3 });
      assert.equal(S.movingScenes(), 0); assert.equal(queue.length, 0, 'reduced motion: no loop');
      assert.equal(still.calls.some((x) => x[0] === 'clip' && x[1] === 'evenodd'), false, 'and no bursts at all');
      assert.ok(still.calls.some((x) => x[0] === '=strokeStyle' && x[1] === CA.CROWD_GOLD), 'the neon round the bezel stays');
    } finally { delete globalThis.requestAnimationFrame; delete globalThis.matchMedia; }
  });
  it('no timers in the scene; the board itself is still one straight drawImage', () => {
    const scene = read('giftscene.js');
    assert.equal(/setInterval|setTimeout/.test(scene), false);
    assert.equal((scene.match(/fillText\(/g) || []).length, 1, 'the one fillText is still the ticker');
  });
});

describe('the 15 s film (giftfilm.js)', () => {
  it('crowdBursts: none at tier 1, FILM_CROWD at 2 and 3, in the board\'s colours, all inside the film after the camera arrives', () => {
    assert.deepEqual(F.crowdBursts('abcd1234', CA.crowdLook({ ct: 1 }, { motion: true })), []);
    for (const ct of [2, 3]) {
      const look = CA.crowdLook({ ct, occ: 'pass' }, { motion: true }), b = F.crowdBursts('abcd1234', look);
      assert.equal(b.length, F.FILM_CROWD[ct]);
      for (const s of b) { assert.ok(s.t0 >= 7.4 && s.t0 + 2.2 <= 15.2, String(s.t0)); assert.ok([look.hex, look.alt].includes(s.c)); assert.ok(s.n <= 80); }
      assert.deepEqual(F.crowdBursts('abcd1234', look), b, 'seeded: the same film each time');
    }
  });
  it('a tier-1 film draws the very same frames; tier 2 adds the neon round the board and more bursts', () => {
    const frame = (g, t) => { const c = canvas(720, 1280); F.createFilm(c, g).draw(t); return c.calls; };
    for (const t of [2, 9.5, 12.4]) assert.deepEqual(frame({ ...BOARD, ct: 1 }, t), frame(BOARD, t), 't ' + t);
    const one = frame(BOARD, 12.4), two = frame({ ...BOARD, ct: 2 }, 12.4);
    assert.ok(two.filter((x) => x[0] === 'fillRect').length > one.filter((x) => x[0] === 'fillRect').length + 40, 'more sparks');
    assert.ok(two.some((x) => x[0] === '=strokeStyle' && x[1] === CA.CROWD_NEON.bday), 'the neon round the board');
    assert.equal(one.some((x) => x[0] === 'strokeRect'), false);
  });
});

describe('the plaza (ts3d/screens.js, timesSquare3d.js)', () => {
  const screens = read('ts3d/screens.js'), plaza = read('timesSquare3d.js');
  it('the world list\'s ct reaches the screens: cleaned, in the list\'s signature, on the tower too', () => {
    assert.match(screens, /const giftClean = [^\n]*ct: crowdTierOf\(g\)/);
    assert.match(screens, /\[g\.id, g\.n, g\.msg, g\.to, g\.th, g\.cs, g\.ct\]/, 'a tier change repaints');
    assert.match(screens, /function paintTower[\s\S]*?gifts\.get\(String\(e\.id\)\)\?\.ct[\s\S]*?paintGift\(b\.canvas, ct > 1 \? \{ \.\.\.e, ct \} : e\)/);
    assert.match(screens, /crowdNear,/, 'exported for the sparkles');
  });
  it('the sparkles: on the crowdSparks cadence after boards.update, through burst() (FIREWORK\'s cap), never under reduced motion', () => {
    const at = plaza.indexOf('boards.update(dt, camera.position);'), step = plaza.indexOf('crowdStep(dt);');
    assert.ok(at > 0 && step > at && step - at < 80);
    const from = plaza.indexOf('function crowdStep(dt)'), body = plaza.slice(from, plaza.indexOf('\n  }\n', from));
    assert.match(body, /crowdSparks\(quality, calm\.matches\)/);
    assert.match(body, /if \(!plan \|\| crowdAcc < plan\.every\) return;/, 'nothing between bursts');
    assert.match(body, /burst\(at, [^)]*plan\.n, plan\.power\)/);
    assert.equal(/new THREE\./.test(body), false, 'nothing made in the step');
  });
});
