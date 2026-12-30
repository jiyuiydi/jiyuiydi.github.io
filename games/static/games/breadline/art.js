'use strict';
// Breadline, as much of it as the arcade needs. The game itself is in the parts, and loads when it's played (see cabinet.js).
const Breadline = {};
Games.breadline = {
  title: 'BREADLINE', real: 'Tetris', buttons: { fire: 'UNDO', action: 'BAKE' },
  genre: 'PUZZLE',      // copied from disk to disk, then a craze with the Game Boy in 1989. it never went away, and teenagers took it up again
  popularity: [[1984, 0.3], [1986, 1.5], [1988, 6], [1989, 13], [1990, 12], [1992, 6], [1996, 3.5], [2005, 3], [2007, 4], [2014, 3], [2019, 4.5], [2024, 5], [2030, 4]],
  parts: ['run.js', 'people.js', 'breadline.js'], space: Breadline,
};
// A point is a person fed. A very careful player feeds about 270
Scores.register('breadline', { title: 'BREADLINE', unit: 'PEOPLE FED', color: '#e8a050', top: 243 });

Games.breadline.art = (() => {
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const RED = '#d0502c', CREAM = '#fff0cc', WOOD = '#8a4a28', DARK = '#5a2c18';
  const clip = (g, x, y, w, h, paint) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); paint(); g.restore(); };
  const awning = (g, x, y, w, h, wide) => { for (let i = 0; i * wide < w; i++) { const n = Math.min(wide, w - i * wide); r(g, i % 2 ? CREAM : RED, x + i * wide, y, n, h); r(g, i % 2 ? '#d8c090' : '#a03818', x + i * wide, y + h - 2, n, 2); } };
  const planks = (g, x, y, w, h) => { r(g, WOOD, x, y, w, h); for (let j = 0; j < h; j += 8) { r(g, DARK, x, y + j, w, 1); r(g, '#a86038', x, y + j + 1, w, 1); for (let i = (j * 7) % 40; i < w; i += 46) r(g, DARK, x + i, y + j, 1, 8); } };
  const wheat = (g, x, y, k, lean) => { for (let i = 0; i < 34 * k; i++) r(g, '#c88a28', x + lean * i * i * 0.01, y - i, 1, 1); for (let i = 0; i < 7; i++) { const px = x + lean * (34 * k) ** 2 * 0.01, py = y - 34 * k - i * 3 * k; r(g, '#ffcf5a', px - 3 * k, py, 3 * k, 2 * k); r(g, '#e8a838', px + 1, py - k, 3 * k, 2 * k); } };
  const round = (g, x, y, w, h) => {                  // a big loaf, seen from the side
    for (let j = 0; j < h; j++) { const half = Math.round(w / 2 * Math.sqrt(1 - ((h - j) / h * 0.98) ** 2.4)); r(g, DARK, x - half - 1, y + j, half * 2 + 2, 1); r(g, j < h * 0.35 ? '#f0ac48' : '#d08430', x - half, y + j, half * 2, 1); }
    r(g, DARK, x - w / 2, y + h, w, 1);
    for (let n = -1; n <= 1; n++) for (let i = 0; i < h * 0.5; i++) r(g, '#ffe0a0', x + n * w * 0.24 + i * 0.6 - 2, y + h * 0.62 - i, Math.max(1, w / 24), 1);
  };
  return {
    trim: DARK, dark: '#7a3a24',
    side(p, w, h) { r(p, '#f0c878', 0, 0, w, h); awning(p, 0, 0, w, 9, 4); round(p, 17, 28, 20, 12); wheat(p, 9, 56, 0.4, -0.6); wheat(p, 20, 56, 0.35, 0.7); for (let i = 0; i < 3; i++) r(p, ['#e0605a', '#4a90d8', '#50b070'][i], 5 + i * 7, 48, 5, 6), r(p, '#f0b888', 6 + i * 7, 44, 3, 4); r(p, DARK, 0, h - 3, w, 3); },
    front(p, w, h) { planks(p, 0, 0, w, h); r(p, '#22141a', 3, 7, 10, 11); r(p, '#ff8a3a', 4, 14, 8, 3); r(p, '#ffcf5a', 5, 12, 2, 3); r(p, '#ffcf5a', 9, 11, 2, 4); r(p, DARK, 0, h - 3, w, 3); },       // the oven
    sign(p, w, h) { awning(p, 0, 0, w, h, 4); r(p, DARK, 1, 2, 14, 7); r(p, '#e09a40', 3, 3, 10, 5); r(p, '#ffcf7a', 4, 3, 8, 1); r(p, '#a8601c', 6, 5, 1, 2); r(p, '#a8601c', 9, 5, 1, 2); },
    screen(p, w, h, n) { r(p, '#232a44', 2, 3, 12, 14); r(p, '#e09a40', 5 + n * 2, 5, 4, 2); r(p, '#e09a40', 5 + n * 2, 7, 2, 2); for (let i = 0; i < 4; i++) { r(p, ['#e0605a', '#4a90d8', '#50b070', '#b070d0'][i], 2 + i * 3, 14, 2, 3); if (i !== 1) r(p, '#e8a040', 2 + i * 3, 11, 2, 2); } },
    closeup: {
      edge: DARK, ink: CREAM,
      sign(g, x, y, w, h) { clip(g, x, y, w, h, () => { awning(g, x, y, w, h, 18); const t = Font.width('BREADLINE', 3); r(g, DARK, x + w / 2 - t / 2 - 7, y + 1, t + 14, h - 2); Font.draw(g, 'BREADLINE', x + w / 2, y + 4, '#ffcf5a', 3, 0.5); }); },
      bezel(g, x, y, w, h) { clip(g, x, y, w, h, () => planks(g, x, y, w, h)); },
      panel(g, x, y, w, h) {
        clip(g, x, y, w, h, () => {
          r(g, '#e8b45c', x, y, w, h); r(g, '#f4cc7c', x, y, w, 3);
          for (let i = 0; i < 4; i++) { wheat(g, x + 8 + i * 9, y + h, Math.min(2, h / 70), -0.12 + i * 0.05); wheat(g, x + w - 8 - i * 9, y + h, Math.min(2, h / 70), 0.12 - i * 0.05); }
          round(g, x + 128, y + 8, 62, Math.min(30, h - 16));
          r(g, DARK, x, y + h - 3, w, 3);
        });
        r(g, DARK, x, y, w, 1);
      },
    },
  };
})();
