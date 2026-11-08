// Leviathan Keeper's poster, in the game's colours: a painted Old Marrow (made with an image tool, chosen by Ryan 2026-11-07, then cut out of
// its background with the painting's own waterfall restored) flying over drifting cloud banks, the sky turning to night as you scroll,
// teal motes, and a glow on the shell you can tap. The drawing code for the clouds, sky and band edges is below; some older drawing
// helpers (an earlier code-drawn turtle) are unused but kept for reference.
const path = require('path');
const B = path.join(__dirname, '..');
const L = require(path.join(B, 'lib')), A = require(path.join(B, 'art-poster')), T = require(path.join(B, 'art-trail2'));
const { rng, f1, P, svg, star4, poly, smooth, polar, inside, densify } = L;

const C = {
  s0: '#140e2c', s1: '#1f1744', s2: '#2f225c', s3: '#47306f', s4: '#6c4583', rose: '#a8608a', rose2: '#d88d93', gold: '#f2c48a',
  fogA: '#8d6ca8', fogB: '#715494', fogC: '#5a4383', fogD: '#463570', fogE: '#35295e', fogF: '#281f4c',
  murk0: '#1d1641', murk1: '#161034', murk2: '#100b28', murk3: '#0b071d',
  shell: '#535d74', shell2: '#3e475d', shell3: '#2c3346', shellHi: '#717d97',
  crust: '#d9cba8', crust2: '#b39462', crustDk: '#4f412f',
  moss: '#6f8e52', moss2: '#55723f', moss3: '#3f5832', moss4: '#2d4127', mossHi: '#93b166',
  skin: '#62766a', skin2: '#4a5d51', skin3: '#33433a', skinHi: '#89a28f',
  beak: '#a3a28a', beak2: '#7b7a63',
  belly: '#2b3149', belly2: '#3a4260', bellyHi: '#4a537a',
  teal: '#66e6d8', teal2: '#35b9ae', teal3: '#1f7f7a',
  amber: '#f3b04a', amber2: '#ffdc8f',
  wall: '#dccaa6', wall2: '#b39f7c', roof: '#83364b', roof2: '#5f2536',
  water: '#c98ba0', water2: '#efbcbc', fall: '#ece0ee', fall2: '#b9a8d3',
  fungus: '#c890bf', fungus2: '#9a6593', stalk: '#eadfcf', cream: '#f4e6dc', moth: '#ddcbe9',
};
const SKY = a => [[0, C.s0], [a, C.s1], [a + 70, C.s2], [a + 140, C.s3], [a + 200, C.s4], [a + 250, C.rose], [a + 290, C.rose2], [a + 318, C.gold]];
let uid = 0; const id = p => p + (++uid);

/* ---------- fog: a sea of cloud cut from paper ---------- */
function cloudTop(W, y, amp, seed, o = {}) { // the scalloped top edge of a cloud bank, as a list of bulges
  const r = rng(seed), out = []; let x = -80;
  while (x < W + 80) { const w = (o.minW || 70) + r() * ((o.maxW || 170) - (o.minW || 70)); out.push([x, y + (r() - .5) * amp * 2, w, w * (.22 + r() * .22)]); x += w; }
  return out;
}
function cloudPath(bulges, bottom) {
  let d = `M${f1(bulges[0][0])} ${f1(bottom)}L${f1(bulges[0][0])} ${f1(bulges[0][1])}`, top = `M${f1(bulges[0][0])} ${f1(bulges[0][1])}`;
  bulges.forEach(([x, y, w, h], i) => { const ny = bulges[i + 1] ? bulges[i + 1][1] : y, seg = `C${f1(x + w * .08)} ${f1(y - h)} ${f1(x + w * .92)} ${f1(ny - h)} ${f1(x + w)} ${f1(ny)}`; d += seg; top += seg; });
  const last = bulges[bulges.length - 1]; return { fill: d + `L${f1(last[0] + last[2])} ${f1(bottom)}Z`, top };
}
function curls(bulges, every, ink, k = 1, seed = 3) { const r = rng(seed); let s = ''; bulges.forEach(([x, y, w, h], i) => { if (i % every) return; const R = h * (.45 + r() * .25) * k, cx = x + w * (.3 + r() * .4), cy = y - h * .35 + R * .6; s += `<path d='${smooth(L.spiral(cx, cy, R, 1.3, 200, 1))}' fill='none' stroke='${ink}' stroke-width='${f1(Math.max(2, R * .2))}' stroke-linecap='round'/>`; }); return s; }
// wide screens: more bulges on past each side of the bank (see BLEED in art-poster.js); the first one on the right keeps the last one's height,
// so the original bank's outline doesn't move
function cloudSides(b, W, y, amp, seed, o = {}) {
  const B = A.bleed(), left = [], right = []; if (!B) return { all: b, left, right };
  const size = r => { const w = (o.minW || 70) + r() * ((o.maxW || 170) - (o.minW || 70)); return [w, w * (.22 + r() * .22)]; };
  let r = rng(A.sideSeed(seed, 7501)), x = b[0][0];
  while (x > -B - 80) { const yy = y + (r() - .5) * amp * 2, [w, h] = size(r); x -= w; left.unshift([x, yy, w, h]); }
  r = rng(A.sideSeed(seed, 7502)); const last = b[b.length - 1]; x = last[0] + last[2];
  while (x < W + B + 80) { const yy = right.length ? y + (r() - .5) * amp * 2 : last[1], [w, h] = size(r); right.push([x, yy, w, h]); x += w; }
  return { all: left.concat(b, right), left, right };
}
function cloudBank(W, y, bottom, seed, fill, o = {}) {
  const b = cloudTop(W, y, o.amp || 14, seed, o), sides = cloudSides(b, W, y, o.amp || 14, seed, o), c = cloudPath(sides.all, bottom); let s = `<path d='${c.fill}' fill='${fill}'/>`;
  if (o.shade) { const y2 = y + (o.shadeDy || 26), b2 = cloudTop(W, y2, (o.amp || 14) * .7, seed + 50, o), c2 = cloudPath(cloudSides(b2, W, y2, (o.amp || 14) * .7, seed + 50, o).all, bottom); s += `<path d='${c2.fill}' fill='${o.shade}'/>`; }
  if (o.rim) s += `<path d='${c.top}' fill='none' stroke='${o.rim}' stroke-width='${o.rimW || 3}' opacity='${o.rimOp ?? .9}'/>`;
  if (o.curl) { s += curls(b, o.every || 3, o.curl, 1, seed + 7); if (sides.left.length) s += curls(sides.left, o.every || 3, o.curl, 1, A.sideSeed(seed, 7601)) + curls(sides.right, o.every || 3, o.curl, 1, A.sideSeed(seed, 7602)); }
  return s;
}
function hangingWisps(W, y, seed, fill, o = {}) { // ragged tongues of fog hanging from the underside of the bank
  const r = rng(seed); let d = '', x = -60;
  while (x < W + 60) { const w = 50 + r() * 110, h = (o.min || 20) + r() * (o.max || 110); d += `M${f1(x)} ${f1(y)}C${f1(x + w * .1)} ${f1(y + h * .7)} ${f1(x + w * .35)} ${f1(y + h)} ${f1(x + w * .5)} ${f1(y + h)}C${f1(x + w * .65)} ${f1(y + h)} ${f1(x + w * .9)} ${f1(y + h * .6)} ${f1(x + w)} ${f1(y)}Z`; x += w * (.8 + r() * .4); }
  return `<path d='${d}' fill='${fill}'/>`;
}
function driftWisps(W, y0, y1, n, seed, fill, op) { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const x = r() * W, y = y0 + r() * (y1 - y0), w = 160 + r() * 320, h = 10 + r() * 16; s += `<path d='M${f1(x)} ${f1(y)}c${f1(w * .2)} ${f1(-h)} ${f1(w * .7)} ${f1(-h)} ${f1(w)} 0c${f1(-w * .3)} ${f1(h * .7)} ${f1(-w * .7)} ${f1(h * .7)} ${f1(-w)} 0Z' fill='${fill}' opacity='${op}'/>`; } return s; }

/* ---------- small things ---------- */
function moth(x, y, s, a = 0) { return `<g transform='translate(${f1(x)} ${f1(y)}) rotate(${a})'><ellipse cx='${f1(-s * .55)}' cy='${f1(-s * .2)}' rx='${f1(s * .62)}' ry='${f1(s * .34)}' transform='rotate(-24 ${f1(-s * .55)} ${f1(-s * .2)})' fill='${C.moth}'/><ellipse cx='${f1(s * .55)}' cy='${f1(-s * .2)}' rx='${f1(s * .62)}' ry='${f1(s * .34)}' transform='rotate(24 ${f1(s * .55)} ${f1(-s * .2)})' fill='${C.moth}'/><ellipse cx='0' cy='0' rx='${f1(s * .14)}' ry='${f1(s * .38)}' fill='${C.s1}'/><circle cx='0' cy='${f1(s * .3)}' r='${f1(s * .12)}' fill='${C.teal}'/></g>`; }
function barnacles(x, y, k, n, seed) { // a crust of barnacles: little cones, each with a dark mouth
  const r = rng(seed); let s = ''; const items = []; for (let i = 0; i < n; i++) items.push([x + (r() - .5) * 54 * k, y + (r() - .5) * 26 * k, (6 + r() * 9) * k]);
  items.sort((a, b) => a[1] - b[1]).forEach(([bx, by, z]) => { s += `<path d='M${f1(bx - z)} ${f1(by + z * .5)}L${f1(bx - z * .45)} ${f1(by - z * .55)}L${f1(bx + z * .45)} ${f1(by - z * .55)}L${f1(bx + z)} ${f1(by + z * .5)}Z' fill='${C.crust}'/><path d='M${f1(bx + z * .1)} ${f1(by - z * .55)}L${f1(bx + z * .45)} ${f1(by - z * .55)}L${f1(bx + z)} ${f1(by + z * .5)}L${f1(bx + z * .3)} ${f1(by + z * .5)}Z' fill='${C.crust2}'/><ellipse cx='${f1(bx)}' cy='${f1(by - z * .55)}' rx='${f1(z * .42)}' ry='${f1(z * .16)}' fill='${C.crustDk}'/>`; });
  return s;
}
function tree(x, y, h, seed, tones) { // a broadleaf tree: three flat clumps, lit from the right
  const r = rng(seed), R = h * .36; return `<rect x='${f1(x - h * .03)}' y='${f1(y - h * .35)}' width='${f1(h * .06)}' height='${f1(h * .35)}' fill='${C.moss4}'/><circle cx='${f1(x)}' cy='${f1(y - h * .62)}' r='${f1(R)}' fill='${tones[0]}'/><circle cx='${f1(x - R * .55)}' cy='${f1(y - h * .5)}' r='${f1(R * .72)}' fill='${tones[0]}'/><circle cx='${f1(x + R * .35)}' cy='${f1(y - h * .72)}' r='${f1(R * .62)}' fill='${tones[1]}'/><circle cx='${f1(x + R * .55)}' cy='${f1(y - h * .82)}' r='${f1(R * .3)}' fill='${tones[2]}'/>`; }
function house(x, y, w, h, k) { const s = w * .26; return `<rect x='${f1(x)}' y='${f1(y - h)}' width='${f1(w)}' height='${f1(h)}' fill='${C.wall}'/><path d='M${f1(x + w)} ${f1(y - h)}l${f1(s)} ${f1(-s * .5)}v${f1(h)}l${f1(-s)} ${f1(s * .5)}Z' fill='${C.wall2}'/><path d='M${f1(x - w * .08)} ${f1(y - h)}L${f1(x + w * .5)} ${f1(y - h - w * .52)}L${f1(x + w * 1.08)} ${f1(y - h)}Z' fill='${C.roof}'/><path d='M${f1(x + w * .5)} ${f1(y - h - w * .52)}l${f1(s)} ${f1(-s * .5)}L${f1(x + w * 1.08 + s)} ${f1(y - h - s * .5)}L${f1(x + w * 1.08)} ${f1(y - h)}Z' fill='${C.roof2}'/><rect x='${f1(x + w * .2)}' y='${f1(y - h * .66)}' width='${f1(w * .22)}' height='${f1(h * .3)}' fill='${C.amber}'/><rect x='${f1(x + w * .58)}' y='${f1(y - h * .66)}' width='${f1(w * .22)}' height='${f1(h * .3)}' fill='${C.amber2}'/>`; }
function windmill(x, y, h, k) { const t = y - h; let blades = ''; for (const a of [20, 110, 200, 290]) { const [ex, ey] = polar(x, t, h * .62, a), [lx, ly] = polar(x, t, h * .62, a + 9), [mx, my] = polar(x, t, h * .2, a + 14); blades += `<path d='M${f1(x)} ${f1(t)}L${f1(ex)} ${f1(ey)}L${f1(lx)} ${f1(ly)}L${f1(mx)} ${f1(my)}Z' fill='${C.wall}'/>`; } return `<path d='M${f1(x - h * .16)} ${f1(y)}L${f1(x - h * .08)} ${f1(t)}L${f1(x + h * .08)} ${f1(t)}L${f1(x + h * .16)} ${f1(y)}Z' fill='${C.wall2}'/><path d='M${f1(x - h * .12)} ${f1(t + 4 * k)}L${f1(x)} ${f1(t - h * .12)}L${f1(x + h * .12)} ${f1(t + 4 * k)}Z' fill='${C.roof}'/>` + blades + `<circle cx='${f1(x)}' cy='${f1(t)}' r='${f1(3 * k)}' fill='${C.roof2}'/>`; }
function mushroom(x, y, w, k) { return `<path d='M${f1(x - w * .1)} ${f1(y)}Q${f1(x - w * .14)} ${f1(y - w * .5)} ${f1(x - w * .04)} ${f1(y - w * .7)}L${f1(x + w * .08)} ${f1(y - w * .7)}Q${f1(x + w * .02)} ${f1(y - w * .4)} ${f1(x + w * .1)} ${f1(y)}Z' fill='${C.stalk}'/><path d='M${f1(x - w * .6)} ${f1(y - w * .62)}Q${f1(x)} ${f1(y - w * 1.15)} ${f1(x + w * .6)} ${f1(y - w * .62)}Q${f1(x)} ${f1(y - w * .74)} ${f1(x - w * .6)} ${f1(y - w * .62)}Z' fill='${C.fungus}'/><path d='M${f1(x - w * .1)} ${f1(y - w * .98)}Q${f1(x + w * .3)} ${f1(y - w * .94)} ${f1(x + w * .52)} ${f1(y - w * .68)}' fill='none' stroke='${C.cream}' stroke-width='${f1(2 * k)}' opacity='.6'/><path d='M${f1(x - w * .5)} ${f1(y - w * .64)}Q${f1(x)} ${f1(y - w * .72)} ${f1(x + w * .5)} ${f1(y - w * .64)}' fill='none' stroke='${C.fungus2}' stroke-width='${f1(3 * k)}'/>`; }

/* ---------- Old Marrow, flying. Origin: the middle of the shell rim. k scales the whole creature. ---------- */
function marrow(cx, cy, k, seed = 5) {
  const r = rng(seed), X = v => cx + v * k, Y = v => cy + v * k, p = (x, y) => [X(x), Y(y)], rimY = x => 18 * (x / 520) ** 2, sw = v => f1(v * k);
  let s = '';
  // far-side flippers, in shadow
  s += `<path d='${smooth([p(330, 40), p(270, 150), p(190, 300), p(110, 400), p(80, 420), p(110, 370), p(200, 220), p(260, 90)], true)}' fill='${C.skin3}'/>`;
  s += `<path d='${smooth([p(-430, 70), p(-560, 150), p(-700, 205), p(-735, 196), p(-600, 128), p(-470, 58)], true)}' fill='${C.skin3}'/>`;
  // tail
  s += `<path d='${smooth([p(-540, 40), p(-640, 72), p(-700, 100), p(-646, 96), p(-560, 74)], true)}' fill='${C.skin2}'/>`;
  // neck, coming out from under the front of the shell
  s += `<path d='${smooth([p(360, -70), p(460, -120), p(560, -160), p(640, -176), p(660, -90), p(612, -34), p(530, 20), p(440, 72), p(370, 86)], true)}' fill='${C.skin}'/>`;
  s += `<path d='${smooth([p(372, 80), p(450, 60), p(540, 16), p(620, -40), p(650, -80), p(640, -36), p(560, 30), p(460, 84)], true)}' fill='${C.skin2}'/>`;
  let folds = ''; for (let i = 0; i < 5; i++) { const x = 440 + i * 42, y = -108 - i * 14; folds += `M${P(p(x, y))}Q${P(p(x + 26, y + 60))} ${P(p(x + 4, y + 130))}`; } s += `<path d='${folds}' fill='none' stroke='${C.skin3}' stroke-width='${sw(3)}' stroke-linecap='round' opacity='.7'/>`;
  // the plastron, seen from a little below: plates, seams and glowing veins
  const plast = `M${P(p(-545, rimY(-545) + 26))}C${P(p(-430, 150))} ${P(p(-200, 196))} ${P(p(-20, 194))}C${P(p(200, 192))} ${P(p(390, 142))} ${P(p(480, rimY(480) + 26))}Z`, pc = id('pl');
  s += `<path d='${plast}' fill='${C.belly}'/><clipPath id='${pc}'><path d='${plast}'/></clipPath><g clip-path='url(#${pc})'>`;
  let seams = `M${P(p(-560, 110))}Q${P(p(-20, 170))} ${P(p(500, 100))}`; for (let i = -4; i <= 4; i++) seams += `M${P(p(i * 118, 20))}L${P(p(i * 108, 210))}`;
  s += `<path d='${seams}' fill='none' stroke='${C.belly2}' stroke-width='${sw(7)}'/>`;
  for (let i = -4; i <= 3; i++) s += `<path d='${smooth([p(i * 118 + 20, 40), p(i * 118 + 70, 48), p(i * 112 + 76, 96), p(i * 112 + 24, 100)], true)}' fill='${C.bellyHi}' opacity='.35'/>`;
  let veins = ''; for (let i = 0; i < 12; i++) { let x = -480 + i * 82 + (r() - .5) * 30, y = 40; veins += `M${P(p(x, y))}`; for (let j = 0; j < 4; j++) { x += (r() - .5) * 40; y += 34 + r() * 14; veins += `L${P(p(x, y))}`; } }
  s += `<path d='${veins}' fill='none' stroke='${C.teal2}' stroke-width='${sw(2.6)}' stroke-linejoin='round' opacity='.9'/></g>`;
  // the shell's dome, carpeted in forest
  const domeCtrl = [p(-578, rimY(-578) - 36), p(-545, -130), p(-455, -228), p(-312, -300), p(-130, -338), p(60, -346), p(232, -318), p(362, -252), p(444, -162), p(482, rimY(482) - 36)];
  const domeLine = densify(domeCtrl, false, 10), dome = domeLine.concat([p(482, rimY(482) - 30), p(-578, rimY(-578) - 30)]), dc = id('dm');
  const topAt = x => { const X0 = X(x); for (let j = 1; j < domeLine.length; j++) if (domeLine[j][0] >= X0) { const a = domeLine[j - 1], b = domeLine[j], u = (X0 - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * u; } return Y(-40); };
  s += `<path d='${poly(dome)}' fill='${C.moss3}'/><clipPath id='${dc}'><path d='${poly(dome)}'/></clipPath><g clip-path='url(#${dc})'>`;
  // lit side of the dome (the low sun is to the right), then the bare rock of the shell just above the rim
  s += `<path d='${smooth([p(-60, -360), p(240, -330), p(420, -220), p(520, -60), p(300, -90), p(120, -200)], true)}' fill='${C.moss2}'/>`;
  let strata = `<path d='M${P(p(-600, -70))}${densify([p(-600, -70), p(-300, -58), p(0, -54), p(300, -60), p(520, -76)], false, 6).map(q => 'L' + P(q)).join('')}L${P(p(520, 0))}L${P(p(-600, 0))}Z' fill='${C.shell2}'/>`;
  for (let i = 0; i < 3; i++) strata += `<path d='M${P(p(-600, -52 + i * 14))}Q${P(p(0, -40 + i * 14))} ${P(p(520, -58 + i * 14))}' fill='none' stroke='${C.shell3}' stroke-width='${sw(2)}'/>`;
  s += strata;
  // terraced fields below the village
  let terr = ''; for (let i = 0; i < 5; i++) terr += `<path d='M${P(p(-120 + i * 6, -250 + i * 20))}Q${P(p(40, -262 + i * 22))} ${P(p(190 - i * 8, -236 + i * 20))}' fill='none' stroke='${i % 2 ? C.mossHi : C.moss}' stroke-width='${sw(9)}' stroke-linecap='round'/>`; s += terr;
  const lx = -250, ly = topAt(lx) + 60 * k;
  s += `<ellipse cx='${f1(X(lx))}' cy='${f1(ly)}' rx='${sw(96)}' ry='${sw(15)}' fill='${C.water}'/><path d='M${f1(X(lx - 70))} ${f1(ly - 3 * k)}h${sw(60)}M${f1(X(lx - 10))} ${f1(ly + 4 * k)}h${sw(70)}' stroke='${C.water2}' stroke-width='${sw(2.4)}' stroke-linecap='round'/>`;
  s += `<path d='M${P([X(lx + 40), ly + 8 * k])}Q${P(p(-190, (ly - cy) / k + 70))} ${P(p(-176, -130))}T${P(p(-162, -56))}' fill='none' stroke='${C.water}' stroke-width='${sw(7)}' stroke-linecap='round'/>`;
  // forest over the rest of the dome face, back rows first
  const trees = []; for (let i = 0; i < 260; i++) { const x = -560 + r() * 1030, y = -330 + r() * 270, Xp = X(x), Yp = Y(y); if (!inside([Xp, Yp], dome) || Yp < topAt(x) + 10 * k) continue; if (x > -150 && x < 215 && y < -200) continue; if (Math.abs(x - lx) < 120 && Math.abs(Yp - ly) < 34 * k) continue; if (x > -236 && x < -128 && Yp > ly) continue; if (y > -70) continue; trees.push([Xp, Yp, x]); }
  trees.sort((a, b) => a[1] - b[1]).forEach(([Xp, Yp, x], i) => { const lit = x > 120, h = (30 + r() * 26) * k; s += r() < .45 ? A.pineTree(Xp, Yp, h * 1.3, lit ? C.moss2 : C.moss4, i, { lit: lit ? C.mossHi : C.moss3 }) : tree(Xp, Yp, h, i, lit ? [C.moss2, C.moss, C.mossHi] : [C.moss4, C.moss3, C.moss2]); });
  s += '</g>';
  // on the skyline: trees along the very top, the lake, the Homestead and a windmill
  const sky = []; for (let x = -560; x <= 470; x += 16 + r() * 18) { if (x > -150 && x < 230) continue; sky.push(x); }
  sky.forEach((x, i) => { const Xp = X(x), Yp = topAt(x) + 8 * k, h = (34 + r() * 30) * k, lit = x > 120; s += r() < .5 ? A.pineTree(Xp, Yp, h * 1.35, lit ? C.moss2 : C.moss3, 900 + i, { lit: lit ? C.mossHi : C.moss2 }) : tree(Xp, Yp, h, 900 + i, lit ? [C.moss2, C.moss, C.mossHi] : [C.moss3, C.moss2, C.moss]); });
  s += `<ellipse cx='${f1(X(0))}' cy='${f1(topAt(0) + 40 * k)}' rx='${sw(170)}' ry='${sw(40)}' fill='${C.amber}' opacity='.12'/>`;
  for (const [x, w, h, dy] of [[-118, 36, 26, 44], [-62, 42, 30, 30], [-6, 34, 24, 52], [44, 44, 32, 26], [104, 36, 26, 46]]) s += house(X(x), topAt(x + w / 2) + dy * k, w * k, h * k, k);
  s += windmill(X(172), topAt(172) + 46 * k, 64 * k, k);
  // a dotted path from the Homestead out toward the head, where the keeper stands
  let trail = ''; for (let t = 0; t <= 1; t += .045) { const x = 160 + t * 300, y = (1 - t) * (topAt(160) - cy) / k + t * (topAt(460) - cy) / k + 18 + Math.sin(t * 9) * 6; trail += `<circle cx='${f1(X(x))}' cy='${f1(Y(y))}' r='${sw(2.4)}' fill='${C.cream}'/>`; } s += trail;
  // the rim: marginal plates with growth rings and barnacle crust, teal light in the seams
  let rim = '', rseams = '';
  for (let i = 0; i < 11; i++) { const x0 = -578 + i * 96, x1 = x0 + 96, a0 = rimY(x0), a1 = rimY(x1), plate = `M${P(p(x0 + 3, -36 + a0))}L${P(p(x1 - 3, -36 + a1))}Q${P(p(x1 + 2, a1))} ${P(p(x1 - 7, 26 + a1))}L${P(p(x0 + 7, 26 + a0))}Q${P(p(x0 - 2, a0))} ${P(p(x0 + 3, -36 + a0))}Z`;
    rim += `<path d='${plate}' fill='${i % 2 ? C.shell : C.shell2}'/>`;
    const mx = (x0 + x1) / 2, my = (a0 + a1) / 2 - 4; rim += `<ellipse cx='${f1(X(mx))}' cy='${f1(Y(my))}' rx='${sw(34)}' ry='${sw(20)}' fill='none' stroke='${C.shell3}' stroke-width='${sw(2)}'/><ellipse cx='${f1(X(mx))}' cy='${f1(Y(my))}' rx='${sw(20)}' ry='${sw(11)}' fill='none' stroke='${C.shell3}' stroke-width='${sw(1.6)}'/><path d='M${P(p(x0 + 9, -29 + a0))}L${P(p(x1 - 11, -29 + a1))}' stroke='${C.shellHi}' stroke-width='${sw(3.4)}'/>`;
    if (i) rseams += `M${P(p(x0, -34 + a0))}Q${P(p(x0 + 3, a0))} ${P(p(x0, 24 + a0))}`;
  }
  s += rim + `<path d='${rseams}' fill='none' stroke='${C.teal}' stroke-width='${sw(3)}'/><path d='${rseams}' fill='none' stroke='${C.teal}' stroke-width='${sw(10)}' opacity='.15'/>`;
  // moss draped over the rim, with a few giant mushrooms on the edge
  let drip = `M${P(p(-588, -44 + rimY(-588)))}`; for (let x = -588; x <= 490; x += 20) drip += `Q${P(p(x + 10, -24 + rimY(x) + r() * 22))} ${P(p(x + 20, -44 + rimY(x + 20)))}`;
  s += `<path d='${drip}L${P(p(490, -64))}L${P(p(-588, -64))}Z' fill='${C.moss3}'/>`;
  // lantern-moss hanging from the rim and the plastron, glowing at the tips
  let hang = '', glow = ''; for (let i = 0; i < 22; i++) { const x = -540 + i * 46 + (r() - .5) * 20, top = 22 + rimY(x) + (i % 3 === 0 ? 30 + r() * 60 : 0), len = 26 + r() * 70; hang += `M${P(p(x, top))}q${sw(5)} ${sw(len * .5)} ${sw(-3)} ${sw(len)}`; glow += `<circle cx='${f1(X(x - 3))}' cy='${f1(Y(top + len))}' r='${sw(4.6)}' fill='${C.teal}'/><circle cx='${f1(X(x - 3))}' cy='${f1(Y(top + len))}' r='${sw(13)}' fill='${C.teal}' opacity='.16'/>`; }
  s += `<path d='${hang}' fill='none' stroke='${C.teal3}' stroke-width='${sw(2.4)}'/>` + glow;
  // the waterfall: the stream spills over the back edge in strands that break up as they fall
  const fx = -150, ftop = -58; // spills off the middle of the shell's side: not the tail, the head or the legs (Ryan)
  let fall = `<path d='M${P(p(fx - 14, ftop))}Q${P(p(fx - 30, ftop + 20))} ${P(p(fx - 26, ftop + 50))}L${P(p(fx + 12, ftop + 50))}Q${P(p(fx + 10, ftop + 18))} ${P(p(fx + 12, ftop))}Z' fill='${C.fall}'/>`;
  for (let i = 0; i < 6; i++) { const x0 = fx - 22 + i * 6.5, sway = (r() - .5) * 26, len = 330 + r() * 160, w = 6 + r() * 6; fall += `<path d='M${P(p(x0, ftop + 30))}Q${P(p(x0 - 10 + sway, ftop + 30 + len * .5))} ${P(p(x0 - 24 + sway * 1.6, ftop + 30 + len))}' fill='none' stroke='${i % 2 ? C.fall2 : C.fall}' stroke-width='${sw(w)}' stroke-linecap='round' stroke-dasharray='${sw(len * .46)} ${sw(8)} ${sw(len * .2)} ${sw(14)} ${sw(len * .1)} ${sw(22)} ${sw(14)} ${sw(30)}'/>`; }
  let drops = ''; for (let i = 0; i < 34; i++) drops += `<circle cx='${f1(X(fx - 60 + r() * 90))}' cy='${f1(Y(ftop + 300 + r() * 220))}' r='${sw(1.6 + r() * 3)}' fill='${C.fall}' opacity='${(.35 + r() * .55).toFixed(2)}'/>`;
  for (let i = 0; i < 4; i++) drops += `<ellipse cx='${f1(X(fx - 40 + i * 22))}' cy='${f1(Y(ftop + 470 + (i % 2) * 18))}' rx='${sw(34)}' ry='${sw(12)}' fill='${C.fogA}' opacity='.5'/>`;
  s += fall + drops;
  // near-side rear flipper
  s += `<path d='${smooth([p(-420, 66), p(-500, 102), p(-590, 146), p(-664, 190), p(-676, 214), p(-640, 214), p(-560, 184), p(-476, 128)], true)}' fill='${C.skin}'/><path d='${smooth([p(-500, 106), p(-590, 150), p(-664, 192), p(-676, 214), p(-648, 206), p(-580, 168)], true)}' fill='${C.skinHi}'/>`;
  let rscale = ''; for (let i = 0; i < 5; i++) { const t = i / 5, x = -470 - t * 170, y = 96 + t * 90; rscale += `<ellipse cx='${f1(X(x))}' cy='${f1(Y(y))}' rx='${sw(11 - t * 4)}' ry='${sw(7 - t * 2)}' transform='rotate(30 ${f1(X(x))} ${f1(Y(y))})' fill='${C.skin2}'/>`; } s += rscale;
  // the head: a big blunt head with plated scutes, a hooked beak and a glowing eye
  const head = [p(612, -150), p(660, -192), p(730, -212), p(800, -204), p(848, -176), p(880, -138), p(894, -108), p(878, -100), p(856, -86), p(806, -70), p(744, -62), p(684, -66), p(632, -86)], hc = id('hd');
  s += `<path d='${smooth(head, true)}' fill='${C.skin}'/><clipPath id='${hc}'><path d='${smooth(head, true)}'/></clipPath><g clip-path='url(#${hc})'>`;
  s += `<path d='M${P(p(600, -110))}Q${P(p(740, -86))} ${P(p(900, -120))}L${P(p(900, -40))}L${P(p(600, -40))}Z' fill='${C.skin2}'/>`;
  let plates = ''; for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { const x = 640 + i * 42 + (row % 2) * 21, y = -200 + row * 26, pts = []; for (let a = 0; a < 6; a++) pts.push(polar(X(x), Y(y), (15 - row * 2) * k, a * 60 + 30)); plates += `<path d='${poly(pts)}' fill='${row ? C.skin : C.skinHi}' stroke='${C.skin3}' stroke-width='${sw(2)}'/>`; }
  s += plates + `<path d='M${P(p(640, -196))}Q${P(p(760, -228))} ${P(p(870, -160))}' fill='none' stroke='${C.rose2}' stroke-width='${sw(4)}' opacity='.55'/></g>`;
  s += `<path d='${smooth([p(824, -156), p(866, -148), p(894, -110), p(880, -96), p(854, -112), p(830, -122)], true)}' fill='${C.beak}'/><path d='${smooth([p(816, -98), p(866, -100), p(852, -84), p(812, -78)], true)}' fill='${C.beak2}'/><path d='M${P(p(892, -106))}Q${P(p(820, -96))} ${P(p(760, -102))}' fill='none' stroke='${C.skin3}' stroke-width='${sw(3.4)}' stroke-linecap='round'/>`;
  s += `<ellipse cx='${f1(X(770))}' cy='${f1(Y(-150))}' rx='${sw(28)}' ry='${sw(19)}' fill='${C.skin3}'/><circle cx='${f1(X(772))}' cy='${f1(Y(-150))}' r='${sw(34)}' fill='${C.teal}' opacity='.18'/><circle cx='${f1(X(772))}' cy='${f1(Y(-150))}' r='${sw(13)}' fill='${C.teal}'/><circle cx='${f1(X(776))}' cy='${f1(Y(-150))}' r='${sw(5.5)}' fill='${C.s0}'/><circle cx='${f1(X(767))}' cy='${f1(Y(-155))}' r='${sw(2.6)}' fill='${C.cream}'/><path d='M${P(p(736, -170))}Q${P(p(772, -184))} ${P(p(806, -168))}' fill='none' stroke='${C.skin3}' stroke-width='${sw(4)}' stroke-linecap='round'/>`;
  let spots = ''; for (let i = 0; i < 9; i++) spots += `<circle cx='${f1(X(660 + i * 22))}' cy='${f1(Y(-84 + Math.sin(i) * 4))}' r='${sw(3.2)}' fill='${C.teal}'/>`; for (let i = 0; i < 6; i++) spots += `<circle cx='${f1(X(470 + i * 34))}' cy='${f1(Y(30 - i * 22))}' r='${sw(3.6)}' fill='${C.teal}' opacity='.85'/>`; s += spots;
  // the keeper on the head, with the only warm light
  const kx = X(744), ky = Y(-206); s += `<circle cx='${f1(kx + 13 * k)}' cy='${f1(ky - 30 * k)}' r='${sw(40)}' fill='${C.amber}' opacity='.14'/><circle cx='${f1(kx + 13 * k)}' cy='${f1(ky - 30 * k)}' r='${sw(18)}' fill='${C.amber}' opacity='.26'/>` + A.walker(kx, ky, 30 * k, C.s0) + `<path d='M${f1(kx + 9 * k)} ${f1(ky - 39 * k)}h${sw(9)}v${sw(12)}h${sw(-9)}Z' fill='${C.amber2}'/>`;
  // near-side front flipper, the big wing, sweeping down mid-stroke
  const fl = [p(330, 36), p(390, 66), p(372, 140), p(312, 246), p(220, 360), p(118, 462), p(70, 486), p(78, 452), p(166, 340), p(236, 226), p(266, 132), p(262, 70)];
  s += `<path d='${smooth(fl, true)}' fill='${C.skin}'/><path d='${smooth([p(392, 70), p(374, 142), p(316, 250), p(222, 364), p(120, 466), p(70, 486), p(100, 452), p(200, 340), p(282, 226), p(330, 132), p(350, 70)], true)}' fill='${C.skinHi}'/>`;
  let fscale = ''; for (let i = 0; i < 12; i++) { const t = i / 12, x = 352 - t * 262, y = 96 + t * 350; fscale += `<ellipse cx='${f1(X(x))}' cy='${f1(Y(y))}' rx='${sw(10 - t * 5)}' ry='${sw(6.5 - t * 3)}' transform='rotate(-52 ${f1(X(x))} ${f1(Y(y))})' fill='${C.skin2}' opacity='.8'/>`; }
  s += fscale + `<path d='M${P(p(262, 76))}Q${P(p(220, 260))} ${P(p(72, 482))}' fill='none' stroke='${C.skin3}' stroke-width='${sw(3)}' opacity='.6'/>`;
  return s;
}

/* ---------- far below: another leviathan's glow, light shafts, spores ---------- */
function deepOne(x, y, k) {
  const body = smooth([[x - 520 * k, y], [x - 300 * k, y - 70 * k], [x, y - 92 * k], [x + 320 * k, y - 60 * k], [x + 520 * k, y - 10 * k], [x + 600 * k, y - 40 * k], [x + 640 * k, y - 16 * k], [x + 600 * k, y + 10 * k], [x + 300 * k, y + 50 * k], [x - 260 * k, y + 44 * k]], true);
  let dots = ''; for (let row = 0; row < 3; row++) for (let i = 0; i < 16; i++) dots += `<circle cx='${f1(x - 420 * k + i * 56 * k)}' cy='${f1(y - 40 * k + row * 26 * k + Math.sin(i * .6) * 8 * k)}' r='${f1((3 - row * .6) * k)}' fill='${C.teal}' opacity='${.75 - row * .2}'/>`;
  const fluke = `<path d='M${f1(x - 500 * k)} ${f1(y)}L${f1(x - 640 * k)} ${f1(y - 70 * k)}L${f1(x - 600 * k)} ${f1(y)}L${f1(x - 640 * k)} ${f1(y + 60 * k)}Z' fill='#1b1544'/>`;
  return fluke + `<path d='${body}' fill='#1b1544'/><circle cx='${f1(x + 540 * k)}' cy='${f1(y - 24 * k)}' r='${f1(7 * k)}' fill='${C.teal}' opacity='.8'/>` + dots;
}
function shafts(x0, x1, y0, y1, n, seed) { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), w0 = 30 + r() * 60, w1 = w0 * (3 + r() * 2), dx = (r() - .5) * 120; s += `<path d='M${f1(x)} ${y0}h${f1(w0)}L${f1(x + w0 / 2 + w1 / 2 + dx)} ${y1}h${f1(-w1)}Z' fill='#8b6bc0' opacity='${(.06 + r() * .06).toFixed(2)}'/>`; } return s; }
function spores(W, y0, y1, n, seed) {
  let a = '', b = ''; const B = A.bleed();
  const sow = (r, count, x0, w) => { for (let i = 0; i < count; i++) { const x = x0 + r() * w, y = y0 + r() * (y1 - y0); if (r() < .75) a += `M${f1(x)} ${f1(y)}h.01`; else b += star4(x, y, 3 + r() * 3.5, .8); } };
  sow(rng(seed), n, 0, W); if (B) for (const [x0, k] of [[-B, 7701], [W, 7702]]) sow(rng(A.sideSeed(seed, k)), Math.round(n * B / W), x0, B);
  return `<path d='${a}' stroke='${C.teal}' stroke-width='4.2' stroke-linecap='round' opacity='.75'/><path d='${b}' fill='${C.teal}' opacity='.9'/>`; }
function sun(x, y, R) { return `<circle cx='${x}' cy='${y}' r='${f1(R * 2.4)}' fill='${C.rose2}' opacity='.1'/><circle cx='${x}' cy='${y}' r='${f1(R * 1.55)}' fill='${C.gold}' opacity='.16'/><circle cx='${x}' cy='${y}' r='${R}' fill='${C.cream}'/><path d='M${f1(x - R)} ${f1(y + R * .35)}h${f1(R * 2)}M${f1(x - R * .9)} ${f1(y + R * .6)}h${f1(R * 1.8)}' stroke='${C.rose2}' stroke-width='${f1(R * .1)}'/>`; }
function horizonBeast(x, y, k) { return `<path d='${smooth([[x - 170 * k, y], [x - 90 * k, y - 34 * k], [x, y - 46 * k], [x + 96 * k, y - 32 * k], [x + 156 * k, y - 8 * k], [x + 206 * k, y - 20 * k], [x + 226 * k, y - 8 * k], [x + 196 * k, y + 4 * k]], true)}' fill='${C.fogB}'/>` + [[-60, -32], [-10, -38], [40, -30], [92, -22]].map(([dx, dy]) => `<circle cx='${f1(x + dx * k)}' cy='${f1(y + dy * k)}' r='${f1(3.2 * k)}' fill='${C.teal}' opacity='.8'/>`).join(''); }

/* Round 4 (Ryan, 2026-11-07): the page keeps the site's design principle. The painted turtle (cut out of its background)
   is one layer inside the same layered, moving poster as every other page: drifting cloud banks behind and in front,
   the sky turning to night as you scroll, glowing motes, and a glow on the shell you can tap. */
function waterfall(x, y, w, toY, seed) { // the fall carries on from where the painted one fades, thinning into mist above the clouds
  const r = rng(seed), len = toY - y, id = 'wf' + seed; let s = `<defs><linearGradient id='${id}' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#eee8f8' stop-opacity='.85'/><stop offset='.55' stop-color='#d9cfee' stop-opacity='.45'/><stop offset='1' stop-color='#c9bde3' stop-opacity='0'/></linearGradient></defs>`;
  s += `<path d='M${f1(x - w * .45)} ${f1(y)}C${f1(x - w * .5)} ${f1(y + len * .4)} ${f1(x - w * .8)} ${f1(y + len * .8)} ${f1(x - w * 1.1)} ${f1(toY)}L${f1(x + w * 1.1)} ${f1(toY)}C${f1(x + w * .8)} ${f1(y + len * .8)} ${f1(x + w * .5)} ${f1(y + len * .4)} ${f1(x + w * .45)} ${f1(y)}Z' fill='url(#${id})'/>`;
  for (let i = 0; i < 4; i++) { const x0 = x - w * .3 + i * w * .2; s += `<path d='M${f1(x0)} ${f1(y)}Q${f1(x0 + (r() - .5) * w * .4)} ${f1(y + len * .5)} ${f1(x0 + (i - 1.5) * w * .35)} ${f1(toY - len * .1)}' fill='none' stroke='#f4f0fb' stroke-width='${f1(w * .1)}' stroke-linecap='round' opacity='.5'/>`; }
  for (let i = 0; i < 14; i++) s += `<circle cx='${f1(x + (r() - .5) * w * 2.6)}' cy='${f1(toY - r() * len * .35)}' r='${f1(w * (.08 + r() * .12))}' fill='#eee8f8' opacity='${(.2 + r() * .4).toFixed(2)}'/>`;
  return s;
}
function layers(c) {
  const { W, H } = c, out = {};
  const sk = T.skies(W, H, SKY(c.skyA), { star: c.sun, starN: c.starN, starH: c.skyA + 160, nightInk: '#07051a', burst: 0 });
  out.sky = sk.dusk; out.night = sk.night;
  const hz = c.skyA + 318; // the horizon, where the cloud sea begins
  let far = sun(...c.sun) + horizonBeast(...c.beast);
  far += cloudBank(W, hz - 14, hz + 160, 3, C.fogA, { amp: 8, minW: 50, maxW: 120, rim: C.gold, rimW: 2.5, rimOp: .8 });
  out.far = A.bsvg(W, H, far);
  // the cloud sea behind the turtle
  let mid = cloudBank(W, hz + 30, H + 40, 11, C.fogB, { amp: 14, rim: C.rose2, rimW: 3, rimOp: .7, shade: C.fogC, shadeDy: 34, curl: C.fogA, every: 3 });
  mid += cloudBank(W, hz + 120, H + 40, 13, C.fogD, { amp: 18, shade: C.fogE, shadeDy: 40, curl: C.fogC, every: 2 });
  out.mid = A.bsvg(W, H, mid);
  // near: the painted turtle (a picture, see rasterLayers below)
  // fore: the cloud bank in front of the turtle
  // the waterfall is the painting's own, restored into the cut-out (keeper-art/cutout-m1-fall.png); it falls into these clouds
  let fore = '';
  fore += cloudBank(W, c.fogY, H + 40, 41, C.fogC, { amp: 16, rim: C.rose2, rimW: 3, rimOp: .55, shade: C.fogD, shadeDy: 46, curl: C.fogB, every: 2 });
  fore += cloudBank(W, c.fogY + (H - c.fogY) * .45, H + 40, 43, C.fogE, { amp: 20, shade: C.fogF, shadeDy: 40, curl: C.fogD, every: 3 });
  out.fore = A.bsvg(W, H, fore);
  out.snow = A.bsvg(W, H, spores(W, c.skyA + 120, H, c.spores, 4));
  // the glow on the shell you can tap, as fractions of the poster
  const g = c.glow, gh = g.w / 2.4; out.fire = { left: (g.cx - g.w / 2) / W, top: (g.cy - gh / 2) / H, width: g.w / W };
  return out;
}
// The turtle is placed in the posters at: wide x 96 y 40 scale 1.1 (1600x820); phone x -233 y 121 scale .86 (824x720) (keeper-art/near-*.webp).
const wide = { W: 1600, H: 820, skyA: 120, starN: 170, sun: [1500, 430, 52], beast: [250, 446, .9], fogY: 600, spores: 60, fall: [735, 446, 22], glow: { cx: 800, cy: 359, w: 770 } };
const tall = { W: 824, H: 720, skyA: 150, starN: 110, sun: [764, 470, 34], beast: [96, 470, .55], fogY: 560, spores: 40, fall: [267, 438, 18], glow: { cx: 317, cy: 370, w: 602 } };
function card() { return ''; }
function edges() { const W = 1600; return { band: A.bsvg(W, 150, cloudBank(W, 92, 150, 61, '#1b1638', { amp: 14, curl: '#2c2457', every: 3 }), `preserveAspectRatio='xMidYMax slice'`), light: A.bsvg(W, 150, cloudBank(W, 92, 150, 63, '#d7e2ea', { amp: 14, curl: '#b9c8d6', every: 3 }), `preserveAspectRatio='xMidYMax slice'`) }; }
const ART = path.join(__dirname, 'leviathan-keeper');


module.exports = {
  C, layers, wide, tall, card, edges,
  rasterLayers: { near: { wide: path.join(ART, 'near-wide.webp'), phone: path.join(ART, 'near-phone.webp') } },
  // made by leviathan-keeper-raster.js from the 4x painting; each picture also has -2x and -3x sizes beside it
  cardRaster: { file: path.join(ART, 'card.jpg'), file2x: path.join(ART, 'card-2x.jpg'), w: 1280, h: 536 },
  // the back clouds lag behind as you scroll, the turtle and the front clouds travel with the page, the motes drift up
  speeds: { far: .24, mid: .14, near: 0, fore: 0, snow: -.1 },
  // Old Marrow bobs gently as it flies; its shell glows, and tapping the glow brightens it (still, with reduced motion)
  css: `.page-leviathan-keeper .l-near img { animation: marrow-drift 6s ease-in-out infinite alternate; }
@keyframes marrow-drift { from { transform: translate3d(0, -.6%, 0); } to { transform: translate3d(0, .6%, 0); } }
.page-game .poster .glow-spot { position: absolute; z-index: 4; display: block; aspect-ratio: 2.4 / 1; left: var(--fx-p); top: var(--fy-p); width: var(--fw-p); }
@media ${T.WIDE} { .page-game .poster .glow-spot { left: calc(50% + (var(--fx-w) - .5) * var(--art-w)); top: calc(var(--fy-w) * 100%); width: calc(var(--fw-w) * var(--art-w)); } }
/* the paper grain is for the printed-ink layers; the painting, and the clouds and motes in front of it, sit above it, so the painting stays clear */
.page-leviathan-keeper .poster .l-near, .page-leviathan-keeper .poster .l-near ~ .layer { z-index: 4; }
.page-leviathan-keeper .poster .glow-spot { z-index: 5; }
button.glow-spot { --spark-reach: 95; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; border-radius: 50%; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.glow-spot::before { content: ''; position: absolute; inset: 18% 12%; border-radius: 50%; background: radial-gradient(closest-side, rgba(102, 230, 216, .42), rgba(102, 230, 216, .12) 60%, transparent); mix-blend-mode: screen; opacity: .35; animation: breathe 3.2s ease-in-out infinite alternate; pointer-events: none; }
@keyframes breathe { to { opacity: .8; } }
.glow-spot.flare::before { animation: heal .9s cubic-bezier(.2, .8, .3, 1); }
@keyframes heal { 30% { opacity: 1; transform: scale(1.35); } }
.glow-spot.glow::before { opacity: 1; }`,
};
