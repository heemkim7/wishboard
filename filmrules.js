// The 15-second film's words (2026-11-29, growth plan module 2, approved by the owner): the headline at its top ("{받는사람}님을 위해 친구
// N명이 모였어요"), the friends' 롤링페이퍼 lines flowing along its foot in a news ticker, and the free film's watermark as that bar's channel
// plate (a broadcast look, not a stamp). Pure (no DOM, no network): giftfilm.js (the drawn film) and gift.js (the plaza's 15 s recording)
// paint what this decides, and the tests measure it.
// What may show: only what the recipient page itself may show. The friends' lines are the view's own paper (the Worker leaves out lines
// that were reported, hidden or deleted, and sends none before the board's paper opens: giftrules.js giftView), never while the view is
// hidden (publicView's hide) and never before the reveal (revealAt), at most FILM_TICKER.max of them, each cut to the paper's own limits
// and drawn with fillText only (text, never markup).
// Per tier (crowdrules.js, the view's ct): from tier 2 with lines, the 합본 에디션 (a labelled tab, a taller bar, larger type, the board's
// neon from crowdart.js); at tier 1 the board's own message is the bar's first line and any friends' lines follow it plainly. Nothing to
// say: no bar (the free film then keeps the channel plate alone, at the same place).
// Where, as fractions of the 9:16 frame: Instagram's and TikTok's story chrome takes about the top 15 % (the progress bar, the name) and
// the bottom 18 % (the reply field, the caption), FILM_SAFE. The bar's foot is at 81 %, its top (and the tab's) below the outro's black
// band (56.5-69.5 %), and the headline starts below 15 %.
import { GIFT, cut, isMe, revealAt, crowdOf } from './giftrules.js';

export const FILM_SAFE = Object.freeze({ top: 0.15, bottom: 0.18 });
// t0..t1: the bar comes up at t0 (over `rise` s) and the last line has gone by the bar's reading start at t1 (the film fades out from 14.5).
// speed: the scroll in frame widths per second, the slowest and the fastest that still reads; `hard` the most it ever goes (then the lines
// are as short as minTxt allows and a few may not pass). bottom, h, size: the bar's foot, its height and its type ([tier 1, 합본 에디션]).
// max 6 (2026-11-29, owner "추천대로"): 12 lines of 60 letters had to be cut to 10 letters at full speed; 6 read whole. With more lines
// than that, each play shows the next 6 (round: the play's number, filmLines rotates by round * max), so every friend comes round.
export const FILM_TICKER = Object.freeze({
  max: 6, t0: 1.0, rise: 0.5, t1: 14.3, minTxt: 10,
  speed: Object.freeze([0.24, 0.5]), hard: 0.9,
  bottom: 0.81, h: Object.freeze([0.052, 0.064]), tab: 0.03, size: Object.freeze([0.033, 0.04]),
});
// The channel plate (the free film's watermark): its words at alpha (55-65 % opacity, plain white type), its host smaller under them.
export const FILM_MARK = Object.freeze({ alpha: 0.6, word: 0.027, host: 0.017, min: 0.2, max: 0.42 });
const DEF_NICK = '친구'; // giftrules.js paperFault's nickname for a line left without one

const clamp01 = (u) => Math.max(0, Math.min(1, u));
const honor = (n) => (/님$/.test(n) ? n : n + '님'); // "김선생님" stays as it is (boards/headline.js: a name ending in 님 is spoken to politely)
/** The friends besides the maker: the view's pn (participants, the maker counted once) minus one. */
export const friendsOf = (g) => crowdOf(g).pn - 1;

/** The film's headline: "{받는사람}님을 위해 친구 N명이 모였어요" (N = pn - 1, at least 1), the maker alone keeps the plain line; 내 전광판 never says "위해". */
export function filmHeadline(g) {
  const to = cut(g?.to, GIFT.toMax), who = to ? honor(to) : '당신', n = friendsOf(g);
  if (isMe(g)) return n >= 1 ? `친구 ${n}명이 ${who}의 전광판을 밝혔어요` : `${who}의 전광판이 켜졌어요`;
  return n >= 1 ? `${who}을 위해 친구 ${n}명이 모였어요` : `${who}을 위한 전광판이 켜졌어요`;
}

/** The share sheet's words for a film file (saveBlob): { title, text }. No address: a file shared with a link loses the file on some apps. */
export function filmWords(g, edition = false) {
  const to = cut(g?.to, GIFT.toMax), who = to ? honor(to) : '당신', n = friendsOf(g);
  const title = isMe(g) ? `${who}의 전광판 15초 영상` : `${who}을 위한 15초 축하 영상`;
  return { title, text: edition && n >= 1 ? `친구 ${n}명의 이름이 함께 나오는 타임스퀘어 가상 광장 합본 영상이에요 ✨` : '뉴욕 타임스퀘어 가상 광장에 걸린 전광판 영상이에요 ✨' };
}

/** The friends' lines the film may show, in the page's order: [{ nick, txt }] (at most max; one line per name first, then the rest). */
export function filmLines(g, now = Date.now(), max = FILM_TICKER.max, round = 0) {
  if (!g || g.hide || !g.open || !Array.isArray(g.paper)) return [];
  if (Number(now) < revealAt(g)) return []; // never before the reveal, whatever the copy says
  const all = [];
  for (const p of g.paper) {
    const txt = cut(p?.txt, GIFT.paper.txtMax); if (!txt) continue;
    all.push({ nick: cut(p?.nick, GIFT.paper.nickMax) || DEF_NICK, txt });
  }
  const r = Math.max(0, Math.floor(Number(round) || 0));
  if (r && all.length > max) { const o = (r * max) % all.length; all.push(...all.splice(0, o)); } // this play's window of lines
  const seen = new Set(), pick = new Set();
  all.forEach((x, i) => { const k = x.nick.toLowerCase(); if (pick.size < max && (x.nick === DEF_NICK || !seen.has(k))) { seen.add(k); pick.add(i); } });
  for (let i = 0; i < all.length && pick.size < max; i++) pick.add(i);
  return all.filter((_, i) => pick.has(i));
}

/**
 * What the bar says, or null for no bar. tier: the board's tier as the painter draws it (giftfilm.js passes crowdart.js's, which a
 * localhost ?ct= may raise). -> { edition, label, items: [{ nick, txt, basic? }] } (basic: the board's own message).
 */
export function tickerOf(g, { now = Date.now(), tier = crowdOf(g).ct, round = 0 } = {}) {
  const lines = filmLines(g, now, FILM_TICKER.max, round), edition = Number(tier) >= 2 && lines.length > 0;
  let items = lines;
  if (!edition) {
    const msg = g?.hide ? '' : cut(g?.msg, GIFT.msgMax);
    if (msg) items = [{ nick: isMe(g) ? '' : cut(g?.from, GIFT.fromMax), txt: msg, basic: true }, ...lines].slice(0, FILM_TICKER.max);
  }
  if (!items.length) return null;
  return { edition, label: edition ? `합본 에디션 · 친구 ${friendsOf(g) || lines.length}명` : '', items };
}

/** The bar in a W x H frame: { top, bottom, h, cy, size (px), pad, tab: { top, h, size } | null (the 합본 에디션's label). */
export function tickerBox(W, H, edition = false) {
  const T = FILM_TICKER, k = edition ? 1 : 0;
  const bottom = Math.round(H * T.bottom), h = Math.round(H * T.h[k]), top = bottom - h;
  const tabH = Math.round(H * T.tab);
  return { top, bottom, h, cy: top + h / 2, size: Math.round(W * T.size[k]), pad: Math.round(W * 0.03), tab: edition ? { top: top - tabH, h: tabH, size: Math.round(W * 0.026) } : null };
}
/** How far the bar has come up at t (0..1). */
export const tickerIn = (t) => clamp01((t - FILM_TICKER.t0) / FILM_TICKER.rise);

const clip = (s, n) => { const a = Array.from(String(s)); return a.length > n ? a.slice(0, Math.max(1, n - 1)).join('').trimEnd() + '…' : String(s); };
/**
 * The lines laid out for the scroll. measure(text, kind) -> px ('nick' | 'txt', in the bar's type). span: the bar's reading width (right
 * of the plate). The texts are shortened (to minTxt at the least) until every line passes the reading start by t1 at a readable speed.
 * -> { segs: [{ nick, txt, x, nw, tw, w, basic }], L (one round, with its trailing gap), gap, sep, speed (px/s), lim }.
 */
export function fitTicker(items, measure, { W, span, size }) {
  const T = FILM_TICKER, dur = T.t1 - T.t0, gap = Math.round(size * 0.45), sep = Math.round(size * 1.6);
  let lim = GIFT.paper.txtMax, out = null;
  for (;;) {
    const segs = []; let x = 0;
    for (const it of items) {
      const txt = clip(it.txt, lim), nw = it.nick ? measure(it.nick, 'nick') : 0, tw = measure(txt, 'txt');
      const w = nw + (nw ? gap : 0) + tw;
      segs.push({ nick: it.nick || '', txt, x, nw, tw, w, basic: !!it.basic }); x += w + sep;
    }
    const need = (span + x - sep) / dur; // the last line's end at the reading start exactly at t1
    out = { segs, L: x, gap, sep, speed: Math.max(W * T.speed[0], Math.min(need, W * T.hard)), lim, need };
    if (need <= W * T.speed[1] || lim <= T.minTxt) return out;
    lim = Math.max(T.minTxt, Math.floor(lim * 0.7));
  }
}
/** The lines in sight at t between x0 and x1: [{ seg, x }] (the round repeats when the lines are few, like a news ticker). */
export function tickerRuns(fit, t, x0, x1) {
  const out = []; if (!fit || !fit.segs.length || !(fit.L > 0)) return out;
  const base = x1 - fit.speed * (t - FILM_TICKER.t0);
  for (let k = 0; base + k * fit.L < x1; k++) {
    for (const seg of fit.segs) { const x = base + k * fit.L + seg.x; if (x >= x1) break; if (x + seg.w > x0) out.push({ seg, x }); }
    if (k > 200) break;
  }
  return out;
}

/**
 * The channel plate at the bar's left end (the free film's watermark). measure(text, px, weight) -> px. -> { w, word, host, wordSize,
 * hostSize, wordY, hostY } (w: from the frame's left edge; the bar's lines run right of it).
 */
export function plateOf(W, box, measure, word, host = '') {
  const M = FILM_MARK, pad = box.pad, max = Math.round(W * M.max) - 2 * pad;
  let wordSize = Math.round(W * M.word), hostSize = host ? Math.round(W * M.host) : 0;
  let ww = measure(word, wordSize, 800);
  if (ww > max) { wordSize = Math.max(10, Math.floor(wordSize * max / ww)); ww = measure(word, wordSize, 800); }
  let hw = host ? measure(host, hostSize, 600) : 0;
  if (hw > max) { hostSize = Math.max(8, Math.floor(hostSize * max / hw)); hw = measure(host, hostSize, 600); }
  if (hw > max) { host = ''; hostSize = 0; hw = 0; } // a host too long to read even small: the words alone, never over the bar's lines
  const w = Math.round(Math.min(W * M.max, Math.max(W * M.min, Math.max(ww, hw) + 2 * pad)));
  const stack = wordSize + (host ? Math.round(hostSize * 0.35) + hostSize : 0), y0 = box.cy - stack / 2;
  return { w, word, host, pad, wordSize, hostSize, wordY: y0 + wordSize / 2, hostY: host ? y0 + wordSize + Math.round(hostSize * 0.35) + hostSize / 2 : 0 };
}
