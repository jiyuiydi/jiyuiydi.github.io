'use strict';
// Start Crap, as much of it as the arcade needs: its cabinet, all rusty plates and warning stripes, with the vines getting in.
// The game itself is in the parts, and loads when it's first played (see cabinet.js). They all put what they make in StartCrap.
const StartCrap = {};
Games['start-crap'] = {
  title: 'START CRAP', real: 'StarCraft', buttons: { fire: 'GO', action: 'SELECT', both: 'MENU' },
  genre: 'STRATEGY',      // PC rooms and stadiums full of people, for years. the sequel in 2010 was big too, but not for as long
  popularity: [[1995, 0.3], [1997, 1], [1998, 12], [1999, 20], [2004, 16], [2009, 6], [2010, 10], [2013, 5], [2017, 3.5], [2030, 2]],
  parts: ['sprites.js', 'sprites-town.js', 'sprites-rebel.js', 'sprites-cards.js', 'sprites-base.js', 'map.js', 'war.js', 'town.js', 'base.js', 'raid.js', 'wild.js', 'recordings.js', 'voices.js', 'start-crap.js'], space: StartCrap, ready: () => StartCrap.map.ready,
  unfinished: true,
};
Games['start-crap'].art = (() => {
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, GREENS = ['#17300f', '#274a18', '#3d6a20', '#5c8a2a', '#86ab38'];
  const plate = (g, x, y, w, h, s = 1) => { r(g, '#4a4c46', x, y, w, h); for (let i = 0; i < w * h / 34; i++) r(g, ['#565850', '#3e403c', '#6a4630', '#53483c'][i % 4], x + i * 37 % w, y + (i * 53 + (i / w | 0) * 7) % h, Math.min(1 + i % 4 * s, w - i * 37 % w), 1); };
  const tape = (g, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) r(g, (i + j) % 8 < 4 ? '#e0b030' : '#1c1c1a', x + i, y + j, 1, 1); };
  const vine = (g, x, y, long, seed) => { let u = x; for (let j = 0; j < long; j++) { u = x + Math.sin(j * 0.45 + seed) * 1.6; r(g, '#2c2a18', u, y + j, 1, 1); if (j % 2 === 0) { const s = (j >> 1) % 2 ? 1 : -2; r(g, GREENS[(j + seed) % 3], u + s, y + j + 1, 2, 2); r(g, GREENS[2 + (j + seed) % 3], u + s, y + j, 2, 1); } } };
  const claws = (g, x, y, s) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 7 * s; j++) r(g, '#1a0c0c', x + i * 3 * s + j * 0.45, y + j, Math.max(1, s * (1 - Math.abs(j / 7 / s - 0.5))), 1); };
  const clip = (g, x, y, w, h, inside) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); inside(); g.restore(); };
  return {
    trim: '#23241f', dark: '#33352e',
    side(p, w, h) { plate(p, 0, 0, w, h); tape(p, 0, h - 8, w, 5); r(p, '#d8743a', 12, 26, 12, 9); r(p, '#d8743a', 20, 22, 7, 6); r(p, '#f8e060', 23, 24, 1, 1); r(p, '#5c2430', 14, 26, 2, 6); r(p, '#5c2430', 18, 26, 2, 6); vine(p, 11, 0, 26, 1); vine(p, 24, 0, 15, 4); claws(p, 9, 38, 1); },
    front(p, w, h) { plate(p, 0, 0, w, h); tape(p, 0, h - 5, w, 3); r(p, '#1c1c1a', 4, 6, 8, 9); r(p, '#e0b030', 6, 8, 1, 3); r(p, '#e0b030', 9, 8, 1, 3); vine(p, 2, 0, 14, 2); vine(p, 13, 0, 9, 5); },
    sign(p, w, h) { r(p, '#1c1c1a', 0, 0, w, h); r(p, '#ff9a30', 1, 2, 14, 7); r(p, '#ffd070', 1, 2, 14, 2); claws(p, 4, 2, 1); vine(p, 14, 0, 7, 3); },
    screen(p, w, h, n) { r(p, '#26401c', 2, 3, 12, 14); r(p, '#4d4c4a', 2, 9, 12, 4); r(p, '#9a9484', 3, 3, 5, 6); r(p, '#0e1518', 4, 5, 1, 2); r(p, '#0e1518', 6, 5, 1, 2); r(p, '#2c5fc4', 10, 9 - n, 2, 3); r(p, '#e8b030', 10, 7 - n, 2, 2); r(p, '#d8743a', 4 + n, 13, 4, 2); r(p, '#8a4a24', 8 - n, 10, 1, 1); },
    desk: {
      about: 'THE BOX SAYS "FOR 1 TO 8 PLAYERS." SOMEONE HAS SCRATCHED OUT THE 8. WITH CLAWS.', spine: '#23241f',
      poster(p, w, h) {                                // a quarterback at the end of the world, and what he's up against
        const k = w / 24, b = (c, x, y, u, v) => r(p, c, x * k, y * k, Math.max(1, u * k), Math.max(1, v * k)), shape = (c, ...pts) => Iso.poly(p, pts.map(([x, y]) => [x * k, y * k]), c);
        r(p, '#1c1c1a', 0, 0, w, h);
        clip(p, k, k, w - 2 * k, h - 2 * k, () => {
          ['#5c2430', '#8a3a2c', '#c0582c', '#e88a3a', '#ffc060'].forEach((c, i) => b(c, 0, 1 + i * 5, 24, 6));
          for (const [x, y, u] of [[1, 15, 4], [6, 18, 3], [10, 14, 4], [19, 17, 4]]) { b('#3a2a34', x, y, u, 20); shape('#3a2a34', [x, y], [x + u * 0.6, y - 2], [x + u, y + 1]); for (let j = 2; j < 12; j += 2) b('#6a4038', x + 1, y + j, 1, 1); }      // what's left of downtown
          shape('#4a2416', [24, 9], [17, 8], [9, 12], [6, 16], [7, 18], [14, 18.5], [15, 23], [24, 25]);                                            // the dinosaur, leaning in
          shape('#d8743a', [24, 10], [17, 9], [10, 12.6], [7, 16], [15, 16.4], [18, 21], [24, 23]); shape('#f0a050', [22, 10.6], [17, 9.8], [11, 13], [18, 12.8]);
          shape('#8a4a24', [8, 17.2], [15, 17], [16, 20], [10, 19.4]);
          for (let i = 0; i < 4; i++) shape('#fff6dc', [8 + i * 1.8, 16], [9.3 + i * 1.8, 16], [8.6 + i * 1.8, 17.8]);
          b('#1a0c0c', 14, 11, 3, 3); b('#f8e060', 14.5, 11.5, 2, 2); b('#1a0c0c', 15.2, 11.5, 0.8, 2);
          for (let i = 0; i < 3; i++) shape('#5c2430', [19 + i * 2, 12], [20 + i * 2, 12], [19 + i * 2, 18]);
          shape('#26341c', [0, 30], [6, 28], [14, 30], [24, 27], [24, 36], [0, 36]);
          b('#f0b888', 9, 20, 1.6, 5); b('#8a4a24', 8, 18.4, 3.4, 2); b('#ffffff', 9.2, 19, 1, 0.8);                                              // the ball, ready to throw
          b('#1c3f8c', 4, 24, 7, 5); b('#3c74e0', 4, 24, 7, 1.6); b('#ffffff', 6.6, 25.6, 1.8, 2.6); b('#e8b030', 5, 20, 4, 4); b('#1c1c1a', 7, 21.6, 2.4, 1.6);
          b('#d8d4c4', 4.6, 29, 2, 4); b('#d8d4c4', 8, 29, 2, 4); b('#1c1c1a', 4.4, 32.4, 2.6, 1); b('#1c1c1a', 7.8, 32.4, 2.6, 1);
          for (let i = 0; i < 3; i++) vine(p, (2 + i * 9.5) * k, 0, Math.round((5 + i * 7 % 9) * k), i);
          b('#1c1c1a', 0, 1, 24, 7); Font.draw(p, k > 1.5 ? 'START CRAP' : 'START', w / 2, k > 1.5 ? Math.round(3.4 * k) : 2, '#ff9a30', 1, 0.5);
          if (k > 1.5) tape(p, 0, h - Math.round(3 * k), w, Math.round(2 * k)); else { b('#1c1c1a', 0, 28, 24, 7); Font.draw(p, 'CRAP', w / 2, 29, '#ff9a30', 1, 0.5); }
        });
      },
      box(p, w, h) { r(p, '#c0582c', 0, 0, w, h); r(p, '#1c1c1a', 0, 0, w, 4); r(p, '#ff9a30', 1, 1, w - 2, 2); r(p, '#d8743a', 5, 5, 5, 4); r(p, '#d8743a', 3, 6, 3, 2); r(p, '#f8e060', 6, 6, 1, 1); r(p, '#3c74e0', 1, 8, 3, 3); r(p, '#e8b030', 2, 6, 2, 2); r(p, '#26341c', 0, h - 3, w, 1); tape(p, 0, h - 2, w, 2); },
      screen(p, w, h, n) { r(p, '#26401c', 0, 0, w, h); r(p, '#4d4c4a', 0, 5, w, 2); r(p, '#9a9484', 1, 1, 4, 3); r(p, '#2c5fc4', 9, 4 - n, 2, 3); r(p, '#e8b030', 9, 2 - n, 2, 2); r(p, '#d8743a', 3 + n, 7, 3, 2); r(p, '#48e060', 8, 8 - n, 4, 1); },
    },
    closeup: {
      edge: '#33352e', ink: '#e8e0c0',
      sign(g, x, y, w, h) { clip(g, x, y, w, h, () => { tape(g, x, y, w, h); const t = Font.width('START CRAP', 3); r(g, '#1c1c1a', x + w / 2 - t / 2 - 8, y, t + 16, h); Font.draw(g, 'START CRAP', x + w / 2, y + 4, '#ff9a30', 3, 0.5); for (let i = 0; i < 9; i++) vine(g, x + 6 + i * 34 + i * i % 7, y, 6 + i * 5 % 13, i); }); },
      bezel(g, x, y, w, h) { clip(g, x, y, w, h, () => { plate(g, x, y, w, h, 2); for (let i = 0; i < 5; i++) { vine(g, x + 3 + i * 3, y, 50 + i * 37 % 110, i); vine(g, x + w - 4 - i * 3, y, 40 + i * 53 % 120, i + 3); } }); },
      panel(g, x, y, w, h) { clip(g, x, y, w, h, () => { plate(g, x, y, w, h, 2); tape(g, x, y, w, 4); claws(g, x + 118, y + 14, 2.6); for (let i = 0; i < 6; i++) { vine(g, x + 4 + i * 5, y + 4, 12 + i * 29 % 40, i); vine(g, x + w - 5 - i * 4, y + 4, 10 + i * 23 % 34, i + 2); } }); },
    },
  };
})();
