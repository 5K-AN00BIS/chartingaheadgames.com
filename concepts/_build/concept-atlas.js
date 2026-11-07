// Concept C, The Star Atlas: a cloth-bound atlas of the night sky, stamped in gold. Each game lights a star on the route; the empty rings are the games to come.
const path = require('path');
const art = require('./art-atlas'), { paint } = require('./raster');
const BRAND = process.env.BRAND;

// Book cloth: a tight weave of dark threads, painted once.
const cloth = `<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512'>
<filter id='h' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.08 .85' numOctaves='2' seed='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .3  0 0 0 0 .4  0 0 0 0 .62  1 0 0 0 -.38'/></filter>
<filter id='v' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.85 .08' numOctaves='2' seed='9' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .01  0 0 0 0 .03  0 0 0 0 .08  1 0 0 0 -.36'/></filter>
<rect width='512' height='512' fill='#0d1830'/><rect width='512' height='512' filter='url(#h)' opacity='.3'/><rect width='512' height='512' filter='url(#v)' opacity='.55'/></svg>`;

const css = `
:root {
  --cloth: #0d1830; --deep: #0a1428; --gold: #e8c26a; --gold-hi: #f7e3a1; --line: #c79c4a; --cream: #efe6d0; --soft: #c2bdb0; --ember: #ee7a3a;
}
* { box-sizing: border-box; }
html { background: var(--cloth); -webkit-text-size-adjust: 100%; }
body { margin: 0; min-height: 100vh; background: url(assets/sky.svg) 50% 0/640px 640px, url(assets/cloth.jpg) 0 0/512px 512px, var(--cloth); color: var(--cream); font: 400 18px/1.68 'Spectral', Georgia, 'Times New Roman', serif; overflow-x: clip; }
a { color: var(--gold-hi); overflow-wrap: anywhere; text-decoration-thickness: 1px; text-underline-offset: .18em; transition: color .16s ease-out; }
@media (hover: hover) and (pointer: fine) { a:hover { color: #fff; } }
::selection { background: var(--gold); color: var(--deep); }

/* Keyboard and screen reader help */
a:focus-visible { outline: 3px solid var(--gold-hi); outline-offset: 3px; border-radius: 2px; }
main:focus { outline: none; }
.skip { position: absolute; left: 16px; top: -80px; z-index: 10; padding: 10px 16px; background: var(--gold); color: var(--deep); font-weight: 600; }
.skip:focus, .skip:hover { top: 12px; color: var(--deep); }
.skip:focus-visible { outline-color: #fff; }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }

/* The cover */
.hero { position: relative; overflow: hidden; }
.hero img { display: block; width: 100%; height: auto; filter: drop-shadow(0 1.5px 0 rgba(0,0,0,.65)); }
/* The foil catches the light once as the page opens. */
.hero::after { content: ''; position: absolute; inset: -10% -40%; background: linear-gradient(105deg, transparent 42%, rgba(255,240,190,.22) 50%, transparent 58%); transform: translateX(-70%); animation: glint 1.5s cubic-bezier(.16, 1, .3, 1) .35s 1 both; pointer-events: none; }
@keyframes glint { to { transform: translateX(70%); } }
.orbit { display: none; position: absolute; left: 50%; top: 50%; aspect-ratio: 1; background: url(assets/orbit.svg) center/contain no-repeat; animation: turn 240s linear infinite; pointer-events: none; }
@keyframes turn { to { transform: rotate(360deg); } }
.twinkle { position: absolute; inset: 0; background: url(assets/twinkle-phone.svg) center/100% 100% no-repeat; animation: twinkle 6s ease-in-out infinite alternate; pointer-events: none; }
@keyframes twinkle { from { opacity: .15; } to { opacity: .95; } }

main { position: relative; max-width: 1040px; margin: 0 auto; padding: 0 16px 28px; }
.lead { margin: 34px auto 34px; max-width: 21em; font: 400 29px/1.28 'Gloock', Georgia, serif; color: var(--gold-hi); text-align: center; text-wrap: balance; }
.lead::after { content: ''; display: block; height: 44px; margin: 22px auto 0; max-width: 420px; background: url(assets/moon-rule.svg) center/contain no-repeat; }

/* Each section is a tooled plate. */
section.card, .policy { position: relative; background: url(assets/corner-tl.svg) 8px 8px/58px no-repeat, url(assets/corner-tr.svg) calc(100% - 8px) 8px/58px no-repeat, url(assets/corner-br.svg) calc(100% - 8px) calc(100% - 8px)/58px no-repeat, url(assets/corner-bl.svg) 8px calc(100% - 8px)/58px no-repeat, rgba(7,13,28,.62); border: 1.5px solid var(--line); outline: 1px solid var(--line); outline-offset: -8px; }
section.card { padding: 46px 28px 42px; text-align: center; margin: 0 0 58px; }
/* The meridian ties the plates together, with a star at each stop. */
section.card + section.card::before { content: ''; position: absolute; left: 50%; bottom: 100%; width: 30px; height: 60px; margin-left: -15px; background: url(assets/meridian.svg) 0 0/30px 96px; }
section.card + section.card::after { content: ''; position: absolute; left: 50%; top: -18px; width: 36px; height: 36px; margin-left: -18px; background: url(assets/node-small.svg) center/contain no-repeat; }
.card h2 { margin: 0; font: 400 40px/1.14 'Gloock', Georgia, serif; color: var(--gold-hi); }
.tag { margin: 6px 0 16px; font: 700 18px/1.3 'Cormorant SC', Georgia, serif; letter-spacing: .1em; color: var(--gold); }
.card p { margin: 0 auto 12px; max-width: 58ch; }
.card p:not(.tag) { text-align: left; }
.card ul { list-style: none; margin: 16px auto 0; padding: 0; max-width: 58ch; text-align: left; }
.card li, .policy li { position: relative; margin: 8px 0; padding-left: 26px; }
.card li::before, .policy li::before { content: ''; position: absolute; left: 0; top: .42em; width: 15px; height: 15px; background: url(assets/bullet.svg) center/contain no-repeat; }
.badge { display: inline-block; justify-self: start; margin-top: 24px; padding: 9px 22px 8px; border: 1.5px solid var(--gold); outline: 1px solid var(--gold); outline-offset: 3px; color: var(--gold-hi); font: 700 18px/1.2 'Cormorant SC', Georgia, serif; letter-spacing: .08em; }
.medal { position: relative; display: block; width: 190px; height: 190px; margin: 0 auto 14px; background: url(assets/medallion.svg) center/contain no-repeat; }
.medal img { position: absolute; left: 13.5%; top: 13.5%; width: 73%; height: 73%; border-radius: 50%; display: block; }
.note { display: block; width: 110px; height: auto; margin: 0 auto 12px; }

/* The next star on the route: a plate that is still empty */
main::after { content: ''; display: block; width: 56px; height: 104px; margin: -58px auto 0; background: url(assets/next.svg) center bottom/56px 56px no-repeat, url(assets/meridian-dots.svg) center top/12px 48px no-repeat; }
main.policy::after { display: none; }

/* The policy pages */
.hero.slim { padding: 22px 16px 14px; text-align: center; overflow: visible; }
.hero.slim::after { display: none; }
.hero.slim a { display: inline-flex; align-items: center; gap: 12px; min-height: 48px; color: var(--gold-hi); text-decoration: none; font: 700 22px/1.2 'Cormorant SC', Georgia, serif; letter-spacing: .09em; }
.hero.slim img { width: 46px; height: 46px; filter: none; }
.policy { max-width: 780px; margin: 0 16px 36px; padding: 50px 26px 44px; }
.policy h1 { margin: 0 0 4px; font: 400 clamp(36px, 7.4vw, 50px)/1.14 'Gloock', Georgia, serif; color: var(--gold-hi); text-align: center; text-wrap: balance; }
.policy .updated { margin: 0 0 8px; font: 700 18px/1.3 'Cormorant SC', Georgia, serif; letter-spacing: .08em; color: var(--gold); text-align: center; }
.policy .updated::after { content: ''; display: block; height: 40px; margin: 12px auto 16px; max-width: 360px; background: url(assets/moon-rule.svg) center/contain no-repeat; }
.policy .updated + p::first-letter { float: left; font: 400 3.5em/.84 'Gloock', Georgia, serif; padding: .05em .08em 0 0; color: var(--gold-hi); }
.policy h2 { position: relative; margin: 36px 0 8px; font: 400 25px/1.25 'Gloock', Georgia, serif; color: var(--gold-hi); }
.policy p { margin: 0 0 12px; }
.policy ul { list-style: none; margin: 8px 0 14px; padding: 0; }
.policy strong { font-weight: 600; color: #fff6dd; }

footer { position: relative; padding: 0 16px 28px; color: var(--soft); font-size: 15.5px; text-align: center; }
footer::before { content: ''; display: block; height: 76px; margin: 0 calc(50% - 50vw) 2px; background: url(assets/foot-arc.svg) center top/auto 100% no-repeat; }
footer nav { display: grid; grid-template-columns: 1fr 1fr; gap: 0 10px; max-width: 460px; margin: 0 auto 10px; }
footer nav a { display: flex; align-items: center; justify-content: center; min-height: 48px; font: 700 18px/1.2 'Cormorant SC', Georgia, serif; letter-spacing: .06em; color: var(--gold-hi); text-decoration: none; }
footer nav a[aria-current="page"] { color: #fff; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: .3em; }
footer p { margin: 0; }

@media (min-width: 900px) {
  body { font-size: 18.5px; }
  .orbit { display: block; width: 49%; margin-left: -24.5%; margin-top: -24.5%; }
  .twinkle { background-image: url(assets/twinkle.svg); }
  .lead { font-size: 40px; margin-top: 44px; }
  .card h2 { font-size: 50px; }
  section.card { display: grid; grid-template-columns: 300px minmax(0, 1fr); column-gap: 46px; padding: 54px 56px 50px; text-align: left; }
  section.card > * { grid-column: 2; }
  section.card > .medal, section.card > .note { grid-column: 1; grid-row: 1 / span 7; align-self: center; margin: 0 auto; }
  section.card > .medal { width: 280px; height: 280px; }
  section.card > .note { width: 180px; }
  .card p, .card ul { margin-left: 0; }
  section.card:nth-of-type(2) { grid-template-columns: minmax(0, 1fr) 300px; }
  section.card:nth-of-type(2) > h2, section.card:nth-of-type(2) > p { grid-column: 1; }
  section.card:nth-of-type(2) > .note { grid-column: 2; }
  .policy { margin: 0 auto 40px; padding: 62px 64px 54px; }
  footer::before { height: 120px; }
  footer nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 30px; max-width: none; }
}
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } .hero::after { display: none; } .twinkle { opacity: .6; } }
`;

function page(html, p) {
  if (p === 'index') {
    html = html.replace(/<picture>[\s\S]*?<\/picture>/, `<picture>
      <source media="(min-width: 900px)" srcset="assets/hero-wide.svg" width="1600" height="840">
      <img src="assets/hero-phone.svg" width="824" height="1120" alt="Charting Ahead Games: a dotted trail leaves a campfire and becomes an ember route rising across a starry night sky toward a guiding star.">
    </picture>
    <span class="orbit" aria-hidden="true"></span>
    <span class="twinkle" aria-hidden="true"></span>`);
    html = html.replace('<h2>Emberstead</h2>', '<span class="medal"><img src="assets/emberstead-icon.png" width="512" height="512" alt=""></span>\n      <h2>Emberstead</h2>');
    html = html.replace('<h2>About</h2>', '<img class="note" src="assets/armillary.svg" width="320" height="340" alt="">\n      <h2>About</h2>');
    html = html.replace('<h2>Say hello</h2>', '<img class="note" src="assets/lantern.svg" width="240" height="320" alt="">\n      <h2>Say hello</h2>');
  } else {
    html = html.replace('<img src="assets/icon.png" width="44" height="44" alt="">', '<img src="assets/emblem.svg" width="46" height="46" alt="">');
  }
  return html;
}
async function makeArt(dir) {
  art.build(dir);
  await paint([{ svg: cloth, w: 512, h: 512, type: 'jpeg', q: .8, out: path.join(dir, 'cloth.jpg') }]);
  require('fs').copyFileSync(path.join(BRAND, 'emberstead-icon-512.png'), path.join(dir, 'emberstead-icon.png'));
}
module.exports = {
  name: 'The Star Atlas', theme: '#0d1830', css, page, art: makeArt,
  fonts: [
    { pkg: 'gloock', family: 'Gloock', files: ['latin-400-normal'] },
    { pkg: 'cormorant-sc', family: 'Cormorant SC', files: ['latin-700-normal'] },
    { pkg: 'spectral', family: 'Spectral', files: ['latin-400-normal', 'latin-600-normal'] },
  ],
};
