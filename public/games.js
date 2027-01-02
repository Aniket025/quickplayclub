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
    jam: {
      name: 'Jam Out', path: '/jam/', plays: 0,
      levels: { daily: 'Today' }, note: '3 streets', points: true
    },
    park: {
      name: 'Curb Shift', path: '/park/', plays: 0,
      levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert' }, note: '1 park', points: true
    },
    crickillion: {
      name: 'Crickillion', path: '/crickillion/', plays: 0,
      levels: { daily: 'Today' }, note: '7 prompts', points: true
    },
    number: {
      name: 'Hit the Number', path: '/number/', plays: 0,
      levels: { daily: 'Today' }, note: '3 targets', points: true
    },
    photocopier: {
      name: 'Human Photocopier',
      path: '/photocopier/',
      plays: 25, // the public play count starts here; every game played is added on top
      levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' }, // one board per level; {} for no boards
      note: '5 shapes' // what one round is
    }
  };
  // What a player plays for. Chosen on their device and changeable.
  root.CONTINENTS = { af: 'Africa', as: 'Asia', eu: 'Europe', na: 'North America', sa: 'South America', oc: 'Oceania' };
  // Ideas that can be voted on. Each needs a card in vote/index.html.
  root.IDEAS = ['pakka', 'ten', 'blink', 'balance', 'make24'];
})(typeof window === 'undefined' ? globalThis : window);
