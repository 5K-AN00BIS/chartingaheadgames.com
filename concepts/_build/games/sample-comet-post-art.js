// SAMPLE ONLY, never published: a made-up space game, to show the trail can hold a game far from the outdoors.
const L = require('../lib');
const A = require('../art-poster');
const T = require('../art-trail2');
const { rng, f1, P, svg, star4, poly, smooth, polar } = L;

const C = { s0: '#0f0a24', s1: '#1d1442', s2: '#2e1f5e', s3: '#46287a', mag: '#d9468f', mag2: '#8f2d6b', cyan: '#3fc5c9', cyan2: '#2a8a97', peach: '#f6b48a', peach2: '#e0875f', peach3: '#c8664a', cream: '#f6ead0', rock: '#2a1b52', rock2: '#3a2768' };
const SKY = a => [[0, C.s0], [a, C.s1], [a + 90, C.s2], [a + 170, C.s3], [a + 230, C.mag2]];
let n = 0;
function planet(x, y, r) { // a ringed planet, banded like a screen print, the ring split front and back
  const id = 'pl' + (++n); let bands = ''; for (let i = 0; i < 7; i++) { const yy = y - r + i * r * .32 + (i % 2) * 6; bands += `<path d='M${x - r - 10} ${f1(yy)}q${f1(r * .5)} ${f1(r * .08)} ${f1(r)} 0t${f1(r)} 0t${f1(r)} 0V${f1(yy + r * .14)}q${f1(-r * .5)} ${f1(-r * .08)} ${f1(-r)} 0t${f1(-r)} 0t${f1(-r)} 0Z' fill='${i % 2 ? C.peach2 : C.peach3}' opacity='.7'/>`; }
  const ring = (front) => `<path d='M${f1(x - r * 1.9)} ${f1(y + r * .18)}A${f1(r * 1.9)} ${f1(r * .42)} -12 0 ${front ? 0 : 1} ${f1(x + r * 1.9)} ${f1(y - r * .18)}' fill='none' stroke='${C.cyan}' stroke-width='${f1(r * .16)}'/><path d='M${f1(x - r * 1.62)} ${f1(y + r * .15)}A${f1(r * 1.62)} ${f1(r * .34)} -12 0 ${front ? 0 : 1} ${f1(x + r * 1.62)} ${f1(y - r * .15)}' fill='none' stroke='${C.cyan2}' stroke-width='${f1(r * .05)}'/>`;
  return ring(false) + `<circle cx='${x}' cy='${y}' r='${r}' fill='${C.peach}'/><clipPath id='${id}'><circle cx='${x}' cy='${y}' r='${r}'/></clipPath><g clip-path='url(#${id})'>${bands}<path d='M${x + r * .2} ${y - r * 1.1}A${r} ${r} 0 0 1 ${x + r * .2} ${y + r * 1.1}H${x + r * 1.2}V${y - r * 1.1}Z' fill='${C.s0}' opacity='.28'/></g>` + ring(true);
}
function rocks(W, y, nR, seed, col) { const r = rng(seed); let s = ''; for (let i = 0; i < nR; i++) { const x = r() * W, yy = y + (r() - .5) * 80, s0 = 8 + r() * 26, pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; pts.push([x + Math.cos(a) * s0 * (.7 + r() * .5), yy + Math.sin(a) * s0 * (.6 + r() * .4)]); } s += `<path d='${poly(pts)}' fill='${col}'/><path d='${poly(pts.slice(0, 4).concat([[x, yy]]))}' fill='${C.s3}' opacity='.6'/>`; } return s; }
function ship(x, y, s) { return `<path d='M${f1(x - s)} ${f1(y)}Q${f1(x - s * .2)} ${f1(y - s * .55)} ${f1(x + s * 1.1)} ${f1(y)}Q${f1(x - s * .2)} ${f1(y + s * .55)} ${f1(x - s)} ${f1(y)}Z' fill='${C.cream}'/><path d='M${f1(x - s * .6)} ${f1(y - s * .22)}L${f1(x - s * 1.1)} ${f1(y - s * .7)}L${f1(x - s * .2)} ${f1(y - s * .26)}Z M${f1(x - s * .6)} ${f1(y + s * .22)}L${f1(x - s * 1.1)} ${f1(y + s * .7)}L${f1(x - s * .2)} ${f1(y + s * .26)}Z' fill='${C.mag}'/><circle cx='${f1(x + s * .35)}' cy='${y}' r='${f1(s * .16)}' fill='${C.cyan}'/><path d='M${f1(x - s)} ${f1(y - s * .12)}l${f1(-s * .7)} ${f1(s * .12)}l${f1(s * .7)} ${f1(s * .12)}Z' fill='${C.peach}'/>`; }
function dome(x, y, s) { return `<path d='M${f1(x - s)} ${f1(y)}A${s} ${s} 0 0 1 ${f1(x + s)} ${f1(y)}Z' fill='${C.cream}'/><path d='M${f1(x + s * .2)} ${f1(y - s * .98)}A${s} ${s} 0 0 1 ${f1(x + s)} ${f1(y)}H${f1(x + s * .2)}Z' fill='${C.peach}' opacity='.7'/><rect x='${f1(x - s * .22)}' y='${f1(y - s * .46)}' width='${f1(s * .44)}' height='${f1(s * .46)}' rx='${f1(s * .2)}' fill='${C.cyan2}'/><rect x='${f1(x + s * .9)}' y='${f1(y - s * 1.9)}' width='4' height='${f1(s * 1.9)}' fill='${C.cream}'/><circle cx='${f1(x + s * .9 + 2)}' cy='${f1(y - s * 1.94)}' r='7' fill='${C.mag}'/><path d='M${f1(x + s * .9 + 2)} ${f1(y - s * 1.6)}l26 -10v20Z' fill='${C.cyan}'/>`; }
function layers(c) {
  const { W, H } = c, out = {};
  const sk = T.skies(W, H, SKY(c.skyA), { star: c.planet, starN: c.starN, starH: H * .8, nightInk: '#07041a', burst: 0 });
  out.sky = sk.dusk; out.night = sk.night;
  out.far = svg(W, H, planet(...c.planet) + `<circle cx='${c.moon[0]}' cy='${c.moon[1]}' r='${c.moon[2]}' fill='${C.cream}'/><circle cx='${c.moon[0] + 6}' cy='${c.moon[1] - 3}' r='${c.moon[2] * .3}' fill='${C.peach}' opacity='.6'/>`);
  // the mail route loops round the planet and the courier ship rides it
  const route = c.route; let mid = `<path d='${smooth(route)}' fill='none' stroke='${C.cream}' stroke-width='5' stroke-linecap='round' stroke-dasharray='.1 16'/>` + ship(...c.ship) + rocks(W, c.rockY, c.rockN, 9, C.rock2);
  out.mid = svg(W, H, mid);
  const gl = A.ridge(W, c.ground, 30, 51, { peaks: 4, rounds: 2, rough: .1 }); let f = `<path d='${A.ridgePoly(gl, W, H)}' fill='${C.s1}'/>`;
  const r = rng(3); for (let i = 0; i < c.craters; i++) { const x = r() * W, y = c.ground + 30 + r() * (H - c.ground - 40), w = 20 + r() * 50; f += `<ellipse cx='${f1(x)}' cy='${f1(y)}' rx='${f1(w)}' ry='${f1(w * .28)}' fill='${C.s0}'/><path d='M${f1(x - w)} ${f1(y)}a${f1(w)} ${f1(w * .28)} 0 0 0 ${f1(w * 2)} 0' fill='none' stroke='${C.s3}' stroke-width='3'/>`; }
  f += dome(...c.dome) + A.walker(c.walker[0], c.walker[1], c.walker[2], C.cream);
  out.fore = svg(W, H, f);
  out.near = svg(W, H, rocks(W, c.ground - 30, 6, 21, C.rock));
  return out;
}
const wide = { W: 1600, H: 800, skyA: 220, starN: 320, planet: [1080, 300, 150], moon: [380, 170, 26], route: [[200, 560], [520, 430], [820, 470], [1300, 470], [1460, 300], [1250, 160]], ship: [560, 420, 34], rockY: 560, rockN: 14, ground: 640, craters: 16, dome: [380, 700, 70], walker: [520, 712, 28] };
const tall = { W: 824, H: 1040, skyA: 300, starN: 220, planet: [470, 360, 140], moon: [140, 150, 22], route: [[60, 740], [300, 600], [700, 560], [760, 330], [560, 180]], ship: [300, 600, 30], rockY: 700, rockN: 10, ground: 840, craters: 10, dome: [220, 950, 64], walker: [360, 962, 26] };
function card() { const ly = layers(wide), strip = s => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='120 120 1360 570' width='1360' height='570'>${['sky', 'far', 'mid', 'near', 'fore'].map(k => `<g>${strip(ly[k])}</g>`).join('')}</svg>`; }
function edges() { const W = 1600; return { band: svg(W, 170, rocks(W, 120, 22, 77, C.s1) + `<path d='${A.ridgePoly(A.ridge(W, 120, 40, 81, { peaks: 9, rounds: 2, rough: .1 }), W, 170)}' fill='${C.s1}'/>`, `preserveAspectRatio='xMidYMax slice'`), light: svg(W, 150, `<path d='${A.ridgePoly(A.ridge(W, 100, 40, 83, { peaks: 9, rounds: 2, rough: .1 }), W, 150)}' fill='${C.cream}'/>`, `preserveAspectRatio='xMidYMax slice'`) }; }
module.exports = { C, layers, wide, tall, card, edges };
