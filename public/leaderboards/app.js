// The leaderboards page. community.js gives it `mine`, `load`, `send`, `el` and `today`.
const ids = Object.keys(GAMES).filter(g => Object.keys(GAMES[g].levels).length); // a game appears here once games.js gives it levels
const middle = g => { const l = Object.keys(GAMES[g].levels); return l[Math.floor(l.length / 2)]; };
const points = n => Math.round(n).toLocaleString(); // a week's total
const daysPlayed = r => game === 'celebrity' ? '' : `${r.days} ${r.days === 1 ? 'day' : 'days'}`;
const note = (...parts) => parts.filter(Boolean).join(' · ');
// "28 Dec – 3 Jan"
const dates = () => data?.week ? data.week.map(d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })).join(' – ') : '';
const query = new URLSearchParams(location.search);
const MEDALS = ['🥇', '🥈', '🥉'], SHORT = 5;
let data, game, level, area = '', all = false; // area '' is the whole world

function row(list, place, name, note, value, me) {
  const li = el('li', me ? 'rank me' : 'rank'), who = el('span', '', name);
  if (note) who.append(el('small', '', note));
  li.append(el('span', 'place', place), who, el('b', '', value));
  list.append(li);
}
const message = (list, words) => list.replaceChildren(el('li', 'empty', words));

function tiles() {
  const played = Club.playedToday();
  $('which').replaceChildren(...ids.map(g => {
    const b = el('button', 'tile'), art = el('img'), first = data?.leaders?.[g];
    b.dataset.game = g; b.setAttribute('aria-pressed', g === game);
    art.src = `/art/${g}.svg`; art.alt = ''; art.width = 400; art.height = 300;
    const caption = first ? `🥇 ${first.me ? 'You' : first.nick}` : data ? 'No scores yet' : '\u00a0';
    b.append(art, el('b', '', GAMES[g].name), el('small', '', g === 'celebrity' ? '4 category boards' : caption));
    if (played.includes(g)) { const tick = el('i', '', '✓'); tick.title = 'Played today'; b.append(tick); }
    return b;
  }));
}
function pick(g) {
  game = g; level = middle(g);
  if (g === 'park' && Object.hasOwn(GAMES[g].levels, query.get('level'))) level = query.get('level');
  const category = query.get('category');
  if (g === 'celebrity') level = Object.hasOwn(GAMES[g].levels, category) ? category : 'movies';
  configureArea();
  $('boardName').textContent = GAMES[g].name;
  boardNote();
  playLink();
  const levels = Object.entries(GAMES[g].levels);
  $('levels').hidden = levels.length < 2;
  $('levels').replaceChildren(...levels.map(([key, name]) => { const b = el('button', '', name); b.dataset.level = key; return b; }));
}
function boardNote() {
  $('boardNote').textContent = note('This week', dates(), game === 'celebrity' ? CONTINENTS[Club.continent()] || 'Global' : '');
}
function playLink() {
  if (game === 'park') {
    $('boardPlay').href = '/park/?level=' + level;
    return;
  }
  $('boardPlay').href = game === 'celebrity' ?
    '/celebrity/?category=' + level : GAMES[game].path;
}

function configureArea() {
  const select = $('area');
  const celebrity = game === 'celebrity';
  select.closest('label').classList.toggle('lineup-hidden', celebrity);
  select.replaceChildren(new Option('the world', ''),
    ...Object.entries(CONTINENTS).map(([key, label]) => new Option(label, key)));
  select.value = area;
}

function address() {
  const params = new URLSearchParams({ game });
  if (game === 'park') params.set('level', level);
  if (game === 'celebrity') {
    params.set('category', level);
  }
  history.replaceState(null, '', '?' + params);
}

function board() {
  document.querySelectorAll('#levels button').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === level));
  document.querySelectorAll('#which button').forEach(b => b.setAttribute('aria-pressed', b.dataset.game === game));
  const on = data?.scores?.[level];
  $('podium').replaceChildren(); $('mine').textContent = ''; $('bots').hidden = true;
  if (!on) return message($('scores'), 'The board could not be loaded. Try again soon.');
  $('scores').replaceChildren();
  const list = game !== 'celebrity' && area ? on.regions[area] || [] : on.top;
  MEDALS.forEach((medal, i) => {
    const r = list[i], li = el('li', r ? r.me ? 'me' : '' : 'open');
    li.append(el('span', 'medal', medal), el('b', '', r ? r.nick : 'Open'), el('small', '', r ? r.me ? 'You' : CONTINENTS[r.continent] || '\u00a0' : 'Could be you'), el('small', '', r ? daysPlayed(r) : ''), el('strong', '', r ? points(r.score) : '–'));
    $('podium').append(li);
  });
  list.slice(3).forEach((r, i) => row($('scores'), i + 4, r.nick + (r.me ? ' (you)' : ''), note(area ? '' : CONTINENTS[r.continent], daysPlayed(r)), points(r.score), r.me));
  bots(on.top.find(r => r.me)?.score || 0);
  const where = game === 'celebrity' ? '' : ' in the world', more = game === 'celebrity' || Club.playedToday().includes(game) ? '' : ' Play today to add to your score.';
  $('mine').textContent = on.rank ? `You are #${on.rank} of ${on.of}${where} this week.${more}` : `${on.of ? `${on.of} ${on.of === 1 ? 'player' : 'players'} so far this week.` : 'No scores yet this week.'} You are not on this board yet. ${data.needs || ''}`; // players leave halfway and wonder where their score is
}
// Scores to beat, kept apart from the real board (see bots.js).
function bots(mineNow) {
  const list = Object.entries(TO_BEAT[game] || {}).filter(([id]) => !area || game === 'celebrity' || BOTS[id].home === area);
  $('bots').hidden = !list.length;
  $('botList').replaceChildren(...list.map(([id, score]) => {
    const { name, home } = BOTS[id], beaten = mineNow > score, li = el('li', beaten ? 'rank beaten' : 'rank'), who = el('span', '', name + ' ');
    who.append(el('i', 'bot', 'Bot'), el('small', '', note(CONTINENTS[home], beaten ? 'You beat this' : '')));
    li.append(el('span', 'place', beaten ? '✓' : '🤖'), who, el('b', '', points(score)));
    return li;
  }));
}
function race() {
  if (!data) return message($('race'), 'Could not be loaded.');
  const played = data.race || [], most = Math.max(1, ...played.map(r => r.n));
  const list = [...played, ...Object.keys(CONTINENTS).filter(c => !played.some(r => r.continent === c)).map(continent => ({ continent, n: 0 }))];
  $('race').replaceChildren(...list.map(r => {
    const li = el('li', 'bar'), track = el('span'), fill = el('i');
    fill.style.width = Math.round(100 * r.n / most) + '%'; track.append(fill);
    if (!r.n) { li.classList.add('none'); li.append(el('span', '', CONTINENTS[r.continent]), el('em', '', 'Be the first to play')); return li; }
    li.append(el('span', '', CONTINENTS[r.continent]), track, el('b', '', r.n));
    return li;
  }));
}
function players() {
  const list = data?.players || [];
  $('more').hidden = list.length <= SHORT;
  $('more').textContent = all ? 'Show fewer' : `Show all ${list.length}`;
  if (!list.length) return message($('players'), data ? 'Nobody yet. Be the first.' : 'Could not be loaded.');
  $('players').replaceChildren();
  // Equal counts share a place.
  list.forEach((p, i) => { if (all || i < SHORT || p.me) row($('players'), list.findIndex(o => o.played === p.played) + 1, p.nick + (p.me ? ' (you)' : ''), '', p.played, p.me); });
}
// On phones the games slide sideways; keep the chosen one on screen without moving the page.
function inView() {
  const box = $('which'), b = box.querySelector('[aria-pressed=true]');
  box.scrollLeft = b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2;
}
function you() {
  $('you').textContent = `${mine.nick || data?.you || 'Guest'} · ${CONTINENTS[Club.continent()] || 'Anywhere'}`;
}
async function refresh() {
  const asked = game, lineup = Club.continent();
  const fresh = await load(`&game=${asked}&audience=${lineup || 'global'}&leaders=1`);
  if (asked !== game || (game === 'celebrity' && lineup !== Club.continent())) return; // another game was chosen meanwhile
  data = fresh;
  // Without a game in the address, open on a board with scores: one played here today if possible.
  if (opening) {
    opening = false;
    const busy = ids.filter(g => data?.leaders?.[g]), best = busy.find(g => Club.playedToday().includes(g)) || busy[0];
    if (best && !busy.includes(game)) { pick(best); return refresh(); }
  }
  boardNote();
  tiles(); inView(); board(); race(); players(); you();
  const box = $('nick').elements.nick;
  if (document.activeElement !== box) box.value = mine.nick || '';
  box.placeholder = data?.you || '';
  const maker = el('li'), link = el('a', '', 'flingo777');
  link.href = 'https://github.com/flingo777'; link.target = '_blank'; link.rel = 'noopener';
  maker.append(link, el('small', '', 'Made Logo Recall and Guess the Celebrity'));
  $('builders').replaceChildren(el('li', '', 'Quick Play Club team'), maker, ...(data?.builders || []).map(b => { const li = el('li', '', b.name); if (b.credit) li.append(el('small', '', b.credit)); return li; }));
}

save();
const requested = new URLSearchParams(location.search).get('game');
let opening = !ids.includes(requested);
pick(opening ? ids[0] : requested);
tiles(); you();
message($('scores'), 'Loading…');
inView();
const home = $('nick').elements.continent;
home.replaceChildren(...Object.entries(CONTINENTS).map(([c, n]) => new Option(n, c)));
home.value = Club.continent();
refresh();

$('which').onclick = e => {
  const g = e.target.closest('button')?.dataset.game;
  if (!g || g === game) return;
  pick(g);
  address();
  document.querySelectorAll('#which button').forEach(b => b.setAttribute('aria-pressed', b.dataset.game === g));
  $('podium').replaceChildren(); $('mine').textContent = ''; $('bots').hidden = true; message($('scores'), 'Loading…');
  refresh();
};
$('levels').onclick = e => {
  if (!e.target.dataset.level) return;
  level = e.target.dataset.level;
  if (game === 'celebrity') { address(); playLink(); }
  board();
};
$('area').onchange = () => { area = $('area').value; board(); };
$('more').onclick = () => { all = !all; players(); };
$('nick').onsubmit = async e => {
  e.preventDefault();
  const nick = e.target.elements.nick.value.trim().slice(0, 12);
  const error = await send({ action: 'player', me: mine.me, nick, continent: home.value });
  $('nickError').textContent = error || '✅ Saved.';
  if (error) return;
  mine.nick = nick; mine.continent = home.value; save();
  // Human Photocopier reads the same name from its own data.
  const own = read('photocopier'); own.name = nick;
  try { localStorage.setItem('photocopier', JSON.stringify(own)); } catch {}
  refresh();
};
