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

## When a concept is chosen

- Build it into the site root. Don't merge this folder into `main`: GitHub Pages would publish all three concepts and the build scripts.
- Make a new share image. `og:image` still points at the old `assets/header.jpg`.
- Update the favicon and the app icon if the chosen look needs it.
- The Sea Chart changes the header picture's description for screen readers, because the old text says "a starry night sky". The other two keep it word for word.
- The arrow character in the legal pages isn't in the Latin font subsets, so it shows in a system font.
- All fonts are under the SIL Open Font License. Keep each `LICENSE-*.txt` beside its font. The npm package for IM Fell has only a stub first line, so `concept-chart.js` supplies the copyright notice from the font itself.
