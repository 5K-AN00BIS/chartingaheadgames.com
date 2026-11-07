// Concept A, The Sea Chart: the whole site is one hand-engraved sheet. The route leaves the campfire and runs down the page past every section.
const path = require('path');
const art = require('./art-chart'), { paint, crop } = require('./raster');
const BRAND = process.env.BRAND;

const paper = `<svg xmlns='http://www.w3.org/2000/svg' width='1024' height='1024'>
<filter id='a' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.0059' numOctaves='5' seed='8' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .55  0 0 0 0 .39  0 0 0 0 .17  1.5 0 0 0 -.6'/></filter>
<filter id='b' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.03 .19' numOctaves='3' seed='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .36  0 0 0 0 .18  .75 0 0 0 -.32'/></filter>
<filter id='c' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' seed='5' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .32  0 0 0 0 .22  0 0 0 0 .1  .55 0 0 0 -.25'/></filter>
<filter id='d' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.05' numOctaves='3' seed='14' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .48  0 0 0 0 .27  0 0 0 0 .08  3.6 0 0 0 -2.2'/></filter>
<rect width='1024' height='1024' fill='#f4ead3'/><rect width='1024' height='1024' filter='url(#a)' opacity='.2'/><rect width='1024' height='1024' filter='url(#b)' opacity='.22'/><rect width='1024' height='1024' filter='url(#d)' opacity='.07'/><rect width='1024' height='1024' filter='url(#c)' opacity='.34'/></svg>`;

const css = `
:root {
  --ink: #2a1b10; --ink-soft: #5a4128; --red: #7f230e; --blue: #1f4563; --vellum: #f0e4c8; --wash: #d8c084;
  --gutter: 44px; --frame: 10px;
}
* { box-sizing: border-box; }
html { background: var(--vellum); -webkit-text-size-adjust: 100%; }
body {
  position: relative; margin: 0; min-height: 100vh; overflow-x: clip; isolation: isolate;
  background: url(assets/rhumbs.svg) 50% 0/480px 480px, url(assets/paper.jpg) 0 0/1024px 1024px;
  color: var(--ink); font: 400 17.5px/1.68 'Libre Caslon Text', Georgia, 'Times New Roman', serif;
  font-variant-numeric: oldstyle-nums;
}
/* The neatline: the graduated frame round a chart. It runs the whole height of the sheet. */
body::before {
  content: ''; position: absolute; inset: 6px; z-index: 5; pointer-events: none;
  background: url(assets/neat-v.svg) left top/var(--frame) auto repeat-y, url(assets/neat-v.svg) right top/var(--frame) auto repeat-y;
  border-top: 1.5px solid var(--ink); border-bottom: 1.5px solid var(--ink);
  transform: none;
}
body::after { /* the folds the sheet has picked up over the years */
  content: ''; position: absolute; inset: 0; z-index: 4; pointer-events: none; mix-blend-mode: multiply;
  background:
    linear-gradient(90deg, transparent calc(33.3% - 1px), rgba(112,78,34,.22) calc(33.3% - 1px), rgba(112,78,34,.05) calc(33.3% + 2px), transparent calc(33.3% + 7px)),
    linear-gradient(90deg, transparent calc(66.6% - 7px), rgba(112,78,34,.05) calc(66.6% - 2px), rgba(112,78,34,.2) calc(66.6% + 1px), transparent calc(66.6% + 1px)),
    radial-gradient(120% 60% at 50% 0, transparent 60%, rgba(120,84,36,.08) 100%);
}
a { color: var(--blue); overflow-wrap: anywhere; text-decoration-thickness: 1px; text-underline-offset: .18em; transition: color .16s ease-out, text-underline-offset .16s ease-out; }
@media (hover: hover) and (pointer: fine) { a:hover { color: var(--red); text-underline-offset: .28em; } }
::selection { background: #8f2a14; color: #fff6e6; }

/* Keyboard and screen reader help */
a:focus-visible { outline: 3px solid var(--blue); outline-offset: 3px; border-radius: 2px; }
main:focus { outline: none; }
.skip { position: absolute; left: 22px; top: -80px; z-index: 10; padding: 10px 16px; background: var(--ink); color: #f6ecd2; font-weight: 700; border-radius: 3px; }
.skip:focus, .skip:hover { top: 16px; color: #f6ecd2; }
.skip:focus-visible { outline-color: var(--red); }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }

/* The chart itself */
.hero { position: relative; margin: 0; }
.hero img { display: block; width: 100%; height: auto; mix-blend-mode: multiply; -webkit-mask-image: linear-gradient(#000 90%, transparent 100%); mask-image: linear-gradient(#000 90%, transparent 100%); }
.hero .needle { position: absolute; left: 72.33%; top: 65.3%; width: 33%; aspect-ratio: 1; margin-left: -16.5%; margin-top: -16.5%; background: url(assets/needle.svg) center/contain no-repeat; transform-origin: 50% 50%; animation: settle 2.6s cubic-bezier(.16, 1, .3, 1) .3s both; pointer-events: none; }
@keyframes settle { 0% { transform: rotate(-54deg); } 34% { transform: rotate(17deg); } 58% { transform: rotate(-7deg); } 78% { transform: rotate(2.5deg); } 100% { transform: rotate(0); } }

main { position: relative; max-width: 1000px; margin: 0 auto; padding: 26px 24px 40px calc(var(--gutter) + 12px); }
/* The route: it leaves the campfire on the chart and runs down the sheet past every section, then off the bottom edge. */
.route { position: absolute; z-index: 1; left: 22px; top: calc(116.5vw + 16px); bottom: 0; width: 34px; background: url(assets/route.svg) 0 0/34px 512px repeat-y; pointer-events: none; }
body:has(.policy) .route { top: 76px; }
.lead { font: 400 31px/1.22 'IM Fell Double Pica', Georgia, serif; font-style: italic; color: var(--ink); text-align: left; margin: 0 0 8px; max-width: 18em; text-wrap: balance; }
.card { position: relative; display: flex; flex-direction: column; padding: 34px 0 30px; }
.card + .card::before { content: ''; display: block; height: 28px; margin: -8px 0 28px; background: url(assets/swell.svg) left center/min(100%, 520px) 28px no-repeat; }
.card h2 { position: relative; margin: 0; font: 400 42px/1.1 'IM Fell Double Pica', Georgia, serif; font-style: italic; color: var(--ink); }
.card h2::before, .policy h2::before { content: ''; position: absolute; left: calc(var(--gutter) * -1 - 7px); top: .08em; width: 36px; height: 36px; background: url(assets/waypoint.svg) center/contain no-repeat; }
.tag { margin: 6px 0 14px; font: 400 19px/1.3 'IM Fell English SC', Georgia, serif; letter-spacing: .05em; color: var(--red); }
.card p { margin: 0 0 12px; max-width: 62ch; }
.card ul { list-style: none; margin: 14px 0 0; padding: 0; max-width: 60ch; }
.card li, .policy li { position: relative; margin: 7px 0; padding-left: 24px; }
.card li::before, .policy li::before { content: ''; position: absolute; left: 0; top: .5em; width: 13px; height: 13px; background: url(assets/bullet.svg) center/contain no-repeat; }
.badge { display: inline-block; align-self: flex-start; justify-self: start; margin-top: 22px; padding: 7px 18px 6px; border: 2px solid var(--red); outline: 1px solid var(--red); outline-offset: 2px; border-radius: 3px; color: var(--red); font: 400 19px/1.3 'IM Fell English SC', Georgia, serif; letter-spacing: .04em; transform: rotate(-1.6deg); transform-origin: left center; }
.plate { display: block; width: 100%; height: auto; margin: 14px 0 20px; padding: 7px; background: #fbf4e2; border: 1px solid var(--ink); outline: 1px solid var(--ink); outline-offset: 3px; box-shadow: 0 4px 12px rgba(70,44,14,.28); }
.note { display: block; order: 5; align-self: flex-end; width: 164px; height: auto; margin: 6px 0 0; mix-blend-mode: multiply; }

/* The policy pages: sailing directions on the same sheet */
.hero.slim { margin: 0; padding: 26px 24px 0 calc(var(--gutter) + 12px); max-width: 1000px; margin-inline: auto; text-align: left; }
.hero.slim a { display: inline-flex; align-items: center; gap: 12px; min-height: 48px; color: var(--ink); text-decoration: none; font: 400 21px/1.2 'IM Fell English SC', Georgia, serif; letter-spacing: .04em; }
.hero.slim img { width: 46px; height: 46px; mix-blend-mode: normal; }
.policy { max-width: 1000px; padding-top: 6px; }
.policy > * { max-width: 66ch; }
.policy h1 { font: 400 clamp(40px, 7vw, 58px)/1.08 'IM Fell Double Pica', Georgia, serif; font-style: italic; margin: 18px 0 4px; }
.policy .updated { margin: 0 0 22px; font-style: italic; color: var(--ink-soft); }
.policy .updated + p::first-letter { float: left; font: 400 4.05em/.78 'IM Fell Double Pica', Georgia, serif; padding: .06em .04em 0 0; color: var(--red); }
.policy h2 { position: relative; margin: 38px 0 6px; font: 400 25px/1.2 'IM Fell Double Pica', Georgia, serif; color: var(--ink); }
.policy h2::before { top: -.08em; left: calc(var(--gutter) * -1 - 7px); width: 34px; height: 34px; }
.policy p { margin: 0 0 12px; }
.policy ul { list-style: none; margin: 8px 0 14px; padding: 0; }
.policy strong { font-weight: 700; }

footer { position: relative; z-index: 1; padding: 16px 24px 34px calc(var(--gutter) + 12px); max-width: 1000px; margin: 0 auto; color: var(--ink-soft); font-size: 15px; }
footer::before { content: ''; display: block; height: 34px; max-width: 460px; margin-bottom: 12px; background: url(assets/scale.svg) left center/contain no-repeat; }
footer nav { display: grid; grid-template-columns: 1fr 1fr; gap: 0 18px; margin-bottom: 10px; }
footer nav a { display: flex; align-items: center; min-height: 48px; font: 400 19px/1.2 'IM Fell English SC', Georgia, serif; color: var(--ink); text-decoration: none; }
footer nav a[aria-current="page"] { color: var(--red); }
footer nav a[aria-current="page"]::before { content: ''; width: 13px; height: 13px; margin-right: 7px; background: url(assets/bullet.svg) center/contain no-repeat; }
footer p { margin: 0; }

@media (min-width: 900px) {
  :root { --gutter: 66px; --frame: 14px; }
  body::before { inset: 10px; }
  .hero .needle { left: 84.5%; top: 54.68%; width: 19%; margin-left: -9.5%; margin-top: -9.5%; }
  main, .hero.slim, footer { margin-left: calc(15.5vw - 55px); margin-right: auto; }
  main { padding-left: calc(var(--gutter) + 30px); padding-right: 48px; }
  .route { left: calc(15.5vw - 17px); top: calc(37.75vw + 16px); }
  body:has(.policy) .route { top: 88px; }
  main { padding-top: 34px; }
  .lead { font-size: 44px; }
  .card { display: grid; grid-template-columns: minmax(0, 1fr) 340px; column-gap: 48px; align-content: start; }
  .card > * { grid-column: 1; }
  .card + .card::before { grid-column: 1 / -1; }
  .card h2 { font-size: 52px; }
  .plate { grid-column: 2; grid-row: 1 / span 7; margin: 12px 0 0; transform: rotate(1.1deg); }
  .card + .card .plate { grid-row: 2 / span 7; }
  .note { grid-column: 2; grid-row: 2 / span 5; width: 270px; margin: 0 0 0 auto; align-self: start; }
  .hero.slim { padding-left: calc(var(--gutter) + 30px); padding-right: 48px; padding-top: 34px; }
  footer { padding-left: calc(var(--gutter) + 30px); padding-right: 48px; }
  footer nav { display: flex; flex-wrap: wrap; gap: 0 26px; }
}
@media (min-width: 1260px) { body:has(.policy) { background: url(assets/rose-faint.svg) right -214px top 40px/470px 470px no-repeat, url(assets/rhumbs.svg) 50% 0/480px 480px, url(assets/paper.jpg) 0 0/1024px 1024px; } }
@media (min-width: 1500px) { main, .hero.slim, footer { max-width: 1120px; } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
`;

function page(html, p) {
  html = html.replace('<body>', '<body>\n  <span class="route" aria-hidden="true"></span>');
  if (p === 'index') {
    html = html.replace(/<picture>[\s\S]*?<\/picture>/, `<picture>
      <source media="(min-width: 900px)" srcset="assets/hero-wide.svg" width="1600" height="790">
      <img src="assets/hero-phone.svg" width="824" height="1210" alt="Charting Ahead Games: a dotted trail leaves a campfire and becomes an ember route rising across an engraved sea chart toward a guiding star.">
    </picture>
    <span class="needle" aria-hidden="true"></span>`);
    html = html.replace('<h2>Emberstead</h2>', '<h2>Emberstead</h2>\n      <img class="plate" src="assets/emberstead.jpg" width="720" height="540" alt="">');
    html = html.replace('<h2>About</h2>', '<h2>About</h2>\n      <img class="note" src="assets/quill.svg" width="340" height="330" alt="">');
    html = html.replace('<h2>Say hello</h2>', '<h2>Say hello</h2>\n      <img class="note" src="assets/bottle.svg" width="340" height="240" alt="">');
  } else {
    html = html.replace('<img src="assets/icon.png" width="44" height="44" alt="">', '<img src="assets/emblem.svg" width="46" height="46" alt="">');
  }
  return html;
}
async function makeArt(dir) {
  art.build(dir);
  await paint([{ svg: paper, w: 1024, h: 1024, type: 'jpeg', q: .74, out: path.join(dir, 'paper.jpg') }]);
  await crop(path.join(BRAND, 'emberstead-feature-1024x500.jpg'), path.join(dir, 'emberstead.jpg'), [410, 28, 600, 450], [720, 540]);
}
module.exports = {
  name: 'The Sea Chart', theme: '#f0e4c8', css, page, art: makeArt,
  fonts: [
    { pkg: 'im-fell-double-pica', family: 'IM Fell Double Pica', files: ['latin-400-normal', 'latin-400-italic'], notice: 'Copyright (c) 2007 Igino Marini (www.iginomarini.com), with Reserved Font Name IM FELL.' },
    { pkg: 'im-fell-english-sc', family: 'IM Fell English SC', files: ['latin-400-normal'], notice: 'Copyright (c) 2007 Igino Marini (www.iginomarini.com), with Reserved Font Name IM FELL.' },
    { pkg: 'libre-caslon-text', family: 'Libre Caslon Text', files: ['latin-400-normal', 'latin-400-italic', 'latin-700-normal'] },
  ],
};
