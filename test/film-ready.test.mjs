// The 15 s films record the board in its card style (2026-11-29): a capture of the drawn film showed the plain LED board ("To. 민지" on red)
// because recording started before the style's module and fonts had come. giftfilm.js createFilm().ready() waits for them (FILM_READY_MS at
// most); giftpage.js saveVideo and the plaza's recording (gift.js) wait before they record. A fresh process: no style has come yet.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
function canvas(w = 1024, h = 576) {
  const words = [];
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return (s) => ({ width: String(s).length * 20, actualBoundingBoxAscent: 20 });
      if (k === 'fillText') return (s) => { words.push(String(s)); };
      if (/^create/.test(String(k))) return () => ({ addColorStop() {} });
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  return { width: w, height: h, words, getContext: () => ctx };
}
globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} roundRect() {} addPath() {} };
const made = [];
globalThis.document = { createElement: () => { const c = canvas(); made.push(c); return c; } }; // no document.fonts: the styles draw at once
const F = await import('../giftfilm.js?v=' + (read('index.html').match(/main\.js\?v=([^'"]+)/) || [])[1]);

describe('the film waits for the card style before it records', () => {
  it('within: true once the promise settles, false after ms', async () => {
    assert.equal(await F.within(new Promise(() => {}), 20), false);
    assert.equal(await F.within(Promise.resolve(1), 1000), true);
    assert.equal(await F.within(Promise.reject(new Error('x')), 1000), true, 'a failed style still lets the recording go');
    assert.ok(F.FILM_READY_MS > 0 && F.FILM_READY_MS <= 3000);
  });
  it('the board starts as the LED board and is the card style (big line B) once ready() resolves', async () => {
    made.length = 0;
    const film = F.createFilm(canvas(720, 1280), { id: 'abcd1234', to: '민지', from: '지수', occ: 'bday', msg: '', cs: 'ticket', n: 2 });
    const board = made[0]; assert.ok(board, 'the film keeps its board on a canvas of its own');
    const before = board.words.join('|');
    assert.match(before, /To\. ?민지|민지/); assert.equal(/생일 축하해!/.test(before), false, 'not the card yet');
    assert.equal(await film.ready(), true);
    const after = board.words.join('|');
    assert.match(after.slice(before.length), /민지야/); assert.match(after.slice(before.length), /생일 축하해!/);
    assert.match(after.slice(before.length), /태어나 줘서 고마워!/, 'an empty line is the day\'s soft line');
  });
  it('"영상 저장" and the plaza recording wait for it before they record', () => {
    const page = read('giftpage.js'), save = page.slice(page.indexOf('async function saveVideo'), page.indexOf('async function share('));
    const wait = save.indexOf('await st.film.ready()'), play = save.indexOf('st.film.play()'), rec = save.indexOf('recordCanvas(st.canvas');
    assert.ok(wait > 0 && wait < play && play < rec, 'ready, then play, then record');
    const plaza = read('gift.js');
    const asked = plaza.indexOf('const styled = within(cardReady(g), FILM_READY_MS)'), waited = plaza.indexOf('await styled;'), recd = plaza.indexOf('recordCanvas(comp, 15200');
    assert.ok(asked > 0 && asked < waited && waited < recd, 'asked at 준비 중, waited for before recording');
    assert.ok(plaza.indexOf("world.pinGift(g, 20000)") < waited, 'the board is pinned (painted, repainted on onBoards) while the style comes');
  });
});
