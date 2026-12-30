'use strict';
// Home video games, for a living room: the game machine on its milk crate beside the TV, and a low shelf of cartridges under the window. Anyone who gets a game
// machine has it here, unless their story has its own way of showing it (stories/gln.js). What's on the shelf and in the machine is up to cartridges.js.
//
//   GamesAtHome.facts(w)       what's true here in that year, for Place(), or null if there's no game machine
//   GamesAtHome.room(facts, crowd)    -> { solids, things, tv }, like AtHome in home.js. crowd: optional, for Cabinet, whoever is watching
//   GamesAtHome.play(crowd), second(), seat()    for a story with its own living room: what the machine does, and which seat it is for Cabinet
//   GamesAtHome.machine(id, cartridge, x)    a game machine, one of Consoles, for anyone's living room. cartridge(): optional, the one that's in it. x: optional, 4 is the other side of the TV
//   GamesAtHome.shelf(who)     their shelf
//   GamesAtHome.wrong(id)      what to say about a cartridge for some other machine
// The second button moves whatever is in the player's hand: onto the shelf, or into the machine. With empty hands, it takes out the one that's in there.
const GamesAtHome = (() => {
  const { at, flat, faceY, box, solid } = Iso, MX = 7, SX = 8, INSIDE = { 'master-plan': 'snail-mail' };      // INSIDE: the game that's in the machine itself
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); }, WOOD = { top: '#bc8450', x: '#6a4024', y: '#a06a3c' };

  // Something that's painted once for each way it can look. now(): which way that is, as text. paint(g, now)
  function changing(x, w, tall, now, paint) {
    const looks = new Map(), look = () => { const key = now(); if (!looks.has(key)) looks.set(key, solid(x, 0, w, 1, tall, g => paint(g, key))); return looks.get(key); };
    return { ...look(), draw: g => look().draw(g) };
  }
  const machine = (id, cartridge = () => null, X = MX) => changing(X, 1, 34, () => { const it = cartridge(); return it ? Cartridges.art(it).color : ''; }, (g, color) => {      // with a wire to the TV
    const crate = (light, dark) => (p, w, h) => { r(p, light, 0, 0, w, h); for (let i = 2; i < w - 2; i += 4) { r(p, dark, i, 2, 2, 3); r(p, dark, i, 6, 2, 3); } };
    box(g, X + 0.16, 0.18, X + 0.94, 0.82, 0, 10, { top: '#5a9ae0', x: crate('#2a5a9a', '#1a3a6a'), y: crate('#3f7cc4', '#24508a') });
    const [x, y] = at(X < 5 ? X + 1.1 : X + 0.06, 0.4, 13).map(Math.round); for (let i = 0; i < 7; i++) r(g, '#101018', x - i, y + 2 - (i >> 1), 1, 1);
    Consoles[id].draw(g, X, 0, 10, color);
  });
  const shelf = (who = () => Save.me) => changing(SX, 2, 32, () => Cartridges.shelf(who()).slice(0, 12).map(id => (Cartridges.get(id).place === 'shelf' && Cartridges.get(id).at === who() ? Cartridges.art(id).color : '')).join(), (g, colors) => {      // two rows, and gaps where some are missing
    box(g, SX + 0.06, 0.08, SX + 1.94, 0.6, 0, 30, WOOD);
    faceY(g, SX + 0.06, SX + 1.94, 0.6, 0, 30, (p, w, h) => {
      r(p, '#a06a3c', 0, 0, w, h); for (const j of [2, 16]) { r(p, '#3e2618', 2, j, w - 4, 12); r(p, '#5a3a24', 2, j, w - 4, 1); }
      colors.split(',').forEach((color, n) => { if (!color) return; const x = 3 + n % 6 * 4, y = 4 + Math.floor(n / 6) * 14; r(p, '#101018', x, y, 3, 10); r(p, color, x, y + 1, 3, 7); r(p, '#f4f1e4', x + 1, y + 2, 1, 3); });
    });
  });

  // ---- the machine ----
  const mine = () => Consoles[Today.world.you.machine], wrong = id => 'IT DOESN\'T FIT. THIS IS ' + mine().a + ', AND THAT\'S FOR ' + Consoles[Cartridges.get(id).console].a + '. WRONG MACHINE!';
  const TV = () => { const id = Cartridges.inside(Save.me); return id ? Cartridges.get(id).game : INSIDE[Today.world.you.machine] || null; }, seat = () => 'living room ' + TV();      // TV: what's on, or null. seat: for Cabinet, whose turn it is
  const play = crowd => Cabinet.open(TV(), crowd, undefined, { at: seat(), free: true, art: mine().closeup, before: Contact.trouble(Cartridges.inside(Save.me)) });
  function swap(into) {                              // into: a cartridge, or null for only taking out what's there
    const out = Cartridges.inside(Save.me);
    Cabinet.drop(seat());                            // pulling it out in the middle of a game is the end of that game
    if (out) { Cartridges.move(out, 'bag'); Inventory.landed(); }
    if (into) Cartridges.move(into, 'console');
    Inventory.hand = out;
    if (into) { Sound.tone(140, 90, 0.08, 0.08); setTimeout(() => Sound.tone(220, 330, 0.08, 0.05), 110); } else Sound.tone(260, 520, 0.12, 0.05);
  }
  function second() {
    const { hand } = Inventory, inside = Cartridges.inside(Save.me);
    if (hand && Cartridges.get(hand).console !== Today.world.you.machine) return { label: 'PUT IN ' + Cartridges.title(hand), act(place) { Sound.tone(150, 110, 0.1); place.say(wrong(hand)); } };
    return hand ? { label: 'PUT IN ' + Cartridges.title(hand), act: () => swap(hand) } : inside ? { label: 'TAKE OUT ' + Cartridges.title(inside), act: () => swap(null) } : null;
  }
  const putBack = () => { const { hand } = Inventory; return hand ? { label: 'PUT BACK ' + Cartridges.title(hand), act() { Cartridges.move(hand, 'shelf'); Sound.tone(300, 180, 0.12, 0.05); } } : null; };
  const look = place => { if (Cartridges.shelf(Save.me).length) Cartridges.browse(Save.me); else place.say('A SHELF FOR GAMES. THERE ARE NO GAMES TO PUT ON IT YET.'); };

  const machines = {}, own = shelf();                // one of each kind, made when somebody has it
  return {
    machine, shelf, wrong, play, second, seat,
    facts: w => (w.you.has.console ? { machine: w.you.machine, shelf: Object.keys(w.you.collects).length > 0 } : null),
    room: (facts, crowd) => ({
      solids: [machines[facts.machine] = machines[facts.machine] || machine(facts.machine, () => Cartridges.inside(Save.me)), ...(facts.shelf ? [own] : [])],
      things: [
        { x: MX, y: 0, dir: 3, top: 48, get label() { return !TV() ? 'LOOK' : Cabinet.waiting(seat()) ? 'RESUME' : 'PLAY'; }, get game() { return !TV() || TV() === INSIDE[facts.machine] && !Save.read('letters') ? undefined : TV(); }, act: place => (TV() ? play(crowd) : place.say('THE RED LIGHT BLINKS. THERE\'S NO GAME IN IT.')), second },      // the game inside is a secret until it's been found
        ...(facts.shelf ? [SX, SX + 1].map(x => ({ x, y: 0, dir: 3, top: 48, label: 'GAMES', act: look, second: putBack })) : []),
      ],
      tv: [5, 6].map(x => ({ x, y: 0, dir: 3, label: 'WATCH', act: place => place.say('JUST STATIC. THE ' + Consoles[facts.machine].name + ' IS PLUGGED IN, RIGHT BESIDE IT.') })),
    }),
  };
})();
