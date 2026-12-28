// Five penalties a day. Progress is saved in this browser.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA');
let saved;
try { saved = JSON.parse(localStorage.getItem('qpc-shootout')); } catch {}
if (saved?.day !== day) saved = { day, kicks: [] };
const save = () => { try { localStorage.setItem('qpc-shootout', JSON.stringify(saved)); } catch {} };
const results = () => saved.kicks.map((k, i) => Shootout.kick(day, i, k));
const dots = () => Array.from({ length: Shootout.KICKS }, (_, i) => ({ goal: '🟢', saved: '🔴', missed: '⚪' })[results()[i]?.result] || '·').join(' ');

// The goal mouth is 300 by 150, starting at 30,40.
const px = x => 30 + x * 300, py = y => 40 + y * 150;
const net = () => [...Array(9)].map((_, i) => `<path d="M${60 + i * 30} 40V190"/>`).join('') + [...Array(4)].map((_, i) => `<path d="M30 ${70 + i * 30}H330"/>`).join('');
function button(label, run) {
  const b = document.createElement('button');
  b.className = 'btn'; b.textContent = label; b.onclick = run;
  return b;
}

let timer;
function play() {
  if (saved.kicks.length >= Shootout.KICKS) return fullTime();
  const n = saved.kicks.length;
  let aim, power = 0;
  $('progress').textContent = `Kick ${n + 1} of ${Shootout.KICKS} · ${dots()}`;
  $('panel').innerHTML = `<svg class="goal" viewBox="0 0 360 260" role="application" aria-label="The goal. Tap where to shoot, or use the arrow keys." tabindex="0">
    <rect width="360" height="260" fill="#15803d"/><g stroke="#ffffff44" fill="none">${net()}</g>
    <path d="M30 190V40H330V190" fill="none" stroke="#fff" stroke-width="7"/>
    <g id="keeper" stroke="#ffd23f" stroke-width="10" stroke-linecap="round" fill="none"><path d="M180 128v30M180 135l-30-16M180 135l30-16M180 158l-14 24M180 158l14 24"/><circle cx="180" cy="110" r="11" fill="#ffd23f" stroke="none"/></g>
    <circle id="aim" r="16" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 5" hidden visibility="hidden"/>
    <circle class="ball" cx="180" cy="232" r="12" fill="#fff"/></svg>
    <p id="say" class="soft">Tap the goal where you want to shoot.</p><div class="meter" aria-label="Power"><i id="needle"></i></div>`;
  const goal = $('panel').querySelector('svg');
  const shoot = button('Shoot', () => {
    clearInterval(timer);
    const shot = { x: aim[0], y: aim[1], power };
    saved.kicks.push(shot); save();
    const out = Shootout.kick(day, n, shot);
    shoot.remove();
    goal.onclick = goal.onkeydown = null;
    $('aim').setAttribute('visibility', 'hidden');
    goal.querySelector('.ball').style.transform = `translate(${px(out.ball[0]) - 180}px, ${py(out.ball[1]) - 232}px)`;
    $('keeper').style.transform = `translate(${(px(out.keeper[0]) - 180) * .85}px, ${(py(out.keeper[1]) - 140) * .7}px)`;
    $('say').textContent = { goal: `GOAL! +${out.points}`, saved: 'Saved by the keeper.', missed: 'Off target.' }[out.result];
    $('progress').textContent = `Kick ${n + 1} of ${Shootout.KICKS} · ${dots()}`;
    $('panel').append(button(n + 1 < Shootout.KICKS ? 'Next kick' : 'Full time', play));
  });
  shoot.disabled = true;
  $('panel').append(shoot);
  function set(x, y) {
    aim = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))];
    const mark = $('aim');
    mark.setAttribute('cx', px(aim[0])); mark.setAttribute('cy', py(aim[1])); mark.setAttribute('visibility', 'visible'); mark.removeAttribute('hidden');
    $('say').textContent = 'Now press Shoot when the power looks right.';
    shoot.disabled = false;
    if (n === 0) Club.played('shootout', day);
  }
  goal.onclick = e => {
    const box = goal.getBoundingClientRect();
    set(((e.clientX - box.left) / box.width * 360 - 30) / 300, ((e.clientY - box.top) / box.height * 260 - 40) / 150);
  };
  goal.onkeydown = e => {
    const step = { ArrowLeft: [-.08, 0], ArrowRight: [.08, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key];
    if (!step) return;
    e.preventDefault();
    set((aim?.[0] ?? .5) + step[0], (aim?.[1] ?? .5) + step[1]);
  };
  let t = 0;
  clearInterval(timer);
  timer = setInterval(() => {
    t = (t + .025) % 2;
    power = Math.round((t < 1 ? t : 2 - t) * 100) / 100;
    $('needle').style.left = `calc(${power * 100}% - 3px)`;
  }, 25);
}

async function fullTime() {
  const all = results(), goals = all.filter(r => r.result === 'goal').length, points = all.reduce((s, r) => s + r.points, 0);
  $('progress').textContent = 'Full time';
  $('panel').innerHTML = `<div class="big">${goals} / ${Shootout.KICKS}</div><p>${points} points · ${dots()}</p><p class="soft" id="for"></p><p class="soft" id="rank" role="status"></p>`;
  const area = CONTINENTS[Club.continent()];
  $('for').textContent = area ? `You scored for ${area}. Five new kicks tomorrow.` : 'Five new kicks tomorrow.';
  $('panel').append(button('Challenge a friend', async e => {
    const text = `Shootout · ${day} · ${goals}/${Shootout.KICKS} (${points} points)\nCan you beat me? ${location.origin}/shootout/`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } } catch {}
  }));
  const board = await Club.score('shootout', day, 'daily', { kicks: saved.kicks });
  $('rank').textContent = board?.rank ? `#${board.rank} of ${board.of} today` : 'Your score could not reach the board.';
}

play();
