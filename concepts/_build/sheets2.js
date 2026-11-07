// The review sheets for The Trailhead v2: node sheets2.js <stillsFolder> <outFolder> <checks.json>
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT);
const [S, OUT, CHECKS] = process.argv.slice(2);
const url = p => 'file:///' + path.resolve(p).split(path.sep).join('/').split(' ').join('%20');
const nunito = process.env.SHEET_FONT;
const SG = require(path.resolve(process.env.SAMPLE_GAME)); // the private sample game: its name and words stay out of this file
const base = `@font-face{font-family:Nunito;src:url('${url(nunito)}') format('woff2');font-weight:600 900}
*{box-sizing:border-box}html,body{margin:0}body{background:#f4f0e8;color:#1f2a44;font:600 19px/1.5 Nunito,sans-serif;padding:44px 48px 48px}
.pill{display:inline-block;background:#1f2a44;color:#fff;font-weight:900;font-size:16px;padding:5px 15px;border-radius:9px}.pill.red{background:#c41f1a}
h1{font-size:50px;line-height:1.1;font-weight:900;margin:12px 0 10px}h2{font-size:28px;font-weight:900;margin:0 0 12px}
p{margin:0}.story{max-width:1240px;font-size:21px}
.panel{background:#fff;border-radius:16px;padding:22px 28px;margin-top:26px}.panel ul{margin:0;padding-left:22px}.panel li{margin:6px 0}
.two{display:grid;grid-template-columns:1fr 1fr;gap:26px}.three{display:grid;grid-template-columns:repeat(3,1fr);gap:26px}
figure{margin:0}figcaption{font-weight:800;font-size:17px;text-align:center;margin-top:9px}img{display:block;width:100%;height:auto;border-radius:6px;box-shadow:0 3px 14px rgba(30,30,50,.22)}
.k{display:inline-block;min-width:150px;font-weight:900}.muted{color:#5a6278}.sample{border:4px solid #c41f1a}.next{background:#fff6dc;border:2px solid #f0c04a;border-radius:16px;padding:18px 26px;margin-top:26px;font-size:21px}
table{border-collapse:collapse;width:100%;font-size:18px}td{padding:9px 10px;border-top:1px solid #e4e0d6;vertical-align:top}td:first-child{width:52%;font-weight:800}tr.h td{font-weight:900;border-top:0;font-size:15px;letter-spacing:.06em;color:#5a6278}.tagn{display:inline-block;font-size:13px;font-weight:900;padding:2px 8px;border-radius:6px;margin-right:6px}.new{background:#ffe2b8;color:#8a3a00}.moved{background:#dbeefc;color:#0f4c7a}.hidden{background:#e8e3f6;color:#4a3a86}`;

const words = [
  ['h', 'HOME PAGE'],
  ['new', 'Games', 'The heading over the trail of games.'],
  ['new', 'A cozy survival camp builder. Keep the fire alive in a frozen valley.', 'Emberstead’s one line on its card. The first sentence is the Play caption you approved; the second comes from today’s Emberstead text.'],
  ['moved', 'Our first game · Android', 'On the card, as today.'],
  ['moved', 'Coming soon to Google Play', 'On the card, as today.'],
  ['new', 'See the game', 'The button on the card.'],
  ['hidden', 'Stoke the campfire', 'Read out by screen readers for the campfire you can tap. Not shown on screen.'],
  ['moved', 'The Emberstead paragraph and its four bullet points', 'Moved off the home page onto Emberstead’s own page, word for word.'],
  ['h', 'EMBERSTEAD’S OWN PAGE (NEW, AT /emberstead/)'],
  ['new', 'Emberstead · Charting Ahead Games', 'The browser tab title.'],
  ['new', 'Emberstead is a cozy survival camp builder for Android, coming soon to Google Play.', 'The description search engines show.'],
  ['moved', 'Emberstead, the tag, the paragraph, the four bullet points and “Coming soon to Google Play”', 'Word for word from today’s home page.'],
  ['new', 'Screenshots', 'Heading over four store screenshots.'],
  ['moved', 'Brave the blizzards · Keep the fire alive · Hire workers, grow your camp · Fish the frozen lake', 'The Play captions you approved on 2026-11-03. The four picture descriptions are the approved Play alt text.'],
  ['new', 'All games', 'The link back to the trail.'],
  ['hidden', 'Stoke the furnace', 'Read out by screen readers for the furnace you can tap.'],
  ['h', 'UNCHANGED'],
  ['moved', 'The headline, About, Say hello, the footer and all four legal pages', 'Exactly as on the live site. The checker compares them word for word.'],
];
function start(checks, closeMeta) {
  const rows = words.map(w => w[0] === 'h' ? `<tr class="h"><td colspan="2">${w[1]}</td></tr>` : `<tr><td><span class="tagn ${w[0]}">${w[0] === 'hidden' ? 'SCREEN READER' : w[0].toUpperCase()}</span>${w[1]}</td><td>${w[2]}</td></tr>`).join('');
  return `<style>${base}.hero{display:grid;grid-template-columns:1fr 300px;gap:24px;align-items:start;margin-top:22px}</style>
  <span class="pill">Website concept B, version 2</span><h1>The Trailhead v2: start here</h1>
  <p class="story">A working draft of the look you picked, now interactive and ready for more than one game. The poster moves in layers as you scroll and the sunset turns to night. A trail runs down past each game and a hiker walks it. Each game has its own stop, colours and page. Tap a campfire and it throws sparks. Nothing is live yet.</p>
  <div class="hero"><figure><img src="${url(S + '/top-computer.jpg')}"><figcaption>Home page on a computer</figcaption></figure><figure><img src="${url(S + '/top-phone.jpg')}"><figcaption>On a phone</figcaption></figure></div>
  <div class="next"><b>Watch the recordings first.</b> Movement can’t be judged from still pictures. The <b>Recordings</b> folder has a phone and a computer run-through, plus one with the sample second game.</div>
  <div class="two"><div class="panel"><h2>What’s new</h2><ul>
    <li><b>The poster moves:</b> five layers slide at different speeds as you scroll, and the sky turns from sunset to night.</li>
    <li><b>The trail:</b> it draws itself down the Games section as you scroll, with a hiker walking it.</li>
    <li><b>A stop for each game:</b> its own colours, poster and one line, then its own page. A postmark lands on the picture the first time you see it.</li>
    <li><b>Smooth page change:</b> on Chrome-based browsers the game’s picture grows into its page. Elsewhere it’s a normal page load.</li>
    <li><b>Tap a fire:</b> the campfires and the Emberstead furnace throw sparks. Cards press in under your thumb.</li>
    <li><b>Adding a game:</b> one new entry in the list of games, plus its art. The trail, card and page are made from that.</li></ul></div>
  <div class="panel"><h2>The sample second game</h2><p><b style="color:#c41f1a">${SG.name} is the sample.</b> ${SG.sheet.why}</p><p style="margin-top:10px"><b>Its draft words, for you to check:</b> ${[SG.tag, SG.line, ...SG.body, SG.title, SG.description].map(w => `“${w}”`).join(' · ')}</p></div></div></div>
  <div class="panel"><h2>New and moved words: please check each one</h2><table>${rows}</table></div>
  <div class="two"><div class="panel"><h2>What was checked</h2><ul>${checks.done.map(x => `<li>${x}</li>`).join('')}</ul></div>
  <div class="panel"><h2>What could not be checked</h2><ul>${checks.not.map(x => `<li>${x}</li>`).join('')}</ul></div></div>
  <div class="panel"><h2>In this folder</h2><div class="two"><div><b>Recordings:</b> phone and computer run-throughs, plus one with the sample game (a white ring shows each tap; it is not part of the site)<br><b>01, 02:</b> the pages side by side, on a computer and a phone</div><div><b>03:</b> close-ups of everything new<br><b>04:</b> the sample second game, marked “${SG.stamp}”<br><b>Full pages (3x):</b> each page on its own, for zooming in</div></div></div>`;
}
function pair(title, sub, items) {
  const cols = items.map(([f, cap, phone]) => `<figure style="grid-column: span ${phone ? 1 : 3}"><img src="${url(S + '/' + f)}"${f.startsWith('SAMPLE') ? ' class="sample"' : ''}><figcaption>${cap}</figcaption></figure>`).join('');
  return `<style>${base}.row{display:grid;grid-template-columns:repeat(${items.reduce((a, i) => a + (i[2] ? 1 : 3), 0)},1fr);gap:0 22px;align-items:start;margin-top:24px}</style><span class="pill">Website concept B, version 2</span><h1>${title}</h1><p class="story">${sub}</p><div class="row">${cols}</div>`;
}
function close(meta) {
  const tiles = meta.filter(m => !m.name.startsWith('SAMPLE')).map(m => `<figure><img src="${url(S + '/close-' + m.name + '.jpg')}"><p class="cap">${m.caption}</p></figure>`).join('');
  return `<style>${base}.grid{columns:3;column-gap:24px;margin-top:22px}.grid figure{break-inside:avoid;margin-bottom:26px}.cap{font-size:18px;line-height:1.38;margin-top:9px}</style><span class="pill">Website concept B, version 2</span><h1>Up close: everything new</h1><p class="story">Every piece is drawn for this site in the same screen-print style, then photographed from the working pages. Moving parts were caught part-way.</p><div class="grid">${tiles}</div>`;
}
function sample(meta) {
  return `<style>${base}.row{display:grid;grid-template-columns:3fr 1fr;gap:24px;align-items:start;margin-top:22px}.row2{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:22px}.honest{background:#fff;border-left:0;border-radius:16px;padding:20px 26px;margin-top:22px;font-size:20px}</style>
  <span class="pill red">${SG.stamp.toUpperCase()}</span><h1>${SG.name} on the trail (sample)</h1><p class="story">${SG.sheet.intro}</p>
  <div class="honest"><h2>Does the trail hold a game this different?</h2>${SG.sheet.honest}</div>
  <div class="row2"><figure><img class="sample" src="${url(S + '/close-SAMPLE-card.jpg')}"><figcaption>${SG.sheet.card}</figcaption></figure><figure><img class="sample" src="${url(S + '/close-SAMPLE-poster.jpg')}"><figcaption>${SG.sheet.poster}</figcaption></figure></div>
  <div class="row"><figure><img class="sample" src="${url(S + '/SAMPLE-game-computer.jpg')}"><figcaption>Its own page, on a computer</figcaption></figure><figure><img class="sample" src="${url(S + '/SAMPLE-game-phone.jpg')}"><figcaption>On a phone</figcaption></figure></div>
  <div class="row"><figure><img class="sample" src="${url(S + '/SAMPLE-home-computer.jpg')}"><figcaption>The home page with two games, on a computer</figcaption></figure><figure><img class="sample" src="${url(S + '/SAMPLE-home-phone.jpg')}"><figcaption>On a phone</figcaption></figure></div>`;
}
async function render(b, html, file, width) {
  const tmp = path.join(S, '_sheet.html'); fs.writeFileSync(tmp, '<!doctype html><meta charset="utf-8">' + html);
  const ctx = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 3 }); const p = await ctx.newPage();
  await p.goto(url(tmp)); await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth)); await p.waitForTimeout(500);
  await p.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 92 }); const h = await p.evaluate(() => document.documentElement.scrollHeight); await ctx.close(); console.log(path.basename(file), `${width * 3} x ${h * 3}`);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch();
  const checks = JSON.parse(fs.readFileSync(CHECKS, 'utf8')), meta = JSON.parse(fs.readFileSync(path.join(S, 'close.json'), 'utf8'));
  await render(b, start(checks, meta), path.join(OUT, '00 Start here.jpg'), 1800);
  await render(b, pair('Home page and Emberstead’s page', 'The home page is now the studio’s trail: one short stop per game, then About and Say hello. Each game’s full details move to its own page. Shown at rest, as someone with reduced motion would see it.', [['home-computer.jpg', 'Home on a computer'], ['home-phone.jpg', 'Home on a phone', 1], ['emberstead-computer.jpg', 'Emberstead’s page on a computer'], ['emberstead-phone.jpg', 'On a phone', 1]]), path.join(OUT, '01 Home and Emberstead page.jpg'), 2400);
  await render(b, pair('A legal page', 'The legal pages keep every word. They gain the same campfire footer, and the header crest links home.', [['legal-computer.jpg', 'Refund Policy on a computer'], ['legal-phone.jpg', 'Refund Policy on a phone', 1]]), path.join(OUT, '02 Legal page.jpg'), 1500);
  await render(b, close(meta), path.join(OUT, '03 Up close.jpg'), 1800);
  await render(b, sample(meta), path.join(OUT, `04 Sample - ${SG.name}.jpg`), 1800);
  const full = path.join(OUT, 'Full pages (3x)'); fs.mkdirSync(full, { recursive: true });
  for (const [f, n] of [['home-computer', 'Home on a computer'], ['home-phone', 'Home on a phone'], ['emberstead-computer', 'Emberstead page on a computer'], ['emberstead-phone', 'Emberstead page on a phone'], ['legal-computer', 'Refund Policy on a computer'], ['legal-phone', 'Refund Policy on a phone'], ['SAMPLE-game-computer', `Sample - ${SG.name} page on a computer`], ['SAMPLE-game-phone', `Sample - ${SG.name} page on a phone`], ['SAMPLE-home-computer', `Sample - Home with ${SG.name} on a computer`], ['SAMPLE-home-phone', `Sample - Home with ${SG.name} on a phone`]]) fs.copyFileSync(path.join(S, f + '.jpg'), path.join(full, n + '.jpg'));
  await b.close();
})();
