// The link card follows the board's tier (2026-11-29, growth plan module 3, owner-approved): the link preview of /g/<id> (og:image) is the
// card JPEG the owner's browser draws and uploads (giftart.js giftCardJpeg -> POST /rt/gift/<id>/card, the teaser ?t=1 before the reveal).
// It used to be uploaded once, right after making, at tier 1. Now the owner's page draws it again (and the teaser while the reveal is
// still ahead) whenever the board has climbed past the tier its uploaded card was drawn at, so a preview in a chat room shows the neon
// frame or the gold badge (paintGift draws them from g.ct) and the small "친구 N명 참여" pill (crowdart.js paintJoin, on the card only).
// The Worker keeps each card's tier (giftsrv.js gc/gct ct) and hands it to the owner's read (mine.card { c, t }, 0: none yet); /g/<id>
// names the picture with that tier (?c=), so KakaoTalk fetches the new one. No server-side drawing.
// This browser also keeps the tier it last tried per board (kts_gcard), so a failed or slow upload is not tried on every visit, and an
// older Worker (no mine.card) gets nothing more than the one upload after making.
import { giftCardJpeg } from './giftart.js?v=202611291248';
import { teaserCard, revealAt, crowdOf } from './giftrules.js';

export const CARD_KEY = 'kts_gcard';
export const CARD_KEEP = 100; // boards remembered here; past it the oldest half goes

/**
 * What to upload for board g (the owner's view). card: the owner's read's mine.card ({ c, t }: the tiers of the uploaded full and teaser
 * cards, 0 for none), or nothing from an older Worker. tried: the tier this browser last tried for the board (0: never). fresh: the board was
 * just made here (both, as before). -> { full, teaser, ct } (ct: the board's tier now, what the cards are drawn at).
 */
export function cardDue(g, card, tried = 0, now = Date.now(), fresh = false) {
  const ct = crowdOf(g).ct;
  if (fresh) return { full: true, teaser: true, ct };
  if (!card || typeof card !== 'object' || ct <= (Math.floor(Number(tried)) || 0)) return { full: false, teaser: false, ct };
  return { full: ct > (Number(card.c) || 0), teaser: Number(now) < revealAt(g) && ct > (Number(card.t) || 0), ct };
}

function kept(ls) {
  try { const j = JSON.parse(ls.getItem(CARD_KEY) || '{}'); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; }
}
function keep(ls, id, ct) {
  const all = kept(ls); delete all[id];
  const ks = Object.keys(all); if (ks.length >= CARD_KEEP) for (const k of ks.slice(0, CARD_KEEP / 2)) delete all[k];
  all[id] = ct;
  try { ls.setItem(CARD_KEY, JSON.stringify(all)); } catch { /* private mode: tried again next visit */ }
}
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };

/**
 * Draws and uploads what cardDue says, in the background (nothing waits on it). token: giftpage.js token (called with false: never mints a
 * guest). -> the cardDue answer.
 */
export function cardSync(g, card, { token, now = Date.now(), fresh = false, ls = store(), draw = giftCardJpeg, send = (u, o) => fetch(u, o) } = {}) {
  if (!g?.id || typeof token !== 'function') return { full: false, teaser: false, ct: 1 };
  const due = cardDue(g, card, ls ? kept(ls)[g.id] : 0, now, fresh);
  if (!due.full && !due.teaser) return due;
  if (ls) keep(ls, g.id, due.ct);
  const put = (pic, t) => Promise.resolve(draw(pic)).then(async (jpg) => {
    const tok = await token(false);
    if (jpg && tok) await send('/rt/gift/' + g.id + '/card?' + (t ? 't=1&' : '') + 'c=' + due.ct, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'image/jpeg' }, body: jpg });
  }).catch(() => { });
  if (due.full) put(g, false);
  // The teaser card (the name and when, never the line): what a link preview shows until the reveal (giftsrv.js cardGet).
  if (due.teaser) put(teaserCard(g, now), true);
  return due;
}
