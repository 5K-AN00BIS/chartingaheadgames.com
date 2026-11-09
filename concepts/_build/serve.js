// A tiny local web server for testing, so /emberstead/ serves its index.html and a missing address gets 404.html, the way GitHub Pages does.
const http = require('http'), fs = require('fs'), path = require('path');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml', '.ico': 'image/x-icon' };
function serve(root) {
  const server = http.createServer((q, s) => {
    let f = path.join(root, decodeURIComponent(q.url.split('?')[0].split('#')[0]));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(root) || !fs.existsSync(f)) { // like GitHub Pages: a missing address gets the site's 404.html, with status 404
      const nf = path.join(root, '404.html'); if (fs.existsSync(nf)) { s.writeHead(404, { 'content-type': MIME['.html'], 'cache-control': 'no-store' }); return fs.createReadStream(nf).pipe(s); }
      s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(s);
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}
module.exports = { serve };
