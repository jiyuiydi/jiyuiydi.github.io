'use strict';
// Pavement Puncher: the road and what's under it, everything that drives on it, the town behind it, and the road's own face.
//   PavementPuncher.scenery = { town(g, time, joy), road(g, tiles, under, time), traffic(g, car, y, time), cone(g, x, y, t), ball(g, car, y, by, time), face(g, x, y, mood, time), roller(g, x, y, time), kid(g, x, y, n, time, up) }
//   tiles[lane][col]: 2 is whole, 1 is cracked, 0 is gone. under: 'grass' or 'beach'
(() => {
  const { COLS, LANES, T, LEFT, TOP, KINDS, ballX, noise } = PavementPuncher, W = 256;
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
    } else if (kind === 'police') {                          // both hands on the wheel, all over the road
      const on = Math.floor(time * 7) % 2;
      b('#1a1824', 0, 11, long, 9); b('#f4f4fc', 1, 10, long - 2, 7); b('#22243a', 1, 10, 8, 6); b('#22243a', long - 9, 10, 8, 6); b('#1a1824', 7, 17, 16, 7); b('#f4f4fc', 8, 16, 14, 2); b('#a8e0f0', 9, 14, 5, 4); b('#a8e0f0', 15, 14, 6, 4); b('#e8b838', 13, 8, 4, 3);
      b('#1a1824', 10, 21, 10, 4); b(on ? '#ff3848' : '#7a1c28', 11, 20, 4, 3); b(on ? '#24408a' : '#58a0ff', 15, 20, 4, 3); b(on ? 'rgba(255,60,80,.3)' : 'rgba(90,160,255,.3)', on ? 5 : 13, 26, 12, 9); b('#fff8c0', long - 3, 9, 2, 2); b('#ff5040', 1, 9, 1, 2); wheel(3); wheel(21);
    } else if (kind === 'cones') {                           // it isn't tied down
      b('#1a1824', 0, 12, 31, 7); b('#e8a030', 1, 11, 29, 4); b('#a86818', 1, 8, 29, 1); for (let i = 0; i < 4; i++) if (i < 2 + (car.load || 0)) { const u = 3 + i * 7, j = roll && i % 2; b('#1a1824', u, 24 + j, 6, 12); b('#ff7a20', u + 1, 17 + j, 4, 5); b('#ffffff', u + 1, 19 + j, 4, 1); b('#ff7a20', u + 2, 23 + j, 2, 6); }
      b('#1a1824', 30, 21, 14, 17); b('#e8a030', 31, 20, 12, 14); b('#a8e0f0', 36, 18, 6, 6); b('#ff7a20', 33, 23, 5, 2); b('#fff8c0', 41, 8, 2, 2); b('#ffffff', 0, 9, 1, 2); wheel(5); wheel(33);
    } else if (kind === 'crane') {                           // the wide load. its ball is in ball()
      const hurt = car.sore > 0 && time % 0.12 < 0.06, Y = hurt ? '#ffffff' : '#f0b030', S = hurt ? '#ffffff' : '#b87818';
      b('#1a1824', 0, 13, long, 9); b('#5a5c6a', 1, 12, long - 2, 5); for (let u = 2; u < long - 4; u += 8) { b('#ffd040', u, 11, 4, 3); b('#1a1824', u + 4, 11, 4, 3); }      // stripes
      b('#1a1824', 3, 36, 27, 25); b(Y, 4, 35, 25, 21); b(S, 4, 19, 25, 5); b('#1a1824', 15, 32, 13, 11); b('#a8e0f0', 16, 31, 11, 9); b('#ffffff', 17, 31, 2, 9); b('#e0a878', 20, 28, 5, 6); b('#ff7a20', 19, 31, 7, 3);      // the driver has a hard hat
      b('#1a1824', 5, 40, 6, 5); b('#8a8c98', 6, 39, 4, 4); b('#1a1824', 42, 24, 13, 13); b(Y, 43, 23, 11, 11); b('#a8e0f0', 47, 22, 6, 6); b('#fff8c0', 53, 11, 2, 3); b('#1a1824', 32, 24, 9, 12); b('#ffffff', 33, 23, 7, 8); Font.draw(g, 'W', x + d * (36.5 - long / 2) + 0.5, y - 21 - lift, '#c02830', 1, 0.5);
      wheel(3); wheel(13); wheel(33); wheel(46);
      if (car.turned) for (let i = 0; i < 34; i++) b(i % 6 < 3 ? Y : S, 10 + i * 0.5, 38 + i, 5, 2);
      for (let i = 0; i < car.health; i++) { b('#1a1824', 6 + i * 7, 46, 6, 6); b('#ff4858', 7 + i * 7, 45, 4, 4); }
    } else if (kind === 'truck') {                           // ice cream. it doesn't stop for a punch
      b('#1a1824', 0, 22, 32, 20); b('#fff4f8', 1, 21, 30, 17); b('#ff9ac8', 1, 9, 30, 5); b('#1a1824', 6, 19, 16, 8); b('#a8e0f0', 7, 18, 14, 6); b('#ff9ac8', 5, 20, 18, 2); b('#ffffff', 8, 20, 3, 2); b('#ffffff', 14, 20, 3, 2);
      b('#1a1824', 31, 17, 13, 15); b('#ff9ac8', 32, 16, 11, 13); b('#a8e0f0', 36, 15, 6, 5); b('#fff8c0', 41, 7, 3, 2); b('#e0a050', 25, 25, 3, 4); b('#fff0f8', 24, 29, 5, 4); b('#e84838', 26, 31, 2, 2); wheel(5); wheel(33);
    } else {
      b('#1a1824', 0, 10, long, 8); b(body, 1, 9, long - 2, 6); b(dark, 1, 5, long - 2, 2); b('#1a1824', 6, 15, 15, 6); b(body, 7, 14, 13, 2); b('#a8e0f0', 8, 12, 5, 4); b('#a8e0f0', 14, 12, 5, 4); b('#ffffff', 10, 12, 1, 4); b('#fff8c0', long - 3, 8, 2, 2); b('#ff5040', 1, 8, 1, 2); wheel(3); wheel(19);
    }
    if (!car.turned && Math.floor(time * 8) % 2) b('rgba(255,248,192,.35)', long, 8, 6, 4);
  }
  function cone(g, x, y, t) {                                // x, y: the middle of its foot. t: how long since it fell off
    const up = t < 0.35 ? Math.abs(Math.cos(t / 0.35 * Math.PI * 1.5)) * 14 * (1 - t / 0.35) + (0.35 - t) * 26 : 0; y = Math.round(y - up);
    r(g, 'rgba(16,12,30,.4)', x - 8, y + up, 17, 3); r(g, '#1a1824', x - 8, y - 4, 17, 6); r(g, '#ff7a20', x - 7, y - 3, 15, 4); r(g, '#c04a10', x - 7, y, 15, 1);
    for (let j = 0; j < 16; j++) { const w = Math.max(1, Math.round(5.5 - j * 0.32)); r(g, '#1a1824', x - w - 1, y - 4 - j, w * 2 + 3, 1); r(g, j > 4 && j < 8 || j > 11 && j < 14 ? '#ffffff' : '#ff7a20', x - w, y - 4 - j, w * 2 + 1, 1); r(g, 'rgba(120,30,0,.3)', x + w - 1, y - 4 - j, 2, 1); }
    r(g, '#1a1824', x - 1, y - 22, 3, 3); r(g, '#ffe0c0', x, y - 21, 1, 2);
  }
  // The crane's arm and its ball. y: the road under the truck, by: the road under the ball, which leans out over the other lanes
  function ball(g, car, y, by, time) {
    const d = car.dir, bx = ballX(car), tx = bx, ty = y - 84, out = by - y, high = 13 + Math.abs(out) * 0.22 + (car.knocked > 0 ? Math.sin(car.knocked / 0.9 * Math.PI) * 26 : 0), px = bx + (car.knocked > 0 ? d * -Math.sin(car.knocked / 0.9 * Math.PI) * 24 : 0), Y = '#f0b030', S = '#b87818';
    const sx = car.x - d * 12, sy = y - 34; for (let i = 0; i <= 40; i++) { const u = sx + (tx - sx) * i / 40, v = sy + (ty - sy) * i / 40; r(g, '#1a1824', u - 4, v - 3, 9, 7); } for (let i = 0; i <= 40; i++) { const u = sx + (tx - sx) * i / 40, v = sy + (ty - sy) * i / 40; r(g, i % 5 < 2 ? S : Y, u - 3, v - 2, 7, 5); r(g, '#ffe080', u - 3, v - 2, 7, 1); }
    disc(g, 'rgba(16,12,30,.45)', px, by, 12, 4); const cy = by - high; for (let i = 0; i < 12; i++) { const u = tx + (px - tx) * i / 12, v = ty + (cy - 10 - ty) * i / 12; r(g, '#1a1824', u - 1, v, 3, 5); r(g, i % 2 ? '#8a8c98' : '#c8cad8', u, v, 1, 4); }
    const white = car.sore > 0 && time % 0.12 < 0.06; disc(g, '#1a1824', px, cy, 12); disc(g, white ? '#ffffff' : '#4a4c5c', px, cy, 11); disc(g, white ? '#ffffff' : '#686a7c', px - 2, cy - 2, 8); disc(g, '#9a9cb0', px - 4, cy - 5, 3); r(g, '#ffffff', px - 5, cy - 7, 2, 2); r(g, '#1a1824', px - 3, cy - 14, 7, 4);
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
  PavementPuncher.scenery = { town, road, traffic, cone, ball, face, roller, kid };
})();
