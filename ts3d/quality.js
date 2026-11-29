// The 3D plaza's graphics tier and pixel ratio, without three.js: main.js decides them before the plaza module is loaded (the landing's
// html.lowfx look is the same tier), and timesSquare3d.js uses the same rules when it is given none.
//   low     every phone, tablet, small screen and in-app browser: no reflection, half-size bloom, DPR at most 1.5
//   medium  a desktop with 4 GB or 4 cores or less
//   high    other desktops
// ?q=low|medium|high still picks one for a test. A phone or an in-app browser stays on the low path whatever the settings sheet saved
// (그래픽 품질 applies to a desktop), and its pixel ratio is never over PHONE_DPR whatever the tier.
export const TIERS = Object.freeze(['low', 'medium', 'high']);
export const MOBILE_UA = /Android|iPhone|iPad|iPod|Mobile/i;
export const DPR_CAP = Object.freeze({ high: 1.75, medium: 1.25, low: 1.5 });
export const PHONE_DPR = 1.5;

/** A phone-like session: a coarse pointer, a small screen or a mobile user agent. */
export function phoneLike({ coarse = false, minSide = 1024, ua = '' } = {}) {
  return !!coarse || Number(minSide) < 600 || MOBILE_UA.test(String(ua || ''));
}
/** The tier. q: the ?q= override; saved: the settings sheet's choice ('auto' or a tier); phone / inApp: phoneLike, isInAppWebView. */
export function plazaTier({ q = '', saved = 'auto', phone = false, inApp = false, mem = 8, cores = 8 } = {}) {
  if (TIERS.includes(q)) return q;
  if (phone || inApp) return 'low';
  if (TIERS.includes(saved)) return saved;
  if ((Number(mem) || 8) <= 4 || (Number(cores) || 8) <= 4) return 'medium';
  return 'high';
}
/** The largest device pixel ratio the renderer uses for a tier. */
export function dprCap(tier, phone = false) {
  const cap = DPR_CAP[tier] || DPR_CAP.low;
  return phone ? Math.min(PHONE_DPR, cap) : cap;
}
/** This browser's own facts for phoneLike / plazaTier (a browser only). */
export function deviceFacts() {
  const g = globalThis, nav = g.navigator || {};
  const tryOr = (f, d) => { try { return f() ?? d; } catch { return d; } };
  return {
    q: tryOr(() => new URLSearchParams(g.location.search).get('q'), ''),
    coarse: tryOr(() => g.matchMedia('(pointer: coarse)').matches, false),
    minSide: tryOr(() => Math.min(g.innerWidth, g.innerHeight), 1024),
    ua: String(nav.userAgent || ''), mem: nav.deviceMemory || 8, cores: nav.hardwareConcurrency || 8,
  };
}
