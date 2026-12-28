// The list of games. The pages and the server both read it, so a new game is added here once.
(function (root) {
  root.GAMES = {
    photocopier: {
      name: 'Human Photocopier',
      path: '/photocopier/',
      plays: 25, // the public play count starts here; every game played is added on top
      levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' }, // one daily board per level; {} for no boards
      note: '5 shapes' // shown under a name on the daily board
    }
  };
  // Ideas that can be voted on. Each needs a card in vote/index.html.
  root.IDEAS = ['pakka', 'ten', 'blink'];
})(typeof window === 'undefined' ? globalThis : window);
