// node old-iphone.js <site folder> <screenshot folder>   (OLD=0 runs the same steps in today's WebKit, for comparison)
// Pretend to be an old iPhone's Safari (around iOS 12): take away the newer CSS and script features the site uses,
// then open the pages at iPhone 8 size and look. OLD=0 runs the same steps with nothing taken away, for comparison.
const path = require('path'), fs = require('fs');
const { webkit, devices } = require(process.env.PLAYWRIGHT);
const { serve } = require('./serve');
const ROOT = path.resolve(process.argv[2]), OUT = process.argv[3], OLD = process.env.OLD !== '0';
fs.mkdirSync(OUT, { recursive: true });
const oldCss = css => css
  .replace(/@supports not \(aspect-ratio: 1 \/ 1\)/g, '@media all')
  .replace(/@supports \(animation-timeline: scroll\(\)\)/g, '@supports (x-old-safari: none)')
  .replace(/(^|[;{])\s*[-a-z]+\s*:[^;{}]*(clamp\(|cqi|aspect-ratio)[^;{}]*(?=[;}])/g, '$1')
  .replace(/(^|[;{])\s*aspect-ratio\s*:[^;{}]*(?=[;}])/g, '$1')
  .replace(/(^|[;{])\s*overflow-x:\s*clip\s*(?=[;}])/g, '$1')
  .replace(/(^|[;{])\s*(inset|clip-path|offset-[a-z]+|container-type)\s*:[^;{}]*(?=[;}])/g, '$1');
(async () => {
  const srv = await serve(ROOT);
  const b = await webkit.launch();
  const ctx = await b.newContext({ ...devices['iPhone 8'] });
  if (OLD) {
    await ctx.addInitScript(() => {
      const orig = CSS.supports.bind(CSS);
      CSS.supports = (a, v) => /offset-path|aspect-ratio|animation-timeline|container/.test(a + ' ' + (v || '')) ? false : (v === undefined ? orig(a) : orig(a, v));
      Object.defineProperty(MediaQueryList.prototype, 'addEventListener', { value: undefined, configurable: true });
      Element.prototype.animate = undefined;
    });
    await ctx.route('**/*', async r => {
      const u = r.request().url();
      if (u.endsWith('.webp')) return r.abort();
      if (u.endsWith('.css') || u.endsWith('/') || u.endsWith('.html')) {
        const res = await r.fetch(); let t = await res.text();
        t = u.endsWith('.css') ? oldCss(t) : t.replace(/<source[^>]*type="image\/webp"[^>]*>/g, '');
        return r.fulfill({ response: res, body: t });
      }
      return r.continue();
    });
  }
  const tag = OLD ? 'old' : 'new';
  for (const pg of ['/', '/leviathan-keeper/', '/emberstead/']) {
    const p = await ctx.newPage(); const errs = [], webp = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('request', q => q.url().endsWith('.webp') && webp.push(q.url()));
    await p.goto(srv.base + pg, { waitUntil: 'load' }); await p.waitForTimeout(700);
    const name = tag + '-' + (pg.replace(/\//g, '') || 'home');
    const info = await p.evaluate(() => {
      const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top + scrollY), Math.round(b.width), Math.round(b.height)]; };
      const imgs = [...document.querySelectorAll('.poster img, .shot-strip img')].map(i => [i.currentSrc.split('/').pop(), i.naturalWidth > 0]);
      return { poster: r('.poster'), fire: r('.poster button.fire, .poster button.glow-spot'), footFire: r('footer button.fire'), hiker: r('.hiker'), marker: r('.stop .marker'), postmark: r('.postmark'), imgs, overflowX: document.documentElement.scrollWidth - innerWidth };
    });
    await p.screenshot({ path: `${OUT}/${name}-1-top.png` });
    const far = '.l-far, .l-mid';
    const t0 = await p.evaluate(s => getComputedStyle(document.querySelector(s)).transform, far);
    await p.evaluate(() => scrollTo(0, 220)); await p.waitForTimeout(400);
    info.drift = [t0, await p.evaluate(s => getComputedStyle(document.querySelector(s)).transform, far)];
    await p.screenshot({ path: `${OUT}/${name}-2-scrolled.png` });
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
    const btn = await p.$('.poster button.fire, .poster button.glow-spot');
    if (btn) { await btn.tap(); await p.waitForTimeout(150); info.tap = await p.evaluate(() => { const b = document.querySelector('.poster button.fire, .poster button.glow-spot'); return { cls: b.className, sparks: document.querySelectorAll('.spark').length }; }); await p.screenshot({ path: `${OUT}/${name}-3-tap.png` }); }
    if (pg === '/') { await p.evaluate(() => document.querySelector('#games').scrollIntoView()); await p.waitForTimeout(400); info.hikerAtGames = await p.evaluate(() => { const h = document.querySelector('.hiker').getBoundingClientRect(), m = document.querySelector('.stop .marker').getBoundingClientRect(); return { hiker: [Math.round(h.left), Math.round(h.top)], marker: [Math.round(m.left), Math.round(m.top)] }; }); await p.screenshot({ path: `${OUT}/${name}-4-games.png` }); }
    if (pg === '/emberstead/') { await p.evaluate(() => document.querySelector('.shots').scrollIntoView()); await p.waitForTimeout(600); await p.screenshot({ path: `${OUT}/${name}-4-shots.png` }); info.imgs = await p.evaluate(() => [...document.querySelectorAll('.shot-strip img')].map(i => [i.currentSrc.split('/').pop(), i.naturalWidth > 0])); }
    console.log(name, JSON.stringify(info), 'webp loaded:', webp.length, errs.length ? 'ERRORS ' + errs.join(' | ') : 'no errors');
    await p.close();
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
