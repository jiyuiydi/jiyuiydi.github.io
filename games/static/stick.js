'use strict';
// The floating joystick: a finger that drags anywhere a drag wouldn't do anything else. It appears under that finger, follows if the finger goes too far, and
// has 8 directions. A finger that lets go without dragging was only a tap, and never shows one. Cabinets have it (cabinet.js), and so do places you walk around (place.js).
//   const stick = Stick()
//   stick.down(id, x, y, px)   a finger landed. px: how many real pixels wide an art pixel is there, so it's the same size under a thumb everywhere
//   stick.move(id, x, y)       it moved
//   stick.up(id)               it let go. -> [x, y] where it landed, if it was only a tap, or null
//   stick.has(id)              is it this finger's?
//   stick.way                  [x, y], -1 to 1 each, or null while it isn't leaning
//   stick.most                 'x' or 'y', whichever it leans more
//   stick.drop()               never mind
//   stick.draw(g)
const Stick = (() => {
  const WIDE = 40, DEAD = 0.28, EIGHTH = Math.PI / 4, STAY = 0.12;      // WIDE: how far it leans, in the page's pixels. DEAD: how much of that does nothing. STAY: how far past the line between two directions, in radians, it takes to change
  const disc = (g, c, x, y, q) => { g.fillStyle = c; for (let j = -q; j <= q; j++) { const half = Math.round(Math.sqrt(q * q - j * j)); g.fillRect(x - half, y + j, half * 2 + 1, 1); } };
  const hoop = (g, c, x, y, q) => { g.fillStyle = c; for (let j = -q; j <= q; j++) { const out = Math.round(Math.sqrt(q * q - j * j)), k = q - 2, inn = Math.abs(j) > k ? -1 : Math.round(Math.sqrt(k * k - j * j)); if (inn < 0) g.fillRect(x - out, y + j, out * 2 + 1, 1); else { g.fillRect(x - out, y + j, out - inn, 1); g.fillRect(x + inn + 1, y + j, out - inn, 1); } } };

  return () => {
    let it = null;                                   // x, y: the finger. cx, cy: the middle of the stick. from: where the finger landed. leant: it's been dragged, so it isn't a tap. n: which of the 8 directions, clockwise from the right
    const live = () => { if (it && !Input.finger(it.id)) it = null; return it; };      // the finger may have let go while something else was on top
    return {
      down(id, x, y, px) { it = { id, x, y, cx: x, cy: y, from: [x, y], r: Math.max(10, Math.round(WIDE * devicePixelRatio / px)), leant: false, n: null }; },
      has: id => !!it && it.id === id,
      move(id, x, y) {
        if (!it || it.id !== id) return;
        it.x = x; it.y = y;
        const dx = x - it.cx, dy = y - it.cy, far = Math.hypot(dx, dy);
        if (far < it.r * DEAD) { it.n = null; return; }
        it.leant = true;
        const a = Math.atan2(dy, dx), off = it.n === null ? 9 : Math.abs(Math.atan2(Math.sin(a - it.n * EIGHTH), Math.cos(a - it.n * EIGHTH)));
        if (off > EIGHTH / 2 + STAY) it.n = (Math.round(a / EIGHTH) + 8) % 8;
        if (far > it.r) { it.cx = x - dx / far * it.r; it.cy = y - dy / far * it.r; }      // so turning back works right away
      },
      up(id) { if (!it || it.id !== id) return null; const { from, leant } = it; it = null; return leant ? null : from; },
      drop() { it = null; },
      get on() { return !!live(); },
      get way() { return live() && it.n !== null ? [Math.round(Math.cos(it.n * EIGHTH)), Math.round(Math.sin(it.n * EIGHTH))] : null; },
      get most() { return it && Math.abs(it.y - it.cy) > Math.abs(it.x - it.cx) ? 'y' : 'x'; },
      draw(g) {
        if (!live() || !it.leant) return;
        const { r } = it, cx = Math.round(it.cx), cy = Math.round(it.cy), before = g.globalAlpha, knob = Math.round(r * 0.45);
        g.globalAlpha = 0.3; disc(g, '#101018', cx, cy, r);
        g.globalAlpha = 0.5; hoop(g, '#f4f1e4', cx, cy, r);
        for (let i = 0; i < 8; i++) g.fillRect(Math.round(cx + Math.cos(i * EIGHTH) * r * 0.78 - 0.5), Math.round(cy + Math.sin(i * EIGHTH) * r * 0.78 - 0.5), 2, 2);
        const x = Math.round(it.x), y = Math.round(it.y);
        g.globalAlpha = 0.75; disc(g, '#8f2a3e', x, y, knob); disc(g, '#e0455a', x, y - 1, knob - 2);
        g.globalAlpha = before;
      },
    };
  };
})();
