'use strict';
// The other kind of cabinet: a desk with a 1980s PC on it, for the games that were never in arcades. It takes up 2 x 2 tiles and has to
// stand against a wall, because its poster hangs there. The PC is on the far half. On the near half are the game's box, and the poster over it.
// Its look comes from the desk object in a game's art, painted head-on:
//   poster(p, w, h)     24 x 36, and larger for the box in the close-up
//   box(p, w, h)        10 x 13, the front of the box. spine is the color of its side
//   screen(p, w, h, n)  14 x 10. n is 0 or 1, for blinking
//   about               what you notice when you look at the box
//   paper               true for a desk without a PC or a box: a notebook, and a lot of loose papers. then it only needs a poster
const Desk = (() => {
  const { flat, faceX, faceY, solid } = Iso;
  const HIGH = 22, TALL = 84, WOOD = '#a06a3c', LIGHT = '#bc8450', DARK = '#6a4024', BEIGE = '#dcd2b8', PALE = '#f0e8d2', SHADE = '#aea48a', GRAY = '#7c7462';
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); };

  // A game that's being made without a computer: an open notebook with a pencil, drawings all over the desk, and two more taped to the wall
  function papers(front, top, block) {
    const PAPER = '#f8f4e6', EDGE = '#c4bca4', INK = '#5a6494', RED = '#d8483c', GREEN = '#48a058', BLUE = '#4a8ae0';
    const sheet = (a, u, w, d, z, c = PAPER) => { top(a - 0.5, a + w + 0.5, u - 0.5, u + d + 0.5, z, EDGE); top(a, a + w, u, u + d, z, c); };
    const taped = (a, z, w, h, paint) => front(a, a + w, 0, z, h, (p, pw, ph) => { r(p, EDGE, 0, 0, pw, ph); r(p, PAPER, 0, 0, pw - 1, ph - 1); r(p, '#e8d070', (pw >> 1) - 1, 0, 3, 2); paint(p); });
    taped(-1, 58, 8, 12, p => { r(p, GREEN, 1, 9, 5, 1); r(p, RED, 2, 5, 3, 3); r(p, INK, 2, 4, 1, 1); r(p, INK, 4, 4, 1, 1); });      // a monster
    taped(0, 43, 7, 11, p => { r(p, INK, 1, 3, 4, 1); r(p, INK, 1, 3, 1, 5); r(p, INK, 3, 5, 1, 4); r(p, RED, 4, 7, 1, 1); });          // a map
    sheet(2, 2, 8, 7, HIGH); top(3, 9, 3, 4, HIGH, BLUE); top(3, 5, 5, 8, HIGH, GREEN); top(6, 9, 6, 7, HIGH, RED);
    sheet(9, 4, 8, 6, HIGH, '#e8eef8'); for (let u = 5; u < 10; u += 2) top(10, 15, u, u + 0.7, HIGH, INK);
    block(20, 28, 2, 10, HIGH, 26, { top: PAPER, end: EDGE, front(p, w, h) { r(p, PAPER, 0, 0, w, h); for (let j = 1; j < h; j += 2) r(p, EDGE, 0, j, w, 1); } });      // a stack of them
    top(21, 27, 3, 4, 26, INK); top(21, 24, 5, 9, 26, RED); top(25, 27, 5, 7, 26, GREEN);
    sheet(22, 14, 8, 11, HIGH); top(23, 29, 15, 16, HIGH, INK); top(23, 24, 16, 23, HIGH, INK); top(25, 29, 18, 19, HIGH, INK); top(28, 29, 19, 24, HIGH, INK); top(25, 27, 21, 23, HIGH, RED);      // a level
    block(2, 20, 12, 26, HIGH, 23, { top: '#2f5fa8', end: '#1c3a70', front: '#24508a' });                      // the notebook's cover, and its pages
    top(2.7, 10.6, 12.7, 25.3, 23, PAPER); top(11.4, 19.3, 12.7, 25.3, 23, PAPER);
    for (let u = 13; u < 25; u += 2) top(10.4, 11.6, u, u + 0.9, 23, GRAY);                                     // the spiral
    for (let u = 14; u < 25; u += 2) top(3.5, u % 4 ? 9.5 : 7.5, u, u + 0.6, 23, INK);
    top(12.5, 18.3, 14, 19, 23, '#a8d0f0'); top(12.5, 18.3, 18, 19, 23, GREEN); top(14, 15.5, 16, 18, 23, RED); for (let u = 21; u < 25; u += 2) top(12.5, 18, u, u + 0.6, 23, INK);      // how it should look
    block(16.5, 17.5, 20, 26, 23, 24, { top: '#ffcf5a', end: '#b8862e', front: '#e87a8a' });                    // a pencil
  }

  function build(x, y, dir, art, blink) {            // dir: 1 faces +y, 0 faces +x
    return solid(x, y, 2, 2, TALL, g => {
      // Everything is measured in sixteenths of a tile: a along the wall from the far end, u out from the wall, and z up
      const front = (a0, a1, u, z, h, paint) => dir ? faceY(g, x + a0 / 16, x + a1 / 16, y + u / 16, z, h, paint) : faceX(g, x + u / 16, y + a0 / 16, y + a1 / 16, z, h, paint);
      const end = (a, u0, u1, z, h, paint) => dir ? faceX(g, x + a / 16, y + u0 / 16, y + u1 / 16, z, h, paint) : faceY(g, x + u0 / 16, x + u1 / 16, y + a / 16, z, h, paint);
      const top = (a0, a1, u0, u1, z, c) => dir ? flat(g, x + a0 / 16, y + u0 / 16, x + a1 / 16, y + u1 / 16, z, c) : flat(g, x + u0 / 16, y + a0 / 16, x + u1 / 16, y + a1 / 16, z, c);
      const block = (a0, a1, u0, u1, z0, z1, c) => { top(a0, a1, u0, u1, z1, c.top); front(a0, a1, u1, z0, z1 - z0, c.front); end(a1, u0, u1, z0, z1 - z0, c.end); };

      front(8, 32, 0, 47, 36, art.poster);
      block(0, 32, 0, 28, 0, HIGH, {
        top: LIGHT, end: (p, w, h) => { r(p, DARK, 0, 0, w, h); r(p, WOOD, 0, 0, w, 2); },
        front(p, w, h) {                              // room for your knees, and drawers under the near half
          if (!dir) { p.translate(w, 0); p.scale(-1, 1); }
          r(p, WOOD, 0, 0, w, h); r(p, '#241824', 2, 3, 18, h - 3); r(p, '#3a2630', 2, h - 6, 18, 6); r(p, DARK, 0, 2, w, 1);
          for (const j of [4, 10, 16]) { r(p, LIGHT, 21, j, 10, 5); r(p, WOOD, 22, j + 1, 9, 4); r(p, '#f0d070', 25, j + 2, 3, 1); }
        },
      });
      if (art.paper) { papers(front, top, block); return; }
      block(2, 20, 2, 18, HIGH, 28, { top: PALE, end: SHADE, front(p, w, h) { r(p, BEIGE, 0, 0, w, h); r(p, SHADE, 0, h - 1, w, 1); for (const i of [2, 9]) { r(p, '#3a3630', i, 2, 6, 2); r(p, blink ? '#ff5040' : '#7a2a20', i + 5, 3, 1, 1); } } });
      block(2, 20, 4, 16, 28, 44, {
        top: PALE, end: (p, w, h) => { r(p, SHADE, 0, 0, w, h); for (let j = 3; j < 10; j += 2) r(p, GRAY, 3, j, w - 6, 1); },
        front(p, w, h) { r(p, BEIGE, 0, 0, w, h); r(p, '#15131f', 1, 1, 16, 12); const s = makeCanvas(14, 10); art.screen(s.getContext('2d'), 14, 10, blink); p.drawImage(s, 2, 2); r(p, GRAY, 12, 14, 3, 1); r(p, '#48e060', 3, 14, 1, 1); },
      });
      block(2, 20, 20, 26, HIGH, 24, { top: SHADE, end: GRAY, front: BEIGE });
      for (let u = 21; u < 25; u += 2) for (let a = 3; a < 18; a += 3) top(a, a + 2, u, u + 1, 24, PALE);        // keys
      block(20, 30, 4, 8, HIGH, 35, { top: art.spine, end: art.spine, front: art.box });
      top(25, 31, 11, 16, HIGH, '#23233a'); top(27, 29, 11, 13, HIGH, PALE);                                     // a floppy disk
    });
  }

  // For cabinet.js: the monitor, with the keyboard and the box on the desk below it
  const keySize = s => Math.min(22, Math.floor((s.panel - 10) / 2));
  const closeup = art => ({
    edge: SHADE, ink: PALE,
    sign(g, x, y, w, h) {
      r(g, BEIGE, x, y, w, h + 2); r(g, PALE, x, y, w, 2);
      for (let i = 0; i < 9; i++) { r(g, GRAY, x + 18 + i * 8, y + 7, 5, 9); r(g, GRAY, x + w - 23 - i * 8, y + 7, 5, 9); }
      r(g, SHADE, x + w / 2 - 36, y + 6, 72, 12); r(g, '#2c2a36', x + w / 2 - 35, y + 7, 70, 10); Font.draw(g, 'BEIGE 286', x + w / 2, y + 10, PALE, 1, 0.5);
    },
    bezel(g, x, y, w, h) { r(g, BEIGE, x, y, w, h); r(g, SHADE, x + 8, y, w - 16, h); r(g, GRAY, x + 10, y, w - 20, h); r(g, SHADE, x, y + h - 2, w, 2); },
    panel(g, x, y, w, h) {
      const mid = y + Math.floor(Math.min(120, h) / 2);      // level with the keys
      g.save(); g.beginPath(); g.rect(x - 4, y, w + 8, h); g.clip();
      r(g, WOOD, x - 4, y, w + 8, h); for (let j = 3; j < h; j += 9) for (let i = 0; i < 5; i++) r(g, i % 2 ? LIGHT : '#8f5c32', x - 4 + (i * 71 + j * 13) % w, y + j, 34 + i * 7, 1);
      r(g, DARK, x + 11, mid - 44, w - 16, 98); r(g, GRAY, x + 7, mid - 48, w - 14, 98); r(g, BEIGE, x + 8, mid - 47, w - 16, 93); r(g, PALE, x + 8, mid - 47, w - 16, 2);      // the keyboard
      r(g, SHADE, x + 24, mid - 25, 72, 50);          // the arrow keys sit in a hollow
      const from = x + 101, to = x + w - 121, many = Math.floor((to - from) / 12), start = from + Math.floor((to - from - many * 12) / 2);
      if (h <= 76) for (let j = -36; j < 40; j += 12) for (let i = 0; i < many; i++) { r(g, GRAY, start + i * 12, mid + j, 11, 11); r(g, '#cbc1a6', start + i * 12 + 1, mid + j, 9, 8); }       // all the keys nobody needs, where there is no room for the box
      r(g, DARK, x - 4, y, w + 8, 4);                 // the shadow of the monitor
      if (h > 76) { const left = Math.round((from + to) / 2) - 22; r(g, DARK, left + 1, mid - 28, 48, 66); g.save(); g.translate(left, mid - 33); r(g, art.spine, -2, -2, 48, 66); art.poster(g, 44, 62); g.restore(); }
      g.restore();
    },
    // Keys in place of the joystick and the buttons, whichever they're set to. The last two keep their colors, since that's what the games call them by
    controls(g, s, pad, words) {
      const cap = (x, y, wide, tall, down, [edge, side, face, shine], paint) => {
        const left = Math.round(x - wide / 2), up = Math.round(y - tall / 2) + (down ? 2 : 0), high = down ? 2 : 4;
        r(g, edge, left, up + 1, wide, tall - 2 - (down ? 2 : 0)); r(g, edge, left + 1, up, wide - 2, tall - (down ? 2 : 0));
        r(g, side, left + 1, up + 1, wide - 2, tall - 2 - (down ? 2 : 0)); r(g, face, left + 2, up + 1, wide - 4, tall - 3 - high); r(g, shine, left + 3, up + 1, wide - 6, 1);
        paint(left + (wide >> 1), up + 1 + (tall - 3 - high >> 1));
      };
      const size = keySize(s), { x, y } = s.stick, PLAIN = ['#4a4438', SHADE, PALE, '#ffffff'], arrow = [[0, -1], [-1, 0], [0, 1], [1, 0]];
      for (const [dx, dy] of arrow) {
        const way = dx ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down';
        cap(x + dx * (size + 1), y + (dy < 0 ? -0.5 : 0.5) * (size + 1), size, size, dx ? pad.x === dx : pad.y === dy, PLAIN, (cx, cy) => {
          if (!Input.touch && !Input.arrow(way) && Font.width(Input.name(way)) <= size - 3) { Font.draw(g, Input.name(way), cx, cy - 2, '#3a3630', 1, 0.5); return; }      // a name too long for it stays an arrow
          for (let n = 0; n < 4; n++) { const k = n - 2; if (dx) r(g, '#3a3630', cx + (dx < 0 ? k : -k - 1), cy - n, 1, n * 2 + 1); else r(g, '#3a3630', cx - n, cy + (dy < 0 ? k : -k), n * 2 + 1, 1); }
        });
      }
      for (const [name, colors] of [['fire', ['#4a1420', '#a83a40', '#ff7a6a', '#ffc0b0']], ['action', ['#5a3c10', '#b8862e', '#ffcf5a', '#fff0b8']]]) {
        const { x, y } = s[name], word = words[name] || '', wide = s.r * 2 - 2, key = Input.name(name), big = Font.fit(key, wide - 6);
        cap(x, y, wide, wide, pad[name], colors, (cx, cy) => { if (Input.touch) Font.draw(g, word, cx, cy - 2, '#101018', 1, 0.5); else Font.draw(g, key, cx + (big > 1 ? 1 : 0), cy - (big > 1 ? 5 : 2), '#101018', big, 0.5); });
        if (!Input.touch && s.panel >= 64) Font.draw(g, word, x, y + s.r + 3, '#4a4438', 1, 0.5);
      }
    },
    // Which way a finger on the arrow keys is pressing, from the middle of them. The empty corners beside the up key are for going diagonally
    steer(dx, dy, s) {
      const size = keySize(s), x = Math.abs(dx) > size / 2 ? Math.sign(dx) : 0;
      return dy < 0 ? [x, -1] : [x, !x || dy > size + 2 ? 1 : 0];
    },
  });
  return { build, closeup };
})();
