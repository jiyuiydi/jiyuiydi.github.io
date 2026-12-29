'use strict';
// Start Crap: the rules. No drawing in here.
//   war.units              { id, kind, x, y, angle, hp, target, path, act, t }. act: stand, run, attack, or fall. t: how long
//   war.go(unit, x, y)     walk there
//   war.attack(unit, who)  chase them, and don't stop until it's settled
//   war.follow(unit, who)  stay with a friend, and join in whenever they fight. This is how groups are made: order the leader, and the
//                          rest come along. Everyone in a group follows the same leader. Any other order leaves the group
//   war.group(unit)        them, and everyone following them
//   war.update(dt)         -> what just happened: { what: 'throw', 'hit', 'scratch', or 'out', unit, by }
// Nobody fights until they're told to, or somebody hits them first.
StartCrap.kinds = {
  // reach: from middle to middle. wind: from starting to it landing, or leaving the hand. every: how long a whole go takes. shove: how far it knocks them
  quarterback: { side: 'human', name: 'QUARTERBACK', hp: 60, speed: 58, size: 6, reach: 116, harm: 20, wind: 0.42, every: 1.4, shove: 9, throws: true },
  compy: { side: 'dinosaur', name: 'COMPY', hp: 35, speed: 92, size: 5, reach: 17, harm: 5, wind: 0.16, every: 0.46, shove: 0 },
};
StartCrap.war = (() => {
  const TURN = 11, BALL = 250, { kinds, map } = StartCrap;
  const START = [['quarterback', 372, 284], ['quarterback', 402, 278], ['quarterback', 356, 334], ['compy', 408, 366], ['compy', 432, 354], ['compy', 440, 376], ['compy', 380, 372], ['compy', 344, 376], ['compy', 462, 346]];
  const heading = (dx, dy) => Math.atan2(dy / 0.6, dx);        // the ground is squashed, so that's how far around they really are

  return start => {
    const units = [], balls = []; let news = [];
    (start || START).forEach(([kind, x, y], id) => { [x, y] = map.nearest(x, y); units.push({ id, kind, x, y, angle: kind === 'compy' ? -1.9 : 1.2, hp: kinds[kind].hp, target: null, follow: null, path: [], act: 'stand', t: id * 0.7, struck: false, think: 0 }); });
    const up = u => u.hp > 0, far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const act = (u, what) => { if (u.act !== what) { u.act = what; u.t = 0; } };

    function go(u, x, y) { if (!up(u)) return; u.follow = null; u.target = null; u.path = map.route(u.x, u.y, x, y); if (u.act === 'attack') act(u, 'stand'); }
    function attack(u, who) { if (!up(u) || !up(who) || friends(u, who)) return; u.follow = null; engage(u, who); }
    function engage(u, who) { u.target = who; u.path = []; u.think = 0; }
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
      if (u.target) { if (next.target !== u.target) engage(next, u.target); } else if (u.path.length) { const [x, y] = u.path[u.path.length - 1]; next.target = null; next.path = map.route(next.x, next.y, x, y); }
      u.heir = next;
    }
    function hurt(u, by, harm, dx, dy, shove) {
      if (!up(u)) return;
      u.hp = Math.max(0, u.hp - harm); u.flash = 0.12;
      const d = Math.hypot(dx, dy) || 1, x = u.x + dx / d * shove, y = u.y + dy / d * shove;
      if (shove && !map.wall(x, y)) { u.x = x; u.y = y; }
      if (!u.hp) { succeed(u); u.follow = null; u.target = null; u.path = []; act(u, 'fall'); for (const o of units) if (o.target === u) { o.target = null; o.path = []; } news.push({ what: 'out', unit: u, by }); return; }
      if (!u.target && up(by) && !friends(u, by) && (u.follow ? u.follow.act !== 'run' : !u.path.length)) engage(u, by);      // hey!
    }
    function face(u, x, y, dt) {                     // -> whether it's facing there yet
      const d = Math.atan2(Math.sin(heading(x - u.x, y - u.y) - u.angle), Math.cos(heading(x - u.x, y - u.y) - u.angle));
      u.angle += Math.sign(d) * Math.min(Math.abs(d), TURN * dt); return Math.abs(d) < 0.5;
    }
    const GAP = 13;                                 // how close followers come, and more for a bigger group
    function tag(u, dt) {                            // a follower does as its leader does
      const lead = u.follow;
      if (lead.target) { if (u.target !== lead.target) engage(u, lead.target); return; }
      if (u.target && lead.act === 'run') { u.target = null; u.path = []; }                // come on, we're leaving
      if (u.target) return;
      const near = GAP + 5 * Math.sqrt(units.filter(o => o.follow === lead).length), d = far(u, lead), plain = map.clear(u.x, u.y, lead.x, lead.y);
      if (d <= near && plain) { u.path = []; return; }
      if (!u.path.length && d < near + 7 && plain) return;                                  // no fidgeting
      u.think -= dt; if (u.think <= 0 || !u.path.length) { u.path = map.route(u.x, u.y, lead.x, lead.y); u.think = 0.25; }
    }
    function step(u, dt) {
      if (u.follow && up(u)) tag(u, dt);
      const k = kinds[u.kind], who = u.target; u.t += dt; u.flash = Math.max(0, (u.flash || 0) - dt);
      if (!up(u)) return;
      if (u.act === 'attack') {                      // once begun, it finishes
        if (who) face(u, who.x, who.y, dt);
        if (!u.struck && u.t >= k.wind) {
          u.struck = true;
          if (who && k.throws) { balls.push({ x: u.x, y: u.y, z: 24, from: u, to: who, t: 0, lasts: Math.max(0.12, far(u, who) / BALL) }); news.push({ what: 'throw', unit: u }); }
          else if (who && far(u, who) < k.reach + 8) { news.push({ what: 'scratch', unit: who, by: u }); hurt(who, u, k.harm, 0, 0, 0); }
        }
        if (u.t < k.every) return;
        act(u, 'stand');
      }
      if (who) {
        const d = far(u, who);
        if (d <= k.reach && (!k.throws || map.clear(u.x, u.y, who.x, who.y, 2))) { u.path = []; if (face(u, who.x, who.y, dt)) { act(u, 'attack'); u.struck = false; } else act(u, 'stand'); return; }
        u.think -= dt; if (u.think <= 0) { u.path = map.route(u.x, u.y, who.x, who.y); u.think = 0.35; }
      }
      if (!u.path.length) { act(u, 'stand'); return; }
      const [x, y] = u.path[0], d = Math.hypot(x - u.x, y - u.y), go = k.speed * dt;
      face(u, x, y, dt); act(u, 'run');
      if (d <= go) { u.x = x; u.y = y; u.path.shift(); } else {
        const nx = u.x + (x - u.x) / d * go, ny = u.y + (y - u.y) / d * go;
        if (map.wall(nx, ny) && !map.wall(u.x, u.y)) { const c = map.middle(u.x, u.y); u.path = [c, ...map.route(...c, ...u.path[u.path.length - 1])]; }      // shoved off course: look again
        else { u.x = nx; u.y = ny; }
      }
    }
    function apart(dt) {                             // nobody stands on anybody
      for (const a of units) for (const b of units) {
        if (a.id >= b.id || !up(a) || !up(b)) continue;
        const need = kinds[a.kind].size + kinds[b.kind].size, dx = b.x - a.x || 0.01, dy = (b.y - a.y) * 1.3, d = Math.hypot(dx, dy); if (d >= need) continue;
        const push = Math.min(need - d, 60 * dt) / 2, px = dx / d * push, py = dy / d * push;
        for (const [u, s] of [[a, -1], [b, 1]]) if (!map.wall(u.x + px * s, u.y + py * s)) { u.x += px * s; u.y += py * s; if (u.path.length === 1 && !u.target && !u.follow && Math.hypot(u.path[0][0] - u.x, u.path[0][1] - u.y) < need) u.path = []; }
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
    return { units, balls, go, attack, follow, group, friends, update, up, standing: kind => units.filter(u => up(u) && u.kind === kind).length };
  };
})();
