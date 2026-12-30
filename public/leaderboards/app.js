// The leaderboards page. community.js gives it `mine`, `load`, `send`, `el` and `today`.
const ids = Object.keys(GAMES).filter(g => Object.keys(GAMES[g].levels).length); // a game appears here once games.js gives it levels
const middle = g => { const l = Object.keys(GAMES[g].levels); return l[Math.floor(l.length / 2)]; };
const points = (g, n) => GAMES[g].points ? n.toLocaleString() : n.toFixed(1) + '%';
const query = new URLSearchParams(location.search);
const requestedAudience = query.get('audience');
let audience = requestedAudience === 'global' ? '' : Object.hasOwn(CONTINENTS, requestedAudience) ?
  requestedAudience : Club.continent();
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
  const category = query.get('category');
  if (g === 'celebrity') level = Object.hasOwn(GAMES[g].levels, category) ? category : 'movies';
  configureArea();
  $('boardName').textContent = GAMES[g].name;
  $('boardNote').textContent = g === 'celebrity' ? 'Three-day leaderboard · Completed rounds' : `Today’s best · ${GAMES[g].note}`;
  playLink();
  const levels = Object.entries(GAMES[g].levels);
  $('levels').hidden = levels.length < 2;
  $('levels').replaceChildren(...levels.map(([key, name]) => { const b = el('button', '', name); b.dataset.level = key; return b; }));
}
function playLink() {
  $('boardPlay').href = game === 'celebrity' ?
    '/celebrity/?category=' + level + '&audience=' + (audience || 'global') : GAMES[game].path;
}

function configureArea() {
  const select = $('area');
  const celebrity = game === 'celebrity';
  select.previousElementSibling.textContent = celebrity ? 'Lineup region' : 'From';
  select.replaceChildren(new Option(celebrity ? 'Global mix' : 'the world', ''),
    ...Object.entries(CONTINENTS).map(([key, label]) => new Option(label, key)));
  select.value = celebrity ? audience : area;
}

function address() {
  const params = new URLSearchParams({ game });
  if (game === 'celebrity') {
    params.set('category', level);
    params.set('audience', audience || 'global');
  }
  history.replaceState(null, '', '?' + params);
}

function board() {
  document.querySelectorAll('#levels button').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === level));
  document.querySelectorAll('#which button').forEach(b => b.setAttribute('aria-pressed', b.dataset.game === game));
  const on = data?.scores?.[level];
  $('podium').replaceChildren(); $('mine').textContent = '';
  if (!on) return message($('scores'), 'The board could not be loaded. Try again soon.');
  $('scores').replaceChildren();
  const list = game !== 'celebrity' && area ? on.regions[area] || [] : on.top;
  MEDALS.forEach((medal, i) => {
    const r = list[i], li = el('li', r ? r.me ? 'me' : '' : 'open');
    li.append(el('span', 'medal', medal), el('b', '', r ? r.nick : 'Open'), el('small', '', r ? r.me ? 'You' : CONTINENTS[r.continent] || '\u00a0' : 'Could be you'), el('strong', '', r ? points(game, r.score) : '–'));
    $('podium').append(li);
  });
  list.slice(3).forEach((r, i) => row($('scores'), i + 4, r.nick + (r.me ? ' (you)' : ''), area ? '' : CONTINENTS[r.continent], points(game, r.score), r.me));
  const when = game === 'celebrity' ? 'this set' : 'today';
  const where = game === 'celebrity' ? '' : ' in the world';
  $('mine').textContent = on.rank ? `You are #${on.rank} of ${on.of}${where} ${when}.` : on.of ? `${on.of} ${on.of === 1 ? 'player' : 'players'} so far ${when}. You are not on this board yet.` : `Nobody has played yet ${when}. Be the first.`;
}
function race() {
  const list = data?.race || [], most = Math.max(1, ...list.map(r => r.n));
  if (!list.length) return message($('race'), data ? 'No games yet this week.' : 'Could not be loaded.');
  $('race').replaceChildren(...list.map(r => {
    const li = el('li', 'bar'), track = el('span'), fill = el('i');
    fill.style.width = Math.round(100 * r.n / most) + '%'; track.append(fill);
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
  const asked = game, lineup = audience;
  const fresh = await load(`&game=${asked}&audience=${lineup || 'global'}&leaders=1`);
  if (asked !== game || (game === 'celebrity' && lineup !== audience)) return; // another game was chosen meanwhile
  data = fresh;
  // Without a game in the address, open on a board with scores: one played here today if possible.
  if (opening) {
    opening = false;
    const busy = ids.filter(g => data?.leaders?.[g]), best = busy.find(g => Club.playedToday().includes(g)) || busy[0];
    if (best && !busy.includes(game)) { pick(best); return refresh(); }
  }
  tiles(); inView(); board(); race(); players(); you();
  const box = $('nick').elements.nick;
  if (document.activeElement !== box) box.value = mine.nick || '';
  box.placeholder = data?.you || '';
  const maker = el('li'), link = el('a', '', 'flingo777');
  link.href = 'https://github.com/flingo777'; link.target = '_blank'; link.rel = 'noopener';
  maker.append(link, el('small', '', 'Made Logo Recall'));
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
  $('podium').replaceChildren(); $('mine').textContent = ''; message($('scores'), 'Loading…');
  refresh();
};
$('levels').onclick = e => {
  if (!e.target.dataset.level) return;
  level = e.target.dataset.level;
  if (game === 'celebrity') { address(); playLink(); }
  board();
};
$('area').onchange = () => {
  if (game !== 'celebrity') { area = $('area').value; board(); return; }
  audience = $('area').value;
  address();
  playLink();
  data = null;
  $('podium').replaceChildren();
  $('mine').textContent = '';
  message($('scores'), 'Loading…');
  refresh();
};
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
