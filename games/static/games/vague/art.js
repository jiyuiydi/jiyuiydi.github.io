'use strict';
// Vague, as much of it as the arcade needs. The game itself is in the parts, and loads when it's played (see cabinet.js).
const Vague = {};
Games.vague = {
  title: 'VAGUE', real: 'Rogue', buttons: { fire: 'DRINK', action: 'CHOOSE' },
  genre: 'ROGUELIKE',      // never a craze. on campus first, then on PCs, then nearly forgotten, until the whole genre named after it took off
  popularity: [[1979, 0.3], [1980, 1], [1984, 3], [1987, 2.5], [1993, 1], [2008, 1], [2011, 2], [2019, 3.5], [2025, 5]],
  parts: ['floor.js', 'things.js', 'run.js', 'vague.js'], space: Vague,
};
// A gold piece is a point. A careful player gets out with about 50
Scores.register('vague', { title: 'VAGUE', unit: 'GOLD', color: '#e0a030', top: 118 });
// Someone may have brought this home long ago, so it's here even if nobody plays today
Vague.manual = { name: 'MANUAL', gold: 0, does: 'SO THAT IS WHERE IT WENT.', colors: { b: '#4a8af0', d: '#2a58a8', w: '#ffffff', y: '#ffd23a' }, pictures: ['.bbbbbb./dybbbybw/dyybyybw/dybybybw/dybbbybw/dybbbybw/dbbbbbbw/.dwwwwww'] };
Mementos['vague-manual'] = { name: 'THE MANUAL', from: 'FROM VAGUE', says: 'IT IS IN YOUR HANDWRITING.', colors: Vague.manual.colors, picture: Vague.manual.pictures[0] };

// What is painted on its cabinet: a mighty hero, a dragon, a castle, and a storm, in far too much detail.
// The screen shows an @. That's the joke, and it's also what box art was for: the part you had to imagine.
Games.vague.art = (() => {
  const { poly } = Iso;
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const INK = '#140c1e', GOLD = '#ffd23a', GREEN = '#58f080', SKY = ['#1a1238', '#2c1a52', '#4a2468', '#7a3070', '#b8486a', '#f0805a', '#ffc070'];
  const disc = (g, c, x, y, q) => { for (let j = -Math.ceil(q); j <= q; j++) { const half = Math.sqrt(Math.max(0, q * q - j * j)); if (half >= 0.5) r(g, c, x - half, y + j, half * 2, 1); } };
  const clip = (g, x, y, w, h, paint) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); paint(); g.restore(); };
  const HERO = { w: '#c8e0ff', W: '#ffffff', y: GOLD, h: '#ffcf5a', s: '#f0b080', d: '#b87850', k: '#3a2430', a: '#7a8cb0', A: '#d0dcf4', r: '#d8304a', R: '#8a1c3a', b: '#6a4424' };
  const hero = ['.............wW.', '.............wW.', '............wW..', '............wW..', '....hhhh...wW...', '...hhhhhh..wW...', '...hhsssh.yyyy..', '..hhskskh..ss...', '..hhsssss.ss....', '..h.sdds.sss....', '..rraAAaasss....', '.rrsaAAAass.....', '.rRssaAAaa......', 'rrRssaaAaa......', 'rRr.dyyyyy......', 'rRr..kkkkk......', 'rrR..ssksss.....', 'rR...ds.dss.....', 'rr...ss..ss.....', 'R...dss..dss....', 'r...bbb..bbb....', '....bbb...bbb...', '....bbb...bbb...', '...bbbb...bbbb..'];
  const man = (g, x, y, k = 1) => hero.forEach((line, j) => { for (let i = 0; i < 16; i++) if (line[i] !== '.') r(g, HERO[line[i]], x + i * k, y + j * k, k, k); });

  // The sky at the end of the world, in stripes that break up into each other
  function sky(g, x, y, w, h) {
    for (let j = 0; j < h; j++) {
      const at = j / h * (SKY.length - 1), n = Math.floor(at), over = at - n;
      r(g, SKY[n], x, y + j, w, 1);
      g.fillStyle = SKY[Math.min(n + 1, SKY.length - 1)];
      if (over > 0.35) for (let i = j % 2 ? 0 : over > 0.7 ? 1 : 2; i < w; i += over > 0.7 ? 2 : 4) g.fillRect(x + i, y + j, 1, 1);
    }
  }
  function bolt(g, x, y, h, k = 1) {
    let i = x, seed = 7;
    for (let j = 0; j < h; j += k) {
      seed = seed * 31 % 97; i += (seed % 3 - 1 + (j / k % 9 < 5 ? 0.6 : -0.9)) * k;
      r(g, '#a8b8ff', i - k, y + j, k * 3, k); r(g, '#ffffff', i, y + j, k, k);
      if (j > h * 0.3 && j < h * 0.55) r(g, '#c8d4ff', i + (j - h * 0.3) * 0.8, y + j, k, k);      // a fork
    }
  }
  function castle(g, x, y, k = 1) {                   // 20 x 26 at size 1, y is its foot
    const b = (c, i, j, w, h) => r(g, c, x + i * k, y - j * k, w * k, h * k), STONE = '#241a3c', LIT = '#40305e';
    for (const [i, w, tall] of [[0, 5, 14], [6, 6, 22], [14, 5, 17]]) {
      b(STONE, i, tall, w, tall); b(LIT, i, tall, 1, tall); b(STONE, i - 1, tall + 1, w + 2, 2);
      for (let q = 0; q < w + 2; q += 2) b(STONE, i - 1 + q, tall + 2, 1, 1);
      poly(g, [[x + (i - 1) * k, y - (tall + 1) * k], [x + (i + w / 2) * k, y - (tall + 7) * k], [x + (i + w + 1) * k, y - (tall + 1) * k]], '#5a2450');
      b(GOLD, i + (w >> 1), tall - 4, 1, 2);
    }
    b(STONE, 0, 9, 19, 9); b('#0c0818', 8, 5, 3, 5); b(GOLD, 3, 6, 1, 1); b(GOLD, 14, 7, 1, 1);
  }
  // Facing left. 62 x 52 at size 1, from the top left. The fire goes on past its left edge
  function dragon(g, x, y, k, fire = 24) {
    const p = (c, ...pts) => poly(g, pts.map(([i, j]) => [x + i * k, y + j * k]), c), d = (c, i, j, q) => disc(g, c, x + i * k, y + j * k, q * k);
    p('#5a1838', [40, 28], [48, 0], [53, 5], [60, 4], [59, 12], [64, 17], [57, 20], [56, 30], [48, 28]);                              // wings
    p('#a02c44', [41, 27], [48, 2], [52, 20]); p('#8a2440', [43, 28], [59, 6], [55, 20]); p('#702040', [45, 29], [62, 17], [54, 28]);
    for (const [i, j] of [[48, 1], [59, 5], [63, 17]]) for (let n = 0; n <= 20; n++) r(g, '#e8787a', x + (42 + (i - 42) * n / 20) * k, y + (28 + (j - 28) * n / 20) * k, k * 0.8, k * 0.8);
    const spine = [];
    for (let n = 0; n <= 60; n++) {                   // tail, body, neck
      const t = n / 60, i = t < 0.4 ? 62 - t * 45 : 44 - (t - 0.4) * 32, j = t < 0.4 ? 50 - Math.sin(t * 4) * 10 : 40 - (t - 0.4) * 50 + Math.sin((t - 0.4) * 8) * 3;
      spine.push([i, j, t < 0.4 ? 1.5 + t * 19 : 9.1 - (t - 0.4) * 9.5]);
    }
    for (const [i, j, q] of spine) d('#0e3a2c', i + 0.8, j + 0.8, q + 0.8);
    for (const [i, j, q] of spine) d('#1f8a56', i, j, q);
    for (const [i, j, q] of spine) d('#38c070', i + q * 0.15, j - q * 0.35, q * 0.55);
    spine.forEach(([i, j, q], n) => {                 // a belly of plates, a back of spikes, and every single scale
      if (n > 22 && n % 2) d(n % 4 === 1 ? '#f0d078' : '#c89a48', i - q * 0.75, j + q * 0.3, q * 0.34);
      if (n % 5 === 0 && n > 4) p('#ffb04a', [i + q * 0.5, j - q * 0.8], [i + q * 0.9 + 2, j - q - 3], [i + q + 1, j - q * 0.4]);
      if (n % 3 === 0) for (let a = 0; a < 3; a++) r(g, a % 2 ? '#7af0a0' : '#146844', x + (i + Math.cos(a * 1.3 - 1) * q * 0.55) * k, y + (j + Math.sin(a * 1.3 - 1) * q * 0.55) * k, Math.max(1, k * 0.7), Math.max(1, k * 0.7));
    });
    p('#0e3a2c', [36, 42], [44, 42], [42, 52], [33, 52]); p('#1f8a56', [37, 42], [43, 42], [41, 50], [35, 50]); for (let n = 0; n < 3; n++) p('#fff3c4', [33 + n * 3, 50], [35 + n * 3, 50], [32 + n * 3, 53]);
    p('#c89a48', [30, 6], [42, 0], [33, 10]); p('#f0d078', [28, 5], [38, -3], [31, 8]);                                                  // horns
    p('#0e3a2c', [33, 4], [23, 3], [10, 9], [9, 14], [22, 14], [22, 20], [34, 17]);
    if (fire) {
      const f = (c, wide, long) => { for (let i = 0; i < long; i += 0.5) { const w = (1 + i * 0.32) * wide * (1 + 0.25 * Math.sin(i * 1.7)); r(g, c, x + (14 - i) * k, y + (16 + i * 0.35 - w) * k, k, w * 2 * k); } };
      f('#d8304a', 1.1, fire); f('#ff7a2a', 0.85, fire * 0.92); f(GOLD, 0.55, fire * 0.8); f('#fff8d8', 0.25, fire * 0.6);
    }
    p('#38c070', [32, 5], [23, 4], [11, 10], [10, 13], [32, 13]); p('#1f8a56', [32, 12], [22, 13], [13, 19], [15, 21], [32, 16]); p('#7af0a0', [30, 5], [23, 5], [15, 8], [28, 8]);
    for (let n = 0; n < 5; n++) { p('#ffffff', [11 + n * 3, 12.5], [13 + n * 3, 12.5], [12 + n * 3, 15.5]); if (n > 1) p('#ffffff', [11 + n * 3, 18 - n * 0.6], [13 + n * 3, 18 - n * 0.6], [12 + n * 3, 15 - n * 0.4]); }
    p(GOLD, [21, 7], [27, 5.5], [26, 9]); r(g, INK, x + 23.6 * k, y + 6.6 * k, k, k * 2); r(g, INK, x + 11.5 * k, y + 10 * k, k * 1.4, k);
  }
  function rocks(g, x, y, w, h) {                     // the crag everyone in these paintings stands on
    for (let i = 0; i < w; i++) { const top = Math.round(Math.min(h, 24) * (0.35 + 0.2 * Math.sin(i * 0.23) + 0.13 * Math.sin(i * 0.71 + 1))); r(g, '#1c1230', x + i, y + top, 1, h - top); r(g, i % 5 ? '#4a3468' : '#8a5a88', x + i, y + top, 1, 1); if (i % 7 === 3) r(g, '#33234e', x + i, y + top + 3, 2, h); }
  }
  // Letters of beaten gold, lit from above
  function gold(g, text, x, y, k) {
    const w = Font.width(text, k), c = makeCanvas(w, 5 * k), p = c.getContext('2d');
    Font.draw(p, text, 0, 0, '#ffffff', k);
    p.globalCompositeOperation = 'source-in';
    const shine = p.createLinearGradient(0, 0, 0, 5 * k);
    for (const [at, color] of [[0, '#fff8d8'], [0.35, GOLD], [0.5, '#fff3b0'], [0.52, '#a85a1a'], [1, '#ffb040']]) shine.addColorStop(at, color);
    p.fillStyle = shine; p.fillRect(0, 0, w, 5 * k);
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [2, 2]]) Font.draw(g, text, x - w / 2 + i, y + j, INK, k);
    g.drawImage(c, Math.round(x - w / 2), y);
  }
  const stone = (g, x, y, w, h) => {
    r(g, '#1c1628', x, y, w, h);
    for (let j = 0; j < h; j += 8) for (let i = -(j / 8 % 2) * 8; i < w; i += 16) clip(g, x, y, w, h, () => { r(g, (i * 7 + j * 5) % 3 ? '#3a3050' : '#443a5e', x + i + 1, y + j + 1, 14, 6); r(g, '#5a4e78', x + i + 1, y + j + 1, 14, 1); });
  };

  return {
    trim: '#e0a030', dark: '#3a1c52',
    side(p, w, h) {
      sky(p, 0, 0, w, 40); bolt(p, 14, 0, 17); castle(p, 9, 30, 0.7);
      dragon(p, 3, 7, 0.44, 0);
      for (let i = 0; i < w; i++) for (const [c, tall, q] of [['#d8304a', 13, 0.9], ['#ff7a2a', 9, 1.3], [GOLD, 5, 1.7]]) { const t = tall + Math.sin(i * q) * 3; r(p, c, i, 48 - t, 1, t); }
      rocks(p, 0, 43, w, 14); man(p, 7, 29);
      r(p, INK, 0, h - 1, w, 1);
    },
    front(p, w, h) { stone(p, 0, 0, w, h); r(p, INK, 3, 6, 10, 13); r(p, '#6a4424', 4, 7, 8, 11); for (let i = 5; i < 12; i += 3) r(p, '#4a2c18', i, 7, 1, 11); r(p, '#ffcf5a', 6, 9, 1, 3); r(p, '#ffcf5a', 9, 9, 1, 3); r(p, INK, 0, h - 2, w, 2); },
    sign(p, w, h) { sky(p, 0, 0, w, h); r(p, INK, 1, 1, 14, 8); gold(p, 'VAG', w / 2, 3, 1); },
    screen(p, w, h, n) { r(p, '#06100a', 2, 3, 12, 14); Font.draw(p, '@', 3 + n, 10, '#ffffff'); Font.draw(p, 'T', 10, 5 + n, GREEN); },      // and this is the game
    desk: {
      about: 'THE BACK OF THE BOX SAYS "STUNNING GRAPHICS." THE SCREEN SHOWS AN @.', spine: '#5a2450',
      poster(p, w, h) {                                // a hero, a dragon, a castle, a storm, and hardly any room
        const k = w / 24;
        r(p, INK, 0, 0, w, h);
        clip(p, k, k, w - 2 * k, h - 2 * k, () => {
          sky(p, 0, 0, w, h * 0.85); bolt(p, 5 * k, 6 * k, 16 * k, Math.max(1, k * 0.7)); castle(p, 1.5 * k, 26 * k, 0.45 * k);
          dragon(p, 5.5 * k, 8 * k, 0.32 * k, 11); rocks(p, 0, Math.round(26 * k), w, Math.ceil(10 * k)); man(p, 2 * k, 18 * k, 0.68 * k);
          if (k > 1.5) gold(p, 'VAGUE', w / 2, Math.round(2 * k), 2); else { r(p, INK, 1, 1, w - 2, 7); Font.draw(p, 'VAGUE', w / 2, 2, GOLD, 1, 0.5); }
        });
      },
      box(p, w, h) { sky(p, 0, 0, w, h); r(p, GOLD, 1, 1, w - 2, 2); r(p, '#1f8a56', 5, 4, 4, 5); r(p, '#38c070', 4, 5, 3, 2); r(p, '#ff7a2a', 1, 6, 3, 2); r(p, '#241a3c', 0, h - 3, w, 3); r(p, '#c8e0ff', 2, h - 6, 2, 4); r(p, '#d8304a', 1, h - 5, 1, 3); },
      screen(p, w, h, n) { r(p, '#06100a', 0, 0, w, h); Font.draw(p, '@', 1 + n, 4, '#ffffff'); Font.draw(p, 'T', 10, 1 + n, GREEN); },
    },
    closeup: {
      edge: '#e0a030', ink: '#fff3c4',
      sign(g, x, y, w, h) {
        clip(g, x, y, w, h, () => {
          sky(g, x, y, w, h + 6); bolt(g, x + 88, y, h); bolt(g, x + w - 84, y, h);
          castle(g, x + 58, y + h, 0.8); castle(g, x + w - 76, y + h, 0.8);
          man(g, x + 14, y + 1); dragon(g, x + w - 58, y, 0.8, 14);
          gold(g, 'VAGUE', x + w / 2, y + Math.round((h - 15) / 2), 3);
        });
      },
      bezel(g, x, y, w, h) { stone(g, x, y, w, h); },
      panel(g, x, y, w, h) {
        clip(g, x, y, w, h, () => {
          sky(g, x, y, w, 100);
          // the best parts go in the gaps between the joystick and the buttons
          bolt(g, x + 90, y, 60); castle(g, x + 62, y + 84, 1.4); castle(g, x + w - 60, y + 90, 1.6);
          dragon(g, x + 102, y + 5, 1.4, 22);
          rocks(g, x, y + 70, w, Math.max(30, h - 70));
          man(g, x + 5, y + 6, Math.min(3, Math.max(1.5, (h - 10) / 26)));
        });
        r(g, '#e0a030', x, y, w, 1); r(g, INK, x, y + 1, w, 1);
      },
    },
  };
})();
