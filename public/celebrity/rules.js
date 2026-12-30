// Practice uses the same rules locally. Only the server can advance a ranked set.
(function (root) {
  function normalize(name) {
    return name.normalize('NFD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^a-z0-9]/g, '');
  }

  // A single missing, extra, replaced or transposed character.
  function close(a, b) {
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b)) return false;
    let i = 0;
    while (a[i] === b[i]) i++;
    if (a.length !== b.length) {
      const [short, long] = a.length < b.length ? [a, b] : [b, a];
      return short.slice(i) === long.slice(i + 1);
    }
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }

  function matches({ answer, aliases = [] }, pick) {
    const parts = answer.replace(/ Jr\.$/, '').split(' ');
    const candidates = [answer, ...aliases];
    for (const name of [parts[0], parts.at(-1)]) {
      if (normalize(name).length >= 2 && !['The', 'Lil'].includes(name)) candidates.push(name);
    }
    const guess = normalize(pick);
    return candidates.some(name => close(normalize(name), guess));
  }

  const done = face => face?.correct === true || face?.misses === 2;
  const points = face => face.correct ? 100 - face.misses * 25 - face.hints * 10 : 0;

  function advance(people, faces, { index, stage, action, pick }) {
    if (!Number.isInteger(index) || index < 0 || index >= people.length || (index && !done(faces[index - 1]))) return null;
    const face = faces[index] || { misses: 0, hints: 0, correct: false };
    const current = face.misses + face.hints;
    if (done(face) || stage < current) return faces;
    if (stage !== current) return null;
    const next = { ...face };
    if (action === 'hint' && face.hints < 2) next.hints++;
    else if (action === 'answer' && typeof pick === 'string' && pick.length <= 80 && normalize(pick)) {
      next.correct = matches(people[index], pick);
      if (!next.correct) next.misses++;
    } else return null;
    return [...faces.slice(0, index), next];
  }

  function view(people, faces) {
    const results = faces.filter(done).map((face, i) => ({
      answer: people[i].answer, points: points(face), correct: face.correct
    }));
    const index = results.length;
    const person = people[index];
    const face = faces[index];
    const misses = face?.misses || 0;
    const hints = face?.hints || 0;
    const current = person && { portrait: person.portrait, face: person.face, pattern: person.pattern,
      stage: misses + hints, misses, hints };
    return { results, current };
  }

  function streaks(results) {
    let current = 0, best = 0;
    for (const row of results) {
      current = row.correct ? current + 1 : 0;
      best = Math.max(best, current);
    }
    return { current, best };
  }

  const rules = { matches, advance, done, points, view, streaks };
  if (typeof module === 'object') module.exports = rules;
  else root.FaceQuiz = rules;
})(globalThis);
