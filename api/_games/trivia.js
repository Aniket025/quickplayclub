// Questions and answers stay on the server. Each line: question, right answer, three wrong ones, a short fact.
const BANK = [
  ['Which country won the first men’s World Cup, in 1930?', 'Uruguay', 'Brazil', 'Italy', 'Argentina', 'Uruguay beat Argentina 4–2 in the final.'],
  ['Who has won the most men’s World Cups?', 'Brazil', 'Germany', 'Italy', 'Argentina', 'Brazil have won it five times.'],
  ['Who won the men’s World Cup in 2022?', 'Argentina', 'France', 'Croatia', 'Morocco', 'Argentina beat France on penalties after a 3–3 draw.'],
  ['Who won the men’s World Cup in 2018?', 'France', 'Croatia', 'Belgium', 'England', 'France beat Croatia 4–2 in Moscow.'],
  ['Who won the men’s World Cup in 2014?', 'Germany', 'Argentina', 'Brazil', 'Netherlands', 'Germany beat Argentina 1–0 after extra time.'],
  ['Who won the first World Cup held in Africa?', 'Spain', 'Netherlands', 'Germany', 'Uruguay', 'Spain beat the Netherlands 1–0 in South Africa in 2010.'],
  ['Who did Italy beat in the 2006 final?', 'France', 'Germany', 'Portugal', 'Brazil', 'Italy won on penalties.'],
  ['Where was the first World Cup in Asia played?', 'South Korea and Japan', 'China', 'Qatar', 'Saudi Arabia', 'The two co-hosted in 2002.'],
  ['Who beat Brazil in the 1998 final?', 'France', 'Italy', 'Netherlands', 'Argentina', 'France won 3–0 at home.'],
  ['Which men’s World Cup final was the first decided on penalties?', '1994', '1990', '2006', '1982', 'Brazil beat Italy in the United States.'],
  ['Who won the World Cup in 1966?', 'England', 'West Germany', 'Portugal', 'Brazil', 'England beat West Germany 4–2 after extra time.'],
  ['Who scored 13 goals at a single World Cup?', 'Just Fontaine', 'Pelé', 'Gerd Müller', 'Ronaldo', 'The French forward did it in 1958.'],
  ['Who scored the fastest goal in men’s World Cup history?', 'Hakan Şükür', 'Clint Dempsey', 'Bryan Robson', 'David Villa', 'It took about 11 seconds, in 2002.'],
  ['Who scored the first hat-trick in a men’s World Cup final?', 'Geoff Hurst', 'Pelé', 'Kylian Mbappé', 'Mario Kempes', 'Hurst did it for England in 1966.'],
  ['How many World Cups did Pelé win?', 'Three', 'Two', 'One', 'Four', '1958, 1962 and 1970.'],
  ['The “Hand of God” goal was scored against which team?', 'England', 'West Germany', 'Belgium', 'Italy', 'Diego Maradona, 1986.'],
  ['Where was the 1986 World Cup played?', 'Mexico', 'Spain', 'Colombia', 'Argentina', 'Argentina beat West Germany 3–2 in the final.'],
  ['Who stunned Brazil in the deciding match of 1950?', 'Uruguay', 'Sweden', 'Spain', 'Argentina', 'The match in Rio is still called the Maracanazo.'],
  ['Who won the first Women’s World Cup, in 1991?', 'United States', 'Norway', 'China', 'Germany', 'It was played in China.'],
  ['Who has won the most Women’s World Cups?', 'United States', 'Germany', 'Japan', 'Norway', 'The United States have won four.'],
  ['Who won the 2023 Women’s World Cup?', 'Spain', 'England', 'Sweden', 'Australia', 'Spain beat England 1–0 in Sydney.'],
  ['Who won the 1990 final?', 'West Germany', 'Argentina', 'Italy', 'England', 'West Germany beat Argentina 1–0.'],
  ['Who lost the 1970 final to Brazil?', 'Italy', 'Uruguay', 'West Germany', 'England', 'Brazil won 4–1.'],
  ['Who won the 1974 World Cup?', 'West Germany', 'Netherlands', 'Poland', 'Brazil', 'West Germany beat the Netherlands 2–1.'],
  ['Who won Argentina’s home World Cup in 1978?', 'Argentina', 'Netherlands', 'Brazil', 'Italy', 'Argentina beat the Netherlands 3–1 after extra time.'],
  ['Who won the 1982 World Cup?', 'Italy', 'West Germany', 'France', 'Brazil', 'Italy beat West Germany 3–1.'],
  ['Who did West Germany beat in the 1954 final?', 'Hungary', 'Austria', 'Uruguay', 'Yugoslavia', 'Known as the Miracle of Bern.'],
  ['Roger Milla scored at a World Cup aged 42. Who did he play for?', 'Cameroon', 'Nigeria', 'Senegal', 'Ghana', 'He did it in 1994.'],
  ['Who did Zinedine Zidane headbutt in the 2006 final?', 'Marco Materazzi', 'Gennaro Gattuso', 'Fabio Cannavaro', 'Andrea Pirlo', 'Zidane was sent off.'],
  ['Which was the first African team to reach a men’s semi-final?', 'Morocco', 'Cameroon', 'Senegal', 'Ghana', 'Morocco did it in 2022.'],
  ['Which was the first Asian team to reach a men’s semi-final?', 'South Korea', 'Japan', 'Saudi Arabia', 'Iran', 'South Korea did it at home in 2002.'],
  ['How far is the penalty spot from the goal line?', '11 metres (12 yards)', '9 metres (10 yards)', '16 metres (18 yards)', '7 metres (8 yards)', 'It sits 12 yards out.'],
  ['How wide is a full-size goal?', '7.32 metres (8 yards)', '6 metres', '9 metres', '5.5 metres', 'It is also 2.44 metres high.'],
  ['At which men’s World Cup were yellow and red cards first used?', '1970', '1962', '1978', '1958', 'They arrived in Mexico.'],
  ['At which men’s World Cup was VAR first used?', '2018', '2014', '2022', '2010', 'Video review arrived in Russia.'],
  ['Who won the 1938 World Cup?', 'Italy', 'Hungary', 'Brazil', 'France', 'Italy kept the title they won in 1934.'],
  ['Who hosted and won the 1934 World Cup?', 'Italy', 'France', 'Uruguay', 'Spain', 'Italy beat Czechoslovakia in the final.'],
  ['Which country has played at every men’s World Cup up to 2022?', 'Brazil', 'Germany', 'Italy', 'Argentina', 'Brazil have never missed one.'],
  ['Who lost three men’s World Cup finals without winning one, up to 2022?', 'Netherlands', 'Hungary', 'Sweden', 'Croatia', '1974, 1978 and 2010.'],
  ['Which country hosted the 1958 World Cup?', 'Sweden', 'Switzerland', 'Chile', 'Brazil', 'A 17-year-old Pelé won it there.'],
];
require('../../public/rounds.js');
const { key } = globalThis.Rounds;
const PER_DAY = 5;
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// Five a day, working through the whole list before any repeats.
function daily(day) {
  const n = Math.round(Date.parse(day) / 86400000);
  return Array.from({ length: PER_DAY }, (_, i) => {
    const [question, answer, a, b, c, fact] = BANK[(n * PER_DAY + i) % BANK.length];
    const options = [answer, a, b, c].sort((x, y) => hash(day + question + x) - hash(day + question + y));
    return { question, answer, options, fact };
  });
}
// One answer at a time, in order. A repeated request changes nothing.
function advance(questions, state, { index, pick }) {
  if (!Number.isInteger(index) || index < 0 || index >= questions.length || index > state.picks.length) return null;
  if (index < state.picks.length) return state;
  return questions[index].options.includes(pick) ? { picks: [...state.picks, pick] } : null;
}
// What the browser may see: answers only for questions already answered.
function view(day, state) {
  return {
    questions: daily(key(day, state.round)).map(({ question, options, answer, fact }, i) =>
      i < state.picks.length ? { question, options, picked: state.picks[i], answer, fact } : { question, options })
  };
}
function score(day, level, { picks, round }) {
  if (!Array.isArray(picks) || picks.length !== PER_DAY) return null;
  return daily(key(day, round)).filter((q, i) => q.answer === picks[i]).length * 100;
}

module.exports = { incomplete: 'Answer all five questions to get on the board.', BANK, daily, advance, view, score };
