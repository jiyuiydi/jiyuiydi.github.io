'use strict';
// One night in the cemetery, as rules only: no pictures, sounds, or keys. pie-guy.js draws it.
//   PieGuy.CREW                    all of the ghouls there are, by what kind they are
//   PieGuy.rise(left)              after a night, with those that are left -> { crew, risen }: the ghouls of the next one. up to REVIVE of the lost ones come back, last in crew
//   PieGuy.night(n, tell, crew, risen, random)  -> { update(dt, dir), ... }     n: which night, from 1. dir: where the ghouls are told to go, 0 to 3 (see Dir), or -1
//                                     tell(what, x, y): something happened there: 'step', 'candle', 'lit', 'comes', 'hop' (he landed on a square), 'rattle', 'slice', 'whole' (the slice is a slice again), 'poof', 'fire', 'burnt', 'down' (he put the pumpkin there), 'up' (he has it again), 'safe', 'won', 'lost'
// Everything stands on a grid. Every other square, both ways, has a gravestone, and a few more things block the ways between them. All of the ghouls take
// the same step at the same time, if they can. Whatever stops one of them doesn't stop the others, which is the only way to spread them out.
// PIE-GUY goes through these, in pie.mode:
//   'away'    outside, until pie.wait is over. then he comes in by either gate, and nobody knows which. he only comes once both lanterns are lit
//   'pie'     on his way to a lantern. pie.slice is what he's doing with the slice, see SLICE. a ghoul that touches him eats him, but not from the front, unless the slice is busy
//   'fire'    he got to one, and is a burning pumpkin for a while. now touching him is the end of a ghoul, from any side
//   'heavy'   the fire is out, and he carries the pumpkin to either gate. anyone can catch him
//   'down'    someone's in reach, so he put the pumpkin on a square next to him (it.loose), and is a pie with a slice again. he stays there, and picks it up when nobody's in reach, or when he missed. if he got nobody he goes on for 3 squares first, so nobody can keep him there by dodging
// He looks at where the ghouls are and how soon they could be somewhere else, and goes where that's safest. The longer it takes, the less careful he is.
PieGuy.W = 19; PieGuy.H = 15; PieGuy.GATE = 9; PieGuy.TUNNEL = 6;       // W and H: odd, so that there's a way around the edge. GATE is odd and TUNNEL is even. GATE: in which column the gates are, one at the top and one at the bottom. TUNNEL: the row that goes out on one side and in on the other
PieGuy.FIRE = 2; PieGuy.GATES = [[PieGuy.GATE, 0], [PieGuy.GATE, PieGuy.H - 1]];
PieGuy.CREW = ['ghost', 'zombie', 'mummy', 'ghost', 'zombie', 'mummy', 'ghost', 'zombie']; PieGuy.REVIVE = 2;
PieGuy.rise = left => {
  const lost = [...PieGuy.CREW]; for (const kind of left) lost.splice(lost.indexOf(kind), 1);
  const back = lost.slice(0, PieGuy.REVIVE); return { crew: [...left, ...back], risen: back.length };
};
PieGuy.night = (n, tell = () => { }, crew = PieGuy.CREW, risen = 0, random = Math.random) => {
  const { W, H, GATE, GATES, TUNNEL, FIRE } = PieGuy, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], THINGS = Math.round(W * H / 15);
  const STEP = 0.19, faster = Math.min(0.05, (n - 1) * 0.01), RATTLE = Math.max(0.3, 0.54 - n * 0.04), PACE = (0.3 - faster) / 0.81;       // seconds for one square: the ghouls', and his, whatever he is just then. he's never faster than they are
  const SLICE = { out: 0.12, reform: 0.5, back: 0.26, rest: Math.max(0.25, 0.6 - n * 0.05) }, REACH = 2, TOUCH = 0.62, HOME = 0.8, PUT = 0.3, SHY = 8;      // seconds. PUT: how long it takes to put the pumpkin down, or to pick it up. reform: it fell apart on a ghoul, and has to be a slice again before it can come back. he can't move, and anyone can get him. HOME: how long before the fire goes out he heads for a gate. rest: it's back in, but wobbling. TOUCH: how close, in squares, is touching
  const at = (x, y) => y * W + x, pick = list => list[Math.floor(random() * list.length)];

  // ---- the cemetery ----
  const wall = Array(W * H).fill(null);              // null, or what's there: 'stone', 'cross', 'tree', 'coffin'
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H, open = (x, y) => inside(x, y) && !wall[at(x, y)] && !lanterns.some(l => l.x === x && l.y === y && !l.gone) && !(it.loose && it.loose.x === x && it.loose.y === y);
  const lanterns = [], candles = [], ghouls = [], it = { loose: null };
  function next(x, y, d) { let u = x + DX[d]; const v = y + DY[d]; if (y === TUNNEL) u = (u + W) % W; return open(u, v) ? [u, v] : null; }      // the square that way, or null
  function spread(from) {                            // how many steps from the nearest of those to every square
    const far = Array(W * H).fill(Infinity), todo = from.map(([x, y]) => { far[at(x, y)] = 0; return [x, y]; });
    for (let i = 0; i < todo.length; i++) { const [x, y] = todo[i]; for (let d = 0; d < 4; d++) { const to = next(x, y, d); if (to && far[at(...to)] === Infinity) { far[at(...to)] = far[at(x, y)] + 1; todo.push(to); } } }
    return far;
  }
  const floor = () => { const list = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open(x, y)) list.push([x, y]); return list; };
  for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 2) wall[at(x, y)] = random() < 0.25 ? 'cross' : 'stone';
  const odd = (from, to) => Array.from({ length: (to - from) / 2 + 1 }, (_, i) => from + i * 2);
  for (const columns of [odd(1, GATE - 2), odd(GATE + 2, W - 2)]) { const x = pick(columns), y = pick(odd(3, H - 4)); wall[at(x, y)] = null; lanterns.push({ x, y, lit: false, gone: false }); }      // one on each side
  const ends = (x, y) => [0, 1, 2, 3].filter(d => next(x, y, d)).length;
  for (let tries = 0, left = THINGS; left && tries < 400; tries++) {
    const x = Math.floor(random() * W), y = Math.floor(random() * H);
    if (x % 2 === y % 2 || !open(x, y) || (y === 0 || y === H - 1) && Math.abs(x - GATE) < 2 || y === TUNNEL && (x < 2 || x > W - 3) || lanterns.some(l => Math.abs(l.x - x) + Math.abs(l.y - y) === 1)) continue;
    wall[at(x, y)] = pick(['tree', 'coffin', 'tree']);
    const all = floor(), far = spread([[GATE, 0]]);
    if (all.every(([a, b]) => far[at(a, b)] < Infinity && ends(a, b) > 1)) left--; else wall[at(x, y)] = null;      // everywhere can still be reached, and there are no dead ends
  }
  for (const side of [0, 1]) {                       // a candle on each side too, not too close to a lantern
    const near = spread(lanterns.flatMap(l => DX.map((dx, d) => [l.x + dx, l.y + DY[d]]))), spots = floor().filter(([x, y]) => (side ? x > GATE : x < GATE) && y > 1 && near[at(x, y)] >= 5);
    const [x, y] = pick(spots); candles.push({ x, y, held: null, used: false });
  }
  for (const [i, kind] of crew.entries()) {
    const [x, y] = pick(floor().filter(([x, y]) => y > 1 && !ghouls.some(g => Math.abs(g.x - x) + Math.abs(g.y - y) < 2) && !candles.some(c => c.x === x && c.y === y) && !lanterns.some(l => Math.abs(l.x - x) + Math.abs(l.y - y) === 1)));
    ghouls.push({ kind, risen: i >= crew.length - risen, x, y, fx: x, fy: y, dir: 1, candle: null });
  }

  // ---- the ghouls ----
  // Each is on a square, and on its way there from (fx, fy). walk: how far everyone is, 1 when they're there
  Object.assign(it, { n, wall, lanterns, candles, ghouls, walk: 1, time: 0, over: null, taken: 0, eaten: null, pie: { mode: 'away', wait: 0, x: GATE, y: -1, fx: GATE, fy: -1, k: 1, dir: 1, slice: null, age: 0 } }); const { pie } = it;
  const spot = g => [g.fx + (g.x - g.fx) * it.walk, g.fy + (g.y - g.fy) * it.walk], pieSpot = () => [pie.fx + (pie.x - pie.fx) * pie.k, pie.fy + (pie.y - pie.fy) * pie.k];
  function march(d) {
    let left = ghouls.map(g => { g.fx = g.x; g.fy = g.y; g.dir = d; return { g, to: next(g.x, g.y, d) }; }), moved = 0;
    const go = ({ g, to }) => { g.fx = to[0] - DX[d]; g.fy = to[1] - DY[d]; [g.x, g.y] = to; moved++; };
    for (let going = true; going;) {                 // the first in line goes first, and the others follow
      going = false;
      for (const m of left) {
        const front = m.to && ghouls.find(g => g !== m.g && g.x === m.to[0] && g.y === m.to[1]);
        if (front && left.some(o => o.g === front)) continue;
        if (m.to && !front) go(m);
        left = left.filter(o => o !== m); going = true; break;
      }
    }
    left.forEach(go);                                // all the way around through the tunnel, each behind another
    if (moved) { it.walk = 0; tell('step'); }
  }
  function arrive() {
    for (const g of ghouls) {
      const c = !g.candle && candles.find(c => !c.used && !c.held && c.x === g.x && c.y === g.y);
      if (c) { c.held = g; g.candle = c; tell('candle', g.x, g.y); }
      const l = g.candle && lanterns.find(l => !l.lit && Math.abs(l.x - g.x) + Math.abs(l.y - g.y) === 1);
      if (l) { l.lit = true; g.candle.used = true; g.candle = null; tell('lit', l.x, l.y); }
    }
    if (pie.mode === 'away' && !pie.wait && lanterns.every(l => l.lit)) pie.wait = 2;
  }
  function lose(g) { ghouls.splice(ghouls.indexOf(g), 1); tell('poof', ...spot(g)); if (!ghouls.length) { it.over = 'lost'; tell('lost'); } }

  // ---- PIE-GUY ----
  const lit = () => lanterns.filter(l => l.lit && !l.gone), beside = l => [0, 1, 2, 3].map(d => [l.x + DX[d], l.y + DY[d]]).filter(([x, y]) => open(x, y));
  // Where to go: the first step of the best way to one of those squares, or -1 if staying is better. careful: how much he minds the ghouls
  // shy: he can't fight, so he goes around whoever stands in the way, and to where the fewest are waiting
  function plan(goals, pace, careful, shy = 0) {
    const near = spread(ghouls.map(g => [g.x, g.y])), cost = Array(W * H).fill(Infinity), steps = {}, first = {}, todo = [[pie.x, pie.y]];
    cost[at(pie.x, pie.y)] = 0; steps[at(pie.x, pie.y)] = 0; first[at(pie.x, pie.y)] = -1;
    while (todo.length) {
      todo.sort((a, b) => cost[at(...a)] - cost[at(...b)]); const [x, y] = todo.shift(), here = at(x, y);
      for (let d = 0; d < 4; d++) {
        const to = next(x, y, d); if (!to) continue;
        const there = at(...to), k = steps[here] + 1, spare = near[there] * STEP - k * pace, c = cost[here] + 1 + careful * (spare < 0.1 ? 9 : spare < 0.35 ? 4 : spare < 0.6 ? 1.5 : 0) / Math.sqrt(k) + (near[there] ? 0 : shy);
        if (c < cost[there] - 1e-6) { cost[there] = c; steps[there] = k; first[there] = here === at(pie.x, pie.y) ? d : first[here]; if (!todo.some(([a, b]) => a === to[0] && b === to[1])) todo.push(to); }
      }
    }
    const crowded = a => (shy ? 1.5 * Math.max(0, 7 - near[a]) : 0), best = goals.map(([x, y]) => at(x, y)).sort((a, b) => cost[a] + crowded(a) - cost[b] - crowded(b))[0];
    return best === undefined || cost[best] === Infinity ? { d: -1, cost: Infinity } : { d: first[best], cost: cost[best] };
  }
  function ahead(d, far = REACH) {                   // the first ghoul in that direction, before anything solid
    let x = pie.x, y = pie.y;
    for (let i = 1; i <= far; i++) { const to = next(x, y, d); if (!to) return null; [x, y] = to; const g = ghouls.find(g => g.x === x && g.y === y); if (g) return { g, far: i }; }
    return null;
  }
  const leave = d => { const to = next(pie.x, pie.y, d); if (!to) return; pie.fx = to[0] - DX[d]; pie.fy = to[1] - DY[d]; [pie.x, pie.y] = to; pie.k = 0; pie.dir = d; };
  const out = (careful, shy = 30) => { const way = plan(GATES, PACE, careful, shy); if (way.d >= 0) leave(way.d); };
  const inReach = () => [0, 1, 2, 3].map(d => ({ d, ...ahead(d) })).filter(s => s.g).sort((a, b) => a.far - b.far || (a.d === pie.dir ? -1 : b.d === pie.dir ? 1 : 0))[0];      // the closest one, and whoever's already in front of two at the same distance
  const attack = seen => { pie.dir = seen.d; pie.slice = { doing: 'rattle', t: 0, far: 0 }; tell('rattle', pie.x, pie.y); };
  function think() {                                 // he's on a square, and can do something else
    if (pie.mode === 'pie') {
      const l = lit().find(l => Math.abs(l.x - pie.x) + Math.abs(l.y - pie.y) === 1);
      if (l) { l.gone = true; pie.mode = 'fire'; pie.left = FIRE; pie.slice = null; pie.x = pie.fx = l.x; pie.y = pie.fy = l.y; pie.k = 1; pie.pause = 0.5; tell('fire', l.x, l.y); return; }
      const seen = !pie.slice && inReach(); if (seen) { attack(seen); return; }      // is there anyone to pick off?
      const careful = Math.max(0.15, 1 - pie.age / 30), way = plan(lit().flatMap(beside), PACE, careful);
      if (way.d >= 0) leave(way.d);
    } else if ((pie.mode === 'fire' || pie.mode === 'heavy') && GATES.some(([x, y]) => pie.x === x && pie.y === y)) {      // out he goes, burning or not
      it.taken++; tell('safe', pie.x, pie.y);
      if (it.taken === lanterns.length) { pie.mode = 'away'; it.over = 'lost'; tell('lost'); return; }
      Object.assign(pie, { mode: 'away', wait: 2.5 });
    } else if (pie.mode === 'fire') {
      const near = spread([[pie.x, pie.y]]), g = ghouls.slice().sort((a, b) => near[at(a.x, a.y)] - near[at(b.x, b.y)])[0], back = g && spread([[g.x, g.y]]);
      if (!g || pie.left < HOME || back[at(pie.x, pie.y)] * PACE > pie.left - 0.4) out(0.8);      // time to go, or there's nobody he could still get
      else { const d = [0, 1, 2, 3].filter(d => next(pie.x, pie.y, d)).sort((a, b) => back[at(...next(pie.x, pie.y, a))] - back[at(...next(pie.x, pie.y, b))])[0]; if (d !== undefined && back[at(pie.x, pie.y)] > 0) leave(d); }
    } else if (pie.mode === 'down') {
      const seen = inReach(), got = pie.slice && pie.slice.hit;
      if (!seen || pie.slice && !got) {
        pie.bold = got ? 0 : 3; tell('up', it.loose.x, it.loose.y); it.loose = null; Object.assign(pie, { mode: 'heavy', slice: null, pause: PUT }); } else if (!pie.slice) attack(seen);
    } else if (pie.mode === 'heavy') {
      const seen = !(pie.bold > 0) && inReach();
      if (seen) {                                    // behind him if he can, and never on top of anyone
        const spots = [2, 1, 3].map(k => next(pie.x, pie.y, (seen.d + k) % 4)).filter(to => to && !ghouls.some(g => g.x === to[0] && g.y === to[1]));
        if (spots.length) { const [x, y] = spots[0]; it.loose = { x, y }; Object.assign(pie, { mode: 'down', dir: seen.d, slice: null, pause: PUT }); tell('down', x, y); return; }
      }
      const k = Math.max(0, 1 - Math.max(0, pie.carried - 6) / 6); out(0.8 * k, SHY * k);      // after a while he's had enough of going back and forth
    }
  }
  function slicing(dt) {
    const s = pie.slice; if (!s) return;
    s.t += dt;
    if (s.doing === 'rattle' && s.t >= RATTLE) { s.doing = 'out'; s.t = 0; s.hit = null; tell('slice', pie.x, pie.y); }
    else if (s.doing === 'out') {
      s.far = Math.min(1, s.t / SLICE.out) * REACH;
      let x = pie.x, y = pie.y;
      for (let i = 1; i <= REACH; i++) { const to = next(x, y, pie.dir); if (!to) { s.far = Math.min(s.far, i - 0.6); break; } [x, y] = to; }       // it stops at a gravestone
      const [px, py] = [pie.x, pie.y], g = !s.hit && ghouls.find(g => { const [a, b] = spot(g), along = (a - px) * DX[pie.dir] + (b - py) * DY[pie.dir], off = Math.abs((a - px) * DY[pie.dir]) + Math.abs((b - py) * DX[pie.dir]); return along > 0 && along < s.far + 0.5 && off < 0.6; });
      if (g) { s.hit = g; s.doing = 'reform'; s.t = 0; s.from = s.far; lose(g); }
      else if (s.t >= SLICE.out) { s.doing = 'back'; s.t = 0; s.from = s.far; }
    } else if (s.doing === 'reform') { if (s.t >= SLICE.reform) { s.doing = 'back'; s.t = 0; tell('whole', pie.x + DX[pie.dir] * s.far, pie.y + DY[pie.dir] * s.far); }
    } else if (s.doing === 'back') { s.far = s.from * Math.max(0, 1 - s.t / SLICE.back); if (s.t >= SLICE.back) { s.doing = 'rest'; s.t = 0; s.far = 0; } }
    else if (s.doing === 'rest' && s.t >= SLICE.rest) pie.slice = null;
  }
  function touching() {
    if (pie.mode === 'away') return;                 // he just got out
    const [px, py] = pieSpot();
    for (const g of [...ghouls]) {
      const [x, y] = spot(g), dx = x - px, dy = y - py, far = Math.hypot(dx, dy); if (far > TOUCH) continue;
      if (pie.mode === 'fire') { tell('burnt'); lose(g); if (it.over) return; continue; }
      const front = (pie.mode === 'pie' || pie.mode === 'down') && (!pie.slice || pie.slice.doing === 'rattle') && dx * DX[pie.dir] + dy * DY[pie.dir] > far * 0.8;
      if (front) { pie.slice = { doing: 'reform', t: 0, far: far, from: far, hit: g }; tell('slice', px, py); lose(g); if (it.over) return; continue; }      // right into his mouth
      it.eaten = pie.mode; it.over = 'won'; g.full = true; tell('won', px, py); return;
    }
  }
  let asked = -1;                                    // a push during a step counts for the next one
  it.update = (dt, dir, fresh) => {
    if (it.over) return;
    it.time += dt; if (fresh) asked = dir;
    if (it.walk < 1) { it.walk = Math.min(1, it.walk + dt / STEP); if (it.walk === 1) arrive(); }
    if (it.walk === 1) { const d = dir >= 0 ? dir : asked; asked = -1; if (d >= 0) march(d); }
    if (pie.mode === 'away') { if (pie.wait > 0 && (pie.wait -= dt) <= 0) { const [x, y] = pick(GATES); Object.assign(pie, { mode: 'pie', x, y, fx: x, fy: y ? H : -1, k: 0, dir: y ? 3 : 1, slice: null, age: 0 }); tell('comes', x, y); } return; }
    pie.age += dt; pie.carried += dt;
    if (pie.mode === 'fire' && (pie.left -= dt) <= 0) { pie.mode = 'heavy'; pie.left = pie.carried = pie.bold = 0; tell('out', ...pieSpot()); }
    slicing(dt); if (it.over) return;
    if (pie.pause > 0) pie.pause -= dt;
    else if (pie.k < 1 && !(pie.slice && pie.slice.doing === 'reform') && (pie.k = Math.min(1, pie.k + dt / PACE)) === 1) { pie.bold--; tell('hop', pie.x, pie.y); }
    if (pie.k === 1 && !(pie.pause > 0) && !(pie.slice && pie.slice.doing !== 'rest')) think();
    touching();
  };
  return Object.assign(it, { spot, pieSpot, next, spread, open, STEP, REFORM: SLICE.reform });
};
