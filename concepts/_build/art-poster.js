// Concept B, The Trailhead: a screen-printed park poster. Six flat inks, cut-paper shapes, nothing soft.
const L = require('./lib');
const { rng, f1, polar, P, font, textPath, textWidth, smooth, frac, poly, densify, svg, star4 } = L;

// The six inks. Everything on the page is one of these, or two of them printed over each other.
const NIGHT = '#101f33', DUSK = '#1b3a52', TEAL = '#1a4f53', PINE = '#12383a', EMBER = '#d9542b', SUN = '#f3b53f', CREAM = '#f6ead0', RUST = '#96311a';
const GOTHIC = () => font('league-gothic', 'latin-400-normal'), JOST = () => font('jost', 'latin-600-normal');

/* Wide screens (Ryan, 2026-11-07): a poster layer or band edge can carry extra scenery past its left and right sides, the "bleed".
   The middle is drawn exactly as before, from the same seeds, so the approved picture doesn't change; the sides get seeds of their own
   and join it without a seam. A wider screen then shows more of the land instead of a stretched picture. */
let BLEED = 0;
const setBleed = b => { BLEED = b; }, bleed = () => BLEED;
const sideSeed = (seed, k) => seed * 31 + k;
// an SVG whose picture reaches BLEED units past each side of its W x H frame
const bsvg = (w, h, body, extra = '') => BLEED ? `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${-BLEED} 0 ${w + 2 * BLEED} ${h}' width='${w + 2 * BLEED}' height='${h}' ${extra}>${body}</svg>` : svg(w, h, body, extra);

/* Ridgelines are cut, not drawn: a jagged line, then flat facets of a lighter ink on the slopes that face the fire. */
function ridge(W, base, amp, seed, o = {}) {
  const r = rng(seed); const n = o.peaks || 7; const ctrl = [];
  for (let i = 0; i <= n; i++) { const x = -40 + (W + 80) * i / n + (r() - .5) * W / n * .5, up = i % 2 === 0; ctrl.push([x, base - (up ? amp * (.55 + r() * .6) : amp * (r() * .22))]); }
  const line = frac(ctrl, o.rounds ?? 3, o.rough ?? .22, r);
  return BLEED ? extendRidge(line, W, base, amp, seed, o) : line;
}
// the same rise-and-fall rhythm carried on outward from both ends of a ridge; c0 and c1 mark where the original line sits in the result
function extendRidge(line, W, base, amp, seed, o) {
  const n = o.peaks || 7, sp = (W + 80) / n;
  const side = dir => {
    const r = rng(sideSeed(seed, dir < 0 ? 7001 : 7002)), end = dir < 0 ? line[0] : line[line.length - 1], ctrl = [end];
    for (let i = 1; ; i++) {
      const idx = dir < 0 ? -i : n + i, up = ((idx % 2) + 2) % 2 === 0, x = end[0] + dir * sp * i + (r() - .5) * sp * .5;
      ctrl.push([x, base - (up ? amp * (.55 + r() * .6) : amp * (r() * .22))]);
      if (dir < 0 ? x < -BLEED - 80 : x > W + BLEED + 80) break;
    }
    return frac(dir < 0 ? ctrl.reverse() : ctrl, o.rounds ?? 3, o.rough ?? .22, r);
  };
  const left = side(-1), right = side(1), out = left.slice(0, -1).concat(line, right.slice(1));
  out.c0 = left.length - 1; out.c1 = out.c0 + line.length;
  return out;
}
function ridgePoly(line, W, H) {
  if (line.c0 === undefined) return poly(line.concat([[W + 60, H + 40], [-60, H + 40]]));
  return poly(line.concat([[line[line.length - 1][0] + 20, H + 40], [line[0][0] - 20, H + 40]]));
}
function facets(line, color, depth, seed, o = {}) { // lit planes: small triangles hanging off each rising slope
  if (line.c0 !== undefined) return facets(line.slice(0, line.c0 + 1), color, depth, sideSeed(seed, 7101), o) + facets(line.slice(line.c0, line.c1), color, depth, seed, o) + facets(line.slice(line.c1 - 1), color, depth, sideSeed(seed, 7102), o);
  const r = rng(seed); let d = '';
  for (let i = 1; i < line.length - 1; i++) {
    const a = line[i - 1], b = line[i]; if (b[1] >= a[1] || r() < (o.skip ?? .35)) continue; // only slopes that climb to the right
    const h = depth * (.5 + r() * .8), dx = (b[0] - a[0]) * (.3 + r() * .5);
    d += `M${P(a)}L${P(b)}L${f1(b[0] - dx)} ${f1(b[1] + h)}L${f1(a[0] + dx * .2)} ${f1(a[1] + h * .35)}Z`;
  }
  return `<path d='${d}' fill='${color}' opacity='${o.op ?? 1}'/>`;
}
function pineTree(x, y, h, color, seed, o = {}) { // a cut-out pine with notched tiers
  const r = rng(seed), w = h * (.26 + r() * .07), tiers = Math.max(3, Math.round(h / 22)), left = [];
  for (let i = 0; i < tiers; i++) { const t = (i + 1) / tiers, wy = y - h * .1 - (h * .9) * (1 - t), wide = w * (.2 + .8 * t) * (1 + (r() - .5) * .14); left.push([x - wide, wy]); if (i < tiers - 1) left.push([x - wide * .46, wy - h / tiers * .16]); }
  const right = left.slice().reverse().map(([px, py]) => [2 * x - px, py - (r() - .5) * 2]);
  let s = `<path d='${poly([[x, y - h], ...left, ...right])}' fill='${color}'/><rect x='${f1(x - h * .02)}' y='${f1(y - h * .12)}' width='${f1(h * .04)}' height='${f1(h * .13)}' fill='${color}'/>`;
  if (o.lit) { let d = ''; for (let i = 0; i < left.length; i += 2) { const a = left[i], b = left[i + 1] || [x, a[1] - 4]; d += `M${P(a)}L${P([x - (x - a[0]) * .14, a[1] - h / tiers * .62])}L${P([x - (x - a[0]) * .34, a[1]])}Z`; } s += `<path d='${d}' fill='${o.lit}'/>`; }
  return s;
}
function forest(W, y, n, hMin, hMax, color, seed, o = {}) {
  const r = rng(seed); let s = ''; const items = []; for (let i = 0; i < n; i++) items.push([(i + r() * .9) / n * (W + 60) - 30, y + r() * (o.jitter ?? 18), hMin + r() * (hMax - hMin)]);
  items.sort((a, b) => a[1] - b[1]).forEach(([x, yy, h], i) => { if ((o.gap || []).some(g => x > g[0] && x < g[1])) return; s += pineTree(x, yy, h, color, seed + i * 3 + 1, o); });
  if (BLEED) { // the same woods, just as thick, on past each side
    const m = Math.round(n * BLEED / (W + 60));
    for (const [x0, k] of [[-BLEED - 30, 7201], [W + 30, 7202]]) {
      const rr = rng(sideSeed(seed, k)), it = []; for (let i = 0; i < m; i++) it.push([x0 + (i + rr() * .9) / m * BLEED, y + rr() * (o.jitter ?? 18), hMin + rr() * (hMax - hMin)]);
      it.sort((a, b) => a[1] - b[1]).forEach(([x, yy, h], i) => { s += pineTree(x, yy, h, color, sideSeed(seed, k) + i * 3 + 1, o); });
    }
  }
  return s;
}
function fire(x, y, s, o = {}) { // a poster fire: three flat colours, big clean tongues
  const glow = o.glow === false ? '' : [[s * 7.4, EMBER, .1], [s * 5, EMBER, .16], [s * 3.1, SUN, .16]].map(([r, c, a]) => `<ellipse cx='${x}' cy='${f1(y - s * .3)}' rx='${f1(r)}' ry='${f1(r * .62)}' fill='${c}' opacity='${a}'/>`).join('');
  const T = (dx, h, w, c, lean = 0) => `<path d='M${f1(x + dx - w)} ${f1(y)}C${f1(x + dx - w * 1.1)} ${f1(y - h * .45)} ${f1(x + dx + lean - w * .1)} ${f1(y - h * .6)} ${f1(x + dx + lean)} ${f1(y - h)}C${f1(x + dx + lean + w * .24)} ${f1(y - h * .6)} ${f1(x + dx + w * 1.14)} ${f1(y - h * .42)} ${f1(x + dx + w)} ${f1(y)}Z' fill='${c}'/>`;
  const logs = `<path d='M${f1(x - s * 1.1)} ${f1(y + s * .1)}L${f1(x + s * 1.02)} ${f1(y - s * .22)}L${f1(x + s * 1.12)} ${f1(y - s * .02)}L${f1(x - s * 1)} ${f1(y + s * .32)}Z' fill='${NIGHT}'/><path d='M${f1(x + s * 1.1)} ${f1(y + s * .1)}L${f1(x - s * 1.02)} ${f1(y - s * .22)}L${f1(x - s * 1.12)} ${f1(y - s * .02)}L${f1(x + s * 1)} ${f1(y + s * .32)}Z' fill='${PINE}'/>`;
  return glow + T(-s * .44, s * 1.3, s * .46, EMBER, -s * .2) + T(s * .44, s * 1.1, s * .42, EMBER, s * .16) + T(0, s * 2.05, s * .6, EMBER, s * .06) + T(-s * .04, s * 1.42, s * .4, SUN, -s * .02) + T(0, s * .78, s * .22, CREAM) + logs;
}
function fireBase(x, y, s) { const g = [[s * 6.4, EMBER, .1], [s * 4.4, EMBER, .16], [s * 2.8, SUN, .16]].map(([r, c, a]) => `<ellipse cx='${x}' cy='${f1(y - s * .3)}' rx='${f1(r)}' ry='${f1(r * .5)}' fill='${c}' opacity='${a}'/>`).join(''); return g + `<path d='M${f1(x - s * 1.1)} ${f1(y + s * .1)}L${f1(x + s * 1.02)} ${f1(y - s * .22)}L${f1(x + s * 1.12)} ${f1(y - s * .02)}L${f1(x - s * 1)} ${f1(y + s * .32)}Z' fill='${RUST}'/><path d='M${f1(x + s * 1.1)} ${f1(y + s * .1)}L${f1(x - s * 1.02)} ${f1(y - s * .22)}L${f1(x - s * 1.12)} ${f1(y - s * .02)}L${f1(x + s * 1)} ${f1(y + s * .32)}Z' fill='#7a2a14'/>`; }
function tent(x, y, s) { return `<path d='M${f1(x - s)} ${f1(y)}L${f1(x - s * .08)} ${f1(y - s * 1.06)}L${f1(x + s * .1)} ${f1(y - s * 1.06)}L${f1(x + s * 1.2)} ${f1(y)}Z' fill='${SUN}'/><path d='M${f1(x + s * .02)} ${f1(y - s * 1.06)}L${f1(x + s * 1.2)} ${f1(y)}L${f1(x + s * .34)} ${f1(y)}Z' fill='${EMBER}'/><path d='M${f1(x - s * .26)} ${f1(y)}L${f1(x + s * .02)} ${f1(y - s * .7)}L${f1(x + s * .3)} ${f1(y)}Z' fill='${NIGHT}'/>`; }
function walker(x, y, s, c = NIGHT) { // a small figure with a pack and a staff
  return `<g fill='${c}'><circle cx='${f1(x)}' cy='${f1(y - s * 1.72)}' r='${f1(s * .16)}'/><path d='M${f1(x - s * .2)} ${f1(y - s * 1.5)}L${f1(x + s * .16)} ${f1(y - s * 1.52)}L${f1(x + s * .2)} ${f1(y - s * .82)}L${f1(x + s * .34)} ${f1(y)}L${f1(x + s * .14)} ${f1(y)}L${f1(x)} ${f1(y - s * .62)}L${f1(x - s * .16)} ${f1(y)}L${f1(x - s * .36)} ${f1(y)}L${f1(x - s * .18)} ${f1(y - s * .82)}Z'/><path d='M${f1(x - s * .2)} ${f1(y - s * 1.48)}L${f1(x - s * .56)} ${f1(y - s * 1.38)}L${f1(x - s * .6)} ${f1(y - s * .92)}L${f1(x - s * .2)} ${f1(y - s * .86)}Z'/></g><path d='M${f1(x + s * .46)} ${f1(y)}L${f1(x + s * .34)} ${f1(y - s * 1.74)}' stroke='${c}' stroke-width='${f1(s * .07)}'/>`;
}
function guide(x, y, R) { // the guiding star with its printed rays
  let rays = ''; for (let i = 0; i < 16; i++) { const a = i * 22.5, big = i % 4 === 0, r0 = R * (big ? 1.3 : 1.02), r1 = R * (big ? 2.2 : i % 2 ? 1.34 : 1.62), w = big ? 1.8 : 1.4; const p1 = polar(x, y, r0, a - w), p2 = polar(x, y, r1, a), p3 = polar(x, y, r0, a + w); rays += `M${P(p1)}L${P(p2)}L${P(p3)}Z`; }
  return `<path d='${rays}' fill='${SUN}'/><path d='${star4(x, y, R * 1.12, R * .2)}' fill='${CREAM}'/><path d='${star4(x, y, R * .6, R * .12, 45)}' fill='${SUN}'/>`;
}
function stars(W, H, n, seed, avoid = () => false) {
  let a = '', b = '';
  const sow = (r, count, x0, w) => { for (let i = 0; i < count; i++) { const x = x0 + r() * w, y = r() * H; if (avoid(x, y)) continue; const big = r() < .16; if (big) b += star4(x, y, 3.4 + r() * 3, .9); else a += `M${f1(x)} ${f1(y)}h.01`; } };
  sow(rng(seed), n, 0, W);
  if (BLEED) for (const [x0, k] of [[-BLEED, 7401], [W, 7402]]) sow(rng(sideSeed(seed, k)), Math.round(n * BLEED / W), x0, BLEED);
  return `<path d='${a}' stroke='${CREAM}' stroke-width='2.2' stroke-linecap='round'/><path d='${b}' fill='${CREAM}'/>`;
}
/* The title is built, not typed: gothic capitals with a block shade, the face printed in three flat bands like a sign painter's split fill. */
let clipN = 0;
function lettering(str, size, x, y, o = {}) {
  const ft = GOTHIC(), d = textPath(ft, str, size, x, y, { anchor: o.anchor || 'middle', tracking: o.tracking ?? size * .012 });
  const depth = o.depth ?? size * .05, id = 'lt' + (++clipN), cap = size * .72; let s = '';
  for (let i = Math.round(depth); i > 0; i -= 1) s += `<path d='${d}' transform='translate(${f1(i * .72)} ${f1(i)})' fill='${o.shade || EMBER}'/>`;
  s += `<path d='${d}' transform='translate(${f1(depth * .72 + 2.4)} ${f1(depth + 3)})' fill='${NIGHT}' opacity='.0'/>`;
  return s + `<clipPath id='${id}'><path d='${d}'/></clipPath><g clip-path='url(#${id})'><rect x='0' y='${f1(y - size)}' width='2000' height='${f1(size * 1.2)}' fill='${CREAM}'/><path d='M0 ${f1(y - cap * .42)}H2000V${f1(y + 30)}H0Z' fill='#fbdc98'/><path d='M0 ${f1(y - cap * .2)}H2000V${f1(y + 30)}H0Z' fill='${SUN}'/></g>`;
}
const trailPts = (pts) => densify(pts, false, 18);
function trail(pts, o = {}) { // dashes that get smaller as they climb away from the viewer
  const line = trailPts(pts); let s = ''; const w0 = o.w0 || 8, w1 = o.w1 || 2.4, n = line.length;
  for (let i = 0; i < n - 1;) { const t = i / n, w = w0 + (w1 - w0) * t, step = Math.max(2, Math.round((1 - t) * (o.step0 || 10) + t * 4)); const a = line[i], b = line[Math.min(n - 1, i + Math.round(step * .6))]; s += `<path d='M${P(a)}L${P(b)}' stroke='${o.color || CREAM}' stroke-width='${f1(w)}' stroke-linecap='round'/>`; i += step; }
  return s;
}
function hero(c) {
  const { W, H } = c; let s = `<rect width='${W}' height='${H}' fill='${NIGHT}'/>`;
  // sky: a split-fountain roll of flat bands
  c.bands.forEach(([y, col]) => { s += `<rect y='${y}' width='${W}' height='${H - y}' fill='${col}'/>`; });
  // the sun-ray burst behind the star, printed one shade up from the sky
  let burst = ''; const [sx, sy, sr] = c.star; for (let i = 0; i < 36; i += 2) { const p1 = polar(sx, sy, W * 2, i * 10), p2 = polar(sx, sy, W * 2, i * 10 + 10); burst += `M${sx} ${sy}L${P(p1)}L${P(p2)}Z`; }
  s += `<path d='${burst}' fill='${CREAM}' opacity='.05'/>`;
  s += stars(W, c.skyH, c.starCount, 5);
  s += guide(sx, sy, sr);
  // ridges, far to near
  c.ridges.forEach((g, i) => { const line = ridge(W, g.base, g.amp, g.seed, g); if (g.rim) s += `<path d='${ridgePoly(line, W, H)}' fill='${g.rim}' transform='translate(3.5 -3)'/>`; s += `<path d='${ridgePoly(line, W, H)}' fill='${g.color}'/>`; if (g.lit) s += facets(line, g.lit, g.depth || 34, g.seed + 1, g); if (g.trees) s += forest(W, g.base + (g.treeDy ?? 10), g.trees, g.tMin, g.tMax, g.tColor || g.color, g.seed + 2, g); });
  // the ember route climbs out of the ridges and crosses the sky to the star
  const sky = trailPts(c.skyRoute); s += `<path d='${smooth(sky.filter((_, i) => i % 4 === 0))}' fill='none' stroke='${EMBER}' stroke-width='${c.routeW}' stroke-linecap='round'/>`;
  const e = sky[sky.length - 1], q = sky[sky.length - 5], ang = Math.atan2(e[1] - q[1], e[0] - q[0]) * 180 / Math.PI; s += `<path d='M${P(polar(e[0], e[1], c.routeW * 3.2, ang))}L${P(polar(e[0], e[1], c.routeW * 3, ang + 130))}L${P(polar(e[0], e[1], c.routeW * 3, ang - 130))}Z' fill='${EMBER}'/>`;
  // nearest ground, the walk up from the fire
  const g = c.ground; const gl = ridge(W, g.base, g.amp, g.seed, { peaks: g.peaks, rounds: 2, rough: .16 }); s += `<path d='${ridgePoly(gl, W, H)}' fill='${NIGHT}'/>`;
  s += trail(c.trail, c.trailO);
  s += forest(W, c.frontY, c.frontN, c.frontMin, c.frontMax, NIGHT, 21, { gap: c.frontGap, jitter: 34 });
  s += tent(...c.tent); s += fireBase(...c.fire); s += walker(...c.walker, CREAM);
  // title
  c.title.forEach(t => { s += lettering(t.str, t.size, t.x, t.y, t); });
  const gm = c.games; s += `<path d='${textPath(JOST(), 'GAMES', gm.size, gm.x, gm.y, { anchor: 'middle', tracking: gm.size * .52 })}' fill='${SUN}'/>`;
  const gw = textWidth(JOST(), 'GAMES', gm.size, gm.size * .52) / 2 + gm.size * .9;
  for (const sg of [-1, 1]) s += `<path d='${star4(gm.x + sg * gw, gm.y - gm.size * .36, gm.size * .46, gm.size * .1)}' fill='${SUN}'/><rect x='${f1(sg > 0 ? gm.x + gw + gm.size * .7 : gm.x - gw - gm.size * .7 - gm.rule)}' y='${f1(gm.y - gm.size * .4)}' width='${gm.rule}' height='${f1(gm.size * .09)}' fill='${SUN}'/>`;
  return svg(W, H, s);
}
const SKY = (a) => [[0, NIGHT], [a, '#14283f'], [a + 80, '#1b3a55'], [a + 136, '#34476a'], [a + 186, '#6e4a5e'], [a + 226, '#ab5040'], [a + 258, '#dd7a35'], [a + 286, SUN]];
const wide = {
  W: 1600, H: 800, skyH: 460, starCount: 240, star: [1344, 150, 62], routeW: 7,
  bands: SKY(186),
  ridges: [
    { base: 520, amp: 130, seed: 7, color: '#2c5a6e', rim: '#f0c168', lit: '#467e90', depth: 44, peaks: 9, rough: .24, skip: .3 },
    { base: 576, amp: 112, seed: 19, color: TEAL, rim: '#467e90', lit: '#2f7a7a', depth: 38, peaks: 8, skip: .34 },
    { base: 628, amp: 80, seed: 31, color: PINE, rim: '#2f7a7a', lit: '#1c4f4c', depth: 26, peaks: 7, rough: .2, trees: 58, tMin: 26, tMax: 52, tColor: PINE, jitter: 16, treeDy: -4 },
  ],
  skyRoute: [[506, 497], [522, 446], [586, 400], [760, 374], [930, 348], [1080, 290], [1196, 214], [1252, 178]],
  ground: { base: 716, amp: 40, seed: 44, peaks: 5 },
  trail: [[398, 736], [520, 726], [640, 708], [690, 684], [640, 660], [680, 636], [620, 606], [570, 580], [548, 546], [520, 520], [506, 499]],
  trailO: { w0: 7, w1: 2.4, step0: 8 },
  frontY: 794, frontN: 14, frontMin: 170, frontMax: 330, frontGap: [[200, 960]],
  tent: [266, 720, 52], fire: [372, 728, 26], walker: [596, 714, 26], walkerX: 490,
  title: [{ str: 'CHARTING AHEAD', size: 182, x: 566, y: 262, depth: 10 }],
  games: { x: 566, y: 340, size: 40, rule: 190 },
};
const tall = {
  W: 824, H: 1240, skyH: 700, starCount: 170, star: [676, 110, 56], routeW: 6,
  bands: SKY(424),
  ridges: [
    { base: 762, amp: 120, seed: 7, color: '#2c5a6e', rim: '#f0c168', lit: '#467e90', depth: 40, peaks: 6, rough: .24, skip: .3 },
    { base: 832, amp: 104, seed: 23, color: TEAL, rim: '#467e90', lit: '#2f7a7a', depth: 36, peaks: 5, skip: .34 },
    { base: 896, amp: 76, seed: 31, color: PINE, rim: '#2f7a7a', lit: '#1c4f4c', depth: 26, peaks: 5, rough: .2, trees: 34, tMin: 24, tMax: 46, tColor: PINE, jitter: 14, treeDy: -4 },
  ],
  skyRoute: [[400, 742], [430, 690], [520, 640], [650, 600], [760, 500], [790, 360], [740, 200]],
  ground: { base: 1016, amp: 36, seed: 44, peaks: 4 },
  trail: [[250, 1150], [340, 1144], [440, 1128], [520, 1092], [490, 1044], [430, 1008], [466, 958], [420, 910], [452, 862], [394, 830], [372, 800], [386, 772], [400, 745]],
  trailO: { w0: 7, w1: 2.4, step0: 8 },
  frontY: 1236, frontN: 8, frontMin: 210, frontMax: 360, frontGap: [[70, 720]],
  tent: [120, 1136, 50], fire: [224, 1150, 26], walker: [392, 1064, 26], walkerX: 360,
  title: [{ str: 'CHARTING', size: 214, x: 30, y: 368, depth: 11, anchor: 'start' }, { str: 'AHEAD', size: 214, x: 30, y: 548, depth: 11, anchor: 'start' }],
  games: { x: 214, y: 622, size: 34, rule: 60 },
};
/* ---------- ridge edges: the top of each section, printed in that section's ink ---------- */
const yAt = (line, x) => { for (let i = 1; i < line.length; i++) if (line[i][0] >= x) { const a = line[i - 1], b = line[i], t = (x - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * t; } return line[line.length - 1][1]; };
function edge(seed, color, o = {}) {
  const W = 1600, H = o.H || 170, base = o.base ?? H * .62, line = ridge(W, base, o.amp ?? H * .46, seed, { peaks: o.peaks || 8, rough: o.rough ?? .22 });
  let s = o.rim ? `<path d='${ridgePoly(line, W, H)}' fill='${o.rim}' transform='translate(3 -3)'/>` : '';
  s += `<path d='${ridgePoly(line, W, H)}' fill='${color}'/>`;
  if (o.lit) s += facets(line, o.lit, o.depth || 26, seed + 1, { skip: .35 });
  if (o.trees) s += forest(W, o.treeY ?? H * .9, o.trees, o.tMin || 34, o.tMax || 86, o.tColor || color, seed + 2, { jitter: 10, gap: o.gap, lit: o.tLit });
  if (o.extra) s += o.extra(line, yAt);
  return bsvg(W, H, s, `preserveAspectRatio='xMidYMax slice'`);
}
function badge() { // the small park-style crest used in the header of the policy pages
  const W = 112, H = 128; const shield = 'M56 3L107 16V70C107 96 82 116 56 125C30 116 5 96 5 70V16Z'; let s = `<clipPath id='s'><path d='${shield}'/></clipPath><path d='${shield}' fill='${NIGHT}'/><g clip-path='url(#s)'><rect y='66' width='112' height='70' fill='${TEAL}'/><path d='M-4 84L22 56L38 74L62 44L86 72L100 60L120 84V130H-4Z' fill='${DUSK}'/><path d='M-4 104L28 84L60 100L92 82L120 100V130H-4Z' fill='${PINE}'/>${fire(56, 112, 9, { glow: false })}</g><path d='${star4(56, 32, 19, 4)}' fill='${CREAM}'/><path d='M56 96C80 86 70 66 58 50' fill='none' stroke='${EMBER}' stroke-width='3' stroke-dasharray='.1 6' stroke-linecap='round'/><path d='${shield}' fill='none' stroke='${SUN}' stroke-width='4'/>`;
  return svg(W, H, s);
}
function blaze(color = SUN) { return svg(40, 40, `<path d='M20 2L38 20L20 38L2 20Z' fill='${color}'/><path d='${star4(20, 20, 13, 3)}' fill='${NIGHT}'/>`); }
function bullet() { return svg(18, 18, `<path d='M9 1L17 9L9 17L1 9Z' fill='${SUN}'/>`); }
function bulletDark() { return svg(18, 18, `<path d='M9 1L17 9L9 17L1 9Z' fill='${RUST}'/>`); }
const FS = 46, FX = 120, FY = 176;
const tongue = (dx, h, w, c, lean = 0) => { const x = FX, y = FY; return `<path d='M${f1(x + dx - w)} ${f1(y)}C${f1(x + dx - w * 1.1)} ${f1(y - h * .45)} ${f1(x + dx + lean - w * .1)} ${f1(y - h * .6)} ${f1(x + dx + lean)} ${f1(y - h)}C${f1(x + dx + lean + w * .24)} ${f1(y - h * .6)} ${f1(x + dx + w * 1.14)} ${f1(y - h * .42)} ${f1(x + dx + w)} ${f1(y)}Z' fill='${c}'/>`; };
function flameA() { const s = FS; return svg(240, 200, tongue(-s * .44, s * 1.3, s * .46, EMBER, -s * .2) + tongue(s * .44, s * 1.1, s * .42, EMBER, s * .16) + tongue(0, s * 2.05, s * .6, EMBER, s * .06) + tongue(-s * .04, s * 1.42, s * .4, SUN, -s * .02) + tongue(0, s * .78, s * .22, CREAM)); }
function flameB() { const s = FS; return svg(240, 200, tongue(s * .46, s * 1.44, s * .46, EMBER, s * .24) + tongue(-s * .46, s * 1.02, s * .42, EMBER, -s * .1) + tongue(0, s * 1.86, s * .6, EMBER, -s * .12) + tongue(s * .04, s * 1.52, s * .4, SUN, s * .06) + tongue(0, s * .86, s * .22, CREAM, -s * .03)); }
function logs() { const s = FS, x = FX, y = FY; return svg(240, 200, `<path d='M${f1(x - s * 1.1)} ${f1(y + s * .1)}L${f1(x + s * 1.02)} ${f1(y - s * .22)}L${f1(x + s * 1.12)} ${f1(y - s * .02)}L${f1(x - s * 1)} ${f1(y + s * .32)}Z' fill='${RUST}'/><path d='M${f1(x + s * 1.1)} ${f1(y + s * .1)}L${f1(x - s * 1.02)} ${f1(y - s * .22)}L${f1(x - s * 1.12)} ${f1(y - s * .02)}L${f1(x + s * 1)} ${f1(y + s * .32)}Z' fill='#7a2a14'/>`); }
function footGround() { // the last fire: night ground, tall pines at both edges, a clearing in the middle
  const W = 1600, H = 340, line = ridge(W, 262, 34, 61, { peaks: 5, rounds: 2, rough: .16 });
  let s = forest(W, 300, 30, 120, 220, PINE, 66, { gap: [[560, 1040]], jitter: 26 });
  s += `<path d='${ridgePoly(line, W, H)}' fill='${NIGHT}'/>`;
  s += forest(W, 338, 18, 190, 320, '#0b1626', 71, { gap: [[300, 1300]], jitter: 12 });
  return bsvg(W, H, s, `preserveAspectRatio='xMidYMax slice'`);
}
function sparks() { const r = rng(9); let d = ''; for (let i = 0; i < 26; i++) d += star4(r() * 400, r() * 200, 2 + r() * 4, .7); return svg(400, 200, `<path d='${d}' fill='${CREAM}'/>`); }
function build(dir) {
  L.save(dir + '/hero-wide.svg', hero(wide)); L.save(dir + '/hero-phone.svg', hero(tall));
  const sign = (x, y, s) => `<rect x='${f1(x - 3)}' y='${f1(y - 54 * s)}' width='6' height='${f1(60 * s)}' fill='${CREAM}'/><path d='M${f1(x - 34 * s)} ${f1(y - 58 * s)}H${f1(x + 22 * s)}L${f1(x + 38 * s)} ${f1(y - 47 * s)}L${f1(x + 22 * s)} ${f1(y - 36 * s)}H${f1(x - 34 * s)}Z' fill='${SUN}'/><path d='${star4(x, y - 47 * s, 8 * s, 2 * s)}' fill='${NIGHT}'/>`;
  const parts = {
    'edge-teal.svg': edge(101, TEAL, { rim: '#467e90', lit: '#2f7a7a', H: 190, amp: 92, extra: (l, y) => sign(742, y(l, 742) + 2, 1.25) }),
    'edge-cream.svg': edge(127, CREAM, { rim: SUN, H: 170, amp: 76, peaks: 7, extra: (l, y) => walker(840, y(l, 840) + 1, 24, NIGHT) }),
    'edge-rust.svg': edge(141, RUST, { rim: EMBER, H: 190, base: 150, amp: 58, peaks: 6, trees: 54, tMin: 40, tMax: 104, tColor: RUST, gap: [[690, 930]], extra: (l, y) => tent(800, y(l, 800) + 6, 34) }),
    'edge-night.svg': edge(161, NIGHT, { H: 190, base: 150, amp: 46, peaks: 6, trees: 70, tMin: 44, tMax: 128, tColor: NIGHT, gap: [[660, 940]] }),
    'band.svg': edge(151, CREAM, { rim: SUN, H: 150, amp: 68, peaks: 9 }),
    'crest.svg': badge(), 'bullet.svg': bullet(), 'bullet-dark.svg': bulletDark(),
    'flame-a.svg': flameA(), 'flame-b.svg': flameB(), 'logs.svg': logs(), 'foot.svg': footGround(), 'sparks.svg': sparks(),
  };
  for (const [k, v] of Object.entries(parts)) L.save(dir + '/' + k, v);
}
module.exports = { setBleed, bleed, bsvg, sideSeed, build, wide, tall, NIGHT, DUSK, TEAL, PINE, EMBER, SUN, CREAM, RUST, GOTHIC, JOST, SKY, ridge, ridgePoly, facets, pineTree, forest, fire, fireBase, tent, walker, guide, stars, lettering, trail, trailPts, edge, yAt, badge, bullet, bulletDark, flameA, flameB, logs, footGround, tongue, FS, FX, FY };
if (require.main === module) build(process.argv[2]);
