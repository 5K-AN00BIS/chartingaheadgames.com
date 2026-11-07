// Shared drawing helpers for the website concepts. Everything is drawn from numbers, so art can be redrawn at any size.
// VENDOR points at a local folder holding opentype.js and the @fontsource packages (nothing is installed globally).
const fs = require('fs'), path = require('path');
const VENDOR = process.env.VENDOR;
const opentype = require(path.join(VENDOR, 'node_modules/opentype.js'));

const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const f1 = n => Math.round(n * 10) / 10;
const f2 = n => Math.round(n * 100) / 100;
const rad = d => d * Math.PI / 180;
const polar = (cx, cy, r, deg) => [cx + Math.cos(rad(deg)) * r, cy + Math.sin(rad(deg)) * r];
const P = p => `${f1(p[0])} ${f1(p[1])}`;

const fonts = {};
function font(pkg, file) {
  const k = pkg + '|' + file; if (fonts[k]) return fonts[k];
  const b = fs.readFileSync(path.join(VENDOR, 'node_modules/@fontsource', pkg, 'files', `${pkg}-${file}.woff`));
  return fonts[k] = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
// Writes glyph outlines ourselves: opentype.js's own writer can emit NaN when it rounds.
const n2 = v => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? '0' : String(r); };
function pathData(p) {
  let d = ''; for (const c of p.commands) {
    if (c.type === 'M' || c.type === 'L') d += `${c.type}${n2(c.x)} ${n2(c.y)}`;
    else if (c.type === 'Q') d += `Q${n2(c.x1)} ${n2(c.y1)} ${n2(c.x)} ${n2(c.y)}`;
    else if (c.type === 'C') d += `C${n2(c.x1)} ${n2(c.y1)} ${n2(c.x2)} ${n2(c.y2)} ${n2(c.x)} ${n2(c.y)}`;
    else d += 'Z';
  } return d;
}
// Text turned into drawn outlines, so the lettering can be shaped and needs no font inside an image.
function textWidth(ft, str, size, tracking = 0) {
  let w = 0; const gl = ft.stringToGlyphs(str);
  gl.forEach((g, i) => { w += g.advanceWidth * size / ft.unitsPerEm + tracking; if (i < gl.length - 1) w += ft.getKerningValue(g, gl[i + 1]) * size / ft.unitsPerEm; });
  return w - tracking;
}
function textPath(ft, str, size, x, y, o = {}) {
  const tracking = o.tracking || 0, anchor = o.anchor || 'start';
  let cx = x; const w = textWidth(ft, str, size, tracking);
  if (anchor === 'middle') cx -= w / 2; if (anchor === 'end') cx -= w;
  let d = ''; const gl = ft.stringToGlyphs(str);
  gl.forEach((g, i) => {
    d += pathData(g.getPath(cx, y, size));
    cx += g.advanceWidth * size / ft.unitsPerEm + tracking; if (i < gl.length - 1) cx += ft.getKerningValue(g, gl[i + 1]) * size / ft.unitsPerEm;
  });
  return d;
}
// Letters set around a circle. deg is the middle of the text; inside=true reads along the bottom of the ring.
function arcText(ft, str, size, cx, cy, r, deg, o = {}) {
  const tracking = o.tracking || 0, flip = !!o.flip; const gl = ft.stringToGlyphs(str);
  const total = textWidth(ft, str, size, tracking); let run = -total / 2, out = '';
  gl.forEach((g, i) => {
    const adv = g.advanceWidth * size / ft.unitsPerEm, mid = run + adv / 2;
    const a = deg + (flip ? -1 : 1) * (mid / r) * 180 / Math.PI;
    const [px, py] = polar(cx, cy, r, a);
    const rot = flip ? a - 90 : a + 90;
    out += `<path transform='translate(${f2(px)} ${f2(py)}) rotate(${f2(rot)})' d='${pathData(g.getPath(-adv / 2, 0, size))}'/>`;
    run += adv + tracking; if (i < gl.length - 1) run += ft.getKerningValue(g, gl[i + 1]) * size / ft.unitsPerEm;
  });
  return out;
}

// A smooth curve through a list of points.
function smooth(pts, closed = false, k = .5) {
  const n = pts.length, p = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${P(pts[0])}`; const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) * k / 3, p1[1] + (p2[1] - p0[1]) * k / 3], c2 = [p2[0] - (p3[0] - p1[0]) * k / 3, p2[1] - (p3[1] - p1[1]) * k / 3];
    d += `C${P(c1)} ${P(c2)} ${P(p2)}`;
  }
  return d + (closed ? 'Z' : '');
}
// Roughens a line by repeatedly pushing midpoints sideways, the way a real coast or ridge wanders.
function frac(pts, rounds, rough, r) {
  let a = pts.slice();
  for (let t = 0; t < rounds; t++) {
    const b = [a[0]];
    for (let i = 1; i < a.length; i++) {
      const p = a[i - 1], q = a[i], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), o = (r() - .5) * len * rough;
      b.push([(p[0] + q[0]) / 2 - dy / (len || 1) * o, (p[1] + q[1]) / 2 + dx / (len || 1) * o], q);
    }
    a = b;
  }
  return a;
}
const poly = (pts, close = true) => 'M' + pts.map(P).join('L') + (close ? 'Z' : '');
function inside(pt, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
// Samples a curve given as points; returns a point and direction a fraction of the way along it.
function along(pts, t) {
  const seg = []; let total = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); total += l; }
  let d = t * total; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const u = seg[i] ? d / seg[i] : 0, a = pts[i], b = pts[i + 1]; return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], ang: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI }; } d -= seg[i]; }
}
function densify(pts, closed, n = 10) { // turns control points into many points along the smooth curve
  const out = [], m = pts.length, p = i => closed ? pts[(i + m) % m] : pts[Math.max(0, Math.min(m - 1, i))], last = closed ? m : m - 1;
  for (let i = 0; i < last; i++) for (let s = 0; s < n; s++) {
    const t = s / n, p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2), c = k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
    out.push([c(0), c(1)]);
  }
  if (!closed) out.push(pts[m - 1]); return out;
}
function spiral(cx, cy, r0, turns, start, dir = 1, shrink = 1) { // a volute: the curl at the end of a scroll
  const pts = [], steps = Math.round(turns * 28);
  for (let i = 0; i <= steps; i++) { const t = i / steps, a = start + dir * t * turns * 360, r = r0 * Math.pow(1 - t * .86, shrink); pts.push(polar(cx, cy, r, a)); }
  return pts;
}
const svg = (w, h, body, extra = '') => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' width='${w}' height='${h}' ${extra}>${body}</svg>`;
const star4 = (cx, cy, R, r, rot = 0) => { let d = ''; for (let i = 0; i < 8; i++) { d += (i ? 'L' : 'M') + P(polar(cx, cy, i % 2 ? r : R, rot - 90 + i * 45)); } return d + 'Z'; };
const starN = (cx, cy, R, r, n, rot = 0) => { let d = ''; for (let i = 0; i < n * 2; i++) { d += (i ? 'L' : 'M') + P(polar(cx, cy, i % 2 ? r : R, rot - 90 + i * 180 / n)); } return d + 'Z'; };
function save(file, s) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, s); }

module.exports = { fs, path, VENDOR, rng, f1, f2, rad, polar, P, font, textWidth, textPath, arcText, smooth, frac, poly, inside, along, densify, spiral, svg, star4, starN, save };
