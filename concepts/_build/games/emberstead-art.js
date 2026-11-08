// Emberstead's own poster, in the game's colours: a frozen valley at dusk, the frozen lake, the stone furnace and the camp round it.
const L = require('../lib');
const A = require('../art-poster');
const T = require('../art-trail2');
const { rng, f1, P, svg, star4, poly, smooth, densify } = L;

const C = {
  v0: '#1c1738', v1: '#2a2350', v2: '#3d3268', v3: '#5a4682', v4: '#8a6aa0', pink: '#c98aa3', horizon: '#f0b48a',
  snow: '#eef2fb', snowSh: '#c3cbe6', snowSh2: '#9aa6d0', ice: '#a9d7ef', ice2: '#7fb6d9', iceHi: '#d3ecf8',
  pine: '#262f52', pine2: '#323e66', far: '#4a3d74', mid: '#342a5e', ember: '#f0641e', gold: '#ffc94a',
  stone: '#6b6f8f', stone2: '#4c5072', wood: '#7a4a32', wood2: '#56301f', red: '#d9443a', dark: '#14102a',
};
const SKY = a => [[0, C.v0], [a, C.v1], [a + 80, C.v2], [a + 150, C.v3], [a + 210, C.v4], [a + 262, C.pink], [a + 300, C.horizon]];

let clipN = 0;
function snowyRange(W, H, g) { // a mountain range with snow above a ragged snowline, shaded on the slopes away from the light
  const line = A.ridge(W, g.base, g.amp, g.seed, { peaks: g.peaks, rough: g.rough ?? .24 }), id = 'sr' + (++clipN), r = rng(g.seed + 9);
  const sl = []; for (let x = -60; x <= W + 60; x += 22) sl.push([x, g.snow + (r() - .5) * 26 + Math.sin(x * .04) * 9 + (r() < .3 ? 14 : 0)]);
  const B = A.bleed(), xl = B ? -60 - B : -60, xr = B ? W + 60 + B : W + 60;
  if (B) { // wide screens: the snowline carries on past both sides (see BLEED in art-poster.js)
    const snowAt = (rr, x) => [x, g.snow + (rr() - .5) * 26 + Math.sin(x * .04) * 9 + (rr() < .3 ? 14 : 0)];
    let rr = rng(A.sideSeed(g.seed, 7801)); for (let x = -82; x >= xl - 22; x -= 22) sl.unshift(snowAt(rr, x));
    rr = rng(A.sideSeed(g.seed, 7802)); for (let x = sl[sl.length - 1][0] + 22; x <= xr + 22; x += 22) sl.push(snowAt(rr, x));
  }
  let s = g.rim ? `<path d='${A.ridgePoly(line, W, H)}' fill='${g.rim}' transform='translate(3 -3)'/>` : '';
  s += `<path d='${A.ridgePoly(line, W, H)}' fill='${g.color}'/>`;
  s += `<clipPath id='${id}'><path d='${A.ridgePoly(line, W, H)}'/></clipPath><g clip-path='url(#${id})'><path d='${poly([[xl, -20], [xr, -20], ...sl.slice().reverse()])}' fill='${C.snow}'/>`;
  s += `<clipPath id='${id}s'><path d='${poly([[xl, -20], [xr, -20], ...sl.slice().reverse()])}'/></clipPath><g clip-path='url(#${id}s)'>${A.facets(line, C.snowSh2, g.depth || 40, g.seed + 1, { skip: .2 })}</g>`;
  if (g.lit) s += A.facets(line, g.lit, (g.depth || 40) * .7, g.seed + 3, { skip: .45, op: .7 });
  s += '</g>';
  if (g.trees) s += A.forest(W, g.base + (g.treeDy ?? 10), g.trees, g.tMin, g.tMax, C.pine, g.seed + 2, { jitter: 14, lit: C.snow });
  return s;
}
function lake(cx, cy, rx, ry, seed) { // the frozen lake: pale ice, long sheen strokes, cracks, fishing holes, two docks
  const r = rng(seed), pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; pts.push([cx + Math.cos(a) * rx * (1 + (r() - .5) * .14), cy + Math.sin(a) * ry * (1 + (r() - .5) * .2)]); }
  const id = 'lk' + (++clipN), d = smooth(pts, true);
  let s = `<path d='${d}' fill='${C.snowSh}' transform='translate(0 5)'/><path d='${d}' fill='${C.ice}'/><clipPath id='${id}'><path d='${d}'/></clipPath><g clip-path='url(#${id})'>`;
  for (let i = 0; i < 7; i++) { const y = cy - ry * .6 + i * ry * .2, x = cx - rx + r() * rx * .6; s += `<rect x='${f1(x)}' y='${f1(y)}' width='${f1(rx * (.5 + r() * .7))}' height='${f1(2.5 + r() * 3)}' rx='2' fill='${C.iceHi}' opacity='.8'/>`; }
  let cr = ''; for (let i = 0; i < 6; i++) { let x = cx - rx * .7 + r() * rx * 1.4, y = cy - ry * .4 + r() * ry * .8; cr += `M${f1(x)} ${f1(y)}`; for (let k = 0; k < 4; k++) { x += (r() - .3) * 34; y += (r() - .5) * 14; cr += `L${f1(x)} ${f1(y)}`; } }
  s += `<path d='${cr}' fill='none' stroke='${C.ice2}' stroke-width='2'/></g>`;
  for (let i = 0; i < 4; i++) { const x = cx - rx * .5 + i * rx * .32 + (r() - .5) * 20, y = cy + (r() - .5) * ry * .5; s += `<ellipse cx='${f1(x)}' cy='${f1(y)}' rx='9' ry='4' fill='${C.snow}'/><ellipse cx='${f1(x)}' cy='${f1(y + .6)}' rx='6.5' ry='2.6' fill='${C.v1}'/>`; }
  return s;
}
function dock(x, y, len, w) { let s = `<path d='M${f1(x)} ${f1(y)}l${f1(len)} ${f1(len * .12)}l0 ${f1(w)}l${f1(-len)} ${f1(-len * .12)}Z' fill='${C.wood}'/>`; for (let i = 0; i < len; i += 11) s += `<path d='M${f1(x + i)} ${f1(y + i * .12)}v${f1(w)}' stroke='${C.wood2}' stroke-width='1.6'/>`; s += `<rect x='${f1(x + len - 4)}' y='${f1(y + len * .12 - 6)}' width='5' height='${f1(w + 12)}' fill='${C.wood2}'/>`; return s + `<path d='M${f1(x)} ${f1(y - 1)}l${f1(len)} ${f1(len * .12)}' stroke='${C.snow}' stroke-width='2.6'/>`; }
function fence(x0, x1, y, seed) { const r = rng(seed); let s = `<path d='M${x0} ${f1(y - 14)}H${x1}M${x0} ${f1(y - 26)}H${x1}' stroke='${C.wood2}' stroke-width='4'/>`; for (let x = x0; x <= x1; x += 46 + r() * 10) s += `<rect x='${f1(x)}' y='${f1(y - 36)}' width='6' height='38' fill='${C.wood2}'/><rect x='${f1(x - 1)}' y='${f1(y - 39)}' width='8' height='4' rx='2' fill='${C.snow}'/>`; return s + `<path d='M${x0} ${f1(y - 28)}H${x1}' stroke='${C.snow}' stroke-width='1.6' opacity='.85'/>`; }
function lamp(x, y, h) { return `<ellipse cx='${x}' cy='${f1(y - h)}' rx='${f1(h * .55)}' ry='${f1(h * .4)}' fill='${C.gold}' opacity='.14'/><rect x='${f1(x - 2.2)}' y='${f1(y - h)}' width='4.4' height='${h}' fill='${C.dark}'/><path d='M${f1(x - 8)} ${f1(y - h - 4)}h16l-3 -14h-10Z' fill='${C.gold}'/><path d='M${f1(x - 10)} ${f1(y - h - 18)}h20l-10 -8Z' fill='${C.dark}'/><path d='M${f1(x - 10)} ${f1(y - h - 19)}h20' stroke='${C.snow}' stroke-width='2.4'/>`; }
function stall(x, y, s) { // the market stall with its striped awning
  let a = ''; const n = 7; for (let i = 0; i < n; i++) { const x0 = x - s + i * (2 * s / n), x1 = x0 + 2 * s / n; a += `<path d='M${f1(x0)} ${f1(y - s * 1.2)}L${f1(x1)} ${f1(y - s * 1.2)}L${f1(x1 + 6)} ${f1(y - s * .82)}L${f1(x0 + 6)} ${f1(y - s * .82)}Z' fill='${i % 2 ? C.snow : C.red}'/>`; }
  return `<rect x='${f1(x - s * .92)}' y='${f1(y - s * .82)}' width='5' height='${f1(s * .82)}' fill='${C.wood2}'/><rect x='${f1(x + s * .92)}' y='${f1(y - s * .82)}' width='5' height='${f1(s * .82)}' fill='${C.wood2}'/><rect x='${f1(x - s)}' y='${f1(y - s * .42)}' width='${f1(s * 2.1)}' height='${f1(s * .42)}' fill='${C.wood}'/><path d='M${f1(x - s)} ${f1(y - s * .42)}h${f1(s * 2.1)}' stroke='${C.snow}' stroke-width='3'/>${a}<rect x='${f1(x - s * .6)}' y='${f1(y - s * .56)}' width='${f1(s * .3)}' height='${f1(s * .14)}' fill='${C.ember}'/><rect x='${f1(x - s * .1)}' y='${f1(y - s * .54)}' width='${f1(s * .26)}' height='${f1(s * .12)}' fill='${C.gold}'/>`;
}
function cabin(x, y, s) { return `<rect x='${f1(x - s)}' y='${f1(y - s * .9)}' width='${f1(s * 2)}' height='${f1(s * .9)}' fill='${C.wood}'/>${[1, 2, 3].map(i => `<path d='M${f1(x - s)} ${f1(y - s * .9 + i * s * .22)}h${f1(s * 2)}' stroke='${C.wood2}' stroke-width='2'/>`).join('')}<rect x='${f1(x - s * .55)}' y='${f1(y - s * .62)}' width='${f1(s * .42)}' height='${f1(s * .34)}' fill='${C.gold}'/><path d='M${f1(x - s * 1.25)} ${f1(y - s * .86)}L${f1(x)} ${f1(y - s * 1.7)}L${f1(x + s * 1.25)} ${f1(y - s * .86)}Z' fill='${C.snow}'/><path d='M${f1(x)} ${f1(y - s * 1.7)}L${f1(x + s * 1.25)} ${f1(y - s * .86)}L${f1(x + s * .5)} ${f1(y - s * .86)}Z' fill='${C.snowSh}'/><rect x='${f1(x + s * .3)}' y='${f1(y - s * .5)}' width='${f1(s * .34)}' height='${f1(s * .5)}' fill='${C.wood2}'/>`; }
function furnace(x, y, s) { // the stone furnace at the heart of the camp; its flames are a live overlay
  const w = s * .9, h = s * 1.45, top = y - h; let st = '';
  for (let row = 0; row < 5; row++) { const yy = top + s * .14 + row * h * .18; st += `<path d='M${f1(x - w)} ${f1(yy)}H${f1(x + w)}' stroke='${C.stone2}' stroke-width='2.4'/>`; for (let k = 0; k < 4; k++) { const xx = x - w + (k + (row % 2) * .5) * w * .5; st += `<path d='M${f1(xx)} ${f1(yy)}v${f1(h * .18)}' stroke='${C.stone2}' stroke-width='2.2'/>`; } }
  return `<ellipse cx='${x}' cy='${f1(y + 4)}' rx='${f1(s * 4)}' ry='${f1(s * 1.1)}' fill='${C.gold}' opacity='.16'/><ellipse cx='${x}' cy='${f1(y + 2)}' rx='${f1(s * 2.4)}' ry='${f1(s * .6)}' fill='${C.ember}' opacity='.16'/>` +
    `<rect x='${f1(x - w)}' y='${f1(top)}' width='${f1(w * 2)}' height='${f1(h)}' fill='${C.stone}'/>${st}<path d='M${f1(x + w * .35)} ${f1(top)}h${f1(w * .65)}v${f1(h)}h${f1(-w * .65)}Z' fill='${C.stone2}' opacity='.55'/>` +
    `<path d='M${f1(x - s * .32)} ${f1(y)}v${f1(-s * .38)}a${f1(s * .32)} ${f1(s * .32)} 0 0 1 ${f1(s * .64)} 0v${f1(s * .38)}Z' fill='${C.dark}'/><path d='M${f1(x - s * .22)} ${f1(y)}v${f1(-s * .3)}a${f1(s * .22)} ${f1(s * .22)} 0 0 1 ${f1(s * .44)} 0v${f1(s * .3)}Z' fill='${C.ember}'/><path d='M${f1(x - s * .12)} ${f1(y)}v${f1(-s * .18)}a${f1(s * .12)} ${f1(s * .12)} 0 0 1 ${f1(s * .24)} 0v${f1(s * .18)}Z' fill='${C.gold}'/>` +
    `<ellipse cx='${x}' cy='${f1(top)}' rx='${f1(w * 1.12)}' ry='${f1(s * .24)}' fill='${C.stone2}'/><ellipse cx='${x}' cy='${f1(top - 2)}' rx='${f1(w * .9)}' ry='${f1(s * .16)}' fill='${C.dark}'/><ellipse cx='${x}' cy='${f1(top - 2)}' rx='${f1(w * .62)}' ry='${f1(s * .1)}' fill='${C.ember}'/><path d='M${f1(x - w * 1.12)} ${f1(top + 2)}q${f1(w * .5)} ${f1(-s * .14)} ${f1(w * .9)} ${f1(-s * .1)}' stroke='${C.snow}' stroke-width='4' fill='none' stroke-linecap='round'/>`;
}
function worker(x, y, s, coat) { return A.walker(x, y, s, coat); }
function snowfall(W, H, n, seed) {
  let a = '', b = ''; const B = A.bleed();
  const sow = (r, count, x0, w) => { for (let i = 0; i < count; i++) { const x = x0 + r() * w, y = r() * H; if (r() < .7) a += `M${f1(x)} ${f1(y)}h.01`; else b += `M${f1(x)} ${f1(y)}h.01`; } };
  sow(rng(seed), n, 0, W); if (B) for (const [x0, k] of [[-B, 7901], [W, 7902]]) sow(rng(A.sideSeed(seed, k)), Math.round(n * B / W), x0, B);
  return A.bsvg(W, H, `<path d='${a}' stroke='${C.snow}' stroke-width='4' stroke-linecap='round' opacity='.75'/><path d='${b}' stroke='${C.snow}' stroke-width='7' stroke-linecap='round' opacity='.9'/>`); }
function moon(x, y, r) { return `<circle cx='${x}' cy='${y}' r='${r}' fill='${C.snow}'/><circle cx='${f1(x + r * .42)}' cy='${f1(y - r * .2)}' r='${f1(r * .9)}' fill='${C.v0}'/>`; }

function layers(c) {
  const { W, H } = c, out = {};
  const sk = T.skies(W, H, SKY(c.skyA), { star: c.moon, starN: c.starN, starH: c.skyA + 120, nightInk: '#120e26', burst: 0 });
  out.sky = sk.dusk; out.night = sk.night;
  out.far = A.bsvg(W, H, moon(...c.moon) + snowyRange(W, H, { ...c.far, color: C.far, rim: '#9b86c4', lit: '#5d4f8c' }));
  out.mid = A.bsvg(W, H, snowyRange(W, H, { ...c.mid, color: C.mid, rim: '#6b5a99' }));
  // near: the frozen lake and the fence at the back of the camp
  let n = `<path d='${A.ridgePoly(A.ridge(W, c.shore, 22, 77, { peaks: 4, rounds: 2, rough: .1 }), W, H)}' fill='${C.snowSh}'/>`;
  n += lake(...c.lake, 31) + c.docks.map(d => dock(...d)).join('') + fence(...c.fence, 5);
  out.near = A.bsvg(W, H, n);
  // fore: snow ground and the camp
  const gl = A.ridge(W, c.ground, 26, 91, { peaks: 4, rounds: 2, rough: .12 }); let f = `<path d='${A.ridgePoly(gl, W, H)}' fill='${C.snow}'/>`;
  f += `<path d='${A.ridgePoly(A.ridge(W, c.ground + c.shadeDy, 18, 93, { peaks: 5, rounds: 2, rough: .12 }), W, H)}' fill='${C.snowSh}' opacity='.75'/>`;
  f += c.cabins.map(k => cabin(...k)).join('') + stall(...c.stall) + c.lamps.map(k => lamp(...k)).join('') + furnace(...c.furnace);
  f += c.workers.map(([x, y, s, coat]) => `<ellipse cx='${x}' cy='${y + 2}' rx='${f1(s * .5)}' ry='${f1(s * .1)}' fill='${C.snowSh2}' opacity='.7'/>` + worker(x, y, s, coat)).join('');
  f += c.pines.map(([x, y, h, sd]) => A.pineTree(x, y, h, C.pine, sd, { lit: C.snow })).join('');
  if (A.bleed()) { const B = A.bleed(), y0 = Math.max(...c.pines.map(p => p[1])); for (const [x0, k] of [[-B - 20, 8001], [W + 20, 8002]]) { const r = rng(A.sideSeed(91, k)), m = Math.round(B / 150), it = []; for (let i = 0; i < m; i++) it.push([x0 + (i + r() * .8) / m * B, y0 - r() * 18, 170 + r() * 100, A.sideSeed(91, k) + i]); it.sort((p, q) => p[1] - q[1]).forEach(([x, y, h, sd]) => { f += A.pineTree(x, y, h, C.pine, sd, { lit: C.snow }); }); } }
  out.fore = A.bsvg(W, H, f);
  out.snow = snowfall(W, H, c.snowN, 4);
  // where the live flames sit on the furnace, as fractions of the poster
  const s = c.furnace[2], k = s * .9 / A.FS, top = c.furnace[1] - s * 1.45 + 2;
  out.fire = { left: (c.furnace[0] - A.FX * k) / W, top: (top - A.FY * k) / H, width: 240 * k / W };
  return out;
}
const wide = {
  W: 1600, H: 800, skyA: 150, starN: 180, moon: [1392, 118, 34],
  far: { base: 470, amp: 200, seed: 4, peaks: 7, snow: 352, depth: 48 },
  mid: { base: 548, amp: 120, seed: 15, peaks: 8, snow: 470, depth: 30, trees: 64, tMin: 26, tMax: 54, treeDy: 4 },
  shore: 612, lake: [1090, 648, 330, 44], docks: [[880, 650, 70, 9], [1290, 642, 60, 9]],
  fence: [90, 760, 628],
  ground: 668, shadeDy: 70,
  cabins: [[186, 676, 44]], stall: [1250, 726, 70], lamps: [[400, 712, 74], [760, 704, 70], [1040, 740, 78]],
  furnace: [592, 744, 66],
  workers: [[690, 760, 26, '#d9443a'], [872, 726, 24, '#c75a9a'], [1080, 778, 26, '#2f8c8f']],
  pines: [[36, 812, 250, 3], [104, 800, 180, 6], [1508, 812, 260, 9], [1440, 806, 190, 12]],
  snowN: 120,
};
const tall = {
  W: 824, H: 1040, skyA: 170, starN: 110, moon: [686, 168, 30],
  far: { base: 560, amp: 210, seed: 4, peaks: 5, snow: 430, depth: 44 },
  mid: { base: 662, amp: 120, seed: 15, peaks: 5, snow: 590, depth: 28, trees: 36, tMin: 26, tMax: 50, treeDy: 4 },
  shore: 730, lake: [560, 768, 230, 40], docks: [[400, 768, 56, 8]],
  fence: [40, 380, 748],
  ground: 800, shadeDy: 90,
  cabins: [[110, 810, 40]], stall: [640, 866, 60], lamps: [[220, 860, 70], [470, 852, 64]],
  furnace: [340, 910, 64],
  workers: [[452, 930, 24, '#d9443a'], [560, 970, 24, '#2f8c8f']],
  pines: [[24, 1052, 250, 3], [790, 1050, 230, 9]],
  snowN: 80,
};
/* The card picture on the home page: the whole poster flattened and cropped. */
function card() {
  const ly = layers(wide), strip = s => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='120 230 1360 570' width='1360' height='570'>${['sky', 'far', 'mid', 'near', 'fore', 'snow'].map(k => `<g>${strip(ly[k])}</g>`).join('')}</svg>`;
}
/* The top edge of the game's own bands: snowy ridges in the band ink, and a snow drift for the light band. */
function edges() {
  const W = 1600;
  const band = (() => { const H = 120, line = A.ridge(W, 96, 16, 211, { peaks: 5, rounds: 2, rough: .1 }); return A.bsvg(W, H, A.forest(W, 116, 30, 40, 112, '#221b45', 213, { jitter: 10, lit: C.snow, gap: [[230, 1370]] }) + `<path d='${A.ridgePoly(line, W, H)}' fill='#221b45'/><path d='${L.poly(line, false)}' fill='none' stroke='${C.snow}' stroke-width='3' opacity='.85'/>`, `preserveAspectRatio='xMidYMax slice'`); })();
  const light = (() => { const H = 170, line = A.ridge(W, 120, 50, 223, { peaks: 9, rounds: 2, rough: .1 }); return A.bsvg(W, H, A.forest(W, 150, 40, 40, 110, C.pine, 225, { jitter: 12, lit: C.snow }) + `<path d='${A.ridgePoly(line, W, H)}' fill='${C.snow}'/>`, `preserveAspectRatio='xMidYMax slice'`); })();
  return { band, light };
}
module.exports = { C, layers, wide, tall, card, edges };
