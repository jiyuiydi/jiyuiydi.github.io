'use strict';
// The video game store on the main street, when there is one (history.js). What it's like goes by its stock:
//   safari     before the crash. Safari 26000s, and bins of games for them
//   bargains   the last year of that: more bins, and nobody wants what's in them
//   systems    after it: PCs, Master Plans, and the ALLIN 01, from a man who has learned not to say "video game"
// All of it costs far more quarters than there are in town. If players can ever earn that many, buying one goes in buy().
(() => {
  const { at, flat, faceX, faceY, box, solid } = Iso;
  const INK = '#101018', W = 12, D = 10, WALL = 86, EXIT_Y = 5, PRICE = 800, PC = 3200, ALLIN = 720, SAFARI = 799.95;      // all but the last are the same as in the magazine
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); }, say = text => place => place.say(text), WHITE = { top: '#ffffff', x: '#a8acc0', y: '#d4d8e4' };
  const buy = (what, price) => place => { const have = Quarters.count(); Sound.tone(300, 180, 0.2, 0.04); place.say(what + ' COSTS ' + price + ' QUARTERS. YOU HAVE ' + (have || 'NONE') + '.' + (have ? ' ONLY ' + Math.round((price - have) * 100) / 100 + ' TO GO!' : '')); };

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
  const plain = (p, w, h) => { r(p, '#f3e5ab', 0, 0, w, h); r(p, '#fff6d8', 0, 0, w, 1); Font.draw(p, 'AV', 3, 3, '#c03a2a'); r(p, '#c8b070', 3, h - 3, w - 6, 1); };      // the ALLIN's box is a certain color
  const pyramid = solid(7, 5, 3, 1, 58, g => { for (const [row, z] of [[[7, 8, 9], 0], [[7.5, 8.5], 13], [[8], 26]]) for (const x of row) box(g, x + 0.06, 5.2, x + 0.94, 5.8, z, z + 13, { top: '#fff6d8', x: '#c8b070', y: plain }); });
  const allin = solid(4, 7, 2, 1, 50, g => {         // and one to look at, with the robot that comes with it
    box(g, 4.15, 7.15, 5.85, 7.85, 0, 18, { ...WHITE, y(p, w, h) { r(p, '#d4d8e4', 0, 0, w, h); r(p, '#d8283c', 0, 5, w, 9); Font.draw(p, '' + ALLIN, w / 2, 7, '#ffffff', 1, 0.5); } });
    box(g, 4.02, 7.05, 5.98, 7.95, 18, 20, WHITE); Consoles.allin.draw(g, 4, 7, 20);
    const GRAY = { top: '#f0ece4', x: '#8a868c', y: '#c4c0ba' }, DARK = { top: '#8a868c', x: '#3a3840', y: '#5a5860' };
    box(g, 5.2, 7.25, 5.8, 7.75, 20, 24, GRAY); box(g, 5.44, 7.44, 5.56, 7.56, 24, 35, DARK); box(g, 5.18, 7.56, 5.82, 7.66, 28, 30, DARK);
    box(g, 5.24, 7.3, 5.76, 7.7, 35, 42, { ...GRAY, y(p, w, h) { r(p, '#c4c0ba', 0, 0, w, h); r(p, INK, 1, 2, 2, 3); r(p, INK, 5, 2, 2, 3); r(p, '#ff5a4a', 1, 3, 1, 1); r(p, '#ff5a4a', 5, 3, 1, 1); } });
  });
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
  const LINES = ['"THE ALLIN 01 IS PART VCR, PART COMPUTER, AND PART ROBOT. DON\'T ASK WHAT THE OTHER PART IS."', '"A MASTER PLAN IS 800 QUARTERS. A BEIGE 286 IS 3200. BRING A WAGON."', '"VIDEO GAMES? SHH! THESE ARE HOME SYSTEMS. COMPLETELY DIFFERENT."', '"GAMES? NO, THOSE ARE SOLD SEPARATELY. SOMEWHERE ELSE."', '"THE MASTER PLAN IS VERY POPULAR. WE SOLD ONE."', '"YOU BREAK IT, YOU BUY IT. PLEASE BREAK IT."'];
  let asked = 0;
  const seller = (lines, story) => ({ x: 0, y: 8, look: clerk, adult: true, greet: () => lines[asked++ % lines.length].replace(/^"|"$/g, ''), story });
  const ROY = seller(LINES, ['WHEN THE GAMES STOPPED SELLING, I SOLD VACUUM CLEANERS. ONE DAY A KID ASKED IF THEY COME WITH GAMES.', 'I THOUGHT, "NO. BUT THEY SHOULD." AND HERE I AM AGAIN.']);
  const before = {                                   // and before the crash
    safari: seller(['A SAFARI 26000 IS 799.95 QUARTERS. PLEASE DON\'T ASK HOW TO PAY THE .95.', 'IT HAS OVER 26000 GAMES! WELL, IT WILL. EVERYONE IS MAKING ONE.', 'A NEW GAME CAME IN TODAY. IT\'S FROM THE DOG FOOD PEOPLE.', 'VIDEO GAMES! I\'LL NEVER HAVE TO SELL ANYTHING ELSE!'],
      ['I USED TO SELL HATS. THEN I PLAYED A GAME ABOUT A SQUARE, AND FORGOT TO GO HOME.', 'I SOLD THE HATS.']),
    bargains: seller(['EVERY GAME IS 20 QUARTERS! OR 5. OR MAKE ME AN OFFER. ANYONE?', 'I TRIED TO SEND THEM BACK. THE PEOPLE WHO MADE THEM ARE GONE.', 'I SAID I WANTED LOTS OF GAMES. I SHOULD HAVE SAID GOOD ONES.', 'DO YOU KNOW ANYONE WHO NEEDS A LOT OF SQUARES?'],
      ['TWO YEARS AGO THERE WAS A LINE OUT THE DOOR. NOW THERE\'S A LINE OF BINS.', 'PEOPLE WILL COME BACK. I HOPE THEY TELL ME WHEN.']),
  };

  // ---- the Safari 26000. the box has a lion on it. the game has a square ----
  const lion = (p, w, h) => {                        // the painting, any size from 12 or so
    const cx = w / 2, cy = h * 0.52, q = Math.min(w, h) * 0.4, dot = (c, x, y, k) => { for (let j = -k; j <= k; j++) { const i = Math.sqrt(k * k - j * j); r(p, c, Math.round(x - i), Math.round(y + j), Math.max(1, Math.round(i * 2)), 1); } };
    r(p, '#f0a040', 0, 0, w, h); r(p, '#ffcf5a', 0, h * 0.3 | 0, w, h * 0.2 | 0); r(p, '#2f7a48', 0, h * 0.62 | 0, w, h);
    for (let i = 0; i < w; i += 4) r(p, '#1f5a38', i, (h * 0.62 | 0) - 2 - i * 7 % 5, 2, 6);
    dot('#7a3a18', cx, cy, q); dot('#a8541c', cx, cy, q * 0.84); dot('#f0b048', cx, cy, q * 0.58);
    if (q < 8) { r(p, INK, cx - 2 | 0, cy - 1 | 0, 1, 1); r(p, INK, cx + 1 | 0, cy - 1 | 0, 1, 1); return; }
    for (const s of [-1, 1]) { r(p, '#ffffff', Math.round(cx + s * q * 0.26) - 1, Math.round(cy - q * 0.2), 3, 2); r(p, INK, Math.round(cx + s * q * 0.26), Math.round(cy - q * 0.2), 1, 2); }
    r(p, '#7a3a18', Math.round(cx) - 1, Math.round(cy), 3, 2); const m = Math.round(q * 0.3); r(p, '#7a1c18', Math.round(cx) - m, Math.round(cy + q * 0.2), m * 2 + 1, Math.round(q * 0.28)); r(p, '#ffffff', Math.round(cx) - m, Math.round(cy + q * 0.2), 2, 2); r(p, '#ffffff', Math.round(cx) + m - 1, Math.round(cy + q * 0.2), 2, 2);
  };
  const WOOD = { top: '#a87040', x: '#5a3820', y: '#7a4c2a' }, LABELS = ['#d8483c', '#38b8b8', '#ffcf5a', '#7a5ad8', '#48b068', '#f08040'];
  const lions = solid(7, 0, 4, 1, 66, g => {         // machines in their boxes
    box(g, 7, 0.05, 11, 0.95, 0, 4, WOOD);
    for (const z of [4, 22, 40]) { if (z > 4) box(g, 7, 0.05, 11, 0.9, z - 2, z, WOOD); for (let x = 7; x < 11; x++) box(g, x + 0.06, 0.2, x + 0.94, 0.8, z, z + 14, { top: '#3a2a20', x: '#2a1c14', y: (p, w, h) => { r(p, '#101018', 0, 0, w, h); const c = makeCanvas(w - 2, h - 2); lion(c.getContext('2d'), w - 2, h - 2); p.drawImage(c, 1, 1); } }); }
    box(g, 7, 0.05, 11, 0.9, 58, 60, WOOD);
  });
  const tv = solid(2, 0, 2, 1, 56, g => {            // the best game there is for it
    box(g, 2.1, 0.1, 3.9, 0.9, 0, 16, WOOD);
    box(g, 2.2, 0.1, 3.8, 0.8, 16, 42, { top: '#a87040', x: '#5a3820', y(p, w, h) { r(p, '#8a5a34', 0, 0, w, h); r(p, '#101018', 2, 2, w - 9, h - 4); r(p, '#1c2a4a', 3, 3, w - 11, h - 6); r(p, '#f08040', 7, h / 2 | 0, 4, 4); r(p, '#48b068', 3, h - 6, w - 11, 3); r(p, '#c8b890', w - 5, 5, 3, 3); r(p, '#c8b890', w - 5, 11, 3, 3); } });
  });
  const shown = solid(4, 5, 1, 1, 44, g => {
    box(g, 4.1, 5.15, 4.9, 5.85, 0, 18, { ...WHITE, y(p, w, h) { r(p, '#d4d8e4', 0, 0, w, h); r(p, '#d8283c', 0, 2, w, 15); String(SAFARI).split('.').forEach((n, i) => Font.draw(p, (i ? '.' : '') + n, w / 2, 3 + i * 7, '#ffffff', 1, 0.5)); } });
    box(g, 4.02, 5.05, 4.98, 5.95, 18, 20, WHITE); Consoles.safari.draw(g, 4, 5, 20);
  });
  // A bin of cartridges, wide tiles long. each has been marked down as often as there are prices
  const bin = (x, y, wide, heap, prices) => solid(x, y, wide, 1, 44, g => {
    box(g, x + 0.05, y + 0.1, x + wide - 0.05, y + 0.9, 0, 15, { top: '#101018', x: '#8a2f2a', y(p, w, h) {
      r(p, '#d8483c', 0, 0, w, h); r(p, '#ff8a7a', 0, 0, w, 1);
      prices.forEach((much, i) => { const k = Math.min(24, Math.floor((w - 2) / prices.length)), left = Math.round(w / 2 - (prices.length * k) / 2) + i * k, last = i === prices.length - 1; r(p, last ? '#ffcf5a' : '#f4f1e4', left + 1, 4, k - 2, 9); Font.draw(p, '' + much, left + k / 2, 6, last ? '#c8283c' : '#8a8494', 1, 0.5); if (!last) r(p, '#c8283c', left + 2, 8, k - 4, 1); });
    } });
    for (let j = 0; j < heap; j++) for (let i = 0; i < wide * 4 - j * 2; i++) {      // in rows, each higher and shorter than the last
      const n = i * 7 + j * 5, cx = x + 0.12 + j * 0.25 + i * 0.235, cy = y + 0.25 + n % 3 * 0.13, z = 13 + j * 5 + n % 4;
      box(g, cx, cy, cx + 0.2, cy + 0.34, z, z + 7, { top: '#34343f', x: '#101018', y(p, w, h) { r(p, '#23232e', 0, 0, w, h); r(p, LABELS[n % LABELS.length], 0, 1, w, 3); } });
    }
  });

  const ground = old => g => {
    for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) flat(g, x, y, x + 1, y + 1, 0, (x + y) % 2 ? '#e4e6ee' : '#c4c8d8');
    const wall = (p, w, h) => {
      r(p, '#4a62b8', 0, 0, w, h); for (let i = 0; i < w; i += 8) r(p, '#5670c8', i, 0, 1, h); for (let j = 4; j < h; j += 8) r(p, '#5670c8', 0, j, w, 1);
      r(p, '#ffcf5a', 0, 6, w, 3); r(p, '#d8483c', 0, 10, w, 3); r(p, '#f4f1e4', 0, h - 5, w, 5);
    };
    faceY(g, 0, W, 0, 0, WALL, wall); faceX(g, 0, 0, D, 0, WALL, (p, w, h) => { wall(p, w, h); r(p, 'rgba(20,20,60,.2)', 0, 0, w, h); });
    flat(g, -0.25, -0.25, W, 0, WALL, '#1c2a62'); flat(g, -0.25, -0.25, 0, D, WALL, '#1c2a62'); faceY(g, 0, W, D, -8, 8, '#1c2a62'); faceX(g, W, 0, D, -8, 8, '#141e4a');
    faceX(g, 0, 6.6, 9.4, 46, 22, (p, w, h) => { r(p, '#101018', 0, 0, w, h); r(p, '#ffcf5a', 1, 1, w - 2, h - 2); Font.draw(p, 'NO', w / 2, 4, '#c8283c', 1, 0.5); Font.draw(p, 'REFUNDS', w / 2, 12, '#c8283c', 1, 0.5); });
    if (old) faceY(g, 4.1, 6.2, 0, 26, 46, (p, w, h) => { r(p, INK, 0, 0, w, h); const c = makeCanvas(w - 2, h - 12); lion(c.getContext('2d'), w - 2, h - 12); p.drawImage(c, 1, 1); r(p, '#ffcf5a', 1, h - 10, w - 2, 9); Font.draw(p, 'SAFARI', w / 2, h - 8, '#7a1c18', 1, 0.5); });
    flat(g, W - 1, EXIT_Y, W, EXIT_Y + 1, 0, '#8a2f2a'); flat(g, W - 0.9, EXIT_Y + 0.1, W - 0.1, EXIT_Y + 0.9, 0, '#d8483c');
  };
  const room = { w: W, d: D, pad: 1, back: '#101428', still: true, indoors: true, exits: [{ x: W, y: EXIT_Y, dir: 0, to: 'mainStreet', at: [4, 10, 0] }] };
  const talk = who => [7, 8, 9].map(y => ({ x: 1, y, dir: 2, top: 60, label: 'TALK', act: place => place.talkTo(who) }));

  function old(stock) {
    const poor = stock === 'bargains', bins = poor ? [[7, 5, 3, 3, [140, 60, 20]], [5, 8, 4, 3, [140, 60, 20, 5]]] : [[7, 5, 3, 1, [140]]];
    const WORDS = poor ? ['A HEAP OF GAMES. EVERY PRICE HAS ANOTHER PRICE STUCK ON TOP.', 'GAMES, AND MORE GAMES. NINE OF THEM ARE ABOUT THE SAME SQUARE.'] : ['GAMES FOR THE SAFARI 26000, 140 QUARTERS EACH. EVERY BOX HAS A BEAUTIFUL PAINTING. NONE OF THEM HAS A PICTURE OF THE GAME.'];
    return {
      ...room, ground: ground(true), solids: [lions, tv, shown, counter, behind, ...bins.map(b => bin(...b))],
      things: [
        ...[7, 8, 9, 10].map(x => ({ x, y: 0, dir: 3, top: 70, label: 'BUY', act: buy('A SAFARI 26000', SAFARI) })), { x: 4, y: 5, top: 44, label: 'BUY', act: buy('A SAFARI 26000', SAFARI) },
        ...[2, 3].map(x => ({ x, y: 0, dir: 3, top: 50, label: 'LOOK', act: say('"FACE THE KING OF BEASTS!" SAYS THE BOX. YOU ARE THE ORANGE SQUARE. MAYBE THE LION IS THE GREEN PART.') })),
        ...[5, 6].map(x => ({ x, y: -1, dir: 3, top: 60, label: 'LOOK', act: say('A POSTER OF A LION. "SAFARI 26000: THE VIDEO GAME! OVER 26000 GAMES!"') })),
        ...bins.flatMap(([x, y, wide], n) => Array.from({ length: wide }, (_, i) => ({ x: x + i, y, top: 46, label: 'LOOK', act: say(WORDS[n]) }))),
        ...talk(before[stock]),
      ],
      staff: [before[stock]],
      browse: [[2, 1, 3], [3, 1, 3], [7, 1, 3], [9, 1, 3], [4, 6, 3], [5, 5, 2], [7, 6, 3], [8, 6, 3], [9, 6, 3], [2, 8, 2], ...(poor ? [[6, 9, 3], [8, 9, 3]] : [])],
    };
  }
  Places.gameStore = Place(({ stock }) => (before[stock] ? old(stock) : {
    ...room, ground: ground(false),
    solids: [...set.solids, shelf, pyramid, stand, allin, rack, counter, behind],
    things: [
      ...set.things,
      ...[7, 8, 9, 10].map(x => ({ x, y: 0, dir: 3, top: 70, label: 'BUY', act: buy('A MASTER PLAN', PRICE) })), ...[7, 8, 9].map(x => ({ x, y: 5, top: 54, label: 'LOOK', act: say('A STACK OF PLAIN, CREAM COLORED BOXES. "THE ALLIN AV! DEFINITELY A VCR."') })),
      { x: 4, y: 7, top: 50, label: 'BUY', act: buy('AN ALLIN 01', ALLIN) }, { x: 5, y: 7, top: 58, label: 'LOOK', act: say('THE ROBOT PART. IT\'S TURNING ITS HEAD TO LOOK AT YOU. IT SHOULD BE DONE BY NEXT YEAR.') },
      { x: 4, y: 5, top: 44, label: 'BUY', act: buy('A MASTER PLAN', PRICE) },
      ...[3, 4].map(y => ({ x: 0, y, dir: 2, top: 60, label: 'READ', act: () => Magazine.open() })),
      ...talk(ROY),
    ],
    staff: [ROY],
    browse: [[1, 2, 3], [4, 2, 3], [7, 1, 3], [9, 1, 3], [10, 1, 3], [4, 6, 3], [5, 5, 2], [8, 6, 3], [9, 6, 3], [1, 3, 2], [2, 8, 2], [4, 8, 3], [5, 8, 3]],
  }), () => ({ stock: Today.world.buildings.gameStore.stock }));
})();
