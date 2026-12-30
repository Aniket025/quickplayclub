const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA');
const panel = $('panel');
const status = $('status');
let rounds, at = 0, busy = false;

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, run, className = 'btn') {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', run);
  return node;
}

function heading(text) {
  const h = el('h2', '', text);
  h.tabIndex = -1;
  return h;
}

async function ask(action, data) {
  if (busy) return false;
  busy = true;
  status.textContent = '';
  panel.setAttribute('aria-busy', 'true');
  panel.querySelectorAll('button').forEach(b => { b.disabled = true; });
  const result = await Club.celebrity(day, action, data);
  busy = false;
  panel.setAttribute('aria-busy', 'false');
  if (result?.rounds) {
    rounds = result.rounds;
    return true;
  }
  status.textContent = 'Connection lost. Try loading the quiz again.';
  panel.replaceChildren(button('Retry', start));
  panel.firstElementChild.focus();
  return false;
}

const stages = ['Forehead', 'Half face', 'Full face'];

function portrait(round) {
  // Coordinates are measured on each original photo at a reference width of 180.
  const [center, top, brow, chin] = round.face;
  const height = chin - top;
  const full = round.stage === 2 || Boolean(round.answer);
  const frame = el('figure', 'portrait');
  const crop = el('div', 'crop');
  const image = el('img', '');
  image.alt = round.answer || stages[round.stage] + ' · Mystery celebrity';
  image.draggable = false;
  const margin = full ? 15 : 7;
  const scale = (100 - margin * 2) / height;
  image.style.width = 180 * scale + '%';
  image.style.left = 50 - center * scale + '%';
  image.style.top = margin - top * scale + '%';
  frame.append(crop);
  if (!full) {
    const edge = round.stage === 0 ? margin + (brow - top) * scale : 50;
    frame.style.setProperty('--edge', edge + '%');
    crop.style.clipPath = 'inset(0 0 ' + (100 - edge) + '% 0)';
    frame.append(el('span', 'stage', stages[round.stage]));
  }
  image.addEventListener('error', () => {
    frame.replaceChildren(button('Reload photo', () => frame.replaceWith(portrait(round))));
  });
  image.src = round.portrait;
  crop.append(image);
  return frame;
}

async function attempt(action, pick) {
  const { stage } = rounds[at];
  if (!await ask(action, { index: at, stage, pick })) return;
  if (at === 0 && stage === 0) Club.played('celebrity', day);
  show();
  if (rounds[at].answer) {
    panel.querySelector('.feedback').focus();
  } else {
    status.textContent = action === 'answer' ? 'Incorrect. Try again with more of the face.' : 'More of the face is visible.';
    panel.querySelector('input').focus({ preventScroll: true });
  }
}

function show() {
  const round = rounds[at];
  const info = el('div', 'round-head');
  info.append(el('span', '', `Portrait ${at + 1} of ${rounds.length}`), el('span', 'category', round.category));
  panel.replaceChildren(info, portrait(round), heading(round.answer || 'Who is this?'));

  if (round.answer) {
    const feedback = el('p', round.correct ? 'feedback correct' : 'feedback', round.correct ? 'Correct!' : 'Round over');
    feedback.tabIndex = -1;
    const last = at === rounds.length - 1;
    panel.append(feedback, button(last ? 'See your score' : 'Next portrait', () => {
      if (last) return finish(true);
      at++;
      show();
      panel.querySelector('input').focus({ preventScroll: true });
    }));
    return;
  }

  const form = el('form', 'guess');
  const input = el('input', '');
  input.type = 'text';
  input.placeholder = 'Type the full name';
  input.setAttribute('aria-label', 'Celebrity’s full name');
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.enterKeyHint = 'go';
  input.maxLength = 80;
  input.required = true;
  input.pattern = '.*[a-zA-Z].*';
  const submit = el('button', 'btn', 'Guess');
  submit.type = 'submit';
  form.append(input, submit);
  form.addEventListener('submit', event => {
    event.preventDefault();
    attempt('answer', input.value.trim());
  });
  const label = round.stage === 2 ? 'Give up and show name' : 'Show a little more';
  panel.querySelector('.portrait').after(button(label, () => attempt('skip'), 'reveal'));
  panel.append(el('p', 'soft', `Guess ${round.stage + 1} of 3`), form);
}

async function share(total, target) {
  const tiles = rounds.map(round => round.points ? ['🟩', '🟨', '🟧'][round.stage] : '⬜').join('');
  const text = `Guess the Celebrity · ${day}\n${tiles} ${total}/${rounds.length * 100}\n${location.origin}/celebrity/`;
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      target.textContent = 'Score copied';
    }
  } catch (error) {
    if (error.name !== 'AbortError') status.textContent = 'Sharing is unavailable in this browser.';
  }
}

async function finish(focus = false) {
  const total = rounds.reduce((sum, round) => sum + round.points, 0);
  const title = heading('Today’s score');
  const results = el('ul', 'results');
  for (const { answer, points } of rounds) {
    const row = el('li', '');
    row.append(el('strong', '', answer), el('span', points ? 'earned' : '', `${points} points`));
    results.append(row);
  }
  const rank = el('p', 'soft', 'Saving your score…');
  rank.setAttribute('role', 'status');
  panel.replaceChildren(title, el('p', 'score-total', `${total} / ${rounds.length * 100}`),
    results, rank, button('Share score', event => share(total, event.currentTarget)),
    el('p', 'soft', 'Three new faces tomorrow.'));
  if (focus) title.focus({ preventScroll: true });
  const board = await Club.score('celebrity', day, 'daily', {});
  if (board?.rank) rank.textContent = `#${board.rank} of ${board.of} today`;
  else if (board?.ok) rank.textContent = 'Score saved to today’s leaderboard.';
  else {
    rank.textContent = 'Your score could not reach the leaderboard.';
    rank.after(button('Retry saving', event => {
      event.currentTarget.remove();
      finish(true);
    }, 'secondary'));
  }
}

async function start() {
  if (!await ask('load')) return;
  at = rounds.findIndex(round => round && !round.answer);
  if (at === -1) finish();
  else show();
}

start();
