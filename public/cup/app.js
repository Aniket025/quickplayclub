// Country Cup. The server holds the questions, the answers and the clock.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA');
let game, at = 0, timer;

function el(tag, cls, text) { const e = document.createElement(tag); e.className = cls; e.textContent = text ?? ''; return e; }
function button(label, run, cls = 'btn') { const b = el('button', cls, label); b.onclick = run; return b; }
const flagOf = code => [...code].map(c => String.fromCodePoint(127397 + c.charCodeAt(0))).join('');
const nameOf = code => { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code); } catch { return code; } };
const total = () => game.rounds.reduce((sum, r) => sum + (r?.points || 0), 0);

async function ask(action, data) {
  const out = await Club.cup(day, action, data);
  if (out?.rounds) return (game = out);
  $('panel').replaceChildren(el('p', '', 'The round could not be loaded. Check your connection.'), button('Retry', start));
  return null;
}

function intro() {
  $('progress').textContent = 'Five rounds · 10 seconds each';
  $('panel').replaceChildren(el('h2', '', game.country ? `You are playing for ${flagOf(game.country)} ${nameOf(game.country)}` : 'Five rounds about the world'),
    el('p', 'soft', 'A flag, a capital, a landmark, a dish and a population puzzle. Faster right answers score more.'),
    button('Start', () => next(0)));
}
async function next(index) {
  at = index;
  if (await ask('show', { index })) show();
}

function show() {
  clearInterval(timer);
  const round = game.rounds[at], done = 'answer' in round, chosen = [];
  $('progress').textContent = `Round ${at + 1} of ${game.total} · ${total()} points`;
  const parts = [];
  const bar = el('div', 'clock'), fill = el('i', '');
  if (!done) { bar.append(fill); parts.push(bar); }
  parts.push(el('h2', '', round.title));
  if (round.image) parts.push(Object.assign(el('img', 'pic'), { src: round.image, alt: at === 0 ? 'A flag' : 'A landmark' }));
  let sent = false;
  const send = async pick => {
    if (sent) return;
    sent = true; clearInterval(timer);
    options.forEach(b => { b.disabled = true; });
    if (at === 0) Club.played('cup', Club.round(day, game.round));
    if (!await ask('answer', { index: at, pick })) return;
    show();
    if (at + 1 === game.total) Club.score('cup', day, 'daily', {}); // now, in case they leave before Final score
  };
  const options = round.options.map(option => button(option, e => {
    if (round.kind === 'choice') return send(option);
    const b = e.currentTarget;
    b.disabled = true; chosen.push(option); b.prepend(el('span', 'n', chosen.length));
    if (chosen.length === round.options.length) send(chosen.join('|'));
  }, 'option'));
  parts.push(...options);
  if (done) {
    const order = String(round.picked || '').split('|');
    options.forEach((b, i) => {
      const option = round.options[i];
      b.disabled = true;
      if (round.kind === 'choice') {
        if (option === round.answer) { b.classList.add('right'); b.textContent += ' ✓'; }
        else if (option === round.picked) { b.classList.add('wrong'); b.textContent += ' ✗'; }
      } else {
        const place = round.answer.split('|').indexOf(option), mine = order.indexOf(option);
        b.classList.add(mine === place ? 'right' : 'wrong');
        b.prepend(el('span', 'n', place + 1));
      }
    });
    parts.push(el('p', 'gain', round.points ? `+${round.points}` : round.picked === null ? 'Out of time' : 'Not this one'));
    if (round.fact) parts.push(el('p', 'soft', round.fact));
    parts.push(button(at + 1 < game.total ? 'Next round' : 'Final score', () => at + 1 < game.total ? next(at + 1) : finish()));
  }
  $('panel').replaceChildren(...parts);
  if (done) return;
  const end = performance.now() + round.left;
  const tick = () => {
    const left = Math.max(0, end - performance.now());
    fill.style.transform = `scaleX(${left / 10000})`;
    fill.style.background = left < 3000 ? '#ff4f6d' : '';
    if (!left) send(null);
  };
  tick(); timer = setInterval(tick, 100);
}

function standings() {
  const list = el('ol', 'table');
  let place = 0;
  for (const row of game.table.slice(0, 12)) {
    const ranked = row.n >= game.needed;
    const li = el('li', row.code === game.country ? 'mine' : '');
    const name = el('span', '', `${flagOf(row.code)} ${nameOf(row.code)}`);
    li.append(el('span', '', ranked ? ++place : '–'), name, ranked ? el('b', '', row.score) : el('small', '', `needs ${game.needed - row.n} more`));
    if (!ranked) li.lastChild.style.marginLeft = 'auto';
    list.append(li);
  }
  return list;
}

async function finish() {
  $('progress').textContent = 'Full time';
  const score = total(), right = game.rounds.filter(r => r.points).length;
  const rank = el('p', 'soft', ''); rank.setAttribute('role', 'status');
  const board = await Club.score('cup', day, 'daily', {});
  await ask('load'); // the table now includes this score
  if (!game) return;
  const country = game.country ? nameOf(game.country) : '';
  rank.textContent = Club.place(board);
  const share = button(country ? `Call in ${country}` : 'Challenge a friend', async () => {
    const marks = game.rounds.map(r => r.points ? '🟩' : '🟥').join('');
    const text = `Country Cup ${day}\n${marks} ${score} points${country ? ` for ${flagOf(game.country)} ${country}` : ''}\nPlay for your country: ${location.origin}/cup/`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); share.textContent = 'Copied'; } } catch {}
  }, 'btn ghost');
  const parts = [el('div', 'big', score), el('p', 'soft', `${right} of ${game.total} right${country ? ` for ${country}` : ''}`), rank, button('Play again', again), share];
  if (game.table.length) parts.push(el('h2', '', 'Countries today'), standings());
  parts.push(el('p', 'soft', `A country joins the table after ${game.needed} players. Your best score each day counts.`));
  $('panel').replaceChildren(...parts);
  if (board?.rank) Names.ask(rank);
}

async function again() { if (await ask('again', { round: game.round })) next(0); }
async function start() {
  if (!await ask('load')) return;
  const played = game.rounds.filter(r => r && 'answer' in r).length;
  if (played === game.total) finish();
  else if (played || game.rounds[0]) next(played);
  else intro();
}
start();
