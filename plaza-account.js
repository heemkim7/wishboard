// Shared account, analytics, and handover rules. No DOM, no secrets, no Cloudflare imports.
export const GT_LS = 'masil_gt';
export const SESSION_LS = 'maeul_auth'; // supabase-js session storage key (net.js createClient)
// ---- the public address, one place (2026-11-29) ----------------------------------------------------------------------------------
// SITE_DEFAULT is the address baked into the static pages (index.html, gift.html, discover.html, ads.html, robots.txt, sitemap.xml) and
// wrangler.jsonc's PUBLIC_SITE_URL. At the edge the Worker reads PUBLIC_SITE_URL / BRAND_DISPLAY_DOMAIN (publicSite, brandDomain) for the
// pages and link previews it builds, and rewrites the static pages when the var is not this default (worker.js sitePage). In a browser SITE
// is the page's own origin, so a domain of its own later needs no code change; with no DOM (tests, tools) it is the default.
export const SITE_DEFAULT = 'https://studio.wishboard.workers.dev';
// The static pages that carry SITE_DEFAULT; worker.js sitePage rewrites them when PUBLIC_SITE_URL says another address, and they reach
// the Worker only once wrangler.jsonc run_worker_first lists them (test/site-url.test.mjs).
export const SITE_PAGES = Object.freeze(['/', '/index.html', '/gift', '/gift.html', '/discover', '/discover.html', '/ads', '/ads.html', '/robots.txt', '/sitemap.xml']);
export const OG_IMAGE = '/og.jpg?v=6'; // the link-preview picture (tools/build-og.mjs); the static pages carry the same ?v= (test/site-url.test.mjs)
/** An http(s) origin from a URL-ish string ('' when it is none). */
export function siteOrigin(v) {
  try { const u = new URL(String(v || '').trim()); return (u.protocol === 'https:' || u.protocol === 'http:') && !u.username && !u.password ? u.origin : ''; } catch { return ''; }
}
const hereOrigin = () => { try { return typeof location !== 'undefined' && location ? siteOrigin(location.origin) : ''; } catch { return ''; } };
export const SITE = (hereOrigin() || SITE_DEFAULT) + '/';
/** The Worker's public origin, no trailing slash: env.PUBLIC_SITE_URL, else the request's own origin, else SITE_DEFAULT. */
export function publicSite(env, reqUrl = '') { return siteOrigin(env && env.PUBLIC_SITE_URL) || siteOrigin(reqUrl) || SITE_DEFAULT; }
/** The domain written on the films and pictures: env.BRAND_DISPLAY_DOMAIN when it is a plain host name, else publicSite's host. */
export function brandDomain(env, reqUrl = '') {
  const b = String((env && env.BRAND_DISPLAY_DOMAIN) || '').trim().toLowerCase();
  if (/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:\d{1,5})?$/.test(b)) return b;
  return new URL(publicSite(env, reqUrl)).host;
}
// The words of the free films' watermark (2026-11-29, growth plan module 2): the Worker var BRAND_WATERMARK_TEXT (wrangler.jsonc vars), else
// BRAND_MARK_DEFAULT. A name we can stand behind, never a domain we do not own: the host beside it stays brandDomain / BRAND_DISPLAY_DOMAIN.
// Plain English type only (letters, digits, a space, . & ' + -; 2-24 characters), since it is drawn in a broadcast bar at a fixed width;
// anything else (or no var at all) reads the default, so the Worker works with or without it.
export const BRAND_MARK_DEFAULT = 'WISH BOARD';
/** A watermark text when v is a clean one, else ''. */
export function markText(v) {
  const s = String(v ?? '').trim().replace(/\s+/g, ' ');
  return /^[A-Za-z0-9][A-Za-z0-9 .&'+-]{0,22}[A-Za-z0-9.!]$/.test(s) ? s : '';
}
/** The watermark text the Worker hands the pages (<meta name="wb-mark">, /rt/config mark). */
export const brandMark = (env) => markText(env && env.BRAND_WATERMARK_TEXT) || BRAND_MARK_DEFAULT;
export const LINK_BONUS = 300;
export const LINKED_PROTECT_MIN = 5;
export const EVENT_NAMES = Object.freeze([
  'page_landing',
  'enter_square',
  'taxi_pickup',
  'taxi_dropoff',
  'board_claim',
  'wish_cheer',
  'gift_cheer',  // 선물 전광판 응원 (main.js cheerGift): a cheer on a gift board, apart from wish_cheer (a lit board's)
  'cheer',
  'outlink_click',
  'vip_modal_open',
  'auth_login_success',
  'first_coin',
  'session_end',
  'share_send',
  'focus_enter',
  'push_on',
  'relight',
  'wish_view',
  'wish_post',
  'wish_heart',
  'wish_share',
  'wish_land',
  'share_link',
  'return_visit',
  'invite_land',
  'invite_reward',
  'install_prompt',
  'week_recap',
  'welcome_show',
  'welcome_cta',
  'dance_start', // 같이 춤추기 (dance.js): kind stage | panel | join
  'dance_end',   // span: how long, as a bucket (dance.js spanBucket)
  'bake_start',
  'todo_done',   // 오늘 할 일 (todo.js): kind = the row's id (attend | cheer | wish | heart | team)
  'todo_all',    // the whole list, once a day per device: streak
  'claim_start', // the 전광판 걸기 wizard opened at its first step, once per open: tier, kind (starter | claim), from (tool | goal | toast)
  // The gift funnel (2026-11-29, FUNNEL below; the gift pages send them through funnel.js). page_landing and share_link above are two of its steps.
  'create_start',            // the gift maker's first touch, once per page load: me, re, ref (0/1)
  'create_complete',         // POST /rt/gift ok: occ, me, re, ref
  'rolling_paper_submit',    // POST /rt/gift/<id>/paper ok: n (lines on the board now); tier_upgraded (0/1) once the co-op tiers send it
  'post_sign_create_click',  // a "make one" button pressed after this tab left a line on that board: where (bar | card | me | reply)
  'video_generate_complete', // a video finished on this device: kind (film | plaza | real)
  'video_save_or_share',     // a finished video kept: how (share | download | longpress), kind
  'upgrade_fake_door_view',  // the 업그레이드 카드 (doorrules.js, a fake door, behind FAKE_DOOR_ON) half on screen, once per page view: where (fresh | owner), ct
  'upgrade_fake_door_click', // its 3,900원 button pressed (no money moves: a sheet says it is not open yet), every press: where, ct
  'upgrade_waitlist_submit', // its sheet's 열리면 알림 받기 went through (web push on and the opt-in kept; no contact data): where, ct
]);
const GUEST_SUB = /^g-[0-9a-f-]{36}$/i;
const TICKET = /^h1\.[A-Za-z0-9_-]{20,200}\.[A-Za-z0-9_-]{20,90}$/;

export function keysMatch(want, got) {
  if (typeof want !== 'string' || typeof got !== 'string' || !want || want.length !== got.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
}

export function isInAppWebView(ua) {
  // NAVER(inapp; …): the Naver app's browser. Twitter: X's in-app browser (TwitterAndroid, "Twitter for iPhone"). 2026-11-29.
  return /KAKAOTALK|Instagram|Barcelona|Threads|FBAN|FB_IAB|FBAV|Line\/|NAVER\(inapp|Twitter/i.test(String(ua || ''));
}

export function isAndroid(ua) {
  return /Android/i.test(String(ua || ''));
}

export function parseGuestHandover(raw) {
  const s = String(raw || '').trim();
  const m = /^(?:guest:)?(g-[0-9a-f-]{36})$/i.exec(s);
  if (!m || !GUEST_SUB.test(m[1])) return '';
  return m[1].toLowerCase();
}

// A guest id is public (ranks, presence, wallets), so the handover link carries a short-lived ticket the Worker signs for
// that guest's own token (POST /rt/handover). This reads the guest the ticket names; the Worker checks the signature on redeem.
export function ticketSub(raw) {
  const s = String(raw || '').trim();
  if (!TICKET.test(s)) return '';
  try { return parseGuestHandover(JSON.parse(atob(s.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).s); } catch { return ''; }
}

// Stores the ticket next to this browser's own guest. net.js guestToken() redeems it and only then replaces the stored guest,
// so an expired or forged link cannot cost the visitor their wallet.
export function adoptHandover(search, storage) {
  const ticket = String(new URLSearchParams(String(search || '').replace(/^\?/, '')).get('handover') || '').trim();
  const sub = ticketSub(ticket);
  if (!sub || !storage) return '';
  let cur = null;
  try { cur = JSON.parse(storage.getItem(GT_LS) || 'null'); } catch { cur = null; }
  if (!cur || typeof cur !== 'object') cur = {};
  if (!(cur.token && cur.sub === sub)) storage.setItem(GT_LS, JSON.stringify({ ...cur, ticket }));
  return sub;
}

export function handoverHref(ticket, autologin) {
  const u = new URL(SITE);
  const id = String(ticket || '');
  if (id) u.searchParams.set('handover', id);
  if (autologin) u.searchParams.set('autologin', autologin);
  return u.href;
}

// Android: open the link in Chrome. S.browser_fallback_url is where the webview goes when Chrome is not installed.
export function chromeIntent(httpsUrl) {
  const u = new URL(httpsUrl);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`;
}

export function isKakaoTalk(ua) {
  return /KAKAOTALK/i.test(String(ua || ''));
}

// KakaoTalk's own way out of its in-app browser (Android and iOS): it opens the link in the phone's default browser.
export function kakaoExternal(httpsUrl) {
  return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(new URL(httpsUrl).href);
}

// The addresses to try, in order, to carry a handover link from an in-app browser into the system browser.
// Empty when there is no automatic way (iOS outside KakaoTalk): the sheet then shows the copy-link instructions only.
export function externalRoutes(ua, httpsUrl) {
  const url = String(httpsUrl || '');
  if (!url) return [];
  const out = [];
  if (isKakaoTalk(ua)) out.push(kakaoExternal(url));
  if (isAndroid(ua)) out.push(chromeIntent(url));
  return out;
}

// ---- Google sign-in in a second window (oauth.html) and the full-page fallback ----
export const OAUTH_CHANNEL = 'kts-oauth';
export const OAUTH_MSG = 'kts-oauth';
export const OAUTH_ACK = 'kts-oauth-ack';
const AUTH_PARAMS = ['code', 'error', 'error_code', 'error_description'];
const ONCE_PARAMS = ['autologin', 'handover', 'mail', ...AUTH_PARAMS]; // mail=1: back from the confirmation link of a sign-up mail (mailcode.js)
const hashParams = (hash) => new URLSearchParams(String(hash || '').replace(/^#/, ''));

// What oauth.html sent: { code } or { error, errorCode, description }, or null for anything else (wrong shape, odd characters).
export function oauthMessage(data) {
  if (!data || typeof data !== 'object' || data.t !== OAUTH_MSG) return null;
  if (typeof data.code === 'string' && data.code) return /^[\w.~-]{8,512}$/.test(data.code) ? { code: data.code } : null;
  if (typeof data.error !== 'string' || !data.error) return null;
  return {
    error: data.error.slice(0, 80),
    errorCode: typeof data.errorCode === 'string' ? data.errorCode.slice(0, 80) : '',
    description: typeof data.description === 'string' ? data.description.slice(0, 200) : '',
  };
}

// The game's own address right after a full-page sign-in: a code to exchange (supabase-js does it), or the provider's error.
export function oauthReturn(search, hash) {
  const q = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const f = hashParams(hash);
  const pick = (k) => String(q.get(k) || f.get(k) || '');
  const error = pick('error'), errorCode = pick('error_code'), description = pick('error_description');
  return { code: !!q.get('code'), failed: !!(error || errorCode || description), error, errorCode, description };
}

// Where a full-page sign-in comes back to: this page without the one-time parameters (and without the hash).
export function returnUrl(href) {
  const u = new URL(href);
  for (const k of ONCE_PARAMS) u.searchParams.delete(k);
  return u.origin + u.pathname + u.search;
}

// The address bar once the sign-in parameters were read: path + query + hash without them. A hash that carries an error or a token goes too.
export function cleanAddress(href) {
  const u = new URL(href);
  for (const k of ONCE_PARAMS) u.searchParams.delete(k);
  const f = hashParams(u.hash);
  const hash = AUTH_PARAMS.some((k) => f.has(k)) || f.has('access_token') ? '' : u.hash;
  return u.pathname + u.search + hash;
}

// A line for the player when the provider sent an error back. Pressing cancel in the Google window is access_denied.
// error, error_code and error_description come from the address (or from oauth.html, which read them there): anyone can write a
// link with them. They only choose one of the fixed lines below; none of their text is ever shown.
export const OAUTH_ERR = Object.freeze({
  cancel: '구글 로그인을 취소했어요',
  signup: '지금은 새 계정을 만들 수 없어요',
  banned: '이 계정으로는 로그인할 수 없어요. 다른 계정으로 해 주세요.',
  provider: '지금은 구글 로그인을 쓸 수 없어요. 아이디로 로그인해 주세요.',
  expired: '로그인 시간이 지났어요. 다시 시도해 주세요.',
  rate: '요청이 너무 많아요. 잠시 뒤에 다시 해 주세요.',
  verify: '메일 확인이 끝나지 않은 계정이에요. 구글에서 메일을 확인한 뒤 다시 해 주세요.',
  exists: '이미 다른 방법으로 가입한 메일이에요. 그 방법으로 로그인해 주세요.',
  other: '로그인하지 못했어요. 다시 시도해 주세요.',
});
const OAUTH_ERR_CODES = Object.freeze({
  signup_disabled: 'signup',
  user_banned: 'banned',
  provider_disabled: 'provider', oauth_provider_not_supported: 'provider',
  bad_oauth_state: 'expired', bad_oauth_callback: 'expired', flow_state_expired: 'expired', flow_state_not_found: 'expired', otp_expired: 'expired',
  over_request_rate_limit: 'rate', over_email_send_rate_limit: 'rate',
  provider_email_needs_verification: 'verify', email_not_confirmed: 'verify',
  identity_already_exists: 'exists', email_exists: 'exists', user_already_exists: 'exists',
});
export function oauthErrorKind(r) {
  const error = String(r?.error || '').toLowerCase(), code = String(r?.errorCode || '').toLowerCase();
  const known = OAUTH_ERR_CODES[code] || OAUTH_ERR_CODES[error];
  if (known) return known;
  const all = code + ' ' + String(r?.description || '').slice(0, 200);
  if (/signup/i.test(all) && /disabled|not allowed/i.test(all)) return 'signup';
  if (/banned/i.test(all)) return 'banned';
  if (error === 'access_denied' && !/disabled|provider/i.test(all)) return 'cancel';
  return 'other';
}
export function oauthErrorText(r) { return OAUTH_ERR[oauthErrorKind(r)]; }

// One account (or one guest) per window: what a window does when the session in shared storage is not the one it shows.
// have: the account id this window shows ('' for a guest). known: the stored session could be read (false after a failed
// refresh or with no client: nothing is done then, a network error must never sign anyone out). user: the stored
// account id ('' when no session is stored).
//   'in'    another window signed in: link here too        'out'   another window signed out: go on as a guest
//   'swap'  another account is stored: leave this one, then link that one        'none'  nothing to do
export function sessionDrift({ have, known, user } = {}) {
  const mine = String(have || ''), theirs = String(user || '');
  if (!known || mine === theirs) return 'none';
  if (!mine) return 'in';
  return theirs ? 'swap' : 'out';
}

// Supabase auth errors in Korean. Our own Korean messages pass through; anything else becomes one plain line.
export function authErrorText(e) {
  const m = String(e?.message || (typeof e === 'string' ? e : '') || ''), code = String(e?.code || ''), status = Number(e?.status) || 0;
  const all = m + ' ' + code;
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(m)) return '아이디 또는 비밀번호가 맞지 않아요';
  if (code === 'user_already_exists' || code === 'email_exists' || /already registered|already been registered/i.test(m)) return '이미 가입한 아이디예요. 로그인해 주세요.';
  if (code === 'same_password' || /should be different from the old password/i.test(m)) return '지금 비밀번호와 같아요. 다른 비밀번호를 적어 주세요.';
  if (code === 'weak_password' || /password should|weak.?password|password.*at least/i.test(m)) return '비밀번호는 6자 이상이어야 해요';
  if (code === 'reauthentication_needed' || /reauthentication/i.test(m)) return '보안을 위해 로그아웃한 뒤 다시 로그인하고 바꿔 주세요.';
  if (code === 'session_not_found' || /auth session missing/i.test(m)) return '로그인이 끝나 있어요. 다시 로그인한 뒤 바꿔 주세요.';
  if (status === 429 || /rate.?limit|too many requests|for security purposes/i.test(all)) return '요청이 너무 많아요. 잠시 뒤에 다시 해 주세요.';
  if (e?.name === 'AuthRetryableFetchError' || /failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(m)) return '네트워크에 연결하지 못했어요. 연결을 확인하고 다시 해 주세요.';
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(m)) return '메일 확인이 끝나지 않은 계정이에요';
  if (code === 'email_address_invalid' || /email address.*invalid|unable to validate email/i.test(m)) return '이메일 또는 아이디를 확인해 주세요';
  if (/code verifier|flow.?state|auth code/i.test(all)) return '로그인 시간이 지났어요. 다시 시도해 주세요.';
  if (/[가-힣]/.test(m)) return m;
  return '로그인에 실패했어요';
}

// What the settings sheet shows for an account: the bare id for an id sign-up (…@id.wishboard.dev is not a mailbox), else the e-mail.
export function accountLabel(email) {
  const s = String(email || '').trim();
  if (!s) return { kind: '', text: '' };
  const m = /^([^@\s]+)@id\.wishboard\.dev$/i.exec(s);
  return m ? { kind: 'id', text: m[1] } : { kind: 'email', text: s };
}

export function loginEmail(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || s.length > 80) return '';
  if (s.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : '';
  if (!/^[a-z0-9._-]{3,32}$/.test(s)) return '';
  return `${s}@id.wishboard.dev`;
}

export function mergeCoins({ userCoins = 0, guestCoins = 0, bonusPaid = false } = {}) {
  const user = Math.max(0, Math.floor(Number(userCoins) || 0));
  const guest = Math.max(0, Math.floor(Number(guestCoins) || 0));
  const bonus = bonusPaid ? 0 : LINK_BONUS;
  return { coins: user + guest + bonus, bonus, bonusPaid: true, guestLeft: 0 };
}

export function protectMinutes(tier, actorId) {
  const base = tier === 'S' ? 120 : tier === 'B' ? 60 : 30;
  return base + (String(actorId || '').startsWith('user:') ? LINKED_PROTECT_MIN : 0);
}

export function slotTier(slotId) {
  const s = String(slotId || '');
  if (s.startsWith('MAIN')) return 'S';
  if (s.startsWith('SUB')) return 'B';
  return 'C';
}

// 응원 순위 › 새로 걸린 (ui.js): boards lit now by a person (a guest or user holder, not a team), newest first by streakStart.
// /rt/world rows carry lit_on (the KST day it was last lit) and lit_days ("연속 N일"): a claim sets 1 and today, and relight_billboard adds 1 on
// each day's first relight, also after days the board was dark. streakStart is lit_on minus lit_days - 1 days: the claim day for a holder who
// relit every day, a later day when there were dark days in between (lit_days counts the days lit, not a calendar run). It keeps a relit board
// from jumping to the top; it is an estimate, not a stored claim time. A row without them falls back to the KST day of lit_until minus 72
// hours (a light-up sets lit_until to now + 72 h). Ties: the later lit_until, the later updated_at, the slot id. Vacant, dark, expired left out.
export function streakStart(b) {
  const day = /^\d{4}-\d{2}-\d{2}/.exec(String(b?.lit_on || ''))?.[0], n = Math.floor(Number(b?.lit_days));
  if (day && n >= 1) return Date.parse(day) - (n - 1) * 864e5;
  const until = Date.parse(String(b?.lit_until || b?.expires_at || ''));
  return Number.isFinite(until) ? Date.parse(new Date(until - 72 * 36e5 + 9 * 36e5).toISOString().slice(0, 10)) : 0;
}
export function freshBoards(rows, now = Date.now(), n = 10) {
  const t = (v) => { const x = Date.parse(String(v || '')); return Number.isFinite(x) ? x : 0; };
  return (Array.isArray(rows) ? rows : [])
    .filter((b) => b && /^(guest|user):/.test(String(b.holder_id || '')) && t(b.lit_until || b.expires_at) > now)
    .sort((a, b) => streakStart(b) - streakStart(a) || t(b.lit_until || b.expires_at) - t(a.lit_until || a.expires_at) || t(b.updated_at) - t(a.updated_at) || String(a.slot_id).localeCompare(String(b.slot_id)))
    .slice(0, n);
}

// The button row of a lit board's sheet (ui.js openAd), in order. The owner: 문구 수정 and 초대 링크 복사; a visitor: 빈 전광판 찾기, 공유 (when
// otherShare gave a link) and 신고. 링크 열기 and 이 전광판 보기 for both, when there is a link / a place to go.
export function adActions({ mine = false, link = false, view = false, share = false } = {}) {
  return [link && 'link', view && 'view', mine ? 'edit' : 'find', !mine && share && 'share', mine ? 'invite' : 'report'].filter(Boolean);
}

// 공유 for someone else's lit board (ui.js openAd) or wish (오늘의 소원 list): what to send, or null (my own, dark, or a bad id). The board link is
// its card page (/rt/card/<slot>, on SITE like share.js cardUrl), the wish link its page (/rt/w/<id>). kind goes out with the share_link event
// (board_other | wish_other). These shares pay nothing: ui.js sends them with sendLink({ invite: false }) and calls no bonus.
export function otherShare({ board = null, wish = null, me = '', own = false, now = Date.now(), origin = SITE } = {}) {
  const base = String(origin || SITE).replace(/\/+$/, '');
  if (board) {
    const slot = String(board.slot_id || ''), holder = String(board.holder_id || '');
    if (!/^[A-Z]+_[A-Z0-9_]+$/.test(slot) || !holder || (me && holder === me) || !(Date.parse(String(board.lit_until || board.expires_at || '')) > now)) return null;
    const who = String(board.holder_name || '').trim() || '누군가';
    return { kind: 'board_other', title: 'WISH BOARD : 모두의 전광판', text: `${who}님의 전광판이 가상 타임스퀘어에 걸려 있어요`, url: base + '/rt/card/' + slot };
  }
  if (wish) {
    const id = String(wish.id || '');
    if (!/^[0-9a-z]{10}$/.test(id) || own || wish.mine === true) return null;
    const who = String(wish.nick || '').trim() || '누군가';
    return { kind: 'wish_other', title: `${who}님의 소원`, text: `"${String(wish.txt || '')}" — 가상 타임스퀘어에 걸린 소원이에요`, url: base + '/rt/w/' + id };
  }
  return null;
}

export function linkedActor(id, flag) {
  return flag === true || String(id || '').startsWith('user:');
}

export const CHEER_PHRASES = Object.freeze([
  '응원해요', '오늘도 빛나요', '이름이 보여요', '같이 걸어요',
  '대단해요', '축하해요', '힘을 내요', '보고 있어요',
  '최고예요', '내일도 켜요', '우리 편이에요', '전광판에 걸렸어요',
]);

export const BAN_WORDS = Object.freeze([
  '씨발', '시발', '병신', '좆', '지랄',
  'fuck', 'shit', 'bitch', 'nigger', 'nigga',
]);

export const LINK_HOSTS = Object.freeze([
  'instagram.com', 'www.instagram.com',
  'threads.net', 'www.threads.net',
  'youtube.com', 'www.youtube.com', 'youtu.be', 'm.youtube.com',
  'smartstore.naver.com',
]);

export function blockedText(text) {
  const hay = String(text || '').toLowerCase();
  return BAN_WORDS.some((w) => hay.includes(String(w).toLowerCase()));
}

export function allowedLink(url) {
  const raw = String(url || '');
  if (!raw.startsWith('https://') || raw.length > 200) return null;
  let host = '';
  try { host = new URL(raw).hostname.toLowerCase(); } catch { return null; }
  const ok = LINK_HOSTS.some((h) => host === h || host.endsWith('.' + h));
  return ok ? raw.slice(0, 200) : null;
}

export function statsFromCounts(counts) {
  const n = (k) => {
    const v = Math.floor(Number(counts?.[k]));
    return Number.isFinite(v) && v > 0 ? v : 0;
  };
  const visits = n('page_landing');
  const enters = n('enter_square');
  return {
    visits,
    enter_rate: visits ? Math.round((enters / visits) * 100) : 0,
    taxi_trips: n('taxi_dropoff'),
    billboard_claims: n('board_claim'),
    outbound_clicks: n('outlink_click'),
    account_conversions: n('auth_login_success'),
  };
}

// ---- the gift funnel (2026-11-29) ------------------------------------------------------------------------------------------------
// Measured first, so the growth modules after it (co-op tiers, film ticker, landing copy, the upgrade card) are judged by numbers. Each
// step is one /rt/event name (EVENT_NAMES) on the existing first-party pipe: no route and no table of its own, no contact data. The Meter
// instance 'ev' counts them per KST day (worker.js evSum `events`, and `split` by the properties in EV_SPLIT); the operator screen's
// 📊 퍼널 tab lays them out with FUNNEL_RATIOS. landing_view is page_landing (`/`, ui.js); share_link_click is share_link (the plaza's
// share sheet and the gift pages' 공유하기 / 링크 복사). The gift pages send theirs through funnel.js.
export const FUNNEL = Object.freeze([
  ['page_landing', '랜딩'], ['create_start', '만들기 시작'], ['create_complete', '만들기 완료'], ['share_link', '링크 공유'],
  ['rolling_paper_submit', '롤링페이퍼'], ['post_sign_create_click', '남긴 뒤 만들기'], ['video_generate_complete', '영상 완성'],
  ['video_save_or_share', '영상 저장·공유'], ['upgrade_fake_door_view', '업그레이드 카드 봄'], ['upgrade_fake_door_click', '업그레이드 클릭'], ['upgrade_waitlist_submit', '대기 신청'],
]);
// [key, label, numerator, denominator]
export const FUNNEL_RATIOS = Object.freeze([
  ['made_per_land', '완료/랜딩', 'create_complete', 'page_landing'],
  ['paper_per_made', '롤링페이퍼/완료', 'rolling_paper_submit', 'create_complete'],
  ['make_per_paper', '남긴 뒤 만들기/롤링페이퍼', 'post_sign_create_click', 'rolling_paper_submit'],
  ['kept_per_video', '저장·공유/영상', 'video_save_or_share', 'video_generate_complete'],
  ['door_per_view', '업그레이드/카드 봄', 'upgrade_fake_door_click', 'upgrade_fake_door_view'], // the fake door's own conversion (2026-11-29)
  ['door_per_made', '업그레이드/완료', 'upgrade_fake_door_click', 'create_complete'],
  ['wait_per_door', '대기 신청/업그레이드', 'upgrade_waitlist_submit', 'upgrade_fake_door_click'],
]);
const FUNNEL_OLD = new Set(['page_landing', 'share_link']); // counted before this round too
// One day of the operator's daily stats readout -> { day, known, counts: { name: n | null }, ratios: { key: percent (one decimal) | null } }. known: the
// day was summed by code that keeps `split` (this round's), so its 0 is a 0; an older day's new steps are unknown (null). A ratio is null
// when either side is unknown or its denominator is 0. It is not capped at 100: a maker who came in on a board page never saw `/`.
export function funnelDay(d) {
  const ev = d && d.events && typeof d.events === 'object' ? d.events : {}, known = !!(d && d.split && typeof d.split === 'object');
  const n = (k) => { const v = Math.floor(Number(ev[k])); return Number.isFinite(v) && v > 0 ? v : 0; };
  const counts = {}; for (const [k] of FUNNEL) counts[k] = known || FUNNEL_OLD.has(k) ? n(k) : null;
  const ratios = {}; for (const [key, , a, b] of FUNNEL_RATIOS) ratios[key] = counts[a] == null || !counts[b] ? null : Math.round((counts[a] / counts[b]) * 1000) / 10;
  return { day: String(d?.day || ''), known, counts, ratios };
}
// The properties a day's count is split by (worker.js evSum `split`: { 'page_landing.src': { kakao: 3, direct: 9 } }). SPLIT_MAX values a
// day per name.prop; any value past them is counted as SPLIT_OTHER. Values were already cut to 40 characters by the Worker (evProps).
export const EV_SPLIT = Object.freeze({ page_landing: ['src', 'inapp', 'utm'], share_link: ['kind', 'where', 'via', 'how'], create_complete: ['occ', 'me'], video_generate_complete: ['kind'], video_save_or_share: ['how', 'kind'], post_sign_create_click: ['where'], upgrade_fake_door_view: ['where', 'ct'], upgrade_fake_door_click: ['where', 'ct'], upgrade_waitlist_submit: ['where'] });
export const SPLIT_MAX = 20, SPLIT_OTHER = '(기타)';
export function splitAdd(split, name, p) {
  const keys = Object.prototype.hasOwnProperty.call(EV_SPLIT, name) ? EV_SPLIT[name] : null; if (!keys || !p || !split) return split;
  let o; try { o = typeof p === 'string' ? JSON.parse(p) : p; } catch { return split; }
  if (!o || typeof o !== 'object') return split;
  for (const k of keys) {
    const v = o[k]; if (typeof v !== 'string' && !(typeof v === 'number' && Number.isFinite(v))) continue;
    const id = name + '.' + k, box = split[id] || (split[id] = {});
    let val = String(v).slice(0, 40); if (!val || val === '__proto__' || (!Object.prototype.hasOwnProperty.call(box, val) && Object.keys(box).length >= SPLIT_MAX)) val = SPLIT_OTHER;
    box[val] = (Number(box[val]) || 0) + 1;
  }
  return split;
}
// Which app's own browser a page is in (the landing's inapp): the apps isInAppWebView and realrules.js inAppBrowser know; 'other' for one
// isInAppWebView knows by a mark not named here, 'none' outside them. Threads first: its app is Instagram's and may say so.
export function inAppKind(ua) {
  const s = String(ua || '');
  if (/Barcelona|Threads/i.test(s)) return 'threads';
  if (/KAKAOTALK/i.test(s)) return 'kakao';
  if (/Instagram/i.test(s)) return 'instagram';
  if (/NAVER\(inapp/i.test(s)) return 'naver';
  if (/Twitter/i.test(s)) return 'x';
  if (/FBAN|FB_IAB|FBAV/i.test(s)) return 'facebook';
  if (/Line\//i.test(s)) return 'line';
  if (/DaumApps/i.test(s)) return 'daum';
  if (/everytimeApp/i.test(s)) return 'everytime';
  return isInAppWebView(s) ? 'other' : 'none';
}
// Where a landing came from (page_landing src), one of a fixed set: 'utm' (with utm: the utm_source, lower case, 24 characters at most),
// a link of the site's own by its key (inv, wish, board ?focus=, gift ?gb=, team, ref), else the referrer's site by kind (kakao, instagram,
// naver, x, threads, facebook, youtube, daum, google, search, self: this site, web: any other), else 'direct'. Never the address itself.
const LAND_LINKS = [['inv', 'inv'], ['wish', 'wish'], ['focus', 'board'], ['gb', 'gift'], ['team', 'team'], ['tribe', 'team'], ['ref', 'ref']];
const REF_SITES = [[/(^|\.)(kakao\.com|kakao\.co\.kr|kakaocdn\.net)$/, 'kakao'], [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)naver\.(com|me)$/, 'naver'],
  [/^t\.co$|(^|\.)(x\.com|twitter\.com)$/, 'x'], [/(^|\.)threads\.(net|com)$/, 'threads'], [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'facebook'],
  [/(^|\.)youtube\.com$|^youtu\.be$/, 'youtube'], [/(^|\.)daum\.net$/, 'daum'], [/(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/, 'google'], [/(^|\.)(bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org)$/, 'search']];
export const LAND_SRC = Object.freeze(['utm', ...new Set(LAND_LINKS.map((x) => x[1])), ...REF_SITES.map((x) => x[1]), 'self', 'web', 'direct']);
export const utmSlug = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9_.-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
export function landingFacts(search, referrer, ua, host = '') {
  let q; try { q = new URLSearchParams(String(search || '').replace(/^\?/, '')); } catch { q = new URLSearchParams(); }
  const out = { src: 'direct', inapp: inAppKind(ua) }, utm = utmSlug(q.get('utm_source'));
  if (utm) return { ...out, src: 'utm', utm };
  for (const [k, kind] of LAND_LINKS) if (q.get(k)) return { ...out, src: kind };
  let h = ''; try { h = referrer ? new URL(String(referrer)).hostname.toLowerCase() : ''; } catch { h = ''; }
  if (!h) return out;
  if (host && h === String(host).toLowerCase().replace(/:\d+$/, '')) return { ...out, src: 'self' };
  for (const [re, kind] of REF_SITES) if (re.test(h)) return { ...out, src: kind };
  return { ...out, src: 'web' };
}
// rolling_paper_submit's properties from the POST /rt/gift/<id>/paper answer: n, the board's line count now. tier_upgraded is the co-op
// tiers' slot (growth module 1, not built yet): 1 or 0 once that answer carries `tier_upgraded`, left out until then.
export function paperProps(r) {
  const o = {}, n = Math.floor(Number(r?.n));
  if (Number.isFinite(n) && n >= 0) o.n = n;
  if (r && r.tier_upgraded != null) o.tier_upgraded = r.tier_upgraded ? 1 : 0;
  return o;
}
// video_save_or_share's how from giftfilm.js saveBlob ('shared' | 'saved' | 'cancel'): '' for a cancel, when nothing was kept.
export const keptHow = (r) => (r === 'shared' ? 'share' : r === 'saved' ? 'download' : '');
