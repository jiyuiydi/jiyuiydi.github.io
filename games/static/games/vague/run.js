'use strict';
// Vague: one run through the dungeon, turn by turn. Knows nothing about the screen, so a script can play it too.
//
//   const run = Vague.run(seed)
//   run.move(dx, dy), run.wait(), run.drink()    one turn. ignored while a letter waits to be named
//                                 drinking is from the spring you're standing in, or else from your pocket
//   run.light()                   sets down an explosive, lit. takes no time, so a head start is never lost. -> whether there was one
//   run.choice                      { letter, options } while it does. run.choose(n) picks one, if there's gold for it
//   run.over                        null, 'lost' or 'won'
//   run.events                      what just happened, for pictures and sound. whoever shows them empties it
//
// A letter is named at the last moment: when it is about to touch you, or you are about to touch it. Until then
// creatures walk toward you, and everything else lies still. Whatever was about to happen then happens, with the new name.
Vague.run = seed => {
  const { W, H, WAYS } = Vague.floor, LAST = 5, HEARTS = 12, HEAL = 15, LEAD = 8, STATIC = 2, BACK = 3, MEAL = 4, GHOSTLY = 20, USES = 8, BLAST = 3, THROWS = 3, STICKS = 2, FAR = 6;
  const roll = Vague.dice(seed);
  const shuffle = list => { for (let i = list.length - 1; i > 0; i--) { const j = roll(i + 1); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  const LETTERS = shuffle(Object.keys(Vague.letters)), TOOLS = Object.keys(Vague.tools);
  const colors = shuffle(Object.keys(Vague.colors)), effects = Object.keys(Vague.potions);
  const run = {
    roll, floor: 0, gold: 0, hearts: HEARTS, most: HEARTS, turn: 0, names: {}, wrote: {}, choice: null, over: null, ended: '', beaten: [], events: [], lines: [], hero: { x: 0, y: 0 },
    strides: 0, tool: null, pocket: null, tasted: {}, ghostly: 0, strong: false, last: null, forgot: '',     // tool: { letter, left }, pocket: a color
    shield: 0, stars: 0, sight: 0,                   // hits it will still stop, how many * you carry, and how many squares a candle shows
  };
  let stunned = false, id = 0, queue = [], obstacle = -1;
  const announced = new Set();                       // letters lying around that have been pointed out already
  const { hero } = run;

  const say = run.say = text => { run.lines.push(text); if (run.lines.length > 2) run.lines.shift(); };
  const event = run.event = (kind, at, more) => run.events.push({ kind, x: at.x, y: at.y, ...more });
  const at = (list, x, y) => list.find(p => p.x === x && p.y === y), take = (list, p) => list.splice(list.indexOf(p), 1);
  const open = (x, y) => !!(run.map[y] && run.map[y][x]), inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const { a, called } = Vague;
  const named = run.named = (letter, name) => !!run.names[letter] && run.names[letter].name === name, am = name => named('@', name);
  const GATES = [0, 0, 1, 0, 2, 1];                  // things in the way, by floor
  const kind = run.kind = it => run.names[it.letter];
  const holding = run.holding = () => run.tool && run.names[run.tool.letter];

  // ---- floors ----
  function descend() {
    run.floor++; run.strong = false;
    let f, way;
    do { f = Vague.floor(roll(2 ** 31)); way = GATES[run.floor] ? Vague.block(f, roll, GATES[run.floor]) : { gates: [], zones: [] }; } while (!way);
    const used = new Set([f.start, f.stairs].map(p => p.y * W + p.x));
    Object.assign(run, { map: f.map, rooms: f.rooms, stairs: f.stairs, roomAt: f.roomAt, steps: f.steps, foes: [], items: [], bombs: [], known: f.map.map(row => row.map(() => false)) });
    Object.assign(hero, f.start);
    const others = f.rooms.filter(r => r !== f.home);
    const spot = (rooms = others) => {
      for (;;) {
        const r = rooms[roll(rooms.length)], x = r.x + roll(r.w), y = r.y + roll(r.h), key = y * W + x;
        if (!used.has(key)) { used.add(key); return { x, y }; }
      }
    };
    const ready = LETTERS.slice(0, run.floor + 1), letters = [...ready];      // two at first, and a new one each floor
    while (letters.length < 3) letters.push(ready[roll(ready.length)]);
    for (const letter of letters) run.foes.push(fresh(letter, spot()));
    for (let n = 2 + roll(2); n > 0; n--) run.items.push({ ...spot(), letter: '*', worth: 1 + roll(3) });
    run.items.push({ ...spot(), letter: TOOLS[roll(TOOLS.length)] }, { ...spot(), letter: '!', color: some() }, { ...spot(), letter: 'A' });
    // at the bottom the farthest room holds the Thing, and the stairs are the ones you came in by
    run.thing = run.escape = null;
    if (run.floor === LAST) { run.thing = { ...f.stairs, taken: false }; run.stairs = { ...f.start }; }
    // two in a row are never the same, so the second always means forgetting. a spring before each keeps that possible
    run.gates = way.gates.map((p, n) => { obstacle = n ? (obstacle + 1 + roll(2)) % 3 : roll(3); return { x: p.x, y: p.y, from: p.from, letter: 'R', what: Vague.obstacles[obstacle], by: null }; });
    run.springs = way.zones.map(rooms => spot(rooms));
    survey();
    event('floor', hero);
    if (run.thing) say('THE THING OF GREAT IMPORTANCE IS DOWN HERE.');
    look();
  }
  const some = () => colors[roll(effects.length)];
  const fresh = (letter, p) => { const foe = { id: id++, letter, awake: false, x: p.x, y: p.y }; if (kind(foe)) foe.health = kind(foe).health; return foe; };

  function survey() { if (am('ARCHAEOLOGIST')) for (const c of run.items) if (c.letter === '*') run.known[c.y][c.x] = true; if (am('ARCHAEOLOGIST') && run.thing) run.known[run.thing.y][run.thing.x] = true; }

  // ---- seeing ----
  function look() {
    const { x, y } = hero, room = run.roomAt(x, y), seen = run.seen = run.map.map(row => row.map(() => false));
    const see = (i, j) => { if (seen[j] && i >= 0 && i < W) seen[j][i] = run.known[j][i] = true; };
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) see(x + i, y + j);
    if (room) for (let j = -1; j <= room.h; j++) for (let i = -1; i <= room.w; i++) see(room.x + i, room.y + j);
    const lie = [...new Set(run.items.filter(it => seen[it.y][it.x] && !kind(it) && !announced.has(it.letter)).map(it => it.letter))];
    if (lie.length) {
      lie.forEach(letter => announced.add(letter)); event('met', hero);
      const all = lie.map(called), last = all.pop();
      say('THERE LIES ' + (all.length > 1 ? all.join(', ') + ', AND ' : all.length ? all[0] + ' AND ' : '') + last + '!');
    }
    for (const foe of run.foes) if (seen[foe.y][foe.x]) {
      if (!foe.met) { foe.met = true; event('met', foe); if (!kind(foe)) say('HERE COMES ' + called(foe.letter) + '!'); }
      foe.awake = true;
    }
    for (const it of run.gates) if (seen[it.y][it.x] && !it.met) { it.met = true; event('met', it); say('A ' + (it.what === 'WALL' ? 'CRACKED WALL' : it.what) + ' IS IN THE WAY.' + (x === it.from.x && y === it.from.y ? ' YOU ARE STANDING ON ' + (kind(it) ? a(kind(it).name) : called(it.letter)) + '.' : '')); }
    for (const it of run.springs) if (seen[it.y][it.x] && !it.met) { it.met = true; event('met', it); say('A LITTLE SPRING. IT SMELLS FORGETFUL.'); }
    if (run.sight && named('!', 'CANDLE')) {         // after all that, so what it shows sleeps on
      const far = run.steps(x, y);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (far[j][i] >= 0 && far[j][i] <= run.sight) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) see(i + u, j + v);
    }
  }

  // ---- the escape ----
  // Static takes the squares farthest from the stairs first, by walking distance, and moves as fast as you do
  function grab() {
    run.thing.taken = true;
    for (const p of run.gates) if (!p.by) { p.by = Vague.helps.R.find(it => it.past === p.what); run.map[p.y][p.x] = Vague.floor.HALL; }      // the way back is always open
    const deep = run.steps(run.stairs.x, run.stairs.y), from = deep[hero.y][hero.x], edge = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (deep[y][x] >= 0) edge.push([x, y]);
    for (const [x, y] of edge) for (const [dx, dy] of WAYS) if (inside(x + dx, y + dy) && deep[y + dy][x + dx] < 0) { deep[y + dy][x + dx] = deep[y][x]; edge.push([x + dx, y + dy]); }      // rock goes along with the floor beside it
    run.escape = { deep, front: from + LEAD };
    // some of what you met is back, between you and the stairs
    const between = run.rooms.filter(r => { const d = deep[r.y][r.x]; return d > 4 && d < from - 5; });
    for (let n = 0; n < BACK && between.length; n++) {
      const r = between[roll(between.length)], x = r.x + roll(r.w), y = r.y + roll(r.h);
      if (free(x, y) && !(x === run.stairs.x && y === run.stairs.y)) run.foes.push(fresh(LETTERS[roll(LETTERS.length)], { x, y }));
    }
    run.wakeAll();
    say('YOU HAVE THE THING OF GREAT IMPORTANCE!'); say('THE DUNGEON IS TURNING TO STATIC. RUN!');
    event('thing', hero);
  }
  run.lost = (x, y) => !!run.escape && run.escape.deep[y][x] > run.escape.front;
  function dissolve() {
    run.escape.front--;
    run.foes = run.foes.filter(foe => !run.lost(foe.x, foe.y));
    if (!run.lost(hero.x, hero.y)) return;
    run.hearts = Math.max(0, run.hearts - STATIC);
    event('hurt', hero, { hit: STATIC }); say('YOU ARE GOING FUZZY!');
    if (!run.hearts) { run.ended = 'LOST IN THE STATIC'; lose(); }
  }
  function out() {
    ask('THING', () => { run.over = 'won'; event('won', hero); }, [Vague.manual]);      // the one time there's no choice
  }

  // ---- naming ----
  function ask(letter, then, options = Vague.every[letter]) { run.choice = { letter, options, then }; }
  run.canPick = it => run.gold + it.gold >= 0;
  run.choose = n => {
    const { letter, options, then } = run.choice, picked = options[n];
    if (!run.canPick(picked)) return false;
    run.names[letter] = picked; run.choice = null;
    if (letter !== 'THING') run.wrote[letter] = picked;                               // the last thing each letter was, for the manual
    if (picked.gold < 0) { run.gold += picked.gold; event('paid', hero, { cost: -picked.gold }); }
    for (const foe of run.foes) if (foe.letter === letter) { foe.health = Math.max(1, picked.health - (foe.singed || 0)); if (run.seen[foe.y][foe.x]) event('named', foe); }
    say('OH, RIGHT. ' + (letter === 'THING' ? 'THE ' + picked.name : a(picked.name)) + '.');
    if (letter === '@') { say(picked.does); survey(); event('named', hero); }
    if (run.tool && run.tool.letter === letter && letter === '!' && !picked.shove) {      // it was in your hand all along
      run.tool = null;
      if (picked.name === 'CANDLE') brighter(); else run.pocket = run.pocket || some();
    }
    then();
    return true;
  };

  // ---- what things can do on their turn (things.js) ----
  const away = (p, x, y) => Math.abs(p.x - x) + Math.abs(p.y - y);
  const beside = run.beside = me => away(me, hero.x, hero.y) === 1;
  run.near = (me, far) => run.seen[me.y][me.x] && away(me, hero.x, hero.y) <= far;
  const empty = (x, y) => !at(run.foes, x, y) && !(hero.x === x && hero.y === y), free = (x, y) => open(x, y) && empty(x, y);
  const go = (me, [x, y]) => { me.x = x; me.y = y; };
  const around = (p, ok = free) => WAYS.map(([dx, dy]) => [p.x + dx, p.y + dy]).filter(([x, y]) => ok(x, y));
  const straight = (p, q) => Math.hypot(p[0] - hero.x, p[1] - hero.y) - Math.hypot(q[0] - hero.x, q[1] - hero.y);
  run.step = me => {                                 // one square closer, on foot. of two ways as short, the one that closes the longer gap
    if (beside(me)) return;
    const far = run.trail, best = around(me).filter(([x, y]) => far[y][x] < far[me.y][me.x]).sort(straight);
    if (best.length) go(me, best[0]);
  };
  run.drift = me => {                                // one square closer, through anything
    const best = around(me, (x, y) => inside(x, y) && empty(x, y)).sort(straight);
    if (!beside(me) && best.length) go(me, best[0]);
  };
  run.flee = me => { const far = run.trail, best = around(me).sort((p, q) => far[q[1]][q[0]] - far[p[1]][p[0]]); if (best.length && far[best[0][1]][best[0][0]] > far[me.y][me.x]) go(me, best[0]); };
  run.wander = me => { const ways = around(me); if (ways.length) go(me, ways[roll(ways.length)]); };
  run.shift = (me, dx, dy) => { if (!free(me.x + dx, me.y + dy)) return false; go(me, [me.x + dx, me.y + dy]); return true; };
  run.appear = me => { const ways = around(hero); if (!ways.length) return; event('poof', me); go(me, ways[roll(ways.length)]); event('poof', me); };
  run.hurt = me => {
    const { ended, name } = kind(me), tool = holding();
    let { hit } = kind(me);
    if (!hit) return false;
    if (am('ATTORNEY') && !me.objected) { me.objected = true; event('object', hero); say('OBJECTION! THE ' + name + ' HAS TO START OVER.'); return false; }
    if (run.shield) { run.shield--; event('block', hero); say('YOUR SHIELD STOPS THE ' + name + '.' + (run.shield ? '' : ' THEN IT BREAKS.')); return false; }
    if (am('ARCHAEOLOGIST') && name === 'SNAKE') hit++;
    const less = tool && tool.block ? Math.min(hit, tool.block) : 0;
    hit -= less;
    run.hearts = Math.max(0, run.hearts - hit);
    if (hit) event('hurt', hero, { hit }); else event('block', hero);
    say(hit ? 'THE ' + name + ' GETS YOU FOR ' + hit + '.' : 'YOUR ' + tool.name + ' STOPS THE ' + name + '.');
    if (less) wear();
    if (!run.hearts && !run.over) { run.ended = ended; lose(); }
    return hit > 0;
  };
  function lose() { run.over = 'lost'; run.fee = Math.ceil(run.gold / 10); run.gold -= run.fee; }      // Rogue took a tenth, too
  run.hunt = me => { if (beside(me)) run.hurt(me); else run.step(me); };
  run.leave = (me, text) => { take(run.foes, me); say(text); };
  run.wakeAll = () => run.foes.forEach(f => f.awake = true);
  run.stun = text => { stunned = true; say(text); };
  run.eat = (much = MEAL) => { run.hearts = Math.min(HEARTS, run.hearts + much); event('ate', hero, { much }); };
  run.muddle = () => {                               // one letter you know, forgotten. never yourself
    const know = Object.keys(run.names).filter(letter => letter !== 'O' && letter !== '@');
    if (!know.length) return false;
    const letter = know[roll(know.length)];
    forget([letter]); say('IT EATS YOUR MEMORY OF WHAT ' + called(letter) + ' IS!'); event('muddle', hero);
    return true;
  };
  run.aim = me => {                                  // the way to the hero, if there's a clear straight line to be seen
    if (!run.seen[me.y][me.x] || (me.x !== hero.x) === (me.y !== hero.y)) return null;
    const dx = Math.sign(hero.x - me.x), dy = Math.sign(hero.y - me.y);
    for (let x = me.x + dx, y = me.y + dy; x !== hero.x || y !== hero.y; x += dx, y += dy) if (!open(x, y)) return null;
    return [dx, dy];
  };
  run.shoot = (me, [dx, dy]) => {
    let { x, y } = me, struck = false;
    while (open(x + dx, y + dy) && !struck) { x += dx; y += dy; struck = x === hero.x && y === hero.y; }
    event('toast', me, { to: { x, y } });
    if (struck) run.hurt(me); else say('TOAST FLIES PAST. PHEW.');
  };
  run.steal = me => { me.has = run.pocket; run.pocket = null; say('HONK! THE ' + kind(me).name + ' HAS YOUR POTION!'); event('honk', me); };
  // for what happens as something is beaten
  run.comeBack = me => { me.health = 1; event('poof', me); };
  run.join = me => { const ways = around(me); if (!ways.length) return null; const p = ways[roll(ways.length)], foe = Object.assign(fresh(me.letter, { x: p[0], y: p[1] }), { awake: true, met: true }); run.foes.push(foe); event('poof', foe); return foe; };

  // ---- your turn ----
  function wear() { if (--run.tool.left <= 0) { say('YOUR ' + holding().name + ' WORE OUT.'); run.tool = null; } }
  // Nothing that can't hurt you is ever hit with a tool. retry: do this all again, once a name is settled. thrown: with a shuriken
  function bump(foe, dx, dy, retry, thrown = false) {
    const it = kind(foe);
    if (!it) { ask(foe.letter, retry); return; }
    if (it.hit && !thrown && run.tool && !holding()) { ask(run.tool.letter, retry); return; }
    if (it.shows && !run.names['@']) { ask('@', retry); return; }
    const tool = it.hit && !thrown ? holding() : null, reach = !beside(foe);
    if (thrown) { run.stars--; event('throw', hero, { to: { x: foe.x, y: foe.y } }); } else event('bump', hero, { dx, dy });
    event('strike', foe); foe.awake = true;
    foe.health -= it.hit ? (thrown ? 2 : 1) + (run.strong ? 1 : 0) + (tool && tool.power || 0) : 1;
    if (tool && (tool.power || tool.shove || reach)) wear();
    if (!beat(foe) && tool && tool.shove) for (let n = 0; n < tool.shove; n++) run.shift(foe, dx, dy);
    run.last = { dx, dy, hit: true };
    pass();
  }
  function beat(foe) {                               // -> whether that was the end of it
    const it = kind(foe);
    if (foe.health > 0 || it.saved && it.saved(foe, run)) return false;
    take(run.foes, foe); run.beaten.push(it);
    const pay = worth(Math.max(0, it.gold));
    run.gold += pay;
    say('YOU ' + it.beaten + '.' + (pay ? ' ' + pay + ' GOLD!' : ''));
    event('beaten', foe, { thing: it, pay });
    if (it.after) it.after(foe, run);
    if (foe.has) { if (run.pocket) run.items.push({ x: foe.x, y: foe.y, letter: '!', color: foe.has }); else run.pocket = foe.has; }
    return true;
  }
  const worth = gold => am('ATTENDANT') ? gold * 2 : gold;
  // Something in the way. Only the letter lying before it can help, and only if it's the right thing
  function tackle(gate, retry) {
    const it = kind(gate), what = gate.what === 'WALL' ? 'CRACKED WALL' : gate.what;
    if (hero.x !== gate.from.x || hero.y !== gate.from.y) { say('THE ' + what + ' IS NO USE FROM THIS SIDE.'); return; }
    if (!it) { ask(gate.letter, retry); return; }
    if (it.past !== gate.what) { say(a(it.name) + ' IS NO HELP WITH A ' + what + '.'); event('nope', gate); return; }
    gate.by = it; run.map[gate.y][gate.x] = Vague.floor.HALL;
    say(it.does); event('past', gate);
    run.last = null; look(); pass();
  }
  function inLine(dx, dy) {                          // the first creature that way, if it's in sight and worth throwing at
    for (let n = 1, { x, y } = hero; n <= FAR; n++) {
      x += dx; y += dy;
      if (!open(x, y) || !run.seen[y][x]) return null;
      const foe = at(run.foes, x, y);
      if (foe) return !kind(foe) || kind(foe).hit ? foe : null;
    }
    return null;
  }

  // ---- what's lying around ----
  // What stepping on each does. false leaves it there
  const uses = {
    APPLE: () => meal(MEAL, 'AN APPLE. CRUNCH.'),
    PIZZA: () => meal(MEAL * 2, 'PIZZA! STILL WARM, SOMEHOW.'),
    GOLD(it) { const n = worth(it.worth); run.gold += n; say(n + ' GOLD.' + (am('ARCHAEOLOGIST') ? ' IT BELONGS IN A MUSEUM.' : '')); event('gold', hero, { worth: n }); },
    EXPLOSIVES() { run.stars += STICKS; say(STICKS + ' EXPLOSIVES. THE BUTTON LIGHTS ONE.'); event('got', hero); },
    SHURIKEN() { run.stars += THROWS; say(THROWS + ' SHURIKEN. YOU HAVE ' + run.stars + '.'); event('got', hero); },
    POTION(it) {
      if (run.pocket) run.items.push({ x: it.x, y: it.y, letter: '!', color: run.pocket });
      run.pocket = it.color; event('got', hero);
      say('A POTION. ' + (run.tasted[it.color] ? 'THE ' + Vague.potions[run.tasted[it.color]].name + ' ONE.' : 'IT IS ' + it.color + '.'));
    },
    CANDLE() { brighter(); event('got', hero); },
  };
  function meal(much, words) { if (run.hearts >= HEARTS) { say('YOU ARE FULL. IT CAN WAIT.'); return false; } say(words); run.eat(much); }
  function brighter() { run.sight = Math.min(30, run.sight + (run.sight ? 6 : 18)); say(run.sight > 18 ? 'ANOTHER CANDLE. YOU SEE EVEN FARTHER.' : 'A CANDLE. YOU SEE FARTHER.'); }
  function hold(it) {                                // into your hand. something else in it is put down here
    const mine = run.tool, left = it.left || USES;
    if (mine && mine.letter === it.letter && mine.left >= left) return false;
    if (mine && mine.letter !== it.letter) run.items.push({ x: it.x, y: it.y, letter: mine.letter, left: mine.left, color: some() });
    run.tool = { letter: it.letter, left }; say('A ' + kind(it).name + '! ' + kind(it).does); event('got', hero);
  }
  // The fuse is as many moves as the blast is squares. So walk straight away, and you're just out of it, and whatever is on your heels isn't.
  // A blast is stopped by walls, and what can't hurt you isn't hurt by it
  run.light = () => {
    if (run.over || run.choice || !run.stars) return false;
    if (!run.names['*']) { ask('*', run.light); return true; }      // forgotten since you picked it up
    if (!named('*', 'EXPLOSIVES') || at(run.bombs, hero.x, hero.y)) return false;
    const far = run.steps(hero.x, hero.y), reach = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (far[y][x] >= 0 && far[y][x] < BLAST) reach.push({ x, y });
    run.stars--; run.bombs.push({ x: hero.x, y: hero.y, fuse: BLAST, reach }); say('FSSSSS... RUN!'); event('lit', hero);
    return true;
  };
  function burn() {
    for (const bomb of [...run.bombs]) {
      if (--bomb.fuse || run.over) continue;
      take(run.bombs, bomb);
      const near = p => !!at(bomb.reach, p.x, p.y);
      event('boom', bomb); say('BOOM!');
      for (const foe of run.foes.filter(near)) if (!kind(foe)) foe.singed = BLAST; else if (kind(foe).hit) { foe.health -= BLAST; event('strike', foe); beat(foe); }
      if (near(hero)) { run.hearts = Math.max(0, run.hearts - BLAST); event('hurt', hero, { hit: BLAST }); if (!run.hearts) { run.ended = 'STANDING TOO CLOSE TO ITS OWN EXPLOSIVES'; lose(); } }
    }
  }
  // -> whether it was a turn at all
  run.move = (dx, dy) => {
    const x = hero.x + dx, y = hero.y + dy, retry = () => run.move(dx, dy);
    if (run.over || run.choice) return false;
    let foe = at(run.foes, x, y);
    const gate = at(run.gates, x, y);
    if (gate && !gate.by && !foe && !run.ghostly) { tackle(gate, retry); return true; }
    if (!foe && !open(x, y) && !(run.ghostly && inside(x, y))) return false;
    const target = run.stars && named('*', 'SHURIKEN') && inLine(dx, dy);       // while there are any, every hit is a throw, near or far
    if (target) { bump(target, dx, dy, retry, true); return true; }
    if (!foe && holding() && holding().reach && open(x, y)) {
      foe = at(run.foes, x + dx, y + dy);
      if (foe && (!run.seen[foe.y][foe.x] || kind(foe) && !kind(foe).hit)) foe = null;
    }
    if (foe) { bump(foe, dx, dy, retry); return true; }
    const it = at(run.items, x, y);
    if (it && !kind(it)) { ask(it.letter, retry); return true; }
    hero.x = x; hero.y = y; run.last = { dx, dy };
    if (it) { take(run.items, it); if ((uses[kind(it).name] || hold)(it) === false) run.items.push(it); }
    if (run.thing && !run.thing.taken && x === run.thing.x && y === run.thing.y) { grab(); look(); return true; }
    if (x === run.stairs.x && y === run.stairs.y) {
      if (!run.thing) { descend(); return true; }
      if (run.thing.taken) { out(); return true; }
      say('NOT WITHOUT THE THING OF GREAT IMPORTANCE.');
    }
    if (at(run.springs, x, y)) say('A FORGETFUL SPRING. DRINK, AND YOU CHOOSE AGAIN.');
    look();
    if (am('ATHLETE') && ++run.strides % 4 === 0) event('stride', hero); else pass();
    return true;
  };
  run.wait = () => { if (!run.over && !run.choice) { run.last = null; pass(); } };
  run.drink = () => {
    if (run.over || run.choice) return;
    if (at(run.springs, hero.x, hero.y)) { run.last = null; say(Vague.potions.forgetful.says); event('drank', hero, { color: 'BLUE' }); does.forgetful('FROM A SPRING'); look(); pass(); return; }
    if (!run.pocket) { say('YOUR POCKET IS EMPTY.'); return; }
    const color = run.pocket, name = effects[colors.indexOf(color)];
    run.pocket = null; run.tasted[color] = name; run.last = null;
    say(Vague.potions[name].says); event('drank', hero, { color });
    does[name]('SOMETHING ' + color);
    look(); pass();
  };
  const does = {
    healthy() { run.hearts = HEARTS; },
    strong() { run.strong = true; },
    ghostly() { run.ghostly = GHOSTLY; },
    burpy() {
      for (const foe of run.foes.filter(f => run.seen[f.y][f.x]).sort((p, q) => away(q, hero.x, hero.y) - away(p, hero.x, hero.y))) {
        const wide = Math.abs(foe.x - hero.x) >= Math.abs(foe.y - hero.y), dx = wide ? Math.sign(foe.x - hero.x) : 0, dy = wide ? 0 : Math.sign(foe.y - hero.y);
        for (let n = 0; n < 3; n++) run.shift(foe, dx, dy);
      }
      event('burp', hero); run.wakeAll();
    },
    forgetful(what) {                                // even what's in your hand is a letter again, and so are you
      run.forgot = what; forget(Object.keys(run.names)); event('forgot', hero);
    },
  };
  function forget(letters) {
    for (const letter of letters) { delete run.names[letter]; announced.delete(letter); }
    for (const foe of run.foes.filter(foe => letters.includes(foe.letter))) {
      if (foe.has) run.items.push({ x: foe.x, y: foe.y, letter: '!', color: foe.has });
      take(run.foes, foe);
      const now = Object.assign(fresh(foe.letter, foe), { id: foe.id, awake: foe.awake, met: foe.met });
      if (!open(now.x, now.y)) settle(now);
      run.foes.push(now);
    }
  }
  // Out of a wall, to the nearest floor
  function settle(who) {
    let best = null, least = Infinity;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (free(x, y) && !(x === run.stairs.x && y === run.stairs.y) && away(who, x, y) < least) { least = away(who, x, y); best = [x, y]; }
    go(who, best);
  }

  // ---- everyone else's turn ----
  function pass() {
    stunned = false;
    run.turn++;
    if (run.turn % HEAL === 0 && run.hearts < HEARTS) run.hearts++;
    if (run.ghostly && !--run.ghostly) { say('YOU ARE SOLID AGAIN.'); if (!open(hero.x, hero.y)) { settle(hero); look(); } }
    if (run.escape) dissolve();
    if (!run.over) burn();
    run.trail = run.steps(hero.x, hero.y);
    queue = [...run.foes];
    others();
  }
  function others() {                                // stops for a name, and carries on from there
    while (queue.length && !run.over) {
      const foe = queue[0], it = kind(foe);
      if (foe.awake && run.foes.includes(foe)) {
        if (!it && beside(foe)) { ask(foe.letter, others); return; }
        if (!it) run.step(foe); else if (it.act) it.act(foe, run); else run.hunt(foe);
      }
      queue.shift();
    }
    if (run.over) return;
    look();
    if (stunned) { run.last = null; pass(); }
  }

  // How it all went, for the last page
  run.tale = () => {
    const best = [...new Set(run.beaten)].sort((p, q) => q.gold - p.gold).slice(0, 2);
    return ['THE ' + (run.names['@'] ? run.names['@'].name : '@') + ' WENT DOWN TO FLOOR ' + run.floor + '.', ...best.map(it => 'IT ' + it.beaten + '.'),
      ...(run.forgot ? ['IT DRANK ' + run.forgot + ', AND FORGOT EVERYTHING.'] : []),
      ...(run.over === 'won' ? ['IT GOT OUT WITH ' + run.gold + ' GOLD, AND THE THING OF GREAT IMPORTANCE.', 'THAT WAS THE MANUAL, WHICH SAYS IT IS SUPPOSED TO BE MEMORIES.']
        : [...(run.escape ? ['IT HAD THE THING OF GREAT IMPORTANCE IN ITS HANDS.'] : []), 'IT WAS ' + run.ended + '.', ...(run.fee ? ['THE DUNGEON KEEPS ' + run.fee + ' OF ITS ' + (run.fee + run.gold) + ' GOLD.'] : [])])];
  };

  descend();
  say('FIND THE STAIRS DOWN.');
  return run;
};
