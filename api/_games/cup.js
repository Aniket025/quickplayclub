// Country Cup. Questions, answers and pictures stay on the server, and the server times each answer.
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const LIMIT = 10000, GRACE = 2500, ROUNDS = 5;

// ---------- Flags, drawn 90 by 60 ----------
const bg = c => `<rect width="90" height="60" fill="${c}"/>`;
const across = (...c) => c.map((f, i) => `<rect y="${i * 60 / c.length}" width="90" height="${60 / c.length + .2}" fill="${f}"/>`).join('');
const down = (...c) => c.map((f, i) => `<rect x="${i * 90 / c.length}" width="${90 / c.length + .2}" height="60" fill="${f}"/>`).join('');
const nordic = (field, cross, inner) => bg(field) + `<path d="M28 0V60M0 30H90" stroke="${cross}" stroke-width="12"/>` + (inner ? `<path d="M28 0V60M0 30H90" stroke="${inner}" stroke-width="6"/>` : '');
const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const star = (x, y, r, f) => `<path fill="${f}" d="M${[...Array(10)].map((_, i) => { const q = i % 2 ? r * .4 : r, a = i * Math.PI / 5; return `${(x + q * Math.sin(a)).toFixed(1)} ${(y - q * Math.cos(a)).toFixed(1)}`; }).join('L')}Z"/>`;
// [country, picture, countries too alike to offer as wrong answers]
const FLAGS = [
  ['Japan', bg('#fff') + dot(45, 30, 18, '#bc002d'), ['Bangladesh']],
  ['France', down('#002654', '#fff', '#ce1126')],
  ['Bangladesh', bg('#006a4e') + dot(41, 30, 18, '#f42a41'), ['Japan']],
  ['Sweden', nordic('#006aa7', '#fecc00')],
  ['Germany', across('#000', '#dd0000', '#ffce00'), ['Belgium']],
  ['Nigeria', down('#008751', '#fff', '#008751')],
  ['Argentina', across('#74acdf', '#fff', '#74acdf') + dot(45, 30, 7, '#f6b40e')],
  ['Switzerland', bg('#d52b1e') + '<path d="M38 13h14v10h10v14H52v10H38V37H28V23h10Z" fill="#fff"/>'],
  ['Italy', down('#009246', '#fff', '#ce2b37'), ['Mexico', 'Ireland']],
  ['Thailand', bg('#a51931') + '<rect y="10" width="90" height="40" fill="#f4f5f8"/><rect y="20" width="90" height="20" fill="#2d2a4a"/>'],
  ['Norway', nordic('#ba0c2f', '#fff', '#00205b'), ['Iceland']],
  ['Ukraine', across('#0057b7', '#ffd700')],
  ['Vietnam', bg('#da251d') + star(45, 31, 17, '#ff0')],
  ['Ireland', down('#169b62', '#fff', '#ff883e'), ['Italy', 'Ivory Coast']],
  ['Greece', bg('#0d5eaf') + [1, 3, 5, 7].map(i => `<rect y="${i * 60 / 9}" width="90" height="${60 / 9}" fill="#fff"/>`).join('') + `<rect width="33.3" height="33.3" fill="#0d5eaf"/><path d="M16.7 0V33.3M0 16.7H33.3" stroke="#fff" stroke-width="6.7"/>`],
  ['Colombia', bg('#fcd116') + '<rect y="30" width="90" height="15" fill="#003893"/><rect y="45" width="90" height="15" fill="#ce1126"/>', ['Ecuador', 'Venezuela']],
  ['Finland', nordic('#fff', '#002f6c')],
  ['Austria', across('#ed2939', '#fff', '#ed2939'), ['Peru', 'Latvia']],
  ['Belgium', down('#000', '#fae042', '#ed2939'), ['Germany']],
  ['Denmark', nordic('#c8102e', '#fff')],
  ['Estonia', across('#0072ce', '#000', '#fff')],
  ['Gabon', across('#009e60', '#fcd116', '#3a75c4')],
  ['Peru', down('#d91023', '#fff', '#d91023'), ['Austria', 'Canada']],
  ['Iceland', nordic('#02529c', '#fff', '#dc1e35'), ['Norway']],
  ['Lithuania', across('#fdb913', '#006a44', '#c1272d')],
  ['Netherlands', across('#ae1c28', '#fff', '#21468b'), ['Luxembourg', 'Russia', 'France']],
  ['Sierra Leone', across('#1eb53a', '#fff', '#0072c6')],
  ['Hungary', across('#ce2939', '#fff', '#477050'), ['Italy', 'Bulgaria', 'Iran']],
  ['Chile', across('#fff', '#d52b1e') + '<rect width="30" height="30" fill="#0039a6"/>' + star(15, 15, 9, '#fff')],
  ['Mauritius', across('#ea2839', '#1a206d', '#ffd500', '#00a551')],
  ['Armenia', across('#d90012', '#0033a0', '#f2a800')],
  ['Botswana', bg('#75aadb') + '<rect y="22" width="90" height="16" fill="#fff"/><rect y="24.5" width="90" height="11" fill="#000"/>']
];

// ---------- Capitals: [country, capital, three big or well-known cities that are not it] ----------
const CAPITALS = [
  ['Australia', 'Canberra', 'Sydney', 'Melbourne', 'Perth'], ['Canada', 'Ottawa', 'Toronto', 'Vancouver', 'Montreal'],
  ['Turkey', 'Ankara', 'Istanbul', 'Izmir', 'Antalya'], ['Brazil', 'Brasília', 'Rio de Janeiro', 'São Paulo', 'Salvador'],
  ['Morocco', 'Rabat', 'Casablanca', 'Marrakesh', 'Fez'], ['New Zealand', 'Wellington', 'Auckland', 'Christchurch', 'Queenstown'],
  ['Nigeria', 'Abuja', 'Lagos', 'Kano', 'Ibadan'], ['Pakistan', 'Islamabad', 'Karachi', 'Lahore', 'Peshawar'],
  ['Vietnam', 'Hanoi', 'Ho Chi Minh City', 'Da Nang', 'Hue'], ['the United States', 'Washington, D.C.', 'New York', 'Los Angeles', 'Chicago'],
  ['Myanmar', 'Naypyidaw', 'Yangon', 'Mandalay', 'Bago'], ['Kazakhstan', 'Astana', 'Almaty', 'Shymkent', 'Karaganda'],
  ['Spain', 'Madrid', 'Barcelona', 'Seville', 'Valencia'], ['Kenya', 'Nairobi', 'Mombasa', 'Kisumu', 'Nakuru'],
  ['Argentina', 'Buenos Aires', 'Córdoba', 'Rosario', 'Mendoza'], ['Peru', 'Lima', 'Cusco', 'Arequipa', 'Trujillo'],
  ['Japan', 'Tokyo', 'Osaka', 'Kyoto', 'Nagoya'], ['Thailand', 'Bangkok', 'Chiang Mai', 'Phuket', 'Pattaya'],
  ['Iran', 'Tehran', 'Mashhad', 'Isfahan', 'Shiraz'], ['Saudi Arabia', 'Riyadh', 'Jeddah', 'Mecca', 'Dammam'],
  ['Poland', 'Warsaw', 'Kraków', 'Gdańsk', 'Wrocław'], ['Norway', 'Oslo', 'Bergen', 'Trondheim', 'Stavanger'],
  ['Portugal', 'Lisbon', 'Porto', 'Braga', 'Faro'], ['Ireland', 'Dublin', 'Cork', 'Galway', 'Limerick'],
  ['Iceland', 'Reykjavik', 'Akureyri', 'Keflavik', 'Selfoss'], ['Colombia', 'Bogotá', 'Medellín', 'Cali', 'Cartagena'],
  ['Cuba', 'Havana', 'Santiago de Cuba', 'Varadero', 'Trinidad'], ['Ghana', 'Accra', 'Kumasi', 'Tamale', 'Takoradi'],
  ['Nepal', 'Kathmandu', 'Pokhara', 'Lalitpur', 'Biratnagar'], ['Mongolia', 'Ulaanbaatar', 'Darkhan', 'Erdenet', 'Choibalsan'],
  ['Uzbekistan', 'Tashkent', 'Samarkand', 'Bukhara', 'Khiva'], ['South Korea', 'Seoul', 'Busan', 'Incheon', 'Daegu']
];

// ---------- Landmarks, drawn 90 by 60 ----------
const sky = bg('#9fd8ff') + '<rect y="50" width="90" height="10" fill="#7cb66b"/>';
const sea = bg('#9fd8ff') + '<rect y="46" width="90" height="14" fill="#2f7fc4"/>';
const sand = bg('#ffd9a0') + '<rect y="48" width="90" height="12" fill="#d9a65c"/>';
const LANDMARKS = [
  ['France', sky + '<path d="M45 4 52 36 62 52h-8c-2-8-16-8-18 0h-8l10-16Z" fill="#5a4636"/><path d="M39 26h12M34 38h22" stroke="#5a4636" stroke-width="3"/>'],
  ['Egypt', sand + '<path d="M10 50 36 14l26 36Z" fill="#c8913f"/><path d="M36 14 62 50H44Z" fill="#a8742c"/><path d="M52 50 68 28l16 22Z" fill="#c8913f"/>'],
  ['India', sky + '<g fill="#fdfaf2" stroke="#b9ae97" stroke-width=".6"><rect x="28" y="30" width="34" height="20"/><path d="M36 30c-4-12 5-12 9-20 4 8 13 8 9 20Z"/><rect x="15" y="18" width="4" height="32"/><rect x="71" y="18" width="4" height="32"/></g><path d="M41 50V40a4 4 0 0 1 8 0v10Z" fill="#8c8270"/>'],
  ['United Kingdom', sky + '<g fill="#c9a86a"><rect x="38" y="16" width="14" height="36"/><path d="M36 16h18L45 3Z" fill="#5d6b4f"/><rect x="10" y="38" width="28" height="14"/><rect x="52" y="38" width="28" height="14"/></g><circle cx="45" cy="23" r="5" fill="#fff" stroke="#333"/><path d="M45 20v3h3" stroke="#333" fill="none"/>'],
  ['United States', sea + '<g fill="#5fa893"><path d="M36 48 40 24h9l5 24Z"/><circle cx="44.5" cy="20" r="4"/><path d="M38 16l4 2-1-6 4 5 3-6 0 7 5-3-3 5Z"/><path d="M50 26 58 9h3l-7 20Z"/></g><path d="M57 9c0-4 3-6 3-6s4 3 2 6Z" fill="#ffc43d"/><rect x="32" y="46" width="26" height="6" fill="#8d8a80"/>'],
  ['Italy', sky + '<g transform="rotate(9 45 50)"><rect x="35" y="10" width="20" height="40" rx="2" fill="#f4efe0"/><path d="M35 17h20M35 24h20M35 31h20M35 38h20M35 44h20" stroke="#b7ad92"/><rect x="39" y="5" width="12" height="6" fill="#f4efe0"/></g>'],
  ['Australia', sea + '<g fill="#fdfdf8" stroke="#aab" stroke-width=".6"><path d="M18 46c2-18 10-26 20-28-2 12 0 20 4 28Z"/><path d="M34 46c2-22 12-32 24-34-4 14-2 24 4 34Z"/><path d="M54 46c2-14 8-22 18-23-3 9-2 16 3 23Z"/></g><rect x="12" y="45" width="68" height="4" fill="#b98f6a"/>'],
  ['Brazil', sky + '<path d="M14 60 40 34h10l28 26Z" fill="#3f7d46"/><g fill="#eee9dc"><rect x="42" y="14" width="6" height="22"/><rect x="28" y="17" width="34" height="5" rx="2"/><circle cx="45" cy="10" r="4"/></g>'],
  ['Japan', sky + '<path d="M6 52 36 14q9-5 18 0l30 38Z" fill="#5b6fa8"/><path d="M36 14q9-5 18 0l8 10-7-2-5 5-5-5-6 5-4-5-7 2Z" fill="#fff"/><circle cx="74" cy="13" r="7" fill="#ff6b6b"/>'],
  ['United Arab Emirates', sand + '<path d="M45 2 47 14l3 2v10l4 2v12l5 2v8H31v-8l5-2V28l4-2V16l3-2Z" fill="#8fa6bd"/><path d="M45 2v46" stroke="#5f7690"/>'],
  ['Mexico', sky + '<g fill="#c6b48a" stroke="#8e7c55" stroke-width=".8"><path d="M12 50h66l-6-8H18Z"/><path d="M18 42h54l-6-8H24Z"/><path d="M24 34h42l-6-8H30Z"/><path d="M30 26h30l-5-7H35Z"/><rect x="38" y="11" width="14" height="8"/></g><path d="M40 50 43 19h4l3 31Z" fill="#a8956a"/>'],
  ['China', sky + '<path d="M0 52Q22 22 42 34T90 16v44H0Z" fill="#4f8a55"/><path d="M0 46Q22 16 42 28T90 10" fill="none" stroke="#c9bda0" stroke-width="7"/><path d="M0 42.5Q22 12.5 42 24.5T90 6.5" fill="none" stroke="#a5987a" stroke-width="2" stroke-dasharray="3 3"/><g fill="#b7a988"><rect x="17" y="20" width="12" height="13"/><rect x="66" y="8" width="12" height="13"/></g>'],
  ['Chile', sea + '<path d="M0 46h90v4H0Z" fill="#6f9a52"/><g fill="#77716a"><path d="M18 47V24q0-9 8-9t8 9v23Z"/><path d="M42 47V28q0-8 7-8t7 8v19Z"/><path d="M64 47V32q0-7 6-7t6 7v15Z"/></g><g stroke="#4c4740" stroke-width="2"><path d="M22 26h8M45 30h8M66 34h7M26 27v9M49 31v7M70 35v5"/></g>']
];

// ---------- Dishes: [dish, country] ----------
const FOODS = [['Sushi', 'Japan'], ['Tacos al pastor', 'Mexico'], ['Paella', 'Spain'], ['Poutine', 'Canada'], ['Kimchi', 'South Korea'], ['Pho', 'Vietnam'], ['Pad thai', 'Thailand'], ['Feijoada', 'Brazil'], ['Ceviche', 'Peru'], ['Moussaka', 'Greece'], ['Pierogi', 'Poland'], ['Goulash', 'Hungary'], ['Fish and chips', 'United Kingdom'], ['Croissant', 'France'], ['Injera', 'Ethiopia'], ['Tagine', 'Morocco'], ['Nasi goreng', 'Indonesia'], ['Nasi lemak', 'Malaysia'], ['Asado', 'Argentina'], ['Peking duck', 'China'], ['Borscht', 'Ukraine'], ['Fondue', 'Switzerland'], ['Wiener schnitzel', 'Austria'], ['Smørrebrød', 'Denmark'], ['Adobo', 'Philippines'], ['Bobotie', 'South Africa'], ['Koshari', 'Egypt'], ['Pastel de nata', 'Portugal'], ['Margherita pizza', 'Italy'], ['Butter chicken', 'India']];
// Countries a dish is also widely claimed by are never offered as wrong answers.
const SHARED = { Kimchi: ['North Korea'], 'Butter chicken': ['Pakistan'], Borscht: ['Russia', 'Poland'], Asado: ['Uruguay'], 'Nasi goreng': ['Malaysia'], 'Nasi lemak': ['Indonesia', 'Singapore'] };

// ---------- People, in millions (Wikipedia, December 2026). Only sets far apart are asked. ----------
const PEOPLE = { India: 1429, China: 1405, 'United States': 342, Indonesia: 290, Pakistan: 242, Nigeria: 224, Brazil: 214, Bangladesh: 170, Russia: 146, Mexico: 131, Japan: 122, Egypt: 109, Vietnam: 102, Germany: 83, 'United Kingdom': 70, France: 69, 'South Africa': 64, Italy: 59, Kenya: 54, Spain: 50, Argentina: 47, Canada: 42, Poland: 37, Peru: 34, Australia: 28, Chile: 20, Netherlands: 18, Portugal: 11, Sweden: 10.6, Switzerland: 9, Norway: 5.6, Ireland: 5.5, Uruguay: 3.5, Iceland: .4 };

const mix = (list, salt) => [...list].sort((a, b) => hash(salt + a) - hash(salt + b));
const picture = inner => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60" width="270" height="180">${inner}</svg>`);
const wrong = (answer, pool, not, salt) => mix([...new Set(pool)].filter(c => c !== answer && !not.includes(c)), salt).slice(0, 3);

function population(salt) {
  const names = mix(Object.keys(PEOPLE), salt), set = [];
  for (const name of names) if (set.every(other => Math.max(PEOPLE[name], PEOPLE[other]) / Math.min(PEOPLE[name], PEOPLE[other]) >= 1.8)) { set.push(name); if (set.length === 3) break; }
  return set;
}

require('../../public/rounds.js');
const { key } = globalThis.Rounds;
// Five rounds a day, one of each kind.
function daily(day) {
  const n = Math.round(Date.parse(day) / 86400000), salt = `${day}:`;
  const [flagLand, flag, alike = []] = FLAGS[n % FLAGS.length];
  const [country, capital, ...cities] = CAPITALS[n % CAPITALS.length];
  const [land, art] = LANDMARKS[n % LANDMARKS.length];
  const [dish, home] = FOODS[n % FOODS.length];
  const trio = population(salt);
  const ordered = [...trio].sort((a, b) => PEOPLE[b] - PEOPLE[a]);
  return [
    { kind: 'choice', title: 'Whose flag is this?', image: picture(flag), answer: flagLand, options: mix([flagLand, ...wrong(flagLand, FLAGS.map(f => f[0]), alike, salt + 'f')], salt) },
    { kind: 'choice', title: `What is the capital of ${country}?`, answer: capital, options: mix([capital, ...cities], salt) },
    { kind: 'choice', title: 'Which country is this landmark in?', image: picture(art), answer: land, options: mix([land, ...wrong(land, LANDMARKS.map(l => l[0]), [], salt + 'l')], salt) },
    { kind: 'choice', title: `Where does ${dish} come from?`, answer: home, options: mix([home, ...wrong(home, FOODS.map(f => f[1]), SHARED[dish] || [], salt + 'd')], salt) },
    { kind: 'order', title: 'Tap them from most people to fewest', answer: ordered.join('|'), options: mix(trio, salt + 'p'), fact: ordered.map(c => `${c} ${PEOPLE[c]}M`).join(' · ') }
  ];
}

const valid = (q, pick) => pick === null || (typeof pick === 'string' && (q.kind === 'choice' ? q.options.includes(pick)
  : pick.split('|').length === 3 && new Set(pick.split('|')).size === 3 && pick.split('|').every(c => q.options.includes(c))));

// state: { country, picks: [{ pick, ms }], shown: { index, at } }. `now` comes from the server's clock.
function step(questions, state, { action, index, pick }, now) {
  if (!Number.isInteger(index) || index < 0 || index >= ROUNDS || index > state.picks.length) return null;
  if (index < state.picks.length) return state; // a repeated request changes nothing
  if (action === 'show') return state.shown?.index === index ? state : { ...state, shown: { index, at: now } };
  if (action !== 'answer' || state.shown?.index !== index || !valid(questions[index], pick)) return null;
  const ms = now - state.shown.at, late = ms > LIMIT + GRACE;
  return { ...state, picks: [...state.picks, { pick: late ? null : pick, ms: Math.min(ms, LIMIT) }] };
}
const points = (q, a) => a.pick === q.answer ? 100 + Math.round(50 * Math.max(0, LIMIT - a.ms) / LIMIT) : 0;

// What the browser may see: answers only for rounds already played, and no question before its clock starts.
function view(day, state) {
  return {
    total: ROUNDS,
    rounds: daily(key(day, state.round)).map((q, i) => {
      const seen = { kind: q.kind, title: q.title, image: q.image, options: q.options };
      const a = state.picks[i];
      if (a) return { ...seen, picked: a.pick, answer: q.answer, fact: q.fact, points: points(q, a) };
      return state.shown?.index === i ? { ...seen, left: Math.max(0, LIMIT - (Date.now() - state.shown.at)) } : null;
    })
  };
}
function score(day, level, { picks, round }) {
  if (!Array.isArray(picks) || picks.length !== ROUNDS) return null;
  const questions = daily(key(day, round));
  return picks.reduce((sum, a, i) => sum + points(questions[i], a), 0);
}

module.exports = { incomplete: 'Play all five rounds to get on the board.', daily, step, view, score, FLAGS, CAPITALS, LANDMARKS, FOODS, PEOPLE, LIMIT };
