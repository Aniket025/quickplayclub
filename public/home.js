// Homepage animation only. Nothing is stored or sent.
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));

// The phone at the top takes turns: a few seconds of each game, then the next.
const set = (title, result) => { $('say').textContent = title; $('score').textContent = result; };
async function copy() {
  set('Remember this shape', '??.?%'); $('shape').style.opacity = 1;
  for (const id of ['one', 'two']) { $(id).style.transition = 'none'; $(id).style.strokeDashoffset = 1; }
  await wait(1300);
  $('shape').style.opacity = 0; await wait(300);
  $('say').textContent = 'Draw it from memory';
  for (const id of ['one', 'two']) { $(id).style.transition = ''; $(id).style.strokeDashoffset = 0; await wait(1100); }
  $('shape').style.opacity = 0.35; set('Close to the original!', '87.6%');
  await wait(1200);
}
// The other scenes move by themselves in site.css; these are their words before and after.
const round = (before, after) => async () => { set(...before); await wait(1600); set(...after); await wait(2000); };
const SCENES = { // the trending games first
  beenhere: round(['Where in Bengaluru?', '3 tries'], ['Another angle…', '2 tries']),
  liar: round(['Exactly one is lying', 'Who?'], ['Caught you, Ben', '+150']),
  shootout: round(['Pick your spot', '2 / 5'], ['Goal!', '3 / 5']),
  safe: round(['Find the code', '? ? ?'], ['It opens!', '+150']),
  over: round(['8 to win', '1 ball'], ['Into the crowd!', 'SIX']),
  trivia: round(['Question 1 of 5', '?'], ['Correct', '✓']),
  recall: round(['Which color is missing?', '?'], ['Got it', '100%']),
  umpire: round(['Is the batter home?', 'OUT or NOT?'], ['Just in time', 'NOT OUT']),
  photocopier: copy
};
function show(id) {
  document.querySelectorAll('.scene').forEach(s => s.classList.toggle('on', s.dataset.game === id));
  $('phone').href = GAMES[id].path;
  $('phone').setAttribute('aria-label', 'Play ' + GAMES[id].name);
  $('which').textContent = GAMES[id].name + ' · tap to play';
}
async function demo() {
  for (;;) for (const [id, run] of Object.entries(SCENES)) {
    while ($('phone').matches(':hover, :focus-visible')) await wait(500);
    show(id); await run();
  }
}

// Ticks show what this browser has already started today. The page lists the trending three first; change them there.
const cards = [...document.querySelectorAll('.game')];
function progress() {
  const played = Club.playedToday();
  for (const card of cards) {
    const done = played.includes(card.dataset.game);
    card.classList.toggle('played', done);
    card.querySelector('.go').textContent = done ? '✓ Played today' : 'Play';
  }
  document.querySelectorAll('.picks a').forEach(a => a.classList.toggle('played', played.includes(a.dataset.game)));
  const count = cards.filter(c => c.classList.contains('played')).length;
  $('done').textContent = `${count} of ${cards.length} played today`;
  $('ticks').replaceChildren(...cards.map((_, i) => Object.assign(document.createElement('i'), { className: i < count ? 'on' : '' })));
  // The big buttons lead to the first game still open, trending ones first.
  const shown = window.moodCards?.() || cards;
  const next = shown.find(c => !c.classList.contains('played')) || shown[0];
  cards.forEach(c => c.classList.toggle('start', shown !== cards && c === next));
  document.querySelectorAll('a.pick').forEach(a => { a.href = next.getAttribute('href'); });
}
progress();
addEventListener('pageshow', progress); // coming back with the Back button
addEventListener('mood', progress);

// Phone layout: a Play button stays in reach once the top section has scrolled away.
const covered = new Set();
const sticky = new IntersectionObserver(list => {
  list.forEach(e => covered[e.isIntersecting ? 'add' : 'delete'](e.target));
  $('sticky').classList.toggle('off', covered.size > 0);
});
sticky.observe($('hero'));

if (!calm) demo();

// Play counts on the game cards; they stay hidden if they cannot be loaded.
fetch('/api/community/').then(r => r.ok ? r.json() : null).then(d => {
  document.querySelectorAll('[data-plays]').forEach(spot => {
    const n = d?.plays?.[spot.dataset.plays];
    if (!n) return;
    spot.textContent = `▶ ${n} ${n === 1 ? 'play' : 'plays'}`;
    spot.hidden = false;
  });
}).catch(() => {});

// Pick who you play for. The choice stays on this device and goes with your scores.
for (const [code, name] of Object.entries(CONTINENTS)) {
  const b = document.createElement('button');
  b.className = 'vote'; b.textContent = name; b.setAttribute('aria-pressed', code === Club.continent());
  b.onclick = () => {
    Club.setContinent(code);
    document.querySelectorAll('#playfor button').forEach(x => x.setAttribute('aria-pressed', x === b));
  };
  $('playfor').append(b);
}
