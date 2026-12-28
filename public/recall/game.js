// Simplified flat marks. The path order also defines the submitted region order.
(function (root) {
  const colors = {
    Red: '#ef302e', Blue: '#2479ed', Green: '#21ad58', Yellow: '#ffca09',
    Black: '#111111', White: '#ffffff', Orange: '#ff8216', Purple: '#984aff',
    Coral: '#ff816b', Cyan: '#14baff', Navy: '#13284a'
  };
  const circle = (x, y, r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
  function mark(name, answers, options, paths) {
    return { name, answers: answers.split(' '), options: options.split(' '), paths };
  }

  const warmup = [
    mark('YouTube', 'Red White', 'Black Red White Blue', [
      'M15 48Q18 30 35 29Q100 23 165 29Q182 30 185 48Q192 80 185 112Q182 130 165 131Q100 137 35 131Q18 130 15 112Q8 80 15 48Z',
      'M83 54L129 80L83 106Z'
    ]),
    mark('Target', 'Red White Red', 'White Blue Black Red', [
      circle(100,80,72), circle(100,80,48), circle(100,80,24)
    ]),
    mark('Spotify', 'Green Black', 'Green White Black Blue', [
      circle(100,80,72),
      'M53 49Q104 33 151 60Q156 73 144 73Q104 51 56 63Q43 60 53 49Z M59 73Q103 60 143 83Q146 94 137 94Q101 74 62 85Q51 83 59 73Z M64 97Q101 86 134 105Q137 114 129 114Q100 98 67 107Q58 105 64 97Z'
    ]),
    mark('McDonald’s', 'Red Yellow', 'Orange Red White Yellow', [
      'M30 10H170V150H30Z',
      'M40 128C40 1 87 1 100 83C113 1 160 1 160 128H143C143 13 109 19 107 123H93C91 19 57 13 57 128Z'
    ]),
    mark('BMW', 'Black Blue White Blue White', 'Black Red Blue White', [
      circle(100,80,74), 'M100 80H52A48 48 0 0 1 100 32Z', 'M100 80V32A48 48 0 0 1 148 80Z',
      'M100 80H148A48 48 0 0 1 100 128Z', 'M100 80V128A48 48 0 0 1 52 80Z'
    ])
  ];
  const middle = [
    mark('Mastercard', 'Red Yellow Orange', 'Orange Red Blue Yellow Black', [
      circle(66,80,60), circle(134,80,60), 'M100 30.56A60 60 0 0 1 100 129.44A60 60 0 0 1 100 30.56Z'
    ]),
    mark('Domino’s', 'Red Blue White', 'White Blue Green Red Black', [
      'M76 53L125 4L174 53L125 102Z', 'M26 106L75 57L124 106L75 155Z',
      circle(125,53,12) + circle(53,106,10) + circle(97,106,10)
    ]),
    mark('Pepsi · classic', 'Red White Blue', 'Blue Black White Yellow Red', [
      'M33 54A72 72 0 0 1 167 54C122 106 78 2 33 54Z',
      'M33 54C78 2 122 106 167 54A72 72 0 0 1 167 106C122 158 78 54 33 106A72 72 0 0 1 33 54Z',
      'M33 106C78 54 122 158 167 106A72 72 0 0 1 33 106Z'
    ]),
    mark('London Underground', 'Red Navy', 'White Blue Red Navy Black', [
      circle(100,80,70) + circle(100,80,45), 'M8 62H192V98H8Z'
    ]),
    mark('Olympic rings', 'Blue Black Red Yellow Green', 'Black Yellow Blue Green Red Orange', [
      ...[[42,65],[100,65],[158,65],[71,95],[129,95]].map(([x,y]) => circle(x,y,27) + circle(x,y,18))
    ]),
    mark('France · roundel', 'Red White Blue', 'White Red Green Blue Yellow', [
      circle(100,80,72), circle(100,80,48), circle(100,80,24)
    ])
  ];
  const finale = [
    mark('Microsoft', 'Red Green Blue Yellow', 'Yellow Blue Orange Green Red', [
      'M30 10H97V77H30Z', 'M103 10H170V77H103Z', 'M30 83H97V150H30Z', 'M103 83H170V150H103Z'
    ]),
    mark('Google Chrome', 'Red Yellow Green Blue', 'Green Red Blue White Yellow', [
      'M37.6 44A72 72 0 0 1 162.4 44H100A36 36 0 0 0 68.8 98Z',
      'M162.4 44A72 72 0 0 1 100 152L131.2 98A36 36 0 0 0 100 44Z',
      'M100 152A72 72 0 0 1 37.6 44L68.8 98A36 36 0 0 0 131.2 98Z', circle(100,80,30)
    ]),
    mark('Figma', 'Red Coral Purple Cyan Green', 'Purple Green Coral Cyan Red Yellow', [
      'M100 5H75A25 25 0 0 0 75 55H100Z', 'M100 5H125A25 25 0 0 1 125 55H100Z',
      'M100 55H75A25 25 0 0 0 75 105H100Z', circle(125,80,25), 'M100 105H75A25 25 0 1 0 100 130Z'
    ]),
    mark('Google Photos', 'Yellow Red Blue Green', 'Blue Green Orange Yellow Red', [
      'M28 80A36 36 0 0 1 100 80Z', 'M100 8A36 36 0 0 1 100 80Z',
      'M172 80A36 36 0 0 1 100 80Z', 'M100 152A36 36 0 0 1 100 80Z'
    ]),
    mark('Google Drive · classic', 'Green Yellow Blue', 'Blue Yellow Red White Green', [
      'M75 12L100 55L50 142L25 99Z', 'M75 12H125L175 99H125Z', 'M75 99H175L150 142H50Z'
    ]),
    mark('Google · classic G', 'Red Yellow Green Blue', 'Red Green Yellow Blue Orange', [
      'M36 47A72 72 0 0 1 150 28L130 48A44 44 0 0 0 61 60Z',
      'M36 47L61 60A44 44 0 0 0 61 100L36 113A72 72 0 0 1 36 47Z',
      'M36 113L61 100A44 44 0 0 0 130 112L151 132A72 72 0 0 1 36 113Z',
      'M151 132L130 112Q140 106 142 93H100V66H170Q177 108 151 132Z'
    ]),
    mark('Windows · classic', 'Red Green Blue Yellow', 'Blue Orange Green Red Yellow', [
      'M42 22Q77 8 106 24L94 75Q65 59 30 73Z', 'M112 27Q141 43 176 29L164 80Q129 94 100 78Z',
      'M28 80Q63 66 92 82L80 133Q51 117 16 131Z', 'M98 85Q127 101 162 87L150 138Q115 152 86 136Z'
    ])
  ];

  function daily(day) {
    const n = Date.parse(day) / 86400000;
    return [warmup, middle, finale].map(group => group[n % group.length]);
  }
  function score(day, rounds) {
    if (!Array.isArray(rounds) || rounds.length !== 3) return null;
    let hits = 0, total = 0;
    for (const [i, logo] of daily(day).entries()) {
      const picks = rounds[i];
      if (!Array.isArray(picks) || picks.length !== logo.answers.length) return null;
      for (const [j, answer] of logo.answers.entries()) {
        if (!logo.options.includes(picks[j])) return null;
        if (answer === picks[j]) hits++;
        total++;
      }
    }
    return Math.round(1000 * hits / total) / 10;
  }
  root.Recall = { colors, daily, score };
})(globalThis);
