// Concept B, The Trailhead: a screen-printed park poster you walk down. Each section is another ridge; each new game adds one.
const path = require('path');
const art = require('./art-poster'), { paint, crop } = require('./raster');
const BRAND = process.env.BRAND;

// Ink texture: pinholes and dry patches left by the screen, on transparent tiles laid over the flat colour.
const grain = (rgb, op, seed) => `<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512'><filter id='g' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.86' numOctaves='2' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${rgb[0]}  0 0 0 0 ${rgb[1]}  0 0 0 0 ${rgb[2]}  0 0 0 10 -6.4'/></filter><filter id='h' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.02 .05' numOctaves='3' seed='${seed + 3}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${rgb[0]}  0 0 0 0 ${rgb[1]}  0 0 0 0 ${rgb[2]}  0 0 0 3 -1.7'/></filter><mask id='m'><rect width='512' height='512' fill='#fff'/><rect width='512' height='512' filter='url(#h)' opacity='.8'/></mask><rect width='512' height='512' filter='url(#g)' opacity='${op}'/></svg>`;

const css = `
:root {
  --night: #101f33; --teal: #1a4f53; --pine: #12383a; --ember: #d9542b; --sun: #f3b53f; --cream: #f6ead0; --rust: #96311a; --dusk: #1b3a52;
  --col: 1040px; --pad: max(20px, calc(50% - var(--col) / 2)); --edge-h: 130px; --tree-h: 110px; --band-h: 96px;
}
* { box-sizing: border-box; }
html { background: var(--night); -webkit-text-size-adjust: 100%; }
body { margin: 0; min-height: 100vh; background: var(--night); color: var(--cream); font: 400 18.5px/1.6 'Jost', 'Trebuchet MS', system-ui, sans-serif; overflow-x: clip; }
a { color: inherit; overflow-wrap: anywhere; text-decoration-thickness: 2px; text-underline-offset: .16em; transition: color .16s ease-out, text-decoration-color .16s ease-out; }
::selection { background: var(--sun); color: var(--night); }

/* Keyboard and screen reader help */
a:focus-visible { outline: 3px solid var(--sun); outline-offset: 3px; border-radius: 2px; }
.policy a:focus-visible { outline-color: var(--rust); }
main:focus { outline: none; }
.skip { position: absolute; left: 16px; top: -80px; z-index: 10; padding: 10px 16px; background: var(--sun); color: var(--night); font-weight: 600; }
.skip:focus, .skip:hover { top: 12px; color: var(--night); }
.skip:focus-visible { outline-color: var(--cream); }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }

/* The poster */
.hero { position: relative; overflow: hidden; }
.hero::after { content: ''; position: absolute; inset: 0; background: url(assets/grain-strong.png) 0 0/512px 512px; pointer-events: none; }
.hero picture, .hero img { display: block; width: 100%; height: auto; }
.fire { position: absolute; display: block; pointer-events: none; }
.fire::before, .fire::after { content: ''; position: absolute; inset: 0; background: url(assets/flame-a.svg) center/contain no-repeat; }
.fire::after { background-image: url(assets/flame-b.svg); opacity: 0; animation: flame-b .9s steps(1) infinite; }
.fire::before { animation: flame-a .9s steps(1) infinite; }
@keyframes flame-a { 0% { opacity: 1; } 50% { opacity: 0; } 100% { opacity: 0; } }
@keyframes flame-b { 0% { opacity: 0; } 50% { opacity: 1; } 100% { opacity: 1; } }
.hero .fire { width: 16.5%; aspect-ratio: 6 / 5; left: 18.96%; top: 84.7%; }
.sparks { position: absolute; left: 62%; top: 2%; width: 34%; aspect-ratio: 2; background: url(assets/sparks.svg) center/contain no-repeat; animation: twinkle 5.2s ease-in-out infinite alternate; pointer-events: none; }
@keyframes twinkle { from { opacity: .25; } to { opacity: 1; } }

main { position: relative; background: url(assets/grain-light.png) 0 0/512px 512px, var(--night); }
.lead { margin: 0; padding: 26px var(--pad) calc(var(--edge-h) + 34px); font: 400 clamp(46px, 7.6vw, 92px)/1.0 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .005em; color: var(--cream); text-wrap: balance; max-width: none; }

section.card { position: relative; display: flow-root; padding: 18px var(--pad) calc(var(--edge-h) - 12px); }
section.card::before, section.card::after { content: ''; position: absolute; left: 0; right: 0; bottom: calc(100% - 1px); height: var(--edge-h); background: center bottom/cover no-repeat; pointer-events: none; }
section.card::after { background: url(assets/grain-light.png) 0 0/512px 512px; -webkit-mask: var(--edge) center bottom/cover no-repeat; mask: var(--edge) center bottom/cover no-repeat; }
section.card:nth-of-type(2)::after { background-image: url(assets/grain-dark.png); }
section.card:nth-of-type(1) { background: url(assets/grain-light.png) 0 0/512px 512px, var(--teal); color: var(--cream); }
section.card:nth-of-type(1) { --edge: url(assets/edge-teal.svg); }
section.card:nth-of-type(1)::before { background-image: var(--edge); }
section.card:nth-of-type(2) { background: url(assets/grain-dark.png) 0 0/512px 512px, var(--cream); color: var(--night); }
section.card:nth-of-type(2) { --edge: url(assets/edge-cream.svg); }
section.card:nth-of-type(2)::before { background-image: var(--edge); }
section.card:nth-of-type(3) { background: url(assets/grain-light.png) 0 0/512px 512px, var(--rust); color: var(--cream); padding-bottom: calc(var(--tree-h) - 10px); }
section.card:nth-of-type(3) { --edge: url(assets/edge-rust.svg); }
section.card:nth-of-type(3)::before { background-image: var(--edge); }
.card h2 { margin: 0 0 2px; font: 400 clamp(76px, 15vw, 132px)/.94 'League Gothic', 'Arial Narrow', Impact, sans-serif; text-transform: uppercase; letter-spacing: .01em; text-shadow: 3px 4px 0 var(--shade, var(--ember)); }
section.card:nth-of-type(2) h2 { --shade: var(--sun); color: var(--night); }
section.card:nth-of-type(3) h2 { --shade: var(--night); }
.tag { margin: 8px 0 18px; font: 600 15px/1.3 'Jost', 'Trebuchet MS', sans-serif; letter-spacing: .14em; text-transform: uppercase; color: #fbd27c; }
.card p { margin: 0 0 14px; }
.card ul { list-style: none; margin: 16px 0 0; padding: 0; }
.card li { position: relative; margin: 9px 0; padding-left: 30px; }
.card li::before { content: ''; position: absolute; left: 0; top: .34em; width: 17px; height: 17px; background: url(assets/bullet.svg) center/contain no-repeat; }
.badge { display: inline-block; margin-top: 24px; padding: 8px 46px 7px 18px; background: var(--sun); color: var(--night); font: 400 27px/1.15 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .03em; text-transform: uppercase; clip-path: polygon(0 0, calc(100% - 26px) 0, 100% 50%, calc(100% - 26px) 100%, 0 100%); }
.plate { display: block; width: 100%; height: auto; margin: 10px 0 22px; padding: 12px; background: var(--cream); transform: rotate(-1.4deg);
  -webkit-mask: radial-gradient(circle 5.2px at center, transparent 96%, #000) -9px -9px/18px 18px, linear-gradient(#000 0 0) center/calc(100% - 18px) calc(100% - 18px) no-repeat; -webkit-mask-composite: source-over;
  mask: radial-gradient(circle 5.2px at center, transparent 96%, #000) -9px -9px/18px 18px, linear-gradient(#000 0 0) center/calc(100% - 18px) calc(100% - 18px) no-repeat; mask-composite: add; }
section.card:nth-of-type(3) a { color: var(--cream); }

/* The policy pages: the notice board at the trailhead */
.hero.slim { padding: 22px var(--pad) calc(var(--band-h) + 22px); background: url(assets/grain-light.png) 0 0/512px 512px, var(--night); overflow: visible; }
.hero.slim::after { display: none; }
.hero.slim a { display: inline-flex; align-items: center; gap: 14px; min-height: 48px; text-decoration: none; font: 400 34px/1 'League Gothic', 'Arial Narrow', Impact, sans-serif; letter-spacing: .03em; text-transform: uppercase; color: var(--cream); }
.hero.slim img { width: 54px; height: auto; }
.policy { background: url(assets/grain-dark.png) 0 0/512px 512px, var(--cream); color: var(--night); padding: 6px var(--pad) calc(var(--tree-h) + 40px); }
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

/* The last fire */
footer { position: relative; padding: 0 var(--pad) 26px; background: url(assets/grain-light.png) 0 0/512px 512px, var(--night); color: #d9d2c0; font-size: 15px; text-align: center; }
footer::before { content: ''; position: absolute; left: 0; right: 0; bottom: calc(100% - 1px); height: var(--tree-h); background: url(assets/edge-night.svg) center bottom/cover no-repeat; pointer-events: none; }
footer .camp { position: relative; display: block; height: 210px; margin: 0 calc(50% - 50vw) 8px; overflow: hidden; background: url(assets/foot.svg) center bottom/cover no-repeat; }
footer .camp::before { content: ''; position: absolute; left: 50%; bottom: 14px; width: 150px; height: 125px; margin-left: -75px; background: url(assets/logs.svg) center/contain no-repeat; z-index: 1; }
footer .fire { left: 50%; bottom: 14px; width: 150px; height: 125px; margin-left: -75px; z-index: 2; }
footer .camp::after { content: ''; position: absolute; left: 0; right: 0; margin: 0 auto; bottom: -30px; width: min(620px, 100%); height: 170px; border-radius: 50%; background: radial-gradient(closest-side, rgba(217,84,43,.34), rgba(217,84,43,.14) 60%, transparent); pointer-events: none; }
footer nav { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; margin: 0 auto 10px; max-width: 460px; }
footer nav a { display: flex; align-items: center; justify-content: center; min-height: 48px; font: 600 15.5px/1.2 'Jost', 'Trebuchet MS', sans-serif; letter-spacing: .05em; color: var(--cream); text-decoration: none; }
footer nav a[aria-current="page"] { color: var(--sun); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: .3em; }
footer p { margin: 0; }
@media (hover: hover) and (pointer: fine) { a:hover { text-decoration-color: var(--sun); } footer nav a:hover { color: var(--sun); } .policy a:hover { color: var(--night); } }

@media (min-width: 900px) {
  :root { --edge-h: max(180px, 11.9vw); --tree-h: max(150px, 11.9vw); --band-h: max(130px, 9.4vw); }
  .hero .fire { width: 8.5%; left: 19%; top: 78.6%; }
  .sparks { left: 66%; top: 4%; width: 26%; }
  .lead { padding-top: 16px; padding-bottom: calc(var(--edge-h) + 46px); max-width: none; }
  section.card { padding-bottom: calc(var(--edge-h) - 10px); }
  body { font-size: 19px; }
  .card > h2, .card > .tag, .card > .plate { float: left; clear: left; width: 44%; }
  .card > p:not(.tag), .card > ul, .card > .badge { margin-left: 50%; }
  .card > .badge { display: table; }
  section.card:nth-of-type(n+2) > h2 { width: 100%; }
  section.card:nth-of-type(n+2) > p { margin-left: 0; max-width: 62ch; }
  section.card:nth-of-type(2) > h2, section.card:nth-of-type(3) > h2 { float: none; }
  section.card:nth-of-type(2) { display: grid; grid-template-columns: 44% 1fr; column-gap: 6%; padding-left: var(--pad); padding-right: var(--pad); }
  section.card:nth-of-type(2) > h2 { grid-column: 1; }
  section.card:nth-of-type(2) > p { grid-column: 2; font-size: 21px; line-height: 1.55; align-self: end; }
  section.card:nth-of-type(3) { display: grid; grid-template-columns: 44% 1fr; column-gap: 6%; padding-bottom: calc(var(--tree-h) - 20px); }
  section.card:nth-of-type(3) > h2 { grid-column: 1; grid-row: 1 / span 3; }
  section.card:nth-of-type(3) > p { grid-column: 2; }
  .policy { display: grid; grid-template-columns: 300px minmax(0, 1fr); column-gap: 44px; padding-bottom: calc(var(--tree-h) + 44px); }
  .policy > * { grid-column: 2; max-width: 66ch; }
  .policy > h1, .policy > .updated { grid-column: 1 / -1; max-width: none; }
  .policy > h2 { grid-column: 1; margin: 30px 0 0; }
  .policy > h2 + p, .policy > h2 + ul { margin-top: 34px; }
  footer .camp { height: max(290px, 21.25vw); }
  footer .camp::before, footer .fire { width: 210px; height: 175px; margin-left: -105px; bottom: 18px; }
  footer nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 28px; max-width: none; }
}
@media (min-width: 1500px) { :root { --col: 1240px; } body { font-size: 20.5px; } .card h2, .policy h1 { font-size: 150px; } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } .fire::after { opacity: 0; } }
`;

function page(html, p) {
  if (p === 'index') {
    html = html.replace(/<picture>[\s\S]*?<\/picture>/, `<picture>
      <source media="(min-width: 900px)" srcset="assets/hero-wide.svg" width="1600" height="800">
      <img src="assets/hero-phone.svg" width="824" height="1240" alt="Charting Ahead Games: a dotted trail leaves a campfire and becomes an ember route rising across a starry night sky toward a guiding star.">
    </picture>
    <span class="fire" aria-hidden="true"></span>
    <span class="sparks" aria-hidden="true"></span>`);
    html = html.replace('<p class="tag">Our first game · Android</p>', '<p class="tag">Our first game · Android</p>\n      <img class="plate" src="assets/emberstead.jpg" width="720" height="540" alt="">');
  } else {
    html = html.replace('<img src="assets/icon.png" width="44" height="44" alt="">', '<img src="assets/crest.svg" width="56" height="64" alt="">');
  }
  html = html.replace('<footer>', '<footer>\n    <span class="camp" aria-hidden="true"><span class="fire"></span></span>');
  return html;
}
async function makeArt(dir) {
  art.build(dir);
  await paint([
    { svg: grain([.96, .92, .82], .2, 4), w: 512, h: 512, type: 'png', alpha: true, out: path.join(dir, 'grain-strong.png') },
    { svg: grain([.96, .92, .82], .055, 4), w: 512, h: 512, type: 'png', alpha: true, out: path.join(dir, 'grain-light.png') },
    { svg: grain([.06, .12, .2], .07, 7), w: 512, h: 512, type: 'png', alpha: true, out: path.join(dir, 'grain-dark.png') },
  ]);
  await crop(path.join(BRAND, 'emberstead-feature-1024x500.jpg'), path.join(dir, 'emberstead.jpg'), [410, 28, 600, 450], [720, 540]);
}
module.exports = {
  name: 'The Trailhead', theme: '#101f33', css, page, art: makeArt,
  fonts: [
    { pkg: 'league-gothic', family: 'League Gothic', files: ['latin-400-normal'] },
    { pkg: 'jost', family: 'Jost', files: ['latin-400-normal', 'latin-600-normal'] },
  ],
};
