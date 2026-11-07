// Concept A, The Sea Chart: every piece of engraved art for the sheet. White knocks out to the paper (the art is laid over it with "multiply").
const L = require('./lib');
const { rng, f1, polar, P, font, textPath, smooth, frac, poly, inside, along, densify, spiral, svg, star4 } = L;

const INK = '#2a1b10', RED = '#a8341a', BLUE = '#27506f', GREEN = '#4f7a62', GOLD = '#c9932c', WASH = '#d8c084', PAPER = '#fff';
const ITAL = () => font('im-fell-double-pica', 'latin-400-italic'), ROMAN = () => font('im-fell-double-pica', 'latin-400-normal'), SC = () => font('im-fell-english-sc', 'latin-400-normal');

/* A strap: the double-outlined band that engravers curl into scrollwork, with hatching down one side. */
function strap(d, w, o = {}) {
  const ink = o.ink || INK;
  return `<path d='${d}' fill='none' stroke='${ink}' stroke-width='${f1(w + 1.5)}' stroke-linecap='round' stroke-linejoin='round'/>` +
    `<path d='${d}' fill='none' stroke='${o.fill || PAPER}' stroke-width='${f1(w)}' stroke-linecap='round' stroke-linejoin='round'/>` +
    (o.hatch === false ? '' : `<path d='${d}' fill='none' stroke='${ink}' stroke-width='${f1(w * .42)}' stroke-dasharray='.8 1.7' transform='translate(${f1(w * .2)} ${f1(w * .2)})' opacity='.8'/>`);
}
function leaf(x, y, len, ang, wid = .32) { // one acanthus leaf with a centre vein
  const tip = polar(x, y, len, ang), a = polar(x, y, len * .5, ang - 90 * wid * 1.5), b = polar(x, y, len * .5, ang + 90 * wid * 1.5);
  const a2 = polar(x, y, len * .92, ang - 12), b2 = polar(x, y, len * .92, ang + 12);
  return `<path d='M${P([x, y])}C${P(a)} ${P(a2)} ${P(tip)}C${P(b2)} ${P(b)} ${P([x, y])}Z' fill='${PAPER}' stroke='${INK}' stroke-width='1'/><path d='M${P([x, y])}L${P(polar(x, y, len * .8, ang))}' stroke='${INK}' stroke-width='.6'/>`;
}
function flame(x, y, s, o = {}) { // three tongues of fire, drawn like a heraldic lily
  const out = `M${P([x, y])}C${P([x - s * .5, y - s * .1])} ${P([x - s * .46, y - s * .46])} ${P([x - s * .14, y - s * .72])}C${P([x - s * .2, y - s * .52])} ${P([x - s * .08, y - s * .46])} ${P([x - s * .02, y - s * .5])}C${P([x - s * .14, y - s * .78])} ${P([x + s * .02, y - s * .98])} ${P([x + s * .08, y - s * 1.2])}C${P([x + s * .12, y - s * .92])} ${P([x + s * .3, y - s * .82])} ${P([x + s * .22, y - s * .5])}C${P([x + s * .3, y - s * .56])} ${P([x + s * .36, y - s * .62])} ${P([x + s * .34, y - s * .72])}C${P([x + s * .58, y - s * .44])} ${P([x + s * .46, y - s * .08])} ${P([x, y])}Z`;
  const inner = `M${P([x, y - s * .06])}C${P([x - s * .22, y - s * .12])} ${P([x - s * .18, y - s * .36])} ${P([x + s * .02, y - s * .62])}C${P([x + s * .22, y - s * .36])} ${P([x + s * .2, y - s * .12])} ${P([x, y - s * .06])}Z`;
  return `<path d='${out}' fill='${o.fill || RED}' stroke='${INK}' stroke-width='${o.sw || 1.1}' stroke-linejoin='round'/><path d='${inner}' fill='${o.core || GOLD}' stroke='${INK}' stroke-width='${(o.sw || 1.1) * .55}'/>`;
}
/* The compass rose: 32 points, each split into a dark and a light half. The north mark is a small flame, not the usual lily. */
function rose(cx, cy, R, o = {}) {
  let s = '';
  const kite = (deg, len, half, dark, sw = .9) => {
    const tip = polar(cx, cy, len, deg), l = polar(cx, cy, half, deg - 90 + 12), r = polar(cx, cy, half, deg + 90 - 12), hub = [cx, cy];
    return `<path d='M${P(hub)}L${P(l)}L${P(tip)}Z' fill='${PAPER}' stroke='${INK}' stroke-width='${sw}' stroke-linejoin='round'/><path d='M${P(hub)}L${P(r)}L${P(tip)}Z' fill='${dark}' stroke='${INK}' stroke-width='${sw}' stroke-linejoin='round'/>`;
  };
  // rings
  const rO = R * 1.2, rM = R * 1.13, rI = R * 1.07;
  s += `<circle cx='${cx}' cy='${cy}' r='${f1(rO + 6)}' fill='${PAPER}'/>`;
  s += [rO, rO - 1.6, rM, rI].map((r, i) => `<circle cx='${cx}' cy='${cy}' r='${f1(r)}' fill='none' stroke='${INK}' stroke-width='${i === 0 ? 1.8 : .8}'/>`).join('');
  let segs = ''; for (let i = 0; i < 64; i += 2) { const a = i * 5.625, p1 = polar(cx, cy, rI, a), p2 = polar(cx, cy, rM, a), p3 = polar(cx, cy, rM, a + 5.625), p4 = polar(cx, cy, rI, a + 5.625); segs += `M${P(p1)}L${P(p2)}A${f1(rM)} ${f1(rM)} 0 0 1 ${P(p3)}L${P(p4)}A${f1(rI)} ${f1(rI)} 0 0 0 ${P(p1)}Z`; }
  s += `<path d='${segs}' fill='${INK}'/>`;
  let ticks = ''; for (let i = 0; i < 360; i += 2.8125) { const long = (i / 2.8125) % 4 === 0; ticks += `M${P(polar(cx, cy, rM + .8, i))}L${P(polar(cx, cy, rM + (long ? (rO - rM) * .62 : (rO - rM) * .34), i))}`; }
  s += `<path d='${ticks}' stroke='${INK}' stroke-width='.7'/>`;
  // inner disc with fine rays
  let rays = ''; for (let i = 0; i < 128; i++) { const a = i * 2.8125; rays += `M${P(polar(cx, cy, R * .3, a))}L${P(polar(cx, cy, R * (i % 2 ? .94 : 1.02), a))}`; }
  s += `<path d='${rays}' stroke='${INK}' stroke-width='.35' opacity='.55'/>`;
  // points, back to front
  for (let i = 0; i < 32; i++) if (i % 2 === 1) s += kite(i * 11.25 - 90, R * .6, R * .035, GOLD, .7);
  for (let i = 0; i < 32; i++) if (i % 4 === 2) s += kite(i * 11.25 - 90, R * .76, R * .065, GREEN);
  for (let i = 0; i < 32; i++) if (i % 8 === 4) s += kite(i * 11.25 - 90, R * .9, R * .1, BLUE);
  for (let i = 0; i < 32; i++) if (i % 8 === 0) s += kite(i * 11.25 - 90, R * 1.05, R * .13, RED, 1);
  // centre boss
  s += `<circle cx='${cx}' cy='${cy}' r='${f1(R * .085)}' fill='${PAPER}' stroke='${INK}' stroke-width='1.2'/><circle cx='${cx}' cy='${cy}' r='${f1(R * .05)}' fill='${GOLD}' stroke='${INK}' stroke-width='.8'/><path d='${star4(cx, cy, R * .042, R * .012)}' fill='${INK}'/>`;
  // north flame and the other three marks
  s += flame(cx, cy - rO + 8, R * .3);
  for (const a of [0, 90, 180]) { const [x, y] = polar(cx, cy, rO + R * .07, a); s += `<path d='${star4(x, y, R * .085, R * .024, 45 + a)}' fill='${INK}'/>`; }
  return s;
}
/* The net of wind lines that fills an old portolan chart: black, green and red by long tradition. */
function rhumbs(cx, cy, R, W, H, node = 16) {
  const buckets = { [INK]: '', [GREEN]: '', [RED]: '' }, far = W + H;
  const nodes = [[cx, cy]]; for (let i = 0; i < node; i++) nodes.push(polar(cx, cy, R, i * 360 / node));
  nodes.forEach((n, ni) => { for (let k = 0; k < 16; k++) { const col = k % 4 === 0 ? INK : k % 2 === 0 ? GREEN : RED; if (ni && (ni + k) % 2) continue; const e = polar(n[0], n[1], far, k * 22.5); buckets[col] += `M${P(n)}L${P(e)}`; } });
  return `<g fill='none' stroke-width='.6' opacity='.34'>` + Object.entries(buckets).map(([c, d]) => `<path d='${d}' stroke='${c}'/>`).join('') + '</g>';
}
function hill(x, y, s, r) { // a "molehill" mountain, lit from the left, hatched down its shaded side
  const h = s * (.8 + r() * .5), w = s * (.95 + r() * .35), top = [x + (r() - .5) * w * .12, y - h], lean = (r() - .5) * w * .1;
  const L0 = [x - w / 2, y], R0 = [x + w / 2, y], cl = [[x - w * .28, y - h * .4], [top[0] - w * .1, y - h * .82]], cr = [[top[0] + w * .1, y - h * .8], [x + w * .3, y - h * .34]];
  const d = `M${P(L0)}C${P(cl[0])} ${P(cl[1])} ${P(top)}C${P(cr[0])} ${P(cr[1])} ${P(R0)}`;
  const bez = (t, a, b, c, e) => [0, 1].map(k => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * e[k]);
  const ridge = t => [top[0] + lean * Math.sin(t * 3) + (x + w * .06 - top[0]) * t, top[1] + h * .96 * t];
  let hatch = ''; const n = Math.max(6, Math.round(s / 2.6));
  for (let i = 1; i < n; i++) { const t = i / n, e = bez(t, top, cr[0], cr[1], R0), m = ridge(t * .94); hatch += `M${P(e)}Q${P([(e[0] + m[0]) / 2, (e[1] + m[1]) / 2 + 1.2])} ${P(m)}`; }
  let ridgeD = `M${P(top)}`; for (let i = 1; i <= 8; i++) ridgeD += `L${P(ridge(i / 8 * .9))}`;
  const ground = `M${f1(x - w * .6)} ${f1(y + 1.2)}h${f1(w * .3)}M${f1(x + w * .1)} ${f1(y + 2)}h${f1(w * .55)}M${f1(x + w * .36)} ${f1(y + 4)}h${f1(w * .3)}`;
  return `<path d='${d}Z' fill='${PAPER}'/><path d='${d}Z' fill='${WASH}' opacity='.28'/><path d='${hatch}' fill='none' stroke='${INK}' stroke-width='.55'/><path d='${ridgeD}' fill='none' stroke='${INK}' stroke-width='.7'/><path d='${d}' fill='none' stroke='${INK}' stroke-width='1.15' stroke-linecap='round'/><path d='${ground}' stroke='${INK}' stroke-width='.6' opacity='.7'/>`;
}
function pine(x, y, s) { return `<path d='M${f1(x)} ${f1(y)}V${f1(y - s)}M${f1(x - s * .34)} ${f1(y - s * .22)}L${f1(x)} ${f1(y - s * .62)}L${f1(x + s * .34)} ${f1(y - s * .22)}M${f1(x - s * .24)} ${f1(y - s * .52)}L${f1(x)} ${f1(y - s * .92)}L${f1(x + s * .24)} ${f1(y - s * .52)}' fill='none' stroke='${INK}' stroke-width='.8' stroke-linecap='round' stroke-linejoin='round'/>`; }
function land(ctrl, seed, W, H, o = {}) {
  const r = rng(seed); const coast = frac(densify(ctrl, !!o.closed, 3), 4, o.rough || .34, r); const closed = o.closed ? coast : coast.concat(o.tail || [[-40, H + 40]]);
  const d = poly(closed), id = 'L' + seed; let s = `<defs><path id='${id}p' d='${d}'/></defs>`; const use = attrs => `<use href='#${id}p' ${attrs}/>`;
  for (const [w, op] of [[74, .15], [58, .22], [44, .3], [32, .4], [21, .55], [11, .8]]) s += use(`fill='none' stroke='${BLUE}' stroke-width='${w + 1}' opacity='${op}' stroke-linejoin='round'`) + use(`fill='none' stroke='${PAPER}' stroke-width='${w}' stroke-linejoin='round'`);
  s += `<clipPath id='${id}'><use href='#${id}p'/></clipPath>` + use(`fill='${PAPER}'`) + use(`fill='${WASH}' opacity='.5'`);
  s += `<g clip-path='url(#${id})'>` + use(`fill='none' stroke='${GREEN}' stroke-width='22' opacity='.3'`) + use(`fill='none' stroke='${GREEN}' stroke-width='9' opacity='.42'`) + '</g>';
  s += use(`fill='none' stroke='${INK}' stroke-width='1.5' stroke-linejoin='round'`);
  // sand: stippling just off the shore
  let dots = ''; for (let i = 0; i < coast.length; i += 2) { if (r() < .5) continue; const p = coast[i], q = coast[Math.min(coast.length - 1, i + 1)], nx = -(q[1] - p[1]), ny = q[0] - p[0], l = Math.hypot(nx, ny) || 1, off = (3 + r() * 9) * (o.flip ? -1 : 1); dots += `<circle cx='${f1(p[0] + nx / l * off)}' cy='${f1(p[1] + ny / l * off)}' r='.75'/>`; }
  s += `<g fill='${INK}' opacity='.5'>${dots}</g>`;
  return { svg: s, coast: closed, r };
}
function dress(area, n, r, box, o = {}) { // ranges of hills along a few spines, pines scattered round them, far ones drawn first
  const ok = (x, y) => inside([x, y + 6], area) && inside([x - 22, y], area) && inside([x + 22, y], area) && !(o.avoid || []).some(a => Math.hypot(a[0] - x, a[1] - y) < a[2]);
  const items = [], size = o.size || 30; const spines = o.spines || [[[box[0], box[1]], [box[2], box[3]]]];
  for (const sp of spines) { const line = densify(sp, false, 12); for (let i = 0; i < line.length; i += 1) { const p = line[i]; if (r() < .46) continue; const x = p[0] + (r() - .5) * size * 1.5, y = p[1] + (r() - .5) * size * .9; if (ok(x, y)) items.push([x, y, 'h', 1 - Math.abs(i / line.length - .5) * .9]); } }
  let guard = 0, pines = 0; while (pines < n && guard++ < 3000) { const x = box[0] + r() * (box[2] - box[0]), y = box[1] + r() * (box[3] - box[1]); if (!ok(x, y) || items.some(a => a[2] === 'h' && Math.abs(a[0] - x) < size * .62 && a[1] > y - 4 && a[1] < y + size * .5)) continue; const n2 = 1 + Math.floor(r() * 3); for (let k = 0; k < n2; k++) { items.push([x + k * 9 - 6, y + (k % 2) * 4, 'p']); pines++; } }
  return items.sort((a, b) => a[1] - b[1]).map(([x, y, t, big]) => t === 'h' ? hill(x, y, size * (.72 + r() * .5 + big * .55), r) : pine(x, y, 11 + r() * 8)).join('');
}
function campfire(x, y, s) {
  let rays = ''; for (let i = 0; i < 14; i++) { const a = -170 + i * (160 / 13), l = (i % 2 ? .95 : 1.3) * s; rays += `M${P(polar(x, y - s * .6, s * .86, a))}L${P(polar(x, y - s * .6, s * .86 + l * .5, a))}`; }
  const log = (a, b) => `<path d='M${P(a)}L${P(b)}' stroke='${INK}' stroke-width='${f1(s * .2)}' stroke-linecap='round'/><path d='M${P(a)}L${P(b)}' stroke='${PAPER}' stroke-width='${f1(s * .1)}' stroke-linecap='round'/>`;
  return `<ellipse cx='${x}' cy='${y}' rx='${f1(s * 1.1)}' ry='${f1(s * .24)}' fill='${INK}' opacity='.35'/><path d='${rays}' stroke='${RED}' stroke-width='1' stroke-linecap='round'/>` +
    flame(x, y - s * .02, s * .95) + log([x - s * .62, y + s * .06], [x + s * .55, y - s * .14]) + log([x + s * .62, y + s * .06], [x - s * .55, y - s * .14]);
}
function guideStar(x, y, R) {
  let s = ''; const k = (deg, len, half, dark) => { const tip = polar(x, y, len, deg), l = polar(x, y, half, deg - 78), r = polar(x, y, half, deg + 78); return `<path d='M${x} ${y}L${P(l)}L${P(tip)}Z' fill='${PAPER}' stroke='${INK}' stroke-width='.9'/><path d='M${x} ${y}L${P(r)}L${P(tip)}Z' fill='${dark}' stroke='${INK}' stroke-width='.9'/>`; };
  let rays = ''; for (let i = 0; i < 48; i++) { const a = i * 7.5, l = i % 6 === 0 ? 1.34 : i % 2 ? .78 : .98; rays += `M${P(polar(x, y, R * .36, a))}L${P(polar(x, y, R * l, a))}`; }
  s += `<circle cx='${x}' cy='${y}' r='${f1(R * 1.06)}' fill='${PAPER}'/><path d='${rays}' stroke='${INK}' stroke-width='.5' opacity='.7'/>`;
  for (const a of [45, 135, 225, 315]) s += k(a, R * .62, R * .1, GOLD);
  for (const a of [0, 90, 180, 270]) s += k(a, R * 1.12, R * .15, RED);
  return s + `<circle cx='${x}' cy='${y}' r='${f1(R * .09)}' fill='${GOLD}' stroke='${INK}' stroke-width='.9'/>`;
}
/* A three-masted ship, side on, sails full. */
function ship(x, y, s, o = {}) {
  const X = v => f1(x + v * s), Y = v => f1(y + v * s); let g = '';
  const sail = (cx, top, w, h, b = 6) => {
    const l = cx - w / 2, r = cx + w / 2, d = `M${X(l)} ${Y(top)}Q${X(cx)} ${Y(top - 2)} ${X(r)} ${Y(top)}Q${X(r + b)} ${Y(top + h * .55)} ${X(r - 2)} ${Y(top + h)}Q${X(cx + b * .6)} ${Y(top + h - 5)} ${X(l + 2)} ${Y(top + h)}Q${X(l + b)} ${Y(top + h * .55)} ${X(l)} ${Y(top)}Z`;
    let hatch = ''; for (let i = 0; i < 5; i++) { const t = .56 + i * .1, hx = l + w * t; hatch += `M${X(hx)} ${Y(top + 1.5)}Q${X(hx + b * .9)} ${Y(top + h * .5)} ${X(hx - .5)} ${Y(top + h - 3.2)}`; }
    return `<path d='${d}' fill='${PAPER}' stroke='${INK}' stroke-width='1.1' stroke-linejoin='round'/><path d='${hatch}' fill='none' stroke='${INK}' stroke-width='.55'/><path d='M${X(l - 2)} ${Y(top)}L${X(r + 2)} ${Y(top)}' stroke='${INK}' stroke-width='1.4'/>`;
  };
  const masts = [[34, 8], [66, -6], [96, 12]];
  g += `<path d='M${X(10)} ${Y(66)}L${X(34)} ${Y(8)}L${X(66)} ${Y(-6)}L${X(96)} ${Y(12)}L${X(140)} ${Y(52)}M${X(34)} ${Y(8)}L${X(62)} ${Y(66)}M${X(66)} ${Y(-6)}L${X(92)} ${Y(66)}' stroke='${INK}' stroke-width='.45' fill='none'/>`;
  for (const [mx, top] of masts) g += `<path d='M${X(mx)} ${Y(top - 8)}L${X(mx)} ${Y(70)}' stroke='${INK}' stroke-width='1.5'/>`;
  g += sail(34, 34, 26, 26) + sail(34, 16, 19, 16, 5);
  g += sail(66, 34, 32, 28) + sail(66, 13, 25, 19, 5) + sail(66, -2, 15, 11, 3);
  g += sail(96, 36, 25, 24) + sail(96, 19, 18, 15, 5);
  g += `<path d='M${X(34)} ${Y(1)}l-8 2.2l1.4 2.1l-1.4 2.1l8 -1.2z' fill='${RED}' stroke='${INK}' stroke-width='.6'/><path d='M${X(66)} ${Y(-14)}l-11 2.6l2 2.4l-2 2.4l11 -1.4z' fill='${RED}' stroke='${INK}' stroke-width='.7'/><path d='M${X(96)} ${Y(4)}l-8 2.2l1.4 2.1l-1.4 2.1l8 -1.2z' fill='${RED}' stroke='${INK}' stroke-width='.6'/>`;
  const hull = `M${X(6)} ${Y(54)}L${X(26)} ${Y(55)}L${X(29)} ${Y(61)}L${X(104)} ${Y(62)}C${X(116)} ${Y(61)} ${X(124)} ${Y(57)} ${X(130)} ${Y(51)}L${X(134)} ${Y(53)}C${X(128)} ${Y(66)} ${X(118)} ${Y(82)} ${X(102)} ${Y(84)}L${X(30)} ${Y(84)}C${X(18)} ${Y(82)} ${X(10)} ${Y(70)} ${X(6)} ${Y(54)}Z`;
  g += `<path d='${hull}' fill='${PAPER}' stroke='${INK}' stroke-width='1.4' stroke-linejoin='round'/>`;
  let plank = ''; for (let i = 0; i < 4; i++) plank += `M${X(14 + i)} ${Y(66 + i * 4.4)}C${X(50)} ${Y(70 + i * 4)} ${X(90)} ${Y(70 + i * 4)} ${X(124 - i * 4)} ${Y(61 + i * 5)}`;
  g += `<path d='${plank}' fill='none' stroke='${INK}' stroke-width='.6'/>`;
  let ports = ''; for (let i = 0; i < 8; i++) ports += `<rect x='${X(32 + i * 10)}' y='${Y(69.5)}' width='${f1(3.4 * s)}' height='${f1(3 * s)}' fill='${INK}'/>`;
  g += ports + `<path d='M${X(10)} ${Y(58)}V${Y(62)}M${X(15)} ${Y(58)}V${Y(64)}M${X(20)} ${Y(58)}V${Y(64)}' stroke='${INK}' stroke-width='.7'/>`;
  let waves = ''; for (let i = 0; i < 9; i++) { const wx = -8 + i * 18, wy = 86 + (i % 2) * 2.4; waves += `M${X(wx)} ${Y(wy)}q${f1(4 * s)} ${f1(-4.5 * s)} ${f1(9 * s)} 0q${f1(4 * s)} ${f1(-4.5 * s)} ${f1(9 * s)} 0`; }
  return `<g>${g}<path d='${waves}' fill='none' stroke='${INK}' stroke-width='.9' stroke-linecap='round'/></g>`;
}
/* A small sea serpent: three coils and a raised head, for the part of the sheet nobody has sailed yet. */
function serpent(x, y, s) {
  const X = v => f1(x + v * s), Y = v => f1(y + v * s); let g = '';
  const coil = (cx, w, h) => { const d = `M${X(cx - w / 2)} ${Y(0)}C${X(cx - w * .5)} ${Y(-h)} ${X(cx + w * .5)} ${Y(-h)} ${X(cx + w / 2)} ${Y(0)}`; return `<path d='${d}' fill='none' stroke='${INK}' stroke-width='${f1(13 * s)}' stroke-linecap='butt'/><path d='${d}' fill='none' stroke='${PAPER}' stroke-width='${f1(11 * s)}'/><path d='${d}' fill='none' stroke='${GREEN}' stroke-width='${f1(6.6 * s)}' opacity='.75'/><path d='${d}' fill='none' stroke='${INK}' stroke-width='${f1(7 * s)}' stroke-dasharray='1 2.4' opacity='.8'/>`; };
  g += coil(96, 34, 36) + coil(58, 38, 44) + coil(19, 30, 32);
  const neck = `M${X(-14)} ${Y(0)}C${X(-14)} ${Y(-22)} ${X(-26)} ${Y(-32)} ${X(-22)} ${Y(-50)}C${X(-19)} ${Y(-64)} ${X(-34)} ${Y(-68)} ${X(-44)} ${Y(-63)}`;
  g += `<path d='${neck}' fill='none' stroke='${INK}' stroke-width='${f1(13 * s)}' stroke-linecap='round'/><path d='${neck}' fill='none' stroke='${PAPER}' stroke-width='${f1(11 * s)}' stroke-linecap='round'/><path d='${neck}' fill='none' stroke='${GREEN}' stroke-width='${f1(6.6 * s)}' opacity='.75'/><path d='${neck}' fill='none' stroke='${INK}' stroke-width='${f1(7 * s)}' stroke-dasharray='1 2.4' opacity='.8'/>`;
  const head = `M${X(-34)} ${Y(-74)}C${X(-44)} ${Y(-77)} ${X(-58)} ${Y(-74)} ${X(-68)} ${Y(-66)}L${X(-56)} ${Y(-63)}L${X(-68)} ${Y(-58)}C${X(-58)} ${Y(-53)} ${X(-44)} ${Y(-53)} ${X(-36)} ${Y(-56)}C${X(-28)} ${Y(-60)} ${X(-28)} ${Y(-70)} ${X(-34)} ${Y(-74)}Z`;
  g += `<path d='${head}' fill='${PAPER}' stroke='${INK}' stroke-width='1.3' stroke-linejoin='round'/><circle cx='${X(-46)}' cy='${Y(-68)}' r='${f1(1.9 * s)}' fill='${INK}'/><path d='M${X(-68)} ${Y(-63)}l${f1(-8 * s)} ${f1(-2 * s)}m${f1(8 * s)} ${f1(2 * s)}l${f1(-7 * s)} ${f1(3 * s)}' stroke='${RED}' stroke-width='1' fill='none'/>`;
  let fin = ''; for (let i = 0; i < 4; i++) fin += `M${X(-30 + i * 3)} ${Y(-75 + i * 5)}l${f1(7 * s)} ${f1(-6 * s)}l${f1(.5 * s)} ${f1(6.5 * s)}`;
  g += `<path d='${fin}' fill='${PAPER}' stroke='${INK}' stroke-width='.8' stroke-linejoin='round'/>`;
  let waves = ''; for (let i = 0; i < 11; i++) { const wx = -34 + i * 15, wy = (i % 2) * 2.5 + 1; waves += `M${X(wx)} ${Y(wy)}q${f1(3.6 * s)} ${f1(-4 * s)} ${f1(7.4 * s)} 0q${f1(3.6 * s)} ${f1(-4 * s)} ${f1(7.4 * s)} 0`; }
  return g + `<path d='${waves}' fill='none' stroke='${INK}' stroke-width='.9' stroke-linecap='round'/>`;
}
function seaMarks(W, H, n, seed, avoid) { // little wave ticks and depth soundings scattered over open water
  const r = rng(seed), digits = font('im-fell-english', 'latin-400-normal'); let waves = '', sound = '', guard = 0, placed = 0; const ok = (x, y) => !avoid.some(a => a.length === 3 ? Math.hypot(a[0] - x, a[1] - y) < a[2] : inside([x, y], a));
  const defs = [...'0123456789'].map(n => `<path id='n${n}' d='${textPath(digits, n, 12.5, 0, 0)}'/>`).join('');
  while (placed < n && guard++ < 5000) {
    const x = r() * W, y = r() * H; if (!ok(x, y)) continue; placed++;
    if (r() < .55) { const w = 7 + r() * 7; waves += `M${f1(x)} ${f1(y)}q${f1(w / 2)} -3.6 ${f1(w)} 0q${f1(w / 2)} -3.6 ${f1(w)} 0`; }
    else { const str = String(Math.floor(4 + r() * 96)); [...str].forEach((c, i) => { sound += `<use href='#n${c}' x='${f1(x + i * 6.6 - str.length * 3.3)}' y='${f1(y)}'/>`; }); }
  }
  return `<defs>${defs}</defs><path d='${waves}' fill='none' stroke='${BLUE}' stroke-width='.8' opacity='.62' stroke-linecap='round'/><g fill='${INK}' opacity='.5'>${sound}</g>`;
}
/* The title cartouche: a framed plate with curled strapwork, flames on the crest, and a ribbon carrying the last word. */
function cartouche(cx, cy, w, h, o = {}) {
  const k = o.scale || 1, hw = w / 2, hh = h / 2; let s = '';
  // the plate
  const plate = `M${cx - hw + 34 * k} ${cy - hh}Q${cx} ${cy - hh - 16 * k} ${cx + hw - 34 * k} ${cy - hh}Q${cx + hw + 8 * k} ${cy} ${cx + hw - 34 * k} ${cy + hh}Q${cx} ${cy + hh + 16 * k} ${cx - hw + 34 * k} ${cy + hh}Q${cx - hw - 8 * k} ${cy} ${cx - hw + 34 * k} ${cy - hh}Z`;
  const mirrors = [[1, 1], [-1, 1], [1, -1], [-1, -1]], mir = (p, m) => [cx + (p[0] - cx) * m[0], cy + (p[1] - cy) * m[1]];
  const curl = (m) => { // one corner: an arm running along the top edge, an arm down the side, each curling in
    const c = [cx - hw + 2 * k, cy - hh + 2 * k]; let g = '';
    const topArm = densify([[cx - hw * .34, cy - hh - 18 * k], [cx - hw * .62, cy - hh - 15 * k], [cx - hw * .86, cy - hh - 6 * k], [c[0] - 2 * k, c[1] - 26 * k]], false, 8);
    const spA = spiral(c[0] - 22 * k, c[1] - 12 * k, 26 * k, 1.9, -62, -1);
    const sideArm = densify([[cx - hw - 12 * k, cy + hh * .42], [cx - hw - 14 * k, cy + hh * .05], [cx - hw - 10 * k, cy - hh * .42], [c[0] - 30 * k, c[1] + 18 * k]], false, 8);
    const spB = spiral(c[0] - 24 * k, c[1] + 42 * k, 22 * k, 1.7, -96, 1);
    g += strap(poly(topArm.concat(spA).map(p => mir(p, m)), false), 7 * k);
    g += strap(poly(sideArm.concat(spB).map(p => mir(p, m)), false), 7 * k);
    return g;
  };
  for (const m of mirrors) s += curl(m);
  // leaves at the corners
  for (const m of mirrors) { const c = mir([cx - hw - 6 * k, cy - hh - 2 * k], m), base = m[0] > 0 ? (m[1] > 0 ? 225 : 135) : (m[1] > 0 ? 315 : 45); for (let i = -2; i <= 2; i++) s += leaf(c[0], c[1], 34 * k, base + 180 + i * 26, .34); }
  s += `<path d='${plate}' fill='${PAPER}' stroke='${INK}' stroke-width='${f1(2 * k)}'/>`;
  const inset = `M${cx - hw + 46 * k} ${cy - hh + 12 * k}Q${cx} ${cy - hh - 3 * k} ${cx + hw - 46 * k} ${cy - hh + 12 * k}Q${cx + hw - 6 * k} ${cy} ${cx + hw - 46 * k} ${cy + hh - 12 * k}Q${cx} ${cy + hh + 3 * k} ${cx - hw + 46 * k} ${cy + hh - 12 * k}Q${cx - hw + 6 * k} ${cy} ${cx - hw + 46 * k} ${cy - hh + 12 * k}Z`;
  s += `<path d='${plate}' fill='${WASH}' opacity='.5'/><path d='${inset}' fill='none' stroke='${INK}' stroke-width='${f1(13 * k)}' stroke-dasharray='.7 2.1' opacity='.55'/><path d='${inset}' fill='${PAPER}'/><path d='${inset}' fill='${WASH}' opacity='.16'/><path d='${inset}' fill='none' stroke='${INK}' stroke-width='${f1(1.2 * k)}'/>`;
  // the crest: a small fire flanked by leaves, the guiding star above
  const top = cy - hh - 18 * k;
  for (let i = -3; i <= 3; i++) if (i) s += leaf(cx + i * 7 * k, top + 8 * k, (46 - Math.abs(i) * 6) * k, -90 + i * 20, .3);
  s += flame(cx, top + 4 * k, 38 * k);
  // the ribbon
  const rw = o.ribbon || 150 * k, ry = cy + hh - 4 * k, rh = 40 * k;
  const tail = sgn => `M${cx + sgn * (rw - 8 * k)} ${ry - rh * .1}L${cx + sgn * (rw + 56 * k)} ${ry + 3 * k}L${cx + sgn * (rw + 38 * k)} ${ry + rh * .5}L${cx + sgn * (rw + 58 * k)} ${ry + rh + 8 * k}L${cx + sgn * (rw - 8 * k)} ${ry + rh * .92}Z`;
  const fold = sgn => `M${cx + sgn * (rw - 8 * k)} ${ry + rh * .92}L${cx + sgn * rw} ${ry + rh * .72}L${cx + sgn * (rw - 24 * k)} ${ry + rh * .8}Z`;
  s += [-1, 1].map(g => `<path d='${tail(g)}' fill='${RED}' stroke='${INK}' stroke-width='${f1(1.3 * k)}' stroke-linejoin='round'/><path d='${fold(g)}' fill='${INK}'/>`).join('');
  const ribbon = `M${cx - rw} ${ry - rh * .3}Q${cx} ${ry - rh * .56} ${cx + rw} ${ry - rh * .3}L${cx + rw} ${ry + rh * .72}Q${cx} ${ry + rh * .46} ${cx - rw} ${ry + rh * .72}Z`;
  s += `<path d='${ribbon}' fill='${PAPER}' stroke='${INK}' stroke-width='${f1(1.4 * k)}' stroke-linejoin='round'/><path d='${ribbon}' fill='${RED}' opacity='.12'/>`;
  return s;
}
function heroChart(c) {
  const { W, H } = c; let s = '';
  s += rhumbs(c.rose[0], c.rose[1], c.rhumbR || 520, W, H);
  const lands = c.lands.map((l, i) => land(l.ctrl, 11 + i * 7, W, H, l));
  const avoid = [[c.rose[0], c.rose[1], c.rose[2] * 1.5], ...(c.clear || [])];
  lands.forEach(l => avoid.push(l.coast));
  s += seaMarks(W, H, c.marks || 150, 77, avoid);
  lands.forEach((l, i) => { s += l.svg + dress(l.coast, c.lands[i].dress || 20, l.r, c.lands[i].box, { avoid: c.lands[i].keep, size: c.hillSize || 30, spines: c.lands[i].spines }); });
  s += rose(c.rose[0], c.rose[1], c.rose[2]);
  s += serpent(...c.serpent);
  // the route: dots from the fire, then dashes, an arrowhead at the star
  const route = densify(c.route, false, 14), split = Math.round(route.length * (c.dotPart || .13));
  const dots = smooth(route.slice(0, split + 1).filter((_, i) => i % 2 === 0)), dash = smooth(route.slice(split).filter((_, i) => i % 2 === 0));
  s += `<path d='${poly(route, false)}' fill='none' stroke='${PAPER}' stroke-width='8' stroke-linejoin='round'/>`;
  s += `<path d='${dots}' fill='none' stroke='${RED}' stroke-width='4.6' stroke-linecap='round' stroke-dasharray='0 11'/><path d='${dash}' fill='none' stroke='${RED}' stroke-width='3.2' stroke-dasharray='13 7'/>`;
  const end = route[route.length - 1], pen = route[route.length - 6], ang = Math.atan2(end[1] - pen[1], end[0] - pen[0]) * 180 / Math.PI;
  s += `<path d='M${P(polar(end[0], end[1], 12, ang))}L${P(polar(end[0], end[1], 11, ang + 140))}L${P(polar(end[0], end[1], 4, ang + 180))}L${P(polar(end[0], end[1], 11, ang - 140))}Z' fill='${RED}' stroke='${INK}' stroke-width='.8'/>`;
  for (const t of c.marksOnRoute || [.36, .6, .8]) { const a = along(route, t); s += `<circle cx='${f1(a.p[0])}' cy='${f1(a.p[1])}' r='7' fill='${PAPER}' stroke='${RED}' stroke-width='1.6'/><path d='${star4(a.p[0], a.p[1], 5.4, 1.4)}' fill='${RED}'/>`; }
  s += ship(...c.ship);
  s += campfire(...c.fire);
  s += guideStar(...c.star);
  // title
  const t = c.title; s += cartouche(t.x, t.y, t.w, t.h, { scale: t.k, ribbon: t.ribbon });
  const lines = t.lines; lines.forEach(([str, size, dy, x]) => { s += `<path d='${textPath(ITAL(), str, size, x ?? t.x, t.y + dy, { anchor: 'middle' })}' fill='${INK}'/>`; });
  s += `<path d='${textPath(SC(), 'GAMES', t.gamesSize, t.x, t.y + t.h / 2 + t.gamesDy, { anchor: 'middle', tracking: t.gamesSize * .34 })}' fill='${INK}'/>`;
  return svg(W, H, s);
}
const wide = {
  W: 1600, H: 790,
  rose: [1352, 432, 150], rhumbR: 560,
  lands: [
    { ctrl: [[-30, 402], [70, 432], [150, 420], [214, 470], [320, 500], [392, 560], [452, 596], [520, 650], [600, 690], [700, 760], [760, 840]], tail: [[-40, 840]], box: [0, 430, 640, 780], dress: 34, keep: [[248, 604, 66], [330, 610, 46], [420, 650, 40]], spines: [[[30, 520], [120, 500], [200, 540]], [[40, 650], [120, 690], [250, 700]]] },
    { closed: true, ctrl: [[120, 96], [186, 72], [262, 96], [292, 150], [230, 196], [160, 186], [104, 150]], box: [90, 70, 300, 200], dress: 6, rough: .3, spines: [[[136, 130], [200, 116], [262, 140]]] },
    { ctrl: [[1660, 668], [1540, 672], [1440, 692], [1340, 702], [1270, 760], [1220, 840]], tail: [[1680, 840]], box: [1300, 670, 1600, 780], dress: 4, flip: true, keep: [] },
  ],
  serpent: [176, 356, .6],
  ship: [612, 596, .84],
  fire: [248, 604, 25],
  star: [1504, 92, 58],
  route: [[276, 600], [360, 610], [470, 650], [640, 670], [820, 668], [980, 640], [1080, 560], [1116, 430], [1122, 300], [1176, 190], [1300, 132], [1436, 102]],
  marksOnRoute: [.52, .66, .79],
  dotPart: .1,
  clear: [[700, 280, 430], [690, 630, 100], [176, 330, 80], [1504, 92, 100]],
  marks: 230,
  title: { x: 682, y: 274, w: 740, h: 280, k: .94, ribbon: 134, lines: [['Charting Ahead', 112, 38]], gamesSize: 31, gamesDy: 24 },
};
const tall = {
  W: 824, H: 1210,
  rose: [596, 790, 146], rhumbR: 440,
  lands: [
    { ctrl: [[-30, 738], [60, 770], [136, 760], [190, 800], [260, 860], [300, 930], [352, 980], [420, 1040], [470, 1170], [500, 1260]], tail: [[-40, 1260]], box: [0, 770, 470, 1200], dress: 22, keep: [[80, 960, 56], [180, 990, 46], [270, 1040, 44]], spines: [[[40, 830], [110, 824], [170, 850]], [[150, 1090], [240, 1110], [320, 1120]]] },
  ],
  serpent: [212, 642, .56],
  ship: [492, 1006, .72],
  fire: [80, 960, 24],
  star: [726, 74, 50],
  route: [[108, 958], [200, 972], [320, 1056], [470, 1088], [660, 1072], [790, 980], [800, 760], [796, 560], [792, 330], [764, 150]],
  marksOnRoute: [.42, .6, .78],
  dotPart: .1,
  clear: [[410, 330, 400], [560, 1040, 110], [212, 610, 80], [726, 74, 80]],
  marks: 120,
  hillSize: 28,
  title: { x: 396, y: 330, w: 620, h: 330, k: .84, ribbon: 112, lines: [['Charting', 124, -26], ['Ahead', 124, 86]], gamesSize: 30, gamesDy: 22 },
};
/* ---------- small pieces used down the page ---------- */
function quillAndDividers() { // the navigator's tools, for the About note
  const W = 340, H = 330; let g = '';
  // dividers: two tapered brass legs from a hinge
  const hx = 118, hy = 44, leg = (tip, wid) => { const a = Math.atan2(tip[1] - hy, tip[0] - hx) * 180 / Math.PI, l = polar(hx, hy, wid, a - 90), r = polar(hx, hy, wid, a + 90), m = [hx + (tip[0] - hx) * .78, hy + (tip[1] - hy) * .78], ml = polar(m[0], m[1], wid * .5, a - 90), mr = polar(m[0], m[1], wid * .5, a + 90); let hatch = ''; for (let i = 1; i < 34; i++) { const t = i / 34 * .78, q = [hx + (tip[0] - hx) * t, hy + (tip[1] - hy) * t], e = polar(q[0], q[1], wid * (1 - t * .6) * .92, a + 90); hatch += `M${P(q)}L${P(e)}`; } return `<path d='M${P(l)}L${P(ml)}L${P(tip)}L${P(mr)}L${P(r)}Z' fill='${GOLD}' fill-opacity='.42' stroke='${INK}' stroke-width='1.3' stroke-linejoin='round'/><path d='M${hx} ${hy}L${P(m)}' stroke='${INK}' stroke-width='.7'/><path d='${hatch}' stroke='${INK}' stroke-width='.5'/>`; };
  g += leg([44, 300], 11) + leg([206, 296], 11);
  g += `<path d='M${f1(hx - 62)} 170Q${hx} 196 ${f1(hx + 62)} 170' fill='none' stroke='${INK}' stroke-width='3.4'/><path d='M${f1(hx - 62)} 170Q${hx} 196 ${f1(hx + 62)} 170' fill='none' stroke='${PAPER}' stroke-width='1.6'/>`;
  g += `<circle cx='${hx}' cy='${hy}' r='19' fill='${PAPER}' stroke='${INK}' stroke-width='1.5'/><circle cx='${hx}' cy='${hy}' r='19' fill='${GOLD}' opacity='.5'/><circle cx='${hx}' cy='${hy}' r='11' fill='none' stroke='${INK}' stroke-width='1'/><path d='${star4(hx, hy, 8, 2)}' fill='${INK}'/><path d='M${hx} ${hy - 19}V${hy - 36}' stroke='${INK}' stroke-width='3.4' stroke-linecap='round'/>`;
  // quill: a curved shaft with barbs
  const shaft = densify([[188, 322], [216, 240], [260, 140], [326, 14]], false, 26); const vane = [], vaneR = []; let barbs = '';
  shaft.forEach((p, i) => { const t = i / (shaft.length - 1); if (t < .2) return; const n = shaft[Math.min(shaft.length - 1, i + 1)], m = shaft[Math.max(0, i - 1)], ang = Math.atan2(n[1] - m[1], n[0] - m[0]) * 180 / Math.PI, env = Math.sin(Math.min(1, (t - .18) / .82) * Math.PI) ** .55; const a = polar(p[0], p[1], 40 * env + 3, ang - 36 + t * 8), b = polar(p[0], p[1], 27 * env + 2, ang + 42 - t * 6); vane.push(a); vaneR.unshift(b); if (i % 2 === 0) barbs += `M${P(p)}L${P(a)}M${P(p)}L${P(b)}`; });
  g += `<path d='${smooth(vane.concat(vaneR).filter((_, i) => i % 3 === 0), true)}' fill='${PAPER}' stroke='${INK}' stroke-width='1.1'/><path d='${barbs}' stroke='${INK}' stroke-width='.55' fill='none'/><path d='${poly(shaft, false)}' fill='none' stroke='${INK}' stroke-width='2.2' stroke-linecap='round'/><path d='${poly(shaft.slice(0, 40), false)}' fill='none' stroke='${PAPER}' stroke-width='.8'/>`;
  return svg(W, H, g);
}
function bottle() { // a message in a bottle, for Say hello
  const W = 340, H = 240; let g = '';
  let body = `<g transform='rotate(-13 170 110)'>`;
  const glass = 'M58 76C50 76 40 84 40 100V132C40 148 50 156 58 156H206C224 156 236 146 250 134L268 130V102L250 98C236 86 224 76 206 76Z';
  body += `<path d='${glass}' fill='${PAPER}'/><path d='${glass}' fill='${GREEN}' opacity='.17'/>`;
  body += `<g transform='rotate(4 140 116)'><path d='M78 96H186V136H78Z' fill='${PAPER}' stroke='${INK}' stroke-width='1.1'/><path d='M78 96Q68 116 78 136M186 96Q196 116 186 136M186 96Q176 116 186 136' fill='none' stroke='${INK}' stroke-width='1.1'/><path d='M92 106H172M92 114H176M92 122H160M92 130H150' stroke='${INK}' stroke-width='.8' stroke-dasharray='5 1.4 9 1.8 3 1.6' opacity='.7'/><path d='${star4(132, 116, 8, 2)}' fill='${RED}'/></g>`;
  body += `<path d='${glass}' fill='none' stroke='${INK}' stroke-width='1.7' stroke-linejoin='round'/><path d='M52 92C60 86 180 86 214 88' fill='none' stroke='${INK}' stroke-width='.8' opacity='.7'/><path d='M50 142H200' fill='none' stroke='${INK}' stroke-width='.7' stroke-dasharray='2 2.6' opacity='.7'/>`;
  body += `<path d='M268 100H274V132H268Z' fill='${PAPER}' stroke='${INK}' stroke-width='1.4'/><path d='M274 104H302C306 104 306 128 302 128H274Z' fill='${GOLD}' fill-opacity='.45' stroke='${INK}' stroke-width='1.3'/><path d='M280 106V126M286 106V126M292 106V126M298 107V125' stroke='${INK}' stroke-width='.6'/></g>`;
  let waves = ''; for (let row = 0; row < 3; row++) { let d = ''; for (let i = 0; i < 8 - row; i++) { const x = 14 + row * 16 + i * 42, y = 188 + row * 15 + (i % 2) * 2.5; d += `M${x} ${y}q10 -9 21 0q10 -9 21 0`; } waves += `<path d='${d}' fill='none' stroke='${BLUE}' stroke-width='${1.3 - row * .25}' stroke-linecap='round' opacity='${.9 - row * .22}'/>`; }
  return svg(W, H, waves + body);
}
function emblem() { // the small rose in the header of the policy pages
  const c = 48, R = 36; let g = `<circle cx='${c}' cy='${c}' r='${R + 8}' fill='${PAPER}' stroke='${INK}' stroke-width='2.4'/><circle cx='${c}' cy='${c}' r='${R + 3.5}' fill='none' stroke='${INK}' stroke-width='1'/>`;
  const k = (deg, len, half, dark) => { const tip = polar(c, c, len, deg), l = polar(c, c, half, deg - 80), r = polar(c, c, half, deg + 80); return `<path d='M${c} ${c}L${P(l)}L${P(tip)}Z' fill='${PAPER}' stroke='${INK}' stroke-width='1.1' stroke-linejoin='round'/><path d='M${c} ${c}L${P(r)}L${P(tip)}Z' fill='${dark}' stroke='${INK}' stroke-width='1.1' stroke-linejoin='round'/>`; };
  for (const a of [45, 135, 225, 315]) g += k(a - 90, R * .74, 7, BLUE);
  for (const a of [0, 90, 180, 270]) g += k(a - 90, R, 9, RED);
  return svg(96, 96, g + `<circle cx='${c}' cy='${c}' r='5' fill='${GOLD}' stroke='${INK}' stroke-width='1.2'/>`);
}
function needle() { // lies over the printed rose; it settles when the page opens
  const c = 200; return svg(400, 400, `<path d='M${c} 34L${c + 4.6} ${c}L${c} ${c + 8}L${c - 4.6} ${c}Z' fill='${BLUE}' stroke='${INK}' stroke-width='1' stroke-linejoin='round'/><path d='M${c} 366L${c + 3.4} ${c}L${c - 3.4} ${c}Z' fill='${INK}'/><circle cx='${c}' cy='${c}' r='7' fill='${GOLD}' stroke='${INK}' stroke-width='1.2'/><circle cx='${c}' cy='${c}' r='2.2' fill='${INK}'/>`);
}
function swell() { // the swelled rule printers use between sections, with a small star at its heart
  const W = 520, H = 28, m = H / 2; return svg(W, H, `<path d='M0 ${m}Q${W * .3} ${m - 2.6} ${W / 2 - 34} ${m}Q${W * .3} ${m + 2.6} 0 ${m}Z M${W} ${m}Q${W * .7} ${m - 2.6} ${W / 2 + 34} ${m}Q${W * .7} ${m + 2.6} ${W} ${m}Z' fill='${INK}'/><path d='${star4(W / 2, m, 13, 3.4)}' fill='${RED}'/><path d='${star4(W / 2, m, 7, 1.8, 45)}' fill='${INK}'/><circle cx='${W / 2 - 24}' cy='${m}' r='1.9' fill='${INK}'/><circle cx='${W / 2 + 24}' cy='${m}' r='1.9' fill='${INK}'/>`, `preserveAspectRatio='xMidYMid meet'`);
}
function waypoint() { return svg(36, 36, `<circle cx='18' cy='18' r='15' fill='${PAPER}' stroke='${RED}' stroke-width='2.2'/><circle cx='18' cy='18' r='11.4' fill='none' stroke='${RED}' stroke-width='.8'/><path d='${star4(18, 18, 10, 2.6)}' fill='${RED}'/>`); }
function bullet() { return svg(16, 16, `<path d='${star4(8, 8, 7.6, 2)}' fill='${RED}'/>`); }
function neat(vertical) { // the graduated border of a chart: alternating bars and fine ticks
  const T = 96, D = 14; let b = `<path d='M.6 0V${T}' stroke='${INK}' stroke-width='1.2'/><path d='M3.5 0V${T}' stroke='${INK}' stroke-width='.5'/><path d='M8.5 0V${T}' stroke='${INK}' stroke-width='.5'/><rect x='3.5' y='0' width='5' height='48' fill='${INK}'/>`;
  for (let y = 0; y < T; y += 8) b += `<path d='M8.5 ${y}H${y % 48 === 0 ? 14 : y % 24 === 0 ? 13 : 11}' stroke='${INK}' stroke-width='.6'/>`;
  return vertical ? svg(D, T, b) : svg(T, D, `<g transform='rotate(-90) translate(-${D} 0) scale(1 1)'><g transform='translate(${D} 0) scale(-1 1)'>${b}</g></g>`);
}
function routeTile() { // the red route down the left of the page; its dashes meet exactly at the tile edge
  const Hh = 512, pts = []; for (let y = 0; y <= Hh; y += 4) pts.push([17 + 6 * Math.sin(y / Hh * 6.2832) + 2.4 * Math.sin(y / Hh * 12.566), y]);
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const n = 26, u = len / n;
  return svg(34, Hh, `<path d='${poly(pts, false)}' fill='none' stroke='${RED}' stroke-width='2.4' stroke-dasharray='${(u * .64).toFixed(3)} ${(u * .36).toFixed(3)}'/>`);
}
function rhumbTile() { // wind lines that run on forever down the sheet
  const T = 480, line = (a, b, c) => `<path d='M${a}L${b}' stroke='${c}'/>`; let g = '';
  g += line('0 0', `${T} 0`, INK) + line('0 0', `0 ${T}`, INK) + line('0 0', `${T} ${T}`, GREEN) + line(`0 ${T}`, `${T} 0`, GREEN);
  for (const [a, b] of [[`0 0`, `${T} ${T / 2}`], [`0 ${T / 2}`, `${T} ${T}`], [`0 ${T / 2}`, `${T} 0`], [`0 ${T}`, `${T} ${T / 2}`], [`0 0`, `${T / 2} ${T}`], [`${T / 2} 0`, `${T} ${T}`], [`${T / 2} 0`, `0 ${T}`], [`${T} 0`, `${T / 2} ${T}`]]) g += line(a, b, RED);
  return svg(T, T, `<g fill='none' stroke-width='.7' opacity='.17'>${g}</g>`);
}
function scaleBar() { // the graduated scale printed at the foot of every chart
  const W = 460, H = 34; let g = `<path d='M10 9H450M10 19H450' stroke='${INK}' stroke-width='1'/>`;
  for (let i = 0; i < 11; i++) { const x = 10 + i * 44; if (i % 2 === 0 && i < 10) g += `<rect x='${x}' y='9' width='44' height='10' fill='${INK}'/>`; g += `<path d='M${x} 5V${i % 5 === 0 ? 28 : 23}' stroke='${INK}' stroke-width='1'/>`; }
  for (let i = 0; i < 44; i++) g += `<path d='M${f1(10 + i * 4.4 * 2.5)} 19V${i % 5 === 0 ? 22 : 21}' stroke='${INK}' stroke-width='.5'/>`;
  return svg(W, H, g);
}
function roseFaint() { return svg(900, 900, `<g opacity='.42'>${rose(450, 450, 320)}</g>`); }
function build(dir) {
  L.save(dir + '/hero-wide.svg', heroChart(wide)); L.save(dir + '/hero-phone.svg', heroChart(tall));
  const parts = { 'needle.svg': needle(), 'emblem.svg': emblem(), 'quill.svg': quillAndDividers(), 'bottle.svg': bottle(), 'swell.svg': swell(), 'waypoint.svg': waypoint(), 'bullet.svg': bullet(), 'neat-v.svg': neat(true), 'route.svg': routeTile(), 'rhumbs.svg': rhumbTile(), 'scale.svg': scaleBar(), 'rose-faint.svg': roseFaint() };
  for (const [k, v] of Object.entries(parts)) L.save(dir + '/' + k, v);
}
const layout = { wide, tall };
module.exports = { build, layout };
if (require.main === module) build(process.argv[2]);
