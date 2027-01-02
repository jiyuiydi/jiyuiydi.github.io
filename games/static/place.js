'use strict';
// A place you can walk around: the player and GOAT step from tile to tile.
//
// A quick tap on the direction behind the player only turns them around. Holding it, or pressing any other direction, takes a step.
//
// Place({
//   w, d            size in tiles
//   pad             how many tiles of ground to draw past the edges
//   back            color past the ground
//   fade            { from, to }  optional, the x where the world starts to turn to static, and where it's all static. for an edge that leads away
//   ground(g)       paints the floor once, along with anything that is always behind the player
//   open(x, y)      can this tile be walked on? (solids are blocked already)
//   solids          from Iso.solid
//   things          { x, y, dir?, label, act(place), top?, game? }  top: how high the label floats. used by facing dir from the tile in front. no dir: from any side
//                   second(): optional, what the other button does there right now, as { label, act(place) }, or null for the usual
//                   game: one of Games. seen from further back, it makes the player think (thoughts.js)
//   exits           { x, y, dir, to, at: [x, y, dir], door?, unless? }  leaves when stepped into. door ones can be tapped above the ground
//                   unless(): optional, what the player thinks instead of leaving, or nothing if they can go
//   doors           { x, y, dir, inside }  on a building's wall. they open for the people in people.js
//   indoors         true for a room, where the edge is a doorway instead of open country
//   machines        what people can play here, see people.js
//   browse          tiles to stand and look at something, for the people in people.js, as [x, y, dir]
//   staff           optional, people who stay where they are and can be talked to from there: { x, y, look, adult, ... }, see talk.js
//   mirror          optional, { x0, x1, z, h, solids, shine(g) }, one on the wall along the top right (y = 0). whoever is in front of it shows in it, along
//                   with solids, which are made for the other side of the wall, at -y. the floor in it is part of ground(). shine: painted on the glass
//   moving()        optional, more items to draw in depth order each frame
//   left(to)        optional, called as the player goes to another place. it can return something to say there
//   over(g, time)   optional, drawn over everything, such as darkness
//   arrive(place)   optional, called when the player has just come in. place.shock(text) and place.cheer(text) say something with feeling
// })
// Or, for a place that changes over the years, Place(facts => ({ all that }), () => facts). The facts are plain data out of Today.world. When they're
// different, the place is made again from the new ones. So it always fits the year, and nothing in it has to ask which year that is.
const Places = {};
const DOOR = { w: 24, h: 58 };                       // a doorway in pixels. a grown-up is 48 tall

// The floating joystick (stick.js). The tiles run diagonally, so each of the 4 ways gets its own diagonal, and the straight way that key already means: pushing right goes right and down
const Strolling = Stick(), stroll = () => { const way = Strolling.way; return way ? { '1,0': 'right', '1,1': 'right', '0,1': 'down', '-1,1': 'down', '-1,0': 'left', '-1,-1': 'left', '0,-1': 'up', '1,-1': 'up' }[way.join()] : undefined; };

function Place(make, look = () => null) {
  let def, blocked, doors, version;                  // version: what this place is like now. see settle()
  const versions = new Map();                        // the ones made so far, by their facts
  settle();
  const TILE_TIME = def.indoors ? 0.23 : 0.14;       // seconds a step takes. outdoors the player runs
  const { HALF_W, HALF_H, at } = Iso;
  const player = { x: 0, y: 0, px: 0, py: 0, dir: 1, steps: 0 }, goat = { x: 0, y: 0, px: 0, py: 0, hops: 0 };   // px, py: the tile being left
  const TURN = 0.13;                                 // seconds the direction behind them is held before turning around becomes walking
  let turning = 0;                                   // how much of that is left
  let t = 1, walking = false, route = [], then = null, time = 0, message = null, camera = [0, 0];
  let staring = { at: null, since: 0 }, bubble = null;       // at: the game straight ahead. bubble: where the thought is, to tap
  let leap = null;                                   // GOAT on its way into the player's life: { from: [x, y, z], t }
  let flying = [], proud = 0, bag = null;            // mementos on their way to the player, how much longer to be happy about one, and where the bag is
  let calling = null, beside = null, hail = null;    // calling: { who, call }, someone on their way over to talk. beside: who the primary button would call. hail: where that prompt is, to tap
  let hunter = null;                                 // someone who wants their game back, and is running after the player: { who, call, here }. here: they've caught up
  let talking = false, raised = 0;                   // while talking the view goes up, so nobody is behind the words. raised: how far that is, 0 to 1
  let other = null;                                  // where the prompt for the other button is, to tap
  let shocked = 0;                                   // how much longer to stand there with both hands on your head

  function settle() {
    const facts = look(), key = JSON.stringify(facts);
    if (!versions.has(key)) {
      const v = { def: typeof make === 'function' ? make(facts) : make, blocked: new Set(), floor: null };
      for (const s of v.def.solids) for (let x = s.x0; x < s.x1; x++) for (let y = s.y0; y < s.y1; y++) v.blocked.add(x + ',' + y);
      versions.set(key, v);
    }
    version = versions.get(key); ({ def, blocked } = version); doors = def.doors || [];
  }
  if (typeof make === 'function') Today.watch(settle);
  const canStand = (x, y) => x >= 0 && y >= 0 && x < def.w && y < def.d && !blocked.has(x + ',' + y) && (!def.open || def.open(x, y));
  const inFront = list => list.find(i => i.x === player.x + Dir.dx[player.dir] && i.y === player.y + Dir.dy[player.dir]
    && (i.dir === undefined || i.dir === player.dir));

  function enter(x, y, dir) {
    Object.assign(player, { x, y, px: x, py: y, dir });
    const gx = x - Dir.dx[dir], gy = y - Dir.dy[dir], fits = canStand(gx, gy) || def.exits.some(e => e.x === gx && e.y === gy && !e.door);
    goat.x = goat.px = fits ? gx : x; goat.y = goat.py = fits ? gy : y;
    t = 1; walking = false; turning = 0; route = []; then = null; message = null; leap = null; staring = { at: null, since: 0 }; flying = []; proud = shocked = raised = 0; talking = false; hangUp(); if (hunter) hunter.call.off = true; hunter = null; beside = null;
    Engine.set(place);
    if (def.arrive) def.arrive(place);
  }
  // Mementos fly from (x, y, z) up and over to the player, one after another
  function receive(ids, x, y, z) { ids.forEach((id, n) => flying.push({ id, from: [x, y, z], t: -0.35 - n * 0.6 })); }
  function fly(dt) {
    proud = Math.max(0, proud - dt); shocked = Math.max(0, shocked - dt);
    if (message && message.goat) return;             // GOAT is talking, so they wait
    for (const f of flying) {
      const before = f.t;
      f.t += dt / 1.3;
      if (before < 0 && f.t >= 0) Sound.tone(300, 1200, 0.9, 0.04, 'triangle');
      if (f.t < 1) continue;
      proud = 1.1; Inventory.landed(); Sound.tone(660, 990, 0.12); say(Mementos[f.id].name + '! IT IS YOURS TO KEEP.');
    }
    flying = flying.filter(f => f.t < 1);
  }
  function say(text) { message = { text, left: 1.5 + text.length * 0.06 }; }
  function shock(text) { say(text); shocked = 2.4; Sound.groan(1); }
  function cheer(text) { say(text); proud = 1.6; [523, 659, 784].forEach((n, i) => Sound.tone(n, n, 0.2 + i * 0.12, 0.03)); }
  const lying = () => Quarters.lying().filter(q => Places[q.place] === place);
  // GOAT talks like a computer in an old movie: green, and one letter at a time
  const TYPING = 14;                                 // letters a second
  function talk(text) { message = { text, goat: true, age: 0, left: 2.5 + text.length * (0.06 + 1 / TYPING) }; }
  function type(dt) {
    const before = Math.floor(message.age * TYPING), now = Math.floor((message.age += dt) * TYPING);
    if (now !== before && now <= message.text.length && message.text[now - 1] !== ' ') Sound.tone(880, 880, 0.03, 0.02, 'square');
  }

  // GOAT leaps from (x, y, z), over to the floor beside the player, and stays for good. brings: a memento it has with it, which is in the bag when it lands.
  // Nothing is said about that one, so it doesn't take anything away from GOAT. toward: the direction from the player to land in, if there's room
  function meetGoat(x, y, z, { brings, toward } = {}) {
    if (Goat.met || leap) return;
    const side = [...(toward === undefined ? [] : [toward]), ...[1, 3, 2].map(n => (player.dir + n) % 4)].find(n => canStand(player.x + Dir.dx[n], player.y + Dir.dy[n]));
    goat.x = goat.px = player.x + (side === undefined ? 0 : Dir.dx[side]); goat.y = goat.py = player.y + (side === undefined ? 0 : Dir.dy[side]);
    leap = { from: [x, y, z], t: 0, brings }; message = null;
    Sound.hiss(0.35, 0.05); Sound.tone(200, 1100, 0.5, 0.05, 'triangle');
  }
  function leaping(dt) {
    leap.t += dt / 1.2;
    if (leap.t < 1) return;
    const { brings } = leap;
    leap = null; Goat.meet();
    if (brings && !Inventory.has(brings)) { Inventory.add(brings); Inventory.landed(); }
    Sound.tone(180, 90, 0.12, 0.08); talk('I\'M COMING WITH YOU.');
  }
  function drawLeap(g) {
    const k = Math.min(1, leap.t), [fx, fy, z] = leap.from, x = fx + (goat.x + 0.5 - fx) * k, y = fy + (goat.y + 0.5 - fy) * k, high = z * (1 - k) + Math.sin(k * Math.PI) * 46, [sx, sy] = at(x, y).map(Math.round), spins = k * 5;
    Goat.draw(g, sx, sy, Math.floor(spins), k < 1 ? spins % 1 : 1, time, high);
    const [bx, by] = at(fx, fy, z);                  // it leaves a little static behind
    for (let n = 0; n < 34 * (1 - k); n++) { const v = 90 + Math.random() * 165 | 0, near = n % 2; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.round((near ? bx : sx) + (Math.random() - 0.5) * 22), Math.round((near ? by - 4 : sy - high - 9) + (Math.random() - 0.5) * 22), 2, 1); }
  }

  function step(dir) {
    player.dir = dir;
    const exit = inFront(def.exits);
    const stop = exit && exit.unless && exit.unless();
    if (stop) { walking = false; say(stop); return; }
    if (exit) { walking = false; Engine.tune(() => { const news = def.left && def.left(exit.to); Places[exit.to].enter(...exit.at); if (news) Places[exit.to].say(news); }); return; }
    const x = player.x + Dir.dx[dir], y = player.y + Dir.dy[dir];
    if (!canStand(x, y)) { walking = false; return; }
    Object.assign(goat, { px: goat.x, py: goat.y, x: player.x, y: player.y, hops: goat.hops + 1 });
    Object.assign(player, { px: player.x, py: player.y, x, y, steps: player.steps + 1 });
    walking = true;
  }

  // Standing still with a game straight ahead brings a thought, but not from right up against it or more than SIGHT tiles away, and not for long
  const SOON = 0.25, THINK = 3, SIGHT = 4;
  function ahead() {
    for (let x = player.x, y = player.y, n = 1; n <= SIGHT; n++) {
      x += Dir.dx[player.dir]; y += Dir.dy[player.dir];
      const thing = def.things.find(i => i.game && i.x === x && i.y === y && i.dir === player.dir);
      if (thing) return n > 1 ? thing : null;
      if (!canStand(x, y)) return null;
    }
    return null;
  }
  function stare(dt) {
    const at = t >= 1 && !walking && !route.length && !flying.length ? ahead() : null;
    if (at !== staring.at) staring = { at, since: 0 }; else staring.since += dt;
  }
  const thought = () => staring.at && staring.since >= SOON && staring.since < SOON + THINK ? staring.at.game : null;
  function ponder() { const game = thought(); staring.since = SOON + THINK; Thoughts.open(game); }

  const second = () => { const thing = t >= 1 && !walking && !leap && !flying.length && inFront(def.things); return thing && thing.second ? thing.second() : null; };

  // ---- talking to people ----
  const EARSHOT = 5;                                 // tiles
  const listeners = () => { const near = p => Math.hypot(p.x - player.x, p.y - player.y); return [...People.around(place, EARSHOT), ...(def.staff || []).filter(p => near(p) <= EARSHOT)].sort((a, b) => Math.round(near(a)) - Math.round(near(b))); };
  function hangUp() { if (calling) calling.call.off = true; calling = null; }      // changed our mind, so they go back
  function converse(who, done, hound) { message = null; route = []; then = null; walking = false; player.dir = People.facing(player, who); talking = true; Talk.open(who, () => { talking = false; done(); }, hound); }
  // Outside, whoever is waiting to get a game back comes running when they see the player
  const SIGHTED = 8;
  function beware() {
    if (def.indoors || leap || calling) return;
    if (!hunter) {
      const who = People.around(place, SIGHTED).find(Talk.due);
      if (who) { const it = hunter = { who, here: false }; it.call = People.summon(who, () => { it.here = true; }, true); Sound.tone(500, 900, 0.12, 0.05); Sound.tone(900, 700, 0.25, 0.04); }
    } else if (hunter.call.off) { Talk.tired(hunter.who); hunter = null; }      // got away, for now
    else if (hunter.here && t >= 1) { const { who, call } = hunter; hunter = null; converse(who, () => { call.over = true; }, true); }
  }
  function talkTo(who) {
    message = null; route = []; then = null;
    const meet = done => converse(who, done);
    if (!People.everyone.includes(who)) { meet(() => { }); return; }      // they stay behind their counter
    hangUp(); Sound.tone(520, 780, 0.09, 0.03);
    const call = People.summon(who, () => { calling = null; meet(() => { call.over = true; }); });
    calling = { who, call, left: 6 };
  }
  function lookAround(dt) {                          // who would come. it doesn't jump back and forth between two people who are about as near
    if (calling && (calling.left -= dt) < 0) hangUp();
    const quiet = t >= 1 && !walking && !route.length && !message && !leap && !flying.length && !calling && !thought() && !inFront(def.things);
    const list = quiet ? listeners() : [], far = p => Math.hypot(p.x - player.x, p.y - player.y);
    if (!list.includes(beside) || far(beside) > far(list[0]) + 1.5) beside = list[0] || null;
  }

  const pushed = () => Input.direction() || stroll();      // which way they're told to walk, by key or by finger
  function idle(dt) { if (Engine.top() !== place) Strolling.drop(); time += dt; raised = Math.max(0, Math.min(1, raised + (talking ? dt : -dt) * 4)); People.update(place); }

  function update(dt) {
    idle(dt); fly(dt);
    if (Input.hit('cancel')) { Pause.open(); return; }
    if (leap) { leaping(dt); return; }
    if (message && message.goat) type(dt);
    if (message && (message.left -= dt) <= 0) message = null;
    if (pushed()) { route = []; then = null; hangUp(); }
    if (t < 1) t += dt / TILE_TIME;
    beware(); if (talking) return;                   // between two steps, so running past someone doesn't get the player away
    const quarter = t > 0.6 && lying().find(q => q.x === player.x && q.y === player.y);
    if (quarter) { Quarters.find(quarter.id); proud = 1; say('YOU FOUND A QUARTER!'); }
    if (t >= 1) {
      const name = pushed(), dir = name ? Dir[name] : route.shift(), extra = t - 1, turn = name && !walking && dir === (player.dir + 2) % 4;
      t = 1;
      if (turn) { player.dir = dir; turning = TURN; } else turning = name ? turning - dt : 0;
      if (dir === undefined) {
        walking = false;
        if (then) { const act = then; then = null; act(); }
      } else if (turning <= 0) {
        const before = player.steps;
        step(dir);
        if (player.steps !== before) t = Math.min(extra, 0.5);
      }
    }
    stare(dt); lookAround(dt);
    if (Input.hit('fire') && !leap) {                // a thought comes first, then whatever is right here, or else it's the bag
      if (thought()) { ponder(); return; }
      const here = second(); if (here) { here.act(place); return; }
      if (!Inventory.empty) { Inventory.open(); return; }
    }
    if (Input.hit('action') && t >= 1) {
      const thing = inFront(def.things);
      if (thing) thing.act(place); else if (message) message = null; else if (beside) talkTo(beside);
    }
  }

  // The way to the reachable tile nearest to (x, y), as a list of directions. avoid(x, y): tiles to go around.
  function findWay(x, y, start = player, avoid) {
    const from = new Map([[start.x + ',' + start.y, null]]), queue = [[start.x, start.y]];
    let best = queue[0], bestGap = Infinity;
    for (const [cx, cy] of queue) {
      const gap = Math.hypot(cx - x, cy - y);
      if (gap < bestGap) { bestGap = gap; best = [cx, cy]; }
      for (let dir = 0; dir < 4; dir++) {
        const nx = cx + Dir.dx[dir], ny = cy + Dir.dy[dir], key = nx + ',' + ny;
        if (from.has(key) || !canStand(nx, ny) || avoid && avoid(nx, ny)) continue;
        from.set(key, { x: cx, y: cy, dir }); queue.push([nx, ny]);
      }
    }
    const way = [];
    for (let s = from.get(best.join()); s; s = from.get(s.x + ',' + s.y)) way.unshift(s.dir);
    return { way, exact: bestGap === 0 };
  }

  function pointer(type, sx, sy, id, buttons) {
    if (type === 'move') { Strolling.move(id, sx, sy); return; }
    if (type === 'up') { const tap = Strolling.up(id); if (tap && !leap) walkTo(...tap); return; }
    if (leap) return;
    if (thought() && (buttons === 2 || bubble && sx >= bubble.x && sx < bubble.x + bubble.w && sy >= bubble.y && sy < bubble.y + bubble.h)) { ponder(); return; }
    if (other && second() && (buttons === 2 || sx >= other.x && sx < other.x + other.w && sy >= other.y && sy < other.y + other.h)) { second().act(place); return; }
    if (hail && beside && sx >= hail.x && sx < hail.x + hail.w && sy >= hail.y && sy < hail.y + hail.h) { talkTo(beside); return; }
    if (bag && sx >= bag.x && sx < bag.x + bag.w && sy >= bag.y && sy < bag.y + bag.h) { Inventory.open(); return; }
    if (buttons === undefined && !Strolling.on) { Strolling.down(id, sx, sy, place.px); return; }      // a finger: it may be about to drag
    walkTo(sx, sy);
  }
  function walkTo(sx, sy) {                          // a click or a tap there
    sx -= camera[0]; sy -= camera[1];
    const [gx, gy] = Iso.ground(sx, sy).map(Math.floor);
    const touches = i => { const [cx, cy] = at(i.x + 0.5, i.y + 0.5); return Math.abs(sx - cx) < HALF_W && sy > cy - DOOR.h && sy < cy + HALF_H; };
    const target = def.things.find(touches) || def.exits.find(e => e.door ? touches(e) : e.x === gx && e.y === gy);
    message = null; then = null; hangUp();
    const hit = !target && [...People.around(place, 99), ...(def.staff || [])].find(p => { const [cx, cy] = at(p.x + 0.5, p.y + 0.5); return Math.abs(sx - cx) < 10 && sy > cy - (p.adult ? 50 : 38) && sy < cy + 4; });
    if (hit) {                                       // someone. from too far away, go closer first
      const call = () => { if (listeners().includes(hit)) talkTo(hit); };
      if (listeners().includes(hit)) call(); else { route = findWay(hit.x, hit.y).way.slice(0, -2); then = call; }
      return;
    }
    if (!target) { route = findWay(gx, gy).way; return; }
    const ways = (target.dir === undefined ? [0, 1, 2, 3] : [target.dir]).map(dir => ({ dir, ...findWay(target.x - Dir.dx[dir], target.y - Dir.dy[dir]) }));
    const { way, exact, dir } = ways.sort((a, b) => b.exact - a.exact || a.way.length - b.way.length)[0];       // from the nearest side, if any will do
    route = way;
    if (!exact) return;
    route.push(dir);
    if (target.act) then = () => target.act(place);
  }

  // How far gone the world is here, from 0 to 1
  const gone = x => def.fade ? Math.min(1, Math.max(0, (x - def.fade.from) / (def.fade.to - def.fade.from))) : 0;
  const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], still = matchMedia('(prefers-reduced-motion: reduce)');
  function dissolve(g, floor) {
    const { width: w, height: h } = floor.art, art = g.getImageData(0, 0, w, h), d = art.data;
    for (let j = 0, i = 0; j < h; j++) for (let n = 0; n < w; n++, i += 4) {
      const k = gone(Iso.ground(n + floor.x, j + floor.y)[0]);
      if (!d[i + 3] || k * 16 <= DITHER[(j & 3) * 4 + (n & 3)]) continue;
      const v = Math.random() < 0.3 * (1 - k) + 0.02 ? 60 + Math.random() * 110 : 0;      // specks, mostly where it begins
      d[i] = 16 + v; d[i + 1] = 16 + v; d[i + 2] = 24 + v;
    }
    g.putImageData(art, 0, 0);
  }
  function twinkle(g) {                              // the static is alive
    const { from, to } = def.fade;
    for (let n = 0; n < 260; n++) {
      const k = Math.random(), [sx, sy] = at(from + (to - from) * (0.25 + k), player.y + (Math.random() - 0.5) * 44).map(Math.round), v = 50 + Math.random() * 150 * (1.2 - k) | 0;
      g.fillStyle = `rgb(${v},${v},${v + 8})`; g.fillRect(sx, sy, 1 + n % 2, 1);
    }
  }

  function paintFloor() {
    const p = def.pad, w = (def.w + def.d + 4 * p) * HALF_W, h = (def.w + def.d + 4 * p) * HALF_H + 120;
    const floor = version.floor = { art: makeCanvas(w, h), x: -(def.d + 2 * p) * HALF_W, y: -2 * p * HALF_H - 110 };
    const g = floor.art.getContext('2d');
    g.translate(-floor.x, -floor.y);
    def.ground(g);
    if (def.fade) dissolve(g, floor);
  }

  // A small tag over someone's head, or while they're on their way, only a dot-dot-dot
  function drawHail(g, W) {
    const after = hunter && !hunter.here, who = after ? hunter.who : calling ? calling.who : beside; hail = null;
    if (!who) return;
    const k = who.k === undefined ? 1 : who.k, px = who.px === undefined ? who.x : who.px, py = who.py === undefined ? who.y : who.py;
    const [x, y] = at(px + (who.x - px) * k + 0.5, py + (who.y - py) * k + 0.5, (who.adult ? 66 : 53) + Math.round(Math.sin(time * 4))).map(Math.round);
    const key = after || calling || Input.touch ? '' : Input.name('action'), text = after ? (Math.floor(time * 2) % 3 ? 'HEY!' : 'MY GAME!') : calling ? '...' : 'TALK TO ' + who.look.initials, keyW = key ? Font.width(key) + 5 : 0, w = Font.width(text) + 8 + keyW, left = Math.round(Math.max(3 - camera[0], Math.min(W - w - 3 - camera[0], x - w / 2)));
    g.fillStyle = after ? '#ffcf5a' : '#f4f1e4'; g.fillRect(left, y, w, 11); g.fillRect(left + 1, y - 1, w - 2, 13); g.fillRect(x - 2, y + 12, 4, 1); g.fillRect(x - 1, y + 13, 2, 1);
    if (key) { g.fillStyle = '#101018'; g.fillRect(left + 2, y + 1, keyW - 1, 9); Font.draw(g, key, left + 4, y + 3, '#f4f1e4'); }
    Font.draw(g, text, left + 4 + keyW, y + 3, '#101018');
    if (!calling && !after) hail = { x: left + camera[0] - 2, y: y + camera[1] - 4, w: w + 4, h: 20 };
  }

  function drawPrompt(g, thing, W) {                    // one line for each button that does something here. the last one points at the thing
    const more = thing.second && thing.second(), [x, y] = at(thing.x + 0.5, thing.y + 0.5, (thing.top || 66) + Math.round(Math.sin(time * 4)));
    const line = (button, label, y, color) => {
      const name = Input.name(button), key = Input.touch ? 0 : Font.width(name) + 4, w = Font.width(label) + 10 + (key ? key + 1 : 0), left = Math.round(Math.max(3 - camera[0], Math.min(W - w - 3 - camera[0], x - w / 2)));      // never past the edge
      g.fillStyle = '#101018'; g.fillRect(left, y, w, 11); g.fillRect(left + 1, y - 1, w - 2, 13);
      if (!Input.touch) { g.fillStyle = color; g.fillRect(left + 3, y + 1, key, 9); Font.draw(g, name, left + 5, y + 3, '#101018'); }
      Font.draw(g, label, left + w - 5 - Font.width(label), y + 3, '#f4f1e4');
      return { x: left + camera[0], y: y + camera[1] - 1, w, h: 14 };
    };
    line('action', thing.label, more ? y - 14 : y, '#f4f1e4');
    if (more) other = line('fire', more.label, y, '#ff9a8a');
    g.fillStyle = '#101018'; g.fillRect(x - 2, y + 12, 4, 1); g.fillRect(x - 1, y + 13, 2, 1);
  }

  function drawThought(g, game, x, y, W) {           // a little see-through bubble just over the player's head
    const name = Input.name('fire'), key = Input.touch ? 0 : Font.width(name) + 6, text = Thoughts.about(game), w = Font.width(text) + 6 + key, h = 9, [px, py] = at(x, y, Mannequin.you().size < 1 ? 39 : 50).map(Math.round), k = Math.min(1, (staring.since - SOON) / 0.2);
    const left = Math.max(3 - camera[0], Math.min(W - w - 3 - camera[0], px - 5)), top = py - h - 3;
    bubble = { x: left + camera[0] - 5, y: top + camera[1] - 8, w: w + 10, h: h + 16 };       // more than it looks, for fingers
    g.fillStyle = 'rgba(255,255,255,.65)';           // no two of these overlap, or it would show
    g.fillRect(px + 1, py + 1, 1, 1);
    if (k > 0.3) g.fillRect(px + 2, py - 2, 2, 2);
    if (k < 0.7) return;
    g.fillRect(left + 1, top, w - 2, 1); g.fillRect(left, top + 1, w, h - 2); g.fillRect(left + 1, top + h - 1, w - 2, 1);
    Font.draw(g, text, left + 3, top + 2, '#101018');
    if (key) { g.fillStyle = '#ff9a8a'; g.fillRect(left + w - key, top + 1, key - 2, 7); Font.draw(g, name, left + w - key + 2, top + 2, '#101018'); }
  }

  function drawMessage(g, W, H) {
    const lines = Font.wrap(message.text, Math.min(W - 32, 200)), w = Math.max(...lines.map(l => Font.width(l))) + 16, h = lines.length * 9 + 11;
    const x = Math.round((W - w) / 2), y = H - h - 14;
    g.fillStyle = message.goat ? '#48e060' : '#f4f1e4'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = message.goat ? '#06140a' : '#101018'; g.fillRect(x, y, w, h);
    let left = message.goat ? Math.floor(message.age * TYPING) : Infinity;
    lines.forEach((l, i) => {
      if (left < 0) return;
      const shown = l.slice(0, left), at = y + 8 + i * 9;
      Font.draw(g, shown, x + 8, at, message.goat ? '#48e060' : '#f4f1e4');
      if (message.goat && (left < l.length || i === lines.length - 1) && Math.floor(time * 4) % 2) g.fillRect(x + 9 + (shown ? Font.width(shown) + 1 : 0), at, 3, 5);      // the cursor
      left -= l.length + 1;
    });
  }

  function drawYear(g, W) {                          // across from the pixels, and the same height
    const text = '' + Today.year, w = Font.width(text) + 8;
    g.fillStyle = 'rgba(16,16,24,.75)'; g.fillRect(W - 8 - w, 8, w, 13);
    Font.draw(g, text, W - 4 - w, 12, '#f4f1e4');
  }

  function drawFlying(g, x, y) {
    for (const f of flying) {
      if (f.t < 0) continue;
      const [ax, ay] = at(...f.from), [bx, by] = at(x, y, 30), spot = k => { const e = k * k * (3 - 2 * k); return [ax + (bx - ax) * e, ay + (by - ay) * e - Math.sin(k * Math.PI) * 58]; };
      for (let n = 1; n < 7; n++) { const k = f.t - n * 0.035, [sx, sy] = spot(Math.max(0, k)); if (k > 0) { g.fillStyle = ['#ffffff', '#ffe04a', '#ff8ad0'][n % 3]; g.fillRect(Math.round(sx + Math.sin(n * 5) * 4), Math.round(sy + Math.cos(n * 7) * 4), n < 4 ? 2 : 1, n < 4 ? 2 : 1); } }
      const size = f.t > 0.12 && f.t < 0.85 ? 2 : 1, [sx, sy] = spot(f.t);
      Inventory.picture(g, f.id, Math.round(sx) - 4 * size, Math.round(sy) - 4 * size, size);
    }
  }

  function openDoor(d) {
    const paint = (p, w, h) => { p.fillStyle = '#2c2430'; p.fillRect(0, 0, w, h); p.fillStyle = d.inside; p.fillRect(2, 2, w - 4, h - 2); p.fillStyle = 'rgba(16,16,40,.35)'; p.fillRect(2, 2, 5, h - 2); p.fillRect(2, 2, w - 4, 4); };
    const half = DOOR.w / 32, a = (d.dir === 3 ? d.x : d.y) + 0.5 - half, b = a + 2 * half;
    return d.dir === 3 ? { x0: d.x, x1: d.x + 1, y0: d.y + 1, y1: d.y + 1.01, draw: g => Iso.faceY(g, a, b, d.y + 1, 0, DOOR.h, paint) }
      : { x0: d.x + 1, x1: d.x + 1.01, y0: d.y, y1: d.y + 1, draw: g => Iso.faceX(g, d.x + 1, a, b, 0, DOOR.h, paint) };
  }

  // The other side of the mirror: everyone again, as far behind the wall as they are in front of it, and only where there's glass. Everyone but GOAT,
  // who has no reflection, since nobody else can see it. Nothing in the game says so
  const back = dir => (dir % 2 ? 4 - dir : dir);     // up and down trade places
  function reflect(g, { x0, x1, z, h, shine }, items) {
    const [sx, sy] = at(x0, 0, z + h).map(Math.round), w = Math.round((x1 - x0) * HALF_W);
    g.save(); g.beginPath(); for (let i = 0; i < w; i++) g.rect(sx + i, sy + (i >> 1), 1, h); g.clip();
    Iso.paintInOrder(g, items); shine(g);
    g.restore();
  }

  function draw(g, W, H) {
    if (!version.floor) paintFloor();
    const { floor } = version;
    const k = Math.min(1, t), mix = (a, b) => a + (b - a) * k + 0.5;
    const x = mix(player.px, player.x), y = mix(player.py, player.y), gx = mix(goat.px, goat.x), gy = mix(goat.py, goat.y);
    const [cx, cy] = def.still ? at(def.w / 2, def.d / 2, 24) : at(x, y, 16);
    // a room that fits stays put. in a bigger one the view follows the player
    const [fx, fy] = at(x, y, 16), roomW = (def.w + def.d) * HALF_W, roomH = (def.w + def.d) * HALF_H + 60;
    camera = [Math.round(W / 2 - (def.still && roomW <= W ? cx : fx)), Math.round(H / 2 - (def.still && roomH <= H ? cy : fy))];
    if (raised) camera[1] -= Math.round(Math.max(0, camera[1] + fy - H * 0.36) * raised);
    g.fillStyle = def.back; g.fillRect(0, 0, W, H);
    g.save();
    g.translate(...camera);
    g.drawImage(floor.art, floor.x, floor.y);
    if (def.fade && !still.matches) twinkle(g);
    const person = (px, py, paint, [nx, ny] = [px, py]) => ({ x0: nx - 0.3, y0: ny - 0.3, x1: nx + 0.3, y1: ny + 0.3, draw: to => { const [sx, sy] = at(px, py); to.globalAlpha = 1 - gone(px) * 0.999; paint(to, Math.round(sx), Math.round(sy)); to.globalAlpha = 1; } });
    const pose = walking ? (player.steps + k) / (def.indoors ? 2 : 2.5) : Engine.top() === place || talking ? shocked ? 'dismay' : proud ? 'cheer' : 'stand' : 'play' + Math.floor(time * 7) % 3;
    const you = dir => (to, sx, sy) => Mannequin.draw(to, walking && !def.indoors ? Mannequin.running(Mannequin.you()) : Mannequin.you(), sx, sy, dir, pose), hop = (to, sx, sy) => Goat.draw(to, sx, sy, goat.hops, k, time);
    if (def.mirror) reflect(g, def.mirror, [...def.mirror.solids, ...People.inside(place).map(p => person(p.x, -p.y, (to, sx, sy) => p.draw(to, sx, sy, back(p.dir)))), person(x, -y, you(back(player.dir)))]);
    Iso.paintInOrder(g, [
      ...def.solids, ...(def.moving ? def.moving(time) : []),
      ...lying().map(q => ({ x0: q.x + 0.3, y0: q.y + 0.3, x1: q.x + 0.32, y1: q.y + 0.32, draw(to) { const [sx, sy] = at(q.x + 0.5, q.y + 0.5).map(Math.round); Quarters.ground(to, sx, sy, time); } })),
      ...doors.filter(d => People.usesDoor(place, d)).map(openDoor),
      ...People.inside(place).map(k => person(k.x, k.y, k.draw, k.near)),
      ...(leap ? [{ x0: goat.x + 0.2, y0: goat.y + 0.2, x1: goat.x + 0.8, y1: goat.y + 0.8, draw: drawLeap }] : Goat.met ? [person(gx, gy, hop)] : []),
      person(x, y, you(player.dir)),
    ]);
    if (def.over) def.over(g, time, camera, W, H);
    drawFlying(g, x, y);
    const thing = !walking && !message && !leap && !flying.length && Engine.top() === place && inFront(def.things);
    other = null;
    if (thing) drawPrompt(g, thing, W);
    if (Engine.top() === place && !thing) drawHail(g, W); else hail = null;
    bubble = null;
    if (thought() && Engine.top() === place) drawThought(g, thought(), x, y, W);
    g.restore();
    Quarters.draw(g); Pixels.draw(g); drawYear(g, W);
    if (message) drawMessage(g, W, H);
    bag = flying.length && !flying.some(f => f.t > 0.9) ? null : Inventory.icon(g, W - 28, 29);
    if (bag) Inventory.drawHand(g, W - 28, 53);
    Strolling.draw(g);
    if (bag && !Input.touch && !thought() && !other && W > 300) Font.draw(g, Input.name('fire'), W - 33, 37, '#f4f1e4', 1, 1);
  }

  const place = {
    enter, talkTo, say, shock, cheer, talk, receive, meetGoat, update, idle, pointer, draw, player, goat, canStand, findWay,
    get w() { return def.w; }, get d() { return def.d; }, get exits() { return def.exits; }, get doors() { return doors; }, get machines() { return def.machines || []; },
    get browse() { return def.browse || []; }, get indoors() { return def.indoors; },
    pixel: Pixels.scale,
  };
  return place;
}
