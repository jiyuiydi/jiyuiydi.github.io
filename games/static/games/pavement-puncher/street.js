'use strict';
// A round against a street: the rules, and nothing to see or hear. The road is the other fighter. Its health is how much asphalt it has left.
//   const it = PavementPuncher.fight(giant, round, tell)      tell(what, details): something happened, see pavement-puncher.js
//   it.update(dt, pad), and then it.over is null, 'won', or 'lost'
// Each lane has COLS tiles, and each tile takes two hits. Traffic only comes down a lane that has enough road left, so closing one sends its traffic
// to the others, and the last one gets it all.
// Now and then the street throws a curve ball. Which ones, and when, is in CURVES:
//   crane    a wide load, in one lane, with a wrecking ball that swings over the lanes on both sides. it has health of its own: hit the ball, kick the truck,
//            or knock another car into it. ball: which lane the ball is over, and it can be between two. ballX(car): where
//   police   a traffic break. it weaves across all the lanes, and nobody else comes until it's gone. then everybody does, unless it was turned around
//   cones    a truck that loses its cones, see it.cones. cars stop for them, and they hurt. a hit on the tile next to one gets rid of it
(() => {
  const COLS = 10, LANES = 4, T = 24, LEFT = 8, TOP = 112, W = 256, NEED = 4;        // NEED: how many whole or cracked tiles keep a lane open
  // Damage, speed, and length. heavy: a punch only slows it down
  const KINDS = { car: { hurts: 20, speed: 62, long: 28 }, bike: { hurts: 14, speed: 112, long: 15 }, truck: { hurts: 30, speed: 42, long: 44, heavy: true },
    crane: { hurts: 25, speed: 24, long: 56, heavy: true }, police: { hurts: 24, speed: 46, long: 30 }, cones: { hurts: 24, speed: 50, long: 44, heavy: true } };
  const CURVES = [[[0.86, 'cones'], [0.64, 'police'], [0.42, 'crane']], [[0.9, 'cones'], [0.74, 'crane'], [0.5, 'police'], [0.3, 'cones']], [[0.92, 'police'], [0.8, 'cones'], [0.62, 'crane'], [0.4, 'cones'], [0.24, 'police']]];      // for each round, how much road is left when each one is sent for
  const BALL = 25, SPIKE = 12, CONES = [3, 4, 5], DENTS = [2, 3, 3], SWING = 2.5, ballX = c => c.x + c.dir * 44;      // what they do to you, how many cones and how much health in each round, and seconds for the ball to go there and back
  const LIGHT = { green: 9, yellow: 1.2, red: 3.4 }, WARN = 0.75, SORE = 1.2, RUSH = 6;
  const way = lane => (lane < LANES / 2 ? -1 : 1), colAt = x => Math.max(0, Math.min(COLS - 1, Math.floor((x - LEFT) / T))), middle = col => LEFT + col * T + T / 2;

  PavementPuncher.fight = (giant, round, tell = () => { }, random = Math.random) => {
    const { moves, speed } = giant, roots = giant === PavementPuncher.giants.twig;
    const tiles = Array.from({ length: LANES }, () => new Array(COLS).fill(2));
    const me = { x: 60, lane: 2, from: 2, face: 1, action: 'stand', t: 0, health: 100, focus: 0, sore: 0, chain: 0, landed: false, next: null, spoiled: false };
    const it = { tiles, me, cars: [], coming: [], cones: [], later: [], fist: null, light: 'green', time: 99, rush: 0, over: null, points: 0, touched: false, tricks: 0 };
    let lit = 0, wait = 1.2, rushed = false, siren = 0; const curves = [...CURVES[Math.min(round, CURVES.length) - 1]], last = new Array(LANES).fill(-9);
    let clock = 0;
    const left = () => tiles.flat().reduce((a, b) => a + b, 0) / (LANES * COLS * 2), has = lane => tiles[lane].filter(Boolean).length;
    const act = name => { me.action = name; me.t = 0; me.landed = false; me.spoiled = false; }, move = () => moves[me.action === 'cross' ? 'punch' : me.action];
    // The lanes with traffic. There's always one, for as long as there's any road
    function open() {
      const all = [...tiles.keys()], good = all.filter(n => has(n) >= NEED);
      if (good.length) return good;
      const most = Math.max(...all.map(has)); return most ? [all.find(n => has(n) === most)] : [];
    }

    function crack(lane, col, much = 1) {
      if (lane < 0 || lane >= LANES || col < 0 || col >= COLS) return false;
      const under = coneAt(lane, col); for (const c of [...it.cones]) if (Math.abs(c.lane - lane) + Math.abs(c.col - col) < 2) pop(c, true);
      if (under || !tiles[lane][col]) return false;          // the cone took it
      const before = tiles[lane][col]; tiles[lane][col] = Math.max(0, before - much);
      const done = before - tiles[lane][col], gone = !tiles[lane][col];
      it.points += done * 50 + (gone ? 100 : 0); me.focus = Math.min(1, me.focus + done * 0.028);
      tell(gone ? 'broke' : 'cracked', { lane, col });
      if (gone && !has(lane)) { it.points += 500; tell('lane', { lane }); }
      if (!rushed && left() < 0.45) { rushed = true; it.rush = RUSH; it.light = 'green'; lit = 0; tell('rush'); }
      return true;
    }
    const coneAt = (lane, col) => it.cones.find(c => c.lane === lane && c.col === col);
    function pop(c, mine) { it.cones.splice(it.cones.indexOf(c), 1); if (mine) { it.points += 100; me.focus = Math.min(1, me.focus + 0.02); } tell('pop', c); }
    // Something of yours hit a car. Most turn around, but a crane has to be worn down
    function whack(car, times = 1, much = 1) {
      if (car.kind !== 'crane') { turn(car, true, times); return; }
      if (car.sore > 0) return;
      car.sore = 0.5; car.slow = 0.9; car.health -= much; tell('dent', { car });
      if (car.health <= 0) { it.points += 1000; me.focus = Math.min(1, me.focus + 0.25); turn(car, true, 1); tell('beaten', { car }); }
    }
    function harm(much, shove, d) { it.touched = true; me.health = Math.max(0, me.health - much); me.sore = SORE; me.next = null; me.chain = 0; me.from = me.lane; me.shove = shove; act('hurt'); tell('ouch', { ...d, much }); }
    function turn(car, mine, times = 1) {                    // around it goes, back the way it came
      car.turned = true; car.v = -car.dir * 130; car.spin = 0; car.times = times;
      if (mine) { it.points += 200 * times; me.focus = Math.min(1, me.focus + 0.06); tell('turned', { car, times }); }
    }
    // Which tile gets hit: the one just ahead, or else the one underfoot, or else one farther on. If they're all gone, just ahead anyway
    const aim = () => { const at = d => colAt(me.x + me.face * d); return [28, 6, 28 + T].map(at).find(c => tiles[me.lane][c] && !coneAt(me.lane, c)) ?? at(28); };
    const ahead = (far = 46) => it.cars.filter(c => !c.turned && c.lane === me.lane && (c.x - me.x) * me.face > -8 && (c.x - me.x) * me.face - KINDS[c.kind].long / 2 < far);

    function land() {
      const { face, lane, chain } = me, col = aim(), cars = ahead();
      me.landed = true;
      if (me.action === 'special') {
        tell('special', { lane });
        if (roots) {                                         // out along the lane both ways, and a little to the sides
          const at = colAt(me.x);
          for (let d = 0; d < COLS; d++) for (const s of d ? [-1, 1] : [1]) it.later.push({ t: d * 0.06, lane, col: at + d * s, much: 2 });
          for (const s of [-1, 1]) for (let d = -2; d <= 2; d++) it.later.push({ t: 0.1 + Math.abs(d) * 0.06, lane: lane + s, col: at + d, much: 1 });
        } else it.fist = { x: me.x + face * 40, lane, dir: face, home: false, did: -1 };
        return;
      }
      const kick = me.action === 'kick'; let struck = false;
      const crane = it.cars.find(c => c.kind === 'crane' && !c.turned && !c.knocked && Math.abs(c.ball - lane) < 0.75 && (ballX(c) - me.x) * face > -10 && (ballX(c) - me.x) * face < 46);
      if (crane) { crane.knocked = 0.9; whack(crane); tell('hit', { kick, col, lane, car: true }); return; }
      if (coneAt(lane, col)) { pop(coneAt(lane, col), false); harm(SPIKE, -face, { cone: true }); return; }      // right on the point
      for (const c of cars) {
        if (KINDS[c.kind].heavy && !kick) { c.slow = 0.7; struck = true; tell('clang', { car: c }); } else { whack(c); struck = true; }
      }
      if (struck && !kick) { tell('hit', { kick, col, lane, car: true }); return; }      // a punch is for the one or the other
      let any = false;
      const on = (l, c, much) => { any = crack(l, c, much) || any; };
      on(lane, col, kick ? 2 : 1);
      if (kick && roots) { on(lane - 1, col, 1); on(lane + 1, col, 1); }
      if (kick && !roots) { on(lane, col + face, 1); on(lane, col + face * 2, 1); }
      for (let n = 1; n <= chain; n++) on(lane, col + face * (n + (kick && !roots ? 2 : 0)), 1);      // a hit that comes just as the last one spreads runs on farther
      if (roots && any && !tiles[lane][col] && random() < 0.3) on(lane + (random() < 0.5 ? -1 : 1), col, 1);
      tell('hit', { kick, col, lane, any, chain });
    }

    // The trick nobody mentions: press again just after a hit lands, and not before. It flows into the next one, and that one reaches farther
    const SOON = 0.03, LATE = 0.1;
    function buttons(pad) {
      const { fire, action } = pad.hit, busy = moves[me.action] || me.action === 'cross', m = move();
      if ((fire && pad.action || action && pad.fire) && me.focus >= 1 && me.action !== 'hurt' && me.action !== 'special' && !(busy && me.landed)) { me.focus = 0; me.chain = 0; me.next = null; act('special'); tell('gather'); return; }
      if (!fire && !action) return;
      const want = action ? 'kick' : 'punch';
      if (busy && me.action !== 'special') {
        const since = me.t - m.hit;
        if (me.landed && !me.spoiled && since >= SOON && since <= LATE) { me.chain = Math.min(3, me.chain + 1); it.tricks++; begin(want); tell('trick', { chain: me.chain }); return; }
        me.spoiled = true; me.next = want; return;
      }
      if (me.action === 'hurt' || me.action === 'special') { me.next = want; return; }
      me.chain = 0; begin(want);
    }
    let other = false;
    function begin(want) { me.next = null; me.from = me.lane; if (want === 'punch') { act(other ? 'cross' : 'punch'); other = !other; } else act('kick'); tell('swing', { kick: want === 'kick' }); }

    function walk(dt, pad) {
      if (pad.x) { me.face = pad.x; me.x = Math.max(LEFT + 6, Math.min(W - LEFT - 6, me.x + pad.x * speed * dt)); }
      const hopping = me.action === 'hop' && me.t < 0.17;
      if (!hopping && pad.y && (pad.hit.up || pad.hit.down || me.action !== 'hop' || me.t > 0.24)) {
        const to = me.lane + pad.y;
        if (to >= 0 && to < LANES) { me.from = me.lane; me.lane = to; act('hop'); tell('hop'); return; }
      }
      if (hopping || me.action === 'hop' && pad.y && me.t < 0.25) return;
      const want = pad.x ? 'walk' : 'stand';
      if (me.action !== want) { me.from = me.lane; act(want); }
    }

    // The next curve ball, one at a time, and never on top of the rush
    const odd = c => c.kind === 'crane' || c.kind === 'police' || c.kind === 'cones';
    function curveBall() {
      if (!curves.length || left() > curves[0][0] || it.rush > 0 || it.cars.some(odd) || it.coming.some(odd)) return;
      const kind = curves.shift()[1], lanes = open(), good = kind === 'crane' ? lanes.filter(n => n === 1 || n === 2) : lanes, from = good.length ? good : lanes, lane = from[Math.floor(random() * from.length)];
      if (lane === undefined) return;
      it.coming.push({ lane, kind, t: kind === 'crane' ? 1.8 : 1.3, paint: 0 }); tell('curve', { kind, lane });
    }
    const extra = kind => (kind === 'crane' ? { health: DENTS[Math.min(round, 3) - 1], ball: 0, swing: 0, knocked: 0, sore: 0 } : kind === 'police' ? { weave: random() * 6 } : kind === 'cones' ? { load: CONES[Math.min(round, 3) - 1], did: -1 } : {});
    // What only they do
    function oddities(c, dt) {
      if (c.kind === 'crane') {
        c.sore = Math.max(0, c.sore - dt); c.knocked = Math.max(0, c.knocked - dt); const was = c.ball;
        if (!c.knocked) c.swing += dt; c.ball = c.lane + Math.sin(c.swing / SWING * Math.PI * 2) * 1.15;
        if ((was - c.lane) * (c.ball - c.lane) < 0) tell('swing by', { car: c });
        if (!c.knocked && !me.sore && me.action !== 'special' && Math.abs(ballX(c) - me.x) < 17 && Math.abs(c.ball - me.lane) < 0.45) harm(BALL, c.dir, { ball: true });
      }
      if (c.kind === 'police') {
        c.weave += dt * 2.3; c.at = (LANES - 1) / 2 * (1 + Math.sin(c.weave)); c.lane = Math.round(c.at); siren -= dt; if (siren <= 0) { siren = 0.45; tell('siren', { car: c }); }
      }
      if (c.kind === 'cones' && c.load) {
        const back = c.x - c.dir * 34, col = colAt(back);
        if (back > LEFT + 12 && back < W - LEFT - 12 && col !== c.did) { c.did = col; if (tiles[c.lane][col] && !coneAt(c.lane, col) && !coneAt(c.lane, col - c.dir) && (c.lane !== me.lane || Math.abs(middle(col) - me.x) > 30) && random() < 0.6) { c.load--; it.cones.push({ lane: c.lane, col, t: 0 }); tell('cone', { lane: c.lane, col }); } }
      }
      for (const o of [...it.cones]) if (o.lane === c.lane && o.t > 0.5 && Math.abs(middle(o.col) - c.x - c.dir * 10) < 14) pop(o, false);      // nothing stops these
    }
    function cones(dt) {
      for (const c of [...it.cones]) {
        c.t += dt; if (!tiles[c.lane][c.col]) { pop(c, false); continue; }
        if (!me.sore && c.t > 0.4 && c.lane === me.lane && Math.abs(middle(c.col) - me.x) < 13 && me.action !== 'special' && !(me.action === 'hop' && me.t < 0.1)) harm(SPIKE, Math.sign(me.x - middle(c.col)) || -me.face, { cone: true });
      }
    }

    function traffic(dt) {
      lit += dt;
      if (it.rush > 0) { it.rush -= dt; it.light = 'green'; lit = 0; } else if (lit > LIGHT[it.light]) { lit = 0; it.light = { green: 'yellow', yellow: 'red', red: 'green' }[it.light]; tell('light', { light: it.light }); if (it.light === 'green') wait = 0.2; }
      curveBall(); const held = it.cars.some(c => c.kind === 'police' && !c.turned) || it.coming.some(c => c.kind === 'police');
      if (!held) wait -= it.cars.some(c => c.kind === 'crane' && !c.turned) ? dt * 0.6 : dt;      // nobody passes a police car, and a crane is enough by itself
      if (wait <= 0 && it.light === 'green') {
        const full = n => it.cars.some(c => c.lane === n && !c.turned && Math.abs(c.v) < 12 && (way(n) > 0 ? c.x : W - c.x) < 50) || it.cars.some(c => c.kind === 'crane' && c.lane === n && (way(n) > 0 ? c.x : W - c.x) < 60);
        const lanes = open().filter(n => clock - last[n] > (it.rush > 0 ? 0.8 : 1.3) && !full(n)), lane = lanes[Math.floor(random() * lanes.length)];
        wait = it.rush > 0 ? 0.42 : (0.8 + left() * 0.6) * [1.15, 0.95, 0.8][round - 1];
        if (lane === undefined) wait = 0.15; else {
          const k = random(); last[lane] = clock;
          it.coming.push({ lane, kind: k < 0.24 ? 'bike' : k > (left() > 0.8 && round === 1 ? 2 : [0.84, 0.78, 0.74][round - 1]) ? 'truck' : 'car', t: WARN, paint: Math.floor(random() * 5) });
        }
      }
      for (const c of it.coming) if ((c.t -= dt) <= 0) { const dir = way(c.lane), { long, speed: v } = KINDS[c.kind]; it.cars.push({ ...c, dir, x: dir > 0 ? -long / 2 : W + long / 2, v: dir * v, slow: 0, hop: 0, t: 0, ...extra(c.kind) }); }
      it.coming = it.coming.filter(c => c.t > 0);
      for (const c of it.cars) {
        const { long, speed: top } = KINDS[c.kind]; c.t += dt; c.slow = Math.max(0, c.slow - dt);
        if (c.turned) c.spin += dt; else if (odd(c)) { c.v = c.dir * (c.slow > 0 ? 5 : top); oddities(c, dt); } else {
          const gap = Math.min(...it.cones.filter(o => o.lane === c.lane && (middle(o.col) - c.x) * c.dir > 0).map(o => (middle(o.col) - c.x) * c.dir - long / 2 - 9));
          const front = it.cars.find(o => o !== c && !o.turned && o.lane === c.lane && (o.x - c.x) * c.dir > 0 && (o.x - c.x) * c.dir < (KINDS[o.kind].long + long) / 2 + 10);
          c.v = c.dir * (c.slow > 0 ? 6 : front ? Math.min(top, Math.abs(front.v)) : Math.min(top * (round > 1 ? 1.12 : 1), Math.max(0, gap * 3)));
        }
        c.x += c.v * dt; c.bare = c.x > LEFT && c.x < W - LEFT && !tiles[c.lane][colAt(c.x)];
        c.hop = c.bare ? Math.abs(Math.sin(c.t * 13)) * 3 : 0;      // no road, so it's a bumpy ride
      }
      for (const c of it.cars) if (c.turned) for (const o of it.cars) if (!o.turned && o.lane === c.lane && Math.abs(o.x - c.x) < (KINDS[o.kind].long + KINDS[c.kind].long) / 2) { if (o.kind === 'crane') whack(o); else turn(o, c.times > 0, Math.min(5, c.times + 1)); }
      for (const c of it.cars) if (c.kind === 'police' && !c.turned && (c.x < -50 || c.x > W + 50)) { it.rush = Math.max(it.rush, 2.4); wait = 0; tell('release'); }
      it.cars = it.cars.filter(c => c.x > -80 && c.x < W + 80 && !(c.kind === 'police' && !c.turned && (c.x < -50 || c.x > W + 50)));
      cones(dt);
      if (me.sore > 0 || me.action === 'special' || me.action === 'hop' && me.t < 0.1) return;
      const c = it.cars.find(o => !o.turned && o.lane === me.lane && Math.abs(o.v) > 4 && Math.abs(o.x - me.x) < KINDS[o.kind].long / 2 + 8);      // one that's waiting for a cone doesn't hurt
      if (!c) return;
      const { hurts } = KINDS[c.kind]; if (c.kind !== 'crane') turn(c, false, 0);      // a crane just keeps coming
      harm(hurts, c.kind === 'crane' ? Math.sign(me.x - c.x) || c.dir : 0, { car: c });
    }

    function fly(dt) {                                       // the rocket fist, there and back
      const { fist } = it; if (!fist) return;
      if (!fist.home) {
        fist.x += fist.dir * 250 * dt; const col = colAt(fist.x);
        if (col !== fist.did) { fist.did = col; crack(fist.lane, col, 2); }
        for (const c of it.cars) if (!c.turned && c.lane === fist.lane && Math.abs(c.x - fist.x) < KINDS[c.kind].long / 2 + 6) whack(c, 2, 2);
        if (fist.x < -14 || fist.x > W + 14) fist.home = true;
      } else {
        const d = me.x + me.face * 30 - fist.x; fist.lane = me.lane;
        if (Math.abs(d) < 12) { it.fist = null; tell('caught'); } else fist.x += Math.sign(d) * 330 * dt;
      }
    }

    it.update = (dt, pad) => {
      if (it.over) return;
      clock += dt; it.time = Math.max(0, it.time - dt); me.t += dt; me.sore = Math.max(0, me.sore - dt);
      buttons(pad);
      const m = move();
      if (m) { if (!me.landed && me.t >= m.hit) land(); if (me.t >= m.over) { act('stand'); if (me.next) { me.chain = 0; begin(me.next); } } } else if (me.action === 'hurt') { if (me.shove) me.x = Math.max(LEFT + 6, Math.min(W - LEFT - 6, me.x + me.shove * 85 * dt)); if (me.t > 0.4) act('stand'); } else walk(dt, pad);
      for (const l of it.later) if ((l.t -= dt) <= 0) { crack(l.lane, l.col, l.much); for (const c of it.cars) if (!c.turned && c.lane === l.lane && l.much > 1 && Math.abs(c.x - middle(l.col)) < T) whack(c, 2, 2); }
      it.later = it.later.filter(l => l.t > 0);
      fly(dt); traffic(dt);
      it.left = left();
      if (!it.left) it.over = 'won'; else if (me.health <= 0 || !it.time) it.over = 'lost';      // a road has all the time in the world
      if (it.over) {
        it.why = it.left && me.health > 0 ? 'time' : 'ko'; it.perfect = it.over === 'won' && !it.touched;
        if (it.over === 'won') it.points += Math.ceil(it.time) * 50 + me.health * 50 + (it.perfect ? 5000 : 0);
        act(it.over === 'won' ? 'stand' : 'ko'); me.from = me.lane; tell('over');
      }
    };
    it.left = 1; it.open = open; it.aim = aim;
    return it;
  };
  Object.assign(PavementPuncher, { ballX, COLS, LANES, T, LEFT, TOP, KINDS, colAt, middle, way });
})();
