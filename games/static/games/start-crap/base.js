'use strict';
// Start Crap: building a base. No drawing in here.
// The air museum is the headquarters, and all the vintage there is. Nothing gets collected first: whatever's being built, or trained, asks for
// vintage, and the nearest forklift with nothing else to do brings it over from the museum, LOAD at a time.
// A quarterback takes a rebel too. The stadium calls the nearest one with nothing else to do, or one in a tent, who walks over, goes in, and comes out as a quarterback.
//   war.base.open          whether anyone's been to the museum yet. Nothing can be built before that
//   war.base.vintage       how much is left in it. spare(): how much of that nobody's asked for
//   war.base.buildings     { kind, x, y (its nearest corner), thing (what's on the map), got (how much vintage has come), done, jobs: [{ kind, got, t, who (the rebel on the way), signed (they're in there) }], folks (the rebels who live there), inside (how many that is) }
//   war.base.rebels()      how many could still be called
//   war.base.fits(kind, x, y)     -> { x, y, squares: [{ corners, ok }], ok }, on the grid, as close to there as it gets
//   war.base.build(kind, x, y)    -> why not, or null once it's marked out
//   war.base.train(building, kind)   -> why not, or null. It waits its turn
//   war.base.cancel(building)     before it's done. What it's had so far goes back
//   war.base.enter(who, building) rebels go into a tent, and stay. Anyone else comes along
//   news: 'open', 'found' (rebels), 'load', 'unload', 'built', 'trained', 'moved in', 'called' (out of a tent), or 'signed' (into the stadium), with unit, and x, y
StartCrap.GRID = 24;                                 // a square of the grid: this far down one side, in pixels across
StartCrap.BUILDS = {
  // size: in squares, both ways. cost: in vintage. steps: how many pictures of it on its way up. holds: rebels. makes: who it trains. high: how tall, to point at
  museum: { name: 'AIR MUSEUM', size: 3, makes: ['forklift'], high: 34 },
  tent: { name: 'TENT', size: 2, cost: 20, steps: 2, holds: 6, high: 24 },
  stadium: { name: 'STADIUM', size: 3, cost: 50, steps: 3, makes: ['quarterback'], high: 18 },
};
StartCrap.TRAINS = { forklift: { cost: 10, lasts: 10 }, quarterback: { cost: 5, lasts: 8, rebel: true } };
StartCrap.base = (war, { museum: [mx, my], vintage }, { walk, band, add, leave }) => {
  const { map, kinds, GRID, BUILDS, TRAINS } = StartCrap, LOAD = 5, WORK = 0.9, MEET = 46, QUEUE = 5;      // WORK: seconds to load, or unload. MEET: how close is close enough to be found
  map.tidy();
  const site = it => ({ got: 0, done: false, jobs: [], folks: [], get inside() { return this.folks.length; }, ...it });
  const home = site({ kind: 'museum', x: mx, y: my, thing: map.things.find(t => t.id === 'museum'), done: true }), buildings = [home];
  let store = vintage, open = false, asked = 0, news = [];
  const up = war.up, mine = u => up(u) && kinds[u.kind].side === 'human' && !u.hides, people = () => war.units.filter(mine);
  const near = (u, b, more = 15) => map.inside(map.foot(b.thing, more), u.x, u.y);
  // Where to stand beside it, coming from (x, y)
  function side(b, x, y) {
    const c = [b.x, b.y - BUILDS[b.kind].size * GRID / 2], edge = map.foot(b.thing, 8); let best = [x, y];
    for (let k = 0; k <= 1; k += 0.02) { const p = [x + (c[0] - x) * k, y + (c[1] - y) * k]; if (map.inside(edge, ...p)) break; best = p; }
    return map.nearest(...best);
  }
  // Whatever still needs vintage, in the order it was asked for: { to, job (null: the building itself), left (not on its way yet) }
  function needs() {
    const all = [];
    for (const to of buildings) { if (!to.done) all.push({ to, job: null, n: to.n, left: BUILDS[to.kind].cost - to.got }); for (const job of to.jobs) if (to !== home) all.push({ to, job, n: job.n, left: TRAINS[job.kind].cost - job.got }); }
    for (const it of all) for (const u of war.units) if (up(u) && u.haul && u.haul.to === it.to && u.haul.job === it.job) it.left -= LOAD;
    return all.sort((a, b) => a.n - b.n);
  }
  // Forklifts on their way to the museum for a load haven't taken it out yet
  const loads = () => war.units.reduce((n, u) => n + (up(u) && u.load || 0), 0);
  const owed = () => buildings.reduce((n, b) => n + (b.done ? 0 : BUILDS[b.kind].cost - b.got) + (b === home ? 0 : b.jobs.reduce((n, job) => n + TRAINS[job.kind].cost - job.got, 0)), 0);
  const spare = () => store + loads() - owed();
  // Rebels: who's on the way to which job, and how many are left for more
  const coming = job => !!job.who && up(job.who) && !!job.who.call && job.who.call.job === job, lacks = job => !!TRAINS[job.kind].rebel && !job.signed && !coming(job);
  const rebels = () => people().filter(u => u.kind === 'rebel' && !u.call).length + buildings.reduce((n, b) => n + b.folks.length - b.jobs.filter(lacks).length, 0);

  function fits(kind, x, y) {
    const { size } = BUILDS[kind], long = size * GRID, cy = y + long / 2, U = Math.round((cy + x / 2) / GRID) * GRID, V = Math.round((cy - x / 2) / GRID) * GRID, at = (u, v) => [u - v, (u + v) / 2], squares = [];      // the arrow's in the middle of it
    const [nx, ny] = at(U, V), around = map.foot({ id: kind, x: nx, y: ny }, 9); let ok = true;
    for (const [i, [a, b]] of around.entries()) { const [c, d] = around[(i + 1) % 4]; for (let k = 0; k < 1; k += 0.05) if (map.wall(a + (c - a) * k, b + (d - b) * k) === 2) ok = false; }      // room to get past, between it and the next one
    for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
      const u = U - i * GRID, v = V - j * GRID; let free = true;
      for (let p = 3; p < GRID; p += 6) for (let q = 3; q < GRID; q += 6) if (map.wall(...at(u - p, v - q))) free = false;
      squares.push({ corners: [at(u, v), at(u - GRID, v), at(u - GRID, v - GRID), at(u, v - GRID)], ok: free });
    }
    if (!ok) for (const s of squares) s.ok = false;
    return { x: nx, y: ny, squares, ok: squares.every(s => s.ok) };
  }
  const change = (b, id) => { if (b.thing.id === id) return; map.take(b.thing); b.thing = { id, x: b.x, y: b.y }; map.put(b.thing); };
  function build(kind, x, y) {
    const { cost } = BUILDS[kind], spot = fits(kind, x, y); if (!open) return 'NOBODY\'S BEEN TO THE MUSEUM.'; if (spare() < cost) return 'NOT ENOUGH VINTAGE LEFT.'; if (!spot.ok) return 'SOMETHING\'S IN THE WAY.';
    const b = site({ kind, x: spot.x, y: spot.y, thing: { id: kind + '-0', x: spot.x, y: spot.y }, n: ++asked }); map.put(b.thing); buildings.push(b);
    for (const u of people()) if (near(u, b, 4) && !u.path.length) walk(u, ...side(b, u.x + (u.x - b.x) * 9, u.y + (u.y - b.y + BUILDS[kind].size * GRID / 2) * 9));      // mind your feet
    return null;
  }
  function cancel(b) { if (b.done) return; store += b.got; map.take(b.thing); buildings.splice(buildings.indexOf(b), 1); }
  function train(b, kind) {
    const { cost, rebel } = TRAINS[kind]; if (!b.done || b === home && !open) return 'IT ISN\'T READY.'; if (b.jobs.length >= QUEUE) return 'THE LINE\'S TOO LONG.'; if (rebel && rebels() < 1) return 'NO REBELS LEFT. FIND SOME MORE.'; if (spare() < cost) return 'NOT ENOUGH VINTAGE LEFT.';
    const job = { kind, got: 0, t: 0, n: ++asked, who: null, signed: false }; if (b === home) { store -= cost; job.got = cost; }      // it's right there
    b.jobs.push(job); return null;
  }
  const space = b => BUILDS[b.kind].holds - b.inside - war.units.filter(u => up(u) && u.into === b).length;
  function enter(who, b) {
    const all = who.filter(up), rebels = all.filter(u => u.kind === 'rebel'); war.go(all, ...side(b, all[0].x, all[0].y));
    for (const u of rebels) if (b.done && BUILDS[b.kind].holds && space(b) > 0) { u.into = b; walk(u, ...side(b, u.x, u.y)); }
    return rebels.some(u => u.into === b);
  }

  // ---- rebels on their way to be quarterbacks. call: { to, job, again (when to look for the way again) }
  // Anyone who's been told to go somewhere gets there first, unless it's into a tent
  const handy = u => mine(u) && u.kind === 'rebel' && !u.call && !u.target && (!u.path.length || u.into) && !(u.stun > 0) && u.act !== 'attack';
  function callUp() {
    const wants = buildings.flatMap(to => to.jobs.filter(lacks).map(job => ({ to, job }))).sort((a, b) => a.job.n - b.job.n);
    for (const { to, job } of wants) {
      const dist = (x, y) => Math.hypot(x - to.x, y - to.y + BUILDS[to.kind].size * GRID / 2), all = [...people().filter(handy).map(u => ({ u, far: dist(u.x, u.y) })), ...buildings.filter(b => b.folks.length).map(b => ({ b, u: b.folks[0], far: dist(b.x, b.y) }))].sort((a, b) => a.far - b.far)[0]; if (!all) return;
      const { u, b } = all; if (b) { b.folks.shift(); [u.x, u.y] = side(b, b.x + (to.x - b.x) * 0.2, b.y + 30); u.hp = u.rested; u.act = 'stand'; u.path = []; u.target = null; war.units.push(u); news.push({ what: 'called', unit: u }); }
      u.team = null; u.into = null; u.path = []; u.call = { to, job, again: 0 }; job.who = u;
    }
  }
  function report(u, dt) {                         // -> whether they're in
    const { to, job } = u.call; if (u.target) { u.call = null; return; }
    if (!near(u, to)) { u.call.again -= dt; if (!u.path.length && u.call.again <= 0) { walk(u, ...side(to, u.x, u.y)); u.call.again = 0.4; } return; }
    u.call = null; job.who = null; job.signed = true; news.push({ what: 'signed', unit: { ...u }, x: to.x, y: to.y }); leave(u);
  }

  // ---- forklifts at work. haul: { to, job, give (it's got it, and is on its way there), t (how long it's been loading), again (when to look for the way again) }
  const idle = u => mine(u) && u.kind === 'forklift' && !u.haul && !u.cargo && !u.lift && !u.target && !u.path.length && !(u.stun > 0) && u.act !== 'attack';
  function assign() {
    const dist = (u, b) => Math.hypot(u.x - b.x, u.y - b.y + BUILDS[b.kind].size * GRID / 2);
    for (const need of needs()) while (need.left > 0) {
      const all = people().filter(idle), full = all.filter(u => u.load).sort((a, b) => dist(a, need.to) - dist(b, need.to))[0], u = full || (store > 0 ? all.sort((a, b) => dist(a, home) - dist(b, home))[0] : null); if (!u) return;
      u.team = null; u.haul = { to: need.to, job: need.job, give: !!u.load, t: 0, again: 0 }; need.left -= LOAD;
    }
    for (const u of people()) if (idle(u) && u.load) u.haul = { to: home, job: null, give: true, t: 0, again: 0 };      // nobody needs it after all
  }
  function haul(u, dt) {
    const h = u.haul, gone = !buildings.includes(h.to) || (h.to !== home && (h.job ? !h.to.jobs.includes(h.job) : h.to.done)), b = h.give ? h.to : home;
    if (u.target || gone) { u.haul = null; if (gone) u.path = []; return; }
    if (!near(u, b)) { h.t = 0; h.again -= dt; if (!u.path.length && h.again <= 0) { walk(u, ...side(b, u.x, u.y)); h.again = 0.4; } return; }
    u.path = []; h.t += dt; if (h.t < WORK) return;
    h.t = 0; h.again = 0;
    if (!h.give) { const some = Math.min(LOAD, store); if (!some) { u.haul = null; return; } store -= some; u.load = some; h.give = true; news.push({ what: 'load', unit: u }); return; }
    if (b === home) store += u.load; else (h.job || b).got += u.load;
    u.load = 0; u.haul = null; news.push({ what: 'unload', unit: u, x: b.x, y: b.y });
  }
  function update(dt, to) {
    news = to;
    if (!open && people().some(u => near(u, home, 44))) { open = true; news.push({ what: 'open', unit: people()[0], x: home.x, y: home.y }); }
    for (const u of war.units) if (u.hides && up(u)) {
      const by = people().find(o => Math.hypot(o.x - u.x, o.y - u.y) < MEET && map.clear(o.x, o.y, u.x, u.y)); if (!by) continue;
      const all = war.units.filter(o => o.hides === u.hides); for (const o of all) o.hides = 0; band(all); news.push({ what: 'found', unit: u, by }); break;
    }
    assign(); callUp(); for (const u of people()) if (u.haul) haul(u, dt); else if (u.call) report(u, dt);
    for (const b of buildings) {
      const { cost, steps } = BUILDS[b.kind];
      if (!b.done) { if (b.got >= cost) { b.done = true; change(b, b.kind); news.push({ what: 'built', unit: people()[0], x: b.x, y: b.y }); } else change(b, b.kind + '-' + Math.floor(b.got / cost * steps)); }
      const job = b.jobs.find(job => job.got >= TRAINS[job.kind].cost && (job.signed || !TRAINS[job.kind].rebel)); if (!job) continue;
      job.t += dt; if (job.t < TRAINS[job.kind].lasts) continue;
      b.jobs.splice(b.jobs.indexOf(job), 1); const u = add(job.kind, ...map.nearest(b.x + (b.jobs.length % 3 - 1) * 14, b.y + 14)); news.push({ what: 'trained', unit: u });
    }
    for (const u of [...war.units]) if (u.into && up(u)) {
      const b = u.into; if (u.target || !buildings.includes(b)) { u.into = null; continue; }
      if (near(u, b)) { u.into = null; if (b.inside < BUILDS[b.kind].holds) { u.rested = u.hp; b.folks.push(u); news.push({ what: 'moved in', unit: { ...u }, x: b.x, y: b.y }); leave(u); } } else if (!u.path.length) walk(u, ...side(b, u.x, u.y));
    }
  }
  const giveBack = u => { store += u.load; u.load = 0; };      // it needs its forks for something else
  return { buildings, home, giveBack, fits, build, train, cancel, enter, update, spare, rebels, coming, near, get open() { return open; }, get vintage() { return store; } };
};
