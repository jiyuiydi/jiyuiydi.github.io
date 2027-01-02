'use strict';
// Start Crap: robots that come after you, a wave at a time. No drawing in here.
// A wave is { after (seconds of warning), from: [x, y], units: [[kind, how far from there]], way (which way they're facing) }. Or instead of all but after, fronts: [{ from, units, way }], to come from more than one side at once. The next one's clock starts once this one's been beaten.
//   war.raid.n             which wave it's on. done: they've all been beaten
//   war.raid.fronts()      the ones in this wave
//   war.raid.left          seconds until it gets here, or 0 once it has
//   war.raid.foes          everyone in it, once it's here. news: 'raid' when it comes, and 'beaten', with n
// While there's a raid on, whoever throws, or has a hose, goes for any robot they can see, without waiting to be hit. Everyone else waits, like always.
StartCrap.raid = (war, waves, { walk, engage, free, sees, add }) => {
  const { map, kinds } = StartCrap, up = war.up, far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const raid = { waves, n: 0, left: waves[0].after, foes: [], done: false, fronts: () => waves[raid.n].fronts || [waves[raid.n]] }, mine = u => up(u) && kinds[u.kind].side === 'human' && !u.hides;
  const closest = (u, all) => all.reduce((best, o) => (!best || far(o, u) < far(best, u) ? o : best), null);
  // After whoever's closest. They look again every second, so they don't run past one person to get to another
  function hunt(u, prey, dt) {
    u.hunt = (u.hunt || 0) - dt; if (u.hunt > 0 || u.act === 'attack' || u.stun > 0) return; u.hunt = 1;
    const who = closest(u, prey.filter(o => sees(u, o))); if (who) { if (who !== u.target) engage(u, who); return; }
    const to = closest(u, prey); if (!to) { u.target = null; return; } u.target = null; walk(u, to.x, to.y);
  }
  raid.update = (dt, news) => {
    if (raid.done) return;
    if (!raid.foes.length) {
      raid.left = Math.max(0, raid.left - dt); if (raid.left) return;
      raid.foes = raid.fronts().flatMap(({ from, units, way = -0.8 }) => units.map(([kind, i, j]) => { const x = from[0] + i, y = from[1] + j, u = add(kind, ...(kinds[kind].flies ? [x, y] : map.nearest(x, y))); u.angle = way; return u; })); news.push({ what: 'raid', unit: raid.foes[0], n: raid.n });
    }
    const all = war.units.filter(mine); for (const u of raid.foes) if (up(u)) hunt(u, all, dt);
    for (const u of all) if ((kinds[u.kind].throws || kinds[u.kind].spray) && free(u) && !u.car) { const who = closest(u, raid.foes.filter(o => up(o) && sees(u, o))); if (who) engage(u, who); }
    if (raid.foes.some(up)) return;
    news.push({ what: 'beaten', unit: raid.foes[0], n: raid.n }); raid.foes = []; raid.n++; if (raid.n === waves.length) raid.done = true; else raid.left = waves[raid.n].after;
  };
  return raid;
};
