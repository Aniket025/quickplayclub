// Club bots: characters we run, with a score to beat in each game. They are not players: they are always tagged "Bot",
// never take a place or a medal, and are never saved, so they do not count towards games played or the continent race.
(function (root) {
  root.BOTS = { kiki: { name: 'Kiki', home: 'af' }, otto: { name: 'Otto', home: 'eu' }, bruno: { name: 'Bruno', home: 'sa' }, tilly: { name: 'Tilly', home: 'oc' } };
  // A good day's score, highest first. We choose these numbers.
  root.TO_BEAT = {
    beenhere: { kiki: 440, otto: 310, tilly: 180 },
    liar: { otto: 480, kiki: 360, bruno: 220 },
    trivia: { bruno: 400, otto: 300, kiki: 200 },
    over: { tilly: 1800, kiki: 1100, otto: 600 },
    celebrity: { kiki: 900, tilly: 650, bruno: 400 },
    safe: { otto: 450, tilly: 300, kiki: 150 },
    shootout: { bruno: 800, otto: 550, kiki: 350 },
    cup: { kiki: 450, bruno: 350, tilly: 250 },
    recall: { tilly: 70, otto: 50, bruno: 30 },
    umpire: { tilly: 4500, kiki: 3500, bruno: 2200 },
    jam: { tilly: 650, otto: 450, kiki: 250 },
    crickillion: { bruno: 450, tilly: 350, otto: 250 },
    number: { otto: 600, kiki: 400, bruno: 200 },
    photocopier: { otto: 80, bruno: 65, tilly: 50 }
  };
})(typeof window === 'undefined' ? globalThis : window);
