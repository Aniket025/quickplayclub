// Seven prompts, 25 seconds each. A wrong answer can be tried again while the clock runs.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA'), box = $('game');
const read = () => { try { return JSON.parse(localStorage.getItem('crickillion')); } catch { return null; } };
const keep = () => { try { localStorage.setItem('crickillion', JSON.stringify(run)); } catch {} };
const fresh = round => ({ day, round, answers: [], ends: 0 });
let run = read()?.day === day ? read() : fresh(0), timer;
const set = () => Crickillion.set(Rounds.key(day, run.round));
const el = (tag, cls, ...inside) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (label, go, cls = 'btn') => { const b = el('button', cls, label); b.onclick = go; return b; };

function intro() {
  box.replaceChildren(el('div', 'panel',
    el('h2', '', 'Think rare'),
    el('p', '', 'Seven cricket prompts. Any right answer scores, but the one fewer people think of scores more.'),
    el('p', 'soft', `${Crickillion.SECONDS} seconds each.`),
    button('Start', () => { Club.played('crickillion', Club.round(day, run.round)); ask(); })));
}
function ask() {
  const n = run.answers.length, q = set()[n];
  run.ends ||= Date.now() + Crickillion.SECONDS * 1000; keep();
  const left = el('span'), bar = el('i'), say = el('p', 'soft say', 'Surname or full name both work.');
  say.setAttribute('role', 'status');
  const sound = el('button'); sound.type = 'button'; sound.setAttribute('aria-label', 'Sound'); Juice.toggle(sound);
  const input = el('input');
  Object.assign(input, { autocomplete: 'off', maxLength: 40, placeholder: 'Your answer', enterKeyHint: 'send' });
  input.setAttribute('aria-label', q.ask);
  input.setAttribute('autocapitalize', 'words'); input.setAttribute('spellcheck', 'false');
  const form = el('form', '', input, button('Lock in', null));
  form.onsubmit = e => {
    e.preventDefault();
    if (!input.value.trim()) return;
    if (!Crickillion.judge(q, input.value).points) { Juice.sound('bad'); Juice.play(form, 'shake'); say.textContent = 'Not on the list. Try another.'; return input.select(); }
    done(input.value.trim());
  };
  box.replaceChildren(el('div', 'top', el('b', '', `${n + 1} of ${Crickillion.PER}`), left, sound), el('div', 'clockbar', bar), el('h2', 'ask pop', q.ask), form, say,
    button('Skip', () => done(''), 'skip'));
  input.focus();
  clearInterval(timer);
  let last = 0;
  const tick = () => {
    const ms = run.ends - Date.now(), secs = Math.max(0, Math.ceil(ms / 1000));
    left.textContent = `${secs}s`;
    bar.classList.toggle('low', secs <= 5);
    if (secs <= 5 && secs > 0 && secs !== last) { last = secs; Juice.sound('tick'); }
    bar.style.width = `${Math.max(0, ms / Crickillion.SECONDS / 10)}%`;
    if (ms <= 0) done('');
  };
  timer = setInterval(tick, 200); tick();
}
function done(answer) {
  clearInterval(timer);
  const n = run.answers.length, q = set()[n], out = Crickillion.judge(q, answer);
  run.answers.push(answer); run.ends = 0; keep();
  Juice.sound(out.points >= 75 ? 'win' : out.points ? 'good' : 'bad');
  const rare = [...q.groups.at(-1)].map(a => a.split('|')[0]).slice(0, 3).join(', ');
  const score = el('div', 'big pop'), fill = el('i'), meter = el('div', 'meter', fill);
  meter.setAttribute('aria-label', `Rarity ${out.points} out of 100`);
  const next = button(run.answers.length < Crickillion.PER ? 'Next' : 'See my score', () => run.answers.length < Crickillion.PER ? ask() : result());
  next.disabled = true; // a held or doubled Enter must not skip past the score
  box.replaceChildren(el('h2', 'pop', out.points === 100 ? 'One in a Crickillion!' : out.points >= 75 ? 'Rare one' : out.points ? 'Counts' : 'No answer'),
    score, meter, el('p', '', out.name || q.ask), el('p', 'soft', `Rarest answers: ${rare}`), next);
  Juice.count(score, out.points);
  requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${out.points}%`; }));
  if (out.points >= 75) Juice.burst(score, out.points === 100 ? 36 : 18);
  setTimeout(() => { next.disabled = false; next.focus({ preventScroll: true }); }, 400);
}
async function result() {
  const out = run.answers.map((a, i) => Crickillion.judge(set()[i], a)), total = out.reduce((s, o) => s + o.points, 0);
  const marks = out.map(o => o.points === 100 ? '💎' : o.points >= 50 ? '🟩' : o.points ? '🟨' : '🟥');
  const rank = el('p', 'rank-line', '\u00a0'), score = el('div', 'big');
  box.replaceChildren(el('h2', '', 'Your innings'), score, el('p', 'soft', `of ${Crickillion.PER * 100} points`),
    el('ul', 'rows', ...out.map((o, i) => el('li', '', `${marks[i]} ${o.name || '—'}`, el('b', '', String(o.points))))), rank,
    el('div', 'row', button('Play again', () => { run = fresh(run.round + 1); keep(); Club.played('crickillion', Club.round(day, run.round)); ask(); }),
      button('Challenge a friend', async e => {
        const text = `Crickillion 🏏 ${day}\n${marks.join('')} ${total} points\nCan you think rarer? ${location.origin}/crickillion/`;
        try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } } catch {}
      }, 'btn ghost')),
    el('p', 'soft', 'Your best round each day counts.'));
  Juice.count(score, total, 900);
  const board = await Club.score('crickillion', day, 'daily', { round: run.round, answers: run.answers });
  rank.textContent = Club.place(board);
  if (board?.rank) Names.ask(rank);
}
if (run.answers.length >= Crickillion.PER) result();
else if (run.answers.length || run.ends) ask();
else intro();
