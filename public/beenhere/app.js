// One saved city game per day. A shared single-stop challenge never replaces it.
const $ = id => document.getElementById(id);
const { places, score, identify, normal, distance } = BeenHere;
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const today = () => new Date().toLocaleDateString('en-CA');
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const save = (key, data) => { try { localStorage.setItem(key, JSON.stringify(data)); } catch {} };
const url = location.origin + location.pathname;
const requested = new URLSearchParams(location.search).get('spot');
const challenge = places.find(p => p.id === requested);
const photo = id => 'photos/' + id + '.jpg';
const maps = p => 'https://www.google.com/maps/search/?api=1&query=' + p.lat + ',' + p.lng;
const current = () => run.spots.at(-1);
const result = () => score(place, current());
const complete = () => index === deck.length - 1 && result() !== null;
const total = () => run.spots.reduce((sum, entry, i) => sum + score(deck[i], entry), 0);
const empty = () => ({ picks: [], photos: [0] });
const edition = () => challenge ? 'Friend challenge' : run.round ? 'Round ' + (run.round + 1) :
  'Daily #' + (1 + (Date.parse(run.day) - Date.UTC(2027, 0, 1)) / 86400000);
const savedBook = read('blr-passport');
const book = Object.fromEntries(places.filter(p => Number.isInteger(savedBook?.[p.id]?.points))
  .map(p => [p.id, savedBook[p.id]]));
let run, deck, index, place, viewing;
function storeRun() {
  if (!challenge) save('beenhere', run);
}

function restore(saved) {
  if (!saved || saved.day !== today() || !Number.isInteger(saved.round) || !Rounds.key(saved.day, saved.round) ||
      !Array.isArray(saved.spots) || !saved.spots.length || saved.spots.length > BeenHere.size) return false;
  const planned = BeenHere.itinerary(saved.day, saved.round);
  if (saved.itinerary !== planned.map(p => p.id).join('-')) return false;
  for (const [i, spot] of saved.spots.entries()) {
    const p = planned[i], value = score(p, spot);
    if (!spot || !Array.isArray(spot.picks) || !Array.isArray(spot.photos) ||
        spot.photos[0] !== 0 || new Set(spot.photos).size !== spot.photos.length ||
        spot.photos.some(k => ![0, 1, 2].includes(k))) return false;
    if (value === null) {
      if (i !== saved.spots.length - 1 || saved.finished || 'pin' in spot ||
          spot.picks.length > 3 || spot.picks.some(id => id === p.id || (id !== null && !places.some(q => q.id === id))) ||
          ![[1], [1, 2], [3], [3]][spot.picks.length].includes(spot.photos.length)) return false;
    } else if (spot.photos.length !== 3) return false;
  }
  run = saved;
  deck = planned;
  return !saved.finished || (saved.spots.length === planned.length && score(planned.at(-1), saved.spots.at(-1)) !== null);
}

function start(round) {
  const day = today();
  deck = challenge ? [challenge] : BeenHere.itinerary(day, round);
  run = { day, round, spots: [empty()], itinerary: deck.map(p => p.id).join('-') };
  $('ranking').replaceChildren();
  storeRun();
  showStop();
}

function say(message = '', kind = '') {
  $('feedback').textContent = message;
  $('feedback').className = kind;
}

function selectPhoto(n, focus = false) {
  viewing = n;
  const entry = current(), id = place.photos[entry.photos[n]];
  const scene = $('scene');
  if (scene.getAttribute('src') !== photo(id)) {
    scene.src = photo(id);
    Juice.play(scene, 'develop');
  }
  scene.alt = (result() === null ? 'Mystery spot in Bengaluru' : place.name) + ', photo ' + (n + 1);
  $('film').replaceChildren(...[0, 1, 2].map(k => {
    const b = document.createElement('button');
    const locked = k >= entry.photos.length;
    b.disabled = locked;
    b.setAttribute('aria-label', 'Photo ' + (k + 1) + (locked ? ', locked' : ''));
    b.setAttribute('aria-pressed', k === n);
    b.innerHTML = locked ? icon('lock') : '<img alt="" src="' + photo(place.photos[entry.photos[k]]) + '">';
    b.onclick = () => selectPhoto(k, true);
    return b;
  }));
  if (focus) $('film').children[n].focus({ preventScroll: true });
}

function route() {
  $('route').replaceChildren(...deck.map((p, i) => {
    const stop = document.createElement('div');
    const value = score(p, run.spots[i]);
    stop.className = 'stop';
    if (i === index && value === null) {
      stop.classList.add('current');
      stop.innerHTML = '<img class="drive" src="auto.svg" alt="">';
    } else if (value !== null) {
      stop.classList.add(value ? 'arrived' : 'missed');
      stop.innerHTML = value ? icon('tick') : '×';
    } else stop.textContent = i + 1;
    return stop;
  }));
}

function showStop() {
  index = run.spots.length - 1;
  place = deck[index];
  $('game').classList.remove('complete');
  $('postcard').hidden = $('console').hidden = false;
  $('finish').hidden = true;
  $('edition').textContent = edition();
  $('intro').textContent = challenge ? 'One spot. Three photos. Can you name it?' : [
    'Name five spots. Three photos each.',
    'A stop for shoppers or commuters.',
    'Where do you go for a walk?',
    'A local hangout. Know this one?',
    'Last stop. Look closely at the details.'
  ][index];
  $('answer').value = '';
  say();
  render();
  if (complete()) {
    finish();
    if (run.finished) results();
  }
}

function render() {
  const entry = current(), n = entry.picks.length, value = result();
  const choosing = n === 1 && entry.photos.length === 1 && value === null;
  const rescue = n === 3 && value === null;
  $('guess').hidden = choosing || rescue || value !== null;
  $('choices').hidden = !choosing;
  $('rescue').hidden = !rescue;
  $('reveal').hidden = value === null;
  $('skip').textContent = n === 2 ? 'Pass' : 'Skip photo';
  $('position').innerHTML = (challenge ? 'Challenge' : 'Spot ' + (index + 1) + ' of ' + deck.length) +
    '<span> · ' + (value !== null ? (value === 20 ? 'Map save' : value ? 'Got it!' : 'Revealed') :
      rescue ? 'Map rescue' : 'Try ' + Math.min(n + 1, 3) + ' of 3') + '</span>';
  $('lives').innerHTML = value !== null ? '+' + value : rescue ? icon('pin') : [0, 1, 2].map(i =>
    '<span class="' + (i < 3 - n ? '' : 'spent') + '">' + icon('heart') + '</span>').join('');
  $('lives').classList.toggle('points', value !== null);
  $('lives').setAttribute('aria-label', value !== null ? value + ' points' : (3 - n) + ' tries left');
  if (choosing) {
    $('angle').textContent = place.views[1];
    $('wide').textContent = place.views[2];
  }
  if (n === 2 && value === null) say(place.hint);
  if (rescue) say();
  if (value !== null) reveal();
  route();
  selectPhoto(value === null ? entry.photos.length - 1 : entry.photos.indexOf(2));
}

function unlock(k) {
  current().photos.push(k);
  say();
  storeRun();
  render();
  Juice.sound('tick');
  focusGame();
}

function focusGame() {
  const target = !$('choices').hidden ? $('angle') : !$('rescue').hidden ? $('openMap') :
    !$('reveal').hidden ? $('place') : $('answer');
  if (target !== $('answer') || matchMedia('(pointer: fine)').matches) target.focus({ preventScroll: true });
}

function guess(skip) {
  const entry = current();
  if ($('guess').hidden || Help.open || $('overlay').open) return;
  const text = $('answer').value.trim();
  const pick = skip ? null : identify(text);
  if (!skip && !normal(text)) {
    $('answer').focus();
    return say('Enter a place name or skip this photo.', 'error');
  }
  if (!skip && ((pick && entry.picks.includes(pick)) || normal(text) === entry.last)) {
    $('answer').select();
    return say('You already tried that name. Try another one.', 'error');
  }
  if (!index && !entry.picks.length) Club.played('beenhere', challenge ? 'spot:' + place.id : Club.round(run.day, run.round));
  $('answer').value = '';
  $('answer').blur();
  entry.picks.push(pick);
  if (!skip) entry.last = normal(text);
  if (pick === place.id) return settle();
  say(skip ? 'Photo skipped.' : 'Not quite. Try a different view.', skip ? '' : 'error');
  if (entry.picks.length === 2) entry.photos.push(3 - entry.photos[1]);
  storeRun();
  render();
  focusGame();
  Juice.sound(skip ? 'tick' : 'bad');
}

function settle() {
  const entry = current();
  delete entry.last;
  for (const k of [1, 2]) if (!entry.photos.includes(k)) entry.photos.push(k);
  storeRun();
  const value = result();
  const record = book[place.id] ||= {};
  record.points = Math.max(record.points || 0, value);
  save('blr-passport', book);
  render();
  focusGame();
  if (value) {
    Juice.sound('good', 1);
    Juice.burst($('lives'));
  } else Juice.sound('tick');
  if (complete()) finish();
}

$('guess').onsubmit = e => { e.preventDefault(); guess(false); };
$('skip').onclick = () => guess(true);
$('angle').onclick = () => unlock(1);
$('wide').onclick = () => unlock(2);
$('giveUp').onclick = () => { current().pin = null; settle(); };
$('advance').onclick = () => {
  if (challenge) return location.assign(url);
  if (complete()) return results();
  run.spots.push(empty());
  storeRun();
  showStop();
  focusGame();
  scrollTo({ top: 0, behavior: 'instant' });
};

function element(tag, text, cls = '') {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

function link(label, href) {
  const a = element('a', label);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

function dialog(title, cls = '') {
  $('dialogTitle').textContent = title;
  $('content').replaceChildren();
  $('overlay').className = cls;
  if (!$('overlay').open) $('overlay').showModal();
  $('overlay').scrollTop = 0;
  $('close').focus({ preventScroll: true });
  return $('content');
}

$('close').onclick = () => $('overlay').close();
$('enlarge').onclick = () => {
  const img = element('img', '', 'lightbox');
  img.src = $('scene').src;
  img.alt = $('scene').alt;
  dialog('Photo ' + (viewing + 1), 'large').append(img);
};

function pinResult() {
  const pin = current().pin;
  const content = dialog(place.name, 'map');
  content.append(element('p', 'Your pink pin landed ' + distance(place, pin).toLocaleString() +
    ' m from the green pin. ' + (result() ? 'You saved 20 points!' : 'You needed to be within 250 m.')));
  BeenHere.map(content, { guess: pin, locations: [place] });
  const back = element('button', 'Back to the spot', 'primary');
  back.onclick = () => $('overlay').close();
  content.append(back);
}

$('openMap').onclick = () => {
  const content = dialog('Where in Bengaluru?', 'map');
  const confirm = element('button', 'Lock in my pin', 'primary');
  confirm.disabled = true;
  let pin;
  content.append(element('p', 'Tap the map or use the arrow keys. Zoom in and drag to fine-tune your pin.', 'instructions'));
  BeenHere.map(content, { onPick: xy => { pin = xy; confirm.disabled = false; } });
  confirm.onclick = () => {
    current().pin = pin;
    $('overlay').close();
    settle();
    pinResult();
  };
  content.append(confirm);
};

function bookmark(button, p) {
  const record = book[p.id] ||= { points: 0 };
  button.textContent = record.wanted ? '✓ Saved' : 'Save to visit';
  button.setAttribute('aria-pressed', !!record.wanted);
  button.onclick = () => {
    record.wanted = !record.wanted;
    save('blr-passport', book);
    bookmark(button, p);
    if (p.id === place.id && button !== $('collect')) bookmark($('collect'), p);
  };
}

function reveal() {
  $('place').textContent = place.name;
  $('detail').textContent = place.area + ' · ' + place.detail;
  $('directions').href = maps(place);
  $('advance').innerHTML = (challenge ? 'Play today’s five' : complete() ? 'See my result' : 'Next spot') + ' ' + icon('next');
  $('challenge').textContent = 'Challenge a friend';
  bookmark($('collect'), place);
  say();
  if (current().pin) {
    const view = element('button', 'Your pin was ' + distance(place, current().pin).toLocaleString() + ' m away · View map');
    view.onclick = pinResult;
    $('feedback').append(view);
  }
}

function details(p) {
  const content = dialog(p.name);
  const img = element('img', '', 'lightbox');
  img.src = photo(p.photos[2]);
  img.alt = p.name;
  const actions = element('div', '', 'small-actions');
  const collect = element('button');
  bookmark(collect, p);
  actions.append(collect, link('Open in Maps ↗', maps(p)));
  content.append(img, element('h3', p.area), element('p', p.detail), actions);
}

function placeRow(p, label, subtitle = p.area) {
  const row = element('button');
  const img = element('img');
  img.src = photo(p.photos[2]);
  img.alt = '';
  const name = element('span', p.name);
  name.append(element('small', subtitle));
  row.append(img, name, element('b', label));
  row.onclick = () => details(p);
  return row;
}

$('passport').onclick = () => {
  const locations = places.filter(p => book[p.id]).sort((a, b) => +!!book[b.id].wanted - +!!book[a.id].wanted);
  const content = dialog('Bengaluru passport');
  const saved = locations.filter(p => book[p.id].wanted).length;
  content.append(element('p', locations.length + ' of ' + places.length + ' discovered · ' + saved + ' saved to visit'));
  if (!locations.length) {
    content.append(element('p', 'Finish a spot to put it on your map. You can save favourites to visit later.'));
    return;
  }
  BeenHere.map(content, { locations, onVisit: details });
  const list = element('ol', '', 'places');
  for (const p of locations) {
    const li = element('li');
    const { wanted, points } = book[p.id];
    li.append(placeRow(p, wanted ? '✓ Saved' : 'View', p.area + (points ? ' · Best ' + points : '')));
    list.append(li);
  }
  content.append(list);
};

// Label a clue by number until the answer is revealed. A source link can give it away.
$('credits').onclick = async () => {
  const content = dialog('Photo credits');
  const status = element('p', 'Loading credits…');
  content.append(status);
  try {
    const credits = await (await fetch('credits.json')).json();
    if (!status.isConnected) return;
    status.textContent = 'Photos from Wikimedia Commons, cropped and resized under the linked licences. Source links may reveal answers.';
    for (const [i, entry] of run.spots.entries()) {
      const p = deck[i], solved = score(p, entry) !== null;
      content.append(element('h3', solved ? p.name : 'Spot ' + (i + 1)));
      for (const [n, k] of entry.photos.entries()) {
        const info = credits[p.photos[k]];
        const line = element('p', '', 'credit');
        line.append(link(solved ? info.name : 'Photo ' + (n + 1), info.source),
          ' by ' + info.author + ' · ', link(info.license, info.link));
        content.append(line);
      }
    }
    content.append(link('All photo credits (contains answers)', '/credits/#beenhere'));
  } catch {
    status.textContent = 'Could not load credits. ';
    status.append(link('Open the source list', 'credits.json'));
  }
};

async function share(button, text) {
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied!';
  } catch (err) {
    if (err.name === 'AbortError') return;
    const area = element('textarea', '', 'copy');
    area.readOnly = true;
    area.value = text;
    dialog('Copy to share').append(area);
    area.select();
  }
}

$('challenge').onclick = () => share($('challenge'), 'Been Here? 📍 Bengaluru\nCan you name this spot in three photos? ' + url + '?spot=' + place.id);
$('share').onclick = () => {
  const marks = { 100: '🟩', 70: '🟨', 40: '🟧', 20: '📍', 0: '⬜' };
  const line = deck.map((p, i) => marks[score(p, run.spots[i])]).join('');
  share($('share'), 'Been Here? 📍 Bengaluru · ' + edition() + ' · ' + run.day + '\n' +
    line + ' ' + total() + '/500\nHow well do you know Bengaluru? ' + url);
};

async function postScore() {
  const match = run;
  const line = element('p', 'Checking the leaderboard…');
  $('ranking').replaceChildren(line);
  const rank = await Club.score('beenhere', run.day, 'daily', {
    round: run.round,
    spots: run.spots.map(({ picks, pin }) => ({ picks, pin }))
  });
  if (match !== run) return;
  line.textContent = Club.place(rank);
  if (rank?.rank) Names.ask(line);
  else {
    const retry = element('button', 'Retry', 'retry');
    retry.onclick = postScore;
    line.append(retry);
  }
}

function finish() {
  if (challenge) return;
  const streak = read('blr-streak');
  if (!run.streak) {
    const days = (Date.parse(run.day) - Date.parse(streak?.day)) / 86400000;
    run.streak = days === 0 ? streak.count : days === 1 ? streak.count + 1 : 1;
    if (!streak || days > 0) save('blr-streak', { day: run.day, count: run.streak });
    storeRun();
  }
  postScore();
}

function results() {
  const firstView = !run.finished;
  run.finished = true;
  storeRun();
  $('game').classList.add('complete');
  $('postcard').hidden = $('console').hidden = true;
  $('finish').hidden = false;
  const named = deck.filter((p, i) => score(p, run.spots[i]) >= 40).length;
  $('intro').textContent = named === deck.length ? 'You knew every spot!' :
    named >= 3 ? 'You know your way around Bengaluru!' : 'Revisit these spots in your Bengaluru passport.';
  $('title').textContent = total() + ' / 500';
  $('summary').textContent = named + ' of 5 named · ' + run.streak + '-day streak';
  $('results').replaceChildren(...deck.map((p, i) => {
    const li = element('li');
    li.append(placeRow(p, '+' + score(p, run.spots[i])));
    return li;
  }));
  $('again').hidden = run.round >= Rounds.MOST && run.day === today();
  $('share').textContent = 'Share result';
  if (firstView) {
    scrollTo({ top: 0, behavior: 'instant' });
    $('title').focus({ preventScroll: true });
    if (named === deck.length) Juice.burst($('title'), 48);
    Juice.sound('win');
  }
}

$('again').onclick = () => {
  start(run.day === today() ? run.round + 1 : 0);
  focusGame();
  scrollTo({ top: 0, behavior: 'instant' });
};

Juice.toggle($('sound'));
Club.visit('beenhere');
if (!challenge && restore(read('beenhere'))) showStop();
else start(0);
