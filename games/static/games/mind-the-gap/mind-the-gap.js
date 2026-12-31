'use strict';
// A ship, one button, and everything made out of blocks. First through space to the station, then through its halls, and then there's the brain. A force field goes
// round and round in front of it, and one shot takes one block out. Once there's a way all the way through, wait for it to come by, and shoot the brain.
// Dad says what everything is, because nobody could tell. There are no lives to run out of: a crash only goes back to the start of that part.
Games['mind-the-gap'].start = (crowd, keep, pay, reward = () => { }) => {
  const W = 256, H = 224, TOP = 8, LOW = 200, INK = '#000000', LIGHT = '#e8e8e8', GOLD = '#ffd050';
  const FLY = 13, HALLS = 24, SPEED = 100, SHOT = 340;             // seconds in space and in the halls, and pixels a second
  const COLS = 5, ROWS = 32, BW = 6, BH = 6, FX = 174, TURN = 24, HITS = 3;      // the force field: how many blocks, how big, where, and how fast it goes around. HITS: what the brain can take
  const BRAIN = { x: 214, y: 84, w: 32, h: 36 };
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, w, h); };      // nothing here is smaller than two pixels
  const say = (g, text, y, color = LIGHT, size = 1) => Font.draw(g, text, W / 2, y, color, size, 0.5);
  // Eight dots wide, and a color for each line, like it was done
  const SHIP = ['11000000', '11100000', '11111000', '11111111', '11111000', '11100000', '11000000'], SHIPS = ['#5a8cff', '#5a8cff', '#8ab0ff', '#ffffff', '#8ab0ff', '#5a8cff', '#5a8cff'];
  const ROCK = ['00111100', '01111110', '11111111', '11111111', '01111110', '00111000'], ROCKS = ['#c89058', '#c89058', '#a87040', '#a87040', '#7a4c28', '#7a4c28'];
  const GUARD = ['00111100', '11111111', '11011011', '11111111', '01000010', '11000011'], GUARDS = ['#68d068', '#68d068', '#48b048', '#48b048', '#e858a8', '#e858a8'];
  const sprite = (g, dots, colors, x, y, k = 2) => dots.forEach((line, j) => { for (let i = 0; i < 8; i++) if (line[i] === '1') r(g, colors[j], x + i * k, y + j * k, k, k); });
  const press = Input.touch ? 'PUSH THE RED BUTTON' : 'PUSH THE RED BUTTON (' + Input.name('action') + ')';

  let page = 'title', since = 0, time = 0, score = 0, ship, shots, foes, field, turned, hits, spawn, back = 'fly', over = false, bang = null, near = false;
  const turn = to => { page = to; since = 0; };
  function begin(part) {
    turn(part); ship = { x: 20, y: 100 }; shots = []; foes = []; spawn = 0; bang = null;
    if (part === 'brain') { field = Array.from({ length: ROWS }, () => Array(COLS).fill(true)); turned = 0; hits = 0; spawn = 1.5; near = false; }
    crowd.tension(part === 'brain' ? 0.5 : 0);
  }
  // The halls: how far down the ceiling comes, and where the floor is, x pixels into the station. always wide enough, and wider at the start
  const wall = x => { const n = Math.floor(x / 16), k = Math.min(1, n / 14), mid = 104 + Math.round(Math.sin(n * 0.31) * 26 * k + Math.sin(n * 0.13) * 16 * k), half = 88 - Math.round(38 * k + (n % 7 === 3 ? 6 * k : 0)); return [Math.max(TOP + 6, mid - half), Math.min(LOW - 6, mid + half)]; };
  const into = () => since * 70;                     // how far that is by now
  const row = y => Math.floor(((y - TOP - turned) % (ROWS * BH) + ROWS * BH) % (ROWS * BH) / BH);      // which row of the field is there now
  function crash() {
    back = page; bang = { x: ship.x + 8, y: ship.y + 7 }; turn('crash'); crowd.tension(0); crowd.loss(0.3); Sound.hiss(0.5, 0.06); Sound.tone(220, 50, 0.6, 0.06);
  }
  function fire() { if (shots.length < 2) { shots.push({ x: ship.x + 18, y: ship.y + 7 }); Sound.tone(1300, 300, 0.12, 0.03); } }

  function play(dt, pad) {
    ship.x = Math.max(6, Math.min(page === 'brain' ? 130 : 150, ship.x + pad.x * SPEED * dt)); ship.y = Math.max(TOP + 2, Math.min(LOW - 16, ship.y + pad.y * SPEED * dt));
    if (since > 0.2 && (pad.hit.action || pad.hit.fire)) fire();
    spawn -= dt;
    const halls = page === 'halls', ending = since > (halls ? HALLS : FLY) - 2.5;
    if (spawn <= 0) {
      if (page === 'fly' && !ending) { spawn = 0.75 - since * 0.02; foes.push({ x: W, y: TOP + 6 + Math.random() * 170, v: 70 + Math.random() * 50, dy: 0, points: 10 }); }
      else if (halls && !ending) { const [a, b] = wall(into() + W); spawn = 1.15; foes.push({ x: W, y: a + 14 + Math.random() * Math.max(1, b - a - 44), v: 95, dy: 26, points: 20 }); }
      else if (page === 'brain') { spawn = 1.9; const dx = ship.x - BRAIN.x, dy = ship.y - BRAIN.y - 10, far = Math.hypot(dx, dy); foes.push({ x: BRAIN.x - 6, y: BRAIN.y + 14, v: -dx / far * 85, dy: dy / far * 85, thought: true, points: 0 }); Sound.tone(140, 200, 0.2, 0.03, 'triangle'); }
    }
    for (const f of foes) { f.x -= f.v * dt; f.y += (f.thought || !f.dy ? f.dy : Math.sin(time * 4 + f.v + f.x / 40) * f.dy) * dt; }
    for (const s of shots) {
      const was = s.x; s.x += SHOT * dt;
      const f = foes.find(f => !f.gone && s.x > f.x - 2 && was < f.x + 18 && Math.abs(s.y - f.y - 6) < 10);
      if (f) { f.gone = s.gone = true; score += f.points; Sound.tone(300, 90, 0.12, 0.04); continue; }
      if (halls) { const [a, b] = wall(into() + s.x); if (s.y < a || s.y > b) s.gone = true; }
      if (page === 'brain') {
        const line = field[row(s.y)], n = line.findIndex((on, i) => on && s.x >= FX + i * BW && was < FX + (i + 1) * BW);
        if (n >= 0) { line[n] = false; s.gone = true; score += 1; Sound.tone(700 + n * 90, 500, 0.05, 0.03); }
        else if (s.x >= BRAIN.x && s.y > BRAIN.y && s.y < BRAIN.y + BRAIN.h) {
          s.gone = true; hits++; score += 100; Sound.tone(200, 800, 0.3, 0.06);
          if (hits >= HITS) { Save.write('brain', true); reward('brain', 30); turn('won'); crowd.tension(0); crowd.victory(1); [392, 523, 659, 784, 1047].forEach((n, i) => Sound.tone(n, n, 0.15 + i * 0.12, 0.04)); return; }
          crowd.victory(0.4);
        }
      }
      if (s.x > W) s.gone = true;
    }
    shots = shots.filter(s => !s.gone); foes = foes.filter(f => !f.gone && f.x > -20 && f.y > -20 && f.y < H);
    if (page === 'brain') { turned += TURN * dt; const open = field.some(line => line.every(on => !on)); if (open !== near) { near = open; crowd.tension(open ? 0.8 : 0.5); } }
    if (foes.some(f => f.x < ship.x + 14 && f.x + (f.thought ? 8 : 14) > ship.x + 2 && f.y < ship.y + 11 && f.y + (f.thought ? 8 : 11) > ship.y + 3)) { crash(); return; }
    if (halls) for (const x of [ship.x, ship.x + 14]) { const [a, b] = wall(into() + x); if (ship.y + 3 < a || ship.y + 11 > b) { crash(); return; } }
    if (page === 'fly' && since > FLY) { crowd.victory(0.3); begin('halls'); } else if (halls && since > HALLS) { crowd.victory(0.4); begin('brain'); }
  }
  function update(dt, pad) {
    const go = pad.hit.action || pad.hit.fire;
    time += dt; since += dt;
    if (page === 'title') { if (since > 0.5 && go) { score = 0; begin('fly'); } }
    else if (page === 'crash') { if (since > 1.1) begin(back); }
    else if (page === 'won') {
      if (!Goat.met && Math.floor(since / 1.1) !== Math.floor((since - dt) / 1.1)) for (const t of [0, 0.14]) setTimeout(() => Sound.tone(150, 70, 0.09, 0.09), t * 1000);      // knock knock
      if (since > 2 && go) { over = !Goat.met; turn('title'); }
    } else play(dt, pad);
  }

  // ---- drawing ----
  const stars = Array.from({ length: 26 }, (_, i) => [i * 97 % W, TOP + i * 53 % 188, 10 + i % 3 * 14]);
  function brain(g, x, y, sore) {
    const pink = sore && time % 0.2 < 0.1 ? '#ffffff' : '#f088b8', dark = '#b84880';
    [[8, 16], [4, 24], [0, 30], [0, 32], [0, 32], [0, 32], [2, 28], [4, 24], [10, 10]].forEach(([a, w], j) => r(g, j % 2 ? pink : '#f8a0c8', x + a, y + j * 4, w, 4));
    for (const [a, b, w, h] of [[6, 6, 2, 8], [6, 14, 8, 2], [16, 2, 2, 26], [22, 8, 6, 2], [22, 8, 2, 8], [10, 22, 4, 2], [22, 22, 6, 2]]) r(g, dark, x + a, y + b, w, h);
  }
  function station(g, x, y, k) {                     // k: how big, 0 to 1
    const w = Math.max(4, 60 * k), h = Math.max(4, 90 * k); r(g, '#8888a0', x - w / 2, y - h / 2, w, h); r(g, '#b0b0c8', x - w / 2, y - h / 2, w, Math.max(2, h / 8));
    r(g, '#5a5a78', x - w, y - h / 10, w * 2, Math.max(2, h / 5)); if (k > 0.2) r(g, INK, x - w / 2, y - h / 10, w / 3, h / 5);
  }
  const NAMES = { fly: 'DAD: "THE BLUE ONE IS YOU. THAT DOT IS A SPACE STATION."', halls: 'DAD: "NOW YOU\'RE INSIDE IT. DON\'T TOUCH THE WALLS."', brain: 'DAD: "THAT\'S THE BRAIN. MAKE A HOLE."' };
  function draw(g) {
    g.fillStyle = INK; g.fillRect(0, 0, W, H);
    const now = page === 'crash' ? back : page;
    if (page === 'title') {
      ['#e858a8', '#ff6a4a', '#ff8a3a', '#ffd050', '#68d068', '#5a8cff', '#a070ff'].forEach((c, i) => r(g, c, 0, 42 + i * 4, W, 4));
      r(g, INK, 24, 36, 208, 40); say(g, 'MIND THE GAP', 46, LIGHT, 4); brain(g, 112, 96, false);
      for (let j = 0; j < 9; j++) if ((j + Math.floor(time * 3)) % 9 !== 4) r(g, ['#ff8a3a', '#ffd050', '#e858a8'][j % 3], 94, 88 + j * 6, 6, 6);
      say(g, 'ONE BRAIN. ONE FORCE FIELD. ONE BUTTON.', 158, '#8888a0'); if (since > 0.5 && time % 1 < 0.7) say(g, press, 184, GOLD);
      return;
    }
    if (page === 'won') {
      for (const [x, y] of stars) r(g, LIGHT, x, y, 2, 2); brain(g, 112, 78, false);
      say(g, 'THE BRAIN CHANGED ITS MIND', 34, GOLD, 2); say(g, 'YOU MAY GO THROUGH THE GAP.', 56);
      if (!Goat.met) { if (since > 1.1) say(g, 'SOMETHING ELSE WANTS TO COME THROUGH IT, TOO.', 134, '#5ff0e0'); if (since > 2 && time % 1 < 0.7) say(g, 'PRESS ' + (Input.touch ? 'THE RED BUTTON' : Input.name('action')) + ' TO LET IT OUT', 184, GOLD); }
      else if (since > 2 && time % 1 < 0.7) say(g, press, 184, GOLD);
      return;
    }
    const t = page === 'crash' ? 0 : since;
    if (now === 'fly') {
      for (const [x, y, v] of stars) r(g, '#a0a0b8', ((x - time * v) % W + W) % W, y, 2, 2);
      const k = Math.min(1, t / FLY); station(g, 214 - Math.max(0, k - 0.85) * 500, 100, 0.03 + k * k * 1.1);
    } else if (now === 'halls') {
      for (let x = -(t * 70 % 16); x < W; x += 16) { const [a, b] = wall(t * 70 + x + 1), n = Math.floor((t * 70 + x + 1) / 16); r(g, n % 2 ? '#7050b0' : '#8060c0', x, TOP, 16, a - TOP); r(g, n % 2 ? '#7050b0' : '#8060c0', x, b, 16, LOW - b); r(g, '#b090f0', x, a - 4, 16, 4); r(g, '#b090f0', x, b, 16, 4); }
    } else {
      r(g, '#40306a', 0, TOP - 4, W, 4); r(g, '#40306a', 0, LOW, W, 4); brain(g, BRAIN.x, BRAIN.y, hits > 0 && foes.length === 0);
      for (let i = 0; i < HITS - hits; i++) r(g, '#f088b8', BRAIN.x + 6 + i * 8, BRAIN.y + 44, 4, 4);
      field.forEach((line, n) => { const y = TOP + (n * BH + turned) % (ROWS * BH); line.forEach((on, i) => { if (on && y < LOW - 2) r(g, ['#ff8a3a', '#ffd050', '#e858a8', '#a070ff', '#5a8cff', '#ffd050'][(n + i) % 6], FX + i * BW, y, BW, BH); }); });
    }
    for (const f of foes) { if (f.thought) { r(g, '#ffffff', f.x, f.y, 8, 8); r(g, '#e858a8', f.x + 2, f.y + 2, 4, 4); } else if (now === 'fly') sprite(g, ROCK, ROCKS, f.x, f.y); else sprite(g, GUARD, GUARDS, f.x, f.y); }
    for (const s of shots) r(g, GOLD, s.x, s.y - 1, 8, 2);
    if (page === 'crash') for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = 4 + since * 50; r(g, i % 2 ? '#ff6a4a' : GOLD, bang.x + Math.cos(a) * q, bang.y + Math.sin(a) * q * 0.8, 4, 4); }
    else sprite(g, SHIP, SHIPS, ship.x, ship.y);
    Font.draw(g, '' + score, W - 10, LOW + 8, '#68d068', 2, 1);
    if (page !== 'crash' && since < 4) Font.wrap(NAMES[page], 190).forEach((l, n) => Font.draw(g, l, 8, LOW + 7 + n * 8, LIGHT));
    else if (page === 'brain') Font.draw(g, near ? 'DAD: "NOW WAIT FOR THE HOLE!"' : 'DAD: "ONE BLOCK AT A TIME."', 8, LOW + 9, '#8888a0');
  }
  return {
    update, draw,
    over() { const was = over; over = false; return was; },
    playing: () => page !== 'title' && page !== 'won',
    tap() { update(0, { x: 0, y: 0, hit: { action: true } }); },
  };
};
