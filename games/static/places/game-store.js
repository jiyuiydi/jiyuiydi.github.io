'use strict';
// The video game store on the main street. It's only there while the arcade is closed (history.js), when people want something to play on at home.
// It sells PCs and Master Plans, for far more quarters than there are in town. If players can ever earn that many, buying one goes in buy().
(() => {
  const { at, flat, faceX, faceY, box, solid } = Iso;
  const W = 12, D = 10, WALL = 86, EXIT_Y = 5, PRICE = 800, PC = 3200;      // the same as in the magazine
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); }, say = text => place => place.say(text), WHITE = { top: '#ffffff', x: '#a8acc0', y: '#d4d8e4' };
  const buy = (what, price) => place => { const have = Quarters.count(); Sound.tone(300, 180, 0.2, 0.04); place.say(what + ' COSTS ' + price + ' QUARTERS. YOU HAVE ' + (have || 'NONE') + '.' + (have ? ' ONLY ' + (price - have) + ' TO GO!' : '')); };

  const beige = {                                    // for desk.js: a PC to try, with its price on the wall
    about: '"MADE FOR THE OFFICE. PERFECT FOR HOMEWORK." NOTHING ON THE BOX SAYS ANYTHING ABOUT FUN.', spine: '#aea48a',
    poster(p, w, h) {
      r(p, '#101018', 0, 0, w, h); r(p, '#dcd2b8', 1, 1, w - 2, h - 2); Font.draw(p, 'BEIGE', w / 2, 3, '#5a5444', 1, 0.5); Font.draw(p, '286', w / 2, 10, '#5a5444', 1, 0.5);
      r(p, '#d8283c', 1, 18, w - 2, 11); Font.draw(p, '' + PC, w / 2, 21, '#ffffff', 1, 0.5); Quarters.coin(p, w / 2 - 3 | 0, h - 7);
    },
    box(p, w, h) { r(p, '#f0e8d2', 0, 0, w, h); r(p, '#aea48a', 2, 2, 6, 5); r(p, '#2c2a8a', 3, 3, 4, 3); r(p, '#d8283c', 0, h - 4, w, 3); },
    screen(p, w, h, n) { r(p, '#2c2a8a', 0, 0, w, h); Font.draw(p, n ? 'TRY' : 'ME', w / 2, 3, '#ffffff', 1, 0.5); },
  };
  const set = Stations('gameStore', [1, 4].map(x => ({ x, y: 0, dir: 1, desk: beige, label: 'BUY', act: buy('A BEIGE 286', PC) })));

  const front = (p, w, h) => {                       // the front of a Master Plan's box
    r(p, '#f4f1f8', 0, 0, w, h); for (let i = 2; i < w; i += 3) r(p, '#d4d0e0', i, 0, 1, h); for (let j = 2; j < h; j += 3) r(p, '#d4d0e0', 0, j, w, 1);
    r(p, '#d8483c', 0, h - 4, w, 2); r(p, '#23232e', 3, 4, w - 6, 3); r(p, '#d8483c', 3, 6, w - 6, 1);
  };
  const boxed = (g, x, y, z) => box(g, x + 0.06, y + 0.2, x + 0.94, y + 0.8, z, z + 13, { top: '#e8e4f0', x: '#a8a4b8', y: front });
  const shelf = solid(7, 0, 4, 1, 66, g => {
    box(g, 7, 0.05, 11, 0.95, 0, 4, { top: '#5a6ab0', x: '#24306a', y: '#3a4a90' });
    for (const z of [4, 22, 40]) { if (z > 4) box(g, 7, 0.05, 11, 0.9, z - 2, z, { top: '#5a6ab0', x: '#24306a', y: '#5a6ab0' }); for (let x = 7; x < 11; x++) if (!(z === 40 && x === 9)) boxed(g, x, 0, z); }      // one has been sold!
    box(g, 7, 0.05, 11, 0.9, 58, 60, { top: '#5a6ab0', x: '#24306a', y: '#5a6ab0' });
  });
  const pyramid = solid(7, 5, 3, 1, 58, g => { for (const [row, z] of [[[7, 8, 9], 0], [[7.5, 8.5], 13], [[8], 26]]) for (const x of row) boxed(g, x, 5, z); });
  const stand = solid(4, 5, 1, 1, 44, g => {         // one out of its box, to look at. it isn't plugged into anything
    box(g, 4.15, 5.15, 4.85, 5.85, 0, 18, { top: '#ffffff', x: '#a8acc0', y(p, w, h) { r(p, '#d4d8e4', 0, 0, w, h); r(p, '#d8283c', 0, 5, w, 9); Font.draw(p, '' + PRICE, w / 2, 7, '#ffffff', 1, 0.5); } });
    box(g, 4.02, 5.05, 4.98, 5.95, 18, 20, WHITE); Consoles['master-plan'].draw(g, 4, 5, 20);
  });
  const rack = solid(0, 3, 1, 2, 48, g => {          // magazines
    box(g, 0, 3.05, 0.7, 4.95, 0, 44, { top: '#5a6ab0', y: '#24306a', x(p, w, h) {
      r(p, '#3a4a90', 0, 0, w, h); for (let j = 0; j < 3; j++) { r(p, '#24306a', 2, 2 + j * 14, w - 4, 11); for (let i = 0; i < 3; i++) { r(p, ['#d8483c', '#ffcf5a', '#38b8b8', '#f060a0', '#48b068'][(j * 2 + i) % 5], 3 + i * 8, 3 + j * 14, 7, 9); r(p, '#ffffff', 4 + i * 8, 4 + j * 14, 5, 2); } }
    } });
  });
  const counter = solid(1, 7, 1, 3, 36, g => {
    box(g, 1.1, 7.05, 1.9, 9.95, 0, 20, { top: '#ffffff', x: '#3a4a90', y: '#24306a' });
    box(g, 1.25, 7.35, 1.75, 7.95, 20, 31, { top: '#c8c4d0', y: '#7a7688', x(p, w, h) { r(p, '#a8a4b4', 0, 0, w, h); r(p, '#48e060', 2, 2, w - 4, 3); for (let j = 6; j < h - 1; j += 2) for (let i = 2; i < w - 2; i += 2) r(p, '#f4f1e4', i, j, 1, 1); } });
  });
  const clerk = Object.assign(Object.create(Mannequin.adults[3]), { cache: {}, badges: [], initials: 'ROY', shirt: ['#8a2f2a', '#d8483c', '#ff8a7a'], pants: ['#1c2750', '#2f3f78', '#5468a8'] });
  const behind = { x0: 0, y0: 7, x1: 1, y1: 10, draw(g) { const [x, y] = at(0.5, 8.5).map(Math.round); Mannequin.draw(g, clerk, x, y, 0, 'stand'); } };
  const LINES = ['"A MASTER PLAN IS 800 QUARTERS. A BEIGE 286 IS 3200. BRING A WAGON."', '"GAMES? NO, THOSE ARE SOLD SEPARATELY. SOMEWHERE ELSE."', '"THE MASTER PLAN IS VERY POPULAR. WE SOLD ONE."', '"YOU BREAK IT, YOU BUY IT. PLEASE BREAK IT."'];
  let asked = 0;
  const ROY = { x: 0, y: 8, look: clerk, adult: true, greet: () => LINES[asked++ % LINES.length].slice(1, -1), story: ['I SOLD VACUUM CLEANERS. ONE DAY A KID ASKED IF THEY COME WITH GAMES.', 'I THOUGHT, "NO. BUT THEY SHOULD."'] };

  function ground(g) {
    for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) flat(g, x, y, x + 1, y + 1, 0, (x + y) % 2 ? '#e4e6ee' : '#c4c8d8');
    const wall = (p, w, h) => {
      r(p, '#4a62b8', 0, 0, w, h); for (let i = 0; i < w; i += 8) r(p, '#5670c8', i, 0, 1, h); for (let j = 4; j < h; j += 8) r(p, '#5670c8', 0, j, w, 1);
      r(p, '#ffcf5a', 0, 6, w, 3); r(p, '#d8483c', 0, 10, w, 3); r(p, '#f4f1e4', 0, h - 5, w, 5);
    };
    faceY(g, 0, W, 0, 0, WALL, wall); faceX(g, 0, 0, D, 0, WALL, (p, w, h) => { wall(p, w, h); r(p, 'rgba(20,20,60,.2)', 0, 0, w, h); });
    flat(g, -0.25, -0.25, W, 0, WALL, '#1c2a62'); flat(g, -0.25, -0.25, 0, D, WALL, '#1c2a62'); faceY(g, 0, W, D, -8, 8, '#1c2a62'); faceX(g, W, 0, D, -8, 8, '#141e4a');
    faceX(g, 0, 6.6, 9.4, 46, 22, (p, w, h) => { r(p, '#101018', 0, 0, w, h); r(p, '#ffcf5a', 1, 1, w - 2, h - 2); Font.draw(p, 'NO', w / 2, 4, '#c8283c', 1, 0.5); Font.draw(p, 'REFUNDS', w / 2, 12, '#c8283c', 1, 0.5); });
    flat(g, W - 1, EXIT_Y, W, EXIT_Y + 1, 0, '#8a2f2a'); flat(g, W - 0.9, EXIT_Y + 0.1, W - 0.1, EXIT_Y + 0.9, 0, '#d8483c');
  }
  Places.gameStore = Place({
    w: W, d: D, pad: 1, back: '#101428', still: true, indoors: true, ground,
    solids: [...set.solids, shelf, pyramid, stand, rack, counter, behind],
    things: [
      ...set.things,
      ...[7, 8, 9, 10].map(x => ({ x, y: 0, dir: 3, top: 70, label: 'BUY', act: buy('A MASTER PLAN', PRICE) })), ...[7, 8, 9].map(x => ({ x, y: 5, top: 54, label: 'LOOK', act: say('A STACK OF MASTER PLANS. EVERY BOX SAYS "GAMES SOLD SEPARATELY," VERY SMALL, ON THE BOTTOM.') })),
      { x: 4, y: 5, top: 44, label: 'BUY', act: buy('A MASTER PLAN', PRICE) },
      ...[3, 4].map(y => ({ x: 0, y, dir: 2, top: 60, label: 'READ', act: () => Magazine.open() })),
      ...[7, 8, 9].map(y => ({ x: 1, y, dir: 2, top: 60, label: 'TALK', act: place => place.talkTo(ROY) })),
    ],
    exits: [{ x: W, y: EXIT_Y, dir: 0, to: 'mainStreet', at: [4, 10, 0] }],
    staff: [ROY],
    browse: [[1, 2, 3], [4, 2, 3], [7, 1, 3], [9, 1, 3], [10, 1, 3], [4, 6, 3], [5, 5, 2], [8, 6, 3], [9, 6, 3], [1, 3, 2], [2, 8, 2]],
  });
})();
