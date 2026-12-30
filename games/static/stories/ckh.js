'use strict';
// "Inherit a broken last-gen console." In 1989 CKH's dad finds his old game machine in the garage, a SAFARI 26000.
//   1. CKH is in the bedroom, and something is going on in the garage.
//   2. There's a dusty box in the living room, and Dad next to it. Getting it out is all there is to do.
//   3. It's plugged in on the left of the TV. The game in it is Mind the Gap (games/mind-the-gap). Dad says what all the squares are.
//   4. Behind the force field is a brain, and behind that is GOAT, with a piece of the field. Until then there's no town, and no other years.
// Then 1991, on any day that CKH is home:
//   5. Dad has brought home a broken ALLIN 01, that friends of the family were going to throw out. It's on the right of the TV. It doesn't start, whatever they do.
//   6. So they take it apart, and clean it, and put it back together (repair.js). Now it works, and nobody knows why. There's one screw left.
// Whoever wasn't home that year finds it already working in the years after. The Safari stays where it is.
// What has happened is in the world: has.safari, knows.dusted, knows.mended, and GOAT, and whether the brain was ever beaten (Save, 'brain').
Mementos['extra-screw'] = {
  name: 'AN EXTRA SCREW', from: 'FROM A BROKEN ALLIN 01', says: 'IT WORKS WITHOUT THIS ONE. MAYBE THIS ONE WAS THE PROBLEM.', colors: { w: '#e8ecf4', g: '#a8b0c0', d: '#5a6074' },
  picture: '.wwwww../wgdddgw./.ggggg../..wgd.../...wg.../..wgd.../...wg.../...d....',
};
AtHome.ckh = (() => {
  const { at, flat, faceY, box, solid } = Iso, GAME = 'mind-the-gap', AT = 'living room ' + GAME, BROKEN = 'broken allin', CHILD = 15, SAFARI_X = 4, ALLIN_X = 7, [BX, BY] = [8, 2], DAD = { x: 10, y: 4, dir: 2 };
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); }, knows = () => Today.world.you.knows, won = () => !!Save.read('brain');
  const pick = (list, n) => list[n % list.length];

  // ---- Dad ----
  let asked = 0, cheer = 0, sorry = 0;               // cheer, sorry: until when he's happy, or has his hands on his head
  const looks = new Map();                           // he has the skin that was picked for the player
  function lookOf() {
    const { skin } = Save.read('look') || {};
    if (!looks.has(skin)) looks.set(skin, Mannequin.model('ckh', { skin, shirt: 'FOREST', pants: 'KHAKI' }, 99));
    return looks.get(skin);
  }
  const happy = () => performance.now() < cheer, pose = () => (happy() ? 'cheer' : performance.now() < sorry ? 'dismay' : 'stand');
  const crowd = facts => ({
    victory(power) { sorry = 0; cheer = performance.now() + 700 + power * 1200; Sound.hiss(0.3 + power * 0.4, 0.015); }, tension() { },
    loss(power) { cheer = 0; sorry = performance.now() + 900 + power * 1200; Sound.groan(power); },
    watchers: () => (facts.child ? [{ who: DAD, look: lookOf(), adult: true, side: 1, phase: pose(), lift: happy() ? Math.round(Math.abs(Math.sin(performance.now() / 90)) * 3) : 0 }] : []),
  });
  const ask = facts => place => {
    const n = asked++;
    if (facts.safari === 'box') place.say(pick(['"I HAD THIS BEFORE YOU WERE BORN. GO ON, GET IT OUT!"', '"CAREFUL, THAT DUST IS OLDER THAN YOU ARE."'], n));
    else if (facts.allin === 'broken') place.say(pick(['"THEY WERE GOING TO THROW IT OUT! SEE IF IT DOES ANYTHING."', '"NO, WE\'RE NOT BUYING A NEW ONE. WE HAVE THIS ONE."'], n));
    else if (facts.allin) place.say(pick(['"I STILL DON\'T KNOW WHAT WE DID."', '"DON\'T MOVE IT. DON\'T EVEN LOOK AT IT."', '"SEE? WE NEVER HAVE TO BUY ONE."'], n));
    else if (!Goat.met) place.say(pick(['"TRY IT! IT\'S THE ONE WITH THE BRAIN."', '"THE TRICK IS TO KEEP SHOOTING THE SAME SPOT."', '"IT LOOKED A LOT BETTER BACK THEN. NO, IT DIDN\'T."'], n));
    else place.say(pick(['"I NEVER GOT PAST THAT BRAIN MYSELF."', '"THEY DON\'T MAKE SQUARES LIKE THAT ANYMORE."', '"A NEW GAME MACHINE? WE HAVE A GAME MACHINE."'], n));
  };
  const dad = { x0: DAD.x, y0: DAD.y, x1: DAD.x + 1, y1: DAD.y + 1, draw(g) { const [x, y] = at(DAD.x + 0.5, DAD.y + 0.5).map(Math.round); Mannequin.draw(g, lookOf(), x, y, DAD.dir, pose()); } };

  // ---- 1989 ----
  const carton = solid(BX, BY, 1, 1, 34, g => {
    box(g, BX + 0.06, BY + 0.1, BX + 0.94, BY + 0.9, 0, 18, { top: '#6a4a2c', x: '#8a6238', y(p, w, h) { r(p, '#b08450', 0, 0, w, h); r(p, '#d8c8a0', 0, 5, w, 3); r(p, '#5a3a20', 3, 11, 8, 1); r(p, '#5a3a20', 3, 13, 6, 1); } });
    flat(g, BX + 0.14, BY + 0.18, BX + 0.86, BY + 0.82, 17, '#23232e'); for (let i = 0; i < 4; i++) flat(g, BX + 0.2, BY + 0.3 + i * 0.12, BX + 0.8, BY + 0.34 + i * 0.12, 17, '#8a8078');
    flat(g, BX - 0.14, BY + 0.1, BX + 0.06, BY + 0.9, 18, '#c89a60'); flat(g, BX + 0.06, BY - 0.1, BX + 0.94, BY + 0.1, 18, '#c89a60');
    const [x, y] = at(BX + 0.5, BY + 0.5, 20).map(Math.round); for (let i = 0; i < 9; i++) r(g, '#d8d0c0', x - 12 + i * 11 % 25, y - i * 5 % 9, 1, 1);      // dust
  });
  function open(place) { asked = 0; Today.did({ did: 'dusted' }); Sound.hiss(0.5, 0.05); place.cheer('ACHOO! IT\'S A GAME MACHINE! DAD HAD A GAME MACHINE?'); }
  const born = place => { if (Goat.met || !won()) return false; place.meetGoat(6, 0.9, 26, { brings: 'force-field', toward: 0 }); return true; };      // it lands in front of the TV
  const play = facts => place => Cabinet.open(GAME, crowd(facts), () => {
    if (born(place)) Story.card('DAD\'S OLD GAME MACHINE', ['EVERYTHING IN IT WAS A SQUARE.', 'DAD HAD TO SAY WHAT THEY ALL WERE.', '', 'ONE SHOT AT A TIME, THERE WAS A HOLE.', 'AND THEN SOMETHING CAME OUT OF THE TV.']);
  }, { at: AT, free: true, art: Consoles.safari.closeup });

  // ---- 1991 ----
  const CARTRIDGE = 'ckh castle-vacancy';
  function mended(place) {
    asked = 0; cheer = performance.now() + 2500; Today.did({ did: 'mended' }); Inventory.add('extra-screw'); place.receive(['extra-screw'], ALLIN_X + 0.5, 0.9, 22);
    Story.card(Stories.ckh.title, ['WE TOOK IT APART.', 'WE CLEANED IT.', 'WE PUT IT BACK TOGETHER.', '', 'NOTHING IN THERE WAS BROKEN.', 'NOBODY KNOWS WHY IT WORKS NOW.']);
  }
  function tryIt(place, facts) {
    let screwdriver = false;
    Cabinet.open('castle-vacancy', crowd(facts), () => { if (!screwdriver) return; Cabinet.drop(BROKEN); Repair.open(() => mended(place)); }, { at: BROKEN, free: true, art: Consoles.allin.closeup, before: Contact.broken(CARTRIDGE, 'DAD', () => { screwdriver = true; }) });
  }

  const safari = GamesAtHome.machine('safari', undefined, SAFARI_X), allin = GamesAtHome.machine('allin', () => Cartridges.inside('ckh'));
  return {
    begin() { Places.bedroom.enter(4, 4, 1); if (!Goat.met) Places.bedroom.say('CLUNK. CRASH. WHAT IS DAD DOING IN THE GARAGE?'); },
    sleep(place) { if (Goat.met) return false; place.say(knows().dusted ? 'NOT TIRED. THERE IS A BRAIN TO SHOOT.' : 'I CAN\'T SLEEP WITH ALL THAT NOISE. WHAT IS DAD DOING?'); return true; },
    paper: () => !Today.grown('ckh'),                // no computer until they've grown up
    // safari: is it still in its box? allin: 'broken', or 'works', or null when there isn't one yet
    facts: ({ year, you }) => (you.has.safari ? { child: year - you.born < CHILD, safari: you.knows.dusted || you.goat ? 'out' : 'box', allin: !you.has.console ? null : you.knows.mended || year > you.has.console ? 'works' : 'broken' } : null),
    room(facts) {
      const games = facts.allin === 'works' ? GamesAtHome.room({ machine: 'allin', shelf: true }, crowd(facts)) : null;
      return {
        solids: [facts.safari === 'box' ? carton : safari, ...(games ? games.solids : facts.allin ? [allin] : []), ...(facts.child ? [dad] : [])],
        things: [
          facts.safari === 'box' ? { x: BX, y: BY, top: 46, label: 'OPEN', act: open } : { x: SAFARI_X, y: 0, dir: 3, top: 44, get label() { return Cabinet.waiting(AT) ? 'RESUME' : 'PLAY'; }, act: play(facts) },
          ...(games ? games.things : facts.allin ? [{ x: ALLIN_X, y: 0, dir: 3, top: 48, label: 'TURN IT ON', act: place => tryIt(place, facts) }] : []),
          ...(facts.child ? [{ x: DAD.x, y: DAD.y, label: 'ASK', act: ask(facts) }] : []),
        ],
        tv: [5, 6].map(x => ({ x, y: 0, dir: 3, label: 'WATCH', act: place => place.say(facts.safari === 'box' ? 'NOTHING ON BUT STATIC. WHATEVER IS IN THAT BOX HAS TO BE BETTER.' : 'JUST STATIC. THE SAFARI IS ON THE LEFT' + (facts.allin ? ', AND THE ALLIN IS ON THE RIGHT.' : '.')) })),
        wait: () => !Goat.met && (!knows().dusted ? 'LATER. DAD FOUND SOMETHING IN THE GARAGE!' : !won() ? 'LATER. THERE IS A BRAIN TO SHOOT!' : 'LATER. SOMETHING IS IN THE TV.'),
        arrive(place) {
          if (facts.safari === 'box') place.say('"LOOK WHAT WAS IN THE GARAGE! I FORGOT I HAD THIS!"');
          else if (!Goat.met) born(place);
          else if (facts.allin === 'broken') place.say('"LOOK WHAT OUR FRIENDS WERE GOING TO THROW OUT! THEY SAY IT\'S BROKEN."');
        },
      };
    },
  };
})();
