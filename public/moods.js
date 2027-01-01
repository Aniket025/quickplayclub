// "What are you in the mood for?" on the homepage. Change the moods and their games here.
(function (root) {
  root.MOODS = {
    brain: { icon: '🧠', name: 'Feel brainy', head: 'Feel brainy', line: 'Logic and numbers. No luck, just your head.', games: ['liar', 'safe', 'number', 'jam'] },
    fun: { icon: '🎉', name: 'Just have fun', head: 'Just for fun', line: 'Nothing to study. Tap, laugh, go again.', games: ['shootout', 'jam', 'over', 'photocopier'] },
    sport: { icon: '🏏', name: 'Talk sport', head: 'For sports fans', line: 'Cricket and football: timing, calls and trivia.', games: ['over', 'crickillion', 'shootout', 'trivia', 'umpire'] },
    know: { icon: '🌍', name: 'Test what I know', head: 'Know it all?', line: 'Places, faces, flags, logos and facts.', games: ['beenhere', 'celebrity', 'cup', 'recall', 'crickillion', 'trivia'] }
  };
  if (typeof document === 'undefined') return;

  const $ = id => document.getElementById(id);
  const cards = [...document.querySelectorAll('.game')];
  const home = cards.map(card => [card, card.parentNode]); // where each card sits with no mood picked
  const head = $('games-head'), sub = $('games-sub'), normal = [head.textContent, sub.textContent];
  const buttons = [...document.querySelectorAll('[data-mood]')];
  let now = '';

  function pick(id) {
    now = Object.hasOwn(root.MOODS, id) ? id : '';
    const mood = root.MOODS[now];
    home.forEach(([card, grid]) => { grid.append(card); card.hidden = !!mood; });
    if (mood) for (const game of mood.games) {
      const card = cards.find(c => c.dataset.game === game);
      card.hidden = false;
      document.querySelector('.trending').append(card);
    }
    head.textContent = mood ? `${mood.icon} ${mood.head}` : normal[0];
    sub.textContent = mood ? mood.line : normal[1];
    $('more').hidden = !!mood;
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.mood === now));
    try { localStorage.setItem('qpc-mood', now); } catch {}
    dispatchEvent(new Event('mood'));
  }
  for (const b of buttons) b.onclick = () => {
    const id = b.dataset.mood;
    pick(id);
    history.replaceState(null, '', id ? `?mood=${id}` : location.pathname);
    if (b.closest('#moods')) $('games').scrollIntoView({ behavior: 'smooth' });
  };
  // The cards of the picked mood, in its order; nothing when none is picked.
  root.moodCards = () => now ? root.MOODS[now].games.map(g => cards.find(c => c.dataset.game === g)) : null;
  let kept = '';
  try { kept = localStorage.getItem('qpc-mood') || ''; } catch {}
  pick(new URLSearchParams(location.search).get('mood') ?? kept); // a shared link wins over the last choice
})(typeof window === 'undefined' ? globalThis : window);
