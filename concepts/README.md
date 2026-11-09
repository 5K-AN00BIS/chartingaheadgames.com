# Website concepts

Three design concepts for chartingaheadgames.com, for Ryan to choose from. They live on the local branch `design-concepts`, which is never pushed. The live site in the folder above is unchanged.

| Folder | Concept | The idea |
|---|---|---|
| `sea-chart/` | A. The Sea Chart | The site is one engraved sea chart. A route leaves a campfire and runs down the page past every section. |
| `trailhead/` | B. The Trailhead | A screen-printed park poster you walk down. Each section is another ridge. |
| `star-atlas/` | C. The Star Atlas | A cloth-bound night atlas stamped in gold. Each game is a star on the route. |

To see one, open its `index.html` in a browser. Each folder is a complete working copy of all five pages, with its own stylesheet, art and fonts.

## How they are made

`_build/` draws everything from code. The HTML is not edited by hand: `build.js` reads the live pages from the folder above and swaps only the stylesheet, the header art and a few decorative hooks, so the wording always matches the live site.

| File | What it does |
|---|---|
| `lib.js` | Shared drawing helpers, including turning letters into outlines |
| `art-*.js` | The drawings for each concept |
| `concept-*.js` | Each concept's stylesheet, page changes and textures |
| `raster.js` | Paints paper, cloth and ink textures into small image tiles |
| `build.js` | Builds a concept: `node build.js [folder]` |
| `check.js` | Checks every concept against the rules: `node check.js [folder]` |
| `shots.js`, `sheets.js` | Take the 3x photographs and lay out the review sheets |

The scripts need four settings: `VENDOR` (a local folder holding `opentype.js`, `axe-core` and the `@fontsource` packages), `PLAYWRIGHT` (path to Playwright), `BRAND` (the brand art folder) and `SHEET_FONT` (the font for the review sheets). Nothing is installed globally.

`check.js` runs axe at 412 and 1280 wide on all five pages, measures text contrast from real pixels (axe can't see through textures), and checks for sideways scrolling from 320 to 1920 wide, outside requests, cookies, wording, links, tap targets, the skip link and reduced motion.

## The Trailhead v2 (Ryan's pick, 2026-11-07)

Ryan picked B. `trailhead-v2/` is the working draft on the local branch `trailhead-v2`. It's interactive and built for several games. It is a complete site: `index.html`, one folder per game (`emberstead/`), the four legal pages, `style.css` and `site.js`.

- **Without the script** every page reads, scrolls and links fully. `site.js` is a layer on top: the poster's ridges drift and the sky darkens as you scroll (browsers with CSS scroll timelines do this in CSS), the trail draws on with a walking hiker, a postmark lands on each game's card, and tapping a fire throws sparks. It stores nothing and loads nothing. With reduced motion on, nothing moves on scroll and a tapped fire only glows.
- **Page changes** use cross-document View Transitions (`@view-transition`), so a game's picture grows into its page in Chrome-based browsers. Other browsers do an ordinary page load.
- **Adding a game:** add an entry to `_build/games.js` (its words, colours and screenshots) and an art module in `_build/games/<slug>-art.js` exporting `layers`, `wide`, `tall`, `card` and `edges`, then rebuild. The trail stop, card, marker, page, share picture and sitemap entry all come from those, and `check2.js` checks the new page without being told about it.
- **Wording:** the home page takes its headline, About, Say hello and footer from the live `index.html`, and the Emberstead page takes the live Emberstead card word for word. The legal pages are the live files plus the script tag, crest and footer camp. Every sentence in `games.js` is shown on the site, so Ryan checks it before it goes live.
- **Leviathan Keeper** became a real game on the live site on 2026-11-07 (Ryan's call). Its art is in `_build/games/leviathan-keeper/` (a painted Old Marrow, cut out, with the painting's own waterfall restored) and `_build/games/leviathan-keeper-art.js`. `concepts/_private/` (git-ignored) still holds the original paintings and older drafts. The `SAMPLE=1 SAMPLE_GAME=<module>` option still exists for trying out a game privately; `trail2.js` won't build a sample anywhere git could commit it.
- **The studio standard (2026-11-08):** Ryan asked for the website basics to be the same on every Charting Ahead project (`STUDIO_STANDARDS.md` in the Emberstead repo, section 1). Every page the build makes has its own title and description, a canonical link, a share card with a 1200x630 picture (`og:*` and `twitter:card`; a game's picture is its own poster, drawn by `shareCards` in `trail2.js`), and the icon set: `favicon.ico` (16, 32 and 48) and the 180-pixel `apple-touch-icon.png`, both drawn from `assets/icon.svg`. `robots.txt` names `sitemap.xml`, which lists every page from `games.js` and the legal pages. `404.html` is the notice board with a signpost (`lostSign` in `art-trail2.js`); GitHub Pages shows it at any wrong address, so its links and files start from `/`, and `serve.js` and `preview.js` answer the same way. `check2.js` fails any page that misses one of these.
- **Going live:** the site root on `main` is the built `trailhead-v2/` folder plus `CNAME`, `.nojekyll`, `app-ads.txt`, the public README, `phone-check/` and `assets/share.jpg`. It was published on 2026-11-07 (commit d6dfdac), and the wide-screen pass went live the same night (9ddc0d4). Copy the rebuilt files into a working copy of `main`, run `check2.js` on it in all three browsers, then push. The build writes every page's share card itself, and the studio's picture comes from `_build/share-home.jpg`, so nothing is fixed by hand after copying. Copy the root files the build makes too: `404.html`, `robots.txt`, `sitemap.xml`, `favicon.ico` and `apple-touch-icon.png`.

| File | What it does |
|---|---|
| `trail2.js` | Builds the draft: `node trail2.js` (needs `VENDOR`, `PLAYWRIGHT`, `BRAND`, and `STORE` for the Play screenshots) |
| `art-trail2.js` | The layered studio poster, the night sky, the hiker, markers, the empty sign and the postmark |
| `site.js` | The script layer described above |
| `check2.js` | the studio standard on every page (above), the 404 page at a deep wrong address, axe at 412 and 1280, pixel contrast, no sideways scroll from 320 to 1920, no-JS reading and links, no storage, no outside requests, reduced motion, keyboard and tap targets, page weight, wording against the live site, and a list of new sentences |
| `perf2.js` | Scroll smoothness in Chromium with the CPU slowed 4x and 6x, on both the CSS path and the script path |
| `record2.js`, `shots2.js`, `sheets2.js` | Screen recordings, 3x stills and close-ups, and the review sheets |
| `serve.js` | A small local server, so `/emberstead/` works as it will on GitHub Pages |

**Preview on your own PC and phone:** double-click `Preview the new site.cmd` (or run `node _build/preview.js`). It serves `trailhead-v2/` at `http://localhost:8848/` and at this PC's address on the home Wi-Fi, which it prints. It isn't reachable from the internet. Close the window to stop it.

**Older iPhones (2026-11-07):** an older iPhone showed no poster, fires or movement, because its Safari lacks aspect-ratio, the newer media-query listener, motion paths, Web Animations and WebP. The site now has a plain fallback for each:
- sizes in `@supports not (aspect-ratio: 1 / 1)`
- `old-safari.js`, which adds a plain size before each `clamp()`, spells out `inset` and adds `-webkit-clip-path`
- `addListener`, left/top for the hiker, and CSS-transition sparks in `site.js`
- PNG and JPG copies of the WebP pictures, which newer browsers never download

The test is `_build/old-iphone.js`: it strips those features from WebKit at iPhone 8 size. It's a simulation, not a real old phone. The star's sun-ray burst is now printed in the title layer, so it rises with the star instead of staying in the fixed sky.

**Testing on someone's real phone:** `_build/phone-check.html` is a page any phone can open. It runs the site's real script and opens the home page and each game page out of sight. Then it shows one list to screenshot:
- the iOS version, browser and screen size
- whether Reduce Motion is on
- any script errors
- whether fire taps arrive and the sparks move
- whether that phone cuts off sparks that leave the fire
- whether each page's picture, fires and trail are ready, and whether anything lies over a picture's fire
- which newer features the phone has

It's written in old-style JavaScript so it still runs where the site's script can't. It stores and sends nothing, isn't linked from the site, and asks search engines not to list it. Its code is in `_build/phone-check.js`, its one script besides `site.js`, which `check2.js` allows on that page only. To publish it, copy the two files to `phone-check/index.html` and `phone-check/check.js` in the release, so it's at `chartingaheadgames.com/phone-check/`. `_build/phone-check-test.js <site> <out>` runs it in the old-iPhone simulation, with Reduce Motion, at small-iPhone size and in today's browsers. It also runs two made-up failures it must catch: a broken script, and a sheet lying over the home page's fire.

**Browsers:** `check2.js` runs in Chromium, Firefox and WebKit (`BROWSER=firefox` or `BROWSER=webkit`). The test copies of Firefox and WebKit live in Playwright's per-user cache. WebKit stands in for Safari, which can't run on Windows. In Safari, plain Tab only reaches buttons and form fields on every site, so in WebKit the checker focuses each link and button and confirms its outline shows. A game can set its own poster height (`wide.H`, `tall.H`), layer speeds (`speeds`) and a little extra CSS (`css`) in its entry.

## Every screen (2026-11-07)

Ryan saw the live site in Microsoft Edge on his 3440 x 1440 ultrawide: blurry pictures, a poster taller than the window, huge empty ridges, a fizz of tiny dots, and nothing moving. His rule since: the site must work and look sharp on every screen without being asked. What changed:

- **Nothing moving** was Windows, not Edge: "Animation effects" was off, so Edge and Chrome tell sites the person wants reduced motion, and the site honours that. Ryan turned it back on and chose to keep the site's reduced-motion behaviour and not to ask visitors to change the setting.
- **The poster fits the window.** On wide screens the poster is as tall as its picture at full width but never taller than the window, so the whole scene, fire included, is on screen. Landscape and square screens of any size get the wide poster (`WIDE` in `art-trail2.js`), so a phone on its side isn't shown the tall poster at double height.
- **Scenery past the edges instead of stretching.** Every wide poster layer and band edge now carries extra land past its left and right sides (`BLEED` in `art-poster.js`: 1200 units each side for posters, 1600 for edges). The middle is drawn from the same seeds as before and comes out pixel for pixel the same; the sides have their own seeds. Each picture is drawn at the poster's height from the middle out, so wider screens just see more ridges, clouds and trees. Ridges, the footer and the policy band stop growing at a set height, and screens 2200 wide and up get a wider column and bigger type.
- **Grain.** The paper grain is tuned for phones. On screens under 2 and under 1.5 device pixels per CSS pixel (most monitors), the stylesheet swaps in fainter copies (`grain-*-mid.png`, `grain-*-lo.png`), so phones look exactly as before. On the Keeper page the painting and everything in front of it sit above the grain.
- **Full-quality pictures.** Old Marrow's painting was enlarged 4x with Topaz Image Upscale (High Fidelity V3) in Ryan's image workspace, and the cut-out was rebuilt from it. `games/leviathan-keeper-raster.js` makes the poster turtle at 1x, 2x and 3x and the card at 1x and 2x, and each screen downloads only the size it needs. The Emberstead store screenshots now also come at their full 1080 width, and the Emberstead page picture has a Topaz 2x copy (`games/emberstead/feature-2x.jpg`).
- **Testing:** `screens.js <site> <out>` opens the site in Edge on twelve screens, from a small phone to a 5120-wide ultrawide, at 1x to 3x density. It saves screenshots and reports sideways scroll, failed loads and script errors. Run it alongside `check2.js` in all three engines and `old-iphone.js`.

## When a concept is chosen

- Build it into the site root. Don't merge this folder into `main`: GitHub Pages would publish all three concepts and the build scripts.
- Make a new share image. `og:image` still points at the old `assets/header.jpg`.
- Update the favicon and the app icon if the chosen look needs it.
- The Sea Chart changes the header picture's description for screen readers, because the old text says "a starry night sky". The other two keep it word for word.
- The arrow character in the legal pages isn't in the Latin font subsets, so it shows in a system font.
- All fonts are under the SIL Open Font License. Keep each `LICENSE-*.txt` beside its font. The npm package for IM Fell has only a stub first line, so `concept-chart.js` supplies the copyright notice from the font itself.
