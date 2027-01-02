'use strict';
// Start Crap: the rules. No drawing in here.
//   war.units              { id, kind, x, y, angle, hp, target, path, act, t }. act: stand, run, back (away, still facing it), attack, heal, set (a trap), zap, stun, leap, or fall. t: how long
// Orders. who gets one is a unit, or a list of them from the same side:
//   war.go(who, x, y)      walk there. A list keeps its formation, if it's standing close enough together to have one
//   war.attack(who, foe)   chase them, and don't stop until it's settled
//   war.join(who, friend)  go to a friend, and be in a group with them, and with everyone in theirs
//   war.trap(who, x, y)    walk there and set a trap, if they've got them. war.traps: { x, y, by, shut, t }
//   war.waves              rings of electricity: { x, y, r, t }
//   war.group(unit)        everyone in a group with them, and themselves. Whoever gets an order together is a group from then on, and leaves any other. Nobody leads
//   war.left()             the sides that still have someone standing
//   war.update(dt)         -> what just happened: { what: 'throw', 'hit', 'scratch' (from up close, whatever with), or 'out', unit, by }. or 'slam', with where: x, y. or 'leap', off the ground. or 'laser', from by to unit. or 'spray', a few times a second while the water's on. or 'heal', unit by by. or 'trap', set, at x, y. or 'snap', on unit. or 'zap', a ring's on its way out
// StartCrap.war(start, level). level is all optional:
//   enemies { robot: ['human'] }   who the drones in a line go for when they see them, without being hit first
//   scans   { robot: ['human'] }   who they only look over, and then leave alone. news: 'scan', unit, by whoever they saw. That drone stops for SCANNING seconds, and so does everyone in their group. If one of them's told to do something in the first STILL seconds, before it says to move along, it attacks. Otherwise it catches up with the rest. None of them do it again for RESCAN seconds
//   lanes   [{ from, to, speed, every, form, full }]   drones at work. They come along in clusters, every so far apart, each drone at form's [along, across], and start over from the beginning at the end.
//           full: how far along they pick up their box. They carry on until they spot an enemy, or get hit, and go back to it when they've lost them
//   crossfire   lasers hit whoever's in the way, friend or not. together: the one side's a group from the start
//   war.early(who)         whether one of them was only just told to halt, so an order now was probably meant before that. Don't give it
//   war.light(u)           the patch of ground a drone at work can see: { x, y, wide, tall }, or null. Anyone in it for NOTICE seconds has been spotted. news: 'spot', unit, by whoever they saw, or by whoever just shoved them
//   raid    [{ after, from, units }]   robots that come after you. war.raid, in raid.js
//   cars    how many fit in each car. war.cars: { x, y, thing, hp, wrecked }. war.board(who, car) sends quarterbacks in, and riders(car) is who's in it. u.car is the one they're in. They stay put and throw at any enemy in reach, and it takes the hits for them until it's wrecked. Told to go somewhere, they get out
//   war.lift(who, car)     the closest forklift of them drives up to its long side, and picks it up. -> why not, or null. u.cargo is the car it has, and car.by is who has it. car.up: how far off the ground it is, 0 to 1. A crate of parts counts as a car with no seats: it can be lifted from any side, and whoever else was sent comes along
//   war.lower(u)           sets it down right in front. -> why not, or null. news: 'lift', and 'set down', with x, y
//   base    { museum, vintage }   there's a base to build. war.base has it, and it's in base.js. start can say more about someone, after which way they face: { hides: 1 } is somebody who's hiding with everyone else in camp 1, and doesn't take orders until they've been found
// Nobody fights until they're told to, or somebody hits them, or a friend they can see. Walking into someone and shoving them out of the way counts as hitting them. Then they go for the closest one they can see from that side.
// A fight between the other two sides is none of their business. Whoever sees one, and has nothing else to do, turns to face it and backs away until it's out of sight.
// Whoever heals goes to the friend nearby who needs it most, and only fights when told to, or when they're hit and there's nobody to help.
// Dinosaurs turn tail and run instead, and look back once they're far enough.
StartCrap.kinds = {
  // reach: from middle to middle. wind: from starting to it landing, or leaving the hand. every: how long a whole go takes. shove: how far it knocks them. throws: what, if it does. mouth: how high up that leaves from
  // falls: seconds, for something that's dropped instead. flies: nothing on the ground is in its way, or in the way of throwing at it
  // hammers: instead of harm. each hits every enemy within wide of a spot that far out, in front of it or behind it. turn: how fast it turns, if not like everyone else. heavy: nothing knocks it back
  // leap: how it gets to someone between near and reach away. wind: crouching first. air: seconds up there. land: seconds after. rest: before it can do it again
  // laser: it gets there at once, but unlike what's thrown, it can't go over a car. balances: a hit sets it stepping again, to stay on its feet
  // spray: everyone in front, out to reach, and wide to either side, in radians. harm: every beat seconds, until last. push: divided by their size, how fast it moves them. turn: while spraying
  // loaded: how much of its speed it has left while it's carrying something
  // cycles: falls back to just out of reach before a hit could finish them, once war.learned.cycling
  // heals: this much, that far into it, and how long it all takes. sees: how far away they notice someone. from: how much of their health is left, at most, before it's worth it
  quarterback: { side: 'human', name: 'QUARTERBACK', hp: 60, speed: 58, size: 6, reach: 116, harm: 20, wind: 0.42, every: 1.4, shove: 9, throws: 'football', mouth: 24, cycles: true },
  compy: { side: 'dinosaur', name: 'COMPY', hp: 22, speed: 92, size: 3, reach: 14, harm: 4, wind: 0.16, every: 0.46, shove: 0 },
  velociraptor: { side: 'dinosaur', name: 'VELOCIRAPTOR', hp: 85, speed: 84, size: 6, reach: 21, harm: 12, wind: 0.18, every: 0.7, shove: 0,
    leap: { near: 36, reach: 86, harm: 24, shove: 10, wind: 0.25, air: 0.36, land: 0.2, rest: 3 } },
  firefighter: { side: 'human', name: 'FIREFIGHTER', hp: 90, speed: 50, size: 7, reach: 68, wind: 0.25, every: 2.2, turn: 5, spray: { wide: 0.45, harm: 3, beat: 0.25, last: 1.75, push: 640, turn: 1.8 } },
  nurse: { side: 'human', name: 'NURSE', hp: 55, speed: 64, size: 6, reach: 16, harm: 5, wind: 0.24, every: 0.95, shove: 5, heals: { much: 12, wind: 0.7, every: 1.3, reach: 17, sees: 112, from: 0.9 } },
  // zap: a ring that spreads out to reach in grow seconds, and shuts off the robots it gets to for stun seconds. rest: before the next one. it goes off by itself, near a robot that's in a fight with their side
  // traps: many out at once, each for the first dinosaur to step within wide of it, who's stuck there for stun seconds. wind, every: setting one
  exterminator: { side: 'human', name: 'EXTERMINATOR', hp: 70, speed: 56, size: 7, reach: 26, harm: 7, wind: 0.2, every: 0.9, shove: 0,
    zap: { reach: 3 * 32, wind: 0.4, grow: 0.35, over: 0.9, rest: 8, stun: 4 }, traps: { many: 3, wide: 12, harm: 10, stun: 5, wind: 0.7, every: 1 } },
  rebel: { side: 'human', name: 'REBEL', hp: 40, speed: 62, size: 6, reach: 15, harm: 5, wind: 0.2, every: 0.75, shove: 3 },      // no padding, and only his fists
  forklift: { side: 'human', name: 'FORKLIFT', hp: 110, speed: 70, loaded: 0.6, size: 9, reach: 24, harm: 18, wind: 0.34, every: 1.3, shove: 12 },
  dilophosaurus: { side: 'dinosaur', name: 'DILOPHOSAURUS', hp: 85, speed: 66, size: 7, reach: 104, harm: 12, wind: 0.5, every: 1.05, shove: 0, throws: 'venom', mouth: 20 },
  brachiosaurus: { side: 'dinosaur', name: 'BRACHIOSAURUS', hp: 300, speed: 38, size: 15, reach: 50, every: 2.6, turn: 3, heavy: true,
    hammers: { head: { out: 38, wide: 21, harm: 40, wind: 0.75, shove: 6 }, tail: { out: -36, wide: 30, harm: 18, wind: 0.5, shove: 18 } } },
  mule: { side: 'robot', name: 'MULE', hp: 150, speed: 32, size: 10, reach: 112, harm: 30, wind: 0.7, every: 2.4, shove: 0, laser: true, balances: true },
  drone: { side: 'robot', name: 'QUADCOPTER DRONE', hp: 120, speed: 80, size: 9, reach: 13, harm: 26, wind: 0.35, every: 1.7, shove: 0, throws: 'package', mouth: 20, falls: 0.3, flies: true },
};
// The campaigns, for now: one battle each. mine: whose orders you give. start: who's there, as [kind, x, y, which way they face]. look: what's in view first
StartCrap.missions = (() => {
  const { map, kinds } = StartCrap;
  // The same luck every time, so it's the same battle every time
  const luck = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // All over the map, out in the open, and never within away of (x, y)
  function scatter(seed, many, [x, y], away) {
    const rnd = luck(seed), out = [];
    for (const [kind, n] of Object.entries(many)) for (let i = 0, tries = 0; i < n && tries < 4000; tries++) {
      const u = 20 + rnd() * (map.W - 40), v = 30 + rnd() * (map.H - 50), room = kinds[kind].size + 3, a = rnd() * Math.PI * 2 - Math.PI, apart = tries < 2000 ? 44 : 26;
      if (Math.hypot(u - x, v - y) < away || out.some(([, p, q]) => Math.hypot(p - u, q - v) < apart) || [[0, 0], [-room, 0], [room, 0], [0, -room], [0, room]].some(([i, j]) => map.wall(u + i, v + j))) continue;
      const [p, q] = map.route(x, y, u, v).pop(); if (Math.hypot(p - u, q - v) > 1) continue;      // shut in
      out.push([kind, Math.round(u), Math.round(v), a]); i++;
    }
    return out;
  }
  const team = (x, y, angle, list) => list.map(([kind, i, j]) => [kind, x + i, y + j, angle]);
  const west = [70, 494], east = [690, 172];
  return {
    human: { mine: 'human', look: west, start: [...team(...west, -0.6, [['quarterback', 22, -22], ['quarterback', 40, 2], ['quarterback', 2, -12], ['forklift', 30, -8], ['firefighter', 14, 6], ['nurse', -8, 12], ['exterminator', -26, 22]]), ...scatter(3, { drone: 18 }, west, 150)] },
    robot: { mine: 'robot', look: east, start: [...team(...east, 2.5, [['mule', -8, 8], ['mule', 24, -10], ['drone', -34, 4], ['drone', -10, -22], ['drone', 10, 28], ['drone', 40, 10]]), ...scatter(8, { compy: 26 }, east, 150)] },
    dinosaur: { mine: 'dinosaur', look: [384, 330], start: [
      ...team(338, 318, 1.6, [['quarterback', -10, 18], ['quarterback', 14, 24], ['quarterback', -34, 10], ['quarterback', 34, 8], ['forklift', -14, 40], ['firefighter', 12, 46], ['nurse', 4, 4], ['exterminator', 22, -10]]),
      ...team(428, 318, 1.6, [['mule', 0, 0], ['mule', 26, 26], ['mule', -8, 34], ['drone', -20, -24], ['drone', 16, -28], ['drone', 44, -2], ['drone', 20, 52]]),
      ...scatter(5, { brachiosaurus: 4, dilophosaurus: 7, velociraptor: 8, compy: 18 }, [384, 330], 135)] },
  };
})();
StartCrap.war = (() => {
  const CAR = 400, DOUBLE = 2, TURN = 11, BALL = 250, SIGHT = 5 * 32, SHOVED = 1.5, RECENT = 6, CLOSE = 0.1, HEAT = 3, BACK = 0.4, { kinds, map } = StartCrap;
  const START = [['quarterback', 372, 284], ['quarterback', 402, 278], ['quarterback', 356, 334], ['forklift', 318, 326], ['firefighter', 340, 358], ['compy', 380, 372], ['compy', 344, 376], ['compy', 362, 384], ['velociraptor', 404, 352], ['brachiosaurus', 436, 366], ['dilophosaurus', 488, 362], ['drone', 446, 250], ['drone', 480, 268], ['mule', 444, 292], ['nurse', 330, 300], ['compy', 396, 384], ['compy', 378, 392], ['compy', 412, 376], ['exterminator', 306, 304], ['compy', 428, 388], ['compy', 330, 392], ['rebel', 318, 282]];
  const NOTICE = 0.35, LIGHT = { out: 32, wide: 38, tall: 23 }, LOST = 3, NEAR = 110, SCANNING = 4.8, STILL = 3, GRACE = 0.7, RESCAN = 10;      // LOST: seconds without seeing someone before a drone goes back to work. NEAR: how far away it notices a friend getting hit. SCANNING: how long a drone stops to look someone over. STILL: how long they have to hold still for it, until it says to move along. GRACE: it doesn't count as moving this soon after it says halt
  // RECENT: seconds that count toward how fast somebody's being hurt. CLOSE: how near to being finished off they'll let it get, out of all their health
  // CAR: how many hits a car can take. DOUBLE: how many times the harm a robot takes while it's shut off
  const LOOSE = 72;                                  // a group no wider than this, from the middle, keeps its formation
  // SHOVED: how far someone from another side can push them before they've had enough. Less is only brushing past
  // HEAT: seconds a fight still counts as one after the last blow. BACK: how fast they back away, next to walking
  const heading = (dx, dy) => Math.atan2(dy / 0.6, dx);        // the ground is squashed, so that's how far around they really are
  const ground = (dx, dy) => Math.hypot(dx, dy / 0.6);         // and how far apart

  return (start, level = {}) => {
    const units = [], balls = [], traps = [], waves = []; let news = [];
    const flies = u => !!kinds[u.kind].flies, wall = (u, x, y) => (flies(u) ? x < 0 || y < 0 || x > map.W || y > map.H : map.wall(x, y)), clear = (a, b, what) => flies(a) || flies(b) || (a.car || b.car ? past(a, b, what) : map.clear(a.x, a.y, b.x, b.y, what));      // clear: nothing between those two
    const route = (u, x, y) => (flies(u) ? [[Math.max(8, Math.min(map.W - 8, x)), Math.max(8, Math.min(map.H - 8, y))]] : map.route(u.x, u.y, x, y));
    (start || START).forEach(([kind, x, y, angle, more], id) => { if (!kinds[kind].flies) [x, y] = map.nearest(x, y); units.push({ id, kind, x, y, angle: angle !== undefined ? angle : kinds[kind].side === 'dinosaur' && kind !== 'brachiosaurus' ? -1.9 : 1.2, hp: kinds[kind].hp, target: null, team: null, path: [], act: 'stand', t: id * 0.7, struck: false, think: 0, rest: 0, ...more }); });
    let clock = 0, scanned = 0, check = null;        // scanned: when they can scan someone again. check: the scan that's going on: { by, all (who has to hold still), t, broke (who didn't) }
    if (level.together) { const team = {}; for (const u of units) if (kinds[u.kind].side === level.together && !u.hides) u.team = team; }
    for (const lane of level.lanes || []) {
      const [x0, y0] = lane.from, [x1, y1] = lane.to, long = lane.long = Math.hypot(x1 - x0, y1 - y0); lane.way = [(x1 - x0) / long, (y1 - y0) / long];
      const many = Math.round(long / lane.every);
      for (let i = 0; i < many; i++) { const crew = {}; for (const [along, across] of lane.form) units.push({ id: units.length, kind: 'drone', x: x0, y: y0, angle: heading(...lane.way), hp: kinds.drone.hp, target: null, team: null, path: [], act: 'run', t: units.length * 0.7, struck: false, think: 0, rest: 0, line: { lane, crew, at: (i / many * long + (lane.shift || 0) + along + long) % long, across, on: true } }); }
    }
    const up = u => u.hp > 0, far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const act = (u, what) => { if (u.act !== what) { u.act = what; u.t = 0; } };

    // ---- cars ----
    const cars = map.things.filter(t => /(car[abc]|parts)-[12]$/.test(t.id)).map(thing => ({ x: thing.x, y: thing.y, thing, hp: CAR, wrecked: false, by: null, up: 0, parts: /^parts/.test(thing.id) })), riders = c => units.filter(u => u.car === c && up(u));
    function past(a, b, what) {                      // a straight line, except for the car somebody's in
      const own = [a.car, b.car].filter(Boolean).map(c => map.foot(c.thing, 9)), n = Math.ceil(far(a, b) / 3) || 1;
      for (let k = 0; k <= n; k++) { const x = a.x + (b.x - a.x) * k / n, y = a.y + (b.y - a.y) * k / n; if (map.wall(x, y) >= (what || 1) && !own.some(f => map.inside(f, x, y))) return false; }
      return true;
    }
    const space = c => (c.wrecked || c.by || c.parts || !level.cars ? 0 : level.cars - riders(c).length - units.filter(u => up(u) && u.boards === c).length), beside = (c, x, y, d = 24) => { const k = Math.hypot(x - c.x, (y - c.y) * 2) || 1; return map.nearest(c.x + (x - c.x) / k * d, c.y + (y - c.y) / k * d); };
    function board(who, c) {                         // -> whether anyone's getting in
      const all = list(who).filter(u => u.car !== c), able = all.filter(u => u.kind === 'quarterback').sort((a, b) => far(a, c) - far(b, c)); let some = false; if (!all.length || !able.length || space(c) < 1) return false;
      go(all.filter(u => !able.includes(u)), ...beside(c, all[0].x, all[0].y, 44));
      for (const u of able) if (space(c) > 0) { walk(u, ...beside(c, u.x, u.y)); u.boards = c; some = true; } else walk(u, ...beside(c, u.x, u.y, 44));
      return some;
    }
    function boarding(u) {
      const c = u.boards; if (!c || !up(u)) return; if (c.wrecked || c.by || u.target) { u.boards = null; return; }
      if (!map.inside(map.foot(c.thing, 15), u.x, u.y)) { if (!u.path.length) walk(u, ...beside(c, u.x, u.y)); u.boards = c; return; }
      const taken = riders(c).map(o => o.seat); u.boards = null; if (taken.length >= level.cars) return;
      u.seat = [0, 1, 2, 3, 4, 5, 6, 7].find(n => !taken.includes(n)); const along = [-3, -3, -11, -11][u.seat % 4], across = u.seat % 2 ? 3 : -3, flip = /2$/.test(c.thing.id);      // two in front, and two in back
      u.car = c; u.team = null; u.path = []; u.x = c.x + (flip ? across - along : along - across); u.y = c.y + (along + across) / 2; act(u, 'stand'); news.push({ what: 'got in', unit: u });
    }
    function out(u, x, y) { const c = u.car; if (!c) return; u.car = null; [u.x, u.y] = beside(c, x === undefined || Math.hypot(x - c.x, y - c.y) < 2 ? c.x + u.seat * 6 - 9 : x, y === undefined ? c.y + 20 : y); act(u, 'stand'); }
    function dent(c, harm) { c.hp = Math.max(0, c.hp - harm); c.flash = 0.12; if (c.hp || c.wrecked) return; c.wrecked = true; news.push({ what: 'wreck', unit: riders(c)[0], x: c.x, y: c.y, car: c }); for (const u of riders(c)) { out(u); u.target = null; } }
    function ride(u, dt) {                           // from inside: whoever's in reach
      const reach = kinds[u.kind].reach, can = o => up(o) && !friends(o, u) && far(o, u) <= reach && clear(u, o, 2); u.path = []; u.shy = null;
      if (!u.target || !can(u.target)) u.target = units.filter(can).sort((a, b) => far(a, u) - far(b, u))[0] || null;
      if (u.target && face(u, u.target.x, u.target.y, dt)) { act(u, 'attack'); u.struck = false; } else act(u, 'stand');
    }

    // ---- a car on the forks. It's always held by its long side, so it turns with the forklift, between the two ways a car can stand ----
    const HOIST = 0.45, OUT = 26, WAYS = [[1, 0.5], [-1, 0.5], [-1, -0.5], [1, -0.5]], flip = dx => dx[0] * dx[1] > 0 ? 2 : 1, turned = (c, n) => c.thing.id.replace(/[12]$/, n);      // HOIST: seconds to lift it. OUT: how far in front. WAYS: where it can be from the forklift when it's picked up, or set down
    const ahead = u => [u.x + Math.cos(u.angle) * OUT, u.y + Math.sin(u.angle) * OUT * 0.6], bend = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    function roomy(u, id, x, y) {                    // could a car stand there?
      const f = map.foot({ id, x, y }, 1), close = map.foot({ id, x, y }, 5); for (let j = -18; j <= 18; j += 4) for (let i = -36; i <= 36; i += 4) if (map.inside(f, x + i, y + j) && map.wall(x + i, y + j)) return false;
      return !units.some(o => o !== u && up(o) && !flies(o) && !o.car && map.inside(close, o.x, o.y));
    }
    // Right in front of it, or else the nearest way it could turn to where there's room. -> [x, y, which way the car's turned, which way the forklift is]
    function room(u) { for (const w of [...WAYS].sort((a, b) => bend(heading(...a), u.angle) - bend(heading(...b), u.angle))) { const x = u.x + w[0] * 20, y = u.y + w[1] * 20; if (roomy(u, turned(u.cargo, flip(w)), x, y)) return [x, y, flip(w), heading(...w)]; } return null; }
    function lift(who, c) {
      const all = list(who).filter(u => u.kind === 'forklift').sort((a, b) => far(a, c) - far(b, c)), u = all.find(u => !u.cargo); if (!all.length) return 'ONLY FORKLIFTS CAN DO THAT.'; if (!u) return 'IT\'S CARRYING SOMETHING ALREADY.';
      if (api.base && !c.parts && c.hp < CAR) return 'IT HAS TO BE FIXED FIRST.';
      if (c.by || units.some(o => up(o) && (o.car === c || o.boards === c))) return 'SOMEBODY\'S IN THAT CAR.';
      const spots = WAYS.filter(w => c.parts || flip(w) === +c.thing.id.slice(-1)).map(w => [c.x - w[0] * 20, c.y - w[1] * 20]).filter(([x, y]) => !map.wall(x, y)).sort((a, b) => far(u, { x: a[0], y: a[1] }) - far(u, { x: b[0], y: b[1] }));
      const taken = ([x, y]) => units.some(o => up(o) && !flies(o) && !o.car && !o.path.length && !list(who).includes(o) && Math.hypot(o.x - x, o.y - y) < 16); spots.sort((a, b) => taken(a) - taken(b));      // somebody's standing there
      const spot = spots.find(([x, y]) => { const [a, b] = route(u, x, y).pop(); return Math.hypot(a - x, b - y) < 2; }); if (!spot) return c.parts ? 'CAN\'T GET TO IT.' : 'CAN\'T GET AT ITS LONG SIDE.';
      u.team = null; walk(u, ...spot); u.lift = { c, spot, tries: 0 }; if (c.parts) go(list(who).filter(o => o !== u), ...beside(c, 2 * c.x - spot[0], spot[1], 64)); return null;      // around the corner from it, out of its way
    }
    function lower(u) { if (!up(u) || !u.cargo) return 'IT ISN\'T CARRYING ANYTHING.'; const to = room(u); if (!to) return 'NO ROOM FOR IT HERE.'; u.path = []; u.target = null; u.lower = to; return null; }
    function setDown(u, [x, y, n]) { const c = u.cargo; [x, y] = [Math.round(x), Math.round(y)]; map.drop(c.thing, turned(c, n), x, y); Object.assign(c, { x, y, by: null, up: 0 }); u.cargo = null; u.lower = null; news.push({ what: 'set down', unit: u, x, y }); }
    function letGo(u, must) {                        // at once: there's a fight, or it's out. must: wherever it is, if there's no room anywhere
      let to = room(u); if (!to && must) for (let d = 30; d < 120 && !to; d += 10) for (let a = 0; a < 12 && !to; a++) for (const n of [1, 2]) { const x = u.x + Math.cos(a * 0.524) * d, y = u.y + Math.sin(a * 0.524) * d * 0.6; if (!to && roomy(u, turned(u.cargo, n), x, y)) to = [x, y, n]; }
      if (!to && must) to = [u.cargo.x, u.cargo.y, 1]; if (to) setDown(u, to); return !!to;
    }
    function fork(u, dt) {                           // -> whether that's all it's doing for now
      const c = u.cargo;
      if (c && u.lower) { const a = u.lower[3]; face(u, u.x + Math.cos(a) * 40, u.y + Math.sin(a) * 24, dt); act(u, 'stand'); if (bend(a, u.angle) > 0.06) return true; if (c.up === 1 && !roomy(u, turned(c, u.lower[2]), u.lower[0], u.lower[1])) { u.lower = null; return true; } c.up -= dt / HOIST; if (c.up <= 0) setDown(u, u.lower); return true; }
      if (c) { if (c.up === 1) return false; c.up = Math.min(1, c.up + dt / HOIST); act(u, 'stand'); return true; }
      const it = u.lift; if (!it) return false;
      if (u.target || it.c.by || riders(it.c).length) { u.lift = null; return false; }
      if (u.path.length) return false;
      if (Math.hypot(u.x - it.spot[0], u.y - it.spot[1]) > (it.tries > 2 ? 14 : 5)) {      // somebody might be in the way, so after a few tries, close is good enough
        if (++it.tries > 5) u.lift = null; else u.path = route(u, ...it.spot); return false; }
      const a = heading(it.c.x - u.x, it.c.y - u.y); face(u, it.c.x, it.c.y, dt); act(u, 'stand'); if (bend(a, u.angle) > 0.06) return true;
      u.lift = null; u.cargo = it.c; it.c.by = u; it.c.up = 0; if (u.load && api.base) api.base.giveBack(u); map.lift(it.c.thing); const [x, y] = ahead(u); it.c.off = [it.c.x - x, it.c.y - y]; news.push({ what: 'lift', unit: u, x: it.c.x, y: it.c.y }); return true;
    }
    function carry(u) {                              // it stays in front, and turns when the forklift does
      const c = u.cargo, [x, y] = ahead(u), k = 1 - c.up, off = u.lower ? [u.lower[0] - x, u.lower[1] - y] : c.off, lean = Math.sin(u.angle) * Math.cos(u.angle);
      c.x = x + off[0] * k; c.y = y + off[1] * k; if (c.up === 1 && Math.abs(lean) > 0.15) c.thing.id = turned(c, lean > 0 ? 2 : 1);
    }

    const list = who => [].concat(who).filter(up);
    const group = u => (u.team ? units.filter(o => o.team === u.team && up(o)) : [u]);
    function band(all) {                             // they're a group now, unless they already were
      const now = all.length ? group(all[0]) : []; if (now.length === all.length && all.every(u => now.includes(u))) return;
      const team = all.length > 1 ? {} : null; for (const u of all) u.team = team;
    }
    // Where each of them goes, for all of them to end up around there. Close together, they keep their formation. Spread out, they close up
    function spots(all, x, y) {
      const cx = all.reduce((n, u) => n + u.x, 0) / all.length, cy = all.reduce((n, u) => n + u.y, 0) / all.length, wide = Math.max(1, ...all.map(u => Math.hypot(u.x - cx, u.y - cy))), k = wide <= LOOSE ? 1 : Math.min(1, pack(all) / wide);
      return all.map(u => { const to = [x + (u.x - cx) * k, y + (u.y - cy) * k]; return flies(u) || !map.wall(...to) && map.clear(...map.nearest(x, y), ...to) ? to : [x, y]; });
    }
    const pack = all => 10 * Math.sqrt(all.length);
    function go(who, x, y) { const all = list(who); if (!all.length) return; band(all); const to = spots(all, x, y); all.forEach((u, i) => walk(u, ...to[i])); }
    function walk(u, x, y) { out(u, x, y); u.boards = null; u.target = null; u.watch = null; u.ward = null; u.along = false; u.plan = null; u.path = route(u, x, y); if (u.act === 'attack' || u.act === 'heal' || u.act === 'set') act(u, 'stand'); }
    function attack(who, foe) { const all = list(who); if (!all.length || !up(foe) || friends(all[0], foe)) return; band(all); charge(all, foe); }
    function charge(all, foe) { const fights = all.some(u => !kinds[u.kind].heals); for (const u of all) if (fights && kinds[u.kind].heals) { walk(u, u.x, u.y); u.path = []; } else engage(u, foe); }      // whoever heals leaves it to the rest
    function engage(u, who) { u.lift = null; if (u.cargo && !letGo(u)) return; u.target = who; u.path = []; u.think = 0; u.watch = null; u.ward = null; u.along = false; u.plan = null; }
    const friends = (a, b) => kinds[a.kind].side === kinds[b.kind].side;
    function join(who, friend) {
      const all = list(who).filter(u => u !== friend); if (!all.length || !up(friend) || !friends(all[0], friend)) return;
      band([...new Set([...group(friend), ...all])]);
      if (friend.target) { charge(all, friend.target); return; }
      const [x, y] = friend.path.length ? friend.path[friend.path.length - 1] : [friend.x, friend.y], cx = all.reduce((n, u) => n + u.x, 0) / all.length, cy = all.reduce((n, u) => n + u.y, 0) / all.length, d = Math.hypot(cx - x, cy - y) || 1, near = Math.min(d, 18 + (all.length > 1 ? pack(all) : 0));      // next to them, on the side they come from
      const to = spots(all, x + (cx - x) / d * near, y + (cy - y) / d * near); all.forEach((u, i) => walk(u, ...to[i]));
    }
    function trap(who, x, y) {                       // the closest one who has them sets it, and the rest come along
      const all = list(who), u = all.filter(u => kinds[u.kind].traps).sort((a, b) => far(a, { x, y }) - far(b, { x, y }))[0]; go(all, x, y);
      if (u) { walk(u, x, y); u.plan = map.nearest(x, y); }
    }
    // Out of it for a while. held: stuck in one place, too
    function stun(u, seconds, held = false) { if (!up(u)) return; u.stun = Math.max(u.stun || 0, seconds); u.held = held || u.held; u.path = []; u.shy = null; u.from = null; act(u, 'stun'); }
    function snap(it, u) { const { harm, stun: long } = kinds[it.by.kind].traps; it.shut = true; it.t = 0; it.lasts = long; [u.x, u.y] = [it.x, it.y]; news.push({ what: 'snap', unit: u, by: it.by }); hurt(u, it.by, harm, 0, 0, 0); stun(u, long, true); }
    // Set it down where they were told to. Only so many at once: the oldest one goes
    function lay(u) {
      const [x, y] = u.plan; u.plan = null; for (let i = traps.length - 1; i >= 0; i--) if (!traps[i].shut && far(traps[i], { x, y }) < 24) traps.splice(i, 1);
      const mine = traps.filter(it => it.by === u && !it.shut); if (mine.length >= kinds[u.kind].traps.many) traps.splice(traps.indexOf(mine[0]), 1);
      traps.push({ x, y, by: u, shut: false, t: 0 }); news.push({ what: 'trap', unit: u, x, y });
    }
    // A robot in reach, that's in a fight with their side, or that they were sent after
    const bug = u => units.find(o => up(o) && kinds[o.kind].side === 'robot' && !friends(o, u) && !(o.stun > 0) && far(o, u) <= kinds[u.kind].zap.reach && (u.target === o || o.heat > 0 && friends(o.foe, u)));
    const free = u => up(u) && !u.target && (!u.path.length || u.along);      // nothing else to do
    const sees = (u, who) => (u.line ? far(u, who) <= NEAR && map.clear(u.x, u.y, who.x, who.y, 2) : far(u, who) <= SIGHT && clear(u, who, 2));      // 5 tiles, and over anything that can be thrown over
    function alarm(u, by) {                          // u was hit. friends who saw it go for the closest one they can see from that side
      for (const o of units) {
        if (o === u || o.hides || !friends(o, u) || friends(o, by) || kinds[o.kind].heals || !free(o) || !sees(o, u)) continue;
        const foe = units.filter(f => up(f) && !f.hides && friends(f, by) && sees(o, f)).sort((a, b) => far(a, o) - far(b, o))[0];
        if (foe) engage(o, foe);
      }
    }
    const hot = (u, foe) => { u.foe = foe; u.heat = HEAT; };
    function hurt(u, by, harm, dx, dy, shove) {
      if (!up(u)) return;
      hot(u, by); hot(by, u);
      if (u.car) { dent(u.car, harm); alarm(u, by); return; }
      if (u.act === 'stun' && !u.held) harm *= DOUBLE;
      if (kinds[u.kind].cycles && harm) (u.hits = u.hits || []).push({ by, harm, t: clock });
      u.hp = Math.max(0, u.hp - harm); u.flash = 0.12; if (kinds[u.kind].balances && u.act === 'stand') u.t = 0;
      const d = Math.hypot(dx, dy) || 1, x = u.x + dx / d * shove, y = u.y + dy / d * shove;
      if (shove && !kinds[u.kind].heavy && !u.held && !airborne(u) && !wall(u, x, y)) { u.x = x; u.y = y; }
      if (!u.hp) { if (u.cargo) letGo(u, true); u.stun = 0; u.held = false; u.team = null; u.target = null; u.path = []; act(u, 'fall'); for (const o of units) if (o.target === u) { o.target = null; o.path = []; } news.push({ what: 'out', unit: u, by }); alarm(u, by); return; }
      if (free(u) && up(by) && !friends(u, by) && !(kinds[u.kind].heals && needy(u))) engage(u, by);      // hey!
      alarm(u, by);
    }
    // by is walking into u, and moved them that far
    function shoved(u, by, much) {
      if (friends(u, by) || u.hides || by.act !== 'run' && by.act !== 'back') return;
      u.shoved = (u.shoved || 0) + much; if (u.shoved < SHOVED || !free(u) || u.stun > 0 || kinds[u.kind].heals && needy(u)) return;
      u.shoved = 0; engage(u, by); news.push({ what: 'spot', unit: u, by }); alarm(u, by);      // watch it!
    }
    // Everyone the head or the tail came down on. It hits the spot, not whoever it was meant for, so they can still get out of the way
    function slam(u) {
      const { out, wide, harm, shove } = kinds[u.kind].hammers[u.end], x = u.x + Math.cos(u.angle) * out, y = u.y + Math.sin(u.angle) * out * 0.6;
      news.push({ what: 'slam', unit: u, by: u, x, y });
      for (const o of units) if (up(o) && !friends(o, u) && ground(o.x - x, o.y - y) <= wide) hurt(o, u, harm, o.x - u.x, o.y - u.y, shove);
    }
    // The hose. It gets everyone in front, holds them off, and knocks them out of the air
    function spray(u, dt) {
      const { wide, harm, beat, last, push } = kinds[u.kind].spray, on = u.t - kinds[u.kind].wind; if (on < 0 || u.t > last) return;
      const hit = Math.floor(on / beat) > Math.floor((on - dt) / beat); if (hit) news.push({ what: 'spray', unit: u, by: u });
      for (const o of units) {
        const dx = o.x - u.x, dy = o.y - u.y, d = Math.hypot(dx, dy) || 1, off = heading(dx, dy) - u.angle;
        if (!up(o) || friends(o, u) || d > kinds[u.kind].reach + 6 || Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > wide + 5 / d || !clear(u, o, 2)) continue;
        if (airborne(o) && !map.wall(o.x, o.y)) { o.rest = kinds[o.kind].leap.rest; act(o, 'stand'); }
        const go = push / kinds[o.kind].size * dt, x = o.x + dx / d * go, y = o.y + dy / d * go;
        if (!kinds[o.kind].heavy && !o.held && !airborne(o) && !wall(o, x, y)) { o.x = x; o.y = y; }
        if (hit) hurt(o, u, harm, 0, 0, 0);
      }
    }
    // Where a leap would come down: just short of them. null if there's something in the way
    function spot(u, who) { const d = far(u, who) || 1, k = Math.max(0, d - 13) / d, x = u.x + (who.x - u.x) * k, y = u.y + (who.y - u.y) * k; return !map.wall(x, y) && map.clear(u.x, u.y, x, y) ? [x, y] : null; }
    function leap(u) {                               // crouch, fly, and land claws first. Like the hammers, it can be dodged
      const { wind, air, land, harm, shove, rest } = kinds[u.kind].leap, who = u.target;
      if (!u.from) {
        if (u.t < wind) return;
        const to = who && far(u, who) <= kinds[u.kind].leap.reach + 20 && spot(u, who); if (!to) { act(u, 'stand'); return; }      // they got away
        u.from = [u.x, u.y]; u.to = to; u.prey = who; news.push({ what: 'leap', unit: u });
      }
      const k = Math.min(1, (u.t - wind) / air); u.x = u.from[0] + (u.to[0] - u.from[0]) * k; u.y = u.from[1] + (u.to[1] - u.from[1]) * k;
      if (k === 1 && !u.struck) { u.struck = true; if (up(u.prey) && far(u, u.prey) < kinds[u.kind].reach + 6) { news.push({ what: 'scratch', unit: u.prey, by: u, claws: true }); hurt(u.prey, u, harm, u.prey.x - u.from[0], u.prey.y - u.from[1], shove); } }
      if (u.t >= wind + air + land) { u.rest = rest; act(u, 'stand'); }
    }
    function face(u, x, y, dt, turn = kinds[u.kind].turn || TURN) {                     // -> whether it's facing there yet
      const d = Math.atan2(Math.sin(heading(x - u.x, y - u.y) - u.angle), Math.cos(heading(x - u.x, y - u.y) - u.angle));
      u.angle += Math.sign(d) * Math.min(Math.abs(d), turn * dt); return Math.abs(d) < 0.5;
    }
    // A fight that's none of their side's business, seen by them or anyone in their group who's close by -> u.shy, the middle of it, or null. Those back away together
    const close = u => (u.team ? group(u).filter(o => o === u || !o.target && !o.path.length && far(o, u) < 96) : [u]);
    function look(u, dt) {
      u.look = (u.look || 0) - dt; if (u.target || u.path.length) { u.shy = null; return; }
      if (u.look > 0) return;
      u.look = 0.2;
      const all = close(u), range = SIGHT + (u.shy ? 12 : 0), ours = f => friends(f, u) || friends(f.foe, u);      // a bit further once they've begun, so they don't dither at the edge
      const seen = units.filter(f => up(f) && f.heat > 0 && all.some(o => far(o, f) <= range && clear(o, f, 2))).sort((a, b) => far(a, u) - far(b, u)), f = seen[0];
      if (!f && u.shy && flees(u)) { u.watch = u.shy; u.gaze = 1.3; }                     // far enough. now, what was that?
      u.shy = !f || seen.some(ours) ? null : [(f.x + f.foe.x) / 2, (f.y + f.foe.y) / 2];
    }
    // At work: where they should be by now, and on their way back to it if they've been off fighting
    function work(u, dt) {
      const { lane, at, across } = u.line, s = (at + clock * lane.speed) % lane.long, x = lane.from[0] + lane.way[0] * s - across, y = lane.from[1] + lane.way[1] * s + across / 2;
      u.empty = s < lane.full; u.path = []; act(u, 'run');
      if (!u.line.on) { const d = Math.hypot(x - u.x, y - u.y), go = (kinds[u.kind].speed + 20) * dt; if (d > go) { face(u, x, y, dt); u.x += (x - u.x) / d * go; u.y += (y - u.y) / d * go; return; } u.line.on = true; }
      u.x = x; u.y = y; u.angle = heading(...lane.way);
    }
    const light = u => (u.line && up(u) && !u.target && !(u.stun > 0) ? { x: u.x + Math.cos(u.angle) * LIGHT.out, y: u.y + Math.sin(u.angle) * LIGHT.out * 0.6, wide: LIGHT.wide, tall: LIGHT.tall } : null);
    function watch(u, dt) {                          // is somebody in its light?
      const it = light(u), { side } = kinds[u.kind], { crew } = u.line, foes = level.enemies && level.enemies[side], scans = level.scans && level.scans[side], about = foes || scans;
      if (!it || !about || !foes && (scanned > clock || units.some(o => o.line && o.line.crew === crew && o.target))) { u.notice = 0; return; }
      const who = units.find(o => up(o) && about.includes(kinds[o.kind].side) && ((o.x - it.x) / it.wide) ** 2 + ((o.y - it.y) / it.tall) ** 2 < 1 && map.clear(u.x, u.y, o.x, o.y, 2));
      u.notice = who ? (u.notice || 0) + dt : 0; if (u.notice < NOTICE) return;
      if (!foes) { scanned = clock + RESCAN; u.halt = SCANNING; u.line.on = false; check = { by: u, all: group(who).filter(o => !o.target), t: 0, broke: null }; for (const o of check.all) { walk(o, o.x, o.y); o.path = []; } news.push({ what: 'scan', unit: u, by: who }); return; }
      for (const o of units) if (o.line && o.line.crew === u.line.crew && up(o) && !o.target) engage(o, who);
      news.push({ what: 'spot', unit: u, by: who });
    }
    const held = who => check && list(who).find(u => check.all.includes(u)), early = who => !!held(who) && check.t < GRACE;
    const told = order => (who, ...rest) => { const u = held(who); if (u) check.broke = u; for (const u of list(who)) { u.lift = null; u.lower = null; u.haul = null; u.fix = null; u.into = null; u.call = null; u.boards = null; u.tired = false; u.hits = []; } return order(who, ...rest); };      // an order from the player
    function checking(dt) {
      if (!check) return;
      const { by, broke } = check; check.t += dt;
      if (broke && up(broke) && up(by) && !by.target) { engage(by, broke); news.push({ what: 'spot', unit: by, by: broke }); }
      if (broke || by.target || !up(by) || check.t >= STILL) check = null;
    }
    function lose(u, dt) { u.lost = far(u, u.target) > SIGHT || !map.clear(u.x, u.y, u.target.x, u.target.y, 2) ? (u.lost || 0) + dt : 0; if (u.lost > LOST) { u.target = null; u.lost = 0; } }
    // A laser doesn't care who it was meant for. -> whoever's first in the way
    function first(u, who) {
      if (!level.crossfire) return who;
      const dx = who.x - u.x, dy = who.y - u.y, d = Math.hypot(dx, dy) || 1; let best = who, least = d;
      for (const o of units) { if (o === u || o === who || !up(o) || flies(o)) continue; const k = ((o.x - u.x) * dx + (o.y - u.y) * dy) / d; if (k > 4 && k < least && Math.abs((o.x - u.x) * dy - (o.y - u.y) * dx) / d < kinds[o.kind].size) { best = o; least = k; } }
      return best;
    }
    const pace = u => kinds[u.kind].speed * (u.cargo || u.load ? kinds[u.kind].loaded : 1);
    const flees = u => kinds[u.kind].side === 'dinosaur';
    function back(u, dt) {
      const all = close(u), [x, y] = u.shy, run = flees(u), go = (run ? 1 : BACK) * Math.min(...all.map(pace)) * dt;
      u.path = []; if (!run && !face(u, x, y, dt)) { if (u.act !== 'back') act(u, 'stand'); return; }
      const away = Math.atan2(all.reduce((n, o) => n + o.y - y, 0), all.reduce((n, o) => n + o.x - x, 0)), side = u.side || 1;
      for (const off of [0, 0.5, 1, 1.45, -0.5, -1, -1.45]) {                             // around whatever's behind them. it keeps to the side that worked
        const a = away + off * side, cx = Math.cos(a), cy = Math.sin(a);
        if (wall(u, u.x + cx * 7, u.y + cy * 7) || wall(u, u.x + cx * go, u.y + cy * go)) continue;
        if (off < 0) u.side = -side;
        u.x += cx * go; u.y += cy * go; if (run) face(u, u.x + cx * 40, u.y + cy * 40, dt); act(u, run ? 'run' : 'back'); return;
      }
      act(u, 'stand'); face(u, x, y, dt);                                                 // cornered. keep an eye on it
    }
    // Whoever needs it most, of the friends close enough to notice. Orders come first
    function needy(u) {
      const { sees, from } = kinds[u.kind].heals; if (u.target || u.shy || u.path.length && !u.ward && !u.along) return null;
      const left = o => o.hp / kinds[o.kind].hp - (o === u.ward ? 0.15 : 0);              // and they don't keep changing their mind
      return units.filter(o => o !== u && up(o) && friends(o, u) && o.hp <= kinds[o.kind].hp * (o === u.ward ? 0.999 : from) && far(o, u) <= sees * (o === u.ward ? 1.3 : 1) && clear(u, o, 2)).sort((a, b) => left(a) - left(b))[0] || null;
    }
    function nurse(u, dt) {                          // -> whether there's someone to look after
      const who = needy(u), { reach } = kinds[u.kind].heals; if (who !== u.ward) { u.ward = who; u.path = []; u.along = false; u.think = 0; } if (!who) { stay(u, dt); return false; }
      if (far(u, who) <= reach && clear(u, who)) { u.path = []; if (airborne(who)) act(u, 'stand'); else if (face(u, who.x, who.y, dt)) { act(u, 'heal'); u.struck = false; } else act(u, 'stand'); return true; }
      u.think -= dt; if (u.think <= 0) { u.path = route(u, who.x, who.y); u.think = 0.3; }
      return false;
    }
    function stay(u, dt) {                           // nobody to look after yet: they stay near whoever in their group is fighting. along: that's why they're walking
      if (u.shy || u.path.length && !u.along) return;
      const o = group(u).filter(o => o.target).sort((a, b) => far(a, u) - far(b, u))[0];
      if (!o || far(o, u) < 30 && clear(u, o)) { if (u.along) { u.path = []; u.along = false; } return; }
      if (!u.along && far(o, u) < 44 && clear(u, o)) return;                                // no fidgeting
      u.think -= dt; if (u.think <= 0 || !u.path.length) { u.path = route(u, o.x, o.y); u.along = true; u.think = 0.3; }
    }
    // ---- frontline cycling ----
    // How much more they'd take on the way out of reach, going by how fast they've been getting hurt. Hits come in lumps, so it's never less than the biggest one.
    // When that's nearly all they have left, they're tired: they stay just out of reach of whoever's after them, and only throw from there, until they've been healed enough, or nobody who hurt them is left
    const OUTSIDE = 3, reachOf = o => { const k = kinds[o.kind]; return Math.max(k.reach, k.leap ? k.leap.reach : 0) + OUTSIDE; }, risky = (u, x, y) => o => Math.max(0, reachOf(o) - Math.hypot(o.x - x, o.y - y));
    function retreat(u, foes) {                      // the closest spot that's out of everyone's reach, or as near to it as there is
      const all = units.filter(o => up(o) && !friends(o, u) && !(o.stun > 0) && !o.hides && (foes.includes(o) || o.heat > 0) && far(o, u) < 260), need = Math.max(...foes.map(risky(u, u.x, u.y))); let best = null, least = Infinity;
      for (let i = 0; i < 16; i++) for (const more of [1, 12, 30]) {
        const a = i * Math.PI / 8, d = need + more, x = u.x + Math.cos(a) * d, y = u.y + Math.sin(a) * d; if (wall(u, x, y) || !map.clear(u.x, u.y, x, y)) continue;
        const bad = all.map(risky(u, x, y)).reduce((n, o) => n + o, 0) * 4 + d; if (bad < least) { least = bad; best = [x, y]; }
      }
      return best;
    }
    function cycle(u, dt) {                          // -> whether that's all they do for now
      u.hits = (u.hits || []).filter(h => up(h.by) && far(h.by, u) < SIGHT * 2); if (!u.hits.length) { u.tired = false; return false; }
      const foes = units.filter(o => up(o) && !friends(o, u) && !(o.stun > 0) && (o.target === u || u.hits.some(h => h.by === o))), { hp, speed, reach } = kinds[u.kind], need = Math.max(0, ...foes.map(risky(u, u.x, u.y)));
      const recent = u.hits.filter(h => clock - h.t < RECENT), rate = recent.length ? recent.reduce((n, h) => n + h.harm, 0) / Math.max(2, clock - recent[0].t) : 0, point = Math.max(rate * need / speed, ...u.hits.map(h => h.harm)) + hp * CLOSE;
      if (!u.tired) {
        // no use running from something faster, unless somebody else can take over
        if (u.hp > point || foes.length && foes.every(o => kinds[o.kind].speed > speed) && !units.some(o => o !== u && up(o) && friends(o, u) && !o.hides && !o.tired && !kinds[o.kind].heals && far(o, u) < SIGHT)) return false;
        u.tired = true; u.again = 0; news.push({ what: 'fall back', unit: u });
      } else if (u.hp > point + hp * CLOSE) { u.tired = false; u.path = []; return false; }
      u.shy = null; u.watch = null; u.along = false;
      if (need > 0 && (need > OUTSIDE || u.path.length)) {
        u.target = null; u.again -= dt; if (u.act === 'attack') act(u, 'run');
        if (!u.path.length || u.again <= 0) { const to = retreat(u, foes); u.path = to ? [to] : []; u.again = 0.3; }
        if (u.path.length) return false;             // off they go
      }
      u.path = []; if (u.act === 'attack') return false;
      u.target = units.filter(o => up(o) && !friends(o, u) && !o.hides && o.heat > 0 && far(o, u) <= reach && clear(u, o, 2)).sort((a, b) => far(a, u) - far(b, u))[0] || null; if (u.target) return false;
      act(u, 'stand'); if (foes[0]) face(u, foes[0].x, foes[0].y, dt); return true;
    }
    function step(u, dt) {
      if (up(u) && u.stun > 0) { u.t += dt; u.flash = Math.max(0, (u.flash || 0) - dt); u.rest -= dt; u.heat = Math.max(0, (u.heat || 0) - dt); u.stun -= dt; if (u.stun <= 0) { u.held = false; act(u, 'stand'); } return; }
      if (up(u) && u.line) { if (u.target) { u.line.on = false; lose(u, dt); } } else if (up(u) && !u.car) look(u, dt);
      const k = kinds[u.kind]; let who = u.target; u.t += dt; u.flash = Math.max(0, (u.flash || 0) - dt); u.rest -= dt; u.heat = Math.max(0, (u.heat || 0) - dt);
      if (!up(u)) return;
      if (k.cycles && api.learned.cycling && !u.car && !u.boards) { if (cycle(u, dt)) return; who = u.target; }
      if (u.act === 'leap') { if (who && !u.from) face(u, who.x, who.y, dt); leap(u); return; }
      if (u.act === 'attack') {                      // once begun, it finishes
        if (who) hot(u, who);
        if (who && !k.hammers) face(u, who.x, who.y, dt, k.spray && k.spray.turn);
        if (k.spray) spray(u, dt);
        if (!k.spray && !u.struck && u.t >= (k.hammers ? k.hammers[u.end] : k).wind) {
          u.struck = true;
          if (k.hammers) slam(u);
          else if (k.laser) { if (who && clear(u, who)) { const hit = first(u, who); news.push({ what: 'laser', unit: hit, by: u }); hurt(hit, u, k.harm, 0, 0, 0); } }
          else if (who && k.throws) { balls.push({ x: u.x, y: u.y, z: k.mouth, from: u, to: who, t: 0, lasts: k.falls || Math.max(0.12, far(u, who) / BALL) }); news.push({ what: 'throw', unit: u }); }
          else if (who && far(u, who) < k.reach + 8) { news.push({ what: 'scratch', unit: who, by: u }); hurt(who, u, k.harm, who.x - u.x, who.y - u.y, k.shove); }
        }
        if (u.t < k.every) return;
        act(u, 'stand');
      }
      if (u.car) { ride(u, dt); return; }
      if ((u.cargo || u.lift) && fork(u, dt)) return;
      if (u.act === 'heal') {                        // open wide
        const { much, wind, every, reach } = k.heals, to = u.ward; if (to) face(u, to.x, to.y, dt);
        if (!u.struck && u.t >= wind) { u.struck = true; if (to && up(to) && far(u, to) < reach + 9) { to.hp = Math.min(kinds[to.kind].hp, to.hp + much); news.push({ what: 'heal', unit: to, by: u }); } }
        if (u.t < every && to && up(to)) return;
        act(u, 'stand');
      }
      if (k.heals && !who && nurse(u, dt)) return;
      if (u.act === 'zap') { if (!u.struck && u.t >= k.zap.wind) { u.struck = true; u.rest = k.zap.rest; waves.push({ x: u.x, y: u.y, by: u, r: 0, t: 0, got: new Set() }); news.push({ what: 'zap', unit: u }); } if (u.t < k.zap.over) return; act(u, 'stand'); }
      if (u.act === 'set') { if (u.plan && u.t >= k.traps.wind) lay(u); if (u.t < k.traps.every && (u.plan || u.t >= k.traps.wind)) return; act(u, 'stand'); }
      if (k.zap && u.rest <= 0 && (who || !u.path.length) && bug(u)) { u.path = []; act(u, 'zap'); u.struck = false; return; }
      if (u.plan) { const [x, y] = u.plan; if (Math.hypot(x - u.x, y - u.y) <= 13 || !u.path.length) { u.path = []; if (Math.hypot(x - u.x, y - u.y) > 24) u.plan = null; else if (face(u, x, y, dt)) act(u, 'set'); else act(u, 'stand'); return; } }
      if (who) {
        const d = k.hammers ? ground(who.x - u.x, who.y - u.y) : far(u, who);
        if (k.hammers && d <= k.reach) {                      // whichever end is closer to them. in between, it turns
          const off = Math.abs(Math.atan2(Math.sin(heading(who.x - u.x, who.y - u.y) - u.angle), Math.cos(heading(who.x - u.x, who.y - u.y) - u.angle)));
          u.path = []; u.end = off < 0.35 ? 'head' : off > 2.2 ? 'tail' : null;
          if (u.end) { act(u, 'attack'); u.struck = false; } else { face(u, who.x, who.y, dt); act(u, 'run'); }
          return;
        }
        if (d <= k.reach && (k.laser ? clear(u, who) : k.spray ? clear(u, who, 2) : !k.throws || clear(u, who, 2))) { u.path = []; if (face(u, who.x, who.y, dt)) { act(u, 'attack'); u.struck = false; } else act(u, 'stand'); return; }
        if (k.leap && u.rest <= 0 && d >= k.leap.near && d <= k.leap.reach && spot(u, who)) { u.path = []; if (face(u, who.x, who.y, dt)) { act(u, 'leap'); u.struck = false; u.from = null; } return; }
        u.think -= dt; if (u.think <= 0) { u.path = route(u, who.x, who.y); u.think = 0.35; }
      }
      if (who) u.halt = 0;
      if (u.halt > 0) { u.halt -= dt; act(u, 'stand'); return; }                            // looking someone over
      if (!who && u.line) { work(u, dt); return; }
      if (!who && u.shy) { back(u, dt); return; }
      if (!u.path.length) { act(u, 'stand'); if (u.watch) { face(u, ...u.watch, dt); u.gaze -= dt; if (u.gaze <= 0) u.watch = null; } return; }
      const [x, y] = u.path[0], d = Math.hypot(x - u.x, y - u.y), go = pace(u) * dt;
      face(u, x, y, dt); act(u, 'run');
      if (d <= go) { u.x = x; u.y = y; u.path.shift(); } else {
        const nx = u.x + (x - u.x) / d * go, ny = u.y + (y - u.y) / d * go;
        u.stray = (u.stray || 0) - dt;
        if (!wall(u, nx, ny) || wall(u, u.x, u.y)) { u.x = nx; u.y = ny; }
        else { const c = map.middle(u.x, u.y); u.path = [c, ...map.route(...c, ...u.path[u.path.length - 1], u.stray > 0)]; u.stray = 3; }      // shoved off course: look again. if that was a moment ago, they're caught on a corner, or pacing back and forth beside one
      }
    }
    const airborne = u => u.act === 'leap' && u.from && !u.struck;
    function apart(dt) {                             // nobody stands on anybody. whoever flies only makes room for the others that do
      for (const a of units) for (const b of units) {
        if (a.id >= b.id || a.line && a.line.on || b.line && b.line.on || !up(a) || !up(b) || flies(a) !== flies(b) || airborne(a) || airborne(b) || a.haul && b.haul || a.car || b.car) continue;      // (forklifts at work would only get in each other's way)
        const need = kinds[a.kind].size + kinds[b.kind].size, dx = b.x - a.x || 0.01, dy = (b.y - a.y) * 1.3, d = Math.hypot(dx, dy); if (d >= need) continue;
        const push = Math.min(need - d, 60 * dt) / 2, px = dx / d * push, py = dy / d * push;
        for (const [u, s, o] of [[a, -1, b], [b, 1, a]]) if (!u.held && !wall(u, u.x + px * s, u.y + py * s)) { u.x += px * s; u.y += py * s; shoved(u, o, push); if (u.path.length === 1 && !u.target && Math.hypot(u.path[0][0] - u.x, u.path[0][1] - u.y) < need && !o.path.length && Math.hypot(u.path[0][0] - o.x, u.path[0][1] - o.y) < need) u.path = []; }      // someone's already standing there. close enough
      }
    }
    function settle(u, dt) {                         // walking for a second and a half, and still in the same place? it's too crowded up ahead. that'll do
      if (!up(u) || u.target || u.act !== 'run' || !u.path.length || !u.was || Math.hypot(u.x - u.was[0], u.y - u.was[1]) > 5) { u.was = [u.x, u.y]; u.wait = 0; return; }
      u.wait += dt; if (u.wait > 1.5) { u.path = []; u.wait = 0; }
    }
    function update(dt) {
      news = []; clock += dt;
      for (const u of units) step(u, dt);
      checking(dt); for (const u of units) if (u.line) watch(u, dt);
      for (const u of units) boarding(u); for (const c of cars) c.flash = Math.max(0, (c.flash || 0) - dt);
      for (const u of units) if (u.shoved) u.shoved = Math.max(0, u.shoved - dt); apart(dt); if (api.raid) api.raid.update(dt, news); if (api.base) api.base.update(dt, news);
      for (const u of units) { settle(u, dt); if (u.cargo) carry(u); }
      for (const it of traps) { it.t += dt; if (it.shut) continue; const u = units.find(u => up(u) && kinds[u.kind].side === 'dinosaur' && !airborne(u) && !u.held && far(u, it) <= kinds[it.by.kind].traps.wide); if (u) snap(it, u); }
      for (let i = traps.length - 1; i >= 0; i--) if (traps[i].shut && traps[i].t >= traps[i].lasts) traps.splice(i, 1);
      for (const w of waves) {
        const { reach, grow, stun: long } = kinds[w.by.kind].zap; w.t += dt; w.r = reach * Math.min(1, w.t / grow);
        for (const o of units) if (up(o) && kinds[o.kind].side === 'robot' && !friends(o, w.by) && !w.got.has(o) && far(o, w) <= w.r + 0.01) { w.got.add(o); hurt(o, w.by, 0, 0, 0, 0); stun(o, long); }
      }
      for (let i = waves.length - 1; i >= 0; i--) if (waves[i].t > kinds[waves[i].by.kind].zap.grow + 0.2) waves.splice(i, 1);
      for (const b of balls) { b.t += dt; if (b.t >= b.lasts && !b.done) { b.done = true; if (up(b.to)) { news.push({ what: 'hit', unit: b.to, by: b.from }); hurt(b.to, b.from, kinds[b.from.kind].harm, b.to.x - b.x, b.to.y - b.y, kinds[b.from.kind].shove); } } }
      for (let i = balls.length - 1; i >= 0; i--) if (balls[i].done) balls.splice(i, 1);
      return news;
    }
    for (const u of units) if (u.line) work(u, 0);
    const api = { learned: {}, cars, riders, seats: level.cars || 0, lift: told(lift), lower: told(lower), whole: CAR, board: told(board), light, units, balls, traps, waves, SIGHT, trap: told(trap), go: told(go), attack: told(attack), join: told(join), early, group, friends, update, up, left: () => [...new Set(units.filter(up).map(u => kinds[u.kind].side))] };
    const add = (kind, x, y) => { const u = { id: Math.max(...units.map(u => u.id)) + 1, kind, x, y, angle: 2.3, hp: kinds[kind].hp, target: null, team: null, path: [], act: 'stand', t: 0, struck: false, think: 0, rest: 0 }; units.push(u); return u; };
    if (level.raid) api.raid = StartCrap.raid(api, level.raid, { walk, engage, free, sees, add });
    if (level.base) api.base = StartCrap.base(api, level.base, { walk, band, add,
      leave(u) { u.hp = 0; u.team = null; units.splice(units.indexOf(u), 1); } });
    return api;
  };
})();
