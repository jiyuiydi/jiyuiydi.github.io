'use strict';
// Game machines for the living room. Each is a thing of its own, apart from the TV it's plugged into, so it can be put down in any room that has one.
//   Consoles[id] = { name, tall, draw(g, x, y, z, color), closeup }   color: optional, that of the cartridge in it. closeup: the TV and its controller, for Cabinet.open(). x, y: the back corner of the tile it's on. z: how high up it stands. tall: how high it is itself
const Consoles = (() => {
  const { at, flat, box } = Iso, r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(Math.round(x), Math.round(y), w, h); };
  const disc = (g, c, x, y, q) => { for (let j = -q; j <= q; j++) { const k = Math.round(Math.sqrt(q * q - j * j)); r(g, c, x - k, y + j, k * 2 + 1, 1); } };
  const wood = (g, x, y, w, h) => { r(g, '#7a4c2a', x, y, w, h); for (let j = 2; j < h; j += 5) r(g, j % 2 ? '#8a5a34' : '#6a4024', x, y + j, w, 1); };
  return {
    'master-plan': {
      name: 'MASTER PLAN', tall: 7,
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
        edge: '#4e2e1a', ink: '#f4f1e4',
        sign(g, x, y, w, h) { wood(g, x, y, w, h + 2); r(g, '#4e2e1a', x + w / 2 - 40, y + 5, 80, 13); r(g, '#c8b890', x + w / 2 - 39, y + 6, 78, 11); Font.draw(g, 'FAMILY TV', x + w / 2, y + 9, '#4e2e1a', 1, 0.5); },
        bezel(g, x, y, w, h) { wood(g, x, y, w, h); r(g, '#1a1820', x + 9, y + 1, w - 18, h - 2); },
        panel(g, x, y, w, h) {                           // the controller, lying on the rug
          const mid = y + Math.floor(Math.min(120, h) / 2), tall = Math.min(100, h - 6);
          r(g, '#a84a44', x - 4, y, w + 8, h + 4); for (let j = 4; j < h; j += 8) for (let i = j % 16 ? 6 : 0; i < w; i += 12) r(g, '#8a3a3a', x + i, y + j, 4, 2);
          r(g, '#101018', x + 6, mid - tall / 2, w - 12, tall); r(g, '#2c2c38', x + 7, mid - tall / 2 + 1, w - 14, tall - 2); r(g, '#4a4a58', x + 7, mid - tall / 2 + 1, w - 14, 1);
          r(g, '#c03a2a', x + 108, mid - tall / 2 + 1, 2, tall - 2);
          if (tall > 60) { Font.draw(g, 'MASTER', x + 134, mid - 7, '#f4f1e4', 1, 0.5); Font.draw(g, 'PLAN', x + 134, mid + 2, '#ff7a6a', 1, 0.5); }
        },
        controls(g, s, pad, words) {
          const { x, y } = s.stick, q = Math.min(30, Math.floor(s.panel / 2) - 6), n = Math.round(q * 0.3);
          r(g, '#101018', x - q - 2, y - n - 2, q * 2 + 4, n * 2 + 4); r(g, '#101018', x - n - 2, y - q - 2, n * 2 + 4, q * 2 + 4);
          r(g, '#6a6a7c', x - q, y - n, q * 2, n * 2); r(g, '#6a6a7c', x - n, y - q, n * 2, q * 2);
          if (pad.x) r(g, '#c4c4d8', pad.x < 0 ? x - q : x + n, y - n, q - n, n * 2);
          if (pad.y) r(g, '#c4c4d8', x - n, pad.y < 0 ? y - q : y + n, n * 2, q - n);
          for (const name of ['fire', 'action']) {
            const b = s[name], down = pad[name] ? 0 : 3, by = s.stick.y;
            disc(g, '#101018', b.x, by, s.r); disc(g, '#7a1c18', b.x, by, s.r - 2); disc(g, '#d8483c', b.x, by - down, s.r - 3);
            const number = name === 'fire' ? '1' : '2'; Font.draw(g, number, b.x + 1, by - down - (Input.touch ? 4 : 8), '#ffffff', 2, 0.5);
            if (!Input.touch) Font.draw(g, Input.name(name), b.x + 1, by - down + 5, '#ffc0b0', 1, 0.5);
            if (words[name] !== number && s.panel >= 64) Font.draw(g, words[name], b.x, by + s.r + 5, '#f4f1e4', 1, 0.5);
          }
        },
        steer: (dx, dy) => (Math.hypot(dx, dy) < 6 ? [0, 0] : Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]),
      },
    },
  };
})();
