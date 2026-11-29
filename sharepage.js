// The share pages of a plaza board (/rt/card/<slot>) and a wish (/rt/w/<id>), rendered by the Worker (worker.js cardPage, wishPage): the
// link-preview tags as before, then a page of their own that opens without the 3D plaza: the board or wish drawn as a card in HTML (a flat
// board in the gift card's colours), 3D 광장에서 보기 (the address the page used to jump to), 공유하기, 나도 만들기 (/gift), and the friends line when there
// is one. Nothing moves by itself (2026-11-27: the page used to refresh straight into the plaza). Everything people wrote is escaped; the one
// inline script reads the share words from the button's data attributes, never from the markup around it.
// Server and browser safe (no I/O); worker.js imports it with no query.
const MAKE = /^\/gift(\?[\w=&-]*)?$/; // 나도 만들기: the maker, with the link's own query (inv, pref) and nothing else
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 2026-11-28 (D1 애플 머티리얼): the tokens of gift.html, discover.html and ads.html (test/style-tokens.test.mjs): a warm near-black page on
// the blurred plaza photo (/icons/street-blur.jpg), the board as a flat card with rounded corners (a plaza board a marquee sign: a ring of
// bulbs, its words centred, since 2026-11-29; a wish a paper note on a cord, wishcard.js's look in flat CSS), pill buttons, the amber as the one accent, a double focus ring. No live blur.
const CSS = ':root{color-scheme:dark;--bg:#0d0c0b;--ground-hi:#5d452b;--surface:#1b1917;--surface-2:#2a2724;--line:#3a3632;--line-strong:#5a544c;--text:#fbf8f2;--text-2:#ddd8cf;--muted:#c2bcb1;--accent:#ffb020;--accent-press:#c98a12;--on-accent:#1f1400;--live:#ff5a4a;--info:#f2efe8;--ok:#4cd98a;--fill:rgba(255,255,255,.12);--focus:0 0 0 2px #14110e,0 0 0 4px #fff6e6;--r:14px;--r-lg:20px;--r-pill:999px}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:var(--bg);color:var(--text);font:15px/1.55 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif;word-break:keep-all;overflow-wrap:break-word}'
  + 'body::before{content:"";position:fixed;inset:0;z-index:-1;background:var(--bg) url(/icons/street-blur.jpg) 50% 40%/cover no-repeat}'
  + 'main{max-width:520px;margin:0 auto;padding:max(14px,env(safe-area-inset-top)) 16px calc(32px + env(safe-area-inset-bottom))}'
  + '.top{display:flex;justify-content:space-between;align-items:center;padding:4px 0 12px}.brand{display:inline-flex;align-items:center;min-height:44px;font-weight:800;font-size:15px;color:var(--text);text-decoration:none;border-radius:8px}.brand::before{content:"";width:10px;height:10px;margin-right:8px;border-radius:3px;background:var(--accent)}.brand small{color:var(--muted);font-weight:600;font-size:12px;margin-left:6px}'
  + '.card{position:relative;aspect-ratio:16/9;border-radius:var(--r-lg);padding:30px 34px 28px;display:flex;flex-direction:column;text-align:center;background:var(--pg,#2e1f08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),0 2px 6px rgba(0,0,0,.28),0 12px 32px rgba(0,0,0,.36)}.mid{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:6px 0}'
  + '.card::before{content:"";position:absolute;inset:9px;border:5px dotted var(--pb,#ffe2a8);border-radius:14px;pointer-events:none}.card::after{content:"";position:absolute;inset:21px;border:1px solid var(--pa,#ffb020);opacity:.55;border-radius:8px;pointer-events:none}'
  + '.chip{align-self:center;font-weight:800;font-size:11px;letter-spacing:.16em;color:var(--pa,#ffb020)}.big{font-family:"Noto Serif KR","Nanum Myeongjo",AppleMyungjo,Batang,serif;font-size:clamp(24px,7.6vw,38px);font-weight:900;line-height:1.2;letter-spacing:-.02em;color:#fff6ea;margin:0}.line{font-size:clamp(14px,4.2vw,18px);font-weight:700;margin:8px 0 0;color:var(--pb,#ffe2a8)}.by{font-size:14px;font-weight:800;margin:10px 0 0;color:#fff6ea}.by i{font-family:Georgia,serif;font-weight:700;color:var(--pa,#ffb020);margin-right:2px}'
  + '.card.wish{background:#fbf3e2;color:#2b2118;margin-top:24px;padding:46px 26px 20px;border-radius:6px;text-align:center}.card.wish .mid{align-items:center}'
  + '.card.wish::before{content:"";inset:auto;top:12px;left:calc(50% - 11px);width:22px;height:22px;box-sizing:border-box;border:5px solid #e9dcc0;background:#151229;border-radius:50%;z-index:1}'
  + '.card.wish::after{content:"";inset:auto;top:-22px;left:calc(50% - 1.5px);width:3px;height:40px;border:0;background:#c9503a;opacity:1;border-radius:2px}'
  + '.card.wish .chip{align-self:center;color:#b8502e;letter-spacing:.08em;font-size:13px;font-weight:700}.card.wish .big{font-family:\"Nanum Pen Script\",\"Gowun Batang\",\"Nanum Myeongjo\",AppleMyungjo,Batang,serif;font-size:clamp(30px,9vw,44px);font-weight:400;letter-spacing:0;color:#2b2118}'
  + '.card.wish .line{color:#2b2118}.card.wish .by{align-self:stretch;text-align:right;font-family:\"Nanum Pen Script\",\"Gowun Batang\",\"Nanum Myeongjo\",AppleMyungjo,Batang,serif;font-size:22px;font-weight:400;color:#7a4f33}.card.wish .by::before{content:"— "}'
  + '.shot{display:block;width:100%;border-radius:var(--r-lg);margin:12px 0 0}.fr{color:var(--ok);font-weight:700;font-size:14px;margin:12px 0 0;text-align:center}'
  + '.acts{display:grid;gap:10px;margin:18px 0 0}.btn{display:flex;align-items:center;justify-content:center;min-height:52px;padding:8px 22px;border-radius:var(--r-pill);border:0;background:var(--fill);color:var(--text);font:inherit;font-weight:700;font-size:16px;text-decoration:none;cursor:pointer;width:100%}.btn:active{background:rgba(255,255,255,.24)}'
  + '.btn.gold{color:var(--on-accent);background:var(--accent)}.btn.gold:active{background:var(--accent-press)}.note{color:var(--ok);font-size:13px;font-weight:700;text-align:center;min-height:1em;margin:6px 0 0}'
  + '.foot{color:var(--muted);font-size:12px;margin:22px 0 0;text-align:center}.foot a{color:var(--accent);display:inline-flex;align-items:center;min-height:44px}@media (orientation:landscape) and (max-height:520px){.card{max-width:calc((100vh - 160px) * 16 / 9);margin:0 auto}.acts{grid-template-columns:1fr 1fr 1fr}.acts .btn{font-size:15px;white-space:nowrap;padding:8px 10px}}a:focus-visible,button:focus-visible{outline:2px solid transparent;box-shadow:var(--focus)}';

// A plaza board's colours (2026-11-29, plazacard.js draws the same board on /discover): its theme's accent (pa: the hairline, the chip, 'by'),
// the bulbs' colour (pb, the message too) and a deep flat ground (pg). th is the board's bg_theme when the caller has it, else gold.
const PLAZA = { cyber_navy: ['#48d6f0', '#bdf1fb', '#0c2a40'], neon_pink: ['#ff4fa3', '#ffc2e0', '#3a0d2b'], gold_luxury: ['#ffb020', '#ffe2a8', '#2e1f08'],
  matrix_green: ['#3ddc97', '#c8f7e1', '#0b2e1f'], sunset_red: ['#ff7a45', '#ffd0b0', '#3d150a'], bday_party: ['#ff4fa3', '#ffd27a', '#3a0d2b'],
  cheer_exam: ['#3ddc97', '#ffd27a', '#0b2e1f'], love_anniv: ['#ff6fb5', '#e2cfff', '#36102f'], vip_wreath: ['#ff5d6c', '#ffd27a', '#3a1014'], plain: ['#ffb020', '#ffe2a8', '#2e1f08'] };
const plazaVars = (th) => { const [a, b, g] = Object.prototype.hasOwnProperty.call(PLAZA, String(th)) ? PLAZA[String(th)] : PLAZA.gold_luxury; return '--pa:' + a + ';--pb:' + b + ';--pg:' + g; };

// The share button: the system sheet, else the clipboard. The words come from data-title / data-text (escaped attributes).
const SCRIPT = '<script>(function(){var b=document.getElementById("share"),n=document.getElementById("note");if(!b)return;b.addEventListener("click",async function(){var u=location.origin+location.pathname,t=b.getAttribute("data-title")||"",x=b.getAttribute("data-text")||"";'
  + 'try{if(navigator.share){await navigator.share({title:t,text:x,url:u});return;}}catch(e){if(e&&e.name==="AbortError")return;}'
  + 'try{await navigator.clipboard.writeText(x+" "+u);n.textContent="링크를 복사했어요. 카카오톡에 붙여 넣어 보내세요.";}catch(e){n.textContent=u;}});})();</script>';

/**
 * o: { title, desc, image, url (og:url), dest (the 3D plaza's address for it), kind ('card' | 'wish'), chip, big, line, by, fr (the friends
 * line or ''), th (a plaza board's bg_theme: its marquee colours; optional), shot (a snapshot image URL or ''), share: { title, text } (the share sheet's words), make (나도 만들기: '/gift' with the
 * link's inv / pref kept; only a /gift address is taken) }. -> the whole HTML document.
 */
export function sharePage(o = {}) {
  const share = o.share || { title: o.title, text: o.desc };
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#0d0c0b">'
    + '<title>' + esc(o.title) + '</title><meta name="robots" content="noindex">'
    + '<meta property="og:title" content="' + esc(o.title) + '">'
    + '<meta property="og:description" content="' + esc(o.desc) + '">'
    + '<meta property="og:image" content="' + esc(o.image) + '">'
    + '<meta property="og:url" content="' + esc(o.url) + '">'
    + '<meta name="twitter:card" content="summary_large_image">'
    + '<style>' + CSS + '</style></head><body><main>'
    + '<div class="top"><a class="brand" href="/">Wish Board<small>모두의 전광판</small></a></div>'
    + '<section class="card' + (o.kind === 'wish' ? ' wish' : '') + '" aria-label="' + esc(o.big) + '"' + (o.kind === 'wish' ? '' : ' style="' + plazaVars(o.th) + '"') + '>'
    + (o.chip ? '<span class="chip">' + esc(o.chip) + '</span>' : '')
    + '<div class="mid"><p class="big">' + esc(o.big) + '</p>' + (o.line ? '<p class="line">' + esc(o.line) + '</p>' : '') + (o.by ? '<p class="by">' + (/^by\s/.test(String(o.by)) ? '<i>by</i> ' + esc(String(o.by).replace(/^by\s+/, '')) : esc(o.by)) + '</p>' : '') + '</div>'
    + '</section>'
    + (o.shot ? '<img class="shot" src="' + esc(o.shot) + '" alt="가상 광장에서 찍은 사진" loading="lazy">' : '')
    + (o.fr ? '<p class="fr">' + esc(o.fr) + '</p>' : '')
    + '<div class="acts"><a class="btn gold" href="' + esc(o.dest) + '">3D 광장에서 보기</a>'
    + '<button class="btn" type="button" id="share" data-title="' + esc(share.title) + '" data-text="' + esc(share.text) + '">공유하기</button>'
    + '<a class="btn" href="' + esc(MAKE.test(String(o.make || '')) ? o.make : '/gift') + '">나도 만들기</a></div><p class="note" id="note" role="status"></p>'
    + '<p class="foot">뉴욕 타임스퀘어를 본뜬 가상 광장의 전광판이에요. 실제 타임스퀘어와는 관계가 없어요.<br><a href="/discover">다른 전광판 구경하기</a></p>'
    + '</main>' + SCRIPT + '</body></html>';
}
