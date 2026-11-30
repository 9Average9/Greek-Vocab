// Tiny static server for the tests: serves the repo root, with HTTP range
// support (the reader streams some data files by range).
const http = require('http');
const fs = require('fs');
const path = require('path');

const TYPES = {
  '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4',
  '.woff2': 'font/woff2', '.pmtiles': 'application/octet-stream', '.txt': 'text/plain'
};

function startServer(root = path.join(__dirname, '..')) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split('?')[0]);
      const f = path.join(root, rel === '/' ? 'index.html' : rel);
      if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
      fs.stat(f, (e, st) => {
        if (e || !st.isFile()) { res.writeHead(404); return res.end(); }
        const type = TYPES[path.extname(f)] || 'application/octet-stream';
        const r = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
        if (r) {
          const s = r[1] ? +r[1] : st.size - +r[2];
          const en = r[1] && r[2] ? Math.min(+r[2], st.size - 1) : st.size - 1;
          res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${s}-${en}/${st.size}`, 'Content-Length': en - s + 1, 'Accept-Ranges': 'bytes' });
          fs.createReadStream(f, { start: s, end: en }).pipe(res);
        } else {
          res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
          fs.createReadStream(f).pipe(res);
        }
      });
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

module.exports = { startServer };
