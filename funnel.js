// The gift pages' funnel steps (2026-11-29; plaza-account.js FUNNEL): giftpage.js and gift.js make one call per step, the rules are here.
// They ride the plaza's own first-party pipe (analytics.js trackEvent -> POST /rt/event -> the Meter instance 'ev'): this tab's session id
// (sessionStorage kts_sid) and, only when this browser already has one, the account's token (a signed-in session or the guest token).
// Nothing here makes a guest just to send an event. No contact data, and nothing anyone wrote (names, lines): numbers and fixed words only.
// The gift beacons (giftpage.js beacon -> /rt/gift/<id>/seen, the board's own daily counts in giftsrv.js) stay as they are. Some of them
// mark the same moment (made, msg, ev:share / ev:reshare, ev:save, ev:real_made / real_save / real_share): those count once per board,
// device and day for the board's own numbers; these count every press, per KST day, for the funnel.
import { trackEvent } from './analytics.js?v=202611301921';
import { paperProps, keptHow } from './plaza-account.js';
import { doorProps } from './doorrules.js'; // the Worker bundles it: no query

const ss = {
  get(k) { try { return sessionStorage.getItem(k) || ''; } catch { return ''; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* this page only */ } },
};
const bit = (v) => (v ? 1 : 0);

// create_start: the maker's first touch (a press, a key or typing anywhere in its form), once per page load. A maker built again on the
// same page (after a delete, back and forward, the 답장 button) does not send it again. The board beacon 'start' counts the form shown.
let STARTED = false;
const TOUCH = ['pointerdown', 'keydown', 'input'];
export function makerTouch(form, { me = false, re = false, ref = false } = {}) {
  if (STARTED || !form?.addEventListener) return;
  const on = () => {
    for (const k of TOUCH) form.removeEventListener(k, on, true);
    if (STARTED) return;
    STARTED = true;
    trackEvent('create_start', { me: bit(me), re: bit(re), ref: bit(ref) });
  };
  for (const k of TOUCH) form.addEventListener(k, on, true);
}
// create_complete: POST /rt/gift answered ok. occ: the occasion's key (giftrules.js OCC_KEYS).
export function madeBoard({ occ = '', me = false, re = false, ref = false } = {}) {
  trackEvent('create_complete', { occ: /^[a-z_]{1,16}$/.test(String(occ)) ? String(occ) : 'other', me: bit(me), re: bit(re), ref: bit(ref) });
}

// The boards this tab left a 롤링페이퍼 line on (sessionStorage kts_fpaper, the newest 20): a share from such a board's page says where =
// 'paper', and a make-one press there is post_sign_create_click.
const PAPER_KEY = 'kts_fpaper', PAPER_MAX = 20;
const signedIds = () => { try { const a = JSON.parse(ss.get(PAPER_KEY) || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } };
export const signed = (id) => !!id && signedIds().includes(String(id));
// rolling_paper_submit: POST /rt/gift/<id>/paper answered ok (r: that answer; paperProps reads n and tier_upgraded, 0/1 since 협동 승격).
export function paperSent(id, r) {
  if (id) ss.set(PAPER_KEY, JSON.stringify([String(id), ...signedIds().filter((x) => x !== String(id))].slice(0, PAPER_MAX)));
  trackEvent('rolling_paper_submit', paperProps(r));
}
// post_sign_create_click: a make-one button on a board's page (where: bar, the action bar's 선물하기 | card, 나도 걸어 주기 | me, 내 전광판
// 만들기 | reply, 답장 | paper, the sheet right after the line: 다른 친구 전광판도 무료로 만들기, 협동 승격 2026-11-29), only once this tab has left a
// line on that board. Every press counts.
export const MAKE_WHERE = Object.freeze(['bar', 'card', 'me', 'reply', 'paper']);
export function makeAfterSign(id, where) {
  if (signed(id) && MAKE_WHERE.includes(where)) trackEvent('post_sign_create_click', { where });
}
// share_link (kind 'gift'): the board's link was handed over. via: native (the share sheet) | copy (the clipboard). where: owner (the
// owner's 공유하기 / 링크 복사) | recipient (the visitor's 공유하기) | cer (the 점등식 invitation); a visitor who left a line on this board in this
// tab is 'paper'. The plaza's own share_link (ui.js) carries kind card | wish | shot and how.
export const SHARE_WHERE = Object.freeze(['owner', 'recipient', 'paper', 'cer']);
export function linkShared(id, where, via) {
  const w = where === 'recipient' && signed(id) ? 'paper' : where;
  if (!SHARE_WHERE.includes(w) || (via !== 'native' && via !== 'copy')) return;
  trackEvent('share_link', { kind: 'gift', where: w, via });
}
// video_generate_complete: a video finished on this device. kind: film (the drawn 15 seconds, giftfilm.js) | plaza (the 3D plaza's, gift.js)
// | real (the 실사 scenes, realvideo.js).
export const VIDEO_KINDS = Object.freeze(['film', 'plaza', 'real']);
export function videoMade(kind) { if (VIDEO_KINDS.includes(kind)) trackEvent('video_generate_complete', { kind }); }
// video_save_or_share: a finished video kept. how: share | download | longpress (a long press, or a right click, on the stored video: the
// in-app browsers' only way, so it is the menu opened, not a file known to be saved), or a giftfilm.js saveBlob answer (keptHow; a cancel
// sends nothing).
export const KEPT_HOW = Object.freeze(['share', 'download', 'longpress']);
export function videoKept(how, kind) {
  const h = KEPT_HOW.includes(how) ? how : keptHow(how);
  if (h && VIDEO_KINDS.includes(kind)) trackEvent('video_save_or_share', { how: h, kind });
}
// The 업그레이드 카드 (doorrules.js, a fake door, 2026-11-29; only while /rt/config carries door): upgrade_fake_door_view when the card is
// half on screen, once per page view (kept per document, as soon.js keeps its impressions: the owner page built again on the same page,
// after a checkout read or back and forward, is still the same view); upgrade_fake_door_click at every press of its button; upgrade_waitlist_submit when
// its sheet's 열리면 알림 받기 went through (the web push on and the opt-in kept). Props: where (fresh | owner) and ct (1..3), nothing else.
const DOOR_PV = new WeakMap();
export function doorSeen(where, ct) {
  const d = typeof document === 'object' && document ? document : DOOR_PV;
  if (DOOR_PV.get(d)) return false;
  DOOR_PV.set(d, true);
  trackEvent('upgrade_fake_door_view', doorProps(where, ct));
  return true;
}
export function doorClick(where, ct) { trackEvent('upgrade_fake_door_click', doorProps(where, ct)); }
export function doorWaited(where, ct) { trackEvent('upgrade_waitlist_submit', doorProps(where, ct)); }
