'use strict';
// Snail Mail, as much of it as the living room needs. The game itself is in the parts, and loads when the game machine is turned on (see cabinet.js).
const SnailMail = { LETTERS: 3 };                    // one for each maze, see LEVELS in maze.js
Games['snail-mail'] = {
  title: 'SNAIL MAIL', real: 'Snail Maze', buttons: { fire: '1', action: '2' },
  parts: ['maze.js', 'snail-mail.js'], space: SnailMail,
};
// GOAT has it, and brings it along (stories/gln.js)
Mementos['snail-stamp'] = {
  name: 'A SNAIL STAMP', from: 'FROM SNAIL MAIL', says: 'THE MANUAL KNEW: THERE IS A SECRET GAME INSIDE THE MASTER PLAN!', colors: { w: '#f4f1e4', b: '#4a90d8', g: '#8cb42c', y: '#ffcf5a', d: '#8a5424' },
  picture: 'w.wwww.w/wbbbbbbw/.bbyybg./wbydybgw/wbyyybgw/.ggggggw/wbbbbbbw/w.wwww.w',
};

Games['snail-mail'].art = { closeup: Consoles['master-plan'].closeup };
