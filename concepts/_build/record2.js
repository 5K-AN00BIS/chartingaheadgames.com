// Screen recordings of scrolling and tapping, phone-sized and computer-sized: node record2.js <siteFolder> <outFolder> [sample]
// A white ring is drawn where a finger or mouse presses. It is added only for these recordings and is not part of the site.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require(process.env.PLAYWRIGHT);
const { serve } = require('./serve');
const [DIR, OUT, mode] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });

const ring = (p, x, y) => p.evaluate(([x, y]) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${x - 26}px;top:${y - 26}px;width:52px;height:52px;border:4px solid #fff;border-radius:50%;box-shadow:0 0 0 3px rgba(0,0,0,.35);z-index:99999;pointer-events:none;transition:transform .45s ease-out,opacity .45s ease-out`; document.documentElement.append(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = 'scale(1.5)'; d.style.opacity = '0'; })); setTimeout(() => d.remove(), 600); }, [x, y]);
// an eased scroll, like a thumb flicking, over a set time
const glide = (p, to, ms) => p.evaluate(([to, ms]) => new Promise(r => { const from = scrollY, t0 = performance.now(), e = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; const f = n => { const t = Math.min(1, (n - t0) / ms); scrollTo(0, from + (to - from) * e(t)); if (t < 1) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }), [to, ms]);
const yOf = (p, sel, off = 0) => p.evaluate(([s, o]) => { const e = document.querySelector(s); return Math.max(0, e.getBoundingClientRect().top + scrollY - o); }, [sel, off]);
async function press(p, mobile, sel, fx = .5, fy = .5) {
  const b = await p.locator(sel).first().boundingBox(); const x = b.x + b.width * fx, y = b.y + b.height * fy;
  await ring(p, x, y); await p.waitForTimeout(120);
  if (mobile) await p.touchscreen.tap(x, y); else { await p.mouse.move(x, y, { steps: 8 }); await p.mouse.click(x, y); }
}

(async () => {
  const site = await serve(path.resolve(DIR)), b = await chromium.launch();
  const runs = mode === 'sample' ? [['Sample - two games on the trail (computer)', 1280, 800, false]] : [['Phone - scroll and tap', 412, 915, true], ['Computer - scroll and click', 1280, 800, false]];
  for (const [name, w, h, mobile] of runs) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: 'no-preference', recordVideo: { dir: OUT, size: { width: w, height: h } } }); // headless video is captured at the page's own size
    const p = await ctx.newPage();
    await p.goto(site.base + '/', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1600);
    if (mode !== 'sample') { await press(p, mobile, '.poster .fire-btn'); await p.waitForTimeout(1300); await press(p, mobile, '.poster .fire-btn', .45, .45); await p.waitForTimeout(1300); }
    // down through the poster: the ridges slide, the sky turns to night
    const games = await yOf(p, '.games'); await glide(p, games * .55, 2600); await p.waitForTimeout(400); await glide(p, games + 40, 2000); await p.waitForTimeout(500);
    // along the trail: the hiker walks, the postmark lands
    const first = await yOf(p, '.stop', h * .22); await glide(p, first, 2200); await p.waitForTimeout(1300);
    if (mode === 'sample') { const second = await yOf(p, '.stop:nth-child(2)', h * .22); await glide(p, second, 2200); await p.waitForTimeout(1200); await glide(p, await yOf(p, '.stop-next', h * .5), 1600); await p.waitForTimeout(900); await glide(p, second, 1400); await p.waitForTimeout(500); await press(p, mobile, '.stop:nth-child(2) .game-card', .3, .35); }
    else { await press(p, mobile, '.game-card', .3, .35); }
    // the game's page: its picture grows into the page
    await p.waitForLoadState('networkidle'); await p.waitForTimeout(1600);
    const body = await yOf(p, '.game-body', h * .1); await glide(p, body * .9, 2600); await p.waitForTimeout(500);
    if (mode !== 'sample') { await glide(p, 0, 1400); await p.waitForTimeout(300); await press(p, mobile, '.poster .fire-btn'); await p.waitForTimeout(1500); }
    const shots = await yOf(p, (await p.$('.shots')) ? '.shots' : '.back', (await p.$('.shots')) ? 40 : h * .6); await glide(p, shots, 2400); await p.waitForTimeout(700);
    if (mobile && mode !== 'sample') { const s = await p.locator('.shot-strip').boundingBox(); await ring(p, s.x + s.width * .8, s.y + s.height * .4); await p.locator('.shot-strip').evaluate(e => e.scrollBy({ left: e.clientWidth * .7, behavior: 'smooth' })); await p.waitForTimeout(1100); }
    await press(p, mobile, '.back a'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(1300);
    // back home: down to About, Say hello and the last fire
    const bottom = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight); await glide(p, bottom, 3400); await p.waitForTimeout(500);
    if (mode !== 'sample') { await press(p, mobile, 'footer .fire-btn'); await p.waitForTimeout(1500); }
    await p.waitForTimeout(400);
    const video = p.video(); await ctx.close(); const webm = await video.path();
    const mp4 = path.join(OUT, name + '.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, ...(mobile ? ['-vf', `scale=${w * 2}:${h * 2}:flags=lanczos`] : []), '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', mp4]);
    fs.unlinkSync(webm); console.log('recorded', mp4, (fs.statSync(mp4).size / 1048576).toFixed(1) + ' MB');
  }
  await b.close(); site.close();
})();
