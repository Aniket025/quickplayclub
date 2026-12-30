const panel = document.getElementById('panel');
const statusLine = document.getElementById('status');
const boardLink = document.querySelector('.board-link');
const categories = GAMES.celebrity.levels;
const practiceKey = () => 'celebrity-practice-' + session.lineup;

function savedPractice() {
  try {
    const saved = JSON.parse(localStorage.getItem(practiceKey()));
    if (saved?.day === session.day && Array.isArray(saved.faces) && saved.faces.length <= 15) return saved;
    localStorage.removeItem(practiceKey());
  } catch {}
}

function savePractice() {
  // A short retry must never overwrite an unfinished full practice set.
  if (practice.retry) return;
  try {
    if (session.current) {
      const { offset, faces } = practice;
      localStorage.setItem(practiceKey(), JSON.stringify({ day: session.day, offset, faces }));
    } else localStorage.removeItem(practiceKey());
  } catch {}
}
const filters = new URLSearchParams(location.search);
let audience = Club.continent();
let category, session, practice, busy = false;

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, run, className = 'btn') {
  const node = el('button', className, label);
  node.type = 'button';
  node.onclick = run;
  return node;
}

function screen(...nodes) {
  statusLine.textContent = '';
  panel.replaceChildren(...nodes);
  panel.setAttribute('aria-busy', 'false');
  const title = panel.querySelector('h2');
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
}

function choose() {
  practice = session = category = null;
  audience = Club.continent();
  boardLink.href = boardURL();
  const grid = el('div', 'categories');
  for (const [key, label] of Object.entries(categories)) {
    grid.append(button(label, () => start(key), 'category-choice ' + key));
  }
  screen(el('h2', '', 'Choose a category'),
    el('p', 'soft', audience ? 'Playing for ' + CONTINENTS[audience] : 'Global mix'),
    el('p', 'soft', '3 rounds of 5 faces. Two guesses per face.'), grid,
    el('p', 'soft', 'Play at your pace. New sets every 3 days.'));
}

async function request(action, data = {}) {
  if (busy) return;
  busy = true;
  panel.setAttribute('aria-busy', 'true');
  panel.querySelectorAll('button, input').forEach(node => { node.disabled = true; });
  const result = await Club.celebrity(session?.day, action, { category, lineup: session?.lineup, ...data });
  busy = false;
  if (result) return result;
  screen(el('h2', '', 'Couldn’t load the set'), button('Reload set', () => start(category)),
    button('Choose another category', choose, 'secondary'));
}

async function start(key) {
  category = key;
  audience = Club.continent();
  const result = await request('load');
  if (!result) return;
  practice = null;
  session = result;
  audience = result.audience;
  boardLink.href = boardURL();
  const completed = session.results.length;
  if (completed && completed % 5 === 0 && !session.current?.stage) summary();
  else show();
}

function portrait(person, full = false) {
  const [center, top, , chin] = person.face;
  const frame = el('figure', 'portrait');
  const crop = el('div', 'crop');
  const image = el('img', '');
  image.alt = full ? person.answer : 'Mystery celebrity';
  image.draggable = false;
  const scale = 70 / (chin - top);
  image.style.width = 180 * scale + '%';
  image.style.left = 50 - center * scale + '%';
  image.style.top = 15 - top * scale + '%';
  image.onerror = () => frame.replaceChildren(button('Reload photo', () => frame.replaceWith(portrait(person, full))));
  image.src = person.portrait;
  crop.append(image);
  frame.append(crop);
  if (full || person.stage === 3) return frame;

  const step = person.stage;
  const side = [50, 34, 16][step];
  const patterns = [
    `inset(${[37, 25, 12][step]}% 0 ${[47, 32, 18][step]}%)`,
    `inset(${[60, 43, 25][step]}% 0 0)`,
    `inset(0 ${side}% 0 0)`,
    `inset(0 0 0 ${side}%)`
  ];
  if (person.pattern < 4) crop.style.clipPath = patterns[person.pattern];
  else if (person.pattern === 4) image.style.filter = `blur(${[15, 8, 3][step]}px)`;
  else {
    const tiles = el('div', 'tiles');
    const order = [5, 10, 3, 12, 6, 9, 0, 15, 4, 11, 1, 14, 7, 2, 8, 13];
    for (let i = 0; i < 16; i++) tiles.append(el('i', order.indexOf(i) < 4 * (step + 1) ? 'open' : ''));
    frame.append(tiles);
  }
  return frame;
}

function boardURL() {
  const params = new URLSearchParams({ game: 'celebrity' });
  if (category) params.set('category', category);
  return '/leaderboards/?' + params;
}

const total = rows => rows.reduce((sum, row) => sum + row.points, 0);
const setName = () => (practice ? 'Practice · ' : '') + categories[category] + ' · ' + (CONTINENTS[audience] || 'Global');

function header(index) {
  const info = el('div', 'round-head');
  const retry = practice?.retry;
  const start = retry ? 0 : index - index % 5;
  const count = retry ? practice.people.length : 5;
  const label = retry ? 'Retry' : `Round ${Math.floor(index / 5) + 1}/3`;
  info.append(el('span', '', setName()), el('span', 'category', `${label} · Face ${index - start + 1}/${count}`));
  const track = el('div', 'face-track');
  track.setAttribute('aria-hidden', 'true');
  for (let i = start; i < start + count; i++) {
    const row = session.results[i];
    track.append(el('span', row ? (row.correct ? 'hit' : 'miss') : i === index ? 'active' : '',
      row ? (row.correct ? '✓' : '×') : ''));
  }
  const head = el('div', '');
  head.append(info, track);
  return head;
}

async function attempt(action, pick) {
  if (busy) return;
  const draft = action === 'hint' ? panel.querySelector('input').value : '';
  const person = session.current;
  const index = session.results.length;
  const data = { index, stage: person.stage, pick };
  if (practice) {
    practice.faces = FaceQuiz.advance(practice.people, practice.faces, { ...data, action });
    session = { ...FaceQuiz.view(practice.people, practice.faces), day: session.day, lineup: session.lineup };
    savePractice();
  } else {
    const result = await request(action, data);
    if (!result) return;
    session = result;
    if (!index && !person.stage) Club.played('celebrity', session.day + ':' + category + ':' + (audience || 'global'));
  }
  if (session.results.length > index) {
    if (session.results.length !== index + 1) return start(category);
    const result = session.results[index];
    const feedback = el('p', result.correct ? 'feedback correct' : 'feedback',
      `${result.correct ? 'Correct!' : 'Missed'} +${result.points} · ${total(session.results)} total`);
    const { current } = FaceQuiz.streaks(session.results);
    if (current > 1) feedback.append(el('span', 'streak', `${current} in a row!`));
    const photo = portrait({ ...person, answer: result.answer }, true);
    if (practice?.retry && !session.current) {
      const hits = session.results.filter(row => row.correct).length;
      screen(el('h2', '', 'Retry complete'), photo, el('strong', '', result.answer), feedback,
        el('p', 'soft', `${hits} of ${index + 1} correct · Practice only`),
        button('Back to results', () => start(category)));
      return;
    }
    if (!practice?.retry && (index + 1) % 5 === 0) {
      const finish = el('div', 'last-face');
      const detail = el('div', '');
      detail.append(el('strong', '', result.answer), feedback);
      finish.append(photo, detail);
      return summary(finish);
    }
    screen(header(index), photo, el('h2', '', result.answer), feedback, button('Next face', show));
  } else {
    show();
    statusLine.textContent = action === 'answer' ? 'Try again. One guess left.' : 'More revealed.';
    panel.querySelector('input').value = draft;
    panel.querySelector('input').focus({ preventScroll: true });
  }
}

function show() {
  const face = session.current;
  const form = el('form', 'guess');
  const input = el('input', '');
  input.placeholder = 'First or last name';
  input.setAttribute('aria-label', 'Celebrity name');
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = 80;
  input.required = true;
  input.pattern = '.*[a-zA-ZÀ-ž0-9].*';
  form.append(input, el('button', 'btn', 'Guess'));
  form.onsubmit = e => {
    e.preventDefault();
    if (!/[a-z0-9]/i.test(input.value.normalize('NFD'))) {
      statusLine.textContent = 'Enter a name to guess.';
      return;
    }
    attempt('answer', input.value.trim());
  };
  const nodes = [header(session.results.length), portrait(face)];
  if (face.hints < 2) nodes.push(button('Show a little more · −10 pts', () => attempt('hint'), 'reveal'));
  nodes.push(el('h2', '', 'Who is this?'), el('p', 'soft',
    `${face.misses ? '1 guess left' : '2 guesses'} · ${total(session.results)} total`), form);
  screen(...nodes);
}

async function replay(offset, faces = [], retry = false) {
  const result = await request('practice', { offset });
  if (!result) return;
  const people = retry ? result.people.filter((_, i) => !session.results[i].correct) : result.people;
  practice = { people, faces, offset, retry };
  session = { ...FaceQuiz.view(practice.people, faces), day: session.day, lineup: session.lineup };
  savePractice();
  show();
}

function summary(lastFace) {
  const { results, board } = session;
  const round = results.length / 5;
  const last = round === 3;
  const rows = results.slice(-5);
  const title = el('h2', '', last ? 'Set complete!' : `Round ${round} complete`);
  const score = el('div', 'score-total', last ? `${total(results)} / 1500` : `${total(rows)} / 500`);
  const list = el('ul', 'results');
  for (const [index, row] of (last ? [0, 5, 10] : rows).entries()) {
    const entry = el('li', '');
    const value = last ? total(results.slice(row, row + 5)) : row.points;
    entry.append(el('strong', '', last ? `Round ${index + 1}` : row.answer), el('span', value ? 'earned' : '', '+' + value));
    list.append(entry);
  }
  const rank = el('p', 'soft', practice ? 'Practice · Unranked' :
    `${total(results)} total · ${board?.rank ? '#' + board.rank + ' of ' + board.of : 'Score saved'}`);
  const actions = el('div', 'actions');
  if (last) {
    const saved = !practice && savedPractice();
    if (saved) actions.append(button('Resume practice', () => replay(saved.offset, saved.faces)));
    actions.append(el('p', 'soft', 'Play again for practice'), button('Same faces', () => replay(0)),
      button('Different faces', () => replay(1 + Math.floor(Math.random() * 10000)), 'btn ghost'));
    if (!practice) {
      const missed = results.filter(row => !row.correct).length;
      if (missed) actions.append(button(`Retry missed faces (${missed})`, () => replay(0, [], true), 'secondary'));
      actions.append(button('Share score', share, 'secondary'));
    }
    actions.append(button('Choose another category', choose, 'secondary'));
  } else {
    actions.append(button('Next round', show), button('Come back later', choose, 'secondary'));
  }
  const tracker = el('div', 'round-track');
  tracker.setAttribute('aria-label', `${round} of 3 rounds complete`);
  for (let i = 0; i < 3; i++) tracker.append(el('span', i < round ? 'filled' : ''));
  const nodes = [el('div', 'set-label', setName()), tracker, title, score];
  if (lastFace) nodes.push(lastFace);
  const hits = results.filter(row => row.correct).length;
  nodes.push(el('p', 'stats', `${hits}/${results.length} correct · Best streak ${FaceQuiz.streaks(results).best}`));
  const reset = new Date(Date.parse(session.day) + 3 * 86400000);
  const date = reset.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  screen(...nodes, actions, list, rank, el('p', 'soft', 'New set on ' + date));
  if (board?.rank) Names.ask(rank);
}

async function share() {
  const grid = [0, 5, 10].map(start => session.results.slice(start, start + 5)
    .map(row => row.points === 100 ? '🟩' : row.correct ? '🟨' : '⬛').join('')).join('\n');
  const text = `Guess the Celebrity · ${setName()} · ${session.day}\n${total(session.results)}/1500 · Best streak ${FaceQuiz.streaks(session.results).best}\n${grid}\n${location.origin}/celebrity/?category=${category}`;
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      statusLine.textContent = 'Score copied.';
    }
  } catch (error) {
    if (error.name !== 'AbortError') statusLine.textContent = 'Sharing is unavailable in this browser.';
  }
}

const categoryFromLink = filters.get('category');
if (Object.hasOwn(categories, categoryFromLink)) start(categoryFromLink);
else choose();
