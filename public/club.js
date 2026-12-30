// What every game shares: a random ID and name for this browser, play counts and the weekly boards.
(function () {
  const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const keep = w => { try { localStorage.setItem('qpc-community', JSON.stringify(w)); } catch {} };
  function who() {
    const w = read('qpc-community');
    if (!w.me && crypto.randomUUID) { w.me = crypto.randomUUID(); keep(w); }
    return w;
  }
  // The name the player picked. Older Human Photocopier players have it in the game's own data.
  const chosen = () => who().nick || read('photocopier').name || '';
  // First guess from the device's time zone; the player can change it. No location is asked for.
  function continent() {
    if (who().continent) return who().continent;
    let zone = '';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
    const area = zone.split('/')[0];
    if (/^America\/(Argentina|Sao_Paulo|Bogota|Lima|Santiago|Caracas|Montevideo|La_Paz|Asuncion|Guayaquil|Guyana|Paramaribo|Cayenne|Manaus|Fortaleza|Recife|Bahia|Belem|Buenos_Aires|Cordoba)/.test(zone)) return 'sa';
    return { Africa: 'af', Asia: 'as', Europe: 'eu', America: 'na', US: 'na', Canada: 'na', Australia: 'oc', Pacific: 'oc', Indian: 'as' }[area] || '';
  }
  const post = (data, url = '/api/community/') => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, me: who().me, nick: chosen(), continent: continent() }) })
    .then(r => r.ok ? r.json() : null).catch(() => null);
  async function count(action, game, play) {
    if (!who().me) return null;
    const out = await post({ action, game, play });
    if (out) keep({ ...who(), shown: out.you });
    return out; // { plays, you }
  }
  const localDay = () => new Date().toLocaleDateString('en-CA');
  // Kept only in this browser, for the ticks on the homepage.
  function mark(game) {
    const w = who(), today = w.today?.day === localDay() ? w.today : { day: localDay(), games: [] };
    if (!today.games.includes(game)) keep({ ...w, today: { ...today, games: [...today.games, game] } });
  }
  const clean = s => String(s).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 12);
  function rename(nick) {
    keep({ ...who(), nick });
    // Human Photocopier keeps the name in its own data too.
    const own = read('photocopier');
    if (own.name !== undefined && own.name !== nick) try { localStorage.setItem('photocopier', JSON.stringify({ ...own, name: nick })); } catch {}
  }
  // The random name everyone starts with, worked out as the server does (api/community.js), so it can be shown before the first game.
  const ready = (async () => {
    const { me, shown } = who();
    if (!me || shown || !crypto.subtle) return;
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(me)));
    keep({ ...who(), shown: 'Player ' + [...sum.slice(0, 2)].map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase() });
  })().catch(() => {});
  window.Club = {
    ready, clean,
    playedToday: () => { const t = who().today; return t?.day === localDay() ? t.games : []; },
    chosen,
    continent,
    setContinent: code => { keep({ ...who(), continent: code }); return post({ action: 'player' }); },
    trivia: (day, action, data) => post({ ...data, day, action }, '/api/trivia/'),
    celebrity: (day, action, data) => post({ ...data, day, action }, '/api/celebrity/'),
    // The name of one round for the play count; round 0 is the day itself.
    round: (day, n) => n ? `${day}:${n}` : day,
    // The line under a result. The best round of the day is on the board, so that is what it shows.
    place: (board, unit = '') => board?.rank ? `Your best today: ${(Math.round(board.best * 10) / 10).toLocaleString('en-GB')}${unit} · #${board.rank} of ${board.of} this week` : 'Your score could not reach the board.',
    cup: (day, action, data) => post({ ...data, day, action }, '/api/cup/'),
    liar: (day, action, data) => post({ ...data, day, action }, '/api/liar/'),
    safe: (day, action, data) => post({ ...data, day, action }, '/api/safe/'),
    recall: (day, action, data) => post({ ...data, day, action }, '/api/recall/'),
    placeholder: () => who().shown || 'Your nickname',
    name: () => chosen() || who().shown || 'Guest',
    rename,
    // Saves a new name here and on the boards. If the boards cannot be reached, the old name stays.
    async setName(nick) {
      const before = chosen();
      rename(clean(nick));
      const out = await post({ action: 'player' });
      if (!out) rename(before);
      return Boolean(out);
    },
    saveName: () => post({ action: 'player' }),
    visit: game => count('visit', game),
    // Call when a game starts. `play` identifies this one game, so a reload is not counted twice.
    played: (game, play) => { mark(game); return count('play', game, play); },
    // Today's result. The server scores `data` itself with api/_games/<game>.js. `data.round` says which round of the day it was. Returns { rank, of, best }.
    score: (game, day, level, data) => who().me ? post({ ...data, action: 'score', game, day, level }) : Promise.resolve(null),
    board: (game, day) => fetch(`/api/community/?me=${who().me}&game=${game}&day=${day}`).then(r => r.ok ? r.json() : null)
      .then(d => d?.scores ? d : null).catch(() => null) // { scores: by level, players: most games }
  };
})();
