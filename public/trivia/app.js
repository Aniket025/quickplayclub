// Five questions a round. The server holds the answers and your progress.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA');
let quiz, round = 0, at = 0;

function el(tag, cls, text) { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; }
function button(label, run, cls = 'btn') { const b = el('button', cls, label); b.onclick = run; return b; }
const right = () => quiz.filter(q => q.answer && q.picked === q.answer).length;

async function ask(action, data) {
  const out = await Club.trivia(day, action, data);
  if (out?.questions) { round = out.round; return (quiz = out.questions); }
  $('panel').replaceChildren(el('p', '', 'The questions could not be loaded. Check your connection.'), button('Retry', start));
  return null;
}

function show() {
  const q = quiz[at];
  $('progress').textContent = `Question ${at + 1} of ${quiz.length}`;
  const options = q.options.map(option => button(option, async () => {
    options.forEach(b => { b.disabled = true; });
    if (at === 0) Club.played('trivia', Club.round(day, round));
    if (!await ask('answer', { index: at, pick: option })) return;
    show();
    if (quiz.every(q => q.answer)) Club.score('trivia', day, 'daily', {}); // now, in case they leave before Full time
  }, 'option'));
  $('panel').replaceChildren(el('h2', '', q.question), ...options);
  if (!q.answer) return;
  options.forEach(b => {
    b.disabled = true;
    if (b.textContent === q.answer) { b.classList.add('right'); b.textContent += ' ✓'; }
    else if (b.textContent === q.picked) { b.classList.add('wrong'); b.textContent += ' ✗'; }
  });
  $('panel').append(el('p', 'soft', q.fact), button(at + 1 < quiz.length ? 'Next question' : 'Full time', () => {
    at++;
    if (at < quiz.length) show(); else fullTime();
  }));
}

async function fullTime() {
  const score = right();
  $('progress').textContent = 'Full time';
  const area = CONTINENTS[Club.continent()];
  const rank = el('p', 'soft', '');
  $('panel').replaceChildren(el('div', 'big', `${score} / ${quiz.length}`),
    el('p', 'soft', (area ? `You scored for ${area}. ` : '') + 'Your best round each day counts.'), rank,
    button('Play again', again),
    button('Challenge a friend', async e => {
      const text = `Football Trivia · ${day} · ${score}/${quiz.length}\nCan you beat me? ${location.origin}/trivia/`;
      try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } } catch {}
    }, 'btn ghost'));
  const board = await Club.score('trivia', day, 'daily', {});
  rank.textContent = Club.place(board);
  if (board?.rank) Names.ask(rank);
}

async function again() {
  if (!await ask('again', { round })) return;
  at = 0; show();
}
async function start() {
  if (!await ask('load')) return;
  at = quiz.findIndex(q => !q.answer);
  if (at < 0) fullTime(); else show();
}
start();
