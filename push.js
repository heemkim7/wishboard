// Web push on this device: one flow for the plaza (ui.js: the push sheet, the wish card's 알림 켜기, the proof bar, 설정 › 알림) and the
// light gift pages (giftpage.js "열리면 알림", which loads this module only when that button is pressed and passes its own token).
// No static imports: a page that has none of the plaza's modules can load it.

// The real actor's token (guest or signed-in user), the same way profile.js and inbox.js get it; the stored guest token is the fallback.
async function bearer() {
  try {
    const { doToken } = await import('./net.js?v=202611301921');
    const tok = await doToken();
    if (tok) return tok;
  } catch { /* node tests have no session */ }
  let raw = '';
  try { raw = localStorage.getItem('masil_gt') || ''; } catch { raw = ''; }
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.token === 'string') return parsed.token;
  } catch { /* already a raw token */ }
  return raw;
}

// What the server sends right away (worker.js pushNow: taken, wish, wishwin).
export const PUSH_DONE = '알림을 켰어요. 내 전광판 불이 꺼지기 전이나 내 소원에 하트가 오면 알려 드려요.';
// The service worker every page registers (index.html registers it on load; the gift pages only when a person turns notifications on).
export const SW_URL = '/sw.js?v=11';
// 2026-11-29 (the owner: "알림 켜기 하면 뭔가 반응이 아무것도 없는데 켜진 게 맞는지 확인하고 싶어"): every step after the browser's own
// permission question (that one waits for the person) is raced against what is left of this budget, so a tap always ends in a line.
export const PUSH_MS = 8000;
// The test notification sent the moment it is on, and from 설정 › 알림 › 시험 알림 보내기: the person sees with their own eyes that it works.
export const PUSH_TEST = Object.freeze({ title: '알림이 켜졌어요', body: '이렇게 이 기기로 알려 드려요. 내 전광판 불이 꺼지기 전이나 내 소원에 하트가 오면요.', icon: '/icons/app-icon.jpg?v=7', tag: 'push-on' });

export function installHint(env) {
  if (env?.ios && !env?.standalone) return '홈 화면에 추가한 뒤 이 버튼을 누르세요';
  return '';
}

// Why a tap did not end with notifications on, in words a person can act on. code: what subscribePush returns.
const FAIL = Object.freeze({
  ios: '아이폰은 공유 › 홈 화면에 추가한 앱에서만 알림을 받을 수 있어요. 홈 화면에 추가한 뒤 이 버튼을 누르세요.',
  unsupported: '이 브라우저는 알림을 지원하지 않아요. 크롬이나 엣지, 사파리 최신 버전으로 여세요.',
  denied: '알림이 차단돼 있어요. 주소창 왼쪽 자물쇠(또는 브라우저 설정 › 사이트 설정)에서 알림을 허용한 뒤 다시 누르세요.',
  dismissed: '알림 허용을 누르지 않았어요. 주소창 옆에 작게 뜬 종 모양이나 알림 창에서 허용을 누른 뒤 다시 누르세요.',
  sw: '알림 준비가 끝나지 않았어요. 페이지를 새로 고친 뒤 다시 눌러 주세요.',
  key: '알림 서버에 닿지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.',
  subscribe: '브라우저가 알림 등록을 받지 않았어요. 잠시 뒤 다시 누르거나 크롬·사파리 최신 버전에서 해 주세요.',
  timeout: '알림을 켜는 데 너무 오래 걸려요. 연결을 확인하고 다시 눌러 주세요.',
  auth: '알림은 허용됐지만 아직 입장 전이라 등록하지 못했어요. 입장한 뒤 다시 눌러 주세요.',
  server: '알림은 허용됐지만 서버에 등록하지 못했어요. 잠시 뒤 다시 눌러 주세요.',
});
export function pushFail(code) { return FAIL[code] || FAIL.subscribe; }

// Chrome on a phone rejects a base64url string as applicationServerKey. 65-byte P-256 point, url-safe, padding optional.
export function keyBytes(k) {
  const s = String(k || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = s + '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** This device's notifications now: 'install' (an iPhone tab: only a home-screen app gets them), 'unsupported', 'blocked' (denied),
 *  'on' (allowed and subscribed), else 'off'. */
export function pushState({ supported = false, ios = false, standalone = false, permission = 'default', subscribed = false } = {}) {
  if (ios && !standalone) return 'install';
  if (!supported) return 'unsupported';
  if (permission === 'denied') return 'blocked';
  if (permission === 'granted' && subscribed) return 'on';
  return 'off';
}
// One state in words: label (the 설정 row's short state), line (what it means and what to do), act (the button it offers: 'on' turn on,
// 'test' a test notification, 'check' read the state again after allowing it in the browser, '' none), and off (whether 끄기 is offered).
const VIEW = Object.freeze({
  on: Object.freeze({ label: '켜짐', line: '알림이 켜져 있어요. 이 기기로 알려 드려요.', act: 'test', btn: '시험 알림 보내기', off: true }),
  off: Object.freeze({ label: '꺼짐', line: '내 전광판 불이 꺼지기 전이나 내 소원에 하트가 오면 알려 드려요.', act: 'on', btn: '알림 켜기', off: false }),
  blocked: Object.freeze({ label: '차단됨', line: FAIL.denied, act: 'check', btn: '허용했어요, 다시 확인', off: false }),
  unsupported: Object.freeze({ label: '이 브라우저는 안 돼요', line: FAIL.unsupported, act: '', btn: '', off: false }),
  install: Object.freeze({ label: '홈 화면 앱에서만', line: FAIL.ios, act: '', btn: '', off: false }),
});
export function pushView(state) { return VIEW[state] || VIEW.off; }

// The browser's names, from env when a test passes them.
function envOf(env = {}) {
  const g = globalThis;
  const nav = 'navigator' in env ? env.navigator : g.navigator;
  const N = 'Notification' in env ? env.Notification : g.Notification;
  const win = 'window' in env ? env.window : g.window;
  const ua = String(nav?.userAgent || '');
  let standalone = false;
  try { standalone = !!(win?.matchMedia?.('(display-mode: standalone)')?.matches) || nav?.standalone === true; } catch { standalone = false; }
  const supported = !!N && !!nav?.serviceWorker && !!win && 'PushManager' in win;
  // The browser's fetch and setTimeout are called through the window (E.send(...) with E as `this` is "Illegal invocation" in a real
  // browser: seen 2026-11-29 on the gift page's 열리면 알림, every first subscription ended at 'key').
  return { nav, N, win, ios: /iPhone|iPad/.test(ua), standalone, supported, send: env.fetch || ((...a) => g.fetch(...a)), later: env.setTimeout || ((f, ms) => g.setTimeout(f, ms)), now: env.now || (() => Date.now()) };
}
// p, or a rejection with { code, late: true } once ms have gone (a promise that never settles, such as serviceWorker.ready with no
// worker, ends too). A failure of p is { code } (one of ours passes through; the browser's own, a DOMException with a number code, does not).
const ours = (e) => !!e && typeof e.code === 'string' && e.code in FAIL;
function within(p, ms, code, later) {
  return new Promise((resolve, reject) => {
    const t = later(() => reject({ code, late: true }), Math.max(0, ms));
    Promise.resolve(p).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(ours(e) ? e : { code, e }); });
  });
}
// This page's registration of sw.js: the one already there, or registered now (the gift pages have none until here), once it is active.
async function registration(E, left) {
  const sw = E.nav.serviceWorker;
  let reg = null;
  try { reg = await within(sw.getRegistration ? sw.getRegistration() : null, left(), 'sw', E.later); } catch { reg = null; }
  if (!reg || !reg.active) {
    await within(sw.register(SW_URL), left(), 'sw', E.later);
    reg = await within(sw.ready, left(), 'sw', E.later);
  }
  return reg;
}

/** The state of this device (pushState), read without asking anything: the permission and whether a subscription is there. */
export async function readPush(env = {}) {
  const E = envOf(env);
  let permission = 'default', subscribed = false;
  try { permission = E.N ? E.N.permission : 'default'; } catch { permission = 'default'; }
  if (E.supported && permission === 'granted') {
    try {
      const reg = await within(E.nav.serviceWorker.getRegistration ? E.nav.serviceWorker.getRegistration() : E.nav.serviceWorker.ready, 3000, 'sw', E.later);
      subscribed = !!(await within(reg?.pushManager?.getSubscription?.(), 3000, 'sw', E.later));
    } catch { subscribed = false; }
  }
  return pushState({ supported: E.supported, ios: E.ios, standalone: E.standalone, permission, subscribed });
}

/** A notification shown by this device now (the same service worker as a real push). -> true when the browser took it. */
export async function testPush(env = {}, reg = null) {
  const E = envOf(env);
  try {
    const r = reg || await within(E.nav.serviceWorker.getRegistration ? E.nav.serviceWorker.getRegistration() : E.nav.serviceWorker.ready, 3000, 'sw', E.later);
    if (!r?.showNotification) return false;
    await within(r.showNotification(PUSH_TEST.title, { body: PUSH_TEST.body, icon: PUSH_TEST.icon, tag: PUSH_TEST.tag, data: { url: env.url || '/' } }), 3000, 'sw', E.later);
    return true;
  } catch { return false; }
}

/** Turns notifications on for this device and tells the server. env.token: () => the bearer (default: the plaza's actor); env.test: show
 *  the test notification once it is on; env.ms: the budget after the permission question.
 *  -> { ok, code, hint, granted, tested }: code 'on' or what went wrong (pushFail); granted: the browser allowed it (so a failure after it is
 *  the server's or the network's, and is said so). Never throws. */
export async function subscribePush(env = {}) {
  const E = envOf(env);
  const fail = (code, more = {}) => ({ ok: false, code, hint: pushFail(code), granted: false, tested: false, ...more });
  if (installHint({ ios: E.ios, standalone: E.standalone })) return fail('ios');
  if (!E.supported) return fail('unsupported');
  let perm = 'default';
  try { perm = E.N.permission; } catch { perm = 'default'; }
  if (perm === 'denied') return fail('denied');
  // Ask before anything else in this turn. A phone drops the prompt if the button is disabled first, or if the promise is left hanging.
  if (perm !== 'granted') {
    let asked = null;
    try { asked = E.N.requestPermission(); } catch { asked = null; }
    try { env.busy?.(); } catch { /* the button face is optional */ }
    if (asked) {
      let timer = 0;
      try {
        perm = await Promise.race([
          Promise.resolve(asked),
          new Promise((resolve) => { timer = E.later(() => resolve('default'), 12000); }),
        ]);
      } catch { perm = 'default'; }
      clearTimeout(timer);
    } else perm = 'default';
    if (perm === 'denied') return fail('denied');
    if (perm !== 'granted') return fail('dismissed'); // a quiet permission prompt (a small bell in the address bar) leaves it 'default'
  } else {
    try { env.busy?.(); } catch { /* the button face is optional */ }
  }
  const end = E.now() + (Number(env.ms) > 0 ? Number(env.ms) : PUSH_MS), left = () => Math.max(0, end - E.now());
  let reg = null, stage = 'sw';
  try {
    reg = await registration(E, left);
    stage = 'subscribe';
    let sub = await within(reg.pushManager.getSubscription(), left(), 'subscribe', E.later);
    if (!sub) {
      stage = 'key';
      const key = await within(E.send('/rt/push/key').then((r) => r.json()), left(), 'key', E.later);
      if (!key?.k) throw { code: 'key' };
      let raw = null;
      try { raw = keyBytes(key.k); } catch { throw { code: 'key' }; }
      stage = 'subscribe';
      sub = await within(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw }), left(), 'subscribe', E.later);
    }
    stage = 'server';
    const tok = env.token ? await env.token() : await bearer();
    if (!tok) return fail('auth', { granted: true });
    const res = await within(E.send('/rt/push', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: JSON.stringify({ s: sub.toJSON() }) }), left(), 'server', E.later);
    if (!res?.ok) return fail(res?.status === 401 ? 'auth' : 'server', { granted: true });
  } catch (e) {
    const code = ours(e) ? e.code : stage;
    // The push service not answering (a network that blocks it) is 'timeout'; every other step says its own line, the server's honestly.
    return fail(e?.late && code === 'subscribe' ? 'timeout' : code, { granted: true });
  }
  const tested = env.test ? await testPush(env, reg) : false;
  return { ok: true, code: 'on', hint: PUSH_DONE, granted: true, tested };
}

/** Turns notifications off for this device: the server forgets the endpoint (DELETE /rt/push, best effort) and the browser drops it.
 *  -> true when the browser has no subscription afterwards. */
export async function unsubscribePush(env = {}) {
  const E = envOf(env);
  try {
    const reg = await within(E.nav.serviceWorker.getRegistration ? E.nav.serviceWorker.getRegistration() : E.nav.serviceWorker.ready, 3000, 'sw', E.later);
    const sub = await reg?.pushManager?.getSubscription?.();
    if (!sub) return true;
    try {
      const tok = env.token ? await env.token() : await bearer();
      if (tok) await within(E.send('/rt/push', { method: 'DELETE', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: JSON.stringify({ e: sub.endpoint }) }), 4000, 'server', E.later);
    } catch { /* the browser's own unsubscribe below is what stops the pushes; a gone endpoint is dropped by the server later */ }
    return !!(await sub.unsubscribe());
  } catch { return false; }
}

// Subscriptions made before the immediate pushes only live in Supabase, so once per session an already allowed
// subscription is posted again (silently; no permission prompt, no UI). Resolves true when the server took it.
// env.force: post it now even if this session already did. The server binds an endpoint to whoever posts it (POST /rt/push
// replaces the actor), so after a sign-out this is what moves the subscription from the account to the new guest.
export async function resendPush(env = {}) {
  const N = 'Notification' in env ? env.Notification : globalThis.Notification;
  const nav = 'navigator' in env ? env.navigator : globalThis.navigator;
  const ss = 'session' in env ? env.session : (() => { try { return globalThis.sessionStorage; } catch { return null; } })();
  const send = env.fetch || globalThis.fetch;
  try {
    if (!N || N.permission !== 'granted' || !nav?.serviceWorker) return false;
    if (!env?.force && ss?.getItem?.('kts_push_resent') === '1') return false;
    const reg = await Promise.race([
      nav.serviceWorker.getRegistration ? nav.serviceWorker.getRegistration() : nav.serviceWorker.ready,
      new Promise((resolve) => setTimeout(() => resolve(null), 3000)),
    ]);
    const sub = await reg?.pushManager?.getSubscription?.();
    if (!sub) return false;
    try { ss?.setItem?.('kts_push_resent', '1'); } catch { /* private mode: at most once per page anyway */ }
    const tok = env.token || await bearer();
    if (!tok) return false;
    const res = await send('/rt/push', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: JSON.stringify({ s: sub.toJSON() }) });
    return !!res?.ok;
  } catch { return false; }
}
