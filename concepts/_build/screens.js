// Every screen (Ryan, 2026-11-07): screenshot a built site on twelve real screen shapes and densities, from a small phone to a 5120-wide
// ultrawide, in Microsoft Edge by default (BROWSER=chromium|firefox|webkit for the others). Reports sideways scroll, failed loads, script
// errors, each poster's height and fire, and which size of each painted picture the screen chose.
// node screens.js <site folder> <out folder> [filter]
const fs = require('fs'), path = require('path');
const PW = require(process.env.PLAYWRIGHT);
const { serve } = require('./serve');
const [site, out, filter] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const SCREENS = [
  ['phone-se', 375, 667, 2, true], ['pixel', 412, 915, 2.625, true], ['phone-land', 844, 390, 3, true], ['ipad-port', 820, 1180, 2, true],
  ['laptop', 1366, 650, 1], ['mac-14', 1512, 860, 2], ['fhd', 1920, 950, 1], ['qhd', 2560, 1300, 1], ['ultrawide', 3440, 1300, 1],
  ['4k-150', 2560, 1300, 1.5], ['4k-100', 3840, 2000, 1], ['super-uw', 5120, 1300, 1],
];
const PAGES = [['home', ''], ['keeper', 'leviathan-keeper/'], ['ember', 'emberstead/'], ['privacy', 'privacy.html']];
(async () => {
  const srv = await serve(path.resolve(site));
  const name = process.env.BROWSER || 'msedge', engine = PW[name === 'msedge' ? 'chromium' : name];
  const b = await engine.launch(name === 'msedge' ? { channel: 'msedge' } : {});
  const errs = [];
  for (const [id, w, h, dpr, mobile] of SCREENS) {
    if (filter && !id.match(filter)) continue;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: name !== 'firefox' && !!mobile, hasTouch: !!mobile, reducedMotion: 'no-preference' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${id}: ${e.message}`)); p.on('console', m => { if (m.type() === 'error') errs.push(`${id}: ${m.text()}`); });
    p.on('requestfailed', r => errs.push(`${id}: failed ${r.url()}`)); p.on('response', r => { if (r.status() >= 400) errs.push(`${id}: ${r.status()} ${r.url()}`); });
    for (const [pg, url] of PAGES) {
      if (pg === 'privacy' && !id.match(/ultrawide|pixel/)) continue;
      await p.goto(srv.base + '/' + url, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
      const info = await p.evaluate(() => { const po = document.querySelector('.poster'); const f = document.querySelector('.poster .fire-btn, .poster .glow-spot'); const imgs = [...document.querySelectorAll('.poster img')].map(i => i.currentSrc.split('/').pop()); return { sw: document.documentElement.scrollWidth, iw: innerWidth, ph: po && po.offsetHeight, fire: f && (r => [Math.round(r.left), Math.round(r.top), Math.round(r.width)])(f.getBoundingClientRect()), imgs: imgs.filter(s => !s.endsWith('.svg')) }; });
      if (info.sw > info.iw) errs.push(`${id} ${pg}: sideways scroll ${info.sw} > ${info.iw}`);
      console.log(`${id} ${w}x${h}@${dpr} ${pg}: poster ${info.ph}px, fire ${JSON.stringify(info.fire)} ${info.imgs.join(' ')}`);
      await p.screenshot({ path: path.join(out, `${id}-${pg}.png`), scale: 'css' });
      if (pg === 'home') { await p.evaluate(() => document.querySelector('#games').scrollIntoView()); await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `${id}-${pg}-games.png`), scale: 'css' }); await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `${id}-${pg}-end.png`), scale: 'css' }); }
      if (pg === 'ember') { await p.evaluate(() => document.querySelector('.shots') && document.querySelector('.shots').scrollIntoView()); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, `${id}-${pg}-shots.png`), scale: 'css' }); }
    }
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(errs.length ? 'PROBLEMS:\n  ' + errs.join('\n  ') : 'no script errors, failed loads or sideways scroll');
})().catch(e => { console.error(e); process.exit(1); });
