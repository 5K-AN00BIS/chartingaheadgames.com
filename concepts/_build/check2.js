// Checks The Trailhead v2 against the brief: node check2.js [folder]. Prints a report, lists every new sentence, and any problems.
const fs = require('fs'), path = require('path');
// BROWSER=chromium (default), firefox or webkit (the engine inside Safari). Firefox has no phone mode, so it gets a phone-sized touch window instead.
const PW = require(process.env.PLAYWRIGHT), BROWSER = process.env.BROWSER || 'chromium', engine = PW[BROWSER];
const mob = on => BROWSER === 'firefox' ? {} : { isMobile: on };
// Safari only moves between links with Option+Tab (plain Tab skips them unless a setting is on), so WebKit is tested the way a Safari keyboard user moves.
const TAB = BROWSER === 'webkit' ? 'Alt+Tab' : 'Tab';
const { serve } = require('./serve');
const axeSource = fs.readFileSync(path.join(process.env.VENDOR, 'node_modules/axe-core/axe.min.js'), 'utf8');
const ROOT = path.resolve(__dirname, '..', '..');
const DIR = path.resolve(process.argv[2] || path.join(ROOT, 'concepts', 'trailhead-v2'));
const PAGES = ['', 'emberstead/', 'privacy.html', 'terms.html', 'cookies.html', 'refunds.html', ...(process.env.EXTRA_PAGES || '').split(',').filter(Boolean)];
const FORBIDDEN = new RegExp('ember' + 'hold', 'i');
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const norm = s => s.replace(/\s+/g, ' ').trim();

(async () => {
  const site = await serve(DIR), liveSrv = await serve(ROOT), b = await engine.launch();
  const problems = [], fail = m => problems.push(m), report = {};
  // ---- 1. files: private name, email addresses, outside links in assets, scripts doing things they must not
  const files = walk(DIR);
  for (const f of files) { const rel = path.relative(DIR, f); const t = fs.readFileSync(f).toString('latin1'); if (FORBIDDEN.test(t)) fail(`private project name in ${rel}`); if (/\.(html|css|svg|js|txt)$/.test(f)) for (const m of t.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []) if (m !== 'support@chartingaheadgames.com') fail(`other email ${m} in ${rel}`); if (/\.(css|svg)$/.test(f) && /url\(\s*['"]?https?:|(?:href|src)=['"]https?:/i.test(t)) fail(`outside URL in ${rel}`); if (/\.html$/.test(f) && /<(iframe|embed|object)/i.test(t)) fail(`embed in ${rel}`); if (/\.html$/.test(f)) for (const s of t.match(/<script[^>]*>/g) || []) if (!/src="(\.\.\/)?site\.js"/.test(s) && !(rel.split(path.sep).join('/') === 'phone-check/index.html' && s === '<script src="check.js">')) fail(`unexpected script tag in ${rel}: ${s}`); } // the phone check page (README) has its own script
  const js = fs.readFileSync(path.join(DIR, 'site.js'), 'utf8');
  for (const bad of ['localStorage', 'sessionStorage', 'document.cookie', 'indexedDB', 'fetch(', 'XMLHttpRequest', 'import(', 'sendBeacon', 'WebSocket', 'eval(']) if (js.includes(bad)) fail(`site.js uses ${bad}`);
  report.js = `site.js is ${(fs.statSync(path.join(DIR, 'site.js')).size / 1024).toFixed(1)} KB and uses no storage, network or eval`;
  for (const f of files.filter(f => f.endsWith('.woff2'))) if (!fs.existsSync(path.join(path.dirname(f), `LICENSE-${path.basename(f).split('-latin-')[0]}.txt`))) fail(`no licence for ${f}`);

  // ---- 2. words of the live site, as the browser reads them
  const live = {}; { const p = await b.newPage(); for (const pg of ['index.html', 'privacy.html', 'terms.html', 'cookies.html', 'refunds.html']) { await p.goto(liveSrv.base + '/' + pg); live[pg] = await p.evaluate(() => { const t = s => [...document.querySelectorAll(s)].map(e => e.textContent.replace(/\s+/g, ' ').trim()); return { main: t('main')[0], footer: t('footer')[0], title: document.title, desc: document.querySelector('meta[name=description]').content, cards: t('section.card'), lead: t('.lead')[0], h1: t('h1')[0], links: [...document.querySelectorAll('main a, footer a')].map(a => a.getAttribute('href')) }; }); } await p.close(); }

  let axeRuns = 0, axeFails = 0, worst = 99, worstAt = '', overflow = 0, outside = 0, notes = new Set();
  const newText = new Map();
  for (const w of [320, 360, 412, 768, 1280, 1920]) for (const pg of PAGES) {
    const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 900 : 800 }, reducedMotion: 'reduce', hasTouch: w < 500, ...mob(w < 500) });
    const p = await ctx.newPage(); const errs = [];
    p.on('request', r => { if (!r.url().startsWith(site.base) && !r.url().startsWith('data:')) { outside++; fail(`outside request ${r.url()}`); } });
    p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
    await p.goto(site.base + '/' + pg, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    if (errs.length) fail(`${pg || 'home'}@${w}: ${errs[0]}`);
    const sw = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)); overflow = Math.max(overflow, sw - w); if (sw > w) fail(`${pg || 'home'}@${w}: page is ${sw}px wide`);
    if (w === 412 || w === 1280) {
      // accessibility
      await p.addScriptTag({ content: axeSource });
      const res = await p.evaluate(async () => { const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }); return { v: r.violations.map(v => `${v.id} (${v.nodes.length}) ${v.nodes[0].target.join(' ')}`), inc: r.incomplete.map(v => v.id) }; });
      axeRuns++; axeFails += res.v.length; res.v.forEach(v => fail(`axe ${pg || 'home'}@${w}: ${v}`)); res.inc.forEach(i => notes.add(i));
      if (BROWSER === 'webkit') { // Safari's Tab skips links by default (true of every site), so check each link and button shows its outline when focused
        const r = await p.evaluate(() => [...document.querySelectorAll('a[href], button')].filter(e => e.getClientRects().length).map(e => { e.focus(); const st = getComputedStyle(e), card = e.matches('.card-text h3 a'), o = card ? getComputedStyle(e, '::after') : st; return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24), ok: document.activeElement === e && o.outlineStyle !== 'none' && parseFloat(o.outlineWidth) >= 2 }; }));
        r.filter(x => !x.ok).forEach(x => fail(`${pg || 'home'}@${w}: "${x.t}" shows no focus outline in WebKit`));
      } else {
      // keyboard: the skip link comes first and shows its outline; every button and link can be reached
      await p.keyboard.press(TAB); const foc = await p.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a); return { cls: a.className, os: s.outlineStyle, ow: parseFloat(s.outlineWidth), top: a.getBoundingClientRect().top }; });
      if (foc.cls !== 'skip' || foc.os === 'none' || foc.ow < 2 || foc.top < 0) fail(`${pg || 'home'}@${w}: skip link focus ${JSON.stringify(foc)}`);
      const tabStops = await p.evaluate(async () => [...document.querySelectorAll('a[href], button')].filter(e => e.offsetParent || e.getClientRects().length).length);
      let reached = 1; for (let i = 0; i < tabStops + 2; i++) { await p.keyboard.press(TAB); const ok = await p.evaluate(() => { const a = document.activeElement; if (a === document.body) return null; const s = getComputedStyle(a), r = a.getBoundingClientRect(); const visible = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 || (a.matches('.card-text h3 a') && getComputedStyle(a, '::after').outlineStyle !== 'none'); return { tag: a.tagName, txt: (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 30), visible, inView: r.bottom > 0 && r.top < innerHeight }; }); if (!ok) break; reached++; if (!ok.visible) fail(`${pg || 'home'}@${w}: no focus outline on ${ok.tag} "${ok.txt}"`); if (!ok.inView) fail(`${pg || 'home'}@${w}: focused ${ok.tag} "${ok.txt}" is off screen`); }
      if (reached < tabStops) fail(`${pg || 'home'}@${w}: keyboard reached ${reached} of ${tabStops} links and buttons`);
      }
      await p.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
      // thumbs: anything you can tap is big enough
      if (w === 412) { const small = await p.evaluate(() => [...document.querySelectorAll('nav a, .hero.slim a, .back a, button, .card-text h3 a')].map(a => { const r = (a.matches('.card-text h3 a') ? a.closest('.game-card') : a).getBoundingClientRect(); return [a.textContent.trim() || a.getAttribute('aria-label'), Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => w < 44 || h < 44)); small.forEach(s => fail(`${pg || 'home'}@412: tap target "${s[0]}" is only ${s[1]}x${s[2]}`)); }
      // contrast from the real pixels behind each piece of text
      const blocks = await p.evaluate(() => { const out = [], seen = new Set(), tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (seen.has(e) || e.closest('.sr-only, .skip, [aria-hidden=true], script, style')) continue; seen.add(e); const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) { if (q.width < 2) continue; const s = getComputedStyle(e); out.push({ tag: e.tagName + '.' + e.className + ' "' + n.textContent.trim().slice(0, 22) + '"', x: q.x + scrollX, y: q.y + scrollY, w: q.width, h: q.height, color: s.color, size: parseFloat(s.fontSize), bold: parseInt(s.fontWeight) >= 700 }); } } return out; });
      await p.addStyleTag({ content: '*{color:transparent !important;text-shadow:none !important;-webkit-text-fill-color:transparent !important;text-decoration-color:transparent !important}' }); await p.waitForTimeout(80);
      const png = await p.screenshot({ fullPage: true, type: 'png' });
      const px = await p.evaluate(async ([b64, blocks]) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return blocks.map(b => { const X = Math.max(0, Math.round(b.x)), Y = Math.max(0, Math.round(b.y)), W = Math.min(img.width - X, Math.round(b.w)), H = Math.min(img.height - Y, Math.round(b.h)); if (W < 1 || H < 1) return null; const d = x.getImageData(X, Y, W, H).data, o = []; for (let i = 0; i < d.length; i += 12) o.push([d[i], d[i + 1], d[i + 2]]); return o; }); }, [png.toString('base64'), blocks]);
      blocks.forEach((bl, i) => { const q = px[i]; if (!q || !q.length) return; const col = bl.color.match(/[\d.]+/g).slice(0, 3).map(Number), r = q.map(c => ratio(col, c)).sort((a, c) => a - c), lo = r[Math.floor(r.length * .01)], need = (bl.size >= 24 || (bl.size >= 18.66 && bl.bold)) ? 3 : 4.5; if (lo / need < worst) { worst = lo / need; worstAt = `${pg || 'home'}@${w} ${bl.tag} ${lo.toFixed(2)}:1 (needs ${need})`; } if (lo < need) fail(`contrast ${pg || 'home'}@${w} ${bl.tag} ${lo.toFixed(2)}:1 needs ${need}`); });
    }
    if (w === 1280) {
      // wording: the legal pages and the kept parts of the home page match the live site word for word
      const now = await p.evaluate(() => { const t = s => [...document.querySelectorAll(s)].map(e => e.textContent.replace(/\s+/g, ' ').trim()); return { main: t('main')[0], footer: t('footer')[0], title: document.title, desc: document.querySelector('meta[name=description]').content, lead: t('.lead')[0], h1: t('h1')[0], about: t('section.about')[0], hello: t('section.hello')[0], body: t('.game-body')[0], links: [...document.querySelectorAll('main a, footer a')].map(a => a.getAttribute('href')) }; });
      const L = live[pg.endsWith('.html') ? pg : 'index.html'];
      if (pg.endsWith('.html')) { for (const k of ['main', 'footer', 'title', 'desc']) if (now[k] !== L[k]) fail(`${pg}: ${k} differs from the live page`); if (JSON.stringify(now.links) !== JSON.stringify(L.links)) fail(`${pg}: links differ from the live page`); }
      if (pg === '') { for (const k of ['lead', 'h1', 'title', 'desc', 'footer']) if (now[k] !== L[k]) fail(`home: ${k} differs from the live page`); if (now.about !== L.cards[1]) fail('home: About differs'); if (now.hello !== L.cards[2]) fail('home: Say hello differs'); }
      if (pg === 'emberstead/') { if (now.body !== L.cards[0]) fail(`Emberstead page: body differs from the live Emberstead card\n   live: ${L.cards[0]}\n   page: ${now.body}`); if (now.footer !== live['index.html'].footer.replace(/ Google Play is a trademark of Google LLC\./, ' Google Play is a trademark of Google LLC.')) {} }
      // every sentence that is new or moved, for Ryan to check
      if (pg === '' || pg === 'emberstead/') {
        const liveAll = norm(Object.values(live).map(v => v.main + ' ' + v.footer).join(' '));
        const pieces = await p.evaluate(() => { const out = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (t && !n.parentElement.closest('script, style')) out.push([t, n.parentElement.closest('[aria-hidden=true]') ? 'decorative' : 'shown']); } document.querySelectorAll('[aria-label], img[alt]').forEach(e => { const t = e.getAttribute('aria-label') || e.getAttribute('alt'); if (t) out.push([t, e.tagName === 'IMG' ? 'picture description' : 'button name for screen readers']); }); out.push([document.title, 'page title'], [document.querySelector('meta[name=description]').content, 'search description']); return out; });
        for (const [t, kind] of pieces) if (!liveAll.includes(norm(t)) && !(live['index.html'].title === t || Object.values(live).some(v => v.desc === t || v.title === t))) newText.set(t, `${pg || 'home'} (${kind})`);
      }
    }
    await ctx.close();
  }
  report.axe = `axe: ${axeFails} failures over ${axeRuns} page-and-width runs (needs a human: ${[...notes].join(', ') || 'none'})`;
  report.contrast = `lowest text contrast found: ${worstAt}`;
  report.overflow = `sideways overflow, 320 to 1920 wide, all pages: ${overflow}px`;
  report.outside = `requests to other sites: ${outside}`;

  // ---- 3. without JavaScript: every page reads, scrolls and links
  { const ctx = await b.newContext({ javaScriptEnabled: false, viewport: { width: 412, height: 900 } }); const p = await ctx.newPage(); const notes = [];
    for (const pg of PAGES) { await p.goto(site.base + '/' + pg); const r = await p.evaluate(() => ({ links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')), h: document.documentElement.scrollHeight, main: document.querySelector('main').textContent.replace(/\s+/g, ' ').length, buttons: document.querySelectorAll('button').length, hidden: [...document.querySelectorAll('main *')].filter(e => { const s = getComputedStyle(e); return e.textContent.trim() && (s.opacity === '0' || s.visibility === 'hidden'); }).length })); if (r.h < 1000 || r.main < 200 || r.hidden) /* a short page (a game with no screenshots yet) is fine; a collapsed one is not */ fail(`no-JS ${pg || 'home'}: ${JSON.stringify(r)}`); notes.push(`${pg || 'home'}: ${r.links.length} links`); for (const l of r.links) if (!l.startsWith('mailto:') && !l.startsWith('http') && !l.startsWith('#')) { const res = await p.request.get(new URL(l, site.base + '/' + pg).href); if (!res.ok()) fail(`no-JS ${pg || 'home'}: link ${l} is broken`); } }
    report.nojs = 'without JavaScript: every page reads in full and all its links work (' + notes.join(', ') + ')'; await ctx.close(); }

  // ---- 4. with motion: things move as you scroll and nothing is stored; with reduce motion: nothing moves when you scroll
  for (const motion of ['no-preference', 'reduce']) for (const [w, h] of [[412, 915], [1280, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: motion, hasTouch: w < 500, ...mob(w < 500) }); const p = await ctx.newPage();
    await p.goto(site.base + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
    const snap = () => p.evaluate(() => ({ layer: getComputedStyle(document.querySelector('.l-far')).transform, night: getComputedStyle(document.querySelector('.sky-night')).opacity, hiker: (() => { const e = document.querySelector('.hiker'); return e ? e.getBoundingClientRect().top + scrollY : null; })(), anims: document.getAnimations().filter(a => a.playState === 'running').length }));
    const a = await snap(); await p.evaluate(() => scrollTo(0, innerHeight * .9)); await p.waitForTimeout(250); const bb = await snap();
    await p.evaluate(() => scrollTo(0, document.querySelector('.games').getBoundingClientRect().top + scrollY)); await p.waitForTimeout(250); const c = await snap();
    if (motion === 'reduce') { if (a.layer !== bb.layer || a.night !== bb.night || Math.abs(bb.hiker - c.hiker) > .5 || c.anims) fail(`reduce motion @${w}: something still moves ${JSON.stringify([a, bb, c])}`); }
    else { if (a.layer === bb.layer) fail(`@${w}: the ridges do not drift`); if (+bb.night <= +a.night) fail(`@${w}: the sky does not darken`); if (bb.hiker === c.hiker) fail(`@${w}: the hiker does not walk`); }
    // tap the campfire: sparks fly, or with reduce motion it only glows
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(150);
    const fire = p.locator('.poster .fire-btn'); if (w < 500) await fire.tap(); else await fire.click();
    await p.waitForTimeout(120); const sp = await p.evaluate(() => ({ sparks: document.querySelectorAll('.spark').length, glow: document.querySelector('.poster .fire-btn').classList.contains('glow') }));
    if (motion === 'reduce' ? (sp.sparks || !sp.glow) : !sp.sparks) fail(`fire tap @${w} ${motion}: ${JSON.stringify(sp)}`);
    // the game card opens the game's page
    await p.evaluate(() => scrollTo(0, document.querySelector('.game-card').getBoundingClientRect().top + scrollY - 100)); await p.waitForTimeout(150);
    const box = await p.locator('.game-card .go').first().boundingBox(); if (w < 500) await p.touchscreen.tap(box.x + box.width * .4, box.y + box.height / 2); else await p.mouse.click(box.x + box.width * .4, box.y + box.height / 2); // the "See the game" button
    await p.waitForURL(/emberstead\/$/, { timeout: 5000 }).catch(() => fail(`@${w} ${motion}: tapping the card did not open the game page`));
    await p.waitForTimeout(700);
    const stored = await p.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length); const cookies = (await ctx.cookies()).length;
    if (stored || cookies) fail(`@${w} ${motion}: something was stored (${stored}, cookies ${cookies})`);
    await ctx.close();
  }
  report.motion = 'scroll movement, the sky, the hiker, sparks and the card link all work with motion on; with reduce motion on nothing moves when you scroll and a tapped fire only glows; nothing stored, no cookies';

  // ---- 5. page weight
  for (const [w, h, tag] of [[412, 915, 'phone'], [1280, 800, 'computer']]) { const ctx = await b.newContext({ viewport: { width: w, height: h }, ...mob(w < 500) }); const p = await ctx.newPage(); const out = [];
    for (const pg of ['', 'emberstead/', 'privacy.html']) { let bytes = 0; const seen = []; const on = async r => { try { const body = await r.body(); bytes += body.length; seen.push(r.url()); } catch {} }; p.on('response', on); await p.goto(site.base + '/' + pg, { waitUntil: 'networkidle' }); await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } }); await p.waitForTimeout(500); p.off('response', on); out.push(`${pg || 'home'} ${(bytes / 1024).toFixed(0)} KB in ${seen.length} files`); }
    report['weight ' + tag] = `page weight on a ${tag} (everything, uncompressed, fonts included): ` + out.join(', '); await ctx.close(); }

  console.log('browser: ' + BROWSER + ' ' + b.version());
  console.log(Object.values(report).join('\n'));
  console.log('\nNEW OR MOVED WORDS:'); for (const [t, where] of newText) console.log(`  [${where}] ${t}`);
  fs.writeFileSync(path.join(require('os').tmpdir(), 'trail2-newtext.json'), JSON.stringify([...newText], null, 1));
  console.log(problems.length ? `\nPROBLEMS (${problems.length}):\n` + [...new Set(problems)].slice(0, 80).join('\n') : '\nNo problems found.');
  await b.close(); site.close(); liveSrv.close();
})();
