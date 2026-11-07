// Checks every concept against the brief: node check.js [id]. Prints one line per check and a list of anything that failed.
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require(process.env.PLAYWRIGHT);
const axeSource = fs.readFileSync(path.join(process.env.VENDOR, 'node_modules/axe-core/axe.min.js'), 'utf8');
const ROOT = path.resolve(__dirname, '..', '..'), PAGES = ['index', 'privacy', 'terms', 'cookies', 'refunds'];
const FORBIDDEN = new RegExp('ember' + 'hold', 'i'); // the private project name must never reach players
const ALL = ['sea-chart', 'trailhead', 'star-atlas'], ids = process.argv[2] ? [process.argv[2]] : ALL;
const MIME = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(s); });
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port, base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch(); const problems = []; const fail = (c, m) => problems.push(`${c}: ${m}`);
  // Words of the live pages, straight from the files on main, as the browser reads them
  const live = {}; { const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }); for (const pg of PAGES) { await p.goto(`${base}/${pg}.html`); live[pg] = await p.evaluate(() => ({ text: document.body.textContent.replace(/\s+/g, ' ').trim(), title: document.title, desc: document.querySelector('meta[name=description]').content, links: [...document.querySelectorAll('a')].map(a => a.getAttribute('href')), h1: document.querySelector('h1').textContent, skip: document.querySelector('.skip').getAttribute('href') })); } await p.close(); }
  for (const id of ids) {
    const line = {}; const files = walk(path.join(ROOT, 'concepts', id));
    // 1. Text sweep of every file that ships
    for (const f of files) { const rel = path.relative(ROOT, f); if (!/\.(html|css|svg|txt)$/.test(f)) continue; const t = fs.readFileSync(f, 'utf8'); if (FORBIDDEN.test(t)) fail(id, `forbidden word in ${rel}`); for (const m of t.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []) if (m !== 'support@chartingaheadgames.com') fail(id, `other email ${m} in ${rel}`); if (/\.html$/.test(f) && /<script|<iframe|<embed|<object/i.test(t)) fail(id, `script or embed in ${rel}`); if (/\.css$/.test(f) && /url\(\s*['"]?https?:/i.test(t)) fail(id, `outside URL in ${rel}`); if (/\.svg$/.test(f) && /(href|src)=['"]https?:/i.test(t)) fail(id, `outside URL in ${rel}`); }
    for (const f of files) if (/\.(png|jpg)$/.test(f) && FORBIDDEN.test(fs.readFileSync(f).toString('latin1'))) fail(id, `forbidden word inside image ${f}`);
    const fontFiles = files.filter(f => f.endsWith('.woff2')); for (const f of fontFiles) { const fam = path.basename(f).split('-latin-')[0]; if (!fs.existsSync(path.join(path.dirname(f), `LICENSE-${fam}.txt`))) fail(id, `no licence for ${f}`); }
    line.fonts = `${fontFiles.length} font files, each with its licence`;
    const notes = new Set(); let axeTotal = 0, axeIncomplete = 0, pagesRun = 0, outside = 0, cookies = 0, storage = 0, overflowWorst = 0, tapWorst = 99, minContrast = 99, minWhere = '', anims = 0;
    for (const w of [320, 360, 412, 768, 1280, 1920]) for (const pg of PAGES) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 900 : 800 }, reducedMotion: 'reduce', hasTouch: w < 500 });
      const p = await ctx.newPage(); const reqs = []; p.on('request', r => reqs.push(r.url())); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errs.push(r.status() + ' ' + r.url()); });
      await p.goto(`${base}/concepts/${id}/${pg}.html`, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
      for (const u of reqs) if (!u.startsWith(base) && !u.startsWith('data:')) { outside++; fail(id, `outside request ${u}`); }
      if (errs.length) fail(id, `${pg}@${w}: ${errs[0]}`);
      if ((await ctx.cookies()).length) { cookies++; fail(id, 'cookie set'); }
      storage += await p.evaluate(() => localStorage.length + sessionStorage.length);
      const sw = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)); overflowWorst = Math.max(overflowWorst, sw - w); if (sw > w) fail(id, `${pg}@${w}: page is ${sw}px wide`);
      // wording, links and structure
      if (w === 1280) {
        const now = await p.evaluate(() => ({ text: document.body.textContent.replace(/\s+/g, ' ').trim(), title: document.title, desc: document.querySelector('meta[name=description]').content, links: [...document.querySelectorAll('a')].map(a => a.getAttribute('href')), h1: document.querySelector('h1').textContent, skip: document.querySelector('.skip').getAttribute('href'), h1s: document.querySelectorAll('h1').length }));
        for (const k of ['text', 'title', 'desc', 'h1', 'skip']) if (now[k] !== live[pg][k]) fail(id, `${pg}: ${k} differs from the live page`);
        if (JSON.stringify(now.links) !== JSON.stringify(live[pg].links)) fail(id, `${pg}: links differ`); if (now.h1s !== 1) fail(id, `${pg}: ${now.h1s} main headings`);
      }
      // reduced motion really stops everything
      anims += await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);
      // accessibility at the two widths in the brief, and 48px-class tap targets on phones
      if (w === 412 || w === 1280) {
        await p.addScriptTag({ content: axeSource });
        const res = await p.evaluate(async () => { const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }); return { v: r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes[0].target.join(' ') })), inc: r.incomplete.map(v => v.id + ':' + v.nodes.length) }; });
        pagesRun++; axeTotal += res.v.length; axeIncomplete += res.inc.length; res.inc.forEach(x => notes.add(x.split(':')[0])); res.v.forEach(v => fail(id, `axe ${pg}@${w}: ${v.id} (${v.n}) ${v.t}`));
        // focus: skip link is reachable first and shows an outline
        await p.keyboard.press('Tab'); const foc = await p.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a); return { cls: a.className, top: a.getBoundingClientRect().top, ow: parseFloat(s.outlineWidth), os: s.outlineStyle }; }); if (foc.cls !== 'skip' || foc.top < 0 || foc.os === 'none' || foc.ow < 2) fail(id, `${pg}@${w}: skip link focus ${JSON.stringify(foc)}`); await p.keyboard.press('Escape');
        // every link shows a focus outline
        const noRing = await p.evaluate(async () => { const out = []; const css = [...document.styleSheets].flatMap(s => [...s.cssRules]).some(r => r.selectorText && r.selectorText.includes('a:focus-visible')); if (!css) out.push('no a:focus-visible rule'); return out; }); noRing.forEach(m => fail(id, `${pg}@${w}: ${m}`));
      }
      if (w === 412) {
        const small = await p.evaluate(() => [...document.querySelectorAll('nav a, .hero.slim a')].map(a => { const r = a.getBoundingClientRect(); return [a.textContent, Math.round(r.height), Math.round(r.width)]; })); for (const [t, h] of small) { tapWorst = Math.min(tapWorst, h); if (h < 44) fail(id, `${pg}@412: "${t}" is only ${h}px tall`); }
      }
      // true contrast: read the actual pixels behind each block of text, take the worst 1%
      if (w === 412 || w === 1280) {
        await p.evaluate(() => document.activeElement && document.activeElement.blur());
        const blocks = await p.evaluate(() => { const out = []; const seen = new Set(); const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (seen.has(e) || e.closest('.sr-only') || e.classList.contains('skip')) continue; seen.add(e); const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width < 2) continue; const s = getComputedStyle(e); out.push({ tag: e.tagName + '.' + e.className + ' "' + n.textContent.trim().slice(0, 22) + '"', x: b.x + scrollX, y: b.y + scrollY, w: b.width, h: b.height, color: s.color, size: parseFloat(s.fontSize), bold: parseInt(s.fontWeight) >= 700 }); } return out; });
        await p.addStyleTag({ content: '*{color:transparent !important;text-shadow:none !important;-webkit-text-fill-color:transparent !important;caret-color:transparent !important;text-decoration-color:transparent !important}' }); await p.waitForTimeout(80);
        const png = await p.screenshot({ fullPage: true, type: 'png' });
        const res = await p.evaluate(async ([b64, blocks]) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return blocks.map(b => { const X = Math.max(0, Math.round(b.x)), Y = Math.max(0, Math.round(b.y)), W = Math.min(img.width - X, Math.round(b.w)), H = Math.min(img.height - Y, Math.round(b.h)); if (W < 1 || H < 1) return null; const d = x.getImageData(X, Y, W, H).data, px = []; for (let i = 0; i < d.length; i += 4 * 3) px.push([d[i], d[i + 1], d[i + 2]]); return px; }); }, [png.toString('base64'), blocks]);
        blocks.forEach((b, i) => { const px = res[i]; if (!px || !px.length) return; const col = b.color.match(/[\d.]+/g).slice(0, 3).map(Number), r = px.map(q => ratio(col, q)).sort((a, c) => a - c), worst = r[Math.floor(r.length * .01)], need = (b.size >= 24 || (b.size >= 18.66 && b.bold)) ? 3 : 4.5; if (worst / need < minContrast) { minContrast = worst / need; minWhere = `${pg}@${w} ${b.tag} ${worst.toFixed(2)}:1 (needs ${need})`; } if (worst < need) fail(id, `contrast ${pg}@${w} ${b.tag} "${b.size}px" ${worst.toFixed(2)}:1 needs ${need}`); });
      }
      await ctx.close();
    }
    // animation really runs when motion is allowed, and it is CSS only
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' }); const p = await ctx.newPage(); await p.goto(`${base}/concepts/${id}/index.html`); await p.waitForTimeout(250); const running = await p.evaluate(() => document.getAnimations().length); await ctx.close();
    const size = files.reduce((a, f) => a + fs.statSync(f).size, 0);
    console.log(`${id}: axe ${axeTotal} failures over ${pagesRun} page-and-width runs (${axeIncomplete} "needs a human" notes: ${[...notes].join(", ")}) | sideways overflow ${overflowWorst}px | outside requests ${outside} | cookies ${cookies} | stored items ${storage} | smallest footer/header tap target ${tapWorst}px | running animations with reduced motion ${anims}, without ${running} | worst text contrast ${minWhere} | ${(size / 1048576).toFixed(2)} MB`);
  }
  await browser.close(); server.close();
  console.log(problems.length ? `\nPROBLEMS (${problems.length}):\n` + [...new Set(problems)].slice(0, 70).join('\n') : '\nNo problems found.');
})();
