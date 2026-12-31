'use strict';
// The game machine being turned on, and the game that's hidden in it. While the name is on the screen, hold up, and press 1 and 2 together. Otherwise it asks
// for a game, and there isn't one, and crowd.empty() is told about that (stories/gln.js). The mazes and the snail are in maze.js.
Games['snail-mail'].start = (crowd, keep, pay, reward = () => { }) => {
  const W = 256, H = 224, TOP = 26, NAME = 3.6, CLOSE = 0.5, { LETTERS } = SnailMail;      // NAME: how long the name is up. CLOSE: together means this many seconds apart, or less
  const INK = '#101018', LIGHT = '#f4f1e4', GOLD = '#ffcf5a', RED = '#d8483c', GREEN = '#8cb42c';
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, say = (g, text, y, color = LIGHT, size = 1) => Font.draw(g, text, W / 2, y, color, size, 0.5);
  const disc = (g, c, x, y, q) => { for (let j = -q; j <= q; j++) { const k = Math.round(Math.sqrt(q * q - j * j)); r(g, c, x - k, y + j, k * 2 + 1, 1); } };
  const button = then => 'PRESS ' + (Input.touch ? '1' : Input.name('fire')) + then;      // the button marked 1
  let page = 'name', since = 0, time = 0, n = 0, run = null, field = null, walls = null, uneasy = false, over = false;
  const last = { up: -9, fire: -9, action: -9 };     // when each was last held
  const turn = to => { page = to; since = 0; }, found = () => sent() > 0;      // found: do they know how to get in?
  const sent = () => Save.read('letters') || 0;      // how many have ever been delivered. this is saved, because GLN's story waits for all of them. GOAT is in there, behind the last one

  function power() { turn('name'); last.up = last.fire = last.action = -9; Sound.tone(262, 262, 0.18, 0.04); Sound.tone(392, 392, 0.5, 0.03, 'triangle'); Sound.tone(523, 523, 0.9, 0.03, 'triangle'); }
  function begin(at) {
    n = at; run = SnailMail.run(n); uneasy = false; crowd.tension(0);
    const { w, h } = run.maze, C = Math.floor(Math.min((W - 14) / w, (H - TOP - 10) / h));
    field = { C, x: Math.floor((W - w * C) / 2), y: TOP + Math.floor((H - TOP - h * C) / 2) }; walls = null;
    turn('maze');
  }
  power();

  function update(dt, pad) {
    time += dt; since += dt;
    if (page === 'name') {
      if (pad.y < 0) last.up = time; if (pad.fire) last.fire = time; if (pad.action) last.action = time;
      if (since > 0.3 && Object.values(last).every(t => time - t < CLOSE)) { crowd.victory(0.6); [523, 659, 784, 1047].forEach((t, i) => Sound.tone(t, t, 0.15 + i * 0.12, 0.03)); turn('title'); return; }
      if (since > NAME) { turn('empty'); if (crowd.empty) crowd.empty(); Sound.tone(160, 120, 0.4, 0.04); }
    } else if (page === 'empty') { if (since > 0.4 && (pad.hit.action || pad.hit.fire)) power(); }
    else if (page === 'title') { if (since > 0.8 && (pad.hit.action || pad.hit.fire)) begin(sent() < LETTERS ? sent() : 0); }
    else if (page === 'maze') {
      const was = run.slime.size;
      run.update(dt, [pad.x, pad.y]);
      if (run.slime.size > was) Sound.tone(190 + was % 3 * 30, 150, 0.05, 0.015, 'triangle');
      const close = run.away && run.left < run.maze.time * 0.25 && !run.home && !run.late;
      if (close !== uneasy) { uneasy = close; crowd.tension(close ? 0.6 : 0); }
      if (run.home) { if (n + 1 > sent()) Save.write('letters', n + 1); for (let i = 1; i <= sent(); i++) reward('letter ' + i, 10); crowd.tension(0); uneasy = false; crowd.victory(n === LETTERS - 1 ? 1 : 0.5); [660, 880, 1320].forEach((t, i) => Sound.tone(t, t * 1.01, 0.12 + i * 0.1, 0.04)); turn('home'); }
      else if (run.late) { crowd.tension(0); uneasy = false; crowd.loss(0.4); Sound.tone(300, 110, 0.7, 0.04); turn('late'); }
    } else if (page === 'home') { if (since > 1.6) { if (n === LETTERS - 1) turn('done'); else begin(n + 1); } }
    else if (page === 'late') { if (since > 0.6 && (pad.hit.action || pad.hit.fire)) { run.again(); turn('maze'); } }
    else if (page === 'done') {
      if (!Goat.met && Math.floor(since / 1.1) !== Math.floor((since - dt) / 1.1)) for (const t of [0, 0.14]) setTimeout(() => Sound.tone(150, 70, 0.09, 0.09), t * 1000);      // knock knock
      if (since > 1.5 && (pad.hit.action || pad.hit.fire)) { over = !Goat.met; turn('title'); }
    }
  }

  // ---- drawing ----
  function snail(g, x, y, dir, size, step, letter = true) {      // x, y: the middle of it, on the ground
    const flip = dir === 2 ? -1 : 1, s = size, px = (c, a, b, w, h) => r(g, c, flip > 0 ? x + a * s : x - (a + w) * s, y + b * s, w * s, h * s), long = step % 1 < 0.5 ? 1 : 0;
    px('#d8c078', -6 - long, 2, 12 + long, 2); px('#f0dca0', -5, 2, 11, 1); px('#d8c078', 4, -2, 3, 4); px('#f0dca0', 5, -2, 2, 3);
    px('#d8c078', 5, -5, 1, 3); px('#d8c078', 7, -4, 1, 2); px(INK, 5, -6, 1, 1); px(INK, 7, -5, 1, 1);
    px('#8a3a2a', -5, -4, 8, 6); px('#8a3a2a', -4, -5, 6, 1); px('#d0704c', -4, -4, 6, 5); px('#8a3a2a', -2, -2, 3, 1); px('#8a3a2a', -2, -2, 1, 2); px('#f0a070', -3, -4, 2, 1);
    if (letter) { px(INK, -5, -9, 8, 5); px('#ffffff', -4, -8, 6, 3); px(RED, -2, -7, 2, 1); }
  }
  function mailbox(g, x, y, s, up) {
    r(g, '#6a4024', x - s, y, s * 2, 6 * s); r(g, INK, x - 5 * s, y - 6 * s, 10 * s, 7 * s); r(g, '#4a90d8', x - 4 * s, y - 5 * s, 8 * s, 5 * s); r(g, '#8cc4f0', x - 4 * s, y - 5 * s, 8 * s, s); r(g, INK, x - 3 * s, y - 3 * s, 4 * s, s);
    if (up) { r(g, RED, x + 4 * s, y - 11 * s, s, 8 * s); r(g, RED, x + 5 * s, y - 11 * s, 3 * s, 3 * s); } else r(g, RED, x + 4 * s, y - 4 * s, 4 * s, s);
  }
  function paintWalls() {
    const { C, x, y } = field, { w, h, open } = run.maze, c = makeCanvas(W, H), g = c.getContext('2d');
    r(g, '#1c3a24', 0, 0, W, H); for (let i = 0; i < 500; i++) r(g, i % 2 ? '#24482c' : '#17301e', i * 97 % W, i * 53 % H, 2, 1);
    r(g, '#e8d49c', x, y, w * C, h * C); for (let i = 0; i < 260; i++) r(g, '#d8c088', x + i * 61 % (w * C), y + i * 37 % (h * C), 2, 1);
    const wall = (a, b, k, j) => { r(g, '#1c3a24', a - 1, b - 1, k + 2, j + 3); r(g, '#3f8247', a, b, k, j); r(g, '#62ad58', a, b, k, 1); };      // hedges
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!j) wall(x + i * C - 1, y - 1, C + 2, 2); if (!i) wall(x - 1, y + j * C - 1, 2, C + 2); if (!open(i, j, 0)) wall(x + (i + 1) * C - 1, y + j * C - 1, 2, C + 2); if (!open(i, j, 1)) wall(x + i * C - 1, y + (j + 1) * C - 1, C + 2, 2); }
    return c;
  }
  function drawMaze(g) {
    const { C, x, y } = field, { maze } = run, spot = (i, j) => [x + (i + 0.5) * C, y + (j + 0.5) * C], s = C >= 26 ? 2 : 1;
    if (!walls) walls = paintWalls();
    g.drawImage(walls, 0, 0);
    for (const key of run.slime) {                   // it shines
      const [i, j] = key.split(',').map(Number), [cx, cy] = spot(i, j), q = Math.max(2, Math.floor(C / 6));
      r(g, '#b8e0c8', cx - q, cy - q, q * 2, q * 2);
      for (const d of [0, 1]) if (maze.open(i, j, d) && run.slime.has(i + Dir.dx[d] + ',' + (j + Dir.dy[d]))) r(g, '#b8e0c8', cx - q, cy - q, q * 2 + (d ? 0 : C), q * 2 + (d ? C : 0));
      if ((Math.floor(time * 3) + i * 5 + j * 3) % 7 === 0) r(g, '#ffffff', cx - 1, cy - 1, 2, 1);
    }
    mailbox(g, ...spot(...maze.goal), s, page === 'home');
    const [sx, sy] = spot(run.x + Dir.dx[run.dir] * run.k, run.y + Dir.dy[run.dir] * run.k);
    snail(g, sx, sy, run.dir, s, run.moving ? time * 5 : 0, page !== 'home');
    r(g, INK, 0, 0, W, 18); Font.draw(g, 'LETTER ' + (n + 1) + ' OF ' + LETTERS, 6, 6, LIGHT);
    const k = run.left / maze.time, wide = 110; Font.draw(g, 'TIME', W - wide - 26, 6, uneasy ? '#ff7a6a' : LIGHT);
    r(g, '#4a4a58', W - wide - 5, 5, wide, 8); r(g, uneasy && time % 0.4 < 0.2 ? '#ffffff' : k < 0.25 ? RED : k < 0.5 ? GOLD : GREEN, W - wide - 4, 6, (wide - 2) * k, 6);
    if (page === 'maze' && !run.away) { r(g, INK, 0, H - 13, W, 13); say(g, n ? 'IT IS FASTER ON ITS OWN SLIME.' : 'TAKE THE LETTER TO THE MAILBOX.', H - 9, GOLD); }
  }
  function panel(g, lines) {
    const h = lines.length * 13 + 14, y = Math.round((H - h) / 2); r(g, LIGHT, 27, y - 1, W - 54, h + 2); r(g, INK, 28, y, W - 56, h);
    lines.forEach(([text, color, size], i) => say(g, text, y + 10 + i * 13, color, size));
  }
  function draw(g) {
    if (page === 'name') {
      r(g, '#0c1040', 0, 0, W, H); const k = Math.min(1, since / 0.7);
      for (let i = 0; i < 8; i++) r(g, ['#ff5fa2', '#ff8a5a', '#ffcf5a', '#8cb42c', '#5ff0e0', '#4a90d8', '#7a8cff', '#b48ae8'][i], 0, 70 + i * 2, W * k, 1);
      say(g, 'MASTER PLAN', 92, LIGHT, 4); say(g, 'POWER BASE', 120, RED, 2);
      if (since > 1) say(g, 'GAMES SOLD SEPARATELY', 200, '#5a62a8');
      if (found()) say(g, 'UP, WITH 1 AND 2', 180, time % 0.6 < 0.4 ? GOLD : '#0c1040');
    } else if (page === 'empty') {
      r(g, '#0c1040', 0, 0, W, H); r(g, '#5a62a8', 88, 52, 80, 58); r(g, '#0c1040', 90, 54, 76, 54); for (let i = 0; i < 80; i += 8) { r(g, '#0c1040', 88 + i, 52, 4, 2); r(g, '#0c1040', 88 + i, 108, 4, 2); }
      say(g, '?', 70, '#5a62a8', 4); say(g, 'NO GAME', 126, LIGHT, 3); say(g, 'INSERT A GAME, OR SEE YOUR MANUAL.', 152, '#a8b0e8');
      if (time % 1 < 0.7) say(g, button(' TO TURN IT ON AGAIN'), 186, GOLD);
    } else if (page === 'title') {
      r(g, '#4a90d8', 0, 0, W, 130); r(g, '#5fa653', 0, 130, W, 94); r(g, '#4a8f4a', 0, 130, W, 2); disc(g, '#ffe08a', 34, 84, 13);
      Font.draw(g, 'SNAIL MAIL', W / 2 + 2, 26, '#1c2750', 5, 0.5); say(g, 'SNAIL MAIL', 24, '#ffffff', 5);
      r(g, '#b8e0c8', 0, 152, 60 + since * 14 % 130, 4); snail(g, 64 + since * 14 % 130, 144, 0, 4, time * 2); mailbox(g, 226, 142, 3, false);
      say(g, 'IT WILL GET THERE.', 184, '#dff0c8'); if (since > 0.8 && time % 1 < 0.7) say(g, button(''), 202, GOLD, 2);
    } else if (page === 'done') {
      r(g, '#1c2750', 0, 0, W, H); for (let i = 0; i < 50; i++) r(g, LIGHT, i * 83 % W, i * 47 % 130, 1, 1); r(g, '#24482c', 0, 150, W, 74);
      for (let i = 0; i < LETTERS; i++) mailbox(g, 54 + i * 70, 142, 2, true); snail(g, 128, 176, 0, 3, 0, false);
      say(g, 'ALL THE MAIL IS HERE', 40, GOLD, 2); say(g, 'NOBODY THOUGHT TO ASK WHO BROUGHT IT.', 64);
      if (!Goat.met) { if (since > 1.1) say(g, 'SOMETHING IS KNOCKING ON THE GLASS.', 80, '#5ff0e0'); if (since > 1.5 && time % 1 < 0.7) say(g, button(' TO LET IT OUT'), 204, GOLD); }
      else if (since > 1.5 && time % 1 < 0.7) say(g, 'THANK YOU, SNAIL', 204, '#dff0c8');
    } else {
      drawMaze(g);
      if (page === 'home' && since > 0.2) panel(g, [['DELIVERED!', GOLD, 2]]);
      if (page === 'late') panel(g, [['TOO LATE', '#ff7a6a', 2], ['BUT THE SLIME IS STILL THERE,'], ['AND IT IS FASTER ON SLIME.'], [button(' TO TRY AGAIN'), GOLD]]);
    }
  }
  const press = pad => ({ x: 0, y: 0, hit: { action: true }, ...pad });
  return {
    update, draw,
    over() { const was = over; over = false; return was; },
    playing: () => ['maze', 'home', 'late'].includes(page),
    tap(x, y) {
      if (page === 'maze') { const { C } = field; run.head(x - field.x - (run.x + 0.5) * C, y - field.y - (run.y + 0.5) * C); }
      else if (page !== 'name') update(0, press());
    },
    point(x, y) { if (page !== 'maze') return true; this.tap(x, y); return false; },
  };
};
