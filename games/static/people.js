'use strict';
// Everyone in town besides the player: the rest of the cast (cast.js), each with their own house and ways, and the extras. Those are children, and adults who
// work at the studio and play at the arcade too.
// They live on whether or not you are looking: each one is always in some place, or indoors.
//
// A life is a generator: every yield is one update (a 60th of a second), so what someone does reads top to bottom.
// What they look for in a place (see place.js): exits, doors, and machines
//   machines: [{ place, front: [x, y], dir, title, genre, popularity }]   place is its name. front is the tile you play from, dir is the way you face
//                                                         there. title is the same for machines with the same game. for the rest see popularity.js
//
// When the year changes, everyone starts over somewhere else: who knows what they did in between.
//
// Three things can happen at a machine, each with a power from 0 to 1. Whoever plays it makes them happen, and so does the player's own game.
//   victory   something to cheer about. Everyone near hears of the same one, so a crowd cheers together, but each may miss it, and
//             each has their own calm: how much it takes to move them. Buzz is what a machine has built up lately. It fades, and
//             until then it draws people in.
//   loss      hands go to heads.
//   tension   how will this end? It goes on until it's back to 0. Each has their own nerve, which is how strongly they feel it, and that
//             decides how far their hands go up to their mouth, and how far away they come from. A little only draws the jumpy ones
//             nearby. Whoever comes drops what they're doing, and stays until it's over.
//
// The player can call someone over to talk (place.js). They finish the step they're on, come and stand next to the player, and afterward they go back to where
// they were and carry on with whatever it was. Someone at the controls of a machine, or with no way to get there, answers from where they are. See chat().
// It also goes the other way: someone can come after the player, who might run (hunt).
const People = (() => {
  const STEP = 1 / 60, RUN = 0.15, WALK = 0.25, HURRY = 0.19, FAR = 8, TIRED = 9;     // TIRED: how many seconds they run after the player for. FAR: how many tiles they go on past an open edge, until the static has hidden them
  const everyone = [], rand = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
  const PARENT = { residential: 'mainStreet', studio: 'mainStreet', gameStore: 'mainStreet', arcade: 'mainStreet', backRoom: 'arcade' };      // how the places hang together, from the main street out
  const FUN = ['arcade', 'backRoom'], WORK = ['studio'], rooms = who => (who.working ? WORK : FUN);               // where the machines are. only adults go to WORK
  const machinesIn = names => names.flatMap(name => Places[name].machines);
  let here = null, clock = 0, call = null, year = null, without = null;    // here: the place the player is in. year: the one they're living in. without: who the player is

  const isPlayer = (name, x, y) => Places[name] === here && here.player.x === x && here.player.y === y;
  const taken = (me, x, y) => isPlayer(me.place, x, y) || everyone.some(p => p !== me && p.place === me.place && p.x === x && p.y === y);
  const before = exit => [exit.x - Dir.dx[exit.dir], exit.y - Dir.dy[exit.dir]];

  // ---- moving ----
  function* move(who, dir, pace = who.pace) {
    Object.assign(who, { dir, px: who.x, py: who.y, x: who.x + Dir.dx[dir], y: who.y + Dir.dy[dir], steps: who.steps + 1, mode: 'walk' });
    for (let t = 0; t < pace; t += STEP) { who.k = t / pace; yield; }
    who.k = 1;
    if (who.called) yield* chat(who);
  }
  // Stay for a while. Gives up the tile if the player walks onto it, and then the answer is false.
  function* stay(who, seconds, mode = 'stand', until) {
    who.mode = mode;
    for (let t = 0; t < seconds; t += STEP) {
      if (isPlayer(who.place, who.x, who.y)) { yield* stepAside(who); return false; }
      if (until && until()) return true;
      if (who.called) yield* chat(who);
      yield;
    }
    return true;
  }
  function* stepAside(who) {
    const d = here.player.dir, free = [d + 1, d + 3, d, d + 2].map(n => n % 4).find(n => {
      const x = who.x + Dir.dx[n], y = who.y + Dir.dy[n];
      return here.canStand(x, y) && !taken(who, x, y);
    });
    if (free === undefined) yield; else yield* move(who, free, RUN);
  }
  // Walk to a tile, around anyone in the way. If the way stays blocked, squeeze through. stop() can call it off.
  function* go(who, x, y, stop) {
    for (let blocked = 0; who.x !== x || who.y !== y;) {
      if (stop && stop()) return false;
      const squeeze = blocked > 5, { way, exact } = Places[who.place].findWay(x, y, who, squeeze ? null : (tx, ty) => (tx !== x || ty !== y) && taken(who, tx, ty));
      if (!exact && squeeze) return false;
      let moved = false;
      if (exact) for (const dir of way) {
        if (stop && stop()) return false;
        if (!squeeze && taken(who, who.x + Dir.dx[dir], who.y + Dir.dy[dir])) break;
        yield* move(who, dir); moved = true;
      }
      if (who.x !== x || who.y !== y) { if (!moved) blocked++; yield* stay(who, 0.25); }
    }
    return true;
  }
  // Out through an exit, and in at the other end. inside: seconds spent behind the door.
  // called: { off, over, hunt, ready() }. hunt: they weren't asked to come, so they follow wherever the player goes, until they catch them or are tired of it. off: the player walked away before they got here. over: they're done talking. ready: called once, when they've come
  const facing = (from, to) => (Math.abs(to.x - from.x) > Math.abs(to.y - from.y) ? (to.x > from.x ? 0 : 2) : to.y > from.y ? 1 : 3);
  function* chat(who) {
    const { called, x, y, dir, mode, pace } = who, place = Places[who.place];
    if (who.chatting || who.passing || !place || !place.canStand(x, y)) return;
    who.chatting = true;
    const { player } = here, near = () => Math.abs(player.x - who.x) + Math.abs(player.y - who.y) <= 1;
    if (called.hunt) {
      for (const from = clock; !near() && !called.off && here === place && clock - from < TIRED;) {
        const [step] = place.findWay(player.x, player.y, who, (a, b) => (a !== player.x || b !== player.y) && taken(who, a, b)).way;
        if (step === undefined || taken(who, who.x + Dir.dx[step], who.y + Dir.dy[step])) yield* stay(who, 0.1); else yield* move(who, step, RUN);
      }
      if (!near() || here !== place) called.off = true;
      who.mode = 'stand'; who.dir = facing(who, player);
    } else if (mode !== 'play') {
      who.pace = who.adult ? HURRY : RUN;
      if (!near()) {
        const ways = [0, 1, 2, 3].map(d => [player.x + Dir.dx[d], player.y + Dir.dy[d]]).filter(([a, b]) => place.canStand(a, b) && !taken(who, a, b)).map(([a, b]) => ({ a, b, ...place.findWay(a, b, who) })).filter(w => w.exact && w.way.length <= 12).sort((p, q) => p.way.length - q.way.length);
        if (ways.length) yield* go(who, ways[0].a, ways[0].b, () => called.off);
      }
      who.mode = 'stand'; who.dir = facing(who, player);
    }
    if (!called.off) called.ready();
    while (!called.off && !called.over && here === place) yield;
    who.pace = who.adult ? HURRY : RUN;
    if (who.x !== x || who.y !== y) yield* go(who, x, y);
    Object.assign(who, { dir, mode, pace, called: null, chatting: false });
  }
  // Everyone within reach of the player, the nearest first. whoever is straight ahead goes before someone as near
  function around(place, reach) {
    const { x, y, dir } = place.player, far = p => Math.hypot(p.x - x, p.y - y) - (p.x === x + Dir.dx[dir] && p.y === y + Dir.dy[dir] ? 0.5 : 0);
    return everyone.filter(p => Places[p.place] === place && !p.passing && !p.called && place.canStand(p.x, p.y) && Math.hypot(p.x - x, p.y - y) <= reach).sort((a, b) => far(a) - far(b));
  }
  // They come over. arrived(): they're here -> the call: set over when it's finished, or off to forget about it
  const summon = (who, arrived, hunt = false) => (who.called = { off: false, over: false, hunt, ready: arrived });
  function* leave(who, exit, inside = 0) {
    const closed = exit.door || Places[who.place].indoors, [x, y, dir] = exit.at;
    who.pace = who.adult ? call ? HURRY : WALK : RUN;
    if (closed) { who.passing = 'in'; who.exit = exit; yield* move(who, exit.dir); }
    else for (let i = 0; i < FAR; i++) yield* move(who, exit.dir);
    who.place = null; who.passing = who.exit = null;
    for (let t = 0; t < inside; t += STEP) yield;
    const wait = { place: exit.to };
    for (let t = 0; t < 3 && taken(wait, x, y); t += STEP) yield;
    const back = closed ? 1 : FAR;
    Object.assign(who, { place: exit.to, x: x - Dir.dx[dir] * back, y: y - Dir.dy[dir] * back });
    if (closed) { who.passing = 'out'; who.exit = { x: who.x, y: who.y }; }
    for (let i = 0; i < back; i++) yield* move(who, dir);
    who.passing = who.exit = null;
  }
  function* travel(who, to) {
    while (who.place !== to) {
      let next = to;
      while (next && PARENT[next] !== who.place) next = PARENT[next];      // the one on the way there, or else back toward the main street
      next = next || PARENT[who.place];
      const exit = pick(Places[who.place].exits.filter(e => e.to === next));
      yield* go(who, ...before(exit));
      yield* leave(who, exit);
    }
  }

  // ---- around town ----
  function* goHome(who) {
    const { place, door } = who.home;
    yield* travel(who, place);
    yield* go(who, ...before(door));
    who.visits = door;
    yield* leave(who, { ...door, door: true, to: place, at: [...before(door), (door.dir + 2) % 4] }, rand(4, 12));
    who.visits = null;
  }
  const company = (who, list) => { const best = list.filter(p => (who.ways.with || []).includes(p.id)); return pick(best.length ? best : list); };
  function* runAround(who) {
    yield* travel(who, pick(['residential', 'mainStreet']));
    const place = Places[who.place];
    for (let n = Math.floor(rand(2, 5)); n > 0 && !(who.place === 'mainStreet' && Math.random() < noise() * 0.15); n--) {      // that noise from the arcade...
      const friend = Math.random() < 0.5 && company(who, everyone.filter(p => p !== who && !p.adult && p.place === who.place && place.canStand(p.x, p.y)));
      who.pace = RUN;
      if (friend) {                                  // chase someone, and be pleased about catching them
        for (let steps = 0; steps < 30 && friend.place === who.place && place.canStand(friend.x, friend.y); steps++) {
          if (Math.abs(friend.x - who.x) + Math.abs(friend.y - who.y) <= 1) { yield* stay(who, 0.7, 'cheer'); break; }
          const [dir] = place.findWay(friend.x, friend.y, who).way;
          if (dir === undefined || taken(who, who.x + Dir.dx[dir], who.y + Dir.dy[dir])) yield* stay(who, 0.2); else yield* move(who, dir);
        }
      } else {
        for (let tries = 0; tries < 20; tries++) {
          const x = Math.floor(rand(0, place.w)), y = Math.floor(rand(0, place.d));
          if (place.canStand(x, y) && !taken(who, x, y) && Math.hypot(x - who.x, y - who.y) < 12) { yield* go(who, x, y); break; }
        }
        yield* stay(who, rand(0.2, 1.5));
      }
    }
  }

  // ---- excitement ----
  const noise = () => machinesIn(FUN).reduce((sum, m) => sum + (m.buzz || 0), 0);
  const player = m => everyone.find(p => p.machine === m && p.spot === 0 && p.mode === 'play');

  function victory(m, power) {
    m.buzz = (m.buzz || 0) + power * power * 1.5;
    m.spark = { at: clock, power };
    for (const who of everyone) if (who.place === m.place && !who.passing) notice(who, m, power);
  }
  // Oh no! Hands go to heads all around, and a big one ends in giggles
  function loss(m, power) {
    for (const who of everyone) {
      if (who.place !== m.place || who.passing || who.mode === 'walk') continue;
      const own = who.machine === m && who.spot === 0, near = who.machine === m;
      if (Math.random() > (own ? 1 : near ? 0.7 + 0.3 * power : who.mode === 'play' ? 0 : 0.25 * power)) continue;
      const at = clock + (own ? 0 : rand(0.05, 0.4));
      who.react = { over: power, at, until: at + 0.8 + power * 1.2 + rand(0, 0.4), kind: 'loss' };
      if (near) who.keen += 1 + power * 3;           // they want to see the next try
    }
  }
  function notice(who, m, power) {
    const own = who.machine === m && who.spot === 0, near = own || who.machine === m && who.mode !== 'walk', busy = who.mode === 'play';
    const chance = own ? 0.95 : near ? 0.6 + 0.35 * power : (busy ? 0.3 : 0.7) * power;
    if (Math.random() > chance) return;              // looking the other way
    const loud = near ? 1 : Math.max(0, 1 - Math.hypot(who.x - m.front[0], who.y - m.front[1]) / 16);
    const over = power * loud * rand(0.85, 1.15) - who.calm;
    if (over < 0) return;                            // saw it, not impressed
    if (near) who.keen += 1 + over * 20; else if (!busy) who.lure = m;
    const old = who.react;
    if (old && clock < old.until && old.over >= over) return;
    let at = clock + (own ? rand(0, 0.12) : Math.max(0.05, rand(0.1, 0.6) - over * 0.3));       // the bigger it is, the quicker it lands
    const until = at + 0.5 + over * 1.8 + rand(0, 0.3);
    if (old && clock < old.until && old.kind !== 'loss') at = Math.min(at, old.at);      // already cheering: go right on, only more so
    who.react = { over, at, until, kind: over > (who.adult ? 0.27 : 0.3) ? 'cheer' : over > 0.1 !== Math.random() < 0.25 ? 'pump' : 'yes' };
  }
  // Someone at the controls. A run gets better the longer it lasts, until it ends and the next one starts from nothing.
  function playing(m) {
    m.buzz = (m.buzz || 0) * (1 - STEP / 15);
    const who = player(m);
    if (!who) { m.run = null; return; }
    if (!m.run || m.run.who !== who) m.run = { who, heat: rand(0, 0.4), next: clock + rand(1, 3) };
    if (clock < m.run.next) return;
    m.run.next = clock + (WORK.includes(m.place) ? rand(8, 25) : rand(1.2, 4));      // work is mostly not exciting
    const power = Math.random() ** 1.7 * (0.35 + 0.65 * m.run.heat);
    if (power > 0.1) victory(m, power);
    if (Math.random() < 0.07) { if (m.run.heat > 0.6) loss(m, m.run.heat * 0.6); m.run.heat = 0; } else m.run.heat = Math.min(1, m.run.heat + rand(0, 0.22));
  }

  // ---- the arcade and its back room, or for an adult at work, the studio ----
  // Where to stand at a machine, as [how far to the side, how far back]. The first is for playing. Straight behind stays clear.
  const SPOTS = [[0, 0], [1, 0], [-1, 0], [1, 1], [-1, 1], [2, 1], [-2, 1], [1, 2], [-1, 2], [0, 2], [2, 2], [-2, 2], [1, 3], [-1, 3], [0, 3], [3, 2], [-3, 2]];
  const BACK = [10, 11, 12, 13, 14, 15, 16], KIDS_FIRST = [1, 2, 3, 4, 5, 6, 7, 8, 9, ...BACK], ADULTS_FIRST = [3, 4, 7, 8, 5, 6, 9, ...BACK, 1, 2];    // adults can see over the kids
  function spot(m, n) {
    const back = (m.dir + 2) % 4, side = (m.dir + 1) % 4, [over, out] = SPOTS[n];
    return { place: m.place, x: m.front[0] + Dir.dx[side] * over + Dir.dx[back] * out, y: m.front[1] + Dir.dy[side] * over + Dir.dy[back] * out, dir: out || !over ? m.dir : (side + (over > 0 ? 2 : 0)) % 4 };
  }
  const claimed = (place, x, y) => isPlayer(place, x, y) || everyone.some(p => p.claim && p.claim.place === place && p.claim.x === x && p.claim.y === y);
  const canPlay = m => !claimed(m.place, ...m.front);
  const freeSpot = (who, m) => canPlay(m) ? 0 : (who.adult ? ADULTS_FIRST : KIDS_FIRST).find(n => {
    const { x, y } = spot(m, n);
    return Places[m.place].canStand(x, y) && !claimed(m.place, x, y) && !Places[m.place].machines.some(o => o.front[0] === x && o.front[1] === y);
  });
  const claim = (who, m, n) => { who.machine = m; who.spot = n; who.claim = m && spot(m, n); if (!m || !n) who.watching = null; };

  const popularity = m => (typeof m.popularity === 'number' ? m.popularity : Popularity.of(m.popularity, Today.year));
  function choose(who) {                             // somewhere popular this year, that they like, or loud
    const open = machinesIn(rooms(who)).filter(m => freeSpot(who, m) !== undefined), lure = who.lure;
    who.lure = null;
    if (drawn(who) && open.includes(call.machine)) return call.machine;
    if (open.includes(lure)) return lure;
    const likes = who.ways.plays || {}, copies = m => open.filter(o => o.title === m.title).length,
      pull = m => popularity(m) / copies(m) * (m.genre ? Popularity.interest(who, m.genre) : 1) * (likes[m.game] || 1) * ((isPlayer(m.place, ...m.front) ? 1 : 0.3) + 1.5 * (m.buzz || 0));      // the player is always worth a look
    let n = rand(0, open.reduce((sum, m) => sum + pull(m), 0));
    return open.find(m => (n -= pull(m)) < 0) || open[0];
  }
  const calls = who => drawn(who) && rooms(who).includes(call.machine.place);
  function* work(who) { who.working = true; yield* arcade(who); }
  function* arcade(who) {                            // somewhere to play, or a desk to work at. it's all the same to them
    if (!rooms(who).includes(who.place)) yield* travel(who, rooms(who)[0]);
    for (let turns = who.adult ? 1 : Math.floor(rand(1, 4)); turns > 0; turns--) {
      const m = choose(who);
      if (!m) break;
      const called = () => call && call.machine === m, lured = () => !called() && who.lure && who.lure !== m && who.spot !== 0;
      claim(who, m, freeSpot(who, m));
      who.keen = 0;
      for (let left = rand(8, 18); (left > 0 || called()) && !lured();) {
        if (who.place !== m.place) yield* travel(who, m.place);
        const n = who.spot, s = who.claim, start = clock;
        let kept = yield* go(who, s.x, s.y, () => lured() || n === 0 && isPlayer(m.place, s.x, s.y));
        if (kept) {
          who.dir = s.dir;
          who.watching = n ? m : null;
          kept = n === 0 ? yield* stay(who, who.working ? rand(20, 60) : rand(10, 24), 'play') : yield* stay(who, rand(0.5, 1.5), 'stand', () => lured() || canPlay(m));
          if (n === 0 && kept) break;
        }
        who.claim = null;
        const next = !kept || canPlay(m) ? freeSpot(who, m) : n;     // move up when it's free, make room when the player comes
        if (next === undefined) break;
        claim(who, m, next);
        left = Math.min(30, left - Math.max(STEP, clock - start) + who.keen);
        who.keen = 0;
        if (called()) left = Math.max(left, rand(4, 12));            // and don't rush off the moment it's over
      }
      if (calls(who) || who.lure && who.lure !== m) turns++;
      claim(who, null);
      yield* stay(who, 0.1);
    }
  }

  const selling = () => Today.world.buildings.gameStore.use === 'game store', SHOPPING = 0.12;      // SHOPPING: how often it's the store and not the arcade, when there are both
  function* browse(who) {                            // the arcade's gone, so have a look at what's there instead, or at the video game store
    const shop = selling() && (machinesIn(FUN).length || Math.random() < (who.adult ? 0.3 : 0.7)) ? 'gameStore' : 'arcade';
    yield* travel(who, shop);
    for (let n = Math.floor(rand(1, 4)); n > 0; n--) {
      const free = Places[shop].browse.filter(([x, y]) => !taken(who, x, y));
      if (!free.length) return;
      const [x, y, dir] = pick(free);
      if (yield* go(who, x, y)) { who.dir = dir; yield* stay(who, rand(2, 7)); }
    }
  }

  // Drop everything and come. Whatever step was under way gets finished first.
  function* come(who) {
    who.working = WORK.includes(call.machine.place);
    who.pace = who.adult ? HURRY : RUN;
    for (; who.k < 1; yield) who.k = Math.min(1, who.k + STEP / who.pace);
    yield* arcade(who);
  }
  const AWAY = 0.45, felt = who => (call ? Math.min(1, call.power * who.nerve) : 0);     // AWAY: how much it takes to bring someone from another place
  const reach = (who, m) => (who.place === m.place ? Math.min(AWAY, 0.2 + Math.hypot(who.x - m.front[0], who.y - m.front[1]) / 40) : AWAY);
  const drawn = who => !!call && felt(who) >= reach(who, call.machine);
  function tension(m, power) {                       // can be told again at any time, as it rises and falls
    if (!(power > 0)) { if (call && call.machine === m) call = null; return; }
    if (!call || call.machine !== m) call = { machine: m, heard: new Map(), rang: false };
    call.power = Math.min(1, power);
    if (power >= 0.5 && !call.rang) { call.rang = true; Sound.tone(520, 520, 0.12, 0.04); Sound.tone(780, 1040, 0.35, 0.03); }
  }
  // Hands go up and down a little at a time, at each one's own speed, and never hold quite still
  function fret(who) {
    const to = call && who.watching === call.machine ? felt(who) * (0.88 + 0.12 * Math.sin(clock * (0.7 + who.nerve) + who.nerve * 40)) : 0;
    who.tense += Math.max(-STEP * 0.9, Math.min(STEP * who.nerve * 0.9, to - who.tense));
  }
  function answer(who) {                             // each one a moment later than the next
    const { machine, heard } = call;
    if (!who.adult && WORK.includes(machine.place) || who.called) return;
    if (who.machine === machine || heard.get(who) === true || !who.place || who.passing || !Places[who.place].canStand(who.x, who.y) || !drawn(who)) return;
    if (!heard.has(who)) heard.set(who, clock + rand(0.1, 1.2));
    if (clock < heard.get(who)) return;
    heard.set(who, true);
    claim(who, null); who.lure = null;
    who.life = life(who, come);
  }

  const owner = who => !!who.id && Today.world.buildings.arcade.owner === who.id;      // they're at work wherever the games are
  function* life(who, first) {
    if (first) yield* first(who);
    while (true) {
      who.lure = null; who.working = false;
      who.pace = !who.adult && Math.random() < 0.75 ? RUN : WALK;
      const fun = machinesIn(FUN).length, out = fun && !(selling() && !owner(who) && Math.random() < SHOPPING) ? arcade : browse, often = fun ? who.ways.out || (who.adult ? 0.4 : 0.5) : who.adult ? 0.4 : 0.35;
      const heard = who.place === 'mainStreet' ? Math.min(0.4, noise() * 0.12) : 0;
      if (!FUN.includes(who.place) && Math.random() < often + heard) yield* out(who);
      else yield* owner(who) && fun ? arcade(who) : who.home && Math.random() < (who.ways.home || 0.35) ? goHome(who) : who.adult ? work(who) : runAround(who);
      yield;
    }
  }

  function arrive() {                                // where everyone is when the game starts, and in every new year
    everyone.length = 0; call = null; year = Today.year; without = Save.me;
    const homes = Places.residential.doors.map(door => ({ place: 'residential', door }));
    const homeOf = id => (Cast[id].house === null ? { place: 'mainStreet', door: Places.mainStreet.doors.find(d => d.y === UPSTAIRS) } : homes.find(h => h.door.x === Houses[Cast[id].house].door));
    const closed = !machinesIn(FUN).length, add = (look, home, adult, [place, x, y, first], id = null) => {
      if (closed && first === arcade) { if (place === 'arcade') [place, x, y] = ['mainStreet', 12, 11 + everyone.length]; first = adult ? work : runAround; }
      const ways = id ? Cast[id].ways : {};
      const who = { id, ways, look, home, adult, place, x, y, px: x, py: y, k: 1, dir: 1, steps: 0, mode: 'stand', pace: WALK, keen: 0, tense: 0, nerve: ways.nerve || 0.5 + 0.8 * (everyone.length * 5 % 14) / 13, calm: ways.calm || (adult ? rand(0.32, 0.6) : rand(0.12, 0.36)) };
      who.life = life(who, first);
      everyone.push(who);
    };
    [['residential', 9, 5, runAround], ['residential', 6, 7, runAround], ['residential', 14, 4, goHome], ['residential', 12, 6, arcade], ['mainStreet', 7, 16, arcade],
      ['mainStreet', 5, 22, runAround], ['arcade', 6, 5, arcade], ['arcade', 9, 5, arcade], ['arcade', 4, 5, arcade], ['arcade', 10, 6, arcade]].forEach((start, i) => add(Mannequin.kids[i], homes[i % homes.length], false, start));
    [['arcade', 9, 8, arcade], ['studio', 9, 4, work], ['mainStreet', 5, 13, arcade], ['studio', 3, 5, work]].forEach((start, i) => add(Mannequin.adults[i], null, true, start));
    const starts = [['mainStreet', 12, 19, arcade], ['residential', 16, 4, runAround], ['residential', 8, 4, runAround]];
    Object.keys(Cast).filter(id => id !== without && Today.around(id)).forEach((id, i) => add(Mannequin.look(id), homeOf(id), Today.grown(id), Today.grown(id) && starts[i][3] === runAround ? [...starts[i].slice(0, 3), work] : starts[i], id));
  }
  function update(place) {
    here = place;
    if (year !== Today.year || without !== Save.me) arrive();
    clock += STEP;
    if (call) everyone.forEach(answer);
    for (const who of everyone) { who.life.next(); fret(who); }
    machinesIn([...FUN, ...WORK]).forEach(playing);
  }

  // ---- for place.js ----
  function phase(p) {
    const r = p.react, t = r ? clock - r.at : -1;
    if (p.mode === 'walk') return (p.steps + p.k) / 2;
    if (t >= 0 && clock < r.until) return r.kind === 'loss' ? 'dismay' : r.kind === 'pump' ? 'pump' + Math.floor(t * 7) % 2 : r.kind === 'yes' ? 'yes' + (t % 0.7 < 0.25 ? 0 : 1) : 'cheer';
    return p.mode === 'play' ? 'play' + Math.floor(clock * 7 + p.steps) % 3 : p.mode === 'stand' ? Mannequin.tense(p.tense) : p.mode;
  }
  function lift(p) {                                 // how far off the ground, while jumping for joy, shaking with laughter at the end of a big loss, or trembling
    if (p.tense > 0.85 && phase(p).toString().startsWith('tense')) return Math.sin(clock * 34) > 0 && Math.sin(clock * 1.7 + p.nerve * 40) > 0.4 ? 1 : 0;
    if (phase(p) === 'dismay') return p.react.over > 0.65 && p.react.until - clock < 0.8 ? Math.round(Math.abs(Math.sin(clock * 20))) : 0;
    if (phase(p) !== 'cheer') return 0;
    return Math.round(Math.abs(Math.sin((p.react ? clock - p.react.at : clock) * 9)) * Math.min(p.adult ? 4 : 7, 3 + (p.react ? p.react.over * 10 : 0)));
  }
  // Everyone there, as { x, y, dir, draw(g, x, y, dir), near }. near: someone in a doorway is sorted as if still on the doorstep, or the open door would cover them
  function inside(place) {
    return everyone.filter(p => Places[p.place] === place && !(p.passing === 'in' && p.k >= 0.5) && !(p.passing === 'out' && p.k < 0.5)).map(p => ({
      x: p.px + (p.x - p.px) * p.k + 0.5, y: p.py + (p.y - p.py) * p.k + 0.5,
      near: p.passing === 'in' ? [p.px + 0.5, p.py + 0.5] : p.passing === 'out' ? [p.x + 0.5, p.y + 0.5] : undefined,
      dir: p.dir,
      draw(g, x, y, dir = p.dir) {
        Mannequin.draw(g, p.look, x, y, dir, phase(p), lift(p));
      },
    }));
  }
  const usesDoor = (place, door) => everyone.some(p => p.exit && Places[p.place] === place && p.exit.x === door.x && p.exit.y === door.y);
  const spark = m => m.spark && clock - m.spark.at < 0.8 ? { power: m.spark.power, t: (clock - m.spark.at) / 0.8 } : null;
  // One machine's crowd, for the close-up (cabinet.js)
  const crowd = m => ({
    victory: power => victory(m, power),
    tension: power => tension(m, power),
    loss(power) { loss(m, power); Sound.groan(power); },
    watchers: () => everyone.filter(p => p.watching === m).map(p => {
      const now = phase(p), over = SPOTS[p.spot] ? SPOTS[p.spot][0] : 0;
      return { who: p, look: p.look, adult: p.adult, side: over < 0 ? -1 : 1, phase: typeof now === 'number' ? 'stand' : now, lift: lift(p) };
    }),
  });
  // Who's behind the house door on tile x right now, by their initials
  const behind = x => everyone.filter(p => !p.place && p.visits && p.visits.x === x).map(p => p.look.initials);
  return { get time() { return clock; }, update, around, summon, facing, victory, crowd, inside, behind, usesDoor, spark, everyone };
})();
