'use strict';
// Mind the Gap, as much of it as the living room needs. The game itself is in the parts, and loads when it's played (see cabinet.js).
// It's for the SAFARI 26000, and it's the first game that CKH ever saw (stories/ckh.js). It comes from what someone remembers of a real one, whose name
// nobody is sure about. So there's no real: title here, and nobody is asked to guess it.
const MindTheGap = {};
Games['mind-the-gap'] = {
  title: 'MIND THE GAP', buttons: { fire: 'FIRE', action: 'FIRE' },
  parts: ['mind-the-gap.js'], space: MindTheGap,
  art: { closeup: Consoles.safari.closeup },
};
// GOAT has it, and brings it along
Mementos['force-field'] = {
  name: 'A CHIP OF FORCE FIELD', from: 'FROM MIND THE GAP', says: 'IT TOOK ALL AFTERNOON TO MAKE A HOLE. THIS IS SOME OF THE HOLE.', colors: { o: '#ff8a3a', y: '#ffd050', p: '#e858a8', b: '#5a8cff', w: '#ffffff' },
  picture: '..yy..../..yyoo../oooo..../oowwpp../..pppp../..ppbb../....bb../........',
};
