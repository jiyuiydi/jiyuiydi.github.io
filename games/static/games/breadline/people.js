'use strict';
// Breadline: the people and the bread.
Breadline.draw = (() => {
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const SKIN = ['#ffd8b0', '#f0b888', '#c88858', '#8a5a3a', '#6a4430'], HAIR = ['#3a2418', '#7a4a24', '#e0b050', '#c8c8d0', '#1c1820', '#b85030'];
  const COAT = ['#e0605a', '#4a90d8', '#50b070', '#b070d0', '#e8a040', '#40b0b0', '#e080b0', '#8a98e0'], faded = {};
  // A hungry one is the same person with the color gone out of them
  const fade = c => faded[c] || (faded[c] = '#' + [1, 3, 5].map((i, n) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.2 + [44, 52, 82][n]).toString(16).padStart(2, '0')).join(''));

  // One person in a 16 x 16 square. mood: hungry, eager (about to be fed, reaching up), fed (holding bread), glad (fed, hands free)
  function person(g, x, y, who, mood, time) {
    x = Math.round(x); y = Math.round(y);
    const baker = who === 'baker', n = baker ? 3 : Math.abs(who * 7919 % 9973), up = mood === 'eager', fed = mood === 'fed' || mood === 'glad', c = mood === 'hungry' && !baker ? fade : a => a;
    const skin = c(SKIN[n % 5]), hair = c(HAIR[(n >> 2) % 6]), coat = c(baker ? '#f4f0e8' : COAT[(n >> 4) % 8]), style = baker ? 9 : (n >> 3) % 5, dark = mood === 'hungry' && !baker ? '#1c2238' : '#1a1626', k = up ? -1 : 0;
    r(g, dark, x + 1, y + 10, 14, 6); r(g, coat, x + 2, y + 11, 12, 5);
    if (up) for (const side of [0, 1]) {               // both arms in the air, waving
      const ax = side ? x + 13 : x, high = y - 2 + (Math.floor(time * 7 + n + side) % 2);
      r(g, dark, ax, high, 3, y + 13 - high); r(g, coat, ax + (side ? 0 : 1), high + 4, 2, y + 9 - high); r(g, skin, ax + (side ? 0 : 1), high + 1, 2, 3);
    }
    r(g, dark, x + 3, y + 1 + k, 10, 10); r(g, skin, x + 4, y + 2 + k, 8, 8);
    if (style === 0) r(g, hair, x + 4, y + 1 + k, 8, 3);
    if (style === 1) { r(g, hair, x + 3, y + 1 + k, 10, 3); r(g, hair, x + 3, y + 3 + k, 2, 7); r(g, hair, x + 11, y + 3 + k, 2, 7); }
    if (style === 2) { r(g, coat, x + 4, y + k, 8, 3); r(g, hair, x + 3, y + 3 + k, 10, 1); }                        // a hat to match
    if (style === 3) { r(g, coat, x + 3, y + 1 + k, 10, 3); r(g, coat, x + 3, y + 3 + k, 1, 7); r(g, coat, x + 12, y + 3 + k, 1, 7); }     // a scarf over the hair
    if (style === 4) { r(g, hair, x + 4, y + 1 + k, 8, 2); r(g, hair, x + 6, y - 1 + k, 4, 2); }                     // a bun
    if (style === 9) { r(g, '#ffffff', x + 3, y - 3 + k, 10, 4); r(g, '#ffffff', x + 4, y + k, 8, 2); }
    const blink = !up && (time * 0.7 + n * 0.37) % 4 < 0.12;
    if (blink) { r(g, dark, x + 5, y + 6, 2, 1); r(g, dark, x + 9, y + 6, 2, 1); } else if (up) for (const ex of [4, 9]) { r(g, dark, x + ex, y + 4, 1, 1); r(g, dark, x + ex + 1, y + 3, 1, 1); r(g, dark, x + ex + 2, y + 4, 1, 1); } else { r(g, dark, x + 6, y + 5, 1, 2); r(g, dark, x + 9, y + 5, 1, 2); }
    if (up) { r(g, '#8a1424', x + 6, y + 5, 4, 4); r(g, '#8a1424', x + 5, y + 6, 6, 2); r(g, '#ff8a8a', x + 6, y + 7, 4, 1); r(g, '#ff8a8a', x + 7, y + 8, 2, 1); } else if (fed) { r(g, dark, x + 6, y + 8, 4, 1); r(g, dark, x + 5, y + 7, 1, 1); r(g, dark, x + 10, y + 7, 1, 1); } else r(g, dark, x + 7, y + 8, 2, 1);
    if (mood === 'fed') { r(g, dark, x + 3, y + 10, 10, 5); r(g, '#e09a40', x + 4, y + 11, 8, 3); r(g, '#ffcf7a', x + 4, y + 11, 8, 1); r(g, '#a8601c', x + 6, y + 12, 1, 2); r(g, '#a8601c', x + 9, y + 12, 1, 2); }
  }

  // One lump, 16 x 16. joined: is there more of the same to the left, right, above, below? done: 0 is dough, 1 is baked
  // Every outside corner is round, so a loaf looks rolled by hand. Each kind is painted once and kept
  const lumps = {}, ROUND = 7;
  function lump(joined, stage) {
    const [left, right, above, below] = joined, c = makeCanvas(16, 16), g = c.getContext('2d');
    const [edge, body, light, shade, cut, deep] = [['#b0a080', '#fff4d8', '#ffffff', '#ecdcb4', '#ffffff', '#dccba0'], ['#a88a58', '#ffe6b0', '#fff8e0', '#ecca90', '#fff8e0', '#d0ac70'], ['#7a4416', '#dc9238', '#f8b850', '#b8702a', '#ffe0a0', '#a05a1c']][stage];
    const x0 = left ? -99 : 1, x1 = right ? 99 : 14, y0 = above ? -99 : 1, y1 = below ? 99 : 14;      // a side that goes on has no edge here
    const inside = (x, y) => {
      if (x < x0 || x > x1 || y < y0 || y > y1) return false;
      const dx = Math.max(x0 + ROUND - 0.5 - x, x - (x1 - ROUND + 0.5), 0), dy = Math.max(y0 + ROUND - 0.5 - y, y - (y1 - ROUND + 0.5), 0);
      return dx * dx + dy * dy <= ROUND * ROUND;
    };
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (!inside(x, y)) continue;
      const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      r(g, rim ? edge : !inside(x, y - 4) ? light : !inside(x, y + 3) ? shade : body, x, y, 1, 1);
    }
    for (let n = 0; n < 6; n++) { r(g, deep, 5 + n, 11 - n, 2, 1); r(g, cut, 5 + n, 10 - n, 1, 1); }      // the baker's slash
    return c;
  }
  function bread(g, x, y, joined, done) {
    const all = [0, 1, 2, 3].map(n => !!joined[n]), stage = done >= 1 ? 2 : done > 0 ? 1 : 0, key = all.map(Number).join('') + stage;
    g.drawImage(lumps[key] || (lumps[key] = lump(all, stage)), Math.round(x), Math.round(y));
  }
  return { person, bread };
})();
