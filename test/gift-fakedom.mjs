// The small fake document the gift page tests load giftpage.js and gift.js into (2026-11-29: out of test/gift.test.mjs, so
// test/ux-1129-gift.test.mjs can use it too). Not a test file itself (no .test. in the name).
import assert from 'node:assert/strict';

// ---- the light pages and the plaza glue in a small fake document -----------------------------------------------------------------
// No browser here: just enough of a DOM for giftpage.js and gift.js to build what they show, so a test can press a button and read
// the page and what was sent. Canvas drawing goes nowhere. Timers, intervals and animation frames are kept and never run by
// themselves (P.timers() runs the timeouts, P.tick() the one-second lines). Each load is a fresh module instance.
// touch: a phone (the pointer is not a mouse: matchMedia('(pointer: fine)') is false). embed: the page is in the plaza's frame (?in=1 is
// the caller's to put in search); what it tells the plaza is kept in P.posted.
let LOADS = 0;
export function fakeDom({ path = '/gift', search = '', data = null, store = {}, at = 0, respond = () => ({}), rec = false, touch = false, embed = false } = {}) {
  const sent = [], timeouts = [], ticks = [], winOn = {}, docOn = {}, swOn = {}, copied = [], shared = [], posted = [], P = { sent, store, copied, shared, posted, winOn, docOn, swOn, skew: at ? at - Date.now() : 0 };
  const ink = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : () => ink), set: (t, k, v) => { t[k] = v; return true; } });
  const text = (v) => ({ nodeType: 3, textContent: String(v), parent: null });
  const REFLECT = new Set(['hidden', 'disabled', 'href', 'id', 'type', 'src', 'title', 'placeholder']);
  const el = (tag) => {
    const n = { tag: String(tag).toLowerCase(), nodeType: 1, kids: [], attrs: {}, on: {}, style: {}, className: '', value: '', parent: null, hidden: false, disabled: false, width: 0, height: 0 };
    const adopt = (c) => { const k = c && c.nodeType ? c : text(c); if (k.parent) k.parent.kids = k.parent.kids.filter((x) => x !== k); k.parent = n; return k; };
    Object.assign(n, {
      append(...cs) { for (const c of cs) n.kids.push(adopt(c)); }, prepend(...cs) { n.kids.unshift(...cs.map(adopt)); },
      after(c) { const i = n.parent.kids.indexOf(n); const k = c; if (k.parent) k.parent.kids = k.parent.kids.filter((x) => x !== k); k.parent = n.parent; n.parent.kids.splice(i + 1, 0, k); },
      replaceChildren(...cs) { for (const k of n.kids) k.parent = null; n.kids = []; n.append(...cs); },
      remove() { if (n.parent) n.parent.kids = n.parent.kids.filter((x) => x !== n); n.parent = null; },
      contains(o) { for (let x = o; x; x = x.parent) if (x === n) return true; return false; },
      setAttribute(k, v) { n.attrs[k] = String(v); if (REFLECT.has(k)) n[k] = k === 'hidden' || k === 'disabled' ? true : String(v); if (k === 'width' || k === 'height') n[k] = Number(v); },
      getAttribute: (k) => n.attrs[k] ?? null, addEventListener(t, f) { (n.on[t] ||= []).push(f); }, removeEventListener() {},
      focus(o) { doc.activeElement = n; n.focused = o || {}; }, matches: () => false, getContext: () => ink, canPlayType: () => '', play: () => Promise.resolve(), pause() {}, showPicker() {},
    });
    Object.defineProperty(n, 'textContent', { get: () => n.kids.map((k) => k.textContent).join(''), set(v) { n.replaceChildren(); if (v != null && v !== '') n.append(String(v)); } });
    Object.defineProperty(n, 'isConnected', { get: () => { for (let x = n; x; x = x.parent) if (x === app || x === doc.body) return true; return false; } });
    return n;
  };
  // The root element (<html>): its classes and its style properties are kept, so a test can read html.kb, html.hasbar, --barh.
  const classes = new Set(), props = {};
  const root = { classes, props, classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), toggle: (c, on) => { const v = on === undefined ? !classes.has(c) : !!on; if (v) classes.add(c); else classes.delete(c); return v; }, contains: (c) => classes.has(c) },
    style: { setProperty: (k, v) => { props[k] = String(v); }, removeProperty: (k) => { delete props[k]; } } };
  P.root = root;
  const app = el('main'), dataTag = data ? { textContent: JSON.stringify(data) } : null, toolWish = el('button');
  const doc = { getElementById: (id) => (id === 'app' ? app : id === 'gift-data' ? dataTag : id === 'view' ? el('canvas') : null), createElement: el, createTextNode: text, querySelector: () => toolWish,
    documentElement: root, head: el('head'), body: el('body'), activeElement: null, hidden: false, addEventListener(t, f) { (docOn[t] ||= []).push(f); }, removeEventListener() {} };
  doc.createElementNS = (ns, tag) => el(tag); // the line icon of the frame's close button (gift.js)
  el('div').append(toolWish); // the HUD's 🌠 button has a parent (gift.js puts 🎁 after it)
  P.tools = toolWish.parent;
  const loc = { pathname: path, search, hash: '', origin: 'https://sq.example', reloads: 0, reload() { loc.reloads++; }, get href() { return loc.origin + loc.pathname + loc.search; }, set href(v) { loc.went = String(v); } };
  // The session history of this document: entries with their state, as pushState and replaceState leave them.
  const entries = [{ url: path + search, state: null }]; let cur = 0;
  const hist = { scrollRestoration: 'auto', get state() { return entries[cur].state; },
    pushState(s, t, url) { entries.splice(cur + 1); entries.push({ url: String(url), state: s }); cur++; go(url); }, replaceState(s, t, url) { entries[cur] = { url: String(url), state: s }; go(url); },
    back() { P.step(-1); }, go(d) { P.step(Number(d) || 0); }, get length() { return entries.length; }, get index() { return cur; } };
  const go = (url) => { const u = new URL(String(url), loc.origin); loc.pathname = u.pathname; loc.search = u.search; };
  const win = { addEventListener(t, f) { (winOn[t] ||= []).push(f); }, removeEventListener() {}, scrollTo() {}, postMessage() {} }; win.parent = embed ? { postMessage(m) { posted.push(m); } } : win;
  const realNow = Date.now;
  const globals = {
    document: doc, window: win, location: loc, history: hist,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); } },
    navigator: { userAgent: 'test', sendBeacon: () => true, clipboard: { async writeText(t) { copied.push(String(t)); } }, share: null, serviceWorker: { addEventListener(t, f) { swOn[t] = f; } } },
    fetch: async (url, opt = {}) => { sent.push({ url: String(url), method: opt.method || 'GET', body: typeof opt.body === 'string' ? JSON.parse(opt.body) : opt.body, auth: opt.headers?.authorization || '' }); const r = respond(String(url), opt); return { ok: !!r, status: r ? 200 : 404, json: async () => r || { ok: false }, blob: async () => new Blob([]) }; },
    requestAnimationFrame: () => 0, cancelAnimationFrame() {}, scrollTo() {}, scrollY: 0, matchMedia: (q) => ({ matches: /pointer:\s*fine/.test(q) ? !touch : /pointer:\s*coarse/.test(q) ? touch : false }),
    setInterval: (f) => { ticks.push(f); return 0; }, clearInterval() {}, setTimeout: (f, ms) => { timeouts.push({ f, ms }); return 0; }, clearTimeout() {},
    // rec: a browser that can record a canvas (giftfilm.js canRecord); without it the two names are undefined, as in an in-app browser.
    MediaRecorder: rec ? function MediaRecorder() {} : undefined, HTMLCanvasElement: rec ? { prototype: { captureStream() {} } } : undefined,
  };
  const before = Object.fromEntries(Object.keys(globals).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const [k, value] of Object.entries(globals)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  Date.now = () => realNow() + P.skew;
  const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  const walk = (n, out = []) => { if (n.nodeType === 1) { out.push(n); for (const k of n.kids) walk(k, out); } return out; };
  const shown = (n) => { for (let x = n; x; x = x.parent) if (x.hidden) return false; return true; };
  Object.assign(P, {
    app, doc, loc, settle, shown,
    /** The browser's back (-1) or forward (1) within this document: that entry's address and state, then popstate. */
    async step(d) { cur = Math.max(0, Math.min(entries.length - 1, cur + d)); go(entries[cur].url); for (const f of winOn.popstate || []) f(); await settle(); },
    done() { Date.now = realNow; for (const [k, d] of Object.entries(before)) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } },
    async load(file) { const m = await import('../' + file + '?load=' + (++LOADS)); await settle(); return m; },
    all: (tag, root = app) => walk(root).filter((n) => n.tag === tag),
    /** The button or link on screen whose words match (hidden ones are not on screen). */
    btn: (re, root = app) => walk(root).find((n) => (n.tag === 'button' || n.tag === 'a') && shown(n) && re.test(n.textContent)) || null,
    heads: (tag = 'h2') => walk(app).filter((n) => n.tag === tag && shown(n)).map((n) => n.textContent),
    says: (re) => walk(app).some((n) => shown(n) && n.kids.some((k) => k.nodeType === 3 && re.test(k.textContent))),
    async press(n, ev = {}) { assert.ok(n, 'the button is on screen'); for (const f of n.on.click || []) await f({ preventDefault() {}, target: n, ...ev }); await settle(); },
    /** The form's submit as a person gets there: on the maker's steps, 다음 (a submit before the last step) until the last step, then 걸기
     *  (or the step where a field was refused, which stays); any other form at once. */
    async submit() {
      const f = walk(app).find((n) => n.tag === 'form'); assert.ok(f, 'a form');
      const no = () => walk(f).find((n) => n.className === 'stepno')?.textContent || '';
      for (let i = 0; i < 4; i++) { const was = no(), last = !was || /^(\d+) \/ \1$/.test(was); for (const s of f.on.submit) await s({ preventDefault() {} }); await settle(); if (last || no() === was || !f.isConnected) break; }
    },
    input: (id) => walk(app).find((n) => n.attrs.id === id) || null,
    async timers() { for (const t of timeouts.splice(0)) await t.f(); await settle(); }, timeouts,
    tick() { for (const f of ticks) f(); },
    /** A key pressed with the cursor in this document (on: P.winOn or P.docOn). Says whether a listener took it for itself. */
    async key(on, key, more = {}) { const e = { key, isComposing: false, keyCode: 0, defaultPrevented: false, stopped: false, preventDefault() { e.defaultPrevented = true; }, stopPropagation() { e.stopped = true; }, ...more }; for (const f of on.keydown || []) f(e); await settle(); return e; },
    /** Every button and link on screen. */
    controls: (root = app) => walk(root).filter((n) => (n.tag === 'button' || n.tag === 'a') && shown(n)),
    seen: (id, e) => { try { return !!JSON.parse(store.kts_gseen || '{}')[id + ':' + e]; } catch { return false; } },
  });
  return P;
}
export const GUEST = () => JSON.stringify({ token: 'g1.test.token', exp: 4102444800 }); // a guest this browser already has: nothing is minted
