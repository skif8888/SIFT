// Optional static server for development. Play.cmd and index.html need no server.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
function option(flag, fallback) {
  const idx = args.indexOf(flag);
  return idx === -1 ? fallback : args[idx + 1];
}
const host = option('--host', '127.0.0.1');
const port = Number(option('--port', 4173));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
};
const server = http.createServer((req, res) => {
  const finish = (code) => {
    res.writeHead(code);
    res.end();
  };
  if (!['GET', 'HEAD'].includes(req.method)) return finish(405);
  let name;
  try {
    name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return finish(400);
  }
  if (name === '/') name = '/index.html';
  if (!/^\/(?:index\.html|(?:assets|src|styles)\/[a-zA-Z0-9_/.+-]+)$/.test(name) || name.includes('..'))
    return finish(404);
  const ext = path.extname(name),
    type = types[ext];
  if (!type) return finish(404);
  fs.readFile(path.join(root, name), (err, data) => {
    if (err) return finish(404);
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});
server.listen(port, host, () => console.log('SIFT preview at http://' + host + ':' + port));
