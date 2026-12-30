require('../../public/recall/game.js');
const { palette, hintCost, credit } = globalThis.Recall;

const circle = (x, y, r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;

const square = 'M30 10H170V150H30Z';
const disk = circle(100,80,72);
const oval = 'M10 80A90 49 0 1 0 190 80A90 49 0 1 0 10 80Z';
const word = (text, width, size, x = 100, y = 80) => ({ text, width, size, x, y });

function mark(name, answers, paths) {
  return { name, answers: answers.split(' '), paths };
}

const warmup = [
  mark('YouTube', 'Red White', [
    'M15 48Q18 30 35 29Q100 23 165 29Q182 30 185 48Q192 80 185 112Q182 130 165 131Q100 137 35 131Q18 130 15 112Q8 80 15 48Z',
    'M83 54L129 80L83 106Z'
  ]),
  mark('Target', 'Red White Red', [
    circle(100,80,72), circle(100,80,48), circle(100,80,24)
  ]),
  mark('Spotify', 'Green Black', [
    circle(100,80,72),
    'M53 49Q104 33 151 60Q156 73 144 73Q104 51 56 63Q43 60 53 49Z M59 73Q103 60 143 83Q146 94 137 94Q101 74 62 85Q51 83 59 73Z M64 97Q101 86 134 105Q137 114 129 114Q100 98 67 107Q58 105 64 97Z'
  ]),
  mark('McDonald’s', 'Red Yellow', [
    'M30 10H170V150H30Z',
    'M40 128C40 1 87 1 100 83C113 1 160 1 160 128H143C143 13 109 19 107 123H93C91 19 57 13 57 128Z'
  ]),
  mark('BMW', 'Black Blue White Blue White', [
    circle(100,80,74), 'M100 80H52A48 48 0 0 1 100 32Z', 'M100 80V32A48 48 0 0 1 148 80Z',
    'M100 80H148A48 48 0 0 1 100 128Z', 'M100 80V128A48 48 0 0 1 52 80Z'
  ]),
  mark('Facebook', 'Blue White', [
    disk, 'M88 151V98H69V75H88V58Q88 22 130 31V51Q111 48 111 60V75H130L126 98H111V151Z'
  ]),
  mark('Netflix', 'Black Red', [square, 'M68 132V28H88L112 86V28H132V132L111 129L88 72V129Z']),
  mark('Pinterest', 'Red White', [disk, word('P', 79, 113)]),
  mark('LinkedIn', 'Blue White', [square, word('in', 114, 110, 100, 85)]),
  mark('Telegram', 'Blue White', [disk, 'M45 77L153 35L132 128L93 99L78 114L75 91L130 52L70 86Z']),
  mark('Coca-Cola', 'Red White', [disk, word('Coca-Cola', 131, 33)]),
  mark('Twitch', 'Purple White Purple', [
    square, 'M52 28H151V98L125 122H103L83 139V122H52Z', 'M89 49H101V83H89Z M119 49H131V83H119Z'
  ]),
  mark('WhatsApp', 'Green White', [
    'M48 125A69 69 0 1 1 77 143L33 154Z',
    'M76 41L90 66L80 77Q89 95 108 101L119 89L144 102Q140 126 119 122Q65 110 57 60Q57 42 76 41Z'
  ]),
  mark('Adobe', 'Red White', [square, 'M43 131L88 30H112L157 131H130L100 59L70 131Z']),
  mark('UNIQLO', 'Red White White', [square, word('UNI', 110, 58, 100, 50), word('QLO', 110, 58, 100, 110)]),
  mark('Vimeo', 'Aqua White', [disk, word('v', 89, 126, 100, 70)]),
  mark('SoundCloud', 'Orange White', [
    square, 'M90 107V57Q130 30 142 72A18 18 0 0 1 142 107Z M76 62H84V107H76Z M62 72H70V107H62Z M48 81H56V103H48Z'
  ]),
  mark('Dropbox', 'Blue White', [
    square, 'M38 52L69 32L100 52L69 72Z M100 52L131 32L162 52L131 72Z M38 92L69 72L100 92L69 112Z M100 92L131 72L162 92L131 112Z M69 120L100 100L131 120L100 140Z'
  ]),
  mark('The North Face', 'Red White', [
    square, 'M57 34H83A68 68 0 0 1 151 102V126H132V102A49 49 0 0 0 83 53H57Z M57 60H83A42 42 0 0 1 125 102V126H106V102A23 23 0 0 0 83 79H57Z M57 86H83A16 16 0 0 1 99 102V126H80V105H57Z'
  ]),
  mark('X', 'Black White', [square, 'M46 27H78L106 65L139 27H153L113 74L155 133H123L92 90L55 133H41L85 81Z M65 37L129 123H136L72 37Z']),
  mark('Medium · classic', 'Black White', [
    square, circle(75,80,33) + 'M113 80A13 31 0 1 0 139 80A13 31 0 1 0 113 80Z M146 80A5 29 0 1 0 156 80A5 29 0 1 0 146 80Z'
  ])
];
const middle = [
  mark('Mastercard', 'Red Yellow Orange', [
    circle(66,80,60), circle(134,80,60), 'M100 30.56A60 60 0 0 1 100 129.44A60 60 0 0 1 100 30.56Z'
  ]),
  mark('Domino’s', 'Red Blue White', [
    'M76 53L125 4L174 53L125 102Z', 'M26 106L75 57L124 106L75 155Z',
    circle(125,53,12) + circle(53,106,10) + circle(97,106,10)
  ]),
  mark('Pepsi · classic', 'Red White Blue', [
    'M33 54A72 72 0 0 1 167 54C122 106 78 2 33 54Z',
    'M33 54C78 2 122 106 167 54A72 72 0 0 1 167 106C122 158 78 54 33 106A72 72 0 0 1 33 54Z',
    'M33 106C78 54 122 158 167 106A72 72 0 0 1 33 106Z'
  ]),
  mark('London Underground', 'Red Blue', [
    circle(100,80,70) + circle(100,80,45), 'M8 62H192V98H8Z'
  ]),
  mark('Olympic rings', 'Blue Black Red Yellow Green', [
    ...[[42,65],[100,65],[158,65],[71,95],[129,95]].map(([x,y]) => circle(x,y,27) + circle(x,y,18))
  ]),
  mark('France · roundel', 'Red White Blue', [
    circle(100,80,72), circle(100,80,48), circle(100,80,24)
  ]),
  mark('IKEA', 'Blue Yellow Blue', ['M5 20H195V140H5Z', oval, word('IKEA', 146, 51)]),
  mark('FedEx · Express', 'Purple Orange', [word('Fed', 106, 68, 58), word('Ex', 81, 68, 152)]),
  mark('Subway', 'Yellow Green', [word('SUB', 89, 45, 51), word('WAY', 95, 45, 146)]),
  mark('Dunkin’ · classic', 'Orange Pink', [word('DUNKIN’', 175, 43, 100, 58), word('DONUTS', 173, 43, 100, 103)]),
  mark('National Geographic', 'Yellow Black', [
    'M8 28H76V132H8Z M19 39H65V121H19Z', word('NAT GEO', 107, 28, 138)
  ]),
  mark('DHL', 'Yellow Red', ['M4 29H196V131H4Z', word('DHL', 163, 66)]),
  mark('Walmart', 'Blue Yellow', [
    square, 'M92 21H108L105 59H95Z M92 139H108L105 101H95Z M44 57L52 43L84 65L79 74Z M156 103L148 117L116 95L121 86Z M44 103L52 117L84 95L79 86Z M156 57L148 43L116 65L121 74Z'
  ]),
  mark('PayPal · classic', 'Blue Aqua Blue', [
    'M67 15H120Q158 15 149 53L74 105L69 133H45Z',
    'M149 53Q176 71 153 109Q141 127 108 125L103 148H78L85 105Z',
    'M85 105L96 52H149Q145 107 85 105Z'
  ]),
  mark('BBC', 'Black White Black White Black White', [
    'M4 49H64V111H4Z', word('B', 38, 52, 34), 'M70 49H130V111H70Z', word('B', 38, 52),
    'M136 49H196V111H136Z', word('C', 38, 52, 166)
  ]),
  mark('Amazon', 'Black Orange', [
    word('amazon', 182, 50, 100, 64), 'M29 96Q90 130 157 99L146 95L175 91L167 116L163 106Q94 151 29 96Z'
  ]),
  mark('Kodak · classic', 'Yellow Red Yellow', [
    square, 'M46 48L65 27H153L83 74L153 132H65L46 113Z', word('K', 30, 45, 68)
  ]),
  mark('Nintendo', 'Red White', ['M28 38H172A23 23 0 0 1 195 61V99A23 23 0 0 1 172 122H28A23 23 0 0 1 5 99V61A23 23 0 0 1 28 38Z', word('Nintendo', 164, 36)]),
  mark('LEGO', 'Red Yellow Black White', [
    square, 'M36 43H164V117H36Z', 'M41 49H159V111H41Z', word('LEGO', 109, 46)
  ]),
  mark('Best Buy · classic', 'Yellow Black', [
    'M8 42L139 15L192 64L161 126L31 146Z' + circle(159,67,8), word('BEST BUY', 128, 32, 89)
  ]),
  mark('Texaco', 'Red White Red', [
    disk, 'M100 13L116 57H164L126 86L141 132L100 104L59 132L74 86L36 57H84Z', 'M73 63H127V76H107V100H93V76H73Z'
  ]),
  mark('Burger King · current', 'Orange Red Red Orange', [
    'M34 54Q37 13 100 13Q163 13 166 54Z', word('BURGER', 142, 29, 100, 69),
    word('KING', 130, 29, 100, 96), 'M34 111H166Q163 144 100 144Q37 144 34 111Z'
  ])
];
const finale = [
  mark('Microsoft', 'Red Green Blue Yellow', [
    'M30 10H97V77H30Z', 'M103 10H170V77H103Z', 'M30 83H97V150H30Z', 'M103 83H170V150H103Z'
  ]),
  mark('Google Chrome', 'Red Yellow Green Blue', [
    'M37.6 44A72 72 0 0 1 162.4 44H100A36 36 0 0 0 68.8 98Z',
    'M162.4 44A72 72 0 0 1 100 152L131.2 98A36 36 0 0 0 100 44Z',
    'M100 152A72 72 0 0 1 37.6 44L68.8 98A36 36 0 0 0 131.2 98Z', circle(100,80,30)
  ]),
  mark('Figma', 'Red Pink Purple Aqua Green', [
    'M100 5H75A25 25 0 0 0 75 55H100Z', 'M100 5H125A25 25 0 0 1 125 55H100Z',
    'M100 55H75A25 25 0 0 0 75 105H100Z', circle(125,80,25), 'M100 105H75A25 25 0 1 0 100 130Z'
  ]),
  mark('Google Photos', 'Yellow Red Blue Green', [
    'M28 80A36 36 0 0 1 100 80Z', 'M100 8A36 36 0 0 1 100 80Z',
    'M172 80A36 36 0 0 1 100 80Z', 'M100 152A36 36 0 0 1 100 80Z'
  ]),
  mark('Google Drive · classic', 'Green Yellow Blue', [
    'M75 12L100 55L50 142L25 99Z', 'M75 12H125L175 99H125Z', 'M75 99H175L150 142H50Z'
  ]),
  mark('Google · classic G', 'Red Yellow Green Blue', [
    'M36 47A72 72 0 0 1 150 28L130 48A44 44 0 0 0 61 60Z',
    'M36 47L61 60A44 44 0 0 0 61 100L36 113A72 72 0 0 1 36 47Z',
    'M36 113L61 100A44 44 0 0 0 130 112L151 132A72 72 0 0 1 36 113Z',
    'M151 132L130 112Q140 106 142 93H100V66H170Q177 108 151 132Z'
  ]),
  mark('Windows · classic', 'Red Green Blue Yellow', [
    'M42 22Q77 8 106 24L94 75Q65 59 30 73Z', 'M112 27Q141 43 176 29L164 80Q129 94 100 78Z',
    'M28 80Q63 66 92 82L80 133Q51 117 16 131Z', 'M98 85Q127 101 162 87L150 138Q115 152 86 136Z'
  ]),
  mark('eBay', 'Red Blue Yellow Green', [
    word('e', 44, 76, 28), word('b', 44, 76, 76), word('a', 44, 76, 124), word('y', 44, 76, 172)
  ]),
  mark('Slack', 'Aqua Green Yellow Pink', [
    'M43 51H91V74H43A11.5 11.5 0 0 1 43 51Z' + circle(80,34,11),
    'M106 25A11.5 11.5 0 0 1 129 25V74H106Z' + circle(146,63,11),
    'M106 86H155A11.5 11.5 0 0 1 155 109H106Z' + circle(117,126,11),
    'M91 86V135A11.5 11.5 0 0 1 68 135V86Z' + circle(51,97,11)
  ]),
  mark('Gmail', 'Blue Green Red Yellow', [
    'M15 46L45 67V138H15Z', 'M155 67L185 46V138H155Z',
    'M15 46Q15 16 40 31L100 75L155 35V74L100 114Z', 'M155 35L165 28Q185 18 185 46L155 74Z'
  ]),
  mark('NBC · peacock', 'Yellow Orange Red Purple Blue Green', [
    'M95 130L28 130Q0 122 21 98Q33 90 44 97Z',
    'M95 125L33 83Q14 58 43 48Q57 45 64 64Z',
    'M97 121L68 49Q61 17 87 19Q99 20 99 37Z',
    'M103 121L102 37Q103 16 122 19Q143 22 132 49Z',
    'M105 125L136 64Q143 45 157 48Q186 58 167 83Z',
    'M105 130L156 97Q167 90 179 98Q200 122 172 130Z'
  ]),
  mark('Visa · classic', 'Blue White Yellow Blue', [
    'M12 17H188V43H12Z', 'M12 43H188V117H12Z', 'M12 117H188V143H12Z', word('VISA', 146, 64)
  ]),
  mark('Google Play', 'Blue Green Yellow Red', [
    'M44 13L110 80L44 147Z', 'M44 13L134 64L110 80Z',
    'M134 64L164 80L134 96L110 80Z', 'M44 147L110 80L134 96Z'
  ]),
  mark('NASCAR', 'Yellow Red Blue Black', [
    'M6 105L24 55H39L21 105Z', 'M24 105L42 55H57L39 105Z',
    'M42 105L60 55H75L57 105Z', word('NASCAR', 117, 45, 136)
  ]),
  mark('Carrefour', 'Red Blue', [
    'M18 80L91 8Q45 80 91 152Z',
    'M109 8L182 80L109 152Q134 127 126 103Q105 122 100 93V67Q105 38 126 57Q134 33 109 8Z'
  ]),
  mark('Polaroid · rainbow', 'Blue Green Yellow Orange Red Black', [
    'M20 24H52V86H20Z', 'M52 24H84V86H52Z', 'M84 24H116V86H84Z',
    'M116 24H148V86H116Z', 'M148 24H180V86H148Z', word('Polaroid', 160, 39, 100, 112)
  ]),
  mark('7-Eleven', 'Green White Orange Red Green', [
    square, 'M39 22H161L150 138H50Z', 'M59 32H142L121 57H59Z',
    'M142 32Q103 71 105 129H80Q80 70 121 57Z', word('ELEVEN', 112, 24, 100, 85)
  ]),
  mark('BMW M', 'Aqua Blue Red Black', [
    'M6 117L43 43H65L28 117Z', 'M31 117L68 43H90L53 117Z',
    'M56 117L93 43H115L78 117Z', word('M', 82, 94, 151)
  ]),
  mark('TikTok', 'Black Aqua Red White', [
    square, 'M94 33H113V99A30 30 0 1 1 84 69V87A12 12 0 1 0 94 99Z',
    'M111 43H129Q129 65 151 65V84Q135 84 129 76V110A30 30 0 0 1 71 120L111 110Z',
    'M101 37H120Q120 59 142 59V78Q127 78 120 70V104A30 30 0 1 1 91 74V92A12 12 0 1 0 101 104Z'
  ]),
  mark('Shell', 'Red Yellow', [
    'M53 142L26 105Q14 19 100 15Q186 19 174 105L147 142Z',
    'M59 131L37 99L38 72L72 119L44 54L65 37L86 114L77 28L98 25L100 110L104 25L124 28L114 114L136 37L156 54L128 119L162 72L163 99L141 131Z'
  ]),
  mark('Flickr', 'Blue Pink', [circle(57,80,39), circle(143,80,39)]),
  mark('Maestro', 'Red Blue Purple', [
    circle(66,80,60), circle(134,80,60), 'M100 30.56A60 60 0 0 1 100 129.44A60 60 0 0 1 100 30.56Z'
  ]),
  mark('HSBC', 'Red White Red White Red Red', [
    'M4 80L52 32V128Z', 'M52 32H148L100 80Z', 'M52 32L100 80L52 128Z',
    'M52 128L100 80L148 128Z', 'M148 32V128L100 80Z', 'M148 32L196 80L148 128Z'
  ])
];

require('../../public/rounds.js');
const { key } = globalThis.Rounds;
// Coprime pool lengths (21, 22, 23) keep the same trio from recurring for 10,626 days.
function daily(day) {
  const n = Date.parse(day) / 86400000;
  return [warmup, middle, finale].map(group => group[n % group.length]);
}

function score(day, level, { rounds, hints = 0, round }) {
  if (!Number.isInteger(hints) || hints < 0 || hints > 3) return null;
  if (!Array.isArray(rounds) || rounds.length !== 3) return null;
  let hits = 0, total = 0;
  for (const [i, logo] of daily(key(day, round)).entries()) {
    const picks = rounds[i];
    if (!Array.isArray(picks) || picks.length !== logo.answers.length) return null;
    for (const [j, answer] of logo.answers.entries()) {
      if (!palette.includes(picks[j])) return null;
      hits += credit(picks[j], answer);
      total++;
    }
  }
  return Math.max(0, (Math.round(1000 * hits / total) - hints * hintCost * 10) / 10);
}
// Replaying a request returns the saved round. Only the current logo can change.
function advance(logos, state, { action, index, picks }) {
  if (!Number.isInteger(index) || !logos[index] || index > state.rounds.length) return null;
  if (index < state.rounds.length) return state;
  if (action === 'hint') {
    return state.hint ? state : { ...state, hints: state.hints + 1, hint: true };
  }
  if (action !== 'lock' || !Array.isArray(picks) || picks.length !== logos[index].paths.length ||
      !picks.every(color => palette.includes(color))) return null;
  return { ...state, rounds: [...state.rounds, picks], hint: false };
}

function view(day, state) {
  const logos = daily(key(day, state.round));
  const locked = state.rounds.length;
  return {
    ...state,
    logos: logos.map(({ name, paths, answers }, i) => ({
      name, paths, answers: i < locked ? answers : undefined
    })),
    clue: state.hint ? palette.filter(color => logos[locked].answers.includes(color)) : [],
    percent: locked === logos.length ? score(day, 'daily', state) : null
  };
}

module.exports = {
  daily, score, advance, view,
  incomplete: 'Color all three logos to get on the board.'
};
