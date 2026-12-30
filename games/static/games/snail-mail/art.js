'use strict';
// Snail Mail, as much of it as the living room needs. The game itself is in the parts, and loads when the game machine is turned on (see cabinet.js).
const SnailMail = { LETTERS: 3 };                    // one for each maze, see LEVELS in maze.js
Games['snail-mail'] = {
  title: 'SNAIL MAIL', real: 'Snail Maze', buttons: { fire: '1', action: '2' },
  parts: ['maze.js', 'snail-mail.js'], space: SnailMail,
};
// GOAT has it, and brings it along (stories/gln.js)
Mementos['snail-stamp'] = {
  name: 'A SNAIL STAMP', from: 'FROM SNAIL MAIL', says: 'THE MANUAL KNEW: THERE IS A SECRET GAME INSIDE THE MASTER PLAN!', colors: { w: '#f4f1e4', b: '#4a90d8', g: '#8cb42c', y: '#ffcf5a', d: '#8a5424' },
  picture: 'w.wwww.w/wbbbbbbw/.bbyybg./wbydybgw/wbyyybgw/.ggggggw/wbbbbbbw/w.wwww.w',
};

// The TV and the controller, for the close-up
Games['snail-mail'].art = (() => {
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = (g, c, x, y, q) => { for (let j = -q; j <= q; j++) { const k = Math.round(Math.sqrt(q * q - j * j)); r(g, c, x - k, y + j, k * 2 + 1, 1); } };
  const wood = (g, x, y, w, h) => { r(g, '#7a4c2a', x, y, w, h); for (let j = 2; j < h; j += 5) r(g, j % 2 ? '#8a5a34' : '#6a4024', x, y + j, w, 1); };
  return { closeup: {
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
      for (const [name, key] of [['fire', 'X'], ['action', 'Z']]) {
        const b = s[name], down = pad[name] ? 0 : 3, by = s.stick.y;
        disc(g, '#101018', b.x, by, s.r); disc(g, '#7a1c18', b.x, by, s.r - 2); disc(g, '#d8483c', b.x, by - down, s.r - 3);
        Font.draw(g, words[name], b.x + 1, by - down - (Input.touch ? 4 : 8), '#ffffff', 2, 0.5);
        if (!Input.touch) Font.draw(g, key, b.x + 1, by - down + 5, '#ffc0b0', 1, 0.5);
      }
    },
    steer: (dx, dy) => (Math.hypot(dx, dy) < 6 ? [0, 0] : Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]),
  } };
})();
