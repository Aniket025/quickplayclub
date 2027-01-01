// Crickillion: seven prompts, and the rarer your right answer the more it scores. Page and server both read this.
(function (root) {
  const PER = 7, SECONDS = 25;
  const plain = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
  // Which seven prompts a round asks, the same for everyone.
  function set(key) {
    const random = root.Juice.random('crickillion:' + key);
    return root.QUESTIONS.map(q => [random(), q]).sort((a, b) => a[0] - b[0]).slice(0, PER).map(([, q]) => q);
  }
  // Points by how obvious the answer is: the last group is worth 100.
  function judge(q, typed) {
    const said = plain(typed);
    for (const [g, group] of q.groups.entries()) {
      const hit = group.find(a => a.split('|').some(n => plain(n) === said));
      if (hit) return { name: hit.split('|')[0], points: Math.round(100 * (g + 1) / q.groups.length) };
    }
    return { name: '', points: 0 };
  }
  root.Crickillion = { PER, SECONDS, set, judge };
})(typeof window === 'undefined' ? globalThis : window);
