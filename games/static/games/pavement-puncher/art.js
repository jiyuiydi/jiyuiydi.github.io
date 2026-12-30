'use strict';
// Pavement Puncher, as much of it as the arcade needs. The game itself is in the parts, and loads when it's played (see cabinet.js).
const PavementPuncher = {};
Games['pavement-puncher'] = {
  title: 'PAVEMENT PUNCHER', real: 'Street Fighter II', buttons: { fire: 'PUNCH', action: 'KICK' },
  genre: 'FIGHTING',      // the craze of 1991 and 1992. then everyone else made one too, and it faded with the arcades. it came back in 2008
  popularity: [[1990, 0.3], [1991, 28], [1992, 26], [1993, 16], [1995, 7], [1998, 3], [2007, 1.5], [2009, 5], [2015, 3.5], [2023, 4.5], [2030, 3]],
  parts: ['giants.js', 'street.js', 'scenery.js', 'pavement-puncher.js'], space: PavementPuncher,
  unfinished: 180,
};
Scores.register('pavement-puncher', { title: 'PAVEMENT PUNCHER', unit: 'POINTS', color: '#ff7a4a', top: 41250, step: 50 });

Games['pavement-puncher'].art = (() => {
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, INK = '#1a1824', ROAD = '#50525f';
  const clip = (g, x, y, w, h, inside) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); inside(); g.restore(); };
  const asphalt = (g, x, y, w, h) => { r(g, ROAD, x, y, w, h); for (let i = 0; i < w * h / 9; i++) r(g, i % 2 ? '#62646f' : '#42444f', x + i * 37 % w, y + (i * 53 + (i / w | 0) * 7) % h, 1, 1); };
  const crack = (g, x, y, far, seed) => { for (let n = 0; n < 8; n++) { let a = n * 0.785 + seed, u = x, v = y; for (let i = 0; i < far; i++) { a += Math.sin(i * 2.3 + n * 5 + seed) * 0.5; u += Math.cos(a); v += Math.sin(a); r(g, INK, u, v, i < far / 2 ? 2 : 1, 1); r(g, '#8a8c98', u, v + 1, 1, 1); } } };
  const fist = (g, x, y, k) => { r(g, INK, x - 9 * k, y - 8 * k, 18 * k, 16 * k); r(g, '#e84838', x - 8 * k, y - 7 * k, 16 * k, 14 * k); r(g, '#ff9a88', x - 7 * k, y - 6 * k, 13 * k, 3 * k); for (let i = 1; i < 4; i++) r(g, '#8a1c28', x + (i * 4 - 8) * k, y - 6 * k, Math.max(1, k / 2), 7 * k); r(g, '#b82830', x - 8 * k, y + 1 * k, 12 * k, 4 * k); };
  const lines = (g, x, y, w) => { r(g, '#e8b838', x, y, w, 1); r(g, '#e8b838', x, y + 3, w, 1); };
  const sign = 'PAVEMENT PUNCHER';
  return {
    trim: INK, dark: '#3a3a48',
    side(p, w, h) { ['#4a2468', '#8a2c68', '#d04858', '#f88048', '#ffc060'].forEach((c, i) => r(p, c, 0, i * 8, w, 8)); asphalt(p, 0, 38, w, h - 38); crack(p, 17, 41, 12, 1); fist(p, 18, 31, 1); lines(p, 0, 50, w); },
    front(p, w, h) { asphalt(p, 0, 0, w, h); r(p, INK, 4, 6, 8, 12); r(p, '#ff4838', 6, 8, 1, 3); r(p, '#ff4838', 9, 8, 1, 3); lines(p, 0, h - 5, w); },
    sign(p, w, h) { r(p, '#ffd040', 0, 0, w, h); r(p, '#ff7a4a', 0, h - 4, w, 4); fist(p, 5, 6, 0.5); r(p, INK, 10, 3, 4, 1); r(p, INK, 11, 5, 4, 1); r(p, INK, 10, 7, 4, 1); },
    screen(p, w, h, n) { r(p, '#f88048', 2, 3, 12, 9); r(p, '#ffc060', 2, 8, 12, 4); r(p, ROAD, 2, 12, 12, 5); r(p, '#ffd040', 3, 4, 4, 1); r(p, '#ffd040', 9, 4, 4, 1); r(p, '#6cb850', 4, 6, 5, 2); r(p, '#7d5236', 5, 8, 3, 5); r(p, '#4aa8c8', 5, 10, 3, 2); if (n) { r(p, '#7d5236', 8, 12, 3, 1); r(p, '#ffffff', 11, 11, 2, 3); } else r(p, '#7d5236', 8, 8, 3, 1); },
    closeup: {
      edge: INK, ink: '#ffffff',
      sign(g, x, y, w, h) { clip(g, x, y, w, h, () => { r(g, '#ffd040', x, y, w, h); r(g, '#ff7a4a', x, y + h / 2, w, h); const k = Font.width(sign, 3); Font.draw(g, sign, x + w / 2 + 2, y + 6, INK, 3, 0.5); Font.draw(g, sign, x + w / 2, y + 4, '#ffffff', 3, 0.5); for (const s of [-1, 1]) if (w / 2 - k / 2 > 18) fist(g, x + w / 2 + s * (k / 2 + 13), y + h / 2, 0.9); }); },
      bezel(g, x, y, w, h) { clip(g, x, y, w, h, () => { asphalt(g, x, y, w, h); for (let j = 0; j < h; j += 22) { r(g, '#e8b838', x + 7, y + j, 3, 13); r(g, '#e8b838', x + w - 10, y + j, 3, 13); } crack(g, x + 9, y + h * 0.7, 20, 2); crack(g, x + w - 8, y + h * 0.3, 20, 4); }); },
      panel(g, x, y, w, h) { clip(g, x, y, w, h, () => { asphalt(g, x, y, w, h); lines(g, x, y + 4, w); crack(g, x + w / 2, y + h * 0.55, 34, 3); fist(g, x + w / 2, y + h * 0.55, 1.4); }); },
    },
  };
})();
