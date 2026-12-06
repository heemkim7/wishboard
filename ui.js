// Plaza UI: glass HUD, wallet, news wire, emote dock, prompts, bungeo-ppang timing game, 같이 춤추기 (dance.js),
// taxi HUD, city map + minimap, billboard / plot / ATM / settings / credits sheets, onboarding, touch controls, SFX.
import { paintBillboard, paintNeonSign, THEMES, makeCanvas, chars, fontsReady, tierOf, boardPhoto, photoReady, paintNameTag, paintRingFx, paintFrameSwatch } from './ts3d/art.js?v=202612062112';
import { LAYOUT, LOOP, insideLoop, PLOT_SLOTS, TAXI_STANDS, LANDMARKS } from './ts3d/layout.js?v=202612062112';
import { BALANCE, PAY, chainBoost, floorOf, slotName, josa, STREET_N, SLOT_SOON, slotOpen, SHOP_KINDS, shopTiles, shopItem, isPrimeSlot } from './balance.js';
import { createTeamUI } from './teamui.js?v=202612062112';
import { claimWizard, crowdFacts, firstStep, graduation, kstDay, newcomer, newcomerKnown, peopleTag, tutorialNext, silentGrad, wishStep, wishHeart, wishDraft, shareWish, present, msgText, pushAsk, PUSH_WHY } from './ftue.js?v=202612062112';
import { WISH, WISH_ERR, cleanWish, wishRejected, wishShareText, nickRefused, NICK_FIX } from './wish.js';
import { botNick } from './league.js';
import { backFields, returnGap, claimStarter, sheetStarts } from './growth.js?v=202612062112';
import { A2HS_KEY, VISITS_KEY, bumpVisits, isStandalone, isIosSafari, installMode, installDue, INSTALL_COPY, INSTALL_CRAMPED_Q } from './install.js?v=202612062112';
import { RECAP_KEY, RECAP_SHOWN_KEY, noteDay, noteHeld, noteHearts, noteClaim as recapClaim, recapDue, recapLines, recapShareText, weekOf } from './recap.js?v=202612062112';
import { nowMs } from './live.js';
import { TOWER, towerNews } from './towerrules.js';
import { cardUrl, vipShareLink, composeWishShot, kakaoFeed, kakaoSend, loadKakao, invited } from './share.js?v=202612062112';
import { inviteView } from './invite.js';
import { TILE, ROAD, AREA } from './ts3d/nyc.js?v=202612062112';
import { EMOTES, REACTIONS, AVATAR_COLORS, AVATAR_COLOR_NAMES, SPECIES } from './ts3d/avatarinfo.js?v=202612062112'; // no three.js: the landing loads ui.js before the plaza
import { trackEvent, statsOff, statsGpc, setStatsOff, landingProps } from './analytics.js?v=202612062112';
import { CHEER_PHRASES, SITE, accountLabel, allowedLink, blockedText, linkedActor, slotTier, freshBoards, otherShare, adActions } from './plaza-account.js';
import { codeStart, codeStep, codeView, otpField } from './mailcode.js?v=202612062112';
import { policyDoc } from './legal.js?v=202612062112';
import { setOperator, operatorInfo } from './legal.js?v=202612062112';
import { SUPPORT_KINDS, SUPPORT_TEXT, SUPPORT_CONSENT, SUP, supportFault, textLen, maintOf, maintLines, operatorLine } from './opsrules.js';
import { subscribePush, resendPush, readPush, testPush, unsubscribePush, pushView } from './push.js?v=202612062112';
import { bindSfx, bindMusic, play, setSound, haptic, musicVisible } from './audio.js?v=202612062112';
import { createBgm } from './bgm.js?v=202612062112';
import { radioAt, spanBucket } from './dance.js?v=202612062112';
import { stickVec, isTouchUI, stickRect, STICK_THROW, STICK_ENGAGE, bakeFlip, bakeBest, BAKE_FLIPS, BAKE_ROUND_MS, COMPACT_HUD_Q } from './interact.js?v=202612062112';
import { AD, AD_TEMPLATES, adSums, adBars } from './adreport.js';
import { adScreenName, linkHost } from './adsale.js';
import { qrEncode, paintQr } from './qr.js?v=202612062112';
import { icon } from './uiicons.js?v=202612062112';
import { soonBlock } from './soon.js?v=202612062112'; // 출시 예정: the coming features and their interest button (the proof bar's sheet)
import { ENABLE_COMING_SOON } from './soonrules.js'; // the proof bar's 출시 예정 link shows only while the switch is on (audit 중6)
import { createBackKeeper, createInputLock, sheetPlan, draftAtRisk, toastMs, toastText, proofOffers, proofPlan, TOAST, touchTag, goalKnown, PRESS, createTapGuard, backdropClose, TOOL_ORDER, hintLeft, sameNews } from './overlay.js?v=202612062112';
import { linesFault, LINES_ERR } from './ftue.js?v=202612062112'; // the board-line checks
import { TODO, TODO_TEXT, slotBy, todoList, todoSettled, todoProgress, todoNext, todoSnap, todoDiff, allDue, momentHold, itemNote, allNote, attendNote, footLine, cardText, pillPlan, markStamp, stampRow, stampName, giftSeen, giftDone, weekStart, todoKeep } from './todo.js?v=202612062112';

const LEVELS = [
  { src: 'icons/lot.jpg?v=2', t: '빈 땅' },
  { src: 'icons/tent.jpg?v=2', t: '텐트' },
  { src: 'icons/pocha.jpg?v=2', t: '포차' },
  { src: 'icons/shop.jpg?v=2', t: '네온상가' },
  { src: 'icons/tower.jpg?v=2', t: '타워' },
];
const levelImg = (L) => h('img', { class: 'i', src: L.src, alt: L.t, draggable: 'false' });
const TIERS = { S: { floor: 3000, label: 'S급 메인 타워' }, B: { floor: 500, label: 'B급 서브 타워' }, C: { floor: 100, label: 'C급 거리 전광판' } };
// Billboard emoji palette. Every viewer's own emoji font draws it, so stay within Emoji 11 (Windows 10) and skip flags.
const EMOJI_SETS = [
  ['인기', ['🔥', '✨', '👑', '💖', '💎', '🚀', '🌃', '🎉', '💯', '⭐', '🌟', '💥']],
  ['K-컬처', ['🐟', '🍜', '🍗', '🍺', '🍶', '🍙', '🍡', '🥟', '🎤', '🎶', '💃', '🕺', '📺', '🎬', '🎧', '🎨']],
  ['뉴욕', ['🗽', '🏙️', '🌆', '🌃', '🚕', '🌉', '🍎', '🍕', '🌭', '🥯', '☕', '🎭', '🚇', '🎡']],
  ['감정', ['😍', '😎', '🤩', '🥳', '😂', '🥰', '😭', '🤯', '😇', '🤗', '😜', '🙈', '😤', '🤔']],
  ['응원', ['💪', '👏', '🙌', '🙏', '👍', '✌️', '🏆', '🥇', '🎯', '📢', '💸', '💰', '🎁', '🍀']],
  ['사랑', ['❤️', '💕', '💘', '💌', '🌹', '🌸', '💐', '🧡', '💛', '💚', '💙', '💜']],
  ['동물', ['🐶', '🐱', '🐻', '🐼', '🐰', '🦄', '🐯', '🐧', '🐥', '🦊', '🐹', '🐳']],
  ['자연', ['🌈', '☀️', '🌙', '⚡', '🌊', '❄️', '🌻', '🍁', '🎮', '⚽', '🎸', '🌋']],
];
const INK = ['#ffffff', '#ffe9a8', '#3fe6ff', '#ff7ac0', '#ff6a3d', '#39f5a0'];
const NEON = ['#00ffcc', '#ffcf5a', '#ff3d9a', '#3fe6ff', '#b84dff', '#ff6a3d'];
// What a swatch is called (its accessible name and tooltip): a colour's name, not its hex value.
const SWATCH_NAMES = { '#ffffff': '흰색', '#ffe9a8': '크림', '#3fe6ff': '하늘', '#ff7ac0': '분홍', '#ff6a3d': '주황', '#39f5a0': '초록', '#00ffcc': '민트', '#ffcf5a': '노랑', '#ff3d9a': '진분홍', '#b84dff': '보라' };
const swatchName = (c) => SWATCH_NAMES[String(c || '').toLowerCase()] || String(c || '');
const COOLDOWN = BALANCE.cooldownMs;

const money = (n) => Math.max(0, Math.floor(Number(n) || 0)).toLocaleString('ko-KR');
const isColor = (c) => /^#[0-9a-f]{6}$/i.test(String(c || ''));
function h(tag, props, ...kids) {
  const n = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k in n && typeof v !== 'string') n[k] = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c)));
  return n;
}
// A line icon (uiicons.js) in front of a label, as h() children: h('b', null, ...withIcon('trophy', '실시간 순위')).
const withIcon = (name, text) => (name ? [icon(name), ' ' + text] : [String(text)]);
// Icon + text for a label that is rewritten later; touches the DOM only when either changes (some HUD lines repaint every frame).
function setIconText(el, name, text) {
  const key = `${name || ''}|${text}`;
  if (el.dataset.it === key) return;
  el.dataset.it = key;
  el.replaceChildren(...withIcon(name, text));
}
function lightLeft(board) {
  const until = board?.lit_until || board?.expires_at;
  if (!until || !board?.holder_id) return 0;
  return Math.max(0, new Date(until).getTime() - Date.now());
}
function fmtLeft(ms) {
  const s = Math.ceil(ms / 1000);
  if (s >= 3600) return `${Math.floor(s / 3600)}시간 ${Math.floor((s % 3600) / 60)}분`;
  if (s >= 60) return `${Math.floor(s / 60)}분 ${s % 60}초`;
  return `${s}초`;
}
function store(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* private mode */ } }
function recall(key, dflt) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? dflt; } catch { return dflt; } }

const PASSENGER_LINES = [
  '기사님! 저기 전광판에 제 소원 걸렸는데 구경하러 빨리 가요!',
  '월요일이 오고 있어요... 저기 가장 밝은 네온사인 앞으로 도망쳐요!',
  '방금 소원 걸었는데 기운 좋은 명당 빌딩 앞에 내려주세요!',
  '붕어빵 식기 전에 저기 메인 타워 앞까지 풀악셀 밟아주세요!',
  '오늘 고백 문구를 전광판에 올렸거든요. 반짝이는 쪽으로 가 주세요!',
  '친구 생일 응원 걸었어요. 그 화면이 제일 잘 보이는 데로요!',
  '출근은 내일 생각할게요. 지금은 가장 시끄러운 불빛 앞으로!',
  '주식 앱 끄고 나왔어요. 파란불 기운 나는 건물 앞에 세워 주세요.',
  '포춘쿠키 먹다가 소원이 생겼어요. 빈 전광판만 아니면 어디든 좋아요!',
  '엄마한테 보여줄 사진 찍게 메인 타워 정면으로 가 주세요!',
  '야근 끝났어요. 네온이 제일 두꺼운 골목으로 도망가게 해 주세요.',
  '첫 소원 올리는 날이에요. 예쁘게 보이는 쪽에 세워 주세요.',
  '택시 안에서 소원 고르는 중이에요. 일단 밝은 쪽으로 직진!',
  '고양이 사진 올릴 자리 찾고 있어요. 귀여운 불빛 앞으로 가 주세요.',
  '시험 끝나서 기분이 좋아요. 축하 네온 있는 데로 질러 주세요!',
  '배고파요. 붕어빵 냄새 나기 전에 전광판만 보고 갈게요!',
  '심야 라디오 같은 문장 올렸어요. 조용한 명당이면 더 좋아요.',
  '친구랑 내기했어요. 내 이름이 걸린 화면 앞에서 내릴 거예요!',
  '오늘따라 운이 필요해요. 제일 환한 간판 앞으로 가 주세요.',
  '소원 주인 찾으러 가는 길이에요. 그 전광판이 손짓하는 쪽으로!',
  '비 온 뒤 네온이 더 예뻐요. 바닥이 거울인 골목으로 가 주세요.',
  '잠깐만 세우면 안 돼요. 소원 읽는 동안은 천천히 굴러 주세요.',
  '뉴욕은 처음이에요. 제일 큰 전광판이 코앞에 오게 해 주세요!',
  '응원 모아서 올 소원이에요. 아직 빈 명당이면 거기 앞에 세워 주세요.',
  '기사님 센스 좋으시네요. 저기 반짝이는 소원부터 구경할게요!',
];

export function createUI(root, hooks) {
  root.replaceChildren();
  // Ghost clicks (overlay.js createTapGuard): the click a phone sends after a tap that opened a sheet or a card on pointerdown or
  // pointerup (걸기, a board tap in 3D) is swallowed here, before it reaches the backdrop or a button of what just opened.
  const tapGuard = createTapGuard();
  let paidOn = false; // PAY_ON (setPaid): until it is known, nothing paid is offered
  addEventListener('pointerdown', () => tapGuard.down(), { passive: true, capture: true });
  addEventListener('click', (e) => { if (tapGuard.click(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  // The same test as index.html's html.touch (interact.js isTouchUI): a coarse pointer or more than one touch point.
  const coarse = isTouchUI({ coarse: matchMedia('(pointer: coarse)').matches, points: navigator.maxTouchPoints });
  let wallet = { confirmed: 0, pending: 0, earned: 0 };
  let earnedSeen = 0;
  let plazaReady = false, starterToastShown = false;
  // Newcomer focus mode (#ui.newbie): kts_grad is set once and never cleared. tutorialOn / tutorialLine: the card's first step after the
  // welcome board (main.js armFtue: hang a gift board for a friend), until the maker was opened from the card (ftue.js tutorialNext).
  let grad = !!recall('kts_grad', 0), newbieOn = null, newbieReady = false, tutorialOn = false, tutorialLine = '';
  // 오늘의 소원 as main.js last reported it (ui.setWish). wishSkipped: the sheet was closed without a wish this browser session.
  let wishView = { known: false, day: '', board: [], king: null, count: 0, mine: null, left: 0, given: [], top: [], recent: [], yesterday: [], focus: null };
  let wishSkipped = (() => { try { return sessionStorage.getItem('kts_wish_skip') === '1'; } catch { return false; } })();
  let wishRepaint = null;
  let quietBlock = false, proofWait = null, pushQueued = false, pushOffered = false, replacingSheet = false, awayWant = null, pushQueuedAt = 0, pushInline = '';
  const PUSH_ASK_KEY = 'kts_push_ask'; // when the push offer was closed without subscribing (3-day back-off)
  let people = 1, peopleCh = 1, statusKind = 'warn', statusText = '연결 중';
  let near = null, world = { billboards: [], plots: [] };
  let coolUntil = 0, baking = null, sheet = null, soundOn = recall('kts_sound', true);
  let dance = null, driving = false, rideLine = '';
  // Movement is locked by owner (overlay.js): 'sheet', 'bake', 'dance', 'proof', 'city' (entered before the city is built).
  // It comes back only when no owner is left. A caller that names no owner shares the 'other' slot; nothing here uses it.
  const inputLock = createInputLock(typeof hooks.lockInput === 'function' ? hooks.lockInput.bind(hooks) : () => {});
  hooks.lockInput = (on, owner) => inputLock.set(owner, !!on);

  // ---------------------------------------------------------------- audio
  const audio = { ctx: null, master: null };
  function ac() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audio.ctx) {
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.55;
      audio.master.connect(audio.ctx.destination);
    }
    if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
    return audio.ctx;
  }
  function tone(steps, base = {}) {
    if (!soundOn) return;
    const ctx = ac();
    if (!ctx) return;
    const now = ctx.currentTime;
    steps.forEach((s, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = s.type || base.type || 'triangle';
      o.frequency.setValueAtTime(s.f, now);
      if (s.to) o.frequency.exponentialRampToValueAtTime(s.to, now + (s.at ?? i * (base.gap ?? 0.07)) + (s.d || 0.18));
      const t0 = now + (s.at ?? i * (base.gap ?? 0.07));
      const d = s.d || base.d || 0.18;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(s.g || base.g || 0.08, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g);
      g.connect(audio.master);
      o.start(t0);
      o.stop(t0 + d + 0.02);
    });
  }
  const sfx = {
    click: () => tone([{ f: 880, d: 0.05, g: 0.04 }], { type: 'sine' }),
    hit: () => tone([{ f: 523 }, { f: 659 }, { f: 784, d: 0.3 }], { type: 'triangle' }),
    crit: () => tone([{ f: 659 }, { f: 880 }, { f: 1109 }, { f: 1319, d: 0.5, g: 0.09 }, { f: 1760, d: 0.6, g: 0.05, at: 0.32, type: 'sine' }], { gap: 0.065 }),
    miss: () => tone([{ f: 196, to: 98, d: 0.35, type: 'sawtooth', g: 0.05 }]),
    star: () => tone([{ f: 1319, type: 'sine' }, { f: 1760, type: 'sine', d: 0.35 }, { f: 2637, type: 'sine', d: 0.4, g: 0.03 }], { gap: 0.06 }),
    coin: () => tone([{ f: 988, d: 0.08, type: 'square', g: 0.03 }, { f: 1319, d: 0.35, type: 'square', g: 0.03 }], { gap: 0.07 }),
    fanfare: () => tone([{ f: 523 }, { f: 659 }, { f: 784 }, { f: 1047, d: 0.5 }, { f: 784, at: 0.42, d: 0.5, g: 0.05 }, { f: 659, at: 0.42, d: 0.5, g: 0.05 }], { gap: 0.1, type: 'square', g: 0.05 }),
    honk: () => tone([{ f: 392, d: 0.22, type: 'square', g: 0.035, at: 0 }, { f: 494, d: 0.22, type: 'square', g: 0.03, at: 0 }, { f: 392, d: 0.3, type: 'square', g: 0.035, at: 0.28 }, { f: 494, d: 0.3, type: 'square', g: 0.03, at: 0.28 }]),
    tick: () => tone([{ f: 660, d: 0.07, type: 'sine', g: 0.06 }]),
    shutter: () => tone([{ f: 1400, to: 180, d: 0.09, type: 'square', g: 0.08 }, { f: 2400, d: 0.04, type: 'sine', g: 0.04 }]),
    news: () => tone([{ f: 784, type: 'sine', d: 0.12, g: 0.05 }, { f: 1175, type: 'sine', d: 0.25, g: 0.05 }], { gap: 0.09 }),
    bump: () => tone([{ f: 110, to: 46, d: 0.2, type: 'sine', g: 0.14 }]),
    engine: () => tone([{ f: 90, to: 220, d: 0.45, type: 'sawtooth', g: 0.05 }, { f: 1319, d: 0.22, type: 'sine', g: 0.05, at: 0.12 }, { f: 1760, d: 0.28, type: 'sine', g: 0.04, at: 0.22 }]),
    pickup: () => tone([{ f: 880, d: 0.12, type: 'sine', g: 0.07 }, { f: 1175, d: 0.28, type: 'sine', g: 0.06 }], { gap: 0.12 }),
    cash: () => tone([{ f: 988, d: 0.07, type: 'square', g: 0.04 }, { f: 1319, d: 0.08, type: 'square', g: 0.04 }, { f: 1568, d: 0.22, type: 'square', g: 0.035 }, { f: 2093, d: 0.18, type: 'sine', g: 0.03, at: 0.2 }]),
    whoosh: () => tone([{ f: 320, to: 880, d: 0.22, type: 'sine', g: 0.05 }, { f: 660, d: 0.12, type: 'triangle', g: 0.03, at: 0.04 }]),
    boost: () => tone(play('boost') ? [] : [{ f: 160, to: 640, d: 0.3, type: 'sawtooth', g: 0.04 }, { f: 1175, d: 0.16, type: 'sine', g: 0.03, at: 0.1 }]),
    jackpot: () => tone([{ f: 523 }, { f: 659 }, { f: 784 }, { f: 1047, d: 0.45 }, { f: 1319, d: 0.35, at: 0.36 }, { f: 1568, d: 0.5, at: 0.5, type: 'sine', g: 0.05 }], { gap: 0.09, type: 'square', g: 0.05 }),
    drum: () => tone([{ f: 90, d: 0.12, type: 'sine', g: 0.08 }, { f: 110, d: 0.12, at: 0.14, type: 'sine', g: 0.08 }, { f: 130, d: 0.4, at: 0.28, type: 'triangle', g: 0.06 }]),
    // 오늘 할 일: a row done is a short two-note chime, the whole list a longer rising one (both follow the 소리 setting, as every tone).
    todo: () => tone([{ f: 1047, d: 0.12, type: 'sine', g: 0.06 }, { f: 1568, d: 0.3, type: 'sine', g: 0.055 }], { gap: 0.1 }),
    todoAll: () => tone([{ f: 784, d: 0.16, type: 'sine', g: 0.06 }, { f: 988, d: 0.16, type: 'sine', g: 0.06 }, { f: 1175, d: 0.18, type: 'sine', g: 0.06 }, { f: 1568, d: 0.7, type: 'sine', g: 0.06 }, { f: 2093, d: 0.6, type: 'triangle', g: 0.03, at: 0.42 }], { gap: 0.12 }),
    siren: () => tone([{ f: 740, d: 0.16, type: 'sawtooth', g: 0.06 }, { f: 460, d: 0.16, type: 'sawtooth', g: 0.06, at: 0.18 }, { f: 740, d: 0.16, type: 'sawtooth', g: 0.05, at: 0.36 }, { f: 460, d: 0.22, type: 'sawtooth', g: 0.05, at: 0.54 }]),
  };
  bindSfx(sfx);
  // The tracks have no files: bgm.js plays them on this context, under the effects (audio.js hands them over).
  const bgm = createBgm(() => (soundOn ? ac() : null), () => audio.master);
  bindMusic(bgm);
  setSound(soundOn); // music and vibration follow the 🔊 setting too (audio.js)
  // In the background the synth ambience and the music stop; they come back with the page (if the sound is on).
  document.addEventListener('visibilitychange', () => {
    const hidden = document.visibilityState === 'hidden';
    musicVisible(!hidden);
    if (!audio.ctx) return;
    if (hidden) audio.ctx.suspend?.().catch?.(() => {});
    else if (soundOn) audio.ctx.resume?.().catch?.(() => {});
  });
  let lofi = false;
  // 멍때리기 plays bgm.js's lounge track over the square's track (it used to be three low sine tones gliding between
  // chords, which sounded like a hum), and the square's track comes back when the player gets up.
  function lofiStart() {
    if (!soundOn || lofi) return;
    lofi = true;
    bgm.over('lounge');
  }
  function lofiStop() {
    if (!lofi) return;
    lofi = false;
    bgm.over(null);
  }
  let city = null;
  function cityStop() { city?.stop(); }
  function cityStart() {
    const ctx = ac();
    if (!ctx || city || !soundOn) return;
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(audio.master);
    master.gain.linearRampToValueAtTime(0.03, ctx.currentTime + 1.6);
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 240;
    const ng = ctx.createGain();
    ng.gain.value = 0.22;
    noise.connect(low); low.connect(ng); ng.connect(master); noise.start();
    const bass = ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.value = 55;
    const bg = ctx.createGain();
    bg.gain.value = 0.4;
    bass.connect(bg); bg.connect(master); bass.start();
    const bell = ctx.createOscillator();
    bell.type = 'triangle';
    bell.frequency.value = 523;
    const bellg = ctx.createGain();
    bellg.gain.value = 0.0001;
    bell.connect(bellg); bellg.connect(master); bell.start();
    const notes = [523, 659, 784, 659, 880, 784];
    let k = 0;
    const timer = setInterval(() => {
      if (!city || bgm.playing) return; // the bell is for a quiet square; the track has its own
      bell.frequency.setTargetAtTime(notes[k++ % notes.length], ctx.currentTime, 0.04);
      bellg.gain.setValueAtTime(0.0001, ctx.currentTime);
      bellg.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.06);
      bellg.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.5);
    }, 3200);
    city = { stop() { clearInterval(timer); try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.3); } catch { /* closed */ } setTimeout(() => { try { noise.stop(); bass.stop(); bell.stop(); master.disconnect(); } catch { /* already stopped */ } }, 400); city = null; } };
  }

  // ---------------------------------------------------------------- HUD
  const avatarEl = h('div', { class: 'avatar' }, icon('user'));
  const nameEl = h('span');
  const statusDot = h('i', { class: 'live-dot warn' });
  const statusEl = h('span', { text: '연결 중' });
  const peopleEl = h('span', { class: 'tnum', text: '', title: '이 채널에 있는 사람' });
  // The line under the name says something only when there is something to say: the connection while it is not live (연결
  // 중, 혼자 걷는 중 …, with its dot), or how many are here. A live connection is the normal state and has no dot of its own
  // (2026-11-28: a lone green dot under the name read as a stray mark), so the name stands alone in the middle of the row.
  const statusRow = h('div', { class: 'status' }, statusDot, statusEl, peopleEl);
  const profile = h('button', { class: 'profile', type: 'button', 'aria-label': '내 캐릭터', title: '내 캐릭터', onclick: () => openProfile() }, // named as the sheet it opens
    avatarEl,
    h('div', { class: 'who' }, h('div', { class: 'name' }, nameEl), statusRow),
  );
  const channelEl = h('span', { class: 'tnum', text: '1채널' });
  const channelCard = h('button', { class: 'channel-card', type: 'button', title: '채널 바꾸기', hidden: true, onclick: () => openChannels() }, channelEl);
  const amtEl = h('span', { class: 'amt tnum', text: '0' });
  const coinIcon = h('div', { class: 'coin-icon', 'aria-hidden': 'true' }, h('img', { src: 'icons/coin.jpg?v=2', alt: '' }));
  const pendingChip = h('span', { class: 'chip gold pulse', hidden: true });
  const protectLine = h('button', { type: 'button', class: 'protect', hidden: true, onclick: (e) => protectGo(e) });
  const nextLine = h('button', { type: 'button', class: 'nextgoal', onclick: (e) => { e.stopPropagation(); goTask(); } });
  // 오늘 할 일's chip: '출석 N일' (the streak) once attendance is known; the wallet sheet's row says '오늘 할 일 · 출석 N일' (dataset.row).
  const todayBtn = h('button', { class: 'chip', type: 'button', text: TODO_TEXT.title, onclick: (e) => { e.stopPropagation(); openToday(); } });
  const holdBtn = h('button', { class: 'chip', type: 'button', text: '내 전광판', onclick: (e) => { e.stopPropagation(); openHolds(); } });
  const tribeBtn = h('button', { class: 'chip', type: 'button', text: '응원 팀', onclick: (e) => { e.stopPropagation(); openTribeSheet(); } });
  // The card holds buttons (the chips, the goal), so it is not itself a button: a role="button" around other buttons
  // cannot be told apart by a screen reader. The amount line is the keyboard's way to the wallet sheet (a real button);
  // a mouse click anywhere else on the card still opens it.
  const amtBtn = h('button', { class: 'wallet-amt', type: 'button', 'aria-label': '응원 포인트 · 지갑 열기', title: '응원 포인트 · 정산 안내', onclick: (e) => { e.stopPropagation(); openWalletInfo(); } }, amtEl, h('span', { class: 'unit', text: '포인트' }));
  const walletEl = h('div', { class: 'glass wallet', onclick: () => openWalletInfo() }, coinIcon,
    h('div', null, h('div', null, amtBtn), h('div', { class: 'sub' }, h('span', { class: 'sub-fixed' }, todayBtn, holdBtn, tribeBtn), h('span', { class: 'sub-live' }, pendingChip, protectLine), nextLine)));
  const rankRows = h('div', { class: 'rows' });
  const feedRows = h('div', { class: 'feed' });
  const liveBoard = h('div', { class: 'glass liveboard' },
    h('button', { class: 'livehead', type: 'button', onclick: () => openRanks() }, h('b', null, ...withIcon('trophy', '오늘의 응원 팀')), h('span', { text: '응원한 사람' })),
    rankRows,
    h('button', { class: 'livehead feedhead', type: 'button', onclick: () => openFeed() }, h('b', null, ...withIcon('megaphone', '광장 소식'))),
    feedRows,
  );
  feedRows.append(h('p', { class: 'empty', text: '전광판·건물 소식이 여기 남아요' }));
  const guestWarn = h('div', { class: 'guestwarn', hidden: true },
    h('p', { text: '손님 기록은 이 기기에만 남아요' }), // was 닫으면 … 사라질 수 있어요: read as a save that failed (2026-12-04 2인 테스트), and closing loses nothing
    h('button', { class: 'btn gold', type: 'button', text: '계정 연결 +300', onclick: (e) => { e.preventDefault(); e.stopPropagation(); openLogin(); } }),
  );
  const nextLineEl = h('p', { class: 'nextline', hidden: true });
  // 밤 9시 banner (main.js setNine, once a second): before 21:00 a tap looks at the main tower, inside the window it opens the main
  // tower's prime screen sheet (the 9 pm team). It never opens anything by itself. Hidden for newcomers (index.html).
  let ninePhase = '';
  const nineEl = h('button', { type: 'button', class: 'glass nine', hidden: true, onclick: () => {
    if (ninePhase === 'pre') hooks.focusShot?.('MAIN_TOP');
    else if (ninePhase === 'open') teamUi().openPrime('MAIN_TOP');
  } });
  // Compact phone HUD (index.html, interact.js COMPACT_HUD_Q): the coin amount rides in the identity row, with a +N badge
  // while coins wait to be settled. Hidden elsewhere; the wallet card above stays the desktop and tablet readout.
  const idAmt = h('span', { class: 'tnum', text: '0' });
  const idPend = h('span', { class: 'pend tnum', hidden: true });
  // Named by what it shows (응원 포인트 201, renderWallet keeps it current): the coin picture before the number says it is
  // points on every screen, the name says it to a screen reader.
  const idCoin = h('button', { class: 'id-coin', type: 'button', 'aria-label': '응원 포인트 0', title: '응원 포인트 · 정산 안내', onclick: () => openWalletInfo() },
    h('img', { src: 'icons/coin.jpg?v=2', alt: '' }), idAmt, idPend);
  root.append(h('div', { class: 'hud-l' }, h('div', { class: 'glass ident' }, profile, idCoin, channelCard), guestWarn, walletEl, nineEl, nextLineEl, liveBoard));
  // On a touch screen the 속보 line sits under the left column (index.html 'Phone pass'), and on a phone the notices hang
  // under that (index.html 'Phone layout'). The column grows and shrinks (the guest pill, the goal, the quests), so its
  // bottom edge, in #ui's own coordinates, is kept in --hudl-b on the root element: the notices live in <body>, not in #ui.
  {
    const col = root.querySelector('.hud-l');
    const put = () => { if (col) document.documentElement.style.setProperty('--hudl-b', Math.round(col.offsetTop + col.offsetHeight) + 'px'); };
    if (col && typeof ResizeObserver === 'function') new ResizeObserver(put).observe(col);
    addEventListener('resize', put);
    put();
  }
  // Is the compact phone HUD on? Only on a touch device (html.touch) inside COMPACT_HUD_Q; the goal line moves with it.
  const compactMq = matchMedia(COMPACT_HUD_Q);
  const compactNow = () => coarse && compactMq.matches;
  compactMq.addEventListener?.('change', () => placeGoal());

  // 소리: the switch is the first row of the settings sheet (openSettings), on every device. It used to be a tool button
  // whose speaker looked like the megaphone beside it and whose name never said whether sound was on.
  function setSoundOn(on) {
    soundOn = !!on;
    store('kts_sound', soundOn);
    setSound(soundOn);
    if (!soundOn) { cityStop(); lofiStop(); danceSong = ''; return; } // a dance goes on without its music (audio.js stopped the synth)
    cityStart();
    if (!loungeEl.hidden) lofiStart();
    if (dance) danceMusic(radioAt(nowMs(), danceRadio));
    sfx.click();
  }
  const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
  // byUser: the fullscreen button. Without it (entering the plaza) only a touch device goes fullscreen; a desktop window stays
  // as it is. Escape is never locked: it leaves fullscreen the way the browser says it does.
  function askFullscreen(byUser) {
    if (!byUser && !coarse) return;
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || fsOn()) return;
    try {
      const p = req.call(el, { navigationUI: 'hide' });
      if (p && p.catch) p.catch(() => {});
    } catch {
      try { const p = req.call(el); if (p && p.catch) p.catch(() => {}); } catch { /* this browser keeps its own chrome */ }
    }
  }
  const fsCan = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  function toggleFullscreen() {
    if (fsOn()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      const p = exit && exit.call(document);
      if (p && p.catch) p.catch(() => {});
    } else askFullscreen(true);
  }
  // 전체 화면: a tool button in a desktop window (.tool-desk); on a touch screen it is a switch in the settings sheet.
  const fsBtn = h('button', { class: 'btn ghost icon tool-more tool-desk tool-fs t-1680', type: 'button', 'aria-label': '전체 화면', title: '전체 화면', 'aria-pressed': 'false', onclick: toggleFullscreen }, icon('fullscreen'));
  let fsPaint = null; // the settings sheet's 전체 화면 switch, while that sheet is open
  const syncFs = () => { fsBtn.replaceChildren(icon(fsOn() ? 'fullscreenExit' : 'fullscreen')); fsBtn.setAttribute('aria-pressed', String(!!fsOn())); fsPaint?.(); };
  document.addEventListener('fullscreenchange', syncFs); // leaving fullscreen does not end a dance
  document.addEventListener('webkitfullscreenchange', syncFs);
  const mapCanvas = h('canvas', { width: 368, height: 368 });
  const locText = h('span', { text: '맨해튼' });
  const locPill = h('div', { class: 'glass locpill', title: '지금 있는 거리' }, h('i', null, icon('pin')), locText);
  const mapEl = h('button', { class: 'glass minimap', type: 'button', 'aria-label': coarse ? '뉴욕 지도 크게 보기' : '뉴욕 지도 크게 보기 (M)', title: coarse ? '지도 크게 보기' : '클릭해서 지도 크게 보기 (M)', onclick: () => openMap() }, mapCanvas, h('div', { class: 'tag', text: 'MAP · M' }), h('div', { class: 'zoom' }, icon('expand')));
  // 오늘의 소원: shown to everyone (newcomers and phones too, never behind ⋯). The dot stays while I have no wish today.
  const wishDot = h('i', { class: 'wish-dot', 'aria-hidden': 'true', hidden: true });
  const wishBtn = h('button', { class: 'btn icon tool-wish', type: 'button', 'aria-label': '오늘의 소원', title: '오늘의 소원', onclick: () => openWish({ from: 'hud' }) }, icon('wish'), wishDot);
  // 받은 소식: in the bar only while there is something unread (main.js setInboxDot), on phones too, never in newcomer mode.
  const inboxBtn = h('button', { class: 'btn icon tool-inbox', type: 'button', 'aria-label': '받은 소식', title: '받은 소식', hidden: true, onclick: () => openInboxSheet() }, icon('bell'), h('i', { class: 'inbox-dot', 'aria-hidden': 'true' }));
  // 화면만 보기 (compact phone HUD only, index.html): the eye tile under the map hides the HUD to look around; the joystick,
  // the action buttons and this button stay, and the same button brings the HUD back. Remembered for this tab's session
  // only. The tile says what it does (화면만 / 돌아가기), and the first press of a session says it once more as a notice.
  const viewLabel = h('span', { class: 'l', text: '화면만' });
  const viewBtn = h('button', { class: 'view-btn', type: 'button', 'aria-label': '화면만 보기', title: '화면만 보기', 'aria-pressed': 'false', onclick: () => setViewOnly(!root.classList.contains('viewonly'), true) }, icon('eye'), viewLabel);
  let viewTold = false;
  function setViewOnly(on, byTap) {
    root.classList.toggle('viewonly', !!on);
    viewBtn.setAttribute('aria-pressed', String(!!on));
    viewBtn.setAttribute('aria-label', on ? '화면 다시 보기' : '화면만 보기');
    viewBtn.title = on ? '화면 다시 보기' : '화면만 보기';
    viewLabel.textContent = on ? '돌아가기' : '화면만';
    viewBtn.replaceChildren(icon(on ? 'eyeOff' : 'eye'), viewLabel);
    try { sessionStorage.setItem('kts_viewonly', on ? '1' : '0'); } catch { /* private mode */ }
    if (on) { foldTools(false); toggleReacts(false); }
    if (on && byTap && !viewTold) { viewTold = true; note('화면만 보기 · 오른쪽 위 돌아가기로 돌아와요'); }
  }
  // The row under the map on touch (index.html .viewrow): 멍때리기 (put in below, where the button is made) and the eye.
  const viewRow = h('div', { class: 'viewrow' }, viewBtn);
  // The tool row, in the order of use (TOOL_ORDER, overlay.js), the same on every screen and in the ⋯ menu: the core action
  // (전광판 걸기), the growth loop (선물 전광판: gift.js adds it, placeTools moves it to second), today's wish, then the social
  // ones (응원 순위, 받은 소식 while something is unread), then the self ones (사진 찍어 공유, 공유, 내 건물), and the window's
  // own (조작 안내, 전체 화면) with 설정 last. A desktop window from 1024px writes every visible tool's name beside its icon
  // (index.html "Desktop tool row"); what does not fit at that width is in ⋯ (.t-1280, .t-1440, .t-1680: inline from that width).
  root.append(h('div', { class: 'hud-r' },
    h('div', { class: 'bar' },
      h('div', { class: 'glass tools' },
        h('button', { class: 'btn icon tool-board', type: 'button', 'aria-label': '전광판 걸기', title: '전광판 걸기', onclick: () => {
          const slot = firstOpenStarter();
          if (slot && !myBoards().length) openClaimStep(1, claimWizard(slot), 'tool');
          else openBillboard(slot || '', '', 'sheet_tool');
        } }, icon('board')),
        wishBtn,
        h('button', { class: 'btn icon tool-rank', type: 'button', 'aria-label': '응원 순위', title: '응원 순위', onclick: () => openRanks() }, icon('trophy')),
        inboxBtn,
        h('button', { class: 'btn icon tool-more tool-shot t-1280', type: 'button', 'aria-label': '사진 찍어 공유', title: '사진 찍어 공유', onclick: () => openShot() }, icon('camera')),
        h('button', { class: 'btn icon tool-more tool-adv tool-vip t-1280', type: 'button', 'aria-label': '공유', title: '공유', onclick: () => openVip() }, icon('share')),
        h('button', { class: 'btn icon tool-more tool-adv tool-hub t-1440', type: 'button', 'aria-label': '내 건물', title: '내 건물', onclick: () => openHub() }, icon('building')),
        fsBtn,
        h('button', { class: 'btn ghost icon tool-more tool-set t-1680', type: 'button', 'aria-label': '설정', title: '설정', onclick: () => openSettings() }, icon('gear')),
        h('button', { class: 'btn icon tool-fold', type: 'button', 'aria-label': '메뉴 더보기', title: '메뉴', 'aria-expanded': 'false', onclick: (e) => foldTools(!e.currentTarget.parentElement.classList.contains('open')) }, icon('more')),
      ),
    ),
    mapEl,
    locPill,
    viewRow,
  ));
  // The ⋯ fold: closed again once one of its items is chosen, or on a tap anywhere outside the capsule.
  const toolsEl = root.querySelector('.tools');
  // Tools other modules add (gift.js puts 선물 전광판 after the wish button) take their place in TOOL_ORDER. The DOM order is
  // the order a keyboard and a screen reader meet them, so the row is sorted, not given a CSS `order`.
  function placeTools() {
    if (!toolsEl) return;
    const rank = (el) => { const i = TOOL_ORDER.findIndex((c) => el.classList.contains(c)); return i < 0 ? TOOL_ORDER.length - 1 : i; };
    const kids = [...toolsEl.children];
    const sorted = [...kids].sort((a, b) => rank(a) - rank(b));
    if (sorted.every((el, i) => el === kids[i])) return;
    toolsEl.append(...sorted);
  }
  if (toolsEl && typeof MutationObserver === 'function') new MutationObserver(placeTools).observe(toolsEl, { childList: true });
  function foldTools(open) {
    if (!toolsEl) return;
    toolsEl.classList.toggle('open', !!open);
    toolsEl.querySelector('.tool-fold')?.setAttribute('aria-expanded', String(!!open));
    holdToasts();
  }
  // Any tool chosen from the open menu closes it (on a phone the .tool-more rows, in a desktop window any of its rows).
  toolsEl?.addEventListener('click', (e) => { if (toolsEl.classList.contains('open') && e.target.closest?.('.tools > .btn:not(.tool-fold)')) foldTools(false); });
  document.addEventListener('pointerdown', (e) => { if (toolsEl?.classList.contains('open') && !e.target.closest?.('.tools')) foldTools(false); });

  const newsKick = h('div', { class: 'kick' }, h('b', { text: '속보' }), 'LIVE');
  const newsSmall = h('small');
  const newsText = h('strong');
  const newsEl = h('div', { class: 'glass news', role: 'status' }, newsKick, h('div', { class: 'body' }, newsSmall, newsText));
  newsEl.addEventListener('click', () => { const slot = newsEl.dataset.slot || ''; if (slot) newsLook(slot); });
  // A news line about a street board (…님이 31번 메인거리에 전광판을 걸었어요): the camera looks at it and the guide to it is on, so after
  // 시점 해제 the pill says where it is and 자동으로 가기 walks there (2026-12-04 2인 테스트: the look alone left "어디였지?").
  function newsLook(slot) {
    hooks.focusShot?.(slot);
    if (!isPrimeSlot(slot) && !slot.startsWith('PLOT_')) guideBoard(slot); // the towers are named already; a lot has its own guide
  }
  root.append(newsEl);

  const coolSvg = (() => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 26 26');
    const bg = document.createElementNS(ns, 'circle');
    Object.entries({ cx: 13, cy: 13, r: 11, fill: 'none', stroke: 'rgba(255,255,255,.12)', 'stroke-width': 3 }).forEach(([k, v]) => bg.setAttribute(k, v));
    const fg = document.createElementNS(ns, 'circle');
    Object.entries({ cx: 13, cy: 13, r: 11, fill: 'none', stroke: '#ffb020', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': '69.1', 'stroke-dashoffset': '0' }).forEach(([k, v]) => fg.setAttribute(k, v));
    fg.style.stroke = 'var(--accent, #ffb020)';
    svg.append(bg, fg);
    return { svg, fg };
  })();
  const promptText = h('span');
  const promptSub = h('span', { class: 'sub' });
  const promptCool = h('span', { class: 'cool', hidden: true }, coolSvg.svg);
  // A keyboard gets a button with the E key cap. A touch screen gets a tag (index.html .prompt .tag): the name of what is
  // in front of you, right against the round amber button, which is the one thing to press there; the tag takes no taps.
  const promptBtn = coarse
    ? h('div', { class: 'glass tag' }, promptText, promptSub)
    : h('button', { class: 'glass', type: 'button', onclick: () => hooks.interact() }, h('span', { class: 'keycap', text: 'E' }), h('span', null, promptText, ' ', promptSub), promptCool);
  const promptEl = h('div', { class: 'prompt' }, promptBtn);
  root.append(promptEl);

  const dock = h('div', { class: 'glass dock', role: 'toolbar', 'aria-label': '감정 표현' });
  // The dock face is a line icon; the emote other players see (bubble over the head) is still e.glyph.
  const EMOTE_ICONS = { 1: 'pray', 2: 'firework', 3: 'cheer', 4: 'dance' };
  for (const [id, e] of Object.entries(EMOTES)) {
    const b = h('button', { class: 'emote', type: 'button', title: `${e.label} (${id})`, onclick: () => { react(Number(id)); } },
      h('span', { class: 'e' }, EMOTE_ICONS[id] ? icon(EMOTE_ICONS[id]) : e.glyph), h('span', { class: 'l', text: e.label }), h('span', { class: 'k', text: id }));
    b.dataset.id = id;
    dock.append(b);
  }
  const moreBtn = h('button', { class: 'emote more', type: 'button', title: '리액션 이모지 (5)', 'aria-expanded': 'false', onclick: () => toggleReacts() },
    h('span', { class: 'e' }, icon('smile')), h('span', { class: 'l', text: '리액션' }), h('span', { class: 'k', text: '5' }));
  dock.append(h('div', { class: 'sep' }), moreBtn);
  root.append(dock);
  const reactPanel = h('div', { class: 'glass reacts', hidden: true, role: 'menu', 'aria-label': '리액션 이모지' },
    ...REACTIONS.map((r, i) => h('button', { type: 'button', text: r.g, 'aria-label': r.g, onclick: () => { hooks.reactEmoji(i); toggleReacts(false); } })));
  // 같이 춤추기 from anywhere: a row under the four actions in the touch 동작 panel, a button beside them in a desktop dock.
  const danceGo = coarse
    ? h('button', { class: 'dance-go', type: 'button', onclick: () => { toggleReacts(false); startDance('panel'); } }, icon('music'), h('span', { class: 'dl', text: '같이 춤추기' }))
    : h('button', { class: 'emote dance-go', type: 'button', title: '같이 춤추기', onclick: () => startDance('panel') }, h('span', { class: 'e' }, icon('music')), h('span', { class: 'l', text: '같이 춤추기' }));
  // Touch: the four actions (1-4 on a keyboard) live in this panel, under a '동작' heading with their names, above the
  // '리액션' emoji. The dock button says '동작' too: as bare line icons in the first emoji row they were not found.
  if (coarse) {
    reactPanel.prepend(h('p', { class: 'rh', text: '동작' }), ...dock.querySelectorAll('.emote:not(.more)'), danceGo, h('p', { class: 'rh', text: '리액션' }));
    dock.querySelector('.sep')?.remove();
    moreBtn.title = '동작 · 리액션';
    moreBtn.setAttribute('aria-label', '동작 · 리액션');
    const cap = moreBtn.querySelector('.l');
    if (cap) cap.textContent = '동작';
    reactPanel.setAttribute('aria-label', '동작 · 리액션');
    for (const b of reactPanel.querySelectorAll('.emote')) b.addEventListener('click', () => toggleReacts(false)); // an action closes the panel, like an emoji
  }
  root.append(reactPanel);
  document.addEventListener('pointerdown', (e) => {
    if (reactPanel.hidden) return;
    if (e.target.closest?.('.reacts, .emote.more')) return;
    toggleReacts(false);
  });
  function toggleReacts(force) {
    const open = force ?? reactPanel.hidden;
    reactPanel.hidden = !open;
    moreBtn.classList.toggle('on', open);
    moreBtn.setAttribute('aria-expanded', String(open));
    holdToasts();
    if (open) sfx.click();
  }
  // Pressed feedback (overlay.js PRESS, index.html "Pressed"): the control under the pointer keeps .tapped for 160 ms, so
  // even the quickest tap shows. Sheets, toasts and the gift button are outside #ui, so the listener is on the document.
  document.addEventListener('pointerdown', (e) => {
    const el = e.target?.closest?.(PRESS.sel);
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    el.classList.add('tapped');
    setTimeout(() => el.classList.remove('tapped'), PRESS.ms);
  }, { passive: true, capture: true });

  const help = h('div', { class: 'glass help' },
    h('span', null, h('kbd', { text: 'W A S D' })), h('span', { text: '이동 (카메라 기준)' }),
    h('span', null, h('kbd', { text: '드래그' }), ' ', h('kbd', { text: '휠' })), h('span', { text: '시점 회전 · 줌 (위로 끌면 하늘)' }),
    h('span', null, h('kbd', { text: 'Shift' })), h('span', { text: '천천히 걷기 · 택시 부스트' }),
    h('span', null, h('kbd', { text: 'Space' })), h('span', { text: '점프 · 택시 경적' }),
    h('span', null, h('kbd', { text: 'E' })), h('span', { text: '상호작용 · 택시 타기/내리기' }),
    h('span', null, h('kbd', { text: 'M' })), h('span', null, '뉴욕 지도 · ', icon('bolt'), ' 순간이동'),
    h('span', null, h('kbd', { text: '1-5' })), h('span', { text: '감정 표현 · 5 리액션' }),
  );
  if (!coarse) {
    root.append(help);
    const tools = root.querySelector('.tools');
    const keyBtn = h('button', { class: 'btn ghost icon tool-desk tool-keys t-1440', type: 'button', 'aria-label': '조작 안내', title: '조작 안내', onclick: () => help.classList.toggle('fade') }, icon('keyboard'));
    tools?.append(keyBtn); // placeTools puts it before 전체 화면 and 설정
  }
  // The controls card fades 16 s after entering (helpFade from the boot card's enter), not after the page load.
  const helpFade = () => setTimeout(() => help.classList.add('fade'), 16000);

  // taxi HUD + waypoint pill
  const spdEl = h('b', { class: 'tnum', text: '0' });
  const fareEl = h('b', { class: 'tnum', text: '0' });
  const jobArrow = h('i', { class: 'arrow' }, icon('navigate'));
  const jobTitle = h('small', { text: '손님 찾는 중' });
  const jobDist = h('b', { class: 'tnum', text: '-' });
  const jobTime = h('span', { class: 'time tnum' });
  const jobEl = h('div', { class: 'job' }, jobArrow, h('div', null, jobTitle, jobDist), jobTime);
  const trainEl = h('div', { class: 'keys', hidden: true });
  const taxiHud = h('div', { class: 'glass taxihud', hidden: true },
    h('div', { class: 'spd' }, spdEl, h('span', { text: 'km/h' })),
    h('div', { class: 'meter' }, h('small', { text: '승객' }), fareEl),
    jobEl,
    trainEl,
  );
  // The key line teaches the controls: it shows for the first 8 s of a ride (setDriving), not for the whole ride.
  const taxiKeys = h('div', { class: 'keys', hidden: true }, ...(coarse ? ['조이스틱 ↑↓ 가속·후진 · ←→ 핸들 · ', icon('bolt'), ' 부스트'] : ['W/S 가속·브레이크 · A/D 핸들 · Shift 부스트 · Space 경적 · E 내리기']));
  taxiHud.append(taxiKeys);
  let taxiKeysTimer = 0;
  root.append(taxiHud);
  const sponsorTitle = h('h3');
  const sponsorBody = h('p');
  let phraseSlot = '';
  const phraseRow = h('div', { class: 'chips' }, ...CHEER_PHRASES.map((text, i) => h('button', {
    type: 'button',
    text,
    onclick: () => { if (phraseSlot) hooks.cheer?.(phraseSlot, i + 1); },
  })));
  const sponsorLink = h('button', { class: 'btn ghost link', type: 'button', text: '작성자 링크' });
  const sponsorActs = h('div', { class: 'row' }, sponsorLink);
  const sponsorEl = h('div', { class: 'glass sponsor', hidden: true }, sponsorTitle, sponsorBody, phraseRow, sponsorActs);
  // A desktop window keeps it over the dock; on touch it joins the floating stack below (index.html "The floating stack").
  if (!coarse) root.append(sponsorEl);
  let sponsorTimer = 0;
  function hideSponsor() { sponsorEl.hidden = true; document.body.classList.remove('has-sponsor'); clearTimeout(sponsorTimer); }
  function showSponsor(ev) {
    const b = ev.board || {};
    const lines = [b.line1, b.line2, b.line3].map((t) => String(t || '').trim()).filter(Boolean);
    if (b.holder_name) setIconText(sponsorTitle, 'crown', `소원 주인 · ${b.holder_name}`);
    else setIconText(sponsorTitle, '', '빈 전광판 앞 도착');
    sponsorBody.textContent = lines.join(' · ') || '이 자리에 전광판을 걸어 보세요';
    const url = allowedLink(b.external_url) || '';
    const until = b.lit_until || b.expires_at;
    const exp = until ? new Date(until).getTime() : 0;
    const live = !!b.holder_id && exp > Date.now();
    const mine = live && b.holder_id === hooks.actorId?.();
    phraseSlot = ev.slot && live && !mine ? ev.slot : '';
    phraseRow.hidden = !phraseSlot;
    sponsorLink.hidden = !url;
    sponsorLink.onclick = () => { if (url) hooks.adClick?.(ev.slot, url); };
    sponsorEl.hidden = false;
    document.body.classList.add('has-sponsor');
    clearTimeout(sponsorTimer);
    sponsorTimer = setTimeout(hideSponsor, phraseSlot || url || ev.type === 'done' ? 12000 : 4200);
  }
  const wayArrow = h('i', { class: 'arrow' }, icon('navigate'));
  const wayText = h('span', { class: 'tnum' });
  // The guide pill (.waypill): the place's name (.name, when the caller of hooks.setWaypoint gave one), the distance and what a tap
  // on it does (.go). 자동으로 가기 (auto-walk: timesSquare3d.js setWaypoint { x, z, name, auto }): a tap on the pill's body sets the
  // avatar walking to the guide's target by itself; while it walks the pill reads 멈추기 (class `going`) and a tap stops it. Only the
  // ✕ at its end (small, a 44px target) clears the guide.
  // wayAt: what the world last said through setWaypoint below ({ x, z, name, auto }, null with no guide).
  let wayAt = null;
  const wayName = h('b', { class: 'name', hidden: true });
  const wayGo = h('b', { class: 'go' });
  const wayPill = h('button', { class: 'glass waypill', type: 'button', hidden: true, onclick: (ev) => {
    if (!wayAt || ev.target.closest?.('small')) hooks.setWaypoint(null);
    else hooks.setWaypoint({ x: wayAt.x, z: wayAt.z, name: wayAt.name, auto: !wayAt.auto });
  } }, wayArrow, h('span', { class: 'way' }, wayName, h('span', { class: 'sub' }, wayText, wayGo)), h('small', { title: '목적지 지우기' }, icon('close')));
  function paintWay(wp) {
    wayAt = wp || null;
    wayPill.hidden = !wp;
    const going = !!wp?.auto, name = wp?.name || '';
    wayName.textContent = name;
    wayName.hidden = !name;
    wayPill.classList.toggle('named', !!name);
    wayPill.classList.toggle('going', going);
    wayPill.setAttribute('aria-label', (name ? name + ' · ' : '') + (going ? '자동으로 가는 중 · 누르면 멈추기' : '자동으로 가기'));
    // An upright phone under 412px only has room for 자동 (index.html hides the <i>).
    wayGo.replaceChildren(...(going ? ['멈추기'] : ['자동', h('i', { text: '으로 가기' })]));
  }
  paintWay(null);
  root.append(wayPill);

  const toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
  document.body.append(toasts);
  // Touch: a board's card (the focus link's 소원 주인 card, a taxi drop-off) is a piece of the floating stack, so it stays
  // clear of the dock, the pouch and the action buttons, and the toasts climb over it (it used to be 148px up, 8-16px in
  // from both edges, over 멍때리기, 동작 and the pouch).
  if (coarse) toasts.prepend(sponsorEl);

  const needle = h('div', { class: 'needle' });
  // One bake = BAKE_FLIPS flips, one per BAKE_ROUND_MS (interact.js); the best flip is the session's result.
  // The header is the title on one line and the three marks under it, with ✕ to leave; the gauge's zones are told by
  // colour (green, amber in the middle). On touch the one button is the whole row; a keyboard gets the key line.
  const bakeMarks = h('span', { class: 'marks tnum', role: 'status' });
  const bakeBtn = h('button', { class: 'btn gold stop', type: 'button', onclick: () => stopBake(), text: '지금 뒤집기!' });
  const bakeEl = h('div', { class: 'glass bake', role: 'dialog', 'aria-hidden': 'true', 'aria-label': '붕어빵 굽기', inert: true },
    h('header', null, h('div', null, h('h3', null, ...withIcon('fish', '황금 붕어빵 굽기')), bakeMarks),
      h('button', { class: 'x', type: 'button', 'aria-label': '그만 굽기', title: '그만 굽기', onclick: () => stopBake(true) }, icon('close'))),
    h('div', { class: 'gauge' }, needle),
    h('div', { class: 'row' }, coarse ? null : h('span', { class: 'hint', text: 'Space · Enter · 클릭으로 뒤집기' }), bakeBtn),
  );
  root.append(bakeEl);
  const resultB = h('b'), resultS = h('span');
  const resultEl = h('div', { class: 'result' }, resultB, resultS);
  root.append(resultEl);

  // 같이 춤추기: a strip along the bottom while dancing (no panel, no score): what the plaza radio plays, how many dance
  // here, and 그만 추기. The stick and the right-hand buttons stay; moving ends the dance.
  const danceSongEl = h('span', { class: 'song' });
  const danceMatesEl = h('span', { class: 'mates' });
  const danceEl = h('div', { class: 'glass dancebar', role: 'group', 'aria-label': '같이 춤추기', hidden: true },
    h('span', { class: 'txt' }, danceSongEl, danceMatesEl),
    h('button', { class: 'stop', type: 'button', text: '그만 추기', onclick: () => endDance('stop') }));
  root.append(danceEl);

  // touch controls
  const knob = h('div', { class: 'knob' });
  const joy = h('div', { class: 'joy', 'aria-hidden': 'true' }, knob);
  const tap = (fn) => (ev) => { ev.preventDefault(); ev.stopPropagation(); fn(); };
  const actBtn = h('button', { class: 'act big', type: 'button', hidden: true, onpointerdown: tap(() => hooks.interact()) });
  const boostBtn = h('button', { class: 'act boost', type: 'button', hidden: true, 'aria-label': '부스트' }, icon('bolt'));
  boostBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); hooks.boost?.(true); });
  const boostOff = () => hooks.boost?.(false);
  boostBtn.addEventListener('pointerup', boostOff);
  boostBtn.addEventListener('pointercancel', boostOff);
  boostBtn.addEventListener('pointerleave', boostOff);
  const jumpBtn = h('button', { class: 'glass act jump', type: 'button', 'aria-label': '점프', onpointerdown: tap(() => hooks.jump()) }, icon('arrowUp'));
  // In a taxi the same button is the horn.
  function paintJump() {
    jumpBtn.classList.toggle('honk', driving);
    jumpBtn.setAttribute('aria-label', driving ? '경적' : '점프');
    if (driving) jumpBtn.textContent = '빵!';
    else jumpBtn.replaceChildren(icon('arrowUp'));
  }
  // Floating stick: a touch in the small bottom-left corner round the drawn stick (interact.js stickRect / stickZone) that
  // moves STICK_ENGAGE px becomes the stick, centred where it went down, with STICK_THROW px of throw. Everywhere else a
  // one-finger drag turns the view (the canvas's own orbit), and a second finger does too while the thumb holds the stick.
  // The area sits under every other HUD piece (first child of #ui), so their buttons keep their taps; a touch that does not
  // move is handed to the world as a tap (hooks.tapDown / tapUp), so a board, a plot or the ground under the area still
  // answers. A mouse never uses it (touch laptops). Its size follows the window (sizeZone).
  const joyZone = h('div', { class: 'joyzone', 'aria-hidden': 'true' });
  const sizeZone = () => { const r = stickRect(innerWidth, innerHeight); joyZone.style.width = `${r.w}px`; joyZone.style.height = `${r.h}px`; };
  if (coarse) {
    sizeZone();
    addEventListener('resize', sizeZone);
    root.prepend(joyZone);
    root.append(joy, h('div', { class: 'acts' }, boostBtn, actBtn, jumpBtn));
    let jp = null, origin = null, engaged = false;
    const rest = () => {
      engaged = false;
      joy.classList.remove('live');
      joy.style.left = joy.style.top = joy.style.bottom = '';
      knob.style.transform = '';
    };
    const place = () => {
      const rr = root.getBoundingClientRect();
      const s = joy.offsetWidth || 116;
      joy.style.left = `${origin.x - rr.left - s / 2}px`;
      joy.style.top = `${origin.y - rr.top - s / 2}px`;
      joy.style.bottom = 'auto';
      joy.classList.add('live');
    };
    joyZone.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'mouse' || jp != null) return;
      ev.preventDefault();
      jp = ev.pointerId;
      try { joyZone.setPointerCapture(jp); } catch { /* already gone */ }
      origin = { x: ev.clientX, y: ev.clientY };
      engaged = false;
      hooks.tapDown?.(ev.clientX, ev.clientY);
    });
    joyZone.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== jp || !origin) return;
      const dx = ev.clientX - origin.x, dy = ev.clientY - origin.y;
      if (!engaged) {
        if (Math.hypot(dx, dy) < STICK_ENGAGE) return;
        engaged = true;
        place();
      }
      const v = stickVec(dx, dy, STICK_THROW);
      knob.style.transform = `translate(${v.ox}px, ${v.oy}px)`;
      hooks.joystick(v.x, v.y);
    });
    const end = (ev) => {
      if (ev.pointerId !== jp) return;
      jp = null;
      // The world decides whether this was a tap (it moved 7 px or less, under 450 ms). A cancelled touch never is, and
      // neither is one that became the stick: a quick flick that ends near where it began must not pick a board.
      if (ev.type !== 'pointerup' || engaged) hooks.tapUp?.(origin.x + 999, origin.y);
      else hooks.tapUp?.(ev.clientX, ev.clientY);
      origin = null;
      if (engaged) hooks.joystick(0, 0);
      rest();
    };
    joyZone.addEventListener('pointerup', end);
    joyZone.addEventListener('pointercancel', end);
    // A sheet that opens while the thumb is on the stick makes the HUD inert (backInert): the pointer is then taken away
    // with no pointerup or pointercancel, only this. Without it the stick stayed "held" and took no touch afterwards.
    joyZone.addEventListener('lostpointercapture', end);
    // A touch laptop's mouse drags the camera everywhere: the area stands aside while the mouse is in use.
    window.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' && jp == null) joyZone.style.pointerEvents = 'none'; }, { passive: true });
    window.addEventListener('pointerdown', (ev) => { if (ev.pointerType !== 'mouse') joyZone.style.pointerEvents = ''; }, { passive: true, capture: true });
  }
  // One-time coach line for touch: how to look around and that a tap on the street walks there (timesSquare3d.js tapWalk),
  // until the first drag on the city (kts_coach). It is the bottom of the floating stack (the toasts' column, index.html
  // "The floating stack"); its two halves are spans so a narrow column can set them as two lines without the dot.
  const coachEl = h('div', { class: 'coach', role: 'status', hidden: true }, h('span', { text: '끌어서 둘러보기' }), h('span', { class: 'sep', text: ' · ' }), h('span', { text: '길을 누르면 걸어가요' }));
  if (coarse) toasts.prepend(coachEl);
  let coachTimer = 0;
  function coachDone() {
    clearTimeout(coachTimer);
    if (!coachEl.hidden) coachEl.hidden = true;
  }
  function coachStart() {
    if (!coarse || recall('kts_coach', 0)) return;
    const view = document.getElementById('view');
    let from = null;
    const down = (e) => { if (e.pointerType !== 'mouse') from = { x: e.clientX, y: e.clientY }; };
    const move = (e) => {
      if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) < 24) return;
      store('kts_coach', 1);
      coachDone();
      view?.removeEventListener('pointerdown', down);
      view?.removeEventListener('pointermove', move);
    };
    view?.addEventListener('pointerdown', down, { passive: true });
    view?.addEventListener('pointermove', move, { passive: true });
    view?.addEventListener('pointerup', () => { from = null; }, { passive: true });
    let waits = 0;
    coachTimer = setTimeout(function due() {
      if (recall('kts_coach', 0)) return;
      // One card at a time on the first screen (2026-11-29 audit 중3: 지금 할 일, 속보, this hint and 첫 방문 +40 stood
      // stacked over half of an upright phone): while a notice or the 속보 line is up the hint waits its turn (at most 30 s).
      if (waits++ < 20 && (toasts.querySelector('.toast') || newsEl.classList.contains('show'))) { coachTimer = setTimeout(due, 1500); return; }
      coachEl.hidden = false;
      coachTimer = setTimeout(coachDone, 8000);
    }, 4000);
  }

  // ---------------------------------------------------------------- helpers
  function renderPending() {
    pendingChip.hidden = !(wallet.pending > 0);
    idPend.hidden = pendingChip.hidden;
    if (pendingChip.hidden) return;
    const info = hooks.walletInfo?.() || {};
    const age = info.pendingSince ? (Date.now() - info.pendingSince) / 1000 : 0;
    const text = info.canSettle === false ? `+${money(wallet.pending)} 미정산 · 테스트 서버` : age < 40 ? `+${money(wallet.pending)} 정산 중…` : `+${money(wallet.pending)} 정산 대기`;
    if (pendingChip.textContent !== text) pendingChip.textContent = text;
    pendingChip.classList.toggle('warn', info.canSettle === false);
    // The compact identity row: only +N; the long line (정산 중… / 정산 대기 / 테스트 서버) is the wallet sheet's and the tablet chip's.
    const badge = `+${money(wallet.pending)}`;
    if (idPend.textContent !== badge) idPend.textContent = badge;
    idPend.title = text;
    idPend.classList.toggle('warn', info.canSettle === false);
  }
  function renderGoal() {
    const held = myBoards();
    const lit = held.filter(boardActive);
    if (lit.length) {
      // No takeovers: a lit board is mine until its time runs out. The line shows the soonest end (a tap opens that board).
      const left = Math.min(...lit.map((b) => lightLeft(b)));
      const text = `내 전광판 · ${fmtLeft(left)} 남음`;
      protectLine.hidden = false;
      if (protectLine.textContent !== text) protectLine.textContent = text;
    } else if (held.length) {
      protectLine.hidden = false;
      if (protectLine.textContent !== '불 꺼짐 · 다시 켤 수 있어요') protectLine.textContent = '불 꺼짐 · 다시 켤 수 있어요';
    } else if (!protectLine.hidden) {
      protectLine.hidden = true;
      protectLine.textContent = '';
    }
    syncNewbie();
    const goalText = nextGoal().text;
    // The compact phone HUD's pill carries 오늘 할 일 (todo.js pillPlan): the first board first, then 할 일 n/N, then done or the goal.
    const pill = !newbieOn && compactNow() ? phonePill(goalText) : null;
    // No line while there is nothing to say yet (the goal waits for what it reads: nextGoal).
    const none = newbieOn ? !newcomerTask()?.text : pill ? pill.kind === 'none' : !goalText;
    if (nextLine.hidden !== none) nextLine.hidden = none;
    if (none) return;
    if (newbieOn) {
      const task = newcomerTask()?.text || '';
      if (nextLine.dataset.task !== task) {
        nextLine.dataset.task = task;
        nextLine.replaceChildren(h('small', { text: '지금 할 일' }), h('span', { text: task }), h('i', { 'aria-hidden': 'true' }, icon('chevronRight')));
      }
    } else if (pill && (pill.kind === 'todo' || pill.kind === 'done')) {
      // '할 일' (or '오늘 할 일') is a small tag like 목표, then '2/5 · 소원 한 줄 걸기'. A tap opens the 오늘 할 일 sheet (goTask).
      if (nextLine.dataset.pill !== pill.text) {
        delete nextLine.dataset.task;
        nextLine.dataset.pill = pill.text;
        nextLine.setAttribute('aria-label', pill.text);
        nextLine.replaceChildren(h('span', { class: 'ng-t', text: pill.tag }), document.createTextNode(pill.rest));
      }
    } else if (nextLine.dataset.task || nextLine.dataset.pill || nextLine.textContent !== goalText) {
      delete nextLine.dataset.task;
      delete nextLine.dataset.pill;
      nextLine.removeAttribute('aria-label');
      // "다음 목표: " is its own span so the compact pill can swap it for a small 목표 tag (index.html .ng-k).
      const m = goalText.match(/^(다음 목표: )([\s\S]*)$/);
      if (m) nextLine.replaceChildren(h('span', { class: 'ng-k', text: m[1] }), document.createTextNode(m[2]));
      else nextLine.textContent = goalText;
    }
  }
  // Newcomer card: the first of NEWCOMER_STEPS that returns { text, go } wins. Put a new step in front to take over the card.
  // Order: the tutorial line (a gift board for a friend, after the welcome board; until the maker was opened from the card) → today's wish
  // (until posted, or the sheet was closed once) → next goal.
  const NEWCOMER_STEPS = [
    () => (tutorialOn && tutorialLine ? { text: tutorialLine, go: tutorialGo } : null),
    () => { const text = wishStep({ known: wishView.known, mine: !!wishView.mine, skipped: wishSkipped, busy: wishView.busy }); return text ? { text, go: () => openWish({ from: 'card' }) } : null; },
    () => { const text = nextGoal().text.replace(/^다음 목표: /, ''); return text ? { text, go: nextGoalGo } : null; },
  ];
  function newcomerTask() { return firstStep(NEWCOMER_STEPS); }
  function goTask() {
    if (newbieOn) (newcomerTask()?.go || nextGoalGo)();
    else if (nextLine.dataset.pill) openToday();
    else nextGoalGo();
  }
  // The phone pill's plan: the list as it is now, the first board first while the goal is the free street slot.
  function phonePill(goal) {
    const d = today(), g = nextGoal(), held = myBoards().length;
    return pillPlan({ known: held > 0 || !g.undecided, held, freeOpen: !!g.free, goal, list: todoList(todoSignals(d)), doneHere: todoDoneHere && d.allDay === d.day, streak: d.streak, settled: todoSettled(todoSignals(d)) });
  }
  // The tutorial's own step: the gift maker (the one the 🎁 button opens). main.js opens it, ends the step ('gift') and counts the tap.
  function tutorialGo() { hooks.openGift?.(); }
  function setTutorial(ev) {
    // The step lives on the newcomer card. Someone known to be no newcomer (an account with boards on a fresh browser) has no card: it never starts.
    const on = ev === 'start' && newbieOn === false ? false : tutorialNext(tutorialOn, ev);
    if (on === tutorialOn) return;
    tutorialOn = on;
    if (!on) {
      // A .nextline that still shows the tutorial text (copied there on graduation) goes with it.
      if (tutorialLine && nextLineEl.textContent === tutorialLine) setNextLine('');
      tutorialLine = '';
    }
    renderGoal();
  }
  function setTutorialLine(text) {
    if (newbieOn === false) return; // no card to put it on, and on the plain line it would be words nothing can end
    tutorialLine = String(text || '');
    if (newbieOn) renderGoal();
    else setNextLine(tutorialLine); // not known yet: syncNewbie moves it to the card, or takes it away ('grad')
  }
  function syncNewbie() {
    if (!newbieReady) return;
    const held = myBoards().length;
    if (!grad && graduation({ grad, held, earn: today().earn })) { grad = true; store('kts_grad', 1); }
    if (!grad && !newcomerKnown({ plazaReady, actor: hooks.actorId?.() })) return;
    const on = newcomer({ grad, held });
    if (on === newbieOn) return;
    const was = newbieOn;
    newbieOn = on;
    root.classList.toggle('newbie', on);
    nextLine.classList.toggle('task', on);
    placeGoal();
    if (was && !on) {
      starterToastShown = true;
      root.classList.add('reveal');
      setTimeout(() => root.classList.remove('reveal'), 1600);
    }
    if (!on) setTutorial('grad'); // also when it is first known to be off: a step started before that goes with its line
    renderGoal();
  }
  // Where the goal line sits: the newcomer card above the wallet, the line inside the wallet card, or on the compact
  // phone HUD a pill straight under the identity row (the wallet card is hidden there).
  function placeGoal() {
    if (compactNow()) { if (nextLine.nextElementSibling !== guestWarn) guestWarn.before(nextLine); }
    else if (newbieOn) walletEl.before(nextLine);
    else walletEl.querySelector('.sub')?.append(nextLine);
  }
  function graduate() {
    if (grad) return;
    grad = true;
    store('kts_grad', 1);
    syncNewbie();
  }
  // walletKnown: false until the first answer (setWallet); the 0 it starts with is not the balance, so "…" shows instead of a 0 that jumps.
  let walletKnown = false;
  function renderWallet(bump) {
    amtEl.textContent = walletKnown ? money(wallet.confirmed + wallet.pending) : '…';
    idAmt.textContent = amtEl.textContent;
    idCoin.setAttribute('aria-label', walletKnown ? `응원 포인트 ${amtEl.textContent}` : '응원 포인트 불러오는 중');
    renderPending();
    renderGoal();
    if (bump) for (const el of [walletEl, idCoin]) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  let accountView = { ready: false, guest: false, linked: false }, bootLogin = null;
  function renderProfile() {
    nameEl.replaceChildren(document.createTextNode(hooks.nick()));
    profile.setAttribute('aria-label', `내 캐릭터 · ${hooks.nick()}`); // the sheet it opens, and the name that is on it
    if (accountView.linked) nameEl.append(h('i', { class: 'verified', title: '인증 계정' }, icon('check')));
    avatarEl.style.setProperty('--me', hooks.color());
    avatarEl.textContent = (SPECIES.find((s) => s.id === hooks.species()) || SPECIES[0]).glyph;
  }
  // On a phone the amber 계정 연결 pill waits GUEST_WARN_MS after entering (guestWarnDue): the first seconds are the city and
  // one goal, not a sign-up button (2026-11-28 first-entry audit). Nothing is at stake that early, and the pill is there
  // for the rest of the visit; the settings sheet's 계정 연결 is there from the start. Tablets and desktops show it at once.
  const GUEST_WARN_MS = 90000;
  let guestWarnDue = false;
  function renderAccount() {
    const guestNeed = !!(accountView.ready && accountView.guest && !accountView.linked);
    guestWarn.hidden = !guestNeed || (compactNow() && !guestWarnDue);
    if (bootLogin) bootLogin.hidden = !guestNeed; // the boot card's "이미 계정이 있어요 · 로그인" is for a guest only
    renderProfile();
  }
  function renderStatus() {
    const ok = statusKind === 'ok';
    statusEl.hidden = ok;
    statusEl.textContent = ok ? '' : statusText;
    peopleEl.hidden = !ok || !peopleEl.textContent;
    if (channelEl) channelEl.textContent = peopleCh + '채널';
    statusDot.className = 'live-dot' + (statusKind === 'off' ? ' off' : statusKind === 'ok' ? '' : ' warn');
    statusDot.hidden = ok;
    statusRow.hidden = ok && peopleEl.hidden;
  }
  // note(text, kind, onClick): how long it stays comes from its length (overlay.js toastMs; a tappable one at least 8 s),
  // a tappable one carries a chevron, and while a sheet or the proof bar is up the stack sits at the top (index.html).
  // opts.ms overrides the time. Returns the toast element.
  // The same notice again is one row, not a new one (ten fast presses of 응원 stacked up to three "다음 응원까지 n초"):
  // opts.key names a kind of notice (cheer-wait, copied, offline …), and a notice still up with that key, or without a
  // key the same text, is taken down and this one stands in its place with a fresh clock and the newest text. Only a
  // notice of the same tappability counts: a keyed plain notice never takes away a tappable one (its retry or link).
  // The place: a notice that replaces one keeps that one's place in the stack. The tappable notices are a stack: only the
  // top one shows (index.html), and one hidden under a newer one keeps the rest of its time and comes back when the newer
  // one goes (paceToasts). opts.recover: a notice that asks the person to do something to put things right (a retry, a
  // re-login) is never the one that waits: a guide notice (the to-do's 다음: …, the dance invite) that comes while one is
  // up goes under it instead.
  function note(text, kind = '', onClick, opts) {
    const say = toastText(text, kind);
    if (!say) return null;
    const click = typeof onClick === 'function' ? onClick : null;
    const key = opts?.key ? String(opts.key) : '';
    let spot = null;
    for (const c of [...toasts.children]) {
      if (!c.classList.contains('toast') || c.classList.contains('out') || c.classList.contains('hit') !== !!click) continue;
      if (key ? c.kKey !== key : (c.kKey || c.kSay !== say)) continue;
      clearTimeout(c.kTimer);
      clearTimeout(c.pTimer);
      if (spot) c.remove(); else spot = c;
    }
    const t = h(click ? 'button' : 'div', { class: `glass toast ${kind}${click ? ' hit' : ''}`, type: click ? 'button' : null },
      say, click ? h('i', { class: 'go', 'aria-hidden': 'true' }, icon('chevronRight')) : null);
    t.kKey = key;
    t.kSay = say;
    t.kFix = !!(click && opts?.recover);
    if (spot) t.classList.add('again'); // no second entrance: the row stays where it was and only its words change
    if (click) t.addEventListener('click', () => { t.remove(); click(); paceToasts(); });
    // In the place of the one it replaces; a guide notice under the recover notices still up; else on top.
    const under = spot || (click && !t.kFix ? [...toasts.children].find((c) => c.kFix && c.classList.contains('hit') && !c.classList.contains('out')) : null);
    if (under) toasts.insertBefore(t, under); else toasts.append(t);
    if (spot) spot.remove();
    // Over three: the oldest plain one goes first, so a tappable notice is not pushed out by a burst of coin lines. Only
    // toasts count: the cards in the same column (hint, far-board card, 홈 화면 추가, lottery result, a board's card) are not
    // theirs to drop.
    const shown = () => [...toasts.children].filter((c) => c.classList.contains('toast'));
    for (let list = shown(); list.length > 3; list = shown()) (list.find((c) => c !== t && !c.classList.contains('hit')) || list[0]).remove();
    const ms = Number(opts?.ms) > 0 ? Number(opts.ms) : toastMs(say, !!click);
    if (click) t.kLeft = ms; // a tappable one waits out an open menu (holdToasts) and a newer tappable one over it (paceToasts)
    else t.pTimer = setTimeout(() => toastOut(t), ms);
    paceToasts();
    return t;
  }
  function toastOut(t) { if (!t.isConnected) return; t.classList.add('out'); paceToasts(); setTimeout(() => { t.remove(); paceToasts(); }, 320); }
  // While the ⋯ menu or (touch) the 동작 panel is open the toasts are hidden (index.html "nothing floats over them"). A
  // tappable toast's clock stops there, and it gets at least TOAST_BACK_MS once the menu closes: it used to run out
  // behind the menu with its only retry or link. A plain one keeps its clock. The same goes for a tappable toast under a
  // newer tappable one (only the top one shows): its clock stops until it is the top one again.
  const TOAST_BACK_MS = 4000;
  let toastsHeld = false;
  function paceToasts() {
    const hits = [...toasts.children].filter((c) => c.classList.contains('toast') && c.classList.contains('hit') && !c.classList.contains('out'));
    const top = hits[hits.length - 1];
    for (const t of hits) {
      const run = t === top && !toastsHeld;
      if (run && !t.kTimer) {
        if (t.kWaited) t.kLeft = Math.max(t.kLeft, TOAST_BACK_MS);
        t.kWaited = false;
        t.kAt = Date.now();
        t.kTimer = setTimeout(() => { t.kTimer = 0; toastOut(t); }, t.kLeft);
      } else if (!run) {
        if (t.kTimer) { t.kLeft = Math.max(0, t.kLeft - (Date.now() - t.kAt)); clearTimeout(t.kTimer); t.kTimer = 0; t.kWaited = true; }
        else if (t.kAt) t.kWaited = true; // it ran before: it comes back with at least TOAST_BACK_MS
        else if (toastsHeld) t.kWaited = true;
      }
    }
  }
  function holdToasts() {
    const held = !!toolsEl?.classList.contains('open') || (document.documentElement.classList.contains('touch') && !reactPanel.hidden);
    if (held === toastsHeld) return;
    toastsHeld = held;
    paceToasts();
  }
  const newsQueue = [];
  let newsBusy = false;
  // until: when the line stops being news (ms, nowMs; 0 never): a line still waiting then is dropped (the main tower minute is over).
  function pushNews(kicker, text, sound = true, slot = '', until = 0) {
    newsQueue.push({ kicker, text, sound, slot: String(slot || ''), until: Number(until) || 0 });
    if (newsQueue.length > 6) newsQueue.shift();
    pumpNews();
  }
  function pumpNews() {
    if (newsBusy || !newsQueue.length) return;
    // While one board is being looked at (the focus camera) or the boards are toured (멍때리기) the line waits: it used to
    // run across the top of the board in view. focusLock(false) and lounge(false) pump again.
    if (focusOn || root.classList.contains('lounging')) return;
    while (newsQueue.length && newsQueue[0].until && nowMs() >= newsQueue[0].until) newsQueue.shift();
    if (!newsQueue.length) return;
    newsBusy = true;
    const item = newsQueue.shift();
    const slot = item.slot;
    const line = h(slot ? 'button' : 'div', { class: 'f', type: slot ? 'button' : null, onclick: slot ? () => newsLook(slot) : null });
    if (slot) line.dataset.slot = slot;
    for (const part of item.text) line.append(part?.nodeType ? part.cloneNode(true) : document.createTextNode(String(part ?? '')));
    for (const n of [...feedRows.querySelectorAll('.empty')]) n.remove();
    // The same line again (the welcome comes with every reconnect): the feed keeps one copy, the newest, and the banner
    // does not run it a second time.
    const again = [...feedRows.children].filter((n) => sameNews(n.textContent, line.textContent));
    for (const n of again) n.remove();
    feedRows.prepend(line);
    while (feedRows.children.length > 4) feedRows.lastChild.remove();
    if (again.length) { newsBusy = false; pumpNews(); return; }
    newsSmall.textContent = item.kicker;
    newsText.replaceChildren(...item.text);
    newsEl.dataset.slot = slot;
    newsEl.classList.toggle('go', !!slot);
    newsEl.classList.remove('crawl');
    newsEl.classList.add('show');
    // A line longer than the bar crawls once from its start to its end (index.html .news.crawl, about 70px a second after
    // a 1 s pause), and the bar stays up until its end has been read; with reduced motion it keeps the "…" and the 4.4 s.
    const over = Math.ceil(newsText.scrollWidth - newsText.clientWidth);
    const crawl = over > 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(8000, Math.max(1500, over * 14)) : 0;
    if (crawl) {
      newsText.style.setProperty('--crawl', `${-over}px`);
      newsText.style.setProperty('--crawl-s', `${crawl / 1000}s`);
      newsEl.classList.add('crawl');
    }
    if (item.sound) sfx.news();
    setTimeout(() => {
      newsEl.classList.remove('show', 'go');
      newsEl.dataset.slot = '';
      setTimeout(() => { newsBusy = false; newsEl.classList.remove('crawl'); pumpNews(); }, 600);
    }, Math.max(4400, 1000 + crawl + 1200));
  }
  function cooldownLeft() { return Math.max(0, coolUntil - performance.now()); }
  function armCooldown() { coolUntil = performance.now() + COOLDOWN; }
  setInterval(() => { if (near && (near.kind === 'crowd' || near.kind === 'cart')) renderPrompt(); }, 400);
  // [name, second line, the round button's word]. The second line is for a keyboard (it sits beside the E key cap); a
  // phone shows the name alone, as a tag beside the round button, so no line here tells anyone which button to press.
  const PROMPTS = {
    crowd: ['같이 함성', '옆에 사람이 있어야 해요', '함성'],
    cart: ['붕어빵 굽기', '세 번 뒤집어요', '굽기!'],
    atm: ['황금 ATM', '내 건물 · 전광판 걸기', '열기'],
    stage: ['같이 춤추기', '모두 같은 음악에 같은 춤', '춤추기'],
    taxi: ['정차한 택시 탑승', '', '탑승'],
    stand: ['택시 호출', '오면 그 자리에서 탑승', '호출'],
    fountain: ['포춘쿠키 열기', '빨간 계단 앞 분수', '열기'],
    ring: ['황금 링 통과', '걸어서도, 택시로도 링을 지나가 보세요', '통과'],
    lounge: ['빨간 계단에서 멍때리기', `켜 두면 ${Math.round(PAY.lounge.gapMs / 1000)}초마다 응원 포인트 +${PAY.lounge.base}`, '관람'],
    adscreen: ['광고 화면', '광고 정보 보기', '광고'],
  };
  let focusOn = false, exitLabel = '';
  // The round touch button: its short word, and the whole thing as its name ("걸기: 37번 메인거리 · 빈 전광판").
  function paintAct(word, what) {
    if (actBtn.textContent !== word) actBtn.textContent = word;
    const name = what ? `${word}: ${what}` : word;
    if (actBtn.getAttribute('aria-label') !== name) actBtn.setAttribute('aria-label', name);
  }
  function renderPrompt() {
    const show = !!near && !baking && !sheet && !dance && !driving && !focusOn;
    // A board in front of me gets the board bar (showBoardBar) instead of the tag and the round button (and the E prompt).
    const barOn = show && entered && near.kind === 'board' && barFits(near.id); // not over the boot card (the plaza loads under it)
    promptEl.classList.toggle('show', show && !barOn);
    actBtn.hidden = driving ? false : !(show && coarse && !barOn);
    nearBoardBar(barOn ? near.id : '');
    if (driving) { exitLabel = '내리기'; paintAct(exitLabel, '택시'); return; }
    exitLabel = '';
    if (!near) return;
    const left = cooldownLeft();
    // A board in front of the player: the world sends the line for its state (빈 전광판 / {이름}님의 전광판 / 내 전광판).
    // A board on the map whose row is not in the database yet (STREET_31..50 before the migration) says so.
    const p = near.kind === 'board'
      ? (!slotOpen(world.billboards, near.id) ? ['곧 열리는 전광판', slotName(near.id), '보기'] : Array.isArray(near.p) ? near.p : ['전광판 열기', slotName(near.id), '전광판'])
      : near.kind === 'crowd'
      ? (near.n
        ? [`같이 함성 · 옆 ${near.n}명`, left > 0 ? `다음 함성까지 ${(left / 1000).toFixed(0)}초` : '옆 사람과 같이', '함성']
        : ['함성', left > 0 ? `다음 함성까지 ${(left / 1000).toFixed(0)}초` : '응원 포인트는 전광판 응원에서 들어와요', '함성'])
      : (PROMPTS[near.kind] || [`${near.id}번 건물 · ${levelOf(near.id).t}`, '토지 정보 보기', '건물']);
    // Touch: one line. A board is "where · whose" (its second half, "소원 걸기" and the like, is the button's own word);
    // a 함성 keeps its countdown as a second small line, because that one changes.
    const tag = touchTag(near.kind, p);
    promptText.textContent = coarse ? tag[0] : p[0];
    promptSub.textContent = coarse ? tag[1] : p[1];
    paintAct(p[2], tag[0]);
  }
  // A tap on a board far away (60 m+) or from a taxi: a small card near the bottom instead of a sheet. Nothing is
  // locked and it fades after 4 s. info: { dist, driving, state: 'free' | 'dark' | 'other' | 'mine', who }.
  let farEl = null, farTimer = 0;
  function hideFar() {
    clearTimeout(farTimer);
    const el = farEl;
    farEl = null;
    if (!el) return;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  }
  function showFarCard(slot, info = {}) {
    if (!slot || sheet || baking || dance) return;
    hideFar();
    const state = info.state || 'free', tw = isPrimeSlot(slot) ? hooks.towerOf?.(slot) || '' : ''; // tw: the main tower minute's gift board
    const gift = !tw && state !== 'other' && state !== 'mine' ? hooks.giftOn?.(slot) || null : null; // 선물 전광판 on this screen now
    const who = tw ? '메인 타워 축하 1분' : gift ? giftWho(gift) : state === 'other' ? `${info.who || '익명'}님의 전광판` : state === 'mine' ? '내 전광판' : '빈 전광판';
    const far = Number.isFinite(info.dist) ? ` · ${Math.round(info.dist)}m` : '';
    const act = (text, fn, cls = '') => h('button', { type: 'button', class: cls, text, onclick: () => { hideFar(); fn(); } });
    const cheerBtn = act('응원', () => (gift ? hooks.cheerGift?.(gift.id, slot, 1) : hooks.cheer?.(slot, 1)));
    cheerBtn.disabled = gift ? giftMine(gift.id) : state !== 'other';
    const el = h('div', { class: 'farcard', role: 'status' },
      h('div', { class: 'where' }, h('b', { text: slotName(slot) }), h('span', { text: who + far })),
      h('div', { class: 'far-acts' }, // not 'acts': that class is the touch button column (absolute, pointer-events: none)
        act('보기', () => hooks.focusShot?.(slot)),
        cheerBtn,
        tw ? act('선물 보기', () => hooks.openGiftPage?.(tw), 'go') : act(state === 'mine' ? '수정' : '걸기', () => (state === 'mine' ? openAd(slot) : openBillboard(slot)), 'go')));
    toasts.prepend(el); // the bottom of the floating stack: toasts go above it, never on it
    farEl = el;
    tapGuard.opened(); // it comes up on the tap's pointerup: that tap's click must not press its 걸기
    requestAnimationFrame(() => el.classList.add('show'));
    farTimer = setTimeout(hideFar, 4000);
  }
  // A tap (or E) on an ad screen AD_1..AD_5 (adsale.js): the same small card, labelled 광고, with the advertiser's link.
  // info: { id, kind: 'ad' | 'house' | 'city', ad }; open(ad): opens the link and counts the click (main.js).
  function showAdCard(info = {}, open) {
    if (!info.id || sheet || baking || dance) return;
    hideFar();
    const ad = info.kind === 'ad' ? info.ad : null, site = ad?.u ? linkHost(ad.u) : '';
    const act = (text, fn, cls = '') => h('button', { type: 'button', class: cls, text, onclick: () => { hideFar(); fn(); } });
    const title = ad ? chars((ad.l || []).filter(Boolean).join(' · '), 40) : info.kind === 'house' ? '이 화면에 광고하세요' : '광고 화면';
    const sub = ad ? `${adScreenName(info.id)}${site ? ' · ' + site : ''}` : info.kind === 'house' ? '하루 단위 · 생일·응원 광고' : `${adScreenName(info.id)} · 지금은 비어 있어요`;
    const acts = [];
    if (ad && site) acts.push(act('링크 열기', () => open?.(ad), 'go'));
    if (!ad && info.kind === 'house') acts.push(act('광고 안내', () => { try { window.open('/ads', '_blank', 'noopener'); } catch { location.href = '/ads'; } }, 'go'));
    acts.push(act('닫기', () => { }));
    const el = h('div', { class: 'farcard adcard', role: 'status' },
      h('div', { class: 'where' }, h('b', {}, h('span', { class: 'adtag', text: '광고' }), document.createTextNode(' ' + title)), h('span', { text: sub })),
      h('div', { class: 'far-acts' }, ...acts));
    toasts.prepend(el);
    farEl = el;
    tapGuard.opened();
    requestAnimationFrame(() => el.classList.add('show'));
    farTimer = setTimeout(hideFar, 6000);
  }
  function levelOf(id) {
    const p = world.plots.find(x => Number(x.plot_id) === Number(id));
    return LEVELS[Math.max(0, Math.min(4, Number(p?.level) || 0))];
  }

  function react(id) {
    const b = dock.querySelector(`[data-id="${id}"]`) || reactPanel.querySelector(`[data-id="${id}"]`);
    if (b) { b.classList.remove('fire'); void b.offsetWidth; b.classList.add('fire'); }
    hooks.react(id);
  }

  function pop(amount, crit, at) {
    const p = at || (() => { const r = coinIcon.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top }; })();
    const el = h('div', { class: 'plus', text: `${crit ? '🌟 ' : ''}+${amount}`, style: { left: `${p.x}px`, top: `${p.y}px` } });
    document.body.append(el);
    setTimeout(() => el.remove(), 1150);
  }

  function flyCoins(amount, from) {
    const r = coinIcon.getBoundingClientRect();
    const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    const fx = from?.x ?? innerWidth / 2, fy = from?.y ?? innerHeight / 2;
    pop(amount, amount >= 15, { x: fx, y: fy - 20 });
    const n = Math.min(9, 2 + Math.ceil(amount / 3));
    for (let i = 0; i < n; i++) {
      const c = h('div', { class: 'coin-fly' });
      document.body.append(c);
      const sx = fx + (Math.random() - 0.5) * 60, sy = fy + (Math.random() - 0.5) * 30;
      const mx = (sx + tx) / 2 + (Math.random() - 0.5) * 160, my = Math.min(sy, ty) - 80 - Math.random() * 90;
      const a = c.animate([
        { transform: `translate(${sx}px, ${sy}px) scale(.4)`, opacity: 0 },
        { transform: `translate(${mx}px, ${my}px) scale(1.1)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${tx}px, ${ty}px) scale(.55)`, opacity: 0.9 },
      ], { duration: 780 + i * 40, delay: i * 55, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' });
      a.onfinish = () => {
        c.remove();
        if (i === n - 1) { renderWallet(true); sfx.coin(); }
      };
    }
  }

  function showResult(big, small, miss) {
    resultB.textContent = big;
    resultS.textContent = small;
    resultEl.classList.toggle('miss', !!miss);
    resultEl.classList.remove('go');
    void resultEl.offsetWidth;
    resultEl.classList.add('go');
  }

  // ---------------------------------------------------------------- bake minigame
  // One bake is BAKE_FLIPS rounds of BAKE_ROUND_MS: one flip per round (a round with no flip burns), the best flip is the
  // result. It pays nothing (Wish Board is not a game). The rounds start when the panel opens.
  const MARK = { gold: '★', good: '●', miss: '✕' };
  function paintBakeMarks() {
    if (!baking) return;
    const marks = Array.from({ length: BAKE_FLIPS }, (_, i) => MARK[baking.flips[i]] || '○').join(' ');
    if (bakeMarks.textContent !== marks) bakeMarks.textContent = marks;
  }
  function bakeRound() {
    baking.held = false;
    baking.pos = Math.random() * 0.2;
    baking.dir = 1;
    baking.speed = 0.42 + Math.random() * 0.12 + baking.flips.length * 0.05;
    needle.style.opacity = '';
  }
  function startBake() {
    if (baking || sheet) return false;
    if (dance) endDance('bake');
    if (near?.kind !== 'cart') { note('붕어빵 포차 앞으로 가까이 가세요', 'err'); return false; }
    const left = cooldownLeft();
    if (left > 0) { note(`붕어빵 틀이 식는 중… ${(left / 1000).toFixed(1)}초`, '', null, { key: 'bake-wait' }); return false; }
    baking = { flips: [], pos: 0.08, dir: 1, speed: 0.42, held: false, roundAt: performance.now(), doneAt: 0 };
    bakeEl.classList.add('show');
    bakeEl.setAttribute('aria-hidden', 'false');
    bakeEl.inert = false;
    hooks.lockInput(true, 'bake');
    renderPrompt();
    sfx.click();
    bakeRound();
    paintBakeMarks();
    trackEvent('bake_start'); // how many bake (2026-11-24: measured for two weeks before deciding whether 붕어빵 stays)
    return true;
  }
  function flipBake(burnt) {
    if (!baking || baking.held || baking.doneAt) return;
    baking.held = true;
    const r = burnt ? 'miss' : bakeFlip(baking.pos);
    baking.flips.push(r);
    needle.style.opacity = '0.45';
    paintBakeMarks();
    haptic(12);
    if (r === 'gold') sfx.crit();
    else if (r === 'good') sfx.hit();
    else sfx.miss();
    if (r !== 'miss') hooks.bakeFlip?.(r);
    if (baking.flips.length >= BAKE_FLIPS) baking.doneAt = performance.now() + 600;
  }
  // frame(): needle, burnt rounds, next round, the end.
  function stepBake(now, dt) {
    const b = baking;
    if (!b) return;
    if (b.doneAt) { if (now >= b.doneAt) finishBakeRounds(); return; }
    if (now - b.roundAt >= BAKE_ROUND_MS) {
      if (!b.held) flipBake(true);
      if (baking?.doneAt) return;
      b.roundAt += BAKE_ROUND_MS;
      bakeRound();
      return;
    }
    if (b.held) return;
    b.pos += b.dir * b.speed * dt;
    if (b.pos >= 1) { b.pos = 1; b.dir = -1; }
    if (b.pos <= 0) { b.pos = 0; b.dir = 1; }
    needle.style.left = `${b.pos * 100}%`;
  }
  function closeBake() {
    baking = null;
    needle.style.opacity = '';
    bakeEl.classList.remove('show');
    bakeEl.setAttribute('aria-hidden', 'true');
    bakeEl.inert = true; // a closed panel is out of the tab order
    hooks.lockInput(false, 'bake');
    renderPrompt();
    if (awayWant) setTimeout(pumpQueued, 1500);
  }
  function finishBakeRounds() {
    const flips = baking.flips.slice();
    closeBake();
    const result = bakeBest(flips);
    armCooldown();
    if (result === 'miss') { sfx.miss(); showResult('MISS', '앗, 세 판 모두 타버렸어요…', true); note('다음 판', 'ok', () => startBake()); return; }
    if (result === 'gold') { sfx.crit(); showResult('PERFECT!', '황금 붕어빵'); }
    else { sfx.hit(); showResult('GOOD!', '바삭한 붕어빵'); }
  }
  // The stop button, Space / Enter / E and a tap on the panel flip this round. cancel (Escape): close without a result.
  function stopBake(cancel) {
    if (!baking) return;
    if (cancel) { closeBake(); return; }
    flipBake(false);
  }
  // ---------------------------------------------------------------- 같이 춤추기 (dance.js)
  // No score, no judging, no picker: the plaza radio (the clock, live.js nowMs) gives the track and the bar, the world plays
  // the bar's move on every dancer (timesSquare3d.js setDancing) and re-sends the K-댄스 reaction, which is all the others
  // get. Moving, a sheet, a taxi, 순간이동, 멍때리기, the tab going away and a lighting ceremony's countdown end it. Nothing
  // is paid or stored; dance_start / dance_end count its use.
  const danceRadio = {};
  let danceSong = ''; // the dance track bgm.js lays over the square's track now ('' none)
  function danceMusic(r) {
    if (!soundOn || lofi || danceSong === r.id) return;
    if (bgm.over(r.id, r.posMs / 1000)) danceSong = r.id; // only when it took: no audio context yet is tried again by the next tick
  }
  function danceMusicOff() {
    if (!danceSong) return;
    danceSong = '';
    if (!lofi) bgm.over(null);
  }
  const ceremonyOn = () => document.body.classList.contains('gift-cer'); // gift.js: from a ceremony's countdown to its photo
  // kind: 'stage' (the stage's round button / E), 'panel' (the 동작 row, the dock button), 'join' (the notice).
  function startDance(kind = 'panel') {
    if (dance) { endDance('stop'); return false; }
    if (sheet || ext || baking || driving) return false; // a layer (the gift maker) is a sheet here
    if (ceremonyOn()) { note('점등식이 끝나면 같이 춰요'); return false; }
    if (loungeWatch) { note('멍때리기를 끝내면 같이 출 수 있어요'); return false; }
    if (hooks.danceStart?.(kind) !== true) return false;
    dance = { at: performance.now(), kind, song: '', n: 0, tick: 0 };
    danceEl.hidden = false;
    tickDance(dance.at, true);
    renderPrompt();
    trackEvent('dance_start', { kind });
    return true;
  }
  // Four times a second: the track name (and its music when the radio moves on), the count, the ceremony.
  function tickDance(now, force) {
    if (!dance || (!force && now - dance.tick < 250)) return;
    dance.tick = now;
    if (ceremonyOn()) { endDance('ceremony'); return; }
    const r = radioAt(nowMs(), danceRadio);
    if (dance.song !== r.id) { dance.song = r.id; danceSongEl.textContent = '♪ ' + r.name; danceMusic(r); }
    else if (danceSong !== r.id) danceMusic(r); // the music did not take yet (no audio context): again, from where the clock is now
    const n = Math.max(1, Math.floor(Number(hooks.danceCount?.()) || 1));
    if (n !== dance.n) { dance.n = n; danceMatesEl.textContent = n > 1 ? `지금 ${n}명이 같이 춰요` : '지금 혼자 춰요'; }
  }
  function endDance(why = 'stop') {
    if (!dance) return;
    const d = dance;
    dance = null;
    danceEl.hidden = true;
    danceMusicOff();
    hooks.danceEnd?.(why);
    renderPrompt();
    trackEvent('dance_end', { span: spanBucket(performance.now() - d.at) });
    if (awayWant) setTimeout(pumpQueued, 1500);
  }
  // Someone within 15 m keeps dancing (the world asks once per player): one tappable notice, never over a sheet or a game.
  function danceInvite(name) {
    if (dance || screenBusy() || ceremonyOn() || ext) return false;
    note(`${chars(String(name || '익명'), 12)}님이 춤추고 있어요 · 같이 춤추기`, 'ok', () => startDance('join'), { key: 'dance-near' }); // key: one row, refreshed (note() opts.key)
    return true;
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') endDance('hidden'); });

  // ---------------------------------------------------------------- sheets
  function openChannels() {
    openSheet('채널', null, (host) => {
      const row = h('div', { class: 'channel-grid' });
      for (let n = 1; n <= 8; n++) {
        row.append(h('button', {
          class: 'btn' + (n === peopleCh ? ' gold' : ''),
          type: 'button',
          text: n === peopleCh ? n + '채널 · 지금' : n + '채널로 이동',
          onclick: () => { closeSheet(); hooks.setChannel?.(n); },
        }));
      }
      host.append(row);
    }, true);
  }
  // ---- sheet stack. `sheet` is the top one. A sheet opened from another sheet goes on top and its parent stays alive (hidden,
  // inputs and scroll as they were). backSheet() closes one level (✕, Escape, back, backdrop); closeSheet() closes them all,
  // for when an action is done and the player returns to the plaza. History follows through syncBack (overlay.js).
  const sheets = [];
  let closingAll = false;
  function dropTop(replaced) {
    const top = sheets[sheets.length - 1];
    if (!top) return null;
    replacingSheet = !!replaced;
    try { top.el.remove(); top.cleanup?.(); } finally { replacingSheet = false; }
    sheets.pop();
    sheet = sheets[sheets.length - 1] || null;
    return top;
  }
  function showTop() {
    sheets.forEach((s, i) => {
      const under = i < sheets.length - 1;
      s.el.classList.toggle('under', under);
      s.el.inert = under || !!ext;
    });
  }
  // A sheet is modal (aria-modal): while one is open the HUD and the canvas behind it are inert, so Tab and a screen
  // reader stay in the sheet (Tab used to walk out to the HUD buttons under the backdrop after the sheet's last control).
  // The notices live in <body> and stay reachable. trapTab keeps Tab and Shift+Tab going round inside the top sheet.
  // The canvas only leaves the tab order and the accessibility tree (tabindex, aria-hidden), it is not made inert: the
  // world keeps its own pointer state for a camera drag (timesSquare3d.js), and a sheet that opens by itself in the
  // middle of one must not cut that pointer off without a pointerup. Movement is locked by lockInput either way.
  const viewEl = document.getElementById('view');
  function backInert(on) {
    on = !!on || !!ext; // a dialog from outside (layer) keeps the HUD inert after the last sheet under it closes
    root.inert = on;
    if (!viewEl) return;
    viewEl.tabIndex = on ? -1 : 0;
    if (on) viewEl.setAttribute('aria-hidden', 'true');
    else viewEl.removeAttribute('aria-hidden');
  }
  // A dialog from outside ui.js over the whole plaza (gift.js's frame: ui.layer(el, close), ui.layer(null) when it has
  // closed). While it is up the HUD, the sheets and the notices under it are inert and focus that walks out of it comes
  // back; Escape (the keydown listener at the end) and the back button close it first and alone, and the plaza's keys do
  // nothing. It is one level of the history, like a sheet. Its own Tab order is its owner's.
  let ext = null;
  function layer(el, close) {
    ext = el && typeof close === 'function' ? { el, close } : null;
    toasts.inert = !!ext;
    hooks.lockInput(!!ext, 'layer'); // its own owner: closing it leaves the lock to a sheet or the proof bar still up
    showTop();
    backInert(sheets.length > 0);
    syncBack();
  }
  function closeLayer() {
    const x = ext;
    if (!x) return false;
    try { x.close(); } finally { if (ext === x) layer(null); }
    return true;
  }
  document.addEventListener('focusin', (e) => {
    if (!ext || ext.el.contains(e.target)) return;
    try { (ext.el.querySelector('button') || ext.el).focus({ preventScroll: true }); } catch { /* focus stays where it went */ }
  });
  const TABBABLE = 'button, a[href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';
  function trapTab(e, box) {
    if (e.key !== 'Tab') return;
    const list = [...box.querySelectorAll(TABBABLE)].filter((n) => !n.disabled && n.getClientRects().length && !n.closest('[inert], [hidden]'));
    if (!list.length) { e.preventDefault(); box.focus({ preventScroll: true }); return; }
    const first = list[0], last = list[list.length - 1], at = document.activeElement;
    if (e.shiftKey && (at === first || at === box)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  }
  function afterSheets(gone) {
    showTop();
    hooks.lockInput(sheets.length > 0, 'sheet');
    document.body.classList.toggle('has-sheet', sheets.length > 0);
    backInert(sheets.length > 0);
    renderPrompt();
    syncBack();
    // Focus goes back to what opened the sheet that just closed (a button in the parent sheet, or the HUD).
    const back = gone?.opener;
    if (back && back.isConnected && typeof back.focus === 'function') { try { back.focus({ preventScroll: true }); } catch { /* focus stays where the browser put it */ } }
    if (!sheet && (pushQueued || awayWant)) setTimeout(pumpQueued, 0);
  }
  function backSheet() {
    if (!sheet) return false;
    afterSheets(dropTop(false));
    return true;
  }
  function closeSheet() {
    if (!sheet) return;
    const first = sheets[0];
    closingAll = true;
    try { while (sheets.length) dropTop(false); } finally { closingAll = false; }
    afterSheets(first);
  }
  // The parent of the top sheet, when it is of that kind: "전광판으로 돌아가기" in a child goes back to the live parent.
  function backTo(kind) {
    if (sheets.length < 2 || sheets[sheets.length - 2].kind !== kind) return false;
    return backSheet();
  }
  // A backdrop tap closes a sheet, except one with typing in it: that one asks once, inside the sheet.
  function backdropTap(s) {
    if (s !== sheet) return;
    const values = [...s.box.querySelectorAll('input, textarea')].filter((f) => !f.readOnly && !f.disabled && !/^(checkbox|radio|range|color|file|button|submit|hidden)$/.test(f.type)).map((f) => f.value);
    if (!draftAtRisk(s.typed, values)) { backSheet(); return; }
    if (s.keep?.isConnected) return;
    s.keep = h('div', { class: 'sheet-keep', role: 'alert' },
      h('span', { text: '작성 중인 내용이 있어요. 닫을까요?' }),
      h('button', { class: 'btn ghost', type: 'button', text: '계속 쓰기', onclick: () => s.keep.remove() }),
      h('button', { class: 'btn', type: 'button', text: '닫기', onclick: () => { if (s === sheet) backSheet(); } }));
    s.box.append(s.keep);
  }
  // title: the plain text, or [iconName, text] for a title with a line icon in front.
  // opts.kind: what decides "the same sheet again" (default: the title).
  function openSheet(titleIn, badge, build, narrow, variant, opts) {
    const [titleIcon, title] = Array.isArray(titleIn) ? titleIn : ['', titleIn];
    if (quietBlock && (title === TODO_TEXT.title || title === '계정 연결' || String(title || '').includes('알림'))) return;
    // The proof bar and a sheet are never up together: opening a sheet leaves the bar first (input and history are settled there).
    if (!proof.hidden) leaveProof({ quiet: true });
    if (dance) endDance('sheet'); // a sheet ends 같이 춤추기
    const kind = String(opts?.kind || title || '');
    const opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    const plan = sheetPlan(sheets.map((s) => s.kind), kind);
    for (let i = 0; i < plan.pop; i++) dropTop(false);
    const old = plan.replace ? dropTop(true) : null;
    const content = h('div', { class: 'content' });
    const x = h('button', { class: 'x', type: 'button', 'aria-label': '닫기', onclick: () => backSheet() }, icon('close'));
    const box = h('div', { class: `glass sheet${narrow ? ' narrow' : ''}${variant ? ' ' + variant : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: '-1' },
      h('header', null, h('h2', null, ...withIcon(titleIcon, title), badge ? h('span', { class: 'badge', text: badge }) : null), x), content);
    const el = h('div', { class: 'modal' }, box);
    document.body.append(el);
    // A re-rendered sheet keeps the opener of the one it replaced; a child remembers the control in its parent.
    const me = { el, box, cleanup: null, title, kind, typed: false, keep: null, opener: old ? old.opener : opener, downOnBack: false };
    tapGuard.opened();
    // The backdrop closes the sheet only for a press that began on it (overlay.js backdropClose), never the end of the tap that opened it.
    el.addEventListener('pointerdown', (e) => { me.downOnBack = e.target === el; });
    el.addEventListener('click', (e) => { const on = backdropClose({ downOnBack: me.downOnBack, target: e.target, backdrop: el }); me.downOnBack = false; if (on) backdropTap(me); });
    el.addEventListener('keydown', (e) => trapTab(e, box));
    box.addEventListener('input', (e) => { if (e.isTrusted) me.typed = true; });
    sheets.push(me);
    sheet = me;
    showTop();
    hooks.lockInput(true, 'sheet');
    document.body.classList.add('has-sheet');
    backInert(true);
    renderPrompt();
    const rawAppend = content.append.bind(content);
    content.append = (...nodes) => rawAppend(...nodes.filter((n) => n != null && n !== false));
    me.cleanup = build(content) || null;
    syncBack();
    // Focus moves into the dialog (the box itself, so a phone does not raise its keyboard), unless the sheet focused a field of its own.
    if (sheet === me && !box.contains(document.activeElement)) { try { box.focus({ preventScroll: true }); } catch { /* not focusable here */ } }
    sfx.click();
  }
  // A sheet's footer (2026-11-29, the owner: "각 팝업 별 입력하거나 볼 때 스크롤이나 버튼 위치가 불편한 부분이 많아… 모바일 위주로,
  // 가로 세로 모두"): the sheet's main button row (저장하기, 보내기, 로그인, 바로 가기, 짓기, 공유하기) is the last child of the
  // sheet box, sticky at its bottom (index.html .sheet-foot), so it is on the first screen upright, on its side and with the
  // keyboard up, and the fields scroll under it. host is the sheet's content; a re-render replaces the old footer.
  function sheetFoot(host, ...kids) {
    const foot = h('div', { class: 'sheet-foot' }, ...kids.filter(Boolean));
    const box = host?.closest?.('.sheet');
    if (!box || host.parentElement !== box) { host?.append?.(foot); return foot; } // not a sheet's content: the row just follows
    for (const old of box.querySelectorAll('.sheet-foot')) if (old.parentElement === box) old.remove();
    host.after(foot);
    return foot;
  }
  // ---- history (overlay.js createBackKeeper): one entry per open level, one guard entry under them once the plaza is entered.
  // The proof bar is a level from the moment it is asked for: while it waits for the celebration (proofWait) it keeps the
  // entry of the sheet that just closed, so nothing is pushed five seconds later without a tap.
  const backKeeper = createBackKeeper({ hist: history });
  // Entries are pushed only after a real gesture (overlay.js rule 2). pointerup and keydown come before the click they cause.
  addEventListener('pointerup', () => backKeeper.touch(), true);
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') backKeeper.touch(); }, true);
  const proofLevel = () => (!proof.hidden || (proofWait && !proofWait.skip) ? 1 : 0);
  function syncBack() { backKeeper.want(sheets.length + proofLevel() + (ext ? 1 : 0)); }
  // Back during the celebration: the bar will not come up, only its notice.
  function skipProofWait() {
    if (!proofWait || proofWait.skip) return false;
    proofWait.skip = true;
    return true;
  }
  addEventListener('popstate', () => {
    const act = backKeeper.pop();
    if (act.back) {
      for (let i = 0; i < act.back; i++) { if (!(closeLayer() || (sheet ? backSheet() : (leaveProof() || skipProofWait())))) break; }
      syncBack();
    } else if (act.exit) note('한 번 더 누르면 나가요', '', null, { ms: 2000 });
  });
  // Entering the plaza arms the guard after this click has finished (arrive() cleans the address bar first).
  const rawEnter = hooks.enter;
  if (typeof rawEnter === 'function') hooks.enter = (...args) => { const r = rawEnter(...args); setTimeout(() => backKeeper.arm(), 0); return r; };
  const SHARE_TEXT = '생일 축하·응원·소원을 가상 타임스퀘어 전광판에 걸어 보세요!';
  function countShot() {
    return new Promise((resolve) => {
      // The count is for posing: the overlay lets touches through (the stylesheet's pointer-events: none), input is not
      // locked, so the camera can be turned and emotes fire. body.posing tells the world a tap on a board is not a pick.
      document.body.classList.add('posing');
      const el = h('div', { class: 'countflash', text: '3' });
      document.body.append(el);
      let n = 3;
      const step = () => {
        if (n <= 0) {
          el.textContent = '';
          el.classList.add('flash');
          sfx.shutter();
          let blob = null;
          try { blob = hooks.capture?.() || null; } catch { blob = null; }
          setTimeout(() => { el.remove(); document.body.classList.remove('posing'); resolve(blob); }, 120);
          return;
        }
        el.textContent = String(n);
        sfx.tick();
        n -= 1;
        setTimeout(step, 700);
      };
      step();
    });
  }
  let shotBusy = false;
  // ctx.slot: the board just claimed (proof bar). Otherwise the board the camera is on, if it is mine. The server keeps the
  // context only for that board's holder; the shared link is always the preview page (`page`), never the raw JPEG.
  async function openShot(ctx = {}) {
    if (shotBusy) return;
    shotBusy = true;
    try {
    const focused = String(hooks.focusedSlot?.() || '');
    const own = focused && boardById(focused)?.holder_id && boardById(focused).holder_id === hooks.actorId?.() ? focused : '';
    const slot = String(ctx.slot || '') || own;
    const blob = await countShot();
    if (!blob) { note('지금 화면을 담지 못했어요', 'err'); return; }
    const url = URL.createObjectURL(blob);
    const file = new File([blob], 'wishboard.jpg', { type: 'image/jpeg' });
    let page = '';
    // A hanging upload gives up after 15 s and lands in the failure branch below.
    const published = Promise.race([
      Promise.resolve(hooks.publishShot?.(blob, slot ? { slot } : undefined)),
      new Promise((r) => setTimeout(() => r(null), 15000)),
    ])
      .then((r) => { page = typeof r?.page === 'string' && /^https?:\/\//.test(r.page) ? r.page : ''; return page; })
      .catch(() => '');
    openSheet(['camera', '사진 찍어 공유'], null, (host) => { // named as the tool that opens it
      const save = h('button', { class: 'btn ghost', type: 'button', text: '이미지 저장', onclick: () => {
        const a = document.createElement('a');
        a.href = url;
        a.download = 'wishboard.jpg';
        a.click();
        askShot();
      } });
      const status = h('p', { class: 'note', text: '공유 링크를 만드는 중…' });
      const copyBox = h('div', { class: 'manual-copy', hidden: true });
      const copy = h('button', { class: 'btn ghost', type: 'button', text: '공유 링크 복사', disabled: true, onclick: async () => {
        if (!page || shareBusy) return;
        const how = await sendLink({ kind: 'shot', text: SHARE_TEXT, url: page, into: copyBox });
        if (how === 'copied') { note('공유 링크를 복사했어요', 'ok', null, { key: 'copied' }); askShot(); }
      } });
      const share = h('button', { class: 'btn gold', type: 'button', text: '공유하기', disabled: true, onclick: async () => {
        if (!page || shareBusy) return;
        const payload = { title: 'Wish Board : 모두의 전광판', text: SHARE_TEXT, url: invited(page, hooks.inviteCode?.()) };
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          shareBusy = true;
          try {
            await navigator.share({ ...payload, files: [file] });
            trackEvent('share_link', { kind: 'shot', how: 'native' });
            askShot();
            return;
          } catch (err) { if (err?.name === 'AbortError') return; }
          finally { shareBusy = false; }
        }
        const how = await sendLink({ kind: 'shot', native: true, title: payload.title, text: SHARE_TEXT, url: page, into: copyBox });
        if (how === 'copied') note('공유 링크를 복사했어요', 'ok', null, { key: 'copied' });
        if (how === 'shared' || how === 'copied') askShot();
      } });
      const kakao = kakaoButton(async () => {
        if (!page || shareBusy) return;
        const words = { kind: 'shot', title: 'Wish Board : 모두의 전광판', text: SHARE_TEXT, url: page };
        const how = (await sendKakao(words)) || (await sendLink({ ...words, native: true, into: copyBox }));
        if (how === 'busy') return;
        if (how === 'copied') note('공유 링크를 복사했어요', 'ok', null, { key: 'copied' });
        if (how === 'kakao' || how === 'shared' || how === 'copied') askShot();
      }, { disabled: true });
      const row = h('div', { class: 'shot-row' }, save, copy, share, kakao);
      // The photo is capped (index.html .shot-preview) and the buttons are the sheet's footer: upright the photo filled the
      // sheet and 저장 · 공유 were under it, out of sight (2026-11-29 audit 상3).
      host.append(h('img', { class: 'shot-preview', src: url, alt: '타임스퀘어 스냅샷' }));
      sheetFoot(host, status, row, copyBox);
      published.then((link) => {
        if (!status.isConnected) return;
        if (link) {
          status.textContent = '';
          status.hidden = true;
          copy.disabled = false;
          share.disabled = false;
          kakao.disabled = false;
          return;
        }
        // No link: say so and keep only the save button, so nothing dead or raw gets copied.
        status.textContent = '공유 링크를 만들지 못했어요. 이미지를 저장해서 보내 주세요.';
        status.classList.add('err');
        copy.remove();
        share.remove();
        kakao.remove();
      });
      return () => URL.revokeObjectURL(url);
    }, true);
    } finally { shotBusy = false; }
  }
  // Every link the player hands out goes here: share sheet (when native) → clipboard → the link in a box to copy by hand.
  // Returns shareWish's answer: 'shared' | 'copied' | 'manual' | 'cancel', or 'busy' while another share is still open
  // (a second tap during an open share sheet must not fall through to the clipboard or pay twice).
  let shareBusy = false;
  // invite: false keeps my invite code off the link (shares of someone else's board or wish, which pay nothing).
  async function sendLink({ kind, text = '', url = '', title = 'Wish Board : 모두의 전광판', native = false, into = null, invite = true }) {
    if (shareBusy) return 'busy';
    shareBusy = true;
    if (invite) url = invited(url, hooks.inviteCode?.()); // every link of my own is also my invite
    let how;
    try { how = await shareWish({ nav: native ? navigator : null, clip: writeClip, data: { title, text, url } }); }
    finally { shareBusy = false; }
    if (how === 'cancel') return how;
    trackEvent('share_link', { kind, how: how === 'shared' ? 'native' : how === 'copied' ? 'copy' : 'manual' });
    if (how === 'manual') showManual(url || text, into);
    return how;
  }
  // 카카오톡으로 보내기: the button exists only when GET /rt/config carries a Kakao key. 'kakao' when the SDK took the share, '' on any failure
  // (the caller then uses sendLink, so a blocked SDK looks like an ordinary link share).
  async function sendKakao({ kind, title, text, url }) {
    if (shareBusy) return 'busy';
    shareBusy = true;
    let ok = false;
    try { ok = await kakaoSend(await kakaoKey(), kakaoFeed({ title, text, url: invited(url, hooks.inviteCode?.()), origin: location.origin })); } catch { ok = false; } // the cached code only: no wait here
    finally { shareBusy = false; }
    if (ok) trackEvent('share_link', { kind, how: 'kakao' });
    return ok ? 'kakao' : '';
  }
  // 공유 of someone else's board or wish (plaza-account.js otherShare): the share sheet, then the clipboard, then the copy box. No bonus, no
  // invite code, no reward call of any kind; share_link records it with kind board_other | wish_other.
  async function shareOther(o, into = null) {
    if (!o) return '';
    const how = await sendLink({ kind: o.kind, native: true, title: o.title, text: o.text, url: o.url, into, invite: false });
    if (how === 'copied') note('링크를 복사했어요', 'ok', null, { key: 'copied' });
    return how;
  }
  const kakaoKey = () => Promise.resolve(hooks.kakaoKey?.() || '').catch(() => ''); // the key net.js kept from /rt/config: no request of its own
  function kakaoButton(onTap, { disabled = false } = {}) {
    const b = h('button', { class: 'btn ghost kakao', type: 'button', text: '카카오톡으로 보내기', hidden: true, disabled, onclick: () => onTap(b) });
    kakaoKey().then((k) => { if (k) { b.hidden = false; loadKakao(k).catch(() => {}); } }).catch(() => {});
    return b;
  }
  // The manual-copy fallback: a read-only, selected input. Inside `into` when given (and still on screen), else a small sheet.
  function manualCopy(value) {
    const out = h('input', { class: 'input', readOnly: true, value: String(value || ''), 'aria-label': '복사할 링크' });
    const pick = () => { try { out.focus(); out.select(); out.setSelectionRange(0, out.value.length); } catch { /* the box still shows the link */ } };
    out.addEventListener('focus', () => { try { out.select(); out.setSelectionRange(0, out.value.length); } catch { /* nothing */ } });
    return { nodes: [out, h('p', { class: 'note', text: '길게 눌러 복사하세요' })], pick };
  }
  function showManual(value, into) {
    const m = manualCopy(value);
    if (into?.isConnected) {
      into.replaceChildren(...m.nodes);
      into.hidden = false;
      m.pick();
      return;
    }
    openSheet('링크 복사', null, (host) => {
      host.append(h('div', { class: 'manual-copy' }, ...m.nodes));
      setTimeout(m.pick, 30);
    }, true);
  }
  const boardById = (id) => world.billboards.find(b => b.slot_id === id) || null;
  function boardActive(b) {
    if (!b?.holder_id) return false;
    const until = b.lit_until || b.expires_at;
    const exp = until ? new Date(until).getTime() : 0;
    return exp > Date.now();
  }
  function myBoards() {
    const me = hooks.actorId?.();
    if (!me) return [];
    return world.billboards.filter((b) => b.holder_id === me);
  }
  // The goal is decided only once what it reads is in (overlay.js goalKnown): the boards, the account's "free slot used"
  // flag and the settled free-slot list (main.js starterListKnown). Before that there is no goal line at all: it used to
  // say one goal on one load and another on the next for the same guest. After GOAL_WAIT_MS it decides with what it has.
  let plazaAt = 0;
  const goalReady = () => goalKnown({ boards: plazaReady, used: hooks.starterUsed?.(), list: hooks.starterListKnown?.() !== false, waited: plazaAt ? performance.now() - plazaAt : 0 });
  function nextGoal() {
    const have = wallet.confirmed + wallet.pending;
    const held = myBoards();
    const liveHeld = held.filter(boardActive);
    if (!liveHeld.length && held.length) return { text: '다음 목표: 불 꺼진 칸을 다시 켜세요', slot: held[0].slot_id, relight: true };
    // The prime screens (main tower, corners) are never bought: past the first board the goal is the team's, not a bigger screen.
    if (liveHeld.length) return { text: '다음 목표: 응원 팀과 함께 명당에 이름 걸기', team: true, slot: '', free: false, name: '응원 팀', left: 0 };
    if (!goalReady()) return { text: '', undecided: true, slot: '', free: false, name: '', left: 0 };
    let slot = 'PLOT_1';
    let price = floorOf('PLOT_1');
    let name = '건물 앞 전광판';
    if (firstOpenStarter()) { slot = firstOpenStarter(); price = 0; name = '무료 거리 칸'; }
    const left = Math.max(0, price - have);
    return { text: left ? `다음 목표: ${name}까지 ${money(left)}포인트` : `다음 목표: ${name}에 이름을 올리세요`, slot, free: price === 0, name, left };
  }
  function protectGo(e) {
    e.stopPropagation();
    const held = myBoards();
    const live = held.filter(boardActive);
    let slot = held[0]?.slot_id || '';
    if (live.length) {
      let best = null;
      let bestLeft = 0;
      for (const b of live) {
        const left = lightLeft(b);
        if (!best || left < bestLeft) { best = b; bestLeft = left; }
      }
      slot = (best || live[0]).slot_id;
    }
    if (slot) openBillboard(slot);
  }
  function nextGoalGo() {
    const g = nextGoal();
    if (g.undecided) return; // not decided yet: the line is not on screen
    if (g.team) { openTribeSheet(); return; }
    if (g.relight || !g.free) { openBillboard(g.slot); return; }
    openClaimStep(1, claimWizard(g.slot), 'goal');
  }
  function kstWeek() {
    const d = new Date(Date.now() + 9 * 36e5);
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const dn = (t.getUTCDay() + 6) % 7;
    t.setUTCDate(t.getUTCDate() - dn + 3);
    const y = t.getUTCFullYear();
    const f = new Date(Date.UTC(y, 0, 4));
    const w = 1 + Math.round(((t - f) / 864e5 - 3 + ((f.getUTCDay() + 6) % 7)) / 7);
    return `${y}-W${String(w).padStart(2, '0')}`;
  }
  let dayState = null;
  function loadDay() {
    const day = kstDay();
    const week = kstWeek();
    const prev = recall('kts_daily', {}) || {};
    const fresh = prev.day !== day;
    dayState = {
      day, week,
      earn: fresh ? 0 : (prev.earn || 0), // 응원 포인트 from cheering and watching today (balance.js countsAsActivity)
      cheer: fresh ? 0 : (prev.cheer || 0),
      wish: fresh ? 0 : (prev.wish || 0),
      heart: fresh ? 0 : (prev.heart || 0),
      watch: fresh ? 0 : (prev.watch || 0), // 대신 rows (todo.js): 관람 pays while 전광판 3곳 응원 waits, links sent while 소원에 하트 1개 waits
      send: fresh ? 0 : (prev.send || 0),
      paid: fresh ? {} : (prev.paid || {}),
      by: fresh ? {} : (prev.by && typeof prev.by === 'object' ? prev.by : {}), // which row filled the cheer / heart mission slot (todo.js slotBy)
      qPaid: fresh ? {} : (prev.qPaid || {}),
      got: fresh ? {} : (prev.got && typeof prev.got === 'object' ? prev.got : {}), // the points today's 오늘 할 일 pays brought here (todoPaid)
      streak: prev.streak || 0,
      last: prev.last || '',
      ...backFields(prev, day), // back: days since the last attended day on a later day; backSent: return_visit already went out today
      score: prev.week === week ? (prev.score || 0) : 0,
      play: prev.week === week ? (Number.isFinite(Number(prev.play)) ? Number(prev.play) : (Number(prev.earn) || 0)) : 0,
      ...todoKeep(prev, day), // 오늘 할 일: the week's stamps (14 days), the day the whole list was done and its card shown, the gift suggestion
    };
    return dayState;
  }
  const today = () => (dayState && dayState.day === kstDay() ? dayState : loadDay());
  function saveDay(d) { dayState = d; store('kts_daily', d); }
  function missionBump(key, n = 1) {
    const d = today();
    d[key] = (d[key] || 0) + n;
    if (key === 'earn') d.play = (Number(d.play) || 0) + n;
    saveDay(d);
  }
  function attend() {
    const d = today();
    const gap = returnGap(d, recall('kts_daily', {}), d.day); // read before saveDay below: another tab may already have sent today's return_visit
    if (d.last !== d.day) {
      const prev = kstDay(Date.now() - 864e5);
      d.streak = d.last === prev ? (d.streak || 0) + 1 : 1;
      d.last = d.day;
      saveDay(d);
    }
    if (d.stamps?.[d.day] !== 2 && d.stamps?.[d.day] !== 1) { d.stamps = markStamp(d.stamps, d.day, 1); saveDay(d); } // the pale stamp: here today
    paintTodayChip(d.streak);
    store(VISITS_KEY, bumpVisits(recall(VISITS_KEY, null), d.day)); // days visited, for the home-screen card (install.js)
    wkNoteDay(d.streak); // and the week's record for the Monday card (recap.js)
    a2hs.enteredAt = Date.now();
    if (d.back > 0 && !d.backSent) { d.backSent = 1; saveDay(d); if (gap) trackEvent('return_visit', { gap }); } // once per KST day across tabs, only for a browser that attended on an earlier day
  }
  // Attendance and finished missions pay over the room socket. A reward is marked paid only once its send went out,
  // so one that came due before the room was joined stays due and goes out later. One payout per call, 3 s apart.
  // The missions are participation, never play (docs/non-game-plan-2026-11-22.md 4-5): a cheer on a lit board (d.cheer, counted by
  // questBump), today's wish posted (main.js postWish) and a heart given to someone's wish (main.js heartWish). BALANCE.missionReward each.
  // A slot is filled by its own row or, while that row waits (콜드스타트), by its 대신 row (todo.js slotBy: watch for cheer, send for heart),
  // never by both: the slot is paid once, and kts_daily.by keeps which row it was.
  const MISSION_SLOTS = ['cheer', 'wish', 'heart'];
  const slotRow = (k, d) => (k === 'wish' ? ((d.wish || 0) >= 1 ? 'wish' : '') : slotBy(k, { cheer: d.cheer, watch: d.watch, heart: (d.heart || 0) >= 1, send: d.send }));
  let dueAt = 0, attendTries = 0, missionWait = '', missionRow = '', missionTries = 0;
  function payDue() {
    if (!entered || performance.now() < dueAt) return;
    const d = today();
    const paid = d.paid || (d.paid = {});
    if (missionWait) {
      if (missionTries >= 3) {
        paid[missionWait] = 1;
        d.by = { ...(d.by || {}), [missionWait]: missionRow || missionWait };
        missionWait = '';
        saveDay(d);
        note('이 포인트는 오늘 이미 받았거나, 지금 광장에 연결되지 않았어요', 'err');
      } else missionWait = '';
      dueAt = performance.now() + 3000;
      return;
    }
    if (d.last === d.day && !paid.attend && attendTries < 3) {
      const coins = BALANCE.attend[Math.min((d.streak || 1) - 1, BALANCE.attend.length - 1)];
      if (!hooks.bonus?.('attend', coins)) return;
      attendTries += 1;
      dueAt = performance.now() + 8000;
      return;
    }
    const key = MISSION_SLOTS.find((k) => !paid[k] && slotRow(k, d));
    if (!key || !hooks.bonus?.('mission', BALANCE.missionReward)) return;
    missionWait = key;
    missionRow = slotRow(key, d);
    missionTries += 1;
    dueAt = performance.now() + 8000;
  }
  function markDaily(amount) {
    const d = today();
    const key = missionWait, row = missionRow || key;
    missionWait = '';
    missionRow = '';
    missionTries = 0;
    if (!key) return;
    d.paid = d.paid || {};
    d.paid[key] = 1;
    d.by = { ...(d.by || {}), [key]: row };
    d.score = (d.score || 0) + BALANCE.season.mission;
    saveDay(d);
    // No notice of its own: the row that earned it says '✓ … · +15 포인트' with this amount (renderTodo waits for it, todoPaid).
    todoPaid(row, amount);
  }
  function askShot() {
    queuePushOffer();
    const d = today();
    if (d.paid?.shot) return;
    hooks.bonus?.('shot', BALANCE.shareShot);
  }
  function noteShot() {
    const d = today();
    d.paid = d.paid || {};
    d.paid.shot = 1;
    saveDay(d);
  }
  function noteServerAttend(streak, last) {
    const d = today();
    const n = Math.floor(Number(streak));
    const day = String(last || '').slice(0, 10);
    if (!Number.isInteger(n) || n < 1 || day !== d.day) return;
    d.streak = n;
    d.last = d.day;
    d.paid = d.paid || {};
    d.paid.attend = 1;
    saveDay(d);
    paintTodayChip(n);
    renderTodo();
  }
  function noteAttend(streak) {
    const d = today();
    const n = Math.floor(Number(streak));
    if (!Number.isInteger(n) || n < 1) return;
    d.streak = n;
    d.last = d.day;
    d.paid = d.paid || {};
    d.paid.attend = 1;
    saveDay(d);
    paintTodayChip(n);
    renderTodo();
  }
  const RINGS = [{ x: 16, z: 52 }, { x: 16, z: 90 }];
  // A row's tap (the card, the sheet, a 오늘 할 일 notice): the wish sheet for the wish and heart rows, the 응원 팀 sheet for the team row,
  // the week's stamps for attendance, and for a cheer the nearest lit board of someone else or gift board on a screen that I did not make,
  // walked to by itself (자동으로 가기). With neither there is no waypoint, only TODO_TEXT.cheerNone: an empty slot or my own board takes no
  // cheer (worker.js Room.cheer 'dark').
  function guideQuest(key) {
    if (key === 'wish' || key === 'heart' || key === 'send') { openWish({ from: 'todo' }); return; } // send: the sheet's 친구에게 하트 부탁하기 (shareMine)
    if (key === 'watch') { if (!root.classList.contains('lounging')) hooks.toggleLounge?.(); return; } // 관람 starts where I stand; moving ends it
    if (key === 'team') { openTribeSheet(); return; }
    if (key === 'attend') { openToday({ at: 'week' }); return; }
    if (key !== 'cheer') return;
    const rows = cheerBoards({ fresh: true }); // a board already counted today moves the row no further
    if (!rows.length) { note(cheerBoards().length ? TODO_TEXT.cheerSeen : TODO_TEXT.cheerNone, '', null, { key: 'cheer-none' }); return; }
    const at = hooks.minimap?.()?.me;
    let best = null, dist = Infinity;
    for (const b of rows) {
      const card = hooks.slotCard?.(b.slot);
      if (!Number.isFinite(card?.x) || !Number.isFinite(card?.z)) continue;
      const d = at ? (card.x - at.x) ** 2 + (card.z - at.z) ** 2 : 0;
      if (d < dist) { dist = d; best = { x: card.x, z: card.z, name: b.gift ? '선물 전광판' : '전광판', slot: b.slot, gift: b.gift || '' }; }
    }
    if (!best) { note('길안내할 전광판이 없어요', 'err'); return; }
    // 2026-12-05 (the owner): the walk ends where the board is seen whole (hooks.slotView, 15 m out), not under it; there the camera looks at
    // it and the 응원하기 bar comes up (cheerArrive).
    const stand = hooks.slotView?.(best.slot) || hooks.slotFront?.(best.slot) || { x: best.x, z: best.z };
    cheerTrip = { slot: best.slot, gift: best.gift };
    hooks.setWaypoint?.({ x: stand.x, z: stand.z, name: best.name, slot: best.slot, auto: true });
    note(`${best.name} 길안내를 시작해요. 도착하면 아래에 응원하기 버튼이 나와요 · 응원 포인트 +${PAY.cheer.base}`, 'ok');
  }
  // The board bar. 2026-12-05 for the cheer guide (the owner: "도착만 하고 아무것도 안 나오니까 뭘 해야 하지?"); 2026-12-06 for every board
  // ("1단계 추천대로", docs/gemini-gpt-ui-review-2026-12-05.md A-상 1: "전광판을 직접 클릭해서 응원하기 누르는 건 불편"). Standing in front of
  // a board (the proximity prompt, renderPrompt) or arriving with the cheer guide (cheerArrive), one card at the foot of the screen says
  // whose board it is, with that board's own action as one filled button:
  //   someone's lit board or a gift board: 응원하기 (hooks.cheer / hooks.cheerGift, the board card's own cheer), then 다음 전광판으로 while
  //     전광판 3곳 응원 has another board to go to;
  //   an empty or dark board: 여기 걸기 (openBillboard, as the far card's 걸기); mine: 수정 (openAd).
  // 자세히 opens the board's sheet (what a tap on the board does; E on a keyboard, whose key cap it carries). For a board it takes the place
  // of the touch tag and the round button, and of the E prompt. 닫기 keeps it away from that board until I stand at another one. The
  // guide's bar stays until I am 40 m away; the proximity bar goes when I leave the board. Not for a prime screen or a soon board (their
  // prompt is unchanged).
  let cheerTrip = null, barEl = null, barSlot = '', barTrip = false, barTick = 0, barShut = '';
  function hideBoardBar(shut = false) {
    clearInterval(barTick);
    if (shut && barSlot) barShut = barSlot;
    const el = barEl;
    barEl = null; barSlot = ''; barTrip = false;
    if (!el) return;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  }
  const hideCheerBar = () => hideBoardBar(true);
  function cheerArrive(slot) {
    const trip = cheerTrip;
    if (!trip || trip.slot !== slot) return;
    cheerTrip = null;
    barShut = '';
    showBoardBar(slot, trip);
  }
  const barFits = (slot) => !!slot && slotOpen(world.billboards, slot) && !isPrimeSlot(slot);
  // The proximity side (renderPrompt): the board in front of me, or '' when there is none (or the prompt is not shown).
  function nearBoardBar(slot) {
    if (!slot) { barShut = ''; if (barEl && !barTrip) hideBoardBar(); return; }
    if (slot === barShut || (barEl && barSlot === slot)) return;
    showBoardBar(slot, null);
  }
  function showBoardBar(slot, trip) {
    hideFar();
    hideBoardBar();
    const me = hooks.actorId?.() || '';
    const row = (world.billboards || []).find((b) => b.slot_id === slot);
    const lit = boardActive(row);
    const gift = trip?.gift ? hooks.giftOn?.(slot) || { id: trip.gift } : lit ? null : hooks.giftOn?.(slot) || null;
    const state = gift ? 'gift' : lit ? (me && row.holder_id === me ? 'mine' : 'other') : 'free';
    const who = gift ? (gift.to ? giftWho(gift) : '선물 전광판') : state === 'mine' ? '내 전광판' : state === 'other' ? `${chars(row?.holder_name || '익명', 12)}님의 전광판` : '빈 전광판';
    const sub = `${slotName(slot)}${trip ? ' · 전광판 3곳 응원' : state === 'free' ? ' · 지금 걸 수 있어요' : ''}`;
    const go = h('button', { type: 'button', class: 'go' });
    const done = h('span', { class: 'cheered', hidden: true });
    if (state === 'other' || (state === 'gift' && !giftMine(gift.id))) {
      go.textContent = `응원하기 +${PAY.cheer.base}`;
      go.onclick = () => {
        if (go.dataset.next) { hideCheerBar(); guideQuest('cheer'); return; }
        if (gift) hooks.cheerGift?.(gift.id, slot, 1); else hooks.cheer?.(slot, 1);
        const key = gift ? 'g:' + gift.id : slot;
        const more = !today().qPaid?.cheer && cheerBoards({ fresh: true }).some((b) => (b.gift ? 'g:' + b.gift : b.slot) !== key);
        if (more) { go.dataset.next = '1'; go.textContent = '다음 전광판으로'; }
        else { go.hidden = true; done.textContent = '응원했어요'; done.hidden = false; setTimeout(hideCheerBar, 2500); }
      };
    } else if (state === 'mine') { go.textContent = '수정'; go.onclick = () => { hideBoardBar(true); openAd(slot); }; }
    else if (state === 'free') { go.textContent = '여기 걸기'; go.onclick = () => { hideBoardBar(true); openBillboard(slot); }; }
    else go.hidden = true; // a gift board made on this device takes no cheer of mine
    const more = h('button', { type: 'button', class: 'more', onclick: () => { hideBoardBar(true); openAd(slot); } }, ...(coarse ? [] : [h('span', { class: 'keycap', text: 'E' })]), '자세히');
    const el = h('div', { class: 'farcard cheerbar boardbar', role: 'status' },
      h('div', { class: 'where' }, h('b', { text: who }), h('span', { text: sub })),
      h('div', { class: 'far-acts' }, done, go, more, h('button', { type: 'button', class: 'shut', 'aria-label': '닫기', title: '닫기', text: '✕', onclick: () => hideBoardBar(true) })));
    toasts.prepend(el);
    barEl = el; barSlot = slot; barTrip = !!trip;
    requestAnimationFrame(() => el.classList.add('show'));
    if (trip) barTick = setInterval(() => {
      const me2 = hooks.minimap?.()?.me, c = hooks.slotCard?.(slot);
      if (me2 && Number.isFinite(c?.x) && Math.hypot(me2.x - c.x, me2.z - c.z) > 40) hideCheerBar();
    }, 1000);
  }
  // What a cheer counts on (worker.js Room.cheer, Room.cheerGift), as { slot, gift? }: lit boards held by someone else, and the gift boards
  // on a screen now (hooks.giftScreens: /rt/world's public list) that were not made on this device (kts_gmine) and that the room did not
  // refuse as mine or gone this visit (giftNoCheer). Empty slots and my own boards are not among them. cheerSignal: todo.js cheerOpen (null
  // until the plaza's boards are in).
  // fresh: only the boards not yet counted today for 전광판 3곳 응원 (kts_daily cb, questBump; worker.js cheerLand 'qb:').
  function cheerBoards({ fresh = false } = {}) {
    const me = hooks.actorId?.() || '';
    const out = (world.billboards || []).filter((b) => boardActive(b) && (!me || b.holder_id !== me)).map((b) => ({ slot: b.slot_id }));
    const mine = new Set((Array.isArray(recall('kts_gmine', [])) ? recall('kts_gmine', []) : []).map(String));
    for (const s of hooks.giftScreens?.() || []) if (s?.slot && s.id && !mine.has(String(s.id)) && !giftNoCheer.has(String(s.id))) out.push({ slot: String(s.slot), gift: String(s.id) });
    if (!fresh) return out;
    const seen = new Set(cheeredToday());
    return out.filter((b) => !seen.has(b.gift ? 'g:' + b.gift : b.slot));
  }
  const cheeredToday = (d = today()) => (Array.isArray(d.cb) ? d.cb.map(String) : []);
  const giftNoCheer = new Set(); // gift ids the room answered 'dark' this visit (my own board made on another device, or no longer up)
  // A gift board made on this device (kts_gmine, giftpage.js): no cheer of mine counts on it (worker.js Room.cheerGift 'dark').
  function giftMine(id) { const ids = recall('kts_gmine', []); return Array.isArray(ids) && ids.map(String).includes(String(id)); }
  function cheerSignal() { return plazaReady ? cheerBoards({ fresh: true }).length > 0 : null; }
  // todo.js heartOpen: a wish of someone else from today that I have not hearted yet, and a heart left (worker.js wHeart refuses my own
  // wish, another day's and a second heart). null while the wishes are not in.
  function heartSignal() {
    if (!wishView.known || wishView.busy || !Array.isArray(wishView.top)) return null;
    if (!(wishView.left > 0)) return false;
    const mine = wishView.mine?.id || '', given = new Set(wishView.given || []);
    return [...wishView.top, ...(wishView.recent || [])].some((w) => w && w.id && !w.mine && w.id !== mine && !w.hidden && !given.has(w.id) && (!w.day || w.day === wishView.day));
  }
  // A 대신 row's count goes up only while that row is on the list and not done (todo.js: its own row waits): 관람 or a link sent at any other
  // time is what it always was, with no mission in it.
  function swapBump(id) {
    const r = todoList(todoSignals()).find((x) => x.id === id);
    if (!r || r.done) return;
    missionBump(id);
    renderTodo();
  }

  // ---- 오늘 할 일 (todo.js holds the rules; docs/superpowers/specs/2026-11-24-today-todo-design.md) ---------------------------------
  // The list is built from what the plaza already knows: kts_daily (attendance, cheers, what was paid), the wish state, the team state
  // (main.js setTeamToday: null while /rt/team/me is asked, false when teams are not usable now). The pays are unchanged (payDue, QUEST,
  // BONUS); what is new is where the list shows (the card under the wallet, the phone's goal pill, this sheet), one keyed notice per row
  // finished, and once a day per device the whole-list moment (the local card on a street screen through hooks.todoCard).
  let teamToday = null, teamAsked = 0, todoSnapPrev = null, todoSnapDay = '', todoSawOpen = false, todoDoneHere = false, todoCardTry = -1e9, todoSheetPaint = null, todoPop = '';
  const TEAM_WAIT_MS = 10000; // no answer from /rt/team/me by then: the list goes on without the team row (N is 4)
  function teamSignal() {
    if (teamToday === null && teamAsked && performance.now() - teamAsked > TEAM_WAIT_MS) teamToday = false;
    return teamToday;
  }
  function todoSignals(d = today()) {
    const wishKnown = wishView.known && !wishView.busy;
    return {
      attendPts: BALANCE.attend[Math.min(Math.max(1, d.streak || 1) - 1, BALANCE.attend.length - 1)],
      cheer: d.cheer || 0,
      cheerDone: !!(d.qPaid || {}).cheer,
      cheerOpen: cheerSignal(),
      wish: (d.wish || 0) >= 1 || !!wishView.mine ? true : wishKnown ? false : null,
      heart: (d.heart || 0) >= 1 || wishView.given.length > 0 ? true : wishKnown ? false : null,
      heartOpen: heartSignal(),
      watch: d.watch || 0, send: d.send || 0, by: d.by || {},
      team: teamSignal(),
    };
  }
  const todoTomorrow = (d) => BALANCE.attend[Math.min(Math.max(0, d.streak || 0), BALANCE.attend.length - 1)];
  function paintTodayChip(n) {
    const k = Math.max(0, Math.floor(Number(n) || 0));
    if (!k) return;
    todayBtn.textContent = `출석 ${k}일`;
    todayBtn.dataset.row = `${TODO_TEXT.title} · 출석 ${k}일`;
  }
  // The card under the wallet (desktop and tablets; hidden on the compact phone HUD, where the goal pill carries it): the head line
  // (오늘 할 일, n / N, the bar), the rows with the next one marked, the week's stamps and the foot line. At low window heights the
  // stylesheet keeps the head and the next row only (index.html .todo-card).
  const todoEl = h('div', { class: 'glass todo-card', role: 'group', 'aria-label': TODO_TEXT.title });
  let todoSig = '';
  function stampCells(d) {
    return h('div', { class: 'todo-week', role: 'list', 'aria-label': TODO_TEXT.week },
      ...stampRow({ day: d.day, stamps: d.stamps, streak: d.streak, last: d.last }).map((c) => h('span', { class: 'stamp ' + c.state, role: 'listitem', 'aria-label': stampName(c), title: stampName(c) }, h('i', { 'aria-hidden': 'true', text: c.wd }))));
  }
  function todoRow(r, next, onTap, big) {
    const isNext = !!next && r.id === next.id;
    // A waiting row (todo.js wait: the cheer row with no lit board of someone else) is dimmed and says why on a line of its own.
    const wait = !!r.wait && !r.done;
    return h('button', { type: 'button', class: 'todo-row' + (r.done ? ' done' : '') + (wait ? ' wait' : '') + (r.swap ? ' swap' : '') + (isNext ? ' next' : '') + (r.done && todoPop === r.id ? ' pop' : '') + (big ? ' big' : ''), 'aria-label': `${r.swap ? TODO_TEXT.swap + ' · ' : ''}${r.label} · ${r.value}${r.done ? ' · 끝' : wait ? ` · ${r.why}` : isNext ? ' · 다음에 할 일' : ''}`, onclick: (e) => { e.stopPropagation(); onTap(r.id); } },
      h('span', { class: 'ck', 'aria-hidden': 'true' }, icon(r.done ? 'checkCircle' : 'todo')),
      // 대신 (a small tag inside the label: the grid keeps its four columns): it stands in for the waiting row above
      r.swap ? h('span', { class: 'lb' }, h('span', { class: 'swap', 'aria-hidden': 'true', text: TODO_TEXT.swap }), r.label) : h('span', { class: 'lb', text: r.label }),
      h('span', { class: 'vl tnum', text: r.value }),
      isNext ? h('span', { class: 'go', 'aria-hidden': 'true' }, icon('chevronRight')) : null,
      wait ? h('span', { class: 'why', 'aria-hidden': 'true', text: r.why }) : null);
  }
  function todoBar(p) {
    return h('span', { class: 'todo-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(p.N), 'aria-valuenow': String(p.n), 'aria-label': `${TODO_TEXT.title} ${p.n} / ${p.N}` }, h('i', { style: { width: `${Math.round(p.frac * 100)}%` } }));
  }
  function paintTodoCard(d, list, settled = true) {
    const p = todoProgress(list), next = todoNext(list);
    const foot = footLine({ all: p.all, streak: d.streak, tomorrow: todoTomorrow(d) });
    const sig = JSON.stringify([list.map((r) => [r.id, r.label, r.value, r.done, !!r.wait]), d.stamps, d.streak, foot, todoPop, settled]); // todoPop: a paint with the pop, once (renderTodo clears it)
    if (sig === todoSig) return false;
    todoSig = sig;
    const tap = (id) => { if (id === 'attend') openToday({ at: 'week' }); else guideQuest(id); };
    todoEl.classList.toggle('all', p.all);
    todoEl.replaceChildren(
      h('button', { type: 'button', class: 'todo-head', 'aria-label': `${TODO_TEXT.title} ${p.n} / ${p.N} · 열기`, onclick: (e) => { e.stopPropagation(); openToday(); } },
        h('b', { text: TODO_TEXT.title }), settled ? h('span', { class: 'n tnum', text: `${p.n} / ${p.N}` }) : null, settled ? todoBar(p) : null), // before every signal is in the count would jump
      h('div', { class: 'todo-rows' }, ...list.map((r) => todoRow(r, next, tap))),
      h('div', { class: 'todo-foot' }, h('small', { text: TODO_TEXT.week }), stampCells(d), h('p', { class: 'todo-line', text: foot })),
    );
    return true;
  }
  // What tapping a 오늘 할 일 notice does: the next row's action, or the sheet when nothing is left.
  const todoGo = (next) => () => { if (next) guideQuest(next.id); else openToday(); };
  // A finished row whose pay is on its way: its one notice waits for the pay (todoPaid) or TODO.payWaitMs, so it names only points
  // that arrived (the counters are this device's kts_daily: a second device, offline or a pay the Room refuses would promise points
  // that never come). questAt: when the third cheer's QUEST claim went out (questBump).
  let todoWait = null, todoQuestAt = -1e9;
  function todoQuestSent() { todoQuestAt = performance.now(); }
  // A pay of the list arrived (markDaily: BONUS mission for cheer / wish / heart, markQuest: QUEST cheer): what it brought is kept for the
  // day (kts_daily.got) and a row waiting for it says it.
  function todoPaid(id, amount) {
    const d = today();
    d.got = d.got && typeof d.got === 'object' ? d.got : {};
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    if (n) d.got[id] = (Number(d.got[id]) || 0) + n;
    saveDay(d);
    renderTodo();
  }
  // -> the points that arrived for a finished row (0: none came, none is coming), or null while its pay is still on its way.
  function rowPay(id, d) {
    const got = d.got && typeof d.got === 'object' ? d.got : {};
    if (id === 'cheer') return (d.qPaid || {}).cheer ? Number(got.cheer) || 0 : performance.now() - todoQuestAt < TODO.payWaitMs ? null : 0;
    if (id === 'wish' || id === 'heart') return (d.paid || {})[id] ? Number(got[id]) || 0 : (d[id] || 0) >= 1 ? null : 0; // counted here: payDue pays it or gives up
    if (id === 'watch' || id === 'send') { const slot = id === 'watch' ? 'cheer' : 'heart'; return (d.paid || {})[slot] ? Number(got[id]) || 0 : null; } // a 대신 row done: its slot's pay is on its way
    return 0; // the team row (no points); attendance has its own line (attendPaid)
  }
  // Every change of a signal comes here (and the 1 s HUD tick): the rows finished since the last look get their notice, the whole
  // list its moment once a day, the stamp its gold, and the card, the sheet and the pill their new state. In newcomer mode (#ui.newbie)
  // the notices and their sounds stay quiet (the newcomer card has its own steps); the stamps and the counters go on.
  function renderTodo() {
    const d = today();
    const s = todoSignals(d), list = todoList(s), settled = todoSettled(s), p = todoProgress(list);
    const snap = todoSnap(list);
    // A new day under an open page starts over: nothing from yesterday is announced.
    const fresh = todoSnapPrev && todoSnapDay === d.day ? todoDiff(todoSnapPrev, snap) : [];
    if (todoSnapDay !== d.day) { todoSawOpen = false; todoDoneHere = false; todoPop = ''; todoWait = null; }
    todoSnapPrev = snap;
    todoSnapDay = d.day;
    if (list.some((r) => r.known && !r.done)) todoSawOpen = true;
    const due = entered && allDue({ list, settled, day: d.day, allDay: d.allDay, sawOpen: todoSawOpen });
    for (const id of fresh) trackEvent('todo_done', { kind: id });
    if (fresh.length) todoPop = fresh[fresh.length - 1];
    const quiet = root.classList.contains('newbie');
    if (due) {
      d.allDay = d.day;
      d.stamps = markStamp(d.stamps, d.day, 2);
      saveDay(d);
      todoDoneHere = true;
      todoWait = null; // the whole list's line says it
      if (!quiet) { note(allNote(d.streak), 'ok', () => openToday(), { key: 'todo' }); sfx.todoAll(); }
      trackEvent('todo_all', { streak: Math.max(1, d.streak || 1) });
    } else if (fresh.length && entered) todoWait = { id: fresh[fresh.length - 1], until: performance.now() + TODO.payWaitMs };
    if (todoWait && !due) {
      const pts = rowPay(todoWait.id, d), row = list.find((r) => r.id === todoWait.id);
      if (!row?.done) todoWait = null;
      else if (pts !== null || performance.now() >= todoWait.until) {
        todoWait = null;
        const next = todoNext(list);
        if (!quiet) { note(itemNote(row, next, pts || 0), 'ok', todoGo(next), { key: 'todo' }); sfx.todo(); }
      }
    }
    if (settled && p.all && d.stamps?.[d.day] !== 2) { d.stamps = markStamp(d.stamps, d.day, 2); saveDay(d); } // done on another device too: gold, no moment
    if (paintTodoCard(d, list, settled)) todoSheetPaint?.(); // the open sheet is redrawn only when something on it changed
    todoPop = ''; // the pop is played by the paint that shows the row done, once (a later repaint does not replay it)
    pumpTodoCard(d);
    return list;
  }
  // The whole list's card on a street screen waits for the screen to be free (todo.js momentHold), the same day; one try every 2 s.
  function pumpTodoCard(d = today()) {
    if (d.allDay !== d.day || d.cardDay === d.day || !entered) return;
    const hold = momentHold({
      cer: document.body.classList.contains('gift-cer'), rec: document.body.classList.contains('gift-rec'), lounge: root.classList.contains('lounging'),
      driving, busy: sheets.length > 0 || !!ext, baking: !!baking, proof: !proof.hidden,
      focus: root.classList.contains('focusing'), walk: !!hooks.autoWalking?.(), intro: !!hooks.introOn?.(), cine: !!hooks.cineOn?.(),
    });
    if (hold || performance.now() - todoCardTry < 2000) return;
    todoCardTry = performance.now();
    if (!hooks.todoCard?.(cardText(hooks.nick(), d.streak))) return; // the city is not built yet: a later tick tries again
    d.cardDay = d.day;
    saveDay(d);
  }
  // Day attendance paid (main.js PAY attend): one keyed line in place of 출석 +N 포인트, with the amount that came. No todo_done: the
  // server knows the attendance already (it would be one more event POST and Durable Object call per visitor per day).
  function attendPaid(streak, got) {
    const list = renderTodo(), next = todoNext(list);
    if (!root.classList.contains('newbie')) note(attendNote(streak, got, next), 'ok', todoGo(next), { key: 'todo' });
  }
  // 응원 팀 (main.js): v = { has, done } from /rt/team/me or a write, false when teams cannot be used now, 'ask' when the ask went out.
  function setTeamToday(v) {
    if (v === 'ask') { if (teamToday === null && !teamAsked) teamAsked = performance.now(); return; }
    teamToday = v && typeof v === 'object' ? { has: !!v.has, done: !!(v.has && v.done) } : v === false ? false : teamToday;
    renderTodo();
    renderGoal();
  }
  // 이번 주 · 선물 전광판: the gift pages keep the ids made on this device (kts_gmine, giftpage.js); a new one since the plaza last looked
  // ticks this week. Read on load, when another document (the maker in its frame, a gift tab) writes it, and when the maker's layer closes.
  function checkGifts() {
    const d = today();
    const r = giftSeen(d.gs, recall('kts_gmine', []));
    const gw = r.fresh ? weekStart(d.day) : d.gw;
    if (JSON.stringify(d.gs) === JSON.stringify(r.seen) && gw === d.gw) return;
    d.gs = r.seen; d.gw = gw;
    saveDay(d);
    todoSheetPaint?.();
  }
  addEventListener('storage', (e) => { if (e.key === 'kts_gmine') checkGifts(); });
  let layerWas = false; // the 1 s tick reads kts_gmine again when a layer (the gift maker's frame) has just closed
  function openToday(opts = {}) {
    if (quietBlock) return;
    openSheet(['mission', TODO_TEXT.title], null, (host) => {
      const paint = () => {
        const d = today(), sg = todoSignals(d), list = todoList(sg), p = todoProgress(list), next = todoNext(list), settled = todoSettled(sg);
        const week = h('div', { class: 'todo-weekbox', tabindex: '-1' }, h('b', { text: TODO_TEXT.week }), stampCells(d));
        const tap = (id) => { if (id === 'attend') { week.scrollIntoView?.({ block: 'center' }); week.focus?.({ preventScroll: true }); return; } closeSheet(); guideQuest(id); };
        const giftOk = giftDone(d.gw, d.day);
        const goal = nextGoal();
        host.replaceChildren(
          h('p', { class: 'note todo-sub', text: TODO_TEXT.sub }),
          h('div', { class: 'todo-prog' }, settled ? h('span', { class: 'n tnum', text: `${p.n} / ${p.N}` }) : h('span', { class: 'n', text: '불러오는 중…' }), settled ? todoBar(p) : null),
          h('div', { class: 'todo-rows' }, ...list.map((r) => todoRow(r, next, tap, true))),
          h('button', { type: 'button', class: 'todo-row big extra' + (giftOk ? ' done' : ''), 'aria-label': `${TODO_TEXT.gift}${giftOk ? ' · 끝' : ''}`, onclick: () => { closeSheet(); hooks.openGiftMaker?.(); } },
            h('span', { class: 'ck', 'aria-hidden': 'true' }, icon(giftOk ? 'checkCircle' : 'gift')), h('span', { class: 'lb', text: TODO_TEXT.gift }), h('span', { class: 'go', 'aria-hidden': 'true' }, icon('chevronRight'))),
          week,
          h('p', { class: 'note todo-line', text: footLine({ all: p.all, streak: d.streak, tomorrow: todoTomorrow(d) }) }),
          ...(goal.text ? [h('button', { type: 'button', class: 'todo-goal', onclick: () => { closeSheet(); nextGoalGo(); } }, h('span', { text: goal.text }), icon('chevronRight'))] : []),
          h('p', { class: 'note', text: todayFacts(d) }),
        );
        if (opts.at === 'week') { opts.at = ''; setTimeout(() => { week.scrollIntoView?.({ block: 'center' }); week.focus?.({ preventScroll: true }); }, 0); }
      };
      paint();
      todoSheetPaint = paint;
      return () => { if (todoSheetPaint === paint) todoSheetPaint = null; };
    }, true, 'todo-sheet', { kind: 'today' });
  }
  // Each crowd number shows only from its threshold (ftue.js PUBLIC_MIN); the week's cheer and watch points always stay.
  function todayFacts(d) {
    const f = crowdFacts({ crowd: people, visitors: world.today?.visitors, wishes: world.today?.wishes });
    return [
      `이번 주 응원·관람 포인트 ${money(Math.max(0, Math.floor(Number(d.play) || 0)))}`,
      f.crowd ? `지금 광장 ${f.crowd}명` : '',
      f.visitors ? `오늘 다녀간 ${money(f.visitors)}명` : '',
      f.wishes ? `오늘 걸린 소원 ${money(f.wishes)}개` : '',
    ].filter(Boolean).join(' · ');
  }
  let seenHold = null;
  function openHolds() {
    const mine = myBoards();
    openSheet('내 전광판', null, (host) => {
      host.append(h('b', { text: '지금 내 것' }));
      host.append(mine.length ? h('div', { class: 'rows' }, ...mine.map((b) => h('div', { class: 'row', style: { display: 'flex', gap: '8px' } },
        h('button', { class: 'chip', type: 'button', style: { flex: '1' }, text: slotName(b.slot_id) + (boardActive(b) ? ` · ${fmtLeft(lightLeft(b))} 남음` : ' · 불 꺼짐'), onclick: () => openBillboard(b.slot_id) }),
        h('button', { class: 'chip', type: 'button', text: '보기', onclick: () => { closeSheet(); hooks.focusShot?.(b.slot_id); } }),
        // 길안내: 보기 only turned the camera, and after it nobody knew which way the board was (2026-12-04 2인 테스트).
        !isPrimeSlot(b.slot_id) ? h('button', { class: 'chip', type: 'button', text: '길안내', onclick: () => { if (guideBoard(b.slot_id, { mine: true })) closeSheet(); } }) : null,
        h('button', { class: 'chip', type: 'button', text: '링크', onclick: () => copyInvite(b.slot_id) }),
      ))) : h('p', { class: 'note', text: '걸어 둔 전광판이 없어요' }));
      host.append(h('p', { class: 'note', text: '하루 한 번 불 켜기로 72시간을 다시 이어요.' }));
    }, true, '', { kind: 'holds' });
  }
  // No takeovers (docs/prime-screens.md): a board leaves my hands only when its time ran out, so there is no "taken" notice to tell.
  // These stay as no-ops for callers from before (main.js ui.taken, the frame loop).
  function watchHold() { }
  function queueTaken() { }
  function pumpTaken() { }
  function firstOpenStarter() {
    for (const id of BALANCE.starterSlots) if (starterOpen(id)) return id;
    return '';
  }
  function maybeStarterToast() {
    if (starterToastShown || !plazaReady || !entered) return;
    if (newbieOn) return;
    if (!goalReady()) return; // the same wait as the goal line: an offer must not come from a list that is about to change
    if (hooks.starterListSettled?.() === false) return; // and the old four may still be replaced by a late read (main.js)
    if (hooks.starterUsed?.() == null && performance.now() < 8000) return;
    if (hooks.starterUsed?.() === true) { starterToastShown = true; return; }
    const id = firstOpenStarter();
    if (!id) return;
    starterToastShown = true;
    // A phone's goal pill already says it, one tap away (목표 · 무료 거리 칸에 이름을 올리세요, phonePill): a notice saying it
    // again over the view was the second of three things up in the first seconds (2026-11-28 first-entry audit).
    if (compactNow() && nextGoal().free) return;
    note('거리 무료 칸이 비어 있어요', 'ok', () => openClaimStep(1, claimWizard(id), 'toast'));
  }
  const plotById = (id) => world.plots.find(p => Number(p.plot_id) === Number(id)) || null;
  const myPlots = () => world.plots.filter(p => p.owner_id && p.owner_id === hooks.actorId()).map(p => PLOT_SLOTS[Number(p.plot_id) - 1]).filter(Boolean);
  /** Sidewalk spot in front of a lot (where the player stands to open it). */
  function plotFront(slot) {
    const d = 5.4 * (slot.scale || 1) + 2.4;
    return { x: slot.x + Math.sin(slot.rot) * d, z: slot.z + Math.cos(slot.rot) * d };
  }
  function goWaypoint(p, label) {
    if (!insideLoop(p.x, p.z, 0)) { note('울타리 밖으로는 갈 수 없어요', 'err'); return; }
    hooks.setWaypoint({ x: p.x, z: p.z, name: label }); // the name goes on the guide pill
    closeSheet();
    note(`${label} 길안내를 시작해요 · 하늘색 빛기둥을 따라가세요`, 'ok');
  }
  function goTeleport(p, label) {
    if (!insideLoop(p.x, p.z, 0)) { note('울타리 밖으로는 갈 수 없어요', 'err'); return; }
    closeSheet();
    hooks.teleport(p.x, p.z);
    sfx.fanfare();
    note(`${label} 도착!`, 'ok');
  }
  function placeRow(slot) {
    const p = plotFront(slot);
    return h('div', { class: 'place' },
      h('div', { class: 'where' },
        h('b', null, ...withIcon('pin', '타임스퀘어 순환로 건물')),
        h('span', { text: `${slot.id}번 필지 · 순환 도로 바로 바깥` })),
      h('div', { class: 'go' },
        h('button', { class: 'btn ghost', type: 'button', onclick: () => goWaypoint(p, `${slot.id}번 토지`) }, ...withIcon('pin', '길안내')),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { hooks.setWaypoint({ x: p.x, z: p.z, name: `${slot.id}번 토지` }); openMap(p); } }, ...withIcon('map', '지도')),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => goTeleport(p, `${slot.id}번 토지`) }, ...withIcon('bolt', '바로 가기'))));
  }

  const STICKER_GLYPHS = ['🔥부럽다!', '👑성지순례', '💖하트폭탄', '👀내자리찜'];
  // One button, one request: the button stays disabled while its own spend is out, so a double tap cannot pay twice.
  async function busyTap(btn, job) {
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    try { await job(); } finally { btn.disabled = false; btn.removeAttribute('aria-busy'); }
  }
  function stickerBox(getSlot) {
    const wash = h('button', { type: 'button', class: 'btn ghost', hidden: true, onclick: (ev) => busyTap(ev.currentTarget, async () => { try { await hooks.washSticker?.(getSlot()); } catch (e) { note(e?.message || '스티커를 지우지 못했어요', 'err'); } sync(); }) });
    const sync = () => {
      const id = getSlot();
      const b = boardById(id);
      const mine = !!b?.holder_id && b.holder_id === hooks.actorId?.();
      const n = (hooks.stickerList?.(id) || []).length;
      wash.hidden = !(mine && n > 0);
      wash.textContent = `내 스티커 씻기${n > 1 ? ` · ${n}장` : ''}`;
    };
    const box = h('div', { class: 'field' },
      h('label', null, '네온 스티커', h('span', { text: '30포인트 · 모서리에 남아요' })),
      h('div', { class: 'row' }, ...STICKER_GLYPHS.map((g) => h('button', { type: 'button', class: 'btn ghost', text: `${g} 30`, onclick: (ev) => busyTap(ev.currentTarget, async () => {
        try { await hooks.sticker?.(getSlot(), g); sync(); } catch (e) { note(e?.message || '스티커를 붙이지 못했어요', 'err'); }
      }) }))),
      wash,
    );
    box.syncStickers = sync;
    sync();
    return box;
  }
  function openReport(slotId) {
    const reasons = [['abuse', '욕설·괴롭힘'], ['ad', '스팸 광고'], ['impersonation', '사칭'], ['other', '기타']];
    openSheet('신고', null, (host) => {
      host.append(h('p', { class: 'note', text: '같은 칸은 하루에 한 번만 접수됩니다.' }));
      host.append(h('div', { class: 'chips' }, ...reasons.map(([id, label]) => h('button', {
        type: 'button', text: label, onclick: async () => {
          try {
            await hooks.report?.(slotId, id);
            note('신고를 접수했어요', 'ok');
            backSheet();
          } catch (e) { note(e?.message || '신고를 접수하지 못했어요', 'err'); }
        },
      }))));
    }, true);
  }
  function openCodeSheet() {
    openSheet('이번 주 코드', null, (host) => {
      const box = h('div');
      const input = h('input', { class: 'input', maxLength: 6, placeholder: '영문·숫자 6자리 (예: K7WB3Q)', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', 'aria-label': '이번 주 코드' });
      host.append(
        h('p', { class: 'note', text: '같은 코드를 입력한 사람이 이번 주 출석으로 모입니다. 하루 한 번.' }),
        input,
        h('button', { class: 'btn gold', type: 'button', text: '코드 기록', onclick: async () => {
          try {
            const res = await hooks.joinCode?.(input.value);
            note(res?.dup ? '오늘은 이미 기록했어요' : '이번 주 코드에 이름을 올렸어요', 'ok');
            load();
          } catch (e) { note(e?.message || '코드를 기록하지 못했어요', 'err'); }
        } }),
        box,
      );
      const load = () => {
        box.replaceChildren(h('p', { class: 'note', text: '순위를 불러오는 중…' }));
        Promise.resolve(hooks.weekCodes?.()).then((data) => {
          const rows = Array.isArray(data?.top) ? data.top : [];
          box.replaceChildren(...(rows.length
            ? rows.map((row, i) => h('div', { class: 'rank' }, h('span', { class: 'n', text: String(i + 1) }), h('b', { text: String(row[0] || '') }), h('span', { class: 'pts tnum', text: String(row[1] || 0) })))
            : [h('p', { class: 'note', text: '이번 주 기록이 없어요' })]));
        }).catch(() => box.replaceChildren(h('p', { class: 'note', text: '순위를 불러오지 못했어요' })));
      };
      load();
    }, true);
  }
  function openInboxSheet() {
    openSheet('받은 소식', null, (host) => {
      sheet.inbox = true; // forgetActor closes it: its rows are the old actor's
      const box = h('div');
      host.append(box);
      box.append(h('p', { class: 'note', text: '소식을 불러오는 중…' }));
      Promise.resolve(hooks.inbox?.()).then((rows) => {
        const list = Array.isArray(rows) ? rows : [];
        box.replaceChildren(...(list.length
          ? list.map((row) => h('p', { class: 'note' }, [
            row.text,
            row.slot && row.from ? h('button', { type: 'button', class: 'chip', text: '답례', onclick: () => openCheerReply(row.slot, row.from) }) : null,
            row.slot && !row.from ? h('button', { type: 'button', class: 'chip', text: '보러가기', onclick: () => { closeSheet(); hooks.focusShot?.(row.slot); } }) : null,
          ]))
          : [h('p', { class: 'note', text: '받은 소식이 없어요' })]));
      }).catch((e) => {
        box.replaceChildren(h('p', { class: 'note', text: e?.message || '소식을 불러오지 못했어요' }));
      });
    }, true);
  }
  // ---------------------------------------------------------------- 오늘의 소원
  // Wish text and nicknames are other people's words: they reach the DOM only through `text:` (textContent).
  const WISH_FOOT = '매일 0시에 새로 시작해요. 여러 사람에게서 하트 5개 이상 받은 1~3위는 다음 날 어제의 소원에 올라요. 순위로 주는 포인트는 없어요.'; // the 300·200·100 prize was removed on 2026-11-27
  const WISH_CHIPS = ['올해는 꼭 합격', '우리 가족 건강하게', '월급 오르게 해 주세요'];
  // 계절 소원 테마 (seasons.js, main.js applySeason): null on a day with no theme. A theme adds one header line on top of the sheet
  // and swaps the three example chips; the form, the rules and the rest of the sheet are the same.
  let season = null;
  const chipsNow = () => season?.chips || WISH_CHIPS;
  function setSeason(next) {
    const was = season?.key || '';
    season = next && next.key && Array.isArray(next.chips) ? next : null;
    if ((season?.key || '') !== was) wishRepaint?.();
  }
  const quote = (t) => `“${String(t ?? '')}”`;
  function setWish(next) {
    const n = next || {};
    const rows = (list) => (Array.isArray(list) ? list : []).filter((w) => w && w.id).map((w) => ({ ...w }));
    wishView = {
      known: !!n.known,
      day: String(n.day || ''),
      board: rows(n.board),
      king: n.king || null,
      count: Math.max(0, Math.floor(Number(n.count)) || 0),
      mine: n.mine ? { ...n.mine, mine: true } : null,
      left: Math.max(0, Math.floor(Number(n.left)) || 0),
      given: Array.isArray(n.given) ? n.given.map(String) : [],
      top: rows(n.top),
      recent: rows(n.recent),
      yesterday: (Array.isArray(n.yesterday) ? n.yesterday : []).filter((y) => y && y.txt).map((y) => ({ ...y })),
      focus: n.focus ? { ...n.focus } : null,
      miss: String(n.miss || ''),
      busy: n.busy === true,
    };
    wishDot.hidden = !(wishView.known && !wishView.mine && !wishView.busy);
    renderTodo();
    renderGoal();
    wishRepaint?.();
  }
  // replaceChildren turns a null child into the text "null": every optional child goes through present() first.
  const fill = (el, ...nodes) => { el.replaceChildren(...present(nodes)); return el; };
  // Picture links made for a wish in this tab (memory only): id -> { page, at }, and the one upload in flight.
  const wishPics = new Map();
  let wishPicRun = null;
  const WISH_PIC_MS = 10 * 60000;
  function wishPicture(m) {
    const id = m.id;
    const hit = wishPics.get(id);
    if (hit && Date.now() - hit.at < WISH_PIC_MS) return Promise.resolve(hit.page);
    if (wishPicRun?.id === id) return wishPicRun.p;
    if (wishPicRun) return Promise.resolve('');
    const p = (async () => {
      hooks.pinWish?.(id); // uploaded either way: the caption below carries the wish even if no board shows it
      await new Promise((r) => setTimeout(r, 900));
      const blob = await hooks.capture?.();
      if (!blob) return '';
      let shot = null;
      try { shot = await composeWishShot(blob, { text: m.txt, nick: m.nick }); } catch { shot = null; }
      const res = await hooks.publishShot?.(shot || blob, { wish: id });
      const page = typeof res?.page === 'string' && /^https?:\/\//.test(res.page) ? res.page : '';
      if (page) wishPics.set(id, { page, at: Date.now() });
      return page;
    })().catch(() => '').finally(() => { if (wishPicRun?.p === p) wishPicRun = null; });
    wishPicRun = { id, p };
    return p;
  }
  function openWish(opts = {}) {
    const focusId = String(opts.focus || '');
    const from = String(opts.from || 'hud');
    trackEvent('wish_view', { from });
    openSheet(['wish', '오늘의 소원'], null, (host) => {
      let tab = 'top', editing = false, justPosted = false, thanks = '', mineSig = '', settled = false, postedFresh = false;
      let input = null, counter = null, errEl = null, sendBtn = null, shareBox = null, composing = false, rankEl = null, heartsEl = null;
      // One amber button in the sheet: the heart for a linked wish while it can still be sent, else my own wish's button.
      let focusLead = false, leadBtn = null;
      const syncLead = () => { if (leadBtn) { leadBtn.classList.toggle('gold', !focusLead); leadBtn.classList.toggle('ghost', focusLead); } };
      // Survive repaints (socket WISH, world refresh): hearts still in flight, the armed report, rows reported here, an open copy box.
      const pending = new Set();
      const removed = new Set();
      let armed = '', armTimer = 0, manualLink = '';
      const focusBox = h('div', { class: 'wish-card wish-focus', hidden: true });
      const mineBox = h('div', { class: 'wish-mine' });
      const tabTop = h('button', { type: 'button', class: 'wish-tab', text: '인기', onclick: () => { tab = 'top'; paintList(); } });
      const tabNew = h('button', { type: 'button', class: 'wish-tab', text: '최신', onclick: () => { tab = 'recent'; paintList(); } });
      const leftEl = h('p', { class: 'note wish-left' });
      const listBox = h('div', { class: 'wish-list' });
      const otherBox = h('div', { class: 'manual-copy', hidden: true }); // the copy box for 공유 on someone else's wish, in this sheet (the list repaints)
      const yBox = h('div', { class: 'wish-y', hidden: true });
      const invBox = h('p', { class: 'note wish-inv-n', hidden: true }); // 초대한 친구 n명 · 받은 포인트 m, only once n > 0
      const seasonEl = h('p', { class: 'wish-season', hidden: true });
      host.append(seasonEl, focusBox, mineBox, invBox, h('div', { class: 'wish-tabs', role: 'group', 'aria-label': '소원 목록' }, tabTop, tabNew), leftEl, otherBox, listBox, yBox, h('p', { class: 'note wish-foot', text: WISH_FOOT }));

      const isOwn = (w) => !!(w?.mine || (wishView.mine && w?.id === wishView.mine.id));
      // The view = the last server state plus the hearts still in flight (never written into wishView, so a failed one
      // just leaves the set and newer left/given from the server stay as they are).
      const extra = (id) => (pending.has(id) && !wishView.given.includes(id) ? 1 : 0);
      const heartsOf = (w) => Math.max(0, Math.floor(Number(w?.hearts) || 0)) + extra(w?.id);
      const givenNow = () => [...wishView.given, ...[...pending].filter((id) => !wishView.given.includes(id))];
      const leftNow = () => Math.max(0, wishView.left - [...pending].filter((id) => !wishView.given.includes(id)).length);
      const heartOf = (w) => wishHeart({ wish: { ...w, mine: isOwn(w) }, given: givenNow(), left: leftNow(), day: wishView.day });
      const rankOf = (m) => {
        if (Number(m?.rank) > 0) return Math.floor(Number(m.rank));
        const i = wishView.top.findIndex((x) => x.id === m?.id);
        return i < 0 ? 0 : Math.floor(Number(wishView.top[i].rank)) || i + 1;
      };
      function paintSeason() {
        seasonEl.hidden = !season;
        if (!season) return;
        seasonEl.textContent = `${season.emoji} ${season.header}`;
        seasonEl.style.setProperty('--season', season.accent);
      }
      function paint() { paintSeason(); paintFocus(); paintMine(); paintList(); paintYesterday(); const t = inviteView({ on: !!hooks.inviteOn?.(), sum: hooks.inviteSum?.() }).box; invBox.textContent = t; invBox.hidden = !t; }
      async function sendHeart(id) {
        if (pending.has(id)) return false;
        pending.add(id);
        paint();
        let res = null;
        try { res = await hooks.heartWish?.(id); } catch { res = null; }
        pending.delete(id);
        if (res?.ok) { paint(); trackEvent('wish_heart', { from: id === focusId ? 'link' : tab }); return true; }
        paint();
        note(res?.error || '하트를 보내지 못했어요. 잠시 뒤 다시 해 주세요.', 'err');
        return false;
      }
      function focusInput() {
        mineBox.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
        input?.focus();
      }
      function paintFocus() {
        if (focusId && settled && wishView.miss === focusId) {
          focusBox.hidden = false;
          fill(focusBox, h('p', { class: 'note', text: '없어졌거나 가려진 소원이에요' }));
          focusLead = false; syncLead();
          return;
        }
        const f = focusId && wishView.focus?.id === focusId ? wishView.focus : null;
        focusBox.hidden = !f;
        if (!f) { fill(focusBox); focusLead = false; syncLead(); return; }
        const st = heartOf(f);
        focusLead = !thanks && !!st.ok;
        syncLead();
        const btn = thanks && !wishView.mine
          ? h('button', { class: 'btn ghost wish-go', type: 'button', text: '나도 소원 걸기', onclick: () => focusInput() })
          : h('button', { class: focusLead ? 'btn gold wish-go' : 'btn ghost wish-go', type: 'button', disabled: !st.ok || pending.has(f.id) || wishView.busy, onclick: async () => {
            if (await sendHeart(f.id)) { thanks = '하트를 보냈어요. 고마워요!'; paintFocus(); }
          } }, ...withIcon('heart', thanks ? '보냈어요' : '하트 보내기'));
        fill(focusBox,
          h('p', { class: 'wish-quote', text: quote(f.txt) }),
          h('p', { class: 'wish-by', text: `— ${f.nick || '누군가'}` }),
          h('p', { class: 'wish-hearts tnum' }, ...withIcon('heart', String(heartsOf(f)))),
          btn,
          thanks ? h('p', { class: 'note ok', text: thanks }) : (!st.ok && st.why ? h('p', { class: 'note', text: st.why }) : null),
        );
      }
      function showErr(text) { if (!errEl) return; errEl.textContent = msgText(text); errEl.hidden = !msgText(text); }
      async function submit() {
        if (!input || !sendBtn || sendBtn.disabled) return;
        const raw = input.value;
        const bad = wishRejected(raw);
        if (bad) { showErr(bad); return; }
        const text = cleanWish(raw);
        const wasEdit = editing;
        sendBtn.disabled = true;
        showErr('');
        let res = null;
        try { res = await hooks.postWish?.(text); } catch { res = null; }
        if (sendBtn) sendBtn.disabled = false;
        if (!res?.ok) { showErr(res?.error || '소원을 걸지 못했어요. 잠시 뒤 다시 해 주세요.'); return; }
        trackEvent('wish_post', { fresh: res.fresh ? 1 : 0, from });
        a2hs.act.wish = true;
        editing = false;
        justPosted = !!res.fresh;
        if (res.fresh) { postedFresh = true; sfx.cash(); showResult('소원을 걸었어요', '빈 전광판에 차례로 떠요'); }
        else if (wasEdit) note('소원을 고쳐 걸었어요', 'ok');
        paintMine(true);
        paintFocus();
        renderGoal();
      }
      const rankLine = (m) => {
        const rank = rankOf(m);
        return rank ? `지금 ${rank}위 · 오늘 소원 ${Math.max(rank, wishView.count)}개` : '';
      };
      function rememberSeen(m) {
        const hearts = Math.max(0, Math.floor(Number(m.hearts) || 0));
        const seen = recall('kts_wish_seen', null);
        if (!seen || seen.id !== m.id || seen.hearts !== hearts) store('kts_wish_seen', { id: m.id, hearts });
      }
      function paintMine(force) {
        const m = wishView.mine;
        // The count of other people's wishes is not in the signature: it only changes the rank line, in place.
        const sig = !wishView.known && !settled ? 'wait' : wishView.busy ? 'busy' : editing ? 'edit' : m ? [m.id, m.txt, Number(m.hearts) > 0 ? 1 : 0, m.hidden ? 1 : 0].join('|') : 'none';
        if (m && sig !== 'wait' && wishView.known) rememberSeen(m);
        if (!force && sig === mineSig) {
          if (m && rankEl) { const line = rankLine(m); rankEl.textContent = line; rankEl.hidden = !line; }
          if (m && heartsEl) setIconText(heartsEl, 'heart', String(Math.max(0, Math.floor(Number(m.hearts) || 0))));
          syncLead();
          return;
        }
        mineSig = sig;
        input = null; counter = null; errEl = null; sendBtn = null; shareBox = null; rankEl = null; heartsEl = null; leadBtn = null;
        if (sig === 'wait') { fill(mineBox, h('p', { class: 'note', text: '내 소원을 확인하는 중…' })); return; }
        if (sig === 'busy') { fill(mineBox, h('p', { class: 'note wish-busy', text: WISH_ERR.busy })); return; } // the server is saving its budget: no form
        if (!m || editing) {
          input = h('input', { class: 'input wish-in', maxLength: 64, placeholder: `예: ${chipsNow()[0]}`, 'aria-label': '오늘의 소원 한 줄', autocomplete: 'off', enterkeyhint: 'done' });
          if (editing && m) input.value = m.txt;
          counter = h('span', { class: 'wish-n tnum', 'aria-hidden': 'true' });
          errEl = h('p', { class: 'note err wish-err', hidden: true, role: 'alert' });
          // Korean IME: while a syllable is being composed the box is never rewritten; the cut waits for compositionend.
          const sync = (busy) => {
            const d = wishDraft(input.value);
            if (!busy && d.value !== input.value) input.value = d.value;
            counter.textContent = `${d.n}/${WISH.maxLen}`;
          };
          input.addEventListener('compositionstart', () => { composing = true; });
          input.addEventListener('compositionend', () => { composing = false; sync(false); });
          input.addEventListener('input', (e) => { showErr(''); sync(composing || !!e.isComposing); });
          input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && !composing && e.keyCode !== 229) { e.preventDefault(); submit(); } });
          sendBtn = h('button', { class: 'btn gold wish-go', type: 'button', text: editing ? '고친 소원 걸기' : '소원 걸기 (무료)', onclick: () => submit() });
          leadBtn = sendBtn;
          syncLead();
          fill(mineBox,
            h('h3', { text: editing ? '내 소원 고쳐 쓰기' : '내 소원 한 줄' }),
            h('div', { class: 'wish-field' }, input, counter),
            h('div', { class: 'chips wish-chips' }, ...chipsNow().map((t) => h('button', { type: 'button', text: t, onclick: () => { input.value = t; sync(false); showErr(''); input.focus(); } }))),
            errEl,
            sendBtn,
            editing ? h('button', { class: 'btn ghost wish-edit', type: 'button', text: '그대로 두기', onclick: () => { editing = false; paintMine(true); } }) : null,
          );
          sync(false);
          return;
        }
        heartsEl = h('p', { class: 'wish-hearts tnum' });
        setIconText(heartsEl, 'heart', String(Math.max(0, Math.floor(Number(m.hearts) || 0))));
        const kids = [
          h('p', { class: 'wish-tag', text: '내 소원' }),
          h('p', { class: 'wish-quote', text: quote(m.txt) }),
          heartsEl,
        ];
        if (m.hidden) kids.push(h('p', { class: 'note err', text: '신고가 쌓여 가려졌어요' }));
        else {
          const line = rankLine(m);
          rankEl = h('p', { class: 'note', text: line, hidden: !line });
          kids.push(rankEl);
          const share = h('button', { class: 'btn gold wish-go', type: 'button', text: '친구에게 하트 부탁하기', onclick: () => shareMine(m, share) });
          leadBtn = share;
          syncLead();
          kids.push(share, kakaoButton((b) => shareMine(m, b, true)));
          // 2026-11-29 (the owner: "소원 무료로 건 거는 화면 어디서 볼 수 있는 거야?"): a way to see it on a board now, and where wishes show
          // (the lists of /discover have a 소원 tab: the day's wishes without the 3D, in a new tab so the plaza stays).
          kids.push(h('button', { class: 'btn ghost wish-see', type: 'button', onclick: () => seeMine(m) }, ...withIcon('pin', '광장에서 내 소원 보기')));
          kids.push(h('p', { class: 'note wish-where' }, '불 꺼진 전광판에 돌아가며 떠요 · ', h('a', { class: 'linkbtn', href: '/discover?tab=wish', target: '_blank', rel: 'noopener', text: '오늘의 소원 모두 보기' })));
          const invLine = inviteView({ on: !!hooks.inviteOn?.(), sum: hooks.inviteSum?.() }).line; if (invLine) kids.push(h('p', { class: 'note wish-inv', text: invLine }));
          if (!(Number(m.hearts) > 0)) kids.push(h('button', { class: 'btn ghost wish-edit', type: 'button', text: '고쳐 쓰기', onclick: () => { editing = true; paintMine(true); input?.focus(); } }));
          if (justPosted) { justPosted = false; setTimeout(() => { if (share.isConnected) share.focus(); }, 80); }
          kids.push(pushRow());
          shareBox = h('div', { class: 'wish-share', hidden: true });
          if (manualLink) { const mc = manualCopy(manualLink); fill(shareBox, ...mc.nodes); shareBox.hidden = false; }
          kids.push(shareBox);
        }
        fill(mineBox, h('div', { class: 'wish-card mine' }, ...kids));
      }
      // 광장에서 내 소원 보기: the sheet goes, my wish goes up on the nearest idle boards (main.js showWish: boards.pinWish, one card long)
      // and the camera turns to the nearest of them; one line says what happened. No board near that may show it: that line instead, and
      // the camera stays. Before the 3D plaza is there, where it will be.
      function seeMine(m) {
        closeSheet();
        const r = hooks.showWish?.(m.id);
        const n = r?.slots?.length || 0;
        if (!r) note('3D 광장에 들어가면 불 꺼진 전광판에서 내 소원을 볼 수 있어요');
        else if (!n) note('지금 가까이에 불 꺼진 전광판이 없어요. 광장을 걸으면 불 꺼진 전광판에 돌아가며 떠요');
        else note(r.cam ? '가까운 전광판에 내 소원이 떴어요' : `가까운 전광판 ${n}곳에 내 소원이 떴어요. 주위를 둘러보세요`, 'ok');
      }
      // A picture link first: the wish goes up on the boards near the camera, the frame is uploaded with { wish },
      // and the preview page is shared. Over ~4 s or on any failure, the plain /rt/w/<id> link. No coin for sharing a wish, except that while
      // 소원에 하트 1개 waits (no wish of someone else to heart), a link sent is its 대신 row, 내 소원 링크 보내기 (swapBump: the heart slot's mission).
      async function shareMine(m, btn, viaKakao = false) {
        if (btn?.disabled || shareBusy) return;
        const plain = hooks.wishUrl?.(m.id) || (location.origin + '/rt/w/' + encodeURIComponent(m.id));
        const label = btn?.textContent || '친구에게 하트 부탁하기';
        if (btn) { btn.disabled = true; btn.textContent = '전광판에 올리는 중…'; }
        // My code if it is not cached yet; never waited for on the Kakao path (its 1 s tap budget): that sends the cached code or none.
        const code = viaKakao ? null : Promise.race([Promise.resolve(hooks.ensureInvite?.()), new Promise((r) => setTimeout(() => r(''), 1500))]).catch(() => '');
        let pic = '';
        try { pic = await Promise.race([wishPicture(m), new Promise((r) => setTimeout(() => r(''), 4000)), ...(viaKakao ? [new Promise((r) => setTimeout(() => r(''), 1000))] : [])]); } catch { pic = ''; } // Kakao's popup needs the tap still fresh: ~1 s at most for the picture
        if (code) await code;
        if (btn) { btn.disabled = false; btn.textContent = label; }
        const url = pic || plain;
        const { title, text } = wishShareText(m);
        const how = (viaKakao && (await sendKakao({ kind: 'wish', title, text, url }))) || (await sendLink({ kind: 'wish', native: true, title, text, url, into: shareBox }));
        if (how === 'cancel' || how === 'busy') return;
        trackEvent('wish_share', { how, pic: pic ? 1 : 0 });
        if (how === 'kakao' || how === 'shared' || how === 'copied') swapBump('send'); // sent (or copied to send); 'manual' only shows the link
        if (how === 'copied') note('링크를 복사했어요. 친구에게 붙여 넣어 보내세요.', 'ok', null, { key: 'copied' });
        if (how === 'manual') manualLink = invited(url, hooks.inviteCode?.());
      }
      function armReport(id) {
        if (armed === id) {
          clearTimeout(armTimer);
          armed = '';
          removed.add(id);
          paintList();
          Promise.resolve(hooks.reportWish?.(id))
            .then((res) => {
              if (!res?.ok) { removed.delete(id); paintList(); }
              note(res?.ok ? '신고했어요. 고마워요.' : (res?.error || '신고하지 못했어요.'), res?.ok ? 'ok' : 'err');
            })
            .catch(() => { removed.delete(id); paintList(); note('신고하지 못했어요.', 'err'); });
          return;
        }
        clearTimeout(armTimer);
        armed = id;
        paintList();
        armTimer = setTimeout(() => { if (armed === id) { armed = ''; paintList(); } }, 4000);
      }
      function wishRowEl(w, i) {
        const own = isOwn(w);
        const st = heartOf(w);
        const who = w.nick || '누군가';
        const busy = pending.has(w.id) || wishView.busy;
        const short = String(st.short || '');
        const heart = h('button', { class: 'wish-heart', type: 'button', disabled: !st.ok || busy, title: st.why || '하트 보내기', 'aria-label': st.ok ? `${who}님의 소원에 하트 보내기` : `${who}님의 소원 · ${st.why || st.short}`, onclick: () => sendHeart(w.id) },
          ...(short.startsWith('♥ ') ? withIcon('heart', short.slice(2)) : [short]));
        const rep = own ? null : h('button', { class: 'wish-report' + (armed === w.id ? ' arm' : ''), type: 'button', text: armed === w.id ? '한 번 더 누르면 신고' : '신고', onclick: () => armReport(w.id) });
        // 공유 on other people's wishes: their /rt/w/<id> page, paying nothing (shareOther). The action row is --tap-gap apart (index.html makes these buttons 44px tall).
        const other = own ? null : otherShare({ wish: w, own, origin: location.origin });
        const shareBtn = other ? h('button', { class: 'wish-report', type: 'button', text: '공유', 'aria-label': `${who}님의 소원 링크 공유하기`, onclick: () => shareOther(other, otherBox) }) : null;
        return h('div', { class: 'wish-row' + (own ? ' mine' : '') },
          tab === 'top' ? h('span', { class: 'n tnum', text: String(Math.floor(Number(w.rank)) || i + 1) }) : null,
          h('div', { class: 'wt' }, h('b', { text: quote(w.txt) }), h('small', { text: who + (own ? ' · 나' : '') })),
          h('span', { class: 'wh tnum' }, ...withIcon('heart', String(heartsOf(w)))),
          h('div', { class: 'wa', style: { gap: 'var(--tap-gap)' } }, heart, shareBtn, rep));
      }
      function paintList() {
        for (const [b, on] of [[tabTop, tab === 'top'], [tabNew, tab === 'recent']]) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
        leftEl.hidden = !wishView.known || wishView.busy;
        const left = leftNow();
        leftEl.textContent = !wishView.known ? '' : left > 0 ? `오늘 줄 수 있는 하트 ${left}개` : '오늘 하트를 다 썼어요. 내일 다시 5개가 생겨요.';
        if (!wishView.known) {
          fill(listBox, h('p', { class: 'note', text: settled ? '목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.' : '소원을 불러오는 중…' }));
          return;
        }
        const keep = (list) => list.filter((w) => !removed.has(w.id));
        const top = keep(wishView.top), recent = keep(wishView.recent);
        if (!top.length && !recent.length) { fill(listBox, h('p', { class: 'note wish-empty', text: '오늘 첫 소원을 걸어 보세요' })); return; }
        const list = tab === 'top' ? top : recent;
        fill(listBox, ...list.map((w, i) => wishRowEl(w, i)));
      }
      function paintYesterday() {
        const ys = wishView.yesterday.slice(0, 3);
        yBox.hidden = !ys.length;
        if (!ys.length) { fill(yBox); return; }
        const me = ys.find((y) => y.mine);
        // Seen here, so the 다녀간 사이 sheet does not repeat it today.
        if (me) { try { localStorage.setItem('kts_wish_prize', kstDay()); } catch { /* private mode */ } }
        fill(yBox,
          h('h3', { text: '어제의 소원' }),
          // A place here pays no points (the wish prize was removed on 2026-11-27): rank and hearts only, whatever an older Worker still sends.
          ...ys.map((y) => h('p', { class: 'wish-yrow', text: `${y.rank}위 ${quote(y.txt)} — ${y.nick || '누군가'} · ♥ ${y.hearts}` })),
          me ? h('p', { class: 'note ok', text: `내 소원이 어제 ${me.rank}위였어요.` }) : null,
        );
      }

      // Across 0시 KST main.js marks the copy unknown: reload the list instead of showing the load-failed line.
      let wasKnown = wishView.known;
      const reload = () => {
        settled = false;
        paint();
        Promise.resolve(hooks.loadWishes?.(focusId)).catch(() => null).finally(() => { settled = true; if (wishRepaint) paint(); });
      };
      wishRepaint = () => {
        if (!wishView.known && wasKnown) { wasKnown = false; reload(); return; }
        wasKnown = wishView.known;
        paint();
      };
      paint();
      // net.wishes gives up after 8 s; this one-shot guard only makes sure the sheet never waits forever.
      const giveUp = setTimeout(() => { if (!settled) { settled = true; if (wishRepaint) paint(); } }, 10000);
      Promise.resolve(hooks.loadWishes?.(focusId)).catch(() => null).finally(() => { clearTimeout(giveUp); settled = true; if (wishRepaint) paint(); });
      return () => {
        wishRepaint = null;
        clearTimeout(armTimer);
        clearTimeout(giveUp);
        // Closed without a wish by the player (not replaced by another sheet): the newcomer card moves on for this session.
        if (!replacingSheet && !wishView.mine && !wishSkipped) {
          wishSkipped = true;
          try { sessionStorage.setItem('kts_wish_skip', '1'); } catch { /* private mode */ }
        }
        renderGoal();
        try { opts.onClose?.(); } catch { /* the tutorial can still start from other paths */ }
        // The first wish of the day: now "하트가 오면 알려 드릴까요?" makes sense.
        if (postedFresh) queuePushOffer('wish');
      };
    }, true, 'wish');
  }
  function openAd(slotId) {
    // 메인 타워 축하 1분: in its minute a main tower face shows a gift board; a tap opens that board's page, not the team sheet.
    const tw = isPrimeSlot(slotId) ? hooks.towerOf?.(slotId) : ''; if (tw) { hooks.openGiftPage?.(tw); return; }
    if (isPrimeSlot(slotId) && teamUi().primeNow(slotId)) { teamUi().openPrime(slotId); return; } // a team is on it: the prime screen sheet
    const b = boardById(slotId);
    const gift = !boardActive(b) ? hooks.giftOn?.(slotId) || null : null;
    if (gift) { openGiftScreen(slotId, gift); return; } // 선물 전광판 on this screen now: its sheet (cheers count like a lit board's)
    if (!boardActive(b)) { openBillboard(slotId); return; }
    const mine = b.holder_id === hooks.actorId();
    const other = mine ? null : otherShare({ board: b, me: hooks.actorId?.() || '' }); // 공유 for a visitor: this board's card page
    const url = /^https:\/\//.test(String(b.external_url || '')) ? b.external_url : '';
    const canvas = makeCanvas(1024, 576);
    paintBillboard(canvas, b);
    const card = hooks.slotCard?.(slotId);
    const daysNote = h('p', { class: 'note' });
    const inviteBox = h('div', { class: 'manual-copy', hidden: true });
    const viewEl = h('b', { text: '0' });
    const cheerEl = h('b', { text: '0' });
    const clickEl = h('b', { text: '0' });
    const paintStats = () => {
      const row = boardById(slotId) || b;
      viewEl.textContent = String(Math.floor(Number(row.views) || 0));
      cheerEl.textContent = String(Math.floor(Number(row.cheers) || 0));
      clickEl.textContent = String(Math.floor(Number(row.clicks) || 0));
      const n = Math.max(0, Math.floor(Number(row.lit_days) || 0));
      daysNote.hidden = n <= 0;
      daysNote.textContent = n > 0 ? `연속 ${n}일` : '';
    };
    paintStats();
    openSheet(mine ? '내 전광판' : '걸린 전광판', null, (host) => {
      host.append(
        card ? h('div', { class: 'place' }, h('div', { class: 'where' }, h('b', { text: `${slotName(slotId)} · ${card.title}` }), h('span', { text: card.line })),
          // 길안내 from the board's own card: the place line alone ("원 타임스퀘어에서 북쪽 122m") left people turning around in 3D.
          !isPrimeSlot(slotId) && Number.isFinite(card.x) ? h('div', { class: 'go' }, h('button', { class: 'btn ghost', type: 'button', onclick: () => { if (guideBoard(slotId, { mine })) closeSheet(); } }, ...withIcon('pin', '길안내')),
            h('button', { class: 'btn ghost', type: 'button', onclick: () => openMap({ x: card.x, z: card.z }) }, ...withIcon('map', '지도'))) : null) : null,
        h('div', { class: 'screen' }, canvas),
        // My own board's card says the photo ad exists and opens the billboard sheet on it (audit 중11).
        mine && !isPrimeSlot(slotId) ? h('button', { class: 'linkbtn bb-photo-tip', type: 'button', onclick: () => { photoAsk = slotId; openBillboard(slotId); } }, ...withIcon('camera', '사진도 걸 수 있어요 · 사진 광고 열기')) : null,
        h('p', { class: 'note', text: `${b.holder_name || '익명'}님이 걸어 둔 화면입니다.` }),
        chainBoost(world.billboards, slotId) ? h('p', { class: 'note', text: `이 건물을 한 쪽이 다 가지고 있어요. 응원하면 +${BALANCE.cheerGroup} 포인트` }) : null,
        daysNote,
        !mine ? h('p', { class: 'note', text: `${fmtLeft(lightLeft(b))} 동안 이 사람의 전광판이에요. 기간이 끝나면 비고, 아무도 중간에 가져갈 수 없어요.` }) : null,
        mine && !isPrimeSlot(slotId) ? h('button', { type: 'button', class: 'btn ghost', text: '불 켜기', onclick: async () => {
          const beforeUntil = b.lit_until || b.expires_at;
          try {
            const data = await hooks.relight?.(slotId);
            if (data?.lit_days != null) b.lit_days = data.lit_days;
            if (data?.lit_until) b.lit_until = data.lit_until;
            paintStats();
            const again = data?.lit_until && beforeUntil && new Date(data.lit_until).getTime() <= new Date(beforeUntil).getTime() + 60000;
            const left = fmtLeft(lightLeft({ ...b, lit_until: data?.lit_until || beforeUntil }));
            note(again ? `오늘은 이미 켰어요. ${left} 남음` : `72시간 연장. ${left} 남음`, 'ok');
          } catch (e) { note(e?.message || '불을 켜지 못했어요', 'err'); }
        } }) : null,
        h('div', { class: 'holder' },
          h('div', { class: 'stat' }, h('small', { text: '택시 정차' }), viewEl),
          h('div', { class: 'stat' }, h('small', { text: '응원' }), cheerEl),
          h('div', { class: 'stat' }, h('small', { text: '링크 클릭' }), clickEl),
        ),
        mine ? null : h('div', { class: 'chips' }, ...CHEER_PHRASES.map((text, i) => h('button', {
          type: 'button',
          text,
          onclick: () => hooks.cheer?.(slotId, i + 1),
        }))),
        // The buttons (plaza-account.js adActions decides which, in this order).
        h('div', { class: 'row' }, ...adActions({ mine, link: !!url, view: !!card, share: !!other }).map((k) => ({
          link: () => h('button', { type: 'button', class: 'btn ghost', text: '링크 열기', onclick: () => hooks.adClick?.(slotId, url) }),
          view: () => h('button', { type: 'button', class: 'btn ghost', text: '이 전광판 보기', onclick: () => { closeSheet(); hooks.focusShot?.(slotId); } }),
          edit: () => h('button', { type: 'button', class: 'btn primary', text: '문구 수정', onclick: () => openBillboard(slotId) }),
          find: () => h('button', { type: 'button', class: 'btn primary', text: '빈 전광판 찾기', onclick: () => openBillboard('') }),
          share: () => h('button', { type: 'button', class: 'btn ghost', text: '공유', 'aria-label': `${b.holder_name || '익명'}님의 전광판 링크 공유하기`, onclick: () => shareOther(other, inviteBox) }),
          invite: () => h('button', { type: 'button', class: 'btn ghost', text: '초대 링크 복사', onclick: () => copyInvite(slotId, '', inviteBox) }),
          report: () => h('button', { type: 'button', class: 'btn ghost', text: '신고', onclick: () => openReport(slotId) }),
        })[k]())),
        inviteBox,
        stickerBox(() => slotId),
      );
      adRefresh = paintStats;
      return () => { adRefresh = null; };
    }, true);
  }
  // 선물 전광판 on a free screen (ts3d/screens.js giftOn: the public copy /rt/world carries, past its reveal): who it is for, the line, and
  // the cheer phrases (worker.js Room.cheerGift: the same 응원 포인트 and 오늘 할 일 count as a lit board). One made on this device has no
  // phrases. The screen is still free to claim (이 자리에 걸기).
  function giftWho(g) { const to = chars(g?.to || '', 12) || '누군가'; return g?.occ === 'me' ? `${to}님의 선물 전광판` : `${to}님을 위한 선물 전광판`; }
  function openGiftScreen(slotId, g) {
    const card = hooks.slotCard?.(slotId), mine = giftMine(g.id);
    openSheet('선물 전광판', null, (host) => {
      host.append(
        card ? h('div', { class: 'place' }, h('div', { class: 'where' }, h('b', { text: card.title }), h('span', { text: card.line }))) : null,
        h('p', { class: 'note' }, ...withIcon('gift', `${giftWho(g)}이에요.`)),
        g.msg ? h('p', { class: 'note', text: `“${chars(g.msg, 40)}”${g.from ? ` · ${chars(g.from, 12)}` : ''}` }) : null,
        mine ? h('p', { class: 'note', text: '내가 건 선물 전광판이에요. 응원은 다른 사람이 보낼 수 있어요.' })
          : h('p', { class: 'note', text: `응원하면 응원 포인트 +${PAY.cheer.base} · 오늘 할 일 '전광판 응원'에도 들어가요` }),
        mine ? null : h('div', { class: 'chips' }, ...CHEER_PHRASES.map((text, i) => h('button', { type: 'button', text, onclick: () => hooks.cheerGift?.(g.id, slotId, i + 1) }))),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn primary', text: '선물 보기', onclick: () => { closeSheet(); hooks.openGiftPage?.(g.id); } }),
          h('button', { type: 'button', class: 'btn ghost', text: '이 전광판 보기', onclick: () => { closeSheet(); hooks.focusShot?.(slotId); } }),
          h('button', { type: 'button', class: 'btn ghost', text: '이 자리에 걸기', onclick: () => openBillboard(slotId) })),
      );
    }, true);
  }
  // Photo review results main.js told this session (photoNews), by slot: { kind: 'on' | 'off' | 'down' | 'lost', text }.
  // The billboard sheet keeps the last one on that board's photo row until a new photo is sent.
  const photoTold = new Map();
  function photoNews(slot, kind, text) {
    if (!slot || !text) return;
    photoTold.set(String(slot), { kind: String(kind || ''), text: String(text) });
  }
  // from: claim_start's origin for this claim form ('sheet', 'sheet_tool' from the tool while already holding a board, 'wizard' from the wizard's
  // 전광판 고르기). It goes out only when the sheet opens to light a board this visitor does not hold (growth.js sheetStarts): not to edit or
  // relight my own, not on someone else's lit board, not inside a wizard flow that already sent one.
  let photoAsk = ''; // a slot whose billboard sheet should open on its 사진 광고 fold (내 전광판 › 사진도 걸 수 있어요)
  function openBillboard(slotId = '', zone = '', from = 'sheet') {
    if (isPrimeSlot(slotId)) { teamUi().openPrime(slotId); return; } // 명당: never a claim form
    hooks.refreshWorld?.();
    let slot = slotId || 'STREET_1';
    if (sheetStarts({ slot: slotId, board: slotId ? boardById(slotId) : null, me: hooks.actorId?.() || '', now: Date.now(), from })) {
      const start = claimStart({ slot, free: false }, from); if (start) trackEvent('claim_start', start); }
    openSheet(['board', '전광판 걸기'], '72시간', (host) => {
      const meSheet = sheet; // a late answer must not close a sheet opened after this one
      const badgeEl = host.parentElement?.querySelector('.badge');
      const paintBadge = () => {
        if (!badgeEl) return;
        const b = boardById(slot);
        const mineLive = !!(b?.holder_id && b.holder_id === hooks.actorId() && boardActive(b));
        badgeEl.textContent = !slotOpen(world.billboards, slot) ? '곧 열림' : !b?.holder_id ? '빈 칸' : !boardActive(b) ? (b.holder_id === hooks.actorId() ? '불 꺼짐' : '기간 끝남') : mineLive ? '내 것' : '걸려 있음';
      };
      const canvas = makeCanvas(1024, 576);
      const seg = h('div', { class: 'seg' });
      const slotOption = (id) => {
        const b = boardById(id);
        const mineRow = b?.holder_id && b.holder_id === hooks.actorId();
        if (!slotOpen(world.billboards, id)) return `${slotName(id)} · 곧 열려요`;
        const who = !b?.holder_id ? '비어 있음' : !boardActive(b) ? (mineRow ? '불 꺼짐' : `기간 끝남 · ${b.holder_name || '익명'}`) : mineRow ? '내 것' : `${b.holder_name || '익명'} · ${fmtLeft(lightLeft(b))} 남음`;
        return `${slotName(id)} · ${who}`;
      };
      const pick = h('select', { class: 'input slot-pick', 'aria-label': '전광판 자리' });
      let slotLock = 0;
      pick.addEventListener('change', () => {
        if (slotLock) return;
        choose(pick.value);
        sfx.click();
      });
      const stHolder = h('b'), stBid = h('b', { class: 'gold' }), stProt = h('b'), stScore = h('b', { class: 'gold' }), stStreak = h('b', { class: 'gold' });
      const chainNote = h('p', { class: 'note' });
      const relightBtn = h('button', { class: 'btn ghost', type: 'button', text: '불 켜기', hidden: true });
      // The holder's own tools: the report since the claim, and a QR of the board's share page for the shop counter.
      const ownRow = h('div', { hidden: true, style: { gridColumn: '1 / -1', display: 'flex', gap: '8px', flexWrap: 'wrap' } },
        h('button', { class: 'btn ghost', type: 'button', onclick: () => openAdReport(slot) }, ...withIcon('chart', '내 전광판 리포트')),
        h('button', { class: 'btn ghost', type: 'button', text: 'QR 코드 받기', onclick: () => openAdQr(slot) }));
      const emojiIn = h('input', { class: 'input', maxLength: 4, 'aria-label': '이모지' });
      const emo = h('div', { class: 'emo' });
      const themes = h('div', { class: 'themes', role: 'group', 'aria-label': '배경' });
      const inks = h('div', { class: 'swatches', role: 'group', 'aria-label': '글자색' });
      const inkIn = h('input', { type: 'color', 'aria-label': '글자색 직접 선택' });
      const lines = [0, 1, 2].map(i => h('input', { class: 'input', maxLength: 16, placeholder: ['메인 문구 (16자)', '둘째 줄 (16자)', '셋째 줄 (16자)'][i], 'aria-label': ['첫째 줄', '둘째 줄', '셋째 줄'][i] }));
      const urlIn = h('input', { class: 'input', type: 'url', placeholder: 'https://threads.net/...', 'aria-label': '연결할 링크', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' });
      // Inline errors: one line under the field or button they are about (the same class as the sign-in sheet's).
      const errLine = () => h('p', { class: 'note login-err', role: 'alert', hidden: true });
      const linesErr = errLine(), toErr = errLine(), urlErr = errLine(), goErr = errLine();
      const say = (el, text) => { el.textContent = text || ''; el.hidden = !text; };
      const hush = () => { for (const el of [linesErr, toErr, urlErr, goErr]) say(el, ''); };
      const urlField = h('div', { class: 'field' }, h('label', null, '외부 링크'), urlIn, h('p', { class: 'note', text: '인스타·스레드·유튜브·스마트스토어 https 주소만 저장돼요.' }), urlErr);
      const bidIn = h('input', { class: 'input tnum', type: 'number', min: '1', step: '10', 'aria-label': '가격', hidden: true }); // the fixed price (the Worker sets it again)
      const balance = h('div', { class: 'balance' });
      const go = h('button', { class: 'btn primary cta', type: 'button' });
      const state = { theme: 'cyber_navy', ink: '#ffffff', emoji: '🔥', capY: 72, gift: false };
      const toName = h('input', { class: 'input', maxLength: 12, placeholder: '받는 사람 이름', 'aria-label': '받는 사람' });
      const capIn = h('input', { type: 'range', class: 'range', min: '12', max: '88', value: '72', 'aria-label': '사진에서 글자 높이' });
      const capLabel = h('b', { class: 'tnum', text: '글자 아래쪽' });
      const capWord = (n) => n < 40 ? '글자 위쪽' : n > 60 ? '글자 아래쪽' : '글자 가운데';
      const capRow = h('div', { class: 'rangerow', hidden: true, style: { marginTop: '8px' } }, h('span', { text: '사진에서 글자 높이' }), capIn, capLabel);
      // Photo ad: only the current holder may submit; the crop is re-encoded here so EXIF never leaves the device.
      const pic = { img: null, w: 0, h: 0, zoom: 1, cx: 0.5, cy: 0.5, prev: makeCanvas(1280, 720) };
      const photoBox = h('div', { class: 'photo-card' });
      // 사진 광고 was found only by scrolling to the last fold (866px down upright, audit 중11). The holder of the board gets one
      // line at the top of the right column that opens that fold and brings it into view; nobody else sees it, and the
      // first-time wizard is not longer for it.
      const photoTip = h('button', { class: 'linkbtn bb-photo-tip', type: 'button', hidden: true, onclick: () => {
        const fold = photoBox.closest('details');
        if (!fold) return;
        fold.open = true;
        const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        requestAnimationFrame(() => { try { fold.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); } catch { /* old browsers: the fold is open */ } });
        photoBox.classList.remove('flash');
        void photoBox.offsetWidth;
        photoBox.classList.add('flash');
      } }, ...withIcon('camera', '사진도 걸 수 있어요 · 사진 광고 열기'));
      const photoFile = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true });
      const zoomIn = h('input', { type: 'range', min: '1', max: '4', step: '0.01', value: '1', 'aria-label': '사진 확대' });
      const agree = h('input', { type: 'checkbox' });
      const photoGo = h('button', { class: 'btn ghost cta', type: 'button' });
      const photoErr = errLine();
      const holds = (b) => {
        if (!b?.holder_id || b.holder_id !== hooks.actorId()) return false;
        const until = b.lit_until || b.expires_at;
        return !until || new Date(until).getTime() > Date.now();
      };
      relightBtn.addEventListener('click', async () => {
        relightBtn.disabled = true;
        try {
          const beforeUntil = boardById(slot)?.lit_until || boardById(slot)?.expires_at;
          const data = await hooks.relight?.(slot);
          const days = Math.max(0, Math.floor(Number(data?.lit_days) || 0));
          stStreak.textContent = days > 0 ? `${days}일째` : '';
          if (stStreak.parentElement) stStreak.parentElement.hidden = !(days > 0);
          note(data?.lit_until && beforeUntil && new Date(data.lit_until).getTime() <= new Date(beforeUntil).getTime() + 60000
            ? `오늘은 이미 켰어요. ${fmtLeft(lightLeft({ lit_until: data.lit_until, holder_id: 'x' }))} 남음`
            : `72시간 연장. ${fmtLeft(lightLeft({ lit_until: data.lit_until || beforeUntil, holder_id: 'x' }))} 남음`, 'ok');
        } catch (e) {
          note(e?.message || '불을 켜지 못했어요', 'err');
        }
        relightBtn.disabled = false;
        fillStats();
        renderPhoto(true);
        refreshBid();
      });

      const data = () => ({
        slot_id: slot, emoji: chars(emojiIn.value || state.emoji, 4) || '🔥', bg_theme: state.theme, text_color: state.ink,
        line1: state.gift ? chars('To. ' + toName.value.trim(), 16) : chars(lines[0].value, 16), line2: chars(lines[1].value, 16), line3: chars(lines[2].value, 16),
        caption_y: state.capY,
        holder_name: hooks.nick(), holder_id: 'preview',
      });
      const drawCrop = (c) => {
        const g = c.getContext('2d'), W = c.width, H = c.height, iw = pic.w, ih = pic.h;
        const s = Math.max(W / iw, H / ih) * pic.zoom, sw = W / s, sh = H / s;
        pic.cx = Math.min(1 - sw / iw / 2, Math.max(sw / iw / 2, pic.cx));
        pic.cy = Math.min(1 - sh / ih / 2, Math.max(sh / ih / 2, pic.cy));
        g.fillStyle = '#000';
        g.fillRect(0, 0, W, H);
        g.drawImage(pic.img, pic.cx * iw - sw / 2, pic.cy * ih - sh / 2, sw, sh, 0, 0, W, H);
      };
      let raf = 0;
      const paint = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const b = boardById(slot);
          const mine = holds(b);
          let photo = null;
          if (mine && pic.img && b?.photo_status !== 'pending') { drawCrop(pic.prev); photo = pic.prev; }
          else if (boardActive(b) && b.photo_status === 'approved' && b.photo_id) {
            photo = photoReady(b.photo_id);
            if (!photo) boardPhoto(b.photo_id).then((img) => { if (img && boardById(slot)?.photo_id === b.photo_id) paint(); });
          }
          // Someone else's dark slot shows the plaza notice. My dark slot shows the ad that comes back when I relight.
          const mineNow = !!(b?.holder_id && b.holder_id === hooks.actorId?.());
          const shown = state.gift || drafting || (mine && pic.img) ? data() : (b?.holder_id ? b : (hooks.boardView?.(slot) || data()));
          paintBillboard(canvas, shown, { ticker: !state.gift && mine && !drafting && boardActive(b) ? `👑 ${hooks.nick()}님의 광고가 지금 타임스퀘어에 송출됩니다` : '', photo: state.gift || drafting ? null : photo, pending: !state.gift && !drafting && b?.photo_status === 'pending' });
          canvas.parentElement?.classList.toggle('cropping', mine && !!pic.img);
        });
      };
      let drafting = false;
      const fee = () => ({ S: 1000, B: 300, C: 100 })[tierOf(slot)];
      let photoBusy = false; // the 1 s refresh must not re-enable the button while the fee is being taken
      const refreshPhotoGo = () => {
        if (photoBusy) { photoGo.disabled = true; return; }
        const need = fee(), have = wallet.confirmed + wallet.pending;
        photoGo.disabled = !pic.img || !agree.checked || have < need;
        if (have < need) setIconText(photoGo, '', `사진 요금 ${money(need)} 포인트가 필요해요`);
        else if (!agree.checked) setIconText(photoGo, '', '아래 안내를 확인하고 체크해 주세요');
        else setIconText(photoGo, 'camera', `${money(need)} 포인트로 사진 검수 신청`);
      };
      let photoKey = '';
      const renderPhoto = (force) => {
        const b = boardById(slot), mine = holds(b), st = mine ? b.photo_status || '' : '';
        capRow.hidden = !(mine && (pic.img || st === 'approved' || st === 'pending'));
        photoTip.hidden = !mine || !!pic.img || st === 'approved' || st === 'pending';
        const key = [slot, mine, st, b?.photo_id || '', !!pic.img, photoTold.get(slot)?.text || ''].join('|');
        if (!force && key === photoKey) return;
        photoKey = key;
        if (mine && (pic.img || st)) photoBox.closest('details')?.setAttribute('open', ''); // my photo's state is not folded away
        const head = h('div', { class: 'ph-head' }, h('b', null, ...withIcon('camera', '사진 광고')),
          mine && st === 'pending' ? h('span', { class: 'ph-state', text: '검수 중' }) : mine && st === 'approved' ? h('span', { class: 'ph-state on', text: '송출 중' }) : null,
          h('span', { class: 'ph-fee', text: `${tierOf(slot)}급 +${money(fee())} 포인트` }));
        // The last review result told for this board (main.js photoNews), until a new photo is chosen.
        const told = photoTold.get(slot);
        const result = told && told.kind !== 'on' && st !== 'pending' && !pic.img ? h('div', { class: 'callout' }, icon('info'), ' ', told.text) : null;
        if (!mine) {
          const mineDark = b?.holder_id === hooks.actorId() && !boardActive(b);
          photoBox.replaceChildren(...[head, result, h('p', { class: 'note', text: mineDark
            ? '불이 꺼져 있어요. 불 켜기를 누르면 사진을 올릴 수 있어요.'
            : '사진은 운영자가 확인한 뒤 걸려요.' })].filter(Boolean));
          return;
        }
        if (st === 'pending') {
          photoBox.replaceChildren(head, h('div', { class: 'callout warn' }, icon('hourglass'), ' ', h('b', { text: '검수 중' }), ' — 운영자가 확인하면 바로 송출돼요. 거절되면 사진 요금은 전액 환불됩니다. 그동안은 글자 전광판으로 보여요.'));
          return;
        }
        const kids = [head];
        if (result) kids.push(result);
        if (st === 'approved' && !pic.img) kids.push(h('div', { class: 'callout ok' }, icon('checkCircle'), ' ', h('b', { text: '사진 송출 중' }), ' — 새 사진으로 바꾸면 요금이 다시 들고, 검수 동안은 글자 전광판으로 보여요.'));
        kids.push(h('button', { class: 'btn ghost', type: 'button', onclick: () => photoFile.click() }, ...withIcon('image', pic.img ? '다른 사진 고르기' : st === 'approved' ? '사진 바꾸기' : '사진 고르기')));
        if (!pic.img) kids.push(photoErr);
        if (pic.img) {
          kids.push(
            h('div', { class: 'ph-zoom' }, h('span', { text: '확대' }), zoomIn),
            h('p', { class: 'note', text: '미리보기를 드래그해서 사진 위치를 맞추세요. 문구 세 줄은 높이 슬라이더로 옮기고, 걸 때 함께 저장돼요.' }),
            h('label', { class: 'agree' }, agree, h('span', { text: '직접 찍었거나 사용 권리가 있는 사진이고, 다른 사람의 얼굴·연락처 같은 개인정보나 선정적·혐오 표현이 없어요.' })),
            photoGo, photoErr);
          refreshPhotoGo();
        } else {
          kids.push(h('p', { class: 'note', text: 'JPG·PNG 사진을 16:9로 잘라 올려요. 위치 정보(EXIF)는 지워지고, 운영자 확인 후 송출돼요. 거절되면 사진 요금은 환불되고, 전광판 기간이 끝나면 사진도 함께 내려가요.' }));
        }
        photoBox.replaceChildren(...kids);
      };
      photoFile.addEventListener('change', async () => {
        const f = photoFile.files?.[0];
        photoFile.value = '';
        if (!f) return;
        say(photoErr, '');
        if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 20e6) { say(photoErr, 'JPG·PNG·WEBP 사진만, 20MB 이하로 올려 주세요'); return; }
        const url = URL.createObjectURL(f);
        try {
          const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
          let src = img, w = img.naturalWidth, hh = img.naturalHeight;
          if (w < 320 || hh < 180) { say(photoErr, '사진이 너무 작아요. 가로 320px 이상인 사진을 골라 주세요'); return; }
          const m = Math.max(w, hh);
          if (m > 2560) {
            const c = makeCanvas(Math.round(w * 2560 / m), Math.round(hh * 2560 / m));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            src = c; w = c.width; hh = c.height;
          }
          Object.assign(pic, { img: src, w, h: hh, zoom: 1, cx: 0.5, cy: 0.5 });
          zoomIn.value = '1';
          agree.checked = false;
          renderPhoto(true);
          paint();
        } catch {
          say(photoErr, '이 사진은 열 수 없어요. JPG나 PNG로 올려 주세요');
        } finally {
          URL.revokeObjectURL(url);
        }
      });
      zoomIn.addEventListener('input', () => { pic.zoom = Number(zoomIn.value) || 1; paint(); });
      agree.addEventListener('change', refreshPhotoGo);
      let drag = null;
      canvas.addEventListener('pointerdown', (e) => {
        if (!pic.img || !holds(boardById(slot))) return;
        drag = { x: e.clientX, y: e.clientY };
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drag || !pic.img) return;
        const r = canvas.getBoundingClientRect(), s = Math.max(1280 / pic.w, 720 / pic.h) * pic.zoom;
        pic.cx -= (e.clientX - drag.x) / r.width * (1280 / s / pic.w);
        pic.cy -= (e.clientY - drag.y) / r.height * (720 / s / pic.h);
        drag = { x: e.clientX, y: e.clientY };
        paint();
      });
      const endDrag = () => { drag = null; };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('wheel', (e) => {
        if (!pic.img || !holds(boardById(slot))) return;
        e.preventDefault();
        pic.zoom = Math.min(4, Math.max(1, pic.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)));
        zoomIn.value = String(pic.zoom);
        paint();
      }, { passive: false });
      const encodePhoto = async () => {
        const [OW, OH] = tierOf(slot) === 'C' ? [800, 450] : [1280, 720];
        for (const scale of [1, 0.75]) {
          const c = makeCanvas(Math.round(OW * scale), Math.round(OH * scale));
          drawCrop(c);
          for (const q of [0.86, 0.78, 0.7, 0.62]) {
            const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', q));
            if (blob && blob.size <= 280000) return blob;
          }
        }
        return null;
      };
      photoGo.addEventListener('click', async () => {
        if (photoBusy || !pic.img || !agree.checked) return;
        photoBusy = true;
        photoGo.disabled = true;
        say(photoErr, '');
        setIconText(photoGo, '', '사진 보내는 중…');
        let failed = '';
        try {
          const blob = await encodePhoto();
          if (!blob) throw new Error('사진을 300KB 아래로 줄이지 못했어요. 다른 사진으로 시도해 주세요');
          const photo = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
          await hooks.submitPhoto({ slot_id: slot, photo });
          pic.img = null;
          agree.checked = false;
          photoTold.delete(slot);
          sfx.hit();
          note('사진을 보냈어요! 운영자가 확인하면 전광판에 송출됩니다', 'ok');
        } catch (e) {
          failed = e?.message || '사진을 보내지 못했어요';
        }
        photoBusy = false;
        renderPhoto(true);
        refreshPhotoGo();
        say(photoErr, failed);
        paint();
      });
      let placing = false; // a claim, edit or tribe claim is out: one request per tap
      const refreshBid = () => {
        paintBadge();
        if (!slotOpen(world.billboards, slot)) {
          go.disabled = true;
          setIconText(go, '', '곧 열려요');
          balance.replaceChildren(h('span', { text: SLOT_SOON }));
          return;
        }
        const b = boardById(slot) || { slot_id: slot };
        const price = floorOf(slot);
        bidIn.value = String(price);
        const have = wallet.confirmed + wallet.pending;
        const mine = b.holder_id && b.holder_id === hooks.actorId();
        const mineLive = boardActive(b) && mine;
        if (mine && !mineLive) {
          go.disabled = true;
          setIconText(go, '', '위쪽 불 켜기로 다시 72시간');
          return;
        }
        // No takeovers: someone else's lit board is theirs until its time runs out; a free board costs its fixed price for 72 h.
        const held = boardActive(b) && !mine;
        const extra = mineLive ? 0 : price;
        const after = have - extra;
        if (held) balance.replaceChildren(h('span', { text: '다른 사람이 걸어 둔 동안에는 아무도 걸 수 없어요. 기간이 끝나면 비어요.' }));
        else balance.replaceChildren(h('span', null, '보유 ', h('b', { text: `${money(have)} 포인트` })), h('span', null, mineLive ? '고친 뒤 ' : '건 뒤 ', h('b', { class: after < 0 ? 'neg' : '', text: `${after < 0 ? '-' : ''}${money(Math.abs(after))} 포인트` })));
        const short = have < extra;
        // While a claim is out, the 1 s refresh keeps the button off and the label on "…중".
        if (placing) { go.disabled = true; return; }
        go.disabled = held || short;
        const label = mineLive ? '문구 고치기' : `${money(price)} 포인트로 72시간 걸기`;
        setIconText(go, held ? 'lock' : '', held ? `${b.holder_name || '다른 사람'}님의 전광판 · ${fmtLeft(lightLeft(b))} 뒤에 비어요` : short ? '포인트가 부족해요' : label);
      };
      const fillStats = () => {
        const b = boardById(slot);
        const on = !!b?.holder_id;
        const active = boardActive(b);
        const ll = active ? lightLeft(b) : 0;
        const mineNow = b?.holder_id && b.holder_id === hooks.actorId?.();
        // Each cell says one thing in a few words, so nothing ends in "…" on a phone's two-column grid: who has it, the
        // price, the time (only here), and the streak cell only while there is a streak.
        stHolder.textContent = !on ? '비어 있음' : !active ? (mineNow ? '내 칸 · 불 꺼짐' : '기간 끝남') : mineNow ? '내 전광판' : `${b.holder_name || '익명'}님`;
        stBid.textContent = `${money(floorOf(slot))} 포인트`;
        stProt.textContent = !on ? '걸면 72시간' : !active ? (mineNow ? '켜면 72시간' : '걸면 72시간') : `${fmtLeft(ll)} 남음`;
        stProt.className = '';
        const days = Math.max(0, Math.floor(Number(b?.lit_days) || 0));
        stStreak.textContent = days > 0 ? `${days}일째` : '';
        if (stStreak.parentElement) stStreak.parentElement.hidden = !(days > 0);
        relightBtn.hidden = !mineNow;
        ownRow.hidden = !mineNow;
        stScore.textContent = `택시 ${Math.floor(Number(b?.views) || 0)} · 응원 ${Math.floor(Number(b?.cheers) || 0)} · 링크 ${Math.floor(Number(b?.clicks) || 0)}`;
        const boost = chainBoost(world.billboards, slot);
        chainNote.hidden = !boost;
        chainNote.textContent = boost ? `이 건물을 한 쪽이 다 가지고 있어요. 응원하면 +${BALANCE.cheerGroup} 포인트` : '';
        for (const o of pick.options) {
          const text = slotOption(o.value);
          if (o.text !== text) o.text = text;
        }
      };
      const placeEl = h('div', { class: 'place' });
      const paintPlace = () => {
        const card = hooks.slotCard?.(slot) || { title: slotName(slot), line: '위치를 불러오는 중' };
        placeEl.replaceChildren(
          h('div', { class: 'where' }, h('b', { text: card.title }), h('span', { text: card.line })),
          h('div', { class: 'go' },
            h('button', { class: 'btn ghost', type: 'button', text: '이 전광판 보기', onclick: () => { closeSheet(); hooks.focusShot?.(slot); } }),
            card.x != null ? h('button', { class: 'btn ghost', type: 'button', text: '길안내', onclick: () => goWaypoint({ x: card.x, z: card.z }, card.title) }) : null,
          ),
        );
      };
      const choose = (id) => {
        hush();
        slot = id;
        const b = boardById(id) || {};
        const keep = !!b.holder_id && b.holder_id === hooks.actorId?.(); // my own board's lines come back; someone else's run-out board starts blank
        state.theme = keep && THEMES[b.bg_theme] ? b.bg_theme : 'cyber_navy';
        state.ink = keep && isColor(b.text_color) ? b.text_color : '#ffffff';
        emojiIn.value = keep && b.emoji ? b.emoji : '🔥';
        for (const btn of emoRow.querySelectorAll('button')) btn.classList.toggle('on', btn.textContent === emojiIn.value);
        lines[0].value = keep ? (b.line1 || '') : '';
        lines[1].value = keep ? (b.line2 || '') : '';
        lines[2].value = keep ? (b.line3 || '') : '';
        pic.img = null;
        state.capY = Math.min(88, Math.max(12, Number(b.caption_y) || 72));
        capIn.value = String(state.capY);
        capLabel.textContent = capWord(state.capY);
        urlField.hidden = false;
        urlIn.value = keep ? (b.external_url || '') : '';
        drafting = false;
        bidIn.value = String(floorOf(id));
        slotLock++;
        pick.value = id;
        slotLock--;
        for (const c of themes.children) { c.classList.toggle('on', c.dataset.theme === state.theme); c.setAttribute('aria-pressed', String(c.dataset.theme === state.theme)); }
        for (const c of inks.querySelectorAll('.swatch')) { c.classList.toggle('on', c.dataset.ink === state.ink); c.setAttribute('aria-pressed', String(c.dataset.ink === state.ink)); }
        inkIn.value = state.ink;
        fillStats();
        refreshBid();
        paintPlace();
        renderPhoto(true);
        if (holds(b) && b.photo_status === 'approved') boardPhoto(b.photo_id).then(paint);
        if (state.gift) setGift(true);
        else paint();
        syncStickers();
      };
      let syncStickers = () => {};
      let stickers;
      const towerIds = []; // the main tower and the corners are prime screens: never in this sheet
      const hotIds = Array.from({ length: STREET_N }, (_, i) => 'STREET_' + (i + 1));
      const cheapIds = Array.from({ length: 18 }, (_, i) => 'PLOT_' + (i + 1));
      const tipsEl = h('div', { class: 'rows' });
      const pickNote = h('p', { class: 'note', text: '비었거나 기간이 끝난 칸만 걸 수 있어요.' });
      const tips = () => {
        const me = hooks.actorId?.();
        const have = wallet.confirmed + wallet.pending;
        const scored = [];
        for (const id of [...towerIds, ...hotIds, ...cheapIds]) {
          if (!slotOpen(world.billboards, id)) continue;
          const b = boardById(id);
          // Free (or run out) boards I can afford, the dearer first: nobody's lit board is offered.
          if (boardActive(b)) continue;
          const min = floorOf(id);
          const score = min <= have ? 30 + Math.min(40, min / 10) : 1;
          scored.push({ id, score });
        }
        scored.sort((a, b) => b.score - a.score);
        return scored.slice(0, 4).map((r) => r.id);
      };
      const showZone = (zone, focus) => {
        for (const b of seg.children) { b.classList.toggle('on', b.dataset.tier === zone); b.setAttribute('aria-pressed', String(b.dataset.tier === zone)); }
        const mineIds = myBoards().map((b) => b.slot_id);
        const ids = (zone === 'pick' ? tips() : zone === 'tower' ? towerIds : zone === 'hot' ? hotIds : zone === 'cheap' ? cheapIds : mineIds).filter((id) => slotOpen(world.billboards, id));
        const list = ids.length ? ids.slice() : ['STREET_1'];
        if (focus && !list.includes(focus)) list.unshift(focus);
        const next = focus && list.includes(focus) ? focus : list.includes(slot) ? slot : list[0];
        tipsEl.replaceChildren(...(zone === 'pick' ? list.map((id) => h('button', { class: 'chip', type: 'button', onclick: () => choose(id) }, ...withIcon('target', slotOption(id)))) : []));
        pickNote.hidden = zone !== 'pick';
        slotLock++;
        pick.replaceChildren(...list.map((id) => h('option', { value: id, text: slotOption(id) })));
        choose(next);
        slotLock--;
      };
      for (const [t, label] of [['pick', '빈 자리'], ['hot', '중심가'], ['cheap', '입문'], ['mine', '내 것']]) {
        const b = h('button', { type: 'button', text: label, onclick: () => showZone(t) });
        b.dataset.tier = t;
        seg.append(b);
      }
      const emoRow = h('div', { class: 'emo-row' });
      const pickEmoji = (g) => {
        emojiIn.value = g;
        state.emoji = g;
        for (const b of emoRow.querySelectorAll('button')) b.classList.toggle('on', b.textContent === g);
        drafting = true;
        paint();
      };
      emoRow.append(
        ...EMOJI_SETS[0][1].map((g) => h('button', { type: 'button', text: g, class: g === state.emoji ? 'on' : '', onclick: () => pickEmoji(g) })),
        emojiIn,
      );
      emo.append(emoRow);
      for (const [key, th] of Object.entries(THEMES)) {
        const b = h('button', { type: 'button', class: 'theme', text: th.label, style: { background: `linear-gradient(135deg, ${th.swatch[0]}, ${th.swatch[1]} 55%, ${th.swatch[2]})` }, onclick: () => { state.theme = key; drafting = true; for (const c of themes.children) c.classList.toggle('on', c === b); paint(); } });
        b.dataset.theme = key;
        b.hidden = !!th.gift;
        themes.append(b);
      }
      for (const c of INK) {
        const b = h('button', { type: 'button', class: 'swatch', 'aria-label': swatchName(c), title: swatchName(c), style: { background: c, color: c }, onclick: () => { state.ink = c; inkIn.value = c; drafting = true; for (const s of inks.querySelectorAll('.swatch')) s.classList.toggle('on', s === b); paint(); } });
        b.dataset.ink = c;
        inks.append(b);
      }
      inks.append(inkIn);
      inkIn.addEventListener('input', () => { state.ink = inkIn.value; drafting = true; for (const s of inks.querySelectorAll('.swatch')) s.classList.remove('on'); paint(); });
      const giftTags = ['#스레드 품앗이', '#유튜브 대박', '#오늘생일', '#소원명당'];
      const tagRow = h('div', { class: 'chips' }, ...giftTags.map((tag) => h('button', { type: 'button', text: tag, onclick: () => { lines[1].value = chars(`${lines[1].value} ${tag}`.trim(), 16); paint(); } })));
      const toField = h('div', { class: 'field', hidden: true }, h('label', null, '받는 사람'), toName, toErr);
      const setGift = (on) => {
        state.gift = on;
        wishBtn.classList.toggle('on', !on);
        giftBtn.classList.toggle('on', on);
        wishBtn.setAttribute('aria-pressed', String(!on));
        giftBtn.setAttribute('aria-pressed', String(!!on));
        toField.hidden = !on;
        lines[0].hidden = on;
        for (const c of themes.children) c.hidden = on ? !THEMES[c.dataset.theme]?.gift : !!THEMES[c.dataset.theme]?.gift;
        const first = [...themes.children].find((c) => !c.hidden);
        if (first) first.click();
      };
      const wishBtn = h('button', { type: 'button', class: 'on', text: '내 소원 걸기', onclick: () => setGift(false) });
      const giftBtn = h('button', { type: 'button', text: '선물하기', onclick: () => setGift(true) });
      toName.addEventListener('input', () => { drafting = true; paint(); });
      for (const i of [emojiIn, ...lines]) i.addEventListener('input', () => { drafting = true; paint(); refreshBid(); });
      capIn.addEventListener('input', () => { state.capY = Number(capIn.value); capLabel.textContent = capWord(state.capY); paint(); });

      const placeBoard = async (mode) => {
        if (placing) return;
        hush();
        if (!slotOpen(world.billboards, slot)) { say(goErr, SLOT_SOON); return; }
        const b = boardById(slot) || { slot_id: slot };
        if (b.holder_id === hooks.actorId?.() && !boardActive(b)) {
          say(goErr, '불 켜기로 다시 72시간을 이을 수 있어요');
          return;
        }
        const mineLive = boardActive(b) && b.holder_id === hooks.actorId?.();
        if (mineLive) mode = 'edit';
        if (boardActive(b) && !mineLive) { say(goErr, `${b.holder_name || '다른 사람'}님이 걸어 둔 전광판이에요. ${fmtLeft(lightLeft(b))} 뒤에 비어요`); return; }
        const bid = mode === 'edit' ? Math.max(0, Number(b.current_bid) || 0) : floorOf(slot);
        const have = wallet.confirmed + wallet.pending;
        const extra = mode === 'edit' ? 0 : bid;
        if (state.gift && !toName.value.trim()) { say(toErr, '받는 사람 이름을 적어 주세요'); toName.focus(); return; }
        const draft = data();
        // A blank board is never posted (it would spend the free slot or the coins on nothing). Editing a board that shows
        // a photo may clear the caption: the photo is the ad.
        const photoOn = b.photo_status === 'approved' || b.photo_status === 'pending';
        if (linesFault(draft.line1, draft.line2, draft.line3) === 'empty' && !(mode === 'edit' && photoOn)) {
          say(linesErr, LINES_ERR.empty);
          lines[0].focus();
          return;
        }
        if (blockedText(draft.line1) || blockedText(draft.line2) || blockedText(draft.line3) || blockedText(hooks.nick?.())) {
          say(linesErr, '그 문구는 올릴 수 없어요');
          return;
        }
        let link = urlIn.value.trim();
        if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
        if (link) {
          const kept = allowedLink(link);
          if (!kept) {
            more.open = true; // the link box lives in the folded block
            say(urlErr, '인스타, 스레드, 유튜브, 스마트스토어 주소만 저장됩니다');
            urlIn.focus();
            return;
          }
          link = kept;
        }
        if (have < extra) {
          say(goErr, `포인트가 부족해요. 지금 ${money(have)}, ${money(extra)} 필요`);
          refreshBid();
          return;
        }
        placing = true;
        go.disabled = true;
        setIconText(go, '', mode === 'edit' ? '고치는 중…' : '거는 중…');
        try {
          const d = data();
          const payload = { slot_id: slot, bid, line1: d.line1, line2: d.line2, line3: d.line3, caption_y: d.caption_y, emoji: d.emoji, bg_theme: d.bg_theme, text_color: d.text_color, external_url: link };
          if (mode === 'edit') payload.mode = mode;
          const res = await hooks.claim(payload);
          if (res?.review_id) {
            placing = false;
            if (sheet === meSheet) closeSheet();
            return;
          }
        } catch (e) {
          placing = false;
          const msg = e?.message || '전광판을 걸지 못했어요';
          go.disabled = false;
          refreshBid();
          say(goErr, msg);
          if (sheet !== meSheet) note(msg, 'err'); // the sheet was closed while the claim was out
          return;
        }
        placing = false;
        const giftName = state.gift ? toName.value.trim() : '';
        if (sheet === meSheet) closeSheet();
        sfx.jackpot();
        note(mode === 'edit' ? '문구를 고쳤어요' : giftName ? `${giftName}님 선물을 걸었습니다` : '전광판에 등록됐습니다', 'ok');
        if (mode === 'edit') return;
        hooks.giftPop?.(slot);
        showProof(slot, giftName);
      };
      // Less on the first screen (the owner, 2026-11-28: too many items, colours only after scrolling): the preview with the
      // slot, the three lines, 배경 and 글자색 in reach of the thumb, and the one 걸기 button. The rest is folded: 이모지,
      // 링크 and the gift mode, the slot tabs, place and numbers (자리 정보), the photo ad and stickers.
      const more = h('details', { class: 'more bb-more' },
        h('summary', { text: '이모지 · 링크 · 선물 문구' }),
        h('div', { class: 'seg' }, wishBtn, giftBtn),
        tagRow,
        h('div', { class: 'field' }, h('label', null, '이모지'), emo),
        urlField);
      go.addEventListener('click', () => placeBoard('claim'));
      for (const i of lines) i.addEventListener('input', () => say(linesErr, ''));
      toName.addEventListener('input', () => say(toErr, ''));
      urlIn.addEventListener('input', () => say(urlErr, ''));
      const timer = setInterval(() => {
        fillStats();
        refreshBid();
        const key = photoKey;
        renderPhoto();
        if (photoKey !== key) paint();
        if (pic.img) refreshPhotoGo();
      }, 1000);
      const goBox = h('div', { class: 'bb-go' }, relightBtn, go, balance, goErr, bidIn);
      const look = h('div', { class: 'bb-look' }, h('div', { class: 'screen' }, canvas), pick);
      const mainBox = h('div', { class: 'bb-main' },
        toField,
        h('div', { class: 'lines', role: 'group', 'aria-label': '전광판 문구' }, ...lines), linesErr,
        h('div', { class: 'bb-style' },
          themes,
          inks));
      // A phone on its side (two columns): 걸기 sits under the preview in the left column, which stays in view, so it no
      // longer lies over 배경 and 글자색 at the bottom of the right column (2026-11-29 audit 상5). Upright it follows the colours.
      const wide = typeof matchMedia === 'function' ? matchMedia('(max-height: 520px) and (min-width: 640px)') : null;
      const placeGo = () => { if (wide?.matches) { if (goBox.parentElement !== look) look.append(goBox); } else if (goBox.previousElementSibling !== mainBox) mainBox.after(goBox); };
      wide?.addEventListener?.('change', placeGo);
      host.append(h('div', { class: 'grid2 bb' },
        // The preview and the slot stay in view (sticky) while the lines and colours change it; 걸기 comes right after the colours
        // and sticks to the bottom of the scroller while the folds below are open (index.html "Billboard sheet").
        look,
        h('div', { class: 'bb-right' },
        photoTip,
        mainBox,
        goBox,
        h('div', { class: 'bb-rest' },
          ownRow,
          more,
          h('details', { class: 'more bb-place' },
            h('summary', { text: '자리 정보 · 다른 칸 고르기' }),
            pickNote, tipsEl, seg, placeEl,
            h('div', { class: 'holder' },
              h('div', { class: 'stat' }, h('small', { text: '지금' }), stHolder),
              h('div', { class: 'stat' }, h('small', { text: '가격' }), stBid),
              h('div', { class: 'stat' }, h('small', { text: '기간' }), stProt),
              h('div', { class: 'stat', hidden: true }, h('small', { text: '연속' }), stStreak),
              h('div', { class: 'stat', style: { gridColumn: '1 / -1' } }, h('small', { text: '반응' }), stScore),
              chainNote)),
          // The photo ad keeps its review state in its head (검수 중 / 송출 중); the 60 s takeover lives in VIP.
          h('details', { class: 'more bb-photo' },
            h('summary', { text: '사진 광고 · 네온 스티커' }),
            photoBox, capRow, photoFile,
            (stickers = stickerBox(() => slot))),
        )),
      ));
      showZone(zone && zone !== 'tower' ? zone : (slotId ? (String(slotId).startsWith('STREET_') ? 'hot' : 'cheap') : 'pick'), slotId || undefined);
      placeGo();
      if (photoAsk) { const ask = photoAsk === slot; photoAsk = ''; if (ask) setTimeout(() => photoTip.click(), 0); } // opened from 내 전광판's 사진 line
      fontsReady('타임스퀘어 전광판 걸기 ' + hooks.nick()).then(paint);
      return () => { clearInterval(timer); cancelAnimationFrame(raf); wide?.removeEventListener?.('change', placeGo); };
    }, false, 'bill');
  }
  // The holder's report (GET /rt/ad-report through hooks.adReport). Only real counts since this holder's claim; no estimates.
  function openAdReport(slot) {
    openSheet(['chart', '내 전광판 리포트'], slotName(slot), (host) => {
      const body = h('div', null, h('p', { class: 'note', text: '불러오는 중…' }));
      const copyBox = h('div', { class: 'manual-copy', hidden: true });
      const share = h('button', { class: 'btn gold', type: 'button', text: '이 전광판 링크 공유하기', onclick: async () => {
        if (await sendLink({ kind: 'invite', url: cardUrl(slot), native: true, into: copyBox }) === 'copied') note('링크를 복사했어요', 'ok', null, { key: 'copied' });
      } });
      host.append(body, share, copyBox, h('button', { class: 'btn ghost', type: 'button', text: '전광판으로 돌아가기', onclick: () => { if (!backTo('전광판 걸기')) openBillboard(slot); } }));
      let alive = true;
      const md = (day) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;
      const render = (r) => {
        const s = adSums(r.days, r.today), bars = adBars(r.days, r.today, r.since), top = Math.max(1, ...bars.map((b) => b.n));
        const cell = (text, head) => h(head ? 'small' : 'b', { class: head ? '' : 'tnum', text: String(text), style: { textAlign: head ? 'left' : 'right' } });
        const rows = [['', '오늘', '7일', '14일'], ['택시 손님', s.today.views, s.d7.views, s.d14.views], ['응원', s.today.cheers, s.d7.cheers, s.d14.cheers], ['링크 방문', s.today.clicks, s.d7.clicks, s.d14.clicks], ['반응한 사람', s.today.people, s.d7.people, s.d14.people]];
        const table = h('div', { style: { display: 'grid', gridTemplateColumns: 'auto repeat(3, 1fr)', gap: '6px 12px', alignItems: 'baseline', marginTop: '6px' } },
          ...rows.flatMap((row, i) => row.map((v, j) => (i === 0 ? h('small', { text: v, style: { textAlign: j ? 'right' : 'left' } }) : j === 0 ? cell(v, true) : cell(money(v))))));
        const chart = h('div', { role: 'img', 'aria-label': `14일 동안 하루 반응 수: ${bars.map((b) => (b.before ? '-' : b.n)).join(', ')}`, style: { display: 'flex', alignItems: 'flex-end', gap: '3px', height: '96px', marginTop: '14px' } },
          ...bars.map((b) => h('div', { title: `${md(b.day)} · ${b.before ? '기록 전' : b.n}`, style: { flex: '1', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', height: '100%', minWidth: '0' } },
            h('div', { style: { width: '100%', height: b.before ? '2px' : b.n ? `${Math.max(4, Math.round(b.n / top * 72))}px` : '2px', borderRadius: '3px 3px 0 0', background: b.before ? 'var(--surface-2)' : b.n ? 'var(--accent)' : 'var(--muted)' } }),
            h('small', { class: 'tnum', text: String(Number(b.day.slice(8, 10))), style: { fontSize: '12px', marginTop: '3px', color: 'var(--muted)', opacity: b.before ? '.4' : '1' } }))));
        const kids = [table, chart, h('p', { class: 'note', text: `${md(kstDay(Date.parse(r.since)))}부터 센 숫자예요. 막대는 하루의 택시 손님·응원·링크 방문을 더한 수예요.` }),
          h('p', { class: 'note', text: '택시 손님은 이 전광판 앞에 내린 택시, 링크 방문은 포인트가 들어간 방문, 반응한 사람은 그날 셋 중 하나라도 한 계정 수예요. 사람 수는 하루마다 따로 세어 더해요.' })];
        if (s.d14.views + s.d14.cheers + s.d14.clicks < AD.small) kids.unshift(h('div', { class: 'callout warn', text: '아직 본 사람이 적어요. 링크를 공유하면 늘어요' }));
        body.replaceChildren(...kids);
      };
      Promise.resolve(hooks.adReport?.(slot)).then((r) => {
        if (!alive) return;
        if (!r?.ok || !Array.isArray(r.days)) throw new Error('리포트를 불러오지 못했어요. 잠시 뒤 다시 해 주세요.');
        render(r);
      }).catch((e) => { if (alive) body.replaceChildren(h('p', { class: 'note', text: e?.message || '리포트를 불러오지 못했어요' })); });
      return () => { alive = false; };
    }, true);
  }
  // A QR of the board's share page (/rt/card/<slot>) with the first line under it, as a PNG to print for the counter.
  function openAdQr(slot) {
    const url = cardUrl(slot), b = boardById(slot);
    openSheet('QR 코드', slotName(slot), (host) => {
      let qr = null; try { qr = qrEncode(url); } catch { qr = null; }
      if (!qr) { host.append(h('p', { class: 'note', text: 'QR 코드를 만들지 못했어요' })); return; }
      const caption = chars(String(b?.line1 || '').trim(), 16) || slotName(slot);
      const canvas = paintQr(makeCanvas(1, 1), qr, { scale: 16, caption, sub: '찍으면 타임스퀘어의 이 전광판으로 가요' });
      Object.assign(canvas.style, { display: 'block', width: '100%', maxWidth: '300px', margin: '6px auto 0', borderRadius: '10px', background: '#fff', imageRendering: 'pixelated' });
      canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `${slotName(slot)} 전광판으로 가는 QR 코드`);
      const save = h('button', { class: 'btn gold', type: 'button', text: 'PNG로 저장', onclick: () => {
        canvas.toBlob((blob) => {
          if (!blob) { note('저장하지 못했어요', 'err'); return; }
          const a = document.createElement('a'), href = URL.createObjectURL(blob);
          a.href = href; a.download = `wishboard-qr-${slot}.png`; a.click();
          setTimeout(() => URL.revokeObjectURL(href), 4000);
        }, 'image/png');
      } });
      host.append(canvas, h('p', { class: 'note', text: '계산대 옆에 붙여 두세요. 휴대폰 카메라로 찍으면 이 전광판 앞으로 바로 와요.' }), h('p', { class: 'note', text: url }), save,
        h('button', { class: 'btn ghost', type: 'button', text: '전광판으로 돌아가기', onclick: () => { if (!backTo('전광판 걸기')) openBillboard(slot); } }));
    }, true);
  }

  function openPlot(plotId) {
    const id = Number(plotId);
    const slot = PLOT_SLOTS[id - 1];
    if (!slot) return;
    // Where it is in words a walker uses: the k-th pair from the entrance, east (left when walking in) or west.
    openSheet(['building', `${id}번 토지`], `위시 스트리트 · 입구에서 ${Math.ceil(id / 2)}번째 · ${slot.side === 'E' ? '왼쪽' : '오른쪽'}`, (host) => {
      const plot = plotById(id) || { plot_id: id, level: 0, price: 500, theme_color: '#00ffcc' };
      const level = Math.max(0, Math.min(4, Number(plot.level) || 0));
      const mine = !!plot.owner_id && plot.owner_id === hooks.actorId();
      const owned = !!plot.owner_id;
      const price = Number(plot.price) || 500;
      const target = !owned ? Math.max(1, level) : Math.min(4, level + 1);
      const levels = h('div', { class: 'levels' }, ...LEVELS.map((L, i) => h('div', { class: `lv${i < level ? ' done' : ''}${i === level ? ' cur' : ''}${i === target && (mine || !owned) && level < 4 ? ' next' : ''}` }, levelImg(L), h('div', { class: 't', text: L.t }))));
      const signIn = h('input', { class: 'input', maxLength: 14, placeholder: '간판 이름 (14자)', 'aria-label': '간판 이름', value: plot.sign_text && plot.sign_text !== '분양 대기중' && plot.sign_text !== '빈 땅' ? plot.sign_text : `${hooks.nick()}네 가게` });
      let color = isColor(plot.theme_color) ? plot.theme_color : '#00ffcc';
      const prev = makeCanvas(512, 128);
      prev.className = 'signprev';
      const paint = () => paintNeonSign(prev, chars(signIn.value, 14) || '빈 땅', color, `PLOT ${id} · ${hooks.nick()}`);
      const sw = h('div', { class: 'swatches' });
      const colorIn = h('input', { type: 'color', value: color, 'aria-label': '네온 컬러 직접 선택' });
      for (const c of NEON) {
        const b = h('button', { type: 'button', class: `swatch${c === color ? ' on' : ''}`, style: { background: c, color: c }, 'aria-label': swatchName(c), title: swatchName(c), 'aria-pressed': String(c === color), onclick: () => { color = c; colorIn.value = c; for (const s of sw.querySelectorAll('.swatch')) { s.classList.toggle('on', s === b); s.setAttribute('aria-pressed', String(s === b)); } paint(); } });
        sw.append(b);
      }
      sw.append(colorIn);
      colorIn.addEventListener('input', () => { color = colorIn.value; for (const s of sw.querySelectorAll('.swatch')) s.classList.remove('on'); paint(); });
      signIn.addEventListener('input', paint);
      // Someone else's building is theirs for 30 days after its last purchase or upgrade (worker.js checks the same before the RPC).
      const holdMs = plot.updated_at ? new Date(plot.updated_at).getTime() + 30 * 86400000 - Date.now() : 0;
      const busy = owned && !mine && level > 0 && holdMs > 0;
      const holdLabel = holdMs > 86400000 ? `${plot.owner_name || '다른 사람'}님이 쓰는 땅 · ${Math.ceil(holdMs / 86400000)}일 뒤에 비어요` : `${plot.owner_name || '다른 사람'}님이 쓰는 땅 · ${Math.max(1, Math.ceil(holdMs / 3600000))}시간 뒤에 비어요`;
      const [labelIcon, label] = level >= 4 && mine ? ['building', '최고층 타워 완성!'] : mine ? ['arrowUp', `${LEVELS[target].t}로 증축 · ${money(price)} 포인트`] : busy ? ['lock', holdLabel] : owned ? ['building', `기간이 끝난 땅에 짓기 · ${money(price)} 포인트`] : ['building', `이 땅에 짓기 · ${money(price)} 포인트`];
      if (level >= 4 && mine) signIn.disabled = true;
      const go = h('button', { class: 'btn gold cta', type: 'button', disabled: (level >= 4 && mine) || busy });
      setIconText(go, labelIcon, label);
      const me = sheet; // a late answer must not close a sheet opened after this one
      go.addEventListener('click', async () => {
        if (blockedText(signIn.value) || blockedText(hooks.nick?.())) { note('그 간판은 올릴 수 없어요', 'err'); return; }
        if ((wallet.confirmed + wallet.pending) < price) { note(`포인트가 부족해요. 지금 ${money(wallet.confirmed + wallet.pending)}, ${money(price)} 필요`, 'err'); return; }
        go.disabled = true;
        setIconText(go, '', '짓는 중…');
        try {
          await hooks.buy({ plot_id: id, sign_text: chars(signIn.value, 14), theme_color: color });
          if (sheet === me) closeSheet();
          else setIconText(go, '', '다 지었어요'); // still open under another sheet: the button stays off, its price is the old one
          sfx.jackpot();
          note(mine ? '건물이 한 층 더 올라갔습니다!' : '이 땅의 주인이 되었습니다!', 'ok');
          (hooks.celebrateShot || hooks.focusShot)?.('PLOT_' + id);
          showProof('PLOT_' + id);
        } catch (e) {
          note(e?.message || '건물을 짓지 못했어요', 'err');
          go.disabled = false;
          setIconText(go, labelIcon, label);
        }
      });
      const board = boardById('PLOT_' + id);
      host.append(
        placeRow(slot),
        levels,
        h('div', { class: 'holder' },
          h('div', { class: 'stat' }, h('small', { text: '건물주' }), h('b', null, ...(owned ? withIcon('crown', `${plot.owner_name || '익명'}${linkedActor(plot.owner_id) ? ' ✓' : ''}${mine ? ' (나)' : ''}`) : ['주인 없음']))),
          h('div', { class: 'stat' }, h('small', { text: owned ? '다음 증축가' : '짓는 값' }), h('b', { class: 'gold', text: `${money(price)} 포인트` })),
          h('div', { class: 'stat' }, h('small', { text: '외벽 전광판' }), h('b', { text: boardActive(board) ? `광고 중 · ${board.holder_name || ''}` : (board?.holder_id ? `불 꺼짐 · ${board.holder_name || ''}` : '광고 모집 중') }))),
        h('button', { class: 'btn ghost', type: 'button', text: boardActive(board) ? '외벽 전광판 열기' : (board?.holder_id === hooks.actorId() ? '내 전광판 다시 켜기' : '외벽 전광판에 소원 걸기'), onclick: () => openAd('PLOT_' + id) }),
        h('div', { class: 'callout' }, h('b', null, ...withIcon('coin', '건물주 몫')), ' — 이 건물 외벽 전광판에 다른 사람이 전광판을 걸면 그 값의 ', h('b', { text: '50%' }), '가 건물주 지갑으로 들어가요.'),
        h('div', { class: 'field' }, h('label', null, '네온 간판', h('span', { text: level >= 4 && mine ? '최고층이라 간판은 고정이에요' : '미리보기 · 계약하면 광장에 붙어요' })), signIn, prev),
        h('div', { class: 'field' }, h('label', null, '네온 컬러'), sw),
        h('p', { class: 'note', text: '빈 땅이나, 마지막으로 짓거나 올린 지 30일이 지난 땅에만 지을 수 있어요.' }),
      );
      // 짓기 / 증축 is the footer (it was 885px down, under the sign and the colours, upright too). When the land cannot be
      // built on, the disabled button is grey, not amber (index.html "disabled is never amber", audit 하4).
      sheetFoot(host, go);
      paint();
      fontsReady(signIn.value).then(paint);
    }, true);
  }

  function openHub() {
    // The sheet is called what its tool button is called (내 건물). It was 황금 ATM · EXCHANGE behind a button named 내 건물 짓기.
    openSheet(['building', '내 건물'], null, (host) => {
      const plots = h('div', { class: 'plots' });
      const mineIds = new Set(myPlots().map(s => s.id));
      for (const s of PLOT_SLOTS) {
        const p = plotById(s.id);
        const lv = Math.max(0, Math.min(4, Number(p?.level) || 0));
        const col = isColor(p?.theme_color) && lv ? p.theme_color : null;
        const b = h('button', { type: 'button', class: `plot${mineIds.has(s.id) ? ' mine' : ''}`, title: p?.owner_name ? `${s.id}번 · ${p.owner_name}` : `${s.id}번 · 빈 땅`, style: col ? { borderColor: col, boxShadow: `inset 0 0 18px -8px ${col}` } : null, onclick: () => openPlot(s.id) },
          h('img', { src: LEVELS[lv].src, alt: LEVELS[lv].t, draggable: 'false' }), h('span', { class: 'n', text: String(s.id) }));
        plots.append(b);
      }
      const lotCenter = { x: LAYOUT.street.entry.x, z: LAYOUT.street.entry.z }; // the entrance of the lots' street
      const mine = myPlots();
      // 길안내 · 바로 가기 are the sheet's footer (바로 가기 was half off the screen on a phone on its side).
      const goRow = h('div', { class: 'row hub-go' },
        h('button', { class: 'btn ghost', type: 'button', onclick: () => goWaypoint(lotCenter, '위시 스트리트') }, ...withIcon('pin', '길안내')),
        h('button', { class: 'btn gold', type: 'button', onclick: () => goTeleport(lotCenter, '위시 스트리트') }, ...withIcon('bolt', '바로 가기')));
      const where = h('div', { class: 'place' },
        h('div', { class: 'where' },
          h('b', null, ...withIcon('pin', '토지는 위시 스트리트에 있어요'))),
        mine.length ? h('div', { class: 'mine' }, h('small', { text: '내 건물' }), ...mine.map(s => h('button', { class: 'chip-btn', type: 'button', onclick: () => goTeleport(plotFront(s), `내 건물(${s.id}번)`) }, icon('building'), ` ${s.id}번 `, icon('bolt')))) : null);
      host.append(
        h('div', { class: 'holder' },
          h('div', { class: 'stat' }, h('small', { text: '내 지갑' }), h('b', { class: 'gold', text: `${money(wallet.confirmed + wallet.pending)} 포인트` })),
          h('div', { class: 'stat' }, h('small', { text: '내 건물' }), h('b', { text: `${world.plots.filter(p => p.owner_id && p.owner_id === hooks.actorId()).length}채` })),
          h('div', { class: 'stat' }, h('small', { text: '내 전광판' }), h('b', { text: `${myBoards().length}개` }))),
        h('div', { class: 'hub', style: { marginTop: '14px' } },
          h('button', { type: 'button', onclick: () => openBillboard('') }, h('img', { class: 'big', src: 'icons/board.jpg?v=4', alt: '', draggable: 'false' }), h('h4', { text: '전광판 걸기' }), h('p', { text: '거리 전광판에 내 문구를 걸어요.' })),
          h('button', { type: 'button', onclick: () => openPlot(PLOT_SLOTS.find(s => !plotById(s.id)?.owner_id)?.id || 1) }, h('img', { class: 'big', src: LEVELS[4].src, alt: '', draggable: 'false' }), h('h4', { text: '내 건물 짓기 · 증축' }), h('p', { text: '텐트에서 타워까지 5단계.' }))),
        where,
        h('div', { class: 'field' }, h('label', null, '위시 스트리트 토지 현황', h('span', { text: '1~18번 · 번호를 눌러 상세 보기' })), plots),
      );
      sheetFoot(host, goRow);
    });
  }

  function openWalletInfo() {
    openSheet(['coin', '응원 포인트'], null, (host) => {
      const stat = (label, el) => h('div', { class: 'stat' }, h('small', { text: label }), el);
      // One figure: the total (the number in the HUD). What is still being settled shows as a second cell only while there
      // is some, and VIP 티켓 only while there is one (nothing spends a ticket yet).
      const waitEl = h('b', { class: 'tnum' }), sumEl = h('b', { class: 'gold tnum' }), ticketEl = h('b', { class: 'tnum' });
      const waitCell = stat('정산 중', waitEl), ticketCell = stat('VIP 티켓', ticketEl);
      // The compact phone HUD has no wallet chips: they are these rows at the top of the sheet, with the same labels and
      // the same taps (index.html shows .wal-quick only there). Each opens its sheet over this one.
      const quickRow = (chip, go) => h('button', { class: 'btn ghost', type: 'button', onclick: go }, h('span', { text: chip.dataset.row || chip.textContent }), icon('chevronRight'));
      const quick = h('div', { class: 'wal-quick' });
      const fillQuick = () => quick.replaceChildren(
        quickRow(todayBtn, () => openToday()),
        quickRow(holdBtn, () => openHolds()),
        quickRow(tribeBtn, () => openTribeSheet()),
        ...(protectLine.hidden ? [] : [h('button', { class: 'btn ghost wide', type: 'button', onclick: (e) => protectGo(e) }, h('span', { text: protectLine.textContent }), icon('chevronRight'))]),
      );
      const quickSig = () => [todayBtn, holdBtn, tribeBtn, protectLine].map((el) => (el.hidden ? '' : el.dataset.row || el.textContent)).join('|');
      let quickNow = '';
      const fill = () => {
        if (quickSig() !== quickNow) { quickNow = quickSig(); fillQuick(); }
        waitEl.textContent = `+${money(wallet.pending)} 포인트`;
        waitCell.hidden = !(wallet.pending > 0);
        sumEl.textContent = `${money(wallet.confirmed + wallet.pending)} 포인트`;
        const tickets = Math.max(0, Math.floor(Number(wallet.tickets) || 0));
        ticketEl.textContent = `${tickets}장`;
        ticketCell.hidden = !tickets;
      };
      fill();
      const timer = setInterval(fill, 1000);
      const info = hooks.walletInfo?.() || {};
      const refresh = h('button', { class: 'btn ghost cta', type: 'button' }, ...withIcon('refresh', '잔액 새로고침'));
      refresh.addEventListener('click', async () => {
        refresh.disabled = true;
        try {
          const ok = await hooks.refreshWallet?.();
          fill();
          note(ok === false ? '잔액을 불러오지 못했어요' : '잔액을 새로 불러왔어요', ok === false ? 'err' : 'ok');
        } catch (e) {
          note(e?.message || '잔액을 불러오지 못했어요', 'err');
        }
        refresh.disabled = false;
      });
      host.append(
        quick,
        h('div', { class: 'holder', style: { marginTop: 0 } }, stat('합계', sumEl), waitCell, ticketCell),
        // Two short lines stay in view (what the points are for, and that they are not sold or sent: the non-game rule is
        // said in place); the longer wording is folded under 자세히, as the terms say the same.
        h('p', { class: 'note', text: '전광판과 꾸미기에 써요. 출석·응원·관람으로 모아요.' }),
        h('p', { class: 'note', text: '돈으로 팔지 않고, 보낼 수도 없어요.' }),
        h('details', { class: 'more' }, h('summary', { text: '자세히' }),
          h('p', { class: 'note', text: '응원 포인트는 사고팔 수 없고, 다른 사람에게 넘기거나 모금할 수 없어요. 현금이나 경품으로 바꿀 수도 없어요. 붕어빵·댄스·택시 같은 놀이에는 포인트가 없어요.' })),
        refresh,
      );
      return () => clearInterval(timer);
    }, true);
  }

  function openFeed() {
    const items = [...feedRows.querySelectorAll('.f')];
    openSheet(['megaphone', '광장 소식'], null, (host) => {
      host.append(items.length
        ? h('div', { class: 'ranks board' }, ...items.map((n) => {
          const slot = n.dataset.slot || '';
          return h(slot ? 'button' : 'div', { type: slot ? 'button' : null, class: 'rank', text: n.textContent, onclick: slot ? () => { closeSheet(); hooks.focusShot?.(slot); } : null });
        }))
        : h('p', { class: 'note', text: '아직 소식이 없어요.' }));
    }, true);
  }
  // 오늘의 응원 팀: /rt/world's teams (today's leading teams by distinct supporters, teamsrv.js). A row opens that team's page.
  let liveSigNow = '';
  function paintLive() {
    if (newbieOn) return; // hidden by newcomer mode (#ui.newbie .liveboard): the first tick after graduation paints it
    const rows = (Array.isArray(world.teams) ? world.teams : []).slice(0, 5), mine = hooks.myTeamId?.() || '';
    const sig = JSON.stringify([rows.map((r) => [r.id, r.name, r.n]), mine]);
    if (sig === liveSigNow) return; // nothing changed: no DOM write
    liveSigNow = sig;
    const rankButtons = rows.length ? rows.map((r, i) => h('button', { type: 'button', class: 'rank' + (r.id === mine ? ' me' : ''), title: '팀 보기', onclick: () => teamUi().openTeam(r.id) },
      h('span', { class: 'n', text: String(i + 1) }),
      h('b', { text: String(r.name || '응원 팀') }),
      h('span', { class: 'pts tnum', text: money(Number(r.n) || 0) + '명' }))) : [h('button', { type: 'button', class: 'rank', onclick: () => openTribeSheet() }, h('b', { text: '오늘 응원한 팀이 아직 없어요 · 팀 보기' }))];
    rankRows.replaceChildren(...rankButtons);
  }
  let rankRefresh = null;
  let adRefresh = null;
  const TAG_RE = /#[0-9A-Za-z가-힣_]{1,16}/g;
  function liveBoards() {
    const now = Date.now();
    return world.billboards.filter((b) => {
      if (!b.holder_id) return false;
      const until = b.lit_until || b.expires_at;
      return !!(until && new Date(until).getTime() > now);
    });
  }
  function hotBoards() {
    return liveBoards()
      .map((b) => ({ ...b, heat: (Number(b.views) || 0) + (Number(b.cheers) || 0) }))
      .sort((a, b) => b.heat - a.heat);
  }
  function teamBoards() {
    const map = new Map();
    for (const b of world.billboards) {
      if (!b.holder_id) continue;
      const heat = (Number(b.views) || 0) + (Number(b.cheers) || 0);
      const tags = new Set([b.line1, b.line2, b.line3, b.holder_name].join(' ').match(TAG_RE) || []);
      for (const tag of tags) {
        const row = map.get(tag) || { tag, heat: 0, n: 0, slot: b.slot_id, best: -1 };
        row.heat += heat;
        row.n += 1;
        if (heat >= row.best) { row.slot = b.slot_id; row.best = heat; }
        map.set(tag, row);
      }
    }
    return [...map.values()].sort((a, b) => b.heat - a.heat || b.n - a.n).slice(0, 5);
  }
  function openRanks(start = 'today') {
    openSheet(['trophy', '응원 순위'], null, (host) => {
      const list = h('div', { class: 'ranks' });
      const note = h('p', { class: 'note' });
      const meEl = h('p', { class: 'note', hidden: true });
      let tab = ['today', 'rate', 'week', 'hot', 'new', 'team'].includes(start) ? start : 'today', gen = 0;
      const go = (slot) => { closeSheet(); hooks.focusShot?.(slot); };
      const linkBtn = (b) => {
        const url = /^https:\/\//.test(String(b.external_url || '')) ? b.external_url : '';
        return url ? h('button', { type: 'button', class: 'mini', text: '링크 열기', onclick: () => hooks.adClick?.(b.slot_id, url) }) : null;
      };
      const paint = () => {
        hooks.syncCrown?.();
        if (tab === 'today' || tab === 'rate' || tab === 'week') {
          // 응원 순위 (teamui.js): counted in people, never in points. A late answer for another tab is dropped.
          const my = ++gen; note.textContent = '';
          teamUi().rankInto(list, tab).then((text) => { if (my === gen) note.textContent = text || ''; });
          return;
        }
        gen++;
        if (tab === 'team') {
          const rows = teamBoards();
          list.replaceChildren(...(rows.length ? rows.map((r, i) => h('div', { class: 'rank' },
            h('span', { class: 'n', text: String(i + 1) }),
            h('b', { text: `${r.tag} · ${r.n}곳` }),
            h('span', { class: 'pts tnum', text: String(r.heat) }),
            h('button', { type: 'button', class: 'mini', text: '열기', onclick: () => openAd(r.slot) }),
            h('button', { type: 'button', class: 'mini', text: '보러가기', onclick: () => go(r.slot) }))) : [h('p', { class: 'note', text: '아직 해시태그가 없어요. 문구에 #스레드 처럼 넣어 보세요.' })]));
          note.textContent = '문구에 넣은 #태그예요. 메인 타워 지붕에는 가장 최근 밤 9시 주인공 팀의 이름이 떠요.';
          return;
        }
        // 전광판 (most cheers and taxi stops) and 새로 걸린 (plaza-account.js freshBoards: lit now by a person, most recently lit first): the same row.
        const fresh = tab === 'new', rows = fresh ? freshBoards(world.billboards, Date.now(), 10) : hotBoards().slice(0, 10);
        list.replaceChildren(...(rows.length ? rows.map((b, i) => h('div', { class: 'rank' },
          h('span', { class: 'n', text: String(i + 1) }),
          h('b', { text: [b.line1, b.line2, b.line3].map((s) => String(s || '').trim()).filter(Boolean).join(' · ') || b.holder_name || b.slot_id }),
          fresh ? null : h('span', { class: 'pts tnum', text: String(b.heat) }),
          h('button', { type: 'button', class: 'mini', text: '열기', onclick: () => openAd(b.slot_id) }),
          h('button', { type: 'button', class: 'mini', text: '보러가기', onclick: () => go(b.slot_id) }),
          linkBtn(b))) : [h('p', { class: 'note', text: '아직 켜진 전광판이 없어요.' })]));
        note.textContent = fresh ? '가장 최근에 새로 걸린 전광판부터 보여요.' : '응원 수와 택시가 선 횟수를 더합니다. 1위 전광판 위로 황금 빛기둥이 섭니다.';
      };
      const tabBtn = (id, text) => h('button', { type: 'button', class: id === tab ? 'on' : '', 'aria-pressed': String(id === tab), text, onclick: (e) => { tab = id; for (const c of e.currentTarget.parentElement.children) { c.classList.toggle('on', c === e.currentTarget); c.setAttribute('aria-pressed', String(c === e.currentTarget)); } paint(); } });
      rankRefresh = () => { if (tab === 'hot' || tab === 'new' || tab === 'team') paint(); }; // the world's 1 s refresh repaints only the board lists
      paint();
      // 광장 소식: the compact phone HUD has no live board, so its feed list opens from here (index.html .phone-only).
      const feedBtn = h('button', { class: 'btn ghost phone-only', type: 'button', onclick: () => openFeed() }, ...withIcon('megaphone', '광장 소식'));
      // Short tab names (인기 전광판 was cut and 해시태그 out of sight). On a touch screen the row scrolls sideways when six do not fit (index.html .seg).
      // The six tabs are two rows of three on an upright phone (index.html .rank-tabs): one sideways row cut 새로 걸린 and 태그
      // off, and 응원 팀 보기 is a quiet button, not an amber one standing over the list while it loads (audit 중13).
      host.append(h('div', { class: 'seg rank-tabs', role: 'group', 'aria-label': '순위 종류' }, tabBtn('today', '오늘'), tabBtn('rate', '참여율'), tabBtn('week', '이번 주'), tabBtn('hot', '전광판'), tabBtn('new', '새로 걸린'), tabBtn('team', '태그')), meEl, list, note,
        h('button', { class: 'btn ghost rank-teams', type: 'button', onclick: () => openTribeSheet() }, ...withIcon('users', '응원 팀 보기')), feedBtn);
      return () => { rankRefresh = null; };
    }, false, 'steady');
  }
  function openCredits() {
    openSheet(['info', '정보 · 출처'], null, (host) => {
      const list = h('div', { class: 'credits' });
      // Each source is a row of link buttons under its line (the bare text links were 14px tall and ran into each other).
      const links = (...pairs) => h('div', { class: 'linkrow' }, ...pairs.filter(([, href]) => /^https?:\/\//.test(String(href || ''))).map(([text, href]) => h('a', { href, target: '_blank', rel: 'noopener', text })));
      host.append(
        // The controls: the keyboard and mouse ones, and on a touch screen its own (2026-11-30 review: touch users had no how-to).
        h('div', { class: 'callout', style: { marginTop: 0 } }, h('b', { text: '조작법' }), coarse ? ' — 왼쪽 아래 조이스틱: 이동 · 화면 드래그: 시점 회전 · 두 손가락: 확대 · 길을 탭: 그곳으로 이동 · 오른쪽 버튼: 점프' : ' — WASD/방향키: 카메라 기준 이동 · 마우스 드래그: 시점 회전 · 휠: 줌 · Shift: 걷기 · Space: 점프 · E: 상호작용 · 1~4: 감정 표현 · 5: 리액션'),
        h('div', { class: 'field', style: coarse ? { marginTop: 0 } : null }, h('label', null, '뉴욕 지도 데이터'),
          h('div', { class: 'credits' },
            h('div', { class: 'c' }, h('b', { text: '맨해튼 건물 · 도로 · 공원 · 해안선' }), ' — © OpenStreetMap contributors · ODbL',
              links(['OpenStreetMap 저작권', 'https://www.openstreetmap.org/copyright'])),
            h('div', { class: 'c', text: '이 광장은 뉴욕 타임스퀘어에서 영감을 받아 만든 가상 공간입니다. 실제 타임스퀘어와 그곳의 건물·단체·광고와는 관계가 없습니다.' }))),
        h('div', { class: 'field' }, h('label', null, '실사 사진 (Wikimedia Commons)'), list),
        h('div', { class: 'field' }, h('label', null, '3D 에셋'),
          h('div', { class: 'credits' },
            h('div', { class: 'c' }, h('b', { text: '쥐 · 고양이 · 곰' }), ' — Wish Board를 위해 만든 모델'),
            h('div', { class: 'c' }, h('b', { text: '캐릭터 동작과 뼈대' }), ' — Adobe Mixamo (걷기·뛰기·춤 등 동작 열 가지)'),
            h('div', { class: 'c' }, h('b', { text: 'three.js' }), ' — MIT License'))),
      );
      fetch('/assets/times-square/credits.json').then(r => r.json()).then((rows) => {
        for (const c of rows) {
          list.append(h('div', { class: 'c' },
            h('b', { text: c.title.replace(/\.(jpe?g|png)$/i, '') }), ` — ${c.author || 'Unknown'}`,
            links([`라이선스 · ${c.license || 'license'}`, c.license_url || c.source], ['원본', c.source])));
        }
      }).catch(() => list.append(h('div', { class: 'c', text: '출처 목록을 불러오지 못했습니다.' })));
    }, true);
  }

  // Ten tiles, five a row (index.html .species-grid): the species' thumbnail, or its glyph while the picture is missing or fails, and its name.
  // The hoodie in each thumbnail wears `color` (the grid's --c, set again by the colour row): the colour multiplied through the
  // species' hoodie mask (SPECIES[].hood), the same hoodie the game paints.
  function speciesPicker(current, onPick, color) {
    const wrap = h('div', { class: 'species-grid', role: 'group', 'aria-label': '캐릭터' });
    if (color) wrap.style.setProperty('--c', color);
    const glyph = (s) => h('span', { class: 'glyph', 'aria-hidden': 'true', text: s.glyph });
    for (const s of SPECIES) {
      let pic = glyph(s);
      if (s.thumb) {
        const img = h('img', { src: s.thumb, alt: '', width: 56, height: 56, loading: 'lazy', decoding: 'async' });
        const hood = s.hood ? h('i', { class: 'hood', 'aria-hidden': 'true', style: { webkitMaskImage: `url(${s.hood})`, maskImage: `url(${s.hood})` } }) : null;
        const box = h('span', { class: 'pic' }, img, hood);
        img.addEventListener('error', () => box.replaceWith(glyph(s)), { once: true });
        pic = box;
      }
      const b = h('button', { type: 'button', class: s.id === current ? 'on' : '', 'aria-pressed': String(s.id === current), onclick: () => {
        for (const other of wrap.children) { other.classList.toggle('on', other === b); other.setAttribute('aria-pressed', String(other === b)); }
        onPick(s.id);
      } }, pic, h('span', { class: 'lbl', text: s.label }));
      wrap.append(b);
    }
    return wrap;
  }

  function colorPicker(current, onPick) {
    const wrap = h('div', { class: 'colors', role: 'group', 'aria-label': '옷 색' });
    for (const c of AVATAR_COLORS) {
      const name = AVATAR_COLOR_NAMES[c] || c;
      const b = h('button', { type: 'button', class: `swatch${c === current ? ' on' : ''}`, style: { background: c, color: c }, 'aria-label': name, title: name, 'aria-pressed': String(c === current), onclick: () => { for (const s of wrap.children) { s.classList.toggle('on', s === b); s.setAttribute('aria-pressed', String(s === b)); } onPick(c); } });
      wrap.append(b);
    }
    return wrap;
  }

  function openProfile() {
    openSheet(['user', '내 캐릭터'], null, (host) => {
      const input = h('input', { class: 'input', maxLength: 16, value: hooks.nick(), placeholder: '닉네임 (16자)', 'aria-label': '닉네임', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' });
      let color = hooks.color();
      let species = hooks.species();
      const me = sheet; // a late answer must not close a sheet opened after this one
      const save = h('button', { class: 'btn gold cta', type: 'button', text: '저장하기', onclick: async () => {
        if (save.disabled) return;
        const name = chars(input.value, 16).trim() || hooks.nick();
        if (blockedText(name) || nickRefused(name)) { note(NICK_FIX, 'err'); input.focus?.(); return; } // also when only the colour or species changed: the stored name is the one refused
        save.disabled = true;
        save.textContent = '저장 중…';
        try {
          await Promise.all([hooks.rename(name), hooks.recolor(color), hooks.reshape(species)]);
          renderProfile();
          if (sheet === me) closeSheet();
          else { save.disabled = false; save.textContent = '저장하기'; } // still open under another sheet
          note('프로필을 저장했어요', 'ok');
        } catch (e) {
          note(e?.message || '프로필을 저장하지 못했어요', 'err');
          save.disabled = false;
          save.textContent = '저장하기';
        }
      } });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save.click(); });
      const fields = [
        h('div', { class: 'field' }, h('label', null, '닉네임'), input),
        h('div', { class: 'field' }, h('label', null, '옷 색', h('span', { text: '후드티 · 발밑 링 · 이름표 점' })), colorPicker(color, (c) => { color = c; grid?.style.setProperty('--c', c); })),
      ];
      const grid = SPECIES.length > 1 ? speciesPicker(species, (id) => { species = id; hooks.wantSpecies?.(id); }, color) : null;
      if (grid) fields.splice(1, 0, h('div', { class: 'field' }, h('label', null, '캐릭터'), grid));
      const prof = hooks.profile?.() || { level: 1, reputation: 0, equip: [], owned: [] };
      const equipped = new Set(Array.isArray(prof.equip) ? prof.equip : []);
      const owned = new Set(Array.isArray(prof.owned) ? prof.owned : []);
      if (hooks.wear) {
        // 꾸미기: what is worn now, and the shop (which is also the locker: owned items are worn or taken off there).
        const worn = [...equipped].map((id) => shopItem(id)?.label).filter(Boolean);
        const mine = [...owned].filter((id) => shopItem(id)).length;
        fields.push(h('div', { class: 'field' }, h('label', null, '꾸미기', h('span', { text: worn.length ? worn.join(' · ') : mine ? `보관함 ${mine}개` : '이름표 · 발밑 링 · 택시 · 테두리' })),
          h('button', { class: 'btn ghost shop-open', type: 'button', onclick: () => openShop() }, icon('gift'), h('span', { text: '꾸미기 상점' }), icon('chevronRight'))));
      }
      host.append(...fields); // focus stays on the sheet itself, like every other sheet: the name box is not grabbed on opening
      sheetFoot(host, save); // 저장하기 on the first screen on its side and above the keyboard (it was two screens down)
    }, true);
  }

  // ---------------------------------------------------------------- 꾸미기 상점
  // Tabs per kind (balance.js SHOP_KINDS), a tile per item with a live preview (the name tag and foot ring are the same painters the
  // plaza uses, the frame a small board, the taxi and hat a colour swatch), its price and what a tap does now (balance.js shopTiles).
  // A buy takes one confirm (the second tap within 4 s). Before migrations/2026-11-22-shop.sql the shop is shut: '곧 열려요', and only
  // what attendance gave can be worn. Guests are asked to link first: their coins and items live on this device until they do.
  function shopPreview(t) {
    const it = shopItem(t.id);
    if (t.kind === 'tag') {
      const c = makeCanvas(256, 64);
      paintNameTag(c, hooks.nick(), hooks.color(), true, t.id);
      return h('span', { class: 'pv tag' }, c);
    }
    if (t.kind === 'ring') return h('span', { class: 'pv ring' }, paintRingFx(makeCanvas(128, 128), t.id));
    if (t.kind === 'frame') return h('span', { class: 'pv frame' }, paintFrameSwatch(makeCanvas(128, 64), t.id));
    const hex = /^#[0-9a-f]{6}$/i.test(it?.tint || '') ? it.tint : '#ffb020', n = parseInt(hex.slice(1), 16);
    const light = ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) > 140; // dark ink on a light swatch, light ink on a dark one
    return h('span', { class: 'pv tint' }, h('i', { style: { background: hex, color: light ? '#1c1300' : '#f2f4ff' } }, t.kind === 'cab' ? icon('taxi') : icon('gift')));
  }
  const SHOP_ACT = { off: '벗기', worn: '장착 중', wear: '장착', soon: '곧 열려요', short: '포인트 부족', buy: '구매' };
  function openShop(startKind) {
    openSheet(['gift', '꾸미기 상점'], `${money(wallet.confirmed + wallet.pending)} 포인트`, (host) => {
      let kind = SHOP_KINDS.some((k) => k.kind === startKind) ? startKind : SHOP_KINDS[0].kind;
      let shop = { open: false, items: [], ready: false };
      let armed = '', armTimer = 0, busy = '';
      const me = sheet;
      const grid = h('div', { class: 'shop-grid', role: 'list' });
      const status = h('p', { class: 'note shop-note', text: '상점을 불러오는 중…' });
      const tabs = h('div', { class: 'seg shop-tabs', role: 'tablist', 'aria-label': '꾸미기 종류' });
      for (const k of SHOP_KINDS) {
        tabs.append(h('button', { type: 'button', role: 'tab', class: k.kind === kind ? 'on' : '', 'aria-selected': String(k.kind === kind), text: k.label, onclick: (e) => {
          kind = k.kind; armed = '';
          for (const c of tabs.children) { c.classList.toggle('on', c === e.currentTarget); c.setAttribute('aria-selected', String(c === e.currentTarget)); }
          paint();
        } }));
      }
      const act = async (t) => {
        if (busy) return;
        if (t.act === 'buy' && armed !== t.id) {
          armed = t.id; clearTimeout(armTimer);
          armTimer = setTimeout(() => { if (armed === t.id) { armed = ''; paint(); } }, 4000);
          paint(); return;
        }
        busy = t.id; armed = ''; paint();
        try {
          if (t.act === 'buy') { await hooks.buyCosmetic(t.id, t.price); note(`${josa(t.label, '을', '를')} 샀어요. 바로 장착했어요`, 'ok'); }
          else if (t.act === 'wear') await hooks.wear(t.id);
          else if (t.act === 'off') await hooks.unwear(t.kind);
        } catch (e) {
          note(e?.message || '지금은 살 수 없어요', 'err');
          if (e?.code === 'price') { // the price changed since the list was read: read it again, with the live price the refusal carried for this item
            const live = Math.floor(Number(e.data?.price)) || 0;
            const r = await Promise.resolve(hooks.shop?.()).catch(() => null);
            const fresh = Array.isArray(r?.items) && r.items.length > 0; // a failed reload comes back empty: keep what was shown
            const items = (fresh ? r.items : shop.items).map((it) => (it?.id === t.id && live > 0 ? { ...it, price: live } : it));
            shop = { open: fresh ? !!r.open : shop.open, items, ready: true };
          }
        }
        busy = '';
        if (sheet === me) { const b = me.box.querySelector('h2 .badge'); if (b) b.textContent = `${money(wallet.confirmed + wallet.pending)} 포인트`; paint(); }
      };
      const paint = () => {
        const prof = hooks.profile?.() || {};
        const tiles = shopTiles({ kind, open: shop.open, items: shop.items, owned: prof.owned, equip: prof.equip, coins: wallet.confirmed + wallet.pending });
        grid.replaceChildren(...tiles.map((t) => {
          const label = busy === t.id ? '처리 중…' : armed === t.id ? `${money(t.price)}포인트 · 한 번 더` : SHOP_ACT[t.act];
          const can = !busy && (t.act === 'buy' || t.act === 'wear' || t.act === 'off');
          return h('div', { class: `shop-item${t.worn ? ' on' : ''}`, role: 'listitem' },
            shopPreview(t),
            h('b', { class: 'nm', text: t.label }),
            h('span', { class: 'pr' }, ...(t.owned ? [t.worn ? '장착 중' : '보관함'] : withIcon('coin', `${money(t.price)} 포인트`))),
            h('button', { type: 'button', class: `btn ${t.act === 'buy' ? 'gold' : 'ghost'}${armed === t.id ? ' arm' : ''}`, disabled: !can, text: label, onclick: () => act(t) }));
        }));
        if (!tiles.length) grid.append(h('p', { class: 'note', text: '이 종류는 아직 팔지 않아요.' }));
        status.textContent = !shop.ready ? '상점을 불러오는 중…' : shop.open ? '종류마다 하나씩 장착해요.' : '꾸미기 상점은 곧 열려요. 지금은 출석 7일 보상으로 받은 꾸미기만 장착할 수 있어요.';
      };
      const guest = accountView.ready && accountView.guest && !accountView.linked;
      host.append(
        guest ? h('div', { class: 'callout warn shop-guest', style: { marginTop: 0 } }, '게스트 포인트와 꾸미기는 이 기기에만 있어요. 사기 전에 계정을 연결하면 기기를 바꿔도 남고 +300 포인트도 받아요.',
          h('button', { class: 'btn gold', type: 'button', text: '계정 연결 +300', onclick: () => openLogin() })) : null,
        tabs, grid, status);
      paint();
      Promise.resolve(hooks.shop?.() || { open: false, items: [] }).then((r) => { shop = { open: !!r?.open, items: Array.isArray(r?.items) ? r.items : [], ready: true }; if (sheet === me) paint(); }, () => { shop = { ...shop, ready: true }; if (sheet === me) paint(); });
      return () => clearTimeout(armTimer);
    }, true, '', { kind: '꾸미기 상점' });
  }

  // ---------------------------------------------------------------- boot / onboarding
  // 이용약관 and 개인정보처리방침 unfold inside the sheet that links to them (legal.js policyDoc), so a half-filled form and the game stay.
  // link(kind, text) makes an opener; box is where the text appears and is placed once in that sheet. Tapping the open one folds it.
  function legalFold() {
    const box = h('div', { class: 'legalbox', hidden: true, tabindex: '-1' });
    let shown = '';
    const fold = () => { shown = ''; box.hidden = true; box.replaceChildren(); };
    const show = (kind) => {
      if (shown === kind) { fold(); return; }
      const doc = policyDoc(kind);
      if (!doc) return;
      shown = kind;
      box.replaceChildren(
        h('b', { text: doc.title }),
        ...doc.sections.flatMap((s) => [h('h3', { text: s.h }), h('p', { text: s.p })]),
        h('button', { class: 'btn ghost', type: 'button', text: '닫기', onclick: fold }),
      );
      box.hidden = false;
      box.scrollTop = 0;
      try { box.scrollIntoView({ block: 'nearest' }); box.focus({ preventScroll: true }); } catch { /* older browsers: it is still shown */ }
    };
    const link = (kind, text) => h('button', { type: 'button', class: 'linkbtn', text, onclick: (e) => { e.preventDefault(); e.stopPropagation(); show(kind); } });
    return { box, link, show };
  }
  // The settings sheet's four links as a 2 x 2 block of 44px buttons (index.html .linkrow): the map credit, the licences,
  // the terms and the privacy policy. They were two lines of bracketed text links whose touch areas ran into each other.
  function policyLinks() {
    const legal = legalFold();
    const row = (text, props) => h(props.href ? 'a' : 'button', { ...(props.href ? { target: '_blank', rel: 'noopener' } : { type: 'button' }), ...props, text });
    return h('div', null, h('div', { class: 'linkrow' },
      row('지도 © OpenStreetMap', { href: 'https://www.openstreetmap.org/copyright' }),
      row('사진·캐릭터 라이선스', { onclick: () => openCredits() }),
      row('이용약관', { onclick: () => legal.show('terms') }),
      row('개인정보처리방침', { onclick: () => legal.show('privacy') })), legal.box);
  }
  function openLinkPrompt() {
    if (quietBlock) return;
    openSheet('계정 연결', '+300', (host) => {
      host.append(
        h('div', { class: 'callout warn', style: { marginTop: 0 } }, '손님 기록은 이 브라우저에만 남아요. 계정을 연결하면 다른 기기에서도 전광판과 포인트가 이어져요. 연결하면 +300 포인트.'),
        h('button', { class: 'btn gold cta', type: 'button', text: '계정 연결 +300', onclick: () => openLogin() }),
        h('button', { class: 'btn ghost', type: 'button', text: '나중에', onclick: () => closeSheet() }),
      );
    }, true);
  }
  // The prompt is only queued here. pumpLink opens it once per session, after the screen has been quiet for a moment,
  // so it never lands on a claim celebration, the proof bar, an intro or focus camera, or an arrival card.
  let linkWant = false, linkQuietAt = 0, linkAsked = false;
  try { linkAsked = sessionStorage.getItem('kts_link_asked') === '1'; } catch { /* private mode */ }
  function promptLink(reason) {
    if (linkAsked || reason === 'vip') return;
    if (!accountView.ready || !accountView.guest || accountView.linked) return;
    if (reason === 'coins' && (!entered || (wallet.confirmed + wallet.pending) < 100)) return;
    linkWant = true;
  }
  function setQuietBlock(on) {
    quietBlock = !!on;
    if (!quietBlock) pumpQueued();
    if (quietBlock || !proofWait) return;
    const w = proofWait;
    proofWait = null;
    showProof(w.slot, w.gift, { waited: true, skip: !!w.skip });
  }
  function openCheerReply(slot, to) {
    if (!slot || !to) return;
    openSheet('답례', null, (host) => {
      host.append(h('p', { class: 'note', text: '정해진 문구만 보낼 수 있어요. 그 사람이 이 채널에 있을 때만 도착해요.' }));
      host.append(h('div', { class: 'chips' }, ...CHEER_PHRASES.map((text, i) => h('button', {
        type: 'button',
        text,
        onclick: () => { if (hooks.replyCheer?.(slot, i + 1, to)) backSheet(); },
      }))));
    }, true);
  }
  function setNextLine(text, reply) {
    if (!nextLineEl) return;
    const slot = reply && typeof reply === 'object' ? String(reply.slot || '') : '';
    const to = reply && typeof reply === 'object' ? String(reply.to || '') : '';
    nextLineEl.replaceChildren();
    if (text) nextLineEl.append(document.createTextNode(String(text)));
    if (slot && to) {
      nextLineEl.append(' ');
      nextLineEl.append(h('button', { type: 'button', class: 'chip', text: '답례', onclick: (e) => { e.stopPropagation(); openCheerReply(slot, to); } }));
    }
    nextLineEl.hidden = !text && !(slot && to);
  }
  // 응원 팀 sheets, the prime screen sheet and the 응원 순위 lists (teamui.js), made on first use with what they need from here.
  let teamKit = null;
  function teamUi() {
    if (!teamKit) {
      const kit = createTeamUI({ h, icon, withIcon, openSheet, closeSheet, note, sendLink, hooks: {
        teamMe: () => hooks.teamMe?.(), teamPage: (id) => hooks.teamPage?.(id), teamOp: (b) => hooks.teamOp?.(b), teamRanks: (q) => hooks.teamRanks?.(q),
        prime: () => hooks.prime?.() || null, myTeamId: () => hooks.myTeamId?.() || '', slotName, focusShot: (slot) => hooks.focusShot?.(slot),
        openLogin: () => openLogin(), openRanks: (tab) => openRanks(tab), teamName: (name) => { tribeBtn.textContent = name ? chars(name, 8) : '응원 팀'; },
      } });
      teamKit = { ...kit, primeNow: (slot) => (hooks.prime?.() ? kit.isPrime(slot) && primeAtNow(slot) : null) };
    }
    return teamKit;
  }
  const primeAtNow = (slot) => hooks.primeOf?.(slot) || null;
  function openTribeSheet() { teamUi().openTeams(); }
  function starterOpen(id) {
    if (hooks.starterUsed?.() === true) return false;
    const b = boardById(id);
    return BALANCE.starterSlots.includes(id) && !b?.holder_id;
  }
  // from: where a fresh wizard was opened (tool | goal | toast). claim_start goes out once per model, at step 1 (이전 back to it sends nothing).
  const claimStart = claimStarter(slotTier);
  function wizFoot(host, ...kids) { host.after(h('div', { class: 'wiz-nav wiz-foot' }, ...kids)); }
  function openClaimStep(n, model, from = '') {
    if (!model) return;
    if (n === 1) { const start = claimStart(model, from); if (start) trackEvent('claim_start', start); }
    // The 'wiz' sheet: on a short, wide screen (a phone on its side) the preview is a left column and the fields the right
    // one (index.html .sheet.wiz), so the lines and 다음 / 걸기 are on the first screen.
    openSheet('전광판 걸기', n + '/3', (host) => {
      if (n === 1) {
        // Only what can be taken now: open starter slots, and the slot asked for when it is not a taken starter.
        // The server list can hold 12; show the first four open ones (nearest first) so the step stays as short as before.
        const ids = [];
        let free = 0;
        for (const id of [...BALANCE.starterSlots, model.slot]) {
          if (!id || ids.includes(id)) continue;
          if (BALANCE.starterSlots.includes(id) && (!starterOpen(id) || (free >= 4 && id !== model.slot))) continue;
          if (BALANCE.starterSlots.includes(id)) free += 1;
          ids.push(id);
        }
        if (ids.length && !ids.includes(model.slot)) model.choose(ids[0]);
        if (!ids.length) {
          host.append(h('p', { class: 'note', text: '지금 비어 있는 무료 칸이 없어요. 응원 포인트로 걸 수 있는 칸을 골라 보세요.' }));
          host.append(h('button', { class: 'btn gold', type: 'button', text: '전광판 고르기', onclick: () => openBillboard('PLOT_1', '', 'wizard') }));
          return;
        }
        if (nickRefused(hooks.nick?.())) host.append(h('p', { class: 'note err', role: 'alert', text: NICK_FIX }), h('button', { class: 'btn ghost', type: 'button', text: '프로필에서 닉네임 바꾸기', onclick: () => openProfile() })); // the claim would be refused at the end
        host.append(h('p', { class: 'note', text: '이름을 걸 칸을 고르세요' }));
        // A pick toggles the rows in place (no new sheet): the chosen one tinted with a check, aria-pressed on every row.
        const rows = ids.map((id) => {
          const price = starterOpen(id) ? '무료' : `${money(floorOf(id))}포인트`;
          const b = h('button', { class: 'btn pick', type: 'button', onclick: () => { model.choose(id); paintPicks(); } });
          b.dataset.slot = id;
          b.dataset.label = `${slotName(id)} · ${price}`;
          return b;
        });
        const paintPicks = () => {
          for (const b of rows) {
            const on = b.dataset.slot === model.slot;
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', String(on));
            setIconText(b, on ? 'check' : '', b.dataset.label);
          }
        };
        paintPicks();
        host.append(...rows);
        // The step's buttons are the sheet's footer (sticky at its bottom), not the last row of its content: in the two-column
        // layout of a phone on its side a sticky row inside the grid could not leave its own cell, and 다음 / 걸기 was off screen.
        wizFoot(host, h('button', { class: 'btn gold', type: 'button', text: '다음', onclick: () => openClaimStep(2, model) }));
      } else if (n === 2) {
        const names = ['첫째 줄', '둘째 줄', '셋째 줄'];
        const examples = ['올해는 꼭 합격', '우리 가족 건강하게', '#소원'];
        const canvas = makeCanvas(1024, 576);
        const kept = model.lines || ['', '', ''];
        const counts = [0, 1, 2].map(() => h('small', { class: 'count tnum', text: '0/16' }));
        const inputs = [0, 1, 2].map((i) => h('input', { class: 'input', maxLength: 16, placeholder: `${names[i]} · 예: ${examples[i]}`, 'aria-label': names[i], value: chars(kept[i] || '', 16) }));
        const linesErr = h('p', { class: 'note login-err', role: 'alert', hidden: true });
        const linkErr = h('p', { class: 'note login-err', role: 'alert', hidden: true });
        const say = (el, text) => { el.textContent = text || ''; el.hidden = !text; };
        let raf = 0;
        const paint = () => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => {
            const base = model.payload();
            inputs.forEach((el, i) => { counts[i].textContent = `${[...el.value].length}/16`; });
            const typed = inputs.some((el) => el.value.trim());
            const line = (i) => (typed ? chars(inputs[i].value, 16) : examples[i]);
            paintBillboard(canvas, { slot_id: model.slot, emoji: base.emoji, bg_theme: base.bg_theme, line1: line(0), line2: line(1), line3: line(2), holder_name: hooks.nick(), holder_id: 'preview' });
          });
        };
        inputs.forEach((el) => el.addEventListener('input', () => { say(linesErr, ''); paint(); }));
        host.append(h('div', { class: 'screen' }, canvas));
        inputs.forEach((el, i) => host.append(h('label', { class: 'claimline' }, el, counts[i])));
        host.append(linesErr);
        // 배경 right under the lines, so the preview above changes as it is picked (2026-11-28: colours were out of sight).
        const themeRow = h('div', { class: 'themes', role: 'group', 'aria-label': '배경' });
        for (const [key, th] of Object.entries(THEMES)) {
          if (th.gift) continue;
          const on = key === model.theme;
          const b = h('button', { type: 'button', class: 'theme' + (on ? ' on' : ''), 'aria-pressed': String(on), text: th.label, style: { background: `linear-gradient(135deg, ${th.swatch[0]}, ${th.swatch[1]} 55%, ${th.swatch[2]})` }, onclick: () => {
            model.setTheme(key, THEMES);
            for (const c of themeRow.children) { const now = c === b; c.classList.toggle('on', now); c.setAttribute('aria-pressed', String(now)); }
            paint();
          } });
          themeRow.append(b);
        }
        host.append(h('div', { class: 'wiz-style' }, themeRow));
        // Shop templates and a link: folded for a newcomer (and while that is still undecided), open for everyone else. The filled lines stay editable and pass the same checks.
        const linkIn = h('input', { class: 'input', type: 'url', placeholder: 'https://smartstore.naver.com/...', value: model.link || '', 'aria-label': '가게 링크', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' });
        linkIn.addEventListener('input', () => say(linkErr, ''));
        const more = h('details', { class: 'more', open: newbieOn === false || !!model.link },
          h('summary', { text: '가게·행사 예시 문구와 링크' }),
          h('div', { class: 'chips' }, ...AD_TEMPLATES.map((t) => h('button', { type: 'button', text: t.label, onclick: () => {
            t.lines.forEach((line, i) => { inputs[i].value = chars(line, 16); });
            say(linesErr, '');
            paint(); inputs[0].focus(); inputs[0].select();
          } }))),
          // The field's name on its own line and the explanation under the box (in one row the name broke as 링 / 크).
          h('div', { class: 'field' }, h('label', null, '링크'), linkIn, h('p', { class: 'note', text: '인스타·스레드·유튜브·스마트스토어 https 주소만 저장돼요.' }), linkErr));
        host.append(more);
        paint();
        fontsReady(examples.join(' ') + ' ' + hooks.nick()).then(paint);
        const typed = () => inputs.map((el) => el.value);
        // 이전 keeps what was typed (lines and link) in the model; step 2 fills its boxes from it when it opens again.
        const back = () => { model.keep(...typed()); model.link = linkIn.value.trim(); openClaimStep(1, model); };
        const next = () => {
          const v = typed();
          if (!model.linesOk(...v)) {
            const why = linesFault(...v);
            say(linesErr, LINES_ERR[why] || LINES_ERR.blocked);
            (inputs.find((el) => (why === 'empty' ? true : [...el.value].length > 16 || blockedText(el.value))) || inputs[0]).focus();
            return;
          }
          let link = linkIn.value.trim();
          if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
          if (link && !allowedLink(link)) { more.open = true; say(linkErr, '인스타, 스레드, 유튜브, 스마트스토어 주소만 저장됩니다'); linkIn.focus(); return; }
          model.link = link ? allowedLink(link) : '';
          openClaimStep(3, model);
        };
        wizFoot(host,
          h('button', { class: 'btn ghost', type: 'button', text: '이전', onclick: back }),
          h('button', { class: 'btn gold', type: 'button', text: '다음', onclick: next }));
        return () => cancelAnimationFrame(raf);
      } else {
        const free = starterOpen(model.slot);
        const floor = free ? 0 : floorOf(model.slot);
        const label = free ? '무료로 걸기' : '걸기';
        const base = model.payload();
        const me = sheet; // a late answer must not close a sheet opened after this one
        // Summary: the board as it will go up, which slot, the price, and the link when there is one.
        const canvas = makeCanvas(1024, 576);
        const paint = () => paintBillboard(canvas, { slot_id: model.slot, emoji: base.emoji, bg_theme: base.bg_theme, line1: chars(base.line1, 16), line2: chars(base.line2, 16), line3: chars(base.line3, 16), holder_name: hooks.nick(), holder_id: 'preview' });
        paint();
        fontsReady([base.line1, base.line2, base.line3, hooks.nick()].join(' ')).then(paint);
        let host2 = '';
        try { host2 = model.link ? new URL(model.link).hostname.replace(/^www\./, '') : ''; } catch { host2 = ''; }
        const err = h('p', { class: 'note login-err', role: 'alert', hidden: true });
        const say = (text) => { err.textContent = text || ''; err.hidden = !text; };
        const prev = h('button', { class: 'btn ghost', type: 'button', text: '이전', onclick: () => { if (!go.disabled) openClaimStep(2, model); } });
        const go = h('button', { class: 'btn gold', type: 'button', text: label, onclick: () => {
          if (go.disabled) return;
          say('');
          // Step 3 is reached only through step 2's check; this is the last guard before anything is spent.
          if (linesFault(base.line1, base.line2, base.line3)) { say(LINES_ERR[linesFault(base.line1, base.line2, base.line3)]); return; }
          if (!free && (wallet.confirmed + wallet.pending) < floor) { say(`포인트가 부족해요. 지금 ${money(wallet.confirmed + wallet.pending)}, ${money(floor)} 필요`); return; }
          const payload = model.payload();
          payload.mode = free ? 'starter' : 'claim';
          payload.bid = free ? 0 : floor;
          if (model.link) payload.external_url = model.link;
          const run = hooks.submitClaim?.(payload);
          if (!run || typeof run.then !== 'function') { say('지금은 걸 수 없어요'); return; }
          go.disabled = prev.disabled = true;
          go.textContent = '거는 중…';
          const slow = setTimeout(() => note('응답이 늦어요. 조금만 기다려 주세요', 'err'), 12000);
          run.then((res) => {
            clearTimeout(slow);
            if (sheet === me) closeSheet();
            if (!res?.review_id && res?.data) showProof(res.data.slot_id || model.slot);
          }).catch((e) => {
            clearTimeout(slow);
            go.disabled = prev.disabled = false;
            go.textContent = label;
            say(e?.message || '전광판을 걸지 못했어요');
            if (sheet !== me) note(e?.message || '전광판을 걸지 못했어요', 'err');
          });
        } });
        host.append(
          h('div', { class: 'screen' }, canvas),
          h('div', { class: 'wiz-sum' },
            h('div', null, h('small', { text: '자리' }), h('b', { text: slotName(model.slot) })),
            h('div', null, h('small', { text: '가격' }), h('b', { class: 'gold', text: free ? '무료' : `${money(floor)}포인트` })),
            host2 ? h('div', null, h('small', { text: '링크' }), h('b', { text: host2 })) : null),
          h('p', { class: 'note', text: free ? '첫 칸은 포인트가 들지 않아요. 계정마다 한 번이에요.' : `${josa(slotName(model.slot), '은', '는')} ${money(floor)}포인트로 겁니다.` }),
        );
        wizFoot(host, prev, go, err);
      }
    }, true, 'wiz');
  }
  function pumpLink(now) {
    if (quietBlock) return;
    if (!linkWant) return;
    if (linkAsked || !accountView.guest || accountView.linked) { linkWant = false; return; }
    const quiet = entered && !sheet && !baking && !dance && !driving && proof.hidden && sponsorEl.hidden && !hooks.cineOn?.();
    if (!quiet) { linkQuietAt = 0; return; }
    if (!linkQuietAt) linkQuietAt = now;
    if (now - linkQuietAt < 1500) return;
    linkWant = false;
    linkAsked = true;
    try { sessionStorage.setItem('kts_link_asked', '1'); } catch { /* private mode */ }
    openLinkPrompt();
  }
  function linkCallout() {
    if (!accountView.ready || !accountView.guest || accountView.linked) return null;
    return h('div', { class: 'callout warn' },
      h('b', { text: '계정을 연결하면 전광판과 응원 포인트가 남아요. ' }),
      '손님 기록은 이 브라우저에만 남아요. 연결하면 +300 포인트. ',
      h('button', { class: 'btn ghost', type: 'button', text: '계정 연결', onclick: () => openLogin() }),
    );
  }
  // Sign-in state main.js reports (setLogin): wait = a Google window is open or a sign-in is finishing (text overrides the button label),
  // err and info = the lines under the Google button. It outlives the sheet, so reopening the sheet shows the same state.
  let loginView = { wait: false, text: '', err: '', info: '' }, loginPaint = null;
  // The code step of an e-mail sign-up (Supabase "Confirm email" on): { v: mailcode.js codeStart/codeStep view, pw: the password the form
  // held }. Kept in memory only, and it outlives the sheet, so closing and reopening the sheet comes back to the code. Gone once linked.
  let codeKeep = null;
  function setLogin(next) {
    loginView = { ...loginView, ...next };
    loginPaint?.();
  }
  function closeLogin() { if (sheet?.login) closeSheet(); }
  // opts.resume: this browser was opened by a handover link, so the sheet says what happens next and the player taps once.
  let loginForms = 0;
  function openLogin(opts) {
    const env = hooks.authEnv?.() || {};
    const resume = opts?.resume === true && !env.inApp;
    openSheet('계정 연결', '+300', (host) => {
      const me = sheet;
      me.login = true;
      if (!entered) me.el.classList.add('front'); // over the boot card
      loginView = { ...loginView, err: '', info: '' };
      const legal = legalFold();
      // mailOnly: the confirmation is on, so a new account needs a mailbox (an id sign-up could never get its code). inCode: the code step shows.
      let mode = 'in', busy = false, mailOnly = false, inCode = false;
      if (accountView.linked) codeKeep = null;
      const id = h('input', { class: 'input', name: 'username', maxLength: 80, placeholder: '이메일 또는 아이디', autocomplete: 'username', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': '이메일 또는 아이디' });
      const pw = h('input', { class: 'input', name: 'password', type: 'password', maxLength: 72, placeholder: '비밀번호 (6자 이상)', autocomplete: 'current-password', autocapitalize: 'off', enterkeyhint: 'go', 'aria-label': '비밀번호' });
      const agree = h('input', { type: 'checkbox', 'aria-label': '만 14세 이상이며 약관과 개인정보처리방침에 동의' });
      // The consent row is the box and its words; the two documents open from their own line under it. With the links
      // inside the label, a tap meant for the box opened the terms instead.
      const agreeRow = h('div', null,
        h('label', { class: 'agree' }, agree, h('span', { text: '만 14세 이상이며 이용약관과 개인정보처리방침에 동의합니다.' })),
        h('p', { class: 'agree-links' }, legal.link('terms', '이용약관 보기'), legal.link('privacy', '개인정보처리방침 보기')));
      const formErr = h('p', { class: 'note login-err', role: 'alert', hidden: true });
      // An id has no mailbox behind it (…@id.wishboard.dev), and the game has no reset by e-mail: said before the account is made.
      const idWarn = h('p', { class: 'note', hidden: true, text: '아이디로 만든 계정은 비밀번호를 잊으면 되찾을 수 없어요. 구글로 연결하면 그럴 걱정이 없어요.' });
      // 로그인 and 처음이면 가입 are the sheet's footer (sheetFoot below): on a phone on its side and with the keyboard up
      // 로그인 was under the fold. The button stays the form's submit through its form attribute (Enter still sends).
      const formId = `login-form-${++loginForms}`;
      const submit = h('button', { class: 'btn gold cta', type: 'submit', form: formId, text: '로그인' });
      const swap = h('button', { class: 'btn ghost', type: 'button', text: '처음이면 가입' });
      const form = h('form', { class: 'login-form', id: formId, novalidate: true }, id, pw, agreeRow, idWarn, formErr);
      let foot = null;
      const fail = (text) => { formErr.textContent = text || ''; formErr.hidden = !text; };
      const sync = () => {
        const up = mode === 'up';
        submit.textContent = busy ? '잠시만요…' : (up ? '가입하고 연결' : '로그인');
        submit.disabled = busy;
        swap.textContent = up ? '이미 계정이 있어요' : '처음이면 가입';
        agreeRow.hidden = !up;
        idWarn.hidden = !up || mailOnly;
        pw.autocomplete = up ? 'new-password' : 'current-password';
        const label = up && mailOnly ? '이메일 주소' : '이메일 또는 아이디';
        id.placeholder = label;
        id.setAttribute('aria-label', label);
        if (up && mailOnly) id.setAttribute('inputmode', 'email'); else id.removeAttribute('inputmode');
      };
      agree.addEventListener('change', () => { if (agree.checked) fail(''); });
      swap.addEventListener('click', () => { mode = mode === 'up' ? 'in' : 'up'; fail(''); sync(); });
      // Enter: id → password, password → submit (the form's own submit).
      id.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); pw.focus(); } });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (busy) return;
        if (mode === 'up' && !agree.checked) { fail('만 14세 이상이고 약관과 개인정보처리방침에 동의해야 가입할 수 있어요'); agree.focus(); return; }
        busy = true;
        fail('');
        sync();
        try {
          // { email, via, wait }: the address needs its mailed code first (the code step below); nothing: signed in and linked.
          const next = await hooks.passwordAuth?.(mode, id.value, pw.value);
          if (next?.email) {
            codeKeep = { v: codeStart(next), pw: pw.value };
            if (sheet === me) showCode(true);
            else away(next.via === 'in' ? '가입 확인이 끝나지 않았어요. 눌러서 메일의 코드를 넣으세요' : '메일로 6자리 코드를 보냈어요. 눌러서 코드를 넣으세요', 'ok');
          } else if (sheet === me) closeSheet();
        } catch (err) {
          const text = err?.message || '로그인에 실패했어요';
          fail(text);
          if (sheet !== me) note(text, 'err'); // the player closed the sheet while it was out: its line would never be read
        } finally {
          busy = false;
          sync();
        }
      });
      // In-app browsers block Google sign-in. The handover link carries this guest into the system browser; it can be empty until it is ready.
      const browser = env.android ? '크롬' : '사파리';
      const google = h('button', { class: 'btn login-google', type: 'button' });
      const gErr = h('p', { class: 'note login-err', role: 'alert', hidden: true });
      const gInfo = h('p', { class: 'note', role: 'status', hidden: true });
      const paint = () => {
        google.disabled = !!loginView.wait;
        google.textContent = loginView.wait ? (loginView.text || '구글 창에서 계속하세요…') : (resume ? '구글로 계속' : 'Google로 계속');
        gInfo.textContent = loginView.info || '';
        gInfo.hidden = !loginView.info || inCode;
        gErr.textContent = loginView.err || '';
        gErr.hidden = !loginView.err || inCode;
      };
      const linkOut = h('input', { class: 'input', readOnly: true, hidden: true, 'aria-label': `${browser}에서 열 링크` });
      const copySaid = h('p', { class: 'note', role: 'status', hidden: true });
      const say = (text) => { copySaid.textContent = text; copySaid.hidden = !text; };
      const copy = h('button', { class: 'btn ghost', type: 'button' }, ...withIcon('link', `${browser}에서 열 링크 복사`));
      copy.addEventListener('click', async () => {
        const url = (hooks.authEnv?.() || {}).handoverUrl || '';
        if (!url) { say('링크를 준비하는 중이에요. 잠시 뒤에 다시 눌러 주세요'); return; }
        try {
          await navigator.clipboard.writeText(url);
          say(`링크를 복사했어요. ${browser} 주소창에 붙여 넣으세요`);
        } catch {
          linkOut.value = url;
          linkOut.hidden = false;
          linkOut.select();
          say('복사가 막혀 있어요. 아래 링크를 길게 눌러 복사하세요');
        }
      });
      // Out of the in-app browser: each route is tried in turn while this page is still in front (the app that takes one hides it).
      const leave = (routes) => {
        const at = Date.now();
        let i = 0, hid = false;
        const onHide = () => { if (document.visibilityState === 'hidden') hid = true; };
        document.addEventListener('visibilitychange', onHide);
        const next = () => {
          if (hid || i >= routes.length || Date.now() - at > 4000) { document.removeEventListener('visibilitychange', onHide); return; }
          const url = routes[i++];
          try { location.href = url; } catch { /* a scheme this webview does not know */ }
          setTimeout(next, 1200);
        };
        next();
      };
      const handOver = () => {
        const now = hooks.authEnv?.() || {};
        if (!now.handoverUrl) { setLogin({ err: '링크를 준비하는 중이에요. 잠시 뒤에 다시 눌러 주세요' }); return; }
        const routes = Array.isArray(now.routes) ? now.routes : [];
        hooks.handoverFired?.();
        loginPaint = null;
        foot?.remove(); // the sign-in buttons go with the form
        // The instruction stays in the sheet (a toast would be gone by the time the player comes back to this app).
        host.replaceChildren(...[
          h('div', { class: 'callout', style: { marginTop: 0 } }, routes.length
            ? `${browser}에서 이어서 진행 중이에요. 로그인이 끝나면 그 창에서 계속하세요`
            : `이 앱 안에서는 구글 로그인이 열리지 않아요. 아래 링크를 복사해 ${browser} 주소창에 붙여 넣으면, 거기서 이어서 연결됩니다. 로그인이 끝나면 그 창에서 계속하세요`),
          routes.length ? h('p', { class: 'note', text: `${env.android ? '크롬이' : '사파리가'} 열리지 않았다면 아래 링크를 복사해 ${browser} 주소창에 붙여 넣으세요.` }) : null,
          copy, copySaid, linkOut,
          h('button', { class: 'btn ghost', type: 'button', text: '아이디로 로그인', onclick: () => openLogin() }),
        ].filter(Boolean));
        if (routes.length) leave(routes);
        else copy.click();
      };
      google.addEventListener('click', () => {
        if (env.inApp) { handOver(); return; }
        loginView = { ...loginView, err: '', info: '' };
        // Not awaited: main.js opens the Google window in this same task, then reports through setLogin.
        try { hooks.oauth?.('google'); }
        catch (e) { setLogin({ wait: false, err: e?.message || '구글 로그인을 열지 못했어요' }); }
      });
      const kids = [
        resume ? h('div', { class: 'callout', style: { marginTop: 0 } }, '구글 로그인으로 이어서 연결합니다') : null,
        h('p', { class: 'note', style: resume ? null : { marginTop: 0 }, text: '연결하면 전광판과 응원 포인트가 남아요. 보상은 계정마다 한 번 +300.' }),
        google,
        gInfo,
        gErr,
        h('p', { class: 'note login-terms' }, 'Google로 계속하면 만 14세 이상이며 ', legal.link('terms', '이용약관'), '과 ', legal.link('privacy', '개인정보처리방침'), '에 동의하는 것으로 봅니다'),
      ];
      if (env.inApp) kids.push(h('p', { class: 'note', text: env.routed ? `이 앱 안에서는 구글 로그인이 열리지 않아, 누르면 ${env.android ? '크롬으로' : '사파리로'} 넘어갑니다.` : `이 앱 안에서는 구글 로그인이 열리지 않아요. 아이디로 가입하거나, ${browser}에서 열 링크를 복사하세요.` }), copy, copySaid, linkOut);
      kids.push(h('div', { class: 'login-or', text: '또는' }), form, swap, legal.box);
      // The code step (Supabase "Confirm email" on). The sign-up mailed a 6-digit code ({{ .Token }} in the template), typed here so this
      // tab's guest, the one with the coins, is the one linked. It takes the place of everything above but the policy box.
      const codeIn = h('input', { class: 'input', name: 'one-time-code', inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]*', maxLength: 10, placeholder: '6자리 코드', enterkeyhint: 'go', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': '메일로 받은 6자리 코드', style: { fontSize: '22px', letterSpacing: '0.3em', textAlign: 'center' } });
      const codeTitle = h('div', { class: 'callout', style: { marginTop: 0 } });
      const codeMail = h('p', { class: 'note' });
      const codeLead = h('p', { class: 'note' });
      const codeInfo = h('p', { class: 'note', role: 'status', hidden: true });
      const codeErr = h('p', { class: 'note login-err', role: 'alert', hidden: true });
      const codeGo = h('button', { class: 'btn gold cta', type: 'submit' });
      const codeForm = h('form', { class: 'login-form', novalidate: true }, codeIn, codeInfo, codeErr, codeGo);
      const codeAgain = h('button', { class: 'btn ghost', type: 'button' });
      const codeBack = h('button', { class: 'btn ghost', type: 'button', text: '다른 주소로 하기' });
      const codeNodes = [codeTitle, codeMail, codeLead, codeForm, codeAgain, codeBack];
      for (const n of codeNodes) n.hidden = true;
      const formNodes = kids.filter((n) => n && n !== legal.box);
      let saved = [], tick = 0;
      // A result that arrives after the player closed the sheet: its line would never be read, so it is a toast, and a tap reopens the sheet.
      const away = (text, kind = 'err') => { if (sheet !== me) note(text, kind, () => openLogin(), { recover: true }); };
      const paintCode = () => {
        const k = codeKeep;
        if (!k) return;
        const cv = codeView(k.v);
        codeTitle.textContent = cv.title;
        codeMail.replaceChildren(cv.mailLabel + ' ', h('b', { text: cv.email }));
        codeLead.textContent = cv.lead;
        codeGo.textContent = cv.submit;
        codeGo.disabled = cv.submitOff;
        codeIn.disabled = cv.submitOff;
        codeAgain.textContent = cv.resend;
        codeAgain.disabled = cv.resendOff;
        codeBack.disabled = !!k.v.busy;
        codeInfo.textContent = cv.info;
        codeInfo.hidden = !cv.info;
        codeErr.textContent = cv.err;
        codeErr.hidden = !cv.err;
        if (!cv.left && tick) { clearInterval(tick); tick = 0; }
      };
      const ticking = () => { if (!tick && sheet === me) tick = setInterval(paintCode, 1000); };
      const setCode = (ev) => { if (!codeKeep) return null; codeKeep = { ...codeKeep, v: codeStep(codeKeep.v, ev) }; paintCode(); return codeKeep.v; };
      // on: the code step replaces the form (each node's own hidden state comes back with the form).
      const showCode = (on) => {
        if (on !== inCode) {
          inCode = on;
          if (on) { saved = formNodes.map((n) => n.hidden); for (const n of formNodes) n.hidden = true; }
          else formNodes.forEach((n, i) => { n.hidden = saved[i] ?? false; });
          for (const n of codeNodes) n.hidden = !on;
        }
        if (on) { codeIn.value = ''; paintCode(); ticking(); try { codeIn.focus({ preventScroll: true }); } catch { /* not focusable yet */ } }
        else { clearInterval(tick); tick = 0; paint(); sync(); }
      };
      codeIn.addEventListener('input', () => { const d = otpField(codeIn.value); if (d !== codeIn.value) codeIn.value = d; if (codeKeep?.v.err) setCode({ t: 'edit' }); });
      codeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const k = codeKeep;
        if (!k || k.v.busy) return;
        setCode({ t: 'verify' });
        try {
          await hooks.mailCode?.(k.v.email, codeIn.value, k.pw, k.v.via);
          codeKeep = null;
          if (sheet === me) closeSheet();
        } catch (err) {
          const text = err?.message || '코드를 확인하지 못했어요';
          setCode({ t: 'fail', text });
          away(text);
          if (sheet === me) try { codeIn.focus({ preventScroll: true }); codeIn.select(); } catch { /* fine */ }
        }
      });
      codeAgain.addEventListener('click', async () => {
        if (setCode({ t: 'resend' })?.busy !== 'resend') return; // busy, or still counting down
        const email = codeKeep.v.email;
        try {
          await hooks.mailResend?.(email);
          setCode({ t: 'sent' });
          ticking();
        } catch (err) {
          const s = Number(err?.wait) || 0, text = err?.message || '메일을 보내지 못했어요';
          setCode(s ? { t: 'wait', s } : { t: 'fail', text });
          if (s) ticking();
          away(text);
        }
      });
      codeBack.addEventListener('click', () => { codeKeep = null; showCode(false); try { id.focus({ preventScroll: true }); } catch { /* fine */ } });
      host.append(...kids.filter((n) => n && n !== legal.box), ...codeNodes, legal.box);
      foot = sheetFoot(host, submit, swap);
      if (foot) formNodes.push(foot); // the code step hides it with the form
      loginPaint = paint;
      paint();
      sync();
      if (codeKeep) showCode(true); // back to the code this sheet was showing when it closed
      // Is the confirmation on? One public read per page (net.js mailConfirm), asked as the sheet opens so the sign-up form is right.
      const asked = hooks.mailConfirm?.();
      if (asked?.then) asked.then((s) => { mailOnly = s === 'on'; if (sheet === me && !inCode) sync(); }, () => { /* unknown: the id stays allowed */ });
      // opts.onClose: main.js's ?login=1&back= forgets where to go once this sheet closes without a sign-in
      return () => { if (loginPaint === paint) loginPaint = null; clearInterval(tick); tick = 0; try { opts?.onClose?.(); } catch { /* the sheet is closed */ } };
    }, true);
  }
  // In-app browser, back from the system browser: the guest here was linked there and its coins and boards moved (main.js handoverBack).
  function handoverMoved() {
    const browser = (hooks.authEnv?.() || {}).android ? '크롬' : '사파리';
    openSheet('계정으로 옮겼어요', null, (host) => {
      host.append(
        h('div', { class: 'callout', style: { marginTop: 0 } }, `응원 포인트와 전광판을 방금 연결한 계정으로 옮겼어요. 그 계정은 ${browser}에서 로그인한 창에 있으니, 거기서 이어서 하세요.`),
        h('p', { class: 'note', text: '이 앱 안의 화면은 포인트 0인 손님으로 남아 있어요. 여기서 포인트가 0으로 보이는 것은 그 때문이에요.' }),
        h('button', { class: 'btn gold cta', type: 'button', text: '확인', onclick: () => closeSheet() }),
      );
    }, true);
  }
  const bootEl = document.getElementById('boot');
  const bootBar = document.getElementById('bootBar');
  const bootEnter = document.getElementById('bootEnter');
  let entered = false;
  // main.js paintBootLive relabels the enter button for a shared wish link ('' = the normal label).
  // The 3D plaza is the boot card's quiet last choice (2026-11-29): 무료로 전광판 선물하기 and 내 전광판 만들기 come first in index.html
  // (#boot .bootcta). Nothing of the plaza is loaded until 3D 광장 들어가기 (#boot3d, main.js loadPlaza); then the bar and one line show
  // while it comes (no rotating "…하는 중" lines), and this button once it is made.
  const BOOT_GO = '광장에 들어가기';
  let bootWanted = false, bootAuto = false;
  // 2026-12-05 (the owner: the loading line under the buttons moved them): the card is centred once, as it first shows (and again after a resize);
  // what comes later (the live lines, the enter fields, a notice) grows it downward and never moves the buttons above. No loading line
  // under the buttons: the bar runs inside the 3D button (광장 로딩 중…).
  function bootPin() {
    const wrap = bootEl?.querySelector('.wrap');
    if (!wrap || entered) return;
    const kids = [...wrap.children];
    wrap.style.marginTop = ''; wrap.style.marginBottom = ''; wrap.style.alignSelf = '';
    for (const k of kids) { k.style.alignSelf = ''; k.style.marginTop = ''; }
    if (!wrap.offsetParent) return; // a deep link's calm line: no card to pin
    const top = wrap.getBoundingClientRect().top;
    wrap.style.alignSelf = 'start'; wrap.style.marginTop = '0px'; wrap.style.marginBottom = '0px';
    wrap.style.marginTop = `${Math.max(0, top - wrap.getBoundingClientRect().top)}px`;
    // Wide screens centre the card beside the board in one row: each piece keeps the top it has now.
    const was = kids.map((k) => k.offsetTop);
    for (const k of kids) k.style.alignSelf = 'start';
    kids.forEach((k, i) => { const d = was[i] - k.offsetTop; if (d > 0) k.style.marginTop = `${d}px`; });
  }
  if (bootEl) { requestAnimationFrame(bootPin); addEventListener('resize', () => requestAnimationFrame(bootPin)); }
  document.getElementById('boot3d')?.addEventListener('click', (e) => { e.preventDefault(); hooks.plaza?.('tap'); });
  // main.js loadPlaza: the plaza is on its way (a tap, or an address or a last visit that needs it at once).
  function bootWant() {
    if (!bootEl || entered || bootWanted) return;
    bootWanted = true;
    // 2026-11-30 (the owner: the enter button was missing and then appeared, which moved the screen): the 3D link stays where it is, as
    // 광장 로딩 중… that cannot be tapped again; bootReady puts the enter button in this same place.
    const link = document.getElementById('boot3d');
    if (link) { link.classList.add('loading'); link.setAttribute('aria-disabled', 'true'); const lab = link.querySelector('.lab'); if (lab) lab.textContent = '광장 로딩 중…'; }
    if (link && bootBar?.parentElement) link.append(bootBar.parentElement);
    if (bootBar?.parentElement) bootBar.parentElement.hidden = false;
  }
  // The world exists (main.js makeWorld): the enter button comes when it says the city is built, or BOOT_FALLBACK_MS from now.
  function bootMade() {
    plazaUnfail('load');
    setTimeout(() => bootReady(true), BOOT_FALLBACK_MS);
  }
  // A board, a wish or a gift board in the address (main.js PLAZA_AUTO): in at once with the saved nickname (or the new guest's), no card
  // and no tap. Under a maintenance notice the card shows it instead. Sound needs a gesture: it starts on the first tap or key (plazaEnter).
  function bootAutoEnter() {
    if (!bootEl || entered) return;
    if (maintOn) { document.documentElement.classList.remove('deeplink'); bootReady(true); return; }
    bootAuto = true;
    plazaEnter(chars(hooks.nick(), 16).trim() || hooks.nick());
  }
  // The 2D way forward (main.js failInfo): no WebGL ('webgl'), the plaza module did not come ('load', with 다시 시도), or (a phone or an
  // in-app browser) no first frame yet ('slow': it goes again by itself when the frame comes, plazaUnfail). The gift board, wish or board
  // the address named is offered with its own page; /discover is always there. On the boot card while it is up, else over the plaza.
  // 2026-11-29 (growth plan module 3): a visit that came for a gift board (?gb=, or ?focus= of a screen that holds one: main.js failInfo)
  // gets the board's own page as the one gold way: 15초 축하 영상 바로 보기 (/g/<id>: the film and the 2D tower scene, no 3D). Any other
  // visit: 무료로 전광판 선물하기 and the landing's 다른 사람들 전광판 둘러보기. plazaFailInfo: the same box again once the address's gift
  // board is known (the world read came after the failure).
  let failEl = null, failKind = '';
  function plazaFail(kind, info = {}) {
    if (failKind && failKind !== 'slow' && kind === 'slow') return; // a real failure stays
    if (kind === 'slow' && !entered && bootEnter?.dataset.ready) return; // the enter button is already there
    const T = {
      webgl: ['이 브라우저에서는 3D 광장을 열 수 없어요', info.inApp ? `앱 안의 브라우저는 3D를 막아 둘 때가 있어요. ${info.android ? '크롬' : '사파리'}에서 열면 3D 광장을 볼 수 있어요. 선물 전광판은 여기서도 그대로 만들고 볼 수 있어요.` : '선물 전광판은 3D 없이도 그대로 만들고 볼 수 있어요.'],
      load: ['3D 광장을 불러오지 못했어요', '연결이 불안정한 것 같아요. 다시 시도하거나, 3D 없이 선물 전광판을 만들어 보세요.'],
      slow: ['3D 광장이 열리는 데 오래 걸리고 있어요', '기다리면 이어서 열려요. 그동안 3D 없이도 선물 전광판을 만들고 둘러볼 수 있어요.'],
    }[kind] || ['3D 광장을 열 수 없어요', ''];
    const a = (cls, href, text) => h('a', { class: 'bootbtn ' + cls, href, text });
    // 2026-11-29 (the phone pass): the film is promised only for a board known to be revealed (info.gbOpen, main.js); before its reveal the
    // page is a countdown, and while it is not known yet the box names the page alone (drawn again when the board's view comes).
    const gbOpen = !!info.gb && info.gbOpen === true;
    const what = info.gb ? h('p', { class: 'failtext', text: gbOpen ? '선물 페이지에서는 3D 없이 전광판과 15초 축하 영상을 바로 볼 수 있어요.' : info.gbOpen === false ? '이 선물 전광판은 아직 공개 전이에요. 선물 페이지에서 공개까지 남은 시간을 볼 수 있어요.' : '선물 페이지는 3D 없이 바로 열려요.' })
      : info.wish?.txt ? h('div', { class: 'failwish' }, h('b', { text: '“' + info.wish.txt + '”' }), h('span', { text: info.wish.nick ? ' · ' + info.wish.nick : '' }))
        : info.focus ? h('p', { class: 'note', text: `${info.focus} 전광판은 3D 광장에서 보여요.` }) : null;
    const box = h('div', { class: 'plazafail', role: 'alert' },
      h('b', { class: 'failhead', text: T[0] }), T[1] ? h('p', { class: 'failtext', text: T[1] }) : null, what,
      h('div', { class: 'failrow' },
        info.gb ? a('gift', '/g/' + info.gb, gbOpen ? '15초 축하 영상 바로 보기' : '선물 페이지에서 보기') : a('gift', '/gift', '무료로 전광판 선물하기'),
        a('me', '/discover', info.deep ? '둘러보기로 돌아가기' : '다른 사람들 전광판 둘러보기')),
      kind === 'load' ? h('button', { class: 'linkbtn', type: 'button', text: '다시 시도', onclick: () => { plazaUnfail('load'); bootWanted = false; hooks.plaza?.('retry'); } }) : null,
      kind === 'slow' && entered ? h('button', { class: 'linkbtn', type: 'button', text: '계속 기다리기', onclick: () => plazaUnfail('slow') }) : null);
    plazaUnfail();
    failKind = kind;
    if (!entered && bootEnter) {
      document.documentElement.classList.remove('deeplink'); // a deep link's calm screen gives way to the card with the way forward
      if (kind !== 'slow' && bootBar?.parentElement) bootBar.parentElement.hidden = true;
      bootEnter.replaceChildren(box);
      bootEnter.hidden = false;
      requestAnimationFrame(bootPin); // a deep link's card shows only now
    } else {
      box.classList.add('over', 'glass');
      document.body.append(box);
    }
    failEl = box;
  }
  // The address's gift board became known after the box went up (main.js: the world read named the ?focus= screen's board).
  function plazaFailInfo(info = {}) {
    if (!failEl || !failKind || !info.gb) return;
    const k = failKind; failKind = '';
    plazaFail(k, info);
    if (!failKind) failKind = k; // it kept the box it had (a slow notice under a ready enter button)
  }
  function plazaUnfail(only) {
    if (!failEl || (only && failKind !== only)) return;
    const inCard = failEl.parentElement === bootEnter;
    failEl.remove();
    failEl = null; failKind = '';
    if (inCard && !bootEnter.dataset.ready) {
      bootEnter.hidden = true;
      if (bootWanted && bootBar?.parentElement) bootBar.parentElement.hidden = false;
    }
  }
  let bootLabel = '', bootGo = null;
  function bootLabelSet(text) {
    bootLabel = String(text || '');
    if (bootGo) { const lab = bootGo.querySelector('.lab'); if (lab) lab.textContent = bootLabel || BOOT_GO; else bootGo.textContent = bootLabel || BOOT_GO; }
  }
  // The enter button comes when the world says the city is built (onReady); after BOOT_FALLBACK_MS it comes anyway, with
  // "도시를 불러오는 중…" kept on the card, and a player who enters before the city's collision is in waits with input
  // locked (lockUntilBuilt) instead of walking through the buildings that are about to appear.
  const BOOT_FALLBACK_MS = 12000;
  function bootReady(early = false) {
    if (!bootEl || entered || bootEnter?.dataset.ready) return;
    if (failKind === 'webgl' || failKind === 'load') return; // nothing to enter: the 2D way forward stays
    plazaUnfail();
    if (bootEnter) bootEnter.dataset.ready = '1';
    const loading = early && !hooks.built?.();
    if (bootBar && !loading) bootBar.style.width = '100%';
    if (bootBar?.parentElement && !loading) bootBar.parentElement.hidden = true;
    if (loading) {
      const t = setInterval(() => {
        if (!hooks.built?.() && !entered) return;
        clearInterval(t);
        if (entered) return;
        if (bootBar) bootBar.style.width = '100%';
        if (bootBar?.parentElement) bootBar.parentElement.hidden = true;
      }, 300);
    }
    const known = hooks.hasSession?.();
    const nick = h('input', { class: 'input', maxLength: 16, value: hooks.nick(), placeholder: '닉네임', 'aria-label': '닉네임', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' });
    const go = h('button', { class: 'btn enter-go pulse', type: 'button' });
    const plazaIco = document.querySelector('#boot3d .ico');
    if (plazaIco) go.append(plazaIco.cloneNode(true));
    go.append(h('span', { class: 'lab', text: bootLabel || BOOT_GO }));
    const nickErr = h('p', { class: 'note', role: 'alert', hidden: true }); // on the boot card: a toast would sit under it
    bootGo = go;
    const plazaLink = document.getElementById('boot3d');
    if (plazaLink) plazaLink.hidden = true; /* the button in this row is the way in once the city is ready */
    const enter = () => {
      if (entered) return;
      // 네온봇N is the seeded bots' name: a typed one is refused here, a stored one is dropped for the default.
      const name = chars(known ? hooks.nick() : nick.value, 16).trim() || hooks.nick();
      if (nickRefused(name) && !known) { nickErr.textContent = '그 이름은 쓸 수 없어요'; nickErr.hidden = false; nick.focus?.(); return; }
      plazaEnter(name);
    };
    go.addEventListener('click', enter);
    nick.addEventListener('keydown', (e) => { if (e.key === 'Enter') enter(); });
    // A returning player on a new device signs in before entering; the sheet opens over this card (renderAccount shows it to a guest only).
    bootLogin = h('button', { class: 'linkbtn boot-login', type: 'button', text: '이미 계정이 있어요 · 로그인', hidden: !(accountView.ready && accountView.guest && !accountView.linked), onclick: () => openLogin() });
    const rest = known ? [bootLogin] : [nick, nickErr, bootLogin];
    const bootFields = [go, ...rest];
    if (maintOn) { maintSaved = bootFields; bootEnter.replaceChildren(maintCard(maintOn)); }
    else { document.querySelector('#boot .bootlinks')?.prepend(go); bootEnter.replaceChildren(...rest); }
    bootEnter.hidden = false;
    if (!coarse && !maintOn) setTimeout(() => go.focus(), 60);
  }
  // 점검 (launch plan 상4, main.js maintShow): while a notice is on, the boot card shows it in place of 입장하기, and the button comes back by
  // itself when it ends. A player already inside is not moved: one toast per notice.
  let maintOn = null, maintSaved = null, maintTold = '';
  function maintCard(m) {
    const t = maintLines(m);
    return h('div', { class: 'bootlive maintcard', role: 'status', 'aria-live': 'polite' },
      h('b', { text: t.title }), h('div', { text: t.msg }), h('div', { text: t.end }), h('div', { class: 'note', text: '1분마다 다시 확인해요. 열리면 이 화면에서 바로 입장할 수 있어요.' }));
  }
  function maintSet(m) {
    const v = maintOf(m);
    if (entered) {
      const key = v ? v.msg + '|' + v.until : '';
      if (v && maintTold !== key) note(`점검 안내: ${v.msg} 지금 하던 것은 그대로 이어서 할 수 있어요.`, '', null, { ms: 8000 });
      maintTold = key;
      maintOn = v;
      return;
    }
    maintOn = v;
    if (!bootEnter?.dataset.ready) return; // bootReady draws whichever it is
    if (v) { if (!maintSaved) maintSaved = [...bootEnter.childNodes]; bootEnter.replaceChildren(maintCard(v)); bootEnter.hidden = false; }
    else if (maintSaved) { bootEnter.replaceChildren(...maintSaved); maintSaved = null; }
  }
  // In: the boot card's button (a name it checked) or a deep link (bootAutoEnter, no gesture). Audio and fullscreen want a gesture: with none
  // (the deep link) the sound is still asked for here and starts on the first tap or key, and fullscreen is not asked for at all.
  function plazaEnter(name) {
    if (entered) return;
    entered = true;
    setTimeout(renderPrompt, 0); // the board bar waits for this (renderPrompt barOn)
    const color = hooks.color(), species = hooks.species();
    trackEvent('enter_square', { load_ms: Math.round(performance.now()) });
    ac();
    sfx.engine();
    cityStart();
    if (!bootAuto) askFullscreen();
    else {
      const wake = () => { removeEventListener('pointerdown', wake, true); removeEventListener('keydown', wake, true); ac(); musicVisible(true); };
      addEventListener('pointerdown', wake, true);
      addEventListener('keydown', wake, true);
    }
    hooks.enter({ nick: botNick(name) ? '네온손님' : name, color, species });
    renderProfile();
    hooks.arrive?.();
    attend();
    bootEl.classList.add('gone');
    setTimeout(() => bootEl.remove(), 900);
    maybeStarterToast();
    helpFade();
    coachStart();
    setTimeout(() => { guestWarnDue = true; renderAccount(); }, GUEST_WARN_MS);
    lockUntilBuilt();
  }
  // Entered before the city (and its collision) is in: movement waits under its own owner, 'city', and that owner is
  // released as soon as the city is built, whatever else (a sheet, bake, dance) holds a lock of its own at that moment.
  function lockUntilBuilt() {
    if (!hooks.built || hooks.built()) return;
    hooks.lockInput(true, 'city');
    note(bootAuto ? '전광판으로 가는 중…' : '도시를 불러오는 중…'); // a deep link: where it is going, not what is loading
    const t = setInterval(() => {
      if (!hooks.built()) return;
      clearInterval(t);
      hooks.lockInput(false, 'city');
    }, 250);
  }
  if (!window.__ktsLand && !new URLSearchParams(location.search).get('policy')) {
    window.__ktsLand = 1;
    trackEvent('page_landing', landingProps()); // src, inapp (and utm): where this visit came from, by kind (plaza-account.js landingFacts)
  }

  function wrapPaper(g, text, x, y, maxW, lineH) {
    const glyphs = Array.from(text);
    let line = '', yy = y;
    for (const ch of glyphs) {
      const trial = line + ch;
      if (g.measureText(trial).width > maxW && line) { g.fillText(line, x, yy); line = ch; yy += lineH; }
      else line = trial;
    }
    if (line) g.fillText(line, x, yy);
  }
  async function downloadPaper() {
    const slot = proof.dataset.slot || 'MAIN_TOP';
    const nick = hooks.nick?.() || '손님';
    const c = document.createElement('canvas');
    c.width = 1080;
    c.height = 1350;
    c.hidden = true;
    const g = c.getContext('2d');
    g.fillStyle = '#f3ecdf';
    g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = '#1a1208';
    g.fillRect(0, 0, 1080, 150);
    g.fillStyle = '#fff8e8';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 28px sans-serif';
    g.fillText('THE NEW YORK WISH TIMES - BREAKING NEWS', 540, 62);
    g.font = '700 22px sans-serif';
    g.fillText('TIMES SQUARE  ·  Wish Board', 540, 112);
    const board = boardById(slot) || { slot_id: slot, emoji: '🔥', bg_theme: 'gold_luxury', text_color: '#fff6d0', line1: nick, holder_name: nick, holder_id: 'preview' };
    const art = makeCanvas(960, 540);
    paintBillboard(art, board);
    g.drawImage(art, 60, 190, 960, 420);
    try {
      const blob = await hooks.capture?.();
      if (blob) {
        const bmp = await createImageBitmap(blob);
        g.drawImage(bmp, 60, 630, 960, 300);
        bmp.close?.();
      }
    } catch { /* the plaza view can be busy; the masthead and board still save */ }
    g.fillStyle = '#1a1208';
    g.textAlign = 'center';
    g.font = '900 36px sans-serif';
    wrapPaper(g, `속보: ${nick}, 가상 타임스퀘어 명당 전광판에 이름을 걸다!`, 540, 980, 960, 46);
    g.font = '700 24px sans-serif';
    g.fillText('지금 광장에 들어와 이 전광판을 확인하세요', 540, 1220);
    g.font = '600 20px sans-serif';
    g.fillText(SITE.replace(/\/+$/, ''), 540, 1280); // this page's own origin (plaza-account.js SITE)
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'new-york-wish-times.png';
    a.click();
    note('신문을 저장했어요', 'ok');
  }
  async function writeClip(text) {
    if (!text || !navigator.clipboard?.writeText) return false;
    try {
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), 1200)),
      ]);
      return true;
    } catch { return false; }
  }
  // into: a box on the current screen for the manual-copy fallback (else a small sheet opens).
  async function copyInvite(slot, who = '', into = null) {
    const opts = who ? { gift: true } : {};
    const link = cardUrl(slot, opts);
    if (!link) { note('이 칸은 초대 링크를 만들 수 없어요', 'err'); return; }
    const line = who
      ? `🎁 ${who}님! ${hooks.nick?.() || '친구'}님이 가상 타임스퀘어 전광판에 당신만을 위한 깜짝 메시지를 걸었습니다! 지금 바로 링크를 눌러 그 전광판을 확인해 보세요 👉`
      : '가상 타임스퀘어 전광판에 내 문구를 걸었어요! 링크 누르면 내 전광판 앞으로 바로 이동합니다 👉';
    const how = await sendLink({ kind: 'invite', text: line, url: link, into });
    if (how === 'copied') {
      trackEvent('share_send', { slot });
      note('초대 문구를 복사했어요', 'ok', null, { key: 'copied' });
    }
  }
  // ---- proof bar: after a claim or a plot purchase. One way in (showProof), one way out (leaveProof).
  // This moment's "계정 연결 +300" and "알림 받기" are buttons here (overlay.js proofOffers); their sheets do not open for it.
  const proofText = h('p');
  const proofCopy = h('div', { class: 'manual-copy', hidden: true });
  const recText = h('b', { class: 'tnum' });
  const recRow = h('div', { class: 'rec-row', hidden: true }, recText, h('button', { class: 'btn ghost', type: 'button', text: '취소', onclick: () => clipStop?.() }));
  const proofClip = h('button', { class: 'btn ghost', type: 'button', text: '5초 영상 저장', onclick: () => recordClip() });
  const proofLink = h('button', { class: 'btn ghost', type: 'button', text: '계정 연결 +300', hidden: true, onclick: () => { leaveProof({ quiet: true }); openLogin(); } });
  const proofPush = h('button', { class: 'btn ghost', type: 'button', hidden: true, onclick: () => proofPushOn() }, ...withIcon('bell', '내 전광판 소식 알림 받기'));
  const proof = h('div', { class: 'glass proof', hidden: true },
    proofText,
    proofCopy,
    recRow,
    h('button', { class: 'btn gold', type: 'button', onclick: () => copyInvite(proof.dataset.slot || 'MAIN_TOP', proof.dataset.gift || '', proofCopy) }, ...withIcon('link', '초대 문구 복사하기')),
    h('button', { class: 'btn ghost', type: 'button', text: '사진 찍어 공유', onclick: () => proofShot() }),
    proofClip,
    h('button', { class: 'btn ghost', type: 'button', onclick: () => downloadPaper() }, ...withIcon('news', '신문으로 저장')),
    proofLink,
    proofPush,
    h('button', { class: 'btn ghost', type: 'button', text: '둘러보기', onclick: () => leaveProof() }),
    // 출시 예정 (soon.js): one quiet text link after a board was hung; the four cards open in their own sheet (src 'plaza'), never on the bar.
    ENABLE_COMING_SOON ? h('button', { class: 'linkbtn proof-soon', type: 'button', text: '준비 중인 기능 보기', onclick: () => openSoon() }) : null,
  );
  root.append(proof);
  // The coming features (soonrules.js): opening the sheet leaves the bar (openSheet does), so nothing is covered.
  function openSoon() { openSheet(['wish', '준비 중인 기능'], null, (host) => { host.append(soonBlock({ src: 'plaza', heading: false })); }, true); }
  let proofNext = null, clipStop = null;
  // The one way out. Whatever else happens, input is unlocked, the focus camera ends (keepFocus: a photo frames the board
  // next and ends it itself) and the bar's history entry goes. quiet: something else takes over (a sheet, the photo), so
  // the follow-up that waited for the bar (the chain upsell) is dropped.
  function leaveProof({ keepFocus = false, quiet = false } = {}) {
    if (proof.hidden) return false;
    try {
      clipStop?.();
      proof.hidden = true;
      proof.classList.remove('rec');
      recRow.hidden = true;
      root.classList.remove('proofing');
      document.body.classList.remove('has-proof');
    } finally {
      hooks.lockInput?.(false, 'proof');
      if (!keepFocus) hooks.endFocus?.();
      syncBack();
    }
    const next = proofNext;
    proofNext = null;
    if (next && !quiet) next();
    else if (quiet) setTimeout(pumpQueued, 0);
    else pumpQueued();
    return true;
  }
  // "사진 찍어 공유": leave the bar, frame the board, take the photo and open the photo/share sheet for that board.
  async function proofShot() {
    const slot = proof.dataset.slot;
    leaveProof({ keepFocus: true, quiet: true });
    if (slot) hooks.frameBillboard?.(slot);
    try { await openShot({ slot }); } finally { hooks.endFocus?.(); }
    askShot();
  }
  // "5초 영상 저장": the bar shows "녹화 중 5…1" and a cancel while share.js saveClip records the view.
  const clipOk = () => { try { return typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream; } catch { return false; } };
  async function recordClip() {
    if (clipStop || proof.hidden) return;
    const slot = proof.dataset.slot;
    const ctl = new AbortController();
    let left = 5;
    const paint = () => { recText.textContent = `녹화 중 ${left}`; };
    paint();
    const tick = setInterval(() => { left = Math.max(1, left - 1); paint(); }, 1000);
    clipStop = () => ctl.abort();
    proof.classList.add('rec');
    recRow.hidden = false;
    if (slot) hooks.frameBillboard?.(slot);
    let clip = null;
    try { clip = await hooks.saveClip?.({ signal: ctl.signal }); } catch { clip = null; }
    finally {
      clearInterval(tick);
      clipStop = null;
      proof.classList.remove('rec');
      recRow.hidden = true;
    }
    if (ctl.signal.aborted) { note('녹화를 취소했어요'); return; }
    if (!clip) { note('이 브라우저에서는 영상을 저장할 수 없어요. 사진 찍어 공유를 써 주세요', 'err'); return; }
    note('5초 영상을 기기에 저장했어요', 'ok');
    askShot();
  }
  async function proofPushOn() {
    const r = await pushTap(proofPush);
    if (r?.ok) proofPush.hidden = true;
  }
  // Push offer moments: 'share' (after a photo share), 'wish' (first wish of the day), 'claim' (only when the proof bar,
  // which carries that ask as a button, was skipped). ftue.js pushAsk decides. holdMs: not before this long from now; the
  // 60 s a queued offer may wait (PUSH_QUEUE_MS) then run from the end of the hold. frame() pumps a waiting offer every second.
  try { pushOffered = sessionStorage.getItem('kts_push_offered') === '1'; } catch { /* private mode: per page */ }
  let pushHoldUntil = 0;
  function queuePushOffer(kind = 'share', holdMs = 0) {
    if (pushOffered) return;
    pushQueued = PUSH_WHY[kind] ? kind : 'share';
    pushHoldUntil = Date.now() + Math.max(0, Number(holdMs) || 0);
    pushQueuedAt = pushHoldUntil;
    pumpQueued();
  }
  function pushSupported() {
    try { return typeof Notification !== 'undefined' && !!navigator.serviceWorker && 'PushManager' in window; } catch { return false; }
  }
  const PUSH_FAIL = '이 브라우저에서는 지금 알림을 켜지 못했어요. 잠시 뒤 다시 누르거나 크롬·사파리 최신 버전에서 해 주세요.';
  const PUSH_TESTED = '방금 이 기기로 시험 알림을 보냈어요. 화면 위나 알림 센터에 떴는지 보세요.';
  // 2026-11-29 (the owner: "알림 켜기 하면 뭔가 반응이 아무것도 없는데 켜진 게 맞는지 확인하고 싶어"): every 알림 button says "알림 켜는 중…"
  // the moment it is pressed (disabled, aria-busy); push.js subscribePush ends every tap within its budget with a line; on success a toast,
  // a test notification on this device, and where the button was a "알림 켜짐" that is not a button. A failure after the browser allowed it
  // is said as the server's or the network's (r.granted). One tap at a time across the sheet, the wish card and the proof bar. -> r or null.
  let pushBusy = false;
  async function pushTap(btn) {
    if (pushBusy || btn?.disabled) return null;
    pushBusy = true;
    const face = btn ? [...btn.childNodes] : [];
    const mark = () => { if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.replaceChildren(...withIcon('bell', '알림 켜는 중…')); } };
    let r = null;
    try { r = await subscribePush({ test: true, busy: mark }); } catch { r = { ok: false, code: 'subscribe', hint: PUSH_FAIL, granted: false, tested: false }; }
    finally { pushBusy = false; if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.replaceChildren(...face); } }
    if (r.ok) { trackEvent('push_on'); note(r.tested ? '알림을 켰어요. 시험 알림을 보냈어요' : '알림을 켰어요', 'ok'); }
    else note(msgText(r.hint) || PUSH_FAIL, r.granted ? 'err' : '');
    pushPaint();
    return r;
  }
  // 설정 › 알림: the row says this device's state (push.js readPush / pushView: 켜짐, 꺼짐, 차단됨, 이 브라우저는 안 돼요) and opens the sheet
  // that offers what fits it. pushPaint reads it again after anything that may have changed it.
  let pushEm = null;
  function pushPaint() {
    const em = pushEm;
    if (!em) return;
    readPush().then((s) => { if (em === pushEm) em.textContent = pushView(s).label; }).catch(() => { });
  }
  function pushSetRow() {
    pushEm = h('em', { text: '확인 중' });
    pushPaint();
    return h('button', { type: 'button', onclick: () => openPushSheet() }, h('span', { text: '알림' }), pushEm, icon('chevronRight'));
  }
  // The 알림 sheet (an offer, or 설정 › 알림): this device's state first, then what can be done about it: 알림 받기 while off; while on, a
  // test notification and 알림 끄기 (DELETE /rt/push, the browser's unsubscribe); while blocked, how to allow it and a second look.
  function openPushSheet(kind = '', offer = false) {
    let done = false;
    openSheet('알림', null, (host) => {
      const why = PUSH_WHY[kind] || '';
      const box = h('div', { class: 'push-box', 'aria-live': 'polite' });
      host.append(...present([why ? h('p', { class: 'push-why', text: why }) : null, box]));
      let state = '', said = '';
      const again = async (line = '') => { state = await readPush(); said = line; paint(); pushPaint(); };
      function paint() {
        const v = pushView(state);
        const kids = [];
        if (!state) kids.push(h('p', { class: 'note', text: '알림 상태를 확인하는 중…' }));
        else if (state === 'on') kids.push(h('p', { class: 'push-on' }, icon('check'), h('b', { text: '알림 켜짐' })), h('p', { class: 'note', text: v.line }));
        else kids.push(h('p', { class: 'note', text: v.line }));
        if (said && said !== v.line) kids.push(h('p', { class: 'note push-said', role: 'status', text: said }));
        if (state === 'off') kids.push(h('button', { class: 'btn gold', type: 'button', onclick: async (ev) => {
          const r = await pushTap(ev.currentTarget);
          if (!r) return;
          if (r.ok) { done = true; state = 'on'; said = r.tested ? PUSH_TESTED : ''; paint(); return; }
          await again(msgText(r.hint));
        } }, ...withIcon('bell', '알림 받기')));
        if (state === 'on') {
          kids.push(h('button', { class: 'btn ghost', type: 'button', onclick: (ev) => busyTap(ev.currentTarget, async () => {
            said = (await testPush()) ? PUSH_TESTED : '시험 알림을 보내지 못했어요. 브라우저 설정에서 이 사이트의 알림이 켜져 있는지 확인해 주세요.';
            paint();
          }) }, ...withIcon('bell', '시험 알림 보내기')));
          kids.push(h('button', { class: 'linkbtn push-off', type: 'button', text: '알림 끄기', onclick: (ev) => busyTap(ev.currentTarget, async () => {
            const ok = await unsubscribePush();
            await again(ok ? '알림을 껐어요. 이 기기로는 더 보내지 않아요.' : '알림을 끄지 못했어요. 브라우저 설정에서 이 사이트의 알림을 꺼 주세요.');
            if (ok) note('알림을 껐어요', 'ok');
          }) }));
        }
        if (state === 'blocked') kids.push(h('button', { class: 'btn ghost', type: 'button', text: v.btn, onclick: (ev) => busyTap(ev.currentTarget, () => again('')) }));
        if (offer && state !== 'on') kids.push(h('button', { class: 'btn ghost', type: 'button', text: '나중에', onclick: () => backSheet() }));
        fill(box, ...kids);
      }
      paint();
      readPush().then((s) => { if (!state) { state = s; paint(); } }).catch(() => { state = 'off'; paint(); });
      // Closed without subscribing: do not offer again for 3 days.
      // Replaced by another sheet is not a "no".
      return () => { pushPaint(); if (offer && !done && !replacingSheet) store(PUSH_ASK_KEY, Date.now()); };
    }, true);
  }
  function maybeOfferPush() {
    if (!pushQueued || pushOffered) return;
    let permission = '';
    try { permission = typeof Notification !== 'undefined' ? Notification.permission : ''; } catch { permission = ''; }
    const v = pushAsk({
      supported: pushSupported(),
      permission,
      offered: pushOffered,
      dismissedAt: recall(PUSH_ASK_KEY, 0),
      now: Date.now(),
      // Never on top of play (screenBusy: a sheet, a celebration or its bar, the focus camera, bake/dance, a taxi, lounge, the
      // photo countdown), never before 다녀간 사이, and not while a hold runs.
      busy: screenBusy() || !!awayWant || Date.now() < pushHoldUntil,
      newbie: !!newbieOn,
      queuedAt: pushQueuedAt,
    });
    if (v === 'wait') return;
    const kind = pushQueued;
    pushQueued = false;
    if (v !== 'open') return;
    pushOffered = true;
    try { sessionStorage.setItem('kts_push_offered', '1'); } catch { /* private mode */ }
    openPushSheet(kind, true);
  }
  // The inline offer in the my-wish card. Not a pop-up, so newcomers get it too; showing it is this session's offer.
  let pushInlineMsg = '';
  function pushRow() {
    if (!pushInline) {
      let permission = '';
      try { permission = typeof Notification !== 'undefined' ? Notification.permission : ''; } catch { permission = ''; }
      const v = pushAsk({ supported: pushSupported(), permission, offered: pushOffered, dismissedAt: recall(PUSH_ASK_KEY, 0), now: Date.now(), placement: 'inline' });
      if (v !== 'open') return null;
      pushInline = 'shown';
      pushOffered = true;
      pushQueued = false;
      try { sessionStorage.setItem('kts_push_offered', '1'); } catch { /* private mode */ }
    }
    if (pushInline === 'later') return null;
    const row = h('div', { class: 'wish-push' });
    const paintRow = () => {
      if (pushInline === 'later') { row.remove(); return; }
      // On: a state, not a button (pushTap: the toast and the test notification came with it).
      if (pushInline === 'done') { fill(row, h('p', { class: 'push-on' }, icon('check'), h('b', { text: '알림 켜짐' })), h('p', { class: 'note ok', text: msgText(pushInlineMsg) })); return; }
      fill(row,
        h('p', { class: 'wish-push-q' }, ...withIcon('bell', '하트가 오면 바로 알려 드릴까요?')),
        h('div', { class: 'wish-push-act' },
          h('button', { class: 'btn ghost', type: 'button', text: '알림 켜기', onclick: async (e) => {
            const r = await pushTap(e.currentTarget);
            if (!r) return;
            if (r.ok) { pushInline = 'done'; pushInlineMsg = r.tested ? PUSH_TESTED : msgText(r.hint); }
            else pushInlineMsg = msgText(r.hint) || PUSH_FAIL;
            paintRow();
          } }),
          h('button', { class: 'wish-push-later', type: 'button', text: '나중에', onclick: () => { store(PUSH_ASK_KEY, Date.now()); pushInline = 'later'; paintRow(); } })),
        pushInlineMsg ? h('p', { class: 'note', role: 'status', text: msgText(pushInlineMsg) }) : null,
      );
    };
    paintRow();
    return row;
  }
  // ---- 주간 기록 (recap.js): what this browser saw of the week, kept in kts_wk. Written only when something changed.
  const wkWrite = (next) => { if (next) store(RECAP_KEY, next); };
  function wkNoteDay(streak) { wkWrite(noteDay(recall(RECAP_KEY, null), kstDay(), streak)); }
  let wkAt = 0;
  // Every few seconds, from the 1 s tick: how many boards I hold and the hearts on my wish, as they stand.
  function wkTick(now) {
    if (!entered || now - wkAt < 5000) return;
    wkAt = now;
    const raw = recall(RECAP_KEY, null);
    if (hooks.actorId?.() && world.billboards.length) wkWrite(noteHeld(raw, myBoards().length));
    wkWrite(noteHearts(recall(RECAP_KEY, null), hooks.wishData?.()?.mine));
  }

  // ---- 홈 화면 추가 (install.js): one small card per browser, ever, from the 2nd day of visiting, after something meaningful happened in this visit.
  // Never over a sheet, a celebration or anything else screenBusy() knows; it steps aside while one is up and comes back when the screen is free.
  const a2hs = { act: { wish: false, claim: false }, enteredAt: 0, el: null, mode: '', free: 0, shownMs: 0 };
  const A2HS_SHOW_MS = 25000; // not answered in this long: it goes away on its own (the offer is spent)
  const installNow = () => installMode({ standalone: isStandalone(), event: window.__ktsInstall, ios: isIosSafari(navigator.userAgent, navigator.maxTouchPoints) });
  // True while something that came first (a queued 다녀간 사이, push offer, account prompt, last week's card) or the screen itself is in the way.
  const homeBusy = () => screenBusy() || !!awayWant || !!pushQueued || Date.now() < pushHoldUntil || linkWant || !!recapCard.rec || recapCard.state === 'fetching';
  // A touch screen too short for this card above the bottom-centre controls, or a phone on its side (install.js
  // INSTALL_CRAMPED_Q): it waits like it does for a sheet, and shows once there is room.
  const homeCramped = { ios: matchMedia(INSTALL_CRAMPED_Q.ios), prompt: matchMedia(INSTALL_CRAMPED_Q.prompt) };
  const homeNoRoom = (mode) => coarse && !!mode && homeCramped[mode === 'ios' ? 'ios' : 'prompt'].matches;
  function closeHome(how) {
    if (!a2hs.el) return;
    a2hs.el.remove();
    a2hs.el = null;
    if (how) trackEvent('install_prompt', { how });
  }
  function openHome(mode) {
    store(A2HS_KEY, Date.now()); // shown = spent, whatever the player does with it
    const done = (how) => closeHome(how);
    const body = mode === 'ios'
      ? h('div', { class: 'a2hs-steps' }, h('p', { class: 'a2hs-t', text: INSTALL_COPY.title }), h('ol', null, ...INSTALL_COPY.iosSteps.map((s) => h('li', { text: s }))))
      : h('p', { class: 'a2hs-t', text: INSTALL_COPY.title });
    const add = mode === 'ios'
      ? h('button', { class: 'btn gold', type: 'button', text: INSTALL_COPY.iosOk, onclick: () => done('ios_ok') })
      : h('button', { class: 'btn gold', type: 'button', text: INSTALL_COPY.add, onclick: async (e) => {
        e.currentTarget.disabled = true;
        const ev = window.__ktsInstall;
        window.__ktsInstall = null; // a captured event can be prompted once
        let outcome = '';
        try { await ev.prompt(); outcome = (await ev.userChoice)?.outcome || ''; } catch { outcome = ''; }
        done(outcome === 'accepted' ? 'accept' : 'dismiss');
      } });
    const el = h('div', { class: 'glass a2hs', role: 'region', 'aria-label': '홈 화면에 추가' }, body,
      h('div', { class: 'a2hs-act' }, add, mode === 'ios' ? null : h('button', { class: 'a2hs-later', type: 'button', text: INSTALL_COPY.later, onclick: () => done('later') })));
    toasts.prepend(el); // in the floating stack, under the toasts (index.html .a2hs)
    a2hs.el = el;
    a2hs.mode = mode;
    a2hs.shownMs = 0;
    trackEvent('install_prompt', { how: mode === 'ios' ? 'ios' : 'shown' });
  }
  function pumpHome(now) {
    if (!entered) return;
    if (!a2hs.enteredAt) a2hs.enteredAt = Date.now();
    const mode = a2hs.el ? a2hs.mode : installNow();
    const busy = homeBusy() || homeNoRoom(mode);
    if (a2hs.el) {
      a2hs.el.hidden = busy; // a sheet came up: the card waits behind it, it never sits on top
      if (!busy && (a2hs.shownMs += 1000) >= A2HS_SHOW_MS) closeHome('timeout');
      return;
    }
    // quiet for 3 ticks first, so it never lands on the moment a sheet or a celebration just closed
    a2hs.free = busy ? 0 : a2hs.free + 1;
    if (a2hs.free < 3) return;
    if (installDue({ mode, done: recall(A2HS_KEY, 0), visits: recall(VISITS_KEY, null), act: a2hs.act, playMs: Date.now() - a2hs.enteredAt, busy, newbie: !!newbieOn })) openHome(mode);
  }

  // ---- 주간 돌아보기 (recap.js): the first entry of a KST ISO week, for a browser that was active last week. One request (GET /rt/recap) per week, made
  // only when the card is about to open, and its answer (or its failure) is kept in kts_wk_me so a reload does not ask again.
  const RECAP_ME_KEY = 'kts_wk_me', RECAP_WAIT_MS = 10000, RECAP_DROP_MS = 10 * 60e3;
  const recapCard = { state: '', rec: null, me: null, free: 0, since: 0 };
  async function recapFetch(week) {
    const kept = recall(RECAP_ME_KEY, null);
    if (kept && kept.week === week) return kept.me || null;
    let me = null;
    try { me = await Promise.race([Promise.resolve(hooks.recap?.()), new Promise((r) => setTimeout(() => r(null), 6000))]); } catch { me = null; }
    store(RECAP_ME_KEY, { week, me: me || null });
    return me || null;
  }
  function openRecap(rec, me) {
    store(RECAP_SHOWN_KEY, weekOf());
    trackEvent('week_recap', { how: 'shown' });
    openSheet(['trophy', '지난주 돌아보기'], null, (host) => {
      const rows = recapLines(rec, me);
      const box = h('div');
      host.append(
        h('p', { class: 'note', text: me && me.rank >= 1 ? '지난주 이렇게 보냈어요' : '지난주 다녀가신 기록이에요' }),
        h('div', { class: 'recap-list' }, ...rows.map((r) => h('div', { class: 'recap-row' }, h('span', { text: r.label }), h('b', { class: 'tnum', text: r.value })))),
        h('button', { class: 'btn gold', type: 'button', text: '공유하기', onclick: (e) => busyTap(e.currentTarget, async () => {
          const how = await sendLink({ kind: 'recap', text: recapShareText(rec, me), url: SITE, native: true, into: box });
          if (how && how !== 'cancel' && how !== 'busy') trackEvent('week_recap', { how: 'share' });
        }) }),
        box,
        h('button', { class: 'btn ghost', type: 'button', text: '닫기', onclick: () => backSheet() }),
      );
    }, true, 'recap');
  }
  function pumpRecap() {
    if (!entered || recapCard.state === 'done') return;
    if (!recapCard.state) {
      if (Date.now() - a2hs.enteredAt < RECAP_WAIT_MS) return; // 다녀간 사이 and the intro go first
      // A newcomer's week is not "last week's"; whether this is one is known once the plaza list is in.
      if (newbieOn === null) return;
      const rec = recapDue({ raw: recall(RECAP_KEY, null), shown: recall(RECAP_SHOWN_KEY, ''), newbie: !!newbieOn });
      if (!rec) { recapCard.state = 'done'; return; }
      recapCard.state = 'wait'; recapCard.rec = rec; recapCard.since = Date.now();
    }
    if (recapCard.state === 'wait') {
      if (Date.now() - recapCard.since > RECAP_DROP_MS) { recapCard.state = 'done'; recapCard.rec = null; return; }
      const busy = screenBusy() || !!awayWant || !!pushQueued || Date.now() < pushHoldUntil || linkWant;
      recapCard.free = busy ? 0 : recapCard.free + 1;
      if (recapCard.free < 3) return;
      recapCard.state = 'fetching';
      recapFetch(weekOf()).then((me) => { recapCard.me = me; recapCard.state = 'ready'; });
      return;
    }
    if (recapCard.state === 'ready') {
      if (Date.now() - recapCard.since > RECAP_DROP_MS) { recapCard.state = 'done'; recapCard.rec = null; return; }
      if (screenBusy() || awayWant) return; // the player did something meanwhile: it waits (the answer is kept, no second request)
      const { rec, me } = recapCard;
      recapCard.state = 'done'; recapCard.rec = null;
      openRecap(rec, me);
    }
  }
  // 다녀간 사이 (main.js builds the rows with ftue.js awayRows). Queued like the push offer; it goes first.
  function openAway(rows, onClose) {
    if (!Array.isArray(rows) || !rows.length) return;
    awayWant = { rows: rows.slice(0, 6), onClose, at: Date.now() };
    pumpQueued();
  }
  function maybeAway() {
    if (!awayWant) return false;
    if (newbieOn || Date.now() - awayWant.at > 120000) { awayWant = null; return false; }
    // Never on top of play: a sheet (claim wizard included), a celebration, the focus camera, bake/dance, a taxi, lounge/watch.
    if (screenBusy()) return false;
    const { rows, onClose } = awayWant;
    awayWant = null;
    openSheet('다녀간 사이', null, (host) => {
      const acted = new Set();
      const go = (r) => {
        acted.add(r);
        if (r.kind === 'taken') { openBillboard(r.slot); return; }
        if (r.kind === 'look') { closeSheet(); hooks.focusShot?.(r.slot); return; }
        openWish({ from: 'away' });
      };
      const lead = rows.findIndex((r) => r.kind === 'taken'); // one amber button: the first board to take back
      host.append(h('div', { class: 'away-list' }, ...rows.map((r, i) => h('div', { class: 'away-row' },
        h('p', { text: msgText(r.text) }),
        h('button', { class: i === lead ? 'btn gold' : 'btn ghost', type: 'button', text: msgText(r.label), onclick: () => go(r) }),
      ))));
      // Closed by the player (✕, back, Escape, backdrop): every row was seen. Closed by going to look at one: only the rows acted on.
      return () => { try { onClose?.(rows, { acted: [...acted], explicit: !closingAll }); } catch { /* the rows just show again next time */ } };
    }, true, 'away');
    return true;
  }
  // The screen is not free for something new: a sheet, a celebration or its proof bar, the focus camera, bake/dance, a taxi,
  // lounge/watch, the photo countdown.
  function screenBusy() {
    return !!(quietBlock || sheet || !proof.hidden || proofWait || focusOn || baking || dance || driving || loungeWatch || shotBusy);
  }
  function pumpQueued() {
    if (maybeAway()) return;
    maybeOfferPush();
    pumpTaken();
  }
  const pushPermission = () => { try { return typeof Notification !== 'undefined' ? Notification.permission : ''; } catch { return ''; } };
  // Returns true when the bar is up or waits for the celebration to end, false when only the notice went out.
  function showProof(slot, giftName = '', opts = {}) {
    if (quietBlock) { proofWait = { slot, gift: giftName || '' }; syncBack(); return true; }
    const offers = proofOffers({ ready: accountView.ready, guest: accountView.guest, linked: accountView.linked, gift: giftName, slot, pushSupported: pushSupported(), permission: pushPermission() });
    // This moment's "계정 연결" ask is the button on the bar (the notice below leads to it too): its sheet stays closed.
    if (offers.link) linkWant = false;
    // The player walked on while the celebration ran (the focus camera is gone), or opened a sheet: nothing is locked and
    // nothing is covered; a tappable notice brings the bar up when they want it (overlay.js proofPlan).
    const plan = proofPlan({ force: opts.force, waited: opts.waited, focus: focusOn, skip: opts.skip, sheet: !!sheet, offers });
    if (!plan.bar) {
      proofNext = null;
      syncBack();
      note('전광판에 등록됐어요 · 친구에게 자랑하기', 'ok', () => showProof(slot, giftName, { force: true }));
      // The bar's "알림 받기" was never on screen: that ask is queued as the push sheet, after the notice has had its time.
      // Tapping the notice brings the bar and its button, which takes the queued sheet back (one push offer per session).
      if (plan.pushLater) queuePushOffer('claim', TOAST.hit + 1000);
      return false;
    }
    if (sheet) closeSheet();
    proof.dataset.slot = slot;
    proof.dataset.gift = giftName || '';
    proofCopy.replaceChildren();
    proofCopy.hidden = true;
    proofText.textContent = giftName
      ? `등록됐습니다. ${giftName}님 선물 문구를 복사해 보내세요.`
      : '등록됐습니다. 지금 전광판 앞에서 폭죽이 터집니다.';
    proofClip.hidden = !clipOk();
    proofLink.hidden = !offers.link;
    proofPush.hidden = !offers.push;
    // Showing "알림 받기" here is this session's push offer: no push sheet follows the bar.
    if (offers.push) {
      pushQueued = false;
      pushOffered = true;
      try { sessionStorage.setItem('kts_push_offered', '1'); } catch { /* private mode */ }
    }
    root.classList.add('proofing');
    document.body.classList.add('has-proof');
    proof.hidden = false;
    hooks.lockInput?.(true, 'proof');
    syncBack();
    return true;
  }
  const SHARE_ACCOUNT = '계정을 연결하면 공유 보너스 300포인트를 받을 수 있어요'; // worker.js SHARE_ACCOUNT, the 403 code 'account' answer
  // The share bonus is once per account, ever (worker.js promo, 2026-11-27; 400 code 'once' after that). This device remembers, per account id,
  // that the bonus was paid or that the server said 'once', so the sheet stops offering +300. Nothing is asked for it when the page loads:
  // another device offers +300 until its first answer, and the server alone decides.
  const shareGotKey = () => { const id = hooks.actorId?.(); return id ? 'kts_share_got:' + id : ''; };
  function shareGot() { const k = shareGotKey(); if (!k) return false; try { return localStorage.getItem(k) === '1'; } catch { return false; } }
  function shareGotSet() { const k = shareGotKey(); if (!k) return; try { localStorage.setItem(k, '1'); } catch { /* private mode */ } }
  function openVip() {
    trackEvent('vip_modal_open');
    promptLink('vip');
    // The sheet is called what its tool button is called (공유). It was 공유·코드 until the 10,000-point sponsor code was removed (2026-11-27,
    // POST /rt/redeem-code answers 410 off), and before that 공유와 스폰서 코드 · SPONSOR behind a crown named VIP 메뉴.
    openSheet(['share', '공유'], null, (host) => {
      // The share bonus is for accounts (POST /rt/share-bonus answers a guest 403 code 'account'). A guest sees that, a button to the account
      // sheet, and a plain share button that asks for no bonus.
      const shareGuest = accountView.ready && accountView.guest && !accountView.linked;
      let shareDone = !shareGuest && shareGot(); // this account already had its one bonus: a plain share that asks for nothing
      const share = h('button', { class: shareGuest || shareDone ? 'btn ghost' : 'btn gold', type: 'button', text: shareGuest ? '링크만 공유하기' : shareDone ? '링크 공유하기' : '링크 복사하고 +300' });
      const sharePlain = () => { shareDone = true; shareGotSet(); share.className = 'btn ghost'; share.textContent = '링크 공유하기'; };
      // A guest is asked to link once, by the callout at the top of this sheet; this card keeps only the plain share.
      const shareLink = null;
      const shareBox = h('div', { class: 'manual-copy', hidden: true });
      share.addEventListener('click', async () => {
        if (share.disabled) return;
        // The most useful link: today's wish, else one of my lit boards, else the site. The bonus only after it really went out.
        const pick = vipShareLink({ origin: location.origin, wish: wishView.mine, boards: world.billboards, me: hooks.actorId?.(), now: Date.now() });
        const words = pick.kind === 'wish' ? wishShareText(wishView.mine)
          : pick.kind === 'board' ? { title: 'Wish Board : 모두의 전광판', text: '가상 타임스퀘어 전광판에 내 자리를 걸었어요. 같이 보러 와요 👉' }
            : { title: 'Wish Board : 모두의 전광판', text: SHARE_TEXT };
        share.disabled = true;
        const how = await sendLink({ kind: 'vip', native: true, title: words.title, text: words.text, url: pick.url, into: shareBox });
        if (how !== 'shared' && how !== 'copied') {
          share.disabled = false;
          if (how === 'manual') note('복사가 안 돼서 보너스는 넣지 않았어요. 아래 링크를 길게 눌러 복사해 보내 주세요.', 'err');
          return;
        }
        if (shareGuest) { share.disabled = false; note(SHARE_ACCOUNT, 'ok', () => openLogin()); return; } // sent, and no bonus asked for
        if (how === 'copied') note('링크를 복사했어요', 'ok', null, { key: 'copied' });
        if (shareDone) { share.disabled = false; return; } // sent, and no bonus asked for: this account had its one
        try {
          const r = await hooks.shareBonus?.();
          sharePlain(); share.disabled = false;
          note(r?.coins != null ? `공유 보너스 +300 · 잔액 ${r.coins}` : '공유 보너스를 넣었어요', 'ok');
        } catch (e) {
          share.disabled = false;
          if (e?.code === 'account') note(SHARE_ACCOUNT, 'err', () => openLogin()); // the server sees a guest (an anonymous sign-in too): tap to link
          else if (e?.code === 'once') { sharePlain(); note(e.message || '공유 보너스는 계정마다 한 번만 받아요.', 'err'); } // received before (another device too)
          else note(e?.message || '이미 받았거나, 아직 입장 전이에요', 'err');
        }
      });
      // The address is asked for when the sheet opens and shown as a real link: a window.open after an await is a pop-up
      // that Safari blocks. Until it answers there is a status line; no address (or a failed request) says so in place.
      // The card shows only once there is an address to open: while there is none (or the request fails) it is not drawn.
      const ask = h('a', { class: 'btn ghost', target: '_blank', rel: 'noopener', text: '스폰서 안내 열기' });
      const askCard = h('div', { class: 'vipcard', hidden: true }, h('h4', null, ...withIcon('briefcase', '스폰서 안내')), h('p', { text: '현금 결제는 없어요. 안내 페이지만 엽니다.' }), ask);
      Promise.resolve(hooks.sponsorUrl?.()).then((url) => {
        const ok = /^https:\/\//i.test(String(url || ''));
        if (ok) ask.href = url;
        askCard.hidden = !ok;
      }).catch(() => { askCard.hidden = true; });
      const vipLink = linkCallout();
      host.append(
        h('div', { class: 'hub' },
          vipLink,
          h('div', { class: 'vipcard' }, h('h4', null, ...withIcon('gift', shareGuest || shareDone ? '친구에게 링크 공유하기' : '친구에게 링크 공유하고 +300')),
            h('p', { text: shareGuest ? '오늘 내 소원이나 내 전광판 링크를 보내요. 공유 보너스 +300은 계정 전용이에요.'
              : shareDone ? '오늘 내 소원이나 내 전광판 링크를 보내요. 공유 보너스는 계정마다 한 번이라 이미 받았어요.'
                : '계정 전용, 계정마다 한 번. 오늘 내 소원이나 내 전광판 링크를 보내면 포인트가 바로 들어와요.' }),
            shareLink, share, shareBox),
          askCard,
        ),
      );
    });
  }

  // ---------------------------------------------------------------- city map (minimap + full map)
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const KO_STREETS = {
    Broadway: '브로드웨이', 'Park Avenue': '파크 애비뉴', 'Park Avenue South': '파크 애비뉴', 'Madison Avenue': '매디슨 애비뉴', 'Lexington Avenue': '렉싱턴 애비뉴',
    'Avenue of the Americas': '6번가', 'Central Park West': '센트럴파크 웨스트', 'Central Park South': '센트럴파크 사우스', 'FDR Drive': 'FDR 드라이브',
    'Franklin D. Roosevelt East River Drive': 'FDR 드라이브', 'West Side Highway': '웨스트사이드 하이웨이', 'Joe DiMaggio Highway': '웨스트사이드 하이웨이',
    'Wall Street': '월스트리트', 'Canal Street': '커낼 스트리트', 'Houston Street': '휴스턴 스트리트', 'East Houston Street': '휴스턴 스트리트',
    'West Houston Street': '휴스턴 스트리트', Bowery: '바워리', 'Riverside Drive': '리버사이드 드라이브', 'Amsterdam Avenue': '암스테르담 애비뉴',
    'Columbus Avenue': '콜럼버스 애비뉴', 'West End Avenue': '웨스트엔드 애비뉴', 'Delancey Street': '딜런시 스트리트', 'Fifth Avenue': '5번가',
    'Seventh Avenue': '7번가', 'Eighth Avenue': '8번가', 'Malcolm X Boulevard': '레녹스 애비뉴', 'Lenox Avenue': '레녹스 애비뉴',
    'Frederick Douglass Boulevard': '8번가', 'Adam Clayton Powell Jr. Boulevard': '7번가', 'Harlem River Drive': '할렘리버 드라이브',
    'Henry Hudson Parkway': '헨리허드슨 파크웨이', 'Columbus Circle': '콜럼버스 서클', 'Times Square': '타임스퀘어',
  };
  const shortEn = (s) => s.replace(/\bStreet\b/, 'St').replace(/\bAvenue\b/, 'Ave').replace(/\bBoulevard\b/, 'Blvd').replace(/\bDrive\b/, 'Dr').replace(/\bPlace\b/, 'Pl').replace(/^West /, 'W ').replace(/^East /, 'E ');
  function streetLabel(name, short = false) {
    if (!name) return '';
    const m = name.match(/^(?:(West|East)\s+)?(\d+)(st|nd|rd|th)\s+(Street|Avenue)$/i);
    const ko = m ? `${m[2]}번가` : KO_STREETS[name];
    if (!ko) return shortEn(name);
    return short ? ko : `${ko} · ${shortEn(name)}`;
  }
  let paths = null;
  /** Cached Path2D layers in world meters: islands, far shores, and lazily built per-tile parks/roads/buildings. */
  function cityPaths(nyc) {
    if (paths?.nyc === nyc) return paths;
    const C = nyc.coast, A = nyc.areas;
    const land = new Path2D(), shore = new Path2D();
    let mx = 0, mz = 0, mn = 0;
    for (let c = 0; c < C.count; c++) if (C.closed[c]) for (let p = C.off[c]; p < C.off[c + 1]; p += 25) { mx += C.xs[p]; mz += C.zs[p]; mn++; }
    mx /= Math.max(1, mn); mz /= Math.max(1, mn);
    for (let c = 0; c < C.count; c++) {
      const a = C.off[c], b = C.off[c + 1];
      if (C.closed[c]) {
        land.moveTo(C.xs[a], C.zs[a]);
        for (let p = a + 1; p < b; p++) land.lineTo(C.xs[p], C.zs[p]);
        land.closePath();
        continue;
      }
      let sx = 0, sz = 0, cx = 0, cz = 0;
      for (let p = a; p < b - 1; p++) { sx += C.zs[p + 1] - C.zs[p]; sz -= C.xs[p + 1] - C.xs[p]; cx += C.xs[p]; cz += C.zs[p]; }
      cx /= b - a; cz /= b - a;
      const sign = sx * (cx - mx) + sz * (cz - mz) >= 0 ? 1 : -1;
      for (let p = a; p < b - 1; p++) {
        const dx = C.xs[p + 1] - C.xs[p], dz = C.zs[p + 1] - C.zs[p], L = Math.hypot(dx, dz) || 1;
        const nx = (dz / L) * sign * 4000, nz = (-dx / L) * sign * 4000;
        shore.moveTo(C.xs[p], C.zs[p]);
        shore.lineTo(C.xs[p + 1], C.zs[p + 1]);
        shore.lineTo(C.xs[p + 1] + nx, C.zs[p + 1] + nz);
        shore.lineTo(C.xs[p] + nx, C.zs[p] + nz);
        shore.closePath();
      }
    }
    const tileAreas = new Map();
    for (let i = 0; i < A.count; i++) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let p = A.off[i]; p < A.off[i + 1]; p++) { x0 = Math.min(x0, A.xs[p]); x1 = Math.max(x1, A.xs[p]); z0 = Math.min(z0, A.zs[p]); z1 = Math.max(z1, A.zs[p]); }
      for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++) for (let tz = Math.floor(z0 / TILE); tz <= Math.floor(z1 / TILE); tz++) {
        const key = nyc.tileKey(tx, tz);
        let l = tileAreas.get(key);
        if (!l) tileAreas.set(key, (l = []));
        l.push(i);
      }
    }
    paths = { nyc, land, shore, tileAreas, tiles: new Map() };
    return paths;
  }
  function tilePaths(P, key) {
    let t = P.tiles.get(key);
    if (t) return t;
    const nyc = P.nyc, T = nyc.tiles.get(key);
    t = { b: new Path2D(), roads: new Map(), park: new Path2D(), water: new Path2D(), plaza: new Path2D(), any: false };
    if (T) {
      const B = nyc.buildings, R = nyc.roads;
      for (const i of T.b) {
        if (nyc.skipBuilding[i]) continue;
        const a = B.off[i], b = B.off[i + 1];
        t.b.moveTo(B.xs[a], B.zs[a]);
        for (let p = a + 1; p < b; p++) t.b.lineTo(B.xs[p], B.zs[p]);
        t.b.closePath();
      }
      for (const p of T.seg) {
        const r = R.segRoad[p], cls = R.cls[r];
        const kind = cls === ROAD.PEDESTRIAN ? 'ped' : cls === ROAD.SERVICE ? 'svc' : cls <= ROAD.SECONDARY ? 'major' : 'minor';
        const w = Math.round(R.width[r]);
        const k = kind + w;
        let e = t.roads.get(k);
        if (!e) t.roads.set(k, (e = { path: new Path2D(), w, kind }));
        e.path.moveTo(R.xs[p], R.zs[p]);
        e.path.lineTo(R.xs[p + 1], R.zs[p + 1]);
      }
      t.any = true;
    }
    const A = nyc.areas;
    for (const i of P.tileAreas.get(key) || []) {
      const k = A.kind[i];
      const path = k === AREA.WATER ? t.water : k === AREA.PLAZA || k === AREA.PIER ? t.plaza : t.park;
      path.moveTo(A.xs[A.off[i]], A.zs[A.off[i]]);
      for (let p = A.off[i] + 1; p < A.off[i + 1]; p++) path.lineTo(A.xs[p], A.zs[p]);
      path.closePath();
      t.any = true;
    }
    P.tiles.set(key, t);
    return t;
  }
  const ROAD_STYLE = { major: '#5d6584', minor: '#444b63', ped: '#5a4a80', svc: '#323849' };
  const FOUNTAIN = { ko: '🥠 분수', x: (LAYOUT.stairs.x0 + LAYOUT.stairs.x1) / 2, z: LAYOUT.stairs.front + 4.6 };
  const MAP_PINS = LANDMARKS.concat([
    { ko: '포춘 분수', g: '🥠', x: FOUNTAIN.x, z: FOUNTAIN.z, major: true },
    ...RINGS.map((p) => ({ ko: '황금 링', g: '💍', x: p.x, z: p.z, major: true })),
  ]);
  function drawBase(g, W, H, view, o = {}) {
    const nyc = hooks.mapData?.();
    const k = view.scale;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0a1424';
    g.fillRect(0, 0, W, H);
    if (!nyc) {
      g.fillStyle = 'rgba(205,215,245,0.7)';
      g.font = `800 ${Math.round(13 * (o.ui || 1))}px "Pretendard Variable", sans-serif`;
      g.textAlign = 'center';
      g.fillText('지도 불러오는 중…', W / 2, H / 2);
      return;
    }
    const P = cityPaths(nyc);
    const x0 = view.cx - W / 2 / k, x1 = view.cx + W / 2 / k, z0 = view.cz - H / 2 / k, z1 = view.cz + H / 2 / k;
    g.setTransform(k, 0, 0, k, W / 2 - view.cx * k, H / 2 - view.cz * k);
    g.fillStyle = '#141a27';
    g.fill(P.shore);
    g.fillStyle = '#1c2232';
    g.fill(P.land);
    const tiles = [];
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++) for (let tz = Math.floor(z0 / TILE); tz <= Math.floor(z1 / TILE); tz++) {
      const key = nyc.tileKey(tx, tz);
      if (!nyc.tiles.has(key) && !P.tileAreas.has(key)) continue;
      tiles.push(tilePaths(P, key));
    }
    g.fillStyle = '#1e3b28';
    for (const t of tiles) g.fill(t.park);
    g.fillStyle = '#342d4a';
    for (const t of tiles) g.fill(t.plaza);
    g.fillStyle = '#13294a';
    for (const t of tiles) g.fill(t.water);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const kind of ['svc', 'ped', 'minor', 'major']) {
      if (kind === 'svc' && k < 0.6) continue;
      if (kind === 'minor' && k < 0.07) continue;
      if (kind === 'ped' && k < 0.25) continue;
      g.strokeStyle = ROAD_STYLE[kind];
      for (const t of tiles) for (const e of t.roads.values()) {
        if (e.kind !== kind) continue;
        g.lineWidth = Math.max(e.w, (kind === 'major' ? 1.8 : 1.1) / k);
        g.stroke(e.path);
      }
    }
    if (k > 0.3) {
      g.fillStyle = k > 0.9 ? '#2c3350' : '#262c42';
      for (const t of tiles) g.fill(t.b);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    const X = (x) => W / 2 + (x - view.cx) * k, Z = (z) => H / 2 + (z - view.cz) * k;
    const ui = o.ui || 1;
    // K-Town lots with their owners' colors
    if (k > 0.45) {
      const lv = new Map((o.plots || []).map(p => [p.id, p]));
      for (const s of PLOT_SLOTS) {
        const p = lv.get(s.id);
        const sz = 10.5 * k;
        g.fillStyle = p?.level ? p.color : 'rgba(255,233,168,0.3)';
        g.fillRect(X(s.x) - sz / 2, Z(s.z) - sz / 2, sz, sz);
        if (p?.mine) { g.strokeStyle = '#ffffff'; g.lineWidth = 2 * ui; g.strokeRect(X(s.x) - sz / 2, Z(s.z) - sz / 2, sz, sz); }
      }
    }
    if (o.labels) {
      const placed = [];
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const L of nyc.labels) {
        if (L.x < x0 - 50 || L.x > x1 + 50 || L.z < z0 - 50 || L.z > z1 + 50) continue;
        const major = L.cls <= ROAD.SECONDARY;
        if (k < (major ? 0.11 : 0.5)) continue;
        const sx = X(L.x), sy = Z(L.z);
        if (placed.some(([px, py]) => Math.abs(px - sx) < 130 * ui && Math.abs(py - sy) < 26 * ui)) continue;
        placed.push([sx, sy]);
        const text = streetLabel(nyc.names[L.name], k < 0.35);
        g.save();
        g.translate(sx, sy);
        g.rotate(L.ang);
        g.font = `800 ${Math.round((major ? 11.5 : 10.5) * ui)}px "Pretendard Variable", sans-serif`;
        g.lineWidth = 3 * ui;
        g.strokeStyle = 'rgba(10,14,26,0.85)';
        g.strokeText(text, 0, 0);
        g.fillStyle = major ? 'rgba(220,228,255,0.92)' : 'rgba(190,200,232,0.78)';
        g.fillText(text, 0, 0);
        g.restore();
      }
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // A pin's name is drawn only where it does not run into a name already drawn (zoomed out, 포춘 분수 lay on TKTS 빨간
    // 계단 and the two 황금 링 on each other). The pin itself always shows; zooming in brings the name back.
    const named = [];
    const clear = (x0, y0, x1, y1) => {
      if (named.some((r) => x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1])) return false;
      named.push([x0, y0, x1, y1]);
      return true;
    };
    for (const l of MAP_PINS) {
      const sx = X(l.x), sy = Z(l.z);
      if (sx < -40 || sy < -40 || sx > W + 40 || sy > H + 40) continue;
      if (!l.major && k > 2.5) continue;
      if (!l.major && !o.labels && k < 0.4) continue;
      g.font = `${Math.round((l.major ? 15 : 13) * ui)}px ${EMOJI_FONT}`;
      g.fillText(l.g, sx, sy);
      if (!o.labels || (!l.major && k < 0.08)) continue;
      g.font = `800 ${Math.round(11 * ui)}px "Pretendard Variable", sans-serif`;
      g.lineWidth = 3 * ui;
      g.strokeStyle = 'rgba(10,14,26,0.9)';
      {
        const w = g.measureText(l.ko).width + 4 * ui, hh = 8 * ui;
        const cx = l.side ? sx + l.side * 11 * ui + (l.side > 0 ? w / 2 : -w / 2) : sx, cy = l.side ? sy : sy + 15 * ui;
        if (!clear(cx - w / 2, cy - hh, cx + w / 2, cy + hh)) continue;
      }
      if (l.side) {
        g.textAlign = l.side > 0 ? 'left' : 'right';
        g.strokeText(l.ko, sx + l.side * 11 * ui, sy);
        g.fillStyle = '#ffffff';
        g.fillText(l.ko, sx + l.side * 11 * ui, sy);
        g.textAlign = 'center';
      } else {
        g.strokeText(l.ko, sx, sy + 15 * ui);
        g.fillStyle = l.major ? '#ffffff' : '#ffe9a8';
        g.fillText(l.ko, sx, sy + 15 * ui);
      }
    }
    if (k > 0.5) {
      g.font = `${Math.round(11 * ui)}px ${EMOJI_FONT}`;
      for (const s of TAXI_STANDS) g.fillText('🚕', X(s.x), Z(s.z));
    }
    const fx = X(LOOP.x0), fy = Z(LOOP.z0), fw = X(LOOP.x1) - fx, fh = Z(LOOP.z1) - fy;
    g.save();
    g.beginPath();
    g.rect(0, 0, W, H);
    g.rect(fx, fy, fw, fh);
    g.fillStyle = 'rgba(4, 6, 14, 0.55)';
    g.fill('evenodd');
    g.strokeStyle = '#ffcf5a';
    g.lineWidth = Math.max(2, 2.2 * ui);
    g.setLineDash([8 * ui, 5 * ui]);
    g.strokeRect(fx, fy, fw, fh);
    g.restore();
  }
  function drawOverlay(g, W, H, view, d, o = {}) {
    if (!d) return;
    const k = view.scale, ui = o.ui || 1;
    const X = (x) => W / 2 + (x - view.cx) * k, Z = (z) => H / 2 + (z - view.cz) * k;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (o.taxis) {
      for (const t of d.taxis || []) {
        g.fillStyle = t.mode === 'driven' ? '#ffffff' : '#ffc21a';
        g.fillRect(X(t.x) - 1.8 * ui, Z(t.z) - 1.8 * ui, 3.6 * ui, 3.6 * ui);
      }
    }
    const dot = (x, z, rr, c) => { g.fillStyle = c; g.beginPath(); g.arc(X(x), Z(z), rr, 0, Math.PI * 2); g.fill(); };
    const tt = performance.now() / 300;
    for (const s of d.stars || []) dot(s.x, s.z, (3.5 + Math.sin(tt) * 1.2) * ui, '#ffe9a8');
    for (const c of d.coins || []) dot(c.x, c.z, 2.4 * ui, '#ffd56a');
    // The big map draws my boards as labelled pins (o.boards, mapBoards): the small cyan dot of d.pin is then left out.
    if (!o.boards && d.pin && Number.isFinite(d.pin.x) && Number.isFinite(d.pin.z)) {
      dot(d.pin.x, d.pin.z, 6 * ui, '#062028');
      dot(d.pin.x, d.pin.z, 4.2 * ui, '#7cf6ff');
    }
    // 켜진 전광판 (2026-12-04 2인 테스트: "내가 건 전광판이 어디인지" 지도에 없었다): someone else's lit board is a small pink square.
    for (const b of o.boards || []) {
      if (b.mine) continue;
      const r = 3.4 * ui, x = X(b.x), y = Z(b.z);
      g.fillStyle = '#0b0d18'; g.fillRect(x - r - ui, y - r - ui, 2 * (r + ui), 2 * (r + ui));
      g.fillStyle = MAP_BOARD; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (const p of d.peers || []) { dot(p.x, p.z, 4.6 * ui, '#0b0d18'); dot(p.x, p.z, 3.4 * ui, p.color); }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const pin = (p, color, glyph) => {
      if (!p) return;
      let px = X(p.x), py = Z(p.z);
      const m = 14 * ui;
      if (px < m || px > W - m || py < m || py > H - m) {
        const cx = W / 2, cy = H / 2, dx = px - cx, dy = py - cy;
        const s = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (H / 2 - m) / Math.abs(dy || 1e-6));
        px = cx + dx * s;
        py = cy + dy * s;
        g.save();
        g.translate(px, py);
        g.rotate(Math.atan2(dy, dx));
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(9 * ui, 0);
        g.lineTo(-6 * ui, 6 * ui);
        g.lineTo(-6 * ui, -6 * ui);
        g.closePath();
        g.fill();
        g.restore();
        return;
      }
      g.fillStyle = color;
      g.beginPath();
      g.arc(px, py, 9 * ui, 0, Math.PI * 2);
      g.globalAlpha = 0.35 + 0.25 * Math.sin(tt * 2);
      g.fill();
      g.globalAlpha = 1;
      g.font = `${Math.round(14 * ui)}px ${EMOJI_FONT}`;
      g.fillText(glyph, px, py);
      return { px, py };
    };
    pin(d.waypoint && insideLoop(d.waypoint.x, d.waypoint.z, 0) ? d.waypoint : null, '#3fe6ff', '📍');
    // Taxi pins in the beams' "go here" cyan (timesSquare3d.js GO_HERE); the glyph says pick-up or drop-off.
    if (d.job) pin(d.job, '#48d6f0', d.job.kind === 'pickup' ? '🙋' : '🏁');
    // My boards: a gold pin with a name tag under it (an arrow at the edge while off the view, like the destination). Drawn after the
    // destination: a guide to my board puts the 📍 on the same spot, and the 📺 has to stay readable.
    for (const b of o.boards || []) {
      if (!b.mine) continue;
      const at = pin(b, MAP_MINE, '📺');
      if (!at) continue;
      g.font = `800 ${Math.round(12 * ui)}px "Pretendard Variable", sans-serif`;
      g.lineWidth = 3 * ui;
      g.strokeStyle = '#0b0d18';
      g.strokeText('내 전광판', at.px, at.py + 18 * ui);
      g.fillStyle = MAP_MINE;
      g.fillText('내 전광판', at.px, at.py + 18 * ui);
    }
    const me = d.me;
    if (me) {
      g.save();
      g.translate(X(me.x), Z(me.z));
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 60 * ui, Math.PI / 2 - d.camYaw - 0.5, Math.PI / 2 - d.camYaw + 0.5);
      g.closePath();
      g.fill();
      g.rotate(-me.yaw);
      g.fillStyle = d.driving ? '#ffc21a' : '#ffffff';
      g.shadowColor = hooks.color();
      g.shadowBlur = 12;
      g.beginPath();
      g.moveTo(0, 11 * ui);
      g.lineTo(7 * ui, -7 * ui);
      g.lineTo(0, -3 * ui);
      g.lineTo(-7 * ui, -7 * ui);
      g.closePath();
      g.fill();
      g.restore();
    }
  }
  let miniSpan = 230;
  mapEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 180 : e.deltaY;
    if (!dy) return;
    miniSpan = Math.min(680, Math.max(110, miniSpan * Math.exp(dy * 0.0014)));
    miniSig = '';
  }, { passive: false });
  const mctx = mapCanvas.getContext('2d');
  const miniBase = document.createElement('canvas');
  let miniSig = '';
  function drawMini(d) {
    if (!d?.me) return;
    const S = mapCanvas.width;
    const view = { cx: d.me.x, cz: d.me.z, scale: S / miniSpan };
    const ui = S / 184;
    const sig = `${Math.round(view.cx * 2)},${Math.round(view.cz * 2)},${hooks.mapData?.() ? 1 : 0},${(d.plots || []).map(p => p.level + p.color).join('')}`;
    if (sig !== miniSig) {
      miniSig = sig;
      if (miniBase.width !== S) { miniBase.width = S; miniBase.height = S; }
      drawBase(miniBase.getContext('2d'), S, S, view, { ui, plots: d.plots });
    }
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.drawImage(miniBase, 0, 0);
    drawOverlay(mctx, S, S, view, d, { taxis: true, ui });
    mctx.fillStyle = 'rgba(255,255,255,0.6)';
    mctx.font = '800 18px "Pretendard Variable", sans-serif';
    mctx.textAlign = 'center';
    mctx.fillText('N', S / 2, 20);
    mctx.fillStyle = 'rgba(255,255,255,0.38)';
    mctx.font = '700 13px "Pretendard Variable", sans-serif';
    mctx.textAlign = 'left';
    mctx.fillText('© OSM', 10, S - 10);
  }

  // Quick-jump chips on the big map: a line icon (ico) and a plain label.
  const QUICK = [
    { ico: 'fish', ko: '붕어빵', x: LAYOUT.stall.x, z: LAYOUT.stall.z + 4.4 },
    { ico: 'fountain', ko: '분수', x: FOUNTAIN.x, z: FOUNTAIN.z },
    { ico: 'ring', ko: '황금 링', x: RINGS[0].x, z: RINGS[0].z - 4 },
    { ico: 'taxi', ko: '승강장', x: TAXI_STANDS[0].x, z: TAXI_STANDS[0].z },
    { ico: 'music', ko: 'K-POP 스테이지', x: LAYOUT.stage.spot.x, z: LAYOUT.stage.spot.z - 5 },
    { ico: 'building', ko: '위시 스트리트', x: LAYOUT.street.entry.x, z: LAYOUT.street.entry.z },
    ...['esb', 'rock', 'cpark', 'gct', 'owtc', 'flatiron', 'vessel', 'washsq', 'bklyn', 'harlem'].map(id => LANDMARKS.find(l => l.id === id)).filter(Boolean).map(l => ({ ko: l.ko, x: l.x, z: l.z })),
  ].filter((q) => insideLoop(q.x, q.z, 0));
  function starQuick() {
    const d = hooks.minimap?.();
    const stars = d?.stars || [];
    if (!stars.length) return null;
    const me = d.me;
    let best = stars[0], dist = Infinity;
    for (const s of stars) {
      const dd = me ? (s.x - me.x) ** 2 + (s.z - me.z) ** 2 : 0;
      if (dd < dist) { dist = dd; best = s; }
    }
    return { ico: 'wish', ko: '별똥별', x: best.x, z: best.z };
  }
  // 전광판 on the big map (2026-12-04 2인 테스트 상: "어디에 건지 모르겠다", and the map had only the landmarks): every lit street board
  // with where it hangs (hooks.slotCard), mine marked. Prime screens (MAIN_*, SUB_*) are left out: they are the towers, named already.
  const MAP_MINE = '#ffc83d', MAP_BOARD = '#ff5fa2';
  function mapBoards() {
    const me = hooks.actorId?.() || '';
    const out = [];
    for (const b of world.billboards || []) {
      if (!boardActive(b) || isPrimeSlot(b.slot_id)) continue;
      const c = hooks.slotCard?.(b.slot_id);
      if (!Number.isFinite(c?.x) || !Number.isFinite(c?.z) || !insideLoop(c.x, c.z, 0)) continue;
      out.push({ slot: b.slot_id, x: c.x, z: c.z, mine: !!me && b.holder_id === me, name: slotName(b.slot_id), who: b.holder_name || '' });
    }
    return out;
  }
  // The guide to one board: the destination pill (name, distance, 자동으로 가기) and the cyan beam, the same as 길안내 elsewhere.
  function guideBoard(slot, { quiet = false, mine } = {}) {
    if (!slot || isPrimeSlot(slot)) return false;
    const c = hooks.slotCard?.(slot);
    if (!Number.isFinite(c?.x) || !Number.isFinite(c?.z) || !insideLoop(c.x, c.z, 0)) return false;
    const own = mine ?? (() => { const b = boardById(slot); return !!b && b.holder_id === hooks.actorId?.(); })();
    const name = own ? `내 전광판 · ${slotName(slot)}` : slotName(slot);
    const at = hooks.slotFront?.(slot) || { x: c.x, z: c.z }; // in front of the face, where walking arrives
    hooks.setWaypoint?.({ x: at.x, z: at.z, name });
    if (!quiet) note(`${name} 길안내를 켰어요 · 하늘색 빛기둥을 따라가거나 자동으로 가기를 누르세요`, 'ok', null, { key: 'board-guide' });
    return at;
  }
  function clampLoopView(view, w, h) {
    const pad = 20;
    const worldW = LOOP.x1 - LOOP.x0 + pad * 2, worldH = LOOP.z1 - LOOP.z0 + pad * 2;
    const minScale = Math.min(w / worldW, h / worldH) * 0.75;
    if (view.scale < minScale) view.scale = minScale;
    const hx = w / view.scale / 2, hz = h / view.scale / 2;
    const x0 = LOOP.x0 - pad + hx, x1 = LOOP.x1 + pad - hx;
    const z0 = LOOP.z0 - pad + hz, z1 = LOOP.z1 + pad - hz;
    view.cx = x0 > x1 ? (LOOP.x0 + LOOP.x1) / 2 : Math.min(x1, Math.max(x0, view.cx));
    view.cz = z0 > z1 ? (LOOP.z0 + LOOP.z1) / 2 : Math.min(z1, Math.max(z0, view.cz));
  }
  function openMap(focus) {
    openSheet(['map', '뉴욕 지도'], null, (host) => {
      const wrap = h('div', { class: 'bigmap' });
      const cv = h('canvas');
      wrap.append(cv);
      const dprM = Math.min(2, window.devicePixelRatio || 1);
      const base = document.createElement('canvas');
      const size = () => {
        const r = wrap.getBoundingClientRect();
        cv.width = Math.max(200, Math.round(r.width * dprM));
        cv.height = Math.max(200, Math.round(r.height * dprM));
        base.width = cv.width;
        base.height = cv.height;
        sig = '';
      };
      const g = cv.getContext('2d');
      const d0 = hooks.minimap?.();
      const view = { cx: focus?.x ?? d0?.me?.x ?? 0, cz: focus?.z ?? d0?.me?.z ?? 0, scale: 0.75 * dprM };
      const MIN = 0.35 * dprM, MAX = 8 * dprM;
      let drag = null, raf = 0, sig = '';
      // The boards are read again once a second, not every frame (a board lit or ended meanwhile shows within the second).
      let boards = mapBoards(), boardsAt = performance.now();
      const draw = () => {
        raf = requestAnimationFrame(draw);
        clampLoopView(view, cv.width, cv.height);
        const d = hooks.minimap?.();
        if (performance.now() - boardsAt > 1000) { boards = mapBoards(); boardsAt = performance.now(); }
        // 순간이동 and 지우기 act on a destination: they show only while there is one (they lay on the map's labels for nothing).
        for (const b of zoomBtns.querySelectorAll('.wide')) { if (b.hidden !== !d?.waypoint) b.hidden = !d?.waypoint; }
        const ui = dprM * Math.max(0.9, Math.min(1.5, 1));
        const s = `${view.cx.toFixed(1)},${view.cz.toFixed(1)},${view.scale.toFixed(4)},${cv.width},${hooks.mapData?.() ? 1 : 0},${(d?.plots || []).map(p => p.level + p.color).join('')}`;
        if (s !== sig) { sig = s; drawBase(base.getContext('2d'), base.width, base.height, view, { labels: true, ui, plots: d?.plots }); }
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(base, 0, 0);
        drawOverlay(g, cv.width, cv.height, view, d, { taxis: true, ui, boards });
      };
      const toWorld = (ev) => {
        const r = cv.getBoundingClientRect();
        const px = (ev.clientX - r.left) * dprM, py = (ev.clientY - r.top) * dprM;
        return { x: view.cx + (px - cv.width / 2) / view.scale, z: view.cz + (py - cv.height / 2) / view.scale };
      };
      cv.addEventListener('wheel', (e) => {
        e.preventDefault();
        const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * cv.clientHeight : e.deltaY;
        if (!dy) return;
        const before = toWorld(e);
        view.scale = Math.max(MIN, Math.min(MAX, view.scale * Math.exp(-dy * 0.0016)));
        clampLoopView(view, cv.width, cv.height);
        const after = toWorld(e);
        view.cx += before.x - after.x;
        view.cz += before.z - after.z;
        clampLoopView(view, cv.width, cv.height);
      }, { passive: false });
      const pointers = new Map();
      let pinch = null;
      cv.addEventListener('pointerdown', (e) => {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        cv.setPointerCapture(e.pointerId);
        if (pointers.size === 2) {
          const [a, b] = [...pointers.values()];
          pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), scale: view.scale };
          drag = null;
        } else drag = { x: e.clientX, y: e.clientY, cx: view.cx, cz: view.cz, moved: 0 };
      });
      cv.addEventListener('pointermove', (e) => {
        if (!pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && pointers.size === 2) {
          const [a, b] = [...pointers.values()];
          view.scale = Math.max(MIN, Math.min(MAX, pinch.scale * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, pinch.d)));
          return;
        }
        if (!drag) return;
        const dx = (e.clientX - drag.x) * dprM, dy = (e.clientY - drag.y) * dprM;
        drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
        view.cx = drag.cx - dx / view.scale;
        view.cz = drag.cz - dy / view.scale;
      });
      const up = (e) => {
        pointers.delete(e.pointerId);
        if (pointers.size < 2) pinch = null;
        if (!drag) return;
        const click = drag.moved < 6;
        drag = null;
        if (!click) return;
        const p = toWorld(e);
        // A tap on a board's mark (within 14 px) guides to that board, by its name.
        const hitR = 14 * dprM / view.scale;
        let hit = null, hitD = hitR * hitR;
        for (const b of boards) { const dd = (b.x - p.x) ** 2 + (b.z - p.z) ** 2; if (dd <= hitD || (b.mine && !hit && dd <= hitD * 1.6)) { hit = b; hitD = dd; } }
        if (hit) { pickBoard(hit); return; }
        wayBoard = null;
        if (!insideLoop(p.x, p.z, 0)) { note('울타리 밖으로는 갈 수 없어요', 'err'); return; }
        if (!hooks.onLand?.(p.x, p.z)) { note('강 위에는 표시할 수 없어요', 'err'); return; }
        hooks.setWaypoint({ x: p.x, z: p.z });
        sfx.click();
        note('목적지를 표시했어요 · 순간이동 버튼으로 바로 갈 수 있어요', 'ok');
      };
      // The board a destination was set to from this map: 순간이동 then puts the avatar in front of it (goToSlot), not on its wall.
      let wayBoard = null;
      const pickBoard = (b) => {
        const at = guideBoard(b.slot, { quiet: true, mine: b.mine });
        if (!at) return;
        wayBoard = { slot: b.slot, x: at.x, z: at.z };
        sfx.click();
        note(`${b.mine ? '내 전광판' : `${b.who ? `${b.who}님의 ` : ''}전광판`} · ${b.name} · 길안내를 켰어요. 순간이동으로 바로 갈 수도 있어요`, 'ok', null, { key: 'board-guide' });
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); pinch = null; drag = null; });
      const zoomBtns = h('div', { class: 'mapzoom' },
        h('button', { type: 'button', 'aria-label': '확대', onclick: () => { view.scale = Math.min(MAX, view.scale * 1.4); } }, icon('plus')),
        h('button', { type: 'button', 'aria-label': '축소', onclick: () => { view.scale = Math.max(MIN, view.scale / 1.4); } }, icon('minus')),
        h('button', { type: 'button', 'aria-label': '내 위치', title: '내 위치', onclick: () => { const d = hooks.minimap?.(); if (d?.me) { view.cx = d.me.x; view.cz = d.me.z; } } }, icon('locate')),
        // 순간이동 is written out: the bolt alone is also the taxi's boost.
        h('button', { type: 'button', class: 'wide', 'aria-label': '목적지로 순간이동', title: '목적지로 순간이동', onclick: () => {
          const d = hooks.minimap?.();
          if (!d?.waypoint) { note('먼저 지도를 눌러 목적지를 정하세요', 'err'); return; }
          if (!insideLoop(d.waypoint.x, d.waypoint.z, 0)) { note('울타리 밖으로는 갈 수 없어요', 'err'); return; }
          const atBoard = wayBoard && Math.abs(wayBoard.x - d.waypoint.x) < 0.01 && Math.abs(wayBoard.z - d.waypoint.z) < 0.01;
          if (atBoard && hooks.goToSlot?.(wayBoard.slot)) hooks.setWaypoint(null); // there: in front of it, facing it, nothing left to guide
          else hooks.teleport(d.waypoint.x, d.waypoint.z);
          closeSheet();
          sfx.fanfare();
          note('순간이동 완료!', 'ok');
        } }, icon('bolt'), h('span', { text: '순간이동' })),
        h('button', { type: 'button', class: 'wide', 'aria-label': '목적지 지우기', title: '목적지 지우기', onclick: () => hooks.setWaypoint(null) }, icon('pinOff'), h('span', { text: '지우기' })));
      wrap.append(zoomBtns);
      // 내 전광판 leads the chips while I have a lit board (the first one; a second tap goes to the next).
      let mineAt = 0;
      const mineChip = boards.some((b) => b.mine) ? h('button', { type: 'button', class: 'mine', onclick: () => {
        const mine = mapBoards().filter((b) => b.mine);
        if (!mine.length) { note('지금 켜진 내 전광판이 없어요', 'err'); return; }
        const b = mine[mineAt++ % mine.length];
        view.cx = b.x; view.cz = b.z; view.scale = Math.max(view.scale, 2.2 * dprM);
        pickBoard(b);
      } }, ...withIcon('board', '내 전광판')) : null;
      const chips = h('div', { class: 'quick' }, mineChip, ...[starQuick(), ...QUICK].filter(Boolean).map(q => h('button', { type: 'button', onclick: () => {
        wayBoard = null;
        if (!insideLoop(q.x, q.z, 0)) return;
        view.cx = q.x; view.cz = q.z; view.scale = Math.max(view.scale, 0.9 * dprM);
        hooks.setWaypoint({ x: q.x, z: q.z, name: q.ko });
        sfx.click();
      } }, ...withIcon(q.ico || '', q.ko))));
      // The how-to line is worth reading three times, not for ever (overlay.js hintLeft; counted in kts_maphint).
      const seenHint = Number(recall('kts_maphint', 0)) || 0;
      const howTo = hintLeft(seenHint) > 0 ? h('p', { class: 'note', style: { marginTop: 0 } }, coarse ? '탭: 목적지 · 드래그: 이동 · 두 손가락: 확대' : '클릭: 목적지 · 드래그: 이동 · 휠: 확대') : null;
      if (howTo) store('kts_maphint', seenHint + 1);
      // The legend shows the marks as the map itself draws them (the emoji pins of MAP_PINS and the taxi stands).
      host.append(
        howTo,
        chips, wrap, h('div', { class: 'legend' },
        h('span', null, '📺 내 전광판'), h('span', null, h('i', { class: 'sq', style: { background: MAP_BOARD } }), '켜진 전광판 · 누르면 길안내'),
        h('span', null, '🔴 TKTS'), h('span', null, '🐟 붕어빵'), h('span', null, '🥠 포춘 분수'), h('span', null, '💍 황금 링'), h('span', null, '💃 K-POP 스테이지'), h('span', null, '🏗️ 위시 스트리트'), h('span', null, '🚕 택시 승강장'),
        h('span', null, h('i', { style: { background: '#ffc21a' } }), '택시'), h('span', null, h('i', { style: { background: '#3fe6ff' } }), '목적지'),
        h('a', { class: 'osm', href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener', text: '© OpenStreetMap contributors' })));
      requestAnimationFrame(() => { size(); draw(); });
      const ro = new ResizeObserver(size);
      ro.observe(wrap);
      return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    }, false, 'map');
  }

  // 방문 통계 보내지 않기: Google Analytics off for this browser (analytics.js; index.html then never adds the tag). The browser's Global Privacy
  // Control signal turns it off too, and then the box cannot be unticked here.
  function statsField() {
    const gpc = statsGpc();
    const box = h('input', { type: 'checkbox', checked: statsOff(), disabled: gpc, 'aria-label': '방문 통계 보내지 않기' });
    const said = h('p', { class: 'note', role: 'status', text: gpc ? '브라우저의 개인정보 보호 신호(GPC)를 따라 보내지 않아요.' : '켜 두면 이 브라우저에서는 Google 애널리틱스를 불러오지 않아요.' });
    box.addEventListener('change', () => {
      const off = setStatsOff(box.checked);
      said.textContent = off ? '이제 이 브라우저에서는 방문 통계를 보내지 않아요.' : '다음 방문부터 방문 통계를 다시 보내요.';
    });
    // The label is wrapped (.field > label is the field's title row, which pushed the words to the far edge from the box).
    return h('div', { class: 'field' }, h('div', null, h('label', { class: 'agree' }, box, h('span', null, '방문 통계 보내지 않기'))), said);
  }
  // 비밀번호 바꾸기 for a signed-in password account: the new one twice, then hooks.changePassword (net.js: auth.updateUser on this session).
  function passwordFold() {
    const open = h('button', { class: 'btn ghost', type: 'button', text: '비밀번호 바꾸기' });
    const pw = h('input', { class: 'input', type: 'password', maxLength: 72, placeholder: '새 비밀번호 (6자 이상)', autocomplete: 'new-password', 'aria-label': '새 비밀번호' });
    const pw2 = h('input', { class: 'input', type: 'password', maxLength: 72, placeholder: '새 비밀번호 한 번 더', autocomplete: 'new-password', 'aria-label': '새 비밀번호 확인' });
    const go = h('button', { class: 'btn', type: 'submit', text: '바꾸기' });
    const err = h('p', { class: 'note login-err', role: 'alert', hidden: true });
    const form = h('form', { class: 'login-form', novalidate: true, hidden: true }, pw, pw2, err, go);
    const fail = (text) => { err.textContent = text || ''; err.hidden = !text; };
    open.addEventListener('click', () => { form.hidden = !form.hidden; fail(''); if (!form.hidden) pw.focus(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (go.disabled) return;
      if (pw.value.length < 6) { fail('비밀번호는 6자 이상이어야 해요'); pw.focus(); return; }
      if (pw.value !== pw2.value) { fail('두 비밀번호가 달라요'); pw2.focus(); return; }
      go.disabled = true; fail('');
      try {
        await hooks.changePassword?.(pw.value);
        pw.value = ''; pw2.value = ''; form.hidden = true;
        note('비밀번호를 바꿨어요. 다음 로그인부터 새 비밀번호를 쓰세요', 'ok');
      } catch (x) { fail(x?.message || '비밀번호를 바꾸지 못했어요'); }
      go.disabled = false;
    });
    return h('div', null, open, form);
  }
  function openSettings() {
    openSheet(['gear', '설정'], null, (host) => {
      const s = hooks.settings();
      // A slider is named by its row's title (aria-label) and says its value as a percentage.
      const row = (label, min, max, value, fmt, onInput) => {
        const out = h('b', { class: 'tnum', text: fmt(value) });
        const input = h('input', { type: 'range', min: String(min), max: String(max), value: String(value), class: 'range', 'aria-label': label, 'aria-valuetext': fmt(value) });
        input.addEventListener('input', () => { out.textContent = fmt(Number(input.value)); input.setAttribute('aria-valuetext', out.textContent); onInput(Number(input.value)); });
        return h('div', { class: 'field' }, h('label', null, label), h('div', { class: 'rangerow' }, input, out));
      };
      // A switch row (index.html .rowlist .switch): its name, 켜짐 / 꺼짐 in words, and aria-pressed.
      // draw(on): the row's icon for that state.
      const switchRow = (draw, label, isOn, toggle) => {
        const state = h('em'), art = h('i', { 'aria-hidden': 'true' });
        const b = h('button', { class: 'switch', type: 'button', onclick: () => { toggle(); paint(); } });
        const paint = () => {
          const on = !!isOn();
          b.setAttribute('aria-pressed', String(on));
          state.textContent = on ? '켜짐' : '꺼짐';
          b.replaceChildren(draw(on), h('span', { text: label }), state, art);
        };
        paint();
        return { el: b, paint };
      };
      // 소리 first: music, effects and vibration follow it (audio.js). 전체 화면 is here on a touch screen, where the tool
      // row has no button for it (and only where the browser can do it: an iPhone's Safari cannot).
      const sound = switchRow((on) => icon(on ? 'soundOn' : 'soundOff'), '소리', () => soundOn, () => setSoundOn(!soundOn));
      const full = coarse && fsCan() ? switchRow((on) => icon(on ? 'fullscreenExit' : 'fullscreen'), '전체 화면', () => !!fsOn(), () => toggleFullscreen()) : null;
      if (full) fsPaint = full.paint;
      const qSel = h('div', { class: 'seg', role: 'group', 'aria-label': '그래픽 품질' });
      for (const [q, label] of [['auto', '자동'], ['high', '높음'], ['medium', '중간'], ['low', '낮음']]) {
        const b = h('button', { type: 'button', text: label, class: s.quality === q ? 'on' : '', 'aria-pressed': String(s.quality === q), onclick: () => { for (const c of qSel.children) { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', String(c === b)); } hooks.setQuality(q); qNote.hidden = false; } });
        qSel.append(b);
      }
      const qNote = h('div', { class: 'note', hidden: true }, '품질 변경은 새로고침 후 적용돼요 · ', h('button', { type: 'button', class: 'linkbtn', text: '지금 새로고침', onclick: () => location.reload() }));
      const accountId = String(hooks.actorId() || '');
      // The account number is a plain 14px line, shortened in the middle when long (the whole number is its tooltip and what
      // 복사 copies); it used to be large amber text cut off at the right. If the clipboard refuses, the whole number
      // appears under it in a box to copy by hand.
      const idShort = accountId.length > 26 ? `${accountId.slice(0, 16)}…${accountId.slice(-6)}` : accountId;
      // A guest's number starts with the code word guest: (worker.js); the line says 손님 instead (audit 하1). 복사 copies it whole.
      const accountBox = h('span', { class: 'idline', title: accountId || null, 'aria-label': accountId ? `계정 번호 ${accountId}` : null, text: accountId ? idShort.replace(/^guest:/, '손님 · ') : '입장하면 발급됩니다' });
      const idManual = h('div', { class: 'manual-copy', hidden: true });
      const copyBtn = h('button', { class: 'btn ghost', type: 'button', text: '복사', 'aria-label': '계정 번호 복사', style: { height: '44px', padding: '0 14px' }, onclick: async () => {
        if (!accountId) return;
        if (await writeClip(accountId)) note('계정 번호를 복사했어요', 'ok', null, { key: 'copied' });
        else showManual(accountId, idManual);
      } });
      const who = hooks.linked?.() ? '인증 계정' : (hooks.isGuest?.() ? '임시 게스트' : '입장 전');
      // An id sign-up has a made-up address (…@id.wishboard.dev): only the id is shown.
      const acct = accountLabel(hooks.email?.());
      const me = sheet;
      // Account block: a guest gets the way in; a linked account gets 로그아웃 (one confirm step) and, below it, withdrawal.
      const account = h('div', { class: 'acct' });
      if (hooks.linked?.()) {
        const out = h('button', { class: 'btn ghost', type: 'button', text: '로그아웃' });
        const yes = h('button', { class: 'btn', type: 'button', text: '로그아웃' });
        const no = h('button', { class: 'btn ghost', type: 'button', text: '취소' });
        const outErr = h('p', { class: 'note login-err', role: 'alert', hidden: true });
        const ask = h('div', { class: 'acct-ask', hidden: true },
          h('p', { class: 'note', text: '로그아웃하면 이 기기는 새 손님으로 이어집니다. 응원 포인트·전광판·토지는 계정에 그대로 남고, 다시 로그인하면 돌아와요.' }),
          h('div', { class: 'acct-row' }, no, yes),
          outErr);
        out.addEventListener('click', () => { ask.hidden = false; out.hidden = true; });
        no.addEventListener('click', () => { ask.hidden = true; out.hidden = false; });
        yes.addEventListener('click', async () => {
          yes.disabled = true;
          no.disabled = true;
          outErr.hidden = true;
          try {
            await hooks.signOut?.();
            if (sheet === me) closeSheet();
          } catch (e) {
            outErr.textContent = e?.message || '로그아웃하지 못했어요';
            outErr.hidden = false;
            yes.disabled = false;
            no.disabled = false;
          }
        });
        account.append(out, ask);
        // An id (or e-mail) and password account: a new password for the signed-in session (Supabase updateUser). An id account has no mailbox,
        // so this is the only way to change it; a forgotten one cannot be reset.
        if (hooks.passwordAccount?.()) account.append(passwordFold());
        account.append(h('button', { type: 'button', class: 'linkbtn', text: '[회원 탈퇴 및 데이터 초기화]', onclick: () => openWithdraw() }));
      } else if (hooks.isGuest?.()) {
        account.append(
          h('button', { class: 'btn', type: 'button', text: '계정 연결 · 로그인 (+300)', onclick: () => openLogin() }),
          h('p', { class: 'note', text: '창을 닫아도 포인트와 전광판이 남아요.' }),
        );
      }
      // The four sheets that open from here are one list of rows of the same look (name, then a chevron). 알림 used to be
      // the one amber button among three grey ones, which made it read as the sheet's main action.
      const open = (label, go) => h('button', { type: 'button', onclick: go }, h('span', { text: label }), icon('chevronRight'));
      // Four short headed groups (2026-11-29 audit 하11: one long list with two folds and the terms at the very bottom):
      // 소리 · 화면, 알림 · 소식, 계정, 정보. Each fold sits under the heading it belongs to.
      const head = (text) => h('h3', { class: 'set-head', text });
      host.append(
        head('소리 · 화면'),
        h('div', { class: 'rowlist', style: { marginTop: 0 } }, sound.el, full?.el),
        // Fewer rows on the first screen (2026-11-28): the picture settings and the account's details are folded.
        h('details', { class: 'more set-more' },
          h('summary', { text: '화면 · 그래픽' }),
          row('네온 글로우', 0, 100, Math.round(s.glow * 100), v => `${v}%`, v => hooks.setGlow(v / 100)),
          row('화면 밝기', 60, 130, Math.round(s.exposure * 100), v => `${v}%`, v => hooks.setExposure(v / 100)),
          // A phone or an in-app browser always runs the light path (ts3d/quality.js plazaTier): no choice to offer there.
          hooks.lightOnly?.() ? h('p', { class: 'note', text: '휴대폰에서는 가볍고 빠른 그래픽으로 열어요.' }) : h('div', { class: 'field' }, h('label', null, '그래픽 품질'), qSel, qNote)),
        head('알림 · 소식'),
        h('div', { class: 'rowlist' },
          pushSetRow(), // 2026-11-29: the row says 켜짐 / 꺼짐 / 차단됨 (the owner: "켜진 게 맞는지 확인하고 싶어")
          open('받은 소식', () => openInboxSheet()),
          open('이번 주 코드', () => openCodeSheet()),
          open('문의하기', () => openSupport())),
        head('계정'),
        account.childNodes.length ? account : null,
        h('details', { class: 'more set-more' },
          h('summary', { text: '내 계정 정보' }),
          h('div', { class: 'holder' },
            h('div', { class: 'stat' }, h('small', { text: '상태' }), h('b', { text: who })),
            h('div', { class: 'stat' }, h('small', { text: '닉네임' }), h('b', { text: hooks.nick?.() || '—' })),
            h('div', { class: 'stat' }, h('small', { text: acct.kind === 'id' ? '아이디' : '이메일' }), h('b', { text: acct.text || '없음', title: acct.text || null }))),
          h('div', { class: 'field' }, h('label', null, '계정 번호'), h('div', { class: 'bid' }, accountBox, copyBtn), idManual)),
        head('정보'),
        statsField(),
        policyLinks(),
        operatorFooter(),
      );
      return () => { fsPaint = null; };
    }, true);
  }
  // One line under the policy links when the Worker has OPERATOR_INFO (legal.js setOperator), nothing otherwise.
  function operatorFooter() {
    const text = operatorLine(operatorInfo());
    return text ? h('p', { class: 'note operator-line', text }) : null;
  }
  // 문의하기 (launch plan 상2): 분류, 내용 10–1000자, 답장 받을 이메일(선택, 적으면 안내에 동의). The account id (from the token, in the
  // Worker), nickname, build, page and device class go along (main.js hooks.support). 광고·제휴 shows the ad page link. The check is
  // opsrules.js supportFault, the same rule the Worker runs.
  function openSupport() {
    openSheet('문의하기', null, (host) => {
      const me = sheet;
      let kind = '';
      const err = h('p', { class: 'note login-err', role: 'alert', hidden: true });
      const kinds = h('div', { class: 'chips', role: 'group', 'aria-label': '분류' });
      const adsLine = h('p', { class: 'note', hidden: true }, '광고 신청은 ', h('a', { href: '/ads', target: '_blank', rel: 'noopener', text: '광고 안내 페이지', style: { color: 'var(--info)', fontWeight: '700' } }), '에서 할 수 있어요. 제휴 문의는 여기에 적어 주세요.');
      for (const [id, label] of SUPPORT_KINDS) {
        const b = h('button', { type: 'button', text: label, 'aria-pressed': 'false', onclick: () => {
          kind = id;
          for (const c of kinds.children) { const on = c === b; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); }
          adsLine.hidden = id !== 'ads' || !paidOn; // the ad page is a paid option (overlay.js paidAds)
          err.hidden = true;
        } });
        kinds.append(b);
      }
      const text = h('textarea', { class: 'input support-text', rows: 6, maxLength: SUP.max + 200, placeholder: '무슨 일이 있었는지 적어 주세요. (10자 이상)', 'aria-label': '문의 내용', style: { height: 'auto', minHeight: '132px', padding: '10px 14px', lineHeight: '1.5', resize: 'vertical' } });
      const count = h('span', { class: 'tnum', text: `0 / ${SUP.max}` });
      text.addEventListener('input', () => { count.textContent = `${textLen(text.value.trim())} / ${SUP.max}`; });
      const email = h('input', { class: 'input', type: 'email', maxLength: SUP.email, placeholder: '답장 받을 이메일 (선택)', autocomplete: 'email', 'aria-label': '답장 받을 이메일' });
      const agree = h('input', { type: 'checkbox', 'aria-label': SUPPORT_CONSENT });
      const agreeRow = h('label', { class: 'agree', hidden: true, style: { marginTop: '8px' } }, agree, h('span', { text: SUPPORT_CONSENT }));
      email.addEventListener('input', () => { agreeRow.hidden = !email.value.trim(); });
      const go = h('button', { class: 'btn gold cta', type: 'button', text: '보내기' });
      const fail = (t) => { err.textContent = t; err.hidden = false; };
      go.addEventListener('click', async () => {
        const payload = { kind, text: text.value, email: email.value.trim(), agree: agree.checked };
        const fault = supportFault(payload);
        if (fault) { fail(SUPPORT_TEXT[fault]); return; }
        go.disabled = true;
        err.hidden = true;
        try {
          await hooks.support?.(payload);
          if (sheet === me) closeSheet();
          note(payload.email ? '문의를 보냈어요. 답장은 적은 이메일로 드려요.' : '문의를 보냈어요. 고맙습니다.', 'ok');
        } catch (e) {
          fail(e?.message || SUPPORT_TEXT.down);
          go.disabled = false;
        }
      });
      host.append(
        h('p', { class: 'note', style: { marginTop: 0 }, text: '버그, 계정·포인트, 신고, 광고·제휴 무엇이든 적어 주세요. 계정 번호와 기기 종류가 함께 가서 확인이 빨라요.' }),
        h('div', { class: 'field' }, h('label', null, '분류'), kinds, adsLine),
        h('div', { class: 'field' }, h('label', null, '내용', count), text),
        h('div', { class: 'field' }, h('label', null, '답장 받을 이메일', h('span', { text: '선택' })), email, h('div', null, agreeRow)), // wrapped: .field > label is the field's title row
      );
      sheetFoot(host, err, go); // 보내기 with its error line above it, on the first screen
    }, true);
  }
  // 회원 탈퇴: its own step. It lists what goes (worker.js /rt/auth/withdraw, forgetActor and schema.sql withdraw_account), 취소 is the
  // big button and goes back to settings, and 탈퇴하기 works only after the word 탈퇴 was typed.
  // The login itself is deleted only when the database has forget_login (hooks.forgetLogin, asked as the sheet opens). Until that is
  // known, and whenever it is not there, the login is not in the list: a note says the operator removes it.
  const WITHDRAW_WORD = '탈퇴';
  function openWithdraw() {
    openSheet('회원 탈퇴', null, (host) => {
      const me = sheet;
      const word = h('input', { class: 'input', maxLength: 8, placeholder: WITHDRAW_WORD, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': `확인하려면 ${WITHDRAW_WORD} 라고 입력` });
      const go = h('button', { class: 'btn ghost gone-go', type: 'button', text: '탈퇴하기', disabled: true });
      const cancel = h('button', { class: 'btn gold cta', type: 'button', text: '취소', onclick: () => openSettings() });
      const err = h('p', { class: 'note login-err', role: 'alert', hidden: true });
      const typed = () => word.value.trim() === WITHDRAW_WORD;
      const loginItem = h('li', { text: '계정 자체 (로그인 정보)' });
      const loginNote = h('p', { class: 'note', text: '로그인 정보(이메일·소셜 로그인 식별자)는 자동으로 지워지지 않아요. 탈퇴 뒤 운영자가 지웁니다.' });
      const showLogin = (deleted) => { loginItem.hidden = !deleted; loginNote.hidden = !!deleted; };
      showLogin(hooks.forgetKnown?.() === true);
      Promise.resolve().then(() => hooks.forgetLogin?.()).then((yes) => { if (sheet === me) showLogin(yes === true); }).catch(() => {});
      word.addEventListener('input', () => { go.disabled = !typed(); });
      go.addEventListener('click', async () => {
        if (!typed()) return;
        go.disabled = true;
        cancel.disabled = true;
        err.hidden = true;
        try {
          await hooks.withdraw?.();
          if (sheet === me) closeSheet();
        } catch (e) {
          err.textContent = e?.message || '탈퇴를 처리하지 못했어요';
          err.hidden = false;
          go.disabled = !typed();
          cancel.disabled = false;
        }
      });
      host.append(
        h('div', { class: 'callout', style: { marginTop: 0 } }, h('b', { class: 'gone-warn', text: '탈퇴하면 아래가 모두 지워지고, 되돌릴 수 없어요.' })),
        h('ul', { class: 'gone-list' },
          loginItem,
          h('li', { text: '지갑 연결과 응원 포인트, VIP 티켓' }),
          h('li', { text: '내 전광판과 토지 (건물은 빈 땅으로 돌아가요), 올린 사진' }),
          h('li', { text: '내 소원, 내가 준 하트와 신고' }),
          h('li', { text: '알림 구독' }),
          h('li', { text: '응원 팀 가입과 응원 기록, 내가 건 선물 전광판과 롤링페이퍼' }),
          h('li', { text: '전광판 리포트, 초대 코드' }),
        ),
        loginNote,
        h('p', { class: 'note', text: '다른 사람의 데이터는 지우지 않아요. 이 기기는 새 손님으로 이어집니다.' }),
        cancel,
        h('div', { class: 'field' }, h('label', null, `정말 탈퇴하려면 아래 칸에 ${WITHDRAW_WORD} 라고 입력하세요`), word),
        go,
        err,
      );
    }, true);
  }

  // ---------------------------------------------------------------- HUD readouts
  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let slowOn = false, slowAnim = null;
  function slowPulse(on) {
    if (slowOn === on) return;
    slowOn = on;
    slowAnim?.cancel();
    slowAnim = null;
    jobTitle.style.color = on ? 'var(--danger)' : '';
    if (on) slowAnim = jobTitle.animate?.([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 600, iterations: Infinity }) || null;
  }
  function renderHud(hd) {
    renderPending();
    if (!hd) return;
    if (hd.driving) {
      spdEl.textContent = String(Math.round(hd.speed));
      fareEl.textContent = String(hd.train?.riders || 0);
      if (hd.job) {
        const riding = hd.job.phase === 'ride';
        if (riding && !rideLine) rideLine = PASSENGER_LINES[(Math.random() * PASSENGER_LINES.length) | 0];
        if (!riding) rideLine = '';
        jobEl.classList.toggle('talk', riding && !!rideLine);
        // The beams are cyan ("go here") for both: named by role, and the arrow keeps the beam's colour.
        // Within 20 m and above 40 km/h the line turns into a pulsing "slow down"; at the drop-off before the fare gap
        // has run, it counts the passenger's wait down.
        const fast = hd.job.dist < 20 && hd.speed > 40;
        const wait = Math.ceil(hd.job.wait || 0);
        const title = wait > 0 ? `도착! 손님이 ${wait}초 뒤에 내려요`
          : fast ? '속도를 줄이세요!'
            : hd.job.phase === 'pickup' ? '손님 기둥에서 속도를 줄이세요' : '도착 기둥에서 속도를 줄이세요';
        if (jobTitle.textContent !== title) jobTitle.textContent = title;
        slowPulse(fast && !wait);
        jobDist.textContent = hd.job.dist >= 1000 ? `${(hd.job.dist / 1000).toFixed(1)}km` : `${Math.round(hd.job.dist)}m`;
        jobArrow.style.transform = `rotate(${(-hd.job.bearing * 180) / Math.PI - 90}deg)`;
        jobArrow.style.color = 'var(--info, #48d6f0)';
        jobTime.textContent = hd.job.left != null ? fmtTime(hd.job.left) : '';
        jobTime.classList.toggle('low', hd.job.left != null && hd.job.left < 10);
      } else {
        rideLine = '';
        jobEl.classList.remove('talk');
        slowPulse(false);
        const next = Math.ceil(hd.offerIn || 0);
        jobTitle.textContent = next > 3 ? `다음 손님까지 ${next}초` : hd.hive ? '옆 택시에 붙으면 하이파이브' : '손님 찾는 중…';
        jobDist.textContent = '-';
        jobTime.textContent = '';
        jobArrow.style.transform = 'rotate(-90deg)';
      }
      // Short words: the button is a 52px circle on touch (택시 내리기 broke inside a word, as 택시 내 / 리기).
      const label = hd.exiting ? '멈춤…' : hd.exitArmed ? '한 번 더' : '내리기';
      if (exitLabel && exitLabel !== label) { exitLabel = label; paintAct(label, hd.exiting ? '택시를 세우는 중' : hd.exitArmed ? '한 번 더 누르면 택시에서 내려요' : '택시'); }
      if (hd.train && hd.train.riders > 0) {
        trainEl.hidden = false;
        setIconText(trainEl, 'taxi', `택시 기차: ${hd.train.riders}명 탑승 중 · 지금 내릴까, 한 명 더 태울까?`);
      } else trainEl.hidden = true;
    } else trainEl.hidden = true;
    wayPill.hidden = !hd.waypoint;
    if (hd.waypoint) {
      if (wayAt && !!wayAt.auto !== !!hd.waypoint.auto) paintWay({ ...wayAt, auto: !!hd.waypoint.auto }); // the walk ended by itself
      const m = hd.waypoint.dist;
      wayText.textContent = m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m)}m`;
      wayArrow.style.transform = `rotate(${(-hd.waypoint.bearing * 180) / Math.PI - 90}deg)`;
    }
    const w = hd.where;
    const text = w ? [w.a, w.b].filter(Boolean).map(n => streetLabel(n, true)).filter((v, i, arr) => arr.indexOf(v) === i).join(' × ') || w.area || '맨해튼' : '맨해튼';
    if (locText.textContent !== text) locText.textContent = text;
  }

  // ---------------------------------------------------------------- loop & keys
  let last = performance.now(), mapAt = 0, hudAt = 0, rankAt = 0, homeAt = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (baking) stepBake(now, dt);
    if (dance) tickDance(now);
    const left = cooldownLeft();
    promptCool.hidden = !(left > 0 && near);
    if (left > 0) coolSvg.fg.setAttribute('stroke-dashoffset', String(69.1 * (left / COOLDOWN)));
    if (now - mapAt > 125 && !document.hidden) { mapAt = now; drawMini(hooks.minimap?.()); }
    if (now - hudAt > 66 && !document.hidden) { hudAt = now; renderHud(hooks.hud?.()); }
    if (now - rankAt > 1000 && !document.hidden) { rankAt = now; paintLive(); if (layerWas !== !!ext) { layerWas = !!ext; if (!ext) checkGifts(); } renderTodo(); renderGoal(); maybeStarterToast(); payDue(); pumpLink(now); pumpTaken(now); if (pushQueued) maybeOfferPush(); }
    if (now - homeAt > 1000 && !document.hidden) { homeAt = now; wkTick(now); pumpRecap(); pumpHome(now); } // the week record, last week's card, the home-screen card
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    // A dialog from outside (layer) is on top of everything: Escape closes it and nothing under it, other keys do nothing here.
    if (ext) {
      if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); closeLayer(); }
      return;
    }
    // 같이 춤추기: Escape stops it; the movement keys walk, and walking ends it in the world.
    if (dance && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endDance('stop'); return; }
    if (e.key === 'Escape') {
      if (!proof.hidden) { leaveProof(); e.preventDefault(); e.stopPropagation(); return; }
      const open = baking || !reactPanel.hidden || !!sheet;
      if (!reactPanel.hidden) toggleReacts(false);
      else if (baking) stopBake(true);
      else if (sheet) backSheet();
      if (open) { e.preventDefault(); e.stopPropagation(); }
      else if (fsOn()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) exit.call(document);
      }
      return;
    }
    if (typing) return;
    if (baking && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE')) { e.preventDefault(); stopBake(); return; }
    if (e.code === 'KeyM' && !e.repeat) { if (sheet?.el.querySelector('.map')) backSheet(); else if (!sheet && !baking) openMap(); }
    if (e.code === 'Digit5' && !e.repeat && !sheet && !baking && !driving) toggleReacts();
  }, true);
  bakeEl.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; stopBake(); });

  const loungeEl = h('div', { class: 'stay-lounge', hidden: true });
  const balloonEl = h('button', { class: 'stay-balloon', type: 'button', hidden: true, onclick: () => hooks.throwPouch?.() });
  const loungeBtn = h('button', { class: 'stay-lounge-btn', type: 'button', title: `전광판 관람. 8초마다 다른 전광판, ${Math.round(PAY.lounge.gapMs / 1000)}초마다 응원 포인트 +${PAY.lounge.base}(하루 ${PAY.lounge.perDay}번까지). 움직이면 끝`, onclick: () => hooks.toggleLounge?.() },
    h('span', { class: 'e' }, icon('coffee')), h('span', { class: 'l', text: '멍때리기' }));
  const focusBtn = h('button', { class: 'stay-focus', type: 'button', hidden: true, onclick: () => hooks.endFocus?.() }, '시점 해제');
  // Touch: 멍때리기 and 화면만 보기 are rows of the ⋯ menu (tool-lounge, tool-view: 2026-11-28, the owner found the two
  // tiles under the map out of place on a phone), the last rows before 닫기 (not in TOOL_ORDER: a desktop never has them).
  // Their tiles stay in the row under the map only as the way out: 그만 보기 while lounging, 돌아가기 while the HUD is
  // hidden (index.html). The pouch is the first row of the 동작 panel with its count, so the right thumb column is the
  // action, jump and 동작 only. A desktop window keeps 멍때리기 in the dock and the pouch as a pill under the map.
  if (coarse) {
    viewRow.prepend(loungeBtn);
    reactPanel.prepend(balloonEl);
    toolsEl?.querySelector('.tool-fold')?.before(
      h('button', { class: 'btn icon tool-more tool-lounge', type: 'button', 'aria-label': '멍때리기', title: loungeBtn.title, onclick: () => { foldTools(false); hooks.toggleLounge?.(); } }, icon('coffee')),
      h('button', { class: 'btn icon tool-more tool-view', type: 'button', 'aria-label': '화면만 보기', title: '화면만 보기 · 오른쪽 위 돌아가기로 돌아와요', onclick: () => { foldTools(false); setViewOnly(true, true); } }, icon('eye')),
    );
  } else {
    dock.prepend(loungeBtn);
    // The dock is two kinds of button: things to do without a number key (멍때리기, 같이 춤추기) on the left, then the four
    // actions with their keys 1-4 and 리액션 (5). 같이 춤추기 stood among the numbered actions with a bigger icon and no key.
    loungeBtn.after(danceGo);
    root.querySelector('.hud-r')?.append(balloonEl);
  }
  walletEl.after(todoEl); // 오늘 할 일 sits right under the wallet card, above the 9 pm banner and the live board
  root.append(loungeEl, focusBtn);
  // A title tooltip never shows on a touch screen. Where the tap already means something, a long press says the same
  // text as a notice (and that press does not also count as the tap).
  function holdTip(el, text) {
    if (!coarse) return;
    let timer = 0, fired = false;
    const stop = () => { clearTimeout(timer); timer = 0; };
    el.addEventListener('pointerdown', () => {
      fired = false;
      stop();
      timer = setTimeout(() => { fired = true; note(typeof text === 'function' ? text() : text); }, 550);
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, stop);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('click', (e) => {
      if (!fired || !el.contains(e.target)) return;
      fired = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }
  holdTip(loungeBtn, () => loungeBtn.title);
  holdTip(balloonEl, () => balloonEl.title);
  // The pouch on a phone: its first tap of the session says in one line what to do, and the 동작 panel closes so the
  // throw is in view.
  let balloonTold = false;
  balloonEl.addEventListener('click', () => {
    if (!coarse) return;
    toggleReacts(false);
    if (!balloonTold && balloonHp > 0) { balloonTold = true; note('복주머니를 맞혀 보세요'); }
    pouchThrown();
  });
  // Touch, after a throw from the panel: one round button left of 동작 (index.html .pouchgo), so each further throw is one
  // tap with the balloon in view; the 100 throws used to be 200 taps with the panel opening each time. It shows the
  // throws left and goes POUCH_GO_MS after the last throw, when the pouch is down, or while driving. It lives in the dock,
  // beside the 동작 circle, and is drawn like it (icon over a one-word caption), so the two are one row whatever the screen
  // (2026-11-28: placed on its own from the screen's edge it sat a few px off 동작 and read as a stray button).
  const POUCH_GO_MS = 10000;
  let pouchAt = 0;
  const pouchGo = coarse ? h('button', { class: 'pouchgo', type: 'button', hidden: true, title: '복주머니 던지기. 맞출 때마다 줄어요', onclick: () => { hooks.throwPouch?.(); pouchThrown(); } }) : null;
  if (pouchGo) { dock.append(pouchGo); holdTip(pouchGo, () => pouchGo.title); }
  function pouchThrown() { pouchAt = Date.now(); paintPouchGo(); }
  function paintPouchGo() {
    if (!pouchGo) return;
    const on = balloonHp > 0 && !driving && Date.now() - pouchAt < POUCH_GO_MS;
    pouchGo.hidden = !on;
    if (!on) return;
    const left = Math.ceil(balloonHp / 10), text = left > 999 ? '999+' : String(left);
    if (pouchGo.dataset.n !== text) { pouchGo.dataset.n = text; pouchGo.replaceChildren(icon('pouch'), h('span', { class: 'l', text: '던지기' }), h('span', { class: 'bn', text })); }
    const name = `복주머니 던지기 · ${left}번 남음`;
    if (pouchGo.getAttribute('aria-label') !== name) pouchGo.setAttribute('aria-label', name);
  }
  let loungeN = 0;
  let loungeWatch = false;
  const portraitMq = matchMedia('(orientation: portrait)');
  function syncWatchPortrait() { hooks.watchPortrait?.(loungeWatch && portraitMq.matches); }
  portraitMq.addEventListener?.('change', syncWatchPortrait);
  function paintLounge(on, n) {
    loungeEl.hidden = !on;
    // The boards are the view now: the stylesheet moves the left column, the map and the news bar out of the way.
    root.classList.toggle('lounging', !!on);
    loungeBtn.classList.toggle('on', !!on);
    loungeBtn.setAttribute('aria-pressed', String(!!on));
    const label = loungeBtn.querySelector('.l');
    if (label) label.textContent = on ? '그만 보기' : '멍때리기';
    loungeN = n || 0;
    // One short line at the top of the screen (index.html .stay-lounge): what is on, and what it has paid so far.
    if (on) setIconText(loungeEl, 'coffee', `전광판 관람 중 · 관람 포인트 +${loungeN}`);
  }
  // board: the cheer's board ('STREET_31', or 'g:<id>' a gift board; main.js cheerTake). 전광판 3곳 응원 counts each board once a day, as the room
  // does (worker.js cheerLand 'qb:'), so the row and the server's QUEST agree. No board known (an answer that matched no cheer sent): counted.
  function questBump(key, board = '') {
    const d = today();
    const need = { cheer: 3 }[key];
    if (!need) return;
    d.qPaid = d.qPaid || {};
    if (d.qPaid[key]) return;
    if (key === 'cheer' && board) {
      const seen = cheeredToday(d);
      if (seen.includes(String(board))) { note('이 전광판은 오늘 이미 셌어요 · 다른 전광판을 응원하면 할 일이 올라가요', '', null, { key: 'cheer-same' }); return; }
      d.cb = [...seen, String(board)].slice(-60);
    }
    d[key] = (d[key] || 0) + 1;
    saveDay(d);
    // The claim goes out before the list repaints: the finished row's notice then knows a pay is on its way and waits for it.
    const sent = d[key] < need || !!hooks.claimQuest?.(key);
    if (d[key] >= need && sent) todoQuestSent();
    renderTodo();
    if (!sent) note('광장에 연결되면 오늘 할 일 포인트가 들어와요', 'err', null, { key: 'offline' });
  }
  let balloonHp = 0, balloonWait = 25000, balloonWaitAt = 0;
  // The pouch icon, then the text in its own span: on touch the button is a circle with the icon and the span is the
  // count badge on its edge (index.html .stay-balloon .bn), so a phone gets the bare count, at most 999+.
  // On touch the button is a row of the 동작 panel: the icon, its name (.bl) and the count as a badge (.bn).
  function balloonText(text) {
    const key = `pouch|${text}`;
    if (balloonEl.dataset.it === key) return;
    balloonEl.dataset.it = key;
    balloonEl.replaceChildren(...[icon('pouch'), coarse ? h('span', { class: 'bl', text: '복주머니 던지기' }) : null, h('span', { class: 'bn', text })].filter(Boolean));
  }
  // The name says what the button is and how many throws are left; the long explanation is the tooltip (and the long press).
  function balloonName(name) { if (balloonEl.getAttribute('aria-label') !== name) balloonEl.setAttribute('aria-label', name); }
  function paintBalloon() {
    balloonEl.hidden = false;
    balloonEl.disabled = !(balloonHp > 0);
    balloonEl.title = '맞출 때마다 줄어요. 0이 되면 터지면서 복이 쏟아져요';
    if (balloonHp > 0) {
      const left = Math.ceil(balloonHp / 10);
      balloonText(coarse ? (left > 999 ? '999+' : `${left}`) : `${left}번 남음 · 터뜨려 보세요`);
      balloonName(`복주머니 던지기 · ${left}번 남음`);
    }
    else if (!balloonWaitAt) { balloonText('준비'); balloonName('복주머니 · 준비 중'); }
    else {
      const left = Math.max(0, Math.ceil((balloonWaitAt + (balloonWait || 25000) - Date.now()) / 1000));
      balloonText(`${left}초`);
      balloonName(`복주머니 · ${left}초 뒤에 다시 와요`);
    }
    paintPouchGo();
  }
  setInterval(paintBalloon, 1000);
  checkGifts();
  renderTodo();

  // Someone who played on an earlier day keeps the full HUD; read before this session's attend().
  // kts_ftue is set for every earlier player (the old tutorial bug) and for a new one only after the bake step.
  if (!grad && silentGrad({ ftue: recall('kts_ftue', ''), daily: recall('kts_daily', null), day: kstDay() })) { grad = true; store('kts_grad', 1); }
  root.querySelector('.hud-l')?.append(h('button', { class: 'newbie-more', type: 'button', text: '메뉴 모두 보기', onclick: (e) => { e.stopPropagation(); graduate(); } }));
  // On touch the same choice is the last row of the ⋯ menu, where the rest of the menu is looked for (it floated alone under the
  // goal card, far from the menu it opens up); index.html hides the left-column copy there.
  toolsEl?.querySelector('.tool-fold')?.before(h('button', { class: 'btn icon tool-more tool-grad', type: 'button', 'aria-label': '메뉴 모두 보기', title: '메뉴 모두 보기', onclick: () => { foldTools(false); graduate(); } }, icon('plus')));
  newbieReady = true;
  placeGoal();
  try { if (sessionStorage.getItem('kts_viewonly') === '1') setViewOnly(true); } catch { /* private mode */ }
  renderWallet();
  // A touch screen has no keyboard help: the first three entries say how to move, once each, after the first sheets are out of the way.
  if (coarse) { const seen = Number(recall('kts_touchhint', 0)) || 0; if (hintLeft(seen) > 0) { store('kts_touchhint', seen + 1); setTimeout(() => { if (!quietBlock && !sheet) note('조이스틱으로 걷고, 화면을 드래그하면 시점이 돌아가요. 길을 탭해도 그곳으로 가요.', 'ok', null, { key: 'touch-hint' }); }, 6000); } }
  renderProfile();
  renderStatus();

  return {
    sfx, note, pop, flyCoins, cooldownLeft, armCooldown, showResult,
    // A layer (gift.js's frame: the gift maker) ends 같이 춤추기 like a sheet (openSheet), and startDance waits for it to close.
    layer(el, close) { if (el && dance) endDance('layer'); layer(el, close); if (el) tapGuard.opened(); }, // a frame that opens on a tap's pointerup keeps that tap's click
    startBake, stopBake, startDance, endDance, danceInvite, openBillboard, openAd, openPlot, openHub, openCredits, openMap, openSettings, openWalletInfo, openVip, toggleReacts, showProof,
    mission(kind) { if (kind === 'wish' || kind === 'heart') { missionBump(kind); renderTodo(); } }, // a cheer counts through quest (questBump)
    watchTick() { swapBump('watch'); }, // main.js: a 관람 pay came (or a 관람 tick once today's 관람 points are used up)
    quest: questBump,
    markDaily,
    markQuest(key, amount) {
      const d = today();
      d.qPaid = d.qPaid || {};
      if (key === 'cheer') d.qPaid.cheer = 1;
      saveDay(d);
      if (key === 'cheer') todoPaid('cheer', amount); else renderTodo();
    },
    // 오늘 할 일: the day's attendance pay (its keyed notice), the team signal (main.js teamMe / teamOp), the open sheet.
    attendPaid,
    setTeamToday,
    openToday,
    lounge(on, n) { if (on) endDance('lounge'); paintLounge(on, n); loungeWatch = !!on; syncWatchPortrait(); if (on) lofiStart(); else lofiStop(); if (!on && awayWant) setTimeout(pumpQueued, 0); if (!on) pumpNews(); },
    // #ui.focusing (index.html): on a phone the goal and guest pills and the 속보 line step aside while one board is in view.
    focusLock(on) { focusOn = !!on; focusBtn.hidden = !on; root.classList.toggle('focusing', focusOn); renderPrompt(); if (!on) { setTimeout(pumpQueued, 0); pumpNews(); } },
    // A board of mine was taken (socket TAKE): queued as a tappable notice, see queueTaken.
    taken() { /* no takeovers any more (docs/prime-screens.md): nothing to tell */ },
    openTeam: (id) => teamUi().openTeam(id),
    openTeams: () => openTribeSheet(),
    openPrime: (slot) => teamUi().openPrime(slot),
    closeSheets: () => closeSheet(),
    // A board of mine was just claimed (main.js): the week's record and the home-screen card's "something meaningful".
    // slot: the board just put up. Its guide goes on (quiet: the claim's own celebration is on screen), and one line says where to find it
    // later (2026-12-04 2인 테스트: "어디에 건지 모르겠다" right after putting one up).
    noteClaim(slot) {
      a2hs.act.claim = true; wkWrite(recapClaim(recall(RECAP_KEY, null)));
      if (slot && guideBoard(slot, { quiet: true, mine: true })) note(`${josa(slotName(slot), '에', '에')} 걸었어요 · 지도(M)의 📺 내 전광판과 하늘색 빛기둥이 그 자리예요`, 'ok', () => openMap(hooks.slotCard?.(slot)), { key: 'board-guide' });
    },
    balloon(hp, wait) {
      balloonHp = hp;
      if (!(hp > 0)) { balloonWait = wait || 25000; balloonWaitAt = Date.now(); }
      paintBalloon();
    },
    isBusy: () => !!sheet || !!baking || !!dance,
    // The part of a desktop window not under the left column or the minimap column ({ left, right } px from each edge), for the street-screen
    // card's frame (timesSquare3d.js freeFit). null on touch layouts and when the column is not shown.
    freeView() {
      if (document.documentElement.classList.contains('touch')) return null;
      const l = root.querySelector('.hud-l')?.getBoundingClientRect(), m = root.querySelector('.minimap')?.getBoundingClientRect();
      if (!l || !(l.width > 0) || !(l.height > 0)) return null;
      return { left: Math.max(0, Math.round(l.right) + 8), right: m && m.width > 0 ? Math.max(0, Math.round(innerWidth - m.left) + 8) : 0 };
    },
    // 점등식 (gift.js): a sheet or a layer (the gift frame, the photo card) is open: the countdown leaves the HUD up, the photo waits
    // in a notice.
    busy: () => sheets.length > 0 || !!ext,
    setDriving(on) {
      driving = !!on;
      taxiHud.hidden = !driving;
      dock.hidden = driving;
      paintPouchGo();
      if (driving) { toggleReacts(false); coachDone(); endDance('taxi'); }
      // One short notice (the HUD's own line already says what to do next), and the key line for the first 8 s.
      if (driving) { closeSheet(); note('손님 기둥 앞에서 속도를 줄이세요', 'ok'); }
      clearTimeout(taxiKeysTimer);
      taxiKeys.hidden = !driving;
      if (driving) taxiKeysTimer = setTimeout(() => { taxiKeys.hidden = true; }, 8000);
      loungeBtn.hidden = coarse && driving; // 멍때리기 is refused in a taxi: its tile under the map steps aside for the ride
      if (boostBtn) boostBtn.hidden = !driving;
      paintJump();
      renderPrompt();
      if (!driving && awayWant) setTimeout(pumpQueued, 1500);
    },
    job(ev) {
      // An offer is the HUD's own line (손님에게 가세요, then 손님 기둥에서 속도를 줄이세요): the ride's one notice was said
      // when it began (setDriving), so no second notice lies on the road here.
      if (ev.type === 'offer') {
        rideLine = '';
        jobTitle.textContent = '손님에게 가세요';
      }
      else if (ev.type === 'board') {
        rideLine = PASSENGER_LINES[(Math.random() * PASSENGER_LINES.length) | 0];
        sfx.pickup();
        jobTitle.textContent = ev.title || '도착 기둥에서 속도를 줄이세요';
        jobEl.classList.add('talk');
        note(ev.title || '도착 기둥까지 가서 시속 40 아래로 줄이면 손님이 내려요', 'ok');
      }
      else if (ev.type === 'abandon') { rideLine = ''; jobEl.classList.remove('talk'); hideSponsor(); note('손님이 내렸어요', 'err'); }
      else if (ev.type === 'chain') { sfx.pickup(); note(`${ev.riders}명째 탑승 · x${ev.mult}배`, 'ok', null, { key: 'taxi-chain' }); }
      else if (ev.type === 'detach') { sfx.bump(); note('맨 뒤 손님이 도로로 떨어졌어요', 'err'); }
      else if (ev.type === 'fail') { rideLine = ''; jobEl.classList.remove('talk'); sfx.miss(); jobTitle.textContent = '손님 찾는 중'; hideSponsor(); note('시간 초과… 손님이 내렸어요', 'err'); }
      else if (ev.type === 'done') { rideLine = ''; jobEl.classList.remove('talk'); sfx.cash(); jobTitle.textContent = '손님 찾는 중'; showSponsor(ev); }
      else if (ev.type === 'focus') showSponsor(ev);
    },
    setWaypoint(wp) { paintWay(wp); },
    cheerArrive, // main.js onArrive: a guide to a board reached it
    setWallet(next, { bump = false, defer = false } = {}) {
      wallet = {
        confirmed: Math.max(0, Number(next.confirmed) || 0),
        pending: Math.max(0, Number(next.pending) || 0),
        earned: Math.max(0, Number(next.earned) || 0),
        tickets: Math.max(0, Math.floor(Number(next.vipTickets) || 0)),
      };
      if (!walletKnown) { walletKnown = true; bump = false; } // the first balance appears as it is, no bump
      const gain = wallet.earned - earnedSeen;
      earnedSeen = wallet.earned;
      if (gain > 0) missionBump('earn', gain);
      if (defer) renderGoal();
      else renderWallet(bump);
      maybeStarterToast();
    },
    setAccount(next) {
      accountView = { ready: next?.ready !== false, guest: !!next?.guest, linked: !!next?.linked };
      renderAccount();
    },
    // Another actor plays in this window now (sign-out, withdrawal, another window's sign-out): what was the old one's goes.
    // The 응원 팀 chip showed its team; kts_taken (boards taken from it, before takeovers ended) goes too.
    forgetActor() {
      tribeBtn.textContent = '응원 팀';
      store('kts_taken', []);
      inboxBtn.hidden = true; // 받은 소식 and its 🔔 were the old actor's (main.js forgetActor drops the rows)
      if (sheet?.inbox) closeSheet();
    },
    promptLink,
    openLogin,
    setLogin,
    closeLogin,
    loginOpen: () => !!sheet?.login,
    handoverMoved,
    setCrowd(n) {
      const live = Math.max(0, Math.floor(Number(n)) || 0);
      channelCard.hidden = live < 40;
    },
    setPeople(n, channel = 1) {
      const next = Math.max(1, Number(n) || 1);
      const ch = Math.max(1, Number(channel) || 1);
      if (next === people && ch === peopleCh) return;
      people = next;
      peopleCh = ch;
      peopleEl.textContent = peopleTag(next);
      renderStatus();
    },
    setStatus(text, kind = 'warn') { statusText = text || ''; statusKind = kind; renderStatus(); },
    setNear(v) { near = v || null; renderPrompt(); },
    farBoard: showFarCard,
    // 선물 전광판 응원: the room refused a gift board as mine or no longer up (it leaves the cheer guide this visit); gifts came in (the list).
    giftNoCheer(id) { if (/^[0-9a-z]{8}$/.test(String(id || ''))) { giftNoCheer.add(String(id)); renderTodo(); renderGoal(); } },
    giftsIn() { renderTodo(); renderGoal(); },
    adCard: showAdCard,
    setWorld(next) {
      world = { billboards: next?.billboards || [], plots: next?.plots || [], ranks: next?.ranks || [], today: next?.today || null, teams: Array.isArray(next?.teams) ? next.teams : [] };
      plazaReady = true;
      if (!plazaAt) plazaAt = performance.now();
      renderPrompt();
      rankRefresh?.();
      adRefresh?.();
      paintLive();
      renderGoal();
      maybeStarterToast();
      watchHold();
    },
    refreshProfile: renderProfile,
    boot: {
      progress(p) { if (bootBar && !entered) bootBar.style.width = `${Math.round(Math.max(0.06, Math.min(1, p)) * 92)}%`; },
      ready: bootReady,
      // The 3D plaza on demand (main.js loadPlaza, 2026-11-29): asked for, made, entered by a deep link, and its 2D way forward.
      want: bootWant,
      made: bootMade,
      auto: bootAutoEnter,
      fail: plazaFail,
      failInfo: plazaFailInfo,
      unfail: plazaUnfail,
      label: bootLabelSet,
      maint: maintSet,
      entered: () => entered,
    },
    setOperator,
    // PAY_ON from /rt/config (net.js payOn): paid options show only then.
    setPaid(on) { paidOn = !!on; },
    setWish,
    setSeason,
    openWish,
    openAway,
    // 🔔 받은 소식 shows only while something is unread.
    setInboxDot(on) { inboxBtn.hidden = !on; },
    // b: live.js nineBanner(t) or null. Writes the DOM only when the text changes.
    setNine(b) {
      const text = b?.text || '';
      ninePhase = text ? b.phase : '';
      if (nineEl.hidden !== !text) nineEl.hidden = !text;
      if (text && nineEl.textContent !== text) nineEl.textContent = text;
      nineEl.classList.toggle('open', ninePhase === 'open');
    },
    // { force: true }: post the subscription again even if this session already did (the actor changed: main.js becomeGuest).
    resendPush: (opts) => resendPush(opts),
    setNextLine,
    photoNews,
    isNewbie: () => !!newbieOn,
    graduate,
    setTutorialLine,
    tutorial: setTutorial,
    setQuietBlock,
    noteAttend,
    noteServerAttend,
    noteShot,
    news(kind, data) {
      if (kind === 'BILLBOARD') {
        const who = (data?.holder_name || '누군가') + (linkedActor(data?.holder_id, data?.linked) ? ' ✓' : '');
        const id = data?.slot_id || '';
        const where = slotName(id);
        pushNews('NEW BOARD', [h('em', { text: who }), `님이 ${where}에 전광판을 걸었어요 `, data?.line1 ? `“${chars(data.line1, 16)}”` : ''], true, id);
      } else if (kind === 'PLOT') {
        const who = (data?.owner_name || '누군가') + (linkedActor(data?.owner_id) ? ' ✓' : '');
        const lv = LEVELS[Math.max(0, Math.min(4, Number(data?.level) || 0))];
        pushNews('REAL ESTATE', [h('em', { text: who }), `님의 ${data?.plot_id}번 토지에 ${lv.t}가 올라갔습니다`], true, data?.plot_id ? 'PLOT_' + data.plot_id : '');
      } else if (kind === 'STAR') pushNews('EVENT · STARFALL', [h('em', { text: '별똥별 샤워' }), ' 시작! 빛기둥에 먼저 닿아 보세요']);
      else if (kind === 'WISH') pushNews('TODAY’S WISH', [h('em', { text: chars(data?.nick || '누군가', 16) }), '님이 소원을 걸었어요'], false);
      else if (kind === 'WELCOME') pushNews('WELCOME', [h('em', { text: data?.nick || '' }), '님, 위시보드에 오신 걸 환영해요!'], false);
      else if (kind === 'TOWER') pushNews('MAIN TOWER', [towerNews(data)], true, 'MAIN_MID', Number(data?.m) + TOWER.minMs);
    },
  };
}
