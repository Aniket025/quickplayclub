// Shared by the browser and the score endpoint. Positions are in 12.5-metre units on bengaluru.svg.
(function (root) {
  const { groups, places } = root.BeenHere;
  const awards = [100, 70, 40];
  const size = groups.length;
  const modulo = (v, n) => ((v % n) + n) % n;

  // Each theme can grow independently. Deal the entire group before repeating it
  // on replays. Stagger the daily rotation so different groups mix over time.
  function itinerary(day, round = 0) {
    const n = (Date.parse(day) - Date.UTC(2027, 0, 1)) / 86400000;
    return groups.map((group, i) => {
      const span = group.length;
      const cycle = Math.floor(n / span) + Math.floor(round / span);
      const phase = Math.floor(cycle / (i + 1));
      const p = group[modulo(n + round + phase, span)];
      // Lead with a different angle next time. Keep the last photo for the reveal.
      if (cycle % 2 === 0) return p;
      const swap = ([a, b, c]) => [b, a, c];
      return { ...p, photos: swap(p.photos), views: swap(p.views) };
    });
  }

  // Keep Kannada vowel marks. Ignore spacing, apostrophes and common city suffixes.
  function normal(text) {
    return text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '')
      .replace(/(bengaluru|bangalore|blr)$/, '');
  }

  // Allow one typo (including a transposition), except in short names such as UB.
  function close(a, b) {
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (a[i] === b[i]) i++;
    if (a.length !== b.length) {
      const [s, l] = a.length < b.length ? [a, b] : [b, a];
      return s.slice(i) === l.slice(i + 1);
    }
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }

  function identify(text) {
    const guess = normal(text);
    return places.find(p => [p.name, ...p.aliases].some(name => close(normal(name), guess)))?.id ?? null;
  }

  function distance(place, pin) {
    return Math.ceil(Math.hypot(place.x - pin[0], place.y - pin[1]) * 12.5);
  }

  // A null pick is a pass or an unrecognised name. Only the place IDs leave the device.
  function score(place, entry) {
    const picks = entry?.picks;
    if (!Array.isArray(picks) || !picks.length || picks.length > awards.length) return null;
    for (const [i, pick] of picks.entries()) {
      if (pick === null) continue;
      if (!places.some(p => p.id === pick) || picks.indexOf(pick) !== i) return null;
      if (pick === place.id) return i === picks.length - 1 && entry.pin === undefined ? awards[i] : null;
    }
    if (picks.length !== awards.length) return null;
    const pin = entry.pin;
    if (pin === null) return 0;
    if (!Array.isArray(pin) || pin.length !== 2 || !pin.every(Number.isInteger) ||
        pin[0] < 0 || pin[0] > 1100 || pin[1] < 0 || pin[1] > 1000) return null;
    return distance(place, pin) <= 250 ? 20 : 0;
  }

  Object.assign(root.BeenHere, { itinerary, normal, identify, distance, awards, score, size });
})(globalThis);
