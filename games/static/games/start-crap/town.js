'use strict';
// Start Crap: the first human level. The city, before anyone left it, and getting a few people out over the bridge.
// It's all laid out on a grid turned to run with the streets: u goes down and right, v goes down and left. The way out is up and right, so v gets smaller.
(() => {
  const { map } = StartCrap, W = 1280, H = 864;
  const XY = (u, v) => [u - v, (u + v) / 2], UV = (x, y) => [y + x / 2, y - x / 2];
  // streets: the middle of each one the drones use, and how far it goes to either side. ways: where the narrow ones between them cross each row of blocks
  const STREETS = [470, 190, -90], HALF = 36, WAY = 28, QUAY = -232, BANK = -324, FAR = -424, BRIDGE = [672, 740];
  const ROWS = [
    { from: 506, to: 910, ways: [560, 800, 1060, 1320] },
    { from: 226, to: 434, ways: [400, 640, 880, 1130, 1400] },
    { from: -54, to: 154, ways: [290, 540, 780, 1020, 1280] },
    { from: QUAY, to: -126, ways: [200, 450, 680, 920, 1180] },
  ];
  const DEEP = 88, GATE = -366, things = [], rnd = map.luck(11), one = (...list) => list[Math.floor(rnd() * list.length)];
  const put = (id, u, v) => { const [x, y] = XY(u, v); if (x > -240 && x < W + 240 && y > -20 && y < H + 260) things.push({ id: 'town-' + id, x: Math.round(x), y: Math.round(y) }); };

  // ---- the buildings: two to a front, and back to back ----
  // A tall one hides what's behind it, so they only go where that's another building
  for (const { from, to, ways } of ROWS) {
    const edges = [ways[0] - 240, ...ways, ways[ways.length - 1] + 240], deep = Math.floor((to - from) / DEEP), rim = (to - from - deep * DEEP) / 2;
    for (let i = 1; i < edges.length; i++) {
      const a = edges[i - 1] + WAY, b = edges[i] - WAY;
      for (let j = 1; j <= deep; j++) {
        const sizes = b - a > 186 ? one([64, 112], [88, 88], [112, 64]) : one([88, 64], [64, 88]), v = from + rim + j * DEEP, spare = b - a - sizes[0] - sizes[1];
        put('low-' + sizes[0] + '-' + one(1, 2), a + spare / 2 + sizes[0], v);
        put((j > 1 ? 'high-' : 'low-') + sizes[1] + '-' + one(1, 2), a + spare / 2 + sizes[0] + sizes[1], v);
      }
    }
  }
  // The building by where they start is the old warehouse. Its door's on the narrow street
  things.filter(t => /high/.test(t.id)).sort((a, b) => Math.hypot(a.x - 60, a.y - 738) - Math.hypot(b.x - 60, b.y - 738))[0].id = 'town-warehouse';
  // ---- what's out on the street ----
  for (const [s, v] of STREETS.entries()) for (let u = 80 + s * 30; u < 1500; u += 118) {      // on the near sidewalk, clear of the narrow streets
    const near = ROWS[s].ways, far = ROWS[s + 1].ways, free = list => list.every(w => Math.abs(w - u) > WAY + 12);
    if (free(near) && free(far)) put(u % 236 < 118 ? 'lamp' : one('tree1', 'tree2', 'hydrant'), u, v + HALF - 4);
  }
  for (const [u, v] of [[612, 470 - 26], [1000, 470 - 26], [470, 190 - 26], [1210, 190 - 26]]) put('boxes1', u, v);      // what the robots have stacked up by the doors so far
  for (const [u, v] of [[300, -286], [352, -270], [408, -292], [520, -296], [950, -292], [1010, -270], [1070, -292]]) put('boxes2', u, v);
  for (const [u, v] of [[470, -262], [575, -250], [890, -262]]) put('boxes3', u, v);
  for (const [id, u, v] of [['cara-2', 786, 832], ['carc-2', 548, 700], ['carb-2', 628, 396], ['cara-2', 894, 260], ['carc-2', 1118, 300], ['carc-2', 766, 120], ['cara-2', 528, 20], ['carb-2', 1034, -20], ['cara-1', 800, -254], ['carc-1', 620, -254]]) put(id, u, v);
  for (let v = FAR - 6; v < BANK + 20; v += 32) { put('rail', BRIDGE[0] - 2, v + 32); put('rail', BRIDGE[1] + 2, v + 32); }
  put('post', BRIDGE[0] + 5, GATE); put('post', BRIDGE[1] - 5, GATE);
  for (let i = 0; i < 46; i++) { const u = 480 + rnd() * 620, v = FAR - 20 - rnd() * 230; if (Math.abs(u - 706) > 52) put(one('tree1', 'tree2'), u, v); }      // the other side

  const onBridge = u => u > BRIDGE[0] && u < BRIDGE[1];
  const shut = (x, y) => { const [u, v] = UV(x, y); return v < BANK && v > FAR && !onBridge(u) ? 1 : 0; };
  const gate = (x, y) => { const [u, v] = UV(x, y); return Math.abs(v - GATE) < 9 && u > BRIDGE[0] - 12 && u < BRIDGE[1] + 12; };

  // ---- the ground, a pixel at a time ----
  function paint(g) {
    const img = g.createImageData(W, H), d = img.data, luck = map.luck(5), grit = new Float32Array(4096).map(() => luck());
    const COLORS = {}; const rgb = c => COLORS[c] || (COLORS[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    const mod = (n, m) => ((n % m) + m) % m;
    const slab = (u, v) => (mod(u, 12) < 0.8 || mod(v, 12) < 0.8 ? '#8c867c' : mod(Math.floor(u / 12) * 7 + Math.floor(v / 12) * 13, 5) < 1 ? '#aaa498' : '#b4aea0');
    function color(u, v) {
      if (v < BANK && v > FAR) {
        if (onBridge(u)) return Math.min(u - BRIDGE[0], BRIDGE[1] - u) < 9 ? slab(u, v) : Math.abs(u - 706) < 1 && mod(v, 20) < 11 ? '#e0c050' : mod(v, 50) < 1 ? '#3c3e44' : '#565860';
        if (u > BRIDGE[1] && u < BRIDGE[1] + 14) return '#1c3c5c';                       // the bridge's shadow
        if (v > BANK - 7) return v > BANK - 1.5 ? '#d0c8b8' : mod(u, 14) < 1 ? '#5c564c' : '#78705f';      // the wall down to the water
        const wave = mod(u + Math.sin(v * 0.35) * 6 + Math.floor(v / 6) * 37, 46); return mod(v, 6) < 1 && wave < 13 ? (wave < 6 ? '#7cb8d8' : '#4c90bc') : v < FAR + 9 ? '#3c7ca8' : '#2f6c9c';
      }
      if (v <= FAR) { const off = Math.abs(u - 706); return off < 25 ? off < 1 && mod(v, 20) < 11 ? '#e0c050' : '#565860' : off < 28 ? '#c8bc9c' : v > FAR - 5 ? '#c8bc9c' : mod(Math.floor(u / 3) * 31 + Math.floor(v / 3) * 17, 11) < 1 ? '#74a848' : mod(Math.floor(u / 2) * 13 + Math.floor(v / 2) * 29, 17) < 1 ? '#4c7c34' : '#5c9040'; }
      if (v < QUAY) return v < BANK + 5 ? '#d0c8b8' : Math.abs(u - 706) < 25 ? Math.abs(u - 706) < 1 && mod(v, 20) < 11 ? '#e0c050' : '#565860' : slab(u, v);
      const s = STREETS.find(s => Math.abs(v - s) < HALF);
      if (s !== undefined) {
        const off = Math.abs(v - s), i = STREETS.indexOf(s), by = (v > s ? ROWS[i] : ROWS[i + 1]).ways.some(w => Math.abs(u - w) < WAY - 8);
        if (off < 27) { if (by && off > 17 && off < 26 && mod(u, 8) < 4.5) return '#e4e0d4'; return off < 1 && mod(u, 20) < 11 ? '#e0c050' : '#565860'; }
        return by ? '#565860' : off < 28.6 ? '#dcd6c8' : slab(u, v);
      }
      const row = ROWS.find(r => v >= r.from && v <= r.to), w = row && row.ways.find(w => Math.abs(u - w) < WAY + 8), off = w === undefined ? 99 : Math.abs(u - w);
      return off < 19 ? (off < 0.9 && mod(v, 20) < 9 ? '#d8d4c8' : '#565860') : off < 20.6 ? '#dcd6c8' : slab(u, v);
    }
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) { const [u, v] = UV(x, y), c = rgb(color(u, v)), n = grit[(x * 7 + y * 131 + (x * y >> 3)) & 4095], k = n < 0.1 ? 0.92 : n > 0.93 ? 1.07 : 1; d[o] = c[0] * k; d[o + 1] = c[1] * k; d[o + 2] = c[2] * k; d[o + 3] = 255; }
    g.putImageData(img, 0, 0);
  }
  map.add('town', { W, H, things, paint, shut, gate });

  // ---- the level ----
  // Every street has a lot of drones in it, in clusters, with a break in between. Two of the streets go one way with boxes, and the middle one comes back without
  const FORM = [[0, 0], [-20, -13], [-20, 13], [-42, 0], [-60, -13], [-60, 13]], off = 70;
  const lane = (s, from, to, full, shift, every) => ({ from: XY(from, STREETS[s]), to: XY(to, STREETS[s]), speed: 46, every, form: FORM, full, shift });
  const [x, y] = XY(800, 700), [qx, qy] = XY(690, -236);
  // How far the first of them has gotten (Math.min), or the last (Math.max). If there's nobody left, not far at all
  const lead = (war, way) => { const all = war.units.filter(u => war.up(u) && StartCrap.kinds[u.kind].side === 'human'); return all.length ? way(...all.map(u => UV(u.x, u.y)[1])) : 1e9; };
  const team = (x, y, a) => [['quarterback', x + 16, y - 8, a], ['quarterback', x - 14, y - 10, a], ['forklift', x - 2, y + 10, a]];
  const close = (war, far) => war.units.some(m => m.kind === 'mule' && war.up(m) && war.units.some(u => war.up(u) && StartCrap.kinds[u.kind].side === 'human' && Math.hypot(u.x - m.x, u.y - m.y) < far));      // is anybody that close to a MULE?
  const mules = [650, 706, 762].map(u => ['mule', ...XY(u, -300), 2.3]);
  StartCrap.missions.escape = {
    map: 'town', mine: 'human', look: [x + 30, y - 40], start: [...team(x, y, -0.7), ...mules], again: true,
    level: { scans: { robot: ['human'] }, crossfire: true, together: 'human', lanes: [lane(0, 470 - off, 1258 + off + 60, 150, 0, 380), lane(1, 1470 + off, 190 - off, 1e9, 150, 380), lane(2, 90 - off, 1190 + off, 260, 60, 380)] },
    // once they've made it to the river, with nobody after them, trying again starts there
    later: { when: war => lead(war, Math.max) < QUAY + 60 && !war.units.some(u => u.line && war.up(u) && u.target), look: [qx, qy - 20], start: [...team(qx - 30, qy + 24, -0.7), ...mules] },
    guards: 'mule',                                // the gate on the bridge opens when they're all out
    gate: [XY(BRIDGE[0] + 5, GATE), XY(BRIDGE[1] - 5, GATE)],
    won: war => lead(war, Math.max) < FAR - 4,
    // Before it starts, the first time. Each step is somebody talking (who: which of them, in order), all of them going somewhere, or changing into the team
    // The car isn't on the map. It's only there until it gets carried off
    scene: {
      start: [['rebel', x - 70, y + 18, -0.4], ['rebel', x - 42, y + 4, 2.6], ['rebel', x - 50, y + 21, -2]],
      steps: [
        { carry: 'town-carb-2', at: XY(788, 610) },
        { who: 0, text: 'I SEE YOU GUYS ALSO REFUSE TO WEAR THOSE ZOOT SUITS THEY\'RE HANDING OUT.' },
        { who: 1, text: 'THIS WHOLE THING IS COMPLETELY UNACCEPTABLE. WE HAVE TO FIND A WAY TO GET OUT OF THIS CITY AND PREPARE TO FIGHT BACK.' },
        { who: 2, text: 'LET\'S SEE WHAT WE CAN RUSTLE UP IN THAT OLD WAREHOUSE.' },
        { go: XY(781, 657) }, { change: true },
        { who: 0, text: 'AT LEAST THESE HAVE SOME PROTECTIVE PADDING.' },
        { who: 2, text: 'AND I\'M SO GLAD FORKLIFTS WERE INVENTED BEFORE 1930.' },
      ],
    },
    // what gets said along the way, once each. The ones about the MULEs wait until most of them are on the screen
    says: [
      { when: () => true, text: ['THE ROBOTS ARE PACKING UP THE CITY.', 'GET OUT OVER THE BRIDGE, UP AND RIGHT.'] },
      { when: war => lead(war, Math.min) < 590, text: ['WAY TOO MANY DRONES TO FIGHT.', 'STAY OUT OF THEIR LIGHT. WAIT FOR A GAP.'] },
      { when: (war, seen) => seen('mule') && close(war, 170), text: ['MULES. THEY WON\'T MIND US UNTIL WE START.', 'SPREAD OUT, AND DON\'T BUMP INTO THEM.'] },
      { when: (war, seen) => seen('mule') && close(war, 110), text: ['WE\'LL HAVE TO START SOME CRAP HERE.', 'USE A FLANK POSITION SO THEY SHOOT EACH OTHER.'] },
      { when: war => !war.units.some(u => u.kind === 'mule' && war.up(u)), text: ['THE GATE\'S OPEN. EVERYBODY OVER.'] },
    ],
  };
})();
