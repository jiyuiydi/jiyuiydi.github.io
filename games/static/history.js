'use strict';
// Everything that changes in town over the years, as the changes themselves. What the town is like in any year is never written down: it's found by
// starting from nothing and making every change up to then, in order. What the player did goes in among them, by the year they did it (today.js).
//
//   History.at(year, deeds, me)   -> the world in that year. see blank() for what's in it. me: which of the cast (cast.js) did those deeds
//   History.eras              the years in which the arcade gets another sign. each is a big change in how people play, and in the news (newspaper.js)
//   History.problems(deeds)   -> changes that couldn't happen, as text, such as moving something that isn't there. dev-assets/check-history.js looks for them
// There is one history, whoever the player is. What the others in the cast did is in CHANGES like everything else, and happens even when the player is one of them.
// To add to history, add to CHANGES. The rules:
//   - A thing keeps its id wherever it goes. Move it. Don't take it away in one place and make another like it somewhere else.
//   - A change only says what's different from then on, never what it looks like. Places paint themselves from the facts (place.js), and don't ask what year it is.
//   - Whatever happens gradually is worked out from a year: how old someone is from when they were born, and how dusty a thing is from when it was moved.
const History = (() => {
  const FIRST = 1970, LAST = 2030;
  const ROOM = { arcade: 11, backRoom: 2, warehouse: 9 };       // how many machines fit in each

  // ---- the kinds of change. each is a function that changes the world w, or throws why it can't ----
  const take = (w, id, from) => { const list = w.rooms[from], n = list.indexOf(id); if (n < 0) throw id + ' is not in ' + from; list.splice(n, 1); };
  const put = (w, id, to) => { if (w.rooms[to].length >= ROOM[to]) throw 'no room for ' + id + ' in ' + to; w.rooms[to].push(id); w.things[id] = { since: w.year }; };
  const arrive = (ids, to) => w => { for (const id of ids) { if (w.things[id]) throw id + ' is here already'; put(w, id, to); } };
  const move = (ids, from, to) => w => { for (const id of ids) { take(w, id, from); put(w, id, to); } };
  const building = (w, name) => { if (!w.buildings[name]) throw 'there is no ' + name; return w.buildings[name]; };
  const build = (name, use, sign) => w => { if (w.buildings[name]) throw name + ' is built already'; w.buildings[name] = { use, sign }; };
  const rename = (name, sign) => w => { building(w, name).sign = sign; };                    // a / in a sign starts a new line
  const become = (name, use, sign) => w => { if (building(w, name).use === use) throw name + ' is a ' + use + ' already'; Object.assign(w.buildings[name], { use, sign, since: w.year }); };

  const stocks = (name, what) => w => { building(w, name).stock = what; };                   // what a store sells from then on

  const owns = (name, id) => w => { if (id && !w.cast[id]) throw 'nobody is called ' + id; building(w, name).owner = id; };      // one of the cast has it now, or null for nobody

  const drop = (id, place, x, y) => w => { if (w.quarters[id]) throw 'the ' + id + ' quarter is there already'; w.quarters[id] = { place, x, y }; };      // someone loses a quarter, on that tile

  // Cartridges for the game machines, see cartridges.js. each is somewhere, always: { place, at }. a machine only holds one, so whatever was in it goes on the shelf
  const lay = (w, id, place, at) => { for (const it of Object.values(w.cartridges)) if (place === 'console' && it.place === 'console' && it.at === at) it.place = 'shelf'; Object.assign(w.cartridges[id], { place, at }); };
  const collects = (id, console) => w => { if (w.cast[id].machine !== console) throw id + ' has nothing to play those on'; w.cast[id].collects[console] = w.year; };      // from now on they get every game for it, the year it comes out
  const release = (game, console, ...others) => w => {         // a new game is out. others: who else in town bought it, by their initials
    for (const who of [...Object.keys(w.cast).filter(id => w.cast[id].collects[console]), ...others]) { const id = who + ' ' + game; if (w.cartridges[id]) throw game + ' is out already'; w.cartridges[id] = { game, console, owner: who, since: w.year }; lay(w, id, 'shelf', who); }
  };

  const gets = (id, what) => w => { if (!w.cast[id]) throw 'nobody is called ' + id; if (w.cast[id].has[what]) throw id + ' has a ' + what + ' already'; w.cast[id].has[what] = w.year; };      // someone at their house brings one home

  const brings = (id, console) => w => { gets(id, 'console')(w); w.cast[id].machine = console; };      // a game machine, one of Consoles. for now everyone has one at most, other than an old Safari, which is in has.safari

  const comesWith = (id, game, since) => w => { const console = w.cast[id].machine, it = id + ' ' + game; w.cartridges[it] = { game, console, owner: id, since }; lay(w, it, 'console', id); };      // and there was a game in it. since: the year that came out

  // The machines, by their ids in stock.js. These are all here from the start for now, whatever year their real games are from. LATER ones come in when theirs did
  const CABINETS = ['manga-man', 'orange', 'breadline', 'teal', 'vague', 'yellow'], PCS = ['vague-pc', 'start-crap-pc'], LATER = ['pie-guy'];

  const CHANGES = [
    [1970, 'pinball and other machines, from before video games', build('arcade', 'arcade', 'PENNY/ARCADE'), arrive(CABINETS, 'arcade'), arrive(PCS, 'backRoom'), build('gameStore', 'empty shop', 'FOR/RENT')],
    [1970, 'pockets have holes', drop('bed', 'bedroom', 0, 1), drop('home', 'residential', 18, 10), drop('main', 'mainStreet', 12, 26), drop('arcade', 'arcade', 14, 11), drop('warehouse', 'warehouse', 0, 9)],
    [1971, 'Computer Space, the first arcade video game that was sold', rename('arcade', 'VIDEO/ARCADE')],
    [1980, 'Pac-Man. everyone knows what an arcade is now', rename('arcade', 'ARCADE'), arrive(LATER, 'arcade')],
    [1980, 'the Atari has Space Invaders, and everyone wants one at home', become('gameStore', 'game store', 'VIDEO/GAMES'), stocks('gameStore', 'safari')],
    [1983, 'far too many games, and nobody can send them back', stocks('gameStore', 'bargains')],
    [1984, 'after the crash of 1983', move([...CABINETS, ...LATER], 'arcade', 'warehouse'), move(PCS, 'backRoom', 'warehouse'), become('arcade', 'clothing store', 'CLOTHING/STORE'), become('gameStore', 'empty shop', 'FOR/RENT')],
    [1986, 'the NES is in stores all over America, and nobody calls it a video game', become('gameStore', 'game store', 'HOME/SYSTEMS'), stocks('gameStore', 'systems')],      // the sign is careful too
    [1986, 'a game machine comes home to GLN. nobody there knew that the games are sold separately', brings('gln', 'master-plan')],
    [1986, 'RAT gets the other kind, and from now on every game for it', brings('rat', 'allin'), collects('rat', 'allin')],
    [1987, 'Castlevania comes to America', release('castle-vacancy', 'allin', 'ZOE', 'PIP', 'SAL')],
    [1989, 'CKH\'s dad finds his old Safari in the garage', gets('ckh', 'safari')],
    [1991, 'friends of the family were going to throw out their broken NES, and CKH\'s dad brings it home', brings('ckh', 'allin'), comesWith('ckh', 'castle-vacancy', 1987)],
    [1991, 'KOF has bought the machines, and opens again. Street Fighter II brings the crowds back', become('arcade', 'arcade', 'SUPER/ARCADE'), owns('arcade', 'kof'), move([...CABINETS, ...LATER], 'warehouse', 'arcade'), arrive(['pavement-puncher', 'pavement-puncher-2', 'pavement-puncher-3', 'pavement-puncher-4'], 'arcade'), move(PCS, 'warehouse', 'backRoom'), become('gameStore', 'empty shop', 'FOR/RENT')],
    [1994, 'the first ones open', rename('arcade', 'INTERNET/CAFE')],
    [1999, 'StarCraft and Counter-Strike, on a row of PCs', rename('arcade', 'LAN/CENTER')],
    [2008, 'everyone has fast internet at home', rename('arcade', 'FOR/RENT'), owns('arcade', null)],
    [2010, 'the old cabinets come back, all you can play. Galloping Ghost opens near Chicago', rename('arcade', 'RETRO/ARCADE')],
    [2017, 'headsets are too expensive for most homes', rename('arcade', 'VR/ARCADE')],
    [2020, 'the pandemic', rename('arcade', 'CLOSED')],
    [2022, 'old PCs, consoles, cabinets, and homebrew, all there to be played. the MADE in Oakland reopens', rename('arcade', 'GAME/ARCHIVE')],
    [2030, 'the end, for now', rename('arcade', 'MAUSOLEUM')],
  ];

  // ---- what the player can do: { did, year, ... }. those in ONCE only happen the first time ----
  const DEEDS = {
    goat: w => { w.you.goat = true; },                         // met GOAT
    keep(w, { id, page }) {                                    // found a memento, or another page for one
      let it = w.you.kept.find(k => k.id === id);
      if (!it) w.you.kept.push(it = { id, pages: [] });
      if (page !== undefined) it.pages.push(page);
    },
    score(w, deed) { const best = w.you.scores[deed.id]; if (!best || deed.score > best.score) w.you.scores[deed.id] = deed; },
    guess() { },                                               // knew what a game was really about. that stays in the player's head, whatever year it is
    quarter(w, { id }) { if (w.quarters[id]) { delete w.quarters[id]; w.you.quarters++; } },      // picked one up
    spend(w) { if (w.you.quarters) w.you.quarters--; },        // played on a cabinet. going back and spending them sooner can leave none for this
    cartridge(w, { id, place, at }) { const it = w.cartridges[id]; if (!it) return; lay(w, id, place === 'console' && w.cast[at] && w.cast[at].machine !== it.console ? 'bag' : place, at); if (at === w.cartridges[id].owner) delete w.you.borrowed[id]; },      // put one somewhere else, or gave it back
    borrow(w, { id }) { if (!w.cartridges[id]) return; lay(w, id, 'bag', w.me); w.you.borrowed[id] = w.year; },
    lend(w, { id, game, to, pay }) { if (!w.cartridges[id]) return; lay(w, id, 'bag', to); w.you.loans.push({ game, to, year: w.year }); w.you.quarters += pay; },      // someone borrowed one, and paid for it. to: one of the cast, or the initials of anyone else
    gone: w => { w.you.knows.gone = true; },                   // walked in, and the arcade was a clothing store
    asked: w => { w.you.knows.asked = true; },                 // heard where the machines went
    found: w => { w.you.knows.found = true; },                 // and there they were
    read: w => { w.you.knows.read = true; },                   // GLN saw the Master Plan in a magazine
    wished: w => { w.you.knows.wished = true; },               // and asked for one
    slept: w => { w.you.knows.slept = true; },                 // and went to bed, and in the morning it was there
    strolled: w => { w.you.knows.strolled = true; },           // had a look around the main street
    bored: w => { w.you.knows.bored = true; },                 // and GOAT thought that they should sleep until there's more to do
    opened: w => { w.you.knows.opened = w.year; },             // GLN unwrapped the game machine, that year
    told: w => { w.you.knows.told = true; },                   // and told the parents there isn't one
    searched: w => { w.you.knows.searched = true; },           // and looked in the box for a game
    dusted: w => { w.you.knows.dusted = true; },               // CKH got the Safari out of its box
    mended: w => { w.you.knows.mended = true; },               // and took the broken game machine apart, and put it back together
  };
  const ONCE = ['goat', 'guess', 'quarter', 'gone', 'asked', 'found', 'read', 'wished', 'slept', 'opened', 'searched', 'told', 'strolled', 'bored', 'dusted', 'mended'];

  const blank = me => {
    const cast = {};                                           // id -> what's true of each of them. it's the same for everyone, but only the player's deeds change it so far
    for (const [id, { born }] of Object.entries(Cast)) cast[id] = { born, quarters: 0, loans: [], borrowed: {}, goat: false, kept: [], scores: {}, knows: {}, has: {}, machine: null, collects: {} };      // machine: which of Consoles they have. collects: the game machines they get every game for, and since when. has: what they got, and the year. loans: the games they've lent, as [{ game, to, year }]. borrowed: whose games they have, as cartridge -> the year they got it. kept: [{ id, pages }]. scores: id -> the deed that was their best
    return {
      year: FIRST, me, cast, you: cast[me],                      // me: which of them the player is
      buildings: {},                                             // name -> { use, sign, since, owner, stock }. since: the year it became that. stock: what a store sells
      rooms: { arcade: [], backRoom: [], warehouse: [] },        // the ids of the machines in each, in the order they came in
      quarters: {},                                              // id -> { place, x, y }, those lying on the ground
      cartridges: {},                                            // id -> { game, console, owner, since, place, at }, see cartridges.js
      things: {},                                                // id -> { since }, the year it was put where it is
    };
  };
  const inOrder = deeds => deeds.slice().sort((a, b) => a.year - b.year);      // those from the same year stay in the order they were done

  function replay(year, deeds, me, problems) {
    const w = blank(me), mine = inOrder(deeds);
    const attempt = (what, change) => { try { change(w); } catch (e) { problems.push(w.year + ', ' + what + ': ' + (e.message || e)); } };
    let next = 0;
    for (w.year = FIRST; w.year <= year; w.year++) {
      for (const [at, why, ...changes] of CHANGES) if (at === w.year) changes.forEach(c => attempt(why, c));
      for (; next < mine.length && mine[next].year <= w.year; next++) { const deed = mine[next]; attempt(deed.did, w => DEEDS[deed.did](w, deed)); }      // the town goes first
    }
    w.year = year;
    return w;
  }
  const signs = []; for (let y = FIRST; y <= LAST; y++) signs.push(replay(y, [], Object.keys(Cast)[0], []).buildings.arcade.sign);
  const eras = signs.map((s, n) => (n && s !== signs[n - 1] ? FIRST + n : 0)).filter(Boolean);
  return {
    FIRST, LAST, eras, DEEDS, ONCE, inOrder,
    at: (year, deeds = [], me = Object.keys(Cast)[0]) => replay(year, deeds, me, []),
    problems(deeds = [], me = Object.keys(Cast)[0]) {
      const list = CHANGES.filter(([at], n) => at < FIRST || at > LAST || n && at < CHANGES[n - 1][0]).map(([at, why]) => at + ', ' + why + ': is out of order');
      replay(LAST, deeds, me, list);
      return list;
    },
  };
})();
