// 3x stills and close-ups of The Trailhead v2: node shots2.js <siteFolder> <sampleFolder> <outFolder>
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT);
const { serve } = require('./serve');
const [DIR, SAMPLE, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const eager = p => p.evaluate(async () => { document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'); for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } scrollTo(0, 0); await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); await document.fonts.ready; });
const at = (p, sel, off = 0) => p.evaluate(([s, o]) => scrollTo(0, Math.max(0, document.querySelector(s).getBoundingClientRect().top + scrollY - o)), [sel, off]);
const boxOf = (p, sel, m = 0) => p.evaluate(([s, m]) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: Math.max(0, r.x - m), y: Math.max(0, r.y - m), width: Math.min(innerWidth, r.width + m * 2), height: r.height + m * 2 }; }, [sel, m]);

(async () => {
  const site = await serve(path.resolve(DIR)), sample = await serve(path.resolve(SAMPLE)), b = await chromium.launch();
  // full pages at rest, 3x
  const fulls = [[site, '', 'home'], [site, 'emberstead/', 'emberstead'], [site, 'refunds.html', 'legal'], [sample, '', 'SAMPLE-home'], [sample, 'comet-post/', 'SAMPLE-comet-post']];
  for (const [w, h, tag] of [[1280, 800, 'computer'], [412, 915, 'phone']]) for (const [srv, pg, name] of fulls) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: w < 500, hasTouch: w < 500, reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(srv.base + '/' + pg, { waitUntil: 'networkidle' }); await eager(p); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(OUT, `${name}-${tag}.jpg`), fullPage: true, type: 'jpeg', quality: 92 }); await ctx.close();
  }
  // first-screen views for the start sheet
  for (const [w, h, tag] of [[1280, 800, 'computer'], [412, 915, 'phone']]) { const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: w < 500, reducedMotion: 'reduce' }); const p = await ctx.newPage(); await p.goto(site.base + '/', { waitUntil: 'networkidle' }); await eager(p); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `top-${tag}.jpg`), type: 'jpeg', quality: 92 }); await ctx.close(); }

  // close-ups, with motion on so the moving parts can be caught part-way
  const close = []; const shoot = async (p, name, clip, caption) => { await p.screenshot({ path: path.join(OUT, `close-${name}.jpg`), type: 'jpeg', quality: 92, clip }); close.push({ name, caption, w: clip.width, h: clip.height }); };
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 4, reducedMotion: 'no-preference' }); const p = await ctx.newPage();
    await p.goto(site.base + '/', { waitUntil: 'networkidle' }); await eager(p); await p.waitForTimeout(600);
    await shoot(p, 'poster-top', { x: 0, y: 0, width: 1280, height: 640 }, 'The top of the home page. The poster is now five separate layers: the sky, the title and star, three ridges, and the ground with the camp.');
    await p.evaluate(() => scrollTo(0, 300)); await p.waitForTimeout(400);
    await shoot(p, 'poster-scrolled', { x: 0, y: 0, width: 1280, height: 340 }, 'The same poster part-way down the page. The far ridges move slower than the near ones, so they slide past each other, and the sunset turns to night.');
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
    const fb = await boxOf(p, '.poster .fire-btn'); await p.mouse.click(fb.x + fb.width / 2, fb.y + fb.height / 2); await p.waitForTimeout(280);
    await shoot(p, 'sparks', { x: Math.max(0, fb.x - 150), y: Math.max(0, fb.y - 190), width: fb.width + 300, height: fb.height + 230 }, 'Tap the campfire and it throws sparks: little four-point stars in the poster’s inks. Each tap is different.');
    await at(p, '.stop-next', 470); await p.waitForTimeout(600);
    await shoot(p, 'trail', { x: 0, y: 40, width: 470, height: 720 }, 'The trail down the Games section. It draws itself as you scroll, and the hiker walks it, stepping and turning on the bends. Each game is a marker post in that game’s own colours.');
    await at(p, '.stop', 120); await p.waitForTimeout(700);
    await shoot(p, 'card', await boxOf(p, '.game-card', 24), 'Each game’s stop on the trail: its own poster and colours, one short line, and the button into its page. On a computer the card lifts when you point at it, and it presses in when you tap it.');
    await shoot(p, 'postmark', await (async () => { const r = await boxOf(p, '.postmark', 30); return r; })(), 'The first time a game’s picture scrolls into view, a postmark thumps onto it.');
    await at(p, '.stop-next', 300); await p.waitForTimeout(400);
    await shoot(p, 'next', await boxOf(p, '.stop-next', 40).then(r => ({ ...r, width: 420 })), 'The end of the trail: an empty sign waiting for the next game.');
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(500);
    const ff = await boxOf(p, 'footer .fire-btn'); await p.mouse.click(ff.x + ff.width / 2, ff.y + ff.height / 2); await p.waitForTimeout(330);
    await shoot(p, 'footer-fire', { x: 390, y: Math.max(0, ff.y - 230), width: 500, height: ff.height + 300 }, 'The last fire at the foot of every page. It throws sparks too.');
    await ctx.close();
  }
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 4, reducedMotion: 'no-preference' }); const p = await ctx.newPage();
    await p.goto(site.base + '/emberstead/', { waitUntil: 'networkidle' }); await eager(p); await p.waitForTimeout(600);
    await shoot(p, 'game-poster', { x: 0, y: 0, width: 1280, height: 620 }, 'Emberstead’s own page opens on its own poster, in the game’s colours: the frozen valley, the lake, the furnace and the camp. It moves in layers too, with snow falling the other way.');
    const fb = await boxOf(p, '.poster .fire-btn'); await p.mouse.click(fb.x + fb.width / 2, fb.y + fb.height / 2); await p.waitForTimeout(330);
    await p.waitForTimeout(0); await shoot(p, 'furnace', { x: Math.max(0, fb.x - 150), y: Math.max(0, fb.y - 150), width: fb.width + 300, height: fb.height + 260 }, 'Tap the furnace and it throws sparks as well.');
    await at(p, '.shots', 40); await p.waitForTimeout(500);
    await shoot(p, 'screenshots', await boxOf(p, '.shots', 0).then(r => ({ ...r, height: Math.min(r.height, 640) })), 'Screenshots from the Play listing, with the captions you approved. On a phone they sit in a row you swipe sideways.');
    await ctx.close();
  }
  {
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 4, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' }); const p = await ctx.newPage();
    await p.goto(site.base + '/', { waitUntil: 'networkidle' }); await eager(p); await at(p, '.stop', 160); await p.waitForTimeout(700);
    await shoot(p, 'phone-trail', { x: 0, y: 0, width: 412, height: 915 }, 'On a phone: the trail, the hiker and the game’s card, all reachable with one thumb.');
    await ctx.close();
  }
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 4, reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(sample.base + '/', { waitUntil: 'networkidle' }); await eager(p); await at(p, '.stop:nth-child(2)', 120); await p.waitForTimeout(500);
    await shoot(p, 'SAMPLE-card', await boxOf(p, '.stop:nth-child(2) .game-card', 24), 'SAMPLE ONLY, not a real game: a made-up space game on the same trail, with its own colours and art, to show the look works far from the outdoors.');
    await p.goto(sample.base + '/comet-post/', { waitUntil: 'networkidle' }); await eager(p); await p.waitForTimeout(500);
    await shoot(p, 'SAMPLE-poster', { x: 0, y: 0, width: 1280, height: 640 }, 'SAMPLE ONLY: the made-up game’s own page, a ringed planet and a mail route in space, printed in the same screen-print style.');
    await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, 'close.json'), JSON.stringify(close, null, 1));
  console.log('stills done:', fs.readdirSync(OUT).length, 'files');
  await b.close(); site.close(); sample.close();
})();
