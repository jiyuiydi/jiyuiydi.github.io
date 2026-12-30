'use strict';
// Game machines for the living room. Each is a thing of its own, apart from the TV it's plugged into, so it can be put down in any room that has one.
//   Consoles[id] = { name, a, tall, draw(g, x, y, z, color), closeup }   a: the name with A or AN. color: optional, that of the cartridge in it. closeup: the TV and its controller, for Cabinet.open(). x, y: the back corner of the tile it's on. z: how high up it stands. tall: how high it is itself
const Consoles = (() => {
  const { at, flat, box } = Iso, r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(Math.round(x), Math.round(y), w, h); };
  const disc = (g, c, x, y, q) => { for (let j = -q; j <= q; j++) { const k = Math.round(Math.sqrt(q * q - j * j)); r(g, c, x - k, y + j, k * 2 + 1, 1); } };
  const wood = (g, x, y, w, h) => { r(g, '#7a4c2a', x, y, w, h); for (let j = 2; j < h; j += 5) r(g, j % 2 ? '#8a5a34' : '#6a4024', x, y + j, w, 1); };
  // What every closeup has: somebody's TV, and a controller with a cross on the left and two round buttons. marks: what's printed on those. cross, lit: the cross's color, and that of the part being pressed
  const living = {
    edge: '#4e2e1a', ink: '#f4f1e4',
    sign(g, x, y, w, h) { wood(g, x, y, w, h + 2); r(g, '#4e2e1a', x + w / 2 - 40, y + 5, 80, 13); r(g, '#c8b890', x + w / 2 - 39, y + 6, 78, 11); Font.draw(g, 'FAMILY TV', x + w / 2, y + 9, '#4e2e1a', 1, 0.5); },
    bezel(g, x, y, w, h) { wood(g, x, y, w, h); r(g, '#1a1820', x + 9, y + 1, w - 18, h - 2); },
    steer: (dx, dy) => (Math.hypot(dx, dy) < 6 ? [0, 0] : Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]),
  };
  const controls = (marks, cross, lit) => (g, s, pad, words) => {
    const { x, y } = s.stick, q = Math.min(30, Math.floor(s.panel / 2) - 6), n = Math.round(q * 0.3);
    r(g, '#101018', x - q - 2, y - n - 2, q * 2 + 4, n * 2 + 4); r(g, '#101018', x - n - 2, y - q - 2, n * 2 + 4, q * 2 + 4);
    r(g, cross, x - q, y - n, q * 2, n * 2); r(g, cross, x - n, y - q, n * 2, q * 2);
    if (pad.x) r(g, lit, pad.x < 0 ? x - q : x + n, y - n, q - n, n * 2);
    if (pad.y) r(g, lit, x - n, pad.y < 0 ? y - q : y + n, n * 2, q - n);
    for (const name of ['fire', 'action']) {
      const b = s[name], down = pad[name] ? 0 : 3, by = s.stick.y;
      disc(g, '#101018', b.x, by, s.r); disc(g, '#7a1c18', b.x, by, s.r - 2); disc(g, '#d8483c', b.x, by - down, s.r - 3);
      const number = marks[name]; Font.draw(g, number, b.x + 1, by - down - (Input.touch ? 4 : 8), '#ffffff', 2, 0.5);
      if (!Input.touch) Font.draw(g, Input.name(name), b.x + 1, by - down + 5, '#ffc0b0', 1, 0.5);
      if (words[name] !== number && s.panel >= 64) Font.draw(g, words[name], b.x, by + s.r + 5, '#f4f1e4', 1, 0.5);
    }
  };
  const rug = (g, x, y, w, h) => { r(g, '#a84a44', x - 4, y, w + 8, h + 4); for (let j = 4; j < h; j += 8) for (let i = j % 16 ? 6 : 0; i < w; i += 12) r(g, '#8a3a3a', x + i, y + j, 4, 2); };
  return {
    safari: {                                        // from before the crash. only CKH's dad still has one, in the garage
      name: 'SAFARI 26000', a: 'A SAFARI 26000', tall: 9,
      draw(g, x, y, z) {
        box(g, x + 0.04, y + 0.1, x + 0.96, y + 0.84, z, z + 6, { top: '#23232e', x: '#5a3820', y(p, w, h) { wood(p, 0, 0, w, h); r(p, '#101018', 0, 0, w, 1); } });
        for (let i = 0; i < 5; i++) flat(g, x + 0.1, y + 0.5 + i * 0.07, x + 0.9, y + 0.53 + i * 0.07, z + 6, '#101018');
        box(g, x + 0.04, y + 0.1, x + 0.96, y + 0.42, z + 6, z + 9, { top: '#34343f', x: '#101018', y: '#1a1a24' });
        flat(g, x + 0.34, y + 0.18, x + 0.66, y + 0.32, z + 9, '#060608');
        for (const i of [0.12, 0.24, 0.76, 0.88]) { const [sx, sy] = at(x + i, y + 0.26, z + 9); r(g, '#e4e8f4', sx, sy - 3, 1, 4); }      // the switches
      },
      closeup: {                                     // a joystick, and one red button. either of our two buttons pushes it
        edge: living.edge, ink: living.ink, sign: living.sign, bezel: living.bezel,
        panel(g, x, y, w, h) {
          rug(g, x, y, w, h);
          const mid = y + Math.floor(Math.min(120, h) / 2), tall = Math.min(108, h - 4), top = mid - tall / 2;
          r(g, '#060608', x + 14, top, w - 28, tall); r(g, '#23232e', x + 15, top + 1, w - 30, tall - 2); r(g, '#3a3a48', x + 15, top + 1, w - 30, 2); r(g, '#ff8a3a', x + 20, top + 6, w - 40, 1); r(g, '#ff8a3a', x + 20, top + tall - 8, w - 40, 1);
          if (tall > 60) Font.draw(g, 'SAFARI 26000', x + w / 2, top + tall - 18, '#ff8a3a', 1, 0.5);
        },
        controls(g, s, pad, words) {
          const { stick } = s, q = Math.min(24, Math.floor(s.panel / 2) - 6), bx = stick.x + pad.x * 8, by = stick.y - 6 + pad.y * 6, x = Math.round((s.fire.x + s.action.x) / 2), y = stick.y - 4, down = pad.action || pad.fire ? 0 : 3;
          disc(g, '#060608', stick.x, stick.y, q); disc(g, '#34343f', stick.x, stick.y, q - 2); disc(g, '#1a1a24', stick.x, stick.y, q - 7);
          for (let i = 0; i <= 8; i++) r(g, '#101018', stick.x + (bx - stick.x) * i / 8 - 5, stick.y + (by - stick.y) * i / 8 - 5, 11, 11);
          disc(g, '#060608', bx, by, 10); disc(g, '#3a3a48', bx, by - 1, 8); disc(g, '#6a6a7c', bx - 3, by - 4, 2);
          disc(g, '#060608', x, y, s.r); disc(g, '#7a1c18', x, y, s.r - 2); disc(g, '#e04a3c', x, y - down, s.r - 3); disc(g, '#ff9a8a', x - 6, y - down - 6, 2);
          if (!Input.touch) Font.draw(g, Input.name('action'), x + 1, y - down - 2, '#ffffff', 1, 0.5); else Font.draw(g, words.action || '', x, y - down - 2, '#ffffff', 1, 0.5);
        },
      },
    },
    'master-plan': {
      name: 'MASTER PLAN', a: 'A MASTER PLAN', tall: 7,
      draw(g, x, y, z, color) {
        box(g, x + 0.06, y + 0.14, x + 0.94, y + 0.8, z, z + 6, {
          top: '#34343f', x: '#101018',
          y(p, w, h) { r(p, '#1a1a24', 0, 0, w, h); r(p, '#d8483c', 0, 1, w, 1); r(p, '#8a8698', 2, 3, 3, 2); r(p, '#8a8698', 7, 3, 3, 2); r(p, '#ff5a4a', w - 4, 3, 2, 2); },      // two sockets, and the light
        });
        flat(g, x + 0.1, y + 0.6, x + 0.9, y + 0.74, z + 6, '#d8483c'); flat(g, x + 0.14, y + 0.2, x + 0.86, y + 0.52, z + 6, '#23232e'); flat(g, x + 0.3, y + 0.3, x + 0.7, y + 0.42, z + 6, '#060608');      // the stripe, and where a game would go
        const [cx, cy] = at(x + 0.22, y + 0.66, z + 6); r(g, '#f4f1e4', cx - 1, cy, 3, 1);
        if (color) box(g, x + 0.3, y + 0.28, x + 0.72, y + 0.44, z + 6, z + 15, { top: '#4a4a58', x: '#101018', y(p, w, h) { r(p, '#2c2c38', 0, 0, w, h); r(p, '#f4f1e4', 1, 2, w - 2, 5); r(p, color, 2, 3, w - 4, 3); } });
      },
      closeup: {
        ...living,
        panel(g, x, y, w, h) {                           // the controller, lying on the rug
          const mid = y + Math.floor(Math.min(120, h) / 2), tall = Math.min(100, h - 6);
          rug(g, x, y, w, h);
          r(g, '#101018', x + 6, mid - tall / 2, w - 12, tall); r(g, '#2c2c38', x + 7, mid - tall / 2 + 1, w - 14, tall - 2); r(g, '#4a4a58', x + 7, mid - tall / 2 + 1, w - 14, 1);
          r(g, '#c03a2a', x + 108, mid - tall / 2 + 1, 2, tall - 2);
          if (tall > 60) { Font.draw(g, 'MASTER', x + 134, mid - 7, '#f4f1e4', 1, 0.5); Font.draw(g, 'PLAN', x + 134, mid + 2, '#ff7a6a', 1, 0.5); }
        },
        controls: controls({ fire: '1', action: '2' }, '#6a6a7c', '#c4c4d8'),
      },
    },
    allin: {                                         // it would like to be taken for a VCR. the game goes in behind the door in front
      name: 'ALLIN 01', a: 'AN ALLIN 01', tall: 11,
      draw(g, x, y, z, color) {
        box(g, x + 0.05, y + 0.1, x + 0.95, y + 0.84, z, z + 11, {
          top: '#dcd8d0', x: '#8a868c',
          y(p, w, h) {
            r(p, '#c4c0ba', 0, 0, w, h); r(p, '#f0ece4', 0, 0, w, 1); r(p, '#5a5860', 0, h - 4, w, 4); r(p, '#3a3840', 0, h - 4, w, 1);
            r(p, '#8a868c', 1, 2, w - 5, 5); r(p, color ? '#101018' : '#dcd8d0', 2, 2, w - 7, 4); if (color) r(p, color, 3, 4, w - 9, 2);
            r(p, '#ff3a2a', 1, h - 2, 2, 1); r(p, '#c4c0ba', 5, h - 2, 3, 1); r(p, '#c4c0ba', 9, h - 2, 3, 1);
          },
        });
        for (let i = 0; i < 4; i++) flat(g, x + 0.62, y + 0.2 + i * 0.13, x + 0.88, y + 0.25 + i * 0.13, z + 11, '#a8a49e');
      },
      closeup: {
        ...living,
        panel(g, x, y, w, h) {                       // a gray brick, with corners
          rug(g, x, y, w, h);
          const mid = y + Math.floor(Math.min(120, h) / 2), tall = Math.min(100, h - 6), top = mid - tall / 2;
          r(g, '#101018', x + 6, top, w - 12, tall); r(g, '#c4c0ba', x + 7, top + 1, w - 14, tall - 2); r(g, '#f0ece4', x + 7, top + 1, w - 14, 1); r(g, '#8a868c', x + 7, top + tall - 3, w - 14, 2);
          r(g, '#23222a', x + 12, top + 8, w - 24, tall - 17);
          for (let j = 14; j < tall - 16; j += 11) r(g, '#8a868c', x + 112, top + j, 44, 7);
          if (tall > 60) { r(g, '#23222a', x + 112, mid - 6, 44, 11); Font.draw(g, 'ALLIN 01', x + 134, mid - 3, '#ff5a4a', 1, 0.5); }
        },
        controls: controls({ fire: 'B', action: 'A' }, '#4a4852', '#a8a4b0'),
      },
    },
  };
})();
