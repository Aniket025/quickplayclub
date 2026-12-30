// The list of games. The pages and the server both read it, so a new game is added here once. The leaderboards show them in this order.
(function (root) {
  root.GAMES = {
    liar: {
      name: 'One Liar', path: '/liar/', plays: 0,
      levels: { daily: 'Today' }, note: '3 cases', points: true
    },
    trivia: {
      name: 'Football Trivia', path: '/trivia/', plays: 0,
      levels: { daily: 'Today' }, note: '5 questions', points: true
    },
    over: {
      name: 'Super Over', path: '/over/', plays: 0,
      levels: { daily: 'Today' }, note: '6 balls', points: true
    },
    celebrity: {
      name: 'Guess the Celebrity', path: '/celebrity/', plays: 0,
      levels: { movies: 'Movies & TV', sports: 'Sports', music: 'Music', creators: 'Creators & Personalities' }, note: '3 rounds of 5', points: true
    },
    safe: {
      name: 'Crack the Safe', path: '/safe/', plays: 0,
      levels: { daily: 'Today' }, note: '3 safes', points: true
    },
    shootout: {
      name: 'Shootout', path: '/shootout/', plays: 0,
      levels: { daily: 'Today' }, note: '5 penalties', points: true
    },
    cup: {
      name: 'Country Cup', path: '/cup/', plays: 0,
      levels: { daily: 'Today' }, note: '5 rounds', points: true
    },
    recall: {
      name: 'Logo Recall', path: '/recall/', plays: 0,
      levels: { daily: 'Daily' }, note: '3 logos'
    },
    umpire: {
      name: 'Third Umpire',
      path: '/umpire/',
      plays: 0,
      levels: { daily: 'Today' },
      note: '10 balls',
      points: true // board scores are points, not percentages
    },
    photocopier: {
      name: 'Human Photocopier',
      path: '/photocopier/',
      plays: 25, // the public play count starts here; every game played is added on top
      levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' }, // one daily board per level; {} for no boards
      note: '5 shapes' // shown under a name on the daily board
    }
  };
  // What a player plays for. Chosen on their device and changeable.
  root.CONTINENTS = { af: 'Africa', as: 'Asia', eu: 'Europe', na: 'North America', sa: 'South America', oc: 'Oceania' };
  // Ideas that can be voted on. Each needs a card in vote/index.html.
  root.IDEAS = ['pakka', 'ten', 'blink', 'balance', 'make24'];
})(typeof window === 'undefined' ? globalThis : window);
