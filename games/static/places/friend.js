'use strict';
// Somebody else's living room, for whoever wants to play what they can't play at home. It's at the house of the one in the cast who has an ALLIN 01, and gets
// every game for it, when that isn't the player. Knocking on the door gets you in (town.js), whoever is there. If its owner is home, they're on the sofa, and can be talked to.
//   Friend.host()     whose it is this year, as an id, or null
//   Friend.visit()    goes in
// Nothing is moved here: their games stay with them. What's played is the one in the player's hand or bag, if it fits, or else one from the shelf.
const Friend = (() => {
  const { at } = Iso, { W, D, DOOR_X, ground, solids } = Furniture.living, MX = 7, SX = 8, SOFA = [6, 3], MACHINE = 'allin';
  const host = () => { const { cast, me } = Today.world; return Object.keys(cast).find(id => id !== me && cast[id].collects[MACHINE]) || null; };
  let here = null;                                   // the owner, if they were home when the player came in

  const fits = id => Cartridges.get(id).console === MACHINE;
  const ready = () => {                              // the cartridge that would be played now, or null
    const { hand } = Inventory, carried = Cartridges.carried().filter(fits), theirs = Cartridges.shelf(host()).filter(id => { const it = Cartridges.get(id); return it.at === host() && it.place !== 'bag' && fits(id); });
    return hand && fits(hand) ? hand : theirs[0] || carried[0] || null;
  };
  const seat = id => 'at a friend\'s ' + id;

  Places.friend = Place(({ id }) => {
    const { initials, house } = Cast[id], look = () => ready() && Cartridges.get(ready()).game;
    return {
      w: W, d: D, pad: 1, back: '#17131c', still: true, indoors: true, ground: ground(Houses[house]), left: () => { here = null; Cabinet.drop(); },
      solids: [...solids, GamesAtHome.machine(MACHINE), GamesAtHome.shelf(() => id)],
      moving: () => (here ? [{ x0: SOFA[0], y0: SOFA[1] - 0.1, x1: SOFA[0] + 1, y1: SOFA[1], draw(g) { const [x, y] = at(SOFA[0] + 0.5, SOFA[1] + 0.35).map(Math.round); Mannequin.draw(g, here.look, x, y + (here.adult ? 12 : 4), 3, 'stand'); } }] : []),
      arrive(place) {
        const home = People.behind(Houses[house].door), who = home.includes(initials) && People.everyone.find(p => p.id === id);
        here = who ? { id, hosting: true, ways: who.ways, nerve: who.nerve, calm: who.calm, look: who.look, adult: who.adult, x: SOFA[0], y: SOFA[1] } : null;
        place.say(here ? '"COME IN! THE ' + Consoles[MACHINE].name + ' IS ON."' : home.length ? '"' + initials + ' IS OUT, BUT COME ON IN. EVERYBODY ELSE DOES."' : 'NOBODY IS HOME. THERE\'S A NOTE: "HERE TO PLAY? COME ON IN. ' + initials + '."');
      },
      get staff() { return here ? [here] : []; },
      things: [
        { x: MX, y: 0, dir: 3, top: 48, get label() { return !ready() ? 'LOOK' : Cabinet.waiting(seat(ready())) ? 'RESUME' : 'PLAY'; }, get game() { return look() || undefined; },
          act(place) { const it = ready(); if (it) Cabinet.open(Cartridges.get(it).game, undefined, undefined, { at: seat(it), free: true, art: Consoles[MACHINE].closeup, before: Contact.trouble(it, here && initials) }); else place.say('THE RED LIGHT BLINKS. THERE\'S NO GAME IN IT.'); } },
        ...[SX, SX + 1].map(x => ({ x, y: 0, dir: 3, top: 48, label: 'LOOK', act: place => { const names = Cartridges.shelf(id).map(Cartridges.title); place.say(names.length ? initials + '\'S GAMES. ' + names.join(', ') + '.' : initials + '\'S SHELF. IT\'S READY FOR GAMES. THERE AREN\'T ANY YET.'); } })),
        ...[5, 6].map(x => ({ x, y: 0, dir: 3, label: 'WATCH', act: place => place.say('JUST STATIC, EVEN HERE.') })),
        ...[1, 2].map(x => ({ x, y: 6, label: 'LOOK', act: place => place.say('SOMEBODY ELSE\'S BREAKFAST.') })),
      ],
      exits: [{ x: DOOR_X, y: D, dir: 1, to: 'residential', at: [Houses[house].door, 3, 1] }],
    };
  }, () => ({ id: host() || 'rat' }));
  return { host, visit: () => Engine.tune(() => Places.friend.enter(DOOR_X, D - 1, 3)) };
})();
