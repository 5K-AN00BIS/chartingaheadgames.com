// How smooth is scrolling on a mid-range phone? Chromium, CPU slowed 4x (Lighthouse's "mid-tier mobile"), a real scroll gesture.
// node perf2.js [folder]. Reports frames per second and the share of slow frames while scrolling each page top to bottom.
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT);
const { serve } = require('./serve');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '..', 'trailhead-v2'));
(async () => {
  const site = await serve(DIR), b = await chromium.launch({ args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
  const rows = [];
  for (const forceJs of [false, true]) for (const [label, w, h, dpr, mobile, rate] of [['phone, CPU 4x slower', 412, 915, 2.625, true, 4], ['phone, CPU 6x slower', 412, 915, 2.625, true, 6], ['computer', 1280, 800, 1, false, 1]]) for (const pg of ['', 'emberstead/']) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile }); const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p);
    // forceJs: behave like a browser without CSS scroll timelines, so the script moves the layers itself (Safari and Firefox today)
    if (forceJs) await p.addInitScript(() => { const s = CSS.supports.bind(CSS); CSS.supports = (...a) => /animation-timeline/.test(a.join(' ')) ? false : s(...a); document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.poster .layer, .sky-night { animation: none !important; }'; document.head.append(st); }); });
    await p.addInitScript(() => { window.__loaf = 0; try { new PerformanceObserver(l => { window.__loaf += l.getEntries().length; }).observe({ type: 'long-animation-frame', buffered: false }); } catch {} });
    await p.goto(site.base + '/' + pg, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await p.evaluate(() => { window.__f = []; let last = performance.now(); const tick = t => { window.__f.push(t - last); last = t; if (window.__go) requestAnimationFrame(tick); }; window.__go = true; requestAnimationFrame(tick); });
    const dist = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    await cdp.send('Input.synthesizeScrollGesture', { x: Math.round(w / 2), y: Math.round(h * .6), yDistance: -dist, speed: 1400, gestureSourceType: 'mouse', repeatCount: 1 }); // a touch gesture does not scroll headless Chromium here, so both sizes use a wheel-style scroll
    const f = await p.evaluate(() => { window.__go = false; return window.__f.slice(2); }); const end = await p.evaluate(() => [Math.round(scrollY + innerHeight), document.documentElement.scrollHeight, window.__loaf, !!document.querySelector('.l-far').style.transform]);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const total = f.reduce((a, c) => a + c, 0), fps = f.length / (total / 1000), slow = f.filter(x => x > 25).length / f.length, worst = Math.max(...f), sorted = f.slice().sort((a, c) => a - c), p95 = sorted[Math.floor(sorted.length * .95)];
    rows.push(`${(forceJs ? 'script path ' : 'CSS path   ') + label.padEnd(22)} ${(pg || 'home').padEnd(12)} ${fps.toFixed(1)} fps average, ${(slow * 100).toFixed(1)}% of frames slower than 25 ms, 95% of frames within ${p95.toFixed(1)} ms, worst ${worst.toFixed(0)} ms (${f.length} frames over ${(total / 1000).toFixed(1)} s), long frames ${end[2]}, reached bottom ${end[0] >= end[1] - 2 ? 'yes' : 'NO ' + end}, script moved layers ${end[3]}`);
    await ctx.close();
  }
  console.log(rows.join('\n'));
  await b.close(); site.close();
})();
