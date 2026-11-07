// Builds one or all concepts from the live pages: node build.js [id]. The words of every page come straight from the site's own HTML.
const fs = require('fs'), path = require('path');
const { VENDOR, font } = require('./lib');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGES = ['index', 'privacy', 'terms', 'cookies', 'refunds'];
const concepts = { 'sea-chart': './concept-chart', 'trailhead': './concept-poster', 'star-atlas': './concept-atlas' };

function installFonts(dir, list) {
  fs.mkdirSync(dir, { recursive: true }); const css = [];
  for (const f of list) {
    const src = path.join(VENDOR, 'node_modules/@fontsource', f.pkg);
    for (const v of f.files) {
      const file = `${f.pkg}-${v}.woff2`; fs.copyFileSync(path.join(src, 'files', file), path.join(dir, file));
      const [, weight, style] = v.match(/latin-(\d+)-(\w+)/);
      css.push(`@font-face{font-family:'${f.family}';src:url(fonts/${file}) format('woff2');font-weight:${weight};font-style:${style};font-display:swap}`);
    }
    // Keep each font's licence beside it. A few upstream licence files carry only a stub first line, so use the notice inside the font itself.
    let lic = fs.readFileSync(path.join(src, 'LICENSE'), 'utf8');
    if (f.notice) lic = lic.replace(/^.*\n/, f.notice + '\n');
    fs.writeFileSync(path.join(dir, `LICENSE-${f.pkg}.txt`), lic);
  }
  return css.join('\n');
}
async function buildOne(id) {
  const c = require(concepts[id]), out = path.join(ROOT, 'concepts', id), assets = path.join(out, 'assets');
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(assets, { recursive: true });
  const fontCss = installFonts(path.join(out, 'fonts'), c.fonts);
  await c.art(assets);
  fs.writeFileSync(path.join(out, 'style.css'), `/* ${c.name}: one stylesheet for the whole site. */\n${fontCss}\n${c.css}`);
  for (const p of PAGES) {
    const html = fs.readFileSync(path.join(ROOT, p + '.html'), 'utf8');
    fs.writeFileSync(path.join(out, p + '.html'), c.page(html, p).replace(/<meta name="theme-color" content="[^"]*">/, `<meta name="theme-color" content="${c.theme}">`));
  }
  for (const f of ['assets/icon.svg', 'assets/icon.png']) fs.copyFileSync(path.join(ROOT, f), path.join(out, f));
  console.log('built', id);
}
(async () => { for (const id of process.argv[2] ? [process.argv[2]] : Object.keys(concepts)) await buildOne(id); })();
