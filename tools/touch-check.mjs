// A phone's tap, for real: opens the plaza in a local headless Chrome as a 375 x 812 touch phone (DPR 3, touch events, a
// phone user agent), enters as a guest and taps with CDP Input.dispatchTouchEvent (touchStart / touchEnd), so the browser
// makes the pointer, compatibility mouse and click events a phone makes. It checks that a sheet opened by a tap stays open
// (2026-11-28: the round 걸기 button opened the board sheet on pointerdown and the click after touchend closed it at once;
// overlay.js createTapGuard). Then moving and looking (2026-11-28): a drag in the upper left turns the view (it used to
// walk), a drag in the stick's corner walks, a second finger turns the view while the thumb walks, a tap on the street
// walks there (and leaves the view where it is), and a tap on a board still opens the board, not a walk. The landing (2026-11-29) loads no
// 3D: it checks that, taps 3D 광장 들어가기 first, and at the end opens /discover and taps 3D에서 보기 (straight into the plaza on that board,
// no landing card; SHOT=<file.png> saves that screen).
//   node tools/touch-check.mjs [http://127.0.0.1:8791/] [375x812]      exit 0 = every check held, 1 = one failed
// Point it at a local `wrangler dev` (it opens sheets only, never presses 걸기 / 무료로 걸기; entering makes one guest).
// Set CHROME to the browser's path if it is not found.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = process.argv[2] || 'http://127.0.0.1:8791/';
const [W, H] = (process.argv[3] || '375x812').split('x').map(Number);
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

function findBrowser() {
  const pf = process.env.PROGRAMFILES || 'C:\\Program Files', pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
  return [process.env.CHROME, path.join(pf, 'Google/Chrome/Application/chrome.exe'), path.join(pf86, 'Google/Chrome/Application/chrome.exe'),
    path.join(pf86, 'Microsoft/Edge/Application/msedge.exe'), '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']
    .find((p) => p && fs.existsSync(p)) || null;
}
function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl); let seq = 0; const waiting = new Map();
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { const { ok, no } = waiting.get(d.id); waiting.delete(d.id); d.error ? no(new Error(d.error.message)) : ok(d.result); } });
  return new Promise((ready, fail) => {
    ws.addEventListener('error', () => fail(new Error('DevTools socket failed')));
    ws.addEventListener('open', () => ready({ send: (method, params = {}, sessionId) => new Promise((ok, no) => { const id = ++seq; waiting.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); }), close: () => ws.close() }));
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const exe = findBrowser();
  if (!exe) throw new Error('No Chrome or Edge found. Set CHROME to the browser path.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'kts-touch-'));
  const child = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let failed = 0;
  try {
    const wsUrl = await new Promise((ok, no) => {
      let buf = ''; const t = setTimeout(() => no(new Error('The browser did not open a DevTools port in 20 s')), 20000);
      child.stderr.on('data', (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } });
    });
    const c = await cdp(wsUrl);
    const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await c.send('Target.attachToTarget', { targetId, flatten: true });
    const send = (m, p) => c.send(m, p, s);
    const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); return r.result?.value; };
    const until = async (expr, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr).catch(() => false)) return true; await wait(250); } return false; };
    // The lift is sent 60 ms after the press without waiting for the page to answer the press: headless Chrome draws the
    // city in software (a frame can take a second), and a CDP call returns only once the page has taken it, so waiting
    // made every tap a one-second press (too long to count as a tap that walks or picks).
    const tap = async (x, y) => {
      const down = send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, radiusX: 4, radiusY: 4, force: 1, id: 1 }] });
      await wait(60);
      const up = send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await Promise.all([down, up]);
    };
    const tapSel = async (sel) => {
      const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return b.width ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null; })()`);
      if (!r) return false;
      await tap(r.x, r.y);
      return true;
    };
    const sheets = () => ev(`[...document.querySelectorAll('.modal h2')].map((e) => e.textContent.trim())`);
    const closeAll = () => ev(`(() => { for (let i = 0; i < 6; i++) { const x = [...document.querySelectorAll('.modal .x')].pop(); if (!x) break; x.click(); } })()`);
    const say = (ok, name, why) => { if (!ok) failed += 1; console.log(`${ok ? 'ok   ' : 'FAIL '} ${name}: ${why}`); };
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 3, mobile: true, screenOrientation: W > H ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } });
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Emulation.setUserAgentOverride', { userAgent: UA, platform: 'Linux armv8l' });
    await send('Page.navigate', { url: BASE });
    // The landing (2026-11-29) loads no 3D: a first visit taps 3D 광장 들어가기 first (a quiet link under the gift buttons), then the button
    // that comes once the plaza is made. A browser that entered before gets the plaza loading at once and no link.
    if (await until(`!!document.querySelector('#boot3d') && !document.querySelector('#boot3d').hidden`, 8000)) {
      const before = await ev(`({ world: !!window.G?.world, three: performance.getEntriesByType('resource').some((e) => /three\\.module|timesSquare3d/.test(e.name)) })`);
      say(!before.world && !before.three, 'the landing loads no 3D', before.world || before.three ? 'the plaza was there before the tap' : 'no three.js, no world');
      await tapSel('#boot3d');
    }
    if (!await until(`!!document.querySelector('#bootEnter .enter-go')`, 90000)) throw new Error('The boot card never offered the plaza');
    for (let i = 0; i < 5 && !await until(`document.getElementById('boot')?.classList.contains('gone') ?? true`, 500); i++) {
      await wait(1200);
      await tapSel('#bootEnter .enter-go');
      await until(`document.getElementById('boot')?.classList.contains('gone') ?? true`, 5000);
    }
    await wait(6000);
    await closeAll();
    const check = async (name, sel) => {
      await closeAll(); await wait(400);
      if (!await until(`!!document.querySelector(${JSON.stringify(sel)}) && !document.querySelector(${JSON.stringify(sel)}).closest('[hidden]')`, 30000)) {
        const why = await ev(`JSON.stringify({ sheets: [...document.querySelectorAll('.modal h2')].map((e) => e.textContent), boot: !!document.getElementById('boot'), prompt: document.querySelector('#ui .prompt')?.className || '' })`);
        console.log(`skip  ${name}: ${sel} is not on screen ${why}`); return;
      }
      await tapSel(sel);
      await wait(1200); // the compatibility click comes right after touchend; a ghost would have closed the sheet by now
      const open = await sheets();
      const ok = open.length > 0;
      if (!ok) failed += 1;
      console.log(`${ok ? 'ok   ' : 'FAIL '} ${name}: ${ok ? 'open after 1.2 s · ' + open.join(' / ') : 'no sheet open 1.2 s after the tap'}`);
    };
    await check('round touch button 걸기 (opens on pointerdown)', '#ui .act.big');
    await check('HUD 전광판 걸기 (opens on click)', '#ui .tool-board');
    await check('오늘의 소원', '#ui .tool-wish');

    // ---- moving and looking ------------------------------------------------------------------------------------------
    await closeAll(); await wait(800);
    const state = () => ev(`(() => { const w = G.world, c = w.camera, d = c.getWorldDirection(new c.position.constructor()); return { yaw: Math.atan2(d.x, d.z), x: c.position.x, z: c.position.z, auto: w.autoWalking(), live: !!document.querySelector('#ui > .joy.live') }; })()`);
    const turn = (a, b) => Math.abs(Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)));
    const moved = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
    const fingers = (type, pts) => send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
    const zoneH = await ev(`document.querySelector('#ui > .joyzone')?.getBoundingClientRect().height || 0`);
    {
      // a one-finger drag in the upper left (above the stick's corner): the view turns, nobody walks
      const a = await state(), y = Math.max(H - zoneH - 40, H * 0.3), x0 = Math.min(60, W * 0.15);
      await fingers('touchStart', [[x0, y, 1]]);
      for (let i = 1; i <= 12; i++) { await fingers('touchMove', [[x0 + i * 14, y, 1]]); await wait(25); }
      const mid = await state();
      await fingers('touchEnd', []); await wait(400);
      const b = await state();
      say(turn(a, b) > 0.15 && !mid.live && !b.auto, 'drag in the upper left turns the view', `turned ${turn(a, b).toFixed(2)} rad, stick ${mid.live ? 'took it' : 'idle'}`);
    }
    {
      // a drag in the stick's corner walks (the stick shows where the thumb is)
      const a = await state(), x = 60, y = H - 90;
      await fingers('touchStart', [[x, y, 1]]);
      for (let i = 1; i <= 6; i++) { await fingers('touchMove', [[x, y - i * 12, 1]]); await wait(30); }
      for (let i = 0; i < 20; i++) { await fingers('touchMove', [[x + (i % 2), y - 72, 1]]); await wait(60); }
      const mid = await state();
      await fingers('touchEnd', []); await wait(300);
      say(mid.live && moved(a, mid) > 1, 'drag in the stick\'s corner walks', `moved ${moved(a, mid).toFixed(1)} m, stick ${mid.live ? 'live' : 'idle'}`);
    }
    {
      // the thumb on the stick and a second finger dragging on the right: walk and turn together
      const a = await state(), x = 60, y = H - 90, x2 = W * 0.72, y2 = H * 0.45;
      await fingers('touchStart', [[x, y, 1]]);
      for (let i = 1; i <= 6; i++) { await fingers('touchMove', [[x, y - i * 12, 1]]); await wait(30); }
      await fingers('touchStart', [[x, y - 72, 1], [x2, y2, 2]]);
      for (let i = 1; i <= 14; i++) { await fingers('touchMove', [[x + (i % 2), y - 72, 1], [x2 - i * 10, y2, 2]]); await wait(40); }
      const mid = await state();
      await fingers('touchEnd', []); await wait(300);
      say(mid.live && turn(a, mid) > 0.15 && moved(a, mid) > 0.5, 'stick + a second finger: walks and turns', `turned ${turn(a, mid).toFixed(2)} rad, moved ${moved(a, mid).toFixed(1)} m`);
    }
    await wait(2500); // the orbit's damping settles
    {
      // a tap on the street ahead walks there and leaves the view where it is
      const a = await state();
      await tap(W * 0.45, H * 0.56);
      await wait(250);
      const go = await state();
      await wait(2500);
      const b = await state();
      say(go.auto && moved(a, b) > 0.5 && turn(a, b) < 0.35, 'tap on the street walks there', `walking ${go.auto}, moved ${moved(a, b).toFixed(1)} m, view turned ${turn(a, b).toFixed(2)} rad`);
      await fingers('touchStart', [[60, H - 90, 1]]); await fingers('touchMove', [[60, H - 120, 1]]); await wait(100); await fingers('touchEnd', []); // the stick ends a walk
      await wait(300);
      say(!(await state()).auto, 'the stick ends a tap walk', 'stopped');
    }
    {
      // a tap on a board: find one under the screen (the mouse hover says pointer over a pick), tap it, a sheet or the far card opens, no walk
      const spot = await ev(`(async () => { const cv = G.world.canvas; for (let y = ${Math.round(H * 0.12)}; y < ${Math.round(H * 0.6)}; y += 24) for (let x = 20; x < ${W - 20}; x += 24) { if (document.elementFromPoint(x, y) !== cv) continue; cv.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse', bubbles: true })); await new Promise((r) => setTimeout(r, 95)); if (cv.style.cursor === 'pointer') { cv.style.cursor = 'grab'; return { x, y }; } } return null; })()`);
      if (!spot) console.log('skip  tap on a board: no board under the view');
      else {
        await tap(spot.x, spot.y);
        await wait(1200);
        const open = await sheets(), far = await ev(`!!document.querySelector('.toasts > .farcard')`), b = await state();
        say((open.length > 0 || far) && !b.auto, 'tap on a board opens it, not a walk', `at ${spot.x},${spot.y}: ${open.length ? open.join(' / ') : far ? 'far card' : 'nothing opened'}`);
        await closeAll();
      }
    }
    // ---- /discover → 3D에서 보기 (2026-11-29): straight into the plaza on that board, no landing card and no tap -------------------
    {
      await send('Page.navigate', { url: new URL('/discover', BASE).href });
      const href = await until(`[...document.querySelectorAll('a')].some((a) => a.textContent.trim() === '3D에서 보기' && /[?&](focus|gb|wish)=/.test(a.getAttribute('href') || ''))`, 20000)
        ? await ev(`[...document.querySelectorAll('a')].find((a) => a.textContent.trim() === '3D에서 보기' && /[?&](focus|gb|wish)=/.test(a.getAttribute('href') || '')).getAttribute('href')`) : '';
      if (!href) console.log('skip  discover → 3D에서 보기: no board on /discover');
      else {
        await ev(`document.querySelector('a[href="${href}"]').scrollIntoView({ block: 'center' })`); await wait(600); // below the fold on a phone on its side
        await tapSel(`a[href="${href}"]`);
        let card = false;
        const t0 = Date.now();
        while (Date.now() - t0 < 60000) {
          const s = await ev(`(() => { const b = document.getElementById('boot'), w = b?.querySelector('.wrap'); return { path: location.pathname, card: !!w && getComputedStyle(w).display !== 'none' && !b.classList.contains('gone'), gone: !!window.G?.world && (!b || b.classList.contains('gone')), focus: !!document.querySelector('.stay-focus:not([hidden])') || !!document.querySelector('.modal h2') }; })()`).catch(() => null);
          if (s?.path === '/' && s.card) card = true;
          if (s?.path === '/' && s.gone && s.focus) break;
          await wait(400);
        }
        const end = await ev(`({ path: location.pathname, gone: !!window.G?.world && (!document.getElementById('boot') || document.getElementById('boot').classList.contains('gone')), focus: !!document.querySelector('.stay-focus:not([hidden])'), sheet: [...document.querySelectorAll('.modal h2')].map((e) => e.textContent.trim()).join(' / ') })`);
        say(!card && end.path === '/' && end.gone && (end.focus || !!end.sheet), 'discover → 3D에서 보기 lands on it', `${href}: ${card ? 'the landing card showed' : 'no landing card'}, ${end.path !== '/' ? 'never left ' + end.path : end.gone ? 'in the plaza' : 'still at the door'}, ${end.focus ? 'camera on the board' : end.sheet ? 'sheet ' + end.sheet : 'no focus'} after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
        if (process.env.SHOT) { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(process.env.SHOT, Buffer.from(r.data, 'base64')); }
      }
    }
    c.close();
  } finally {
    try { child.kill(); } catch { /* gone */ }
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* the browser may still hold it */ }
  }
  return failed;
}

main().then((n) => { process.exitCode = n ? 1 : 0; }, (e) => { console.error(e.message || e); process.exitCode = 1; });
