'use strict';
// PIE-GUY, as much of it as the arcade needs. The game itself is in the parts, and loads when it's played (see cabinet.js).
const PieGuy = {};
Games['pie-guy'] = {
  title: 'PIE-GUY', real: 'Pac-Man', buttons: { fire: '', action: 'START' },
  genre: 'MAZE',            // the biggest craze of them all, in 1981 and 1982, and on everything from bedsheets to cereal. then everyone had seen enough of it
  popularity: [[1979, 0.3], [1980, 11], [1981, 27], [1982, 25], [1983, 13], [1984, 6], [1988, 2], [1999, 1.5], [2005, 2], [2010, 3.5], [2015, 3], [2030, 2]],
  parts: ['looks.js', 'night.js', 'pie-guy.js'], space: PieGuy,
  unfinished: 155,
};
Scores.register('pie-guy', { title: 'PIE-GUY', unit: 'POINTS', color: '#f08020', top: 9850, step: 50 });

Games['pie-guy'].art = (() => {
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const NIGHT = '#17143a', DEEP = '#0c0a20', ORANGE = '#f08020', CRUST = '#d8a050', FOIL = '#c8d0dc', GRASS = '#24483a', MOON = '#ffe8a8', STONE = '#8c92a4';
  const clip = (g, x, y, w, h, paint) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); paint(); g.restore(); };
  const disc = (g, c, x, y, q) => { for (let j = -Math.floor(q); j <= q; j++) { const k = Math.sqrt(q * q - j * j); r(g, c, x - k, y + j, k * 2, 1); } };
  // The pie, seen from above, with its slice pushed out to the right. q: how big. out: how far the slice is
  const pie = (g, x, y, q, out) => {
    disc(g, FOIL, x, y, q + Math.max(1, q / 7)); disc(g, '#59616f', x, y, q);
    for (let j = -Math.floor(q); j <= q; j++) for (let i = -Math.floor(q); i <= q; i++) {
      const far = Math.hypot(i, j); if (far > q) continue;
      r(g, far > q * 0.8 ? CRUST : (i * 5 + j * 7) % 13 ? ORANGE : '#ffb050', x + i + (Math.abs(Math.atan2(j, i)) < 0.62 ? out : 0), y + j, 1, 1);
    }
  };
  const stone = (g, x, y, k) => { r(g, STONE, x - 4 * k, y - 9 * k, 8 * k, 9 * k); r(g, STONE, x - 3 * k, y - 10 * k, 6 * k, k); r(g, '#555b6e', x + 3 * k, y - 9 * k, k, 9 * k); r(g, '#555b6e', x - k / 2, y - 8 * k, k, 5 * k); r(g, '#555b6e', x - 2 * k, y - 7 * k, 4 * k, k); };
  const ghost = (g, x, y, k, c = '#f4f4ff') => { r(g, c, x - 3 * k, y - 9 * k, 6 * k, k); r(g, c, x - 4 * k, y - 8 * k, 8 * k, 7 * k); for (const i of [-4, -1, 2]) r(g, c, x + i * k, y - k, 2 * k, k); r(g, DEEP, x - 2 * k, y - 6 * k, k, 2 * k); r(g, DEEP, x + k, y - 6 * k, k, 2 * k); r(g, DEEP, x - k / 2, y - 3 * k, k, k); };
  const sky = (g, x, y, w, h) => { r(g, NIGHT, x, y, w, h); for (let i = 0; i < w * h / 130; i++) r(g, i % 3 ? '#4a4684' : '#c8c4f0', x + i * 61 % w, y + i * 37 % h, 1, 1); };
  return {
    trim: DEEP, dark: '#241f4e',
    side(p, w, h) { sky(p, 0, 0, w, h); disc(p, MOON, 20, 9, 5); pie(p, 12, 26, 8, 5); r(p, GRASS, 0, 46, w, h - 46); stone(p, 7, 50, 1); ghost(p, 19, 51, 1); r(p, ORANGE, 0, h - 4, w, 2); },
    front(p, w, h) { sky(p, 0, 0, w, h); r(p, DEEP, 4, 6, 8, 12); r(p, '#ff4838', 6, 8, 1, 3); r(p, '#ff4838', 9, 8, 1, 3); r(p, GRASS, 0, h - 4, w, 4); },
    sign(p, w, h) { r(p, NIGHT, 0, 0, w, h); r(p, ORANGE, 0, h - 1, w, 1); pie(p, 5, 5, 3, 2); ghost(p, 12, 10, 0.8); },
    screen(p, w, h, n) {
      r(p, '#08060f', 2, 3, 12, 14); for (const y of [6, 10, 14]) for (const x of [4, 8, 12]) r(p, '#5a6080', x, y, 1, 2);
      r(p, ORANGE, 3 + n * 2, 8, 3, 2); r(p, '#ffd840', 6 + n * 2, 8 + n, 1, 1); r(p, '#f4f4ff', 9 + n, 12, 2, 2); r(p, '#9ad65a', 11, 4 + n, 2, 2); r(p, '#ffd840', 5, 12, 1, 1);
    },
    closeup: {
      edge: DEEP, ink: '#ffffff',
      sign(g, x, y, w, h) {
        clip(g, x, y, w, h, () => {
          sky(g, x, y, w, h); r(g, GRASS, x, y + h - 4, w, 4); const c = x + w / 2, k = Font.width('PIE-GUY', 4);
          Font.draw(g, 'PIE-GUY', c + 2, y + h / 2 - 8, '#7a3a10', 4, 0.5); Font.draw(g, 'PIE-GUY', c, y + h / 2 - 10, '#ffb050', 4, 0.5);
          if (w / 2 - k / 2 > 34) { pie(g, c - k / 2 - 22, y + h / 2, Math.min(11, h / 2 - 3), 7); ghost(g, c + k / 2 + 16, y + h - 4, 2); if (w / 2 - k / 2 > 60) { stone(g, c + k / 2 + 40, y + h - 3, 2); stone(g, c - k / 2 - 48, y + h - 3, 2); } }
        });
      },
      bezel(g, x, y, w, h) { clip(g, x, y, w, h, () => { sky(g, x, y, w, h); for (const u of [x + 8, x + w - 9]) for (let j = 0; j < h; j += 46) { const n = Math.round(j / 46) + (u > x + w / 2 ? 1 : 0); if (n % 2) ghost(g, u, y + j + 34, 1, ['#f4f4ff', '#9ad65a', '#e6dcc0'][n % 3]); else stone(g, u, y + j + 34, 1); } }); },
      panel(g, x, y, w, h) { clip(g, x, y, w, h, () => { sky(g, x, y, w, h); r(g, GRASS, x, y + h - 5, w, 5); pie(g, x + w / 2 - 4, y + h * 0.5, Math.min(16, h * 0.32), 12); }); },
    },
  };
})();
