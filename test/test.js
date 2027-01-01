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

require('../public/rounds.js');
// Third Umpire: ten balls a day, the same for everyone, scored from the calls.
require('../public/umpire/rules.js');
for (const day of ['2026-12-29', '2027-01-02', '2027-03-15']) {
  const balls = Umpire.set(day);
  assert.deepStrictEqual(balls, Umpire.set(day), 'same day, same balls');
  assert.notDeepStrictEqual(balls, Umpire.set(Rounds.key(day, 1)), 'playing again gives new balls');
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
// Club bots: every game has some, from a known place, and the server never hears of them.
require('../public/bots.js');
for (const id of Object.keys(GAMES)) {
  const list = Object.entries(TO_BEAT[id] || {});
  assert(list.length > 1 && list.every(([b, n], i) => BOTS[b] && CONTINENTS[BOTS[b].home] && n > 0 && (!i || n < list[i - 1][1])), id + ': add scores to beat in bots.js, highest first');
}
for (const file of fs.readdirSync(path.join(__dirname, '../api'), { recursive: true }).filter(f => f.endsWith('.js'))) assert(!/bots\.js|TO_BEAT/.test(fs.readFileSync(path.join(__dirname, '../api', file), 'utf8')), file + ': bots must stay off the real boards');
console.log('bots ok');
// Rules popup: a page that loads it has rules to show, and loads it before the game's own script.
for (const [id, game] of Object.entries(GAMES)) {
  const page = fs.readFileSync(path.join(__dirname, '../public', game.path, 'index.html'), 'utf8'), at = page.indexOf('src="/help.js"');
  assert.strictEqual(at > 0, page.includes('<template id="rules">'), id + ': /help.js and <template id="rules"> go together');
  if (at > 0) assert(page.includes('data-me') && page.includes('/help.css') && page.indexOf('<template id="rules">') < at && at < page.indexOf('src="app.js"'), id + ': link /help.css, then the rules, then /help.js, then the game');
}
for (const id of ['liar', 'safe', 'over']) assert(fs.readFileSync(path.join(__dirname, '../public', id, 'index.html'), 'utf8').includes('/help.js'), id + ': keep its rules popup');
console.log('help ok');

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

// Regional sets and cumulative first-attempt scores.
const celebrity = scorers.celebrity;
assert.deepStrictEqual(celebrity.streaks([]), { current: 0, best: 0 });
assert.deepStrictEqual(celebrity.streaks([true, true, false, true].map(correct => ({ correct }))), { current: 1, best: 2 });
const library = require('../api/_games/celebrity-portraits.json');
const creditPage = fs.readFileSync(path.join(__dirname, '../public/credits/index.html'), 'utf8');
const cycle = '2026-12-30';
assert.strictEqual(celebrity.period(Date.parse('2027-01-01T23:59:59Z')), cycle);
assert.strictEqual(celebrity.period(Date.parse('2027-01-02T00:00:00Z')), '2027-01-02');
for (const region of Object.keys(GAMES.celebrity.levels)) {
  const people = celebrity.set(cycle, region);
  assert.strictEqual(new Set(people.map(p => p.answer)).size, 15);
  assert.deepStrictEqual(people, celebrity.set(cycle, region));
  assert.strictEqual(new Set([...people, ...celebrity.set('2027-01-02', region)].map(p => p.answer)).size, 30);
  for (const q of library[region]) {
    assert(fs.existsSync(path.join(__dirname, '../public', q.portrait)), q.portrait);
    assert(fs.statSync(path.join(__dirname, '../public', q.portrait)).size < 80000, q.portrait + ' is too large: crop it to the face and save it as a JPG');
    assert(creditPage.includes('>' + q.answer.replaceAll("'", '&#x27;') + '</a>'), q.answer);
    for (const name of [q.answer, ...(q.aliases || [])]) assert(celebrity.matches(q, name));
  }
  let faces = [];
  const play = (index, stage, pick) => celebrity.advance(people, faces, { index, stage, pick, action: pick ? 'answer' : 'hint' });
  assert.strictEqual(play(1, 0), null);
  assert(!('answer' in celebrity.view(people, faces).current));
  faces = play(0, 0);
  assert.strictEqual(play(0, 0), faces);
  assert.strictEqual(faces[0].misses, 0);
  faces = play(0, 1, people[0].answer);
  faces = play(1, 0, 'wrong guess');
  faces = play(1, 1, people[1].answer);
  faces = play(2, 0, 'wrong guess');
  faces = play(2, 1, 'wrong guess');
  assert.deepStrictEqual(celebrity.view(people, faces).results.map(r => r.points), [90, 75, 0]);
  for (let i = 3; i < 15; i++) {
    faces = play(i, 0, people[i].answer);
    const completed = Math.floor((i + 1) / 5);
    assert.strictEqual(celebrity.score(cycle, region, { faces }), completed ? completed * 500 - 135 : null);
  }
  assert.strictEqual(play(0, 0), faces);
  assert.strictEqual(celebrity.view(people, faces).current, undefined);
}
for (const [category, people] of Object.entries(library)) {
  for (const audience of Object.keys(CONTINENTS)) {
    const ranked = celebrity.set(cycle, category, audience);
    const familiar = new Set(people.filter(person => person.markets.includes(audience)).map(person => person.answer));
    assert.strictEqual(ranked.filter(person => familiar.has(person.answer)).length, Math.min(11, familiar.size));
    assert.strictEqual(new Set(ranked.map(person => person.answer)).size, 15);
    const eligible = new Set(people.filter(person => person.crossover || familiar.has(person.answer)).map(person => person.answer));
    assert(ranked.every(person => eligible.has(person.answer)));
    assert.deepStrictEqual(ranked, celebrity.set(cycle, category, audience));
  }
}
assert.notDeepStrictEqual(celebrity.set(cycle, 'movies', 'as'), celebrity.set(cycle, 'movies', 'eu'));
// From the second set on, a face stays away for at least the next two sets.
for (const category of Object.keys(library)) {
  for (const audience of ['', ...Object.keys(CONTINENTS)]) {
    const sets = Array.from({ length: 40 }, (_, i) => celebrity.set(celebrity.period(Date.parse(cycle) + (i + 1) * 3 * 86400000), category, audience).map(person => person.answer));
    sets.forEach((names, i) => assert.strictEqual(new Set([...names, ...(sets[i + 1] || []), ...(sets[i + 2] || [])]).size,
      15 * Math.min(3, sets.length - i), `${category} ${audience}: faces repeat too soon`));
  }
}
const asiaOnly = new Set(library.movies.filter(person => person.markets.includes('as') &&
  !person.markets.includes('af') && !person.crossover).map(person => person.answer));
for (let i = 0; i < 60; i++) {
  const day = celebrity.period(Date.parse(cycle) + i * 3 * 86400000);
  assert(celebrity.set(day, 'movies', 'af').every(person => !asiaOnly.has(person.answer)));
}
for (const pick of ['Rock', 'the rock', 'Dwayne', 'Johnson']) assert(celebrity.matches(library.movies.find(p => p.answer === 'Dwayne Johnson'), pick));
for (const pick of ['Virat', 'Kohli', 'Virt', ' VIRÁTkohli ']) assert(celebrity.matches({ answer: 'Virat Kohli' }, pick));
for (const [answer, miss] of [['RM', 'RN'], ['SZA', 'SA'], ['SZA', 'SZAA'], ['CR7', 'CR8']]) {
  assert(!celebrity.matches({ answer }, miss));
}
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
for (let n = 0; n < 200; n++) { const goal = target(`day ${n}`); assert.strictEqual(goal, 15); assert(play(`day ${n}`, winning(`day ${n}`)).won, 'every day can be won'); }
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
// Reading the rules stops the clock, for 30 seconds a case at most.
let rest = step(step({ cases: [] }, 'open', 0, null, 0), 'pause', 0, null, 10000);
assert.strictEqual(step(rest, 'pause', 0, null, 15000), rest, 'pausing twice is one pause');
assert.strictEqual(liar.view(cases, rest, 25000).cases[0].spent, 10000, 'stopped');
rest = step(rest, 'resume', 0, null, 30000);
assert.strictEqual(step(rest, 'resume', 0, null, 31000), rest);
assert.strictEqual(liar.view(cases, rest, 40000).cases[0].spent, 20000, 'running again');
rest = step(rest, 'pause', 0, null, 40000);
assert.strictEqual(liar.view(cases, rest, 100000).cases[0].spent, 70000, 'no more than 30 seconds in all');
assert.strictEqual(step(rest, 'accuse', 0, cases[0].thief, 90000).cases[0].points, 125, 'a guess counts the time given back');
const once = step(step(step({ cases: [] }, 'open', 0, null, 0), 'pause', 0, null, 0), 'accuse', 0, wrong(0), 5000);
assert.strictEqual(liar.view(cases, once, 9000).cases[0].spent, 4000, 'a guess starts the clock again');
assert.strictEqual(step({ cases: [] }, 'pause', 0, null, 0), null, 'nothing to pause');
assert.strictEqual(step(run, 'pause', 0, null, 0), run, 'a closed case has no clock');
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
let still = turn(turn({ safes: [] }, 'open', 0, null, 0), 'pause', 0, null, 10000);
assert.strictEqual(safe.view(safes, still, 25000).safes[0].spent, 10000, 'reading the rules stops the clock');
still = turn(still, 'resume', 0, null, 100000);
assert.strictEqual(safe.view(safes, still, 100000).safes[0].spent, 70000, 'for 30 seconds at most');
assert.strictEqual(turn(still, 'try', 0, safes[0].code, 120000).safes[0].points, 125);
assert.strictEqual(turn(open, 'pause', 0, null, 0), open, 'a finished safe has no clock');
console.log('safe ok');
}

// A finished round reaches its board even if the browser never asked for it; an unfinished one does not.
(async () => {
  const { catchUp } = require('../api/_finished');
  const shut = points => ({ at: 1, picks: [0], points }), saved = [];
  const runs = { won: [150, 300, 450], mixed: [0, 200, 385], lost: [0, 0, 0], halfway: [150, 200] };
  const q = async (sql, v) => {
    if (/^select/.test(sql)) return Object.entries(runs).map(([visitor, points]) => ({ visitor, state: { cases: points.map(shut) } }));
    saved.push([v[1], v[2], v[3]]);
  };
  await catchUp(q, '2026-12-30', ['liar', 'shootout'], async () => {});
  assert.deepStrictEqual(saved, [['liar:daily', 'won', 900], ['liar:daily', 'mixed', 585], ['liar:daily', 'lost', 0]]);
  console.log('finished ok');
})().catch(e => { console.error(e); process.exit(1); });

const { week, setsFrom } = require('../api/_week');
for (const day of ['2026-12-28', '2026-12-30', '2027-01-03']) assert.deepStrictEqual(week(day), ['2026-12-28', '2027-01-03'], 'Monday to Sunday, across the new year');
assert.deepStrictEqual(week('2027-01-04'), ['2027-01-04', '2027-01-10'], 'a new board on Monday');
assert.strictEqual(setsFrom('2027-01-04'), '2027-01-02');
console.log('week ok');
// Every round counts, and nothing that looks like a score but is not: players took practice points for real ones.
for (const id of Object.keys(GAMES)) for (const file of ['app.js', 'index.html']) {
  assert(!/practi[cs]e|not ranked|unranked/i.test(fs.readFileSync(path.join(__dirname, '../public', id, file), 'utf8')), `${id}/${file}: no practice rounds`);
}
// Playing again: a new puzzle each time, only after finishing, and a repeated request changes nothing.
{
  const { again } = require('../api/_play'), { key } = Rounds, day = '2026-12-30';
  assert.strictEqual(key(day), day); assert.strictEqual(key(day, 0), day);
  for (const bad of [-1, 1.5, '1', null, Rounds.MOST + 1]) assert.strictEqual(key(day, bad), null);
  const empty = { picks: [] }, over1 = { picks: [1], round: 1 };
  assert.deepStrictEqual(again({ picks: [1] }, 0, true, empty), { picks: [], round: 1 });
  assert.deepStrictEqual(again(over1, 1, true, empty), { picks: [], round: 2 });
  assert.strictEqual(again(over1, 0, true, empty), over1, 'a double tap starts one round, not two');
  assert.strictEqual(again(over1, 1, false, empty), null, 'finish this one first');
  const rounds = n => Array.from({ length: n }, (_, i) => key(day, i));
  const asked = rounds(8).flatMap(d => scorers.trivia.daily(d).map(q => q.question));
  assert.strictEqual(new Set(asked).size, 40, 'every football question comes up before any repeats');
  for (const make of [d => Umpire.set(d), d => scorers.liar.daily(d), d => scorers.safe.daily(d), d => scorers.recall.daily(d), d => scorers.cup.daily(d), d => Game.set(d, 'easy')]) {
    assert.strictEqual(new Set(rounds(4).map(d => JSON.stringify(make(d)))).size, 4, 'four rounds, four puzzles');
  }
  const kicks = Array(5).fill({ x: .9, y: .5, power: .75 }), points = n => scorers.shootout.score(day, 'daily', { kicks, round: n });
  assert.strictEqual(points(undefined), points(0)); assert.strictEqual(points(-1), null);
  assert(new Set([0, 1, 2, 3, 4, 5].map(points)).size > 1, 'the keeper changes');
  for (const category of Object.keys(GAMES.celebrity.levels)) for (const audience of ['', ...Object.keys(CONTINENTS)]) {
    const names = (d, n) => scorers.celebrity.set(d, category, audience, n).map(p => p.answer);
    assert.strictEqual(new Set([0, 1, 2].flatMap(n => names('2027-01-02', n))).size, 45, `${category} ${audience}: three rounds share nobody`);
    assert(!names('2027-01-02', 1).some(name => names('2027-01-05', 0).includes(name)), 'one more go does not give away the next set');
  }
  console.log('again ok');
}

// Jam Out, Hit the Number and Crickillion: every puzzle can be solved, and the server scores only what was played.
{
  const { Jam, Numbers, Crickillion, QUESTIONS } = globalThis, scorers = require('../api/_games');
  const days = Array.from({ length: 40 }, (_, i) => new Date(Date.parse('2027-01-01') + i * 86400000).toISOString().slice(0, 10));
  for (const day of days) {
    const boards = Jam.BOARDS.map((b, n) => {
      const cars = Jam.board(day, n), gone = new Set(), taps = [];
      assert(cars.length >= b.cars - 3, `${day} street ${n}: only ${cars.length} vehicles`);
      while (gone.size < cars.length) {
        const id = cars.findIndex((c, i) => !gone.has(i) && Jam.blocker(cars, b.size, gone, i) < 0);
        assert(id >= 0, `${day} street ${n}: stuck`);
        gone.add(id); taps.push(id);
      }
      return { taps, ms: 90000 };
    });
    assert.strictEqual(scorers.jam.score(day, 'daily', { boards }), 600);
    assert.strictEqual(scorers.jam.score(day, 'daily', { boards: boards.slice(1) }), null);
    assert.strictEqual(scorers.jam.score(day, 'daily', { boards: [{ taps: [0, 0], ms: 5000 }, ...boards.slice(1)] }), null);
  }
  for (const day of days.slice(0, 10)) for (const [n, level] of Numbers.LEVELS.entries()) {
    const p = Numbers.puzzle(day, n);
    assert.strictEqual(p.numbers.length, level.tiles);
    assert.strictEqual(p.solution.length, level.need - 1, `${day} ${n}: a shorter way exists`);
    assert(p.solution.at(-1).endsWith('= ' + p.target));
  }
  assert.strictEqual(scorers.number.score(days[0], 'daily', { puzzles: Array(3).fill({ moves: [], ms: 5000 }) }), 0);
  assert.strictEqual(scorers.number.score(days[0], 'daily', { puzzles: Array(3).fill({ moves: [[0, '+', 0]], ms: 5000 }) }), null);
  assert(QUESTIONS.length >= 40, 'enough prompts that rounds do not repeat at once');
  assert.strictEqual(new Set(QUESTIONS.map(q => q.ask)).size, QUESTIONS.length);
  for (const q of QUESTIONS) for (const [g, group] of q.groups.entries()) for (const answer of group) for (const name of answer.split('|')) {
    assert.strictEqual(Crickillion.judge(q, name).points, Math.round(100 * (g + 1) / q.groups.length), `${q.ask}: ${name}`);
  }
  assert.strictEqual(Crickillion.judge(QUESTIONS[0], 'Virat Kohli').points, 0);
  assert.strictEqual(scorers.crickillion.score(days[0], 'daily', { answers: Array(7).fill('') }), 0);
  console.log('trio ok');
}

// Homepage moods: every game can be found through at least one, and none points at a game that does not exist.
{
  require('../public/moods.js');
  const listed = Object.values(globalThis.MOODS).flatMap(m => m.games);
  for (const id of listed) assert(Object.hasOwn(GAMES, id), 'moods.js: unknown game ' + id);
  for (const id of Object.keys(GAMES)) assert(listed.includes(id), id + ': add it to a mood in public/moods.js');
  console.log('moods ok');
}

// Jam Out: streets must stay solvable, and most vehicles must be shut in at the start.
{
  const { Jam } = globalThis;
  Jam.BOARDS.forEach((b, n) => {
    let free = 0, all = 0;
    for (let s = 0; s < 100; s++) {
      const cars = Jam.board('level' + s, n), gone = new Set();
      assert.strictEqual(cars.length, b.cars, 'every street is full');
      all += cars.length;
      free += cars.filter((_, i) => Jam.blocker(cars, b.size, gone, i) < 0).length;
      for (let moved = true; moved;) {
        moved = false;
        cars.forEach((_, i) => { if (!gone.has(i) && Jam.blocker(cars, b.size, gone, i) < 0) { gone.add(i); moved = true; } });
      }
      assert.strictEqual(gone.size, cars.length, 'every street can be cleared');
    }
    assert(free / all < .4, 'too many vehicles are free at the start');
  });
  console.log('jam difficulty ok');
}

// Been Here? The client and the server must agree on all five stops and their scores.
{
  const { places, size, itinerary, identify, score } = globalThis.BeenHere;
  const day = '2027-01-01';
  const credits = require('../public/beenhere/credits.json');
  const photos = places.flatMap(p => p.photos);
  assert.strictEqual(new Set(photos).size, 3 * places.length);
  assert.strictEqual(new Set(photos.map(id => credits[id].source)).size, photos.length, 'use different photos for each clue');
  for (const p of places) {
    assert(p.x > 0 && p.y > 0 && p.x < 1100 && p.y < 1000, p.name + ' must be on the map');
    assert.strictEqual(p.photos.length, 3);
    assert.strictEqual(p.views.length, 3);
    assert(p.aliases.some(alias => /[ಅ-೯]/.test(alias)), p.name + ' needs a Kannada name');
    for (const alias of [p.name, ...p.aliases]) assert.strictEqual(identify(alias), p.id, alias);
    for (const id of p.photos) {
      const c = credits[id];
      assert(c.name && c.author && c.license && c.source.startsWith('https://') && c.link.startsWith('https://'));
      const bytes = fs.readFileSync(path.join(__dirname, '../public/beenhere/photos', id + '.jpg'));
      assert(bytes[0] === 255 && bytes[1] === 216 && !bytes.includes('Exif\0'), id + ': use a JPEG without identifying metadata');
    }
  }
  assert.strictEqual(identify(' M.T.R. Bengaluru '), identify('Mavalli Tiffin Rooms'));
  assert.strictEqual(identify('Vidhana Souhda'), identify('Vidhana Soudha'));
  assert.strictEqual(identify('MPR'), null);
  assert.strictEqual(identify('Bengaluru'), null);

  const { shift } = require('../api/_week');
  for (let i = 0; i < 366; i++) {
    const date = shift(day, i), stops = itinerary(date);
    assert.strictEqual(stops.length, size);
    assert.deepStrictEqual(stops, itinerary(date, 0));
    const tomorrow = itinerary(shift(date, 1)).map(p => p.id);
    assert(stops.every(p => !tomorrow.includes(p.id)), 'avoid back-to-back daily repeats');
    const firstFour = [0, 1, 2, 3].flatMap(r => itinerary(date, r).map(p => p.id));
    assert.strictEqual(new Set(firstFour).size, size * 4, 'replays should give new places');
  }
  const board = (spots, round = 0, level = 'daily') => scorers.beenhere.score(day, level, { spots, round, score: 9999 });
  const [a, b, c, d] = itinerary(day), misses = [null, null, null];
  const mixed = [{ picks: [a.id] }, { picks: [null, b.id] }, { picks: [b.id, null, c.id] },
    { picks: misses, pin: [d.x + 20, d.y] }, { picks: misses, pin: null }];
  assert.strictEqual(board(mixed), 230);
  assert.strictEqual(score(d, { picks: misses, pin: [d.x + 20, d.y + 1] }), 0);
  assert.strictEqual(score(d, { picks: misses, pin: [d.x + 21, d.y] }), 0);
  assert.strictEqual(board(mixed.slice(1)), null);
  assert.strictEqual(board(mixed, -1), null);
  assert.strictEqual(board(mixed, 0, 'other'), null);
  for (const entry of [null, {}, { picks: ['fake'] }, { picks: [a.id, b.id] }, { picks: [b.id, b.id, a.id] },
    { picks: [a.id], pin: null }, { picks: [null], pin: [a.x, a.y] }, { picks: misses }, { picks: [...misses, a.id] },
    ...[[], [-1, 0], [1101, 1001], [0.1, 0], [a.x, String(a.y)]].map(pin => ({ picks: misses, pin }))]) {
    assert.strictEqual(board([entry, ...mixed.slice(1)]), null);
  }
  for (const r of [0, 1, 2, 3, Rounds.MOST]) {
    assert.strictEqual(board(itinerary(day, r).map(p => ({ picks: [p.id] })), r), 500);
  }
  console.log('beenhere ok');
}
