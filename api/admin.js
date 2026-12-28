// The owner's review page. The password is the ADMIN_PASSWORD setting; it is never stored in the code.
const { handler, allow, body, text, hash, crypto } = require('./_db');

module.exports = handler(async (req, res, q) => {
  const set = process.env.ADMIN_PASSWORD || '';
  if (set.length < 12) return res.status(503).json({ error: 'No password is set yet. Set ADMIN_PASSWORD (12 characters or more).' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Not allowed.' });
  const b = body(req);
  if (!b) return res.status(400).json({ error: 'That request could not be read.' });
  const same = crypto.timingSafeEqual(Buffer.from(hash(b.password)), Buffer.from(hash(set)));
  if (!same) return res.status((await allow(q, req, 'admin', 10)) ? 401 : 429).json({ error: 'Wrong password.' });

  const item = Number.isInteger(b.id) ? b.id : 0;
  if (b.action === 'request' && ['approved', 'rejected'].includes(b.status)) await q(`update $S.requests set status = $1 where id = $2`, [b.status, item]);
  if (b.action === 'builder' && ['approved', 'rejected'].includes(b.status)) await q(`update $S.builders set status = $1, credit = $2 where id = $3`, [b.status, text(b.credit, 80), item]);
  if (b.action === 'delete' && ['requests', 'builders'].includes(b.table)) await q(`delete from $S.${b.table} where id = $1`, [item]);
  if (b.action === 'hide') await q(`update $S.players set hidden = true where id = $1`, [text(b.player, 40)]);

  const [requests, builders, players] = await Promise.all([
    q(`select id, title, how, who, contact, status from $S.requests order by created desc limit 200`),
    q(`select id, name, handle, kind, about, link, credit, status from $S.builders order by created desc limit 200`),
    q(`select id, nick, played from $S.players where not hidden order by updated desc limit 200`),
  ]);
  res.status(200).json({ requests, builders, players });
});
