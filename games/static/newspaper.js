'use strict';
// The town's newspaper. It has one front page for every big change in how people play video games: the years in which the arcade's sign changes (History.eras).
//   Newspaper.years(from, to)   the years with a front page, after from and up to to. timeline.js stops at those
//   Newspaper.open(year, done)  holds up the one of that year. done: called when it's put down
//   NEWS[year]    head: the headline, up to three lines. text: what happened. aside: something small in the corner. price. photo(g, w, h): painted in color, and printed in gray
// History's reasons for all this are in history.js. Like everything here, the news never names a real game.
const Newspaper = (() => {
  const W = 176, H = 204, PW = 160, PH = 68, INK = '#26222c', PAPER = '#e9e2d0', { adults, kids } = Mannequin;
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const who = (g, look, x, y, dir, pose = 'stand') => Mannequin.draw(g, look, x, y, dir, pose);
  const cabinet = (g, { art }, x, y) => {            // one of the arcade's, from the front. x, y: its top left corner
    r(g, '#101018', x - 1, y - 1, 18, 59);
    for (const [part, from, tall] of [['sign', 0, 11], ['front', 34, 23]]) { g.save(); g.beginPath(); g.rect(x, y + from, 16, tall); g.clip(); g.translate(x, y + from); art[part](g, 16, tall); g.restore(); }
    r(g, '#ffffff', x + 2, y + 13, 12, 13); r(g, '#16141e', x + 5, y + 16, 3, 3); r(g, '#16141e', x + 9, y + 21, 3, 2); r(g, '#8a8698', x, y + 29, 16, 5); r(g, '#101018', x + 4, y + 27, 2, 4); r(g, '#ffffff', x + 10, y + 31, 2, 2);
  };
  const room = (g, w, h, wall, floor) => { r(g, wall, 0, 0, w, h); r(g, floor, 0, h - 20, w, 20); };
  const ball = (g, c, x, y, q) => { for (let j = -q; j <= q; j++) { const k = Math.round(Math.sqrt(q * q - j * j)); r(g, c, x - k, y + j, k * 2, 1); } };
  const pc = (g, x, y, glow = '#8ab8e8') => { r(g, '#8a8270', x, y, 26, 21); r(g, '#d8d0b8', x, y, 25, 20); r(g, '#101018', x + 3, y + 3, 19, 13); r(g, glow, x + 4, y + 4, 17, 11); r(g, '#b0a890', x + 6, y + 21, 14, 3); r(g, '#d8d0b8', x - 3, y + 24, 32, 6); };

  const NEWS = {
    1971: {
      head: 'MACHINE EATS COINS, GIVES NOTHING BACK', price: 'A DIME', aside: 'PINBALL SAYS IT IS NOT WORRIED.',
      text: 'IT IS CALLED A "VIDEO GAME." YOU FLY A SPACESHIP ON A TV, AND THEN YOU PAY TO DO IT AGAIN. PEOPLE LINE UP.',
      photo(g, w, h) {
        room(g, w, h, '#6a7088', '#b0a898');
        r(g, '#f4f0e0', 66, 16, 28, 46); ball(g, '#f4f0e0', 80, 16, 14); ball(g, '#f4f0e0', 80, 48, 17); r(g, '#f4f0e0', 62, 58, 36, 5);      // the first ones were all curves
        r(g, '#101018', 69, 10, 22, 17); for (let i = 0; i < 9; i++) r(g, '#ffffff', 71 + i * 7 % 19, 12 + i * 5 % 13, 1, 1); r(g, '#ffffff', 79, 17, 3, 4); r(g, '#4a4a58', 70, 34, 20, 5); for (let i = 0; i < 4; i++) r(g, '#f4f0e0', 72 + i * 5, 35, 2, 2);
        who(g, adults[2], 44, 62, 0); who(g, adults[1], 24, 58, 0); who(g, adults[0], 118, 60, 2, 'dismay'); who(g, adults[3], 140, 64, 2);
      },
    },
    1980: {
      head: 'HUNGRY YELLOW CIRCLE EATS THE WHOLE TOWN', price: 'ONE QUARTER', aside: 'LOST: ONE POCKET OF QUARTERS. ASK AT THE ARCADE.',
      text: 'EVERYONE HAS THE FEVER. THERE ARE SONGS ABOUT IT, AND LUNCH BOXES. THE BANK IS OUT OF QUARTERS.',
      photo(g, w, h) {
        r(g, '#22223a', 0, 0, w, h);
        for (let i = 0; i < 9; i++) { const k = 18 + i * 13 % 24; r(g, '#5a5a78', 92 + i * 9, h - k, 8, k); for (let j = h - k + 3; j < h - 3; j += 5) r(g, '#ffe8a0', 94 + i * 9, j, 2, 2); }
        for (let i = 0; i < 5; i++) ball(g, '#fff4d0', 82 + i * 17, 22, 3);
        for (let j = -28; j <= 28; j++) { const k = Math.round(Math.sqrt(784 - j * j)), cut = Math.max(0, Math.abs(j) * 1.5); r(g, '#fffbe0', 44 - k, 34 + j, k + Math.min(k, cut), 1); }
        ball(g, '#22223a', 46, 18, 3);
      },
    },
    1984: {
      head: 'VIDEO GAMES ARE OVER, SAY EXPERTS', price: 'ONE QUARTER, PLEASE', aside: 'NEW IN TOWN: PANTS, WHERE THE ARCADE WAS.',
      text: 'TOO MANY GAMES, AND TOO MANY BAD ONES. SHOPS CAN\'T GIVE THEM AWAY. "IT WAS ONLY A FAD," SAYS A MAN WHO SELLS PANTS.',
      photo(g, w, h) {
        room(g, w, h, '#8a8494', '#c8c0b0');
        for (let i = 0; i < 26; i++) { const row = i < 11 ? 0 : i < 19 ? 1 : i < 24 ? 2 : 3, first = [0, 11, 19, 24][row], x = 26 + row * 6 + (i - first) * 11 - i * 7 % 4, y = h - 14 - row * 9 + i * 5 % 4; r(g, '#101018', x, y, 12, 11); r(g, ['#4a4a58', '#7a4a3a', '#5a6a88'][i % 3], x + 1, y + 1, 10, 9); r(g, '#f4f0e0', x + 2, y + 2, 8, 4); }
        r(g, '#4a3424', 70, 4, 3, 26); r(g, '#101018', 46, 1, 52, 20); r(g, '#ffffff', 47, 2, 50, 18); Font.draw(g, 'ALL GAMES', 72, 5, '#101018', 1, 0.5); Font.draw(g, 'ONE PENNY', 72, 12, '#101018', 1, 0.5);
        who(g, kids[2], 14, 64, 0, 'dismay'); who(g, adults[0], 150, 64, 2);
      },
    },
    1991: {
      head: 'TWO FIGHTERS, ONE VERY LONG LINE', price: 'TWO QUARTERS', aside: 'PANTS STORE CLOSES. ALL PANTS MUST GO.',
      text: 'THE ARCADE IS BACK, AND IT IS SUPER. THE GAMES ARE FULL OF KICKS AND FIREBALLS. PUT YOUR QUARTER ON THE GLASS AND WAIT.',
      photo(g, w, h) {
        room(g, w, h, '#4a4a6a', '#a89c94');
        for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; for (let d = 9 + i % 3 * 3; d < 26; d++) r(g, '#ffffff', 80 + Math.cos(a) * d, 28 + Math.sin(a) * d * 0.8, 1, 1); }
        ball(g, '#ffffff', 80, 28, 8);
        who(g, { ...adults[1], cache: {} }, 50, 58, 0, 'pump0'); who(g, { ...adults[3], cache: {} }, 110, 58, 2, 'pump0');
        for (let i = 0; i < 12; i++) { const x = 6 + i * 13.5, y = h - 5 + i * 5 % 4; ball(g, '#16141e', x, y - 3, 5); r(g, '#16141e', x - 7, y + 2, 14, 6); }      // everybody else
      },
    },
    1994: {
      head: 'COFFEE NOW COMES WITH INTERNET', price: 'TWO QUARTERS', aside: 'ASK US: WHAT IS A WEBSITE? WE WILL LOOK IT UP.',
      text: 'AT THE NEW CAFE YOU CAN TALK TO SOMEONE ON THE OTHER SIDE OF THE WORLD. THEY ARE ALSO AT A CAFE.',
      photo(g, w, h) {
        room(g, w, h, '#a08c78', '#6a4a34'); r(g, '#c89868', 20, 50, 120, 5); r(g, '#5a3a24', 26, 55, 4, 13); r(g, '#5a3a24', 130, 55, 4, 13);
        pc(g, 62, 20); Font.draw(g, 'WWW', 75, 27, '#101018', 1, 0.5);
        r(g, '#ffffff', 106, 40, 14, 10); r(g, '#ffffff', 120, 42, 4, 1); r(g, '#ffffff', 123, 42, 1, 5); r(g, '#ffffff', 120, 46, 4, 1); r(g, '#3a2418', 107, 40, 12, 2); r(g, '#e0dcd0', 103, 50, 20, 1);
        for (const x of [109, 113, 117]) for (let j = 0; j < 14; j++) r(g, '#ffffff', x + Math.sin(j / 2 + x) * 1.5, 36 - j, 1, 1);
        who(g, adults[3], 38, 64, 0); r(g, '#2c2c38', 128, 6, 26, 16); Font.draw(g, 'OPEN', 141, 12, '#ffffff', 1, 0.5);
      },
    },
    1999: {
      head: 'TEN FRIENDS, TEN PCS, NO SUNLIGHT', price: 'THREE QUARTERS', aside: 'WEATHER: NOBODY KNOWS. NOBODY WENT OUT.',
      text: 'THEY PLAY EACH OTHER ALL NIGHT IN ONE HOT ROOM, ON PCS TIED TOGETHER WITH WIRE. THE WINNER GETS THE LAST CHIP.',
      photo(g, w, h) {
        room(g, w, h, '#2a2a3c', '#4a4654'); for (let i = 0; i < 5; i++) { ball(g, '#4a5a80', 23 + i * 30, 24, 15); }
        r(g, '#8a7a68', 0, 46, w, 4); for (let i = 0; i < 5; i++) { pc(g, 10 + i * 30, 16, '#d8f0ff'); r(g, '#101018', 18 + i * 30, 22, 9, 1); r(g, '#101018', 16 + i * 30, 25, 6, 3); }
        for (let i = 0; i < 5; i++) { ball(g, '#101018', 23 + i * 30, 50, 8); r(g, '#101018', 11 + i * 30, 58, 24, 10); r(g, '#8a8698', 15 + i * 30, 48, 2, 6); r(g, '#8a8698', 29 + i * 30, 48, 2, 6); }      // from behind, with headphones
      },
    },
    2008: {
      head: 'EVERYONE STAYS HOME TO PLAY TOGETHER', price: 'FOUR QUARTERS', aside: 'FOR RENT: ONE BIG ROOM. A LOT OF PLUGS.',
      text: 'FAST INTERNET IS IN EVERY HOUSE, SO YOUR FRIENDS ARE TOO. THE LAN CENTER HAS CLOSED. ITS CHAIRS ARE STILL WARM.',
      photo(g, w, h) {
        r(g, '#1c1c30', 0, 0, w, h); r(g, '#4a5a4a', 0, h - 10, w, 10); for (let i = 0; i < 22; i++) r(g, '#c8c8e0', i * 37 % w, i * 11 % 24, 1, 1);
        for (const [n, x] of [[0, 8], [1, 62], [2, 116]]) { for (let j = 0; j < 14; j++) r(g, '#6a5a6a', x + 16 - j * 1.4, 14 + j, 4 + j * 2.8, 1); r(g, '#a89c9c', x + 2, 28, 32, 30); r(g, '#fff0b0', x + 6, 33, 15, 14); ball(g, '#3a3040', x + 13, 41, 4); r(g, '#3a3040', x + 8, 44, 11, 3); r(g, '#5a4a4a', x + 25, 42, 7, 16); if (n < 2) for (let i = 0; i < 24; i++) r(g, i % 4 < 2 ? '#ffffff' : '#8a8aa0', x + 33 + i, 34 + Math.sin(i / 23 * Math.PI) * 6, 1, 1); }
      },
    },
    2010: {
      head: 'OLD GAMES ARE NEW AGAIN', price: 'SIX QUARTERS', aside: 'FOUND: ONE POCKET OF QUARTERS, FROM 1980.',
      text: 'PAY ONCE AT THE DOOR AND PLAY ALL DAY. PARENTS SHOW THEIR KIDS HOW IT WAS. THE KIDS ARE ALREADY BETTER AT IT.',
      photo(g, w, h) {
        room(g, w, h, '#b0a8b8', '#6a6478');
        ['breadline', 'manga-man', 'vague', 'pie-guy'].forEach((id, i) => cabinet(g, Games[id], 42 + i * 21, 3));
        who(g, adults[0], 22, 64, 0, 'cheer'); who(g, kids[1], 136, 64, 2, 'cheer'); who(g, adults[1], 154, 62, 2);
      },
    },
    2017: {
      head: 'PLAYER WALKS INTO WALL, LOVES IT', price: 'EIGHT QUARTERS', aside: 'FOR SALE: HALF A LAMP. HIT BY A VERY GOOD SWORD.',
      text: 'YOU WEAR THE GAME ON YOUR FACE NOW. MOST HOMES CAN\'T PAY FOR ONE, SO THE ARCADE HAS PADDED WALLS AGAIN.',
      photo(g, w, h) {
        room(g, w, h, '#c0bccc', '#7a7488'); r(g, '#5a5468', 118, 0, 42, h); for (let j = 0; j < h; j += 9) { r(g, '#8a849c', 118, j, 42, 1); r(g, '#8a849c', 126 + j % 2 * 14, j, 1, 9); }
        const x = 92, y = 64; who(g, { ...adults[2], cache: {} }, x, y, 0, 'pump0'); r(g, '#101018', x - 3, y - 45, 12, 6); r(g, '#ffffff', x + 6, y - 43, 2, 2);
        for (let i = 0; i < 3; i++) { r(g, '#ffffff', 110 - i * 2, 12 + i * 7, 6, 1); }
        r(g, '#26222c', 34, 56, 34, 2); r(g, '#26222c', 67, 50, 3, 14); for (let i = 0; i < 16; i++) r(g, '#ffffff', 18 + i, 47 + i / 2, 1, 20 - i);      // the lamp
        Font.draw(g, 'OW', 108, 4, '#101018');
      },
    },
    2020: {
      head: 'TOWN IS CLOSED. PLAYERS ARE NOT', price: 'LEFT AT YOUR DOOR', aside: 'STAY WELL. CALL A FRIEND.',
      text: 'THERE IS A NEW SICKNESS, SO EVERYONE IS HOME. FRIENDS MEET INSIDE THEIR GAMES INSTEAD, AND HAVE BIRTHDAYS THERE.',
      photo(g, w, h) {
        r(g, '#1c1c28', 0, 0, w, h); const all = [kids[0], adults[1], kids[4], adults[2], kids[6], adults[3], kids[1], adults[0]];
        for (let i = 0; i < 8; i++) { const x = 4 + i % 4 * 39, y = 3 + (i >> 2) * 32; g.save(); g.beginPath(); g.rect(x, y, 35, 29); g.clip(); r(g, ['#8aa8c8', '#c8b8a0', '#a8c0a0', '#b8a8c8'][i * 3 % 4], x, y, 35, 29); who(g, all[i], x + 17, y + (i === 0 || i === 2 || i === 4 || i === 6 ? 40 : 53), 1, i % 3 ? 'stand' : 'cheer'); g.restore(); }
      },
    },
    2022: {
      head: 'SAVE THE GAMES! THEY ARE GETTING OLD', price: 'FREE TO LOOK AT', aside: 'WANTED: OLD MANUALS. MISSING PAGES ARE FINE.',
      text: 'THE NEW ARCHIVE KEEPS OLD GAMES RUNNING SO THAT ANYONE CAN PLAY THEM. MOST GAMES EVER MADE CAN\'T BE BOUGHT ANYMORE.',
      photo(g, w, h) {
        room(g, w, h, '#c8c0b0', '#7a6a5a'); r(g, '#6a4a34', 8, 6, 92, 56);
        for (let j = 0; j < 3; j++) { r(g, '#33241c', 11, 9 + j * 18, 86, 15); for (let i = 0; i < 9; i++) { const k = 7 + (i * 5 + j * 3) % 6; r(g, ['#e8e0d0', '#8a9ab8', '#c07a5a', '#4a4a58', '#d8b860'][(i * 2 + j) % 5], 13 + i * 9.4, 24 + j * 18 - k, 8, k); r(g, '#101018', 15 + i * 9.4, 26 + j * 18 - k, 4, 2); } }
        who(g, adults[3], 116, 64, 2); who(g, kids[3], 142, 64, 2, 'cheer');
      },
    },
    2030: {
      head: 'WHO TURNED OFF ALL THE GAMES?', price: 'YOUR LAST QUARTER', aside: 'THIS IS ALSO THE LAST PAPER. THANK YOU FOR READING.',
      text: 'WHERE THE ARCADE WAS THERE IS A TOMB. PEOPLE BRING FLOWERS, AND STILL PUT A QUARTER ON THE GLASS, IN CASE.',
      photo(g, w, h) {
        r(g, '#6a6a78', 0, 0, w, h); r(g, '#3a3a44', 0, h - 12, w, 12); ball(g, '#a8a8b4', 134, 14, 8);
        for (let j = 0; j < 14; j++) r(g, '#d8d4cc', 80 - 3 - j * 3, 3 + j, 6 + j * 6, 1); r(g, '#b0aca4', 38, 17, 84, 11); Font.draw(g, 'MAUSOLEUM', 80, 20, '#16141e', 1, 0.5);
        r(g, '#4a4a54', 42, 28, 76, 28); for (let i = 0; i < 5; i++) if (i !== 2) { r(g, '#e8e4dc', 43 + i * 17, 28, 7, 28); r(g, '#a8a49c', 48 + i * 17, 28, 2, 28); } r(g, '#101018', 72, 33, 17, 23); r(g, '#c8c4bc', 34, 56, 92, 4);
        for (const [x, y] of [[58, 60], [64, 62], [98, 61]]) { r(g, '#2a3a2a', x, y - 4, 1, 6); ball(g, '#ffffff', x, y - 5, 2); }
        who(g, kids[8], 24, 65, 0);
      },
    },
  };

  // A photo the way a newspaper prints it: a few grays, made of dots
  function print(paint) {
    const c = makeCanvas(PW, PH), g = c.getContext('2d'); g.imageSmoothingEnabled = false; paint(g, PW, PH);
    const it = g.getImageData(0, 0, PW, PH), d = it.data, DOTS = [0, 0.5, 0.75, 0.25], STEPS = 5, rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), dark = rgb(INK), light = rgb('#f2ecdc');
    for (let i = 0; i < d.length; i += 4) {
      const x = i / 4 % PW, y = i / 4 / PW | 0, gray = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, k = Math.min(1, Math.floor(gray * STEPS + DOTS[x % 2 + y % 2 * 2]) / STEPS);
      for (let n = 0; n < 3; n++) d[i + n] = dark[n] + (light[n] - dark[n]) * k;
      d[i + 3] = 255;
    }
    g.putImageData(it, 0, 0); return c;
  }
  function paint(year) {
    const c = makeCanvas(W, H), g = c.getContext('2d'), { head, text, aside, price, photo } = NEWS[year], M = 8;
    r(g, PAPER, 0, 0, W, H); for (let i = 0; i < 260; i++) r(g, 'rgba(120,100,60,.12)', i * 97 % W, i * i * 13 % H, 2, 1);
    Font.draw(g, 'THE DAILY STATIC', W / 2, 6, INK, 2, 0.5); r(g, INK, M, 19, PW, 2); Font.draw(g, 'THE YEAR ' + year, M, 24, INK); Font.draw(g, price, W - M, 24, INK, 1, 1); r(g, INK, M, 31, PW, 1);
    let y = 36; for (const line of Font.wrap(head, PW / 2)) { Font.draw(g, line, W / 2, y, INK, 2, 0.5); y += 13; }
    r(g, INK, M - 1, y, PW + 2, PH + 2); g.drawImage(print(photo), M, y + 1); y += PH + 7;
    let left = y; for (const line of Font.wrap(text, 98)) { Font.draw(g, line, M, left, INK); left += 8; }
    r(g, INK, M + 102, y, 1, H - y - 6); let right = y; for (const line of Font.wrap(aside, 52)) { Font.draw(g, line, M + 107, right, '#5a5460'); right += 8; }
    for (const [x, w, from] of [[M, 98, left], [M + 107, 53, right]]) for (let j = from + 1; j < H - 8; j += 4) r(g, '#a8a094', x, j, j + 4 < H - 8 ? w - j * 7 % 9 : w * 0.6, 1);      // and so on
    return c;
  }
  const printed = {}, page = year => printed[year] || (printed[year] = paint(year));
  const years = (from, to) => Object.keys(NEWS).map(Number).filter(y => y > from && y <= to);
  const open = (year, done = () => { }) => Pages.open({ w: W, h: H, count: 1, page: () => page(year), label: () => (Input.touch ? 'TAP TO GO ON' : 'PRESS ' + Input.name('action') + ' TO GO ON'), spin: true, done });
  return { years, open, page, NEWS };
})();
