// Turns the saved rows into one line per browser, and the totals above them. No database here, so it can be tested.
const day = at => new Date(at).toLocaleDateString('en-CA'); // the date on this Mac

// players: {id, nick, hidden}. visits: {visitor, game, at, opens}, one per browser and game. plays: {visitor, game, at}.
module.exports = function summarise({ players, visits, plays }, today = day(Date.now())) {
  const hidden = new Set(players.filter(p => p.hidden).map(p => p.id));
  const nicks = new Map(players.map(p => [p.id, p.nick]));
  const all = new Map();
  const seen = (id, at) => {
    const b = all.get(id) || { id, code: id.slice(0, 4), nick: nicks.get(id) || '', first: Infinity, last: 0, days: new Set(), opens: 0, played: {} };
    const time = new Date(at).getTime();
    b.first = Math.min(b.first, time); b.last = Math.max(b.last, time); b.days.add(day(at));
    all.set(id, b);
    return b;
  };
  for (const v of visits) if (!hidden.has(v.visitor)) seen(v.visitor, v.at).opens += v.opens;
  for (const p of plays) if (!hidden.has(p.visitor)) { const b = seen(p.visitor, p.at); b.played[p.game] = (b.played[p.game] || 0) + 1; }
  const browsers = [...all.values()].sort((a, b) => b.last - a.last)
    .map(b => ({ ...b, first: day(b.first), last: day(b.last), days: b.days.size }));
  return {
    totals: {
      browsers: browsers.length,
      played: browsers.filter(b => Object.keys(b.played).length).length,
      returned: browsers.filter(b => b.days > 1).length,
      fresh: browsers.filter(b => b.first === today).length
    },
    browsers
  };
};
