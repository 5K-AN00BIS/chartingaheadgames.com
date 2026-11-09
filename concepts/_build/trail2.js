// The Trailhead v2: builds the whole working draft. node trail2.js
// OUT_DIR picks the folder (default concepts/trailhead-v2). SAMPLE=1 with SAMPLE_GAME=<path to a private game module> adds a sample game
// for review pictures only. It is never built inside the repo, and its module stays out of git (concepts/_private is ignored).
const fs = require('fs'), path = require('path');
const L = require('./lib'), A = require('./art-poster'), T = require('./art-trail2');
const { paint, crop } = require('./raster');
const { chromium } = require(process.env.PLAYWRIGHT);
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR || path.join(ROOT, 'concepts', 'trailhead-v2');
const SAMPLE = process.env.SAMPLE === '1';
if (SAMPLE && path.resolve(OUT).startsWith(ROOT) && !path.resolve(OUT).startsWith(path.join(ROOT, 'concepts', '_private') + path.sep)) throw new Error('The sample game must not be built where git could commit it. Use concepts/_private (ignored) or a scratch folder.');
const BRAND = process.env.BRAND, STORE = process.env.STORE;
if (SAMPLE && !process.env.SAMPLE_GAME) throw new Error('SAMPLE=1 needs SAMPLE_GAME, the path to the private sample game module.');
const GAMES = require('./games').concat(SAMPLE ? [require(path.resolve(process.env.SAMPLE_GAME))] : []);
const read = p => fs.readFileSync(path.join(ROOT, p + '.html'), 'utf8');
const save = (p, s) => { fs.mkdirSync(path.dirname(path.join(OUT, p)), { recursive: true }); fs.writeFileSync(path.join(OUT, p), s); };
const pct = v => (v * 100).toFixed(2) + '%', frac4 = v => v.toFixed(4); // spots on a wide poster are fractions of its picture, which can be wider than the screen
// The live address. Share cards, canonical links and the sitemap name every page by it (the studio standard, STUDIO_STANDARDS.md in Emberstead).
const SITE = 'https://chartingaheadgames.com';
const LEGAL = ['privacy', 'terms', 'cookies', 'refunds'];
const attr = s => String(s).replace(/&(?!(?:[a-z]+|#\d+);)/gi, '&amp;').replace(/"/g, '&quot;');

/* ---------- words: lifted from the live pages ---------- */
const live = read('index');
const pick = re => { const m = live.match(re); if (!m) throw new Error('missing in live page: ' + re); return m[0]; };
const HEAD = live.match(/<head>([\s\S]*?)<\/head>/)[1];
const LEAD = pick(/<p class="lead">[\s\S]*?<\/p>/);
const H1 = pick(/<h1 class="sr-only">[\s\S]*?<\/h1>/);
const EMBER_CARD = pick(/<section class="card">\s*<h2>Emberstead<\/h2>[\s\S]*?<\/section>/);
const ABOUT = pick(/<section class="card">\s*<h2>About<\/h2>[\s\S]*?<\/section>/).replace('<section class="card">', '<section class="card about">');
const HELLO = pick(/<section class="card">\s*<h2>Say hello<\/h2>[\s\S]*?<\/section>/).replace('<section class="card">', '<section class="card hello">');
const HERO_ALT = live.match(/<img src="assets\/header\.jpg"[^>]*alt="([^"]+)"/)[1];
const FOOTER = pick(/<footer>[\s\S]*?<\/footer>/);
const camp = label => `<span class="camp"><span class="fire foot-fire" data-fire="${label}"></span></span>`;

/* ---------- pictures ---------- */
const POS = { phone: [824, 1240], wide: [1600, 800] };
/* Which poster a screen gets. Landscape and square screens of any size get the wide poster, so a phone on its side or a short window
   isn't shown the tall phone poster at twice its height. The pictures' <source> and the stylesheet use this same test. */
const WIDE = T.WIDE;
/* Scenery past each side of the wide posters and the band edges, in poster units (a wide poster is 1600 across). With it, the poster can
   fit the window's height on any wide screen and show more land at the sides instead of stretching (Ryan, 2026-11-07). */
const BLEED_POSTER = 1200, BLEED_EDGE = 1600;
// Band edges and the footer only show land past their sides on screens over 2000 wide, so those screens get -wide copies and every
// other screen keeps the original, lighter files (a slow phone draws the wide ones three times over for nothing)
const EDGE_FILES = ['edge-teal.svg', 'edge-cream.svg', 'edge-rust.svg', 'edge-night.svg', 'band.svg', 'foot.svg'];
// painted layers come in three sizes, so every screen gets a picture at least as sharp as its pixels
const SCALES = [1, 2, 3], scaled = (f, s) => s === 1 ? f : f.replace(/\.(\w+)$/, `-${s}x.$1`);
function posterHTML(prefix, sizes, speeds, alt, ext = 'svg') {
  const order = Object.keys(speeds), ex = k => typeof ext === 'string' ? ext : (ext && ext[k]) || 'svg';
  const wide = `width="${sizes.wide[0]}" height="${sizes.wide[1]}"`, phone = `width="${sizes.phone[0]}" height="${sizes.phone[1]}"`;
  // on wide screens a painted layer is drawn at the poster's height, so its width on screen is the window height times its shape
  const wideSizes = `(min-aspect-ratio: ${sizes.wide[0]}/${sizes.wide[1]}) ${(sizes.wide[0] / sizes.wide[1] * 100).toFixed(1)}vh, 100vw`;
  const set = (f, w) => SCALES.map(s => `${scaled(f, s)} ${w * s}w`).join(', ');
  return order.map(k => {
    const alt_ = `alt="${k === 'title' && alt ? alt : ''}"`, f = s => `${prefix}${k}-${s}`;
    // WebP layers carry a PNG for iPhones before iOS 14, which can't show WebP; everyone else only downloads the WebP size it needs
    const pics = ex(k) === 'webp'
      ? `<source media="${WIDE}" type="image/webp" srcset="${set(f('wide.webp'), sizes.wide[0])}" sizes="${wideSizes}" ${wide}><source media="${WIDE}" srcset="${f('wide.png')}" ${wide}><source type="image/webp" srcset="${set(f('phone.webp'), sizes.phone[0])}" sizes="100vw" ${phone}><img src="${f('phone.png')}" ${phone} ${alt_}>`
      : `<source media="${WIDE}" srcset="${f('wide.' + ex(k))}" ${wide}><img src="${f('phone.' + ex(k))}" ${phone} ${alt_}>`;
    return `<picture class="layer l-${k}${ex(k) === 'svg' ? '' : ' raster'}" data-speed="${speeds[k]}" style="--speed:${speeds[k]}">${pics}</picture>`;
  }).join('\n      ');
}
const fireAt = (x, y, s, W, H) => { const k = s / A.FS; return { left: (x - A.FX * k) / W, top: (y - A.FY * k) / H, width: 240 * k / W }; };

async function toWebp(jobs) { // store screenshots, made small enough for a phone, plus fallbacks for older iPhones (no w/h keeps the size)
  const b = await chromium.launch(), p = await b.newPage();
  const MIME = { '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
  for (const [src, out, w, h] of jobs) {
    const [inType, outType] = [src, out].map(f => MIME[path.extname(f)]);
    const data = await p.evaluate(async ([b64, inType, outType, w, h]) => { const img = new Image(); img.src = `data:${inType};base64,` + b64; await img.decode(); const c = document.createElement('canvas'); c.width = w || img.naturalWidth; c.height = h || img.naturalHeight; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL(outType, outType === 'image/png' ? undefined : outType === 'image/jpeg' ? .85 : .8).split(',')[1]; }, [fs.readFileSync(src).toString('base64'), inType, outType, w, h]);
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(data, 'base64'));
  }
  await b.close();
}

/* ---------- the stylesheet ---------- */
// the grain's strength on screens under 1.5 and under 2 pixels per CSS pixel, as a share of the phone strength
const GRAIN_LO = .45, GRAIN_MID = .7;
const grain = (rgb, op, seed) => `<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512'><filter id='g' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.86' numOctaves='2' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${rgb[0]}  0 0 0 0 ${rgb[1]}  0 0 0 0 ${rgb[2]}  0 0 0 10 -6.4'/></filter><rect width='512' height='512' filter='url(#g)' opacity='${op}'/></svg>`;
const CSS = `
:root {
  --night: #101f33; --teal: #1a4f53; --pine: #12383a; --ember: #d9542b; --sun: #f3b53f; --cream: #f6ead0; --rust: #96311a; --dusk: #1b3a52;
  --col: 1040px; --pad: max(20px, calc(50% - var(--col) / 2)); --edge-h: 130px; --tree-h: 110px; --band-h: 96px; --gut: 46px;
  --out: cubic-bezier(.23, 1, .32, 1);
  --cap: 100vh; /* the tallest a poster gets: the window's height */
  --grain-s: url(assets/grain-strong.png); --grain-l: url(assets/grain-light.png); --grain-d: url(assets/grain-dark.png);
}
@supports (height: 100svh) { :root { --cap: 100svh; } }
/* The paper grain is tuned for phones, where each speck is smaller than a pixel you can see. On a regular monitor every speck is one sharp
   pixel, so the same grain reads as noise (Ryan, 2026-11-07); those screens get a fainter print of it. */
@media (max-resolution: 1.99dppx), (-webkit-max-device-pixel-ratio: 1.99) { :root { --grain-s: url(assets/grain-strong-mid.png); --grain-l: url(assets/grain-light-mid.png); --grain-d: url(assets/grain-dark-mid.png); } }
@media (max-resolution: 1.49dppx), (-webkit-max-device-pixel-ratio: 1.49) { :root { --grain-s: url(assets/grain-strong-lo.png); --grain-l: url(assets/grain-light-lo.png); --grain-d: url(assets/grain-dark-lo.png); } }
* { box-sizing: border-box; }
html { background: var(--night); -webkit-text-size-adjust: 100%; }
body { margin: 0; min-height: 100vh; background: transparent; color: var(--cream); font: 400 18.5px/1.6 'Jost', 'Trebuchet MS', system-ui, sans-serif; overflow-x: hidden; overflow-x: clip; --hero-h: var(--h-phone, 150vw); }
a { color: inherit; overflow-wrap: anywhere; text-decoration-thickness: 2px; text-underline-offset: .16em; transition: color .16s ease-out, text-decoration-color .16s ease-out; }
::selection { background: var(--sun); color: var(--night); }
img { max-width: 100%; }

/* Keyboard and screen reader help */
a:focus-visible, button:focus-visible, [tabindex]:focus-visible { outline: 3px solid var(--sun); outline-offset: 3px; border-radius: 2px; }
.policy a:focus-visible, .shots a:focus-visible, .shots [tabindex]:focus-visible { outline-color: var(--rust); }
main:focus { outline: none; }
.skip { position: absolute; left: 16px; top: -80px; z-index: 30; padding: 10px 16px; background: var(--sun); color: var(--night); font-weight: 600; }
.skip:focus, .skip:hover { top: 12px; color: var(--night); }
.skip:focus-visible { outline-color: var(--cream); }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }

/* The sky stays put behind the poster: sunset at the top of the page, night as you scroll. */
.sky { position: fixed; inset: 0; z-index: -1; pointer-events: none; background: var(--night); }
.sky span { position: absolute; inset: 0; background: center top/100% auto no-repeat; }
.sky-night { opacity: 0; }

/* The poster, in layers. Farther layers lag behind as you scroll, so the ridges slide past each other. */
.poster { position: relative; overflow: hidden; aspect-ratio: var(--ar-phone); }
.poster .layer, .poster .layer img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.poster::after { content: ''; position: absolute; inset: 0; z-index: 3; background: var(--grain-s) 0 0/512px 512px; pointer-events: none; }
@media (prefers-reduced-motion: no-preference) {
  .poster .layer { will-change: transform; }
  @supports (animation-timeline: scroll()) {
    .poster .layer { animation: drift linear both; animation-timeline: scroll(root); animation-range: 0 var(--hero-h); }
    .sky-night { animation: nightfall linear both; animation-timeline: scroll(root); animation-range: 0 calc(var(--hero-h) * .9); }
  }
}
@keyframes drift { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(0, calc(var(--speed) * var(--hero-h)), 0); } }
@keyframes nightfall { from { opacity: 0; } to { opacity: 1; } }

/* Fires: two cut-paper frames that flicker, and after the script runs, a button that throws sparks */
.fire { position: absolute; z-index: 4; display: block; aspect-ratio: 6 / 5; }
.fire::before, .fire::after { content: ''; position: absolute; inset: 0; background: url(assets/flame-a.svg) center/contain no-repeat; pointer-events: none; }
.fire::after { background-image: url(assets/flame-b.svg); opacity: 0; animation: flame-b .9s steps(1) infinite; }
.fire::before { animation: flame-a .9s steps(1) infinite; }
@keyframes flame-a { 0% { opacity: 1; } 50% { opacity: 0; } 100% { opacity: 0; } }
@keyframes flame-b { 0% { opacity: 0; } 50% { opacity: 1; } 100% { opacity: 1; } }
button.fire { margin: 0; padding: 0; border: 0; background: none; cursor: pointer; overflow: visible; -webkit-tap-highlight-color: transparent; touch-action: manipulation; border-radius: 50%; }
button.fire:focus-visible { outline-offset: 2px; border-radius: 50%; }
.fire-btn.flare { animation: flare .5s cubic-bezier(.2, .9, .3, 1.3); transform-origin: 50% 85%; }
@keyframes flare { 30% { transform: scale(1.22); } }
.fire-btn.glow { filter: drop-shadow(0 0 16px rgba(255, 201, 74, .95)); }
.spark { position: absolute; left: 50%; top: 42%; width: 17px; height: 17px; pointer-events: none; background: var(--spark-1, var(--sun)); clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%); }
.spark.s1 { background: var(--spark-2, var(--cream)); } .spark.s2 { background: var(--spark-3, var(--ember)); }
.home .poster .fire { left: var(--fx-p); top: var(--fy-p); width: var(--fw-p); }

main { position: relative; background: var(--grain-l) 0 0/512px 512px, var(--night); }
main.game { background: none; }
.lead { margin: 0; padding: 26px var(--pad) calc(var(--edge-h) + 34px); font: 400 clamp(46px, 7.6vw, 92px)/1.0 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .005em; color: var(--cream); text-wrap: balance; }

/* Bands of land, each with a ridge for a top edge */
.band, section.card { position: relative; display: flow-root; padding: 18px var(--pad) calc(var(--edge-h) - 12px); }
.band::before, .band::after, section.card::before, section.card::after { content: ''; position: absolute; left: 0; right: 0; bottom: calc(100% - 1px); height: var(--edge-h); background: center bottom/cover no-repeat; pointer-events: none; }
.band::after, section.card::after { background: var(--grain-l) 0 0/512px 512px; -webkit-mask: var(--edge) center bottom/cover no-repeat; mask: var(--edge) center bottom/cover no-repeat; }
.band::before, section.card::before { background-image: var(--edge); }
.games { --edge: url(assets/edge-teal.svg); background: var(--grain-l) 0 0/512px 512px, var(--teal); color: var(--cream); }
.about { --edge: url(assets/edge-cream.svg); background: var(--grain-d) 0 0/512px 512px, var(--cream); color: var(--night); }
.about::after { background-image: var(--grain-d); }
.hello { --edge: url(assets/edge-rust.svg); background: var(--grain-l) 0 0/512px 512px, var(--rust); color: var(--cream); padding-bottom: calc(var(--tree-h) - 10px) !important; }
.games h2, .card h2, .game-body h1, .shots h2 { margin: 0 0 2px; font: 400 clamp(76px, 15vw, 132px)/.94 'League Gothic', 'Arial Narrow', Impact, sans-serif; text-transform: uppercase; letter-spacing: .01em; text-shadow: 3px 4px 0 var(--shade, var(--ember)); }
.about h2 { --shade: var(--sun); color: var(--night); }
.hello h2 { --shade: var(--night); }
.card p { margin: 0 0 14px; }
.hello a { color: var(--cream); }
.tag { margin: 8px 0 18px; font: 600 15px/1.3 'Jost', 'Trebuchet MS', sans-serif; letter-spacing: .14em; text-transform: uppercase; color: #fbd27c; }

/* The trail of games */
.games h2 { margin-bottom: 26px; }
.stops { position: relative; margin: 0; padding: 0 0 0 var(--gut); list-style: none; }
.games:not(.trail-live) .stops::before { content: ''; position: absolute; left: calc(var(--gut) / 2 - 3px); top: -24px; bottom: 0; width: 6px; border-radius: 3px; background: repeating-linear-gradient(to bottom, var(--cream) 0 10px, transparent 10px 24px); }
.trail-svg { position: absolute; left: 0; top: 0; width: 100%; pointer-events: none; overflow: visible; z-index: 1; }
.trail-ink { fill: none; stroke: var(--cream); stroke-width: 5; stroke-linecap: round; stroke-dasharray: 9 13; }
.trail-mask { fill: none; stroke: #fff; stroke-width: 60; stroke-dasharray: 0 100000; }
.hiker { position: absolute; left: 0; top: 0; z-index: 3; width: 32px; height: 48px; background: url(assets/hiker.svg) 0 0/64px 48px no-repeat; offset-anchor: 50% 94%; offset-rotate: 0deg; pointer-events: none;
  /* a thin dark edge, so the trail reads as passing behind him rather than joining onto him */
  filter: drop-shadow(1.5px 0 0 #0f3134) drop-shadow(-1.5px 0 0 #0f3134) drop-shadow(0 -1.5px 0 #0f3134); }
.hiker[data-step="1"] { background-position: -32px 0; }
.hiker[data-face="left"] { transform: scaleX(-1); }
.stop { position: relative; margin: 0 0 54px; container-type: inline-size; }
.marker { position: absolute; z-index: 2; left: calc(var(--gut) * -1 + var(--gut) / 2 - 17px); top: 22px; width: 34px; height: 50px; background: url(assets/marker.svg) center/contain no-repeat; }
.stop-next { margin-bottom: 0; min-height: 110px; }
.next-sign { display: block; width: 130px; height: 112px; background: url(assets/next.svg) left bottom/contain no-repeat; opacity: .9; }

.game-card { position: relative; display: grid; padding: 10px; background: var(--cream); border-radius: 3px; color: var(--g-ink); box-shadow: 0 22px 40px -18px rgba(3, 9, 18, .75); transition: transform .24s var(--out), box-shadow .24s var(--out); }
.card-art { position: relative; overflow: hidden; aspect-ratio: 1360 / 570; background: var(--g-band); }
.card-art img { display: block; width: 100%; height: 100%; object-fit: cover; }
.card-text { padding: 18px 20px 22px; background: var(--grain-l) 0 0/512px 512px, var(--g-band); }
.card-text h3 { margin: 0; font: 400 clamp(40px, calc((100cqi - var(--gut) - 64px) / (var(--len, 10) * .46)), 92px)/.92 'League Gothic', 'Arial Narrow', Impact, sans-serif; text-transform: uppercase; letter-spacing: .01em; text-shadow: 3px 4px 0 var(--g-shade); }
.card-text h3 a { color: var(--g-ink); text-decoration: none; }
.card-text h3 a::after { content: ''; position: absolute; inset: 0; z-index: 6; border-radius: 3px; }
.card-text h3 a:focus-visible { outline: none; }
.card-text h3 a:focus-visible::after { outline: 3px solid var(--sun); outline-offset: 4px; }
.card-text .tag { color: var(--g-accent); margin: 10px 0 10px; }
.card-text .line { margin: 0 0 16px; font-size: 19px; line-height: 1.5; }
.card-text .status { display: inline-block; margin: 0 14px 12px 0; padding: 5px 12px 4px; border: 2px solid var(--g-accent); color: var(--g-accent); font: 400 22px/1.15 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .04em; text-transform: uppercase; }
.go { display: inline-block; padding: 7px 38px 6px 14px; background: var(--sun); color: var(--night); font: 400 24px/1.1 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .04em; text-transform: uppercase; clip-path: polygon(0 0, calc(100% - 22px) 0, 100% 50%, calc(100% - 22px) 100%, 0 100%); transition: transform .24s var(--out); pointer-events: none; /* a tap on it goes to the card's link underneath */ }
.game-card:active { transform: scale(.975); box-shadow: 0 10px 20px -12px rgba(3, 9, 18, .8); transition-duration: .1s; }
@media (hover: hover) and (pointer: fine) {
  .game-card:hover { transform: translateY(-5px) rotate(-.35deg); box-shadow: 0 30px 50px -18px rgba(3, 9, 18, .8); }
  .game-card:hover .go { transform: translateX(5px); }
  .game-card:active { transform: scale(.975); }
}
.postmark { position: absolute; z-index: 2; right: -3%; top: 5%; width: 44%; aspect-ratio: 260 / 112; background: url(assets/postmark.svg) center/contain no-repeat; transform: rotate(-9deg); pointer-events: none; }
.postmark.pre { opacity: 0; }
.postmark.inked { animation: thunk .36s cubic-bezier(.2, .9, .25, 1.15) both; }
@keyframes thunk { from { opacity: 0; transform: rotate(-15deg) scale(1.45); } 55% { opacity: 1; } to { opacity: 1; transform: rotate(-9deg) scale(1); } }

/* A game's own page: its poster, then its own bands, then the studio footer */
.page-game .hero.game-bar { position: absolute; top: 0; left: 0; right: 0; z-index: 8; padding: 12px var(--pad) 0; background: none; }
.page-game .hero.game-bar a { display: inline-flex; align-items: center; gap: 12px; min-height: 48px; color: var(--cream); text-decoration: none; font: 400 28px/1 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .03em; text-transform: uppercase; text-shadow: 0 2px 0 rgba(0, 0, 0, .35); }
.page-game .hero.game-bar img { width: 44px; height: auto; }
.page-game .poster .fire { left: var(--fx-p); top: var(--fy-p); width: var(--fw-p); }
.game-body { --edge: var(--g-edge); position: relative; display: flow-root; padding: 4px var(--pad) calc(var(--edge-h) - 10px); background: var(--grain-l) 0 0/512px 512px, var(--g-band); color: var(--g-ink); }
.game-body::before { content: ''; position: absolute; left: 0; right: 0; bottom: calc(100% - 1px); height: calc(var(--edge-h) * .62); background: var(--g-edge) center bottom/cover no-repeat; pointer-events: none; }
.game-body h1 { --shade: var(--g-shade); color: var(--g-ink); }
.game-body .tag { color: var(--g-accent); }
.game-body p { margin: 0 0 14px; max-width: 62ch; }
.game-body ul { list-style: none; margin: 16px 0 0; padding: 0; }
.game-body li { position: relative; margin: 9px 0; padding-left: 30px; }
.game-body li::before { content: ''; position: absolute; left: 0; top: .34em; width: 17px; height: 17px; background: url(assets/bullet.svg) center/contain no-repeat; }
.badge { display: inline-block; margin-top: 24px; padding: 8px 46px 7px 18px; background: var(--sun); color: var(--night); font: 400 27px/1.15 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .03em; text-transform: uppercase; clip-path: polygon(0 0, calc(100% - 26px) 0, 100% 50%, calc(100% - 26px) 100%, 0 100%); }
.plate { display: block; width: 100%; height: auto; margin: 26px 0 8px; padding: 12px; background: var(--cream); transform: rotate(-1.4deg);
  -webkit-mask: radial-gradient(circle 5.2px at center, transparent 96%, #000) -9px -9px/18px 18px, linear-gradient(#000 0 0) center/calc(100% - 18px) calc(100% - 18px) no-repeat; -webkit-mask-composite: source-over;
  mask: radial-gradient(circle 5.2px at center, transparent 96%, #000) -9px -9px/18px 18px, linear-gradient(#000 0 0) center/calc(100% - 18px) calc(100% - 18px) no-repeat; mask-composite: add; }
.shots { position: relative; display: flow-root; padding: 4px var(--pad) calc(var(--tree-h) + 28px); background: var(--grain-d) 0 0/512px 512px, var(--g-light); color: var(--g-light-ink); }
.shots::before { content: ''; position: absolute; left: 0; right: 0; bottom: calc(100% - 1px); height: var(--edge-h); background: var(--g-edge-light) center bottom/cover no-repeat; pointer-events: none; }
.shots h2 { --shade: var(--g-shade); color: var(--g-light-ink); font-size: clamp(60px, 11vw, 104px); }
.shot-strip { display: flex; gap: 16px; margin: 18px calc(var(--pad) * -1) 0; padding: 6px var(--pad) 20px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: var(--pad); list-style: none; scrollbar-width: thin; }
.shot-strip li { flex: 0 0 62%; scroll-snap-align: start; }
.shot-strip figure { margin: 0; }
.shot-strip img { display: block; width: 100%; height: auto; border: 7px solid #fff; border-radius: 16px; box-shadow: 0 16px 28px -16px rgba(16, 12, 40, .65); }
.shot-strip figcaption { margin-top: 10px; font: 400 25px/1.05 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .03em; text-transform: uppercase; }
.back { margin: 30px 0 0; }
.game-body .back { padding-top: 18px; }
.game-body .back a { background: var(--sun); color: var(--night); }
.game-body:last-child { padding-bottom: calc(var(--tree-h) + 30px); }
.back a { display: inline-flex; align-items: center; min-height: 48px; padding: 6px 18px 5px 34px; background: var(--g-band); color: var(--g-ink); text-decoration: none; font: 400 26px/1.1 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .04em; text-transform: uppercase; clip-path: polygon(22px 0, 100% 0, 100% 100%, 22px 100%, 0 50%); transition: transform .24s var(--out); }
.back a:active { transform: scale(.97); }
@media (hover: hover) and (pointer: fine) { .back a:hover { transform: translateX(-4px); } }

/* The policy pages: the notice board at the trailhead */
.hero.slim { padding: 22px var(--pad) calc(var(--band-h) + 22px); background: var(--grain-l) 0 0/512px 512px, var(--night); }
.hero.slim a { display: inline-flex; align-items: center; gap: 14px; min-height: 48px; text-decoration: none; font: 400 34px/1 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .03em; text-transform: uppercase; color: var(--cream); }
.hero.slim img { width: 54px; height: auto; }
.policy { background: var(--grain-d) 0 0/512px 512px, var(--cream); color: var(--night); padding: 6px var(--pad) calc(var(--tree-h) + 40px); }
.policy::before { content: ''; position: absolute; left: 0; right: 0; bottom: calc(100% - 1px); height: var(--band-h); background: url(assets/band.svg) center bottom/cover no-repeat; pointer-events: none; }
.policy h1 { margin: 0; font: 400 clamp(76px, 15vw, 132px)/.94 'League Gothic', 'Arial Narrow', Impact, sans-serif; text-transform: uppercase; letter-spacing: .01em; color: var(--night); text-shadow: 3px 4px 0 var(--sun); }
.policy .updated { margin: 10px 0 22px; font: 600 15px/1.3 'Jost', 'Trebuchet MS', sans-serif; letter-spacing: .1em; text-transform: uppercase; color: #8a2e13; }
.policy h2 { position: relative; margin: 36px 0 8px; padding-left: 30px; font: 400 34px/1.08 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .02em; text-transform: uppercase; color: var(--night); }
.policy h2::before { content: ''; position: absolute; left: 0; top: .17em; width: 20px; height: 20px; background: url(assets/bullet-dark.svg) center/contain no-repeat; }
.policy p { margin: 0 0 12px; }
.policy ul { margin: 6px 0 14px; padding-left: 20px; }
.policy li { margin: 7px 0; }
.policy li::marker { color: var(--rust); }
.policy strong { font-weight: 600; }
.policy a { color: #8a2e13; }
/* The 404 page: the notice board, for a path that leads nowhere */
.lost .back { margin: 28px 0 0; }
.lost .back a { background: var(--night); color: var(--cream); }
.lost .also { margin: 10px 0 0; }
.lost .also a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 600; }
.lost-sign { display: block; width: 200px; height: 146px; margin: 6px 0 20px; background: url(assets/lost-sign.svg) left bottom/contain no-repeat; }

/* The last fire */
footer { position: relative; padding: 0 var(--pad) 26px; background: var(--grain-l) 0 0/512px 512px, var(--night); color: #d9d2c0; font-size: 15px; text-align: center; }
footer::before { content: ''; position: absolute; left: 0; right: 0; bottom: calc(100% - 1px); height: var(--tree-h); background: url(assets/edge-night.svg) center bottom/cover no-repeat; pointer-events: none; }
footer .camp { position: relative; display: block; height: 210px; margin: 0 calc(50% - 50vw) 8px; overflow-x: clip; overflow-y: visible; background: url(assets/foot.svg) center bottom/cover no-repeat; }
footer .camp::before { content: ''; position: absolute; left: 50%; bottom: 14px; width: 150px; height: 125px; margin-left: -75px; background: url(assets/logs.svg) center/contain no-repeat; }
footer .camp::after { content: ''; position: absolute; left: 0; right: 0; margin: 0 auto; bottom: -30px; width: min(620px, 100%); height: 170px; border-radius: 50%; background: radial-gradient(closest-side, rgba(217, 84, 43, .34), rgba(217, 84, 43, .14) 60%, transparent); pointer-events: none; }
footer .foot-fire { left: 50%; bottom: 14px; width: 150px; margin-left: -75px; }
footer nav { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; margin: 0 auto 10px; max-width: 460px; }
footer nav a { display: flex; align-items: center; justify-content: center; min-height: 48px; font: 600 15.5px/1.2 'Jost', 'Trebuchet MS', sans-serif; letter-spacing: .05em; color: var(--cream); text-decoration: none; }
footer nav a[aria-current="page"] { color: var(--sun); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: .3em; }
footer p { margin: 0; }
@media (hover: hover) and (pointer: fine) { a:hover { text-decoration-color: var(--sun); } footer nav a:hover { color: var(--sun); } .policy a:hover { color: var(--night); } }

/* One page leads into the next: a game's picture grows into its page. */
@view-transition { navigation: auto; }
::view-transition-group(*) { animation-duration: .55s; animation-timing-function: cubic-bezier(.16, 1, .3, 1); }
::view-transition-old(root), ::view-transition-new(root) { animation-duration: .3s; }

/* Wide screens. The poster is as tall as its picture at full width, but never taller than the window, so the whole scene is on screen
   at once on any wide screen. Each picture is then drawn at the poster's height from the middle out; on wider screens the scenery past its
   sides (see BLEED in art-poster.js) fills the rest instead of the picture stretching. The fires sit on the picture, measured from its middle. */
@media ${WIDE} {
  body { --hero-h: min(var(--h-wide, 50vw), var(--cap)); --art-w: calc(var(--hero-h) * var(--aw, 2)); }
  .poster { aspect-ratio: auto; height: var(--hero-h); }
  .poster .layer img { object-fit: cover; }
  .poster .layer.raster img { object-fit: contain; }
  .home .poster .fire, .page-game .poster .fire { left: calc(50% + (var(--fx-w) - .5) * var(--art-w)); top: calc(var(--fy-w) * 100%); width: calc(var(--fw-w) * var(--art-w)); }
  .sky span { background-size: auto var(--hero-h); }
}
@media (min-width: 900px) {
  /* the ridges and the footer grow with the window, up to a size that still looks like land rather than a wall */
  :root { --edge-h: max(180px, min(11.9vw, 270px)); --tree-h: max(150px, min(11.9vw, 270px)); --band-h: max(130px, min(9.4vw, 220px)); --gut: 130px; }
  body { font-size: 19px; }
  .lead { padding-top: 16px; padding-bottom: calc(var(--edge-h) + 46px); }
  .band, section.card { padding-bottom: calc(var(--edge-h) - 10px); }
  .marker { width: 44px; height: 64px; left: calc(var(--gut) * -1 + var(--gut) / 2 - 22px); top: 40px; }
  .hiker { width: 40px; height: 60px; background-size: 80px 60px; }
  .hiker[data-step="1"] { background-position: -40px 0; }
  .game-card { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); }
  .card-art { aspect-ratio: auto; min-height: 330px; }
  .card-text { padding: 26px 28px 28px; }
  .card-text h3 { font-size: clamp(40px, calc(((100cqi - 20px) / 2.3 - 60px) / (var(--len, 10) * .46)), 92px); }
  .stop { margin-bottom: 70px; }
  section.about { display: grid; grid-template-columns: 44% 1fr; column-gap: 6%; }
  .about > h2 { grid-column: 1; } .about > p { grid-column: 2; font-size: 21px; line-height: 1.55; align-self: end; }
  section.hello { display: grid; grid-template-columns: 44% 1fr; column-gap: 6%; padding-bottom: calc(var(--tree-h) - 20px) !important; }
  .hello > h2 { grid-column: 1; grid-row: 1 / span 3; } .hello > p { grid-column: 2; }
  .game-body > h1, .game-body > .tag, .game-body > .plate { float: left; clear: left; width: 44%; }
  .game-body > p:not(.tag), .game-body > ul, .game-body > .badge { margin-left: 50%; }
  .game-body > .badge { display: table; }
  .shot-strip { display: grid; grid-template-columns: repeat(4, 1fr); overflow: visible; margin: 22px 0 0; padding: 6px 0 10px; }
  .page-game .hero.game-bar a { font-size: 32px; }
  .policy { display: grid; grid-template-columns: 300px minmax(0, 1fr); column-gap: 44px; padding-bottom: calc(var(--tree-h) + 44px); }
  .policy > * { grid-column: 2; max-width: 66ch; }
  .policy > h1, .policy > .updated { grid-column: 1 / -1; max-width: none; }
  .policy > h2 { grid-column: 1; margin: 30px 0 0; }
  .policy > h2 + p, .policy > h2 + ul { margin-top: 34px; }
  .lost > .lost-sign { grid-column: 1; grid-row: 3 / span 3; width: 260px; height: 190px; margin: 30px 0 0; }
  footer .camp { height: max(290px, min(21.25vw, 440px)); }
  footer .camp::before { width: 210px; height: 175px; margin-left: -105px; bottom: 18px; }
  footer .foot-fire { bottom: 18px; width: 210px; margin-left: -105px; }
  footer nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 28px; max-width: none; }
}
@media (min-width: 1500px) { :root { --col: 1240px; } body { font-size: 20.5px; } .card h2, .policy h1, .games h2, .game-body h1 { font-size: 150px; } }
@media (min-width: 2000px) {
  .games { --edge: url(assets/edge-teal-wide.svg); } .about { --edge: url(assets/edge-cream-wide.svg); } .hello { --edge: url(assets/edge-rust-wide.svg); }
  .policy::before { background-image: url(assets/band-wide.svg); } footer::before { background-image: url(assets/edge-night-wide.svg); } footer .camp { background-image: url(assets/foot-wide.svg); }
}
/* Very wide screens (2560 and ultrawide): a wider column and bigger type, so the page doesn't shrink to a strip down the middle */
@media (min-width: 2200px) {
  :root { --col: 1480px; --gut: 150px; } body { font-size: 22.5px; }
  .card h2, .policy h1, .games h2, .game-body h1 { font-size: 172px; } .lead { font-size: 108px; }
  .card-text .line { font-size: 21px; } .tag { font-size: 16.5px; } .about > p { font-size: 23.5px; }
  .card-art { min-height: 400px; } .page-game .hero.game-bar a { font-size: 36px; } .page-game .hero.game-bar img { width: 52px; }
  .hero.slim a { font-size: 40px; } .hero.slim img { width: 62px; } .policy h2 { font-size: 38px; } footer { font-size: 16.5px; } footer nav a { font-size: 17px; }
  .lost > .lost-sign { width: 300px; height: 219px; }
}
/* Older iPhones (iOS 14 and earlier) don't know aspect-ratio. Without these sizes the poster and the fires would fold away to nothing. */
@supports not (aspect-ratio: 1 / 1) {
  .poster { height: var(--hero-h); }
  .home .poster .fire, .page-game .poster .fire { height: 0; padding-bottom: calc(var(--fw-p) * 5 / 6); }
  .page-game .poster .glow-spot { height: 0; padding-bottom: calc(var(--fw-p) / 2.4); }
  footer .foot-fire { height: 125px; }
  .postmark { height: 0; padding-bottom: 18.95%; }
  @media ${WIDE} {
    .home .poster .fire, .page-game .poster .fire { padding-bottom: calc(var(--fw-w) * var(--art-w) * 5 / 6); }
    .page-game .poster .glow-spot { padding-bottom: calc(var(--fw-w) * var(--art-w) / 2.4); }
  }
  @media (min-width: 900px) { footer .foot-fire { height: 175px; } }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
  .fire::after { opacity: 0; }
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
}
`;

function gameCSS(g, art) {
  const p = g.palette, a = `assets/games/${g.slug}/`, fw = art.wideFire, fp = art.phoneFire;
  return `
/* ${g.name}${g.sample ? ' (SAMPLE, review only)' : ''} */
.game-${g.slug} { --g-band: ${p.band}; --g-ink: ${p.ink}; --g-accent: ${p.accent}; --g-shade: ${p.shade}; --g-light: ${p.light}; --g-light-ink: ${p.lightInk}; --g-edge: url(${a}edge-band.svg); --g-edge-light: url(${a}edge-light.svg); }
@media (min-width: 2000px) { .game-${g.slug} { --g-edge: url(${a}edge-band-wide.svg); --g-edge-light: url(${a}edge-light-wide.svg); } }
.game-${g.slug} .marker { background-image: url(${a}marker.svg); }${g.sparks ? `
.page-${g.slug} { --spark-1: ${g.sparks[0]}; --spark-2: ${g.sparks[1]}; --spark-3: ${g.sparks[2]}; }` : ''}
.page-${g.slug} .sky-dusk { background-image: url(${a}sky-phone.svg); }
.page-${g.slug} .sky-night { background-image: url(${a}night-phone.svg); }
.page-${g.slug} .poster { --ar-phone: 824 / ${art.phoneH}; ${fp ? `--fx-p: ${pct(fp.left)}; --fy-p: ${pct(fp.top)}; --fw-p: ${pct(fp.width)}; --fx-w: ${frac4(fw.left)}; --fy-w: ${frac4(fw.top)}; --fw-w: ${frac4(fw.width)};` : ''} }
@media ${WIDE} { .page-${g.slug} .sky-dusk { background-image: url(${a}sky-wide.svg); } .page-${g.slug} .sky-night { background-image: url(${a}night-wide.svg); } }${art.flat ? `
/* a painted poster: on phones it starts below the header bar, and the band's edge only just overlaps it */
@media (max-width: 899px) { .page-${g.slug} .poster { margin-top: 70px; } .page-${g.slug} .game-body::before { height: 40px; } }
@media (min-width: 900px) { .page-${g.slug} .game-body::before { height: calc(var(--edge-h) * .4); } }` : ''}${g.css ? '\n' + g.css : ''}`;
}

/* ---------- pages ---------- */
/* Every page's head. `page.url` is the page's address on the live site, used by its canonical link, its share card and the sitemap, and
   `page.image` its 1200x630 share picture. A page with no url (the 404 page) gets noindex and no share card. Icons and files start from
   `base`, which is '/' on the 404 page because GitHub Pages shows it at whatever address was asked for. */
const iconLinks = base => `
  <link rel="icon" href="${base}favicon.ico" sizes="32x32">
  <link rel="icon" href="${base}assets/icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="${base}apple-touch-icon.png">`;
const shareTags = page => page.url ? `
  <link rel="canonical" href="${SITE}${page.url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Charting Ahead Games">
  <meta property="og:title" content="${attr(page.title)}">
  <meta property="og:description" content="${attr(page.desc)}">
  <meta property="og:url" content="${SITE}${page.url}">
  <meta property="og:image" content="${SITE}/${page.image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">` : `
  <meta name="robots" content="noindex">`;
const head = (title, desc, theme, base, page) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${attr(desc)}">
  <meta name="theme-color" content="${theme}">${shareTags(page)}${iconLinks(base)}
  <link rel="stylesheet" href="${base}style.css">
  <script src="${base}site.js" defer></script>
</head>`;
const footerFor = (base, current) => {
  let f = FOOTER.replace('<footer>', `<footer>\n    ${camp('Stoke the campfire')}`);
  f = f.replace(/ aria-current="page"/g, '');
  if (base) f = f.replace(/href="\.\/"/g, `href="${base}"`).replace(/href="(privacy|terms|cookies|refunds)\.html"/g, `href="${base}$1.html"`);
  if (current) f = f.replace(`href="${current}"`, `href="${current}" aria-current="page"`);
  return f;
};

function stopHTML(g) {
  return `<li class="stop game-${g.slug}" style="--len: ${g.name.length}">
        <span class="marker" aria-hidden="true"></span>
        <article class="game-card">
          <div class="card-art" style="view-transition-name: art-${g.slug}"><img src="assets/games/${g.slug}/${g._card ? g._card.file : 'card.svg'}"${g._card && g._card.file2x ? ` srcset="assets/games/${g.slug}/${g._card.file} ${g._card.w}w, assets/games/${g.slug}/${g._card.file2x} ${g._card.w * 2}w" sizes="(min-width: 2200px) 760px, (min-width: 900px) 640px, 94vw"` : ''} width="${g._card ? g._card.w : 1360}" height="${g._card ? g._card.h : 570}" alt="" decoding="async"><span class="postmark" aria-hidden="true"></span></div>
          <div class="card-text">
            <h3 style="view-transition-name: name-${g.slug}"><a href="${g.slug}/">${g.name}</a></h3>
            <p class="tag">${g.tag}</p>
            <p class="line">${g.line}</p>
            ${g.status ? `<p class="status">${g.status}</p>` : ''}
            <span class="go" aria-hidden="true">See the game</span>
          </div>${g.sample ? `\n          <span class="sample-stamp">${g.stamp || 'Sample'}</span>` : ''}
        </article>
      </li>`;
}
function homeHTML(studio) {
  const ft = studio.fire;
  // the share card keeps the live page's words; its picture is assets/share.jpg (share-home.jpg in this folder), the poster at 1200x630
  return `${head(HEAD.match(/<title>(.*?)<\/title>/)[1], HEAD.match(/<meta name="description" content="([^"]*)">/)[1], '#101f33', '', { url: '/', title: HEAD.match(/og:title" content="([^"]*)"/)[1], desc: HEAD.match(/og:description" content="([^"]*)"/)[1], image: 'assets/share.jpg' })}
<body class="home" style="--h-phone: 150.49vw; --h-wide: 50vw; --aw: 2">
  <a class="skip" href="#main">Skip to main content</a>
  <div class="sky" aria-hidden="true"><span class="sky-dusk"></span><span class="sky-night"></span></div>
  <header class="hero">
    <div class="poster" data-poster style="--ar-phone: 824 / 1240; --fx-p: ${pct(ft.phone.left)}; --fy-p: ${pct(ft.phone.top)}; --fw-p: ${pct(ft.phone.width)}; --fx-w: ${frac4(ft.wide.left)}; --fy-w: ${frac4(ft.wide.top)}; --fw-w: ${frac4(ft.wide.width)}">
      ${posterHTML('assets/hero/', POS, { title: .3, far: .2, mid: .13, near: .07, fore: 0 }, HERO_ALT)}
      <span class="fire" data-fire="Stoke the campfire"></span>
    </div>
  </header>
  <main id="main" tabindex="-1">
    ${H1}
    ${LEAD}

    <section class="band games" id="games" aria-labelledby="games-title" data-trail>
      <h2 id="games-title">Games</h2>
      <ol class="stops">
      ${GAMES.map(stopHTML).join('\n      ')}
      <li class="stop stop-next" aria-hidden="true"><span class="marker"></span><span class="next-sign"></span></li>
      </ol>
    </section>

    ${ABOUT}

    ${HELLO}
  </main>
  ${footerFor('', './')}
</body>
</html>
`;
}
function gameHTML(g, art) {
  let body;
  if (g.body === 'live-card') {
    // the live card, word for word: its heading becomes the page's main heading
    body = EMBER_CARD.replace(/^<section class="card">\s*/, '').replace(/\s*<\/section>$/, '').replace('<h2>Emberstead</h2>', `<h1 style="view-transition-name: name-${g.slug}">Emberstead</h1>`);
    if (g.plate) body = body.replace(/(<p class="tag">[^<]*<\/p>)/, `$1\n      <img class="plate" src="../assets/games/${g.slug}/feature.jpg"${g.plate2x ? ` srcset="../assets/games/${g.slug}/feature.jpg 720w, ../assets/games/${g.slug}/feature-2x.jpg 1440w" sizes="(min-width: 2200px) 650px, (min-width: 1500px) 545px, (min-width: 900px) 44vw, 92vw"` : ''} width="720" height="540" alt="">`);
  } else {
    body = `<h1 style="view-transition-name: name-${g.slug}">${g.name}</h1>\n      <p class="tag">${g.tag}</p>\n      ${g.sample ? `<span class="sample-stamp">${g.stamp || 'Sample'}</span>\n      ` : ''}${g.body.map(p => `<p>${p}</p>`).join('\n      ')}${g.status ? `\n      <span class="badge">${g.status}</span>` : ''}`;
  }
  // A game with screenshots gets a light band for them; without, the way back sits at the end of its own band.
  const back = `<p class="back"><a href="../#games">All games</a></p>`;
  if (!g.shots.length) body += `\n      ${back}`;
  const shots = g.shots.length ? `
    <section class="shots" aria-labelledby="shots-title">
      <h2 id="shots-title">Screenshots</h2>
      <ul class="shot-strip" tabindex="0" aria-labelledby="shots-title">
        ${g.shots.map(([f, cap, alt]) => `<li><figure><picture><source type="image/webp" srcset="../assets/games/${g.slug}/${f.replace('.png', '.webp')} 540w, ../assets/games/${g.slug}/${f.replace('.png', '-2x.webp')} 1080w" sizes="(min-width: 2200px) 350px, (min-width: 900px) 290px, 62vw"><img src="../assets/games/${g.slug}/${f.replace('.png', '.jpg')}" width="540" height="960" alt="${alt}" loading="lazy" decoding="async"></picture><figcaption>${cap}</figcaption></figure></li>`).join('\n        ')}
      </ul>
      ${back}
    </section>` : '';
  return `${head(g.title, g.description, g.theme, '../', { url: `/${g.slug}/`, title: g.name, desc: g.description, image: `assets/games/${g.slug}/share.jpg` })}
<body class="page-game page-${g.slug} game-${g.slug}" style="--h-phone: ${(art.phoneH / 8.24).toFixed(2)}vw; --h-wide: ${(art.wideH / 16).toFixed(2)}vw; --aw: ${(1600 / art.wideH).toFixed(4)}">
  <a class="skip" href="#main">Skip to main content</a>
  <div class="sky" aria-hidden="true"><span class="sky-dusk"></span><span class="sky-night"></span></div>
  <header class="hero slim game-bar">
    <a href="../"><img src="../assets/crest.svg" width="56" height="64" alt="">Charting Ahead Games</a>
  </header>
  <main id="main" tabindex="-1" class="game">
    <div class="poster" data-poster style="view-transition-name: art-${g.slug}">
      ${posterHTML(`../assets/games/${g.slug}/`, { phone: [824, art.phoneH], wide: [1600, art.wideH] }, art.speeds, null, art.ext)}${g.fireLabel ? `\n      <span class="${g.fireClass || 'fire'}" data-fire="${g.fireLabel}"></span>` : ''}
    </div>
    <div class="game-body">
      ${body}
    </div>${shots}
  </main>
  ${footerFor('../', null)}
</body>
</html>
`;
}
function legalHTML(p) {
  let h = read(p);
  h = h.replace('</head>', '  <script src="site.js" defer></script>\n</head>').replace(/<meta name="theme-color" content="[^"]*">/, '<meta name="theme-color" content="#101f33">');
  h = h.replace('<img src="assets/icon.png" width="44" height="44" alt="">', '<img src="assets/crest.svg" width="56" height="64" alt="">');
  h = h.replace(/<footer>[\s\S]*?<\/footer>/, m => m.replace('<footer>', `<footer>\n    ${camp('Stoke the campfire')}`));
  // the share card (the studio's picture) and the full icon set go where the live page has its one icon line
  const icon = /^ *<link rel="icon" href="assets\/icon\.svg" type="image\/svg\+xml">(\r?\n)/m, m = h.match(icon);
  if (!m) throw new Error(`${p}.html: its icon line changed, so the share card and icons can't be added`);
  const t = h.match(/<title>(.*?)<\/title>/)[1], d = h.match(/<meta name="description" content="([^"]*)">/)[1];
  h = h.replace(icon, () => (shareTags({ url: `/${p}.html`, title: t, desc: d, image: 'assets/share.jpg' }) + iconLinks('')).slice(1).replace(/\n/g, m[1]) + m[1]);
  return h;
}
/* The page GitHub Pages shows for any address that doesn't exist, at that address, so every link and file in it starts from the site's root. */
function notFoundHTML() {
  return `${head('Page not found · Charting Ahead Games', 'This page isn’t on the map. Head back to the trailhead.', '#101f33', '/', {})}
<body>
  <a class="skip" href="#main">Skip to main content</a>
  <header class="hero slim">
    <a href="/"><img src="/assets/crest.svg" width="56" height="64" alt="">Charting Ahead Games</a>
  </header>
  <main id="main" class="policy lost" tabindex="-1">
    <h1>Off the trail</h1>
    <p class="updated">Page not found</p>
    <span class="lost-sign" aria-hidden="true"></span>
    <p>There’s no page at this address. It may have moved, or the link may have a typo.</p>
    <p class="back"><a href="/">Back to the trailhead</a></p>
    <p class="also"><a href="/#games">See the games</a></p>
  </main>
  ${footerFor('/', null)}
</body>
</html>
`;
}
// favicon.ico holding PNG pictures (every browser since 2007 reads these): [[size, png], ...]
function ico(pngs) {
  const dir = Buffer.alloc(6 + 16 * pngs.length); dir.writeUInt16LE(1, 2); dir.writeUInt16LE(pngs.length, 4);
  let at = dir.length;
  pngs.forEach(([s, png], i) => { const e = 6 + 16 * i; dir[e] = dir[e + 1] = s >= 256 ? 0 : s; dir.writeUInt16LE(1, e + 4); dir.writeUInt16LE(32, e + 6); dir.writeUInt32LE(png.length, e + 8); dir.writeUInt32LE(at, e + 12); at += png.length; });
  return Buffer.concat([dir, ...pngs.map(([, png]) => png)]);
}
/* Each game's share picture: its own page's poster at 1200x630, without the header bar, drawn the way the page first opens. */
async function shareCards(games) {
  const site = await require('./serve').serve(OUT), b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = await ctx.newPage();
  for (const g of games) {
    await p.goto(`${site.base}/${g.slug}/`, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.addStyleTag({ content: '.hero.game-bar, .skip { display: none !important; } body { --hero-h: 630px !important; }' }); await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, 'assets', 'games', g.slug, 'share.jpg'), type: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  }
  await b.close(); site.close();
}

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
  const as = path.join(OUT, 'assets');
  // the studio frame: v1's ridges, crest, flames and footer, plus the new layered poster and trail pieces
  A.build(as); for (const f of ['hero-wide.svg', 'hero-phone.svg', 'sparks.svg']) fs.rmSync(path.join(as, f), { force: true });
  A.setBleed(BLEED_POSTER); const studio = { wide: T.studioLayers(A.wide) }; A.setBleed(0); studio.phone = T.studioLayers(A.tall);
  for (const [size, ly] of Object.entries(studio)) for (const [k, s] of Object.entries(ly)) if (typeof s === 'string' && k !== 'sky' && k !== 'night') L.save(path.join(as, 'hero', `${k}-${size}.svg`), s);
  for (const [size, ly] of Object.entries(studio)) { L.save(path.join(as, `sky-${size}.svg`), ly.sky); L.save(path.join(as, `night-${size}.svg`), ly.night); }
  // the band edges again with land past their sides, for screens over 2000 wide (after the poster, so its lettering ids stay as they were)
  { const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'edges-')); A.setBleed(BLEED_EDGE); A.build(tmp); A.setBleed(0);
    for (const f of EDGE_FILES) fs.copyFileSync(path.join(tmp, f), path.join(as, f.replace('.svg', '-wide.svg'))); fs.rmSync(tmp, { recursive: true, force: true }); }
  studio.fire = { wide: fireAt(...A.wide.fire, 1600, 800), phone: fireAt(...A.tall.fire, 824, 1240) };
  const parts = { 'hiker.svg': T.hiker(), 'marker.svg': T.marker(A.SUN, A.NIGHT), 'next.svg': T.nextSign(), 'postmark.svg': T.postmark(A.CREAM), 'lost-sign.svg': T.lostSign() };
  for (const [k, v] of Object.entries(parts)) L.save(path.join(as, k), v);
  const GRAIN = [['strong', [.96, .92, .82], .2, 4], ['light', [.96, .92, .82], .055, 4], ['dark', [.06, .12, .2], .07, 7]];
  await paint(GRAIN.flatMap(([k, rgb, op, seed]) => [['', 1], ['-mid', GRAIN_MID], ['-lo', GRAIN_LO]].map(([sfx, f]) => ({ svg: grain(rgb, +(op * f).toFixed(4), seed), w: 512, h: 512, type: 'png', alpha: true, out: path.join(as, `grain-${k}${sfx}.png`) }))));
  // each game: its poster layers, card picture, band edges, marker, screenshots
  let css = CSS + `.home .sky-dusk { background-image: url(assets/sky-phone.svg); } .home .sky-night { background-image: url(assets/night-phone.svg); }\n@media ${WIDE} { .home .sky-dusk { background-image: url(assets/sky-wide.svg); } .home .sky-night { background-image: url(assets/night-wide.svg); } }\n`;
  const webp = [];
  for (const g of GAMES) {
    const M = typeof g.art === 'string' ? require(g.art) : g.art, dir = path.join(as, 'games', g.slug);
    A.setBleed(BLEED_POSTER); const wl = M.layers(M.wide); A.setBleed(0); const pl = M.layers(M.tall);
    let art;
    if (M.raster) {
      // a painted poster: one picture, with the fixed sky behind it drawn as usual
      for (const [size, ly] of [['wide', wl], ['phone', pl]]) for (const k of ['sky', 'night']) if (ly[k]) L.save(path.join(dir, `${k}-${size}.svg`), ly[k]);
      const R = M.raster; fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(R.wide, path.join(dir, `fore-wide.${R.ext}`)); fs.copyFileSync(R.phone, path.join(dir, `fore-phone.${R.ext}`)); fs.copyFileSync(R.card, path.join(dir, `card.${R.ext}`));
      g._card = { file: `card.${R.ext}`, w: R.cardSize[0], h: R.cardSize[1] };
      art = { flat: true, speeds: { fore: 0 }, ext: R.ext, wideH: Math.round(1600 * R.wideSize[1] / R.wideSize[0]), phoneH: Math.round(824 * R.phoneSize[1] / R.phoneSize[0]) };
    } else {
      for (const [size, ly] of [['wide', wl], ['phone', pl]]) for (const k of ['sky', 'night', 'far', 'mid', 'near', 'fore', 'snow']) if (typeof ly[k] === 'string') L.save(path.join(dir, `${k}-${size}.svg`), ly[k]);
      const ext = {}; for (const [k, f] of Object.entries(M.rasterLayers || {})) { fs.mkdirSync(dir, { recursive: true }); const e = path.extname(f.wide).slice(1); ext[k] = e;
        for (const s of ['wide', 'phone']) for (const x of (e === 'webp' ? SCALES : [1])) fs.copyFileSync(scaled(f[s], x), path.join(dir, scaled(`${k}-${s}.${e}`, x)));
        if (e === 'webp') for (const s of ['wide', 'phone']) webp.push([f[s], path.join(dir, `${k}-${s}.png`)]); }
      if (M.cardRaster) { const e = path.extname(M.cardRaster.file).slice(1); fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(M.cardRaster.file, path.join(dir, `card.${e}`)); g._card = { file: `card.${e}`, w: M.cardRaster.w, h: M.cardRaster.h };
        if (M.cardRaster.file2x) { fs.copyFileSync(M.cardRaster.file2x, path.join(dir, `card-2x.${e}`)); g._card.file2x = `card-2x.${e}`; } } else L.save(path.join(dir, 'card.svg'), M.card());
      art = { ext, speeds: M.speeds || Object.fromEntries([['far', .2], ['mid', .13], ['near', .07], ['fore', 0], ['snow', -.1]].filter(([k]) => wl[k])), wideFire: wl.fire, phoneFire: pl.fire, wideH: M.wide.H || 800, phoneH: M.tall.H || 1040 };
    }
    A.setBleed(BLEED_EDGE); const ew = M.edges(); A.setBleed(0); L.save(path.join(dir, 'edge-band-wide.svg'), ew.band); L.save(path.join(dir, 'edge-light-wide.svg'), ew.light);
    const e = M.edges(); L.save(path.join(dir, 'edge-band.svg'), e.band); L.save(path.join(dir, 'edge-light.svg'), e.light);
    L.save(path.join(dir, 'marker.svg'), T.marker(g.palette.band, g.palette.accent));
    if (g.plate) await crop(path.join(BRAND, g.plate), path.join(dir, 'feature.jpg'), [410, 28, 600, 450], [720, 540]);
    if (g.plate2x) fs.copyFileSync(path.join(__dirname, g.plate2x), path.join(dir, 'feature-2x.jpg'));
    for (const [f] of g.shots) { for (const e of ['.webp', '.jpg']) webp.push([path.join(STORE, f), path.join(dir, f.replace('.png', e)), 540, 960]); webp.push([path.join(STORE, f), path.join(dir, f.replace('.png', '-2x.webp')), 1080, 1920]); }
    css += gameCSS(g, art) + '\n';
    save(`${g.slug}/index.html`, gameHTML(g, art));
  }
  if (webp.length) await toWebp(webp);
  if (SAMPLE) css += `\n/* SAMPLE build only */\n.sample-stamp { position: absolute; z-index: 7; left: 18px; top: 18px; padding: 4px 14px 2px; border: 4px solid #e0302a; background: #fff; color: #c41f1a; font: 400 26px/1.05 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .08em; text-transform: uppercase; transform: rotate(-4deg); pointer-events: none; white-space: nowrap; font-size: clamp(17px, 4.6vw, 26px); }\n.page-game .sample-stamp { position: relative; display: inline-block; left: auto; top: auto; margin: 14px 0 22px; }\n@media (min-width: 900px) { .game-body > .sample-stamp { float: left; clear: left; } }\n`;
  // fonts, with their licences
  const fontCss = [];
  for (const f of [{ pkg: 'league-gothic', family: 'League Gothic', files: ['latin-400-normal'] }, { pkg: 'jost', family: 'Jost', files: ['latin-400-normal', 'latin-600-normal'] }]) {
    const src = path.join(L.VENDOR, 'node_modules/@fontsource', f.pkg); fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });
    for (const v of f.files) { const file = `${f.pkg}-${v}.woff2`; fs.copyFileSync(path.join(src, 'files', file), path.join(OUT, 'fonts', file)); const [, w, st] = v.match(/latin-(\d+)-(\w+)/); fontCss.push(`@font-face{font-family:'${f.family}';src:url(fonts/${file}) format('woff2');font-weight:${w};font-style:${st};font-display:swap}`); }
    fs.writeFileSync(path.join(OUT, 'fonts', `LICENSE-${f.pkg}.txt`), fs.readFileSync(path.join(src, 'LICENSE'), 'utf8'));
  }
  save('style.css', `/* The Trailhead v2: one stylesheet for the whole site. */\n${fontCss.join('\n')}\n${require('./old-safari').oldSafari(css)}`);
  fs.copyFileSync(path.join(__dirname, 'site.js'), path.join(OUT, 'site.js'));
  for (const f of ['assets/icon.svg', 'assets/icon.png']) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
  save('index.html', homeHTML(studio));
  for (const p of LEGAL) save(`${p}.html`, legalHTML(p));
  save('404.html', notFoundHTML());
  // robots.txt and the sitemap: every page with an address on the live site. A new game's page joins it from games.js.
  const urls = ['/', ...GAMES.filter(g => !g.sample).map(g => `/${g.slug}/`), ...LEGAL.map(p => `/${p}.html`)];
  save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  save('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  // icons, drawn from icon.svg: favicon.ico (16, 32 and 48, for browsers that can't show an SVG icon) and the 180-pixel iPhone home-screen icon
  const iconSvg = fs.readFileSync(path.join(ROOT, 'assets', 'icon.svg'), 'utf8'), sized = s => iconSvg.replace(/<svg([^>]*?) width="512" height="512"/, `<svg$1 width="${s}" height="${s}"`);
  if (sized(1) === iconSvg) throw new Error('icon.svg is no longer drawn 512 square: update the icon step');
  const tmpI = fs.mkdtempSync(path.join(require('os').tmpdir(), 'icons-'));
  await paint([16, 32, 48, 180].map(s => ({ svg: sized(s), w: s, h: s, type: 'png', out: path.join(tmpI, `${s}.png`) })));
  fs.copyFileSync(path.join(tmpI, '180.png'), path.join(OUT, 'apple-touch-icon.png'));
  fs.writeFileSync(path.join(OUT, 'favicon.ico'), ico([16, 32, 48].map(s => [s, fs.readFileSync(path.join(tmpI, `${s}.png`))])));
  fs.rmSync(tmpI, { recursive: true, force: true });
  // share pictures: the studio's (the live one, kept as it is) and one per game
  fs.copyFileSync(path.join(__dirname, 'share-home.jpg'), path.join(as, 'share.jpg'));
  await shareCards(GAMES);
  console.log('built trailhead v2' + (SAMPLE ? ' with the SAMPLE game' : '') + ' into ' + OUT);
})();
