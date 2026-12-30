require('../public/photocopier/score.js'); require('../public/photocopier/game.js');
const assert = require('assert');
for (const level of ['easy', 'medium', 'hard']) {
  const d = Game.decode(Game.encode('2026-12-28', level, 91.4));
  assert.deepStrictEqual([d.day, d.level, d.score], ['2026-12-28', level, 91.4]);
  assert.deepStrictEqual(Game.daily('2026-12-29', level), Game.daily('2026-12-29', level));
  const t = Game.daily('2026-12-29', level);
  assert(Game.looksLike(t, t), 'the shape itself must count');
}
assert.strictEqual(Game.decode('nonsense'), null);
// Every listed game has its page, and every game with daily boards can be scored by the server.
require('../public/games.js');
const fs = require('fs'), path = require('path'), scorers = require('../api/_games');
for (const [id, game] of Object.entries(GAMES)) {
  assert(/^[a-z]{2,20}$/.test(id) && game.name && Number.isInteger(game.plays), id + ': check its entry in games.js');
  assert(fs.existsSync(path.join(__dirname, '../public', game.path, 'index.html')), id + ': no page at ' + game.path);
  if (Object.keys(game.levels).length) assert(scorers[id]?.score && scorers[id].incomplete, id + ': add api/_games/' + id + '.js');
}
console.log('ok');

// Sets, the extra library and the missed-part review.
let seed = 3; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647 - 0.5;
const rough = (p, j) => p.map((q, i) => ({ x: q.x * 0.8 + Math.sin(i / 7) * j + rnd() * 5, y: q.y * 0.8 + Math.cos(i / 9) * j + rnd() * 5 }));
const circle = Array.from({ length: 90 }, (_, i) => ({ x: 300 + 180 * Math.cos(i / 89 * 2 * Math.PI), y: 300 + 180 * Math.sin(i / 89 * 2 * Math.PI) }));
const avg = a => Math.round(a.reduce((s, x) => s + x, 0) / a.length);
for (const level of ['easy', 'medium', 'hard']) {
  for (const day of ['2026-12-29', '2027-01-02']) {
    const set = Game.set(day, level);
    assert.strictEqual(set.length, 5);
    assert.strictEqual(new Set(set.map(s => JSON.stringify(s))).size, 5, 'five different shapes');
    assert.deepStrictEqual(set[0], Game.daily(day, level));
  }
  const all = Array.from({ length: 30 }, (_, i) => Game.pool(level, i));
  const full = [], part = [], round = [], shaky = [];
  let fullComplete = 0, partFlagged = 0;
  for (const t of all) {
    const a = Game.review([rough(t, 9), rough(t, 12)], t);
    const half = t.slice(0, Math.floor(t.length * 0.65));
    const b = Game.review([rough(half, 9), rough(half, 12)], t);
    shaky.push(Game.review([rough(t, 25)], t).score); assert.strictEqual(a.score, Math.max(...a.scores), 'better attempt counts');
    full.push(a.score); part.push(b.score); round.push(Game.review([circle, circle], t).score);
    if (!a.miss.length) fullComplete++;
    if (b.miss.length || !b.like) partFlagged++;
  }
  console.log(level, 'different shapes', new Set(all.map(s => JSON.stringify(s))).size, '| avg score: whole', avg(full), 'shaky', avg(shaky), 'two-thirds', avg(part), 'circle', avg(round), '| whole marked complete', fullComplete, '/30, part flagged', partFlagged, '/30');
}

// Third Umpire: ten balls a day, the same for everyone, scored from the calls.
require('../public/umpire/rules.js');
for (const day of ['2026-12-29', '2027-01-02', '2027-03-15']) {
  const balls = Umpire.set(day);
  assert.deepStrictEqual(balls, Umpire.set(day), 'same day, same balls');
  assert.notDeepStrictEqual(balls, Umpire.set(day, 1), 'practice differs');
  assert.strictEqual(balls.length, 10);
  assert.strictEqual(balls.filter(b => Umpire.KINDS[b.kind].type === 'next').length, 5, 'half are predictions');
  assert(balls.every(b => b.answer >= 0 && b.answer < Umpire.KINDS[b.kind].options.length && b.margin >= 3));
  const perfect = balls.map(b => [b.answer, 400]);
  const wrong = balls.map(b => [(b.answer + 1) % Umpire.KINDS[b.kind].options.length, 400]);
  assert.strictEqual(scorers.umpire.score(day, 'daily', { calls: perfect }), 10000);
  assert.strictEqual(scorers.umpire.score(day, 'daily', { calls: wrong }), 0);
  assert.strictEqual(scorers.umpire.score(day, 'daily', { calls: perfect.map(([c]) => [c, 4000]) }), 5000);
  assert.strictEqual(scorers.umpire.score(day, 'daily', { calls: Array(10).fill(null) }), 0);
  for (const bad of [perfect.slice(1), perfect.map(([c]) => [c, -5]), perfect.map(() => [3, 100]), 'x'])
    assert.strictEqual(scorers.umpire.score(day, 'daily', { calls: bad }), null);
}
console.log('umpire ok');

// Check every daily set and the minimum gap between appearances.
const lastSeen = new Map();
const lineups = new Set();
for (let i = 0; i < 10626; i++) {
  const day = Game.isoDay(i);
  const logos = scorers.recall.daily(day);
  lineups.add(logos.map(logo => logo.name).join('/'));
  const rounds = logos.map(logo => [...logo.answers]);
  for (const logo of logos) {
    assert.strictEqual(logo.paths.length, logo.answers.length);
    assert(logo.answers.every(color => Recall.palette.includes(color)));
    if (lastSeen.has(logo.name)) assert(i - lastSeen.get(logo.name) >= 21);
    lastSeen.set(logo.name, i);
  }
  const score = () => scorers.recall.score(day, 'daily', { rounds });
  assert.strictEqual(score(), 100);
  const answer = rounds[0][0];
  rounds[0][0] = Recall.palette.find(color => !Recall.credit(color, answer));
  assert.strictEqual(score(), Math.round(1000 * (1 - 1 / rounds.flat().length)) / 10);
  rounds[0][0] = 'invalid';
  assert.strictEqual(score(), null);
  rounds.pop();
  assert.strictEqual(score(), null);
}
assert.strictEqual(lineups.size, 10626);
assert.strictEqual(lastSeen.size, 66);

const recallDay = Game.isoDay(0);
const recallLogos = scorers.recall.daily(recallDay);
for (const color of Recall.palette) {
  const rounds = recallLogos.map(logo => logo.answers.map(() => color));
  assert.notStrictEqual(scorers.recall.score(recallDay, 'daily', { rounds }), null);
}

const perfect = recallLogos.map(logo => logo.answers);
const missed = perfect.map(row => row.map(answer => Recall.palette.find(color => !Recall.credit(color, answer))));
// Close colors earn half marks, both ways round; far ones earn nothing.
assert.strictEqual(Recall.credit('Orange', 'Red'), 0.5);
assert.strictEqual(Recall.credit('Red', 'Orange'), 0.5);
assert.strictEqual(Recall.credit('Green', 'Red'), 0);
assert.strictEqual(Recall.credit('White', 'Black'), 0);
const nearly = perfect.map(row => [...row]);
const part = nearly.flat().length;
nearly[0][0] = Recall.palette.find(color => Recall.credit(color, perfect[0][0]) === 0.5) || nearly[0][0];
if (nearly[0][0] !== perfect[0][0]) assert.strictEqual(scorers.recall.score(recallDay, 'daily', { rounds: nearly }), Math.round(1000 * (part - 0.5) / part) / 10);
const hintedScore = (rounds, hints) => scorers.recall.score(recallDay, 'daily', { rounds, hints });
assert.strictEqual(hintedScore(perfect, 1), 95);
assert.strictEqual(hintedScore(perfect, 3), 85);
assert.strictEqual(hintedScore(missed, 3), 0);
for (const hints of [-1, 0.5, 4, '1', null]) assert.strictEqual(hintedScore(perfect, hints), null);

// A hint is charged once. Only locked answers may appear in the JSON response.
const { advance, view } = scorers.recall;
let run = { rounds: [], hints: 0, hint: false };
const change = request => advance(recallLogos, run, request);
const snapshot = () => JSON.parse(JSON.stringify(view(recallDay, run)));
assert(snapshot().logos.every(logo => !('answers' in logo)));
assert.strictEqual(change({ action: 'lock', index: 1, picks: perfect[1] }), null);
assert.strictEqual(change({ action: 'lock', index: 0, picks: ['invalid'] }), null);
const hint = { action: 'hint', index: 0 };
run = change(hint);
assert.strictEqual(change(hint), run);
assert.strictEqual(run.hints, 1);
assert.deepStrictEqual(snapshot().clue, Recall.palette.filter(color => perfect[0].includes(color)));
assert(snapshot().logos.every(logo => !('answers' in logo)));
for (const [index, picks] of perfect.entries()) {
  run = change({ action: 'lock', index, picks, hints: 0, score: 100 });
  assert.strictEqual(change({ action: 'lock', index, picks: missed[index] }), run);
  const response = snapshot();
  assert.deepStrictEqual(response.clue, []);
  assert.deepStrictEqual(response.logos[index].answers, picks);
  assert(response.logos.slice(index + 1).every(logo => !('answers' in logo)));
  assert.strictEqual(response.percent, index === 2 ? 95 : null);
}

// Every page counts its views.
for (const file of fs.readdirSync(path.join(__dirname, '../public'), { recursive: true }).filter(f => f.endsWith('.html')))
  assert(fs.readFileSync(path.join(__dirname, '../public', file), 'utf8').includes('/_vercel/insights/script.js'), file + ': add the analytics script');
console.log('analytics ok');
for (const [id, game] of Object.entries(GAMES)) assert(fs.readFileSync(path.join(__dirname, '../public', game.path, 'index.html'), 'utf8').includes('/name.js'), id + ': load /name.js so players can change their name');
console.log('names ok');

// Every page can be found: its own address and description, and a place in the sitemap.
const sitemap = fs.readFileSync(path.join(__dirname, '../public/sitemap.xml'), 'utf8');
for (const file of fs.readdirSync(path.join(__dirname, '../public'), { recursive: true }).filter(f => f.endsWith('index.html'))) {
  const url = 'https://quickplayclub.com/' + file.split(path.sep).join('/').replace('index.html', '');
  const page = fs.readFileSync(path.join(__dirname, '../public', file), 'utf8');
  assert(page.includes(`<link rel="canonical" href="${url}">`) && page.includes('<meta name="description"'), file + ': add the search tags (see CONTRIBUTING.md)');
  assert(sitemap.includes(`<loc>${url}</loc>`), file + ': add it to public/sitemap.xml');
}
console.log('search ok');

// The owner's review page: one line per browser.
const summarise = require('../review/stats');
const at = d => d + 'T12:00:00';
const seen = summarise({
  players: [{ id: 'aaaa-1', nick: 'SwiftBail', hidden: false }, { id: 'cccc-3', nick: 'Gone', hidden: true }],
  visits: [{ visitor: 'aaaa-1', game: 'umpire', at: at('2026-12-28'), opens: 3 }, { visitor: 'bbbb-2', game: 'umpire', at: at('2026-12-30'), opens: 1 }, { visitor: 'cccc-3', game: 'umpire', at: at('2026-12-28'), opens: 1 }],
  plays: [{ visitor: 'aaaa-1', game: 'umpire', at: at('2026-12-28') }, { visitor: 'aaaa-1', game: 'photocopier', at: at('2026-12-30') }]
}, '2026-12-30');
assert.deepStrictEqual(seen.totals, { browsers: 2, played: 1, returned: 1, fresh: 1 });
const swift = seen.browsers.find(b => b.code === 'aaaa');
assert.deepStrictEqual([swift.first, swift.last, swift.days, swift.played], ['2026-12-28', '2026-12-30', 2, { umpire: 1, photocopier: 1 }]);
console.log('review ok');

// Shootout: the server replays the kicks; a typed-in score or a short shootout is refused.
const kicks = require('../api/_games/shootout.js');
const { kick } = globalThis.Shootout;
const shot = (x, y, power) => ({ x, y, power });
assert.strictEqual(kick('2026-12-29', 0, shot(.5, .5, 1)).ball[1] < .5, true, 'too hard rises');
assert.strictEqual(kick('2026-12-29', 0, shot(0, .5, .7)).result, 'missed');
const five = Array.from({ length: 5 }, () => shot(.1, .5, .75));
assert.strictEqual(kicks.score('2026-12-29', 'daily', { kicks: five }), five.reduce((s, k, i) => s + kick('2026-12-29', i, k).points, 0));
assert.strictEqual(kicks.score('2026-12-29', 'daily', { kicks: five.slice(1) }), null);
assert.strictEqual(kicks.score('2026-12-29', 'daily', { score: 999 }), null);
assert.strictEqual(kicks.score('2026-12-29', 'daily', { kicks: [...five.slice(1), shot(2, 0, 0)] }), null);
console.log('shootout ok');

// Football Trivia: every question is complete, and answers are only shown after answering.
const trivia = require('../api/_games/trivia.js');
assert.strictEqual(trivia.BANK.length, 40);
assert(trivia.BANK.every(row => row.length === 6 && row.every(Boolean) && new Set(row.slice(1, 5)).size === 4));
assert.strictEqual(new Set(trivia.BANK.map(row => row[0])).size, 40);
const questions = trivia.daily('2026-12-29');
assert(trivia.view('2026-12-29', { picks: [] }).questions.every(q => !('answer' in q) && !('fact' in q)));
assert.strictEqual(trivia.advance(questions, { picks: [] }, { index: 1, pick: questions[1].answer }), null);
let answered = { picks: [] };
questions.forEach((q, index) => { answered = trivia.advance(questions, answered, { index, pick: q.answer }); });
assert.strictEqual(trivia.score('2026-12-29', 'daily', answered), 500);
assert.strictEqual(trivia.advance(questions, answered, { index: 0, pick: questions[0].options[0] }), answered);
console.log('trivia ok');

// Each player gets one guess per reveal. Retried requests cannot spend another guess.
const celebrity = scorers.celebrity;
const celebrityDay = '2026-12-30';
const portraits = celebrity.daily(celebrityDay);
assert.deepStrictEqual(celebrity.daily(celebrityDay), portraits);
const library = require('../api/_games/celebrity-portraits.json');
const castNames = new Set();
const creditPage = fs.readFileSync(path.join(__dirname, '../public/credits/index.html'), 'utf8');
for (const [category, people] of Object.entries(library)) {
  const rotation = new Set();
  for (let i = 0; i < people.length; i++) {
    const date = new Date(Date.UTC(2026, 11, 30 + i)).toISOString().slice(0, 10);
    const q = celebrity.daily(date).find(question => question.category === category);
    assert(!castNames.has(q.answer), 'duplicate celebrity: ' + q.answer);
    castNames.add(q.answer);
    rotation.add(q.portrait);
    const [center, top, brow, chin] = q.face;
    assert(center > 0 && center < 180 && top < brow && brow < (top + chin) / 2, q.answer);
    assert(fs.existsSync(path.join(__dirname, '../public', q.portrait)), q.portrait + ': portrait missing');
    assert(creditPage.includes('>' + q.answer.replaceAll("'", '&#x27;') + '</a>'), q.answer + ': missing credit');
    if (q.aliases?.includes('CR7')) {
      const miss = celebrity.advance([q], { rounds: [] }, { action: 'answer', index: 0, stage: 0, pick: 'CR8' });
      assert.strictEqual(miss.rounds[0].correct, false);
    }
    for (const pick of [q.answer, ...(q.aliases || [])]) {
      const state = celebrity.advance([q], { rounds: [] }, { action: 'answer', index: 0, stage: 0, pick });
      assert(state.rounds[0].correct, pick + ': name should be accepted');
    }
  }
  assert.strictEqual(rotation.size, people.length);
}
let cast = { rounds: [] };
const guess = (index, stage, pick) => celebrity.advance(portraits, cast, { action: pick === undefined ? 'skip' : 'answer', index, stage, pick });
const visibleCast = () => celebrity.view(portraits, cast).rounds;
assert.deepStrictEqual(visibleCast().slice(1), [null, null]);
assert(!('options' in visibleCast()[0]) && !('answer' in visibleCast()[0]));
assert.strictEqual(guess(0, 0, '  '), null);
assert.strictEqual(guess(0, 1), null);
cast = guess(0, 0, 'Miss');
assert.strictEqual(guess(0, 0, portraits[0].answer), cast);
assert.strictEqual(guess(1, 0), null);
assert.strictEqual(visibleCast()[0].stage, 1);
cast = guess(0, 1, portraits[0].answer.toUpperCase());
assert(visibleCast()[0].correct && !('points' in visibleCast()[0]));
assert.strictEqual(visibleCast()[0].stage, 1);
assert.strictEqual(guess(0, 2), cast);
cast = guess(1, 0);
assert(!('value' in visibleCast()[1]) && !('nextValue' in visibleCast()[1]));
cast = guess(1, 1);
const withReveals = guess(1, 2, portraits[1].answer);
const completeCast = celebrity.advance(portraits, withReveals, { action: 'answer', index: 2, stage: 0, pick: portraits[2].answer });
assert.deepStrictEqual(celebrity.view(portraits, completeCast).rounds.map(r => r.points), [75, 20, 100]);
assert.strictEqual(visibleCast()[1].stage, 2);
assert(!('answer' in visibleCast()[1]));
cast = guess(1, 2, 'Incorrect');
assert.strictEqual(visibleCast()[1].answer, portraits[1].answer);
assert(!visibleCast()[1].correct && !('points' in visibleCast()[1]));
assert.strictEqual(celebrity.score(celebrityDay, 'daily', cast), null);
cast = guess(2, 0, portraits[2].answer);
assert.strictEqual(celebrity.score(celebrityDay, 'daily', cast), 175);
assert.strictEqual(celebrity.score(celebrityDay, 'daily', { score: 300 }), null);
assert(!JSON.stringify(cast).includes('Incorrect'));
console.log('celebrity ok');


// Super Over: the server replays the over; no typed-in score, unfinished over or extra ball counts.
const over = require('../api/_games/over.js');
const { play, target, delivery } = globalThis.Over;
const bestShot = (day, n) => { let top = { runs: -1 }; for (let a = -120; a <= 120; a += 10) for (const loft of [0, 1]) { const shot = { a, t: 0, loft }, out = globalThis.Over.hit(day, n, shot); if (!out.out && out.runs > top.runs) top = { runs: out.runs, shot }; } return top.shot; };
const winning = day => { const shots = []; while (!play(day, shots).over) shots.push(bestShot(day, shots.length)); return shots; };
const best = winning('2026-12-29');
assert.strictEqual(play('2026-12-29', best).won, true);
assert.strictEqual(over.score('2026-12-29', 'daily', { shots: best }), play('2026-12-29', best).points);
assert.strictEqual(over.score('2026-12-29', 'daily', { shots: best.slice(1) }), null);
assert.strictEqual(over.score('2026-12-29', 'daily', { shots: [...best, null] }), null);
assert.strictEqual(over.score('2026-12-29', 'daily', { score: 9999 }), null);
for (const bad of [{ side: 1, t: 0 }, { a: 1.5, t: 0, loft: 0 }, { a: 0, t: 0, loft: 2 }, { a: 200, t: 0, loft: 0 }, { a: 0, t: 'x', loft: 0 }]) assert.strictEqual(over.score('2026-12-29', 'daily', { shots: [bad, bad, bad, bad, bad, bad] }), null);
for (let n = 0; n < 200; n++) { const goal = target(`day ${n}`); assert(goal >= 13 && goal <= 19); assert(play(`day ${n}`, winning(`day ${n}`)).won, 'every day can be won'); }
console.log('over ok');

// Country Cup: answers stay hidden, the server times them, and every day's five rounds are sound.
{
const cup = require('../api/_games/cup.js');
for (let n = 0; n < 400; n++) {
  const day = new Date(Date.UTC(2026, 11, 1) + n * 86400000).toISOString().slice(0, 10);
  const rounds = cup.daily(day);
  for (const r of rounds) {
    if (r.kind === 'choice') assert(r.options.length === 4 && new Set(r.options).size === 4 && r.options.includes(r.answer), `${day} ${r.title}`);
    else assert(r.options.length === 3 && r.answer.split('|').length === 3, `${day} population`);
  }
}
let run = { country: 'IN', picks: [] };
const five = cup.daily('2026-12-29');
assert(cup.view('2026-12-29', run).rounds.every(r => r === null));
assert.strictEqual(cup.step(five, run, { action: 'answer', index: 0, pick: five[0].answer }, 0), null, 'no answer before the clock starts');
five.forEach((q, index) => {
  run = cup.step(five, run, { action: 'show', index }, 1000);
  assert(!('answer' in cup.view('2026-12-29', run).rounds[index]));
  run = cup.step(five, run, { action: 'answer', index, pick: q.answer }, index === 4 ? 60000 : 2000);
});
assert.strictEqual(cup.score('2026-12-29', 'daily', run), 4 * 145, 'a late answer scores nothing');
assert.strictEqual(cup.score('2026-12-29', 'daily', { picks: run.picks.slice(1) }), null);
console.log('cup ok');
}

// One Liar: one possible answer per case, nothing given away early, and the server keeps time.
{
const liar = require('../api/_games/liar.js'), { make, lies } = globalThis.Cases;
for (let n = 0; n < 400; n++) for (const level of [0, 1, 2]) {
  const c = make('test ' + n, level);
  assert.deepStrictEqual(c.people.flatMap((_, t) => lies(c, t).length === 1 ? [t] : []), [c.thief], 'exactly one suspect fits');
  assert.strictEqual(new Set(c.people.map(p => p.name)).size, 4 + level);
}
const cases = liar.daily('2026-12-30'), wrong = i => (cases[i].thief + 1) % cases[i].people.length;
assert.deepStrictEqual(liar.daily('2026-12-30'), cases, 'the same for everyone');
const step = (state, action, index, pick, now) => liar.advance(cases, state, { action, index, pick }, now);
let run = { cases: [] };
assert.strictEqual(step(run, 'accuse', 0, cases[0].thief, 0), null, 'open it first');
assert.strictEqual(step(run, 'open', 1, null, 0), null, 'in order');
run = step(run, 'open', 0, null, 1000);
assert.strictEqual(step(run, 'open', 0, null, 9000), run, 'reopening does not reset the clock');
assert.strictEqual(step(run, 'open', 1, null, 1000), null, 'finish the first one first');
const seen = liar.view(cases, run, 1000).cases;
assert(!('thief' in seen[0]) && !('liar' in seen[0]) && seen[1] === null);
assert.strictEqual(step(run, 'accuse', 0, 9, 1000), null);
run = step(run, 'accuse', 0, cases[0].thief, 61000); // half the bonus is left after a minute
assert.strictEqual(run.cases[0].points, 125);
assert.strictEqual(step(run, 'accuse', 0, wrong(0), 62000), run, 'a closed case stays closed');
run = step(run, 'open', 1, null, 0);
run = step(run, 'accuse', 1, wrong(1), 1);
assert(!('thief' in liar.view(cases, run, 2).cases[1]), 'one wrong guess gives nothing away');
assert.strictEqual(step(run, 'accuse', 1, wrong(1), 2), run, 'a double tap is not a second guess');
run = step(run, 'accuse', 1, cases[1].thief, 2);
assert.strictEqual(run.cases[1].points, 100);
assert.strictEqual(liar.score('2026-12-30', 'daily', run), null);
run = step(run, 'open', 2, null, 0);
run = step(run, 'accuse', 2, cases[2].thief, 999999);
assert.strictEqual(liar.score('2026-12-30', 'daily', run), 525);
assert.strictEqual(liar.score('2026-12-30', 'daily', { score: 900 }), null);
console.log('liar ok');

// Crack the Safe: one code fits, every clue is needed, and the server gives nothing away early.
const safe = require('../api/_games/safe.js'), { make: lock, solve } = globalThis.Codes;
for (let n = 0; n < 60; n++) for (const level of [0, 1, 2]) {
  const s = lock('test ' + n, level);
  assert.deepStrictEqual(solve(s.size, s.clues), [s.code], 'exactly one code fits');
  assert(s.clues.every((_, i) => solve(s.size, s.clues.filter((_, j) => j !== i)).length > 1), 'no clue to spare');
}
const safes = safe.daily('2026-12-30'), turn = (state, action, index, pick, now) => safe.advance(safes, state, { action, index, pick }, now);
const off = i => [...safes[i].code].reverse();
let open = { safes: [] };
assert.strictEqual(turn(open, 'try', 0, safes[0].code, 0), null, 'open it first');
assert.strictEqual(turn(open, 'open', 1, null, 0), null, 'in order');
open = turn(open, 'open', 0, null, 1000);
assert.strictEqual(turn(open, 'open', 0, null, 9000), open, 'reopening does not reset the clock');
for (const bad of [null, 'abc', [1, 2], [1, 1, 2], [1, 2, 10], [1, 2, '3'], [1, 2, 3, 4]]) assert.strictEqual(turn(open, 'try', 0, bad, 1000), null);
assert(!('code' in safe.view(safes, open, 1000).safes[0]) && safe.view(safes, open, 1000).safes[1] === null);
open = turn(open, 'try', 0, safes[0].code, 91000); // half the bonus is left after a minute and a half
assert.strictEqual(open.safes[0].points, 125);
open = turn(turn(open, 'open', 1, null, 0), 'try', 1, off(1), 1);
assert(!('code' in safe.view(safes, open, 2).safes[1]), 'one wrong try gives nothing away');
assert.strictEqual(turn(open, 'try', 1, off(1), 2), open, 'a double tap is not a second try');
open = turn(open, 'try', 1, safes[1].code, 2);
assert.strictEqual(open.safes[1].points, 100);
assert.strictEqual(safe.score('2026-12-30', 'daily', open), null);
open = turn(turn(open, 'open', 2, null, 0), 'try', 2, safes[2].code, 999999);
assert.strictEqual(safe.score('2026-12-30', 'daily', open), 525);
assert.strictEqual(safe.score('2026-12-30', 'daily', { score: 900 }), null);
console.log('safe ok');
}
