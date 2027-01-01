// Database, limits and small helpers. Files starting with _ are not web addresses.
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

// A local preview uses its own schema, so test entries never show on the live site.
const schema = /^[a-z_]+$/.test(process.env.DB_SCHEMA || '') ? process.env.DB_SCHEMA : 'public';
let client, ready;
function db() {
  client ||= neon(process.env.DATABASE_URL);
  const q = (text, values = []) => client.query(text.replace(/\$S\./g, `${schema}.`), values);
  ready ||= (async () => {
    for (const sql of [
      `create schema if not exists ${schema}`,
      `create table if not exists $S.players (id text primary key, nick text not null, played int not null default 0, hidden boolean not null default false, updated timestamptz not null default now())`,
      `alter table $S.players add column if not exists continent text not null default ''`,
      `create table if not exists $S.trivia_runs (day date not null, visitor text not null, state jsonb not null, primary key (day, visitor))`,
      `create table if not exists $S.celebrity_sets (day date not null, region text not null, visitor text not null, state jsonb not null, primary key (day, region, visitor))`,
      `create table if not exists $S.liar_runs (day date not null, visitor text not null, state jsonb not null, primary key (day, visitor))`,
      `create table if not exists $S.safe_runs (day date not null, visitor text not null, state jsonb not null, primary key (day, visitor))`,
      `create table if not exists $S.cup_runs (day date not null, visitor text not null, state jsonb not null, primary key (day, visitor))`,
      `create table if not exists $S.votes (idea text not null, voter text not null, primary key (idea, voter))`,
      `create table if not exists $S.requests (id serial primary key, title text not null, how text not null, who text not null, contact text not null, status text not null default 'new', created timestamptz not null default now())`,
      `create table if not exists $S.builders (id serial primary key, name text not null, handle text not null, kind text not null, about text not null, link text not null, credit text not null default '', status text not null default 'new', created timestamptz not null default now())`,
      `create table if not exists $S.visits (game text not null, visitor text not null, at timestamptz not null default now(), primary key (game, visitor))`,
      // One row per browser (unique visitors); opens adds up every time it comes back.
      `alter table $S.visits add column if not exists opens int not null default 1`,
      // One row per game played: a set of shapes, however many are drawn.
      `create table if not exists $S.plays (game text not null, visitor text not null, play text not null, at timestamptz not null default now(), primary key (game, visitor, play))`,
      `create table if not exists $S.recall_runs (day date not null, visitor text not null, state jsonb not null, primary key (day, visitor))`,
      // One score per browser, level and day: the best round counts.
      `create table if not exists $S.scores (day text not null, level text not null, visitor text not null, score real not null, at timestamptz not null default now(), primary key (day, level, visitor))`,
      // Only aggregate counts for the previous day's Sum Snake replay. No player IDs or paths.
      `create table if not exists $S.snake_traps (day text, trail smallint, step smallint, tile smallint, hits int not null default 1, primary key (day, trail, step, tile))`,
      `create table if not exists $S.hits (who text not null, at timestamptz not null default now())`,
    ]) await q(sql);
  })().catch(e => { ready = null; throw e; });
  return ready.then(() => q);
}

const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex');

// At most `max` actions of one kind per hour from one address. The address is stored only as a hash.
async function allow(q, req, kind, max) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  const who = kind + ':' + hash(ip + process.env.DATABASE_URL);
  await q(`delete from $S.hits where at < now() - interval '1 hour'`);
  const [{ n }] = await q(`select count(*)::int as n from $S.hits where who = $1`, [who]);
  if (n >= max) return false;
  await q(`insert into $S.hits (who) values ($1)`, [who]);
  return true;
}

// Only JSON sent by this site's own pages.
function body(req, max = 4000) {
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) return null;
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) return null;
  return req.body && typeof req.body === 'object' && JSON.stringify(req.body).length < max ? req.body : null;
}

const text = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

const handler = fn => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try { await fn(req, res, await db()); }
  catch (e) { console.error(e.message); res.status(500).json({ error: 'Something went wrong. Try again soon.' }); }
};

module.exports = { handler, allow, body, text, hash, crypto };
