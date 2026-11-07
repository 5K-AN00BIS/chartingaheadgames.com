// Photographs every concept at 3x: full pages at phone and desktop width, plus close-ups of the drawn details. node shots.js <outDir>
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT);
const ROOT = path.resolve(__dirname, '..').split(path.sep).join('/');
const out = process.argv[2];

// Close-ups are taken from the real pages. box = [x, y, w, h] in page pixels at the given width. A selector box follows that element instead.
const CLOSE = {
  'sea-chart': [
    ['rose', 'index', 1280, [920, 152, 326, 372], 'The compass rose. All 32 points are drawn, each split light and dark. North is marked with a small flame, not the usual lily, and the needle swings and settles when the page opens.'],
    ['title', 'index', 1280, [196, 52, 700, 320], 'The title plate. Engraved-style lettering in a frame of curled straps, with leaf work at the corners, a fire on top and a ribbon below.'],
    ['ship', 'index', 1280, [336, 370, 430, 196], 'The route, the ship on it and the water lines round the coast. Old charts drew these lines by hand, one inside the other.'],
    ['fire', 'index', 1280, [4, 300, 330, 230], 'The campfire. Two routes leave it: one sails to the guiding star, one runs down the page past each section.'],
    ['serpent', 'index', 1280, [40, 44, 262, 280], 'The island and a small sea serpent, for the waters nobody has sailed yet.'],
    ['star', 'index', 1280, [1060, 2, 216, 150], 'The guiding star, where the route ends, among small depth numbers and wind lines.'],
    ['tools', 'index', 1280, ['.card:nth-of-type(2) .note', 18], 'Beside the About text: a navigator\'s dividers and a quill.'],
    ['bottle', 'index', 1280, ['.card:nth-of-type(3) .note', 18], 'Beside Say hello: a message in a bottle.'],
    ['legal', 'refunds', 1280, [10, 20, 620, 400], 'On the legal pages the same route carries on, with a stop at every heading. The drop letter, frame ticks and paper folds carry over too.'],
  ],
  'trailhead': [
    ['title', 'index', 1280, [84, 72, 730, 216], 'The lettering. Tall poster capitals with a block shadow, the faces printed in three flat bands, the way sign painters split a colour.'],
    ['star', 'index', 1280, [770, 0, 510, 280], 'The guiding star, its printed rays and the ember route arriving from the ridges.'],
    ['ridges', 'index', 1280, [140, 290, 560, 240], 'Ridges cut like paper, with lit facets and a sliver of the lighter ink showing along each edge, as if the print slipped slightly.'],
    ['camp', 'index', 1280, [130, 470, 440, 170], 'The tent, the campfire and the trail. The flames flicker in two hard frames, like a flip book, not a smooth video.'],
    ['walker', 'index', 1280, [0, 0, 0, 0], 'Each section is a band of land. Here a walker crosses the ridge above About.'],
    ['stamp', 'index', 1280, ['.plate', 14], 'The game picture as a postage stamp, with punched edges. Every future game gets its own stamp.'],
    ['crest', 'refunds', 1280, ['.hero.slim img', 10], 'A small park crest for the legal pages: the star, the ridges, the trail and the fire.'],
    ['foot', 'index', 1280, ['footer', 0], 'The last fire. The trail ends here, under the pines, with the page links beside it.'],
    ['legal', 'refunds', 1280, [90, 0, 900, 470], 'The legal pages read like a trailhead notice board: a park crest, headings down the left, the words on the right.'],
  ],
  'star-atlas': [
    ['dial', 'index', 1280, [348, 44, 584, 584], 'The dial at the heart of the cover. Lettering round the ring, a tilted globe of the night sky, an engraved horizon and the guiding star.'],
    ['route', 'index', 1280, [476, 190, 340, 260], 'The idea in one picture. One lit star on the route is Emberstead. The empty rings are the games to come, and each one lights up when it ships.'],
    ['sun', 'index', 1280, [920, 80, 280, 264], 'A sun in splendour: straight rays and flame rays in turn, stamped in gold.'],
    ['moon', 'index', 1280, [130, 120, 260, 200], 'The crescent moon, shaded with engraver\'s lines.'],
    ['frame', 'index', 1280, [0, 0, 300, 180], 'The tooled border of the cover: three gold rules, a run of stars and a small sun in each corner, on a woven book-cloth texture.'],
    ['medal', 'index', 1280, ['.medal', 20], 'Each game gets a gold ring with a degree scale, holding its icon.'],
    ['armillary', 'index', 1280, ['.card:nth-of-type(2) .note', 18], 'Beside About: an armillary sphere, the old tool for working out where you are.'],
    ['lantern', 'index', 1280, ['.card:nth-of-type(3) .note', 18], 'Beside Say hello: a lit lantern, left on for visitors.'],
    ['legal', 'refunds', 1280, [240, 80, 800, 400], 'The legal pages are a single tooled plate, with moon phases as a divider and a gold drop letter.'],
  ],
};
(async () => {
  const b = await chromium.launch();
  for (const id of ['sea-chart', 'trailhead', 'star-atlas']) {
    const dir = path.join(out, id); fs.mkdirSync(dir, { recursive: true });
    for (const [w, tag] of [[1280, 'desktop'], [412, 'phone']]) for (const pg of ['index', 'refunds']) {
      const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 915 : 800 }, deviceScaleFactor: 3, reducedMotion: 'reduce' }); const p = await ctx.newPage();
      await p.goto(`file:///${ROOT}/${id}/${pg}.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
      await p.screenshot({ path: path.join(dir, `${pg === 'index' ? 'home' : 'legal'}-${tag}.jpg`), fullPage: true, type: 'jpeg', quality: 93 }); await ctx.close();
    }
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 6, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const meta = [];
    for (const [name, pg, , box, caption] of CLOSE[id]) {
      await p.goto(`file:///${ROOT}/${id}/${pg}.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(350);
      let clip; if (typeof box[0] === 'string') { const r = await p.evaluate(s => { const q = document.querySelector(s).getBoundingClientRect(); return [q.x + scrollX, q.y + scrollY, q.width, q.height]; }, box[0]), m = box[1]; clip = { x: Math.max(0, r[0] - m), y: Math.max(0, r[1] - m), width: Math.min(1280, r[2] + m * 2), height: r[3] + m * 2 }; }
      else if (name === 'walker') { const r = await p.evaluate(() => { const q = document.querySelector('section.card:nth-of-type(2)').getBoundingClientRect(); return q.y + scrollY; }); clip = { x: 400, y: r - 190, width: 620, height: 250 }; }
      else clip = { x: box[0], y: box[1], width: box[2], height: box[3] };
      await p.screenshot({ path: path.join(dir, `close-${name}.jpg`), type: 'jpeg', quality: 92, fullPage: true, clip }); meta.push({ name, caption, w: clip.width, h: clip.height });
    }
    fs.writeFileSync(path.join(dir, 'close.json'), JSON.stringify(meta, null, 1)); await ctx.close(); console.log('shot', id);
  }
  await b.close();
})();
