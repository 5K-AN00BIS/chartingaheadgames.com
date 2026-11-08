// Old Marrow's painted pictures for the site, at 1x, 2x and 3x, so every screen gets a turtle at least as sharp as its pixels (Ryan, 2026-11-07:
// "it should be full quality"). node games/leviathan-keeper-raster.js   (needs PLAYWRIGHT)
// Source: concepts/_private/keeper-art (git-ignored). mix-1.png is the painting Ryan chose; mix-1-topaz4x.png is that painting enlarged 4x
// with Topaz Image Upscale (High Fidelity V3, in Ryan's image workspace); cutout-m1-fall-4x.png is the 4x cut-out: Topaz's pixels with the
// original cut-out's transparency and edge clean-up carried over (leviathan-keeper-cutout4x.js, 2026-11-07).
// Writes near-wide*.webp, near-phone*.webp and card*.jpg into games/leviathan-keeper/.
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT);
const SRC = path.resolve(__dirname, '..', '..', '_private', 'keeper-art'), OUT = path.join(__dirname, 'leviathan-keeper');
// where the turtle sits in each poster, in the 1280 x 720 painting's pixels (the same placing as the 1x pictures before)
const PLACE = { wide: { W: 1600, H: 820, x: 96, y: 40, k: 1.1 }, phone: { W: 824, H: 720, x: -233, y: 121, k: .86 } };
const CARD = { x: 0, y: 52, w: 1280, h: 536 }; // the card is this crop of the painting

(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const url = f => 'data:image/png;base64,' + fs.readFileSync(path.join(SRC, f)).toString('base64');
  await p.setContent('<body></body>');
  const write = async (name, job) => { const data = await p.evaluate(job.fn, job.args); fs.writeFileSync(path.join(OUT, name), Buffer.from(data, 'base64')); console.log(name, (fs.statSync(path.join(OUT, name)).size / 1024).toFixed(0) + ' KB'); };
  const poster = ([src, P, s, srcScale]) => (async () => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = Math.round(P.W * s); c.height = Math.round(P.H * s);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.drawImage(img, P.x * s, P.y * s, img.naturalWidth / srcScale * P.k * s, img.naturalHeight / srcScale * P.k * s);
    return c.toDataURL('image/webp', .82).split(',')[1];
  })();
  const cut4 = url('cutout-m1-fall-4x.png');
  for (const [size, P] of Object.entries(PLACE)) for (const s of [1, 2, 3]) await write(`near-${size}${s === 1 ? '' : '-' + s + 'x'}.webp`, { fn: poster, args: [cut4, P, s, 4] });
  const card = ([src, C, w]) => (async () => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * C.h / C.w);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, C.x * 4, C.y * 4, C.w * 4, C.h * 4, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .86).split(',')[1];
  })();
  const top4 = url('mix-1-topaz4x.png');
  await write('card.jpg', { fn: card, args: [top4, CARD, 1280] });
  await write('card-2x.jpg', { fn: card, args: [top4, CARD, 2560] });
  // check: the new 1x turtle covers the same pixels as the old one
  const check = await p.evaluate(async ([a, bb]) => {
    const load = async s => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; };
    const x = await load(a), y = await load(bb); let d = 0, n = 0; for (let i = 3; i < x.length; i += 4) { d += Math.abs(x[i] - y[i]); n++; } return (d / n).toFixed(2);
  }, ['data:image/webp;base64,' + fs.readFileSync(path.join(OUT, 'near-wide.webp')).toString('base64'), 'data:image/webp;base64,' + fs.readFileSync(path.join(SRC, 'near-wide-m1.webp')).toString('base64')]);
  console.log('mean alpha difference from the old 1x wide picture:', check, '(near 0 means the turtle sits where it did)');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
