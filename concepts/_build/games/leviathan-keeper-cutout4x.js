// node games/leviathan-keeper-cutout4x.js (needs ffmpeg). Rebuild the Old Marrow cut-out at 4x: Topaz's sharp painting, with the old cut-out's transparency and edge colour clean-up
// carried over smoothly. Where the old cut-out kept the painting's own colours (the turtle, the restored waterfall), the result is pure Topaz.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const D = path.resolve(__dirname, '..', '..', '_private', 'keeper-art'); // git-ignored: the paintings stay off the repo
const T = path.join(require('os').tmpdir(), 'keeper-cut-' + process.pid); fs.mkdirSync(T, { recursive: true });
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const raw = (src, fmt, out) => { ff('-i', src, '-f', 'rawvideo', '-pix_fmt', fmt, out); return fs.readFileSync(out); };
const W = 1280, H = 720, K = 4, W4 = W * K, H4 = H * K;

const mix = raw(path.join(D, 'mix-1.png'), 'rgba', path.join(T, 'mix.raw'));
const cut = raw(path.join(D, 'cutout-m1-fall.png'), 'rgba', path.join(T, 'cut.raw'));
// 16-bit map at 1x: colour clean-up (cut - painting) weighted by alpha, and alpha itself
const map = Buffer.alloc(W * H * 8);
for (let i = 0, n = W * H; i < n; i++) {
  const a = cut[i * 4 + 3];
  for (let c = 0; c < 3; c++) { const d = a ? (cut[i * 4 + c] - mix[i * 4 + c]) * a / 255 : 0; map.writeUInt16LE(Math.round(32768 + d * 128), i * 8 + c * 2); }
  map.writeUInt16LE(a * 257, i * 8 + 6);
}
fs.writeFileSync(path.join(T, 'map1.raw'), map);
ff('-f', 'rawvideo', '-pix_fmt', 'rgba64le', '-s', `${W}x${H}`, '-i', path.join(T, 'map1.raw'), '-vf', `scale=${W4}:${H4}:flags=bicubic`, '-f', 'rawvideo', '-pix_fmt', 'rgba64le', path.join(T, 'map4.raw'));
const map4 = fs.readFileSync(path.join(T, 'map4.raw'));
const top = raw(path.join(D, 'mix-1-topaz4x.png'), 'rgba', path.join(T, 'top.raw'));
if (top.length !== W4 * H4 * 4) throw new Error('topaz size ' + top.length);
const out = Buffer.alloc(W4 * H4 * 4);
for (let i = 0, n = W4 * H4; i < n; i++) {
  const a = Math.min(1, map4.readUInt16LE(i * 8 + 6) / 65535);
  if (a < 1 / 255) { out[i * 4 + 3] = 0; continue; }
  for (let c = 0; c < 3; c++) { const d = (map4.readUInt16LE(i * 8 + c * 2) - 32768) / 128 / a; out[i * 4 + c] = Math.max(0, Math.min(255, Math.round(top[i * 4 + c] + d))); }
  out[i * 4 + 3] = Math.round(a * 255);
}
fs.writeFileSync(path.join(T, 'out.raw'), out);
ff('-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W4}x${H4}`, '-i', path.join(T, 'out.raw'), '-compression_level', '9', path.join(D, 'cutout-m1-fall-4x.png'));
fs.rmSync(T, { recursive: true, force: true });
console.log('wrote', path.join(D, 'cutout-m1-fall-4x.png'));
