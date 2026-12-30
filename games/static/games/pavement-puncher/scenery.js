'use strict';
// Pavement Puncher: the road and what's under it, everything that drives on it, the town behind it, and the road's own face.
//   PavementPuncher.scenery = { town(g, time, joy), road(g, tiles, under, time), traffic(g, car, y, time), face(g, x, y, mood, time), roller(g, x, y, time), kid(g, x, y, n, time, up) }
//   tiles[lane][col]: 2 is whole, 1 is cracked, 0 is gone. under: 'grass' or 'beach'
(() => {
  const { COLS, LANES, T, LEFT, TOP, KINDS, noise } = PavementPuncher, W = 256;
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = (g, c, x, y, a, b = a) => { for (let j = -Math.floor(b); j <= b; j++) { const k = Math.round(a * Math.sqrt(1 - (j / (b + 0.5)) ** 2)); r(g, c, x - k, y + j, k * 2 + 1, 1); } };

  // ---- the road ----
  const made = new Map();
  function tile(state, lane, v, sides, under) {              // sides: is there asphalt to the left, right, above, and below?
    const key = [state, lane, v, sides, under].join();
    if (made.has(key)) return made.get(key);
    const c = makeCanvas(T, T), g = c.getContext('2d'), seed = v * 31 + lane * 7;
    if (state) {
      r(g, '#50525f', 0, 0, T, T);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const n = noise(x + seed * 24, y + lane * 24); if (n > 0.86) r(g, '#5e606e', x, y, 1, 1); else if (n < 0.12) r(g, '#434552', x, y, 1, 1); }
      if (lane === 2) { r(g, '#e8b838', 0, 0, T, 1); r(g, '#e8b838', 0, 3, T, 1); } else if (lane) r(g, '#d8d8e0', 5, 0, 13, 1);
      if (state === 1) for (let n = 0; n < 6; n++) {
        let x = 12, y = 12, a = n * 1.05 + noise(seed, n) * 0.8;
        for (let i = 0; i < 13; i++) { a += (noise(seed + n, i) - 0.5) * 1.3; x += Math.cos(a); y += Math.sin(a); r(g, '#1e1c28', x, y, i < 6 ? 2 : 1, 1); r(g, '#7c7e8c', x, y + 1, 1, 1); if (i === 7 && n % 2) for (let k = 0; k < 5; k++) r(g, '#1e1c28', x + Math.cos(a + 1.2) * k, y + Math.sin(a + 1.2) * k, 1, 1); }
      }
    } else {
      const [base, light, dark] = under === 'grass' ? ['#4c9c40', '#74c452', '#357a38'] : ['#ecd08a', '#fbe8b0', '#d0ac64'];
      r(g, base, 0, 0, T, T);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const n = noise(x + seed * 24, y + lane * 31); if (n > 0.86) r(g, light, x, y, 1, under === 'grass' ? 2 : 1); else if (n < 0.1) r(g, dark, x, y, 1, 1); }
      const x = 6 + Math.floor(noise(seed, 3) * 11), y = 9 + Math.floor(noise(seed, 4) * 8);
      if (under === 'grass') { if (v % 3 !== 2) for (const [i, j] of [[0, 0], [5, 4], [-3, 6]].slice(0, 1 + v % 3)) { const f = ['#ffffff', '#ff9ac8', '#ffe04a'][(v + i + 3) % 3]; r(g, f, x + i - 1, y + j, 3, 1); r(g, f, x + i, y + j - 1, 1, 3); r(g, '#f0a030', x + i, y + j, 1, 1); } }
      else if (v === 0) { for (const [i, j] of [[0, -3], [-3, -1], [3, -1], [-2, 2], [2, 2]]) { r(g, '#f07a50', x + i, y + j, 2, 2); r(g, '#f07a50', x + i / 2, y + j / 2, 2, 2); } r(g, '#ffb088', x, y, 1, 1); } else if (v === 2) { disc(g, '#ffffff', x, y, 2); r(g, '#e8a0b0', x - 1, y - 1, 1, 3); r(g, '#e8a0b0', x + 1, y - 1, 1, 3); }
      for (let i = 0; i < T; i++) for (const [n, deep, put] of [[0, 0, d => [d, i]], [1, 0, d => [T - 1 - d, i]], [2, 3, d => [i, d]], [3, 0, d => [i, T - 1 - d]]]) {
        if (!sides[n]) continue;                             // the broken edge, and the thickness of the road
        const jag = 1 + Math.floor(noise(Math.floor(i / 3) + seed, n * 5 + lane) * 3.6);
        for (let d = 0; d < jag + deep + 2; d++) { const [px, py] = put(d); r(g, d < jag ? '#5a5c6a' : d < jag + 1 ? '#8a8c98' : d < jag + 1 + deep ? '#2c2a36' : 'rgba(20,16,40,.4)', px, py, 1, 1); }
      }
    }
    made.set(key, c); return c;
  }
  function road(g, tiles, under) {
    const is = (l, c) => l < 0 || l >= LANES || c < 0 || c >= COLS || tiles[l][c] > 0;
    r(g, '#50525f', 0, TOP, W, LANES * T); for (let l = 1; l < LANES; l++) if (l === 2) { r(g, '#e8b838', 0, TOP + 48, W, 1); r(g, '#e8b838', 0, TOP + 51, W, 1); }
    for (let l = 0; l < LANES; l++) for (let c = 0; c < COLS; c++) g.drawImage(tile(tiles[l][c], l, (c * 5 + l * 3) % 7 % 4, tiles[l][c] ? '' : [is(l, c - 1), is(l, c + 1), is(l - 1, c), is(l + 1, c)], under), LEFT + c * T, TOP + l * T);
    r(g, '#a8a4b0', 0, TOP - 9, W, 7); r(g, '#c4c0cc', 0, TOP - 9, W, 1); r(g, '#6c6878', 0, TOP - 2, W, 2); for (let x = 12; x < W; x += 24) r(g, '#8c8896', x, TOP - 8, 1, 6);
    r(g, '#c4c0cc', 0, TOP + LANES * T, W, 2); r(g, '#8c8896', 0, TOP + LANES * T + 2, W, 14);
  }

  // ---- the town ----
  const SHOPS = [['#c86a4a', 40, 'PIZZA', '#ffe04a'], ['#6a88b8', 30, 'SHOES', '#ffffff'], ['#d8a850', 46, 'HOTEL', '#ff8a7a'], ['#7aa878', 28, 'PLANTS', '#ffffff'], ['#a878b0', 38, 'RECORDS', '#ffe04a'], ['#c87a90', 32, 'CAKES', '#ffffff']];
  let backdrop = null;
  function town(g, time, joy = 0) {
    if (!backdrop) {
      backdrop = makeCanvas(W, TOP); const b = backdrop.getContext('2d');
      ['#4a5ab0', '#6a78c8', '#9a8ed0', '#d8a0c0', '#f8c0a0', '#ffdca0'].forEach((c, i) => r(b, c, 0, i * 15, W, 30));
      for (let x = 0; x < W; x += 3) { const h = 16 + noise(Math.floor(x / 15), 2) * 26; r(b, '#8a7cb8', x, 92 - h, 3, 60); if (noise(x, 4) > 0.5) r(b, '#b8a4cc', x, 98 - h, 1, 2); }
      SHOPS.forEach(([c, h, name, ink], i) => {
        const x = i * 43 - 1, y = TOP - 9 - h; r(b, '#2a2438', x, y - 1, 43, h + 1); r(b, c, x + 1, y, 41, h); r(b, 'rgba(255,255,255,.25)', x + 1, y, 41, 2); r(b, 'rgba(20,10,40,.25)', x + 36, y, 6, h);
        for (let j = y + 5; j < TOP - 34; j += 9) for (let k = 0; k < 4; k++) { r(b, '#2a2438', x + 5 + k * 9, j, 6, 6); r(b, (i + k + j) % 3 ? '#ffe8a0' : '#5a6a98', x + 6 + k * 9, j + 1, 4, 4); }
        r(b, '#2a2438', x + 3, TOP - 27, 37, 8); Font.draw(b, name, x + 21, TOP - 25, ink, 1, 0.5); r(b, '#2a2438', x + 4, TOP - 18, 34, 9); r(b, '#9ad0e0', x + 5, TOP - 17, 20, 7); r(b, '#e8f8ff', x + 7, TOP - 17, 3, 7); r(b, '#6a4a3a', x + 28, TOP - 17, 8, 8);
      });
    }
    g.drawImage(backdrop, 0, 0);
    for (let i = 0; i < 9; i++) { const n = (i * 2) % 6, x = n * 43 + 8 + i * 13 % 28; kid(g, x, TOP - 10 - SHOPS[n][1] - (joy > 0 ? Math.abs(Math.sin(time * 9 + i)) * 4 : 0), i, time, joy > 0); }      // watching from the roofs, where it's safe
  }
  function kid(g, x, y, n, time, up) {                       // standing on y, 7 tall
    x = Math.round(x); y = Math.round(y);
    r(g, ['#e0605a', '#4a90d8', '#50b070', '#ffcf5a', '#b070d0'][n % 5], x, y - 4, 3, 3); r(g, '#2a2848', x, y - 1, 1, 1); r(g, '#2a2848', x + 2, y - 1, 1, 1);
    r(g, ['#f0c090', '#8a5a3a', '#d8a070', '#5a3a24'][n % 4], x, y - 7, 3, 3); r(g, ['#2c1c14', '#a84820', '#1c1410'][n % 3], x, y - 8, 3, 1 + n % 2);
    if (up) { r(g, '#f0c090', x - 1, y - 6, 1, 2); r(g, '#f0c090', x + 3, y - 6, 1, 2); }
  }

  // ---- traffic ----
  const PAINT = [['#e84838', '#a82828'], ['#4088e0', '#2858a0'], ['#50b868', '#30784a'], ['#f0f0f8', '#a8a8b8'], ['#b868d0', '#784090']];
  function traffic(g, car, y, time) {
    const { kind, x } = car, { long } = KINDS[kind], back = car.turned ? -1 : 1, d = car.dir * back, [body, dark] = PAINT[car.paint];
    const lift = Math.round(car.hop + (car.turned ? Math.max(0, Math.sin(Math.min(1, car.spin / 0.45) * Math.PI)) * 13 : 0)), roll = Math.floor(car.x / 3) & 1;
    const b = (c, u, v, w, h) => r(g, c, d > 0 ? x - long / 2 + u : x + long / 2 - u - w, y - v - lift, w, h);      // u from its back bumper, v up from the road
    r(g, 'rgba(16,12,30,.4)', x - long / 2 + 1, y - 1, long - 2, 3);
    const wheel = u => { b('#16141e', u, 6, 6, 6); b(roll ? '#8a8c98' : '#b8bac8', u + 2, 4, 2, 2); };
    if (kind === 'bike') {
      wheel(0); wheel(9); b(body, 3, 8, 9, 3); b(dark, 3, 6, 6, 1); b('#d8d8e0', 11, 11, 1, 5); b('#2a2848', 5, 11, 4, 3); b('#e8dcc0', 5, 16, 5, 6); b('#c0a888', 9, 14, 3, 2); b(body, 6, 20, 5, 5); b('#a8e0f0', 9, 19, 2, 2); b('#fff8c0', 13, 9, 2, 2);
    } else if (kind === 'truck') {                           // ice cream. it doesn't stop for a punch
      b('#1a1824', 0, 22, 32, 20); b('#fff4f8', 1, 21, 30, 17); b('#ff9ac8', 1, 9, 30, 5); b('#1a1824', 6, 19, 16, 8); b('#a8e0f0', 7, 18, 14, 6); b('#ff9ac8', 5, 20, 18, 2); b('#ffffff', 8, 20, 3, 2); b('#ffffff', 14, 20, 3, 2);
      b('#1a1824', 31, 17, 13, 15); b('#ff9ac8', 32, 16, 11, 13); b('#a8e0f0', 36, 15, 6, 5); b('#fff8c0', 41, 7, 3, 2); b('#e0a050', 25, 25, 3, 4); b('#fff0f8', 24, 29, 5, 4); b('#e84838', 26, 31, 2, 2); wheel(5); wheel(33);
    } else {
      b('#1a1824', 0, 10, long, 8); b(body, 1, 9, long - 2, 6); b(dark, 1, 5, long - 2, 2); b('#1a1824', 6, 15, 15, 6); b(body, 7, 14, 13, 2); b('#a8e0f0', 8, 12, 5, 4); b('#a8e0f0', 14, 12, 5, 4); b('#ffffff', 10, 12, 1, 4); b('#fff8c0', long - 3, 8, 2, 2); b('#ff5040', 1, 8, 1, 2); wheel(3); wheel(19);
    }
    if (!car.turned && Math.floor(time * 8) % 2) b('rgba(255,248,192,.35)', long, 8, 6, 4);
  }
  function roller(g, x, y, time) {                           // the road crew's
    r(g, '#1a1824', x - 20, y - 26, 34, 20); r(g, '#f0b030', x - 19, y - 25, 32, 14); r(g, '#1a1824', x - 16, y - 42, 20, 18); r(g, '#f0b030', x - 17, y - 43, 22, 3); r(g, '#a8e0f0', x - 14, y - 39, 16, 13);
    r(g, '#e8a070', x - 8, y - 36, 5, 6); r(g, '#ff8a30', x - 10, y - 39, 9, 3); r(g, '#ff8a30', x - 9, y - 30, 7, 5);
    disc(g, '#1a1824', x - 14, y - 8, 9); disc(g, '#6c6e7c', x - 14, y - 8, 5); disc(g, '#1a1824', x + 16, y - 11, 13); disc(g, '#a8aab8', x + 16, y - 11, 11); const a = time * 5; for (let i = 0; i < 3; i++) r(g, '#6c6e7c', x + 15 + Math.cos(a + i * 2.1) * 7, y - 12 + Math.sin(a + i * 2.1) * 7, 3, 3);
  }

  // ---- the road, in person. it rears up, with lamps for eyes and a crosswalk for teeth ----
  function face(g, x, y, mood = 'mean', time = 0) {          // y: the ground under it. 84 wide and 96 tall
    const wob = j => Math.round(Math.sin(j / 15 + time * 2) * 2), wide = j => 28 + Math.round((j / 96) ** 2 * 14);
    for (let j = 0; j < 96; j++) {
      const k = wide(j), cx = x + wob(j), Y = y - 96 + j, jag = j < 5 ? Math.round(noise(j, 5) * 6 + (5 - j) * 3) : 0;
      r(g, '#1a1824', cx - k - 2 + jag, Y, k * 2 + 4 - jag * 2, 1); r(g, '#50525f', cx - k + jag, Y, k * 2 - jag * 2, 1); r(g, '#70727f', cx - k + jag, Y, 3, 1); r(g, '#3a3a48', cx + k - 6 - jag, Y, 6, 1);
      for (let i = -k + 6; i < k - 8; i++) { const n = noise(i, j); if (n > 0.93) r(g, '#646672', cx + i, Y, 1, 1); else if (n < 0.06) r(g, '#40424e', cx + i, Y, 1, 1); }
      if (j < 26 && j > 4 || j > 82) r(g, '#e8b838', cx - 3, Y, 2, 1), r(g, '#e8b838', cx + 2, Y, 2, 1);
    }
    const X = x + wob(34), lamp = mood === 'hurt' ? '#58e078' : mood === 'glad' ? '#ffd040' : '#ff4838';      // green for go away
    for (const s of [-1, 1]) {
      const ex = X + s * 14, ey = y - 60; disc(g, '#1a1824', ex, ey, 10); disc(g, '#2c2a38', ex, ey, 8);
      if (mood === 'hurt') for (let i = -4; i <= 4; i++) { r(g, lamp, ex + i, ey + i, 2, 1); r(g, lamp, ex + i, ey - i, 2, 1); } else { disc(g, lamp, ex, ey, 6); r(g, '#ffffff', ex - 3, ey - 4, 3, 2); r(g, '#1a1824', ex - s * 2, ey - 1, 3, 4); }
      if (mood !== 'hurt') for (let i = -11; i <= 11; i++) r(g, '#1a1824', ex + i, ey - 11 + (mood === 'mean' ? -s * i * 0.45 + 3 : Math.abs(i) * 0.3), 1, 5);
    }
    disc(g, '#1a1824', x + wob(50), y - 45, 6, 4); disc(g, '#7c7e8a', x + wob(50), y - 46, 5, 3); for (let i = -3; i < 4; i += 2) r(g, '#1a1824', x + wob(50) + i, y - 47, 1, 3);      // a manhole
    const M = x + wob(66), open = mood === 'hurt' ? 7 : 15; r(g, '#1a1824', M - 25, y - 37, 50, open + 4);
    for (let i = 0; i < 6; i++) r(g, i % 3 === 1 && mood === 'hurt' ? '#1a1824' : '#f4f4f8', M - 23 + i * 8, y - 35, 6, open); r(g, '#b8b8c4', M - 23, y - 36 + open, 46, 1);
  }
  PavementPuncher.scenery = { town, road, traffic, face, roller, kid };
})();
