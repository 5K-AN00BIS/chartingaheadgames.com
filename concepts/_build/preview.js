// A private preview of the draft site for your own PC and phone. node preview.js [folder] [port]
// It is reachable only from devices on your home Wi-Fi, not from the internet. Close this window (or press Ctrl+C) to stop it.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'trailhead-v2'));
const PORT = +(process.argv[3] || 8848);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.ico': 'image/x-icon' };
http.createServer((q, s) => {
  if (!/\.(svg|png|jpg|webp|woff2|css|js)$/.test(q.url.split('?')[0])) console.log(`${new Date().toLocaleTimeString()}  ${q.socket.remoteAddress.replace('::ffff:', '')}  ${q.url}`); // one line per page visited
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0].split('#')[0]));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) {
    if (!q.url.split('?')[0].endsWith('/')) { s.writeHead(301, { location: q.url.split('?')[0] + '/' }); return s.end(); } // like GitHub Pages: /emberstead -> /emberstead/
    f = path.join(f, 'index.html');
  }
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { // like GitHub Pages: the site's own 404 page
    const nf = path.join(ROOT, '404.html'); if (fs.existsSync(nf)) { s.writeHead(404, { 'content-type': MIME['.html'], 'cache-control': 'no-store' }); return fs.createReadStream(nf).pipe(s); }
    s.writeHead(404, { 'content-type': 'text/plain' }); return s.end('Not found'); }
  s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(s);
}).listen(PORT, '0.0.0.0', () => {
  const lan = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
  console.log(`Preview of ${ROOT}`);
  console.log(`  On this PC:     http://localhost:${PORT}/`);
  for (const ip of lan) console.log(`  On your phone:  http://${ip}:${PORT}/   (same Wi-Fi)`);
  console.log('Keep this window open while you look. Close it to stop the preview.');
});
