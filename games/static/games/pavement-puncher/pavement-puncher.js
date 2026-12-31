'use strict';
// Pavement Puncher: what you see and hear, page by page. The rules are in street.js, the giants in giants.js, and the road in scenery.js.
Games['pavement-puncher'].start = (crowd, keep, pay = then => then(), reward = () => { }) => {
  const W = 256, H = 224, { giants, scenery, LANES, COLS, T, LEFT, TOP, KINDS, middle, way } = PavementPuncher, IDS = Object.keys(giants), INK = '#1a1824', GOLD = '#ffd040', PAPER = '#fff4d8';
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const shout = (g, text, y, size, color = GOLD, x = W / 2) => { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 2], [2, 2], [2, 1]]) Font.draw(g, text, x + i * size / 2, y + j * size / 2, INK, size, 0.5); Font.draw(g, text, x, y, color, size, 0.5); };
  const say = (g, text, y, color = PAPER, x = W / 2, wide = 230) => Font.wrap(text, wide).forEach((line, n) => Font.draw(g, line, x, y + n * 9, color, 1, 0.5));
  const go = (g, text, y) => { if (time % 1 < 0.7) Font.draw(g, text, W / 2, y, '#ffffff', 1, 0.5); };
  const pick = list => list[Math.floor(Math.random() * list.length)], WINS = 2;
  const QUOTES = {
    twig: ['I STOOD STILL FOR 500 YEARS. I WAS WARMING UP.', 'A ROAD IS ONLY A STONE THAT LIES ABOUT WHERE IT IS GOING.', 'THE MONKS HIT ME EVERY MORNING. I MISS THEM.'],
    recess: ['RECESS IS NEVER OVER!', 'WE HAVE TO BE HOME BY SIX. IS IT SIX?', 'WE LEARNED THAT FROM A TAPE. WE ONLY HAVE THE FIRST HALF.'],
    road: ['PEOPLE WALK ALL OVER ME. NOT TODAY.', 'I HAVE HAD WORSE POTHOLES THAN YOU.', 'YOU PUNCH LIKE A BICYCLE.'],
  };
  const HONKS = ['BEEP!', 'SORRY!', 'HEY!', 'WRONG WAY!', 'WHOA!', 'MY SANDWICH!'];

  const held = { fire: false, action: false };         // pressed while everything stood still
  let page = 'title', since = 0, time = 0, id = IDS[0], fight = null, round = 1, won = 0, lost = 0, points = 0, quote = '', perfect = false;
  let freeze = 0, shake = 0, joy = 0, flash = 0, chip = 1, bruise = 100, bits = [], effects = [], word = null, result = null, told = true, scores = null, chosen = false;
  const giant = () => giants[id], turn = to => { page = to; since = 0; }, foot = lane => TOP + lane * T + 19;
  const effect = (life, draw) => effects.push({ t: 0, life, draw });
  const rubble = (x, y, n, colors, up = 150) => { for (let i = 0; i < n; i++) bits.push({ x: x + (Math.random() - 0.5) * 18, y, z: 2, vx: (Math.random() - 0.5) * 150, vz: up * (0.4 + Math.random() * 0.8), size: 1 + Math.floor(Math.random() * 4), color: pick(colors) }); };
  const burst = (x, y, size, color = GOLD) => effect(0.18, (g, k) => { for (let i = 0; i < 10; i++) { const a = i * 0.63 + x, far = size * (i % 2 ? 1 : 0.6); for (let d = far * k * 0.8; d < far * (0.5 + k * 0.5); d += 2) { const s = Math.max(1, 5 - d / size * 5); r(g, d < far * 0.4 ? '#ffffff' : color, x + Math.cos(a) * d - s / 2, y + Math.sin(a) * d * 0.7 - s / 2, s, s); } } });
  const words = (text, x, y, color = '#ffffff') => effect(0.9, (g, k) => { const at = Math.max(24, Math.min(W - 24, x)); Font.draw(g, text, at + 1, y + 1 - k * 14, INK, 1, 0.5); Font.draw(g, text, at, y - k * 14, color, 1, 0.5); });
  const gong = () => { for (const [f, s, v] of [[98, 1.6, 0.07], [147, 1.2, 0.04], [233, 0.9, 0.02]]) Sound.tone(f, f * 0.96, s, v, 'triangle'); };

  // ---- what just happened ----
  function tell(what, d = {}) {
    const me = fight && fight.me, under = won ? 'beach' : 'grass', DUST = ['#50525f', '#70727f', '#3a3a48', '#8a8c98'];
    if (what === 'swing') Sound.hiss(d.kick ? 0.16 : 0.08, d.kick ? 0.025 : 0.018);
    if (what === 'hop') Sound.tone(150, 210, 0.06, 0.03);
    if (what === 'cracked') { rubble(middle(d.col), foot(d.lane) - 8, 4, DUST, 90); Sound.hiss(0.1, 0.05); }
    if (what === 'broke') { rubble(middle(d.col), foot(d.lane) - 8, 12, [...DUST, under === 'grass' ? '#74c452' : '#fbe8b0'], 170); Sound.hiss(0.22, 0.08); Sound.tone(90, 45, 0.18, 0.08); shake = Math.max(shake, 0.12); }
    if (what === 'cracked' || what === 'broke') if (me.action === 'special' && id === 'twig') sprout(middle(d.col), foot(d.lane));
    if (what === 'lane') { crowd.victory(0.35); joy = 1.5; words('LANE CLOSED!', W / 2, foot(d.lane) - 8, GOLD); [392, 523, 659].forEach((f, i) => Sound.tone(f, f, 0.12 + i * 0.1, 0.04)); }
    if (what === 'hit') {
      const x = me.x + me.face * (d.kick ? 38 : 34), y = foot(d.lane) - 6;
      if (d.any || d.car) { burst(x, y, d.kick || d.chain ? 30 : 20, d.chain ? '#5ff0e0' : GOLD); freeze = d.kick ? 0.09 : 0.045; if (d.kick) shake = 0.2; Sound.tone(d.kick ? 130 : 190, 50, d.kick ? 0.2 : 0.1, 0.09, 'triangle'); } else { rubble(x, y, 3, won ? ['#fbe8b0', '#d0ac64'] : ['#74c452', '#357a38'], 70); Sound.tone(110, 80, 0.06, 0.04, 'triangle'); }
    }
    if (what === 'trick') Sound.tone(620 * 1.25 ** d.chain, 930 * 1.25 ** d.chain, 0.09, 0.035);      // something happened. the game never says what
    if (what === 'turned') { const { car, times } = d; burst(car.x, foot(car.lane) - 8, 22, '#ffffff'); words(times > 1 ? times + ' AT ONCE!' : pick({ police: ['OFFICER! WRONG WAY!', 'BACKUP! I AM BACKING UP!'], crane: ['TOO WIDE ANYWAY!'], cones: ['MY CONES!'] }[car.kind] || HONKS), car.x, foot(car.lane) - 26, times > 1 ? GOLD : '#ffffff'); Sound.tone(520, 390, 0.12, 0.04); Sound.tone(660, 490, 0.12, 0.03); if (times > 2) { crowd.victory(0.35); joy = 1; } }
    if (what === 'clang') { words('CLANG!', d.car.x, foot(d.car.lane) - 32); Sound.tone(900, 700, 0.2, 0.03, 'triangle'); }
    if (what === 'ouch') { freeze = 0.12; shake = 0.35; flash = 0.12; burst(me.x, foot(me.lane) - 14, 30, '#ff7a5a'); Sound.tone(300, 70, 0.3, 0.08); Sound.hiss(0.2, 0.06); if (id === 'twig') for (let i = 0; i < 9; i++) bits.push({ x: me.x + Math.random() * 40 - 20, y: foot(me.lane), z: 70, vx: Math.random() * 80 - 40, vz: 30, size: 2, color: '#6cb850', leaf: true }); else rubble(me.x, foot(me.lane) - 20, 7, ['#f8bc28', '#b4bcc8', '#e84838']); }
    if (what === 'gather') { word = [giant().calls, 1.2]; freeze = 0.12; [220, 277, 330, 440].forEach((f, i) => Sound.tone(f, f * 2, 0.5 + i * 0.05, 0.03, 'sawtooth')); }
    if (what === 'special') { shake = 0.5; flash = 0.08; Sound.tone(120, 30, 0.7, 0.1); Sound.hiss(0.6, 0.08); }
    if (what === 'curve') { word = [{ crane: 'WIDE LOAD!', police: 'POLICE!', cones: 'LOOSE LOAD!' }[d.kind], 1.6]; if (d.kind === 'crane') { crowd.tension(0.35); for (const n of [0, 1, 2]) setTimeout(() => Sound.tone(880, 880, 0.22, 0.035), n * 420); } else Sound.tone(520, 390, 0.4, 0.04); }
    if (what === 'siren') { const up = Math.floor(time / 0.45) % 2; Sound.tone(up ? 620 : 830, up ? 830 : 620, 0.4, 0.018, 'triangle'); }
    if (what === 'release') { word = ['HERE THEY COME!', 1.3]; for (const n of [0, 1, 2]) Sound.tone(420 + n * 90, 420 + n * 90, 0.35, 0.025); }
    if (what === 'cone') Sound.tone(700, 260, 0.09, 0.03, 'triangle');
    if (what === 'pop') { rubble(middle(d.col), foot(d.lane) - 8, 8, ['#ff7a20', '#ffffff', '#c04a10'], 200); Sound.tone(420, 840, 0.1, 0.04); }
    if (what === 'swing by') Sound.tone(110, 70, 0.4, 0.045, 'sawtooth');
    if (what === 'dent') { const { car } = d; freeze = 0.1; shake = 0.3; burst(PavementPuncher.ballX(car), foot(car.lane) - 22, 30, '#ffffff'); rubble(car.x, foot(car.lane) - 24, 6, ['#f0b030', '#8a8c98', '#ffd040'], 170); if (car.health > 0) words('BONG!', car.x, foot(car.lane) - 58, GOLD); for (const [f, v] of [[196, 0.08], [311, 0.04], [523, 0.025]]) Sound.tone(f, f * 0.97, 0.9, v, 'triangle'); }
    if (what === 'beaten') { word = ['MATCH FOUND!', 1.6]; joy = 2.5; shake = 0.4; crowd.victory(0.6); [392, 523, 659, 784].forEach((f, i) => Sound.tone(f, f, 0.15 + i * 0.1, 0.04)); }
    if (what === 'caught') Sound.tone(700, 900, 0.06, 0.04);
    if (what === 'rush') { word = ['RUSH HOUR!', 1.6]; for (const n of [0, 1]) Sound.tone(440 + n * 110, 440 + n * 110, 0.5, 0.04); }
    if (what === 'light' && d.light === 'red') Sound.tone(500, 330, 0.15, 0.025); if (what === 'light' && d.light === 'green') Sound.tone(330, 500, 0.15, 0.025);
    if (what === 'over') over();
  }
  const sprout = (x, y) => effect(0.6, (g, k) => { const up = Math.sin(Math.min(1, k * 1.4) * Math.PI) * 26; for (const [i, lean] of [[-6, -0.3], [0, 0.1], [6, 0.35]]) for (let j = 0; j < up * (i ? 0.7 : 1); j++) { const w = Math.max(1, 5 - j / 6); r(g, INK, x + i + lean * j + Math.sin(j / 4) - w / 2 - 1, y - j, w + 2, 1); r(g, j % 5 ? '#a5744a' : '#7d5236', x + i + lean * j + Math.sin(j / 4) - w / 2, y - j, w, 1); } });
  function over() {
    points += fight.points; perfect = fight.perfect; freeze = 0.35; shake = 0.4; gong();
    if (fight.over === 'won') { won++; joy = 4; crowd.victory(won === WINS || perfect ? 1 : 0.6); } else { lost++; crowd.loss(lost === WINS ? 0.45 + 0.5 * fight.left : 0.35); }
    crowd.tension(0); turn('ko');
  }
  function newRound() { fight = PavementPuncher.fight(giant(), round, tell); bits = []; effects = []; word = null; chip = 1; bruise = 100; turn('intro'); }
  const begin = () => pay(() => { won = lost = points = 0; round = 1; chosen = false; result = null; told = false; Sound.tone(330, 660, 0.2); turn('choose'); });
  function choose() { if (chosen) return; chosen = true; since = 0; gong(); }
  function afterRound() {
    if (won < WINS && lost < WINS) { round++; turn('paving'); return; }
    if (won === WINS) reward(id, 30);
    quote = pick(QUOTES[won === WINS ? id : 'road']); result = Scores.submit('pavement-puncher', points); fight = null; turn(won === WINS ? 'won' : 'lost');
    if (page === 'won') [392, 523, 659, 784].forEach((f, i) => Sound.tone(f, f, 0.3 + i * 0.25, 0.04, 'triangle'));
  }
  // How much depends on what happens next?
  const worry = () => { if (page !== 'play') return 0; const last = won === WINS - 1 || lost === WINS - 1, near = fight.left < 0.15 || fight.me.health <= 25 || fight.time < 10; return !near ? 0 : last ? (fight.left < 0.15 && fight.me.health <= 25 ? 1 : 0.7) : 0.35; };

  // ---- drawing ----
  function bar(g, x, y, w, k, was, flip) {                   // they empty toward the middle of the screen, like in every fight
    r(g, INK, x - 1, y - 1, w + 2, 9); r(g, '#8a2430', x, y, w, 7);
    for (const [n, c] of [[was, '#fff4d8'], [k, k > 0.3 ? '#ffd040' : time % 0.3 < 0.15 ? '#ff8a40' : '#ffd040']]) { const len = Math.round(w * n); r(g, c, flip ? x : x + w - len, y, len, 7); }
  }
  function hud(g) {
    const { me } = fight;
    bar(g, 8, 8, 102, me.health / 100, bruise / 100, false); bar(g, 146, 8, 102, fight.left, chip, true);
    Font.draw(g, giant().name, 9, 19, INK); Font.draw(g, giant().name, 8, 18, '#ffffff'); Font.draw(g, 'MAIN STREET', 249, 19, INK, 1, 1); Font.draw(g, 'MAIN STREET', 248, 18, '#ffffff', 1, 1);
    r(g, INK, 115, 4, 26, 16); Font.draw(g, String(Math.ceil(fight.time)).padStart(2, '0'), W / 2, 7, fight.time < 10 ? '#ff7a5a' : '#ffffff', 2, 0.5);
    for (let n = 0; n < WINS; n++) for (const [k, x] of [[won, 106 - n * 9], [lost, 144 + n * 9]]) { const on = n < k; r(g, INK, x, 17, 8, 8); r(g, on ? '#ff8a30' : '#5a5870', x + 3, 18, 2, 2); r(g, on ? '#ffffff' : '#5a5870', x + 2, 20, 4, 2); r(g, on ? '#ff8a30' : '#5a5870', x + 1, 22, 6, 2); }      // a cone for each round won
    r(g, INK, 114, 25, 28, 10); ['red', 'yellow', 'green'].forEach((c, i) => { const on = fight.light === c && (fight.rush <= 0 || time % 0.3 < 0.15); r(g, on ? { red: '#ff4838', yellow: '#ffd040', green: '#58e078' }[c] : '#3a3a48', 116 + i * 9, 27, 6, 6); if (on) r(g, '#ffffff', 117 + i * 9, 28, 2, 1); });
    const y = 213, full = me.focus >= 1; r(g, INK, 0, 210, W, 14); Font.draw(g, 'SPIRIT', 8, y + 1, '#b8b4d0'); r(g, '#3a3a48', 40, y, 84, 7); r(g, full ? (time % 0.24 < 0.12 ? '#ffffff' : '#5ff0e0') : '#38a8c8', 40, y, 84 * me.focus, 7);
    if (full) Font.draw(g, 'BOTH BUTTONS!', 82, y + 1, INK, 1, 0.5); Font.draw(g, String(points + (fight.over ? 0 : fight.points)), 248, y + 1, GOLD, 1, 1);
  }
  function street(g, more = {}) {
    const { me, tiles, cars, coming, fist } = fight, special = me.action === 'special', aim = fight.aim();
    scenery.town(g, time, joy); scenery.road(g, more.tiles || tiles, won - (fight.over === 'won') ? 'beach' : 'grass');
    if (page === 'play' && tiles[me.lane][aim] && !special) { const x = LEFT + aim * T, y = TOP + me.lane * T; for (const [i, j, w, h] of [[1, 1, 5, 1], [1, 1, 1, 5], [18, 1, 5, 1], [22, 1, 1, 5], [1, 22, 5, 1], [1, 18, 1, 5], [18, 22, 5, 1], [22, 18, 1, 5]]) r(g, GOLD, x + i, y + j, w, h); }
    if (page === 'play') for (const c of coming) if (time % 0.24 < 0.15) for (let l = 0; l < LANES; l++) {
      if (l !== c.lane && !(c.kind === 'police' || c.kind === 'crane' && Math.abs(l - c.lane) < 2)) continue;      // which lanes to look out in
      const d = way(c.lane), x = d > 0 ? 4 : W - 14, y = TOP + l * T + 5, w = c.kind === 'car' || c.kind === 'bike' ? 1 : 2; r(g, INK, x - 2, y - 2, 14, 16); r(g, w > 1 ? '#ff4838' : GOLD, x - 1, y - 1, 12, 14); Font.draw(g, '!', x + 5, y + 1, INK, 2, 0.5); }
    const k = me.action === 'hop' ? Math.min(1, me.t / 0.16) : 1, y = foot(me.from) + (foot(me.lane) - foot(me.from)) * k;
    for (let lane = 0; lane < LANES; lane++) {
      if (lane === me.lane && !more.gone) {
        r(g, 'rgba(16,12,30,.35)', me.x - 24, y - 2, 48, 5); r(g, 'rgba(16,12,30,.35)', me.x - 18, y - 3, 36, 7);
        const act = page === 'intro' ? 'bow' : page === 'ko' ? (fight.over === 'won' ? 'win' : 'ko') : me.action, blink = me.sore > 0 && me.action !== 'hurt' && page === 'play' && time % 0.14 < 0.06;
        if (!blink) giant().draw(g, me.x, y, me.face, act, page === 'intro' || page === 'ko' ? since : me.t + (act === 'stand' ? time : 0), { white: me.action === 'hurt' && me.t < 0.06 && page === 'play', fist: !fist, charge: special ? 1 : 0 });
      }
      for (const c of fight.cones) if (c.lane === lane) scenery.cone(g, middle(c.col), foot(lane), c.t);
      for (const c of cars) if (c.lane === lane) scenery.traffic(g, c, foot(c.at ?? lane) + 2, time);
      for (const c of cars) if (c.kind === 'crane' && !c.turned && Math.max(0, Math.min(LANES - 1, Math.round(c.ball))) === lane) scenery.ball(g, c, foot(c.lane) + 2, foot(c.ball) + 2, time);
      if (fist && fist.lane === lane) { const x = fist.x, d = fist.home ? 1 : -1, fy = foot(lane) - 9; if (!fist.home) for (let i = 0; i < 12; i++) r(g, ['#ffffff', '#ffd040', '#ff8a30', '#e84838'][Math.min(3, i >> 2)], x + d * fist.dir * (8 + i * 2), fy - 3 + Math.sin(time * 40 + i) * 3, 5 - i / 3, 6 - i / 3); r(g, INK, x - 9, fy - 8, 18, 16); r(g, '#e84838', x - 8, fy - 7, 16, 14); r(g, '#ff9a88', x - 6, fy - 6, 8, 3); r(g, '#b82830', x - 8, fy + 3, 16, 4); }
    }
    for (const b of bits) r(g, b.color, b.x, b.y - b.z, b.size, b.size);
    for (const e of effects) e.draw(g, e.t / e.life);
  }
  const jolt = (g, inside) => { g.save(); if (shake > 0) g.translate(Math.round(Math.sin(shake * 95) * shake * 9), Math.round(Math.cos(shake * 80) * shake * 7)); inside(); g.restore(); };
  function play(g) {
    jolt(g, () => street(g)); hud(g); if (flash > 0) r(g, 'rgba(255,255,255,.5)', 0, 0, W, H);
    if (page === 'intro') { if (since < 1.35) shout(g, 'ROUND ' + round, 74, 4); else if (time % 0.2 < 0.14) shout(g, 'FIGHT!', 70, 6, '#ff7a4a'); if (round === 1) { r(g, 'rgba(20,16,40,.75)', 0, 176, W, 25); say(g, 'BREAK UP THE WHOLE ROAD BEFORE TIME RUNS OUT.', 180); Font.draw(g, 'PUNCH A CAR, AND IT GOES BACK THE WAY IT CAME.', W / 2, 190, PAPER, 1, 0.5); } }
    else if (word) shout(g, word[0], 46, Font.width(word[0], 3) < 240 ? 3 : 2, word[0] === 'RUSH HOUR!' ? '#ff7a4a' : '#5ff0e0');
    if (page === 'ko') { shout(g, fight.why === 'time' ? 'TIME UP' : 'K.O.', 58, 6, '#ff7a4a'); if (since > 0.9) shout(g, perfect ? 'PERFECT!' : fight.over === 'won' ? giant().name + ' WINS' : 'MAIN STREET WINS', 96, 2, perfect ? '#5ff0e0' : '#ffffff'); }
  }
  function paving(g) {                                       // the road crew never sleeps
    const x = -40 + since * 150, tiles = fight.tiles.map(row => row.map((n, c) => (middle(c) < x ? 2 : n)));
    street(g, { tiles, gone: true }); r(g, 'rgba(16,14,50,.45)', 0, 0, W, H);
    for (let l = 0; l < LANES; l++) scenery.roller(g, x - l * 9, foot(l) + 2, time);
    shout(g, 'THAT NIGHT...', 40, 2, '#ffffff'); if (since > 0.8) shout(g, 'THE ROAD CREW FIXED EVERYTHING.', 62, 1, GOLD);
  }
  function sky(g, colors) { colors.forEach((c, i) => r(g, c, 0, i * H / colors.length, W, H / colors.length + 1)); }
  function title(g) {
    sky(g, ['#2a1c50', '#4a2468', '#8a2c68', '#d04858', '#f88048', '#ffc060', '#50525f', '#3a3a48']);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2 + time * 0.1; for (let d = 40; d < 190; d += 6) { const y = 116 + Math.sin(a) * d; if (y < 168) r(g, 'rgba(255,240,160,.16)', W / 2 + Math.cos(a) * d, y, d / 14, d / 14); } }
    r(g, '#50525f', 0, 158, W, 66); r(g, '#1a1824', 0, 158, W, 2);
    const act = ['stand', 'punch', 'cross', 'kick', 'stand'][Math.floor(time / 0.8) % 5];
    giants.twig.draw(g, 48, 164, 1, act, act === 'stand' ? time : time % 0.8); giants.recess.draw(g, 208, 164, -1, act, act === 'stand' ? time : time % 0.8);
    shout(g, 'PAVEMENT', 14, 5, GOLD); shout(g, 'PUNCHER', 46, 6, '#ff7a4a');
    shout(g, 'THIS TIME, YOU FIGHT THE STREET.', 169, 1, '#ffffff'); go(g, 'PRESS THE BUTTON', 216);
  }
  function choosing(g) {
    sky(g, ['#1c1a38', '#24204a', '#2c2658', '#342c66']); shout(g, 'CHOOSE YOUR GIANT', 10, 2);
    IDS.forEach((n, i) => {
      const x = 8 + i * 124, on = n === id, it = giants[n]; r(g, on ? (time % 0.3 < 0.15 && !chosen ? '#ffffff' : GOLD) : '#5a5880', x, 28, 116, 166); r(g, INK, x + 2, 30, 112, 162);
      ['#d04858', '#f88048', '#ffc060'].forEach((c, k) => r(g, on ? c : ['#3a3858', '#444268', '#504e78'][k], x + 4, 32 + k * 32, 108, 32)); r(g, '#50525f', x + 4, 120, 108, 10); r(g, '#e8b838', x + 4, 125, 108, 1);
      g.save(); g.beginPath(); g.rect(x + 4, 32, 108, 98); g.clip();
      const show = ['stand', 'punch', 'cross', 'kick', 'win'][Math.floor(since / 0.85) % 5]; if (chosen && on) it.draw(g, x + 58, 126, 1, 'bow', since); else it.draw(g, x + 54, 126, 1, on ? show : 'stand', on && show !== 'stand' ? since % 0.85 : on ? time : 0);
      if (!on) r(g, 'rgba(26,24,56,.5)', x, 30, 116, 100); g.restore();
      const c = on ? '#ffffff' : '#8a88a8'; Font.draw(g, it.name, x + 58, 135, on ? GOLD : c, 2, 0.5); Font.draw(g, it.is, x + 58, 150, c, 1, 0.5); it.about.forEach((line, k) => Font.draw(g, line, x + 58, 162 + k * 8, c, 1, 0.5)); Font.draw(g, it.style, x + 58, 182, on ? '#5ff0e0' : c, 1, 0.5);
    });
    go(g, 'WHO WILL PUNCH THE PAVEMENT?', 206);
  }
  function versus(g) {
    for (let y = 0; y < H; y++) { const x = 128 + Math.round((112 - y) * 0.3); r(g, '#b83048', 0, y, x, 1); r(g, '#2c3a78', x, y, W - x, 1); r(g, '#ffffff', x - 1, y, 3, 1); }
    for (let i = 0; i < 40; i++) { const y = i * 37 % H, x = (i * 53 + time * 300) % 300; r(g, 'rgba(255,255,255,.18)', x < 150 ? x : 420 - x, y, 26, 1); }
    const slide = Math.max(0, 1 - since * 3) ** 2 * 130; giant().draw(g, 62 - slide, 158, 1, 'stand', time); scenery.face(g, 196 + slide, 160, 'mean', time);
    shout(g, giant().name, 170, 2, '#ffffff', 62); shout(g, 'MAIN STREET', 170, 2, '#ffffff', 194); shout(g, 'VS', 96, 6);
    Font.draw(g, giant().style, 62, 186, GOLD, 1, 0.5); Font.draw(g, 'UNDEFEATED SINCE 1911', 194, 186, GOLD, 1, 0.5);
  }
  function victory(g) {                                      // quiet, for the first time in years
    sky(g, ['#88d0f0', '#a0dcf4', '#c0ecf8', '#e0f8f8']); r(g, '#38a8c8', 0, 84, W, 34); for (let i = 0; i < 16; i++) r(g, '#a8ecf0', (i * 47 + time * 6) % 270 - 12, 88 + i * 13 % 28, 14, 1);
    r(g, '#ecd08a', 0, 118, W, 106); for (let x = 0; x < W; x++) r(g, '#ffffff', x, 116 + Math.round(Math.sin(x / 14 + time) * 2 + Math.sin(time * 0.8) * 3), 1, 3);
    for (let i = 0; i < 60; i++) r(g, i % 2 ? '#fbe8b0' : '#d0ac64', i * 71 % W, 124 + i * 37 % 70, 2, 1);
    giant().draw(g, 66, 172, 1, since > 2 ? 'stand' : 'win', since);
    const come = Math.min(1, Math.max(0, (since - 1.2) / 2)); for (let i = 0; i < 7; i++) { const x = W + 20 + i * 16 + (118 + i * 18 - W - 20 - i * 16) * come; scenery.kid(g, x, 150 + i * 17 % 26 - Math.abs(Math.sin(time * (come < 1 ? 11 : 4) + i)) * 3, i, time, true); }
    if (come === 1) { const k = time * 0.6 % 1, x = 126 + 90 * (Math.floor(time * 0.6) % 2 ? 1 - k : k), y = 138 - Math.sin(k * Math.PI) * 34; r(g, INK, x - 4, y - 4, 9, 9); r(g, '#ff5a6a', x - 3, y - 3, 7, 7); r(g, '#ffffff', x - 1, y - 3, 3, 7); }
    shout(g, 'IT WAS A BEACH THE WHOLE TIME.', 14, 1, '#ffffff'); if (since > 1.4) { r(g, INK, 10, 30, 236, 26); say(g, '"' + quote + '"', 35, PAPER, W / 2, 180); }
    if (since > 3.6) { r(g, INK, 0, 182, W, 42); say(g, 'NEXT, THERE IS A SIGN THAT SAYS DETOUR.', 187, GOLD); say(g, '"WHO IS DEE TOUR?"', 197); }
    if (since > 4.6) go(g, 'HIGH SCORES', 211);
  }
  function defeat(g) {                                       // paved over, with a line down the middle
    sky(g, ['#4a5ab0', '#6a78c8', '#9a8ed0', '#d8a0c0']); r(g, '#50525f', 0, 134, W, 90); r(g, '#70727f', 0, 134, W, 2);
    const lump = [0, 8, 13, 15, 16, 16, 15, 14, 16, 20, 23, 24, 23, 19, 12, 6, 0], up = u => { const k = Math.max(0, Math.min(15.99, u)), n = Math.floor(k); return lump[n] + (lump[n + 1] - lump[n]) * (k - n); };
    for (let x = 0; x < 100; x++) { const h = up(x / 100 * 16) + (since > 2.4 && since < 3.2 ? Math.abs(Math.sin((since - 2.4) / 0.8 * Math.PI * 2)) * 4 : 0) * Math.sin(x / 100 * Math.PI); r(g, '#70727f', 24 + x, 172 - h, 1, 2); r(g, '#5a5c6a', 24 + x, 174 - h, 1, h + 6); }
    const roller = Math.min(330, since * 110 - 40), drawn = Math.min(W, roller - 20); for (let x = 0; x < drawn; x++) { const u = (x - 24) / 100 * 16, h = u > 0 && u < 16 ? up(u) * 0.8 : 0; r(g, '#e8b838', x, 184 - h, 1, 2); r(g, '#e8b838', x, 188 - h, 1, 2); }
    if (roller < 300) scenery.roller(g, roller, 192, time);
    scenery.face(g, 200, 134, 'glad', time); shout(g, 'THE STREET IS OPEN.', 14, 2); if (since > 1) { r(g, INK, 8, 40, 140, 38); say(g, '"' + quote + '"', 46, PAPER, 78, 128); }
    if (since > 2.4) { r(g, INK, 0, 200, W, 24); say(g, 'UNDER THERE, SOMETHING KNOCKS TWICE.', 203); } if (since > 3.4) go(g, 'HIGH SCORES', 214);
  }

  const seen = () => since > (page === 'won' ? 4.6 : 3.4);
  function press() {                                         // the button, or a finger, on any page but the fight
    if (page === 'title') begin();
    else if (page === 'choose') choose();
    else if (page === 'versus' && since > 0.6) newRound();
    else if (page === 'won' || page === 'lost') { if (seen()) { scores = Scores.screen('pavement-puncher', result, crowd); told = true; turn('scores'); } else if (since > 1) since = 4.7; }
  }
  return {
    update(dt, pad) {
      time += dt; shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt); joy = Math.max(0, joy - dt);
      if (page === 'scores') { scores.update(dt, pad); if (scores.done) turn('title'); return; }
      if (freeze > 0) { freeze -= dt; if (page === 'play') { for (const n of ['fire', 'action']) held[n] = held[n] || pad.hit[n]; } return; }      // everything stops for a moment when something lands
      since += dt;
      for (const e of effects) e.t += dt; effects = effects.filter(e => e.t < e.life); if (word && (word[1] -= dt) <= 0) word = null;
      for (const b of bits) { b.x += b.vx * dt; b.z += b.vz * dt; b.vz -= (b.leaf ? 60 : 420) * dt; if (b.leaf) b.x += Math.sin(time * 6 + b.vx); } bits = bits.filter(b => b.z > 0);
      if (page === 'play') {
        const hit = { ...pad.hit, fire: pad.hit.fire || held.fire, action: pad.hit.action || held.action }; held.fire = held.action = false;
        fight.update(dt, { ...pad, hit });
        if (chip > fight.left) chip = Math.max(fight.left, chip - dt * 0.25); if (bruise > fight.me.health) bruise = Math.max(fight.me.health, bruise - dt * 30);
        crowd.tension(worry()); return;
      }
      if (page === 'choose' && !chosen && (pad.hit.left || pad.hit.right)) { const to = IDS[pad.hit.left ? 0 : 1]; if (to !== id) { id = to; since = 0; Sound.tone(420, 560, 0.07); } }
      if (page === 'choose' && chosen && since > 1.3) turn('versus');
      if (page === 'versus' && since > 2.6) newRound();
      if (page === 'intro' && since > 2.1) { turn('play'); Sound.tone(220, 440, 0.25, 0.06); }
      if (page === 'ko' && since > 3) afterRound();
      if (page === 'paving' && since > 2.4) newRound();
      if (pad.hit.action) press();
    },
    draw(g) {
      if (page === 'title') { if (since % 14 < 9) title(g); else Scores.draw(g, 'pavement-puncher', time); } else if (page === 'choose') choosing(g); else if (page === 'versus') versus(g); else if (page === 'paving') paving(g);
      else if (page === 'won') victory(g); else if (page === 'lost') defeat(g); else if (page === 'scores') scores.draw(g); else play(g);
    },
    tap(x) {
      if (page === 'scores') { scores.tap(); return; }
      if (page === 'choose' && !chosen) { const to = IDS[x < W / 2 ? 0 : 1]; if (to !== id) { id = to; since = 0; return; } }
      press();
    },
    leave() {                                                // giving up still counts
      if (fight && page !== 'title') { const sum = points + (fight.over ? 0 : fight.points); if (sum) return Scores.words(Scores.submit('pavement-puncher', sum)); }
      return result && !told ? Scores.words(result) : '';
    },
    playing: () => page !== 'title',
    state: () => ({ page, fight, id, won, lost, points, round, since }),      // for testing
  };
};
