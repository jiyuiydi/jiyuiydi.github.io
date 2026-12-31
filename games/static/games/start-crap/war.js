'use strict';
// Start Crap: the rules. No drawing in here.
//   war.units              { id, kind, x, y, angle, hp, target, path, act, t }. act: stand, run, back (away, still facing it), attack, leap, or fall. t: how long
//   war.go(unit, x, y)     walk there
//   war.attack(unit, who)  chase them, and don't stop until it's settled
//   war.follow(unit, who)  stay with a friend, and join in whenever they fight. This is how groups are made: order the leader, and the
//                          rest come along. Everyone in a group follows the same leader. Any other order leaves the group
//   war.group(unit)        them, and everyone following them
//   war.left()             the sides that still have someone standing
//   war.update(dt)         -> what just happened: { what: 'throw', 'hit', 'scratch' (from up close, whatever with), or 'out', unit, by }. or 'slam', with where: x, y. or 'leap', off the ground. or 'laser', from by to unit. or 'spray', a few times a second while the water's on
// Nobody fights until they're told to, or somebody hits them, or a friend they can see. Then they go for the closest one they can see from that side.
// A fight between the other two sides is none of their business. Whoever sees one, and has nothing else to do, turns to face it and backs away until it's out of sight.
// Dinosaurs turn tail and run instead, and look back once they're far enough.
StartCrap.kinds = {
  // reach: from middle to middle. wind: from starting to it landing, or leaving the hand. every: how long a whole go takes. shove: how far it knocks them. throws: what, if it does. mouth: how high up that leaves from
  // falls: seconds, for something that's dropped instead. flies: nothing on the ground is in its way, or in the way of throwing at it
  // hammers: instead of harm. each hits every enemy within wide of a spot that far out, in front of it or behind it. turn: how fast it turns, if not like everyone else. heavy: nothing knocks it back
  // leap: how it gets to someone between near and reach away. wind: crouching first. air: seconds up there. land: seconds after. rest: before it can do it again
  // laser: it gets there at once, but unlike what's thrown, it can't go over a car. balances: a hit sets it stepping again, to stay on its feet
  // spray: everyone in front, out to reach, and wide to either side, in radians. harm: every beat seconds, until last. push: divided by their size, how fast it moves them. turn: while spraying
  quarterback: { side: 'human', name: 'QUARTERBACK', hp: 60, speed: 58, size: 6, reach: 116, harm: 20, wind: 0.42, every: 1.4, shove: 9, throws: 'football', mouth: 24 },
  compy: { side: 'dinosaur', name: 'COMPY', hp: 22, speed: 92, size: 3, reach: 14, harm: 4, wind: 0.16, every: 0.46, shove: 0 },
  velociraptor: { side: 'dinosaur', name: 'VELOCIRAPTOR', hp: 85, speed: 84, size: 6, reach: 21, harm: 12, wind: 0.18, every: 0.7, shove: 0,
    leap: { near: 36, reach: 86, harm: 24, shove: 10, wind: 0.25, air: 0.36, land: 0.2, rest: 3 } },
  firefighter: { side: 'human', name: 'FIREFIGHTER', hp: 90, speed: 50, size: 7, reach: 68, wind: 0.25, every: 2.2, turn: 5, spray: { wide: 0.45, harm: 3, beat: 0.25, last: 1.75, push: 640, turn: 1.8 } },
  forklift: { side: 'human', name: 'FORKLIFT', hp: 110, speed: 70, size: 9, reach: 24, harm: 18, wind: 0.34, every: 1.3, shove: 12 },
  dilophosaurus: { side: 'dinosaur', name: 'DILOPHOSAURUS', hp: 85, speed: 66, size: 7, reach: 104, harm: 12, wind: 0.5, every: 1.05, shove: 0, throws: 'venom', mouth: 20 },
  brachiosaurus: { side: 'dinosaur', name: 'BRACHIOSAURUS', hp: 300, speed: 38, size: 15, reach: 50, every: 2.6, turn: 3, heavy: true,
    hammers: { head: { out: 38, wide: 21, harm: 40, wind: 0.75, shove: 6 }, tail: { out: -36, wide: 30, harm: 18, wind: 0.5, shove: 18 } } },
  mule: { side: 'robot', name: 'MULE', hp: 150, speed: 32, size: 10, reach: 136, harm: 30, wind: 0.7, every: 2.4, shove: 0, laser: true, balances: true },
  drone: { side: 'robot', name: 'QUADCOPTER DRONE', hp: 120, speed: 80, size: 9, reach: 13, harm: 26, wind: 0.35, every: 1.7, shove: 0, throws: 'package', mouth: 20, falls: 0.3, flies: true },
};
StartCrap.war = (() => {
  const TURN = 11, BALL = 250, SIGHT = 5 * 32, HEAT = 3, BACK = 0.4, { kinds, map } = StartCrap;
  const START = [['quarterback', 372, 284], ['quarterback', 402, 278], ['quarterback', 356, 334], ['forklift', 318, 326], ['firefighter', 340, 358], ['compy', 380, 372], ['compy', 344, 376], ['compy', 362, 384], ['velociraptor', 404, 352], ['brachiosaurus', 436, 366], ['dilophosaurus', 488, 362], ['drone', 446, 250], ['drone', 480, 268], ['mule', 444, 292]];
  // HEAT: seconds a fight still counts as one after the last blow. BACK: how fast they back away, next to walking
  const heading = (dx, dy) => Math.atan2(dy / 0.6, dx);        // the ground is squashed, so that's how far around they really are
  const ground = (dx, dy) => Math.hypot(dx, dy / 0.6);         // and how far apart

  return start => {
    const units = [], balls = []; let news = [];
    const flies = u => !!kinds[u.kind].flies, wall = (u, x, y) => (flies(u) ? x < 0 || y < 0 || x > map.W || y > map.H : map.wall(x, y)), clear = (a, b, what) => flies(a) || flies(b) || map.clear(a.x, a.y, b.x, b.y, what);      // clear: nothing between those two
    const route = (u, x, y) => (flies(u) ? [[Math.max(8, Math.min(map.W - 8, x)), Math.max(8, Math.min(map.H - 8, y))]] : map.route(u.x, u.y, x, y));
    (start || START).forEach(([kind, x, y], id) => { if (!kinds[kind].flies) [x, y] = map.nearest(x, y); units.push({ id, kind, x, y, angle: kinds[kind].side === 'dinosaur' && kind !== 'brachiosaurus' ? -1.9 : 1.2, hp: kinds[kind].hp, target: null, follow: null, path: [], act: 'stand', t: id * 0.7, struck: false, think: 0, rest: 0 }); });
    const up = u => u.hp > 0, far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const act = (u, what) => { if (u.act !== what) { u.act = what; u.t = 0; } };

    function go(u, x, y) { if (!up(u)) return; u.follow = null; u.target = null; u.watch = null; u.path = route(u, x, y); if (u.act === 'attack') act(u, 'stand'); }
    function attack(u, who) { if (!up(u) || !up(who) || friends(u, who)) return; u.follow = null; engage(u, who); }
    function engage(u, who) { u.target = who; u.path = []; u.think = 0; u.watch = null; }
    const friends = (a, b) => kinds[a.kind].side === kinds[b.kind].side, group = u => units.filter(o => o === u || o.follow === u);
    function follow(u, who) {
      if (!up(u) || !up(who) || u === who || !friends(u, who)) return;
      if (who.follow === u) who.follow = null;       // told to follow one of its own: that one leads now
      who = who.follow || who;                       // following a follower is following their leader
      for (const o of units) if (o.follow === u && o !== who) { o.follow = who; o.think = 0; }      // and it brings its own followers along
      u.follow = who; u.target = null; u.path = []; u.think = 0; if (u.act === 'attack') act(u, 'stand');
    }
    // The leader is out. Whoever is closest takes over, and carries on with the same orders
    function succeed(u) {
      const rest = units.filter(o => o.follow === u && up(o)).sort((a, b) => far(a, u) - far(b, u)), next = rest[0]; if (!next) return;
      for (const o of rest) o.follow = o === next ? null : next;
      if (u.target) { if (next.target !== u.target) engage(next, u.target); } else if (u.path.length) { const [x, y] = u.path[u.path.length - 1]; next.target = null; next.path = route(next, x, y); }
      u.heir = next;
    }
    // Whoever has nothing else to do, or is following someone who isn't walking
    const free = u => up(u) && !u.target && (u.follow ? u.follow.act !== 'run' || u.follow.shy : !u.path.length);
    const sees = (u, who) => far(u, who) <= SIGHT && clear(u, who, 2);      // 5 tiles, and over anything that can be thrown over
    function alarm(u, by) {                          // u was hit. friends who saw it go for the closest one they can see from that side
      for (const o of units) {
        if (o === u || !friends(o, u) || friends(o, by) || !free(o) || !sees(o, u)) continue;
        const foe = units.filter(f => up(f) && friends(f, by) && sees(o, f)).sort((a, b) => far(a, o) - far(b, o))[0];
        if (foe) engage(o, foe);
      }
    }
    const hot = (u, foe) => { u.foe = foe; u.heat = HEAT; };
    function hurt(u, by, harm, dx, dy, shove) {
      if (!up(u)) return;
      hot(u, by); hot(by, u);
      u.hp = Math.max(0, u.hp - harm); u.flash = 0.12; if (kinds[u.kind].balances && u.act === 'stand') u.t = 0;
      const d = Math.hypot(dx, dy) || 1, x = u.x + dx / d * shove, y = u.y + dy / d * shove;
      if (shove && !kinds[u.kind].heavy && !airborne(u) && !wall(u, x, y)) { u.x = x; u.y = y; }
      if (!u.hp) { succeed(u); u.follow = null; u.target = null; u.path = []; act(u, 'fall'); for (const o of units) if (o.target === u) { o.target = null; o.path = []; } news.push({ what: 'out', unit: u, by }); alarm(u, by); return; }
      if (free(u) && up(by) && !friends(u, by)) engage(u, by);      // hey!
      alarm(u, by);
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
        if (!kinds[o.kind].heavy && !airborne(o) && !wall(o, x, y)) { o.x = x; o.y = y; }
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
    // A fight that's none of their side's business, seen by anyone in this leader's group -> lead.shy, the middle of it, or null. The whole group backs away together
    function look(lead, dt) {
      lead.look = (lead.look || 0) - dt; if (lead.target || lead.path.length) { lead.shy = null; return; }
      if (lead.look > 0) return;
      lead.look = 0.2;
      const all = group(lead).filter(up), range = SIGHT + (lead.shy ? 12 : 0), ours = f => friends(f, lead) || friends(f.foe, lead);      // a bit further once they've begun, so they don't dither at the edge
      const seen = units.filter(f => up(f) && f.heat > 0 && all.some(o => far(o, f) <= range && clear(o, f, 2))).sort((a, b) => far(a, lead) - far(b, lead)), f = seen[0];
      if (!f && lead.shy && flees(lead)) for (const o of all) { o.watch = lead.shy; o.gaze = 1.3; }      // far enough. now, what was that?
      lead.shy = !f || seen.some(ours) ? null : [(f.x + f.foe.x) / 2, (f.y + f.foe.y) / 2];
    }
    const flees = u => kinds[u.kind].side === 'dinosaur';
    function back(u, dt) {
      const lead = u.follow || u, [x, y] = lead.shy, run = flees(u), go = (run ? 1 : BACK) * Math.min(...group(lead).filter(up).map(o => kinds[o.kind].speed)) * dt;
      u.path = []; if (!run && !face(u, x, y, dt)) { if (u.act !== 'back') act(u, 'stand'); return; }
      const away = Math.atan2(lead.y - y, lead.x - x), side = u.side || 1;
      for (const off of [0, 0.5, 1, 1.45, -0.5, -1, -1.45]) {                             // around whatever's behind them. it keeps to the side that worked
        const a = away + off * side, cx = Math.cos(a), cy = Math.sin(a);
        if (wall(u, u.x + cx * 7, u.y + cy * 7) || wall(u, u.x + cx * go, u.y + cy * go)) continue;
        if (off < 0) u.side = -side;
        u.x += cx * go; u.y += cy * go; if (run) face(u, u.x + cx * 40, u.y + cy * 40, dt); act(u, run ? 'run' : 'back'); return;
      }
      act(u, 'stand'); face(u, x, y, dt);                                                 // cornered. keep an eye on it
    }
    const GAP = 13;                                 // how close followers come, and more for a bigger group
    function tag(u, dt) {                            // a follower does as its leader does
      const lead = u.follow;
      if (lead.target) { if (u.target !== lead.target) engage(u, lead.target); return; }
      if (u.target && lead.act === 'run' && !lead.shy) { u.target = null; u.path = []; }                // come on, we're leaving
      if (u.target || lead.shy) return;
      const near = GAP + 5 * Math.sqrt(units.filter(o => o.follow === lead).length), d = far(u, lead), plain = clear(u, lead);
      if (d <= near && plain) { u.path = []; return; }
      if (!u.path.length && d < near + 7 && plain) return;                                  // no fidgeting
      u.think -= dt; if (u.think <= 0 || !u.path.length) { u.path = route(u, lead.x, lead.y); u.think = 0.25; }
    }
    function step(u, dt) {
      if (up(u) && !u.follow) look(u, dt);
      if (u.follow && up(u)) tag(u, dt);
      const k = kinds[u.kind], who = u.target; u.t += dt; u.flash = Math.max(0, (u.flash || 0) - dt); u.rest -= dt; u.heat = Math.max(0, (u.heat || 0) - dt);
      if (!up(u)) return;
      if (u.act === 'leap') { if (who && !u.from) face(u, who.x, who.y, dt); leap(u); return; }
      if (u.act === 'attack') {                      // once begun, it finishes
        if (who) hot(u, who);
        if (who && !k.hammers) face(u, who.x, who.y, dt, k.spray && k.spray.turn);
        if (k.spray) spray(u, dt);
        if (!k.spray && !u.struck && u.t >= (k.hammers ? k.hammers[u.end] : k).wind) {
          u.struck = true;
          if (k.hammers) slam(u);
          else if (k.laser) { if (who && clear(u, who)) { news.push({ what: 'laser', unit: who, by: u }); hurt(who, u, k.harm, 0, 0, 0); } }
          else if (who && k.throws) { balls.push({ x: u.x, y: u.y, z: k.mouth, from: u, to: who, t: 0, lasts: k.falls || Math.max(0.12, far(u, who) / BALL) }); news.push({ what: 'throw', unit: u }); }
          else if (who && far(u, who) < k.reach + 8) { news.push({ what: 'scratch', unit: who, by: u }); hurt(who, u, k.harm, who.x - u.x, who.y - u.y, k.shove); }
        }
        if (u.t < k.every) return;
        act(u, 'stand');
      }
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
      if (!who && (u.follow || u).shy) { back(u, dt); return; }
      if (!u.path.length) { act(u, 'stand'); if (u.watch) { face(u, ...u.watch, dt); u.gaze -= dt; if (u.gaze <= 0) u.watch = null; } return; }
      const [x, y] = u.path[0], d = Math.hypot(x - u.x, y - u.y), go = k.speed * dt;
      face(u, x, y, dt); act(u, 'run');
      if (d <= go) { u.x = x; u.y = y; u.path.shift(); } else {
        const nx = u.x + (x - u.x) / d * go, ny = u.y + (y - u.y) / d * go;
        if (wall(u, nx, ny) && !wall(u, u.x, u.y)) { const c = map.middle(u.x, u.y); u.path = [c, ...map.route(...c, ...u.path[u.path.length - 1])]; }      // shoved off course: look again
        else { u.x = nx; u.y = ny; }
      }
    }
    const airborne = u => u.act === 'leap' && u.from && !u.struck;
    function apart(dt) {                             // nobody stands on anybody. whoever flies only makes room for the others that do
      for (const a of units) for (const b of units) {
        if (a.id >= b.id || !up(a) || !up(b) || flies(a) !== flies(b) || airborne(a) || airborne(b)) continue;
        const need = kinds[a.kind].size + kinds[b.kind].size, dx = b.x - a.x || 0.01, dy = (b.y - a.y) * 1.3, d = Math.hypot(dx, dy); if (d >= need) continue;
        const push = Math.min(need - d, 60 * dt) / 2, px = dx / d * push, py = dy / d * push;
        for (const [u, s] of [[a, -1], [b, 1]]) if (!wall(u, u.x + px * s, u.y + py * s)) { u.x += px * s; u.y += py * s; if (u.path.length === 1 && !u.target && !u.follow && Math.hypot(u.path[0][0] - u.x, u.path[0][1] - u.y) < need) u.path = []; }
      }
    }
    function update(dt) {
      news = [];
      for (const u of units) step(u, dt);
      apart(dt);
      for (const b of balls) { b.t += dt; if (b.t >= b.lasts && !b.done) { b.done = true; if (up(b.to)) { news.push({ what: 'hit', unit: b.to, by: b.from }); hurt(b.to, b.from, kinds[b.from.kind].harm, b.to.x - b.x, b.to.y - b.y, kinds[b.from.kind].shove); } } }
      for (let i = balls.length - 1; i >= 0; i--) if (balls[i].done) balls.splice(i, 1);
      return news;
    }
    return { units, balls, go, attack, follow, group, friends, update, up, left: () => [...new Set(units.filter(up).map(u => kinds[u.kind].side))] };
  };
})();
