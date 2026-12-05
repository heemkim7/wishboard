// The landing's hero (index.html #boot .hero, 2026-11-29): gift boards drawn in their card styles (giftart.js paintGift, boards/), one after
// another on the night-street screen. No three.js, no 3D: this module and its imports are what the light first visit of `/` draws with.
//   - The first board (landingrules.js HERO[0], the default style) is drawn once its style and fonts are here, HERO_WAIT_MS at most; the
//     screen is that board's peach ground with a sheen until then (index.html), never blank and never the plain LED board jumping to the card.
//   - Then every HERO_MS the next one fades in over it (two canvases). Each next board's style is asked for one turn ahead.
//   - Reduced motion: the first board only, no turning. A hidden tab, or the landing gone (the plaza entered): no turning.
// Loaded with `async` before main.js, so it draws while main.js's larger module graph is still on its way.
import { paintGift, cardReady, onBoards } from './giftart.js?v=202612052058';
import { OCCASIONS, CARD_STYLES } from './giftrules.js';
import { HERO, HERO_MS, HERO_FADE_MS, HERO_WAIT_MS, heroNext, ENABLE_COMING_SOON } from './landingrules.js?v=202612052058';

const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } })();
const boot = document.getElementById('boot');
const screen = boot?.querySelector('.screen');
const cvs = [document.getElementById('heroA'), document.getElementById('heroB')].filter(Boolean);
const cap = document.getElementById('heroCap');
// The rolling-paper notes beside the board (2026-11-29, growth plan module 3): they turn with it (HERO[n].notes), a quick fade between.
const papers = [document.getElementById('heroP1'), document.getElementById('heroP2')];
function notesOf(g) {
  (g.notes || []).forEach((p, j) => {
    const el = papers[j]; if (!el || el.lastChild?.textContent === p.txt) return;
    el.classList.add('off');
    setTimeout(() => { const b = document.createElement('b'); b.textContent = p.nick; el.replaceChildren(b, p.txt); el.classList.remove('off'); }, reduce ? 0 : 400);
  });
}

// 출시 예정's entry on the landing (landingrules.js ENABLE_COMING_SOON; the markup keeps it hidden).
if (ENABLE_COMING_SOON) { const soon = boot?.querySelector('.bootsoon'); if (soon) soon.hidden = false; }

const caption = (g) => `${OCCASIONS[g.occ]?.name || ''} · ${CARD_STYLES[g.cs]?.name || ''} 카드`;
const gone = () => !boot || !boot.isConnected || boot.classList.contains('gone') || document.documentElement.classList.contains('deeplink');

let i = 0, front = 0, timer = 0;
function show(n, k) {
  const g = HERO[n], c = cvs[k];
  paintGift(c, g);
  c.classList.add('on');
  cvs[1 - k]?.classList.remove('on');
  if (cap) cap.textContent = caption(g);
  notesOf(g);
  screen?.classList.add('drawn');
}
// A style or its fonts arrived after the board was drawn: the board on screen is drawn again (the same words, the real faces).
onBoards(() => { if (screen?.classList.contains('drawn') && !gone()) paintGift(cvs[front], HERO[i]); });

async function turn() {
  if (gone()) return;
  if (document.hidden) { timer = setTimeout(turn, HERO_MS); return; }
  const n = heroNext(i, reduce);
  await cardReady(HERO[n], HERO_MS);
  if (gone()) return;
  i = n; front = 1 - front;
  show(i, front);
  cardReady(HERO[heroNext(i, reduce)], 0); // the next one's style, a turn ahead
  timer = setTimeout(turn, HERO_MS + HERO_FADE_MS);
}

let started = false;
function start() {
  if (started || !screen || cvs.length !== 2 || gone()) return;
  started = true;
  cardReady(HERO[0], HERO_WAIT_MS).then(() => {
    if (gone()) { started = false; return; }
    show(0, 0);
    if (reduce) return;
    cardReady(HERO[1], 0);
    timer = setTimeout(turn, HERO_MS);
  });
}
start();
// A deep link's calm screen gave way to the card (main.js: not a board after all; ui.js: the 2D way forward): the board starts then.
try { new MutationObserver(() => start()).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); } catch { /* the board stays the dark panel */ }
// The plaza took the screen: nothing turns behind it.
boot?.addEventListener('transitionend', () => { if (gone()) clearTimeout(timer); });
