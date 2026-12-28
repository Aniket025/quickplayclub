// Homepage animation only. Nothing is stored or sent.
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));

// The phone plays one round over and over.
async function demo() {
  const say = t => { $('say').textContent = t; };
  for (;;) {
    say('Remember this shape'); $('shape').style.opacity = 1; $('score').textContent = '??.?%';
    for (const id of ['one', 'two']) { $(id).style.transition = 'none'; $(id).style.strokeDashoffset = 1; }
    await wait(1800);
    $('shape').style.opacity = 0; await wait(500);
    for (const [id, text] of [['one', 'Attempt 1: from memory'], ['two', 'Attempt 2: get closer']]) {
      say(text); $(id).style.transition = ''; $(id).style.strokeDashoffset = 0; await wait(1600);
    }
    say('Close to the original!'); $('shape').style.opacity = 0.35;
    for (let i = 1; i <= 24; i++) { $('score').textContent = (87.6 * (1 - (1 - i / 24) ** 3)).toFixed(1) + '%'; await wait(35); }
    await wait(2600);
  }
}

// Time left until local midnight, when the daily shapes change.
function countdown() {
  const now = new Date(), next = new Date(now); next.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((next - now) / 1000));
  $('count').textContent = [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':');
}

countdown(); setInterval(countdown, 1000);

// Cards slide in as they are scrolled to.
document.documentElement.classList.add('js');
const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + 'ms'; seen.observe(el); });

// Phone layout: a Play button stays in reach once the top section has scrolled away.
// It also steps aside for the closing banner, which has its own Play button.
const covered = new Set();
const sticky = new IntersectionObserver(list => {
  list.forEach(e => covered[e.isIntersecting ? 'add' : 'delete'](e.target));
  $('sticky').classList.toggle('off', covered.size > 0);
});
sticky.observe($('hero'));
sticky.observe(document.querySelector('.band'));

if (calm) { $('say').textContent = 'Draw it from memory'; $('shape').style.opacity = 0; $('score').textContent = '87.6%'; }
else demo();

// Play counts on the game cards; they stay hidden if they cannot be loaded.
fetch('/api/community/').then(r => r.ok ? r.json() : null).then(d => {
  document.querySelectorAll('[data-plays]').forEach(spot => {
    const n = d?.plays?.[spot.dataset.plays];
    if (!n) return;
    spot.textContent = `▶ ${n} plays`;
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
