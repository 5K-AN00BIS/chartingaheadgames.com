// Paper, cloth and ink textures are painted once here and saved as small image tiles, so visitors' phones have nothing to compute.
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT);
const toUrl = p => 'file:///' + path.resolve(p).split(path.sep).join('/');
const fs = require('fs');

// Renders SVG markup to an image file. The browser's own canvas does the JPEG/WebP encoding.
async function paint(jobs) {
  const b = await chromium.launch();
  for (const j of jobs) {
    const page = await b.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${j.svg}</body></html>`);
    await page.waitForTimeout(150);
    const png = await page.screenshot({ type: 'png', omitBackground: !!j.alpha, clip: { x: 0, y: 0, width: j.w, height: j.h } });
    if (j.type === 'png') { fs.writeFileSync(j.out, png); await page.close(); continue; }
    const data = await page.evaluate(async ([b64, mime, q]) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL(mime, q).split(',')[1];
    }, [png.toString('base64'), j.type === 'webp' ? 'image/webp' : 'image/jpeg', j.q || .78]);
    fs.writeFileSync(j.out, Buffer.from(data, 'base64')); await page.close();
  }
  await b.close();
}
// Crops a picture to a new size.
async function crop(src, out, box, size, q = .86) {
  const b = await chromium.launch(); const page = await b.newPage();
  await page.goto('about:blank');
  const data = await page.evaluate(async ([b64, box, size, q]) => {
    const img = new Image(); img.src = 'data:image/jpeg;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = size[0]; c.height = size[1]; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, box[0], box[1], box[2], box[3], 0, 0, size[0], size[1]);
    return c.toDataURL('image/jpeg', q).split(',')[1];
  }, [fs.readFileSync(src).toString('base64'), box, size, q]);
  fs.writeFileSync(out, Buffer.from(data, 'base64')); await b.close();
}
module.exports = { paint, crop, toUrl };
