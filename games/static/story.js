'use strict';
// The stories the game can open with. Each one is how a real person's life with video games began. The player picks one for a new game (title.js).
//
//   Stories[id] = { title, year, begin() }    title: short, like the name of a book. year: when it starts. begin: goes to where it starts
//   Story.now()          is there a game to continue? its story's id, or null
//   Story.title()        that story's title, or '' for a game from before there were stories
//   Story.start(id)      a new game. everything from the one before is gone
//   Story.go()           carries on with the one being played
// Which one it is is saved in the browser, where that's allowed. The rest of a game is saved by whatever it belongs to, and each of those has a reset().
const bedroom = () => Places.bedroom.enter(4, 3, 1);
// Neither is written yet, so for now both start the same way
const Stories = {
  'retro-console': { title: 'PARENT SHARES THEIR RETRO CONSOLE', year: 1982, begin: bedroom },
  'sold-separately': { title: 'PARENT DIDN\'T KNOW GAMES SOLD SEPARATELY', year: 1982, begin: bedroom },
};

const Story = (() => {
  const KEY = 'static.story', OLD = 'old', KEYS = ['story', 'history', 'pixels', 'thoughts', 'scores', 'goat', 'inventory'];
  let id = null;
  try {
    const saved = localStorage.getItem(KEY);
    if (Object.keys(Stories).includes(saved)) id = saved;
    else if (KEYS.some(k => localStorage.getItem('static.' + k) !== null)) id = OLD;
  } catch (e) { }
  const go = () => (id === OLD ? bedroom : Stories[id].begin)();
  function start(which) {
    id = which;
    Cabinet.drop(); Pixels.reset(); Thoughts.reset(); Scores.reset(); Today.reset(Stories[id].year);
    try { localStorage.setItem(KEY, id); } catch (e) { }
    go();
  }
  return { now: () => id, title: () => (Stories[id] ? Stories[id].title : ''), start, go };
})();
