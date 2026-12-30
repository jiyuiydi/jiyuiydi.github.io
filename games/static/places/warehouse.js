'use strict';
// The warehouse at the end of the main street. When the arcade closes, its machines wait here in the dust, unplugged.
(() => {
  const { at, flat, faceX, faceY, solid, carton, box } = Iso;
  const W = 17, D = 11, WALL = 96, EXIT_Y = 6;
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); };
  const CABINETS = [2, 4, 6, 8, 10, 12, 14].map(x => ({ x, y: 0, dir: 1 })), DESKS = [{ x: 0, y: 3, dir: 0 }, { x: 0, y: 6, dir: 0 }];

  function ground(g) {
    for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) {
      flat(g, x, y, x + 1, y + 1, 0, x % 4 && y % 4 ? '#8a8c92' : '#84868c');
      const n = (x * 37 + y * 61) % 11, [sx, sy] = at(x + 0.5, y + 0.5); if (n < 4) r(g, n < 2 ? '#9a9ca2' : '#74767c', sx - 5 + n * 3, sy - 2 + n, 4 - n % 2, 1);
    }
    for (let y = 0; y < 2; y++) flat(g, 3, 5 + y * 3, W, 5.1 + y * 3, 0, '#d8b83a');                 // where the forklift goes
    const metal = (p, w, h) => { r(p, '#7a8894', 0, 0, w, h); for (let i = 0; i < w; i += 6) { r(p, '#8a98a4', i, 0, 3, h); r(p, '#66727e', i + 5, 0, 1, h); } r(p, '#5a4a40', 0, 28, w, 4); r(p, '#5a4a40', 0, h - 4, w, 4); r(p, '#a06a48', w * 0.4, 36, 2, 13); r(p, '#a06a48', w * 0.7, 40, 1, 9); };
    faceY(g, 0, W, 0, 0, WALL, metal);
    faceX(g, 0, 0, D, 0, WALL, (p, w, h) => { metal(p, w, h); r(p, 'rgba(20,20,50,.24)', 0, 0, w, h); });
    for (const x of [3, 8, 13]) faceY(g, x, x + 1.5, 0, 74, 14, (p, w, h) => { r(p, '#4a5058', 0, 0, w, h); for (let i = 1; i < w - 1; i += 6) r(p, '#c4dce4', i, 1, 5, h - 2); });      // high windows
    flat(g, -0.25, -0.25, W, 0, WALL, '#3a4048'); flat(g, -0.25, -0.25, 0, D, WALL, '#3a4048');
    faceY(g, 0, W, D, -8, 8, '#4a4c54'); faceX(g, W, 0, D, -8, 8, '#3a3c44');
    flat(g, W - 1, EXIT_Y, W, EXIT_Y + 1, 0, '#5a5c62'); flat(g, W - 0.9, EXIT_Y + 0.1, W - 0.1, EXIT_Y + 0.9, 0, '#6a6c74');
  }
  const pallet = solid(12, 8, 2, 2, 60, g => {       // a stack of boxes that has been here longer than anyone
    for (const y of [8.1, 8.9, 9.6]) box(g, 12.05, y, 13.95, y + 0.25, 0, 4, { top: '#c8a070', x: '#7a5a38', y: '#9a7448' });
    carton(12, 8, 2, 2, 22, '#d8d0b8', 4).draw(g); carton(12, 8, 1, 2, 16, '#e0c890', 26).draw(g);
  });
  const boxes = [carton(0, 0, 1, 1, 24, '#e0c890'), carton(0, 1, 1, 1, 16, '#d8d0b8'), pallet, carton(15, 9, 2, 1, 24, '#e0c890'), carton(4, 9, 1, 1, 18, '#d8d0b8')];

  Places.warehouse = Place(() => {
    const set = Stations('warehouse', Stock.in('warehouse', CABINETS, DESKS, true));
    return {
      w: W, d: D, pad: 1, back: '#14151a', still: true, indoors: true, ground,
      solids: [...set.solids, ...boxes],
      things: [
        ...set.things,
        ...[12, 13].map(x => ({ x, y: 9, label: 'LOOK', top: 64, act: place => place.say('THE LABEL SAYS "FRAGILE." THE HANDWRITING SAYS "HURRY."') })),
        { x: 4, y: 9, label: 'LOOK', top: 40, act: place => place.say('PACKING PEANUTS. NOT THE EATING KIND.') },
      ],
      exits: [{ x: W, y: EXIT_Y, dir: 0, to: 'mainStreet', at: [4, 32, 0] }],
      arrive(place) {
        const { rooms, you } = Today.world;
        if (!rooms.warehouse.length || you.knows.found) return;
        Today.did({ did: 'found' }); place.cheer(Today.knew() || you.knows.asked ? 'THE GAMES! THEY ARE ALL HERE!' : 'WOW! A WHOLE ROOM OF GAMES!');
      },
    };
  }, () => Today.world.rooms.warehouse);
})();
