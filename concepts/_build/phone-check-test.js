// node phone-check-test.js <site folder with phone-check/index.html> <screenshot folder>
// Opens the phone-check page in several setups (the old-iPhone simulation with Reduce Motion off and on, a small iPhone, today's browsers,
// and two made-up failures it must catch: a script that breaks, and a sheet lying over the home page's fire), taps its fire and prints what it reports.
const path = require('path'), fs = require('fs');
const B = './';
const pw = require(process.env.PLAYWRIGHT), { serve } = require(B + 'serve'), { simulateOldSafari } = require(B + 'old-safari-sim');
const [ROOT, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const runs = [
  ['old-iphone', 'webkit', { old: true }],
  ['old-iphone-reduce', 'webkit', { old: true, reduce: true }],
  ['old-iphone-broken', 'webkit', { old: true, broken: true }],
  ['old-iphone-covered', 'webkit', { old: true, cover: true }],
  ['old-iphone-se', 'webkit', { old: true, se: true }],
  ['new-iphone', 'webkit', {}],
  ['chromium', 'chromium', {}],
  ['firefox', 'firefox', {}],
];
(async () => {
  const srv = await serve(path.resolve(ROOT));
  for (const [name, eng, o] of runs) {
    const b = await pw[eng].launch();
    const dev = eng === 'webkit' ? pw.devices[o.se ? 'iPhone SE' : 'iPhone 8'] : { viewport: { width: 375, height: 667 }, hasTouch: true, ...(eng === 'chromium' ? { isMobile: true, deviceScaleFactor: 2 } : {}) };
    const ctx = await b.newContext({ ...dev, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    if (o.old) await simulateOldSafari(ctx);
    // a pretend failure: the site's script breaks before the fires become buttons
    if (o.broken) await ctx.route('**/site.js', async r => { const res = await r.fetch(); const t = (await res.text()).replace("/* 4. Tap a fire", "reduce.notAFunction();\n  /* 4. Tap a fire"); r.fulfill({ response: res, body: t }); });
    // a pretend failure: something lies over the home page's fire
    if (o.cover) await ctx.route(/\/$/, async r => { if (r.request().url() !== srv.base + '/') return r.fallback(); const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('</body>', '<div class="sheet-over" style="position:absolute;left:0;top:0;width:100%;height:900px;z-index:50"></div></body>') }); });
    const p = await ctx.newPage(), errs = [], outside = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('request', q => { if (!q.url().startsWith(srv.base) && !q.url().startsWith('data:')) outside.push(q.url()); });
    await p.goto(srv.base + '/phone-check/', { waitUntil: 'load' });
    await p.waitForFunction(() => document.querySelectorAll('#rows dd').length && ![...document.querySelectorAll('#rows dd')].some(d => d.textContent === '…' || /…/.test(d.textContent)), null, { timeout: 40000 }).catch(() => console.log('  (timed out waiting)'));
    const fire = await p.$('.check-fire .fire-btn');
    if (fire) { for (let i = 0; i < 2; i++) { await fire.tap(); await p.waitForTimeout(500); } await fire.tap(); await p.waitForTimeout(200); }
    await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }); await p.screenshot({ path: `${OUT}/${name}-screen.png` });
    await p.waitForTimeout(500);
    const res = await p.evaluate(() => ({ verdict: document.getElementById('verdict').textContent, rows: [...document.querySelectorAll('#rows div')].map(d => d.children[0].textContent + ': ' + d.children[1].textContent), scrollW: document.documentElement.scrollWidth - innerWidth, h: document.documentElement.scrollHeight }));
    console.log('=== ' + name + '\n' + res.verdict + '\n  ' + res.rows.join('\n  ') + `\n  [page errors: ${errs.length ? errs.join(' | ') : 'none'}; outside requests: ${outside.length}; sideways overflow ${res.scrollW}px; page height ${res.h}px]`);
    await b.close();
  }
  srv.close();
})().catch(e => { console.error(e); process.exit(1); });
