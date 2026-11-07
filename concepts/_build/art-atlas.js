// Concept C, The Star Atlas: a cloth-bound night atlas, stamped in gold. Every game is a star, and the studio's constellation grows by one each time.
const L = require('./lib');
const { rng, f1, polar, P, font, textPath, arcText, textWidth, smooth, poly, densify, svg, star4, starN } = L;

const GOLD = '#e8c26a', GOLD2 = '#f7e3a1', GOLD3 = '#a97f2c', EMBER = '#ee7a3a', COPPER = '#d9743f', CLOTH = '#0e1a33', CREAM = '#efe6d0';
const TITLE = () => font('gloock', 'latin-400-normal'), SMALL = () => font('cormorant-sc', 'latin-700-normal');

// Foil: gold that catches the light along a diagonal, the way a stamped cover does.
const foilDefs = (w, h) => `<linearGradient id='foil' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='${w}' y2='${f1(h * .7)}'><stop offset='0' stop-color='#d3a84e'/><stop offset='.14' stop-color='#fbeab0'/><stop offset='.27' stop-color='#dcb561'/><stop offset='.44' stop-color='#fff4c8'/><stop offset='.58' stop-color='#e2bd68'/><stop offset='.76' stop-color='#fae6a8'/><stop offset='1' stop-color='#c99c44'/></linearGradient><linearGradient id='ember' x1='0' y1='1' x2='1' y2='0'><stop offset='0' stop-color='#f6c75a'/><stop offset='1' stop-color='#ec6a2c'/></linearGradient>`;
const F = "url(#foil)";

function ring(cx, cy, r, w = 1.2, dash = '') { return `<circle cx='${cx}' cy='${cy}' r='${f1(r)}' fill='none' stroke='${F}' stroke-width='${w}'${dash ? ` stroke-dasharray='${dash}'` : ''}/>`; }
function ticks(cx, cy, r, len, n, w = 1, o = {}) { let d = ''; for (let i = 0; i < n; i++) { const a = i * 360 / n, big = o.every && i % o.every === 0, l = big ? len * (o.long || 1.8) : len; d += `M${P(polar(cx, cy, r, a))}L${P(polar(cx, cy, r + l, a))}`; } return `<path d='${d}' fill='none' stroke='${F}' stroke-width='${w}'/>`; }
function bigStar(x, y, R, o = {}) { // the engraved guiding star: eight long rays, each split into a lit and a dark side
  let s = ''; const k = (deg, len, half, lit) => { const tip = polar(x, y, len, deg), l = polar(x, y, half, deg - 90), r = polar(x, y, half, deg + 90); return `<path d='M${x} ${y}L${P(l)}L${P(tip)}Z' fill='${lit}'/><path d='M${x} ${y}L${P(r)}L${P(tip)}Z' fill='${GOLD3}'/>`; };
  let rays = ''; for (let i = 0; i < 72; i++) { const a = i * 5, l = i % 9 === 0 ? 0 : i % 3 === 0 ? 1.52 : i % 2 ? 1.08 : 1.26; if (l) rays += `M${P(polar(x, y, R * .44, a))}L${P(polar(x, y, R * l, a))}`; }
  s += `<path d='${rays}' stroke='${F}' stroke-width='${o.w || 1}' opacity='.9'/>`;
  for (const a of [45, 135, 225, 315]) s += k(a, R * .92, R * .1, GOLD);
  for (const a of [0, 90, 180, 270]) s += k(a, R * 1.72, R * .13, GOLD2);
  return s + `<circle cx='${x}' cy='${y}' r='${f1(R * .1)}' fill='${GOLD2}'/>`;
}
function small(x, y, R, c = F) { return `<path d='${star4(x, y, R, R * .2)}' fill='${c}'/>`; }
function field(W, H, n, seed, keep) { // background stars of several magnitudes
  const r = rng(seed); let a = '', b = '', c = ''; for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H; if (keep(x, y)) continue; const m = r(); if (m < .62) a += `M${f1(x)} ${f1(y)}h.01`; else if (m < .9) b += `M${f1(x)} ${f1(y)}h.01`; else c += star4(x, y, 3 + r() * 4, .7 + r() * .4); } return `<path d='${a}' stroke='${GOLD}' stroke-width='1.3' stroke-linecap='round' opacity='.6'/><path d='${b}' stroke='${GOLD2}' stroke-width='2.3' stroke-linecap='round'/><path d='${c}' fill='${GOLD2}'/>`; }
function moons(cx, y, r, gap) { // the phases, from new to full and back, stamped in a row
  let s = ''; const n = 7; for (let i = 0; i < n; i++) { const x = cx + (i - 3) * gap, ph = (i + 1) / (n + 1), id = `m${i}${Math.round(cx)}${Math.round(y)}`, e = Math.cos(ph * 2 * Math.PI) * r; const lit = i === 3 ? `<circle cx='${f1(x)}' cy='${y}' r='${r}' fill='${F}'/>` : ph < .5 ? `<path d='M${f1(x)} ${f1(y - r)}A${r} ${r} 0 0 1 ${f1(x)} ${f1(y + r)}A${f1(Math.abs(e))} ${r} 0 0 ${e > 0 ? 0 : 1} ${f1(x)} ${f1(y - r)}Z' fill='${F}'/>` : `<path d='M${f1(x)} ${f1(y - r)}A${r} ${r} 0 0 0 ${f1(x)} ${f1(y + r)}A${f1(Math.abs(e))} ${r} 0 0 ${e > 0 ? 1 : 0} ${f1(x)} ${f1(y - r)}Z' fill='${F}'/>`; s += `<circle cx='${f1(x)}' cy='${y}' r='${r}' fill='none' stroke='${F}' stroke-width='1'/>${lit}`; } return s; }
function constellation(points, lines, o = {}) { // points: [x,y,mag]
  let s = ''; const l = lines.map(([a, b]) => `M${P(points[a])}L${P(points[b])}`).join(''); s += `<path d='${l}' fill='none' stroke='${F}' stroke-width='${o.w || 1}' stroke-dasharray='${o.dash || '1 4'}' stroke-linecap='round'/>`;
  points.forEach(p => { const m = p[2] || 1; s += `<circle cx='${f1(p[0])}' cy='${f1(p[1])}' r='${f1(m * 3.6)}' fill='${CLOTH}'/>` + small(p[0], p[1], m * 5.4, GOLD2); });
  return s;
}
function fireStamp(x, y, s) { // the campfire, stamped in copper foil
  const T = (dx, h, w, c, lean = 0) => `<path d='M${f1(x + dx - w)} ${f1(y)}C${f1(x + dx - w * 1.1)} ${f1(y - h * .45)} ${f1(x + dx + lean - w * .1)} ${f1(y - h * .6)} ${f1(x + dx + lean)} ${f1(y - h)}C${f1(x + dx + lean + w * .24)} ${f1(y - h * .6)} ${f1(x + dx + w * 1.14)} ${f1(y - h * .42)} ${f1(x + dx + w)} ${f1(y)}Z' fill='${c}'/>`;
  let rays = ''; for (let i = 0; i < 17; i++) { const a = -176 + i * 11, l = i % 2 ? s * 2.5 : s * 2.1; rays += `M${P(polar(x, y - s * .7, s * 1.4, a))}L${P(polar(x, y - s * .7, l, a))}`; }
  return `<path d='${rays}' stroke='${COPPER}' stroke-width='1.2' stroke-linecap='round'/>` + T(-s * .44, s * 1.25, s * .44, COPPER, -s * .18) + T(s * .44, s * 1.05, s * .4, COPPER, s * .14) + T(0, s * 1.95, s * .56, COPPER, s * .05) + T(0, s * 1.2, s * .3, GOLD2) + `<path d='M${f1(x - s)} ${f1(y + s * .22)}L${f1(x + s)} ${f1(y - s * .1)}M${f1(x + s)} ${f1(y + s * .22)}L${f1(x - s)} ${f1(y - s * .1)}' stroke='${F}' stroke-width='${f1(s * .17)}' stroke-linecap='round'/>`;
}
function sun(x, y, R) { // a sun in splendour: straight rays and flame rays, turn about
  let s = '', straight = '', wavy = '';
  for (let i = 0; i < 12; i++) {
    const a = i * 30, b = a + 15, p1 = polar(x, y, R * 1.06, a - 5.5), p2 = polar(x, y, R * 1.86, a), p3 = polar(x, y, R * 1.06, a + 5.5); straight += `M${P(p1)}L${P(p2)}L${P(p3)}Z`;
    const q1 = polar(x, y, R * 1.06, b - 5), q2 = polar(x, y, R * 1.3, b + 6), q3 = polar(x, y, R * 1.5, b - 4), q4 = polar(x, y, R * 1.72, b + 2), q5 = polar(x, y, R * 1.46, b + 6), q6 = polar(x, y, R * 1.26, b + 12), q7 = polar(x, y, R * 1.06, b + 5);
    wavy += `M${P(q1)}C${P(q2)} ${P(q3)} ${P(q4)}C${P(q5)} ${P(q6)} ${P(q7)}Z`;
  }
  s += `<path d='${wavy}' fill='none' stroke='${F}' stroke-width='1.3' stroke-linejoin='round'/><path d='${straight}' fill='${F}'/>`;
  s += ring(x, y, R, 2.2) + ring(x, y, R * .9, .8);
  let lines = ''; for (let i = 0; i < 60; i++) lines += `M${P(polar(x, y, R * .34, i * 6))}L${P(polar(x, y, R * (i % 2 ? .78 : .88), i * 6))}`;
  s += `<path d='${lines}' stroke='${F}' stroke-width='.8'/><circle cx='${x}' cy='${y}' r='${f1(R * .32)}' fill='${CLOTH}' stroke='${F}' stroke-width='1.6'/><path d='${star4(x, y, R * .28, R * .06)}' fill='${F}'/>`;
  return s;
}
let cid = 0;
function crescent(x, y, R, rot = -28) { // the moon, shaded with engraver's lines
  const id = 'c' + (++cid), d = `M${P(polar(x, y, R, rot - 90))}A${R} ${R} 0 1 0 ${P(polar(x, y, R, rot + 90))}A${f1(R * .8)} ${f1(R * 1.02)} 0 1 1 ${P(polar(x, y, R, rot - 90))}Z`;
  let hatch = ''; for (let i = 0; i < 22; i++) { const r2 = R * (.4 + i * .03); hatch += `M${P(polar(x, y, r2, rot + 106))}A${f1(r2)} ${f1(r2)} 0 0 1 ${P(polar(x, y, r2, rot + 254))}`; }
  return `<clipPath id='${id}'><path d='${d}'/></clipPath><path d='${d}' fill='${F}'/><g clip-path='url(#${id})'><path d='${hatch}' fill='none' stroke='${CLOTH}' stroke-width='.9' opacity='.75'/></g><path d='${d}' fill='none' stroke='${GOLD2}' stroke-width='1.4'/>` + small(...polar(x, y, R * .34, rot + 8), R * .16, GOLD2) + small(...polar(x, y, R * .05, rot + 30), R * .09, GOLD2) + small(...polar(x, y, R * .3, rot - 44), R * .1, GOLD2);
}
function hollow(x, y, r) { return `<circle cx='${f1(x)}' cy='${f1(y)}' r='${r}' fill='${CLOTH}' stroke='${GOLD2}' stroke-width='1.6'/><circle cx='${f1(x)}' cy='${f1(y)}' r='${f1(r * .42)}' fill='none' stroke='${GOLD2}' stroke-width='.8' stroke-dasharray='1 2'/>`; }
function goldPine(x, y, h) { let d = ''; for (let i = 0; i < 4; i++) { const t = i / 3, yy = y - h + h * (.2 + t * .7), w = h * (.1 + t * .24); d += `M${f1(x)} ${f1(yy - h * .24)}L${f1(x + w)} ${f1(yy)}L${f1(x - w)} ${f1(yy)}Z`; } return `<path d='${d}M${f1(x - .9)} ${f1(y - h * .14)}h1.8V${f1(y)}h-1.8Z' fill='${F}'/>`; }
/* The dial at the heart of the cover. Everything inside is set out from the centre, so the same drawing works wide or tall. */
function dial(cx, cy, R, c) {
  const k = R / 372, ir = R - 124 * k, id = 'd' + (++cid); let s = '';
  s += `<circle cx='${cx}' cy='${cy}' r='${R + 3}' fill='#0a1428'/>`;
  s += ring(cx, cy, R, 3) + ring(cx, cy, R - 6 * k, 1) + ticks(cx, cy, R - 24 * k, 9 * k, 180, .9, { every: 5, long: 1.9 }) + ring(cx, cy, R - 24.5 * k, 1);
  s += ring(cx, cy, R - 118 * k, 1) + ring(cx, cy, ir, 2);
  // the lettering band
  s += `<g fill='${F}' stroke='${F}' stroke-width='${f1(1.5 * k)}' stroke-linejoin='round'>${arcText(TITLE(), 'CHARTING AHEAD', 66 * k, cx, cy, R - 96 * k, -90, { tracking: 7 * k })}</g>`;
  s += `<g fill='${F}' stroke='${F}' stroke-width='${f1(.9 * k)}'>${arcText(SMALL(), 'GAMES', 44 * k, cx, cy, R - 66 * k, 90, { tracking: 22 * k, flip: true })}</g>`;
  for (const a of [0, 180, 37, 143]) { const [x, y] = polar(cx, cy, R - 71 * k, a); s += small(x, y, 14 * k) + `<circle cx='${f1(x)}' cy='${f1(y)}' r='${f1(2.4 * k)}' fill='${CLOTH}'/>`; }
  for (const a of [13, 25, 155, 167]) { const [x, y] = polar(cx, cy, R - 71 * k, a); s += small(x, y, 6 * k); }
  // inside: the celestial globe, tilted on its axis
  s += `<clipPath id='${id}'><circle cx='${cx}' cy='${cy}' r='${f1(ir - 1)}'/></clipPath><g clip-path='url(#${id})'>`;
  let grid = ''; for (const a of [18, 36, 54, 72]) grid += `<ellipse cx='${cx}' cy='${cy}' rx='${f1(ir * Math.sin(a * Math.PI / 180))}' ry='${f1(ir)}'/>`; grid += `<path d='M${cx} ${f1(cy - ir)}V${f1(cy + ir)}'/>`;
  for (const lat of [-60, -40, -20, 0, 20, 40, 60]) { const yy = cy + ir * Math.sin(lat * Math.PI / 180), rx = ir * Math.cos(lat * Math.PI / 180); grid += `<ellipse cx='${cx}' cy='${f1(yy)}' rx='${f1(rx)}' ry='${f1(rx * .16)}'/>`; }
  s += `<g fill='none' stroke='${GOLD}' stroke-width='.75' opacity='.42' transform='rotate(-23.5 ${cx} ${cy})'>${grid}</g>`;
  const r = rng(5); let dust = ''; for (let i = 0; i < 170; i++) { const [x, y] = polar(cx, cy, Math.sqrt(r()) * ir, r() * 360); dust += `M${f1(x)} ${f1(y)}h.01`; } s += `<path d='${dust}' stroke='${GOLD2}' stroke-width='1.6' stroke-linecap='round' opacity='.8'/>`;
  // the guiding star's long rays, reaching across the sky
  const sx = cx + 70 * k, sy = cy - 140 * k; let rays = ''; for (let i = 0; i < 96; i++) { const a = i * 3.75; rays += `M${P(polar(sx, sy, 46 * k, a))}L${P(polar(sx, sy, (i % 4 === 0 ? 300 : i % 2 ? 110 : 170) * k, a))}`; } s += `<path d='${rays}' stroke='${F}' stroke-width='.7' opacity='.55'/>`;
  // constellations inside the disc
  s += constellation([[cx - 150 * k, cy - 112 * k, .8], [cx - 104 * k, cy - 158 * k, 1.1], [cx - 58 * k, cy - 96 * k, .8], [cx - 118 * k, cy - 52 * k, .9]], [[0, 1], [1, 2], [2, 3], [3, 0]], { w: 1.2, dash: '2 4' });
  s += constellation([[cx + 150 * k, cy - 8 * k, .9], [cx + 194 * k, cy + 38 * k, 1.1], [cx + 138 * k, cy + 64 * k, .8]], [[0, 1], [1, 2]], { w: 1.2, dash: '2 4' });
  // horizon: engraved ground, a few pines, the fire
  const hy = cy + 128 * k, gr = rng(8); const pts = []; for (let i = 0; i <= 14; i++) pts.push([cx - ir - 10 + (ir * 2 + 20) * i / 14, hy + (i % 2 ? -18 : 6) * k * (.4 + gr() * .9) + Math.sin(i * .7) * 6 * k]);
  const land = densify(pts, false, 6), ground = poly(land.concat([[cx + ir + 30, cy + ir + 30], [cx - ir - 30, cy + ir + 30]]));
  let hatch = ''; for (let y = hy - 26 * k; y < cy + ir; y += 4.6 * k) hatch += `M${f1(cx - ir)} ${f1(y)}H${f1(cx + ir)}`;
  s += `<path d='${ground}' fill='#0a1428'/><clipPath id='${id}g'><path d='${ground}'/></clipPath><g clip-path='url(#${id}g)'><path d='${hatch}' stroke='${F}' stroke-width='.8' opacity='.72'/></g><path d='${poly(land, false)}' fill='none' stroke='${F}' stroke-width='2'/>`;
  const yAt = x => { for (let i = 1; i < land.length; i++) if (land[i][0] >= x) return land[i][1]; return hy; };
  for (const [dx, h] of [[-214, 40], [-192, 56], [-166, 44], [-24, 34], [-6, 48], [132, 52], [156, 66], [182, 46], [206, 38]]) s += goldPine(cx + dx * k, yAt(cx + dx * k) + 3, h * k);
  // the route: dots from the fire, then ember, with one lit star for the first game and empty rings for those to come
  const fx = cx - 96 * k, fy = yAt(fx) + 2; const route = densify([[fx + 26 * k, fy - 8 * k], [cx - 14 * k, cy + 88 * k], [cx + 62 * k, cy + 42 * k], [cx + 112 * k, cy - 22 * k], [cx + 124 * k, cy - 70 * k], [sx + 34 * k, sy + 42 * k]], false, 16), split = Math.round(route.length * .2);
  s += `<path d='${smooth(route.slice(0, split).filter((_, i) => i % 3 === 0))}' fill='none' stroke='${GOLD2}' stroke-width='${f1(5 * k)}' stroke-linecap='round' stroke-dasharray='0 ${f1(11 * k)}'/>`;
  s += `<path d='${smooth(route.slice(split - 1).filter((_, i) => i % 3 === 0))}' fill='none' stroke='url(#ember)' stroke-width='${f1(5 * k)}' stroke-linecap='round'/>`;
  const e = route[route.length - 1], q = route[route.length - 5], ang = Math.atan2(e[1] - q[1], e[0] - q[0]) * 180 / Math.PI; s += `<path d='M${P(polar(e[0], e[1], 15 * k, ang))}L${P(polar(e[0], e[1], 15 * k, ang + 136))}L${P(polar(e[0], e[1], 15 * k, ang - 136))}Z' fill='${EMBER}'/>`;
  const at = t => route[Math.round(t * (route.length - 1))]; const lit = at(.34);
  s += `<circle cx='${f1(lit[0])}' cy='${f1(lit[1])}' r='${f1(15 * k)}' fill='#0a1428' stroke='${F}' stroke-width='1.4'/>` + small(lit[0], lit[1], 19 * k, GOLD2);
  for (const t of [.56, .72, .86]) { const [x, y] = at(t); s += hollow(x, y, f1(8.5 * k)); }
  s += fireStamp(fx, fy, 19 * k) + bigStar(sx, sy, 31 * k, { w: 1 });
  return s + '</g>';
}
function coverFrame(W, H, m) { // the tooled border of the cover: triple fillet, a run of stars, a sun in each corner
  const rect = (i, w, d = '') => `<rect x='${i}' y='${i}' width='${W - 2 * i}' height='${H - 2 * i}' fill='none' stroke='${F}' stroke-width='${w}'${d ? ` stroke-dasharray='${d}'` : ''}/>`;
  let s = rect(m, 3) + rect(m + 7, 1) + rect(m + 34, 1.4);
  let run = ''; const step = 37; const put = (x, y) => { run += small(x, y, 5.6); };
  for (let x = m + 58; x < W - m - 46; x += step) { put(x, m + 20); put(x, H - m - 20); } for (let y = m + 58; y < H - m - 46; y += step) { put(m + 20, y); put(W - m - 20, y); }
  s += run;
  for (const [cx, cy, a] of [[m + 20, m + 20, 0], [W - m - 20, m + 20, 90], [W - m - 20, H - m - 20, 180], [m + 20, H - m - 20, 270]]) { s += `<circle cx='${cx}' cy='${cy}' r='31' fill='#0a1428'/>` + ring(cx, cy, 30, 1.6) + ring(cx, cy, 25, .8); let t = ''; for (let i = 0; i < 16; i++) t += `M${P(polar(cx, cy, 11, i * 22.5))}L${P(polar(cx, cy, i % 2 ? 19 : 23, i * 22.5))}`; s += `<path d='${t}' stroke='${F}' stroke-width='1'/><circle cx='${cx}' cy='${cy}' r='9' fill='${F}'/>`; }
  return s;
}
function hero(c) {
  const { W, H, cx, cy, R } = c; let s = `<defs>${foilDefs(W, H)}</defs>`;
  const m = c.margin; const inFrame = (x, y) => x < m + 44 || y < m + 44 || x > W - m - 44 || y > H - m - 44;
  s += field(W, H, c.field, 12, (x, y) => Math.hypot(x - cx, y - cy) < R + 12 || inFrame(x, y));
  for (const k of c.arcs || []) s += ring(cx, cy, k, 1, '2 7');
  for (const k of c.consts || []) s += constellation(k.p, k.l, { w: 1.1, dash: '2 4' });
  if (c.sun) s += sun(...c.sun); if (c.moon) s += crescent(...c.moon);
  s += dial(cx, cy, R, c);
  if (c.moons) s += moons(...c.moons);
  s += coverFrame(W, H, m);
  return svg(W, H, s);
}
const wide = {
  W: 1600, H: 840, cx: 800, cy: 420, R: 356, margin: 14, field: 560, arcs: [408, 470],
  sun: [1318, 262, 72], moon: [282, 266, 96, -24], moons: [282, 700, 13, 40],
  consts: [
    { p: [[1180, 560, 1], [1262, 620, 1.3], [1352, 586, .9], [1442, 642, 1.2], [1400, 724, .9], [1296, 720, .8]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1]] },
    { p: [[118, 470, .9], [190, 512, 1.1], [272, 492, .8], [352, 556, 1.1], [420, 508, .8]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  ],
};
const tall = {
  W: 824, H: 1120, cx: 412, cy: 560, R: 352, margin: 10, field: 280, arcs: [386],
  sun: [664, 122, 34], moon: [150, 124, 54, -24], moons: [412, 996, 11, 38],
  consts: [
    { p: [[280, 84, .9], [352, 128, 1.1], [424, 96, .8], [498, 134, .9]], l: [[0, 1], [1, 2], [2, 3]] },
  ],
};
/* ---------- pieces used down the page ---------- */
function meridianTile() { const H = 96; return svg(30, H, `<defs>${foilDefs(30, H)}</defs><path d='M15 0V${H}' stroke='${GOLD}' stroke-width='1.2'/><path d='M9 0H21M11 24H19M9 48H21M11 72H19' stroke='${GOLD}' stroke-width='1'/>`); }
function node() { return svg(56, 56, `<defs>${foilDefs(56, 56)}</defs><circle cx='28' cy='28' r='26' fill='${CLOTH}' stroke='${F}' stroke-width='1.6'/><circle cx='28' cy='28' r='21' fill='none' stroke='${F}' stroke-width='.8' stroke-dasharray='1 3.4'/><path d='${star4(28, 28, 18, 3.6)}' fill='${F}'/><path d='${star4(28, 28, 9, 2, 45)}' fill='${GOLD2}'/>`); }
function nodeSmall() { return svg(34, 34, `<defs>${foilDefs(34, 34)}</defs><circle cx='17' cy='17' r='15.6' fill='${CLOTH}' stroke='${F}' stroke-width='1.2'/><path d='${star4(17, 17, 11.5, 2.5)}' fill='${F}'/>`); }
function moonRule() { const W = 420, H = 44; return svg(W, H, `<defs>${foilDefs(W, H)}</defs><path d='M0 22H70M${W - 70} 22H${W}' stroke='${F}' stroke-width='1'/>` + moons(W / 2, 22, 11, 38)); }
function bullet() { return svg(18, 18, `<path d='${star4(9, 9, 8.6, 2)}' fill='${GOLD}'/>`); }
function corner(rot) { const S = 72; const g = `<defs>${foilDefs(S, S)}</defs><g transform='rotate(${rot} 36 36)'>`; let t = ''; for (let i = 0; i < 8; i++) { const a = i * 12.8, l = i % 2 ? 30 : 42; t += `M${P(polar(4, 4, 15, a))}L${P(polar(4, 4, l, a))}`; } return svg(S, S, g + `<path d='M4 4L19 4A15 15 0 0 1 4 19Z' fill='${F}'/><path d='${t}' stroke='${F}' stroke-width='1.1'/>` + small(52, 12, 5.8) + small(12, 52, 5.8) + '</g>'); }
function nextGame() { return svg(56, 56, `<circle cx='28' cy='28' r='25' fill='${CLOTH}' stroke='${GOLD2}' stroke-width='1.8'/><circle cx='28' cy='28' r='19' fill='none' stroke='${GOLD}' stroke-width='1' stroke-dasharray='1.4 4'/><circle cx='28' cy='28' r='4' fill='none' stroke='${GOLD2}' stroke-width='1.2'/>`); }
function dots() { return svg(12, 48, [4, 14, 24, 34, 44].map(y => `<circle cx='6' cy='${y}' r='1.7' fill='${GOLD2}'/>`).join('')); }
function orbit() { const S = 800, c = 400; let s = `<defs>${foilDefs(S, S)}</defs>`; const R = 392; let d = ''; for (let i = 0; i < 24; i++) { const [x, y] = polar(c, c, R, i * 15); d += star4(x, y, i % 2 ? 4 : 7, i % 2 ? 1 : 1.6); } return svg(S, S, s + `<path d='${d}' fill='${F}'/>`); }
function medallion() { // the ring that holds a game's icon: every game gets one
  const S = 300, c = 150; let s = `<defs>${foilDefs(S, S)}</defs>`;
  s += ring(c, c, 146, 2) + ring(c, c, 141, .8) + ticks(c, c, 126, 8, 90, .8, { every: 5, long: 1.8 }) + ring(c, c, 125, .9) + ring(c, c, 108, 1);
  for (let i = 0; i < 8; i++) { const [x, y] = polar(c, c, 116.5, i * 45 + 22.5); s += small(x, y, 5.5); }
  return svg(S, S, s);
}
function armillary() { // the About note: a small armillary sphere, the old tool for working out where you are
  const W = 320, H = 340, cx = 160, cy = 150, R = 118; let s = `<defs>${foilDefs(W, H)}</defs>`;
  const ell = (rx, ry, rot, w = 1.6, dash = '') => `<ellipse cx='${cx}' cy='${cy}' rx='${rx}' ry='${ry}' fill='none' stroke='${F}' stroke-width='${w}' transform='rotate(${rot} ${cx} ${cy})'${dash ? ` stroke-dasharray='${dash}'` : ''}/>`;
  s += `<path d='M${cx - 74} ${cy + 164}H${cx + 74}M${cx - 50} ${cy + 152}H${cx + 50}M${cx} ${cy + 152}V${cy + R + 8}' stroke='${F}' stroke-width='3' stroke-linecap='round'/>`;
  s += ring(cx, cy, R, 3) + ring(cx, cy, R - 7, .9) + ticks(cx, cy, R - 7, -5, 72, .7);
  s += ell(R - 2, 40, 0, 2.4) + ell(R - 2, 40, 58, 1.6) + ell(R - 2, 40, -58, 1.6) + ell(40, R - 2, 0, 1.6) + ell(R - 12, 26, 24, 1.6, '2 4');
  s += `<path d='M${P(polar(cx, cy, R + 22, -66))}L${P(polar(cx, cy, R + 22, 114))}' stroke='${F}' stroke-width='2'/>`;
  s += `<circle cx='${cx}' cy='${cy}' r='18' fill='${CLOTH}' stroke='${F}' stroke-width='1.6'/><path d='${star4(cx, cy, 15, 3)}' fill='${GOLD2}'/>` + small(...polar(cx, cy, R + 22, -66), 12, GOLD2);
  return svg(W, H, s);
}
function lantern() { // Say hello: a hanging lantern, the signal you leave lit for someone
  const W = 240, H = 320, cx = 120; let s = `<defs>${foilDefs(W, H)}</defs>`;
  s += `<path d='M${cx} 0V34' stroke='${F}' stroke-width='1.4' stroke-dasharray='1 3'/><circle cx='${cx}' cy='42' r='9' fill='none' stroke='${F}' stroke-width='2.4'/><path d='M${cx - 46} 92Q${cx} 28 ${cx + 46} 92Z' fill='${CLOTH}' stroke='${F}' stroke-width='2.2'/><path d='M${cx - 30} 86Q${cx} 46 ${cx + 30} 86' fill='none' stroke='${F}' stroke-width='.8'/>`;
  s += `<path d='M${cx - 54} 92H${cx + 54}L${cx + 46} 104H${cx - 46}Z' fill='${F}'/>`;
  s += `<path d='M${cx - 40} 104L${cx - 52} 228H${cx + 52}L${cx + 40} 104Z' fill='${CLOTH}' stroke='${F}' stroke-width='2'/><path d='M${cx - 14} 104L${cx - 18} 228M${cx + 14} 104L${cx + 18} 228M${cx - 47} 166H${cx + 47}' stroke='${F}' stroke-width='.9'/>`;
  const T = (dx, h, w, c, lean = 0) => { const y = 214, x = cx; return `<path d='M${f1(x + dx - w)} ${y}C${f1(x + dx - w * 1.1)} ${f1(y - h * .45)} ${f1(x + dx + lean - w * .1)} ${f1(y - h * .6)} ${f1(x + dx + lean)} ${f1(y - h)}C${f1(x + dx + lean + w * .24)} ${f1(y - h * .6)} ${f1(x + dx + w * 1.14)} ${f1(y - h * .42)} ${f1(x + dx + w)} ${y}Z' fill='${c}'/>`; };
  s += T(-10, 40, 11, COPPER, -4) + T(10, 34, 10, COPPER, 3) + T(0, 62, 15, COPPER, 1) + T(0, 36, 8, GOLD2);
  let rays = ''; for (let i = 0; i < 24; i++) { const a = i * 15; if (a > 60 && a < 120) continue; rays += `M${P(polar(cx, 176, 86, a))}L${P(polar(cx, 176, i % 2 ? 100 : 112, a))}`; } s += `<path d='${rays}' stroke='${F}' stroke-width='1' stroke-linecap='round'/>`;
  s += `<path d='M${cx - 60} 228H${cx + 60}L${cx + 50} 244H${cx - 50}Z' fill='${F}'/><path d='M${cx - 36} 244H${cx + 36}L${cx + 26} 258H${cx - 26}Z' fill='${CLOTH}' stroke='${F}' stroke-width='1.6'/>`;
  return svg(W, H, s);
}
function emblem() { const S = 96, c = 48; return svg(S, S, `<defs>${foilDefs(S, S)}</defs>` + ring(c, c, 45, 2) + ring(c, c, 40, .8) + ticks(c, c, 34, 5, 36, .7) + `<path d='${star4(c, c, 32, 5.6)}' fill='${F}'/><path d='${star4(c, c, 15, 3, 45)}' fill='${GOLD2}'/>`); }
function skyTile() { // stars that continue down every page, on a tile with nothing cut at its edges
  const r = rng(31), W = 640; let a = '', b = '', c = ''; for (let i = 0; i < 200; i++) { const x = 8 + r() * (W - 16), y = 8 + r() * (W - 16), m = r(); if (m < .7) a += `M${f1(x)} ${f1(y)}h.01`; else if (m < .95) b += `M${f1(x)} ${f1(y)}h.01`; else c += star4(x, y, 3.2 + r() * 2.5, .7); } return svg(W, W, `<path d='${a}' stroke='${GOLD}' stroke-width='1.2' stroke-linecap='round' opacity='.42'/><path d='${b}' stroke='${GOLD2}' stroke-width='1.9' stroke-linecap='round' opacity='.6'/><path d='${c}' fill='${GOLD2}' opacity='.75'/>`); }
function twinkle(seed, W, H, cx, cy, R, m) { const r = rng(seed); let d = '', n = 0, guard = 0; while (n < 30 && guard++ < 900) { const x = r() * W, y = r() * H; if (Math.hypot(x - cx, y - cy) < R + 16 || x < m + 50 || y < m + 50 || x > W - m - 50 || y > H - m - 50) continue; d += star4(x, y, 3.4 + r() * 3.4, .8); n++; } return svg(W, H, `<path d='${d}' fill='${GOLD2}'/>`); }
function footArc() { const W = 1200, H = 150, cx = 600, cy = 720; let s = `<defs>${foilDefs(W, H)}</defs>`; for (const [r, w, d] of [[640, 1.4, ''], [622, .8, ''], [600, 1, '1.4 5']]) s += `<circle cx='${cx}' cy='${cy}' r='${r}' fill='none' stroke='${F}' stroke-width='${w}'${d ? ` stroke-dasharray='${d}'` : ''}/>`; s += ticks(cx, cy, 622, 10, 400, .7, { every: 5, long: 1.7 }); let m = ''; for (let i = -6; i <= 6; i++) { const [x, y] = polar(cx, cy, 611, -90 + i * 6); m += small(x, y, 5); } return svg(W, H, s + m, `preserveAspectRatio='xMidYMin slice'`); }
function build(dir) {
  L.save(dir + '/hero-wide.svg', hero(wide)); L.save(dir + '/hero-phone.svg', hero(tall));
  const parts = { 'meridian.svg': meridianTile(), 'node-small.svg': nodeSmall(), 'moon-rule.svg': moonRule(), 'bullet.svg': bullet(), 'corner-tl.svg': corner(0), 'corner-tr.svg': corner(90), 'corner-br.svg': corner(180), 'corner-bl.svg': corner(270), 'next.svg': nextGame(), 'meridian-dots.svg': dots(), 'orbit.svg': orbit(), 'medallion.svg': medallion(), 'armillary.svg': armillary(), 'lantern.svg': lantern(), 'emblem.svg': emblem(), 'sky.svg': skyTile(), 'twinkle.svg': twinkle(3, 1600, 840, 800, 420, 356, 14), 'twinkle-phone.svg': twinkle(4, 824, 1120, 412, 560, 352, 10), 'foot-arc.svg': footArc() };
  for (const [k, v] of Object.entries(parts)) L.save(dir + '/' + k, v);
}
module.exports = { build, wide, tall, GOLD, GOLD2, CLOTH };
if (require.main === module) build(process.argv[2]);
