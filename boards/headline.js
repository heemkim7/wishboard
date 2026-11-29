// 큰 줄 (2026-11-29, the owner picked B of out/hierarchy-2026-11-29/): what a gift board says big, for every card style. The big line is
// the name called with the day's words ("지민아, 생일 축하해!"); the sender's line (msg) is the second line under it, minus the day's words
// when it starts with them; From stays small. boards/index.js builds these for each style module (the modules import nothing) and hands
// them the line breaker below with the board. No DOM, no I/O.
//
// Calling a name: a Hangul name of one or two syllables, or of three that does not start with a common surname, is called with 아 after a
// final consonant and 야 after none (지민아, 하늘아, 수야). Anything else is called with a comma only: a surname and a name (김지민,), four
// syllables or more, a space, Latin or digits, a title or a family word (엄마, 선배, 당신, …). A name ending in 님 is spoken to politely
// ("김선생님, 생일 축하드려요!"). A board of one's own (occ 'me') reads "오늘은 {name}의 날!".

const arr = (s) => Array.from(String(s ?? ''));
const NAME_MAX = 12; // giftrules.js GIFT.toMax

// The day's words after the call: [casual, polite].
export const PHRASES = Object.freeze({
  bday: Object.freeze(['생일 축하해!', '생일 축하드려요!']),
  anniv: Object.freeze(['기념일 축하해!', '기념일 축하드려요!']),
  love: Object.freeze(['사랑해!', '사랑해요!']),
  pass: Object.freeze(['합격 축하해!', '합격 축하드려요!']),
  grad: Object.freeze(['새 출발 축하해!', '새 출발 축하드려요!']),
  cheer: Object.freeze(['언제나 응원해!', '언제나 응원해요!']),
  just: Object.freeze(['네 생각 났어!', '생각났어요!']),
  thanks: Object.freeze(['정말 고마워!', '정말 감사해요!']),
});
const ME = (name) => '오늘은 ' + name + '의 날!';
// The second line when the sender typed none (every style alike): words that do not say the big line's again (giftrules.js OCCASIONS hint
// "항상 고마워, 사랑해" under "민준아, 사랑해!" would). The maker's placeholders are best the same lines.
export const SOFT = Object.freeze({ bday: '태어나 줘서 고마워!', anniv: '함께라서 행복해', love: '네가 있어서 매일이 좋아', pass: '고생 많았어, 이제 푹 쉬어!',
  grad: '앞으로 꽃길만 걷자!', cheer: '넌 할 수 있어!', just: '오늘도 좋은 하루 보내', thanks: '덕분에 정말 행복했어', me: '오늘의 나를 응원해요' });
// Words a name is never called with 아/야 after (a title, a family word, a pronoun): a comma only.
const TITLE = /(엄마|아빠|어머니|아버지|어머님|아버님|할머니|할아버지|외할머니|외할아버지|언니|오빠|누나|형|동생|이모|고모|삼촌|이모부|고모부|숙모|선배|후배|쌤|선생|교수|여보|자기|당신|너|친구|친구들|가족|팀|부장|과장|차장|대리|사장|대표|팀장|실장|원장|감독|코치|작가)$/;
// The common family names a three-syllable name usually starts with (then it is a full name: 김지민,).
const SURNAME = '김이박최정강조윤장임한오서신권황안송류유전홍고문양손배백허남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용예봉경';

/** How the board calls a name: { call: '지민아,' | '김지민,' | '선생님,', polite }. */
export function callOf(name) {
  const n = String(name ?? '').trim(), a = arr(n);
  if (/님$/.test(n)) return { call: n + ',', polite: true };
  const hangul = /^[가-힣]+$/.test(n);
  if (!hangul || TITLE.test(n) || a.length >= 4 || (a.length === 3 && SURNAME.includes(a[0]))) return { call: n + ',', polite: false };
  const fin = (a[a.length - 1].charCodeAt(0) - 0xac00) % 28; // the final consonant (0: none)
  return { call: n + (fin ? '아' : '야') + ',', polite: false };
}
const nameOf = (to, me) => arr(String(to ?? '').trim()).slice(0, NAME_MAX).join('').trim() || (me ? '나' : '당신');

/** The big line of a board: { text, a, b } (the characters a .. b of text are the name and its call, drawn in the accent). */
export function headline(to, occ) {
  const me = occ === 'me', name = nameOf(to, me);
  if (me) return { text: ME(name), a: 4, b: 4 + arr(name).length };
  const { call, polite } = callOf(name), ph = (PHRASES[occ] || PHRASES.bday)[polite ? 1 : 0];
  return { text: call + ' ' + ph, a: 0, b: arr(call).length };
}

// ---- the second line: the sender's own words, without the day's words when it starts with them ------------------------------------
// Each day's words as the sender may type them at the start of the line ("생일 축하해!", "생일 축하해요~", "생일 진짜 축하해", "Happy
// birthday"), with an ending (해, 해요, 합니다, 드려요, …) and the marks after it.
const END = '(?:해요|해용|합니다|합니당|드려요|드립니다|드림|해라|해|함)?'; // the longer endings first: the first one that fits is taken
const CORE = Object.freeze({
  bday: `(?:생일\\s*(?:을\\s*)?(?:정말\\s*|진짜\\s*|너무\\s*|진심으로\\s*|많이\\s*)?축하${END}|생축|happy\\s*birthday)`,
  anniv: `(?:(?:우리\\s*)?(?:\\d+\\s*(?:일|주년)\\s*)?기념일\\s*(?:을\\s*)?(?:정말\\s*|진짜\\s*)?축하${END}|happy\\s*anniversary)`,
  love: `(?:(?:정말\\s*|진짜\\s*|많이\\s*|너무\\s*)?사랑${END}|사랑한다|love\\s*you)`,
  pass: `(?:합격\\s*(?:을\\s*)?(?:정말\\s*|진짜\\s*|진심으로\\s*)?축하${END})`,
  grad: `(?:(?:졸업|승진|새\\s*출발|입학|취업)\\s*(?:을\\s*)?(?:정말\\s*|진짜\\s*|진심으로\\s*)?축하${END})`,
  cheer: `(?:(?:언제나\\s*|항상\\s*|늘\\s*)?응원(?:해요|할게요|합니다|해|할게|한다)?)`,
  just: `(?:(?:네\\s*|너\\s*)?생각\\s*(?:이\\s*)?(?:났어요|났어|나서|난다))`,
  thanks: `(?:(?:정말\\s*|진짜\\s*|너무\\s*|늘\\s*|항상\\s*)?(?:고마워요|고마워|고맙습니다|고맙다|감사해요|감사합니다|감사해)|thank\\s*you|땡큐)`,
});
const MARKS = '[\\s!?.,~♥♡❤💕💖🎉🎂✨^]*';
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The line under the big one: { text, lone } (lone: nothing of the sender's own is left, the board has no second line). An empty msg
 *  gives text '' (boards/index.js puts SOFT there). */
export function secondLine(msg, occ, to) {
  const m = String(msg ?? '').replace(/\s+/g, ' ').trim();
  if (!m || !CORE[occ]) return { text: m, lone: false };
  const name = nameOf(to, false);
  const call = `(?:${escapeRe(name)}\\s*(?:아|야|님)?\\s*[,!~]?\\s*)?`; // "지민아, 생일 축하해!": the call goes with the day's words
  const re = new RegExp(`^${call}${CORE[occ]}${MARKS}`, 'iu');
  const hit = re.exec(m);
  if (!hit) return { text: m, lone: false };
  const rest = m.slice(hit[0].length).trim(), left = rest.replace(new RegExp(`^${call}`, 'u'), '').replace(/[\s!?.,~♥♡❤^]/gu, '');
  return left ? { text: rest, lone: false } : { text: '', lone: true }; // nothing but marks or the name again: no second line
}

/** The glyphs the big line can draw besides the name (for the font slices: boards/index.js COMMON, each style's FIXED_TEXT). */
export const HEAD_TEXT = Object.values(PHRASES).flat().join('') + Object.values(SOFT).join('') + '아야,님' + ME('') + '당신나';

// ---- the line breaker every style draws with ----------------------------------------------------------------------------------------
// A line is { t, i, j }: the characters i .. j of the text, no space at either end.
function segOf(a, i, j) { while (i < j && a[i] === ' ') i++; while (j > i && a[j - 1] === ' ') j--; return { t: a.slice(i, j).join(''), i, j }; }
/** The best way to break text into 1 .. maxLines lines by width (w100: a text's width at 100 px): at spaces when it can (after a comma
 *  first), else between characters (never inside a Latin word, never before a mark). -> [lines for 1, 2, ...] (null where none). */
export function candidates(text, w100, maxLines = 3) {
  const a = arr(text), n = a.length, memo = new Map();
  const W = (i, j) => { const k = i * 1000 + j; let v = memo.get(k); if (v === undefined) { v = w100(segOf(a, i, j).t); memo.set(k, v); } return v; };
  const pos = [], pen = new Map(); // where a line may break and what it costs
  for (let i = 1; i < n; i++) {
    if (a[i] === ' ') { pos.push(i); pen.set(i, a[i - 1] === ',' ? 0.72 : /[!?.~]/.test(a[i - 1]) ? 0.86 : 1); }
    else if (a[i - 1] !== ' ' && !(/[A-Za-z0-9]/.test(a[i - 1]) && /[A-Za-z0-9]/.test(a[i])) && !/[,.!?~…)]/.test(a[i])) { pos.push(i); pen.set(i, 1.35); }
  }
  const out = [[segOf(a, 0, n)]];
  for (let L = 2; L <= maxLines; L++) {
    let best = null, bw = Infinity;
    const tryCuts = (cuts) => {
      const bounds = [0, ...cuts, n]; let m = 0, k = 1;
      for (let q = 0; q < L; q++) m = Math.max(m, W(bounds[q], bounds[q + 1]));
      for (const c of cuts) k *= pen.get(c);
      if (m * k < bw) { bw = m * k; best = bounds; }
    };
    if (L === 2) for (const p of pos) tryCuts([p]);
    else if (L === 3) for (let x = 0; x < pos.length; x++) for (let y = x + 1; y < pos.length; y++) tryCuts([pos[x], pos[y]]);
    else for (let x = 0; x < pos.length; x++) for (let y = x + 1; y < pos.length; y++) for (let z = y + 1; z < pos.length; z++) tryCuts([pos[x], pos[y], pos[z]]);
    const lines = best ? best.slice(0, -1).map((s, q) => segOf(a, s, best[q + 1])) : null;
    out.push(lines && lines.every((l) => l.t) ? lines : null);
  }
  return out;
}
/** The biggest size text takes in maxW x maxH (lh: line height over size): { lines, size } between smin and smax. One line more is taken
 *  only when it makes the text 8% bigger or more; when even the best is under smin, the breaking that comes out biggest of all, set at
 *  smin. */
export function fitText(text, w100, maxW, maxH, lh, smax, smin, maxLines = 3) {
  let best = null, raw = null;
  candidates(text, w100, maxLines).forEach((lines, idx) => {
    if (!lines) return;
    const mw = Math.max(1, ...lines.map((l) => w100(l.t)));
    const s = Math.min(smax, (maxW * 100) / mw, maxH / (lines.length * lh)), score = s * (1 - 0.08 * idx);
    if (!best || score > best.score) best = { lines, size: s, score };
    const u = Math.min((maxW * 100) / mw, maxH / (lines.length * lh)); // the size it takes with no cap and no preference
    if (!raw || u > raw.s) raw = { lines, s: u };
  });
  return best.size >= smin ? { lines: best.lines, size: best.size } : { lines: raw.lines, size: smin };
}
/** A line in runs of plain and accent characters: [[text, accent?], ...] (accent: the characters a .. b of the whole text). */
export function runs(line, a, b) {
  const ch = arr(line.t), out = [];
  ch.forEach((c, q) => {
    const on = line.i + q >= a && line.i + q < b;
    if (out.length && out[out.length - 1][1] === on) out[out.length - 1][0] += c; else out.push([c, on]);
  });
  return out;
}
/** What boards/index.js hands every style module with a board (opts.lay). */
export const LAY = Object.freeze({ fitText, runs, candidates });
