// 협동 승격의 그림 (2026-11-29, the owner: "추천대로 구현진행"): what a gift board's co-op tier (the view's ct, crowdrules.js crowdTier of its
// participants pn) looks like wherever the board is drawn. The rules (who counts, when a tier opens) are crowdrules.js and the Worker's; this
// module only paints, so it reads ct as it comes and never counts anybody itself.
//   tier 1  the ordinary board, untouched (nothing here draws: every painter's tier-1 output is what it was before)
//   tier 2  a neon frame round the board in the day's neon (CROWD_NEON), and fireworks where the painter moves (the page's tower scene,
//           the 15 s film, the 3D plaza); a painter that draws once (thumbnails, the link card's JPEG) gets the frame alone
//   tier 3  the frame in gold, the gold "★ 메인 타워" badge in the top right corner, gold among the fireworks
// One overlay for every card style (paintCrowd, drawn by giftart.js paintGift after any of the six styles or the LED board), so a new
// style gets it for free and the styles' own art (and boards/headline.js's big line B) is never touched. The frame keeps to the outer
// edge of the board (FRAME.t), where every style keeps a margin, and is drawn as three flat strokes, not a blur: cheap on a phone and on
// the 68 plaza screens, the same on every browser.
// The fireworks here are a pure function of time (burstAt), so the page's scene (giftscene.js) can redraw them each frame with no
// allocation, and the plaza's sparkles (crowdSparks) are a fixed table by graphics tier. prefers-reduced-motion: frame and badge only.
// Pure apart from the canvas it is handed: no DOM, no network. A debug switch for a capture pass: ?ct=2 or ?ct=3 on localhost / 127.0.0.1
// only raises every board's tier on this device (crowdTierOf); it does nothing on the public site.
import { crowdJoinText } from './crowdrules.js'; // the link card's 친구 N명 참여 (2026-11-29): Worker-bundled, so no query

export const CROWD_SANS = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
// The neon by day (giftrules.js OCCASIONS keys): bright, saturated, and never the badge's gold, so tier 2 and tier 3 read apart.
export const CROWD_NEON = Object.freeze({
  bday: '#ff3d9a', anniv: '#ff6fd8', love: '#ff4f7a', pass: '#39f58a', grad: '#b84dff', cheer: '#3fe6ff', just: '#5effc8', thanks: '#8fd0ff', me: '#c86bff',
});
export const CROWD_GOLD = '#ffcf5a';
export const FRAME = Object.freeze({ t: 9, r: 16 }); // the frame's core width and corner radius at 1024 x 576 (scaled with the canvas)
// The page scene's fireworks (giftscene.js): concurrent lanes and sparks per burst by device, one burst per lane every period s.
export const SCENE_FX = Object.freeze({ high: Object.freeze({ lanes: 3, sparks: 30 }), low: Object.freeze({ lanes: 2, sparks: 20 }), period: 1.7, life: 1.35 });
// The 3D plaza's sparkle near the nearest tier-2+ board (timesSquare3d.js): one small burst every `every` s within `reach` m of the
// camera, n sparks at power (camrig.js-style burst). low is a phone: a few sparks, seldom.
export const PLAZA_FX = Object.freeze({
  high: Object.freeze({ every: 6, reach: 110, n: 34, power: 0.5 }),
  medium: Object.freeze({ every: 8, reach: 90, n: 26, power: 0.45 }),
  low: Object.freeze({ every: 14, reach: 60, n: 14, power: 0.4 }),
});

// The localhost switch (read once): 0 when absent or on any other host.
const FORCE = (() => {
  try {
    const L = globalThis.location; if (!L || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(String(L.hostname || ''))) return 0;
    const v = Number(new URLSearchParams(String(L.search || '')).get('ct')); return v === 2 || v === 3 ? v : 0;
  } catch { return 0; }
})();
/** A board's tier from its view (ct, 1..3; missing or odd: 1), raised by the localhost ?ct= switch. */
export function crowdTierOf(g) {
  const n = Math.floor(Number(g?.ct) || 1);
  return Math.max(FORCE, Math.min(3, Math.max(1, n)));
}
export const neonOf = (g) => CROWD_NEON[g?.occ] || CROWD_NEON.bday;

/**
 * What a painter draws for board g. o: { motion: the painter animates (the scene, the film), calm: prefers-reduced-motion, low: a phone }.
 * -> { tier, frame, badge, hex: the frame's colour, alt: the second colour of the fireworks, lanes, sparks } (lanes 0: no particles).
 */
export function crowdLook(g, { motion = false, calm = false, low = false } = {}) {
  const tier = crowdTierOf(g), neon = neonOf(g);
  const fx = tier >= 2 && motion && !calm ? (low ? SCENE_FX.low : SCENE_FX.high) : null;
  return { tier, frame: tier >= 2, badge: tier >= 3, hex: tier >= 3 ? CROWD_GOLD : neon, alt: tier >= 3 ? neon : CROWD_GOLD, lanes: fx ? fx.lanes : 0, sparks: fx ? fx.sparks : 0 };
}
/** The plaza's sparkle plan for a graphics tier, or null (reduced motion). A fixed table: nothing is made per frame. */
export function crowdSparks(quality, calm = false) {
  if (calm) return null;
  return PLAZA_FX[quality] || PLAZA_FX.low;
}
/** The prefers-reduced-motion setting here (false where there is no matchMedia). */
export function calmNow() { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } }

function rrect(c, x, y, w, h, r) {
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); // an older browser: square corners
}
// A four-pointed sparkle at (x, y), radius r.
function twinkle(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.22, y - r * 0.22); c.lineTo(x + r, y); c.lineTo(x + r * 0.22, y + r * 0.22);
  c.lineTo(x, y + r); c.lineTo(x - r * 0.22, y + r * 0.22); c.lineTo(x - r, y); c.lineTo(x - r * 0.22, y - r * 0.22); c.closePath(); c.fill();
}
// A five-pointed star centred at (x, y), outer radius r.
function star(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); }
  c.closePath(); c.fill();
}

/** The badge's rectangle on a W x H board: the top right corner, over the frame. -> { x, y, w, h } (w for the words at that size). */
// 2026-11-29 (phone check): 38 tall at 3 down (was 44 at 5), so it clears the ticket style's number and the LED board's day label
// under it; it sits on the frame's tube like a sticker on the corner.
export const BADGE = Object.freeze({ h: 38, y: 3, pad: 14, font: 21, right: 22 });
// cs 'pixel' (2026-11-29, owner "추천대로"): the bottom right instead, since its big title (STAGE CLEAR) runs into the top right corner.
export const BADGE_LOW = Object.freeze(['pixel']);
export function badgeRect(W, H, textW, cs = '') {
  const k = Math.min(W / 1024, H / 576), h = Math.round(BADGE.h * k), pad = BADGE.pad * k, s = h * 0.5;
  const w = Math.round(pad * 2 + s + 7 * k + textW), low = BADGE_LOW.includes(String(cs || ''));
  return { x: Math.round(W - w - BADGE.right * k), y: low ? Math.round(H - h - (BADGE.y + 14) * k) : Math.round(BADGE.y * k), w, h };
}
export const BADGE_TEXT = '메인 타워';

/**
 * The tier's overlay on a board already drawn on canvas (giftart.js paintGift calls it after the style or the LED board). Tier 1 draws
 * nothing at all. -> the tier.
 */
export function paintCrowd(canvas, g = {}) {
  const L = crowdLook(g);
  if (!L.frame) return L.tier;
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, k = Math.min(W / 1024, H / 576);
  const t = Math.max(2, FRAME.t * k), r = FRAME.r * k, e = t * 0.5 + Math.max(1, 2 * k);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over'; c.lineJoin = 'round';
  // the neon: a wide faint stroke, a narrower brighter one, the tube itself, its white-hot core
  for (const [lw, a, col] of [[t * 2.6, 0.16, L.hex], [t * 1.5, 0.38, L.hex], [t * 0.7, 1, L.hex], [Math.max(1, t * 0.2), 0.85, '#ffffff']]) {
    c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = lw; rrect(c, e, e, W - 2 * e, H - 2 * e, r); c.stroke();
  }
  // a sparkle on each corner of the tube
  c.globalAlpha = 1; c.fillStyle = '#ffffff';
  for (const [x, y] of [[e, e], [W - e, e], [e, H - e], [W - e, H - e]]) twinkle(c, x, y, t * 1.5);
  if (L.badge) {
    c.font = `900 ${Math.max(9, Math.round(BADGE.font * k))}px ${CROWD_SANS}`;
    const B = badgeRect(W, H, c.measureText(BADGE_TEXT).width, g.cs), s = B.h * 0.5, P = BADGE.pad * k;
    c.fillStyle = '#5a3700'; rrect(c, B.x - 2 * k, B.y - 2 * k, B.w + 4 * k, B.h + 4 * k, (B.h + 4 * k) / 2); c.fill(); // a dark rim so it reads on any style
    c.fillStyle = CROWD_GOLD; rrect(c, B.x, B.y, B.w, B.h, B.h / 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(B.x + B.h * 0.4, B.y + 3 * k, B.w - B.h * 0.8, Math.max(1, 2 * k)); // a flat highlight line
    c.fillStyle = '#2a1700';
    star(c, B.x + P + s / 2, B.y + B.h / 2, s * 0.55);
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(BADGE_TEXT, B.x + P + s + 7 * k, B.y + B.h / 2 + 1 * k);
  }
  c.restore();
  return L.tier;
}

// ---- fireworks as a function of time --------------------------------------------------------------------------------------------
// A tiny integer hash -> 0..1 (no generator state, so any frame can be drawn alone).
const hash01 = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
/** Lane i of n at time t (s): { j: the burst's number, age (s), on: whether it is lit } into out (reused). */
export function burstAt(t, i, n, out = { j: 0, age: 0, on: false }) {
  const P = SCENE_FX.period, u = Math.max(0, t) + (i * P) / Math.max(1, n);
  out.j = Math.floor(u / P); out.age = u - out.j * P; out.on = out.age < SCENE_FX.life;
  return out;
}
const LANE = { j: 0, age: 0, on: false };
/**
 * The page scene's fireworks at time t (s) on context c, outside rect R (the board and its bezel b: never over the words). look: crowdLook
 * with lanes > 0. Burst centres sit in the sky beside and above the board. Draws only fillRect and arc: nothing is allocated.
 */
export function paintBursts(c, t, R, look, W, H, b = 0) {
  if (!look?.lanes) return 0;
  const k = Math.min(W / 1024, H / 576);
  let drawn = 0;
  c.save();
  c.beginPath(); c.rect(0, 0, W, H); c.rect(R.x - b, R.y - b, R.w + 2 * b, R.h + 2 * b); c.clip('evenodd');
  c.globalCompositeOperation = 'lighter';
  const side = Math.max(30 * k, R.x - b), top = Math.max(24 * k, R.y - b);
  for (let i = 0; i < look.lanes; i++) {
    const B = burstAt(t, i, look.lanes, LANE);
    if (!B.on) continue;
    const r1 = hash01(B.j, i), r2 = hash01(i, B.j + 7), r3 = hash01(B.j + 3, i + 11);
    // left, right or above (by turn), a seeded place in that band
    const where = (B.j + i) % 3;
    let ox, oy;
    if (where === 0) { ox = side * (0.3 + r1 * 0.5); oy = R.y + R.h * (0.05 + r2 * 0.55); }
    else if (where === 1) { ox = W - side * (0.3 + r1 * 0.5); oy = R.y + R.h * (0.05 + r2 * 0.55); }
    else { ox = R.x + R.w * (0.12 + r1 * 0.76); oy = top * (0.35 + r2 * 0.4); }
    // 2026-11-29 (phone check): the scene is 1024 wide but shown about 343 CSS px wide on a phone, so the sparks were 1 px specks and the
    // bursts read as nothing. Now: larger bursts (the part over the board is cut anyway, so they look like fireworks behind it), sparks of
    // about 2 CSS px with a short streak behind each (one stroke per colour a burst: no more fillRect calls), and a slower fade.
    const life = 1 - B.age / SCENE_FX.life, rad = Math.min(W, H) * (0.14 + r3 * 0.08), glide = (1 - Math.exp(-3 * B.age)) / 3;
    const tail = (1 - Math.exp(-3 * Math.max(0, B.age - 0.12))) / 3, drop = H * 0.06 * B.age * B.age, drop0 = H * 0.06 * Math.max(0, B.age - 0.12) ** 2;
    const col = (B.j + i) % 2 ? look.hex : look.alt;
    if (B.age < 0.16) { c.globalAlpha = 1 - B.age / 0.16; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ox, oy, 12 * k * (1 + B.age * 6), 0, Math.PI * 2); c.fill(); }
    const n = look.sparks, sz = Math.max(2, 6 * k);
    c.globalAlpha = life * 0.55; c.lineWidth = Math.max(1, 2.6 * k); c.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) { // the streaks: the day's colour, then the white ones
      c.strokeStyle = pass ? '#ffffff' : col; c.beginPath();
      for (let s = pass ? 0 : 1; s < n; s += pass ? 4 : 1) {
        if (!pass && s % 4 === 0) continue;
        const a = r3 * 6.283 + (s / n) * 6.283, sp = rad * 3 * (0.78 + 0.22 * Math.sin(s * 7.1)), cx = Math.cos(a) * sp, cy = Math.sin(a) * sp;
        c.moveTo(ox + cx * tail, oy + cy * tail + drop0); c.lineTo(ox + cx * glide, oy + cy * glide + drop);
      }
      c.stroke();
    }
    c.globalAlpha = life * (0.4 + 0.6 * life);
    for (let s = 0; s < n; s++) {
      const a = r3 * 6.283 + (s / n) * 6.283, sp = rad * 3 * (0.78 + 0.22 * Math.sin(s * 7.1));
      const x = ox + Math.cos(a) * sp * glide, y = oy + Math.sin(a) * sp * glide + drop;
      c.fillStyle = s % 4 ? col : '#ffffff'; c.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    }
    drawn++;
  }
  c.restore();
  return drawn;
}

/** The neon glow round a rectangle (the film's board in the street, the 2D scene's bezel): flat strokes, wide and faint to thin and white;
 *  alpha scales them all (the film's breathing). */
export function paintNeonRect(c, x, y, w, h, hex, lw, alpha = 1) {
  c.save();
  for (const [m, a, col] of [[2.8, 0.18, hex], [1.6, 0.4, hex], [0.75, 1, hex], [0.22, 0.85, '#ffffff']]) {
    c.globalAlpha = a * alpha; c.strokeStyle = col; c.lineWidth = Math.max(1, lw * m); c.strokeRect(x, y, w, h);
  }
  c.restore();
}

// ---- the link card's "친구 N명 참여" (2026-11-29, growth plan module 3) -------------------------------------------------------------
// Only the link-preview JPEG gets it (giftart.js giftCardJpeg after paintGift), never the board itself, the plaza or the film: a preview in
// a chat room says friends joined. A corner its style leaves free (JOIN_AT), apart from the tier-3 badge: a dark pill with a thin rim in the
// board's neon (gold at tier 3) and white words, so it reads on all six styles and the LED board. '' (nothing drawn) while no friend joined.
// Where on each card style (2026-11-29, the phone pass: the top left corner sat on the cake's ribbon banner, the ticket's plane and
// BOARDING PASS, the pixel title's first letter and against the poster's masthead): the place its own words leave free, in 1024 x 576
// units. side 'l' from the left (x), 'r' from the right edge; y3: the place at tier 3, when the ★ 메인 타워 badge holds the top right.
// friends and paper: their top left is bunting or blank. poster: a little higher, off Wish Board PRESENTS. cake: top right (confetti),
// under the badge at tier 3. ticket: under the band, right of "PASSENGER / To." (the band's middle holds its own 친구 메시지 chip).
// pixel: the top left too, compact (smaller type, less padding), so it ends left of an 11-letter pixel title (STAGE CLEAR, NEW CHAPTER);
// its right column holds its own 친구 메시지 chip. Any other (the LED board, an unknown style): the top left.
export const JOIN_AT = Object.freeze({
  friends: Object.freeze({ side: 'l', x: 22, y: 5 }), paper: Object.freeze({ side: 'l', x: 22, y: 5 }), poster: Object.freeze({ side: 'l', x: 22, y: 2 }),
  cake: Object.freeze({ side: 'r', y: 5, y3: 48 }), ticket: Object.freeze({ side: 'l', x: 236, y: 92 }), pixel: Object.freeze({ side: 'l', x: 20, y: 5, compact: true }),
});
const joinAt = (g) => (g && Object.prototype.hasOwnProperty.call(JOIN_AT, String(g.cs || '')) && JOIN_AT[g.cs]) || JOIN_AT.friends;
/** The pill's type size in 1024 x 576 units for board g. */
export const joinFont = (g) => (joinAt(g).compact ? 20 : 24);
/** The pill's rectangle on a W x H card for words textW wide (in joinFont), for board g (its style g.cs and tier). -> { x, y, w, h, pad }. */
export function joinRect(W, H, textW, g = null) {
  const at = joinAt(g), k = Math.min(W / 1024, H / 576), h = Math.round((at.compact ? 38 : 44) * k), pad = (at.compact ? 11 : 18) * k, dot = 10 * k;
  const w = Math.round(pad * 2 + dot + 10 * k + textW);
  const y = at.y3 != null && g && crowdTierOf(g) >= 3 ? at.y3 : at.y;
  return { x: at.side === 'r' ? Math.round(W - w - 22 * k) : Math.round(at.x * k), y: Math.round(y * k), w, h, pad };
}
/** Draws the pill for board g on canvas (g.pn: crowdrules.js crowdJoinText). -> the words drawn, or ''. */
export function paintJoin(canvas, g = {}) {
  const words = crowdJoinText(g?.pn);
  if (!words) return '';
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, k = Math.min(W / 1024, H / 576), L = crowdLook(g);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.font = `800 ${Math.round(joinFont(g) * k)}px ${CROWD_SANS}`;
  const B = joinRect(W, H, c.measureText(words).width, g), rim = L.tier >= 2 ? L.hex : neonOf(g);
  c.fillStyle = rim; rrect(c, B.x - 2 * k, B.y - 2 * k, B.w + 4 * k, B.h + 4 * k, (B.h + 4 * k) / 2); c.fill();
  c.fillStyle = '#121016'; rrect(c, B.x, B.y, B.w, B.h, B.h / 2); c.fill();
  c.fillStyle = rim; c.beginPath(); c.arc(B.x + B.pad + 5 * k, B.y + B.h / 2, 5 * k, 0, Math.PI * 2); c.fill(); // a small lamp in the neon
  c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(words, B.x + B.pad + 10 * k + 10 * k, B.y + B.h / 2 + 1 * k);
  c.restore();
  return words;
}
