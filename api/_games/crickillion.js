// The server marks the seven answers itself. The 25-second limit is kept by the browser.
require('../../public/juice.js');
require('../../public/crickillion/questions.js');
require('../../public/crickillion/rules.js');
require('../../public/rounds.js');
const { Crickillion, Rounds } = globalThis;

module.exports = {
  incomplete: 'Answer all seven to get on the board.',
  score(day, level, { answers, round }) {
    const key = Rounds.key(day, round);
    if (!key || !Array.isArray(answers) || answers.length !== Crickillion.PER || !answers.every(a => typeof a === 'string' && a.length <= 40)) return null;
    return Crickillion.set(key).reduce((sum, q, i) => sum + Crickillion.judge(q, answers[i]).points, 0);
  }
};
