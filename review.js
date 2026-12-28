// The owner's review page. It runs only on this Mac and is never part of the website.
// It reads the live entries, using the live database setting in .env.live.
const http = require('http'), fs = require('fs'), path = require('path');
process.loadEnvFile(path.join(__dirname, '.env.live'));
process.env.DB_SCHEMA ||= 'public';
const { handler, body, text } = require('./api/_db');
const summarise = require('./review/stats');
require('./public/games.js');

const api = handler(async (req, res, q) => {
  const b = req.method === 'POST' && body(req);
  if (!b) return res.status(400).json({ error: 'That request could not be read.' });
  const item = Number.isInteger(b.id) ? b.id : 0;
  if (b.action === 'request' && ['approved', 'rejected'].includes(b.status)) await q(`update $S.requests set status = $1 where id = $2`, [b.status, item]);
  if (b.action === 'builder' && ['approved', 'rejected'].includes(b.status)) await q(`update $S.builders set status = $1, credit = $2 where id = $3`, [b.status, text(b.credit, 80), item]);
  if (b.action === 'delete' && ['requests', 'builders'].includes(b.table)) await q(`delete from $S.${b.table} where id = $1`, [item]);
  if (b.action === 'hide') await q(`update $S.players set hidden = true where id = $1`, [text(b.player, 40)]);
  const [requests, builders, players, visits, plays] = await Promise.all([
    q(`select id, title, how, who, contact, status from $S.requests order by created desc limit 200`),
    q(`select id, name, handle, kind, about, link, credit, status from $S.builders order by created desc limit 200`),
    q(`select id, nick, hidden from $S.players`),
    // Real figures, without the starting number shown on the site.
    q(`select visitor, game, at, opens from $S.visits`),
    q(`select visitor, game, at from $S.plays`),
  ]);
  const games = Object.entries(GAMES).map(([id, game]) => ({ id, name: game.name }));
  res.status(200).json({ requests, builders, games, ...summarise({ players, visits, plays }) });
});

const files = { '/': ['review/index.html', 'text/html'], '/admin.js': ['review/admin.js', 'text/javascript'], '/site.css': ['public/site.css', 'text/css'], '/review.css': ['review/review.css', 'text/css'] };
const port = 4180;
http.createServer((req, res) => {
  // Refuse anything that is not addressed to this Mac by name.
  if (![`localhost:${port}`, `127.0.0.1:${port}`].includes(req.headers.host)) return res.writeHead(403).end();
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  if (req.url === '/api') {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try { req.body = JSON.parse(raw); } catch { req.body = undefined; }
      res.status = code => { res.statusCode = code; return res; };
      res.json = data => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); };
      api(req, res);
    });
    return;
  }
  const file = Object.hasOwn(files, req.url) && files[req.url];
  if (!file) return res.writeHead(404).end('Not found');
  res.setHeader('Content-Type', file[1] + '; charset=utf-8');
  fs.createReadStream(path.join(__dirname, file[0])).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`Review page: http://localhost:${port}`));
