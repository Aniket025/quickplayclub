const $ = id => document.getElementById(id);
const today = () => new Date().toLocaleDateString('en-CA');
const day = today();
let logos, state;
const key = 'qpc-recall';
const canvas = $('canvas');
const action = $('action');
const palette = $('palette');

function save() {
  const { draft, reveal, rounds } = state;
  try { localStorage.setItem(key, JSON.stringify({ day, round: state.round, draft, reveal, index: rounds.length })); } catch {}
}

async function load() {
  screen('Loading today’s logos…', '', 'Loading…', load);
  action.disabled = true;
  const run = await Club.recall(day, 'load');
  if (!run) return screen('Couldn’t load today’s logos', 'Check your connection and try again.', 'Retry', load);
  state = run;
  logos = run.logos;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.day === day && (saved.round || 0) === state.round && saved.index === state.rounds.length) {
      state.draft = saved.draft;
      state.reveal = saved.reveal;
    }
  } catch {}
  if (state.reveal && state.rounds.length) reveal();
  else if (state.rounds.length === logos.length) results();
  else play();
}

function artwork(logo, picks, paint) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 200 160');
  svg.setAttribute('role', paint ? 'group' : 'img');
  svg.setAttribute('aria-label', paint ? logo.name : logo.name + ' — ' + picks.join(', '));
  logo.paths.forEach((d, i) => {
    const path = document.createElementNS(svg.namespaceURI, d.text ? 'text' : 'path');
    if (d.text) {
      path.textContent = d.text;
      path.setAttribute('x', d.x);
      path.setAttribute('y', d.y);
      path.setAttribute('font-size', d.size);
      path.setAttribute('textLength', d.width);
      path.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      path.setAttribute('text-anchor', 'middle');
      path.setAttribute('dominant-baseline', 'central');
    } else {
      path.setAttribute('d', d);
    }
    path.setAttribute('fill', Recall.colors[picks[i]] || '#dddce7');
    if (paint) {
      path.setAttribute('tabindex', '0');
      path.setAttribute('role', 'button');
      path.setAttribute('aria-label', 'Part ' + (i + 1) + ', ' + (picks[i] || 'blank'));
      path.onclick = () => paint(path, i);
      path.onkeydown = event => {
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          paint(path, i);
        }
      };
    }
    svg.append(path);
  });
  if (logo.name === 'London Underground' || logo.name === 'BMW') {
    const label = document.createElementNS(svg.namespaceURI, 'text');
    const bmw = logo.name === 'BMW';
    label.textContent = bmw ? 'B M W' : 'UNDERGROUND';
    label.setAttribute('x', 100);
    label.setAttribute('y', bmw ? 25 : 86);
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('font-size', bmw ? 12 : 17);
    label.setAttribute('fill', 'white');
    label.setAttribute('stroke', '#15112d');
    label.setAttribute('stroke-width', '.4');
    label.setAttribute('pointer-events', 'none');
    svg.append(label);
  }
  return svg;
}

function screen(title, hint, label, next) {
  $('title').textContent = title;
  $('hint').textContent = hint;
  $('status').textContent = '';
  $('clue').hidden = true;
  $('clueColors').textContent = '';
  $('share').hidden = true;
  palette.replaceChildren();
  canvas.replaceChildren();
  action.disabled = false;
  action.textContent = label;
  action.onclick = next;
  $('title').focus({ preventScroll: true });
}

function play() {
  const index = state.rounds.length;
  const logo = logos[index];
  $('progress').textContent = `Logo ${index + 1} of 3`;
  const picks = logo.paths.map((_, i) => Recall.palette.includes(state.draft?.[i]) ? state.draft[i] : null);
  let selected = Recall.palette[0];
  screen(logo.name, 'Pick a color, then tap a part to paint it. Close colors earn half marks.', 'Lock in', () => request('lock'));

  async function request(kind) {
    if (today() !== day) return location.reload();
    action.disabled = true;
    $('clue').disabled = true;
    $('status').textContent = kind === 'hint' ? 'Getting colors…' : 'Checking colors…';
    const run = await Club.recall(day, kind, { index, picks: kind === 'lock' ? picks : undefined });
    $('clue').disabled = false;
    if (!run) {
      update();
      $('status').textContent = 'Couldn’t connect. Please try again.';
      return;
    }
    state = run;
    logos = run.logos;
    if (run.rounds.length > index) {
      state.reveal = true;
      save();
      return reveal();
    }
    state.draft = picks;
    save();
    showColors();
    update();
  }

  function showColors() {
    $('clue').hidden = true;
    $('clueColors').textContent = state.clue.join(' · ');
  }
  $('clue').textContent = `Show colors (−${Recall.hintCost} points)`;
  if (state.hint) showColors();
  else $('clue').hidden = false;
  $('clue').onclick = () => request('hint');

  function update() {
    const left = picks.filter(color => !color).length;
    $('status').textContent = left ? `${left} ${left === 1 ? 'part' : 'parts'} left` : 'All filled. Ready?';
    action.disabled = left > 0;
  }
  canvas.append(artwork(logo, picks, (path, i) => {
    if (today() !== day) return location.reload();
    if ($('clue').disabled) return;
    if (!picks.some(Boolean) && !index) Club.played('recall', Club.round(day, state.round));
    picks[i] = selected;
    state.draft = picks;
    save();
    path.setAttribute('fill', Recall.colors[selected]);
    path.setAttribute('aria-label', 'Part ' + (i + 1) + ', ' + selected);
    update();
  }));
  for (const color of Recall.palette) {
    const button = document.createElement('button');
    button.style.setProperty('--paint', Recall.colors[color]);
    button.append(document.createElement('span'), color);
    button.setAttribute('aria-pressed', color === selected);
    button.onclick = () => {
      selected = color;
      for (const item of palette.children) item.setAttribute('aria-pressed', item === button);
    };
    palette.append(button);
  }
  update();
}

function comparison(i) {
  const logo = logos[i];
  const pair = document.createElement('div');
  pair.className = 'pair';
  for (const [label, colors] of [['Yours', state.rounds[i]], ['Original', logo.answers]]) {
    const side = document.createElement('div');
    side.append(artwork(logo, colors), label);
    pair.append(side);
  }
  canvas.append(pair);
}

function reveal() {
  const i = state.rounds.length - 1;
  const logo = logos[i];
  const marks = logo.answers.map((color, j) => Recall.credit(state.rounds[i][j], color));
  const hits = marks.filter(mark => mark === 1).length;
  const near = marks.filter(mark => mark === 0.5).length;
  $('progress').textContent = `Logo ${i + 1} of 3`;
  screen(logo.name, `${hits} of ${logo.answers.length} correct${near ? ` · ${near} close (half marks)` : ''}`, i === 2 ? 'See my score' : 'Next logo', () => {
    state.reveal = false;
    save();
    if (i === 2) results();
    else play();
  });
  comparison(i);
  if (i === 2) submit();
}

let pending;
function submit() {
  if (!pending && !state.rank) {
    pending = Club.score('recall', day, 'daily', {}).then(board => {
      if (board?.rank && day === today()) {
        state.rank = Club.place(board, '%');
      }
    });
  }
  return pending;
}

async function again() {
  action.disabled = true;
  await submit(); // this round first
  const run = await Club.recall(day, 'again', { round: state.round });
  if (!run) { action.disabled = false; $('status').textContent = 'Couldn’t connect. Please try again.'; return; }
  state = run; logos = run.logos; pending = null;
  canvas.className = '';
  save(); play();
}

async function results() {
  const percent = state.percent;
  const detail = state.hints
    ? `${state.hints} ${state.hints === 1 ? 'hint' : 'hints'} used · −${state.hints * Recall.hintCost} points`
    : 'Three new logos every time. Your best score each day counts.';
  $('progress').textContent = 'Your score';
  screen(percent + '%', detail, 'Play again', again);
  $('share').hidden = false;
  $('share').textContent = 'Challenge a friend';
  $('share').onclick = async () => {
    const text = `Logo Recall · ${day} · ${percent}%\nCan you beat my score?`;
    const url = location.origin + '/recall/';
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(text + '\n' + url);
      $('share').textContent = 'Link copied!';
    } catch (error) {
      if (error.name !== 'AbortError') $('status').textContent = text + ' ' + url;
    }
  };
  canvas.className = 'summary';
  logos.forEach((_, i) => comparison(i));
  await submit();
  if (state.rank && action.textContent === 'Play again') { $('status').textContent = state.rank; Names.ask($('status')); }
}

Club.visit('recall');
load();

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && today() !== day) location.reload();
});
