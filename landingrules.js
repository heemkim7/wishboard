// The landing (index.html #boot, 2026-11-29): what a first visit to `/` shows, and when the 3D plaza is loaded at all.
// No DOM, no three.js: main.js and landing.js read it, and the tests run it as it is.
//
// The first screen is the gift (headline, 무료로 전광판 선물하기, 내 전광판 만들기) over a looping preview of a gift board drawn with the
// card styles (landing.js, giftart.js paintGift). The 3D plaza (timesSquare3d.js, three.js, the city and the models: about 3.7 MB) is not
// asked for until the visitor taps 3D 광장 들어가기, unless the address or the visitor's last visit needs it at once (plazaAtOnce).

// 출시 예정 (soon.js, /discover#soon): its entry on the landing stays out while this is false. The one switch lives in soonrules.js
// (the landing, /discover and the plaza read the same flag).
export { ENABLE_COMING_SOON } from './soonrules.js';

// The last time this browser entered the 3D plaza (main.js enter). A visitor who entered within PLAZA_KEEP_MS gets the plaza loading at
// once behind the landing, as every visit did before 2026-11-29; anyone else (a first visit, a visitor who only makes gift boards) gets
// the light landing and loads the plaza only on the tap.
export const PLAZA_SEEN_KEY = 'kts_plaza';
export const PLAZA_KEEP_MS = 30 * 864e5;

// A board, a wish or a gift board named in the address (/discover's 3D에서 보기, a shared link): the plaza opens on it straight away, with
// no landing card and no extra tap (main.js arrive runs the focus, wish or gift arrival). Same checks as main.js FOCUS / WISH_ID and
// giftrules.js GIFT_ID; focus is checked against the slot list by the caller (isSlot).
const WISH_RE = /^[0-9a-z]{10}$/, GB_RE = /^[0-9a-z]{8}$/, TEAM_RE = /^[a-z0-9]{8}$/;

/** Why the plaza must load at once for this address, or '' for the light landing.
 *  -> 'focus' | 'wish' | 'gb' (deep: enter at once, see plazaAuto) | 'oauth' | 'handover' | 'mail' | 'invite' | 'team' | 'season' | 'ask'
 *     | 'back' (entered within PLAZA_KEEP_MS) | '' */
export function plazaAtOnce({ search = '', hash = '', seen = 0, now = Date.now(), isSlot = () => false } = {}) {
  let q;
  try { q = new URLSearchParams(String(search || '').replace(/^\?/, '')); } catch { q = new URLSearchParams(); }
  const deep = plazaAuto(q, isSlot);
  if (deep) return deep;
  const h = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  // Back from a full-page sign-in (or its error), a handover from an in-app browser, an older mail's confirmation link: the account
  // paths finish inside the plaza (main.js bootAccount, finishLink).
  if (q.get('code') || q.get('error') || q.get('error_code') || h.get('error') || h.get('error_code') || h.get('access_token')) return 'oauth';
  if (q.get('handover') || q.get('autologin')) return 'handover';
  if (q.get('mail') === '1') return 'mail';
  if (q.get('inv')) return 'invite'; // 친구 초대: the friend's link opens the plaza the inviter is in
  if (TEAM_RE.test(q.get('team') || q.get('tribe') || '')) return 'team';
  if (q.get('season')) return 'season'; // a theme preview is a look at the 3D plaza
  if (q.get('plaza') === '1') return 'ask'; // the landing's 3D 광장 들어가기 without scripts (a plain link), or a link that asks for the plaza
  const at = Number(seen) || 0;
  if (at > 0 && now - at >= 0 && now - at < PLAZA_KEEP_MS) return 'back';
  return '';
}
/** 'focus' | 'wish' | 'gb' when the address names something to land on in the plaza (enter at once, no landing card), else ''. */
export function plazaAuto(q, isSlot = () => false) {
  const p = q instanceof URLSearchParams ? q : new URLSearchParams(String(q || '').replace(/^\?/, ''));
  if (GB_RE.test(p.get('gb') || '')) return 'gb';
  const f = p.get('focus') || '';
  if (f && isSlot(f)) return 'focus';
  if (WISH_RE.test(p.get('wish') || '')) return 'wish';
  return '';
}
export const DEEP = Object.freeze(['focus', 'wish', 'gb']);

// The hero: a few gift boards drawn in their card styles (giftrules.js CARD_STYLES), one after another. The first is the default style
// (친구들) on a birthday: it is the one drawn before anything else and the only one under reduced motion. The other two are the styles
// with the lightest fonts (픽셀: one face, 케이크: Jua again plus two), so the turning adds about 70 KB, asked for one turn ahead.
// notes (2026-11-29, growth plan module 3): two rolling-paper lines shown beside each board (index.html .hpaper, landing.js), so the
// preview says friends join; the first board's are in the static markup too. Made-up names, like the boards'.
const notes = (...a) => Object.freeze(a.map(([nick, txt]) => Object.freeze({ nick, txt })));
export const HERO = Object.freeze([
  Object.freeze({ occ: 'bday', cs: 'friends', to: '지민', from: '친구들', msg: '태어나 줘서 고마워!', n: 12, notes: notes(['민지', '생일 축하해!'], ['도윤', '오늘 주인공은 너야']) }),
  Object.freeze({ occ: 'pass', cs: 'pixel', to: '서준', from: '스터디 친구들', msg: '고생 많았어, 정말 축하해!', n: 8, notes: notes(['하린', '합격 진짜 축하해!'], ['지호', '이제 같이 놀자']) }),
  Object.freeze({ occ: 'thanks', cs: 'cake', to: '엄마', from: '막내', msg: '언제나 고마워요', n: 5, notes: notes(['아빠', '우리도 고마워요'], ['누나', '엄마 사랑해요']) }),
]);
export const HERO_MS = 3800; // one board's turn
export const HERO_FADE_MS = 600;
export const HERO_WAIT_MS = 1500; // the first board waits this long at most for its style and fonts (a CSS frame shows meanwhile)
/** The board after board i (it loops). Under reduced motion it stays on the first. */
export const heroNext = (i, reduce = false) => (reduce ? 0 : (Math.floor(Number(i) || 0) + 1) % HERO.length);

// The plaza did not draw its first frame within this long after it was made (a phone or an in-app browser): the 2D way forward is shown
// beside the wait (ui.js plazaFail 'slow'), and goes again by itself when the frame comes.
export const FIRST_FRAME_MS = 4000;
export const FIRST_FRAME_DESK_MS = 12000;
