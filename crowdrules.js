// 협동 승격 (co-op escalation, 2026-11-29, the owner: "추천대로 구현진행"): a gift board grows with the people who join it.
// Participants (pn) = the distinct rolling-paper writers of the board, one per network (the same network writing again counts once),
// plus the board's maker, whose own line counts as the first one: a new board starts at 1/3, never 0/3.
// Tier 1 (1–2): the ordinary street board. Tier 2 (3+): neon frame and fireworks on the board, the friends' names in the 15 s film.
// Tier 3 (10+): the main tower minute that day (booked by itself when one is free) and the gold badge.
// Pure: no DOM, no network (the Worker, the gift pages and the plaza all import it).
export const CROWD = Object.freeze({ t2: 3, t3: 10 });

/** The tier of a board with n participants (n counts the maker). */
export function crowdTier(n) {
  const k = Math.max(0, Math.floor(Number(n) || 0));
  return k >= CROWD.t3 ? 3 : k >= CROWD.t2 ? 2 : 1;
}

/** Where a board stands: { n, tier, goal, left, pct } — goal is the next tier's count (0 at tier 3), pct of that goal (0..100). */
export function crowdProgress(n) {
  const k = Math.max(1, Math.floor(Number(n) || 0)), tier = crowdTier(k);
  const goal = tier === 1 ? CROWD.t2 : tier === 2 ? CROWD.t3 : 0;
  return { n: k, tier, goal, left: goal ? goal - k : 0, pct: goal ? Math.min(100, Math.round((k / goal) * 100)) : 100 };
}

/** Whether going from a to b participants crossed into a new tier (the 레벨업 moment); the new tier, else 0. */
export function crowdUp(a, b) {
  const t0 = crowdTier(a), t1 = crowdTier(b);
  return t1 > t0 ? t1 : 0;
}

/** The friends who joined: the participants but the maker (pn 1 is the maker alone: 0). */
export const crowdFriends = (n) => Math.max(0, Math.max(1, Math.floor(Number(n) || 0)) - 1);
// 2026-11-29 (growth plan module 3): the small badge on the link card (giftart.js giftCardJpeg only, never the board itself) and the words
// a link preview counts with. '' while no friend has joined.
export const crowdJoinText = (n) => { const f = crowdFriends(n); return f ? `친구 ${f}명 참여` : ''; };

/** The progress line under the bar. */
export function crowdLine(n) {
  const p = crowdProgress(n);
  if (p.tier === 1) return `친구 ${p.left}명만 더 참여하면 불꽃놀이 연출과 친구 이름 합본 15초 영상이 열려요!`;
  if (p.tier === 2) return `친구 ${p.left}명이 더 모이면 타임스퀘어 메인 타워에 올라가요!`;
  return '메인 타워 주인공이 됐어요!';
}
