// 업그레이드 카드 (성장 계획 모듈 4-2, a fake door; 2026-11-29, the owner approved it): one quiet card on the gift owner's page (right after
// making and on later visits, 내 전광판 too; never the recipient's page, never the landing) that asks "기다리지 않고 바로 타임스퀘어 메인 타워로
// 올릴까요?" with the three perks a paid order can put on a board, and a button that takes no money: it opens a sheet that says the upgrade
// is not open yet and offers the "열리면 알림" web push (the ladder's own path, with its advertising consent). It measures who would pay
// (funnel.js: upgrade_fake_door_view, _click, upgrade_waitlist_submit) before payment exists.
// Pure: the Worker (giftsrv.js, worker.js /rt/config) and the page (giftpage.js doorCard) read the same switch, words and numbers.
// Nothing here is untrue once payment opens: each line is a perk the code already gives a paid order (giftrules.js PERK / TIERS: long =
// GIFT.paidHours, clean = the films without the watermark, tower = the main tower minute at a time the owner picks without the friends).
// No contact data (no email, no Instagram id), no coupon, no "7일", no "영구 소장": the owner's draft was made true (2026-11-29 brief).
import { GIFT, spanText, timesText, won } from './giftrules.js';
import { TOWER } from './towerrules.js';

// The Worker switch: on only when FAKE_DOOR_ON is exactly "1" (like INVITE_ON). Not in wrangler.jsonc vars: off until the owner sets it.
// /rt/config then carries door: true (no field while it is off), and POST /rt/gift/<id>/interest takes act 'door'.
export const fakeDoorOn = (env) => env?.FAKE_DOOR_ON === '1';

// t: the "열리면 알림" opt-in row's tier in the gift store (gi(uid, t)): 9, apart from the ladder's 1..3, so the operator's 알림 신청 counts
// tell the card's sign-ups from the ladder's; the opening notice (/rt/admin/gift/notify) goes to every consented account either way.
// price: the owner's number for the card's button (the package of all three perks); it is a question, nothing is sold at it.
const PRICE = 3900;
export const DOOR = Object.freeze({
  t: 9,
  price: PRICE,
  admin: '업그레이드 카드',
  title: '기다리지 않고 바로 타임스퀘어 메인 타워로 올릴까요?',
  items: Object.freeze([
    Object.freeze({ icon: 'crown', big: `친구 ${TOWER.friends}명을 기다리지 않고 메인 타워 1분을 원하는 시각에`, small: `전광판이 걸린 시간 안에서, 그날 ${TOWER.perDay}자리 안에서` }),
    Object.freeze({ icon: 'clock', big: `광장 전광판에 ${spanText(GIFT.paidHours)} 동안`, small: `무료 ${spanText(GIFT.hours)}의 ${timesText(GIFT.paidHours / GIFT.hours)}` }),
    Object.freeze({ icon: 'film', big: '워터마크 없는 15초 축하 영상', small: '실사 영상의 ‘AI 합성’ 표시는 남아요' }),
  ]),
  button: `${won(PRICE)}으로 업그레이드`,
  disclose: '결제는 아직 열리지 않았어요 · 누르면 열릴 때 알림을 받을 수 있어요',
  // the sheet
  ask: '정식 업그레이드는 준비 중이에요. 열리면 알려 드릴까요?',
  askSub: '지금은 결제가 없어서 돈이 나가지 않아요. 이 전광판은 무료 그대로예요.',
  consent: '(선택) 광고성 정보 수신에 동의해요: 업그레이드가 열리면 이 기기로 (광고) 알림을 보내 드려요. 밤 9시부터 아침 8시까지는 보내지 않아요. 브라우저 알림을 끄면 언제든 그만 받아요. 이메일이나 연락처는 받지 않아요.',
  go: '열리면 알림 받기',
  busy: '알림 켜는 중…',
  no: '괜찮아요',
  done: '알림을 신청했어요',
  doneLine: '업그레이드가 열리면 이 기기로 한 번 알려 드릴게요.',
  tested: ' 방금 시험 알림을 보냈어요.',
  already: '이미 알림을 신청했어요. 업그레이드가 열리면 이 기기로 알려 드릴게요.',
  close: '닫기',
  fail: '신청하지 못했어요. 잠시 뒤 다시 눌러 주세요.',
});

// Whether the owner's page shows the card. cfg: the /rt/config answer (null when it did not come). The real ladder wins: with pay on
// (PAY_ON=1, cfg.pay.on) the page shows giftpage.js paidCard and never this. Not on a board whose free window is over (its perks would
// say nothing true any more), nor on one that already carries a paid perk (clean, or perks in the owner's read).
export function doorShows(cfg, g, now = Date.now(), perks = []) {
  if (!cfg || cfg.door !== true || cfg.pay?.on) return false;
  if (!g || Number(g.clean) === 1 || (Array.isArray(perks) && perks.length)) return false;
  return Number(now) < Number(g.b);
}
// The funnel's properties: where (fresh: right after making | owner: a later visit) and ct (the board's 협동 단계, 1..3).
export const DOOR_WHERE = Object.freeze(['fresh', 'owner']);
export function doorProps(where, ct) {
  const c = Math.floor(Number(ct));
  return { where: DOOR_WHERE.includes(where) ? where : 'owner', ct: c >= 1 && c <= 3 ? c : 1 };
}
