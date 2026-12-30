const BANK = require('./celebrity-portraits.json');
const EPOCH = Date.UTC(2026, 11, 30);
const DAY = 86400000;
const VALUES = [100, 75, 50];
const REVEAL_PENALTY = 15;
const modulo = (n, length) => (n % length + length) % length;

function daily(day) {
  const n = Math.floor((Date.parse(day) - EPOCH) / DAY);
  return Object.entries(BANK).map(([category, people], i) => {
    // Each category completes its own rotation before a portrait repeats.
    const person = people[modulo(n + i, people.length)];
    return { ...person, category };
  });
}

function normalize(name) {
  return name.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function finished(round) {
  return round?.correct || round?.attempts === VALUES.length;
}

function advance(questions, state, { action, index, stage, pick }) {
  const { rounds } = state;
  if (!Number.isInteger(index) || index < 0 || index >= questions.length ||
      (index > 0 && !finished(rounds[index - 1]))) return null;
  const round = rounds[index] || { attempts: 0 };
  if (finished(round) || stage < round.attempts) return state;
  if (stage !== round.attempts || !['answer', 'skip'].includes(action)) return null;
  if (action === 'answer' && (typeof pick !== 'string' || pick.length > 80 || !/[a-z]/.test(normalize(pick)))) return null;
  const { answer, aliases = [] } = questions[index];
  const correct = action === 'answer' && [answer, ...aliases].some(name => normalize(name) === normalize(pick));
  const reveals = (round.reveals ?? 0) + Number(action === 'skip' && stage < VALUES.length - 1);
  return { rounds: [...rounds.slice(0, index), { attempts: stage + 1, correct, reveals }] };
}

function points(round) {
  if (!round.correct) return 0;
  return VALUES[round.attempts - 1] - (round.reveals ?? 0) * REVEAL_PENALTY;
}

function view(questions, { rounds }) {
  const complete = rounds.length === questions.length && rounds.every(finished);
  return { rounds: questions.map(({ category, portrait, face, answer }, index) => {
    if (index > 0 && !finished(rounds[index - 1])) return null;
    const round = rounds[index];
    const stage = finished(round) ? round.attempts - 1 : round?.attempts || 0;
    const visible = { category, portrait, face, stage };
    if (finished(round)) Object.assign(visible, { answer, correct: round.correct });
    if (complete) visible.points = points(round);
    return visible;
  }) };
}

function score(day, level, state) {
  const rounds = state?.rounds;
  if (level !== 'daily' || !Array.isArray(rounds) || rounds.length !== daily(day).length ||
      !rounds.every(r => typeof r?.correct === 'boolean' && Number.isInteger(r.attempts) &&
        r.attempts >= 1 && r.attempts <= VALUES.length && finished(r) &&
        Number.isInteger(r.reveals ?? 0) && (r.reveals ?? 0) >= 0 && (r.reveals ?? 0) < r.attempts)) return null;
  return rounds.reduce((total, round) => total + points(round), 0);
}

module.exports = { incomplete: 'Guess all three celebrities to get on the board.', daily, advance, view, score };
