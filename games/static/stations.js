'use strict';
// The cabinets and desks of one room, ready to go into its Place:
//   const set = Stations('arcade', [{ x, y, dir, game, ... }])
//   set.solids, set.machines, set.things, and set.sparks(), for its moving()
// Each stands on (x, y) and the next tile toward dir: 1 is +y, 0 is +x. A desk is two tiles wide as well. It has one of these:
//   art             a cabinet, see machine.js
//   desk            a desk, see desk.js
// and maybe
//   game            one of Games, to play. without it, look is what you find out instead: a function that returns text
//   reminds         without a game to play here: the one of Games it still makes you think of (thoughts.js), such as one that's unplugged
//   label           and what the button says, if not LOOK
//   act             or, without a game, what happens instead of saying look: a function that gets the place
//   box             what happens when you look at the box on a desk, in place of saying desk.about: a function that gets the place
//   popularity, genre   how much it draws people in, see popularity.js. a game has its own. popularity can also be one number, for any year
// It gets: tile, the part you touch, machine, for people.js, and id, to tell it from another one with the same game. Give each an id of its own if there are several in a room.
function Stations(place, list) {
  const { at } = Iso;
  for (const c of list) {
    c.live = [0, 1].map(n => (c.desk ? Desk.build(c.x, c.y, c.dir, c.desk, n) : Machine.build(c.x, c.y, c.dir, c.art, n)));      // two pictures, for blinking
    c.tile = c.dir ? { x: c.x, y: c.y + 1 } : { x: c.x + 1, y: c.y };
    c.machine = { place, front: c.dir ? [c.x, c.y + 2] : [c.x + 2, c.y], dir: c.dir ? 3 : 2, game: c.game, title: c.game || c.id || c, genre: c.genre || c.game && Games[c.game].genre, popularity: c.popularity || c.game && Games[c.game].popularity || 1 };
    c.id = place + ' ' + (c.id || c.game);
  }
  const play = c => ({
    ...c.tile, game: c.game || c.reminds, top: c.desk ? (c.desk.paper ? 44 : 66) : 82, dir: c.machine.dir, get label() { return !c.game ? c.label || 'LOOK' : Cabinet.waiting(c.id) ? 'RESUME' : 'PLAY'; },
    act: room => c.game ? Cabinet.open(c.game, People.crowd(c.machine), won => room.receive(won, c.x + 0.5 + (c.dir ? 0 : 0.6), c.y + 0.5 + (c.dir ? 0.6 : 0), 36), { at: c.id, free: !!c.desk, ...(c.desk && { art: Desk.closeup(c.desk) }) }) : c.act ? c.act(room) : room.say(c.look()),
  });
  const box = c => ({ x: c.x + 1, y: c.y + 1, game: c.game || c.reminds, top: c.desk.paper ? 44 : 52, dir: c.machine.dir, label: 'LOOK', act: room => (c.box ? c.box(room) : room.say(c.desk.about)) });      // on the near half of a desk
  const sparks = c => {                               // something worth cheering just happened on this one
    const s = People.spark(c.machine), { x, y } = c.tile;
    const [x0, y0] = c.dir ? [x, y + 1] : [x + 1, y];
    return s && { x0, y0, x1: x + 1.01, y1: y + 1.01, draw: g => Machine.sparks(g, ...at(x + 0.5, y + 0.5, 44), s.power, s.t) };
  };
  return {
    solids: list.map(c => ({ ...c.live[0], draw: g => c.live[Math.floor(performance.now() / 450 + c.x + c.y) % 2].draw(g) })),
    machines: list.map(c => c.machine),
    things: list.flatMap(c => (c.desk ? [play(c), box(c)] : [play(c)])),
    sparks: () => list.map(sparks).filter(Boolean),
  };
}
