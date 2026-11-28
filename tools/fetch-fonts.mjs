// Self-hosts the card styles' fonts (boards/index.js FONT_SETS): asks Google Fonts' CSS2 API for each family and weight, keeps Google's
// unicode-range slices (the Korean numbered ones, latin and latin-ext; cyrillic, greek and vietnamese are left out: a board's words are
// Korean and English, and a missing glyph falls back to the system face), saves every slice as assets/fonts/<dir>/<file>.woff2, writes
// assets/fonts/<dir>/font.css with the same @font-face rules pointing at those files, and puts the family's licence (SIL OFL 1.1, from
// github.com/google/fonts) beside them as OFL.txt. A board asks the browser for its faces with the words it draws
// (document.fonts.load), so only the slices those words need are downloaded.
//   node tools/fetch-fonts.mjs [dir ...]  (needs the network; only the named families when given, e.g. black-han-sans)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets', 'fonts');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'; // a browser that takes woff2

// [dir, Google family, axis spec, ofl dir on github.com/google/fonts, 'latin': only its Latin slices (a face a style draws digits and
// Latin with only: ticket.js's Nanum Gothic Coding; a Korean letter there falls back to the next face in the stack)]
export const FAMILIES = [
  ['jua', 'Jua', '', 'jua'],
  ['gowun-dodum', 'Gowun Dodum', '', 'gowundodum'],
  ['gowun-batang', 'Gowun Batang', ':wght@400;700', 'gowunbatang'],
  ['nanum-pen-script', 'Nanum Pen Script', '', 'nanumpenscript'],
  ['noto-serif-kr', 'Noto Serif KR', ':wght@900', 'notoserifkr'],
  ['gothic-a1', 'Gothic A1', ':wght@500;700;800', 'gothica1'],
  ['playfair-display', 'Playfair Display', ':ital,wght@1,700;1,900', 'playfairdisplay'],
  ['black-han-sans', 'Black Han Sans', '', 'blackhansans'],
  ['ibm-plex-sans-kr', 'IBM Plex Sans KR', ':wght@500;700', 'ibmplexsanskr'],
  ['nanum-gothic-coding', 'Nanum Gothic Coding', ':wght@400;700', 'nanumgothiccoding', 'latin'],
  ['gaegu', 'Gaegu', ':wght@700', 'gaegu'],
  ['do-hyeon', 'Do Hyeon', '', 'dohyeon'],
];
const DROP = /^(cyrillic|cyrillic-ext|greek|greek-ext|vietnamese|math|symbols)$/;

async function get(url, as = 'text') {
  const r = await fetch(url, { headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error(url + ' ' + r.status);
  return as === 'bytes' ? Buffer.from(await r.arrayBuffer()) : r.text();
}

async function one([dir, family, axes, ofl, part]) {
  const css = await get('https://fonts.googleapis.com/css2?family=' + family.replace(/ /g, '+') + axes + '&display=swap');
  // Each rule, with the comment before it when Google gives one (latin, latin-ext, ...); the Korean slices have none: their number in the URL.
  const blocks = [...css.matchAll(/(?:\/\*\s*([^*]+?)\s*\*\/\s*)?(@font-face\s*\{[^}]*\})/g)].map(([, label, rule]) => [, label || 'ko' + ((/\.(\d+)\.woff2\)/.exec(rule) || [])[1] || ''), rule]);
  const to = path.join(OUT, dir);
  fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(to, { recursive: true });
  const out = [`/* ${family}: Google Fonts' slices, self-hosted (tools/fetch-fonts.mjs). SIL Open Font License 1.1: OFL.txt. */`];
  let n = 0, bytes = 0;
  for (const [, label, rule] of blocks) {
    if (DROP.test(label) || (part === 'latin' && /^ko/.test(label))) continue;
    const weight = (/font-weight:\s*(\d+)/.exec(rule) || [])[1] || '400', style = (/font-style:\s*(\w+)/.exec(rule) || [])[1] || 'normal';
    const src = (/url\((https:[^)]+\.woff2)\)/.exec(rule) || [])[1];
    if (!src) continue;
    const name = `${weight}${style === 'italic' ? 'i' : ''}-${label.replace(/[^0-9a-z-]/gi, '')}.woff2`;
    const buf = await get(src, 'bytes');
    fs.writeFileSync(path.join(to, name), buf); n++; bytes += buf.length;
    out.push(`/* ${label} */\n` + rule.replace(/url\(https:[^)]+\)/, `url(${name})`).replace(/font-display:\s*\w+;/, 'font-display: block;'));
  }
  fs.writeFileSync(path.join(to, 'font.css'), out.join('\n') + '\n');
  fs.writeFileSync(path.join(to, 'OFL.txt'), await get(`https://raw.githubusercontent.com/google/fonts/main/ofl/${ofl}/OFL.txt`));
  return { dir, n, bytes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let files = 0, total = 0;
  const only = process.argv.slice(2);
  for (const f of FAMILIES.filter((x) => !only.length || only.includes(x[0]))) { const r = await one(f); files += r.n; total += r.bytes; console.log(`${r.dir}: ${r.n} slices, ${r.bytes} bytes`); }
  console.log(`all: ${files} slices, ${total} bytes`);
}
