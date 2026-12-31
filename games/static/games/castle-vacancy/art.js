'use strict';
// Castle Vacancy, as much of it as the rest of Static needs. The game itself is in the parts, and loads when it's played (see cabinet.js).
// It's a cartridge for the ALLIN 01, see cartridges.js. dev-assets/play.html?castle-vacancy goes straight into it, for trying things out.
const CastleVacancy = {};
Games['castle-vacancy'] = {
  title: 'CASTLE VACANCY', real: 'Castlevania', buttons: { fire: 'WIND', action: 'STRIKE' },
  parts: ['castle.js', 'duel.js', 'looks.js', 'ending.js', 'castle-vacancy.js'], space: CastleVacancy,
  genre: 'ACTION',          // a hit at home in 1987, and better every few years until 1997. then smaller ones, on machines you carry, and a cartoon in 2017
  popularity: [[1986, 0.3], [1987, 4], [1990, 5], [1993, 3.5], [1997, 5], [2003, 3], [2010, 1.5], [2017, 2.5], [2021, 2.5], [2030, 2]],
  unfinished: 128,
  cartridge: {
    color: '#8a3ab0', says: '"FANGS FOR STAYING WITH US! PLEASE IGNORE THE STAFF."',
    label(g, w, h) {
      const r = (c, x, y, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
      ['#1c1240', '#2a1858', '#3f2070', '#602a80', '#8a3a80', '#b85070'].forEach((c, n) => r(c, 0, n * 7, w, 8)); r('#120a24', 0, 38, w, h);
      for (const [x, y] of [[4, 5], [13, 11], [22, 4], [57, 6], [54, 19], [6, 21]]) r('#ffffff', x, y);
      for (let j = -9; j <= 9; j++) { const k = Math.round(Math.sqrt(81 - j * j)); r('#ffe8a8', 42 - k, 13 + j, k * 2, 1); } r('#e8c880', 38, 9, 4, 3); r('#e8c880', 45, 15, 3, 2);
      const DARK = '#120a24';                        // the castle, on its hill
      for (let j = 0; j < 9; j++) r(DARK, 14 - j * 1.6, 34 + j, 34 + j * 3.2, 1);
      for (const [x, y, a] of [[17, 17, 6], [26, 9, 7], [37, 20, 6]]) { r(DARK, x, y, a, 26); for (let j = 0; j < a + 2; j++) r(DARK, x + a / 2 - j / 2, y - a - 2 + j, Math.max(1, j), 1); } r(DARK, 20, 25, 20, 12);
      for (const [x, y] of [[19, 21], [29, 14], [29, 20], [39, 25], [24, 29], [33, 29]]) r('#ffd050', x, y, 2, 3);
      for (const [x, y] of [[50, 25], [8, 13]]) { r(DARK, x - 1, y, 3, 2); r(DARK, x - 5, y - 1, 4, 1); r(DARK, x + 2, y - 1, 4, 1); r(DARK, x - 5, y, 2, 1); r(DARK, x + 4, y, 2, 1); }      // bats
      Font.draw(g, 'CASTLE', w / 2, 33, '#f4f1e4', 1, 0.5); Font.draw(g, 'VACANCY', w / 2 + 1, 39, '#ff4a7a', 2, 0.5);
    },
  },
};
Games['castle-vacancy'].art = { closeup: Consoles.allin.closeup };
