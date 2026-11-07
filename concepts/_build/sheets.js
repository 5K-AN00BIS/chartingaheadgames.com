// Lays out the review sheets from the 3x photographs: node sheets.js <shotsDir> <outDir>
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT);
const [S, OUT] = process.argv.slice(2);
const url = p => 'file:///' + path.resolve(p).split(path.sep).join('/').split(' ').join('%20');
const nunito = process.env.SHEET_FONT; // Nunito, open licence, for the words on the review sheets only

const C = [
  { id: 'sea-chart', k: 'A', name: 'The Sea Chart', one: 'The name, taken literally: one engraved chart.',
    story: 'The whole site is a single engraved sea chart on old paper. A red route leaves a campfire on the shore. One line sails out to the guiding star. The other runs down the page, stopping at each section, then sails off the bottom edge of the sheet, because the next game hasn’t been charted yet.',
    good: 'The closest fit to the name Charting Ahead, and the one that looks most hand-drawn. It’s light and calm, easy to read, and looks nothing like a typical game studio site.',
    trade: 'It leans old-world and seafaring, which has nothing to do with Emberstead’s snow. The finest drawing shows best on a big screen and gets small on a phone.',
    feels: 'Hand-drawn, patient, literary', pick: 'You want the site to feel made by hand, and to own the name' },
  { id: 'trailhead', k: 'B', name: 'The Trailhead', one: 'A screen-printed park poster you walk down.',
    story: 'A screen-printed park poster you walk down. Flat inks, mountains cut like paper, big sign-painted letters. The route leaves a campfire and climbs to the star. Below that, every section is another ridge on the walk: teal for the game, cream for About, rust for Say hello, then a last fire at the bottom with the page links. Each new game adds one more ridge.',
    good: 'The most eye-catching of the three, and it reads instantly on a phone. Warm, bold and full of energy, with a real sense of going somewhere as you scroll.',
    trade: 'It says “outdoors”, so a future game set in a city or in space may feel less at home. Headings print in capitals, and it’s the longest page to scroll.',
    feels: 'Bold, warm, adventurous', pick: 'You want the biggest first impression, above all on phones' },
  { id: 'star-atlas', k: 'C', name: 'The Star Atlas', one: 'A cloth-bound night atlas, where every game is a star.',
    story: 'A cloth-bound atlas of the night sky, stamped in gold. Every game is a star. On the cover, one star is lit on the route for Emberstead, and the empty rings are the games still to come, so the site grows as the studio grows. One more empty ring waits after the last section, ready for the next game.',
    good: 'It keeps today’s night blue, gold and ember, so it’s the natural next step from the logo. The star idea fits any kind of game, and it feels quiet and premium.',
    trade: 'Gold stars on dark blue is the most familiar of the three looks, so it relies on the drawing to feel special. Dark pages mean light text on the long legal pages.',
    feels: 'Quiet, premium, a little magical', pick: 'You want a look that fits every future game and stays close to the logo' },
];
const base = `@font-face{font-family:Nunito;src:url('${url(nunito)}') format('woff2');font-weight:600 900}
*{box-sizing:border-box}html,body{margin:0}body{background:#f4f0e8;color:#1f2a44;font:600 19px/1.5 Nunito,sans-serif;padding:44px 48px 48px}
.pill{display:inline-block;background:#1f2a44;color:#fff;font-weight:900;font-size:16px;padding:5px 15px;border-radius:9px}
h1{font-size:50px;line-height:1.1;font-weight:900;margin:12px 0 10px}h2{font-size:30px;font-weight:900;margin:30px 0 14px}
p{margin:0}.story{max-width:1180px;font-size:21px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:20px 0 6px;max-width:1500px}.box{background:#fff;border-radius:14px;padding:16px 20px}.box b{display:block;font-size:14px;letter-spacing:.09em;margin-bottom:3px;font-weight:900}.good b{color:#2c7a4b}.trade b{color:#b14a16}
figure{margin:0}figcaption{font-weight:800;font-size:17px;text-align:center;margin-top:9px}img{display:block;width:100%;height:auto;border-radius:6px;box-shadow:0 3px 14px rgba(30,30,50,.22)}`;

function sideBySide(c) {
  const f = (file, label) => `<figure><img src="${url(`${S}/${c.id}/${file}.jpg`)}"><figcaption>${label}</figcaption></figure>`;
  return `<style>${base}.row{display:grid;grid-template-columns:610px 246px 610px 246px;gap:0 22px;align-items:start;margin-top:24px}</style>
  <span class="pill">Website concept ${c.k}</span><h1>${c.name}</h1><p class="story">${c.story}</p>
  <div class="pair"><div class="box good"><b>GOOD</b>${c.good}</div><div class="box trade"><b>TRADE-OFF</b>${c.trade}</div></div>
  <div class="row">${f('home-desktop', 'Home page on a computer')}${f('home-phone', 'Home page on a phone')}${f('legal-desktop', 'Refund Policy on a computer')}${f('legal-phone', 'Refund Policy on a phone')}</div>`;
}
function upClose(c) {
  const meta = JSON.parse(fs.readFileSync(`${S}/${c.id}/close.json`));
  const big = m => m.w / m.h > 1.6;
  const tiles = meta.map(m => `<figure class="${big(m) ? 'wide' : ''}"><img src="${url(`${S}/${c.id}/close-${m.name}.jpg`)}"><p class="cap">${m.caption}</p></figure>`).join('');
  return `<style>${base}.grid{columns:3;column-gap:24px;margin-top:22px}.grid figure{break-inside:avoid;margin-bottom:26px}.cap{font-size:18px;line-height:1.38;margin-top:9px}</style>
  <span class="pill">Website concept ${c.k}</span><h1>${c.name}: up close</h1><p class="story">Every piece here is drawn for this site, then photographed from the working page.</p><div class="grid">${tiles}</div>`;
}
function start(checks) {
  const col = c => `<div class="col"><div class="shots"><img class="d" src="${url(`${S}/${c.id}/top-desktop.jpg`)}"><img class="p" src="${url(`${S}/${c.id}/top-phone.jpg`)}"></div><h2>${c.k}. ${c.name}</h2><p class="one">${c.one}</p><p><b>Feels:</b> ${c.feels}</p><p><b>Pick it if:</b> ${c.pick}</p></div>`;
  return `<style>${base}.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:30px;margin-top:26px}.shots{position:relative;padding-bottom:34px}.shots .d{width:100%}.shots .p{position:absolute;right:-6px;bottom:0;width:29%;border:3px solid #fff;border-radius:10px}.col h2{margin:18px 0 4px}.one{font-size:21px;font-weight:800;margin-bottom:8px}.col p{margin-bottom:6px}
  .panel{background:#fff;border-radius:16px;padding:22px 28px;margin-top:30px}.panel h2{margin:0 0 10px;font-size:26px}.panel ul{margin:0;padding-left:22px}.panel li{margin:5px 0}.two{display:grid;grid-template-columns:1fr 1fr;gap:26px}.next{background:#fff6dc;border:2px solid #f0c04a;border-radius:16px;padding:18px 26px;margin-top:28px;font-size:21px}</style>
  <span class="pill">Charting Ahead website</span><h1>Website concepts: start here</h1><p class="story">Three different looks for the studio site, for you two to choose from. Each one is a real working set of all five pages, not just a picture. Nothing on the live site has changed.</p>
  <div class="cols">${C.map(col).join('')}</div>
  <div class="next"><b>What happens next:</b> pick one, or say what you’d mix. The chosen look then gets built properly and comes back to you to sign off before it goes live.</div>
  <div class="two"><div class="panel"><h2>The same in all three</h2><ul><li>All the wording is unchanged, including the legal pages, the headline and the About text.</li><li>No scripts, cookies, trackers or anything loaded from other sites.</li><li>Movement is small, and it stops for anyone who has asked their phone or computer to reduce motion.</li><li>Fonts are free to use, stored with the site, with their licences.</li><li>The look belongs to the studio: nothing in the art is tied to snow, so the next game fits too.</li><li><b>One small exception to the wording:</b> on The Sea Chart, the hidden description of the header picture (read out by screen readers) now says \u201can engraved sea chart\u201d instead of \u201ca starry night sky\u201d, because the picture changed.</li></ul></div>
  <div class="panel"><h2>What was checked</h2><ul>${checks.map(x => `<li>${x}</li>`).join('')}</ul></div></div>
  <div class="panel"><h2>In this folder</h2><div class="two"><div><b>A1, B1, C1:</b> the story, what’s good, the trade-off, then the home page and Refund Policy, computer and phone, side by side</div><div><b>A2, B2, C2:</b> close-ups of the drawn details, with a note on each<br><b>Full pages (3x):</b> every page on its own, for zooming right in</div></div></div>`;
}
async function render(b, html, file, width) {
  const tmp = path.join(S, '_sheet.html'); fs.writeFileSync(tmp, '<!doctype html><meta charset="utf-8">' + html);
  const ctx = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 3 }); const p = await ctx.newPage();
  await p.goto(url(tmp)); await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth)); await p.waitForTimeout(600);
  await p.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 92 }); const h = await p.evaluate(() => document.documentElement.scrollHeight); await ctx.close(); console.log(path.basename(file), `${width * 3} x ${h * 3}`);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch();
  // first-screen views for the start page
  for (const c of C) for (const [w, h, tag] of [[1280, 800, 'desktop'], [412, 915, 'phone']]) { const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, reducedMotion: 'reduce' }); const p = await ctx.newPage(); await p.goto(url(path.resolve(__dirname, '..', c.id, 'index.html'))); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({ path: `${S}/${c.id}/top-${tag}.jpg`, type: 'jpeg', quality: 92 }); await ctx.close(); }
  const checks = JSON.parse(fs.readFileSync(path.join(S, 'checks.json')));
  await render(b, start(checks), path.join(OUT, '00 Start here.jpg'), 1800);
  for (const c of C) {
    await render(b, sideBySide(c), path.join(OUT, `${c.k}1 ${c.name} - side by side.jpg`), 1896);
    await render(b, upClose(c), path.join(OUT, `${c.k}2 ${c.name} - up close.jpg`), 1800);
    const full = path.join(OUT, 'Full pages (3x)'); fs.mkdirSync(full, { recursive: true });
    for (const [f, n] of [['home-desktop', 'Home on a computer'], ['home-phone', 'Home on a phone'], ['legal-desktop', 'Refund Policy on a computer'], ['legal-phone', 'Refund Policy on a phone']]) fs.copyFileSync(`${S}/${c.id}/${f}.jpg`, path.join(full, `${c.k} ${c.name} - ${n}.jpg`));
  }
  await b.close();
})();
