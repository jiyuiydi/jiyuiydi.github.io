'use strict';
// The game studio, at the far end of the main street: one bright room with four PCs. The grown-ups work here, and children don't come in.
// Two of the desks have a game on them to play. On the other two, something is still being made.
(() => {
  const { at, flat, faceX, faceY, box, solid } = Iso;
  const W = 13, D = 11, WALL = 86, EXIT_Y = 5, BOARD_X = 7;      // BOARD_X: the whiteboard's middle
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); }, INK = '#23233a';

  const CODE = ['#7ae08a', '#e8e4d0', '#ffb45a', '#7ab8ff'];
  const code = {                                     // where somebody writes programs
    about: 'A STICKY NOTE ON THE BOX SAYS "IT WORKS! PLEASE DO NOT TOUCH IT, WE HAVE NO IDEA WHY."', spine: '#2c4a7c',
    poster(p, w, h) {
      r(p, INK, 0, 0, w, h); r(p, '#2f5f9e', 1, 1, w - 2, h - 2); for (const [x, y] of [[4, 11], [19, 15], [3, 22], [20, 25], [17, 10]]) r(p, '#e8f0ff', x, y, 1, 1);
      Font.draw(p, 'SHIP', w / 2, 3, '#ffe08a', 1, 0.5);
      r(p, '#f4f1e4', 10, 13, 4, 11); r(p, '#f4f1e4', 11, 11, 2, 2); r(p, '#d84a3c', 11, 10, 2, 2); r(p, '#d84a3c', 8, 20, 2, 5); r(p, '#d84a3c', 14, 20, 2, 5); r(p, '#4a90c8', 11, 15, 2, 2); r(p, '#ffcf5a', 10, 24, 4, 2); r(p, '#ff8a3a', 11, 26, 2, 2);
      Font.draw(p, 'IT', w / 2, h - 7, '#ffe08a', 1, 0.5);
    },
    box(p, w, h) { r(p, '#3a62a4', 0, 0, w, h); r(p, '#f4f1e4', 1, 2, w - 2, 1); r(p, '#f4f1e4', 1, 4, w - 5, 1); r(p, '#ffe45a', 3, 6, 6, 5); r(p, '#b89a20', 4, 7, 4, 1); r(p, '#b89a20', 4, 9, 3, 1); },
    screen(p, w, h, n) { r(p, '#101a30', 0, 0, w, h); [[0, 6], [1, 9], [2, 7], [2, 5], [1, 8]].forEach(([x, k], i) => r(p, CODE[(i * 3 + x) % 4], 1 + x, 1 + i * 2 - (i > 3 ? 1 : 0), k, 1)); if (n) r(p, '#ffffff', 10, 8, 2, 1); },
  };
  const CAT = ['.#...#.', '.##.##.', '#######', '#o###o#', '###p###', '.#####.'];
  const drawing = {                                  // where somebody draws the pictures
    about: 'A STACK OF GRAPH PAPER. IT IS THE SAME CAT, 40 TIMES, AND THE LAST ONE IS REALLY GOOD.', spine: '#7c3a6a',
    poster(p, w, h) {
      r(p, INK, 0, 0, w, h); r(p, '#f4ecd8', 1, 1, w - 2, h - 2);
      ['#d8304a', '#f08a3a', '#f8d84a', '#4ab860', '#3a8ad8', '#8a4ac0'].forEach((c, i) => { r(p, c, 4 + i % 2 * 9, 4 + (i >> 1) * 8, 7, 6); });
      Font.draw(p, 'MORE', w / 2, h - 7, '#5a3a5a', 1, 0.5);
    },
    box(p, w, h) { r(p, '#f4f1e4', 0, 0, w, h); for (let i = 2; i < w; i += 3) r(p, '#c0d4e4', i, 0, 1, h); for (let j = 2; j < h; j += 3) r(p, '#c0d4e4', 0, j, w, 1); r(p, '#e88a3a', 2, 5, 6, 5); r(p, '#e88a3a', 2, 3, 2, 2); r(p, '#e88a3a', 6, 3, 2, 2); r(p, INK, 3, 6, 1, 1); r(p, INK, 6, 6, 1, 1); },
    screen(p, w, h, n) {
      r(p, '#2a2440', 0, 0, w, h); r(p, '#4a4468', 10, 0, 4, h); ['#d8304a', '#f8d84a', '#4ab860', '#3a8ad8'].forEach((c, i) => r(p, c, 11, 1 + i * 2, 2, 1));
      CAT.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') r(p, c === '#' ? '#f0964a' : c === 'o' ? '#1a1428' : '#ff8ab0', 1 + i, 2 + j, 1, 1); }));
      if (n) r(p, '#ffffff', 8, 7, 1, 1);
    },
  };
  const desks = [
    { x: 4, y: 0, dir: 1, game: 'vague', desk: Games.vague.art.desk, popularity: 3 },
    { x: 9, y: 0, dir: 1, desk: code, popularity: 3, look: () => 'LINE 4,012 HAS A MISTAKE IN IT. SO DO THE NEXT 200 LINES, BUT IT IS THE SAME MISTAKE.' },
    { x: 0, y: 3, dir: 0, game: 'start-crap', desk: Games['start-crap'].art.desk, popularity: 3 },
    { x: 0, y: 8, dir: 0, desk: drawing, popularity: 3, look: () => 'SOMEONE IS DRAWING A CAT, ONE PIXEL AT A TIME.' },
  ];
  const set = Stations('studio', desks);

  function ground(g) {
    for (let y = 0; y < D; y++) for (let n = 0; n < 2; n++) {      // floorboards
      flat(g, 0, y + n / 2, W, y + n / 2 + 0.5, 0, ['#c89a68', '#bf9060', '#cda06e', '#c49664'][(y * 2 + n) * 3 % 4]);
      for (let x = (y * 5 + n * 3) % 4 + 1; x < W; x += 4) flat(g, x, y + n / 2, x + 0.06, y + n / 2 + 0.5, 0, '#a27848');
    }
    flat(g, 4, 3, 10, 8, 0, '#2f6470'); flat(g, 4.15, 3.15, 9.85, 7.85, 0, '#e8d8a8'); flat(g, 4.3, 3.3, 9.7, 7.7, 0, '#3f8088');       // the rug
    for (let x = 4; x < 10; x++) for (let y = 3; y < 8; y++) { const [sx, sy] = at(x + 0.5, y + 0.5); r(g, (x + y) % 2 ? '#5aa0a4' : '#357078', sx - 2, sy, 5, 1); r(g, (x + y) % 2 ? '#5aa0a4' : '#357078', sx, sy - 1, 1, 3); }
    const plaster = (p, w, h) => {
      r(p, '#ece0c4', 0, 0, w, h); for (let i = 0; i < w; i += 5) r(p, '#e2d4b4', i, 6 + i * 13 % 40, 2, 1);
      r(p, '#c9785a', 0, h - 26, w, 26); for (let j = h - 26; j < h; j += 4) { r(p, '#a9614a', 0, j, w, 1); for (let i = (j - h) % 8 ? 0 : 4; i < w; i += 8) r(p, '#a9614a', i, j, 1, 4); }      // the same bricks as outside
      r(p, '#f4efe0', 0, h - 28, w, 2); r(p, '#6a4030', 0, h - 4, w, 4);
    };
    faceY(g, 0, W, 0, 0, WALL, plaster);
    faceX(g, 0, 0, D, 0, WALL, (p, w, h) => { plaster(p, w, h); r(p, 'rgba(40,30,70,.16)', 0, 0, w, h); });
    flat(g, -0.25, -0.25, W, 0, WALL, '#8a6a5a'); flat(g, -0.25, -0.25, 0, D, WALL, '#8a6a5a');
    faceX(g, 0, 5.5, 7.5, 34, 38, (p, w, h) => {     // a window, out to the trees behind
      r(p, '#f4efe0', 0, 0, w, h); r(p, '#8cc4e0', 2, 2, w - 4, h - 4); r(p, '#c4e4f0', 4, 5, 9, 2); r(p, '#c4e4f0', 18, 9, 7, 2);
      for (let i = 2; i < w - 2; i++) { const k = 9 + Math.round(Math.sin(i * 0.8) * 2 + Math.sin(i * 0.33) * 3); r(p, '#4a8f4a', i, h - 2 - k, 1, k); r(p, '#62ad58', i, h - 2 - k, 1, 2); }
      r(p, '#f4efe0', w / 2 - 1, 0, 2, h); r(p, '#f4efe0', 0, 17, w, 2); r(p, '#d8ccb0', 0, h - 2, w, 2);
    });
    faceY(g, BOARD_X - 0.75, BOARD_X + 2.25, 0, 33, 40, (p, w, h) => {       // the whiteboard: a hero, a gap to jump, and a flag
      r(p, '#8d8a96', 0, 0, w, h); r(p, '#f8f8f4', 2, 2, w - 4, h - 6); r(p, '#6a6874', 2, h - 3, w - 4, 2); r(p, '#d8304a', 6, h - 4, 5, 1); r(p, '#3a6ad8', 14, h - 4, 5, 1);
      Font.draw(p, 'IDEAS', w / 2, 5, '#d8304a', 1, 0.5);
      r(p, '#3a6ad8', 4, 29, 13, 1); r(p, '#3a6ad8', 27, 25, 17, 1); r(p, '#23233a', 8, 21, 3, 3); r(p, '#23233a', 9, 24, 1, 3); r(p, '#23233a', 8, 27, 1, 2); r(p, '#23233a', 10, 27, 1, 2);
      for (const [x, y] of [[13, 21], [16, 18], [20, 17], [24, 18], [27, 21]]) r(p, '#4ab860', x, y, 1, 1);
      r(p, '#23233a', 38, 15, 1, 10); r(p, '#d8304a', 39, 15, 4, 3); for (let i = 18; i < 27; i += 3) { r(p, '#f08a3a', i, 31, 1, 2); r(p, '#f08a3a', i + 1, 30, 1, 3); }
    });
    faceY(g, 0, W, D, -8, 8, '#8a6a5a'); faceX(g, W, 0, D, -8, 8, '#6a4e44');
    flat(g, W - 1, EXIT_Y, W, EXIT_Y + 1, 0, '#3f6f5a'); flat(g, W - 0.9, EXIT_Y + 0.1, W - 0.1, EXIT_Y + 0.9, 0, '#5a9078');        // doormat
  }

  const table = solid(6, 5, 2, 1, 26, g => {         // pizza again, and mugs
    const [cx, cy] = at(7, 5.5); shadow(g, cx, cy, 20);
    for (const [x, y] of [[6.15, 5.15], [7.7, 5.15], [6.15, 5.75], [7.7, 5.75]]) box(g, x, y, x + 0.15, y + 0.12, 0, 15, { top: '#6a4024', x: '#4e2e1a', y: '#6a4024' });
    box(g, 6.02, 5.02, 7.98, 5.98, 15, 18, { top: '#e0b880', x: '#8a5c34', y: '#a87444' });
    box(g, 6.2, 5.15, 7, 5.85, 18, 20, { top: '#f0e8d8', x: '#b8a890', y: '#d0c4ac' });
    const [px, py] = at(6.6, 5.5, 20); r(g, '#e8a83a', px - 6, py - 2, 12, 5); r(g, '#e8a83a', px - 3, py - 3, 7, 7); for (const [x, y] of [[-4, -1], [1, -2], [3, 1], [-1, 2]]) r(g, '#c83a2a', px + x, py + y, 2, 1); r(g, '#f0e8d8', px + 1, py, 6, 1);
    for (const [x, y, c] of [[7.35, 5.3, '#d8504a'], [7.7, 5.7, '#4a80c0']]) { const [mx, my] = at(x, y, 18); r(g, c, mx - 2, my - 5, 5, 6); r(g, c, mx + 3, my - 4, 2, 1); r(g, c, mx + 4, my - 3, 1, 2); r(g, '#3a2018', mx - 1, my - 5, 3, 1); }
  });
  const plant = (x, y) => solid(x, y, 1, 1, 48, g => {
    const [sx, sy] = at(x + 0.5, y + 0.5); shadow(g, sx, sy, 9);
    for (let j = 0; j < 12; j++) r(g, j < 3 ? '#e08a5a' : '#c06a42', sx - 7 + (j >> 2), sy - 10 + j, 14 - (j >> 2) * 2, 1);
    for (let n = 0; n < 9; n++) { const a = -2.7 + n * 0.29, far = 16 + n * 7 % 11; for (let k = 0; k < far; k++) { const bend = k * k / far * 0.3; r(g, n % 2 ? '#3f8a4a' : '#62ad58', Math.round(sx + Math.cos(a) * k), Math.round(sy - 10 + Math.sin(a) * k * 1.2 + bend), k > far - 4 ? 1 : 3, 2); } }
  });
  const cooler = solid(12, 0, 1, 1, 52, g => {       // water
    box(g, 12.2, 0.2, 12.8, 0.8, 0, 28, { top: '#ffffff', x: '#b0b4bc', y: '#e4e6ea' }); box(g, 12.28, 0.28, 12.72, 0.72, 28, 44, { top: '#c8ecf8', x: '#5aa4cc', y: '#8accec' });
    const [sx, sy] = at(12.4, 0.8, 20); r(g, '#3a80c8', sx - 2, sy, 2, 2); r(g, '#d8504a', sx + 1, sy + 1, 2, 2);
  });

  Places.studio = Place({
    w: W, d: D, pad: 1, back: '#1a1420', still: true, indoors: true, ground, left: () => Cabinet.drop(),
    solids: [...set.solids, table, plant(0, 0), plant(0, 10), cooler],
    moving: set.sparks, machines: set.machines,
    things: [
      ...set.things,
      { x: BOARD_X, y: -1, dir: 3, label: 'LOOK', act: place => place.say('IDEAS FOR THE NEXT GAME: "YOU JUMP OVER A THING." THE WORD "THING" IS UNDERLINED TWICE.') },
      { x: 12, y: 0, dir: 3, label: 'DRINK', act: place => { Sound.tone(300, 520, 0.12, 0.05); place.say('GLUG. NICE AND COLD.'); } },
      { x: 6, y: 5, label: 'LOOK', act: place => place.say('ONE SLICE LEFT. EVERYONE IS BEING VERY POLITE ABOUT IT.') },
      { x: 7, y: 5, label: 'LOOK', act: place => place.say('THE RED MUG SAYS "WORLD\'S OKAYEST BOSS."') },
    ],
    exits: [{ x: W, y: EXIT_Y, dir: 0, to: 'mainStreet', at: [4, 3, 0] }],
  });
})();
