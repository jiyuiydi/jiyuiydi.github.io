'use strict';
// An arcade cabinet as it stands in a room. It takes up two tiles: against the wall, and the one in front of that.
// Its look comes from an art object, painted head-on:
//   trim, dark          the edge color, and the color of its flat tops
//   side(p, w, h)       28 x 57, the front of the cabinet toward the left. cut to the cabinet's outline afterwards
//   front(p, w, h)      16 x 23, below the controls
//   sign(p, w, h)       16 x 11, the lit sign on top
//   screen(p, w, h, n)  16 x 19. n is 0 or 1, for blinking
//   desk, closeup       optional, for desk.js and cabinet.js
const Machine = (() => {
  const { at, flat, faceX, faceY, solid } = Iso;
  const DEEP = 28, TALL = 57, BACK = 0.125;
  const OUTLINE = [[0, 23, 24], [23, 27, 28], [27, 46, 16], [46, 57, 20]];        // from this height, to this height, how deep

  function build(x, y, dir, art, blink) {     // dir: 1 faces +y, 0 faces +x
    const px = u => BACK + u / 16;
    const front = (g, u, z, h, paint) => dir ? faceY(g, x, x + 1, y + px(u), z, h, paint) : faceX(g, x + px(u), y, y + 1, z, h, paint);
    const top = (g, u0, u1, z, color) => dir ? flat(g, x, y + px(u0), x + 1, y + px(u1), z, color) : flat(g, x + px(u0), y, x + px(u1), y + 1, z, color);
    const side = (p, w, h) => {
      p.save();
      if (!dir) { p.translate(w, 0); p.scale(-1, 1); }
      art.side(p, w, h);
      for (const [z0, z1, deep] of OUTLINE) {
        p.fillStyle = art.trim; p.fillRect(w - deep, h - z1, 1, z1 - z0);
        p.clearRect(0, h - z1, w - deep, z1 - z0);
      }
      p.fillStyle = art.trim; p.fillRect(w - 20, 0, 20, 1); p.fillRect(0, h - 27, 12, 1);
      p.restore();
    };
    return solid(x, y, dir ? 1 : 2, dir ? 2 : 1, TALL, g => {
      front(g, 16, 27, 19, (p, w, h) => {
        p.fillStyle = '#15131f'; p.fillRect(0, 0, w, h);
        art.screen(p, w, h, blink);
      });
      front(g, 20, 46, 11, art.sign);
      top(g, 0, 20, TALL, art.dark);
      front(g, 24, 0, 23, art.front);
      front(g, 28, 23, 4, art.trim);
      top(g, 16, 28, 27, art.dark);
      const spot = (a, u) => (dir ? at(x + a, y + px(u), 27) : at(x + px(u), y + 1 - a, 27)).map(Math.round);
      const [sx, sy] = spot(0.28, 23), [bx, by] = spot(0.62, 23), [cx, cy] = spot(0.84, 23);
      g.fillStyle = '#101018'; g.fillRect(sx, sy - 5, 1, 5); g.fillStyle = '#ffcf5a'; g.fillRect(sx - 1, sy - 7, 3, 3);
      g.fillStyle = '#ff7a6a'; g.fillRect(bx - 1, by - 1, 3, 2); g.fillStyle = '#ffcf5a'; g.fillRect(cx - 1, cy - 1, 3, 2);
      if (dir) faceX(g, x + 1, y + BACK, y + px(DEEP), 0, TALL, side); else faceY(g, x + BACK, x + px(DEEP), y + 1, 0, TALL, side);
    });
  }

  // Bits of light thrown out over the top. t runs from 0 to 1
  function sparks(g, x, y, power, t) {
    for (let i = 0; i < power * 16; i++) {
      const a = i * 2.4, fast = 0.5 + i * 0.37 % 0.5, size = t < 0.6 ? 2 : 1;
      g.fillStyle = ['#ffe04a', '#ffffff', '#5ff0e0', '#ff5fa2'][i % 4];
      if (t < fast) g.fillRect(Math.round(x + Math.cos(a) * 26 * fast * t * (0.6 + power)), Math.round(y - 46 * fast * t * (0.6 + power) + 34 * t * t + Math.sin(a) * 6 * t), size, size);
    }
  }

  // A machine without a game of its own yet: plain stripes, and one of a few made-up screens
  function blank(trim, dark, body, stripe, kind) {
    const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); };
    return {
      trim, dark,
      side(p, w, h) { r(p, body, 0, 0, w, h); p.fillStyle = stripe; for (let j = 0; j < h; j++) p.fillRect(4 + (j >> 1), j, 5, 1); r(p, dark, 0, h - 3, w, 3); },
      front(p, w, h) { r(p, body, 0, 0, w, h); r(p, dark, 4, 7, 8, 11); r(p, '#ffcf5a', 6, 9, 1, 3); r(p, '#ffcf5a', 9, 9, 1, 3); r(p, dark, 0, h - 3, w, 3); },
      sign(p, w, h) { r(p, '#efe6cf', 0, 0, w, h); r(p, stripe, 2, 3, w - 4, 2); r(p, trim, 2, 6, w - 7, 2); },
      screen(p, w, h, n) {
        r(p, '#101830', 2, 3, 12, 14);
        if (kind === 0) { r(p, '#fff', 3, 6 + n * 2, 1, 4); r(p, '#fff', 12, 9 - n * 2, 1, 4); r(p, '#ffe04a', 6 + n * 3, 9, 2, 2); }
        if (kind === 1) { for (let i = 0; i < 3; i++) r(p, '#6fe06a', 3 + i * 4 + n, 5, 2, 2); r(p, '#ff6a6a', 5 + n * 3, 14, 3, 2); r(p, '#fff', 6 + n * 3, 11 - n * 2, 1, 2); }
        if (kind === 2) { r(p, '#5ad0ff', 3, 13, 6, 3); r(p, '#ffb040', 9, 11, 4, 5); r(p, '#ff5fa2', 6, 5 + n * 3, 3, 3); }
      },
    };
  }
  return { build, blank, sparks };
})();
