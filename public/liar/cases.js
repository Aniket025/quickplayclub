// Makes the cases for One Liar: one thief, exactly one false statement, one possible answer.
// The server makes the daily cases with a seed it keeps to itself; the page makes only practice cases.
(function (root) {
  const NAMES = ['Asha', 'Ben', 'Chen', 'Dara', 'Eli', 'Femi', 'Gita', 'Hugo'];
  const TRAITS = { hat: 'a hat', glasses: 'glasses', scarf: 'a scarf' };
  const SIZES = [4, 5, 6];
  function random(seed) { // same seed, same case
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  // Is statement i true if `thief` did it?
  function holds(c, i, thief) {
    const s = c.says[i];
    if (s.is === 'was') return thief === s.a;
    if (s.is === 'not') return thief !== s.a;
    if (s.is === 'or') return thief === s.a || thief === s.b;
    if (s.is === 'wears') return c.people[thief][s.trait];
    if (s.is === 'bare') return !c.people[thief][s.trait];
    return !holds(c, s.a, thief); // liar
  }
  const lies = (c, thief) => c.says.map((_, i) => i).filter(i => !holds(c, i, thief));
  const words = (c, i) => { const s = c.says[i], n = j => j === i ? 'me' : c.people[j].name; return {
    was: () => `It was ${n(s.a)}.`, not: () => `It was not ${n(s.a)}.`, or: () => `It was ${n(s.a)} or ${n(s.b)}.`,
    wears: () => `The thief wears ${TRAITS[s.trait]}.`, bare: () => `The thief has no ${s.trait}.`, liar: () => `${n(s.a)} is lying.` }[s.is](); };
  function make(seed, level) {
    const r = random(seed + ':' + level), n = SIZES[level], int = k => Math.floor(r() * k);
    for (;;) {
      const names = NAMES.slice(); for (let i = names.length - 1; i > 0; i--) { const j = int(i + 1); [names[i], names[j]] = [names[j], names[i]]; }
      const people = names.slice(0, n).map(name => ({ name, hat: r() < .5, glasses: r() < .5, scarf: r() < .5 }));
      const kinds = level ? ['not', 'or', 'wears', 'bare', 'liar', 'wears', 'or'] : ['was', 'not', 'or', 'wears', 'bare', 'liar'];
      const other = i => (i + 1 + int(n - 1)) % n;
      const says = people.map((_, i) => { const is = kinds[int(kinds.length)], a = is === 'not' && r() < .5 ? i : other(i); let b = other(i); while (b === a) b = other(i); return { is, a, b, trait: Object.keys(TRAITS)[int(3)] }; });
      const c = { people, says };
      if (says.some(s => s.is === 'liar' && says[s.a].is === 'liar')) continue;
      if (new Set(says.map((_, i) => words(c, i))).size < n) continue;
      if (new Set(says.map(s => s.is)).size < 3 || says.filter(s => s.is === 'liar').length > 1) continue;
      // A trait clue must split the group.
      if (says.some(s => s.trait && ['wears', 'bare'].includes(s.is) && [0, n].includes(people.filter(p => p[s.trait]).length))) continue;
      const count = people.map((_, t) => lies(c, t).length), fits = count.flatMap((k, t) => k === 1 ? [t] : []);
      if (fits.length !== 1) continue;
      // Harder cases need more near misses: suspects ruled out by only one extra lie.
      if (count.filter(k => k === 2).length < [1, 2, 4][level]) continue;
      // Without this, accusing whoever is named most often would solve half the easy cases.
      const named = people.map((_, i) => says.filter(s => s.is === 'was' && s.a === i || s.is === 'or' && (s.a === i || s.b === i)).length);
      if (named[fits[0]] === Math.max(...named) && r() > [.08, .1, .35][level]) continue;
      c.thief = fits[0]; c.liar = lies(c, c.thief)[0];
      return c;
    }
  }
  root.Cases = { make, lies, holds, words, TRAITS, SIZES };
})(typeof window === 'undefined' ? globalThis : window);
