'use strict';
// The clothing store that moves into the arcade's building when the arcade closes: ClothingStore(w, d, wall, exit, exitY) is what Place() needs to show it.
// It has the same walls and door, with racks where the cabinets were. Someone at the counter knows where they went.
const ClothingStore = (() => {
  const { at, flat, faceX, faceY, box, solid } = Iso;
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); }, say = text => place => place.say(text);
  const LOUD = ['#ff5fa2', '#38b8b8', '#ffcf5a', '#7a5ad8', '#f08040', '#48b068', '#e8e4ec'];      // it is the 1980s
  // Two of those wooden figures that stores have. In this town nobody can tell the difference
  const figure = (base, shirt, pants) => Object.assign(Object.create(base), { cache: {}, badges: [], wood: ['#b8b0a4', '#e4ddd0', '#ffffff'], shirt, pants });
  const [tall, other] = [figure(Mannequin.adults[0], ['#a83270', '#f060a0', '#ffa8cc'], ['#1f7f86', '#38b8b8', '#98e8e0']), figure(Mannequin.adults[1], ['#b8862e', '#f0b83c', '#ffe08a'], ['#4a3a90', '#7a5ad8', '#b0a0f0'])];
  const clerk = Object.assign(Object.create(Mannequin.adults[2]), { cache: {}, badges: [], initials: 'VAL', shirt: ['#5a3a80', '#8a5ab8', '#b890e0'], pants: ['#22222c', '#3a3a48', '#5a5a6c'] });
  const VAL = {
    x: 0, y: 9, look: clerk, adult: true, story: ['I USED TO PLAY RIGHT HERE. WHERE THE SOCKS ARE. THAT WAS MY SPOT.', 'SOMETIMES I FOLD A SHIRT, AND I THINK I HEAR IT.'],
    greet() {
      Today.did({ did: 'asked' });
      return Today.world.you.knows.found ? 'YOU FOUND THE GAMES? I MISS THEM TOO. DON\'T TELL MY BOSS.' : 'LOOKING FOR THE GAMES? A TRUCK TOOK THEM ALL. TRY THE WAREHOUSE, JUST DOWN THE STREET.';
    },
  };
  const standing = (x, y, look, dir, pose, lift = 0) => ({ x0: x + 0.2, y0: y + 0.2, x1: x + 0.8, y1: y + 0.8, draw: g => { const [sx, sy] = at(x + 0.5, y + 0.5).map(Math.round); Mannequin.draw(g, look, sx, sy, dir, pose, lift); } });

  // A rail of clothes, two tiles long: dir 1 runs along x, 0 along y
  const rack = (x, y, dir, first) => solid(x, y, dir ? 2 : 1, dir ? 1 : 2, 44, g => {
    const along = (a, b, z, h, paint) => dir ? faceY(g, x + a, x + b, y + 0.62, z, h, paint) : faceX(g, x + 0.62, y + a, y + b, z, h, paint), end = dir ? x + 1.86 : y + 1.86;
    const post = a => (dir ? box(g, x + a, y + 0.46, x + a + 0.07, y + 0.54, 0, 36, { top: '#e8ecf4', x: '#8a90a0', y: '#b8bcc8' }) : box(g, x + 0.46, y + a, x + 0.54, y + a + 0.07, 0, 36, { top: '#e8ecf4', x: '#b8bcc8', y: '#8a90a0' }));
    post(0.08);
    if (dir) box(g, x + 0.2, y + 0.38, end - 0.06, y + 0.62, 9, 34, { top: '#d8d4e0', x: '#5a5470', y: '#8a84a0' }); else box(g, x + 0.38, y + 0.2, x + 0.62, end - 0.06, 9, 34, { top: '#d8d4e0', x: '#8a84a0', y: '#5a5470' });
    along(0.2, 1.8, 6, 28, (p, w, h) => { for (let i = 0; i < w; i += 3) { const n = (i / 3 * 3 + first) % LOUD.length, long = h - (i * 5 % 9); r(p, LOUD[n], i, 0, 3, long); r(p, 'rgba(20,10,50,.35)', i + 2, 0, 1, long); r(p, 'rgba(255,255,255,.4)', i, 0, 1, 2); } });
    post(1.86);
  });
  const counter = solid(1, 8, 1, 3, 40, g => {
    box(g, 1.1, 8.05, 1.9, 10.95, 0, 20, { top: '#f4e8f0', x: '#d890b8', y: '#b86a94' });
    box(g, 1.25, 8.4, 1.75, 9, 20, 31, { top: '#c8c4d0', y: '#7a7688', x(p, w, h) { r(p, '#a8a4b4', 0, 0, w, h); r(p, '#48e060', 2, 2, w - 4, 3); for (let j = 6; j < h - 1; j += 2) for (let i = 2; i < w - 2; i += 2) r(p, '#f4f1e4', i, j, 1, 1); } });      // the cash register
    flat(g, 1.3, 9.7, 1.7, 10.4, 20, '#ffffff'); flat(g, 1.38, 9.8, 1.62, 10.1, 20, '#ff5fa2');
  });

  // The mirror on the wall, and the glass inside its frame
  const FRAME = { x0: 10.75, x1: 14.9375, z: 6, h: 58 }, GLASS = { x0: 10.875, x1: 14.8125, z: 8, h: 54 };
  // A box that somebody left there, with its front to the mirror. It's from an ALLIN AV, and it's the color that it says it is, if you look at it the right way around
  const CREAM = { top: '#fff6d8', x: '#c8b070', y: '#f3e5ab' }, BOX = { x0: 12.06, x1: 13.8, y0: 1, y1: 1.6, tall: 15 };      // far enough from the mirror that it doesn't hide its own reflection
  const carton = solid(12, 1, 2, 1, 20, g => { box(g, BOX.x0, BOX.y0, BOX.x1, BOX.y1, 0, BOX.tall, CREAM); faceY(g, 12.5, 13.4, BOX.y1, 5, 6, (p, w, h) => { r(p, '#c8b070', 0, 0, w, h); r(p, '#fff6d8', 1, 1, w - 2, h - 2); }); flat(g, BOX.x0, 1.26, BOX.x1, 1.34, BOX.tall, '#e0c88a'); });
  const flipped = solid(12, -2, 2, 1, 20, g => box(g, BOX.x0, -BOX.y1, BOX.x1, -BOX.y0, 0, BOX.tall, { ...CREAM, y(p, w, h) {
    r(p, '#f3e5ab', 0, 0, w, h); p.save(); p.translate(w, 0); p.scale(-1, 1); Font.draw(p, 'ALLINAV', Math.round((w - 26) / 2), 4, '#c03a2a'); p.restore(); r(p, '#c8b070', 3, 11, w - 6, 1);
  } }));
  const shine = g => faceY(g, GLASS.x0, GLASS.x1, 0, GLASS.z, GLASS.h, (p, w, h) => { r(p, 'rgba(150,215,240,.2)', 0, 0, w, h); for (let i = 0; i < h; i++) { r(p, 'rgba(255,255,255,.22)', 34 - (i >> 1), i, 5, 1); r(p, 'rgba(255,255,255,.16)', 42 - (i >> 1), i, 2, 1); } });

  return (W, D, WALL, exit, EXIT_Y, boxed) => {      // boxed: is that box there?
    function ground(g) {
      const tile = (x, y) => flat(g, x, y, x + 1, y + 1, 0, (x + y) % 2 ? '#f0e4ec' : '#d8c4d4');
      for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) tile(x, y);
      const paper = (p, w, h) => {
        r(p, '#f4b8d0', 0, 0, w, h); for (let i = 0; i < w; i += 18) for (let j = 8 + i % 4 * 3; j < h - 8; j += 22) { r(p, '#5ac8c8', i + 3, j, 6, 2); r(p, '#ffe08a', i + 11, j + 9, 3, 3); r(p, '#9a7ae0', i + 4, j + 14, 1, 4); r(p, '#9a7ae0', i + 5, j + 13, 1, 1); }
        r(p, '#38b8b8', 0, 0, w, 4); r(p, '#ffffff', 0, h - 6, w, 6); r(p, '#d8c4d4', 0, h - 6, w, 1);
      };
      faceY(g, 0, W, 0, 0, WALL, paper);
      faceX(g, 0, 0, D, 0, WALL, (p, w, h) => { paper(p, w, h); r(p, 'rgba(60,20,90,.14)', 0, 0, w, h); });
      flat(g, -0.25, -0.25, W, 0, WALL, '#8a4a78'); flat(g, -0.25, -0.25, 0, D, WALL, '#8a4a78');
      faceY(g, 0, W, D, -8, 8, '#8a4a78'); faceX(g, W, 0, D, -8, 8, '#6a3860');
      faceY(g, FRAME.x0, FRAME.x1, 0, FRAME.z, FRAME.h, '#ffffff');
      {                                              // the mirror, with the floor in it. the rest of what it shows is alive, see place.js
        const [sx, sy] = at(GLASS.x0, 0, GLASS.z + GLASS.h).map(Math.round);
        g.save(); g.beginPath(); for (let i = 0; i < Math.round((GLASS.x1 - GLASS.x0) * 16); i++) g.rect(sx + i, sy + (i >> 1), 1, GLASS.h); g.clip();
        for (let x = 4; x < W; x++) for (let y = 1; y < 8; y++) flat(g, x, -y, x + 1, 1 - y, 0, (x + y) % 2 ? '#d8c4d4' : '#f0e4ec');
        g.restore();
      }
      faceX(g, 0, 1, 4.5, 50, 24, (p, w, h) => { r(p, '#7a5ad8', 0, 0, w, h); r(p, '#ffffff', 1, 1, w - 2, h - 2); r(p, '#ff5fa2', 2, 2, w - 4, h - 4); Font.draw(p, 'BIG', w / 2, 5, '#ffffff', 1, 0.5); Font.draw(p, 'SHOULDERS', w / 2, 13, '#ffe08a', 1, 0.5); });
      flat(g, W - 1, EXIT_Y, W, EXIT_Y + 1, 0, '#8a4a78'); flat(g, W - 0.9, EXIT_Y + 0.1, W - 0.1, EXIT_Y + 0.9, 0, '#c878a8');
    }
    const spots = [[3, 3, 1, 0], [6, 3, 1, 2], [4, 7, 1, 4], [8, 7, 1, 1], [11, 4, 0, 3]], racks = spots.map(s => rack(...s));
    const tiles = s => (s[2] ? [[s[0], s[1]], [s[0] + 1, s[1]]] : [[s[0], s[1]], [s[0], s[1] + 1]]);
    const WORDS = ['IT HAS SHOULDER PADS. YOUR SHOULDERS ARE FINE WITHOUT.', 'LEG WARMERS. FOR LEGS, SO FAR.', 'THIS SHIRT IS SO BRIGHT IT COULD LIGHT THE ARCADE. IF THERE WAS ONE.', 'STONE WASHED JEANS. WHO WASHES STONES?', 'NOT ONE POCKET IS BIG ENOUGH FOR GOAT.'];
    const things = [
      ...spots.flatMap((s, n) => tiles(s).map(([x, y]) => ({ x, y, top: 54, label: 'LOOK', act: say(WORDS[n]) }))),
      ...[8, 9, 10].map(y => ({ x: 1, y, dir: 2, top: 60, label: 'TALK', act: place => place.talkTo(VAL) })),
      ...(boxed ? [12, 13].map(x => ({ x, y: 1, top: 26, label: 'LOOK', act: say('AN EMPTY BOX, IN A VERY PLAIN COLOR. SOMEBODY LEFT IT FACING THE MIRROR.') })) : []),
      ...[11, 12].map(x => ({ x, y: -1, dir: 3, label: 'MIRROR', act: say('LOOKING GOOD.') })),
      ...[[2, 1], [9, 1]].map(([x, y]) => ({ x, y, label: 'LOOK', act: say('A WOODEN FIGURE IN NEW CLOTHES. YOU WAIT FOR IT TO SAY HELLO, JUST IN CASE.') })),
    ];
    const stands = [[2, 1], [9, 1]].map(([x, y]) => ({ ...solid(x, y, 1, 1, 8, g => box(g, x + 0.12, y + 0.12, x + 0.88, y + 0.88, 0, 5, { top: '#ffffff', x: '#b89ab0', y: '#d8c0d0' })) }));
    const dressed = [[2, 1, tall, 1, 'yes0'], [9, 1, other, 1, 'pump0']].map(([x, y, look, dir, pose], n) => { const it = standing(x, y, look, dir, pose, 5); return { ...stands[n], draw(g) { stands[n].draw(g); it.draw(g); } }; });
    // What there is in front of the mirror, on its other side
    const seen = [...(boxed ? [flipped] : []), ...spots.filter(s => s[1] < 5).map(([x, y, along, first]) => rack(x, -y - (along ? 1 : 2), along, first)), ...[[2, 1, tall, 3, 'yes0'], [9, 1, other, 3, 'pump0']].map(([x, y, look, dir, pose]) => { const it = standing(x, -y - 1, look, dir, pose, 5); return { ...it, draw(g) { box(g, x + 0.12, -y - 0.88, x + 0.88, -y - 0.12, 0, 5, { top: '#ffffff', x: '#b89ab0', y: '#d8c0d0' }); it.draw(g); } }; })];
    const behind = standing(0, 9, clerk, 0, 'stand');
    return {
      w: W, d: D, pad: 1, back: '#1a1018', still: true, indoors: true, ground,
      solids: [...racks, ...(boxed ? [carton] : []), counter, ...dressed, { ...behind, x0: 0, y0: 8, x1: 1, y1: 11 }],
      things, exits: [exit], staff: [VAL], mirror: { ...GLASS, solids: seen, shine },
      browse: [...spots.flatMap(s => (s[2] ? [[s[0], s[1] + 1, 3], [s[0] + 1, s[1] + 1, 3]] : [[s[0] + 1, s[1], 2], [s[0] + 1, s[1] + 1, 2]])), [11, 0, 3], [12, 0, 3], [2, 9, 2]],
      arrive(place) {                                // only a shock to someone old enough to have known the arcade
        if (!Today.world.you.knows.gone && Today.knew()) { Today.did({ did: 'gone' }); place.shock('THE ARCADE IS GONE! WHERE ARE ALL THE GAMES?'); }
      },
    };
  };
})();
