// The Trailhead v2: the studio poster split into layers that move at different speeds, plus the small pieces the trail needs.
const L = require('./lib');
const A = require('./art-poster');
const { rng, f1, polar, P, svg, star4, textPath, textWidth, smooth } = L;
const { NIGHT, TEAL, PINE, EMBER, SUN, CREAM, RUST } = A;

const mix = (a, b, t) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const x = h(a), y = h(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const burstPath = (W, sx, sy) => { let d = ''; for (let i = 0; i < 36; i += 2) { const p1 = polar(sx, sy, W * 2, i * 10), p2 = polar(sx, sy, W * 2, i * 10 + 10); d += `M${sx} ${sy}L${P(p1)}L${P(p2)}Z`; } return d; };

/* A poster's sky, printed twice: once at sunset and once after dark. The page fades from one to the other as you scroll. */
function skies(W, H, bands, o = {}) {
  const [sx, sy] = o.star || [W * .8, H * .15];
  const paint = (cols, burstOp, starN, seed, starH) => {
    const B = A.bleed(), bx = B ? ` x='${-B}'` : ''; // on wide screens the sky reaches past both sides with the poster
    let s = `<rect${bx} width='${W + 2 * B}' height='${H}' fill='${cols[0][1]}'/>`;
    cols.forEach(([y, c]) => { s += `<rect${bx} y='${y}' width='${W + 2 * B}' height='${H - y}' fill='${c}'/>`; });
    if (burstOp) s += `<path d='${burstPath(W, sx, sy)}' fill='${CREAM}' opacity='${burstOp}'/>`;
    s += A.stars(W, starH, starN, seed);
    return A.bsvg(W, H, s);
  };
  const night = bands.map(([y, c], i) => [y, mix(c, o.nightInk || '#0c1828', .55 + i * .045)]);
  const b = o.burst ?? 1;
  return { dusk: paint(bands, .05 * b, o.starN || 200, 5, o.starH || H * .55), night: paint(night, .035 * b, (o.starN || 200) * 1.8, 6, o.nightStarH || H * .85) };
}

/* The trail, dash by dash. Each dash is drawn into the layer of the ground it lies on, so when the ridges drift apart on scroll,
   the far end of the trail slides down behind the nearer ridges with them instead of hanging in the sky (Ryan, 2026-11-07). */
function trailDashes(pts, o = {}) {
  const line = A.trailPts(pts), out = [], w0 = o.w0 || 8, w1 = o.w1 || 2.4, n = line.length;
  for (let i = 0; i < n - 1;) { const t = i / n, w = w0 + (w1 - w0) * t, step = Math.max(2, Math.round((1 - t) * (o.step0 || 10) + t * 4)); out.push({ a: line[i], b: line[Math.min(n - 1, i + Math.round(step * .6))], w }); i += step; }
  return { line, dashes: out };
}
const dashSvg = list => list.map(d => `<path d='M${P(d.a)}L${P(d.b)}' stroke='${CREAM}' stroke-width='${f1(d.w)}' stroke-linecap='round'/>`).join('');

/* The studio poster in five layers. Nearer layers move with the page; farther ones lag behind, so the ridges slide past each other. */
function studioLayers(c) {
  const { W, H } = c; const out = {};
  // the sky stays put; the star's rays are printed in the star's own layer instead, so they rise with it on scroll (Ryan, 2026-11-07)
  const sk = skies(W, H, c.bands, { star: c.star, starN: c.starCount, starH: c.skyH, burst: 0 });
  out.sky = sk.dusk; out.night = sk.night;
  // title and guiding star: the farthest layer after the sky
  let t = `<path d='${burstPath(W, c.star[0], c.star[1])}' fill='${CREAM}' opacity='.05'/>` + A.guide(...c.star);
  c.title.forEach(x => { t += A.lettering(x.str, x.size, x.x, x.y, x); });
  const gm = c.games; t += `<path d='${textPath(A.JOST(), 'GAMES', gm.size, gm.x, gm.y, { anchor: 'middle', tracking: gm.size * .52 })}' fill='${SUN}'/>`;
  const gw = textWidth(A.JOST(), 'GAMES', gm.size, gm.size * .52) / 2 + gm.size * .9;
  for (const sg of [-1, 1]) t += `<path d='${star4(gm.x + sg * gw, gm.y - gm.size * .36, gm.size * .46, gm.size * .1)}' fill='${SUN}'/><rect x='${f1(sg > 0 ? gm.x + gw + gm.size * .7 : gm.x - gw - gm.size * .7 - gm.rule)}' y='${f1(gm.y - gm.size * .4)}' width='${gm.rule}' height='${f1(gm.size * .09)}' fill='${SUN}'/>`;
  out.title = A.bsvg(W, H, t);
  // the ember route rises from behind the far ridge toward the star, so it travels with that ridge
  const sky = A.trailPts(c.skyRoute);
  let route = `<path d='${smooth(sky.filter((_, i) => i % 4 === 0))}' fill='none' stroke='${EMBER}' stroke-width='${c.routeW}' stroke-linecap='round'/>`;
  const e = sky[sky.length - 1], q = sky[sky.length - 5], ang = Math.atan2(e[1] - q[1], e[0] - q[0]) * 180 / Math.PI;
  route += `<path d='M${P(polar(e[0], e[1], c.routeW * 3.2, ang))}L${P(polar(e[0], e[1], c.routeW * 3, ang + 130))}L${P(polar(e[0], e[1], c.routeW * 3, ang - 130))}Z' fill='${EMBER}'/>`;
  // which ground each dash of the trail lies on: the nearest surface whose outline is above it
  const lines = {}; ['far', 'mid', 'near'].forEach((k, i) => { const g = c.ridges[i]; lines[k] = A.ridge(W, g.base, g.amp, g.seed, g); });
  const g0 = c.ground; lines.fore = A.ridge(W, g0.base, g0.amp, g0.seed, { peaks: g0.peaks, rounds: 2, rough: .16 });
  const surface = ([x, y]) => { for (const k of ['fore', 'near', 'mid']) if (y >= A.yAt(lines[k], x) - 1) return k; return 'far'; };
  const { line, dashes } = trailDashes(c.trail, c.trailO);
  // the walker stands on the trail, feet on the path, with the path clear of his body
  const sW = c.walker[2], foot = line.find(pt => pt[0] >= c.walkerX) || line[Math.floor(line.length * .2)];
  const inBody = ([x, y]) => x > foot[0] - sW * .72 && x < foot[0] + sW * .62 && y > foot[1] - sW * 1.98 && y < foot[1] - sW * .08;
  const kept = dashes.filter(d => !inBody(d.a) && !inBody(d.b) && !inBody([(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]));
  const byLayer = { far: [], mid: [], near: [], fore: [] };
  kept.forEach(d => byLayer[surface([(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2])].push(d));
  // three ridges, each carrying its part of the trail
  ['far', 'mid', 'near'].forEach((k, i) => {
    const g = c.ridges[i], ln = lines[k]; let s = '';
    if (g.rim) s += `<path d='${A.ridgePoly(ln, W, H)}' fill='${g.rim}' transform='translate(3.5 -3)'/>`;
    s += `<path d='${A.ridgePoly(ln, W, H)}' fill='${g.color}'/>`;
    if (g.lit) s += A.facets(ln, g.lit, g.depth || 34, g.seed + 1, g);
    if (g.trees) s += A.forest(W, g.base + (g.treeDy ?? 10), g.trees, g.tMin, g.tMax, g.tColor || g.color, g.seed + 2, g);
    s += dashSvg(byLayer[k]);
    if (k === 'far') s += route; // starts where the trail tops out, between the two peaks
    out[k] = A.bsvg(W, H, s);
  });
  // the ground you stand on: the start of the trail by the fire, the tent, the walker and the big pines
  let f = `<path d='${A.ridgePoly(lines.fore, W, H)}' fill='${NIGHT}'/>` + dashSvg(byLayer.fore) + A.forest(W, c.frontY, c.frontN, c.frontMin, c.frontMax, NIGHT, 21, { gap: c.frontGap, jitter: 34, lit: '#24425e' });
  f += A.tent(...c.tent) + A.fireBase(...c.fire) + A.walker(foot[0], foot[1] + 1, sW, CREAM);
  out.fore = A.bsvg(W, H, f);
  out.trailCount = Object.fromEntries(Object.entries(byLayer).map(([k, v]) => [k, v.length]));
  return out;
}

/* The hiker who walks the trail down the page: two frames, side by side, so the legs can swap as you scroll. */
function hiker() {
  const fig = (ox, stride) => { const x = ox + 20, y = 56, s = 30; const legA = stride ? `M${f1(x - s * .02)} ${f1(y - s * .62)}L${f1(x - s * .36)} ${f1(y)}L${f1(x - s * .18)} ${f1(y)}L${f1(x + s * .02)} ${f1(y - s * .42)}L${f1(x + s * .24)} ${f1(y)}L${f1(x + s * .42)} ${f1(y)}L${f1(x + s * .18)} ${f1(y - s * .64)}Z` : `M${f1(x - s * .12)} ${f1(y - s * .66)}L${f1(x - s * .14)} ${f1(y)}L${f1(x + s * .04)} ${f1(y)}L${f1(x + s * .02)} ${f1(y - s * .42)}L${f1(x + s * .08)} ${f1(y)}L${f1(x + s * .26)} ${f1(y)}L${f1(x + s * .2)} ${f1(y - s * .66)}Z`;
    return `<g fill='${CREAM}'><circle cx='${f1(x)}' cy='${f1(y - s * 1.72)}' r='${f1(s * .17)}'/><path d='M${f1(x - s * .22)} ${f1(y - s * 1.52)}L${f1(x + s * .18)} ${f1(y - s * 1.54)}L${f1(x + s * .2)} ${f1(y - s * .6)}L${f1(x - s * .16)} ${f1(y - s * .6)}Z'/><path d='${legA}'/><path d='M${f1(x - s * .22)} ${f1(y - s * 1.5)}L${f1(x - s * .62)} ${f1(y - s * 1.38)}L${f1(x - s * .64)} ${f1(y - s * .9)}L${f1(x - s * .22)} ${f1(y - s * .84)}Z'/><path d='M${f1(x - s * .52)} ${f1(y - s * 1.48)}h${f1(s * .2)}v${f1(-s * .12)}h${f1(-s * .2)}Z' fill='${EMBER}'/></g><path d='M${f1(x + s * (stride ? .56 : .44))} ${f1(y)}L${f1(x + s * .34)} ${f1(y - s * 1.76)}' stroke='${CREAM}' stroke-width='2.4' stroke-linecap='round'/>`; };
  return svg(80, 60, fig(0, false) + fig(40, true));
}
/* A trail marker: a diamond blaze nailed to a post, in each game's own accent ink. */
function marker(fill, ink) { return svg(44, 64, `<rect x='20' y='26' width='4.5' height='38' fill='${CREAM}'/><path d='M22 2L42 22L22 42L2 22Z' fill='${fill}'/><path d='M22 2L42 22L22 42L2 22Z' fill='none' stroke='${CREAM}' stroke-width='2.5'/><path d='${star4(22, 22, 10, 2.6)}' fill='${ink}'/>`); }
/* The empty stop at the end of the trail: a blank sign waiting for the next game. */
function nextSign() { return svg(140, 120, `<rect x='66' y='40' width='8' height='80' fill='${CREAM}' opacity='.9'/><path d='M14 14H112L132 34L112 54H14Z' fill='none' stroke='${CREAM}' stroke-width='3.5' stroke-dasharray='9 7' stroke-linejoin='round'/><circle cx='70' cy='34' r='3.5' fill='${CREAM}'/>`); }
/* The postmark that lands on a game's picture when it scrolls into view: wavy cancel lines and a ringed star. */
function postmark(ink = NIGHT) {
  let waves = ''; for (let i = 0; i < 5; i++) { let d = `M0 ${f1(30 + i * 13)}`; for (let x = 0; x < 150; x += 20) d += `q5 -7 10 0q5 7 10 0`; waves += `<path d='${d}' fill='none' stroke='${ink}' stroke-width='3'/>`; }
  const r = rng(12); let wear = ''; for (let i = 0; i < 70; i++) wear += `<circle cx='${f1(r() * 260)}' cy='${f1(r() * 110)}' r='${f1(.8 + r() * 2.2)}' fill='#fff'/>`;
  const ring = `<circle cx='206' cy='56' r='44' fill='none' stroke='${ink}' stroke-width='4'/><circle cx='206' cy='56' r='35' fill='none' stroke='${ink}' stroke-width='2'/><path d='${star4(206, 56, 22, 5)}' fill='${ink}'/>` + [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const [x, y] = polar(206, 56, 39.5, i * 45 + 22.5); return `<circle cx='${f1(x)}' cy='${f1(y)}' r='2' fill='${ink}'/>`; }).join('');
  return svg(260, 112, `<mask id='w'><rect width='260' height='112' fill='#fff'/><g fill='#000'>${wear.replace(/#fff/g, '#000')}</g></mask><g mask='url(#w)' opacity='.82'>${waves}${ring}</g>`);
}
function sparkStar() { return svg(20, 20, `<path d='${star4(10, 10, 9.6, 2.2)}' fill='${SUN}'/>`); }
/* Which poster a screen gets: landscape and square screens of any size get the wide one. Pictures and stylesheet both use this test. */
const WIDE = '(min-width: 900px), (min-aspect-ratio: 1/1)';
module.exports = { studioLayers, skies, mix, hiker, marker, nextSign, postmark, sparkStar, WIDE };
