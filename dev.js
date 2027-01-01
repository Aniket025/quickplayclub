// Local preview: serves public/ with the live security headers, and the functions in api/.
const http = require('http'), fs = require('fs'), path = require('path');
for (const f of ['.env.local', '.env.admin.local']) if (fs.existsSync(path.join(__dirname, f))) process.loadEnvFile(path.join(__dirname, f));
process.env.DB_SCHEMA ||= 'dev';
const headers = require('./vercel.json').headers[0].headers;
const types = { '.json': 'application/json', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png' };
const root = path.join(__dirname, 'public');

http.createServer((req, res) => {
  headers.forEach(h => res.setHeader(h.key, h.value));
  const url = new URL(req.url, 'http://localhost');
  const api = url.pathname.match(/^\/api\/([a-z]+)\/?$/);
  if (api && fs.existsSync(path.join(__dirname, 'api', api[1] + '.js'))) {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try { req.body = raw ? JSON.parse(raw) : undefined; } catch { req.body = undefined; }
      res.status = code => { res.statusCode = code; return res; };
      res.json = data => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); };
      require('./api/' + api[1])(req, res);
    });
    return;
  }
  let file = path.join(root, path.normalize(decodeURIComponent(url.pathname)));
  if (!file.startsWith(root)) return res.writeHead(404).end();
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!url.pathname.endsWith('/')) return res.writeHead(308, { Location: url.pathname + '/' }).end();
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file)) return res.writeHead(404).end('Not found');
  res.setHeader('Content-Type', (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8');
  fs.createReadStream(file).pipe(res);
}).listen(4175, '127.0.0.1', () => console.log('http://localhost:4175'));
