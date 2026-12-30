'use strict';
// A round against a street: the rules, and nothing to see or hear. The road is the other fighter. Its health is how much asphalt it has left.
//   const it = PavementPuncher.fight(giant, round, tell)      tell(what, details): something happened, see pavement-puncher.js
//   it.update(dt, pad), and then it.over is null, 'won', or 'lost'
// Each lane has COLS tiles, and each tile takes two hits. Traffic only comes down a lane that has enough road left, so closing one sends its traffic
// to the others, and the last one gets it all.
(() => {
  const COLS = 10, LANES = 4, T = 24, LEFT = 8, TOP = 112, W = 256, NEED = 4;        // NEED: how many whole or cracked tiles keep a lane open
  // Damage, speed, and length. heavy: a punch only slows it down
  const KINDS = { car: { hurts: 20, speed: 62, long: 28 }, bike: { hurts: 14, speed: 112, long: 15 }, truck: { hurts: 30, speed: 42, long: 44, heavy: true } };
  const LIGHT = { green: 9, yellow: 1.2, red: 3.4 }, WARN = 0.75, SORE = 1.2, RUSH = 6;
  const way = lane => (lane < LANES / 2 ? -1 : 1), colAt = x => Math.max(0, Math.min(COLS - 1, Math.floor((x - LEFT) / T))), middle = col => LEFT + col * T + T / 2;

  PavementPuncher.fight = (giant, round, tell = () => { }, random = Math.random) => {
    const { moves, speed } = giant, roots = giant === PavementPuncher.giants.twig;
    const tiles = Array.from({ length: LANES }, () => new Array(COLS).fill(2));
    const me = { x: 60, lane: 2, from: 2, face: 1, action: 'stand', t: 0, health: 100, focus: 0, sore: 0, chain: 0, landed: false, next: null, spoiled: false };
    const it = { tiles, me, cars: [], coming: [], later: [], fist: null, light: 'green', time: 99, rush: 0, over: null, points: 0, touched: false, tricks: 0 };
    let lit = 0, wait = 1.2, rushed = false; const last = new Array(LANES).fill(-9);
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
      if (lane < 0 || lane >= LANES || col < 0 || col >= COLS || !tiles[lane][col]) return false;
      const before = tiles[lane][col]; tiles[lane][col] = Math.max(0, before - much);
      const done = before - tiles[lane][col], gone = !tiles[lane][col];
      it.points += done * 50 + (gone ? 100 : 0); me.focus = Math.min(1, me.focus + done * 0.028);
      tell(gone ? 'broke' : 'cracked', { lane, col });
      if (gone && !has(lane)) { it.points += 500; tell('lane', { lane }); }
      if (!rushed && left() < 0.45) { rushed = true; it.rush = RUSH; it.light = 'green'; lit = 0; tell('rush'); }
      return true;
    }
    function turn(car, mine, times = 1) {                    // around it goes, back the way it came
      car.turned = true; car.v = -car.dir * 130; car.spin = 0; car.times = times;
      if (mine) { it.points += 200 * times; me.focus = Math.min(1, me.focus + 0.06); tell('turned', { car, times }); }
    }
    // Which tile gets hit: the one just ahead, or else the one underfoot, or else one farther on. If they're all gone, just ahead anyway
    const aim = () => { const at = d => colAt(me.x + me.face * d); return [28, 6, 28 + T].map(at).find(c => tiles[me.lane][c]) ?? at(28); };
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
      for (const c of cars) {
        if (KINDS[c.kind].heavy && !kick) { c.slow = 0.7; struck = true; tell('clang', { car: c }); } else { turn(c, true); struck = true; }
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

    function traffic(dt) {
      lit += dt;
      if (it.rush > 0) { it.rush -= dt; it.light = 'green'; lit = 0; } else if (lit > LIGHT[it.light]) { lit = 0; it.light = { green: 'yellow', yellow: 'red', red: 'green' }[it.light]; tell('light', { light: it.light }); if (it.light === 'green') wait = 0.2; }
      wait -= dt;
      if (wait <= 0 && it.light === 'green') {
        const lanes = open().filter(n => clock - last[n] > (it.rush > 0 ? 0.8 : 1.3)), lane = lanes[Math.floor(random() * lanes.length)];
        wait = it.rush > 0 ? 0.42 : (0.8 + left() * 0.6) * [1.15, 0.95, 0.8][round - 1];
        if (lane === undefined) wait = 0.15; else {
          const k = random(); last[lane] = clock;
          it.coming.push({ lane, kind: k < 0.24 ? 'bike' : k > (left() > 0.8 && round === 1 ? 2 : [0.84, 0.78, 0.74][round - 1]) ? 'truck' : 'car', t: WARN, paint: Math.floor(random() * 5) });
        }
      }
      for (const c of it.coming) if ((c.t -= dt) <= 0) { const dir = way(c.lane), { long, speed: v } = KINDS[c.kind]; it.cars.push({ ...c, dir, x: dir > 0 ? -long / 2 : W + long / 2, v: dir * v, slow: 0, hop: 0, t: 0 }); }
      it.coming = it.coming.filter(c => c.t > 0);
      for (const c of it.cars) {
        const { long, speed: top } = KINDS[c.kind]; c.t += dt; c.slow = Math.max(0, c.slow - dt);
        if (c.turned) c.spin += dt; else {
          const front = it.cars.find(o => o !== c && !o.turned && o.lane === c.lane && (o.x - c.x) * c.dir > 0 && (o.x - c.x) * c.dir < (KINDS[o.kind].long + long) / 2 + 10);
          c.v = c.dir * (c.slow > 0 ? 6 : front ? Math.min(top, Math.abs(front.v)) : top * (round > 1 ? 1.12 : 1));
        }
        c.x += c.v * dt; c.bare = c.x > LEFT && c.x < W - LEFT && !tiles[c.lane][colAt(c.x)];
        c.hop = c.bare ? Math.abs(Math.sin(c.t * 13)) * 3 : 0;      // no road, so it's a bumpy ride
      }
      for (const c of it.cars) if (c.turned) for (const o of it.cars) if (!o.turned && o.lane === c.lane && Math.abs(o.x - c.x) < (KINDS[o.kind].long + KINDS[c.kind].long) / 2) turn(o, c.times > 0, Math.min(5, c.times + 1));
      it.cars = it.cars.filter(c => c.x > -60 && c.x < W + 60);
      if (me.sore > 0 || me.action === 'special' || me.action === 'hop' && me.t < 0.1) return;
      const c = it.cars.find(o => !o.turned && o.lane === me.lane && Math.abs(o.x - me.x) < KINDS[o.kind].long / 2 + 8);
      if (!c) return;
      it.touched = true; me.health = Math.max(0, me.health - KINDS[c.kind].hurts); me.sore = SORE; me.next = null; me.chain = 0; me.from = me.lane; turn(c, false, 0); act('hurt');
      tell('ouch', { car: c, much: KINDS[c.kind].hurts });
    }

    function fly(dt) {                                       // the rocket fist, there and back
      const { fist } = it; if (!fist) return;
      if (!fist.home) {
        fist.x += fist.dir * 250 * dt; const col = colAt(fist.x);
        if (col !== fist.did) { fist.did = col; crack(fist.lane, col, 2); }
        for (const c of it.cars) if (!c.turned && c.lane === fist.lane && Math.abs(c.x - fist.x) < KINDS[c.kind].long / 2 + 6) turn(c, true, 2);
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
      if (m) { if (!me.landed && me.t >= m.hit) land(); if (me.t >= m.over) { act('stand'); if (me.next) { me.chain = 0; begin(me.next); } } } else if (me.action === 'hurt') { if (me.t > 0.4) act('stand'); } else walk(dt, pad);
      for (const l of it.later) if ((l.t -= dt) <= 0) { crack(l.lane, l.col, l.much); for (const c of it.cars) if (!c.turned && c.lane === l.lane && l.much > 1 && Math.abs(c.x - middle(l.col)) < T) turn(c, true, 2); }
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
  Object.assign(PavementPuncher, { COLS, LANES, T, LEFT, TOP, KINDS, colAt, middle, way });
})();
