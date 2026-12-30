'use strict';
// A magazine about video games. Every page is an ad for something in this world, and the first one is for the Master Plan. The snail game isn't in it: nobody
// knows about that one, see stories/gln.js.
//   Magazine.open(done)      read it. done: called when it's put down
//   Magazine.draw(g, x, y)   the magazine itself, lying on the floor of that tile
//   Magazine.PAGES           each paints itself, W x H. for a new game, or a new machine, add one
const Magazine = (() => {
  const { flat } = Iso, W = 148, H = 184, INK = '#101018', PAPER = '#f4f1e4';
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const mid = (g, text, y, color, size = 1) => Font.draw(g, text, W / 2, y, color, size, 0.5);
  const copy = (g, text, y, color, wide = W - 20) => { for (const line of Font.wrap(text, wide)) { mid(g, line, y, color); y += 9; } return y; };
  const shadowed = (g, text, y, color, dark, size) => { Font.draw(g, text, W / 2 + size - 1, y + size - 1, dark, size, 0.5); mid(g, text, y, color, size); };
  const price = (g, x, y, much) => { for (let j = -11; j <= 11; j++) { const k = Math.round(Math.sqrt(121 - j * j)) + (j & 1) * 2; r(g, '#d8283c', x - k, y + j, k * 2, 1); } Font.draw(g, much, x, y - 6, '#ffffff', 1, 0.5); Quarters.coin(g, x - 3, y + 1); };
  const art = name => Games[name].art;

  const PAGES = [
    function masterPlan(g) {
      r(g, '#f8f8fc', 0, 0, W, H); for (let i = 6; i < W; i += 8) r(g, '#d8dcec', i, 0, 1, H); for (let j = 4; j < H; j += 8) r(g, '#d8dcec', 0, j, W, 1);
      r(g, '#23232e', 0, 10, W, 24); mid(g, 'MASTER PLAN', 15, '#ffffff', 3); r(g, '#d8483c', 0, 34, W, 3);
      copy(g, 'OTHER KIDS HAVE A PLAN.', 45, INK); copy(g, 'YOU WILL HAVE THE MASTER PLAN.', 54, '#c03a2a');
      const x = 26, y = 74;                          // the machine, and its controller on a wire
      for (let j = 0; j < 14; j++) r(g, '#3a3a48', x + 8 - (j >> 1), y + j, 80 + (j >> 1) * 2, 1);
      r(g, '#060608', x + 28, y + 4, 40, 5); r(g, '#d8483c', x + 4, y + 10, 88, 2);
      r(g, '#1a1a24', x, y + 14, 96, 16); r(g, '#d8483c', x, y + 16, 96, 2); r(g, '#8a8698', x + 6, y + 20, 9, 6); r(g, INK, x + 8, y + 22, 5, 2); r(g, '#8a8698', x + 20, y + 20, 9, 6); r(g, INK, x + 22, y + 22, 5, 2); r(g, '#ff5a4a', x + 86, y + 21, 4, 3); Font.draw(g, 'POWER BASE', x + 36, y + 21, '#a8a4b8');
      for (let i = 0; i < 18; i++) r(g, INK, x + 10 + Math.round(Math.sin(i / 3) * 3), y + 28 + i, 1, 1);
      r(g, INK, x - 4, y + 45, 56, 23); r(g, '#2c2c38', x - 3, y + 46, 54, 21); r(g, '#8a8aa0', x + 6, y + 49, 5, 15); r(g, '#8a8aa0', x + 1, y + 54, 15, 5); for (const n of [0, 14]) { r(g, '#7a1c18', x + 24 + n, y + 53, 10, 9); r(g, '#d8483c', x + 24 + n, y + 52, 10, 8); Font.draw(g, n ? '2' : '1', x + 28 + n, y + 53, '#ffffff'); }
      price(g, 120, 131, '800');
      copy(g, 'TWO BUTTONS! COUNT THEM!', 150, INK); copy(g, 'ASK YOUR PARENTS TODAY.', 160, '#c03a2a');
      mid(g, 'GAMES SOLD SEPARATELY.', 174, '#b8bccc');       // easy to miss
    },
    function allin(g) {                              // the machine that isn't one of those
      r(g, '#f0e8d0', 0, 0, W, H); r(g, '#c8c4bc', 0, 8, W, 26); for (let j = 10; j < 34; j += 3) r(g, '#b4b0a8', 0, j, W, 1); r(g, '#c8c4bc', 20, 12, 108, 19); mid(g, 'ALLIN 01', 14, '#c03a2a', 3);
      ['VCR', 'COMPUTER', 'ROBOT'].forEach((part, n) => mid(g, 'IT\'S PART ' + part + '.', 41 + n * 10, n === 2 ? '#c03a2a' : INK));
      const x = 14, y = 92;                          // the machine
      for (let j = 0; j < 10; j++) r(g, '#dcd8d0', x + 6 - (j >> 1), y - 10 + j, 72 + (j >> 1) * 2, 1); for (let i = 0; i < 6; i++) r(g, '#a8a49e', x + 56 + i * 4, y - 8, 2, 6);
      r(g, '#c4c0ba', x, y, 84, 20); r(g, '#f0ece4', x, y, 84, 1); r(g, '#8a868c', x + 5, y + 3, 56, 14); r(g, '#dcd8d0', x + 6, y + 3, 54, 12); r(g, '#a8a49e', x + 6, y + 14, 54, 1); r(g, '#5a5860', x, y + 20, 84, 12); r(g, '#3a3840', x, y + 20, 84, 1);
      r(g, '#ff3a2a', x + 6, y + 25, 3, 2); r(g, '#c4c0ba', x + 14, y + 24, 12, 4); r(g, '#c4c0ba', x + 30, y + 24, 12, 4); r(g, INK, x + 4, y + 32, 10, 2); r(g, INK, x + 70, y + 32, 10, 2);
      const q = 110, s = 72;                         // and the robot part
      r(g, '#8a868c', q, s + 46, 26, 8); r(g, '#c4c0ba', q, s + 44, 26, 4); r(g, '#5a5860', q + 11, s + 14, 4, 30); r(g, '#8a868c', q - 4, s + 24, 34, 4); for (const k of [-4, 26]) r(g, '#5a5860', q + k, s + 24, 4, 11);
      r(g, '#c4c0ba', q + 1, s, 24, 14); r(g, '#f0ece4', q + 1, s, 24, 1); for (const k of [3, 14]) { r(g, INK, q + k, s + 3, 9, 8); r(g, '#ff5a4a', q + k + 3, s + 5, 3, 3); }
      price(g, 74, 144, '720');                      // the same as in the store
      copy(g, 'WHAT DOES THE REST OF IT DO?', 160, INK); mid(g, 'WE\'D RATHER NOT SAY.', 169, '#8a7c5c');
    },
    function beige(g) {
      r(g, '#dcd2b8', 0, 0, W, H); r(g, '#f0e8d2', 6, 6, W - 12, H - 12); mid(g, 'BEIGE 286', 14, '#5a5444', 3);
      copy(g, 'THE COLOR OF THE FUTURE.', 36, '#8a7c5c');
      const x = 37, y = 52;
      r(g, '#aea48a', x + 6, y, 62, 50); r(g, '#dcd2b8', x + 6, y, 60, 48); r(g, '#7c7462', x + 11, y + 5, 50, 36); r(g, '#2c2a8a', x + 13, y + 7, 46, 32); Font.draw(g, 'READY.', x + 17, y + 11, '#a8a8ff'); Font.draw(g, 'ARE YOU?', x + 17, y + 19, '#a8a8ff'); r(g, '#a8a8ff', x + 17, y + 27, 4, 5); r(g, '#48e060', x + 58, y + 43, 3, 2);
      r(g, '#aea48a', x, y + 50, 76, 16); r(g, '#e8dfc6', x, y + 50, 74, 14); for (const n of [38, 56]) { r(g, '#3a3630', x + n, y + 55, 14, 3); r(g, '#ff5040', x + n + 10, y + 60, 2, 2); }
      r(g, '#aea48a', x - 6, y + 70, 88, 17); r(g, '#c8bea2', x - 6, y + 70, 88, 14); for (let j = 0; j < 3; j++) for (let i = 0; i < 14; i++) r(g, PAPER, x - 3 + i * 6, y + 72 + j * 4, 5, 3);
      price(g, 124, 62, '3200');          // the same as in the store (places/game-store.js)
      let at = copy(g, 'IT DOES HOMEWORK. IT DOES TAXES. IT DOES NOTHING ELSE.', 146, '#5a5444'); copy(g, '(IT ALSO HAS GAMES.)', at + 1, '#a89c7c');
    },
    function mangaMan(g) {
      const RED = '#e0483c';
      r(g, PAPER, 0, 0, W, H); g.save(); g.beginPath(); g.rect(0, 36, W, 106); g.clip();
      for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2, from = 46 + i % 4 * 7; for (let d = from; d < 130; d++) r(g, i % 3 ? '#c9c2ae' : INK, W / 2 + Math.cos(a) * d, 90 + Math.sin(a) * d, d > 80 ? 2 : 1, d > 80 ? 2 : 1); }
      g.restore();
      r(g, RED, 0, 0, W, 36); for (let i = 0; i < W; i += 6) { r(g, RED, i, 36, 4, 3); r(g, RED, i + 1, 39, 2, 2); } shadowed(g, 'MANGA MAN', 10, '#ffffff', INK, 3);
      Manga.Hero.draw(g, W / 2 - 4, 136, 1, 'stand!', {}, 4);
      r(g, INK, 0, 142, W, 42); copy(g, 'HE HAS NO COLOR. HE HAS NO FACE.', 149, '#ffffff'); copy(g, 'HE HAS A LOT OF FEELINGS.', 159, '#ff9a8a'); mid(g, 'AT AN ARCADE NEAR YOU. MAYBE.', 172, '#8a8698');
    },
    function vague(g) {
      r(g, '#140c1e', 0, 0, W, H); g.save(); g.beginPath(); g.rect(27, 6, 94, 134); g.clip(); g.translate(27, 6); art('vague').desk.poster(g, 94, 134); g.restore();
      for (const [x, y, w, h] of [[26, 5, 96, 1], [26, 140, 96, 1], [26, 5, 1, 136], [121, 5, 1, 136]]) r(g, '#ffd23a', x, y, w, h);
      copy(g, 'A MIGHTY HERO! A HUGE DRAGON! AN ENDLESS CASTLE!', 146, '#ffd23a'); mid(g, 'PICTURES SHOWN ARE NOT IN THE GAME.', 174, '#7a6a98');
    },
    function breadline(g) {
      const { closeup } = art('breadline');
      r(g, '#fff0cc', 0, 0, W, H); closeup.sign(g, 0, 0, W, 24);
      mid(g, 'THEY ARE HUNGRY.', 34, '#5a2c18', 2); 
      const SHIRT = ['#e0605a', '#4a90d8', '#50b070', '#b070d0', '#f0a040', '#3a8a8a'], BREAD = [[[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]]];
      BREAD.forEach((loaf, n) => {                   // it's always the wrong shape
        const S = 12, Q = 5, left = [12, 62, 100][n], top = 53 + n % 2 * 3, has = (a, b) => loaf.some(([c, d]) => c === a && d === b);
        const dough = (x, y) => {                    // is there any at this pixel? corners that stick out are round, and those that go in are filled a little
          const a = Math.floor(x / S), b = Math.floor(y / S), u = x - a * S, v = y - b * S, da = u < S / 2 ? -1 : 1, db = v < S / 2 ? -1 : 1, i = Math.min(u, S - 1 - u), j = Math.min(v, S - 1 - v);
          if (!has(a, b)) return has(a + da, b) && has(a, b + db) && i + j < 2;
          return has(a + da, b) || has(a, b + db) || i >= Q || j >= Q || (Q - i - 0.5) ** 2 + (Q - j - 0.5) ** 2 <= Q * Q;
        };
        for (let y = 0; y < S * 2; y++) for (let x = 0; x < S * 3; x++) {
          if (!dough(x, y)) continue;
          const edge = !dough(x - 1, y) || !dough(x + 1, y) || !dough(x, y - 1) || !dough(x, y + 1), cut = (x % S) + (y % S) - S + 1;      // cut: a slash across the crust of every part
          r(g, edge ? '#5a2c18' : !dough(x, y + 3) || !dough(x + 2, y) ? '#b86a28' : (cut === 0 || cut === 1) && x % S > 3 && x % S < 9 ? '#fff0c0' : !dough(x, y - 3) ? '#ffcf7a' : '#e09a40', left + x, top + y, 1, 1);
        }
      });
      for (let i = 0; i < 6; i++) { const x = 8 + i * 23, y = 96 + i * 5 % 7; r(g, '#5a2c18', x + 3, y - 1, 12, 11); r(g, ['#f0b888', '#8a5a3a', '#d8a070'][i % 3], x + 4, y, 10, 9); r(g, INK, x + 6, y + 3, 1, 2); r(g, INK, x + 11, y + 3, 1, 2); r(g, INK, x + 7, y + 6, 4, 2); r(g, SHIRT[i], x + 1, y + 10, 16, 30); }
      closeup.panel(g, 0, 124, W, 20); r(g, '#5a2c18', 0, 124, W, 60); r(g, '#8a4a28', 0, 126, W, 2);
      copy(g, 'THE OVEN IS HOT. THE LINE IS LONG. NOBODY WANTS THE L SHAPED ONE.', 134, '#fff0cc'); mid(g, 'BREAD SOLD SEPARATELY.', 172, '#a86038');
    },
    function startCrap(g) {
      r(g, '#1c1c1a', 0, 0, W, H); g.save(); g.beginPath(); g.rect(26, 6, 96, 144); g.clip(); g.translate(26, 6); art('start-crap').desk.poster(g, 96, 144); g.restore();
      for (let j = 0; j < H; j++) for (const x of [0, W - 10]) for (let i = 0; i < 10; i++) r(g, (i + j) % 12 < 6 ? '#e0b030' : '#1c1c1a', x + i, j, 1, 1);
      mid(g, 'FOURTH DOWN. LAST CITY.', 154, '#ff9a30'); mid(g, 'ONE BALL.', 163, '#ff9a30'); mid(g, 'COMING SOON. WE THINK.', 174, '#8a8a7a');
    },
    function pavementPuncher(g) {
      const { closeup } = art('pavement-puncher');
      ['#4a2468', '#8a2c68', '#d04858', '#f88048', '#ffc060'].forEach((c, i) => r(g, c, 0, i * 26, W, 26)); closeup.panel(g, 0, 60, W, 74); r(g, '#1a1824', 0, 134, W, 50);
      shadowed(g, 'PAVEMENT', 10, '#ffd040', '#1a1824', 4); shadowed(g, 'PUNCHER', 36, '#ffffff', '#1a1824', 4);
      copy(g, 'THE ROAD HAS IT COMING.', 141, '#ffd040'); copy(g, 'COMING TO ARCADES IN 1991. ROADWORK ALWAYS TAKES LONGER THAN THEY SAY.', 153, '#ffffff');
    },
  ];
  const painted = [];
  const page = n => { if (!painted[n]) { const c = makeCanvas(W, H), g = c.getContext('2d'); g.imageSmoothingEnabled = false; PAGES[n](g); painted[n] = c; } return painted[n]; };

  const open = done => Pages.open({ w: W, h: H, count: PAGES.length, page, label: n => 'PIXEL MONTHLY, PAGE ' + (n + 1) + ' OF ' + PAGES.length, done });
  function draw(g, x, y) {
    flat(g, x + 0.2, y + 0.16, x + 0.86, y + 0.92, 0, '#23232e'); flat(g, x + 0.18, y + 0.12, x + 0.82, y + 0.88, 2, '#f8f8fc');
    flat(g, x + 0.18, y + 0.12, x + 0.82, y + 0.3, 2, '#d8483c'); flat(g, x + 0.26, y + 0.18, x + 0.74, y + 0.24, 2, '#ffffff'); flat(g, x + 0.3, y + 0.42, x + 0.7, y + 0.62, 2, '#23232e'); flat(g, x + 0.3, y + 0.55, x + 0.7, y + 0.59, 2, '#ff8a7a'); flat(g, x + 0.28, y + 0.72, x + 0.72, y + 0.77, 2, '#8a8698');
  }
  return { open, draw, PAGES };
})();
