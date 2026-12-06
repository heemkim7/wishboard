// The plate's green screen shows the board the maker designed (giftart.js paintGift: their card style).
// A phone screen keeps a dark margin and rounded corners around that board. It fades in over the plate's flash.
import { paintGift, themeOf } from './giftart.js?v=202612061105';
import { realTheme } from './realrules.js?v=202612061105';

const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
function rrect(g, x, y, w, h, r) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + k, y); g.arcTo(x + w, y, x + w, y + h, k); g.arcTo(x + w, y + h, x, y + h, k); g.arcTo(x, y + h, x, y, k); g.arcTo(x, y, x + w, y, k); g.closePath();
}

export function createRealCard(gift, { w, h, phone = false, flash = 1.5 } = {}) {
  const canvas = canvasOf(w, h), out = canvas.getContext('2d');
  const ins = phone ? Math.round(0.045 * w) : 0, W = w - 2 * ins, H = h - 2 * ins;
  const src = canvasOf(W, H);
  paintGift(src, gift);
  const theme = realTheme(themeOf(gift));
  function draw(t) {
    const fade = Math.min(1, t / Math.max(0.25, Math.min(flash, 0.45)));
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.clearRect(0, 0, canvas.width, canvas.height);
    if (phone) { out.fillStyle = '#0a0a0a'; out.fillRect(0, 0, canvas.width, canvas.height); out.save(); rrect(out, ins, ins, W, H, 0.07 * w); out.clip(); }
    out.globalAlpha = fade; out.drawImage(src, phone ? ins : 0, phone ? ins : 0, W, H); out.globalAlpha = 1;
    if (phone) out.restore();
  }
  return { canvas, draw, theme };
}
