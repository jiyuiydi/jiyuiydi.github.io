'use strict';
// Game machines for the living room. Each is a thing of its own, apart from the TV it's plugged into, so it can be put down in any room that has one.
//   Consoles[id] = { name, tall, draw(g, x, y, z) }   x, y: the back corner of the tile it's on. z: how high up it stands. tall: how high it is itself
const Consoles = (() => {
  const { at, flat, box } = Iso, r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(Math.round(x), Math.round(y), w, h); };
  return {
    'master-plan': {
      name: 'MASTER PLAN', tall: 7,
      draw(g, x, y, z) {
        box(g, x + 0.06, y + 0.14, x + 0.94, y + 0.8, z, z + 6, {
          top: '#34343f', x: '#101018',
          y(p, w, h) { r(p, '#1a1a24', 0, 0, w, h); r(p, '#d8483c', 0, 1, w, 1); r(p, '#8a8698', 2, 3, 3, 2); r(p, '#8a8698', 7, 3, 3, 2); r(p, '#ff5a4a', w - 4, 3, 2, 2); },      // two sockets, and the light
        });
        flat(g, x + 0.1, y + 0.6, x + 0.9, y + 0.74, z + 6, '#d8483c'); flat(g, x + 0.14, y + 0.2, x + 0.86, y + 0.52, z + 6, '#23232e'); flat(g, x + 0.3, y + 0.3, x + 0.7, y + 0.42, z + 6, '#060608');      // the stripe, and where a game would go
        const [cx, cy] = at(x + 0.22, y + 0.66, z + 6); r(g, '#f4f1e4', cx - 1, cy, 3, 1);
      },
    },
  };
})();
