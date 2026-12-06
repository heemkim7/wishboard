// 오늘 할 일 (docs/superpowers/specs/2026-11-24-today-todo-design.md): the day's list built from the signals the plaza already has
// (kts_daily, the wish state, the team state, the pays), its progress, the next row, the phone pill, the notice words, the week's
// stamps and the once-a-day "all done" moment. No DOM, no storage, no clock: ui.js and main.js hand in the day (KST 'YYYY-MM-DD')
// and draw. It adds no point source: the values are the pays that already exist (BONUS attend/mission, QUEST cheer).

export const TODO = Object.freeze({
  cheerNeed: 3,    // 전광판 3곳 응원 (QUEST cheer): a lit board of someone else or a gift board on a screen, one count (worker.js Room.cheerLand)
  cheerPts: 45,    // 15 on the first cheer (BONUS mission) + 30 on the third (QUEST cheer): today's pays, unchanged
  wishPts: 15,     // BONUS mission
  heartPts: 15,    // BONUS mission
  swapPts: 15,     // a 대신 row (watch, send): the BONUS mission of the row it stands in for, never a second one
  watchNeed: 3,    // 전광판 1분 관람하기: three 관람 pays (PAY.lounge.gapMs 20 s each), or three such ticks once today's 관람 points are used up
  nameMax: 12,     // the card's name, in code points (as the welcome card)
  keepDays: 14,    // stamps kept on the device
  cardMs: 8000,    // the card on a street screen (as the welcome card)
  payWaitMs: 10000, // a finished row's notice waits this long at most for its pay (QUEST cheer, BONUS mission); then it says no points
});
export const TODO_TEXT = Object.freeze({
  title: '오늘 할 일',
  sub: '매일 0시에 새로 시작해요',
  week: '이번 주 도장',
  gift: '이번 주 · 친구에게 선물 전광판 걸어 주기',
  chip: '🎉 오늘 할 일 완료',
  bye: '내일 또 만나요',
  teamValue: '팀 기록',
  cheerWait: '지금은 새로 응원할 남의 전광판이 없어요', // 남의: my own board was up and the line read as wrong (2026-12-03 플레이테스트 6-2) // the cheer row while nobody else's board is lit and no gift board of someone else is up (todoList cheerOpen false)
  cheerNone: '지금은 켜진 남의 전광판도, 걸린 선물 전광판도 없어요. 내 전광판은 내가 응원할 수 없어요. 친구가 전광판을 걸면 응원할 수 있어요', // its tap: no waypoint (ui.js guideQuest)
  cheerSeen: '켜진 남의 전광판은 오늘 다 응원했어요. 서로 다른 전광판 3곳이어야 해요. 다른 전광판이 켜지면 이어서 셀 수 있어요', // its tap when every board up now was counted today
  heartWait: '지금은 하트를 줄 남의 소원이 없어요', // the heart row while no wish of someone else from today is left to heart (todoList heartOpen false)
  watch: '전광판 1분 관람', // 대신 for 전광판 3곳 응원 while it waits (row names stay within 9: the phone pill)
  send: '소원 링크 보내기', // 대신 for 소원에 하트 1개 while it waits (my wish is up): the wish sheet's 친구에게 하트 부탁하기
  sendFirst: '소원 걸고 보내기', // the same before my wish is up
  swap: '대신', // the small tag in front of a 대신 row
});
const WD = ['월', '화', '수', '목', '금', '토', '일'];
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const int = (n) => Math.max(0, Math.floor(Number(n) || 0));
const cut = (s, n) => Array.from(String(s ?? '').trim()).slice(0, n).join('').trim();

// ---- days (KST 'YYYY-MM-DD', computed in UTC so the host's zone never matters) ----------------------------------------------
export function dayAdd(day, n) {
  if (!DAY_RE.test(String(day))) return '';
  const [y, m, d] = String(day).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + Math.trunc(Number(n) || 0))).toISOString().slice(0, 10);
}
/** The Monday of day's week (KST weeks run Monday to Sunday). */
export function weekStart(day) {
  if (!DAY_RE.test(String(day))) return '';
  const [y, m, d] = String(day).split('-').map(Number);
  return dayAdd(day, -((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7));
}

// ---- the list ---------------------------------------------------------------------------------------------------------------
/** Which row filled a BONUS mission slot today: the slot's own row, its 대신 row, or '' (neither yet). by: what ui.js kept when the slot
 *  was paid (kts_daily.by); before that the counters decide, the slot's own row first (ui.js payDue asks in the same order). */
export function slotBy(slot, s = {}) {
  const by = String(s.by?.[slot] || '');
  if (slot === 'cheer') return by === 'cheer' || by === 'watch' ? by : int(s.cheer) >= 1 ? 'cheer' : int(s.watch) >= TODO.watchNeed ? 'watch' : '';
  if (slot === 'heart') return by === 'heart' || by === 'send' ? by : s.heart === true ? 'heart' : int(s.send) >= 1 ? 'send' : '';
  return '';
}
/** s: { attendPts, cheer (today's landed cheers), cheerDone (qPaid.cheer, the server's qc), cheerOpen (false: no lit board of someone
 *  else and no gift board of someone else on a screen to cheer now, the only cheers worker.js Room.cheer counts; null while the boards are not in; left out: open), wish / heart (true,
 *  false, or null when not known yet), heartOpen (false: no wish of someone else from today left to heart, worker.js wHeart; null or
 *  left out: open), watch / send (the 대신 counters), by (kts_daily.by: which row filled the cheer / heart mission slot), team (null while
 *  it is being decided, false when teams are not usable now, else { has: a team of mine, done: today's cheer for it is on record }) }.
 *  -> rows in the spec's order: { id, name, label, value, pts, done, known, wait?, why?, n?, need?, swap? }. team is a row only when
 *  { has, done } came: without it N is 4. A cheer or heart row not done while there is nothing to do it on waits (wait, why): it stays
 *  on the list, is not counted in n/N, is never the next row and is not known (no notice).
 *  대신 (콜드스타트, docs/cold-start-quests-plan-2026-12-06.md 상-2): while the cheer row waits and its mission slot is still free, 전광판 1분
 *  관람하기 (watch) stands under it; while the heart row waits, 내 소원 링크 보내기 (send). A 대신 row pays the slot's BONUS mission
 *  (swapPts), so the day's points never grow past what they were. Once it filled the slot it stays, done: the cheer row then shows what
 *  is left of it (the QUEST, +30), the heart row (whose only pay was that slot) leaves the list. swap: the row it stands in for. */
export function todoList(s = {}) {
  const n = Math.min(TODO.cheerNeed, int(s.cheer));
  const cheerDone = !!s.cheerDone || n >= TODO.cheerNeed;
  const cheerWait = s.cheerOpen === false && !cheerDone;
  const cheerBy = slotBy('cheer', s), heartBy = slotBy('heart', s);
  const heartDone = s.heart === true;
  const heartWait = s.heartOpen === false && !heartDone && heartBy !== 'send';
  const cheerPts = cheerBy === 'watch' ? TODO.cheerPts - TODO.swapPts : TODO.cheerPts;
  const swapRow = (id, name, swap, done) => ({ id, name, value: `+${TODO.swapPts}`, pts: TODO.swapPts, done, known: true, swap });
  const rows = [
    { id: 'attend', name: '출석', value: `+${int(s.attendPts)}`, pts: int(s.attendPts), done: true, known: true },
    { id: 'cheer', name: '전광판 3곳 응원', value: `+${cheerPts}`, pts: cheerPts, done: cheerDone, known: !cheerWait, n: cheerDone ? TODO.cheerNeed : n, need: TODO.cheerNeed, ...(cheerWait ? { wait: true, why: TODO_TEXT.cheerWait } : {}) },
    ...(cheerBy === 'watch' || (cheerWait && !cheerBy) ? [{ ...swapRow('watch', TODO_TEXT.watch, 'cheer', cheerBy === 'watch'), n: cheerBy === 'watch' ? TODO.watchNeed : Math.min(TODO.watchNeed, int(s.watch)), need: TODO.watchNeed }] : []),
    { id: 'wish', name: '소원 한 줄 걸기', value: `+${TODO.wishPts}`, pts: TODO.wishPts, done: s.wish === true, known: s.wish === true || s.wish === false },
    ...(heartBy === 'send' ? [] : [{ id: 'heart', name: '소원에 하트 1개', value: `+${TODO.heartPts}`, pts: TODO.heartPts, done: heartDone, known: !heartWait && (s.heart === true || s.heart === false), ...(heartWait ? { wait: true, why: TODO_TEXT.heartWait } : {}) }]),
    ...(heartBy === 'send' || (heartWait && !heartBy) ? [swapRow('send', s.wish === true ? TODO_TEXT.send : TODO_TEXT.sendFirst, 'heart', heartBy === 'send')] : []),
  ];
  if (s.team && typeof s.team === 'object') rows.push({ id: 'team', name: s.team.has ? '우리 팀 응원하기' : '응원 팀 고르기', value: TODO_TEXT.teamValue, pts: 0, done: !!(s.team.has && s.team.done), known: true });
  for (const r of rows) r.label = r.id === 'cheer' && !r.done && r.n > 0 ? `${r.name} (${r.n}/${r.need})` : r.name;
  return rows;
}
/** Every signal is in: the team was decided (in or out), the wish rows are known and the boards are in (cheerOpen not null). Only
 *  then can "all done" be said. */
export function todoSettled(s = {}) {
  return s.team !== null && s.team !== undefined && (s.wish === true || s.wish === false) && (s.heart === true || s.heart === false) && s.cheerOpen !== null;
}
/** n / N over the rows that can be done now: a waiting row (the cheer row with nothing to cheer) is not counted. */
export function todoProgress(list = []) {
  const rows = list.filter((r) => !r.wait);
  const N = rows.length, n = rows.filter((r) => r.done).length;
  return { n, N, all: N > 0 && n === N, frac: N ? n / N : 0 };
}
/** The next row to do: the first one not done and not waiting (the card's highlighted row, the pill, the notice's 다음). */
export function todoNext(list = []) { return list.find((r) => !r.done && !r.wait) || null; }

// ---- what changed ------------------------------------------------------------------------------------------------------------
/** { id: true (done) | false (known, not done) | null (not known) } for todoDiff. */
export function todoSnap(list = []) {
  const o = {};
  for (const r of list) o[r.id] = r.done ? true : r.known ? false : null;
  return o;
}
/** Rows finished between two snapshots: only a row seen not done and now done. A row that comes in already done (the wish list
 *  answering late, the team decided, a reload) was not finished just now and says nothing. */
export function todoDiff(prev = {}, next = {}) {
  return Object.keys(next).filter((id) => prev[id] === false && next[id] === true);
}
/** The whole-list moment is due: all rows done with every signal in, not yet had today on this device, and some row was seen open
 *  in this session (all done on arrival, e.g. finished on another device, is a gold stamp and no moment). */
export function allDue({ list = [], settled = false, day = '', allDay = '', sawOpen = false } = {}) {
  return !!day && settled && sawOpen && allDay !== day && todoProgress(list).all;
}
/** The card and the camera wait while something else has the screen: a lighting ceremony, a gift film being recorded, the lounge,
 *  a taxi ride, a bake round, the claim's proof bar, a sheet or a layer, a board focus or the photo frame (focus), an auto-walk (walk),
 *  the entry intro (intro), any scripted camera (cine: a focus link, a tour). 같이 춤추기 does not hold it. The notice and the stamp never wait. */
export function momentHold(o = {}) {
  return !!(o.cer || o.rec || o.lounge || o.driving || o.busy || o.baking || o.proof || o.focus || o.walk || o.intro || o.cine);
}

// ---- words ------------------------------------------------------------------------------------------------------------------
/** A finished row: '✓ 소원 한 줄 걸기 · +15 포인트 · 다음: 소원에 하트 1개'. pts: the points that arrived for it (the pays' own amounts),
 *  never the row's nominal value: a row finished with no pay (refused, paid on another device, offline, the team row) says none.
 *  No 다음 when nothing is left. */
export function itemNote(row, next, pts = 0) {
  if (!row) return '';
  return `✓ ${row.name}` + (int(pts) > 0 ? ` · +${int(pts)} 포인트` : '') + (next ? ` · 다음: ${next.name}` : '');
}
export function allNote(streak) { return `🎉 오늘 할 일을 다 했어요 · 출석 ${Math.max(1, int(streak))}일`; }
/** The day's attendance pay (PAY attend): '출석 3일 · +15 포인트 · 다음: 전광판 3곳 응원'. */
export function attendNote(streak, pts, next) {
  return `출석 ${Math.max(1, int(streak))}일` + (int(pts) > 0 ? ` · +${int(pts)} 포인트` : '') + (next ? ` · 다음: ${next.name}` : '');
}
/** The line under the card and the sheet's list. */
export function footLine({ all = false, streak = 0, tomorrow = 0 } = {}) {
  return all ? `오늘 할 일을 다 했어요 · 내일 오면 +${int(tomorrow)}` : `출석 ${int(streak)}일 · 내일 오면 +${int(tomorrow)}`;
}
/** The street-screen card: the welcome card's chip, name and bottom line (giftart.js paintWelcome) and the near screen's strip. */
export function cardText(nick, streak) {
  const name = cut(nick, TODO.nameMax);
  return { chip: TODO_TEXT.chip, name, line: `출석 ${Math.max(1, int(streak))}일째 · ${TODO_TEXT.bye}`, strip: `${name || '오늘'}님, 오늘 할 일을 다 했어요` };
}
/** The phone's goal pill, in the spec's order: (1) no board and a free slot open: the first board comes first (the goal's own words);
 *  (2) rows left: '할 일 n/N · <next>'; (3) all done: '오늘 할 일 완료 · 출석 N일' for the session it was done in (doneHere), else the goal.
 *  known: the goal line may be decided (overlay.js goalKnown); before that nothing shows. -> { kind: 'none'|'goal'|'todo'|'done', text, tag, rest }. */
// settled (todoSettled): until every signal is in, n/N would jump as rows arrive (the team row, the cheer wait), so the pill names the next row without numbers.
export function pillPlan({ known = false, held = 0, freeOpen = false, goal = '', list = [], doneHere = false, streak = 0, settled = true } = {}) {
  const none = { kind: 'none', text: '', tag: '', rest: '' };
  if (!known) return none;
  const g = String(goal || '');
  const asGoal = () => (g ? { kind: 'goal', text: g, tag: '', rest: g } : none);
  if (!(held > 0) && freeOpen) return asGoal();
  const p = todoProgress(list), next = todoNext(list);
  if (next) { const rest = settled ? `${p.n}/${p.N} · ${next.name}` : next.name; return { kind: 'todo', text: `할 일 ${rest}`, tag: '할 일', rest }; }
  if (p.all && doneHere) { const rest = `완료 · 출석 ${Math.max(1, int(streak))}일`; return { kind: 'done', text: `오늘 할 일 ${rest}`, tag: '오늘 할 일', rest }; }
  return asGoal();
}

// ---- the week's stamps (kept on the device, next to kts_daily) --------------------------------------------------------------
/** stamps: { 'YYYY-MM-DD': 1 attended | 2 all done }, cut to the last TODO.keepDays days up to `day` (nothing later, nothing malformed). */
export function keepStamps(stamps, day) {
  const out = {}, from = dayAdd(day, -(TODO.keepDays - 1));
  if (!from || !stamps || typeof stamps !== 'object') return out;
  for (const [d, v] of Object.entries(stamps)) {
    const lv = int(v);
    if (DAY_RE.test(d) && d >= from && d <= day && lv > 0) out[d] = Math.min(2, lv);
  }
  return out;
}
/** stamps with day raised to level (never lowered). */
export function markStamp(stamps, day, level) {
  const out = keepStamps(stamps, day);
  if (DAY_RE.test(String(day))) out[day] = Math.max(out[day] || 0, Math.min(2, int(level)));
  return out;
}
/** Seven cells, Monday to Sunday of day's week: { day, wd, state } with state 'all' (gold: all done), 'attend' (pale: attended),
 *  'today' (dashed: today, not all done yet), 'none' (a past day without a visit) or 'later'. Days before the stamps were kept come
 *  from the attendance streak (last and the streak-1 days before it). */
export function stampRow({ day = '', stamps = {}, streak = 0, last = '' } = {}) {
  const mon = weekStart(day);
  if (!mon) return [];
  const kept = keepStamps(stamps, day), run = int(streak), lastOk = DAY_RE.test(String(last)) ? String(last) : '';
  const first = lastOk && run > 0 ? dayAdd(lastOk, -(run - 1)) : '';
  // 'before': a past day earlier than anything this device knows (the first kept stamp, the streak's first day). Someone who came for
  // the first time on a Thursday did not miss Monday to Wednesday (2026-12-06 retest P1-6): those cells say 기록 없음, not 오지 않았어요.
  const since = [Object.keys(kept).sort()[0], first].filter(Boolean).sort()[0] || day;
  return WD.map((wd, i) => {
    const d = dayAdd(mon, i);
    const lv = Math.max(kept[d] || 0, first && d >= first && d <= lastOk ? 1 : 0);
    const state = d > day ? 'later' : lv >= 2 ? 'all' : d === day ? 'today' : lv >= 1 ? 'attend' : d < since ? 'before' : 'none';
    return { day: d, wd, state };
  });
}
/** A cell's name for a screen reader: '월요일 · 다 했어요'. */
export function stampName(c) {
  const what = { all: '오늘 할 일을 다 했어요', attend: '출석했어요', today: '오늘', none: '오지 않았어요', before: '기록 없음', later: '아직' }[c?.state] || '';
  return `${c?.wd || ''}요일${what ? ' · ' + what : ''}`;
}

// ---- the week's gift suggestion (not counted in n/N) ------------------------------------------------------------------------
/** mine: kts_gmine as the gift pages keep it (newest first, ids only, no dates). seen: the ids this plaza saw before, or null on the
 *  first look (then nothing is new: a board made before is no board made this week). -> { seen, fresh } with fresh true when a board
 *  appeared since. */
export function giftSeen(seen, mine) {
  const ids = (Array.isArray(mine) ? mine : []).map(String).filter((x) => /^[0-9a-z]{8}$/.test(x)).slice(0, 30);
  if (!Array.isArray(seen)) return { seen: ids, fresh: false };
  const had = new Set(seen.map(String));
  return { seen: ids, fresh: ids.some((x) => !had.has(x)) };
}
/** The suggestion is ticked: a gift board was made on this device this week (gw: the Monday of the week it was last seen made). */
export function giftDone(gw, day) { return !!gw && gw === weekStart(day); }

// ---- what kts_daily keeps across days for this list -------------------------------------------------------------------------
export function todoKeep(prev, day) {
  const p = prev && typeof prev === 'object' ? prev : {};
  return {
    stamps: keepStamps(p.stamps, day),
    allDay: String(p.allDay || '') === day ? day : '',   // the day the whole-list moment was said (notice and stamp)
    cardDay: String(p.cardDay || '') === day ? day : '', // the day its street-screen card was shown
    gw: DAY_RE.test(String(p.gw || '')) ? String(p.gw) : '',
    gs: Array.isArray(p.gs) ? p.gs.map(String).slice(0, 30) : null,
  };
}
