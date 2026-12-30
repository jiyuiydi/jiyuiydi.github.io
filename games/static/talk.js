'use strict';
// Talking to people. The primary button calls the nearest one over (place.js and People.call), and then there's a conversation: they say something, and the
// player picks what to ask. Everything they say about games follows from what's true: what was in the arcade and when, how old they are, their taste
// (popularity.js), their high scores, and whose cartridge is where (cartridges.js). So asking twice in the same year gets the same answer.
//
//   Talk.open(who, done, hound)    who: one of People.everyone, or someone who stays put, from staff in a place: { look, adult, greet()?, story? }
//                           greet: what they say first. story: pages, in place of one from STORIES. done(): called when it's over
//                           hound: true if they came to the player, because they want their game back
//   Talk.due(who)           a game of theirs that the player has had for too long, or null. then they come and ask (place.js)
//   Talk.tired(who)         the player got away from them, so they rest a moment
//   Talk.key(who)           what they're called in history: the id of one of the cast, or else their initials
//   Talk.played(who), want(who), story(who)    what's behind the answers, and tellPlayed(who), tellWant(who): the answers
//
// Lending: someone who wants a game for a machine at home pays quarters to borrow the player's own, once for each game. It stays with them until they're asked
// for it back, even for years. A loan is a deed (lend, in history.js), and the game is in their bag, so it can't be anywhere else.
// Borrowing: some people have games of their own, and lend them for nothing. After a while they want them back. Whoever sees the player outside then comes
// running, and asks more often every time.
// Nobody says the name of a real game. The stories are made up, except that those of the cast say what the titles in story.js do, and nothing more.
const Talk = (() => {
  const { FIRST } = Today, KID = 6, ENOUGH = 60, HEARD = 1;      // HEARD: how popular a game has to be for people to ask for it. KID: how many years back an extra kid remembers. ENOUGH: seconds somebody keeps a game before they'll give it back in the same year
  const key = who => who.id || who.look.initials, name = who => who.look.initials, luck = (who, text) => Scores.luck(name(who) + ' ' + text), and = list => (list.length < 3 ? list.join(' AND ') : list.slice(0, -1).join(', ') + ', AND ' + list[list.length - 1]);
  const plural = n => n + (n === 1 ? ' QUARTER' : ' QUARTERS'), titleOf = game => Games[game].title;

  // ---- what they've played ----
  // The machines, as one entry for each game: { key, name, genre, popularity }
  const machines = {};
  for (const [id, it] of Object.entries(Stock)) { const game = Games[it.game], k = it.game || id; machines[k] = { key: k, name: game ? game.title : it.name, genre: (game || it).genre, popularity: (game || it).popularity }; }
  const open = {};                                   // year -> the games people could play in the arcade then. it's the same whoever the player is
  function playable(year) {
    if (!open[year]) { const w = History.at(year); open[year] = w.buildings.arcade.use === 'arcade' ? [...new Set([...w.rooms.arcade, ...w.rooms.backRoom].map(id => Stock[id].game || id))] : []; }
    return open[year];
  }
  const pull = (who, it, year) => Popularity.of(it.popularity, year) * Popularity.interest(who, it.genre) * (((who.ways || {}).plays || {})[it.key] || 1);
  const since = who => Math.max(FIRST, who.id ? Cast[who.id].born + 4 : who.adult ? FIRST : Today.year - KID);
  // The machines someone has played, those they liked best first, as [{ key, name, score }]
  function played(who) {
    const best = {};
    for (let y = since(who); y <= Today.year; y++) for (const k of playable(y)) best[k] = Math.max(best[k] || 0, pull(who, machines[k], y));
    return Object.keys(best).filter(k => best[k] >= 2).sort((a, b) => best[b] - best[a]).slice(0, 3).map(k => ({ ...machines[k], score: Scores.of(k, name(who)) }));
  }
  const loans = who => Today.world.you.loans.filter(l => l.to === key(who)), all = () => Object.keys(Today.world.cartridges), get = id => Today.world.cartridges[id];
  const holding = who => all().find(id => get(id).owner === Save.me && get(id).place === 'bag' && get(id).at === key(who)) || null;      // the player's game that they have right now
  const owned = who => all().filter(id => get(id).owner === key(who)), theirs = who => owned(who).filter(id => get(id).place === 'shelf' && get(id).at === key(who));      // theirs: those they have right now

  const machineOf = id => Today.world.cast[id].machine;      // which of Consoles that one of the cast has, or null

  function tellPlayed(who) {
    const list = played(who), lent = [...new Set(loans(who).map(l => l.game))], own = theirs(who).map(id => get(id).game), pages = [];
    if (list.length) {
      const top = list.find(it => it.score) || list[0], first = top.score && Scores.best(top.key).look.initials === name(who);
      pages.push(['MOSTLY ', 'LOTS OF ', 'YOU MEAN BESIDES HOMEWORK? '][Math.floor(luck(who, 'mostly') * (who.adult ? 2 : 3))] + and(list.map(it => it.name)) + '.');
      if (top.score) pages.push(first ? 'I HAVE THE TOP SCORE ON ' + top.name + '. ' + top.score + '. GO ON, TRY TO BEAT IT.' : 'MY BEST ON ' + top.name + ' IS ' + top.score + '. DON\'T LAUGH.');
    } else if (!lent.length && !own.length) pages.push(!playable(Today.year).length ? (who.adult ? 'NOTHING LATELY. THERE\'S NO ARCADE.' : 'NOTHING! THERE\'S NO ARCADE. IT ISN\'T FAIR.') : Today.year < 1973 ? 'JUST PINBALL SO FAR. ARE THERE OTHER KINDS?' : 'NOT MUCH YET. MOSTLY I WATCH.');
    if (own.length) pages.push('AT HOME I HAVE ' + and(own.slice(0, 3).map(titleOf)) + (own.length > 3 ? ', AND MORE.' : '.'));
    if (lent.length) pages.push('AND ' + and(lent.slice(-3).map(titleOf)) + ', THANKS TO YOU.');
    return pages;
  }

  // ---- what they want to play ----
  // One game a year, as { cartridge: true, key, name } or a machine, or null when there's nothing they've heard of. Popular ones come up more often, and new cartridges most of all
  function want(who) {
    const year = Today.year, had = [...loans(who).map(l => l.game), ...owned(who).map(id => get(id).game)], out = [...new Set(all().map(id => get(id).game))].filter(g => !had.includes(g));
    const list = [
      ...out.map(g => ({ key: g, name: titleOf(g), genre: Games[g].genre, popularity: Games[g].popularity, cartridge: true })).map(it => [it, pull(who, it, year) * 4]),
      ...Object.values(machines).map(it => [it, pull(who, it, year)]),
    ].filter(([it]) => Popularity.of(it.popularity, year) >= HEARD);
    if (!list.length) return null;
    let n = luck(who, 'wants ' + year) * list.reduce((s, [, p]) => s + p, 0);
    return (list.find(([, p]) => (n -= p) < 0) || list[0])[0];
  }
  const price = (who, game) => 1 + (Popularity.of(Games[game].popularity, Today.year) >= 3 ? 1 : 0) + (who.adult ? 1 : 0);      // more while it's a hit, and grown-ups have more to spend
  function tellWant(who) {                           // -> { pages, offer }, offer: { id, pay } if the player has it along
    const mine = holding(who);
    if (mine) return { pages: ['NOTHING ELSE! I\'M STILL PLAYING YOUR ' + Cartridges.title(mine) + '.'] };
    const it = want(who);
    if (!it) return { pages: ['SOMETHING THAT ISN\'T PINBALL. I DON\'T KNOW WHAT YET. I\'LL KNOW WHEN I SEE IT.'] };
    if (!it.cartridge) {
      const here = playable(Today.year).includes(it.key);
      return { pages: [it.name + '. ' + (here ? ['I\'M SAVING UP MY QUARTERS.', 'I\'M GOING BACK AS SOON AS I CAN.', 'I ALMOST HAVE THE HANG OF IT.'][Math.floor(luck(who, 'here' + Today.year) * 3)] : 'BUT THE ARCADE IS CLOSED, AND NOBODY KNOWS WHERE THE MACHINES WENT.')] };
    }
    const id = all().find(c => get(c).game === it.key && get(c).owner === Save.me), kind = get(all().find(c => get(c).game === it.key)).console, { a } = Consoles[kind];
    const pages = [it.name + '! ' + (who.id && machineOf(who.id) === kind ? 'I HAVE ' + a + ', AND NEVER ENOUGH GAMES.' : who.adult ? 'I HAVE ' + a + ' AT HOME, AND NOTHING GOOD TO PLAY ON IT.' : 'MY COUSIN HAS ' + a + ', AND NOT ONE GOOD GAME.')];
    if (!id) return { pages: [...pages, 'DO YOU HAVE IT? NO? OH WELL.'] };
    const { place, at } = get(id), pay = price(who, it.key);
    if (place === 'bag' && at === Save.me) return { pages: [...pages, 'WAIT, YOU HAVE IT WITH YOU? CAN I BORROW IT? I\'LL GIVE YOU ' + plural(pay) + '!'], offer: { id, pay } };
    return { pages: [...pages, 'YOU HAVE IT ' + (place === 'bag' ? 'TOO? OH, ' + at.toUpperCase() + ' HAS IT NOW. ASK ME AFTER.' : 'AT HOME? BRING IT! I\'LL GIVE YOU ' + plural(pay) + ' TO BORROW IT.')] };
  }

  // ---- lending ----
  const lentAt = {};                                 // cartridge -> when it was lent, on this page. it isn't saved, and then it's been long enough
  function lend(who, { id, pay }) {
    Today.did({ did: 'lend', id, game: get(id).game, to: key(who), pay }); lentAt[id] = { at: People.time, year: Today.year };
    for (let n = 0; n < pay; n++) setTimeout(() => { Sound.tone(1320, 1320, 0.08, 0.04); Sound.tone(1760, 1760, 0.25, 0.03); }, n * 160);
    return ['YES! THANK YOU! I\'LL TAKE GOOD CARE OF IT.'];
  }
  function takeBack(who, id) {
    const lent = lentAt[id], title = Cartridges.title(id);
    if (lent && lent.year === Today.year && People.time - lent.at < ENOUGH) return ['ALREADY? I ONLY JUST GOT IT! A LITTLE LONGER, PLEASE?'];
    Cartridges.move(id, 'bag'); Inventory.hand = id; Inventory.landed(); Sound.tone(260, 520, 0.12, 0.05);
    return [['OK, OK. HERE. I ALMOST FINISHED IT.', 'HERE. IT WAS EVEN BETTER THAN I THOUGHT.', 'AW. ' + title + ' WAS THE BEST PART OF MY WEEK.', 'HERE. DON\'T LOOK AT MY SAVED GAME. IT\'S EMBARRASSING.'][Math.floor(luck(who, 'back ' + id) * 4)]];
  }

  // ---- borrowing ----
  const PATIENCE = 180, AGAIN = [120, 90, 60, 45];   // seconds until someone wants their game back, and until they ask again, each time. by the next year they want it at once
  const BREATH = 25;                                 // and when the player got away
  const nagging = {};                                // cartridge -> { next, times }: when they'll ask next, and how often they have. it isn't saved, so after a while away they start out polite
  const has = who => owned(who).find(id => id in Today.world.you.borrowed) || null, years = id => Today.year - Today.world.you.borrowed[id];      // has: the one of theirs that the player has
  function due(who) {
    const id = has(who); if (!id) return null;
    const it = nagging[id] || (nagging[id] = { next: People.time + (years(id) ? 0 : PATIENCE), times: 0, year: Today.year });
    if (it.year < Today.year) Object.assign(it, { next: 0, year: Today.year });
    return People.time >= it.next ? id : null;
  }
  const tired = who => { if (nagging[has(who)]) nagging[has(who)].next = People.time + BREATH; };
  function borrow(who, id) {
    Today.did({ did: 'borrow', id }); delete nagging[id]; due(who); Inventory.hand = id; Inventory.landed(); Sound.tone(260, 520, 0.12, 0.05);
    return [['OK. BUT I WANT IT BACK!', 'SURE! TELL ME HOW FAR YOU GET.', 'HERE. BE CAREFUL WITH IT, OK?', 'OK. DON\'T LEND IT TO ANYONE ELSE.'][Math.floor(luck(who, 'lends') * 4)]];
  }
  function tellBorrow(who) {                         // -> { pages, offer }, offer: the ids to choose from
    if (has(who)) return { pages: ['YOU ALREADY HAVE MY ' + Cartridges.title(has(who)) + '! ONE AT A TIME.'] };
    const mine = all().filter(id => get(id).owner === Save.me && get(id).at === Save.me).map(id => get(id).game), list = theirs(who), mineIs = Today.world.you.machine, fits = list.filter(id => get(id).console === mineIs), offer = fits.filter(id => !mine.includes(get(id).game)), names = and(list.map(Cartridges.title));
    if (!list.length) return { pages: [who.id && machineOf(who.id) ? 'I HAVE ' + Consoles[machineOf(who.id)].a + ', BUT I DON\'T HAVE ANY GAMES. I KNOW. I KNOW.' : ['I DON\'T HAVE ANY. I WAS GOING TO ASK YOU.', 'NO. I WISH!', 'I ONLY HAVE A DECK OF CARDS, AND IT\'S MISSING A SEVEN.'][Math.floor(luck(who, 'nothing') * 3)]] };
    if (!fits.length) {                              // what now? there's one that everybody plays on (places/friend.js)
      const { a } = Consoles[get(list[0]).console], host = Friend.host();
      return { pages: ['I HAVE ' + names + '. BUT ' + (mineIs ? 'THAT\'S FOR ' + a + ', AND YOU HAVE ' + Consoles[mineIs].a + '. WRONG MACHINE!' : 'DO YOU HAVE ' + a + ' TO PLAY IT ON? NO? THEN IT\'S JUST A BOX.'),
        ...(!host ? [] : [who.hosting ? 'BUT YOU\'RE ALREADY HERE. GO AHEAD AND PLAY!' : who.id === host ? 'COME OVER AND PLAY IT AT MY HOUSE! JUST KNOCK.' : 'GO AND KNOCK AT ' + Cast[host].initials + '\'S HOUSE. EVERYBODY PLAYS THERE.'])] };
    }
    if (!offer.length) return { pages: ['I HAVE ' + names + '. BUT SO DO YOU!'] };
    return { pages: ['YOU CAN BORROW ' + (offer.length > 1 ? 'ONE OF THESE.' : 'THIS ONE.')], offer };
  }
  function giveBack(who, id) {
    const late = years(id) > 0 || (nagging[id] || {}).times > 1;
    Cabinet.drop(GamesAtHome.seat()); Cartridges.move(id, 'shelf', key(who)); delete nagging[id]; Sound.tone(300, 180, 0.12, 0.05);
    return [late ? ['FINALLY! I ALMOST FORGOT WHAT IT LOOKS LIKE.', 'FINALLY! HELLO, ' + Cartridges.title(id) + '. DID YOU MISS ME?'][Math.floor(luck(who, 'late') * 2)] : 'THANKS! DID YOU LIKE IT? I LIKE IT.'];
  }
  function demand(who, id) {                         // what they say when they've caught the player
    const it = nagging[id], n = it.times++, name = Cartridges.title(id), gone = years(id);
    it.next = People.time + AGAIN[Math.min(n, AGAIN.length - 1)];
    if (gone && !n) return 'YOU STILL HAVE MY ' + name + '! IT\'S BEEN ' + (gone > 1 ? gone + ' YEARS!' : 'A YEAR!');
    return ['HEY! ARE YOU DONE WITH MY ' + name + '? I KIND OF WANT IT BACK.', 'THERE YOU ARE! DO YOU HAVE MY ' + name + '?', 'YOU SAID THAT LAST TIME! WHERE IS MY ' + name + '?', 'I HAD A DREAM ABOUT MY ' + name + '. YOU WERE IN IT. YOU DIDN\'T GIVE IT BACK.'][n] || ['MY GAME. MY GAME. MY GAME. MY GAME.', 'GUESS WHAT I\'M GOING TO ASK YOU.', 'I CAN RUN ALL DAY, YOU KNOW.'][n % 3];
  }
  const wait = (who, id) => ['OK. BUT SOON, OK?', 'YOU PROMISE? OK. A LITTLE LONGER.', 'FINE. I\'LL BE WATCHING.', who.adult ? 'I\'M WRITING THIS DOWN.' : 'I\'M TELLING MY MOM.'][Math.min(3, nagging[id].times - 1)];

  // ---- how it all started for them ----
  // [from, to, ...pages]: the years in which it can have happened. For kids that was lately, and for grown-ups it was long ago. All of these are made up
  const STORIES = [
    [1940, 1968, 'AT THE FAIR THERE WAS A MACHINE WITH A TIN BEAR. YOU POINTED A LIGHT AT IT, AND IT STOOD UP AND ROARED.', 'I CAME BACK EVERY DAY UNTIL THE FAIR LEFT. I THINK THE BEAR KNEW ME.'],
    [1940, 1974, 'WE HAD A BOARD, SOME BEANS, AND RULES THAT MY BROTHER KEPT CHANGING.', 'THAT\'S WHY I LIKE MACHINES. THEY DON\'T CHANGE THE RULES.'],
    [1950, 1979, 'MY UNCLE FIXED PINBALL MACHINES. I GOT TO TEST THEM, WITH THE GLASS OFF.', 'I KNEW HOW TO NUDGE BEFORE I KNEW HOW TO RIDE A BIKE.'],
    [1955, 1983, 'I FOLLOWED A NOISE DOWN THE STREET, AND IT WAS THE ARCADE. I DIDN\'T HAVE A QUARTER, SO I WATCHED UNTIL IT GOT DARK.', 'WATCHING COUNTS.'],
    [1960, 1985, 'THERE WAS ONE MACHINE AT THE LAUNDROMAT. MY MOM NEVER FOUND OUT WHY I LOVED LAUNDRY DAY.', 'WE HAD VERY CLEAN SOCKS.'],
    [1971, 1983, 'I SAVED MY LUNCH MONEY FOR A WEEK. IT LASTED NINE MINUTES.', 'BEST LUNCH I EVER HAD.'],
    [1973, 1985, 'MY GRANDPA BOUGHT A BOX WITH TWO KNOBS. IT KNEW ONE GAME: TWO LINES AND A DOT. HE BEAT ME EVERY SUNDAY FOR A YEAR.', 'THEN ONE SUNDAY HE LET ME WIN. I COULD TELL. I DIDN\'T SAY ANYTHING.'],
    [1978, 1989, 'I COPIED A GAME OUT OF A MAGAZINE, ONE LINE AT A TIME. IT TOOK ALL WEEKEND, AND IT DIDN\'T WORK.', 'I HAD TYPED ONE ZERO AS THE LETTER O. NOW I CHECK EVERYTHING TWICE.'],
    [1980, 1992, 'MY SISTER DREW MAPS OF EVERY GAME WE HAD. I WALKED INTO THE WALLS, AND SHE WROTE THEM DOWN.', 'WE STILL HAVE THE BINDER.'],
    [1984, 1990, 'WHEN THE ARCADE CLOSED, I MADE ONE OUT OF CARDBOARD. MY FRIENDS PUSHED THE PAPER BUTTONS, AND I DID THE NOISES.', 'I CHARGED A PENNY. I MADE SIX CENTS.'],
    [1985, 1997, 'MY COUSIN SAID THERE WAS A SECRET LEVEL, IF YOU JUMPED A HUNDRED TIMES. I JUMPED A HUNDRED TIMES.', 'THERE WAS NO SECRET LEVEL. THERE WAS A VERY HAPPY COUSIN.'],
    [1985, 1998, 'WE COULD NEVER GET ONE GAME TO START, SO WE EACH HAD OUR OWN TRICK. MINE WAS SAYING PLEASE.', 'IT WORKED AS OFTEN AS THE OTHERS.'],
    [1987, 2000, 'I LEFT A GAME PAUSED FOR THREE DAYS, BECAUSE THERE WAS NO WAY TO SAVE IT. I PUT A SIGN ON IT.', 'THEN SOMEBODY VACUUMED.'],
    [1989, 2002, 'I PLAYED IN THE BACK SEAT AT NIGHT. I COULD ONLY SEE THE SCREEN WHEN WE PASSED A STREET LIGHT.', 'SO I LEARNED TO PLAN AHEAD.'],
    [1991, 1999, 'I PUT MY QUARTER ON THE GLASS, AND WAITED BEHIND SEVEN BIG KIDS. THEN I LOST IN NINE SECONDS.', 'ONE OF THEM SAID, "GOOD TRY." I WAS BACK THE NEXT DAY.'],
    [1992, 2004, 'THE LIBRARY HAD ONE COMPUTER WITH A GAME ON IT. YOU GOT FIFTEEN MINUTES.', 'THE LIBRARIAN HAD THE TOP SCORE. NOBODY EVER SAW IT HAPPEN.'],
    [1996, 2008, 'WE CARRIED FOUR COMPUTERS DOWN INTO ONE BASEMENT. IT TOOK ALL NIGHT TO MAKE THEM TALK TO EACH OTHER.', 'THEN WE PLAYED FOR TEN MINUTES, AND THE SUN CAME UP. BEST NIGHT EVER.'],
    [2000, 2013, 'I MADE A FRIEND IN A GAME WHO LIVES ACROSS THE OCEAN. WE WENT FISHING IN A RIVER THAT ISN\'T THERE.', 'WE NEVER CAUGHT MUCH. WE JUST TALKED.'],
    [2006, 2015, 'MY GRANDMA TRIED BOWLING IN THE LIVING ROOM. SHE LET GO OF THE CONTROLLER, AND IT WENT THROUGH A LAMP.', 'IT WAS A STRIKE.'],
    [2008, 2024, 'I LEARNED ON MY MOM\'S PHONE, IN THE WAITING ROOM AT THE DENTIST.', 'I\'M THE ONLY ONE I KNOW WHO LIKES THE DENTIST.'],
    [2008, 2030, 'MY DAD FOUND HIS OLD GAME MACHINE IN THE ATTIC, AND SAID HE\'D SHOW ME HOW IT\'S DONE.', 'HE FELL IN THE FIRST HOLE. I\'VE NEVER SEEN HIM SO HAPPY.'],
    [2011, 2030, 'I BUILT A HOUSE OUT OF BLOCKS WITH MY BEST FRIEND. THEN THEY MOVED AWAY.', 'THE HOUSE IS STILL THERE, SO THAT\'S WHERE WE MEET.'],
    [2016, 2030, 'I PUT ON THE GOGGLES, AND THERE WAS A WHALE. IT SWAM RIGHT OVER ME.', 'I SAID, "EXCUSE ME." TO A WHALE.'],
    [2020, 2030, 'NOBODY COULD GO OUT, SO WE HAD MY BIRTHDAY PARTY INSIDE A GAME. MY WHOLE CLASS CAME.', 'THE CAKE WAS A CUBE. IT WAS A GREAT CAKE.'],
  ];
  function deal() {                                  // everyone gets a different one, as long as there are enough. initials -> story
    const given = new Map(), used = new Set(), y = Today.year;
    for (const it of [...Mannequin.kids.map(look => ({ look })), ...Mannequin.adults.map(look => ({ look, adult: true }))]) {
      const [a, b] = it.adult ? [y - 30, y - 8] : [y - 5, y], fit = STORIES.filter(([from, to]) => from <= b && to >= a).sort((p, q) => luck(it, p[2]) - luck(it, q[2])), story = fit.find(s => !used.has(s)) || fit[0];
      used.add(story); given.set(it.look.initials, story.slice(2));
    }
    return given;
  }
  const CAST = {                                     // no more than their own story in this game says, see story.js
    rat: () => ['I WENT TO THE ARCADE ONE TIME WHEN I WAS LITTLE.', 'THAT WAS IT. THAT\'S THE STORY. I NEVER REALLY LEFT.'],
    kof: () => (Today.world.buildings.arcade.owner === 'kof' ? ['THE ARCADE CLOSED, AND I COULDN\'T STAND THE QUIET. SO I BOUGHT ALL THE MACHINES.', 'I DON\'T HAVE ANY MONEY NOW. BUT LISTEN TO THAT!'] : ['I LIVE RIGHT UPSTAIRS. I CAN TELL THE GAMES APART THROUGH THE FLOOR.']),
    ckh: () => (!machineOf('ckh') ? ['MY DAD FOUND HIS OLD GAME MACHINE IN THE GARAGE. EVERYTHING IN IT IS A SQUARE.', 'I LOVE IT.'] : ['SOMEBODY GAVE US THEIR OLD GAME MACHINE, BECAUSE IT WAS BROKEN.', 'WELL, THEY THOUGHT IT WAS BROKEN.']),
    gln: () => ['I GOT A MASTER PLAN, AND NO GAMES. NOBODY KNEW THAT THEY\'RE EXTRA.', 'BUT THERE\'S ONE INSIDE! TAKE OUT ANY GAME, AND TURN IT ON. WHILE THE NAME IS ON THE SCREEN, HOLD UP, AND PRESS 1 AND 2 TOGETHER.', 'I DIDN\'T TELL YOU THAT.'],
  };
  const story = who => who.story || (who.id ? (Today.year < Stories[who.id].year ? ['I DON\'T THINK I HAVE ONE YET. ASK ME WHEN I\'M OLDER.'] : CAST[who.id]()) : deal().get(name(who)));

  function greeting(who) {
    if (who.greet) return who.greet();
    const mine = holding(who), pick = list => list[Math.floor(Math.random() * list.length)];
    if (mine) return pick(['HI! I\'M STILL PLAYING ' + Cartridges.title(mine) + '. IT\'S SO GOOD.', 'OH NO. YOU WANT YOUR GAME BACK, DON\'T YOU?']);
    if (who.mode === 'play') return pick(['I CAN TALK AND PLAY. WATCH.', 'HI! DON\'T MAKE ME LOOK AWAY.', 'I\'M LISTENING. MY HANDS ARE BUSY.']);
    return pick(who.adult ? ['HELLO THERE.', 'OH, HI. WHAT IS IT?', 'GOOD TO SEE YOU.'] : ['HI!', 'WHAT\'S UP?', 'YOU CALLED?', 'HEY! WHAT IS IT?']);
  }

  // ---- the conversation ----
  function start(who, done = () => { }, hound = false) {
    const W = 252, H = 100, SPEED = 45, r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, INK = '#101018', PAPER = '#f4f1e4', BLUE = '#35509a', GRAY = '#8a8698', LEFT = 58;
    let pages = [], page = 0, shown = 0, options = [], cursor = 0, corner = null, time = 0, rows = [];
    const voice = (who.adult ? 170 : 330) * (0.85 + 0.4 * luck(who, 'voice'));
    const leave = () => { Engine.pop(); Sound.tone(500, 250, 0.1, 0.03); done(); };
    const say = (text, next = menu()) => { pages = text; page = 0; shown = 0; options = next; cursor = 0; };
    function menu() {
      const mine = holding(who);
      return [
        ['WHAT GAMES HAVE YOU PLAYED?', () => say(tellPlayed(who))],
        ['WHAT DO YOU WANT TO PLAY?', () => { const { pages, offer } = tellWant(who); say(pages, offer && [['OK, YOU CAN BORROW IT.', () => { const text = lend(who, offer); say(text); }], ['NO, SORRY.', () => say(['OH. OK. IF YOU CHANGE YOUR MIND, I\'LL BE AROUND.'])]]); }],
        ['HOW DID YOU GET INTO GAMES?', () => say(story(who))],
        ...(has(who) && Cartridges.carried().includes(has(who)) ? [['HERE IS YOUR GAME BACK.', () => { const text = giveBack(who, has(who)); say(text); }]]
          : [['DO YOU HAVE A GAME I CAN BORROW?', () => { const { pages, offer } = tellBorrow(who); say(pages, offer && [...offer.slice(0, 5).map(id => [Cartridges.title(id), () => { const text = borrow(who, id); say(text); }]), ['NEVER MIND.', () => say(['OK.'])]]); }]]),
        ...(mine ? [['CAN I HAVE MY GAME BACK?', () => { const text = takeBack(who, mine); say(text); }]] : []),
        ['BYE!', leave],
      ];
    }
    const full = () => shown >= pages[page].length, asking = () => full() && page === pages.length - 1;
    function on() {
      if (!full()) shown = pages[page].length;
      else if (page < pages.length - 1) { page++; shown = 0; Sound.tone(660, 660, 0.03, 0.02); }
      else { Sound.tone(520, 780, 0.06, 0.03); options[cursor][1](); }
    }
    const go = by => { cursor = (cursor + by + options.length) % options.length; Sound.tone(660, 660, 0.03, 0.02); };
    if (hound && has(who)) {
      const id = has(who), later = () => say([wait(who, id)], [['BYE!', leave]]);
      say([demand(who, id)], [...(Cartridges.carried().includes(id) ? [['HERE YOU GO. THANK YOU!', () => { const text = giveBack(who, id); say(text); }], ['CAN I KEEP IT A LITTLE LONGER?', later]] : [['IT\'S AT HOME. I\'LL BRING IT.', later]])]);
    } else say([greeting(who)]);
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (W + 12), h / 190) * 4) / 4),
      update(dt) {
        time += dt;
        if (Input.hit('cancel') || Input.hit('fire')) { leave(); return; }
        const before = Math.floor(shown); shown = Math.min(pages[page].length, shown + dt * SPEED);
        if (Math.floor(shown / 3) !== Math.floor(before / 3) && pages[page][Math.floor(shown) - 1] !== ' ') Sound.tone(voice * (0.94 + Math.random() * 0.12), voice, 0.035, 0.02, 'triangle');
        if (Input.hit('action')) { on(); return; }
        if (asking()) { if (Input.hit('up') || Input.hit('left')) go(-1); else if (Input.hit('down') || Input.hit('right')) go(1); }
      },
      pointer(type, x, y) {
        if (type !== 'down' || !corner) return;
        x -= corner[0]; y -= corner[1];
        if (x < 0 || y < 0 || x >= W || y >= H) { leave(); return; }
        if (asking()) { const row = rows.find(it => y >= it.y - 2 && y < it.y + 8 && x >= LEFT - 8); if (row) { cursor = row.n; on(); } } else on();
      },
      draw(g, gw, gh) {
        const x = Math.floor((gw - W) / 2), y = gh - H - 8; corner = [x, y];
        r(g, INK, x - 2, y - 1, W + 4, H + 2); r(g, INK, x - 1, y - 2, W + 2, H + 4); r(g, PAPER, x, y, W, H);
        // who it is
        r(g, '#8cc4e0', x + 7, y + 7, 42, 60); r(g, '#b8dcea', x + 7, y + 7, 42, 16); r(g, '#7cb06a', x + 7, y + 52, 42, 15);
        g.save(); g.beginPath(); g.rect(x + 7, y + 7, 42, 60); g.clip();
        const { head, size } = who.look, talking = !full() && Math.floor(time * 9) % 2 ? 1 : 0;
        Mannequin.draw(g, who.look, x + 28, y + 16 + Math.round((head[1] + head[3] + 1.5) * size * 2) - talking, 1, 'stand', 0, 2); g.restore();
        Font.draw(g, name(who), x + 28, y + 72, BLUE, 2, 0.5);
        const lines = Font.wrap(pages[page], W - LEFT - 12); let left = Math.floor(shown);
        lines.forEach((l, n) => { if (left > 0) Font.draw(g, l.slice(0, left), x + LEFT, y + 9 + n * 9, INK); left -= l.length + 1; });
        rows = [];
        if (asking()) options.forEach(([text], n) => {
          const at = 12 + Math.max(2, lines.length) * 9 + n * 10; rows.push({ n, y: at });
          if (n === cursor) { r(g, BLUE, x + LEFT - 3, y + at - 2, W - LEFT - 6, 9); }
          Font.draw(g, text, x + LEFT + 2, y + at, n === cursor ? '#ffffff' : BLUE);
        });
        else if (full() && time % 0.8 < 0.5) for (let i = 0; i < 4; i++) r(g, GRAY, x + W - 14 + i, y + H - 11 + i, 7 - i * 2, 1);
      },
    });
  }
  return { open: start, due, tired, key, played, want, story, holding, tellPlayed, tellWant, tellBorrow };
})();
