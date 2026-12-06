// The landing and the 3D plaza on demand (2026-11-29): a plain first visit of `/` loads no three.js and makes no WebGL context; the plaza
// comes by import() on 3D 광장 들어가기, or at once when the address or the last visit needs it; a board, wish or gift board in the address
// goes straight in with no card and no tap; phones and in-app browsers run the light path; the 2D way forward when the plaza cannot open.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import { plazaAtOnce, plazaAuto, PLAZA_KEEP_MS, HERO, heroNext, HERO_MS, HERO_WAIT_MS, FIRST_FRAME_MS, ENABLE_COMING_SOON } from '../landingrules.js';
import { plazaTier, dprCap, phoneLike, PHONE_DPR, DPR_CAP } from '../ts3d/quality.js';
import { CARD_STYLES, OCCASIONS, STYLE_DEFAULT } from '../giftrules.js';
import { isInAppWebView } from '../plaza-account.js';
import { loadBudget, BUDGET } from '../tools/load-budget.mjs';

const ROOT = new URL('../', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, ROOT), 'utf8').replace(/\r\n/g, '\n');
const isSlot = (s) => /^(MAIN_TOP|MAIN_LOW|STREET_\d+|SUB_\d+)$/.test(s);
const NOW = Date.UTC(2026, 10, 29, 3);

describe('plazaAtOnce: when the 3D plaza loads with the page', () => {
  const at = (search, more = {}) => plazaAtOnce({ search, now: NOW, isSlot, ...more });
  it('a plain first visit, a gift maker, a visitor who never entered: the light landing', () => {
    for (const s of ['', '?', '?utm_source=kakao', '?q=low', '?maint=skip', '?login=1&back=%2Fg%2Fabcd1234', '?focus=NOPE_1', '?wish=short', '?gb=TOOLONG123'])
      assert.equal(at(s), '', s);
  });
  it('a board, a wish or a gift board in the address: in at once (deep)', () => {
    assert.equal(at('?focus=STREET_5'), 'focus');
    assert.equal(at('?focus=STREET_5&gift=1&ref=ab12cd34'), 'focus');
    assert.equal(at('?wish=a1b2c3d4e5'), 'wish');
    assert.equal(at('?gb=ab12cd34'), 'gb');
    assert.equal(at('?gb=ab12cd34&cer=1'), 'gb');
    assert.equal(plazaAuto('?focus=MAIN_TOP', isSlot), 'focus');
    assert.equal(plazaAuto('?team=ab12cd34', isSlot), '', 'a team link loads the plaza but shows the card');
  });
  it('the account paths that finish inside the plaza, invites, team links, a theme preview, ?plaza=1', () => {
    assert.equal(at('?code=0b6c5a2e-7f1d'), 'oauth');
    assert.equal(at('?error=access_denied'), 'oauth');
    assert.equal(at('', { hash: '#error=server_error&error_code=500' }), 'oauth');
    assert.equal(at('?handover=t1.abc'), 'handover');
    assert.equal(at('?autologin=google'), 'handover');
    assert.equal(at('?mail=1&code=x'), 'oauth');
    assert.equal(at('?mail=1'), 'mail');
    assert.equal(at('?inv=AB12CD'), 'invite');
    assert.equal(at('?team=ab12cd34'), 'team');
    assert.equal(at('?tribe=ab12cd34'), 'team');
    assert.equal(at('?season=xmas'), 'season');
    assert.equal(at('?plaza=1'), 'ask');
  });
  it('a visitor who entered the plaza within 30 days gets it loading behind the landing; older, or a clock gone back, does not', () => {
    assert.equal(at('', { seen: NOW - 1000 }), 'back');
    assert.equal(at('', { seen: NOW - PLAZA_KEEP_MS + 1000 }), 'back');
    assert.equal(at('', { seen: NOW - PLAZA_KEEP_MS - 1 }), '');
    assert.equal(at('', { seen: NOW + 60000 }), '');
    assert.equal(at('', { seen: 0 }), '');
    assert.equal(at('', { seen: 'junk' }), '');
  });
  it('index.html\'s first-paint check (html.deeplink) agrees with plazaAuto on the address shapes', () => {
    const html = read('index.html');
    const src = /try \{\n  const q = new URLSearchParams\(location\.search\);\n  if \([\s\S]*?\n\} catch \{ \/\* the landing card shows \*\/ \}/.exec(html)?.[0];
    assert.ok(src, 'the check is in <head>');
    for (const s of ['?focus=STREET_5', '?focus=MAIN_TOP', '?wish=a1b2c3d4e5', '?gb=ab12cd34', '', '?wish=short', '?gb=ab12', '?focus=', '?team=ab12cd34', '?focus=lower_case']) {
      const cls = new Set();
      runInNewContext(src, { location: { search: s }, URLSearchParams, document: { documentElement: { classList: { add: (c) => cls.add(c) } } } });
      assert.equal(cls.has('deeplink'), !!plazaAuto(s, isSlot) || s === '?focus=STREET_5', s); // a slot-shaped focus is taken; main.js drops it if no slot
    }
    assert.match(read('main.js'), /document\.documentElement\.classList\.toggle\('deeplink', !!PLAZA_AUTO\);/);
  });
});

describe('main.js: no 3D until asked', () => {
  const main = read('main.js');
  it('imports neither timesSquare3d.js nor three statically; the plaza comes by import() in loadPlaza only', () => {
    const statics = [...main.matchAll(/^import [^;]*? from '([^']+)';/gm)].map((m) => m[1]);
    assert.equal(statics.some((s) => /timesSquare3d|^three|ts3d\/avatars\.js/.test(s)), false, statics.join(' '));
    assert.equal((main.match(/import\('\.\/timesSquare3d\.js\?v=\d+'\)/g) || []).length, 1);
    assert.ok(main.indexOf("import('./timesSquare3d.js") > main.indexOf('function loadPlaza(why) {'));
    assert.match(main, /if \(PLAZA_WHY\) loadPlaza\(PLAZA_WHY\);/);
    assert.match(main, /plaza: \(why\) => loadPlaza\(why\),/);
    assert.match(main, /loadPlaza\('push'\);/);
  });
  it('the landing\'s static module graph never reaches three.js, the plaza or a model', () => {
    const html = read('index.html');
    const mods = [...html.matchAll(/<script\b[^>]*type="module"[^>]*src="\.\/([^"?]+)/g)].map((m) => m[1]);
    const seen = new Set(), todo = [...mods], bad = [];
    while (todo.length) {
      const f = todo.shift(); if (seen.has(f)) continue; seen.add(f);
      const src = fs.readFileSync(new URL(f, ROOT), 'utf8');
      for (const m of src.matchAll(/^\s*(?:import|export)\s[^;]*?from\s*'([^']+)'/gm)) {
        const s = m[1];
        if (s === 'three' || s.startsWith('three/')) { bad.push(f + ' -> ' + s); continue; }
        if (!s.startsWith('.')) continue;
        todo.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), s.replace(/\?.*$/, ''))));
      }
    }
    assert.deepEqual(bad, []);
    for (const f of ['timesSquare3d.js', 'ts3d/avatars.js', 'ts3d/world.js', 'ts3d/screens.js']) assert.equal(seen.has(f), false, f);
    assert.ok(seen.has('landing.js') && seen.has('main.js') && seen.has('ui.js') && seen.has('ts3d/avatarinfo.js'));
  });
  it('a first visit downloads at most BUDGET.landing; entering the plaza stays in the old boot budget', () => {
    for (const quality of ['low', 'high']) {
      const r = loadBudget({ quality });
      assert.ok(r.totals.landing.wire <= BUDGET.landing, `landing ${r.totals.landing.wire}`);
      assert.ok(r.totals.boot.wire <= BUDGET.boot, `boot ${r.totals.boot.wire}`);
      const land = r.rows.filter((x) => x.land).map((x) => x.file);
      assert.equal(land.some((f) => /three|timesSquare3d|\.glb$|manhattan|times-square\//.test(f)), false, land.join(' '));
      assert.ok(land.includes('landing.js') && land.includes('boards/friends.js'));
    }
  });
  it('hands the world what came before it, decides the tier and the pixel ratio before it, and watches for its first frame', () => {
    const make = main.slice(main.indexOf('function makeWorld(T) {'), main.indexOf('const createWorld = (T) =>'));
    assert.match(make, /try \{ world = createWorld\(T\); \} catch \(err\) \{/);
    assert.match(make, /bootFail\('webgl'\);/);
    assert.match(make, /syncWorld\(\);\n  plazaWatch = setTimeout\(\(\) => \{ if \(!plazaFrame\) bootFail\('slow'\); \}, PHONE \? FIRST_FRAME_MS : FIRST_FRAME_DESK_MS\);\n  ui\.boot\.made\(\);\n  if \(PLAZA_AUTO\) ui\.boot\.auto\(\);/);
    assert.match(make, /giftUi = mountGift\(\{ world, ui, whenBuilt,/);
    const opts = main.slice(main.indexOf('const createWorld = (T) =>'), main.indexOf('  onProgress: (p) => ui.boot.progress(p),'));
    assert.match(opts, /quality: TIER,\n  phone: PHONE,\n  onFirstFrame: \(\) => plazaDrawn\(\),/);
    assert.match(main, /const PHONE = phoneLike\(DEVICE\) \|\| isInAppWebView\(DEVICE\.ua\);/);
    assert.match(main, /const TIER = plazaTier\(\{ \.\.\.DEVICE, saved: gfx\.quality, phone: PHONE \}\);\ndocument\.documentElement\.classList\.toggle\('lowfx', TIER === 'low'\);/);
    const sync = main.slice(main.indexOf('function syncWorld() {'), main.indexOf('function makeWorld(T) {'));
    for (const k of ['updateWorld', 'setAds', 'setPrime', 'setTower', 'paintWish()', 'markMine()', 'paintCrown()']) assert.ok(sync.includes(k), k);
    assert.match(main, /function hasWebGL\(\) \{/);
    assert.match(main, /if \(!hasWebGL\(\)\) \{ bootFail\('webgl'\);/);
    assert.match(main, /function bootFail\(kind\) \{ ui\.boot\.fail\(kind, failInfo\(\)\); readGb\(\); \}/);
  });
  it('touches the world before entering only through world?. (it is null on the landing)', () => {
    const before = ['function applyPlaza(remote) {', 'function relight(', 'function markMine(', 'function towerMerge('];
    for (const head of before) {
      const at = main.indexOf(head); assert.ok(at > 0, head);
      const body = main.slice(at, main.indexOf('\n}\n', at));
      assert.equal(/[^?.\w]world\.(?!js)[a-zA-Z]/.test(body.replace(/\/\/[^\n]*/g, '').replace(/if \(!world\?\.setMyBeacon\) return;[\s\S]*/, '')), false, head);
    }
    assert.match(main, /async function enter\(\{ nick, color, species \}\) \{\n  if \(entered \|\| !world\) return;/);
    assert.match(main, /keep\(PLAZA_SEEN_KEY, String\(Date\.now\(\)\)\);/);
  });
  it('the landing\'s live lines: what people did, no count of free places', () => {
    const paint = main.slice(main.indexOf('function paintBootLive('), main.indexOf('const bootSent = Date.now();'));
    assert.match(paint, /오늘 다녀간 사람/);
    assert.equal(/빈 자리/.test(paint), false);
    assert.match(paint, /box\.hidden = king\.hidden && stat\.hidden && !wishLine\.text && !season\?\.boot;/);
  });
});

describe('ui.js: the boot card asks for the plaza, enters a deep link by itself, and shows the 2D way forward', () => {
  const ui = read('ui.js');
  it('3D 광장 들어가기 asks main.js (no navigation); the bar and one line show only then', () => {
    assert.match(ui, /document\.getElementById\('boot3d'\)\?\.addEventListener\('click', \(e\) => \{ e\.preventDefault\(\); hooks\.plaza\?\.\('tap'\); \}\);/);
    const want = ui.slice(ui.indexOf('function bootWant() {'), ui.indexOf('function bootMade() {'));
    assert.match(want, /link\.classList\.add\('loading'\)/); assert.match(want, /광장 로딩 중…/); assert.doesNotMatch(want, /link\.hidden = true/); // 2026-11-30: the link stays in its place
    // 2026-12-05 (the owner): no "3D 광장을 여는 중…" line under the buttons; the bar runs inside the 3D button, and the card keeps the place
    // it first showed at (bootPin), so nothing that comes later moves the buttons.
    assert.doesNotMatch(ui, /3D 광장을 여는 중|bootMsg/);
    assert.match(want, /if \(link && bootBar\?\.parentElement\) link\.append\(bootBar\.parentElement\);/);
    assert.match(ui, /if \(bootEl\) \{ requestAnimationFrame\(bootPin\); addEventListener\('resize', \(\) => requestAnimationFrame\(bootPin\)\); \}/);
    // the enter button's fallback timer starts when the world is made, not at page load
    const made = ui.slice(ui.indexOf('function bootMade() {'), ui.indexOf('function bootAutoEnter() {'));
    assert.match(made, /setTimeout\(\(\) => bootReady\(true\), BOOT_FALLBACK_MS\);/);
    assert.equal((ui.match(/setTimeout\(\(\) => bootReady\(true\), BOOT_FALLBACK_MS\);/g) || []).length, 1);
  });
  it('a deep link enters with the saved (or the new guest\'s) name; no fullscreen, sound on the first tap; a maintenance notice shows the card', () => {
    const auto = ui.slice(ui.indexOf('function bootAutoEnter() {'), ui.indexOf('let failEl = null'));
    assert.match(auto, /if \(maintOn\) \{ document\.documentElement\.classList\.remove\('deeplink'\); bootReady\(true\); return; \}/);
    assert.match(auto, /bootAuto = true;\n    plazaEnter\(chars\(hooks\.nick\(\), 16\)\.trim\(\) \|\| hooks\.nick\(\)\);/);
    const enter = ui.slice(ui.indexOf('function plazaEnter(name) {'), ui.indexOf('function lockUntilBuilt()'));
    assert.match(enter, /if \(!bootAuto\) askFullscreen\(\);/);
    assert.match(enter, /addEventListener\('pointerdown', wake, true\);/);
    assert.match(enter, /hooks\.enter\(\{ nick: botNick\(name\) \? '네온손님' : name, color, species \}\);\n    renderProfile\(\);\n    hooks\.arrive\?\.\(\);/);
    assert.match(ui, /note\(bootAuto \? '전광판으로 가는 중…' : '도시를 불러오는 중…'\);/);
  });
  it('the 2D way forward: /gift and /discover, the deep link\'s own board page, 다시 시도 after a failed download; slow goes when the frame comes', () => {
    const fail = ui.slice(ui.indexOf('function plazaFail(kind, info = {}) {'), ui.indexOf('function plazaUnfail(only) {'));
    // 2026-11-29 (growth plan module 3): a gift board's visit gets its page as the gold way (test/module3.test.mjs runs the box)
    for (const s of ["'/gift', '무료로 전광판 선물하기'", "'/discover', info.deep ? '둘러보기로 돌아가기' : '다른 사람들 전광판 둘러보기'", "'/g/' + info.gb, gbOpen ? '15초 축하 영상 바로 보기' : '선물 페이지에서 보기'","text: '다시 시도'", "text: '계속 기다리기'", '이 브라우저에서는 3D 광장을 열 수 없어요', '3D 광장을 불러오지 못했어요', '3D 광장이 열리는 데 오래 걸리고 있어요'])
      assert.ok(fail.includes(s), s);
    assert.match(fail, /document\.documentElement\.classList\.remove\('deeplink'\);/);
    assert.match(ui, /if \(failKind === 'webgl' \|\| failKind === 'load'\) return; \/\/ nothing to enter/);
    assert.match(read('main.js'), /function plazaDrawn\(\) \{ plazaFrame = true; clearTimeout\(plazaWatch\); ui\.boot\.unfail\?\.\('slow'\); \}/);
    assert.equal(FIRST_FRAME_MS, 4000);
  });
});

describe('landingrules.js: the hero', () => {
  it('three boards in real styles and days; the first is the default style; reduced motion stays on it', () => {
    assert.equal(HERO.length, 3);
    assert.equal(HERO[0].cs, STYLE_DEFAULT);
    for (const g of HERO) { assert.ok(CARD_STYLES[g.cs], g.cs); assert.ok(OCCASIONS[g.occ], g.occ); assert.ok([...g.to].length <= 12 && [...g.from].length <= 12 && [...g.msg].length <= 40); }
    assert.deepEqual([0, 1, 2].map((i) => heroNext(i)), [1, 2, 0]);
    assert.deepEqual([0, 1, 2].map((i) => heroNext(i, true)), [0, 0, 0]);
    assert.ok(HERO_MS >= 3000 && HERO_WAIT_MS <= 2000);
    assert.equal(ENABLE_COMING_SOON, false);
  });
  it('landing.js draws with giftart.js paintGift (no three.js), waits for the first style at most HERO_WAIT_MS, stops when the plaza takes over', () => {
    const l = read('landing.js');
    assert.match(l, /^import \{ paintGift, cardReady, onBoards \} from '\.\/giftart\.js\?v=\d+';$/m);
    assert.match(l, /cardReady\(HERO\[0\], HERO_WAIT_MS\)\.then\(/);
    assert.match(l, /if \(reduce\) return;/);
    assert.match(l, /const gone = \(\) => !boot \|\| !boot\.isConnected \|\| boot\.classList\.contains\('gone'\) \|\| document\.documentElement\.classList\.contains\('deeplink'\);/);
  });
});

describe('ts3d/quality.js: phones and in-app browsers on the light path', () => {
  it('every phone and in-app browser is low whatever was saved; ?q= still picks one for a test', () => {
    assert.equal(plazaTier({ phone: true, saved: 'high' }), 'low');
    assert.equal(plazaTier({ inApp: true, saved: 'medium' }), 'low');
    assert.equal(plazaTier({ phone: true, q: 'high' }), 'high');
    assert.equal(plazaTier({ saved: 'medium' }), 'medium');
    assert.equal(plazaTier({ mem: 4 }), 'medium');
    assert.equal(plazaTier({}), 'high');
  });
  it('a phone never draws over 1.5 device pixels per CSS pixel, whatever the tier', () => {
    for (const t of ['low', 'medium', 'high']) assert.ok(dprCap(t, true) <= PHONE_DPR, t);
    assert.equal(PHONE_DPR, 1.5);
    assert.equal(dprCap('high', false), DPR_CAP.high);
    assert.equal(phoneLike({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)' }), true);
    assert.equal(phoneLike({ coarse: true }), true);
    assert.equal(phoneLike({ minSide: 500 }), true);
    assert.equal(phoneLike({ minSide: 900, ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }), false);
  });
  it('the in-app browsers include Naver and X (Twitter) now', () => {
    assert.equal(isInAppWebView('Mozilla/5.0 (Linux; Android 14) Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.10.1)'), true);
    assert.equal(isInAppWebView('Mozilla/5.0 (iPhone) Mobile/15E148 Twitter for iPhone/10.70'), true);
    assert.equal(isInAppWebView('Mozilla/5.0 (Linux; Android 14) Chrome/131.0 Mobile Safari/537.36'), false);
  });
  it('timesSquare3d.js takes the cap from quality.js and tells its first frame', () => {
    const w = read('timesSquare3d.js');
    assert.match(w, /let dpr = Math\.min\(window\.devicePixelRatio \|\| 1, dprCap\(quality, phone\)\);/);
    assert.match(w, /const phone = opts\.phone \?\? phoneLike\(deviceFacts\(\)\);/);
    assert.match(w, /if \(!drawnOnce\) \{ drawnOnce = true; try \{ opts\.onFirstFrame\?\.\(\); \} catch/);
    assert.match(w, /canvas\.addEventListener\('webglcontextlost', \(e\) => \{/); // the context-loss handling is still there
  });
});
