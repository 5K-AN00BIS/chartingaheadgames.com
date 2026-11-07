// A screen recording of the site on a simulated old iPhone: node old-iphone-video.js <site folder> <out folder> [name]
// WebKit (Safari's engine) at iPhone 8 size, with the newer Safari features taken away (old-safari-sim.js). LIVE=1 records without
// the simulation, for comparison. A white ring shows where a finger taps; it's added for the recording only and isn't part of the site.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { webkit, devices } = require(process.env.PLAYWRIGHT);
const { serve } = require('./serve');
const { simulateOldSafari } = require('./old-safari-sim');
const [DIR, OUT, NAME = 'Old iPhone - simulated'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });

const ring = (p, x, y) => p.evaluate(([x, y]) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${x - 24}px;top:${y - 24}px;width:48px;height:48px;border:4px solid #fff;border-radius:50%;box-shadow:0 0 0 3px rgba(0,0,0,.35);z-index:99999;pointer-events:none;-webkit-transition:-webkit-transform .45s ease-out,opacity .45s ease-out;transition:transform .45s ease-out,opacity .45s ease-out`; document.documentElement.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = 'scale(1.5)'; d.style.opacity = '0'; })); setTimeout(() => d.remove(), 600); }, [x, y]);
// an eased scroll, like a thumb flicking, over a set time
const glide = (p, to, ms) => p.evaluate(([to, ms]) => new Promise(r => { const from = scrollY, t0 = performance.now(), e = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; const f = n => { const t = Math.min(1, (n - t0) / ms); scrollTo(0, from + (to - from) * e(t)); if (t < 1) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }), [to, ms]);
const yOf = (p, sel, off = 0) => p.evaluate(([s, o]) => { const e = document.querySelector(s); return Math.max(0, e.getBoundingClientRect().top + scrollY - o); }, [sel, off]);
async function tap(p, sel, fx = .5, fy = .5) {
  const b = await p.locator(sel).first().boundingBox(); const x = b.x + b.width * fx, y = b.y + b.height * fy;
  await ring(p, x, y); await p.waitForTimeout(150); await p.touchscreen.tap(x, y);
}
const settle = async (p, ms) => { await p.waitForLoadState('load'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(ms); };

(async () => {
  const site = await serve(path.resolve(DIR)), b = await webkit.launch();
  const dev = devices['iPhone 8'], { width: w, height: h } = dev.viewport;
  const ctx = await b.newContext({ ...dev, reducedMotion: 'no-preference', recordVideo: { dir: OUT, size: { width: w, height: h } } });
  if (process.env.LIVE !== '1') await simulateOldSafari(ctx);
  const p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(site.base + '/'); await settle(p, 1800);
  // the campfire at the foot of the poster
  if (await p.$('.poster .fire-btn')) { await tap(p, '.poster .fire-btn'); await p.waitForTimeout(1400); await tap(p, '.poster .fire-btn', .45, .45); await p.waitForTimeout(1400); }
  // down through the poster: the ridges slide, the sky turns to night, the star and its rays rise
  const games = await yOf(p, '.games'); await glide(p, games * .5, 2800); await p.waitForTimeout(500); await glide(p, games + 30, 2200); await p.waitForTimeout(500);
  // along the trail: the hiker walks, the postmarks land
  await glide(p, await yOf(p, '.stop', h * .2), 2200); await p.waitForTimeout(1300);
  await glide(p, await yOf(p, '.stop:nth-child(2)', h * .2), 2200); await p.waitForTimeout(1300);
  await glide(p, await yOf(p, '.stop:nth-child(1)', h * .2), 1600); await p.waitForTimeout(500);
  // Emberstead's page: tap the furnace, look at the screenshots, then back to all games
  await tap(p, '.stop:nth-child(1) .game-card', .3, .3); await settle(p, 1500);
  await tap(p, '.poster .fire-btn'); await p.waitForTimeout(1500);
  await glide(p, await yOf(p, '.game-body', h * .1), 2400); await p.waitForTimeout(600);
  await glide(p, await yOf(p, '.shots', 30), 2200); await p.waitForTimeout(800);
  const s = await p.locator('.shot-strip').boundingBox(); await ring(p, s.x + s.width * .8, s.y + s.height * .4);
  await p.locator('.shot-strip').evaluate(e => e.scrollBy({ left: e.clientWidth * .7, behavior: 'smooth' })); await p.waitForTimeout(1300);
  await tap(p, '.back a'); await settle(p, 1400);
  // Leviathan Keeper's page: the turtle over the clouds; tap the glow on its shell
  await glide(p, await yOf(p, '.stop:nth-child(2)', h * .2), 1600); await p.waitForTimeout(400);
  await tap(p, '.stop:nth-child(2) .game-card', .3, .3); await settle(p, 1600);
  await tap(p, '.poster .fire-btn', .5, .5); await p.waitForTimeout(1600);
  await glide(p, await yOf(p, '.game-body', h * .1), 2200); await p.waitForTimeout(700);
  // home again, down to About, Say hello and the last fire
  await tap(p, '.back a'); await settle(p, 1200);
  const bottom = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight); await glide(p, bottom, 3600); await p.waitForTimeout(500);
  if (await p.$('footer .fire-btn')) { await tap(p, 'footer .fire-btn'); await p.waitForTimeout(1700); }
  const video = p.video(); await ctx.close(); const webm = await video.path();
  const mp4 = path.join(OUT, NAME + '.mp4');
  // twice the size, so it's sharp on a phone (headless video is captured at the page's own size)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-vf', `scale=${w * 2}:${h * 2}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', mp4]);
  fs.unlinkSync(webm);
  console.log('recorded', mp4, (fs.statSync(mp4).size / 1048576).toFixed(1) + ' MB', errors.length ? 'PAGE ERRORS: ' + errors.join(' | ') : 'no page errors');
  await b.close(); site.close();
})().catch(e => { console.error(e); process.exit(1); });
