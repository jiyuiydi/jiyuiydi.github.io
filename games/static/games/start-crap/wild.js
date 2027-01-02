'use strict';
// Start Crap: the second human level. Out of the city and into the wild, to find the rebels and set up a base.
// The road comes up from the city, in the lower left, and runs on up and to the right. A dirt one turns off it, up to an old air museum.
// In the lower right corner, some of the rebels are by an old power station, with a crate of parts from it that a forklift can carry.
// Then the robots come after them, in four waves (see raid.js). The last two are very large, with hardly any time in between. The cars by the museum make good bunkers. It's over when all four waves are.
(() => {
  const { map } = StartCrap, W = 1280, H = 960, things = [], rnd = map.luck(23);
  const ROAD = 880, road = (x, y) => Math.abs(y + x / 2 - ROAD) / 1.118, MUSEUM = [288, 264];      // the road runs 2 across for 1 up, and the dirt one 2 across for 1 down
  const track = (x, y) => (y + x / 2 > ROAD || y < 262 ? 999 : Math.abs(y - x / 2 - 130 + Math.sin(x * 0.021) * 9) / 1.118);
  const CAMPS = [[1170, 96], [1156, 850]], LONE = [355, 702], POWER = [1190, 804], PARTS = [1078, 826], START = [92, 800];
  const put = (id, x, y) => things.push({ id, x: Math.round(x), y: Math.round(y) });
  put('museum', ...MUSEUM); put('old-cara-1', 150, 268); put('old-carb-2', 214, 318); put('old-carc-1', 404, 262); put('old-carb-1', 436, 296);      // as old as what's in the museum
  // Woods and meadows. It's the same luck every time, and it stays clear of the roads, the museum, and wherever somebody's hiding
  const wave = [0, 1, 2, 3, 4, 5].map(() => [rnd() * 0.012 + 0.004, rnd() * 0.02 - 0.01, rnd() * 6.3]), woods = (x, y) => wave.reduce((n, [a, b, c]) => n + Math.sin(x * a + y * b * 1.7 + c), 0) / 3;
  const ground = (x, y, [a, b]) => Math.hypot(x - a, (y - b) * 1.6);
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * (W + 20) - 10, y = rnd() * (H + 30), kind = rnd(), deep = woods(x, y), edge = Math.min(x, y, W - x, H + 14 - y), tree = kind < 0.5;
    if (road(x, y) < (tree ? 50 : 36) || track(x, y) < (tree ? 34 : 22) || ground(x, y, [MUSEUM[0], MUSEUM[1] - 36]) < (tree ? 255 : kind < 0.76 ? 225 : 150) || CAMPS.some(c => ground(x, y, c) < (tree ? 92 : 64)) || ground(x, y, START) < 90) continue;
    if (edge > 40 && rnd() > 0.2 + deep * 0.9) continue;
    if (things.some(t => Math.hypot(t.x - x, (t.y - y) * 1.5) < (tree ? /tree/.test(t.id) ? 38 : 16 : 16))) continue;
    put(tree ? 'tree' + (1 + Math.floor(rnd() * 3)) : kind < 0.76 ? 'bush' + (1 + Math.floor(rnd() * 3)) : 'fern' + (1 + Math.floor(rnd() * 2)), x, y);
  }
  // Cleared for the power station afterward, so everything else grows where it always did
  const near = (t, [a, b], more) => map.inside(map.foot({ id: 'power', x: a, y: b }, more), t.x, t.y);
  for (let i = things.length - 1; i >= 0; i--) { const t = things[i], tree = /tree/.test(t.id); if (near(t, POWER, tree ? 20 : 8) || ground(t.x, t.y, PARTS) < (tree ? 64 : 44)) things.splice(i, 1); }
  put('power', ...POWER); put('parts-1', ...PARTS);
  function paint(g) {
    const luck = map.luck(9), grit = new Float32Array(4096).map(() => luck()), T = 32; for (let j = 0; j < H / T; j++) for (let i = 0; i < W / T; i++) map.stamp(g, 'ground-1111-' + Math.floor(luck() * 4), i * T, j * T);
    const img = g.getImageData(0, 0, W, H), d = img.data, set = (o, [a, b, c], k) => { d[o] = a * k; d[o + 1] = b * k; d[o + 2] = c * k; }, mod = (n, m) => ((n % m) + m) % m;
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
      const n = grit[(x * 7 + y * 131 + (x * y >> 3)) & 4095], k = n < 0.1 ? 0.9 : n > 0.93 ? 1.08 : 1, r = road(x, y) + (grit[(x >> 2) * 13 + (y >> 2) * 57 & 4095] - 0.5) * 5, t = track(x, y) + (grit[(x >> 1) * 29 + (y >> 1) * 71 & 4095] - 0.5) * 7;
      if (r < 24) { const mid = Math.abs(y + x / 2 - ROAD) < 1, u = mod(x, 30); set(o, mid && u < 17 ? [224, 192, 80] : [86, 88, 96], k); }      // the same road as the other end of the bridge
      else if (r < 28) set(o, [168, 156, 124], k);
      else if (t < 15) { const rut = Math.abs(t - 7) < 2.4; set(o, rut ? [112, 86, 56] : [140, 112, 74], k); }
      else if (t < 18) set(o, [96, 80, 48], k);
      else { const light = 1.16 - Math.max(-0.5, Math.min(0.7, woods(x, y))) * 0.42; d[o] = Math.min(255, d[o] * light * 1.05); d[o + 1] = Math.min(255, d[o + 1] * light); d[o + 2] *= light; }
    }
    g.putImageData(img, 0, 0);
  }
  map.add('wild', { W, H, things, paint });

  const [x, y] = START, camp = ([x, y], n, many) => [[0, 0], [-20, 9], [18, 11], [-26, -11], [24, -9], [2, 21]].slice(0, many).map(([i, j], k) => ['rebel', x + i, y + j, [2.6, 0.2, 2.9, 0.8, 2.2, -1.4][k], { hides: n, camp: n }]);
  const first = war => war.units.find(u => u.first && war.up(u));      // the one by the road, near where they start, who tells them about the others
  const units = (war, kind) => war.units.filter(u => u.kind === kind && war.up(u) && !u.hides).length, found = war => REBELS - war.units.filter(u => u.hides).length, has = (war, kind, done) => war.base.buildings.some(b => b.kind === kind && (b.done || !done));
  const salvager = war => war.units.filter(u => u.camp === 2 && !u.hides && war.up(u)).sort((a, b) => Math.hypot(a.x - PARTS[0], a.y - PARTS[1]) - Math.hypot(b.x - PARTS[0], b.y - PARTS[1]))[0];      // whoever's closest to the crate, out of the rebels by the power station, once they've been found
  const REBELS = 12, CITY = [26, 866];             // where the robots come from: the road they came in on
  // Waves 3 and 4, in two halves: up the road from the city, and out of the woods on the other side. It's the same walk to the museum from both, so they get there together
  const NORTH = [870, 24], half = down => [['drone', -10, 16 * down], ['drone', 14, 16 * down], ['drone', 38, 10 * down], ['drone', -4, -6], ['drone', 24, -6], ['mule', 0, 0], ['mule', 26, 13 * down], ['mule', 52, 26 * down]], BOTH = [{ from: CITY, units: half(-1) }, { from: NORTH, units: half(1), way: 2.4 }];
  StartCrap.missions.base = {
    map: 'wild', mine: 'human', look: [x + 40, y - 30], again: true,
    start: [['quarterback', x + 16, y - 8, -0.5], ['quarterback', x - 14, y - 10, -0.5], ['forklift', x - 2, y + 10, -0.5], ...camp(CAMPS[0], 1, 6), ...camp(CAMPS[1], 2, 5), ['rebel', ...LONE, 2.6, { hides: 3, first: true }]],
    level: { together: 'human', cars: 4, base: { museum: MUSEUM, vintage: 250 },
      raid: [{ after: 180, from: CITY, units: [['drone', 0, 0], ['drone', 24, 16], ['drone', -14, 22], ['drone', 30, -20]] }, { after: 120, from: CITY, units: [['mule', 0, 0], ['mule', 30, -14], ['mule', 20, 18], ['mule', 58, -30], ['mule', 52, 4]] }, { after: 300, fronts: BOTH }, { after: 30, fronts: BOTH }] },
    won: war => war.raid.done, cheer: 'THE BASE IS SAFE', fail: 'THE BASE IS LOST',
    // nobody's out there, nobody's about to be, and there's nobody left in a tent or the stadium who could be
    lost: war => !war.units.some(u => war.up(u) && !u.hides && StartCrap.kinds[u.kind].side === 'human') && !war.base.buildings.some(b => b.jobs.some(job => job.got && !StartCrap.TRAINS[job.kind].learn && (job.signed || !StartCrap.TRAINS[job.kind].rebel)) || war.base.vintage >= 15 && (b.inside || b.jobs.some(job => job.signed))),
    goal: war => (!war.base.open ? ['FIND A PLACE FOR A BASE.'] : ['REBELS FOUND: ' + found(war) + '/' + REBELS, 'MORE QUARTERBACKS. THERE ARE ' + units(war, 'quarterback') + '.']),
    says: [
      { when: () => true, talk: [{ text: 'WE PROBABLY ONLY HAVE A FEW MINUTES TO PREPARE BEFORE THEY COME AFTER US.' }] },
      { when: () => true, text: ['WE NEED A PLACE THE ROBOTS WON\'T LOOK.', 'TRY THE DIRT ROAD, UP AND TO THE LEFT.'] },
      { when: war => war.base.open, text: ['AN AIR MUSEUM. IT\'S ALL FROM BEFORE 1930.', 'SELECT IT TO SEE WHAT WE CAN BUILD.'] },
      { when: war => war.base.parts, text: ['THERE\'S 5 TECH IN THAT CRATE! THE MUSEUM', 'CAN BUILD A HOUSE OF TOMORROW NOW.'] },
      { when: war => has(war, 'tomorrow', true), text: ['THE HOUSE OF TOMORROW! SELECT IT TO TRAIN', 'EXTERMINATORS. IT TAKES A REBEL, AND 1 TECH.'] },
      { when: war => units(war, 'exterminator'), text: ['AN EXTERMINATOR! THEIR ZAPPER SHUTS DOWN', 'ROBOTS THAT GET CLOSE, FOR 4 SECONDS.'] },
      { when: war => war.units.some(u => u.act === 'stun' && !u.held && war.up(u)), text: ['HIT THE ROBOTS WHILE THEY\'RE SHUT DOWN!', 'EVERYTHING HURTS THEM TWICE AS MUCH.'] },
      { when: war => has(war, 'emergency', true), text: ['EMERGENCY! SELECT IT TO TRAIN FIREFIGHTERS', 'AND NURSES. EACH TAKES A REBEL, AND 5 VINTAGE.'] },
      { when: war => units(war, 'firefighter'), text: ['A FIREFIGHTER! THE HOSE PUSHES ROBOTS BACK,', 'WHILE SOMEONE ELSE TAKES CARE OF THEM.'] },
      { when: war => units(war, 'nurse'), text: ['A NURSE! THEY HEAL WHOEVER\'S NEARBY,', 'AND NEEDS IT THE MOST.'] },
      { when: war => war.learned.cycling, text: ['FRONTLINE CYCLING! QUARTERBACKS FALL BACK', 'ON THEIR OWN NOW, BEFORE IT\'S TOO LATE.'] },
      { when: war => war.base.buildings.length > 1, text: ['FORKLIFTS BRING THE VINTAGE OVER,', '5 AT A TIME. MORE OF THEM IS FASTER.'] },
      { when: war => first(war) && !first(war).hides, who: first, talk: [{ text: 'WOW, YOU GOT OUT AFTER THEY LOCKED IT DOWN. THERE ARE OTHERS OUT HERE SEARCHING FOR SHELTER.' }] },
      { when: salvager, who: salvager, talk: [{ text: 'WE HARVESTED THESE PARTS FROM AN OLD POWER STATION. WE THINK IT WILL BE CRITICAL IN FIGHTING THE ROBOTS.' }, { text: 'LET\'S USE A FORKLIFT TO GET IT BACK TO BASE.' }] },
      { when: war => war.units.some(u => u.kind === 'rebel' && !u.hides && !u.first), text: ['"ARE THOSE SHOULDER PADS?"', 'A STADIUM CAN MAKE QUARTERBACKS OF THEM.'] },
      { when: war => has(war, 'tent') || has(war, 'stadium'), text: ['THERE ARE REBELS HIDING IN THE WOODS,', 'IN BOTH CORNERS ON THE RIGHT.'] },
      { when: war => has(war, 'tent', true), text: ['REBELS ARE SAFE IN A TENT UNTIL THEY\'RE', 'NEEDED. ANYONE ELSE TURNS BACK INTO ONE.'] },
      { when: war => has(war, 'stadium', true), text: ['A STADIUM! SELECT IT TO TRAIN QUARTERBACKS.', 'IT TAKES A REBEL, AND 5 VINTAGE.'] },
      { when: war => war.raid.n === 1 && war.raid.left < 118.5, talk: [{ text: 'NOW THAT THEY KNOW WHERE WE ARE, THEY\'RE GONNA SEND THE BIG DOGS. LET\'S USE THE CARS AS A BUNKER.' }] },
      { when: war => war.raid.n === 1 && war.raid.left < 118, text: ['SEND QUARTERBACKS TO A CAR, 4 IN EACH.', 'THE CAR TAKES THE HITS FOR THEM.'] },
      { when: war => war.base.open && !war.raid.foes.length && war.cars.some(c => c.hp < war.whole), text: ['SEND A FORKLIFT TO A DAMAGED CAR TO FIX IT.', 'EVERY TRIP TAKES UP TO 5 VINTAGE.'] },
      { when: war => war.raid.n === 2 && war.raid.left < 298.5, talk: [{ text: 'THEY\'LL BE BACK, WITH A LOT MORE OF THEM. WE CAN\'T KEEP THIS UP.' }, { text: 'WE NEED TO PREPARE SOMETHING THAT TARGETS THEIR ELECTRICAL SYSTEMS, OR THIS WON\'T BE SUSTAINABLE.' }] },
      // what that could be, depending on how far they've gotten
      { when: war => war.raid.n === 2 && war.raid.left < 298 && !war.base.parts, text: ['THE CRATE BY THE OLD POWER STATION MIGHT', 'HELP. IT\'S IN THE LOWER RIGHT CORNER.'] },
      { when: war => war.raid.n === 2 && war.raid.left < 298 && war.base.parts && !units(war, 'exterminator'), text: ['AN EXTERMINATOR\'S ZAPPER COULD DO IT.', 'THE HOUSE OF TOMORROW TRAINS THEM.'] },
    ],
  };
})();
